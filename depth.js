/* lux.arcade – 3D-Optik für alle Canvas-Spiele: Schatten, Sockel, Verlauf, Glanz und Lichtkante für Kacheln, Buttons und Kugeln. */
(() => {
'use strict';
const P = CanvasRenderingContext2D.prototype;
if (P.__depth) return; P.__depth = 1;
const o = {}; ['fill', 'fillRect', 'beginPath', 'moveTo', 'lineTo', 'arcTo', 'arc', 'rect', 'roundRect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse'].forEach(n => { o[n] = P[n]; });
/* Einheitliche Farbwelt (Werte aus PALETTE.md): jede Spielfarbe wird auf die Juwelen-Palette gezogen. Farbton -> Juwel, Helligkeit -> Rampe dunkel / Grundton / hell. Grautöne werden warm. */
const J = { gold: ['#9c7a24', '#d4af37', '#f6e3a1'], rubin: ['#7a1526', '#b8283f', '#e0566a'], bernstein: ['#9a6a14', '#d99a2b', '#f5c45a'], smaragd: ['#0f5a39', '#1e8c5a', '#3cc489'], tuerkis: ['#12656f', '#1f9aa8', '#52c9d6'], saphir: ['#163a75', '#2a5db0', '#5b8ee0'], amethyst: ['#4f2c7d', '#7d4fb8', '#a982e0'] };
const HUE = { gold: 48, rubin: 352, bernstein: 30, smaragd: 150, tuerkis: 185, saphir: 216, amethyst: 268 };
const hx = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const RAMP = {}; Object.keys(J).forEach(k => { RAMP[k] = J[k].map(hx); });
const NAMED = { white: '#ffffff', black: '#000000', red: '#ff0000', green: '#008000', lime: '#00ff00', blue: '#0000ff', yellow: '#ffff00', orange: '#ffa500', purple: '#800080', gray: '#808080', grey: '#808080', cyan: '#00ffff', magenta: '#ff00ff', pink: '#ffc0cb', gold: '#d4af37' };
const LC = new Map(), OUT = new Set(['#0b0a09', '#15130f', '#1e1b15', '#0f1712', '#f4ecd8', '#9a917f', '#d4af37', '#f6e3a1', '#9c7a24', '#efe6d2', '#ffffff', '#c9bea5', '#2b2925', '#4a463f', '#151412']);
Object.keys(J).forEach(k => J[k].forEach(v => OUT.add(v)));
let RAW = 0;
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex2 = c => '#' + ((1 << 24) | (Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2])).toString(16).slice(1);
function hsl2rgb(h, s, l) { const C = (1 - Math.abs(2 * l - 1)) * s, X = C * (1 - Math.abs((h / 60) % 2 - 1)), m = l - C / 2; const q = h < 60 ? [C, X, 0] : h < 120 ? [X, C, 0] : h < 180 ? [0, C, X] : h < 240 ? [0, X, C] : h < 300 ? [X, 0, C] : [C, 0, X]; return [(q[0] + m) * 255, (q[1] + m) * 255, (q[2] + m) * 255]; }
function lux(v) {
  if (RAW || typeof v !== 'string' || v.length > 48) return v; const hit = LC.get(v); if (hit !== undefined) return hit;
  let r, g, b, a = 1, m, t = v.trim().toLowerCase(), out = v; if (NAMED[t]) t = NAMED[t];
  if (OUT.has(t)) { LC.set(v, v); return v; }
  if ((m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/.exec(t))) { let h = m[1]; if (h.length === 3) h = h.replace(/./g, c => c + c); const n = parseInt(h, 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else if ((m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/.exec(t))) { r = +m[1]; g = +m[2]; b = +m[3]; a = m[4] === undefined ? 1 : +m[4]; }
  else if ((m = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%\s*(?:[,/]\s*([\d.]+)\s*)?\)$/.exec(t))) { [r, g, b] = hsl2rgb(+m[1] % 360, +m[2] / 100, +m[3] / 100); a = m[4] === undefined ? 1 : +m[4]; }
  if (r !== undefined) {
    r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0, s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), R, G, B;
    if (d) h = mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4); if (h < 0) h += 360;
    if (l < .2 || (s < .14 && l < .94) || l > .86) {  /* neutral: warmes Onyx / Perle / Elfenbein (helle Pastelltöne werden Elfenbein) */
      const c = l < .2 ? hsl2rgb(36, Math.min(.22, s * .35), l * .9) : l > .86 ? lerp([201, 190, 165], [244, 236, 216], Math.min(1, (l - .86) / .1)) : hsl2rgb(40, Math.min(.16, s + .05), l); R = c[0]; G = c[1]; B = c[2];
    } else if (h >= 15 && h <= 65 && s < .5) {  /* gedämpfte Sand-/Braun-/Beigetöne bleiben warm-neutral (z. B. Schachbrett) */
      const c = lerp([74, 70, 63], [239, 230, 210], Math.max(0, Math.min(1, (l - .25) / .6))); R = c[0]; G = c[1]; B = c[2];
    } else {
      let best = 'rubin', bd = 999; for (const k in HUE) { const dd = Math.min(Math.abs(HUE[k] - h), 360 - Math.abs(HUE[k] - h)); if (dd < bd) { bd = dd; best = k; } }
      const rp = RAMP[best], u = Math.max(.22, Math.min(.85, l)), c = u <= .55 ? lerp(rp[0], rp[1], (u - .22) / .33) : lerp(rp[1], rp[2], (u - .55) / .3); R = c[0]; G = c[1]; B = c[2];
    }
    out = a >= 1 ? hex2([R, G, B]) : `rgba(${Math.round(R)},${Math.round(G)},${Math.round(B)},${a})`;
  }
  if (LC.size > 4000) LC.clear(); LC.set(v, out); if (out !== v && out.charAt(0) === '#') OUT.add(out); return out;
}
window.__lux = lux; window.__luxRaw = fn => { RAW++; try { return fn(); } finally { RAW--; } };
window.LUX_PAL = { onyx: '#0b0a09', onyx2: '#15130f', onyx3: '#1e1b15', felt: '#0f1712', ivory: '#f4ecd8', muted: '#9a917f', gold: '#d4af37', goldLight: '#f6e3a1', goldDark: '#9c7a24', perle: '#efe6d2', onyxstein: '#2b2925' };
Object.keys(J).forEach(k => { if (k === 'gold') return; window.LUX_PAL[k] = J[k][1]; window.LUX_PAL[k + 'Light'] = J[k][2]; window.LUX_PAL[k + 'Dark'] = J[k][0]; });
['fillStyle', 'strokeStyle', 'shadowColor'].forEach(n => { const d = Object.getOwnPropertyDescriptor(P, n); if (d && d.set) Object.defineProperty(P, n, { get: d.get, set(v) { d.set.call(this, lux(v)); }, configurable: true }); });
{ const G = CanvasGradient.prototype, ac = G.addColorStop; G.addColorStop = function (o, c) { return ac.call(this, o, lux(c)); }; }
const st = c => c.__p || (c.__p = { k: '' });
const bad = (c, n) => function () { st(this).k = 'x'; return o[n].apply(this, arguments); };
P.beginPath = function () { const p = st(this); p.k = 'new'; if (p.pts) p.pts.length = 0; else p.pts = []; p.r = 0; return o.beginPath.call(this); };
P.moveTo = function (x, y) { const p = st(this); p.k = p.k === 'new' ? 'rr' : 'x'; return o.moveTo.call(this, x, y); };
P.lineTo = function (x, y) { const p = st(this); if (p.k !== 'rr') p.k = 'x'; return o.lineTo.call(this, x, y); };
P.arcTo = function (x1, y1, x2, y2, r) { const p = st(this); if (p.k === 'rr' && p.pts.length < 8) { p.pts.push(x1, y1); p.r = r; } else p.k = 'x'; return o.arcTo.call(this, x1, y1, x2, y2, r); };
P.closePath = function () { return o.closePath.call(this); };
P.arc = function (x, y, r, a, b) { const p = st(this); if (p.k === 'new' && Math.abs(b - a) >= 6.28) { p.k = 'c'; p.v = [x, y, r]; } else p.k = 'x'; return o.arc.apply(this, arguments); };
P.rect = function (x, y, w, h) { const p = st(this); if (p.k === 'new') { p.k = 'r'; p.v = [x, y, w, h, 0]; } else p.k = 'x'; return o.rect.apply(this, arguments); };
P.roundRect = function (x, y, w, h, r) { const p = st(this); if (p.k === 'new') { p.k = 'r'; p.v = [x, y, w, h, typeof r === 'number' ? r : (r && r[0]) || 0]; } else p.k = 'x'; return o.roundRect.apply(this, arguments); };
['quadraticCurveTo', 'bezierCurveTo', 'ellipse'].forEach(n => { P[n] = bad(null, n); });

