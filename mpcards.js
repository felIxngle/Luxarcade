/* Mau-Mau und Blackjack (Mehrspieler, Host rechnet). Canvas-Darstellung im Lux-Stil:
   abgerundete Karten, Onyx/Elfenbein/Gold, Serifen-Ränge. Deutsche UI. */
(() => {
'use strict';
const K = Kit, M = Mini, { T } = M, ctx = K.ctx;
const SERIF = 'Didot,"Bodoni 72","Playfair Display",Georgia,"Times New Roman",serif';
const SANS = '"Avenir Next",Avenir,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const isObj = a => !!a && typeof a === 'object' && !Array.isArray(a);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const COL = { R: '#b8283f', Y: '#d99a2b', G: '#1e8c5a', B: '#2a5db0' };
const COLL = { R: '#e0566a', Y: '#f5c45a', G: '#3cc489', B: '#5b8ee0' };
const COLD = { R: '#7a1526', Y: '#9a6a14', G: '#0f5a39', B: '#163a75' };
const SUIT = { R: '♥', Y: '♦', G: '♣', B: '♠' };
const SUITNAME = { R: 'Herz', Y: 'Karo', G: 'Kreuz', B: 'Pik' };
const NAME = { R: 'Rot', Y: 'Gelb', G: 'Grün', B: 'Blau' };
function cardFace(x, y, w, h, c, opt) {
  opt = opt || {};
  ctx.save();
  ctx.beginPath(); K.rr(x, y, w, h, Math.min(10, w * .12)); ctx.closePath();
  if (c === null) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#27231c'); g.addColorStop(1, '#0b0a09'); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,.55)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(212,175,55,.35)'; ctx.beginPath(); K.rr(x + w * .09, y + h * .06, w * .82, h * .88, 6); ctx.stroke();
    ctx.fillStyle = '#d4af37'; ctx.font = 'italic 400 ' + Math.round(w * .26) + 'px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('lux', x + w / 2, y + h / 2);
  } else {
    const col = c[0], suitCol = COL[col], light = COLL[col], dark = COLD[col];
    const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, light); g.addColorStop(.45, suitCol); g.addColorStop(1, dark); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(246,227,161,.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.ellipse(x + w * .3, y + h * .22, w * .34, h * .16, -.5, 0, 7); ctx.fill();
    const rank = c.slice(1);
    ctx.fillStyle = '#fbf6ea'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '400 ' + Math.round(h * .34) + 'px ' + SERIF; ctx.fillText(rank, x + w / 2, y + h * .42);
    ctx.font = Math.round(h * .2) + 'px ' + SERIF; ctx.fillText(SUIT[col], x + w / 2, y + h * .74);
    ctx.font = '600 ' + Math.round(h * .13) + 'px ' + SANS; ctx.textAlign = 'left'; ctx.fillText(rank, x + w * .08, y + h * .11);
    ctx.textAlign = 'right'; ctx.fillText(rank, x + w * .92, y + h * .89);
    if (opt.dim) { ctx.fillStyle = 'rgba(9,8,6,.55)'; ctx.beginPath(); K.rr(x, y, w, h, Math.min(10, w * .12)); ctx.fill(); }
    if (opt.ok) { ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 2.5; ctx.shadowColor = 'rgba(212,175,55,.8)'; ctx.shadowBlur = 14; ctx.beginPath(); K.rr(x, y, w, h, Math.min(10, w * .12)); ctx.stroke(); ctx.shadowBlur = 0; }
  }
  ctx.restore();
}
function backMini(x, y, w, h, n) {
  for (let i = 0; i < Math.min(n, 5); i++) cardFace(x + i * w * .28, y, w, h, null);
}
const handCount = (s, id) => { const h = s.hands && s.hands[id]; return Array.isArray(h) ? h.length : (typeof h === 'number' ? h : 0); };
const myHandArr = (s, me) => { const h = s.hands && s.hands[me]; return Array.isArray(h) ? h : []; };
const deckLen = s => Array.isArray(s.deck) ? s.deck.length : (Number.isFinite(+s.deckN) ? +s.deckN : 0);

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
let mmWish = null; // Karte, für die gerade eine Farbe gewünscht wird (nur Ansicht)
const LAY_MM = { hand: [], deck: null };
MP.add({ id: 'maumau', title: 'Mau-Mau', desc: 'Farbe oder Wert legen – Sieben, Acht, Neun und Bube beachten.', min: 2, max: 4, proMax: 6,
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
  draw(x, dt) {
    const { W, H, s, me } = x; if (!okMM(s)) throw new Error('bad state');
    const mine = myHandArr(s, me), myTurn = !s.winner && s.order[s.cur] === me && !x.over;
    if (mmWish && (!myTurn || !mine.includes(mmWish))) mmWish = null;
    const cw = 64, ch = 96, cy = Math.max(150, H * .3);
    // Gegner oben
    const opps = s.order.filter(id => id !== me);
    opps.forEach((id, i) => { const ox = W / 2 + (i - (opps.length - 1) / 2) * Math.min(190, W / (opps.length + 1)), on = !s.winner && s.order[s.cur] === id;
      T(String(x.nm(id)).slice(0, 12) + (on ? ' ●' : ''), ox, 92, 15, on ? '#f6e3a1' : '#9a917f', 'center', '600');
      backMini(ox - 26, 102, 34, 51, handCount(s, id));
      T(handCount(s, id) + ' Karten', ox, 168, 12, '#7d7464', 'center', '500'); });
    // Stapel + Ablage
    cardFace(W / 2 - 78, cy, cw, ch, null); cardFace(W / 2 + 14, cy, cw, ch, s.top);
    LAY_MM.deck = { x: W / 2 - 78, y: cy, w: cw, h: ch };
    T('Ziehen · ' + deckLen(s), W / 2 - 46, cy + ch + 20, 12, '#9a917f', 'center', '500');
    T('Farbe: ' + SUITNAME[s.suit] + ' ' + SUIT[s.suit], W / 2 + 46, cy + ch + 20, 13, '#f6e3a1', 'center', '600');
    if (s.pend > 0) T('+' + s.pend + ' – 7 legen oder ziehen', W / 2, cy + ch + 42, 14, '#e5718a', 'center', '600');
    T(s.winner ? '' : myTurn ? 'Du bist dran' : String(x.nm(s.order[s.cur])).slice(0, 16) + ' ist dran', W / 2, cy + ch + 68, 17, myTurn ? '#f4ecd8' : '#9a917f', 'center', '600');
    T(s.log.slice(0, 60), W / 2, cy + ch + 92, 13, '#7d7464', 'center', '500');
    // Regeln
    T('7: +2 (mit 7 weitergeben) · 8: Aussetzen · 9: Richtung wechseln · Bube: Farbe wünschen', W / 2, H - 196, 12, '#7d7464', 'center', '500');
    // Knöpfe
    if (myTurn && !s.drew) M.btn('Ziehen', W / 2 - 72, H - 168, 136, 44, () => x.act({ k: 'draw' }), { size: 15 });
    if (myTurn && s.drew) M.btn('Passen', W / 2 + 72, H - 168, 136, 44, () => x.act({ k: 'pass' }), { size: 15 });
    if (myTurn && s.drew) T('Spiele nur die gezogene Karte oder passe', W / 2, H - 132, 12, '#b8995a', 'center', '500');
    // Eigene Hand
    const n = mine.length, hw = 72, hh = 108, hy = H - 128, sp = n > 1 ? Math.min(hw + 8, (W - 40) / n) : hw;
    const x0 = W / 2 - ((n - 1) * sp + hw) / 2;
    LAY_MM.hand = mine.map((c, i) => { const px = x0 + i * sp, py = hy, up = myTurn && mmOk(s, c) && (!s.drew || c === s.drawn);
      cardFace(px, py - (up ? 10 : 0), hw, hh, c, { dim: myTurn && !up, ok: up && !mmWish }); return { c, x: px, y: py - (up ? 10 : 0), w: hw, h: hh }; });
    // Farbwahl für den Buben
    if (mmWish) {
      ctx.fillStyle = 'rgba(8,8,10,.72)'; ctx.fillRect(0, 0, W, H);
      T('Farbe wünschen', W / 2, H / 2 - 110, 22, '#f4ecd8', 'center', '600');
      ['R', 'Y', 'G', 'B'].forEach((col, i) => { M.btn(SUITNAME[col] + ' ' + SUIT[col], W / 2 + (i - 1.5) * 132, H / 2 - 40, 122, 52, () => { const c = mmWish; mmWish = null; x.act({ k: 'play', c, wish: col }); }, { size: 15, fill: COL[col] }); });
      M.btn('Abbrechen', W / 2, H / 2 + 40, 150, 44, () => { mmWish = null; }, { size: 14 });
    }
  },
  down(x, m) {
    const s = x.s; if (!okMM(s) || s.winner || x.over) return;
    if (mmWish) return; // Farbwahl läuft über die Knöpfe
    if (s.order[s.cur] !== x.me) return;
    if (LAY_MM.deck && m.x >= LAY_MM.deck.x && m.x <= LAY_MM.deck.x + LAY_MM.deck.w && m.y >= LAY_MM.deck.y && m.y <= LAY_MM.deck.y + LAY_MM.deck.h) { if (!s.drew) x.act({ k: 'draw' }); return; }
    for (let i = LAY_MM.hand.length - 1; i >= 0; i--) { const r = LAY_MM.hand[i];
      if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) { const c = r.c;
        if (!mmOk(s, c) || (s.drew && c !== s.drawn)) { M.bad(); return; }
        if (mmRank(c) === 'J') { mmWish = c; return; }
        x.act({ k: 'play', c }); return; } }
  },
  key(x, e) { const s = x.s; if (!okMM(s) || s.winner || x.over) return;
    if (e.key === 'Escape') mmWish = null;
    else if ((e.key === 'z' || e.key === 'Z' || e.key === 'd' || e.key === 'D') && s.order[s.cur] === x.me && !s.drew) x.act({ k: 'draw' });
    else if ((e.key === 'p' || e.key === 'P') && s.order[s.cur] === x.me && s.drew) x.act({ k: 'pass' }); },
  sleep: () => { mmWish = null; } });
