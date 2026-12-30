(() => {
const M = Mini, K = M.K, { rnd, pick, shuffle } = M, end = (s, l) => { if (!M.over()) REG.fin(s); M.end(s, l); }, rf = (a, b) => a + Math.random() * (b - a);
const PL = K.PAL, L = window.Lux3D;
const CN = [['Rot', PL.rubin], ['Gelb', PL.bernstein], ['Grün', PL.smaragd], ['Blau', PL.saphir]];

/* ===================== Regie: Rückmeldung bei jeder Berührung, Serien, Staub im Licht, Kulisse, Abschluss ===================== */
const REG = (() => {
  const X = K.fx, rm = () => !!X.reduced, c1 = v => v < 0 ? 0 : v > 1 ? 1 : v, N = () => performance.now(), rw = f => (window.__luxRaw ? window.__luxRaw(f) : f());
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.__off = 1; c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); rw(() => f(c.getContext('2d'), w, h)); return c; };
  const soft = (rgb, st) => mk(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); st.forEach(([p, a]) => r.addColorStop(p, `rgba(${rgb},${a})`)); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const DU = soft('255,236,190', [[0, 1], [.35, .5], [1, 0]]), BO = ['212,175,55', '198,47,72', '47,111,208'].map(c => soft(c, [[0, .5], [.7, .34], [.88, .5], [1, 0]]));
  const edge = rgb => mk(100, 180, (g, w, h) => [[0, 0, w * .3, 0], [w, 0, w * .7, 0], [0, 0, 0, h * .18], [0, h, 0, h * .82]].forEach(q => { const l = g.createLinearGradient(q[0], q[1], q[2], q[3]); l.addColorStop(0, `rgba(${rgb},.75)`); l.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
  const EG = edge('246,227,161'), ER = edge('198,47,72');
  const B = Array.from({ length: 8 }, (_, i) => ({ x: (i * .37 + .06) % 1, y: (i * .61 + .1) % 1, r: 18 + (i * 29) % 36, v: 3 + (i % 4) * 1.5, k: i % 3, z: .6 + (i % 3) * .5 }));
  const D = Array.from({ length: 14 }, (_, i) => ({ x: (i * .618) % 1, y: (i * .377) % 1, r: 1.8 + (i % 4) * .8, v: 7 + (i % 5) * 3, z: 1 + (i % 3) * .8 }));
  let run = 0, hT = -1e9, mT = -1e9, br = null, px = 0, py = 0, inD = false, fan = null, fk = '', kul = false; const r0 = window.Lux3D ? Lux3D.room : () => {};
  /* Kulisse: Art-déco-Fächer (gecacht) und unscharfe Lichter, beide mit leichter Parallaxe */
  const back = () => { const W = K.W, H = K.H, c = K.ctx, k = Math.round(W) + 'x' + Math.round(H), s = Math.min(1.5, K.scale || 1), t = rm() ? 0 : N() / 1000;
    if (fk !== k) { fk = k; fan = mk((W + 48) * s, (H + 48) * s, g => { g.scale(s, s); K.withCtx(g, () => { g.save(); g.scale((W + 48) / W, (H + 48) / H); r0(); g.restore(); }); const w = W + 48, h = H + 48, cx = w / 2, cy = h * 1.03, R = Math.hypot(w, h), n = 26; for (let i = 0; i < n; i++) { const a = Math.PI * (1 + i / n), b = Math.PI * (1 + (i + 1) / n); if (i % 2) { g.fillStyle = 'rgba(212,175,55,.035)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a, b); g.closePath(); g.fill(); } g.strokeStyle = 'rgba(212,175,55,.08)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + Math.cos(a) * h * .14, cy + Math.sin(a) * h * .14); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
      for (let i = 1; i < 7; i++) { g.strokeStyle = `rgba(246,227,161,${.11 - i * .012})`; g.beginPath(); g.arc(cx, cy, h * .14 * i, Math.PI, 2 * Math.PI); g.stroke(); g.strokeStyle = `rgba(212,175,55,${.07 - i * .008})`; g.beginPath(); g.arc(cx, cy, h * .14 * i + 5, Math.PI, 2 * Math.PI); g.stroke(); } }); }
    c.drawImage(fan, -24 - px * 14, -24 - py * 14, W + 48, H + 48);
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .13; for (const b of B) { const y = (((b.y * H - t * b.v) % (H + 120)) + H + 120) % (H + 120) - 60, x = b.x * W + Math.sin(t * .2 + b.y * 9) * 14 - px * 40 * b.z; c.drawImage(BO[b.k], x - b.r, y - b.r - py * 24 * b.z, b.r * 2, b.r * 2); } c.restore(); };
  if (window.Lux3D && Lux3D.room) Lux3D.room = () => { if (inD && (kul || K.land)) back(); else r0(); }; /* Raum + Fächer sind ein Bild: ein Vollbild-Zug weniger */
  /* Vordergrund: Staub im Licht, Randschein bei Treffer / Fehler */
  const after = (now, dt) => { const c = K.ctx, W = K.W, H = K.H, tx = K.ptr.x > -50 ? c1(K.ptr.x / W) - .5 : 0, ty = K.ptr.y > -50 ? c1(K.ptr.y / H) - .5 : 0, k = Math.min(1, dt * 3.5); px += (tx - px) * k; py += (ty - py) * k;
    c.save(); if (!rm()) { const t = now / 1000; c.globalCompositeOperation = 'lighter'; D.forEach((d, i) => { const y = (((d.y * H - t * d.v) % H) + H) % H, x = ((d.x * W + Math.sin(t * .35 + i) * 18 - px * 46 * d.z) % W + W) % W; c.globalAlpha = .12 + .14 * (.5 + .5 * Math.sin(t * 1.4 + i * 1.7)); c.drawImage(DU, x - d.r, y - d.r, d.r * 2, d.r * 2); }); c.globalCompositeOperation = 'source-over'; }
    const h = c1((now - hT) / 380), m = c1((now - mT) / 460); if (h < 1) { c.globalAlpha = .26 * (1 - h); c.drawImage(EG, 0, 0, W, H); } if (m < 1) { c.globalAlpha = .62 * (1 - m) * (1 - m); c.drawImage(ER, 0, 0, W, H); } c.restore(); };
  /* Serien-Schild: ab zwei Treffern in Folge, springt bei jedem Treffer, fällt beim Abreißen */
  const plq = {}; const badge = (t, x, y, sc, a, rot) => { const c = K.ctx, s = K.scale || 1, k = t + '@' + s; let p = plq[k]; if (!p) { if (Object.keys(plq).length > 60) for (const q in plq) delete plq[q]; p = plq[k] = mk(170 * s, 70 * s, g => { g.scale(s, s); K.withCtx(g, () => Lux3D.plate(20, 18, 130, 32, { r: 16, label: t, size: 15, serif: true })); }); }
    c.save(); c.globalAlpha = a; c.translate(x, y); if (rot) c.rotate(rot); c.scale(sc, sc); c.drawImage(p, -85, -34, 170, 70); c.restore(); };
  return { kul: v => { kul = v; }, c1, get run() { return run; }, get px() { return px; }, get py() { return py; }, get hT() { return hT; }, get mT() { return mT; },
    hit(q = 1) { run += q; hT = N(); const k = Math.pow(2, Math.min(run - 1, 12) / 12); K.beep(600 * k, 900 * k, .1, 'sine', .06); if (run > 1) K.beep(1200 * k, 1260 * k, .14, 'triangle', .02, .06); if (N() - K.ptr.t < 700) X.burst(K.ptr.x, K.ptr.y, { n: 8 + Math.min(10, run), speed: 120, life: 560, size: .75, gravity: 90, kinds: [1, 2] }); if (N() - K.ptr.t < 700 && X.shock) X.shock(K.ptr.x, K.ptr.y, { r: 54, ms: 340, w: 4 }); if (run > 4 && run % 5 === 0) { if (X.combo) X.combo('×' + run, K.W / 2, K.H * .5); if (X.punch) X.punch(.025, 220); } },
    miss() { if (run > 1) br = { n: run, t: N() }; run = 0; mT = N(); M.bad(); },
    serie(x, y) { if (!window.Lux3D) return; const n = N(); if (run > 1) badge('Serie ×' + run, x, y, rm() ? 1 : 1 + .22 * Math.sin(Math.PI * c1((n - hT) / 240)), 1, 0); else if (br && n - br.t < 420 && !rm()) { const u = (n - br.t) / 420; badge('Serie ×' + br.n, x + 14 * u, y + 90 * u * u, 1 - .2 * u, 1 - u, u * .5); } },
    fin(s) { if (s > 0) { [523, 659, 784, 1047].forEach((f, i) => K.beep(f, f * 1.01, .24, 'triangle', .05, .04 + i * .09)); const o = { n: 30, speed: 760, life: 1300, size: .95, gravity: 620, spread: .7 }; X.burst(K.W * .03, K.H * .95, Object.assign({}, o, { dir: -Math.PI / 2 + .32 })); X.burst(K.W * .97, K.H * .95, Object.assign({}, o, { dir: -Math.PI / 2 - .32 })); if (X.confetti) { X.confetti(K.W * .12, K.H * .8, { n: 26 }); X.confetti(K.W * .88, K.H * .8, { n: 26 }); } } else { K.beep(330, 220, .28, 'triangle', .05, .05); K.beep(262, 150, .42, 'triangle', .05, .22); } },
    add(o) { const s = o.start, d = o.draw, dn = o.down; o.start = function () { run = 0; br = null; hT = mT = -1e9; s.call(this); };
      o.draw = function (now, dt) { inD = true; kul = !!o.kul; try { d.call(this, now, dt); } finally { inD = false; } after(now, dt); };
      if (dn) o.down = function (m, e) { X.ripple(m.x, m.y, 24); K.beep(300, 240, .035, 'sine', .028); if (X.haptic) X.haptic(6); dn.call(this, m, e); }; M.add(o); } };
})();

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
const grid = n => { const { W, H } = K, s = Math.max(80, Math.min(W - (K.land ? 80 : 64), H - 230, 460)), c = s / n; return { n, s, c, x0: (W - s) / 2, y0: Math.max(110, (H - s) / 2 + 14) }; };
/* Vierer-Antwortraster (2×2) */
const grid4 = (labels, y0, fn, o = {}) => { const gap = 14, bw = Math.min(o.maxW || 210, (K.W - 64 - gap) / 2), bh = o.h || 70;
  labels.forEach((l, i) => pb(l, K.W / 2 + (i % 2 ? 1 : -1) * (bw / 2 + gap / 2), y0 + Math.floor(i / 2) * (bh + gap + 6), bw, bh, () => fn(i), Object.assign({ size: o.size || 22 }, o.each ? o.each(i) : {}))); };
/* Spieltisch */
const table = (mat, o = {}) => { const pad = o.pad || Math.max(10, Math.min(K.W, K.H) * .025), mw = o.maxW || 860, w = Math.min(K.W - 2 * pad, mw), y = o.y || 74;
  return L ? L.stage({ mat, x: (K.W - w) / 2, y, w, h: (o.h || K.H - y - pad - 10) }) : { x: 0, y, w: K.W, h: K.H - y }; };
/* HUD: Goldschild oben mittig mit optionaler Zeitleiste und Juwelen-Herzen */
const HL = { v: 3, t: -1e9 };
const hud = (text, o = {}) => { const c = K.ctx; c.font = font(17, 600); const tw = c.measureText(text).width, hw = o.lives != null ? 3 * 20 + 14 : 0, w = Math.min(Math.floor((K.W - 132) / 8) * 8, Math.ceil(Math.max(150, tw + 40 + hw) / 8) * 8), x = K.W / 2 - w / 2, y = 18, h = 40;
  if (L) blit(spr('hudp', w, h, 22, () => L.plate(0, 0, w, h, { r: 20 })), x, y); if (o.lives != null && o.lives !== HL.v) { if (o.lives < HL.v) HL.t = performance.now(); HL.v = o.lives; } tx(text, K.W / 2 - hw / 2, y + h / 2 + 1, fit(text, 17, w - 30 - hw, 600), '#f6e3a1', { w: 600 });
  if (o.lives != null && L) for (let i = 0; i < 3; i++) { const gx = x + w - 22 - (2 - i) * 20, on = i < o.lives, u = (performance.now() - HL.t) / 520, hs = k => spr('hrt' + k, 16, 16, 6, () => L.gem(8, 8, 7.5, k ? 'rubin' : '#5a5048', { cut: 'heart', shadow: false, sparkle: false })); blit(hs(on ? 1 : 0), gx - 8, y + h / 2 - 8, on && o.lives === 1 && !red() ? 1 + .12 * Math.sin(K.frameNow / 160) : 1, on ? 1 : .3); if (i === o.lives && u < 1 && !red()) blit(hs(1), gx - 8, y + h / 2 - 8 + 46 * u * u, 1 + 1.1 * Math.sin(Math.PI * Math.min(1, u * 1.4)), 1 - u); }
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

/* Schrift als Sprite (3D-Prägung nur einmal rechnen, Skalieren bleibt weich) */
const tx3c = (t, x, y, size, col, sc = 1, a = 1) => { size = Math.round(size); K.ctx.font = font(size, 700, true); const w = Math.ceil(K.ctx.measureText(t).width) + 8, h = Math.round(size * 1.3); blit(spr('t3:' + t + ':' + size + ':' + col, w, h, Math.round(size * .4), () => tx3(t, w / 2, h / 2, size, col)), x - w / 2, y - h / 2, sc, a); };
/* Aufteilung der Antwort-Spiele: Frage oben, große Tasten in Daumenhöhe */
const lay4 = () => K.land ? { pw: Math.min(K.W - 70, 480), ph: 156, cy: K.H * .31, bh: 74, by: K.H * .655 } : { pw: Math.min(K.W - 60, 460), ph: Math.min(196, K.H * .22), cy: K.H * .285, bh: Math.min(104, K.H * .118), by: K.H * .635 };
/* Fragekarte: neue Karte klappt auf, die alte fliegt weg (richtig: hinauf, falsch: kippt herunter) */
const PC = { cur: null, old: null, t: -1e9 };
const pcSet = (txt, col, ok) => { const t = performance.now(); if (PC.cur && ok != null) PC.old = { txt: PC.cur.txt, col: PC.cur.col, ok, t }; else PC.old = null; PC.cur = { txt, col }; PC.t = t; };
const pcard = (cx, cy, w, h, size) => { const n = performance.now(), c = K.ctx, face = q => { placard(-w / 2, -h / 2, w, h, 'onyx'); tx3c(q.txt, 0, -4, fit(q.txt, size, w - 64, 700, true), q.col); };
  const e = red() ? 1 : (n - PC.t) / 340, tl = red() ? 0 : REG.px; if (L) L.glow(cx, cy, w * .62, PC.cur.col, .1);
  c.save(); c.translate(cx, cy); c.transform(1, tl * .03, 0, 1, 0, 0); if (e < 1) { const s2 = .84 + .16 * back(e); c.scale(s2, s2 * Math.max(.05, Math.sin(REG.c1(e / .45) * Math.PI / 2))); } face(PC.cur); c.restore();
  if (PC.old) { const u = (n - PC.old.t) / 260, k = PC.old.ok; if (u >= 1) PC.old = null; else { c.save(); c.globalAlpha = 1 - u; c.translate(cx + (k ? 1 : -1) * u * u * 120, cy + (k ? -1 : 1) * u * u * (k ? 190 : 230)); c.rotate((k ? .12 : -.3) * u); c.scale(1 - .25 * u, 1 - .25 * u); K.ctx.globalAlpha = 1 - u; face(PC.old); c.restore(); } } };

/* ===================== Farbwort (Stroop) – Onyx-Tafel auf Samt ===================== */
{ let w, ink, sc, tm, qt = 0, fb = null;
const nw = ok => { w = rnd(4); ink = Math.random() < .75 ? (w + 1 + rnd(3)) % 4 : w; qt = performance.now(); pcSet(CN[w][0].toUpperCase(), CN[ink][1], ok); };
REG.add({ id: 'stroop', start() { sc = 0; tm = 30; fb = null; FL.length = 0; PC.cur = null; nw(); },
  draw(now, dt) { tm -= dt; table('velvet', { maxW: 640 }); const Y = lay4(), ty = Y.cy + Y.ph / 2 + 36;
    tx('Welche FARBE hat das Wort?', K.W / 2, ty, 17, '#efe2c2', { w: 600, serif: true }); REG.serie(K.W / 2, ty + 34); pcard(K.W / 2, Y.cy, Y.pw, Y.ph, 78);
    const fbOn = fb && now - fb.t < 260;
    grid4(CN.map(c => c[0]), Y.by, i => { const ok = i === ink; fb = { i, ok, t: performance.now() }; if (ok) { sc++; REG.hit(); okFx(); } else { tm -= 2; REG.miss(); floatTxt('−2 s', K.W / 2, 104, '#ff8fa0'); } nw(ok); },
      { size: 25, h: Y.bh, maxW: 230, each: i => ({ state: fbOn && fb.i === i ? (fb.ok ? 'ok' : 'bad') : null, serif: true, w: 700 }) });
    floaters(); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc + ' richtig', { t: tm / 30 }); if (tm <= 0) end(sc * 10, [sc + ' richtig']); } }); }

/* ===================== Kopfrechnen – Schiefertafel, Elfenbeintasten, Herzen ===================== */
{ let a, b, op, ans, opts, sc, lives, qt = 0, fb = null;
const nq = okd => { const r = 6 + Math.floor(sc / 3) * 3; op = pick(['+', '-', '×']); a = 2 + rnd(r + 4); b = 2 + rnd(op === '×' ? Math.min(9, r) : r + 4); if (op === '-' && b > a) [a, b] = [b, a]; ans = op === '+' ? a + b : op === '-' ? a - b : a * b; const s = new Set([ans]); while (s.size < 4) { const d = pick([-3, -2, -1, 1, 2, 3, 10, -10]); if (ans + d >= 0) s.add(ans + d); } opts = [...s].sort(() => Math.random() - .5); qt = performance.now(); pcSet(a + ' ' + (op === '-' ? '−' : op) + ' ' + b, J.gold, okd); };
REG.add({ id: 'mathrush', start() { sc = 0; lives = 3; fb = null; FL.length = 0; PC.cur = null; nq(); },
  draw(now) { table('navy', { maxW: 640 }); const Y = lay4(), ty = Y.cy + Y.ph / 2 + 36;
    tx('= ?', K.W / 2, ty, 26, '#efe2c2', { w: 600, serif: true }); REG.serie(K.W / 2, ty + 36); pcard(K.W / 2, Y.cy, Y.pw, Y.ph, 76);
    const fbOn = fb && now - fb.t < 260;
    grid4(opts.map(String), Y.by, i => { const ok = opts[i] === ans; fb = { i, ok, t: performance.now() }; if (ok) { sc++; REG.hit(); okFx(); } else { lives--; REG.miss(); floatTxt(PC.cur.txt + ' = ' + ans, K.W / 2, Y.by - Y.bh / 2 - 26, '#ff8fa0'); if (lives <= 0) { end(sc * 10, [sc + ' richtig']); return; } } nq(ok); },
      { size: 34, h: Y.bh, maxW: 230, each: i => ({ state: fbOn && fb.i === i ? (fb.ok ? 'ok' : 'bad') : null, serif: true, w: 700 }) });
    floaters(); hud(sc + ' richtig', { lives }); } }); }

/* ===================== Anders – Kristallkacheln, eine weicht ab ===================== */
{ let n, sc, tm, odd, hue, dl, rt = 0, bad = -1, bt = 0;
const HUES = [352, 30, 48, 150, 185, 216, 268];
const hsl = (h, s, l) => { s /= 100; l /= 100; const k = q => (q + h / 30) % 12, A = s * Math.min(l, 1 - l), f = q => l - A * Math.max(-1, Math.min(k(q) - 3, 9 - k(q), 1)); const t = v => Math.round(v * 255).toString(16).padStart(2, '0'); return '#' + t(f(0)) + t(f(8)) + t(f(4)); };
let gh = null; const nr = () => { n = Math.min(7, 2 + Math.floor(sc / 3)); odd = rnd(n * n); hue = pick(HUES); dl = Math.max(4, 22 - sc * .9); rt = performance.now(); };
REG.add({ id: 'odd', start() { sc = 0; tm = 30; bad = -1; gh = null; FL.length = 0; nr(); },
  draw(now, dt) { tm -= dt; table('onyx', { maxW: 620 }); const g = grid(n), pad = Math.max(5, g.c * .09), c0 = hsl(hue, 52, 46), c1 = hsl(hue, 52, 46 + dl);
    const tw = Math.round(g.c - pad), d = Math.round(Math.max(3, Math.min(9, tw * .1))), th = tw - d;
    RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, g.x0 - 10, g.y0 - 10, g.s + 20, g.s + 20, 18); c.fill(); c.strokeStyle = 'rgba(212,175,55,.35)'; c.lineWidth = 1; rr(c, g.x0 - 10.5, g.y0 - 10.5, g.s + 21, g.s + 21, 18); c.stroke(); });
    const hv = K.ptr.on ? M.cell(K.ptr, g) : -1;
    for (let i = 0; i < n * n; i++) { const cx = i % n, cy = Math.floor(i / n), x = g.x0 + cx * g.c + pad / 2, y = g.y0 + cy * g.c + pad / 2, col = i === odd ? c1 : c0;
      const e = spr('odd:' + col + ':' + d, tw, th, 8, () => L && L.block(0, 0, tw, th, col, { depth: d, r: Math.min(12, tw * .16) }));
      const s = red() ? 1 : .6 + .4 * back((now - rt - (cx + cy) * 35) / 300), lift = i === hv ? 3 : 0;
      blit(e, x + (i === bad && now < bt ? shakeX(bt - 380) : 0), y - lift, Math.max(.01, s)); }
    if (gh && !red()) { const u = (now - gh.t) / 420; if (u >= 1) gh = null; else blit(gh.e, gh.x, gh.y - 60 * easeOut(u), 1 + .35 * u, 1 - u * u); }
    this.g = g; const oy = g.y0 + g.s + 40; tx('Eine Kachel ist anders', K.W / 2, g.y0 - 34, 17, '#efe2c2', { w: 600, serif: true }); REG.serie(K.W / 2, oy); floaters(); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc + ' gefunden', { t: tm / 30 }); if (tm <= 0) end(sc * 10, [sc + ' gefunden']); },
  down(m) { const i = M.cell(m, this.g); if (i < 0) return; if (i === odd) { const g = this.g, pad = Math.max(5, g.c * .09), tw = Math.round(g.c - pad), d = Math.round(Math.max(3, Math.min(9, tw * .1))), c1 = hsl(hue, 52, 46 + dl); gh = { e: spr('odd:' + c1 + ':' + d, tw, tw - d, 8, () => L && L.block(0, 0, tw, tw - d, c1, { depth: d, r: Math.min(12, tw * .16) })), x: g.x0 + (i % n) * g.c + pad / 2, y: g.y0 + Math.floor(i / n) * g.c + pad / 2, t: performance.now() }; sc++; REG.hit(); okFx(); nr(); } else { tm -= 2; REG.miss(); bad = i; bt = performance.now() + 380; floatTxt('−2 s', m.x, m.y - 20, '#e0566a'); } } }); }

