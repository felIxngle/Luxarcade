/* Vier gewinnt (2 Spieler) und Blitz-Duell (2–6 Spieler, Reaktion). Der Host rechnet; jede Aktion wird streng geprüft (Typ, Spalte 0..6, nur der Spieler am Zug, Zeiten nur vom Host). */
(() => {
const K = Kit, M = Mini, { T } = M, ctx = K.ctx, P = K.PAL, PI = Math.PI;
const has = (o, k) => !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const isObj = a => !!a && typeof a === 'object' && !Array.isArray(a);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const BOT = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join('');
const dia = (px, py, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(px, py - r); ctx.lineTo(px + r * .85, py); ctx.lineTo(px, py + r); ctx.lineTo(px - r * .85, py); ctx.closePath(); ctx.fill(); };
const arc = (x, y, r, a, b, c, w) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, a, b); ctx.stroke(); };
const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
const line = (b, r, c, v) => { for (const [dr, dc] of DIRS) { const L = [r * 7 + c]; for (const sg of [1, -1]) for (let k = 1; k < 4; k++) { const rr = r + dr * k * sg, cc = c + dc * k * sg; if (rr < 0 || rr > 5 || cc < 0 || cc > 6 || b[rr * 7 + cc] !== v) break; L.push(rr * 7 + cc); } if (L.length >= 4) return L; } return null; };
const slot = (b, c) => { for (let r = 5; r >= 0; r--) if (!b[r * 7 + c]) return r; return -1; };
const okC4 = s => isObj(s) && Array.isArray(s.b) && s.b.length === 42 && s.b.every(v => v === 0 || v === 1 || v === 2) && Array.isArray(s.order) && s.order.length === 2 && s.order.every(v => typeof v === 'string' && v.length < 20) && (s.cur === 0 || s.cur === 1) && int(s.n, 0, 42) && int(s.last, -1, 41) && Array.isArray(s.line) && s.line.length <= 4 && s.line.every(v => int(v, 0, 41)) && (s.winner === null || typeof s.winner === 'string') && typeof s.draw === 'boolean' && (s.winner ? s.line.length >= 4 : s.line.length === 0) /* 5er-Reihe ist moeglich: line kann laenger als 4 sein */ && s.b.filter(Boolean).length === s.n;
const A = { n: -1, fall: null, hover: 3, px: -1, armed: false, wt: 0 };
const colOf = (x, m) => { const cs = Math.min(64, (x.W - 30) / 7), c = Math.floor((m.x - (x.W - cs * 7) / 2) / cs); return c >= 0 && c < 7 ? c : -1; };
const myTurn = x => okC4(x.s) && x.s.order[x.s.cur] === x.me && !x.s.winner && !x.s.draw && !x.over;
function disc(x, y, r, v, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = v === 1 ? P.rubin : P.bernstein; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  arc(x, y, r * .68, 0, 7, 'rgba(0,0,0,.28)', 2); arc(x, y + 1, r * .68 - 1.5, .2, 2.9, 'rgba(255,255,255,.22)', 1); ctx.restore();
}
MP.add({ id: 'c4net', title: 'Vier gewinnt', desc: 'Vier Steine in eine Reihe.', min: 2, max: 2,
  init: pl => ({ b: Array(42).fill(0), order: pl.map(p => p.id), cur: 0, winner: null, draw: false, last: -1, n: 0, line: [] }),
  turn: s => !okC4(s) || s.winner || s.draw ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okC4(s) || typeof pid !== 'string' || !isObj(a) || a.k !== 'drop' || !int(a.c, 0, 6)) return false;    
    if (s.winner || s.draw || s.order[s.cur] !== pid) return false;                                              
    const q = Array.isArray(pl) ? pl.find(p => p && p.id === pid) : null; if (!q || (q.bot && a.bt !== BOT)) return false;
    const c = a.c, r = slot(s.b, c); if (r < 0) return false;
    const v = s.cur + 1; s.b[r * 7 + c] = v; s.last = r * 7 + c; s.n++; const L = line(s.b, r, c, v); if (L) { s.winner = pid; s.line = L; } else if (s.n === 42) s.draw = true; else s.cur = 1 - s.cur; return true; },
  bot(s, pid) { const v = s.order.indexOf(pid) + 1, cols = [0, 1, 2, 3, 4, 5, 6].filter(c => slot(s.b, c) >= 0), win = (c, w) => { const r = slot(s.b, c), b = s.b.slice(); b[r * 7 + c] = w; return !!line(b, r, c, w); };
    let c = cols.find(k => win(k, v)); if (c === undefined) c = cols.find(k => win(k, 3 - v)); if (c === undefined) { const w = cols.map(k => [k, 4 - Math.abs(k - 3) + Math.random() * 2.2]).sort((p, q) => q[1] - p[1]); c = w[0][0]; } return { k: 'drop', c, bt: BOT }; },
  result(s) { if (!okC4(s)) return null; if (s.winner) return { winner: s.winner, pts: 100 + (42 - s.n) * 10, lines: ['Nach ' + s.n + ' Steinen'] }; if (s.draw) return { winner: null, pts: 0, lines: ['Das Brett ist voll'] }; return null; },
  draw(x, dt) {
    const { W, H, s, me } = x; if (!okC4(s)) throw new Error('bad state');
    const now = x.now, cs = Math.min(64, (W - 30) / 7), bw = cs * 7, x0 = (W - bw) / 2, y0 = Math.max(150, H * .26), hr = cs * .4, mine = myTurn(x), over = !!(s.winner || s.draw);
    if (A.n < 0 || s.n < A.n) { A.n = s.n; A.fall = null; A.wt = 0; }
    else if (s.n !== A.n) { if (s.n === A.n + 1 && s.last >= 0) { const f = A.fall = { i: s.last, v: s.b[s.last], y: 0, pv: 0, hit: false, done: false }; K.tween(f, { y: 1 }, 380 + (s.last / 7 | 0) * 55, 'bounce', () => { f.done = true; }); K.beep(300, 200, .08, 'sine', .05); } A.n = s.n; }
    const f = A.fall && !A.fall.done ? A.fall : null;
    if (f && f.y < f.pv && f.pv > .9 && !f.hit) { f.hit = true; K.beep(160, 90, .1, 'sine', .08); K.fx.burst(x0 + (f.i % 7 + .5) * cs, y0 + ((f.i / 7 | 0) + 1) * cs - 4, { n: 6, speed: 70, life: 420, size: .55, gravity: 120, dir: -PI / 2, spread: 2.4 }); } if (f) f.pv = f.y;
    s.order.forEach((id, i) => { const px = W / 2 + (i ? 1 : -1) * 100, on = !over && s.cur === i; ctx.fillStyle = i ? P.bernstein : P.rubin; ctx.beginPath(); ctx.arc(px - 56, 100, 9, 0, 7); ctx.fill(); T(String(x.nm(id)).slice(0, 10), px - 40, 106, 15, on ? P.ivory : P.muted, 'left', '600'); if (on) { ctx.fillStyle = P.gold; ctx.fillRect(px - 40, 114, 40 + Math.sin(now / 300) * 6, 1.5); } });
    T(over ? '' : mine ? 'Du bist dran' : String(x.nm(s.order[s.cur])) + ' ist dran', W / 2, y0 + cs * 6 + 44, 16, mine ? P.ivory : P.muted, 'center', '600');
    const tx = x0 + (A.hover + .5) * cs; A.px = A.px < 0 ? tx : A.px + (tx - A.px) * Math.min(1, dt * 16);
    if (mine && slot(s.b, A.hover) >= 0) disc(A.px, y0 - cs * .5 + Math.sin(now / 220) * 3, hr * .95, s.cur + 1, .78);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = '#07060a'; K.rr(x0 - 8, y0 - 8, bw + 16, cs * 6 + 16, 16); ctx.fill(); ctx.restore();
    for (let i = 0; i < 42; i++) if (s.b[i] && !(f && f.i === i)) disc(x0 + (i % 7 + .5) * cs, y0 + ((i / 7 | 0) + .5) * cs, hr * .96, s.b[i]);
    if (f) { const a = y0 - cs * .5, z = y0 + ((f.i / 7 | 0) + .5) * cs; disc(x0 + (f.i % 7 + .5) * cs, a + (z - a) * f.y, hr * .96, f.v); }
    const pg = ctx.createLinearGradient(0, y0 - 8, 0, y0 + cs * 6 + 8); pg.addColorStop(0, '#34302a'); pg.addColorStop(.5, '#1e1b15'); pg.addColorStop(1, '#14120e');
    ctx.beginPath(); K.rr(x0 - 8, y0 - 8, bw + 16, cs * 6 + 16, 16); for (let i = 0; i < 42; i++) { const px = x0 + (i % 7 + .5) * cs, py = y0 + ((i / 7 | 0) + .5) * cs; ctx.moveTo(px + hr, py); ctx.arc(px, py, hr, 0, 7); }
    ctx.fillStyle = pg; ctx.fill('evenodd'); ctx.strokeStyle = 'rgba(212,175,55,.55)'; ctx.lineWidth = 1.5; K.rr(x0 - 8, y0 - 8, bw + 16, cs * 6 + 16, 16); ctx.stroke();
    for (let i = 0; i < 42; i++) { const px = x0 + (i % 7 + .5) * cs, py = y0 + ((i / 7 | 0) + .5) * cs; arc(px, py, hr + 1, PI * 1.05, PI * 1.95, 'rgba(0,0,0,.7)', 2.5); arc(px, py, hr + 1.2, .15 * PI, .85 * PI, 'rgba(246,227,161,.3)', 1.2); if (!s.b[i]) arc(px, py, hr - 1.5, PI * 1.05, PI * 1.95, 'rgba(0,0,0,.35)', 3); }
    if (s.winner && !f && s.line.length === 4) { if (!A.wt) { A.wt = now; s.line.forEach(i => K.fx.burst(x0 + (i % 7 + .5) * cs, y0 + ((i / 7 | 0) + .5) * cs, { n: 5, speed: 100, life: 650, size: .65, gravity: 40 })); }
      const k = K.fx.reduced ? 1 : .6 + .4 * Math.sin((now - A.wt) / 170), a = s.line[0], z = s.line[3], pt = i => [x0 + (i % 7 + .5) * cs, y0 + ((i / 7 | 0) + .5) * cs];
      ctx.save(); ctx.lineCap = 'round'; ctx.shadowColor = P.goldLight; ctx.shadowBlur = 16 * k; ctx.strokeStyle = P.goldLight; ctx.globalAlpha = .5 * k; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(...pt(a)); ctx.lineTo(...pt(z)); ctx.stroke(); ctx.globalAlpha = .6 + .4 * k; ctx.lineWidth = 3.5; s.line.forEach(i => { ctx.beginPath(); ctx.arc(...pt(i), hr + 2, 0, 7); ctx.stroke(); }); ctx.restore(); }
    else if (!s.winner) A.wt = 0; },
  move(x, m) { const c = colOf(x, m); if (c >= 0 && (A.armed || !K.ptr.down)) A.hover = c; },
  down(x, m) { const c = colOf(x, m); A.armed = c >= 0; if (A.armed) A.hover = c; },
  up(x, m) { const c = colOf(x, m); if (A.armed && c >= 0) A.hover = c; if (A.armed && myTurn(x) && slot(x.s.b, A.hover) >= 0) x.act({ k: 'drop', c: A.hover }); A.armed = false; } });

