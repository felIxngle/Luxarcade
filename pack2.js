(() => {
const M = Mini, K = M.K, ctx = M.ctx, { T, R, O, C, CO, btn, rnd, pick, P, hud } = M, end = (s, l) => M.end(s, l), rf = (a, b) => a + Math.random() * (b - a);
const PL = K.PAL, IV = PL.ivory, GL = PL.gold, TX = PL.muted;
const LX = [PL.rubin, PL.bernstein, PL.smaragd, PL.saphir, PL.amethyst, PL.tuerkis];
const crect = (cx, cy, r, x, y, w, h) => { const nx = Math.max(x, Math.min(cx, x + w)), ny = Math.max(y, Math.min(cy, y + h)); return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r; };

{ let a, ring, ob, t, sp; const RR = [80, 140];
M.add({ id: 'orbit', start() { a = 0; ring = 0; ob = []; t = 0; sp = .8; },
  draw(now, dt) { const cx = K.W / 2, cy = K.H / 2 + 10; t += dt; a += Math.min(3.6, 2.2 + t * .02) * dt; RR.forEach(r => CO(cx, cy, r, 'rgba(212,175,55,.3)', 1.5)); M.C(cx, cy, 6, PL.gold);
    sp -= dt; if (sp <= 0) { let o; do { o = { r: rnd(2), a: rf(0, 6.28), t: 0 }; } while (o.r === ring && M.df(o.a, a) < .9); ob.push(o); sp = Math.max(.45, 1.1 - t * .01); }
    const px = cx + Math.cos(a) * RR[ring], py = cy + Math.sin(a) * RR[ring]; let dead = false;
    for (let i = ob.length - 1; i >= 0; i--) { const o = ob[i]; o.t += dt; const x = cx + Math.cos(o.a) * RR[o.r], y = cy + Math.sin(o.a) * RR[o.r];
      if (o.t < .9) { CO(x, y, 14, PL.rubinLight, 2); } else { M.C(x, y, 14, PL.rubin); if (Math.hypot(x - px, y - py) < 22) dead = true; } if (o.t > 3.4) ob.splice(i, 1); }
    M.C(px, py, 10, IV); hud(t.toFixed(1) + ' s'); if (dead) { M.bad(); end(t * 10, [t.toFixed(1) + ' s überlebt']); } },
  down() { ring = 1 - ring; M.beep(500, 600, .05); }, key(e) { if (e.code === 'Space' || e.code.startsWith('Arrow')) { ring = 1 - ring; M.beep(500, 600, .05); } } }); }

{ let side, py, ob, dist, speed, sp;
const flip = () => { side = 1 - side; M.beep(300, 600, .08); };
M.add({ id: 'gravity', start() { side = 0; py = K.H * .78 - 16; ob = []; dist = 0; speed = 280; sp = 1; },
  draw(now, dt) { const yF = K.H * .78, yC = K.H * .22; speed = Math.min(540, 280 + dist * .03); dist += speed * dt; const ty = side ? yC + 16 : yF - 16; py += Math.max(-1500 * dt, Math.min(1500 * dt, ty - py));
    ctx.fillStyle = 'rgba(212,175,55,.35)'; ctx.fillRect(0, yF, K.W, 2); ctx.fillRect(0, yC - 2, K.W, 2);
    sp -= dt; if (sp <= 0) { ob.push({ x: K.W + 20, s: rnd(2), w: rf(24, 36), h: rf(44, 78) }); sp = rf(.9, 1.5) * 300 / speed; }
    M.C(100, py, 14, IV); let dead = false;
    for (let i = ob.length - 1; i >= 0; i--) { const o = ob[i]; o.x -= speed * dt; const y = o.s ? yC : yF - o.h; M.R(o.x, y, o.w, o.h, 4, PL.rubin); if (crect(100, py, 13, o.x, y, o.w, o.h)) dead = true; if (o.x < -60) ob.splice(i, 1); }
    hud(Math.floor(dist / 10) + ' m'); if (dead) { M.bad(); end(dist / 10, [Math.floor(dist / 10) + ' Meter']); } },
  down: flip, key(e) { if (e.code === 'Space' || e.code.startsWith('Arrow')) flip(); } }); }

{ let notes, t, sc, combo, best, fl, lastT; const LK = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
const geo = () => { const w = Math.min(K.W - 30, 440), x0 = (K.W - w) / 2; return { w, x0, lw: w / 4, hy: K.H - 110 }; };
const tap = l => { fl[l] = .15; const n = notes.find(n => !n.d && n.l === l && Math.abs(n.t - t) < .24); if (!n) { combo = 0; return; } n.d = 1; const p = Math.abs(n.t - t) < .09; combo++; best = Math.max(best, combo); sc += 10 + (p ? 5 : 0) + Math.min(combo, 20); M.beep(p ? 880 : 660, p ? 1000 : 700, .06); };
M.add({ id: 'rhythm', start() { notes = []; let pl = -1; for (let i = 0; i < 48; i++) { let l; do { l = rnd(4); } while (l === pl && Math.random() < .6); pl = l; notes.push({ l, t: 1.8 + i * .45, d: 0 }); } lastT = notes[47].t + .6; t = 0; sc = 0; combo = 0; best = 0; fl = [0, 0, 0, 0]; },
  draw(now, dt) { const g = geo(), top = 90; t += dt; fl = fl.map(f => Math.max(0, f - dt));
    for (let l = 0; l < 4; l++) { ctx.fillStyle = fl[l] > 0 ? 'rgba(212,175,55,.16)' : 'rgba(212,175,55,.05)'; ctx.fillRect(g.x0 + l * g.lw + 2, top, g.lw - 4, g.hy + 30 - top); }
    ctx.fillStyle = PL.gold; ctx.fillRect(g.x0, g.hy, g.w, 2);
    notes.forEach(n => { if (n.d) return; if (t > n.t + .24) { n.d = 2; combo = 0; return; } const y = top + (t - (n.t - 1.6)) / 1.6 * (g.hy - top); if (y > top - 20) M.R(g.x0 + n.l * g.lw + 8, y - 12, g.lw - 16, 24, 8, LX[n.l]); });
    hud(sc + (combo > 2 ? '  ·  ' + combo + 'x' : '')); if (t > lastT) end(sc, ['Beste Serie: ' + best]); },
  down(m) { const g = geo(), l = Math.floor((m.x - g.x0) / g.lw); if (l >= 0 && l < 4) tap(l); }, key(e) { const l = LK.indexOf(e.code); if (l >= 0 && !e.repeat) tap(l); } }); }

{ let rot, kn, sc, lvl, need, dirn, kick, t;
const lay = () => { kn = []; const n = Math.min(5, 1 + lvl); for (let i = 0; i < n; i++) kn.push(i * 6.2832 / n + rf(-.15, .15)); need = 5 + lvl; dirn = lvl % 2 ? -1 : 1; };
const toss = () => { const rel = Math.PI / 2 - rot; if (kn.some(k => M.df(rel, k) < .24)) { M.bad(); end(sc, [sc + ' Messer getroffen']); return; } kn.push(rel); sc++; need--; kick = 10; M.beep(220, 120, .08, 'square', .05); if (need <= 0) { lvl++; lay(); M.beep(600, 1000, .15); } };
M.add({ id: 'knife', start() { rot = 0; sc = 0; lvl = 0; kick = 0; t = 0; lay(); },
  draw(now, dt) { t += dt; rot += dirn * (1.5 + lvl * .25 + Math.sin(t * 1.3) * .5) * dt; kick = Math.max(0, kick - 50 * dt); const cx = K.W / 2, cy = K.H * .36 + kick * .4, r = 66;
    kn.forEach(k => { const a = k + rot, x0 = cx + Math.cos(a) * r, y0 = cy + Math.sin(a) * r, x1 = cx + Math.cos(a) * (r + 46), y1 = cy + Math.sin(a) * (r + 46); ctx.strokeStyle = PL.goldLight; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); });
    M.C(cx, cy, r, PL.onyx3); M.CO(cx, cy, r, PL.goldDark, 3); M.C(cx, cy, r * .55, PL.onyx2); M.C(cx, cy, 6, PL.gold);
    ctx.strokeStyle = IV; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx, K.H - 150); ctx.lineTo(cx, K.H - 90); ctx.stroke();
    for (let i = 0; i < need; i++) M.R(K.W / 2 - need * 9 + i * 18 + 3, K.H - 60, 12, 5, 2, 'rgba(244,236,216,.55)'); hud(sc + '  ·  Stufe ' + (lvl + 1)); },
  down: toss, key(e) { if (e.code === 'Space' || e.code === 'ArrowUp') toss(); } }); }

