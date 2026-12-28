/* Gemeinsame Helfer der Brettspiele im Mehrspieler (mpmore.js, mpnew.js): Prüfungen, Sprites, Layout, Spieler-Schilder in Lux3D-Optik.
   Lädt nach mp.js und vor beiden Dateien. */
window.MPBoard = (() => {
'use strict';
const K = Kit, { T } = Mini, ctx = K.ctx;
const isObj = a => !!a && typeof a === 'object' && !Array.isArray(a);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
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
  const { W, H } = x, land = W > H * 1.15, pad = o.pad, PH = 60, top = 72, bot = o.bot || 60, et = o.top || 0, eb = o.under || 0, luft = o.luft || 0;
  const aw = land ? W - 2 * (PW + 40) : W - 22, ah = H - top - 14 - bot - (land ? 0 : PH + 16) - et - eb;
  const cs = Math.max(10, Math.min(o.max, (aw - 2 * pad) / cols, (ah - 2 * pad) / rows)), bw = cs * cols, bh = cs * rows;
  const block = bh + 2 * pad + luft + bot + et + eb + (land ? 0 : PH + 16), yb = top + Math.max(0, (H - top - 14 - block) / 2);
  const y0 = yb + (land ? 0 : PH + 16) + et + pad, x0 = (W - bw) / 2, sy = y0 + bh + pad + eb + 30 + luft;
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
const status = (x, g, txt, mine) => { if (!txt) return; const fit = (size, font) => { ctx.save(); ctx.font = `${font} ${size}px ${K.FONT}`; const w = ctx.measureText(txt).width; ctx.restore(); return Math.max(11, Math.floor(size * Math.min(1, (x.W - 24) / (w * 1.08 || 1)))); }; if (mine) L3.text(txt, x.W / 2, g.sy - 6, fit(24, '400'), '#f6e3a1', { weight: 400 }); else T(txt, x.W / 2, g.sy, fit(15, '600'), '#a99f8b', 'center', '600'); };
const shadowSpr = r => spr('shd', r * 2.6, r * 1.4, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(1, h / w); const q = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); q.addColorStop(0, 'rgba(0,0,0,.55)'); q.addColorStop(.6, 'rgba(0,0,0,.25)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, w / 2, 0, TAU); g.fill(); });
const shadowAt = (cx, cy, r, a = 1) => { const c = shadowSpr(Math.round(r)); ctx.save(); ctx.globalAlpha *= a; blit(c, cx - r * 1.3, cy - r * .7, r * 2.6, r * 1.4); ctx.restore(); };
return { isObj, int, L3, TAU, R, cl, EO, EB, RM, sh, rrp, spr, blit, lay, plate, status, shadowAt };
})();
