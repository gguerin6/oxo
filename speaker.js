// Le Speaker de l'arène commente l'épreuve, Pincette commente les achats. Ils ne coupent jamais personne.
const Speaker = (() => {
  const der = {}, cd = {}, qui = k => k.startsWith('pi_') ? 'Pincette' : 'Speaker'; let t = 0, file = null, P = null, pris = -9;
  const occupe = () => Son.parle || t - pris < .6;
  function joue(k, suite) { const L = window.DITS && DITS[k]; if (!L || !G.dits || G.auto === 'muet') return false; let x; do x = choix(L); while (L.length > 1 && x === der[k]); der[k] = x; G.dernierDit = x; if (!Son.parole(x, qui(k), () => { pris = -9; suite && suite(); }, .6)) return false; pris = t; return true; }
  // k : réplique ; p : probabilité ; repos : silence avant de la redire ; urgent : attend son tour au lieu d'être oubliée
  function dit(k, p = 1, repos = 20, urgent = false, suite = null) { if ((cd[k] || 0) > t || Math.random() > p) return; if (occupe()) { if (urgent) file = { k, repos, suite, fin: t + 5 }; return; } if (joue(k, suite)) cd[k] = t + repos; }
  function tic(dt) {
    t += dt; if (file && !occupe()) { const f = file; file = null; if (f.fin > t && joue(f.k, f.suite)) cd[f.k] = t + f.repos; } else if (file && file.fin < t) file = null;
    if (G.carte || !G.ep) { P = null; return; } const J = G.J, e = G.ep, N = { n: G.epreuve, v: G.vague, pal: G.palier, c: G.combo, pv: J.pv / J.pvMax, mort: !!J.mort, fin: !!G.finVague, cad: G.armes.butin.filter(b => b.t === 'cadeau' && !b.mort).length }, A = P; P = N;
    if (!A || A.n !== N.n || (N.v < 0 && A.v >= 0)) { file = null; const k = N.n <= 9 ? 'sp_' + N.n : e.boss ? 'sp_9' : 'sp_rab', oxo = () => { if (Math.random() < .6 && !G.carte && G.etat === 'jeu' && !G.J.mort) G.oxo.dit(e.boss ? 'boss' : 'entree', 1, 20); }; if (window.DITS && DITS[k]) dit(k, 1, 0, true, oxo); else oxo(); return; }
    if (N.mort && !A.mort) { dit('sp_mort', .6, 3, true); return; } if (N.mort) return;
    if (N.fin && !A.fin) { dit(e.boss ? 'sp_boss' : 'sp_gagne', e.boss ? 1 : .7, 3, true); return; } if (N.fin) return;
    if (N.v > A.v && N.v > 0 && N.v === e.v.length - 1) dit('sp_derniere', .8, 5, true); if (N.pal > A.pal && N.pal >= 3) dit('sp_palier', .8, 45); if (N.c > A.c && (N.c === 10 || N.c === 20)) dit('sp_multi', .7, 40);
    if (N.pv < .28 && A.pv >= .28) dit('sp_faible', .5, 50); if (N.cad > A.cad) dit('sp_cadeau', .5, 60); const f = G.frais && Math.min(...Object.values(G.frais), 1); if (f < .22 && N.c > A.c) dit('sp_nul', .1, 90);
  }
  { const p0 = pas; pas = function (dt) { p0(dt); if (G.etat === 'jeu') tic(dt); }; __cuve.pas = pas; }
  { const e0 = G.oxo.entend; G.oxo.entend = function (n) { e0.call(this, n); if (G.etat === 'boutique' && G.carte && !Son.parle) { if (n === 'achat') dit('pi_achat', .7, 0); else if (n === 'refus') dit('pi_manque', .8, 0); } }; }
  $('#suite').addEventListener('click', () => { if (G.carte) dit('pi_salut', .6, 30); });
  // Oxo dit un mot quand il s'assoit ou qu'il essaie un chapeau
  { const a0 = Banc.assis; Banc.assis = function (m) { a0.call(this, m); setTimeout(() => { if (Banc.m) G.oxo.dit('banc', .7, 40); }, 1400); }; }
  { const c0 = Vest.choisit; Vest.choisit = function (k, muet, vise) { const av = G.plus.tete; c0.call(this, k, muet, vise); if (k && !muet && !vise && G.plus.tete === k && av !== k) G.oxo.dit('chapeau', .6, 6); }; }
  return { dit, get parle() { const l = Son.lecture; return !!Son.parle && (t - pris < .6 || !!(l && l.qui !== 'Oxo' && !(G.carte && G.carte.dial))); } };
})();
// Sous-titres des réactions (Oxo, le Speaker), à cocher dans Confort
{ const e = document.createElement('p'), p0 = Son.parole; let fin = 0; e.id = 'stitre'; $('#hud').append(e); Son.parole = function (t, qui) { const ok = p0.apply(this, arguments); if (ok && OPT.sousTitres && !(G.carte && G.carte.dial) && G.etat === 'jeu') { e.textContent = lie(`${qui} : ${t}`); e.classList.add('la'); fin = temps.value + Math.max(2.5, t.length * .065); } return ok; }; const m0 = HUD.maj; HUD.maj = function (dt) { m0.call(this, dt); if (fin && (temps.value > fin || (G.carte && G.carte.dial))) { fin = 0; e.classList.remove('la'); } }; }
