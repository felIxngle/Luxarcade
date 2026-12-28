/* Heimlauf (2–4), Backgammon (2) und Fünf in einer Reihe (2). Der Host rechnet und würfelt (nur in apply, nie der Client);
   jede Aktion wird streng geprüft, der Stand ebenso. Animationen leben in x.ui und lesen nur Zähler aus dem Stand (rn = Wurf, mn = Zug). */
(() => {
const K = Kit, M = Mini, { T } = M, ctx = K.ctx;
const BOT = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join('');
const botOk = (pl, pid, a) => { const q = Array.isArray(pl) ? pl.find(p => p && p.id === pid) : null; return !!q && (!q.bot || a.bt === BOT); };
const okIds = (o, a, b) => Array.isArray(o) && o.length >= a && o.length <= b && o.every(v => typeof v === 'string' && v.length > 0 && v.length < 20);
const { isObj, int, L3, TAU, R, cl, EO, EB, RM, sh, rrp, spr, blit, lay, plate, status, shadowAt } = MPBoard;
const rnd6 = () => { const a = new Uint8Array(1); do crypto.getRandomValues(a); while (a[0] >= 252); return a[0] % 6 + 1; };
const nmOf = (x, i) => String(x.nm(x.s.order[i]));
const lerp = (a, b, t) => a + (b - a) * t;
/* Lichthof als Sprite: Farbe 'r,g,b' */
const halo = (x, y, r, a, c = '246,227,161') => { r = Math.max(2, Math.round(r)); const q = spr('halo' + c, r * 2, r * 2, (g, w) => { const z = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); z.addColorStop(0, `rgba(${c},.9)`); z.addColorStop(.5, `rgba(${c},.38)`); z.addColorStop(1, `rgba(${c},0)`); g.fillStyle = z; g.fillRect(0, 0, w, w); }); ctx.save(); ctx.globalAlpha *= cl(a); blit(q, x - r, y - r, r * 2, r * 2); ctx.restore(); };
/* Leuchtring um erlaubte Ziele: dunkle Kontur, helle Linie, pulsiert über k */
const ringAt = (x, y, r, k, fy = 1) => { ctx.beginPath(); ctx.ellipse(x, y, r + 1.5 * k, (r + 1.5 * k) * fy, 0, 0, TAU); ctx.strokeStyle = 'rgba(20,12,0,.55)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#fff1c0'; ctx.lineWidth = 2.6; ctx.stroke(); };
const brass = (g, x0, x1, y = 0) => { const q = g.createLinearGradient(x0, y, x1, y); q.addColorStop(0, '#6d5217'); q.addColorStop(.3, '#fff1c0'); q.addColorStop(.58, '#d4af37'); q.addColorStop(1, '#5e4510'); return q; };
const puff = (x, y, n = 6) => { if (!RM()) K.fx.burst(x, y, { n, speed: 70, life: 380, size: .42, gravity: 50 }); };
const DTH = [.03, .31, .62, .93], ROLL = 860;
const rollSnd = (u, t) => { while (u.sn < 4 && t >= DTH[u.sn]) { K.beep(250 - u.sn * 26 + Math.random() * 50, 95, .035, 'triangle', .06 - u.sn * .011); u.sn++; } };
/* Zähler gegen den letzten Stand halten: neuer Wurf / neuer Zug startet eine Animation */
function track(x) { const s = x.s, u = x.ui; if (u.rn === undefined) { u.rn = s.rn; u.mn = s.mn; u.rt = u.mt = -1e9; u.sn = 4; u.lm = []; u.sel = -1; }
  if (u.rn !== s.rn) { u.rn = s.rn; u.rt = RM() ? -1e9 : x.now; u.sn = 0; u.sel = -1; }
  if (u.mn !== s.mn) { const one = s.mn === u.mn + 1; u.mn = s.mn; u.lm = s.lm.slice(); u.mt = one && !RM() ? x.now : -1e9; u.hop = 0; u.fl = 0; u.sel = -1; if (RM()) K.beep(300, 200, .05, 'sine', .04); }
  return u; }

/* ---------------- Heimlauf ---------------- */
/* Position je Figur: -1 Haus, 0–39 Laufring ab eigenem Startfeld, ab 40 Zielgasse. Sitz·10 = Startfeld auf dem Ring. */
const HC = ['#b8283f', '#2f6fd0', '#1f8a5b', '#8a5bd0'], SEAT = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
const okHm = s => isObj(s) && okIds(s.order, 2, 4) && (s.np === 2 || s.np === 4) && Array.isArray(s.p) && s.p.length === s.order.length &&
  s.p.every(q => Array.isArray(q) && q.length === s.np && q.every((v, i) => int(v, -1, 39 + s.np) && (v < 0 || q.indexOf(v) === i))) && int(s.cur, 0, s.order.length - 1) &&
  (s.ph === 'roll' || s.ph === 'move') && int(s.die, 0, 6) && int(s.rn, 0, 1e7) && int(s.mn, 0, 1e7) && int(s.by, 0, s.order.length - 1) && int(s.tr, 0, 2) && int(s.nt, 0, 3) &&
  typeof s.done === 'boolean' && int(s.win, -1, s.order.length - 1) && Array.isArray(s.lm) && (!s.lm.length || (s.lm.length === 6 && int(s.lm[0], 0, s.order.length - 1) && int(s.lm[1], 0, s.np - 1) && int(s.lm[2], -1, 43) && int(s.lm[3], 0, 43) && int(s.lm[4], -1, s.order.length - 1) && int(s.lm[5], -1, s.np - 1)));
const seatOf = (s, i) => SEAT[s.order.length][i], absF = (s, pl, v) => (seatOf(s, pl) * 10 + v) % 40;
const hmTo = (s, pl, i, d) => { const q = s.p[pl], v = q[i]; if (v < 0) return d === 6 && !q.includes(0) ? 0 : -1; const t = v + d; if (t >= 40 + s.np || q.includes(t)) return -1;
  if (t >= 40) for (let k = Math.max(40, v + 1); k < t; k++) if (q.includes(k)) return -1; return t; };
/* Pflichten: Mit der Sechs muss eine Figur heraus, das Startfeld wird geräumt, solange noch jemand im Haus wartet */
const hmMoves = s => { const pl = s.cur, q = s.p[pl], all = []; if (!s.die) return all; for (let i = 0; i < s.np; i++) if (hmTo(s, pl, i, s.die) >= 0) all.push(i);
  if (q.includes(-1)) { const o = all.filter(i => q[i] < 0); if (o.length) return o; const z = q.indexOf(0); if (z >= 0 && all.includes(z)) return [z]; } return all; };
const stuck = (q, np) => q.every(v => { if (v < 0) return true; if (v < 40) return false; for (let k = v + 1; k < 40 + np; k++) if (!q.includes(k)) return false; return true; });
const hmNext = s => { s.cur = (s.cur + 1) % s.order.length; s.ph = 'roll'; s.tr = 0; };
const hmRisk = (s, pl, v) => { if (v < 0 || v > 39) return 0; const f = absF(s, pl, v); let n = 0; s.p.forEach((q, o) => { if (o !== pl) q.forEach(w => { if (w >= 0 && w < 40) { const d = (f - absF(s, o, w) + 40) % 40; if (d > 0 && d < 7 && w + d < 40) n++; } else if (w < 0 && f === seatOf(s, o) * 10) n += .6; }); }); return n; };
MP.add({ id: 'heimlauf', title: 'Heimlauf', desc: 'Raus mit der Sechs, einmal rundherum – und niemandem im Weg stehen.', min: 2, max: 4,
  modes: [{ id: 'normal', name: 'Klassisch', desc: 'Vier Figuren, alle starten im Haus. Zeit mitbringen.' }, { id: 'schnell', name: 'Schnell', desc: 'Zwei Figuren, eine steht schon auf dem Startfeld.' }],
  init: (pl, cfg) => { const np = isObj(cfg) && cfg.mode === 'schnell' ? 2 : 4, order = pl.map(p => p.id); return { np, order, p: order.map(() => np === 2 ? [0, -1] : [-1, -1, -1, -1]), cur: Math.floor(Math.random() * order.length), ph: 'roll', die: 0, rn: 0, by: 0, tr: 0, nt: 0, mn: 0, lm: [], done: false, win: -1 }; },
  turn: s => !okHm(s) || s.done ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okHm(s) || typeof pid !== 'string' || !isObj(a) || s.done || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    const me = s.cur, q = s.p[me];
    if (a.k === 'roll') { if (s.ph !== 'roll') return false; s.die = rnd6(); s.rn++; s.by = me; s.nt = 0;
      if (hmMoves(s).length) { s.ph = 'move'; return true; }
      if (s.die === 6) { s.nt = 2; return true; } // Sechs ohne Zug: trotzdem nochmal
      if (stuck(q, s.np) && s.tr < 2) { s.tr++; s.nt = 3; return true; } // drei Versuche, wenn niemand unterwegs ist
      s.nt = 1; hmNext(s); return true; }
    if (a.k !== 'mv' || s.ph !== 'move' || !int(a.i, 0, s.np - 1) || !hmMoves(s).includes(a.i)) return false;
    const from = q[a.i], to = hmTo(s, me, a.i, s.die); let cp = -1, ci = -1;
    if (to < 40) { const f = absF(s, me, to); s.p.forEach((o, k) => { if (k !== me) o.forEach((v, j) => { if (v >= 0 && v < 40 && absF(s, k, v) === f) { cp = k; ci = j; } }); }); }
    q[a.i] = to; if (cp >= 0) s.p[cp][ci] = -1; s.lm = [me, a.i, from, to, cp, ci]; s.mn++; s.nt = 0;
    if (q.every(v => v >= 40)) { s.done = true; s.win = me; return true; }
    if (s.die === 6) { s.ph = 'roll'; s.tr = 0; } else hmNext(s);
    return true; },
  bot(s, pid) {
    if (!okHm(s) || s.done || s.order[s.cur] !== pid) return null;
    if (s.ph === 'roll') return { k: 'roll', bt: BOT };
    const ms = hmMoves(s), me = s.cur; let best = ms[0], bs = -1e9;
    for (const i of ms) { const v = s.p[me][i], t = hmTo(s, me, i, s.die); let sc = v * .25 + Math.random() * 2;
      if (t < 40) { const f = absF(s, me, t); s.p.forEach((o, k) => { if (k !== me) o.forEach(w => { if (w >= 0 && w < 40 && absF(s, k, w) === f) sc += 45 + w; }); }); sc -= hmRisk(s, me, t) * (6 + t * .35); } else sc += v < 40 ? 34 : 4;
      sc += hmRisk(s, me, v) * (6 + v * .35); if (sc > bs) { bs = sc; best = i; } }
    return { k: 'mv', i: best, bt: BOT }; },
  result(s) { if (!okHm(s) || !s.done || s.win < 0) return null; const open = s.p.reduce((n, q, k) => n + (k === s.win ? 0 : q.filter(v => v < 40).length), 0);
    return { winner: s.order[s.win], pts: 100 * (s.order.length - 1) + 20 * open, lines: ['Alle ' + s.np + ' Figuren im Ziel', open + (open === 1 ? ' Figur' : ' Figuren') + ' der anderen noch unterwegs', s.rn + ' Würfe insgesamt'] }; },
  draw(x) { if (!okHm(x.s)) throw new Error('bad state'); R(() => drawHm(x)); },
  up(x, m) { tapHm(x, m); },
  key(x, e) { if (e.key === ' ' || e.key === 'Enter') { if (canRoll(x)) x.act({ k: 'roll' }); else { const l = myHm(x) && x.s.ph === 'move' && !busyHm(x) ? hmMoves(x.s) : []; if (l.length === 1) x.act({ k: 'mv', i: l[0] }); } } } });
