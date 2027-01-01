/* Ce qui protège la partie : copie de secours, export et reprise, rattrapage des erreurs en pleine partie.
   Se charge en dernier. L'écran de panne (ecranPanne) et le chargement (chargeur) sont dans index.html. */
const recharge = () => location.reload();

// ---------- la partie enregistrée ----------
const nombre = v => typeof v === 'number' && isFinite(v);
const Partie = {
  refus: false, repris: 0, perdu: false, autre: false, tb: 0, et: null, dit: false,
  brut(k) { try { return localStorage.getItem('cuve-' + k); } catch (e) { return null; } },
  pose(k, t) { try { localStorage.setItem('cuve-' + k, t); return true; } catch (e) { return false; } },
  lis(t) { try { const m = this.borne(JSON.parse(t)); return this.valide(m) ? m : null; } catch (e) { return null; } },
  valide(m) {
    const o = v => !!v && typeof v === 'object', a = m && m.a, S = m && m.S; if (!o(a) || !o(S) || !o(a.plus) || !nombre(a.perles) || !Array.isArray(a.armes) || !a.armes.length || a.armes.length > ORDRE.length) return false;
    if (!a.armes.every(v => Array.isArray(v) && v.length >= 5 && v.slice(1, 5).every(nombre))) return false; const si = (v, f) => v === undefined || f(v); return !S.v2 || (nombre(S.etape) && si(S.vannes, o) && si(S.bulbes, Array.isArray) && si(S.bobines, Array.isArray)); // les parties d'avant n'ont pas tous les champs
  },
  // une partie abîmée ou un code bricolé ne doit jamais empêcher le jeu de démarrer : chaque champ revient à une valeur possible
  borne(m) {
    const obj = v => !!v && typeof v === 'object' && !Array.isArray(v), ent = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v) || 0)), a = m && m.a, S = m && m.S; if (!obj(a) || !obj(S)) return m;
    if (!Object.hasOwn(DIFFS, a.diff)) a.diff = 'normal'; if (nombre(a.perles)) a.perles = ent(a.perles, 0, 1e7); if (Array.isArray(a.armes)) for (const v of a.armes) if (Array.isArray(v) && nombre(v[1])) v[1] = ent(v[1], 0, 2);
    if (obj(a.plus)) { const p = a.plus; for (const k in PLUS) if (k in p && Array.isArray(PLUS[k].prix)) p[k] = ent(p[k], 0, PLUS[k].prix.length); for (const k of ['tro', 'cor']) if (k in p) p[k] = ent(p[k], 0, 6); for (const k of ['rec', 'cha']) if (k in p) p[k] = Array.isArray(p[k]) ? p[k].filter(q => typeof q === 'string' && (k === 'rec' ? Object.hasOwn(RECETTES, q) : Object.hasOwn(CHAPEAUX, q))) : []; if (p.tete && !Object.hasOwn(CHAPEAUX, p.tete)) p.tete = ''; }
    if ('ep' in S) S.ep = ent(S.ep, 1, 999); if ('etape' in S) S.etape = ent(S.etape, 0, 6); for (const k of ['vannes', 'crevettes', 'coffres', 'camps', 'vus', 'merv', 'pepins', 'ouv', 'foire', 'bancs', 'bv', 'dit', 'q', 'fant']) if (k in S && S[k] !== null && !obj(S[k])) delete S[k]; for (const k of ['crevettes', 'coffres', 'camps', 'vus']) if (S[k] === null) S[k] = {};
    if (obj(S.q)) for (const k of ['s', 'b', 'f', 'wt', 'w']) if (k in S.q && !Array.isArray(S.q[k])) delete S.q[k]; if (obj(S.fant) && !(Array.isArray(S.fant.t) && Array.isArray(S.fant.p))) delete S.fant; return m;
  },
  copie(k) { try { const c = JSON.parse(this.brut(k)); return c && this.valide(this.borne(c.m)) ? c : null; } catch (e) { return null; } },
  // une partie illisible n'est jamais écrasée sans essayer la copie de secours
  lit(d) {
    const t = this.brut('monde'); if (!t || t === 'null') return d; const m = this.lis(t); if (m) return m; if (this.brut('mondeX') !== t) this.pose('mondeX', t);
    const c = this.copie('mondeB'); if (c) { this.repris = c.t; this.pose('monde', JSON.stringify(c.m)); return c.m; } this.perdu = true; this.pose('monde', 'null'); return d;
  },
  ecrit(m) {
    if (this.autre) return true; if (!this.valide(m)) { Panne.note(new Error('Partie incohérente, non enregistrée')); return false; }
    const n = Date.now(); if (n - this.tb > 120000 || m.S.etape !== this.et) { const t = this.brut('monde'), av = t && this.lis(t); if (av) this.pose('mondeB', JSON.stringify({ t: n, m: av })); this.tb = n; this.et = m.S.etape; }
    const ok = this.pose('monde', JSON.stringify(m)); if (ok) { this.refus = false; if (!this.garde) { this.garde = true; const s = navigator.storage; if (s && s.persist && !/Firefox/.test(navigator.userAgent)) try { s.persist().catch(() => { }); } catch (e) { } } } else this.refuse(); return ok;
  },
  refuse() { this.refus = true; if (!this.dit && G.etat === 'jeu') { this.dit = true; G.annonce('Partie non enregistrée', 'Ton navigateur bloque la sauvegarde. Copie ta partie : Pause, Réglages, Confort, Ma partie', 7); bruit('refus'); } },
  // ---- le code : OXO1.<partie>.<contrôle>, à copier ou à garder dans un fichier ----
  somme(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); },
  code(m) { const o = new TextEncoder().encode(JSON.stringify(m)); let s = ''; for (const c of o) s += String.fromCharCode(c); s = btoa(s); return `OXO1.${s}.${this.somme(s)}`; },
  propre(v, n = 0) { if (n > 6) return null; if (v === null || typeof v === 'boolean') return v; if (typeof v === 'number') return isFinite(v) ? v : 0; if (typeof v === 'string') return v.replace(/[<>&"`]/g, '').slice(0, 60); if (Array.isArray(v)) return v.slice(0, 900).map(x => this.propre(x, n + 1)); if (typeof v !== 'object') return null; const r = {}; for (const k of Object.keys(v).slice(0, 400)) if (/^[\w.,\-]{1,40}$/.test(k) && k !== '__proto__') r[k] = this.propre(v[k], n + 1); return r; },
  decode(t) { const r = /OXO1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)/, x = /OXO1\.([A-Za-z0-9+/=\s]+)\.([a-z0-9]+)/.exec(String(t)), q = [x && [0, x[1].replace(/\s+/g, ''), x[2]], r.exec(String(t).replace(/\s+/g, ''))].find(q => q && this.somme(q[1]) === q[2]); if (!q) return null; try { const m = this.borne(this.propre(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(q[1]), c => c.charCodeAt(0)))))); return this.valide(m) ? m : null; } catch (e) { return null; } },
  etapes(S) { const q = S.vannes || {}; return (q.jardin ? 1 : 0) + (q.buanderie && S.grappin ? 1 : 0) + (S.canard ? 1 : 0) + (S.bulle ? 1 : 0) + (q.phare ? 1 : 0) + (S.etape >= 5 ? 1 : 0); },
  resume(m) { const n = this.etapes(m.S); return `${m.a.perles} perles, ${n} étape${n > 1 ? 's' : ''} sur 6`; },
  age(t) { const s = Math.max(0, (Date.now() - t) / 1000); return s < 90 ? 'il y a une minute' : s < 5400 ? `il y a ${Math.round(s / 60)} minutes` : s < 129600 ? `il y a ${Math.round(s / 3600)} h` : `il y a ${Math.round(s / 86400)} jours`; },
  enCours() { const c = G.carte || G.monde; if (c && c.S && G.etat !== 'titre') { try { if (G.carte && !G.carte.survol) G.carte.sauve(); } catch (e) { } const a = instantane(); a.ep = 3; a.pv = G.J.mort ? 0 : G.J.pv; const m = { S: c.S, a }; if (this.valide(m)) return m; } return sauvegarde(); },
  // la partie remplacée reste récupérable
  remplace(m) { this.autre = false; if (G.etat !== 'titre') titre(); const t = this.brut('monde'), av = t && this.lis(t); if (av) this.pose('mondeV', JSON.stringify({ t: Date.now(), m: av })); const ok = this.pose('monde', JSON.stringify(m)); this.tb = 0; this.et = null; this.repris = 0; titre(); this.message(ok ? 'Partie retrouvée. Choisis Reprendre pour continuer.' : 'Ton navigateur bloque la sauvegarde : la partie n’a pas pu être remise en place.'); bruit(ok ? 'victoire' : 'refus'); },
  message(t) { const e = $('#etatP'); e.textContent = t; e.hidden = !t; }
};
{
  const lit0 = LOC.lit; LOC.lit = (k, d) => k === 'monde' ? Partie.lit(d) : lit0(k, d); LOC.ecrit = (k, v) => k === 'monde' && v ? Partie.ecrit(v) : Partie.pose(k, JSON.stringify(v));
  const e0 = Confort.enregistre; Confort.enregistre = function () { if (!Partie.refus && !Partie.autre) e0.call(this); };
  const t0 = titre; titre = function () { t0(); Partie.autre = false; Partie.message(!Partie.pose('essai', '1') ? 'Ton navigateur bloque la sauvegarde : ta partie sera perdue à la fermeture. Garde ton code dans Réglages, Confort, Ma partie.' : Partie.repris ? `Ta partie était abîmée : voici la copie de secours, faite ${Partie.age(Partie.repris)}.` : Partie.perdu ? 'Ta partie enregistrée est illisible. Si tu as gardé son code, retrouve-la dans Réglages, Confort, Ma partie.' : ''); };
  // commencer une nouvelle partie garde l'ancienne sous la main ; une partie qui refuse de s'ouvrir passe la main à sa copie
  const n0 = Vadrouille.prototype.entre; Vadrouille.prototype.entre = function (reprise, mem) {
    if (!mem) Partie.autre = false; // on vient de relire la partie : c'est cet onglet qui joue
    if (!reprise && !mem) { const t = Partie.brut('monde'), av = t && Partie.lis(t); if (av && (av.S.etape > 0 || av.a.perles > 0)) Partie.pose('mondeV', JSON.stringify({ t: Date.now(), m: av })); Partie.tb = Date.now(); Partie.et = 0; Partie.repris = 0; Partie.perdu = false; }
    try { return n0.call(this, reprise, mem); } catch (e) { const c = reprise && !mem && Partie.copie('mondeB'); Panne.note(e); if (!c) throw e; Partie.pose('mondeX', Partie.brut('monde') || ''); Partie.pose('monde', JSON.stringify(c.m)); const r = n0.call(this, true); G.annonce('Copie de secours', 'Ta partie ne s’ouvrait plus : te voilà un peu plus tôt', 5); return r; }
  };
  // le jeu ouvert deux fois : l'onglet laissé de côté n'écrase pas ce que l'autre a gagné
  addEventListener('storage', e => { if (e.key === 'cuve-monde' && e.newValue) { Partie.autre = true; if (!document.hidden && document.hasFocus()) Partie.retour(); } });
  Partie.retour = () => { if (!Partie.autre || Panne.on) return; if (G.etat === 'titre') { titre(); return; } Panne.ecran('Ta partie a continué dans un autre onglet. Reprends-la ici pour ne rien perdre.', true); };
  addEventListener('focus', Partie.retour); document.addEventListener('visibilitychange', () => { if (!document.hidden) Partie.retour(); });
}

