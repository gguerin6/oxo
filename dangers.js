// Tirs et dangers, lisibles d'un coup d'œil : comètes modelées (blender/effets.py), zones d'impact au sol, annonce d'attaque.
// Zones : toutes celles qui se touchent ne font qu'UNE tache, avec un seul bord. Elle se remplit ; pleine, ça tombe.
class Zones {
  constructor(sc) {
    const M = this.M = 16, N = this.NC = 8, V = (N + 1) ** 2, g = this.g = new THREE.BufferGeometry(), A = (k, n) => { const a = new THREE.BufferAttribute(new Float32Array(M * V * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array; };
    this.p = A('position', 3); this.q = A('q', 2); const I = []; for (let z = 0; z < M; z++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = z * V + i * (N + 1) + j; I.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } g.setIndex(I); this.V = V;
    this.Z = []; this.Y = []; for (let i = 0; i < M; i++) { this.Z.push(new THREE.Vector4()); this.Y.push(new THREE.Vector4()); }
    // Z : x, z, rayon, remplissage | Y : hauteur, opacité, Oxo dedans, apparition
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: temps, n: { value: 0 }, Z: { value: this.Z }, Y: { value: this.Y } },
      vertexShader: 'attribute vec2 q;varying vec2 w,k;void main(){w=position.xz;k=q;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 w,k;uniform float t;uniform int n;uniform vec4 Z[${M}],Y[${M}];float un(float a,float b,float s){float h=max(0.,s-abs(a-b))/s;return min(a,b)-h*h*s*.25;}
void main(){int me=int(k.x+.5),own=-1;float y=Y[me].x,bd=1e5,D=1e5,F=1e5,al=0.,dd=0.,pl=0.;for(int i=0;i<${M};i++){if(i>=n)break;if(abs(Y[i].x-y)>.5)continue;float l=length(w-Z[i].xy),d=l-Z[i].z*Y[i].w;if(d<bd){bd=d;own=i;}D=un(D,d,.5);F=un(F,l-Z[i].z*Y[i].w*Z[i].w,.45);if(d<.1){al=max(al,Y[i].y);dd=max(dd,Y[i].z);pl=max(pl,Z[i].w);}}
if(own!=me||D>.06)discard;float e=max(fwidth(D),.004),L=.085+e*.6,bord=smoothstep(e,-e,D)*smoothstep(-L-e,-L+e,D),clair=smoothstep(-L-e,-L+e,D+.0)*0.+smoothstep(-L*1.55-e,-L*1.55+e,D)*smoothstep(-L+e,-L-e,D),in_=smoothstep(e,-e,D);
float f=smoothstep(.03,-.03,F)*in_,fb=smoothstep(.10,.0,abs(F+.05))*in_*step(.04,pl)*(1.-smoothstep(.9,1.,pl)),fin=smoothstep(.80,1.,pl),bat=.5+.5*sin(t*(13.+12.*fin));
vec3 C=vec3(2.05,.20,.13);float a=in_*(.24+.10*dd*bat);vec3 c=C*.9*a;a=mix(a,.60+.16*fin,f);c=mix(c,mix(C,vec3(2.5,.75,.25),fin*bat*.7)*(.60+.16*fin),f);c=mix(c,vec3(2.3,1.15,.55)*.8,fb*.8);a=mix(a,.85,fb*.8);c=mix(c,vec3(1.35,1.16,.92)*.8,clair);a=mix(a,.8,clair);c=mix(c,C*(1.+.25*dd*bat),bord);a=mix(a,1.,bord);gl_FragColor=vec4(c,a)*al*k.y;}` }));
    this.m.frustumCulled = false; this.m.renderOrder = 3; sc.add(this.m); this.L = [];
  }
  // une zone : centre, rayon, remplissage 0..1, âge, opacité ; o garde le relief déjà mesuré
  met(x, y, z, r, k, age, al, o) { this.L.push({ x, y, z, r, k: borne(k), age, al, o }); }
  dessine() {
    const L = this.L; this.L = []; if (L.length > this.M) { L.sort((a, b) => b.k - a.k); L.length = this.M; } const n = L.length, N = this.NC, J = G.J; this.m.visible = n > 0; this.m.material.uniforms.n.value = n; if (!n) return;
    L.forEach((e, i) => {
      const s = e.r + .35, o = e.o; if (!o.rel || Math.abs(o.rx - e.x) + Math.abs(o.rz - e.z) > .04 || o.rr !== e.r) { const R = o.rel = o.rel || new Float32Array(this.V * 2); o.rx = e.x; o.rz = e.z; o.rr = e.r; let j = 0; for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { const h = solY(e.x + (b / N * 2 - 1) * s, e.z + (a / N * 2 - 1) * s, e.y + .55), ok = Math.abs(h - e.y) < .5; R[j++] = ok ? h : e.y; R[j++] = ok ? 1 : 0; } }
      let p = i * this.V * 3, q = i * this.V * 2, j = 0; for (let a = 0; a <= N; a++) for (let b = 0; b <= N; b++) { this.p[p++] = e.x + (b / N * 2 - 1) * s; this.p[p++] = o.rel[j++] + .05; this.p[p++] = e.z + (a / N * 2 - 1) * s; this.q[q++] = i; this.q[q++] = o.rel[j++]; }
      const u = borne(e.age / .16) - 1, ap = 1 + 2.4 * u * u * u + 1.4 * u * u; this.Z[i].set(e.x, e.z, e.r, e.k); this.Y[i].set(e.y, e.al * borne(e.age / .08), Math.hypot(J.x - e.x, J.z - e.z) < e.r + .3 && Math.abs(J.y - e.y) < 1.5 ? 1 : 0, Math.max(.05, ap));
    });
    this.g.setDrawRange(0, n * N * N * 6); for (const k of ['position', 'q']) { const a = this.g.attributes[k]; a.updateRange.count = n * this.V * a.itemSize; a.needsUpdate = true; }
  }
}
// Formes replacées à chaque image (comètes, points d'exclamation) : mêmes modèles que les bouffées, ils suivent leur porteur.
class Porteurs {
  constructor(sc, B, nom, N, frag) {
    const s = B.F[nom].g, g = this.g = new THREE.InstancedBufferGeometry(); this.N = N; for (const k of ['position', 'normal', 'aC']) g.setAttribute(k, s.attributes[k]); g.setIndex(s.index); this.a = {}; for (const k of ['iP', 'iD', 'i0', 'i1', 'i2']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); this.a[k] = a; }
    // iP : position, rayon | iD : direction, longueur | i0..i2 : couleurs (w : hasard, rotation, -)
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: temps }, vertexShader: 'attribute vec4 aC,iP,iD,i0,i1,i2;varying vec3 n,vp,pl,k0,k1,k2;varying vec4 c;varying float h,ax;void main(){c=aC;k0=i0.rgb;k1=i1.rgb;k2=i2.rgb;h=i0.w;pl=position;vec3 d=iD.xyz,x=normalize(abs(d.y)<.95?cross(d,vec3(0.,1.,0.)):vec3(1.,0.,0.)),y=cross(x,d);float s=sin(i1.w),o=cos(i1.w);mat3 R=mat3(x*o+y*s,d,y*o-x*s);vec3 P=iP.xyz+R*(vec3(position.x*iP.w,position.y*iD.w,position.z*iP.w));n=R*(normal/vec3(iP.w,iD.w,iP.w));vp=cameraPosition-P;ax=abs(dot(normalize(vp),normalize(d)));gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}', fragmentShader: `varying vec3 n,vp,pl,k0,k1,k2;varying vec4 c;varying float h,ax;uniform float t;${BRUIT_F}\n${frag}` })); this.m.frustumCulled = false; this.m.visible = false; sc.add(this.m); this.n = 0;
  }
  met(x, y, z, dx, dy, dz, r, l, K, h, rot) { if (this.n >= this.N) return; const i = this.n++, A = this.a, w = (a, p, q, u, v) => { const k = i * 4, t = a.array; t[k] = p; t[k + 1] = q; t[k + 2] = u; t[k + 3] = v; }; w(A.iP, x, y, z, r); w(A.iD, dx, dy, dz, l); w(A.i0, ...K[0], h); w(A.i1, ...K[1], rot); w(A.i2, ...K[2], 0); }
  fin() { const n = this.n; this.n = 0; this.m.visible = n > 0; this.g.instanceCount = n; if (n) for (const k in this.a) { const a = this.a[k]; a.updateRange.count = n * 4; a.needsUpdate = true; } }
}
const PRES_F = 'float pr=length(vp);if(pr<5.&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>smoothstep(.9,2.6,pr))discard;';
// comète : cœur clair vu de face, couleur vive sur les flancs, queue que le vent déchire
const COMETE_F = `void main(){${PRES_F}float b=br(vec3(pl.x*1.6+h*9.,pl.y*4.5+t*9.,pl.z*1.6));if(b*.55+.28<(1.-c.g)*.66-.12)discard;vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;float nv=max(0.,dot(N,normalize(vp))),q=c.r*.62+nv*.44+(b-.5)*.3-.14*(1.-c.b);vec3 C=q>.72?mix(k1,k0,smoothstep(.72,.98,q)):mix(k2,k1,smoothstep(.26,.60,q));gl_FragColor=vec4(C,1.);}`;
const BALLE_F = `void main(){${PRES_F}vec3 N=normalize(n);float nv=max(0.,dot(N,normalize(vp))),q=mix(nv*.74+c.r*.28,1.12-.78*length(pl.xz),smoothstep(.55,.95,ax))+(c.b-.5)*.24;vec3 C=q>.66?mix(k1,k0,smoothstep(.66,.90,q)):mix(k2,k1,smoothstep(.20,.50,q));gl_FragColor=vec4(C,1.);}`; // balle : lisse, cœur clair, bord franc
const ALERTE_F = `void main(){${PRES_F}if(c.g<.5){if(gl_FrontFacing)discard;gl_FragColor=vec4(k2,1.);return;}if(!gl_FrontFacing)discard;vec3 N=normalize(n);float d=dot(N,normalize(vec3(.3,.8,.4)))*.5+.5,nv=max(0.,dot(N,normalize(vp)));vec3 C=mix(k1*.72,k1,smoothstep(.25,.55,d));C=mix(C,k0,smoothstep(.80,.90,d)*smoothstep(.3,.7,nv));gl_FragColor=vec4(C,1.);}`;