/* Eigene Brettform: Laufring als abgerundetes Quadrat, Häuser in den Innenecken, Zielgassen zur Mitte, dort der Würfelteller */
const HA = 4.75, HR = 1.9, HQ = 2 * (HA - HR) + Math.PI * HR / 2, HB = HA + .7;
const rot = (p, r) => { let [a, b] = p; for (let k = 0; k < r; k++) [a, b] = [-b, a]; return [a, b]; };
const RING = Array.from({ length: 40 }, (_, k) => { const q = k / 10 | 0, t = (k % 10) * HQ / 10, l = HA - HR, b = Math.PI * HR / 2; let p; if (t <= l) p = [-t, HA]; else if (t < l + b) { const w = (t - l) / HR; p = [-l - HR * Math.sin(w), l + HR * Math.cos(w)]; } else p = [-HA, l - (t - l - b)]; return rot(p, q); });
const homeP = (r, j) => rot([0, HA - (j + 1) * .84], r), baseP = (r, j, np) => rot(np === 2 ? [-2.42 + (j ? .58 : -.58), 2.42] : [-2.42 + (j % 2 ? .6 : -.6), 2.42 + (j > 1 ? .6 : -.6)], r);
const mySeat = x => { const i = x.s.order.indexOf(x.me); return i < 0 ? 0 : seatOf(x.s, i); };
function geoHm(x) { const { W, H } = x, land = W > H * 1.15; let bw, y0, pl;
  if (land) { bw = Math.min(W - 2 * 232, H - 66 - 84); y0 = 66; const lx = (W - bw) / 2 - 24 - 196, rx = (W + bw) / 2 + 24; pl = [[lx, y0 + bw - 74], [lx, y0 + 4], [rx, y0 + 4], [rx, y0 + bw - 74]].map(p => ({ x: p[0], y: p[1], w: 196, h: 70 })); }
  else { const ph = 48; bw = Math.min(W - 14, H - 66 - 2 * ph - 24 - 104); const tot = 66 + 2 * ph + 24 + bw + 104, o = Math.max(0, (H - tot) / 2.6); y0 = 66 + ph + 12 + o; const w = (W - 30) / 2; pl = [[10, y0 + bw + 12], [10, y0 - ph - 12], [W / 2 + 5, y0 - ph - 12], [W / 2 + 5, y0 + bw + 12]].map(p => ({ x: p[0], y: p[1], w, h: ph })); }
  const cs = bw / (2 * HB), cx = W / 2, cy = y0 + bw / 2; return { land, bw, y0, x0: (W - bw) / 2, pl, cs, cx, cy, sy: land ? y0 + bw + 36 : y0 + bw + 12 + 48 + 30 }; }
const ptHm = (x, g, pl, i, v) => { const r = (seatOf(x.s, pl) - mySeat(x) + 4) % 4, p = v < 0 ? baseP(r, i, x.s.np) : v < 40 ? RING[(v + 1 + 10 * r) % 40] : homeP(r, v - 40); return [g.cx + p[0] * g.cs, g.cy + p[1] * g.cs]; };
const hopMs = 115, moveDur = l => !l.length ? 0 : l[2] < 0 ? 420 : (l[3] - l[2]) * hopMs, animHm = (x, u) => { const e = x.now - u.mt, d = moveDur(u.lm); return e < d + (u.lm.length && u.lm[4] >= 0 ? 560 : 0); };
const busyHm = x => { const u = x.ui; return x.now - (u.rt || -1e9) < ROLL + 80 || !!(u.lm && animHm(x, u)); };
const myHm = x => okHm(x.s) && !x.s.done && !x.over && x.s.order[x.s.cur] === x.me, canRoll = x => myHm(x) && x.s.ph === 'roll' && !busyHm(x);
function tapHm(x, m) { if (!myHm(x) || busyHm(x)) return; const g = geoHm(x), s = x.s;
  if (s.ph === 'roll') { if (Math.hypot(m.x - g.cx, m.y - g.cy) < Math.max(40, g.cs * 1.3)) x.act({ k: 'roll' }); return; }
  let b = -1, bd = Math.max(38, g.cs * 1.05); for (const i of hmMoves(s)) for (const v of [s.p[s.cur][i], hmTo(s, s.cur, i, s.die)]) { const [px, py] = ptHm(x, g, s.cur, i, v), d = Math.hypot(m.x - px, m.y - (py - g.cs * .3)); if (d < bd) { bd = d; b = i; } }
  if (b >= 0) x.act({ k: 'mv', i: b }); else K.beep(170, 120, .07, 'sine', .04); }
const hole = (g, x, y, r, col, ring = 1) => { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(x, y + r * .1, r * 1.14, 0, TAU); g.fill(); g.fillStyle = brass(g, x - r * 1.12, x + r * 1.12); g.beginPath(); g.arc(x, y, r * 1.1, 0, TAU); g.fill();
  const q = g.createRadialGradient(x + r * .25, y + r * .35, r * .1, x, y, r); q.addColorStop(0, sh(col, 1.3)); q.addColorStop(.6, col); q.addColorStop(1, sh(col, .42)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * (ring ? .93 : 1), 0, TAU); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = r * .12; g.beginPath(); g.arc(x, y, r * .87, Math.PI * .95, Math.PI * 1.75); g.stroke(); };
const boardHm = (x, g) => { const me = mySeat(x), np = x.s.np, used = SEAT[x.s.order.length]; return spr('hmb' + me + np + used.length, g.bw, g.bw, (c, w) => { const cs = g.cs, o = w / 2, r = cs * .345;
  const box = (h, rr) => rrp(c, o - h * cs, o - h * cs, 2 * h * cs, 2 * h * cs, rr * cs);
  /* Lederfläche innen, Messingspur unter den Feldern */
  const l = c.createRadialGradient(o - cs, o - cs * 1.4, cs, o, o, cs * 6); l.addColorStop(0, '#2f4a3a'); l.addColorStop(.6, '#1c3026'); l.addColorStop(1, '#0f1c16'); box(HA - .58, HR - .5); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(); box(HA - .62, HR - .52); c.fillStyle = l; c.fill(); c.strokeStyle = 'rgba(212,175,55,.65)'; c.lineWidth = 1.4; c.stroke(); box(HA - .74, HR - .6); c.strokeStyle = 'rgba(212,175,55,.22)'; c.lineWidth = 1; c.stroke();
  box(HA, HR); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = cs * .2; c.stroke(); c.strokeStyle = brass(c, 0, w); c.lineWidth = cs * .09; c.stroke();
  for (let q = 0; q < 4; q++) { const seat = (me + q) % 4, on = used.includes(seat), col = on ? HC[seat] : '#5b5346', at = p => [o + p[0] * cs, o + p[1] * cs];
    const [bx, by] = at(rot([-2.42, 2.42], q)); c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = cs * .25; c.shadowOffsetY = cs * .1; c.fillStyle = brass(c, bx - cs * 1.4, bx + cs * 1.4); c.beginPath(); c.arc(bx, by, cs * 1.42, 0, TAU); c.fill(); c.restore();
    const f = c.createRadialGradient(bx - cs * .4, by - cs * .5, 0, bx, by, cs * 1.36); f.addColorStop(0, sh(col, .8)); f.addColorStop(1, sh(col, .34)); c.fillStyle = f; c.beginPath(); c.arc(bx, by, cs * 1.34, 0, TAU); c.fill();
    if (on) for (let j = 0; j < np; j++) { const [a, b] = at(baseP(q, j, np)); hole(c, a, b, r * 1.04, sh(col, .6)); }
    const [ax, ay] = at(rot([0, HA], q)), [zx, zy] = at(rot([0, HA - np * .84], q)); c.strokeStyle = 'rgba(212,175,55,.5)'; c.lineWidth = cs * .07; c.beginPath(); c.moveTo(ax, ay); c.lineTo(zx, zy); c.stroke();
    for (let j = 0; j < np; j++) { const [a, b] = at(homeP(q, j)); hole(c, a, b, r, on ? sh(col, .85) : '#3a352c'); } }
  for (let k = 0; k < 40; k++) { const px = o + RING[k][0] * cs, py = o + RING[k][1] * cs, q = k / 10 | 0, seat = (me + q) % 4, st = k % 10 === 1 && used.includes(seat); hole(c, px, py, r * (st ? 1.16 : 1), st ? HC[seat] : k % 2 ? '#d9cba4' : '#c4b288');
    if (st) { c.fillStyle = 'rgba(255,244,205,.85)'; c.save(); c.translate(px, py); c.rotate(q * Math.PI / 2); c.beginPath(); c.moveTo(-r * .55, 0); c.lineTo(r * .25, -r * .45); c.lineTo(r * .25, r * .45); c.closePath(); c.fill(); c.restore(); } }
  /* Würfelteller */
  c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = cs * .3; c.fillStyle = brass(c, o - cs, o + cs); c.beginPath(); c.arc(o, o, cs * .97, 0, TAU); c.fill(); c.restore(); const t = c.createRadialGradient(o, o + cs * .3, 0, o, o, cs * .9); t.addColorStop(0, '#7a2231'); t.addColorStop(1, '#2e0a12'); c.fillStyle = t; c.beginPath(); c.arc(o, o, cs * .87, 0, TAU); c.fill(); }); };