const col = c => { const s = c.fillStyle; if (typeof s !== 'string') return null;
  let m = /^#([0-9a-f]{6})$/i.exec(s); if (m) { const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^rgba?\(([^)]+)\)$/.exec(s); if (!m) return null; const v = m[1].split(',').map(Number); if (v.length > 3 && v[3] < .85) return null; return [v[0], v[1], v[2]]; };
const sh = (c, f) => 'rgb(' + c.map(v => Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)).join(',') + ')';
const lum = c => (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255;
const rr = (x, y, w, h, r) => { const p = new Path2D(); r = Math.max(0, Math.min(r, w / 2, h / 2)); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; };

function box0(c, x, y, w, h, r, k) {
  const d = Math.max(2, Math.min(6, Math.min(w, h) * .1)), fh = h - d;
  c.save(); c.shadowBlur = 0;
  c.fillStyle = 'rgba(0,0,0,.32)'; o.fill.call(c, rr(x + 1, y + d + 2, w, fh, r));
  c.fillStyle = sh(k, .45); o.fill.call(c, rr(x, y + d, w, fh, r));
  const g = c.createLinearGradient(0, y, 0, y + fh); g.addColorStop(0, sh(k, 1.26)); g.addColorStop(.5, sh(k, 1)); g.addColorStop(1, sh(k, .8));
  c.fillStyle = g; o.fill.call(c, rr(x, y, w, fh, r));
  if (fh > 16) { const s2 = c.createLinearGradient(0, y, 0, y + fh * .46); s2.addColorStop(0, 'rgba(255,255,255,.26)'); s2.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = s2; o.fill.call(c, rr(x + 2, y + 1.5, w - 4, fh * .46, Math.max(0, r - 1))); }
  const e = c.createLinearGradient(0, y, 0, y + fh * .6); e.addColorStop(0, 'rgba(255,255,255,.42)'); e.addColorStop(1, 'rgba(255,255,255,0)');
  c.strokeStyle = e; c.lineWidth = 1; c.stroke(rr(x + .5, y + .5, w - 1, fh - 1, r)); c.restore();
}
function ball0(c, x, y, r, k) {
  const d = Math.max(1.5, r * .1); c.save(); c.shadowBlur = 0;
  { c.fillStyle = 'rgba(0,0,0,.28)'; const p = new Path2D(); p.ellipse(x + r * .08, y + r * .98, r * .82, r * .24, 0, 0, 7); o.fill.call(c, p); }
  { c.fillStyle = sh(k, .45); const p = new Path2D(); p.arc(x, y + d, r, 0, 7); o.fill.call(c, p); }
  const g = c.createRadialGradient(x - r * .3, y - r * .38, r * .08, x, y, r * 1.05); g.addColorStop(0, sh(k, 1.45)); g.addColorStop(.55, sh(k, 1)); g.addColorStop(1, sh(k, .72));
  c.fillStyle = g; const q = new Path2D(); q.arc(x, y, r, 0, 7); o.fill.call(c, q);
  if (r > 9) { const sp = c.createRadialGradient(x - r * .36, y - r * .42, 0, x - r * .36, y - r * .42, r * .34); sp.addColorStop(0, 'rgba(255,255,255,.75)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sp; const t = new Path2D(); t.arc(x - r * .36, y - r * .42, r * .34, 0, 7); o.fill.call(c, t); }
  c.restore();
}
function well0(c, x, y, w, h, r, k, circ) {
  c.save(); c.shadowBlur = 0; const g = circ ? c.createLinearGradient(0, y - w, 0, y + w) : c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, sh(k, .55)); g.addColorStop(1, sh(k, 1.12));
  c.fillStyle = g; let p; if (circ) { p = new Path2D(); p.arc(x, y, w, 0, 7); } else p = rr(x, y, w, h, r); o.fill.call(c, p);
  const e = c.createLinearGradient(0, circ ? y : y + h * .6, 0, circ ? y + w : y + h); e.addColorStop(0, 'rgba(255,255,255,0)'); e.addColorStop(1, 'rgba(255,255,255,.1)');
  c.strokeStyle = e; c.lineWidth = 1; if (circ) { const q = new Path2D(); q.arc(x, y, w - .5, 0, 7); c.stroke(q); } else c.stroke(rr(x + .5, y + .5, w - 1, h - 1, r)); c.restore();
}

/* Sprite-Cache: nach dem zweiten Auftreten wird eine Kachel einmal gerendert und danach nur noch per drawImage gezeichnet (iPad-Performance). */
const SP = new Map(), SEEN = new Set();
function sprite(c, kind, x, y, w, h, r, k, circ) {
  const a = window.__luxScale; if (!a || c.canvas.__off) return false;
  w = Math.round(w * 2) / 2; h = Math.round(h * 2) / 2; r = Math.round(r * 2) / 2;
  const key = kind + w + '|' + h + '|' + r + '|' + k[0] + ',' + k[1] + ',' + k[2] + '|' + a;
  let e = SP.get(key);
  if (!e) {
    if (!SEEN.has(key)) { if (SEEN.size > 3000) SEEN.clear(); SEEN.add(key); return false; }
    const pad = Math.max(5, Math.ceil(w * .14)), cw = Math.ceil((w + 2 * pad) * a), ch = Math.ceil((h + 2 * pad) * a), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; cv.__off = 1;
    const g = cv.getContext('2d'); g.scale(a, a); g.translate(pad, pad); RAW++;
    try { if (kind === 'b') box0(g, 0, 0, w, h, r, k); else if (kind === 'o') ball0(g, w / 2, w / 2, w / 2, k); else well0(g, circ ? w / 2 : 0, circ ? w / 2 : 0, circ ? w / 2 : w, h, r, k, circ); } finally { RAW--; }
    if (SP.size > 500) SP.clear(); e = { cv, pad, cw: cw / a, ch: ch / a }; SP.set(key, e);
  }
  const ox = kind === 'o' || circ ? x - w / 2 : x, oy = kind === 'o' || circ ? y - w / 2 : y;
  c.drawImage(e.cv, ox - e.pad, oy - e.pad, e.cw, e.ch); return true;
}
const box = (c, x, y, w, h, r, k) => { if (!sprite(c, 'b', x, y, w, h, r, k)) { RAW++; try { box0(c, x, y, w, h, r, k); } finally { RAW--; } } };
const ball = (c, x, y, r, k) => { if (!sprite(c, 'o', x, y, r * 2, r * 2, r, k)) { RAW++; try { ball0(c, x, y, r, k); } finally { RAW--; } } };
const well = (c, x, y, w, h, r, k, circ) => { if (!sprite(c, 'w', x, y, circ ? w * 2 : w, circ ? w * 2 : h, r, k, circ)) { RAW++; try { well0(c, x, y, w, h, r, k, circ); } finally { RAW--; } } };
const ok = c => c.shadowBlur === 0 && c.globalAlpha > .3 && c.globalCompositeOperation === 'source-over';
P.fill = function () {
  const p = this.__p;
  if (arguments.length || !p || !ok(this)) return o.fill.apply(this, arguments);
  let k;
  if (p.k === 'rr' && p.pts.length === 8) { const q = p.pts, x = Math.min(q[0], q[2], q[4], q[6]), y = Math.min(q[1], q[3], q[5], q[7]), w = Math.max(q[0], q[2], q[4], q[6]) - x, h = Math.max(q[1], q[3], q[5], q[7]) - y;
    if (Math.min(w, h) >= 10 && Math.min(w, h) <= 110 && w * h < 30000 && (k = col(this))) return lum(k) >= .12 ? box(this, x, y, w, h, p.r, k) : well(this, x, y, w, h, p.r, k); }
  else if (p.k === 'r') { const [x, y, w, h, r] = p.v; if (Math.min(w, h) >= 10 && Math.min(w, h) <= 110 && w * h < 30000 && (k = col(this))) return lum(k) >= .12 ? box(this, x, y, w, h, r || 3, k) : well(this, x, y, w, h, r || 3, k); }
  else if (p.k === 'c') { const [x, y, r] = p.v; if (r >= 7 && r <= 90 && (k = col(this))) return lum(k) >= .12 ? ball(this, x, y, r, k) : well(this, x, y, r, 0, 0, k, true); }
  return o.fill.apply(this, arguments);
};
let BG = null;
function bgTex(W, H) {
  if (BG && BG.W === W && BG.H === H) return BG.cv; const f = 4, cv = document.createElement('canvas'); cv.__off = 1; cv.width = Math.ceil(W / f); cv.height = Math.ceil(H / f); const g = cv.getContext('2d'); g.scale(1 / f, 1 / f);
  RAW++; try { const R = Math.max(W, H) * .75, a = g.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, R); a.addColorStop(0, 'rgba(212,175,55,.08)'); a.addColorStop(1, 'rgba(212,175,55,0)');
    const v = g.createRadialGradient(W / 2, H * .4, R * .35, W / 2, H * .4, R); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = a; o.fillRect.call(g, 0, 0, W, H); g.fillStyle = v; o.fillRect.call(g, 0, 0, W, H); } finally { RAW--; }
  BG = { W, H, cv }; return cv;
}
P.fillRect = function (x, y, w, h) {
  o.fillRect.call(this, x, y, w, h);
  if (w * h > 100000 && (this.fillStyle === '#0b0a09' || this.fillStyle === '#0e0e11') && !this.canvas.__off) { const sc = window.__luxScale || this.getTransform().a;
    if (sc) { const W = this.canvas.width / sc, H = this.canvas.height / sc; if (w >= W * .98 && h >= H * .98) this.drawImage(bgTex(W, H), 0, 0, W, H); } }
};
})();
