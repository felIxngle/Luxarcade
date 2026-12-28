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
