(() => {
const M = Mini, K = M.K, ctx = M.ctx, { T, R, O, C, CO, btn, rnd, pick, shuffle, P, hud } = M, end = (s, l) => M.end(s, l), rf = (a, b) => a + Math.random() * (b - a);
const PL = K.PAL, IV = PL.ivory, GL = PL.gold, TX = PL.muted;
const LX = [PL.rubin, PL.bernstein, PL.smaragd, PL.saphir, PL.amethyst, PL.tuerkis];

{ let word, idx, sc, tm, words, fl;
const nw = () => { word = pick(M.words); idx = 0; };
const key = k => { if (k.length !== 1) return; if (k === word[idx]) { idx++; sc++; M.beep(600, 650, .03, 'sine', .03); if (idx >= word.length) { words++; M.ok(); nw(); } } else { fl = .2; sc = Math.max(0, sc - 1); M.bad(); } };
M.add({ id: 'typing', typing: true, start() { sc = 0; tm = 45; words = 0; fl = 0; nw(); },
  draw(now, dt) { tm -= dt; fl = Math.max(0, fl - dt); const w = Math.min(44, (K.W - 30) / word.length);
    [...word].forEach((c, i) => { const x = K.W / 2 + (i - (word.length - 1) / 2) * (w + 4); M.R(x - w / 2, K.H * .24, w, w * 1.25, 8, i < idx ? PL.smaragdDark : i === idx && fl > 0 ? PL.rubinDark : 'rgba(212,175,55,.08)'); T(c, x, K.H * .24 + w * .88, w * .62, i < idx ? IV : TX, 'center', '700'); });
    T('Tippe das Wort', K.W / 2, K.H * .24 + w * 1.25 + 40, 15, TX, 'center', '500'); M.kb(K.H - 190, null, key, false); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + words + ' Wörter'); if (tm <= 0) end(sc * 2, [words + ' Wörter  ·  ' + sc + ' Zeichen']); },
  key(e) { if (/^[a-zA-Z]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

{ let d, sc, tm, sx, sy; const AN = [Math.PI, -Math.PI / 2, 0, Math.PI / 2], nd = () => { d = rnd(4); };
const ans = k => { if (k === d) { sc++; M.beep(600, 700, .04, 'sine', .04); } else { tm -= 2; M.bad(); } nd(); };
M.add({ id: 'arrows', start() { sc = 0; tm = 30; nd(); sx = null; },
  draw(now, dt) { tm -= dt; const cx = K.W / 2, cy = K.H * .38; ctx.save(); ctx.translate(cx, cy); ctx.rotate(AN[d]); ctx.fillStyle = IV; ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(10, -56); ctx.lineTo(10, -22); ctx.lineTo(-70, -22); ctx.lineTo(-70, 22); ctx.lineTo(10, 22); ctx.lineTo(10, 56); ctx.closePath(); ctx.fill(); ctx.restore();
    T('Wische oder tippe in diese Richtung', cx, K.H * .38 + 100, 14, TX, 'center', '500'); ['←', '↑', '→', '↓'].forEach((l, k) => btn(l, cx + (k - 1.5) * 76, K.H - 90, 66, 66, () => ans(k), { size: 26 })); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc); if (tm <= 0) end(sc * 10, [sc + ' richtig']); },
  down(m) { sx = m.x; sy = m.y; }, up(m) { if (sx === null) return; const dx = m.x - sx, dy = m.y - sy; sx = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; ans(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : (dy < 0 ? 1 : 3)); },
  key(e) { const k = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.code]; if (k !== undefined) ans(k); } }); }

{ let dots, ex, ph, sc, chances;
M.add({ id: 'chain', start() { dots = Array.from({ length: 40 }, () => { const a = rf(0, 6.28), v = rf(40, 80); return { x: rf(30, K.W - 30), y: rf(110, K.H - 30), vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(LX) }; }); ex = []; ph = 'wait'; sc = 0; chances = 2; },
  draw(now, dt) { dots.forEach(d => { d.x += d.vx * dt; d.y += d.vy * dt; if (d.x < 10 || d.x > K.W - 10) d.vx *= -1; if (d.y < 90 || d.y > K.H - 10) d.vy *= -1; });
    for (let i = ex.length - 1; i >= 0; i--) { const e = ex[i]; e.t += dt; e.r = e.t < .4 ? 52 * e.t / .4 : e.t < 1 ? 52 : 52 * (1 - (e.t - 1) / .35); if (e.t > 1.35) { ex.splice(i, 1); continue; } }
    for (let i = dots.length - 1; i >= 0; i--) { const d = dots[i]; if (ex.some(e => Math.hypot(e.x - d.x, e.y - d.y) < e.r + 8)) { dots.splice(i, 1); ex.push({ x: d.x, y: d.y, t: 0, r: 0, c: d.c }); sc++; M.beep(300 + sc * 15, 500 + sc * 15, .07, 'sine', .04); } }
    dots.forEach(d => M.C(d.x, d.y, 8, d.c)); ex.forEach(e => { ctx.globalAlpha = .5; M.C(e.x, e.y, e.r, e.c || IV); ctx.globalAlpha = 1; });
    hud(ph === 'wait' ? (chances < 2 ? 'Daneben – noch ein Versuch!' : 'Tippe einmal, um die Kettenreaktion zu starten') : sc + ' Punkte getroffen'); if (ph === 'run' && !ex.length) { if (sc === 0 && chances > 1) { chances--; ph = 'wait'; } else end(sc * 10, [sc + ' von 40 Punkten']); } },
  down(m) { if (ph !== 'wait') return; ph = 'run'; ex.push({ x: m.x, y: m.y, t: 0, r: 0, c: IV }); } }); }

{ let s, th, n, total, ph, tm, msg = '', msgT = 0;
const nb = () => { s = 0; th = 3 + rnd(18); ph = 'play'; };
const bank = () => { total += s; n++; M.ok(); if (n >= 5) end(total * 10, [total + ' Pumpstöße gesichert']); else nb(); };
const pump = () => { s++; M.beep(200 + s * 20, 260 + s * 20, .05, 'sine', .04); if (s > th) { ph = 'pop'; tm = .8; n++; M.bad(); } };
M.add({ id: 'pump', start() { total = 0; n = 0; msg = ''; msgT = 0; nb(); },
  draw(now, dt) { const cx = K.W / 2, cy = K.H * .38, r = 28 + s * 7; msgT = Math.max(0, msgT - dt); if (ph === 'pop') { tm -= dt; T('PENG', cx, cy + 12, 48, PL.rubin, 'center', '700'); if (tm <= 0) { if (n >= 5) { end(total * 10, [total + ' Pumpstöße gesichert']); return; } nb(); } }
    else { ctx.fillStyle = LX[n % 6]; ctx.beginPath(); ctx.ellipse(cx, cy, r * .85, r, 0, 0, 7); ctx.fill(); T(s, cx, cy + 10, Math.max(20, r * .5), PL.onyx, 'center', '700'); ctx.strokeStyle = 'rgba(244,236,216,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy + r); ctx.lineTo(cx, cy + r + 24); ctx.stroke();
      btn('Pumpen', cx - 100, K.H - 100, 170, 62, pump, { size: 20, primary: true }); btn('Sichern', cx + 100, K.H - 100, 170, 62, () => { if (s > 0) bank(); else { msg = 'Noch nichts zu sichern'; msgT = 1.4; } }, { size: 20 }); }
    if (msgT > 0) T(msg, cx, K.H - 150, 16, PL.bernstein, 'center', '600');
    T('Je größer, desto mehr Punkte – aber er kann platzen', cx, K.H - 40, 13, TX, 'center', '500'); hud('Ballon ' + Math.min(5, n + 1) + ' von 5  ·  ' + total); },
  key(e) { if (e.code === 'Space' && ph === 'play') pump(); if (e.code === 'Enter' && ph === 'play' && s > 0) bank(); } }); }

{ let rows, off, c, w, dist, px, speed; const RH = 16, TOP = 70;
const addRow = () => { w = Math.max(130, 270 - dist / 40); c = Math.max(w / 2 + 12, Math.min(K.W - w / 2 - 12, c + rf(-12, 12))); rows.unshift({ c, w }); };
const mv = x => { px = Math.max(10, Math.min(K.W - 10, x)); };
M.add({ id: 'tunnel', start() { dist = 0; off = 0; c = K.W / 2; w = 270; px = K.W / 2; rows = []; for (let i = 0; i < Math.ceil((K.H - TOP) / RH) + 2; i++) rows.push({ c: K.W / 2, w: 270 }); },
  draw(now, dt) { speed = Math.min(420, 200 + dist * .02); dist += speed * dt; off += speed * dt; while (off >= RH) { off -= RH; addRow(); rows.pop(); }
    rows.forEach((r, i) => { const y = TOP + i * RH + off; ctx.fillStyle = PL.onyx3; ctx.fillRect(0, y, r.c - r.w / 2, RH + 1); ctx.fillRect(r.c + r.w / 2, y, K.W, RH + 1); ctx.fillStyle = 'rgba(212,175,55,.5)'; ctx.fillRect(r.c - r.w / 2 - 2, y, 2, RH + 1); ctx.fillRect(r.c + r.w / 2, y, 2, RH + 1); });
    const py = K.H - 80, ri = Math.floor((py - TOP - off) / RH), r = rows[ri]; M.C(px, py, 9, IV); hud(Math.floor(dist / 10) + ' m'); if (r && Math.abs(px - r.c) > r.w / 2 - 9) { M.bad(); end(dist / 10, [Math.floor(dist / 10) + ' Meter']); } },
  down(m) { mv(m.x); }, move(m) { mv(m.x); }, key(e) { if (e.code === 'ArrowLeft') mv(px - 36); if (e.code === 'ArrowRight') mv(px + 36); } }); }

{ let secret, used, inp, hist, msg;
const sub = () => { if (!inp) return; const v = +inp; inp = ''; if (v < 1 || v > 100) { used++; msg = 'Zahl von 1 bis 100 (Versuch verbraucht)'; if (used >= 7) { M.bad(); end(0, ['Gesucht war ' + secret]); } return; } used++; if (v === secret) { M.ok(); end((8 - used) * 100, ['In ' + used + ' Versuchen']); return; } hist.push(v + (v < secret ? '  ↑ höher' : '  ↓ niedriger')); msg = v < secret ? 'Höher!' : 'Niedriger!'; M.beep(300, 300, .08); if (used >= 7) { M.bad(); end(0, ['Gesucht war ' + secret]); } };
const dig = k => { if (k === 'C') inp = inp.slice(0, -1); else if (k === 'OK') sub(); else if (inp.length < 3) inp += k; };
M.add({ id: 'guess', typing: true, start() { secret = 1 + rnd(100); used = 0; inp = ''; hist = []; msg = 'Ich denke an eine Zahl von 1 bis 100'; },
  draw() { const cx = K.W / 2; T(msg, cx, 100, 17, TX, 'center', '600'); hist.slice(-6).forEach((h, i) => T(h, cx, 136 + i * 24, 16, IV, 'center', '500')); T(inp || '–', cx, K.H * .56 - 14, 54, IV, 'center', '700');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].forEach((k, i) => btn(k, cx + (i % 3 - 1) * 90, K.H * .56 + 30 + Math.floor(i / 3) * 62, 82, 54, () => dig(k), { size: 22, primary: k === 'OK' })); hud('Versuch ' + Math.min(7, used + 1) + ' von 7'); },
  key(e) { if (/^[0-9]$/.test(e.key)) dig(e.key); else if (e.key === 'Backspace') dig('C'); else if (e.key === 'Enter') dig('OK'); } }); }

{ let g, sc, N = 8, dn;
const grp = (x, y) => { const c = g[y][x], seen = new Set([y * N + x]), st = [[x, y]]; if (!c) return []; while (st.length) { const [a, b] = st.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const X = a + dx, Y = b + dy; if (X >= 0 && Y >= 0 && X < N && Y < N && g[Y][X] === c && !seen.has(Y * N + X)) { seen.add(Y * N + X); st.push([X, Y]); } }); } return [...seen]; };
const any = () => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x] && grp(x, y).length > 1) return true; return false; };
const col = ['', PL.rubin, PL.bernstein, PL.smaragd, PL.saphir];
M.add({ id: 'popstar', start() { do { g = Array.from({ length: N }, () => Array.from({ length: N }, () => 1 + rnd(4))); } while (!any()); sc = 0; },
  draw() { const gr = M.grid(N); this.g = gr; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x]) M.R(gr.x0 + x * gr.c + 2, gr.y0 + y * gr.c + 2, gr.c - 4, gr.c - 4, 8, col[g[y][x]]); T('Gruppen ab 2 Steinen antippen', K.W / 2, gr.y0 + gr.s + 36, 15, TX, 'center', '500'); hud(String(sc)); },
  down(m) { const i = M.cell(m, this.g); if (i < 0) return; const x = i % N, y = (i / N) | 0, G = grp(x, y); if (G.length < 2) return; G.forEach(k => g[(k / N) | 0][k % N] = 0); sc += G.length * (G.length - 1); M.beep(400 + G.length * 40, 600, .08);
    for (let c = 0; c < N; c++) { const col2 = []; for (let r = N - 1; r >= 0; r--) if (g[r][c]) col2.push(g[r][c]); for (let r = N - 1; r >= 0; r--) g[r][c] = col2[N - 1 - r] || 0; }
    let w = 0; for (let c = 0; c < N; c++) { if (g.some(row => row[c])) { if (w !== c) for (let r = 0; r < N; r++) { g[r][w] = g[r][c]; g[r][c] = 0; } w++; } }
    if (!any()) { const left = g.flat().filter(v => v).length, bonus = Math.max(0, 200 - left * 20); sc += bonus; end(sc, [left ? left + ' Steine übrig (Bonus ' + bonus + ')' : 'Alles geräumt! Bonus ' + bonus]); } } }); }

