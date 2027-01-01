// Moteur : lecture des modèles exportés de Blender, animation squelettique instanciée sur la carte graphique.
const { Vector3: V3, Matrix4: M4, Quaternion: Qt } = THREE, TAU = Math.PI * 2, PI = Math.PI;
const borne = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lisse = x => (x = borne(x), x * x * (3 - 2 * x)), lerp = (a, b, t) => a + (b - a) * t, alea = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), choix = l => l[Math.random() * l.length | 0];
const angDiff = (a, b) => { let d = (a - b) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; }, vers = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), versAng = (a, b, k, dt) => a + angDiff(b, a) * (1 - Math.exp(-k * dt));
const temps = { value: 0 };

class Modele {
  constructor(nom) {
    const h = MODELES[nom]; if (!h) throw new Error('Modèle absent : ' + nom); if (!h.b && h.fait) return h.fait; h.fait = this; this.nom = nom; const bin = atob(h.b), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); h.b = null;
    const B = u8.buffer, n = h.nv, q = new Uint16Array(B, h.oP, n * 3), P = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) P[i] = h.lo[i % 3] + (h.hi[i % 3] - h.lo[i % 3]) * q[i] / 65535;
    const n3 = new Int8Array(B, h.oN, n * 3), N = new Int8Array(n * 4); for (let i = 0; i < n; i++) { N[i * 4] = n3[i * 3]; N[i * 4 + 1] = n3[i * 3 + 1]; N[i * 4 + 2] = n3[i * 3 + 2]; }
    const sk = new Uint8Array(B, h.oS, n * 8), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { I[i * 4 + j] = sk[i * 8 + j]; W[i * 4 + j] = sk[i * 8 + 4 + j]; }
    const at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 4, true), aC: new THREE.BufferAttribute(new Uint8Array(B, h.oC, n * 4), 4, true), aM: new THREE.BufferAttribute(new Uint8Array(B, h.oM, n * 4), 4, true), aI: new THREE.BufferAttribute(I, 4), aW: new THREE.BufferAttribute(W, 4, true) };
    const idx = h.i32 ? new Uint32Array(B, h.oI, h.ni) : new Uint16Array(B, h.oI, h.ni); this.geo = (a, b) => { const g = new THREE.InstancedBufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(idx.subarray(a, b), 1)); return g; };
    this.nop = h.nop; this.ni = h.ni; this.lo = h.lo; this.hi = h.hi; this.os = h.os; this.nb = h.os.length; this.id = {}; h.os.forEach((o, i) => this.id[o.n] = i); this.points = h.points; this.clips = {}; let rows = 1;
    for (const k in h.clips) { const c = h.clips[k], m = c.n * this.nb, L = { nom: k, n: c.n, fps: c.fps, boucle: !!c.b, evts: Object.entries(c.e), base: rows, duree: (c.b ? c.n : c.n - 1) / c.fps }; const r = new Int16Array(B, c.r, m * 4); L.R = new Float32Array(m * 4); for (let i = 0; i < m * 4; i++) L.R[i] = r[i] / 32767; if (c.tm) { const t = new Int16Array(B, c.t, m * 3); L.T = new Float32Array(m * 3); for (let i = 0; i < m * 3; i++) L.T[i] = t[i] / 32767 * c.tm; } if (c.em) { const s = new Int16Array(B, c.s, m * 3); L.S = new Float32Array(m * 3); for (let i = 0; i < m * 3; i++) L.S[i] = s[i] / 32767 * c.em; } this.clips[k] = L; rows += c.n; }
    this.rows = rows; this.M = new Float32Array(rows * this.nb * 12); for (let i = 0; i < this.nb; i++) { this.M[i * 12] = this.M[i * 12 + 5] = this.M[i * 12 + 10] = 1; }
    for (const k in this.clips) { const c = this.clips[k]; for (let f = 0; f < c.n; f++) { const o = f * this.nb; this.compose(c.R.subarray(o * 4), c.T && c.T.subarray(o * 3), c.S && c.S.subarray(o * 3), this.M.subarray((c.base + f) * this.nb * 12, (c.base + f + 1) * this.nb * 12)); } }
    this.tex = new THREE.DataTexture(this.M, this.nb * 3, rows, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
  }
  // D[os] = D[parent] · T(tête + pos) · R · S · T(-tête), en lignes 3x4
  compose(R, T, S, out) {
    for (let b = 0; b < this.nb; b++) {
      const o = this.os[b], [hx, hy, hz] = o.t; let x = R[b * 4], y = R[b * 4 + 1], z = R[b * 4 + 2], w = R[b * 4 + 3]; const l = 1 / (Math.hypot(x, y, z, w) || 1); x *= l; y *= l; z *= l; w *= l; const sx = S ? S[b * 3] : 1, sy = S ? S[b * 3 + 1] : 1, sz = S ? S[b * 3 + 2] : 1;
      const a = [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y - w * z) * sy, 2 * (x * z + w * y) * sz, 0, 2 * (x * y + w * z) * sx, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z - w * x) * sz, 0, 2 * (x * z - w * y) * sx, 2 * (y * z + w * x) * sy, (1 - 2 * (x * x + y * y)) * sz, 0];
      a[3] = hx + (T ? T[b * 3] : 0) - a[0] * hx - a[1] * hy - a[2] * hz; a[7] = hy + (T ? T[b * 3 + 1] : 0) - a[4] * hx - a[5] * hy - a[6] * hz; a[11] = hz + (T ? T[b * 3 + 2] : 0) - a[8] * hx - a[9] * hy - a[10] * hz; const k = b * 12;
      if (o.p < 0) for (let i = 0; i < 12; i++) out[k + i] = a[i]; else { const p = o.p * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[k + r * 4 + c] = out[p + r * 4] * a[c] + out[p + r * 4 + 1] * a[4 + c] + out[p + r * 4 + 2] * a[8 + c] + (c === 3 ? out[p + r * 4 + 3] : 0); }
    }
  }
  point(anim, nom, out) { const p = this.points[nom]; if (!p) return out.set(0, 1, 0); return this.surOs(anim, p.os, p.p, out); }
  surOs(anim, os, p, out) { const c = anim.c, f = anim.image(), i = f | 0, k = f - i, j = c.boucle ? (i + 1) % c.n : Math.min(i + 1, c.n - 1), A = ((c.base + i) * this.nb + os) * 12, B = ((c.base + j) * this.nb + os) * 12, M = this.M, q = r => { const a = M[A + r] * p[0] + M[A + r + 1] * p[1] + M[A + r + 2] * p[2] + M[A + r + 3], b = M[B + r] * p[0] + M[B + r + 1] * p[1] + M[B + r + 2] * p[2] + M[B + r + 3]; return a + (b - a) * k; }; return out.set(q(0), q(4), q(8)); }
}
class Anim { // lecture d'un clip, fondu depuis le précédent, évènements
  constructor(mod, nom) { this.mod = mod; this.c = mod.clips[nom] || Object.values(mod.clips)[0]; this.t = 0; this.v = 1; this.prev = 0; this.mix = 0; this.fini = false; this.evt = null; }
  image() { const c = this.c, n = c.boucle ? c.n : c.n - 1; return borne(this.t, 0, .99999) * n; }
  joue(nom, v = 1, forcer = false, fondu = .12) { const c = this.mod.clips[nom]; if (!c) return this; if (c === this.c && !forcer) { this.v = v; return this; } this.prev = this.c.base + Math.round(this.image()) % this.c.n; this.mix = fondu > 0 ? 1 : 0; this.fd = fondu; this.c = c; this.t = 0; this.v = v; this.fini = false; return this; }
  avance(dt) { const c = this.c, a = this.t; let b = a + dt * this.v / Math.max(.01, c.duree); this.evt = null; for (const [n, x] of c.evts) if (a <= x && b > x) this.evt = n; if (c.boucle) b -= Math.floor(b); else if (b >= 1) { b = 1; this.fini = true; } this.t = b; if (this.mix > 0) this.mix = Math.max(0, this.mix - dt / this.fd); return this.evt; }
}