/* ===================== Zahlentabelle (Schulte) – Elfenbeinsteine auf Nussholz ===================== */
{ let nums, nx, t0, bad, gone, bt0 = 0, tr = null;
REG.add({ id: 'schulte', start() { nums = M.shuffle(Array.from({ length: 16 }, (_, i) => i + 1)); nx = 1; t0 = 0; bad = -1; gone = {}; tr = null; bt0 = performance.now(); FL.length = 0; },
  draw(now) { table('walnut', { maxW: 620 }); const g = grid(4); this.g = g; const p = Math.max(5, g.c * .07), tw = Math.round(g.c - p), d = Math.round(Math.max(4, Math.min(10, tw * .09))), th = tw - d, hv = K.ptr.on ? M.cell(K.ptr, g) : -1;
    RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(20,10,4,.45)'; rr(c, g.x0 - 10, g.y0 - 10, g.s + 20, g.s + 20, 16); c.fill(); c.strokeStyle = 'rgba(212,175,55,.45)'; c.lineWidth = 1.2; rr(c, g.x0 - 10.5, g.y0 - 10.5, g.s + 21, g.s + 21, 16); c.stroke(); });
    for (let i = 0; i < 16; i++) { const x = g.x0 + (i % 4) * g.c + p / 2, y = g.y0 + Math.floor(i / 4) * g.c + p / 2, v = nums[i];
      if (v < nx) { const ga = (now - (gone[i] || 0)) / 260; RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(10,5,2,.5)'; rr(c, x + 3, y + 3, tw - 6, th + d - 6, 10); c.fill(); c.strokeStyle = 'rgba(212,175,55,.25)'; c.lineWidth = 1; rr(c, x + 3.5, y + 3.5, tw - 7, th + d - 7, 10); c.stroke(); });
        if (ga < 1 && !red()) blit(spr('sch:ok:' + d, tw, th, 8, () => L.block(0, 0, tw, th, J.smaragd, { depth: d, r: 12 })), x, y - 30 * easeOut(ga), 1 + .15 * ga, 1 - ga); continue; }
      const isBad = i === bad, e = spr('sch:' + (isBad ? 'bad' : 'iv') + ':' + d, tw, th, 8, () => L.block(0, 0, tw, th, isBad ? J.rubin : '#efe3c4', { depth: d, r: 12 })), lift = i === hv ? 3 : 0, ox = isBad ? shakeX(this.bt - 300, 300, 6) : 0;
      const en = red() ? 1 : (now - bt0 - (i % 4 + Math.floor(i / 4)) * 42) / 340, dy = en >= 1 ? 0 : (1 - back(en)) * -70; if (en <= 0) continue; blit(e, x + ox, y - lift + dy, 1, REG.c1(en * 2)); tx(v, x + ox + tw / 2, y - lift + dy + th / 2 + 2, Math.min(40, th * .46), isBad ? '#fff8e6' : '#3a2a14', { w: 700, serif: true }); }
    if (tr && !red()) { const u = (now - tr.t) / 380; if (u >= 1) tr = null; else if (L) { const c = K.ctx; c.save(); c.globalAlpha = 1 - u; const q = easeOut(u * 1.6); L.beam(tr.a[0] + (tr.b[0] - tr.a[0]) * q * .6, tr.a[1] + (tr.b[1] - tr.a[1]) * q * .6, tr.b[0], tr.b[1], J.goldL, 3); c.restore(); } }
    { const bw = g.s, by = g.y0 + g.s + 30; RAW(() => { const c = K.ctx; for (let i = 0; i < 16; i++) { const w = bw / 16 - 4, x = g.x0 + i * bw / 16 + 2, on = i < nx - 1; c.fillStyle = on ? J.gold : 'rgba(0,0,0,.4)'; rr(c, x, by - (i === nx - 2 && !red() ? 3 * Math.max(0, 1 - (now - REG.hT) / 220) : 0), w, 7, 3.5); c.fill(); } }); }
    if (bad >= 0 && now > this.bt) bad = -1; const el = t0 ? (performance.now() - t0) / 1000 : 0; floaters(); hud('Suche ' + Math.min(nx, 16) + '  ·  ' + el.toFixed(1) + ' s');
    if (!t0) tx('Tippe die Zahlen von 1 bis 16 der Reihe nach', K.W / 2, Math.min(K.H - 30, g.y0 + g.s + 66), 15, '#e8d8b0', { w: 500 }); },
  down(m) { const i = M.cell(m, this.g); if (i < 0) return; if (!t0) t0 = performance.now(); if (nums[i] < nx) return; if (nums[i] === nx) { const g = this.g, ct = k => [g.x0 + (k % 4 + .5) * g.c, g.y0 + (Math.floor(k / 4) + .5) * g.c]; if (nx > 1) tr = { a: ct(nums.indexOf(nx - 1)), b: ct(i), t: performance.now() }; nx++; gone[i] = performance.now(); REG.hit(); if (nx > 16) { const s = (performance.now() - t0) / 1000; end(Math.max(10, 1000 - s * 25), [s.toFixed(1) + ' Sekunden']); } } else { bad = i; this.bt = performance.now() + 300; REG.miss(); } } }); }

