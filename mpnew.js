/* Reversi, Tic-Tac-Toe online und Käsekästchen (je 2 Spieler). Der Host rechnet; jede Aktion wird streng geprüft
   (Typ, Feldindex, nur der Spieler am Zug, nur gültige Züge). Bots füllen freie Plätze. */
(() => {
const K = Kit, M = Mini, { T } = M, ctx = K.ctx, P = K.PAL;
const isObj = a => !!a && typeof a === 'object' && !Array.isArray(a);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const BOT = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join('');
const C1 = '#0b0a09', C2 = '#f4ecd8';
const botOk = (pl, pid, a) => { const q = Array.isArray(pl) ? pl.find(p => p && p.id === pid) : null; return !!q && (!q.bot || a.bt === BOT); };
const okOrder = o => Array.isArray(o) && o.length === 2 && o.every(v => typeof v === 'string' && v.length > 0 && v.length < 20);
function stone(x, y, r, v, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  const g = ctx.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r);
  if (v === 1) { g.addColorStop(0, '#3a3630'); g.addColorStop(1, C1); } else { g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#cfc4ab'); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,55,.55)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
}
function players2(x, s, cur, over, cols) {
  s.order.forEach((id, i) => { const px = x.W / 2 + (i ? 1 : -1) * 100, on = !over && cur === i;
    stone(px - 56, 100, 9, cols[i]); T(String(x.nm(id)).slice(0, 10), px - 40, 106, 15, on ? P.ivory : P.muted, 'left', '600');
    if (on) { ctx.fillStyle = P.gold; ctx.fillRect(px - 40, 114, 40 + Math.sin(x.now / 300) * 6, 1.5); } });
}

/* ---------------- Reversi ---------------- */
const N = 8, DIR8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const flips = (b, i, v) => {
  if (b[i]) return [];
  const r = i / N | 0, c = i % N, out = [];
  for (const [dr, dc] of DIR8) { const run = []; let rr = r + dr, cc = c + dc;
    while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === 3 - v) { run.push(rr * N + cc); rr += dr; cc += dc; }
    if (run.length && rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === v) out.push(...run); }
  return out;
};
const moves = (b, v) => { const m = []; for (let i = 0; i < N * N; i++) if (!b[i] && flips(b, i, v).length) m.push(i); return m; };
const count = (b, v) => b.filter(x => x === v).length;
const okRv = s => isObj(s) && Array.isArray(s.b) && s.b.length === 64 && s.b.every(v => v === 0 || v === 1 || v === 2) && okOrder(s.order) &&
  (s.cur === 0 || s.cur === 1) && int(s.last, -1, 63) && typeof s.done === 'boolean' && int(s.pass, 0, 2) && Array.isArray(s.fl) && s.fl.length <= 20 && s.fl.every(v => int(v, 0, 63));
const RA = { hover: -1, n: -1, t: 0 };
const cellRv = (x, m) => { const cs = Math.min(56, (x.W - 28) / N), x0 = (x.W - cs * N) / 2, y0 = Math.max(140, x.H * .22), c = Math.floor((m.x - x0) / cs), r = Math.floor((m.y - y0) / cs); return c >= 0 && c < N && r >= 0 && r < N ? r * N + c : -1; };
const myRv = x => okRv(x.s) && !x.s.done && x.s.order[x.s.cur] === x.me && !x.over;
function advance(s) {
  // nächster Spieler; wer nicht ziehen kann, setzt aus; können beide nicht, ist Schluss
  const nx = 1 - s.cur;
  if (moves(s.b, nx + 1).length) { s.cur = nx; s.pass = 0; return; }
  if (moves(s.b, s.cur + 1).length) { s.pass = 1; return; }
  s.done = true;
}
MP.add({ id: 'reversi', title: 'Reversi', desc: 'Steine einschließen und umdrehen – wer am Ende mehr hat, gewinnt.', min: 2, max: 2,
  init: pl => { const b = Array(64).fill(0); b[27] = b[36] = 2; b[28] = b[35] = 1; return { b, order: pl.map(p => p.id), cur: 0, last: -1, done: false, pass: 0, fl: [] }; },
  turn: s => !okRv(s) || s.done ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okRv(s) || typeof pid !== 'string' || !isObj(a) || a.k !== 'put' || !int(a.i, 0, 63)) return false;
    if (s.done || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    const v = s.cur + 1, f = flips(s.b, a.i, v); if (!f.length) return false;
    s.b[a.i] = v; f.forEach(i => { s.b[i] = v; }); s.last = a.i; s.fl = f.slice(0, 20); advance(s); return true; },
  bot(s, pid) {
    const v = s.order.indexOf(pid) + 1, ms = moves(s.b, v); if (!ms.length) return null;
    const W8 = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5,
      5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100], w = i => W8[i];
    const sc = ms.map(i => [i, w(i) + flips(s.b, i, v).length + Math.random() * 3]).sort((p, q) => q[1] - p[1]);
    return { k: 'put', i: sc[0][0], bt: BOT }; },
  result(s) { if (!okRv(s) || !s.done) return null; const a = count(s.b, 1), b = count(s.b, 2);
    if (a === b) return { winner: null, pts: 0, lines: [a + ' : ' + b + ' – Unentschieden'] };
    const w = a > b ? 0 : 1; return { winner: s.order[w], pts: 100 + Math.abs(a - b) * 10, lines: [a + ' : ' + b + ' Steine'] }; },
  draw(x) {
    const { W, H, s } = x; if (!okRv(s)) throw new Error('bad state');
    const cs = Math.min(56, (W - 28) / N), bw = cs * N, x0 = (W - bw) / 2, y0 = Math.max(140, H * .22), mine = myRv(x), v = s.cur + 1;
    if (RA.n !== s.last) { RA.n = s.last; RA.t = x.now; if (s.last >= 0) K.beep(420, 260, .06, 'sine', .04); }
    players2(x, s, s.cur, s.done, [1, 2]);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    const g = ctx.createLinearGradient(0, y0, 0, y0 + bw); g.addColorStop(0, '#1d4d33'); g.addColorStop(1, '#123524'); ctx.fillStyle = g; K.rr(x0 - 6, y0 - 6, bw + 12, bw + 12, 14); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(212,175,55,.55)'; ctx.lineWidth = 1.5; K.rr(x0 - 6, y0 - 6, bw + 12, bw + 12, 14); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1; for (let k = 1; k < N; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * cs, y0); ctx.lineTo(x0 + k * cs, y0 + bw); ctx.moveTo(x0, y0 + k * cs); ctx.lineTo(x0 + bw, y0 + k * cs); ctx.stroke(); }
    const age = Math.min(1, (x.now - RA.t) / 320);
    for (let i = 0; i < 64; i++) if (s.b[i]) { const px = x0 + (i % N + .5) * cs, py = y0 + ((i / N | 0) + .5) * cs, fl = s.fl.includes(i) && age < 1, sx = fl ? Math.abs(Math.cos(age * Math.PI)) : 1;
      ctx.save(); ctx.translate(px, py); ctx.scale(Math.max(.08, sx), 1); stone(0, 0, cs * .4, fl && age < .5 ? 3 - s.b[i] : s.b[i]); ctx.restore();
      if (i === s.last) { ctx.fillStyle = P.gold; ctx.beginPath(); ctx.arc(px, py, 3, 0, 7); ctx.fill(); } }
    if (mine) moves(s.b, v).forEach(i => { const px = x0 + (i % N + .5) * cs, py = y0 + ((i / N | 0) + .5) * cs; ctx.fillStyle = i === RA.hover ? 'rgba(246,227,161,.55)' : 'rgba(246,227,161,.2)'; ctx.beginPath(); ctx.arc(px, py, cs * (i === RA.hover ? .32 : .12), 0, 7); ctx.fill(); });
    T(count(s.b, 1) + '  :  ' + count(s.b, 2), W / 2, y0 + bw + 36, 22, P.goldLight, 'center', '700');
    if (!s.done) T(s.pass ? String(x.nm(s.order[1 - s.cur])) + ' muss aussetzen' : mine ? 'Du bist dran' : String(x.nm(s.order[s.cur])) + ' ist dran', W / 2, y0 + bw + 64, 15, mine ? P.ivory : P.muted, 'center', '600'); },
  move(x, m) { RA.hover = cellRv(x, m); },
  up(x, m) { const i = cellRv(x, m); if (i >= 0 && myRv(x) && flips(x.s.b, i, x.s.cur + 1).length) x.act({ k: 'put', i }); } });

