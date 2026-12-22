/* lux.arcade – Lux3D: gemeinsame 3D-Optik für alle Canvas-Spiele (nach dem Vorbild von Letzte Karte und Lux Estate).
   Lädt nach kit.js. Alle Formen werden "roh" gezeichnet (ohne die automatische Umfärbung aus depth.js),
   teure Flächen (Bühne, Tisch) landen in einem Offscreen-Cache.

   Lux3D.stage({ mat, x, y, w, h, r })     – Raum mit Spotlicht + Spieltisch als 3D-Platte mit Goldrand. Gibt die Innenfläche zurück.
        mat: 'felt' (grüner Filz) | 'onyx' | 'marble' (heller Marmor) | 'walnut' (Holz) | 'velvet' (Bordeaux) | 'navy' | 'none' (nur Raum)
   Lux3D.room()                              – nur Hintergrund (Raum, Spotlicht, Vignette)
   Lux3D.sphere(x, y, r, col, o)             – glänzende Kugel mit Kontaktschatten (o.shadow=false, o.glow)
   Lux3D.gem(x, y, r, col, o)                – facettierter Edelstein (o.cut: 'round'|'square'|'heart'|'tri'|'hex'|'diamond')
   Lux3D.block(x, y, w, h, col, o)           – extrudierter Block mit Ober-, Vorder- und Seitenfläche (o.depth, o.r, o.lift, o.glow)
   Lux3D.tile(x, y, w, h, col, o)            – flache, polierte Kachel (Spielstein) mit Fase
   Lux3D.coin(x, y, r, o)                    – Goldmünze mit Rand (o.label, o.spin 0..1)
   Lux3D.hole(x, y, rx, ry, o)               – Vertiefung/Loch im Tisch (für Maulwurf, Löcher, Mulden)
   Lux3D.shadow(x, y, rx, ry, a)             – weicher Bodenschatten
   Lux3D.glow(x, y, r, col, a)               – additiver Lichtschein
   Lux3D.beam(x0, y0, x1, y1, col, w)        – leuchtender Strahl (Laser, Spur)
   Lux3D.plate(x, y, w, h, o)                – Goldgerahmtes Schild (Anzeigen, Punkte, Hinweise)
   Lux3D.card(x, y, w, h, o)                 – Spielkarte im Letzte Karte-Stil (o.back, o.col, o.label, o.rot)
   Lux3D.persp(cx, cy, o)                    – einfache Perspektive: liefert p(x,y,z) -> {x,y,s} (o.fov, o.tilt, o.dist)
   Lux3D.shade(col, f)                       – Farbe aufhellen (f>1) / abdunkeln (f<1)
   Lux3D.PAL                                 – Juwelen-Palette (gold, rubin, bernstein, smaragd, saphir, amethyst, tuerkis, perle, onyx)
*/
(() => {
'use strict';
const K = window.Kit; if (!K || !K.cv) { window.Lux3D = null; return; }
const raw = fn => (window.__luxRaw ? window.__luxRaw(fn) : fn());
const TAU = Math.PI * 2;
const PAL = { gold: '#d4af37', goldL: '#f6e3a1', goldD: '#9c7a24', rubin: '#c62f48', bernstein: '#e09a2b', smaragd: '#1f9a62', saphir: '#2f6fd0', amethyst: '#8b5bd6', tuerkis: '#22a9b8', perle: '#efe6d2', onyx: '#15130f', ivory: '#f4ecd8' };
const hx = c => { if (Array.isArray(c)) return c; c = PAL[c] || c; let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c); if (m) { let h = m[1]; if (h.length === 3) h = h.replace(/./g, x => x + x); const n = parseInt(h, 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  m = /^rgba?\(([^)]+)\)$/.exec(c); if (m) { const v = m[1].split(',').map(Number); return [v[0], v[1], v[2]]; } return [212, 175, 55]; };
const SC = new Map();
const shade = (c, f, a = 1) => { const key = c + '|' + f + '|' + a; let v = SC.get(key); if (v) return v; const k = hx(c), m = x => Math.round(Math.max(0, Math.min(255, f > 1 ? x + (255 - x) * (f - 1) : x * f)));
  v = a >= 1 ? `rgb(${m(k[0])},${m(k[1])},${m(k[2])})` : `rgba(${m(k[0])},${m(k[1])},${m(k[2])},${a})`; if (SC.size > 2000) SC.clear(); SC.set(key, v); return v; };
const rrp = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const ctx = () => K.ctx;
const reduced = () => !!(K.fx && K.fx.reduced);

/* ---------- Offscreen-Cache (Bühne/Tisch nur bei Größenänderung neu zeichnen) ---------- */
const cache = new Map();
function cached(key, w, h, draw) {
  const s = K.scale || 1, k = key + '|' + Math.round(w) + 'x' + Math.round(h) + '@' + s.toFixed(3);
  let e = cache.get(k);
  if (!e) { const cv = document.createElement('canvas'); cv.__off = 1; cv.width = Math.max(1, Math.ceil(w * s)); cv.height = Math.max(1, Math.ceil(h * s));
    const g = cv.getContext('2d'); g.scale(s, s); raw(() => draw(g, w, h)); if (cache.size > 24) cache.clear(); e = cv; cache.set(k, e); }
  return e;
}
function noise(g, x, y, w, h, a, n, seed) { let r = seed || 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647; g.save(); for (let i = 0; i < n; i++) { g.globalAlpha = a * rnd(); g.fillStyle = rnd() > .5 ? '#fff' : '#000'; g.fillRect(x + rnd() * w, y + rnd() * h, 1, 1); } g.restore(); }

/* ---------- Raum ---------- */
function drawRoom(g, W, H) {
  g.fillStyle = '#0a0908'; g.fillRect(0, 0, W, H);
  const sp = g.createRadialGradient(W / 2, -H * .15, 0, W / 2, -H * .15, Math.max(W, H) * 1.05);
  sp.addColorStop(0, 'rgba(255,214,140,.20)'); sp.addColorStop(.35, 'rgba(212,160,70,.08)'); sp.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sp; g.fillRect(0, 0, W, H);
  /* feine Wandpaneele */
  g.globalAlpha = .05; g.strokeStyle = '#d4af37'; g.lineWidth = 1;
  for (let x = (W % 120) / 2; x < W; x += 120) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  g.globalAlpha = 1;
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.7)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  noise(g, 0, 0, W, H, .05, Math.min(9000, W * H / 60), 5);
}
/* ---------- Tischflächen ---------- */
const MATS = {
  felt: { a: '#1d5a3f', b: '#0e2f21', grain: .07, rim: 'gold' },
  onyx: { a: '#2a2620', b: '#0f0d0b', grain: .05, rim: 'gold' },
  marble: { a: '#efe8d8', b: '#c9bfa8', grain: .03, rim: 'gold', vein: 'rgba(120,100,70,.35)' },
  walnut: { a: '#6b4325', b: '#3a2312', grain: .06, rim: 'gold', wood: true },
  velvet: { a: '#6e1a2b', b: '#2e0811', grain: .07, rim: 'gold' },
  navy: { a: '#1b2f57', b: '#0a1428', grain: .06, rim: 'gold' },
  ivory: { a: '#f4ecd8', b: '#d8ccb0', grain: .03, rim: 'gold' }
};
function drawTable(g, W, H, m, r) {
  const M = MATS[m] || MATS.felt, rim = Math.max(8, Math.min(18, Math.min(W, H) * .028)), th = Math.max(8, Math.min(22, H * .035));
  /* Schlagschatten + Plattenkante (3D-Dicke) */
  g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 40; g.shadowOffsetY = 22; g.fillStyle = '#000'; rrp(g, 4, 4, W - 8, H - th - 8, r); g.fill(); g.restore();
  const edge = g.createLinearGradient(0, H - th * 2, 0, H); edge.addColorStop(0, '#7a5a1c'); edge.addColorStop(.5, '#3d2c0c'); edge.addColorStop(1, '#171106');
  g.fillStyle = edge; rrp(g, 0, th, W, H - th, r); g.fill();
  /* Goldrahmen */
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#f6e3a1'); gr.addColorStop(.25, '#c9a24a'); gr.addColorStop(.5, '#8a6a22'); gr.addColorStop(.75, '#d8b45c'); gr.addColorStop(1, '#7a5a1c');
  g.fillStyle = gr; rrp(g, 0, 0, W, H - th, r); g.fill();
  g.strokeStyle = 'rgba(255,240,200,.55)'; g.lineWidth = 1; rrp(g, .5, .5, W - 1, H - th - 1, r); g.stroke();
  /* Fläche */
  const ix = rim, iy = rim, iw = W - 2 * rim, ih = H - th - 2 * rim, ir = Math.max(2, r - rim * .7);
  g.save(); rrp(g, ix, iy, iw, ih, ir); g.clip();
  const f = g.createRadialGradient(ix + iw / 2, iy + ih * .38, 0, ix + iw / 2, iy + ih * .45, Math.max(iw, ih) * .75);
  f.addColorStop(0, M.a); f.addColorStop(1, M.b); g.fillStyle = f; g.fillRect(ix, iy, iw, ih);
  if (M.wood) { g.globalAlpha = .18; g.strokeStyle = '#1e1008'; for (let y = iy; y < iy + ih; y += 5) { g.lineWidth = .6 + (y * 7 % 3) * .4; g.beginPath(); g.moveTo(ix, y); for (let x = ix; x <= ix + iw; x += 40) g.lineTo(x, y + Math.sin(x * .02 + y * .3) * 2); g.stroke(); } g.globalAlpha = 1; }
  if (M.vein) { let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; g.strokeStyle = M.vein; for (let k = 0; k < 16; k++) { g.globalAlpha = .1 + rnd() * .35; g.lineWidth = .5 + rnd(); g.beginPath(); let x = ix + rnd() * iw, y = iy + rnd() * ih, a = rnd() * TAU; g.moveTo(x, y); for (let i = 0; i < 30; i++) { a += (rnd() - .5) * .8; x += Math.cos(a) * iw / 30; y += Math.sin(a) * ih / 30; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
  noise(g, ix, iy, iw, ih, M.grain, Math.min(14000, iw * ih / 25), 3);
  /* Innenschatten unter dem Rahmen + Lichtfleck */
  const t = g.createLinearGradient(0, iy, 0, iy + 26); t.addColorStop(0, 'rgba(0,0,0,.5)'); t.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = t; g.fillRect(ix, iy, iw, 26);
  g.lineWidth = 14; g.strokeStyle = 'rgba(0,0,0,.28)'; rrp(g, ix - 4, iy - 4, iw + 8, ih + 8, ir + 4); g.stroke();
  const hl = g.createRadialGradient(ix + iw / 2, iy + ih * .3, 0, ix + iw / 2, iy + ih * .3, Math.max(iw, ih) * .5); hl.addColorStop(0, 'rgba(255,240,210,.10)'); hl.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = hl; g.fillRect(ix, iy, iw, ih);
  g.restore();
  /* feine Goldlinie innen */
  g.strokeStyle = 'rgba(246,227,161,.35)'; g.lineWidth = 1; rrp(g, ix + 6, iy + 6, iw - 12, ih - 12, Math.max(2, ir - 4)); g.stroke();
  return { x: ix, y: iy, w: iw, h: ih };
}
const L = {};
L.PAL = PAL; L.shade = shade; L.rr = (x, y, w, h, r) => rrp(ctx(), x, y, w, h, r);
L.room = () => { const c = ctx(), W = K.W, H = K.H; c.drawImage(cached('room', W, H, drawRoom), 0, 0, W, H); };
L.stage = (o = {}) => {
  const c = ctx(), W = K.W, H = K.H; L.room();
  if (o.mat === 'none') return { x: 0, y: 0, w: W, h: H };
  const pad = o.pad == null ? Math.min(W, H) * .03 : o.pad;
  const x = o.x == null ? pad : o.x, y = o.y == null ? Math.max(70, pad) : o.y, w = o.w == null ? W - 2 * x : o.w, h = o.h == null ? H - y - pad : o.h, r = o.r == null ? Math.min(34, Math.min(w, h) * .08) : o.r;
  const rim = Math.max(8, Math.min(18, Math.min(w, h) * .028)), th = Math.max(8, Math.min(22, h * .035));
  const img = cached('table:' + (o.mat || 'felt') + ':' + Math.round(r), w + 0, h + th, (g, ww, hh) => drawTable(g, ww, hh, o.mat || 'felt', r));
  c.drawImage(img, x, y, w, h + th);
  return { x: x + rim, y: y + rim, w: w - 2 * rim, h: h - 2 * rim };
};

/* ---------- Grundformen ---------- */
L.shadow = (x, y, rx, ry, a = .45) => { const c = ctx(); raw(() => { c.save(); c.translate(x, y); c.scale(1, ry / Math.max(1, rx)); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); }); };
L.glow = (x, y, r, col = '#f6e3a1', a = .5) => { const c = ctx(); raw(() => { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, shade(col, 1, a)); g.addColorStop(1, shade(col, 1, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); }); };
L.beam = (x0, y0, x1, y1, col = '#f6e3a1', w = 4) => { const c = ctx(); raw(() => { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = shade(col, 1, .25); c.lineWidth = w * 3; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = shade(col, 1.4, .9); c.lineWidth = w; c.stroke(); c.restore(); }); };
L.sphere = (x, y, r, col = 'gold', o = {}) => { if (r <= 0) return; const c = ctx(); raw(() => {
  if (o.shadow !== false) L.shadow(x + r * .15, y + r * (o.lift ? .95 + o.lift : .95), r * .95, r * .3, .5);
  if (o.glow) L.glow(x, y, r * 2.2, col, o.glow);
  const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r);
  g.addColorStop(0, shade(col, 1.65)); g.addColorStop(.35, shade(col, 1.08)); g.addColorStop(.8, shade(col, .62)); g.addColorStop(1, shade(col, .38));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  /* Reflexion von unten (Tisch) + Glanzpunkt */
  const b = c.createRadialGradient(x, y + r * .9, 0, x, y + r * .9, r * .8); b.addColorStop(0, shade(col, 1.2, .35)); b.addColorStop(1, shade(col, 1.2, 0)); c.fillStyle = b; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  if (r > 4) { const s = c.createRadialGradient(x - r * .38, y - r * .44, 0, x - r * .38, y - r * .44, r * .42); s.addColorStop(0, 'rgba(255,255,255,.9)'); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s; c.beginPath(); c.arc(x - r * .38, y - r * .44, r * .42, 0, TAU); c.fill(); }
}); };
L.block = (x, y, w, h, col = 'gold', o = {}) => { const c = ctx(); raw(() => {
  const d = o.depth == null ? Math.max(3, Math.min(14, Math.min(w, h) * .18)) : o.depth, r = o.r == null ? Math.min(w, h) * .14 : o.r, lift = o.lift || 0;
  c.save(); c.translate(0, -lift);
  if (o.shadow !== false) { c.fillStyle = `rgba(0,0,0,${.35 + Math.min(.2, lift * .02)})`; rrp(c, x + 2 + lift * .3, y + d + 3 + lift, w, h, r); c.fill(); }
  /* Seitenwand (Extrusion) */
  const sg = c.createLinearGradient(0, y + h - r, 0, y + h + d); sg.addColorStop(0, shade(col, .62)); sg.addColorStop(1, shade(col, .32));
  c.fillStyle = sg; rrp(c, x, y + d, w, h, r); c.fill();
  /* Oberseite */
  const tg = c.createLinearGradient(x, y, x + w * .4, y + h); tg.addColorStop(0, shade(col, 1.35)); tg.addColorStop(.55, shade(col, 1)); tg.addColorStop(1, shade(col, .78));
  c.fillStyle = tg; rrp(c, x, y, w, h, r); c.fill();
  /* Fase / Lichtkante */
  if (Math.min(w, h) > 12) { const inset = Math.max(2, Math.min(w, h) * .1); const ig = c.createLinearGradient(0, y, 0, y + h); ig.addColorStop(0, 'rgba(255,255,255,.28)'); ig.addColorStop(.5, 'rgba(255,255,255,.04)'); ig.addColorStop(1, 'rgba(0,0,0,.12)'); c.fillStyle = ig; rrp(c, x + inset, y + inset, w - 2 * inset, h - 2 * inset, Math.max(1, r - inset * .6)); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; rrp(c, x + .5, y + .5, w - 1, h - 1, r); c.stroke();
  if (o.glow) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = shade(col, 1.5, o.glow); c.lineWidth = 3; rrp(c, x - 1, y - 1, w + 2, h + 2, r + 1); c.stroke(); }
  c.restore();
}); };
L.tile = (x, y, w, h, col = 'ivory', o = {}) => L.block(x, y, w, h, col, Object.assign({ depth: Math.max(2, Math.min(6, Math.min(w, h) * .08)) }, o));
L.gem = (x, y, r, col = 'rubin', o = {}) => { const c = ctx(); raw(() => {
  const cut = o.cut || 'round', N = { round: 8, hex: 6, tri: 3, square: 4, diamond: 4, heart: 0 }[cut] ?? 8, rot = (o.rot || 0) + (cut === 'square' ? Math.PI / 4 : cut === 'tri' ? -Math.PI / 2 : cut === 'diamond' ? 0 : cut === 'hex' ? Math.PI / 6 : Math.PI / 8);
  if (o.shadow !== false) L.shadow(x, y + r * .95, r * .9, r * .28, .5);
  if (o.glow) L.glow(x, y, r * 2, col, o.glow);
  const pts = []; if (N) for (let i = 0; i < N; i++) { const a = rot + i / N * TAU, sy = cut === 'diamond' ? 1.25 : 1; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r * sy]); }
  else { for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, hx2 = 16 * Math.pow(Math.sin(t), 3), hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); pts.push([x + hx2 / 17 * r, y + hy / 17 * r + r * .1]); } }
  const path = () => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
  const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, shade(col, 1.5)); g.addColorStop(.5, shade(col, .95)); g.addColorStop(1, shade(col, .45));
  path(); c.fillStyle = g; c.fill();
  /* Facetten: Krone (inneres Polygon) + Strahlen */
  const k = .52, inner = pts.map(p => [x + (p[0] - x) * k, y - r * .06 + (p[1] - y) * k]);
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ia = inner[i], ib = inner[(i + 1) % pts.length], light = .5 + .5 * Math.cos(Math.atan2((a[1] + b[1]) / 2 - y, (a[0] + b[0]) / 2 - x) + 2.2);
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(ib[0], ib[1]); c.lineTo(ia[0], ia[1]); c.closePath(); c.fillStyle = light > .5 ? `rgba(255,255,255,${(light - .5) * .45})` : `rgba(0,0,0,${(.5 - light) * .5})`; c.fill(); }
  c.beginPath(); inner.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
  const tg = c.createLinearGradient(x, y - r * .5, x, y + r * .5); tg.addColorStop(0, shade(col, 1.7)); tg.addColorStop(1, shade(col, 1.05)); c.fillStyle = tg; c.fill();
  c.strokeStyle = shade(col, 1.8, .5); c.lineWidth = Math.max(.6, r * .04); c.stroke(); path(); c.strokeStyle = shade(col, .5, .8); c.stroke();
  if (r > 6) { const s = c.createRadialGradient(x - r * .25, y - r * .35, 0, x - r * .25, y - r * .35, r * .35); s.addColorStop(0, 'rgba(255,255,255,.95)'); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s; c.beginPath(); c.arc(x - r * .25, y - r * .35, r * .35, 0, TAU); c.fill(); }
  if (!reduced() && o.sparkle !== false) { const t = (K.frameNow / 1000 + x * .013 + y * .007) % 3; if (t < .5) { const q = Math.sin(t / .5 * Math.PI), sx = x + r * .3, sy = y - r * .4, l = r * .55 * q; c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,255,240,${q})`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(sx - l, sy); c.lineTo(sx + l, sy); c.moveTo(sx, sy - l); c.lineTo(sx, sy + l); c.stroke(); c.globalCompositeOperation = 'source-over'; } }
}); };
L.coin = (x, y, r, o = {}) => { const c = ctx(); raw(() => {
  const sp = o.spin == null ? 1 : Math.abs(Math.cos(o.spin * Math.PI)), rx = Math.max(1, r * sp), col = o.col || 'gold', th = r * .16;
  if (o.shadow !== false) L.shadow(x, y + r + th, r * .95, r * .25, .5);
  c.save(); c.translate(x, y);
  c.fillStyle = shade(col, .55); c.beginPath(); c.ellipse(0, th, rx, r, 0, 0, TAU); c.fill();
  const g = c.createLinearGradient(-rx, -r, rx, r); g.addColorStop(0, shade(col, 1.6)); g.addColorStop(.45, shade(col, 1)); g.addColorStop(1, shade(col, .6));
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, r, 0, 0, TAU); c.fill();
  c.strokeStyle = shade(col, .7); c.lineWidth = Math.max(1, r * .08); c.beginPath(); c.ellipse(0, 0, rx * .78, r * .78, 0, 0, TAU); c.stroke();
  c.strokeStyle = shade(col, 1.7, .6); c.lineWidth = 1; c.beginPath(); c.ellipse(0, 0, rx * .84, r * .84, 0, Math.PI * 1.05, Math.PI * 1.7); c.stroke();
  if (o.label && sp > .35) { c.scale(sp, 1); c.fillStyle = shade(col, .45); c.font = `600 ${Math.round(r * .9)}px ${K.SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.label, 0, r * .06); }
  c.restore();
}); };
L.hole = (x, y, rx, ry, o = {}) => { const c = ctx(); raw(() => {
  c.save(); c.translate(x, y);
  const lip = c.createLinearGradient(0, -ry * 1.2, 0, ry * 1.2); lip.addColorStop(0, 'rgba(0,0,0,.0)'); lip.addColorStop(1, o.rim || 'rgba(246,227,161,.45)');
  c.fillStyle = lip; c.beginPath(); c.ellipse(0, 0, rx * 1.12, ry * 1.18, 0, 0, TAU); c.fill();
  const g = c.createRadialGradient(0, -ry * .4, 0, 0, 0, rx); g.addColorStop(0, '#000'); g.addColorStop(.7, '#070605'); g.addColorStop(1, '#1a1610');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -1, rx, ry, 0, Math.PI, TAU); c.stroke();
  c.restore();
}); };
L.plate = (x, y, w, h, o = {}) => { const c = ctx(); raw(() => {
  const r = o.r == null ? Math.min(14, h / 2) : o.r;
  c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 16; c.shadowOffsetY = 6;
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, o.fill || 'rgba(34,30,24,.92)'); g.addColorStop(1, o.fill2 || 'rgba(14,12,10,.94)');
  c.fillStyle = g; rrp(c, x, y, w, h, r); c.fill(); c.restore();
  const s = c.createLinearGradient(x, y, x + w, y + h); s.addColorStop(0, '#f6e3a1'); s.addColorStop(.5, '#9c7a24'); s.addColorStop(1, '#d4af37');
  c.strokeStyle = s; c.lineWidth = 1.4; rrp(c, x + .7, y + .7, w - 1.4, h - 1.4, r); c.stroke();
  if (o.label != null) { c.fillStyle = o.color || '#f6e3a1'; c.font = `${o.weight || 600} ${o.size || Math.round(h * .45)}px ${o.serif ? K.SERIF : K.FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(o.label), x + w / 2, y + h / 2 + 1); }
}); };
L.card = (x, y, w, h, o = {}) => { const c = ctx(); raw(() => {
  const r = Math.min(w, h) * .1; c.save(); c.translate(x + w / 2, y + h / 2); if (o.rot) c.rotate(o.rot); c.translate(-w / 2, -h / 2);
  c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 14; c.shadowOffsetY = 6; c.fillStyle = '#f4ecd8'; rrp(c, 0, 0, w, h, r); c.fill(); c.restore();
  if (o.back) { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2a241b'); g.addColorStop(1, '#0d0b09'); c.fillStyle = g; rrp(c, 0, 0, w, h, r); c.fill();
    c.save(); rrp(c, 0, 0, w, h, r); c.clip(); c.strokeStyle = 'rgba(212,175,55,.35)'; c.lineWidth = 1; for (let i = -h; i < w; i += 7) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } c.restore();
    c.strokeStyle = '#d4af37'; c.lineWidth = 1.5; rrp(c, 3, 3, w - 6, h - 6, r * .7); c.stroke();
    c.fillStyle = '#0b0a09'; c.beginPath(); c.ellipse(w / 2, h / 2, w * .3, h * .13, 0, 0, TAU); c.fill(); c.strokeStyle = '#d4af37'; c.stroke();
    c.fillStyle = '#f6e3a1'; c.font = `italic 400 ${Math.round(h * .14)}px ${K.SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('lux', w / 2, h / 2 + 1);
  } else { const col = o.col || 'ivory', g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, shade(col, 1.25)); g.addColorStop(1, shade(col, .85)); c.fillStyle = g; rrp(c, 0, 0, w, h, r); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; rrp(c, 2.5, 2.5, w - 5, h - 5, r * .8); c.stroke();
    if (o.label != null) { c.fillStyle = o.ink || '#1a1408'; c.font = `400 ${Math.round(h * .42)}px ${K.SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(o.label), w / 2, h / 2 + 2);
      c.font = `600 ${Math.round(h * .13)}px ${K.FONT}`; c.textAlign = 'left'; c.fillText(String(o.label), w * .1, h * .12); }
  }
  if (o.glow) { c.strokeStyle = `rgba(246,227,161,${o.glow})`; c.lineWidth = 3; rrp(c, -2, -2, w + 4, h + 4, r + 2); c.stroke(); }
  c.restore();
}); };
L.persp = (cx, cy, o = {}) => { const fov = o.fov || 700, tilt = o.tilt == null ? .55 : o.tilt, dist = o.dist || 900, ct = Math.cos(tilt), st = Math.sin(tilt);
  return (x, y, z = 0) => { const yy = y * ct - z * st, zz = y * st + z * ct + dist, s = fov / Math.max(1, zz); return { x: cx + x * s, y: cy + yy * s, s }; }; };
L.text = (t, x, y, size, col = '#f6e3a1', o = {}) => { const c = ctx(); raw(() => { c.save(); c.font = `${o.weight || 400} ${size}px ${o.sans ? K.FONT : K.SERIF}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle';
  c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = size * .25; c.shadowOffsetY = size * .06;
  if (o.gold !== false && !o.flat) { const g = c.createLinearGradient(0, y - size / 2, 0, y + size / 2); g.addColorStop(0, '#fff3c4'); g.addColorStop(.5, '#e3c063'); g.addColorStop(1, '#9c7a24'); c.fillStyle = g; } else c.fillStyle = col;
  c.fillText(String(t), x, y); c.restore(); }); };
window.Lux3D = L; K.L3 = L;
})();
