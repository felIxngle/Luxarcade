/* lux.arcade – gemeinsames Mini-Framework für Canvas-Spiele (Menü, Buttons, Overlay, Ton) */
window.Kit = (() => {
'use strict';
const cv = document.getElementById('c');
if (!cv) { window.Kit = { cv: null, ctx: null, layout() {}, run() {}, menu() {}, over() {}, go() {}, home() {}, button() {}, circle() {}, txt() {}, stxt() {}, addBtn() {}, auto: false, btnFx: () => ({ h: 0, p: -1e9, hold: 0, pulse: 0, sc: 1 }), hover: () => false, beep() {}, toggleSound() {}, audio() {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), ease: t => t, rnd: n => 0, bounce: t => t, gold: () => '#d4af37', shade: h => h, rr() {}, bg() {}, withCtx(c, fn) { fn(); }, fx: { reduced: true, shake() {}, burst() {}, pop() {}, ripple() {}, sparkle() {}, celebrate() {}, flash() {}, shine() {}, count: (i, v) => v, begin() {}, overlay() {}, shakeOffset: () => false, tween: (o, p) => { Object.assign(o, p); }, EASE: { back: t => t, inout: t => t, out: t => t } }, muted: false, W: 400, H: 640, land: false, buttons: [], scene: 'menu', t0: performance.now(), ptr: { x: -99, y: -99, on: false, down: false, t: 0 }, game: null, frameNow: performance.now(), dt: .016, PAL: { onyx: '#0b0a09', ivory: '#f4ecd8', gold: '#d4af37' }, accent: '#fff', scale: 1, q: 1 }; return window.Kit; }
let ctx = cv.getContext('2d');
const FONT = '"Avenir Next","SF Pro Rounded",system-ui,-apple-system,"Segoe UI",sans-serif';
const SERIF = '"Didot","Bodoni 72","Bodoni MT","Playfair Display",Georgia,serif';
const K = { cv, ctx, q: 1, scale: 1, ptr: { x: -99, y: -99, on: false, down: false, t: 0 }, FONT, SERIF, W: 400, H: 640, land: false, buttons: [], scene: 'menu', t0: performance.now(), muted: false, game: null, frameNow: performance.now(), dt: .016 };
try { K.muted = localStorage.getItem('bpd-muted') === '1'; } catch (e) {}
try { K.auto = new URLSearchParams(location.search).has('los'); } catch (e) {}
const clamp = K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
K.ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
K.rnd = n => Math.floor(Math.random() * n);
K.bounce = t => { t = clamp(t, 0, 1); if (t < 1 / 2.75) return 7.5625 * t * t; if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + .75; if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + .9375; return 7.5625 * (t -= 2.625 / 2.75) * t + .984375; };
const ease = K.ease;
K.PAL = window.LUX_PAL || { onyx: '#0b0a09', ivory: '#f4ecd8', gold: '#d4af37' };
try { try { K.fx = window.LuxFX ? LuxFX.init(K) : null; } catch (e) { K.fx = null; } } catch (e) { K.fx = null; }
const fx = K.fx || { reduced: true, shake() {}, burst() {}, pop() {}, ripple() {}, sparkle() {}, celebrate() {}, flash() {}, shine() {}, count: (i, v) => v, begin() {}, overlay() {}, shakeOffset: () => false, tween: (o, p) => { Object.assign(o, p); } };
if (!K.fx) { K.fx = fx; K.tween = fx.tween; }
/* Platzhalter: neue Effekte dürfen immer aufgerufen werden, auch wenn fx.js sie (noch) nicht kennt */
['confetti', 'rain', 'shock', 'combo', 'rays', 'punch', 'slowmo', 'haptic'].forEach(n => { if (typeof fx[n] !== 'function') fx[n] = () => {}; });
if (!fx.punchScale) fx.punchScale = () => 0; if (!fx.trail) fx.trail = () => ({ push() {}, draw() {}, clear() {} }); if (!('timeScale' in fx)) fx.timeScale = 1;

K.withCtx = (c, fn) => { const p = ctx; ctx = c; K.ctx = c; try { fn(); } finally { ctx = p; K.ctx = p; } };
K.layout = () => {
  const ww = innerWidth, wh = innerHeight, asp = ww / wh, S = Math.max(1, Math.min(3, devicePixelRatio || 1) * K.q);
  cv.width = Math.round(ww * S); cv.height = Math.round(wh * S);
  K.land = asp > 1.2;
  if (K.land) { K.H = 640; K.W = K.H * asp; }
  else { const base = asp > 0.68 ? 720 : 640; K.W = Math.max(400, base * asp); K.H = Math.max(base, K.W / asp); }
  K.scale = cv.width / K.W; window.__luxScale = K.scale; ctx.setTransform(K.scale, 0, 0, K.scale, 0, 0);
};
addEventListener('resize', K.layout);

let actx = null;
K.audio = () => { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} };
K.beep = (f, f2, d, type = 'triangle', v = 0.07, delay = 0) => {
  if (type === 'sawtooth' && f2 < f && !K.muted) fx.shake(5, 300);
  if (K.muted || !actx) return;
  try { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d); } catch (e) {}
};
K.toggleSound = () => { K.muted = !K.muted; try { localStorage.setItem('bpd-muted', K.muted ? '1' : '0'); } catch (e) {} K.audio(); K.beep(600, 900, .1, 'sine', .05); };