{ let secret, gs, cur, st, ph, tm; const W5 = M.w5.filter(w => w.length === 5), CC = { g: PL.smaragd, y: PL.bernstein, x: PL.onyx3 };
const ev = (g, s) => { const r = Array(5).fill('x'), rest = []; for (let i = 0; i < 5; i++) { if (g[i] === s[i]) r[i] = 'g'; else rest.push(s[i]); } for (let i = 0; i < 5; i++) if (r[i] !== 'g') { const j = rest.indexOf(g[i]); if (j >= 0) { r[i] = 'y'; rest.splice(j, 1); } } return r; };
const key = k => { if (k === 'BACK') cur = cur.slice(0, -1); else if (k === 'ENTER') { if (cur.length < 5) return; const r = ev(cur, secret); gs.push({ w: cur, r }); [...cur].forEach((c, i) => { const o = st[c]; if (r[i] === 'g' || !o || (r[i] === 'y' && o === CC.x)) st[c] = CC[r[i]]; }); const w = cur; cur = ''; if (w === secret) { M.ok(); end((7 - gs.length) * 100, ['Gelöst in ' + gs.length + ' Versuchen']); } else if (gs.length >= 6) { M.bad(); end(0, ['Das Wort war ' + secret]); } } else if (k.length === 1 && cur.length < 5) cur += k; };
M.add({ id: 'wordle', typing: true, start() { secret = pick(W5); gs = []; cur = ''; st = {}; },
  draw() { const t = Math.min(46, (K.H - 330) / 6 - 4), x0 = K.W / 2 - (5 * (t + 6)) / 2 + 3;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) { const g = gs[r], x = x0 + c * (t + 6), y = 84 + r * (t + 6), ch = g ? g.w[c] : r === gs.length ? cur[c] : ''; if (g) M.R(x, y, t, t, 8, CC[g.r[c]]); else M.O(x, y, t, t, 8, ch ? PL.goldDark : 'rgba(212,175,55,.3)', 1.5); if (ch) T(ch, x + t / 2, y + t * .68, t * .55, IV, 'center', '700'); }
    M.kb(K.H - 190, st, key, true); hud('Versuch ' + Math.min(6, gs.length + 1) + ' von 6'); },
  key(e) { if (e.key === 'Backspace') key('BACK'); else if (e.key === 'Enter') key('ENTER'); else if (/^[a-zA-Z]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

{ let rd, L, ph, tm, gx, sc, res; const X0 = 40, nr = () => { L = Math.round(rf(80, K.W - 120)); ph = 'show'; tm = 1.2; gx = null; };
const conf = () => { if (gx === null) return; const err = Math.abs(gx - X0 - L), p = Math.max(0, Math.round(100 - err / 1.2)); sc += p; res = p; ph = 'res'; M.beep(500, 500, .1); };
const nx = () => { rd++; if (rd >= 5) end(sc, ['Fünf Runden']); else nr(); };
M.add({ id: 'estimate', start() { rd = 0; sc = 0; res = 0; nr(); },
  draw(now, dt) { const cy = K.H * .42, cx = K.W / 2; if (ph === 'show') { tm -= dt; M.R(X0, cy - 3, L, 6, 3, IV); M.R(X0 - 2, cy - 14, 4, 28, 2, IV); T('Merke dir die Länge', cx, cy - 50, 17, TX, 'center', '600'); if (tm <= 0) ph = 'guess'; }
    else { M.R(X0 - 2, cy - 14, 4, 28, 2, IV); T('Wie lang war die Linie? Tippe auf das Ende', cx, cy - 50, 16, TX, 'center', '600'); ctx.fillStyle = 'rgba(212,175,55,.12)'; ctx.fillRect(X0, cy - 1, K.W - X0 * 2, 2);
      if (gx !== null) { M.R(X0, cy - 3, gx - X0, 6, 3, PL.saphir); M.R(gx - 2, cy - 18, 4, 36, 2, PL.saphir); } if (ph === 'res') { M.R(X0 + L - 2, cy - 22, 4, 44, 2, PL.smaragd); T(res + ' Punkte', cx, cy + 70, 28, IV, 'center', '700'); btn(rd >= 4 ? 'Ergebnis' : 'Weiter', cx, K.H * .72, 220, 52, nx, { primary: true }); } else if (gx !== null) btn('Bestätigen', cx, K.H * .72, 220, 52, conf, { primary: true }); }
    hud('Runde ' + (rd + 1) + ' von 5  ·  ' + sc); },
  down(m) { if (ph === 'guess') gx = Math.max(X0, Math.min(K.W - X0, m.x)); }, move(m) { if (ph === 'guess' && gx !== null && m.y > 0) gx = Math.max(X0, Math.min(K.W - X0, m.x)); } }); }

{ let tg, v, rd, sc, ph, res, drag;
const nr = () => { tg = [rnd(256), rnd(256), rnd(256)]; v = [128, 128, 128]; ph = 'mix'; drag = -1; };
const rgb = a => `rgb(${a[0]},${a[1]},${a[2]})`, conf = () => { const d = Math.hypot(v[0] - tg[0], v[1] - tg[1], v[2] - tg[2]); res = Math.max(0, Math.round(100 - d / 2.2)); sc += res; ph = 'res'; M.beep(500, 500, .1); };
const nx = () => { rd++; if (rd >= 5) end(sc, ['Fünf Farben']); else nr(); };
const sy = i => K.H * .56 + i * 52, sl = x => Math.max(0, Math.min(255, Math.round((x - 60) / (K.W - 120) * 255)));
M.add({ id: 'colormix', start() { rd = 0; sc = 0; res = 0; nr(); },
  draw() { const cx = K.W / 2, w = Math.min(180, K.W / 2 - 24); M.R(cx - w - 8, 90, w, 130, 16, rgb(tg)); M.R(cx + 8, 90, w, 130, 16, rgb(v)); T('Ziel', cx - w / 2 - 8, 244, 14, TX, 'center', '600'); T('Deine Mischung', cx + w / 2 + 8, 244, 14, TX, 'center', '600');
    [PL.rubin, PL.smaragd, PL.saphir].forEach((c, i) => { const y = sy(i); M.R(60, y - 2, K.W - 120, 4, 2, 'rgba(212,175,55,.25)'); M.C(60 + v[i] / 255 * (K.W - 120), y, 15, c); });
    if (ph === 'res') { T(res + ' Punkte', cx, K.H * .56 + 164, 24, IV, 'center', '700'); btn(rd >= 4 ? 'Ergebnis' : 'Weiter', cx, K.H * .56 + 214, 220, 50, nx, { primary: true }); } else btn('Fertig', cx, K.H * .56 + 164, 220, 50, conf, { primary: true }); hud('Runde ' + (rd + 1) + ' von 5  ·  ' + sc); },
  down(m) { if (ph !== 'mix') return; drag = -1; for (let i = 0; i < 3; i++) if (Math.abs(m.y - sy(i)) < 26) drag = i; if (drag >= 0) v[drag] = sl(m.x); }, move(m) { if (drag >= 0 && ph === 'mix' && K.ptr.down) v[drag] = sl(m.x); }, up() { drag = -1; } }); }
})();