/* Gedrechselte Figur mit Messingringen */
const pawnSpr = (seat, w) => spr('hmp' + seat, w, w * 1.7, (g, W, H) => { const cx = W / 2, by = H - W * .27, col = HC[seat];
  const hg = a => { const q = g.createLinearGradient(cx - a, 0, cx + a, 0); q.addColorStop(0, sh(col, .5)); q.addColorStop(.28, sh(col, 1.55)); q.addColorStop(.55, col); q.addColorStop(1, sh(col, .28)); return q; }, el = (y, a, b, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(cx, y, a, b, 0, 0, TAU); g.fill(); };
  const F = W * .43; el(by + W * .09, F, F * .42, sh(col, .25)); g.fillStyle = hg(F); g.fillRect(cx - F, by, F * 2, W * .09); el(by + W * .09, F, F * .42, hg(F)); el(by + W * .02, F, F * .42, brass(g, cx - F, cx + F)); el(by - W * .02, F * .95, F * .4, hg(F));
  g.fillStyle = hg(F * .8); g.beginPath(); g.moveTo(cx - F * .78, by - W * .03); g.bezierCurveTo(cx - F * .5, by - W * .26, cx - W * .1, by - W * .4, cx - W * .13, by - W * .8); g.lineTo(cx + W * .13, by - W * .8); g.bezierCurveTo(cx + W * .1, by - W * .4, cx + F * .5, by - W * .26, cx + F * .78, by - W * .03); g.ellipse(cx, by - W * .03, F * .78, F * .32, 0, 0, Math.PI); g.closePath(); g.fill();
  el(by - W * .76, W * .245, W * .1, '#5e4510'); el(by - W * .79, W * .245, W * .1, brass(g, cx - W * .245, cx + W * .245));
  const hy = by - W * 1.02, hr = W * .255, q = g.createRadialGradient(cx - hr * .4, hy - hr * .45, hr * .05, cx, hy, hr * 1.05); q.addColorStop(0, '#fff'); q.addColorStop(.16, sh(col, 1.7)); q.addColorStop(.55, col); q.addColorStop(1, sh(col, .3)); g.fillStyle = q; g.beginPath(); g.arc(cx, hy, hr, 0, TAU); g.fill(); });
const pawnAt = (x, y, w, seat, lift = 0, sc = 1, a = 1) => { w = Math.round(w); shadowAt(x + w * .12 + lift * .2, y + w * .1, w * .5, .9 - Math.min(.5, lift / w * .4)); const c = pawnSpr(seat, w), h = w * 1.7; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y - lift); ctx.scale(sc, sc); blit(c, -w / 2, -h + w * .36, w, h); ctx.restore(); };
function drawHm(x) {
  const { s, now, W } = x, g = geoHm(x), cs = g.cs, u = track(x), me = mySeat(x), mine = myHm(x), rt = cl((now - u.rt) / ROLL), rolling = rt < 1, busy = busyHm(x), k = RM() ? .7 : .5 + .5 * Math.sin(now / 240), show = busy ? (rolling ? s.by : u.lm.length ? u.lm[0] : s.cur) : s.cur;
  L3.stage({ mat: 'walnut', x: g.x0, y: g.y0, w: g.bw, h: g.bw, r: cs * 1.5 }); blit(boardHm(x, g), g.x0, g.y0, g.bw, g.bw);
  s.order.forEach((id, i) => { const seat = seatOf(s, i), r = (seat - me + 4) % 4, n = s.p[i].filter(v => v >= 40).length; plate(x, g.pl[r], { name: x.nm(id), on: !s.done && show === i, me: id === x.me, score: n, sub: 'IM ZIEL', icon: (cx, cy, q) => pawnAt(cx, cy + q * .75, q * 1.7, seat) }); });
  const ms = mine && s.ph === 'move' && !busy ? hmMoves(s) : [];
  for (const i of ms) { const t = hmTo(s, s.cur, i, s.die), [a, b] = ptHm(x, g, s.cur, i, t); halo(a, b, cs * .85, .5 + .4 * k); ringAt(a, b, cs * .41, k); }
  /* Figuren: nach Höhe sortiert, laufende und geschlagene mit eigener Bahn */
  const L = [], e = now - u.mt, l = u.lm, dur = moveDur(l), pw = cs * .84;
  s.p.forEach((q, pl) => q.forEach((v, i) => { let [a, b] = ptHm(x, g, pl, i, v), z = 0, sc = 1;
    if (l.length && pl === l[0] && i === l[1] && e < dur) { const f = l[2] < 0 ? cl(e / dur) : e / hopMs, h = Math.floor(f), w = f - h, p = ptHm(x, g, pl, i, l[2] < 0 ? -1 : l[2] + h), n = ptHm(x, g, pl, i, l[2] < 0 ? 0 : Math.min(l[3], l[2] + h + 1)); a = lerp(p[0], n[0], w); b = lerp(p[1], n[1], w); z = Math.sin(w * Math.PI) * cs * (l[2] < 0 ? 1.5 : .5); if (h > u.hop) { u.hop = h; K.beep(330 + h * 28, 250, .035, 'sine', .035); } }
    else if (l.length && pl === l[4] && i === l[5] && e < dur + 560) { const o = ptHm(x, g, l[0], l[1], l[3]), w = cl((e - dur) / 560), f = w * w * (3 - 2 * w); a = lerp(o[0], a, f); b = lerp(o[1], b, f); z = Math.sin(w * Math.PI) * cs * 2.4; sc = 1 + Math.sin(w * Math.PI) * .25; if (w > 0 && u.fl < 1) { u.fl = 1; K.beep(420, 120, .28, 'sawtooth', .035); puff(o[0], o[1], 12); } }
    L.push([b, a, z, sc, pl, i]); }));
  if (l.length && e >= dur && u.fl < 2 && u.mt > 0) { if (l[4] < 0 || u.fl === 1) u.fl = 2; const [a, b] = ptHm(x, g, l[0], l[1], l[3]); if (u.fl === 2 || l[4] < 0) { puff(a, b); K.beep(l[3] >= 40 ? 660 : 220, l[3] >= 40 ? 990 : 150, .09, 'sine', .05); } }
  L.sort((p, q) => p[0] - q[0]); for (const [b, a, z, sc, pl, i] of L) { const can = pl === s.cur && ms.includes(i); if (can) { halo(a, b, cs * .95, .7 + .3 * k); ringAt(a, b + pw * .02, pw * .5, k, .5); } pawnAt(a, b, pw, seatOf(s, pl), z + (can ? cs * .16 * k : 0), sc); }
  /* Würfel rollt vom Haus des Werfers auf den Teller */
  const ds = Math.min(46, cs * .98), bp = rot([-2.42, 2.42], (seatOf(s, s.by) - me + 4) % 4), q = EO(rt); if (rolling) rollSnd(u, rt); if (canRoll(x)) halo(g.cx, g.cy, cs * 1.7, .4 + .4 * k);
  K.fx.die3d(ctx, lerp(g.cx + bp[0] * cs, g.cx, q), lerp(g.cy + bp[1] * cs, g.cy, q) - cs * .06, ds, { value: s.die || 6, rollT: rt, seed: s.rn + 1 });
  if (s.done) { if (!u.end && !busy) { u.end = 1; K.fx.burst(g.cx, g.cy, { n: 34, speed: 260, life: 1100, size: .9, dir: -Math.PI / 2, spread: 2.8, gravity: 260 }); } return; }
  const roll = canRoll(x), by = s.order[s.by] === x.me ? 'Du' : nmOf(x, s.by), fresh = now - u.rt < ROLL + 1500 && u.rt > 0; let t, hi = mine;
  if (rolling) { t = by === 'Du' ? 'Der Würfel rollt …' : by + ' würfelt …'; hi = false; }
  else if (s.nt === 1 && fresh) { t = by === 'Du' ? 'Eine ' + s.die + ' – kein Zug möglich' : by + ' kann nicht ziehen'; hi = false; }
  else if (roll) t = s.nt === 3 ? 'Keine Sechs – Versuch ' + (s.tr + 1) + ' von 3' : s.nt === 2 ? 'Sechs ohne Zug – nochmal' : s.die === 6 && s.by === s.cur ? 'Sechs! Du darfst nochmal' : 'Du bist dran';
  else if (mine) t = s.ph === 'move' ? 'Eine ' + s.die + ' – wähle eine Figur' : 'Du bist dran'; else t = nmOf(x, s.cur) + ' ist dran';
  if (g.land) { if (roll) K.button('Würfeln', W / 2, g.sy + 6, 210, 48, () => x.act({ k: 'roll' }), { primary: true }); else status(x, { sy: g.sy + 6 }, t, hi); if (roll) T(t, g.pl[0].x + 98, g.pl[0].y - 16, 13, '#cfc4ab', 'center', '600'); }
  else { status(x, g, t, hi); if (roll) K.button('Würfeln', W / 2, g.sy + 40, 230, 52, () => x.act({ k: 'roll' }), { primary: true }); }
}