K.rr = (x, y, w, h, r) => { r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
const tp = new Map();
K.txt = (t, x, y, size, col = '#fff', al = 'center', w = '800') => {
  ctx.font = `${w} ${size}px ${FONT}`; ctx.textAlign = al; ctx.fillStyle = col;
  if (size >= 28 && !fx.reduced && typeof t === 'string' && t.length < 9) { const c0 = t.charCodeAt(0);  /* große Zahlen (Punkte) poppen beim Anstieg */
    if (c0 > 47 && c0 < 58) { const k = (x | 0) * 4096 + (y | 0), v = +t; let e = tp.get(k); if (!e) { if (tp.size > 80) tp.clear(); e = { v, t0: -1e9 }; tp.set(k, e); } else if (v !== e.v) { if (v > e.v && v - e.v < 100000) e.t0 = K.frameNow; e.v = v; }
      const a = K.frameNow - e.t0; if (a < 300) { const s = 1 + .22 * Math.sin(Math.PI * a / 300); ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillText(t, 0, 0); ctx.restore(); return; } } }
  ctx.fillText(t, x, y); };
const sc = {};
K.gold = (y0, y1) => { const m = ctx.__gc || (ctx.__gc = new Map()), k = Math.round(y0 * 4) * 65536 + Math.round(y1 * 4); let g = m.get(k); if (g) return g; if (m.size > 200) m.clear(); g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#f6e3a1'); g.addColorStop(.5, '#d4af37'); g.addColorStop(1, '#9c7a24'); m.set(k, g); return g; };
K.stxt = (t, x, y, size, col = '#f4ecd8', al = 'center', w = '400') => { ctx.font = `${w} ${size}px ${SERIF}`; ctx.textAlign = al; ctx.fillStyle = col; ctx.fillText(t, x, y); };
K.shade = (hex, f) => { const k = hex + f; if (sc[k]) return sc[k]; const n = parseInt(hex.slice(1), 16), c = v => Math.round(clamp(f > 1 ? v + (255 - v) * (f - 1) : v * f, 0, 255)); return sc[k] = `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };

K.accent = '#ffffff';
/* Hintergrund: Lux3D-Raum (Spotlicht, Paneele, Vignette – gecacht), sonst schlichtes Onyx */
K.bg = (c0, c1, c2, accent) => { K.accent = accent || '#fff'; if (window.Lux3D && ctx === K.ctx && !ctx.canvas.__off) { try { window.Lux3D.room(); return; } catch (e) {} } ctx.fillStyle = '#0b0a09'; ctx.fillRect(0, 0, K.W, K.H); };
/* Buttons: Zustand pro Position (Hover, Druck-Puls, Halten); Treffer-Objekte werden wiederverwendet. */
const bst = new Map(), bpool = []; let bn = 0;
const bstate = (x, y, w, h) => { const k = (Math.round(x) * 7919 + Math.round(y) * 104729 + Math.round(w)) | 0; let s = bst.get(k); if (!s) { if (bst.size > 300) bst.clear(); s = { h: 0, p: -1e9, hold: 0 }; bst.set(k, s); } return s; };
K.addBtn = (x, y, w, h, action, st) => { const b = bpool[bn] || (bpool[bn] = {}); bn++; b.x = x; b.y = y; b.w = w; b.h = h; b.action = action; b.st = st; K.buttons.push(b); return b; };
K.hover = (x, y, w, h) => K.ptr.on && K.ptr.x >= x && K.ptr.x <= x + w && K.ptr.y >= y && K.ptr.y <= y + h;
/* liefert Skalierung (<1 gedrückt, >1 Hover) und Puls 0..1 und aktualisiert den Zustand */
K.btnFx = (x, y, w, h) => { const st = bstate(x, y, w, h), now = K.frameNow, dt = K.dt || .016, over = K.hover(x - w / 2, y - h / 2, w, h);
  st.h += ((over ? 1 : 0) - st.h) * Math.min(1, dt * 14); st.hold += ((K.ptr.down && over ? 1 : 0) - st.hold) * Math.min(1, dt * 24); const age = now - st.p; st.pulse = age < 260 ? Math.sin(Math.PI * age / 260) : 0;
  st.sc = fx.reduced ? 1 : 1 + .022 * st.h - .05 * st.pulse - .025 * st.hold; return st; };
/* ---------- 3D-Knöpfe: Sockel und Kappe liegen als Sprites im Cache, gezeichnet wird nur drawImage. Beim Drücken sinkt die Kappe in den Sockel. ---------- */
const BS = new Map(), raw = f => (window.__luxRaw ? window.__luxRaw(f) : f()), PADB = 10;
const spr = (key, w, h, draw) => { const S = K.scale || 1, k = key + '@' + S.toFixed(3); let e = BS.get(k); if (e) return e; e = document.createElement('canvas'); e.__off = 1; e.width = Math.max(1, Math.ceil(w * S)); e.height = Math.max(1, Math.ceil(h * S)); const g = e.getContext('2d'); g.scale(S, S); raw(() => draw(g, w, h)); if (BS.size > 260) BS.clear(); BS.set(k, e); return e; };
K.sprite = spr;
const rp = (g, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const lin = (g, x0, y0, x1, y1, ...st) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
const depthOf = h => Math.max(3, Math.min(9, h * .13));
const lumOf = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11) / 255; };
/* kind: 'p' Messing | 's' Onyxlack mit Goldrand | '#rrggbb' eigene Farbe */
const sockel = (kind, w, h, r) => spr('so' + kind + w + '|' + h + '|' + r, w + 2 * PADB, h + 2 * PADB, g => { const d = depthOf(h); g.translate(PADB, PADB);
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 9 * K.scale; g.shadowOffsetY = 4 * K.scale; g.fillStyle = '#000'; rp(g, 1, d, w - 2, h - d - 1, r); g.fill(); g.restore();
  g.fillStyle = kind === 'p' ? lin(g, 0, h - d * 2.4, 0, h, [0, '#8a6a22'], [1, '#4a3510']) : kind === 's' ? lin(g, 0, h - d * 2.4, 0, h, [0, '#15120d'], [1, '#050403']) : lin(g, 0, h - d * 2.4, 0, h, [0, K.shade(kind, .55)], [1, K.shade(kind, .3)]); rp(g, 0, d, w, h - d, r); g.fill();
  g.strokeStyle = kind === 's' ? 'rgba(212,175,55,.22)' : 'rgba(0,0,0,.35)'; g.lineWidth = 1; rp(g, .5, d + .5, w - 1, h - d - 1, r); g.stroke(); });
const kappe = (kind, w, h, r) => spr('ka' + kind + w + '|' + h + '|' + r, w + 2 * PADB, h + 2 * PADB, g => { const f = h - depthOf(h); g.translate(PADB, PADB);
  g.fillStyle = kind === 'p' ? lin(g, 0, 0, w * .12, f, [0, '#fbeeb8'], [.18, '#ecd07a'], [.52, '#d4af37'], [1, '#b08a2a']) : kind === 's' ? lin(g, 0, 0, w * .1, f, [0, '#443c30'], [.45, '#2a251d'], [1, '#1b1812']) : lin(g, 0, 0, w * .1, f, [0, K.shade(kind, 1.3)], [.5, kind], [1, K.shade(kind, .78)]);
  rp(g, 0, 0, w, f, r); g.fill(); g.save(); g.clip();
  if (kind === 'p') { let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < f * 1.4; i++) { g.globalAlpha = .05 + rnd() * .07; g.fillStyle = rnd() > .5 ? '#fff' : '#5a4210'; g.fillRect(0, rnd() * f, w, .6); } g.globalAlpha = 1; }  /* gebürstetes Messing */
  g.fillStyle = lin(g, 0, 0, 0, f * .55, [0, kind === 's' ? 'rgba(255,240,205,.17)' : 'rgba(255,255,255,.38)'], [1, 'rgba(255,255,255,0)']); rp(g, 2, 1.5, w - 4, f * .5, Math.max(0, r - 2)); g.fill(); g.restore();
  g.lineWidth = 1.2; g.strokeStyle = kind === 's' ? lin(g, 0, 0, w, f, [0, 'rgba(246,227,161,.85)'], [.5, 'rgba(156,122,36,.5)'], [1, 'rgba(212,175,55,.65)']) : lin(g, 0, 0, 0, f, [0, 'rgba(255,255,255,.75)'], [1, 'rgba(0,0,0,.18)']); rp(g, .7, .7, w - 1.4, f - 1.4, r); g.stroke(); });
/* Kappe + Sockel zeichnen; liefert die y-Verschiebung der Kappenmitte für die Beschriftung. Koordinaten: Mittelpunkt im Ursprung */
const knopf = (kind, w, h, r, st) => { w = Math.round(w * 2) / 2; h = Math.round(h * 2) / 2; r = Math.round(Math.min(r, h / 2)); const d = depthOf(h), pr = Math.max(st.hold, st.pulse), oy = pr * (d - 1.2) - (fx.reduced ? 0 : st.h * (1 - pr)), x0 = -w / 2 - PADB, y0 = -h / 2 - PADB, tw = w + 2 * PADB, th = h + 2 * PADB;
  ctx.drawImage(sockel(kind, w, h, r), x0, y0, tw, th); ctx.drawImage(kappe(kind, w, h, r), x0, y0 + oy, tw, th);
  if (st.h > .03 && pr < .6) { const a = ctx.globalAlpha; ctx.globalAlpha = a * st.h * .75; ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 1.4; rp(ctx, -w / 2 + .5, -h / 2 + oy + .5, w - 1, h - d - 1, r); ctx.stroke(); ctx.globalAlpha = a; }
  return oy - d / 2; };
K.btn3d = knopf;
/* Schriftgröße so weit verkleinern, dass die Beschriftung passt (gemessen wird je Text nur einmal) */
const fitM = new Map();
const fit = (t, size, max, w = '600') => { const k = t + '|' + size + '|' + (max | 0); let v = fitM.get(k); if (v === undefined) { ctx.font = w + ' ' + size + 'px ' + FONT; const m = ctx.measureText(t).width; v = m > max ? Math.max(9, size * max / m) : size; if (fitM.size > 600) fitM.clear(); fitM.set(k, v); } return v; };
K.fitSize = fit;
/* Linien-Symbole (Feld -10..10), als Sprite gecacht */
const IC = {
  play: g => { g.beginPath(); g.moveTo(-5, -8); g.lineTo(8, 0); g.lineTo(-5, 8); g.closePath(); g.fill(); g.stroke(); },
  cup: g => { g.beginPath(); g.moveTo(-5, -8); g.lineTo(5, -8); g.lineTo(5, -3); g.arc(0, -3, 5, 0, Math.PI); g.closePath(); g.stroke(); g.beginPath(); g.arc(-6.5, -5, 2.6, Math.PI * .4, Math.PI * 1.6); g.moveTo(6.5, -7.6); g.arc(6.5, -5, 2.6, -Math.PI * .5, Math.PI * .6); g.moveTo(0, 2); g.lineTo(0, 6); g.moveTo(-5, 7.5); g.lineTo(5, 7.5); g.stroke(); },
  user: g => { g.beginPath(); g.arc(0, -4, 3.8, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 9, 7.2, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); },
  snd: g => { g.beginPath(); g.moveTo(-8, -3); g.lineTo(-4, -3); g.lineTo(1, -7); g.lineTo(1, 7); g.lineTo(-4, 3); g.lineTo(-8, 3); g.closePath(); g.stroke(); g.beginPath(); g.arc(1, 0, 5, -.9, .9); g.stroke(); g.beginPath(); g.arc(1, 0, 8.4, -.9, .9); g.stroke(); },
  mute: g => { g.beginPath(); g.moveTo(-8, -3); g.lineTo(-4, -3); g.lineTo(1, -7); g.lineTo(1, 7); g.lineTo(-4, 3); g.lineTo(-8, 3); g.closePath(); g.moveTo(4.5, -3); g.lineTo(9, 3); g.moveTo(9, -3); g.lineTo(4.5, 3); g.stroke(); },
  again: g => { g.beginPath(); g.arc(0, 0, 7, -.35, Math.PI * 1.62); g.stroke(); g.beginPath(); g.moveTo(8.6, -8.4); g.lineTo(8.2, -1.6); g.lineTo(1.8, -3.6); g.closePath(); g.fill(); },
  home: g => { g.beginPath(); g.moveTo(-8, 0); g.lineTo(0, -7.5); g.lineTo(8, 0); g.moveTo(-5.6, -1.6); g.lineTo(-5.6, 7); g.lineTo(5.6, 7); g.lineTo(5.6, -1.6); g.stroke(); },
  back: g => { g.beginPath(); g.moveTo(1, -7); g.lineTo(-6, 0); g.lineTo(1, 7); g.moveTo(-6, 0); g.lineTo(8, 0); g.stroke(); },
  grid: g => { for (let i = 0; i < 4; i++) { rp(g, i % 2 ? 1.5 : -7.5, i > 1 ? 1.5 : -7.5, 6, 6, 1.4); g.stroke(); } },
  link: g => { g.save(); g.rotate(-.78); rp(g, -9.5, -3, 10, 6, 3); g.stroke(); rp(g, -.5, -3, 10, 6, 3); g.stroke(); g.restore(); },
  copy: g => { rp(g, -7, -3.5, 10, 11, 2); g.stroke(); g.beginPath(); g.moveTo(-3, -7.5); g.lineTo(6, -7.5); g.lineTo(6, 4); g.stroke(); },
  bot: g => { rp(g, -7, -4, 14, 11, 3); g.stroke(); g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -8); g.moveTo(-3, 4); g.lineTo(3, 4); g.stroke(); g.beginPath(); g.arc(-3, .4, 1.2, 0, 7); g.arc(3, .4, 1.2, 0, 7); g.fill(); g.beginPath(); g.arc(0, -8.4, 1.3, 0, 7); g.fill(); },
  crown: g => { g.beginPath(); g.moveTo(-8, 6); g.lineTo(-9, -4); g.lineTo(-4, 0); g.lineTo(0, -7); g.lineTo(4, 0); g.lineTo(9, -4); g.lineTo(8, 6); g.closePath(); g.stroke(); }
};
K.icon = (n, x, y, s, col = '#e8d08a', lw = 1.6) => { const f = IC[n]; if (!f) return; const e = spr('ic' + n + s + col + lw, s * 1.4, s * 1.4, (g, w) => { g.translate(w / 2, w / 2); g.scale(s / 20, s / 20); g.strokeStyle = g.fillStyle = col; g.lineWidth = lw * 20 / s; g.lineJoin = g.lineCap = 'round'; f(g); }); ctx.drawImage(e, x - s * .7, y - s * .7, s * 1.4, s * 1.4); };
/* o: {primary, size, a, dy, icon, hot (sofort antippbar, auch während der Einblendung), stack (Symbol über dem Text)} */
K.button = (label, x, y, w, h, action, o = {}) => {
  const a = o.a === undefined ? 1 : o.a, dy = o.dy || 0, act = typeof action === 'function'; if (a <= .02) { if (o.hot && act) K.addBtn(x - w / 2, y - h / 2, w, h, action, bstate(x, y, w, h)); return; } const st = K.btnFx(x, y + dy, w, h), txt = String(label == null ? '' : label).replace(/^[^\wÄÖÜäöü]+\s*/, '');
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + dy);
  const oy = knopf(o.primary ? 'p' : 's', w, h, 16, st), ink = o.primary ? '#1a1408' : '#efe6d2', sz = fit(txt, o.size ? Math.min(o.size, 24) : h * .36, w - (o.icon && !o.stack ? 58 : 18));
  if (o.icon && o.stack) { K.icon(o.icon, 0, oy - h * .13, 19, o.primary ? '#1a1408' : '#e8d08a'); K.txt(txt, 0, oy + h * .3, sz, ink, 'center', '600'); }
  else { ctx.font = '600 ' + sz + 'px ' + FONT; const off = o.icon ? 13 : 0; if (o.icon) K.icon(o.icon, -(o._tw || (o._tw = ctx.measureText(txt).width)) / 2 - 7, oy, sz * 1.05, o.primary ? '#1a1408' : '#e8d08a', 1.8); if (o.primary) K.txt(txt, off, oy + sz * .36 + 1, sz, 'rgba(255,246,210,.6)', 'center', '600'); K.txt(txt, off, oy + sz * .36, sz, ink, 'center', '600'); }
  ctx.restore(); if ((a > .6 || o.hot) && act) K.addBtn(x - w / 2, y + dy - h / 2, w, h, action, st);
};
const RUND = { '⌂': 'home', '↻': 'again', '←': 'back' };
K.circle = (label, x, y, action) => {
  const st = K.btnFx(x, y, 44, 44); ctx.save(); ctx.translate(x, y); const oy = knopf('s', 40, 42, 20, st);
  if (RUND[label]) K.icon(RUND[label], 0, oy, 19); else K.txt(label, 0, oy + 6, 16, '#e8d08a', 'center', '400'); ctx.restore(); K.addBtn(x - 22, y - 22, 44, 44, action, st);
};
/* Schild für Punkte/Zeit: Onyx mit feinem Goldrand, Breite in Stufen (Sprite) */
K.badge = (t, x, y, size = 18, max = 280) => { t = String(t); const z = fit(t, size, max - 28), k = t.length + '|' + z; ctx.font = '600 ' + z + 'px ' + FONT; const w = Math.min(max, Math.ceil((ctx.measureText(t).width + 34) / 24) * 24), h = 36;
  ctx.drawImage(spr('bd' + w, w + 12, h + 14, g => { g.translate(6, 4); g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 6 * K.scale; g.shadowOffsetY = 3 * K.scale; g.fillStyle = lin(g, 0, 0, 0, h, [0, '#2c2720'], [1, '#12100c']); rp(g, 0, 0, w, h, h / 2); g.fill(); g.restore(); g.strokeStyle = lin(g, 0, 0, w, h, [0, 'rgba(246,227,161,.8)'], [.5, 'rgba(156,122,36,.5)'], [1, 'rgba(212,175,55,.6)']); g.lineWidth = 1.1; rp(g, .6, .6, w - 1.2, h - 1.2, h / 2); g.stroke(); }), x - w / 2 - 6, y - h / 2 - 4, w + 12, h + 14); K.txt(t, x, y + z * .36, z, '#efe6d2', 'center', '600'); };
K.home = () => { const f = location.pathname.split('/').pop().replace(/\.html$/, ''), q = new URLSearchParams(location.search).get('g'), id = (f === 'play' || f === 'mp') ? q : f === '2048' ? 'g2048' : f; location.href = id && /^[a-z0-9-]+$/.test(id) ? 'spiele/' + ((window.LUX_SLUG || {})[id] || id) + '.html' : 'games.html'; };
/* Zuletzt gewählte Schwierigkeit je Spiel merken (nur lokal) */
const lvKey = () => 'lx-stufe-' + location.pathname.split('/').pop().replace(/\.html$/, '');
K.savedLevel = (def, min, max) => { try { const v = parseInt(localStorage.getItem(lvKey()), 10); return v >= min && v <= max ? v : def; } catch (e) { return def; } };
K.saveLevel = v => { try { localStorage.setItem(lvKey(), String(v)); } catch (e) {} return v; };
K.go = s => { K.scene = s; K.t0 = performance.now(); };

/* Titelgröße: breiteste Zeile messen (einmal je Text und Breite) und notfalls verkleinern */
const mc = document.createElement('canvas').getContext('2d'); /* misst ohne Seitensprache, genau wie die Sprites */
const titelGr = (rows, s, max) => { let v = s; for (let i = 0; i < rows.length; i++) { const k = 'T' + rows[i] + '|' + (s | 0) + '|' + (max | 0); let z = fitM.get(k); if (z === undefined) { mc.font = '400 ' + s + 'px ' + SERIF; const m = mc.measureText(rows[i]).width; z = m > max ? s * max / m : s; fitM.set(k, z); } v = Math.min(v, z); } return v; };
// Menü (minimal). o: {rows:['MEMORY'], pal, sub, play, playLabel, game, best, extra:[{label,fn}]}
K.menu = (now, o) => {
  o = o || {};
  /* Direktstart: Wer auf der Website „Spiel starten“ tippt, landet mit ?los=1 im laufenden Spiel statt in diesem Menü.
     Über das Haus-Symbol im Spiel kommt man hierher zurück (Stufe, Ton, Bestenliste). */
  if (K.auto) { K.auto = false; if (typeof o.play === 'function') { o.play(); return; } }
  const rows = Array.isArray(o.rows) && o.rows.length ? o.rows.map(r => String(r == null ? '' : r)) : ['LUX'];
  const { W, H } = K, t = now - K.t0, maxl = Math.max(1, ...rows.map(r => r.length)), hero = !!o.hero, side = hero && K.land, cx = side ? W * .7 : W / 2, cw = side ? W * .52 : W;
  const s = titelGr(rows, Math.min(K.land ? 54 : 64, (cw - 48) / (maxl * .66)), cw - 64), ex = (Array.isArray(o.extra) ? o.extra : []), low = H < 560;
  let best = 0; try { const b = o.best ? o.best() : 0; best = Number.isFinite(+b) ? Math.max(0, Math.min(1e9, Math.round(+b))) : 0; } catch (e) {}
  const bh = low ? 48 : 62, eh = low ? 38 : 48, th = low ? 44 : 54, gap = 10, need = bh + gap + ex.length * (eh + gap) + th + (best ? 34 : 0);
  const fi = ease(t / 420), top = side ? Math.max(96, (H - (rows.length * s * 1.05 + 92 + need)) / 2 + s * .8) : K.land ? 70 : Math.max(110, H * .14), bottom = top + (rows.length - 1) * s * 1.05;
  if (hero) { const hs = side ? Math.min(W * .5, H * .86) : Math.min(W * .86, H - bottom - 78 - need - 56, 380), hx = side ? W * .27 : W / 2, hy = side ? H * .52 : bottom + 74 + (H - bottom - 74 - need - 46) / 2; if (hs > 90) K.hero(o.game, hx, hy, hs, now, t); }
  ctx.globalAlpha = fi; K.txt('LUX.ARCADE', cx, top - s * .95, 11, '#b8995a', 'center', '600');
  rows.forEach((w, r) => K.goldText(w, cx, top + r * s * 1.05 + (1 - fi) * 14, s, { shine: ((now + r * 160) % 5200) / 900 }));
  { const lw = 64 * ease((t - 120) / 500), ly = bottom + 23; ctx.fillStyle = '#d4af37'; ctx.fillRect(cx - lw / 2, ly, Math.max(0, lw / 2 - 7), 1); ctx.fillRect(cx + 7, ly, Math.max(0, lw / 2 - 7), 1); ctx.beginPath(); ctx.moveTo(cx, ly - 3.5); ctx.lineTo(cx + 4, ly + .5); ctx.lineTo(cx, ly + 4.5); ctx.lineTo(cx - 4, ly + .5); ctx.fill(); }
  { /* Untertitel: passt er nicht in die Breite, auf zwei Zeilen teilen (Umbruch wird je Text gemerkt) */
    const sub = o.sub == null ? '' : String(o.sub), k = sub + '|' + (cw | 0); if (K._subK !== k) { K._subK = k; ctx.font = '500 15px ' + FONT; let l = [sub]; const ges = ctx.measureText(sub).width;
      if (ges > cw - 40) { const ws = sub.split(' '); let a = ''; while (ws.length && ctx.measureText(a + ws[0]).width < ges / 2) a += ws.shift() + ' '; if (ws.length) a += ws.shift(); l = [a.trim(), ws.join(' ')]; } K._subL = l; }
    K._subL.forEach((z, i) => K.txt(z, cx, bottom + (K._subL.length > 1 ? 50 : 58) + i * 19, 15, '#b3a98f', 'center', '500')); }
  ctx.globalAlpha = 1;
  const e = i => ease((t - 120 - i * 60) / 320), dy = i => (1 - e(i)) * 18, bw = Math.min(300, cw - 72);
  let yy = hero && !side ? H - need - 34 : side ? bottom + 92 : Math.min(bottom + 78, H - need - 24), i = 0;
  const user = (() => { try { return (typeof Arcade !== 'undefined' && Arcade && typeof Arcade.user === 'function') ? Arcade.user() : null; } catch (e) { return null; } })();
  if (typeof o.play === 'function') { K.button(o.playLabel || 'Spielen', cx, yy + bh / 2, bw, bh, () => { K.curtain(); o.play(); }, { primary: true, a: e(0), dy: dy(0), size: low ? 19 : 22, icon: 'play', hot: true });
    if (!fx.reduced && e(0) > .98) { const ph = ((now + 1400) % 3600) / 900; if (ph < 1) fx.shine(ctx, cx - bw / 2, yy, bw, bh - depthOf(bh), 16, ph); } yy += bh + gap; i++; }
  ex.forEach(x => { try { if (typeof x.fn === 'function') { K.button(x.label(), cx, yy + eh / 2, bw, eh, x.fn, { a: e(i), dy: dy(i), size: 17 }); yy += eh + gap; i++; } } catch (e) {} });
  const tw = (bw - 2 * 8) / 3, tile = (n, label, icon, fn) => K.button(label, cx + (n - 1) * (tw + 8), yy + th / 2, tw, th, fn, { a: e(i), dy: dy(i), size: 12.5, icon, stack: true });
  tile(0, 'Bestenliste', 'cup', () => { try { if (typeof Arcade !== 'undefined' && Arcade && typeof Arcade.openBoard === 'function') Arcade.openBoard(o.game); } catch (e) {} });
  tile(1, user ? (user.pro ? 'PRO ' : '') + String(user.name || 'Spieler').split(' ')[0].slice(0, 14) : 'Anmelden', 'user', () => { try { if (typeof Arcade === 'undefined' || !Arcade) return; if (user && typeof Arcade.openBoard === 'function') Arcade.openBoard(o.game); else if (typeof Arcade.login === 'function') Arcade.login(); } catch (e) {} });
  tile(2, K.muted ? 'Ton aus' : 'Ton an', K.muted ? 'mute' : 'snd', K.toggleSound); yy += th;
  if (best) { ctx.globalAlpha = e(i); const z = 'Rekord  ' + best.toLocaleString('de-DE'); K.icon('crown', cx - (K._bw || (ctx.font = '600 14px ' + FONT, ctx.measureText(z).width)) / 2 - 6, Math.min(H - 20, yy + 21), 15, '#d4af37'); K.txt(z, cx + 8, Math.min(H - 15, yy + 26), 14, '#d9bd74', 'center', '600'); ctx.globalAlpha = 1; }
  K.circle('⌂', 34, 34, K.home);
};
/* Geprägte Goldschrift (Sprite): dunkle Unterkante, helle Oberkante, Verlauf; o.shine 0..1 = Lichtreflex, der über die Buchstaben läuft. y = Grundlinie, Ausrichtung mittig */
let scr = null;
K.goldText = (t, x, y, size, o = {}) => { t = String(t); size = Math.round(size * 2) / 2; const S = K.scale; let e = BS.get('gt' + t + size + '@' + S.toFixed(3)), w; if (e) w = e.__w; else { mc.font = '400 ' + size + 'px ' + SERIF; w = Math.ceil(mc.measureText(t).width + size * .5); } const h = size * 1.5;
  if (!e) { e = spr('gt' + t + size, w, h, g => { g.font = '400 ' + size + 'px ' + SERIF; g.textAlign = 'center'; const b = size * 1.05, m = w / 2, d = Math.max(1.5, size * .055);
    g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = size * .16 * S; g.shadowOffsetY = size * .09 * S; g.fillStyle = '#2a1e08'; g.fillText(t, m, b + d); g.restore();
    for (let i = d; i > 0; i -= .5) { g.fillStyle = i > d * .5 ? '#5a4212' : '#80621f'; g.fillText(t, m, b + i); }
    g.fillStyle = '#fff6d2'; g.fillText(t, m - size * .012, b - size * .016); g.fillStyle = lin(g, 0, b - size * .78, 0, b + size * .04, [0, '#fbeebb'], [.42, '#dcb64a'], [.56, '#b98f2b'], [1, '#ecd07a']); g.fillText(t, m, b); }); e.__w = w; }
  const sh = o.shine; if (sh > 0 && sh < 1 && !fx.reduced) { if (!scr) { scr = document.createElement('canvas'); scr.__off = 1; } if (scr.width < e.width || scr.height < e.height) { scr.width = Math.max(scr.width, e.width); scr.height = Math.max(scr.height, e.height); } const g = scr.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(e, 0, 0); g.globalCompositeOperation = 'source-atop'; const bw = e.height * .9, px = -bw + sh * (e.width + bw * 2);
    raw(() => { g.fillStyle = lin(g, px, 0, px + bw, bw * .3, [0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']); g.fillRect(0, 0, e.width, e.height); }); ctx.drawImage(scr, 0, 0, e.width, e.height, x - w / 2, y - size * 1.05, w, h); return; }
  ctx.drawImage(e, x - w / 2, y - size * 1.05, w, h); };
/* Schwebendes Spielsymbol: das 3D-Cover des Spiels, weich in den Raum ausgeblendet; ohne Cover eine Goldmünze mit dem Anfangsbuchstaben */
const HI = new Map();
K.hero = (id, x, y, size, now, t) => { let e = HI.get(id); if (!e) { e = { cv: null, at: 0, bad: false }; HI.set(id, e); if (/^[a-z0-9-]+$/.test(id || '')) { const im = new Image(), slug = (window.LUX_SLUG || {})[id] || id, L = [slug, id].filter((v, i, a) => a.indexOf(v) === i); im.onload = () => { const c = document.createElement('canvas'); c.__off = 1; c.width = c.height = 480; const g = c.getContext('2d'); raw(() => { g.drawImage(im, 0, 0, 480, 480); g.globalCompositeOperation = 'destination-in'; const q = g.createRadialGradient(240, 240, 130, 240, 240, 240); q.addColorStop(0, '#000'); q.addColorStop(.55, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 480, 480); }); e.cv = c; e.at = performance.now(); };
      let n = 0; const nx = () => { if (n < L.length) im.src = 'covers/480/' + L[n++] + '.webp'; else e.bad = true; }; im.onerror = nx; nx(); } else e.bad = true; }
  const bob = fx.reduced ? 0 : Math.sin(now / 1100) * size * .014, par = fx.reduced || !K.ptr.on ? 0 : (K.ptr.x / K.W - .5) * -10; ctx.save(); ctx.globalAlpha = ease(t / 500); fx.rays(ctx, x + par * .4, y - size * .02, size * .58, { a: .16, speed: .05 });
  if (e.cv) { ctx.globalAlpha = ease((now - e.at) / 380); ctx.drawImage(e.cv, x - size / 2 + par, y - size / 2 + bob, size, size); } else if (e.bad && K.L3) { const m = String(document.title || 'L').charAt(0).toUpperCase(); K.L3.coin(x + par, y + bob, size * .24, { label: m }); } ctx.restore(); };
/* Vorhang: zwei Onyxflügel mit Goldkante öffnen sich über dem schon laufenden Spiel (rein optisch, 480 ms, blockiert nichts) */
let vh = -1e9; K.curtain = () => { if (!fx.reduced) vh = performance.now(); };
const vorhang = now => { const t = (now - vh) / 480; if (t >= 1 || t < 0) return; const W = K.W, H = K.H, w = W / 2 + 2, e = t * t * (3 - 2 * t), im = spr('vh' + Math.round(W) + 'x' + Math.round(H), w, H, g => { g.fillStyle = lin(g, 0, 0, w, 0, [0, '#0b0a09'], [.7, '#1b1813'], [1, '#2b251b']); g.fillRect(0, 0, w, H); g.globalAlpha = .05; g.fillStyle = '#f6e3a1'; for (let x = 18; x < w; x += 36) g.fillRect(x, 0, 1, H); g.globalAlpha = 1; g.fillStyle = lin(g, w - 6, 0, w, 0, [0, '#7a5a1c'], [.5, '#f6e3a1'], [1, '#9c7a24']); g.fillRect(w - 5, 0, 5, H); g.strokeStyle = 'rgba(212,175,55,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w - 5, H / 2 - 60); g.lineTo(w - 65, H / 2); g.lineTo(w - 5, H / 2 + 60); g.stroke(); });
  ctx.drawImage(im, -e * w, 0, w, H); ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(im, -e * w, 0, w, H); ctx.restore(); };
// Ergebnis-Karte (einheitlicher lux.arcade-Abschied). o: {at, title, big, lines:[], again, game, accent, time (Sekunden), record}
const fmtTime = s => { s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
K.over = (now, o) => {
  o = o || {};
  const { W, H } = K, at = Number.isFinite(+o.at) ? +o.at : now, el = Math.max(0, now - at), t = ease(el / 280), pop = fx.reduced ? 1 : .92 + .08 * (el > 0 ? (K.fx.EASE ? K.fx.EASE.back(clamp(el / 460, 0, 1)) : 1) : 0);
  const rawLines = Array.isArray(o.lines) ? o.lines : [], cw = 344, ch = 468, sc = Math.min(1, (W - 20) / cw, (H - 84) / ch), cx = W / 2, cy = H / 2 + 14 * sc;
  if (K._ovAt !== at && el >= 0) { K._ovAt = at; K._ovL = false; K._ovN = -1; K._ovT = 0; K._ovRec = !!(o.record || rawLines.some(l => /neuer rekord|new record/i.test(String(l)))); if (!K._ovRec) fx.celebrate(false, cx, cy - 150 * sc); }
  const rec = K._ovRec, acc = (typeof o.accent === 'string' && o.accent) || '#d4af37', title = String(o.title == null ? 'Fertig' : o.title);
  const lines = rawLines.slice(0, 4).map(l => String(l).replace(/^[^\wÄÖÜäöü]+\s*/, '').slice(0, 44));
  let rw = null; try { if (window.LuxProgress && LuxProgress.lastReward && LuxProgress.lastReward.game === o.game && Date.now() - LuxProgress.lastReward.at < 20000) rw = LuxProgress.lastReward; } catch (e) {}
  if (o.time) lines.push('Spielzeit: ' + fmtTime(o.time));
  ctx.globalAlpha = .84 * t; ctx.fillStyle = '#08080a'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  if (rec) { ctx.save(); ctx.globalAlpha = ease((el - 200) / 600); fx.rays(ctx, cx, cy - 226 * sc, 300 * sc, { a: .55, speed: .1 }); ctx.restore(); }
  ctx.save(); ctx.globalAlpha = t; ctx.translate(cx, cy + (1 - t) * 24); ctx.scale(sc * pop, sc * pop);
  ctx.drawImage(karte(rec), -cw / 2 - 20, -ch / 2 - 20, cw + 40, ch + 40);
  K.stxt(title, 0, -158, Math.min(31, 31 * 17 / Math.max(17, title.length)), '#f4ecd8');
  let big = String(o.big == null ? '' : o.big); if (!fx.reduced && /^\d{1,9}$/.test(big)) { const v = Math.round(+big * (1 - Math.pow(1 - clamp((el - 120) / 800, 0, 1), 3))); if (v !== K._ovN) { if (v > 0 && now - K._ovT > 70) { K._ovT = now; K.beep(900 + 500 * v / Math.max(1, +big), 1200, .03, 'sine', .014); } K._ovN = v; } big = String(v); }
  const fz = big.length > 8 ? 46 : 62; if (acc !== '#d4af37') K.stxt(big, 0, -88, fz, acc); else K.zahl(big, 0, -88, fz);
  for (let i = 0; i < lines.length && i < 5; i++) { const hot = rec && /rekord/i.test(lines[i]); K.txt(lines[i], 0, -56 + i * 19, hot ? 15 : 14, hot ? '#f6e3a1' : '#a89e89', 'center', hot ? '700' : '500'); }
  if (rw) xpZeile(rw, 50, el);
  ctx.restore();
  if (rec) { const mt = clamp((el - 180) / 620, 0, 1), my = cy - 232 * sc - (fx.reduced ? 0 : (1 - K.bounce(mt)) * 260); if (mt > 0) K.medal(cx, my, 40 * sc, 1); if (mt > .37 && !K._ovL) { K._ovL = true; fx.celebrate(true, cx, cy - 226 * sc); fx.haptic(18); K.beep(520, 780, .16, 'triangle', .06); K.beep(780, 1040, .2, 'triangle', .055, .12); K.beep(1040, 1560, .34, 'triangle', .05, .26); } }
  { const ph = rec ? ((el - 700) % 4200) / 1000 : (el - 500) / 1000; if (el > 500 && ph > 0 && ph < 1) fx.shine(ctx, cx - 172 * sc, cy - 234 * sc, 344 * sc, 468 * sc, 24, ph); }
  /* „Noch mal“ reagiert ab dem ersten Bild; die Nebenknöpfe erst nach 300 ms, damit hektisches Tippen am Rundenende niemanden aus dem Spiel wirft */
  const dy = (1 - t) * 24, b2 = el > 300 ? t : Math.min(.6, t), by = cy + 116 * sc;
  K.button('Noch mal', cx, by, 296 * sc, 66 * sc, typeof o.again === 'function' ? () => { fx.clear && fx.clear(); o.again(); } : () => { location.href = 'games.html'; }, { primary: true, a: t, dy, size: 23, icon: 'again', hot: true });
  K.button('Bestenliste', cx - 76 * sc, by + 68 * sc, 144 * sc, 48, () => { try { if (typeof Arcade !== 'undefined' && Arcade && typeof Arcade.openBoard === 'function') Arcade.openBoard(o.game); } catch (e) {} }, { a: b2, dy, size: 15, icon: 'cup' });
  K.button('Alle Spiele', cx + 76 * sc, by + 68 * sc, 144 * sc, 48, () => { location.href = 'games.html'; }, { a: b2, dy, size: 15, icon: 'grid' });
};
/* Karte als lackierte Onyxplatte mit Messingrahmen (Sprite 384×508, Karte 344×468 mittig) */
const karte = rec => spr('karte' + (rec ? 1 : 0), 384, 508, g => { g.translate(20, 20); const w = 344, h = 468; g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 16 * K.scale; g.shadowOffsetY = 7 * K.scale; g.fillStyle = lin(g, 0, 0, 0, h, [0, '#8a6a22'], [1, '#3a2a0c']); rp(g, 0, 4, w, h - 2, 26); g.fill(); g.restore();
  g.fillStyle = lin(g, 0, 0, w, h, [0, '#f6e3a1'], [.28, '#c9a24a'], [.5, '#8a6a22'], [.76, '#d8b45c'], [1, '#7a5a1c']); rp(g, 0, 0, w, h - 5, 26); g.fill(); g.fillStyle = lin(g, 0, 0, w * .4, h, [0, '#2a251d'], [.4, '#16130f'], [1, '#0e0c0a']); rp(g, 4, 4, w - 8, h - 13, 22); g.fill();
  g.save(); g.clip(); const q = g.createRadialGradient(w * .3, -20, 0, w * .3, -20, h * .75); q.addColorStop(0, rec ? 'rgba(246,220,150,.26)' : 'rgba(246,227,161,.14)'); q.addColorStop(1, 'rgba(246,227,161,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); let r = 5; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 1400; i++) { g.globalAlpha = rnd() * .05; g.fillStyle = '#f6e3a1'; g.fillRect(rnd() * w, rnd() * h, 1, 1); } g.restore();
  g.strokeStyle = 'rgba(246,227,161,.22)'; g.lineWidth = 1; rp(g, 10.5, 10.5, w - 21, h - 26, 17); g.stroke(); g.fillStyle = 'rgba(212,175,55,.55)'; g.fillRect(w / 2 - 60, 94, 120, 1); });
K.karte = (x, y, sc, rec) => ctx.drawImage(karte(rec), x - 192 * sc, y - 254 * sc, 384 * sc, 508 * sc); K.titelGr = titelGr;
/* Laufende Zahl in Goldschrift: Verlauf aus dem Cache, dunkle Unterkante statt Schattenunschärfe */
K.zahl = (t, x, y, size) => { K.stxt(t, x, y + size * .05, size, '#4e390f'); K.stxt(t, x, y, size, K.gold(y - size * .8, y + size * .05)); };
/* Orden: 1 Gold, 2 Silber, 3 Bronze – mit Band, als Sprite */
const MED = [['#fff0b8', '#d4af37', '#7a5a1c'], ['#fbf7ee', '#c4bdae', '#6d675b'], ['#f3c79a', '#b87842', '#5f3817']];
K.medal = (x, y, r, place = 1) => { const m = MED[clamp((place | 0) - 1, 0, 2)], R = 40, e = spr('med' + place, 120, 150, g => { g.translate(60, 88); g.fillStyle = lin(g, -24, 0, 24, 0, [0, '#6d1424'], [.5, '#c23a50'], [1, '#6d1424']); g.beginPath(); g.moveTo(-26, -84); g.lineTo(-6, -84); g.lineTo(9, -30); g.lineTo(-11, -30); g.fill(); g.fillStyle = lin(g, -24, 0, 26, 0, [0, '#8a1b2e'], [1, '#d8506a']); g.beginPath(); g.moveTo(26, -84); g.lineTo(6, -84); g.lineTo(-9, -30); g.lineTo(11, -30); g.fill();
    g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 10 * K.scale; g.shadowOffsetY = 5 * K.scale; g.fillStyle = m[2]; g.beginPath(); g.arc(0, 3, R, 0, 7); g.fill(); g.restore(); g.fillStyle = lin(g, -R, -R, R, R, [0, m[0]], [.45, m[1]], [1, m[2]]); g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.fillStyle = lin(g, R, R, -R, -R, [0, m[0]], [.5, m[1]], [1, m[2]]); g.beginPath(); g.arc(0, 0, R * .8, 0, 7); g.fill();
    g.fillStyle = lin(g, -R, -R, R, R, [0, m[1]], [1, m[0]]); g.beginPath(); g.arc(0, 0, R * .74, 0, 7); g.fill(); g.font = '700 40px ' + SERIF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(255,250,225,.8)'; g.fillText(String(place), 0, 3.5); g.fillStyle = m[2]; g.fillText(String(place), 0, 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-R * .32, -R * .52, R * .34, R * .16, -.6, 0, 7); g.fill(); }), k = r / R; ctx.drawImage(e, x - 60 * k, y - 88 * k, 120 * k, 150 * k); };
/* XP-Zeile: Balken füllt sich vom alten zum neuen Stand bis zum nächsten Rang */
const xpZeile = (rw, y, el) => { const g0 = Math.max(0, Math.floor(+rw.gain) || 0); let R = null; if (K._xpAt !== rw.at) { K._xpAt = rw.at; try { const xp = LuxProgress.load().xp; K._xpR = LuxProgress.rank(xp); K._xpA = LuxProgress.rank(Math.max(0, xp - g0)); } catch (e) { K._xpR = null; } } R = K._xpR;
  const p = fx.reduced ? 1 : ease((el - 500) / 900), w = 272, x = -w / 2; K.txt('+' + Math.round(g0 * p) + ' XP' + (rw.laurels ? ' · +' + (Math.max(0, Math.floor(+rw.laurels) || 0)) + (rw.laurels === 1 ? ' Lorbeer' : ' Lorbeeren') : ''), x, y, 13, '#f6e3a1', 'left', '700'); if (!R) return;
  K.txt(R.nextName ? R.name + ' · ' + R.xp + '/' + R.next : R.name, -x, y, 12, '#9a917f', 'right', '600'); const a = K._xpA.level === R.level ? clamp(K._xpA.pct, 0, 1) : 0, f = a + (clamp(R.pct, 0, 1) - a) * p;
  ctx.drawImage(spr('xpL', w, 10, g => { g.fillStyle = '#060504'; rp(g, 0, 0, w, 10, 5); g.fill(); g.strokeStyle = 'rgba(246,227,161,.3)'; g.lineWidth = 1; rp(g, .5, .5, w - 1, 9, 4.5); g.stroke(); }), x, y + 8, w, 10);
  const bw = Math.max(7, (w - 4) * f), im = spr('xpF', w - 4, 6, g => { g.fillStyle = lin(g, 0, 0, 0, 6, [0, '#fff0b8'], [.5, '#d4af37'], [1, '#8a6a22']); rp(g, 0, 0, w - 4, 6, 3); g.fill(); }); ctx.drawImage(im, 0, 0, im.width * bw / (w - 4), im.height, x + 2, y + 10, bw, 6); };

// Start: draw(now) wird jedes Bild aufgerufen; h = {down,move,up,key}
K.run = (draw, h = {}) => {
  K.layout();
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * K.W, y: (e.clientY - r.top) / r.height * K.H }; };
  const P = K.ptr, track = (e, down) => { const r = cv.getBoundingClientRect(); P.x = (e.clientX - r.left) / r.width * K.W; P.y = (e.clientY - r.top) / r.height * K.H; P.on = e.pointerType === 'mouse'; if (down !== undefined) P.down = down; };
  cv.addEventListener('pointerdown', e => {
    K.audio(); track(e, true); P.t = performance.now(); const m = pos(e);
    for (let i = K.buttons.length - 1; i >= 0; i--) { const b = K.buttons[i]; if (m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h) { K.beep(340, 190, .05, 'triangle', .05); K.beep(900, 1150, .035, 'sine', .022, .012); fx.haptic(8); if (b.st) b.st.p = performance.now(); fx.ripple(m.x, m.y, Math.min(34, b.h * .7)); if (typeof b.action === 'function') { try { b.action(); } catch (err) { console.warn(err); } } return; } }
    if (K.scene === 'play' && h.down) { try { cv.setPointerCapture(e.pointerId); } catch (x) {} try { h.down(m, e); } catch (err) { console.warn(err); } }
  });
  let cur = ''; cv.addEventListener('pointermove', e => { track(e); if (P.on) { let c = ''; for (let i = K.buttons.length - 1; i >= 0 && !c; i--) { const b = K.buttons[i]; if (P.x >= b.x && P.x <= b.x + b.w && P.y >= b.y && P.y <= b.y + b.h) c = 'pointer'; } if (c !== cur) cv.style.cursor = cur = c; } if (K.scene === 'play' && h.move) { try { h.move(pos(e), e); } catch (err) { console.warn(err); } } });
  cv.addEventListener('pointerup', e => { track(e, false); if (K.scene === 'play' && h.up) { try { h.up(pos(e), e); } catch (err) { console.warn(err); } } });
  cv.addEventListener('pointerleave', () => { P.on = false; }); cv.addEventListener('pointercancel', () => { P.on = false; P.down = false; });
  addEventListener('keydown', e => { const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; /* Tasten im Login-Formular (Leertaste im Passwort, Enter) dürfen kein Spiel starten / den Ton umschalten */
    K.audio(); if (e.code === 'KeyM' && !K.typing) return K.toggleSound(); if (h.key) { try { h.key(e); } catch (err) { console.warn(err); } } });
  let ema = 16, lastQ = 0, lastT = 0, q0 = 0, ema0 = 0, fest = false;
  const startLoop = () => { (function loop(now) { requestAnimationFrame(loop); now = now || performance.now(); K.frameNow = now; fx.begin(ctx, now); K.dt = fx.dt || .016; K.buttons.length = 0; bn = 0;
    /* adaptive Auflösung: bei dauerhaft langsamen Frames (alte iPads) Renderauflösung stufenweise senken */
    if (lastT && now - lastT < 1000) { ema += (Math.min(100, now - lastT) - ema) * .04;
      /* Hat die letzte Senkung nichts gebracht (z. B. Stromsparmodus mit 30 Bildern/s), Schärfe zurückholen und so lassen */
      if (q0 && now - lastQ > 2200) { if (ema > ema0 * .88) { K.q = q0; fest = true; K.layout(); } q0 = 0; }
      if (!fest && ema > 28 && now - lastQ > 2500 && K.scale > 1.05 && K.q > .5) { q0 = K.q; ema0 = ema; K.q *= .82; lastQ = now; K.layout(); ema = 18; } } lastT = now;
    const age = now - K.t0, S = K.scale, sk = fx.shakeOffset(), zoom = fx.reduced || age > 400 ? 0 : .02 * (1 - ease(age / 400));
    ctx.setTransform(S, 0, 0, S, 0, 0); ctx.globalAlpha = 1;
    if (sk) { ctx.fillStyle = '#0b0a09'; ctx.fillRect(-30, -30, K.W + 60, K.H + 60); ctx.translate(fx._sx, fx._sy); }
    const pz = fx.punchScale(); if (pz) { const px = fx._px, py = fx._py; ctx.translate(px, py); ctx.scale(1 + pz, 1 + pz); ctx.translate(-px, -py); }
    if (zoom) { ctx.translate(K.W / 2, K.H / 2); ctx.scale(1 + zoom, 1 + zoom); ctx.translate(-K.W / 2, -K.H / 2); }
    draw(now);
    ctx.setTransform(S, 0, 0, S, 0, 0); fx.overlay(ctx);
    const fa = fx.reduced ? 0 : 1 - ease(age / 380); if (fa > .01) { ctx.fillStyle = `rgba(11,10,9,${fa})`; ctx.fillRect(0, 0, K.W, K.H); } vorhang(now);
  })(); };
  /* Lade-Werbung (ads.js): Spielstart erst nach dem einmaligen Interstitial.
     PRO-Nutzer und Fehler im Werbemodul starten das Spiel sofort – der
     Spielfluss wird nie blockiert. */
  try { if (window.LuxAds && typeof LuxAds.gate === 'function') { LuxAds.gate().then(startLoop, startLoop); return; } } catch (e) {}
  startLoop();
};
return K;
})();