/* ---------------- Tic-Tac-Toe online ---------------- */
const L3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winLine = b => L3.find(l => b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) || null;
const okT = s => isObj(s) && Array.isArray(s.b) && s.b.length === 9 && s.b.every(v => v === 0 || v === 1 || v === 2) && okOrder(s.order) &&
  (s.cur === 0 || s.cur === 1) && Array.isArray(s.sc) && s.sc.length === 2 && s.sc.every(v => int(v, 0, 3)) && int(s.round, 1, 9) && int(s.start, 0, 1) && (s.rw === null || int(s.rw, 0, 2)) && typeof s.done === 'boolean';
const TA = { hover: -1, rw: null, t: 0 };
const cellT = (x, m) => { const cs = Math.min(110, (x.W - 40) / 3), x0 = (x.W - cs * 3) / 2, y0 = Math.max(150, x.H * .25), c = Math.floor((m.x - x0) / cs), r = Math.floor((m.y - y0) / cs); return c >= 0 && c < 3 && r >= 0 && r < 3 ? r * 3 + c : -1; };
const myT = x => okT(x.s) && !x.s.done && x.s.rw === null && x.s.order[x.s.cur] === x.me && !x.over;
const minimax = (b, v, me) => { const w = winLine(b); if (w) return b[w[0]] === me ? 10 : -10; if (b.every(Boolean)) return 0;
  let best = v === me ? -99 : 99; for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = v; const r = minimax(b, 3 - v, me); b[i] = 0; best = v === me ? Math.max(best, r) : Math.min(best, r); } return best; };
