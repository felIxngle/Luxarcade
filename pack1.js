/* lux.arcade – Pack 1: Maulwurf, Punktjagd, Fangen, Ausweichen, Hüpfer, Stapeln, Pong, Invasion, Ballons, Fruchtschnitt.
   3D-Luxus-Optik mit Lux3D: eigene Bühne je Spiel, plastische (gecachte) Sprites, Kontaktschatten, Partikel. */
(() => {
const M = Mini, K = M.K, ctx = M.ctx, { rnd, pick } = M, end = (s, l) => M.end(s, l), rf = (a, b) => a + Math.random() * (b - a);
const L3 = window.Lux3D || K.L3, PA = L3.PAL;
const RAW = fn => (window.__luxRaw ? window.__luxRaw(fn) : fn());
const TAU = Math.PI * 2, RD = () => !!(K.fx && K.fx.reduced), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const JW = [PA.rubin, PA.bernstein, PA.smaragd, PA.saphir, PA.amethyst, PA.tuerkis];
const segd = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const crect = (cx, cy, r, x, y, w, h) => { const nx = Math.max(x, Math.min(cx, x + w)), ny = Math.max(y, Math.min(cy, y + h)); return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r; };
const eo = t => 1 - Math.pow(1 - cl(t, 0, 1), 3);
const eb = t => { t = cl(t, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const SH = (c, f, a) => L3.shade(c, f, a);
const rr = (g, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const goldG = (g, x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#fff3c4'); q.addColorStop(.35, '#e3c063'); q.addColorStop(.7, '#9c7a24'); q.addColorStop(1, '#d8b45c'); return q; };

/* ---------- Sprite-Cache: plastische Objekte nur einmal pro Größe/Farbe zeichnen ---------- */
const SPR = new Map();
const spr = (key, w, h, fn) => { const s = K.scale || 1, k = key + '@' + s.toFixed(3); let e = SPR.get(k);
  if (!e) { if (SPR.size > 420) SPR.clear(); e = document.createElement('canvas'); e.__off = 1; e.width = Math.max(1, Math.ceil(w * s)); e.height = Math.max(1, Math.ceil(h * s));
    const g = e.getContext('2d'); g.scale(s, s); RAW(() => K.withCtx(g, () => fn(g, w, h))); e.lw = w; e.lh = h; SPR.set(k, e); }
  return e; };
const blit = (im, x, y, o) => { const sc = (o && o.s) || 1, w = im.lw * sc * ((o && o.sx) || 1), h = im.lh * sc * ((o && o.sy) || 1);
  if (o && (o.rot || o.a != null)) { ctx.save(); if (o.a != null) ctx.globalAlpha = cl(o.a, 0, 1); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); }
  else ctx.drawImage(im, x - w / 2, y - h / 2, w, h); };
const shadow = (x, y, rx, ry, a = 1) => { const im = spr('shd', 120, 40, () => L3.shadow(60, 20, 60, 20, .62)); ctx.globalAlpha = cl(a, 0, 1); ctx.drawImage(im, x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = 1; };
const glow = (x, y, r, col, a = 1) => { if (a <= .01) return; const im = spr('glw' + col, 100, 100, () => L3.glow(50, 50, 50, col, .9)); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = cl(a, 0, 1); ctx.drawImage(im, x - r, y - r, r * 2, r * 2); ctx.restore(); };
const gemS = (col, cut, r = 14) => spr('gem' + col + cut + r, r * 2.6, r * 2.6, () => L3.gem(r * 1.3, r * 1.3, r, col, { cut, shadow: false, sparkle: false }));
const ballS = (col, r) => spr('ball' + col + r, r * 2.4, r * 2.4, () => L3.sphere(r * 1.2, r * 1.2, r, col, { shadow: false }));
const fullBg = (key, fn) => spr(key + ':' + Math.round(K.W) + 'x' + Math.round(K.H), K.W, K.H, fn);
/* Spielfläche wie Lux3D.stage berechnen (für Spiellogik vor dem Zeichnen) */
const stageG = (o = {}) => { const W = K.W, H = K.H, pad = o.pad == null ? Math.min(W, H) * .03 : o.pad, x = o.x == null ? pad : o.x, y = o.y == null ? Math.max(70, pad) : o.y, w = o.w == null ? W - 2 * x : o.w, h = o.h == null ? H - y - pad : o.h, rim = Math.max(8, Math.min(18, Math.min(w, h) * .028));
  return { x: x + rim, y: y + rim, w: w - 2 * rim, h: h - 2 * rim }; };

/* ---------- farbige Splitter (ergänzt die goldenen K.fx-Partikel) ---------- */
const PT = [];
const shards = (x, y, col, n = 10, spd = 220, o = {}) => { if (RD()) return; for (let i = 0; i < n; i++) { const a = o.dir != null ? o.dir + (Math.random() - .5) * (o.spread || 1.4) : Math.random() * TAU, v = spd * rf(.35, 1);
  PT.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up == null ? 60 : o.up), r: rf(2.5, 5.5) * (o.size || 1), rot: rf(0, TAU), vr: rf(-9, 9), c: col, l: 0, L: rf(.45, .9) * (o.life || 1), g: o.g == null ? 620 : o.g, round: !!o.round }); }
  if (PT.length > 260) PT.splice(0, PT.length - 260); };
const drawPT = dt => { for (let i = PT.length - 1; i >= 0; i--) { const p = PT[i]; p.l += dt; if (p.l >= p.L) { PT.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  ctx.globalAlpha = 1 - p.l / p.L; ctx.fillStyle = SH(p.c, 1.15);
  if (p.round) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .7, 0, TAU); ctx.fill(); }
  else { const c = Math.cos(p.rot), s = Math.sin(p.rot), r = p.r; ctx.beginPath(); ctx.moveTo(p.x - s * r, p.y + c * -r); ctx.lineTo(p.x + c * r * .8 - s * r * .4, p.y + s * r * .8 + c * r * .4); ctx.lineTo(p.x - c * r * .7 - s * r * .6, p.y - s * r * .7 + c * r * .6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(p.x - .8, p.y - .8, 1.6, 1.6); } }
  ctx.globalAlpha = 1; };

/* ---------- HUD: goldgerahmte Schilder + Juwelen-Herzen ---------- */
const HEART = () => spr('heart', 24, 24, () => L3.gem(12, 12, 9.5, PA.rubin, { cut: 'heart', shadow: false, sparkle: false }));
const plateS = (w, h) => spr('plate' + Math.round(w) + 'x' + h, w + 48, h + 48, () => L3.plate(24, 24, w, h, { r: 12 }));
/* ---------- Spielgefühl: Zeitlupe nach dem Aus, HUD-Puls, Flugjuwelen, leere Tipper, Goldstaub ---------- */
let ovT = 0, hudX = 0, lvN = -1, lvT = -1e9, tk = 99;
/* Nach dem Aus 0,6 s Zeitlupe, dann Standbild: nichts zählt oder piept unter der Ergebniskarte weiter */
const slow = dt => { if (!M.over()) { ovT = 0; return dt; } ovT += dt; return dt * .45 * Math.max(0, 1 - ovT / .6); };
const BM = new Map();
const bump = (k, v) => { let e = BM.get(k); if (!e) BM.set(k, e = { v, t: -1e9 }); if (e.v !== v) { if (v > e.v) e.t = K.frameNow; e.v = v; } const a = (K.frameNow - e.t) / 280; return RD() || a >= 1 || a < 0 ? 0 : Math.sin(Math.PI * a); };
const FLY = [];
const fly = (im, x, y, s = .8) => { if (RD()) return; if (FLY.length > 14) FLY.shift(); FLY.push({ im, x, y, s, t: 0, cx: x + rf(-80, 80), cy: y - 100 }); };
const drawFLY = dt => { for (let i = FLY.length - 1; i >= 0; i--) { const f = FLY[i]; f.t += dt / .46; if (f.t >= 1) { FLY.splice(i, 1); continue; } const q = f.t * f.t * (3 - 2 * f.t), u = 1 - q; blit(f.im, u * u * f.x + 2 * u * q * f.cx + q * q * hudX, u * u * f.y + 2 * u * q * f.cy + q * q * 40, { s: f.s * (1 - .55 * q), rot: q * 5, a: q > .85 ? (1 - q) / .15 : 1 }); } };
const miss = (x, y) => { M.beep(170, 120, .05, 'triangle', .045); if (!RD()) { K.fx.ripple(x, y, 22); shards(x, y, '#9a917f', 4, 90, { round: true, size: .6, g: 120, up: 10, life: .6 }); } };
const tickT = t => { const c = Math.ceil(t); if (c !== tk) { if (c <= 5 && c > 0 && c < tk) M.beep(c === 1 ? 1200 : 900, c === 1 ? 1200 : 900, .04, 'sine', .04); tk = c; } };
const serB = n => { if (n > 1) M.beep(520 + Math.min(n, 12) * 45, 760 + Math.min(n, 12) * 60, .09, 'sine', .05); };
const motes = (now, n = 16, a = .5, dx = 0) => { if (RD()) return; ctx.fillStyle = '#f6e3a1'; for (let i = 0; i < n; i++) { const z = .4 + (i * 37 % 60) / 100, x = (((i * 173.3 + Math.sin(now / 1900 + i) * 16 + dx * z) % K.W) + K.W) % K.W, y = K.H - ((i * 211.7 + now * .012 * z) % K.H), r = z * 2; ctx.globalAlpha = a * z * (.55 + .45 * Math.sin(now / 700 + i * 2.1)); ctx.fillRect(x, y, r, r); } ctx.globalAlpha = 1; };
/* Neuere Effekt-Helfer (Schockwelle, Kamera-Stoß, Konfetti …) nur nutzen, wenn fx.js sie schon kennt */
const FX = (n, ...a) => { const f = K.fx && K.fx[n]; if (typeof f === 'function') { try { f(...a); } catch (e) {} } };
const fresh = () => { PT.length = 0; FLY.length = 0; ovT = 0; tk = 99; lvN = -1; lvT = -1e9; BM.clear(); };
const hud3 = (items, lives, maxL = 3) => { const n = items.length + (lives == null ? 0 : 1), gap = 6, w = Math.round(Math.min(104, (K.W - 140 - gap * (n - 1)) / n)), h = 42, y = 13; let x = K.W / 2 - (n * w + (n - 1) * gap) / 2; hudX = x + w / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const lab = (s, q = 0) => { if (q > .01) glow(x + w / 2, y + h / 2, w * .7, PA.gold, q * .55); ctx.drawImage(plateS(w, h), x - 24, y - 24, w + 48, h + 48); ctx.fillStyle = 'rgba(203,174,112,.95)'; ctx.font = `600 9.5px ${K.FONT}`; ctx.fillText(s, x + w / 2, y + 15); };
  for (const [l, v] of items) { const q = typeof v === 'number' ? bump(l, v) : 0; lab(l.toUpperCase(), q); ctx.save(); ctx.translate(x + w / 2, y + 29); if (q) ctx.scale(1 + .34 * q, 1 + .34 * q); ctx.fillStyle = q > .5 ? '#fff6d6' : goldG(ctx, 0, -10, 0, 8); ctx.font = `400 ${String(v).length > 6 ? 16 : 20}px ${K.SERIF}`; ctx.fillText(String(v), 0, 6.5); ctx.restore(); x += w + gap; }
  if (lives != null) { if (lvN !== lives) { if (lives < lvN) lvT = K.frameNow; lvN = lives; } const la = (K.frameNow - lvT) / 640; lab('LEBEN'); const hs = Math.min(18, (w - 10) / maxL - 2);
    for (let i = 0; i < maxL; i++) { const on = i < lives, hx = x + w / 2 + (i - (maxL - 1) / 2) * (hs + 2), hy = y + 19 + hs / 2, z = on && lives === 1 && !RD() ? hs * (1 + .16 * Math.max(0, Math.sin(K.frameNow / 120))) : hs; ctx.globalAlpha = on ? 1 : .16; ctx.drawImage(HEART(), hx - z / 2, hy - z / 2, z, z);
      if (i === lives && la < 1 && !RD()) { const g = hs * (1 + la * 1.4); ctx.globalAlpha = 1 - la; ctx.drawImage(HEART(), hx - g / 2, hy - g / 2 + la * 16, g, g); } } ctx.globalAlpha = 1; }
  drawFLY(K.dt || .016); };
const pop = (t, x, y, o = {}) => K.fx.pop(t, x, y, Object.assign({ color: '#f6e3a1', size: 24 }, o));

/* =====================================================================
   MAULWURF – Filztisch mit goldgefassten Löchern, plastische Maulwürfe
   ===================================================================== */
{ let g, t, mol, sp, sc, up, hit, kind, combo, lastHit, mal;
const drawMole = (g, w, h, y0, k) => { const B = y0 + h;
  g.beginPath(); g.moveTo(w * .06, B); g.bezierCurveTo(w * .02, y0 + h * .12, w * .22, y0, w * .5, y0); g.bezierCurveTo(w * .78, y0, w * .98, y0 + h * .12, w * .94, B); g.closePath();
  let q = g.createRadialGradient(w * .36, y0 + h * .22, w * .04, w * .5, y0 + h * .5, w * .72); q.addColorStop(0, '#a67c57'); q.addColorStop(.5, '#6e4a30'); q.addColorStop(1, '#2a1a10'); g.fillStyle = q; g.fill();
  g.save(); g.clip(); g.globalAlpha = .3; g.strokeStyle = '#f6e3a1'; g.lineWidth = w * .05; g.beginPath(); g.moveTo(w * .92, B); g.bezierCurveTo(w * .95, y0 + h * .2, w * .8, y0 + h * .03, w * .6, y0 + h * .02); g.stroke(); g.restore();
  q = g.createRadialGradient(w * .5, B - h * .16, 0, w * .5, B - h * .14, w * .34); q.addColorStop(0, '#dcb98f'); q.addColorStop(1, 'rgba(170,125,85,0)'); g.fillStyle = q; g.beginPath(); g.ellipse(w * .5, B - h * .12, w * .32, h * .28, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(224,86,106,.28)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w * .5 + s * w * .27, y0 + h * .47, w * .07, h * .045, 0, 0, TAU); g.fill(); }
  q = g.createRadialGradient(w * .46, y0 + h * .44, 0, w * .5, y0 + h * .5, w * .25); q.addColorStop(0, '#f8e2cf'); q.addColorStop(1, '#c4957a'); g.fillStyle = q; g.beginPath(); g.ellipse(w * .5, y0 + h * .5, w * .21, h * .12, 0, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(244,236,216,.55)'; g.lineWidth = .9; for (const s of [-1, 1]) for (const j of [-1, 0, 1]) { g.beginPath(); g.moveTo(w * .5 + s * w * .14, y0 + h * .52 + j * 2); g.lineTo(w * .5 + s * w * .43, y0 + h * .5 + j * h * .06); g.stroke(); }
  L3.sphere(w * .5, y0 + h * .42, w * .075, '#c62f48', { shadow: false });
  for (const s of [-1, 1]) L3.sphere(w * .5 + s * w * .15, y0 + h * .27, w * .062, '#1d1510', { shadow: false });
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w * .5, y0 + h * .615, w * .045, h * .035, 0, 0, Math.PI); g.fill();
  if (k === 0) { const cx = w * .5, cy = y0 + h * .76, bw = w * .15, bh = h * .07; g.fillStyle = goldG(g, cx - bw, cy - bh, cx + bw, cy + bh); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + s * bw, cy - bh); g.lineTo(cx + s * bw, cy + bh); g.closePath(); g.fill(); } g.beginPath(); g.arc(cx, cy, bh * .55, 0, TAU); g.fill(); }
  if (k === 1) { g.strokeStyle = goldG(g, w * .55, y0, w * .8, y0 + h * .5); g.lineWidth = Math.max(1.5, w * .028); g.beginPath(); g.arc(w * .65, y0 + h * .27, w * .1, 0, TAU); g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(w * .74, y0 + h * .32); g.quadraticCurveTo(w * .86, y0 + h * .5, w * .8, y0 + h * .7); g.stroke();
    g.fillStyle = 'rgba(200,230,255,.18)'; g.beginPath(); g.arc(w * .65, y0 + h * .27, w * .09, 0, TAU); g.fill(); }
  if (k === 2) { const cy = y0 + h * .07, cw = w * .2, ch = h * .16; g.fillStyle = goldG(g, w * .5 - cw, cy - ch, w * .5 + cw, cy); g.beginPath(); g.moveTo(w * .5 - cw, cy); g.lineTo(w * .5 - cw, cy - ch * .7); g.lineTo(w * .5 - cw * .5, cy - ch * .35); g.lineTo(w * .5, cy - ch); g.lineTo(w * .5 + cw * .5, cy - ch * .35); g.lineTo(w * .5 + cw, cy - ch * .7); g.lineTo(w * .5 + cw, cy); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(90,60,10,.6)'; g.lineWidth = .8; g.stroke(); L3.gem(w * .5, cy - ch * .25, w * .035, PA.rubin, { shadow: false, sparkle: false }); }
};
const G3 = () => { const b = M.grid(3), rh = Math.min(b.c * 1.4, (K.H - 206) / 3); b.rh = rh; b.y0 = Math.max(104, (K.H - rh * 3) / 2 + 16); return b; };
const at = i => [g.x0 + (i % 3 + .5) * g.c, g.y0 + (Math.floor(i / 3) + .5) * g.rh + g.rh * .24];
const moleS = (c, k) => { const w = c * .6, h = Math.min(c * .86, g.rh * .68); return spr('wh-mole' + k + ':' + Math.round(c) + 'x' + Math.round(h), w, h * 1.25, (gg) => drawMole(gg, w, h, h * .25, k)); };
const holeDims = c => { const rx = c * .36, ry = c * .14; return { rx, ry, ox: rx * 1.2, oy: ry * 1.38 }; };
const ring = (g, cx, cy, d) => { g.beginPath(); g.ellipse(cx, cy, d.ox, d.oy, 0, 0, TAU); g.ellipse(cx, cy, d.rx, d.ry, 0, 0, TAU); };
const holeBack = c => { const d = holeDims(c), W = d.ox * 2 + 10, H = d.oy * 2 + 16; return spr('wh-hb' + Math.round(c), W, H, gg => { const cx = W / 2, cy = d.oy + 5;
  L3.shadow(cx + 3, cy + 6, d.ox * 1.05, d.oy * 1.1, .55);
  ring(gg, cx, cy, d); gg.fillStyle = goldG(gg, cx - d.ox, cy - d.oy, cx + d.ox, cy + d.oy); gg.fill('evenodd');
  const q = gg.createLinearGradient(0, cy - d.ry, 0, cy + d.ry); q.addColorStop(0, '#3a2c12'); q.addColorStop(.45, '#0a0806'); q.addColorStop(1, '#000'); gg.fillStyle = q; gg.beginPath(); gg.ellipse(cx, cy, d.rx, d.ry, 0, 0, TAU); gg.fill();
  gg.strokeStyle = 'rgba(255,243,196,.7)'; gg.lineWidth = 1; gg.beginPath(); gg.ellipse(cx, cy, d.ox - .5, d.oy - .5, 0, Math.PI * 1.05, Math.PI * 1.75); gg.stroke(); }); };
const rimFront = c => { const d = holeDims(c), W = d.ox * 2 + 10, H = d.oy * 2 + 16; return spr('wh-rf' + Math.round(c), W, H, gg => { const cx = W / 2, cy = d.oy + 5;
  gg.save(); gg.beginPath(); gg.rect(0, cy, W, H); gg.clip(); ring(gg, cx, cy, d); const q = gg.createLinearGradient(0, cy, 0, cy + d.oy); q.addColorStop(0, '#fff0b8'); q.addColorStop(.4, '#d4af37'); q.addColorStop(1, '#6d4f15'); gg.fillStyle = q; gg.fill('evenodd');
  gg.strokeStyle = 'rgba(255,250,225,.85)'; gg.lineWidth = 1.2; gg.beginPath(); gg.ellipse(cx, cy, d.rx, d.ry, 0, .1, Math.PI - .1); gg.stroke(); gg.restore(); }); };
const malletS = c => { const HL = c * .44, HD = c * .2, Lh = c * .62, w = HL + 12, h = Lh + HD + 10; return spr('wh-mal' + Math.round(c), w, h, gg => { const cx = w / 2, hy = h - 4 - Lh;
  let q = gg.createLinearGradient(cx - 4, 0, cx + 4, 0); q.addColorStop(0, '#8a5a32'); q.addColorStop(.5, '#5a3519'); q.addColorStop(1, '#2a170a'); gg.fillStyle = q; rr(gg, cx - c * .03, hy, c * .06, Lh, c * .03); gg.fill();
  gg.fillStyle = goldG(gg, cx - 6, 0, cx + 6, 0); gg.fillRect(cx - c * .035, h - 4 - c * .08, c * .07, c * .05);
  q = gg.createLinearGradient(0, hy - HD / 2, 0, hy + HD / 2); q.addColorStop(0, '#fff3c4'); q.addColorStop(.3, '#e3c063'); q.addColorStop(.75, '#8a6a22'); q.addColorStop(1, '#5d440f'); gg.fillStyle = q; rr(gg, cx - HL / 2, hy - HD / 2, HL, HD, HD * .3); gg.fill();
  gg.fillStyle = '#b8283f'; gg.fillRect(cx - HL * .07, hy - HD / 2, HL * .14, HD);
  for (const s of [-1, 1]) { const e = gg.createLinearGradient(0, hy - HD / 2, 0, hy + HD / 2); e.addColorStop(0, '#fffaf0'); e.addColorStop(1, '#bfb299'); gg.fillStyle = e; gg.beginPath(); gg.ellipse(cx + s * HL / 2, hy, HD * .16, HD * .5, 0, 0, TAU); gg.fill(); } }); };
M.add({ id: 'whack', start() { t = 30; sc = 0; mol = Array(9).fill(0); up = Array(9).fill(0); hit = Array(9).fill(0); kind = Array(9).fill(0); sp = 0; combo = 0; lastHit = -1e9; mal = null; fresh(); },
  draw(now, dt) { RAW(() => { g = G3(); const ov = M.over(); dt = slow(dt); t -= dt; sp -= dt; const c = g.c; if (!ov) tickT(t);
    if (sp <= 0 && !ov) { const i = rnd(9); if (!mol[i]) { mol[i] = Math.max(.5, 1.1 - sc * .012); kind[i] = rnd(3); const [ex, ey] = at(i); M.beep(190, 300, .05, 'triangle', .025); shards(ex, ey, '#7a5538', 5, 120, { dir: -Math.PI / 2, spread: 2, size: .7, round: true, life: .7 }); } sp = Math.max(.35, .8 - sc * .01); }
    const sx = Math.max(6, g.x0 - c * .32), sw = g.s + 2 * (g.x0 - sx); L3.stage({ mat: 'felt', x: sx, y: g.y0 - c * .14, w: sw, h: g.rh * 3 + c * .3 }); motes(now, 12, .35);
    const d = holeDims(c), hb = holeBack(c), rf2 = rimFront(c);
    for (let i = 0; i < 9; i++) { if (mol[i] > 0) mol[i] = Math.max(0, mol[i] - dt); const tg = mol[i] > 0 && !ov ? 1 : 0; up[i] += (tg - up[i]) * Math.min(1, dt * (tg ? 14 : hit[i] > 0 ? 7 : 10)); if (up[i] < .005) up[i] = 0; hit[i] = Math.max(0, hit[i] - dt * 2.4);
      const [cx, hy] = at(i);
      ctx.drawImage(hb, cx - hb.lw / 2, hy - d.oy - 5, hb.lw, hb.lh);
      if (up[i] > 0) { const im = moleS(c, kind[i]), e = eb(up[i]), sq = hit[i], vu = RD() || !tg ? 0 : 1 - up[i], sw = RD() || sq ? 0 : Math.sin(now / 190 + i * 2) * .045 * up[i] + (tg && mol[i] < .2 ? Math.sin(now / 22) * .05 : 0), sxx = 1 + .24 * sq - .2 * vu, syy = 1 - .32 * sq + .24 * vu, mh = im.lh, mw = im.lw, baseY = hy + d.ry * 1.15 + (1 - e) * mh * 1.05;
        ctx.save(); ctx.beginPath(); ctx.rect(cx - d.rx * 1.6, hy - mh * 1.8, d.rx * 3.2, mh * 1.8); ctx.ellipse(cx, hy, d.rx, d.ry, 0, 0, TAU); ctx.clip();
        ctx.save(); ctx.translate(cx, baseY); ctx.rotate(sw); ctx.drawImage(im, -mw * sxx / 2, -mh * syy, mw * sxx, mh * syy); ctx.restore();
        const q = ctx.createLinearGradient(0, hy - d.ry, 0, hy + d.ry); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = q; ctx.beginPath(); ctx.ellipse(cx, hy, d.rx, d.ry, 0, 0, TAU); ctx.fill(); ctx.restore();
        ctx.drawImage(rf2, cx - rf2.lw / 2, hy - d.oy - 5, rf2.lw, rf2.lh);
        if (e > .7 && !sq) for (const s of [-1, 1]) { const px = cx + s * mw * .3, py = hy + d.ry * .95; ctx.fillStyle = '#8a6343'; ctx.beginPath(); ctx.ellipse(px, py, c * .055, c * .03, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,230,200,.35)'; ctx.beginPath(); ctx.ellipse(px - c * .012, py - c * .01, c * .03, c * .012, 0, 0, TAU); ctx.fill(); }
        if (sq > 0) for (let k = 0; k < 3; k++) { const a = now / 140 + k * TAU / 3, x = cx + Math.cos(a) * mw * .45, y = baseY - mh * syy * .85 + Math.sin(a) * c * .04; ctx.fillStyle = '#f6e3a1'; ctx.beginPath(); for (let j = 0; j < 8; j++) { const rr2 = j % 2 ? 2 : 6, aa = j * Math.PI / 4 + now / 200; ctx.lineTo(x + Math.cos(aa) * rr2, y + Math.sin(aa) * rr2); } ctx.closePath(); ctx.fill(); }
      } else ctx.drawImage(rf2, cx - rf2.lw / 2, hy - d.oy - 5, rf2.lw, rf2.lh);
    }
    drawPT(dt);
    if (mal) { const age = now - mal.t0, im = malletS(c), Lh = c * .62, th0 = -.9, th = th0 + (age < 90 ? .95 * (1 - age / 90) : 0), a = age < 170 ? 1 : 1 - (age - 170) / 150;
      if (a <= 0) mal = null; else { ctx.save(); ctx.globalAlpha = a; ctx.translate(mal.x + .78 * Lh, mal.y + .62 * Lh); ctx.rotate(th); ctx.drawImage(im, -im.lw / 2, -(im.lh - 4), im.lw, im.lh); ctx.restore(); } }
    const bw = Math.min(300, K.W - 120), by = 66, p = cl(t / 30, 0, 1); ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, K.W / 2 - bw / 2, by, bw, 5, 2.5); ctx.fill();
    ctx.fillStyle = t < 5 ? PA.rubin : goldG(ctx, 0, by, 0, by + 5); rr(ctx, K.W / 2 - bw / 2, by, bw * p, 5, 2.5); ctx.fill();
    hud3([['Zeit', Math.ceil(Math.max(t, 0)) + ' s'], ['Treffer', sc]]);
    if (t <= 0 && !ov) { pop('Zeit!', K.W / 2, K.H * .46, { size: 44 }); M.beep(880, 440, .3, 'triangle', .06); end(sc, [sc + ' Treffer']); } }); },
  down(m) { mal = { x: m.x, y: m.y, t0: K.frameNow }; const gx = Math.floor((m.x - g.x0) / g.c), gy = Math.floor((m.y - g.y0) / g.rh), i = gx >= 0 && gy >= 0 && gx < 3 && gy < 3 ? gy * 3 + gx : -1; if (i < 0 || mol[i] <= 0) { combo = 0; miss(m.x, m.y); return; } { mol[i] = 0; hit[i] = 1; sc++; M.ok();
    const c = g.c, [cx, hy] = at(i), cy = hy - g.rh * .3; combo = K.frameNow - lastHit < 1100 ? combo + 1 : 1; lastHit = K.frameNow;
    shards(cx, cy, PA.gold, 12, 230); shards(cx, hy, '#7a5538', 6, 150, { dir: -Math.PI / 2, spread: 2.4, round: true }); serB(combo); fly(gemS(PA.gold, 'round', 14), cx, cy, .8); K.fx.shake(3, 120); FX('shock', cx, cy, { r: 60, ms: 320, w: 6 }); FX('haptic', 10); pop(combo >= 3 ? 'Serie ×' + combo : '+1', cx, cy - c * .2, { size: combo >= 3 ? 24 : 26 }); } } }); }

/* =====================================================================
   PUNKTJAGD – Juwelen in Goldfassung auf Samt
   ===================================================================== */
{ let d, sc, lives, streak, rings;
const CUTS = ['round', 'hex', 'square', 'diamond'];
const nd = () => { const life = Math.max(.55, 1.4 - sc * .03); d = { x: rf(60, K.W - 60), y: rf(120, K.H - 60), t: life, life, c: pick(JW), cut: pick(CUTS), born: K.frameNow }; };
const baseS = () => spr('td-base', 92, 92, g => { const c = 46;
  let q = g.createRadialGradient(c - 10, c - 12, 4, c, c, 36); q.addColorStop(0, '#fff3c4'); q.addColorStop(.45, '#d4af37'); q.addColorStop(.85, '#7a5a1c'); q.addColorStop(1, '#4d3810'); g.fillStyle = q; g.beginPath(); g.arc(c, c, 34, 0, TAU); g.fill();
  q = g.createRadialGradient(c, c - 6, 2, c, c, 27); q.addColorStop(0, '#2a241b'); q.addColorStop(1, '#050403'); g.fillStyle = q; g.beginPath(); g.arc(c, c, 26, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,248,220,.6)'; g.lineWidth = 1; g.beginPath(); g.arc(c, c, 33, Math.PI * 1.0, Math.PI * 1.7); g.stroke();
  g.fillStyle = '#f6e3a1'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.arc(c + Math.cos(a) * 30, c + Math.sin(a) * 30, 1.3, 0, TAU); g.fill(); } });
M.add({ id: 'tapdot', start() { sc = 0; lives = 3; streak = 0; rings = []; fresh(); nd(); },
  draw(now, dt) { RAW(() => { const ov = M.over(); dt = slow(dt); if (!ov) d.t -= dt;
    ctx.drawImage(fullBg('td-bg', () => { const s = L3.stage({ mat: 'velvet', y: 76 }), g = K.ctx; g.strokeStyle = 'rgba(246,227,161,.07)'; g.lineWidth = 1; for (let r = 60; r < Math.max(s.w, s.h); r += 60) { g.beginPath(); g.arc(s.x + s.w / 2, s.y + s.h / 2, r, 0, TAU); g.stroke(); } }), 0, 0, K.W, K.H); motes(now, 18, .5);
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i], a = (now - r.t0) / 520; if (a >= 1) { rings.splice(i, 1); continue; } ctx.strokeStyle = SH(r.c, 1.5, (1 - a) * .8); ctx.lineWidth = 3 * (1 - a) + .5; ctx.beginPath(); ctx.arc(r.x, r.y, 30 + eo(a) * 60, 0, TAU); ctx.stroke(); }
    const s = RD() ? 1 : eb((now - d.born) / 240), p = cl(d.t / d.life, 0, 1), bob = RD() ? 0 : Math.sin(now / 260) * 1.5;
    if (!ov) { shadow(d.x + 5, d.y + 30 * s, 36 * s, 11 * s, .9);
    ctx.drawImage(baseS(), d.x - 46 * s, d.y - 46 * s, 92 * s, 92 * s);
    ctx.strokeStyle = 'rgba(244,236,216,.22)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(d.x, d.y, (26 + 34 * p) * s + 12, 0, TAU); ctx.stroke(); if (p < .35 && !RD()) glow(d.x, d.y, 62, PA.rubin, (.35 - p) * 1.6 * (.6 + .4 * Math.sin(now / 45)));
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(d.x, d.y, 40 * s, 0, TAU); ctx.stroke();
    ctx.strokeStyle = p > .3 ? goldG(ctx, d.x - 40, d.y - 40, d.x + 40, d.y + 40) : PA.rubin; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(d.x, d.y, 40 * s, -Math.PI / 2, -Math.PI / 2 + TAU * p); ctx.stroke(); ctx.lineCap = 'butt';
    glow(d.x, d.y - 2 + bob, 40 * s, d.c, .45);
    blit(gemS(d.c, d.cut, 20), d.x + (p < .35 && !RD() ? Math.sin(now / 18) * 1.4 : 0), d.y - 2 + bob, { s: s * (RD() ? 1 : 1 + .05 * Math.sin(now / 150)) }); }
    drawPT(dt);
    if (d.t <= 0 && !ov) { pop('Zu spät', d.x, Math.max(136, d.y - 46), { size: 18, color: '#e0566a' }); lives--; M.bad(); streak = 0; shards(d.x, d.y, PA.rubin, 12, 200); if (lives <= 0) { end(sc, [sc + ' Punkte getroffen']); } nd(); }
    hud3([['Punkte', sc], ['Serie', streak]], Math.max(0, lives)); }); },
  down(m) { if (Math.hypot(m.x - d.x, m.y - d.y) <= 42) { sc++; streak++; M.ok(); rings.push({ x: d.x, y: d.y, t0: K.frameNow, c: d.c }); shards(d.x, d.y, d.c, 14, 260); serB(streak); fly(gemS(d.c, d.cut, 20), d.x, d.y, .75);
    pop(streak > 0 && streak % 5 === 0 ? 'Serie ×' + streak : '+1', d.x, Math.max(132, d.y - 46), { size: streak % 5 === 0 ? 28 : 22 }); if (streak % 5 === 0) { K.fx.flash(.07, 220); FX('shock', d.x, d.y, { r: 130 }); } FX('haptic', 8); nd(); } else miss(m.x, m.y); } }); }

