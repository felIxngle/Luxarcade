/* core.js – automatisch erzeugt von tools/build-core.mjs. Nicht hier bearbeiten, sondern in: config.js, depth.js, fx.js, progress.js, consent.js */
/* ---- config.js ---- */
try {
// Supabase-Projekt "lux.arcade". Der publishable Key ist öffentlich gedacht – die Sicherheit kommt von den RLS-Regeln.
window.ARCADE_CONFIG = {
  url: 'https://yxapbknkquofblvfzpoq.supabase.co',
  key: 'sb_publishable_szdhoJsdEB40nCJc8UWRqA_RVzp7PNq'
};
// Google AdSense: Publisher-ID (ca-pub-…) und Anzeigenblock-ID aus dem AdSense-Konto eintragen.
// Leer = keine Google-Werbung, nur Hauswerbung. Google wird ohnehin erst nach Einwilligung geladen (consent.js).
// Ohne slot laufen keine Google-Anzeigen (nur Hauswerbung). h5: true = H5-Games-Anzeigen (adBreak), braucht Freischaltung durch Google.
// seiten: true = Anzeigen auf Ratgebern und im Textteil der Spielseiten (anzeigen.js). Erst nach der Zulassung durch Google einschalten.
window.LUX_ADSENSE = { client: 'ca-pub-1393475239485811', slot: '2447980497', h5: false, seiten: false };
/* Öffentliche Adressnamen, die von der internen Spiel-ID abweichen (Umbenennung Dez 2026).
   Die IDs selbst bleiben unverändert: an ihnen hängen Bestenlisten, Datenbank und gespeicherter Fortschritt. */
window.LUX_SLUG = { tetris: 'steinschlag', uno: 'letzte-karte', memory: 'paare' };
window.LUX_ID = q => Object.keys(window.LUX_SLUG).find(k => window.LUX_SLUG[k] === q) || q;
/* document.write ist hier bewusst synchron: depth.js/fx.js/progress.js müssen VOR arcade.js laufen,
   weil progress.js einen Setter auf window.Arcade installiert, der Arcade.finish umschließt.
   Auf keinen Fall auf dynamisch eingefügte Skripte (async) umstellen – dann liefe arcade.js zuerst,
   und window.Arcade würde beim Installieren des Setters verloren gehen. */
/* Seiten mit data-head="static" binden diese Dateien selbst ein (schneller: der Browser sieht sie sofort). */
if (!(document.currentScript && document.currentScript.dataset.head === 'static')) document.write('<link rel="icon" href="logo.svg" type="image/svg+xml"><link rel="stylesheet" href="lux.css"><script src="depth.js"><\/script><script src="fx.js"><\/script><script src="progress.js"><\/script><script src="consent.js"><\/script>');
(function () {
  const fix = () => { const t = document.title.replace(/\s*[–-]\s*(Arcade|ohne Werbung)\s*$/i, ''), n = /lux\.arcade/.test(t) ? t : t + ' – lux.arcade'; if (document.title !== n) document.title = n; };
  document.addEventListener('DOMContentLoaded', () => { fix(); if (document.getElementById('c') || document.querySelector('body > canvas')) document.documentElement.classList.add('lux-game'); });
  new MutationObserver(fix).observe(document.querySelector('title') || document.head, { childList: true, subtree: true, characterData: true });
})();
/* App-Installation und Offline-Nutzung */
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__luxInstall = e; dispatchEvent(new Event('lux-installable')); });
/* Relative Links absolut machen. Die Seiten unter /spiele/ und die 404-Seite nutzen <base href="/">.
   Fremd-Skripte (z. B. Google-Vignetten nach „Werbung erlauben“) und manche Safari-Versionen lösen
   relative Links aber gegen die Seitenadresse auf → /spiele/spiele/x.html → 404. Mit absoluten Pfaden
   ist das egal. Läuft vor jedem Tippen/Klicken (Capture-Phase) und für alles, was gerendert wird. */
