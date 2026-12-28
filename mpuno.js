/* Letzte Karte (interne ID „uno“, 2–4 Spieler, Pro-Räume bis 6). Der Host rechnet, alle anderen schicken nur Aktionen.
   Karten: Farbe R/Y/G/B + Wert 0-9, S = Aussetzen, V = Richtungswechsel, D = +2; X W = Farbwahl, X 4 = +4.
   Darstellung: eigene CSS-3D-Ebene über dem Canvas (Tisch, Stapel, Kartenfächer, Gegner, Animationen).
   Spielstand vom Host wird vor dem Zeichnen geprüft; Namen und Log nur per textContent. */
(() => {
'use strict';
const K = Kit, M = Mini;
const NAME = { R: 'Rubin', Y: 'Messing', G: 'Tanne', B: 'Tinte', P: 'Rosé', T: 'Salbei', O: 'Gold', L: 'Himmel' };
const PAL = ['RYGB', 'PTOL']; // Farben der hellen und der dunklen Seite (gleiche Reihenfolge: Rubin↔Rosé, Messing↔Salbei, Tanne↔Gold, Tinte↔Himmel)
/* Spielmodi. Tag & Nacht: jede Karte hat zwei Seiten (Code = 2 Zeichen hell + 2 Zeichen dunkel), Wende-Karten drehen alle Karten um.
   Hell:   R/Y/G/B 1-9, E = +1, S = Aussetzen, V = Richtungswechsel, F = Wende; X W = Farbwahl, X 2 = Farbwahl +2.
   Dunkel: P/T/O/L 1-9, P = +5, A = Alle aussetzen, V = Richtungswechsel, F = Wende; X K = Farbwahl, X C = Farbwahl: ziehen bis zur Farbe. */
const MODES = [
  { id: 'classic', name: 'Klassisch', desc: 'Die bekannten Regeln mit 108 Karten.' },
  { id: 'flip', name: 'Tag & Nacht', desc: 'Doppelseitige Karten: Wende dreht alles auf die Nachtseite mit +5 und Alle aussetzen.' },
  { id: 'stack', name: 'Stapeln', desc: '+2 und +4 weitergeben: Wer nicht kontert, zieht alles zusammen.' },
  { id: 'till', name: 'Ziehen bis es passt', desc: 'Wer zieht, zieht so lange, bis eine Karte passt.' },
  { id: 'swap', name: 'Sieben-Null', desc: 'Eine 7 tauscht mit der kleinsten Hand, eine 0 reicht alle Hände weiter.' },
  { id: 'party', name: 'Party', desc: 'Stapeln, Ziehen bis es passt und Sieben-Null zusammen.' }
];
const RULES = { classic: {}, flip: { flip: 1 }, stack: { stack: 1 }, till: { till: 1 }, swap: { swap: 1 }, party: { stack: 1, till: 1, swap: 1 } };
const rules = s => RULES[s.mode] || RULES.classic;
// ---------- Regeln ----------
const mkDeck = () => { const d = []; for (const c of 'RYGB') { d.push(c + '0'); for (const v of '123456789SVD') d.push(c + v, c + v); } for (let i = 0; i < 4; i++) d.push('XW', 'X4'); return M.shuffle(d); };
const mkFlip = () => { const L = [], Dk = []; for (const c of 'RYGB') for (const v of '123456789ESVF') L.push(c + v, c + v); for (const c of 'PTOL') for (const v of '123456789PAVF') Dk.push(c + v, c + v); for (let i = 0; i < 4; i++) { L.push('XW', 'X2'); Dk.push('XK', 'XC'); } M.shuffle(Dk); return M.shuffle(L.map((l, i) => l + Dk[i])); }; // 112 Karten, Seiten zufällig gepaart
const face = (side, c) => c.length === 4 ? (side ? c.slice(2) : c.slice(0, 2)) : c;
const fc = (s, c) => face(s.side, c);
const isW = f => f[0] === 'X';
const PEN = { D: 2, E: 1, P: 5 }; // Ziehkarten mit Farbe; Farbwahl: X4 = 4, X2 = 2
const penOf = f => isW(f) ? (f[1] === '4' ? 4 : f[1] === '2' ? 2 : 0) : PEN[f[1]] || 0;
const val = (side, c) => { const f = face(side, c); if (isW(f)) return f[1] === 'W' ? (c.length === 4 ? 40 : 50) : f[1] === 'K' ? 40 : f[1] === 'C' ? 60 : 50; if (/\d/.test(f[1])) return +f[1]; return { E: 10, P: 20, A: 30 }[f[1]] || 20; };
/* Stapeln: auf +2 passt +2 oder +4, auf +4 nur +4 */
const stackOk = (t, f) => t[1] === 'D' && !isW(t) ? f === 'X4' || (!isW(f) && f[1] === 'D') : f === 'X4';
function ok(s, c) { const f = fc(s, c), t = fc(s, s.top); if (s.stack) return stackOk(t, f); return isW(f) || f[0] === s.color || (!isW(t) && f[1] === t[1]); }
const sym = f => isW(f) ? ({ W: '★', K: '★', '4': '+4', '2': '+2', C: '★+' }[f[1]]) : ({ S: '⊘', V: '⇄', D: '+2', E: '+1', P: '+5', A: '⊘⊘', F: 'Wende' }[f[1]] || f[1]);
function draw1(s) { if (!s.deck.length) { if (!s.disc || s.disc.length <= 1) return null; const t = s.disc.pop(); s.deck = M.shuffle(s.disc); s.disc = [t]; } return s.deck.length ? s.deck.pop() : null; }
const nxt = (s, k = 1) => (s.cur + s.dir * k + s.order.length * 4) % s.order.length;
function give(s, pid, n) { for (let i = 0; i < n; i++) { const c = draw1(s); if (c) s.hands[pid].push(c); } }
const V = makeView();
MP.add({ id: 'uno', title: 'Letzte Karte', desc: 'Werde alle Karten zuerst los.', min: 2, max: 4, proMax: 6, ownOver: true, modes: MODES,
  init(pl, cfg) {
    const mode = cfg && RULES[cfg.mode] ? cfg.mode : 'classic', R = RULES[mode];
    const s = { mode, side: 0, stack: 0, sw: null, deck: R.flip ? mkFlip() : mkDeck(), disc: [], hands: {}, order: pl.map(p => p.id), cur: 0, dir: 1, color: 'R', top: '', drew: false, drawn: null, unoPending: null, winner: null, log: '' };
    s.order.forEach(id => { s.hands[id] = []; give(s, id, 7); });
    // Startkarte: keine Farbwahl; bei Tag & Nacht nur eine Zahl
    let c; for (let k = 0; k < 400; k++) { c = s.deck.pop(); const f = face(0, c); if (!isW(f) && (!R.flip || /\d/.test(f[1]))) break; s.deck.unshift(c); }
    const f = face(0, c); s.disc.push(c); s.top = c; s.color = f[0];
    if (f[1] === 'S') { s.cur = 1 % pl.length; s.log = 'Start: Aussetzen'; } else if (f[1] === 'V') { if (pl.length > 2) s.dir = -1; else s.cur = 1 % pl.length; /* zu zweit wirkt Richtungswechsel wie Aussetzen */ } else if (f[1] === 'D') { give(s, s.order[0], 2); s.cur = 1 % pl.length; }
    return s;
  },
  turn: s => s.winner ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (s.winner) return false; const h = s.hands[pid], nm = (pl.find(p => p.id === pid) || {}).name, R = rules(s);
    if (!a || typeof a !== 'object') return false;
    if (a.k === 'uno') { if (s.unoPending !== pid) return false; s.unoPending = null; s.log = nm + ' ruft „Letzte Karte!“'; return true; }
    if (s.order[s.cur] !== pid || !h) return false;
    const pendUno = s.unoPending;
    const penalize = () => { if (pendUno && pendUno !== pid) { s.unoPending = null; give(s, pendUno, 2); s.log = (s.log ? s.log + ' · ' : '') + 'Nicht angesagt: +2'; } };
    s.sw = null;
    if (a.k === 'draw') {
      if (s.drew) return false;
      if (s.stack) { const n = s.stack; s.stack = 0; give(s, pid, n); s.cur = nxt(s); s.log = nm + ' zieht ' + n; penalize(); return true; }
      let c = null, n = 0; for (;;) { c = draw1(s); if (!c) break; h.push(c); n++; if (ok(s, c) || !R.till || n >= 40) break; }
      const lb = nm + (n > 1 ? ' zieht ' + n : ' zieht');
      if (!c && !n) { s.drew = true; s.drawn = null; s.log = nm + ' zieht (Stapel leer)'; }
      else if (c && ok(s, c)) { s.drew = true; s.drawn = c; s.log = lb; }
      else { s.drew = false; s.drawn = null; s.cur = nxt(s); s.log = lb + ' und passt'; }
      penalize(); return true;
    }
    if (a.k === 'pass') { if (!s.drew) return false; s.drew = false; s.drawn = null; s.cur = nxt(s); penalize(); return true; }
    if (a.k !== 'play' || typeof a.c !== 'string') return false; const i = h.indexOf(a.c); if (i < 0 || !ok(s, a.c)) return false;
    if (s.drew && a.c !== s.drawn) return false;
    const f = fc(s, a.c), pal = PAL[s.side];
    if (isW(f) && !(typeof a.col === 'string' && a.col.length === 1 && pal.includes(a.col))) return false;
    h.splice(i, 1); s.disc.push(a.c); s.top = a.c; s.color = isW(f) ? a.col : f[0]; s.drew = false; s.drawn = null; s.log = nm + ': ' + sym(f) + (isW(f) ? ' ' + NAME[a.col] : '');
    if (!h.length) { penalize(); s.winner = pid; s.unoPending = null; s.stack = 0; return true; }
    penalize();
    const v = f[1], n = s.order.length, pen = penOf(f);
    // Sieben-Null: Hände tauschen bzw. weiterreichen
    let swapped = false;
    if (R.swap && !isW(f) && v === '7') { let t = null; for (let k = 1; k < n; k++) { const id = s.order[nxt(s, k)]; if (!t || s.hands[id].length < s.hands[t].length) t = id; } if (t) { const x = s.hands[pid]; s.hands[pid] = s.hands[t]; s.hands[t] = x; s.sw = [pid, t]; s.log += ' · tauscht mit ' + ((pl.find(p => p.id === t) || {}).name || '?'); swapped = true; } }
    else if (R.swap && !isW(f) && v === '0') { const old = s.order.map(id => s.hands[id]); s.order.forEach((id, k) => { s.hands[s.order[(k + s.dir + n) % n]] = old[k]; }); s.sw = ['*']; s.log += ' · alle Hände weiter'; swapped = true; }
    if (swapped) s.unoPending = null; // nach dem Tausch muss niemand ansagen
    else if (h.length === 1) { const q = (pl || []).find(p => p.id === pid); if (q && q.bot) s.log += ' · letzte Karte!'; else s.unoPending = pid; }
    if (R.stack && (f === 'X4' || (!isW(f) && v === 'D'))) { s.stack += pen; s.cur = nxt(s); return true; }
    if (v === 'F' && !isW(f)) { s.side ^= 1; const nf = fc(s, s.top); s.color = isW(nf) ? PAL[s.side][PAL[s.side ^ 1].indexOf(s.color)] || PAL[s.side][0] : nf[0]; s.log += ' · alles wendet'; s.cur = nxt(s); return true; }
    if (f === 'XC') { const tg = s.order[nxt(s)]; let k = 0; for (; k < 40; k++) { const c = draw1(s); if (!c) break; s.hands[tg].push(c); if (fc(s, c)[0] === s.color) { k++; break; } } s.log += ' · +' + k; s.cur = nxt(s, 2); return true; }
    if (pen) { give(s, s.order[nxt(s)], pen); s.cur = nxt(s, 2); }
    else if (!isW(f) && v === 'A') { /* Alle aussetzen: dieselbe Person ist gleich noch einmal dran */ }
    else if (v === 'S' || (v === 'V' && n === 2)) s.cur = nxt(s, 2);
    else { if (v === 'V') s.dir *= -1; s.cur = nxt(s); }
    return true;
  },
  bot(s, pid) {
    if (s.unoPending === pid) return { k: 'uno' };
    const h = s.hands[pid], pl = h.filter(c => ok(s, c) && (!s.drew || c === s.drawn)); if (!pl.length) return { k: s.drew ? 'pass' : 'draw' };
    const nw = pl.filter(c => !isW(fc(s, c))), c = nw.length ? M.pick(nw) : pl[0], pal = PAL[s.side], cnt = {}; for (const k of pal) cnt[k] = 0; h.forEach(x => { const f = fc(s, x); if (cnt[f[0]] !== undefined) cnt[f[0]]++; });
    return { k: 'play', c, col: pal.split('').sort((x, y) => cnt[y] - cnt[x])[0] };
  },
  result(s) { if (!s.winner) return null; const pts = 50 + Object.entries(s.hands || {}).reduce((a, [id, h]) => a + (id === s.winner || !Array.isArray(h) ? 0 : h.reduce((x, c) => x + (typeof c === 'string' ? val(s.side, c) : 0), 0)), 0); return { winner: s.winner, pts: Math.min(10000, pts), lines: ['Punkte: ' + pts] }; },
  draw: (x, dt) => V.frame(x, dt), sleep: () => V.sleep(), key: (x, e) => V.key(x, e) });

// ---------- 3D-Darstellung (DOM über dem Canvas) ----------
function makeView() {
const FACE = /^(?:[RYGB][0-9SVDEF]|[PTOL][1-9PAVF]|X[W42KC])$/;
const okc = c => typeof c === 'string' && (c.length === 2 ? FACE.test(c) : c.length === 4 && FACE.test(c.slice(0, 2)) && FACE.test(c.slice(2)));
let vside = 0; // gerade gezeigte Seite (0 hell, 1 dunkel); wechselt erst, wenn die Wende-Karte gelandet ist
const F = c => c && c.length === 4 ? (vside ? c.slice(2) : c.slice(0, 2)) : c;
const FAt = (side, c) => c && c.length === 4 ? (side ? c.slice(2) : c.slice(0, 2)) : c;
const SERIF = 'Didot,"Bodoni 72","Playfair Display",Georgia,serif';
const SANS = '"Avenir Next",system-ui,-apple-system,"Segoe UI",sans-serif';
const JW = { R: '#9e2233', Y: '#a87c1c', G: '#1f5c45', B: '#23458c', P: '#e0a0a8', T: '#9cc4b0', O: '#d4af37', L: '#a3b8e6' };
const DEG = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const sortKey = c => { const f = F(c); return 'RYGBPTOLX'.indexOf(f[0]) * 24 + '0123456789EPDSAVFW2K4C'.indexOf(f[1]); };
const okSn = (sn, c) => { const f = F(c), t = F(sn.top); if (sn.stack) return t[1] === 'D' && t[0] !== 'X' ? f === 'X4' || (f[0] !== 'X' && f[1] === 'D') : f === 'X4'; return f[0] === 'X' || f[0] === sn.color || (t[0] !== 'X' && f[1] === t[1]); };
const RMQ = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let RM = !!(RMQ && RMQ.matches);
if (RMQ) { const f = e => { RM = e.matches; }; if (RMQ.addEventListener) RMQ.addEventListener('change', f); else if (RMQ.addListener) RMQ.addListener(f); }
const D = ms => RM ? 0 : ms;
const SND = {
  card: () => K.beep(1500, 420, .05, 'triangle', .03), draw: () => K.beep(520, 880, .05, 'sine', .025), deal: () => K.beep(1200, 700, .02, 'triangle', .014),
  no: () => K.beep(260, 190, .1, 'sine', .035), turn: () => { K.beep(587, 587, .09, 'sine', .03); K.beep(880, 880, .14, 'sine', .028, .09); }, flip: () => { K.beep(330, 990, .22, 'sine', .04); K.beep(990, 440, .3, 'triangle', .03, .18); }, hit: () => K.beep(700, 300, .14, 'triangle', .03),
  uno: () => { K.beep(784, 1046, .16, 'sine', .045); K.beep(1046, 1568, .32, 'sine', .04, .12); },
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => K.beep(f, f * 1.003, .4, 'sine', .04, i * .1))
};
const NOISE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .66 0 0 0 0 .8 0 0 0 0 .7 0 0 0 .11 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E";
const SVG = {
  S: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="33" fill="none" stroke="currentColor" stroke-width="12"/><path d="M28 72 72 28" stroke="currentColor" stroke-width="12" stroke-linecap="round"/></svg>',
  V: '<svg viewBox="0 0 100 100"><g transform="rotate(-38 50 50)" fill="currentColor"><path d="M14 33h50v-15l24 23-24 23v-15h-50z"/><path d="M86 67h-50v15l-24-23 24-23v15h50z" opacity=".92"/></g></svg>',
  W: '<svg viewBox="0 0 100 100"><path d="M50 3C54 38 62 46 97 50 62 54 54 62 50 97 46 62 38 54 3 50 38 46 46 38 50 3Z" fill="currentColor"/></svg>',
  A: '<svg viewBox="0 0 100 100"><g fill="none" stroke="currentColor" stroke-width="9"><circle cx="36" cy="50" r="24"/><circle cx="64" cy="50" r="24"/></g><path d="M20 66 52 34M48 66 80 34" stroke="currentColor" stroke-width="9" stroke-linecap="round"/></svg>',
  F: '<svg viewBox="0 0 100 100"><path d="M50 10a40 40 0 0 1 0 80z" fill="currentColor"/><circle cx="50" cy="50" r="36" fill="none" stroke="currentColor" stroke-width="8"/></svg>',
  C: '<svg viewBox="0 0 100 100"><path d="M42 13C45 40 51 46 78 50 51 54 45 60 42 87 39 60 33 54 6 50 33 46 39 40 42 13Z" fill="currentColor"/><path d="M80 10v26M67 23h26" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>',
  RING: '<svg viewBox="-50 -50 100 100"><circle r="46" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray="1.2 2.8"/><g fill="currentColor"><path d="M4 -46 -2.6 -49.8 -2.6 -42.2Z"/><path d="M4 -46 -2.6 -49.8 -2.6 -42.2Z" transform="rotate(120)"/><path d="M4 -46 -2.6 -49.8 -2.6 -42.2Z" transform="rotate(240)"/></g></svg>'
};
const CSS = `
.u3{position:fixed;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none;overflow:hidden;font-family:${SANS};color:#f4ecd8;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;opacity:0;transition:opacity .45s ease}
.u3t{position:fixed;left:0;top:0;width:100%;height:100%;z-index:5;pointer-events:none;overflow:hidden;font-family:${SANS};color:#f4ecd8;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.u3.on{opacity:1}
.u3 *,.u3t *{box-sizing:border-box}
.u3 button,.u3t button{font-family:inherit;-webkit-appearance:none;appearance:none;margin:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.u3-tb{position:absolute;left:0;top:0;z-index:1;transform-origin:50% 50%;border-style:solid;border-color:transparent;background:radial-gradient(ellipse at 50% 42%,rgba(70,128,94,.2),rgba(0,0,0,0) 62%) padding-box,url("${NOISE}") padding-box,radial-gradient(ellipse at 50% 45%,#15231a 0%,#0f1712 52%,#080d0a 100%) padding-box,linear-gradient(125deg,#f6e3a1 0%,#d4af37 18%,#8f6f20 40%,#f2dc95 58%,#b8932e 76%,#6f561a 100%) border-box;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 0 0 0 5px rgba(246,227,161,.06),inset 0 1.5vmin 6vmin rgba(0,0,0,.6),0 .8vmin 0 #4a3812,0 1.3vmin 0 #1d1508,0 4vmin 9vmin rgba(0,0,0,.7)}
.u3.dk .u3-tb{background:radial-gradient(ellipse at 50% 42%,rgba(120,80,170,.22),rgba(0,0,0,0) 62%) padding-box,url("${NOISE}") padding-box,radial-gradient(ellipse at 50% 45%,#1c1626 0%,#130f1b 52%,#0a080e 100%) padding-box,linear-gradient(125deg,#f6e3a1 0%,#d4af37 18%,#8f6f20 40%,#f2dc95 58%,#b8932e 76%,#6f561a 100%) border-box}
.u3-side{position:absolute;z-index:350;transform:translateX(-50%);padding:.25em .8em;border-radius:1em;font:600 var(--lf)/1.2 ${SANS};letter-spacing:.12em;text-transform:uppercase;white-space:nowrap;color:#d4af37;background:rgba(11,10,9,.7);border:1px solid rgba(212,175,55,.3);display:none}
.u3-side.on{display:block}
.u3.dk .u3-side{color:#d9c2ff;border-color:rgba(180,140,240,.45)}
.u3-tb::before{content:"";position:absolute;left:7%;right:7%;top:9%;bottom:9%;border-radius:inherit;border:1px solid rgba(212,175,55,.14)}
.u3-tb::after{content:"lux";position:absolute;left:0;right:0;bottom:11%;text-align:center;font:italic 400 var(--lg)/1 ${SERIF};color:rgba(212,175,55,.075);letter-spacing:.04em}
.u3-glow{position:absolute;left:0;top:0;z-index:2;border-radius:50%;background:radial-gradient(circle,var(--gc) 0%,rgba(0,0,0,0) 66%);opacity:.5;transform-origin:50% 50%}
.u3-beam{position:absolute;left:0;top:0;z-index:2;transform-origin:50% 100%;background:conic-gradient(from -26deg at 50% 100%,rgba(246,227,161,0) 0deg,rgba(246,227,161,.1) 13deg,rgba(255,240,190,.27) 26deg,rgba(246,227,161,.1) 39deg,rgba(246,227,161,0) 52deg);-webkit-mask-image:radial-gradient(circle at 50% 100%,rgba(0,0,0,0) 20%,#000 48%,rgba(0,0,0,.5) 74%,rgba(0,0,0,0) 98%);mask-image:radial-gradient(circle at 50% 100%,rgba(0,0,0,0) 20%,#000 48%,rgba(0,0,0,.5) 74%,rgba(0,0,0,0) 98%);opacity:0;transition:transform .55s cubic-bezier(.3,.9,.3,1),opacity .4s;pointer-events:none}
.u3-beam.on{opacity:1}
.u3-hint{padding:.62em 1.15em;border-radius:1.4em;font:600 14px/1.2 ${SANS};color:#fff3cf;background:linear-gradient(#3a2c16,#1d150a);box-shadow:0 0 0 1px rgba(246,227,161,.65),0 1px 0 rgba(255,246,208,.35) inset,0 3px 0 #0a0704,0 12px 26px rgba(0,0,0,.6)}
.u3-ring{position:absolute;left:0;top:0;z-index:3;transform-origin:50% 50%;color:rgba(212,175,55,.42)}
.u3-ring>i{position:absolute;left:0;top:0;width:100%;height:100%;animation:u3spin 30s linear infinite}
.u3-ring.ccw>i{animation-direction:reverse}.u3-ring.ccw svg{transform:scaleX(-1)}
.u3-ring svg{display:block;width:100%;height:100%;overflow:visible}
@keyframes u3spin{to{transform:rotate(360deg)}}
.u3-dl{position:absolute;left:0;top:0;width:var(--cw);height:var(--ch);border-radius:calc(var(--cw)*.1);background:linear-gradient(90deg,#d9cdb1,#efe6d2 30%,#e4d9bf 70%,#cfc2a3);box-shadow:0 1px 0 #8c7f62;transform-origin:50% 50%;z-index:40}
.u3-dl.base{box-shadow:0 1px 0 #8c7f62,0 2vmin 3vmin rgba(0,0,0,.55)}
.uc{position:absolute;left:0;top:0;width:var(--cw);height:var(--ch);font-size:calc(var(--cw)/5);transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transform-origin:50% 50%;pointer-events:none}
.uc>.f,.uc>.b,.u3-sb{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:.5em;-webkit-backface-visibility:hidden;backface-visibility:hidden}
.uc>.f{overflow:hidden;background:linear-gradient(152deg,rgba(255,255,255,var(--gl,.09)) 0%,rgba(255,255,255,0) 40%,rgba(40,26,6,.16) 100%),var(--p,#1a1713);box-shadow:0 .04em 0 var(--e0,#5a5042),0 .15em 0 var(--e1,#2a241b),0 .19em 0 #0a0805,0 .45em .9em rgba(0,0,0,.5)}
.uc>.f::before{content:"";position:absolute;left:.17em;top:.17em;right:.17em;bottom:.17em;border-radius:.38em;border:.045em solid rgba(190,150,54,.55);box-shadow:inset 0 0 0 .05em rgba(255,255,255,var(--gl,.09))}
.uc>.f::after{content:"";position:absolute;left:0;top:0;width:100%;height:100%;transition:background-color .25s}
.uc.dim>.f::after{background-color:rgba(9,8,6,.5)}
.uc.ok>.f{box-shadow:0 .04em 0 var(--e0,#5a5042),0 .15em 0 var(--e1,#2a241b),0 .06em 0 .09em #e9cf7a,0 0 .95em .12em rgba(212,175,55,.6),0 .45em .9em rgba(0,0,0,.45)}
/* Eigenes Kartenbild: Elfenbein (Tag) bzw. Onyx (Nacht), jede Farbe hat eine eigene Grundform –
   Rubin Raute, Messing Sechseck, Tanne Quadrat, Tinte Kreis. So sind die Farben auch ohne Farbsehen unterscheidbar. */
.cR{--m:#9e2233}.cY{--m:#7a5a0c}.cG{--m:#1f5c45}.cB{--m:#23458c}.cP{--m:#e0a0a8}.cT{--m:#9cc4b0}.cO{--m:#d4af37}.cL{--m:#a3b8e6}
.cR,.cY,.cG,.cB{--p:#f3ebdd;--n:#fbf5e8;--gl:.75;--e0:#efe5cd;--e1:#a3957a;--ts:0 .035em 0 rgba(0,0,0,.45),0 .07em .1em rgba(0,0,0,.35)}.cP,.cT,.cO,.cL,.cX,.cN{--p:#1a1713;--n:#0b0a09}.cX,.cN{--m:#f3ebdd}
.uc .ov{position:absolute;left:50%;top:50%;width:3.7em;height:3.7em;margin:-1.85em 0 0 -1.85em;background:conic-gradient(from 45deg,rgba(0,0,0,.2) 0 25%,rgba(0,0,0,.34) 0 50%,rgba(255,255,255,.07) 0 75%,rgba(255,255,255,.3) 0),var(--m)}
.cR .ov,.cP .ov{width:4.6em;height:4.6em;margin:-2.3em 0 0 -2.3em;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:conic-gradient(rgba(255,255,255,.1) 0 25%,rgba(0,0,0,.32) 0 50%,rgba(0,0,0,.12) 0 75%,rgba(255,255,255,.32) 0),var(--m)}
.cY .ov,.cT .ov{width:4.2em;margin-left:-2.1em;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:conic-gradient(from 32deg,rgba(255,255,255,.04) 0 16%,rgba(0,0,0,.2) 0 34%,rgba(0,0,0,.34) 0 50%,rgba(0,0,0,.12) 0 66%,rgba(255,255,255,.16) 0 84%,rgba(255,255,255,.32) 0),var(--m)}
.cB .ov,.cL .ov{border-radius:50%;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.5),rgba(255,255,255,.06) 36%,rgba(0,0,0,.05) 60%,rgba(0,0,0,.4) 100%),var(--m)}
.cX .ov{width:4.5em;height:4.5em;margin:-2.25em 0 0 -2.25em;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath d='M10 1 19 10 10 19 1 10Z' fill='%23c23a4d'/%3E%3Cpath d='M25.5 2h9L39 10l-4.5 8h-9L21 10Z' fill='%23a87c1c'/%3E%3Cpath d='M22 22h16v16H22Z' fill='%232c7d5e'/%3E%3Ccircle cx='10' cy='30' r='8.5' fill='%233a63b8'/%3E%3C/svg%3E") center/contain no-repeat}
.cX.xd .ov{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Cpath d='M10 1 19 10 10 19 1 10Z' fill='%23e0a0a8'/%3E%3Cpath d='M25.5 2h9L39 10l-4.5 8h-9L21 10Z' fill='%239cc4b0'/%3E%3Cpath d='M22 22h16v16H22Z' fill='%23d4af37'/%3E%3Ccircle cx='10' cy='30' r='8.5' fill='%23a3b8e6'/%3E%3C/svg%3E")}
.uc .v{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;font:800 2.6em/1 ${SERIF};color:var(--n);text-shadow:var(--ts,0 .03em 0 rgba(255,255,255,.25));letter-spacing:-.03em;padding-bottom:.04em}
.uc .v.sm{font-size:2em}
.uc .v svg{width:.8em;height:.8em}
.uc .v.ul span,.uc .i.ul span{text-decoration:underline;text-decoration-thickness:.08em;text-underline-offset:.09em}
.cX .v{color:#f3ebdd}
.cX .v::before{content:"";position:absolute;left:50%;top:50%;width:.9em;height:.9em;margin:-.45em 0 0 -.45em;border-radius:50%;background:#1a1713}
.cX .v.p4::before{width:1.5em;height:1.5em;margin:-.75em 0 0 -.75em}
.cX .v>*{position:relative}
.cX .v svg{width:.62em;height:.62em}
.uc .i{position:absolute;display:flex;align-items:center;justify-content:center;min-width:1em;height:1.2em;font:800 1.05em/1 ${SERIF};color:var(--m)}
.uc .i.t{left:.32em;top:.24em}.uc .i.u{right:.32em;bottom:.24em;transform:rotate(180deg)}
.uc .i svg{width:.82em;height:.82em}
.uc>.b{transform:rotateY(180deg)}
.u3-bk{overflow:hidden;background:repeating-linear-gradient(45deg,rgba(212,175,55,.13) 0 .04em,rgba(0,0,0,0) .04em .4em),repeating-linear-gradient(-45deg,rgba(212,175,55,.13) 0 .04em,rgba(0,0,0,0) .04em .4em),linear-gradient(155deg,#2c261c 0%,#15120d 55%,#0b0a09 100%);box-shadow:inset 0 0 0 .05em rgba(212,175,55,.75),inset 0 0 0 .2em rgba(11,10,9,.9),inset 0 0 0 .24em rgba(212,175,55,.4),0 .04em 0 #efe5cd,0 .13em 0 #a3957a,0 .4em .8em rgba(0,0,0,.45)}
.u3-bk::after{content:"lux";position:absolute;left:50%;top:50%;width:2.3em;height:1.42em;margin:-.71em 0 0 -1.15em;border-radius:50%;border:.045em solid #d4af37;background:radial-gradient(ellipse,#241f17,#0b0a09 78%);box-shadow:0 0 0 .1em #0b0a09,0 0 0 .14em rgba(212,175,55,.55);font:italic 400 1.15em/1.28 ${SERIF};color:#ecd38c;text-align:center}
.u3-seat{position:absolute;left:0;top:0;width:0;height:0;z-index:30}
.u3-seat .halo{position:absolute;border-radius:50%;background:radial-gradient(ellipse,rgba(246,227,161,.34),rgba(212,175,55,.13) 45%,rgba(212,175,55,0) 70%);opacity:0;transition:opacity .45s}
.u3-seat.on .halo{opacity:1;animation:u3pulse 1.9s ease-in-out infinite}
@keyframes u3pulse{50%{opacity:.5}}
.u3-sb{width:var(--bw);height:var(--bh);left:calc(var(--bw)/-2);top:calc(var(--bh)/-2);font-size:calc(var(--bw)/5);transform-origin:50% 170%;transition:transform .35s cubic-bezier(.2,.8,.2,1)}
.u3-seat .lab{position:absolute;left:-100px;width:200px;text-align:center;white-space:nowrap;font:600 var(--fs)/1.3 ${SANS};color:#e9e0cc;transition:color .3s}
.u3-seat .pl{display:inline-block;padding:.2em .24em .2em .75em;border-radius:1em;background:rgba(11,10,9,.76);box-shadow:0 0 0 1px rgba(212,175,55,.24),0 4px 14px rgba(0,0,0,.45);transition:box-shadow .35s}
.u3-seat.on .pl{box-shadow:0 0 0 1px rgba(246,227,161,.8),0 0 20px rgba(212,175,55,.45),0 4px 14px rgba(0,0,0,.45)}
.u3-seat .nm{display:inline-block;max-width:var(--nw);overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}
.u3-seat .ct{display:inline-block;min-width:1.75em;margin-left:.35em;padding:0 .35em;border-radius:1em;background:linear-gradient(#f6e3a1,#d4af37 60%,#a8852a);color:#1a1408;font-weight:700;font-size:.9em;line-height:1.55;text-align:center;vertical-align:bottom;box-shadow:0 1px 0 #fff6d0 inset,0 2px 6px rgba(0,0,0,.45)}
.u3-seat .un{display:none;margin-left:.35em;padding:0 .4em;border-radius:.4em;border:1px solid #d4af37;color:#f6e3a1;font:400 .9em/1.4 ${SERIF};letter-spacing:.06em;vertical-align:bottom}
.u3-seat.one .un{display:inline-block}
.u3-seat.on .lab{color:#f6e3a1}
.u3-seat.on .nm{text-shadow:0 0 12px rgba(212,175,55,.6)}
.u3-me{position:absolute;left:0;right:0;bottom:0;z-index:140;background:radial-gradient(ellipse at 50% 100%,rgba(246,227,161,.22),rgba(212,175,55,.08) 40%,rgba(212,175,55,0) 70%);opacity:0;transition:opacity .5s}
.u3-me.on{opacity:1}
.u3-hz{position:absolute;left:0;right:0;bottom:0;z-index:150;pointer-events:auto;touch-action:none}
.u3-hud{position:absolute;left:0;width:100%;z-index:350;text-align:center;pointer-events:none}
.u3-st{font:400 var(--sf)/1.15 ${SERIF};color:#e9e0cc;letter-spacing:.01em;transition:color .35s}
.u3-st.me{color:#f6e3a1;text-shadow:0 0 20px rgba(212,175,55,.35)}
.u3-lg{margin-top:.35em;font:500 var(--lf)/1.3 ${SANS};color:#9a917f;min-height:1.3em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12px}
.u3-chip{position:absolute;z-index:350;display:none;padding:.28em .8em .28em .45em;border-radius:1em;background:rgba(11,10,9,.78);border:1px solid rgba(212,175,55,.38);font:600 var(--lf)/1.2 ${SANS};color:#efe6d2;white-space:nowrap}
.u3-chip.on{display:block}
.u3-chip i{display:inline-block;width:.95em;height:.95em;border-radius:50%;margin-right:.45em;vertical-align:-.12em;background:var(--gc);box-shadow:0 0 0 1.5px rgba(246,227,161,.65)}
.u3-btn{position:absolute;z-index:360;display:none;height:46px;min-width:128px;padding:0 24px;border-radius:23px;border:0;pointer-events:auto;cursor:pointer;font:600 16px/46px ${SANS};color:#1a1408;background:linear-gradient(#f6e3a1,#d4af37 55%,#b08d2c);box-shadow:0 1px 0 #fff6d0 inset,0 4px 0 #7a5f1c,0 12px 24px rgba(0,0,0,.5);transform:translateX(-50%)}
.u3-btn.on{display:block}
.u3-btn:active{transform:translateX(-50%) translateY(3px);box-shadow:0 1px 0 #fff6d0 inset,0 1px 0 #7a5f1c,0 6px 14px rgba(0,0,0,.45)}
.u3-dk{position:absolute;z-index:340;border:0;padding:0;background:transparent;pointer-events:none;cursor:pointer;border-radius:10px}
.u3-dk.on{pointer-events:auto}
.u3-dk.glow{box-shadow:0 0 0 2px rgba(246,227,161,.55),0 0 26px rgba(212,175,55,.45);animation:u3pulse 1.6s ease-in-out infinite}
.u3-dkl{position:absolute;z-index:345;transform:translateX(-50%);font:600 var(--lf)/1 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:#d4af37;opacity:0;transition:opacity .3s;white-space:nowrap}
.u3-dkl.on{opacity:.9}
.u3-wh{position:absolute;left:0;top:0;width:100%;height:100%;z-index:800;display:none;pointer-events:auto;touch-action:none}
.u3-wh.on{display:block}
.u3-wh .bd{position:absolute;left:0;top:0;width:100%;height:100%;background:radial-gradient(ellipse at 50% 45%,rgba(11,10,9,.5),rgba(5,4,3,.86));opacity:0;transition:opacity .3s}
.u3-wh.vis .bd{opacity:1}
.u3-wh .rg{position:absolute;left:50%;width:var(--wd);height:var(--wd);margin-left:calc(var(--wd)/-2);margin-top:calc(var(--wd)/-2);opacity:0;transform:scale(.55) rotate(-70deg);transition:transform .5s cubic-bezier(.2,1.3,.35,1),opacity .3s}
.u3-wh.vis .rg{opacity:1;transform:none}
.u3-wh .rg::before{content:"";position:absolute;left:-7px;top:-7px;right:-7px;bottom:-7px;border-radius:50%;border:1px solid rgba(212,175,55,.5);box-shadow:0 0 40px rgba(212,175,55,.15)}
.u3-wh .sg{position:absolute;width:calc(50% - 4px);height:calc(50% - 4px);border:0;padding:0;cursor:pointer;color:var(--n);background:radial-gradient(circle at var(--ox) var(--oy),rgba(0,0,0,.5) 42%,rgba(0,0,0,0) 60%,rgba(255,255,255,.26) 86%,rgba(255,255,255,.04) 97%),repeating-conic-gradient(from 0deg at var(--ox) var(--oy),rgba(255,255,255,.17) 0 11.25deg,rgba(0,0,0,.13) 11.25deg 22.5deg),var(--m);box-shadow:inset 0 0 0 2px rgba(246,227,161,.8),inset 0 0 26px rgba(0,0,0,.35),0 7px 0 -1px rgba(0,0,0,.55),0 14px 30px rgba(0,0,0,.5);transition:transform .22s cubic-bezier(.2,.8,.2,1),filter .2s}
.u3-wh .sg.hv,.u3-wh .sg:focus-visible{filter:brightness(1.35) saturate(1.15)}
.u3-wh .rg::after{content:"";position:absolute;left:-26px;top:-26px;right:-26px;bottom:-26px;border-radius:50%;background:conic-gradient(var(--w1),var(--w2),var(--w3),var(--w0),var(--w1));-webkit-mask-image:radial-gradient(closest-side,rgba(0,0,0,0) 80%,#000 88%,rgba(0,0,0,0) 100%);mask-image:radial-gradient(closest-side,rgba(0,0,0,0) 80%,#000 88%,rgba(0,0,0,0) 100%);pointer-events:none;z-index:-1;animation:u3pulse 1.8s ease-in-out infinite}
.u3-wh .sg span{position:absolute;left:var(--tx);top:var(--ty);transform:translate(-50%,-50%);font:800 calc(var(--wd)*.066)/1 ${SERIF};pointer-events:none}
.u3-wh .q0{left:0;top:0;border-radius:100% 0 0 0;--ox:100%;--oy:100%;--tx:41%;--ty:45%;--hx:-6px;--hy:-6px}
.u3-wh .q1{right:0;top:0;border-radius:0 100% 0 0;--ox:0;--oy:100%;--tx:59%;--ty:45%;--hx:6px;--hy:-6px}
.u3-wh .q2{right:0;bottom:0;border-radius:0 0 100% 0;--ox:0;--oy:0;--tx:59%;--ty:55%;--hx:6px;--hy:6px}
.u3-wh .q3{left:0;bottom:0;border-radius:0 0 0 100%;--ox:100%;--oy:0;--tx:41%;--ty:55%;--hx:-6px;--hy:6px}
.u3-wh .sg.hv{transform:translate(var(--hx),var(--hy)) scale(1.035);box-shadow:inset 0 0 0 2px #f6e3a1,inset 0 0 22px rgba(0,0,0,.2),0 14px 34px rgba(0,0,0,.55),0 0 30px rgba(212,175,55,.35)}
.u3-wh .sg:focus{outline:none}
.u3-wh .sg:focus-visible{transform:translate(var(--hx),var(--hy)) scale(1.035);box-shadow:inset 0 0 0 2px #f6e3a1,inset 0 0 22px rgba(0,0,0,.2),0 14px 34px rgba(0,0,0,.55),0 0 30px rgba(212,175,55,.35)}
.u3-wh .hub{position:absolute;left:50%;top:50%;width:44%;height:44%;margin:-22% 0 0 -22%;border-radius:50%;background:radial-gradient(circle at 50% 35%,#26211a,#0b0a09 70%);box-shadow:0 0 0 2px #d4af37,0 0 0 8px rgba(11,10,9,.92),0 0 0 9px rgba(212,175,55,.45),0 10px 30px rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.u3-wh .hub b{font:400 calc(var(--wd)*.075)/1.05 ${SERIF};color:#f6e3a1}
.u3-wh .hub i{margin-top:.5em;font:600 calc(var(--wd)*.03)/1 ${SANS};letter-spacing:.22em;color:#9a917f;font-style:normal;text-transform:uppercase}
.u3-ov{position:absolute;left:0;top:0;width:100%;height:100%;z-index:900;display:none;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(11,10,9,.45),rgba(5,4,3,.84));opacity:0;transition:opacity .45s}
.u3-ov.on{display:flex}.u3-ov.vis{opacity:1}
.u3-ov .pn{pointer-events:auto;width:min(340px,88vw);padding:28px 26px 22px;border-radius:22px;background:linear-gradient(#18160f,#0e0d0a);border:1px solid rgba(212,175,55,.42);box-shadow:0 1px 0 rgba(246,227,161,.1) inset,0 30px 80px rgba(0,0,0,.75),0 0 60px rgba(212,175,55,.08);text-align:center;transform:translateY(22px) scale(.96);transition:transform .55s cubic-bezier(.2,1.2,.3,1)}
.u3-ov.vis .pn{transform:none}
.u3-ov .k{font:600 11px/1 ${SANS};letter-spacing:.34em;color:#b8995a}
.u3-ov h2{margin:14px 0 0;font:400 34px/1.1 ${SERIF};color:#f4ecd8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.u3-ov h2.gd{background:linear-gradient(#fff4c8,#f6e3a1 30%,#d4af37 62%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent}
.u3-ov .rule{width:56px;height:1px;background:#d4af37;margin:16px auto 12px}
.u3-ov .ln{font:500 15px/1.6 ${SANS};color:#9a917f}
.u3-ov .wt{margin-top:16px;font:500 15px/1.4 ${SANS};color:#9a917f}
.u3-ov .bt{display:block;width:100%;height:48px;margin-top:12px;border-radius:14px;border:1px solid rgba(212,175,55,.28);background:linear-gradient(#2e2a23,#211e19);color:#efe6d2;font:600 16px/46px ${SANS};cursor:pointer;box-shadow:0 1px 0 rgba(255,255,255,.07) inset,0 3px 0 #0a0908}
.u3-ov .bt.pri{margin-top:20px;background:linear-gradient(#f6e3a1,#d4af37 55%,#b08d2c);color:#1a1408;border:0;box-shadow:0 1px 0 #fff6d0 inset,0 3px 0 #7a5f1c,0 10px 22px rgba(0,0,0,.45)}
.u3-ov .bt:active{transform:translateY(2px)}
.u3-fx{position:absolute;left:0;top:0;z-index:700;pointer-events:none;white-space:nowrap}
.u3-bn{font:800 var(--bf)/1 ${SERIF};letter-spacing:-.02em;color:#d4af37;text-shadow:0 .06em .2em rgba(0,0,0,.8)}
.u3-sub{font:600 var(--lf)/1 ${SANS};letter-spacing:.2em;text-transform:uppercase;color:#f6e3a1;text-shadow:0 2px 8px rgba(0,0,0,.8)}
.u3-ico{color:#f6e3a1;filter:drop-shadow(0 4px 10px rgba(0,0,0,.7))}
.u3-ico svg{display:block;width:100%;height:100%}
.u3-pt{position:absolute;left:0;top:0;z-index:720;pointer-events:none;background:linear-gradient(135deg,#fff8dc,#f6e3a1 28%,#d4af37 58%,#a8862c 82%,#e9cf7a);border-radius:1px;opacity:.95}
.u3-vg{position:absolute;left:0;top:0;width:100%;height:100%;z-index:600;pointer-events:none;background:radial-gradient(ellipse at 50% 40%,rgba(11,10,9,.18),rgba(5,4,3,.74) 78%)}
.u3-vg.win{background:radial-gradient(ellipse at 50% 40%,rgba(8,7,6,.6),rgba(5,4,3,.84) 80%)}
.u3-lb{position:absolute;z-index:690;pointer-events:none;border-radius:50%;background:radial-gradient(circle,rgba(255,244,200,.5) 0%,rgba(212,175,55,.2) 38%,rgba(212,175,55,0) 68%)}
.u3-ur{position:absolute;z-index:695;pointer-events:none;border-radius:50%;border:2px solid rgba(246,227,161,.9);box-shadow:0 0 18px rgba(212,175,55,.6),inset 0 0 18px rgba(212,175,55,.45)}
.u3-rays{position:absolute;z-index:650;pointer-events:none;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(246,227,161,.15) 0deg 2.2deg,rgba(246,227,161,0) 2.2deg 11deg);-webkit-mask-image:radial-gradient(circle,#000 12%,rgba(0,0,0,0) 68%);mask-image:radial-gradient(circle,#000 12%,rgba(0,0,0,0) 68%)}
.u3-rp{position:absolute;left:0;top:0;z-index:4;border-radius:50%;border:3px solid var(--gc);box-shadow:0 0 30px var(--gc),inset 0 0 30px var(--gc);pointer-events:none}
@media (prefers-reduced-motion:reduce){.u3-beam{transition:opacity .2s}.u3-wh .rg::after,.u3-ring>i,.u3-seat.on .halo,.u3-dk.glow{animation:none}.u3-wh .rg{transition:opacity .15s}.u3-ov .pn{transition:none}}
`;
let root = null, tl = null, awake = false, X = null, L = null, gen = 0, me = '';
const E = {};
let hand = [], pile = [], seats = new Map(), shown = null, vis = null, q = [], lastSig = '', blockUntil = 0, dealing = false, frames = 0;
let hov = null, press = null, phi = 0, vphi = 0, kSel = -1, pend = null, pendDraw = 0, pick = null, fan = null, keyN = 0, deckN = 0, nOpp = 0, port = false;
let snapS = null, snapQ = -1, overKey = null, overAt = 0, overBuilt = false, celebEnd = 0, wSel = -1, lastHud = '';
const timers = new Set(), temps = new Set();
const mk = (tag, cls, par) => { const e = document.createElement(tag); if (cls) e.className = cls; if (par) par.appendChild(e); return e; };
const tplC = {};
const icon = k => { let t = tplC[k]; if (!t) { const tp = document.createElement('template'); tp.innerHTML = SVG[k]; t = tplC[k] = tp.content.firstChild; } return t.cloneNode(true); };
function later(ms, fn) { const g = gen; if (!(ms > 0)) { fn(); return; } const id = setTimeout(() => { timers.delete(id); if (g === gen && awake) fn(); }, ms); timers.add(id); }

// ---- Posen: Mittelpunkt (x, y, z) in px, Drehungen in Grad, Skalierung ----
const P3 = (x, y, z, rx, rz, ry, s) => ({ x, y, z, rx, rz, ry, s });
const f1 = v => (Math.round(v * 10) / 10).toString(), f2 = v => (Math.round(v * 100) / 100).toString();
const TS = p => 'translate3d(' + f1(p.x - L.cw / 2) + 'px,' + f1(p.y - L.ch / 2) + 'px,' + f1(p.z) + 'px) rotateX(' + f2(p.rx) + 'deg) rotateZ(' + f2(p.rz) + 'deg) rotateY(' + f2(p.ry) + 'deg) scale(' + (Math.round(p.s * 1e4) / 1e4) + ')';
const same = (a, b) => a && b && Math.abs(a.x - b.x) < .3 && Math.abs(a.y - b.y) < .3 && Math.abs(a.z - b.z) < .3 && Math.abs(a.rx - b.rx) < .05 && Math.abs(a.rz - b.rz) < .05 && Math.abs(a.ry - b.ry) < .05 && Math.abs(a.s - b.s) < .001;
function stopA(el) { const a = el._a; el._a = null; if (a) { try { a.cancel(); } catch (e) {} } }
const curT = el => el._a && el._a.playState === 'running' ? getComputedStyle(el).transform : el.style.transform;
function place(el, p) { stopA(el); el._p = p; el.style.transform = TS(p); }
/* Bewegung von der aktuellen (ggf. laufenden) Lage zur Ziellage, optional über Zwischenposen; nur transform wird animiert */
function go(el, p, dur, o) {
  o = o || {}; const to = TS(p);
  if (!(dur > 0) || RM || !el.animate) { place(el, p); if (o.done) later(dur > 0 && !RM ? dur + (o.delay || 0) : 0, o.done); return null; }
  const from = o.from ? TS(o.from) : curT(el); stopA(el); el._p = p; el.style.transform = to;
  if (!from || from === 'none' || (from === to && !o.mid)) { if (o.done) later((o.delay || 0) + 1, o.done); return null; }
  const kf = [{ transform: from }]; (o.mid || []).forEach(m => kf.push({ transform: TS(m.p), offset: m.o })); kf.push({ transform: o.endP ? TS(o.endP) : to });
  const a = el.animate(kf, { duration: dur, delay: o.delay || 0, easing: o.ease || 'cubic-bezier(.22,.75,.25,1)', fill: 'backwards' });
  el._a = a; a.onfinish = () => { if (el._a === a) el._a = null; if (o.done) o.done(); };
  return a;
}
// ---- Projektion (für Treffer auf dem Fächer, ohne Flackern beim Anheben) ----
function proj(x, y, z) { const k = L.P / Math.max(1, L.P - z); return [L.ox + (x - L.ox) * k, L.oy + (y - L.oy) * k]; }
function quad(p, u0, v0) {
  const hw = L.cw * p.s / 2, hh = L.ch * p.s / 2, rx = p.rx * DEG, rz = p.rz * DEG, ry = p.ry * DEG, out = [];
  const pts = u0 === undefined ? [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]] : [[u0 * p.s, v0 * p.s]];
  for (const [u, v] of pts) {
    const x = u * Math.cos(ry), z = -u * Math.sin(ry), y = v;
    const x2 = x * Math.cos(rz) - y * Math.sin(rz), y2 = x * Math.sin(rz) + y * Math.cos(rz);
    const y3 = y2 * Math.cos(rx) - z * Math.sin(rx), z3 = y2 * Math.sin(rx) + z * Math.cos(rx);
    out.push(proj(p.x + x2, p.y + y3, p.z + z3));
  }
  return out;
}
function inQuad(px, py, Q) { let s = 0; for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4], c = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]); if (!c) continue; const g = c > 0 ? 1 : -1; if (!s) s = g; else if (g !== s) return false; } return true; }