/* ---------------- Backgammon ---------------- */
/* b[0..23]: positiv = Spieler 0 (läuft abwärts, trägt unter 0 ab), negativ = Spieler 1 (läuft aufwärts). Quelle 24 = Bar, Ziel -1 = abgetragen. */
const okBg = s => { if (!isObj(s) || !okIds(s.order, 2, 2) || !Array.isArray(s.b) || s.b.length !== 24 || !s.b.every(v => int(v, -15, 15))) return false; const two = a => Array.isArray(a) && a.length === 2 && a.every(v => int(v, 0, 15)); if (!two(s.bar) || !two(s.off)) return false;
  let p = s.bar[0] + s.off[0], q = s.bar[1] + s.off[1]; s.b.forEach(v => { if (v > 0) p += v; else q -= v; }); if (p !== 15 || q !== 15) return false;
  return (s.cur === 0 || s.cur === 1) && (s.by === 0 || s.by === 1) && (s.ph === 'roll' || s.ph === 'move') && Array.isArray(s.d) && s.d.length === 2 && s.d.every(v => int(v, 1, 6)) && Array.isArray(s.left) && s.left.length <= 4 && s.left.every(v => int(v, 1, 6)) &&
    int(s.rn, 0, 1e7) && int(s.mn, 0, 1e7) && int(s.nt, 0, 3) && typeof s.done === 'boolean' && Array.isArray(s.lm) && (!s.lm.length || (s.lm.length === 4 && int(s.lm[0], 0, 1) && int(s.lm[1], 0, 24) && int(s.lm[2], -1, 23) && int(s.lm[3], 0, 1))); };
const own = (z, p, i) => p ? -z.b[i] : z.b[i], dist = (p, i) => p ? 24 - i : i + 1, idx = (p, d) => p ? 24 - d : d - 1;
/* Ziel eines Schritts: 0–23, -1 = abtragen, -2 = geht nicht */
function bgTo(z, p, f, d) {
  if (f === 24) { if (!z.bar[p]) return -2; const t = idx(p, 25 - d); return own(z, p, t) >= -1 ? t : -2; }
  if (z.bar[p] || own(z, p, f) < 1) return -2; const k = dist(p, f) - d; if (k > 0) { const t = idx(p, k); return own(z, p, t) >= -1 ? t : -2; }
  let far = 0; for (let i = 0; i < 24; i++) if (own(z, p, i) > 0) far = Math.max(far, dist(p, i)); if (far > 6) return -2; return k === 0 || dist(p, f) === far ? -1 : -2; }
function bgStep(z, p, f, t) { const g = p ? -1 : 1; let hit = 0; if (f === 24) z.bar[p]--; else z.b[f] -= g; if (t < 0) z.off[p]++; else { if (own(z, p, t) === -1) { z.b[t] = 0; z.bar[1 - p]++; hit = 1; } z.b[t] += g; } return hit; }
const cp = z => ({ b: z.b.slice(), bar: z.bar.slice(), off: z.off.slice() }), srcs = (z, p) => { if (z.bar[p]) return [24]; const o = []; for (let i = 0; i < 24; i++) if (own(z, p, i) > 0) o.push(i); return o; };
const less = (l, d) => { const o = l.slice(); o.splice(o.indexOf(d), 1); return o; }, uniq = l => l.filter((v, i) => l.indexOf(v) === i);
/* Wie viele Würfel lassen sich höchstens noch nutzen? */
function depth(z, p, left, memo) { if (!left.length) return 0; if (z.off[p] === 15) return left.length; const key = z.b.join() + '|' + z.bar + '|' + left; if (memo.has(key)) return memo.get(key); let best = 0;
  for (const d of uniq(left)) { for (const f of srcs(z, p)) { const t = bgTo(z, p, f, d); if (t < -1) continue; const n = cp(z); bgStep(n, p, f, t); best = Math.max(best, 1 + depth(n, p, less(left, d), memo)); if (best === left.length) break; } if (best === left.length) break; }
  memo.set(key, best); return best; }
/* Erlaubte Einzelschritte: nur solche, nach denen so viele Würfel wie möglich genutzt werden; geht nur einer, dann der höhere */
function bgMoves(s) { const p = s.cur, left = s.left, out = [], memo = new Map(); let best = 0;
  for (const d of uniq(left)) for (const f of srcs(s, p)) { const t = bgTo(s, p, f, d); if (t < -1) continue; const n = cp(s); bgStep(n, p, f, t); const c = 1 + depth(n, p, less(left, d), memo); best = Math.max(best, c); // fertig = zählt als voll genutzt
    out.push({ f, d, t, c }); }
  let l = out.filter(m => m.c >= best); if (best === 1 && left.length === 2 && left[0] !== left[1]) { const hi = Math.max(...left), h = l.filter(m => m.d === hi); if (h.length) l = h; } return l; }
const bgNext = s => { s.cur = 1 - s.cur; s.ph = 'roll'; s.left = []; };
const pips = (z, p) => { let n = z.bar[p] * 25; for (let i = 0; i < 24; i++) { const c = own(z, p, i); if (c > 0) n += c * dist(p, i); } return n; };
function bgEval(z, p) { const q = 1 - p; let sc = pips(z, q) - pips(z, p) + z.off[p] * 6, run = 0, race = true, myFar = z.bar[p] ? 25 : 0, opFar = z.bar[q] ? 25 : 0, oh = 0;
  for (let k = 1; k <= 24; k++) { if (own(z, p, idx(p, k)) > 0) myFar = Math.max(myFar, k); if (own(z, q, idx(q, k)) > 0) opFar = Math.max(opFar, k); if (k < 7 && own(z, q, idx(q, k)) > 1) oh++; } race = myFar + opFar < 25;
  let made = 0; for (let k = 1; k <= 24; k++) { const c = own(z, p, idx(p, k)); if (c > 1) { run++; if (k < 7) { made++; sc += [0, 1, 2, 4, 6, 7, 5][k]; } else if (k < 9) sc += 4; else if (k > 18) sc += 3; if (run > 2) sc += run * 1.5; if (c > 4) sc -= (c - 4) * 1.6; } else { run = 0;
      if (c === 1 && !race) { let h = 0; for (let a = 1; a < k; a++) { const n = own(z, q, idx(p, k - a)); if (n > 0) h += a < 7 ? 12 + a : a < 12 ? 4 : 1; } if (z.bar[q] && k > 18) h += 11; sc -= Math.min(1, h / 36) * ((25 - k) * .9 + 5 + oh * 3); } } }
  return sc + z.bar[q] * (6 + made * 4) - z.bar[p] * (5 + oh * 4); }
function bgBest(s) { const p = s.cur, seen = new Map(); let n = 0; const go = (z, left) => { if (!left.length || z.off[p] === 15) return bgEval(z, p) + (z.off[p] === 15 ? 1e4 : 0); const key = z.b.join() + '|' + z.bar + '|' + left; if (seen.has(key)) return seen.get(key); let b = -1e9; if (n++ < 2500) for (const d of uniq(left)) for (const f of srcs(z, p)) { const t = bgTo(z, p, f, d); if (t < -1) continue; const c = cp(z); bgStep(c, p, f, t); b = Math.max(b, go(c, less(left, d))); } if (b === -1e9) b = bgEval(z, p); seen.set(key, b); return b; };
  let best = null, bs = -1e12; for (const m of bgMoves(s)) { const c = cp(s); bgStep(c, p, m.f, m.t); const v = go(c, less(s.left, m.d)); if (v > bs) { bs = v; best = m; } } return best; }