{ let sc, tm, run, pulse;
const tap = () => { if (!run) { run = true; tm = 10; } sc++; pulse = .12; M.beep(500, 600, .03, 'sine', .03); };
M.add({ id: 'cps', start() { sc = 0; tm = 10; run = false; pulse = 0; },
  draw(now, dt) { if (run) tm -= dt; pulse = Math.max(0, pulse - dt); const cx = K.W / 2, cy = K.H / 2 + 10; M.C(cx, cy, 110 + pulse * 120, 'rgba(212,175,55,.12)'); M.C(cx, cy, 100, IV); T(run ? sc : 'Tippen', cx, cy + 22, run ? 70 : 34, PL.onyx, 'center', '700');
    hud(run ? Math.max(0, tm).toFixed(1) + ' s' : '10 Sekunden'); if (run && tm <= 0) end(sc, [(sc / 10).toFixed(1) + ' Tipper pro Sekunde']); },
  down() { tap(); }, key(e) { if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.code.startsWith('Meta') && !e.code.startsWith('Shift') && !e.code.startsWith('Alt') && !e.code.startsWith('Control')) tap(); } }); }

{ let tg, sc, tm; const nt = () => { const r = Math.max(18, 38 - sc * .6); tg = { x: rf(r + 20, K.W - r - 20), y: rf(110, K.H - r - 30), r }; };
M.add({ id: 'aim', start() { sc = 0; tm = 30; nt(); },
  draw(now, dt) { tm -= dt; M.C(tg.x, tg.y, tg.r, PL.rubin); M.C(tg.x, tg.y, tg.r * .6, IV); M.C(tg.x, tg.y, tg.r * .25, PL.rubin); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc); if (tm <= 0) end(sc * 10, [sc + ' Treffer']); },
  down(m) { if (Math.hypot(m.x - tg.x, m.y - tg.y) <= tg.r + 4) { sc++; M.ok(); nt(); } else { tm -= 1; M.bad(); } } }); }