// ---- Aufbau ----
function ensure() {
  if (root) return;
  mk('style', '', document.head).textContent = CSS;
  root = mk('div', 'u3', document.body); root.style.display = 'none';
  tl = mk('div', 'u3t', document.body); tl.style.display = 'none'; // Farbrad, Ergebnis und Effekte: eigene Ebene, immer über allen Karten
  E.tb = mk('div', 'u3-tb', root); E.glow = mk('div', 'u3-glow', root);
  E.beam = mk('div', 'u3-beam', root); E.ring = mk('div', 'u3-ring', root); mk('i', '', E.ring).appendChild(icon('RING'));
  E.dl = []; for (let i = 0; i < 12; i++) E.dl.push(mk('div', 'u3-dl' + (i ? '' : ' base'), root));
  E.dtop = cardEl(null); E.dtop.style.zIndex = 48;
  E.dk = mk('button', 'u3-dk', root); E.dk.type = 'button'; E.dk.setAttribute('aria-label', 'Karte ziehen');
  E.dkl = mk('div', 'u3-dkl', root); E.dkl.textContent = 'Ziehen';
  E.me = mk('div', 'u3-me', root); E.hz = mk('div', 'u3-hz', root);
  E.hud = mk('div', 'u3-hud', root); E.st = mk('div', 'u3-st', E.hud); E.lg = mk('div', 'u3-lg', E.hud);
  E.side = mk('div', 'u3-side', root);
  E.chip = mk('div', 'u3-chip', root); mk('i', '', E.chip); E.chipT = mk('span', '', E.chip);
  E.pass = mk('button', 'u3-btn', root); E.pass.type = 'button'; E.pass.textContent = 'Passen';
  E.uno = mk('button', 'u3-btn', root); E.uno.type = 'button'; E.uno.textContent = 'Letzte Karte!'; E.uno.setAttribute('aria-label', 'Letzte Karte ansagen');
  E.uno.addEventListener('click', () => { K.audio(); if (vis && vis.unoPending === me && !X.over) X.act({ k: 'uno' }); });
  buildWheel(); buildOver();
  E.dk.addEventListener('pointerdown', e => { e.preventDefault(); K.audio(); doDraw(); });
  E.pass.addEventListener('click', () => { K.audio(); doPass(); });
  E.hz.addEventListener('pointerdown', hzDown); E.hz.addEventListener('pointermove', hzMove);
  E.hz.addEventListener('pointerup', hzUp); E.hz.addEventListener('pointercancel', hzCancel);
  E.hz.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !press) setHov(null); });
  E.hz.addEventListener('wheel', e => { if (!fan || !fan.scroll) return; e.preventDefault(); phi = clamp(phi + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / fan.R, -fan.maxPhi, fan.maxPhi); layHand(0); }, { passive: false });
}
function cardEl(c) {
  const el = mk('div', 'uc', root); mk('div', 'f', el); mk('div', 'b u3-bk', el); el._c = undefined; setFace(el, c); return el;
}
function symInto(e, c, big) {
  const v = c[1], w = c[0] === 'X';
  if (w && (v === 'W' || v === 'K')) e.appendChild(icon('W'));
  else if (w && v === 'C') e.appendChild(icon('C'));
  else if (!w && (v === 'S' || v === 'V' || v === 'A' || v === 'F')) e.appendChild(icon(v));
  else { const pl = w ? '+' + v : { D: '+2', E: '+1', P: '+5' }[v], sp = mk('span', '', e); sp.textContent = pl || v; if (v === '6' || v === '9') e.classList.add('ul'); if (big && pl) e.classList.add('sm', w ? 'p4' : 'p2'); }
}
function setFace(el, c) {
  const fa = c && okc(c) ? F(c) : null; if (el._c === c && el._f === fa) return; el._c = c; el._f = fa; const f = el.firstChild; f.textContent = '';
  if (!fa) { f.className = 'f cN'; f.style.visibility = c ? '' : 'hidden'; return; }
  f.style.visibility = ''; f.className = 'f c' + fa[0] + (fa[0] === 'X' && (fa[1] === 'K' || fa[1] === 'C') ? ' xd' : '');
  mk('i', 'ov', f); symInto(mk('b', 'v', f), fa, true); symInto(mk('b', 'i t', f), fa, false); symInto(mk('b', 'i u', f), fa, false);
  el.setAttribute('data-c', fa);
}
/* Wende: jede sichtbare Karte dreht sich um die eigene Achse und zeigt danach die andere Seite */
function flipFace(el, delay) {
  later(delay, () => { const f = el.firstChild; if (!el.isConnected) return; if (RM || !f.animate) { setFace(el, el._c); return; }
    const a = f.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(90deg)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => { setFace(el, el._c); try { a.cancel(); } catch (e) {} f.animate([{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(0deg)' }], { duration: 230, easing: 'cubic-bezier(.2,.8,.3,1)' }); }; });
}
function setSide(sd, anim) {
  if (vside === sd) return; vside = sd; root.classList.toggle('dk', !!sd);
  const all = pile.map(p => p.el).concat(hand.map(e => e.el));
  all.forEach((el, i) => { if (anim) flipFace(el, D(i * 22)); else setFace(el, el._c); });
}

// ---- Layout ----
function layout() {
  const w = innerWidth, h = innerHeight;
  if (L && L.w === w && L.h === h && L.no === nOpp) return false;
  port = h > w * 1.08;
  const sc = w / K.W, top = Math.round(54 * sc);
  let cw = port ? Math.min(w * .2, h * .108) : Math.min(h * .135, w * .1); cw = Math.round(clamp(cw, 56, 150)); const ch = Math.round(cw * 1.5);
  const P = Math.round(Math.max(w, h) * 1.12), ox = w / 2, oy = Math.round(h * .46);
  const ht = 22, apexY = h - ch * .5 - Math.round(Math.max(8, h * .012)), R = ch * (w < 560 ? 5 : 3.4), axisY = h + ch * .1; // schmal: flacherer Bogen, damit 7 Karten ohne Blättern passen
  let mh = 30 * DEG; while (mh > 12 * DEG) { const cx = w / 2 - R * Math.sin(mh), ex = cx - cw / 2 * Math.cos(mh) - ch / 2 * Math.sin(mh); if (ex >= 6) break; mh -= DEG; }
  const bw = Math.round(clamp(cw * .36, 20, 46)), bh = Math.round(bw * 1.5), fs = Math.round(clamp(cw * .15, 11, 16));
  const tt = port ? 38 : 34, ps = port ? .86 : .82, pw = cw * ps, ph = ch * ps;
  // Tisch zwischen oberem Rand (Titel) und Hand; wird mit Perspektive so gesetzt, dass Ober-/Unterkante passen
  const yTop = top + bh * (port ? .55 : .7), yBot = apexY - ch * .5 + ch * .42;
  const pr = (y, z) => oy + (y - oy) * P / (P - z);
  let tcy = (yTop + yBot) / 2, TH = (yBot - yTop) / Math.cos(tt * DEG);
  for (let k = 0; k < 8; k++) { const hc = TH / 2 * Math.cos(tt * DEG), hs = TH / 2 * Math.sin(tt * DEG), a = pr(tcy - hc, -hs), b = pr(tcy + hc, hs); tcy += ((yTop - a) + (yBot - b)) / 2; TH *= (yBot - yTop) / Math.max(1, b - a); }
  const TW = port ? w * .97 : Math.min(w * .8, (yBot - yTop) * 2.9), rim = Math.round(clamp(Math.min(w, h) * .011, 5, 12));
  const pileY = yTop + (yBot - yTop) * (port ? .43 : .42), gap = pw * .62 + Math.max(10, pw * .12);
  L = { w, h, no: nOpp, sc, top, cw, ch, P, ox, oy, ht, apexY, R, axisY, mh, bw, bh, fs, tt, ps, pw, ph, tcy, TH, TW, rim, pileY, gap, deckX: w / 2 - gap, discX: w / 2 + gap, yTop, yBot };
  const S = root.style, V = (k, v) => { S.setProperty(k, v); tl.style.setProperty(k, v); };
  V('--cw', cw + 'px'); V('--ch', ch + 'px'); V('--bw', bw + 'px'); V('--bh', bh + 'px'); V('--fs', fs + 'px');
  V('--sf', Math.round(clamp(cw * .25, 18, 30)) + 'px'); V('--lf', Math.round(clamp(cw * .14, 11, 15)) + 'px');
  V('--lg', Math.round(TW * .1) + 'px'); V('--bf', Math.round(clamp(cw * .7, 44, 96)) + 'px');
  S.perspective = tl.style.perspective = P + 'px'; S.perspectiveOrigin = tl.style.perspectiveOrigin = ox + 'px ' + oy + 'px';
  // Tisch
  const tb = E.tb.style; tb.width = Math.round(TW) + 'px'; tb.height = Math.round(TH) + 'px'; tb.borderWidth = rim + 'px'; tb.borderRadius = Math.round(Math.min(TW, TH) / 2) + 'px';
  tb.transform = 'translate3d(' + f1(w / 2 - TW / 2) + 'px,' + f1(tcy - TH / 2) + 'px,0) rotateX(' + tt + 'deg)';
  const gw = pw * 2.6, gz = (pileY - tcy) * Math.tan(tt * DEG);
  E.glow.style.width = E.glow.style.height = Math.round(gw) + 'px';
  E.glow.style.transform = 'translate3d(' + f1(L.discX - gw / 2) + 'px,' + f1(pileY - gw / 2) + 'px,' + f1(gz) + 'px) rotateX(' + tt + 'deg)';
  const bl = Math.max(TW, TH) * .62, bz = (pileY - tcy) * Math.tan(tt * DEG); Object.assign(E.beam.style, { width: Math.round(bl * .72) + 'px', height: Math.round(bl) + 'px' }); L.bmT = 'translate3d(' + f1(w / 2 - bl * .36) + 'px,' + f1(pileY - bl) + 'px,' + f1(bz) + 'px) rotateX(' + tt + 'deg)'; E.beam.style.transform = L.bmT + ' rotateZ(' + f1(bmA) + 'deg)';
  const rr = gap + pw * .95; E.ring.style.width = E.ring.style.height = Math.round(rr * 2) + 'px';
  E.ring.style.transform = 'translate3d(' + f1(w / 2 - rr) + 'px,' + f1(pileY - rr) + 'px,' + f1(gz) + 'px) rotateX(' + tt + 'deg) scale(1,.62)';
  // Hand-Bereich, Statuszeile, Knöpfe
  E.hz.style.top = Math.round(apexY - ch * .5 - ch * .42) + 'px';
  E.me.style.top = Math.round(apexY - ch * .9) + 'px';
  const pb = proj(L.discX, pileY + ph * Math.cos(tt * DEG) / 2, gz + ph / 2 * Math.sin(tt * DEG))[1];
  L.stY = Math.round(pb + Math.max(14, ch * .14)); E.hud.style.top = L.stY + 'px';
  L.passY = L.stY + Math.round(clamp(cw * .25, 18, 30) * 1.15 + clamp(cw * .14, 11, 15) * 1.7 + 12);
  E.pass.style.left = Math.round(w / 2) + 'px'; E.pass.style.top = L.passY + 'px';
  E.uno.style.left = Math.round(w / 2) + 'px'; E.uno.style.top = L.passY + 'px';
  E.side.style.left = Math.round(L.deckX) + 'px'; E.side.style.top = Math.round(proj(L.deckX, pileY - ph * Math.cos(tt * DEG) / 2, gz)[1] - clamp(cw * .14, 11, 15) * 2.4) + 'px';
  seatSlots();
  return true;
}
/* Sitzplätze: im Uhrzeigersinn ab meiner Linken (0° = ich unten, 90° = links, 180° = oben) */
function seatSlots() {
  const n = nOpp, A = port ? [[], [180], [146, 214], [124, 180, 236], [116, 157, 203, 244], [110, 145, 180, 215, 250]] : [[], [180], [128, 232], [98, 180, 262], [96, 148, 212, 264], [94, 136, 180, 224, 266]];
  const ang = A[Math.min(5, n)] || [], w = L.w, cx = w / 2, cyp = (L.yTop + L.yBot) / 2, rx = port ? w * .4 : L.TW * .5 + L.bw * .2, ry = (L.yBot - L.yTop) * .5;
  L.slots = ang.map(t => { const a = t * DEG; let x = cx - rx * Math.sin(a), y = cyp + ry * Math.cos(a) - (port ? 0 : L.bh * .15);
    x = clamp(x, L.bw * 1.9, w - L.bw * 1.9); y = Math.max(y, L.top + L.bh * .72); if (port) y = Math.min(y, L.pileY - L.ph * .6 - L.bh); return { x, y }; });
  const minDx = L.slots.length > 1 ? Math.min(...L.slots.slice(1).map((s, i) => Math.hypot(s.x - L.slots[i].x, s.y - L.slots[i].y))) : w;
  root.style.setProperty('--nw', Math.round(clamp(minDx - L.fs * 3.4, 36, 150)) + 'px');
}

// ---- Stapel ----
const onTable = (x, y, k) => { const t = L.tt * DEG; return { x, y: y - k * Math.sin(t), z: (y - L.tcy) * Math.tan(t) + k * Math.cos(t) }; };
const deckTh = () => clamp(deckN * .26, 1.5, 21); // Stapel schrumpft sichtbar mit jeder gezogenen Karte
function deckPose(extra) { const o = onTable(L.deckX, L.pileY, deckTh() + (extra || 0)); return P3(o.x, o.y, o.z, L.tt, 0, 180, L.ps); }
function pilePose(k, rz, ox, oy) { const o = onTable(L.discX + ox, L.pileY + oy, 1 + k * .9); return P3(o.x, o.y, o.z, L.tt, rz, 0, L.ps); }
function updDeck() {
  const th = deckTh(), n = deckN > 0 ? Math.max(1, Math.min(12, Math.ceil(th / 1.75))) : 0;
  E.dl.forEach((el, i) => { if (i >= n) { el.style.display = 'none'; return; } el.style.display = ''; const o = onTable(L.deckX, L.pileY, i * th / n); el.style.transform = 'translate3d(' + f1(o.x - L.cw / 2) + 'px,' + f1(o.y - L.ch / 2) + 'px,' + f1(o.z) + 'px) rotateX(' + L.tt + 'deg) scale(' + L.ps + ')'; });
  E.dtop.style.display = deckN > 0 ? '' : 'none'; place(E.dtop, deckPose());
  const Q = quad(deckPose()), xs = Q.map(p => p[0]), ys = Q.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  Object.assign(E.dk.style, { left: Math.round(x0 - 6) + 'px', top: Math.round(y0 - 6) + 'px', width: Math.round(Math.max(...xs) - x0 + 12) + 'px', height: Math.round(Math.max(...ys) - y0 + 16) + 'px' });
  E.dkl.style.left = Math.round(L.deckX) + 'px'; E.dkl.style.top = Math.round(Math.max(...ys) + 16) + 'px';
}
function pileZ() { pile.forEach((p, k) => { p.el.style.zIndex = 60 + k; }); }
function trimPile() { while (pile.length > 7) { const p = pile.shift(); stopA(p.el); p.el.remove(); } }
function toPile(el, c, from, dur, delay, flip) {
  const k = pile.length, land = rnd(-24, 24), ox = rnd(-.06, .06) * L.cw, oy = rnd(-.04, .04) * L.ch, end = pilePose(k, land, ox, oy);
  const dir = Math.random() < .5 ? -1 : 1; let endRz = land; while ((endRz - from.rz) * dir < 200) endRz += 360 * dir;
  const mid = P3((from.x + end.x) / 2, (from.y + end.y) / 2 - L.ch * .55, Math.max(from.z, end.z) + L.ch * 1.15, (from.rx + end.rx) / 2, (from.rz + endRz) / 2, flip ? 90 : 0, Math.max(from.s, end.s) * 1.08);
  el.style.zIndex = 450; setFace(el, c);
  const e = { c, el, rz: land, ox, oy }; pile.push(e);
  go(el, end, dur, { from, mid: [{ p: mid, o: .48 }], endP: Object.assign({}, end, { rz: endRz }), delay, ease: 'cubic-bezier(.33,.55,.3,1)', done: () => { pileZ(); trimPile(); } });
  if (!(dur > 0) || RM) { pileZ(); trimPile(); }
  return e;
}

// ---- Sitzplätze der Gegner ----
function seatOf(id) { return seats.get(id); }
function buildSeats(sn, counts) {
  seats.forEach(s => s.el.remove()); seats = new Map();
  oppOf(sn).forEach((id, i) => {
    const el = mk('div', 'u3-seat', root), halo = mk('i', 'halo', el), fanE = mk('div', 'fan', el), lab = mk('div', 'lab', el), pl = mk('span', 'pl', lab);
    const nm = mk('span', 'nm', pl), un = mk('b', 'un', pl), ct = mk('b', 'ct', pl); un.textContent = 'Letzte';
    nm.textContent = String(X.nm(id) || '?').slice(0, 24);
    const s = { id, el, halo, fan: fanE, lab, nm, ct, n: -1, backs: [], i, x: 0, y: 0 }; seats.set(id, s); posSeat(s);
    setSeatN(s, counts ? sn.cnt[sn.order.indexOf(id)] || 0 : 0);
  });
}
function posSeat(s) {
  const sl = L.slots[s.i] || { x: L.w / 2, y: L.top + L.bh }; s.x = sl.x; s.y = sl.y;
  s.el.style.transform = 'translate(' + f1(s.x) + 'px,' + f1(s.y) + 'px)';
  Object.assign(s.halo.style, { left: -L.bw * 2.4 + 'px', top: -L.bh * 1.25 + 'px', width: L.bw * 4.8 + 'px', height: L.bh * 2.7 + 'px' });
  s.lab.style.top = Math.round(L.bh * .62 + 6) + 'px';
}
function setSeatN(s, n) {
  n = Math.max(0, n | 0); if (s.n === n) return; s.n = n; s.ct.textContent = String(n); s.el.classList.toggle('one', n === 1);
  const m = Math.min(n, 9); while (s.backs.length < m) s.backs.push(mk('div', 'u3-sb u3-bk', s.fan)); while (s.backs.length > m) s.backs.pop().remove();
  const step = m > 1 ? Math.min(11, 64 / (m - 1)) : 0;
  s.backs.forEach((b, i) => { b.style.transform = 'rotate(' + f1((i - (m - 1) / 2) * step) + 'deg)'; });
}
const seatPose = id => { const s = seatOf(id); return s ? P3(s.x, s.y, 0, 0, 0, 180, L.bw / L.cw) : P3(L.w / 2, L.top, 0, 0, 0, 180, .3); };
function oppOf(sn) { const n = sn.order.length, mi = sn.order.indexOf(me); if (mi < 0) return sn.order.slice(); const o = []; for (let k = 1; k < n; k++) o.push(sn.order[(mi + k) % n]); return o; }

// ---- Hand (Fächer) ----
function fanCalc(n) {
  const R = L.R, spPref = L.cw * .64, spMin = 44; let sp = n > 1 ? Math.min(spPref, 2 * L.mh * R / (n - 1)) : 0, scroll = false;
  if (n > 1 && sp < spMin) { sp = spMin; scroll = true; }
  const d = sp / R, half = (n - 1) * d / 2, maxPhi = scroll ? Math.max(0, half - L.mh + d * .35) : 0;
  phi = clamp(phi, -maxPhi, maxPhi);
  fan = { n, R, d, sp, scroll, maxPhi, pivotY: L.apexY + R };
}
function rawAng(i) { return (i - (fan.n - 1) / 2) * fan.d - phi; }
const hiddenAt = i => fan.scroll && Math.abs(rawAng(i)) > L.mh + 1e-4;
function angOf(i) { let a = rawAng(i); if (fan.scroll && Math.abs(a) > L.mh) { const ex = Math.min(Math.abs(a) - L.mh, fan.d * 6); a = Math.sign(a) * (L.mh + ex * .14); } return a; }
function handPose(i, mode, off) {
  const a = angOf(i) + (off || 0), lift = [0, L.ch * .07, L.ch * .3, L.ch * .44][mode], zl = [0, 6, 70, 110][mode], s = [1, 1, 1.1, 1.13][mode], straight = mode >= 2 ? .75 : 1;
  const r = fan.R + lift, xp = L.w / 2 + r * Math.sin(a), yp = fan.pivotY - r * Math.cos(a), d = L.axisY - yp, t = L.ht * DEG;
  return P3(xp, L.axisY - d * Math.cos(t), -d * Math.sin(t) + zl, L.ht * (mode >= 2 ? .45 : 1), a / DEG * straight, 0, s);
}
const handZ = i => fan.scroll && rawAng(i) > L.mh + 1e-4 ? 190 - i : 200 + i;
function myTurn() { const s = vis; return !!(s && X && s.order[s.cur] === me && !s.winner && !X.over); }
const playable = e => !!(vis && okSn(vis, e.c) && (!vis.drew || e.c === vis.drawn));
const baseMode = e => myTurn() && playable(e) ? 1 : 0;
function modeOf(e) { if ((pend && pend.k === e.k) || (pick && pick.k === e.k)) return 3; if (hov === e.k) return 2; return baseMode(e); }
/* Fächer öffnet sich unter dem Finger: Nachbarn weichen zur Seite, nach außen abklingend (nur Anzeige, Treffer bleiben auf den Ruhelagen) */
function spreadOf(i, hi) { if (hi < 0 || i === hi || !fan || fan.n < 3) return 0; const k = clamp((L.cw * 1.02 - fan.sp) / L.cw, 0, .62) * L.cw / fan.R, d = Math.abs(i - hi); return Math.sign(i - hi) * k * .72 * Math.exp(-(d - 1) * .75); }
function layHand(dur) {
  fanCalc(hand.length); const mt = myTurn(), hi = hov ? hand.findIndex(e => e.k === hov) : -1;
  hand.forEach((e, i) => {
    e.i = i; const z = hov === e.k || (pend && pend.k === e.k) || (pick && pick.k === e.k) ? 330 : handZ(i); e.el.style.zIndex = z;
    const pl = playable(e); e.el.classList.toggle('dim', mt && !pl); e.el.classList.toggle('ok', mt && pl);
    if (e.fly || e.drag) return; const p = handPose(i, modeOf(e), spreadOf(i, hi)); if (!same(e.el._p, p)) go(e.el, p, dur);
  });
}
function setHov(k) { if (hov === k) return; hov = k; layHand(D(150)); E.hz.style.cursor = k && myTurn() && hand.some(e => e.k === k && playable(e)) ? 'pointer' : ''; }
function edgeHit(x, y) { if (!fan || !fan.scroll) return 0; for (let i = 0; i < hand.length; i++) if (hiddenAt(i) && !hand[i].fly && inQuad(x, y, quad(handPose(i, 0)))) return Math.sign(rawAng(i)); return 0; }
/* Treffer über die Ruhelagen (wandern beim Anheben nicht mit, daher kein Flackern), danach die angehobene Karte selbst */
function hitHand(x, y) {
  if (!fan || !hand.length) return null;
  const ord = hand.map((e, i) => i).sort((a, b) => handZ(b) - handZ(a));
  for (const i of ord) { const e = hand[i]; if (e.fly || hiddenAt(i)) continue; if (inQuad(x, y, quad(handPose(i, baseMode(e))))) return e; }
  const hv = hand.find(e => e.k === hov); if (hv && !hv.fly && inQuad(x, y, quad(handPose(hv.i, modeOf(hv))))) return hv;
  return null;
}
function diffHand(mine) {
  const pool = new Map(); hand.forEach(e => { const a = pool.get(e.c); if (a) a.push(e); else pool.set(e.c, [e]); });
  pool.forEach(a => a.sort((x, y) => (pend && x.k === pend.k ? 1 : 0) - (pend && y.k === pend.k ? 1 : 0)));
  const keep = [], add = []; mine.forEach(c => { const a = pool.get(c); if (a && a.length) keep.push(a.shift()); else add.push({ k: ++keyN, c, el: null }); });
  const gone = []; pool.forEach(a => a.forEach(e => gone.push(e))); return { keep, add, gone };
}
const sortHand = () => hand.sort((a, b) => sortKey(a.c) - sortKey(b.c) || a.k - b.k);
function ensureVisible(e) { if (!fan || !fan.scroll) return; const a = rawAng(hand.indexOf(e)); if (Math.abs(a) > L.mh - fan.d * .5) { phi = clamp(phi + a - Math.sign(a) * (L.mh - fan.d * .8), -fan.maxPhi, fan.maxPhi); } }

// ---- Eingaben ----
const canAct = () => awake && !dealing && !q.length && vis === shown && myTurn() && !pend && !pick && !X.over;
function hzDown(e) {
  K.audio(); if (!awake || X.over || pick) return; e.preventDefault();
  try { E.hz.setPointerCapture(e.pointerId); } catch (x) {}
  const h = hitHand(e.clientX, e.clientY), t = performance.now();
  press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: t, k: h ? h.k : null, mode: 'tap', type: e.pointerType, phi0: phi, lx: e.clientX, lt: t, v: 0 }; vphi = 0;
  setHov(press.k);
}
function hzMove(e) {
  if (!press || e.pointerId !== press.id) { if (e.pointerType === 'mouse' && awake && !pick && !X.over && !dealing) { const h = hitHand(e.clientX, e.clientY); setHov(h ? h.k : null); } return; }
  const dx = e.clientX - press.x0, dy = e.clientY - press.y0, t = performance.now();
  if (press.mode === 'tap') {
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.1) press.mode = fan && fan.scroll ? 'scroll' : 'scrub';
    else if (dy < -16 && Math.abs(dy) > Math.abs(dx) && press.k && canAct()) { press.mode = 'drag'; const de = hand.find(x => x.k === press.k); if (de) { de.drag = true; press.base = handPose(de.i, 2); } }
  }
  if (press.mode === 'scroll') { phi = clamp(press.phi0 - dx / fan.R, -fan.maxPhi, fan.maxPhi); const dt = Math.max(1, t - press.lt); press.v = -(e.clientX - press.lx) / fan.R / dt; press.lx = e.clientX; press.lt = t; const h = hitHand(e.clientX, e.clientY); hov = h ? h.k : null; layHand(0); }
  else if (press.mode === 'scrub') { const h = hitHand(e.clientX, e.clientY); setHov(h ? h.k : null); press.k = h ? h.k : null; }
  else if (press.mode === 'drag') { const de = hand.find(x => x.k === press.k); if (de && press.base) { const b = press.base; place(de.el, P3(b.x + dx, b.y + dy, b.z + 40 + Math.min(80, -dy * .3), b.rx * .6, b.rz * .6, 0, b.s * 1.04)); } }
}
function hzUp(e) {
  if (!press || e.pointerId !== press.id) return; const p = press; press = null; const t = performance.now();
  if (p.mode === 'tap' && p.k) { if (p.type === 'mouse' || t - p.t0 < 600) tryPlay(p.k); else if (p.type !== 'mouse') setHov(null); }
  else if (p.mode === 'tap' && fan && fan.scroll) { const sg = edgeHit(e.clientX, e.clientY); if (sg) { phi = clamp(phi + sg * L.mh * .7, -fan.maxPhi, fan.maxPhi); vphi = 0; layHand(D(320)); } } // Tipp auf den gestauchten Rand blättert
  else if (p.mode === 'drag') { const de = hand.find(x => x.k === p.k); if (de) de.drag = false; if (de && e.clientY < L.apexY - L.ch * .75) tryPlay(p.k); else { layHand(D(220)); } }
  else if (p.mode === 'scroll') { vphi = RM || t - p.lt > 90 ? 0 : clamp(p.v, -.003, .003); } // Schwung in rad/ms
  if (p.type !== 'mouse' && !(pend || pick)) setHov(null);
}
function hzCancel() { if (!press) return; const de = hand.find(x => x.k === press.k); if (de) de.drag = false; press = null; setHov(null); layHand(D(200)); }
function shake(e) { SND.no(); const p = e.el._p; if (!p || RM || e.fly) return; const a = Object.assign({}, p, { rz: p.rz + 4 }), b = Object.assign({}, p, { rz: p.rz - 4 }); go(e.el, p, 300, { from: p, mid: [{ p: a, o: .25 }, { p: b, o: .6 }], ease: 'linear' }); }
function whyNot() { // Klartext, warum die Karte nicht passt
  const s = vis, t = F(s.top), c = NAME[s.color]; if (s.drew) return 'Nur die gezogene Karte – oder passen'; if (s.stack) return t === 'X4' ? 'Nur +4 kontert' : 'Nur +2 oder +4 kontert';
  return 'Passt nicht: ' + c + (t[0] === 'X' ? '' : ' oder ' + ({ S: 'Aussetzen', V: 'Richtungswechsel', D: '+2', E: '+1', P: '+5', A: 'Alle aussetzen', F: 'Wende' }[t[1]] || t[1])) + ' ist gefragt';
}
function tryPlay(k) {
  const e = hand.find(x => x.k === k); if (!e) return;
  if (!canAct()) { if (vis && !myTurn()) { shake(e); if (!vis.winner && !dealing) hint('Du bist noch nicht dran'); } else layHand(D(200)); return; }
  if (!playable(e)) { shake(e); hint(whyNot()); layHand(D(200)); return; }
  if (F(e.c)[0] === 'X') { openWheel(e); return; }
  pend = { k: e.k, t: performance.now() }; hov = null; layHand(D(160)); X.act({ k: 'play', c: e.c });
}
function doDraw() { if (!canAct() || vis.drew || pendDraw) return; pendDraw = performance.now(); const p = deckPose(6); go(E.dtop, p, D(140)); X.act({ k: 'draw' }); }
function doPass() { if (!canAct() || !vis.drew) return; E.pass.classList.remove('on'); X.act({ k: 'pass' }); }

// ---- Farbwahl-Rad ----
function buildWheel() {
  const w = E.wh = mk('div', 'u3-wh', tl); w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Farbe wählen');
  const bd = mk('div', 'bd', w); bd.addEventListener('pointerdown', e => { e.preventDefault(); closeWheel(); });
  const rg = E.rg = mk('div', 'rg', w); E.seg = {};
  E.segs = [0, 1, 2, 3].map(i => { const b = mk('button', 'sg q' + i, rg); b.type = 'button'; b._sp = mk('span', '', b);
    b.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') b.classList.add('hv'); }); b.addEventListener('pointerleave', () => b.classList.remove('hv'));
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.classList.add('hv'); }); b.addEventListener('click', () => chooseColor(b._c)); return b; });
  setWheel();
  const hub = mk('div', 'hub', rg); mk('b', '', hub).textContent = 'Farbe'; mk('i', '', hub).textContent = 'wählen';
  hub.addEventListener('pointerdown', e => e.preventDefault());
}
const wheelPal = () => (vside ? 'PTOL' : 'RYGB').split('');
function setWheel() { E.seg = {}; wheelPal().forEach((c, i) => { E.rg.style.setProperty('--w' + i, JW[c]); const b = E.segs[i]; b._c = c; b.className = 'sg q' + i + ' c' + c; b.setAttribute('aria-label', NAME[c]); b._sp.textContent = NAME[c]; E.seg[c] = b; }); }
function openWheel(e) {
  setWheel();
  pick = e; hov = null; wSel = -1; layHand(D(200));
  const wd = Math.round(clamp(Math.min(L.w * .74, L.h * .42), 220, 400)); E.wh.style.setProperty('--wd', wd + 'px'); E.rg.style.top = Math.round(clamp(L.h * .42, wd / 2 + 20, L.h - wd / 2 - L.ch * .5)) + 'px';
  Object.values(E.seg).forEach(b => b.classList.remove('hv'));
  E.wh.classList.add('on'); void E.wh.offsetWidth; E.wh.classList.add('vis'); SND.draw();
}
function closeWheel(keep) { if (!E.wh || !E.wh.classList.contains('on')) { pick = null; return; } E.wh.classList.remove('vis'); const g = gen; setTimeout(() => { if (g === gen && !pick) E.wh.classList.remove('on'); }, RM ? 0 : 260); if (!keep) { pick = null; layHand(D(220)); } }
function chooseColor(c) {
  const e = pick; if (!e || !COLV(c)) return; pick = null; closeWheel(true);
  if (!canAct() || !hand.includes(e)) { layHand(D(200)); return; }
  pend = { k: e.k, t: performance.now() }; layHand(D(120)); X.act({ k: 'play', c: e.c, col: c });
}
const COLV = c => typeof c === 'string' && c.length === 1 && wheelPal().includes(c);

// ---- Ergebnis-Fenster ----
function buildOver() {
  const o = E.ov = mk('div', 'u3-ov', tl); o.setAttribute('role', 'dialog');
  const pn = E.ovp = mk('div', 'pn', o); mk('div', 'k', pn).textContent = 'LUX.ARCADE';
  E.ovt = mk('h2', '', pn); mk('div', 'rule', pn); E.ovl = mk('div', 'ln', pn); E.ovb = mk('div', '', pn);
}
function showOver(r) {
  const w = r.winner, nm = w === me ? 'Gewonnen' : w ? String(X.nm(w) || '?').slice(0, 18) + ' gewinnt' : 'Unentschieden';
  E.ovt.textContent = nm; E.ovt.className = w === me ? 'gd' : '';
  E.ovl.textContent = ''; (Array.isArray(r.lines) ? r.lines : []).forEach(l => { mk('div', '', E.ovl).textContent = String(l).slice(0, 60); });
  if (r.startedAt) { const sec = Math.max(0, Math.round((performance.now() - r.startedAt) / 1000)); const d = mk('div', '', E.ovl); d.textContent = 'Spielzeit: ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  let rw = null; try { if (window.LuxProgress && LuxProgress.lastReward && LuxProgress.lastReward.game === 'uno' && Date.now() - LuxProgress.lastReward.at < 20000) rw = LuxProgress.lastReward; } catch (e) {}
  if (rw) { const d = mk('div', '', E.ovl); d.textContent = '+' + rw.gain + ' XP' + (rw.laurels ? ' · +' + rw.laurels + (rw.laurels === 1 ? ' Lorbeer' : ' Lorbeeren') : ''); }
  E.ovb.textContent = ''; const c = X.ctl || {};
  const b = (label, fn, pri) => { const bt = mk('button', 'bt' + (pri ? ' pri' : ''), E.ovb); bt.type = 'button'; bt.textContent = label; bt.addEventListener('click', () => { K.audio(); hideOver(); if (fn) fn(); }); return bt; };
  const back = () => { if (c.leave) c.leave(); location.href = 'games.html'; };
  if (X.isHost) { b('Nochmal spielen', c.again, true); if (X.net) b('Zur Lobby', c.lobby); b('Zurück zu den Spielen', back); }
  else { b('Nochmal spielen', () => { if (c.rematch) c.rematch(); }, true); b('Zurück zu den Spielen', back); }
  E.ov.classList.add('on'); void E.ov.offsetWidth; E.ov.classList.add('vis'); overBuilt = true;
}
function hideOver() { if (!E.ov) return; E.ov.classList.remove('vis', 'on'); overBuilt = false; }

// ---- Effekte ----
function fxEl(cls, x, y, z, par) { const el = mk('div', 'u3-fx ' + (cls || ''), par || tl); if (z) el.style.zIndex = z; el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; temps.add(el); return el; }
function drop(el) { temps.delete(el); stopA(el); el.remove(); }
function anim(el, kf, dur, o) { if (RM || !el.animate) { later(o && o.keep ? 0 : Math.min(dur, 900), () => drop(el)); return; } const a = el.animate(kf, Object.assign({ duration: dur, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }, o || {})); a.onfinish = () => drop(el); }
function banner(text, x, y, sub, big, dur) {
  const el = fxEl('', x, y, 710); el.style.transform = 'translate(-50%,-50%)'; el.style.textAlign = 'center';
  const t = mk('div', 'u3-bn', el); t.textContent = text; if (big) t.style.fontSize = 'calc(var(--bf) * ' + big + ')';
  if (sub) { const s = mk('div', 'u3-sub', el); s.textContent = sub; s.style.marginTop = '.5em'; }
  const hw = el.offsetWidth / 2 + 10; if (hw * 2 < L.w) el.style.left = Math.round(clamp(x, hw, L.w - hw)) + 'px'; // Schriftzug nie über den Rand
  anim(el, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.55)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.08)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .7 }, { opacity: 0, transform: 'translate(-50%,-62%) scale(1.02)' }], dur || 1350);
}
function iconFx(kind, x, y, size, spin) {
  const el = fxEl('u3-ico', x - size / 2, y - size / 2, 705); el.style.width = el.style.height = size + 'px'; el.appendChild(icon(kind));
  anim(el, [{ opacity: 0, transform: 'scale(1.9) rotate(' + (spin ? -120 : -20) + 'deg)' }, { opacity: 1, transform: 'scale(1) rotate(0deg)', offset: .3 }, { opacity: 1, transform: 'scale(1) rotate(0deg)', offset: .72 }, { opacity: 0, transform: 'scale(.86) rotate(' + (spin ? 60 : 0) + 'deg)' }], 1100);
}
function ripple(col, x, y, r) {
  const el = fxEl('u3-rp', x - r, y - r, 5, root); el.style.width = el.style.height = r * 2 + 'px'; el.style.setProperty('--gc', col); el.className = 'u3-rp';
  const t = 'rotateX(' + L.tt + 'deg)'; anim(el, [{ opacity: .95, transform: t + ' scale(.25)' }, { opacity: 0, transform: t + ' scale(1.5)' }], 900, { easing: 'cubic-bezier(.1,.7,.3,1)' });
}
/* Blattgold: Partikel fliegen auf, werden gebremst und trudeln flatternd herab (vorab berechnete Bahn, nur transform/opacity) */
function goldLeaf(cx, cy, n, spread, life, delay) {
  if (RM || !document.body.animate) return; n = Math.min(n, 90);
  for (let i = 0; i < n; i++) {
    const el = mk('i', 'u3-pt', tl), w = rnd(4, 9.5), h = w * rnd(.55, 1.35); temps.add(el); el.style.width = f1(w) + 'px'; el.style.height = f1(h) + 'px';
    const an = rnd(-172, -8) * DEG, sp = rnd(.3, 1) * spread * 2.6, vx = Math.cos(an) * sp, vy = Math.sin(an) * sp, vt = rnd(55, 125), k = 2.6, sw = rnd(5, 20), om = rnd(3, 7), ph = rnd(0, 6.3), x0 = cx + Math.cos(an) * spread * rnd(0, .22), y0 = cy + Math.sin(an) * spread * rnd(0, .12);
    const rx0 = rnd(0, 360), wx = rnd(-600, 600), wy = rnd(-720, 720), rz = rnd(0, 360), sec = life * rnd(.75, 1.2) / 1000;
    const kf = [0, .05, .13, .25, .4, .56, .74, 1].map(f => { const t = f * sec, e = (1 - Math.exp(-k * t)) / k, x = x0 + vx * e + sw * Math.sin(om * t + ph) * Math.min(1, t * 2), y = y0 + vy * e + vt * t;
      return { offset: f, opacity: f < .7 ? 1 : (1 - f) / .3, transform: 'translate3d(' + f1(x - w / 2) + 'px,' + f1(y - h / 2) + 'px,0) rotateZ(' + f1(rz) + 'deg) rotateX(' + f1(rx0 + wx * f) + 'deg) rotateY(' + f1(wy * f) + 'deg) scale(' + (f ? 1 : .3) + ')' }; });
    const a = el.animate(kf, { duration: sec * 1000, delay: (delay || 0) + rnd(0, 150), easing: 'linear', fill: 'both' }); a.onfinish = () => drop(el);
  }
}
function layer(cls, x, y, size) { const el = mk('div', cls, tl); temps.add(el); if (size) { el.style.width = el.style.height = Math.round(size) + 'px'; el.style.left = Math.round(x - size / 2) + 'px'; el.style.top = Math.round(y - size / 2) + 'px'; } return el; }
/* x/y: Mitte des Platzes (Fächer), by: Höhe für Schriftzüge unterhalb des Namens bzw. über der eigenen Hand */
function seatXY(id) { if (id === me) return { x: L.w / 2, y: L.apexY - L.ch * .75, by: L.apexY - L.ch * .95 }; const s = seatOf(id); return s ? { x: s.x, y: s.y, by: s.y + L.bh * .62 + L.fs * 2.6 + 14 } : { x: L.w / 2, y: L.pileY, by: L.pileY }; }
const bY = (id, by, big) => id === me ? by : by + clamp(L.cw * .7, 44, 96) * big * .5 - L.fs * .7 - 4; // Schriftzug beginnt unter dem Namensschild
function landFx(P, N) {
  const c = FAt(P.side, N.top), w = c[0] === 'X', v = c[1], n = N.order.length, nx = P.order[(P.cur + P.dir + n * 4) % n];
  const sx = L.discX, sy = L.pileY;
  if (N.side !== P.side) { setSide(N.side, true); banner(N.side ? 'Nachtseite' : 'Tagseite', L.w / 2, sy - L.ph * .95, 'Alles wendet', .42, 1600); SND.flip(); }
  setGlow(N.color, true);
  if (w) ripple(JW[N.color], sx, sy, L.pw * 1.4);
  const pen = w ? (v === '4' ? 4 : v === '2' ? 2 : 0) : { D: 2, E: 1, P: 5 }[v] || 0;
  if (!w && (v === 'S' || (v === 'V' && n === 2))) { const p = seatXY(nx); iconFx('S', p.x, p.y, L.cw * .9); later(D(120), () => banner('Aussetzen', p.x, bY(nx, p.by, .42), '', .42)); SND.hit(); }
  if (!w && v === 'A') { iconFx('A', L.w / 2, sy, L.cw * 1.15); banner('Alle aussetzen', L.w / 2, sy - L.ph * .95, P.order[P.cur] === me ? 'Du bist nochmal dran' : '', .4); SND.hit(); }
  if (!w && v === 'V') { iconFx('V', L.w / 2, sy, L.cw * 1.15, true); E.ring.classList.toggle('ccw', N.dir < 0); if (n > 2) banner('Richtungswechsel', L.w / 2, sy - L.ph * .95, '', .36); SND.hit(); }
  if (pen) { const p = seatXY(nx), stk = N.stack > 0; banner('+' + (stk ? N.stack : pen), p.x, bY(nx, p.by, .8), nx === me ? (stk ? 'Kontern oder ziehen' : 'Du ziehst') : '', .8); SND.hit(); }
  if (w && v === 'C') { const p = seatXY(nx); banner('Bis ' + NAME[N.color], p.x, bY(nx, p.by, .5), nx === me ? 'Du ziehst' : 'zieht', .5); SND.hit(); }
  if (N.sw) { banner(N.sw[0] === '*' ? 'Hände weiter' : 'Hände getauscht', L.w / 2, sy - L.ph * .95, '', .4); SND.hit(); }
  N.order.forEach((id, i) => { if (N.cnt[i] === 1 && cntOf(P, id) >= 2 && !N.winner && !N.sw) unoFx(id); });
}
function unoFx(id) {
  const p = seatXY(id), big = id === me, y = bY(id, p.by, .72), r = big ? L.cw * 2.6 : L.cw * 1.5;
  const lb = layer('u3-lb', p.x, y, r * 2); anim(lb, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)', offset: .25 }, { opacity: 0, transform: 'scale(1.25)' }], 1300);
  const rg = layer('u3-ur', p.x, y, r * 1.1); anim(rg, [{ opacity: .9, transform: 'scale(.35)' }, { opacity: 0, transform: 'scale(1.5)' }], 1000, { easing: 'cubic-bezier(.1,.7,.3,1)' });
  banner('Letzte Karte!', p.x, y, '', big ? .8 : .45, 1500); goldLeaf(p.x, y, big ? 30 : 14, big ? L.cw * 1.1 : L.cw * .6, 1500, 60); SND.uno();
}
function celebrate(w) {
  const mine = w === me, cx = L.w / 2, cy = Math.round(L.h * .4), p = mine ? { x: cx, y: cy } : seatXY(w), R = Math.min(L.w, L.h) * .55;
  const vg = layer('u3-vg' + (mine ? ' win' : '')); anim(vg, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { opacity: 0 }], 3200, { easing: 'ease' });
  if (mine) { const ry = layer('u3-rays', cx, cy, R * 2.2); anim(ry, [{ opacity: 0, transform: 'rotate(-12deg) scale(.6)' }, { opacity: .9, transform: 'rotate(0deg) scale(1)', offset: .3 }, { opacity: 0, transform: 'rotate(16deg) scale(1.08)' }], 3000, { easing: 'ease-out' }); }
  const lb = layer('u3-lb', p.x, p.y, (mine ? R : L.cw * 2) * 1.6); anim(lb, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)', offset: .2 }, { opacity: 0, transform: 'scale(1.2)' }], 1700);
  banner(mine ? 'Gewonnen' : String(X.nm(w) || '?').slice(0, 16) + ' gewinnt', cx, cy, mine ? 'Alle Karten gespielt' : '', mine ? 1.2 : .82, 2600);
  if (mine) { goldLeaf(cx, cy, 70, R * .75, 2600, 0); goldLeaf(cx - R * .5, cy + R * .1, 24, R * .45, 2300, D(300)); goldLeaf(cx + R * .5, cy + R * .1, 24, R * .45, 2300, D(450)); }
  else goldLeaf(p.x, p.y, 32, L.cw * 1.4, 2000, 0);
  SND.win();
}
function setGlow(c, show) { E.glow.style.setProperty('--gc', JW[c] || '#d4af37'); E.glow.style.opacity = show ? .55 : 0; E.chip.style.setProperty('--gc', JW[c] || '#d4af37'); }

