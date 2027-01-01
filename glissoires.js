/* Glissoires : tubes courbés le long des parcours, bouches animées, colliers, berceaux, piliers et flotteurs. Modèles : blender/rails.py et blender/tubes.py */
const BOUCHES = { port: 'ra_poisson', canards: 'ra_poisson', jardin: 'ra_corolle', buanderie: 'ra_robinet', arene: 'ra_robinet', phare: 'ra_coquille', mousse: 'ra_coquille' };
class Glissoires {
  static pieces = [['poisson', 12], ['corolle', 6], ['coquille', 10], ['robinet', 8], ['collier', 150], ['berceau', 60], ['fut', 230], ['socle', 50], ['flotteur', 30]];
  static pret() { return Glissoires.pieces.every(([n]) => MODELES['ra_' + n] && MODELES['ra_' + n].b); }
  constructor(c) {
    this.c = c; this.b = []; this.k = []; this.p = []; const v = new V3(), t = new V3(), A = c.L.attaches, id = k => k.split('.')[0];
    for (const R of c.rails) {
      const r = R.o.r || .34, e = r / .42, n = R.p.length, cou = sRVB(R.o.c[0]).map(x => Math.min(1.6, .25 + x * 1.5));
      for (const fin of [0, 1]) { // une bouche à chaque bout, tournée vers l'extérieur
        const a = R.p[fin ? n - 1 : 0], b = R.p[fin ? n - 3 : 2]; let k = R.o.k, m = 1e9; if (!k) for (const q in A) { const d = A[q].distanceTo(a); if (d < m) { m = d; k = id(q); } } t.copy(a).sub(b).normalize();
        this.b.push({ R, fin, n: BOUCHES[k] || 'ra_poisson', x: a.x + t.x * .1, y: a.y - r + t.y * .1, z: a.z + t.z * .1, a: Math.atan2(t.x, t.z), tang: -Math.asin(borne(t.y, -1, 1)), e, an: null });
      }
      const app = []; for (let s = R.o.k === 'canards' ? 1e9 : 5; s < R.L - 4; s += R.o.pas || 13) { // pilier (sauf aux Canards, déjà portés par leur toboggan) : on le décale s'il tombait dans un mur, une marche ou un meuble
        let ok = null; for (const d of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { const u = s + d; if (u < 3 || u > R.L - 3) continue; R.a(u, v, t); const q = { x: v.x, z: v.z }, sol = c.solY(v.x, v.z, v.y - 1.2), mer = sol < MER + .05, bas = mer ? MER : sol, haut = v.y - 2 * r - .34 * e; if (haut - bas < 1.1 || haut - bas > 27) continue; const Y = []; for (let y = .5; y < haut - bas; y += 1.1) Y.push(bas + y); const vis = this.vise(v.x, haut + .5, v.z); let mal = vis > bas + (mer ? .5 : .35) ? 1.5 : mer ? 0 : c.heurte(q, .6, bas, Y) ? 2 : 0; if (mer) { for (let i = 0; i < 6; i++) if (c.solY(v.x + Math.cos(i * 1.047) * .55, v.z + Math.sin(i * 1.047) * .55, haut) > bas + .3) { mal += 1; break; } } else for (let i = 0; i < 6; i++) if (Math.abs(c.solY(v.x + Math.cos(i * 1.047) * .7, v.z + Math.sin(i * 1.047) * .7, bas + .4) - bas) > .12) mal += .4; for (const o of c.rails) if (o !== R || 1) for (let i = 0; i < o.p.length; i += 2) { const w = o.p[i]; if (w.y < haut - .6 && w.y > bas && Math.hypot(w.x - v.x, w.z - v.z) < .9) { mal += 1; break; } } if (!ok || mal < ok.mal) ok = { mal, s: u, x: v.x, z: v.z, haut, bas, mer, a: Math.atan2(t.x, t.z) }; if (!mal) break; }
        if (!ok || ok.mal >= 1.5) continue; const b0 = ok.mer ? -3.6 : ok.bas + .42, h = ok.haut - b0; app.push(ok.s); this.p.push({ ...ok, y: ok.haut, e, r, b0, m: Math.max(1, Math.round(h / 3)), h, cou });
      }
      const pc = Tubes.M ? R.L / Tubes.nb(R) / 2 : 3.2; for (let s = Tubes.M ? pc : 2.4; s < R.L - 1.6; s += pc) { // colliers sur les changements de couleur
        if (app.some(u => Math.abs(u - s) < .75)) continue; R.a(s, v, t); this.k.push({ x: v.x, y: v.y - r, z: v.z, a: Math.atan2(t.x, t.z), tang: -Math.asin(borne(t.y, -1, 1)), e }); }
    }
  }
  vise(x, y, z) { const r = this.rc = this.rc || new THREE.Raycaster(); r.set(new V3(x, y, z), new V3(0, -1, 0)); let h = -9; for (const I of this.c.iles) if (I.g && !I.mobile && I.k !== 'horizon' && Math.hypot(I.x - x, I.z - z) < 75) { const o = r.intersectObject(I.g, true)[0]; if (o && o.point.y > h) h = o.point.y; } return h; }
  gobe(R, s) { for (const b of this.b) if (b.R === R && b.an && Math.abs(s - (b.fin ? R.L : 0)) < 4) b.an.joue('gobe', 1, true, .05); }
  dessine(vu, T, dt) {
    const J = G.J, r = J.rail && J.rail.R ? J.rail : null; if (r) { if (r.R !== this.der) this.gobe(r.R, r.s); this.der = r.R; this.ds = r.s; } else if (this.der) { this.gobe(this.der, this.ds); this.der = null; }
    for (const b of this.b) { b.an = b.an || new Anim(T[b.n].mod, 'repos'); if (!vu(b, 85)) continue; if (b.an.c.nom === 'gobe' && b.an.fini) b.an.joue('repos'); b.an.avance(dt); T[b.n].pose(b.x, b.y, b.z, b.a, b.an, { tang: b.tang, sx: b.e, sy: b.e, sz: b.e }); }
    for (const k of this.k) if (vu(k, 58)) T.ra_collier.pose(k.x, k.y, k.z, k.a, null, { tang: k.tang, sx: k.e, sy: k.e, sz: k.e });
    for (const p of this.p) { if (!vu(p, 140)) continue; const pres = vu(p, 75), y = p.h / p.m / 3; if (pres) T.ra_berceau.pose(p.x, p.y, p.z, p.a, null, { sx: p.e, sy: p.e, sz: p.e }); for (let i = 0; i < p.m; i++) T.ra_fut.pose(p.x, p.b0 + i * p.h / p.m, p.z, 0, null, { sy: y }); if (p.mer) { if (vu(p, 110)) T.ra_flotteur.pose(p.x, MER + .06, p.z, p.a + 1.2, this.c.A.ra_flotteur.repos); } else if (pres) T.ra_socle.pose(p.x, p.bas - .01, p.z, p.a, null); }
  }
}

// ---------- les tubes : tronçons de 6,4 m modélisés, courbés le long du parcours, par morceaux de quatre ----------
const STYLES = { port: 'tole', arene: 'tole', jardin: 'tige', buanderie: 'anneau', phare: 'nacre', canards: 'bouee', mousse: 'mousse' }, TRONC = 6.4;
class Tubes {
  static M = null; static L = []; static pal = new Map();
  static nb(R) { return Math.max(1, Math.round(R.L / TRONC)); }
  static style(R) { const o = R.o; if (o.k) return STYLES[o.k] || 'tole'; const b = (o.bouts || []).map(x => x.split('.')[0]); return b.includes('mousse') ? 'mousse' : b.includes('phare') && !b.includes('buanderie') ? 'nacre' : b.includes('buanderie') && b.length > 1 ? 'anneau' : 'tole'; }
  static prepare() {
    this.M = null; this.L = []; const N = ['tole', 'tige', 'anneau', 'nacre', 'bouee', 'mousse', 'loin'], ok = n => MODELES['ra_tube_' + n] && MODELES['ra_tube_' + n].b; if (!ok('tole') || !ok('loin')) return; const M = {};
    for (const n of N) if (ok(n)) { const m = new Modele('ra_tube_' + n), g = m.geo(0, m.ni), a = g.attributes; M[n] = { n, P: a.position.array, N: a.normal.array, C: a.aC.array, m: a.aM.array, I: g.index.array, nv: a.position.count }; }
    const t = new THREE.DataTexture(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), 3, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; this.mat = matiere(t, { lis: .2, grain: 3, env: .9, teinte: .84 }); this.om = profondeur(t); const un = (...v) => new THREE.InstancedBufferAttribute(new Float32Array(v), 4); this.zero = un(0, 0, 0, 0); this.M = M;
  }
  // rouge, vert et bleu purs du modèle -> couleurs du parcours ; un tronçon sur deux prend la troisième
  static teintes(m, c, imp) {
    const cle = m.n + c.join() + imp; let T = this.pal.get(cle); if (T) return T; const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), K = [hx(imp && c[2] ? c[2] : c[0]), hx(c[1]), hx(imp || !c[2] ? c[0] : c[2])], C = m.C; T = new Uint8Array(C.length);
    for (let i = 0; i < C.length; i += 4) { const v = [C[i], C[i + 1], C[i + 2]]; let k = -1; for (let q = 0; q < 3; q++) { const a = v[(q + 1) % 3], b = v[(q + 2) % 3]; if (a === b && v[q] > a && (v[q] === 255 || a === 0)) k = q; } for (let q = 0; q < 3; q++) T[i + q] = k < 0 ? v[q] : v[(k + 1) % 3] ? K[k][q] + (255 - K[k][q]) * v[(k + 1) % 3] / 255 : K[k][q] * v[k] / 255; T[i + 3] = C[i + 3]; }
    this.pal.set(cle, T); return T;
  }
  static pose(R) { // un maillage par morceau ; la version détaillée se construit quand on approche
    const G = new THREE.Group(), n = this.nb(R), pas = R.L / n, v = new V3(), m = this.M[this.style(R)] || this.M.tole; R.tub = [];
    for (let a = 0; a < n; a += 4) {
      const b = Math.min(n, a + 4), c = R.a((a + b) / 2 * pas, new V3()).clone(); let r = 0; for (let s = a * pas; s <= b * pas + .01; s += .8) r = Math.max(r, R.a(s, v).distanceTo(c)); const q = { R, m, a, b, pas, c, r: r + 1, e: 1, iC: new THREE.InstancedBufferAttribute(new Float32Array([1, 1, 1, 1]), 4) };
      q.loin = this.courbe(q, this.M.loin); const o = q.o = new THREE.Mesh(q.loin, this.mat); o.customDepthMaterial = this.om; o.castShadow = o.receiveShadow = true; o.position.copy(c); o.matrixAutoUpdate = false; o.updateMatrix(); G.add(o); this.L.push(q); R.tub.push(q);
    }
    R.m = G; return G;
  }
  static courbe(q, m) {
    const { R, a, b, pas, c } = q, n = b - a, nv = m.nv, r = R.o.r || .34, e = r / .42, P = new Float32Array(n * nv * 3), N = new Int8Array(n * nv * 4), C = new Uint8Array(n * nv * 4), A = new Uint8Array(n * nv * 4), I4 = new Uint8Array(n * nv * 4), W = new Uint8Array(n * nv * 4), I = n * nv > 65535 ? new Uint32Array(n * m.I.length) : new Uint16Array(n * m.I.length);
    // repères tous les 20 cm : place, avant, côté, haut
    const s0 = a * pas, L = n * pas, nf = Math.ceil(L / .2) + 1, F = new Float32Array(nf * 9), p = new V3(), t = new V3(), u = new V3(), d = new V3(), h = new V3(0, 1, 0);
    for (let i = 0; i < nf; i++) { const s = s0 + L * i / (nf - 1); R.a(s + .5, t); R.a(s - .5, u); t.sub(u).normalize(); R.a(s, p); d.crossVectors(t, h).normalize(); u.crossVectors(d, t); F.set([p.x - c.x, p.y - r - c.y, p.z - c.z, d.x, d.y, d.z, u.x, u.y, u.z], i * 9); }
    for (let k = 0; k < n; k++) { const o = k * nv; C.set(this.teintes(m, R.o.c, (a + k) % 2), o * 4); A.set(m.m, o * 4); for (let i = 0, j = k * m.I.length; i < m.I.length; i++) I[j + i] = m.I[i] + o;
      for (let i = 0; i < nv; i++) { const x = m.P[i * 3] * e, y = m.P[i * 3 + 1] * e, z = -m.P[i * 3 + 2], f = borne((k + z / TRONC) / n) * (nf - 1), g = Math.min(nf - 2, f | 0), w = f - g, K = g * 9, D = j => F[K + j] * (1 - w) + F[K + 9 + j] * w, sx = D(3), sz = D(5), ux = D(6), uy = D(7), uz = D(8), ax = uy * sz, ay = uz * sx - ux * sz, az = -uy * sx, v = o + i; // avant = haut x côté
        // ce qui dépasse du tronçon (feuilles) suit la tangente du bout
        const dz = z < 0 ? z : z > TRONC ? z - TRONC : 0; P[v * 3] = D(0) + sx * x + ux * y + ax * dz; P[v * 3 + 1] = D(1) + uy * y + ay * dz; P[v * 3 + 2] = D(2) + sz * x + uz * y + az * dz;
        const nx = m.N[i * 4], ny = m.N[i * 4 + 1], nz = -m.N[i * 4 + 2]; N[v * 4] = borne((sx * nx + ux * ny + ax * nz) / 127, -1, 1) * 127; N[v * 4 + 1] = borne((uy * ny + ay * nz) / 127, -1, 1) * 127; N[v * 4 + 2] = borne((sz * nx + uz * ny + az * nz) / 127, -1, 1) * 127; W[v * 4] = 255; } }
    const g = new THREE.InstancedBufferGeometry(); g.instanceCount = 1; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aM', new THREE.BufferAttribute(A, 4, true)); g.setAttribute('aI', new THREE.BufferAttribute(I4, 4)); g.setAttribute('aW', new THREE.BufferAttribute(W, 4, true)); g.setAttribute('iA', this.zero); g.setAttribute('iB', this.zero); g.setAttribute('iC', q.iC); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new V3(), q.r); return g;
  }
  static dessine(cam, dt) { // de près : le détail ; au loin : un tube simple. Les lampes s'allument au passage
    const J = G.J, rl = J.rail && J.rail.R ? J.rail : null, lim = qual < .75 ? 34 : 48, p = cam.position; let bati = 0;
    for (const q of this.L) { const d = Math.hypot(p.x - q.c.x, p.y - q.c.y, p.z - q.c.z) - q.r, pres = d < lim + (q.pres ? 5 : 0); if (pres && !q.det && (bati++ < 1 || d < 6)) q.det = this.courbe(q, q.m); if (!pres && q.det && d > 170) { q.det.dispose(); q.det = null; } q.pres = pres && !!q.det; const g = q.pres ? q.det : q.loin; if (q.o.geometry !== g) q.o.geometry = g;
      const s = rl && rl.R === q.R && rl.s > q.a * q.pas - 6 && rl.s < q.b * q.pas + 6 ? 2.6 : 1; if (Math.abs(q.e - s) > .01) { q.e = dt ? vers(q.e, s, s > 1 ? 9 : 2.5, dt) : q.e; q.iC.array[3] = q.e; q.iC.needsUpdate = true; } }
  }
}