{ let idx, tgt, running, st, res, fin;
const nr = () => { tgt = 3 + rnd(6); running = true; st = performance.now(); fin = 0; };
const stop = () => { if (!running) return; running = false; fin = (performance.now() - st) / 1000; res.push(Math.max(0, Math.round(1000 - Math.abs(fin - tgt) * 400))); M.beep(500, 500, .1); };
const next = () => { if (idx >= 2) { end(res.reduce((a, b) => a + b, 0), res.map((r, i) => 'Runde ' + (i + 1) + ': ' + r)); return; } idx++; nr(); };
M.add({ id: 'stopwatch', start() { idx = 0; res = []; nr(); },
  draw(now) { const cx = K.W / 2, el = running ? (performance.now() - st) / 1000 : fin; T('Stoppe bei ' + tgt + ',00 s', cx, K.H * .26, 24, IV, 'center', '600'); T('Runde ' + (idx + 1) + ' von 3', cx, K.H * .26 + 30, 15, TX, 'center', '500');
    T(running && el > 1.5 ? '?,??' : el.toFixed(2).replace('.', ','), cx, K.H * .5, 84, running ? IV : PL.rubin, 'center', '700');
    if (running) T('Tippe zum Stoppen', cx, K.H * .66, 16, TX, 'center', '500');
    else { T((fin - tgt >= 0 ? '+' : '') + (fin - tgt).toFixed(2).replace('.', ',') + ' s  ·  ' + res[res.length - 1] + ' Punkte', cx, K.H * .6, 18, IV, 'center', '600'); btn(idx >= 2 ? 'Ergebnis' : 'Weiter', cx, K.H * .72, 220, 52, next, { primary: true }); } },
  down() { if (running) stop(); else next(); }, key(e) { if (e.code === 'Space') { if (running) stop(); else next(); } } }); }

