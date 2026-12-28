/* Reversi, Tic-Tac-Toe online und Käsekästchen (je 2 Spieler). Der Host rechnet; jede Aktion wird streng geprüft
   (Typ, Feldindex, nur der Spieler am Zug, nur gültige Züge). Bots füllen freie Plätze.
   Darstellung: Lux3D-Bühnen (Filz, Nussholz, Marmor) mit Goldrand, plastische Steine/Figuren, Flip-, Fall- und Pop-Animationen. */
(() => {
const K = Kit, M = Mini, { T } = M, ctx = K.ctx;
const BOT = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join('');
const botOk = (pl, pid, a) => { const q = Array.isArray(pl) ? pl.find(p => p && p.id === pid) : null; return !!q && (!q.bot || a.bt === BOT); };
const okOrder = o => Array.isArray(o) && o.length === 2 && o.every(v => typeof v === 'string' && v.length > 0 && v.length < 20);
const { isObj, int, L3, TAU, R, cl, EO, EB, RM, sh, rrp, spr, blit, status, shadowAt } = MPBoard;
/* Schilder mit Punktzahl: kurzer Zusatz „AM ZUG“, damit nichts in die Zahl läuft; die Zahl springt, wenn sie sich ändert */
const PS = new Map();
function plate(x, p, o) {
  const key = x.s.order.join() + o.name + p.x, was = PS.get(key); if (PS.size > 12) PS.clear();
  if (!was || was.v !== o.score) PS.set(key, { v: o.score, t: was && o.score > was.v ? x.now : -1e9 });
  MPBoard.plate(x, p, Object.assign({}, o, { me: false, sub: o.me ? 'DU' : '' }));
  const u = RM() ? 1 : (x.now - PS.get(key).t) / 700; if (u < 1) { const cx = p.x + p.w - p.h * .45, cy = p.y + p.h / 2; L3.glow(cx, cy, p.h * .7 * (1 - u * .4), '#f6e3a1', .75 * (1 - u)); ctx.strokeStyle = `rgba(246,227,161,${1 - u})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, p.h * (.3 + .35 * EO(u)), 0, TAU); ctx.stroke(); }
}
/* Rückmeldung, wenn etwas nicht geht: roter Ring am Feld, Ton, kurzer Hinweis unter dem Brett */
const NO = { t: -1e9, x: 0, y: 0, r: 0, txt: '' };
const deny = (x, px, py, r, txt) => { if (x.over || x.now - NO.t < 250) return; NO.t = x.now; NO.x = px; NO.y = py; NO.r = r; NO.txt = txt; K.beep(240, 170, .11, 'sine', .05); };
function drawNo(x, g) {
  const u = (x.now - NO.t) / 1500; if (u < 0 || u >= 1) return; const k = RM() ? 0 : Math.sin(u * 60) * 5 * Math.max(0, 1 - u * 4), a = cl((1 - u) * 3), r = NO.r;
  if (r) { ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = '#e0566a'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(NO.x + k, NO.y, r, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(NO.x + k - r * .42, NO.y - r * .42); ctx.lineTo(NO.x + k + r * .42, NO.y + r * .42); ctx.moveTo(NO.x + k + r * .42, NO.y - r * .42); ctx.lineTo(NO.x + k - r * .42, NO.y + r * .42); ctx.stroke(); ctx.restore(); }
  ctx.save(); ctx.globalAlpha = a; const w = Math.min(x.W - 24, 46 + NO.txt.length * 8), y = g.sy - 24; L3.plate(x.W / 2 - w / 2, y, w, 36, { r: 18, label: NO.txt, size: 14, color: '#ffc9d0', fill: 'rgba(64,20,28,.97)', fill2: 'rgba(30,9,13,.98)' }); ctx.restore();
}
const lay = (x, cols, rows, o) => MPBoard.lay(x, cols, rows, Object.assign({ luft: 12 }, o));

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
const RA = { hover: -1, n: -1, t: 0, done: false, fb: 0 };
const geoRv = x => lay(x, N, N, { max: 62, pad: x.W > x.H * 1.15 ? 32 : 20 });
const cellRv = (x, m) => { const g = geoRv(x), c = Math.floor((m.x - g.x0) / g.cs), r = Math.floor((m.y - g.y0) / g.cs); return c >= 0 && c < N && r >= 0 && r < N ? r * N + c : -1; };
const myRv = x => okRv(x.s) && !x.s.done && x.s.order[x.s.cur] === x.me && !x.over;
function advance(s) {
  // nächster Spieler; wer nicht ziehen kann, setzt aus; können beide nicht, ist Schluss
  const nx = 1 - s.cur;
  if (moves(s.b, nx + 1).length) { s.cur = nx; s.pass = 0; return; }
  if (moves(s.b, s.cur + 1).length) { s.pass = 1; return; }
  s.done = true;
}
/* Stein: 1 = Onyx, 2 = Gold – mit Dicke, Gravur und Glanz */
const STONE = { 1: { side: '#000', top: ['#6a645a', '#2c2924', '#0c0b0a'], ring: 'rgba(212,175,55,.55)', mark: '#d4af37' }, 2: { side: '#5e4510', top: ['#fff3c6', '#e3c063', '#9c7a24'], ring: 'rgba(110,80,20,.55)', mark: '#7a5a1c' } };
const stoneSpr = (v, r) => spr('rv' + v, r * 2 + 8, r * 2 + r * .2 + 10, (g, w) => {
  const S = STONE[v], cx = w / 2, cy = r + 4, th = r * .17;
  g.fillStyle = S.side; g.beginPath(); g.arc(cx, cy + th, r, 0, TAU); g.fill(); g.fillRect(cx - r, cy, r * 2, th);
  const eg = g.createLinearGradient(cx - r, 0, cx + r, 0); eg.addColorStop(0, 'rgba(255,255,255,.18)'); eg.addColorStop(.5, 'rgba(255,255,255,0)'); eg.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = eg; g.beginPath(); g.arc(cx, cy + th, r, 0, Math.PI); g.fill();
  const q = g.createRadialGradient(cx - r * .38, cy - r * .42, r * .05, cx, cy, r * 1.02); q.addColorStop(0, S.top[0]); q.addColorStop(.45, S.top[1]); q.addColorStop(1, S.top[2]);
  g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
  g.strokeStyle = S.ring; g.lineWidth = Math.max(1, r * .05); g.beginPath(); g.arc(cx, cy, r * .74, 0, TAU); g.stroke();
  g.strokeStyle = v === 1 ? 'rgba(255,255,255,.08)' : 'rgba(255,250,220,.55)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy + 1.2, r * .74, .15 * Math.PI, .85 * Math.PI); g.stroke();
  const d = r * .16; g.fillStyle = S.mark; g.globalAlpha = .8; g.beginPath(); g.moveTo(cx, cy - d); g.lineTo(cx + d * .8, cy); g.lineTo(cx, cy + d); g.lineTo(cx - d * .8, cy); g.closePath(); g.fill(); g.globalAlpha = 1;
  const hl = g.createRadialGradient(cx - r * .4, cy - r * .48, 0, cx - r * .4, cy - r * .48, r * .62); hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
  g.strokeStyle = v === 1 ? 'rgba(212,175,55,.6)' : 'rgba(255,245,200,.7)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r - .5, 0, TAU); g.stroke();
});
const stoneAt = (cx, cy, r, v, o = {}) => { const c = stoneSpr(v, Math.round(r)), w = r * 2 + 8, h = r * 2 + r * .2 + 10, lift = o.lift || 0, sx = o.sx == null ? 1 : o.sx, sc = o.sc || 1;
  if (o.shadow !== false) shadowAt(cx + lift * .35, cy + r * .28, r * (1 + lift / r * .35) * sc, (o.a == null ? 1 : o.a) * (1 - Math.min(.6, lift / r * .5)));
  ctx.save(); ctx.globalAlpha *= o.a == null ? 1 : o.a; ctx.translate(cx, cy - lift); ctx.scale(Math.max(.05, sx) * sc, sc); blit(c, -w / 2, -(r + 4), w, h); ctx.restore(); };
function boardRv(g) { /* Gravur, Sternpunkte, Koordinaten – statisch, daher als Sprite */
  return spr('rvboard', g.bw + 2 * g.pad, g.bh + 2 * g.pad, (c) => { const p = g.pad, cs = g.cs;
    for (let k = 0; k <= N; k++) { const a = p + k * cs; c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = k % N ? 1.2 : 1.8; c.beginPath(); c.moveTo(a, p); c.lineTo(a, p + g.bh); c.moveTo(p, a); c.lineTo(p + g.bw, a); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a + 1.2, p); c.lineTo(a + 1.2, p + g.bh); c.moveTo(p, a + 1.2); c.lineTo(p + g.bw, a + 1.2); c.stroke(); }
    [[2, 2], [2, 6], [6, 2], [6, 6]].forEach(([r, q]) => { const x = p + q * cs, y = p + r * cs, gr = c.createRadialGradient(x - 1, y - 1, 0, x, y, 4.5); gr.addColorStop(0, '#fff1c0'); gr.addColorStop(1, '#9c7a24'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, Math.max(3, cs * .07), 0, TAU); c.fill(); });
    if (p >= 28) { c.fillStyle = 'rgba(246,227,161,.5)'; c.font = `600 11px ${K.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let k = 0; k < N; k++) { c.fillText('ABCDEFGH'[k], p + (k + .5) * cs, p * .8); c.fillText(String(k + 1), p * .8, p + (k + .5) * cs); } }
  }); }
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
  draw(x) { const s = x.s; if (!okRv(s)) throw new Error('bad state'); R(() => drawRv(x)); },
  move(x, m) { RA.hover = cellRv(x, m); },
  up(x, m) { const i = cellRv(x, m); if (i < 0 || !okRv(x.s) || x.s.done || x.over) return; if (myRv(x) && flips(x.s.b, i, x.s.cur + 1).length) { NO.t = -1e9; x.act({ k: 'put', i }); return; }
    const g = geoRv(x); deny(x, g.x0 + (i % N + .5) * g.cs, g.y0 + ((i / N | 0) + .5) * g.cs, g.cs * .36, !myRv(x) ? 'Du bist noch nicht dran' : x.s.b[i] ? 'Hier liegt schon ein Stein' : 'Hier drehst du keinen Stein um'); } });