/* ---------- Blitz-Duell ---------- */
const ROUNDS = 5, PHASES = ['wait', 'go', 'show', 'end'];
const mk = () => Object.create(null);
const nextRound = (s, t) => { s.round++; s.phase = 'wait'; s.goAt = t + 1500 + Math.random() * 2500; s.locked = mk(); s.win = null; s.botAt = mk(); s.msg = ''; };
const okB = s => isObj(s) && PHASES.includes(s.phase) && Array.isArray(s.order) && s.order.length >= 1 && s.order.length <= 12 && s.order.every(i => typeof i === 'string' && i.length < 20) && isObj(s.scores) && isObj(s.locked) && isObj(s.names) &&
  s.order.every(i => int(s.scores[i], 0, 99) && typeof s.names[i] === 'string' && s.names[i].length <= 20) && int(s.round, 0, ROUNDS + 1) && typeof s.msg === 'string' && s.msg.length <= 80 && int(s.ms, 0, 1e7) && (s.win === null || typeof s.win === 'string') &&
  Object.values(s.locked).every(v => typeof v === 'boolean') &&
  (s.botAt === undefined || (isObj(s.botAt) && Object.values(s.botAt).every(v => Number.isFinite(v)))) &&
  (s.goAt === undefined || Number.isFinite(s.goAt)) && (s.goT === undefined || Number.isFinite(s.goT)) && (s.nextAt === undefined || Number.isFinite(s.nextAt));
