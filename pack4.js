(() => {
const M = Mini, K = M.K, ctx = M.ctx, { T, btn, rnd, pick, shuffle } = M, end = (s, l) => { if (!M.over()) REG.fin(s); M.end(s, l); };
const PL = K.PAL, X = K.fx, tw = K.tween, TX = PL.muted, ROSE = PL.rubinLight, IV = PL.ivory, GL = PL.goldLight, clamp = K.clamp;
const JC = [PL.rubinLight, PL.bernstein, PL.smaragdLight, PL.saphirLight, PL.amethystLight];
const LN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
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

/* RID: jeder Neustart entwertet laufende Tween-Callbacks (kein Zustand aus der alten Runde) */
let RID = 0; const G = f => { const r = RID; return (...a) => { if (r === RID) f(...a); }; };
const pnow = () => performance.now(), mkey = f => { const m = {}; return k => m[k] || (m[k] = f(k)); };

/* ---------- gemeinsame 3D-Helfer (Lux3D + eigene Sprites) ---------- */
const L = window.Lux3D, TAU = Math.PI * 2, PI = Math.PI;
const RAW = f => (window.__luxRaw ? window.__luxRaw(f) : f());
const SH = (c, f, a) => L.shade(c, f, a);
const RM = () => !!X.reduced;
const rrs = (c, x, y, w, h, r) => { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const rrp = (c, x, y, w, h, r) => { c.beginPath(); rrs(c, x, y, w, h, r); };
/* Offscreen-Sprites: einmal zeichnen, danach nur drawImage (schont iPad/Handy) */
const SPR = new Map();
const spr = (key, w, h, draw) => { const s = Math.min(3, K.scale || 1), k = key + '|' + Math.round(w * 4) + 'x' + Math.round(h * 4) + '@' + s.toFixed(2); let cv = SPR.get(k);
  if (!cv) { cv = document.createElement('canvas'); cv.__off = 1; cv.width = Math.max(1, Math.ceil(w * s)); cv.height = Math.max(1, Math.ceil(h * s)); const g = cv.getContext('2d'); g.scale(s, s); RAW(() => K.withCtx(g, () => draw(g, w, h))); if (SPR.size > 500) SPR.clear(); SPR.set(k, cv); }
  return cv; };
/* HUD-Schild (Sprite): Text passt sich immer zwischen die beiden Rundknöpfe ein */
const hud = t => { ctx.font = `600 17px ${K.FONT}`; const mw = K.W - 132, m = ctx.measureText(t).width, z = m > mw - 26 ? Math.max(10, 17 * (mw - 26) / m) : 17, w = Math.min(mw, Math.ceil((m + 44) / 8) * 8); ctx.drawImage(spr('hud', w + 40, 84, () => L.plate(20, 15, w, 38, { r: 19 })), K.W / 2 - w / 2 - 20, 0, w + 40, 84); RAW(() => K.txt(t, K.W / 2, 34 + z * .35, z, GL, 'center', '600')); };
/* Namensschild: leuchtet, wenn die Seite am Zug ist */
const who = (x, y, t, on, col) => { const cv = spr('who' + t + (on ? 1 : 0) + col, 170, 74, () => { if (on) L.glow(85, 35, 62, col, .3); L.plate(25, 17, 120, 34, { r: 17, label: t, size: 15, serif: true, color: on ? GL : TX }); }), k = on && !RM() ? 1 + .025 * Math.sin(pnow() / 240) : 1; ctx.save(); ctx.globalAlpha = on ? 1 : .7; ctx.drawImage(cv, x - 85 * k, y - 34 * k, 170 * k, 74 * k); ctx.restore(); };
const GC = new Map(); const gcache = (k, mk) => { let g = GC.get(k); if (!g) { g = mk(); if (GC.size > 400) GC.clear(); GC.set(k, g); } return g; };
const stage = (x, y, w, h, mat) => L.stage({ mat, x, y, w, h });
const goldGrad = (c, x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff3c4'); g.addColorStop(.3, '#e9c86a'); g.addColorStop(.62, '#a8822a'); g.addColorStop(1, '#d9b552'); return g; };
const CUTS = ['round', 'square', 'heart', 'tri', 'hex', 'diamond'];
/* Edelstein als Sprite (Lux3D.gem ohne Funkeln) */
const gemAt = (x, y, r, col, cut, a = 1) => { const cv = spr('gem' + col + cut, r * 2.8, r * 3.2, () => L.gem(r * 1.4, r * 1.45, r, col, { cut, sparkle: false })); if (a < 1) { ctx.save(); ctx.globalAlpha *= a; } ctx.drawImage(cv, x - r * 1.4, y - r * 1.45, r * 2.8, r * 3.2); if (a < 1) ctx.restore(); };
const ballAt = (x, y, r, col) => { const cv = spr('ball' + col, r * 3, r * 3, () => L.sphere(r * 1.5, r * 1.3, r, col)); ctx.drawImage(cv, x - r * 1.5, y - r * 1.3, r * 3, r * 3); };
/* kleines Funkeln (additiv) */
const twinkle = (x, y, l, a) => { if (RM() || a <= 0) return; RAW(() => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,250,225,${a})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); ctx.moveTo(x, y - l); ctx.lineTo(x, y + l); ctx.stroke(); ctx.restore(); }); };
/* Fortschritts-Juwelen (z. B. Siege bis zum Ziel) */
const pips = (n, of, y, col = PL.smaragdLight) => { for (let i = 0; i < of; i++) gemAt(K.W / 2 + (i - (of - 1) / 2) * 22, y, 6.5, i < n ? col : '#3a352c', 'round', i < n ? 1 : .8); };
/* Form (für Juwelen-Symbole auf Kacheln) */
const shapePath = (c, cut, x, y, r) => { c.beginPath(); if (cut === 'round') { c.arc(x, y, r, 0, TAU); return; }
  if (cut === 'heart') { c.moveTo(x, y + r * .95); c.bezierCurveTo(x - r * 1.5, y - r * .1, x - r * .7, y - r * 1.25, x, y - r * .4); c.bezierCurveTo(x + r * .7, y - r * 1.25, x + r * 1.5, y - r * .1, x, y + r * .95); c.closePath(); return; }
  const N = { square: 4, tri: 3, hex: 6, diamond: 4 }[cut] || 4, rot = cut === 'square' ? PI / 4 : cut === 'tri' ? -PI / 2 : cut === 'hex' ? PI / 6 : 0, sy = cut === 'diamond' ? 1.3 : 1;
  for (let i = 0; i < N; i++) { const a = rot + i / N * TAU, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * sy; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); };
/* Kartenflächen (Elfenbein) und Goldrahmen */
const ivoryFace = (c, w, h) => { const g = c.createLinearGradient(0, 0, w * .4, h); g.addColorStop(0, '#fbf5e6'); g.addColorStop(1, '#e2d4ae'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(156,122,36,.75)'; c.lineWidth = 1.2; rrp(c, w * .05, w * .05, w * .9, h - w * .1, w * .07); c.stroke(); c.strokeStyle = 'rgba(156,122,36,.3)'; c.lineWidth = .8; rrp(c, w * .08, w * .08, w * .84, h - w * .16, w * .05); c.stroke(); };

/* =================== TIC TAC TOE – Marmorbrett, Gold-X, Onyx-O =================== */
{ let b, sc, ph, tm, msg, an, wl, wp, wc, gg, wins = 0; const win = p => LN.find(l => l.every(i => b[i] === p)), emp = () => b.map((v, i) => v ? -1 : i).filter(i => i >= 0);
const ctr = i => [gg.x0 + (i % 3 + .5) * gg.c, gg.y0 + (Math.floor(i / 3) + .5) * gg.c];
const put = (i, p) => { b[i] = p; const a = an[i] = { d: 1 }; tw(a, { d: 0 }, 460, 'bounce'); setTimeout(G(() => { if (!gg || M.over()) return; const c = ctr(i); M.beep(p === 1 ? 240 : 190, 120, .07, 'triangle', .07); X.burst(c[0], c[1] + gg.c * .24, { n: 7, speed: 70, life: 380, size: .55, gravity: -20, w: gg.c * .4 }); }), RM() ? 0 : 168); };
let fall = [];
const fin = () => { let l; if ((l = win(1))) { sc += 3; wins++; msg = 'Gewonnen'; wc = GL; REG.hit(); } else if ((l = win(2))) { msg = 'Verloren'; wc = ROSE; REG.miss(); } else if (!emp().length) { sc += 1; msg = 'Unentschieden'; ph = 'res'; tm = 1; return true; } else return false;
  wl = l; wp = { u: 0 }; tw(wp, { u: 1 }, 520, 'out'); ph = 'res'; tm = 1.7; if (wc === GL) { const m = ctr(l[1]); X.burst(m[0], m[1], { n: 28, speed: 190 }); X.flash(.08, 260); } else X.shake(5, 240); return true; };
const ai = () => { const e = emp(); let m = -1; if (Math.random() < .2) m = pick(e); for (const p of [2, 1]) if (m < 0) for (const i of e) { b[i] = p; const w = win(p); b[i] = 0; if (w) { m = i; break; } } if (m < 0 && !b[4]) m = 4; if (m < 0) { const c = e.filter(i => [0, 2, 6, 8].includes(i)); m = c.length ? pick(c) : pick(e); } put(m, 2); };
/* plastisches Gold-X: zwei extrudierte Balken, Licht von oben links */
const xSpr = r => spr('ttx', r * 2.5, r * 2.5, (g, w, h) => { const L2 = r * .9, bw = r * .36, dep = r * .2, cx = w / 2, cy = h / 2 - dep / 2;
  const bars = (oy, k = 1, o = 0) => { g.beginPath(); for (const s of [1, -1]) { g.save(); g.translate(cx, cy + oy); g.rotate(s * PI / 4); rrs(g, -L2 * k + o, -bw / 2 * k, 2 * L2 * k - 2 * o, bw * k, bw * k / 2); g.restore(); } };
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = r * .25; g.shadowOffsetY = r * .14; bars(dep); g.fillStyle = '#4e380b'; g.fill(); g.restore();
  bars(dep * .5); g.fillStyle = '#7a5815'; g.fill();
  bars(0); g.fillStyle = goldGrad(g, cx - r, cy - r, cx + r, cy + r); g.fill(); g.strokeStyle = 'rgba(255,248,210,.6)'; g.lineWidth = 1; g.stroke();
  g.beginPath(); for (const s of [1, -1]) { g.save(); g.translate(cx, cy); g.rotate(s * PI / 4); rrs(g, -L2 + bw * .3, -bw * .3, 2 * L2 - bw * .6, bw * .2, bw * .1); g.restore(); } g.fillStyle = 'rgba(255,255,235,.45)'; g.fill();
  const s = g.createRadialGradient(cx - r * .3, cy - r * .35, 0, cx - r * .3, cy - r * .35, r * .45); s.addColorStop(0, 'rgba(255,255,255,.75)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; bars(0); g.fill(); });
/* Onyx-O: polierter Ring mit Goldeinlage */
const oSpr = r => spr('tto', r * 2.5, r * 2.5, (g, w, h) => { const R1 = r * .88, R0 = r * .42, dep = r * .2, cx = w / 2, cy = h / 2 - dep / 2, ring = oy => { g.beginPath(); g.arc(cx, cy + oy, R1, 0, TAU); g.arc(cx, cy + oy, R0, 0, TAU, true); };
  g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = r * .25; g.shadowOffsetY = r * .14; ring(dep); g.fillStyle = '#030302'; g.fill(); g.restore();
  ring(dep * .5); g.fillStyle = '#14110d'; g.fill();
  ring(0); const t = g.createRadialGradient(cx - r * .35, cy - r * .4, r * .05, cx, cy, R1); t.addColorStop(0, '#6a6152'); t.addColorStop(.45, '#26221b'); t.addColorStop(1, '#070605'); g.fillStyle = t; g.fill();
  const tb = g.createRadialGradient(cx, cy, R0, cx, cy, R1); tb.addColorStop(0, 'rgba(0,0,0,.55)'); tb.addColorStop(.45, 'rgba(255,255,255,.10)'); tb.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = tb; ring(0); g.fill();
  g.strokeStyle = goldGrad(g, cx - r, cy - r, cx + r, cy + r); g.lineWidth = r * .07; g.beginPath(); g.arc(cx, cy, (R0 + R1) / 2, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineCap = 'round'; g.lineWidth = r * .08; g.beginPath(); g.arc(cx, cy, R1 * .86, PI * 1.08, PI * 1.42); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = r * .05; g.beginPath(); g.arc(cx, cy, R0 * 1.15, PI * .1, PI * .4); g.stroke(); });
const groove = (x0, y0, x1, y1) => { ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(70,52,25,.45)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = '#b48a2a'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(255,244,200,.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0 - .8, y0 - .8); ctx.lineTo(x1 - .8, y1 - .8); ctx.stroke(); };
REG.add({ kul: 1, id: 'tictactoe', start() { RID++; b = Array(9).fill(0); an = []; wl = null; sc = 0; wins = 0; ph = 'me'; tm = 0; msg = ''; fall = []; },
  draw(now, dt) { const g = gg = M.grid(3); this.g = g; const pd = Math.max(16, g.c * .17), r = g.c * .36;
    stage(g.x0 - pd, g.y0 - pd, g.s + 2 * pd, g.s + 2 * pd, 'marble');
    RAW(() => { for (let i = 1; i < 3; i++) { const gx = g.x0 + i * g.c, gy = g.y0 + i * g.c; groove(gx, g.y0 + 10, gx, g.y0 + g.s - 10); groove(g.x0 + 10, gy, g.x0 + g.s - 10, gy); }
      for (let i = 1; i < 3; i++) for (let j = 1; j < 3; j++) ballAt(g.x0 + i * g.c, g.y0 + j * g.c, 4.5, 'gold');
      /* Vorschau unter dem Zeiger */
      if (ph === 'me' && K.ptr.on && !wl) { const i = M.cell(K.ptr, g); if (i >= 0 && !b[i]) { const [x, y] = ctr(i), s = xSpr(r); ctx.save(); ctx.globalAlpha = .28 + .06 * Math.sin(now / 220); ctx.drawImage(s, x - r * 1.25, y - r * 1.25, r * 2.5, r * 2.5); ctx.restore(); } }
      b.forEach((v, i) => { if (!v) return; const [x, y] = ctr(i), d = an[i] ? an[i].d : 0, lift = d * g.c * .62, hot = wl && wl.includes(i), k = 1 - d * .35;
        L.shadow(x + r * .1, y + r * .62, r * .95 * k, r * .3 * k, .42 * (1 - d * .7));
        if (hot) L.glow(x, y, r * 1.7, wc, .32 + .12 * Math.sin(now / 150));
        const s = v === 1 ? xSpr(r) : oSpr(r); ctx.save(); ctx.globalAlpha = 1 - d * .35; ctx.drawImage(s, x - r * 1.25, y - lift - r * 1.25, r * 2.5, r * 2.5); ctx.restore(); });
      fall = fall.filter(f => now - f.t < 520); if (!RM()) fall.forEach(f => { const u = clamp((now - f.t) / 480, 0, 1), [x, y] = ctr(f.i); if (now < f.t) { ctx.drawImage(f.v === 1 ? xSpr(r) : oSpr(r), x - r * 1.25, y - r * 1.25, r * 2.5, r * 2.5); return; } ctx.save(); ctx.globalAlpha = 1 - u; ctx.translate(x + f.dx * u * 60, y - Math.sin(u * PI) * 26 + u * u * 190); ctx.rotate(f.dx * u * 1.6); ctx.drawImage(f.v === 1 ? xSpr(r) : oSpr(r), -r * 1.25, -r * 1.25, r * 2.5, r * 2.5); ctx.restore(); });
      if (wl) { const a = ctr(wl[0]), c = ctr(wl[2]), u = wp.u; L.beam(a[0], a[1], a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u, wc, 5); }
      const by = g.y0 + g.s + pd + 22; L.plate(K.W / 2 - 120, by, 240, 32, { label: msg || (ph === 'ai' ? 'Gegner überlegt …' : 'Du spielst Gold-X'), size: 14, color: msg === 'Verloren' ? ROSE : GL });
      pips(wins, 3, 74); const ny = g.y0 - pd - 38; if (ny > 96) { who(K.W / 2 - 92, ny, 'Du', ph === 'me', GL); who(K.W / 2 + 92, ny, 'Gegner', ph === 'ai', ROSE); L.coin(K.W / 2, ny, 13, { label: 'vs', shadow: false }); } });
    if (ph === 'ai') { tm -= dt; if (tm <= 0) { ai(); if (!fin()) ph = 'me'; } } else if (ph === 'res') { tm -= dt; if (tm <= 0) { if (msg === 'Verloren') { ph = 'x'; end(sc, ['Serie beendet']); return; } if (msg === 'Gewonnen' && wins >= 3) { ph = 'x'; end(sc, ['3 Siege geschafft!']); return; } b.forEach((v, i) => { if (v) fall.push({ v, i, t: now + i * 22, dx: (Math.random() - .5) * 2 }); }); b = Array(9).fill(0); an = []; wl = null; ph = 'me'; msg = ''; } }
    hud(sc + ' Punkte  ·  Sieg 3, Remis 1'); },
  down(m) { if (ph !== 'me') return; const i = M.cell(m, this.g); if (i < 0 || b[i]) return; put(i, 1); M.beep(500, 520, .05); if (!fin()) { ph = 'ai'; tm = .55; } } }); }

/* =================== NIM – Elfenbeinstäbe auf Samt =================== */
{ let pile, tot, sc, ph, tm, last, ent, gh, lay;
const np = dl => { pile = 4 * (3 + rnd(3)) + 1 + rnd(3); tot = pile; ph = 'me'; last = 0; const t = pnow() + dl; ent = []; for (let i = 0; i < pile; i++) ent[i] = t + i * 24; };
const out = (k, who) => { for (let j = 0; j < k; j++) { const a = { u: 0, i: pile + j, w: who, r: (Math.random() - .5) * 2 }; gh.push(a); tw(a, { u: 1 }, 620, 'in', () => { const n = gh.indexOf(a); if (n >= 0) gh.splice(n, 1); }); if (lay) { const q = pos(pile + j); X.burst(q[0], q[1] + lay.shH * .5, { n: 5, speed: 90, life: 420, size: .55, gravity: 40 }); } } };
const take = k => { if (ph !== 'me') return; pile -= k; last = k; out(k, 'p'); M.beep(520, 640, .06); if (pile <= 0) { sc++; REG.hit(); X.burst(K.W / 2, lay.sy + 60, { n: 26, speed: 200 }); if (sc >= 3) { ph = 'x'; end(sc * 10, [sc + ' Siege']); return; } np(450); } else { ph = 'ai'; tm = .8; } };
const mkLay = () => { const per = 10, sw = Math.min(24, (K.W - 90) / per / 1.3), gap = sw * 1.3, shH = sw * 3.1, rows = Math.max(1, Math.ceil(tot / per)), w = per * gap + 52, h = rows * (shH + 20) + 26, sx = K.W / 2 - w / 2, sy = K.land ? 92 : Math.max(96, K.H * .155);
  return { per, sw, gap, shH, rows, w, h, sx, sy, bot: sy + h + 16 }; };
const pos = i => [K.W / 2 + ((i % lay.per) - (lay.per - 1) / 2) * lay.gap, lay.sy + 22 + Math.floor(i / lay.per) * (lay.shH + 20)];
/* Elfenbeinstab mit Goldkappen, Schatten im Sprite */
const stickS = () => spr('nim', lay.sw + 14, lay.shH + 16, (g) => { const w = lay.sw, h = lay.shH, x = 4, y = 3;
  g.save(); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 6; g.shadowOffsetX = 3; g.shadowOffsetY = 5; rrp(g, x, y, w, h, w / 2); g.fillStyle = '#d9cba8'; g.fill(); g.restore();
  const bd = g.createLinearGradient(x, 0, x + w, 0); bd.addColorStop(0, '#7f7156'); bd.addColorStop(.28, '#eadfc2'); bd.addColorStop(.42, '#fffaf0'); bd.addColorStop(.7, '#d6c7a2'); bd.addColorStop(1, '#6b5e47'); g.fillStyle = bd; rrp(g, x, y, w, h, w / 2); g.fill();
  g.save(); rrp(g, x, y, w, h, w / 2); g.clip(); g.globalAlpha = .07; g.strokeStyle = '#5a4a30'; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + w * i / 5, y); g.lineTo(x + w * i / 5 + 1, y + h); g.stroke(); } g.globalAlpha = 1;
  const gg2 = g.createLinearGradient(x, 0, x + w, 0); gg2.addColorStop(0, '#6e5214'); gg2.addColorStop(.35, '#f6e3a1'); gg2.addColorStop(.6, '#c9a24a'); gg2.addColorStop(1, '#5e440e'); g.fillStyle = gg2;
  g.fillRect(x, y, w, h * .11); g.fillRect(x, y + h * .89, w, h * .11); g.fillRect(x, y + h * .47, w, h * .025); g.fillRect(x, y + h * .515, w, h * .025); g.restore();
  g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1; rrp(g, x + .5, y + .5, w - 1, h - 1, w / 2); g.stroke(); });
const stick = (x, y, a, rot, glow) => { const w = lay.sw, s = stickS(); ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + lay.shH / 2); if (rot) ctx.rotate(rot); if (glow) L.glow(0, 0, lay.shH * .55, GL, .22 * glow); ctx.drawImage(s, -w / 2 - 4, -lay.shH / 2 - 3, w + 14, lay.shH + 16); ctx.restore(); };
REG.add({ kul: 1, id: 'nim', start() { RID++; sc = 0; gh = []; np(0); },
  draw(now, dt) { if (ph === 'ai') { tm -= dt; if (tm <= 0) { let k = pile % 4 || 1; if (Math.random() < .22) k = 1 + rnd(Math.min(3, pile)); k = Math.min(k, pile); pile -= k; last = k; out(k, 'c'); M.beep(330, 260, .06); if (pile <= 0) { ph = 'x'; REG.miss(); end(sc * 10, [sc + ' Siege']); return; } ph = 'me'; } }
    lay = mkLay(); stage(lay.sx, lay.sy - 10, lay.w, lay.h, 'velvet');
    const byb = Math.max(lay.bot + 112, K.H * .76); let hk = 0; if (ph === 'me') [1, 2, 3].forEach((k, i) => { if (k <= pile && K.hover(K.W / 2 + (i - 1) * 100 - 42, byb - 36, 84, 72)) hk = k; });
    RAW(() => { for (let i = 0; i < pile; i++) { const [x, y] = pos(i), e = RM() ? 1 : K.ease((now - ent[i]) / 380); if (e <= 0) continue; const pre = i >= pile - hk; stick(x, y - (1 - e) * 70 * (1 + .12 * Math.sin(e * 9)) - (pre ? 7 + Math.sin(now / 140) * 1.5 : 0), e, Math.sin(i * 12.9898) * .05, pre ? 1 : 0); }
      gh.forEach(a => { const [x, y] = pos(a.i), dir = a.w === 'p' ? 1 : -1; stick(x + a.u * 40 * a.r, y - a.u * 120 * dir, 1 - a.u, a.u * a.r * 1.4); });
      pips(sc, 3, 68);
      const ty = lay.bot + 26; L.text('Wer den letzten Stab nimmt, gewinnt', K.W / 2, ty, 17, GL, { sans: false });
      L.plate(K.W / 2 - 115, ty + 18, 230, 30, { label: ph === 'ai' ? 'Gegner überlegt …' : last ? 'Gegner nahm ' + last : 'Du beginnst', size: 14, color: ph === 'ai' ? TX : last ? ROSE : GL }); });
    [1, 2, 3].forEach((k, i) => { if (ph === 'me' && k <= pile) btn(String(k), K.W / 2 + (i - 1) * 100, byb, 84, 72, () => take(k), { size: 30 }); }); hud(sc + ' Siege  ·  ' + pile + ' Stäbe'); } }); }

/* =================== WASSERSORTIEREN – Glasröhren mit Lichtbrechung =================== */
{ let tubes, sel, lvl, sc, moves, rects, pour, busy, wl, lf = [], wob = { i: -1, t: -1e9 }, inT = 0;
const col = JC, solved = () => tubes.every(t => !t.length || (t.length === 4 && t.every(c => c === t[0])));
const hasMove = () => tubes.some((t, i) => { if (!t.length) return false; const top = t[t.length - 1], fullMono = t.length === 4 && t.every(c => c === top); return tubes.some((d, j) => { if (j === i || d.length >= 4) return false; if (!d.length) return !fullMono; return d[d.length - 1] === top; }); });
const gen = () => { const nc = 3 + lvl; do { const segs = []; for (let c = 0; c < nc; c++) for (let k = 0; k < 4; k++) segs.push(c); shuffle(segs); tubes = []; for (let i = 0; i < nc + 2; i++) tubes.push(i < nc ? segs.slice(i * 4, i * 4 + 4) : []); } while (solved()); sel = -1; moves = 0; pour = null; busy = false; lf = []; inT = pnow(); };
const tap = i => { if (busy) return; if (sel < 0) { if (tubes[i].length) { sel = i; M.beep(620, 660, .04); if (wl) X.burst(wl.ps[i][0], wl.ps[i][1], { n: 5, speed: 70, life: 380, size: .5, gravity: 30 }); } else wob = { i, t: pnow() }; return; } if (sel === i) { sel = -1; return; } const si = sel, s = tubes[si], d = tubes[i], c = s[s.length - 1]; if (d.length === 4 || (d.length && d[d.length - 1] !== c)) { REG.miss(); wob = { i, t: pnow() }; sel = tubes[i].length ? i : -1; return; } let n = 0; while (s.length && s[s.length - 1] === c && d.length < 4) { d.push(s.pop()); n++; } moves++; sel = -1; M.beep(500, 700, .08);
  busy = true; pour = { s: si, d: i, c, n, u: 0 };
  tw(pour, { u: 1 }, 640, 'inout', G(() => { const dd = pour.d; pour = null; busy = false; const t = tubes[dd]; if (t.length === 4 && t.every(q => q === t[0]) && wl) { const p = wl.ps[dd]; X.burst(p[0], p[1] - 6, { n: 12, speed: 110, gravity: 40 }); M.beep(880, 1180, .09); }
    if (solved()) { sc += Math.max(20, 150 - moves * 3); lvl++; REG.hit(); X.celebrate(false); if (lvl >= 3) end(sc, ['Alle Stufen gelöst']); else gen(); } })); };
const mkLay = () => { const n = tubes.length, fit = p => p * 2.07 * 44 + 60 <= K.W, per = fit(n) ? n : Math.ceil(n / 2), rows = Math.ceil(n / per);
  const sh = Math.max(24, Math.min(50, (K.H - 290) / rows / 4.9, (K.W - 56) / per / 2.07)), w = sh * 1.45, gap = sh * .62, th = sh * 4.5 + 8, rg = sh * 1.15, tot = rows * (th + rg) - rg, top = Math.max(118, (K.H - tot - 110) / 2 + 20);
  const ps = tubes.map((t, i) => { const r = Math.floor(i / per), cnt = Math.min(per, n - r * per); return [K.W / 2 + ((i % per) - (cnt - 1) / 2) * (w + gap), top + r * (th + rg)]; });
  const rw = per * (w + gap) - gap; return { n, per, rows, sh, w, gap, th, rg, top, ps, tot, sx: K.W / 2 - rw / 2 - 26, sy: top - 34, sw: rw + 52, shh: tot + 62 }; };
const liq = (c, w) => gcache('lq' + c + w, () => { const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, SH(c, .45)); g.addColorStop(.2, SH(c, .95)); g.addColorStop(.34, SH(c, 1.3)); g.addColorStop(.6, c); g.addColorStop(1, SH(c, .42)); return g; });
const glassBack = w => gcache('gb' + w, () => { const g = ctx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(210,225,255,.16)'); g.addColorStop(.25, 'rgba(210,225,255,.03)'); g.addColorStop(.75, 'rgba(210,225,255,.02)'); g.addColorStop(1, 'rgba(210,225,255,.13)'); return g; });
const hiGrad = th => gcache('hg' + th, () => { const g = ctx.createLinearGradient(0, 0, 0, th); g.addColorStop(0, 'rgba(255,255,255,.05)'); g.addColorStop(.15, 'rgba(255,255,255,.38)'); g.addColorStop(.7, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); return g; });
const rimGrad = w => gcache('rg' + w, () => goldGrad(ctx, -3, 0, w + 3, 0));
/* eine Röhre in lokalen Koordinaten (0,0 = linke obere Ecke) */
const drawTube = (segs, now, o) => { const { w, th, sh } = wl, base = th - 4, tp = () => { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, th - w / 2); ctx.arc(w / 2, th - w / 2, w / 2, PI, 0, true); ctx.lineTo(w, 0); ctx.closePath(); },
    ip = () => { const i = 3.2; ctx.beginPath(); ctx.moveTo(i, 1); ctx.lineTo(i, th - w / 2); ctx.arc(w / 2, th - w / 2, w / 2 - i, PI, 0, true); ctx.lineTo(w - i, 1); ctx.closePath(); };
  if (!o.rot) L.shadow(w / 2, th + 5, w * .62, 7, .5);
  if (o.sel) L.glow(w / 2, th * .45, th * .62, GL, .2);
  tp(); ctx.fillStyle = 'rgba(8,10,16,.42)'; ctx.fill(); ctx.fillStyle = glassBack(w); ctx.fill();
  ctx.save(); ip(); ctx.clip(); let topY = base, topC = -1;
  segs.forEach(([c, f], k) => { if (f <= 0) return; const y1 = base - k * sh, y0 = y1 - f * sh; ctx.fillStyle = liq(col[c], w); ctx.fillRect(0, y0, w, y1 - y0 + .7); if (k && segs[k - 1][0] !== c) { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(0, y1 - .5, w, 1); } topY = y0; topC = c; });
  if (topC >= 0) { const amp = RM() ? 0 : 1.4, ph = now / 260 + o.i * 1.7; ctx.beginPath(); ctx.moveTo(0, topY + 5); for (let i = 0; i <= 8; i++) { const xx = w * i / 8; ctx.lineTo(xx, topY + Math.sin(i * .9 + ph) * amp - (i === 0 || i === 8 ? 1.5 : 0)); } ctx.lineTo(w, topY + 5); ctx.closePath(); ctx.fillStyle = SH(col[topC], 1.5, .85); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect(w * .2, topY + 5, w * .1, base - topY);
    if (!RM()) for (let q = 0; q < 2; q++) { const p = ((now / 2200 + o.i * .37 + q * .5) % 1), by = base - 4 - p * (base - topY - 8), bx = w * (.36 + .3 * q) + Math.sin(p * 9 + q) * 2; ctx.strokeStyle = `rgba(255,255,255,${.45 * (1 - p)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(bx, by, 1.4 + q * .5, 0, TAU); ctx.stroke(); } }
  ctx.restore();
  /* Glas vorne: Glanzkanten, Bodenreflex, Kontur */
  ctx.fillStyle = hiGrad(th); rrp(ctx, w * .12, 6, w * .11, th - w * .62, w * .05); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.13)'; rrp(ctx, w * .79, 10, w * .045, th * .55, 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(w / 2, th - w / 2, w / 2 - 5.5, PI * .62, PI * .88); ctx.stroke();
  tp(); ctx.strokeStyle = o.sel ? GL : 'rgba(222,232,255,.55)'; ctx.lineWidth = o.sel ? 2.4 : 1.5; ctx.stroke();
  ctx.fillStyle = rimGrad(w); rrp(ctx, -3, -5, w + 6, 9, 4.5); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,200,.5)'; ctx.lineWidth = 1; ctx.stroke();
  if (o.done) { ctx.fillStyle = rimGrad(w); rrp(ctx, w * .18, -17, w * .64, 13, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,240,.5)'; ctx.fillRect(w * .24, -15, w * .5, 2); twinkle(w * .7, -16, 6 * Math.max(0, Math.sin(now / 400 + o.i)), .8); } };
REG.add({ kul: 1, id: 'watersort', start() { RID++; lvl = 0; sc = 0; gen(); },
  draw(now, dt) { const l = wl = mkLay(), { w, th, sh } = l, ps = l.ps; rects = [];
    stage(l.sx, l.sy, l.sw, l.shh, 'onyx');
    const am0 = pour ? Math.min(1, pour.u * 5, (1 - pour.u) * 5) : 0, dr0 = pour && ps[pour.d][0] < ps[pour.s][0] ? -1 : 1;
    RAW(() => {
      /* Messing-Halterung je Reihe */
      for (let r = 0; r < l.rows; r++) { const y = l.top + r * (l.th + l.rg) + th * .7, x0 = l.sx + 30, x1 = l.sx + l.sw - 30; ctx.fillStyle = 'rgba(0,0,0,.45)'; rrp(ctx, x0, y + 4, x1 - x0, 7, 3.5); ctx.fill(); ctx.fillStyle = gcache('rack' + Math.round(y), () => goldGrad(ctx, 0, y, 0, y + 7)); rrp(ctx, x0, y, x1 - x0, 7, 3.5); ctx.fill(); }
      const order = tubes.map((_, i) => i).sort((a, b) => (pour && a === pour.s ? 1 : 0) - (pour && b === pour.s ? 1 : 0));
      order.forEach(i => { const t = tubes[i], [x, y0] = ps[i], isS = pour && pour.s === i, isD = pour && pour.d === i, en = RM() ? 1 : clamp((now - inT - i * 45) / 380, 0, 1), y = y0 - (lf[i] = (lf[i] || 0) + ((sel === i ? 20 : 0) - (lf[i] || 0)) * (RM() ? 1 : Math.min(1, dt * 20))) + (1 - X.EASE.back(en)) * -46, wb = RM() ? 0 : Math.sin((now - wob.t) / 26) * .07 * (wob.i === i ? Math.max(0, 1 - (now - wob.t) / 360) : 0); rects[i] = [x - (w + l.gap) / 2, y0 - 24, w + l.gap, th + 44];
        let am = 0, dir = 1, tx = 0, ty = 0; if (isS) { am = am0; dir = dr0; tx = (ps[pour.d][0] - dir * w * .75 - x) * am; ty = (ps[pour.d][1] - y0 - sh * .95) * am; }
        const segs = []; t.forEach((c, k) => { let f = 1; if (isD && k >= t.length - pour.n) f = clamp(pour.u * pour.n * 1.15 - (k - (t.length - pour.n)), 0, 1); segs.push([c, f]); });
        if (isS) for (let j = 0; j < pour.n; j++) segs.push([pour.c, 1 - clamp(pour.u * pour.n * 1.15 - (pour.n - 1 - j), 0, 1)]);
        ctx.save(); ctx.globalAlpha = clamp(en * 2, 0, 1); ctx.translate(x + tx, y + ty); if (wb) { ctx.translate(0, th); ctx.rotate(wb); ctx.translate(0, -th); } if (am) ctx.rotate(dir * am * .62); ctx.translate(-w / 2, 0);
        drawTube(segs, now, { sel: sel === i, i, rot: !!am, done: !isD && !isS && t.length === 4 && t.every(c => c === t[0]) }); ctx.restore(); });
      if (pour && pour.u > .12 && pour.u < .9) { const [dx, dy] = ps[pour.d], [sx, sy] = ps[pour.s], dr = dr0, a = dr * am0 * .62, px = sx + (dx - dr * w * .75 - sx) * am0, py = sy + (dy - sy - sh * .95) * am0, mx = px + dr * w / 2 * Math.cos(a), my = py + dr * w / 2 * Math.sin(a), ty = dy + th - 4 - tubes[pour.d].length * sh * Math.min(1, pour.u * 1.2), c = col[pour.c], ey = Math.max(my + 12, ty);
        ctx.lineCap = 'round'; ctx.strokeStyle = SH(c, .8); ctx.lineWidth = w * .14; ctx.beginPath(); ctx.moveTo(mx, my + 2); ctx.quadraticCurveTo(mx + dr * 8, my + 40, dx, ey); ctx.stroke(); ctx.strokeStyle = SH(c, 1.5, .8); ctx.lineWidth = w * .045; ctx.stroke(); L.glow(dx, ey, w * .4, c, .35); }
    });
    const by = l.sy + l.shh + 46, stuck = !busy && !pour && !hasMove(); btn(stuck ? 'Neu mischen (kostenlos)' : 'Neu mischen (−25)', K.W / 2 - 100, by, 180, 44, () => { if (!busy && (stuck || sc >= 25)) { if (!stuck) sc -= 25; gen(); } }, { size: 15, primary: stuck }); btn('Aufgeben', K.W / 2 + 100, by, 180, 44, () => end(0, ['Aufgegeben']), { size: 15 }); hud('Stufe ' + (lvl + 1) + ' von 3  ·  Züge ' + moves + '  ·  ' + sc + ' Punkte'); },
  down(m) { const i = rects.findIndex(r => r && m.x >= r[0] && m.x <= r[0] + r[2] && m.y >= r[1] && m.y <= r[1] + r[3]); if (i >= 0) tap(i); } }); }

/* =================== FLUTFÜLLUNG – Juwelenkacheln, die umklappen =================== */
{ let g, left, pc, ct; const N = 8, NC = 5, col = JC, FC = ['round', 'square', 'tri', 'hex', 'heart'];
const region = () => { const c = g[0], seen = new Set([0]), st = [0]; while (st.length) { const k = st.pop(), x = k % N, y = (k / N) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const X = x + dx, Y = y + dy, j = Y * N + X; if (X >= 0 && Y >= 0 && X < N && Y < N && !seen.has(j) && g[j] === c) { seen.add(j); st.push(j); } }); } return seen; };
const fl = c => { if (g[0] === c || M.over()) return; const r = region(), t = pnow(); r.forEach(k => { pc[k] = g[k]; ct[k] = t + ((k % N) + ((k / N) | 0)) * 28; g[k] = c; }); left--; { const n1 = region().size - r.size; M.beep(400 + c * 60 + n1 * 14, 520 + n1 * 26, .09); if (n1 > 0) X.pop('+' + n1, K.W / 2, K.H * .5 - 40, { size: 20 + Math.min(18, n1 * 1.6) }); if (n1 >= 8) { if (X.punch) X.punch(.02, 200); X.burst(K.W / 2, K.H * .5, { n: 16, speed: 220 }); } } const all = g.every(v => v === g[0]); if (all) { REG.hit(); X.celebrate(false); end(100 + left * 20, ['Noch ' + left + ' Züge übrig']); } else if (left <= 0) { REG.miss(); end(Math.round(region().size / (N * N) * 100), ['Zu langsam: ' + Math.round(region().size / (N * N) * 100) + '% gefüllt']); } };
/* polierte Kachel mit eingraviertem Symbol (Farbe auch ohne Farbsehen unterscheidbar) */
const tileS = (ci, w) => spr('fl' + ci, w, w, (q) => { const c = col[ci], d = Math.max(2, w * .08), r = w * .16, h = w - d;
  q.fillStyle = SH(c, .42); rrp(q, 0, d, w, h, r); q.fill();
  const t = q.createLinearGradient(0, 0, w * .5, h); t.addColorStop(0, SH(c, 1.35)); t.addColorStop(.5, c); t.addColorStop(1, SH(c, .72)); q.fillStyle = t; rrp(q, 0, 0, w, h, r); q.fill();
  const b = q.createLinearGradient(0, 0, 0, h); b.addColorStop(0, 'rgba(255,255,255,.35)'); b.addColorStop(.45, 'rgba(255,255,255,.04)'); b.addColorStop(1, 'rgba(0,0,0,.12)'); q.fillStyle = b; rrp(q, w * .1, w * .08, w * .8, h - w * .16, r * .6); q.fill();
  q.strokeStyle = 'rgba(255,255,255,.4)'; q.lineWidth = 1; rrp(q, .5, .5, w - 1, h - 1, r); q.stroke();
  const sx = w / 2, sy = h / 2, sr = w * .17; shapePath(q, FC[ci], sx + .8, sy + .9, sr); q.fillStyle = 'rgba(255,255,255,.28)'; q.fill(); shapePath(q, FC[ci], sx, sy, sr); q.fillStyle = SH(c, .55, .7); q.fill(); });
REG.add({ kul: 1, id: 'flood', start() { RID++; g = Array.from({ length: N * N }, () => rnd(NC)); left = 16; pc = Array(N * N).fill(0); ct = Array(N * N).fill(0); },
  draw(now) { const gr = M.grid(N), pd = 12; stage(gr.x0 - pd, gr.y0 - pd, gr.s + 2 * pd, gr.s + 2 * pd, 'onyx'); const reg = region(), w = gr.c - 2;
    RAW(() => { for (let i = 0; i < N * N; i++) { const e = RM() ? 1 : (now - ct[i]) / 300, x = gr.x0 + (i % N) * gr.c + 1, y = gr.y0 + Math.floor(i / N) * gr.c + 1;
        if (e > 0 && e < 1) { const sy = Math.max(.04, Math.abs(Math.cos(PI * e))), lift = Math.sin(PI * e) * 7, ci = e < .5 ? pc[i] : g[i]; L.shadow(x + w / 2, y + w * .95, w * .5, w * .12, .35 * Math.sin(PI * e)); ctx.save(); ctx.translate(x + w / 2, y + w / 2 - lift); ctx.scale(1, sy); ctx.drawImage(tileS(ci, w), -w / 2, -w / 2, w, w); ctx.restore(); }
        else ctx.drawImage(tileS(e < 0 ? pc[i] : g[i], w), x, y, w, w); }
      /* goldene Grenze um das eigene Gebiet */
      ctx.beginPath(); reg.forEach(k => { const cx = k % N, cy = (k / N) | 0, x = gr.x0 + cx * gr.c, y = gr.y0 + cy * gr.c, c = gr.c, has = (X2, Y2) => X2 >= 0 && Y2 >= 0 && X2 < N && Y2 < N && reg.has(Y2 * N + X2);
        if (!has(cx, cy - 1)) { ctx.moveTo(x, y); ctx.lineTo(x + c, y); } if (!has(cx, cy + 1)) { ctx.moveTo(x, y + c); ctx.lineTo(x + c, y + c); } if (!has(cx - 1, cy)) { ctx.moveTo(x, y); ctx.lineTo(x, y + c); } if (!has(cx + 1, cy)) { ctx.moveTo(x + c, y); ctx.lineTo(x + c, y + c); } });
      ctx.lineCap = 'round'; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(246,227,161,.25)'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); ctx.strokeStyle = GL; ctx.lineWidth = 2; ctx.stroke();
      ballAt(gr.x0 + gr.c * .5, gr.y0 + gr.c * .5, 5, 'gold'); twinkle(gr.x0 + gr.c * .5, gr.y0 + gr.c * .5, 7 * Math.max(0, Math.sin(now / 500)), .7); });
    const by = gr.y0 + gr.s + (K.land ? 60 : 72), sp = Math.min(72, (K.W - 32) / 5); { const f = X.count('fl' + RID, Math.round(reg.size / (N * N) * 100), 420), w2 = Math.min(gr.s, 340), x0 = K.W / 2 - w2 / 2, y2 = Math.max(68, gr.y0 - pd - (K.land ? 16 : 34)); RAW(() => { ctx.fillStyle = 'rgba(0,0,0,.55)'; rrp(ctx, x0, y2, w2, 10, 5); ctx.fill(); ctx.strokeStyle = 'rgba(246,227,161,.35)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = gcache('flb' + Math.round(y2), () => goldGrad(ctx, 0, y2, 0, y2 + 10)); rrp(ctx, x0 + 2, y2 + 2, Math.max(6, (w2 - 4) * f / 100), 6, 3); ctx.fill(); if (!K.land) { if (y2 > 96) L.text('Eine Farbe für das ganze Brett', K.W / 2, y2 - 26, 17, GL); K.txt(f + ' %', x0 + w2, y2 - 8, 12, TX, 'right', '600'); } }); }
    for (let c = 0; c < NC; c++) { const x = K.W / 2 + (c - 2) * sp, st = K.btnFx(x, by, 54, 54), cur = g[0] === c, r = (K.land ? 19 : 23) * (st.sc || 1) * (1 + st.h * .08) * (1 - .12 * st.hold); RAW(() => { if (!cur && st.h > .05) L.glow(x, by, 34, col[c], .25 * st.h); gemAt(x, by - st.h * 3, r, col[c], FC[c], cur ? .35 : 1); }); K.addBtn(x - sp / 2 + 1, by - 32, sp - 2, 64, () => { if (!M.over()) fl(c); }, st); }
    hud('Züge übrig: ' + left); } }); }

/* =================== TÜRME VON HANOI – Lackscheiben auf Messingstäben =================== */
{ let pegs, sel, moves, an, STEP = 27, DH = 26, HK = 1, ls = { u: 0 }, sq = { p: -1, t: -1e9 }, no = -1e9; const ND = 4;
const geo = () => { DH = K.land ? 26 : 34; STEP = DH + 1; HK = DH / 26; const pw = Math.min(190, (K.W - 40) / 3), by = K.H * (K.land ? .62 : .58); return { pw, by, px: i => K.W / 2 + (i - 1) * pw }; };
const tap = i => { if (an) return; if (sel < 0) { if (pegs[i].length) { sel = i; ls.u = 0; tw(ls, { u: 1 }, 240, 'back'); M.beep(520, 640, .06); } return; } if (sel === i) { sel = -1; return; } const s = pegs[sel], d = pegs[i], x = s[s.length - 1]; if (d.length && d[d.length - 1] < x) { REG.miss(); no = pnow(); sq = { p: i, t: -1e9 }; sel = -1; return; }
  const a = an = { d: s.pop(), from: sel, to: i, sl: s.length, dl: d.length, u: 0 }; moves++; sel = -1; M.beep(400, 500, .06);
  tw(a, { u: 1 }, 560, 'linear', G(() => { d.push(a.d); an = null; sq = { p: a.to, t: pnow() }; M.beep(300, 160, .08, 'triangle', .08); const q = geo(); X.burst(q.px(i), q.by - d.length * STEP + 8 + DH, { n: 12, speed: 110, gravity: 60, size: .6, life: 460, w: q.pw * .6 }); if (pegs[2].length === ND) { REG.hit(); X.celebrate(false); end(Math.max(10, 1000 - (moves - 15) * 40), [moves + ' Züge (Minimum 15)']); } })); };
/* Scheibe als Zylinder: Mantel, Deckfläche, Goldrand, Bohrung */
const disc = (x, y, d, pw, glow) => { const w = pw * (.28 + .16 * d), rx = w / 2, e = Math.min(8, DH * .3), c = M.P[d - 1];
  L.shadow(x + 3, y + DH - e + 3, rx * 1.02, e * 1.2, .45);
  if (glow) L.glow(x, y + DH / 2, rx * 1.1, GL, .25 * glow);
  const sg = ctx.createLinearGradient(x - rx, 0, x + rx, 0); sg.addColorStop(0, SH(c, .42)); sg.addColorStop(.3, SH(c, 1.12)); sg.addColorStop(.45, SH(c, 1.3)); sg.addColorStop(.75, SH(c, .78)); sg.addColorStop(1, SH(c, .38));
  ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(x - rx, y + e); ctx.lineTo(x - rx, y + DH - e); ctx.ellipse(x, y + DH - e, rx, e, 0, PI, 0, true); ctx.lineTo(x + rx, y + e); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(246,227,161,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y + DH / 2 + 1, rx, e, 0, .05, PI - .05); ctx.stroke();
  const tg = ctx.createLinearGradient(x - rx, y, x + rx * .6, y + 2 * e); tg.addColorStop(0, SH(c, 1.55)); tg.addColorStop(.6, SH(c, 1.05)); tg.addColorStop(1, SH(c, .8)); ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(x, y + e, rx, e, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = goldGrad(ctx, x - rx, y, x + rx, y + 2 * e); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + e, rx - 1, e - .6, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y + e, rx * .72, e * .62, 0, PI * 1.1, PI * 1.55); ctx.stroke();
  ctx.fillStyle = '#1a1309'; ctx.beginPath(); ctx.ellipse(x, y + e, 7, e * .45, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.ellipse(x, y + e + .6, 4.6, e * .3, 0, 0, TAU); ctx.fill(); };
const rod = (x, y0, y1) => { const g = gcache('rod' + Math.round(x), () => { const q = ctx.createLinearGradient(x - 5, 0, x + 5, 0); q.addColorStop(0, '#5e440e'); q.addColorStop(.35, '#f6e3a1'); q.addColorStop(.6, '#c9a24a'); q.addColorStop(1, '#4e380b'); return q; });
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rrp(ctx, x - 2, y0 + 6, 10, y1 - y0, 5); ctx.fill(); ctx.fillStyle = g; rrp(ctx, x - 5, y0, 10, y1 - y0, 5); ctx.fill(); };
REG.add({ kul: 1, id: 'hanoi', start() { RID++; pegs = [[4, 3, 2, 1], [], []]; sel = -1; moves = 0; an = null; },
  draw(now) { const { pw, by, px } = geo(), top = by - 236 * HK, SHH = 290 * HK;
    stage(K.W / 2 - pw * 1.5 - 14, top, pw * 3 + 28, SHH, 'walnut');
    RAW(() => { const mv = sel >= 0 ? pegs[sel][pegs[sel].length - 1] : 0;
      pegs.forEach((p, i) => { const x = px(i), ok = sel >= 0 && i !== sel && (!p.length || p[p.length - 1] > mv), hov = !an && K.ptr.on && Math.abs(K.ptr.x - x) < pw / 2 && K.ptr.y > 100;
        L.shadow(x, by + DH + 2, pw * .46, 10, .5);
        ctx.fillStyle = gcache('base' + Math.round(x), () => goldGrad(ctx, x - pw / 2, by + DH - 8, x + pw / 2, by + DH + 8)); ctx.beginPath(); ctx.ellipse(x, by + DH + 1, pw * .44, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(40,28,10,.5)'; ctx.beginPath(); ctx.ellipse(x, by + DH - 1, pw * .38, 6.5, 0, 0, TAU); ctx.fill();
        if (ok) L.glow(x, by + DH, pw * .45, PL.smaragdLight, .22 + .08 * Math.sin(now / 180)); else if (hov && sel < 0 && p.length) L.glow(x, by + DH, pw * .4, GL, .12);
        if (i === 2) L.glow(x, by + DH - 40, pw * .55, GL, .1 + .04 * Math.sin(now / 420)); rod(x, by - 190 * HK, by + DH); ballAt(x, by - 192 * HK, i === 2 ? 10 : 8, 'gold');
        p.forEach((d, k) => { const lifted = sel === i && k === p.length - 1, y = by - k * STEP - (lifted ? (46 * HK + (RM() ? 0 : Math.sin(now / 200) * 3)) * ls.u : 0), su = i === sq.p && !RM() ? clamp((now - sq.t) / 300, 0, 1) : 1, z = su < 1 ? Math.sin(su * PI * 2) * (1 - su) * .2 * (k === p.length - 1 ? 1 : .45) : 0, nx = RM() ? 0 : Math.sin((now - no) / 24) * 6 * Math.max(0, 1 - (now - no) / 320) * (k === p.length - 1 ? 1 : 0); if (z || nx) { ctx.save(); ctx.translate(x + nx, by + DH); ctx.scale(1 + z * .6, 1 - z); ctx.translate(-x, -by - DH); disc(x, y, d, pw, 0); ctx.restore(); } else disc(x, y, d, pw, lifted ? 1 : 0); }); });
      if (an) { const u = an.u, xs = px(an.from), xd = px(an.to), ys = by - an.sl * STEP, yd = by - an.dl * STEP, yp = by - 228 * HK, s = clamp((u - .3) / .4, 0, 1), e = s * s * (3 - 2 * s);
        disc(xs + (xd - xs) * e, u < .3 ? ys + (yp - ys) * (u / .3) : u < .7 ? yp : yp + (yd - yp) * ((u - .7) / .3), an.d, pw, 1); }
      L.text('Alle Scheiben auf den rechten Turm', K.W / 2, top + SHH + 44, K.land ? 17 : 20, GL);
      L.plate(K.W / 2 - 95, top + SHH + 64, 190, 30, { label: 'Minimum: 15 Züge', size: 13, color: TX }); });
    hud('Züge ' + moves); },
  down(m) { const { pw } = geo(), i = Math.floor((m.x - K.W / 2) / pw + 1.5); if (i >= 0 && i < 3 && m.y > 100) tap(i); } }); }

/* =================== CODE KNACKEN – Juwelen-Pins im Holzbrett =================== */
{ let code, gs, cur, cs;
const pal = M.P, NMS = ['Rot', 'Gelb', 'Grün', 'Blau', 'Lila', 'Türkis'], fb = (a, c) => { let bl = 0, wh = 0; const ca = [], cc = []; a.forEach((v, i) => { if (v === c[i]) bl++; else { ca.push(v); cc.push(c[i]); } }); ca.forEach(v => { const j = cc.indexOf(v); if (j >= 0) { wh++; cc.splice(j, 1); } }); return [bl, wh]; };
const sub = () => { if (cur.some(v => v < 0)) return; const [b, w] = fb(cur, code); gs.push({ g: cur.slice(), b, w, t: pnow() }); for (let i = 0; i < b + w; i++) K.beep(i < b ? 760 + i * 90 : 520, i < b ? 800 + i * 90 : 540, .07, 'sine', .05, .06 + i * .09); cur = [-1, -1, -1, -1]; cs = [1, 1, 1, 1]; M.beep(440, 560, .06); if (b === 4) { REG.hit(); X.celebrate(false); end((9 - gs.length) * 100, ['In ' + gs.length + ' Versuchen']); } else if (gs.length >= 8) { REG.miss(); end(0, ['Code war: ' + code.map(c => NMS[c]).join(' ')]); } };
const geo = () => { const rh = Math.min(K.land ? 46 : 56, (K.H - 330) / 9), sp = Math.min(K.land ? 48 : 58, rh * 1.15 + 2), fw = rh * .72, bw = 26 + 4 * sp + fw + 62, bx = K.W / 2 - bw / 2, top = 92, sx0 = bx + 26 + sp / 2 + 18, fbx = sx0 + 3.5 * sp + rh * .62;
  return { rh, sp, fw, bw, bx, top, sx0, fbx, bh: rh * 9 + 22 }; };
/* Brett mit Mulden (einmal gerendert) */
const boardS = q => spr('mmb', q.bw, q.bh, () => { for (let r = 0; r < 8; r++) { const y = 11 + q.rh * (r + 1) + q.rh / 2, ox = q.sx0 - q.bx;
    for (let i = 0; i < 4; i++) L.hole(ox + i * q.sp, y + 1, q.rh * .3, q.rh * .24, { rim: 'rgba(246,227,161,.3)' });
    for (let i = 0; i < 4; i++) L.hole(q.fbx - q.bx + (i % 2) * q.rh * .34, y - q.rh * .17 + Math.floor(i / 2) * q.rh * .34, 3.4, 2.8, { rim: 'rgba(246,227,161,.25)' });
    K.stxt(String(r + 1), 27, y + 5, 14, 'rgba(246,227,161,.55)', 'center', '400'); }
  const g = K.ctx; g.strokeStyle = 'rgba(246,227,161,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(q.fbx - q.bx - q.rh * .4, 11 + q.rh); g.lineTo(q.fbx - q.bx - q.rh * .4, 11 + q.rh * 9); g.stroke(); });
REG.add({ kul: 1, id: 'mastermind', start() { RID++; code = [0, 0, 0, 0].map(() => rnd(6)); gs = []; cur = [-1, -1, -1, -1]; cs = [1, 1, 1, 1]; },
  draw(now) { const q = geo(), { rh, sp, top } = q, gr = rh * .33;
    stage(q.bx, top - 10, q.bw, q.bh + 6, 'walnut');
    RAW(() => { ctx.drawImage(boardS(q), q.bx, top - 11, q.bw, q.bh);
      /* verdeckter Code oben */
      const cy = top + rh * .5 + 2; if (M.over()) code.forEach((v, i) => gemAt(q.sx0 + i * sp, cy, gr, pal[v], CUTS[v])); else { L.plate(q.sx0 - sp * .5, cy - rh * .36, sp * 4, rh * .72, { label: '?   ?   ?   ?', size: Math.round(rh * .4), serif: true }); }
      for (let r = 0; r < 8; r++) { const y = top + rh * (r + 1) + rh / 2, g = gs[r], c = r === gs.length ? cur : g && g.g;
        if (c === cur && !M.over()) { ctx.strokeStyle = `rgba(246,227,161,${.5 + .2 * Math.sin(now / 260)})`; ctx.lineWidth = 1.6; rrp(ctx, q.sx0 - sp * .55, y - rh * .48, sp * 4.1, rh * .96, rh * .3); ctx.stroke(); }
        if (c) for (let i = 0; i < 4; i++) { const v = c[i]; if (v < 0) continue; const s = c === cur ? cs[i] : 1, rr = gr * s; if (rr > 1) gemAt(q.sx0 + i * sp, y - (c === cur ? (1 - s) * 10 : 0), rr, pal[v], CUTS[v]); }
        if (g) for (let i = 0; i < 4; i++) { const e = RM() ? 1 : clamp((now - g.t - i * 90) / 200, 0, 1), px = q.fbx + (i % 2) * rh * .34, py = y - rh * .17 + Math.floor(i / 2) * rh * .34; if (e > 0 && i < g.b + g.w) { const k = e * (1 + .4 * Math.sin(e * PI)); ballAt(px, py - 1, Math.max(1, 3.6 * k), i < g.b ? '#f4ecd8' : 'gold'); } } }
      /* Samt-Schale mit den Farb-Juwelen */ });
    const py = K.H - 130, ps = Math.min(56, (K.W - 40) / 6); { const w = ps * 6 + 28, h = 66; ctx.drawImage(spr('mmt', w + 40, h + 40, c => { c.translate(20, 12); c.save(); c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 16; c.shadowOffsetY = 8; c.fillStyle = '#3d2c0c'; rrp(c, 0, 6, w, h, 20); c.fill(); c.restore(); c.fillStyle = goldGrad(c, 0, 0, w, h); rrp(c, 0, 0, w, h, 20); c.fill(); const v = c.createRadialGradient(w / 2, h * .3, 0, w / 2, h / 2, w * .6); v.addColorStop(0, '#7d2034'); v.addColorStop(1, '#2e0811'); c.fillStyle = v; rrp(c, 6, 6, w - 12, h - 12, 15); c.fill(); const t = c.createLinearGradient(0, 6, 0, 22); t.addColorStop(0, 'rgba(0,0,0,.5)'); t.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = t; rrp(c, 6, 6, w - 12, 20, 12); c.fill(); }), K.W / 2 - w / 2 - 20, py - 34 - 12, w + 40, h + 40); }
    pal.forEach((c, i) => { const x = K.W / 2 + (i - 2.5) * ps, st = K.btnFx(x, py, 46, 46); RAW(() => { if (st.h > .05) L.glow(x, py, 30, c, .22 * st.h); gemAt(x, py - 2 - st.h * 3, 17 * (st.sc || 1), c, CUTS[i]); }); K.addBtn(x - 23, py - 23, 46, 46, () => { if (M.over()) return; const k = cur.indexOf(-1); if (k >= 0) { cur[k] = i; cs[k] = 0; tw(cs, { [k]: 1 }, 300, 'back'); M.beep(520 + i * 40, 600 + i * 40, .06); const q = geo(); X.burst(q.sx0 + k * q.sp, q.top + q.rh * (gs.length + 1) + q.rh / 2, { n: 7, speed: 80, life: 420, size: .55, gravity: 30 }); } }, st); });
    btn('Löschen', K.W / 2 - 90, py + 66, 150, 44, () => { for (let i = 3; i >= 0; i--) if (cur[i] >= 0) { cur[i] = -1; cs[i] = 1; break; } }, { size: 15 }); btn('Prüfen', K.W / 2 + 90, py + 66, 150, 44, sub, { size: 15, primary: !cur.includes(-1) }); hud('Versuch ' + Math.min(8, gs.length + 1) + ' von 8'); } }); }

/* =================== HÖHER ODER TIEFER – plastische Karten auf Filz =================== */
{ let hs = [], hT = -1e9, cur, cs0, nx, ns, sc, ph, tm, okv, an, cw = 116, ch = 164, OFF = 132; const nm = v => ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'][v];
const suit = (c, s, x, y, r, col) => { c.fillStyle = col; c.beginPath();
  if (s === 0) { c.moveTo(x, y + r * .95); c.bezierCurveTo(x - r * 1.45, y - r * .05, x - r * .7, y - r * 1.2, x, y - r * .42); c.bezierCurveTo(x + r * .7, y - r * 1.2, x + r * 1.45, y - r * .05, x, y + r * .95); }
  else if (s === 1) { c.moveTo(x, y - r); c.quadraticCurveTo(x + r * .3, y - r * .3, x + r * .75, y); c.quadraticCurveTo(x + r * .3, y + r * .3, x, y + r); c.quadraticCurveTo(x - r * .3, y + r * .3, x - r * .75, y); c.quadraticCurveTo(x - r * .3, y - r * .3, x, y - r); }
  else if (s === 2) { c.moveTo(x, y - r); c.bezierCurveTo(x + r * 1.45, y + r * .05, x + r * .7, y + r * 1.05, x, y + r * .4); c.bezierCurveTo(x - r * .7, y + r * 1.05, x - r * 1.45, y + r * .05, x, y - r); c.moveTo(x, y + r * .2); c.lineTo(x + r * .32, y + r); c.lineTo(x - r * .32, y + r); }
  else { const q = r * .36; c.arc(x, y - r * .45, q, 0, TAU); c.moveTo(x - r * .45 + q, y + r * .12); c.arc(x - r * .45, y + r * .12, q, 0, TAU); c.moveTo(x + r * .45 + q, y + r * .12); c.arc(x + r * .45, y + r * .12, q, 0, TAU); c.moveTo(x, y); c.lineTo(x + r * .3, y + r); c.lineTo(x - r * .3, y + r); }
  c.closePath(); c.fill(); };
const hf = mkey(key => (c, w, h) => RAW(() => { const [v, s] = key.split('_').map(Number), red = s < 2, ink = red ? '#a3243a' : '#17140f', t = nm(v); ivoryFace(c, w, h);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink; c.font = `600 ${Math.round(w * .17)}px ${K.SERIF}`; c.fillText(t, w * .16, h * .11); suit(c, s, w * .16, h * .22, w * .055, ink);
  c.save(); c.translate(w, h); c.rotate(PI); c.fillStyle = ink; c.fillText(t, w * .16, h * .11); suit(c, s, w * .16, h * .22, w * .055, ink); c.restore();
  if (v > 10) { c.strokeStyle = 'rgba(156,122,36,.8)'; c.lineWidth = 1.5; rrp(c, w * .24, h * .2, w * .52, h * .6, w * .05); c.stroke(); const gg = c.createLinearGradient(0, h * .2, 0, h * .8); gg.addColorStop(0, 'rgba(212,175,55,.12)'); gg.addColorStop(1, 'rgba(212,175,55,.28)'); c.fillStyle = gg; c.fill(); }
  if (v === 1) { suit(c, s, w / 2, h / 2, w * .24, ink); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(w * .45, h * .42, w * .05, 0, TAU); c.fill(); }
  else { c.fillStyle = ink; c.font = `400 ${Math.round(w * (t.length > 1 ? .38 : .46))}px ${K.SERIF}`; c.fillText(t, w / 2, h * .44); suit(c, s, w / 2, h * .7, w * .1, ink); } }));
const card = (x, y, v, s, o) => X.card3d(ctx, x - cw / 2, y - ch / 2, cw, ch, Object.assign({ key: 'hl' + v + '_' + s + '@' + Math.round(cw), face: hf(v + '_' + s), r: cw * .095 }, o));
const guess = up => { if (ph !== 'ask') return; nx = 1 + rnd(13); ns = rnd(4); okv = up ? nx >= cur : nx <= cur; ph = 'fly'; const a = an = { u: 0, f: 0, s: 0, sh: 0 };
  tw(a, { u: 1 }, 420, 'inout', G(() => tw(a, { f: 1 }, 380, 'inout', G(() => { ph = 'res'; tm = .6; M.beep(700, 720, .03); })))); M.beep(350, 420, .05); };
const res = () => { const cx = K.W / 2, cy = K.H * .38; if (okv) { sc++; REG.hit(); X.burst(cx + OFF, cy, { n: 18, speed: 160 }); X.pop('+1', cx + OFF, cy - ch * .62, { size: 26 }); ph = 'shift'; const a = an; tw(a, { s: 1 }, 320, 'inout', G(() => { hs.push([cur, cs0]); if (hs.length > 7) hs.shift(); hT = pnow(); cur = nx; cs0 = ns; an = null; ph = 'ask'; })); } else { REG.miss(); X.shake(6, 260); an.sh = pnow(); ph = 'fail'; tm = .9; } };
REG.add({ kul: 1, id: 'higherlower', start() { RID++; cur = 1 + rnd(13); cs0 = rnd(4); sc = 0; ph = 'ask'; tm = 0; an = null; hs = []; },
  draw(now, dt) { const k = Math.max(.62, Math.min(1.2, (K.W - 24) / 460, K.H / 560)); cw = 116 * k; ch = 164 * k; OFF = 132 * k; const cx = K.W / 2, cy = K.H * .38;
    if (ph === 'res') { tm -= dt; if (tm <= 0) res(); } else if (ph === 'fail') { tm -= dt; if (tm <= 0) { ph = 'x'; end(sc * 10, [sc + ' in Folge']); } }
    const sw = 2 * OFF + cw + 64; stage(cx - sw / 2, cy - ch / 2 - 34, sw, ch + 68, 'felt');
    RAW(() => { L.text('Stapel', cx - OFF, cy + ch / 2 + 22 * k, 13, GL, { sans: true, weight: 600 }); L.text('Nächste', cx + OFF, cy + ch / 2 + 22 * k, 13, GL, { sans: true, weight: 600 });
      if (ph === 'ask') { ctx.strokeStyle = `rgba(246,227,161,${.28 + .12 * Math.sin(now / 300)})`; ctx.lineWidth = 1.4; ctx.setLineDash([6, 6]); rrp(ctx, cx + OFF - cw / 2, cy - ch / 2, cw, ch, 11); ctx.stroke(); ctx.setLineDash([]); L.text('?', cx + OFF, cy + 2, 54 * k, GL); } });
    for (let j = 4; j >= 0; j--) card(cx - OFF - j * 1.4, cy - j * 2.2, 0, 0, { flip: 0, shadow: j === 0, key: 'hlb' + Math.round(cw), face: null }); /* Stapel */
    const s = an ? an.s : 0; ctx.save(); ctx.globalAlpha = 1 - s; card(cx - s * OFF, cy, cur, cs0); ctx.restore();
    if (an) { const u = an.u, e = Math.sin(PI * u); let dx = 0; if (an.sh) { const t = (now - an.sh) / 420; if (t < 1) dx = Math.sin(t * 34) * 6 * (1 - t); }
      if (ph === 'res' || ph === 'fail' || ph === 'shift') RAW(() => L.glow(cx + OFF - s * OFF, cy, ch * .75, okv ? PL.smaragdLight : PL.rubinLight, .28));
      card(cx - OFF + (OFF * 2) * u - s * OFF + dx, cy - e * 38, nx, ns, { flip: an.f, lift: Math.max(e * .9, Math.sin(PI * an.f) * .5), tilt: e * .25 * (1 - u) }); }
    const by = Math.max(cy + ch / 2 + 92, K.H * .76);
    REG.serie(cx, cy - ch / 2 - 58); if (!K.land && hs.length) { const mw = 40, mh = 56, n = hs.length, hy = cy + ch / 2 + 78, u = RM() ? 1 : X.EASE.back(clamp((now - hT) / 320, 0, 1)); hs.forEach((q, i) => { const lst = i === n - 1, k = lst ? u : 1; ctx.save(); ctx.globalAlpha = (.45 + .55 * (i + 1) / n) * clamp(k, 0, 1); X.card3d(ctx, cx + (i - (n - 1) / 2) * 46 - mw / 2, hy + (1 - k) * -40, mw, mh, { key: 'hlm' + q[0] + '_' + q[1], face: hf(q[0] + '_' + q[1]), r: 5 }); ctx.restore(); }); }
    if (ph === 'ask') { btn('▲  Höher', cx - 100, by, 170, 60, () => guess(true), { size: 20, primary: true }); btn('▼  Tiefer', cx + 100, by, 170, 60, () => guess(false), { size: 20 }); }
    else if (ph === 'res' || ph === 'fail' || ph === 'shift') RAW(() => L.plate(cx - 90, by - 22, 180, 44, { label: okv ? 'Richtig' : 'Falsch', size: 22, serif: true, color: okv ? PL.smaragdLight : ROSE }));
    T('Gleich zählt als richtig  ·  Ass niedrig, König hoch', cx, by + 52, 13, TX, 'center', '500'); hud(sc + ' in Folge'); } }); }

/* =================== SCHWEINEWÜRFELN – plastischer Würfel in der Samtschale =================== */
{ let p, c, pts, die, turn, tm, msg, rolling, rd, rn, dw, flash = -1e9, ld = -1e9; const PG = () => K.land ? { w: 250, h: 196, s: 84, ty: 322 } : { w: 330, h: 262, s: 118, ty: 400 };
const hold = () => { if (rolling || turn !== 'p') return; p += pts; if (pts) { X.pop('+' + pts, K.W / 2, PG().ty - 8, { size: 28 }); X.burst(K.W / 2, PG().ty, { n: 16, speed: 180, w: 160 }); M.beep(660, 880, .08); } pts = 0; if (p >= 50) { REG.hit(); X.celebrate(false); end(100 + (50 - c) * 2, ['Du: ' + p + '  Gegner: ' + c]); return; } turn = 'c'; tm = .8; msg = ''; };
const land = who => { rolling = false; ld = pnow(); { const g = PG(); X.burst(K.W / 2, 90 + g.h * .5 + g.s * .55, { n: 10, speed: 120, life: 420, size: .6, gravity: 20, w: g.s * .8 }); K.beep(150, 90, .09, 'triangle', .09); } if (die === 1) { pts = 0; msg = who === 'p' ? 'Eine 1 – Zug verloren' : 'Gegner würfelt eine 1'; turn = who === 'p' ? 'c' : 'p'; tm = .8; REG.miss(); X.shake(8, 300); flash = pnow(); } else { pts += die; M.beep(560 + die * 30, 600 + die * 30, .04); if (who === 'c') tm = .7; } };
const roll = who => { if (rolling) return; die = 1 + rnd(6); rolling = true; dw = who; rn++; msg = ''; const d = rd = { t: 0 }; M.beep(300, 200, .08, 'square', .04); tw(d, { t: 1 }, 900, 'linear', G(() => land(who))); };
const track = (y, label, val, pend, colr, act) => { const w = Math.min(300, K.W - 172), x = K.W / 2 - w / 2 + 10, h = 16;
  ctx.textAlign = 'right'; K.txt(label, x - 12, y + 5, 14, act ? GL : TX, 'right', '600');
  ctx.fillStyle = 'rgba(0,0,0,.55)'; rrp(ctx, x, y - h / 2, w, h, h / 2); ctx.fill(); ctx.strokeStyle = 'rgba(246,227,161,.35)'; ctx.lineWidth = 1; ctx.stroke();
  const f = Math.min(1, val / 50), f2 = Math.min(1, (val + pend) / 50);
  if (f2 > f) { ctx.fillStyle = SH(colr, 1.4, .35); rrp(ctx, x + 2, y - h / 2 + 2, Math.max(h - 4, (w - 4) * f2), h - 4, (h - 4) / 2); ctx.fill(); }
  if (f > 0) { const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, SH(colr, 1.5)); g.addColorStop(.5, colr); g.addColorStop(1, SH(colr, .55)); ctx.fillStyle = g; rrp(ctx, x + 2, y - h / 2 + 2, Math.max(h - 4, (w - 4) * f), h - 4, (h - 4) / 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(246,227,161,.35)'; for (let i = 1; i < 5; i++) ctx.fillRect(x + w * i / 5, y - h / 2 - 3, 1, 3);
  ballAt(x + 2 + (w - 4) * f, y, 7.5, colr); gemAt(x + w + 16, y, 7, '#d4af37', 'round'); K.txt(String(val), x + w + 34, y + 5, 15, IV, 'left', '700'); };
REG.add({ kul: 1, id: 'pig', start() { RID++; p = 0; c = 0; pts = 0; die = 0; turn = 'p'; tm = 0; msg = ''; rolling = false; rd = { t: 1 }; rn = 0; dw = 'p'; flash = -1e9; },
  draw(now, dt) { const cx = K.W / 2, cp = dw === 'c';
    const G0 = PG(), dy0 = 90 + G0.h * .46, sq = RM() ? 0 : clamp(1 - (now - ld) / 260, 0, 1), z = Math.sin(sq * PI) * .09; stage(cx - G0.w / 2, 90, G0.w, G0.h, 'velvet');
    RAW(() => { const fe = (now - flash) / 600; if (fe < 1) L.glow(cx, dy0 + 6, G0.w * .52, PL.rubinLight, .4 * (1 - fe));
      ctx.save(); if (!die) ctx.globalAlpha = .55; ctx.translate(cx, dy0 + G0.s * .6); ctx.scale(1 + z, 1 - z); ctx.translate(-cx, -dy0 - G0.s * .6); X.die3d(ctx, cx, dy0, G0.s, { value: die || 5, rollT: rd.t, seed: rn + 1, color: cp ? '#b8283f' : '#efe6d2', pip: cp ? '#f4ecd8' : '#15130f' }); ctx.restore();
      track(G0.ty, 'Du', p, turn === 'p' ? pts : 0, '#d4af37', turn === 'p'); track(G0.ty + 34, 'Gegner', c, turn === 'c' ? pts : 0, '#c62f48', turn === 'c');
      L.plate(cx - 105, G0.ty + 60, 210, 32, { label: 'Runde: +' + pts + (turn === 'c' ? ' (Gegner)' : ''), size: 14, color: GL });
      if (msg) T(msg, cx, G0.ty + 120, 17, msg === 'Gegner behält' ? TX : ROSE, 'center', '600'); });
    const by = Math.max(G0.ty + 158, K.H * .78);
    if (turn === 'p') { if (tm > 0) tm -= dt; if (tm <= 0 && !rolling) { btn('Würfeln', cx - 100, by, 170, 60, () => roll('p'), { size: 20, primary: true }); btn('Behalten', cx + 100, by, 170, 60, hold, { size: 20 }); } else T('…', cx, by, 20, TX); }
    else { if (!rolling) { tm -= dt; if (tm <= 0) { if (pts >= 16 || c + pts >= 50) { c += pts; pts = 0; if (c >= 50) { REG.miss(); end(p, ['Gegner gewinnt: ' + c]); return; } msg = 'Gegner behält'; turn = 'p'; tm = .6; } else roll('c'); } } T('Gegner ist dran', cx, by, 16, TX, 'center', '500'); }
    T('Ziel: 50 Punkte  ·  eine 1 kostet die Runde', cx, by + 50, 13, TX, 'center', '500'); hud('Du ' + p + '  ·  Gegner ' + c); } }); }

/* =================== SCHERE STEIN PAPIER – Duell auf Samt =================== */
{ let sc, lives, me, cp, ph, tm, du; const NM = ['Schere', 'Stein', 'Papier'], IC = [PL.rubinLight, PL.bernstein, PL.tuerkisLight], cw = 100, chh = 140;
const ico = (c, k, x, y, s) => { c.lineCap = 'round'; c.lineJoin = 'round';
  if (k === 0) { for (const sg of [-1, 1]) { c.save(); c.translate(x, y + s * .05); c.rotate(sg * .36);
      const bl = c.createLinearGradient(-s * .1, 0, s * .1, 0); bl.addColorStop(0, '#fff4cc'); bl.addColorStop(.5, '#d9b552'); bl.addColorStop(1, '#7a5815'); c.fillStyle = bl; c.beginPath(); c.moveTo(-s * .1, 0); c.quadraticCurveTo(-s * .13, -s * .7, 0, -s * 1.08); c.quadraticCurveTo(s * .1, -s * .62, s * .09, 0); c.closePath(); c.fill(); c.strokeStyle = 'rgba(40,28,8,.6)'; c.lineWidth = 1; c.stroke();
      c.strokeStyle = SH(IC[0], .55); c.lineWidth = s * .14; c.beginPath(); c.ellipse(0, s * .52, s * .2, s * .26, 0, 0, TAU); c.stroke(); c.strokeStyle = SH(IC[0], 1.2); c.lineWidth = s * .08; c.stroke(); c.restore(); }
    const pv = c.createRadialGradient(x - 2, y - 2, 0, x, y, s * .1); pv.addColorStop(0, '#fff'); pv.addColorStop(1, '#9c7a24'); c.fillStyle = pv; c.beginPath(); c.arc(x, y + s * .05, s * .09, 0, TAU); c.fill(); }
  else if (k === 1) { const pts = [], N = 9; for (let i = 0; i < N; i++) { const a = i / N * TAU - PI / 2, rr = s * (.78 + .14 * Math.sin(i * 2.7)); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * .86]); }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 3, y + s * .8, s * .8, s * .18, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(x - s, y - s, x + s, y + s); g.addColorStop(0, SH(IC[1], 1.5)); g.addColorStop(.5, IC[1]); g.addColorStop(1, SH(IC[1], .4)); c.fillStyle = g; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill();
    const ix = x - s * .08, iy = y - s * .12; for (let i = 0; i < N; i++) { const a = pts[i], b = pts[(i + 1) % N], l = .5 + .5 * Math.cos(Math.atan2((a[1] + b[1]) / 2 - y, (a[0] + b[0]) / 2 - x) + 2.3); c.fillStyle = l > .5 ? `rgba(255,255,255,${(l - .5) * .5})` : `rgba(0,0,0,${(.5 - l) * .55})`; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(ix, iy); c.closePath(); c.fill(); }
    c.strokeStyle = SH(IC[1], .45); c.lineWidth = 1; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke();
    const sp = c.createRadialGradient(x - s * .3, y - s * .35, 0, x - s * .3, y - s * .35, s * .35); sp.addColorStop(0, 'rgba(255,255,255,.7)'); sp.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sp; c.beginPath(); c.arc(x - s * .3, y - s * .35, s * .35, 0, TAU); c.fill(); }
  else { c.save(); c.translate(x, y); c.rotate(-.08); const w = s * 1.35, h = s * 1.75, f = s * .38;
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
    const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#d8c9a4'); c.fillStyle = g; c.beginPath(); c.moveTo(-w / 2, -h / 2); c.lineTo(w / 2 - f, -h / 2); c.lineTo(w / 2, -h / 2 + f); c.lineTo(w / 2, h / 2); c.lineTo(-w / 2, h / 2); c.closePath(); c.fill();
    c.fillStyle = '#c4b38a'; c.beginPath(); c.moveTo(w / 2 - f, -h / 2); c.lineTo(w / 2 - f, -h / 2 + f); c.lineTo(w / 2, -h / 2 + f); c.closePath(); c.fill();
    c.strokeStyle = SH(IC[2], .6, .7); c.lineWidth = 1.6; for (let i = 0; i < 5; i++) { const yy = -h / 2 + h * (.25 + i * .13); c.beginPath(); c.moveTo(-w * .34, yy); c.lineTo(w * (i === 4 ? .05 : .34), yy); c.stroke(); }
    const wx = w * .22, wy = h * .32, wg = c.createRadialGradient(wx - 2, wy - 2, 0, wx, wy, s * .2); wg.addColorStop(0, SH(PL.rubinLight, 1.4)); wg.addColorStop(1, SH(PL.rubinLight, .5)); c.fillStyle = wg; c.beginPath(); c.arc(wx, wy, s * .19, 0, TAU); c.fill(); c.strokeStyle = 'rgba(246,227,161,.8)'; c.lineWidth = 1; c.beginPath(); c.arc(wx, wy, s * .11, 0, TAU); c.stroke(); c.restore(); } };
const face = mkey(k => (c, w, h) => RAW(() => { const g = c.createLinearGradient(0, 0, w * .4, h); g.addColorStop(0, '#2c271e'); g.addColorStop(1, '#100e0b'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const gl = c.createRadialGradient(w / 2, h * .42, 0, w / 2, h * .42, w * .55); gl.addColorStop(0, SH(IC[k], 1, .32)); gl.addColorStop(1, SH(IC[k], 1, 0)); c.fillStyle = gl; c.fillRect(0, 0, w, h);
  c.strokeStyle = goldGrad(c, 0, 0, w, h); c.lineWidth = 1.6; rrp(c, w * .06, w * .06, w * .88, h - w * .12, w * .06); c.stroke(); c.strokeStyle = 'rgba(212,175,55,.3)'; c.lineWidth = .8; rrp(c, w * .1, w * .1, w * .8, h - w * .2, w * .04); c.stroke();
  ico(c, k, w / 2, h * .43, w * .25); c.fillStyle = '#f6e3a1'; c.font = `400 ${Math.round(w * .16)}px ${K.SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(NM[k], w / 2, h * .84); }));
const reveal = () => { const r = (me - cp + 3) % 3, cx = K.W / 2, cy = K.H * .32; if (r === 1) { sc++; REG.hit(); tw(du, { lm: 1 }, 380, 'back'); X.burst(cx - 80, cy, { n: 18, speed: 160 }); X.pop('+1', cx - 80, cy - 90, { size: 24 }); } else if (r === 2) { lives--; REG.miss(); X.shake(6, 260); tw(du, { lc: 1 }, 380, 'back'); } else { tw(du, { lm: .35, lc: .35 }, 300, 'out'); } ph = 'show'; tm = 1.2; };
const play = k => { if (ph !== 'pick' || M.over()) return; ph = 'duel'; me = k; cp = rnd(3); const d = du = { a: 0, f: 0, lm: 0, lc: 0 }; M.beep(500, 600, .05); d.b = 0; tw(d, { a: 1 }, 260, 'out', G(() => { [0, 1, 2].forEach(i => K.beep(260 + i * 60, 200 + i * 60, .06, 'triangle', .06, i * .13)); tw(d, { b: 1 }, RM() ? 1 : 390, 'linear', G(() => tw(d, { f: 1 }, 300, 'inout', G(reveal)))); })); };
REG.add({ kul: 1, id: 'rps', start() { RID++; sc = 0; lives = 3; me = -1; cp = -1; ph = 'pick'; tm = 0; du = null; },
  draw(now, dt) { const cx = K.W / 2, cy = K.H * .32; if (ph === 'show') { tm -= dt; if (tm <= 0) { if (lives <= 0) { ph = 'x'; end(sc * 10, [sc + ' Siege']); return; } ph = 'pick'; du = null; me = -1; } }
    const sw = Math.min(400, K.W - 16); stage(cx - sw / 2, cy - chh / 2 - 48, sw, chh + 88, 'velvet');
    RAW(() => { for (let i = 0; i < 3; i++) gemAt(cx + (i - 1) * 24, 76, 8, i < lives ? '#c62f48' : '#3a352c', 'heart', i < lives ? 1 : .7);
      K.stxt('Du', cx - 80, cy - chh / 2 - 13, 16, GL, 'center', '600'); K.stxt('Gegner', cx + 80, cy - chh / 2 - 13, 16, GL, 'center', '600'); });
    if (du) { const r = (me - cp + 3) % 3, a = du.a, e = K.ease(a), wp = du.b > 0 && du.b < 1 ? -Math.abs(Math.sin(du.b * PI * 3)) * 20 : 0;
      if (ph === 'show' && r) RAW(() => L.glow(r === 1 ? cx - 80 : cx + 80, cy, chh * .8, PL.goldLight, .3));
      ctx.save(); ctx.globalAlpha = a * (ph === 'show' && r === 2 ? .6 : 1); X.card3d(ctx, cx - 80 - cw / 2, cy - chh / 2 + (1 - e) * 150 + wp, cw, chh, { flip: 1, lift: du.lm, key: 'rpsF' + me, face: face(me), r: 10 }); ctx.restore();
      ctx.save(); ctx.globalAlpha = a * (ph === 'show' && r === 1 ? .6 : 1); X.card3d(ctx, cx + 80 - cw / 2, cy - chh / 2 - (1 - e) * 110 + wp, cw, chh, { flip: du.f, lift: Math.max(du.lc, Math.sin(PI * du.f) * .5), key: 'rpsF' + cp, face: face(cp), r: 10 }); ctx.restore();
      RAW(() => { L.coin(cx, cy, 17, { label: 'vs' }); if (ph === 'show') L.plate(cx - 95, cy + chh / 2 + 54, 190, 40, { label: r === 0 ? 'Unentschieden' : r === 1 ? 'Gewonnen' : 'Verloren', size: 19, serif: true, color: r === 1 ? PL.smaragdLight : r === 2 ? ROSE : TX }); }); }
    else RAW(() => { L.text('Wähle deine Karte', cx, cy - 6, 26, GL); L.coin(cx, cy + 40, 15, { label: 'vs', spin: RM() ? 0 : (now / 2600) % 1 }); });
    [0, 1, 2].forEach(k => { const x = cx + (k - 1) * 112, y = Math.max(cy + chh / 2 + 150, K.H * .74), st = K.btnFx(x, y, cw, chh), sel = me === k && ph !== 'pick', pk = ph === 'pick'; ctx.save(); if (!pk && !sel) ctx.globalAlpha = .4;
      X.card3d(ctx, x - cw / 2, y - chh / 2, cw, chh, { flip: 1, rot: (k - 1) * .07, lift: sel ? .8 : pk ? st.h * .5 + st.hold * .2 : 0, tilt: pk && st.h > .05 ? clamp((K.ptr.x - x) / 50, -1, 1) * .35 * st.h : 0, key: 'rpsF' + k, face: face(k), r: 10 }); ctx.restore(); K.addBtn(x - cw / 2, y - chh / 2, cw, chh, () => play(k), st); });
    hud(sc + ' Siege  ·  Leben ' + lives); } }); }

/* =================== SUDOKU 4×4 – Elfenbein- und Saphirsteine auf Nussbaum =================== */
{ let g, fx, sel, t0, pa; const conflict = (r, c) => { const v = g[r][c]; if (!v) return false; for (let i = 0; i < 4; i++) { if (i !== c && g[r][i] === v) return true; if (i !== r && g[i][c] === v) return true; } const br = r - r % 2, bc = c - c % 2; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) if ((br + y !== r || bc + x !== c) && g[br + y][bc + x] === v) return true; return false; };
const gen = () => { const dg = shuffle([0, 1, 2, 3]), bands = pick([[0, 1], [1, 0]]), rows = [], cols = []; bands.forEach(b => shuffle([0, 1]).forEach(i => rows.push(b * 2 + i))); pick([[0, 1], [1, 0]]).forEach(b => shuffle([0, 1]).forEach(i => cols.push(b * 2 + i))); g = rows.map(r => cols.map(c => dg[(2 * (r % 2) + (r >> 1) + c) % 4] + 1)); fx = g.map(r => r.map(() => true)); shuffle(Array.from({ length: 16 }, (_, i) => i)).slice(0, 8).forEach(i => { g[i >> 2][i & 3] = 0; fx[i >> 2][i & 3] = false; }); };
const put = v => { if (!sel) return; const [r, c] = sel; if (fx[r][c]) return; g[r][c] = v; if (v) { M.beep(480 + v * 40, 520 + v * 40, .06); pa[r * 4 + c] = pnow(); const U = [[0, 1, 2, 3].map(i => [r, i]), [0, 1, 2, 3].map(i => [i, c]), [0, 1, 2, 3].map(i => [r - r % 2 + (i >> 1), c - c % 2 + (i & 1)])]; if (conflict(r, c)) { REG.miss(); } else U.forEach(q => { if (q.every(([y, x]) => g[y][x] && !conflict(y, x))) { q.forEach(([y, x], k) => { pa[y * 4 + x] = pnow() + k * 60; }); REG.hit(); } }); } if (g.every((row, r) => row.every((x, c) => x && !conflict(r, c)))) { const s = (pnow() - t0) / 1000; REG.hit(); X.celebrate(false); end(Math.max(50, 600 - s * 4), [Math.round(s) + ' Sekunden']); } };
/* Spielstein: Elfenbein (vorgegeben), Saphir (eigene Zahl), Rubin (Konflikt), Onyx (Taste) */
const KC = { f: '#efe6d2', u: '#2f6fd0', e: '#c62f48', k: '#2b2721' };
const stone = (kind, v, w) => spr('sd' + kind + v, w + 10, w + 14, (q) => { L.tile(4, 3, w, w, KC[kind], { depth: Math.max(3, w * .07) }); if (v !== '' && v != null) { q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `500 ${Math.round(w * .58)}px ${K.SERIF}`;
  if (kind === 'f') { q.fillStyle = 'rgba(255,255,255,.7)'; q.fillText(v, 4 + w / 2 + .8, 3 + w / 2 + 2.6); q.fillStyle = '#2a2116'; q.fillText(v, 4 + w / 2, 3 + w / 2 + 1.8); }
  else { q.fillStyle = 'rgba(0,0,0,.35)'; q.fillText(v, 4 + w / 2 + .8, 3 + w / 2 + 2.8); q.fillStyle = kind === 'k' ? '#f6e3a1' : '#fbf3dc'; q.fillText(v, 4 + w / 2, 3 + w / 2 + 1.8); } } });
REG.add({ kul: 1, id: 'sudoku4', start() { RID++; gen(); sel = null; t0 = pnow(); pa = Array(16).fill(-1e9); },
  draw(now) { const gr = M.grid(4); this.g = gr; const pd = 14, tw2 = gr.c - 14; stage(gr.x0 - pd, gr.y0 - pd, gr.s + 2 * pd, gr.s + 2 * pd, 'walnut');
    const sv = sel ? g[sel[0]][sel[1]] : 0;
    RAW(() => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = gr.x0 + c * gr.c, y = gr.y0 + r * gr.c, s = sel && sel[0] === r && sel[1] === c;
        ctx.fillStyle = 'rgba(20,10,4,.42)'; rrp(ctx, x + 5, y + 5, gr.c - 10, gr.c - 10, 10); ctx.fill(); ctx.strokeStyle = 'rgba(255,230,180,.08)'; ctx.lineWidth = 1; rrp(ctx, x + 5.5, y + 6, gr.c - 11, gr.c - 11, 10); ctx.stroke();
        if (s) { L.glow(x + gr.c / 2, y + gr.c / 2, gr.c * .62, GL, .22 + .08 * Math.sin(now / 200)); ctx.strokeStyle = GL; ctx.lineWidth = 2; rrp(ctx, x + 4, y + 4, gr.c - 8, gr.c - 8, 11); ctx.stroke(); }
        const v = g[r][c]; if (v) { const e = RM() ? 1 : Math.max(0, (now - pa[r * 4 + c]) / 300), k = e < 1 ? 1 + .25 * Math.sin(PI * e) : 1, kind = conflict(r, c) ? 'e' : fx[r][c] ? 'f' : 'u', sp = stone(kind, v, tw2), W2 = (tw2 + 10) * k, H2 = (tw2 + 14) * k, lift = e < 1 ? Math.sin(PI * e) * 8 : 0;
          ctx.drawImage(sp, x + gr.c / 2 - W2 / 2, y + gr.c / 2 - H2 / 2 + 2 - lift, W2, H2); if (sv && v === sv && !s) { ctx.strokeStyle = 'rgba(246,227,161,.5)'; ctx.lineWidth = 1.4; rrp(ctx, x + 6, y + 6, gr.c - 12, gr.c - 12, 9); ctx.stroke(); } } }
      /* Messing-Einlagen zwischen den 2×2-Blöcken */
      const mx = gr.x0 + gr.s / 2, my = gr.y0 + gr.s / 2; ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(mx - 1, gr.y0 + 4, 4, gr.s - 6); ctx.fillRect(gr.x0 + 4, my - 1, gr.s - 6, 4);
      ctx.fillStyle = gcache('sdv' + Math.round(mx), () => goldGrad(ctx, mx - 2, 0, mx + 2, 0)); ctx.fillRect(mx - 2, gr.y0 + 2, 4, gr.s - 4); ctx.fillStyle = gcache('sdh' + Math.round(my), () => goldGrad(ctx, 0, my - 2, 0, my + 2)); ctx.fillRect(gr.x0 + 2, my - 2, gr.s - 4, 4); ballAt(mx, my, 5, 'gold'); });
    const by = gr.y0 + gr.s + 62, sp = Math.min(66, (K.W - 30) / 5), kw = 50;
    [1, 2, 3, 4, 0].forEach((v, i) => { const x = K.W / 2 + (i - 2) * sp, st = K.btnFx(x, by, kw + 4, kw + 4), s = (st.sc || 1) * (1 + st.h * .05); RAW(() => { const im = stone(v ? 'f' : 'k', v || '×', kw), W2 = (kw + 10) * s, H2 = (kw + 14) * s; ctx.drawImage(im, x - W2 / 2, by - H2 / 2 - st.h * 3, W2, H2); }); K.addBtn(x - kw / 2 - 2, by - kw / 2 - 2, kw + 4, kw + 4, () => { if (!M.over()) put(v); }, st); });
    { const hy = Math.min(K.H - 24, by + 62), fr = sel && !fx[sel[0]][sel[1]]; RAW(() => L.text(fr ? 'Jede Zahl einmal pro Zeile, Spalte und Block' : 'Tippe ein leeres Feld an', K.W / 2, hy, 16, GL)); } hud(Math.round((pnow() - t0) / 1000) + ' s'); },
  down(m) { const i = M.cell(m, this.g); if (i >= 0) sel = [i >> 2, i & 3]; }, key(e) { if (/^[1-4]$/.test(e.key)) put(+e.key); if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0); } }); }
})();