function mmWishSuit(h, jack) { const cnt = { R: 0, Y: 0, G: 0, B: 0 }; h.forEach(c => { if (c !== jack && cnt[c[0]] !== undefined) cnt[c[0]]++; }); return Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; }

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
function bjCardFace(x, y, w, h, c) {
  ctx.save(); ctx.beginPath(); K.rr(x, y, w, h, Math.min(9, w * .12)); ctx.closePath();
  const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#fbf6ea'); g.addColorStop(1, '#d6c8a6'); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,55,.6)'; ctx.lineWidth = 1; ctx.stroke();
  const red = c[0] === 'H' || c[0] === 'D', col = red ? '#b8283f' : '#1e1b15', rank = c.slice(1);
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '400 ' + Math.round(h * .3) + 'px ' + SERIF; ctx.fillText(rank, x + w / 2, y + h * .38);
  ctx.font = Math.round(h * .22) + 'px ' + SERIF; ctx.fillText(BJ_SYM[c[0]], x + w / 2, y + h * .7);
  ctx.font = '600 ' + Math.round(h * .12) + 'px ' + SANS; ctx.textAlign = 'left'; ctx.fillText(rank, x + w * .08, y + h * .1);
  ctx.restore();
}
const BJ_RES = { win: 'Gewonnen', lose: 'Verloren', push: 'Unentschieden', bj: 'Blackjack!' };
MP.add({ id: 'blackjack', title: 'Blackjack', desc: 'Gegen den Dealer: 21 erreichen, ohne zu überbieten.', min: 1, max: 5, proMax: 5,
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
    bjAdvance(s); if (s.phase === 'play' && s.cur >= s.order.length) { s.phase = 'dealer'; s.nextDealerAt = performance.now() + 900; }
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
  draw(x, dt) {
    const { W, H, s, me } = x; if (!okBJ(s)) throw new Error('bad state');
    const mine = myHandArr(s, me), myTurn = s.phase === 'play' && s.order[s.cur] === me && !x.over;
    const dHand = s.dealer.hand, dN = s.dealer.n || dHand.length, hidden = s.phase === 'play';
    // Dealer
    T('Dealer', W / 2, 84, 15, '#9a917f', 'center', '600');
    const dw = 56, dh = 84, dx0 = W / 2 - ((dN - 1) * (dw * .62) + dw) / 2;
    for (let i = 0; i < dN; i++) { if (i === 0) bjCardFace(dx0 + i * dw * .62, 96, dw, dh, dHand[0]); else if (hidden) cardFace(dx0 + i * dw * .62, 96, dw, dh, null); else bjCardFace(dx0 + i * dw * .62, 96, dw, dh, dHand[i]); }
    T(hidden ? 'Sichtbar: ' + bjTotal([dHand[0]]) + ' + ?' : (bjBust(dHand) ? 'Überkauft (' + bjTotals(dHand).low + ')' : 'Total: ' + bjTotal(dHand)), W / 2, 204, 15, hidden ? '#9a917f' : '#f6e3a1', 'center', '600');
    T('Dealer steht bei 17 · Blackjack zahlt extra · Über 21 verliert', W / 2, 228, 12, '#7d7464', 'center', '500');
    // Mitspieler (klein)
    const opps = s.order.filter(id => id !== me);
    opps.forEach((id, i) => { const ox = W / 2 + (i - (opps.length - 1) / 2) * Math.min(200, W / (opps.length + 1)), oh = s.hands[id], on = s.phase === 'play' && s.order[s.cur] === id;
      const cnt = Array.isArray(oh) ? oh.length : (typeof oh === 'number' ? oh : 0);
      T(String(x.nm(id)).slice(0, 12) + (on ? ' ●' : ''), ox, 258, 14, on ? '#f6e3a1' : '#9a917f', 'center', '600');
      if (Array.isArray(oh)) { const ow = 40, ohh = 60, ox0 = ox - ((oh.length - 1) * ow * .6 + ow) / 2; oh.forEach((c, k) => bjCardFace(ox0 + k * ow * .6, 270, ow, ohh, c)); }
      else backMini(ox - 26, 270, 34, 51, cnt);
      T(s.phase === 'done' ? (BJ_RES[s.results[id]] || '') : Array.isArray(oh) ? (bjBust(oh) ? 'Überkauft' : 'Total: ' + bjTotal(oh) + (s.stood[id] ? ' · steht' : '')) : cnt + ' Karten', ox, 348, 12, '#7d7464', 'center', '500'); });
    // Eigene Hand (groß)
    const hw = 72, hh = 108, hy = H - 148, sp = mine.length > 1 ? Math.min(hw + 6, (W - 40) / mine.length) : hw;
    const hx0 = W / 2 - ((mine.length - 1) * sp + hw) / 2;
    mine.forEach((c, i) => bjCardFace(hx0 + i * sp, hy, hw, hh, c));
    T('Du: ' + (mine.length ? bjTotal(mine) : '–') + (bjBust(mine) ? ' – überkauft' : bjIsBJ(mine) ? ' – Blackjack!' : s.stood[me] ? ' – steht' : ''), W / 2, hy - 26, 17, '#f4ecd8', 'center', '600');
    if (s.phase === 'done') T(BJ_RES[s.results[me]] || '', W / 2, hy - 52, 15, '#f6e3a1', 'center', '600');
    else if (myTurn) T('Du bist dran', W / 2, hy - 52, 15, '#f6e3a1', 'center', '600');
    else if (s.phase === 'play') T(String(x.nm(s.order[s.cur])).slice(0, 16) + ' ist dran', W / 2, hy - 52, 15, '#9a917f', 'center', '600');
    else T('Dealer spielt …', W / 2, hy - 52, 15, '#9a917f', 'center', '600');
    if (myTurn) {
      M.btn('Karte', W / 2 - 150, hy - 108, 130, 46, () => x.act({ k: 'hit' }), { primary: true, size: 15 });
      M.btn('Stehen', W / 2, hy - 108, 130, 46, () => x.act({ k: 'stand' }), { size: 15 });
      if (mine.length === 2) M.btn('Verdoppeln', W / 2 + 150, hy - 108, 130, 46, () => x.act({ k: 'double' }), { size: 15 });
    }
    T(s.log.slice(0, 60), W / 2, H - 22, 12, '#7d7464', 'center', '500');
  },
  key(x, e) { const s = x.s; if (!okBJ(s) || s.phase !== 'play' || s.order[s.cur] !== x.me || x.over) return;
    if (e.key === 'h' || e.key === 'H') x.act({ k: 'hit' }); else if (e.key === 's' || e.key === 'S') x.act({ k: 'stand' }); else if (e.key === 'd' || e.key === 'D') x.act({ k: 'double' }); } });
})();