// ---------- matière commune ----------
const HAUT_V = `attribute vec4 aC,aM,aI,aW,iA,iB,iC;uniform highp sampler2D tOs;varying vec4 vC,vM,vI,vF;varying vec3 vR;
vec4 li(int o,int k){ivec2 p=ivec2(o*3+k,0);vec4 a=texelFetch(tOs,ivec2(p.x,int(iA.x)),0);if(iA.z>0.)a=mix(a,texelFetch(tOs,ivec2(p.x,int(iA.y)),0),iA.z);if(iB.x>0.)a=mix(a,texelFetch(tOs,ivec2(p.x,int(iA.w)),0),iB.x);return a;}
void os(out vec4 a,out vec4 b,out vec4 c){a=vec4(0.);b=a;c=a;for(int i=0;i<4;i++){float w=aW[i];if(w>0.){int o=int(aI[i]);a+=w*li(o,0);b+=w*li(o,1);c+=w*li(o,2);}}}`;
const BRUIT_F = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float br(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const LUM = { lisere: { value: new THREE.Color(1, .72, .55) }, metal: { value: .72 }, oxo: { value: new THREE.Vector4(0, 0, 0, 0) }, haut: { value: new THREE.Vector3(0, 1, 0) } }; // oxo : où est Oxo, vu de la caméra ; ce qui le cache se troue en points
// Sols : joints, teinte dalle par dalle et arêtes usées, dessinés sur toutes les faces plates. o.sol choisit l'appareil.
const SOL_F = { 
  dalle: 'float rg=floor(p.y/1.5);p.x+=mod(rg,2.)*1.1;vec2 q=vec2(p.x/2.2,p.y/1.5),c=floor(q),f=q-c;id=c;d=min(min(f.x,1.-f.x)*2.2,min(f.y,1.-f.y)*1.5);',
  carreau: 'vec2 q=p/.95,c=floor(q),f=q-c;id=c;d=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*.95;',
  hexa: 'vec2 q=p/1.15,s=vec2(1.,1.7320508),a=mod(q,s)-s*.5,b=mod(q-s*.5,s)-s*.5,g=dot(a,a)<dot(b,b)?a:b;id=floor((q-g)*2.+.5);g=abs(g);d=(.5-max(dot(g,vec2(.5,.8660254)),g.x))*1.15;',
  planche: 'float rg=floor(p.x/.52);float u=p.y/3.1+hs(vec2(rg,3.))*7.;id=vec2(rg,floor(u));float fx=fract(p.x/.52);d=min(min(fx,1.-fx)*.52,min(fract(u),1.-fract(u))*3.1);veine=br(vec3(p.x*9.,rg*3.1+id.y,p.y*.55));',
  galet: 'vec2 q=p/1.05,c=floor(q);float m1=9.,m2=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 k=c+vec2(i,j),o=k+.5+.38*(vec2(hs(k),hs(k+7.3))*2.-1.)-q;float l=dot(o,o);if(l<m1){m2=m1;m1=l;id=k;}else if(l<m2)m2=l;}d=(sqrt(m2)-sqrt(m1))*.62;' };
function matiere(tex, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5, metalness: 0, envMapIntensity: o.env || 1, transparent: !!o.verre, opacity: o.verre ? .30 : 1, depthWrite: !o.verre }); m.customProgramCacheKey = () => 'cuve' + (o.verre ? 'v' : '') + (o.lis || 0) + '/' + (o.teinte || 1) + '/' + (o.grain || 9) + (o.sol || '');
  m.onBeforeCompile = s => { s.uniforms.tOs = { value: tex }; s.uniforms.uT = temps; s.uniforms.uL = LUM.lisere; s.uniforms.uMe = LUM.metal; s.uniforms.uOx = LUM.oxo; s.uniforms.uHa = LUM.haut;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HAUT_V).replace('#include <beginnormal_vertex>', 'vec4 oa,ob,oc;os(oa,ob,oc);vec3 n0=normal;vec3 objectNormal=vec3(dot(oa.xyz,n0),dot(ob.xyz,n0),dot(oc.xyz,n0));objectNormal/=max(1e-5,length(objectNormal));').replace('#include <begin_vertex>', 'vec4 p0=vec4(position,1.);vec3 transformed=vec3(dot(oa,p0),dot(ob,p0),dot(oc,p0));vC=aC;vM=aM;vI=iC;vF=iB;vR=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC,vM,vI,vF;varying vec3 vR;uniform float uT;uniform vec3 uL;uniform float uMe;uniform vec4 uOx;uniform vec3 uHa;' + BRUIT_F + (o.sol ? 'float solR=0.;float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}' : ''))
      .replace('#include <color_fragment>', `if(uOx.w>0.){vec3 pv=-vViewPosition;float l2=dot(uOx.xyz,uOx.xyz),tt=dot(pv,uOx.xyz)/l2,lx=sqrt(l2);if(tt>0.&&tt*lx<lx-uOx.w){float dl=length(pv-uOx.xyz*tt),seuil=.82*(1.-smoothstep(.45,1.15,dl))*smoothstep(0.,.5,lx-uOx.w-tt*lx)*smoothstep(-.6,-.25,dot(pv-uOx.xyz,uHa));if(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))<seuil)discard;}}float gr=br(vR*${o.grain || 9}.);diffuseColor.rgb=pow(max(vC.rgb,0.),vec3(2.2))*${(o.teinte || 1).toFixed(2)}*(.90+.20*gr)*mix(1.,.72,vM.y*step(.62,gr)*.5);if(vF.z<0.&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)<-vF.z)discard;if(vF.z>0.){float q=br(vR*7.)*.7+br(vR*19.)*.3;if(q<vF.z)discard;diffuseColor.rgb=mix(vec3(6.,1.6,.2),diffuseColor.rgb,smoothstep(0.,.09,q-vF.z));}` + (o.sol && !o.verre ? `
{vec3 nr=normalize(cross(dFdx(vR),dFdy(vR)));float plat=1.-smoothstep(.03,.09,length(fwidth(normalize(vNormal)))/max(1e-4,length(fwidth(vR))));float fl=plat*smoothstep(${o.sol === 'galet' ? '.80,.95' : '.93,.985'},abs(nr.y))*(1.-saturate(vM.z*4.))*step(vM.y,.45);if(fl>.01){vec2 p=vR.xz;float w=fwidth(p.x)+fwidth(p.y),net=saturate(1.15-w*3.2);vec3 K=diffuseColor.rgb;
if(net>0.){vec2 id=vec2(0.);float d=1.,veine=.5;float herbe=${o.sol === 'galet' ? 'smoothstep(1.05,1.5,K.g/max(.001,K.r))*smoothstep(.85,1.2,K.g/max(.001,K.b))' : '0.'};
{${SOL_F[o.sol]}}float jt=1.-smoothstep(.014,.014+max(.018,w*.8),d),ar=(1.-smoothstep(.03,.075+w,d))*(1.-jt),te=hs(id)-.5;float f=fl*net*(1.-herbe);
K*=1.+f*(te*.20+(veine-.5)*.34);K=mix(K,K*vec3(.42,.38,.40),jt*.72*f);K+=ar*.05*f*(.4+K);
if(herbe>0.){float b1=br(vec3(p.x*17.,p.y*17.,1.)),b2=br(vec3(p.x*2.3,p.y*2.3,4.));K*=1.+fl*net*herbe*((b1-.5)*.75+(b2-.5)*.45);K+=vec3(.02,.05,.0)*step(.74,b1)*fl*net*herbe;}
solR=f*(jt*.4+te*.22-.05);diffuseColor.rgb=K;}}
float mu=plat*(1.-smoothstep(.66,.90,abs(nr.y)))*(1.-saturate(vM.z*4.))*step(vM.y,.45);if(mu>.01){float w=fwidth(vR.y)+fwidth(vR.x)*.5+fwidth(vR.z)*.5,net=saturate(1.2-w*4.);if(net>0.){vec3 K=diffuseColor.rgb;float b1=br(vec3(vR.x*3.2,vR.y*.55,vR.z*3.2)),b2=br(vec3(vR.x*11.,vR.y*1.7,vR.z*11.));
${o.sol === 'galet' ? 'float y=vR.y*1.15+b1*1.5,rg=floor(y),fy=fract(y),d=min(fy,1.-fy);float te=hs(vec2(rg,5.))-.5;K*=1.+mu*net*(te*.16+(b2-.5)*.34);K*=1.-mu*net*.22*(1.-smoothstep(.02,.16,d));' : 'float y=vR.y/1.25,rg=floor(y),fy=fract(y),d=min(fy,1.-fy)*1.25;float te=hs(vec2(rg,5.))-.5,jt=1.-smoothstep(.010,.012+max(.02,w),d);K*=1.+mu*net*(te*.10+(b1-.5)*.26+(b2-.5)*.20);K=mix(K,K*vec3(.60,.56,.60),jt*.55*mu*net);K+=mu*net*(1.-smoothstep(.02,.07+w,abs(d-.035)))*.035*(.4+K)*(1.-jt);'}
solR+=mu*net*((b2-.5)*.18+.03);diffuseColor.rgb=K;}}}` : ''))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vM.x+(gr-.5)*.22*(1.-vM.z)' + (o.sol && !o.verre ? '+solR' : '') + ',.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=saturate(vM.y)*uMe;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=pow(max(vC.rgb,0.),vec3(2.2))*max(vM.z,0.)*3.4*vI.w;totalEmissiveRadiance+=vI.rgb*vF.y;')
      .replace('#include <aomap_fragment>', 'float ao=saturate(vC.a);reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=mix(1.,ao,.45);reflectedLight.directSpecular*=mix(1.,ao,.6);')
      .replace('#include <output_fragment>', `outgoingLight=max(outgoingLight,0.);float fr=1.-saturate(dot(normal,normalize(vViewPosition)));outgoingLight+=uL*(${o.lis === undefined ? '.55' : (+o.lis).toFixed(2)}*pow(max(fr,0.),3.)*ao*(.4+.6*saturate(normal.y+.35)))*(diffuseColor.rgb*.7+.3);${o.verre ? 'diffuseColor.a=.16+.7*pow(max(fr,0.),2.2);outgoingLight+=vec3(.08,.12,.13);' : ''}\n#include <output_fragment>`); };
  return m;
}
function profondeur(tex) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.customProgramCacheKey = () => 'cuveprof'; m.onBeforeCompile = s => { s.uniforms.tOs = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HAUT_V).replace('#include <begin_vertex>', 'vec4 oa,ob,oc;os(oa,ob,oc);vec4 p0=vec4(position,1.);vec3 transformed=vec3(dot(oa,p0),dot(ob,p0),dot(oc,p0));vC=vec4(0.);vM=vC;vI=vC;vF=iB;vR=position;'); }; return m; }

