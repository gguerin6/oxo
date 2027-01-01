// Menus : chaque écran tient dans la fenêtre. Réglages rangés par onglets, mise à l'échelle légère si besoin,
// et en dernier recours défilement à l'intérieur du panneau, boutons principaux toujours visibles.
const Menus = {
  MIN: .88, sig: '', R: [['son', 'Son'], ['image', 'Image'], ['visee', 'Visée'], ['confort', 'Confort'], ['clav', 'Clavier']],
  monte() {
    const Z = $('#options .cols'), B = document.createElement('div'); B.id = 'optV'; B.setAttribute('role', 'group'); B.setAttribute('aria-label', 'Rubriques des réglages'); this.P = [...Z.children];
    this.R.forEach(([k, n], i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.v = k; b.textContent = n; b.onclick = () => { this.onglet(k); bruit('clic'); }; B.append(b); this.P[i].dataset.v = k; }); Z.before(B); this.onglet('son');
    const o0 = ouvreOptions; ouvreOptions = function () { Menus.onglet('son'); return o0.apply(this, arguments); }; $$('.bRegl').forEach(b => b.onclick = () => ouvreOptions());
    $('#cmdT').onclick = () => { ouvreOptions(); this.onglet('clav'); setTimeout(() => $('#cles button').focus({ preventScroll: true }), 90); };
    const e0 = ecranMontre; ecranMontre = function () { const r = e0.apply(this, arguments); Menus.sig = ''; Menus.ajuste(); return r; };
    addEventListener('resize', () => { this.sig = ''; this.ajuste(); }); setInterval(() => this.ajuste(), 250); document.addEventListener('click', () => setTimeout(() => this.ajuste(), 0));
  },
  onglet(k) { for (const b of $$('#optV button')) b.setAttribute('aria-pressed', b.dataset.v === k); for (const p of this.P) p.hidden = p.dataset.v !== k; const c = $('#options .cols'); if (c) c.scrollTop = 0; this.cur = k; this.sig = ''; this.ajuste(); },
  tourne(s) { const L = [...$$('#optV button')].filter(b => b.offsetParent), i = L.findIndex(b => b.dataset.v === this.cur), b = L[(i + s + L.length) % L.length]; this.onglet(b.dataset.v); b.focus({ preventScroll: true }); bruit('clic'); },
  ajuste() {
    const E = [...$$('.ecran')].find(e => !e.hidden); if (!E) { this.sig = ''; return; } const B = E.id === 'boutique' ? $('#etal') : E.querySelector('.boite'); if (!B) return; const s = [E.id, innerWidth, innerHeight, B.scrollHeight, B.textContent.length, this.cur].join(); if (s === this.sig) return;
    const st = getComputedStyle(E), H = E.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom); B.style.zoom = ''; B.style.maxHeight = 'none'; let k = 1; for (let i = 0; i < 4; i++) { const h = (E.id === 'boutique' ? this.haut(B) : B.offsetHeight) * (this.cz ? k : 1); if (h <= H + 1 || k <= this.MIN) break; k = Math.max(this.MIN, k * Math.min(.985, H / h)); B.style.zoom = k; }
    B.style.maxHeight = E.id === 'boutique' ? '' : H / k + 'px'; if (E.id === 'boutique') B.style.height = ''; B.classList.toggle('defile', B.scrollHeight > B.clientHeight + 2); this.sig = [E.id, innerWidth, innerHeight, B.scrollHeight, B.textContent.length, this.cur].join(); if (E.id === 'pause' && G.carte && G.carte.adv && G.carte.adv.plan && !this.pl) { this.pl = 1; }
  },
  // hauteur réelle du contenu de l'étal
  haut(B) { const r = B.lastElementChild.getBoundingClientRect(), t = B.getBoundingClientRect(); return (r.bottom - t.top + B.scrollTop + 18); }
};
// selon le navigateur, offsetHeight d'un élément zoomé est donné avant ou après zoom
{ const d = document.createElement('div'); d.style.cssText = 'position:absolute;height:100px;zoom:.5'; document.body.append(d); Menus.cz = Math.abs(d.offsetHeight - 100) < 2; d.remove(); }
Menus.monte();
