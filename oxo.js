/* La voix d'Oxo : il réagit à ce qui lui arrive, sans jamais couper un habitant ni se répéter. */
(function () {
  let t = 0, libre = 0, P = null, der = {}, cd = {}, calme = 0; const URG = /^(mort|faible|boss|gagne|crevette|vanne|combo|entree|renait)$/;
  function dit(k, p = 1, repos = 12) {
    const L = window.DITS && DITS[k]; if (!L || !G.dits || G.auto === 'muet' || (cd[k] || 0) > t || Math.random() > p || (G.carte && (G.carte.dial || G.carte.survol)) || (typeof Speaker !== 'undefined' && Speaker.parle) || (!URG.test(k) && (t < libre || Son.parle))) return false;
    let x; do x = choix(L); while (L.length > 1 && x === der[k]); der[k] = x; cd[k] = t + repos; libre = t + 4.5; calme = 0; G.dernierDit = x; return Son.parole(x, 'Oxo', null, .72);
  }
  const compte = o => { let n = 0; for (const k in o || {}) if (o[k]) n++; return n; };
  const etat = () => { const J = G.J, c = G.carte, S = c && c.S; return { lieu: c ? 'mer' : 'arene' + G.epreuve, pv: J.pv, mort: !!J.mort, combo: G.combo, rail: J.rail ? (J.rail.savon ? 2 : 1) : 0, chef: !!(c && c.chef), cap: compte({ a: S && S.capitaine, b: S && S.reine, c: S && S.essoreuse, d: S && S.major, e: S && S.mousseline }), crev: compte(S && S.crevettes), fin: !!G.finVague }; };
  function tic(dt) {
    t += dt; const J = G.J, N = etat(), A = P; P = N; if (!A || A.lieu !== N.lieu) { return; }
    if (N.mort && !A.mort) { dit('mort', 1, 3); return; } if (!N.mort && A.mort) { cd = {}; dit('renait', 1, 5); return; } if (N.mort) return;
    const bas = J.pvMax * .28, perte = A.pv - N.pv; if (perte > 0) { if (N.pv < bas && A.pv >= bas) dit('faible', 1, 22); else if (perte > 3) dit('aie', .5, 7); } else if (perte < -14 && A.pv < J.pvMax * .55) dit('soin', .4, 25);
    if (N.combo > A.combo) { if (N.combo === 5 || N.combo === 10 || N.combo === 20) dit('combo', .9, 14); else dit('abat', .2, 9); }
    if (N.rail && !A.rail) dit(N.rail === 2 ? J.rail && J.rail.canard ? 'colvertine' : 'savon' : J.rail && J.rail.grap ? 'grappin' : 'glisse', .75, 16); if (N.chef && !A.chef) dit('boss'); if (N.cap > A.cap) dit('gagne'); if (N.crev > A.crev) dit('crevette');
    if (N.fin && !A.fin) dit(G.ep && G.ep.boss ? 'gagne' : 'vague', .9, 5);
    if (Math.hypot(J.vx, J.vz) > 1 || J.rail || C.tir || (G.carte && G.carte.dial) || G.M.length) calme = 0; else if ((calme += dt) > 38) { calme = 0; dit('attend', 1, 70); }
  }
  G.oxo = { dit, tic, entend(n) { if (n === 'purge_parfaite') dit('purge', .35, 18); else if (n === 'niveau_arme' && !G.carte) dit('arme', .7, 10); } };
  G.dits = LOC.lit('dits', true); const c = $('#dits'); if (c) { c.checked = G.dits; c.onchange = () => { G.dits = c.checked; LOC.ecrit('dits', G.dits); if (!G.dits) Son.tais(); }; }
  const pas0 = pas; pas = function (dt) { pas0(dt); if (G.etat === 'jeu') tic(dt); }; __cuve.pas = pas;
  for (const f of ['voix_oxo.js', 'voix_plus.js']) { const s = document.createElement('script'); s.src = window.chargeur && chargeur.adr ? chargeur.adr(f) : f; document.head.append(s); }
})();