MP.add({ id: 'backgammon', title: 'Backgammon', desc: 'Fünfzehn Steine nach Hause bringen. Die Würfel haben eine eigene Meinung.', min: 2, max: 2,
  init: pl => { const b = Array(24).fill(0); b[23] = 2; b[12] = 5; b[7] = 3; b[5] = 5; b[0] = -2; b[11] = -5; b[16] = -3; b[18] = -5; let a = rnd6(), c = rnd6(); while (a === c) c = rnd6(); const cur = a > c ? 0 : 1; // Eröffnungswurf: höhere Zahl beginnt
    return { b, bar: [0, 0], off: [0, 0], order: pl.map(p => p.id), cur, by: cur, ph: 'move', d: [a, c], left: [a, c], rn: 0, mn: 0, nt: 3, lm: [], done: false }; },
  turn: s => !okBg(s) || s.done ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okBg(s) || typeof pid !== 'string' || !isObj(a) || s.done || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    if (a.k === 'roll') { if (s.ph !== 'roll') return false; const c = rnd6(), d = rnd6(); s.d = [c, d]; s.left = c === d ? [c, c, c, c] : [c, d]; s.rn++; s.by = s.cur; s.nt = 0; s.ph = 'move'; if (!bgMoves(s).length) { s.nt = 1; bgNext(s); } return true; }
    if (a.k !== 'mv' || s.ph !== 'move' || !int(a.f, 0, 24) || !int(a.d, 1, 6)) return false; const m = bgMoves(s).find(q => q.f === a.f && q.d === a.d); if (!m) return false;
    const p = s.cur, hit = bgStep(s, p, m.f, m.t); s.left = less(s.left, m.d); s.lm = [p, m.f, m.t, hit]; s.mn++; s.nt = 0;
    if (s.off[p] === 15) { s.done = true; s.left = []; return true; }
    if (!s.left.length) bgNext(s); else if (!bgMoves(s).length) { s.nt = 2; bgNext(s); }
    return true; },
  bot(s, pid) { if (!okBg(s) || s.done || s.order[s.cur] !== pid) return null; if (s.ph === 'roll') return { k: 'roll', bt: BOT }; const m = bgBest(s); return m ? { k: 'mv', f: m.f, d: m.d, bt: BOT } : null; },
  result(s) { if (!okBg(s) || !s.done) return null; const w = s.off[0] === 15 ? 0 : 1, l = 1 - w; let k = 1; if (!s.off[l]) { k = 2; if (s.bar[l]) k = 3; for (let i = 0; i < 24; i++) if (own(s, l, i) > 0 && dist(w, i) < 7) k = 3; }
    return { winner: s.order[w], pts: 200 * k, lines: [['', 'Einfacher Sieg', 'Gammon – doppelte Punkte', 'Backgammon – dreifache Punkte'][k], 'Gegner: ' + s.off[l] + ' von 15 abgetragen'] }; },
  draw(x) { if (!okBg(x.s)) throw new Error('bad state'); R(() => drawBg(x)); },
  up(x, m) { tapBg(x, m); },
  key(x, e) { if ((e.key === ' ' || e.key === 'Enter') && rollBg(x)) x.act({ k: 'roll' }); else if (e.key === 'Escape') x.ui.sel = -1; } });
const BARW = .95, TRAY = 1.15, LEN = 12 + BARW + TRAY, BC = [{ c: '#ead9b0', d: '#8d7647', r: '#b58a2a' }, { c: '#7c2030', d: '#2c0810', r: '#e0bd5a' }];
/* Hochformat: Brett um 90° gedreht, damit die Zungen breit genug für den Daumen sind. u läuft längs, k quer ab dem Rand */
function geoBg(x) { const { W, H } = x, land = W > H * 1.15, f = 14; let cs, L, Q, x0, y0, pl, sy;
  if (land) { cs = Math.min((W - 2 * f - 24 - 2 * 208) / LEN, 46); cs = Math.max(cs, 34); Q = Math.min(H - 66 - 86 - 2 * f, cs * 11.6); L = cs * LEN; x0 = (W - L) / 2; y0 = 66 + f + Math.max(0, (H - 66 - 86 - 2 * f - Q) / 2); const w = Math.min(196, x0 - f - 16); pl = [{ x: x0 - f - 8 - w, y: y0 + Q - 76, w, h: 72 }, { x: x0 - f - 8 - w, y: y0 + 4, w, h: 72 }]; sy = y0 + Q + f + 34; }
  else { const top = 66 + 60 + 12, bot = 92; cs = Math.min(46, (H - top - bot - 2 * f) / LEN); L = cs * LEN; Q = Math.min(W - 12 - 2 * f, 420); x0 = (W - Q) / 2; y0 = top + f + Math.max(0, (H - top - bot - 2 * f - L) / 2); pl = [{ x: 10, y: y0 - f - 68, w: (W - 30) / 2, h: 56 }, { x: W / 2 + 5, y: y0 - f - 68, w: (W - 30) / 2, h: 56 }]; sy = y0 + L + f + 36; }
  const d = Math.min(cs * .9, Q / 9), st = Math.min(d, (Q / 2 - d * .62) / 5); return { land, cs, L, Q, x0, y0, f, pl, sy, d, st, bx: x0 - f, by: y0 - f, bw: (land ? L : Q) + 2 * f, bh: (land ? Q : L) + 2 * f }; }
