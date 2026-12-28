/* lux.arcade – Paket 2: Orbit, Schwerkraft, Rhythmus, Messerwurf, Klicktempo, Zielübung, Stoppuhr, Labyrinth, Mondlandung, Darts.
   Jedes Spiel hat eine eigene 3D-Bühne (Lux3D + eigene, gecachte Offscreen-Flächen). Regeln, Wertung und Steuerung sind unverändert. */
(() => {
const M = Mini, K = M.K, ctx = M.ctx, { T, rnd, pick, hud } = M, end = (s, l) => M.end(s, l), rf = (a, b) => a + Math.random() * (b - a);
const PL = K.PAL, IV = PL.ivory, TX = PL.muted;
const L = window.Lux3D, TAU = Math.PI * 2;
const raw = f => (window.__luxRaw ? window.__luxRaw(f) : f());
const GOLD = '#d4af37', GOLDL = '#f6e3a1', GOLDD = '#9c7a24';
const crect = (cx, cy, r, x, y, w, h) => { const nx = Math.max(x, Math.min(cx, x + w)), ny = Math.max(y, Math.min(cy, y + h)); return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const RED = () => !!(K.fx && K.fx.reduced);
const SH = (c, f, a) => L.shade(c, f, a);
const rrp = (g, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const lin = (g, x0, y0, x1, y1, st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(s => q.addColorStop(s[0], s[1])); return q; };
const rad = (g, x0, y0, r0, x1, y1, r1, st) => { const q = g.createRadialGradient(x0, y0, Math.max(0, r0), x1, y1, Math.max(.01, r1)); st.forEach(s => q.addColorStop(s[0], s[1])); return q; };
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const pop = (t, x, y, o) => { try { K.fx.pop(t, x, y, o); } catch (e) {} };
const burst = (x, y, o) => { try { K.fx.burst(x, y, o); } catch (e) {} };
const shake = (m, ms) => { try { K.fx.shake(m, ms); } catch (e) {} };
const GOLDG = (g, x0, y0, x1, y1) => lin(g, x0, y0, x1, y1, [[0, '#fff1c2'], [.28, '#d8b45c'], [.55, '#8a6a22'], [.8, '#e3c063'], [1, '#7a5a1c']]);
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); };

/* ---------- Offscreen-Cache für statische Flächen ---------- */
const OC = new Map();
const off = (key, w, h, draw) => { const s = K.scale || 1, k = key + '|' + Math.round(w) + 'x' + Math.round(h) + '@' + s.toFixed(3); let e = OC.get(k);
  if (!e) { const cv = document.createElement('canvas'); cv.__off = 1; cv.width = Math.max(1, Math.ceil(w * s)); cv.height = Math.max(1, Math.ceil(h * s)); const g = cv.getContext('2d'); g.scale(s, s); raw(() => draw(g, w, h)); if (OC.size > 48) OC.clear(); OC.set(k, cv); e = cv; } return e; };
const blit = (img, x, y, w, h) => ctx.drawImage(img, x, y, w, h);
const starField = (g, w, h, n, seed, maxR, tint) => { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = r() * r() * maxR + .3, a = .25 + r() * .75; g.globalAlpha = a; g.fillStyle = r() < .15 ? (tint || '#f6e3a1') : '#fffaf0'; circ(g, x, y, s); g.fill(); if (s > maxR * .7) { g.globalAlpha = a * .25; circ(g, x, y, s * 3.2); g.fill(); } } g.globalAlpha = 1; };
const spaceRoom = (g, w, h) => { g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#05060d'], [.6, '#0a0b16'], [1, '#120e0a']]); g.fillRect(0, 0, w, h);
  g.fillStyle = rad(g, w * .72, h * .28, 0, w * .72, h * .28, Math.max(w, h) * .55, [[0, 'rgba(90,60,140,.16)'], [.5, 'rgba(40,40,90,.07)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, w, h);
  g.fillStyle = rad(g, w * .2, h * .75, 0, w * .2, h * .75, Math.max(w, h) * .45, [[0, 'rgba(212,160,70,.08)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, w, h); };
const twinkle = (cx, cy, w, h, n, seed, t) => { const r = seeded(seed); for (let i = 0; i < n; i++) { const x = cx + r() * w, y = cy + r() * h, ph = r() * TAU, sp = 1.5 + r() * 2, q = .5 + .5 * Math.sin(t * sp + ph); if (q < .6) continue; const l = 2 + q * 4; ctx.globalAlpha = (q - .6) * 2; ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); ctx.moveTo(x, y - l); ctx.lineTo(x, y + l); ctx.stroke(); } ctx.globalAlpha = 1; };
const bar = (x, y, w, h, f, col) => { ctx.fillStyle = 'rgba(0,0,0,.55)'; rrp(ctx, x, y, w, h, h / 2); ctx.fill(); if (f > 0) { ctx.fillStyle = lin(ctx, 0, y, 0, y + h, [[0, SH(col, 1.45)], [.5, col], [1, SH(col, .6)]]); rrp(ctx, x, y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2); ctx.fill(); } ctx.strokeStyle = 'rgba(246,227,161,.5)'; ctx.lineWidth = 1; rrp(ctx, x + .5, y + .5, w - 1, h - 1, h / 2); ctx.stroke(); };

/* ---------- Spielgefühl: Effekt-Helfer, Serienton, Goldstaub, Anzeige als Goldschilder mit Puls ---------- */
const FX = (n, ...a) => { const f = K.fx && K.fx[n]; if (typeof f === 'function') { try { f(...a); } catch (e) {} } };
const serB = n => { if (n > 1) M.beep(520 + Math.min(n, 12) * 45, 760 + Math.min(n, 12) * 60, .09, 'sine', .05); };
const back = t => { t = clamp(t, 0, 1); return 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); };
let tk = 99; const tickT = t => { const c = Math.ceil(t); if (c !== tk) { if (c <= 5 && c > 0 && c < tk) M.beep(c === 1 ? 1200 : 900, c === 1 ? 1200 : 900, .04, 'sine', .04); tk = c; } };
const motes = (now, n = 16, a = .5, dx = 0) => { if (RED()) return; ctx.fillStyle = GOLDL; for (let i = 0; i < n; i++) { const z = .4 + (i * 37 % 60) / 100, x = (((i * 173.3 + Math.sin(now / 1900 + i) * 16 + dx * z) % K.W) + K.W) % K.W, y = K.H - ((i * 211.7 + now * .012 * z) % K.H), r = z * 2; ctx.globalAlpha = a * z * (.55 + .45 * Math.sin(now / 700 + i * 2.1)); ctx.fillRect(x, y, r, r); } ctx.globalAlpha = 1; };
const BM = new Map();
const hud3 = items => raw(() => { const n = items.length, gap = 6, w = Math.round(Math.min(108, (K.W - 140 - gap * (n - 1)) / n)), h = 42, y = 13; let x = K.W / 2 - (n * w + (n - 1) * gap) / 2; const im = off('hudp', w + 48, h + 48, g => K.withCtx(g, () => L.plate(24, 24, w, h, { r: 12 })));
  for (const [l, v] of items) { let e = BM.get(l); if (!e) BM.set(l, e = { v, t: -1e9 }); if (e.v !== v) { if (typeof v === 'number' && v > e.v) e.t = K.frameNow; e.v = v; } const a = (K.frameNow - e.t) / 280, q = RED() || a >= 1 || a < 0 ? 0 : Math.sin(Math.PI * a);
    if (q > .01) L.glow(x + w / 2, y + h / 2, w * .7, GOLD, q * .5); blit(im, x - 24, y - 24, w + 48, h + 48); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = 'rgba(203,174,112,.95)'; ctx.font = `600 9.5px ${K.FONT}`; ctx.fillText(l.toUpperCase(), x + w / 2, y + 15);
    ctx.save(); ctx.translate(x + w / 2, y + 29); if (q) ctx.scale(1 + .34 * q, 1 + .34 * q); ctx.fillStyle = q > .5 ? '#fff6d6' : GOLDL; ctx.font = `400 ${String(v).length > 7 ? 16 : 20}px ${K.SERIF}`; ctx.fillText(String(v), 0, 6.5); ctx.restore(); x += w + gap; } });

/* ---------- Menü-Vorschau: zeigt unter den Menü-Knöpfen ein plastisches Motiv des Spiels ---------- */
const IDS = ['orbit', 'gravity', 'rhythm', 'knife', 'cps', 'aim', 'stopwatch', 'maze', 'lunar', 'darts'];
if (!K.__pack2Menu) { K.__pack2Menu = 1; const _menu = K.menu;
  K.menu = (now, o) => {
    try { const g = o && IDS.includes(o.game) && M.games[o.game];
      if (g && g.preview && L) { const { W, H } = K, rows = (o.rows && o.rows.length) ? o.rows : ['X'], maxl = Math.max(1, ...rows.map(r => String(r).length)), s = Math.min(K.land ? 54 : 64, (W - 48) / (maxl * .66)), top = K.land ? 70 : Math.max(110, H * .14), bottom = top + (rows.length - 1) * s * 1.05, bh = K.land ? 44 : 52;
        let yy = Math.min(bottom + 104, H - (4 * (bh + 10) + 40)); yy = Math.max(yy, bottom + 64); const y0 = yy + 4 * (bh + 10) + 34, free = H - y0;
        const a = clamp((now - K.t0 - 250) / 700, 0, 1);
        if (a > 0) { ctx.save(); ctx.globalAlpha = a; if (free > 120) { const sz = Math.min(free * .4, W * .34, 190); raw(() => g.preview(W / 2, y0 + free / 2 + 4, sz, now / 1000)); }
          else if (K.land && W > 820) { const sz = Math.min(H * .26, (W - 340) / 4.4); raw(() => { g.preview(W * .17, H * .56, sz, now / 1000); }); }
          ctx.restore(); } } } catch (e) {}
    _menu(now, o);
  }; }

/* =====================================================================  ORBIT  */
{ let a, ring, ob, t, sp, trail, ms, rv, rp = 0; const RR = [80, 140];
const hop = m => { if (M.over()) return; ring = 1 - ring; rp = 1; M.beep(ring ? 520 : 460, ring ? 700 : 560, .06); FX('haptic', 6); if (m) try { K.fx.ripple(m.x, m.y, 26); } catch (e) {} };
const deep = (g, w, h) => { spaceRoom(g, w, h); starField(g, w, h, 150, 77, 1.5); };
const orrery = (g, S) => { const R = S / 2, c = R, ir = R * .93;
  g.save(); g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 34; g.shadowOffsetY = 16; g.fillStyle = '#000'; circ(g, c, c, R - 6); g.fill(); g.restore();
  g.fillStyle = '#3a2a0c'; circ(g, c, c + 5, R - 1); g.fill();
  g.fillStyle = GOLDG(g, 0, 0, S, S); circ(g, c, c, R - 1); g.fill();
  g.strokeStyle = 'rgba(255,244,210,.6)'; g.lineWidth = 1; circ(g, c, c, R - 1.8); g.stroke();
  g.fillStyle = rad(g, c - ir * .3, c - ir * .35, 0, c, c, ir, [[0, '#2b2a3c'], [.55, '#13111c'], [1, '#060509']]); circ(g, c, c, ir); g.fill();
  g.save(); circ(g, c, c, ir); g.clip(); const r = seeded(7); for (let i = 0; i < 110; i++) { const an = r() * TAU, d = Math.sqrt(r()) * ir; g.globalAlpha = .2 + r() * .6; g.fillStyle = r() < .2 ? GOLDL : '#fff'; circ(g, c + Math.cos(an) * d, c + Math.sin(an) * d, r() * 1.1 + .2); g.fill(); } g.globalAlpha = 1;
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 14; circ(g, c, c, ir + 3); g.stroke(); g.restore();
  for (let i = 0; i < 72; i++) { const an = i / 72 * TAU, l = i % 6 ? 4 : 10, co = Math.cos(an), si = Math.sin(an); g.strokeStyle = i % 6 ? 'rgba(246,227,161,.35)' : 'rgba(246,227,161,.7)'; g.lineWidth = i % 6 ? 1 : 1.6; g.beginPath(); g.moveTo(c + co * (ir - 5), c + si * (ir - 5)); g.lineTo(c + co * (ir - 5 - l), c + si * (ir - 5 - l)); g.stroke(); }
  RR.forEach(rr => { g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 7; circ(g, c, c, rr); g.stroke(); g.strokeStyle = 'rgba(212,175,55,.6)'; g.lineWidth = 1.6; circ(g, c, c, rr - 2.2); g.stroke(); g.strokeStyle = 'rgba(255,240,200,.2)'; g.lineWidth = 1; circ(g, c, c, rr + 3); g.stroke(); });
  for (let i = 0; i < 4; i++) { const an = i * TAU / 4 + TAU / 8; g.strokeStyle = 'rgba(212,175,55,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(c + Math.cos(an) * 24, c + Math.sin(an) * 24); g.lineTo(c + Math.cos(an) * (ir - 18), c + Math.sin(an) * (ir - 18)); g.stroke(); }
  g.fillStyle = lin(g, 0, 0, 0, S, [[0, 'rgba(255,255,255,.08)'], [.5, 'rgba(255,255,255,0)']]); g.beginPath(); g.ellipse(c - R * .12, c - R * .38, R * .72, R * .4, -.35, 0, TAU); g.fill(); };
const scene = (cx, cy, tt, pa, pr, obs, tr, dead, rr) => {
  const R = Math.min(178, K.W / 2 - 10), S = R * 2; blit(off('orrery', S, S, orrery), cx - R, cy - R, S, S);
  if (!RED()) twinkle(cx - R * .7, cy - R * .7, R * 1.4, R * 1.4, 14, 3, tt);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(246,227,161,${rr ? .22 + .5 * rp : .22})`; ctx.lineWidth = rr ? 6 + 8 * rp : 6; circ(ctx, cx, cy, RR[pr]); ctx.stroke(); ctx.strokeStyle = 'rgba(246,227,161,.5)'; ctx.lineWidth = 1.5; circ(ctx, cx, cy, RR[pr]); ctx.stroke(); ctx.restore();
  const pu = RED() ? 0 : Math.sin(tt * 2.4) * .5 + .5; L.glow(cx, cy, 48 + pu * 10, '#f5c45a', .45);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tt * .4); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.fillStyle = 'rgba(246,200,110,.18)'; ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(0, -34 - (i % 2) * 8); ctx.lineTo(3, 0); ctx.fill(); } ctx.restore();
  L.sphere(cx, cy, 15, '#e09a2b', { shadow: false });
  obs.forEach(o => { const x = cx + Math.cos(o.a) * RR[o.r], y = cy + Math.sin(o.a) * RR[o.r];
    if (o.t < .9) { const q = o.t / .9, bl = RED() ? 1 : .55 + .45 * Math.sin(o.t * 22); ctx.strokeStyle = `rgba(224,86,106,${.35 + .4 * bl})`; ctx.lineWidth = 2; circ(ctx, x, y, 16); ctx.stroke(); ctx.strokeStyle = '#e0566a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 16, -Math.PI / 2, -Math.PI / 2 + q * TAU); ctx.stroke(); ctx.globalAlpha = .25 + q * .3; L.gem(x, y, 14 * (.4 + q * .4), '#c62f48', { shadow: false, sparkle: false }); ctx.globalAlpha = 1; }
    else { const e = o.t - .9, s = e < .15 ? .6 + e / .15 * .4 : o.t > 3.15 ? Math.max(.1, (3.4 - o.t) / .25) : 1; L.gem(x, y, 14 * s, '#c62f48', { glow: .35, rot: o.t * 1.5 }); } });
  const px = cx + Math.cos(pa) * (rr || RR[pr]), py = cy + Math.sin(pa) * (rr || RR[pr]);
  if (tr) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; tr.forEach((p, i) => { const q = i / tr.length; ctx.fillStyle = `rgba(246,227,161,${q * .35})`; circ(ctx, p[0], p[1], 3 + q * 7); ctx.fill(); }); ctx.restore(); }
  if (!dead) { L.glow(px, py, 30, '#f6e3a1', .35); L.sphere(px, py, 10, '#efe6d2', { shadow: false }); } };
M.add({ id: 'orbit', start() { a = 0; ring = 0; ob = []; t = 0; sp = .8; trail = []; ms = 10; rv = RR[0]; rp = 0; BM.clear(); },
  preview(cx, cy, s, tt) { const k = s / 180; ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); scene(0, 0, tt, tt * 1.6, Math.floor(tt / 2.5) % 2, [{ a: 1.2, r: 1, t: 2 }, { a: 3.6, r: 0, t: 2 }, { a: 4.8, r: 1, t: .5 }], null); ctx.restore(); },
  draw(now, dt) { const cx = K.W / 2, cy = K.H / 2 + 10; blit(off('ospace', K.W, K.H, deep), 0, 0, K.W, K.H); motes(now, 18, .6, Math.cos(a || 0) * 14);
    if (M.over()) { scene(cx, cy, t, a, ring, ob, null, true); hud3([['Zeit', t.toFixed(1) + ' s'], ['Punkte', Math.round(t * 10)]]); return; }
    rv += (RR[ring] - rv) * (RED() ? 1 : Math.min(1, dt * 24)); rp = Math.max(0, rp - dt * 4);
    t += dt; a += Math.min(3.6, 2.2 + t * .02) * dt;
    sp -= dt; if (sp <= 0) { let o; do { o = { r: rnd(2), a: rf(0, 6.28), t: 0 }; } while (o.r === ring && M.df(o.a, a) < .9); ob.push(o); sp = Math.max(.45, 1.1 - t * .01); }
    const px = cx + Math.cos(a) * RR[ring], py = cy + Math.sin(a) * RR[ring]; let dead = false;
    for (let i = ob.length - 1; i >= 0; i--) { const o = ob[i]; o.t += dt; const x = cx + Math.cos(o.a) * RR[o.r], y = cy + Math.sin(o.a) * RR[o.r]; if (o.t >= .9 && Math.hypot(x - px, y - py) < 22) dead = true; if (o.t > 3.4) ob.splice(i, 1); }
    trail.push([cx + Math.cos(a) * rv, cy + Math.sin(a) * rv]); if (trail.length > 18) trail.shift();
    scene(cx, cy, t, a, ring, ob, trail, dead, rv);
    if (t >= ms) { pop(ms + ' s', cx, cy - 40, { size: 34 }); FX('shock', cx, cy, { r: 170, ms: 700 }); M.beep(700, 1050, .12, 'sine', .05); ms += 10; }
    hud3([['Zeit', t.toFixed(1) + ' s'], ['Punkte', Math.round(t * 10)]]);
    if (dead) { burst(px, py, { n: 40, speed: 280, life: 1000 }); FX('shock', px, py, { r: 150 }); try { K.fx.flash(.2, 320); } catch (e) {} M.bad(); shake(11, 420); end(t * 10, [t.toFixed(1) + ' s überlebt']); } },
  down(m) { hop(m); }, key(e) { if (!e.repeat && (e.code === 'Space' || e.code.startsWith('Arrow'))) hop(); } }); }

/* =====================================================================  SCHWERKRAFT  */
{ let side, py, ob, dist, speed, sp, roll, mk, flipT, fly, tr = [];
const flip = () => { if (M.over()) return; side = 1 - side; flipT = 0; fly = 1; M.beep(side ? 300 : 600, side ? 600 : 300, .08); FX('haptic', 6); };
const slab = (g, w, h, up) => {
  g.fillStyle = lin(g, 0, 0, 0, h, up ? [[0, '#6f6656'], [.7, '#c9bfa8'], [1, '#efe8d8']] : [[0, '#efe8d8'], [.3, '#c9bfa8'], [1, '#4a4336']]); g.fillRect(0, 0, w, h);
  const r = seeded(up ? 5 : 9); g.strokeStyle = 'rgba(110,90,60,.35)'; for (let k = 0; k < 10; k++) { g.globalAlpha = .2 + r() * .4; g.lineWidth = .5 + r(); g.beginPath(); let x = r() * w, y = r() * h, an = r() * TAU; g.moveTo(x, y); for (let i = 0; i < 24; i++) { an += (r() - .5) * .9; x += Math.cos(an) * 26; y += Math.sin(an) * 6; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = up ? lin(g, 0, 0, 0, h, [[0, 'rgba(0,0,0,.65)'], [1, 'rgba(0,0,0,0)']]) : lin(g, 0, 0, 0, h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.7)']]); g.fillRect(0, 0, w, h); };
const wall = (g, w, h) => { g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#0d0b09'], [.5, '#1c1813'], [1, '#0d0b09']]); g.fillRect(0, 0, w, h);
  g.fillStyle = rad(g, w / 2, h / 2, 0, w / 2, h / 2, w * .6, [[0, 'rgba(212,160,70,.10)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(0, 0, w, h); };
const column = (x, yC, yF, k) => { const cw = 34 * k, top = yC + 6, bot = yF - 6; ctx.fillStyle = lin(ctx, x - cw / 2, 0, x + cw / 2, 0, [[0, 'rgba(30,26,20,.9)'], [.35, 'rgba(70,60,44,.9)'], [.6, 'rgba(40,34,26,.9)'], [1, 'rgba(15,13,10,.9)']]); ctx.fillRect(x - cw / 2, top + 10, cw, bot - top - 20);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < 4; i++) ctx.fillRect(x - cw / 2 + i * cw / 4 - 1, top + 12, 2, bot - top - 24);
  ctx.fillStyle = lin(ctx, 0, top, 0, top + 10, [[0, 'rgba(246,227,161,.55)'], [1, 'rgba(156,122,36,.5)']]); ctx.fillRect(x - cw / 2 - 5, top, cw + 10, 10); ctx.fillRect(x - cw / 2 - 5, bot - 10, cw + 10, 10); };
const scene = (W, H, d, spd, pyy, obs, rl, sd) => { const yF = H * .78, yC = H * .22;
  blit(off('gwall', W, yF - yC, wall), 0, yC, W, yF - yC);
  for (let i = -1; i < W / 160 + 2; i++) { const x = i * 160 - (d * .35) % 160; column(x, yC, yF, .8); }
  for (let i = -1; i < W / 300 + 2; i++) { const x = i * 300 - (d * .6) % 300 + 150, yy = (yC + yF) / 2; L.glow(x, yy, 60, '#f5c45a', .07); }
  blit(off('gfloor', W, H - yF, (g, w, h) => slab(g, w, h, false)), 0, yF, W, H - yF);
  blit(off('gceil', W, yC, (g, w, h) => slab(g, w, h, true)), 0, 0, W, yC);
  ctx.strokeStyle = 'rgba(60,50,35,.45)'; ctx.lineWidth = 1.2; for (let i = -1; i < W / 90 + 3; i++) { const x = i * 90 - d % 90; ctx.beginPath(); ctx.moveTo(x, yF); ctx.lineTo(x + (x - W / 2) * .7, H); ctx.moveTo(x, yC); ctx.lineTo(x + (x - W / 2) * .7, 0); ctx.stroke(); }
  ctx.fillStyle = lin(ctx, 0, yF - 3, 0, yF + 5, [[0, GOLDL], [.5, GOLD], [1, GOLDD]]); ctx.fillRect(0, yF - 2, W, 6);
  ctx.fillStyle = lin(ctx, 0, yC - 4, 0, yC + 2, [[0, GOLDD], [.5, GOLD], [1, GOLDL]]); ctx.fillRect(0, yC - 4, W, 6);
  if (!RED() && spd > 330) { const q = (spd - 330) / 210; ctx.strokeStyle = `rgba(246,227,161,${.08 + q * .12})`; ctx.lineWidth = 1; for (let i = 0; i < 9; i++) { const y = yC + 20 + ((i * 53.7) % (yF - yC - 40)), x = W - ((d * 1.6 + i * 211) % (W + 200)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 60 + q * 80, y); ctx.stroke(); } }
  obs.forEach(o => { const y = o.s ? yC : yF - o.h; L.block(o.x, y, o.w, o.h, '#c62f48', { depth: 6, r: 4 }); ctx.fillStyle = lin(ctx, o.x, 0, o.x + o.w, 0, [[0, GOLDL], [.5, GOLD], [1, GOLDD]]); if (o.s) ctx.fillRect(o.x - 2, y + o.h - 2, o.w + 4, 6); else ctx.fillRect(o.x - 2, y - 2, o.w + 4, 6); L.gem(o.x + o.w / 2, y + o.h / 2, Math.min(7, o.w * .22), '#f6e3a1', { shadow: false, sparkle: false }); });
  if (pyy != null) { const onF = !sd, sy = onF ? yF + 2 : yC - 2, dd = Math.abs(pyy - (onF ? yF - 16 : yC + 16)); L.shadow(100, sy, 16 + dd * .05, 4, clamp(.55 - dd * .004, .08, .55));
    if (obs === ob && !RED()) { ctx.fillStyle = GOLDL; tr.forEach((y, i) => { ctx.globalAlpha = .2 * (1 - i / tr.length); circ(ctx, 100 - i * spd * .012, y, 12 - i * .8); ctx.fill(); }); ctx.globalAlpha = 1; }
    const sv = RED() ? 0 : Math.sin(clamp(dd / (yF - yC - 32), 0, 1) * Math.PI) * .3; ctx.save(); ctx.translate(100, pyy); ctx.scale(1 - sv * .5, 1 + sv); ctx.translate(-100, -pyy);
    L.glow(100, pyy, 34, '#f6e3a1', .18); L.sphere(100, pyy, 14, '#efe6d2', { shadow: false });
    ctx.save(); circ(ctx, 100, pyy, 14); ctx.clip(); ctx.strokeStyle = 'rgba(212,175,55,.8)'; ctx.lineWidth = 2.5; const ph = (rl % TAU); ctx.beginPath(); ctx.ellipse(100, pyy, Math.abs(Math.cos(ph)) * 14, 14, 0, 0, TAU); ctx.stroke(); ctx.restore(); ctx.restore(); } };
M.add({ id: 'gravity', start() { side = 0; py = K.H * .78 - 16; ob = []; dist = 0; speed = 280; sp = 1; roll = 0; mk = 100; flipT = 1; fly = 0; tr = []; BM.clear(); },
  preview(cx, cy, s, tt) { const w = Math.min(s * 2.6, K.W - 40), h = s * 1.5; ctx.save(); rrp(ctx, cx - w / 2, cy - h / 2, w, h, 16); ctx.clip(); ctx.translate(cx - w / 2, cy - h / 2); const k = h / 640; ctx.scale(k, k); const W = w / k; scene(W, 640, tt * 300, 300, 640 * .78 - 16, [{ x: W * .55 - (tt * 300 % 600), s: 0, w: 30, h: 70 }, { x: W * .55 + 300 - (tt * 300 % 600), s: 1, w: 30, h: 60 }, { x: W * .55 + 600 - (tt * 300 % 600), s: 0, w: 30, h: 60 }], tt * 20, 0); ctx.restore(); ctx.strokeStyle = 'rgba(212,175,55,.7)'; ctx.lineWidth = 2; rrp(ctx, cx - w / 2, cy - h / 2, w, h, 16); ctx.stroke(); },
  draw(now, dt) { const yF = K.H * .78, yC = K.H * .22; L.room();
    if (M.over()) { scene(K.W, K.H, dist, 0, null, ob, roll, side); hud3([['Strecke', Math.floor(dist / 10) + ' m'], ['Tempo', Math.round(speed / 28) + '×']]); return; }
    speed = Math.min(540, 280 + dist * .03); dist += speed * dt; roll += speed * dt / 14; flipT += dt; const ty = side ? yC + 16 : yF - 16; py += Math.max(-1500 * dt, Math.min(1500 * dt, ty - py)); tr.unshift(py); if (tr.length > 12) tr.pop(); if (fly && Math.abs(ty - py) < 1) { fly = 0; M.beep(150, 110, .05, 'triangle', .05); burst(100, side ? yC : yF, { n: 8, speed: 110, life: 420, size: .5, dir: side ? Math.PI / 2 : -Math.PI / 2, spread: 2.8, gravity: side ? -60 : 120, kinds: [1] }); shake(2, 90); }
    sp -= dt; if (sp <= 0) { ob.push({ x: K.W + 20, s: rnd(2), w: rf(24, 36), h: rf(44, 78) }); sp = rf(.9, 1.5) * 300 / speed; }
    let dead = false;
    for (let i = ob.length - 1; i >= 0; i--) { const o = ob[i]; o.x -= speed * dt; const y = o.s ? yC : yF - o.h; if (crect(100, py, 13, o.x, y, o.w, o.h)) dead = true; if (!o.p && o.x + o.w < 86) { o.p = 1; if (o.s !== side && fly === 0 && flipT < .32) { pop('Knapp!', 110, K.H * .5 - 20, { size: 20 }); M.beep(900, 1300, .06, 'sine', .035); } } if (o.x < -60) ob.splice(i, 1); }
    if (flipT < .2 && !RED()) burst(100, py, { n: 1, speed: 30, life: 380, size: .4, gravity: 0, kinds: [2] });
    scene(K.W, K.H, dist, speed, py, ob, roll, side);
    if (dist / 10 >= mk) { pop(mk + ' m', K.W / 2, K.H * .5, { size: 36 }); M.beep(700, 1050, .12, 'sine', .05); mk += 100; }
    hud3([['Strecke', Math.floor(dist / 10) + ' m'], ['Tempo', Math.round(speed / 28) + '×']]); if (dead) { burst(100, py, { n: 40, speed: 300, life: 1000 }); FX('shock', 100, py, { r: 150 }); try { K.fx.flash(.2, 320); } catch (e) {} M.bad(); shake(11, 420); end(dist / 10, [Math.floor(dist / 10) + ' Meter']); } },
  down: flip, key(e) { if (!e.repeat && (e.code === 'Space' || e.code.startsWith('Arrow'))) flip(); } }); }

/* =====================================================================  RHYTHMUS  */
{ let notes, t, sc, combo, best, fl, lastT, er = [0, 0, 0, 0], pf = 0, cT = -1e9; const TOUCH = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches), LK = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], KL = ['D', 'F', 'J', 'K'], LC = ['#c62f48', '#e09a2b', '#2f6fd0', '#8b5bd6'];
const geo = () => { const w = Math.min(K.W - 30, 440), x0 = (K.W - w) / 2; return { w, x0, lw: w / 4, hy: K.H - 110 }; };
const tap = l => { if (M.over()) return; fl[l] = .15; const n = notes.find(n => !n.d && n.l === l && Math.abs(n.t - t) < .24); if (!n) { if (combo > 4) pop('Serie weg', K.W / 2, K.H * .38, { size: 18, color: '#e0566a' }); combo = 0; er[l] = .22; M.beep(150, 110, .07, 'triangle', .05); return; } n.d = 1; const p = Math.abs(n.t - t) < .09; if (p) pf++; cT = K.frameNow; combo++; best = Math.max(best, combo); sc += 10 + (p ? 5 : 0) + Math.min(combo, 20); M.beep(p ? 880 : 660, p ? 1000 : 700, .06);
  const g = geo(), x = g.x0 + (l + .5) * g.lw; burst(x, g.hy, { n: p ? 12 : 6, speed: p ? 200 : 120, life: 600, size: .7, dir: -Math.PI / 2, spread: 1.8, gravity: 200 }); FX('shock', x, g.hy, { r: p ? 74 : 46, ms: 320, w: p ? 8 : 5 }); FX('haptic', p ? 10 : 6); pop(p ? 'Perfekt' : 'Gut', x, g.hy - 40, { size: p ? 20 : 16, color: p ? GOLDL : '#efe6d2', ms: 600, rise: 30 });
  if (combo % 10 === 0) { pop(combo + 'er Serie', K.W / 2, K.H * .38, { size: 28 }); shake(3, 180); } };
const scene = (g, top, tt, nts, fls, demo) => { const W = K.W, cx = W / 2, by = g.hy + 30, tw = g.w * .5;
  ctx.save(); ctx.fillStyle = lin(ctx, 0, top, 0, by, [[0, '#0a0908'], [.6, '#1d1a15'], [1, '#2a251d']]); ctx.beginPath(); ctx.moveTo(cx - tw / 2 - 8, top - 20); ctx.lineTo(cx + tw / 2 + 8, top - 20); ctx.lineTo(cx + g.w / 2 + 14, by + 30); ctx.lineTo(cx - g.w / 2 - 14, by + 30); ctx.closePath(); ctx.fill();
  ctx.clip(); const per = .45, ph = (tt % per) / per;
  for (let i = 0; i < 6; i++) { const f = (i + ph) / 5.2; if (f > 1.15) continue; const y = top + (g.hy - top) * f, h = g.w / 2 * (.5 + .5 * f); ctx.fillStyle = `rgba(212,175,55,${.05 + f * .1})`; ctx.fillRect(cx - h, y, h * 2, 1 + f * 1.5); }
  for (let l = 0; l < 4; l++) { if (fls[l] > 0) { const a = fls[l] / .15; ctx.fillStyle = lin(ctx, 0, top, 0, g.hy, [[0, 'rgba(0,0,0,0)'], [1, SH(LC[l], 1.2, .35 * a)]]); ctx.beginPath(); const x0t = cx - tw / 2 + l * tw / 4, x0b = cx - g.w / 2 + l * g.lw; ctx.moveTo(x0t, top - 20); ctx.lineTo(x0t + tw / 4, top - 20); ctx.lineTo(x0b + g.lw, g.hy); ctx.lineTo(x0b, g.hy); ctx.fill(); } }
  ctx.restore();
  for (let l = 0; l <= 4; l++) { const xt = cx - tw / 2 + l * tw / 4, xb = cx - g.w / 2 + l * g.lw, edge = l === 0 || l === 4, k = (by + 30 - (top - 20)) / (g.hy - (top - 20)); ctx.strokeStyle = edge ? GOLD : 'rgba(212,175,55,.28)'; ctx.lineWidth = edge ? 3 : 1; ctx.beginPath(); ctx.moveTo(xt, top - 20); ctx.lineTo(xt + (xb - xt) * k, by + 30); ctx.stroke(); }
  L.beam(cx - g.w / 2, g.hy, cx + g.w / 2, g.hy, '#f6e3a1', 2);
  nts.forEach(n => { if (n.d) return; const y = top + (tt - (n.t - 1.6)) / 1.6 * (g.hy - top); if (y < top - 20 || y > by + 20) return; const f = clamp((y - (top - 20)) / (g.hy - (top - 20)), 0, 1.2), half = tw / 2 + (g.w / 2 - tw / 2) * f, lw = half / 2, x = cx - half + (n.l + .5) * lw, w = lw - 10 * (.5 + .5 * f), h = 12 + 14 * f, col = LC[n.l];
    if (Math.abs(n.t - tt) < .24) L.glow(x, y, w * .8, col, .35); L.tile(x - w / 2, y - h / 2, w, h, col, { depth: 3 + f * 4, r: 6 }); L.gem(x, y - 1, Math.min(6, h * .3), '#f6e3a1', { shadow: false, sparkle: false }); });
  for (let l = 0; l < 4; l++) { const e = demo ? 0 : er[l] / .22, x = g.x0 + l * g.lw + 5 + (e > 0 && !RED() ? Math.sin(e * 22) * 4 * e : 0), w = g.lw - 10, pr = fls[l] / .15, col = e > 0 ? '#5a4a44' : LC[l]; L.block(x, g.hy + 10 + pr * 4, w, 36, pr > 0 ? SH(col, 1.15) : SH(col, .55), { depth: 10 - pr * 6, r: 10, glow: pr > 0 ? .6 : 0 });
    if (!demo && !TOUCH) { ctx.fillStyle = 'rgba(255,248,230,.85)'; ctx.font = `600 15px ${K.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(KL[l], x + w / 2, g.hy + 28 + pr * 4); } } };
M.add({ id: 'rhythm', start() { notes = []; let pl = -1; for (let i = 0; i < 48; i++) { let l; do { l = rnd(4); } while (l === pl && Math.random() < .6); pl = l; notes.push({ l, t: 1.8 + i * .45, d: 0 }); } lastT = notes[47].t + .6; t = 0; sc = 0; combo = 0; best = 0; fl = [0, 0, 0, 0]; er = [0, 0, 0, 0]; pf = 0; BM.clear(); },
  preview(cx, cy, s, tt) { const g0 = geo(), k = s * 2 / 420; ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-K.W / 2, -120); const g = Object.assign(g0, { hy: 220 }), dn = []; for (let i = 0; i < 14; i++) dn.push({ l: (i * 7 + (i >> 1)) % 4, t: i * .45, d: 0 }); const ft = tt % (12 * .45), f = [0, 0, 0, 0]; f[dn[Math.round(ft / .45) % 14].l] = (ft % .45) < .12 ? .14 : 0; scene(g, -20, ft, dn, f, true); ctx.restore(); },
  draw(now, dt) { const g = geo(), top = 90; L.room(); motes(now, 18, .6); { const bt = RED() ? 0 : Math.pow(1 - ((t / .45) % 1), 3); L.glow(K.W / 2, g.hy, g.w * .7, '#f5c45a', .07 + .1 * bt); }
    if (!M.over()) { t += dt; for (let l = 0; l < 4; l++) { fl[l] = Math.max(0, fl[l] - dt); er[l] = Math.max(0, er[l] - dt); }
      notes.forEach(n => { if (n.d) return; if (t > n.t + .24) { n.d = 2; combo = 0; pop('Verpasst', g.x0 + (n.l + .5) * g.lw, g.hy - 30, { size: 14, color: '#e0566a', ms: 500, rise: 20 }); } }); }
    scene(g, top, t, notes, fl, false);
    const done = notes.filter(n => n.d).length; bar(K.W / 2 - g.w / 2, 62, g.w, 6, done / notes.length, GOLD);
    if (combo > 2) { const q = RED() ? 0 : Math.max(0, 1 - (now - cT) / 200); ctx.save(); ctx.translate(K.W / 2, top + 44); ctx.scale(1 + .35 * q, 1 + .35 * q); L.text(combo + '×', 0, 0, 34 + Math.min(14, combo * .4), GOLDL, { weight: 400 }); ctx.restore(); }
    hud3([['Punkte', sc], ['Serie', combo]]); if (!M.over() && t > lastT) { try { K.fx.celebrate(false); } catch (e) {} end(sc, ['Beste Serie: ' + best, 'Perfekt: ' + pf + ' von 48']); } },
  down(m) { const g = geo(), l = Math.floor((m.x - g.x0) / g.lw); if (l >= 0 && l < 4) tap(l); }, key(e) { const l = LK.indexOf(e.code); if (l >= 0 && !e.repeat) tap(l); } }); }

/* =====================================================================  MESSERWURF  */
{ let rot, kn, sc, lvl, need, dirn, kick, t, fly, fall, rdy, deb = [], born = -1e9, hitT = -1e9;
const lay = () => { kn = []; const n = Math.min(5, 1 + lvl); for (let i = 0; i < n; i++) kn.push(i * 6.2832 / n + rf(-.15, .15)); need = 5 + lvl; dirn = lvl % 2 ? -1 : 1; };
const DR = () => Math.min(108, K.W * .24, K.H * .16);
const toss = () => { if (M.over()) return; const rel = Math.PI / 2 - rot, cx = K.W / 2, cy = K.H * .36 + kick * .4, R = DR();
  if (kn.some(k => M.df(rel, k) < .24)) { fall = { x: cx, y: cy + R + 20, vx: rf(-160, 160), vy: 120, a: -Math.PI / 2, va: rf(-14, 14) }; burst(cx, cy + R, { n: 16, speed: 200, life: 600, size: .6, kinds: [2, 3] }); shake(10, 360); M.bad(); end(sc, [sc + ' Messer getroffen']); return; }
  kn.push(rel); sc++; need--; kick = 14; fly = .1; rdy = 0; hitT = K.frameNow + 90; FX('haptic', 10); shake(2, 100); M.beep(220, 120, .08, 'square', .05); burst(cx, cy + R, { n: 7, speed: 120, life: 500, size: .5, dir: Math.PI / 2, spread: 2.4, gravity: 300, kinds: [0, 1] });
  if (need <= 0) { if (!RED()) { for (let i = 0; i < 7; i++) { const an = i / 7 * TAU + rot; deb.push({ w: R * .9, x: cx, y: cy, a: an, vx: Math.cos(an) * rf(140, 260), vy: Math.sin(an) * rf(140, 260) - 170, r: 0, vr: rf(-5, 5), l: 0 }); } kn.forEach(k => { const an = k + rot; deb.push({ k: 1, x: cx + Math.cos(an) * R, y: cy + Math.sin(an) * R, a: an, vx: Math.cos(an) * rf(200, 380), vy: Math.sin(an) * rf(200, 380) - 160, r: 0, vr: rf(-11, 11), l: 0 }); }); } born = K.frameNow + 120; lvl++; burst(cx, cy, { n: 40, speed: 320, life: 1000 }); FX('shock', cx, cy, { r: R * 2, ms: 640 }); FX('punch', .04, 280, cx, cy); shake(7, 300); pop('Stufe ' + (lvl + 1), cx, cy - R - 50, { size: 34 }); try { K.fx.flash(.12, 300); } catch (e) {} lay(); M.beep(600, 1000, .15); } };
const disc = (g, S) => { const R = S / 2, c = R, rim = R * .1, wr = R - rim;
  g.fillStyle = rad(g, c - R * .2, c - R * .25, 0, c, c, wr, [[0, '#b07a45'], [.5, '#8a5a30'], [1, '#5a3618']]); circ(g, c, c, wr); g.fill();
  const r = seeded(21); g.save(); circ(g, c, c, wr); g.clip();
  for (let i = 0; i < 26; i++) { const rr = wr * (i / 26) + r() * 2; g.strokeStyle = `rgba(${i % 3 ? '60,34,14' : '200,150,95'},${.15 + r() * .25})`; g.lineWidth = .6 + r() * 1.6; g.beginPath(); for (let k = 0; k <= 64; k++) { const an = k / 64 * TAU, w = rr + Math.sin(an * 3 + i) * 1.5 + Math.sin(an * 7 + i * 2) * .8; k ? g.lineTo(c + Math.cos(an) * w, c + Math.sin(an) * w) : g.moveTo(c + Math.cos(an) * w, c + Math.sin(an) * w); } g.stroke(); }
  for (let i = 0; i < 7; i++) { const an = r() * TAU, l = wr * (.3 + r() * .5); g.strokeStyle = 'rgba(40,20,8,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(c + Math.cos(an) * (wr - l), c + Math.sin(an) * (wr - l)); g.lineTo(c + Math.cos(an + .03) * wr, c + Math.sin(an + .03) * wr); g.stroke(); }
  g.fillStyle = 'rgba(30,15,5,.35)'; for (let i = 0; i < 90; i++) { const an = r() * TAU, d = r() * wr; g.fillRect(c + Math.cos(an) * d, c + Math.sin(an) * d, 1.5, 1.5); }
  g.restore();
  g.lineWidth = rim; g.strokeStyle = GOLDG(g, 0, 0, S, S); circ(g, c, c, R - rim / 2); g.stroke();
  g.lineWidth = 1; g.strokeStyle = 'rgba(255,244,210,.7)'; circ(g, c, c, R - .7); g.stroke(); g.strokeStyle = 'rgba(60,40,10,.8)'; circ(g, c, c, wr); g.stroke();
  for (let i = 0; i < 12; i++) { const an = i / 12 * TAU, x = c + Math.cos(an) * (R - rim / 2), y = c + Math.sin(an) * (R - rim / 2); g.fillStyle = rad(g, x - 1, y - 1, 0, x, y, rim * .32, [[0, '#fff3c4'], [.6, '#b8902e'], [1, '#5a420e']]); circ(g, x, y, rim * .3); g.fill(); } };
/* Messer entlang +x: Spitze bei 0, Länge 62 */
const knife = (k = 1, gl = 0) => { ctx.save(); ctx.scale(k, k); blit(off('knifeS', 76, 28, g => { g.translate(4, 14); knifeD(g); }), -4, -14, 76, 28);
  if (gl) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(246,227,161,${gl})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, -5); ctx.stroke(); }
  ctx.restore(); };
const knifeD = ctx => {
  ctx.fillStyle = lin(ctx, 0, -6, 0, 6, [[0, '#ffffff'], [.35, '#cfd3d8'], [.55, '#8b9097'], [1, '#e6e8ea']]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -6, 30, -5.5); ctx.lineTo(30, 4); ctx.lineTo(10, 3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(4, -1.6); ctx.quadraticCurveTo(14, -4.5, 29, -4.4); ctx.stroke();
  ctx.fillStyle = lin(ctx, 0, -9, 0, 9, [[0, '#fff1c2'], [.5, '#c9a24a'], [1, '#6b4e16']]); rrp(ctx, 29, -9, 5, 18, 2); ctx.fill();
  ctx.fillStyle = lin(ctx, 0, -5, 0, 5, [[0, '#3a332a'], [.4, '#1a1612'], [1, '#050403']]); rrp(ctx, 34, -4.5, 24, 9, 4); ctx.fill();
  ctx.fillStyle = GOLD; ctx.fillRect(40, -4.5, 2, 9); ctx.fillRect(50, -4.5, 2, 9);
  ctx.fillStyle = rad(ctx, 59, -2, 0, 60, 0, 5, [[0, '#fff3c4'], [.6, GOLD], [1, '#6b4e16']]); circ(ctx, 60, 0, 4.5); ctx.fill(); };
const scene = (cx, cy, R, rt, kns, ky, nd, tt) => { const S = R * 2, bz = RED() || kns !== kn ? 1 : back((K.frameNow - born) / 380), wa = (K.frameNow - hitT) / 420, wob = RED() || kns !== kn || wa < 0 || wa > 1 ? 0 : Math.sin(wa * 34) * .16 * (1 - wa) * (1 - wa);
  ctx.save(); if (bz !== 1) { const z = Math.max(.001, bz); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); }
  L.shadow(cx + 6, cy + R + 14, R * .9, R * .14, .5);
  ctx.fillStyle = '#2a1708'; circ(ctx, cx, cy + R * .07, R); ctx.fill();
  kns.forEach(k => { const an = k + rt; ctx.save(); ctx.translate(cx + Math.cos(an) * (R - 14) + 4, cy + Math.sin(an) * (R - 14) + 6); ctx.rotate(an); ctx.globalAlpha = .35; ctx.fillStyle = '#000'; rrp(ctx, 14, -4, 46, 8, 4); ctx.fill(); ctx.restore(); });
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rt); blit(off('kdisc', S, S, disc), -R, -R, S, S); ctx.restore();
  ctx.fillStyle = rad(ctx, cx - R * .3, cy - R * .4, 0, cx, cy, R, [[0, 'rgba(255,230,180,.16)'], [.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]); circ(ctx, cx, cy, R); ctx.fill();
  L.sphere(cx, cy, R * .13, '#d4af37', { shadow: false });
  kns.forEach((k, i) => { const an = k + rt; if (i === kns.length - 1 && fly > 0 && kns === kn) return; ctx.save(); ctx.translate(cx + Math.cos(an) * (R - 14), cy + Math.sin(an) * (R - 14)); ctx.rotate(an + (i === kns.length - 1 ? wob : 0)); knife(1); ctx.restore(); }); ctx.restore();
  if (ky != null) { ctx.save(); ctx.translate(cx, ky); ctx.rotate(Math.PI / 2); knife(1, RED() ? 0 : (.3 + .3 * Math.sin(tt * 4))); ctx.restore(); }
  for (let i = 0; i < nd; i++) { const x = cx - nd * 11 + i * 22 + 11; ctx.save(); ctx.translate(x, K.H - 70); ctx.rotate(Math.PI / 2); ctx.globalAlpha = i === 0 ? 1 : .7; knife(.42); ctx.restore(); } };
M.add({ id: 'knife', start() { rot = 0; sc = 0; lvl = 0; kick = 0; t = 0; fly = 0; fall = null; rdy = 1; deb = []; born = hitT = -1e9; BM.clear(); lay(); },
  preview(cx, cy, s, tt) { scene(cx, cy - s * .05, s * .62, tt * 1.4, [0, 1.3, 2.5, 3.7, 5], null, 0, tt); },
  draw(now, dt) { const R = DR(), cx = K.W / 2; L.room(); motes(now, 16, .6);
    if (!M.over()) { t += dt; rot += dirn * (1.5 + lvl * .25 + Math.sin(t * 1.3) * .5) * dt; }
    kick = Math.max(0, kick - 50 * dt); fly = Math.max(0, fly - dt); rdy = Math.min(1, rdy + dt * 6);
    const cy = K.H * .36 + kick * .4, ky = K.H - 150 + (1 - rdy) * (1 - rdy) * 70;
    L.glow(cx, cy, R * 2.4, '#f5c45a', .08);
    scene(cx, cy, R, rot, kn, M.over() || fly > 0 ? null : ky, M.over() ? 0 : need, t);
    if (fly > 0) { const q = 1 - fly / .1, y = (K.H - 150) + (cy + R - (K.H - 150)) * q; L.beam(cx, K.H - 150, cx, y, '#f6e3a1', 3); ctx.save(); ctx.translate(cx, y); ctx.rotate(Math.PI / 2); knife(1); ctx.restore(); }
    for (let i = deb.length - 1; i >= 0; i--) { const d = deb[i]; d.l += dt; d.vy += 1100 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.vr * dt; if (d.y > K.H + 120) { deb.splice(i, 1); continue; } ctx.save(); ctx.globalAlpha = clamp(1.6 - d.l * 1.3, 0, 1); ctx.translate(d.x, d.y); ctx.rotate(d.a + d.r); if (d.k) knife(1); else { ctx.fillStyle = '#7a4c28'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, d.w, -.42, .42); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, d.w, -.42, .42); ctx.stroke(); } ctx.restore(); }
    if (fall) { fall.vy += 1200 * dt; fall.x += fall.vx * dt; fall.y += fall.vy * dt; fall.a += fall.va * dt; if (fall.y < K.H + 80) { ctx.save(); ctx.translate(fall.x, fall.y); ctx.rotate(fall.a); knife(1); ctx.restore(); } }
    hud3([['Treffer', sc], ['Stufe', lvl + 1]]); },
  down: toss, key(e) { if (!e.repeat && (e.code === 'Space' || e.code === 'ArrowUp')) toss(); } }); }

/* =====================================================================  KLICKTEMPO  */
{ let sc, tm, run, pulse, hist, heat = 0; const BR = () => Math.min(142, K.W * .315, K.H * .2);
const tap = () => { if (M.over()) return; if (!run) { run = true; tm = 10; } sc++; pulse = .12; hist.push(performance.now()); M.beep(500, 600, .03, 'sine', .03); const cx = K.W / 2, cy = K.H / 2 + 10; try { K.fx.ripple(cx, cy, BR() * 1.4); } catch (e) {} FX('haptic', 5); burst(cx + rf(-60, 60), cy - 24, { n: 2, speed: 210, life: 520, size: .6, dir: -Math.PI / 2, spread: 1.8, kinds: [1, 2] }); if (sc % 10 === 0) { burst(cx, cy - 20, { n: 18, speed: 260, life: 800, dir: -Math.PI / 2, spread: 2.4 }); FX('shock', cx, cy, { r: BR() * 1.9, ms: 420 }); serB(Math.min(12, sc / 10 + 1)); pop(sc, cx + rf(-60, 60), cy - BR() - 60, { size: 34 }); } };
const button = (cx, cy, R, press, label, sub, fr) => { const th = 22, dz = press * 14;
  L.shadow(cx, cy + R * .55 + th, R * 1.25, R * .28, .6);
  ctx.fillStyle = '#3a2a0c'; ctx.beginPath(); ctx.ellipse(cx, cy + th + 12, R * 1.22, R * .62 + 6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = GOLDG(ctx, cx - R, cy - R, cx + R, cy + R); ctx.beginPath(); ctx.ellipse(cx, cy + th, R * 1.22, R * .62, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#0b0a09'; ctx.beginPath(); ctx.ellipse(cx, cy + th - 2, R * 1.06, R * .53, 0, 0, TAU); ctx.fill();
  if (fr != null) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(246,227,161,.85)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(cx, cy + th, R * 1.14, R * .575, 0, -Math.PI / 2, -Math.PI / 2 + TAU * fr); ctx.stroke(); ctx.restore(); }
  const top = cy - th + dz, col = '#c62f48';
  ctx.fillStyle = lin(ctx, cx - R, 0, cx + R, 0, [[0, SH(col, .35)], [.3, SH(col, .9)], [.5, SH(col, 1.15)], [.75, SH(col, .7)], [1, SH(col, .3)]]);
  ctx.beginPath(); ctx.ellipse(cx, cy + th - 4, R, R * .5, 0, 0, Math.PI); ctx.lineTo(cx - R, top); ctx.ellipse(cx, top, R, R * .5, 0, Math.PI, 0, true); ctx.closePath(); ctx.fill();
  ctx.fillStyle = rad(ctx, cx - R * .3, top - R * .2, 0, cx, top, R, [[0, SH(col, 1.6)], [.45, SH(col, 1.05)], [1, SH(col, .6)]]); ctx.beginPath(); ctx.ellipse(cx, top, R, R * .5, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = GOLDL; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(cx, top, R * .86, R * .43, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, top, R * .98, R * .49, 0, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
  if (press > 0) L.glow(cx, top, R * 1.3, '#e0566a', press * .5);
  ctx.save(); ctx.translate(cx, top); ctx.scale(1, .55); L.text(label, 0, 0, (label.length > 3 ? 40 : 72) * R / 100, GOLDL, { weight: 400 }); ctx.restore();
  if (sub) { ctx.fillStyle = 'rgba(246,227,161,.75)'; ctx.font = `600 12px ${K.FONT}`; ctx.textAlign = 'center'; ctx.fillText(sub, cx, top + R * .32); } };
M.add({ id: 'cps', start() { sc = 0; tm = 10; run = false; pulse = 0; hist = []; heat = 0; tk = 99; BM.clear(); },
  preview(cx, cy, s, tt) { const p = (tt * 3) % 1 < .25 ? 1 : 0; button(cx, cy - s * .1, s * .62, p, String(Math.floor(tt * 6) % 100), null, (tt / 6) % 1); },
  draw(now, dt) { const cx = K.W / 2, cy = K.H / 2 + 10, sw = Math.min(K.W - 24, 560), sh = Math.min(K.H - 110, 620), R = BR(); L.room(); const st = L.stage({ mat: 'velvet', x: cx - sw / 2, y: cy - sh / 2 + 24, w: sw, h: sh }); motes(now, 16, .6);
    if (run && !M.over()) tm -= dt; pulse = Math.max(0, pulse - dt);
    const nowp = performance.now(); while (hist.length && nowp - hist[0] > 1000) hist.shift(); heat += (clamp(hist.length / 11, 0, 1) - heat) * Math.min(1, dt * 5); if (run && !M.over()) tickT(tm);
    L.glow(cx, cy, R * (1.7 + heat * .5), '#f5c45a', .08 + heat * .3);
    button(cx, cy - 6, R, pulse / .12, run ? String(sc) : 'Tippen', run ? 'TIPPER' : '', run ? Math.max(0, tm) / 10 : null);
    { const bw = Math.min(260, st.w - 60), by = st.y + st.h - 92; for (let i = 0; i < 12; i++) { const on = heat * 12 > i; ctx.fillStyle = on ? (i > 8 ? '#e0566a' : i > 5 ? '#f5c45a' : '#d4af37') : 'rgba(0,0,0,.4)'; rrp(ctx, cx - bw / 2 + i * bw / 12 + 2, by - (on ? 3 : 0), bw / 12 - 4, on ? 13 : 9, 3); ctx.fill(); } }
    L.plate(cx - 120, st.y + st.h - 62, 240, 40, { label: run ? hist.length + ' pro Sekunde' : 'Tippe so schnell du kannst', size: 15, serif: true });
    hud3([['Zeit', run ? Math.max(0, tm).toFixed(1) + ' s' : '10 s'], ['Tipper', sc]]); if (run && tm <= 0 && !M.over()) { pop('Zeit!', cx, cy - R - 50, { size: 44 }); M.beep(880, 440, .3, 'triangle', .06); } if (run && tm <= 0) end(sc, [(sc / 10).toFixed(1) + ' Tipper pro Sekunde']); },
  down() { tap(); }, key(e) { if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.code.startsWith('Meta') && !e.code.startsWith('Shift') && !e.code.startsWith('Alt') && !e.code.startsWith('Control')) tap(); } }); }

/* =====================================================================  ZIELÜBUNG  */
{ let tg, sc, tm, holes, brk = [], ser = 0;
const nt = () => { const r = Math.max(18, 38 - sc * .6); tg = { x: rf(r + 20, K.W - r - 20), y: rf(110, K.H - r - 30), r, t: 0 }; };
const target = (x, y, r, age) => { const q = RED() ? 1 : clamp(age / .18, 0, 1), sx = Math.sin(q * Math.PI / 2), th = r * .16;
  L.shadow(x + r * .25, y + r * 1.05, r * .9, r * .22, .45 * q);
  ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(.05, sx), 1);
  ctx.fillStyle = '#5a420e'; circ(ctx, th * .5, th, r); ctx.fill();
  ctx.fillStyle = GOLDG(ctx, -r, -r, r, r); circ(ctx, 0, 0, r); ctx.fill();
  const rings = [[.9, '#f4ecd8'], [.72, '#c62f48'], [.54, '#f4ecd8'], [.36, '#c62f48'], [.18, '#f6e3a1']];
  rings.forEach(([f, c]) => { ctx.fillStyle = rad(ctx, -r * f * .3, -r * f * .35, 0, 0, 0, r * f, [[0, SH(c, 1.15)], [1, SH(c, .85)]]); circ(ctx, 0, 0, r * f); ctx.fill(); });
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; rings.forEach(([f]) => { circ(ctx, 0, 0, r * f); ctx.stroke(); });
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-r * .3, -r * .42, r * .45, r * .22, -.5, 0, TAU); ctx.fill();
  ctx.restore(); };
const cross = (x, y) => { ctx.strokeStyle = 'rgba(246,227,161,.9)'; ctx.lineWidth = 1.6; circ(ctx, x, y, 12); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x - 6, y); ctx.moveTo(x + 6, y); ctx.lineTo(x + 20, y); ctx.moveTo(x, y - 20); ctx.lineTo(x, y - 6); ctx.moveTo(x, y + 6); ctx.lineTo(x, y + 20); ctx.stroke(); };
M.add({ id: 'aim', start() { sc = 0; tm = 30; holes = []; brk = []; ser = 0; tk = 99; BM.clear(); nt(); },
  preview(cx, cy, s, tt) { target(cx, cy - s * .1, s * .55, 1); const a = tt * 1.3; cross(cx + Math.cos(a) * s * .2, cy - s * .1 + Math.sin(a * 1.3) * s * .15); },
  draw(now, dt) { L.stage({ mat: 'walnut', x: 8, y: 74, w: K.W - 16, h: K.H - 82, r: 22 }); motes(now, 12, .5);
    if (!M.over()) { tm -= dt; tg.t += dt; tickT(tm); }
    holes.forEach(h => { h.t += dt; const a = clamp(1 - h.t / 3, 0, 1); if (a <= 0) return; ctx.globalAlpha = a; ctx.fillStyle = rad(ctx, h.x, h.y, 0, h.x, h.y, 7, [[0, '#000'], [.5, 'rgba(20,10,5,.85)'], [1, 'rgba(0,0,0,0)']]); circ(ctx, h.x, h.y, 7); ctx.fill(); ctx.strokeStyle = 'rgba(246,227,161,.3)'; ctx.lineWidth = 1; circ(ctx, h.x, h.y, 4); ctx.stroke(); ctx.globalAlpha = 1; });
    holes = holes.filter(h => h.t < 3);
    for (let i = brk.length - 1; i >= 0; i--) { const b = brk[i]; b.t += dt; const q = b.t / .42; if (q >= 1 || RED()) { brk.splice(i, 1); continue; } ctx.save(); ctx.globalAlpha = 1 - q * q; ctx.translate(b.x, b.y + q * q * 150 - Math.sin(q * Math.PI) * 26); ctx.rotate(q * b.d * 2.4); ctx.scale(Math.max(.05, Math.abs(Math.cos(q * 7))) * (1 - q * .4), 1 - q * .4); target(0, 0, b.r, 1); ctx.restore(); }
    if (!M.over()) { const br = RED() ? 1 : 1 + .035 * Math.sin(now / 170); ctx.save(); ctx.translate(tg.x, tg.y); ctx.scale(br, br); target(0, 0, tg.r, tg.t); ctx.restore(); }
    if (K.ptr.on && !M.over()) cross(K.ptr.x, K.ptr.y);
    bar(K.W / 2 - 120, 62, 240, 6, Math.max(0, tm) / 30, tm < 8 ? '#c62f48' : GOLD);
    hud3([['Zeit', Math.ceil(Math.max(0, tm)) + ' s'], ['Treffer', sc]]); if (tm <= 0 && !M.over()) { pop('Zeit!', K.W / 2, K.H * .46, { size: 44 }); M.beep(880, 440, .3, 'triangle', .06); } if (tm <= 0) end(sc * 10, [sc + ' Treffer']); },
  down(m) { if (Math.hypot(m.x - tg.x, m.y - tg.y) <= tg.r + 4) { sc++; ser++; const bull = Math.hypot(m.x - tg.x, m.y - tg.y) < tg.r * .3; brk.push({ x: tg.x, y: tg.y, r: tg.r, t: 0, d: m.x > tg.x ? 1 : -1 }); burst(tg.x, tg.y, { n: bull ? 26 : 16, speed: 240, life: 650, size: .8, kinds: [0, 2] }); FX('shock', tg.x, tg.y, { r: tg.r * 2.4, ms: 360, w: 7 }); FX('haptic', 8); serB(ser); pop(ser % 5 === 0 ? 'Serie ×' + ser : bull ? 'Mitte!' : '+1', clamp(tg.x, 60, K.W - 60), Math.max(130, tg.y - tg.r - 6), { size: ser % 5 === 0 ? 30 : 22 }); M.ok(); nt(); } else { ser = 0; tm -= 1; holes.push({ x: m.x, y: m.y, t: 0 }); pop('−1 s', m.x, m.y - 14, { size: 16, color: '#e0566a', ms: 600 }); shake(3, 150); M.bad(); } } }); }

/* =====================================================================  STOPPUHR  */
{ let idx, tgt, running, st, res, fin, lid, sAt = 0, prs = 0;
const geoW = () => { const R = Math.min(128, K.W * .3, K.H * .19), cy = Math.max(200 + R, K.H * .42); return { R, cy }; };
const nr = () => { tgt = 3 + rnd(6); running = true; st = performance.now(); fin = 0; prs = 1; };
const stop = () => { if (!running) return; running = false; fin = (performance.now() - st) / 1000; res.push(Math.max(0, Math.round(1000 - Math.abs(fin - tgt) * 400))); sAt = performance.now(); prs = 1; M.beep(500, 500, .1); FX('haptic', 12); const p = res[res.length - 1], y = geoW().cy, W = K.W / 2; if (p > 900) { burst(W, y, { n: 34, speed: 280, life: 900 }); FX('shock', W, y, { r: geoW().R * 1.7, ms: 620 }); M.beep(700, 1200, .2, 'sine', .06); } else if (p < 400) { M.beep(200, 130, .2, 'triangle', .06); shake(4, 200); } pop(p >= 980 ? 'Punktlandung!' : p > 900 ? 'Stark!' : p >= 700 ? 'Ordentlich' : p >= 400 ? 'Geht so' : 'Weit daneben', W, y - geoW().R * .1, { size: 30, ms: 1300, color: p >= 400 ? GOLDL : '#ff9aa8' }); };
/* Doppeltipper überspringen das Ergebnis nicht mehr */
const next = () => { if (performance.now() - sAt < 420) return; if (idx >= 2) { end(res.reduce((a, b) => a + b, 0), res.map((r, i) => 'Runde ' + (i + 1) + ': ' + r)); return; } idx++; nr(); };
const dial = (g, S) => { const R = S / 2, c = R, dr = R * .84;
  g.fillStyle = rad(g, c - dr * .3, c - dr * .35, 0, c, c, dr, [[0, '#fffdf6'], [.7, '#f1e8d4'], [1, '#d6c8a8']]); circ(g, c, c, dr); g.fill();
  for (let i = 0; i < 100; i++) { const an = -Math.PI / 2 + i / 100 * TAU, big = i % 10 === 0, mid = i % 5 === 0, l = big ? 12 : mid ? 8 : 4; g.strokeStyle = big ? '#1a1408' : 'rgba(26,20,8,.6)'; g.lineWidth = big ? 2 : 1; g.beginPath(); g.moveTo(c + Math.cos(an) * (dr - 4), c + Math.sin(an) * (dr - 4)); g.lineTo(c + Math.cos(an) * (dr - 4 - l), c + Math.sin(an) * (dr - 4 - l)); g.stroke(); }
  g.fillStyle = '#1a1408'; g.font = `400 ${Math.round(dr * .2)}px ${K.SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { const an = -Math.PI / 2 + i / 10 * TAU; g.fillText(String(i === 0 ? 10 : i), c + Math.cos(an) * dr * .66, c + Math.sin(an) * dr * .66 + 1); }
  g.fillStyle = GOLDD; g.font = `italic 400 ${Math.round(dr * .13)}px ${K.SERIF}`; g.fillText('lux', c, c - dr * .32); g.font = `600 ${Math.round(dr * .065)}px ${K.FONT}`; g.fillStyle = 'rgba(26,20,8,.55)'; g.fillText('SEKUNDEN', c, c + dr * .34);
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; circ(g, c, c, dr - 1.5); g.stroke();
  g.lineWidth = R - dr; g.strokeStyle = GOLDG(g, 0, 0, S, S); circ(g, c, c, (R + dr) / 2); g.stroke();
  g.lineWidth = 1; g.strokeStyle = 'rgba(255,244,210,.8)'; circ(g, c, c, R - .7); g.stroke(); g.strokeStyle = 'rgba(70,50,10,.9)'; circ(g, c, c, dr + .5); g.stroke();
  for (let i = 0; i < 60; i++) { const an = i / 60 * TAU; g.strokeStyle = 'rgba(90,66,14,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(c + Math.cos(an) * (R - 2), c + Math.sin(an) * (R - 2)); g.lineTo(c + Math.cos(an) * (R - 5), c + Math.sin(an) * (R - 5)); g.stroke(); } };
const lidFace = (g, S) => { const R = S / 2, c = R; g.fillStyle = GOLDG(g, 0, 0, S, S); circ(g, c, c, R); g.fill();
  g.save(); circ(g, c, c, R * .86); g.clip(); g.fillStyle = rad(g, c - R * .3, c - R * .3, 0, c, c, R, [[0, '#f9e7ab'], [.6, '#c9a24a'], [1, '#7a5a1c']]); g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgba(90,60,10,.35)'; g.lineWidth = .8; for (let i = 0; i < 48; i++) { const an = i / 48 * TAU; g.beginPath(); for (let k = 0; k <= 30; k++) { const d = k / 30 * R * .86, a2 = an + Math.sin(k / 30 * Math.PI * 2) * .18; k ? g.lineTo(c + Math.cos(a2) * d, c + Math.sin(a2) * d) : g.moveTo(c, c); } g.stroke(); }
  g.restore(); g.strokeStyle = 'rgba(90,60,10,.7)'; g.lineWidth = 1.5; circ(g, c, c, R * .86); g.stroke();
  g.fillStyle = 'rgba(40,28,6,.85)'; circ(g, c, c, R * .3); g.fill(); g.strokeStyle = GOLDL; g.lineWidth = 1; circ(g, c, c, R * .3); g.stroke();
  g.fillStyle = GOLDL; g.font = `italic 400 ${Math.round(R * .26)}px ${K.SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('lux', c, c + 1);
  g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(c - R * .3, c - R * .4, R * .5, R * .22, -.6, 0, TAU); g.fill(); };
const watch = (cx, cy, R, el, show, tg, lidA) => { const S = R * 2;
  for (let i = 0; i < 16; i++) { const q = i / 15, x = cx + 24 + q * R * 1.5, y = cy - R - 26 - Math.sin(q * Math.PI) * 26 + q * q * 40; ctx.save(); ctx.translate(x, y); ctx.rotate(q * 1.2 + (i % 2) * 1.57); ctx.strokeStyle = i % 2 ? GOLD : GOLDL; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 5, 3, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  ctx.strokeStyle = GOLDG(ctx, cx - 20, cy - R - 40, cx + 20, cy - R); ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(cx, cy - R - 22, 18, 14, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = lin(ctx, cx - 10, 0, cx + 10, 0, [[0, '#6b4e16'], [.4, '#fff1c2'], [1, '#7a5a1c']]); rrp(ctx, cx - 10, cy - R - 14, 20, 14, 3); ctx.fill(); ctx.fillStyle = 'rgba(80,50,10,.6)'; for (let i = 0; i < 6; i++) ctx.fillRect(cx - 9 + i * 3.4, cy - R - 13, 1, 12);
  L.shadow(cx + 8, cy + R * .95, R * 1.05, R * .22, .6);
  blit(off('swsh', S + 80, S + 80, g => { g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 24 * (K.scale || 1); g.shadowOffsetY = 10 * (K.scale || 1); g.fillStyle = '#3a2a0c'; circ(g, R + 40, R + 44, R); g.fill(); }), cx - R - 40, cy - R - 40, S + 80, S + 80);
  blit(off('swdial', S, S, dial), cx - R, cy - R, S, S);
  const dr = R * .84;
  if (tg) { const an = -Math.PI / 2 + (tg % 10) / 10 * TAU; ctx.save(); ctx.translate(cx + Math.cos(an) * (dr - 2), cy + Math.sin(an) * (dr - 2)); ctx.rotate(an + Math.PI / 2); L.gem(0, 8, 6, '#c62f48', { shadow: false, cut: 'tri', rot: Math.PI }); ctx.restore(); }
  if (show) { const an = -Math.PI / 2 + (el % 10) / 10 * TAU; ctx.save(); ctx.translate(cx, cy); ctx.rotate(an); ctx.fillStyle = 'rgba(0,0,0,.22)'; rrp(ctx, -dr * .18 + 2, 1, dr * 1.1, 4, 2); ctx.fill();
    ctx.fillStyle = lin(ctx, 0, -3, 0, 3, [[0, '#3b5fa8'], [.5, '#1b2f57'], [1, '#0a1428']]); ctx.beginPath(); ctx.moveTo(-dr * .18, -3); ctx.lineTo(dr * .9, -.8); ctx.lineTo(dr * .94, 0); ctx.lineTo(dr * .9, .8); ctx.lineTo(-dr * .18, 3); ctx.closePath(); ctx.fill(); ctx.restore(); }
  L.sphere(cx, cy, 6, '#d4af37', { shadow: false });
  ctx.fillStyle = lin(ctx, 0, cy - R, 0, cy + R, [[0, 'rgba(255,255,255,.18)'], [.45, 'rgba(255,255,255,0)']]); ctx.beginPath(); ctx.ellipse(cx - R * .1, cy - R * .4, R * .7, R * .38, -.3, 0, TAU); ctx.fill();
  /* Sprungdeckel mit Scharnier links: lidA 0 = geschlossen, 1 = offen */
  if (lidA < .999) { const th = lidA * Math.PI * .92, k = Math.cos(th), hx = cx - R; ctx.save(); ctx.translate(hx, cy); ctx.scale(Math.max(.02, Math.abs(k)), 1);
    if (k >= 0) blit(off('swlid', S, S, lidFace), 0, -R, S, S); else { ctx.scale(-1, 1); ctx.fillStyle = GOLDG(ctx, 0, -R, S, R); circ(ctx, R, 0, R); ctx.fill(); ctx.fillStyle = rad(ctx, R, 0, 0, R, 0, R, [[0, '#e9d08a'], [1, '#8a6a22']]); circ(ctx, R, 0, R * .88); ctx.fill(); }
    ctx.restore(); ctx.fillStyle = GOLD; rrp(ctx, hx - 4, cy - 9, 8, 18, 3); ctx.fill(); } };
M.add({ id: 'stopwatch', start() { idx = 0; res = []; lid = 1; sAt = 0; prs = 0; BM.clear(); nr(); },
  preview(cx, cy, s, tt) { const R = s * .58, ph = tt % 6, la = ph < 2 ? 1 : ph < 2.4 ? 1 - (ph - 2) / .4 : ph < 4.5 ? 0 : Math.min(1, (ph - 4.5) / .4); watch(cx, cy + R * .15, R, tt * .9, true, 5, la); },
  draw(now, dt) { const cx = K.W / 2, { R, cy } = geoW(), el = running ? (performance.now() - st) / 1000 : fin, sw = Math.min(K.W - 20, 560);
    L.stage({ mat: 'navy', x: cx - sw / 2, y: 74, w: sw, h: K.H - 84, r: 26 }); motes(now, 14, .5); prs = Math.max(0, prs - dt * 5);
    const want = running && el > 1.5 ? 0 : 1; lid = RED() ? want : lid + (want - lid) * Math.min(1, (dt || .016) * 9); if (Math.abs(want - lid) < .01) lid = want;
    L.text('Stoppe bei ' + tgt + ',00 s', cx, 114, 26, GOLDL, { weight: 400 });
    for (let i = 0; i < 3; i++) L.gem(cx - 24 + i * 24, 146, 6, i < res.length ? '#d4af37' : i === idx ? '#c62f48' : '#4a463f', { shadow: false, sparkle: false });
    { const z = RED() ? 1 : 1 - .035 * Math.sin(prs * Math.PI); ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); if (running && el > 1.5) L.glow(cx, cy, R * 1.5, '#f5c45a', .1 + (RED() ? 0 : .07 * Math.sin(now / 300))); watch(cx, cy, R, el, !running || el <= 1.5, running ? null : tgt, lid); ctx.restore(); }
    hud3([['Runde', (idx + 1) + ' von 3'], ['Punkte', res.reduce((a, b) => a + b, 0)]]);
    const py = cy + R + 22; L.plate(cx - 100, py, 200, 54, { r: 14 });
    L.text(running && el > 1.5 ? '?,??' : el.toFixed(2).replace('.', ','), cx, py + 28, 34, running ? '#efe6d2' : '#e0566a', { weight: 400, gold: running ? undefined : false });
    if (running) T('Tippe zum Stoppen', cx, py + 82, 16, TX, 'center', '500');
    else { T((fin - tgt >= 0 ? '+' : '') + (fin - tgt).toFixed(2).replace('.', ',') + ' s  ·  ' + res[res.length - 1] + ' Punkte', cx, py + 82, 18, IV, 'center', '600'); M.btn(idx >= 2 ? 'Ergebnis' : 'Weiter', cx, Math.min(K.H - 40, py + 124), 220, 52, next, { primary: true }); } },
  down() { if (running) stop(); else next(); }, key(e) { if (e.code === 'Space') { if (running) stop(); else next(); } } }); }

/* =====================================================================  LABYRINTH  */
{ let cells, n, lvl, tm, px, py, sx, sy, g, gid = 0, vx = 0, vy = 0, seen, nx = 0, ny = 0, gT = -1e9;
const gen = () => { n = Math.min(15, 7 + 2 * lvl); cells = Array.from({ length: n * n }, () => 15); const seen0 = new Set([0]), st = [0]; while (st.length) { const c = st[st.length - 1], x = c % n, y = (c / n) | 0, nb = []; [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]].forEach(([dx, dy, a, b]) => { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < n && Y < n && !seen0.has(Y * n + X)) nb.push([Y * n + X, a, b]); }); if (!nb.length) { st.pop(); continue; } const [d, a, b] = pick(nb); cells[c] &= ~a; cells[d] &= ~b; seen0.add(d); st.push(d); } px = 0; py = 0; vx = 0; vy = 0; gid++; seen = new Set([0]); };
const step = (dx, dy) => { if (M.over()) return; const c = cells[py * n + px], bit = dx === 1 ? 2 : dx === -1 ? 8 : dy === 1 ? 4 : 1; if (c & bit) { nx = dx * .2; ny = dy * .2; M.beep(140, 100, .04, 'triangle', .045); FX('haptic', 5); return; } px += dx; py += dy; seen.add(py * n + px); M.beep(400, 420, .03, 'sine', .03);
  if (px === n - 1 && py === n - 1) { const gx = g.x0 + (n - .5) * g.c, gy = g.y0 + (n - .5) * g.c; burst(gx, gy, { n: 34, speed: 280, life: 900 }); FX('shock', gx, gy, { r: g.s * .7, ms: 620 }); try { K.fx.flash(.1, 300); } catch (e) {} pop('+8 s', Math.min(gx, K.W - 50), gy - 30, { size: 26 }); pop('Labyrinth ' + (lvl + 2), K.W / 2, K.H / 2, { size: 38, ms: 1100 }); gT = K.frameNow; lvl++; tm += 8; M.beep(600, 1000, .15); gen(); } };
const walls = (cl, nn, c, pad, seed) => (gg, w, h) => { const t = Math.max(3, c * .18), d = Math.max(2, t * .7), segs = [];
  for (let y = 0; y < nn; y++) for (let x = 0; x < nn; x++) { const wv = cl[y * nn + x], X = pad + x * c, Y = pad + y * c; if (wv & 1) segs.push([X - t / 2, Y - t / 2, c + t, t]); if (wv & 8) segs.push([X - t / 2, Y - t / 2, t, c + t]); if (y === nn - 1 && (wv & 4)) segs.push([X - t / 2, Y + c - t / 2, c + t, t]); if (x === nn - 1 && (wv & 2)) segs.push([X + c - t / 2, Y - t / 2, t, c + t]); }
  gg.fillStyle = 'rgba(0,0,0,.45)'; segs.forEach(s => { rrp(gg, s[0] + d * .6, s[1] + d * 1.4, s[2], s[3], t / 2); gg.fill(); });
  gg.fillStyle = '#8f846c'; segs.forEach(s => { rrp(gg, s[0], s[1] + d, s[2], s[3], t / 2); gg.fill(); });
  gg.save(); gg.beginPath(); segs.forEach(s => { const r = Math.min(t / 2, s[2] / 2, s[3] / 2); gg.moveTo(s[0] + r, s[1]); gg.arcTo(s[0] + s[2], s[1], s[0] + s[2], s[1] + s[3], r); gg.arcTo(s[0] + s[2], s[1] + s[3], s[0], s[1] + s[3], r); gg.arcTo(s[0], s[1] + s[3], s[0], s[1], r); gg.arcTo(s[0], s[1], s[0] + s[2], s[1], r); gg.closePath(); });
  gg.fillStyle = lin(gg, 0, 0, w, h, [[0, '#fbf6ea'], [.5, '#e9e0cc'], [1, '#cfc4aa']]); gg.fill(); gg.clip();
  const r = seeded(seed * 13 + 7); gg.strokeStyle = 'rgba(120,100,70,.45)'; for (let k = 0; k < 40; k++) { gg.globalAlpha = .2 + r() * .5; gg.lineWidth = .4 + r() * .8; gg.beginPath(); let x = r() * w, y = r() * h, an = r() * TAU; gg.moveTo(x, y); for (let i = 0; i < 20; i++) { an += (r() - .5) * .9; x += Math.cos(an) * w / 25; y += Math.sin(an) * h / 25; gg.lineTo(x, y); } gg.stroke(); }
  gg.globalAlpha = 1; gg.restore();
  gg.strokeStyle = 'rgba(255,250,235,.8)'; gg.lineWidth = .8; segs.forEach(s => { gg.beginPath(); gg.moveTo(s[0] + t / 2, s[1] + .5); gg.lineTo(s[0] + s[2] - t / 2, s[1] + .5); gg.stroke(); }); };
const board = (gm, cl, nn, bvx, bvy, sn, tt, key, seed) => { const c = gm.c, pad = 14, S = gm.s + pad * 2;
  L.stage({ mat: 'walnut', x: gm.x0 - 28, y: gm.y0 - 28, w: gm.s + 56, h: gm.s + 56, r: 20 });
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(gm.x0 - 6, gm.y0 - 6, gm.s + 12, gm.s + 12);
  if (sn) { ctx.fillStyle = 'rgba(212,175,55,.22)'; sn.forEach(i => { const x = i % nn, y = (i / nn) | 0; circ(ctx, gm.x0 + (x + .5) * c, gm.y0 + (y + .5) * c, c * .1); ctx.fill(); }); }
  const gx = gm.x0 + (nn - .5) * c, gy = gm.y0 + (nn - .5) * c; L.hole(gx, gy + c * .05, c * .32, c * .22, {}); L.glow(gx, gy, c * (1.1 + (RED() ? 0 : .2 * Math.sin(tt * 3))), '#3cc489', .35); L.gem(gx, gy - c * .05, c * .24, '#1f9a62', { shadow: false, cut: 'diamond' });
  blit(off(key, S, S, walls(cl, nn, c, pad, seed)), gm.x0 - pad, gm.y0 - pad, S, S);
  const bx = gm.x0 + (bvx + .5) * c, by = gm.y0 + (bvy + .5) * c; L.glow(bx, by, c * .8, '#f6e3a1', .2); L.sphere(bx, by, c * .28, '#d4af37', {}); };
/* festes Vorschau-Labyrinth (7×7) für das Menü */
const PRE = (() => { const nn = 7, cl = Array.from({ length: nn * nn }, () => 15), r = seeded(99), sn = new Set([0]), st = [0]; while (st.length) { const c = st[st.length - 1], x = c % nn, y = (c / nn) | 0, nb = []; [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]].forEach(([dx, dy, a, b]) => { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < nn && Y < nn && !sn.has(Y * nn + X)) nb.push([Y * nn + X, a, b]); }); if (!nb.length) { st.pop(); continue; } const [d, a, b] = nb[Math.floor(r() * nb.length)]; cl[c] &= ~a; cl[d] &= ~b; sn.add(d); st.push(d); }
  const open = (i, j, a, b) => { cl[i] &= ~a; cl[j] &= ~b; }; open(0, 1, 2, 8); open(1, 8, 4, 1); open(8, 9, 2, 8); open(9, 16, 4, 1); return cl; })();