/* =====================================================================
   FANGEN – Juwelenregen in einen goldenen Pokal, Bühne mit Samtvorhang
   ===================================================================== */
{ let px, it, sc, lives, sp, pile, tilt, lastPx, bt, vis, ser;
const SO = () => ({ y: 64, h: K.H - 68 }), by = () => K.H - 56, CUTS = ['round', 'hex', 'square', 'diamond', 'heart'];
const mv = x => { px = Math.max(40, Math.min(K.W - 40, x)); };
const bgS = () => fullBg('ct-bg', g => { const s = L3.stage(Object.assign({ mat: 'velvet' }, SO())), fy = by() - 14, bot = s.y + s.h;
  g.save(); rr(g, s.x, s.y, s.w, s.h, 18); g.clip();
  for (let x = s.x - 10; x < s.x + s.w; x += 38) { const q = g.createLinearGradient(x, 0, x + 38, 0); q.addColorStop(0, 'rgba(0,0,0,.32)'); q.addColorStop(.45, 'rgba(255,190,190,.07)'); q.addColorStop(1, 'rgba(0,0,0,.32)'); g.fillStyle = q; g.fillRect(x, s.y, 38, fy - s.y); }
  const tq = g.createLinearGradient(0, s.y, 0, s.y + 40); tq.addColorStop(0, 'rgba(0,0,0,.55)'); tq.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = tq; g.fillRect(s.x, s.y, s.w, 40);
  g.fillStyle = goldG(g, 0, s.y, 0, s.y + 12); for (let x = s.x; x < s.x + s.w; x += 26) { g.beginPath(); g.moveTo(x, s.y); g.lineTo(x + 26, s.y); g.lineTo(x + 13, s.y + 11); g.closePath(); g.fill(); }
  const fq = g.createLinearGradient(0, fy, 0, bot); fq.addColorStop(0, '#3a2412'); fq.addColorStop(1, '#5e3b1f'); g.fillStyle = fq; g.fillRect(s.x, fy, s.w, bot - fy);
  const vx = K.W / 2, vy = fy - 420; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; for (let xf = -K.W; xf < 2 * K.W; xf += 46) { const k = (fy - vy) / (bot - vy); g.beginPath(); g.moveTo(vx + (xf - vx) * k, fy); g.lineTo(xf, bot); g.stroke(); }
  g.fillStyle = 'rgba(255,220,160,.07)'; g.fillRect(s.x, fy, s.w, (bot - fy) * .4);
  g.fillStyle = goldG(g, 0, fy - 2, 0, fy + 2); g.fillRect(s.x, fy - 1.5, s.w, 3); g.restore(); });
const bowlBack = () => spr('ct-bb', 116, 70, g => { const cx = 58, cy = 16;
  L3.shadow(cx, 58, 46, 7, .6);
  g.beginPath(); g.ellipse(cx, cy, 50, 32, 0, 0, Math.PI); g.closePath(); let q = g.createLinearGradient(cx - 50, 0, cx + 50, 0); q.addColorStop(0, '#8a6a22'); q.addColorStop(.18, '#fff3c4'); q.addColorStop(.42, '#d4af37'); q.addColorStop(.8, '#7a5a1c'); q.addColorStop(1, '#4d3810'); g.fillStyle = q; g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(cx - 26, cy + 12, 4, 12, -.35, 0, TAU); g.fill();
  g.fillStyle = q; g.fillRect(cx - 6, cy + 30, 12, 8); g.beginPath(); g.ellipse(cx, cy + 40, 22, 5, 0, 0, TAU); g.fill();
  g.fillStyle = PA.rubin; g.beginPath(); g.ellipse(cx, cy + 34, 4, 3, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(cx, cy, 50, 10, 0, 0, TAU); g.ellipse(cx, cy, 45, 7.5, 0, 0, TAU); g.fillStyle = goldG(g, cx - 50, cy - 10, cx + 50, cy + 10); g.fill('evenodd');
  q = g.createLinearGradient(0, cy - 7.5, 0, cy + 7.5); q.addColorStop(0, '#2a1d08'); q.addColorStop(1, '#a07a28'); g.fillStyle = q; g.beginPath(); g.ellipse(cx, cy, 45, 7.5, 0, 0, TAU); g.fill(); });
const bowlFront = () => spr('ct-bf', 116, 70, g => { const cx = 58, cy = 16; g.save(); g.beginPath(); g.rect(0, cy, 116, 30); g.clip();
  g.beginPath(); g.ellipse(cx, cy, 50, 10, 0, 0, TAU); g.ellipse(cx, cy, 45, 7.5, 0, 0, TAU); const q = g.createLinearGradient(0, cy, 0, cy + 10); q.addColorStop(0, '#fff3c4'); q.addColorStop(1, '#9c7a24'); g.fillStyle = q; g.fill('evenodd'); g.restore(); });
const bombS = () => spr('ct-bomb', 44, 48, g => { L3.sphere(22, 28, 15, '#2b2620', { shadow: false }); g.strokeStyle = goldG(g, 7, 20, 37, 36); g.lineWidth = 2.5; g.beginPath(); g.ellipse(22, 28, 15, 5, 0, 0, TAU); g.stroke();
  g.fillStyle = goldG(g, 18, 9, 26, 15); g.fillRect(18, 10, 8, 5); g.strokeStyle = '#c9bfa8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(22, 10); g.quadraticCurveTo(26, 3, 31, 4); g.stroke(); });
M.add({ id: 'catch', start() { px = lastPx = K.W / 2; it = []; sc = 0; lives = 3; sp = 0; pile = []; tilt = 0; bt = 0; vis = px; ser = 0; fresh(); },
  draw(now, dt) { RAW(() => { const ov = M.over(); dt = slow(dt); sp -= dt; const st = stageG(SO()), B = by(); vis += (px - vis) * (RD() ? 1 : Math.min(1, dt * 34));
    if (sp <= 0 && !ov) { it.push({ x: rf(Math.max(30, st.x + 14), Math.min(K.W - 30, st.x + st.w - 14)), y: 70, v: rf(150, 210) + sc * 3, bomb: Math.random() < .2, c: pick(JW), cut: pick(CUTS), rot: rf(0, TAU), vr: rf(-2.5, 2.5) }); sp = Math.max(.35, .9 - sc * .012); }
    ctx.drawImage(bgS(), 0, 0, K.W, K.H); glow(K.W / 2 + (vis - K.W / 2) * .5, K.H * .34, K.W * .55, PA.bernstein, .16); glow(vis, B - 30, 120, PA.goldL, .2); motes(now, 14, .5, (K.W / 2 - vis) * .4);
    const vx = (vis - lastPx) / Math.max(dt, .001); lastPx = vis; tilt += (cl(vx * .00035, -.16, .16) - tilt) * Math.min(1, dt * 10); bt = Math.max(0, bt - dt * 4);
    for (let i = it.length - 1; i >= 0; i--) { const o = it[i], py0 = o.y; o.y += o.v * dt; o.rot += o.vr * dt;
      const k = cl((o.y - 70) / (B - 70), 0, 1); shadow(o.x, B + 18, 16 * (.35 + .65 * k), 4 * (.35 + .65 * k), .55 * k);
      if (!ov && py0 < B + 14 && o.y > B - 10 && Math.abs(o.x - px) < 54) { it.splice(i, 1); if (o.bomb) { M.bad(); K.fx.flash(.25, 360); K.fx.shake(12, 420); shards(o.x, o.y, '#3a3328', 18, 320); shards(o.x, o.y, PA.bernstein, 20, 360); if (!RD()) K.fx.burst(o.x, o.y, { n: 26, speed: 300, life: 800, size: 1, dir: -Math.PI / 2, spread: 3 }); end(sc, ['Bombe erwischt']); } else { sc++; ser++; M.beep(600, 900, .1); serB(ser % 10); bt = 1; if (ser % 5 === 0) pop('Serie ×' + ser, px, B - 74, { size: 22 }); pile.push({ c: o.c, cut: o.cut, dx: rf(-26, 26) }); if (pile.length > 7) pile.shift(); shards(px, B - 6, o.c, 10, 180, { dir: -Math.PI / 2, spread: 2 }); pop('+1', px, B - 40); } continue; }
      if (o.y > B + 26) { it.splice(i, 1); if (ov) continue; if (!o.bomb) { lives--; ser = 0; M.bad(); pop('Verloren', cl(o.x, 60, K.W - 60), B - 16, { size: 16, color: '#e0566a' }); shards(o.x, B + 16, o.c, 12, 200, { dir: -Math.PI / 2, spread: 2.2 }); if (lives <= 0) end(sc, [sc + ' gefangen']); } else shards(o.x, B + 16, '#4a463f', 8, 120, { dir: -Math.PI / 2, round: true, g: -40 }); continue; }
      if (o.bomb) { glow(o.x, o.y, 30, PA.rubin, .35); blit(bombS(), o.x, o.y - 4); const fl = RD() ? 1 : .6 + .4 * Math.sin(now / 40 + i); glow(o.x + 9, o.y - 20, 10 * fl, PA.bernstein, .9); }
      else { ctx.globalAlpha = .18; ctx.fillStyle = SH(o.c, 1.4); ctx.fillRect(o.x - 1, o.y - 34, 2, 22); ctx.globalAlpha = 1; blit(gemS(o.c, o.cut, 14), o.x, o.y, { rot: o.rot }); } }
    const s = 1 + .08 * bt; ctx.save(); ctx.translate(vis, B + 8); ctx.rotate(tilt); ctx.scale(s, 2 - s);
    const bb = bowlBack(); ctx.drawImage(bb, -58, -24, 116, 70);
    pile.forEach((p, j) => blit(gemS(p.c, p.cut, 14), p.dx * .9, -16 - (j % 3) * 2, { s: .55 }));
    ctx.drawImage(bowlFront(), -58, -24, 116, 70); ctx.restore();
    if (bt > 0) glow(vis, B, 70, PA.gold, bt * .5);
    drawPT(dt);
    hud3([['Gefangen', sc]], Math.max(0, lives)); }); },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 44); if (e.code === 'ArrowRight') mv(px + 44); } }); }

/* =====================================================================
   AUSWEICHEN – Onyx-Tisch mit Goldintarsien, Rubinblöcke, Perle
   ===================================================================== */
{ let px, ob, t, sp, scroll, hist, st, vis, lv, ms;
const SO = { mat: 'onyx', y: 64 }, PY = () => K.H - 60;
const mv = x => { const s = st || stageG(SO); px = Math.max(s.x + 15, Math.min(s.x + s.w - 15, x)); };
const blockS = (w, c) => spr('dg' + w + c, w + 20, 46, () => L3.block(10, 6, w, 22, c, { depth: 9, r: 7, shadow: false }));
M.add({ id: 'dodge', start() { st = stageG(SO); px = K.W / 2; ob = []; t = 0; sp = 0; scroll = 0; hist = []; vis = px; lv = 0; ms = 10; fresh(); },
  draw(now, dt) { RAW(() => { st = stageG(SO); const ov = M.over(); dt = slow(dt); if (!ov) t += dt; sp -= dt; scroll += (180 + t * 6) * dt; const P = PY(), v0 = vis; vis += (px - vis) * (RD() ? 1 : Math.min(1, dt * 36)); lv += (cl((vis - v0) / Math.max(dt, .004) / 900, -1, 1) - lv) * Math.min(1, dt * 12);
    if (sp <= 0 && !ov) { const w = rf(40, 100); ob.push({ x: rf(st.x, st.x + st.w - w), w, y: 60, v: rf(190, 270) + t * 6, c: Math.random() < .25 ? PA.amethyst : PA.rubin }); sp = Math.max(.22, .65 - t * .008); }
    ctx.drawImage(fullBg('dg-bg', () => { const s = L3.stage(SO), g = K.ctx; g.strokeStyle = 'rgba(212,175,55,.10)'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { const x = s.x + s.w * k / 4; g.beginPath(); g.moveTo(x, s.y); g.lineTo(x, s.y + s.h); g.stroke(); } }), 0, 0, K.W, K.H);
    ctx.save(); rr(ctx, st.x, st.y, st.w, st.h, 16); ctx.clip(); const par = (st.x + st.w / 2 - vis) * .06; ctx.fillStyle = 'rgba(212,175,55,.05)'; for (let k = -1; k < 5; k++) ctx.fillRect(st.x + st.w * (k + .3) / 4 + par * 2, st.y, st.w * .1, st.h); ctx.fillStyle = 'rgba(246,227,161,.1)'; for (let y = st.y + (scroll % 72) - 72; y < st.y + st.h; y += 72) ctx.fillRect(st.x, y, st.w, 1.2);
    if (!RD()) { ctx.fillStyle = '#f6e3a1'; for (let k = 0; k < 14; k++) { const z = .5 + (k * 29 % 50) / 50, y = st.y + ((k * 151 + scroll * z * 1.3) % st.h); ctx.globalAlpha = .1 * z + cl(t / 60, 0, .12); ctx.fillRect(st.x + (k * 97.3 % st.w) + par * z, y, 1.4, 16 * z + t * .3); } ctx.globalAlpha = 1; }
    if (!RD()) { hist.unshift(vis); if (hist.length > 12) hist.pop(); hist.forEach((x, k) => { if (k) { ctx.globalAlpha = .22 * (1 - k / 12); ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.arc(x, P + k * 7, 13 - k * .7, 0, TAU); ctx.fill(); } }); ctx.globalAlpha = 1; }
    let dead = false;
    for (let i = ob.length - 1; i >= 0; i--) { const o = ob[i]; o.y += o.v * dt; const wr = Math.round(o.w);
      shadow(o.x + o.w / 2 + 7, o.y + 26, o.w * .62, 13, .8);
      if (o.y > P - 150) glow(o.x + o.w / 2, o.y + 12, o.w * .7, o.c, .25);
      const im = blockS(wr, o.c); ctx.drawImage(im, o.x - 10, o.y - 6, im.lw, im.lh);
      if (!ov && crect(px, P, 13, o.x, o.y, o.w, 22)) dead = true;
      if (!ov && !o.pass && o.y > P + 14) { o.pass = true; const gap = Math.max(o.x - px, px - (o.x + o.w)); if (gap > 0 && gap < 22) { pop('Knapp!', px, P - 34, { size: 20 }); M.beep(900, 1300, .06, 'sine', .04); if (!RD()) K.fx.burst(gap === o.x - px ? o.x : o.x + o.w, P, { n: 7, speed: 130, life: 420, size: .5, gravity: 40, kinds: [1, 2] }); } }
      if (o.y > K.H) ob.splice(i, 1); }
    if (!ov) { const sq = Math.abs(lv); shadow(vis + 4, P + 12, 15, 5, .8); glow(vis, P, 38, PA.saphir, .4); blit(ballS(PA.perle, 14), vis, P, { sx: 1 + .22 * sq, sy: 1 - .16 * sq }); }
    drawPT(dt); ctx.restore();
    hud3([['Zeit', t.toFixed(1) + ' s'], ['Punkte', Math.round(t * 10)]]);
    if (!ov && t >= ms) { pop(ms + ' s', K.W / 2, K.H * .4, { size: 34 }); M.beep(700, 1050, .12, 'sine', .05); ms += 10; }
    if (dead) { M.bad(); K.fx.flash(.2, 300); K.fx.shake(11, 400); shards(px, P, PA.perle, 26, 320); if (!RD()) K.fx.burst(px, P, { n: 18, speed: 220, life: 700, size: .8 }); end(t * 10, ['Überlebt: ' + t.toFixed(1) + ' s']); } }); },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 40); if (e.code === 'ArrowRight') mv(px + 40); } }); }

