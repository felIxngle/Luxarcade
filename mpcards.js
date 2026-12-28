/* Mau-Mau und Blackjack (Mehrspieler, Host rechnet). Darstellung: eigene CSS-3D-Ebenen über dem Canvas
   (Mau-Mau: ovaler Filztisch wie Letzte Karte; Blackjack: halbrunder Casino-Tisch mit Chips und Dealer-Bereich).
   Elfenbein-Karten mit Juwelenfarben und Gold, Serifen-Ränge. Deutsche UI. */
(() => {
'use strict';
const K = Kit, M = Mini;
const isObj = a => !!a && typeof a === 'object' && !Array.isArray(a);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const SUITNAME = { R: 'Herz', Y: 'Karo', G: 'Kreuz', B: 'Pik' };

/* ================= Mau-Mau ================= */
const MM_RANKS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const mmCard = c => typeof c === 'string' && /^[RYGB](7|8|9|10|J|Q|K|A)$/.test(c);
const mmVal = c => ({ '7': 7, '8': 8, '9': 9, '10': 10, J: 20, Q: 10, K: 10, A: 11 }[c.slice(1)] || 0);
const mmRank = c => c.slice(1);
const okMM = s => isObj(s) && Array.isArray(s.disc) && s.disc.every(mmCard) && (Array.isArray(s.deck) || Number.isFinite(+s.deckN)) && isObj(s.hands) && Array.isArray(s.order) && s.order.length >= 2 && s.order.length <= 6 &&
  s.order.every(v => typeof v === 'string' && v.length < 20) && int(s.cur, 0, s.order.length - 1) && (s.dir === 1 || s.dir === -1) && int(s.pend, 0, 30) &&
  typeof s.drew === 'boolean' && (s.drawn === null || mmCard(s.drawn)) && /^[RYGB]$/.test(s.suit) && mmCard(s.top) &&
  (s.winner === null || typeof s.winner === 'string') && typeof s.log === 'string' && s.log.length <= 200 &&
  s.order.every(id => { const h = s.hands[id]; return Array.isArray(h) ? h.every(mmCard) : typeof h === 'number'; });
function mmDraw1(s) { if (!s.deck.length) { if (!s.disc || s.disc.length <= 1) return null; const t = s.disc.pop(); s.deck = M.shuffle(s.disc); s.disc = [t]; } return s.deck.length ? s.deck.pop() : null; }
function mmGive(s, pid, n) { let got = 0; for (let i = 0; i < n; i++) { const c = mmDraw1(s); if (c) { s.hands[pid].push(c); got++; } } return got; }
const mmNxt = (s, k) => (s.cur + s.dir * (k || 1) + s.order.length * 4) % s.order.length;
const mmOk = (s, c) => { if (s.pend > 0) return mmRank(c) === '7'; if (mmRank(c) === 'J') return true; return c[0] === s.suit || mmRank(c) === mmRank(s.top); };
const MMV = makeMMView();
MP.add({ id: 'maumau', title: 'Mau-Mau', desc: 'Farbe oder Wert legen – Sieben, Acht, Neun und Bube beachten.', min: 2, max: 4, proMax: 6, ownOver: true,
  init(pl) {
    const d = []; const decks = pl.length > 4 ? 2 : 1; // 6 Spieler × 7 Karten brauchen mehr als ein 32er-Blatt
    for (let k = 0; k < decks; k++) for (const c of 'RYGB') for (const r of MM_RANKS) d.push(c + r); M.shuffle(d);
    const s = { deck: d, disc: [], hands: {}, order: pl.map(p => p.id), cur: 0, dir: 1, suit: 'R', top: '', pend: 0, drew: false, drawn: null, winner: null, log: '' };
    s.order.forEach(id => { s.hands[id] = []; for (let i = 0; i < 7; i++) s.hands[id].push(s.deck.pop()); });
    let c; do { c = s.deck.pop(); if (mmRank(c) === 'J') s.deck.unshift(c); } while (mmRank(c) === 'J');
    s.disc.push(c); s.top = c; s.suit = c[0]; const n = pl.length;
    if (mmRank(c) === '7') s.pend = 2; else if (mmRank(c) === '8') s.cur = 1 % n; else if (mmRank(c) === '9') { if (n > 2) s.dir = -1; else s.cur = 1 % n; }
    return s;
  },
  turn: s => !okMM(s) || s.winner ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okMM(s) || !isObj(a) || typeof pid !== 'string') return false;
    if (s.winner || s.order[s.cur] !== pid) return false;
    const h = s.hands[pid]; if (!Array.isArray(h)) return false;
    const nm = (pl.find(p => p.id === pid) || {}).name;
    if (a.k === 'draw') {
      if (s.drew) return false;
      if (s.pend > 0) { const got = mmGive(s, pid, s.pend); s.log = nm + ' zieht +' + got; s.pend = 0; s.cur = mmNxt(s); return true; }
      const c = mmDraw1(s); if (!c) { s.drew = true; s.drawn = null; s.log = nm + ' zieht (Stapel leer)'; return true; }
      h.push(c);
      if (mmOk(s, c)) { s.drew = true; s.drawn = c; s.log = nm + ' zieht'; } else { s.drew = false; s.drawn = null; s.cur = mmNxt(s); s.log = nm + ' zieht und passt'; }
      return true;
    }
    if (a.k === 'pass') { if (!s.drew) return false; s.drew = false; s.drawn = null; s.cur = mmNxt(s); return true; }
    if (a.k !== 'play' || !mmCard(a.c)) return false;
    const i = h.indexOf(a.c); if (i < 0 || !mmOk(s, a.c)) return false;
    if (s.drew && a.c !== s.drawn) return false;
    if (mmRank(a.c) === 'J' && !(typeof a.wish === 'string' && /^[RYGB]$/.test(a.wish))) return false;
    h.splice(i, 1); s.disc.push(a.c); s.top = a.c; s.suit = mmRank(a.c) === 'J' ? a.wish : a.c[0]; s.drew = false; s.drawn = null;
    s.log = nm + ': ' + a.c.slice(1) + ' ' + SUITNAME[s.suit] + (mmRank(a.c) === 'J' ? ' gewünscht' : '');
    if (!h.length) { s.winner = pid; return true; }
    const r = mmRank(a.c), n = s.order.length;
    if (r === '7') { s.pend += 2; s.cur = mmNxt(s); }
    else if (r === '8') s.cur = mmNxt(s, 2);
    else if (r === '9') { if (n === 2) s.cur = mmNxt(s, 2); else { s.dir *= -1; s.cur = mmNxt(s); } }
    else s.cur = mmNxt(s);
    return true;
  },
  bot(s, pid) {
    const h = s.hands[pid]; if (!Array.isArray(h)) return { k: 'draw' };
    if (s.pend > 0) { const seven = h.find(c => mmRank(c) === '7'); return seven ? { k: 'play', c: seven } : { k: 'draw' }; }
    if (s.drew) { if (s.drawn && mmOk(s, s.drawn)) { const c = s.drawn; return mmRank(c) === 'J' ? { k: 'play', c, wish: mmWishSuit(h, c) } : { k: 'play', c }; } return { k: 'pass' }; }
    const pl = h.filter(c => mmOk(s, c)); if (!pl.length) return { k: 'draw' };
    const nw = pl.filter(c => mmRank(c) !== 'J'), c = nw.length ? M.pick(nw) : pl[0];
    return mmRank(c) === 'J' ? { k: 'play', c, wish: mmWishSuit(h, c) } : { k: 'play', c };
  },
  result(s) { if (!okMM(s) || !s.winner) return null; const pts = 50 + s.order.reduce((a, id) => a + (id === s.winner ? 0 : (Array.isArray(s.hands[id]) ? s.hands[id].reduce((x, c) => x + mmVal(c), 0) : 0)), 0); return { winner: s.winner, pts, lines: ['Punkte: ' + pts] }; },
  draw: (x, dt) => { if (!okMM(x.s)) throw new Error('bad state'); MMV.frame(x, dt); }, sleep: () => MMV.sleep(), key: (x, e) => MMV.key(x, e) });
