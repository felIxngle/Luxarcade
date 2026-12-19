(() => {
const M = Mini, K = M.K, { rnd, pick, shuffle } = M, end = (s, l) => M.end(s, l), rf = (a, b) => a + Math.random() * (b - a);
const PL = K.PAL, L = window.Lux3D;
const CN = [['Rot', PL.rubin], ['Gelb', PL.bernstein], ['Grün', PL.smaragd], ['Blau', PL.saphir]];

/* ===================== Lux-3D-Bühnenhelfer (lokal für Pack 3: Denkspiele) ===================== */
const RAW = fn => (window.__luxRaw ? window.__luxRaw(fn) : fn());
const TAU = Math.PI * 2, J = { gold: '#d4af37', goldL: '#f6e3a1', rubin: '#c62f48', bernstein: '#e09a2b', smaragd: '#1f9a62', saphir: '#2f6fd0', amethyst: '#8b5bd6', tuerkis: '#22a9b8', ivory: '#f4ecd8' };
const JEWELS = [J.rubin, J.bernstein, J.smaragd, J.saphir, J.amethyst, J.tuerkis];
const red = () => !!(K.fx && K.fx.reduced);
const sh = (c, f, a) => (L ? L.shade(c, f, a) : c);
const rr = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const easeOut = t => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
const back = t => { t = Math.max(0, Math.min(1, t)); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const pop = (t0, dur = 320) => red() ? 1 : .82 + .18 * back((performance.now() - t0) / dur);
const shakeX = (t0, dur = 380, amp = 9) => { const a = performance.now() - t0; return red() || a > dur || a < 0 ? 0 : Math.sin(a / 22) * amp * (1 - a / dur); };

/* Sprite-Cache: statische 3D-Formen nur einmal pro Größe zeichnen */
const SPR = new Map();
const spr = (key, w, h, pad, fn) => { const s = K.scale || 1, k = key + '|' + Math.round(w) + 'x' + Math.round(h) + '@' + s.toFixed(2); let e = SPR.get(k);
  if (!e) { const cv = document.createElement('canvas'); cv.__off = 1; cv.width = Math.max(1, Math.ceil((w + 2 * pad) * s)); cv.height = Math.max(1, Math.ceil((h + 2 * pad) * s)); const g = cv.getContext('2d'); g.scale(s, s); g.translate(pad, pad);
    K.withCtx(g, () => RAW(() => fn(g, w, h))); if (SPR.size > 400) SPR.clear(); e = { cv, pad, w, h }; SPR.set(k, e); }
  return e; };
const blit = (e, x, y, sc = 1, a = 1) => { const c = K.ctx; if (a < 1) c.globalAlpha = a; if (sc === 1) c.drawImage(e.cv, x - e.pad, y - e.pad, e.w + 2 * e.pad, e.h + 2 * e.pad);
  else { const cx = x + e.w / 2, cy = y + e.h / 2; c.drawImage(e.cv, cx - (e.w / 2 + e.pad) * sc, cy - (e.h / 2 + e.pad) * sc, (e.w + 2 * e.pad) * sc, (e.h + 2 * e.pad) * sc); } if (a < 1) c.globalAlpha = 1; };

/* Text (roh, exakte Farben) */
const font = (size, w, serif) => `${w || 600} ${size}px ${serif ? K.SERIF : K.FONT}`;
const fit = (t, size, maxW, w, serif) => { const c = K.ctx; c.font = font(size, w, serif); const m = c.measureText(String(t)).width; return m > maxW ? Math.max(8, size * maxW / m) : size; };
const tx = (t, x, y, size, col, o = {}) => RAW(() => { const c = K.ctx; c.save(); c.font = font(size, o.w, o.serif); c.textAlign = o.al || 'center'; c.textBaseline = 'middle';
  if (o.sh) { c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = o.sh; c.shadowOffsetY = o.sh * .35; } if (o.a != null) c.globalAlpha *= o.a; c.fillStyle = col; c.fillText(String(t), x, y); c.restore(); });
/* extrudierte 3D-Schrift (Prägung mit Tiefe, Licht von oben links) */
const tx3 = (t, x, y, size, col, o = {}) => RAW(() => { const c = K.ctx, d = o.d == null ? Math.max(2, Math.round(size * .07)) : o.d; c.save(); c.font = font(size, o.w || 700, o.serif !== false); c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = size * .3; c.shadowOffsetY = d + size * .08; c.fillStyle = sh(col, .3); c.fillText(t, x, y + d); c.shadowColor = 'transparent';
  for (let i = d; i > 0; i -= 1) { c.fillStyle = sh(col, .35 + .25 * (1 - i / d)); c.fillText(t, x + i * .25, y + i); }
  const g = c.createLinearGradient(0, y - size * .5, 0, y + size * .5); g.addColorStop(0, sh(col, 1.45)); g.addColorStop(.55, col); g.addColorStop(1, sh(col, .75)); c.fillStyle = g; c.fillText(t, x, y);
  c.globalAlpha = .35; c.fillStyle = '#fff'; c.save(); c.beginPath(); c.rect(x - size * 4, y - size, size * 8, size * .62); c.clip(); c.fillText(t, x, y); c.restore(); c.restore(); });

/* Tönungen für Platten / Tasten */
const TONE = { ivory: { f0: '#fffaf0', f1: '#e4d6b6', side: '#8f7b55', ink: '#2a2016', rim: 'rgba(156,122,36,.8)' },
  onyx: { f0: '#3b352c', f1: '#15120e', side: '#090807', ink: '#f6e3a1', rim: 'rgba(212,175,55,.85)' },
  gold: { f0: '#fff0b8', f1: '#b88f2c', side: '#5e4613', ink: '#1a1408', rim: 'rgba(255,248,220,.9)' },
  walnut: { f0: '#8a5a33', f1: '#4a2c16', side: '#24140a', ink: '#f6e3a1', rim: 'rgba(212,175,55,.7)' } };
const tone = k => { if (TONE[k]) return TONE[k]; const c = k === 'ok' ? J.smaragd : k === 'bad' ? J.rubin : k === 'dim' ? '#3a352e' : k;
  return TONE[k] = { f0: sh(c, 1.35), f1: sh(c, .72), side: sh(c, .35), ink: '#fff8e6', rim: sh(c, 1.7, .75) }; };
const faceSpr = (w, h, r, tk) => spr('pf:' + tk + ':' + r, w, h, 2, g => { const T = tone(tk);
  const f = g.createLinearGradient(0, 0, w * .25, h); f.addColorStop(0, T.f0); f.addColorStop(1, T.f1); g.fillStyle = f; rr(g, 0, 0, w, h, r); g.fill();
  g.save(); rr(g, 0, 0, w, h, r); g.clip(); const gl = g.createLinearGradient(0, 0, 0, h * .55); gl.addColorStop(0, 'rgba(255,255,255,.38)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h * .55);
  const lo = g.createLinearGradient(0, h * .6, 0, h); lo.addColorStop(0, 'rgba(0,0,0,0)'); lo.addColorStop(1, 'rgba(0,0,0,.16)'); g.fillStyle = lo; g.fillRect(0, h * .6, w, h * .4); g.restore();
  g.strokeStyle = T.rim; g.lineWidth = 1.4; rr(g, 2.5, 2.5, w - 5, h - 5, Math.max(1, r - 2)); g.stroke();
  const hl = g.createLinearGradient(0, 0, 0, h); hl.addColorStop(0, 'rgba(255,255,255,.75)'); hl.addColorStop(.4, 'rgba(255,255,255,0)'); g.strokeStyle = hl; g.lineWidth = 1; rr(g, .5, .5, w - 1, h - 1, r); g.stroke(); });
const baseSpr = (w, h, r, d, tk) => spr('pb:' + tk + ':' + r + ':' + d, w, h + d, 18, g => { const T = tone(tk);
  g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = '#000'; rr(g, 1, d * .6, w - 2, h, r); g.fill(); g.restore();
  const s = g.createLinearGradient(0, h - r, 0, h + d); s.addColorStop(0, sh(T.side, 1.5)); s.addColorStop(1, T.side); g.fillStyle = s; rr(g, 0, d, w, h, r); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; rr(g, .5, d + .5, w - 1, h - 1, r); g.stroke(); });

/* plastische Taste: Platte mit Extrusion, sinkt beim Drücken ein. o: tone, state('ok'|'bad'|'dim'), size, serif, badge, corner, a, d, r, ink */
const pb = (label, x, y, w, h, fn, o = {}) => { const c = K.ctx, st = K.btnFx(x, y, w, h), tk = o.state || o.tone || 'ivory', T = tone(tk), d0 = o.d || Math.round(Math.max(4, Math.min(11, h * .15))), r = o.r == null ? Math.round(Math.min(14, h * .22)) : o.r;
  w = Math.round(w); h = Math.round(h);
  const press = red() ? 0 : Math.max(st.hold, st.pulse), d = d0 * (1 - .75 * press), lift = red() ? 0 : st.h * 1.5, x0 = Math.round(x - w / 2), top = y - h / 2 - d0 / 2, a = o.a == null ? 1 : o.a;
  const fy = top + (d0 - d) - lift;
  blit(baseSpr(w, h, r, d0, tk), x0, top, 1, a); blit(faceSpr(w, h, r, tk), x0, fy, 1, a);
  if (st.h > .02 && a > .5) RAW(() => { c.save(); c.globalAlpha = st.h * .8; c.strokeStyle = '#f6e3a1'; c.lineWidth = 2; c.shadowColor = 'rgba(246,227,161,.8)'; c.shadowBlur = 10; rr(c, x0 - 1, fy - 1, w + 2, h + 2, r + 1); c.stroke(); c.restore(); });
  const cy = fy + h / 2, ink = o.ink || T.ink, bo = o.badge ? Math.min(h * .27, 17) : 0;
  if (o.badge && L) L.coin(x0 + bo + 10, cy - 1, bo, { label: o.badge, shadow: false });
  if (label !== '' && label != null) { const off = o.badge ? bo + 8 : 0, s = fit(label, o.size || 20, w - 16 - off * 2, o.w || 600, o.serif); tx(label, x + off, cy + 1, s, ink, { w: o.w || 600, serif: o.serif, a }); }
  if (o.corner) tx(o.corner, x0 + w - 5, fy + h - 7, Math.max(8, h * .2), ink, { w: 700, al: 'right', a: a * .8 });
  if (fn) K.addBtn(x - w / 2, y - h / 2 - d0 / 2, w, h + d0, () => { if (!M.over()) fn(); }, st);
  return { x: x0, y: fy, w, h };
};
/* Spielfeld-Raster passend in die Tischfläche */
const grid = n => { const { W, H } = K, s = Math.max(80, Math.min(W - 80, H - 230, 460)), c = s / n; return { n, s, c, x0: (W - s) / 2, y0: Math.max(110, (H - s) / 2 + 14) }; };
/* Vierer-Antwortraster (2×2) */
const grid4 = (labels, y0, fn, o = {}) => { const gap = 14, bw = Math.min(o.maxW || 210, (K.W - 64 - gap) / 2), bh = o.h || 70;
  labels.forEach((l, i) => pb(l, K.W / 2 + (i % 2 ? 1 : -1) * (bw / 2 + gap / 2), y0 + Math.floor(i / 2) * (bh + gap + 6), bw, bh, () => fn(i), Object.assign({ size: o.size || 22 }, o.each ? o.each(i) : {}))); };
/* Spieltisch */
const table = (mat, o = {}) => { const pad = o.pad || Math.max(10, Math.min(K.W, K.H) * .025), mw = o.maxW || 860, w = Math.min(K.W - 2 * pad, mw), y = o.y || 74;
  return L ? L.stage({ mat, x: (K.W - w) / 2, y, w, h: (o.h || K.H - y - pad - 10) }) : { x: 0, y, w: K.W, h: K.H - y }; };
/* HUD: Goldschild oben mittig mit optionaler Zeitleiste und Juwelen-Herzen */
const hud = (text, o = {}) => { const c = K.ctx; c.font = font(17, 600); const tw = c.measureText(text).width, hw = o.lives != null ? 3 * 20 + 14 : 0, w = Math.min(K.W - 140, Math.max(150, tw + 40 + hw)), x = K.W / 2 - w / 2, y = 18, h = 40;
  if (L) L.plate(x, y, w, h, { r: 20 }); tx(text, K.W / 2 - hw / 2, y + h / 2 + 1, fit(text, 17, w - 30 - hw, 600), '#f6e3a1', { w: 600 });
  if (o.lives != null && L) for (let i = 0; i < 3; i++) { const gx = x + w - 22 - (2 - i) * 20, on = i < o.lives; RAW(() => { c.save(); if (!on) c.globalAlpha = .22; L.gem(gx, y + h / 2, 7.5, on ? 'rubin' : '#5a5048', { cut: 'heart', shadow: false, sparkle: on }); c.restore(); }); }
  if (o.t != null) { const f = Math.max(0, Math.min(1, o.t)), bw = w - 36, bx = K.W / 2 - bw / 2, by = y + h + 7; RAW(() => { c.fillStyle = 'rgba(0,0,0,.55)'; rr(c, bx, by, bw, 5, 2.5); c.fill();
    const low = f < .25, g = c.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, low ? '#7a1526' : '#9c7a24'); g.addColorStop(1, low ? '#e0566a' : '#f6e3a1'); c.fillStyle = g; c.globalAlpha = low && !red() ? .65 + .35 * Math.sin(K.frameNow / 90) : 1; if (f > 0) { rr(c, bx, by, bw * f, 5, 2.5); c.fill(); } c.globalAlpha = 1; }); } };
/* aufsteigende Punkte-Schrift */
const FL = []; const floatTxt = (s, x, y, col = '#f6e3a1') => { if (FL.length > 20) FL.shift(); FL.push({ s, x, y, t: performance.now(), col }); };
const floaters = () => { const n = performance.now(); for (let i = FL.length - 1; i >= 0; i--) { const f = FL[i], a = (n - f.t) / 800; if (a >= 1) { FL.splice(i, 1); continue; } tx(f.s, f.x, f.y - 46 * easeOut(a), 22, f.col, { w: 800, serif: true, a: 1 - a * a, sh: 6 }); } };
const okFx = (s = '+1') => { const p = K.ptr; floatTxt(s, p.x > 0 ? p.x : K.W / 2, p.y > 0 ? p.y - 20 : K.H / 2); };
/* Onyx-Schild mit Goldrahmen (Anzeigetafel) */
const placard = (x, y, w, h, tk = 'onyx', sc = 1) => { w = Math.round(w); h = Math.round(h); const r = Math.round(Math.min(22, h * .2)), d = 10; const b = baseSpr(w, h, r, d, tk), f = spr('plc:' + tk + ':' + r, w, h, 4, g => { const T = tone(tk);
    const fg = g.createLinearGradient(0, 0, 0, h); fg.addColorStop(0, T.f0); fg.addColorStop(1, T.f1); g.fillStyle = fg; rr(g, 0, 0, w, h, r); g.fill();
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f6e3a1'); gr.addColorStop(.3, '#c9a24a'); gr.addColorStop(.55, '#8a6a22'); gr.addColorStop(.8, '#e0bf68'); gr.addColorStop(1, '#7a5a1c'); g.strokeStyle = gr; g.lineWidth = 4; rr(g, 2, 2, w - 4, h - 4, r - 1); g.stroke();
    g.strokeStyle = 'rgba(246,227,161,.3)'; g.lineWidth = 1; rr(g, 9, 9, w - 18, h - 18, Math.max(2, r - 7)); g.stroke();
    const gl = g.createLinearGradient(0, 0, w * .6, h); gl.addColorStop(0, 'rgba(255,255,255,.12)'); gl.addColorStop(.45, 'rgba(255,255,255,0)'); g.fillStyle = gl; rr(g, 4, 4, w - 8, h - 8, r - 3); g.fill(); });
  blit(b, x, y, sc); blit(f, x, y, sc); };

/* ===================== Farbwort (Stroop) – Onyx-Tafel auf Samt ===================== */
{ let w, ink, sc, tm, qt = 0, fb = null;
const nw = () => { w = rnd(4); ink = Math.random() < .75 ? (w + 1 + rnd(3)) % 4 : w; qt = performance.now(); };
M.add({ id: 'stroop', start() { sc = 0; tm = 30; fb = null; FL.length = 0; nw(); },
  draw(now, dt) { tm -= dt; table('velvet', { maxW: 640 });
    const pw = Math.min(K.W - 70, 420), ph = 150, py = K.H * .3 - 84, word = CN[w][0].toUpperCase(); placard(K.W / 2 - pw / 2, py, pw, ph, 'onyx', pop(qt));
    tx3(word, K.W / 2, py + ph / 2 - 4, fit(word, 70, pw - 60, 700, true) * pop(qt), CN[ink][1]);
    tx('Welche FARBE hat das Wort?', K.W / 2, py + ph + 40, 15, '#d9c9a3', { w: 500 });
    const fbOn = fb && now - fb.t < 260;
    grid4(CN.map(c => c[0]), K.H * .58, i => { const ok = i === ink; fb = { i, ok, t: performance.now() }; if (ok) { sc++; M.ok(); okFx(); } else { tm -= 2; M.bad(); floatTxt('−2 s', K.W / 2, K.H * .58 - 50, '#e0566a'); } nw(); },
      { size: 22, h: 72, each: i => ({ state: fbOn && fb.i === i ? (fb.ok ? 'ok' : 'bad') : null, serif: true, w: 700 }) });
    floaters(); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc + ' richtig', { t: tm / 30 }); if (tm <= 0) end(sc * 10, [sc + ' richtig']); } }); }

/* ===================== Kopfrechnen – Schiefertafel, Elfenbeintasten, Herzen ===================== */
{ let a, b, op, ans, opts, sc, lives, qt = 0, fb = null;
const nq = () => { const r = 6 + Math.floor(sc / 3) * 3; op = pick(['+', '-', '×']); a = 2 + rnd(r + 4); b = 2 + rnd(op === '×' ? Math.min(9, r) : r + 4); if (op === '-' && b > a) [a, b] = [b, a]; ans = op === '+' ? a + b : op === '-' ? a - b : a * b; const s = new Set([ans]); while (s.size < 4) { const d = pick([-3, -2, -1, 1, 2, 3, 10, -10]); if (ans + d >= 0) s.add(ans + d); } opts = [...s].sort(() => Math.random() - .5); qt = performance.now(); };
M.add({ id: 'mathrush', start() { sc = 0; lives = 3; fb = null; FL.length = 0; nq(); },
  draw(now) { table('navy', { maxW: 640 }); const pw = Math.min(K.W - 70, 420), ph = 140, py = K.H * .3 - 80, s = pop(qt); placard(K.W / 2 - pw / 2, py, pw, ph, 'onyx', s);
    const eq = a + ' ' + (op === '-' ? '−' : op) + ' ' + b; tx3(eq, K.W / 2, py + ph / 2 - 2, fit(eq, 64, pw - 60, 700, true) * s, J.gold);
    tx('= ?', K.W / 2, py + ph + 30, 20, '#d9c9a3', { w: 600, serif: true });
    const fbOn = fb && now - fb.t < 260;
    grid4(opts.map(String), K.H * .56, i => { const ok = opts[i] === ans; fb = { i, ok, t: performance.now() }; if (ok) { sc++; M.ok(); okFx(); } else { lives--; M.bad(); if (lives <= 0) { end(sc * 10, [sc + ' richtig']); return; } } nq(); },
      { size: 30, h: 76, each: i => ({ state: fbOn && fb.i === i ? (fb.ok ? 'ok' : 'bad') : null, serif: true, w: 700 }) });
    floaters(); hud(sc + ' richtig', { lives }); } }); }

/* ===================== Anders – Kristallkacheln, eine weicht ab ===================== */
{ let n, sc, tm, odd, hue, dl, rt = 0, bad = -1, bt = 0;
const HUES = [352, 30, 48, 150, 185, 216, 268];
const hsl = (h, s, l) => { s /= 100; l /= 100; const k = q => (q + h / 30) % 12, A = s * Math.min(l, 1 - l), f = q => l - A * Math.max(-1, Math.min(k(q) - 3, 9 - k(q), 1)); const t = v => Math.round(v * 255).toString(16).padStart(2, '0'); return '#' + t(f(0)) + t(f(8)) + t(f(4)); };
const nr = () => { n = Math.min(7, 2 + Math.floor(sc / 3)); odd = rnd(n * n); hue = pick(HUES); dl = Math.max(4, 22 - sc * .9); rt = performance.now(); };
M.add({ id: 'odd', start() { sc = 0; tm = 30; bad = -1; FL.length = 0; nr(); },
  draw(now, dt) { tm -= dt; table('onyx', { maxW: 620 }); const g = grid(n), pad = Math.max(5, g.c * .09), c0 = hsl(hue, 52, 46), c1 = hsl(hue, 52, 46 + dl);
    const tw = Math.round(g.c - pad), d = Math.round(Math.max(3, Math.min(9, tw * .1))), th = tw - d;
    RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, g.x0 - 10, g.y0 - 10, g.s + 20, g.s + 20, 18); c.fill(); c.strokeStyle = 'rgba(212,175,55,.35)'; c.lineWidth = 1; rr(c, g.x0 - 10.5, g.y0 - 10.5, g.s + 21, g.s + 21, 18); c.stroke(); });
    const hv = K.ptr.on ? M.cell(K.ptr, g) : -1;
    for (let i = 0; i < n * n; i++) { const cx = i % n, cy = Math.floor(i / n), x = g.x0 + cx * g.c + pad / 2, y = g.y0 + cy * g.c + pad / 2, col = i === odd ? c1 : c0;
      const e = spr('odd:' + col + ':' + d, tw, th, 8, () => L && L.block(0, 0, tw, th, col, { depth: d, r: Math.min(12, tw * .16) }));
      const s = red() ? 1 : .6 + .4 * back((now - rt - (cx + cy) * 35) / 300), lift = i === hv ? 3 : 0;
      blit(e, x + (i === bad && now < bt ? shakeX(bt - 380) : 0), y - lift, Math.max(.01, s)); }
    this.g = g; floaters(); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc + ' gefunden', { t: tm / 30 }); if (tm <= 0) end(sc * 10, [sc + ' gefunden']); },
  down(m) { const i = M.cell(m, this.g); if (i < 0) return; if (i === odd) { sc++; M.ok(); okFx(); nr(); } else { tm -= 2; M.bad(); bad = i; bt = performance.now() + 380; floatTxt('−2 s', m.x, m.y - 20, '#e0566a'); } } }); }