function drawRv(x) {
  const { W, s } = x, g = geoRv(x), cs = g.cs, x0 = g.x0, y0 = g.y0, mine = myRv(x), v = s.cur + 1, now = x.now, rd = RM(), sr = cs * .4;
  if (RA.n !== s.last) { RA.n = s.last; RA.t = now; RA.fb = 0; if (s.last >= 0) K.beep(420, 260, .06, 'sine', .04); }
  const age = rd ? 1e9 : now - RA.t, lr = s.last >= 0 ? s.last / N | 0 : 0, lc = s.last >= 0 ? s.last % N : 0;
  const fT = i => 230 + Math.max(Math.abs((i / N | 0) - lr), Math.abs(i % N - lc)) * 75; /* Welle vom gesetzten Stein aus */
  L3.stage({ mat: 'felt', x: x0 - g.pad, y: y0 - g.pad, w: g.bw + 2 * g.pad, h: g.bh + 2 * g.pad, r: 22 });
  blit(boardRv(g), x0 - g.pad, y0 - g.pad, g.bw + 2 * g.pad, g.bh + 2 * g.pad);
  const a1 = count(s.b, 1), a2 = count(s.b, 2);
  s.order.forEach((id, i) => plate(x, g.pl[i], { name: x.nm(id), on: !s.done && s.cur === i, me: id === x.me, score: i ? a2 : a1, icon: (cx, cy, r) => stoneAt(cx, cy - 1, r, i + 1) }));
  const ms = mine ? moves(s.b, v) : [];
  if (mine) { const k = rd ? .5 : .5 + .5 * Math.sin(now / 260);
    ms.forEach(i => { const px = x0 + (i % N + .5) * cs, py = y0 + ((i / N | 0) + .5) * cs;
      if (i === RA.hover) stoneAt(px, py, sr, v, { a: .5, shadow: false });
      else { ctx.strokeStyle = `rgba(246,227,161,${.28 + .25 * k})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(px, py, cs * (.13 + .03 * k), 0, TAU); ctx.stroke(); } }); }
  let flipping = false;
  /* Start: die vier Steine fallen nacheinander aufs Filz; Ende: Steine werden gezählt und wippen als Welle */
  if (s.last < 0 && !RA.open) { RA.open = true; RA.t0 = now; RA.kn = 0; } else if (s.last >= 0) RA.open = false;
  const intro = rd || s.last >= 0 ? 1e9 : now - RA.t0, outro = s.done && !rd ? now - RA.t - 900 : -1; let ord = 0;
  for (let i = 0; i < 64; i++) if (s.b[i]) { const px = x0 + (i % N + .5) * cs, py = y0 + ((i / N | 0) + .5) * cs;
    if (i === s.last && age < 300) { const u = EO(age / 300); stoneAt(px, py, sr, s.b[i], { lift: (1 - u) * cs * .9, sc: 1.18 - .18 * u, a: cl(age / 90) }); if (age > 230 && !RA.fb) { RA.fb = 1; K.fx.burst(px, py, { n: 8, speed: 90, life: 450, size: .5, gravity: 60 }); } continue; }
    if (s.fl.includes(i) && age < fT(i) + 430) { const u = cl((age - fT(i)) / 430); if (u > 0 && u < 1) flipping = true;
      stoneAt(px, py, sr, u < .5 ? 3 - s.b[i] : s.b[i], { lift: Math.sin(u * Math.PI) * sr * 1.1, sx: Math.abs(Math.cos(u * Math.PI)) }); continue; }
    if (intro < 1300) { const u = cl((intro - 180 - ord++ * 170) / 420); if (u > 0) stoneAt(px, py, sr, s.b[i], { lift: (1 - K.fx.EASE.bounce(u)) * cs * 1.7, a: cl(u * 5) }); if (u > .36 && !(RA.kn & (1 << ord))) { RA.kn |= 1 << ord; K.beep(400 - ord * 20, 240, .06, 'sine', .04); } continue; }
    if (outro >= 0) { const w = s.b[i] === (a1 >= a2 ? 1 : 2) ? Math.max(0, Math.sin((outro - (i % N + (i / N | 0)) * 60) / 190)) * Math.exp(-outro / 2400) : 0; stoneAt(px, py, sr, s.b[i], { lift: w * cs * .28 }); continue; }
    stoneAt(px, py, sr, s.b[i]);
    if (i === s.last) { ctx.fillStyle = s.b[i] === 1 ? '#f6e3a1' : '#15130f'; ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(px, py - 1, Math.max(2.5, cs * .05), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } }
  if (flipping && !RA.snd) { RA.snd = 1; K.beep(620, 880, .05, 'triangle', .025); } else if (!flipping) RA.snd = 0;
  if (s.done && !RA.done) { RA.done = true; K.fx.burst(W / 2, y0 + g.bh / 2, { n: 34, speed: 260, life: 1100, size: .9, dir: -Math.PI / 2, spread: 2.8, gravity: 260 }); } else if (!s.done) RA.done = false;
  if (s.last >= 0) RA.kn = 0;
  if (s.fl.length && age > 260 && age < 1400 && s.last >= 0 && !rd) { const u = cl((age - 260) / 1100), px = x0 + (lc + .5) * cs, py = y0 + (lr + .5) * cs - cs * (.55 + .5 * EO(u)); ctx.save(); ctx.globalAlpha = cl((1 - u) * 2.5); L3.text('+' + (s.fl.length + 1), Math.max(x0 + 20, Math.min(x0 + g.bw - 20, px)), lr ? py : y0 + cs * (1.3 + .3 * EO(u)), Math.min(34, cs * .7), '#f6e3a1', { weight: 700 }); ctx.restore(); }
  drawNo(x, g);
  if (!s.done && x.now - NO.t > 1500) status(x, g, s.pass ? String(x.nm(s.order[1 - s.cur])) + ' muss aussetzen' : mine ? 'Du bist dran' : String(x.nm(s.order[s.cur])) + ' ist dran', mine && !s.pass);
}

/* ---------------- Tic-Tac-Toe online ---------------- */
const L3W = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winLine = b => L3W.find(l => b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) || null;
const okT = s => isObj(s) && Array.isArray(s.b) && s.b.length === 9 && s.b.every(v => v === 0 || v === 1 || v === 2) && okOrder(s.order) &&
  (s.cur === 0 || s.cur === 1) && Array.isArray(s.sc) && s.sc.length === 2 && s.sc.every(v => int(v, 0, 3)) && int(s.round, 1, 9) && int(s.start, 0, 1) && (s.rw === null || int(s.rw, 0, 2)) && typeof s.done === 'boolean';
const TA = { hover: -1, rw: null, t: 0, prev: Array(9).fill(0), pt: Array(9).fill(-1e9), fb: false };
const geoT = x => lay(x, 3, 3, { max: 132, pad: 26, bot: 112 });
const cellT = (x, m) => { const g = geoT(x), c = Math.floor((m.x - g.x0) / g.cs), r = Math.floor((m.y - g.y0) / g.cs); return c >= 0 && c < 3 && r >= 0 && r < 3 ? r * 3 + c : -1; };
const myT = x => okT(x.s) && !x.s.done && x.s.rw === null && x.s.order[x.s.cur] === x.me && !x.over;
const minimax = (b, v, me) => { const w = winLine(b); if (w) return b[w[0]] === me ? 10 : -10; if (b.every(Boolean)) return 0;
  let best = v === me ? -99 : 99; for (let i = 0; i < 9; i++) if (!b[i]) { b[i] = v; const r = minimax(b, 3 - v, me); b[i] = 0; best = v === me ? Math.max(best, r) : Math.min(best, r); } return best; };
/* Plastische Figuren: X als zwei extrudierte Rubin-Balken, O als Saphir-Ring (Torus) */
const PIECE = { 1: { c: '#c62f48', l: '#f38a9a', d: '#6d1424', e: '#3d0912' }, 2: { c: '#2f6fd0', l: '#9cc0f5', d: '#163a75', e: '#0b1f42' } };
const pieceSpr = (v, cs) => spr('ttt' + v, cs, cs, (g) => { const C = PIECE[v], m = cs / 2, d = cs * .055;
  g.translate(m, m);
  if (v === 1) { const L = cs * .64, t = cs * .17, bar = (dx, dy) => rrp(g, -L / 2 + dx, -t / 2 + dy, L, t, t * .45);
    const each = fn => [Math.PI / 4, -Math.PI / 4].forEach(a => { g.save(); g.rotate(a); fn(a); g.restore(); });
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = cs * .06; g.shadowOffsetY = d * 1.6; g.shadowOffsetX = d * .5; g.fillStyle = C.e; g.translate(0, d); each(() => { bar(0, 0); g.fill(); }); g.restore();
    each(a => { const q = g.createLinearGradient(0, -t / 2, 0, t / 2); const up = a > 0; q.addColorStop(0, up ? C.l : C.c); q.addColorStop(.5, C.c); q.addColorStop(1, C.d); g.fillStyle = q; bar(0, 0); g.fill();
      g.strokeStyle = 'rgba(255,235,200,.55)'; g.lineWidth = Math.max(1, cs * .008); bar(0, 0); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = Math.max(1, cs * .012); g.beginPath(); g.moveTo(-L / 2 + t * .6, -t * .26); g.lineTo(L / 2 - t * .6, -t * .26); g.stroke(); });
  } else { const rr = cs * .245, t = cs * .15;
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = cs * .06; g.shadowOffsetY = d * 1.6; g.strokeStyle = C.e; g.lineWidth = t; g.beginPath(); g.arc(0, d, rr, 0, TAU); g.stroke(); g.restore();
    g.fillStyle = C.e; g.beginPath(); g.arc(0, d, rr + t / 2, 0, TAU); g.arc(0, d, rr - t / 2, 0, TAU, true); g.fill();
    const q = g.createRadialGradient(-rr * .15, -rr * .2, rr - t / 2, 0, 0, rr + t / 2); q.addColorStop(0, C.d); q.addColorStop(.35, C.l); q.addColorStop(.6, C.c); q.addColorStop(1, C.d);
    g.fillStyle = q; g.beginPath(); g.arc(0, 0, rr + t / 2, 0, TAU); g.arc(0, 0, rr - t / 2, 0, TAU, true); g.fill();
    g.strokeStyle = 'rgba(255,235,200,.5)'; g.lineWidth = Math.max(1, cs * .008); g.beginPath(); g.arc(0, 0, rr + t / 2, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = Math.max(1.2, cs * .014); g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, rr + t * .12, Math.PI * 1.08, Math.PI * 1.55); g.stroke(); }
});
const pieceAt = (v, cx, cy, cs, o = {}) => { const c = pieceSpr(v, Math.round(cs)), sc = o.sc || 1; ctx.save(); ctx.globalAlpha *= o.a == null ? 1 : o.a; ctx.translate(cx, cy - (o.lift || 0)); ctx.scale(sc, sc); blit(c, -cs / 2, -cs / 2, cs, cs); ctx.restore(); };
const gridT = g => spr('tttgrid', g.bw + 20, g.bh + 20, (c) => { const cs = g.cs, t = Math.max(6, cs * .07), o = 10, ins = cs * .1;
  const bar = (x, y, w, h) => { c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 8; c.shadowOffsetY = 4; c.fillStyle = '#4a360f'; rrp(c, x, y + 2, w, h, t / 2); c.fill(); c.restore();
    const q = w < h ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#fff1c0'); q.addColorStop(.4, '#d4af37'); q.addColorStop(1, '#7a5a1c'); c.fillStyle = q; rrp(c, x, y, w, h, t / 2); c.fill();
    c.strokeStyle = 'rgba(255,248,220,.5)'; c.lineWidth = 1; rrp(c, x + .5, y + .5, w - 1, h - 1, t / 2); c.stroke(); };
  for (let k = 1; k < 3; k++) { bar(o + k * cs - t / 2, o + ins, t, g.bh - 2 * ins); }
  for (let k = 1; k < 3; k++) { bar(o + ins, o + k * cs - t / 2, g.bw - 2 * ins, t); }
});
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
  draw(x) { if (!okT(x.s)) throw new Error('bad state'); R(() => drawT(x)); },
  move(x, m) { TA.hover = cellT(x, m); },
  up(x, m) { const i = cellT(x, m); if (i < 0 || !okT(x.s) || x.s.done || x.s.rw !== null || x.over) return; if (myT(x) && !x.s.b[i]) { NO.t = -1e9; x.act({ k: 'put', i }); return; }
    const g = geoT(x); deny(x, g.x0 + (i % 3 + .5) * g.cs, g.y0 + ((i / 3 | 0) + .5) * g.cs, g.cs * .34, !myT(x) ? 'Du bist noch nicht dran' : 'Das Feld ist schon besetzt'); } });
function drawT(x) {
  const { W, s } = x, g = geoT(x), cs = g.cs, x0 = g.x0, y0 = g.y0, mine = myT(x), now = x.now, rd = RM();
  if (TA.rw !== s.rw) { TA.rw = s.rw; TA.t = now; TA.fb = false; if (s.rw) K.beep(660, 520, .12, 'sine', .05); }
  /* Rundenwechsel: Figuren der alten Runde hüpfen vom Brett, dann steht das Rundenschild kurz im Bild */
  if (TA.round !== s.round) { TA.old = !rd && TA.round && s.round > TA.round ? TA.prev.slice() : null; TA.round = s.round; TA.rt = now; }
  for (let i = 0; i < 9; i++) { if (s.b[i] && !TA.prev[i]) { TA.pt[i] = now; K.beep(s.b[i] === 1 ? 330 : 440, 200, .06, 'sine', .04); } TA.prev[i] = s.b[i]; }
  L3.stage({ mat: 'walnut', x: x0 - g.pad, y: y0 - g.pad, w: g.bw + 2 * g.pad, h: g.bh + 2 * g.pad, r: 24 });
  blit(gridT(g), x0 - 10, y0 - 10, g.bw + 20, g.bh + 20);
  s.order.forEach((id, i) => plate(x, g.pl[i], { name: x.nm(id), on: !s.done && s.rw === null && s.cur === i, me: id === x.me, score: s.sc[i], icon: (cx, cy, r) => pieceAt(i + 1, cx, cy, r * 2.6) }));
  const wl = winLine(s.b), k = rd ? 1 : .6 + .4 * Math.sin(now / 200);
  if (mine && TA.hover >= 0 && !s.b[TA.hover]) { const i = TA.hover; ctx.fillStyle = 'rgba(246,227,161,.08)'; rrp(ctx, x0 + (i % 3) * cs + cs * .1, y0 + (i / 3 | 0) * cs + cs * .1, cs * .8, cs * .8, 12); ctx.fill(); pieceAt(s.cur + 1, x0 + (i % 3 + .5) * cs, y0 + ((i / 3 | 0) + .5) * cs, cs, { a: .32 }); }
  for (let i = 0; i < 9; i++) if (s.b[i]) { const px = x0 + (i % 3 + .5) * cs, py = y0 + ((i / 3 | 0) + .5) * cs, u = rd ? 1 : cl((now - TA.pt[i]) / 380);
    if (wl && wl.includes(i)) L3.glow(px, py, cs * .55, s.b[i] === 1 ? '#e0566a' : '#5b8ee0', .35 * k);
    pieceAt(s.b[i], px, py, cs, { sc: 1.5 - .5 * EO(u), lift: (1 - K.fx.EASE.bounce(u)) * cs * .8, a: cl(u * 4) }); if (u > .36 && u < .6 && TA.dust !== TA.pt[i]) { TA.dust = TA.pt[i]; K.beep(170, 100, .07, 'sine', .06); K.fx.burst(px, py + cs * .25, { n: 8, speed: 90, life: 420, size: .5, gravity: 60 }); } }
  if (TA.old) { const e = now - TA.rt; if (e > 900) TA.old = null; else TA.old.forEach((v, i) => { if (!v) return; const u = cl((e - i * 45) / 420); if (u < 1) pieceAt(v, x0 + (i % 3 + .5) * cs, y0 + ((i / 3 | 0) + .5) * cs, cs, { lift: EO(u) * cs * .9, a: 1 - u, sc: 1 + u * .25 }); }); }
  if (!rd && now - TA.rt < 1500 && s.rw === null && !s.done) { const u = (now - TA.rt) / 1500, sc = u < .18 ? EB(u / .18) : 1; ctx.save(); ctx.globalAlpha = cl((1 - u) * 4); ctx.translate(W / 2, y0 + g.bh / 2); ctx.scale(sc, sc); L3.plate(-96, -30, 192, 60, { r: 30, label: 'Runde ' + s.round, size: 26, color: '#f6e3a1' }); ctx.restore(); }
  if (wl) { const p = i => [x0 + (i % 3 + .5) * cs, y0 + ((i / 3 | 0) + .5) * cs], q = rd ? 1 : EO((now - TA.t - 150) / 360), a = p(wl[0]), z = p(wl[2]);
    if (q > 0) L3.beam(a[0], a[1], a[0] + (z[0] - a[0]) * q, a[1] + (z[1] - a[1]) * q, '#f6e3a1', 6);
    if (q >= 1 && !TA.fb) { TA.fb = true; wl.forEach(i => K.fx.burst(...p(i), { n: 8, speed: 140, life: 700, size: .7, gravity: 120 })); } }
  drawNo(x, g);
  if (s.rw !== null && !s.done) {
    status(x, g, s.rw ? (s.order[s.rw - 1] === x.me ? 'Du gewinnst die Runde' : String(x.nm(s.order[s.rw - 1])) + ' gewinnt die Runde') : 'Unentschieden', true);
    if (s.order[s.start] === x.me) K.button('Nächste Runde', W / 2, g.sy + 46, 200, 46, () => x.act({ k: 'next' }), { primary: true });
    else T('Warte auf ' + String(x.nm(s.order[s.start])) + ' …', W / 2, g.sy + 34, 14, '#8f8571', 'center', '500');
  } else if (!s.done && x.now - NO.t > 1500) { status(x, g, mine ? 'Du bist dran' : String(x.nm(s.order[s.cur])) + ' ist dran', mine); T('Runde ' + s.round + ' · zwei Siege gewinnen', W / 2, g.sy + 30, 12, '#8f8571', 'center', '600'); }
}

/* ---------------- Käsekästchen ---------------- */
// 4×4 Kästchen, 5×5 Punkte. Kanten 0–19 waagerecht (Zeile r 0–4, Spalte c 0–3), 20–39 senkrecht (Zeile r 0–3, Spalte c 0–4).
const DB = 4, NE = 40;
const boxEdges = k => { const r = k / DB | 0, c = k % DB; return [r * DB + c, (r + 1) * DB + c, 20 + r * 5 + c, 20 + r * 5 + c + 1]; };
const BOXES_OF = Array.from({ length: NE }, (_, i) => { const o = []; for (let k = 0; k < DB * DB; k++) if (boxEdges(k).includes(i)) o.push(k); return o; });
const sides = (e, k) => boxEdges(k).filter(i => e[i]).length;
const okDb = s => isObj(s) && Array.isArray(s.e) && s.e.length === NE && s.e.every(v => v === 0 || v === 1 || v === 2) && Array.isArray(s.bx) && s.bx.length === DB * DB &&
  s.bx.every(v => v === 0 || v === 1 || v === 2) && okOrder(s.order) && (s.cur === 0 || s.cur === 1) && int(s.last, -1, NE - 1) && typeof s.done === 'boolean';
const DA = { hover: -1, n: 0, t: 0, et: Array(NE).fill(-1e9), bt: Array(DB * DB).fill(-1e9), pe: Array(NE).fill(0), pb: Array(DB * DB).fill(0), done: false };
const geoDb = x => lay(x, DB, DB, { max: 104, pad: 36 });
const edgeXY = (g, i) => { if (i < 20) { const r = i / DB | 0, c = i % DB; return [g.x0 + c * g.cs, g.y0 + r * g.cs, g.x0 + (c + 1) * g.cs, g.y0 + r * g.cs]; }
  const j = i - 20, r = j / 5 | 0, c = j % 5; return [g.x0 + c * g.cs, g.y0 + r * g.cs, g.x0 + c * g.cs, g.y0 + (r + 1) * g.cs]; };
const edgeAt = (x, m) => { if (!okDb(x.s)) return -1; const g = geoDb(x); let best = -1, bd = g.cs * .34;
  for (let i = 0; i < NE; i++) { if (x.s.e[i]) continue; const [a, b, c, d] = edgeXY(g, i), dist = Math.hypot(m.x - (a + c) / 2, m.y - (b + d) / 2); if (dist < bd) { bd = dist; best = i; } }
  return best; };
const myDb = x => okDb(x.s) && !x.s.done && x.s.order[x.s.cur] === x.me && !x.over;
const DBC = { 1: '#2f6fd0', 2: '#c62f48' };
/* Goldbalken bzw. Juwel-Strich zwischen zwei Punkten */
function barDb(a, b, c, d, t, col, o = {}) { const hz = b === d, len = hz ? c - a : d - b, gx = hz ? a : a - t / 2, gy = hz ? b - t / 2 : b, w = hz ? len : t, h = hz ? t : len;
  ctx.save(); ctx.globalAlpha *= o.a == null ? 1 : o.a;
  if (o.glow) { ctx.shadowColor = sh(col, 1.6); ctx.shadowBlur = 14 * o.glow; }
  ctx.fillStyle = 'rgba(40,30,15,.35)'; rrp(ctx, gx + 1.5, gy + 3, w, h, t / 2); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = sh(col, .45); rrp(ctx, gx, gy + 1.8, w, h, t / 2); ctx.fill();
  const q = hz ? ctx.createLinearGradient(0, gy, 0, gy + h) : ctx.createLinearGradient(gx, 0, gx + w, 0); q.addColorStop(0, sh(col, 1.6)); q.addColorStop(.45, col); q.addColorStop(1, sh(col, .6));
  ctx.fillStyle = q; rrp(ctx, gx, gy, w, h, t / 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; rrp(ctx, gx + .5, gy + .5, w - 1, h - 1, t / 2); ctx.stroke(); ctx.restore(); }
const gridDb = g => spr('dbgrid', g.bw + 2 * g.pad, g.bh + 2 * g.pad, (c) => { const p = g.pad, cs = g.cs;
  c.lineCap = 'round';
  for (let r = 0; r <= DB; r++) for (let q = 0; q <= DB; q++) { const x = p + q * cs, y = p + r * cs;
    if (q < DB) { c.strokeStyle = 'rgba(90,70,40,.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + cs - 8, y); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 8, y + 2); c.lineTo(x + cs - 8, y + 2); c.stroke(); }
    if (r < DB) { c.strokeStyle = 'rgba(90,70,40,.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + 8); c.lineTo(x, y + cs - 8); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + 2, y + 8); c.lineTo(x + 2, y + cs - 8); c.stroke(); } }
});
const studSpr = r => spr('stud', r * 3, r * 3, () => L3.sphere(r * 1.5, r * 1.35, r, 'gold'));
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
  draw(x) { if (!okDb(x.s)) throw new Error('bad state'); R(() => drawDb(x)); },
  move(x, m) { DA.hover = edgeAt(x, m); },
  up(x, m) { const i = edgeAt(x, m); if (!okDb(x.s) || x.s.done || x.over) return; if (i >= 0 && myDb(x)) { NO.t = -1e9; x.act({ k: 'put', i }); DA.hover = -1; return; }
    const g = geoDb(x); if (m.x < g.x0 - g.pad || m.x > g.x0 + g.bw + g.pad || m.y < g.y0 - g.pad || m.y > g.y0 + g.bh + g.pad) return;
    deny(x, m.x, m.y, 16, !myDb(x) ? 'Du bist noch nicht dran' : 'Tippe auf einen freien Strich'); } });
function drawDb(x) {
  const { W, s } = x, g = geoDb(x), cs = g.cs, mine = myDb(x), filled = s.e.filter(Boolean).length, now = x.now, rd = RM(), t = Math.max(6, cs * .095);
  if (filled < DA.n) { DA.pe.fill(0); DA.pb.fill(0); }
  if (filled !== DA.n) { DA.n = filled; DA.t = now; if (filled) K.beep(520, 640, .05, 'triangle', .03); }
  for (let i = 0; i < NE; i++) { if (s.e[i] && !DA.pe[i]) DA.et[i] = now; DA.pe[i] = s.e[i]; }
  for (let k = 0; k < DB * DB; k++) { if (s.bx[k] && !DA.pb[k]) { DA.bt[k] = now; const r = k / DB | 0, c = k % DB; K.fx.burst(g.x0 + (c + .5) * cs, g.y0 + (r + .5) * cs, { n: 12, speed: 150, life: 650, size: .7, gravity: 90 }); K.beep(780, 1180, .1, 'sine', .05); } DA.pb[k] = s.bx[k]; }
  L3.stage({ mat: 'marble', x: g.x0 - g.pad, y: g.y0 - g.pad, w: g.bw + 2 * g.pad, h: g.bh + 2 * g.pad, r: 22 });
  blit(gridDb(g), g.x0 - g.pad, g.y0 - g.pad, g.bw + 2 * g.pad, g.bh + 2 * g.pad);
  s.order.forEach((id, i) => plate(x, g.pl[i], { name: x.nm(id), on: !s.done && s.cur === i, me: id === x.me, score: count(s.bx, i + 1), icon: (cx, cy, r) => L3.gem(cx, cy, r * .9, DBC[i + 1], { cut: 'square', shadow: false, sparkle: false }) }));
  for (let k = 0; k < DB * DB; k++) if (s.bx[k]) { const r = k / DB | 0, c = k % DB, u = rd ? 1 : cl((now - DA.bt[k]) / 420), sc = .4 + .6 * EB(u), m = t / 2 + cs * .1, w = (cs - 2 * m) * sc, px = g.x0 + c * cs + cs / 2, py = g.y0 + r * cs + cs / 2;
    L3.block(px - w / 2, py - w / 2 - (1 - u) * 10, w, w, DBC[s.bx[k]], { depth: Math.max(3, cs * .06), r: cs * .1 });
    L3.gem(px, py - cs * .02 - (1 - u) * 10, cs * .14 * sc, 'gold', { cut: 'diamond', shadow: false }); }
  if (mine && DA.hover >= 0 && !s.e[DA.hover]) { const [a, b, c, d] = edgeXY(g, DA.hover); barDb(a, b, c, d, t, DBC[s.cur + 1], { a: .45 }); }
  const kk = rd ? .6 : .5 + .5 * Math.sin(now / 220);
  for (let i = 0; i < NE; i++) if (s.e[i]) { let [a, b, c, d] = edgeXY(g, i); const u = rd ? 1 : EO((now - DA.et[i]) / 240);
    if (u < 1) { const mx = (a + c) / 2, my = (b + d) / 2; a = mx + (a - mx) * u; c = mx + (c - mx) * u; b = my + (b - my) * u; d = my + (d - my) * u; }
    barDb(a, b, c, d, t, DBC[s.e[i]], { glow: i === s.last ? kk : 0 }); }
  const sr = Math.max(4.5, cs * .075), st = studSpr(Math.round(sr * 2) / 2);
  for (let r = 0; r <= DB; r++) for (let c = 0; c <= DB; c++) blit(st, g.x0 + c * cs - sr * 1.5, g.y0 + r * cs - sr * 1.35, sr * 3, sr * 3);
  if (s.done && !DA.done) { DA.done = true; K.fx.burst(W / 2, g.y0 + g.bh / 2, { n: 34, speed: 260, life: 1100, size: .9, dir: -Math.PI / 2, spread: 2.8, gravity: 260 }); } else if (!s.done) DA.done = false;
  drawNo(x, g);
  if (!s.done && x.now - NO.t > 1500) status(x, g, mine ? 'Du bist dran – zieh einen Strich' : String(x.nm(s.order[s.cur])) + ' ist dran', mine);
}
})();