const _q = new Qt(), _q2 = new Qt(), _e = new THREE.Euler(), _p = new V3(), _s = new V3(), _m = new M4(), BLANC = [1, 1, 1];
class Troupe { // n copies d'un modèle, chacune avec sa pose
  constructor(scene, mod, max, o = {}) {
    this.mod = mod; this.max = max; this.opts = o; this.n = 0; const tex = o.tex || mod.tex; this.A = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); [this.A, this.B, this.C].forEach(a => a.setUsage(THREE.DynamicDrawUsage)); this.L = [];
    const faire = (a, b, mt, om) => { const g = mod.geo(a, b); g.setAttribute('iA', this.A); g.setAttribute('iB', this.B); g.setAttribute('iC', this.C); const m = new THREE.InstancedMesh(g, mt, max); m.frustumCulled = false; m.count = 0; if (om) { m.castShadow = true; m.customDepthMaterial = profondeur(tex); } m.receiveShadow = o.recoit !== false; if (this.L[0]) m.instanceMatrix = this.L[0].instanceMatrix; else m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); this.L.push(m); return m; };
    faire(0, mod.nop, matiere(tex, o), o.ombre !== false); if (mod.ni > mod.nop && o.vitre !== false) faire(mod.nop, mod.ni, matiere(tex, { ...o, verre: 1 }), false).renderOrder = 3;
  }
  debut() { this.n = 0; }
  // place une copie ; e : {tang, roul, sx, sy, sz, flash, coul, diss, eclat}
  pose(x, y, z, lacet, anim, e = {}) { if (this.n >= this.max) return; _e.set(e.tang || 0, lacet, e.roul || 0, 'YXZ'); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(e.sx || 1, e.sy || 1, e.sz || 1)); this.mat(_m, anim, e); }
  mat(M, anim, e = {}) { const i = this.n++, a = this.A.array, b = this.B.array, c = this.C.array, k = i * 4; if (i >= this.max) { this.n--; return; } M.toArray(this.L[0].instanceMatrix.array, i * 16);
    if (anim) { const q = anim.c, f = anim.image(), j = f | 0; a[k] = q.base + j; a[k + 1] = q.base + (q.boucle ? (j + 1) % q.n : Math.min(j + 1, q.n - 1)); a[k + 2] = f - j; a[k + 3] = anim.prev; b[k] = lisse(anim.mix); } else a[k] = a[k + 1] = a[k + 2] = a[k + 3] = b[k] = 0;
    b[k + 1] = e.flash || 0; b[k + 2] = e.diss || 0; const co = e.coul || BLANC; c[k] = co[0]; c[k + 1] = co[1]; c[k + 2] = co[2]; c[k + 3] = e.eclat === undefined ? 1 : e.eclat; }
  fin() { for (const m of this.L) { m.count = this.n; m.visible = this.n > 0; } if (this.n) { this.L[0].instanceMatrix.needsUpdate = this.A.needsUpdate = this.B.needsUpdate = this.C.needsUpdate = true; } }
}
class Acteur { // un seul exemplaire, mais poses mélangées par calques + retouches os par os
  constructor(scene, mod, o = {}) { this.mod = mod; const n = mod.nb; this.R = new Float32Array(n * 4); this.T = new Float32Array(n * 3); this.S = new Float32Array(n * 3); this.D = new Float32Array(n * 12); this.tex = new THREE.DataTexture(this.D, n * 3, 1, THREE.RGBAFormat, THREE.FloatType); this.tr = new Troupe(scene, mod, 1, { ...o, tex: this.tex }); this.M = new M4(); this.neutre(); this.fk(); }
  neutre() { this.R.fill(0); for (let i = 3; i < this.R.length; i += 4) this.R[i] = 1; this.T.fill(0); this.S.fill(1); }
  masque(noms) { const m = new Float32Array(this.mod.nb), r = new Set(noms.map(n => this.mod.id[n])); this.mod.os.forEach((o, i) => { if (r.has(i) || (o.p >= 0 && m[o.p])) m[i] = 1; }); return m; }
  calque(nom, t, p = 1, masque) { // t en 0..1
    const c = this.mod.clips[nom]; if (!c || p <= 0) return; const nb = this.mod.nb, f = (c.boucle ? ((t % 1) + 1) % 1 * c.n : borne(t, 0, .99999) * (c.n - 1)), i = f | 0, k = f - i, j = c.boucle ? (i + 1) % c.n : Math.min(i + 1, c.n - 1), R = this.R;
    for (let b = 0; b < nb; b++) { const w = p * (masque ? masque[b] : 1); if (w <= 0) continue; const A = (i * nb + b) * 4, B = (j * nb + b) * 4, r = b * 4; let s = 0; for (let q = 0; q < 4; q++) s += c.R[A + q] * c.R[B + q]; s = s < 0 ? -1 : 1; const v = [0, 1, 2, 3].map(q => c.R[A + q] * (1 - k) + s * c.R[B + q] * k); s = v[0] * R[r] + v[1] * R[r + 1] + v[2] * R[r + 2] + v[3] * R[r + 3] < 0 ? -1 : 1; let l = 0; for (let q = 0; q < 4; q++) { R[r + q] = R[r + q] * (1 - w) + s * v[q] * w; l += R[r + q] ** 2; } l = 1 / Math.sqrt(l); for (let q = 0; q < 4; q++) R[r + q] *= l; for (let q = 0; q < 3; q++) { const a = (i * nb + b) * 3 + q, d = (j * nb + b) * 3 + q; this.T[b * 3 + q] = lerp(this.T[b * 3 + q], c.T ? lerp(c.T[a], c.T[d], k) : 0, w); this.S[b * 3 + q] = lerp(this.S[b * 3 + q], c.S ? lerp(c.S[a], c.S[d], k) : 1, w); } }
  }
  tourne(nom, x, y, z) { const b = this.mod.id[nom]; if (b === undefined) return; _q.fromArray(this.R, b * 4); _q2.setFromEuler(_e.set(x, y, z, 'YXZ')); _q2.multiply(_q).toArray(this.R, b * 4); }
  fk() { this.mod.compose(this.R, this.T, this.S, this.D); }
  mos(b, out) { const d = this.D, k = b * 12; return out.set(d[k], d[k + 1], d[k + 2], d[k + 3], d[k + 4], d[k + 5], d[k + 6], d[k + 7], d[k + 8], d[k + 9], d[k + 10], d[k + 11], 0, 0, 0, 1); }
  point(nom, out) { const p = this.mod.points[nom]; return p ? out.fromArray(p.p).applyMatrix4(this.mos(p.os, _m)) : out.set(0, 1, 0); }
  ik(n1, n2, n3, cible, pole, main) { // bras à deux os ; cible et pôle en repère du personnage
    const id = this.mod.id, a = id[n1], b = id[n2], c = id[n3], O = this.mod.os; if (a === undefined || b === undefined) return; const P = this.mos(O[a].p, new M4()), qP = new Qt().setFromRotationMatrix(P), h = new V3().fromArray(O[a].t).applyMatrix4(P), ha = new V3().fromArray(O[a].t), hb = new V3().fromArray(O[b].t), hc = new V3().fromArray(c === undefined ? O[b].q : O[c].t), l1 = ha.distanceTo(hb), l2 = hb.distanceTo(hc), u = cible.clone().sub(h); let d = borne(u.length(), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3); u.normalize(); const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), e = Math.sqrt(Math.max(0, l1 * l1 - q * q)), n = pole.clone().addScaledVector(u, -pole.dot(u)).normalize(), g = h.clone().addScaledVector(u, q).addScaledVector(n, e), t = h.clone().addScaledVector(u, d);
    const r0 = hb.clone().sub(ha.clone().lerp(hc, l1 / (l1 + l2))); if (r0.length() < .004) r0.set(0, 0, -1); const base = (z, x) => { z = z.clone().normalize(); x = x.clone().addScaledVector(z, -x.dot(z)).normalize(); return new Qt().setFromRotationMatrix(new M4().makeBasis(x, new V3().crossVectors(z, x), z)); };
    const wa = base(g.clone().sub(h), n).multiply(base(hb.clone().sub(ha), r0).invert()), wb = base(t.clone().sub(g), n).multiply(base(hc.clone().sub(hb), r0).invert()); qP.clone().invert().multiply(wa).toArray(this.R, a * 4); wa.clone().invert().multiply(wb).toArray(this.R, b * 4); if (main && c !== undefined) wb.clone().invert().multiply(main).toArray(this.R, c * 4);
  }
  dessine(e) { this.tex.needsUpdate = true; this.tr.debut(); this.tr.mat(this.M, null, e); this.tr.fin(); }
}