const xy = (g, u, v) => g.land ? [g.x0 + u * g.cs, g.y0 + v] : [g.x0 + v, g.y0 + u * g.cs]; // u in Spalten, v in Pixeln quer
const vp = x => x.s.order[1] === x.me ? 1 : 0, uOf = k => (k < 13 ? 12 - k + (k < 7 ? BARW : 0) : k - 13 + (k > 18 ? BARW : 0)) + .5;
const ptBg = (x, g, i, n, c) => { const k = dist(vp(x), i), st = c > 5 ? g.st * 4 / (c - 1) : g.st, o = g.d * .54 + n * st; return xy(g, uOf(k), k < 13 ? g.Q - o : o); };
const barBg = (x, g, p, n) => xy(g, 6 + BARW / 2, g.Q / 2 + (p === vp(x) ? 1 : -1) * (g.d * .8 + n * g.d * .55)), offBg = (x, g, p, n) => { const o = g.d * .35 + n * (g.Q * .46 - g.d * .4) / 15; return xy(g, 12 + BARW + TRAY / 2, p === vp(x) ? g.Q - o : o); };
const boardBg = g => spr('bgb' + (g.land ? 1 : 0), g.bw, g.bh, c => { const f = g.f, P = (u, v) => g.land ? [f + u * g.cs, f + v] : [f + v, f + u * g.cs], rect = (u0, u1, v0, v1, r) => { const [a, b] = P(u0, v0), [m, n] = P(u1, v1); rrp(c, a, b, m - a, n - b, r); }, tri = (k, inset) => { const u = uOf(k), lo = k < 13, e = lo ? g.Q : 0, tip = lo ? g.Q - g.Q * .405 + inset * 2 : g.Q * .405 - inset * 2; c.beginPath(); c.moveTo(...P(u - .46 + inset / g.cs, e)); c.lineTo(...P(u, tip)); c.lineTo(...P(u + .46 - inset / g.cs, e)); c.closePath(); };
  for (const [a, b] of [[0, 6], [6 + BARW, 12 + BARW]]) { rect(a, b, 0, g.Q, 6); const l = c.createLinearGradient(0, 0, g.bw, g.bh); l.addColorStop(0, '#25483a'); l.addColorStop(.5, '#17322a'); l.addColorStop(1, '#0d1f1a'); c.fillStyle = l; c.fill(); c.save(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 9; rect(a, b, -2, g.Q - 1, 6); c.stroke(); c.restore(); rect(a, b, 0, g.Q, 6); c.strokeStyle = 'rgba(212,175,55,.75)'; c.lineWidth = 1.4; c.stroke(); }
  for (let k = 1; k < 25; k++) { tri(k, 0); const [a, b] = P(uOf(k), 0), [m, n] = P(uOf(k), g.Q), q = c.createLinearGradient(a, b, m, n), z = k % 2 ? ['#a8323f', '#5e1420'] : ['#e2cf9f', '#a88c55'], y = k < 13 ? z.slice().reverse() : z; q.addColorStop(0, y[0]); q.addColorStop(.42, y[1]); q.addColorStop(.58, y[0]); q.addColorStop(1, y[1]); c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 5; c.shadowOffsetY = 2; c.fillStyle = q; c.fill(); c.restore(); c.strokeStyle = 'rgba(212,175,55,.8)'; c.lineWidth = 1.1; c.stroke(); tri(k, 3.4); c.strokeStyle = 'rgba(255,240,200,.16)'; c.lineWidth = 1; c.stroke(); }
  for (const [a, b] of [[.06, .49], [.51, .94]]) { rect(12 + BARW + .16, 12 + BARW + TRAY - .06, g.Q * (a - .05), g.Q * (b + .05) - (a < .3 ? g.Q * .05 : 0), 6); c.fillStyle = 'rgba(0,0,0,.5)'; c.fill(); c.strokeStyle = 'rgba(212,175,55,.5)'; c.lineWidth = 1.2; c.stroke(); }
  for (const v of [.16, .84]) { rect(6 + BARW * .26, 6 + BARW * .74, g.Q * v - g.cs * .45, g.Q * v + g.cs * .45, 3); c.fillStyle = brass(c, ...(([a]) => [a - 10, a + 14])(P(6 + BARW / 2, g.Q * v))); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; c.stroke(); } });
const chkSpr = (p, d) => spr('bgc' + p, d + 6, d * 1.16 + 6, (g, w) => { const S = BC[p], r = d / 2, cx = w / 2, cy = r + 3, th = d * .13; g.fillStyle = S.d; g.beginPath(); g.arc(cx, cy + th, r, 0, TAU); g.fill(); g.fillRect(cx - r, cy, d, th); g.fillStyle = brass(g, cx - r, cx + r); g.globalAlpha = .55; g.fillRect(cx - r, cy + th * .35, d, th * .3); g.globalAlpha = 1;
  const q = g.createRadialGradient(cx - r * .35, cy - r * .4, r * .05, cx, cy, r); q.addColorStop(0, sh(S.c, 1.45)); q.addColorStop(.5, S.c); q.addColorStop(1, sh(S.c, .62)); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
  g.strokeStyle = brass(g, cx - r, cx + r); g.lineWidth = Math.max(1.6, d * .06); g.beginPath(); g.arc(cx, cy, r * .74, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 1; for (const k of [.92, .62, .5]) { g.beginPath(); g.arc(cx, cy, r * k, 0, TAU); g.stroke(); }
  const j = g.createRadialGradient(cx - r * .1, cy - r * .12, 0, cx, cy, r * .24); j.addColorStop(0, '#fff6d8'); j.addColorStop(.5, S.r); j.addColorStop(1, '#4a360f'); g.fillStyle = j; g.beginPath(); g.arc(cx, cy, r * .22, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, r * .95, Math.PI * 1.05, Math.PI * 1.6); g.stroke(); });
const chkAt = (x, y, d, p, lift = 0, sc = 1, a = 1) => { d = Math.round(d); shadowAt(x + 2 + lift * .3, y + d * .16 + lift * .1, d * .5 * sc, .9 - Math.min(.5, lift / d * .3)); ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y - lift); ctx.scale(sc, sc); blit(chkSpr(p, d), -d / 2 - 3, -d / 2 - 3, d + 6, d * 1.16 + 6); ctx.restore(); };
const FLY = 400, busyBg = x => { const u = x.ui; return x.now - (u.rt || -1e9) < ROLL + 60 || x.now - (u.mt || -1e9) < FLY; }, myBg = x => okBg(x.s) && !x.s.done && !x.over && x.s.order[x.s.cur] === x.me, rollBg = x => myBg(x) && x.s.ph === 'roll' && !busyBg(x);
const mvBg = x => { const u = x.ui, k = x.s.rn + '|' + x.s.mn + '|' + x.s.cur + x.s.ph; if (u.mk !== k) { u.mk = k; u.ml = x.s.ph === 'move' ? bgMoves(x.s) : []; } return u.ml; };
function hitBg(x, m) { const g = geoBg(x), a = g.land ? (m.x - g.x0) / g.cs : (m.y - g.y0) / g.cs, v = g.land ? m.y - g.y0 : m.x - g.x0; if (v < -g.f || v > g.Q + g.f || a < -.3 || a > LEN + .3) return -9; if (a >= 12 + BARW) return -1; if (a >= 6 && a < 6 + BARW) return 24; const c = Math.max(0, Math.min(11, Math.floor(a < 6 ? a : a - BARW))); return idx(vp(x), v > g.Q / 2 ? 12 - c : 13 + c); }
function tapBg(x, m) { if (!myBg(x)) return; const u = x.ui, s = x.s; if (s.ph === 'roll') { const g = geoBg(x); if (rollBg(x) && m.x > g.bx && m.x < g.bx + g.bw && m.y > g.by && m.y < g.by + g.bh) x.act({ k: 'roll' }); return; }
  if (busyBg(x)) return; const l = mvBg(x), h = hitBg(x, m), sel = s.bar[s.cur] ? 24 : u.sel; if (h === -9) { u.sel = -1; return; }
  const t = l.filter(q => q.f === sel && q.t === h).sort((p, q) => p.d - q.d)[0]; if (sel >= 0 && t) { x.act({ k: 'mv', f: t.f, d: t.d }); return; }
  if (h >= 0 && l.some(q => q.f === h)) { u.sel = u.sel === h ? -1 : h; K.beep(520, 620, .04, 'sine', .035); } else { u.sel = -1; K.beep(170, 120, .07, 'sine', .035); } }
function drawBg(x) {
  const { s, now, W } = x, g = geoBg(x), u = track(x), V = vp(x), mine = myBg(x), rt = cl((now - u.rt) / ROLL), rolling = rt < 1, busy = busyBg(x), k = RM() ? .7 : .5 + .5 * Math.sin(now / 240), l = u.lm, e = cl((now - u.mt) / FLY), show = rolling ? s.by : busy && l.length ? l[0] : s.cur;
  L3.stage({ mat: 'walnut', x: g.bx, y: g.by, w: g.bw, h: g.bh, r: 16 }); blit(boardBg(g), g.bx, g.by, g.bw, g.bh);
  [V, 1 - V].forEach((p, i) => plate(x, g.pl[i], { name: nmOf(x, p), on: !s.done && show === p, me: p === V && s.order[p] === x.me, score: s.off[p], sub: pips(s, p) + ' AUGEN', icon: (a, b, r) => chkAt(a, b, r * 1.8, p) }));
  const ml = mine && s.ph === 'move' && !busy ? mvBg(x) : [], sel = ml.length ? (s.bar[s.cur] ? 24 : u.sel) : -1, src = new Set(ml.map(m => m.f));
  const fly = e < 1 && l.length;
  for (let i = 0; i < 24; i++) { let c = Math.abs(s.b[i]); const p = s.b[i] > 0 ? 0 : 1, all = c; if (fly && l[2] === i && p === l[0]) c--; for (let n = 0; n < c; n++) { const [a, b] = ptBg(x, g, i, n, all), top = n === all - 1; const can = top && src.has(i) && sel < 0, on = top && sel === i; if (can) halo(a, b, g.d * .85, .55 + .4 * k); chkAt(a, b, g.d, p, on ? g.d * .22 : 0, on ? 1.08 : 1); if (can) ringAt(a, b, g.d * .47, k); else if (on) ringAt(a, b - g.d * .22, g.d * .53, k); if (top && all > 5) L3.text(all, a, b, g.d * .46, p ? '#f6e3a1' : '#3a2a0c', { gold: !!p, sans: true, weight: 700 }); } }
  for (const p of [0, 1]) { const nb = s.bar[p] - (fly && l[3] && p !== l[0] ? 1 : 0); for (let n = 0; n < nb; n++) { const [a, b] = barBg(x, g, p, n); if (p === s.cur && sel === 24 && n === nb - 1) halo(a, b, g.d * .9, .5 + .4 * k); chkAt(a, b, g.d * .94, p); }
    const no = s.off[p] - (fly && l[2] < 0 && p === l[0] ? 1 : 0); for (let n = 0; n < no; n++) { const [a, b] = offBg(x, g, p, n); ctx.fillStyle = BC[p].d; const w = g.d * .86, h = Math.max(3, g.Q * .46 / 15 - 1.5); if (g.land) { rrp(ctx, a - w / 2, b - h / 2, w, h, 2); ctx.fill(); ctx.fillStyle = BC[p].c; rrp(ctx, a - w / 2, b - h / 2, w, h * .62, 2); } else { rrp(ctx, a - h / 2, b - w / 2, h, w, 2); ctx.fill(); ctx.fillStyle = BC[p].c; rrp(ctx, a - h / 2, b - w / 2, h * .62, w, 2); } ctx.fill(); } }
  if (sel >= 0) for (const m of ml) if (m.f === sel) { const c = m.t < 0 ? 0 : Math.max(0, own(s, s.cur, m.t)), [a, b] = m.t < 0 ? offBg(x, g, s.cur, 7) : ptBg(x, g, m.t, c, c + 1); halo(a, b, g.d * 1.05, .6 + .4 * k); ctx.fillStyle = 'rgba(16,12,6,.6)'; ctx.beginPath(); ctx.arc(a, b, g.d * .4, 0, TAU); ctx.fill(); ringAt(a, b, g.d * .42, k); T(String(m.d), a, b + 5, 15, '#f6e3a1', 'center', '700'); }
  /* Würfel längs der Mitte, benutzte verblassen */
  const dbl = s.d[0] === s.d[1], n = dbl ? 4 : 2, size = Math.min(32, g.cs * (dbl ? .56 : .7)), uc = s.by === V ? 9 + BARW : 3, act = s.ph === 'move', q = EO(rt); if (rolling) rollSnd(u, rt);
  let left = s.left.slice(); for (let i = 0; i < n; i++) { const v = dbl ? s.d[0] : s.d[i], j = left.indexOf(v), used = act ? j < 0 : !fresh(x, u); if (j >= 0) left.splice(j, 1); const off = (i - (n - 1) / 2) * size * 1.95 / g.cs, [a, b] = xy(g, lerp(uc < 6 ? .4 : 12.4, uc + off, q), g.Q / 2 + (1 - q) * (i % 2 ? 40 : -40)); ctx.save(); if (used && !rolling) ctx.globalAlpha = .34; K.fx.die3d(ctx, a, b, size, { value: v, rollT: cl(rt * (1 + i * .06)), seed: s.rn * 3 + i + 1, color: s.by ? '#7c2030' : '#efe6d2', pip: s.by ? '#f6e3a1' : '#15130f' }); ctx.restore(); }
  if (fly) { const p = l[0], a = l[1] === 24 ? barBg(x, g, p, s.bar[p]) : ptBg(x, g, l[1], Math.abs(own(s, p, l[1])) , Math.abs(own(s, p, l[1])) + 1), c = l[2] < 0 ? offBg(x, g, p, s.off[p] - 1) : ptBg(x, g, l[2], own(s, p, l[2]) - 1, own(s, p, l[2])), f = e * e * (3 - 2 * e); if (l[3]) { const h = barBg(x, g, 1 - p, s.bar[1 - p] - 1), w = cl((e - .35) / .65), z = ptBg(x, g, l[2], 0, 1); chkAt(lerp(z[0], h[0], w), lerp(z[1], h[1], w), g.d, 1 - p, Math.sin(w * Math.PI) * g.d * .9); } chkAt(lerp(a[0], c[0], f), lerp(a[1], c[1], f), g.d, p, Math.sin(e * Math.PI) * g.d * .9, 1 + Math.sin(e * Math.PI) * .14); u.fl = 0; }
  else if (l.length && u.mt > 0 && u.fl === 0) { u.fl = 1; const c = l[2] < 0 ? offBg(x, g, l[0], s.off[l[0]] - 1) : ptBg(x, g, l[2], Math.max(0, own(s, l[0], l[2]) - 1), Math.max(1, own(s, l[0], l[2]))); puff(c[0], c[1], l[3] ? 14 : 6); K.beep(l[3] ? 140 : 260, l[3] ? 70 : 160, l[3] ? .14 : .06, 'triangle', .07); }
  if (s.done) { if (!u.end) { u.end = 1; K.fx.burst(W / 2, g.by + g.bh / 2, { n: 34, speed: 260, life: 1100, size: .9, dir: -Math.PI / 2, spread: 2.8, gravity: 260 }); } return; }
  const by = s.order[s.by] === x.me ? 'Du' : nmOf(x, s.by); let t, hi = mine;
  if (rolling) { t = by === 'Du' ? 'Die Würfel rollen …' : by + ' würfelt …'; hi = false; } else if ((s.nt === 1 || s.nt === 2) && fresh(x, u)) { t = s.nt === 1 ? (by === 'Du' ? 'Kein Zug möglich – du setzt aus' : by + ' kann nicht ziehen') : 'Rest des Wurfs verfällt'; hi = false; }
  else if (mine) t = s.ph === 'roll' ? 'Du bist dran' : s.nt === 3 ? 'Du beginnst mit ' + s.d.join(' und ') : s.bar[s.cur] ? 'Erst der Stein von der Bar' : sel >= 0 ? 'Wohin?' : 'Wähle einen Stein'; else t = s.nt === 3 ? nmOf(x, s.cur) + ' beginnt mit ' + s.d.join(' und ') : nmOf(x, s.cur) + ' ist dran';
  if (rollBg(x)) { if (!fresh(x, u) || !s.nt) K.button('Würfeln', W / 2, g.sy + 8, 230, 50, () => x.act({ k: 'roll' }), { primary: true }); else status(x, g, t, false); } else status(x, g, t, hi);
}
const fresh = (x, u) => x.now - Math.max(u.rt, u.mt) < ROLL + 1300;

/* ---------------- Fünf in einer Reihe ---------------- */
const F = 15, FF = F * F, FD = [[0, 1], [1, 0], [1, 1], [1, -1]];
const okF = s => isObj(s) && Array.isArray(s.b) && s.b.length === FF && s.b.every(v => v === 0 || v === 1 || v === 2) && okIds(s.order, 2, 2) && (s.cur === 0 || s.cur === 1) && int(s.last, -1, FF - 1) && int(s.n, 0, FF) && int(s.win, 0, 2) && typeof s.done === 'boolean';
const fLine = (b, i, v) => { for (const [dr, dc] of FD) { const l = [i]; for (const q of [-1, 1]) { let r = (i / F | 0) + dr * q, c = i % F + dc * q; while (r >= 0 && r < F && c >= 0 && c < F && b[r * F + c] === v) { if (q < 0) l.unshift(r * F + c); else l.push(r * F + c); r += dr * q; c += dc * q; } } if (l.length >= 5) return l; } return null; };
/* Mustersuche im 9er-Fenster um das Feld (1 = eigen, 0 = frei, 2 = zu): jede Fünferstrecke darin enthält die Mitte */
const w5 = w => { let n = 0; for (let k = 0; k < 9; k++) { n = w[k] === 1 ? n + 1 : 0; if (n > 4) return true; } return false; };
const w4 = w => { let n = 0; for (let k = 0; k < 9; k++) if (!w[k]) { w[k] = 1; if (w5(w)) n++; w[k] = 0; } return n; };
const w3 = w => { for (let k = 0; k < 9; k++) if (!w[k]) { w[k] = 1; const q = w4(w); w[k] = 0; if (q > 1) return true; } return false; };
function rate(b, i, v, atk) { const r = i / F | 0, c = i % F, w = new Array(9); let five = 0, o4 = 0, f4 = 0, o3 = 0, soft = 0;
  for (const [dr, dc] of FD) { let own2 = 0; for (let k = 0; k < 9; k++) { const y = r + dr * (k - 4), z = c + dc * (k - 4); w[k] = k === 4 ? 1 : y < 0 || y >= F || z < 0 || z >= F ? 2 : b[y * F + z] === v ? 1 : b[y * F + z] ? 2 : 0; if (w[k] === 1) own2++; }
    for (let a = 0; a < 5; a++) { let n = 0; for (let k = a; k < a + 5; k++) n = w[k] === 2 ? -9 : n + w[k]; if (n > 0) soft += [0, 1, 7, 30, 60, 0][n]; }
    if (own2 < 3) continue; if (w5(w)) { five++; continue; } const q = w4(w); if (q > 1) o4++; else if (q) f4++; else if (w3(w)) o3++; }
  if (five) return atk ? 1e7 : 1e6; if (o4) return (atk ? 2e5 : 4e4) + soft; if (f4 > 1 || (f4 && o3)) return (atk ? 9e4 : 2.6e4) + soft; if (o3 > 1) return (atk ? 2.2e4 : 1.2e4) + soft; return soft + f4 * (atk ? 160 : 90) + o3 * (atk ? 620 : 420); }
const cand = b => { const o = []; for (let i = 0; i < FF; i++) { if (b[i]) continue; const r = i / F | 0, c = i % F; let n = false; for (let y = Math.max(0, r - 2); y <= Math.min(F - 1, r + 2) && !n; y++) for (let z = Math.max(0, c - 2); z <= Math.min(F - 1, c + 2); z++) if (b[y * F + z]) { n = true; break; } if (n) o.push(i); } return o; };
function fBest(b, v) { const c = cand(b); if (!c.length) return b[112] ? b.indexOf(0) : 112; const l = c.map(i => [i, rate(b, i, v, true) + rate(b, i, 3 - v, false) + Math.random() * 3]).sort((p, q) => q[1] - p[1]); if (l[0][1] >= 2e4) return l[0][0];
  /* ruhige Stellung: die besten Kandidaten gegen die stärkste Antwort abwägen */
  let best = l[0][0], bs = -1e12; for (const [i, sc] of l.slice(0, 7)) { b[i] = v; let o = 0; for (const j of cand(b)) { const q = rate(b, j, 3 - v, true); if (q > o) o = q; } b[i] = 0; const z = sc - o * .7; if (z > bs) { bs = z; best = i; } } return best; }
MP.add({ id: 'fuenf', title: 'Fünf in einer Reihe', desc: 'Fünf Steine in einer Linie. Der andere hat leider dieselbe Idee.', min: 2, max: 2,
  init: pl => { const order = pl.map(p => p.id); if (Math.random() < .5) order.reverse(); return { b: Array(FF).fill(0), order, cur: 0, last: -1, n: 0, win: 0, done: false }; }, // Los entscheidet, wer Onyx spielt und beginnt
  turn: s => !okF(s) || s.done ? null : s.order[s.cur],
  apply(s, pid, a, pl) { if (!okF(s) || typeof pid !== 'string' || !isObj(a) || a.k !== 'put' || !int(a.i, 0, FF - 1) || s.done || s.order[s.cur] !== pid || s.b[a.i] || !botOk(pl, pid, a)) return false;
    const v = s.cur + 1; s.b[a.i] = v; s.last = a.i; s.n = Math.min(FF, s.n + 1); if (fLine(s.b, a.i, v)) { s.win = v; s.done = true; } else if (!s.b.includes(0)) s.done = true; else s.cur = 1 - s.cur; return true; },
  bot(s, pid) { if (!okF(s) || s.done || s.order[s.cur] !== pid) return null; let i = fBest(s.b.slice(), s.cur + 1); if (!int(i, 0, FF - 1) || s.b[i]) i = s.b.indexOf(0); return i < 0 ? null : { k: 'put', i, bt: BOT }; },
  result(s) { if (!okF(s) || !s.done) return null; if (!s.win) return { winner: null, pts: 0, lines: ['Brett voll – unentschieden'] }; const z = Math.ceil(s.n / 2); return { winner: s.order[s.win - 1], pts: Math.max(150, 450 - z * 5), lines: ['Fünf in einer Reihe nach ' + z + ' Zügen'] }; },
  draw(x) { if (!okF(x.s)) throw new Error('bad state'); R(() => drawF(x)); },
  down(x, m, e) { x.ui.tc = !!(e && e.pointerType === 'touch') || geoF(x).cs < 28; const i = cellF(x, m); if (x.ui.tc) { x.ui.dn = x.ui.pk; if (i >= 0 && !(near(i, x.ui.pk))) x.ui.pk = i; } },
  move(x, m, e) { const i = cellF(x, m); x.ui.hv = i; if (x.ui.tc && x.ui.pk >= 0 && x.ui.dn !== x.ui.pk && i >= 0 && e && e.buttons) x.ui.pk = i; },
  up(x, m) { const u = x.ui, i = cellF(x, m), s = x.s; if (!myF(x) || i < 0) return; if (!u.tc) { if (!s.b[i]) x.act({ k: 'put', i }); return; }
    if (u.dn >= 0 && near(i, u.dn) && !s.b[u.dn]) { x.act({ k: 'put', i: u.dn }); u.pk = -1; } else { u.pk = s.b[i] ? -1 : i; K.beep(480, 560, .03, 'sine', .025); } },
  key(x, e) { const u = x.ui, d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]; if (!myF(x)) return; if (d) { const i = u.pk >= 0 ? u.pk : 112, r = cl2((i / F | 0) + d[0]), c = cl2(i % F + d[1]); u.pk = r * F + c; } else if ((e.key === 'Enter' || e.key === ' ') && u.pk >= 0 && !x.s.b[u.pk]) { x.act({ k: 'put', i: u.pk }); u.pk = -1; } } });