/* ===================== Zahlentabelle (Schulte) – Elfenbeinsteine auf Nussholz ===================== */
{ let nums, nx, t0, bad, gone;
M.add({ id: 'schulte', start() { nums = M.shuffle(Array.from({ length: 16 }, (_, i) => i + 1)); nx = 1; t0 = 0; bad = -1; gone = {}; FL.length = 0; },
  draw(now) { table('walnut', { maxW: 620 }); const g = grid(4); this.g = g; const p = Math.max(5, g.c * .07), tw = Math.round(g.c - p), d = Math.round(Math.max(4, Math.min(10, tw * .09))), th = tw - d, hv = K.ptr.on ? M.cell(K.ptr, g) : -1;
    RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(20,10,4,.45)'; rr(c, g.x0 - 10, g.y0 - 10, g.s + 20, g.s + 20, 16); c.fill(); c.strokeStyle = 'rgba(212,175,55,.45)'; c.lineWidth = 1.2; rr(c, g.x0 - 10.5, g.y0 - 10.5, g.s + 21, g.s + 21, 16); c.stroke(); });
    for (let i = 0; i < 16; i++) { const x = g.x0 + (i % 4) * g.c + p / 2, y = g.y0 + Math.floor(i / 4) * g.c + p / 2, v = nums[i];
      if (v < nx) { const ga = (now - (gone[i] || 0)) / 260; RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(10,5,2,.5)'; rr(c, x + 3, y + 3, tw - 6, th + d - 6, 10); c.fill(); c.strokeStyle = 'rgba(212,175,55,.25)'; c.lineWidth = 1; rr(c, x + 3.5, y + 3.5, tw - 7, th + d - 7, 10); c.stroke(); });
        if (ga < 1 && !red()) blit(spr('sch:ok:' + d, tw, th, 8, () => L.block(0, 0, tw, th, J.smaragd, { depth: d, r: 12 })), x, y - 30 * easeOut(ga), 1 + .15 * ga, 1 - ga); continue; }
      const isBad = i === bad, e = spr('sch:' + (isBad ? 'bad' : 'iv') + ':' + d, tw, th, 8, () => L.block(0, 0, tw, th, isBad ? J.rubin : '#efe3c4', { depth: d, r: 12 })), lift = i === hv ? 3 : 0, ox = isBad ? shakeX(this.bt - 300, 300, 6) : 0;
      blit(e, x + ox, y - lift); tx(v, x + ox + tw / 2, y - lift + th / 2 + 2, Math.min(40, th * .46), isBad ? '#fff8e6' : '#3a2a14', { w: 700, serif: true }); }
    if (bad >= 0 && now > this.bt) bad = -1; const el = t0 ? (performance.now() - t0) / 1000 : 0; floaters(); hud('Suche ' + Math.min(nx, 16) + '  ·  ' + el.toFixed(1) + ' s');
    if (!t0) tx('Tippe die Zahlen von 1 bis 16 der Reihe nach', K.W / 2, Math.min(K.H - 30, g.y0 + g.s + 34), 15, '#e8d8b0', { w: 500 }); },
  down(m) { const i = M.cell(m, this.g); if (i < 0) return; if (!t0) t0 = performance.now(); if (nums[i] < nx) return; if (nums[i] === nx) { nx++; gone[i] = performance.now(); M.ok(); if (nx > 16) { const s = (performance.now() - t0) / 1000; end(Math.max(10, 1000 - s * 25), [s.toFixed(1) + ' Sekunden']); } } else { bad = i; this.bt = performance.now() + 300; M.bad(); } } }); }

