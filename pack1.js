(() => {
const M = Mini, K = M.K, ctx = M.ctx, { T, R, O, C, CO, btn, rnd, pick, P, hud } = M, end = (s, l) => M.end(s, l), rf = (a, b) => a + Math.random() * (b - a);
const PL = K.PAL, IV = PL.ivory, GL = PL.gold, TX = PL.muted;
const LX = [PL.rubin, PL.bernstein, PL.smaragd, PL.saphir, PL.amethyst, PL.tuerkis];
const segd = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)); return Math.hypot(px - ax - t * dx, py - ay - t * dy); };
const crect = (cx, cy, r, x, y, w, h) => { const nx = Math.max(x, Math.min(cx, x + w)), ny = Math.max(y, Math.min(cy, y + h)); return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r; };

{ let g, t, mol, sp, sc;
M.add({ id: 'whack', start() { t = 30; sc = 0; mol = Array(9).fill(0); sp = 0; },
  draw(now, dt) { g = M.grid(3); t -= dt; sp -= dt;
    if (sp <= 0) { const i = rnd(9); if (!mol[i]) mol[i] = Math.max(.5, 1.1 - sc * .012); sp = Math.max(.35, .8 - sc * .01); }
    for (let i = 0; i < 9; i++) { if (mol[i] > 0) mol[i] = Math.max(0, mol[i] - dt); const cx = g.x0 + (i % 3 + .5) * g.c, cy = g.y0 + (Math.floor(i / 3) + .5) * g.c;
      ctx.fillStyle = PL.onyx3; ctx.beginPath(); ctx.ellipse(cx, cy + 14, g.c * .36, g.c * .2, 0, 0, 7); ctx.fill();
      if (mol[i] > 0) { M.C(cx, cy - 4, g.c * .27, IV); M.C(cx - 10, cy - 10, 4, PL.onyx); M.C(cx + 10, cy - 10, 4, PL.onyx); } }
    hud(Math.ceil(Math.max(t, 0)) + ' s  ·  ' + sc); if (t <= 0) end(sc, [sc + ' Treffer']); },
  down(m) { const i = M.cell(m, g); if (i >= 0 && mol[i] > 0) { mol[i] = 0; sc++; M.ok(); } } }); }

{ let d, sc, lives;
const nd = () => { const life = Math.max(.55, 1.4 - sc * .03); d = { x: rf(60, K.W - 60), y: rf(120, K.H - 60), t: life, life }; };
M.add({ id: 'tapdot', start() { sc = 0; lives = 3; nd(); },
  draw(now, dt) { d.t -= dt; M.C(d.x, d.y, 26, IV); M.CO(d.x, d.y, 26 + 34 * d.t / d.life, 'rgba(244,236,216,.5)');
    if (d.t <= 0) { lives--; M.bad(); nd(); if (lives <= 0) end(sc, [sc + ' Punkte getroffen']); }
    hud(sc + '  ·  Leben ' + lives); },
  down(m) { if (Math.hypot(m.x - d.x, m.y - d.y) <= 42) { sc++; M.ok(); nd(); } } }); }

{ let px, it, sc, lives, sp;
const mv = x => { px = Math.max(40, Math.min(K.W - 40, x)); };
M.add({ id: 'catch', start() { px = K.W / 2; it = []; sc = 0; lives = 3; sp = 0; },
  draw(now, dt) { sp -= dt; if (sp <= 0) { it.push({ x: rf(30, K.W - 30), y: 70, v: rf(150, 210) + sc * 3, bomb: Math.random() < .2, c: pick(LX) }); sp = Math.max(.35, .9 - sc * .012); }
    const by = K.H - 56; M.R(px - 46, by, 92, 20, 8, IV);
    for (let i = it.length - 1; i >= 0; i--) { const o = it[i], py0 = o.y; o.y += o.v * dt;
      if (o.bomb) { M.C(o.x, o.y, 15, PL.onyx3); M.CO(o.x, o.y, 15, PL.rubin, 2); } else M.C(o.x, o.y, 14, o.c);
      if (py0 < by + 14 && o.y > by - 10 && Math.abs(o.x - px) < 54) { it.splice(i, 1); if (o.bomb) { M.bad(); end(sc, ['Bombe erwischt']); } else { sc++; M.ok(); } }
      else if (o.y > K.H + 20) { it.splice(i, 1); if (!o.bomb) { lives--; M.bad(); if (lives <= 0) end(sc, [sc + ' gefangen']); } } }
    hud(sc + '  ·  Leben ' + lives); },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 44); if (e.code === 'ArrowRight') mv(px + 44); } }); }