// ---- Zustand prüfen und vergleichen ----
function snap(s, myId) {
  const order = Array.isArray(s.order) ? s.order.filter(v => typeof v === 'string' && v.length <= 40).slice(0, 12) : [];
  const H = s.hands && typeof s.hands === 'object' ? s.hands : null, hOf = id => H && Object.prototype.hasOwnProperty.call(H, id) && (Array.isArray(H[id]) || typeof H[id] === 'number') ? H[id] : null;
  const cnt = order.map(id => { const h = hOf(id); return Array.isArray(h) ? Math.min(h.length, 150) : (typeof h === 'number' ? Math.min(h, 150) : 0); });
  const mh = hOf(myId), mine = Array.isArray(mh) ? mh.filter(okc).slice(0, 150) : [];
  const disc = Array.isArray(s.disc) ? s.disc : [], top = okc(s.top) ? s.top : '', n = order.length, side = s.side === 1 ? 1 : 0, mode = MODES.some(m => m.id === s.mode) ? s.mode : 'classic';
  const o = { seq: Number.isFinite(+s.seq) ? +s.seq : 0, order, cnt, mine, top, cur: n ? (((s.cur | 0) % n) + n) % n : 0, dir: s.dir === -1 ? -1 : 1, drew: s.drew === true,
    mode, side, stack: Number.isInteger(s.stack) && s.stack > 0 ? Math.min(s.stack, 99) : 0,
    sw: Array.isArray(s.sw) && s.sw.length <= 2 && s.sw.every(v => v === '*' || order.includes(v)) ? s.sw.slice() : null,
    color: typeof s.color === 'string' && s.color.length === 1 && PAL[side].includes(s.color) ? s.color : top && FAt(side, top)[0] !== 'X' ? FAt(side, top)[0] : PAL[side][0],
    winner: typeof s.winner === 'string' && order.includes(s.winner) ? s.winner : null, discLen: Math.min(disc.length, 999),
    dl: disc.slice(-7).filter(okc), deckLen: Math.min(Array.isArray(s.deck) && s.deck.length ? s.deck.length : (Number.isFinite(+s.deckN) ? Math.max(0, +s.deckN) : 0), 999), log: typeof s.log === 'string' ? s.log.slice(0, 80) : '',
    drawn: okc(s.drawn) ? s.drawn : null, unoPending: typeof s.unoPending === 'string' && order.includes(s.unoPending) ? s.unoPending : null };
  // Plausibel nur, wenn alle 108 Karten verteilt sind und jede Spieler-ID einmal vorkommt (gefälschte Stände werden nicht gezeigt)
  o.ok = n >= 2 && !!top && new Set(order).size === n && (!Array.isArray(mh) || mine.length === mh.length) && o.cnt.reduce((a, b) => a + b, 0) + o.deckLen + o.discLen === (mode === 'flip' ? 112 : 108) && (mode === 'flip') === (top.length === 4);
  o.sig = [o.mode, o.side, o.stack, o.sw ? o.sw.join(',') : '', o.seq, o.cur, o.dir, o.color, o.top, o.discLen, o.deckLen, o.drew ? 1 : 0, o.winner || '', o.cnt.join(','), o.mine.join(''), o.order.join(','), o.log, o.drawn || '', o.unoPending || ''].join('|');
  return o;
}
const cntOf = (sn, id) => { const i = sn.order.indexOf(id); return i < 0 ? 0 : sn.cnt[i]; };

