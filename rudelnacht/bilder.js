/* Rudelnacht – eigene Zeichnungen, alles SVG aus Code: Rollenbilder (300 × 400), Häuser (100 × 92), kleine Zeichen.
   Scherenschnitt in wenigen Ebenen. Licht kommt immer aus einer Quelle im Bild: Mond, Laterne, Fenster oder Flasche. */
let nr = 0;
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`;
const C = (x, y, r, f, o = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const spiegel = (s, x) => s + `<g transform="translate(${2 * x} 0) scale(-1 1)">${s}</g>`;
const tanne = (x, y, h, f) => { const w = h * .3; let d = ''; for (let i = 0; i < 4; i++) { const t = y - h + h * .19 * i, b = t + h * .36, k = w * (.38 + i * .2); d += `M${x} ${t.toFixed(1)}L${(x + k).toFixed(1)} ${b.toFixed(1)}Q${x} ${(b - h * .06).toFixed(1)} ${(x - k).toFixed(1)} ${b.toFixed(1)}Z`; } return P(d + `M${x - h * .025} ${y - h * .1}h${h * .05}v${h * .1}h${-h * .05}Z`, f); };
const sterne = (n, h, s = 7) => { let r = s, o = ''; const z = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) o += C((z() * 300).toFixed(1), (z() * h).toFixed(1), (.5 + z() * 1).toFixed(2), '#f3ebdd', `opacity="${(.25 + z() * .6).toFixed(2)}"`); return o; };

/* Wolfskopf von vorn, aus Flächen gefaltet. Mitte x = 0, Ohren bei y = -92, Nase bei y = 62 */
const wolf = (o = {}) => { const [a, b, c, d, e] = o.ton || ['#8d90a0', '#6c7082', '#4b4f61', '#343848', '#1c1f2b'], auge = o.auge || '#f2b63c';
  return spiegel(
    P('M0 -46L-24 -58L-58 -104L-66 -44L-84 -6L-62 30L-34 44L-20 66L0 76Z', c)
    + P('M-58 -104L-66 -44L-46 -40Z', d) + P('M-56 -92L-60 -50L-48 -46L-32 -60Z', e)
    + P('M0 -46L-24 -58L-46 -40L-20 -6L0 -14Z', b) + P('M-46 -40L-66 -44L-84 -6L-50 0Z', d) + P('M-46 -40L-50 0L-20 -6Z', c)
    + P('M-84 -6L-62 30L-34 44L-50 0Z', b) + P('M-50 0L-34 44L-18 26L-20 -6Z', a)
    + P('M0 -14L-20 -6L-18 26L-12 46L0 44Z', b) + P('M0 -14L-9 -8L-10 40L0 40Z', a) + P('M-18 26L-34 44L-20 66L-6 62L-12 46Z', c) + P('M0 40L-13 42L-9 55L0 60Z', '#0b0a09') + P('M0 60L-9 57L-17 66L0 76Z', e)
    + P('M-44 -10L-22 -4L-24 5L-34 4Z', '#0b0a09') + P('M-39 -7L-25 -3L-27 3L-33 2Z', auge), 0); };

const rahmen = (inhalt, defs = '') => { const id = 'rn' + (++nr); return `<svg class="rbild" viewBox="0 0 300 400" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false"><defs>${defs.replaceAll('#ID', id)}</defs>${inhalt.replaceAll('#ID', id)}</svg>`; };
const verlauf = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="#ID${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
const schein = (id, c, a = 1) => `<radialGradient id="#ID${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".35" stop-color="${c}" stop-opacity="${a * .42}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const u = id => `url(##ID${id})`;
const NACHT = verlauf('n', [[0, '#080a12'], [.6, '#18203a'], [1, '#2c3150']]);

const BILD = {
  /* Vor dem Mond steht jemand im Mantel. Der Kopf gehört nicht dazu. */
  graupelz: () => rahmen(P('M0 0H300V400H0Z', u('n')) + sterne(46, 220, 11) + C(150, 158, 190, u('g')) + C(150, 158, 104, '#e9dfc6') + C(118, 126, 15, '#d8ccb0') + C(190, 190, 22, '#d8ccb0') + C(178, 112, 8, '#d8ccb0')
    + P('M0 318Q70 292 150 306T300 300V400H0Z', '#20273f') + [[14, 330, 120], [44, 322, 86], [262, 322, 104], [290, 332, 136], [236, 316, 62]].map(t => tanne(...t, '#0e1220')).join('')
    + P('M150 214C108 216 84 236 74 270C62 312 58 356 54 400H246C242 356 238 312 226 270C216 236 192 216 150 214Z', '#10131f')
    + spiegel(P('M150 236L128 232L112 400H150Z', '#181c2c') + P('M150 222L104 228L78 256L96 254L92 274L112 262L116 286L132 266L150 292Z', '#4b4f61') + P('M150 222L112 232L98 248L116 246L118 264L132 252L150 272Z', '#6c7082'), 150)
    + `<g transform="translate(150 178) scale(.98)">${wolf()}</g>` + [292, 322, 352].map(y => C(150, y, 3.4, '#d4af37')).join(''), NACHT + schein('g', '#f1dfae', .5)),
  /* Ein Gesicht für den Tag, eins für die Nacht */
  zutraeger: () => rahmen(P('M0 0H300V400H0Z', u('b')) + P('M196 0H300V400H196Z', '#1b1410') + P('M196 0h9V400h-9Z', '#4a3524') + C(196, 190, 210, u('g'))
    + P('M46 400C44 300 62 238 104 214L196 214C238 238 252 300 250 400Z', '#17131a') + P('M150 60C104 60 88 100 90 146C92 190 116 226 150 226S208 190 210 146C212 100 196 60 150 60Z', '#221c26')
    + P('M150 84C120 84 110 112 112 144C114 178 130 204 150 204S186 178 188 144C190 112 180 84 150 84Z', '#d9b48c') + P('M150 84C120 84 110 112 112 144C114 178 130 204 150 204Z', '#8d6a50')
    + P('M112 140Q108 96 150 88Q192 96 188 140Q178 108 150 108T112 140Z', '#2e2018') + P('M122 140q9 -7 18 0q-9 5 -18 0ZM160 140q9 -7 18 0q-9 5 -18 0Z', '#1a1110') + P('M150 142L145 166L153 167Z', '#a87b5a') + P('M136 182Q150 176 166 180Q152 190 136 182Z', '#6d2f2c')
    + `<g transform="translate(170 306) rotate(-9) scale(.86)">${P('M-70 -20C-120 -30 -140 30 -130 90', 'none', 'stroke="#8a6a24" stroke-width="3"')}${wolf({ ton: ['#a3a6b4', '#7e8294', '#5a5e70', '#3e4253', '#23263340'.slice(0, 7)], auge: '#17131a' })}</g>`
    + P('M232 400C236 372 246 356 238 338C232 326 218 330 214 340C208 334 198 338 198 348C190 346 184 352 186 362L190 400Z', '#c99f79') + P('M214 340Q216 352 212 364M198 348Q202 358 200 368', 'none', 'stroke="#8d6a50" stroke-width="2.5" stroke-linecap="round"'),
    verlauf('b', [[0, '#120e12'], [1, '#2a1c1c']]) + schein('g', '#e0913a', .5)),
  /* Der Turm steht über allem, das Fernrohr zeigt nach unten ins Dorf */
  tuermerin: () => rahmen(P('M0 0H300V400H0Z', u('n')) + sterne(90, 300, 23) + P('M36 66L78 40L112 74L160 48L210 82M112 74L96 120', 'none', 'stroke="#f3ebdd" stroke-width="1" opacity=".35"') + [[36, 66], [78, 40], [112, 74], [160, 48], [210, 82], [96, 120]].map(([x, y]) => C(x, y, 2.6, '#f3ebdd')).join('')
    + P('M0 300L60 250L110 286L170 238L300 306V400H0Z', '#1a2138') + P('M170 238L196 252L178 256L160 248ZM60 250L78 262L64 264L50 258Z', '#c9cede', 'opacity=".5"')
    + P('M196 218L18 366L70 388Z', u('s')) + P('M0 372Q80 344 160 364T300 356V400H0Z', '#2b3454')
    + [[24, 370, .8], [60, 380, 1]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${P('M-16 0V-14L0 -27L16 -14V0Z', '#0e1220')}${P('M-20 -11L0 -29L20 -11L16 -9L0 -23L-16 -9Z', '#dfe2ea')}${P('M-5 -12h10v8h-10Z', '#f2c04a')}</g>`).join('')
    + P('M194 400L202 236H282L290 400Z', '#121627') + P('M194 400L202 236H222L216 400Z', '#1f2640') + P('M186 236H298V222H186Z', '#2f3858') + P('M190 222V196M204 222V196M218 222V196M266 222V196M280 222V196M294 222V196', 'none', 'stroke="#2f3858" stroke-width="4"') + P('M186 199H226M260 199H298', 'none', 'stroke="#2f3858" stroke-width="5"')
    + P('M208 128V222H280V128Z', '#0c0f1b') + P('M216 136H272V222H216Z', '#e8ae3e') + P('M216 136H272V222H216Z', u('f')) + P('M198 130L244 70L290 130Z', '#232b48') + P('M198 130L244 70L252 80L214 130Z', '#e6e8ee') + C(244, 66, 4, '#d4af37')
    + P('M230 222C228 196 232 182 244 178C258 182 262 198 260 222Z', '#1a1420') + C(243, 168, 11, '#1a1420') + P('M233 166C232 152 256 150 256 168C260 172 258 184 254 188C254 176 246 164 233 166Z', '#1a1420') + P('M246 188L236 202L226 200L228 194L236 194Z', '#1a1420') + P('M238 168L188 206L195 216L243 178Z', '#b98f2c') + P('M188 206L181 211L189 222L195 216Z', '#f0d27a')
    + P('M234 300h16v26h-16Z', '#0a0d17') + C(242, 196, 90, u('g')), NACHT + schein('g', '#f2b63c', .28) + verlauf('s', [[0, '#f2d48a', .02], [1, '#f2d48a', .42]], 0, 1) + verlauf('f', [[0, '#7a4a12', .55], [1, '#7a4a12', 0]])),
  /* Laterne vor der Brust, sonst sieht man nur den Hut */
  wache: () => rahmen(P('M0 0H300V400H0Z', u('n')) + sterne(40, 200, 5) + [[20, 300, 190], [66, 286, 130], [276, 300, 210], [232, 284, 120]].map(t => tanne(...t, '#0f1424')).join('') + P('M0 300Q90 276 160 290T300 284V400H0Z', '#28304d')
    + C(150, 258, 200, u('g'))
    + P('M236 30L240 400H230Z', '#4a3524') + P('M233 18C248 34 262 40 262 60C250 58 242 62 238 74L228 74C226 62 216 56 208 58C214 42 226 34 233 18Z', '#b9bdca') + P('M233 18C226 34 214 42 208 58C216 56 226 62 228 74H233Z', '#7c8092')
    + P('M150 118C104 122 82 160 74 214C64 276 60 340 58 400H242C240 340 236 276 226 214C218 160 196 122 150 118Z', '#141829') + P('M150 160L112 176L96 400H150Z', '#1f2540') + P('M150 160L188 176L204 400H150Z', '#1a2038') + P('M96 150Q150 196 204 150L212 176Q150 226 88 176Z', '#7f2230') + P('M96 150Q150 196 204 150L206 158Q150 204 94 158Z', '#a83040')
    + P('M116 104Q118 156 150 162Q182 156 184 104Z', '#c99a70') + P('M116 104Q118 156 150 162L146 104Z', '#8f684a') + P('M118 126Q150 150 182 126Q184 160 150 178Q116 160 118 126Z', '#5b4a3e') + P('M126 112q9 -5 17 0M157 112q9 -5 17 0', 'none', 'stroke="#1a1110" stroke-width="3.4" stroke-linecap="round"')
    + P('M64 104Q150 74 236 104Q150 122 64 104Z', '#0d101c') + P('M102 98C104 56 122 42 150 42S196 56 198 98Q150 110 102 98Z', '#1b2036') + P('M102 88Q150 102 198 88L198 98Q150 110 102 98Z', '#d4af37')
    + P('M150 206V222', 'none', 'stroke="#d4af37" stroke-width="4"') + P('M134 232Q150 208 166 232Z', '#8a6a1e') + P('M130 232H170V242H130Z', '#d4af37') + P('M134 242H166L170 292H130Z', '#ffe9ad') + P('M150 254C158 266 162 274 158 282C156 288 144 288 142 282C138 274 144 266 150 254Z', '#f0982c') + P('M134 242L130 292M166 242L170 292M150 242V252M150 288V292', 'none', 'stroke="#8a6a1e" stroke-width="3.4"') + P('M126 292H174V302H126Z', '#d4af37')
    + P('M118 214C128 200 146 198 154 204C158 210 152 216 144 216C146 224 134 230 126 226Z', '#c99a70') + P('M226 214C238 214 246 222 244 234C242 244 228 246 222 238Z', '#c99a70'),
    NACHT + schein('g', '#ffb83d', .62)),
  /* Zwei Flaschen: eine rettet, eine nicht */
  apotheke: () => rahmen(P('M0 0H300V400H0Z', '#17110e') + P('M0 0H300V120H0Z', '#1d1612') + C(100, 266, 170, u('g')) + C(208, 282, 130, u('r'))
    + P('M0 116H300V128H0Z', '#5a3f28') + P('M0 128H300V136H0Z', '#2e2016')
    + [[18, 62, 30, '#31424a'], [54, 44, 24, '#5a3040'], [86, 70, 34, '#3d3a26'], [128, 52, 22, '#28384e'], [158, 74, 36, '#46302a'], [202, 48, 26, '#2f4438'], [236, 66, 30, '#4d3f22'], [274, 50, 22, '#3a2f48']].map(([x, h, w, f]) => P(`M${x + w * .32} ${116 - h}h${w * .36}v${h * .22}q${w * .32} ${h * .06} ${w * .32} ${h * .24}V116H${x}V${116 - h * .54}q0 ${-h * .18} ${w * .32} ${-h * .24}Z`, f) + P(`M${x + w * .28} ${112 - h}h${w * .44}v5h${-w * .44}Z`, '#8a6a4a') + P(`M${x + 4} ${116 - h * .42}h${w - 8}v${h * .2}h${-w + 8}Z`, '#d9cdb4', 'opacity=".55"')).join('')
    + [[40, 40], [66, 58], [240, 48], [262, 34]].map(([x, l]) => P(`M${x} 136v${l}`, 'none', 'stroke="#5d6b45" stroke-width="2"') + [0, 1, 2, 3].map(i => P(`M${x} ${136 + l - i * 9}q-12 0 -14 12q12 0 14 -8q2 8 14 8q-2 -12 -14 -12Z`, i % 2 ? '#5d6b45' : '#46542f')).join('')).join('')
    + P('M0 344H300V400H0Z', '#4a3322') + P('M0 344H300V352H0Z', '#7a5638')
    + P('M86 178H114V218C140 230 154 256 154 284C154 318 132 346 100 346S46 318 46 284C46 256 60 230 86 218Z', '#f3ebdd', 'opacity=".16"') + P('M52 268H148C154 304 138 340 100 340S46 304 52 268Z', '#e8b23a') + P('M52 268Q76 258 100 268T148 268Q124 280 100 274T52 268Z', '#ffe39a') + C(84, 300, 5, '#ffe9ad') + C(112, 316, 3.6, '#ffe9ad') + C(106, 290, 3, '#ffe9ad') + P('M82 164H118V182H82Z', '#9a7048') + P('M80 178H120V186H80Z', '#d9cdb4', 'opacity=".6"') + P('M62 262Q66 238 88 228', 'none', 'stroke="#fff6dc" stroke-width="4" stroke-linecap="round" opacity=".7"')
    + P('M196 226H220V252L250 322C254 336 246 346 234 346H182C170 346 162 336 166 322L196 252Z', '#f3ebdd', 'opacity=".14"') + P('M184 290H232L246 322C249 334 243 340 234 340H182C173 340 167 334 170 322Z', '#a3182e') + P('M184 290Q208 282 232 290Q208 300 184 290Z', '#e05468') + C(200, 316, 4, '#e05468') + C(218, 326, 3, '#e05468') + P('M192 212H224V230H192Z', '#2a1c16') + P('M190 226H226V233H190Z', '#d9cdb4', 'opacity=".5"') + P('M182 284L194 256', 'none', 'stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".5"')
    + P('M208 262l5 9h-10ZM203 268h10', '#0b0a09', 'opacity="0"'), schein('g', '#ffbf47', .55) + schein('r', '#c4203c', .45)),
  /* Hinter jedem hellen Fenster sitzt jemand und zählt mit */
  dorf: () => rahmen(P('M0 0H300V400H0Z', '#1d1713') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => P(`M0 ${i * 52}H300V${i * 52 + 47}H0Z`, i % 2 ? '#2b211a' : '#271e18') + P(`M0 ${i * 52 + 47}H300v3H0Z`, '#120e0b')).join('')
    + C(150, 196, 220, u('g')) + P('M54 70H246V324H54Z', '#5a3f28') + P('M66 82H234V312H66Z', '#f0b848') + P('M66 82H234V312H66Z', u('f'))
    + P('M66 82H112C108 150 98 200 66 236ZM234 82H188C192 150 202 200 234 236Z', '#8e2734') + P('M66 82H84C84 140 80 190 66 220ZM234 82H216C216 140 220 190 234 220Z', '#6d1c28')
    + P('M84 312C84 262 108 238 146 236S208 262 210 312Z', '#6b2a30') + P('M146 236C120 238 100 250 90 280Q120 300 146 300Z', '#4f1f26') + P('M130 214H164V242Q147 256 130 242Z', '#b07a52')
    + P('M112 172C112 138 128 124 149 124S186 138 186 172C186 206 170 228 150 228S112 206 112 172Z', '#e0b083') + P('M112 172C112 138 128 124 149 124C136 150 134 200 150 228C130 228 112 206 112 172Z', '#b9825a')
    + P('M108 176C104 132 124 112 150 112S196 132 190 172C184 150 172 140 156 138C136 142 120 154 116 178Q110 184 108 176Z', '#3b2419') + P('M128 172q8 -6 16 0M160 172q8 -6 16 0', 'none', 'stroke="#2a1710" stroke-width="3.2" stroke-linecap="round"') + P('M126 162q9 -5 18 -1M159 161q9 -4 17 1', 'none', 'stroke="#3b2419" stroke-width="2.6" stroke-linecap="round"') + P('M153 176L149 192L156 193', 'none', 'stroke="#a26c48" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"') + P('M142 206Q152 211 162 205', 'none', 'stroke="#8a3f34" stroke-width="3" stroke-linecap="round"')
    + P('M196 312V264H214V312Z', '#f7ecd2') + P('M205 230C212 242 216 250 212 258C210 263 200 263 198 258C194 250 200 242 205 230Z', '#fff3c4') + C(205, 250, 60, u('k')) + P('M172 300C178 282 192 276 206 280C214 282 216 290 210 294C216 298 212 306 204 306C196 312 178 312 172 300Z', '#e0b083')
    + P('M66 112H234v8H66ZM146 82h8v34h-8Z', '#5a3f28') + P('M44 322H256V340H44Z', '#7a5638') + P('M40 324Q60 306 92 312T150 308T214 310T260 324Q250 332 210 328T120 330T40 324Z', '#eef0f3') + P('M54 70H246L250 60H50Z', '#7a5638') + P('M44 62Q70 44 112 52T190 46T256 62Q230 68 180 64T44 62Z', '#eef0f3') + [[30, 40], [276, 90], [18, 200], [284, 260], [32, 360], [268, 372], [150, 372]].map(([x, y]) => C(x, y, 3, '#eef0f3', 'opacity=".8"')).join(''),
    schein('g', '#f2a63c', .5) + schein('k', '#fff0b8', .9) + verlauf('f', [[0, '#a8641c', .6], [.6, '#a8641c', 0]]))
};
export const rollenbild = r => (BILD[r] || BILD.dorf)();

/* ---- Häuser. Farben kommen aus CSS (--h1 … --glas), damit Tag und Nacht weich ineinanderlaufen. ---- */
const fenster = (x, y, w, h) => `<g class="fe"><rect class="gl" x="${x}" y="${y}" width="${w}" height="${h}" rx="1"/><path class="sp" d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}"/><path class="br" d="M${x - 2} ${y + 2}l${w + 4} ${h - 5}M${x - 2} ${y + h - 2}l${w + 4} ${-h + 5}"/></g>`;
const tuer = (x, y) => `<path class="tu" d="M${x} ${y}v-14a5 5 0 0 1 10 0v14Z"/>`;
const HAUS = [
  () => `<path class="h2" d="M70 18h9v18h-9Z"/><path class="s1" d="M68 15h13v5H68Z"/><path class="h1" d="M18 84V48L50 20L82 48V84Z"/><path class="h2" d="M18 84V70H82V84Z"/><path class="ba" d="M50 27v14M36 40h28M24 56h52"/>${fenster(27, 51, 13, 13)}${fenster(60, 51, 13, 13)}${fenster(45, 33, 10, 10)}${tuer(45, 84)}<path class="s2" d="M9 50L50 13L91 50L85 55L50 24L15 55Z"/><path class="s1" d="M9 50Q28 26 50 13Q74 26 91 50Q72 34 50 21Q28 34 9 50Z"/>`,
  () => `<path class="h2" d="M24 26h8v16h-8Z"/><path class="s1" d="M22 23h12v5H22Z"/><path class="h1" d="M12 84V54H88V84Z"/><path class="h2" d="M12 84V72H88V84Z"/><path class="h1" d="M52 54L68 36L84 54Z"/><path class="ba" d="M12 63H40M60 63H88"/>${fenster(19, 58, 12, 12)}${fenster(62, 45, 11, 9)}${fenster(70, 60, 11, 10)}${tuer(43, 84)}<path class="s2" d="M5 58L22 34H78L95 58Z"/><path class="s1" d="M5 57Q14 38 22 33H78Q86 38 95 57Q50 48 5 57Z"/><path class="h1" d="M54 57L68 42L82 57Z"/>${fenster(63, 48, 10, 9)}<path class="s1" d="M48 58L68 36L88 58L84 59L68 44L52 59Z"/>`,
  () => `<path class="h1" d="M26 84V42L48 14L70 42V84Z"/><path class="h2" d="M26 84V72H70V84Z"/><path class="h2" d="M70 84V58H92V84Z"/><path class="ba" d="M48 22v12M34 42h28M26 58h44"/>${fenster(33, 46, 11, 11)}${fenster(53, 46, 11, 11)}${fenster(43, 28, 9, 9)}${fenster(76, 65, 10, 9)}${tuer(43, 84)}<path class="s1" d="M67 58Q80 50 96 58L95 63H69Z"/><path class="s2" d="M18 46L48 7L78 46L72 50L48 20L24 50Z"/><path class="s1" d="M18 46Q34 22 48 7Q62 22 78 46Q60 28 48 16Q36 28 18 46Z"/>`,
  () => `<path class="h2" d="M62 16h10v20h-10Z"/><path class="s1" d="M60 13h14v5H60Z"/><path class="h1" d="M10 84V50H60V84Z"/><path class="h1" d="M52 84V46L70 28L90 46V84Z"/><path class="h2" d="M10 84V74H90V84Z"/><path class="ba" d="M10 62H50M56 58H90M71 36v10"/>${fenster(17, 56, 12, 12)}${fenster(36, 56, 10, 12)}${fenster(65, 48, 12, 12)}${tuer(66, 84)}<path class="s2" d="M3 53L14 32H60L56 53Z"/><path class="s1" d="M3 52Q8 36 14 31H62L54 52Q28 45 3 52Z"/><path class="s2" d="M44 50L70 22L97 50L91 54L70 33L50 54Z"/><path class="s1" d="M44 50Q58 32 70 22Q84 32 97 50Q82 38 70 30Q58 38 44 50Z"/>`
];
export const haus = i => `<svg class="haus" viewBox="0 0 100 92" aria-hidden="true" focusable="false"><g${(i * 7) % 3 === 1 ? ' transform="translate(100 0) scale(-1 1)"' : ''}><ellipse class="hg" cx="50" cy="60" rx="50" ry="34"/>${HAUS[(i * 5 + (i >> 2)) % 4]()}<path class="s1" d="M0 92Q6 80 22 82T50 84T80 81T100 92Z"/></g></svg>`;

const Z = (d, x = '') => `<svg class="z" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${x}>${d}</svg>`;
export const ZEICHEN = {
  graupelz: Z('<path fill="currentColor" stroke="none" d="M12 21l-3-3.4-4.2-2.8L3 9.6 4.6 2l5 4.6h4.8l5-4.6L21 9.6l-1.8 5.2L15 17.6z"/>'),
  zutraeger: Z('<path d="M4 5c5-2 11-2 16 0 0 8-3 13-8 15C7 18 4 13 4 5z"/><path d="M8 10h2.5M13.5 10H16M9 15c2-1 4-1 6 0"/>'),
  tuermerin: Z('<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.6"/>'),
  wache: Z('<path d="M9 7h6l2 10H7zM10 7a2 2 0 0 1 4 0M12 3v2M6 20h12"/><path d="M12 10.500v3"/>'),
  apotheke: Z('<path d="M10 3h4M10.5 3v5L6 17a3 3 0 0 0 2.7 4h6.600A3 3 0 0 0 18 17l-4.5-9V3M8 14h8"/>'),
  dorf: Z('<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>'),
  menue: Z('<path d="M4 8h16M4 16h16"/>'), zurueck: Z('<path d="M15 5l-7 7 7 7"/>'), zu: Z('<path d="M6 6l12 12M18 6L6 18"/>'), teilen: Z('<path d="M12 15V4M8 7.500L12 4l4 3.500M5 12v7h14v-7"/>'),
  ton: Z('<path d="M4 10v4h4l5 4V6L8 10zM16.5 9a4 4 0 0 1 0 6"/>'), stumm: Z('<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>'), senden: Z('<path d="M5 12h13M12.5 6l6 6-6 6"/>'), haken: Z('<path d="M5 12.500l4.5 4.500L19 7"/>'),
  tor: Z('<path d="M4 21V10a8 8 0 0 1 16 0v11M12 2v19M2 21h20"/>'), gift: Z('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>')
};