/* ===================== Muster – leuchtende Kristallkacheln ===================== */
{ let n, lit, ph, tt, tt0, sel, lv, g, rid = 0, rt = 0, st = {};
const nr = () => { n = lv < 3 ? 3 : lv < 7 ? 4 : 5; const k = Math.min(n * n - 2, 2 + Math.floor(lv * .7) + 1); lit = new Set(); while (lit.size < k) lit.add(rnd(n * n)); sel = new Set(); ph = 'show'; tt = tt0 = 1.2 + k * .15; rt = performance.now(); st = {}; };
const crystal = (kind, w, h, d) => spr('mg:' + kind + ':' + d, w, h, 16, gc => { const col = { off: '#26303f', lit: J.tuerkis, sel: '#7fd6e0', ok: J.smaragd, bad: J.rubin }[kind];
  if (kind !== 'off') { const gg = gc.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * .85); gg.addColorStop(0, sh(col, 1.2, .55)); gg.addColorStop(1, sh(col, 1, 0)); gc.fillStyle = gg; gc.fillRect(-16, -16, w + 32, h + 32); }
  L.block(0, 0, w, h, col, { depth: d, r: Math.min(12, w * .14) });
  gc.save(); rr(gc, 0, 0, w, h, Math.min(12, w * .14)); gc.clip(); gc.globalAlpha = kind === 'off' ? .12 : .3; gc.strokeStyle = '#fff'; gc.lineWidth = 1; gc.beginPath(); gc.moveTo(0, h * .7); gc.lineTo(w * .7, 0); gc.moveTo(w * .3, h); gc.lineTo(w, h * .3); gc.stroke(); gc.restore(); });