/* ===================== Muster – leuchtende Kristallkacheln ===================== */
{ let n, lit, ph, tt, tt0, sel, lv, g, rid = 0, rt = 0, st = {};
const nr = () => { n = lv < 3 ? 3 : lv < 7 ? 4 : 5; const k = Math.min(n * n - 2, 2 + Math.floor(lv * .7) + 1); lit = new Set(); while (lit.size < k) lit.add(rnd(n * n)); sel = new Set(); ph = 'show'; tt = tt0 = 1.2 + k * .15; rt = performance.now(); st = {}; };
const crystal = (kind, w, h, d) => spr('mg:' + kind + ':' + d, w, h, 16, gc => { const col = { off: '#26303f', lit: J.tuerkis, sel: '#7fd6e0', ok: J.smaragd, bad: J.rubin }[kind];
  if (kind !== 'off') { const gg = gc.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .85); gg.addColorStop(0, sh(col, 1.2, .55)); gg.addColorStop(1, sh(col, 1, 0)); gc.fillStyle = gg; gc.fillRect(-16, -16, w + 32, h + 32); }
  L.block(0, 0, w, h, col, { depth: d, r: Math.min(12, w * .14) });
  gc.save(); rr(gc, 0, 0, w, h, Math.min(12, w * .14)); gc.clip(); gc.globalAlpha = kind === 'off' ? .12 : .3; gc.strokeStyle = '#fff'; gc.lineWidth = 1; gc.beginPath(); gc.moveTo(0, h * .7); gc.lineTo(w * .7, 0); gc.moveTo(w * .3, h); gc.lineTo(w, h * .3); gc.stroke(); gc.restore(); });