M.add({ id: 'maze', start() { lvl = 0; tm = 45; sx = null; nx = ny = 0; gT = K.frameNow; tk = 99; BM.clear(); gen(); },
  preview(cx, cy, s, tt) { const nn = 7, sz = s * 1.5, gm = { n: nn, s: sz, c: sz / nn, x0: cx - sz / 2, y0: cy - sz / 2 }, path = [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], q = (tt * 1.2) % path.length, i = Math.floor(q), f = q - i, a = path[i], b = path[Math.min(path.length - 1, i + 1)]; board(gm, PRE, nn, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, null, tt, 'mazepre', 1); },
  draw(now, dt) { L.room(); motes(now, 16, .6); g = M.grid(n);
    if (!M.over()) { tm -= dt; tickT(tm); } nx *= Math.max(0, 1 - dt * 14); ny *= Math.max(0, 1 - dt * 14);
    const k = RED() ? 1 : Math.min(1, dt * 18); vx += (px - vx) * k; vy += (py - vy) * k;
    { const q = clamp((now - gT) / 420, 0, 1), z = RED() ? 1 : .86 + .14 * back(q), cx = K.W / 2, cy = g.y0 + g.s / 2; ctx.save(); if (z !== 1) { ctx.globalAlpha = clamp(q * 2.4, .05, 1); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy); } board(g, cells, n, vx + nx, vy + ny, seen, now / 1000, 'maze' + gid + ':' + n, gid); ctx.restore(); }
    bar(g.x0, Math.max(60, g.y0 - 44), g.s, 6, Math.max(0, tm) / 45, tm < 10 ? '#c62f48' : GOLD);
    hud3([['Zeit', Math.ceil(Math.max(0, tm)) + ' s'], ['Labyrinth', lvl + 1]]); if (tm <= 0 && !M.over()) { pop('Zeit!', K.W / 2, K.H / 2, { size: 44 }); M.beep(880, 440, .3, 'triangle', .06); } if (tm <= 0) end(lvl * 100, [lvl + ' Labyrinthe gelöst']); },
  down(m) { sx = m.x; sy = m.y; }, up() { sx = null; },
  move(m) { if (sx === null || !K.ptr.down) return; const dx = m.x - sx, dy = m.y - sy, th = g.c * .55; if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return; if (Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? 1 : -1, 0); else step(0, dy > 0 ? 1 : -1); sx = m.x; sy = m.y; },
  key(e) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (d) step(d[0], d[1]); } }); }