{ let cells, n, lvl, tm, px, py, sx, sy, g;
const gen = () => { n = Math.min(15, 7 + 2 * lvl); cells = Array.from({ length: n * n }, () => 15); const seen = new Set([0]), st = [0]; while (st.length) { const c = st[st.length - 1], x = c % n, y = (c / n) | 0, nb = []; [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]].forEach(([dx, dy, a, b]) => { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < n && Y < n && !seen.has(Y * n + X)) nb.push([Y * n + X, a, b]); }); if (!nb.length) { st.pop(); continue; } const [d, a, b] = pick(nb); cells[c] &= ~a; cells[d] &= ~b; seen.add(d); st.push(d); } px = 0; py = 0; };
const step = (dx, dy) => { const c = cells[py * n + px], bit = dx === 1 ? 2 : dx === -1 ? 8 : dy === 1 ? 4 : 1; if (c & bit) return; px += dx; py += dy; M.beep(400, 420, .03, 'sine', .03); if (px === n - 1 && py === n - 1) { lvl++; tm += 8; M.beep(600, 1000, .15); gen(); } };
M.add({ id: 'maze', start() { lvl = 0; tm = 45; sx = null; gen(); },
  draw(now, dt) { tm -= dt; g = M.grid(n); const c = g.c; ctx.strokeStyle = PL.gold; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const w = cells[y * n + x], X = g.x0 + x * c, Y = g.y0 + y * c; if (w & 1) { ctx.moveTo(X, Y); ctx.lineTo(X + c, Y); } if (w & 2) { ctx.moveTo(X + c, Y); ctx.lineTo(X + c, Y + c); } if (w & 4) { ctx.moveTo(X, Y + c); ctx.lineTo(X + c, Y + c); } if (w & 8) { ctx.moveTo(X, Y); ctx.lineTo(X, Y + c); } } ctx.stroke();
    M.R(g.x0 + (n - 1) * c + c * .2, g.y0 + (n - 1) * c + c * .2, c * .6, c * .6, 3, PL.smaragd); M.C(g.x0 + (px + .5) * c, g.y0 + (py + .5) * c, c * .3, IV);
    hud(Math.ceil(Math.max(0, tm)) + ' s  ·  Labyrinth ' + (lvl + 1)); if (tm <= 0) end(lvl * 100, [lvl + ' Labyrinthe gelöst']); },
  down(m) { sx = m.x; sy = m.y; }, up() { sx = null; },
  move(m) { if (sx === null || !K.ptr.down) return; const dx = m.x - sx, dy = m.y - sy, th = g.c * .55; if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return; if (Math.abs(dx) > Math.abs(dy)) step(dx > 0 ? 1 : -1, 0); else step(0, dy > 0 ? 1 : -1); sx = m.x; sy = m.y; },
  key(e) { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (d) step(d[0], d[1]); } }); }