// ---------- écran « Ma partie » ----------
const MaPartie = {
  ouvre() { ecranMontre('partie'); bruit('clic'); $('#partie').scrollTop = 0; $('#paColle').value = ''; this.dit(''); this.maj(); },
  ferme() { ecranMontre('options'); bruit('clic'); setTimeout(() => $('#oPar').focus({ preventScroll: true }), 60); },
  dit(t, mal) { const e = $('#paMsg'); e.textContent = t; e.classList.toggle('mal', !!mal); if (t) bruit(mal ? 'refus' : 'achat'); },
  maj() {
    const m = Partie.enCours(), L = $('#paCopies'); this.m = m; $('#paEtat').textContent = m ? `En ce moment : ${Partie.resume(m)}.` : 'Aucune partie en cours.'; $('#paGarde').hidden = !m; $('#paCode').value = m ? Partie.code(m) : ''; L.innerHTML = '';
    for (const [k, n] of [['mondeB', 'Copie de secours'], ['mondeV', 'Partie d’avant']]) { const c = Partie.copie(k); if (!c) continue; const d = document.createElement('div'), s = document.createElement('span'), b = document.createElement('button'); d.className = 'ligne'; s.textContent = `${n}, ${Partie.age(c.t)} : ${Partie.resume(c.m)}`; b.type = 'button'; b.className = 'choix'; b.textContent = 'Revenir'; b.setAttribute('aria-label', `Revenir à : ${s.textContent}`); b.onclick = () => this.sur(b, c.m); d.append(s, b); L.append(d); } $('#paTC').hidden = !L.children.length;
  },
  sur(b, m) { if (b.dataset.sur || !this.m) { Partie.remplace(m); return; } b.dataset.sur = 1; const t = b.textContent; b.textContent = 'Confirmer'; this.dit('Ta partie en cours sera mise de côté. Appuie encore pour confirmer.'); setTimeout(() => { delete b.dataset.sur; b.textContent = t; }, 6000); },
  async copie() { const e = $('#paCode'); let ok = false; try { await navigator.clipboard.writeText(e.value); ok = true; } catch (x) { e.focus(); e.select(); try { ok = document.execCommand('copy'); } catch (y) { } } this.dit(ok ? 'Code copié. Colle-le dans une note ou un message à toi-même.' : 'La copie est bloquée ici : sélectionne le code et copie-le à la main.', !ok); },
  fichier() { const a = document.createElement('a'), d = new Date(), u = URL.createObjectURL(new Blob([$('#paCode').value], { type: 'text/plain' })); a.href = u; a.download = `oxo-partie-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.txt`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); this.dit('Fichier demandé. S’il n’arrive pas, sers-toi du code.'); },
  reprend(b) { const t = $('#paColle').value; if (!t.trim()) { this.dit('Colle d’abord ton code dans la case.', true); $('#paColle').focus(); return; } const m = Partie.decode(t); if (!m) { this.dit('Ce code est incomplet ou abîmé. Copie-le en entier, de OXO1 jusqu’à la fin.', true); return; } this.sur(b, m); }
};
$('#oPar').onclick = () => MaPartie.ouvre(); $('#paFin').onclick = () => MaPartie.ferme(); $('#paCopie').onclick = () => MaPartie.copie(); $('#paFichier').onclick = () => MaPartie.fichier(); $('#paReprend').onclick = e => MaPartie.reprend(e.currentTarget); $('#paChoix').onclick = () => $('#paLit').click(); $('#paCode').onfocus = e => e.target.select();
$('#paLit').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 300000) { MaPartie.dit('Ce fichier n’est pas une partie d’Oxo.', true); return; } $('#paColle').value = (await f.text()).slice(0, 300000); MaPartie.reprend($('#paReprend')); };
addEventListener('keydown', e => { if ($('#partie').hidden) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); MaPartie.ferme(); } else if (e.target.tagName === 'TEXTAREA') e.stopImmediatePropagation(); }, true);

