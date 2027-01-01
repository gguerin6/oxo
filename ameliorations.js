/* Ce que Pincette vend pour Oxo : effets, matériel porté (turbines, Aimantin) et images du rayon.
   Prix et textes : PLUS (jeu.js). Modèles : blender/ameliorations.py (m_am_*), chargés avec le monde. */
Object.assign(Amelio, {
  M: null, im: {}, p: null, ty: 0,
  // ---------- images du rayon : un ou plusieurs modèles greffés à la même origine ----------
  images(L, dest, n = 224) {
    const s = new THREE.Scene(); s.environment = scene.environment; const l = new THREE.DirectionalLight(0xfff0dd, 2.4); l.position.set(3, 6, 5); s.add(l); s.add(new THREE.HemisphereLight(0xcfe8f0, 0xb07060, .6)); const c = new THREE.PerspectiveCamera(26, 1, .05, 40), cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), rt = new THREE.WebGLRenderTarget(n, n, { samples: 4 }), px = new Uint8Array(n * n * 4), im = x.createImageData(n, n);
    for (const [k, mods, clip, dir, z = 4.1] of L) {
      if (dest[k] || mods.some(m => !m)) continue; const lo = new V3(1e9, 1e9, 1e9), hi = lo.clone().negate(), T = mods.map(mod => { const tr = new Troupe(s, mod, 1, { lis: .8 }), a = new Anim(mod, clip); a.t = .1; tr.pose(0, 0, 0, 0, a); tr.fin(); lo.min(new V3(...mod.lo)); hi.max(new V3(...mod.hi)); return tr; });
      const m = lo.clone().add(hi).multiplyScalar(.5), r = hi.sub(lo).length() / 2; c.position.copy(m).addScaledVector(new V3(...dir).normalize(), r * z); c.lookAt(m); ren.setRenderTarget(rt); ren.setClearColor(0, 0); ren.clear(); ren.render(s, c); ren.readRenderTargetPixels(rt, 0, 0, n, n, px);
      for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const o = ((n - 1 - y) * n + i) * 4, q = (y * n + i) * 4, al = px[o + 3]; for (let j = 0; j < 3; j++) im.data[q + j] = 255 * Math.pow(Math.min(1, px[o + j] / 255 / Math.max(.01, al / 255)), 1 / 2.2); im.data[q + 3] = al; } x.putImageData(im, 0, 0); dest[k] = cv.toDataURL('image/png'); for (const t of T) for (const q of t.L) { s.remove(q); q.geometry.dispose(); }
    }
    ren.setRenderTarget(null); rt.dispose(); ren.setClearColor(0, 1);
  },
  prepare() {
    const c = G.carte || G.monde, P = this.monte(); if (this.vu || !P || !c) return; this.vu = true; const m = n => (window.MODELES || {})[n] && MODELES[n].b ? new Modele(n) : null, E = c.envol.T, A = c.adv.T; // un modèle déjà en jeu ne se relit pas : on prend le sien
    this.images([['vit', [P.turbo.mod], 'repos', [1, .3, -.55], 3], ['aim', [P.aimantin.mod], 'repos', [.45, .15, 1], 3.5], ['vol', [E.planeur.mod, E.corolle.mod], 'vole', [.3, .22, 1], 2.35], ['cab', [A.grappin.mod, A.moulinet.mod], 'repos', [1, .4, .7], 3.3], ['pv', [m('am_branchies')], 'repos', [.15, .25, 1], 3.3], ['mun', [m('am_poches')], 'repos', [.35, .3, 1], 3.3], ['queue', [m('am_queue')], 'repos', [.2, .3, 1], 3.3], ['plein', [G.armes.t.caisse.mod], 'repos', [.5, .4, 1]]], this.im);
  },
  // ---------- matériel porté ----------
  monte() {
    if (this.M || !['am_turbo', 'am_aimantin'].every(n => (window.MODELES || {})[n])) return this.M; const T = (n, o) => { const mod = new Modele(n); return { mod, tr: new Troupe(scene, mod, 1, { lis: .8, ...o }), an: new Anim(mod, 'repos') }; };
    return this.M = { turbo: T('am_turbo'), aimantin: T('am_aimantin', { ombre: false }) };
  },
  porte(J, dt) {
    const M = this.monte(); if (!M) return; for (const k in M) M[k].tr.debut(); const cl = J.touche > 0 && !J.mort && Math.sin(J.tr * 40) > .2, e = { diss: J.voile || 0, flash: cl ? .5 : 0, coul: [1.4, .5, .4], eclat: 1.2 };
    if (G.etat !== 'titre' && G.plus.vit) {
      const t = M.turbo; if (J.dash > 0 && !(this.d0 > 0)) t.an.joue('souffle', 1.3, true, .03); else if (t.an.fini) t.an.joue('repos'); this.d0 = J.dash; t.an.avance(dt); const W = J.a.mos(J.mod.id.torse, this.W = this.W || new M4()); W.premultiply(J.a.M); t.tr.mat(W, t.an, e);
      if (J.dash > 0 && dt > 0) for (const s of [1, -1]) { this.q = (this.q || new V3()).set(.24 * s, .62, -.28).applyMatrix4(W); G.fx.part(this.q.x, this.q.y, this.q.z, -J.dirx * 4, alea(-.5, .5), -J.dirz * 4, .20, 4, 1.7, .4, 0, .10, .02); }
    }
    if (G.plus.aim && ['jeu', 'pause', 'boutique'].includes(G.etat) && !J.mort && !(G.carte && G.carte.dial)) this.compagnon(M.aimantin, J, dt); else this.p = null;
    for (const k in M) M[k].tr.fin();
  },
  // Aimantin flotte à gauche d'Oxo, loin du réticule, et se tourne vers les perles qu'il appelle
  compagnon(H, J, dt) {
    const a = G.etat === 'jeu' ? J.cy : J.yaw, lx = Math.cos(a), lz = -Math.sin(a); let d = .92; if (G.carte) d = borne(G.carte.rayon({ x: J.x, y: J.y + 1.45, z: J.z }, lx, 0, lz, 1.5, 0) - .35, .05, .92); const r = Math.sqrt(Math.max(0, .5 - d * d * .5)), X = J.x + lx * d - Math.sin(a) * .25, Y = J.y + 1.42 + r * .9, Z = J.z + lz * d - Math.cos(a) * .25; let p = this.p; if (!p || Math.hypot(p.x - X, p.y - Y, p.z - Z) > 6) p = this.p = { x: X, y: Y, z: Z, a };
    const k = 1 - Math.exp(-dt * 13); p.x += (X - p.x) * k; p.y += (Y - p.y) * k; p.z += (Z - p.z) * k; let b = null, m = this.portee('perle') + .5; if (G.etat === 'jeu') for (const q of G.armes.butin) { if (q.t !== 'perle' || q.age < .45) continue; const w = Math.hypot(q.x - J.x, q.z - J.z); if (w < m) { m = w; b = q; } }
    p.a = versAng(p.a, b ? Math.atan2(b.x - p.x, b.z - p.z) : a, 8, dt); H.an.joue(b ? 'tire' : 'repos', 1); H.an.avance(dt); if (b && Math.random() < .5) G.fx.part(p.x + alea(-.15, .15), p.y - .2, p.z + alea(-.15, .15), alea(-.4, .4), -.3, alea(-.4, .4), .25, 1, 3.2, 4, 4, .10, .02);
    const loin = cam.position.distanceTo(_p.set(p.x, p.y, p.z)); H.tr.pose(p.x, p.y, p.z, p.a, H.an, { diss: -borne((1.7 - loin) / .8), eclat: 1.3 });
  }
});
{ const a0 = Heros.prototype.anime; Heros.prototype.anime = function (dt) { a0.call(this, dt); Amelio.porte(this, dt); }; }
// le rayon s'ouvre du côté où il y a quelque chose à prendre
for (const id of ['armes', 'oxo']) $('#ong_' + id).onclick = () => Amelio.onglet(id);
{ const e0 = ecranMontre; ecranMontre = function (id) { if (id === 'boutique' && $('#boutique').hidden) { Amelio.cote = ORDRE.some(k => !G.armes.A[k].eu && G.perles >= ARMES[k].prix) || !Object.keys(PLUS).some(k => { const p = Amelio.possible(k) && PLUS[k].prix[G.plus[k] || 0]; return p && G.perles >= p; }) ? 'armes' : 'oxo'; rayons(); $('#etal').scrollTop = 0; } return e0.apply(this, arguments); }; }