M.add({ id: 'memgrid', start() { lv = 0; rid++; FL.length = 0; nr(); },
  draw(now, dt) { table('navy', { maxW: 620 }); g = grid(n); if (ph === 'show') { tt -= dt; if (tt <= 0) ph = 'in'; } if (ph === 'ok') { tt -= dt; if (tt <= 0) { lv++; nr(); } }
    const p = Math.max(6, g.c * .08), tw = Math.round(g.c - p), d = Math.round(Math.max(4, Math.min(10, tw * .1))), th = tw - d;
    RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, g.x0 - 10, g.y0 - 10, g.s + 20, g.s + 20, 18); c.fill(); c.strokeStyle = 'rgba(212,175,55,.4)'; c.lineWidth = 1; rr(c, g.x0 - 10.5, g.y0 - 10.5, g.s + 21, g.s + 21, 18); c.stroke(); });
    for (let i = 0; i < n * n; i++) { const cx = i % n, cy = Math.floor(i / n), x = g.x0 + cx * g.c + p / 2, y = g.y0 + cy * g.c + p / 2, on = ph === 'show' ? lit.has(i) : sel.has(i), bad2 = ph === 'bad' && lit.has(i) && !sel.has(i), wrong = ph === 'bad' && sel.has(i) && !lit.has(i);
      const kind = bad2 || wrong ? 'bad' : on ? (ph === 'ok' ? 'ok' : ph === 'show' ? 'lit' : 'sel') : 'off', s = red() ? 1 : .6 + .4 * back((now - rt - (cx + cy) * 40) / 320);
      const ts = st[i] ? (red() ? 1 : 1 + .08 * Math.sin(Math.min(1, (now - st[i]) / 200) * Math.PI)) : 1;
      blit(crystal(kind, tw, th, d), x, y - (on && !red() && ph === 'show' ? 2 + Math.sin(now / 200 + i) * 1.5 : 0), Math.max(.01, s * ts)); }
    const ly = g.y0 + g.s + 34; if (ph === 'show' || ph === 'in') { const lab = ph === 'show' ? 'Merken' : 'Nachbauen', w = 170; if (L) L.plate(K.W / 2 - w / 2, ly - 17, w, 34, { r: 17 }); tx(lab, K.W / 2, ly + 1, 17, '#f6e3a1', { w: 600, serif: true });
      if (ph === 'in') tx(sel.size + ' / ' + lit.size, K.W / 2, ly + 34, 14, '#c9bea5', { w: 600 }); }
    floaters(); hud('Stufe ' + (lv + 1), ph === 'show' ? { t: tt / tt0 } : {}); },
  down(m) { if (ph !== 'in') return; const i = M.cell(m, g); if (i < 0 || sel.has(i)) return; sel.add(i); st[i] = performance.now(); if (!lit.has(i)) { ph = 'bad'; M.bad(); const l0 = lv, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(l0 * 10, ['Stufe ' + (l0 + 1)]); }, 900); } else { M.beep(500, 600, .05); if (sel.size === lit.size) { ph = 'ok'; tt = .6; M.ok(); okFx('Stufe ' + (lv + 2)); } } } }); }