/* =====================================================================
   HÜPFER – Goldkugel rollt durch eine Säulenhalle über polierten Onyx
   ===================================================================== */
{ let y, vy, ob, sp, dist, speed, land, rot, air, want, ms;
/* Tipper kurz vor der Landung (≤ 0,11 s) wird gemerkt und beim Aufsetzen ausgeführt */
const jump = () => { if (M.over()) return; if (y <= .5) { want = -1e9; vy = 720; M.beep(400, 700, .1); if (!RD()) K.fx.burst(86, K.H * .72, { n: 5, speed: 90, life: 380, size: .45, dir: Math.PI, spread: 1.2, gravity: 60, kinds: [1] }); } else { want = K.frameNow; } };
const winS = hz => spr('jp-win' + Math.round(hz), 300, hz, g => { for (const x of [36, 186]) { const w = 78, t0 = Math.max(70, hz - 560), b = hz - 236; if (b - t0 < 60) continue; const path = () => { g.beginPath(); g.moveTo(x, b); g.lineTo(x, t0 + w / 2); g.arc(x + w / 2, t0 + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, b); g.closePath(); };
  const q = g.createLinearGradient(0, t0, 0, b); q.addColorStop(0, 'rgba(92,118,190,.34)'); q.addColorStop(.6, 'rgba(70,72,130,.22)'); q.addColorStop(1, 'rgba(212,150,70,.20)'); path(); g.fillStyle = q; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(244,236,216,.6)'; for (let i = 0; i < 9; i++) g.fillRect(x + (i * 31.7) % w, t0 + 14 + (i * 53.3) % ((b - t0) * .7), 1.4, 1.4); g.restore();
  g.strokeStyle = 'rgba(212,175,55,.42)'; g.lineWidth = 2; path(); g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(x + w / 2, t0); g.lineTo(x + w / 2, b); for (let yy = t0 + w / 2; yy < b; yy += 62) { g.moveTo(x, yy); g.lineTo(x + w, yy); } g.stroke(); } });
const farS = () => spr('jp-far', 480, 230, g => { for (let i = 0; i < 4; i++) { const x = 30 + i * 120; const q = g.createLinearGradient(x, 0, x + 34, 0); q.addColorStop(0, 'rgba(212,175,55,.05)'); q.addColorStop(.4, 'rgba(246,227,161,.16)'); q.addColorStop(1, 'rgba(120,90,30,.05)'); g.fillStyle = q; g.fillRect(x, 26, 34, 190);
  g.fillStyle = 'rgba(212,175,55,.16)'; g.fillRect(x - 6, 16, 46, 10); g.fillRect(x - 6, 214, 46, 10); g.strokeStyle = 'rgba(212,175,55,.10)'; g.lineWidth = 2; g.beginPath(); g.arc(x + 77, 26, 43, Math.PI, 0); g.stroke(); } g.fillStyle = 'rgba(212,175,55,.12)'; g.fillRect(0, 6, 480, 10); });
const colS = (w, h) => spr('jp-col' + w + 'x' + h, w + 14, h + 14, g => { const x = 7, y0 = 7, W = w, H = h;
  const q = g.createLinearGradient(x, 0, x + W, 0); q.addColorStop(0, '#4a4136'); q.addColorStop(.3, '#2b2620'); q.addColorStop(.7, '#15130f'); q.addColorStop(1, '#0a0908'); g.fillStyle = q; g.fillRect(x + 2, y0 + 6, W - 4, H - 10);
  g.strokeStyle = 'rgba(246,227,161,.12)'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + 2 + (W - 4) * k / 4, y0 + 8); g.lineTo(x + 2 + (W - 4) * k / 4, y0 + H - 6); g.stroke(); }
  g.fillStyle = goldG(g, x - 3, y0, x + W + 3, y0 + 7); g.fillRect(x - 3, y0, W + 6, 7); g.fillRect(x - 3, y0 + H - 5, W + 6, 5); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x - 3, y0, W + 6, 1);
  L3.gem(x + W / 2, y0 - 1, Math.min(6, W * .22), PA.rubin, { shadow: false, sparkle: false }); });