const cl2 = v => Math.max(0, Math.min(F - 1, v)), near = (a, b) => a >= 0 && b >= 0 && Math.abs((a / F | 0) - (b / F | 0)) < 2 && Math.abs(a % F - b % F) < 2;
const geoF = x => lay(x, F, F, { max: 40, pad: x.W > x.H * 1.15 ? 20 : 9, bot: x.W > x.H * 1.15 ? 46 : 104, luft: 8 }), myF = x => okF(x.s) && !x.s.done && !x.over && x.s.order[x.s.cur] === x.me;
const cellF = (x, m) => { const g = geoF(x), c = Math.floor((m.x - g.x0) / g.cs), r = Math.floor((m.y - g.y0) / g.cs); return c >= 0 && c < F && r >= 0 && r < F ? r * F + c : -1; };
const boardF = g => spr('f5b', g.bw + 2 * g.pad, g.bh + 2 * g.pad, (c, w, h) => { const p = g.pad, cs = g.cs, o = p + cs / 2, z = p + g.bw - cs / 2, i = p * .45; const q = c.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#c08a4c'); q.addColorStop(.5, '#a8733a'); q.addColorStop(1, '#7f5226'); c.fillStyle = 'rgba(0,0,0,.45)'; rrp(c, i - 2, i - 1, w - 2 * i + 4, h - 2 * i + 4, 12); c.fill(); c.fillStyle = q; rrp(c, i, i, w - 2 * i, h - 2 * i, 10); c.fill(); c.save(); c.clip();
  for (let k = 0; k < 46; k++) { const y = (k * 37 % 101) / 101 * h; c.strokeStyle = k % 3 ? 'rgba(70,38,12,.10)' : 'rgba(255,225,170,.09)'; c.lineWidth = 1 + k % 4; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * .3, y + 9 - k % 17, w * .6, y - 8 + k % 13, w, y + 4); c.stroke(); } c.restore(); c.strokeStyle = 'rgba(246,227,161,.7)'; c.lineWidth = 1.4; rrp(c, i, i, w - 2 * i, h - 2 * i, 10); c.stroke();
  for (let k = 0; k < F; k++) { const a = o + k * cs; c.strokeStyle = 'rgba(48,26,8,.72)'; c.lineWidth = k % 14 ? 1 : 1.8; c.beginPath(); c.moveTo(a, o); c.lineTo(a, z); c.moveTo(o, a); c.lineTo(z, a); c.stroke(); c.strokeStyle = 'rgba(255,232,180,.2)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a + 1, o); c.lineTo(a + 1, z); c.moveTo(o, a + 1); c.lineTo(z, a + 1); c.stroke(); }
  for (const [r, k] of [[3, 3], [3, 11], [7, 7], [11, 3], [11, 11]]) { const a = o + k * cs, b = o + r * cs, d = Math.max(2.6, cs * .11); c.fillStyle = brass(c, a - d, a + d); c.beginPath(); c.arc(a, b, d, 0, TAU); c.fill(); c.strokeStyle = 'rgba(48,26,8,.7)'; c.lineWidth = .8; c.stroke(); } });