{ let px, ob, t, sp;
const mv = x => { px = Math.max(16, Math.min(K.W - 16, x)); };
M.add({ id: 'dodge', start() { px = K.W / 2; ob = []; t = 0; sp = 0; },
  draw(now, dt) { t += dt; sp -= dt; if (sp <= 0) { const w = rf(40, 100); ob.push({ x: rf(0, K.W - w), w, y: 60, v: rf(190, 270) + t * 6 }); sp = Math.max(.22, .65 - t * .008); }
    M.C(px, K.H - 60, 14, IV); let dead = false;
    for (let i = ob.length - 1; i >= 0; i--) { const o = ob[i]; o.y += o.v * dt; M.R(o.x, o.y, o.w, 22, 6, PL.rubin); if (crect(px, K.H - 60, 13, o.x, o.y, o.w, 22)) dead = true; if (o.y > K.H) ob.splice(i, 1); }
    hud(t.toFixed(1) + ' s'); if (dead) { M.bad(); end(t * 10, ['Überlebt: ' + t.toFixed(1) + ' s']); } },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 40); if (e.code === 'ArrowRight') mv(px + 40); } }); }

{ let y, vy, ob, sp, dist, speed;
const jump = () => { if (y <= .5) { vy = 720; M.beep(400, 700, .1); } };
M.add({ id: 'jump', start() { y = 0; vy = 0; ob = []; sp = 1; dist = 0; speed = 260; },
  draw(now, dt) { const gy = K.H * .72; speed = Math.min(520, 260 + dist * .02); dist += speed * dt; vy -= 1900 * dt; y = Math.max(0, y + vy * dt); if (y <= 0) vy = 0;
    sp -= dt; if (sp <= 0) { ob.push({ x: K.W + 20, w: rf(22, 34), h: rf(30, 62) }); sp = rf(.8, 1.5) * 300 / speed; }
    ctx.fillStyle = 'rgba(212,175,55,.35)'; ctx.fillRect(0, gy, K.W, 2); const cy = gy - y - 18; M.C(90, cy, 18, IV); let dead = false;
    for (let i = ob.length - 1; i >= 0; i--) { const o = ob[i]; o.x -= speed * dt; M.R(o.x, gy - o.h, o.w, o.h, 4, PL.rubin); if (crect(90, cy, 16, o.x, gy - o.h, o.w, o.h)) dead = true; if (o.x < -60) ob.splice(i, 1); }
    hud(Math.floor(dist / 10) + ' m'); if (dead) { M.bad(); end(dist / 10, [Math.floor(dist / 10) + ' Meter weit']); } },
  down: jump, key(e) { if (e.code === 'Space' || e.code === 'ArrowUp') jump(); } }); }

{ let L, cur, n, bx;
const BH = 30, mk = () => { const w = L[n].w, side = n % 2 ? 1 : -1; cur = { x: side > 0 ? K.W - 30 - w : 30, w, d: -side, v: Math.min(200 + n * 9, 480) }; };
const drop = () => { const top = L[n], ov = Math.min(cur.x + cur.w, top.x + top.w) - Math.max(cur.x, top.x);
  if (ov <= 4) { M.bad(); end(n, [n + ' Etagen']); return; }
  if (Math.abs(cur.x - top.x) < 6) { L.push({ x: top.x, w: top.w }); M.beep(700, 1000, .12); } else { L.push({ x: Math.max(cur.x, top.x), w: ov }); M.ok(); }
  n++; mk(); };
M.add({ id: 'stack', start() { L = [{ x: K.W / 2 - 100, w: 200 }]; n = 0; mk(); },
  draw(now, dt) { cur.x += cur.d * cur.v * dt; if (cur.x < 20) { cur.x = 20; cur.d = 1; } if (cur.x + cur.w > K.W - 20) { cur.x = K.W - 20 - cur.w; cur.d = -1; }
    const base = K.H * .66, off = Math.max(0, 130 - (base - n * BH)); L.forEach((l, i) => { const y = base + off - i * BH; if (y < K.H + 30 && y > 40) M.R(l.x, y, l.w, BH - 2, 4, LX[i % LX.length]); });
    M.R(cur.x, base + off - (n + 1) * BH, cur.w, BH - 2, 4, IV); hud(String(n)); },
  down: drop, key(e) { if (e.code === 'Space' || e.code === 'ArrowDown') drop(); } }); }

