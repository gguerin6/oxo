// Écran « Commandes » : toutes les touches, au clavier, à la manette et au doigt. On y vient du menu principal ou de la pause.
const Commandes = {
  // action, clavier (nom d'une touche au choix entre crochets), manette, tactile
  L: [
    ['Se déplacer', [
      ['Courir', '[av][ga][re][dr]', 'Stick gauche', 'Pouce gauche'],
      ['Regarder', 'Souris', 'Stick droit', 'Glisser à droite'],
      ['Sauter, deux fois de suite', '[saut]', '{croix}', 'Flèche'],
      ['Esquiver', '[dash]', '{rond}', 'Double flèche']
    ]],
    ['Se battre', [
      ['Tirer', 'Clic|ou|Entrée', 'R2', 'Viseur'],
      ['Viser de près', '', 'L2', ''],
      ['Coup de queue', 'Clic droit|ou|[agit]', '{carre}', 'Flèche ronde'],
      ['Purger le percolateur', '[purge]', '{triangle}', 'Vapeur'],
      ['Roue des armes, à maintenir', '[roue]', 'L1|ou|R1', ''],
      ['Changer d’arme', '1 à 6|ou|Molette', 'Croix directionnelle', 'Icône de l’arme'],
      ['Arme précédente', '[prec]', '', '']
    ]],
    ['Explorer', [
      ['Parler, ouvrir', '[agit]', '{triangle}', 'Message à l’écran'],
      ['Gadget', '[gad]', 'R3', 'Bouton gadget'],
      ['Plan du monde', '[plan]', '{pave}', 'Pause'],
      ['Revoir l’objectif', '[obj]', 'Create', ''],
      ['Pause', 'Échap', 'Options', 'Pause']
    ]]
  ],
  V: [['clav', 'Clavier et souris'], ['pad', 'Manette'], ['doigt', 'Écran tactile']], v: 'clav', de: 'titre',
  touche(s) {
    const ps = { croix: 'Croix', rond: 'Rond', carre: 'Carré', triangle: 'Triangle', pave: 'Pavé tactile' };
    return s.split('|').map(q => q === 'ou' ? '<span>ou</span>' : /^\[/.test(q) ? q.match(/\w+/g).map(k => `<kbd>${nomCode(cleDe(k))}</kbd>`).join('') : /^\{/.test(q) ? (k => `<svg class="ps ${k}" viewBox="0 0 24 24" aria-hidden="true">${DESSINS[k]}</svg><span>${ps[k]}</span>`)(q.slice(1, -1)) : `<kbd>${q}</kbd>`).join('');
  },
  montre(v) {
    this.v = v; const i = this.V.findIndex(q => q[0] === v); for (const b of $$('#cmdV button')) b.setAttribute('aria-pressed', b.dataset.v === v);
    $('#cmdL').innerHTML = this.L.map(([t, A]) => `<div><h3>${t}</h3><dl>${A.filter(a => a[i + 1]).map(a => `<div><dt>${a[0]}</dt><dd>${this.touche(a[i + 1])}</dd></div>`).join('')}</dl></div>`).join(''); $('#cmdT').hidden = v !== 'clav' || G.tactile;
  },
  onglet(s) { const n = this.V.length, i = this.V.findIndex(q => q[0] === this.v); this.montre(this.V[(i + s + n) % n][0]); bruit('clic'); },
  ouvre() { this.de = $$('.ecran').find(e => !e.hidden).id; this.montre(G.source === 'pad' ? 'pad' : G.tactile ? 'doigt' : 'clav'); ecranMontre('commandes'); $('#commandes').scrollTop = 0; bruit('clic'); },
  ferme() { const d = this.de; ecranMontre(d); bruit('clic'); setTimeout(() => $(`#${d} .bCmd`).focus({ preventScroll: true }), 60); }
};
$('#cmdV').innerHTML = Commandes.V.map(([k, n]) => `<button type="button" data-v="${k}">${n}</button>`).join('');
$$('#cmdV button').forEach(b => b.onclick = () => { Commandes.montre(b.dataset.v); bruit('clic'); }); $$('.bCmd').forEach(b => b.onclick = () => Commandes.ouvre()); $('#cmdFin').onclick = () => Commandes.ferme();
// changer une touche se fait dans les réglages ; le bouton Retour de là-bas ramène ici
$('#cmdT').onclick = () => { ouvreOptions(); setTimeout(() => { $('#zClav').scrollIntoView({ block: 'start' }); $('#cles button').focus({ preventScroll: true }); }, 90); };
addEventListener('keydown', e => { if ($('#commandes').hidden) return; if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) Commandes.ferme(); } }, true);
