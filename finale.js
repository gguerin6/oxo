/* La fête de fin : les habitants rejoignent Oxo sur la grande place, puis l'album souvenir des îles, feux d'artifice, et le mot fin. */
const Fete = {
  on: false, t: 0, i: -1,
  // k : bouée ou 'place' ; d : durée ; p : attitude ; a : décalage d'angle ; s : ce que raconte la légende
  plans(S) {
    return [
      { k: 'place', d: 6.2, p: 'victoire', s: ['Port-Siphon', 'L’eau coule. La théière de Mémé aussi, mais c’est voulu.'] },
      { k: 'jardin', d: 4.6, p: 'guette', s: ['La Jungle des Brosses', S.reine ? 'La Reine dort. Elle a enfin les dents propres.' : 'Les fleurs ont bu. Les brosses repoussent.'] },
      { k: 'buanderie', d: 4.6, p: 'muscles', s: ['La Grande Buanderie', S.essoreuse ? 'La Grande Essoreuse a pris un jour de repos. Le premier.' : 'Le linge est propre. Il manque toujours une chaussette.'] },
      { k: 'canards', d: 4.6, p: 'salut', s: ['Le Récif des Canards', S.major ? 'Le Coin-Major s’est décerné une médaille. En mousse.' : 'Les canards ont voté. Coin l’emporte.'] },
      { k: 'mousse', d: 4.6, p: 'ennui', s: ['L’Archipel de Mousse', S.mousseline ? 'Mousseline flotte plus bas, mais elle sourit plus haut.' : 'La mousse est montée. On ne voit plus le facteur.'] },
      { k: 'phare', d: 4.6, p: 'fier', s: ['Le Phare', S.capitaine ? 'Le Capitaine a gardé le bouchon. En souvenir.' : 'La lumière tourne. Gaspard aussi, du coup.'] },
      { k: 'place', d: 11, p: 'victoire', fin: 1, s: ['Et Oxo ?', 'Il a enfin pris son bain.'] }];
  },
  lance(c) {
    if (G.etat !== 'jeu' || this.on) return; this.c = c; this.P = this.plans(c.S); this.pv = G.J.pv; this.on = true; this.i = -1; this.ft = 0; this.cg = 0; tire(false); Roue.annule(); c.regard = null; G.M = G.M.filter(m => m.fini); G.J.attend = false; G.etat = 'fete'; ecranMontre('fete'); $('#voile').style.opacity = 1; this.invite(); this.suivant();
  },
  // les habitants en deux arcs de cercle derrière Oxo, visages vers la mer
  invite() {
    const c = this.c, D = c.pq('port', 'depart') || new V3(0, 0, 38); this.D = D; const L = c.L.pnj.filter(p => p.k !== 'tortue' && p.an.joue), pris = new Set(), R = []; for (const p of L) { if (pris.has(p.m)) continue; pris.add(p.m); R.push(p); } this.inv = R.map(p => ({ p, x: p.x, y: p.y, z: p.z, yaw: p.yaw })); const M = { meme: true }; R.splice(Math.min(2, R.length), 0, M);
    const pos = [[-2.0, -1.5], [2.0, -1.5], [-3.9, -1.0], [3.9, -1.0], [-1.1, -3.7], [1.2, -3.7], [-3.3, -3.4], [3.4, -3.4], [-5.5, -2.9], [5.5, -2.9], [0, -5.8]]; R.forEach((p, i) => { const q = pos[i % pos.length], x = D.x + q[0], z = D.z + q[1], y = c.solY(x, z, D.y + 1), yaw = -q[0] * .09; if (p.meme) { c.memeP = new V3(x, y, z); c.memeP.yaw = yaw; } else { p.x = x; p.y = y; p.z = z; p.yaw = p.fete = yaw; } });
  },
  range() { for (const q of this.inv || []) { Object.assign(q.p, { x: q.x, y: q.y, z: q.z, yaw: q.yaw }); delete q.p.fete; } this.inv = null; if (this.c) this.c.memeP = null; },
  suivant() {
    const c = this.c, J = G.J; this.i++; const q = this.P[this.i]; if (!q) return this.finit(); this.t = 0; this.noir = false;
    if (q.k === 'place') { J.reinit(); c.J0(); Object.assign(J, { x: this.D.x, y: this.D.y, z: this.D.z, ly: this.D.y, yaw: 0, cy: PI, sol: true }); this.A = 0; } else { const b = c.L.bouees.find(b => b.k === q.k || b.id.startsWith(q.k + '.')); c.pose(b.id); const A = J.cy; let m = -9; for (const r of [6.5, 8.5, 5, 11]) for (const da of [0, .35, -.35, .7, -.7, 1.1, -1.1]) { const x = b.x + Math.sin(A + da) * r, z = b.z + Math.cos(A + da) * r, h = c.solY(x, z, b.y + 1); if (Math.abs(h - b.y) > .7 || c.heurte({ x, z }, .6, h, [h + .55, h + 1.2])) continue; let n = -Math.abs(da) * 1.2; for (const s of [-.3, 0, .3]) n += Math.min(5.5, c.camLim(x, h + 1.3, z, Math.sin(A + PI + s), .08, Math.cos(A + PI + s), 5.5)) * .5; for (const e of c.meubles) if (Math.hypot(e.x - x + Math.sin(A) * 2.5, e.z - z + Math.cos(A) * 2.5) < 2.6) n -= 2; if (Math.abs(Math.sin(da) * r) < 1.6 && r < 8) n -= 1.5; for (const e of c.L.bouees) { const u = e.x - x, v = e.z - z, av = -u * Math.sin(A) - v * Math.cos(A); if (av > .5 && av < 7.5 && Math.abs(u * Math.cos(A) - v * Math.sin(A)) < 2.4) n -= 2.5; } if (n > m) { m = n; Object.assign(J, { x, y: h, z, ly: h }); } } this.A = A + PI; }
    J.pv = this.pv; J.mort = 0; J.pose = q.p; J.tp = 0; J.yaw = this.A; this.cap = 0; $('#feteTxt').classList.remove('la'); const h = $('#feteTxt'); setTimeout(() => { if (!this.on) return; h.querySelector('b').textContent = q.s[0]; h.querySelector('span').textContent = q.s[1]; h.classList.toggle('fin', !!q.fin); h.classList.add('la'); if (G.dits) Son.parole(q.s[1], 'Speaker', null, .55); }, 320);
  },
  image(dt) {
    const J = G.J, c = this.c, q = this.P[this.i]; temps.value += dt; this.t += dt; J.tp += dt; { const l = this.t < 1.5 && Son.lecture; if (l && l.qui === 'Speaker') q.d = Math.max(q.d, l.b.duration + 1.3); } G.secousse = 0; const cl = J.mod.clips[J.pose]; if (cl && !cl.boucle && J.tp > cl.duree + .2) { J.pose = J.pose === q.p && q.fin ? choix(['salut', 'fier', 'muscles']) : q.p; J.tp = 0; } if (c.am.joue && c.am.c.nom !== 'joie' && c.T.meme.mod.clips.joie) c.am.joue('joie', 1, true); J.anime(dt);
    const u = borne(this.t / q.d), e = u * u * (3 - 2 * u), port = innerWidth < innerHeight; let a, d, h, vh; if (q.k === 'place') { a = q.fin ? lerp(.55, -.35, e) : lerp(-.5, .28, e); d = (q.fin ? lerp(6.2, 9.2, e) : lerp(9.4, 6.4, e)) * (port ? 1.12 : 1); h = q.fin ? lerp(1.0, 2.2, e) : lerp(2.8, 1.1, e); vh = q.fin ? lerp(1.5, 3.1, e) : lerp(1.5, 1.8, e); } else { a = lerp(-.34, -.12, e) * (this.i % 2 ? 1 : -1); d = lerp(4.6, 5.6, e) * (port ? 1.2 : 1); h = lerp(.9, 1.5, e); vh = lerp(1.75, 2.3, e); }
    a += this.A; const s = Math.sin(a), k = Math.cos(a), D = q.k === 'place' ? d : Math.max(2.4, c.camLim(J.x, J.y + 1.4, J.z, s, .05, k, d)), x = J.x + s * D, z = J.z + k * D; cam.position.set(x, Math.max(J.y + h, c.solY(x, z, J.y + 2) + .35), z); cam.up.set(0, 1, 0); cam.lookAt(J.x - (q.k === 'place' || port ? 0 : k * .9), J.y + vh, J.z + (q.k === 'place' || port ? 0 : s * .9)); const f = port ? 60 : 50; if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } J.fov = 0;
    // feux d'artifice dans le ciel derrière Oxo, pluie de confettis sur la place
    if ((this.ft -= dt) < 0) { this.ft = q.fin ? alea(.16, .42) : alea(.45, .9); const b = a + PI + alea(-.62, .62), r = alea(26, 44), fx = J.x + Math.sin(b) * r, fz = J.z + Math.cos(b) * r, fy = J.y + alea(13, 25), co = choix([[5, 2.2, .6], [1, 3.4, 4.4], [4.4, 1, 2.6], [1.4, 4.4, 1.6], [4.6, 4, 2.4]]); G.fx.gerbe(fx, fy, fz, G.tactile ? 50 : 84, alea(10, 15), co, { vie: 1.7, s0: .62, g: 5, f: 1.6 }); G.fx.eclair(fx, fy, fz, co, 5, .25); bruit('explosion', null, 0, alea(.16, .3), alea(.8, 1.35)); }
    if (q.k === 'place' && Math.random() < dt * 34) { const co = choix([[1.6, .5, .4], [1.7, 1.1, .2], [.4, 1.2, 1.3], [1.4, .6, 1.2], [1.5, 1.4, 1.2]]); G.fx.part(J.x + alea(-7, 7), J.y + alea(5, 8), J.z + alea(-6, 3), alea(-.6, .6), alea(-1.4, -.7), alea(-.4, .4), alea(3, 4.5), ...co, 1, .09, .07, .25, .5); }
    const bord = Math.min(this.t / .45, (q.d - this.t) / .4); $('#voile').style.opacity = this.fuite ? Math.min(1, +$('#voile').style.opacity + dt * 4) : 1 - borne(bord); if (q.d - this.t < .5) $('#feteTxt').classList.remove('la'); if (this.t >= q.d || (this.fuite && +$('#voile').style.opacity >= 1)) { if (this.fuite) this.finit(); else this.suivant(); }
  },
  passe() { if (this.on && !this.fuite) { bruit('clic'); this.fuite = true; Son.tais && Son.tais(); } },
  finit() { const c = this.c; this.range(); this.on = this.fuite = false; $('#feteTxt').classList.remove('la'); G.etat = 'jeu'; G.J.pose = null; G.J.pv = this.pv; c.bilan(); }
};
$('#fetePasse').onclick = () => Fete.passe();
addEventListener('keydown', e => { if (Fete.on && /^(Escape|KeyP)$/.test(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); Fete.passe(); } }, true);
