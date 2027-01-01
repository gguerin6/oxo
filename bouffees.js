// Effets en volume : formes modelées dans Blender (blender/effets.py), simulées sur la carte graphique.
// Elles sont opaques et ombrées : elles restent lisibles sur un sol clair comme sur un ciel sombre.
const FORMES = { bouffee: 150, bouffee2: 150, nuee: 300, eclat: 70, etoile: 90, flamme: 14, fouet: 3, couronne: 24, goutte: 260, boulon: 60, ecrou: 60, ressort: 40, latte: 70, tesson: 110, rouage: 50, vague: 8, comete: 1, alerte: 1, balle: 1 };
const ALLURE = { nuage: 0, file: 1, fouet: 7, lame: 2, debout: 3, vole: 4, vague: 5, face: 6 }; // façon de bouger et de tourner
class Bouffees {
  constructor(sc) {
    const mod = new Modele('effets'), g0 = mod.geo(0, mod.ni), A = g0.attributes, ix = g0.index.array; this.F = {};
    const mat = this.mat = new THREE.ShaderMaterial({ uniforms: { t: temps }, vertexShader: `attribute vec4 aC,iP,iV,iD,iE,i0,i1,i2;uniform float t;varying vec3 n,vp,pl;varying vec4 c;varying vec3 k0,k1,k2;varying vec4 z;
mat3 tourne(vec3 u,float q){float s=sin(q),c=cos(q),o=1.-c;return mat3(o*u.x*u.x+c,o*u.x*u.y+u.z*s,o*u.x*u.z-u.y*s,o*u.x*u.y-u.z*s,o*u.y*u.y+c,o*u.y*u.z+u.x*s,o*u.x*u.z+u.y*s,o*u.y*u.z-u.x*s,o*u.z*u.z+c);}
void main(){float A=t-iP.w,a=A/iV.w;c=aC;k0=i0.rgb;k1=i1.rgb;k2=i2.rgb;pl=position;if(a<0.||a>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
float g=iD.x,f=max(iD.y,.001),md=iD.z,s0=i0.w,s1=i1.w,h=i2.w,q=6.283*h+iE.y*A;vec3 v=iV.xyz,w=iP.xyz+v*(1.-exp(-f*A))/f,p=position,N=normal;float s=mix(s0,s1,1.-pow(1.-a,3.));mat3 R;
if(md<.5){s*=1.-pow(smoothstep(.42,1.,a),1.5);R=tourne(normalize(vec3(h-.5,.6,fract(h*7.)-.5)),q);w.y-=.5*g*A*A;}
else if(md<1.5){vec3 d=v;d.y-=g*A;float l=length(d);d=l>1e-4?d/l:vec3(0.,1.,0.);vec3 x=normalize(abs(d.y)<.95?cross(d,vec3(0.,1.,0.)):vec3(1.,0.,0.)),y=cross(x,d);R=mat3(x,d,y)*tourne(vec3(0.,1.,0.),6.283*h);s*=min(1.,(1.-a)*3.);w.y-=.5*g*A*A;}
else if(md<2.5){R=tourne(vec3(0.,1.,0.),iE.z+iE.y*a);}
else if(md<3.5){R=tourne(vec3(0.,1.,0.),6.283*h);p.y*=1.15*sin(3.1416*min(1.,.25+a*.85))+.02;p.xz*=.75+.6*a;}
else if(md<4.5){float y0=max(0.,iP.y-iE.x),T=(v.y+sqrt(max(0.,v.y*v.y+2.*g*y0)))/g,b=A-T,u=A;if(b<0.)w.y=iP.y+v.y*A-.5*g*A*A;else{float v2=.40*(g*T-v.y),e=min(b,2.*v2/g);w.y=iE.x+v2*e-.5*g*e*e;u=T+.45*e;}w.y+=s1*.3;w.xz=iP.xz+v.xz*u;R=tourne(normalize(vec3(h-.5,fract(h*13.)-.5,fract(h*29.)-.5)),6.283*h+iE.y*u);s=s1*min(1.,(1.-a)*5.);}
else if(md<5.5){float r0=length(p.xz),k=min(1.,A*9.)*min(1.,(1.-a)*6.),r=max(.05,iE.z+iE.w*A+(r0-10.)*iD.w*(.5+.5*k));vec2 d=p.xz/r0;p=vec3(d.x*r,p.y*iD.w*k,d.y*r);R=mat3(1.);s=1.;w=iP.xyz;}
else if(md>6.5){float u=clamp(A/.20,0.,1.),te=mix(-.10,6.75,u*u*(3.-2.*u)),e=smoothstep(.45,1.,a);R=tourne(vec3(0.,1.,0.),iE.z-3.525+te+.5*e);float r0=length(p.xz),ro=.9+(r0-.9)*(1.-.45*e)+.30*e;p.xz*=ro/r0;p.y*=1.-.75*e*e;s=s1;c.b=te/5.096;}
else{vec3 x=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),y=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);R=mat3(x,y,cross(x,y))*tourne(vec3(0.,0.,1.),q);w.y-=.5*g*A*A;s*=min(1.,(1.-a)*3.);}
if(md<1.5||md>5.5&&md<6.5)w.y=max(w.y,iE.x);vec3 P=w+R*p*s;n=R*N;vp=cameraPosition-P;z=vec4(a,h,iD.w,md);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      fragmentShader: `varying vec3 n,vp,pl;varying vec4 c;varying vec3 k0,k1,k2;varying vec4 z;${BRUIT_F}
void main(){float md=z.w,pr=length(vp);if(pr<6.&&(md<4.5||md>5.5&&md<6.5)&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>(md>1.5&&md<2.5?smoothstep(1.,2.2,pr):smoothstep(2.,5.6,pr)))discard;float a=z.x,emi=md>4.5&&md<5.5?.8:z.z,feu=0.;vec3 N=normalize(n);float nv=max(0.,dot(N,normalize(vp))),b=br(pl*(md>4.5&&md<5.5?1.6:3.1)+z.y*41.),q;
if(md<.5){q=a*1.5-.30*c.r*(1.-a)+(b-.5)*.45;}
else if(md>1.5&&md<2.5){float u=a*1.7;if(c.g>u||c.g<u-.85+.25*(b-.5))discard;q=(1.-c.r)*.75+.35*(1.-smoothstep(u-.8,u,c.g));}
else if(md>2.5&&md<3.5){if(b*.8+.2<smoothstep(.55,1.,a))discard;q=.55-.5*c.r;}
else if(md>4.5&&md<5.5){if(c.g<.30+.05*sin(atan(pl.z,pl.x)*21.+a*5.))discard;q=.64-.70*smoothstep(.25,.95,c.r)+(b-.5)*.10;}
else if(md>3.5&&md<4.5)q=.33;else if(md>6.5){float u=atan(pl.z,pl.x)*.9,f=br(vec3(length(pl.xz)*7.,pl.y*9.,u*5.)+z.y*31.);if(c.g<1.-c.b||c.g<smoothstep(.30,1.05,a)*1.35-.30*f)discard;q=.80-.82*smoothstep(.45,.88,c.r+(f-.5)*.55);}else q=1.-c.r;
vec3 C=q<.33?mix(k0,k1,clamp(q/.33,0.,1.)):q<.58?mix(k1,k1*vec3(.62,.34,.42),(q-.33)/.25*min(1.,emi*2.)):mix(mix(k1,k1*vec3(.62,.34,.42),min(1.,emi*2.)),k2,clamp((q-.58)/.25,0.,1.));C=mix(C,k1*1.1,feu);float ch=emi*(1.-smoothstep(.25,.75,q)),d=dot(N,normalize(vec3(.45,.8,.35)))*.5+.5,o=mix(.70,1.08,smoothstep(.34,.66,d))*mix(.72,1.06,c.a);if(md<.5)o=mix(o,1.+.16*(o-.8),.55*(1.-emi)*smoothstep(.5,1.,k1.r));if(md>3.5&&md<4.5)o*=.35+.9*c.b;
C*=mix(o,1.,ch);C*=mix(mix(vec3(.66,.52,.66),vec3(.85,.52,.44),max(ch,feu))+vec3(.20,.30,.24)*(md<.5?(1.-emi)*smoothstep(.5,1.,k1.r):0.),vec3(1.),smoothstep(.06,.42,nv));gl_FragColor=vec4(C,1.);}` });
    for (const nom in FORMES) { const os = mod.id[nom], T = mod.os[os].t, N = FORMES[nom], V = new Map(), P = [], Nn = [], K = [], I = []; for (let i = 0; i < ix.length; i++) { const v = ix[i]; if (A.aI.getX(v) !== os) continue; let w = V.get(v); if (w === undefined) { V.set(v, w = V.size); P.push(A.position.getX(v) - T[0], A.position.getY(v) - T[1], A.position.getZ(v) - T[2]); Nn.push(A.normal.array[v * 4], A.normal.array[v * 4 + 1], A.normal.array[v * 4 + 2], 0); for (let j = 0; j < 4; j++) K.push(A.aC.array[v * 4 + j]); } I.push(w); }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(Nn), 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(K), 4, true)); g.setIndex(I); const at = {}; for (const k of ['iP', 'iV', 'iD', 'iE', 'i0', 'i1', 'i2']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); at[k] = a; } for (let i = 0; i < N; i++) at.iP.array[i * 4 + 3] = -99;
      const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; g.instanceCount = 0; sc.add(m); this.F[nom] = { m, g, at, N, i: 0, haut: 0, fin: -1, neuf: false }; }
  }
  // l'effet numéro i d'une forme suit un point mobile
  suit(nom, i, x, y, z) { const f = this.F[nom], t = f.at.iP.array, k = i * 4; t[k] = x; t[k + 1] = y; t[k + 2] = z; f.neuf = true; }
  nettoie() { for (const k in this.F) { const f = this.F[k]; f.fin = -1; f.i = f.haut = 0; for (let i = 0; i < f.N; i++) f.at.iP.array[i * 4 + 3] = -99; f.neuf = true; } }
  // met(forme, allure, x, y, z, vx, vy, vz, vie, [chaud, milieu, froid], taille0, taille1, options) ; options : g, f, sol, w (vitesse de rotation), a (lacet), b, e (éclat propre, ou hauteur d'une vague), retard
  met(nom, al, x, y, z, vx, vy, vz, vie, K, s0, s1, o = {}) {
    const f = this.F[nom]; if (temps.value > f.fin) f.i = f.haut = 0; const k = f.i * 4, A = f.at, w = (a, p, q, r, s) => { const t = a.array; t[k] = p; t[k + 1] = q; t[k + 2] = r; t[k + 3] = s; }, t0 = temps.value + (o.retard || 0);
    w(A.iP, x, y, z, t0); w(A.iV, vx, vy, vz, vie); w(A.iD, o.g || 0, o.f || 0, ALLURE[al], o.e || 0); w(A.iE, o.sol === undefined ? -999 : o.sol, o.w || 0, o.a || 0, o.b || 0); w(A.i0, K[0][0], K[0][1], K[0][2], s0); w(A.i1, K[1][0], K[1][1], K[1][2], s1); w(A.i2, K[2][0], K[2][1], K[2][2], Math.random()); f.fin = Math.max(f.fin, t0 + vie); f.i = (f.i + 1) % f.N; f.haut = Math.max(f.haut, f.i || f.N); f.neuf = true; return k / 4;
  }
  avance() { for (const k in this.F) { const f = this.F[k]; f.m.visible = temps.value <= f.fin && f.haut > 0; if (!f.m.visible) continue; f.g.instanceCount = f.haut; if (f.neuf) { for (const a in f.at) { f.at[a].updateRange.count = f.haut * 4; f.at[a].needsUpdate = true; } f.neuf = false; } } }
}
// une couleur d'effet ramenée à une intensité donnée et ravivée : l'image finale pâlit les couleurs fortes
const regle = (C, m, v = 1.5) => { const k = Math.max(C[0], C[1], C[2], .01); return C.map(c => m * Math.pow(Math.max(0, c / k), v)); }, mele = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const braise = C => [mele(regle(C, 3.2), [3.8, 2.9, 1.1], .6), regle(C, 2.3), mele([.20, .13, .20], regle(C, .25), .35)]; // jaune chaud, couleur vive, suie teintée
const mat3t = C => { const k = Math.max(...C) > .5 ? 1.8 : 1.15; C = C.map(x => x * k); return [C.map(x => x * 1.12 + .03), C, C.map(x => x * .86)]; }; // poussière et vapeur claires, suie sombre