// ---------- une erreur en pleine partie ----------
const Panne = {
  on: false, n: 0, t0: 0, R: [], nan: 0, bon: null, L: [], der: '',
  note(e) { const m = String((e && e.stack) || e).slice(0, 600); if (m === this.der) return; this.der = m; console.error(e); this.L.push(`${new Date().toISOString().slice(0, 19)} ${G.etat} ${G.carte ? 'monde' : 'arène'} ${m}`); if (this.L.length > 8) this.L.shift(); Partie.pose('pannes', JSON.stringify(this.L)); },
  // trois images ratées en quatre secondes : on remet la scène en ordre ; si ça recommence, on le dit
  frappe(e) { this.note(e); const t = performance.now(); if (t - this.t0 > 4000) { this.t0 = t; this.n = 0; } this.n++; try { image(1 / 60); comp.render(); } catch (x) { } if (this.n >= 3) this.repare(); },
  repare() {
    const t = performance.now(); this.n = 0; this.R = this.R.filter(x => t - x < 30000); this.R.push(t); if (this.R.length > 2) { this.ecran('Le jeu s’est coincé. Ta partie est enregistrée : reprends là où tu en étais.'); return; }
    try { this.cam(); if (G.etat === 'titre') titre(); else if (G.carte) { G.carte.entre(true); } else if (G.sauve) { restaure(G.sauve); lanceEpreuve(G.epreuve); } else titre(); G.gel = G.ralenti = 0; G.annonce('Petit hoquet', 'Le jeu s’est remis d’aplomb tout seul', 3); } catch (e) { this.note(e); this.ecran('Le jeu s’est coincé. Ta partie est enregistrée : reprends là où tu en étais.'); }
  },
  cam() { const J = G.J; J.cp3 = new V3(J.x || 0, (J.y || 0) + 2.5, (J.z || 0) + 5); J.cl = new V3(J.x || 0, (J.y || 0) + 1.2, J.z || 0); J.dist = 5.6; J.ep = .95; J.exx = .72; J.leve = J.cheD = 0; J.ly = undefined; if (!nombre(J.fov)) J.fov = 64; if (!nombre(J.cy)) J.cy = PI; if (!nombre(J.cp)) J.cp = -.1; if (!nombre(cam.fov)) { cam.fov = 64; cam.updateProjectionMatrix(); } cam.quaternion.set(0, 0, 0, 1); cam.position.copy(J.cp3); },
  // une valeur impossible rendrait l'écran noir sans erreur : on revient au dernier instant sain
  sain() {
    const J = G.J, t = performance.now(), B = this.bon && this.bon.c === G.carte ? this.bon : null, ou = J.x + J.y + J.z + J.vx + J.vy + J.vz + J.cy + J.cp + J.yaw, ca = cam.position.x + cam.position.y + cam.position.z + cam.quaternion.w + cam.fov;
    if (nombre(ou) && nombre(ca) && nombre(G.perles) && nombre(J.pv)) { if (!B || B.c !== G.carte || t - B.t > 500) this.bon = { c: G.carte, t, x: J.x, y: J.y, z: J.z, cy: J.cy, cp: J.cp, yaw: J.yaw, pv: J.pv, perles: G.perles }; return; }
    this.note(new Error(`Valeur impossible : place ${ou}, caméra ${ca}, perles ${G.perles}, vie ${J.pv}`)); if (!nombre(G.perles)) { G.perles = B ? B.perles : 0; HUD.perles(); } if (!nombre(J.pv)) J.pv = B ? B.pv : J.pvMax; if (!nombre(ou)) { if (G.carte) G.carte.J0(); J.vx = J.vy = J.vz = 0; for (const k of ['x', 'y', 'z', 'cy', 'cp', 'yaw']) J[k] = B ? B[k] : 0; J.inv = Math.max(J.inv || 0, 1); } this.cam(); if (t - this.nan < 3000) { this.nan = 0; this.repare(); } else this.nan = t;
  },
  ecran(t, doux) { if (this.on) return; this.on = true; try { Son.tais(); Son.etouffe(1); } catch (e) { } document.exitPointerLock && document.exitPointerLock(); const B = [['Reprendre', recharge]]; if (!doux) B.push(['Copier le détail', async b => { const s = this.L.join('\n\n'); try { await navigator.clipboard.writeText(s); b.textContent = 'Détail copié'; } catch (e) { b.textContent = 'Copie bloquée'; } }]); ecranPanne(t, B); },
  // la manette marche aussi sur cet écran
  manette() { let p = null; try { p = PADS()[0]; } catch (e) { } const a = !!(p && p.buttons[0] && p.buttons[0].pressed), lr = p ? [14, 15, 12, 13].some(i => p.buttons[i] && p.buttons[i].pressed) : false, L = $$('#charge .rang button'); if (!L.length) return; const i = L.indexOf(document.activeElement); if (lr && !this.lr) L[(i + 1) % L.length].focus(); if (a && !this.a) (L[i] || L[0]).click(); this.a = a; this.lr = lr; }
};
{
  const b0 = boucle; boucle = function (t) { if (Panne.on) { requestAnimationFrame(boucle); Panne.manette(); return; } try { b0(t); if (!G.manuel) Panne.sain(); } catch (e) { Panne.frappe(e); } };
  addEventListener('error', e => { if (e.error) Panne.note(e.error); }); addEventListener('unhandledrejection', e => { if (e.reason instanceof Error) Panne.note(e.reason); });
}