/* ===================== Tastatur als Elfenbein-Tastensteine ===================== */
const ROWS = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'];
const kbDim = () => { const kw = Math.min(K.land ? 42 : 46, (K.W - 40) / 10 - 4), kh = kw * (K.land ? 1.05 : 1.22); return { kw, kh, h: 3 * (kh + 6) }; };
const kb3 = (y, stt, fn, special) => { const { W } = K, { kw, kh } = kbDim();
  ROWS.forEach((r, i) => { const x0 = W / 2 - r.length * (kw + 4) / 2 + 2, yy = y + i * (kh + 6) + kh / 2;
    [...r].forEach((ch, j) => { const s = stt && stt[ch]; pb(ch, x0 + j * (kw + 4) + kw / 2, yy, kw, kh, () => fn(ch), { tone: s || 'ivory', size: 18, w: 700, serif: true, r: 7, d: 5, a: s === 'dim' ? .55 : 1 }); });
    if (special && i === 2) { pb('OK', x0 - 4 - kw * .75, yy, kw * 1.5, kh, () => fn('ENTER'), { tone: 'gold', size: 15, w: 700, r: 7, d: 5 }); pb('⌫', x0 + r.length * (kw + 4) + kw * .75, yy, kw * 1.5, kh, () => fn('BACK'), { tone: 'onyx', size: 18, r: 7, d: 5 }); } });
  return y + 3 * (kh + 6); };
const PTS = { E: 1, N: 1, S: 1, I: 1, R: 1, T: 1, U: 1, A: 1, D: 1, H: 2, G: 2, L: 2, O: 2, M: 3, B: 3, W: 3, Z: 3, C: 4, F: 4, K: 4, P: 4, Ä: 6, J: 6, Ü: 6, V: 6, Ö: 8, X: 8, Q: 10, Y: 10 };
/* Holzbank für Buchstabensteine */
const rack = (x, y, w, h) => { w = Math.round(w); h = Math.round(h); const e = spr('rack', w, h, 14, gc => { L.block(0, 0, w, h, '#5a361b', { depth: 10, r: 10 }); gc.fillStyle = 'rgba(0,0,0,.35)'; rr(gc, 8, h * .62, w - 16, h * .2, 4); gc.fill(); gc.strokeStyle = 'rgba(212,175,55,.55)'; gc.lineWidth = 1.2; rr(gc, 3, 3, w - 6, h - 6, 8); gc.stroke(); }); blit(e, x, y); };