function mmWishSuit(h, jack) { const cnt = { R: 0, Y: 0, G: 0, B: 0 }; h.forEach(c => { if (c !== jack && cnt[c[0]] !== undefined) cnt[c[0]]++; }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; }

/* ---------- Mau-Mau: 3D-Darstellung (DOM über dem Canvas, Aufbau wie Letzte Karte) ---------- */
function makeMMView() {
const OKC = /^[RYGB](?:7|8|9|10|J|Q|K|A)$/;
const logDe = t => String(t || '').replace(/: (J|Q|K|A) /, (m, r) => ': ' + ({ J: 'Bube', Q: 'Dame', K: 'König', A: 'Ass' })[r] + ' ');
const RK = c => c.slice(1), DE = { J: 'B', Q: 'D', K: 'K', A: 'A' }, deR = r => DE[r] || r;
const SERIF = 'Didot,"Bodoni 72","Bodoni MT","Playfair Display",Georgia,"Times New Roman",serif';
const SANS = '"Avenir Next",Avenir,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const JW = { R: '#b8283f', Y: '#d99a2b', G: '#1e8c5a', B: '#2a5db0' };
const DEG = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const RKS = ['7', '8', '9', '10', 'Q', 'K', 'A', 'J'];
const sortKey = c => 'RYGB'.indexOf(c[0]) * 16 + RKS.indexOf(RK(c));
const okSn = (sn, c) => sn.pend > 0 ? RK(c) === '7' : RK(c) === 'J' || c[0] === sn.color || RK(c) === RK(sn.top);
const SUITN = { R: 'Herz', Y: 'Karo', G: 'Kreuz', B: 'Pik' };
const PIPS = { 7: [[25, 12], [75, 12], [50, 31], [25, 50], [75, 50], [25, 88], [75, 88]], 8: [[25, 12], [75, 12], [50, 31], [25, 50], [75, 50], [50, 69], [25, 88], [75, 88]],
  9: [[25, 11], [75, 11], [25, 37], [75, 37], [50, 50], [25, 63], [75, 63], [25, 89], [75, 89]], 10: [[25, 11], [75, 11], [50, 24], [25, 37], [75, 37], [25, 63], [75, 63], [50, 76], [25, 89], [75, 89]] };
const RMQ = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let RM = !!(RMQ && RMQ.matches);
if (RMQ) { const f = e => { RM = e.matches; }; if (RMQ.addEventListener) RMQ.addEventListener('change', f); else if (RMQ.addListener) RMQ.addListener(f); }
const D = ms => RM ? 0 : ms;
const SND = {
  card: () => K.beep(1500, 420, .05, 'triangle', .03), draw: () => K.beep(520, 880, .05, 'sine', .025), deal: () => K.beep(1200, 700, .02, 'triangle', .014),
  no: () => K.beep(260, 190, .1, 'sine', .035), turn: () => { K.beep(587, 587, .09, 'sine', .03); K.beep(880, 880, .14, 'sine', .028, .09); }, hit: () => K.beep(700, 300, .14, 'triangle', .03),
  mau: () => { K.beep(784, 1046, .16, 'sine', .045); K.beep(1046, 1568, .32, 'sine', .04, .12); },
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => K.beep(f, f * 1.003, .4, 'sine', .04, i * .1))
};
const NOISE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .66 0 0 0 0 .8 0 0 0 0 .7 0 0 0 .11 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E";
const SVG = {
  S: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="33" fill="none" stroke="currentColor" stroke-width="12"/><path d="M28 72 72 28" stroke="currentColor" stroke-width="12" stroke-linecap="round"/></svg>',
  V: '<svg viewBox="0 0 100 100"><g transform="rotate(-38 50 50)" fill="currentColor"><path d="M14 33h50v-15l24 23-24 23v-15h-50z"/><path d="M86 67h-50v15l-24-23 24-23v15h50z" opacity=".92"/></g></svg>',
  pR: '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 90C22 68 5 51 5 31 5 16 16 6 30 6c9 0 16 5 20 13 4-8 11-13 20-13 14 0 25 10 25 25 0 20-17 37-45 59z"/></svg>',
  pY: '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 3C60 21 72 36 88 50 72 64 60 79 50 97 40 79 28 64 12 50 28 36 40 21 50 3z"/></svg>',
  pG: '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 5a20 20 0 0 0-18.6 27.4A20 20 0 1 0 45 66c-1 11-5 19-13 27h36c-8-8-12-16-13-27a20 20 0 1 0 13.6-33.6A20 20 0 0 0 50 5z"/></svg>',
  pB: '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 4C38 24 7 38 7 61c0 13 10 22 22 22 7 0 13-3 17-9-1 9-5 16-13 21h34c-8-5-12-12-13-21 4 6 10 9 17 9 12 0 22-9 22-22C93 38 62 24 50 4z"/></svg>',
  CR: '<svg viewBox="0 0 100 70"><path fill="currentColor" d="M8 60 3 14l24 22L50 2l23 34 24-22-5 46z"/><rect fill="currentColor" x="8" y="62" width="84" height="7" rx="2"/><g fill="#fff8dc"><circle cx="3" cy="14" r="5"/><circle cx="50" cy="3" r="6"/><circle cx="97" cy="14" r="5"/></g></svg>',
  W: '<svg viewBox="0 0 100 100"><path d="M50 3C54 38 62 46 97 50 62 54 54 62 50 97 46 62 38 54 3 50 38 46 46 38 50 3Z" fill="currentColor"/></svg>',
  RING: '<svg viewBox="-50 -50 100 100"><circle r="46" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray="1.2 2.8"/><g fill="currentColor"><path d="M4 -46 -2.6 -49.8 -2.6 -42.2Z"/><path d="M4 -46 -2.6 -49.8 -2.6 -42.2Z" transform="rotate(120)"/><path d="M4 -46 -2.6 -49.8 -2.6 -42.2Z" transform="rotate(240)"/></g></svg>'
};
const CSS = `
.m3{position:fixed;left:0;top:0;width:100%;height:100%;z-index:4;pointer-events:none;overflow:hidden;font-family:${SANS};color:#f4ecd8;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;opacity:0;transition:opacity .45s ease}
.m3t{position:fixed;left:0;top:0;width:100%;height:100%;z-index:5;pointer-events:none;overflow:hidden;font-family:${SANS};color:#f4ecd8;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.m3.on{opacity:1}
.m3 *,.m3t *{box-sizing:border-box}
.m3 button,.m3t button{font-family:inherit;-webkit-appearance:none;appearance:none;margin:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.m3-tb{position:absolute;left:0;top:0;z-index:1;transform-origin:50% 50%;border-style:solid;border-color:transparent;background:radial-gradient(ellipse at 50% 42%,rgba(70,128,94,.2),rgba(0,0,0,0) 62%) padding-box,url("${NOISE}") padding-box,radial-gradient(ellipse at 50% 45%,#15231a 0%,#0f1712 52%,#080d0a 100%) padding-box,linear-gradient(125deg,#f6e3a1 0%,#d4af37 18%,#8f6f20 40%,#f2dc95 58%,#b8932e 76%,#6f561a 100%) border-box;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 0 0 0 5px rgba(246,227,161,.06),inset 0 1.5vmin 6vmin rgba(0,0,0,.6),0 .8vmin 0 #4a3812,0 1.3vmin 0 #1d1508,0 4vmin 9vmin rgba(0,0,0,.7)}
.m3-tb::before{content:"";position:absolute;left:7%;right:7%;top:9%;bottom:9%;border-radius:inherit;border:1px solid rgba(212,175,55,.14)}
.m3-tb::after{content:"";position:absolute;left:0;right:0;bottom:11%;text-align:center;font:italic 400 var(--lg)/1 ${SERIF};color:rgba(212,175,55,.075);letter-spacing:.04em}
.m3-glow{position:absolute;left:0;top:0;z-index:2;border-radius:50%;background:radial-gradient(circle,var(--gc) 0%,rgba(0,0,0,0) 66%);opacity:.5;transform-origin:50% 50%}
.m3-beam{position:absolute;left:0;top:0;z-index:2;transform-origin:50% 100%;background:conic-gradient(from -26deg at 50% 100%,rgba(246,227,161,0) 0deg,rgba(246,227,161,.1) 13deg,rgba(255,240,190,.27) 26deg,rgba(246,227,161,.1) 39deg,rgba(246,227,161,0) 52deg);-webkit-mask-image:radial-gradient(circle at 50% 100%,rgba(0,0,0,0) 20%,#000 48%,rgba(0,0,0,.5) 74%,rgba(0,0,0,0) 98%);mask-image:radial-gradient(circle at 50% 100%,rgba(0,0,0,0) 20%,#000 48%,rgba(0,0,0,.5) 74%,rgba(0,0,0,0) 98%);opacity:0;transition:transform .55s cubic-bezier(.3,.9,.3,1),opacity .4s;pointer-events:none}
.m3-beam.on{opacity:1}
.m3-hint{padding:.62em 1.15em;border-radius:1.4em;font:600 14px/1.2 ${SANS};color:#fff3cf;background:linear-gradient(#3a2c16,#1d150a);box-shadow:0 0 0 1px rgba(246,227,161,.65),0 1px 0 rgba(255,246,208,.35) inset,0 3px 0 #0a0704,0 12px 26px rgba(0,0,0,.6)}
.m3-ring{position:absolute;left:0;top:0;z-index:3;transform-origin:50% 50%;color:rgba(212,175,55,.42)}
.m3-ring>i{position:absolute;left:0;top:0;width:100%;height:100%;animation:m3spin 30s linear infinite}
.m3-ring.ccw>i{animation-direction:reverse}.m3-ring.ccw svg{transform:scaleX(-1)}
.m3-ring svg{display:block;width:100%;height:100%;overflow:visible}
@keyframes m3spin{to{transform:rotate(360deg)}}
.m3-dl{position:absolute;left:0;top:0;width:var(--cw);height:var(--ch);border-radius:calc(var(--cw)*.1);background:linear-gradient(90deg,#d9cdb1,#efe6d2 30%,#e4d9bf 70%,#cfc2a3);box-shadow:0 1px 0 #8c7f62;transform-origin:50% 50%;z-index:40}
.m3-dl.base{box-shadow:0 1px 0 #8c7f62,0 2vmin 3vmin rgba(0,0,0,.55)}
.mc{position:absolute;left:0;top:0;width:var(--cw);height:var(--ch);font-size:calc(var(--cw)/5);transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transform-origin:50% 50%;pointer-events:none}
.mc>.f,.mc>.b,.m3-sb{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:.5em;-webkit-backface-visibility:hidden;backface-visibility:hidden}
.mc>.f{overflow:hidden;color:var(--sc);background:radial-gradient(ellipse at 28% 14%,rgba(255,255,252,.95) 0%,rgba(255,255,252,0) 52%),linear-gradient(160deg,#fbf7ec 0%,#f2eadb 52%,#ddd0b0 100%);box-shadow:0 .05em 0 #f1e9d6,0 .11em 0 #a3957a,0 .4em .9em rgba(0,0,0,.4)}
.mc>.f::before{content:"";position:absolute;left:.2em;top:.2em;right:.2em;bottom:.2em;border-radius:.36em;border:.045em solid rgba(170,134,46,.55);box-shadow:inset 0 0 0 .09em rgba(255,255,255,.55)}
.mc>.f::after{content:"";position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(122deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.08) 27%,rgba(255,255,255,0) 43%,rgba(0,0,0,0) 72%,rgba(60,40,10,.14) 100%);transition:background-color .25s}
.mc.dim>.f::after{background-color:rgba(9,8,6,.5)}
.mc.ok>.f{box-shadow:0 .05em 0 #f1e9d6,0 .11em 0 #a3957a,0 0 0 .07em #f6e3a1,0 0 .9em .1em rgba(212,175,55,.6),0 .4em .9em rgba(0,0,0,.4)}
.mR{--sc:#b3243b;--sl:#e0566a;--sd:#6e1222}.mY{--sc:#c47a12;--sl:#f2bd52;--sd:#7d4f08}.mG{--sc:#17805a;--sl:#3cc489;--sd:#0b4a31}.mB{--sc:#2552a3;--sl:#5b8ee0;--sd:#132f66}.mN{--sc:#555}
.mc svg{display:block;width:100%;height:100%;overflow:visible}
.mc .ix{position:absolute;left:.26em;top:.3em;width:1.02em;text-align:center;font:600 1.22em/1 ${SERIF};letter-spacing:-.04em;text-shadow:0 .03em 0 rgba(255,255,255,.85)}
.mc .ix.u{left:auto;top:auto;right:.26em;bottom:.3em;transform:rotate(180deg)}
.mc .ix.tn{letter-spacing:-.12em;margin-left:-.06em}
.mc .ix i{display:block;width:.66em;height:.66em;margin:.12em auto 0}
.mc .pa{position:absolute;left:1.08em;right:1.08em;top:1.02em;bottom:1.02em}
.mc .pp{position:absolute;width:1.08em;height:1.08em;margin:-.54em 0 0 -.54em;filter:drop-shadow(0 .03em 0 rgba(255,255,255,.9))}
.mc .pp.dn{transform:rotate(180deg)}
.mc .ac{position:absolute;left:50%;top:50%;width:3.5em;height:3.5em;margin:-1.75em 0 0 -1.75em;border-radius:50%;background:radial-gradient(circle at 42% 34%,#fffef8,#efe5cc 70%,#dccb9f);box-shadow:inset 0 0 0 .05em rgba(170,134,46,.7),inset 0 0 0 .2em rgba(255,255,255,.5),inset 0 0 0 .25em rgba(170,134,46,.35),0 .06em .2em rgba(60,40,10,.25)}
.mc .ac i{position:absolute;left:20%;top:20%;width:60%;height:60%;filter:drop-shadow(0 .05em .04em rgba(0,0,0,.28)) drop-shadow(0 -.02em 0 rgba(255,255,255,.7))}
.mc .cf{position:absolute;left:1.04em;right:1.04em;top:1.02em;bottom:1.02em;border-radius:.34em;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,rgba(255,255,255,.28),rgba(255,255,255,0) 60%),linear-gradient(165deg,var(--sl) 0%,var(--sc) 48%,var(--sd) 100%);box-shadow:inset 0 0 0 .05em #f6e3a1,inset 0 0 0 .13em rgba(0,0,0,.22),inset 0 0 0 .17em rgba(246,227,161,.55),0 .05em .14em rgba(0,0,0,.3)}
.mc .cf b{position:absolute;left:0;right:0;top:50%;margin-top:-.58em;text-align:center;font:400 2.5em/1.16 ${SERIF};color:#fbf3dc;text-shadow:0 .03em 0 rgba(0,0,0,.35),0 .06em .14em rgba(0,0,0,.35)}
.mc .cf .cr{position:absolute;left:50%;top:9%;width:1.5em;height:1.05em;margin-left:-.75em;color:#f6e3a1;filter:drop-shadow(0 .04em .05em rgba(0,0,0,.45))}
.mc .cf .cp{position:absolute;left:50%;bottom:8%;width:.95em;height:.95em;margin-left:-.475em;color:#fbf3dc;filter:drop-shadow(0 .04em .05em rgba(0,0,0,.4))}
.mc .cf::after{content:"";position:absolute;left:.35em;right:.35em;top:50%;height:0;border-top:.03em solid rgba(246,227,161,.35);margin-top:1.55em}
.mc>.b{transform:rotateY(180deg)}
.m3-bk{overflow:hidden;background:radial-gradient(ellipse at 50% 50%,rgba(212,175,55,.17) 0%,rgba(212,175,55,0) 58%),repeating-linear-gradient(45deg,rgba(212,175,55,.15) 0 .04em,rgba(0,0,0,0) .04em .36em),repeating-linear-gradient(-45deg,rgba(212,175,55,.15) 0 .04em,rgba(0,0,0,0) .04em .36em),linear-gradient(160deg,#27231c 0%,#100e0b 62%,#0b0a09 100%);box-shadow:0 .05em 0 #f1e9d6,0 .11em 0 #a3957a,0 .4em .9em rgba(0,0,0,.4)}
.m3-bk::before{content:"";position:absolute;left:.2em;top:.2em;right:.2em;bottom:.2em;border-radius:.36em;border:.06em solid #c9a43a;box-shadow:inset 0 0 0 .13em rgba(11,10,9,.92),inset 0 0 0 .18em rgba(212,175,55,.5)}
.m3-bk::after{content:"lux";position:absolute;left:50%;top:50%;width:2.3em;height:1.42em;margin:-.71em 0 0 -1.15em;border-radius:50%;border:.045em solid #d4af37;background:radial-gradient(ellipse,#1f1b15,#0b0a09 78%);box-shadow:0 0 0 .1em #0b0a09,0 0 0 .14em rgba(212,175,55,.55);font:italic 400 1.15em/1.28 ${SERIF};font-size:1.15em;color:#ecd38c;text-align:center;letter-spacing:.02em}
.m3-seat{position:absolute;left:0;top:0;width:0;height:0;z-index:30}
.m3-seat .halo{position:absolute;border-radius:50%;background:radial-gradient(ellipse,rgba(246,227,161,.34),rgba(212,175,55,.13) 45%,rgba(212,175,55,0) 70%);opacity:0;transition:opacity .45s}
.m3-seat.on .halo{opacity:1;animation:m3pulse 1.9s ease-in-out infinite}
@keyframes m3pulse{50%{opacity:.5}}
.m3-sb{width:var(--bw);height:var(--bh);left:calc(var(--bw)/-2);top:calc(var(--bh)/-2);font-size:calc(var(--bw)/5);transform-origin:50% 170%;transition:transform .35s cubic-bezier(.2,.8,.2,1)}
.m3-seat .lab{position:absolute;left:-100px;width:200px;text-align:center;white-space:nowrap;font:600 var(--fs)/1.3 ${SANS};color:#e9e0cc;transition:color .3s}
.m3-seat .pl{display:inline-block;padding:.2em .24em .2em .75em;border-radius:1em;background:rgba(11,10,9,.76);box-shadow:0 0 0 1px rgba(212,175,55,.24),0 4px 14px rgba(0,0,0,.45);transition:box-shadow .35s}
.m3-seat.on .pl{box-shadow:0 0 0 1px rgba(246,227,161,.8),0 0 20px rgba(212,175,55,.45),0 4px 14px rgba(0,0,0,.45)}
.m3-seat .nm{display:inline-block;max-width:var(--nw);overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}
.m3-seat .ct{display:inline-block;min-width:1.75em;margin-left:.35em;padding:0 .35em;border-radius:1em;background:linear-gradient(#f6e3a1,#d4af37 60%,#a8852a);color:#1a1408;font-weight:700;font-size:.9em;line-height:1.55;text-align:center;vertical-align:bottom;box-shadow:0 1px 0 #fff6d0 inset,0 2px 6px rgba(0,0,0,.45)}
.m3-seat .un{display:none;margin-left:.35em;padding:0 .4em;border-radius:.4em;border:1px solid #d4af37;color:#f6e3a1;font:400 .9em/1.4 ${SERIF};letter-spacing:.06em;vertical-align:bottom}
.m3-seat.one .un{display:inline-block}
.m3-seat.on .lab{color:#f6e3a1}
.m3-seat.on .nm{text-shadow:0 0 12px rgba(212,175,55,.6)}
.m3-me{position:absolute;left:0;right:0;bottom:0;z-index:140;background:radial-gradient(ellipse at 50% 100%,rgba(246,227,161,.22),rgba(212,175,55,.08) 40%,rgba(212,175,55,0) 70%);opacity:0;transition:opacity .5s}
.m3-me.on{opacity:1}
.m3-hz{position:absolute;left:0;right:0;bottom:0;z-index:150;pointer-events:auto;touch-action:none}
.m3-hud{position:absolute;left:0;width:100%;z-index:350;text-align:center;pointer-events:none}
.m3-st{font:400 var(--sf)/1.15 ${SERIF};color:#e9e0cc;letter-spacing:.01em;transition:color .35s}
.m3-st.me{color:#f6e3a1;text-shadow:0 0 20px rgba(212,175,55,.35)}
.m3-lg{margin-top:.35em;font:500 var(--lf)/1.3 ${SANS};color:#9a917f;min-height:1.3em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12px}
.m3-chip{position:absolute;z-index:350;display:none;padding:.28em .8em .28em .45em;border-radius:1em;background:rgba(11,10,9,.78);border:1px solid rgba(212,175,55,.38);font:600 var(--lf)/1.2 ${SANS};color:#efe6d2;white-space:nowrap}
.m3-chip.on{display:block}
.m3-chip i{display:inline-block;width:.95em;height:.95em;border-radius:50%;margin-right:.45em;vertical-align:-.12em;background:var(--gc);box-shadow:0 0 0 1.5px rgba(246,227,161,.65)}
.m3-btn{position:absolute;z-index:360;display:none;height:46px;min-width:128px;padding:0 24px;border-radius:23px;border:0;pointer-events:auto;cursor:pointer;font:600 16px/46px ${SANS};color:#1a1408;background:linear-gradient(#f6e3a1,#d4af37 55%,#b08d2c);box-shadow:0 1px 0 #fff6d0 inset,0 3px 0 #7a5f1c,0 10px 22px rgba(0,0,0,.45);transform:translateX(-50%)}
.m3-btn.on{display:block}
.m3-btn:active{transform:translateX(-50%) translateY(2px);box-shadow:0 1px 0 #fff6d0 inset,0 1px 0 #7a5f1c,0 6px 14px rgba(0,0,0,.45)}
.m3-dk{position:absolute;z-index:340;border:0;padding:0;background:transparent;pointer-events:none;cursor:pointer;border-radius:10px}
.m3-dk.on{pointer-events:auto}
.m3-dk.glow{box-shadow:0 0 0 2px rgba(246,227,161,.55),0 0 26px rgba(212,175,55,.45);animation:m3pulse 1.6s ease-in-out infinite}
.m3-dkl{position:absolute;z-index:345;transform:translateX(-50%);font:600 var(--lf)/1 ${SANS};letter-spacing:.14em;text-transform:uppercase;color:#d4af37;opacity:0;transition:opacity .3s;white-space:nowrap}
.m3-dkl.on{opacity:.9}
.m3-wh{position:absolute;left:0;top:0;width:100%;height:100%;z-index:800;display:none;pointer-events:auto;touch-action:none}
.m3-wh.on{display:block}
.m3-wh .bd{position:absolute;left:0;top:0;width:100%;height:100%;background:radial-gradient(ellipse at 50% 45%,rgba(11,10,9,.5),rgba(5,4,3,.86));opacity:0;transition:opacity .3s}
.m3-wh.vis .bd{opacity:1}
.m3-wh .rg{position:absolute;left:50%;width:var(--wd);height:var(--wd);margin-left:calc(var(--wd)/-2);margin-top:calc(var(--wd)/-2);opacity:0;transform:scale(.55) rotate(-70deg);transition:transform .5s cubic-bezier(.2,1.3,.35,1),opacity .3s}
.m3-wh.vis .rg{opacity:1;transform:none}
.m3-wh .rg::before{content:"";position:absolute;left:-7px;top:-7px;right:-7px;bottom:-7px;border-radius:50%;border:1px solid rgba(212,175,55,.5);box-shadow:0 0 40px rgba(212,175,55,.15)}
.m3-wh .sg{position:absolute;width:calc(50% - 4px);height:calc(50% - 4px);border:0;padding:0;cursor:pointer;color:#fbf6ea;background:radial-gradient(circle at var(--ox) var(--oy),rgba(0,0,0,.5) 42%,rgba(0,0,0,0) 60%,rgba(255,255,255,.26) 86%,rgba(255,255,255,.04) 97%),repeating-conic-gradient(from 0deg at var(--ox) var(--oy),rgba(255,255,255,.17) 0 11.25deg,rgba(0,0,0,.13) 11.25deg 22.5deg),var(--m);box-shadow:inset 0 0 0 2px rgba(246,227,161,.8),inset 0 0 26px rgba(0,0,0,.35),0 7px 0 -1px rgba(0,0,0,.55),0 14px 30px rgba(0,0,0,.5);transition:transform .22s cubic-bezier(.2,.8,.2,1),filter .2s}
.m3-wh .sg.hv,.m3-wh .sg:focus-visible{filter:brightness(1.35) saturate(1.15)}
.m3-wh .rg::after{content:"";position:absolute;left:-26px;top:-26px;right:-26px;bottom:-26px;border-radius:50%;background:conic-gradient(#d99a2b,#1e8c5a,#2a5db0,#b8283f,#d99a2b);-webkit-mask-image:radial-gradient(closest-side,rgba(0,0,0,0) 80%,#000 88%,rgba(0,0,0,0) 100%);mask-image:radial-gradient(closest-side,rgba(0,0,0,0) 80%,#000 88%,rgba(0,0,0,0) 100%);pointer-events:none;z-index:-1;animation:m3pulse 1.8s ease-in-out infinite}
.m3-wh .sR{--l:#e0566a;--m:#b8283f;--d:#7a1526}.m3-wh .sY{--l:#f5c45a;--m:#d99a2b;--d:#9a6a14}.m3-wh .sG{--l:#3cc489;--m:#1e8c5a;--d:#0f5a39}.m3-wh .sB{--l:#5b8ee0;--m:#2a5db0;--d:#163a75}
.m3-wh .sg span i{display:block;width:1.15em;height:1.15em;margin:0 auto .22em;filter:drop-shadow(0 2px 4px rgba(0,0,0,.45))}
.m3-wh .sg span i svg{display:block;width:100%;height:100%}
.m3-rule{position:absolute;z-index:6;transition:opacity .3s;left:0;width:100%;text-align:center;pointer-events:none;font:600 var(--rf)/1.3 ${SANS};letter-spacing:.16em;text-transform:uppercase;color:rgba(212,175,55,.42);white-space:nowrap}
.m3-rule b{color:rgba(246,227,161,.62);font-weight:700}
.m3-pd{position:absolute;z-index:352;display:none;transform:translate(-50%,-50%);padding:.2em .62em;border-radius:1em;font:400 calc(var(--sf)*1.05)/1.1 ${SERIF};color:#fff3cf;background:radial-gradient(circle at 40% 30%,#e0566a,#b8283f 60%,#6e1222);box-shadow:0 0 0 1.5px #f6e3a1,0 0 22px rgba(224,86,106,.55),0 6px 16px rgba(0,0,0,.5);animation:m3pulse 1.4s ease-in-out infinite}
.m3-pd.on{display:block}
.m3-sg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.m3-wh .sg span{position:absolute;left:var(--tx);top:var(--ty);transform:translate(-50%,-50%);font:400 calc(var(--wd)*.066)/1 ${SERIF};text-shadow:0 2px 6px rgba(0,0,0,.5);pointer-events:none}
.m3-wh .q0{left:0;top:0;border-radius:100% 0 0 0;--ox:100%;--oy:100%;--tx:41%;--ty:45%;--hx:-6px;--hy:-6px}
.m3-wh .q1{right:0;top:0;border-radius:0 100% 0 0;--ox:0;--oy:100%;--tx:59%;--ty:45%;--hx:6px;--hy:-6px}
.m3-wh .q2{right:0;bottom:0;border-radius:0 0 100% 0;--ox:0;--oy:0;--tx:59%;--ty:55%;--hx:6px;--hy:6px}
.m3-wh .q3{left:0;bottom:0;border-radius:0 0 0 100%;--ox:100%;--oy:0;--tx:41%;--ty:55%;--hx:-6px;--hy:6px}
.m3-wh .sg.hv{transform:translate(var(--hx),var(--hy)) scale(1.035);box-shadow:inset 0 0 0 2px #f6e3a1,inset 0 0 22px rgba(0,0,0,.2),0 14px 34px rgba(0,0,0,.55),0 0 30px rgba(212,175,55,.35)}
.m3-wh .sg:focus{outline:none}
.m3-wh .sg:focus-visible{transform:translate(var(--hx),var(--hy)) scale(1.035);box-shadow:inset 0 0 0 2px #f6e3a1,inset 0 0 22px rgba(0,0,0,.2),0 14px 34px rgba(0,0,0,.55),0 0 30px rgba(212,175,55,.35)}
.m3-wh .hub{position:absolute;left:50%;top:50%;width:44%;height:44%;margin:-22% 0 0 -22%;border-radius:50%;background:radial-gradient(circle at 50% 35%,#26211a,#0b0a09 70%);box-shadow:0 0 0 2px #d4af37,0 0 0 8px rgba(11,10,9,.92),0 0 0 9px rgba(212,175,55,.45),0 10px 30px rgba(0,0,0,.6);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.m3-wh .hub b{font:400 calc(var(--wd)*.075)/1.05 ${SERIF};color:#f6e3a1}
.m3-wh .hub i{margin-top:.5em;font:600 calc(var(--wd)*.03)/1 ${SANS};letter-spacing:.22em;color:#9a917f;font-style:normal;text-transform:uppercase}
.m3-ov{position:absolute;left:0;top:0;width:100%;height:100%;z-index:900;display:none;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(11,10,9,.45),rgba(5,4,3,.84));opacity:0;transition:opacity .45s}
.m3-ov.on{display:flex}.m3-ov.vis{opacity:1}
.m3-ov .pn{pointer-events:auto;width:min(340px,88vw);padding:28px 26px 22px;border-radius:22px;background:linear-gradient(#18160f,#0e0d0a);border:1px solid rgba(212,175,55,.42);box-shadow:0 1px 0 rgba(246,227,161,.1) inset,0 30px 80px rgba(0,0,0,.75),0 0 60px rgba(212,175,55,.08);text-align:center;transform:translateY(22px) scale(.96);transition:transform .55s cubic-bezier(.2,1.2,.3,1)}
.m3-ov.vis .pn{transform:none}
.m3-ov .k{font:600 11px/1 ${SANS};letter-spacing:.34em;color:#b8995a}
.m3-ov h2{margin:14px 0 0;font:400 34px/1.1 ${SERIF};color:#f4ecd8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.m3-ov h2.gd{background:linear-gradient(#fff4c8,#f6e3a1 30%,#d4af37 62%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent}
.m3-ov .rule{width:56px;height:1px;background:#d4af37;margin:16px auto 12px}
.m3-ov .ln{font:500 15px/1.6 ${SANS};color:#9a917f}
.m3-ov .wt{margin-top:16px;font:500 15px/1.4 ${SANS};color:#9a917f}
.m3-ov .bt{display:block;width:100%;height:48px;margin-top:12px;border-radius:14px;border:1px solid rgba(212,175,55,.28);background:linear-gradient(#2e2a23,#211e19);color:#efe6d2;font:600 16px/46px ${SANS};cursor:pointer;box-shadow:0 1px 0 rgba(255,255,255,.07) inset,0 3px 0 #0a0908}
.m3-ov .bt.pri{margin-top:20px;background:linear-gradient(#f6e3a1,#d4af37 55%,#b08d2c);color:#1a1408;border:0;box-shadow:0 1px 0 #fff6d0 inset,0 3px 0 #7a5f1c,0 10px 22px rgba(0,0,0,.45)}
.m3-ov .bt:active{transform:translateY(2px)}
.m3-fx{position:absolute;left:0;top:0;z-index:700;pointer-events:none;white-space:nowrap}
.m3-bn{font:400 var(--bf)/1 ${SERIF};letter-spacing:.02em;background:linear-gradient(#fff6d2,#f6e3a1 28%,#d4af37 60%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .06em .12em rgba(0,0,0,.75))}
.m3-sub{font:600 var(--lf)/1 ${SANS};letter-spacing:.2em;text-transform:uppercase;color:#f6e3a1;text-shadow:0 2px 8px rgba(0,0,0,.8)}
.m3-ico{color:#f6e3a1;filter:drop-shadow(0 4px 10px rgba(0,0,0,.7))}
.m3-ico svg{display:block;width:100%;height:100%}
.m3-pt{position:absolute;left:0;top:0;z-index:720;pointer-events:none;background:linear-gradient(135deg,#fff8dc,#f6e3a1 28%,#d4af37 58%,#a8862c 82%,#e9cf7a);border-radius:1px;opacity:.95}
.m3-vg{position:absolute;left:0;top:0;width:100%;height:100%;z-index:600;pointer-events:none;background:radial-gradient(ellipse at 50% 40%,rgba(11,10,9,.18),rgba(5,4,3,.74) 78%)}
.m3-vg.win{background:radial-gradient(ellipse at 50% 40%,rgba(8,7,6,.6),rgba(5,4,3,.84) 80%)}
.m3-lb{position:absolute;z-index:690;pointer-events:none;border-radius:50%;background:radial-gradient(circle,rgba(255,244,200,.5) 0%,rgba(212,175,55,.2) 38%,rgba(212,175,55,0) 68%)}
.m3-ur{position:absolute;z-index:695;pointer-events:none;border-radius:50%;border:2px solid rgba(246,227,161,.9);box-shadow:0 0 18px rgba(212,175,55,.6),inset 0 0 18px rgba(212,175,55,.45)}
.m3-rays{position:absolute;z-index:650;pointer-events:none;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(246,227,161,.15) 0deg 2.2deg,rgba(246,227,161,0) 2.2deg 11deg);-webkit-mask-image:radial-gradient(circle,#000 12%,rgba(0,0,0,0) 68%);mask-image:radial-gradient(circle,#000 12%,rgba(0,0,0,0) 68%)}
.m3-rp{position:absolute;left:0;top:0;z-index:4;border-radius:50%;border:3px solid var(--gc);box-shadow:0 0 30px var(--gc),inset 0 0 30px var(--gc);pointer-events:none}
@media (prefers-reduced-motion:reduce){.m3-beam{transition:opacity .2s}.m3-wh .rg::after,.m3-ring>i,.m3-seat.on .halo,.m3-dk.glow{animation:none}.m3-wh .rg{transition:opacity .15s}.m3-ov .pn{transition:none}}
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
  root = mk('div', 'm3', document.body); root.style.display = 'none';
  tl = mk('div', 'm3t', document.body); tl.style.display = 'none'; // Farbrad, Ergebnis und Effekte: eigene Ebene, immer über allen Karten
  E.tb = mk('div', 'm3-tb', root); E.glow = mk('div', 'm3-glow', root);
  E.beam = mk('div', 'm3-beam', root); E.ring = mk('div', 'm3-ring', root); mk('i', '', E.ring).appendChild(icon('RING'));
  E.dl = []; for (let i = 0; i < 12; i++) E.dl.push(mk('div', 'm3-dl' + (i ? '' : ' base'), root));
  E.dtop = cardEl(null); E.dtop.style.zIndex = 48;
  E.dk = mk('button', 'm3-dk', root); E.dk.type = 'button'; E.dk.setAttribute('aria-label', 'Karte ziehen');
  E.dkl = mk('div', 'm3-dkl', root); E.dkl.textContent = 'Ziehen';
  E.me = mk('div', 'm3-me', root); E.hz = mk('div', 'm3-hz', root);
  E.hud = mk('div', 'm3-hud', root); E.st = mk('div', 'm3-st', E.hud); E.lg = mk('div', 'm3-lg', E.hud);
  E.chip = mk('div', 'm3-chip', root); mk('i', '', E.chip); E.chipT = mk('span', '', E.chip);
  E.pass = mk('button', 'm3-btn', root); E.pass.type = 'button'; E.pass.textContent = 'Passen';
  E.rule = mk('div', 'm3-rule', root); E.rule.innerHTML = '<b>7</b> zieht 2 · <b>8</b> setzt aus · <b>9</b> dreht · <b>Bube</b> wünscht';
  E.pd = mk('div', 'm3-pd', root);
  buildWheel(); buildOver();
  E.dk.addEventListener('pointerdown', e => { e.preventDefault(); K.audio(); doDraw(); });
  E.pass.addEventListener('click', () => { K.audio(); doPass(); });
  E.hz.addEventListener('pointerdown', hzDown); E.hz.addEventListener('pointermove', hzMove);
  E.hz.addEventListener('pointerup', hzUp); E.hz.addEventListener('pointercancel', hzCancel);
  E.hz.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !press) setHov(null); });
  E.hz.addEventListener('wheel', e => { if (!fan || !fan.scroll) return; e.preventDefault(); phi = clamp(phi + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / fan.R, -fan.maxPhi, fan.maxPhi); layHand(0); }, { passive: false });
}
function cardEl(c) {
  const el = mk('div', 'mc', root); mk('div', 'f', el); mk('div', 'b m3-bk', el); el._c = undefined; setFace(el, c); return el;
}
/* Französisches Blatt in Elfenbein: Ecken-Index, echte Bildlage der Augen (7–10), Bildkarten mit Goldrahmen und Krone, Ass als Medaillon */
function setFace(el, c) {
  if (el._c === c) return; el._c = c; const f = el.firstChild; f.textContent = '';
  if (!c || !OKC.test(c)) { f.className = 'f mN'; f.style.visibility = c ? '' : 'hidden'; return; }
  f.style.visibility = ''; f.className = 'f m' + c[0];
  const s = c[0], r = RK(c), pk = 'p' + s;
  ['t', 'u'].forEach(k => { const ix = mk('b', 'ix' + (k === 'u' ? ' u' : '') + (r === '10' ? ' tn' : ''), f); const rs = mk('span', '', ix); rs.textContent = deR(r); if (r === '9') rs.style.textDecoration = 'underline'; mk('i', '', ix).appendChild(icon(pk)); });
  if (PIPS[r]) { const pa = mk('div', 'pa', f); PIPS[r].forEach(([x, y]) => { const p = mk('i', 'pp' + (y > 55 ? ' dn' : ''), pa); p.style.left = x + '%'; p.style.top = y + '%'; p.appendChild(icon(pk)); }); }
  else if (r === 'A') { const a = mk('div', 'ac', f); mk('i', '', a).appendChild(icon(pk)); }
  else { const cf = mk('div', 'cf', f); mk('i', 'cr', cf).appendChild(icon(r === 'J' ? 'W' : 'CR')); mk('b', '', cf).textContent = deR(r); mk('i', 'cp', cf).appendChild(icon(pk)); }
  el.setAttribute('data-c', c);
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
  L.stY = Math.round(pb + Math.max(14, ch * (port ? .3 : .24))); E.hud.style.top = L.stY + 'px';
  L.passY = L.stY + Math.round(clamp(cw * .25, 18, 30) * 1.15 + clamp(cw * .14, 11, 15) * 1.7 + 12);
  E.pass.style.left = Math.round(w / 2) + 'px'; E.pass.style.top = L.passY + 'px';
  const rf = Math.round(clamp(cw * .1, 9, 12)); V('--rf', rf + 'px'); E.rule.style.top = Math.round(apexY - ch * .92 - rf * 2.6) + 'px'; L.ruleClash = L.passY + 50 > apexY - ch * .92 - rf * 2.6;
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
    const el = mk('div', 'm3-seat', root), halo = mk('i', 'halo', el), fanE = mk('div', 'fan', el), lab = mk('div', 'lab', el), pl = mk('span', 'pl', lab);
    const nm = mk('span', 'nm', pl), un = mk('b', 'un', pl), ct = mk('b', 'ct', pl); un.textContent = 'MAU';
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
  const m = Math.min(n, 9); while (s.backs.length < m) s.backs.push(mk('div', 'm3-sb m3-bk', s.fan)); while (s.backs.length > m) s.backs.pop().remove();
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
  const s = vis; if (s.drew) return 'Nur die gezogene Karte – oder passen'; if (s.pend > 0) return 'Nur eine Sieben kontert';
  return 'Passt nicht: ' + SUITN[s.color] + (RK(s.top) === 'J' ? '' : ' oder ' + ({ Q: 'Dame', K: 'König', A: 'Ass' }[RK(s.top)] || RK(s.top))) + ' ist gefragt';
}
function tryPlay(k) {
  const e = hand.find(x => x.k === k); if (!e) return;
  if (!canAct()) { if (vis && !myTurn()) { shake(e); if (!vis.winner && !dealing) hint('Du bist noch nicht dran'); } else layHand(D(200)); return; }
  if (!playable(e)) { shake(e); hint(whyNot()); layHand(D(200)); return; }
  if (RK(e.c) === 'J') { openWheel(e); return; }
  pend = { k: e.k, t: performance.now() }; hov = null; layHand(D(160)); X.act({ k: 'play', c: e.c });
}
function doDraw() { if (!canAct() || vis.drew || pendDraw) return; pendDraw = performance.now(); const p = deckPose(6); go(E.dtop, p, D(140)); X.act({ k: 'draw' }); }
function doPass() { if (!canAct() || !vis.drew) return; E.pass.classList.remove('on'); X.act({ k: 'pass' }); }

// ---- Farbwahl-Rad ----
function buildWheel() {
  const w = E.wh = mk('div', 'm3-wh', tl); w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Farbe wünschen');
  const bd = mk('div', 'bd', w); bd.addEventListener('pointerdown', e => { e.preventDefault(); closeWheel(); });
  const rg = E.rg = mk('div', 'rg', w); E.seg = {};
  ['R', 'Y', 'G', 'B'].forEach((c, i) => { const b = mk('button', 'sg q' + i + ' s' + c, rg); b.type = 'button'; b.setAttribute('aria-label', SUITN[c]); const sp = mk('span', '', b); mk('i', '', sp).appendChild(icon('p' + c)); sp.appendChild(document.createTextNode(SUITN[c])); E.seg[c] = b;
    b.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') b.classList.add('hv'); }); b.addEventListener('pointerleave', () => b.classList.remove('hv'));
    b.addEventListener('pointerdown', ev => { ev.preventDefault(); b.classList.add('hv'); }); b.addEventListener('click', () => chooseColor(c)); });
  const hub = mk('div', 'hub', rg); mk('b', '', hub).textContent = 'Wunsch'; mk('i', '', hub).textContent = 'Farbe wählen';
  hub.addEventListener('pointerdown', e => e.preventDefault());
}
function openWheel(e) {
  pick = e; hov = null; wSel = -1; layHand(D(200));
  const wd = Math.round(clamp(Math.min(L.w * .74, L.h * .42), 220, 400)); E.wh.style.setProperty('--wd', wd + 'px'); E.rg.style.top = Math.round(clamp(L.h * .42, wd / 2 + 20, L.h - wd / 2 - L.ch * .5)) + 'px';
  Object.values(E.seg).forEach(b => b.classList.remove('hv'));
  E.wh.classList.add('on'); void E.wh.offsetWidth; E.wh.classList.add('vis'); SND.draw();
}
function closeWheel(keep) { if (!E.wh || !E.wh.classList.contains('on')) { pick = null; return; } E.wh.classList.remove('vis'); const g = gen; setTimeout(() => { if (g === gen && !pick) E.wh.classList.remove('on'); }, RM ? 0 : 260); if (!keep) { pick = null; layHand(D(220)); } }
function chooseColor(c) {
  const e = pick; if (!e || !COLV(c)) return; pick = null; closeWheel(true);
  if (!canAct() || !hand.includes(e)) { layHand(D(200)); return; }
  pend = { k: e.k, t: performance.now() }; layHand(D(120)); X.act({ k: 'play', c: e.c, wish: c });
}
const COLV = c => c === 'R' || c === 'Y' || c === 'G' || c === 'B';

// ---- Ergebnis-Fenster ----
function buildOver() {
  const o = E.ov = mk('div', 'm3-ov', tl); o.setAttribute('role', 'dialog');
  const pn = E.ovp = mk('div', 'pn', o); mk('div', 'k', pn).textContent = 'LUX.ARCADE';
  E.ovt = mk('h2', '', pn); mk('div', 'rule', pn); E.ovl = mk('div', 'ln', pn); E.ovb = mk('div', '', pn);
}
function showOver(r) {
  const w = r.winner, nm = w === me ? 'Gewonnen' : w ? String(X.nm(w) || '?').slice(0, 18) + ' gewinnt' : 'Unentschieden';
  E.ovt.textContent = nm; E.ovt.className = w === me ? 'gd' : '';
  E.ovl.textContent = ''; (Array.isArray(r.lines) ? r.lines : []).forEach(l => { mk('div', '', E.ovl).textContent = String(l).slice(0, 60); });
  if (r.startedAt) { const sec = Math.max(0, Math.round((performance.now() - r.startedAt) / 1000)); const d = mk('div', '', E.ovl); d.textContent = 'Spielzeit: ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  let rw = null; try { if (window.LuxProgress && LuxProgress.lastReward && LuxProgress.lastReward.game === 'maumau' && Date.now() - LuxProgress.lastReward.at < 20000) rw = LuxProgress.lastReward; } catch (e) {}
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
function fxEl(cls, x, y, z, par) { const el = mk('div', 'm3-fx ' + (cls || ''), par || tl); if (z) el.style.zIndex = z; el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; temps.add(el); return el; }
function drop(el) { temps.delete(el); stopA(el); el.remove(); }
function anim(el, kf, dur, o) { if (RM || !el.animate) { later(o && o.keep ? 0 : Math.min(dur, 900), () => drop(el)); return; } const a = el.animate(kf, Object.assign({ duration: dur, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }, o || {})); a.onfinish = () => drop(el); }
function banner(text, x, y, sub, big, dur) {
  const el = fxEl('', x, y, 710); el.style.transform = 'translate(-50%,-50%)'; el.style.textAlign = 'center';
  const t = mk('div', 'm3-bn', el); t.textContent = text; if (big) t.style.fontSize = 'calc(var(--bf) * ' + big + ')';
  if (sub) { const s = mk('div', 'm3-sub', el); s.textContent = sub; s.style.marginTop = '.5em'; }
  const hw = el.offsetWidth / 2 + 10; if (hw * 2 < L.w) el.style.left = Math.round(clamp(x, hw, L.w - hw)) + 'px'; // Schriftzug nie über den Rand
  anim(el, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.55)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.08)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .7 }, { opacity: 0, transform: 'translate(-50%,-62%) scale(1.02)' }], dur || 1350);
}
function iconFx(kind, x, y, size, spin) {
  const el = fxEl('m3-ico', x - size / 2, y - size / 2, 705); el.style.width = el.style.height = size + 'px'; el.appendChild(icon(kind));
  anim(el, [{ opacity: 0, transform: 'scale(1.9) rotate(' + (spin ? -120 : -20) + 'deg)' }, { opacity: 1, transform: 'scale(1) rotate(0deg)', offset: .3 }, { opacity: 1, transform: 'scale(1) rotate(0deg)', offset: .72 }, { opacity: 0, transform: 'scale(.86) rotate(' + (spin ? 60 : 0) + 'deg)' }], 1100);
}
function ripple(col, x, y, r) {
  const el = fxEl('m3-rp', x - r, y - r, 5, root); el.style.width = el.style.height = r * 2 + 'px'; el.style.setProperty('--gc', col); el.className = 'm3-rp';
  const t = 'rotateX(' + L.tt + 'deg)'; anim(el, [{ opacity: .95, transform: t + ' scale(.25)' }, { opacity: 0, transform: t + ' scale(1.5)' }], 900, { easing: 'cubic-bezier(.1,.7,.3,1)' });
}
/* Blattgold: Partikel fliegen auf, werden gebremst und trudeln flatternd herab (vorab berechnete Bahn, nur transform/opacity) */
function goldLeaf(cx, cy, n, spread, life, delay) {
  if (RM || !document.body.animate) return; n = Math.min(n, 90);
  for (let i = 0; i < n; i++) {
    const el = mk('i', 'm3-pt', tl), w = rnd(4, 9.5), h = w * rnd(.55, 1.35); temps.add(el); el.style.width = f1(w) + 'px'; el.style.height = f1(h) + 'px';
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
  const c = N.top, v = RK(c), n = N.order.length, nx = P.order[(P.cur + P.dir + n * 4) % n];
  setGlow(N.color, true);
  const sx = L.discX, sy = L.pileY;
  if (!N.winner) {
    if (v === 'J') { ripple(JW[N.color], sx, sy, L.pw * 1.4); banner(SUITN[N.color], sx, sy - L.ph * .95, 'gewünscht', .4); SND.hit(); }
    if (v === '8' || (v === '9' && n === 2)) { const p = seatXY(nx); iconFx('S', p.x, p.y, L.cw * .9); later(D(120), () => banner('Aussetzen', p.x, bY(nx, p.by, .42), '', .42)); SND.hit(); }
    if (v === '9' && n > 2) { iconFx('V', L.w / 2, sy, L.cw * 1.15, true); E.ring.classList.toggle('ccw', N.dir < 0); banner('Richtungswechsel', L.w / 2, sy - L.ph * .95, '', .36); SND.hit(); }
    if (v === '7') { const p = seatXY(nx); banner('+' + (N.pend || 2), p.x, bY(nx, p.by, .8), nx === me ? 'Sieben legen oder ziehen' : '', .8); SND.hit(); }
  }
  N.order.forEach((id, i) => { if (N.cnt[i] === 1 && cntOf(P, id) >= 2 && !N.winner) mauFx(id); });
}
function mauFx(id) {
  const p = seatXY(id), big = id === me, y = bY(id, p.by, .72), r = big ? L.cw * 2.6 : L.cw * 1.5;
  const lb = layer('m3-lb', p.x, y, r * 2); anim(lb, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)', offset: .25 }, { opacity: 0, transform: 'scale(1.25)' }], 1300);
  const rg = layer('m3-ur', p.x, y, r * 1.1); anim(rg, [{ opacity: .9, transform: 'scale(.35)' }, { opacity: 0, transform: 'scale(1.5)' }], 1000, { easing: 'cubic-bezier(.1,.7,.3,1)' });
  banner('Mau!', p.x, y, big ? 'Noch eine Karte' : '', big ? 1.25 : .72, 1500); goldLeaf(p.x, y, big ? 30 : 14, big ? L.cw * 1.1 : L.cw * .6, 1500, 60); SND.mau();
}
function celebrate(w) {
  const mine = w === me, cx = L.w / 2, cy = Math.round(L.h * .4), p = mine ? { x: cx, y: cy } : seatXY(w), R = Math.min(L.w, L.h) * .55;
  const vg = layer('m3-vg' + (mine ? ' win' : '')); anim(vg, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { opacity: 0 }], 3200, { easing: 'ease' });
  if (mine) { const ry = layer('m3-rays', cx, cy, R * 2.2); anim(ry, [{ opacity: 0, transform: 'rotate(-12deg) scale(.6)' }, { opacity: .9, transform: 'rotate(0deg) scale(1)', offset: .3 }, { opacity: 0, transform: 'rotate(16deg) scale(1.08)' }], 3000, { easing: 'ease-out' }); }
  const lb = layer('m3-lb', p.x, p.y, (mine ? R : L.cw * 2) * 1.6); anim(lb, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)', offset: .2 }, { opacity: 0, transform: 'scale(1.2)' }], 1700);
  banner(mine ? 'Mau-Mau!' : String(X.nm(w) || '?').slice(0, 16) + ' gewinnt', cx, cy, mine ? 'Gewonnen – alle Karten gespielt' : 'Mau-Mau!', mine ? 1.2 : .82, 2600);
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
  const mh = hOf(myId), mine = Array.isArray(mh) ? mh.filter(c => typeof c === 'string' && OKC.test(c)).slice(0, 150) : [];
  const disc = Array.isArray(s.disc) ? s.disc : [], top = typeof s.top === 'string' && OKC.test(s.top) ? s.top : '', n = order.length, pd = Number.isInteger(s.pend) ? Math.max(0, Math.min(30, s.pend)) : 0;
  const o = { seq: Number.isFinite(+s.seq) ? +s.seq : 0, order, cnt, mine, top, cur: n ? (((s.cur | 0) % n) + n) % n : 0, dir: s.dir === -1 ? -1 : 1, drew: s.drew === true,
    color: typeof s.suit === 'string' && /^[RYGB]$/.test(s.suit) ? s.suit : top ? top[0] : 'R', pend: pd,
    winner: typeof s.winner === 'string' && order.includes(s.winner) ? s.winner : null, discLen: Math.min(disc.length, 999),
    dl: disc.slice(-7).filter(c => typeof c === 'string' && OKC.test(c)), deckLen: Math.min(Array.isArray(s.deck) && s.deck.length ? s.deck.length : (Number.isFinite(+s.deckN) ? Math.max(0, +s.deckN) : 0), 999), log: typeof s.log === 'string' ? s.log.slice(0, 80) : '',
    drawn: typeof s.drawn === 'string' && OKC.test(s.drawn) ? s.drawn : null };
  // Plausibel nur, wenn alle Karten (ein oder zwei 32er-Blätter) verteilt sind und jede Spieler-ID einmal vorkommt
  const tot = o.cnt.reduce((a, b) => a + b, 0) + o.deckLen + o.discLen;
  o.ok = n >= 2 && !!top && new Set(order).size === n && (!Array.isArray(mh) || mine.length === mh.length) && (tot === 32 || tot === 64);
  o.sig = [o.seq, o.cur, o.dir, o.color, o.top, o.pend, o.discLen, o.deckLen, o.drew ? 1 : 0, o.winner || '', o.cnt.join(','), o.mine.join(','), o.order.join(','), o.log, o.drawn || ''].join('|');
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
  clearAll(); prep(N); buildSeats(N, true);
  hand = N.mine.map(c => newEntryEl({ k: ++keyN, c })); sortHand(); vis = N;
  N.dl.slice(-6).forEach((c, k) => { const el = cardEl(c), e = { c, el, rz: rnd(-22, 22), ox: rnd(-.05, .05) * L.cw, oy: rnd(-.04, .04) * L.ch }; pile.push(e); place(el, pilePose(k, e.rz, e.ox, e.oy)); });
  pileZ(); deckN = N.deckLen; updDeck(); setGlow(N.color, true); E.ring.classList.toggle('ccw', N.dir < 0); layHand(0);
  hand.forEach(e => place(e.el, handPose(e.i, modeOf(e)))); blockUntil = performance.now();
}
function deal(N) {
  clearAll(); prep(N); buildSeats(N, false); dealing = true; vis = Object.assign({}, N, { cur: -1 });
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
  const t0 = performance.now(), actor = P.order[P.cur], played = !!N.top && (N.top !== P.top || N.discLen === P.discLen + 1);
  const pen = false, d = diffHand(N.mine);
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
    later(tLand, () => landFx(P, N)); tEnd = tLand + D(pen ? 60 : 160);
    if (N.winner) { later(tLand + D(150), () => celebrate(N.winner)); celebEnd = t0 + tLand + D(1700); }
  }
  d.gone.forEach(e => { temps.add(e.el); e.el.style.zIndex = 440; go(e.el, deckPose(), D(380), { done: () => drop(e.el) }); });
  const delay0 = pen ? tLand + D(120) : 0, stg = D(130), fl = D(470);
  N.order.forEach((id, i) => {
    if (id === me) return; const s = seatOf(id); if (!s) return; const before = cntOf(P, id) - (played && id === actor ? 1 : 0), delta = N.cnt[i] - before;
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
  const myDelay = pen && actor !== me ? delay0 : 0;
  d.add.forEach((e, j) => {
    e.i = hand.indexOf(e); ensureVisible(e); e.fly = true; const from = deckPose(1); place(e.el, from); e.el.style.zIndex = 445;
    const dl = myDelay + j * stg; tEnd = Math.max(tEnd, dl + fl + D(60));
    later(dl, () => { SND.draw(); fanCalc(hand.length); const to = handPose(hand.indexOf(e), 0), fr = deckPose(1);
      const mid = P3((fr.x + to.x) / 2, (fr.y + to.y) / 2 - L.ch * .3, Math.max(fr.z, to.z) + L.ch * .9, (fr.rx + to.rx) / 2, to.rz * .5, 180, 1.06);
      go(e.el, to, fl, { from: fr, mid: [{ p: mid, o: .5 }], done: () => { e.fly = false; layHand(D(160)); } }); });
  });
  if (d.add.length && pendDraw) pendDraw = 0;
  if (pend && !d.gone.length && !played) pend = null;
  if (played && actor === me) pend = null;
  deckN = N.deckLen; later(Math.max(0, delay0 - 1), updDeck);
  const turnAt = played ? tLand : (d.add.length ? myDelay + fl * .6 : 0);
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
  const lgT = mt ? (s.pend > 0 ? (anyOk ? 'Lege eine Sieben oder ziehe ' + s.pend + ' Karten' : 'Keine Sieben – ziehe ' + s.pend + ' Karten') : s.drew ? 'Spiele die gezogene Karte oder passe' : anyOk ? '' : 'Keine passende Karte – ziehe vom Stapel') : logDe(s.log);
  const wild = s.top && RK(s.top) === 'J' && !dealing, key = stT + '|' + lgT + '|' + mt + '|' + (wild ? s.color : '') + '|' + s.drew + '|' + cur + '|' + canAct() + '|' + s.pend;
  if (key === lastHud) return; lastHud = key;
  E.st.textContent = stT; E.st.classList.toggle('me', mt); E.lg.textContent = lgT || '';
  E.me.classList.toggle('on', mt);
  E.pass.classList.toggle('on', mt && s.drew);
  E.rule.style.opacity = (L.ruleClash && mt && s.drew) || dealing ? '0' : '';
  const dkOn = mt && !s.drew; E.dk.classList.toggle('on', dkOn); E.dk.classList.toggle('glow', dkOn && !anyOk); E.dkl.classList.toggle('on', dkOn && (!anyOk || s.pend > 0)); E.dkl.textContent = s.pend > 0 ? '+' + s.pend + ' ziehen' : 'Ziehen';
  const pdOn = s.pend > 0 && !s.winner && !dealing; E.pd.classList.toggle('on', pdOn); if (pdOn) { E.pd.textContent = '+' + s.pend; const pr = proj(L.discX - L.pw * .5, L.pileY - L.ph * .5, 0); E.pd.style.left = Math.round(pr[0]) + 'px'; E.pd.style.top = Math.round(pr[1]) + 'px'; }
  if (wild) { E.chipT.textContent = 'Wunsch: ' + SUITN[s.color]; const pr = proj(L.discX + L.pw * .55, L.pileY - L.ph * .5, 0); E.chip.style.left = Math.round(Math.min(L.w - 120, pr[0] + 6)) + 'px'; E.chip.style.top = Math.round(pr[1] - 10) + 'px'; }
  E.chip.classList.toggle('on', !!wild);
  seats.forEach(st2 => st2.el.classList.toggle('on', cur === st2.id && !s.winner && !dealing)); aim(s.winner || dealing ? null : cur);
  if (mt && !wasMt) { SND.turn(); if (!RM && E.st.animate) E.st.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(.97)', opacity: 1, offset: .65 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' }); } wasMt = mt;
  layHand(D(220));
}
/* Hinweis, warum etwas gerade nicht geht: kleines Messingschild über der Hand */
let hintAt = 0;
function hint(t) {
  const n = performance.now(); if (n - hintAt < 500) return; hintAt = n;
  const el = fxEl('m3-hint', L.w / 2, L.apexY - L.ch * .5 - Math.max(30, L.ch * .3), 730); el.textContent = t; el.style.transform = 'translate(-50%,-50%)';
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
  if (!awake) return; awake = false; clearAll(); shown = null; vis = null; q = []; lastSig = ''; overKey = null; nOpp = 0; L = null;
  root.classList.remove('on'); root.style.display = tl.style.display = 'none'; lastHud = ''; snapS = null;
}
function key(x, e) {
  if (!awake) return; const k = e.key;
  if (pick) { const order = ['R', 'Y', 'G', 'B'];
    if (k === 'Escape') closeWheel(); else if (/^[1-4]$/.test(k)) chooseColor(order[+k - 1]);
    else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowUp') { wSel = (wSel + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : 3)) % 4; E.seg[order[wSel]].focus(); }
    else if ((k === 'Enter' || k === ' ') && wSel >= 0) chooseColor(order[wSel]);
    e.preventDefault(); return; }
  if (k === 'ArrowLeft' || k === 'ArrowRight') { if (!hand.length) return; kSel = clamp((kSel < 0 ? (k === 'ArrowLeft' ? hand.length : -1) : kSel) + (k === 'ArrowLeft' ? -1 : 1), 0, hand.length - 1); ensureVisible(hand[kSel]); setHov(hand[kSel].k); layHand(D(150)); e.preventDefault(); }
  else if ((k === 'Enter' || k === ' ') && kSel >= 0 && hand[kSel]) { tryPlay(hand[kSel].k); e.preventDefault(); }
  else if (k === 'd' || k === 'D' || k === 'z' || k === 'Z') doDraw();
  else if (k === 'p' || k === 'P') doPass();
}
/* Testhilfe (nur lesend): Bildschirmpunkte der Karten und Knöpfe */
function probe() {
  if (!awake || !L || !fan) return { active: false };
  const c = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const tap = i => { const e = hand[i], p = handPose(i, baseMode(e)), last = i === hand.length - 1, u = last ? 0 : -L.cw / 2 + Math.min(fan.sp, L.cw) * .5; const pt = quad(p, u, -L.ch * .22)[0]; return { x: pt[0], y: pt[1] }; };
  const s = vis || shown;
  return { active: true, busy: dealing || q.length > 0 || performance.now() < blockUntil || !!pend || !!pendDraw || vis !== shown, my: myTurn(), can: canAct(), drew: !!(s && s.drew), pick: !!pick, n: hand.length, scroll: !!fan.scroll, phi, maxPhi: fan.maxPhi,
    hand: hand.map((e, i) => Object.assign({ c: e.c, ok: playable(e), vis: !hiddenAt(i), ang: rawAng(i) }, tap(i))), deck: E.dk.classList.contains('on') ? c(E.dk) : null, pass: E.pass.classList.contains('on') ? c(E.pass) : null,
    wheel: pick && E.wh.classList.contains('vis') ? ['R', 'Y', 'G', 'B'].map(k => Object.assign({ c: k }, c(E.seg[k]))) : null,
    over: overBuilt ? [...E.ovb.querySelectorAll('button')].map(b => Object.assign({ t: b.textContent }, c(b))) : null,
    seats: [...seats.values()].map(st2 => ({ id: st2.id, n: st2.n, on: st2.el.classList.contains('on'), x: st2.x, y: st2.y })), top: s && s.top, color: s && s.color, pile: pile.length, deckN };
}
MP.mmProbe = probe;
return { frame, sleep, key, probe };
}


/* ================= Blackjack ================= */
const BJ_SUITS = ['S', 'H', 'D', 'C'];
const BJ_SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
const bjCard = c => typeof c === 'string' && /^[SHDC](A|2|3|4|5|6|7|8|9|10|J|Q|K)$/.test(c);
const bjTotals = hand => { let t = 0, aces = 0; for (const c of hand) { const r = c.slice(1); if (r === 'A') { aces++; t += 1; } else if (r === 'J' || r === 'Q' || r === 'K') t += 10; else t += +r; } return { low: t, best: (aces && t + 10 <= 21) ? t + 10 : t, soft: aces > 0 && t + 10 <= 21 }; };
const bjTotal = hand => bjTotals(hand).best;
const bjBust = hand => bjTotals(hand).low > 21;
const bjIsBJ = hand => hand.length === 2 && bjTotal(hand) === 21;
const okBJ = s => isObj(s) && (s.disc === undefined || Array.isArray(s.disc)) && isObj(s.hands) && Array.isArray(s.order) && s.order.length >= 1 && s.order.length <= 5 &&
  s.order.every(v => typeof v === 'string' && v.length < 20) && int(s.cur, 0, s.order.length) && ['play', 'dealer', 'done'].includes(s.phase) &&
  (s.nextDealerAt === undefined || Number.isFinite(s.nextDealerAt)) &&
  (s.doubled === undefined || (isObj(s.doubled) && Object.values(s.doubled).every(v => typeof v === 'boolean'))) &&
  (s.names === undefined || (isObj(s.names) && Object.values(s.names).every(v => typeof v === 'string' && v.length <= 20))) &&
  isObj(s.dealer) && Array.isArray(s.dealer.hand) && s.dealer.hand.every(bjCard) && isObj(s.stood) && isObj(s.results) &&
  (s.winner === null || typeof s.winner === 'string') && typeof s.log === 'string' &&
  s.order.every(id => { const h = s.hands[id]; return Array.isArray(h) ? h.every(bjCard) : typeof h === 'number'; });
function bjDraw1(s) { if (!s.deck.length) { const used = new Set(); if (s.dealer && Array.isArray(s.dealer.hand)) s.dealer.hand.forEach(c => used.add(c)); if (s.hands) Object.values(s.hands).forEach(h => { if (Array.isArray(h)) h.forEach(c => used.add(c)); }); const pool = (Array.isArray(s.disc) && s.disc.length ? s.disc.splice(0) : []); const fresh = []; for (const su of BJ_SUITS) for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) { const c = su + r; if (!used.has(c) && !pool.includes(c)) fresh.push(c); } s.deck = M.shuffle(pool.concat(fresh)); } return s.deck.length ? s.deck.pop() : null; }
function bjAdvance(s) { s.cur++; while (s.cur < s.order.length && s.stood[s.order[s.cur]]) s.cur++; if (s.cur >= s.order.length) { s.phase = 'dealer'; s.nextDealerAt = performance.now() + 900; } }
function bjResults(s) {
  const dTot = bjTotal(s.dealer.hand), dBust = bjBust(s.dealer.hand), dBJ = bjIsBJ(s.dealer.hand);
  s.order.forEach(id => { const h = s.hands[id]; if (!Array.isArray(h)) { s.results[id] = 'lose'; return; }
    if (bjBust(h)) s.results[id] = 'lose'; else if (bjIsBJ(h)) s.results[id] = dBJ ? 'push' : 'bj';
    else if (dBust) s.results[id] = 'win'; else if (bjTotal(h) > dTot) s.results[id] = 'win'; else if (bjTotal(h) === dTot) s.results[id] = 'push'; else s.results[id] = 'lose'; });
  s.winner = s.order.find(id => s.results[id] === 'win' || s.results[id] === 'bj') || null;
  s.log = dBust ? 'Dealer überkauft – alle Stehenden gewinnen' : 'Dealer hat ' + dTot;
}
const BJ_RES = { win: 'Gewonnen', lose: 'Verloren', push: 'Unentschieden', bj: 'Blackjack!' };
const BJV = makeBJView();
MP.add({ id: 'blackjack', title: 'Blackjack', desc: 'Gegen den Dealer: 21 erreichen, ohne zu überbieten.', min: 1, max: 5, proMax: 5, ownOver: true,
  /* Öffentlicher Stand: die verdeckte Dealer-Karte bleibt bis zur Dealer-Phase verborgen. */
  public(s) {
    const p = Object.assign({}, s);
    if (Array.isArray(s.deck)) { p.deckN = s.deck.length; p.deck = []; }
    if (Array.isArray(s.disc)) p.disc = [];
    /* Spieler-Blätter liegen beim Blackjack offen auf dem Tisch und bleiben sichtbar;
       nur die verdeckte Dealer-Karte wird bis zur Dealer-Phase zurückgehalten. */
    if (s.dealer && Array.isArray(s.dealer.hand)) p.dealer = s.phase === 'play' ? { hand: [s.dealer.hand[0]], n: s.dealer.hand.length } : { hand: s.dealer.hand.slice(), n: s.dealer.hand.length };
    return p;
  },
  init(pl) {
    const d = []; for (const su of BJ_SUITS) for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) d.push(su + r); M.shuffle(d);
    const s = { deck: d, disc: [], dealer: { hand: [] }, hands: {}, names: {}, order: pl.map(p => p.id), cur: 0, phase: 'play', stood: {}, doubled: {}, results: {}, winner: null, log: 'Dealer steht bei 17', nextDealerAt: 0 };
    s.order.forEach(id => { s.hands[id] = [s.deck.pop(), s.deck.pop()]; if (bjIsBJ(s.hands[id])) s.stood[id] = true; });
    (pl || []).forEach(p => { if (p && p.id) s.names[p.id] = String(p.name || 'Spieler').slice(0, 14); });
    s.dealer.hand = [s.deck.pop(), s.deck.pop()];
    s.cur = -1; bjAdvance(s); /* bjAdvance zählt erst hoch: ab -1 starten, sonst wird der erste Spieler übersprungen */ if (s.phase === 'play' && s.cur >= s.order.length) { s.phase = 'dealer'; s.nextDealerAt = performance.now() + 900; }
    return s;
  },
  turn: s => !okBJ(s) || s.phase !== 'play' ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okBJ(s) || !isObj(a) || typeof pid !== 'string') return false;
    if (s.phase !== 'play' || s.order[s.cur] !== pid) return false;
    const h = s.hands[pid]; if (!Array.isArray(h)) return false;
    const nm = (pl.find(p => p.id === pid) || {}).name;
    if (a.k === 'hit') { const c = bjDraw1(s); if (!c) return false; h.push(c); s.log = nm + ' zieht ' + c.slice(1) + BJ_SYM[c[0]]; if (bjBust(h) || bjTotal(h) === 21) { s.stood[pid] = true; bjAdvance(s); } return true; }
    if (a.k === 'stand') { s.stood[pid] = true; s.log = nm + ' steht bei ' + bjTotal(h); bjAdvance(s); return true; }
    if (a.k === 'double') { if (h.length !== 2) return false; const c = bjDraw1(s); if (!c) return false; h.push(c); s.doubled[pid] = true; s.stood[pid] = true; s.log = nm + ' verdoppelt'; bjAdvance(s); return true; }
    return false;
  },
  tick(s, t) {
    if (!okBJ(s) || s.phase !== 'dealer') return false;
    if (t < (s.nextDealerAt || 0)) return false;
    const tot = bjTotal(s.dealer.hand);
    if (bjBust(s.dealer.hand) || tot >= 17) { s.phase = 'done'; bjResults(s); return true; }
    const c = bjDraw1(s); if (!c) { s.phase = 'done'; bjResults(s); return true; }
    s.dealer.hand.push(c); s.nextDealerAt = t + 900; return true;
  },
  bot(s, pid) {
    const h = s.hands[pid]; if (!Array.isArray(h)) return { k: 'stand' };
    const t = bjTotal(h);
    if (h.length === 2 && t === 11) return { k: 'double' };
    return t < 17 ? { k: 'hit' } : { k: 'stand' };
  },
  result(s) {
    if (!okBJ(s) || s.phase !== 'done') return null;
    const winners = [];
    s.order.forEach(id => { const r = s.results[id]; let p = 0; if (r === 'bj') p = 150 * (s.doubled[id] ? 2 : 1); else if (r === 'win') p = 100 * (s.doubled[id] ? 2 : 1); if (p > 0) winners.push({ id, pts: p }); });
    const pts = winners.reduce((a, w) => a + w.pts, 0);
    const nm = id => (s.names && s.names[id]) || id;
    const lines = s.order.map(id => { const h = s.hands[id]; return nm(id).slice(0, 14) + ': ' + (Array.isArray(h) ? bjTotal(h) : '?') + ' – ' + (BJ_RES[s.results[id]] || ''); });
    return { winner: winners.length === 1 ? winners[0].id : null, winners, pts, lines };
  },
  draw: (x, dt) => { if (!okBJ(x.s)) throw new Error('bad state'); BJV.frame(x, dt); }, sleep: () => BJV.sleep(),
  key(x, e) { const s = x.s; if (!okBJ(s) || x.over) return; if (s.phase !== 'play' || s.order[s.cur] !== x.me) { if (/^[hsd]$/i.test(e.key)) BJV.deny(); return; } if (/^d$/i.test(e.key) && (s.hands[x.me] || []).length !== 2) { BJV.deny('Verdoppeln geht nur mit zwei Karten'); return; }
    if (e.key === 'h' || e.key === 'H') x.act({ k: 'hit' }); else if (e.key === 's' || e.key === 'S') x.act({ k: 'stand' }); else if (e.key === 'd' || e.key === 'D') x.act({ k: 'double' }); } });
/* ---------- Blackjack: 3D-Casino-Tisch (DOM über dem Canvas) ----------
   Halbrunder Tisch mit Lederbande und Goldkante, Kartenschlitten, Chip-Ablage des Dealers,
   Setzfelder mit Chip-Stapeln je Spieler, Karten fliegen aus dem Schlitten, die verdeckte
   Dealer-Karte wird aufgedeckt, Gewinne/Verluste als Chip-Flüge. Nur Darstellung. */
function makeBJView() {
const SERIF = 'Didot,"Bodoni 72","Bodoni MT","Playfair Display",Georgia,"Times New Roman",serif';
const SANS = '"Avenir Next",Avenir,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const OKC = /^[SHDC](?:A|2|3|4|5|6|7|8|9|10|J|Q|K)$/;
const DEG = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const f1 = v => (Math.round(v * 10) / 10).toString();
const RMQ = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
let RM = !!(RMQ && RMQ.matches);
if (RMQ) { const f = e => { RM = e.matches; }; if (RMQ.addEventListener) RMQ.addEventListener('change', f); else if (RMQ.addListener) RMQ.addListener(f); }
const D = ms => RM ? 0 : ms;
const SND = {
  deal: () => K.beep(1300, 650, .03, 'triangle', .02), flip: () => K.beep(900, 1400, .05, 'triangle', .025),
  chip: () => { K.beep(2400, 1800, .03, 'triangle', .02); K.beep(2100, 1600, .03, 'triangle', .016, .05); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => K.beep(f, f * 1.003, .35, 'sine', .04, i * .09)),
  bj: () => [659, 784, 988, 1318, 1568].forEach((f, i) => K.beep(f, f * 1.003, .4, 'sine', .04, i * .08)),
  lose: () => K.beep(300, 180, .25, 'sine', .035), push: () => K.beep(520, 520, .12, 'sine', .03)
};
const DE = { J: 'B', Q: 'D', K: 'K', A: 'A' }, deR = r => DE[r] || r;
const PIPS = { 2: [[50, 12], [50, 88]], 3: [[50, 12], [50, 50], [50, 88]], 4: [[25, 12], [75, 12], [25, 88], [75, 88]], 5: [[25, 12], [75, 12], [50, 50], [25, 88], [75, 88]],
  6: [[25, 12], [75, 12], [25, 50], [75, 50], [25, 88], [75, 88]], 7: [[25, 12], [75, 12], [50, 31], [25, 50], [75, 50], [25, 88], [75, 88]],
  8: [[25, 12], [75, 12], [50, 31], [25, 50], [75, 50], [50, 69], [25, 88], [75, 88]], 9: [[25, 11], [75, 11], [25, 37], [75, 37], [50, 50], [25, 63], [75, 63], [25, 89], [75, 89]],
  10: [[25, 11], [75, 11], [50, 24], [25, 37], [75, 37], [25, 63], [75, 63], [50, 76], [25, 89], [75, 89]] };
const SVG = {
  H: '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 90C22 68 5 51 5 31 5 16 16 6 30 6c9 0 16 5 20 13 4-8 11-13 20-13 14 0 25 10 25 25 0 20-17 37-45 59z"/></svg>',
  D: '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 3C60 21 72 36 88 50 72 64 60 79 50 97 40 79 28 64 12 50 28 36 40 21 50 3z"/></svg>',
  C: '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 5a20 20 0 0 0-18.6 27.4A20 20 0 1 0 45 66c-1 11-5 19-13 27h36c-8-8-12-16-13-27a20 20 0 1 0 13.6-33.6A20 20 0 0 0 50 5z"/></svg>',
  S: '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 4C38 24 7 38 7 61c0 13 10 22 22 22 7 0 13-3 17-9-1 9-5 16-13 21h34c-8-5-12-12-13-21 4 6 10 9 17 9 12 0 22-9 22-22C93 38 62 24 50 4z"/></svg>',
  CR: '<svg viewBox="0 0 100 70"><path fill="currentColor" d="M8 60 3 14l24 22L50 2l23 34 24-22-5 46z"/><rect fill="currentColor" x="8" y="62" width="84" height="7" rx="2"/><g fill="#fff8dc"><circle cx="3" cy="14" r="5"/><circle cx="50" cy="3" r="6"/><circle cx="97" cy="14" r="5"/></g></svg>',
  W: '<svg viewBox="0 0 100 100"><path d="M50 3C54 38 62 46 97 50 62 54 54 62 50 97 46 62 38 54 3 50 38 46 46 38 50 3Z" fill="currentColor"/></svg>'
};
const NOISE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .8 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .12 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E";
const CHIPC = [['#b3243b', '#e0566a'], ['#17805a', '#3cc489'], ['#1d1a15', '#5a5248'], ['#2552a3', '#5b8ee0'], ['#6a3fa0', '#a07ad6']];
const CSS = `
.b3,.b3t{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;font-family:${SANS};color:#f4ecd8;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.b3{z-index:4;opacity:0;transition:opacity .45s ease}.b3.on{opacity:1}.b3t{z-index:5}
.b3 *,.b3t *{box-sizing:border-box}
.b3 button,.b3t button{font-family:inherit;-webkit-appearance:none;appearance:none;margin:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.b3-pl{position:absolute;left:0;top:0;transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transform-origin:50% 100%}
.b3-pl>*{position:absolute;left:0;top:0}
.b3-tb{width:100%;height:100%;border-style:solid;border-color:transparent;border-radius:0 0 50% 50%/0 0 100% 100%;background:radial-gradient(ellipse at 50% 30%,rgba(160,40,60,.28),rgba(0,0,0,0) 60%) padding-box,url("${NOISE}") padding-box,radial-gradient(ellipse at 50% 20%,#5a1424 0%,#3c0c18 50%,#22060d 100%) padding-box,linear-gradient(180deg,#2a1a10,#120a06) border-box;box-shadow:inset 0 0 0 1px rgba(0,0,0,.6),inset 0 2vmin 6vmin rgba(0,0,0,.55),0 4vmin 9vmin rgba(0,0,0,.7)}
.b3-rl{width:100%;height:100%;border-radius:0 0 50% 50%/0 0 100% 100%;pointer-events:none;box-shadow:inset 0 0 0 var(--rim) #1b100a,inset 0 0 0 calc(var(--rim) + 1px) #6f561a,inset 0 0 0 calc(var(--rim) + 3px) #f2dc95,inset 0 0 0 calc(var(--rim) + 5px) #8f6f20,inset 0 0 0 calc(var(--rim) + 6px) rgba(0,0,0,.5)}
.b3-rl::before{content:"";position:absolute;left:0;top:0;width:100%;height:100%;border-radius:inherit;background:radial-gradient(ellipse at 50% 0%,rgba(0,0,0,0) 0,rgba(0,0,0,0) 99%);box-shadow:inset 0 calc(var(--rim)*-.35) calc(var(--rim)*.6) rgba(255,230,190,.08)}
.b3-tx{width:100%;height:100%;overflow:visible;pointer-events:none}
.b3-tx text{font-family:${SERIF};fill:rgba(246,227,161,.7);letter-spacing:.18em}
.b3-tx .sm{font-family:${SANS};font-weight:600;fill:rgba(212,175,55,.5);letter-spacing:.3em}
.b3-tx .ln{fill:none;stroke:rgba(212,175,55,.45);stroke-width:1.2}
.b3-tr{border-radius:.5em;background:linear-gradient(#0d0907,#1d140e);box-shadow:inset 0 .3em .6em rgba(0,0,0,.9),0 0 0 .12em #6f561a,0 0 0 .2em #2a1a10,0 .3em .6em rgba(0,0,0,.5)}
.b3-sh{border-radius:.35em;background:linear-gradient(160deg,#3a2a1c,#1b120b 60%,#0c0805);box-shadow:inset 0 0 0 .08em #8f6f20,inset 0 0 0 .2em rgba(0,0,0,.5),0 .4em .8em rgba(0,0,0,.6)}
.b3-sh::after{content:"";position:absolute;left:14%;right:14%;top:10%;bottom:42%;border-radius:.2em;background:repeating-linear-gradient(45deg,rgba(212,175,55,.2) 0 1px,rgba(0,0,0,0) 1px 5px),linear-gradient(#27231c,#0b0a09);box-shadow:0 0 0 1px #c9a43a}
.b3-dc{border-radius:.3em;background:linear-gradient(#120c08,#22170f);box-shadow:inset 0 .2em .5em rgba(0,0,0,.9),0 0 0 .1em #6f561a}
.b3-ch{position:absolute;left:0;top:0;width:var(--chd);height:var(--chd);margin:calc(var(--chd)/-2) 0 0 calc(var(--chd)/-2);border-radius:50%;background:radial-gradient(circle,var(--c1) 0 34%,#f4ecd8 34% 37%,var(--c1) 37% 62%,rgba(0,0,0,0) 62%),repeating-conic-gradient(from 0deg,var(--c1) 0 22.5deg,#f4ecd8 22.5deg 30deg,var(--c1) 30deg 45deg),var(--c1);box-shadow:inset 0 0 0 1px rgba(0,0,0,.35),0 calc(var(--chd)*.05) 0 #e6dcc4,0 calc(var(--chd)*.09) 0 var(--c0),0 calc(var(--chd)*.12) calc(var(--chd)*.14) rgba(0,0,0,.5)}
.b3-ch::after{content:"";position:absolute;left:30%;top:30%;width:40%;height:40%;border-radius:50%;border:1px dashed rgba(246,227,161,.65)}
.b3-sp{width:var(--sd);height:var(--sd);margin:calc(var(--sd)/-2) 0 0 calc(var(--sd)/-2);border-radius:50%;border:2px solid rgba(212,175,55,.6);box-shadow:inset 0 0 0 4px rgba(0,0,0,.18),inset 0 0 0 5px rgba(212,175,55,.25),0 0 0 0 rgba(246,227,161,0);transition:box-shadow .4s,border-color .4s}
.b3-sp.me{border-color:#f6e3a1}
.b3-sp.on{border-color:#fff3cf;box-shadow:inset 0 0 0 4px rgba(0,0,0,.18),inset 0 0 0 5px rgba(212,175,55,.35),0 0 calc(var(--sd)*.35) calc(var(--sd)*.08) rgba(246,227,161,.45);animation:b3pulse 1.6s ease-in-out infinite}
@keyframes b3pulse{50%{box-shadow:inset 0 0 0 4px rgba(0,0,0,.18),inset 0 0 0 5px rgba(212,175,55,.35),0 0 calc(var(--sd)*.2) calc(var(--sd)*.03) rgba(246,227,161,.25)}}
.bc{width:var(--cw);height:var(--ch);font-size:calc(var(--cw)/5);transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transform-origin:50% 50%}
.bc>.f,.bc>.b{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:.5em;-webkit-backface-visibility:hidden;backface-visibility:hidden}
.bc>.b{transform:rotateY(180deg);overflow:hidden;background:radial-gradient(ellipse at 50% 50%,rgba(212,175,55,.17) 0%,rgba(212,175,55,0) 58%),repeating-linear-gradient(45deg,rgba(212,175,55,.15) 0 .04em,rgba(0,0,0,0) .04em .36em),repeating-linear-gradient(-45deg,rgba(212,175,55,.15) 0 .04em,rgba(0,0,0,0) .04em .36em),linear-gradient(160deg,#27231c 0%,#100e0b 62%,#0b0a09 100%);box-shadow:0 .05em 0 #f1e9d6,0 .11em 0 #a3957a,0 .3em .6em rgba(0,0,0,.45)}
.bc>.b::before{content:"";position:absolute;left:.2em;top:.2em;right:.2em;bottom:.2em;border-radius:.36em;border:.06em solid #c9a43a;box-shadow:inset 0 0 0 .13em rgba(11,10,9,.92),inset 0 0 0 .18em rgba(212,175,55,.5)}
.bc>.b::after{content:"lux";position:absolute;left:50%;top:50%;width:2.3em;height:1.42em;margin:-.71em 0 0 -1.15em;border-radius:50%;border:.045em solid #d4af37;background:radial-gradient(ellipse,#1f1b15,#0b0a09 78%);font:italic 400 1.15em/1.28 ${SERIF};color:#ecd38c;text-align:center}
.bc>.f{overflow:hidden;color:var(--sc);background:radial-gradient(ellipse at 28% 14%,rgba(255,255,252,.95) 0%,rgba(255,255,252,0) 52%),linear-gradient(160deg,#fbf7ec 0%,#f2eadb 52%,#ddd0b0 100%);box-shadow:0 .05em 0 #f1e9d6,0 .11em 0 #a3957a,0 .3em .6em rgba(0,0,0,.45)}
.bc>.f::before{content:"";position:absolute;left:.2em;top:.2em;right:.2em;bottom:.2em;border-radius:.36em;border:.045em solid rgba(170,134,46,.55)}
.bc>.f::after{content:"";position:absolute;left:0;top:0;width:100%;height:100%;background:linear-gradient(122deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.08) 27%,rgba(255,255,255,0) 43%,rgba(0,0,0,0) 72%,rgba(60,40,10,.14) 100%)}
.bc.lo>.f::after{background-color:rgba(9,8,6,.42)}
.bH,.bD{--sc:#b3243b;--sl:#e0566a;--sd:#6e1222}.bS,.bC{--sc:#1d1a15;--sl:#57504a;--sd:#0b0a09}
.bc svg{display:block;width:100%;height:100%;overflow:visible}
.bc .ix{position:absolute;left:.26em;top:.3em;width:1.02em;text-align:center;font:600 1.22em/1 ${SERIF};letter-spacing:-.04em}
.bc .ix.u{left:auto;top:auto;right:.26em;bottom:.3em;transform:rotate(180deg)}
.bc .ix.tn{letter-spacing:-.12em;margin-left:-.06em}
.bc .ix i{display:block;width:.66em;height:.66em;margin:.12em auto 0}
.bc .pa{position:absolute;left:1.08em;right:1.08em;top:1.02em;bottom:1.02em}
.bc .pp{position:absolute;width:1.08em;height:1.08em;margin:-.54em 0 0 -.54em}
.bc .pp.dn{transform:rotate(180deg)}
.bc .ac{position:absolute;left:50%;top:50%;width:3.5em;height:3.5em;margin:-1.75em 0 0 -1.75em;border-radius:50%;background:radial-gradient(circle at 42% 34%,#fffef8,#efe5cc 70%,#dccb9f);box-shadow:inset 0 0 0 .05em rgba(170,134,46,.7),inset 0 0 0 .2em rgba(255,255,255,.5),inset 0 0 0 .25em rgba(170,134,46,.35)}
.bc .ac i{position:absolute;left:20%;top:20%;width:60%;height:60%;filter:drop-shadow(0 .05em .04em rgba(0,0,0,.28))}
.bc .cf{position:absolute;left:1.04em;right:1.04em;top:1.02em;bottom:1.02em;border-radius:.34em;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,rgba(255,255,255,.25),rgba(255,255,255,0) 60%),linear-gradient(165deg,var(--sl) 0%,var(--sc) 48%,var(--sd) 100%);box-shadow:inset 0 0 0 .05em #f6e3a1,inset 0 0 0 .13em rgba(0,0,0,.22),inset 0 0 0 .17em rgba(246,227,161,.55)}
.bc .cf b{position:absolute;left:0;right:0;top:50%;margin-top:-.58em;text-align:center;font:400 2.5em/1.16 ${SERIF};color:#fbf3dc;text-shadow:0 .06em .14em rgba(0,0,0,.35)}
.bc .cf .cr{position:absolute;left:50%;top:9%;width:1.5em;height:1.05em;margin-left:-.75em;color:#f6e3a1}
.bc .cf .cp{position:absolute;left:50%;bottom:8%;width:.95em;height:.95em;margin-left:-.475em;color:#fbf3dc}
.b3-bb{width:0;height:0;transform-origin:0 0;pointer-events:none}
.b3-bb>div{position:absolute;left:0;bottom:0;transform:translateX(-50%);white-space:nowrap;text-align:center}
.b3-pt{display:inline-block;padding:.22em .3em .22em .8em;border-radius:1em;background:rgba(11,10,9,.8);box-shadow:0 0 0 1px rgba(212,175,55,.3),0 4px 14px rgba(0,0,0,.5);font:600 var(--fs)/1.3 ${SANS};color:#e9e0cc;transition:box-shadow .35s,color .35s}
.b3-pt.on{color:#f6e3a1;box-shadow:0 0 0 1px rgba(246,227,161,.85),0 0 20px rgba(212,175,55,.45),0 4px 14px rgba(0,0,0,.5)}
.b3-pt .nm{display:inline-block;max-width:var(--nw);overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}
.b3-pt .tt{display:inline-block;min-width:1.9em;margin-left:.4em;padding:0 .4em;border-radius:1em;background:linear-gradient(#f6e3a1,#d4af37 60%,#a8852a);color:#1a1408;font-weight:700;font-size:.92em;line-height:1.55;box-shadow:0 1px 0 #fff6d0 inset,0 2px 6px rgba(0,0,0,.45)}
.b3-pt .tt.bu{background:linear-gradient(#e0566a,#b8283f 60%,#7a1526);color:#fff3cf}
.b3-pt .tt.no{display:none}
.b3-rs{display:block;margin-bottom:.35em;font:400 calc(var(--fs)*1.45)/1 ${SERIF};letter-spacing:.02em;opacity:0;transform:translateY(.4em) scale(.8);transition:opacity .4s,transform .5s cubic-bezier(.2,1.3,.35,1);text-shadow:0 2px 10px rgba(0,0,0,.8)}
.b3-rs.on{opacity:1;transform:none}
.b3-rs.win,.b3-rs.bj{background:linear-gradient(#fff6d2,#f6e3a1 28%,#d4af37 60%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 4px rgba(0,0,0,.8));text-shadow:none}
.b3-rs.lose{color:#e5718a}.b3-rs.push{color:#cfc6b2}
.b3-hint{padding:.62em 1.15em;border-radius:1.4em;font:600 14px/1.2 ${SANS};color:#fff3cf;background:linear-gradient(#3a2c16,#1d150a);box-shadow:0 0 0 1px rgba(246,227,161,.65),0 1px 0 rgba(255,246,208,.35) inset,0 3px 0 #0a0704,0 12px 26px rgba(0,0,0,.6)}
.b3-hud{position:absolute;left:0;width:100%;z-index:350;text-align:center;pointer-events:none}
.b3-st{font:400 var(--sf)/1.15 ${SERIF};color:#e9e0cc;transition:color .35s}
.b3-st.me{color:#f6e3a1;text-shadow:0 0 20px rgba(212,175,55,.35)}
.b3-lg{margin-top:.3em;font:500 var(--lf)/1.3 ${SANS};color:#9a917f;min-height:1.3em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 12px}
.b3-bar{position:absolute;left:0;width:100%;z-index:360;display:flex;justify-content:center;gap:var(--bg);pointer-events:none;opacity:0;transform:translateY(14px);transition:opacity .3s,transform .4s cubic-bezier(.2,1.2,.3,1)}
.b3-bar.on{opacity:1;transform:none}
.b3-bar button{pointer-events:none;height:var(--bh);min-width:var(--bwm);padding:0 1.1em;border-radius:calc(var(--bh)/2);border:1px solid rgba(212,175,55,.35);cursor:pointer;font:600 var(--bfs)/1 ${SANS};color:#efe6d2;background:linear-gradient(#2e2a23,#191612);box-shadow:0 1px 0 rgba(255,255,255,.08) inset,0 3px 0 #0a0908,0 10px 22px rgba(0,0,0,.45)}
.b3-bar.on button{pointer-events:auto}
.b3-bar button.pri{border:0;color:#1a1408;background:linear-gradient(#f6e3a1,#d4af37 55%,#b08d2c);box-shadow:0 1px 0 #fff6d0 inset,0 3px 0 #7a5f1c,0 10px 22px rgba(0,0,0,.45)}
.b3-bar button:active{transform:translateY(2px)}
.b3-bar button.hide{display:none}
@media (hover:none){.b3-bar button small{display:none}}
.b3-bar button small{display:block;margin-top:.25em;font-size:.62em;letter-spacing:.14em;opacity:.6;text-transform:uppercase}
.b3-ov{position:absolute;left:0;top:0;width:100%;height:100%;z-index:900;display:none;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(11,10,9,.45),rgba(5,4,3,.84));opacity:0;transition:opacity .45s}
.b3-ov.on{display:flex}.b3-ov.vis{opacity:1}
.b3-ov .pn{pointer-events:auto;width:min(360px,90vw);padding:28px 26px 22px;border-radius:22px;background:linear-gradient(#18160f,#0e0d0a);border:1px solid rgba(212,175,55,.42);box-shadow:0 1px 0 rgba(246,227,161,.1) inset,0 30px 80px rgba(0,0,0,.75),0 0 60px rgba(212,175,55,.08);text-align:center;transform:translateY(22px) scale(.96);transition:transform .55s cubic-bezier(.2,1.2,.3,1)}
.b3-ov.vis .pn{transform:none}
.b3-ov .k{font:600 11px/1 ${SANS};letter-spacing:.34em;color:#b8995a}
.b3-ov h2{margin:14px 0 0;font:400 34px/1.1 ${SERIF};color:#f4ecd8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.b3-ov h2.gd{background:linear-gradient(#fff4c8,#f6e3a1 30%,#d4af37 62%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent}
.b3-ov .rule{width:56px;height:1px;background:#d4af37;margin:16px auto 12px}
.b3-ov .ln{font:500 15px/1.6 ${SANS};color:#9a917f}
.b3-ov .ln .me{color:#f6e3a1}
.b3-ov .bt{display:block;width:100%;height:48px;margin-top:12px;border-radius:14px;border:1px solid rgba(212,175,55,.28);background:linear-gradient(#2e2a23,#211e19);color:#efe6d2;font:600 16px/46px ${SANS};cursor:pointer;box-shadow:0 1px 0 rgba(255,255,255,.07) inset,0 3px 0 #0a0908}
.b3-ov .bt.pri{margin-top:20px;background:linear-gradient(#f6e3a1,#d4af37 55%,#b08d2c);color:#1a1408;border:0;box-shadow:0 1px 0 #fff6d0 inset,0 3px 0 #7a5f1c,0 10px 22px rgba(0,0,0,.45)}
.b3-fx{position:absolute;left:0;top:0;z-index:700;pointer-events:none;white-space:nowrap}
.b3-bn{font:400 var(--bf)/1 ${SERIF};letter-spacing:.02em;background:linear-gradient(#fff6d2,#f6e3a1 28%,#d4af37 60%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .06em .12em rgba(0,0,0,.75))}
.b3-sub{font:600 var(--lf)/1 ${SANS};letter-spacing:.2em;text-transform:uppercase;color:#f6e3a1;text-shadow:0 2px 8px rgba(0,0,0,.8)}
.b3-lf{position:absolute;left:0;top:0;z-index:720;pointer-events:none;background:linear-gradient(135deg,#fff8dc,#f6e3a1 28%,#d4af37 58%,#a8862c 82%,#e9cf7a);border-radius:1px}
.b3-vg{position:absolute;left:0;top:0;width:100%;height:100%;z-index:600;pointer-events:none;background:radial-gradient(ellipse at 50% 40%,rgba(11,10,9,.15),rgba(5,4,3,.7) 78%)}
@media (prefers-reduced-motion:reduce){.b3-sp.on{animation:none}.b3-bar,.b3-rs,.b3-ov .pn{transition:none}}
`;
let root = null, tl = null, pl = null, awake = false, X = null, L = null, gen = 0, me = '', frames = 0;
const E = {};
let shown = null, q = [], lastSig = '', blockUntil = 0, snapS = null, snapQ = -1, overKey = null, overAt = 0, overBuilt = false, celebEnd = 0, lastHud = '';
let spots = new Map(), dealerCards = [];
const timers = new Set(), temps = new Set();
const mk = (tag, cls, par) => { const e = document.createElement(tag); if (cls) e.className = cls; if (par) par.appendChild(e); return e; };
const tplC = {};
const icon = k => { let t = tplC[k]; if (!t) { const tp = document.createElement('template'); tp.innerHTML = SVG[k]; t = tplC[k] = tp.content.firstChild; } return t.cloneNode(true); };
function later(ms, fn) { const g = gen; if (!(ms > 0)) { fn(); return; } const id = setTimeout(() => { timers.delete(id); if (g === gen && awake) fn(); }, ms); timers.add(id); }
// ---- Posen in Tischkoordinaten (px auf der Tischplatte, z nach oben) ----
const TS = p => 'translate3d(' + f1(p.x - L.cw / 2) + 'px,' + f1(p.y - L.ch / 2) + 'px,' + f1(p.z || 0) + 'px) rotateZ(' + f1(p.rz || 0) + 'deg) rotateY(' + f1(p.ry || 0) + 'deg) scale(' + (p.s || 1) + ')';
function stopA(el) { const a = el._a; el._a = null; if (a) { try { a.cancel(); } catch (e) {} } }
function place(el, p) { stopA(el); el._p = p; el.style.transform = TS(p); }
function go(el, p, dur, o) {
  o = o || {}; const to = TS(p);
  if (!(dur > 0) || RM || !el.animate) { place(el, p); if (o.done) later(0, o.done); return; }
  const from = o.from ? TS(o.from) : (el._p ? TS(el._p) : to); stopA(el); el._p = p; el.style.transform = to;
  const kf = [{ transform: from }]; (o.mid || []).forEach(m => kf.push({ transform: TS(m.p), offset: m.o })); kf.push({ transform: to });
  const a = el.animate(kf, { duration: dur, delay: o.delay || 0, easing: o.ease || 'cubic-bezier(.22,.75,.25,1)', fill: 'backwards' });
  el._a = a; a.onfinish = () => { if (el._a === a) el._a = null; if (o.done) o.done(); };
}
/* Tischpunkt -> Bildschirm (für flache Effekte) */
function proj(px, py, pz) {
  const t = L.tt * DEG, d = L.TH - py, x3 = L.left + px, y3 = L.yBot - d * Math.cos(t) - (pz || 0) * Math.sin(t), z3 = -d * Math.sin(t) + (pz || 0) * Math.cos(t), k = L.P / Math.max(1, L.P - z3);
  return [L.ox + (x3 - L.ox) * k, L.oy + (y3 - L.oy) * k];
}
function ensure() {
  if (root) return;
  mk('style', '', document.head).textContent = CSS;
  root = mk('div', 'b3', document.body); root.style.display = 'none';
  tl = mk('div', 'b3t', document.body); tl.style.display = 'none';
  pl = mk('div', 'b3-pl', root);
  E.tb = mk('div', 'b3-tb', pl); E.rl = mk('div', 'b3-rl', pl);
  E.tx = mk('div', '', pl); E.tr = mk('div', 'b3-tr', pl); E.sh = mk('div', 'b3-sh', pl); E.dc = mk('div', 'b3-dc', pl);
  E.trChips = mk('div', '', pl); E.trChips.style.transformStyle = 'preserve-3d';
  E.dlab = mk('div', 'b3-bb', pl); const dl = mk('div', '', E.dlab); E.dres = mk('span', 'b3-rs', dl); const dp = mk('span', 'b3-pt', dl); E.dnm = mk('span', 'nm', dp); E.dnm.textContent = 'Dealer'; E.dtt = mk('b', 'tt no', dp);
  E.hud = mk('div', 'b3-hud', root); E.st = mk('div', 'b3-st', E.hud); E.lg = mk('div', 'b3-lg', E.hud);
  E.bar = mk('div', 'b3-bar', root);
  const btn = (t, sub, k, pri) => { const b = mk('button', pri ? 'pri' : '', E.bar); b.type = 'button'; b.textContent = t; const s = mk('small', '', b); s.textContent = sub; b.addEventListener('click', () => { K.audio(); if (canAct()) { E.bar.classList.remove('on'); X.act({ k }); } }); return b; };
  E.hit = btn('Karte', 'Taste H', 'hit', true); E.stand = btn('Stehen', 'Taste S', 'stand'); E.dbl = btn('Verdoppeln', 'Taste D', 'double');
  const o = E.ov = mk('div', 'b3-ov', tl); const pn = mk('div', 'pn', o); mk('div', 'k', pn).textContent = 'LUX.ARCADE';
  E.ovt = mk('h2', '', pn); mk('div', 'rule', pn); E.ovl = mk('div', 'ln', pn); E.ovb = mk('div', '', pn);
}
function cardEl(c) { const el = mk('div', 'bc', pl); mk('div', 'f', el); mk('div', 'b', el); el._c = undefined; setFace(el, c); return el; }
function setFace(el, c) {
  if (el._c === c) return; el._c = c; const f = el.firstChild; f.textContent = '';
  if (!c || !OKC.test(c)) { f.className = 'f'; return; }
  const s = c[0], r = c.slice(1); f.className = 'f b' + s;
  ['t', 'u'].forEach(k => { const ix = mk('b', 'ix' + (k === 'u' ? ' u' : '') + (r === '10' ? ' tn' : ''), f); const rs = mk('span', '', ix); rs.textContent = deR(r); if (r === '6' || r === '9') rs.style.textDecoration = 'underline'; mk('i', '', ix).appendChild(icon(s)); });
  if (PIPS[r]) { const pa = mk('div', 'pa', f); PIPS[r].forEach(([x, y]) => { const p = mk('i', 'pp' + (y > 55 ? ' dn' : ''), pa); p.style.left = x + '%'; p.style.top = y + '%'; p.appendChild(icon(s)); }); }
  else if (r === 'A') { const a = mk('div', 'ac', f); mk('i', '', a).appendChild(icon(s)); }
  else { const cf = mk('div', 'cf', f); mk('i', 'cr', cf).appendChild(icon(r === 'J' ? 'W' : 'CR')); mk('b', '', cf).textContent = deR(r); mk('i', 'cp', cf).appendChild(icon(s)); }
}
function chipEl(ci, par) { const el = mk('div', 'b3-ch', par || pl); const c = CHIPC[ci % CHIPC.length]; el.style.setProperty('--c1', c[0]); el.style.setProperty('--c0', shade(c[0])); return el; }
const shade = hex => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.round(v * .55)); return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')'; };
const chipT = (x, y, z) => 'translate3d(' + f1(x) + 'px,' + f1(y) + 'px,' + f1(z) + 'px)';
const bbT = (x, y, z) => 'translate3d(' + f1(x) + 'px,' + f1(y) + 'px,' + f1(Math.max(z || 0, L.ch * .62)) + 'px) rotateX(' + (-L.tt) + 'deg)';

// ---- Layout ----
function layout(n) {
  const w = innerWidth, h = innerHeight;
  if (L && L.w === w && L.h === h && L.n === n) return false;
  const port = h > w * 1.08, top = Math.round(66 * Math.min(1, w / 640) + 6);
  const bh = Math.round(clamp(h * .062, 46, 56)), barY = h - bh - Math.round(clamp(h * .025, 12, 26)), hudH = Math.round(clamp(h * .088, 54, 76));
  const yBot = barY - hudH - 6, yTop = top + (port ? 10 : 34), tt = port ? 26 : 40, P = Math.round(Math.max(w, h) * 1.25), ox = w / 2, oy = Math.round(h * .42);
  const TW = Math.round(port ? w * 1.14 : Math.min(w * .94, (yBot - yTop) * 2.45));
  const t = tt * DEG; let TH = (yBot - yTop) * 1.5;
  for (let k = 0; k < 30; k++) { const y3 = yBot - TH * Math.cos(t), z3 = -TH * Math.sin(t), sy = oy + (y3 - oy) * P / (P - z3); TH *= 1 + (sy - yTop) / Math.max(40, yBot - yTop) * .6; TH = clamp(TH, 80, 4000); }
  TH = Math.round(Math.min(TH, TW * (port ? 1.75 : .62)));
  const cw = Math.round(clamp(Math.min(TW * (port ? .13 : .072), TH * .16), 34, 92)), ch = Math.round(cw * 1.5), rim = Math.round(clamp(TW * .028, 10, 30));
  L = { w, h, n, port, top, bh, barY, hudH, yBot, yTop, tt, P, ox, oy, TW, TH, cw, ch, rim, fs: Math.round(clamp(cw * .2, 11, 15)), left: Math.round(w / 2 - TW / 2) };
  const S = root.style, V = (k, v) => { S.setProperty(k, v); tl.style.setProperty(k, v); };
  V('--cw', cw + 'px'); V('--ch', ch + 'px'); V('--rim', rim + 'px'); V('--chd', Math.round(cw * .56) + 'px'); V('--sd', Math.round(cw * 1.25) + 'px');
  V('--fs', Math.round(clamp(cw * .2, 11, 15)) + 'px'); V('--sf', Math.round(clamp(w * .024, 19, 28)) + 'px'); V('--lf', Math.round(clamp(w * .012, 11, 14)) + 'px');
  V('--bf', Math.round(clamp(w * .06, 40, 84)) + 'px'); V('--bh', bh + 'px'); V('--bfs', Math.round(clamp(bh * .32, 15, 18)) + 'px'); V('--bwm', Math.round(clamp(w * .27, 100, 150)) + 'px'); V('--bg', Math.round(clamp(w * .02, 8, 16)) + 'px');
  S.perspective = P + 'px'; S.perspectiveOrigin = ox + 'px ' + oy + 'px';
  Object.assign(pl.style, { width: TW + 'px', height: TH + 'px', transform: 'translate3d(' + L.left + 'px,' + (yBot - TH) + 'px,0) rotateX(' + tt + 'deg)' });
  // Aufdruck: Bögen mit Schrift und Linien
  const ax = TW / 2, ay = TH * .02, r1x = TW * .3, r1y = TH * .5;
  E.tx.innerHTML = '<svg class="b3-tx" viewBox="0 0 ' + TW + ' ' + TH + '" width="' + TW + '" height="' + TH + '"><defs><path id="b3a1" d="M' + f1(ax - r1x) + ' ' + f1(ay) + ' A' + f1(r1x) + ' ' + f1(r1y) + ' 0 0 0 ' + f1(ax + r1x) + ' ' + f1(ay) + '"/><path id="b3a2" d="M' + f1(ax - r1x * .82) + ' ' + f1(ay) + ' A' + f1(r1x * .82) + ' ' + f1(r1y * .82) + ' 0 0 0 ' + f1(ax + r1x * .82) + ' ' + f1(ay) + '"/></defs>' +
    '<path class="ln" d="M' + f1(ax - r1x * 1.08) + ' ' + f1(ay) + ' A' + f1(r1x * 1.08) + ' ' + f1(r1y * 1.08) + ' 0 0 0 ' + f1(ax + r1x * 1.08) + ' ' + f1(ay) + '"/>' +
    '<text font-size="' + Math.round(clamp(TW * .022, 11, 26)) + '" text-anchor="middle"><textPath href="#b3a1" startOffset="50%">BLACKJACK ZAHLT 3 ZU 2</textPath></text>' +
    '<text class="sm" font-size="' + Math.round(clamp(TW * .011, 7, 13)) + '" text-anchor="middle"><textPath href="#b3a2" startOffset="50%">DEALER ZIEHT BIS 16 · STEHT AB 17</textPath></text></svg>';
  // Dealer-Bereich: Chip-Ablage, Kartenschlitten, Ablage
  const trW = TW * (port ? .34 : .24), trH = TH * (port ? .045 : .075);
  Object.assign(E.tr.style, { width: f1(trW) + 'px', height: f1(trH) + 'px', fontSize: f1(cw / 5) + 'px', transform: chipT(TW / 2 - trW / 2, TH * .012, 0) });
  E.trChips.innerHTML = ''; const cols = port ? 5 : 6;
  for (let i = 0; i < cols; i++) for (let j = 0; j < 5; j++) { const c = chipEl(i, E.trChips); c.style.transform = chipT(TW / 2 - trW / 2 + trW * (i + .5) / cols, TH * .012 + trH * .55, 1 + j * cw * .05); }
  const shW = cw * 1.3, shH = ch * .95; L.shoe = { x: TW * (port ? .86 : .8), y: TH * .07 + shH / 2 };
  Object.assign(E.sh.style, { width: f1(shW) + 'px', height: f1(shH) + 'px', fontSize: f1(cw / 5) + 'px', transform: chipT(L.shoe.x - shW / 2, L.shoe.y - shH / 2, 0) + ' rotateZ(-12deg)' });
  Object.assign(E.dc.style, { width: f1(cw * 1.15) + 'px', height: f1(ch * .8) + 'px', fontSize: f1(cw / 5) + 'px', transform: chipT(TW * (port ? .14 : .2) - cw * .57, TH * .07, 0) + ' rotateZ(10deg)' });
  L.dealer = { x: TW / 2, y: TH * (port ? .16 : .26) };
  E.dlab.style.transform = port ? bbT(L.dealer.x, L.dealer.y + ch * 1.12, 0) : bbT(L.dealer.x + cw * 1.9, L.dealer.y + ch * .1, 0);
  // Setzfelder auf dem Bogen; ich sitze in der Mitte
  const sl = []; const step = n > 1 ? Math.min(port ? 34 : 30, (port ? 136 : 124) / (n - 1)) : 0;
  const cx = TW / 2, cy = -TH * (port ? .02 : .12), rx = TW * (port ? .39 : .41), ry = TH * (port ? .88 : .9);
  for (let i = 0; i < n; i++) { const a = (90 + (i - (n - 1) / 2) * step) * DEG; sl.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), rot: (a / DEG - 90) }); }
  L.slots = sl;
  root.style.setProperty('--nw', Math.round(clamp(n > 1 ? Math.hypot(sl[1].x - sl[0].x, sl[1].y - sl[0].y) * .9 - 40 : 140, 40, 140)) + 'px');
  E.hud.style.top = Math.round(yBot + 8) + 'px'; E.bar.style.top = barY + 'px';
  return true;
}
function seatOrder(order) { // Reihenfolge der Plätze von links nach rechts, ich in der Mitte
  const n = order.length, mi = order.indexOf(me); if (mi < 0) return order.slice();
  const rest = []; for (let k = 1; k < n; k++) rest.push(order[(mi + k) % n]);
  const mid = Math.floor((n - 1) / 2), out = new Array(n); out[mid] = me; let l = mid - 1, r = mid + 1, i = 0;
  while (i < rest.length) { if (r < n) out[r++] = rest[i++]; if (i < rest.length && l >= 0) out[l--] = rest[i++]; }
  return out.reverse(); // vom Spieler aus gesehen: Erster Platz rechts (Uhrzeigersinn vom Dealer aus)
}
// ---- Plätze ----
function localToPlane(sp, lx, ly) { const r = sp.rot * DEG; return { x: sp.x + lx * Math.cos(r) - ly * Math.sin(r), y: sp.y + lx * Math.sin(r) + ly * Math.cos(r) }; }
function cardPose(sp, k, n) { const s = sp.id === me ? 1.18 : 1, sx = L.cw * .36 * s, p = localToPlane(sp, (k - (n - 1) / 2) * sx, -L.cw * (L.port ? 1.12 : 1.35) * s - k * L.ch * .05); return { x: p.x, y: p.y, z: 1 + k * .6, rz: sp.rot + (k - (n - 1) / 2) * 2, ry: 0, s }; }
function dealerPose(k, n) { const sx = L.cw * .62; return { x: L.dealer.x + (k - (n - 1) / 2) * sx, y: L.dealer.y, z: 1 + k * .6, rz: 0, ry: 0, s: 1 }; }
const shoePose = () => ({ x: L.shoe.x, y: L.shoe.y, z: L.ch * .3, rz: -12, ry: 180, s: .9 });
function buildSpots(N) {
  spots.forEach(s => { s.ring.remove(); s.bb.remove(); s.cards.forEach(c => c.remove()); s.chips.forEach(c => c.remove()); }); spots = new Map();
  seatOrder(N.order).forEach((id, i) => {
    const sl = L.slots[i]; const ring = mk('div', 'b3-sp' + (id === me ? ' me' : ''), pl); ring.style.transform = chipT(sl.x, sl.y, .5);
    const bb = mk('div', 'b3-bb', pl), box = mk('div', '', bb), rs = mk('span', 'b3-rs', box), pt = mk('span', 'b3-pt', box), nm = mk('span', 'nm', pt), tt = mk('b', 'tt no', pt);
    nm.textContent = id === me ? 'Du' : String(X.nm(id) || '?').slice(0, 16);
    const sp = { id, i, x: sl.x, y: sl.y, rot: sl.rot, ring, bb, rs, pt, tt, cards: [], chips: [], bet: 0 };
    const lp = labelAt(sp); bb.style.transform = bbT(lp.x, lp.y, 0);
    spots.set(id, sp);
  });
}
/* Namensschild unter dem Setzfeld; am Rand so weit nach innen geschoben, dass Name und Punkte ganz im Bild bleiben */
function labelAt(sp) {
  const p = L.port && Math.abs(sp.rot) > 40 ? { x: sp.x, y: sp.y + L.cw * 1.3 } : localToPlane(sp, 0, L.cw * 1.25), half = parseFloat(root.style.getPropertyValue('--nw')) / 2 + L.fs * 3.1;
  for (let k = 0; k < 3; k++) { const x = proj(p.x, p.y, L.ch * .62)[0], t = clamp(x, half + 4, L.w - half - 4); if (Math.abs(t - x) < .5) break; p.x += (t - x) * 1.15; }
  return p;
}
function betPose(sp, stack, j) { const p = localToPlane(sp, (stack - (sp.dbl ? .5 : 0)) * L.cw * .62, 0); return chipT(p.x, p.y, 1 + j * L.cw * .055); }
function setBet(sp, dbl, anim) {
  const want = dbl ? 8 : 4; sp.dbl = dbl;
  while (sp.chips.length < want) { const j = sp.chips.length, el = chipEl(j < 4 ? 0 : 3); sp.chips.push(el); if (anim && !RM && el.animate) { const p = localToPlane(sp, 0, L.cw * 1.8); el.style.transform = betPose(sp, j >= 4 ? 1 : 0, j % 4); el.animate([{ transform: chipT(p.x, p.y, 70), opacity: 0 }, { transform: betPose(sp, j >= 4 ? 1 : 0, j % 4 + 5), opacity: 1, offset: .62 }, { transform: betPose(sp, j >= 4 ? 1 : 0, j % 4), opacity: 1, offset: .8 }, { transform: betPose(sp, j >= 4 ? 1 : 0, j % 4 + 1.2), opacity: 1, offset: .9 }, { transform: betPose(sp, j >= 4 ? 1 : 0, j % 4), opacity: 1 }], { duration: 520, delay: (j % 4) * 85, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }); } }
  sp.chips.forEach((el, j) => { el.style.transform = betPose(sp, j >= 4 ? 1 : 0, j % 4); });
  if (anim) SND.chip();
}
function addCard(arr, c, pose, from, delay, flip) {
  const el = cardEl(c); arr.push(el); el._flipTo = c;
  if (!from) { place(el, pose); return el; }
  const mid = { x: (from.x + pose.x) / 2, y: (from.y + pose.y) / 2, z: Math.max(from.z, pose.z) + L.ch * .8, rz: (from.rz + pose.rz) / 2 + rnd(-20, 20), ry: flip ? 90 : 180, s: 1.05 };
  place(el, from); go(el, pose, D(480), { from, mid: [{ p: mid, o: .5 }], delay, done: null });
  if (!flip) el._p = pose;
  later(delay, SND.deal);
  return el;
}
function reflow(sp, n, dur) { sp.cards.forEach((el, k) => { const p = cardPose(sp, k, n); if (el._p && Math.abs(el._p.x - p.x) < .3 && Math.abs(el._p.y - p.y) < .3) return; go(el, p, dur); }); }

// ---- Zustand prüfen ----
const bjT = hand => { let t = 0, a = 0; for (const c of hand) { const r = c.slice(1); if (r === 'A') { a++; t += 1; } else if (r === 'J' || r === 'Q' || r === 'K') t += 10; else t += +r; } return { low: t, best: a && t + 10 <= 21 ? t + 10 : t, soft: a > 0 && t + 10 <= 21 }; };
function snap(s) {
  const order = Array.isArray(s.order) ? s.order.filter(v => typeof v === 'string' && v.length <= 40).slice(0, 6) : [];
  const H = s.hands && typeof s.hands === 'object' ? s.hands : {}, hands = {};
  order.forEach(id => { const h = H[id]; hands[id] = Array.isArray(h) ? h.filter(c => typeof c === 'string' && OKC.test(c)).slice(0, 12) : []; });
  const dh = s.dealer && Array.isArray(s.dealer.hand) ? s.dealer.hand.filter(c => typeof c === 'string' && OKC.test(c)).slice(0, 12) : [];
  const phase = ['play', 'dealer', 'done'].includes(s.phase) ? s.phase : 'play';
  const dn = phase === 'play' ? Math.max(dh.length, Number.isInteger(s.dealer && s.dealer.n) ? Math.min(12, s.dealer.n) : dh.length) : dh.length;
  const o = { seq: Number.isFinite(+s.seq) ? +s.seq : 0, order, hands, dealer: phase === 'play' ? dh.slice(0, 1) : dh, dn, phase, cur: s.cur | 0,
    stood: Object.assign({}, s.stood || {}), doubled: Object.assign({}, s.doubled || {}), results: Object.assign({}, s.results || {}), log: typeof s.log === 'string' ? s.log.slice(0, 80) : '' };
  o.ok = order.length >= 1 && new Set(order).size === order.length;
  o.sig = [o.seq, o.phase, o.cur, order.join(','), order.map(id => hands[id].join('')).join('|'), o.dealer.join(''), o.dn, JSON.stringify(o.doubled), JSON.stringify(o.results), o.log].join('#');
  return o;
}
const curId = N => N.phase === 'play' ? N.order[N.cur] : null;

// ---- Szenen ----
function clearAll() {
  gen++; timers.forEach(clearTimeout); timers.clear(); temps.forEach(el => { stopA(el); el.remove(); }); temps.clear();
  spots.forEach(s => { s.ring.remove(); s.bb.remove(); s.cards.forEach(c => c.remove()); s.chips.forEach(c => c.remove()); }); spots = new Map();
  dealerCards.forEach(c => c.remove()); dealerCards = []; hideOver(); celebEnd = 0;
}
function sync(N) {
  clearAll(); layout(N.order.length); buildSpots(N);
  spots.forEach(sp => { const h = N.hands[sp.id]; h.forEach((c, k) => addCard(sp.cards, c, cardPose(sp, k, h.length))); setBet(sp, !!N.doubled[sp.id]); });
  for (let k = 0; k < N.dn; k++) { const el = addCard(dealerCards, N.dealer[k] || null, dealerPose(k, N.dn)); if (!N.dealer[k]) place(el, Object.assign({}, dealerPose(k, N.dn), { ry: 180 })); }
  if (N.phase === 'done') showResults(N, true);
}
function deal(N) {
  clearAll(); layout(N.order.length); buildSpots(N);
  const ids = seatOrder(N.order).slice().reverse(); let dl = D(250), stp = D(170);
  spots.forEach(sp => setBet(sp, false, true));
  const from = shoePose();
  for (let r = 0; r < 2; r++) {
    ids.forEach(id => { const sp = spots.get(id), h = N.hands[id]; if (!sp || r >= h.length) return; addCard(sp.cards, h[r], cardPose(sp, r, Math.max(2, h.length)), from, dl, true); dl += stp; });
    if (r < N.dn) { const c = N.dealer[r] || null, p = dealerPose(r, N.dn); if (c) addCard(dealerCards, c, p, from, dl, true); else { const el = addCard(dealerCards, null, Object.assign({}, p, { ry: 180 }), from, dl, false); el._p = Object.assign({}, p, { ry: 180 }); } dl += stp; }
  }
  spots.forEach(sp => { const h = N.hands[sp.id]; for (let k = 2; k < h.length; k++) { addCard(sp.cards, h[k], cardPose(sp, k, h.length), from, dl, true); dl += stp; } });
  for (let k = 2; k < N.dn; k++) { addCard(dealerCards, N.dealer[k] || null, dealerPose(k, N.dn), from, dl, !!N.dealer[k]); dl += stp; }
  blockUntil = performance.now() + dl + D(450);
  later(dl + D(400), () => { spots.forEach(sp => updLabel(sp, N)); updDealer(N); });
}
function step(P, N) {
  if (!P || N.order.join('|') !== P.order.join('|')) { if (N.seq > 3 && N.phase !== 'play') sync(N); else deal(N); return; }
  const shrink = N.order.some(id => N.hands[id].length < P.hands[id].length || N.hands[id].slice(0, P.hands[id].length).join('') !== P.hands[id].join('')) || N.dn < P.dn || (P.phase !== 'play' && N.phase === 'play');
  if (shrink) { deal(N); return; }
  let dl = 0; const from = shoePose();
  spots.forEach(sp => {
    const a = P.hands[sp.id], b = N.hands[sp.id];
    if (!!N.doubled[sp.id] !== !!P.doubled[sp.id]) { setBet(sp, !!N.doubled[sp.id], true); dl += D(260); }
    if (b.length > a.length) { reflow(sp, b.length, D(260)); for (let k = a.length; k < b.length; k++) { addCard(sp.cards, b[k], cardPose(sp, k, b.length), from, dl, true); dl += D(260); } }
  });
  // Dealer: verdeckte Karte aufdecken, dann neue Karten
  if (P.phase === 'play' && N.phase !== 'play') {
    const hole = dealerCards[1];
    if (hole && N.dealer[1]) { setFace(hole, N.dealer[1]); const p = dealerPose(1, N.dn), up = Object.assign({}, p, { z: L.ch * .8, ry: 90, rz: -7, s: 1.16 }); go(hole, p, D(680), { from: Object.assign({}, p, { ry: 180 }), mid: [{ p: up, o: .5 }], delay: dl }); later(dl + D(260), SND.flip); dl += D(620); }
  }
  if (N.dn > dealerCards.length || N.dealer.length > P.dealer.length) {
    for (let k = dealerCards.length; k < N.dn; k++) { addCard(dealerCards, N.dealer[k] || null, dealerPose(k, N.dn), from, dl, !!N.dealer[k]); dl += D(260); }
    dealerCards.forEach((el, k) => { const p = Object.assign({}, dealerPose(k, N.dn), { ry: el._c ? 0 : 180 }); if (k < P.dn) go(el, p, D(300), { delay: 0 }); });
  }
  later(dl + D(380), () => { spots.forEach(sp => updLabel(sp, N)); updDealer(N); });
  if (N.phase === 'done' && P.phase !== 'done') { later(dl + D(450), () => showResults(N, false)); celebEnd = performance.now() + dl + D(2400); }
  blockUntil = performance.now() + Math.max(D(120), dl + D(380));
}
function tick2(el, t) { if (el.textContent === t) return; const was = el.textContent; el.textContent = t; if (was && !RM && el.animate) el.animate([{ transform: 'scale(1.7)' }, { transform: 'scale(1)' }], { duration: 340, easing: 'cubic-bezier(.2,1.3,.35,1)' }); }
function updLabel(sp, N) {
  const h = N.hands[sp.id]; if (!h.length) { sp.tt.classList.add('no'); return; }
  const t = bjT(h), bust = t.low > 21, bj = h.length === 2 && t.best === 21;
  sp.tt.classList.remove('no'); sp.tt.classList.toggle('bu', bust);
  tick2(sp.tt, bust ? String(t.low) : bj ? 'BJ' : t.soft && t.best !== 21 && N.phase === 'play' && !N.stood[sp.id] ? (t.low) + '/' + t.best : String(t.best));
  sp.cards.forEach(el => el.classList.toggle('lo', bust));
}
function updDealer(N) {
  const t = bjT(N.dealer), hide = N.phase === 'play'; E.dtt.classList.toggle('no', !N.dealer.length); E.dtt.classList.toggle('bu', t.low > 21);
  tick2(E.dtt, hide ? t.best + ' + ?' : t.low > 21 ? String(t.low) : String(t.best));
}
const RES = { win: 'Gewonnen', lose: 'Verloren', push: 'Push', bj: 'Blackjack!' };
function showResults(N, quiet) {
  const dt = bjT(N.dealer); E.dres.textContent = dt.low > 21 ? 'Überkauft' : ''; E.dres.className = 'b3-rs' + (dt.low > 21 ? ' lose on' : '');
  let mine = null;
  spots.forEach((sp, id) => {
    const r = N.results[id]; if (!RES[r]) return; if (id === me) mine = r;
    sp.rs.textContent = RES[r] + (r === 'win' ? ' +' + (N.doubled[id] ? 200 : 100) : r === 'bj' ? ' +' + (N.doubled[id] ? 300 : 150) : ''); sp.rs.className = 'b3-rs ' + r + ' on';
    if (quiet) return;
    if (r === 'win' || r === 'bj') { // Gewinn: Chips fliegen aus der Ablage zum Platz
      const n = Math.min(8, (r === 'bj' ? 6 : 4) * (N.doubled[id] ? 2 : 1) / (N.doubled[id] ? 2 : 1) * (N.doubled[id] ? 2 : 1));
      for (let j = 0; j < n; j++) { const el = chipEl(j % 2 ? 1 : 3); temps.add(el); const p = localToPlane(sp, L.cw * (sp.dbl ? 1.25 : .9) + (j >= 4 ? L.cw * .6 : 0), L.cw * .15), to = chipT(p.x, p.y, 1 + (j % 4) * L.cw * .055), fr = chipT(L.TW / 2 + rnd(-30, 30), L.TH * .05, 4);
        el.style.transform = to; if (!RM && el.animate) el.animate([{ transform: fr, opacity: .3 }, { transform: to, opacity: 1 }], { duration: 520, delay: j * 70, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'backwards' }); later(j * 70, SND.chip); }
    } else if (r === 'lose') { // Verlust: Einsatz wandert in die Ablage
      sp.chips.forEach((el, j) => { const fr = el.style.transform, to = chipT(L.TW / 2 + rnd(-30, 30), L.TH * .05, 4); if (!RM && el.animate) { const a = el.animate([{ transform: fr, opacity: 1 }, { transform: to, opacity: 0 }], { duration: 520, delay: j * 50, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' }); a.onfinish = () => { el.style.opacity = 0; }; } else el.style.opacity = 0; });
    }
  });
  if (quiet) return;
  const sp = spots.get(me), pt = sp ? proj(sp.x, sp.y - L.cw * 1.4, 0) : [L.w / 2, L.h / 2];
  if (mine === 'bj') { SND.bj(); banner('Blackjack!', L.w / 2, L.h * .42, 'Zahlt 3 zu 2', 1.15, 2400); goldLeaf(L.w / 2, L.h * .42, 60, Math.min(L.w, L.h) * .4, 2400); vignette(); }
  else if (mine === 'win') { SND.win(); banner('Gewonnen', L.w / 2, L.h * .42, dt.low > 21 ? 'Dealer überkauft' : 'Du schlägst den Dealer', 1, 2200); goldLeaf(pt[0], pt[1], 40, L.cw * 2.4, 2200); vignette(); }
  else if (mine === 'push') { SND.push(); banner('Push', pt[0], pt[1] - L.ch * .4, 'Einsatz zurück', .6, 1800); }
  else if (mine === 'lose') { SND.lose(); banner(bjT(N.hands[me] || []).low > 21 ? 'Überkauft' : 'Verloren', pt[0], pt[1] - L.ch * .4, 'Dealer gewinnt', .6, 1800); }
}
// ---- Effekte (flach, über allem) ----
function fxEl(cls, x, y) { const el = mk('div', 'b3-fx ' + (cls || ''), tl); el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; temps.add(el); return el; }
function drop(el) { temps.delete(el); stopA(el); el.remove(); }
function anim(el, kf, dur, o) { if (RM || !el.animate) { later(Math.min(dur, 900), () => drop(el)); return; } const a = el.animate(kf, Object.assign({ duration: dur, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }, o || {})); a.onfinish = () => drop(el); }
function banner(text, x, y, sub, big, dur) {
  const el = fxEl('', x, y); el.style.transform = 'translate(-50%,-50%)'; el.style.textAlign = 'center';
  const t = mk('div', 'b3-bn', el); t.textContent = text; t.style.fontSize = 'calc(var(--bf) * ' + (big || 1) + ')';
  if (sub) { const s = mk('div', 'b3-sub', el); s.textContent = sub; s.style.marginTop = '.6em'; }
  const hw = el.offsetWidth / 2 + 10; if (hw * 2 < L.w) el.style.left = Math.round(clamp(x, hw, L.w - hw)) + 'px'; // Schriftzug nie über den Rand
  anim(el, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.55)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.08)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .72 }, { opacity: 0, transform: 'translate(-50%,-62%) scale(1.02)' }], dur || 1400);
}
function vignette() { const el = mk('div', 'b3-vg', tl); temps.add(el); anim(el, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }], 2400, { easing: 'ease' }); }
function goldLeaf(cx, cy, n, spread, life) {
  if (RM || !document.body.animate) return;
  for (let i = 0; i < Math.min(n, 80); i++) {
    const el = mk('i', 'b3-lf', tl), w = rnd(4, 9), h = w * rnd(.55, 1.35); temps.add(el); el.style.width = f1(w) + 'px'; el.style.height = f1(h) + 'px';
    const an = rnd(-172, -8) * DEG, sp = rnd(.3, 1) * spread * 2.6, vx = Math.cos(an) * sp, vy = Math.sin(an) * sp, vt = rnd(55, 125), k = 2.6, sw = rnd(5, 20), om = rnd(3, 7), ph = rnd(0, 6.3), sec = life * rnd(.75, 1.2) / 1000, rz = rnd(0, 360), wx = rnd(-600, 600);
    const kf = [0, .08, .2, .4, .6, .8, 1].map(f => { const t = f * sec, e = (1 - Math.exp(-k * t)) / k, x = cx + vx * e + sw * Math.sin(om * t + ph) * Math.min(1, t * 2), y = cy + vy * e + vt * t;
      return { offset: f, opacity: f < .7 ? 1 : (1 - f) / .3, transform: 'translate3d(' + f1(x) + 'px,' + f1(y) + 'px,0) rotateZ(' + f1(rz) + 'deg) rotateX(' + f1(wx * f) + 'deg)' }; });
    const a = el.animate(kf, { duration: sec * 1000, delay: rnd(0, 150), easing: 'linear', fill: 'both' }); a.onfinish = () => drop(el);
  }
}
// ---- Ergebnis-Fenster ----
function showOver(r) {
  const w = r.winner, ws = Array.isArray(r.winners) ? r.winners : [], iWon = ws.some(x => x && x.id === me) || w === me;
  E.ovt.textContent = iWon ? 'Gewonnen' : ws.length ? 'Runde vorbei' : 'Das Haus gewinnt'; E.ovt.className = iWon ? 'gd' : '';
  E.ovl.textContent = ''; (Array.isArray(r.lines) ? r.lines : []).forEach(l => { mk('div', '', E.ovl).textContent = String(l).slice(0, 60); });
  if (r.startedAt) { const sec = Math.max(0, Math.round((performance.now() - r.startedAt) / 1000)); mk('div', '', E.ovl).textContent = 'Spielzeit: ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  let rw = null; try { if (window.LuxProgress && LuxProgress.lastReward && LuxProgress.lastReward.game === 'blackjack' && Date.now() - LuxProgress.lastReward.at < 20000) rw = LuxProgress.lastReward; } catch (e) {}
  if (rw) mk('div', '', E.ovl).textContent = '+' + rw.gain + ' XP' + (rw.laurels ? ' · +' + rw.laurels + (rw.laurels === 1 ? ' Lorbeer' : ' Lorbeeren') : '');
  E.ovb.textContent = ''; const c = X.ctl || {};
  const b = (label, fn, pri) => { const bt = mk('button', 'bt' + (pri ? ' pri' : ''), E.ovb); bt.type = 'button'; bt.textContent = label; bt.addEventListener('click', () => { K.audio(); hideOver(); if (fn) fn(); }); };
  const back = () => { if (c.leave) c.leave(); location.href = 'games.html'; };
  if (X.isHost) { b('Neue Runde', c.again, true); if (X.net) b('Zur Lobby', c.lobby); b('Zurück zu den Spielen', back); }
  else { b('Neue Runde', () => { if (c.rematch) c.rematch(); }, true); b('Zurück zu den Spielen', back); }
  E.ov.classList.add('on'); void E.ov.offsetWidth; E.ov.classList.add('vis'); overBuilt = true;
}
function hideOver() { if (!E.ov) return; E.ov.classList.remove('vis', 'on'); overBuilt = false; }
/* Hinweis, warum gerade nichts geht */
let denyAt = 0, wasOn = false;
function deny(t) {
  const n = performance.now(); if (!awake || !L || n - denyAt < 700) return; denyAt = n; K.beep(260, 190, .1, 'sine', .035);
  const el = fxEl('b3-hint', L.w / 2, L.yBot - 26); el.textContent = t || 'Du bist noch nicht dran'; el.style.transform = 'translate(-50%,-50%)';
  anim(el, [{ opacity: 0, transform: 'translate(-50%,-20%) scale(.86)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .12 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,-70%) scale(.98)' }], 1700, { easing: 'ease-out' });
}
// ---- Pro Bild ----
const canAct = () => !!(awake && shown && X && !X.over && shown.phase === 'play' && shown.order[shown.cur] === me && !q.length && performance.now() >= blockUntil);
function hud() {
  const s = shown; if (!s) return; const cur = curId(s), mt = canAct(), h = s.hands[me] || [];
  const stT = s.phase === 'done' ? 'Runde beendet' : s.phase === 'dealer' ? 'Der Dealer spielt …' : cur === me ? 'Du bist dran' : cur ? String(X.nm(cur) || '?').slice(0, 18) + ' ist dran' : '';
  const t = bjT(h), lgT = cur === me && s.phase === 'play' ? 'Du hast ' + (t.soft && t.best < 21 ? t.low + ' oder ' + t.best : t.best) + ' – Karte, Stehen' + (h.length === 2 ? ' oder Verdoppeln' : '') : s.log;
  const key = stT + '|' + lgT + '|' + mt + '|' + h.length + '|' + cur;
  if (key === lastHud) return; lastHud = key;
  E.st.textContent = stT; E.st.classList.toggle('me', cur === me); E.lg.textContent = lgT;
  E.bar.classList.toggle('on', mt); if (mt && !wasOn) { K.beep(587, 587, .09, 'sine', .03); K.beep(880, 880, .14, 'sine', .028, .09); if (!RM && E.st.animate) E.st.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }); } wasOn = mt; E.dbl.classList.toggle('hide', h.length !== 2);
  spots.forEach(sp => { const on = sp.id === cur; sp.ring.classList.toggle('on', on); sp.pt.classList.toggle('on', on); });
}
function frame(x) {
  X = x; me = x.me; ensure(); if (!awake) { awake = true; root.style.display = tl.style.display = ''; frames = 0; } if (++frames === 2) root.classList.add('on');
  let sn = null; const sq = x.s && x.s.seq;
  if (x.s !== snapS || sq !== snapQ) { snapS = x.s; snapQ = sq; try { sn = snap(x.s || {}); } catch (e) { sn = null; } }
  if (sn && sn.ok && sn.sig !== lastSig) { lastSig = sn.sig; q.push(sn); if (q.length > 5) { const last = q[q.length - 1]; q.length = 0; last.jump = true; q.push(last); } }
  if (shown && layout(shown.order.length)) { const N = shown; sync(N); spots.forEach(sp => updLabel(sp, N)); updDealer(N); lastHud = ''; }
  const t = performance.now();
  if (q.length && t >= blockUntil) { const N = q.shift(), P = shown; shown = N; if (N.jump && P) { sync(N); spots.forEach(sp => updLabel(sp, N)); updDealer(N); } else step(P, N); lastHud = ''; }
  hud();
  if (x.res) { if (overKey !== x.res) { overKey = x.res; overAt = Math.max(t + D(1200), celebEnd); } if (!overBuilt && t >= overAt && !q.length) showOver(x.res); }
  else if (overKey) { overKey = null; hideOver(); }
}
function sleep() {
  if (!awake) return; awake = false; clearAll(); shown = null; q = []; lastSig = ''; overKey = null; L = null; snapS = null; lastHud = '';
  root.classList.remove('on'); root.style.display = tl.style.display = 'none';
}
function probe() {
  if (!awake || !L) return { active: false }; const c = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  return { active: true, can: canAct(), phase: shown && shown.phase, hit: c(E.hit), stand: c(E.stand), dbl: E.dbl.classList.contains('hide') ? null : c(E.dbl), over: overBuilt ? [...E.ovb.querySelectorAll('button')].map(b => Object.assign({ t: b.textContent }, c(b))) : null };
}
MP.bjProbe = probe;
return { frame, sleep, canAct, deny };
}

})();
