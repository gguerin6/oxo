/* Merveilles, bêtes et bazar de Port-Siphon : règles et réactions. Placement : merveilles_lieux.js (écrit par placeM() de bot.js). Modèles : blender/me_1.py à me_4.py. */
const MERV = { // f : famille, r/h : collision, b : rebond, d : demi-écart (deux cercles), n : nom annoncé, a : ce que ça fait
  horloge: { r: 1.6, h: 8.5, n: 'Madame Tentaculaire', a: 'gong', s: ['perle', 1, .5], c: [3, 1.5, 2.4] }, bocal: { r: 1.5, h: 4, n: 'Le Grand Bocal', a: 'bulles', s: ['bulle_eclate', 1, .6], c: [1.6, 2.6, 3] }, guignol: { r: .95, d: .75, h: 4.2, n: 'Théâtre du Bigorneau', a: 'air', s: ['perle', .8, 1.2], c: [3, 2.2, .8] },
  goulue: { r: 1.05, h: 2.75, b: 27, n: 'Goulue', a: 'croc', s: ['tremplin', 1, .6], c: [1.4, 3, 1] }, ruche: { r: 1.25, h: 3.4, b: 16, n: 'La Ruche-Théière', a: 'soin', s: ['bulle_eclate', .9, .8], c: [3, 2.2, .5] }, escarserre: { r: 1.45, h: 3.2, b: 17, n: 'Pépé Coquille', a: 'fleurs', s: ['tremplin', .8, .8], c: [3, 1.8, 1.4] },
  repasseur: { r: 1.05, h: 3.6, n: 'Repassator', a: 'vapeur', s: ['disque_ricoche', .9, .6], c: [1.4, 2.6, 3] }, totem: { r: 1.0, h: 5, n: 'La Pile Infernale', a: 'mousse', s: ['disque_ricoche', .9, .4], c: [2, 2.4, 3] }, orgue: { r: 1.5, h: 2.4, b: 17, n: 'L’Orgue à bulles', a: 'air', s: ['perle', .8, .8], c: [3, 2, 1] },
  tresor: { r: 1.75, h: 2.2, b: 15, n: 'Radin le Coffre', a: 'or', s: ['caisse', .9, 1], c: [4, 2.8, .7] }, ancre: { r: 1.0, h: 4.4, n: 'L’Ancre et Coco', a: 'plumes', s: ['disque_ricoche', .9, .5], c: [1, 2.8, 2.4] }, fanfare: { r: 1.0, d: .85, h: 3, n: 'Pince-Mélodie', a: 'air', s: ['perle', .8, 1], c: [3, 1.4, .8] },
  grenouille: { r: 1.15, h: 1.95, b: 24, n: 'Croâ-Croâ', a: 'saute', s: ['tremplin', 1, .75], c: [1.4, 3, .9] }, otarie: { r: 1.2, h: 3.3, n: 'Zézette la jongleuse', a: 'confettis', s: ['perle', .9, 1.4], c: [1.4, 2.2, 3] }, train: { r: 3.08, h: 3, n: 'Le Tchou-Tchou', a: 'air', s: ['siffle', .6, 1.3], c: [3, 2.2, 1] },
  theiere: { r: 1.75, h: 3.8, b: 17, n: 'Tatie Théière', a: 'soin', s: ['bulle_eclate', 1, .5], c: [3, 2, 1.2] }, harpe: { r: 1.2, h: 4, n: 'La Harpe-Conque', a: 'air', s: ['perle', .7, 1.5], c: [2.6, 1.8, 3] }, bain: { r: 1.45, h: 2.2, b: 19, n: 'Hippolyte au bain', a: 'mousse', s: ['bulle_eclate', 1, .45], c: [2.4, 2.2, 3] },
  facteur: { r: 1.35, h: 4.4, n: 'Postillon le facteur', a: 'courrier', s: ['caisse', .8, 1.5], c: [3, 2.6, 1.6] }, barbapapa: { r: 1.6, h: 3.4, b: 21, n: 'Barbe-à-Papa', a: 'sucre', s: ['tremplin', .9, 1.2], c: [3.2, 1.6, 2.6] }, tuyau: { r: 1.45, h: 4.2, n: 'Miss Tuyau', a: 'arrose', s: ['bulle_eclate', .9, 1.2], c: [1.4, 2.6, 3] },
  chorale: { r: .75, d: 1.05, h: 3, n: 'La Chorale des tulipes', a: 'air', s: ['perle', .8, 1.1], c: [3, 1.6, 1.8] }, crocouture: { r: .95, d: 1.1, h: 3.2, n: 'Crocouture', a: 'confettis', s: ['disque_ricoche', .7, 1.4], c: [1.2, 3, 2] }, flamant: { r: 1.2, h: 4.6, n: 'Flamant Sèche', a: 'vapeur', s: ['siffle', .5, .8], c: [3, 1.4, 2.2] },
  galion: { r: 1.55, d: .8, h: 3.4, b: 14, n: 'Le Galion en bouteille', a: 'bulles', s: ['bulle_eclate', 1, .5], c: [1.4, 2.6, 3] }, arete: { r: 1.15, d: 1.25, h: 2, b: 13, n: 'Arête-Mélodie', a: 'air', s: ['perle', .8, 1.3], c: [3, 2.4, 1.4] }, piano: { r: .9, d: .9, h: 2.8, b: 15, n: 'Quatre-Pattes le piano', a: 'air', s: ['perle', .8, .9], c: [3, 1.6, 1] },
  culbuto: { r: 1.4, h: 4.2, n: 'Boum le culbuto', a: 'confettis', s: ['disque_ricoche', 1, .7], c: [1.4, 2.4, 3] }, dormeur: { r: 1.3, d: 0, h: 1.9, b: 23, n: 'Nimbus le dormeur', a: 'plumes', s: ['tremplin', .9, .6], c: [2.4, 2.4, 3] }, lune: { r: 1.7, h: 4.6, n: 'Croissant de Lune', a: 'etoiles', s: ['perle', 1, .6], c: [3.4, 2.6, 1] } };