// ---- Ablauf: jeder neue Spielstand wird als kleine Szene abgespielt ----
function clearAll() {
  gen++; timers.forEach(clearTimeout); timers.clear();
  temps.forEach(el => { stopA(el); el.remove(); }); temps.clear();
  hand.forEach(e => e.el && e.el.remove()); hand = []; pile.forEach(p => p.el.remove()); pile = [];
  seats.forEach(s => s.el.remove()); seats = new Map(); hov = null; press = null; pend = null; pendDraw = 0; phi = 0; vphi = 0; kSel = -1;
  if (pick) { pick = null; } if (E.wh) E.wh.classList.remove('on', 'vis'); hideOver(); dealing = false; celebEnd = 0;
}
function newEntryEl(e) { e.el = cardEl(e.c); return e; }
function prep(N) { const no = oppOf(N).length; if (no !== nOpp) { nOpp = no; } layout(); }
function sync(N) {
  clearAll(); prep(N); setSide(N.side, false); buildSeats(N, true);
  hand = N.mine.map(c => newEntryEl({ k: ++keyN, c })); sortHand(); vis = N;
  N.dl.slice(-6).forEach((c, k) => { const el = cardEl(c), e = { c, el, rz: rnd(-22, 22), ox: rnd(-.05, .05) * L.cw, oy: rnd(-.04, .04) * L.ch }; pile.push(e); place(el, pilePose(k, e.rz, e.ox, e.oy)); });
  pileZ(); deckN = N.deckLen; updDeck(); setGlow(N.color, true); E.ring.classList.toggle('ccw', N.dir < 0); layHand(0);
  hand.forEach(e => place(e.el, handPose(e.i, modeOf(e)))); blockUntil = performance.now();
}
function deal(N) {
  clearAll(); prep(N); setSide(N.side, false); buildSeats(N, false); dealing = true; vis = Object.assign({}, N, { cur: -1 });
  const g = gen, t0 = performance.now(), total = N.cnt.reduce((a, b) => a + b, 0);
  hand = N.mine.map(c => newEntryEl({ k: ++keyN, c })); sortHand(); fanCalc(hand.length); hand.forEach((e, i) => { e.i = i; e.el.style.zIndex = handZ(i); e.fly = true; place(e.el, deckPose(2)); });
  deckN = N.deckLen + total + 1; updDeck(); setGlow(N.color, false); E.ring.classList.toggle('ccw', N.dir < 0);
  const st = D(total > 30 ? 24 : 32), fl = D(430); let idx = 0, mk2 = 0; const maxC = Math.max(0, ...N.cnt);
  for (let r = 0; r < maxC; r++) N.order.forEach((id, i) => {
    if (r >= N.cnt[i]) return; const delay = idx++ * st;
    if (id === me) { const e = hand[mk2++]; if (!e) return; const to = handPose(e.i, 0), from = deckPose(2);
      const mid = P3((from.x + to.x) / 2, (from.y + to.y) / 2 - L.ch * .2, Math.max(from.z, to.z) + L.ch * .7, (from.rx + to.rx) / 2, rnd(-20, 20), 180, 1.02);
      go(e.el, to, fl, { from, mid: [{ p: mid, o: .55 }], delay, done: () => { e.fly = false; } });
      later(delay, () => { deckN = Math.max(N.deckLen + 1, deckN - 1); updDeck(); SND.deal(); }); }
    else { const el = cardEl(null); temps.add(el); el.style.zIndex = 440; const from = deckPose(2), to = seatPose(id);
      const mid = P3((from.x + to.x) / 2, (from.y + to.y) / 2, L.ch * .5, L.tt * .5, rnd(-30, 30), 180, (from.s + to.s) / 2);
      go(el, to, fl, { from, mid: [{ p: mid, o: .5 }], delay, ease: 'cubic-bezier(.3,.6,.3,1)', done: () => { drop(el); const s = seatOf(id); if (s) setSeatN(s, s.n + 1); } });
      later(delay, () => { deckN = Math.max(N.deckLen + 1, deckN - 1); updDeck(); }); }
  });
  const tFirst = idx * st + fl + D(120);
  later(tFirst, () => {
    if (!N.top) return; const el = cardEl(N.top); deckN = N.deckLen; updDeck(); const from = deckPose(1);
    toPile(el, N.top, from, D(560), 0, true); SND.card();
    later(D(560), () => { setGlow(N.color, true); seats.forEach(s => { const c = cntOf(N, s.id); if (s.n !== c) setSeatN(s, c); }); });
  });
  const tEnd = tFirst + D(600);
  later(tEnd, () => { if (g !== gen) return; dealing = false; vis = N; hand.forEach(e => { e.fly = false; }); layHand(D(260)); });
  if (!(tEnd > 0)) { dealing = false; vis = N; hand.forEach(e => { e.fly = false; }); seats.forEach(s => setSeatN(s, cntOf(N, s.id))); }
  blockUntil = t0 + tEnd;
}
function step(P, N) {
  if (!P || N.order.join('|') !== P.order.join('|') || N.seq <= P.seq || N.jump) { if (N.jump || N.seq > 2 || N.winner) sync(N); else deal(N); return; }
  if (N.seq !== P.seq + 1) { sync(N); return; }
  prep(N);
  const t0 = performance.now(), n = N.order.length, actor = P.order[P.cur], played = !!N.top && (N.top !== P.top || N.discLen === P.discLen + 1);
  const pf = played ? FAt(P.side, N.top) : '', sw = played && N.sw ? N.sw : null;
  const pen = played && (sw || (!N.stack && (/^(?:[^X][DEP]|X[42C])$/.test(pf)))), d = diffHand(N.mine);
  /* Sieben-Null: meine Karten gehen zu wem, neue kommen von wem (statt vom Stapel) */
  let swTo = null, swFrom = null;
  if (sw) { if (sw[0] === '*') { const i = N.order.indexOf(me); if (i >= 0) { swTo = N.order[(i + N.dir + n) % n]; swFrom = N.order[(i - N.dir + n) % n]; } } else if (sw.includes(me)) swTo = swFrom = sw[0] === me ? sw[1] : sw[0]; }
  let tLand = 0, tEnd = 0;
  if (N.deckLen > P.deckLen + 1) { // neu gemischt
    const keep = pile.slice(-1); pile.slice(0, -1).forEach(p => { temps.add(p.el); go(p.el, deckPose(), D(420), { done: () => drop(p.el) }); }); pile = keep; pileZ();
    banner('Neu gemischt', L.deckX, L.pileY - L.ph * .7, '', .3);
  }
  if (played) {
    let el = null, from = null, mine = false;
    if (actor === me) { let i = d.gone.findIndex(e => pend && e.k === pend.k && e.c === N.top); if (i < 0) i = d.gone.findIndex(e => e.c === N.top); if (i >= 0) { const e = d.gone.splice(i, 1)[0]; el = e.el; from = e.el._p || handPose(e.i || 0, 3); mine = true; } }
    if (!el) { el = cardEl(N.top); from = seatPose(actor); const s = seatOf(actor); if (s) setSeatN(s, cntOf(N, actor)); }
    tLand = D(mine ? 540 : 620); toPile(el, N.top, from, tLand, 0, !mine); SND.card();
    later(tLand, () => landFx(P, N)); tEnd = tLand + D(pen ? 60 : 160) + (N.side !== P.side ? D(600) : 0);
    if (N.winner) { later(tLand + D(150), () => celebrate(N.winner)); celebEnd = t0 + tLand + D(1700); }
  }
  d.gone.forEach(e => { temps.add(e.el); e.el.style.zIndex = 440; if (swTo) later(tLand + D(120), () => go(e.el, seatPose(swTo), D(520), { done: () => drop(e.el) })); else go(e.el, deckPose(), D(380), { done: () => drop(e.el) }); });
  if (sw) later(tLand + D(160), () => N.order.forEach(id => { const s = seatOf(id); if (s) setSeatN(s, cntOf(N, id)); }));
  const delay0 = pen ? tLand + D(120) : 0, stg = D(130), fl = D(470);
  N.order.forEach((id, i) => {
    if (id === me || sw) return; const s = seatOf(id); if (!s) return; const before = cntOf(P, id) - (played && id === actor ? 1 : 0), delta = N.cnt[i] - before;
    if (delta <= 0) { if (delta < 0 || s.n !== N.cnt[i]) setSeatN(s, N.cnt[i]); return; }
    for (let j = 0; j < Math.min(delta, 8); j++) {
      const el = cardEl(null); temps.add(el); el.style.zIndex = 440; const from = deckPose(1), to = seatPose(id), dl = (id === actor ? 0 : delay0) + j * stg;
      const mid = P3((from.x + to.x) / 2, (from.y + to.y) / 2 - L.ch * .2, L.ch * .6, L.tt * .5, rnd(-25, 25), 180, (from.s + to.s) / 2 * 1.1);
      go(el, to, fl, { from, mid: [{ p: mid, o: .5 }], delay: dl, ease: 'cubic-bezier(.3,.6,.3,1)', done: () => { drop(el); setSeatN(s, Math.min(N.cnt[i], s.n + 1)); } });
      later(dl, SND.draw); tEnd = Math.max(tEnd, dl + fl);
    }
    later((id === actor ? 0 : delay0) + delta * stg + fl + 30, () => setSeatN(s, N.cnt[i]));
  });
  hand = d.keep.concat(d.add.map(newEntryEl)); sortHand(); fanCalc(hand.length);
  const myDelay = pen && (actor !== me || sw) ? delay0 : 0;
  d.add.forEach((e, j) => {
    e.i = hand.indexOf(e); ensureVisible(e); e.fly = true; const src = () => swFrom ? Object.assign(seatPose(swFrom), { ry: 0 }) : deckPose(1); place(e.el, src()); e.el.style.zIndex = 445; if (swFrom) e.el.style.visibility = 'hidden';
    const dl = myDelay + (swFrom ? D(140) + j * D(40) : j * stg); tEnd = Math.max(tEnd, dl + fl + D(60));
    later(dl, () => { SND.draw(); e.el.style.visibility = ''; fanCalc(hand.length); const to = handPose(hand.indexOf(e), 0), fr = src();
      const mid = P3((fr.x + to.x) / 2, (fr.y + to.y) / 2 - L.ch * .3, Math.max(fr.z, to.z) + L.ch * .9, (fr.rx + to.rx) / 2, to.rz * .5, 180, 1.06);
      go(e.el, to, fl, { from: fr, mid: [{ p: mid, o: .5 }], done: () => { e.fly = false; layHand(D(160)); } }); });
  });
  if (d.add.length && pendDraw) pendDraw = 0;
  if (pend && !d.gone.length && !played) pend = null;
  if (played && actor === me) pend = null;
  deckN = N.deckLen; later(Math.max(0, delay0 - 1), updDeck);
  const turnAt = played ? (sw ? tLand + D(300) : tLand) : (d.add.length ? myDelay + fl * .6 : 0);
  later(turnAt, () => { vis = N; pendDraw = 0; layHand(D(260)); });
  if (!(turnAt > 0)) vis = N;
  layHand(D(320));
  blockUntil = t0 + Math.max(tEnd * .85, D(140));
}

