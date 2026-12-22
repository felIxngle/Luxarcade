/* lux.arcade – Automatenschilder: das Cover eines Spiels ist sein Name, und der Name verhält sich wie das Spiel.
   Alles SVG aus Code, 170 × 220, Hausschrift Bricolage Grotesque. Feste Farben, feste Nummer (Platz im Katalog).
   Fertig als Muster: 10 Spiele (ART). Alle übrigen zeigen vorerst ihr Spielbild in einem ruhigen Rahmen.
   Prüfen: node tools/check-covers.mjs (Nummern, Kontrast, Dubletten, Buchstaben vollständig). */
(() => {
'use strict';
/* Flächen: gedeckte Druckfarben, Elfenbein darauf ≥ 5,3 : 1 (WCAG). Gold auf der Fläche nur als Zeichnung, nie als Text. */
const TONE = { rubin: '#9e2233', tanne: '#1f5c45', tinte: '#23458c', messing: '#7a5a0c' };
const I = '#f3ebdd', G = '#d4af37', ORDER = ['rubin', 'tanne', 'tinte', 'messing'];
const W = 170, H = 220;
const num = g => String(g.num).padStart(2, '0');
/* Buchstabe b mittig bei x, Grundlinie y; o: s Größe, r Drehung, f Farbe, w Weite 75–100 */
const L = (b, x, y, o = {}) => `<text x="${x}" y="${y}" text-anchor="middle"${o.s ? ` font-size="${o.s}"` : ''}${o.f ? ` fill="${o.f}"` : ''}${o.w ? ` style="font-stretch:${o.w}%"` : ''}${o.r ? ` transform="rotate(${o.r} ${x} ${y - (o.s || 34) * .35})"` : ''}>${b}</text>`;
const P = (d, o = {}) => `<path d="${d}" fill="${o.f || 'none'}"${o.s ? ` stroke="${o.s}" stroke-width="${o.w || 4}" stroke-linecap="round" stroke-linejoin="round"` : ''}/>`;
const R = (x, y, w, h, f, r = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${extra}/>`;

const ART = {
  /* Buchstaben stürzen einzeln herab, unten liegt schon die nächste volle Reihe */
  tetris: { tone: 'rubin', name: 'STEINSCHLAG', draw: () => P('M52 44V60M82 38V52M112 62V80M136 40V54M66 84V98', { s: G, w: 3 })
    + L('S', 52, 88, { s: 30, r: -14 }) + L('T', 82, 80, { s: 30, r: 10 }) + L('E', 112, 108, { s: 30, r: -8 }) + L('I', 136, 82, { s: 30, r: 16 }) + L('N', 66, 128, { s: 30, r: 20 })
    + [['S', 25, -7], ['C', 49, 5], ['H', 74, -4], ['L', 97, 8], ['A', 119, -6], ['G', 145, 6]].map(([b, x, r], i) => L(b, x, i % 2 ? 184 : 187, { s: 37, r, w: 78 })).join('') + P('M14 199H156', { s: G, w: 6 }) },
  /* Die Schlange besteht aus ihrem Namen, der Rest des Körpers jagt den Apfel */
  snake: { tone: 'tanne', name: 'SNAKE', draw: t => P('M34 70H136V118H34', { s: I, w: 36 })
    + [['S', 34, 82], ['N', 85, 82], ['A', 136, 82], ['K', 110, 130], ['E', 56, 130]].map(([b, x, y]) => L(b, x, y, { s: 33, f: t })).join('')
    + P('M34 146V190H108', { s: G, w: 15 }) + `<circle cx="138" cy="190" r="10" fill="${G}"/>` },
  /* Neun Kästchen, jedes Zeichen genau einmal je Zeile */
  sudoku: { tone: 'messing', name: 'SUDOKU', draw: () => P('M25 54H145V198H25ZM65 54V198M105 54V198M25 102H145M25 150H145', { s: I, w: 3 })
    + [['S', 45, 91], ['U', 85, 91], ['D', 125, 91], ['O', 45, 139], ['K', 85, 139], ['U', 125, 139]].map(([b, x, y]) => L(b, x, y, { s: 36 })).join('') + L('9', 85, 187, { s: 36, f: I }) },
  /* Elf Buchstaben, zwölf Felder: auf dem letzten liegt die Mine */
  mines: { tone: 'tinte', name: 'MINESWEEPER', draw: () => [...'MINESWEEPER'].map((b, i) => L(b, 31 + (i % 4) * 36, 88 + Math.floor(i / 4) * 48, { s: 38, w: 85 })).join('')
    + `<circle cx="139" cy="171" r="11" fill="${G}"/>` + P('M139 154V188M122 171H156M127 159L151 183M151 159L127 183', { s: G, w: 4 }) },
  /* Drei Felder leuchten, unten baust du sie nach */
  memgrid: { tone: 'messing', name: 'MUSTER', draw: t => [...'MUSTER'].map((b, i) => { const x = 22 + (i % 3) * 43, y = 50 + Math.floor(i / 3) * 43, on = [0, 2, 4].includes(i);
      return R(x, y, 39, 39, on ? I : 'none', 5, on ? '' : ` stroke="${I}" stroke-width="2.5"`) + L(b, x + 19.5, y + 30, { s: 28, f: on ? t : I }); }).join('')
    + [0, 1, 2, 3, 4, 5].map(i => R(38 + (i % 3) * 33, 148 + Math.floor(i / 3) * 29, 26, 24, i === 0 ? G : 'none', 4, i === 0 ? '' : ` stroke="${G}" stroke-width="2.5"`)).join('') },
  /* Buchstaben stehen wie Figuren auf dem Brett */
  chess: { tone: 'tanne', name: 'SCHACH', draw: t => { let s = ''; for (let i = 0; i < 12; i++) { const c = i % 3, r = Math.floor(i / 3), x = 22 + c * 42, y = 44 + r * 41, dark = (c + r) % 2, b = [, , , 'S', 'C', 'H', 'A', 'C', 'H'][i];
      if (dark) s += R(x, y, 42, 41, I); if (b) s += L(b, x + 21, y + 33, { s: 35, f: dark ? t : I }); }
    return s + P('M22 208H148', { s: G, w: 5 }); } },
  /* Jede Ziffer steht auf einer doppelt so großen Kachel */
  g2048: { tone: 'rubin', name: '2048', draw: t => R(16, 50, 24, 24, I, 4) + L('2', 28, 69, { s: 19, f: t }) + R(46, 50, 36, 36, I, 5) + L('0', 64, 79, { s: 31, f: t })
    + R(16, 92, 54, 54, I, 7) + L('4', 43, 135, { s: 46, f: t }) + R(76, 92, 80, 110, G, 9) + L('8', 116, 178, { s: 92, f: '#0b0a09' }) },
  /* Alles wartet auf das O */
  reaction: { tone: 'rubin', name: 'REAKTION', draw: () => L('REAK', 85, 84, { s: 50, w: 84 }) + L('TI', 36, 142, { s: 50, w: 84 }) + `<circle cx="93" cy="125" r="27" fill="${G}"/>` + L('N', 142, 142, { s: 50, w: 84 })
    + [0, 1, 2, 3, 4].map(i => `<circle cx="${33 + i * 26}" cy="190" r="7" fill="${i < 2 ? I : 'none'}" stroke="${I}" stroke-width="2.5"/>`).join('') },
  /* Ausgespielte Karten nur noch als Umriss, eine bleibt */
  uno: { tone: 'tinte', name: 'LETZTEKARTE', draw: t => L('LETZTE', 85, 76, { s: 38, w: 84 })
    + [[24, -9], [44, -5], [64, -1]].map(([x, r]) => `<rect x="${x}" y="102" width="62" height="92" rx="7" fill="${t}" stroke="${G}" stroke-width="2.5" transform="rotate(${r} ${x + 31} 148)"/>`).join('')
    + `<g transform="rotate(5 117 148)">${R(84, 98, 66, 98, I, 7)}<text x="0" y="0" text-anchor="middle" font-size="31" fill="${t}" transform="translate(128 147) rotate(-90)" style="font-stretch:84%">KARTE</text></g>` },
  /* Von Hand gekrakelt, der Strich läuft noch */
  kritzel: { tone: 'tinte', name: 'KRITZELPARTY', draw: () => [['K', 28, 86, -12], ['R', 51, 80, 7], ['I', 70, 86, -5], ['T', 87, 79, 11], ['Z', 107, 87, -9], ['E', 127, 80, 6], ['L', 145, 88, -14]].map(([b, x, y, r]) => L(b, x, y, { s: 34, r, w: 85 })).join('')
    + P('M18 112C40 96 46 128 66 112S92 98 104 113S132 126 150 106', { s: G, w: 5 }) + [['P', 32, 166, 8], ['A', 60, 172, -9], ['R', 87, 165, 6], ['T', 112, 172, -7], ['Y', 138, 164, 12]].map(([b, x, y, r]) => L(b, x, y, { s: 40, r })).join('')
    + P('M22 192H112', { s: G, w: 5 }) + P('M118 198L122 186L142 180L148 190L130 198Z', { f: I }) }
};
const tone = g => TONE[ART[g.id] ? ART[g.id].tone : ORDER[(g.num + (g.num >> 2)) % 4]];
const art = g => { const a = ART[g.id]; if (!a) return ''; const t = TONE[a.tone];
  return `<svg class="cv" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><rect width="${W}" height="${H}" fill="${t}"/><g font-family="Bricolage Grotesque,system-ui,sans-serif" font-weight="800" fill="${I}"><text x="12" y="31" font-size="21">${num(g)}</text>${a.draw(t)}</g></svg>`; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* Schild ohne Link: gezeichnetes Cover oder Spielbild im Rahmen */
const face = g => art(g) || `<span class="fr" style="--t:${tone(g)}"><b>${num(g)}</b><i><img src="/previews/${encodeURIComponent(g.slug)}.jpg" alt="" loading="lazy" decoding="async" width="640" height="400" onerror="this.remove()"></i><strong lang="de">${esc(g.title)}</strong></span>`;
const tile = g => `<a class="tile" href="/spiele/${encodeURIComponent(g.slug)}.html" aria-label="${esc(g.title)}, Nummer ${g.num}. ${esc(g.desc)}">${face(g)}</a>`;
window.LuxCovers = { ART, TONE, IVORY: I, GOLD: G, num, tone, art, face, tile, has: id => !!ART[id] };
})();
