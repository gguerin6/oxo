// La roue des armes : maintenir L1 ou R1 (ou la touche A), viser au stick (ou à la souris), relâcher. Un appui bref passe à l'arme voisine.
const Roue = {
  on: false, k: null, x: 0, y: 0, t: 0, sens: 1, par: '',
  monte() {
    const e = $('#roue'), R1 = 128, R2 = 292, p = (r, a) => [r * Math.sin(a), -r * Math.cos(a)].map(v => v.toFixed(1)).join(' '); let h = '<svg viewBox="-300 -300 600 600" aria-hidden="true">';
    ORDRE.forEach((k, i) => { const a = i / 6 * TAU, g = .035, o = a - PI / 6 + g, f = a + PI / 6 - g, q = g * 1.9, c = [206 * Math.sin(a), -206 * Math.cos(a)]; h += `<g data-k="${k}"><path d="M${p(R2, o)}A${R2} ${R2} 0 0 1 ${p(R2, f)}L${p(R1, f - q)}A${R1} ${R1} 0 0 0 ${p(R1, o + q)}Z"/><image href="${G.vignettes[k]}" x="${c[0] - 60}" y="${c[1] - 74}" width="120" height="120"/><text x="${c[0]}" y="${c[1] + 66}"></text></g>`; });
    e.innerHTML = h + '</svg><div><strong></strong><span></span></div>'; this.g = [...e.querySelectorAll('g')];
  },
  mun(a) { return a.k === 'percolateur' ? 'Illimité' : a.k === 'aspirateur' ? `${a.stock} / ${a.cap || 8}` : a.k === 'boomerdisque' ? `${Math.max(0, a.dispo === undefined ? 1 + a.niveau : a.dispo)} / ${1 + a.niveau}` : `${a.mun} / ${a.munMax}`; },
  permis() { const c = G.carte; return G.etat === 'jeu' && !G.J.mort && !(c && (c.dial || c.survol)); },
  ouvre(sens, par) { if (this.on || !this.permis()) return; if (!this.g) this.monte(); this.on = true; this.sens = sens; this.par = par; this.x = this.y = 0; this.t = performance.now(); this.k = null; tire(false); this.montre(G.armes.sel, true); $('#roue').classList.add('la'); document.body.classList.add('roue'); bruit('clic', null, 0, .5, .8); },
  montre(k, muet) { if (this.k === k) return; this.k = k; const a = G.armes.A[k], e = $('#roue'); for (const g of this.g) { const q = G.armes.A[g.dataset.k], t = g.querySelector('text'); g.setAttribute('class', (g.dataset.k === k ? 'vu' : '') + (q.eu ? '' : ' non') + (q.eu && q.munMax && !q.mun ? ' vide' : '')); t.textContent = q.eu ? this.mun(q) : ''; } e.querySelector('strong').textContent = ARMES[k].noms[a.eu ? a.niveau : 0]; e.querySelector('span').textContent = a.eu ? `Niveau ${a.niveau + 1}` : 'À acheter chez Pincette, à l’est du port'; if (!muet) { bruit('clic', null, 0, .6, a.eu ? 1.5 : .7); G.vibre(.1, .4, 40); } },
  vise(x, y, seuil) { if (Math.hypot(x, y) < seuil) return; this.bouge = true; const i = Math.round(Math.atan2(x, -y) / TAU * 6 + 6) % 6; this.montre(ORDRE[i]); },
  souris(dx, dy) { this.x += dx; this.y += dy; const l = Math.hypot(this.x, this.y); if (l > 90) { this.x *= 90 / l; this.y *= 90 / l; } this.vise(this.x, this.y, 26); },
  range() { this.on = this.bouge = false; $('#roue').classList.remove('la'); document.body.classList.remove('roue'); },
  ferme(par) { if (!this.on || (par && par !== this.par)) return; const k = this.k, b = this.bouge, bref = performance.now() - this.t < 260; this.range(); if (!this.permis()) return; if (!b) { if (bref) G.armes.molette(this.sens); return; } if (G.armes.A[k].eu) G.armes.prend(k); else bruit('refus'); },
  annule() { if (this.on) this.range(); },
  // manette : rend vrai tant que la roue garde les sticks
  pad(l, r, lx, ly, rx, ry) { const d = l || r; if (d && !this.dp) this.ouvre(r ? 1 : -1, 'pad'); if (!d && this.dp) this.ferme('pad'); this.dp = d; if (!this.on || this.par !== 'pad') return false; if (Math.hypot(rx, ry) > .4) this.vise(rx, ry, .4); else this.vise(lx, ly, .5); return true; }
};