/* =====================================================================  MONDLANDUNG  */
{ let x, y, vy, fuel, pad, pw, lvl, sc, tx, flame, boom, t, gh = null, born = 0;
const reset = () => { born = K.frameNow; y = 110; vy = 0; fuel = 100; pw = Math.max(50, 90 - lvl * 6); pad = rf(pw / 2 + 20, K.W - pw / 2 - 20); };
const thrust = () => { if (M.over() || fuel < 9) return; fuel -= 9; vy -= 150; flame = .2; M.beep(150, 90, .1, 'square', .035); FX('haptic', 6); };
const ground = (g, w, h) => { const top = x0 => 6 + Math.sin(x0 * .05) * 1.5 + Math.sin(x0 * .013) * 2;
  g.beginPath(); g.moveTo(0, top(0)); for (let xx = 0; xx <= w; xx += 12) g.lineTo(xx, top(xx)); g.lineTo(w, top(w)); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = lin(g, 0, 0, 0, h, [[0, '#a49b88'], [.15, '#6c6455'], [1, '#221e18']]); g.fill();
  const r = seeded(4); for (let i = 0; i < Math.max(8, w / 50); i++) { const cx = r() * w, cy = 16 + r() * (h - 24), rx = 6 + r() * 26, ry = rx * (.18 + (cy / h) * .2); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,240,210,.12)'; g.beginPath(); g.ellipse(cx, cy + ry * .35, rx * .9, ry * .6, 0, 0, Math.PI); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < w * h / 40; i++) g.fillRect(r() * w, 8 + r() * h, 1, 1);
  g.strokeStyle = 'rgba(246,227,161,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, top(0)); for (let xx = 0; xx <= w; xx += 12) g.lineTo(xx, top(xx)); g.stroke(); };
const planet = (g, S) => { const R = S / 2; g.fillStyle = rad(g, R * .6, R * .6, 0, R, R, R, [[0, '#4f7fd0'], [.55, '#1b3a73'], [1, '#070d1c']]); circ(g, R, R, R * .98); g.fill();
  g.save(); circ(g, R, R, R * .98); g.clip(); const r = seeded(17); g.fillStyle = 'rgba(31,154,98,.45)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(r() * S, r() * S, R * (.1 + r() * .25), R * (.05 + r() * .14), r() * 3, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(r() * S, r() * S, R * (.15 + r() * .3), R * .03, r() * .6, 0, TAU); g.fill(); }
  g.fillStyle = rad(g, R * 1.6, R * 1.5, R * .3, R * 1.4, R * 1.4, R * 1.6, [[0, 'rgba(0,0,0,0)'], [.45, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,.92)']]); g.fillRect(0, 0, S, S); g.restore();
  g.strokeStyle = 'rgba(120,170,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(R, R, R * .98, Math.PI * .7, Math.PI * 1.6); g.stroke(); };
const lander = (lx, ly, tilt, fl, tt) => { ctx.save(); ctx.translate(lx, ly); ctx.rotate(tilt);
  if (fl > 0) { const q = fl / .2, len = 12 + 30 * q + (RED() ? 0 : Math.random() * 6); L.glow(0, 18 + len * .4, 22 + len * .5, '#f5c45a', .45 * q); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lin(ctx, 0, 14, 0, 14 + len, [[0, 'rgba(255,250,220,.95)'], [.35, 'rgba(245,196,90,.85)'], [1, 'rgba(198,47,72,0)']]); ctx.beginPath(); ctx.moveTo(-6, 14); ctx.quadraticCurveTo(-7, 14 + len * .5, 0, 14 + len); ctx.quadraticCurveTo(7, 14 + len * .5, 6, 14); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.strokeStyle = '#b8b2a6'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-11, 6); ctx.lineTo(-18, 19); ctx.moveTo(11, 6); ctx.lineTo(18, 19); ctx.moveTo(-8, 10); ctx.lineTo(-18, 19); ctx.moveTo(8, 10); ctx.lineTo(18, 19); ctx.stroke();
  ctx.fillStyle = '#d8d2c4'; ctx.beginPath(); ctx.ellipse(-18, 20, 4.5, 1.8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(18, 20, 4.5, 1.8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = lin(ctx, -5, 0, 5, 0, [[0, '#2b2721'], [.5, '#6b6458'], [1, '#1a1612']]); ctx.beginPath(); ctx.moveTo(-3.5, 9); ctx.lineTo(3.5, 9); ctx.lineTo(6, 15); ctx.lineTo(-6, 15); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lin(ctx, -14, -2, 14, 10, [[0, '#fff1c2'], [.2, '#c9a24a'], [.4, '#f6e3a1'], [.6, '#8a6a22'], [.8, '#e3c063'], [1, '#6b4e16']]); ctx.beginPath(); ctx.moveTo(-10, -2); ctx.lineTo(10, -2); ctx.lineTo(14, 2); ctx.lineTo(14, 8); ctx.lineTo(10, 11); ctx.lineTo(-10, 11); ctx.lineTo(-14, 8); ctx.lineTo(-14, 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,10,.5)'; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-4, 11); ctx.moveTo(3, -2); ctx.lineTo(5, 11); ctx.stroke();
  ctx.fillStyle = lin(ctx, -10, -16, 10, -2, [[0, '#ffffff'], [.45, '#d7d3cb'], [1, '#7c776d']]); ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(-10, -9); ctx.lineTo(-5, -15); ctx.lineTo(5, -15); ctx.lineTo(10, -9); ctx.lineTo(9, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lin(ctx, 0, -12, 0, -6, [[0, '#5b8ee0'], [1, '#0a1428']]); ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(-4, -12); ctx.lineTo(1, -12); ctx.lineTo(0, -7); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-4.5, -11.5, 1.5, 3);
  ctx.strokeStyle = '#d7d3cb'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(5, -15); ctx.lineTo(7, -22); ctx.stroke(); ctx.fillStyle = (RED() || Math.sin(tt * 6) > 0) ? '#e0566a' : '#5a1a24'; circ(ctx, 7, -22, 1.6); ctx.fill();
  ctx.restore(); };
const sky = (W, H, lx, tt) => { blit(off('lspace', W, H, spaceRoom), 0, 0, W, H);
  
  [[.04, 160, 1.6, 1], [.1, 110, 1.1, 2], [.2, 70, .7, 3]].forEach(([f, nn, mr, sd], i) => { const tw = W + 200, img = off('lstars' + i, tw, H, (g, w, h) => starField(g, w, h, Math.round(nn * w / 1200 + 20), sd * 31, mr)); let ox = -(((lx - W / 2) * f + tt * (2 + i * 3)) % tw); if (ox > 0) ox -= tw; blit(img, ox, 0, tw, H); blit(img, ox + tw, 0, tw, H); });
  const pr = Math.min(W, H) * .14; blit(off('lplanet', pr * 2, pr * 2, planet), W * .8 - pr - (lx - W / 2) * .03, H * .3 - pr, pr * 2, pr * 2);
  if (!RED()) twinkle(0, 0, W, H * .7, 10, 8, tt); };
const padDraw = (px2, pw2, gy, tt) => { L.glow(px2, gy - 6, pw2, '#f6e3a1', .12); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lin(ctx, 0, gy - 140, 0, gy, [[0, 'rgba(246,227,161,0)'], [1, 'rgba(246,227,161,.12)']]); ctx.beginPath(); ctx.moveTo(px2 - pw2 / 2, gy); ctx.lineTo(px2 - pw2 / 2 + 10, gy - 140); ctx.lineTo(px2 + pw2 / 2 - 10, gy - 140); ctx.lineTo(px2 + pw2 / 2, gy); ctx.fill(); ctx.restore();
  L.block(px2 - pw2 / 2, gy - 7, pw2, 7, '#d4af37', { depth: 5, r: 2 }); const on = RED() || Math.sin(tt * 5) > 0; [px2 - pw2 / 2 + 3, px2 + pw2 / 2 - 3].forEach((lx, i) => { L.glow(lx, gy - 9, 10, i ? '#3cc489' : '#e0566a', on ? .7 : .15); circ(ctx, lx, gy - 9, 2); ctx.fillStyle = i ? '#3cc489' : '#e0566a'; ctx.fill(); }); };
M.add({ id: 'lunar', start() { lvl = 0; sc = 0; x = tx = K.W / 2; flame = 0; boom = null; t = 0; gh = null; BM.clear(); reset(); },
  preview(cx, cy, s, tt) { const w = Math.min(s * 2.6, K.W - 40), h = s * 1.6; ctx.save(); rrp(ctx, cx - w / 2, cy - h / 2, w, h, 16); ctx.clip(); ctx.translate(cx - w / 2, cy - h / 2); blit(off('lspace', w, h, spaceRoom), 0, 0, w, h); blit(off('lstarsP', w, h, (g, ww, hh) => starField(g, ww, hh, 70, 5, 1.3)), 0, 0, w, h); const pr = h * .28; blit(off('lplanet', pr * 2, pr * 2, planet), w * .8 - pr, h * .28 - pr, pr * 2, pr * 2);
    blit(off('lgroundP', w, 40, ground), 0, h - 34, w, 40); padDraw(w * .5, 60, h - 28, tt); const ly = h * .25 + (tt * 22 % (h * .45)); lander(w * .5 + Math.sin(tt) * 20, ly, Math.sin(tt) * .12, (tt * 2) % 1 < .4 ? .2 : 0, tt); ctx.restore(); ctx.strokeStyle = 'rgba(212,175,55,.7)'; ctx.lineWidth = 2; rrp(ctx, cx - w / 2, cy - h / 2, w, h, 16); ctx.stroke(); },
  draw(now, dt) { const gy = K.H - 70, W = K.W, H = K.H; t += dt;
    if (!M.over()) { vy += (70 + lvl * 8) * dt; y += vy * dt; if (y < 110 && vy < 0) { y = 110; vy = 0; } /* nicht mehr oben aus dem Bild fliegen */ x += (tx - x) * Math.min(1, dt * 3); x = Math.max(16, Math.min(K.W - 16, x)); flame = Math.max(0, flame - dt); }
    sky(W, H, x, t);
    blit(off('lground', W, H - gy + 8, ground), 0, gy - 8, W, H - gy + 8);
    if (gh) { const q = (now - gh.t0) / 900; if (q >= 1 || RED()) gh = null; else { ctx.save(); ctx.globalAlpha = 1 - q * q; padDraw(gh.pad, gh.pw, gy, t); lander(gh.x, gy - 20 - (q > .35 ? Math.pow((q - .35) / .65, 2) * 240 : -Math.sin(q / .35 * Math.PI) * 4), 0, q > .35 ? .2 : 0, t); ctx.restore(); } }
    { const q = RED() ? 1 : clamp((now - born) / 380, 0, 1); ctx.save(); ctx.globalAlpha = q; ctx.translate(0, (1 - q) * (1 - q) * 30); padDraw(pad, pw, gy, t); ctx.restore(); }
    if (!boom) { const hgt = Math.max(0, gy - (y + 20)); L.shadow(x, gy + 2, Math.max(6, 22 - hgt * .04), 3, clamp(.5 - hgt * .002, .05, .5));
      if (flame > 0 && hgt < 60 && !RED() && Math.random() < .5) burst(x + rf(-10, 10), gy, { n: 2, speed: 80, life: 500, size: .4, dir: -Math.PI / 2, spread: 2.8, gravity: 80, kinds: [2] });
      lander(x, y, clamp((tx - x) * .004, -.35, .35), flame, t); }
    else L.glow(boom.x, gy - 10, 80, '#e09a2b', .3);
    const pw2 = Math.min(300, W - 120); L.plate(W / 2 - pw2 / 2, 64, pw2, 34, { r: 12 }); ctx.fillStyle = 'rgba(246,227,161,.8)'; ctx.font = `600 11px ${K.FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('TANK', W / 2 - pw2 / 2 + 12, 81);
    bar(W / 2 - pw2 / 2 + 48, 77, pw2 * .42, 8, fuel / 100, fuel < 30 ? '#c62f48' : GOLD);
    const spd = Math.max(0, Math.round(vy)); ctx.textAlign = 'right'; ctx.fillStyle = spd < 120 ? '#3cc489' : '#e0566a'; ctx.font = `600 13px ${K.FONT}`; ctx.fillText('Tempo ' + spd, W / 2 + pw2 / 2 - 12, 81); ctx.textBaseline = 'alphabetic';
    hud3([['Punkte', sc], ['Landung', lvl + 1]]);
    if (!M.over() && y + 20 >= gy) { if (Math.abs(x - pad) < pw / 2 + 4 && vy < 120) { sc += 100 + fuel; gh = { x, pad, pw, t0: now }; pop('+' + (100 + fuel), clamp(pad, 60, K.W - 60), gy - 60, { size: 32 }); pop(vy < 50 ? 'Butterweich' : 'Gelandet', K.W / 2, K.H * .4, { size: 34, ms: 1100 }); FX('shock', x, gy - 4, { r: 150, ms: 600 }); FX('haptic', 14); burst(pad, gy - 10, { n: 30, speed: 260, life: 800, dir: -Math.PI / 2, spread: 2.2 }); lvl++; M.beep(600, 1000, .2); reset(); }
      else { boom = { x, y }; burst(x, gy - 10, { n: 60, speed: 360, life: 1200, size: 1.1, dir: -Math.PI / 2, spread: 3 }); FX('shock', x, gy - 10, { r: 200, ms: 640 }); try { K.fx.flash(.25, 400); } catch (e) {} M.bad(); shake(14, 500); M.beep(120, 40, .5, 'square', .06); end(sc, [vy >= 120 ? 'Zu schnell gelandet' : 'Pad verfehlt']); } } },
  down(m) { tx = m.x; thrust(); }, move(m) { tx = m.x; }, key(e) { if (e.code === 'ArrowLeft') tx = x - 50; if (e.code === 'ArrowRight') tx = x + 50; if (e.code === 'Space' || e.code === 'ArrowUp') thrust(); } }); }

/* =====================================================================  DARTS  */
{ let hits, t; const NUMS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], FL = ['#c62f48', '#2f6fd0', '#1f9a62', '#8b5bd6', '#e09a2b', '#22a9b8'];
const board = (g, S, R0) => { const c = S / 2, Ro = R0 * 1.22, sg = TAU / 20, off0 = -Math.PI / 2 - sg / 2;
  g.save(); g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 30; g.shadowOffsetX = 6; g.shadowOffsetY = 14; g.fillStyle = '#000'; circ(g, c, c, Ro + 5); g.fill(); g.restore();
  g.fillStyle = GOLDG(g, c - Ro, c - Ro, c + Ro, c + Ro); circ(g, c, c, Ro + 5); g.fill();
  g.fillStyle = rad(g, c, c, R0, c, c, Ro, [[0, '#14110e'], [1, '#050403']]); circ(g, c, c, Ro); g.fill();
  const ring = (r0, r1, colA, colB) => { for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? colB : colA; g.beginPath(); g.arc(c, c, r1, off0 + i * sg, off0 + (i + 1) * sg); g.arc(c, c, r0, off0 + (i + 1) * sg, off0 + i * sg, true); g.closePath(); g.fill(); } };
  ring(R0 * .1, R0 * .58, '#1a1714', '#e9dcc0'); ring(R0 * .58, R0 * .64, '#b8283f', '#1e8c5a'); ring(R0 * .64, R0 * .94, '#1a1714', '#e9dcc0'); ring(R0 * .94, R0, '#b8283f', '#1e8c5a');
  g.fillStyle = '#1e8c5a'; circ(g, c, c, R0 * .1); g.fill(); g.fillStyle = '#b8283f'; circ(g, c, c, 12); g.fill();
  g.save(); circ(g, c, c, R0); g.clip(); const r = seeded(33); for (let i = 0; i < R0 * R0 * .5; i++) { const an = r() * TAU, d = Math.sqrt(r()) * R0, x = c + Math.cos(an) * d, y = c + Math.sin(an) * d, a2 = r() * TAU, l = 1 + r() * 2.2; g.strokeStyle = r() > .5 ? 'rgba(255,240,210,.09)' : 'rgba(0,0,0,.14)'; g.lineWidth = .6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a2) * l, y + Math.sin(a2) * l); g.stroke(); }
  g.fillStyle = rad(g, c - R0 * .35, c - R0 * .4, 0, c, c, R0, [[0, 'rgba(255,240,210,.12)'], [.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.25)']]); g.fillRect(0, 0, S, S); g.restore();
  g.strokeStyle = '#e3c063'; g.lineWidth = 1.2; [12, R0 * .1, R0 * .58, R0 * .64, R0 * .94, R0].forEach(rr => { circ(g, c, c, rr); g.stroke(); });
  for (let i = 0; i < 20; i++) { const an = off0 + i * sg; g.beginPath(); g.moveTo(c + Math.cos(an) * R0 * .1, c + Math.sin(an) * R0 * .1); g.lineTo(c + Math.cos(an) * R0, c + Math.sin(an) * R0); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .6; [R0 * .58, R0 * .94].forEach(rr => { circ(g, c + .8, c + 1, rr); g.stroke(); });
  g.fillStyle = '#e3c063'; g.font = `400 ${Math.round(R0 * .14)}px ${K.SERIF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; NUMS.forEach((nv, i) => { const an = -Math.PI / 2 + i * sg, rr = (R0 + Ro) / 2; g.save(); g.translate(c + Math.cos(an) * rr, c + Math.sin(an) * rr); g.rotate(an + Math.PI / 2); g.fillText(String(nv), 0, 1); g.restore(); });
  g.strokeStyle = 'rgba(255,244,210,.7)'; g.lineWidth = 1; circ(g, c, c, Ro + 4.3); g.stroke(); };
/* Pfeil: Spitze an (0,0), Körper zeigt zum Betrachter nach rechts unten */
const dart = (col, k = 1, wob = 0) => { ctx.save(); ctx.scale(k, k); ctx.rotate(-.55 + wob); blit(off('dart' + col, 36, 72, g => { g.translate(16, 3); dartD(g, col); }), -16, -3, 36, 72); ctx.restore(); };
const dartD = (ctx, col) => {
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(6, 10); ctx.lineTo(10, 62); ctx.stroke();
  ctx.strokeStyle = '#d7d3cb'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 8); ctx.stroke();
  ctx.fillStyle = lin(ctx, -4, 0, 4, 0, [[0, '#6b4e16'], [.35, '#fff1c2'], [.6, '#c9a24a'], [1, '#5a420e']]); rrp(ctx, -3.5, 8, 7, 22, 3); ctx.fill();
  ctx.fillStyle = 'rgba(60,40,10,.6)'; for (let i = 0; i < 5; i++) ctx.fillRect(-3.5, 11 + i * 3.6, 7, 1);
  ctx.fillStyle = lin(ctx, -2, 0, 2, 0, [[0, '#15130f'], [.5, '#4a463f'], [1, '#0b0a09']]); ctx.fillRect(-1.8, 30, 3.6, 14);
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 38); ctx.lineTo(-11, 56); ctx.lineTo(-2, 54); ctx.lineTo(0, 46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = SH(col, 1.4); ctx.beginPath(); ctx.moveTo(0, 38); ctx.lineTo(11, 56); ctx.lineTo(2, 54); ctx.lineTo(0, 46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = SH(col, .6); ctx.fillRect(-1, 40, 2, 16); };
const reticle = (x, y, tt) => { L.glow(x, y, 26, '#f6e3a1', .18); ctx.strokeStyle = GOLDL; ctx.lineWidth = 1.8; circ(ctx, x, y, 14); ctx.stroke(); ctx.strokeStyle = 'rgba(246,227,161,.5)'; ctx.lineWidth = 1; circ(ctx, x, y, 20 + (RED() ? 0 : Math.sin(tt * 6) * 2)); ctx.stroke();
  ctx.strokeStyle = GOLDL; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.lineTo(x - 7, y); ctx.moveTo(x + 7, y); ctx.lineTo(x + 24, y); ctx.moveTo(x, y - 24); ctx.lineTo(x, y - 7); ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 24); ctx.stroke(); circ(ctx, x, y, 1.6); ctx.fillStyle = GOLDL; ctx.fill(); };
const scene = (cx, cy, R0, hs, rx, ry, tt) => { const S = Math.ceil(R0 * 2.6); blit(off('dboard' + Math.round(R0), S, S, (g, w) => board(g, w, R0)), cx - S / 2, cy - S / 2, S, S);
  hs.forEach((h, i) => { const q = clamp(h.t / .14, 0, 1); if (q < 1) { const sx = cx + 60, sy = cy + R0 * 2.4, x = sx + (h.x - sx) * q, y = sy + (h.y - sy) * q; ctx.save(); ctx.translate(x, y); dart(FL[i % 6], 1 + (1 - q) * 1.6); ctx.restore(); }
    else { const wob = RED() ? 0 : Math.sin((h.t - .14) * 40) * .12 * Math.max(0, 1 - (h.t - .14) / .4); ctx.save(); ctx.translate(h.x, h.y); dart(FL[i % 6], 1, wob); ctx.restore(); } });
  if (rx != null) reticle(rx, ry, tt); };
M.add({ id: 'darts', start() { hits = []; t = 0; BM.clear(); },
  preview(cx, cy, s, tt) { const R0 = s * .72; scene(cx, cy, R0, [{ x: cx - R0 * .15, y: cy - R0 * .5, t: 1 }, { x: cx + R0 * .05, y: cy + R0 * .02, t: 1 }, { x: cx + R0 * .4, y: cy + R0 * .2, t: 1 }], cx + Math.sin(tt * 1.9) * R0 * .6, cy + Math.sin(tt * 2.6 + 1) * R0 * .6, tt); },
  draw(now, dt) { if (!M.over()) t += dt; const cx = K.W / 2, cy = K.H * .42, R0 = Math.min(150, K.W / 2 - 24);
    L.stage({ mat: 'walnut', x: 8, y: 74, w: K.W - 16, h: K.H - 82, r: 22 });
    L.glow(cx, cy - R0 * .3, R0 * 2, '#f5c45a', .07);
    hits.forEach((h, i) => { h.t += dt; if (!h.pp && h.t >= .14) { h.pp = 1; FX('shock', h.x, h.y, { r: h.p >= 50 ? 150 : 40, ms: h.p >= 50 ? 560 : 300, w: 6 }); FX('haptic', 10); M.beep(h.p ? 150 : 90, 70, .07, 'triangle', .08); if (h.p >= 50) { M.beep(700, 1300, .22, 'sine', .06); FX('punch', .04, 260, h.x, h.y); } else shake(2, 90); pop(h.p >= 50 ? 'Volltreffer!' : h.p ? String(h.p) : 'Daneben', clamp(h.x, 60, K.W - 60), h.y - 26 - (i % 3) * 20, { size: h.p >= 40 ? 32 : h.p ? 24 : 18, ms: h.p >= 40 ? 1000 : 700, color: h.p ? GOLDL : '#e0566a' }); burst(h.x, h.y, { n: h.p >= 50 ? 26 : 6, speed: h.p >= 50 ? 240 : 90, life: 600, size: .6, kinds: [2, 3] }); if (h.p >= 50) shake(4, 200); } });
    const A = R0 * .95, x = cx + Math.sin(t * 1.9) * A, y = cy + Math.sin(t * 2.6 + 1) * A; if (hits.length < 6) { this.cx = x; this.cy = y; }
    scene(cx, cy, R0, hits, hits.length < 6 ? x : null, y, t);
    this.c = [cx, cy, R0]; const s = hits.reduce((a, h) => a + h.p, 0); hud3([['Punkte', hits.reduce((a, h) => a + (h.pp ? h.p : 0), 0)], ['Pfeil', Math.min(6, hits.length + 1) + ' von 6']]); motes(now, 12, .5);
    const by = Math.min(K.H - 46, cy + R0 * 1.3 + 70); { const bw = Math.min(54, (K.W - 60) / 6 - 4), im = off('dslot', bw + 48, 92, g => K.withCtx(g, () => L.plate(24, 24, bw, 44, { r: 10 }))), sy = Math.min(by - 34, K.H - 96); for (let i = 0; i < 6; i++) { const x = cx + (i - 2.5) * (bw + 5), h = hits[i], q = h && h.pp && !RED() ? Math.max(0, 1 - (h.t - .14) / .3) : 0; ctx.save(); ctx.translate(x, sy + 22); if (q) ctx.scale(1 + .22 * Math.sin(q * Math.PI), 1 + .22 * Math.sin(q * Math.PI)); ctx.globalAlpha = i === hits.length || (h && h.pp) ? 1 : .55; blit(im, -bw / 2 - 24, -46, bw + 48, 92); if (h && h.pp) L.text(String(h.p), 0, 1, 21, h.p >= 40 ? '#fff6d6' : h.p ? GOLDL : '#e0566a', { weight: 400 }); else if (!h) { ctx.translate(0, -15); dart(FL[i], .5, .55); } ctx.restore(); } }
    T('Tippen zum Werfen', K.W / 2, Math.min(K.H - 26, by + 38), 15, TX, 'center', '500'); },
  down() { if (hits.length >= 6 || M.over()) return; const [cx, cy, R0] = this.c, d = Math.hypot(this.cx - cx, this.cy - cy), p = d < 12 ? 50 : d < R0 ? Math.round((1 - d / R0) * 40) + 5 : 0; hits.push({ x: this.cx, y: this.cy, p, t: 0 }); M.beep(300, 200, .08, 'square', .05); if (hits.length >= 6) { const h0 = hits; setTimeout(() => { if (h0 === hits) end(hits.reduce((a, h) => a + h.p, 0), ['Sechs Pfeile', 'Bester Wurf: ' + Math.max(...hits.map(h => h.p))]); }, 760); } },
  key(e) { if (e.code === 'Space') this.down(); } }); }
})();