{ let b, px, ax, sc, lives;
const rs = d => { b = { x: K.W / 2, y: K.H / 2, vx: rf(-140, 140), vy: d * (260 + sc * 9) }; }, mv = x => { px = Math.max(50, Math.min(K.W - 50, x)); };
M.add({ id: 'pong', start() { px = ax = K.W / 2; sc = 0; lives = 3; rs(1); },
  draw(now, dt) { const py = K.H - 56, ay = 90, py0 = b.y; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 10) { b.x = 10; b.vx = Math.abs(b.vx); } if (b.x > K.W - 10) { b.x = K.W - 10; b.vx = -Math.abs(b.vx); }
    const sp = Math.min(380, 180 + sc * 12); ax += Math.max(-sp * dt, Math.min(sp * dt, b.x - ax));
    if (b.vy > 0 && Math.min(py0, b.y) <= py + 22 && Math.max(py0, b.y) >= py - 8 && Math.abs(b.x - px) <= 58) { b.vy = -Math.min(700, b.vy * 1.04); b.vx += (b.x - px) * 4; M.beep(500, 600, .05); }
    if (b.vy < 0 && Math.min(py0, b.y) <= ay + 22 && Math.max(py0, b.y) >= ay - 8 && Math.abs(b.x - ax) <= 58) { b.vy = Math.min(700, -b.vy * 1.02); b.vx += (b.x - ax) * 3; M.beep(400, 500, .05); }
    b.vx = Math.max(-520, Math.min(520, b.vx));
    if (b.y > K.H + 10) { lives--; M.bad(); if (lives <= 0) end(sc, [sc + ' Punkte']); else rs(-1); } else if (b.y < 60) { sc++; M.ok(); rs(1); }
    M.R(ax - 52, ay, 104, 14, 7, PL.goldDark); M.R(px - 52, py, 104, 14, 7, IV); M.C(b.x, b.y, 8, IV); hud(sc + '  ·  Leben ' + lives); },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 44); if (e.code === 'ArrowRight') mv(px + 44); } }); }

{ let al, ox, oy, dir, speed, wave, sc, px, bl, eb, fire, lives, ef;
const build = () => { al = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) al.push({ c, r, a: true }); ox = 30; oy = 90; dir = 1; speed = 40 + wave * 10; };
const mv = x => { px = Math.max(24, Math.min(K.W - 24, x)); };
M.add({ id: 'invaders', start() { wave = 1; sc = 0; px = K.W / 2; bl = []; eb = []; fire = 0; ef = 1; lives = 3; build(); },
  draw(now, dt) { const live = al.filter(a => a.a); if (!live.length) { wave++; build(); bl = []; eb = []; return; }
    ox += dir * speed * (1 + (24 - live.length) * .04) * dt; const wmax = 5 * 46 + 30; if (ox + wmax > K.W - 14 || ox < 14) { dir *= -1; ox = Math.max(14, Math.min(K.W - 14 - wmax, ox)); oy += 20; }
    fire -= dt; if (fire <= 0) { bl.push({ x: px, y: K.H - 70 }); fire = .4; } ef -= dt; if (ef <= 0) { const a = pick(live); eb.push({ x: ox + a.c * 46 + 15, y: oy + a.r * 36 + 20 }); ef = Math.max(.5, 1.3 - wave * .1); }
    live.forEach(a => M.R(ox + a.c * 46, oy + a.r * 36, 30, 20, 6, LX[a.r])); let dead = false;
    for (let i = bl.length - 1; i >= 0; i--) { const b = bl[i]; b.y -= 520 * dt; M.R(b.x - 2, b.y, 4, 12, 2, IV); const h = live.find(a => a.a && b.x > ox + a.c * 46 && b.x < ox + a.c * 46 + 30 && b.y > oy + a.r * 36 && b.y < oy + a.r * 36 + 20); if (h) { h.a = false; sc += 10; bl.splice(i, 1); M.beep(300, 150, .08, 'square', .04); } else if (b.y < 50) bl.splice(i, 1); }
    for (let i = eb.length - 1; i >= 0; i--) { const b = eb[i]; b.y += 250 * dt; M.R(b.x - 2, b.y, 4, 12, 2, PL.rubin); if (b.y > K.H - 70 && b.y < K.H - 40 && Math.abs(b.x - px) < 24) { eb.splice(i, 1); lives--; M.bad(); if (lives <= 0) dead = true; } else if (b.y > K.H) eb.splice(i, 1); }
    live.forEach(a => { if (a.a && oy + a.r * 36 + 20 > K.H - 90) dead = true; });
    M.R(px - 24, K.H - 58, 48, 16, 6, IV); M.R(px - 4, K.H - 68, 8, 12, 2, IV); hud(sc + '  ·  Welle ' + wave + '  ·  Leben ' + lives); if (dead) end(sc, ['Welle ' + wave]); },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 40); if (e.code === 'ArrowRight') mv(px + 40); } }); }

