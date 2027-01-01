/* La fête foraine de Port-Siphon : stand de tir, tape-navets, cloche de force, manège et son pompon.
   FOIRE : [genre, x, y, z, angle] par île, cherché avec terrain() dans bot.js. Modèles : blender/foire.py. */
window.FOIRE = {
  port: [['manege', 0, 0, 16, 0], ['stand', 26.5, 0, -8.5, -.82], ['cloche', 11.4, 0, 37.6, -.5], ['vestiaire', 7.5, 0, 33, .12], ['enseigne', 31.45, 11.2, 15.84, -1.361]],
  jardin: [['navets', -133.1, 2, -4.2, .13]],
  canards: [['stand', 101.9, 0, 118.9, -.43], ['cloche', 82.4, 0, 94.9, -.81]] };
const JEUX = {
  stand: { t: 'Stand de tir', s: 'Dégomme les canards', d: 30, p: [16, 28, 42], n: ['canard', 'canards'] },
  navets: { t: 'Tape-navets', s: 'À coups de queue !', d: 30, p: [10, 17, 25], n: ['navet', 'navets'] } };
const AIR = [0, 4, 7, 12, 7, 4, 2, 5, 9, 14, 9, 5, -1, 5, 7, 11, 7, 5, 0, 4, 7, 12, 16, 12, 9, 5, 2, 7, 5, 2, 4, 0, -5, 0, 4, 7]; // valse du manège, en demi-tons
class Foire {
  static libre(k, x, z) { return !(FOIRE[k] || []).some(([g, X, , Z]) => Math.hypot(X - x, Z - z) < { manege: 8.2, stand: 5.2, navets: 5.2, cloche: 5, vestiaire: 4.4, enseigne: 0 }[g]); } // le mobilier s'écarte
  constructor(c) {
    this.c = c; this.A = []; this.jeu = null; this.cib = []; this.nav = []; const T = c.T;
    for (const k in FOIRE) if (c.I[k]) for (const [g, x, y, z, a] of FOIRE[k]) {
      const md = T['fo_' + g]; if (!md || md === VIDE) continue; const o = { g, k, x, y, z, a, an: new Anim(md.mod, 'repos'), c: Math.cos(a), s: Math.sin(a), cr: [], ct: 0, vu: 0 }, L = (lx, lz, r, h) => o.cr.push({ ...this.monde(o, lx, lz), r, h });
      if (g === 'stand') { for (let i = -3; i <= 3; i++) { L(i * 1.05, 1.25, .62, 9); L(i * 1.05, -1.25, .62, 9); } for (const i of [-1, 1]) for (let j = -1; j < 2; j++) L(i * 3.15, j * .7, .4, 9); }
      if (g === 'vestiaire') { for (const [X, Z, R] of [[0, -.55, .5], [-.75, -.5, .45], [.75, -.5, .45], [-1.35, -.45, .35], [1.35, -.45, .35]]) L(X, Z, R, 2.7); L(0, .15, .42, .95); L(-.6, .15, .42, .95); L(.6, .15, .42, .95); L(1.28, .28, .28, 2.1); L(-1.16, .42, .30, .65); }
      if (g === 'cloche') { L(0, 0, .55, 9); L(0, 1.25, .40, .5); const p = this.monde(o, 0, 1.25); o.cib = { x: p.x, y: y + .7, z: p.z, r: .55, deco: true, T: { masse: 9, c: .7, ray: .5 }, blesse: (d, q = {}) => { if (q.arme === 'queue') this.frappe(o); return false; } }; }
      if (g === 'manege') { L(0, 0, 1.35, 9); L(0, 6.5, .35, 9); o.d = { I: { prox: false }, k: 'foire', n: 'manege', x, y: y + .36, z, r: 4.6, yaw: a }; c.L.disques.push(o.d); o.air = 0; o.note = 0; o.pom = 0; o.mont = []; for (let i = 0; i < 8; i++) { const m = { x, z, r: .42, h: 1.5 }; o.mont.push(m); o.cr.push(m); } }
      if (g === 'navets') { L(0, -3.15, .4, 2.4); c.L.disques.push({ I: { prox: false }, k: 'foire', n: 'navets', x, y: y + .3, z, r: 3.4, yaw: a }); o.trous = [[0, 0]]; for (let i = 0; i < 8; i++) { const u = TAU * (i + .5) / 8; o.trous.push([2.15 * Math.cos(u), -2.15 * Math.sin(u)]); } }
      this.A.push(o);
    }
  }
  monde(o, lx, lz) { return { x: o.x + lx * o.c + lz * o.s, z: o.z - lx * o.s + lz * o.c }; }
  debut() { this.jeu = null; this.cib = []; this.nav = []; const S = this.c.S; S.foire = Object.assign({ stand: 0, navets: 0, cloche: 0, pompon: 0 }, S.foire); for (const o of this.A) { o.vu = 0; if (o.g !== 'manege') o.an.joue('repos', 1, true, 0); } }
  // ---------- collisions ----------
  heurte(o, r, y) { let n = null; for (const e of this.A) { if (Math.abs(e.x - o.x) > 8 || Math.abs(e.z - o.z) > 8 || y < e.y - 2) continue; for (const q of e.cr) { if (y > e.y + q.h - .2) continue; const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz), R = q.r + r; if (d < R) { const k = d > .01 ? 1 / d : 0; n = { x: k ? dx * k : 1, z: dz * k }; o.x = q.x + n.x * R; o.z = q.z + n.z * R; } } } return n; }
  // ---------- ce que le bouton propose ----------
  actions(add) { const V = this.A.find(o => o.g === 'vestiaire'); if (V && !this.jeu && !this.c.reste()) { const p = this.monde(V, 0, 1.9); add({ x: p.x, y: V.y, z: p.z }, 2.6, 'Essayer un chapeau', () => { V.an.joue('ouvre', 1, true, .05); bruit('caisse', V.x, V.z); pause(); Vest.ouvre(true); }); } if (this.jeu || this.c.S.etape < 2 || this.c.reste()) return; for (const o of this.A) { const D = JEUX[o.g]; if (!D) continue; const p = o.g === 'stand' ? this.monde(o, 0, 3) : o; add({ x: p.x, y: o.y, z: p.z }, o.g === 'stand' ? 3 : 4.6, 'Jouer : ' + D.t.toLowerCase(), () => this.lance(o)); } }
  lance(o) { const D = JEUX[o.g]; this.cib = []; this.nav = []; this.jeu = { o, D, t: D.d + 2.4, n: 0, e: 0, or: 6 }; G.armes.recharge(1); G.annonce(D.t, D.s, 2.2); bruit('defi'); bruit('siffle'); this.o3 = 3; if (o.g === 'stand') G.J.cy = o.a + PI; }
  objectif() { const j = this.jeu; if (!j) return null; const m = j.D.n[j.n > 1 ? 1 : 0], p = j.D.p.find(v => v > j.n); return { t: j.D.t, s: `${j.n} ${m}. Reste ${Math.max(0, Math.ceil(Math.min(j.t, j.D.d)))} s` + (p ? `. Palier à ${p}` : '. Palier d’or !'), p: null }; }
  point(n, x, y, z, or) { const j = this.jeu; if (!j) return; j.n += n; j.o.an.joue('touche', 1.3, true, .05); bruit('perle', null, 0, 1, 1 + Math.min(1.2, j.n * .035)); G.vibre(.3, .5, 90); G.fx.gerbe(x, y, z, or ? 46 : 18, or ? 9 : 6, or ? [5, 3.4, .8] : [3, 2.4, 1], { vie: .6, s0: .1 }); if (j.D.p.includes(j.n) || (n > 1 && j.D.p.some(p => p <= j.n && p > j.n - n))) { bruit('niveau_arme'); G.annonce('Palier !', `${j.n} ${j.D.n[1]}`, 1.4); } }
  finit() {
    const j = this.jeu, S = this.c.S.foire, k = j.o.g, av = S[k] || 0, r = j.D.p.filter(p => j.n >= p).length, r0 = j.D.p.filter(p => av >= p).length; this.jeu = null; let g = 0; for (let i = r0; i < r; i++) g += [30, 70, 150][i]; if (!g) g = 5 + r * 10; if (j.n > av) S[k] = j.n;
    G.perles += g; HUD.perles(); G.armes.recharge(1); bruit(r ? 'defi_reussi' : 'foule_oh'); if (r === 3) bruit('victoire'); G.annonce(r === 3 ? 'Palier d’or !' : r ? 'Bien joué' : 'Encore un effort', `${j.n} ${j.D.n[j.n > 1 ? 1 : 0]}, ${g} perles` + (j.n > av && av ? '. Nouveau record !' : r < 3 ? `. Prochain palier à ${j.D.p[r]}` : ''), 3.6); if (r) { const o = j.o; for (let i = 0; i < 4; i++) G.fx.gerbe(o.x + alea(-3, 3), o.y + 4.5, o.z + alea(-3, 3), 34, 9, choix([[5, 2, .6], [1, 3.4, 4.4], [4.4, 1, 2.6]]), { vie: 1.1, s0: .14 }); G.oxo && G.oxo.dit('gagne', .8, 20); } this.c.sauve();
  }
  // ---------- cloche : tout est dans le bon moment ----------
  frappe(o) {
    if (o.ct > 0 || o.an.c.nom !== 'repos') return; o.ct = .4; const p = .5 - .5 * Math.cos(TAU * o.an.t), S = this.c.S.foire, k = p > .84 ? 3 : p > .48 ? 2 : 1; o.an.joue('coup' + k, 1, true, .03); o.res = k; o.rt = k === 3 ? .60 : .52; bruit('choc_sol', o.x, o.z, .9, 1.2); bruit('tremplin', o.x, o.z, 1, .5 + k * .3); G.vibre(.6, .6, 160); G.fx.gerbe(o.cib.x, o.y + .8, o.cib.z, 16, 6, [3, 1.2, 1], { vie: .4 });
  }
  // ---------- chaque image de jeu ----------
  tourne(dt) { for (const o of this.A) if (o.g === 'manege') { const J = G.J; o.pr = Math.hypot(J.x - o.x, J.z - o.z); o.an.avance(dt); o.d.yaw = o.a + TAU * (o.an.t % 1); for (let i = 0; i < 8; i++) { const u = o.d.yaw + TAU * i / 8; o.mont[i].x = o.x + 3.3 * Math.cos(u); o.mont[i].z = o.z - 3.3 * Math.sin(u); } } }
  avance(dt) {
    const J = G.J, c = this.c, S = c.S.foire; for (const o of this.A) {
      const d = Math.hypot(J.x - o.x, J.z - o.z); o.ct -= dt; if (o.g === 'enseigne') { if (d < 135) { o.an.joue(Echoppe.peut ? 'appel' : 'repos'); o.an.avance(dt); } continue; } if (d > 60) continue; if (o.g !== 'manege') o.an.avance(dt);
      if (d > 26) o.vu = 0;
      if (o.g === 'vestiaire') { if (o.an.c.nom === 'ouvre' && o.an.fini) o.an.joue('repos'); } else if (o.g === 'cloche') { if (d < 6 && !o.vu && !c.dial && !this.jeu && !G.M.length) { o.vu = 1; G.annonce('Cloche de force', 'Coup de queue sur le champignon quand la flèche est en haut', 3); } if (o.rt > 0 && (o.rt -= dt) <= 0) { if (o.res === 3) { const neuf = !S.cloche; S.cloche++; const g = neuf ? 60 : 12; G.perles += g; HUD.perles(); bruit('defi_reussi', o.x, o.z, 1, 1.2); bruit('disque_ricoche', o.x, o.z, 1, .8); bruit('perle', null, 0, 1, .6); G.annonce('Ding !', `${g} perles pour toi`, 2); G.fx.gerbe(o.x, o.y + 7.4, o.z, 80, 11, [5, 3.4, .8], { vie: 1.1, s0: .14 }); G.oxo && G.oxo.dit('gagne', .6, 25); if (neuf) c.sauve(); } else { bruit('refus', o.x, o.z, .7); G.annonce(o.res === 2 ? 'Presque !' : 'Trop tôt', 'Vise le moment où la flèche touche le haut', 1.6); } } if (o.an.fini) o.an.joue('repos'); }
      else if (o.g === 'manege') {
        o.pom -= dt; o.air -= dt; if (c.porteur === o.d) o.air = 2.5; if (d < 30 && (o.tn = (o.tn || 0) - dt) <= 0) { o.tn = .24; const i = o.note++ % AIR.length, v = borne(1 - d / 30) * .34; if (!c.chef && !G.M.length) { bruit('perle', o.x, o.z, v, .62 * 2 ** (AIR[i] / 12)); if (i % 3 === 0) bruit('perle', o.x, o.z, v * .8, .31 * 2 ** (AIR[i] / 12)); } }
        if (c.porteur === o.d && !o.vu && !this.jeu) { o.vu = 1; G.annonce('Le manège', 'Saute vers le pompon rouge quand tu passes devant', 3); }
        const p = this.monde(o, 0, 5.45), y = o.y + 4 + .35 * Math.sin(TAU * 2 * o.an.t); if (o.pom <= 0 && o.air > 0 && Math.hypot(J.x - p.x, J.z - p.z) < 1.45 && Math.abs(J.y + 1.1 - y) < 1.5) { o.pom = 6; const neuf = !S.pompon; S.pompon++; const g = neuf ? 60 : 15; G.perles += g; HUD.perles(); bruit('critique'); bruit('niveau_arme'); G.vibre(.4, .9, 260); G.annonce('Pompon !', `${g} perles pour toi`, 2); G.fx.gerbe(p.x, y, p.z, 90, 9, [5, .9, 1.8], { vie: 1, s0: .13 }); G.oxo && G.oxo.dit('gagne', .6, 25); if (neuf) c.sauve(); }
      } else if (o.an.c.nom === 'touche' && o.an.fini) o.an.joue('repos');
    }
    const j = this.jeu; if (!j) return; const D = j.D, o = j.o; j.t -= dt; if (J.mort || Math.hypot(J.x - o.x, J.z - o.z) > 15) { this.jeu = null; G.annonce(D.t, 'Partie abandonnée', 1.6); return; }
    if (j.t > D.d) return; if (j.t < this.o3 && this.o3 > 0) { bruit('clic', null, 0, 1, 1.4); this.o3--; } if (j.t <= 0) { this.finit(); return; } const f = 1 - j.t / D.d; j.e -= dt; j.or -= dt;
    if (o.g === 'stand') {
      if (j.e <= 0) { j.e = lerp(.78, .42, f); const r = Math.random() * 3 | 0, or = j.or <= 0; if (or) j.or = 6.5; const s = r % 2 ? 1 : -1, q = { r_: r, s, or, u: -3.0 * s, v: (or ? 2.9 : lerp(1.3, 2.1, f) * alea(.85, 1.15)) * s, h: 0, t: 0, fini: false, an: new Anim(c.T.fo_cible.mod, 'repos'), T: { masse: 9, c: 0, ray: .4 }, x: o.x, y: o.y, z: o.z }; q.an.t = Math.random(); q.blesse = () => { if (q.fini) return false; q.fini = true; q.t = 0; q.an.joue('touche', 1, true, 0); bruit('disque_ricoche', q.x, q.z, .8, or ? 1.9 : 1.3); this.point(or ? 3 : 1, q.x, q.y, q.z, or); return true; }; this.cib.push(q); }
      for (const q of this.cib) { q.t += dt; q.an.avance(dt); if (q.fini) { q.h -= dt * 2.2; q.mort = q.t > .55; } else { q.u += q.v * dt; const b = borne((3.05 - Math.abs(q.u)) * 3); q.h = b; q.mort = q.u * q.s > 3.05; } const p = this.monde(o, q.u, -.12 - .75 * q.r_); q.x = p.x; q.z = p.z; q.y = o.y + .50 + .42 * q.r_ + q.h * .95; } this.cib = this.cib.filter(q => !q.mort);
    } else {
      if (j.e <= 0 && this.nav.length < 4) { j.e = lerp(.80, .40, f); const L = o.trous.map((_, i) => i).filter(i => !this.nav.some(q => q.i === i) && i !== j.der), i = choix(L), p = this.monde(o, ...o.trous[i]), or = j.or <= 0; j.der = i; if (or) j.or = 7; const q = { i, or, x: p.x, y: o.y + .9, z: p.z, t: 0, d: or ? 1.05 : lerp(2.1, 1.25, f), h: 0, fini: false, deco: true, an: new Anim(c.T.fo_navet.mod, 'repos'), T: { masse: 9, c: 0, ray: .4 } }; q.blesse = (d, w = {}) => { if (q.fini || w.arme !== 'queue') return false; q.fini = true; q.t = 0; q.an.joue('touche', 1, true, 0); bruit('bulle_eclate', q.x, q.z, 1, or ? 1.6 : .9); bruit('coup_porte', q.x, q.z, .6); this.point(or ? 3 : 1, q.x, o.y + 1.1, q.z, or); return true; }; bruit('tremplin', q.x, q.z, .3, 1.8); this.nav.push(q); }
      for (const q of this.nav) { q.t += dt; q.an.avance(dt); q.h = q.fini ? borne(1.4 - q.t * 2.6) : Math.min(borne(q.t * 7), borne((q.d - q.t) * 7)); q.mort = q.t > (q.fini ? .55 : q.d); } this.nav = this.nav.filter(q => !q.mort);
    }
  }
  cibles() { const J = G.J; for (const o of this.A) if (o.cib && Math.hypot(o.x - J.x, o.z - J.z) < 20) G.cibles.push({ e: o.cib, x: o.cib.x, y: o.cib.y, z: o.cib.z, r: .5, prio: -9 }); if (!this.jeu) return; for (const q of this.cib) if (!q.fini && q.h > .5) G.cibles.push({ e: q, x: q.x, y: q.y + .25, z: q.z, r: .44, prio: q.or ? .3 : .15 }); for (const q of this.nav) if (!q.fini && q.h > .3) G.cibles.push({ e: q, x: q.x, y: q.y, z: q.z, r: -.9, prio: -9 }); }
  dessine(vu, T) {
    for (const o of this.A) if (vu(o, { manege: 120, cloche: 70, stand: 85, navets: 60, vestiaire: 75, enseigne: 135 }[o.g])) T['fo_' + o.g].pose(o.x, o.y - .02, o.z, o.a, o.an, { eclat: this.jeu && this.jeu.o === o ? 1.7 : 1.25 });
    const j = this.jeu; if (!j) return; const o = j.o; for (const q of this.cib) T.fo_cible.pose(q.x, q.y - .44 + .10, q.z, o.a + (q.s > 0 ? PI : 0), q.an, { sx: .8, sy: .8, sz: .8, flash: q.or ? .35 : 0, coul: [3, 1.8, .3], eclat: 1.2 }); for (const q of this.nav) { const s = q.fini && q.t > .3 ? borne((.55 - q.t) * 4) + .01 : 1; T.fo_navet.pose(q.x, o.y + .3 - 1.15 * (1 - q.h), q.z, Math.atan2(G.J.x - q.x, G.J.z - q.z), q.an, { sx: s, sy: s, sz: s, flash: q.or ? .4 : 0, coul: [3, 1.9, .3] }); }
  }
}