MP.add({ id: 'tttnet', title: 'Tic-Tac-Toe', desc: 'Drei in einer Reihe – wer zuerst zwei Runden gewinnt.', min: 2, max: 2,
  init: pl => ({ b: Array(9).fill(0), order: pl.map(p => p.id), cur: 0, sc: [0, 0], round: 1, start: 0, rw: null, done: false }),
  turn: s => !okT(s) || s.done ? null : s.rw !== null ? s.order[s.start] : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okT(s) || typeof pid !== 'string' || !isObj(a) || s.done || !botOk(pl, pid, a)) return false;
    if (a.k === 'next') { // nächste Runde: der Spieler, der dran wäre, startet sie
      if (s.rw === null || s.order[s.start] !== pid) return false;
      s.b = Array(9).fill(0); s.round = Math.min(9, s.round + 1); s.start = 1 - s.start; s.cur = s.start; s.rw = null; return true; }
    if (a.k !== 'put' || !int(a.i, 0, 8) || s.rw !== null || s.order[s.cur] !== pid || s.b[a.i]) return false;
    s.b[a.i] = s.cur + 1; const w = winLine(s.b);
    if (w) { s.sc[s.cur]++; s.rw = s.cur + 1; } else if (s.b.every(Boolean)) s.rw = 0; else s.cur = 1 - s.cur;
    if (s.rw !== null && (Math.max(...s.sc) >= 2 || s.round >= 9)) s.done = true;
    return true; },
  bot(s, pid) {
    const v = s.order.indexOf(pid) + 1;
    if (s.rw !== null) return { k: 'next', bt: BOT };
    const free = s.b.map((x, i) => x ? -1 : i).filter(i => i >= 0); if (!free.length) return null;
    let i = free[Math.floor(Math.random() * free.length)];
    if (Math.random() < .8) { let best = -99; for (const k of free) { s.b[k] = v; const r = minimax(s.b, 3 - v, v); s.b[k] = 0; if (r > best) { best = r; i = k; } } }
    return { k: 'put', i, bt: BOT }; },
  result(s) { if (!okT(s) || !s.done) return null; const [a, b] = s.sc;
    if (a === b) return { winner: null, pts: 0, lines: [a + ' : ' + b + ' Runden'] };
    const w = a > b ? 0 : 1; return { winner: s.order[w], pts: 150 + Math.abs(a - b) * 50, lines: [a + ' : ' + b + ' Runden'] }; },
  draw(x) {
    const { W, H, s } = x; if (!okT(s)) throw new Error('bad state');
    const cs = Math.min(110, (W - 40) / 3), x0 = (W - cs * 3) / 2, y0 = Math.max(150, H * .25), mine = myT(x);
    if (TA.rw !== s.rw) { TA.rw = s.rw; TA.t = x.now; if (s.rw) K.beep(660, 520, .12, 'sine', .05); }
    players2(x, s, s.cur, s.done || s.rw !== null, [1, 2]);
    T('Runde ' + s.round + ' · ' + s.sc[0] + ' : ' + s.sc[1], W / 2, 140, 14, P.muted, 'center', '600');
    ctx.strokeStyle = 'rgba(212,175,55,.6)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * cs, y0 + 8); ctx.lineTo(x0 + k * cs, y0 + cs * 3 - 8); ctx.moveTo(x0 + 8, y0 + k * cs); ctx.lineTo(x0 + cs * 3 - 8, y0 + k * cs); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { const px = x0 + (i % 3 + .5) * cs, py = y0 + ((i / 3 | 0) + .5) * cs, r = cs * .28;
      if (s.b[i] === 1) { ctx.strokeStyle = P.goldLight; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r); ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r); ctx.stroke(); }
      else if (s.b[i] === 2) { ctx.strokeStyle = P.ivory; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.stroke(); }
      else if (mine && i === TA.hover) { ctx.fillStyle = 'rgba(246,227,161,.12)'; ctx.fillRect(x0 + (i % 3) * cs + 4, y0 + (i / 3 | 0) * cs + 4, cs - 8, cs - 8); } }
    const wl = winLine(s.b); if (wl) { const p = i => [x0 + (i % 3 + .5) * cs, y0 + ((i / 3 | 0) + .5) * cs], k = Math.min(1, (x.now - TA.t) / 300), a = p(wl[0]), z = p(wl[2]);
      ctx.save(); ctx.strokeStyle = P.gold; ctx.shadowColor = P.goldLight; ctx.shadowBlur = 14; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k); ctx.stroke(); ctx.restore(); }
    const by = y0 + cs * 3 + 40;
    if (s.rw !== null && !s.done) {
      T(s.rw ? String(x.nm(s.order[s.rw - 1])) + ' gewinnt die Runde' : 'Unentschieden', W / 2, by, 17, P.ivory, 'center', '600');
      if (s.order[s.start] === x.me) { M.O(W / 2 - 90, by + 18, 180, 46, 23, P.gold, 1.5); T('Nächste Runde', W / 2, by + 47, 16, P.goldLight, 'center', '700'); x.hot(W / 2 - 90, by + 18, 180, 46, () => x.act({ k: 'next' })); }
      else T('Warte auf ' + String(x.nm(s.order[s.start])) + ' …', W / 2, by + 40, 14, P.muted, 'center', '500');
    } else if (!s.done) T(mine ? 'Du bist dran' : String(x.nm(s.order[s.cur])) + ' ist dran', W / 2, by, 16, mine ? P.ivory : P.muted, 'center', '600'); },
  move(x, m) { TA.hover = cellT(x, m); },
  up(x, m) { const i = cellT(x, m); if (i >= 0 && myT(x) && !x.s.b[i]) x.act({ k: 'put', i }); } });