const BAZAR = { cordage: { r: .58, h: .6 }, malles: { r: .56, h: 1.1 }, pousses: { r: .2, h: .9 }, cailloux: { r: .52, h: .6 }, seaux: { r: .5, h: .6 }, bobines: { r: .55, h: .8 }, tonneaux: { r: .72, h: .95 }, filet: { r: .68, h: .5 }, quilles: { r: .55, h: .9 }, cubes: { r: .6, h: .95 }, bulles: { r: .55, h: .4 }, savons: { r: .52, h: .8 } };
const BETES = { port: 'bernard', jardin: 'scara', buanderie: 'chaussette', phare: 'poulpito', canards: 'caneton', mousse: 'mouton' };
for (const k in MERV) MEUBLES[k] = { ...MERV[k], b: MERV[k].b || 0, f: 'me_', loin: 82 };
for (const k in BAZAR) MEUBLES[k] = { ...BAZAR[k], b: 12, f: 'ba_', loin: 40, s: ['bulle_eclate', .6, .9], c: [2.6, 2.2, 1.6] };
const AIRS = { guignol: [0, 4, 7, 4, 9, 7, 12], orgue: [0, 3, 7, 10, 12, 10, 7, 3, 0], fanfare: [7, 7, 12, 12, 14, 14, 16, 19], train: [12, 12, 7, 12], harpe: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], chorale: [0, 4, 7, 12, 7, 9, 12, 16], arete: [0, 2, 4, 5, 7, 9, 11, 12, 16], piano: [0, 7, 4, 7, 5, 9, 7, 12, 11, 12] };
class Merveilles {
  constructor(c) { this.c = c; this.q = []; this.betes = []; }
  static nb = Object.keys(MERV).length;
  trouvees() { return somme(this.c.S.merv || {}); }
  // les bêtes rejoignent les promeneurs, chacune autour d'un point calme de son île
  peuple() {
    const c = this.c; this.betes = []; this.q = []; c.S.merv = c.S.merv || {};
    for (const k in BETES) { const P = (window.LIEUX_M && LIEUX_M.betes[k]) || [], n = 'be_' + BETES[k], md = c.T[n]; if (!md || md === VIDE) continue; for (const [x, y, z] of P.slice(0, G.tactile ? 3 : 8)) { const p = { k: n, x, y, z, hx: x, hz: z, a: alea(TAU), t: alea(3), va: false, an: new Anim(md.mod, 'repos'), e: alea(.95, 1.25), yaw: alea(TAU), ct: 0, r: .4, h: .8, deco: true, T: { masse: 1, c: .5, ray: .4 } }; p.blesse = () => { this.surprend(p); return false; }; this.betes.push(p); } }
  }
  surprend(p) { if (p.ct > 0) return; p.ct = 1.1; p.an.joue('touche', 1, true, .05); const J = G.J; p.a = Math.atan2(p.x - J.x, p.z - J.z); p.va = true; p.t = 2.5; bruit('tremplin', p.x, p.z, .5, alea(1.7, 2.3)); G.fx.gerbe(p.x, p.y + .6, p.z, 10, 4, [2.8, 2.2, 1.6], { vie: .5 }); if (!p.vu) { p.vu = 1; G.armes.lache('perle', p.x, p.y + .5, p.z, 4); } }
  cibles() { const J = G.J; for (const p of this.betes) if ((p.x - J.x) ** 2 + (p.z - J.z) ** 2 < 500) { G.cibles.push({ e: p, x: p.x, y: p.y + .45, z: p.z, r: .45, prio: -9 }); if (J.dash > 0 && Math.hypot(p.x - J.x, p.z - J.z) < 1.1 && Math.abs(p.y - J.y) < 1) this.surprend(p); } }
  avance(dt) {
    const J = G.J, c = this.c; for (let i = this.q.length - 1; i >= 0; i--) { const n = this.q[i]; if ((n.t -= dt) <= 0) { bruit('perle', n.x, n.z, .6, .62 * 2 ** (n.n / 12)); G.fx.part(n.x + alea(-.8, .8), n.y + 1.5, n.z + alea(-.8, .8), 0, 1.6, 0, 1, 3, 2.4, 3.2, 4, .16, .03); this.q.splice(i, 1); } }
    for (const p of this.betes) { p.ct -= dt; const dx = p.x - J.x, dz = p.z - J.z, d = Math.hypot(dx, dz); if (d > 75) continue; const suit = p.k === 'be_caneton', touche = p.an.c.nom === 'touche' && !p.an.fini; let v = .75;
      if (!touche) { p.t -= dt; if (suit && d < 11 && Math.abs(J.y - p.y) < 1.2) { p.va = d > 2.3; p.a = Math.atan2(-dx, -dz) + .3 * Math.sin(p.hx * 9); v = d > 5 ? 3.2 : 1.8; } else if (!suit && d < 2.6 && Math.abs(J.y - p.y) < 1.5) { p.a = Math.atan2(dx, dz); p.va = true; p.t = 1.2; v = 2.6; } else if (p.t <= 0) { p.va = !p.va; p.t = p.va ? alea(1.5, 4) : alea(1.5, 5); p.a = Math.hypot(p.x - p.hx, p.z - p.hz) > 5 ? Math.atan2(p.hx - p.x, p.hz - p.z) : p.a + alea(-1.4, 1.4); } if (p.ct > 0) v = 3; }
      if (p.va && !touche) { const q = { x: p.x + Math.sin(p.a) * v * dt, z: p.z + Math.cos(p.a) * v * dt }, h = c.solY(p.x + Math.sin(p.a) * .7, p.z + Math.cos(p.a) * .7, p.y + .1); if (Math.abs(h - p.y) > .35 || c.heurte(q, .4, p.y, [p.y + .5])) { p.a += PI * alea(.5, 1.2); p.t = Math.max(p.t, .5); } else { p.x = q.x; p.z = q.z; p.y = c.solY(p.x, p.z, p.y + .1); } }
      p.yaw = versAng(p.yaw, p.a, 7, dt); if (!touche) p.an.joue(p.va ? 'marche' : 'repos', p.va ? .8 + v * .45 : 1, false, .15); p.an.avance(dt); }
  }
  // réaction propre à chaque merveille, en plus du clip et du son communs
  joue(m) {
    const D = m.D, S = this.c.S, x = m.x, y = m.y, z = m.z, fx = G.fx, h = Math.min(m.h, 3) * .75; if (!MERV[m.k]) return;
    if (!S.merv[m.k]) { S.merv[m.k] = 1; const n = this.trouvees(), N = Merveilles.nb; this.c.sauve(); G.annonce(D.n, n < N ? `Merveille ${n} sur ${N}` : 'Toutes les merveilles, 500 perles !', 2.4); bruit('niveau_arme'); G.armes.lache('perle', x, y + h, z, 12); if (n === N) { G.perles += 500; bruit('victoire'); fx.gerbe(x, y + 2, z, 120, 11, [4, 3, 1], { vie: 1.4, s0: .13, haut: 2 }); } }
    const t = temps.value, pret = !m.pret || m.pret < t; const gerbe = (n, v, c, s) => fx.gerbe(x, y + h, z, n, v, c, { vie: 1, s0: s || .12, haut: 1.6 });
    switch (D.a) {
      case 'air': if (pret) { m.pret = t + 2.6; AIRS[m.k].forEach((n, i) => this.q.push({ t: .12 + i * .17, n, x, y: y + 1, z })); } break;
      case 'gong': if (pret) { m.pret = t + 3; [0, -5, 0].forEach((n, i) => this.q.push({ t: .1 + i * .55, n: n - 5, x, y: y + 4, z })); } break;
      case 'soin': gerbe(16, 5, [3, 2.4, .8]); if (pret && G.J.pv < G.J.pvMax) { m.pret = t + 25; G.armes.lache('soin', x + Math.sin(m.a) * 2.4, y + 1, z + Math.cos(m.a) * 2.4); } break;
      case 'or': gerbe(40, 8, [4.4, 3, .8]); if (pret) { m.pret = t + 40; G.armes.lache('perle', x, y + 1.8, z, 10); } break;
      case 'courrier': gerbe(14, 7, [3, 2.8, 2.2], .15); if (pret) { m.pret = t + 40; G.armes.lache('perle', x, y + 2.4, z, 8); } break;
      case 'sucre': gerbe(26, 6, [3.2, 1.8, 2.6], .16); if (pret && G.J.pv < G.J.pvMax) { m.pret = t + 25; G.armes.lache('soin', x + Math.sin(m.a) * 2.6, y + 1, z + Math.cos(m.a) * 2.6); } break;
      case 'arrose': for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, v = alea(3, 5); fx.part(x, y + 3.6, z, Math.sin(a) * v, alea(2, 4), Math.cos(a) * v, alea(.8, 1.3), 1.4, 2.6, 3.2, 1, alea(.08, .16), .04); } break;
      case 'etoiles': gerbe(30, 8, [4, 3.4, 1.2], .15); if (pret) { m.pret = t + 40; G.armes.lache('perle', x, y + 3, z, 10); } break;
      case 'vapeur': fx.fumee(x, y + 3.6, z, 14, 3, [.9, .9, .95], .8, 1); break;
      case 'mousse': case 'bulles': for (let i = 0; i < 26; i++) fx.part(x + alea(-1, 1), y + h + alea(0, 1), z + alea(-1, 1), alea(-2, 2), alea(1, 4), alea(-2, 2), alea(.8, 1.7), 2, 2.6, 3, 5, alea(.12, .32), .05); break;
      case 'confettis': case 'plumes': case 'fleurs': case 'croc': case 'saute': for (const c of [[3, 1, 1.4], [3, 2.4, .6], [.8, 2.4, 2.8]]) gerbe(12, 7, c, .13); break;
    }
  }
  dessine(vu, T) { for (const p of this.betes) if (vu(p, 60)) T[p.k].pose(p.x, p.y, p.z, p.yaw, p.an, { sx: p.e, sy: p.e, sz: p.e }); }
}
