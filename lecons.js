// Apprendre en jouant : une consigne à la fois, au bon moment, qui s'efface dès que le geste est fait.
const Lecons = {
  appris: LOC.lit('appris', null), e: $('#lecon'), c: null, t: 0, pause: 1.2, fini: 0, m: {}, plan: false,
  L: [
    ['bouge', ['ZQSD', 'Stick gauche', 'Pouce gauche'], 'pour courir', () => !Lecons.duel(), m => (m.d = (m.d || 0) + Math.hypot(G.J.vx, G.J.vz) / 60) > 6],
    ['regarde', ['Souris', 'Stick droit', 'Glisse à droite'], 'pour regarder autour de toi', () => !Lecons.duel(), m => { const a = G.J.cy; m.r = (m.r || 0) + Math.abs(angDiff(a, m.a === undefined ? a : m.a)); m.a = a; return m.r > 1.1; }],
    ['saut', ['saut', 'Croix', 'Flèche'], 'deux fois, pour sauter plus haut', () => G.J.sol && !Lecons.duel() && !G.J.rail, () => G.J.sauts === 2],
    ['tir', ['Clic', 'R2', 'Viseur'], 'maintenu, pour tirer', () => Lecons.duel(), m => C.tir && (m.t = (m.t || 0) + 1) > 24],
    ['dash', ['dash', 'Rond', 'Double flèche'], 'pour esquiver : rien ne te touche pendant l’élan', () => !G.J.rail, () => G.J.dash > 0],
    ['purge', ['purge', 'Triangle', 'Vapeur'], 'dans la zone verte, pour une purge parfaite', () => { const a = G.armes.A.percolateur; return G.armes.sel === 'percolateur' && a.chaleur > .6 && !(G.carte && G.carte.proche); }, m => { const a = G.armes.A.percolateur.chaleur, f = m.c > .5 && a < .1; m.c = a; return f; }],
    ['queue', ['Clic droit', 'Carré', 'Flèche ronde'], 'pour un coup de queue, de tout près', () => Lecons.duel(9), () => G.J.coup > 0],
    ['arme', ['1 à 6', 'Croix directionnelle', 'Icône de l’arme'], 'pour changer d’arme', () => Lecons.duel() && ORDRE.filter(k => G.armes.A[k].eu).length > 1, m => { const s = G.armes.sel, f = m.s !== undefined && m.s !== s; m.s = s; return f; }],
    ['plan', ['plan', 'Options', 'Pause'], 'pour ouvrir le plan du monde', () => G.carte && G.carte.S.etape >= 2 && !Lecons.duel(24) && !G.carte.proche, () => Lecons.plan],
    ['roue', ['roue', 'L1 ou R1', ''], 'maintenu, pour la roue des armes', () => !G.tactile && ORDRE.filter(k => G.armes.A[k].eu).length > 2 && !Lecons.duel(14), () => Roue.on]
  ],
  duel(r = 22) { const J = G.J; return G.M.some(m => !m.fini && Math.hypot(m.x - J.x, m.z - J.z) < r && Math.abs(m.y - J.y) < 6); },
  nom(k) { const i = G.tactile ? 2 : G.source === 'pad' ? 1 : 0, n = k[i]; if (i) return n; if (n === 'ZQSD') { const q = ['av', 'ga', 're', 'dr'].map(c => nomCode(cleDe(c))); return q.join(q.every(x => x.length === 1) ? '' : ' '); } return CLES.some(c => c[0] === n) ? nomCode(cleDe(n)) : n; },
  garde(k) { this.appris[k] = 1; LOC.ecrit('appris', this.appris); },
  cache() { this.e.classList.remove('la', 'ok'); this.c = null; },
  maj(dt) {
    const c = G.carte; if (!this.appris) { this.appris = {}; if (c ? c.S.etape >= 2 : G.epreuve > 1) for (const l of this.L) this.appris[l[0]] = 1; LOC.ecrit('appris', this.appris); }
    if (G.etat !== 'jeu' || G.J.mort || (c && (c.dial || c.survol || c.course))) { if (this.c) { this.cache(); this.pause = .8; } return; }
    if (this.fini > 0) { if ((this.fini -= dt) <= 0) { this.cache(); this.pause = .7; } return; } if ((this.pause -= dt) > 0) return;
    for (const l of this.L) if (!this.appris[l[0]] && l !== this.c && l[0] !== 'purge' && l[0] !== 'plan' && l[4](this.m[l[0]] = this.m[l[0]] || {}) && l[3]()) this.garde(l[0]); // le joueur sait déjà : on ne le lui dit pas
    const l = this.c || this.L.find(l => !this.appris[l[0]] && l[3]()); if (!l) return; const s = this.nom(l[1]);
    if (this.c !== l || this.s !== s) { this.c = l; this.s = s; this.t = this.t0 === l[0] ? this.t : 0; this.t0 = l[0]; if (l[0] === 'plan') this.plan = false; const k = document.createElement('kbd'), p = document.createElement('span'); k.textContent = s; p.textContent = l[2]; this.e.replaceChildren(k, p); this.e.classList.remove('ok'); this.e.classList.add('la'); }
    this.t += dt; if (l[4](this.m[l[0]] = this.m[l[0]] || {})) { this.garde(l[0]); this.e.classList.add('ok'); this.fini = .9; bruit('defi_reussi', null, 0, .4, 1.3); } else if (this.t > 26) { this.garde(l[0]); this.cache(); this.pause = 2; } else if (!l[3]() && this.t > 2 && !['saut', 'dash'].includes(l[0])) { this.cache(); this.pause = .5; }
  }
};
{ const m0 = HUD.maj; HUD.maj = function (dt) { m0.call(this, dt); Lecons.maj(dt); }; }
{ const p0 = pause; pause = function () { Lecons.plan = true; return p0.apply(this, arguments); }; }
$('#oLec').onclick = () => { Lecons.appris = {}; Lecons.m = {}; Lecons.t0 = ''; LOC.ecrit('appris', {}); $('#oLec').textContent = 'C’est noté'; bruit('achat'); setTimeout(() => $('#oLec').textContent = 'Revoir', 1600); };