/* ---------------- Käsekästchen ---------------- */
// 4×4 Kästchen, 5×5 Punkte. Kanten 0–19 waagerecht (Zeile r 0–4, Spalte c 0–3), 20–39 senkrecht (Zeile r 0–3, Spalte c 0–4).
const DB = 4, NE = 40;
const boxEdges = k => { const r = k / DB | 0, c = k % DB; return [r * DB + c, (r + 1) * DB + c, 20 + r * 5 + c, 20 + r * 5 + c + 1]; };
const BOXES_OF = Array.from({ length: NE }, (_, i) => { const o = []; for (let k = 0; k < DB * DB; k++) if (boxEdges(k).includes(i)) o.push(k); return o; });
const sides = (e, k) => boxEdges(k).filter(i => e[i]).length;
const okDb = s => isObj(s) && Array.isArray(s.e) && s.e.length === NE && s.e.every(v => v === 0 || v === 1 || v === 2) && Array.isArray(s.bx) && s.bx.length === DB * DB &&
  s.bx.every(v => v === 0 || v === 1 || v === 2) && okOrder(s.order) && (s.cur === 0 || s.cur === 1) && int(s.last, -1, NE - 1) && typeof s.done === 'boolean';
const DA = { hover: -1, n: 0, t: 0 };
const geoDb = x => { const cs = Math.min(76, (x.W - 60) / DB); return { cs, x0: (x.W - cs * DB) / 2, y0: Math.max(150, x.H * .24) }; };
const edgeXY = (g, i) => { if (i < 20) { const r = i / DB | 0, c = i % DB; return [g.x0 + c * g.cs, g.y0 + r * g.cs, g.x0 + (c + 1) * g.cs, g.y0 + r * g.cs]; }
  const j = i - 20, r = j / 5 | 0, c = j % 5; return [g.x0 + c * g.cs, g.y0 + r * g.cs, g.x0 + c * g.cs, g.y0 + (r + 1) * g.cs]; };