M.add({ id: 'jump', start() { y = 0; vy = 0; ob = []; sp = 1; dist = 0; speed = 260; land = 0; rot = 0; air = false; want = -1e9; ms = 100; fresh(); },
  draw(now, dt) { RAW(() => { const ov = M.over(); dt = slow(dt); const gy = K.H * .72, hz = gy - 36; speed = Math.min(520, 260 + dist * .02); dist += speed * dt; vy -= 1900 * dt; y = Math.max(0, y + vy * dt); if (y <= 0) { vy = 0; if (air) { air = false; land = 1; if (!RD()) K.fx.burst(90, gy, { n: 6, speed: 70, life: 420, size: .45, dir: -Math.PI / 2, spread: 2.6, gravity: 120, kinds: [1] }); if (K.frameNow - want < 110) jump(); } } else air = true;
    land = Math.max(0, land - dt * 6); rot += speed * dt / 18;
    sp -= dt; if (sp <= 0 && !ov) { ob.push({ x: K.W + 20, w: rf(22, 34), h: rf(30, 62) }); sp = rf(.8, 1.5) * 300 / speed; }
    const wi = winS(hz), wo = RD() ? 0 : (dist * .07) % 300; for (let x = -wo; x < K.W; x += 300) ctx.drawImage(wi, x, 0, 300, hz); motes(now, 14, .6, -dist * .12);
    const far = farS(), fo = RD() ? 0 : (dist * .18) % 480; for (let x = -fo; x < K.W; x += 480) ctx.drawImage(far, x, hz - 228, 480, 230);
    if (!RD()) for (let k = 0; k < 6; k++) { const lx = ((k * 260 - dist * .45) % 1560 + 1560) % 1560 - 100; if (lx < K.W + 60) { ctx.strokeStyle = 'rgba(212,175,55,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, hz - 150); ctx.stroke(); glow(lx, hz - 140, 46, PA.bernstein, .35); ctx.fillStyle = goldG(ctx, lx - 6, 0, lx + 6, 0); ctx.beginPath(); ctx.moveTo(lx - 7, hz - 150); ctx.lineTo(lx + 7, hz - 150); ctx.lineTo(lx + 4, hz - 136); ctx.lineTo(lx - 4, hz - 136); ctx.closePath(); ctx.fill(); } }
    ctx.drawImage(fullBg('jp-floor' + Math.round(hz), g => { const q = g.createLinearGradient(0, hz, 0, K.H); q.addColorStop(0, '#2b251d'); q.addColorStop(.25, '#17140f'); q.addColorStop(1, '#0b0a08'); g.fillStyle = q; g.fillRect(0, hz, K.W, K.H - hz);
      g.strokeStyle = 'rgba(212,175,55,.16)'; g.lineWidth = 1; for (let i = 1; i < 7; i++) { const yy = hz + (K.H - hz) * (Math.pow(1.6, i) - 1) / (Math.pow(1.6, 6) - 1); g.globalAlpha = .4 + i * .1; g.beginPath(); g.moveTo(0, yy); g.lineTo(K.W, yy); g.stroke(); } g.globalAlpha = 1;
      const hl = g.createLinearGradient(0, hz, 0, hz + 30); hl.addColorStop(0, 'rgba(255,220,150,.18)'); hl.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = hl; g.fillRect(0, hz, K.W, 30); g.fillStyle = goldG(g, 0, hz - 1, 0, hz + 2); g.fillRect(0, hz - 1, K.W, 2.5); }), 0, 0, K.W, K.H);
    { const vxp = K.W / 2, vyp = hz - 260, k = (hz - vyp) / (K.H - vyp), off = dist % 70; ctx.strokeStyle = 'rgba(212,175,55,.16)'; ctx.lineWidth = 1; ctx.beginPath(); for (let xf = -off - K.W; xf < 2 * K.W; xf += 70) { ctx.moveTo(vxp + (xf - vxp) * k, hz); ctx.lineTo(xf, K.H); } ctx.stroke(); }
    const sy0 = 1 + (air ? Math.min(.14, Math.abs(vy) / 720 * .12) : 0) - .22 * land, sx0 = 1 / Math.max(.7, sy0), R = 18, cy = gy - y - R * sy0;
    let dead = false;
    for (let i = ob.length - 1; i >= 0; i--) { const o = ob[i]; o.x -= speed * dt; const wr = Math.round(o.w), hr = Math.round(o.h), im = colS(wr, hr);
      shadow(o.x + o.w / 2 + 6, gy + 3, o.w * .8, 5, .7); ctx.globalAlpha = .16; ctx.save(); ctx.translate(0, 2 * gy); ctx.scale(1, -1); ctx.drawImage(im, o.x - 7, gy - o.h - 7, im.lw, im.lh); ctx.restore(); ctx.globalAlpha = 1;
      ctx.drawImage(im, o.x - 7, gy - o.h - 7, im.lw, im.lh);
      if (!ov && crect(90, gy - y - 18, 16, o.x, gy - o.h, o.w, o.h)) dead = true; if (!ov && !o.pass && o.x + o.w < 72) { o.pass = true; if (o.near < 14) { pop('Knapp!', 96, gy - y - 54, { size: 19 }); M.beep(900, 1300, .06, 'sine', .035); } } else if (o.x < 106 && o.x + o.w > 74) o.near = Math.min(o.near == null ? 99 : o.near, y - o.h); if (o.x < -60) ob.splice(i, 1); }
    if (!RD() && speed > 360) { const q = (speed - 360) / 160; ctx.fillStyle = `rgba(246,227,161,${.08 + q * .14})`; for (let i = 0; i < 8; i++) ctx.fillRect(K.W - ((dist * 1.5 + i * 173) % (K.W + 160)), hz - 200 + (i * 47.3) % 220, 50 + q * 70, 1.2); }
    if (!ov) { const k = cl(1 - y / 220, .25, 1); shadow(92, gy + 3, R * 1.1 * k, 5 * k, .8 * k);
    const ball = ballS(PA.gold, R); ctx.globalAlpha = .18; ctx.drawImage(ball, 90 - ball.lw / 2 * sx0, gy + y + 2, ball.lw * sx0, ball.lh * sy0); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(90, cy); ctx.scale(sx0, sy0); ctx.drawImage(ball, -ball.lw / 2, -ball.lh / 2); ctx.beginPath(); ctx.arc(0, 0, R - .5, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(80,40,120,.55)'; ctx.lineWidth = 2.5; for (const ph of [0, Math.PI / 2]) { const c = Math.cos(rot + ph); if (Math.sin(rot + ph) > 0) { ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(c) * R, R, 0, 0, TAU); ctx.stroke(); } }
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(-R * .38, -R * .44, R * .22, 0, TAU); ctx.fill(); ctx.restore(); }
    drawPT(dt); if (!ov && dist / 10 >= ms) { pop(ms + ' m', K.W / 2, hz - 250, { size: 36 }); M.beep(700, 1050, .12, 'sine', .05); ms += 100; }
    hud3([['Strecke', Math.floor(dist / 10) + ' m'], ['Tempo', Math.round(speed / 26) + '×']]);
    if (dead) { M.bad(); K.fx.flash(.16, 280); K.fx.shake(10, 380); FX('shock', 90, cy, { r: 120 }); shards(90, cy, PA.gold, 26, 320); end(dist / 10, [Math.floor(dist / 10) + ' Meter weit']); } }); },
  down: jump, key(e) { if (e.code === 'Space' || e.code === 'ArrowUp') jump(); } }); }

/* =====================================================================
   STAPELN – Juwelen-Platten in echter Perspektive auf Marmorsockel
   ===================================================================== */
{ let L, cur, n, offS, deb, flash, dt0, per;
const BH = 30, colOf = i => i === 0 ? PA.gold : JW[(i - 1) % JW.length];
const mk = () => { const w = L[n].w, side = n % 2 ? 1 : -1; cur = { x: side > 0 ? K.W - 30 - w : 30, w, d: -side, v: Math.min(200 + n * 9, 480) }; };
const slab = (x, y, w, h, col, D = 12) => { const k = .07, VX = K.W / 2, xb1 = x + (VX - x) * k, xb2 = x + w + (VX - x - w) * k, ty = y - D;
  ctx.fillStyle = SH(col, .42); if (xb1 < x) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(xb1, ty); ctx.lineTo(xb1, ty + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fill(); }
  if (xb2 > x + w) { ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(xb2, ty); ctx.lineTo(xb2, ty + h); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = SH(col, 1.38); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(xb2, ty); ctx.lineTo(xb1, ty); ctx.closePath(); ctx.fill();
  const q = ctx.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, SH(col, 1.12)); q.addColorStop(.5, col); q.addColorStop(1, SH(col, .58)); ctx.fillStyle = q; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x, y, w, 1); ctx.fillStyle = 'rgba(246,227,161,.4)'; ctx.fillRect(x, y + h - 1.5, w, 1.5); };
/* Nächtliche Skyline als langsame Tiefenebene */
const skyS = () => fullBg('st-sky', g => { let s = 11; const Rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let l = 0; l < 2; l++) for (let x = -20; x < K.W; ) { const w = 34 + Rn() * 46, h = K.H * (l ? .16 : .3) + Rn() * K.H * (l ? .2 : .26), y = K.H - h, q = g.createLinearGradient(0, y, 0, K.H); q.addColorStop(0, l ? '#241d14' : '#17140f'); q.addColorStop(1, l ? '#15110c' : '#0e0c09'); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillRect(x + w * .2, y - 14, w * .6, 14); g.fillRect(x + w * .38, y - 30, w * .24, 16); g.fillStyle = 'rgba(212,175,55,.34)'; g.fillRect(x, y, w, 1); g.fillRect(x + w * .5 - .5, y - 52, 1, 22);
  for (let yy = y + 12; yy < K.H - 10; yy += 15) for (let xx = x + 7; xx < x + w - 6; xx += 10) if (Rn() < (l ? .34 : .2)) { g.fillStyle = `rgba(246,205,120,${(l ? .5 : .28) * (.4 + Rn() * .6)})`; g.fillRect(xx, yy, 4, 6); } x += w + (l ? 10 + Rn() * 40 : Rn() * 12); } });
const drop = () => { if (M.over()) return; const top = L[n], ov = Math.min(cur.x + cur.w, top.x + top.w) - Math.max(cur.x, top.x), yc = K.H * .66 + offS - (n + 1) * BH;
  if (ov <= 4) { M.bad(); K.fx.shake(10, 380); pop('Daneben', K.W / 2, yc - 40, { size: 30, color: '#e0566a' }); deb.push({ x: cur.x, w: cur.w, y: yc, vy: 0, r: 0, vr: cur.d * 2, c: colOf(n + 1) }); end(n, [n + ' Etagen']); return; }
  if (Math.abs(cur.x - top.x) < 6) { L.push({ x: top.x, w: top.w }); per++; M.beep(700 + Math.min(per, 10) * 50, 1000 + Math.min(per, 10) * 70, .12); flash = 1; FX('shock', top.x + top.w / 2, yc + BH / 2, { r: top.w * .7, ms: 420, w: 6 }); FX('haptic', 12); pop(per > 1 ? 'Perfekt ×' + per : 'Perfekt!', top.x + top.w / 2, yc - 24, { size: 22 }); if (!RD()) K.fx.burst(top.x + top.w / 2, yc, { n: 14, speed: 160, life: 600, size: .7, w: top.w, gravity: 80, kinds: [1, 2] }); }
  else { per = 0; L.push({ x: Math.max(cur.x, top.x), w: ov }); M.ok(); shards(Math.max(cur.x, top.x) + ov / 2, yc + BH, colOf(n + 1), 6, 120, { up: 20, size: .7 }); const lx = cur.x < top.x ? cur.x : top.x + top.w, lw = cur.w - ov; if (lw > 0) deb.push({ x: lx, w: lw, y: yc, vy: -40, r: 0, vr: (cur.x < top.x ? -1 : 1) * rf(1.5, 3), c: colOf(n + 1) }); }
  n++; dt0 = K.frameNow; if (n % 10 === 0) { pop(n + ' Etagen', K.W / 2, K.H * .3, { size: 34 }); K.fx.flash(.08, 260); } mk(); };
M.add({ id: 'stack', start() { L = [{ x: K.W / 2 - 100, w: 200 }]; n = 0; offS = 0; deb = []; flash = 0; dt0 = -1e9; per = 0; fresh(); mk(); },
  draw(now, dt) { RAW(() => { const ov = M.over(); if (!ov) cur.x += cur.d * cur.v * dt; if (cur.x < 20) { cur.x = 20; cur.d = 1; } if (cur.x + cur.w > K.W - 20) { cur.x = K.W - 20 - cur.w; cur.d = -1; }
    const base = K.H * .66, off = Math.max(0, 130 - (base - n * BH)); offS += (off - offS) * (RD() ? 1 : Math.min(1, dt * 7)); flash = Math.max(0, flash - dt * 2.5);
    ctx.drawImage(fullBg('st-bg', g => { const q = g.createLinearGradient(0, K.H * .5, 0, K.H); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(60,42,18,.55)'); g.fillStyle = q; g.fillRect(0, 0, K.W, K.H); let s = 5; const Rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { g.globalAlpha = .15 + Rn() * .5; g.fillStyle = '#f4ecd8'; const z = .6 + Rn() * 1.2; g.fillRect(Rn() * K.W, Rn() * K.H * .7, z, z); } g.globalAlpha = 1; L3.glow(K.W * .78, K.H * .2, 90, PA.goldL, .12); L3.sphere(K.W * .78, K.H * .2, 24, '#cfc4a4', { shadow: false }); }), 0, 0, K.W, K.H);
    { const sk = skyS(), sy = Math.min(K.H, offS * .3); if (sy < K.H) ctx.drawImage(sk, 0, sy, K.W, K.H); } motes(now, 14, .6, 0);
    const ag = now - dt0, wb = RD() || ag > 420 ? 0 : Math.sin(ag / 38) * Math.exp(-ag / 110) * 5, fall = RD() ? 0 : -16 * Math.pow(1 - cl(ag / 85, 0, 1), 2);
    for (let lv = 5; lv < n + 40; lv += 5) { const yy = base + offS - lv * BH; if (yy < 70 || yy > K.H) continue; ctx.fillStyle = 'rgba(212,175,55,.35)'; ctx.fillRect(K.W - 34, yy, 16, 1); ctx.fillStyle = 'rgba(212,175,55,.55)'; ctx.font = `400 12px ${K.SERIF}`; ctx.textAlign = 'right'; ctx.fillText(String(lv), K.W - 40, yy + 4); }
    const py = base + offS + BH; if (py < K.H + 20) { shadow(K.W / 2, py + 30, 200, 30, .6); slab(K.W / 2 - 160, py, 320, K.H - py + 40, '#d9cfb8', 18); ctx.fillStyle = goldG(ctx, 0, py + 8, 0, py + 12); ctx.fillRect(K.W / 2 - 160, py + 8, 320, 3); }
    L.forEach((l, i) => { const yy = base + offS - i * BH; if (yy < K.H + 30 && yy > 40) slab(l.x, yy + (i === n && n ? fall : i > n - 5 ? wb * (1 - (n - i) / 5) : 0), l.w, BH - 2, colOf(i)); });
    if (flash > 0) { const tl = L[n], yy = base + offS - n * BH; glow(tl.x + tl.w / 2, yy, tl.w * .7, PA.gold, flash * .7); }
    const cy = base + offS - (n + 1) * BH - (RD() ? 0 : 12), top = L[n], ox0 = Math.max(cur.x, top.x), ox1 = Math.min(cur.x + cur.w, top.x + top.w);
    if (!ov) { if (ox1 > ox0) { ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.fillRect(ox0, cy + BH, ox1 - ox0, 10); }
    slab(cur.x, cy, cur.w, BH - 2, colOf(n + 1)); ctx.strokeStyle = `rgba(246,227,161,${.35 + .25 * Math.sin(now / 180)})`; ctx.lineWidth = 1.2; ctx.strokeRect(cur.x + .5, cy + .5, cur.w - 1, BH - 3); }
    for (let i = deb.length - 1; i >= 0; i--) { const d = deb[i]; d.vy += 1400 * dt; d.y += d.vy * dt; d.r += d.vr * dt; if (d.y > K.H + 80) { deb.splice(i, 1); continue; } ctx.save(); ctx.translate(d.x + d.w / 2, d.y + BH / 2); ctx.rotate(d.r); slab(-d.w / 2, -BH / 2, d.w, BH - 2, d.c, 8); ctx.restore(); }
    drawPT(dt);
    hud3([['Etagen', n]]); }); },
  down: drop, key(e) { if (e.code === 'Space' || e.code === 'ArrowDown') drop(); } }); }

/* =====================================================================
   PONG – Navy-Tisch im Air-Hockey-Stil, Goldschläger, Perlenball
   ===================================================================== */
{ let b, px, ax, sc, lives, tr, hp, ha, gf, srv, ral, vis;
const SO = () => ({ y: 46, h: K.H - 52 });
const rs = d => { b = { x: K.W / 2, y: K.H / 2, vx: rf(-140, 140), vy: d * (260 + sc * 9) }; tr = []; srv = K.frameNow; ral = 0; }, mv = x => { px = Math.max(50, Math.min(K.W - 50, x)); };
const padS = (col, key) => spr('pg-' + key, 124, 44, () => L3.block(10, 8, 104, 14, col, { depth: 8, r: 7, shadow: false }));
M.add({ id: 'pong', start() { px = ax = K.W / 2; sc = 0; lives = 3; hp = ha = 0; gf = null; vis = px; fresh(); rs(1); },
  draw(now, dt) { RAW(() => { const ov = M.over(); dt = slow(dt); vis += (px - vis) * (RD() ? 1 : Math.min(1, dt * 36)); const st = stageG(SO()), xl = Math.max(10, st.x + 8), xr = Math.min(K.W - 10, st.x + st.w - 8);
    const py = K.H - 56, ay = 90, py0 = b.y; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < xl || b.x > xr) { const l = b.x < xl; b.x = l ? xl : xr; b.vx = (l ? 1 : -1) * Math.abs(b.vx); if (!ov) { M.beep(260, 220, .03, 'triangle', .03); if (!RD()) K.fx.burst(b.x, b.y, { n: 4, speed: 90, life: 300, size: .4, dir: l ? 0 : Math.PI, spread: 1.6, gravity: 0, kinds: [1] }); } }
    const sp = Math.min(380, 180 + sc * 12); ax += Math.max(-sp * dt, Math.min(sp * dt, b.x - ax));
    if (!ov && b.vy > 0 && Math.min(py0, b.y) <= py + 22 && Math.max(py0, b.y) >= py - 8 && Math.abs(b.x - px) <= 58) { b.vy = -Math.min(700, b.vy * 1.04); b.vx += (b.x - px) * 4; ral++; M.beep(500 + Math.min(ral, 14) * 24, 600 + Math.min(ral, 14) * 30, .05); hp = 1; FX('haptic', 6); if (ral % 5 === 0) pop('Ballwechsel ×' + ral, K.W / 2, K.H / 2 - 90, { size: 20 }); if (!RD()) K.fx.burst(b.x, py, { n: 6, speed: 120, life: 360, size: .5, dir: -Math.PI / 2, spread: 2, gravity: 0, kinds: [1] }); }
    if (b.vy < 0 && Math.min(py0, b.y) <= ay + 22 && Math.max(py0, b.y) >= ay - 8 && Math.abs(b.x - ax) <= 58) { b.vy = Math.min(700, -b.vy * 1.02); b.vx += (b.x - ax) * 3; M.beep(400, 500, .05); ha = 1; }
    b.vx = Math.max(-520, Math.min(520, b.vx)); hp = Math.max(0, hp - dt * 4); ha = Math.max(0, ha - dt * 4);
    if (ov) b.y = Math.min(b.y, K.H + 60); else if (b.y > K.H + 10) { lives--; M.bad(); shards(b.x, st.y + st.h - 6, PA.rubin, 14, 240, { dir: -Math.PI / 2, spread: 2.2 }); gf = { y: st.y + st.h, c: PA.rubin, t0: now }; if (lives <= 0) end(sc, [sc + ' Punkte']); else rs(-1); } else if (b.y < 60) { sc++; M.ok(); gf = { y: st.y, c: PA.gold, t0: now }; pop('Tor! +1', cl(b.x, 60, K.W - 60), 112, { size: 28 }); FX('shock', b.x, st.y + 6, { r: 130 }); fly(ballS(PA.gold, 14), b.x, st.y + 10, .7); shards(b.x, st.y + 4, PA.gold, 18, 260, { dir: Math.PI / 2, spread: 2.4 }); rs(1); }
    ctx.drawImage(fullBg('pg-bg', g => { const s = L3.stage(Object.assign({ mat: 'navy' }, SO())), cx = s.x + s.w / 2, cy = K.H / 2; g.strokeStyle = 'rgba(246,227,161,.28)'; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(s.x, cy); g.lineTo(s.x + s.w, cy); g.stroke(); g.setLineDash([]);
      g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, Math.min(70, s.w * .2), 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, s.y, Math.min(110, s.w * .3), 0, Math.PI); g.stroke(); g.beginPath(); g.arc(cx, s.y + s.h, Math.min(110, s.w * .3), Math.PI, TAU); g.stroke();
      g.fillStyle = 'rgba(246,227,161,.5)'; g.beginPath(); g.arc(cx, cy, 4, 0, TAU); g.fill();
      for (const yy of [s.y, s.y + s.h - 8]) { const q = g.createLinearGradient(0, yy, 0, yy + 8); q.addColorStop(yy === s.y ? 0 : 1, 'rgba(0,0,0,.7)'); q.addColorStop(yy === s.y ? 1 : 0, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(s.x, yy, s.w, 8); } }), 0, 0, K.W, K.H);
    if (gf) { const a = 1 - (now - gf.t0) / 600; if (a <= 0) gf = null; else { ctx.save(); rr(ctx, st.x, st.y, st.w, st.h, 16); ctx.clip(); glow(K.W / 2, gf.y, st.w * .45, gf.c, a * .8); ctx.restore(); } }
    ctx.save(); rr(ctx, st.x, st.y, st.w, st.h, 16); ctx.clip();
    if (!RD()) { tr.unshift([b.x, b.y]); if (tr.length > 10) tr.pop(); tr.forEach((p, k) => { if (k) { ctx.globalAlpha = .3 * (1 - k / 10); ctx.fillStyle = '#f6e3a1'; ctx.beginPath(); ctx.arc(p[0], p[1], 8 - k * .5, 0, TAU); ctx.fill(); } }); ctx.globalAlpha = 1; }
    shadow(b.x + 3, b.y + 8, 9, 4, .8); const spd = Math.hypot(b.vx, b.vy); glow(b.x, b.y, 26, PA.perle, cl((spd - 300) / 400, 0, .6)); { const e = cl((now - srv) / 420, 0, 1), k = RD() ? 0 : cl((spd - 200) / 900, 0, .3); if (e < 1) { ctx.strokeStyle = `rgba(246,227,161,${.7 * (1 - e)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, 12 + 34 * (1 - e), 0, TAU); ctx.stroke(); } blit(ballS(PA.perle, 8), b.x, b.y, { rot: Math.atan2(b.vy, b.vx), sx: 1 + k, sy: 1 - k * .6, s: 1.08 }); }
    shadow(ax + 4, ay + 20, 56, 8, .7); if (ha) glow(ax, ay + 7, 70, PA.rubin, ha * .6); const ai = padS('#3d352b', 'ai'), ar = RD() ? 0 : -ha * 5; ctx.drawImage(ai, ax - 62, ay - 8 + ar); ctx.fillStyle = PA.rubin; ctx.fillRect(ax - 20, ay + 5 + ar, 40, 3);
    { const q = RD() ? 0 : hp, pw = 124 * (1 + .05 * q), ph = 44 * (1 - .16 * q); shadow(vis + 4, py + 20, 56, 8, .7); if (hp) glow(vis, py + 7, 80, PA.gold, hp * .8); ctx.drawImage(padS(PA.gold, 'pl'), vis - pw / 2, py - 8 + q * 6, pw, ph); }
    drawPT(dt); ctx.restore();
    hud3([['Punkte', sc]], Math.max(0, lives)); }); },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 44); if (e.code === 'ArrowRight') mv(px + 44); } }); }

/* =====================================================================
   INVASION – Juwelenkäfer unter dem Sternenhimmel, goldene Kanone
   ===================================================================== */
{ let al, ox, oy, dir, speed, wave, sc, px, bl, eb2, fire, lives, ef, mf, banner, nxt, ent, vis, hurt, ser;
const RC = [PA.rubin, PA.bernstein, PA.smaragd, PA.saphir];
const build = () => { al = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) al.push({ c, r, a: true }); ox = 30; oy = 90; dir = 1; speed = 40 + wave * 10; };
const mv = x => { px = Math.max(24, Math.min(K.W - 24, x)); };
const bugS = (r, f) => spr('iv-bug' + r + f, 46, 36, g => { const col = RC[r], cx = 23, cy = 19;
  g.fillStyle = 'rgba(246,227,161,.28)'; g.strokeStyle = 'rgba(246,227,161,.6)'; g.lineWidth = .8; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * 7, cy - 2); g.rotate(s * (f ? .9 : .45)); g.beginPath(); g.ellipse(s * 8, 0, 10, 4.5, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }
  g.strokeStyle = goldG(g, 10, 0, 36, 36); g.lineWidth = 1.2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 3, cy - 9); g.quadraticCurveTo(cx + s * 6, cy - 16, cx + s * 9, cy - 15); g.stroke(); for (const j of [0, 5]) { g.beginPath(); g.moveTo(cx + s * 8, cy + j); g.lineTo(cx + s * 14, cy + j + (f ? 3 : 1)); g.stroke(); } }
  for (const s of [-1, 1]) { g.fillStyle = '#f6e3a1'; g.beginPath(); g.arc(cx + s * 9, cy - 15, 1.6, 0, TAU); g.fill(); }
  L3.gem(cx, cy, 10.5, col, { cut: r % 2 ? 'hex' : 'round', shadow: false, sparkle: false });
  for (const s of [-1, 1]) { g.fillStyle = '#0b0a09'; g.beginPath(); g.arc(cx + s * 3.6, cy - 3, 2.1, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx + s * 3.6 - .9, cy - 4.3, 1, 1); } });
const shipS = () => spr('iv-ship', 64, 46, g => { L3.block(8, 18, 48, 14, PA.gold, { depth: 6, r: 6, shadow: false }); g.fillStyle = goldG(g, 28, 0, 36, 0); rr(g, 28, 6, 8, 16, 3); g.fill(); g.fillStyle = '#f4ecd8'; rr(g, 29, 3, 6, 5, 2); g.fill(); L3.gem(32, 24, 4.5, PA.saphir, { shadow: false, sparkle: false });
  for (const s of [-1, 1]) { g.fillStyle = SH(PA.gold, .55); g.beginPath(); g.moveTo(32 + s * 24, 24); g.lineTo(32 + s * 30, 36); g.lineTo(32 + s * 18, 30); g.closePath(); g.fill(); } });
M.add({ id: 'invaders', start() { wave = 1; sc = 0; px = K.W / 2; bl = []; eb2 = []; fire = 0; ef = 1; lives = 3; mf = 0; banner = 1.4; nxt = null; ent = 1; vis = px; hurt = 0; ser = 0; fresh(); build(); },
  draw(now, dt) { RAW(() => { const ov = M.over(); dt = slow(dt); const v0 = vis; vis += (px - vis) * (RD() ? 1 : Math.min(1, dt * 32)); ent = Math.max(0, ent - dt * 1.7); hurt = Math.max(0, hurt - dt * 1.6);
    ctx.drawImage(fullBg('iv-bg', g => { const q = g.createLinearGradient(0, 0, 0, K.H); q.addColorStop(0, '#05070f'); q.addColorStop(.6, '#0c1530'); q.addColorStop(1, '#1a1a24'); g.fillStyle = q; g.fillRect(0, 0, K.W, K.H);
      for (const [x, y, r, c] of [[.2, .3, .35, PA.amethyst], [.8, .2, .3, PA.saphir], [.55, .55, .25, PA.tuerkis]]) L3.glow(K.W * x, K.H * y, Math.max(K.W, K.H) * r, c, .12);
      let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 160; i++) { g.globalAlpha = .25 + R() * .7; g.fillStyle = R() > .8 ? '#f6e3a1' : '#f4ecd8'; const z = R() * 1.6 + .4; g.fillRect(R() * K.W, R() * K.H * .85, z, z); } g.globalAlpha = 1;
      const hz = K.H - 30; g.fillStyle = L3.shade('#d4af37', 1, .07); g.beginPath(); g.ellipse(K.W / 2, hz + K.W * .9, K.W * 1.1, K.W * .92, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(246,227,161,.45)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(K.W / 2, hz + K.W * .9, K.W * 1.1, K.W * .92, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      const v = g.createRadialGradient(K.W / 2, K.H / 2, Math.min(K.W, K.H) * .3, K.W / 2, K.H / 2, Math.max(K.W, K.H) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = v; g.fillRect(0, 0, K.W, K.H); }), 0, 0, K.W, K.H);
    if (!RD()) for (let i = 0; i < 14; i++) { const a = .5 + .5 * Math.sin(now / 400 + i * 1.7); ctx.fillStyle = `rgba(246,227,161,${a * .8})`; const x = (i * 197.3) % K.W, y = (i * 113.7) % (K.H * .8); ctx.fillRect(x - .5, y - 2, 1, 4); ctx.fillRect(x - 2, y - .5, 4, 1); }
    motes(now, 24, .8, (K.W / 2 - vis) * .22);
    let live = al.filter(a => a.a); if (!live.length) { wave++; build(); bl = []; eb2 = []; banner = 1.6; ent = 1; nxt = null; live = al.slice(); M.beep(600, 1000, .16); K.fx.flash(.12, 320); FX('shock', K.W / 2, K.H * .4, { r: 220, ms: 700 }); if (!RD()) K.fx.burst(K.W / 2, K.H * .4, { n: 26, speed: 280, life: 900 }); }
    ox += dir * speed * (1 + (24 - live.length) * .04) * dt; const wmax = 5 * 46 + 30; if (ox + wmax > K.W - 14 || ox < 14) { dir *= -1; ox = Math.max(14, Math.min(K.W - 14 - wmax, ox)); oy += 20; }
    fire -= dt; if (fire <= 0 && !ov) { bl.push({ x: px, y: K.H - 70 }); fire = .4; mf = 1; } ef -= dt; if (!nxt && ef < .3) nxt = pick(live); if (ef <= 0 && !ov) { const a = nxt && nxt.a ? nxt : pick(live); nxt = null; eb2.push({ x: ox + a.c * 46 + 15, y: oy + a.r * 36 + 20 }); ef = Math.max(.5, 1.3 - wave * .1); }
    mf = Math.max(0, mf - dt * 8);
    const fr = RD() ? 0 : Math.floor(now / 260) % 2;
    const eo2 = RD() ? 0 : -ent * ent * 190; live.forEach(a => { const x = ox + a.c * 46 + 15, y = oy + a.r * 36 + 10 + eo2 * (1 + (3 - a.r) * .3); if (a === nxt && !ov) glow(x, y + 8, 30, PA.rubin, cl((.3 - ef) / .3, 0, 1)); glow(x, y, 22, RC[a.r], .18); ctx.drawImage(bugS(a.r, (fr + a.c) % 2), x - 23, y - 19 + (RD() ? 0 : Math.sin(now / 300 + a.c) * 1.2)); });
    let dead = false;
    for (let i = bl.length - 1; i >= 0; i--) { const b = bl[i]; b.y -= 520 * dt; L3.beam(b.x, b.y, b.x, b.y + 12, '#f6e3a1', 2.5); const h = live.find(a => a.a && b.x > ox + a.c * 46 && b.x < ox + a.c * 46 + 30 && b.y > oy + a.r * 36 && b.y < oy + a.r * 36 + 20); if (h) { h.a = false; sc += 10; ser++; bl.splice(i, 1); M.beep(300, 150, .08, 'square', .04); const x = ox + h.c * 46 + 15, y = oy + h.r * 36 + 10; shards(x, y, RC[h.r], 16, 260); FX('shock', x, y, { r: 38, ms: 300, w: 5 }); if (!RD()) K.fx.burst(x, y, { n: 5, speed: 120, life: 380, size: .6, gravity: 0, kinds: [1, 2] }); pop(ser % 5 === 0 ? 'Serie ×' + ser : '+10', x, y - 10, { size: ser % 5 === 0 ? 24 : 18 }); if (ser % 5 === 0) serB(ser / 5 + 3); } else if (b.y < 50) { bl.splice(i, 1); ser = 0; } }
    for (let i = eb2.length - 1; i >= 0; i--) { const b = eb2[i]; b.y += 250 * dt; glow(b.x, b.y + 6, 14, PA.rubin, .7); ctx.fillStyle = '#ffd0d6'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 6, 2.2, 5, 0, 0, TAU); ctx.fill();
      if (!ov && b.y > K.H - 70 && b.y < K.H - 40 && Math.abs(b.x - px) < 24) { eb2.splice(i, 1); lives--; ser = 0; hurt = 1; M.bad(); K.fx.flash(.14, 240); K.fx.shake(8, 300); shards(px, K.H - 52, PA.rubin, 16, 260); if (lives <= 0) dead = true; } else if (b.y > K.H) eb2.splice(i, 1); }
    if (!ov) live.forEach(a => { if (a.a && oy + a.r * 36 + 20 > K.H - 90) dead = true; });
    const fl = RD() ? 1 : .7 + .3 * Math.sin(now / 30); if (!ov || lives > 0) { const tl = RD() ? 0 : cl((vis - v0) / Math.max(dt, .004) * .00045, -.22, .22), rk = RD() ? 0 : mf * 3; glow(vis, K.H - 36, 24 * fl, PA.saphir, .6); shadow(vis, K.H - 30, 26, 5, .5); blit(shipS(), vis + (hurt ? Math.sin(now / 16) * 3 * hurt : 0), K.H - 53 + rk, { rot: tl, a: hurt ? .55 + .45 * Math.sin(now / 40) : 1 }); if (mf) glow(vis, K.H - 74, 22, PA.goldL, mf); }
    drawPT(dt);
    if (banner > 0) { banner -= dt; ctx.save(); ctx.globalAlpha = cl(banner / .4, 0, 1); ctx.translate(K.W / 2, K.H * .5); const z = RD() ? 1 : .7 + .3 * eb((1.6 - banner) / .35); ctx.scale(z, z); L3.text('Welle ' + wave, 0, 0, 48); ctx.restore(); ctx.globalAlpha = 1; }
    hud3([['Punkte', sc], ['Welle', wave]], Math.max(0, lives)); if (dead && !ov) { shards(px, K.H - 52, PA.gold, 28, 360); FX('shock', px, K.H - 52, { r: 170 }); K.fx.shake(12, 460); M.beep(200, 60, .4, 'triangle', .08); end(sc, ['Welle ' + wave]); } }); },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 40); if (e.code === 'ArrowRight') mv(px + 40); } }); }

/* =====================================================================
   BALLONS – glänzende Ballons vor goldenem Bokeh, Stuckdecke
   ===================================================================== */
{ let bs, sp, sc, lives, rings, ser;
const duskS = () => fullBg('bl-sky', g => { const q = g.createLinearGradient(0, 0, 0, K.H); q.addColorStop(0, '#0c1126'); q.addColorStop(.45, '#231b3a'); q.addColorStop(.75, '#4a2a3a'); q.addColorStop(1, '#8a5230'); g.fillStyle = q; g.fillRect(0, 0, K.W, K.H);
  let s = 9; const Rn = () => (s = (s * 16807) % 2147483647) / 2147483647; g.fillStyle = '#f4ecd8'; for (let i = 0; i < 80; i++) { g.globalAlpha = .15 + Rn() * .55; const z = .6 + Rn() * 1.3; g.fillRect(Rn() * K.W, Rn() * K.H * .5, z, z); } g.globalAlpha = 1; L3.glow(K.W * .2, K.H * .24, 120, PA.goldL, .22); L3.sphere(K.W * .2, K.H * .24, 28, '#e6d9b4', { shadow: false });
  for (let l = 0; l < 3; l++) { g.fillStyle = ['#3a2433', '#2a1a26', '#170f14'][l]; g.beginPath(); g.moveTo(0, K.H); for (let x = 0; x <= K.W + 10; x += 10) g.lineTo(x, K.H * (.84 + l * .05) - Math.sin(x * .011 + l * 2.1) * 26 - Math.sin(x * .027 + l) * 9); g.lineTo(K.W, K.H); g.closePath(); g.fill(); } });
const cloudS = () => spr('bl-cloud', 260, 90, g => { for (const [x, y, r] of [[60, 58, 30], [100, 42, 38], [145, 50, 34], [185, 60, 26], [120, 64, 34]]) { const q = g.createRadialGradient(x - r * .3, y - r * .4, 0, x, y, r); q.addColorStop(0, 'rgba(255,236,210,.30)'); q.addColorStop(.7, 'rgba(220,180,190,.13)'); q.addColorStop(1, 'rgba(200,160,190,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } });
const BC = [PA.rubin, PA.bernstein, PA.smaragd, PA.saphir, PA.amethyst, PA.tuerkis, PA.gold];
const R0 = 40, balS = col => spr('bl-' + col, R0 * 2, R0 * 2.4, g => { const cx = R0, cy = R0 * 1.05, R = R0 - 2, gold = col === PA.gold;
  g.beginPath(); g.moveTo(cx, cy - R); g.bezierCurveTo(cx + R * 1.18, cy - R, cx + R * .98, cy + R * .62, cx, cy + R); g.bezierCurveTo(cx - R * .98, cy + R * .62, cx - R * 1.18, cy - R, cx, cy - R); g.closePath();
  const q = g.createRadialGradient(cx - R * .35, cy - R * .45, R * .05, cx, cy, R * 1.15); q.addColorStop(0, SH(col, gold ? 1.8 : 1.55)); q.addColorStop(.4, col); q.addColorStop(.85, SH(col, .5)); q.addColorStop(1, SH(col, .35)); g.fillStyle = q; g.fill();
  g.save(); g.clip(); const rl = g.createRadialGradient(cx + R * .45, cy + R * .55, 0, cx + R * .45, cy + R * .55, R * .6); rl.addColorStop(0, SH(col, 1.4, .45)); rl.addColorStop(1, SH(col, 1.4, 0)); g.fillStyle = rl; g.fillRect(0, 0, R0 * 2, R0 * 2.4); g.restore();
  g.save(); g.translate(cx - R * .38, cy - R * .42); g.rotate(-.55); const s = g.createRadialGradient(0, 0, 0, 0, 0, R * .32); s.addColorStop(0, 'rgba(255,255,255,.85)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.scale(.55, 1); g.beginPath(); g.arc(0, 0, R * .32, 0, TAU); g.fill(); g.restore();
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(cx + R * .05, cy - R * .62, R * .05, 0, TAU); g.fill();
  g.fillStyle = SH(col, .6); g.beginPath(); g.moveTo(cx, cy + R - 1); g.lineTo(cx - R * .11, cy + R + R * .15); g.lineTo(cx + R * .11, cy + R + R * .15); g.closePath(); g.fill(); });
M.add({ id: 'balloon', start() { bs = []; sp = 0; sc = 0; lives = 3; rings = []; ser = 0; fresh(); },
  draw(now, dt) { RAW(() => { const ov = M.over(); dt = slow(dt); sp -= dt; if (sp <= 0 && !ov) { bs.push({ x: rf(40, K.W - 40), y: K.H + 50, r: rf(26, 40), v: rf(70, 110) + sc * 1.6, c: pick(BC), ph: Math.random() * 6 }); sp = Math.max(.45, 1 - sc * .012); }
    ctx.drawImage(duskS(), 0, 0, K.W, K.H); { const im = cloudS(); for (let i = 0; i < 6; i++) { const z = .6 + (i % 3) * .35, x = ((i * 191 + (RD() ? 0 : now * .008 * z)) % (K.W + 300)) - 280, y = 110 + (i * 137) % (K.H * .62); ctx.drawImage(im, x, y, 260 * z, 90 * z); } }
    const bok = fullBg('bl-bok', g => { let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const r = 10 + R() * 46; L3.glow(R() * K.W, R() * K.H, r, R() > .7 ? PA.bernstein : PA.gold, .05 + R() * .1); } }), off = RD() ? 0 : (now * .012) % K.H;
    ctx.drawImage(bok, 0, -off, K.W, K.H); ctx.drawImage(bok, 0, K.H - off, K.W, K.H);
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i], a = (now - r.t0) / 420; if (a >= 1) { rings.splice(i, 1); continue; } ctx.strokeStyle = SH(r.c, 1.5, (1 - a) * .9); ctx.lineWidth = 2.5 * (1 - a) + .5; ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (1 + eo(a) * .8), 0, TAU); ctx.stroke(); }
    for (let i = bs.length - 1; i >= 0; i--) { const b = bs[i]; b.y -= b.v * dt; const sw = Math.sin(now / 500 + b.ph), x = b.x + sw * 12, k = b.r / R0; b.dx = x;
      ctx.strokeStyle = 'rgba(244,236,216,.32)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, b.y + b.r * 1.08); ctx.quadraticCurveTo(x - sw * 10, b.y + b.r + 22, x + sw * 4, b.y + b.r + 40); ctx.stroke();
      const im = balS(b.c), dg = cl((190 - b.y) / 110, 0, 1); if (dg > 0) glow(x, b.y, b.r * 2, PA.rubin, dg * (RD() ? .6 : .55 + .45 * Math.sin(now / 60))); const br = RD() ? 0 : Math.sin(now / 240 + b.ph * 2) * .025; ctx.save(); ctx.translate(x, b.y); ctx.rotate(sw * .06); ctx.scale(1 + br, 1 - br); ctx.drawImage(im, -R0 * k, -R0 * 1.05 * k, im.lw * k, im.lh * k); ctx.restore();
      if (b.y < 70) { bs.splice(i, 1); if (ov) continue; lives--; ser = 0; M.bad(); pop('Entwischt', cl(x, 56, K.W - 56), 124, { size: 17, color: '#e0566a' }); shards(x, 92, b.c, 14, 200, { dir: Math.PI / 2, spread: 2.6 }); if (lives <= 0) end(sc, [sc + ' geplatzt']); } }
    drawPT(dt);
    ctx.drawImage(spr('bl-top' + Math.round(K.W), K.W, 26, g => { const q = g.createLinearGradient(0, 0, 0, 26); q.addColorStop(0, '#f6e3a1'); q.addColorStop(.4, '#c9a24a'); q.addColorStop(.7, '#7a5a1c'); q.addColorStop(1, 'rgba(60,40,10,0)'); g.fillStyle = q; g.fillRect(0, 0, K.W, 14);
      g.fillStyle = 'rgba(255,248,220,.7)'; g.fillRect(0, 2, K.W, 1); g.fillStyle = goldG(g, 0, 14, 0, 24); for (let x = 0; x < K.W; x += 18) { g.beginPath(); g.arc(x + 9, 14, 5, 0, Math.PI); g.fill(); } }), 0, 62, K.W, 26);
    hud3([['Geplatzt', sc]], Math.max(0, lives)); }); },
  down(m) { for (let i = bs.length - 1; i >= 0; i--) { const b = bs[i]; if (Math.hypot(m.x - b.dx, (m.y - b.y) * .85) <= b.r + 8) { bs.splice(i, 1); sc++; ser++; M.beep(700, 300, .08); serB(ser % 10); FX('haptic', 8); if (ser % 10 === 0) { FX('shock', b.dx, b.y, { r: 140 }); K.fx.flash(.07, 220); } rings.push({ x: b.dx, y: b.y, r: b.r, c: b.c, t0: K.frameNow }); shards(b.dx, b.y, b.c, 16, 260, { up: 20 }); if (!RD()) K.fx.burst(b.dx, b.y, { n: 8, speed: 150, life: 500, size: .6, gravity: 160, kinds: [1, 2] }); pop(ser % 5 === 0 ? 'Serie ×' + ser : '+1', cl(b.dx, 54, K.W - 54), b.y - b.r - 8, { size: ser % 5 === 0 ? 28 : 22 }); return; } } ser = 0; miss(m.x, m.y); } }); }

/* =====================================================================
   FRUCHTSCHNITT – glänzende Früchte über einem Nussbaum-Brett, goldene Klinge
   ===================================================================== */
{ let fr, sc, lives, sp, tr, dn, lp, hv, spl, cnt, sl;
const FT = [
  { skin: '#c62f48', flesh: '#f4e7c3', rim: '#e0566a', seed: '#3a2412', leaf: 1 },
  { skin: '#e9922a', flesh: '#f6b347', rim: '#f8d48a', seg: 1, dots: 1 },
  { skin: '#3aa65a', flesh: '#cfe88a', rim: '#e6f4b8', seg: 1 },
  { skin: '#6b3fa8', flesh: '#f0b545', rim: '#8b5bd6', pit: 1, bloom: 1 },
  { skin: '#e9824f', flesh: '#f8c98a', rim: '#f0a060', pit: 1, leaf: 1 }];
const SO = { mat: 'walnut', y: 64 };
const fruitS = ty => spr('fr-' + ty, 80, 84, g => { const f = FT[ty], cx = 40, cy = 46, R = 28;
  const q = g.createRadialGradient(cx - R * .35, cy - R * .4, R * .05, cx, cy, R); q.addColorStop(0, SH(f.skin, 1.6)); q.addColorStop(.4, f.skin); q.addColorStop(.85, SH(f.skin, .55)); q.addColorStop(1, SH(f.skin, .38)); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
  if (f.dots) { g.fillStyle = 'rgba(120,60,0,.22)'; let s = 5; const Rn = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { const a = Rn() * TAU, d = Math.sqrt(Rn()) * R * .9; g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1, 1); } }
  if (f.bloom) { g.fillStyle = 'rgba(200,190,255,.18)'; g.beginPath(); g.arc(cx + 4, cy + 4, R * .8, 0, TAU); g.fill(); }
  const s = g.createRadialGradient(cx - R * .38, cy - R * .44, 0, cx - R * .38, cy - R * .44, R * .4); s.addColorStop(0, 'rgba(255,255,255,.8)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.beginPath(); g.arc(cx - R * .38, cy - R * .44, R * .4, 0, TAU); g.fill();
  g.strokeStyle = '#5a3519'; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy - R + 4); g.quadraticCurveTo(cx + 1, cy - R - 6, cx + 4, cy - R - 9); g.stroke();
  if (f.leaf) { const lq = g.createLinearGradient(cx + 4, cy - R - 12, cx + 20, cy - R); lq.addColorStop(0, '#3cc489'); lq.addColorStop(1, '#0f5a39'); g.fillStyle = lq; g.beginPath(); g.moveTo(cx + 3, cy - R - 6); g.quadraticCurveTo(cx + 14, cy - R - 18, cx + 22, cy - R - 6); g.quadraticCurveTo(cx + 12, cy - R + 1, cx + 3, cy - R - 6); g.fill(); } });
const bombS = () => spr('fr-bomb', 80, 84, g => { L3.sphere(40, 46, 27, '#2b2620', { shadow: false }); g.strokeStyle = goldG(g, 13, 40, 67, 52); g.lineWidth = 3.5; g.beginPath(); g.ellipse(40, 46, 27, 8, 0, 0, TAU); g.stroke(); L3.gem(40, 46, 6, PA.rubin, { shadow: false, sparkle: false });
  g.fillStyle = goldG(g, 34, 14, 46, 22); g.fillRect(34, 15, 12, 6); g.strokeStyle = '#c9bfa8'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 15); g.quadraticCurveTo(46, 4, 54, 6); g.stroke(); });
const cut = (ax, ay, bx, by) => { if (M.over()) return; for (const f of fr) { if (f.done) continue; if (segd(f.x, f.y, ax, ay, bx, by) < f.r + 6) { if (f.bomb) { f.done = true; M.bad(); K.fx.flash(.35, 460); K.fx.shake(14, 460); FX('shock', f.x, f.y, { r: 220, ms: 620 }); shards(f.x, f.y, '#3a3328', 20, 320); shards(f.x, f.y, PA.bernstein, 26, 420); if (!RD()) K.fx.burst(f.x, f.y, { n: 30, speed: 340, life: 900, size: 1.1 }); end(sc, ['Bombe geschnitten']); break; }
  f.done = true; sc++; cnt++; M.beep(500, 900, .08); serB(cnt); FX('haptic', 8); const a = Math.atan2(by - ay, bx - ax); sl.push({ x: f.x, y: f.y, a, t0: K.frameNow }); if (cnt === 3) { K.fx.flash(.08, 240); FX('punch', .03, 240, f.x, f.y); } const nx = -Math.sin(a), ny = Math.cos(a), ft = FT[f.ty];
  for (const s of [-1, 1]) hv.push({ x: f.x, y: f.y, vx: f.vx + nx * s * 120, vy: f.vy * .4 + ny * s * 120 - 80, rot: a, vr: s * rf(2, 4), side: s, ty: f.ty, l: 0 });
  shards(f.x, f.y, ft.flesh, 14, 260, { round: true }); spl.push({ x: f.x, y: f.y, c: ft.skin, t0: K.frameNow, b: Array.from({ length: 5 }, () => [rf(-22, 22), rf(-16, 16), rf(5, 13)]) }); if (spl.length > 10) spl.shift();
  pop(cnt >= 3 ? 'Kombo ×' + cnt : '+1', cl(f.x, 60, K.W - 60), f.y - 36, { size: cnt >= 3 ? 30 : 20 }); } } };
M.add({ id: 'fruit', start() { fr = []; sc = 0; lives = 3; sp = 0; tr = []; dn = false; lp = null; hv = []; spl = []; cnt = 0; sl = []; fresh(); },
  draw(now, dt) { RAW(() => { const ov = M.over(); dt = slow(dt); sp -= dt; if (sp <= 0 && !ov) { M.beep(160, 300, .12, 'sine', .025); const x = rf(80, K.W - 80); fr.push({ x, y: K.H + 30, vx: (K.W / 2 - x) * rf(.1, .35), vy: -rf(780, 940), r: 28, bomb: Math.random() < .14, ty: rnd(FT.length), cut: 0, done: false, rot: rf(0, TAU), vr: rf(-2, 2) }); sp = Math.max(.5, 1.1 - sc * .01); }
    ctx.drawImage(fullBg('fr-bg', () => { const s = L3.stage(SO), g = K.ctx; g.strokeStyle = 'rgba(246,227,161,.18)'; g.lineWidth = 1; rr(g, s.x + 14, s.y + 14, s.w - 28, s.h - 28, 12); g.stroke(); }), 0, 0, K.W, K.H); motes(now, 12, .5);
    for (let i = spl.length - 1; i >= 0; i--) { const s = spl[i], a = 1 - (now - s.t0) / 2600; if (a <= 0) { spl.splice(i, 1); continue; } ctx.fillStyle = SH(s.c, .8, .35 * a); s.b.forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(s.x + dx, s.y + dy, r, 0, TAU); ctx.fill(); }); }
    for (let i = fr.length - 1; i >= 0; i--) { const f = fr[i]; f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
      if (!f.done) { shadow(f.x + 10, f.y + 34, 24, 7, .45); if (f.bomb) { glow(f.x, f.y, 50, PA.rubin, .3); blit(bombS(), f.x, f.y - 4, { rot: f.rot * .3 }); const fl = RD() ? 1 : .6 + .4 * Math.sin(now / 35 + i); glow(f.x + 14 * Math.cos(f.rot * .3), f.y - 38, 12 * fl, PA.bernstein, .9); }
        else blit(fruitS(f.ty), f.x, f.y - 4, { rot: f.rot }); }
      if (f.y > K.H + 40 && f.vy > 0) { fr.splice(i, 1); if (!ov && !f.bomb && !f.done) { lives--; M.bad(); pop('Verpasst', cl(f.x, 60, K.W - 60), K.H - 70, { size: 17, color: '#e0566a' }); shards(f.x, K.H - 20, FT[f.ty].skin, 14, 240, { dir: -Math.PI / 2 }); if (lives <= 0) end(sc, [sc + ' geschnitten']); } } }
    for (let i = hv.length - 1; i >= 0; i--) { const h = hv[i], ft = FT[h.ty]; h.l += dt; h.vy += 900 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; if (h.y > K.H + 60) { hv.splice(i, 1); continue; }
      ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot); ctx.beginPath(); if (h.side > 0) ctx.arc(0, 0, 32, 0, Math.PI); else ctx.arc(0, 0, 32, Math.PI, TAU); ctx.closePath(); ctx.clip();
      const im = fruitS(h.ty); ctx.drawImage(im, -40, -46, 80, 84); const fq = ctx.createRadialGradient(0, 0, 2, 0, 0, 28); fq.addColorStop(0, SH(ft.flesh, 1.2)); fq.addColorStop(.85, ft.flesh); fq.addColorStop(1, ft.rim); ctx.fillStyle = fq; ctx.beginPath(); ctx.ellipse(0, 0, 26.5, 9, 0, 0, TAU); ctx.fill();
      if (ft.seg) { ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = .8; for (let k = 0; k < 8; k++) { const a = k * TAU / 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 8); ctx.stroke(); } }
      if (ft.pit) { ctx.fillStyle = '#7a4a22'; ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.5, 0, 0, TAU); ctx.fill(); }
      if (ft.seed) { ctx.fillStyle = ft.seed; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 5, 0, 2.4, 1.3, 0, 0, TAU); ctx.fill(); } }
      ctx.restore(); }
    drawPT(dt);
    for (let i = sl.length - 1; i >= 0; i--) { const q = (now - sl[i].t0) / 170; if (q >= 1 || q < 0) { if (q >= 1) sl.splice(i, 1); continue; } ctx.save(); ctx.translate(sl[i].x, sl[i].y); ctx.rotate(sl[i].a); ctx.globalAlpha = 1 - q; ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.moveTo(-74 - q * 30, 0); ctx.lineTo(0, -4 * (1 - q)); ctx.lineTo(74 + q * 30, 0); ctx.lineTo(0, 4 * (1 - q)); ctx.closePath(); ctx.fill(); ctx.restore(); }
    tr = tr.filter(p => now - p.t < 220);
    if (tr.length > 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (let i = 1; i < tr.length; i++) { const a = cl(1 - (now - tr[i].t) / 220, 0, 1), w = 2 + 9 * (i / tr.length); ctx.strokeStyle = `rgba(212,175,55,${a * .45})`; ctx.lineWidth = w + 6; ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke(); ctx.strokeStyle = `rgba(255,248,225,${a})`; ctx.lineWidth = w * .5; ctx.stroke(); } ctx.restore(); }
    hud3([['Geschnitten', sc]], Math.max(0, lives)); }); },
  down(m) { dn = true; lp = m; cnt = 0; K.fx.ripple(m.x, m.y, 18); tr.push({ x: m.x, y: m.y, t: performance.now() }); }, up() { dn = false; tr = []; cnt = 0; },
  move(m) { if (!dn || !K.ptr.down) return; cut(lp.x, lp.y, m.x, m.y); lp = m; tr.push({ x: m.x, y: m.y, t: performance.now() }); } }); }
})();