// ---- Anzeige pro Bild ----
let wasMt = false;
function hud() {
  const s = vis; if (!s) return; const mt = myTurn(), anyOk = mt && hand.some(e => playable(e)), cur = s.order[s.cur];
  const stT = s.winner || dealing ? '' : mt ? 'Du bist dran' : cur ? String(X.nm(cur) || '?').slice(0, 18) + ' ist dran' : '';
  const lgT = mt ? (s.stack ? (anyOk ? 'Lege nach oder ziehe ' + s.stack + ' Karten' : 'Ziehe ' + s.stack + ' Karten') : s.drew ? 'Spiele die gezogene Karte oder passe' : anyOk ? '' : 'Keine passende Karte – ziehe vom Stapel') : s.log;
  const wild = s.top && F(s.top)[0] === 'X' && !dealing, key = vside + '|' + s.mode + '|' + stT + '|' + lgT + '|' + mt + '|' + (wild ? s.color : '') + '|' + s.drew + '|' + cur + '|' + canAct() + '|' + (s.unoPending || '');
  if (key === lastHud) return; lastHud = key;
  E.st.textContent = stT; E.st.classList.toggle('me', mt); E.lg.textContent = lgT || '';
  E.me.classList.toggle('on', mt);
  E.pass.classList.toggle('on', mt && s.drew);
  E.uno.classList.toggle('on', !!(s.unoPending === me && !s.winner && !dealing));
  const dkOn = mt && !s.drew; E.dk.classList.toggle('on', dkOn); E.dk.classList.toggle('glow', dkOn && !anyOk); E.dkl.classList.toggle('on', dkOn && !anyOk);
  if (wild) { E.chipT.textContent = 'Farbe: ' + NAME[s.color]; const pr = proj(L.discX + L.pw * .55, L.pileY - L.ph * .5, 0); E.chip.style.left = Math.round(Math.min(L.w - 120, pr[0] + 6)) + 'px'; E.chip.style.top = Math.round(pr[1] - 10) + 'px'; }
  E.chip.classList.toggle('on', !!wild);
  E.side.textContent = vside ? 'Nachtseite' : 'Tagseite'; E.side.classList.toggle('on', s.mode === 'flip' && !dealing);
  seats.forEach(st2 => st2.el.classList.toggle('on', cur === st2.id && !s.winner && !dealing)); aim(s.winner || dealing ? null : cur);
  if (mt && !wasMt) { SND.turn(); if (!RM && E.st.animate) E.st.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(.97)', opacity: 1, offset: .65 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' }); } wasMt = mt;
  layHand(D(220));
}
/* Hinweis, warum etwas gerade nicht geht: kleines Messingschild über der Hand */
let hintAt = 0;
function hint(t) {
  const n = performance.now(); if (n - hintAt < 500) return; hintAt = n;
  const el = fxEl('u3-hint', L.w / 2, L.apexY - L.ch * .5 - Math.max(30, L.ch * .3), 730); el.textContent = t; el.style.transform = 'translate(-50%,-50%)';
  anim(el, [{ opacity: 0, transform: 'translate(-50%,-20%) scale(.86)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .12 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,-70%) scale(.98)' }], 1700, { easing: 'ease-out' });
}
/* Lichtkegel auf dem Tisch: zeigt vom Stapel zum Spieler am Zug und dreht auf kürzestem Weg weiter */
let bmA = 180;
function aim(id) {
  E.beam.classList.toggle('on', !!id); if (!id) return; let a = 180;
  if (id !== me) { const s = seatOf(id); if (!s) return; a = Math.atan2(s.x - L.w / 2, -(s.y - L.pileY) / Math.cos(L.tt * DEG)) / DEG; }
  bmA += ((a - bmA) % 360 + 540) % 360 - 180; E.beam.style.transform = L.bmT + ' rotateZ(' + f1(bmA) + 'deg)';
}
function wake() { if (awake) return; awake = true; root.style.display = tl.style.display = ''; frames = 0; }
function frame(x, dt) {
  X = x; me = x.me; ensure(); wake(); if (++frames === 2) root.classList.add('on');
  if (layout()) relayout();
  let sn = null; const sq = x.s && x.s.seq;
  if (x.s !== snapS || sq !== snapQ) { snapS = x.s; snapQ = sq; try { sn = snap(x.s || {}, me); } catch (e) { sn = null; } } // Host ändert den Stand nur zusammen mit seq
  if (sn && sn.ok && sn.sig !== lastSig) { lastSig = sn.sig; q.push(sn); if (q.length > 4) { const last = q[q.length - 1]; q.length = 0; last.jump = true; q.push(last); } }
  const t = performance.now();
  if (q.length && t >= blockUntil) { const N = q.shift(); const P = shown; shown = N; step(P, N); }
  if (pend && t - pend.t > 2600) { pend = null; layHand(D(220)); }
  if (pendDraw && t - pendDraw > 2600) { pendDraw = 0; updDeck(); }
  if (vphi && fan && fan.scroll && !press) { const ms = clamp((dt || .016) * 1000, 1, 50); phi = clamp(phi + vphi * ms, -fan.maxPhi, fan.maxPhi); vphi *= Math.exp(-ms / 110); if (Math.abs(vphi) < 1e-5 || Math.abs(phi) >= fan.maxPhi) vphi = 0; layHand(0); }
  hud();
  if (x.res) { if (overKey !== x.res) { overKey = x.res; overAt = Math.max(t + D(900), celebEnd); } if (!overBuilt && t >= overAt && !q.length) { closeWheel(); showOver(x.res); } }
  else if (overKey) { overKey = null; hideOver(); }
}
function relayout() {
  if (!shown) return; seats.forEach(s => posSeat(s)); updDeck();
  pile.forEach((p, k) => place(p.el, pilePose(k, p.rz, p.ox, p.oy))); pileZ(); setGlow((vis || shown).color, !dealing);
  hand.forEach(e => { e.fly = false; }); fanCalc(hand.length); hand.forEach((e, i) => { e.i = i; place(e.el, handPose(i, modeOf(e))); }); lastHud = ''; layHand(0);
  if (pick) openWheel(pick);
}
function sleep() {
  if (!awake) return; awake = false; clearAll(); vside = 0; root.classList.remove('dk'); shown = null; vis = null; q = []; lastSig = ''; overKey = null; nOpp = 0; L = null;
  root.classList.remove('on'); root.style.display = tl.style.display = 'none'; lastHud = ''; snapS = null;
}
function key(x, e) {
  if (!awake) return; const k = e.key;
  if (pick) { const order = wheelPal();
    if (k === 'Escape') closeWheel(); else if (/^[1-4]$/.test(k)) chooseColor(order[+k - 1]);
    else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowUp') { wSel = (wSel + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : 3)) % 4; E.seg[order[wSel]].focus(); }
    else if ((k === 'Enter' || k === ' ') && wSel >= 0) chooseColor(order[wSel]);
    e.preventDefault(); return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { if (!hand.length) return; kSel = clamp((kSel < 0 ? (k === 'ArrowLeft' ? hand.length : -1) : kSel) + (k === 'ArrowLeft' ? -1 : 1), 0, hand.length - 1); ensureVisible(hand[kSel]); setHov(hand[kSel].k); layHand(D(150)); e.preventDefault(); }
  else if ((k === 'Enter' || k === ' ') && kSel >= 0 && hand[kSel]) { tryPlay(hand[kSel].k); e.preventDefault(); }
  else if (k === 'd' || k === 'D' || k === 'z' || k === 'Z') doDraw();
  else if (k === 'p' || k === 'P') doPass();
  else if ((k === 'u' || k === 'U') && vis && vis.unoPending === me && !X.over) { K.audio(); X.act({ k: 'uno' }); }
}
/* Testhilfe (nur lesend): Bildschirmpunkte der Karten und Knöpfe */
function probe() {
  if (!awake || !L || !fan) return { active: false };
  const c = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const tap = i => { const e = hand[i], p = handPose(i, baseMode(e)), last = i === hand.length - 1, u = last ? 0 : -L.cw / 2 + Math.min(fan.sp, L.cw) * .5; const pt = quad(p, u, -L.ch * .22)[0]; return { x: pt[0], y: pt[1] }; };
  const s = vis || shown;
  return { active: true, busy: dealing || q.length > 0 || performance.now() < blockUntil || !!pend || !!pendDraw || vis !== shown, my: myTurn(), can: canAct(), drew: !!(s && s.drew), pick: !!pick, n: hand.length, scroll: !!fan.scroll, phi, maxPhi: fan.maxPhi,
    hand: hand.map((e, i) => Object.assign({ c: e.c, ok: playable(e), vis: !hiddenAt(i), ang: rawAng(i) }, tap(i))), deck: E.dk.classList.contains('on') ? c(E.dk) : null, pass: E.pass.classList.contains('on') ? c(E.pass) : null,
    wheel: pick && E.wh.classList.contains('vis') ? wheelPal().map(k => Object.assign({ c: k }, c(E.seg[k]))) : null,
    over: overBuilt ? [...E.ovb.querySelectorAll('button')].map(b => Object.assign({ t: b.textContent }, c(b))) : null,
    seats: [...seats.values()].map(st2 => ({ id: st2.id, n: st2.n, on: st2.el.classList.contains('on'), x: st2.x, y: st2.y })), top: s && s.top, color: s && s.color, pile: pile.length, deckN };
}
MP.unoProbe = probe;
return { frame, sleep, key, probe };
}
})();
