// Manette : DualSense, DualShock, Xbox et compagnie. En jeu, dans les menus et dans les dialogues.
G.source = 'clavier'; G.pad = null; let mp = {}, mRep = 0, mVu = false;
G.origine = s => { if (G.source === s) return; G.source = s; document.body.classList.toggle('manette', s === 'pad'); if (G.carte) G.carte.sigInv = ''; };
const PADS = () => { try { return navigator.getGamepads ? [...navigator.getGamepads()].filter(p => p && p.connected) : []; } catch (e) { return []; } };
G.vibre = (fort, faible, ms) => { if (G.source !== 'pad' || !G.vib || !mPad) return; const t = performance.now(); if (t < (G.vibT || 0) && fort < (G.vibF || 0)) return; G.vibT = t + ms; G.vibF = fort; try { const a = mPad.vibrationActuator; if (a && a.playEffect) { const p = a.playEffect('dual-rumble', { duration: ms, strongMagnitude: borne(fort), weakMagnitude: borne(faible) }); if (p && p.catch) p.catch(() => { }); } } catch (e) { } };
G.vib = LOC.lit('vib', true); let mPad = null;
const TOUCHES = { gad: ['F', 'R3'], agit: ['E', 'triangle'], saut: ['Espace', 'croix'], obj: ['O', 'create'] }, DESSINS = { croix: '<path d="M7 7l10 10M17 7L7 17"/>', rond: '<circle cx="12" cy="12" r="6"/>', carre: '<path d="M7 7h10v10H7z"/>', triangle: '<path d="M12 6l6.500 11h-13z"/>', pave: '<path d="M4 8h16v8H4z"/>' };
const touche = k => { if (G.tactile) return ''; if (G.source !== 'pad') return `<kbd>${TOUCHES[k][0]}</kbd>`; const n = TOUCHES[k][1]; return `<svg class="ps ${n}" viewBox="0 0 24 24" role="img" aria-label="${{ croix: 'Croix', triangle: 'Triangle', pave: 'Pavé tactile' }[n]}">${DESSINS[n]}</svg>`; };
function ditManette(p) { const e = $('#padMsg'); if (!e) return; e.hidden = !p; if (p) { const ps = /054c|dualsense|dualshock|wireless controller/i.test(p.id); e.textContent = `${ps ? 'Manette PlayStation reconnue' : 'Manette reconnue'}. ${Son.pret ? 'Croix pour valider.' : 'Clique une fois dans la page pour avoir le son, puis joue à la manette.'}`; } }
addEventListener('gamepadconnected', e => { ditManette(e.gamepad); if (G.etat === 'jeu') G.avis('Manette reconnue', 2); });
addEventListener('gamepaddisconnected', () => { ditManette(PADS()[0]); if (!PADS().length && G.source === 'pad') { G.origine('clavier'); if (G.etat === 'jeu') { pause(); $('#pObj strong').textContent = 'Manette débranchée'; $('#pObj p').textContent = 'Rallume-la, ou continue au clavier.'; } } });
function manette(dt) {
  const L = PADS(), g = L.find(p => p.buttons.some(b => b.pressed)) || (mPad && L.find(p => p.index === mPad.index)) || L[0]; mPad = g || null; if (!g) return null; if (!mVu) { mVu = true; ditManette(g); }
  const zone = (x, y) => { const l = Math.hypot(x, y); if (l < .14) return [0, 0]; const k = Math.min(1, (l - .14) / .82) / l; return [x * k, y * k]; }, b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .35)), f = i => { const p = b(i), r = p && !mp[i]; mp[i] = p; return r; }; const [lx, ly] = zone(g.axes[0] || 0, g.axes[1] || 0), [rx, ry] = zone(g.axes[2] || 0, g.axes[3] || 0);
  if (g.buttons.some(q => q.pressed) || lx || ly || rx || ry) G.origine('pad'); if (G.source !== 'pad') { for (let i = 0; i < 18; i++) mp[i] = b(i); return null; }
  if (G.etat !== 'jeu') { Roue.annule(); Roue.dp = b(4) || b(5); menuPad(f, b, lx, ly, dt); mp.t = false; return null; }
  if (Roue.pad(b(4), b(5), lx, ly, rx, ry)) { C.vise = false; for (let i = 0; i < 18; i++) mp[i] = b(i); mp.t = b(7); if (G.etat === 'jeu') tire(false); return { x: 0, z: 0, s: false }; }
  C.vise = b(6); const fr = (C.vise ? .5 : 1) * (G.J.cible ? .62 : 1), cr = v => Math.sign(v) * Math.abs(v) ** 1.7; C.dx += cr(rx) * 3.7 * dt * sens * fr; C.dy += cr(ry) * 2.5 * dt * sens * fr * (inv ? -1 : 1);
  if (f(0)) C.saut = true; if (f(1)) C.dash = true; if (f(2)) C.coup = true; if (f(3)) { if (G.carte && (G.carte.proche || G.carte.dial || G.carte.survol)) C.agit = true; else C.purge = true; } const d = f(15), q = f(14); if (f(11)) C.gad = true; if (d) G.armes.molette(1); if (q) G.armes.molette(-1); if (f(12)) G.armes.prend('percolateur'); if (f(13)) G.armes.prend('bulleur'); if (f(8)) { if (G.carte) G.carte.rappel(); } if (f(17) && G.carte) { pause(); return null; }
  const t = b(7); if (t !== mp.t) { mp.t = t; tire(t); } if (f(9)) { pause(); return null; } return { x: lx, z: -ly, s: b(0) };
}
// ---- menus : on va vers l'élément le plus proche dans la direction voulue ----
function menuPad(f, b, lx, ly, dt) {
  C.vise = false; const E = $$('.ecran').find(e => !e.hidden); if (!E) return; const L = [...E.querySelectorAll('button,input')].filter(e => !e.disabled && e.offsetParent !== null && !e.closest('[hidden]')); let a = document.activeElement; if (!L.includes(a)) a = null;
  let x = (b(15) ? 1 : 0) - (b(14) ? 1 : 0), y = (b(13) ? 1 : 0) - (b(12) ? 1 : 0); if (!x && !y) { if (Math.abs(lx) > .55) x = Math.sign(lx); else if (Math.abs(ly) > .55) y = Math.sign(ly); } for (const i of [12, 13, 14, 15]) mp[i] = b(i); mRep -= dt; const va = (x || y) && (mRep <= 0 || !mp.m); if (va) mRep = mp.m ? .13 : .36; mp.m = !!(x || y); if (!mp.m) mRep = 0;
  if (va) {
    if (a && x && a.type === 'range') { a.stepUp(x); a.dispatchEvent(new Event('input', { bubbles: true })); }
    else menuVa(E, L, a, x, y);
  }
  a = document.activeElement; if (!L.includes(a)) a = null; if (f(0)) { if (!a) { a = E.querySelector('[data-focus]') || L[0]; } if (a) a.click(); } if (f(1)) { if (Vest.on) Vest.retour(); else if (E.id === 'options') fermeOptions(); else if (G.etat === 'pause') reprend(); else if (G.etat === 'boutique' && G.carte) $('#suite').click(); } if (f(9) | f(17)) { if (Vest.on) Vest.retour(); else if (E.id === 'options') fermeOptions(); else if (G.etat === 'pause') reprend(); } for (const i of [2, 3, 4, 5, 6, 7, 8, 11]) mp[i] = b(i);
}
function menuVa(E, L, a, x, y) { const R = e => (e.type === 'radio' ? e.parentNode : e).getBoundingClientRect(); if (!a) a = E.querySelector('[data-focus]') || L[0]; else { const r = R(a), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let m = null, s = 1e9; for (const e of L) { if (e === a) continue; const q = R(e), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, av = dx * x + dy * y, la = x ? Math.max(0, Math.abs(dy) - (r.height + q.height) / 2) : Math.max(0, Math.abs(dx) - (r.width + q.width) / 2); if (av < 6) continue; const k = av + la * 3 + (x && la ? 60 : 0) + Math.abs(x ? dy : dx) * .12; if (k < s) { s = k; m = e; } } if (m) a = m; } if (a) { a.focus({ preventScroll: true }); a.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); bruit('clic', null, 0, .35, 1.5); } }
// au clavier aussi, les flèches vont d'un bouton à l'autre (un curseur ou un choix garde ses flèches gauche et droite)
addEventListener('keydown', e => {
  const m = /^Arrow(Up|Down|Left|Right)$/.exec(e.code); if (!m || e.defaultPrevented || Vest.on === 'photo') return; const E = $$('.ecran').find(e => !e.hidden); if (!E) return; const x = { Left: -1, Right: 1 }[m[1]] || 0, y = { Up: -1, Down: 1 }[m[1]] || 0, L = [...E.querySelectorAll('button,input')].filter(e => !e.disabled && e.offsetParent !== null && !e.closest('[hidden]')); let a = document.activeElement; if (!L.includes(a)) a = null;
  if (a && x && (a.type === 'range' || a.type === 'radio')) return; e.preventDefault(); menuVa(E, L, a, x, y);
});
