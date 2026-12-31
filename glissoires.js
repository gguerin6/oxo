/* Habillage des glissoires : bouches animées, colliers, berceaux, piliers et flotteurs. Modèles : blender/rails.py */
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
      for (let s = 2.4; s < R.L - 1.6; s += 3.2) { if (app.some(u => Math.abs(u - s) < .75)) continue; R.a(s, v, t); this.k.push({ x: v.x, y: v.y - r, z: v.z, a: Math.atan2(t.x, t.z), tang: -Math.asin(borne(t.y, -1, 1)), e }); }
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