const edgeAt = (x, m) => { if (!okDb(x.s)) return -1; const g = geoDb(x); let best = -1, bd = g.cs * .32;
  for (let i = 0; i < NE; i++) { if (x.s.e[i]) continue; const [a, b, c, d] = edgeXY(g, i), dist = Math.hypot(m.x - (a + c) / 2, m.y - (b + d) / 2); if (dist < bd) { bd = dist; best = i; } }
  return best; };
const myDb = x => okDb(x.s) && !x.s.done && x.s.order[x.s.cur] === x.me && !x.over;
MP.add({ id: 'boxes', title: 'Käsekästchen', desc: 'Striche ziehen, Kästchen schließen – wer eins schließt, ist gleich nochmal dran.', min: 2, max: 2,
  init: pl => ({ e: Array(NE).fill(0), bx: Array(DB * DB).fill(0), order: pl.map(p => p.id), cur: 0, last: -1, done: false }),
  turn: s => okDb(s) && !s.done ? s.order[s.cur] : null,
  apply(s, pid, a, pl) {
    if (!okDb(s) || typeof pid !== 'string' || !isObj(a) || s.done || !botOk(pl, pid, a)) return false;
    if (a.k !== 'put' || !int(a.i, 0, NE - 1) || s.order[s.cur] !== pid || s.e[a.i]) return false;
    s.e[a.i] = s.cur + 1; s.last = a.i; let got = 0;
    for (const k of BOXES_OF[a.i]) if (!s.bx[k] && sides(s.e, k) === 4) { s.bx[k] = s.cur + 1; got++; }
    if (!got) s.cur = 1 - s.cur;
    if (s.e.every(Boolean)) s.done = true;
    return true; },
  bot(s) {
    const free = s.e.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (!free.length) return null;
    const pick = l => l[Math.floor(Math.random() * l.length)];
    const take = free.filter(i => BOXES_OF[i].some(k => !s.bx[k] && sides(s.e, k) === 3));
    if (take.length && Math.random() < .95) return { k: 'put', i: pick(take), bt: BOT };
    const safe = free.filter(i => BOXES_OF[i].every(k => sides(s.e, k) < 2));
    if (safe.length) return { k: 'put', i: pick(safe), bt: BOT };
    // keine sichere Kante mehr: die geben, die dem Gegner am wenigsten Kästchen öffnet
    let best = free[0], bv = 99;
    for (const i of free) { const e = s.e.slice(); e[i] = 3; let n = 0, grow = true;
      while (grow) { grow = false; for (let k = 0; k < DB * DB; k++) if (!s.bx[k] && sides(e, k) === 3) { const j = boxEdges(k).find(q => !e[q]); if (j !== undefined) { e[j] = 3; n++; grow = true; } } }
      if (n < bv) { bv = n; best = i; } }
    return { k: 'put', i: best, bt: BOT }; },
  result(s) { if (!okDb(s) || !s.done) return null; const a = count(s.bx, 1), b = count(s.bx, 2);
    if (a === b) return { winner: null, pts: 0, lines: [a + ' : ' + b + ' Kästchen'] };
    return { winner: s.order[a > b ? 0 : 1], pts: 100 + Math.abs(a - b) * 20, lines: [a + ' : ' + b + ' Kästchen'] }; },
  draw(x) {
    const { W, s } = x; if (!okDb(s)) throw new Error('bad state');
    const g = geoDb(x), mine = myDb(x), filled = s.e.filter(Boolean).length;
    if (filled !== DA.n) { DA.n = filled; DA.t = x.now; if (filled) K.beep(520, 640, .05, 'triangle', .03); }
    players2(x, s, s.cur, s.done, [2, 1]);
    T(count(s.bx, 1) + ' : ' + count(s.bx, 2), W / 2, 140, 15, P.muted, 'center', '600');
    for (let k = 0; k < DB * DB; k++) if (s.bx[k]) { const r = k / DB | 0, c = k % DB, px = g.x0 + c * g.cs, py = g.y0 + r * g.cs;
      ctx.fillStyle = s.bx[k] === 1 ? 'rgba(244,236,216,.16)' : 'rgba(212,175,55,.26)'; ctx.fillRect(px + 3, py + 3, g.cs - 6, g.cs - 6);
      T(String(x.nm(s.order[s.bx[k] - 1])).slice(0, 1).toUpperCase(), px + g.cs / 2, py + g.cs / 2 + 7, Math.round(g.cs * .32), s.bx[k] === 1 ? P.ivory : P.goldLight, 'center', '600'); }
    ctx.lineCap = 'round';
    for (let i = 0; i < NE; i++) { const [a, b, c, d] = edgeXY(g, i);
      if (s.e[i]) { ctx.strokeStyle = s.e[i] === 1 ? P.ivory : P.gold; ctx.lineWidth = i === s.last ? 5 : 4; }
      else if (mine && i === DA.hover) { ctx.strokeStyle = 'rgba(246,227,161,.45)'; ctx.lineWidth = 4; }
      else { ctx.strokeStyle = 'rgba(212,175,55,.10)'; ctx.lineWidth = 2; }
      ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    ctx.fillStyle = P.goldLight; for (let r = 0; r <= DB; r++) for (let c = 0; c <= DB; c++) { ctx.beginPath(); ctx.arc(g.x0 + c * g.cs, g.y0 + r * g.cs, 4, 0, 7); ctx.fill(); }
    if (!s.done) T(mine ? 'Du bist dran – zieh einen Strich' : String(x.nm(s.order[s.cur])) + ' ist dran', W / 2, g.y0 + g.cs * DB + 46, 15, mine ? P.ivory : P.muted, 'center', '600'); },
  move(x, m) { DA.hover = edgeAt(x, m); },
  up(x, m) { const i = edgeAt(x, m); if (i >= 0 && myDb(x)) x.act({ k: 'put', i }); } });
})();