const B = { sig: '', t0: 0, lock: false, hit: 0 };
MP.add({ id: 'blitz', title: 'Blitz-Duell', desc: 'Tippe zuerst, wenn der Kreis grün wird.', min: 2, max: 6, proMax: 10,
  init(pl) { const s = { order: pl.map(p => p.id), names: mk(), scores: mk(), round: 0, phase: 'wait', goAt: 0, goT: 0, nextAt: 0, locked: mk(), win: null, botAt: mk(), msg: '', ms: 0 }; pl.forEach(p => { s.names[p.id] = String(p.name).slice(0, 14); s.scores[p.id] = 0; }); nextRound(s, performance.now()); return s; },
  turn: () => null,
  apply(s, pid, a, pl) {
    if (!okB(s) || typeof pid !== 'string' || !isObj(a) || a.k !== 'tap') return false;                       
    if (!s.order.includes(pid) || !Array.isArray(pl)) return false; const q = pl.find(p => p && p.id === pid); if (!q || q.bot) return false;
    if ((s.phase !== 'wait' && s.phase !== 'go') || has(s.locked, pid)) return false; const t = performance.now();
    if (s.phase === 'wait') { s.locked[pid] = true; s.msg = s.names[pid] + ' war zu früh'; return true; }
    if (s.phase === 'go' && !s.win) { s.win = pid; s.ms = Math.max(0, Math.min(99999, Math.round(t - s.goT))); s.scores[pid]++; s.msg = s.names[pid] + ' in ' + s.ms + ' ms'; s.phase = 'show'; s.nextAt = t + 1800; return true; } return false; },
  tick(s, t, pl) {
    if (!okB(s)) return false;
    if (s.phase === 'wait' && t >= s.goAt) { s.phase = 'go'; s.goT = t; pl.forEach(p => { if (p.bot) s.botAt[p.id] = t + 260 + Math.random() * 480; }); return true; }
    if (s.phase === 'go') { for (const id of Object.keys(s.botAt)) if (t >= s.botAt[id] && !s.win && !has(s.locked, id)) { s.win = id; s.ms = Math.round(s.botAt[id] - s.goT); s.scores[id]++; s.msg = s.names[id] + ' in ' + s.ms + ' ms'; s.phase = 'show'; s.nextAt = t + 1800; return true; }
      if (!s.win && t - s.goT >= 4000) { s.phase = 'show'; s.win = null; s.ms = 0; s.msg = 'Niemand hat getippt'; s.nextAt = t + 1800; return true; } }
    if (s.phase === 'show' && t >= s.nextAt) { if (s.round >= ROUNDS) s.phase = 'end'; else nextRound(s, t); return true; }
    return false; },
  result(s) { if (!okB(s) || s.phase !== 'end') return null; const best = Math.max(...s.order.map(id => s.scores[id])), w = s.order.filter(id => s.scores[id] === best); return { winner: w.length === 1 ? w[0] : null, winners: w.map(id => ({ id, pts: best * 100 })), pts: best * 100, lines: s.order.map(id => s.names[id].slice(0, 12) + ': ' + s.scores[id]) }; },
  draw(x) {
    const { W, H, s, me } = x; if (!okB(s)) throw new Error('bad state');
    const now = x.now, cy = H * .36, R = 88, sig = s.round + s.phase, mine = has(s.locked, me), rd = K.fx.reduced;
    if (sig !== B.sig) { B.sig = sig; B.t0 = now; if (s.phase === 'go') { K.beep(520, 1100, .2, 'sine', .09); K.fx.burst(W / 2, cy, { n: 18, speed: 220, life: 700, size: .8, gravity: 0 }); }
      else if (s.phase === 'show') { K.beep(s.win === me ? 700 : 300, s.win === me ? 1400 : 200, .3, 'triangle', .08); if (s.win === me) K.fx.burst(W / 2, cy, { n: 26, speed: 260, life: 1000, size: .9, dir: -PI / 2, spread: 3, gravity: 260 }); } else if (s.phase === 'wait') K.beep(300, 300, .05, 'sine', .04); }
    if (mine && !B.lock) K.fx.shake(4, 220); B.lock = mine;
    const t = now - B.t0, go = s.phase === 'go', sh = s.phase === 'show', pop = rd ? 1 : go ? 1 + .14 * (1 - K.fx.EASE.back(Math.min(1, t / 420))) * 3 : 1 + Math.sin(now / 520) * .012;
    for (let i = 0; i < ROUNDS; i++) { const px = W / 2 + (i - 2) * 26, py = cy - 128, on = i < s.round - (s.phase === 'wait' ? 1 : 0) || (i === s.round - 1 && s.phase !== 'wait'); dia(px, py, 7, on ? P.gold : 'rgba(212,175,55,.2)'); }
    T('Runde ' + Math.min(ROUNDS, Math.max(1, s.round)) + ' von ' + ROUNDS, W / 2, cy - 100, 15, P.muted, 'center', '600');
    const c = go ? [P.smaragdLight, P.smaragd, P.smaragdDark] : sh ? ['#3a352d', '#1e1b15', '#0b0a09'] : mine ? [P.amethystLight, P.amethyst, P.amethystDark] : [P.rubinLight, P.rubin, P.rubinDark];
    ctx.save(); ctx.translate(W / 2, cy); ctx.scale(pop, pop);
    if (go && !rd) { const g = ctx.createRadialGradient(0, 0, R * .8, 0, 0, R * 2); g.addColorStop(0, 'rgba(60,196,137,.45)'); g.addColorStop(1, 'rgba(60,196,137,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 2, 0, 7); ctx.fill(); }
    const rg = ctx.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R); rg.addColorStop(0, c[0]); rg.addColorStop(.55, c[1]); rg.addColorStop(1, c[2]); ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent';
    arc(0, 0, R + 4, 0, 7, sh ? P.gold : 'rgba(246,227,161,.55)', sh ? 2.5 : 1.5);
    if (s.phase === 'wait' && !mine && !rd) { ctx.lineCap = 'round'; arc(0, 0, R + 4, now / 420, now / 420 + 1.1, P.goldLight, 3); }
    ctx.restore();
    if (go && !rd) for (let i = 0; i < 2; i++) { const u = (t - i * 140) / 620; if (u > 0 && u < 1) { arc(W / 2, cy, R + 6 + u * 120, 0, 7, `rgba(60,196,137,${.7 * (1 - u)})`, 3 * (1 - u) + 1); } }
    const lab = go ? 'JETZT!' : sh ? (s.win === me ? 'Du!' : String(x.nm(s.win) || '').slice(0, 10)) : mine ? 'Zu früh' : 'Warte …';
    ctx.save(); ctx.translate(W / 2, cy + 12); const ts = rd ? 1 : go ? .6 + .4 * K.fx.EASE.back(Math.min(1, t / 300)) : 1; ctx.scale(ts, ts); T(lab, 0, 0, go ? 38 : 32, go ? '#fff' : P.ivory, 'center', '700'); ctx.restore();
    if (sh) T(K.fx.count('bz-ms', s.ms, 450) + ' ms', W / 2, cy + 46, 18, P.goldLight, 'center', '700');
    T(s.msg.slice(0, 40), W / 2, cy + 130, 17, P.ivory, 'center', '600');
    s.order.forEach((id, i) => { const y = cy + 175 + i * 28; T(String(x.nm(id)).slice(0, 12) + (id === me ? ' (du)' : ''), W / 2 - 120, y, 16, id === s.win && sh ? P.goldLight : P.ivory, 'left', '600');
      for (let k = 0; k < ROUNDS; k++) { dia(W / 2 + 24 + k * 20, y - 6, 6, k < s.scores[id] ? P.gold : 'rgba(212,175,55,.18)'); } }); },
  down(x) { const s = x.s; if (okB(s) && (s.phase === 'wait' || s.phase === 'go') && !has(s.locked, x.me)) x.act({ k: 'tap' }); } });
})();