{ let bs, sp, sc, lives;
M.add({ id: 'balloon', start() { bs = []; sp = 0; sc = 0; lives = 3; },
  draw(now, dt) { sp -= dt; if (sp <= 0) { bs.push({ x: rf(40, K.W - 40), y: K.H + 50, r: rf(26, 40), v: rf(70, 110) + sc * 1.6, c: pick(LX), ph: Math.random() * 6 }); sp = Math.max(.45, 1 - sc * .012); }
    for (let i = bs.length - 1; i >= 0; i--) { const b = bs[i]; b.y -= b.v * dt; const x = b.x + Math.sin(now / 500 + b.ph) * 12;
      ctx.strokeStyle = 'rgba(244,236,216,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, b.y + b.r); ctx.lineTo(x, b.y + b.r + 28); ctx.stroke();
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(x, b.y, b.r * .85, b.r, 0, 0, 7); ctx.fill(); b.dx = x;
      if (b.y < 70) { bs.splice(i, 1); lives--; M.bad(); if (lives <= 0) end(sc, [sc + ' geplatzt']); } }
    hud(sc + '  ·  Leben ' + lives); },
  down(m) { for (let i = bs.length - 1; i >= 0; i--) { const b = bs[i]; if (Math.hypot(m.x - b.dx, (m.y - b.y) * .85) <= b.r + 8) { bs.splice(i, 1); sc++; M.beep(700, 300, .08); break; } } } }); }

{ let fr, sc, lives, sp, tr, dn, lp;
const cut = (ax, ay, bx, by) => { for (const f of fr) { if (f.done) continue; if (segd(f.x, f.y, ax, ay, bx, by) < f.r + 6) { if (f.bomb) { M.bad(); end(sc, ['Bombe geschnitten']); break; } f.cut = .5; f.done = true; sc++; M.beep(500, 900, .08); } } };
M.add({ id: 'fruit', start() { fr = []; sc = 0; lives = 3; sp = 0; tr = []; dn = false; lp = null; },
  draw(now, dt) { sp -= dt; if (sp <= 0) { const x = rf(80, K.W - 80); fr.push({ x, y: K.H + 30, vx: (K.W / 2 - x) * rf(.1, .35), vy: -rf(780, 940), r: 28, bomb: Math.random() < .14, c: pick(LX), cut: 0, done: false }); sp = Math.max(.5, 1.1 - sc * .01); }
    for (let i = fr.length - 1; i >= 0; i--) { const f = fr[i]; f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.cut > 0) { f.cut -= dt; const s = (.5 - f.cut) * 60; ctx.fillStyle = f.c; ctx.globalAlpha = Math.max(0, f.cut * 2); ctx.beginPath(); ctx.arc(f.x - s, f.y, f.r, Math.PI / 2, Math.PI * 1.5); ctx.fill(); ctx.beginPath(); ctx.arc(f.x + s, f.y, f.r, -Math.PI / 2, Math.PI / 2); ctx.fill(); ctx.globalAlpha = 1; }
      else if (f.bomb) { M.C(f.x, f.y, f.r, PL.onyx3); M.CO(f.x, f.y, f.r, PL.rubin, 2); } else M.C(f.x, f.y, f.r, f.c);
      if (f.y > K.H + 40 && f.vy > 0) { fr.splice(i, 1); if (!f.bomb && !f.done) { lives--; M.bad(); if (lives <= 0) end(sc, [sc + ' geschnitten']); } } }
    tr = tr.filter(p => now - p.t < 220); ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = 1; i < tr.length; i++) { ctx.strokeStyle = `rgba(244,236,216,${1 - (now - tr[i].t) / 220})`; ctx.beginPath(); ctx.moveTo(tr[i - 1].x, tr[i - 1].y); ctx.lineTo(tr[i].x, tr[i].y); ctx.stroke(); }
    hud(sc + '  ·  Leben ' + lives); },
  down(m) { dn = true; lp = m; tr.push({ x: m.x, y: m.y, t: performance.now() }); }, up() { dn = false; tr = []; },
  move(m) { if (!dn || !K.ptr.down) return; cut(lp.x, lp.y, m.x, m.y); lp = m; tr.push({ x: m.x, y: m.y, t: performance.now() }); } }); }
})();
