// Confort de jeu : réglages, touches au choix, alertes à l'écran, voyage rapide, préchargement, reprise après incident.
const OPT = Object.assign(G.opt, { mus: 1, eff: 1, voi: 1, qual: 'auto', cles: {}, ...LOC.lit('opt', {}) }), sauveOpt = () => LOC.ecrit('opt', OPT);

// ---------- touches au choix ----------
const CLES = [['av', 'Avancer', 'KeyW'], ['re', 'Reculer', 'KeyS'], ['ga', 'Aller à gauche', 'KeyA'], ['dr', 'Aller à droite', 'KeyD'], ['saut', 'Sauter', 'Space'], ['dash', 'Esquiver', 'ShiftLeft'], ['agit', 'Parler, ouvrir', 'KeyE'], ['gad', 'Gadget', 'KeyF'], ['purge', 'Purger', 'KeyR'], ['roue', 'Roue des armes', 'KeyQ'], ['prec', 'Arme précédente', 'KeyX'], ['obj', 'Revoir l’objectif', 'KeyO'], ['plan', 'Plan du monde', 'Tab']];
let dispo = null, guette = null, carteCles = {};
const NOMS_CLES = { Space: 'Espace', ShiftLeft: 'Maj', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl', ControlRight: 'Ctrl droite', AltLeft: 'Alt', AltRight: 'Alt Gr', Tab: 'Tab', Enter: 'Entrée', Backspace: 'Retour', CapsLock: 'Verr. Maj', ArrowUp: 'Flèche haut', ArrowDown: 'Flèche bas', ArrowLeft: 'Flèche gauche', ArrowRight: 'Flèche droite' }, AZERTY = { KeyW: 'Z', KeyZ: 'W', KeyA: 'Q', KeyQ: 'A', Semicolon: 'M', KeyM: ',' };
const nomCode = c => { if (NOMS_CLES[c]) return NOMS_CLES[c]; const d = dispo && dispo.get(c); if (d) return d.toUpperCase(); if (AZERTY[c]) return AZERTY[c]; return c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Pavé '); };
const cleDe = k => OPT.cles[k] || CLES.find(q => q[0] === k)[2];
function relieCles() {
  carteCles = {}; for (const [k, , d] of CLES) carteCles[cleDe(k)] = d; for (const [, , d] of CLES) if (!carteCles[d]) carteCles[d] = 'Rien'; TOUCHES.agit[0] = nomCode(cleDe('agit')); TOUCHES.saut[0] = nomCode(cleDe('saut')); TOUCHES.obj[0] = nomCode(cleDe('obj')); TOUCHES.gad[0] = nomCode(cleDe('gad')); if (G.carte) { G.carte.sigInv = ''; G.carte.adv.sigG = ''; }
  const dl = $('.touches .clav'), L = [[['av', 'ga', 're', 'dr'].map(k => nomCode(cleDe(k))).join(' '), 'courir'], ['Souris', 'viser, clic pour tirer'], [nomCode(cleDe('saut')), 'sauter, deux fois'], [nomCode(cleDe('dash')), 'esquiver'], ['Clic droit', 'coup de queue'], [nomCode(cleDe('agit')), 'parler, ouvrir'], [nomCode(cleDe('gad')), 'gadget'], [nomCode(cleDe('roue')) + ' maintenu', 'roue des armes'], ['1 à 6, molette', 'changer d’arme'], [nomCode(cleDe('prec')), 'arme précédente'], [nomCode(cleDe('purge')), 'purger le percolateur'], [nomCode(cleDe('plan')), 'plan du monde'], [nomCode(cleDe('obj')), 'revoir l’objectif'], ['Échap', 'pause']]; if (L[0][0].length === 7) L[0][0] = L[0][0].replace(/ /g, ''); dl.innerHTML = ''; for (const [a, b] of L) { const d = document.createElement('div'), t = document.createElement('dt'), e = document.createElement('dd'); t.textContent = a; e.textContent = b; d.append(t, e); dl.append(d); }
  const Z = $('#cles'); Z.innerHTML = ''; for (const [k, n] of CLES) { const l = document.createElement('div'), s = document.createElement('span'), b = document.createElement('button'); s.textContent = n; b.type = 'button'; b.textContent = guette === k ? 'Appuie…' : nomCode(cleDe(k)); b.className = 'choix' + (guette === k ? ' attend' : ''); b.setAttribute('aria-label', `${n} : ${b.textContent}. Changer de touche`); b.onclick = () => { guette = k; relieCles(); $('#cles .attend').focus(); }; l.append(s, b); Z.append(l); }
}
const change = (e, c) => Object.defineProperty(e, 'code', { get: () => c });
addEventListener('keydown', e => {
  if (guette) { e.preventDefault(); e.stopImmediatePropagation(); const k = guette; guette = null; if (e.code !== 'Escape' && !/^(Digit|Numpad)[1-6]$|^F\d|^KeyP$|^Meta/.test(e.code)) { const av = cleDe(k), q = CLES.find(q => q[0] !== k && cleDe(q[0]) === e.code); if (q) OPT.cles[q[0]] = av; OPT.cles[k] = e.code; sauveOpt(); bruit('achat'); } else bruit('refus'); relieCles(); const i = CLES.findIndex(q => q[0] === k), b = $('#cles').children[i]; if (b) b.lastChild.focus(); return; }
  if (!$('#options').hidden) { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fermeOptions(); } return; }
  if (G.etat !== 'jeu') return; if (/^(Space|Tab|Arrow|Alt)/.test(e.code)) e.preventDefault(); const c = carteCles[e.code]; if (c && c !== e.code) change(e, c); if (e.code === 'KeyX' && !e.repeat && !(G.carte && (G.carte.dial || G.carte.survol))) G.armes.derniere();
}, true);
addEventListener('keyup', e => { const c = carteCles[e.code]; if (c && c !== e.code) change(e, c); }, true);

// ---------- écran des réglages ----------
let avantOpt = null;
function ouvreOptions() { avantOpt = $$('.ecran').find(e => !e.hidden).id; ecranMontre('options'); bruit('clic'); const e = $('#options'); e.scrollTop = 0; setTimeout(() => $('#vol').focus({ preventScroll: true }), 60); }
function fermeOptions() { guette = null; relieCles(); ecranMontre(avantOpt || 'titre'); const b = $('#' + (avantOpt || 'titre') + ' .bRegl'); if (b) setTimeout(() => b.focus({ preventScroll: true }), 60); bruit('clic'); }
$$('.bRegl').forEach(b => b.onclick = ouvreOptions); $('#optFin').onclick = fermeOptions;
const volumes = () => { Son.volumeMusique(OPT.mus); Son.volumeEffets(OPT.eff); Son.volumeVoix(OPT.voi); };
for (const [id, k, f] of [['#vMus', 'mus', volumes], ['#vEff', 'eff', volumes], ['#vVoi', 'voi', volumes], ['#champ', 'fov', () => { }]]) { const e = $(id); e.value = OPT[k]; e.oninput = () => { OPT[k] = +e.value; f(); sauveOpt(); }; e.onchange = () => { if (id === '#vEff') bruit('perle'); }; }
for (const [id, k] of [['#oCh', 'change'], ['#oCo', 'courbe'], ['#oAl', 'alertes']]) { if (OPT[k] === undefined) OPT[k] = true; const e = $(id); e.checked = OPT[k]; e.onchange = () => { OPT[k] = e.checked; sauveOpt(); }; }
const tourne = (id, k, L, f) => { const b = $(id), m = () => { const q = L.find(q => q[0] === OPT[k]) || L[0]; b.textContent = q[1]; }; m(); b.onclick = () => { const i = L.findIndex(q => q[0] === OPT[k]); OPT[k] = L[(i + 1) % L.length][0]; m(); sauveOpt(); bruit('clic'); f && f(); }; };
function qualite() { if (!ren || OPT.qual === 'auto') { fige = false; nf = 0; avantQ = null; return; } qual = { haute: 1, moyenne: .8, legere: .58 }[OPT.qual]; const o = OPT.qual === 'legere' ? 1024 : 2048; if (soleil.shadow.mapSize.x !== o) { soleil.shadow.mapSize.set(o, o); if (soleil.shadow.map) { soleil.shadow.map.dispose(); soleil.shadow.map = null; } } taille(); }
tourne('#oAi', 'aide', [[.5, 'Légère'], [1, 'Normale'], [1.8, 'Forte']]); tourne('#oQu', 'qual', [['auto', 'Automatique'], ['haute', 'Haute'], ['moyenne', 'Moyenne'], ['legere', 'Légère']], qualite);
$('#clesD').onclick = () => { OPT.cles = {}; sauveOpt(); relieCles(); bruit('achat'); };
const plein = $$('.plein'); if (!document.fullscreenEnabled || !document.documentElement.requestFullscreen) plein.forEach(b => b.hidden = true); else { plein.forEach(b => b.onclick = () => { try { const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => plein.forEach(b => b.hidden = true)); } catch (e) { } }); document.addEventListener('fullscreenchange', () => plein.forEach(b => b.textContent = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran')); }
relieCles(); if (navigator.keyboard && navigator.keyboard.getLayoutMap) try { navigator.keyboard.getLayoutMap().then(m => { dispo = m; relieCles(); }, () => { }); } catch (e) { }

// ---------- alertes : d'où vient le coup, ce qui arrive hors de l'écran ----------
const Alerte = {
  L: [], e: $('#alerte'), monte() { this.c = [...this.e.querySelectorAll('.c')]; this.f = [...this.e.querySelectorAll('.f')]; },
  angle(x, z) { const J = G.J, dx = x - J.x, dz = z - J.z, c = Math.cos(J.cy), s = Math.sin(J.cy); return Math.atan2(-dx * c + dz * s, dx * s + dz * c); },
  coup(de) { if (!de || de.x === undefined) return; this.L.unshift({ x: de.x, z: de.z, t: 1.1 }); this.L.length = Math.min(3, this.L.length); },
  maj(dt) {
    if (!this.c) this.monte(); this.L = this.L.filter(q => (q.t -= dt) > 0); this.c.forEach((e, i) => { const q = this.L[i]; e.style.opacity = q ? Math.min(1, q.t * 1.6) : 0; if (q) e.setAttribute('transform', `rotate(${(this.angle(q.x, q.z) * 57.3).toFixed(1)})`); });
    const V = []; if (OPT.alertes && !G.J.mort) { const J = G.J, b = Math.atan(Math.tan(cam.fov * PI / 360) * cam.aspect) * .92, voit = (x, z, k) => { const a = this.angle(x, z); if (Math.abs(a) > b) V.push([a, k]); }; for (const p of G.P) { if (!p.ennemi || p.t === 'oeuf') continue; const dx = J.x - p.x, dz = J.z - p.z, d = Math.hypot(dx, dz), v = Math.hypot(p.vx, p.vz) || 1; if (d < 20 && d > 1.2 && (p.vx * dx + p.vz * dz) / v / d > .6) voit(p.x, p.z, d); } for (const m of G.M) if (!m.fini && (m.etat === 'roule' || m.etat === 'mord' || m.etat === 'charge' || m.etat === 'frappe')) { const d = Math.hypot(m.x - J.x, m.z - J.z); if (d < 11) voit(m.x, m.z, d); } V.sort((a, b) => a[1] - b[1]); }
    this.f.forEach((e, i) => { const q = V[i]; e.style.opacity = q ? .95 : 0; if (q) e.setAttribute('transform', `rotate(${(q[0] * 57.3).toFixed(1)})`); });
  }
};
{ const b0 = Heros.prototype.blesse; Heros.prototype.blesse = function (d, de, pique) { const r = b0.call(this, d, de, pique); if (r) { Alerte.coup(de); if (G.touchee2) G.touchee2(); } return r; }; }
{ const m0 = HUD.maj; HUD.maj = function (dt) { m0.call(this, dt); Alerte.maj(dt); Confort.maj(dt); }; }

// ---------- maintenir pour passer un dialogue, rappel de sauvegarde, effet du café, voyage rapide ----------
const Confort = {
  tient: 0, vu: -99, sec: 0,
  maj(dt) {
    const c = G.carte, d = c && c.dial, p = mPad && G.source === 'pad' ? [0, 3].some(i => mPad.buttons[i] && mPad.buttons[i].pressed) : false; if (d && (T.KeyE || T.Space || T.Enter || p || this.doigt)) { if (this.bloc !== true) { this.tient += dt; if (this.tient > .15) $('#dialogue').style.setProperty('--p', borne((this.tient - .15) / .5)); if (this.tient > .65) { this.bloc = true; this.tient = 0; d.i = d.L.length - 1; d.t = 9; c.avanceDial(); $('#dialogue').style.setProperty('--p', 0); } } } else { if (this.tient) $('#dialogue').style.setProperty('--p', 0); this.tient = 0; this.bloc = false; }
    const J = G.J, e = $('#effet'), s = J.cafe > 0 ? Math.ceil(J.cafe) : 0; if (s !== this.sec) { this.sec = s; e.hidden = !s; if (s) { e.textContent = `Expresso ${s} s`; e.classList.toggle('fin', s <= 3); if (s <= 3) bruit('clic', null, 0, .9, 1.9 - s * .2); } else if (!J.mort) bruit('vide', null, 0, .5, .8); }
    if (c && c.S.ck) { const k = c.S.ck.split('.')[0]; c.S.bv = c.S.bv || {}; c.S.bv[k] = c.S.ck; }
  },
  enregistre() { const t = performance.now(); if (G.etat !== 'jeu' || t - this.vu < 9000) return; this.vu = t; const e = $('#sauv'); e.classList.remove('la'); void e.offsetWidth; e.classList.add('la'); },
  voyage() {
    const z = $('#voyage'), c = G.carte; z.innerHTML = ''; z.hidden = true; if (!c || c.chef || c.dial || c.def || c.course || c.adv.mi || G.J.mort || G.M.some(m => !m.fini && Math.hypot(m.x - G.J.x, m.z - G.J.z) < 16)) return; const S = c.S, V = { ...(S.bv || {}) }, acquis = { port: 1, jardin: S.planeur, buanderie: S.grappin, canards: S.canard, mousse: S.bulle, phare: S.vannes.phare, arene: (S.ep || 1) > 1 }; let n = 0;
    const h = document.createElement('span'); h.textContent = 'Voyager vers'; z.append(h); for (const k of ['port', 'jardin', 'buanderie', 'canards', 'mousse', 'phare', 'arene']) { const id = V[k] || (acquis[k] && (c.L.bouees.find(b => b.id.startsWith(k + '.')) || {}).id); if (!id || !c.bouee(id)) continue; const b = document.createElement('button'), q = NOMS[k].replace(/^(la |le |l’)/, ''); b.type = 'button'; b.className = 'choix'; b.textContent = q[0].toUpperCase() + q.slice(1); b.onclick = () => { const pv = G.J.pv; S.ck = id; c.pose(id); G.J.pv = pv; G.J.inv = 1.5; reprend(); bruit('porte'); G.fx.gerbe(G.J.x, G.J.y + 1, G.J.z, 40, 6, [1, 2.4, 3.2], { type: 5, s0: .14, s1: .05, vie: .9, g: 4 }); G.annonce(b.textContent, 'Glou, tu y es', 1.8); c.sauve(); }; z.append(b); n++; } z.hidden = n < 2;
  }
};
$('#dialogue').addEventListener('pointerdown', () => { Confort.doigt = true; }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { Confort.doigt = false; });
{ const s0 = Vadrouille.prototype.sauve; Vadrouille.prototype.sauve = function () { const r = s0.call(this); if (r) Confort.enregistre(); return r; }; }

// ---------- le monde se télécharge pendant l'écran titre ----------
function prechauffe() { const n = navigator.connection; if (window.bot || (n && (n.saveData || /2g/.test(n.effectiveType || '')))) return; const L = [...VAD_FICHIERS]; const suite = () => { if (vadrouille || vadCharge) return; const f = L.shift(); if (!f) return; const l = document.createElement('link'); l.rel = 'preload'; l.as = 'script'; l.href = f + '.js'; l.onload = l.onerror = suite; document.head.append(l); }; suite(); suite(); }
{ const d0 = demarre; demarre = async function () { await d0(); volumes(); qualite(); setTimeout(prechauffe, 1200); }; }
addEventListener('pointerdown', () => setTimeout(volumes, 50), { once: true }); addEventListener('keydown', () => setTimeout(volumes, 50), { once: true });

// ---------- carte graphique perdue : on le dit, et rien n'est perdu ----------
$('#c').addEventListener('webglcontextlost', e => { e.preventDefault(); G.manuel = true; try { if (G.etat === 'jeu' && G.carte) G.carte.sauve(); } catch (x) { } const c = $('#charge'); c.hidden = false; $('#chBar').parentNode.hidden = true; $('#chTxt').textContent = 'La carte graphique a lâché l’affaire. Ta partie est enregistrée : recharge la page pour reprendre.'; const b = document.createElement('button'); b.className = 'b'; b.textContent = 'Recharger'; b.onclick = () => location.reload(); c.append(b); b.focus(); });
// ---------- filet de sécurité : Oxo tombé dans un décor creux (colonne, rocher…) est ramené au dernier endroit dégagé ----------
Object.assign(Vadrouille.prototype, {
  enferme(J) { const o = this._fo = this._fo || new V3(); o.set(J.x, J.y + .8, J.z); let n = 0, m = 0; for (let i = 0; i < 16; i++) { const a = i * TAU / 16, d = this.rayon(o, Math.sin(a), 0, Math.cos(a), 3.5, 0); if (d < 2.6) n++; if (d < 3.4) m++; } return n === 16 ? 2 : m > 10 ? 1 : 0; }, // 2 : tout est bouché, 1 : presque
  filet(dt, C) {
    const J = G.J, F = this.F = this.F || { t: 0, n: 0, libre: null }; if (J.rail || J.mort || this.dial || this.b) { F.n = 0; return; } F.pousse = F.pousse || Math.hypot(C.mx, C.mz) > .4 || C.saut; F.t += dt; if (F.t < .4) return; F.t = 0; const pousse = F.pousse; F.pousse = false;
    const e = this.enferme(J); if (!e || this.L.souffles.some(s => !s.off && Math.hypot(s.x - J.x, s.z - J.z) < 3)) { F.n = 0; if (J.sol && this.ts > .3) F.libre = { x: J.x, y: J.y, z: J.z }; return; }
    if (!F.n || Math.hypot(J.x - F.x, J.z - F.z) > 2.2 || Math.abs(J.y - F.y) > 5) { F.n = 0; F.x = J.x; F.y = J.y; F.z = J.z; F.cap = 0; F.der = null; } if (pousse) { F.n++; const c = J.cy + Math.atan2(C.mx, -C.mz); if (F.der !== null) F.cap += Math.abs(angDiff(c, F.der)); F.der = c; } if (F.n < (e > 1 ? 6 : 10) || (e < 2 && F.cap < 2) || !F.libre) return; F.n = 0; const s = F.libre; G.fx.gerbe(J.x, J.y + .8, J.z, 30, 5, [1.4, 2.4, 2.6], { vie: .6, s0: .12 }); this.J0(); J.x = s.x; J.y = s.y + .1; J.z = s.z; J.vx = J.vy = J.vz = 0; J.ly = J.y; J.inv = 1; this.sur = { ...s }; G.fx.gerbe(J.x, J.y + .8, J.z, 40, 6, [1.4, 2.4, 2.6], { vie: .8, s0: .12, haut: 2 }); bruit('bulle_eclate', J.x, J.z, .9, 1.1); G.vibre(.3, .3, 150);
  },
});
// ---------- on ferme l'onglet ou on change d'application : rien n'est perdu ----------
{ const garde = () => { const c = G.carte; try { if (c && c.S && !G.auto && !c.survol && (G.etat === 'jeu' || G.etat === 'pause' || G.etat === 'boutique')) c.sauve(); } catch (e) { } }; addEventListener('pagehide', garde); document.addEventListener('visibilitychange', () => { if (document.hidden) garde(); }); }
