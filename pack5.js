(() => {
const M = Mini, K = M.K, ctx = M.ctx, { rnd, pick } = M, end = (s, l) => { if (!M.over()) REG.fin(s); M.end(s, l); }, rf = (a, b) => a + Math.random() * (b - a);
const PL = K.PAL, IV = PL.ivory;
const L = window.Lux3D;
const J = L ? L.PAL : { gold: '#d4af37', goldL: '#f6e3a1', goldD: '#9c7a24', rubin: '#c62f48', bernstein: '#e09a2b', smaragd: '#1f9a62', saphir: '#2f6fd0', amethyst: '#8b5bd6', tuerkis: '#22a9b8', perle: '#efe6d2', onyx: '#15130f', ivory: '#f4ecd8' };
const LX = [J.rubin, J.bernstein, J.smaragd, J.saphir, J.amethyst, J.tuerkis];
const FX = K.fx, RED = () => !!(FX && FX.reduced), TAU = Math.PI * 2;
const RAW = f => (window.__luxRaw ? window.__luxRaw(f) : f());
const SH = (c, f, a) => (L ? L.shade(c, f, a) : c);
const cl = (v, a, b) => Math.max(a, Math.min(b, v)), eo = t => 1 - Math.pow(1 - cl(t, 0, 1), 3), eb = t => { t = cl(t, 0, 1); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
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

const INK = '#2a1d05', DIM = '#110f0c';
const rr = (x, y, w, h, r) => { if (L) L.rr(x, y, w, h, r); else { ctx.beginPath(); ctx.rect(x, y, w, h); } };

/* ---------- gemeinsame Helfer (lokal für Paket 5) ---------- */
const tx = (t, x, y, s, col = IV, o = {}) => RAW(() => { ctx.save(); ctx.font = `${o.w || 600} ${s}px ${o.serif ? K.SERIF : K.FONT}`; ctx.textAlign = o.al || 'center'; ctx.textBaseline = 'middle';
  if (o.sh !== false) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = Math.min(10, s * .22); ctx.shadowOffsetY = Math.max(1, s * .05); }
  if (o.a != null) ctx.globalAlpha *= o.a; ctx.fillStyle = col; ctx.fillText(String(t), x, y); ctx.restore(); });
/* Sprite-Cache: statische 3D-Teile einmal zeichnen, danach nur noch drawImage */
const SP = new Map();
const spr = (key, w, h, pad, fn) => { const s = K.scale || 1, k = key + '|' + Math.round(w * 2) + 'x' + Math.round(h * 2) + '@' + s.toFixed(2); let c = SP.get(k);
  if (!c) { c = document.createElement('canvas'); c.__off = 1; c.width = Math.max(1, Math.ceil((w + 2 * pad) * s)); c.height = Math.max(1, Math.ceil((h + 2 * pad) * s)); const g = c.getContext('2d'); g.scale(s, s); g.translate(pad, pad);
    K.withCtx(g, () => RAW(() => fn(g))); if (SP.size > 420) SP.clear(); SP.set(k, c); }
  return c; };
const dspr = (c, x, y, w, h, pad) => ctx.drawImage(c, x - pad, y - pad, w + 2 * pad, h + 2 * pad);
/* extrudierter Block (gecacht) mit optionaler Gravur */
const blk = (x, y, w, h, col, o = {}) => { if (!L) { M.R(x, y, w, h, 8, col); return; }
  const d = o.depth == null ? Math.max(3, Math.min(10, Math.min(w, h) * .16)) : o.depth, pad = d + 9, r = o.r == null ? Math.min(w, h) * .16 : o.r;
  const key = 'b' + col + '|' + d.toFixed(1) + '|' + r.toFixed(1) + '|' + (o.label == null ? '' : o.label) + '|' + (o.lc || '') + '|' + (o.ls || 0) + (o.serif ? 's' : '') + (o.gem || '');
  const c = spr(key, w, h, pad, g => { L.block(0, 0, w, h, col, { depth: d, r });
    if (o.gem) L.gem(w / 2, h / 2 - h * .02, Math.min(w, h) * .27, SH(col, 1.25), { cut: o.gem, shadow: false, sparkle: false });
    if (o.label != null && o.label !== '') { const ls = o.ls || h * .5; g.font = `${o.serif ? 500 : 700} ${ls}px ${o.serif ? K.SERIF : K.FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(o.label, w / 2, h / 2 + 1.5); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillText(o.label, w / 2, h / 2 - .6); g.fillStyle = o.lc || IV; g.fillText(o.label, w / 2, h / 2 + .4); } });
  dspr(c, x, y, w, h, pad); };
/* Kugel (gecacht) */
const sph = (x, y, r, col, o = {}) => { if (!L) { M.C(x, y, r, col); return; } const pad = r * .8 + 4, c = spr('s' + col + (o.ns ? 'n' : ''), r * 2, r * 2, pad, () => L.sphere(r, r, r, col, { shadow: !o.ns })); dspr(c, x - r, y - r, r * 2, r * 2, pad); };
/* 3D-Knopf (gold = primary, sonst Onyx) – drückt sich beim Antippen ein */
const b3 = (label, x, y, w, h, fn, o = {}) => { const st = K.btnFx(x, y, w, h), p = cl(st.hold + st.pulse, 0, 1), d0 = o.depth || Math.max(4, Math.min(9, h * .15)), dd = d0 * (1 - .75 * p);
  const col = o.col || (o.primary ? J.gold : '#2c2620'), ty = y - h / 2 - d0 / 2 + (d0 - dd), lc = o.lc || (o.primary ? INK : (o.dim ? 'rgba(239,230,210,.38)' : '#efe6d2')), rad = o.r == null ? Math.min(14, h * .3) : o.r;
  blk(x - w / 2, ty, w, h, col, { depth: dd, r: rad, label: o.icon ? '' : label, lc, ls: o.size || Math.min(20, h * .4), serif: o.serif });
  if (o.icon) o.icon(x, ty + h / 2, lc);
  if (st.h > .03 && L) RAW(() => { ctx.save(); ctx.globalAlpha = st.h * .55; ctx.strokeStyle = J.goldL; ctx.lineWidth = 1.4; rr(x - w / 2 - 1, ty - 1, w + 2, h + 2, rad + 1); ctx.stroke(); ctx.restore(); });
  K.addBtn(x - w / 2, y - h / 2 - d0 / 2, w, h + d0, () => { if (!M.over()) fn(); }, st); };
/* HUD-Schild hinter dem Kopftext */
const hudp = s => { if (!L) { M.hud(s); return; } ctx.font = `600 17px ${K.FONT}`; const mw = K.W - 132, m = ctx.measureText(s).width, z = m > mw - 26 ? Math.max(10, 17 * (mw - 26) / m) : 17, w = Math.min(mw, Math.ceil((m + 44) / 8) * 8); dspr(spr('hud', w, 36, 22, () => L.plate(0, 0, w, 36, { r: 18 })), K.W / 2 - w / 2, 16, w, 36, 22); tx(s, K.W / 2, 35, z, J.goldL, { sh: false }); };
/* Spieltisch-Fläche: gleiche Maße wie Lux3D.stage */
const area = (o = {}) => { const W = K.W, H = K.H, pad = o.pad == null ? Math.min(W, H) * .03 : o.pad, x = o.x == null ? pad : o.x, y = o.y == null ? Math.max(70, pad) : o.y, w = o.w == null ? W - 2 * x : o.w, h = o.h == null ? H - y - pad : o.h, rim = Math.max(8, Math.min(18, Math.min(w, h) * .028));
  return { x: x + rim, y: y + rim, w: w - 2 * rim, h: h - 2 * rim }; };
const stage = (mat, o = {}) => { if (!L) return area(o); return L.stage(Object.assign({ mat }, o)); };
/* Tastatur aus 3D-Tasten (Layout wie M.kb) */
const ROWS = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'];
const kb3 = (y, st, fn, special, hot, aw) => { const W = K.W, kw = Math.min(44, ((aw || W - 12) - 8) / 10 - 4), kh = kw * 1.25, kd = Math.max(4, kh * .13);
  ROWS.forEach((r, i) => { const x0 = W / 2 - r.length * (kw + 4) / 2 + 2, yy = y + i * (kh + 5) + kh / 2;
    [...r].forEach((ch, j) => { const c = st && st[ch], hk = hot && hot.k === ch && K.frameNow - hot.t < 160; b3(ch, x0 + j * (kw + 4) + kw / 2, yy, kw, kh, () => fn(ch), { col: hk ? J.goldD : (c || '#2c2620'), r: 7, size: Math.min(18, kw * .46), dim: c === DIM, depth: kd }); });
    if (special && i === 2) { b3('OK', x0 - 4 - kw * .75, yy, kw * 1.5, kh, () => fn('ENTER'), { primary: true, r: 7, size: 14, depth: kd });
      b3('⌫', x0 + r.length * (kw + 4) + kw * .75, yy, kw * 1.5, kh, () => fn('BACK'), { r: 7, size: 16, depth: kd }); } });
  return y + 3 * (kh + 5); };
/* Zeitleiste als goldene Rille */
const gauge = (x, y, w, f, col) => RAW(() => { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(x, y, w, 10, 5); ctx.fill(); ctx.strokeStyle = 'rgba(246,227,161,.28)'; ctx.lineWidth = 1; rr(x + .5, y + .5, w - 1, 9, 4.5); ctx.stroke();
  const fw = Math.max(0, (w - 4) * cl(f, 0, 1)); if (fw > 2) { const g = ctx.createLinearGradient(0, y + 2, 0, y + 8); g.addColorStop(0, SH(col, 1.5)); g.addColorStop(.5, col); g.addColorStop(1, SH(col, .6)); ctx.fillStyle = g; rr(x + 2, y + 2, fw, 6, 3); ctx.fill(); }
  ctx.restore(); });
const flash = (col, a) => { if (a <= 0) return; RAW(() => { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, K.W, K.H); ctx.restore(); }); };
const burst = (x, y, n = 14, o = {}) => FX.burst(x, y, Object.assign({ n, speed: 170, life: 700, size: .8, gravity: 160 }, o));
/* kleine Edelstein-Splitter in Spielfarbe */
const shards = [];
const shardBurst = (x, y, col, n = 6, sp = 160) => { if (RED() || !L) return; for (let i = 0; i < n; i++) { const a = rf(0, TAU), v = rf(.3, 1) * sp; shards.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .5, l: rf(.5, .9), col, r: rf(3, 6), rot: rf(0, 6) }); } if (shards.length > 160) shards.splice(0, shards.length - 160); };
const drawShards = dt => { for (let i = shards.length - 1; i >= 0; i--) { const s = shards[i]; s.l -= dt; if (s.l <= 0) { shards.splice(i, 1); continue; } s.vy += 520 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += dt * 8;
  const a = cl(s.l / .3, 0, 1), c = spr('sh' + s.col, 12, 12, 2, () => L.gem(6, 6, 6, s.col, { cut: 'tri', shadow: false, sparkle: false })); RAW(() => { ctx.save(); ctx.globalAlpha = a; ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.drawImage(c, -s.r - 1, -s.r - 1, s.r * 2 + 2, s.r * 2 + 2); ctx.restore(); }); } };
const clearFx = () => { shards.length = 0; };

/* ======================= Tippen ======================= */
{ let gw = null, iT = -1e9, word, idx, sc, tm, words, fl, wT, hot = { k: '', t: -1e9 };
const nw = () => { word = pick(M.words); idx = 0; wT = K.frameNow; };
const key = k => { if (k.length !== 1) return; hot = { k, t: K.frameNow }; if (k === word[idx]) { idx++; sc++; iT = K.frameNow; M.beep(560 + idx * 30, 620 + idx * 30, .04, 'sine', .045); if (idx >= word.length) { words++; gw = { w: word, t: K.frameNow }; REG.hit(); FX.pop('+1 Wort', K.W / 2, K.H * .24 - 24, { size: 22 }); burst(K.W / 2, K.H * .24 + 30, 16, { w: word.length * 40, h: 20 }); nw(); } } else { fl = .25; sc = Math.max(0, sc - 1); REG.miss(); FX.shake(3, 160); } };
REG.add({ id: 'typing', typing: true, start() { sc = 0; tm = 45; words = 0; fl = 0; gw = null; clearFx(); nw(); },
  draw(now, dt) { tm -= dt; fl = Math.max(0, fl - dt); const A = stage('walnut', { y: 64, pad: K.W < 500 ? 5 : undefined }), cx = K.W / 2;
    gauge(A.x + 24, A.y + 14, A.w - 48, Math.max(0, tm) / 45, tm < 10 ? J.rubin : J.gold);
    const n = word.length, w = Math.min(58, (A.w - 24) / n - 6), h = w * 1.18, y0 = K.H * (K.land ? .24 : .27) - 10;
    if (L) L.shadow(cx, y0 + h + 14, n * (w + 6) * .55, 10, .35);
    [...word].forEach((c, i) => { const age = (now - wT) / 1000 - i * .04, e = RED() ? 1 : eb(age / .32), x = cx + (i - (n - 1) / 2) * (w + 6), done = i < idx, cur = i === idx;
      const sx = cur && fl > 0 ? Math.sin(fl * 60) * 4 : 0, jp = i === idx - 1 && !RED() ? Math.sin(cl((now - iT) / 200, 0, 1) * Math.PI) * 14 : 0, lift = (done ? 0 : cur ? 6 + Math.sin(now / 180) * 1.5 : 2) + jp;
      const col = done ? J.smaragd : cur && fl > 0 ? J.rubin : J.ivory, yy = y0 - lift - (1 - e) * 40;
      RAW(() => { ctx.save(); ctx.globalAlpha = cl(age / .2 + .001, 0, 1);
        if (cur && L) L.glow(x, yy + h / 2, w * 1.1, J.goldL, .22);
        blk(x - w / 2 + sx, yy, w, h, col, { depth: done ? 3 : 7, r: w * .18, label: c, lc: done || (cur && fl > 0) ? IV : INK, ls: w * .58, serif: true });
        ctx.restore(); });
      if (cur) M.R(x - w * .3, y0 + h + 12, w * .6, 3, 1.5, J.gold); });
    if (gw && !RED()) { const u = (now - gw.t) / 560; if (u >= 1) gw = null; else { const m = gw.w.length, w2 = Math.min(58, (A.w - 24) / m - 6); [...gw.w].forEach((c, i) => { const v = cl(u * 1.4 - i * .04, 0, 1); ctx.save(); ctx.globalAlpha = 1 - v; blk(cx + (i - (m - 1) / 2) * (w2 + 6) - w2 / 2, y0 - 14 - 96 * v, w2, w2 * 1.18, J.gold, { depth: 5, r: w2 * .18, label: c, lc: INK, ls: w2 * .58, serif: true }); ctx.restore(); }); } }
    const ly = y0 + h + 44; REG.serie(cx, ly + 92); tx('Tippe das Wort', cx, ly, 15, 'rgba(244,236,216,.7)', { w: 500 });
    if (L) { const pw = 124, gap = 12; L.plate(cx - pw - gap / 2, ly + 22, pw, 42, { label: words + ' Wörter', size: 16, serif: true }); L.plate(cx + gap / 2, ly + 22, pw, 42, { label: sc + ' Zeichen', size: 16, serif: true }); }
    flash(J.rubin, fl * .25);
    kb3(K.H - 190, null, key, false, hot, A.w); hudp(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + words + ' Wörter'); if (tm <= 0) end(sc * 2, [words + ' Wörter  ·  ' + sc + ' Zeichen']); },
  key(e) { if (/^[a-zA-Z]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

/* ======================= Pfeile ======================= */
{ let gho = null, aT = -1e9, d, sc, tm, sx, sy, ang, fb, fbOk, streak; const AN = [Math.PI, -Math.PI / 2, 0, Math.PI / 2], nd = () => { d = rnd(4); };
const ARW = [[1, 0], [.14, -.8], [.14, -.31], [-1, -.31], [-1, .31], [.14, .31], [.14, .8]];
const arrowPath = (cx, cy, s, a, dy = 0) => { const ca = Math.cos(a), sa = Math.sin(a); ctx.beginPath(); ARW.forEach(([x, y], i) => { const X = cx + (x * ca - y * sa) * s, Y = cy + (x * sa + y * ca) * s + dy; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); };
const ans = k => { if (M.over()) return; const cx = K.W / 2, cy = K.H * .38; gho = { a: AN[d], ok: k === d, t: K.frameNow }; aT = K.frameNow; if (k === d) { sc++; streak++; fb = 1; fbOk = true; REG.hit(); burst(cx, cy, 10, { speed: 220, life: 500 }); if (streak > 2 && streak % 5 === 0) FX.pop(streak + 'er Serie', cx, cy - 120, { size: 22 }); } else { tm -= 2; streak = 0; fb = 1; fbOk = false; REG.miss(); FX.shake(5, 220); FX.pop('−2 s', cx, cy - 110, { color: J.rubin, size: 24 }); } nd(); };
REG.add({ id: 'arrows', start() { sc = 0; tm = 30; nd(); sx = null; ang = AN[d]; fb = 0; streak = 0; gho = null; },
  draw(now, dt) { tm -= dt; fb = Math.max(0, fb - dt * 2.5); stage('velvet', { y: 64 }); const cx = K.W / 2, cy = K.H * .38, R0 = Math.min(136, K.W * .33, K.H * .16);
    let df = AN[d] - ang; while (df > Math.PI) df -= TAU; while (df < -Math.PI) df += TAU; ang = RED() ? AN[d] : ang + df * Math.min(1, dt * 26);
    if (L) RAW(() => { /* Sockel: Onyx-Scheibe mit Goldkante und Zeitring */
      L.shadow(cx, cy + R0 * .55 + 14, R0 * 1.25, R0 * .32, .55);
      ctx.save(); ctx.translate(cx, cy + R0 * .12); ctx.scale(1, .5);
      ctx.fillStyle = '#5a4416'; ctx.beginPath(); ctx.arc(0, 26, R0 * 1.15, 0, TAU); ctx.fill();
      const g = ctx.createLinearGradient(-R0, -R0, R0, R0); g.addColorStop(0, '#f6e3a1'); g.addColorStop(.5, '#9c7a24'); g.addColorStop(1, '#d4af37'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R0 * 1.15, 0, TAU); ctx.fill();
      const t2 = ctx.createRadialGradient(-R0 * .3, -R0 * .4, 0, 0, 0, R0 * 1.05); t2.addColorStop(0, '#3a332a'); t2.addColorStop(1, '#0f0d0b'); ctx.fillStyle = t2; ctx.beginPath(); ctx.arc(0, 0, R0 * 1.03, 0, TAU); ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(0, 0, R0 * .92, 0, TAU); ctx.stroke();
      const f = cl(tm / 30, 0, 1); ctx.strokeStyle = tm < 8 ? J.rubin : J.gold; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, R0 * .92, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
      if (fb > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fb; ctx.lineWidth = 12; ctx.strokeStyle = fbOk ? J.smaragd : J.rubin; ctx.beginPath(); ctx.arc(0, 0, R0 * 1.1, 0, TAU); ctx.stroke(); }
      ctx.restore();
      /* Pfeil: goldene Extrusion + polierte Oberseite */
      const s = R0 * .62 * (RED() ? 1 : .8 + .2 * eb((now - aT) / 220)), hov = (RED() ? 0 : Math.sin(now / 400) * 3) - 14 - fb * 6;
      for (let k = 9; k >= 1; k--) { arrowPath(cx, cy + hov, s, ang, k); ctx.fillStyle = SH(J.gold, .3 + k * .025); ctx.fill(); }
      arrowPath(cx, cy + hov, s, ang); const ag = ctx.createLinearGradient(cx - s, cy - s, cx + s, cy + s); ag.addColorStop(0, '#fff3c4'); ag.addColorStop(.45, '#e3c063'); ag.addColorStop(1, '#9c7a24'); ctx.fillStyle = ag; ctx.fill();
      ctx.strokeStyle = 'rgba(255,248,220,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
      if (fb > 0 && fbOk) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fb * .6; ctx.fillStyle = J.goldL; arrowPath(cx, cy + hov, s, ang); ctx.fill(); ctx.restore(); }
      if (gho && !RED()) { const u = (now - gho.t) / 320; if (u >= 1) gho = null; else { const q = gho.ok ? eo(u) * 200 : Math.sin(u * 42) * 10 * (1 - u); ctx.save(); ctx.globalAlpha = (1 - u) * .85; arrowPath(cx + Math.cos(gho.a) * q, cy + hov + Math.sin(gho.a) * q, R0 * .62 * (1 + .12 * u), gho.a); ctx.fillStyle = gho.ok ? J.goldL : J.rubin; ctx.fill(); ctx.restore(); } }
    }); else { ctx.save(); ctx.fillStyle = IV; arrowPath(cx, cy, 70, ang); ctx.fill(); ctx.restore(); }
    tx('Wische oder tippe in diese Richtung', cx, cy + R0 * .9 + 34, 14, 'rgba(244,236,216,.72)', { w: 500 });
    if (L) L.plate(cx - 70, cy + R0 * .9 + 56, 140, 42, { label: sc + (streak > 2 ? '  ·  ×' + streak : ''), size: 18, serif: true });
    const bw = Math.min(80, (K.W - 68) / 4 - 10);
    [0, 1, 2, 3].forEach(k => b3('', cx + (k - 1.5) * (bw + 12), K.H - 100, bw, bw, () => ans(k), { r: 14, icon: (x, y) => RAW(() => { arrowPath(x, y, bw * .26, AN[k]); ctx.fillStyle = J.goldL; ctx.fill(); }) }));
    hudp(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc); if (tm <= 0) end(sc * 10, [sc + ' richtig']); },
  down(m) { sx = m.x; sy = m.y; }, up(m) { if (sx === null) return; const dx = m.x - sx, dy = m.y - sy; sx = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; ans(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3)); },
  key(e) { const k = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.code]; if (k !== undefined) ans(k); } }); }

/* ======================= Kettenreaktion ======================= */
{ let dots, ex, ph, sc, chances, B, kT = -1e9;
const bubble = col => spr('bub' + col, 104, 104, 4, g => { const r = 52; const gr = g.createRadialGradient(r - 16, r - 20, 2, r, r, r); gr.addColorStop(0, SH(col, 1.7, .55)); gr.addColorStop(.55, SH(col, 1.1, .28)); gr.addColorStop(.9, SH(col, .9, .45)); gr.addColorStop(1, SH(col, 1.3, .8));
  g.fillStyle = gr; g.beginPath(); g.arc(r, r, r, 0, TAU); g.fill(); g.strokeStyle = SH(col, 1.6, .7); g.lineWidth = 2; g.stroke();
  const s = g.createRadialGradient(r - 20, r - 24, 0, r - 20, r - 24, 18); s.addColorStop(0, 'rgba(255,255,255,.7)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.beginPath(); g.arc(r - 20, r - 24, 18, 0, TAU); g.fill(); });
REG.add({ id: 'chain', start() { B = area({ y: 64 }); dots = Array.from({ length: 40 }, () => { const a = rf(0, 6.28), v = rf(40, 80); return { x: rf(B.x + 20, B.x + B.w - 20), y: rf(B.y + 20, B.y + B.h - 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(LX) }; }); ex = []; ph = 'wait'; sc = 0; chances = 2; clearFx(); },
  draw(now, dt) { B = stage('navy', { y: 64 }); const x0 = B.x + 10, x1 = B.x + B.w - 10, y0 = B.y + 10, y1 = B.y + B.h - 10;
    dots.forEach(d => { d.x += d.vx * dt; d.y += d.vy * dt; if (d.x < x0) { d.x = x0; d.vx = Math.abs(d.vx); } if (d.x > x1) { d.x = x1; d.vx = -Math.abs(d.vx); } if (d.y < y0) { d.y = y0; d.vy = Math.abs(d.vy); } if (d.y > y1) { d.y = y1; d.vy = -Math.abs(d.vy); } });
    for (let i = ex.length - 1; i >= 0; i--) { const e = ex[i]; e.t += dt; e.r = e.t < .4 ? 52 * e.t / .4 : e.t < 1 ? 52 : 52 * (1 - (e.t - 1) / .35); if (e.t > 1.35) { ex.splice(i, 1); continue; } }
    for (let i = dots.length - 1; i >= 0; i--) { const d = dots[i]; if (ex.some(e => Math.hypot(e.x - d.x, e.y - d.y) < e.r + 8)) { dots.splice(i, 1); ex.push({ x: d.x, y: d.y, t: 0, r: 0, c: d.c }); sc++; kT = now; M.beep(300 + sc * 15, 500 + sc * 15, .07, 'sine', .04); shardBurst(d.x, d.y, d.c, 4, 120); if (sc % 5 === 0) FX.pop(sc + '', d.x, d.y - 14, { size: 20 }); } }
    dots.forEach(d => sph(d.x, d.y, 9, d.c));
    RAW(() => ex.forEach(e => { if (e.r < 1) return; const a = e.t > 1 ? cl(1 - (e.t - 1) / .35, 0, 1) : 1, k = e.r / 52; ctx.save(); ctx.globalAlpha = a; if (L) L.glow(e.x, e.y, e.r * 1.6, e.c, .25); ctx.drawImage(bubble(e.c), e.x - 56 * k, e.y - 56 * k, 112 * k, 112 * k); ctx.restore(); }));
    drawShards(dt);
    if (ph === 'wait' && K.ptr.on && !K.ptr.down) RAW(() => { ctx.save(); ctx.globalAlpha = .45 + Math.sin(now / 200) * .15; ctx.strokeStyle = J.goldL; ctx.setLineDash([4, 6]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(K.ptr.x, K.ptr.y, 52, 0, TAU); ctx.stroke(); ctx.restore(); });
    if (ph === 'run' && L) { const k = RED() ? 1 : 1 + .16 * Math.max(0, 1 - (now - kT) / 200); ctx.save(); ctx.translate(K.W / 2, B.y + B.h - 36); ctx.scale(k, k); L.plate(-80, -22, 160, 44, { label: 'Kette ' + sc, size: 18, serif: true }); ctx.restore(); }
    hudp(ph === 'wait' ? (chances < 2 ? 'Daneben – noch ein Versuch!' : 'Tippe einmal für die Kettenreaktion') : sc + ' Punkte getroffen'); if (ph === 'run' && !ex.length) { if (sc === 0 && chances > 1) { chances--; ph = 'wait'; } else end(sc * 10, [sc + ' von 40 Punkten']); } },
  down(m) { if (ph !== 'wait') return; ph = 'run'; ex.push({ x: m.x, y: m.y, t: 0, r: 0, c: J.goldL }); FX.ripple(m.x, m.y, 40); if (FX.shock) FX.shock(m.x, m.y, { r: 150, ms: 620, w: 9 }); if (FX.punch) FX.punch(.03, 260, m.x, m.y); M.beep(180, 420, .22, 'triangle', .07); burst(m.x, m.y, 16, { speed: 220 }); } }); }

/* ======================= Ballon ======================= */
{ let sr = 0, sv = 0, s, th, n, total, ph, tm, msg = '', msgT = 0, pT, log, popR, popC;
const nb = () => { s = 0; th = 3 + rnd(18); ph = 'play'; pT = -1e9; sr = 4; sv = 0; };
const bank = () => { total += s; n++; log.push(s); REG.hit(); burst(K.W / 2, K.H * .38, 16, { speed: 200 }); FX.pop('+' + s, K.W / 2, K.H * .38 - 40, { size: 28 }); if (n >= 5) end(total * 10, [total + ' Pumpstöße gesichert']); else nb(); };
const pump = () => { s++; pT = K.frameNow; burst(K.W / 2, K.H * .38 + Math.min(42 + s * 6.4, K.W * .4, K.H * .26), 4, { speed: 90, life: 360, size: .5 }); M.beep(200 + s * 20, 260 + s * 20, .05, 'sine', .04); if (s > th) { ph = 'pop'; tm = .8; n++; log.push(-1); REG.miss(); FX.shake(9, 360); FX.flash(.12, 200); if (FX.shock) FX.shock(K.W / 2, K.H * .38, { r: 220, ms: 560, w: 12 }); popR = Math.min(42 + s * 6.4, K.W * .4, K.H * .26); popC = LX[(n - 1) % 6]; shardBurst(K.W / 2, K.H * .38, popC, 22, 380); burst(K.W / 2, K.H * .38, 20, { speed: 320 }); } };
const balloon = (cx, cy, r, col, now, sq) => RAW(() => { const rx = r * .85 * (1 + sq * .06), ry = r * (1 - sq * .05), sw = RED() ? 0 : Math.sin(now / 700) * .04;
  ctx.save(); ctx.strokeStyle = 'rgba(246,227,161,.6)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(cx, cy + ry + 8); const ey = Math.max(cy + ry + 30, Math.min(K.H - 170, cy + ry + 90)); ctx.bezierCurveTo(cx + 14, cy + ry + 30, cx - 14, (cy + ry + ey) / 2 + 10, cx + Math.sin(now / 500) * 4, ey); ctx.stroke(); ctx.restore();
  if (L) L.shadow(cx, ey + 6, rx * .7, 9, .35);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(sw);
  ctx.fillStyle = SH(col, .6); ctx.beginPath(); ctx.moveTo(0, ry - 2); ctx.lineTo(-7, ry + 9); ctx.lineTo(7, ry + 9); ctx.closePath(); ctx.fill();
  const g = ctx.createRadialGradient(-rx * .35, -ry * .45, r * .05, 0, 0, r * 1.05); g.addColorStop(0, SH(col, 1.7)); g.addColorStop(.3, SH(col, 1.12)); g.addColorStop(.78, SH(col, .62)); g.addColorStop(1, SH(col, .32));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, ry); ctx.bezierCurveTo(rx * .55, ry * .98, rx, ry * .45, rx, -ry * .08); ctx.bezierCurveTo(rx, -ry * .72, rx * .55, -ry, 0, -ry); ctx.bezierCurveTo(-rx * .55, -ry, -rx, -ry * .72, -rx, -ry * .08); ctx.bezierCurveTo(-rx, ry * .45, -rx * .55, ry * .98, 0, ry); ctx.fill();
  const rf2 = ctx.createRadialGradient(0, ry * .9, 0, 0, ry * .9, r * .7); rf2.addColorStop(0, SH(col, 1.3, .35)); rf2.addColorStop(1, SH(col, 1.3, 0)); ctx.fillStyle = rf2; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-rx * .42, -ry * .42, rx * .12, ry * .24, .5, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(-rx * .3, -ry * .68, rx * .05, ry * .06, .5, 0, TAU); ctx.fill();
  ctx.restore(); });
REG.add({ id: 'pump', start() { total = 0; n = 0; msg = ''; msgT = 0; log = []; clearFx(); nb(); },
  draw(now, dt) { const A = stage('onyx', { y: 64 }), cx = K.W / 2, cy = K.H * .38, r = 42 + s * 6.4, rg = Math.min(r, K.W * .4, K.H * .26); if (RED()) sr = rg; else for (let q = 0; q < 2; q++) { sv += ((rg - sr) * 260 - sv * 15) * dt / 2; sr += sv * dt / 2; } const rv = Math.max(3, sr), jt = RED() || ph !== 'play' ? 0 : Math.min(1, s / 18) * Math.sin(now / 23) * 1.8; msgT = Math.max(0, msgT - dt);
    const pw = Math.min(56, (A.w - 40) / 5 - 8); for (let i = 0; i < 5; i++) { const x = cx + (i - 2) * (pw + 8) - pw / 2, y = A.y + 10, v = log[i];
      if (v === undefined) { RAW(() => { ctx.save(); ctx.strokeStyle = i === n ? 'rgba(246,227,161,.7)' : 'rgba(246,227,161,.22)'; ctx.lineWidth = 1.3; rr(x, y, pw, 30, 10); ctx.stroke(); ctx.restore(); }); tx(i + 1, x + pw / 2, y + 15, 13, 'rgba(244,236,216,.4)', { sh: false }); }
      else blk(x, y, pw, 30, v < 0 ? '#5a1a26' : J.gold, { depth: 4, r: 10, label: v < 0 ? '✕' : String(v), lc: v < 0 ? '#f08a9a' : INK, ls: 15, serif: true }); }
    if (ph === 'pop') { tm -= dt; const k = 1 - tm / .8; if (L) L.glow(cx, cy, popR * (1 + k), popC, .4 * (1 - k)); drawShards(dt); tx('PENG', cx, cy, 48 + k * 30, '#f08a9a', { serif: true, w: 700, a: 1 - k * .6 });
      if (tm <= 0) { if (n >= 5) { end(total * 10, [total + ' Pumpstöße gesichert']); return; } nb(); } }
    else { const age = (now - pT) / 1000, sq = RED() ? 0 : Math.sin(cl(age / .25, 0, 1) * Math.PI) * (1 - cl(age / .25, 0, 1));
      balloon(cx + jt, cy, rv * (1 + sq * .04), LX[n % 6], now, sq); tx(s, cx + jt, cy + 2, Math.max(20, rv * .5), 'rgba(15,13,11,.7)', { serif: true, w: 700, sh: false });
      drawShards(dt);
      const bw = Math.min(170, (A.w - 36) / 2); b3('Pumpen', cx - bw / 2 - 8, K.H - 100, bw, 62, pump, { size: 20, primary: true }); b3('Sichern', cx + bw / 2 + 8, K.H - 100, bw, 62, () => { if (s > 0) bank(); else { msg = 'Noch nichts zu sichern'; msgT = 1.4; } }, { size: 20 }); }
    if (msgT > 0) tx(msg, cx, K.H - 156, 16, J.bernstein, { a: cl(msgT, 0, 1) });
    tx('Je größer, desto mehr Punkte – aber er kann platzen', cx, K.H - 44, 13, 'rgba(244,236,216,.6)', { w: 500 }); hudp('Ballon ' + Math.min(5, n + 1) + ' von 5  ·  ' + total); },
  key(e) { if (e.code === 'Space' && ph === 'play') pump(); if (e.code === 'Enter' && ph === 'play' && s > 0) bank(); } }); }

/* ======================= Goldtunnel ======================= */
{ let mst = 0, rows, off, c, w, dist, px, speed, rid, trail; const RH = 16, TOP = 70, WALL = 120, THK = 70;
const addRow = () => { w = Math.max(130, 270 - dist / 40); c = Math.max(w / 2 + 12, Math.min(K.W - w / 2 - 12, c + rf(-12, 12))); rows.unshift({ c, w, id: rid++ }); };
const mv = x => { px = Math.max(10, Math.min(K.W - 10, x)); };
const md = (a, n) => ((a % n) + n) % n;
REG.add({ id: 'tunnel', start() { dist = 0; mst = 0; off = 0; c = K.W / 2; w = 270; px = K.W / 2; rows = []; rid = 0; trail = []; for (let i = 0; i < Math.ceil((K.H - TOP) / RH) + 2; i++) rows.push({ c: K.W / 2, w: 270, id: -(i + 1) }); },
  draw(now, dt) { speed = Math.min(420, 200 + dist * .02); dist += speed * dt; off += speed * dt; while (off >= RH) { off -= RH; addRow(); rows.pop(); }
    const W = K.W, H = K.H, py = H - 80, F = H * .55, H0 = H * .1, cxs = W / 2;
    const Pj = (x, y) => { const s = F / Math.max(40, F + py - y); return [cxs + (x - cxs) * s, H0 + (py - H0) * s, s]; };
    RAW(() => { ctx.fillStyle = '#060504'; ctx.fillRect(0, 0, W, H);
      const fp = Pj(rows[0].c, TOP + off), gl = ctx.createRadialGradient(fp[0], fp[1] - 30, 0, fp[0], fp[1] - 30, H * .55); gl.addColorStop(0, 'rgba(255,226,150,.55)'); gl.addColorStop(.25, 'rgba(212,160,70,.18)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < rows.length - 1; i++) { const r = rows[i], y = TOP + i * RH + off, a = Pj(r.c - r.w / 2, y), b = Pj(r.c + r.w / 2, y), a2 = Pj(r.c - r.w / 2, y + RH + .6), b2 = Pj(r.c + r.w / 2, y + RH + .6);
        const f = cl((a[2] - .3) / .75, 0, 1), st = md(r.id, 8) < 4, h1 = WALL * a[2], h2 = WALL * a2[2];
        ctx.fillStyle = SH(st ? '#2a2318' : '#1f1a12', .35 + .75 * f); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(b2[0], b2[1]); ctx.lineTo(a2[0], a2[1]); ctx.closePath(); ctx.fill();
        if (md(r.id, 8) === 0) { ctx.fillStyle = SH(J.gold, .25 + .5 * f, .6); const m0 = Pj(r.c - 3, y), m1 = Pj(r.c + 3, y + RH); ctx.fillRect(m0[0], m0[1], Math.max(1, m1[0] - m0[0]), m1[1] - m0[1]); }
        const wc = SH(st ? J.gold : '#b8922f', .22 + .7 * f), wt = SH('#8a6a22', .25 + .55 * f), nx = rows[i + 1];
        ctx.fillStyle = wc; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0], a[1] - h1); ctx.lineTo(a2[0], a2[1] - h2); ctx.lineTo(a2[0], a2[1]); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0], b[1] - h1); ctx.lineTo(b2[0], b2[1] - h2); ctx.lineTo(b2[0], b2[1]); ctx.closePath(); ctx.fill();
        const ao = Pj(r.c - r.w / 2 - THK, y), ao2 = Pj(r.c - r.w / 2 - THK, y + RH + .6), bo = Pj(r.c + r.w / 2 + THK, y), bo2 = Pj(r.c + r.w / 2 + THK, y + RH + .6);
        ctx.fillStyle = wt; ctx.beginPath(); ctx.moveTo(ao[0], ao[1] - h1); ctx.lineTo(a[0], a[1] - h1); ctx.lineTo(a2[0], a2[1] - h2); ctx.lineTo(ao2[0], ao2[1] - h2); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(bo[0], bo[1] - h1); ctx.lineTo(b[0], b[1] - h1); ctx.lineTo(b2[0], b2[1] - h2); ctx.lineTo(bo2[0], bo2[1] - h2); ctx.closePath(); ctx.fill();
        if (nx && (nx.c - nx.w / 2 !== r.c - r.w / 2 || nx.c + nx.w / 2 !== r.c + r.w / 2)) { const yb = y + RH; ctx.fillStyle = wc;
          for (const [p0, p1, sg] of [[r.c - r.w / 2, nx.c - nx.w / 2, 1], [r.c + r.w / 2, nx.c + nx.w / 2, -1]]) { if ((p1 - p0) * sg <= 0) continue; const q0 = Pj(p0, yb), q1 = Pj(p1, yb), hh = WALL * q0[2]; ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q0[0], q0[1] - hh); ctx.lineTo(q1[0], q1[1] - hh); ctx.lineTo(q1[0], q1[1]); ctx.closePath(); ctx.fill(); } }
        ctx.fillStyle = SH(J.goldL, .5 + .5 * f); ctx.fillRect(a[0] - 1, a[1], Math.max(1.5, 2 * a[2]), a2[1] - a[1] + .5); ctx.fillRect(b[0] - 1, b[1], Math.max(1.5, 2 * b[2]), b2[1] - b[1] + .5);
        if (md(r.id, 14) === 0) { const mx = (a[0] + b[0]) / 2, top = a[1] - h1, rad = (b[0] - a[0]) / 2 + THK * a[2] * .5; ctx.save(); ctx.lineWidth = Math.max(2, 10 * a[2]); ctx.strokeStyle = SH(J.gold, .3 + .7 * f);
          ctx.beginPath(); ctx.ellipse(mx, top, rad, rad * .7, 0, Math.PI, TAU); ctx.stroke(); ctx.lineWidth = Math.max(1, 2.5 * a[2]); ctx.strokeStyle = SH(J.goldL, .4 + .6 * f); ctx.beginPath(); ctx.ellipse(mx, top - 2 * a[2], rad, rad * .7, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); ctx.restore(); } }
      const fg = ctx.createLinearGradient(0, 0, 0, H * .45); fg.addColorStop(0, 'rgba(6,5,4,.85)'); fg.addColorStop(1, 'rgba(6,5,4,0)'); ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H * .45); });
    const ri = Math.floor((py - TOP - off) / RH), r = rows[ri];
    trail.unshift(px); if (trail.length > 12) trail.pop();
    RAW(() => { for (let k = trail.length - 1; k >= 1; k--) { ctx.globalAlpha = (1 - k / trail.length) * .35; ctx.fillStyle = J.goldL; ctx.beginPath(); ctx.arc(trail[k], py + k * 5, 8 * (1 - k / 16), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; });
    const near = r ? r.w / 2 - 9 - Math.abs(px - r.c) : 99; if (L && near < 16) L.glow(px, py, 40, J.rubin, .5 * (1 - Math.max(0, near) / 16));
    if (L) { L.glow(px, py, 34, J.goldL, .35); L.sphere(px, py, 10, J.goldL); } else M.C(px, py, 9, IV);
    { const ms = Math.floor(dist / 1000); if (ms > mst) { mst = ms; FX.pop(ms * 100 + ' m', K.W / 2, K.H * .34, { size: 34, ms: 1100 }); if (FX.punch) FX.punch(.03, 260); M.beep(660, 990, .14); } if (dist < 700) tx('Ziehen zum Lenken', K.W / 2, H - 150, 19, J.goldL, { serif: true, w: 500, a: cl((700 - dist) / 200, 0, 1) }); }
    hudp(Math.floor(dist / 10) + ' m'); if (r && Math.abs(px - r.c) > r.w / 2 - 9) { REG.miss(); FX.shake(8, 300); burst(px, py, 18, { speed: 260 }); end(dist / 10, [Math.floor(dist / 10) + ' Meter']); } },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 36); if (e.code === 'ArrowRight') mv(px + 36); } }); }

/* ======================= Zahlenraten ======================= */
{ let secret, used, inp, hist, msg, lo, hi, mT, mOk;
const sub = () => { if (!inp) return; const v = +inp; inp = ''; mT = K.frameNow; if (v < 1 || v > 100) { used++; msg = 'Zahl von 1 bis 100 (Versuch verbraucht)'; mOk = 0; if (used >= 7) { REG.miss(); end(0, ['Gesucht war ' + secret]); } return; } used++; if (v === secret) { REG.hit(); burst(K.W / 2, K.H * .56 - 40, 30, { speed: 280, w: 120 }); end((8 - used) * 100, ['In ' + used + ' Versuchen']); return; }
  hist.push({ v, up: v < secret }); if (v < secret) lo = Math.max(lo, v + 1); else hi = Math.min(hi, v - 1); msg = v < secret ? 'Höher!' : 'Niedriger!'; mOk = v < secret ? 1 : -1; M.beep(300, 300, .08); if (used >= 7) { REG.miss(); end(0, ['Gesucht war ' + secret]); } };
let dT = -1e9; const dig = k => { dT = K.frameNow; if (k === 'C') inp = inp.slice(0, -1); else if (k === 'OK') sub(); else if (inp.length < 3) inp += k; };
REG.add({ id: 'guess', typing: true, start() { secret = 1 + rnd(100); used = 0; inp = ''; hist = []; lo = 1; hi = 100; mT = -1e9; mOk = 0; msg = 'Ich denke an eine Zahl von 1 bis 100'; },
  draw(now) { const A = stage('walnut', { y: 64 }), cx = K.W / 2, age = (now - mT) / 1000, big = mOk !== 0;
    tx(msg, cx, A.y + 34 - (big && !RED() ? (1 - eb(age / .35)) * 10 : 0), big ? 30 : 17, big ? (mOk > 0 ? '#7fe0b0' : '#f08a9a') : 'rgba(244,236,216,.85)', { serif: big, w: big ? 500 : 600 });
    const rx = A.x + 30, rw = A.w - 60, ry = A.y + 78, X = v => rx + (v - 1) / 99 * rw;
    RAW(() => { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(rx - 4, ry - 6, rw + 8, 12, 6); ctx.fill();
      if (lo <= hi) { const g = ctx.createLinearGradient(0, ry - 4, 0, ry + 4); g.addColorStop(0, '#fff3c4'); g.addColorStop(.5, '#d4af37'); g.addColorStop(1, '#7a5a1c'); ctx.fillStyle = g; rr(X(lo) - 3, ry - 4, X(hi) - X(lo) + 6, 8, 4); ctx.fill(); }
      for (let v = 1; v <= 100; v += 11) { ctx.fillStyle = 'rgba(244,236,216,.35)'; ctx.fillRect(X(v) - .5, ry + 8, 1, 5); }
      hist.forEach(h => { const x = X(h.v); ctx.fillStyle = h.up ? J.smaragd : J.rubin; ctx.beginPath(); ctx.moveTo(x, ry - 7); ctx.lineTo(x - 5, ry - 16); ctx.lineTo(x + 5, ry - 16); ctx.closePath(); ctx.fill(); }); ctx.restore(); });
    tx('1', rx, ry + 24, 12, 'rgba(244,236,216,.5)', { sh: false }); tx('100', rx + rw, ry + 24, 12, 'rgba(244,236,216,.5)', { sh: false }); tx(lo <= hi ? lo + ' – ' + hi : '–', cx, ry + 24, 13, J.goldL);
    const cw = 64, ch = 30, per = Math.max(1, Math.floor((A.w - 20) / (cw + 8))), shown = hist.slice(-Math.min(7, per * 2));
    shown.forEach((h, i) => { const row = Math.floor(i / per), inRow = Math.min(per, shown.length - row * per), col = i % per, x = cx + (col - (inRow - 1) / 2) * (cw + 8) - cw / 2, y = ry + 44 + row * (ch + 12);
      blk(x, y, cw, ch, J.ivory, { depth: 4, r: 8, label: h.v + (h.up ? ' ↑' : ' ↓'), lc: h.up ? '#0f5a39' : '#7a1526', ls: 15 }); });
    const big2 = !K.land, dw = big2 ? 200 : 170, dh = 70, dy = K.H * (big2 ? .53 : .56) - 14 - 66, dk = RED() ? 1 : 1 + .07 * Math.sin(cl((now - dT) / 150, 0, 1) * Math.PI), sx = RED() || age > .4 ? 0 : Math.sin(age * 60) * 9 * (1 - age / .4); ctx.save(); ctx.translate(cx + sx, dy + dh / 2); ctx.scale(dk, dk); ctx.translate(-cx, -dy - dh / 2);
    RAW(() => { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; const g = ctx.createLinearGradient(cx - dw / 2, dy, cx + dw / 2, dy + dh); g.addColorStop(0, '#f6e3a1'); g.addColorStop(.5, '#9c7a24'); g.addColorStop(1, '#d4af37'); ctx.fillStyle = g; rr(cx - dw / 2, dy, dw, dh, 16); ctx.fill(); ctx.restore();
      const i2 = ctx.createLinearGradient(0, dy + 5, 0, dy + dh - 5); i2.addColorStop(0, '#050403'); i2.addColorStop(1, '#1c1812'); ctx.fillStyle = i2; rr(cx - dw / 2 + 5, dy + 5, dw - 10, dh - 10, 12); ctx.fill(); });
    tx(inp || '–', cx, dy + dh / 2 + 2, 44, inp ? J.goldL : 'rgba(246,227,161,.35)', { serif: true, w: 500 }); ctx.restore();
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].forEach((k, i) => b3(k === 'C' ? '⌫' : k, cx + (i % 3 - 1) * (big2 ? 108 : 90), K.H * (big2 ? .53 : .56) + 34 + Math.floor(i / 3) * (big2 ? 70 : 62), big2 ? 98 : 82, big2 ? 58 : 52, () => dig(k), { size: 22, primary: k === 'OK', serif: /\d/.test(k) }));
    hudp('Versuch ' + Math.min(7, used + 1) + ' von 7'); },
  key(e) { if (/^[0-9]$/.test(e.key)) dig(e.key); else if (e.key === 'Backspace') dig('C'); else if (e.key === 'Enter') dig('OK'); } }); }

/* ======================= Juwelenwürfel (Popstar) ======================= */
{ let no = { i: -1, t: -1e9 }, g, sc, N = 8, oy, ox, hov = [];
const grp = (x, y) => { const c = g[y][x], seen = new Set([y * N + x]), st = [[x, y]]; if (!c) return []; while (st.length) { const [a, b] = st.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const X = a + dx, Y = b + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && g[Y][X] === c && !seen.has(Y * N + X)) { seen.add(Y * N + X); st.push([X, Y]); } }); } return [...seen]; };
const any = () => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x] && grp(x, y).length > 1) return true; return false; };
const col = ['', J.rubin, J.bernstein, J.smaragd, J.saphir], CUT = ['', 'heart', 'hex', 'square', 'diamond'];
const Z = () => Array.from({ length: N }, () => Array(N).fill(0));
REG.add({ kul: 1, id: 'popstar', start() { do { g = Array.from({ length: N }, () => Array.from({ length: N }, () => 1 + rnd(4))); } while (!any()); sc = 0; oy = Z(); ox = Z(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) oy[y][x] = RED() ? 0 : -(N + 2) + y * .0 - (N - y) * .3 - x * .12; clearFx(); },
  draw(now, dt) { const gr = M.grid(N); this.g = gr; const pad = 16, ext = Math.min(26, gr.x0 - 3); stage('velvet', { x: gr.x0 - ext, y: gr.y0 - 26, w: gr.s + 2 * ext, h: gr.s + 52, r: 26 });
    const sp = 14; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (oy[y][x] < 0) oy[y][x] = RED() ? 0 : Math.min(0, oy[y][x] + dt * sp); if (ox[y][x] > 0) ox[y][x] = RED() ? 0 : Math.max(0, ox[y][x] - dt * sp * .8); }
    hov = []; if (K.ptr.on && !M.over()) { const i = M.cell(K.ptr, gr); if (i >= 0) { const G = grp(i % N, (i / N) | 0); if (G.length > 1) hov = G; } }
    const hs = new Set(hov), cs = gr.c - 6, dpt = Math.max(4, gr.c * .14);
    RAW(() => { ctx.save(); ctx.beginPath(); ctx.rect(gr.x0 - 4, gr.y0 - 14, gr.s + 8, gr.s + 14 + dpt); ctx.clip();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x]) { const X = gr.x0 + (x + ox[y][x]) * gr.c + 3, Y = gr.y0 + (y + oy[y][x]) * gr.c + 3 - dpt / 2, h = hs.has(y * N + x);
        blk(X + (no.i === y * N + x && !RED() ? Math.sin((now - no.t) / 20) * 4 * Math.max(0, 1 - (now - no.t) / 260) : 0), Y - (h ? 3 : 0), cs, cs, col[g[y][x]], { depth: dpt, r: cs * .16, gem: CUT[g[y][x]] });
        if (h) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .22 + Math.sin(now / 150) * .08; ctx.fillStyle = J.goldL; rr(X, Y - 3, cs, cs, cs * .16); ctx.fill(); ctx.restore(); } }
      ctx.restore(); });
    drawShards(dt);
    const ty = gr.y0 + gr.s + pad + 40; if (hov.length) tx(hov.length + ' Juwelen  ·  +' + hov.length * (hov.length - 1), K.W / 2, ty, 17, J.goldL, { serif: true, w: 500 }); else tx('Gruppen ab 2 Juwelen antippen', K.W / 2, ty, 15, 'rgba(244,236,216,.7)', { w: 500 });
    { const ny = gr.y0 - 74; if (ny > 84) { tx(FX.count('ps', sc, 420), K.W / 2, ny, 52, J.goldL, { serif: true, w: 500 }); tx('Punkte', K.W / 2, ny - 38, 13, 'rgba(244,236,216,.6)', { w: 600 }); } } hudp(sc + ' Punkte'); },
  down(m) { const i = M.cell(m, this.g); if (i < 0) return; const x = i % N, y = (i / N) | 0, G = grp(x, y); if (G.length < 2) { if (G.length) { no = { i, t: K.frameNow }; M.beep(200, 150, .08, 'triangle', .05); } return; } const gr = this.g, pts = G.length * (G.length - 1);
    G.forEach(k => { const cx = gr.x0 + (k % N + .5) * gr.c, cy = gr.y0 + (((k / N) | 0) + .5) * gr.c; shardBurst(cx, cy, col[g[(k / N) | 0][k % N]], 3, 150); g[(k / N) | 0][k % N] = 0; });
    sc += pts; M.beep(400 + G.length * 40, 600, .08); FX.pop('+' + pts, m.x, m.y - 10, { size: 18 + Math.min(16, G.length * 1.5) }); REG.hit(); if (FX.shock) FX.shock(m.x, m.y, { r: 40 + G.length * 9, ms: 420, w: 6 }); if (G.length >= 6 && FX.punch) FX.punch(.025, 220, m.x, m.y); if (G.length >= 8) FX.shake(4, 200);
    for (let c = 0; c < N; c++) { const col2 = []; for (let r = N - 1; r >= 0; r--) if (g[r][c]) col2.push([g[r][c], r, oy[r][c], ox[r][c]]); for (let r = N - 1; r >= 0; r--) { const e = col2[N - 1 - r]; if (e) { g[r][c] = e[0]; oy[r][c] = e[2] + (e[1] - r); ox[r][c] = e[3]; } else { g[r][c] = 0; oy[r][c] = 0; ox[r][c] = 0; } } }
    let w = 0; for (let c = 0; c < N; c++) { if (g.some(row => row[c])) { if (w !== c) for (let r = 0; r < N; r++) { g[r][w] = g[r][c]; oy[r][w] = oy[r][c]; ox[r][w] = ox[r][c] + (c - w); g[r][c] = 0; oy[r][c] = 0; ox[r][c] = 0; } w++; } }
    if (!any()) { const left = g.flat().filter(v => v).length, bonus = Math.max(0, 200 - left * 20); sc += bonus; if (!left) burst(K.W / 2, gr.y0 + gr.s / 2, 40, { speed: 300 }); end(sc, [left ? left + ' Steine übrig (Bonus ' + bonus + ')' : 'Alles geräumt! Bonus ' + bonus]); } } }); }

/* ======================= Wortraten ======================= */
{ let secret, gs, cur, cT, shk, pend; const W5 = M.w5.filter(w => w.length === 5), CC = { g: J.smaragd, y: J.bernstein, x: DIM };
const FL = .36, ST = .2, REV = () => RED() ? 0 : (4 * ST + FL) * 1000, rowDone = g => K.frameNow - g.t0 >= REV();
const ev = (g, s) => { const r = Array(5).fill('x'), rest = []; for (let i = 0; i < 5; i++) { if (g[i] === s[i]) r[i] = 'g'; else rest.push(s[i]); } for (let i = 0; i < 5; i++) if (r[i] !== 'g') { const j = rest.indexOf(g[i]); if (j >= 0) { r[i] = 'y'; rest.splice(j, 1); } } return r; };
const busy = () => pend || (gs.length && !rowDone(gs[gs.length - 1]));
const key = k => { if (busy()) return; if (k === 'BACK') cur = cur.slice(0, -1); else if (k === 'ENTER') { if (cur.length < 5) { shk = K.frameNow; REG.miss(); return; } const r = ev(cur, secret); gs.push({ w: cur, r, t0: K.frameNow }); const w = cur; cur = ''; M.beep(500, 520, .05);
    const wait = REV() + 350; if (w === secret) pend = { at: K.frameNow + wait + (RED() ? 0 : 600), s: (7 - gs.length) * 100, l: ['Gelöst in ' + gs.length + ' Versuchen'], win: true, row: gs.length - 1 }; else if (gs.length >= 6) pend = { at: K.frameNow + wait, s: 0, l: ['Das Wort war ' + secret] }; }
  else if (k.length === 1 && cur.length < 5) { cur += k; cT[cur.length - 1] = K.frameNow; } };
REG.add({ id: 'wordle', typing: true, start() { secret = pick(W5); gs = []; cur = ''; cT = []; shk = -1e9; pend = null; clearFx(); },
  draw(now, dt) { const A = stage('onyx', { y: 64, pad: K.W < 500 ? 5 : undefined }), t = Math.min(56, (K.H - 330) / 6 - 7, (K.W - 40) / 5 - 7), gp = 7, x0 = K.W / 2 - (5 * (t + gp)) / 2 + gp / 2, ytop = A.y + 14;
    const st = {}; gs.forEach(g => { if (!rowDone(g)) return; [...g.w].forEach((c, i) => { const o = st[c], r = g.r[i]; if (r === 'g' || !o || (r === 'y' && o === CC.x)) st[c] = CC[r]; }); });
    for (let r = 0; r < 6; r++) { const g = gs[r], sx = r === gs.length && !RED() ? Math.sin((now - shk) / 30) * 8 * Math.max(0, 1 - (now - shk) / 360) : 0;
      for (let c = 0; c < 5; c++) { const x = x0 + c * (t + gp) + sx, y = ytop + r * (t + gp), ch = g ? g.w[c] : r === gs.length ? cur[c] : '';
        if (!ch) { RAW(() => { ctx.save(); const i = ctx.createLinearGradient(0, y, 0, y + t); i.addColorStop(0, 'rgba(0,0,0,.6)'); i.addColorStop(1, 'rgba(0,0,0,.22)'); ctx.fillStyle = i; rr(x, y + 3, t, t, t * .16); ctx.fill(); ctx.strokeStyle = r === gs.length ? 'rgba(246,227,161,.38)' : 'rgba(246,227,161,.14)'; ctx.lineWidth = 1.2; rr(x + .5, y + 3.5, t - 1, t - 1, t * .16); ctx.stroke(); ctx.restore(); }); continue; }
        if (!g) { const a = (now - (cT[c] || 0)) / 1000, s = RED() ? 1 : 1 + .14 * Math.sin(cl(a / .16, 0, 1) * Math.PI); RAW(() => { ctx.save(); ctx.translate(x + t / 2, y + t / 2); ctx.scale(s, s); blk(-t / 2, -t / 2 - 3, t, t, J.ivory, { depth: 6, r: t * .16, label: ch, lc: INK, ls: t * .56, serif: true }); ctx.restore(); }); continue; }
        /* aufgedeckt: Stein kippt um die waagrechte Achse und zeigt die Juwelfarbe */
        const p = RED() ? 1 : cl((now - g.t0) / 1000 - c * ST, 0, FL) / FL, sy = Math.abs(Math.cos(p * Math.PI)), back = p >= .5, colr = back ? CC[g.r[c]] : J.ivory;
        const win = pend && pend.win && pend.row === r && rowDone(g), jmp = win && !RED() ? Math.max(0, Math.sin(cl((now - g.t0 - REV()) / 1000 * 3 - c * .4, 0, 1) * Math.PI)) * 16 : 0;
        RAW(() => { ctx.save(); ctx.translate(x + t / 2, y + t / 2 - jmp); ctx.scale(1, Math.max(.02, sy)); blk(-t / 2, -t / 2 - 3, t, t, colr, { depth: back ? 5 : 6, r: t * .16, label: ch, lc: back ? (g.r[c] === 'x' ? 'rgba(239,230,210,.5)' : IV) : INK, ls: t * .56, serif: true });
          if (p > 0 && p < 1) { ctx.globalAlpha = .4 * (1 - sy); ctx.fillStyle = '#000'; rr(-t / 2, -t / 2 - 3, t, t, t * .16); ctx.fill(); } ctx.restore(); });
        if (!RED() && g.r[c] !== 'x' && !g['s' + c] && p >= 1) { g['s' + c] = 1; shardBurst(x + t / 2, y + t / 2, CC[g.r[c]], 3, 90); } } }
    drawShards(dt);
    if (pend && now >= pend.at) { const p = pend; pend = null; if (p.win) { REG.hit(); burst(K.W / 2, ytop + 3 * (t + gp), 30, { speed: 280, w: 200 }); } else REG.miss(); end(p.s, p.l); }
    kb3(K.H - 190, st, key, true, A.w - 12); hudp('Versuch ' + Math.min(6, gs.length + 1) + ' von 6'); },
  key(e) { if (e.key === 'Backspace') key('BACK'); else if (e.key === 'Enter') key('ENTER'); else if (/^[a-zA-Z]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

/* ======================= Augenmaß ======================= */
{ let rd, L2, ph, tm, gx, sc, res, rT; const X0 = 40, nr = () => { L2 = Math.round(rf(80, K.W - 120)); ph = 'show'; tm = 1.2; gx = null; rT = K.frameNow; };
const conf = () => { if (gx === null) return; const err = Math.abs(gx - X0 - L2), p = Math.max(0, Math.round(100 - err / 1.2)); sc += p; res = p; ph = 'res'; rT = K.frameNow; M.beep(500, 500, .1); if (p >= 90) { REG.hit(); burst(X0 + L2, K.H * .42, 18, { speed: 220 }); } };
const nx = () => { rd++; if (rd >= 5) end(sc, ['Fünf Runden']); else nr(); };
const rod = (x0, x1, y, col, a = 1) => { if (x1 - x0 < 1) return; RAW(() => { ctx.save(); ctx.globalAlpha = a; if (L) L.shadow((x0 + x1) / 2, y + 12, (x1 - x0) / 2 + 6, 5, .45);
  const g = ctx.createLinearGradient(0, y - 6, 0, y + 6); g.addColorStop(0, SH(col, 1.7)); g.addColorStop(.35, SH(col, 1.1)); g.addColorStop(.7, SH(col, .7)); g.addColorStop(1, SH(col, .4)); ctx.fillStyle = g; rr(x0, y - 6, x1 - x0, 12, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x0 + 5, y - 4, Math.max(0, x1 - x0 - 10), 1.4); ctx.restore(); }); };
const post = (x, y, col, h = 30) => blk(x - 4, y - h / 2, 8, h, col, { depth: 3, r: 3 });
REG.add({ id: 'estimate', start() { rd = 0; sc = 0; res = 0; nr(); },
  draw(now, dt) { const A = stage('felt', { x: 10, y: 64 }), cy = K.H * .42, cx = K.W / 2, age = (now - rT) / 1000; REG.serie(cx, A.y + 66);
    for (let i = 0; i < 5; i++) { const x = cx + (i - 2) * 26; if (i < rd) sph(x, A.y + 24, 7, J.gold, { ns: true }); else RAW(() => { ctx.save(); ctx.strokeStyle = i === rd ? 'rgba(246,227,161,.85)' : 'rgba(246,227,161,.3)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(x, A.y + 24, 6.5, 0, TAU); ctx.stroke(); ctx.restore(); }); }
    RAW(() => { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(X0 - 6, cy - 4, K.W - 2 * X0 + 12, 8, 4); ctx.fill(); ctx.strokeStyle = 'rgba(246,227,161,.18)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X0, cy + 5); ctx.lineTo(K.W - X0, cy + 5); ctx.stroke(); ctx.restore(); });
    if (ph === 'show') { tm -= dt; const gw = RED() ? 1 : eo(age / .22); rod(X0, X0 + L2 * gw, cy, J.gold); post(X0, cy, J.goldL);
      tx('Merke dir die Länge', cx, cy - 62, 20, J.goldL, { serif: true, w: 500 });
      RAW(() => { ctx.save(); ctx.strokeStyle = 'rgba(246,227,161,.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy + 70, 14, -Math.PI / 2, -Math.PI / 2 + TAU * cl(tm / 1.2, 0, 1)); ctx.stroke(); ctx.restore(); });
      if (tm <= 0) { ph = 'guess'; rT = now; } }
    else { post(X0, cy, J.goldL); tx(ph === 'res' ? 'So lang war sie' : 'Wie lang war die Linie? Tippe auf das Ende', cx, cy - 62, ph === 'res' ? 20 : 16, ph === 'res' ? J.goldL : 'rgba(244,236,216,.85)', { serif: ph === 'res', w: ph === 'res' ? 500 : 600 });
      if (gx !== null) { rod(X0, gx, cy, J.saphir); sph(gx, cy, 13, J.saphir); }
      if (ph === 'res') { const e = RED() ? 1 : eo(age / .4), t1 = X0 + L2; rod(X0, X0 + L2 * e, cy - 26, J.gold, .95); post(t1, cy - 26, J.smaragd, 40);
        if (gx !== null) RAW(() => { ctx.save(); ctx.globalAlpha = .3 * e; ctx.fillStyle = res >= 80 ? J.smaragd : J.rubin; const a = Math.min(gx, t1), b = Math.max(gx, t1); ctx.fillRect(a, cy - 40, b - a, 54); ctx.restore(); });
        if (L) L.plate(cx - 90, cy + 46, 180, 56, { label: Math.round(res * (RED() ? 1 : eo(age / .6))) + ' Punkte', size: 24, serif: true });
        b3(rd >= 4 ? 'Ergebnis' : 'Weiter', cx, K.H * .72, 220, 54, nx, { primary: true, size: 18 }); }
      else if (gx !== null) b3('Bestätigen', cx, K.H * .72, 220, 54, conf, { primary: true, size: 18 }); }
    hudp('Runde ' + (rd + 1) + ' von 5  ·  ' + sc); },
  down(m) { if (ph === 'guess') gx = Math.max(X0, Math.min(K.W - X0, m.x)); }, move(m) { if (ph === 'guess' && gx !== null && m.y > 0) gx = Math.max(X0, Math.min(K.W - X0, m.x)); } }); }

/* ======================= Farbmischen ======================= */
{ let tg, v, rd, sc, ph, res, drag, rT = 0;
const nr = () => { tg = [rnd(256), rnd(256), rnd(256)]; v = [128, 128, 128]; ph = 'mix'; drag = -1; };
const rgb = a => `rgb(${a[0]},${a[1]},${a[2]})`, conf = () => { const d = Math.hypot(v[0] - tg[0], v[1] - tg[1], v[2] - tg[2]); res = Math.max(0, Math.round(100 - d / 2.2)); sc += res; ph = 'res'; rT = K.frameNow; M.beep(500, 500, .1); if (res >= 85) { REG.hit(); burst(K.W / 2, 160, 24, { speed: 240, w: 200 }); } };
const nx = () => { rd++; if (rd >= 5) end(sc, ['Fünf Farben']); else nr(); };
const sy = i => K.H * .56 + i * 52, sl = x => Math.max(0, Math.min(255, Math.round((x - 60) / (K.W - 120) * 255)));
/* Farbfeld im Goldrahmen – Innenfläche exakt in rgb(), ohne Umfärbung */
const swatch = (x, y, w, h, c) => { blk(x, y, w, h, J.gold, { depth: 8, r: 18 }); RAW(() => { ctx.save(); ctx.fillStyle = '#0b0a09'; rr(x + 7, y + 7, w - 14, h - 14, 12); ctx.fill(); ctx.fillStyle = c; rr(x + 9, y + 9, w - 18, h - 18, 10); ctx.fill();
  const g = ctx.createLinearGradient(0, y + 9, 0, y + 20); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; rr(x + 9, y + 9, w - 18, 11, 10); ctx.fill(); ctx.restore(); }); };
REG.add({ id: 'colormix', start() { rd = 0; sc = 0; res = 0; nr(); },
  draw(now) { const A = stage('onyx', { y: 64 }), cx = K.W / 2, w = Math.min(200, (A.w - 36) / 2), h = Math.min(K.land ? 150 : 200, K.H * .24), y = 100; if (ph === 'res') { const e = RED() ? 1 : eo((now - rT) / 500); if (L && res >= 60) L.glow(cx, y + h / 2, w * 1.5, res >= 85 ? J.goldL : J.smaragd, .22 * e); }
    swatch(cx - w - 8, y, w, h, rgb(tg)); swatch(cx + 8, y, w, h, rgb(v));
    tx('Ziel', cx - w / 2 - 8, y + h + 28, 16, J.goldL, { serif: true, w: 500 }); tx('Deine Mischung', cx + w / 2 + 8, y + h + 28, 16, J.goldL, { serif: true, w: 500 });
    const CH = [[255, 0, 0], [0, 255, 0], [0, 0, 255]], KN = [J.rubin, J.smaragd, J.saphir];
    KN.forEach((c, i) => { const yy = sy(i), x0 = 60, ww = K.W - 120, kx = x0 + v[i] / 255 * ww;
      RAW(() => { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.6)'; rr(x0 - 6, yy - 7, ww + 12, 14, 7); ctx.fill();
        const g = ctx.createLinearGradient(x0, 0, x0 + ww, 0); g.addColorStop(0, 'rgb(0,0,0)'); g.addColorStop(1, rgb(CH[i])); ctx.globalAlpha = .85; ctx.fillStyle = g; rr(x0, yy - 3, ww, 6, 3); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = 'rgba(246,227,161,.25)'; ctx.lineWidth = 1; rr(x0 - 5.5, yy - 6.5, ww + 11, 13, 6.5); ctx.stroke(); ctx.restore(); });
      if (drag === i && L) L.glow(kx, yy, 34, c, .4); sph(kx, yy, drag === i ? 17 : 15, c);
      if (ph === 'res') { const t0 = x0 + tg[i] / 255 * ww; RAW(() => { ctx.save(); ctx.fillStyle = J.goldL; ctx.beginPath(); ctx.moveTo(t0, yy - 11); ctx.lineTo(t0 - 6, yy - 21); ctx.lineTo(t0 + 6, yy - 21); ctx.closePath(); ctx.fill(); ctx.restore(); }); tx(v[i] + ' / ' + tg[i], x0 + ww + 4, yy - 20, 11, 'rgba(244,236,216,.7)', { al: 'right', sh: false }); } });
    if (ph === 'res') { if (L) L.plate(cx - 90, K.H * .56 + 132, 180, 50, { label: Math.round(res * (RED() ? 1 : eo((now - rT) / 700))) + ' Punkte', size: 22, serif: true }); b3(rd >= 4 ? 'Ergebnis' : 'Weiter', cx, K.H * .56 + 220, 220, 52, nx, { primary: true }); } else b3('Fertig', cx, K.H * .56 + 164, 220, 52, conf, { primary: true });
    hudp('Runde ' + (rd + 1) + ' von 5  ·  ' + sc); },
  down(m) { if (ph !== 'mix') return; drag = -1; for (let i = 0; i < 3; i++) if (Math.abs(m.y - sy(i)) < 26) drag = i; if (drag >= 0) v[drag] = sl(m.x); }, move(m) { if (drag >= 0 && ph === 'mix' && K.ptr.down) v[drag] = sl(m.x); }, up() { drag = -1; } }); }
})();
