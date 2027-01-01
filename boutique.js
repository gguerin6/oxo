/* La boutique de Pincette, rendue visible : ce qu'on peut s'offrir, la leçon, l'icône du plan, la ligne du menu Pause et le voyage.
   Modèle de l'enseigne : blender/enseigne.py, posé par foire.js. Les prix suivent rayons() et PLUS (jeu.js). */
const Echoppe = {
  vu: false, t: 0, peut: null, f: [-.978, .208], // f : direction du devant du comptoir
  // ce que les perles permettent d'acheter, améliorations d'Oxo d'abord
  achats() {
    const L = [], P = G.perles; if (!G.armes || !G.plus) return L; for (const k in PLUS) { if (!Amelio.possible(k)) continue; const n = G.plus[k] || 0, p = PLUS[k].prix[n]; if (p && P >= p) L.push([PLUS[k].nom, p]); }
    for (const k of ORDRE) { const a = G.armes.A[k], A = ARMES[k]; if (!a.eu) { if (P >= A.prix) L.push([A.nom, A.prix]); } else if (a.niveau < 2) { const p = Math.ceil([260, 620][a.niveau] * (1 - a.xp / [900, 2600][a.niveau] * .7) / 5) * 5; if (P >= p) L.push([`${A.noms[a.niveau]} niveau ${a.niveau + 2}`, p]); } } return L;
  },
  maj(dt) { if ((this.t -= dt) > 0) return; this.t = .8; this.peut = this.achats()[0] || null; },
  pnj() { const c = G.carte; return c && c.L.pnj.find(p => p.role === 'pincette'); },
  devant(d = 4.1) { const p = this.pnj(); if (!p) return null; const x = p.x + this.f[0] * d, z = p.z + this.f[1] * d; return { x, y: G.carte.solY(x, z, p.y + .6), z }; },
  // petit auvent rayé, pour le plan et la mini-carte
  icone(x, u, v, e = 1) {
    x.save(); x.translate(u, v); x.scale(e, e); x.lineJoin = 'round'; x.lineWidth = 2.4; x.strokeStyle = '#2c1426'; x.fillStyle = '#fff3dc'; x.beginPath(); x.rect(-7.5, -1, 15, 10); x.fill(); x.stroke(); x.fillStyle = '#0f6b74'; x.fillRect(-2.5, 3, 5, 5.5);
    for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#fff3dc' : '#ff5a45'; x.beginPath(); x.moveTo(-10 + i * 5, -1); x.lineTo(-8 + i * 4, -9); x.lineTo(-4 + i * 4, -9); x.lineTo(-5 + i * 5, -1); x.arc(-7.5 + i * 5, -1, 2.5, 0, PI); x.fill(); } x.beginPath(); x.moveTo(-10, -1); x.lineTo(-8, -9); x.lineTo(8, -9); x.lineTo(10, -1); for (let i = 3; i >= 0; i--) x.arc(-7.5 + i * 5, -1, 2.5, 0, PI); x.closePath(); x.stroke(); x.restore();
  },
  // la leçon n'annonce pas une touche : l'auvent remplace le mot
  etiquette() { const l = Lecons.c; if (!l || l[0] !== 'boutique') return; const k = Lecons.e.querySelector('kbd'); if (!k || k.firstElementChild) return; const v = document.createElement('canvas'); v.width = 120; v.height = 108; v.setAttribute('role', 'img'); v.setAttribute('aria-label', 'Boutique'); this.icone(v.getContext('2d'), 60, 55, 4.6); k.replaceChildren(v); },
  // ligne du menu Pause
  menu() {
    const e = $('#echoppe'), c = G.carte, L = c ? this.achats() : []; e.hidden = !L.length || c.S.etape < 2; if (e.hidden) return; const [n, p] = L[0], r = L.length - 1; e.querySelector('strong').textContent = 'Tu peux t’améliorer'; e.querySelector('p').textContent = `${n} pour ${p} perles${r ? `, ou ${r} autre${r > 1 ? 's' : ''} achat${r > 1 ? 's' : ''}` : ''}, chez Pincette, à l’est du port.`; $('#bEchoppe').hidden = !this.libre();
  },
  libre() { const c = G.carte, J = G.J; return !!c && !c.chef && !c.dial && !c.def && !c.course && !c.adv.mi && !(c.foire && c.foire.jeu) && !(c.envol && c.envol.vol) && !J.mort && !c.reste() && !G.M.some(m => !m.fini && Math.hypot(m.x - J.x, m.z - J.z) < 16); },
  va() {
    const c = G.carte, J = G.J, pv = J.pv, d = this.devant(4.6), b = c.L.bouees.find(b => b.id.startsWith('port.')); if (!d || !this.libre()) return; c.pose(b && b.id); const a = Math.atan2(-this.f[0], -this.f[1]); Object.assign(J, { x: d.x, y: d.y, z: d.z, ly: d.y, yaw: a, cy: a, vx: 0, vy: 0, vz: 0, sol: true, pv, inv: 1.5 }); if (b) c.S.ck = b.id; reprend(); bruit('porte'); G.fx.gerbe(J.x, J.y + 1, J.z, 40, 6, [1, 2.4, 3.2], { type: 5, s0: .14, s1: .05, vie: .9, g: 4 }); G.annonce('La Conserverie', 'Pincette t’attend au comptoir', 2); c.sauve();
  }
};
$('#bEchoppe').onclick = () => Echoppe.va();
Lecons.L.push(['boutique', ['Boutique', 'Boutique', 'Boutique'], 'Tu as assez de perles pour t’améliorer : va voir Pincette, à l’est du port', () => G.carte && G.carte.S.etape >= 2 && Echoppe.peut && Echoppe.libre() && !Lecons.duel(30), () => Echoppe.vu]);
{ const m0 = HUD.maj; HUD.maj = function (dt) { Echoppe.maj(dt); m0.call(this, dt); Echoppe.etiquette(); }; }
{ const p0 = pause; pause = function () { const r = p0.apply(this, arguments); if (G.etat === 'pause') Echoppe.menu(); return r; }; }