const F5 = { 1: ['#7a746a', '#26231f', '#050504', 'rgba(212,175,55,.55)'], 2: ['#ffffff', '#efe6d0', '#b5a581', 'rgba(255,255,255,.8)'] };
const goSpr = (v, d) => spr('f5s' + v, d + 4, d * 1.12 + 4, (g, w) => { const S = F5[v], r = d / 2, cx = w / 2, cy = r + 2; g.fillStyle = v === 1 ? '#000' : '#7d6f50'; g.beginPath(); g.arc(cx, cy + d * .09, r, 0, TAU); g.fill(); const q = g.createRadialGradient(cx - r * .38, cy - r * .42, r * .04, cx, cy, r * 1.04); q.addColorStop(0, S[0]); q.addColorStop(.42, S[1]); q.addColorStop(1, S[2]); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.strokeStyle = S[3]; g.lineWidth = Math.max(.8, d * .03); g.beginPath(); g.arc(cx, cy, r * .95, 0, TAU); g.stroke(); const h = g.createRadialGradient(cx - r * .36, cy - r * .44, 0, cx - r * .36, cy - r * .44, r * .5); h.addColorStop(0, 'rgba(255,255,255,.75)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); });
const goAt = (x, y, d, v, lift = 0, sc = 1, a = 1) => { d = Math.round(d); if (a > .7) shadowAt(x + d * .08 + lift * .25, y + d * .2, d * .54, .85 - Math.min(.5, lift / d * .3)); ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y - lift); ctx.scale(sc, sc); blit(goSpr(v, d), -d / 2 - 2, -d / 2 - 2, d + 4, d * 1.12 + 4); ctx.restore(); };
function drawF(x) {
  const { s, now, W } = x, g = geoF(x), cs = g.cs, u = x.ui, mine = myF(x), d = cs * .9, k = RM() ? .7 : .5 + .5 * Math.sin(now / 240), at = i => [g.x0 + (i % F + .5) * cs, g.y0 + ((i / F | 0) + .5) * cs];
  if (u.ln === undefined) { u.ln = s.n; u.lt = -1e9; u.pk = -1; u.dn = -1; u.hv = -1; u.lit = 0; } if (u.ln !== s.n) { u.ln = s.n; u.lt = RM() ? -1e9 : now; u.tk = 0; if (u.pk >= 0 && s.b[u.pk]) u.pk = -1; }
  const e = cl((now - u.lt) / 260);
  L3.stage({ mat: 'walnut', x: g.x0 - g.pad, y: g.y0 - g.pad, w: g.bw + 2 * g.pad, h: g.bh + 2 * g.pad, r: 18 }); blit(boardF(g), g.x0 - g.pad, g.y0 - g.pad, g.bw + 2 * g.pad, g.bh + 2 * g.pad);
  s.order.forEach((id, i) => plate(x, g.pl[i], { name: x.nm(id), on: !s.done && s.cur === i, me: id === x.me, sub: i ? 'ELFENBEIN' : 'ONYX', icon: (a, b, r) => goAt(a, b, r * 1.8, i + 1) }));
  const pv = mine ? (u.pk >= 0 ? u.pk : !u.tc ? u.hv : -1) : -1;
  if (pv >= 0 && !s.b[pv]) { const [a, b] = at(pv); if (u.pk >= 0) { ctx.strokeStyle = 'rgba(255,244,205,.75)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(a, g.y0 + cs / 2); ctx.lineTo(a, g.y0 + g.bh - cs / 2); ctx.moveTo(g.x0 + cs / 2, b); ctx.lineTo(g.x0 + g.bw - cs / 2, b); ctx.stroke(); halo(a, b, cs * 1.1, .4 + .4 * k); } goAt(a, b, d, s.cur + 1, 0, 1, .62); }
  for (let i = 0; i < FF; i++) if (s.b[i] && i !== s.last) { const [a, b] = at(i); goAt(a, b, d, s.b[i]); }
  if (s.last >= 0 && s.b[s.last]) { const [a, b] = at(s.last), q = EO(e); goAt(a, b, d, s.b[s.last], (1 - q) * cs * 1.5, 1.35 - .35 * q, .3 + .7 * cl(e * 3)); if (e >= 1) { ctx.fillStyle = s.b[s.last] === 1 ? '#f6e3a1' : '#9c1f34'; ctx.beginPath(); ctx.arc(a, b, Math.max(2.2, cs * .11), 0, TAU); ctx.fill(); if (!u.tk && u.lt > 0) { u.tk = 1; K.beep(s.b[s.last] === 1 ? 300 : 380, 170, .05, 'triangle', .07); puff(a, b, 5); } } }
  if (s.win && s.last >= 0) { const l = fLine(s.b, s.last, s.win) || []; if (!u.wt) u.wt = now + (RM() ? -5e3 : 200); l.forEach((i, j) => { const w = cl((now - u.wt - j * 130) / 260); if (w <= 0) return; const [a, b] = at(i); if (u.lit <= j) { u.lit = j + 1; K.beep(440 + j * 90, 520 + j * 100, .1, 'sine', .05); K.fx.burst(a, b, { n: 8, speed: 130, life: 650, size: .6, gravity: 110 }); } halo(a, b, cs * 1.25, w * (.6 + .35 * k), '255,214,110'); goAt(a, b, d, s.win, 0, 1 + Math.sin(w * Math.PI) * .22); ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a, b, d * .5, 0, TAU * w); ctx.stroke(); }); }
  if (s.done) return; status(x, g, mine ? (u.tc && u.pk >= 0 ? 'Nochmal tippen zum Setzen' : 'Du bist dran') : nmOf(x, s.cur) + ' ist dran', mine);
  if (!g.land && mine && u.pk >= 0 && !s.b[u.pk]) K.button('Setzen', W / 2, g.sy + 42, 200, 48, () => { const i = u.pk; u.pk = -1; x.act({ k: 'put', i }); }, { primary: true });
}
})();
