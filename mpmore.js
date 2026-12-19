/* Vier gewinnt (2 Spieler) und Blitz-Duell (2–6 Spieler, Reaktion). Der Host rechnet; jede Aktion wird streng geprüft (Typ, Spalte 0..6, nur der Spieler am Zug, Zeiten nur vom Host).  Darstellung: Lux3D – aufrechtes Gestell mit Juwel-Chips, Gameshow-Buzzer mit Lauflichtern. */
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
/* ---- Darstellung: gemeinsame Helfer (Lux3D-Optik, Schilder, Sprites) ---- */
const L3 = window.Lux3D, TAU = Math.PI * 2, PW = 196;
const R = fn => (window.__luxRaw ? window.__luxRaw(fn) : fn());
const cl = t => t < 0 ? 0 : t > 1 ? 1 : t;
const EO = t => 1 - Math.pow(1 - cl(t), 3);
const EB = t => { t = cl(t); const c = 1.70158, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const RM = () => !!(K.fx && K.fx.reduced);
const sh = (c, f, a = 1) => L3.shade(c, f, a);
const rrp = (g, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const SPR = new Map();
/* Offscreen-Sprite: einmal zeichnen, danach nur drawImage (Lux3D-Formen zeichnen dabei in den Sprite) */
function spr(key, w, h, fn) {
  const s = K.scale || 1, k = key + '|' + Math.round(w * 10) + 'x' + Math.round(h * 10) + '@' + s.toFixed(2); let c = SPR.get(k);
  if (!c) { c = document.createElement('canvas'); c.__off = 1; c.width = Math.max(1, Math.ceil(w * s)); c.height = Math.max(1, Math.ceil(h * s)); const g = c.getContext('2d'); g.scale(s, s);
    const old = K.ctx; K.ctx = g; try { R(() => fn(g, w, h)); } finally { K.ctx = old; } if (SPR.size > 120) SPR.clear(); SPR.set(k, c); }
  return c;
}
const blit = (c, x, y, w, h) => ctx.drawImage(c, x, y, w, h);
/* Layout: Brett mittig, Schilder links/rechts (Querformat) bzw. darüber (Hochformat) */
function lay(x, cols, rows, o) {
  const { W, H } = x, land = W > H * 1.15, pad = o.pad, PH = 60, top = 72, bot = o.bot || 60, et = o.top || 0, eb = o.under || 0;
  const aw = land ? W - 2 * (PW + 40) : W - 22, ah = H - top - 14 - bot - (land ? 0 : PH + 16) - et - eb;
  const cs = Math.max(10, Math.min(o.max, (aw - 2 * pad) / cols, (ah - 2 * pad) / rows)), bw = cs * cols, bh = cs * rows;
  const block = bh + 2 * pad + bot + et + eb + (land ? 0 : PH + 16), yb = top + Math.max(0, (H - top - 14 - block) / 2);
  const y0 = yb + (land ? 0 : PH + 16) + et + pad, x0 = (W - bw) / 2, sy = y0 + bh + pad + eb + 30;
  const pl = land ? [{ x: x0 - pad - 30 - PW, y: y0 + bh / 2 - 38, w: PW, h: 76 }, { x: x0 + bw + pad + 30, y: y0 + bh / 2 - 38, w: PW, h: 76 }]
    : [{ x: 12, y: yb, w: (W - 34) / 2, h: PH }, { x: W / 2 + 5, y: yb, w: (W - 34) / 2, h: PH }];
  return { land, cs, x0, y0, bw, bh, pad, sy, pl, W, H };
}
/* Spieler-Schild mit Goldrahmen; aktiver Spieler leuchtet */
function plate(x, p, o) {
  const on = o.on, cy = p.y + p.h / 2, r = p.h / 2, k = RM() ? 1 : .75 + .25 * Math.sin(x.now / 320);
  if (on) { ctx.save(); ctx.shadowColor = 'rgba(246,227,161,.9)'; ctx.shadowBlur = 22 * k; ctx.strokeStyle = `rgba(246,227,161,${.55 + .4 * k})`; ctx.lineWidth = 2.2; rrp(ctx, p.x - 3, p.y - 3, p.w + 6, p.h + 6, r + 3); ctx.stroke(); ctx.restore(); }
  L3.plate(p.x, p.y, p.w, p.h, { r, fill: on ? 'rgba(58,48,30,.96)' : 'rgba(30,27,22,.94)', fill2: on ? 'rgba(24,20,13,.97)' : 'rgba(12,11,9,.95)' });
  const ir = p.h * .29, cx = p.x + p.h * .52; o.icon(cx, cy, ir);
  const tx = p.x + p.h * .96, room = p.w - p.h * .96 - (o.score != null ? 44 : 12), max = Math.max(4, Math.floor(room / 8.4));
  let nm = String(o.name); if (nm.length > max) nm = nm.slice(0, max - 1) + '…';
  T(nm, tx, cy + (o.sub || on ? 0 : 5), p.h > 64 ? 16 : 14, on ? '#f4ecd8' : '#cfc4ab', 'left', '600');
  const sub = on ? (o.me ? 'DU BIST AM ZUG' : 'AM ZUG') : o.sub || '';
  if (sub) T(sub, tx, cy + 15, 10, on ? '#f6e3a1' : '#8f8571', 'left', '700');
  if (o.score != null) L3.text(String(o.score), p.x + p.w - r * .9, cy + 1, p.h > 64 ? 30 : 25, '#f6e3a1', { weight: 600 });
}
const status = (x, g, txt, mine) => { if (!txt) return; if (mine) L3.text(txt, x.W / 2, g.sy - 6, 24, '#f6e3a1', { weight: 400 }); else T(txt, x.W / 2, g.sy, 15, '#a99f8b', 'center', '600'); };
const shadowSpr = r => spr('shd', r * 2.6, r * 1.4, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(1, h / w); const q = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(.6, 'rgba(0,0,0,.25)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, w / 2, 0, TAU); g.fill(); });
const shadowAt = (cx, cy, r, a = 1) => { const c = shadowSpr(Math.round(r)); ctx.save(); ctx.globalAlpha *= a; blit(c, cx - r * 1.3, cy - r * .7, r * 2.6, r * 1.4); ctx.restore(); };

const geoC4 = x => lay(x, 7, 6, { max: 70, pad: 16, top: 62, under: 34 });
const colOf = (x, m) => { const g = geoC4(x), c = Math.floor((m.x - g.x0) / g.cs); return c >= 0 && c < 7 && m.y > g.y0 - g.pad - 90 && m.y < g.y0 + g.bh + g.pad + 40 ? c : -1; };
const myTurn = x => okC4(x.s) && x.s.order[x.s.cur] === x.me && !x.s.winner && !x.s.draw && !x.over;
const CHIP = { 1: '#c62f48', 2: '#e09a2b' };
/* Juwel-Chip: Scheibe mit Metallrand, Gravurring und facettiertem Stein in der Mitte */
const chipSpr = (v, r) => spr('c4chip' + v, r * 2 + 4, r * 2 + 4, (g, w) => { const c = w / 2, col = CHIP[v];
  const q = g.createRadialGradient(c - r * .35, c - r * .4, r * .05, c, c, r); q.addColorStop(0, sh(col, 1.55)); q.addColorStop(.5, col); q.addColorStop(1, sh(col, .42));
  g.fillStyle = q; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
  g.strokeStyle = sh(col, .35); g.lineWidth = Math.max(1, r * .07); g.beginPath(); g.arc(c, c, r * .8, 0, TAU); g.stroke();
  g.strokeStyle = sh(col, 1.7, .55); g.lineWidth = 1; g.beginPath(); g.arc(c, c + 1, r * .8, .1 * Math.PI, .9 * Math.PI); g.stroke();
  g.strokeStyle = 'rgba(246,227,161,.75)'; g.lineWidth = Math.max(1, r * .05); g.beginPath(); g.arc(c, c, r - r * .03, 0, TAU); g.stroke();
  L3.gem(c, c, r * .44, col, { cut: 'round', shadow: false, sparkle: false });
  const hl = g.createRadialGradient(c - r * .42, c - r * .5, 0, c - r * .42, c - r * .5, r * .6); hl.addColorStop(0, 'rgba(255,255,255,.5)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill(); });
const chipAt = (cx, cy, r, v, a = 1) => { const c = chipSpr(v, Math.round(r)); ctx.save(); ctx.globalAlpha *= a; blit(c, cx - r - 2, cy - r - 2, r * 2 + 4, r * 2 + 4); ctx.restore(); };
/* Gestell: Saphir-Lack mit Goldfasen um jedes Loch, Extrusion und Glanz – statisch als Sprite */
const frameC4 = g => { const p = g.pad, cs = g.cs, w = g.bw + 2 * p, h = g.bh + 2 * p, d = Math.max(5, cs * .12), hr = cs * .4;
  return spr('c4frame', w + 4, h + d + 4, (c) => { c.translate(2, 2);
    const holes = () => { for (let i = 0; i < 42; i++) { const px = p + (i % 7 + .5) * cs, py = p + ((i / 7 | 0) + .5) * cs; c.moveTo(px + hr, py); c.arc(px, py, hr, 0, TAU); } };
    const eg = c.createLinearGradient(0, h - 10, 0, h + d); eg.addColorStop(0, '#9c7a24'); eg.addColorStop(1, '#3d2c0c'); c.fillStyle = eg; rrp(c, 0, d, w, h, 18); holes(); c.fill('evenodd');
    const bg = c.createLinearGradient(0, 0, w * .3, h); bg.addColorStop(0, '#2a4373'); bg.addColorStop(.5, '#16274a'); bg.addColorStop(1, '#0a1428');
    rrp(c, 0, 0, w, h, 18); holes(); c.fillStyle = bg; c.fill('evenodd');
    c.save(); rrp(c, 0, 0, w, h, 18); holes(); c.clip('evenodd'); const gl = c.createLinearGradient(0, 0, w, h * .7); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(.45, 'rgba(255,255,255,.03)'); gl.addColorStop(.46, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(0, 0, w, h); c.restore();
    for (let i = 0; i < 42; i++) { const px = p + (i % 7 + .5) * cs, py = p + ((i / 7 | 0) + .5) * cs, lw = Math.max(2, cs * .055);
      const rg = c.createLinearGradient(px - hr, py - hr, px + hr, py + hr); rg.addColorStop(0, '#6e5214'); rg.addColorStop(.5, '#d4af37'); rg.addColorStop(1, '#fff1c0');
      c.strokeStyle = rg; c.lineWidth = lw; c.beginPath(); c.arc(px, py, hr + lw / 2, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = Math.max(3, cs * .07); c.beginPath(); c.arc(px, py, hr - cs * .03, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    const og = c.createLinearGradient(0, 0, w, h); og.addColorStop(0, '#f6e3a1'); og.addColorStop(.5, '#9c7a24'); og.addColorStop(1, '#d4af37'); c.strokeStyle = og; c.lineWidth = 3; rrp(c, 1.5, 1.5, w - 3, h - 3, 17); c.stroke();
    c.strokeStyle = 'rgba(246,227,161,.25)'; c.lineWidth = 1; rrp(c, 6, 6, w - 12, h - 12, 13); c.stroke();
  }); };
function standC4(g) { const p = g.pad, fx0 = g.x0 - p, fw = g.bw + 2 * p, fb = g.y0 + g.bh + p, lw = Math.max(16, g.cs * .32), lh = 34;
  shadowAt(fx0 + fw / 2, fb + lh + 4, fw * .55, .9);
  [fx0 + lw * .3, fx0 + fw - lw * 1.3].forEach(lx => { const q = ctx.createLinearGradient(lx, 0, lx + lw, 0); q.addColorStop(0, '#7a5a1c'); q.addColorStop(.4, '#f6e3a1'); q.addColorStop(1, '#6e5214');
    ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(lx + lw * .2, fb - 10); ctx.lineTo(lx + lw * .8, fb - 10); ctx.lineTo(lx + lw * 1.25, fb + lh - 6); ctx.lineTo(lx - lw * .25, fb + lh - 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d2c0c'; rrp(ctx, lx - lw * .55, fb + lh - 8, lw * 2.1, 9, 4); ctx.fill(); const t = ctx.createLinearGradient(0, fb + lh - 9, 0, fb + lh - 3); t.addColorStop(0, '#f6e3a1'); t.addColorStop(1, '#9c7a24'); ctx.fillStyle = t; rrp(ctx, lx - lw * .55, fb + lh - 10, lw * 2.1, 6, 3); ctx.fill(); }); }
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
  draw(x, dt) { if (!okC4(x.s)) throw new Error('bad state'); R(() => drawC4(x, dt)); },
  move(x, m) { const c = colOf(x, m); if (c >= 0 && (A.armed || !K.ptr.down)) A.hover = c; },
  down(x, m) { const c = colOf(x, m); A.armed = c >= 0; if (A.armed) A.hover = c; },
  up(x, m) { const c = colOf(x, m); if (A.armed && c >= 0) A.hover = c; if (A.armed && myTurn(x) && slot(x.s.b, A.hover) >= 0) x.act({ k: 'drop', c: A.hover }); A.armed = false; } });
function drawC4(x, dt) {
  const { W, s } = x, g = geoC4(x), now = x.now, cs = g.cs, x0 = g.x0, y0 = g.y0, hr = cs * .4, cr = hr * .97, mine = myTurn(x), over = !!(s.winner || s.draw), rd = RM();
  const cx = i => x0 + (i % 7 + .5) * cs, cy = i => y0 + ((i / 7 | 0) + .5) * cs, topY = y0 - g.pad - cs * .55;
  if (A.n < 0 || s.n < A.n) { A.n = s.n; A.fall = null; A.wt = 0; }
  else if (s.n !== A.n) { if (s.n === A.n + 1 && s.last >= 0) { const f = A.fall = { i: s.last, v: s.b[s.last], y: 0, pv: 0, hit: false, done: false }; K.tween(f, { y: 1 }, 420 + (s.last / 7 | 0) * 60, 'bounce', () => { f.done = true; }); K.beep(300, 200, .08, 'sine', .05); } A.n = s.n; }
  const f = A.fall && !A.fall.done ? A.fall : null;
  if (f && f.y < f.pv && f.pv > .9 && !f.hit) { f.hit = true; K.beep(160, 90, .1, 'sine', .08); K.fx.shake(2, 120); K.fx.burst(cx(f.i), cy(f.i) + hr * .8, { n: 7, speed: 80, life: 420, size: .55, gravity: 120, dir: -PI / 2, spread: 2.4 }); } if (f) f.pv = f.y;
  L3.room();
  standC4(g);
  /* Rückwand hinter den Löchern (Tiefe), Spaltenlicht für die Auswahl */
  const bx = x0 - g.pad + 6, by = y0 - g.pad + 6, bw2 = g.bw + 2 * g.pad - 12, bh2 = g.bh + 2 * g.pad - 12;
  const bk = ctx.createLinearGradient(0, by, 0, by + bh2); bk.addColorStop(0, '#05070c'); bk.addColorStop(1, '#0c1220'); ctx.fillStyle = bk; rrp(ctx, bx, by, bw2, bh2, 14); ctx.fill();
  if (mine) { const k = rd ? .6 : .6 + .4 * Math.sin(now / 240), q = ctx.createLinearGradient(0, y0, 0, y0 + g.bh); q.addColorStop(0, `rgba(246,227,161,${.28 * k})`); q.addColorStop(1, `rgba(246,227,161,${.06 * k})`); ctx.fillStyle = q; ctx.fillRect(x0 + A.hover * cs + cs * .08, y0, cs * .84, g.bh); }
  for (let i = 0; i < 42; i++) if (s.b[i] && !(f && f.i === i)) chipAt(cx(i), cy(i), cr, s.b[i]);
  if (f) { const z = cy(f.i), yy = topY + (z - topY) * f.y; if (!rd && f.y < .85) chipAt(cx(f.i), yy - cs * .35, cr, f.v, .18); chipAt(cx(f.i), yy, cr, f.v); }
  blit(frameC4(g), x0 - g.pad - 2, y0 - g.pad - 2, g.bw + 2 * g.pad + 4, g.bh + 2 * g.pad + Math.max(5, cs * .12) + 4);
  const tx = x0 + (A.hover + .5) * cs; A.px = A.px < 0 ? tx : A.px + (tx - A.px) * Math.min(1, dt * 16);
  if (mine && slot(s.b, A.hover) >= 0) { const bob = rd ? 0 : Math.sin(now / 220) * 3; shadowAt(A.px, y0 - g.pad + 2, cr * .8, .5); chipAt(A.px, topY + bob, cr, s.cur + 1);
    ctx.fillStyle = 'rgba(246,227,161,.8)'; ctx.beginPath(); ctx.moveTo(A.px - 6, topY + cr + 8 + bob); ctx.lineTo(A.px + 6, topY + cr + 8 + bob); ctx.lineTo(A.px, topY + cr + 15 + bob); ctx.closePath(); ctx.fill(); }
  s.order.forEach((id, i) => plate(x, g.pl[i], { name: x.nm(id), on: !over && s.cur === i, me: id === x.me, sub: id === x.me ? 'DU' : '', icon: (px, py, r) => chipAt(px, py, r * 1.05, i + 1) }));
  if (s.winner && !f && s.line.length >= 4) { if (!A.wt) { A.wt = now; s.line.forEach(i => K.fx.burst(cx(i), cy(i), { n: 6, speed: 110, life: 700, size: .7, gravity: 40 })); K.beep(660, 990, .25, 'triangle', .06); }
    const k = rd ? 1 : .6 + .4 * Math.sin((now - A.wt) / 170), a = Math.min(...s.line), z = Math.max(...s.line), q = rd ? 1 : EO((now - A.wt) / 420);
    s.line.forEach(i => { L3.glow(cx(i), cy(i), hr * 1.6, '#f6e3a1', .35 * k); ctx.save(); ctx.strokeStyle = `rgba(246,227,161,${.6 + .4 * k})`; ctx.shadowColor = '#f6e3a1'; ctx.shadowBlur = 14 * k; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx(i), cy(i), hr + 1, 0, TAU); ctx.stroke(); ctx.restore(); });
    L3.beam(cx(a), cy(a), cx(a) + (cx(z) - cx(a)) * q, cy(a) + (cy(z) - cy(a)) * q, '#f6e3a1', 4); }
  else if (!s.winner) A.wt = 0;
  if (!over) status(x, g, mine ? 'Du bist dran' : String(x.nm(s.order[s.cur])) + ' ist dran', mine);
}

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
  draw(x) { if (!okB(x.s)) throw new Error('bad state'); R(() => drawB(x)); },
  down(x) { const s = x.s; B.press = x.now; if (okB(s) && (s.phase === 'wait' || s.phase === 'go') && !has(s.locked, x.me)) x.act({ k: 'tap' }); } });
const BC = { go: '#1f9a62', wait: '#c62f48', early: '#8b5bd6', show: '#3a352d', win: '#d4af37' };
const geoB = x => { const { W, H } = x, land = W > H * 1.15;
  if (land) { const pw = 440, sw = 250, l = (W - pw - 30 - sw) / 2; const ph = Math.min(H - 96, 500), py = 70 + Math.max(0, (H - 96 - ph) / 2); return { land, p: { x: l, y: py, w: pw, h: ph }, sb: { x: l + pw + 30, y: py + 12, w: sw, h: ph - 30 }, R: 84 }; }
  const ph = Math.min(470, H * .56); return { land, p: { x: 12, y: 68, w: W - 24, h: ph }, sb: { x: 18, y: 68 + ph + 28, w: W - 36, h: H - ph - 68 - 40 }, R: Math.min(88, (W - 24) * .22) }; };
function drawB(x) {
  const { W, s, me } = x, now = x.now, g = geoB(x), p = g.p, Rr = g.R, cx = p.x + p.w / 2, cy = p.y + (g.land ? 232 : 214), sig = s.round + s.phase, mine = has(s.locked, me), rd = RM();
  if (sig !== B.sig) { B.sig = sig; B.t0 = now; if (s.phase === 'go') { K.beep(520, 1100, .2, 'sine', .09); K.fx.burst(cx, cy, { n: 18, speed: 220, life: 700, size: .8, gravity: 0 }); }
    else if (s.phase === 'show') { K.beep(s.win === me ? 700 : 300, s.win === me ? 1400 : 200, .3, 'triangle', .08); if (s.win === me) K.fx.burst(cx, cy, { n: 26, speed: 260, life: 1000, size: .9, dir: -PI / 2, spread: 3, gravity: 260 }); } else if (s.phase === 'wait') K.beep(300, 300, .05, 'sine', .04); }
  if (mine && !B.lock) K.fx.shake(4, 220); B.lock = mine;
  const t = now - B.t0, go = s.phase === 'go', show = s.phase === 'show' || s.phase === 'end', col = go ? BC.go : show ? (s.win === me ? BC.win : BC.show) : mine ? BC.early : BC.wait;
  const inner = L3.stage({ mat: 'velvet', x: p.x, y: p.y, w: p.w, h: p.h, r: 26 });
  /* Lauflicht-Rahmen am Bühnenrand */
  const nb = Math.round((inner.w + inner.h) / 30), per = 2 * (inner.w + inner.h) - 32, step = rd ? 0 : Math.floor(now / (go ? 60 : 110));
  for (let i = 0; i < nb * 2; i++) { let d = (i / (nb * 2)) * per, bx, by; const w = inner.w - 16, h = inner.h - 16;
    if (d < w) { bx = inner.x + 8 + d; by = inner.y + 8; } else if ((d -= w) < h) { bx = inner.x + 8 + w; by = inner.y + 8 + d; } else if ((d -= h) < w) { bx = inner.x + 8 + w - d; by = inner.y + 8 + h; } else { d -= w; bx = inner.x + 8; by = inner.y + 8 + h - d; }
    const on = go ? (step + i) % 2 === 0 : show ? (step >> 2) % 2 === i % 2 : (i + step) % 4 === 0;
    ctx.fillStyle = on ? '#fff3c4' : 'rgba(120,90,40,.55)'; ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, TAU); ctx.fill(); if (on) L3.glow(bx, by, 9, go ? '#9df0c4' : '#f6e3a1', .45); }
  /* Runden-Juwelen */
  for (let i = 0; i < ROUNDS; i++) { const on = i < s.round - (s.phase === 'wait' ? 1 : 0) || (i === s.round - 1 && s.phase !== 'wait'); const gx = cx + (i - 2) * 30, gy = p.y + 46;
    if (on) L3.gem(gx, gy, 9, 'gold', { cut: 'diamond', shadow: false }); else { ctx.strokeStyle = 'rgba(212,175,55,.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(gx, gy - 11); ctx.lineTo(gx + 8, gy); ctx.lineTo(gx, gy + 11); ctx.lineTo(gx - 8, gy); ctx.closePath(); ctx.stroke(); } }
  T('RUNDE ' + Math.min(ROUNDS, Math.max(1, s.round)) + ' VON ' + ROUNDS, cx, p.y + 80, 11, '#e7cf8a', 'center', '700');
  /* Lichtring um den Buzzer */
  const rb = Rr + 34, nr = 24;
  for (let i = 0; i < nr; i++) { const a = i / nr * TAU - PI / 2, bx = cx + Math.cos(a) * rb, by = cy + Math.sin(a) * rb, on = rd ? true : go ? true : show ? (i + (step >> 1)) % 2 === 0 : mine ? false : (i - step + nr * 99) % nr < 4;
    ctx.fillStyle = on ? (go ? '#c8ffe2' : '#fff3c4') : 'rgba(90,70,30,.7)'; ctx.beginPath(); ctx.arc(bx, by, 4, 0, TAU); ctx.fill(); if (on) L3.glow(bx, by, 14, go ? '#3cc489' : '#f6e3a1', .5); }
  if (go && !rd) L3.glow(cx, cy, Rr * 2.4, '#3cc489', .55 * (1 - Math.min(.6, t / 1200)));
  else if (!show && !rd) L3.glow(cx, cy, Rr * 1.9, col, .16 + .08 * Math.sin(now / 300));
  /* Buzzer: Goldfassung + gewölbte Kuppel */
  shadowAt(cx + 4, cy + Rr * .9, Rr * 1.15, .9);
  const bz = ctx.createLinearGradient(cx - Rr, cy - Rr, cx + Rr, cy + Rr); bz.addColorStop(0, '#fff1c0'); bz.addColorStop(.35, '#d4af37'); bz.addColorStop(.7, '#7a5a1c'); bz.addColorStop(1, '#c9a24a');
  ctx.fillStyle = '#2a1f08'; ctx.beginPath(); ctx.arc(cx, cy + 8, Rr + 16, 0, TAU); ctx.fill();
  ctx.fillStyle = bz; ctx.beginPath(); ctx.arc(cx, cy, Rr + 16, 0, TAU); ctx.fill();
  ctx.fillStyle = '#0b0906'; ctx.beginPath(); ctx.arc(cx, cy, Rr + 4, 0, TAU); ctx.fill();
  const pr = rd ? 0 : cl(1 - (now - (B.press || -1e9)) / 180), pop = rd ? 1 : go ? 1 + .1 * (1 - EB(Math.min(1, t / 420))) : 1, dr = Rr * (pop - .04 * pr), dy = 3 * pr + (1 - pr) * -3;
  ctx.fillStyle = sh(col, .35); ctx.beginPath(); ctx.arc(cx, cy + 6 + dy * .3, dr, 0, TAU); ctx.fill();
  const dm = ctx.createRadialGradient(cx - dr * .3, cy + dy - dr * .38, dr * .05, cx, cy + dy, dr); dm.addColorStop(0, sh(col, 1.7)); dm.addColorStop(.45, sh(col, 1.05)); dm.addColorStop(1, sh(col, .4));
  ctx.fillStyle = dm; ctx.beginPath(); ctx.arc(cx, cy + dy, dr, 0, TAU); ctx.fill();
  const hl = ctx.createLinearGradient(0, cy + dy - dr, 0, cy + dy - dr * .2); hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hl; ctx.beginPath(); ctx.ellipse(cx, cy + dy - dr * .52, dr * .62, dr * .36, 0, 0, TAU); ctx.fill();
  if (s.phase === 'wait' && !mine && !rd) { ctx.lineCap = 'round'; arc(cx, cy, Rr + 10, now / 420, now / 420 + 1.1, '#fff3c4', 3); }
  if (go && !rd) for (let i = 0; i < 3; i++) { const u = (t - i * 160) / 650; if (u > 0 && u < 1) arc(cx, cy, Rr + 18 + u * 130, 0, TAU, `rgba(60,196,137,${.7 * (1 - u)})`, 3 * (1 - u) + 1); }
  const lab = go ? 'JETZT!' : show ? (s.win === me ? 'Du!' : s.win ? String(x.nm(s.win) || '').slice(0, 9) : '—') : mine ? 'Zu früh' : 'Warte …';
  ctx.save(); ctx.translate(cx, cy + dy + 11); const ts = rd ? 1 : go ? .6 + .4 * EB(Math.min(1, t / 300)) : 1; ctx.scale(ts, ts); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  T(lab, 0, 0, go ? 36 : lab.length > 7 ? 24 : 30, s.win === me && show ? '#2a1f08' : '#fff8e6', 'center', '700'); ctx.restore();
  const my = cy + rb + 44;
  if (show && s.ms) L3.text(K.fx.count('bz-ms', s.ms, 450) + ' ms', cx, my, 30, '#f6e3a1', { weight: 600 });
  else T(go ? 'Tippe jetzt – irgendwo!' : mine ? 'Gesperrt bis zur nächsten Runde' : s.phase === 'wait' ? 'Tippe, sobald der Buzzer grün wird' : '', cx, my + 6, 14, '#e9dcc0', 'center', '600');
  if (s.msg) { const mw = Math.min(p.w - 60, 340); L3.plate(cx - mw / 2, my + 30, mw, 38, { r: 19, label: s.msg.slice(0, 40), size: 15, color: '#f4ecd8' }); }
  /* Punktetafel */
  const sb = g.sb, n = s.order.length, cols = !g.land && n > 6 ? 2 : 1, per2 = Math.ceil(n / cols), rh = Math.max(30, Math.min(52, (sb.h - 30) / per2 - 8)), cw = (sb.w - (cols - 1) * 10) / cols;
  T('PUNKTETAFEL', sb.x + sb.w / 2, sb.y + 4, 11, '#b8995a', 'center', '700');
  s.order.forEach((id, i) => { const c = Math.floor(i / per2), r = i % per2, bx = sb.x + c * (cw + 10), by = sb.y + 18 + r * (rh + 8), hot = id === s.win && show;
    if (hot) { ctx.save(); ctx.shadowColor = '#f6e3a1'; ctx.shadowBlur = 18; ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 2; rrp(ctx, bx - 2, by - 2, cw + 4, rh + 4, rh / 2 + 2); ctx.stroke(); ctx.restore(); }
    L3.plate(bx, by, cw, rh, { r: rh / 2, fill: hot ? 'rgba(70,56,28,.96)' : undefined });
    const nm = String(x.nm(id)).slice(0, cols > 1 ? 8 : 12) + (id === me ? ' (du)' : ''), pip = Math.min(7, rh * .17), pw = pip * 2.4;
    T(nm, bx + rh * .45, by + rh / 2 + 5, rh > 38 ? 15 : 13, has(s.locked, id) ? '#a982e0' : hot ? '#fff3c4' : '#f4ecd8', 'left', '600');
    for (let k = 0; k < ROUNDS; k++) { const gx = bx + cw - rh * .45 - (ROUNDS - 1 - k) * pw, gy = by + rh / 2;
      if (k < s.scores[id]) L3.gem(gx, gy, pip, 'gold', { cut: 'diamond', shadow: false, sparkle: false }); else dia(gx, gy, pip, 'rgba(212,175,55,.2)'); } });
}
})();
