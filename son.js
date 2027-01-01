/* Oxo — moteur sonore (WebAudio, script classique). Données : sons.js (window.SONS, window.SONS_INFO).
   Son.init() sur un clic, puis Son.joue / boucle / musique / battement / etouffe / bascule / volume. Rien ici ne lève d'erreur si l'audio manque. */
(function () {
  'use strict';
  var RACINE2 = Math.SQRT2, MAX_VOIX = 28;
  // --- réglages par nom : v = variation de hauteur (±), m = écart minimal entre deux départs (s), d = [creux de la musique, tenue en s], p = priorité (cède en dernier), sec = échappe à l'étouffement
  var DEFAUT = { v: .035, m: .045 };
  var REGL = {
    tir_perco: { v: .035, m: .035 }, tir_feu: { v: .035, m: .035 }, elimine: { v: .01, m: .05 }, zone: { v: 0, m: .3, sec: 1 }, touche: { v: .05, m: .04 }, pas: { v: .08, m: .06 }, perle: { v: .006, m: .035 }, croque: { v: .07, m: .05 }, mort_petit: { v: .08, m: .045 }, glaire: { v: .07, m: .06 }, coup_porte: { v: .05, m: .05 },
    bulle_eclate: { v: .08, m: .04 }, disque_ricoche: { v: .05, m: .05 }, critique: { v: .012, m: .06 }, arc_choc: { v: .06, m: .05 }, eclot: { v: .07, m: .06 },
    explosion: { v: .06, m: .05, d: [.72, .08] }, explosion_grosse: { v: .05, m: .09, d: [.45, .2], p: 1 }, choc_sol: { v: .05, m: .09, d: [.62, .1] }, mort_gros: { v: .04, m: .1, d: [.65, .3] }, decharge: { m: .08, d: [.7, .1] },
    surchauffe: { m: .3, p: 1 }, purge_parfaite: { v: .004, p: 1, d: [.75, .15] }, blesse: { m: .12, p: 1 }, soigne: { v: .004 }, niveau_arme: { v: 0, m: .3, p: 1, d: [.5, .9] }, caisse: { v: .01 },
    porte: { m: .3 }, foule_oh: { v: .04, m: .5 }, foule_hourra: { v: .04, m: .6 }, defi: { v: 0, m: .3, p: 1 }, defi_reussi: { v: 0, m: .3, p: 1, d: [.6, .7] }, vague_debut: { v: 0, m: .5, p: 1, d: [.55, .9] }, vague_fin: { v: 0, m: .5, p: 1, d: [.6, .7] },
    clic: { v: .02, m: .03, p: 1, sec: 1 }, achat: { v: 0, m: .08, p: 1, sec: 1 }, refus: { v: .01, m: .1, p: 1, sec: 1 }, sirene: { v: 0, m: 1, p: 1, d: [.7, 1.8] },
    boss_surgit: { v: 0, m: 1, p: 1, d: [.4, 2.6] }, boss_rugit: { v: .03, m: .5, p: 1, d: [.5, 1.3] }, boss_frappe: { v: .04, m: .12, p: 1, d: [.5, .2] }, boss_sonne: { v: 0, m: .5, p: 1, d: [.55, .8] }, boss_mort: { v: 0, m: 2, p: 1, d: [.25, 4.8] },
    tonnerre: { v: .05, m: .3, p: 1, d: [.7, .5] }, grappin_tire: { v: .03 }, grappin_colle: { v: .04 }, grappin_tracte: { v: .03, m: .2 }, grappin_lache: { v: .03 }, plonge: { v: 0, m: 1 },
    victoire: { v: 0, m: 3, p: 1, d: [.04, 4.9], sec: 1 }, defaite: { v: 0, m: 3, p: 1, d: [.04, 5], sec: 1 }
  };
  // --- musique : pistes synchrones ; [plancher, ouverture : début, fin] selon l'intensité
  var MORCEAUX = {
    arene: { bpm: 128, pistes: { basse: [.6, 0, .2], rythme: [.5, 0, .35], harmonie: [0, .2, .5], melodie: [0, .45, .8] } },
    boss: { bpm: 128, pistes: { grave: [.75, 0, .2], rythme: [.6, 0, .3], aigu: [0, .25, .6] } },
    salon: { bpm: 96, pistes: { fond: [1, 0, 1], melodie: [1, 0, 1] } }
  };
  var ETATS = { arene: ['arene'], boss: ['boss'], menu: ['salon', { fond: 1, melodie: 1 }], boutique: ['salon', { fond: 1, melodie: .5 }], fin: ['salon', { fond: .6, melodie: 0 }] };

  var ctx = null, N = {}, buf = {}, tete = {}, variantes = {}, dernier = {}, derniereVar = {}, voix = [], boucles = {}, promesse = null, pret = false;
  var volVoix = 1, vMus = 1, vEff = 1, muet = false, vol = 1, etouf = 0, mus = null, avant = null, voulu = null, intens = 1;
  try { muet = localStorage.getItem('cuve.muet') === '1'; } catch (e) { }

  function nb(x, d) { x = +x; return isFinite(x) ? x : d; }
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function info(n) { return (window.SONS_INFO && window.SONS_INFO[n]) || { g: .5 }; }
  function gain(v, vers) { var g = ctx.createGain(); g.gain.value = v; if (vers) g.connect(vers); return g; }
  function cible(p, v, t, tau) { try { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); } catch (e) { p.value = v; } }

  function construit() {
    // musique → creux latéral ┐
    // effets ─────────────────┴→ passe-bas global → limiteur → arrondi final → volume/muet → sortie ; les sons d'interface entrent après le passe-bas
    N.sortie = gain(muet ? 0 : vol, ctx.destination);
    var arrondi = ctx.createWaveShaper(), n = 4097, c = new Float32Array(n), i, x, a;
    for (i = 0; i < n; i++) { x = (i / (n - 1) * 2 - 1) * 4; a = Math.abs(x); c[i] = (x < 0 ? -1 : 1) * (a < .74 ? a : .74 + .19 * Math.tanh((a - .74) / .19)); }
    arrondi.curve = c; try { arrondi.oversample = '2x'; } catch (e) { } arrondi.connect(N.sortie);
    var quart = gain(.25, arrondi);
    var lim = ctx.createDynamicsCompressor(), seuil = -7, ratio = 14;
    lim.threshold.value = seuil; lim.knee.value = 0; lim.ratio.value = ratio; lim.attack.value = .002; lim.release.value = .14;
    lim.connect(gain(Math.pow(10, .6 * seuil * (1 - 1 / ratio) / 20), quart)); // annule le gain de rattrapage imposé par la norme
    N.somme = gain(1, lim);
    N.filtre = ctx.createBiquadFilter(); N.filtre.type = 'lowpass'; N.filtre.Q.value = .5; N.filtre.frequency.value = freqEtouffe(); N.filtre.connect(N.somme);
    N.effets = gain(vEff, N.filtre); N.sec = gain(1, N.somme);
    N.volMus = gain(vMus, N.filtre); N.parle = gain(1, N.volMus); N.creux = gain(1, N.parle);
  }
  function freqEtouffe() { var hi = Math.min(20000, (ctx.sampleRate || 48000) * .49); return hi * Math.pow(420 / hi, etouf); }

  function octets(b64) { var s = atob(b64), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
  function decode(n) {
    return new Promise(function (ok) {
      var fini = function (b) { if (b) { try { range(n, b); } catch (e) { } } ok(); };
      try { var p = ctx.decodeAudioData(octets(window.SONS[n]), fini, function () { fini(null); }); if (p && p.catch) p.catch(function () { }); } catch (e) { fini(null); }
    });
  }
  // Départ exact : certains navigateurs laissent le retard de l'encodeur MP3. Les boucles portent un repère à 20 ms, on le retrouve ;
  // le contenu utile commence 250 ms après le début du fichier d'origine, précédé et suivi de sa propre suite (raccord parfait).
  function range(n, b) {
    var x = b.getChannelData(0), sr = b.sampleRate, i, m = 0, k = 0, lim;
    if (info(n).b) {
      lim = Math.min(x.length, Math.floor(.058 * sr));
      for (i = 0; i < lim; i++) if (Math.abs(x[i]) > m) { m = Math.abs(x[i]); k = i; }
      tete[n] = (m > .2 ? k / sr - .02 : 0) + .25;
    } else {
      lim = Math.min(x.length, Math.floor(.06 * sr));
      for (i = 0; i < lim && Math.abs(x[i]) < .012; i++);
      tete[n] = i < lim && i > .004 * sr ? i / sr - .001 : 0;
    }
    buf[n] = b; window.SONS[n] = null; // libère le texte
  }

  function init() {
    if (promesse) { reveille(); return promesse; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !window.SONS) return promesse = Promise.resolve(false);
    try {
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
      try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
      construit();
    } catch (e) { ctx = null; return promesse = Promise.resolve(false); }
    reveille();
    document.addEventListener('visibilitychange', function () { try { if (document.hidden) ctx.suspend(); else reveille(); } catch (e) { } });
    ['pointerdown', 'keydown', 'touchend'].forEach(function (t) { window.addEventListener(t, reveille, { passive: true, capture: true }); });
    var noms = Object.keys(window.SONS);
    noms.forEach(function (n) { if (/^mus_/.test(n)) return; var b = window.SONS_INFO && /\d$/.test(n) ? n.replace(/\d+$/, '') : n; (variantes[b] = variantes[b] || []).push(n); });
    var rang = function (n) { return /^mus_salon|^clic/.test(n) ? 0 : /^mus_arene/.test(n) ? 1 : /^mus_|^boss|^victoire|^defaite/.test(n) ? 3 : 2; };
    noms.sort(function (a, b) { return rang(a) - rang(b); });
    var suite = function () { var n = noms.shift(); if (!n) return Promise.resolve(); return decode(n).then(function () { nouveau(n); return suite(); }); };
    promesse = Promise.all([suite(), suite(), suite(), suite()]).then(function () { pret = true; return true; }, function () { return false; });
    return promesse;
  }
  function reveille() { try { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) { var p = ctx.resume(); if (p && p.catch) p.catch(function () { }); } } catch (e) { } }
  function nouveau(n) { // un son vient d'être décodé : honore les demandes en attente
    if (/^mus_/.test(n)) { if (voulu) lanceMusique(); } else if (boucles[n] && boucles[n].actif && !boucles[n].src) lanceBoucle(n);
  }

  // ------------------------------------------------------------------ effets
  function joue(nom, o) {
    if (!ctx || ctx.state !== 'running') return false;
    var L = variantes[nom]; if (!L) { if (!buf[nom]) return false; L = [nom]; }
    try {
      o = o || {}; var r = REGL[nom] || DEFAUT, t = ctx.currentTime + Math.max(0, nb(o.delai, 0)), m = r.m === undefined ? DEFAUT.m : r.m;
      if (dernier[nom] !== undefined && t - dernier[nom] < m && t >= dernier[nom]) return false;
      var k = Math.floor(Math.random() * L.length); if (L.length > 1 && k === derniereVar[nom]) k = (k + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length;
      var n = L[k], b = buf[n]; if (!b) return false; var tour = info(n).b || 0; // un son bouclé joué par joue() : une bouffée unique, en fondu
      dernier[nom] = t; derniereVar[nom] = k;
      var v = borne(nb(o.vol, 1), 0, 4); if (v < .004) return false;
      var i, pareils = 0; for (i = 0; i < voix.length; i++) if (voix[i].nom === nom && t - voix[i].t < .16) pareils++;
      v *= info(n).g / (1 + .3 * pareils); // l'empilement d'un même son ne grimpe pas sans fin
      while (voix.length >= MAX_VOIX) { for (i = 0; i < voix.length - 1 && voix[i].p; i++); coupe(voix[i], t); }
      var s = ctx.createBufferSource(), va = r.v === undefined ? DEFAUT.v : r.v; s.buffer = b; s.playbackRate.value = borne(nb(o.ton, 1) * (1 + va * (2 * Math.random() - 1)), .1, 8);
      var g = gain(v * (b.numberOfChannels === 1 ? RACINE2 : 1), null), w = { nom: nom, t: t, p: r.p ? 1 : 0, s: s, g: g };
      s.connect(g); var bus = r.sec ? N.sec : N.effets;
      if (ctx.createStereoPanner) { var pa = ctx.createStereoPanner(); pa.pan.value = borne(nb(o.pan, 0), -1, 1); g.connect(pa); pa.connect(bus); w.pa = pa; } else g.connect(bus);
      s.onended = function () { retire(w); }; s.start(t, tete[n] || 0); voix.push(w);
      if (tour) { var du = Math.min(1.1, tour / s.playbackRate.value), a = g.gain.value; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .04); g.gain.setTargetAtTime(0, t + du * .6, du * .09); s.stop(t + du); }
      if (r.d) creuse(1 - (1 - r.d[0]) * Math.min(1, v / info(n).g), r.d[1], t);
      return true;
    } catch (e) { return false; }
  }
  // ------------------------------------------------------------------ répliques parlées (window.VOIX : texte -> mp3 en base64)
  var TON = { }, dite = null, tour2 = 0, prets = {}, rang = []; // répliques décodées : on garde les 40 dernières, le reste se redécode
  function range2(t, b) { if (!prets[t]) { rang.push(t); if (rang.length > 40) delete prets[rang.shift()]; } prets[t] = b; }
  function lecture() { return dite && dite.s.buffer ? { b: dite.s.buffer, qui: dite.qui, t: (ctx.currentTime - dite.t0 - (ctx.outputLatency || ctx.baseLatency || 0)) * dite.v } : null; } // où en est la voix, pour les lèvres
  function tais() { tour2++; if (!dite) return; var w = dite; dite = null; w.s.onended = null; try { cible(w.g.gain, 0, ctx.currentTime, .02); w.s.stop(ctx.currentTime + .1); N.parle.gain.setTargetAtTime(1, ctx.currentTime, .25); } catch (e) { } }
  function egalise(b) { // toutes les voix à la même force : on égalise l'énergie des passages parlés, sans dépasser la crête
    if (b.niv) return b.niv; var x = b.getChannelData(0), E = [], m = 0, c = 0, n = 0, pic = 0; for (var i = 0; i + 1024 < x.length; i += 1024) { var e = 0; for (var k = 0; k < 1024; k += 4) { var v = x[i + k]; e += v * v; if (v > pic) pic = v; else if (-v > pic) pic = -v; } E.push(e / 256); if (e / 256 > m) m = e / 256; }
    for (i = 0; i < E.length; i++) if (E[i] > m * .01) { c += E[i]; n++; } return b.niv = Math.min(3, Math.max(.6, .1 / Math.sqrt(c / (n || 1) + 1e-9)), .95 / (pic || 1));
  }
  function parole(texte, qui, fin, fond) { // renvoie faux si la réplique n'existe pas ou si le son est indisponible
    tais(); var v = prets[texte] || window.VOIX && window.VOIX[texte]; if (!v || !ctx || ctx.state !== 'running') return false; var moi = tour2;
    var pars = function (b) { if (!b || moi !== tour2) return; try { range2(texte, b); var s = ctx.createBufferSource(), g = gain(1.25 * volVoix * egalise(b), N.sec); s.buffer = b; s.playbackRate.value = TON[qui] || 1; s.connect(g); dite = { s: s, g: g, qui: qui, v: TON[qui] || 1, t0: ctx.currentTime }; N.parle.gain.setTargetAtTime(fond || .38, ctx.currentTime, .12); s.onended = function () { if (moi === tour2) { tais(); fin && fin(); } }; s.start(); } catch (e) { } };
    if (typeof v !== 'string') pars(v); else try { var p = ctx.decodeAudioData(octets(v), pars, function () { if (moi === tour2) { tais(); fin && fin(); } }); if (p && p.catch) p.catch(function () { }); } catch (e) { return false; } return true;
  }
  function retire(w) { var i = voix.indexOf(w); if (i >= 0) voix.splice(i, 1); try { w.g.disconnect(); if (w.pa) w.pa.disconnect(); } catch (e) { } }
  function coupe(w, t) { var i = voix.indexOf(w); if (i >= 0) voix.splice(i, 1); try { cible(w.g.gain, 0, t, .006); w.s.stop(t + .04); } catch (e) { } }
  var finCreux = 0, prof = 1;
  function creuse(c, tenue, t) { // compression latérale : la musique plonge puis remonte en douceur ; un creux plus profond en cours garde la main
    if (t < finCreux && c > prof) return; prof = c; finCreux = t + tenue; var p = N.creux.gain;
    try { p.cancelScheduledValues(t); p.setTargetAtTime(c, t, .012); p.setTargetAtTime(1, t + tenue + .03, .16 + .1 * Math.min(2, tenue)); } catch (e) { }
  }

  function boucle(nom, actif, o) {
    o = o || {}; var B = boucles[nom];
    if (!B) { if (!actif) return; B = boucles[nom] = { actif: false, src: null, g: null, v: 1, r: 1, pa: 0 }; }
    B.v = borne(nb(o.vol, actif && !B.actif ? 1 : B.v), 0, 4); B.r = borne(nb(o.ton, actif && !B.actif ? 1 : B.r), .1, 8); B.pa = borne(nb(o.pan, actif && !B.actif ? 0 : B.pa), -1, 1); B.actif = !!actif; B.gel = false;
    if (!ctx) return;
    try {
      var t = ctx.currentTime;
      if (actif && !B.src) lanceBoucle(nom);
      else if (actif) { // appelable à chaque image : on ne programme que les vrais changements
        if (Math.abs(B.v - B.va) > .01 || (B.v === 0) !== (B.va === 0)) { B.va = B.v; cible(B.g.gain, B.v * B.k, t, .04); }
        if (Math.abs(B.r - B.ra) > .004) { B.ra = B.r; cible(B.src.playbackRate, B.r, t, .05); }
        if (B.p && Math.abs(B.pa - B.paa) > .03) { B.paa = B.pa; cible(B.p.pan, B.pa, t, .05); }
      } else if (B.src) { cible(B.g.gain, 0, t, .045); B.src.stop(t + .35); B.src = null; }
    } catch (e) { }
  }
  // pause : les boucles se taisent, puis repartent à la reprise (sauf celles qu'on a coupées entre-temps)
  function gele(oui, L) {
    for (var i = 0; i < L.length; i++) { var n = L[i], B = boucles[n]; if (!B) continue; if (oui) { if (B.actif) { boucle(n, false); B.gel = true; } } else if (B.gel) boucle(n, true, { vol: B.v, ton: B.r, pan: B.pa }); }
  }
  function lanceBoucle(nom) {
    var B = boucles[nom], b = buf[nom], L = info(nom).b; if (!b || !L || !ctx) return;
    var s = ctx.createBufferSource(), g = gain(0, null), t = ctx.currentTime; s.buffer = b; s.loop = true; s.loopStart = tete[nom]; s.loopEnd = tete[nom] + L; s.playbackRate.value = B.r;
    B.k = info(nom).g * (b.numberOfChannels === 1 ? RACINE2 : 1); B.va = B.v; B.ra = B.r; B.paa = B.pa; s.connect(g); B.p = null;
    if (ctx.createStereoPanner) { B.p = ctx.createStereoPanner(); B.p.pan.value = B.pa; g.connect(B.p); B.p.connect(N.effets); } else g.connect(N.effets);
    var pa = B.p; s.onended = function () { try { g.disconnect(); if (pa) pa.disconnect(); } catch (e) { } };
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(B.v * B.k, t, .035); s.start(t, tete[nom] + Math.random() * L * .98); B.src = s; B.g = g;
  }

  // ------------------------------------------------------------------ musique
  function musique(etat, x) {
    if (x !== undefined) intens = borne(nb(x, intens), 0, 1);
    voulu = ETATS[etat] ? etat : null;
    if (ctx) try { lanceMusique(); } catch (e) { }
  }
  function niveau(M, E, p) {
    var c = MORCEAUX[M].pistes[p]; if (E[1]) return E[1][p];
    var u = borne((intens - c[1]) / (c[2] - c[1]), 0, 1); u = u * u * (3 - 2 * u); return c[0] + (1 - c[0]) * u;
  }
  function arrete(m, t, f) { try { m.fin = t + f; m.out.gain.cancelScheduledValues(t); m.out.gain.setValueAtTime(1, t); m.out.gain.linearRampToValueAtTime(0, t + f); m.src.forEach(function (s) { s.stop(t + f + .05); }); } catch (e) { } }
  function lanceMusique() {
    var t = ctx.currentTime, E = voulu && ETATS[voulu], M = E && E[0], p;
    if (!E) { if (mus) { if (mus.t0 > t) mus.src.forEach(function (s) { try { s.stop(); } catch (e) { } }); else { arrete(mus, t, .6); avant = mus; } mus = null; } return; }
    if (mus && mus.nom === M) { // même morceau : seules les pistes bougent
      for (p in mus.g) { var v = niveau(M, E, p); if (Math.abs(v - mus.v[p]) > .004) { mus.v[p] = v; cible(mus.g[p].gain, v * info('mus_' + M + '_' + p).g, t, .28); } } return;
    }
    for (p in MORCEAUX[M].pistes) if (!buf['mus_' + M + '_' + p]) return; // pas encore décodé : relancé par nouveau()
    var q = t + .06, f = .45, joue_ = mus;
    if (mus && mus.t0 > t + .01) { mus.src.forEach(function (s) { try { s.stop(); } catch (e) { } }); mus.out.disconnect(); q = Math.max(q, mus.t0); joue_ = null; } // une transition attendait déjà la mesure : on prend sa place
    else if (mus && MORCEAUX[mus.nom].bpm === MORCEAUX[M].bpm) { var me = 240 / MORCEAUX[M].bpm; q = mus.t0 + Math.ceil((t + .06 - mus.t0) / me) * me; f = .12; } // même tempo : sur la barre de mesure
    if (joue_) { arrete(joue_, q, f); avant = joue_; }
    var m = { nom: M, t0: q, out: gain(1, N.creux), g: {}, v: {}, src: [] };
    if (!joue_ || f > .2) { m.out.gain.setValueAtTime(0, q); m.out.gain.linearRampToValueAtTime(1, q + .05); }
    for (p in MORCEAUX[M].pistes) {
      var n = 'mus_' + M + '_' + p, s = ctx.createBufferSource(); s.buffer = buf[n]; s.loop = true; s.loopStart = tete[n]; s.loopEnd = tete[n] + info(n).b;
      m.v[p] = niveau(M, E, p); m.g[p] = gain(m.v[p] * info(n).g, m.out); s.connect(m.g[p]); s.start(q, tete[n]); m.src.push(s);
    }
    var o = m.out; m.src[0].onended = function () { try { o.disconnect(); } catch (e) { } };
    mus = m;
  }
  function battement() {
    var z = { phase: 0, bpm: 0, temps: 0, mesure: 0 }; if (!ctx || !(mus || avant)) return z;
    var t = ctx.currentTime - (nb(ctx.outputLatency, 0) || nb(ctx.baseLatency, 0)), m = mus && t >= mus.t0 ? mus : avant && avant.t0 <= t && t < avant.fin ? avant : null; if (!m) return z;
    var b = (t - m.t0) * MORCEAUX[m.nom].bpm / 60, k = Math.floor(b); return { phase: b - k, bpm: MORCEAUX[m.nom].bpm, temps: k, mesure: Math.floor(k / 4) };
  }

  // ------------------------------------------------------------------ réglages
  function etouffe(x) { x = borne(nb(x, 0), 0, 1); if (Math.abs(x - etouf) < .004 && x !== 0 && x !== 1 || x === etouf) return; etouf = x; if (ctx) cible(N.filtre.frequency, freqEtouffe(), ctx.currentTime, .09); }
  function sortie() { if (ctx) cible(N.sortie.gain, muet ? 0 : vol, ctx.currentTime, .025); }
  function bascule() { muet = !muet; try { localStorage.setItem('cuve.muet', muet ? '1' : '0'); } catch (e) { } sortie(); return muet; }
  function volume(v) { if (v !== undefined) { vol = borne(nb(v, vol), 0, 1); sortie(); } return vol; }

  window.Son = {
    parole: parole, tais: tais, get lecture() { return lecture(); }, get parle() { return !!dite; },
    init: init, joue: joue, boucle: boucle, gele: gele, musique: musique, battement: battement, etouffe: etouffe, bascule: bascule, volume: volume,
    volumeVoix: function (v) { volVoix = borne(nb(v, 1), 0, 1.5); if (dite && ctx) cible(dite.g.gain, 1.25 * volVoix, ctx.currentTime, .05); },
    volumeMusique: function (v) { vMus = borne(nb(v, 1), 0, 1.5); if (ctx) cible(N.volMus.gain, vMus, ctx.currentTime, .05); }, volumeEffets: function (v) { vEff = borne(nb(v, 1), 0, 1.5); if (ctx) cible(N.effets.gain, vEff, ctx.currentTime, .05); },
    get muet() { return muet; }, get pret() { return pret; }, get contexte() { return ctx; }, get voix() { return voix.length; }
  };
})();