/* ===================== Buchstabensalat – Scrabble-Steine auf Nussholz ===================== */
{ let word, sc, tm, typed, scr, shake, wt = 0, lt = 0;
const nw = () => { word = pick(M.words); do { scr = shuffle([...word]).join(''); } while (scr === word); typed = ''; wt = performance.now(); };
const win = () => { sc++; M.ok(); floatTxt('+1', K.W / 2, K.H * .3, '#3cc489'); nw(); };
const key = k => { if (k === 'BACK') typed = typed.slice(0, -1); else if (k === 'ENTER') { if (typed === word) win(); else { shake = .3; M.bad(); typed = ''; } } else if (k.length === 1 && typed.length < word.length) { typed += k; lt = performance.now(); if (typed.length === word.length) { if (typed === word) win(); else { shake = .3; M.bad(); typed = ''; } } } };
M.add({ id: 'scramble', typing: true, start() { sc = 0; tm = 60; shake = 0; FL.length = 0; nw(); },
  draw(now, dt) { tm -= dt; shake = Math.max(0, shake - dt); const S = table('walnut', { maxW: 720, pad: 6 }); const n = word.length, w = Math.round(Math.min(48, (K.W - 40) / n - 6)), ox = Math.sin(now / 25) * shake * 20;
    /* gemischte Steine (antippbar) */
    const used = new Array(n).fill(false); for (const ch of typed) { const j = [...scr].findIndex((c, k) => !used[k] && c === ch); if (j >= 0) used[j] = true; }
    const sy = K.H * .2; [...scr].forEach((ch, i) => { const x = K.W / 2 + (i - (n - 1) / 2) * (w + 6), s = red() ? 1 : back((now - wt - i * 45) / 300), yy = sy + (1 - s) * -30;
      if (used[i]) { RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(15,8,3,.45)'; rr(c, x - w / 2, yy - w / 2, w, w, 7); c.fill(); }); return; }
      pb(ch, x, yy, w, w, () => key(ch), { size: w * .5, serif: true, w: 700, corner: PTS[ch] || 1, r: 7, d: Math.max(4, Math.round(w * .12)) }); });
    /* Holzbank mit eingesetzten Steinen */
    const rw = n * (w + 6) + 22, ry = K.H * .32, rh = w * 1.2 + 14; rack(K.W / 2 - rw / 2 + ox, ry - 4, rw, rh);
    for (let i = 0; i < n; i++) { const x = K.W / 2 + (i - (n - 1) / 2) * (w + 6) + ox, ch = typed[i];
      if (ch) { const sc2 = i === typed.length - 1 && !red() ? .8 + .2 * back((now - lt) / 220) : 1; const e = spr('rt', w, w, 6, () => L.block(0, 0, w, w - 4, '#efe3c4', { depth: 4, r: 7 }));
        blit(e, x - w / 2, ry + 2, sc2); tx(ch, x, ry + 2 + w * .46, w * .5 * sc2, '#3a2a14', { w: 700, serif: true }); }
      else RAW(() => { const c = K.ctx; c.strokeStyle = 'rgba(246,227,161,.35)'; c.setLineDash([4, 4]); c.lineWidth = 1.2; rr(c, x - w / 2 + 2, ry + 4, w - 4, w - 4, 6); c.stroke(); c.setLineDash([]); }); }
    pb('Überspringen  −5 s', K.W / 2, ry + rh + 36, 210, 42, () => { tm -= 5; nw(); }, { tone: 'onyx', size: 14 });
    kb3(S.y + S.h - kbDim().h - 4, null, key, true); floaters(); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc + ' Wörter', { t: tm / 60 }); if (tm <= 0) end(sc * 10, [sc + ' Wörter']); },
  key(e) { if (e.key === 'Backspace') key('BACK'); else if (e.key === 'Enter') { if (typed === word) win(); else { shake = .3; M.bad(); typed = ''; } } else if (/^[a-zA-ZäöüÄÖÜ]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

/* ===================== Galgenraten – Holzgerüst, Goldseil, Wendesteine ===================== */
{ let word, got, miss, sc, st, rid = 0, rev = {}, lostT = 0;
const nw = () => { word = pick(M.words); got = new Set(); miss = 0; rev = {}; };
const key = k => { if (st === 'lost' || st === 'won' || k.length !== 1 || got.has(k)) return; got.add(k); rev[k] = performance.now(); if (!word.includes(k)) { miss++; M.bad(); if (miss >= 7) { st = 'lost'; lostT = performance.now(); const s = sc, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(s * 10, ['Gesucht: ' + word]); }, 900); } } else { M.beep(600, 700, .05); if ([...word].every(c => got.has(c))) { sc++; M.ok(); floatTxt('+1 Wort', K.W / 2, K.H * .35, '#3cc489'); if (sc >= 5) { st = 'won'; const s = sc, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(s * 10, ['5 Wörter gelöst!']); }, 600); } else nw(); } } };
const limb = (c, x0, y0, x1, y1, w) => { c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = w + 2; c.beginPath(); c.moveTo(x0 + 2, y0 + 3); c.lineTo(x1 + 2, y1 + 3); c.stroke();
  c.strokeStyle = '#cdbd98'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = '#fbf3df'; c.lineWidth = w * .4; c.beginPath(); c.moveTo(x0 - w * .15, y0 - w * .15); c.lineTo(x1 - w * .15, y1 - w * .15); c.stroke(); };
M.add({ id: 'hangman', typing: true, start() { sc = 0; st = ''; rid++; FL.length = 0; nw(); },
  draw(now) { const S = table('onyx', { maxW: 720, pad: 6 }), kbY = S.y + S.h - kbDim().h - 4; const cx = K.W / 2, wl = Math.round(Math.min(44, (K.W - 30) / word.length - 4)), gs = Math.max(.9, Math.min(1.6, (kbY - 100 - 90) / 150, (cx - S.x - 16) / 130)), U = v => v * gs, y0 = Math.max(100, 100 + (kbY - 100 - (U(178) + wl * 1.2)) / 2), px = cx - U(90), fy = y0 + U(150), bw = Math.max(8, U(9));
    /* Gerüst (extrudierte Nussholzbalken) */
    const wood = '#7a4b27';
    RAW(() => { const c = K.ctx, hx = px + U(60); c.save(); c.strokeStyle = 'rgba(212,175,55,.16)'; c.lineWidth = 1.5; c.setLineDash([5, 6]); c.lineCap = 'round'; c.beginPath(); c.moveTo(px, fy); c.lineTo(px, y0); c.lineTo(hx, y0); c.lineTo(hx, y0 + U(20)); c.moveTo(hx + U(14), y0 + U(34)); c.arc(hx, y0 + U(34), U(14), 0, TAU); c.moveTo(hx, y0 + U(48)); c.lineTo(hx, y0 + U(98)); c.moveTo(hx - U(18), y0 + U(84)); c.lineTo(hx, y0 + U(60)); c.lineTo(hx + U(18), y0 + U(84)); c.moveTo(hx - U(16), y0 + U(128)); c.lineTo(hx, y0 + U(98)); c.lineTo(hx + U(16), y0 + U(128)); c.stroke(); c.restore(); });
    L.block(px - U(40), fy - bw / 2, U(80), bw, wood, { depth: 5, r: 3 });
    if (miss > 0) L.block(px - bw / 2, y0, bw, fy - y0, wood, { depth: 5, r: 3 });
    if (miss > 1) L.block(px - bw / 2, y0 - bw / 2, U(60) + bw, bw, wood, { depth: 5, r: 3 });
    if (miss > 2) RAW(() => { const c = K.ctx, g = c.createLinearGradient(px + U(60) - 2, 0, px + U(60) + 2, 0); g.addColorStop(0, '#f6e3a1'); g.addColorStop(1, '#9c7a24'); c.fillStyle = g; c.fillRect(px + U(60) - 1.6, y0, 3.2, U(20)); });
    RAW(() => { const c = K.ctx, hx = px + U(60), sw = red() ? 0 : Math.sin(now / 700) * .03 * Math.min(miss, 7); c.save(); c.translate(hx, y0 + U(20)); c.rotate(sw); c.translate(-hx, -(y0 + U(20)));
      const lw = Math.max(4, U(5)); if (miss > 4) limb(c, hx, y0 + U(48), hx, y0 + U(98), lw); if (miss > 5) { limb(c, hx, y0 + U(60), hx - U(18), y0 + U(84), lw); limb(c, hx, y0 + U(60), hx + U(18), y0 + U(84), lw); } if (miss > 6) { limb(c, hx, y0 + U(98), hx - U(16), y0 + U(128), lw); limb(c, hx, y0 + U(98), hx + U(16), y0 + U(128), lw); }
      if (miss > 3) L.sphere(hx, y0 + U(34), U(14), '#e9dcbc', { shadow: false }); c.restore(); });
    /* Fehleranzeige als 7 Juwelen */
    const gx = cx + U(40); for (let i = 0; i < 7; i++) L.gem(gx + (i % 4) * 26, y0 + U(40) + Math.floor(i / 4) * 30, 9, i < miss ? J.rubin : '#3a342c', { cut: 'round', sparkle: false, shadow: i < miss });
    tx('Fehler', gx + 39, y0 + U(40) - 26, 13, '#c9bea5', { w: 600 });
    /* Wort als Wendesteine */
    const n = word.length, w = Math.round(Math.min(44, (K.W - 30) / n - 4)), ty = fy + U(28);
    [...word].forEach((c, i) => { const x = cx + (i - (n - 1) / 2) * (w + 4), show = got.has(c) || st === 'lost', t0 = got.has(c) ? rev[c] : lostT, f = show ? (red() ? 1 : Math.min(1, (now - t0) / 320)) : 0, sx = Math.max(.02, Math.abs(Math.cos(f * Math.PI))), face = f >= .5;
      const kind = face ? (st === 'lost' && !got.has(c) ? 'bad' : 'iv') : 'back', e = spr('hm:' + kind, w, Math.round(w * 1.2), 6, () => L.block(0, 0, w, Math.round(w * 1.2) - 4, kind === 'iv' ? '#efe3c4' : kind === 'bad' ? J.rubin : '#2c2720', { depth: 4, r: 6 }));
      RAW(() => { const c2 = K.ctx; c2.save(); c2.translate(x, ty + w * .6); c2.scale(sx, 1); c2.translate(-x, -(ty + w * .6)); blit(e, x - w / 2, ty);
        if (face) tx(c, x, ty + w * .55, w * .62, kind === 'bad' ? '#fff8e6' : '#3a2a14', { w: 700, serif: true }); else tx('·', x, ty + w * .5, w * .5, 'rgba(212,175,55,.6)', { w: 700 }); c2.restore(); }); });
    const stt = {}; got.forEach(c => stt[c] = word.includes(c) ? 'ok' : 'dim'); kb3(kbY, stt, key, false); floaters(); hud(sc + ' / 5 Wörter  ·  Fehler ' + miss + '/7'); },
  key(e) { if (/^[a-zA-Z]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

/* ===================== Größer als – zwei Elfenbeintafeln und eine goldene Waage ===================== */
{ let Lq, Rq, sc, lives, last = null, qt = 0, tilt = 0;
const ex = () => { const t = rnd(3); if (t === 0) { const a = 2 + rnd(9), b = 2 + rnd(9); return { s: a + '×' + b, v: a * b }; } if (t === 1) { const a = 10 + rnd(60), b = 10 + rnd(60); return { s: a + '+' + b, v: a + b }; } let a = 30 + rnd(70), b = 5 + rnd(40); if (b > a) [a, b] = [b, a]; return { s: a + '−' + b, v: a - b }; };
const nq = () => { do { Lq = ex(); Rq = ex(); } while (Lq.v === Rq.v); qt = performance.now(); };
const pickf = s => { const big = Lq.v > Rq.v ? 0 : 1, ok = s === big; last = { s, ok, big, lv: Lq.v, rv: Rq.v, t: performance.now() }; if (ok) { sc++; M.ok(); okFx(); } else { lives--; M.bad(); if (lives <= 0) { end(sc * 10, [sc + ' richtig']); return; } } nq(); };
M.add({ id: 'compare', start() { sc = 0; lives = 3; last = null; tilt = 0; FL.length = 0; nq(); },
  draw(now, dt) { table('velvet', { maxW: 640 }); const h = (K.H - 200) / 2, w = Math.min((K.W - 90) / 2, 200), bh = Math.min(220, h * 1.3), cy = K.H * .46, s = pop(qt);
    tx('Welcher Wert ist größer?', K.W / 2, 122, 18, '#efe2c2', { w: 600, serif: true });
    const recent = last && now - last.t < 900;
    [[Lq, -1], [Rq, 1]].forEach(([e, sd]) => { const x = K.W / 2 + sd * (w / 2 + 10), si = sd < 0 ? 0 : 1, state = recent && now - last.t < 300 ? (si === last.s ? (last.ok ? 'ok' : 'bad') : null) : null;
      pb(e.s, x, cy, w, bh * (red() ? 1 : s), () => pickf(si), { size: 40, serif: true, w: 700, state, d: 12, r: 18 }); });
    /* Medaillon zwischen den Tafeln */
    const mt = recent ? (last.big === 0 ? '>' : '<') : '?'; if (L) L.coin(K.W / 2, cy - 4, 22, { label: mt, shadow: true });
    /* goldene Balkenwaage: neigt sich nach jeder Antwort zur schwereren Seite */
    const target = recent ? (last.big === 0 ? 1 : -1) * -.16 : 0; tilt += (target - tilt) * Math.min(1, dt * (red() ? 60 : 8));
    const py = Math.min(K.H - 110, cy + bh / 2 + 70), bl = Math.min(150, K.W * .32);
    RAW(() => { const c = K.ctx, gg = c.createLinearGradient(0, py - 10, 0, py + 70); gg.addColorStop(0, '#f6e3a1'); gg.addColorStop(.5, '#c9a24a'); gg.addColorStop(1, '#7a5a1c');
      c.fillStyle = gg; c.beginPath(); c.moveTo(K.W / 2 - 6, py); c.lineTo(K.W / 2 + 6, py); c.lineTo(K.W / 2 + 10, py + 62); c.lineTo(K.W / 2 - 10, py + 62); c.fill(); rr(c, K.W / 2 - 34, py + 60, 68, 9, 4); c.fill();
      const dx = Math.cos(tilt) * bl, dy = Math.sin(tilt) * bl; c.strokeStyle = gg; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(K.W / 2 - dx, py - dy); c.lineTo(K.W / 2 + dx, py + dy); c.stroke();
      [[-dx, -dy, 0], [dx, dy, 1]].forEach(([ax, ay, si]) => { const x = K.W / 2 + ax, y = py + ay; c.strokeStyle = 'rgba(246,227,161,.7)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 18, y + 26); c.moveTo(x, y); c.lineTo(x + 18, y + 26); c.stroke();
        c.fillStyle = gg; c.beginPath(); c.ellipse(x, y + 28, 24, 6, 0, 0, TAU); c.fill(); if (recent) tx(si ? last.rv : last.lv, x, y + 46, 14, '#f6e3a1', { w: 700 }); });
      L.sphere(K.W / 2, py, 7, 'gold', { shadow: false }); });
    floaters(); hud(sc + ' richtig', { lives }); } }); }

/* ===================== Quiz – Gameshow mit Spotlicht und Gold-Pulten ===================== */
{ const Q = [
['Hauptstadt von Australien?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'], ['Wie viele Kontinente gibt es?', '7', '5', '6', '8'], ['Größter Planet im Sonnensystem?', 'Jupiter', 'Saturn', 'Neptun', 'Mars'], ['Chemisches Symbol für Gold?', 'Au', 'Ag', 'Go', 'Gd'],
['Wie viele Minuten hat eine Stunde?', '60', '50', '100', '90'], ['Längster Fluss Deutschlands?', 'Rhein', 'Elbe', 'Donau', 'Main'], ['Wer malte die Mona Lisa?', 'Da Vinci', 'Picasso', 'Monet', 'Dalí'], ['Wie viele Spieler hat ein Fußballteam auf dem Feld?', '11', '9', '10', '12'],
['Welches Tier ist das größte der Welt?', 'Blauwal', 'Elefant', 'Giraffe', 'Hai'], ['Hauptstadt von Italien?', 'Rom', 'Mailand', 'Neapel', 'Venedig'], ['Wie viele Seiten hat ein Sechseck?', '6', '5', '7', '8'], ['Höchster Berg der Erde?', 'Mount Everest', 'K2', 'Mont Blanc', 'Zugspitze'],
['Wie heißt der Erdtrabant?', 'Mond', 'Mars', 'Venus', 'Sonne'], ['Welches Gas atmen wir hauptsächlich ein?', 'Stickstoff', 'Sauerstoff', 'Helium', 'Wasserstoff'], ['Wie viel ist 12 × 12?', '144', '124', '132', '156'], ['Hauptstadt von Spanien?', 'Madrid', 'Barcelona', 'Lissabon', 'Sevilla'],
['Welche Farbe entsteht aus Blau und Gelb?', 'Grün', 'Orange', 'Lila', 'Braun'], ['Wie viele Tage hat ein Schaltjahr?', '366', '365', '364', '367'], ['Größter Ozean?', 'Pazifik', 'Atlantik', 'Indischer', 'Arktischer'], ['Wer schrieb den Faust?', 'Goethe', 'Schiller', 'Kafka', 'Mann'],
['Wie viele Saiten hat eine Gitarre normalerweise?', '6', '4', '5', '8'], ['Kleinste Primzahl?', '2', '1', '3', '0'], ['Welches Land hat die Form eines Stiefels?', 'Italien', 'Spanien', 'Griechenland', 'Portugal'], ['Hauptstadt von Österreich?', 'Wien', 'Graz', 'Salzburg', 'Linz'],
['Wie heißt das härteste natürliche Material?', 'Diamant', 'Stahl', 'Quarz', 'Granit'], ['Welcher Planet ist der Sonne am nächsten?', 'Merkur', 'Venus', 'Erde', 'Mars'], ['Wie viele Farben hat ein Regenbogen?', '7', '5', '6', '8'], ['Hauptstadt von Frankreich?', 'Paris', 'Lyon', 'Nizza', 'Marseille'],
['Wie viele Zähne hat ein Erwachsener (mit Weisheitszähnen)?', '32', '28', '30', '36'], ['Welches Tier gibt Wolle?', 'Schaf', 'Kuh', 'Ziege', 'Huhn']];
let qs, i, sc, op, ans, res, rid = 0, hist = [], qt = 0;
const set = () => { const q = qs[i]; op = shuffle([q[1], q[2], q[3], q[4]]); ans = op.indexOf(q[1]); res = -1; qt = performance.now(); };
const wrap = (t, size, maxW) => { const c = K.ctx; c.font = font(size, 600, true); const out = []; let line = ''; t.split(' ').forEach(wd => { const tt = line ? line + ' ' + wd : wd; if (c.measureText(tt).width > maxW && line) { out.push(line); line = wd; } else line = tt; }); if (line) out.push(line); return out; };
const spot = (x0, y0, x1, w, H) => RAW(() => { const c = K.ctx; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, y0, 0, y0 + H); g.addColorStop(0, 'rgba(255,230,170,.16)'); g.addColorStop(1, 'rgba(255,230,170,0)'); c.fillStyle = g;
  c.beginPath(); c.moveTo(x0 - 8, y0); c.lineTo(x0 + 8, y0); c.lineTo(x1 + w, y0 + H); c.lineTo(x1 - w, y0 + H); c.closePath(); c.fill(); c.restore(); });
M.add({ id: 'quiz', start() { qs = shuffle(Q.slice()).slice(0, 10); i = 0; sc = 0; rid++; hist = []; FL.length = 0; set(); },
  draw(now) { const S = table('navy', { maxW: 760 }); const q = qs[i], sw = red() ? 0 : Math.sin(now / 1800) * 40;
    spot(S.x + 30, S.y, K.W / 2 - 60 + sw, 120, S.h * .8); spot(S.x + S.w - 30, S.y, K.W / 2 + 60 - sw, 120, S.h * .8);
    /* Fragebildschirm */
    const pw = Math.min(K.W - 70, 560), qsz = K.W < 500 ? 21 : 24, lines = wrap(q[0], qsz, pw - 50).slice(0, 3), ph = Math.max(118, 52 + lines.length * qsz * 1.3), py = Math.max(110, K.H * .2 - ph / 2), s = pop(qt, 360);
    placard(K.W / 2 - pw / 2, py, pw, ph, 'onyx', s); tx('FRAGE ' + (i + 1), K.W / 2, py + 24, 11, '#b8995a', { w: 700 });
    lines.forEach((l, k) => tx(l, K.W / 2, py + ph / 2 + 8 + (k - (lines.length - 1) / 2) * qsz * 1.3, qsz * s, '#f4ecd8', { w: 600, serif: true }));
    /* Fortschritt: 10 Juwelen */
    const gy = py + ph + 28, gw = Math.min(26, (K.W - 60) / 10); for (let k = 0; k < 10; k++) { const gx = K.W / 2 + (k - 4.5) * gw, h0 = hist[k];
      if (h0 == null) RAW(() => { const c = K.ctx; c.strokeStyle = k === i ? '#f6e3a1' : 'rgba(212,175,55,.4)'; c.lineWidth = k === i ? 2 : 1; c.beginPath(); c.arc(gx, gy, 7, 0, TAU); c.stroke(); });
      else L.gem(gx, gy, 8, h0 ? J.smaragd : J.rubin, { cut: 'round', shadow: false, sparkle: false }); }
    /* Gold-Pulte */
    const by = Math.max(gy + 66, K.H * .56);
    grid4(op, by, k => { if (res >= 0) return; res = k; hist[i] = k === ans; if (k === ans) { sc++; M.ok(); okFx('+100'); } else M.bad(); const i0 = i, r0 = rid; setTimeout(() => { if (r0 !== rid || i0 !== i) return; if (i >= 9) end(sc * 100, [sc + ' von 10 richtig']); else { i++; set(); } }, 700); },
      { size: 18, h: 74, maxW: 260, each: k => ({ tone: 'gold', badge: 'ABCD'[k], state: res < 0 ? null : k === ans ? 'ok' : k === res ? 'bad' : 'dim', w: 700 }) });
    floaters(); hud('Frage ' + (i + 1) + ' von 10  ·  ' + sc + ' richtig'); } }); }

/* ===================== Punkte zählen – Juwelen auf Samt ===================== */
{ let n, dots, ph, tt, opts, sc, lives, ans, rt = 0, fb = null;
const AREA = () => ({ x: 40, y: 130, w: K.W - 80, h: 260 });
const nr = () => { n = Math.min(40, 3 + Math.floor(sc / 2)); dots = []; const A = AREA(), w = A.w, h = A.h, cols = Math.ceil(Math.sqrt(n * w / h)), rows = Math.ceil(n / cols), cw = w / cols, ch = h / rows, r = Math.min(16, (Math.min(cw, ch) - 12) / 2), col = pick(JEWELS); shuffle(Array.from({ length: cols * rows }, (_, k) => k)).slice(0, n).forEach(k => dots.push({ x: A.x + (k % cols) * cw + cw / 2 + rf(-6, 6), y: A.y + Math.floor(k / cols) * ch + ch / 2 + rf(-6, 6), r, col: Math.random() < .5 ? col : pick(JEWELS), cut: pick(['round', 'round', 'hex', 'square']) })); ph = 'show'; tt = 1.1; rt = performance.now(); const s = new Set([n]); while (s.size < 4) { const v = n + rnd(5) - 2; if (v > 0) s.add(v); } opts = [...s].sort((a, b) => a - b); ans = n; };
const gemSpr = d => spr('cd:' + d.col + ':' + d.cut + ':' + Math.round(d.r), d.r * 2, d.r * 2, d.r * 1.2, () => L.gem(d.r, d.r, d.r, d.col, { cut: d.cut, sparkle: false }));
M.add({ id: 'countdots', start() { sc = 0; lives = 3; fb = null; FL.length = 0; nr(); },
  draw(now, dt) { table('velvet', { maxW: 760 }); const A = AREA();
    /* Juwelen-Schale */
    RAW(() => { const c = K.ctx; c.save(); c.fillStyle = 'rgba(20,4,8,.55)'; rr(c, A.x - 14, A.y - 16, A.w + 28, A.h + 32, 20); c.fill(); const g = c.createLinearGradient(0, A.y - 16, 0, A.y + 20); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; rr(c, A.x - 14, A.y - 16, A.w + 28, 40, 20); c.fill();
      c.strokeStyle = 'rgba(212,175,55,.55)'; c.lineWidth = 1.5; rr(c, A.x - 14.5, A.y - 16.5, A.w + 29, A.h + 33, 20); c.stroke(); c.restore(); });
    if (ph === 'show') { tt -= dt; if (tt <= 0) ph = 'ask';
      dots.forEach((d, k) => { const s = red() ? 1 : back((now - rt - k * 8) / 220); if (s > .01) blit(gemSpr(d), d.x - d.r, d.y - d.r, s); });
      tx('Zähle die Juwelen', K.W / 2, A.y + A.h + 46, 17, '#efe2c2', { w: 600, serif: true }); hud(sc + ' Runden', { lives, t: tt / 1.1 }); }
    else { /* Samttuch deckt die Schale ab */
      const lw = Math.round(A.w + 20), lh = Math.round(A.h + 14), e = spr('cd:lid', lw, lh + 10, 16, gc => { gc.save(); gc.shadowColor = 'rgba(0,0,0,.6)'; gc.shadowBlur = 16; gc.shadowOffsetY = 8; gc.fillStyle = '#2e0811'; rr(gc, 0, 6, lw, lh, 18); gc.fill(); gc.restore(); const vg = gc.createRadialGradient(lw * .4, lh * .3, 0, lw / 2, lh / 2, lw * .8); vg.addColorStop(0, '#8c2a3e'); vg.addColorStop(.6, '#5e1424'); vg.addColorStop(1, '#3a0a16'); gc.fillStyle = vg; rr(gc, 0, 0, lw, lh, 18); gc.fill(); gc.globalAlpha = .08; gc.strokeStyle = '#fff'; for (let k = 0; k < lw; k += 9) { gc.beginPath(); gc.moveTo(k, 0); gc.quadraticCurveTo(k + 14, lh / 2, k, lh); gc.stroke(); } gc.globalAlpha = 1; gc.strokeStyle = 'rgba(212,175,55,.7)'; gc.lineWidth = 2; rr(gc, 1, 1, lw - 2, lh - 2, 18); gc.stroke(); gc.strokeStyle = 'rgba(246,227,161,.6)'; gc.lineWidth = 1.5; gc.setLineDash([6, 5]); rr(gc, 10, 10, lw - 20, lh - 20, 12); gc.stroke(); gc.setLineDash([]); });
      blit(e, A.x - 10, A.y - 12); if (L) L.coin(K.W / 2, A.y + A.h / 2 - 4, 34, { label: '?' });
      const by = Math.max(A.y + A.h + 96, K.H * .6); tx('Wie viele Juwelen waren es?', K.W / 2, by - 58, 19, '#efe2c2', { w: 600, serif: true }); const fbOn = fb && now - fb.t < 260;
      grid4(opts.map(String), by, i => { const ok = opts[i] === ans; fb = { i, ok, t: performance.now() }; if (ok) { sc++; M.ok(); okFx(); } else { lives--; M.bad(); floatTxt('Es waren ' + ans, K.W / 2, by - 90, '#e0566a'); if (lives <= 0) { end(sc * 10, [sc + ' Runden']); return; } } nr(); },
        { size: 30, h: 72, each: i => ({ state: fbOn && fb.i === i ? (fb.ok ? 'ok' : 'bad') : null, serif: true, w: 700 }) });
      hud(sc + ' Runden', { lives }); }
    floaters(); } }); }
})();
