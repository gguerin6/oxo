// Lèvres : chaque voix est analysée (volume, timbre, sifflantes) puis pilote la mâchoire, les lèvres et leurs coins. Mêmes os sur tous les personnages (blender/bouches.py).
const Levres = (() => {
  const HZ = 60, cache = new Map(), RAD = PI / 180, MACH = { oxo: 23, meme2: 17, pincette: 17, jardinier: 18, lavandiere: 17, turbo: 9, gardien: 18 };
  // énergie d'une bande de fréquences, image par image
  function bande(x, sr, f, q, n, pas) { const w = TAU * Math.min(f, sr * .45) / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0, E = new Float32Array(n); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, i = 0; for (let k = 0; k < n; k++) { const fin = Math.min(x.length, Math.round((k + 1) * pas)); let s = 0, m = 0; for (; i < fin; i++) { const v = x[i], y = b * (v - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; s += y * y; m++; } E[k] = Math.sqrt(s / (m || 1)); y1 = Math.abs(y1) < 1e-20 ? 0 : y1; } return E; }
  const rang = (L, p) => L.length ? L[Math.min(L.length - 1, L.length * p | 0)] : 0;
  function analyse(buf) {
    const x = buf.getChannelData(0), sr = buf.sampleRate, n = Math.ceil(buf.duration * HZ), pas = sr / HZ, g = bande(x, sr, 330, 1.1, n, pas), a = bande(x, sr, 800, 1, n, pas), c = bande(x, sr, 2200, 1, n, pas), s = bande(x, sr, 6500, .9, n, pas), E = new Float32Array(n), O = new Float32Array(n), L = new Float32Array(n), F = new Float32Array(n);
    for (let i = 0; i < n; i++) E[i] = Math.hypot(g[i], a[i], c[i] * 1.3); const ref = rang([...E].sort((p, q) => p - q), .93) || 1, v = []; for (let i = 0; i < n; i++) if (E[i] > ref * .22) v.push(i);
    const ra = i => a[i] / (a[i] + g[i] + 1e-6), rc = i => c[i] / (c[i] + a[i] * .8 + g[i] * .8 + 1e-6), A = v.map(ra).sort((p, q) => p - q), K = v.map(rc).sort((p, q) => p - q), a0 = rang(A, .12), a1 = Math.max(a0 + .05, rang(A, .82)), k0 = rang(K, .12), k1 = Math.max(k0 + .04, rang(K, .85));
    for (let i = 0; i < n; i++) { const e = borne((E[i] / ref - .05) / .85), si = s[i] / (s[i] + a[i] + g[i] + c[i] + 1e-6), f = lisse((si - .38) / .25); O[i] = Math.pow(e, .75) * (.26 + .74 * borne((ra(i) - a0) / (a1 - a0))) * (1 - .7 * f); L[i] = (borne((rc(i) - k0) / (k1 - k0)) * 2 - 1) * borne(e * 2.5) * (1 - f) + .45 * f * borne(s[i] / ref * 6); F[i] = e; }
    const lis = (T, r) => T.map((_, i) => { let t = 0, w = 0; for (let k = -r; k <= r; k++) if (i + k >= 0 && i + k < n) { const p = r + 1 - Math.abs(k); t += T[i + k] * p; w += p; } return t / w; }), o1 = lis(O, 1), o4 = lis(O, 5), l2 = lis(L, 3); // les creux entre syllabes sont creusés : la bouche se referme vraiment
    return { n, o: o1.map((v, i) => borne(v + .75 * (v - o4[i]))), l: l2, e: lis(F, 2) };
  }
  // sans son : les lèvres lisent le texte, lettre après lettre
  function lecture(t) {
    const S = []; t = t.toLowerCase(); for (let i = 0; i < t.length; i++) { const c = t[i], d = t.slice(i, i + 2); let v; if (d === 'ou' || d === 'oi') { v = [.3, -1, .12]; i++; } else if (d === 'au') { v = [.45, -.8, .12]; i++; } else if (d === 'ch') { v = [.14, -.5, .08]; i++; } else if (/[aàâ]/.test(c)) v = [.95, .1, .11]; else if (/[éèêë]/.test(c)) v = [.55, .55, .10]; else if (c === 'e') v = [.35, -.1, .06]; else if (/[iîïy]/.test(c)) v = [.3, .9, .09]; else if (/[oôœ]/.test(c)) v = [.62, -.75, .11]; else if (/[uùû]/.test(c)) v = [.25, -.9, .09]; else if (/[mbp]/.test(c)) v = [0, 0, .07]; else if (/[fv]/.test(c)) v = [.06, .2, .06]; else if (/[szc]/.test(c)) v = [.14, .5, .06]; else if (/[.!?…:]/.test(c)) v = [0, 0, .34]; else if (/[,;]/.test(c)) v = [0, 0, .2]; else if (c === ' ') v = [.12, 0, .03]; else v = [.22, 0, .04]; S.push(v); }
    const d = S.reduce((q, v) => q + v[2], 0), n = Math.ceil(d * HZ) + 6, o = new Float32Array(n), l = new Float32Array(n), e = new Float32Array(n); let i = 0, f = 0; for (const v of S) { f += v[2]; for (; i < f * HZ && i < n; i++) { o[i] = v[0]; l[i] = v[1]; e[i] = v[0] ? .4 + v[0] * .5 : 0; } } const m = T => T.map((_, i) => (T[Math.max(0, i - 1)] + 2 * T[i] + T[Math.min(n - 1, i + 1)]) / 4); return { n, o: m(m(o)), l: m(m(l)), e: m(m(e)) };
  }
  const etat = { o: 0, l: 0, e: 0, k: 0, nod: 0, fin: true, qui: null }; let sec = null, t0 = 0;
  function dit(texte, qui, son) { etat.qui = qui; sec = son ? null : { p: lecture(texte), t: 0 }; }
  function tais() { sec = null; }
  function avance(dt) { // une fois par image
    const s = Son.lecture; let p = null, t = 0; if (s) { p = cache.get(s.b); if (!p) { if (cache.size > 60) cache.clear(); cache.set(s.b, p = analyse(s.b)); } t = s.t + .045; etat.qui = s.qui; } else if (sec) { sec.t += dt; p = sec.p; t = sec.t; if (t * HZ > p.n) { sec = null; p = null; } }
    let o = 0, l = 0, e = 0; if (p) { const i = borne(t * HZ, 0, p.n - 1.001), a = i | 0, f = i - a; o = lerp(p.o[a], p.o[a + 1], f); l = lerp(p.l[a], p.l[a + 1], f); e = lerp(p.e[a], p.e[a + 1], f); } etat.fin = !p; etat.o = vers(etat.o, o, 38, dt); etat.l = vers(etat.l, l, 22, dt); etat.lent = vers(etat.lent || 0, e, 3.5, dt); etat.e = vers(etat.e, e, 14, dt); etat.nod = vers(etat.nod, borne(etat.e - etat.lent, -.3, .6), 10, dt); etat.k = vers(etat.k, p ? 1 : 0, p ? 22 : 9, dt); return etat;
  }
  function mesure(mod) { const i = mod.id, t = n => mod.os[i[n]].t; if (i['coin.G'] === undefined) return { bec: i.machoire !== undefined, m: (MACH[mod.nom] || 16) * RAD }; const L = (t('coin.G')[0] - t('coin.D')[0]) / 2, ec = t('levreH')[1] - t('levreB')[1], pose = i.machoire === undefined; return { L, ec, pose, av: Math.max(0, t('levreH')[2] - t('coin.G')[2]), A: Math.max(0, t('coin.G')[1] - t('levreH')[1]), m: (MACH[mod.nom] || 16) * RAD, rond: mod.nom === 'oxo' ? 1.4 : 1, pince: mod.nom === 'turbo' ? .095 : mod.nom === 'oxo' ? .022 : .010 }; }
  // pose les lèvres sur un Acteur déjà animé ; k = part de la voix (0 : le clip garde la main)
  function pose(a, E = etat) {
    const k = E.k; if (k < .01) return; const m = a.mod._lv || (a.mod._lv = mesure(a.mod)), id = a.mod.id, T = a.T, o = E.o, met = (n, x, y, z) => { const b = id[n] * 3; T[b] = lerp(T[b], x, k); T[b + 1] = lerp(T[b + 1], y, k); T[b + 2] = lerp(T[b + 2], z, k); };
    if (id.machoire !== undefined) { const b = id.machoire * 4, x = 2 * Math.asin(borne(a.R[b], -1, 1)), y = lerp(x, o * m.m, k); a.R[b] = Math.sin(y / 2); a.R[b + 1] = a.R[b + 2] = 0; a.R[b + 3] = Math.cos(y / 2); } if (id.langue !== undefined) a.tourne('langue', -(o * .10 + Math.max(0, E.l) * .12) * k, 0, 0);
    if (m.L) { const L = m.L, ro = m.rond * Math.max(0, -E.l) * (.35 + .65 * Math.min(1, o * 2.2)), li = Math.max(0, E.l), dx = .10 * L * li - .34 * L * ro, fw = m.av * (1 - (1 - .34 * ro) ** 2) + .10 * L * ro, f = (1 - Math.min(1, o * 5)) * m.pince; for (const s of [1, -1]) met(s > 0 ? 'coin.G' : 'coin.D', dx * s, (.05 * li - (m.pose ? .5 * m.A / L : .05) * ro) * L, fw); met('levreH', 0, (.05 * o + .03 * li) * L - f * .3, .10 * L * ro); met('levreB', 0, m.pose ? m.ec * (1 - o * 1.12) : f * .7 - .03 * L * o, .12 * L * ro); }
  }
  function tete(a, E = etat) { const k = E.k, i = a.mod.id, n = i.tete !== undefined ? 'tete' : 'haut'; if (k < .01 || i[n] === undefined) return; a.tourne(n, (E.nod * .20 - .02) * k, Math.sin(temps.value * 1.1) * .05 * k, Math.sin(temps.value * 1.7) * .035 * k); for (const c of ['sourcil.G', 'sourcil.D']) if (i[c] !== undefined) a.T[i[c] * 3 + 1] += Math.max(0, E.nod) * .05 * k; }
  // personnage qui dialogue : une copie à part, pour superposer la voix au clip
  const corps = new Map();
  function joue(scene, troupe, an, x, y, z, yaw, e, parle, dt) {
    if (!an.c || !troupe.mod) return false; let q = corps.get(troupe); if (!q) { q = { a: new Acteur(scene, troupe.mod, troupe.opts), w: 0 }; corps.set(troupe, q); } const a = q.a, C = a.mod.clips, c = an.c; if (q.an !== an || !q.vu) { q.an = an; q.w = 1; q.c = c; q.p = null; } if (q.c !== c) { q.p = q.c; q.pt = q.t; q.c = c; q.w = 0; } q.t = an.t; q.w = Math.min(1, q.w + dt * 5); q.vu = 2;
    a.neutre(); if (q.p && q.w < 1) { q.pt += q.p.boucle ? dt / q.p.duree : 0; a.calque(q.p.nom, q.pt, 1); } a.calque(c.nom, an.t, q.p ? lisse(q.w) : 1); if (parle) { tete(a); pose(a); } a.fk(); _e.set(0, yaw, 0, 'XYZ'); a.M.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(e, e, e)); a.dessine(); return true;
  }
  function range() { for (const q of corps.values()) { if (q.vu && --q.vu <= 0) { q.a.tr.debut(); q.a.tr.fin(); q.vu = 0; } } }
  return { dit, tais, avance, pose, tete, joue, range, etat, analyse, lecture, get corps() { return corps; } };
})();