(function () {
  const REL = /^(?![a-z][a-z0-9+.-]*:|\/|#|\?)/i;
  const fixA = a => { try { const h = a.getAttribute('href'); if (h && REL.test(h)) { const u = new URL(a.href); if (u.origin === location.origin) a.setAttribute('href', u.pathname + u.search + u.hash); } } catch (e) {} };
  const fixAll = root => { try { (root.querySelectorAll ? root : document).querySelectorAll('a[href]').forEach(fixA); } catch (e) {} };
  ['pointerdown', 'touchstart', 'mousedown', 'click'].forEach(t => addEventListener(t, e => { const a = e.target && e.target.closest && e.target.closest('a[href]'); if (a) fixA(a); }, { capture: true, passive: true }));
  document.addEventListener('DOMContentLoaded', () => {
    fixAll(document);
    try { new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.matches('a[href]')) fixA(n); fixAll(n); } }))).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  });
})();

} catch (e) { console.error('config.js', e); }
/* ---- depth.js ---- */
try {
/* lux.arcade – 3D-Optik für alle Canvas-Spiele: Schatten, Sockel, Verlauf, Glanz und Lichtkante für Kacheln, Buttons und Kugeln. */
(() => {
'use strict';
const P = CanvasRenderingContext2D.prototype;
if (P.__depth) return; P.__depth = 1;
const o = {}; ['fill', 'fillRect', 'beginPath', 'moveTo', 'lineTo', 'arcTo', 'arc', 'rect', 'roundRect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse'].forEach(n => { o[n] = P[n]; });
/* Einheitliche Farbwelt: jede Spielfarbe wird auf die Juwelen-Palette gezogen. Farbton -> Juwel, Helligkeit -> Rampe dunkel / Grundton / hell. Grautöne werden warm. */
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

} catch (e) { console.error('depth.js', e); }
/* ---- fx.js ---- */
try {
/* lux.arcade – Effekte & 3D-Helfer (Canvas 2D): Tweens, Partikel, Pop-Texte, Shake, Ripple, Zählwerke, Karte 3D, Würfel 3D.
   Wird von kit.js über LuxFX.init(K) eingebunden und als K.fx bereitgestellt.
   Neue Helfer (alles aus Pools, bei „weniger Bewegung“ aus oder gedämpft):
   fx.confetti(x, y, {n:40, up:420, spread:1.7, colors:[hex]})  – Papierstreifen in Gold und Juwelentönen, taumeln und fallen
   fx.rain({n:60, colors})                                      – Konfetti von oben über die ganze Breite
   fx.shock(x, y, {r:120, ms:520, color, w:10})                 – Schockwelle (Ring)
   fx.trail({n:18, color, w:10, ms:320}) → {push(x, y), draw(ctx), clear()} – Leuchtspur: einmal anlegen, je Bild push + draw
   fx.combo(text, x, y, {size:44, ms:1000, color})              – Kombo-Text mit federndem Auftritt
   fx.rays(ctx, x, y, r, {a:.35, speed:.12})                    – drehende Lichtstrahlen, jedes Bild selbst hinter das Motiv zeichnen
   fx.punch(k = .05, ms = 260, x, y)                            – Kamera-Stoß (kurzer Zoom um x/y, sonst Bildmitte), zeichnet kit.js
   fx.slowmo(f = .35, ms = 420) / fx.timeScale                  – Zeitlupe: eigenes dt mit fx.timeScale malnehmen (Mini-Spiele bekommen dt schon verlangsamt)
   fx.haptic(ms = 8)                                            – kurzer Vibrationsstoß, falls erlaubt */
(() => {
'use strict';
const PI = Math.PI, TAU = PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const raw = f => (window.__luxRaw ? window.__luxRaw(f) : f());
const EASE = {
  linear: t => t, out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t, inout: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  quart: t => 1 - Math.pow(1 - t, 4), back: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  bounce: t => { if (t < 1 / 2.75) return 7.5625 * t * t; if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + .75; if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + .9375; return 7.5625 * (t -= 2.625 / 2.75) * t + .984375; },
  elastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (TAU / 3)) + 1
};

function init(K) {
  const fx = { EASE, reduced: !!mq.matches };
  if (mq.addEventListener) mq.addEventListener('change', e => { fx.reduced = e.matches; if (e.matches) fx.clear(); });
  let now = performance.now(), dt = .016;
  const S = () => K.scale || 1;

  /* ---------- Sprites (einmal erzeugt, danach nur drawImage) ---------- */
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.__off = 1; const g = c.getContext('2d'); raw(() => f(g, w, h)); return c; };
  const glow = rgb => mk(48, 48, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.35, `rgba(${rgb},.55)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const star = rgb => mk(48, 48, (g, w) => { const c = w / 2; g.fillStyle = `rgba(${rgb},1)`; g.beginPath(); g.moveTo(c, 2); g.quadraticCurveTo(c, c, w - 2, c); g.quadraticCurveTo(c, c, c, w - 2); g.quadraticCurveTo(c, c, 2, c); g.quadraticCurveTo(c, c, c, 2); g.fill(); const r = g.createRadialGradient(c, c, 0, c, c, 9); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const SPR = [glow('212,175,55'), glow('246,227,161'), star('246,227,161'), star('212,175,55'), glow('244,236,216')];
  const SHINE = mk(64, 16, (g, w, h) => { const r = g.createLinearGradient(0, 0, w, 0); r.addColorStop(0, 'rgba(255,244,200,0)'); r.addColorStop(.5, 'rgba(255,244,200,.55)'); r.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const SHADOW = mk(64, 32, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, h / 2); g.scale(1, .5); g.translate(0, -h / 2); g.fillStyle = r; g.fillRect(0, -h / 2, w, h * 2); g.restore(); });

  /* ---------- Tween ---------- */
  const tw = [];
  fx.tween = K.tween = (obj, props, ms = 400, ease = 'out', done) => {
    const e = typeof ease === 'function' ? ease : EASE[ease] || EASE.out, keys = Object.keys(props), from = keys.map(k => obj[k]);
    const t = { o: obj, k: keys, f: from, to: keys.map(k => props[k]), t0: performance.now(), d: Math.max(1, ms), e, done, dead: false, cancel() { this.dead = true; } };
    if (fx.reduced || keys.some((k, i) => !Number.isFinite(+from[i]) || !Number.isFinite(+t.to[i]))) { keys.forEach((k, i) => { obj[k] = t.to[i]; }); if (done) done(); t.dead = true; return t; }
    tw.push(t); return t;
  };
  const stepTween = n => { for (let i = tw.length - 1; i >= 0; i--) { const t = tw[i]; if (t.dead) { tw.splice(i, 1); continue; } const p = clamp((n - t.t0) / t.d, 0, 1), v = t.e(p); for (let j = 0; j < t.k.length; j++) t.o[t.k[j]] = t.f[j] + (t.to[j] - t.f[j]) * v; if (p >= 1) { tw.splice(i, 1); if (t.done) t.done(); } } };

  /* ---------- Partikel (Pool, keine Allokation pro Frame) ---------- */
  const NP = 220, px = new Float32Array(NP), py = new Float32Array(NP), pvx = new Float32Array(NP), pvy = new Float32Array(NP), pl = new Float32Array(NP), pm = new Float32Array(NP), ps = new Float32Array(NP), pg = new Float32Array(NP), pk = new Uint8Array(NP), pr = new Float32Array(NP);
  let pn = 0;
  fx.burst = (x, y, o = {}) => {
    if (fx.reduced) return; const n = o.n || 18, spd = o.speed || 160, life = o.life || 800, size = o.size || 1, grav = o.gravity === undefined ? 220 : o.gravity, kinds = Array.isArray(o.kinds) && o.kinds.length ? o.kinds : [0, 1, 2, 3];
    for (let i = 0; i < n; i++) { const j = pn < NP ? pn++ : (Math.random() * NP) | 0, a = o.dir !== undefined ? o.dir + (Math.random() - .5) * (o.spread === undefined ? 1.2 : o.spread) : Math.random() * TAU, v = spd * (.35 + Math.random() * .65);
      px[j] = x + (Math.random() - .5) * (o.w || 0); py[j] = y + (Math.random() - .5) * (o.h || 0); pvx[j] = Math.cos(a) * v; pvy[j] = Math.sin(a) * v - (o.up || 0); pl[j] = pm[j] = life * (.6 + Math.random() * .6); ps[j] = size * (6 + Math.random() * 9); pg[j] = grav; pk[j] = kinds[(Math.random() * kinds.length) | 0]; pr[j] = Math.random() * TAU; }
  };
  fx.sparkle = (x, y, w, h, n = 8) => fx.burst(x, y, { n, w, h, speed: 26, gravity: -10, life: 900, size: .9, kinds: [2, 3, 1] });
  fx.celebrate = (record, cx = K.W / 2, cy = K.H * .32) => { if (fx.reduced) return; const m = record ? 1 : .4;
    fx.burst(cx, cy, { n: Math.round(40 * m), speed: 300, life: 1200, size: .9, dir: -PI / 2, spread: 2.6, up: 40, gravity: 300 });
    if (record) { fx.shock(cx, cy, { r: 210, ms: 700, w: 14 }); fx.confetti(cx, cy + 10, { n: 46, up: 430, spread: 2.4 }); setTimeout(() => fx.rain({ n: 44 }), 260); setTimeout(() => fx.burst(cx - 150, cy + 30, { n: 16, speed: 240, life: 1000, size: .8, dir: -PI / 2, spread: 2, gravity: 300 }), 160); setTimeout(() => fx.burst(cx + 150, cy + 30, { n: 16, speed: 240, life: 1000, size: .8, dir: -PI / 2, spread: 2, gravity: 300 }), 300); fx.flash(.18, 420); }
    else fx.sparkle(cx, cy + 4, 300, 8, 10); };
  const stepParticles = (d) => { for (let i = pn - 1; i >= 0; i--) { pl[i] -= d * 1000; if (pl[i] <= 0) { pn--; if (i !== pn) { px[i] = px[pn]; py[i] = py[pn]; pvx[i] = pvx[pn]; pvy[i] = pvy[pn]; pl[i] = pl[pn]; pm[i] = pm[pn]; ps[i] = ps[pn]; pg[i] = pg[pn]; pk[i] = pk[pn]; pr[i] = pr[pn]; } continue; } pvy[i] += pg[i] * d; pvx[i] *= (1 - d * .9); px[i] += pvx[i] * d; py[i] += pvy[i] * d; pr[i] += d * 2; } };
  const drawParticles = c => { if (!pn) return; c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < pn; i++) { const t = pl[i] / pm[i], s = ps[i] * (t < .3 ? t / .3 : 1) * (pk[i] >= 2 ? 1.6 : 1), a = t < .5 ? t * 2 : 1; c.globalAlpha = a * .8; if (pk[i] >= 2) { c.save(); c.translate(px[i], py[i]); c.rotate(pr[i] * .3); c.drawImage(SPR[pk[i]], -s, -s, s * 2, s * 2); c.restore(); } else c.drawImage(SPR[pk[i]], px[i] - s, py[i] - s, s * 2, s * 2); }
    c.restore(); };

  /* ---------- Pop-Texte ---------- */
  const NPOP = 24, pops = []; for (let i = 0; i < NPOP; i++) pops.push({ on: false, t: '', x: 0, y: 0, t0: 0, d: 0, c: '', s: 0, rise: 0 });
  fx.pop = (text, x, y, o = {}) => { const p = pops.find(q => !q.on) || pops[0]; p.on = true; p.t = String(text); p.x = x; p.y = y; p.t0 = now; p.d = o.ms || 900; p.c = o.color || '#f6e3a1'; p.s = o.size || 26; p.rise = o.rise === undefined ? 46 : o.rise; if (fx.reduced) p.d = Math.min(p.d, 500), p.rise = 0; };
  const drawPops = c => { for (let i = 0; i < NPOP; i++) { const p = pops[i]; if (!p.on) continue; const t = (now - p.t0) / p.d; if (t >= 1) { p.on = false; continue; }
    const sc = t < .18 ? .6 + .6 * EASE.back(t / .18) : 1.2 - .2 * clamp((t - .18) / .3, 0, 1), a = t > .6 ? 1 - (t - .6) / .4 : 1;
    c.save(); c.globalAlpha = a; c.translate(p.x, p.y - EASE.out(t) * p.rise); c.scale(sc, sc); c.font = `800 ${p.s}px ${K.FONT}`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = 'rgba(8,7,5,.65)'; c.strokeText(p.t, 0, 0); c.fillStyle = p.c; c.fillText(p.t, 0, 0); c.restore(); } };

  /* ---------- Shake, Flash, Ripple ---------- */
  let shM = 0, shT0 = 0, shD = 1, flA = 0, flT0 = 0, flD = 1;
  fx.shake = (mag = 6, ms = 260) => { if (fx.reduced) return; shM = mag; shT0 = now; shD = ms; };
  fx.flash = (a = .15, ms = 300) => { if (fx.reduced) return; flA = a; flT0 = now; flD = ms; };
  const NR = 8, rp = []; for (let i = 0; i < NR; i++) rp.push({ on: false, x: 0, y: 0, t0: 0, r: 0 });
  fx.ripple = (x, y, r = 30) => { if (fx.reduced) return; const q = rp.find(v => !v.on) || rp[0]; q.on = true; q.x = x; q.y = y; q.t0 = now; q.r = r; };
  const drawRipples = c => { for (let i = 0; i < NR; i++) { const q = rp[i]; if (!q.on) continue; const t = (now - q.t0) / 420; if (t >= 1) { q.on = false; continue; } c.globalAlpha = .45 * (1 - t); c.strokeStyle = '#f6e3a1'; c.lineWidth = 1.5; c.beginPath(); c.arc(q.x, q.y, 6 + EASE.out(t) * q.r, 0, TAU); c.stroke(); } c.globalAlpha = 1; };

  /* ---------- Konfetti: Papierstreifen im Pool, gedreht über setTransform (kein save/restore je Stück) ---------- */
  const NC = 170, fA = () => new Float32Array(NC), qx = fA(), qy = fA(), qvx = fA(), qvy = fA(), ql = fA(), qa = fA(), qs = fA(), qt = fA(), qu = fA(), qw = fA(), qh = fA(), qc = new Uint8Array(NC);
  const CC = ['#f6e3a1', '#d4af37', '#e8c766', '#b8283f', '#1e8c5a', '#2a5db0', '#7d4fb8', '#f4ecd8', '#d99a2b'], CD = ['#b8995a', '#8a6a22', '#9c7a24', '#6d1424', '#0f5a39', '#163a75', '#4f2c7d', '#b5aa8e', '#8a5c10']; let qn = 0;
  const cidx = c => { let i = CC.indexOf(c); if (i < 0 && typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) && CC.length < 60) { const k = hexRGB(c); i = CC.push(c) - 1; CD.push('rgb(' + (k[0] * .6 | 0) + ',' + (k[1] * .6 | 0) + ',' + (k[2] * .6 | 0) + ')'); } return Math.max(0, i); };
  const conf = (x, y, vx, vy, col) => { const j = qn < NC ? qn++ : (Math.random() * NC) | 0; qx[j] = x; qy[j] = y; qvx[j] = vx; qvy[j] = vy; ql[j] = 2600 + Math.random() * 1200; qa[j] = Math.random() * TAU; qs[j] = (Math.random() - .5) * 5; qt[j] = Math.random() * TAU; qu[j] = 5 + Math.random() * 8; qw[j] = 4 + Math.random() * 4; qh[j] = 9 + Math.random() * 10; qc[j] = col; };
  const pickC = o => Array.isArray(o.colors) && o.colors.length ? cidx(o.colors[(Math.random() * o.colors.length) | 0]) : (Math.random() < .45 ? (Math.random() * 3) | 0 : (Math.random() * 9) | 0);
  fx.confetti = (x, y, o = {}) => { if (fx.reduced) return; const n = Math.min(NC, o.n || 40), up = o.up || 420, sp = o.spread === undefined ? 1.7 : o.spread; for (let i = 0; i < n; i++) { const a = -PI / 2 + (Math.random() - .5) * sp, v = up * (.45 + Math.random() * .75); conf(x, y, Math.cos(a) * v, Math.sin(a) * v, pickC(o)); } };
  fx.rain = (o = {}) => { if (fx.reduced) return; const n = Math.min(NC, o.n || 60); for (let i = 0; i < n; i++) conf(Math.random() * K.W, -20 - Math.random() * K.H * .5, (Math.random() - .5) * 60, 60 + Math.random() * 90, pickC(o)); };
  const stepConf = d => { for (let i = qn - 1; i >= 0; i--) { ql[i] -= d * 1000; if (ql[i] <= 0 || qy[i] > K.H + 30) { qn--; if (i !== qn) { qx[i] = qx[qn]; qy[i] = qy[qn]; qvx[i] = qvx[qn]; qvy[i] = qvy[qn]; ql[i] = ql[qn]; qa[i] = qa[qn]; qs[i] = qs[qn]; qt[i] = qt[qn]; qu[i] = qu[qn]; qw[i] = qw[qn]; qh[i] = qh[qn]; qc[i] = qc[qn]; } continue; }
    qvy[i] += 430 * d; if (qvy[i] > 150) qvy[i] += (150 - qvy[i]) * Math.min(1, d * 5); qvx[i] *= 1 - d * 1.5; qt[i] += qu[i] * d; qa[i] += qs[i] * d; qx[i] += (qvx[i] + Math.sin(qt[i] * .6) * 34) * d; qy[i] += qvy[i] * d; } };
  let oc = null; const drawConf0 = () => { const c = oc, s = S(); for (let i = 0; i < qn; i++) { const co = Math.cos(qa[i]) * s, si = Math.sin(qa[i]) * s, f = Math.cos(qt[i]), k = Math.abs(f) < .14 ? .14 : f; c.globalAlpha = ql[i] < 500 ? ql[i] / 500 : 1; c.fillStyle = f > 0 ? CC[qc[i]] : CD[qc[i]]; c.setTransform(co, si, -si * k, co * k, qx[i] * s, qy[i] * s); c.fillRect(-qw[i] / 2, -qh[i] / 2, qw[i], qh[i]); } c.globalAlpha = 1; c.setTransform(s, 0, 0, s, 0, 0); };
  const drawConf = c => { if (!qn) return; oc = c; raw(drawConf0); };

  /* ---------- Schockwelle, Kombo-Text, Lichtstrahlen, Leuchtspur ---------- */
  const NS = 8, sw = []; for (let i = 0; i < NS; i++) sw.push({ on: false, x: 0, y: 0, t0: 0, d: 1, r: 0, w: 0, c: '' });
  fx.shock = (x, y, o = {}) => { if (fx.reduced) return; const q = sw.find(v => !v.on) || sw[0]; q.on = true; q.x = x; q.y = y; q.t0 = now; q.d = o.ms || 520; q.r = o.r || 120; q.w = o.w || 10; q.c = o.color || '#f6e3a1'; };
  const drawShock = c => { for (let i = 0; i < NS; i++) { const q = sw[i]; if (!q.on) continue; const t = (now - q.t0) / q.d; if (t >= 1) { q.on = false; continue; } const r = 4 + EASE.quart(t) * q.r, b = 1 - t; c.strokeStyle = q.c; c.globalAlpha = .22 * b; c.lineWidth = q.w * 2.2 * b + 1; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); c.globalAlpha = .75 * b; c.lineWidth = q.w * .5 * b + .6; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); } c.globalAlpha = 1; };
  const NK = 6, kb = []; for (let i = 0; i < NK; i++) kb.push({ on: false, t: '', x: 0, y: 0, t0: 0, d: 1, s: 0, c: '' });
  fx.combo = (text, x, y, o = {}) => { const q = kb.find(v => !v.on) || kb[0]; q.on = true; q.t = String(text); q.x = x; q.y = y; q.t0 = now; q.d = fx.reduced ? 600 : o.ms || 1000; q.s = o.size || 44; q.c = o.color || ''; };
  const drawCombo = c => { for (let i = 0; i < NK; i++) { const q = kb[i]; if (!q.on) continue; const t = (now - q.t0) / q.d; if (t >= 1) { q.on = false; continue; } const e = fx.reduced ? 1 : Math.max(.01, EASE.elastic(clamp(t / .55, 0, 1)));
    c.save(); c.globalAlpha = t > .75 ? (1 - t) * 4 : 1; c.translate(q.x, q.y); c.scale(e, e); c.font = '700 ' + q.s + 'px ' + K.SERIF; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = q.s * .16; c.strokeStyle = 'rgba(8,7,5,.7)'; c.strokeText(q.t, 0, q.s * .05); c.fillStyle = '#5e4513'; c.fillText(q.t, 0, q.s * .07); c.fillStyle = q.c || K.gold(-q.s * .75, 0); c.fillText(q.t, 0, 0); c.restore(); } };
  let RAYS = null;
  fx.rays = (c, x, y, r, o = {}) => { if (!RAYS) RAYS = mk(320, 320, (g, w) => { g.translate(w / 2, w / 2); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i % 2 ? .07 : .12), q = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); q.addColorStop(0, 'rgba(255,236,176,.85)'); q.addColorStop(.35, 'rgba(236,196,96,.4)'); q.addColorStop(1, 'rgba(212,175,55,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - b) * w / 2, Math.sin(a - b) * w / 2); g.lineTo(Math.cos(a + b) * w / 2, Math.sin(a + b) * w / 2); g.fill(); } });
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= o.a === undefined ? .35 : o.a; c.translate(x, y); if (!fx.reduced) c.rotate(now / 1000 * (o.speed === undefined ? .12 : o.speed)); c.drawImage(RAYS, -r, -r, r * 2, r * 2); c.restore(); };
  fx.trail = (o = {}) => { const n = clamp(o.n || 18, 4, 64), X = new Float32Array(n), Y = new Float32Array(n), A = new Float64Array(n), life = o.ms || 320, w = o.w || 10, col = o.color || '#f6e3a1'; let at = 0, m = 0;
    return { push(x, y) { if (fx.reduced) return; X[at] = x; Y[at] = y; A[at] = now; at = (at + 1) % n; if (m < n) m++; }, clear() { m = 0; },
      draw(c = K.ctx) { if (m < 2 || fx.reduced) return; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = col; for (let k = 1; k < m; k++) { const a = (at - k + n) % n, b = (at - k - 1 + n * 2) % n, u = (now - A[b]) / life; if (u >= 1) break; const f = (1 - k / m) * (1 - u); c.globalAlpha = .55 * f; c.lineWidth = Math.max(.5, w * f); c.beginPath(); c.moveTo(X[a], Y[a]); c.lineTo(X[b], Y[b]); c.stroke(); } c.restore(); } }; };

  /* ---------- Kamera-Stoß, Zeitlupe, Vibration ---------- */
  let puA = 0, puT = 0, puD = 1, slF = 1, slT = 0, slD = 0;
  fx.punch = (k = .05, ms = 260, x = K.W / 2, y = K.H / 2) => { if (fx.reduced) return; puA = clamp(k, -.2, .2); puT = now; puD = Math.max(1, ms); fx._px = x; fx._py = y; };
  fx.punchScale = () => { if (!puA) return 0; const t = (now - puT) / puD; if (t >= 1) { puA = 0; return 0; } return puA * (1 - t) * (1 - t) * (1 - t); };
  fx.slowmo = (f = .35, ms = 420) => { if (fx.reduced) return; slF = clamp(f, .05, 1); slT = now; slD = Math.min(3000, ms); };
  Object.defineProperty(fx, 'timeScale', { get: () => { if (!slD) return 1; const t = (now - slT) / slD; if (t >= 1) { slD = 0; return 1; } return t < .65 ? slF : slF + (1 - slF) * (t - .65) / .35; } });
  fx.haptic = (ms = 8) => { try { const a = navigator.userActivation; if (!K.muted && navigator.vibrate && a && a.hasBeenActive) navigator.vibrate(ms); } catch (e) {} };

  /* ---------- Zählwerk ---------- */
  const cnt = new Map();
  fx.count = (id, target, ms = 600) => { target = Number.isFinite(+target) ? +target : 0; let e = cnt.get(id); if (!e) { e = { cur: target, from: target, to: target, t0: now, ms }; if (cnt.size > 200) cnt.delete(cnt.keys().next().value); cnt.set(id, e); return target; }
    if (e.to !== target) { e.from = e.cur; e.to = target; e.t0 = now; e.ms = ms; } if (fx.reduced) e.cur = target; else { const t = clamp((now - e.t0) / e.ms, 0, 1); e.cur = e.from + (e.to - e.from) * EASE.out(t); } return Math.round(e.cur); };
  fx.countReset = id => cnt.delete(id);

  /* ---------- Glanz (sanfter Lichtreflex über eine Fläche) ---------- */
  fx.shine = (c, x, y, w, h, r, phase) => { if (fx.reduced || phase <= 0 || phase >= 1) return; c.save(); K.rr(x, y, w, h, r); c.clip(); const bw = h * 1.6; c.globalAlpha = Math.sin(phase * PI); c.drawImage(SHINE, x - bw + phase * (w + bw * 2), y, bw, h); c.restore(); };

  /* ---------- Frame-Hooks (von kit.js) ---------- */
  fx.begin = (c, t) => { dt = Math.min(.05, Math.max(.001, (t - now) / 1000)); now = t; stepTween(t); stepParticles(dt); if (qn) stepConf(dt); };
  fx.clear = () => { pn = 0; pops.forEach(p => { p.on = false; }); rp.forEach(p => { p.on = false; }); shM = 0; flA = 0; tw.length = 0; qn = 0; puA = 0; slD = 0; sw.forEach(p => { p.on = false; }); kb.forEach(p => { p.on = false; }); };
  fx.shakeOffset = () => { if (!shM) return null; const t = (now - shT0) / shD; if (t >= 1) { shM = 0; return null; } const a = shM * (1 - t) * (1 - t); fx._sx = Math.sin(t * 61) * a; fx._sy = Math.cos(t * 47) * a * .6; return true; };
  fx.overlay = c => { drawRipples(c); drawShock(c); drawParticles(c); drawConf(c); drawPops(c); drawCombo(c); if (flA) { const t = (now - flT0) / flD; if (t >= 1) flA = 0; else { c.globalAlpha = flA * (1 - t); c.fillStyle = '#f6e3a1'; c.fillRect(0, 0, K.W, K.H); c.globalAlpha = 1; } } };
  Object.defineProperty(fx, 'now', { get: () => now }); Object.defineProperty(fx, 'dt', { get: () => dt });

  /* =====================  3D-Helfer  ===================== */
  const rrp = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const TEX = new Map(), SCR = [{}, {}];
  const texture = (key, slot, w, h, fn, dirty) => {
    const s = S(); let e = key ? TEX.get(key) : SCR[slot];
    if (!e || !e.cv) { e = e || {}; e.cv = document.createElement('canvas'); e.cv.__off = 1; e.w = 0; if (key) { if (TEX.size > 240) TEX.clear(); TEX.set(key, e); } else SCR[slot] = e; }
    if (e.w !== w || e.h !== h || e.s !== s || dirty || !key) { const cv = e.cv; if (cv.width !== Math.ceil(w * s) || cv.height !== Math.ceil(h * s)) { cv.width = Math.ceil(w * s); cv.height = Math.ceil(h * s); } const g = cv.getContext('2d'); g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, w, h); g.save(); K.withCtx(g, () => fn(g, w, h)); g.restore(); e.w = w; e.h = h; e.s = s; }
    return e.cv; };
  /* Standard-Rückseite: Onyx mit Goldrahmen und Monogramm */
  fx.cardBack = (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1e1b15'); g.addColorStop(1, '#0b0a09'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(212,175,55,.75)'; c.lineWidth = 1.5; rrp(c, w * .07, w * .07, w * .86, h - w * .14, w * .06); c.stroke(); c.strokeStyle = 'rgba(212,175,55,.3)'; c.lineWidth = 1; rrp(c, w * .12, w * .12, w * .76, h - w * .24, w * .04); c.stroke();
    c.fillStyle = '#d4af37'; c.font = `400 ${w * .3}px ${K.SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('lux', w / 2, h / 2); c.textBaseline = 'alphabetic'; };
  const XS = new Float32Array(48);
  /* card3d(ctx, x, y, w, h, {flip:0..1 (0 Rückseite, 1 Vorderseite), tilt:-1..1 (Neigung um die Hochachse), lift:0..1, rot:rad, r, key, dirty, face(c,w,h), back(c,w,h), shadow:false, edge}) – x,y = links oben */
  fx.card3d = (c, x, y, w, h, o = {}) => {
    const flip = o.flip === undefined ? 1 : clamp(o.flip, 0, 1), tilt = clamp(o.tilt || 0, -1, 1), lift = clamp(o.lift || 0, 0, 1), r = o.r === undefined ? w * .09 : o.r, rot = o.rot || 0, cx = x + w / 2, cy = y + h / 2, lp = lift * h * .09;
    const th = (1 - flip) * PI + tilt * .5, cs = Math.cos(th), sn = Math.sin(th), front = cs >= 0, fn = front ? (o.face || fx.cardBack) : (o.back || fx.cardBack), flat = Math.abs(sn) < .002 && front || (Math.abs(sn) < .002 && !front);
    if (o.shadow !== false) { c.save(); c.globalAlpha = (.5 - lift * .18) * (.5 + .5 * Math.abs(cs)); const sw = w * (1.12 + lift * .22) * (.35 + .65 * Math.abs(cs)), sh = h * .2 * (1 + lift * .5); c.drawImage(SHADOW, cx - sw / 2 + lift * 5, y + h - sh * .45 + lift * h * .08, sw, sh); c.restore(); }
    c.save(); c.translate(cx, cy - lp); if (rot) c.rotate(rot); const ls = 1 + lift * .05; c.scale(ls, ls);
    if (flat) { c.translate(-w / 2, -h / 2); c.save(); rrp(c, 0, 0, w, h, r); c.clip(); fn(c, w, h); c.restore(); c.strokeStyle = o.edge || 'rgba(0,0,0,.45)'; c.lineWidth = 1; rrp(c, .5, .5, w - 1, h - 1, r); c.stroke(); if (lift > 0) { c.strokeStyle = `rgba(246,227,161,${.35 * lift})`; rrp(c, 1, 1, w - 2, h - 2, r); c.stroke(); } }
    else {
      const key = o.key ? o.key + (front ? ':f' : ':b') : null, tex = texture(key, front ? 0 : 1, w, h, (g, ww, hh) => { rrp(g, 0, 0, ww, hh, r); g.clip(); fn(g, ww, hh); g.strokeStyle = o.edge || 'rgba(0,0,0,.45)'; g.lineWidth = 1; rrp(g, .5, .5, ww - 1, hh - 1, r); g.stroke(); }, o.dirty);
      const F = w * 3.2, N = clamp(Math.ceil(w * Math.abs(cs) / 5), 6, 40), tw2 = tex.width / N; let top0 = 0, bot0 = 0;
      for (let i = 0; i <= N; i++) { const X = -w / 2 + w * i / N, z = X * sn, k = F / (F + z); XS[i] = X * cs * k; }
      c.imageSmoothingEnabled = true;
      for (let i = 0; i < N; i++) { const a = XS[i], b = XS[i + 1], xl = Math.min(a, b), dw = Math.abs(b - a) + .6, Xm = -w / 2 + w * (i + .5) / N, k = F / (F + Xm * sn), hh = h * k, si = front ? i : N - 1 - i;
        c.drawImage(tex, si * tw2, 0, tw2, tex.height, xl - .3, -hh / 2, dw, hh); if (i === 0) { top0 = hh; } bot0 = hh; }
      const sh2 = (1 - Math.abs(cs)) * .5 + (tilt ? Math.abs(tilt) * .12 : 0); if (sh2 > .01) { c.globalAlpha = sh2; c.fillStyle = '#000'; c.beginPath(); c.moveTo(XS[0], -top0 / 2); c.lineTo(XS[N], -bot0 / 2); c.lineTo(XS[N], bot0 / 2); c.lineTo(XS[0], top0 / 2); c.closePath(); c.fill(); c.globalAlpha = 1; }
    }
    c.restore(); };

  /* ---------- Würfel ---------- */
  const NRM = { 1: [0, 0, 1], 6: [0, 0, -1], 2: [1, 0, 0], 5: [-1, 0, 0], 3: [0, 1, 0], 4: [0, -1, 0] };
  const FACE_AXES = { 1: [[1, 0, 0], [0, 1, 0]], 6: [[-1, 0, 0], [0, 1, 0]], 2: [[0, 0, -1], [0, 1, 0]], 5: [[0, 0, 1], [0, 1, 0]], 3: [[1, 0, 0], [0, 0, -1]], 4: [[1, 0, 0], [0, 0, 1]] };
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const mm = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
  const mv = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const axisAngle = (ax, a) => { let [x, y, z] = ax; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
  const FIN = { 1: [], 6: [ry(PI)], 2: [ry(-PI / 2)], 5: [ry(PI / 2)], 3: [rx(PI / 2)], 4: [rx(-PI / 2)] };
  const LGT = (() => { const v = [-.45, -.7, .55], l = Math.hypot(...v); return v.map(q => q / l); })();
  /* die3d(ctx, x, y, size, {value:1..6, rollT:0..1 (1 = gelandet), color, pip, seed, shadow:false}) – x,y = Mittelpunkt, size = Kantenlänge */
  fx.die3d = (c, x, y, size, o = {}) => raw(() => {
    const v = clamp(Math.round(o.value || 1), 1, 6), t = o.rollT === undefined ? 1 : clamp(o.rollT, 0, 1), seed = o.seed || 1, col = o.color || '#efe6d2', pip = o.pip || '#15130f';
    const R0 = FIN[v].length ? FIN[v][0] : [1, 0, 0, 0, 1, 0, 0, 0, 1], view = mm(rx(-.5), ry(.55)), e = 1 - Math.pow(1 - t, 2.2), ang = (1 - e) * TAU * (2.2 + (seed % 3) * .4), ax = [Math.sin(seed * 1.7) + .3, Math.cos(seed * 2.3), .6 + Math.sin(seed)];
    const hop = t < 1 ? Math.abs(Math.sin(t * PI * 3.2)) * (1 - t) * size * .85 : 0;
    const M = mm(view, mm(axisAngle(ax, ang), R0)), hs = size / 2;
    if (o.shadow !== false) { c.save(); c.globalAlpha = .55 * (1 - hop / (size * 1.2)); const sw = size * 1.5 * (1 - hop / (size * 3)), sh = size * .5; c.drawImage(SHADOW, x - sw / 2, y + size * .62, sw, sh); c.restore(); }
    c.save(); c.translate(x, y - hop); const base = hexRGB(col), pp = pip;
    const faces = [];
    for (let f = 1; f <= 6; f++) { const n = mv(M, NRM[f]); if (n[2] <= .02) continue; faces.push(f); }
    faces.sort((a, b) => mv(M, NRM[a])[2] - mv(M, NRM[b])[2]);
    faces.forEach(f => { const n = mv(M, NRM[f]), ctr = n, u = mv(M, FACE_AXES[f][0]), w2 = mv(M, FACE_AXES[f][1]), k = .5 + .5 * Math.max(0, n[0] * LGT[0] + n[1] * LGT[1] + n[2] * LGT[2]);
      const sh = .5 + .5 * k, rgb = base.map(q => Math.round(q * sh)); const P = (a, b) => [(ctr[0] + u[0] * a + w2[0] * b) * hs, (ctr[1] + u[1] * a + w2[1] * b) * hs]; const q0 = P(-1, -1), q1 = P(1, -1), q2 = P(1, 1), q3 = P(-1, 1);
      c.fillStyle = c.strokeStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`; c.lineJoin = 'round'; c.lineWidth = size * .12; c.beginPath(); c.moveTo(q0[0], q0[1]); c.lineTo(q1[0], q1[1]); c.lineTo(q2[0], q2[1]); c.lineTo(q3[0], q3[1]); c.closePath(); c.fill(); c.stroke();
      const gr = c.createLinearGradient(q0[0], q0[1], q2[0], q2[1]); gr.addColorStop(0, `rgba(255,255,255,${.28 * k})`); gr.addColorStop(1, 'rgba(0,0,0,.14)'); c.fillStyle = gr; c.fill();
      c.save(); c.transform(u[0] * hs, u[1] * hs, w2[0] * hs, w2[1] * hs, ctr[0] * hs, ctr[1] * hs); c.fillStyle = pp; const pr2 = f === 1 ? .2 : .15; PIPS[f].forEach(p => { c.beginPath(); c.arc(p[0] * .5, p[1] * .5, pr2 * (f === 1 ? 1.3 : 1) * .9, 0, TAU); c.fill(); }); c.restore(); });
    c.restore(); });
  const HX = new Map(); const hexRGB = h => { if (typeof h !== 'string' || !/^#[0-9a-f]{6}$/i.test(h)) return [239, 230, 210]; let r = HX.get(h); if (!r) { const n = parseInt(h.slice(1), 16); r = [n >> 16, (n >> 8) & 255, n & 255]; HX.set(h, r); } return r; };
  fx.hexRGB = hexRGB;
  return fx;
}
window.LuxFX = { init, EASE };
})();

} catch (e) { console.error('fx.js', e); }
/* ---- progress.js ---- */
try {
/* lux.arcade – Fortschritt über alle Spiele: Erfahrung (XP), Ränge, drei Lorbeeren pro Spiel, Spiel des Tages. Lokal im Browser gespeichert. */
(() => {
'use strict';
const KEY = 'lux-progress';
const DAILY_IDS = 'tetris snake breakout flap reaction blocks match3 g2048 lights slide memory mines sudoku simon chess connect4 whack tapdot catch dodge jump stack pong invaders balloon fruit orbit gravity rhythm knife cps aim stopwatch maze lunar darts stroop mathrush odd schulte memgrid scramble hangman compare quiz countdots tictactoe nim watersort flood hanoi mastermind higherlower pig rps sudoku4 typing arrows chain pump tunnel guess popstar wordle estimate colormix uno c4net blitz maumau blackjack quizroyale reversi tttnet boxes estate'.split(' ');
// Kritzel-Party braucht mindestens drei Menschen und ist deshalb nicht Teil der Tagesspiel-Auswahl (die Reihenfolge der Tagesspiele bleibt so auch unverändert).
// Meme-Fabrik kam später dazu und bleibt ebenfalls außerhalb der Tagesspiel-Auswahl (sonst verschöbe sich die Reihenfolge).
// Goldschlund und Rudelnacht kamen ebenfalls später dazu und stehen aus demselben Grund nur hier.
const NEUE = 'dame muehle schachnet heimlauf backgammon fuenf flotte domino kalaha leiter bluff wuerfel paarnet hus solitaer tagesraetsel'.split(' ');
const IDS = DAILY_IDS.concat(['kritzel', 'meme', 'schlund', 'rudelnacht'], NEUE);
const MULTI = 'estate uno c4net blitz maumau blackjack quizroyale reversi tttnet boxes kritzel meme rudelnacht'.split(' ').concat(NEUE);
const RANKS = [[0, 'Novize'], [600, 'Bronze'], [1800, 'Silber'], [4500, 'Gold'], [9500, 'Platin'], [17500, 'Diamant'], [30000, 'Legende']];
// Sicherheit: localStorage ist änderbar (Konsole, Fremdskripte) und wird teils per innerHTML angezeigt. Darum nur Zahlen und sichere Spiel-IDs übernehmen.
const num = (v, max = 1e9) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0; };
const clean = d => { const o = { xp: 0, games: {} }; if (!d || typeof d !== 'object') d = {}; o.xp = num(d.xp, 1e8);
  if (d.games && typeof d.games === 'object') Object.keys(d.games).slice(0, 200).forEach(k => { const g = d.games[k]; if (!/^[a-z0-9]{1,24}$/.test(k) || !g || typeof g !== 'object') return;
    o.games[k] = { plays: num(g.plays, 1e7), best: num(g.best), records: num(g.records, 1e7), last: num(g.last, 1e14), daily: num(g.daily, 99999999) }; });
  const st = d.streak && typeof d.streak === 'object' ? d.streak : {};
  o.streak = { n: num(st.n, 99999), best: num(st.best, 99999), last: num(st.last, 99999999) };
  const q = d.quests && typeof d.quests === 'object' ? d.quests : {};
  o.quests = { day: num(q.day, 99999999), plays: num(q.plays, 9999), records: num(q.records, 9999), daily: num(q.daily, 9), multi: num(q.multi, 9999),
    seen: Array.isArray(q.seen) ? q.seen.filter(k => typeof k === 'string' && IDS.includes(k)).slice(0, 80) : [], done: Array.isArray(q.done) ? q.done.slice(0, 3).map(Boolean) : [], all: !!q.all };
  o.ach = Array.isArray(d.ach) ? d.ach.filter(k => typeof k === 'string' && ACH_IDS.includes(k)) : [];
  return o; };
const load = () => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return clean(null); } };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
const day = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const daily = list => { if (!list || !list.length) return null; let h = day(); h = (h * 2654435761) >>> 0; return list[h % list.length]; };
const dayOf = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayOf(d); };
// Tagesaufgaben: jeden Tag drei aus dem Pool, für alle gleich (aus dem Datum abgeleitet)
const QPOOL = [
  ['plays', 3, 'Spiele 3 Runden', 25], ['plays', 6, 'Spiele 6 Runden', 40], ['seen', 3, 'Spiele 3 verschiedene Spiele', 30],
  ['seen', 5, 'Probiere 5 verschiedene Spiele', 45], ['records', 1, 'Stelle einen persönlichen Rekord auf', 30], ['records', 2, 'Knacke zwei Rekorde', 45],
  ['daily', 1, 'Spiele das Spiel des Tages', 25], ['multi', 1, 'Spiele eine Mehrspieler-Partie', 35]];
function questsFor(dy) { let h = (dy * 2246822519) >>> 0; const pool = QPOOL.map((q, i) => i), out = [];
  while (out.length < 3 && pool.length) { h = (h * 1664525 + 1013904223) >>> 0; const i = pool.splice(h % pool.length, 1)[0]; if (!out.some(j => QPOOL[j][0] === QPOOL[i][0])) out.push(i); }
  return out.map(i => QPOOL[i]); }
const qval = (q, k) => k === 'seen' ? q.seen.length : q[k] || 0;
function quests(d) { d = d || load(); const td = day(), q = d.quests && d.quests.day === td ? d.quests : { day: td, plays: 0, records: 0, daily: 0, multi: 0, seen: [], done: [], all: false };
  return { list: questsFor(td).map(([k, n, t, xp], i) => ({ key: k, target: n, title: t, xp, have: Math.min(qval(q, k), n), done: !!q.done[i] })), all: q.all, bonus: 50 }; }
// Erfolge: [id, Titel, Beschreibung, Prüfung(Daten, Statistik)]
const ACH = [
  ['first', 'Erster Zug', 'Spiele dein erstes Spiel.', (d, s) => s.plays >= 1],
  ['p25', 'Stammgast', 'Spiele 25 Runden.', (d, s) => s.plays >= 25],
  ['p100', 'Dauerbrenner', 'Spiele 100 Runden.', (d, s) => s.plays >= 100],
  ['p500', 'Unermüdlich', 'Spiele 500 Runden.', (d, s) => s.plays >= 500],
  ['v10', 'Entdecker', 'Spiele 10 verschiedene Spiele.', (d, s) => s.variety >= 10],
  ['v30', 'Weltenbummler', 'Spiele 30 verschiedene Spiele.', (d, s) => s.variety >= 30],
  ['vall', 'Komplettist', 'Spiele jedes Spiel mindestens einmal.', (d, s) => s.variety >= IDS.length],
  ['r10', 'Rekordjäger', 'Stelle 10 persönliche Rekorde auf.', (d, s) => s.records >= 10],
  ['r50', 'Rekordmaschine', 'Stelle 50 persönliche Rekorde auf.', (d, s) => s.records >= 50],
  ['l3', 'Lorbeerkranz', 'Hole alle drei Lorbeeren in einem Spiel.', (d, s) => s.full >= 1],
  ['l10', 'Lorbeerhain', 'Hole alle drei Lorbeeren in 10 Spielen.', (d, s) => s.full >= 10],
  ['s3', 'Dranbleiber', 'Spiele 3 Tage in Folge.', d => d.streak.best >= 3],
  ['s7', 'Wochenserie', 'Spiele 7 Tage in Folge.', d => d.streak.best >= 7],
  ['s30', 'Monatsserie', 'Spiele 30 Tage in Folge.', d => d.streak.best >= 30],
  ['m5', 'Gesellig', 'Spiele 5 Mehrspieler-Partien.', (d, s) => s.multi >= 5],
  ['qall', 'Tagwerk', 'Erledige alle Tagesaufgaben eines Tages.', d => !!(d.quests && d.quests.all)],
  ['gold', 'Goldrang', 'Erreiche den Rang Gold.', d => d.xp >= RANKS[3][0]],
  ['legend', 'Legende', 'Erreiche den höchsten Rang.', d => d.xp >= RANKS[6][0]]];
const ACH_IDS = ACH.map(a => a[0]), ACH_XP = 50;
function stats(d) { let plays = 0, records = 0, full = 0, variety = 0, multi = 0;
  Object.keys(d.games).forEach(k => { const g = d.games[k]; if (!IDS.includes(k)) return; plays += g.plays; records += g.records; if (g.plays) variety++; if (laurels(g).every(Boolean)) full++; if (MULTI.includes(k)) multi += g.plays; });
  return { plays, records, full, variety, multi }; }
function achievements(d) { d = d || load(); const s = stats(d); return ACH.map(([id, title, desc, ok]) => ({ id, title, desc, won: d.ach.includes(id), ready: !!ok(d, s) })); }
function laurels(g) { g = g || {}; return [g.plays >= 1, g.plays >= 10, (g.records || 0) >= 3]; }
function rank(xp) { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++; const cur = RANKS[i], nx = RANKS[i + 1]; return { name: cur[1], level: i, xp, next: nx ? nx[0] : null, nextName: nx ? nx[1] : null, pct: nx ? (xp - cur[0]) / (nx[0] - cur[0]) : 1 }; }
// Rangreise: jeder Rang hat fünf gleich große Etappen, allein aus den XP-Schwellen gerechnet. Gespeichert wird dafür nichts.
const ETAPPEN = 5;
function weg(xp) { xp = num(xp === undefined ? load().xp : xp, 1e8); const o = [{ rang: 0, name: RANKS[0][1], nr: 0, von: ETAPPEN, xp: 0, ab: 0, tor: true, fertig: true }];
  RANKS.slice(1).forEach(([b, n], i) => { const a = RANKS[i][0]; for (let k = 1; k <= ETAPPEN; k++) { const z = Math.round(a + (b - a) * k / ETAPPEN); o.push({ rang: k === ETAPPEN ? i + 1 : i, name: k === ETAPPEN ? n : RANKS[i][1], nr: k, von: ETAPPEN, xp: z, ab: o[o.length - 1].xp, tor: k === ETAPPEN, fertig: xp >= z }); } });
  const j = o.findIndex(s => !s.fertig); if (j > 0) { o[j].jetzt = true; o[j].pct = (xp - o[j].ab) / (o[j].xp - o[j].ab); } return o; }
// Die letzten sieben Tage, nur aus gespeicherten Daten: Serie und letzter Spieltag je Spiel. true = gespielt, null = darüber ist nichts gespeichert.
function woche() { const d = load(), tage = new Set(); Object.keys(d.games).forEach(k => { const g = d.games[k]; if (g.last) tage.add(dayOf(new Date(g.last))); if (g.daily) tage.add(g.daily); });
  if (d.streak.last && d.streak.n) { const s = String(d.streak.last), t = new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)); for (let i = 0; i < Math.min(d.streak.n, 400); i++) { tage.add(dayOf(t)); t.setDate(t.getDate() - 1); } }
  return Array.from({ length: 7 }, (_, i) => { const t = new Date(); t.setDate(t.getDate() - 6 + i); return { tag: dayOf(t), kurz: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][t.getDay()], heute: i === 6, gespielt: tage.has(dayOf(t)) || null }; }); }
// Flache Medaillen als Platzhalter, bis die 3D-Fassung (rang3d.js) da ist, und für Geräte ohne WebGL
const MF = [['#b9b09f', '#5d564c'], ['#e0a06a', '#7a431f'], ['#f4f7fa', '#8b939d'], ['#f6e3a1', '#a47c22'], ['#eef4fa', '#8496a8'], ['#e2f0ff', '#5f8fc4'], ['#f9e6a4', '#b08423']];
function medaille(i, dunkel) { i = Math.min(6, Math.max(0, i | 0)); const id = 'lm' + i + (dunkel ? 'd' : ''), [a, b] = dunkel ? ['#3a342b', '#1c1914'] : MF[i], f = `url(#${id})`, k = dunkel ? '#14110d' : '#241b08';
  const l = (x, y, s, c = k) => `<path fill="${c}" transform="translate(${x} ${y}) scale(${s})" d="M-9-12H1v2h-3v20h7l2-5h2l-1 7H-9v-2h3v-20h-3z"/>`;
  const blatt = [1, -1].map(s => Array.from({ length: 8 }, (_, n) => { const w = (90 - s * (16 + n * 19)) * Math.PI / 180; return `<ellipse cx="${(32 + Math.cos(w) * 23).toFixed(1)}" cy="${(33 + Math.sin(w) * 23).toFixed(1)}" rx="2.6" ry="6" transform="rotate(${(w * 180 / Math.PI + s * 28).toFixed(0)} ${(32 + Math.cos(w) * 23).toFixed(1)} ${(33 + Math.sin(w) * 23).toFixed(1)})"/>`; }).join('')).join('');
  const F = [`<path fill="${f}" d="M9 35c0-13 9-21 24-21s23 8 23 19-9 18-24 18S9 46 9 35z"/>${l(32, 32, .8)}`, `<path fill="${f}" d="M32 6c8 1 15 3 21 7 1 22-6 36-21 45C17 49 10 35 11 13c6-4 13-6 21-7z"/><path fill="${k}" opacity=".35" d="M32 12c6 1 11 2 16 5 0 17-5 27-16 34-11-7-16-17-16-34 5-3 10-4 16-5z"/>${l(32, 30, .8, dunkel ? '#4a4338' : '#f3c795')}`,
    `<path fill="${f}" d="M32 3l5 14 13-8-5 14 16 3-14 6 14 9-16 1 5 14-13-8-5 13-5-13-13 8 5-14-16-1 14-9-14-6 16-3-5-14 13 8z"/><circle cx="32" cy="31" r="12" fill="#15130f"/>${l(32, 31, .62, dunkel ? '#4a4338' : '#eef2f6')}`, `<g fill="${f}">${blatt}<circle cx="32" cy="32" r="17"/></g><circle cx="32" cy="32" r="13.5" fill="none" stroke="${k}" stroke-opacity=".4"/>${l(32, 32, .8)}`,
    `<path fill="${f}" d="M32 9l20 11.5v23L32 55 12 43.500v-23z"/><path fill="#15130f" d="M32 17l13 7.500v15L32 47l-13-7.500v-15z"/>${l(32, 32, .66, dunkel ? '#4a4338' : '#eef4fa')}<ellipse cx="32" cy="32" rx="29" ry="9" fill="none" stroke="${f}" stroke-width="2.4" transform="rotate(-14 32 32)" stroke-dasharray="62 24 40 0"/>`,
    `<path fill="${f}" d="M18 15h28l12 13-26 28L6 28z"/><g fill="none" stroke="${dunkel ? '#4a4338' : '#fff'}" stroke-opacity=".75"><path d="M6 28h52M18 15l6 13 8 28 8-28 6-13M24 28l8-13 8 13"/></g>`, `<path fill="${f}" d="M10 50l-4-28 14 11 12-20 12 20 14-11-4 28z"/><path fill="${b}" d="M10 50h44v5H10z"/><g fill="${dunkel ? '#4a4338' : '#d4324c'}"><circle cx="32" cy="42" r="3.600"/><circle cx="20" cy="43" r="2.400"/><circle cx="44" cy="43" r="2.400"/></g><g fill="${f}"><circle cx="6" cy="21" r="3"/><circle cx="32" cy="12" r="3.400"/><circle cx="58" cy="21" r="3"/></g>`];
  return `<svg class="med" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${F[i]}</svg>`; }
function record(game, score) {
  if (typeof game !== 'string' || !IDS.includes(game)) return 0;
  score = Number.isFinite(+score) ? Math.max(0, Math.min(1e9, Math.floor(+score))) : 0;
  const d = load(), g = d.games[game] || (d.games[game] = { plays: 0, best: 0, records: 0 });
  const before = laurels(g).filter(Boolean).length;
  g.plays++; g.last = Date.now(); let gain = 10; const isRecord = score > g.best;
  if (isRecord) { g.records++; gain += 15; g.best = score; }
  const dly = daily(DAILY_IDS);
  if (dly === game && g.daily !== day()) { g.daily = day(); gain += 40; }
  const laurelsWon = laurels(g).filter(Boolean).length - before;
  gain += laurelsWon * 30;
  // Tages-Serie: erstes Spiel des Tages verlängert oder startet die Serie
  const td = day(); let streakUp = false;
  if (d.streak.last !== td) { d.streak.n = d.streak.last === yesterday() ? d.streak.n + 1 : 1; d.streak.last = td; d.streak.best = Math.max(d.streak.best, d.streak.n); streakUp = true; gain += Math.min(d.streak.n, 10) * 5; }
  // Tagesaufgaben fortschreiben
  if (d.quests.day !== td) d.quests = { day: td, plays: 0, records: 0, daily: 0, multi: 0, seen: [], done: [], all: false };
  const q = d.quests; q.plays++; if (isRecord) q.records++; if (dly === game) q.daily = 1; if (MULTI.includes(game)) q.multi++; if (!q.seen.includes(game)) q.seen.push(game);
  const questsDone = [];
  questsFor(td).forEach(([k, n, t, xp], i) => { if (!q.done[i] && qval(q, k) >= n) { q.done[i] = true; gain += xp; questsDone.push(t); } });
  if (!q.all && [0, 1, 2].every(i => q.done[i])) { q.all = true; gain += 50; }
  const r0 = rank(d.xp).level; d.xp += gain;
  // Erfolge (dürfen auch durch die eben gewonnenen XP ausgelöst werden)
  const achNew = []; const s1 = stats(d);
  ACH.forEach(([id, title, , ok]) => { if (!d.ach.includes(id) && ok(d, s1)) { d.ach.push(id); achNew.push(title); } });
  d.xp += achNew.length * ACH_XP; gain += achNew.length * ACH_XP;
  save(d);
  const r1 = rank(d.xp);
  try { const lw = { game, gain, isRecord, laurels: laurelsWon, streak: d.streak.n, streakUp, quests: questsDone, achievements: achNew, rankUp: r1.level > r0 ? r1.name : null, at: Date.now() }; record.last = lw; if (window.LuxProgress) window.LuxProgress.lastReward = lw; } catch (e) {}
  if (r1.level > r0) try { sessionStorage.setItem(NEU, r1.level + ':' + r0); } catch (e) {}
  setTimeout(() => {
    const parts = [];
    if (streakUp && d.streak.n > 1) parts.push(`${d.streak.n} Tage Serie`);
    if (questsDone.length) parts.push(`Aufgabe erledigt: ${questsDone[0]}`);
    if (achNew.length) parts.push(`Erfolg: ${achNew.join(', ')}`);
    if (r1.level > r0) aufstieg(r1, r0, gain); else hinweis(gain, parts, r1);
  }, 2600);
  return gain;
}
// XP-Hinweis: Rangring, Zuwachs und Reststrecke. Fängt keine Klicks ab, stört also kein laufendes Spiel.
let xpEl, xpT;
function hinweis(gain, parts, r) {
  try { stil(); if (!document.body) return; if (!xpEl) { xpEl = document.createElement('div'); xpEl.className = 'lux-xp'; xpEl.setAttribute('role', 'status'); xpEl.innerHTML = '<i><em></em></i><b></b><span></span>'; document.body.appendChild(xpEl); }
    const [i, b, s] = xpEl.children; i.style.setProperty('--p', Math.max(.02, Math.min(1, r.pct)).toFixed(3)); i.firstChild.textContent = r.level + 1; b.textContent = `+${gain} XP`; s.textContent = parts.length ? parts.join(' · ') : r.next ? `noch ${(r.next - r.xp).toLocaleString('de-DE')} bis ${r.nextName}` : r.name;
    xpEl.classList.remove('on'); void xpEl.offsetWidth; xpEl.classList.add('on'); const ts = document.querySelector('.ar-toast.on'); if (ts) ts.style.marginBottom = xpEl.offsetHeight + 10 + 'px'; clearTimeout(xpT); xpT = setTimeout(() => xpEl.classList.remove('on'), 3400);
  } catch (e) { const A = window.Arcade; if (A && A.toast) A.toast([`+${gain} XP`].concat(parts).join(' · ')); }
}
// Läuft schon die nächste Runde, wartet die Feier, bis sie vorbei ist. Wer vorher geht, sieht sie auf der nächsten Website-Seite.
const NEU = 'lux-rang-neu', spielt = () => !!(window.Kit && Kit.scene === 'play' && !window.MP);
function aufstieg(r, von, gain) { if (!spielt()) return celebrate(r, von, gain); hinweis(gain, [`Neuer Rang: ${r.name}. Gefeiert wird nach der Runde.`], r); const t = setInterval(() => { if (!spielt()) { clearInterval(t); setTimeout(() => { if (!spielt()) celebrate(r, von, gain); else aufstieg(r, von, gain); }, 1400); } }, 700); }
addEventListener('load', () => setTimeout(() => { try { const v = /^([1-6]):([0-5])$/.exec(sessionStorage.getItem(NEU) || ''); if (!v || !window.LuxSite) return; const r = rank(load().xp); if (r.level === +v[1]) celebrate(r, +v[2]); else sessionStorage.removeItem(NEU); } catch (e) {} }, 900));
function stil() { if (document.getElementById('lux-rk-css')) return; const st = document.createElement('style'); st.id = 'lux-rk-css';
  st.textContent = `.lux-rk{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 50% 38%,rgba(44,33,14,.97),rgba(9,8,6,.975) 62%);animation:luxrkIn .35s ease-out;color:#f4ecd8;font-family:"Avenir Next",system-ui,sans-serif;text-align:center;-webkit-tap-highlight-color:transparent;touch-action:none}
.lux-rk .in{position:relative;display:grid;justify-items:center;padding:16px 20px max(20px,env(safe-area-inset-bottom));width:100%}
.lux-rk .bu{position:relative;width:min(78vw,44vh,400px);aspect-ratio:1;outline:0}.lux-rk .bu canvas,.lux-rk .bu .med{position:absolute;inset:0;width:100%;height:100%}.lux-rk .bu .med{inset:14%;width:72%;height:72%}.lux-rk .bu.lebt .med{display:none}
.lux-rk .str{position:absolute;left:50%;top:50%;width:170vmax;height:170vmax;margin:-85vmax;pointer-events:none;opacity:0;transition:opacity .9s;background:repeating-conic-gradient(rgba(246,227,161,.17) 0 5deg,transparent 9deg 16deg,rgba(212,175,55,.1) 19deg 21deg,transparent 25deg 30deg);-webkit-mask:radial-gradient(circle,#000 4%,transparent 42%);mask:radial-gradient(circle,#000 4%,transparent 42%);animation:luxrkR 50s linear infinite}
.lux-rk .tx{opacity:0;transform:translateY(18px);transition:opacity .5s .15s,transform .6s .15s cubic-bezier(.2,.9,.3,1.2)}.lux-rk.da .tx{opacity:1;transform:none}.lux-rk.da .str{opacity:1}
.lux-rk small{display:block;color:#d4af37;font-size:16px}.lux-rk h2{font:400 clamp(50px,13vw,104px)/1.04 Didot,"Bodoni 72","Playfair Display",Georgia,serif;margin:4px 0 8px;color:#f0d88a;text-shadow:0 2px 0 #6e5418,0 10px 30px rgba(0,0,0,.6)}.lux-rk .zl{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}.lux-rk .zi{color:#b8ad97;font-size:15px;margin:6px 0 24px}
.lux-rk button{font:600 17px "Avenir Next",system-ui,sans-serif;min-height:54px;min-width:200px;padding:0 34px;border-radius:16px;border:1px solid #e9cf7c;color:#1a1408;background:linear-gradient(#f0d583,#cfa935);box-shadow:inset 0 1px 0 #fff3c4,0 5px 0 #6e5418,0 16px 30px rgba(0,0,0,.45);cursor:pointer;touch-action:manipulation}.lux-rk button:active{transform:translateY(4px);box-shadow:inset 0 1px 0 #fff3c4,0 1px 0 #6e5418}.lux-rk button:focus-visible{outline:3px solid #f6e3a1;outline-offset:4px}
.lux-rk .fl{position:absolute;left:50%;top:38%;width:9px;height:14px;border-radius:2px;pointer-events:none;animation:luxrkF 2.6s cubic-bezier(.15,.7,.4,1) both}.lux-rk .bu.beb .med{animation:luxrkB .95s ease-in}.lux-rk .bu.neu .med{animation:luxrkN .8s cubic-bezier(.2,.9,.3,1.3)}
@keyframes luxrkIn{from{opacity:0}}@keyframes luxrkR{to{transform:rotate(360deg)}}@keyframes luxrkF{0%{transform:translate(0,0) scale(.2);opacity:1}45%{opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1);opacity:0}}@keyframes luxrkB{20%{transform:rotate(-3deg)}40%{transform:rotate(4deg)}60%{transform:rotate(-6deg) scale(1.02)}80%{transform:rotate(7deg) scale(1.05)}100%{transform:scale(1.4);filter:brightness(4);opacity:0}}@keyframes luxrkN{from{transform:scale(.1) rotateY(540deg);filter:brightness(4)}}
@media(max-height:560px){.lux-rk .in{grid-template-columns:auto auto;justify-content:center;align-items:center;gap:0 30px}.lux-rk .bu{width:min(80vh,40vw)}.lux-rk h2{font-size:54px}}
.lux-xp{position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translate(-50%,24px) scale(.96);opacity:0;visibility:hidden;pointer-events:none;z-index:2147482000;display:flex;align-items:center;gap:11px;max-width:calc(100vw - 24px);padding:8px 18px 8px 9px;border-radius:999px;background:linear-gradient(#211c13,#13110d);border:1px solid rgba(212,175,55,.5);box-shadow:inset 0 1px 0 rgba(246,227,161,.18),0 3px 0 #050404,0 14px 30px rgba(0,0,0,.55);color:#cfc6b0;font:500 14px/1.25 "Avenir Next",system-ui,sans-serif;transition:opacity .3s,transform .4s cubic-bezier(.2,.9,.3,1.3),visibility 0s .4s}.lux-xp.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition-delay:0s}
.lux-xp i{--p:0;flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#d4af37 calc(var(--p)*1turn),rgba(212,175,55,.2) 0)}.lux-xp em{width:25px;height:25px;border-radius:50%;display:grid;place-items:center;background:#15130f;color:#f6e3a1;font:700 13px system-ui,sans-serif}.lux-xp b{color:#f6e3a1;font-weight:700;font-size:16px;white-space:nowrap}.lux-xp span{overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}body.has-tab .lux-xp{bottom:calc(66px + env(safe-area-inset-bottom))}
@media(prefers-reduced-motion:reduce){.lux-rk,.lux-rk .str,.lux-rk .bu .med{animation:none!important}.lux-rk .tx,.lux-xp{transition:none}.lux-rk .fl{display:none}}`; document.head.appendChild(st); }
// Rang-Aufstieg: die alte Medaille bebt und zerspringt, die neue dreht sich aus dem Licht. Three.js wird erst hier geholt; ohne WebGL übernimmt die flache Medaille.
let fest = false;
function celebrate(r, von, gain) {
  if (fest || !document.body || !r) return; fest = true; try { sessionStorage.removeItem(NEU); } catch (e) {}
  let zu = () => { fest = false; };
  try {
    stil(); const ruhe = matchMedia('(prefers-reduced-motion:reduce)').matches, alt = Math.max(0, Math.min(6, von === undefined ? r.level - 1 : von)), vorher = document.activeElement, de = n => Math.round(n).toLocaleString('de-DE');
    const o = document.createElement('div'); o.className = 'lux-rk'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'lux-rk-n');
    o.innerHTML = `<div class="str"></div><div class="in"><div class="bu">${medaille(ruhe ? r.level : alt)}</div><div class="tx"><small>Neuer Rang</small><h2 id="lux-rk-n"></h2><div class="zl"></div><div class="zi"></div><button type="button">Weiter</button></div></div>`;
    const $ = q => o.querySelector(q), bu = $('.bu'), kn = $('button'), zl = $('.zl'); $('h2').textContent = r.name; $('.zi').textContent = r.next ? `Nächstes Ziel: ${r.nextName} bei ${de(r.next)} XP` : 'Höher geht es nicht. Wir haben nachgesehen.'; zl.textContent = de(r.xp) + ' XP';
    let b3 = null, da = false, weg = false, start = false; const uhren = [], nach = (f, ms) => uhren.push(setTimeout(f, ms));
    const taste = e => { if (e.key === 'Tab') { e.preventDefault(); kn.focus(); } else if (e.type === 'keydown' && (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && document.activeElement !== kn))) { e.preventDefault(); zu(); } e.stopImmediatePropagation(); };
    zu = () => { if (weg) return; weg = true; fest = false; uhren.forEach(clearTimeout); clearInterval(wacht); removeEventListener('keydown', taste, true); removeEventListener('keyup', taste, true); if (b3) b3.stopp(); o.remove(); try { if (vorher && vorher.focus) vorher.focus({ preventScroll: true }); } catch (e) {} };
    const wacht = setInterval(() => { if (spielt()) zu(); }, 500); // beginnt trotzdem eine neue Runde, macht die Feier Platz
    ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchend', 'touchmove', 'mousedown', 'mouseup', 'click', 'wheel'].forEach(n => o.addEventListener(n, e => e.stopPropagation(), { passive: true }));
    kn.addEventListener('click', () => zu()); addEventListener('keydown', taste, true); addEventListener('keyup', taste, true);
    const ton = () => { try { if (localStorage.getItem('bpd-muted') === '1') return; const T = [523, 659, 784, 1047, 1319]; if (window.Kit && Kit.beep) return T.forEach((f, i) => setTimeout(() => { if (!weg) Kit.beep(f, f, i > 3 ? .5 : .16, 'triangle', .06); }, i * 95)); const C = window.AudioContext || window.webkitAudioContext; if (!C || !(navigator.userActivation || {}).hasBeenActive) return; const c = new C(); T.forEach((f, i) => { const t = c.currentTime + i * .095, s = c.createOscillator(), g = c.createGain(); s.type = 'triangle'; s.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + (i > 3 ? .8 : .25)); s.connect(g).connect(c.destination); s.start(t); s.stop(t + 1); }); setTimeout(() => c.close(), 2200); } catch (e) {} };
    const knall = () => { if (da || weg) return; da = true; o.classList.add('da'); ton(); nach(() => { try { kn.focus({ preventScroll: true }); } catch (e) {} }, 350); nach(zu, 14000);
      if (ruhe) return; for (let i = 0; i < 44; i++) { const f = document.createElement('i'), w = Math.random() * 6.283, d = 24 + Math.random() * 46; f.className = 'fl'; f.style.cssText = `--x:${(Math.cos(w) * d).toFixed(0)}vmin;--y:${(Math.sin(w) * d + 22).toFixed(0)}vmin;--r:${(Math.random() * 1440 - 720).toFixed(0)}deg;background:${['#f6e3a1', '#d4af37', '#9c7a24', '#f4ecd8'][i % 4]};animation-delay:${(Math.random() * .25).toFixed(2)}s`; o.appendChild(f); }
      if (gain > 0) { const a = r.xp - gain, t0 = performance.now(), z = t => { if (weg) return; const k = Math.min(1, (t - t0) / 1100); zl.textContent = de(a + gain * (1 - Math.pow(1 - k, 3))) + ' XP'; if (k < 1) requestAnimationFrame(z); }; requestAnimationFrame(z); } };
    const flach = () => { if (start || weg) return; start = true; if (ruhe) return knall(); bu.classList.add('beb'); nach(() => { bu.classList.remove('beb'); bu.innerHTML = medaille(r.level); bu.classList.add('neu'); knall(); }, 930); };
    document.body.appendChild(o); try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    nach(flach, 2600); if (!window.WebGL2RenderingContext) flach();
    else import('/rang3d.js').then(m => { if (weg) return; const spaet = start; b3 = m.rang(bu, spaet || ruhe ? r.level : alt, { gross: true }); if (!b3) return flach(); if (spaet) return; start = true; if (ruhe) return knall(); nach(() => b3.wechsel(r.level, { knall }), 350); nach(knall, 3500); }).catch(flach);
  } catch (e) { zu(); }
}
window.LuxProgress = { load, rank, laurels, record, lastReward: null, daily: () => daily(DAILY_IDS), RANKS, game: id => load().games[id] || { plays: 0, best: 0, records: 0 }, today: day,
  quests, achievements, streak: () => { const s = load().streak; return { n: s.last === day() || s.last === yesterday() ? s.n : 0, best: s.best, today: s.last === day() }; }, stats: () => stats(load()), celebrate, weg, woche, medaille };
// Jeden Score, den ein Spiel über Arcade.finish meldet, auch für den Fortschritt zählen
let A;
try {
  const existingArcade = window.Arcade; // Falls arcade.js wider Erwarten vor progress.js lief, geht der Wert nicht verloren
  Object.defineProperty(window, 'Arcade', { configurable: true, get: () => A, set(v) {
    A = v; if (v && typeof v.finish === 'function' && !v.finish.__lux) { const f = v.finish; v.finish = function (game, score) { try { if (typeof game === 'string') { const s2 = Number.isFinite(+score) ? Math.max(0, Math.min(1e9, Math.floor(+score))) : 0, now2 = Date.now(); const seen = v.finish.__seen || (v.finish.__seen = {}); /* Idempotenz-Schlüssel ist nur das Spiel: mehrfache Finish-Aufrufe desselben Spiels binnen 3 s zählen einmal, auch bei wechselndem Score */ if (seen.key === game && now2 - seen.t < 3000) return Promise.resolve('dup'); seen.key = game; seen.t = now2; record(game, s2); if (s2 > 0) setTimeout(() => { try { window.LuxShare && LuxShare.offer(game, s2); } catch (e) {} }, 900); } } catch (e) {} return f.apply(this, arguments); }; v.finish.__lux = 1; }
  } });
  if (existingArcade) window.Arcade = existingArcade;
} catch (e) {}
})();

/* Ergebnis teilen und Herausforderungs-Links.
   Nach jeder Runde (Arcade.finish) erscheint oben kurz „Ergebnis teilen“. Der geteilte Link
   luxarcade.de/spiele/<spiel>.html?beat=<punkte> zeigt Freunden die vorgelegte Punktzahl.
   Bewusst nur die Zahl, kein Name: niemand kann über einen Link fremden Text auf die Seite bringen. */
(() => {
  const SITE = 'https://luxarcade.de', KEY = 'lux-beat';
  let chal = null;
  try {
    const n = parseInt(new URLSearchParams(location.search).get('beat'), 10);
    if (window.LUX_GAME_ID && n > 0 && n < 1e9) sessionStorage.setItem(KEY, JSON.stringify({ g: window.LUX_GAME_ID, s: n }));
    const c = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (c && typeof c.g === 'string' && Number.isFinite(c.s)) chal = c;
  } catch (e) {}
  let el, hideT;
  const css = () => {
    if (document.getElementById('lux-share-css')) return;
    const s = document.createElement('style'); s.id = 'lux-share-css';
    s.textContent = '.lux-share{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translate(-50%,-140%);z-index:2147483000;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:8px 8px 8px 16px;border-radius:999px;background:#14120f;border:1px solid rgba(212,175,55,.5);box-shadow:0 10px 30px rgba(0,0,0,.5);color:#e9e1cf;font:600 14px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;transition:transform .35s cubic-bezier(.2,.9,.3,1.2)}'
      + '.lux-share.on{transform:translate(-50%,0)}.lux-share span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.lux-share button{border:0;border-radius:999px;cursor:pointer;font:inherit}.lux-share .go{padding:8px 14px;background:linear-gradient(180deg,#f6e3a1,#d4af37);color:#14120f}.lux-share .x{width:32px;height:32px;background:transparent;color:#b8ad97;font-size:18px}'
      + '@media (prefers-reduced-motion:reduce){.lux-share{transition:none}}';
    document.head.appendChild(s);
  };
  const hide = () => { if (el) el.classList.remove('on'); };
  function offer(game, score) {
    try {
      if (typeof game !== 'string' || !(score > 0) || !document.body) return;
      const name = (window.Arcade && Arcade.GAMES && Arcade.GAMES[game]) || 'lux.arcade';
      const rw = window.LuxProgress && LuxProgress.lastReward;
      let msg = rw && rw.game === game && rw.isRecord ? 'Neuer Rekord: ' : 'Ergebnis: ';
      msg += score.toLocaleString('de-DE') + ' Punkte';
      if (chal && chal.g === game) {
        if (score > chal.s) { msg = 'Herausforderung geschafft!'; try { sessionStorage.removeItem(KEY); } catch (e) {} chal = null; }
        else msg = 'Noch ' + (chal.s - score + 1).toLocaleString('de-DE') + ' Punkte bis zum Sieg';
      }
      css();
      if (!el) {
        el = document.createElement('div'); el.className = 'lux-share'; el.setAttribute('role', 'status');
        el.innerHTML = '<span></span><button type="button" class="go">Teilen</button><button type="button" class="x" aria-label="Schließen">×</button>';
        el.querySelector('.x').onclick = hide;
        document.body.appendChild(el);
      }
      el.querySelector('span').textContent = msg;
      const url = SITE + '/spiele/' + encodeURIComponent((window.LUX_SLUG || {})[game] || game) + '.html?beat=' + score;
      const text = 'Ich habe ' + score.toLocaleString('de-DE') + ' Punkte bei ' + name + ' auf lux.arcade geschafft. Schaffst du mehr?';
      el.querySelector('.go').onclick = async () => {
        clearTimeout(hideT);
        try { if (navigator.share) { await navigator.share({ title: name + ' · lux.arcade', text, url }); hide(); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(text + ' ' + url); if (window.Arcade && Arcade.toast) Arcade.toast('Link kopiert. Schick ihn an deine Freunde!'); hide(); }
        catch (e) { prompt('Link zum Teilen:', url); }
      };
      requestAnimationFrame(() => el.classList.add('on'));
      clearTimeout(hideT); hideT = setTimeout(hide, 12000);
    } catch (e) {}
  }
  window.LuxShare = { offer, challenge: () => chal };
})();

} catch (e) { console.error('progress.js', e); }
/* ---- consent.js ---- */
try {
/* lux.arcade – Einwilligung (DSGVO / § 25 TDDDG)
   Ohne Einwilligung wird NICHTS von Google oder anderen Dritten geladen.
   Gefragt wird erst, wenn wirklich ein Werbeanbieter (Google AdSense / IMA)
   eingerichtet ist und eine Anzeige anstünde. Die Entscheidung liegt nur im
   localStorage dieses Browsers und lässt sich jederzeit über
   „Datenschutz-Einstellungen“ in der Fußzeile ändern.
   Zusätzlich muss im AdSense-Konto unter „Datenschutz & Mitteilungen“ die
   DSGVO-Mitteilung (von Google zertifizierte CMP, TCF v2.2) aktiviert sein –
   Google verlangt das für Anzeigen im EWR. */
(() => {
'use strict';
const KEY = 'lux-consent', VERSION = 1;
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.v === VERSION ? o : null; } catch (e) { return null; } };
const write = ads => { try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ads: !!ads, t: new Date().toISOString().slice(0, 10) })); } catch (e) {} };

let css = false;
function style() {
  if (css) return; css = true;
  const s = document.createElement('style');
  s.textContent = [
    '.lux-cs{position:fixed;inset:0;z-index:300;display:grid;place-items:end center;padding:16px;box-sizing:border-box;background:rgba(5,4,3,.72)}',
    '.lux-cs-box{width:min(100%,560px);background:#17140f;border:1px solid rgba(212,175,55,.45);border-radius:18px;padding:22px 22px 18px;color:#f4ecd8;font:15px/1.55 "Avenir Next",system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 24px 60px rgba(0,0,0,.6);box-sizing:border-box}',
    '.lux-cs-box h2{font:400 26px/1.15 Didot,"Bodoni 72","Playfair Display",Georgia,serif;color:#f6e3a1;margin:0 0 10px}',
    '.lux-cs-box p{margin:0 0 12px;color:#b8ad97}.lux-cs-box a{color:#f6e3a1}',
    '.lux-cs-box .lux-cs-why{color:#f4ecd8;padding:10px 12px;border:1px solid rgba(212,175,55,.3);border-radius:12px;background:rgba(212,175,55,.06)}.lux-cs-why b{color:#f6e3a1;font-weight:600}',
    '.lux-cs-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}',
    '.lux-cs-row button{flex:1 1 200px;min-height:46px;border-radius:999px;font:700 15px "Avenir Next",system-ui,sans-serif;cursor:pointer;border:1px solid #d4af37;background:transparent;color:#f4ecd8}',
    /* Beide Knöpfe sehen genau gleich aus: gleiche Größe, Farbe und Schrift. */
    '.lux-cs-row button:focus-visible{outline:2px solid #f6e3a1;outline-offset:3px}'
  ].join('\n');
  document.head.appendChild(s);
}

let pending = null;
/* Zeigt den Dialog. Beide Knöpfe gleich groß und gleich erreichbar (kein Dark Pattern). */
function open() {
  if (pending) return pending;
  pending = new Promise(resolve => {
    const show = () => {
      style();
      const cur = read();
      const wrap = document.createElement('div');
      wrap.className = 'lux-cs';
      wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'lux-cs-h');
      wrap.innerHTML = '<div class="lux-cs-box"><h2 id="lux-cs-h">Datenschutz-Einstellungen</h2>' +
        '<p class="lux-cs-why"><b>Werbung hält lux.arcade kostenlos.</b> Sie deckt nur die Kosten für den Server – deshalb gibt es Anzeigen auf Textseiten und rund um den Spielstart, nie mitten im Spiel.</p>' +
        '<p>lux.arcade läuft auf einem Server in Deutschland und speichert nur, was für das Spielen nötig ist.</p>' +
        '<p><b>Werbung von Google erlauben:</b> Google AdSense lädt dann Anzeigen, zum Beispiel in den Ratgebern oder beim Spielstart. Dabei können Cookies bzw. Kennungen gespeichert und Daten wie deine IP-Adresse an Google (Irland, ggf. USA) übertragen werden – je nach deiner Auswahl im anschließenden Google-Dialog auch für personalisierte Werbung.</p>' +
        '<p><b>Nur notwendige:</b> Es wird nichts an Google übertragen; du siehst nur unsere eigene Hauswerbung. Werbefrei geht es mit <a href="pro.html">Pro</a>.</p>' +
        '<p style="font-size:13px">Du kannst deine Wahl jederzeit unter „Datenschutz-Einstellungen“ unten auf der Seite ändern. Mehr in der <a href="datenschutz.html">Datenschutzerklärung</a>' + (cur ? ' · aktuell: <b>' + (cur.ads ? 'Werbung erlaubt' : 'nur notwendige') + '</b>' : '') + '.</p>' +
        '<div class="lux-cs-row"><button type="button" data-v="0">Nur notwendige</button><button type="button" class="p" data-v="1">Werbung erlauben</button></div></div>';
      const done = v => { write(v); try { wrap.remove(); } catch (e) {} pending = null; resolve(v); if (cur && cur.ads && !v) location.reload(); };
      wrap.querySelectorAll('button').forEach(b => b.addEventListener('click', () => done(b.getAttribute('data-v') === '1')));
      wrap.addEventListener('keydown', e => { if (e.key === 'Escape') done(cur ? cur.ads : false); });
      document.body.appendChild(wrap);
      try { wrap.querySelector('button').focus(); } catch (e) {}
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, { once: true });
  });
  return pending;
}

window.LuxConsent = {
  /* null = noch nicht gefragt, true/false = Entscheidung */
  state: () => { const c = read(); return c ? c.ads : null; },
  ads: () => { const c = read(); return !!(c && c.ads); },
  /* Fragt nur, wenn noch keine Entscheidung vorliegt. */
  ask: () => { const c = read(); return c ? Promise.resolve(c.ads) : open(); },
  open
};
})();

} catch (e) { console.error('consent.js', e); }