REG.add({ id: 'memgrid', start() { lv = 0; rid++; FL.length = 0; nr(); },
  draw(now, dt) { table('navy', { maxW: 620 }); g = grid(n); if (ph === 'show') { tt -= dt; if (tt <= 0) ph = 'in'; } if (ph === 'ok') { tt -= dt; if (tt <= 0) { lv++; nr(); } }
    const p = Math.max(6, g.c * .08), tw = Math.round(g.c - p), d = Math.round(Math.max(4, Math.min(10, tw * .1))), th = tw - d;
    RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, g.x0 - 10, g.y0 - 10, g.s + 20, g.s + 20, 18); c.fill(); c.strokeStyle = 'rgba(212,175,55,.4)'; c.lineWidth = 1; rr(c, g.x0 - 10.5, g.y0 - 10.5, g.s + 21, g.s + 21, 18); c.stroke(); });
    for (let i = 0; i < n * n; i++) { const cx = i % n, cy = Math.floor(i / n), x = g.x0 + cx * g.c + p / 2, y = g.y0 + cy * g.c + p / 2, on = ph === 'show' ? lit.has(i) : sel.has(i), bad2 = ph === 'bad' && lit.has(i) && !sel.has(i), wrong = ph === 'bad' && sel.has(i) && !lit.has(i);
      const kind = bad2 || wrong ? 'bad' : on ? (ph === 'ok' ? 'ok' : ph === 'show' ? 'lit' : 'sel') : 'off', s = red() ? 1 : .6 + .4 * back((now - rt - (cx + cy) * 40) / 320);
      const wv = ph === 'ok' && !red() ? Math.max(0, Math.sin(REG.c1((.6 - tt) * 2.6 - (cx + cy) * .12) * Math.PI)) : 0, ts = st[i] ? (red() ? 1 : 1 + .08 * Math.sin(Math.min(1, (now - st[i]) / 200) * Math.PI)) : 1;
      blit(crystal(kind, tw, th, d), x, y - (on && !red() && ph === 'show' ? 2 + Math.sin(now / 200 + i) * 1.5 : 0) - wv * 14 + (wrong ? 0 : 0), Math.max(.01, s * ts * (1 + wv * .06))); }
    const ly = g.y0 + g.s + 34; if (ph === 'show' || ph === 'in') { const lab = ph === 'show' ? 'Merken' : 'Nachbauen', w = 170; if (L) L.plate(K.W / 2 - w / 2, ly - 17, w, 34, { r: 17 }); tx(lab, K.W / 2, ly + 1, 17, '#f6e3a1', { w: 600, serif: true });
      if (ph === 'in' && L) { const k = lit.size, sp = Math.min(22, (K.W - 90) / k); for (let i = 0; i < k; i++) blit(spr('mgp' + (i < sel.size ? 1 : 0), 14, 14, 6, () => L.gem(7, 7, 6.5, i < sel.size ? J.tuerkis : '#2c3442', { cut: 'round', shadow: false, sparkle: false })), K.W / 2 + (i - (k - 1) / 2) * sp - 7, ly + 30, i === sel.size - 1 && !red() ? 1 + .7 * Math.max(0, 1 - (now - (this.lt || 0)) / 200) : 1); } }
    floaters(); hud('Stufe ' + (lv + 1), ph === 'show' ? { t: tt / tt0 } : {}); },
  down(m) { if (ph !== 'in') return; const i = M.cell(m, g); if (i < 0 || sel.has(i)) return; sel.add(i); this.lt = st[i] = performance.now(); if (!lit.has(i)) { ph = 'bad'; REG.miss(); const l0 = lv, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(l0 * 10, ['Stufe ' + (l0 + 1)]); }, 900); } else { const q = Math.pow(2, sel.size / 12); M.beep(480 * q, 600 * q, .07); K.fx.burst(m.x, m.y, { n: 5, speed: 80, life: 420, size: .6, gravity: 50 }); if (sel.size === lit.size) { ph = 'ok'; tt = .6; REG.hit(); okFx('Stufe ' + (lv + 2)); } } } }); }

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
{ let word, sc, tm, typed, scr, shake, wt = 0, lt = 0, gw = null, fly = [];
const nw = () => { word = pick(M.words); do { scr = shuffle([...word]).join(''); } while (scr === word); typed = ''; fly = []; wt = performance.now(); };
const win = () => { sc++; REG.hit(); gw = { w: word, t: performance.now() }; K.fx.burst(K.W / 2, K.H * .36, { n: 18, speed: 200, w: word.length * 40, h: 10 }); floatTxt('+1', K.W / 2, K.H * .3, '#3cc489'); nw(); };
const key = k => { if (k === 'BACK') typed = typed.slice(0, -1); else if (k === 'ENTER') { if (typed === word) win(); else { shake = .3; REG.miss(); typed = ''; } } else if (k.length === 1 && typed.length < word.length) { const u = new Array(word.length).fill(false); for (const c of typed) { const j = [...scr].findIndex((q, z) => !u[z] && q === c); if (j >= 0) u[j] = true; } fly[typed.length] = [...scr].findIndex((q, z) => !u[z] && q === k); typed += k; lt = performance.now(); M.beep(420 + typed.length * 45, 470 + typed.length * 45, .05); if (typed.length === word.length) { if (typed === word) win(); else { shake = .3; REG.miss(); typed = ''; } } } };
REG.add({ id: 'scramble', typing: true, start() { sc = 0; tm = 60; shake = 0; gw = null; FL.length = 0; nw(); },
  draw(now, dt) { tm -= dt; shake = Math.max(0, shake - dt); const S = table('walnut', { maxW: 720, pad: 6 }); const n = word.length, w = Math.round(Math.min(K.land ? 48 : 54, (K.W - 52) / n - 6)), ox = Math.sin(now / 25) * shake * 20;
    /* gemischte Steine (antippbar) */
    const used = new Array(n).fill(false); for (const ch of typed) { const j = [...scr].findIndex((c, k) => !used[k] && c === ch); if (j >= 0) used[j] = true; }
    const sy = K.H * (K.land ? .2 : .215); tx('Welches Wort ist das?', K.W / 2, sy - w / 2 - 30, 17, '#efe2c2', { w: 600, serif: true }); [...scr].forEach((ch, i) => { const x = K.W / 2 + (i - (n - 1) / 2) * (w + 6), s = red() ? 1 : back((now - wt - i * 45) / 300), yy = sy + (1 - s) * -30;
      if (used[i]) { RAW(() => { const c = K.ctx; c.fillStyle = 'rgba(15,8,3,.45)'; rr(c, x - w / 2, yy - w / 2, w, w, 7); c.fill(); }); return; }
      pb(ch, x, yy, w, w, () => key(ch), { size: w * .5, serif: true, w: 700, corner: PTS[ch] || 1, r: 7, d: Math.max(4, Math.round(w * .12)) }); });
    /* Holzbank mit eingesetzten Steinen */
    const rw = n * (w + 6) + 22, ry = K.H * (K.land ? .32 : .34), rh = w * 1.2 + 14; REG.serie(K.W / 2, ry + rh + (K.land ? 74 : 92)); rack(K.W / 2 - rw / 2 + ox, ry - 4, rw, rh);
    for (let i = 0; i < n; i++) { const x = K.W / 2 + (i - (n - 1) / 2) * (w + 6) + ox, ch = typed[i];
      if (ch) { const sc2 = i === typed.length - 1 && !red() ? .8 + .2 * back((now - lt) / 220) : 1; const e = spr('rt', w, w, 6, () => L.block(0, 0, w, w - 4, '#efe3c4', { depth: 4, r: 7 }));
        const fi = i === typed.length - 1 && fly[i] >= 0 && !red() ? 1 - easeOut((now - lt) / 190) : 0, fx0 = fi ? (K.W / 2 + (fly[i] - (n - 1) / 2) * (w + 6) - x) * fi : 0, fy0 = fi ? (sy - w / 2 - ry - 2) * fi - Math.sin(fi * Math.PI) * 18 : 0; blit(e, x - w / 2 + fx0, ry + 2 + fy0, sc2); tx(ch, x + fx0, ry + 2 + fy0 + w * .46, w * .5 * sc2, '#3a2a14', { w: 700, serif: true }); }
      else RAW(() => { const c = K.ctx; c.strokeStyle = 'rgba(246,227,161,.35)'; c.setLineDash([4, 4]); c.lineWidth = 1.2; rr(c, x - w / 2 + 2, ry + 4, w - 4, w - 4, 6); c.stroke(); c.setLineDash([]); }); }
    if (gw) { const u = (now - gw.t) / 620; if (u >= 1 || red()) gw = null; else { const m = gw.w.length, w2 = Math.min(48, (K.W - 52) / m - 6); [...gw.w].forEach((ch, i) => { const v = REG.c1(u * 1.5 - i * .05), x = K.W / 2 + (i - (m - 1) / 2) * (w2 + 6), y = ry + 2 - 90 * v * v - 14 * Math.sin(Math.PI * REG.c1(u * 3 - i * .18)), e = spr('rtg', w2, w2, 6, () => L.block(0, 0, w2, w2 - 4, J.gold, { depth: 4, r: 7 })); blit(e, x - w2 / 2, y, 1, 1 - v); tx(ch, x, y + w2 * .46, w2 * .5, '#1a1408', { w: 700, serif: true, a: 1 - v }); }); } }
    pb('Überspringen  −5 s', K.W / 2, ry + rh + 36, 214, 46, () => { tm -= 5; nw(); }, { tone: 'onyx', size: 14 });
    kb3(S.y + S.h - kbDim().h - 4, null, key, true); floaters(); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc + ' Wörter', { t: tm / 60 }); if (tm <= 0) end(sc * 10, [sc + ' Wörter']); },
  key(e) { if (e.key === 'Backspace') key('BACK'); else if (e.key === 'Enter') { if (typed === word) win(); else { shake = .3; REG.miss(); typed = ''; } } else if (/^[a-zA-ZäöüÄÖÜ]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

/* ===================== Galgenraten – Holzgerüst, Goldseil, Wendesteine ===================== */
{ let word, got, miss, sc, st, rid = 0, rev = {}, lostT = 0, gw = null, mt = -1e9;
const nw = () => { word = pick(M.words); got = new Set(); miss = 0; rev = {}; };
const key = k => { if (st === 'lost' || st === 'won' || k.length !== 1 || got.has(k)) return; got.add(k); rev[k] = performance.now(); if (!word.includes(k)) { miss++; mt = performance.now(); REG.miss(); if (miss >= 7) { st = 'lost'; lostT = performance.now(); const s = sc, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(s * 10, ['Gesucht: ' + word]); }, 900); } } else { M.beep(600, 700, .05); if ([...word].every(c => got.has(c))) { sc++; REG.hit(); gw = { w: word, t: performance.now() }; K.fx.burst(K.W / 2, K.H * .46, { n: 22, speed: 220, w: 200, h: 10 }); floatTxt('+1 Wort', K.W / 2, K.H * .35, '#3cc489'); if (sc >= 5) { st = 'won'; const s = sc, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(s * 10, ['5 Wörter gelöst!']); }, 600); } else nw(); } } };
const limb = (c, x0, y0, x1, y1, w) => { c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = w + 2; c.beginPath(); c.moveTo(x0 + 2, y0 + 3); c.lineTo(x1 + 2, y1 + 3); c.stroke();
  c.strokeStyle = '#cdbd98'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.strokeStyle = '#fbf3df'; c.lineWidth = w * .4; c.beginPath(); c.moveTo(x0 - w * .15, y0 - w * .15); c.lineTo(x1 - w * .15, y1 - w * .15); c.stroke(); };
REG.add({ id: 'hangman', typing: true, start() { sc = 0; st = ''; gw = null; mt = -1e9; rid++; FL.length = 0; nw(); },
  draw(now) { const S = table('onyx', { maxW: 720, pad: 6 }), kbY = S.y + S.h - kbDim().h - 4; const cx = K.W / 2, wl = Math.round(Math.min(44, (K.W - 30) / word.length - 4)), gs = Math.max(.9, Math.min(1.6, (kbY - 100 - 90) / 150, (cx - S.x - 16) / 130)), U = v => v * gs, y0 = Math.max(100, 100 + (kbY - 100 - (U(178) + wl * 1.2)) / 2), px = cx - U(90), fy = y0 + U(150), bw = Math.max(8, U(9));
    /* Gerüst (extrudierte Nussholzbalken) */
    const wood = '#7a4b27';
    RAW(() => { const c = K.ctx, hx = px + U(60); c.save(); c.strokeStyle = 'rgba(212,175,55,.16)'; c.lineWidth = 1.5; c.setLineDash([5, 6]); c.lineCap = 'round'; c.beginPath(); c.moveTo(px, fy); c.lineTo(px, y0); c.lineTo(hx, y0); c.lineTo(hx, y0 + U(20)); c.moveTo(hx + U(14), y0 + U(34)); c.arc(hx, y0 + U(34), U(14), 0, TAU); c.moveTo(hx, y0 + U(48)); c.lineTo(hx, y0 + U(98)); c.moveTo(hx - U(18), y0 + U(84)); c.lineTo(hx, y0 + U(60)); c.lineTo(hx + U(18), y0 + U(84)); c.moveTo(hx - U(16), y0 + U(128)); c.lineTo(hx, y0 + U(98)); c.lineTo(hx + U(16), y0 + U(128)); c.stroke(); c.restore(); });
    L.block(px - U(40), fy - bw / 2, U(80), bw, wood, { depth: 5, r: 3 });
    if (miss > 0) L.block(px - bw / 2, y0, bw, fy - y0, wood, { depth: 5, r: 3 });
    if (miss > 1) L.block(px - bw / 2, y0 - bw / 2, U(60) + bw, bw, wood, { depth: 5, r: 3 });
    if (miss > 2) RAW(() => { const c = K.ctx, g = c.createLinearGradient(px + U(60) - 2, 0, px + U(60) + 2, 0); g.addColorStop(0, '#f6e3a1'); g.addColorStop(1, '#9c7a24'); c.fillStyle = g; c.fillRect(px + U(60) - 1.6, y0, 3.2, U(20)); });
    RAW(() => { const c = K.ctx, hx = px + U(60), mk = REG.c1((now - mt) / 700), sw = red() ? 0 : Math.sin(now / 700) * .03 * Math.min(miss, 7) + Math.sin(mk * 14) * .16 * (1 - mk) * (miss > 2 ? 1 : 0); c.save(); c.translate(hx, y0 + U(20)); c.rotate(sw); c.translate(-hx, -(y0 + U(20)));
      const lw = Math.max(4, U(5)); if (miss > 4) limb(c, hx, y0 + U(48), hx, y0 + U(98), lw); if (miss > 5) { limb(c, hx, y0 + U(60), hx - U(18), y0 + U(84), lw); limb(c, hx, y0 + U(60), hx + U(18), y0 + U(84), lw); } if (miss > 6) { limb(c, hx, y0 + U(98), hx - U(16), y0 + U(128), lw); limb(c, hx, y0 + U(98), hx + U(16), y0 + U(128), lw); }
      if (miss > 3) L.sphere(hx, y0 + U(34), U(14), '#e9dcbc', { shadow: false }); c.restore(); });
    /* Fehleranzeige als 7 Juwelen */
    const gx = cx + U(40); for (let i = 0; i < 7; i++) { const on = i < miss, e = spr('hmg' + (on ? 1 : 0), 18, 18, 8, () => L.gem(9, 9, 9, on ? J.rubin : '#3a342c', { cut: 'round', sparkle: false, shadow: on })); blit(e, gx + (i % 4) * 26 - 9, y0 + U(40) + Math.floor(i / 4) * 30 - 9, i === miss - 1 && !red() ? 1 + .9 * Math.max(0, 1 - (now - mt) / 260) : 1); }
    tx('Fehler', gx + 39, y0 + U(40) - 26, 13, '#c9bea5', { w: 600 }); REG.serie(gx + 39, y0 + U(40) + 72);
    /* Wort als Wendesteine */
    const n = word.length, w = Math.round(Math.min(44, (K.W - 30) / n - 4)), ty = fy + U(28);
    [...word].forEach((c, i) => { const x = cx + (i - (n - 1) / 2) * (w + 4), show = got.has(c) || st === 'lost', t0 = got.has(c) ? rev[c] : lostT, f = show ? (red() ? 1 : Math.min(1, (now - t0) / 320)) : 0, sx = Math.max(.02, Math.abs(Math.cos(f * Math.PI))), face = f >= .5;
      const kind = face ? (st === 'lost' && !got.has(c) ? 'bad' : 'iv') : 'back', e = spr('hm:' + kind, w, Math.round(w * 1.2), 6, () => L.block(0, 0, w, Math.round(w * 1.2) - 4, kind === 'iv' ? '#efe3c4' : kind === 'bad' ? J.rubin : '#2c2720', { depth: 4, r: 6 }));
      RAW(() => { const c2 = K.ctx; c2.save(); c2.translate(x, ty + w * .6); c2.scale(sx, 1); c2.translate(-x, -(ty + w * .6)); blit(e, x - w / 2, ty);
        if (face) tx(c, x, ty + w * .55, w * .62, kind === 'bad' ? '#fff8e6' : '#3a2a14', { w: 700, serif: true }); else tx('·', x, ty + w * .5, w * .5, 'rgba(212,175,55,.6)', { w: 700 }); c2.restore(); }); });
    if (gw) { const u = (now - gw.t) / 760; if (u >= 1 || red()) gw = null; else { const m = gw.w.length, w2 = Math.min(44, (K.W - 30) / m - 4); [...gw.w].forEach((ch, i) => { const v = REG.c1(u * 1.4 - i * .04), x = cx + (i - (m - 1) / 2) * (w2 + 4), y = ty - 120 * v * v - 16 * Math.sin(Math.PI * REG.c1(u * 3 - i * .16)), e = spr('hmw', w2, Math.round(w2 * 1.2), 6, () => L.block(0, 0, w2, Math.round(w2 * 1.2) - 4, J.gold, { depth: 4, r: 6 })); blit(e, x - w2 / 2, y, 1, 1 - v); tx(ch, x, y + w2 * .55, w2 * .62, '#1a1408', { w: 700, serif: true, a: 1 - v }); }); } }
    const stt = {}; got.forEach(c => stt[c] = word.includes(c) ? 'ok' : 'dim'); kb3(kbY, stt, key, false); floaters(); hud(sc + ' / 5 Wörter  ·  Fehler ' + miss + '/7'); },
  key(e) { if (/^[a-zA-Z]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

/* ===================== Größer als – zwei Elfenbeintafeln und eine goldene Waage ===================== */
{ let Lq, Rq, sc, lives, last = null, qt = 0, tilt = 0;
const ex = () => { const t = rnd(3); if (t === 0) { const a = 2 + rnd(9), b = 2 + rnd(9); return { s: a + '×' + b, v: a * b }; } if (t === 1) { const a = 10 + rnd(60), b = 10 + rnd(60); return { s: a + '+' + b, v: a + b }; } let a = 30 + rnd(70), b = 5 + rnd(40); if (b > a) [a, b] = [b, a]; return { s: a + '−' + b, v: a - b }; };
const nq = () => { do { Lq = ex(); Rq = ex(); } while (Lq.v === Rq.v); qt = performance.now(); };
const pickf = s => { const big = Lq.v > Rq.v ? 0 : 1, ok = s === big; last = { s, ok, big, lv: Lq.v, rv: Rq.v, t: performance.now() }; if (ok) { sc++; REG.hit(); okFx(); } else { lives--; REG.miss(); if (lives <= 0) { end(sc * 10, [sc + ' richtig']); return; } } nq(); };
REG.add({ id: 'compare', start() { sc = 0; lives = 3; last = null; tilt = 0; FL.length = 0; nq(); },
  draw(now, dt) { table('velvet', { maxW: 640 }); const h = (K.H - 200) / 2, w = Math.min((K.W - 78) / 2, 210), bh = Math.min(K.land ? 220 : 250, h * 1.3), cy = K.H * (K.land ? .45 : .4);
    const ty = cy - bh / 2 - (K.land ? 34 : 74), eng = !K.land && ty < 108; tx('Welcher Wert ist größer?', K.W / 2, eng ? cy - bh / 2 - 26 : ty, 19, '#efe2c2', { w: 600, serif: true }); if (!eng) REG.serie(K.W / 2, K.land ? K.H - 48 : cy - bh / 2 - 38);
    const recent = last && now - last.t < 900, c0 = K.ctx;
    [[Lq, -1], [Rq, 1]].forEach(([e, sd]) => { const x = K.W / 2 + sd * (w / 2 + 9), si = sd < 0 ? 0 : 1, state = recent && now - last.t < 300 ? (si === last.s ? (last.ok ? 'ok' : 'bad') : null) : null, u = red() ? 1 : (now - qt) / 360, k = u >= 1 ? 1 : .86 + .14 * back(u), off = u >= 1 ? 0 : (1 - easeOut(u)) * 34 * sd;
      c0.save(); c0.translate(x + off, cy); c0.scale(k, k); c0.translate(-x, -cy); pb(e.s, x, cy, w, bh, () => pickf(si), { size: 44, serif: true, w: 700, state, d: 14, r: 20 }); c0.restore(); });
    /* Medaillon zwischen den Tafeln */
    const mt = recent ? (last.big === 0 ? '>' : '<') : '?'; if (L) L.coin(K.W / 2, cy - 4, 22, { label: mt, shadow: true });
    /* goldene Balkenwaage: neigt sich nach jeder Antwort zur schwereren Seite */
    const target = recent ? (last.big === 0 ? 1 : -1) * -.16 : 0; tilt += (target - tilt) * Math.min(1, dt * (red() ? 60 : 8));
    const py = Math.min(K.H - 110, cy + bh / 2 + (K.land ? 60 : 96)), bl = Math.min(150, K.W * .32);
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
const spot = (x0, y0, x1, w, H) => { const e = spr('spot', w * 2, H, 0, c => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,230,170,.16)'); g.addColorStop(1, 'rgba(255,230,170,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(w - 8, 0); c.lineTo(w + 8, 0); c.lineTo(w * 2, H); c.lineTo(0, H); c.closePath(); c.fill(); }), c = K.ctx; c.save(); c.transform(1, 0, (x1 - x0) / H, 1, x0, y0); c.drawImage(e.cv, -w, 0, w * 2, H); c.restore(); };
REG.add({ id: 'quiz', start() { qs = shuffle(Q.slice()).slice(0, 10); i = 0; sc = 0; rid++; hist = []; FL.length = 0; set(); },
  draw(now) { const S = table('navy', { maxW: 760 }); const q = qs[i], sw = red() ? 0 : Math.sin(now / 1800) * 40;
    spot(S.x + 30, S.y, K.W / 2 - 60 + sw, 120, S.h * .8); spot(S.x + S.w - 30, S.y, K.W / 2 + 60 - sw, 120, S.h * .8);
    /* Fragebildschirm */
    const pw = Math.min(K.W - 70, 560), qsz = K.W < 500 ? 21 : 24, lines = wrap(q[0], qsz, pw - 50).slice(0, 3), ph = K.land ? Math.max(118, 52 + lines.length * qsz * 1.3) : 176, py = Math.max(100, K.H * (K.land ? .2 : .235) - ph / 2), s = 1, u0 = red() ? 1 : REG.c1((now - qt) / 380), c9 = K.ctx;
    c9.save(); if (u0 < 1) { c9.translate(K.W / 2, py + ph / 2); c9.scale(.88 + .12 * back(u0), Math.max(.04, Math.sin(REG.c1(u0 * 1.9) * Math.PI / 2))); c9.translate(-K.W / 2, -py - ph / 2); }
    placard(K.W / 2 - pw / 2, py, pw, ph, 'onyx', s); tx('FRAGE ' + (i + 1), K.W / 2, py + 24, 11, '#b8995a', { w: 700 });
    lines.forEach((l, k) => tx(l, K.W / 2, py + ph / 2 + 8 + (k - (lines.length - 1) / 2) * qsz * 1.3, qsz * s, '#f4ecd8', { w: 600, serif: true })); c9.restore();
    /* Fortschritt: 10 Juwelen */
    const gy = py + ph + 28, gw = Math.min(26, (K.W - 60) / 10); for (let k = 0; k < 10; k++) { const gx = K.W / 2 + (k - 4.5) * gw, h0 = hist[k];
      if (h0 == null) RAW(() => { const c = K.ctx; c.strokeStyle = k === i ? '#f6e3a1' : 'rgba(212,175,55,.4)'; c.lineWidth = k === i ? 2 : 1; c.beginPath(); c.arc(gx, gy, 7, 0, TAU); c.stroke(); });
      else blit(spr('qz' + (h0 ? 1 : 0), 16, 16, 6, () => L.gem(8, 8, 8, h0 ? J.smaragd : J.rubin, { cut: 'round', shadow: false, sparkle: false })), gx - 8, gy - 8, k === i && !red() ? 1 + .8 * Math.max(0, 1 - (now - Math.max(REG.hT, REG.mT)) / 260) : 1); }
    REG.serie(K.W / 2, gy + 34);
    /* Gold-Pulte */
    const by = Math.max(gy + 66, K.H * (K.land ? .6 : .6)), qh = K.land ? 74 : Math.min(98, K.H * .112);
    grid4(op, by, k => { if (res >= 0) return; res = k; hist[i] = k === ans; if (k === ans) { sc++; REG.hit(); okFx('+100'); } else REG.miss(); const i0 = i, r0 = rid; setTimeout(() => { if (r0 !== rid || i0 !== i) return; if (i >= 9) end(sc * 100, [sc + ' von 10 richtig']); else { i++; set(); } }, 700); },
      { size: 19, h: qh, maxW: 260, each: k => ({ tone: 'gold', badge: 'ABCD'[k], state: res < 0 ? null : k === ans ? 'ok' : k === res ? 'bad' : 'dim', w: 700 }) });
    floaters(); hud('Frage ' + (i + 1) + ' von 10  ·  ' + sc + ' richtig'); } }); }

/* ===================== Punkte zählen – Juwelen auf Samt ===================== */
{ let n, dots, ph, tt, opts, sc, lives, ans, rt = 0, fb = null, lidT = 0;
const AREA = () => ({ x: 40, y: K.land ? 116 : 140, w: K.W - 80, h: K.land ? 260 : Math.max(150, Math.min(260, K.H - 440)) }); /* kurze Handys: flachere Schale, damit alle vier Antworten Platz haben */
const nr = () => { n = Math.min(40, 3 + Math.floor(sc / 2)); dots = []; const A = AREA(), w = A.w, h = A.h, cols = Math.ceil(Math.sqrt(n * w / h)), rows = Math.ceil(n / cols), cw = w / cols, ch = h / rows, r = Math.min(16, (Math.min(cw, ch) - 12) / 2), col = pick(JEWELS); shuffle(Array.from({ length: cols * rows }, (_, k) => k)).slice(0, n).forEach(k => dots.push({ x: A.x + (k % cols) * cw + cw / 2 + rf(-6, 6), y: A.y + Math.floor(k / cols) * ch + ch / 2 + rf(-6, 6), r, col: Math.random() < .5 ? col : pick(JEWELS), cut: pick(['round', 'round', 'hex', 'square']) })); ph = 'show'; tt = 1.1; rt = performance.now(); lidT = 0; const s = new Set([n]); while (s.size < 4) { const v = n + rnd(5) - 2; if (v > 0) s.add(v); } opts = [...s].sort((a, b) => a - b); ans = n; };
const gemSpr = d => spr('cd:' + d.col + ':' + d.cut + ':' + Math.round(d.r), d.r * 2, d.r * 2, d.r * 1.2, () => L.gem(d.r, d.r, d.r, d.col, { cut: d.cut, sparkle: false }));
REG.add({ id: 'countdots', start() { sc = 0; lives = 3; fb = null; FL.length = 0; nr(); },
  draw(now, dt) { table('velvet', { maxW: 760 }); const A = AREA();
    /* Juwelen-Schale */
    RAW(() => { const c = K.ctx; c.save(); c.fillStyle = 'rgba(20,4,8,.55)'; rr(c, A.x - 14, A.y - 16, A.w + 28, A.h + 32, 20); c.fill(); const g = c.createLinearGradient(0, A.y - 16, 0, A.y + 20); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; rr(c, A.x - 14, A.y - 16, A.w + 28, 40, 20); c.fill();
      c.strokeStyle = 'rgba(212,175,55,.55)'; c.lineWidth = 1.5; rr(c, A.x - 14.5, A.y - 16.5, A.w + 29, A.h + 33, 20); c.stroke(); c.restore(); });
    if (ph === 'show') { tt -= dt; if (tt <= 0) ph = 'ask';
      dots.forEach((d, k) => { const s = red() ? 1 : back((now - rt - k * 8) / 220); if (s > .01) blit(gemSpr(d), d.x - d.r, d.y - d.r, s); });
      tx('Zähle die Juwelen', K.W / 2, A.y + A.h + 46, 17, '#efe2c2', { w: 600, serif: true }); hud(sc + ' Runden', { lives, t: tt / 1.1 }); }
    else { /* Samttuch deckt die Schale ab */
      const lw = Math.round(A.w + 20), lh = Math.round(A.h + 14), e = spr('cd:lid' + lh, lw, lh + 10, 16, gc => { gc.save(); gc.shadowColor = 'rgba(0,0,0,.6)'; gc.shadowBlur = 16; gc.shadowOffsetY = 8; gc.fillStyle = '#2e0811'; rr(gc, 0, 6, lw, lh, 18); gc.fill(); gc.restore(); const vg = gc.createRadialGradient(lw * .4, lh * .3, 0, lw / 2, lh / 2, lw * .8); vg.addColorStop(0, '#8c2a3e'); vg.addColorStop(.6, '#5e1424'); vg.addColorStop(1, '#3a0a16'); gc.fillStyle = vg; rr(gc, 0, 0, lw, lh, 18); gc.fill(); gc.globalAlpha = .08; gc.strokeStyle = '#fff'; for (let k = 0; k < lw; k += 9) { gc.beginPath(); gc.moveTo(k, 0); gc.quadraticCurveTo(k + 14, lh / 2, k, lh); gc.stroke(); } gc.globalAlpha = 1; gc.strokeStyle = 'rgba(212,175,55,.7)'; gc.lineWidth = 2; rr(gc, 1, 1, lw - 2, lh - 2, 18); gc.stroke(); gc.strokeStyle = 'rgba(246,227,161,.6)'; gc.lineWidth = 1.5; gc.setLineDash([6, 5]); rr(gc, 10, 10, lw - 20, lh - 20, 12); gc.stroke(); gc.setLineDash([]); });
      if (!lidT) { lidT = now; M.beep(240, 150, .12); } const lu = red() ? 1 : REG.c1((now - lidT) / 260), ly = -(1 - K.fx.EASE.bounce(lu)) * (A.y + A.h) * .5; blit(e, A.x - 10, A.y - 12 + ly, 1, REG.c1(lu * 3)); if (L) L.coin(K.W / 2, A.y + A.h / 2 - 4 + ly, 34, { label: '?', spin: red() ? 0 : (1 - lu) * .9 });
      const by = Math.max(A.y + A.h + (K.land ? 96 : 130), Math.min(K.H * .62, K.H - 170)), ch2 = K.land ? 66 : Math.min(98, K.H * .112); if (!K.land) REG.serie(K.W / 2, by - ch2 / 2 - 62); tx('Wie viele Juwelen waren es?', K.W / 2, by - ch2 / 2 - 26, 19, '#efe2c2', { w: 600, serif: true }); const fbOn = fb && now - fb.t < 260;
      grid4(opts.map(String), by, i => { const ok = opts[i] === ans; fb = { i, ok, t: performance.now() }; if (ok) { sc++; REG.hit(); okFx(); } else { lives--; REG.miss(); floatTxt('Es waren ' + ans, K.W / 2, by - 70, '#ff8fa0'); if (lives <= 0) { end(sc * 10, [sc + ' Runden']); return; } } nr(); },
        { size: 32, h: ch2, maxW: 230, each: i => ({ state: fbOn && fb.i === i ? (fb.ok ? 'ok' : 'bad') : null, serif: true, w: 700 }) });
      hud(sc + ' Runden', { lives }); }
    floaters(); } }); }
})();