{ let x, y, vx, vy, fuel, pad, pw, lvl, sc, tx, flame;
const reset = () => { y = 110; vy = 0; fuel = 100; pw = Math.max(50, 90 - lvl * 6); pad = rf(pw / 2 + 20, K.W - pw / 2 - 20); };
const thrust = () => { if (fuel < 9) return; fuel -= 9; vy -= 150; flame = .2; M.beep(150, 90, .1, 'sawtooth', .04); };
M.add({ id: 'lunar', start() { lvl = 0; sc = 0; x = tx = K.W / 2; flame = 0; reset(); },
  draw(now, dt) { const gy = K.H - 70; vy += (70 + lvl * 8) * dt; y += vy * dt; x += (tx - x) * Math.min(1, dt * 3); x = Math.max(16, Math.min(K.W - 16, x)); flame = Math.max(0, flame - dt);
    ctx.fillStyle = PL.onyx3; ctx.fillRect(0, gy, K.W, K.H - gy); M.R(pad - pw / 2, gy - 4, pw, 6, 3, PL.smaragd);
    if (flame > 0) { ctx.fillStyle = PL.bernsteinLight; ctx.beginPath(); ctx.moveTo(x - 8, y + 12); ctx.lineTo(x + 8, y + 12); ctx.lineTo(x, y + 12 + 26 * (flame / .2) + 6); ctx.fill(); }
    M.R(x - 12, y - 12, 24, 24, 6, IV); ctx.strokeStyle = IV; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 10, y + 12); ctx.lineTo(x - 17, y + 20); ctx.moveTo(x + 10, y + 12); ctx.lineTo(x + 17, y + 20); ctx.stroke();
    T('Tank ' + fuel + '%  ·  Tempo ' + Math.max(0, Math.round(vy)), K.W / 2, 82, 14, TX, 'center', '500'); hud(String(sc));
    if (y + 20 >= gy) { if (Math.abs(x - pad) < pw / 2 + 4 && vy < 120) { sc += 100 + fuel; lvl++; M.beep(600, 1000, .2); reset(); } else { M.bad(); end(sc, [vy >= 120 ? 'Zu schnell gelandet' : 'Pad verfehlt']); } } },
  down(m) { tx = m.x; thrust(); }, move(m) { tx = m.x; }, key(e) { if (e.code === 'ArrowLeft') tx = x - 50; if (e.code === 'ArrowRight') tx = x + 50; if (e.code === 'Space' || e.code === 'ArrowUp') thrust(); } }); }

{ let hits, t;
M.add({ id: 'darts', start() { hits = []; t = 0; },
  draw(now, dt) { t += dt; const cx = K.W / 2, cy = K.H * .42, R0 = Math.min(150, K.W / 2 - 24);
    for (let i = 5; i >= 1; i--) M.C(cx, cy, R0 * i / 5, i % 2 ? PL.onyx3 : PL.onyx2); for (let i = 1; i <= 5; i++) CO(cx, cy, R0 * i / 5, 'rgba(212,175,55,.3)', 1); M.C(cx, cy, 10, PL.rubin);
    hits.forEach(h => { M.C(h.x, h.y, 6, IV); T(h.p, h.x, h.y - 12, 12, TX); });
    const A = R0 * .95, x = cx + Math.sin(t * 1.9) * A, y = cy + Math.sin(t * 2.6 + 1) * A; if (hits.length < 6) { ctx.strokeStyle = PL.smaragd; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.moveTo(x - 22, y); ctx.lineTo(x + 22, y); ctx.moveTo(x, y - 22); ctx.lineTo(x, y + 22); ctx.stroke(); this.cx = x; this.cy = y; }
    this.c = [cx, cy, R0]; const s = hits.reduce((a, h) => a + h.p, 0); hud(s + '  ·  Pfeil ' + Math.min(6, hits.length + 1) + ' von 6');
    T('Tippen zum Werfen', K.W / 2, K.H - 40, 15, TX, 'center', '500'); },
  down() { if (hits.length >= 6) return; const [cx, cy, R0] = this.c, d = Math.hypot(this.cx - cx, this.cy - cy), p = d < 12 ? 50 : d < R0 ? Math.round((1 - d / R0) * 40) + 5 : 0; hits.push({ x: this.cx, y: this.cy, p }); M.beep(300, 200, .08, 'square', .05); if (hits.length >= 6) { const h0 = hits; setTimeout(() => { if (h0 === hits) end(hits.reduce((a, h) => a + h.p, 0), ['Sechs Pfeile']); }, 600); } },
  key(e) { if (e.code === 'Space') this.down(); } }); }
})();
