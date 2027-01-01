/* Parler à quelqu'un : Oxo recule d'un pas s'il est collé, puis la caméra choisit l'angle où rien ne cache celui qui parle.
   Remplace Vadrouille.cadre() ; niveau.js appelle pasRecule() à chaque pas de dialogue et ecartePnj() le reste du temps. */
const LARGEUR = { meme: 1.15, oxo: .8 }; // demi-largeur de chacun, branchies et chapeau compris
Object.assign(Vadrouille.prototype, {
  ampleur(p) { return p === this.pq('port', 'meme') || p.meme ? LARGEUR.meme : .62 * (p.e || 1); },
  // ---------- on ne marche plus à travers les gens ----------
  ecartePnj(J) {
    const m = this.pq('port', 'meme'); for (const p of m ? [m, ...this.L.pnj] : this.L.pnj) { const r = (p === m ? .8 : .42 * (p.e || 1)) + .38, dx = J.x - p.x, dz = J.z - p.z; if (Math.abs(dx) > r || Math.abs(dz) > r || J.y > p.y + 1.5 * (p.e || 1) || J.y < p.y - 1) continue; const l = Math.hypot(dx, dz); if (l < r) { const k = l > .02 ? r / l : 0; J.x = p.x + (k ? dx * k : 0); J.z = p.z + (k ? dz * k : r); } }
  },
  // ---------- où se placer pour discuter ----------
  place(p) {
    const J = G.J, R = p === this.pq('port', 'meme') ? 3.1 : 2.35 + .25 * ((p.e || 1) - 1), dx = J.x - p.x, dz = J.z - p.z, l = Math.hypot(dx, dz); if (l > R - .15 || !J.sol || J.rail) return null; const a0 = l > .05 ? Math.atan2(dx, dz) : p.yaw || 0;
    for (const k of [1, .86, .74]) for (const da of [0, .45, -.45, .9, -.9, 1.4, -1.4, 2, -2]) {
      const x = p.x + Math.sin(a0 + da) * R * k, z = p.z + Math.cos(a0 + da) * R * k; if (Math.hypot(x - p.x, z - p.z) < l + .1 || this.L.souffles.some(s => !s.off && Math.hypot(s.x - x, s.z - z) < 2.5 && Math.abs(s.y - J.y) < 4)) continue; let ok = true;
      for (let i = 1; i <= 5 && ok; i++) { const u = i / 5, a = a0 + da * u, q = lerp(l, R * k, u), o = { x: p.x + Math.sin(a) * q, z: p.z + Math.cos(a) * q }, X = o.x, Z = o.z; ok = Math.abs(this.solY(X, Z, J.y + .2) - J.y) < .3 && !(this.heurte(o, .38, J.y) && Math.hypot(o.x - X, o.z - Z) > .04); }
      if (ok) return { dx: x - p.x, dz: z - p.z };
    } return null;
  },
  pasRecule(dt) {
    const J = G.J, d = this.dial, p = d.p; if (!p) return; if (d.va === undefined) { d.va = this.place(p); d.vt = 0; } J.recule = 0; if (!d.va || d.vt > .9) return; d.vt += dt;
    const x = p.x + d.va.dx - J.x, z = p.z + d.va.dz - J.z, l = Math.hypot(x, z); if (l < .03) return; const v = Math.min(4.6, .4 + l * 7), k = Math.min(1, v * dt / l); J.x += x * k; J.z += z * k; this.heurte(J, .38, J.y); J.tc += dt * v / 5; J.recule = borne(v / 2.5); // J.pose bloque la physique : on avance à la main
  },
  // ---------- tout ce qui peut boucher la vue ----------
  ecrans(x, z, sauf) {
    const L = [], pres = (X, Z, r, y, h) => { if (Math.hypot(X - x, Z - z) < 6) L.push({ x: X, z: Z, r, y, h: y + h }); };
    for (const m of this.meubles) for (const [X, Z] of m.cs) pres(X, Z, m.r, m.y, m.h); if (this.foire) for (const o of this.foire.A) for (const q of o.cr) pres(q.x, q.z, q.r, o.y, q.h); for (const q of this.pas_) pres(q.x, q.z, .45, q.y, 1.5);
    const M = this.pq('port', 'meme'); for (const q of M ? [M, ...this.L.pnj] : this.L.pnj) if (q !== sauf && Math.hypot(q.x - sauf.x, q.z - sauf.z) > .2) pres(q.x, q.z, this.ampleur(q), q.y, 2 * (q.e || 1)); return L;
  },
  // ---------- champ et contrechamp ----------
  cadre(d, moi) {
    const J = G.J, p = d.p; if (p && d.va === undefined) { d.va = this.place(p); d.vt = 0; }
    const j = p && d.va ? { x: p.x + d.va.dx, y: J.y, z: p.z + d.va.dz } : J, lui = !moi && p, S = lui ? new V3(p.x, p.y + d.oeil, p.z) : new V3(j.x, j.y + 1.38, j.z), A = lui ? j : p, rA = lui ? LARGEUR.oxo : p ? this.ampleur(p) : 0, rS = lui ? this.ampleur(p) : LARGEUR.oxo;
    const a0 = A ? Math.atan2(A.x - S.x, A.z - S.z) : J.yaw, D0 = lui ? 1.75 + d.oeil * .78 : 2.45, E = p ? this.ecrans(S.x, S.z, p) : this.ecrans(S.x, S.z, { x: 1e4, z: 1e4 }); let best = -99, r = null;
    for (const c of [1, -1]) for (const e of [.62, .8, 1, .45, 1.25, 1.5]) {
      const a = a0 + (moi ? -c : c) * e, x = Math.sin(a), z = Math.cos(a); for (const mont of [.05, .22]) {
        const n0 = Math.hypot(1, mont), L = Math.min(...[-.3, 0, .3].map(k => this.rayon({ x: S.x + z * k, y: S.y, z: S.z - x * k }, x / n0, mont / n0, z / n0, D0 * 1.2 + .5, .35) - .32));
        for (const m of [1, 1.18, .84, .68]) {
          const l = D0 * m; if (l > L && m > .68) continue; const q = Math.max(.85, Math.min(l, L)), X = S.x + x * q, Z = S.z + z * q; let n = -Math.abs(e - .68) * .5 - Math.abs(q - D0) * 1.1 - mont * .8 + (d.cote === c ? .7 : 0);
          if (A) { const ux = A.x - X, uz = A.z - Z, da = Math.hypot(ux, uz), dev = Math.abs(angDiff(Math.atan2(ux, uz), a + PI)); if (da < rA + .2) n -= 4 + (rA + .2 - da) * 4; else if (da < q) n -= borne((rS * .8 / q + .05 - (dev - Math.asin(Math.min(1, rA / da)))) / .5) * 4; }
          for (const o of E) { const ux = o.x - X, uz = o.z - Z, t = -(ux * x + uz * z), w = Math.abs(ux * z - uz * x), dc = Math.hypot(ux, uz); if (o.h < S.y - .55 || o.y > S.y + 1) continue; if (dc < o.r + .3) n -= 4; else if (t > 0 && t < q - .1 && w < o.r + .45) n -= 3 * borne((o.r + .45 - w) / .4); }
          if (n > best) { best = n; r = { c, x, z, l: q, mont }; }
        }
      }
    }
    d.cote = r.c; d.aCam = Math.atan2(r.x, r.z); d.cam = new V3(S.x + r.x * r.l, S.y + r.mont * r.l + .05, S.z + r.z * r.l); d.vise = S.clone(); d.vise.y -= .20 * r.l / 2.5; d.moi = moi; d.note = best; d.ref = lui ? p : J; d.r0 = lui ? new V3(p.x, p.y, p.z) : new V3(j.x, j.y, j.z);
  }
});
