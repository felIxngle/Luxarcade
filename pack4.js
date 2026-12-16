(() => {
const M = Mini, K = M.K, ctx = M.ctx, { T, R, O, C, CO, btn, rnd, pick, shuffle, P, hud } = M, end = (s, l) => M.end(s, l);
const PL = K.PAL, X = K.fx, tw = K.tween, TX = PL.muted, ROSE = PL.rubinLight, IV = PL.ivory, GL = PL.goldLight, clamp = K.clamp;
const JC = [PL.rubinLight, PL.bernstein, PL.smaragdLight, PL.saphirLight, PL.amethystLight];
const LN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
/* RID: jeder Neustart entwertet laufende Tween-Callbacks (kein Zustand aus der alten Runde) */
let RID = 0; const G = f => { const r = RID; return (...a) => { if (r === RID) f(...a); }; };
const panel = (x, y, w, h, r = 18) => { ctx.fillStyle = PL.felt; K.rr(x, y, w, h, r); ctx.fill(); ctx.strokeStyle = 'rgba(212,175,55,.4)'; ctx.lineWidth = 1.2; ctx.stroke(); };
const shad = (x, y, rx, a = .4) => { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * .3, 0, 0, 7); ctx.fill(); };
const pnow = () => performance.now(), mkey = f => { const m = {}; return k => m[k] || (m[k] = f(k)); };
/* Kartenflächen (Elfenbein) und Goldrahmen */
const ivoryFace = (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f4ecd8'); g.addColorStop(1, '#e2d4ae'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(156,122,36,.75)'; c.lineWidth = 1.2; K.rr(w * .05, w * .05, w * .9, h - w * .1, w * .07); c.stroke(); };

{ let b, sc, ph, tm, msg, an, wl, wp, wc, gg, wins = 0; const win = p => LN.find(l => l.every(i => b[i] === p)), emp = () => b.map((v, i) => v ? -1 : i).filter(i => i >= 0);
const ctr = i => [gg.x0 + (i % 3 + .5) * gg.c, gg.y0 + (Math.floor(i / 3) + .5) * gg.c];
const put = (i, p) => { b[i] = p; const a = an[i] = { d: 1 }; tw(a, { d: 0 }, 460, 'bounce'); };
const fin = () => { let l; if ((l = win(1))) { sc += 3; wins++; msg = 'Gewonnen'; wc = GL; M.ok(); } else if ((l = win(2))) { msg = 'Verloren'; wc = ROSE; M.bad(); } else if (!emp().length) { sc += 1; msg = 'Unentschieden'; ph = 'res'; tm = 1; return true; } else return false;
  wl = l; wp = { u: 0 }; tw(wp, { u: 1 }, 520, 'out'); ph = 'res'; tm = 1.7; if (wc === GL) { const m = ctr(l[1]); X.burst(m[0], m[1], { n: 24, speed: 170 }); } return true; };
const ai = () => { const e = emp(); let m = -1; if (Math.random() < .2) m = pick(e); for (const p of [2, 1]) if (m < 0) for (const i of e) { b[i] = p; const w = win(p); b[i] = 0; if (w) { m = i; break; } } if (m < 0 && !b[4]) m = 4; if (m < 0) { const c = e.filter(i => [0, 2, 6, 8].includes(i)); m = c.length ? pick(c) : pick(e); } put(m, 2); };
M.add({ id: 'tictactoe', start() { RID++; b = Array(9).fill(0); an = []; wl = null; sc = 0; wins = 0; ph = 'me'; tm = 0; msg = ''; },
  draw(now, dt) { const g = gg = M.grid(3); this.g = g; panel(g.x0 - 14, g.y0 - 14, g.s + 28, g.s + 28, 22); ctx.strokeStyle = 'rgba(212,175,55,.5)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 1; i < 3; i++) { ctx.moveTo(g.x0 + i * g.c, g.y0 + 6); ctx.lineTo(g.x0 + i * g.c, g.y0 + g.s - 6); ctx.moveTo(g.x0 + 6, g.y0 + i * g.c); ctx.lineTo(g.x0 + g.s - 6, g.y0 + i * g.c); } ctx.stroke();
    b.forEach((v, i) => { if (!v) return; const [x, y] = ctr(i), r = g.c * .33, d = an[i] ? an[i].d : 0, yy = y - d * g.c * .55, hot = wl && wl.includes(i);
      shad(x + 2, y + r * .82, r * (1 - d * .35), .5 * (1 - d * .7)); ctx.save(); ctx.globalAlpha = 1 - d * .4; M.C(x, yy, r, v === 1 ? PL.gold : PL.saphir); CO(x, yy, r * .96, 'rgba(246,227,161,.55)', 1.4);
      if (v === 1) { const q = r * .42; ctx.strokeStyle = PL.onyx; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - q, yy - q); ctx.lineTo(x + q, yy + q); ctx.moveTo(x + q, yy - q); ctx.lineTo(x - q, yy + q); ctx.stroke(); } else CO(x, yy, r * .46, IV, 6);
      if (hot) CO(x, yy, r * 1.08 + Math.sin(now / 160) * 1.5, wc, 2.5); ctx.restore(); });
    if (wl) { const a = ctr(wl[0]), c = ctr(wl[2]), u = wp.u; ctx.save(); ctx.lineCap = 'round'; ctx.shadowColor = wc; ctx.shadowBlur = 18; ctx.strokeStyle = wc; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = IV; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
    if (ph === 'ai') { tm -= dt; if (tm <= 0) { ai(); if (!fin()) ph = 'me'; } } else if (ph === 'res') { tm -= dt; if (tm <= 0) { if (msg === 'Verloren') { ph = 'x'; end(sc, ['Serie beendet']); return; } if (msg === 'Gewonnen' && wins >= 3) { ph = 'x'; end(sc, ['3 Siege geschafft!']); return; } b = Array(9).fill(0); an = []; wl = null; ph = 'me'; msg = ''; } }
    T(msg || 'Du bist X', K.W / 2, g.y0 + g.s + 48, 18, TX, 'center', '600'); hud(sc + ' Punkte  ·  Sieg 3, Remis 1'); },
  down(m) { if (ph !== 'me') return; const i = M.cell(m, this.g); if (i < 0 || b[i]) return; put(i, 1); M.beep(500, 520, .05); if (!fin()) { ph = 'ai'; tm = .55; } } }); }

{ let pile, sc, ph, tm, last, ent, gh, sg;
const np = dl => { pile = 4 * (3 + rnd(3)) + 1 + rnd(3); ph = 'me'; last = 0; const t = pnow() + dl; ent = []; for (let i = 0; i < pile; i++) ent[i] = t + i * 24; };
const out = k => { for (let j = 0; j < k; j++) { const a = { u: 0, i: pile + j }; gh.push(a); tw(a, { u: 1 }, 520, 'in', () => { const n = gh.indexOf(a); if (n >= 0) gh.splice(n, 1); }); } };
const take = k => { if (ph !== 'me') return; pile -= k; last = k; out(k); if (pile <= 0) { sc++; M.ok(); if (sc >= 3) { ph = 'x'; end(sc * 10, [sc + ' Siege']); return; } np(450); } else { ph = 'ai'; tm = .8; } };
const pos = i => { const per = 10, w = Math.min(26, (K.W - 60) / per); return [K.W / 2 + ((i % per) - (per - 1) / 2) * w * 1.15, 130 + Math.floor(i / per) * 70]; };
const stick = (x, y, a) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.fillStyle = sg; K.rr(-5, 0, 10, 54, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,240,190,.5)'; ctx.fillRect(-2.5, 4, 1.6, 44); ctx.fillStyle = PL.bernsteinDark; ctx.beginPath(); ctx.ellipse(0, 1, 4.6, 2, 0, 0, 7); ctx.fill(); ctx.restore(); };
M.add({ id: 'nim', start() { RID++; sc = 0; gh = []; np(0); },
  draw(now, dt) { if (ph === 'ai') { tm -= dt; if (tm <= 0) { let k = pile % 4 || 1; if (Math.random() < .22) k = 1 + rnd(Math.min(3, pile)); k = Math.min(k, pile); pile -= k; last = k; out(k); if (pile <= 0) { ph = 'x'; M.bad(); end(sc * 10, [sc + ' Siege']); return; } ph = 'me'; } }
    sg = ctx.createLinearGradient(-5, 0, 5, 0); sg.addColorStop(0, '#9a6a14'); sg.addColorStop(.38, '#f5c45a'); sg.addColorStop(1, '#a8741a');
    for (let i = 0; i < pile; i++) { const [x, y] = pos(i), e = X.reduced ? 1 : K.ease((now - ent[i]) / 380); if (e <= 0) continue; shad(x, y + 54, 9, .4 * e); stick(x, y - (1 - e) * 70 * (1 + .12 * Math.sin(e * 9)), e); }
    gh.forEach(a => { const [x, y] = pos(a.i); stick(x + a.u * 14, y - a.u * 90, 1 - a.u); });
    T('Wer den letzten Stab nimmt, gewinnt', K.W / 2, K.H * .5, 16, TX, 'center', '500'); if (last) T(ph === 'me' ? 'Gegner nahm ' + last : '', K.W / 2, K.H * .5 + 28, 15, ROSE, 'center', '600');
    [1, 2, 3].forEach((k, i) => { if (ph === 'me' && k <= pile) btn(String(k), K.W / 2 + (i - 1) * 100, K.H * .72, 84, 72, () => take(k), { size: 30 }); }); hud(sc + ' Siege  ·  ' + pile + ' Stäbe'); } }); }

{ let tubes, sel, lvl, sc, moves, rects, pour, busy;
const col = JC, solved = () => tubes.every(t => !t.length || (t.length === 4 && t.every(c => c === t[0])));
const hasMove = () => tubes.some((t, i) => { if (!t.length) return false; const top = t[t.length - 1], fullMono = t.length === 4 && t.every(c => c === top); return tubes.some((d, j) => { if (j === i || d.length >= 4) return false; if (!d.length) return !fullMono; return d[d.length - 1] === top; }); });
const gen = () => { const nc = 3 + lvl; let s; do { const segs = []; for (let c = 0; c < nc; c++) for (let k = 0; k < 4; k++) segs.push(c); shuffle(segs); tubes = []; for (let i = 0; i < nc + 2; i++) tubes.push(i < nc ? segs.slice(i * 4, i * 4 + 4) : []); } while (solved()); sel = -1; moves = 0; pour = null; busy = false; };
const tap = i => { if (busy) return; if (sel < 0) { if (tubes[i].length) sel = i; return; } if (sel === i) { sel = -1; return; } const si = sel, s = tubes[si], d = tubes[i], c = s[s.length - 1]; if (d.length === 4 || (d.length && d[d.length - 1] !== c)) { M.bad(); sel = tubes[i].length ? i : -1; return; } let n = 0; while (s.length && s[s.length - 1] === c && d.length < 4) { d.push(s.pop()); n++; } moves++; sel = -1; M.beep(500, 700, .08);
  busy = true; pour = { s: si, d: i, c, n, u: 0 };
  tw(pour, { u: 1 }, 560, 'inout', G(() => { pour = null; busy = false; if (solved()) { sc += Math.max(20, 150 - moves * 3); lvl++; M.ok(); if (lvl >= 3) end(sc, ['Alle Stufen gelöst']); else gen(); } })); };
M.add({ id: 'watersort', start() { RID++; lvl = 0; sc = 0; gen(); },
  draw() { const n = tubes.length, per = n > 5 ? 4 : n, rows = Math.ceil(n / per), tw_ = 54, gap = 22, th = 4 * 36 + 14; rects = []; const ps = tubes.map((t, i) => { const r = Math.floor(i / per), cnt = Math.min(per, n - r * per); return [K.W / 2 + ((i % per) - (cnt - 1) / 2) * (tw_ + gap), 130 + r * (th + 40)]; });
    const am0 = pour ? Math.min(1, pour.u * 5, (1 - pour.u) * 5) : 0, dr0 = pour && ps[pour.d][0] < ps[pour.s][0] ? -1 : 1;
    tubes.forEach((t, i) => { const [x, y0] = ps[i], isS = pour && pour.s === i, isD = pour && pour.d === i, y = y0 + (sel === i ? -14 : 0); rects.push([x - tw_ / 2, y0, tw_, th]);
      let am = 0, dir = 1, tx = 0, ty = 0; if (isS) { am = am0; dir = dr0; tx = (ps[pour.d][0] - dir * 38 - x) * am; ty = (ps[pour.d][1] - y0 - 34) * am; }
      ctx.save(); ctx.translate(x + tx, y + ty); if (am) ctx.rotate(dir * am * .62); ctx.translate(-x, -y); shad(x, y + th + 6, 30, .3);
      M.O(x - tw_ / 2, y, tw_, th, 16, sel === i ? GL : 'rgba(212,175,55,.35)', 2);
      t.forEach((c, k) => { let f = 1; if (isD && k >= t.length - pour.n) f = clamp(pour.u * pour.n * 1.15 - (k - (t.length - pour.n)), 0, 1); if (f > 0) M.R(x - tw_ / 2 + 5, y + th - 8 - (k + 1) * 36 + (1 - f) * 33, tw_ - 10, 33 * f, 9, col[c]); });
      if (isS) for (let j = 0; j < pour.n; j++) { const f = 1 - clamp(pour.u * pour.n * 1.15 - (pour.n - 1 - j), 0, 1), k = t.length + j; if (f > 0) M.R(x - tw_ / 2 + 5, y + th - 8 - (k + 1) * 36 + (1 - f) * 33, tw_ - 10, 33 * f, 9, col[pour.c]); }
      ctx.restore(); });
    if (pour && pour.u > .12 && pour.u < .9) { const [dx, dy] = ps[pour.d], [sx, sy] = ps[pour.s], dr = dr0, a = dr * am0 * .62, px = sx + (dx - dr * 38 - sx) * am0, py = sy + (dy - sy - 34) * am0, mx = px + dr * tw_ / 2 * Math.cos(a), my = py + dr * tw_ / 2 * Math.sin(a), ty = dy + th - 8 - tubes[pour.d].length * 36 * Math.min(1, pour.u * 1.2);
      ctx.strokeStyle = col[pour.c]; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx, my + 2); ctx.quadraticCurveTo(mx + dr * 8, my + 40, dx, Math.max(my + 12, ty)); ctx.stroke(); }
    const by = 130 + rows * (th + 40) + 20, stuck = !busy && !pour && !hasMove(); btn(stuck ? 'Neu mischen (kostenlos)' : 'Neu mischen (−25)', K.W / 2 - 100, by, 180, 44, () => { if (!busy && (stuck || sc >= 25)) { if (!stuck) sc -= 25; gen(); } }, { size: 15 }); btn('Aufgeben', K.W / 2 + 100, by, 180, 44, () => end(0, ['Aufgegeben']), { size: 15 }); hud('Stufe ' + (lvl + 1) + ' von 3  ·  Züge ' + moves + '  ·  ' + sc + ' Punkte'); },
  down(m) { const i = rects.findIndex(r => m.x >= r[0] && m.x <= r[0] + r[2] && m.y >= r[1] && m.y <= r[1] + r[3]); if (i >= 0) tap(i); } }); }

{ let g, left, pc, ct; const N = 8, NC = 5, col = JC;
const region = () => { const c = g[0], seen = new Set([0]), st = [0]; while (st.length) { const k = st.pop(), x = k % N, y = (k / N) | 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const X = x + dx, Y = y + dy, j = Y * N + X; if (X >= 0 && Y >= 0 && X < N && Y < N && !seen.has(j) && g[j] === c) { seen.add(j); st.push(j); } }); } return seen; };
const fl = c => { if (g[0] === c || M.over()) return; const r = region(), t = pnow(); r.forEach(k => { pc[k] = g[k]; ct[k] = t + ((k % N) + ((k / N) | 0)) * 28; g[k] = c; }); left--; M.beep(400 + c * 80, 500, .06); const all = g.every(v => v === g[0]); if (all) { M.ok(); end(100 + left * 20, ['Noch ' + left + ' Züge übrig']); } else if (left <= 0) { M.bad(); end(Math.round(region().size / (N * N) * 100), ['Zu langsam: ' + Math.round(region().size / (N * N) * 100) + '% gefüllt']); } };
M.add({ id: 'flood', start() { RID++; g = Array.from({ length: N * N }, () => rnd(NC)); left = 16; pc = Array(N * N).fill(0); ct = Array(N * N).fill(0); },
  draw(now) { const gr = M.grid(N); panel(gr.x0 - 8, gr.y0 - 8, gr.s + 16, gr.s + 16, 16); for (let i = 0; i < N * N; i++) { const e = X.reduced ? 1 : (now - ct[i]) / 240, s = e > 0 && e < 1 ? 1 + .16 * Math.sin(Math.PI * e) : 1, x = gr.x0 + (i % N) * gr.c + 1, y = gr.y0 + Math.floor(i / N) * gr.c + 1, w = gr.c - 2, d = w * (s - 1) / 2; M.R(x - d, y - d, w * s, w * s, 6, col[e < 0 ? pc[i] : g[i]]); }
    for (let c = 0; c < NC; c++) btn('', K.W / 2 + (c - 2) * 62, gr.y0 + gr.s + 50, 50, 50, () => fl(c), { fill: col[c], r: 25 }); hud('Züge übrig: ' + left); } }); }

{ let pegs, sel, moves, an; const ND = 4;
const tap = i => { if (an) return; if (sel < 0) { if (pegs[i].length) sel = i; return; } if (sel === i) { sel = -1; return; } const s = pegs[sel], d = pegs[i], x = s[s.length - 1]; if (d.length && d[d.length - 1] < x) { M.bad(); sel = -1; return; }
  const a = an = { d: s.pop(), from: sel, to: i, sl: s.length, dl: d.length, u: 0 }; moves++; sel = -1; M.beep(400, 500, .06);
  tw(a, { u: 1 }, 520, 'linear', G(() => { d.push(a.d); an = null; M.beep(300, 260, .05); if (pegs[2].length === ND) { M.ok(); end(Math.max(10, 1000 - (moves - 15) * 40), [moves + ' Züge (Minimum 15)']); } })); };
M.add({ id: 'hanoi', start() { RID++; pegs = [[4, 3, 2, 1], [], []]; sel = -1; moves = 0; an = null; },
  draw() { const pw = Math.min(150, (K.W - 30) / 3), by = K.H * .62, px = i => K.W / 2 + (i - 1) * pw, disc = (x, y, d, sh) => { const w = pw * (.28 + .16 * d); if (sh) shad(x, y + 40, w / 2, .35); M.R(x - w / 2, y, w, 25, 8, M.P[d - 1]); };
    ctx.fillStyle = PL.felt; K.rr(K.W / 2 - pw * 1.5 - 6, by - 215, pw * 3 + 12, 240, 18); ctx.fill(); ctx.strokeStyle = 'rgba(212,175,55,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    pegs.forEach((p, i) => { const x = px(i); M.R(x - 4, by - 190, 8, 190, 4, PL.goldDark); M.R(x - pw / 2 + 8, by, pw - 16, 6, 3, PL.gold);
      p.forEach((d, k) => disc(x, by - (k + 1) * 28 - (sel === i && k === p.length - 1 ? 40 : 0), d)); });
    if (an) { const u = an.u, xs = px(an.from), xd = px(an.to), ys = by - (an.sl + 1) * 28, yd = by - (an.dl + 1) * 28, yp = by - 215, s = clamp((u - .3) / .4, 0, 1), e = s * s * (3 - 2 * s);
      disc(xs + (xd - xs) * e, u < .3 ? ys + (yp - ys) * (u / .3) : u < .7 ? yp : yp + (yd - yp) * ((u - .7) / .3), an.d, 1); }
    T('Alle Scheiben auf den rechten Turm', K.W / 2, by + 60, 15, TX, 'center', '500'); hud('Züge ' + moves); },
  down(m) { const pw = Math.min(150, (K.W - 30) / 3), i = Math.floor((m.x - K.W / 2) / pw + 1.5); if (i >= 0 && i < 3 && m.y > 100) tap(i); } }); }

{ let code, gs, cur, cs;
const pal = M.P, NMS = ['Rot', 'Gelb', 'Grün', 'Blau', 'Lila', 'Türkis'], fb = (a, c) => { let bl = 0, wh = 0; const ca = [], cc = []; a.forEach((v, i) => { if (v === c[i]) bl++; else { ca.push(v); cc.push(c[i]); } }); ca.forEach(v => { const j = cc.indexOf(v); if (j >= 0) { wh++; cc.splice(j, 1); } }); return [bl, wh]; };
const sub = () => { if (cur.some(v => v < 0)) return; const [b, w] = fb(cur, code); gs.push({ g: cur.slice(), b, w, t: pnow() }); cur = [-1, -1, -1, -1]; cs = [1, 1, 1, 1]; if (b === 4) { M.ok(); end((9 - gs.length) * 100, ['In ' + gs.length + ' Versuchen']); } else if (gs.length >= 8) { M.bad(); end(0, ['Code war: ' + code.map(c => NMS[c]).join(' ')]); } };
M.add({ id: 'mastermind', start() { RID++; code = [0, 0, 0, 0].map(() => rnd(6)); gs = []; cur = [-1, -1, -1, -1]; cs = [1, 1, 1, 1]; },
  draw(now) { const rh = Math.min(44, (K.H - 330) / 9), x0 = K.W / 2 - 100; panel(x0 - 36, 90, 262, rh * 8 + 12, 16); for (let r = 0; r < 8; r++) { const y = 96 + r * rh, g = gs[r], c = r === gs.length ? cur : g && g.g; for (let i = 0; i < 4; i++) { const v = c ? c[i] : -1, s = c === cur ? cs[i] : 1; if (v >= 0) M.C(x0 + i * 40, y + rh / 2, rh * .38 * s, pal[v]); else CO(x0 + i * 40, y + rh / 2, rh * .38, 'rgba(212,175,55,.25)', 1.5); }
      if (g) for (let i = 0; i < 4; i++) { const e = X.reduced ? 1 : clamp((now - g.t - i * 70) / 170, 0, 1), px = x0 + 190 + (i % 2) * 14, py = y + rh / 2 - 7 + Math.floor(i / 2) * 14; if (e <= 0) CO(px, py, 4, 'rgba(255,255,255,.1)', 1); else M.C(px, py, 5 * e * (1 + .5 * Math.sin(e * Math.PI)), i < g.b ? IV : i < g.b + g.w ? PL.gold : 'rgba(255,255,255,.12)'); } }
    const py = K.H - 130; pal.forEach((c, i) => btn('', K.W / 2 + (i - 2.5) * 54, py, 46, 46, () => { const k = cur.indexOf(-1); if (k >= 0) { cur[k] = i; cs[k] = 0; tw(cs, { [k]: 1 }, 260, 'back'); } }, { fill: c, r: 23 }));
    btn('Löschen', K.W / 2 - 90, py + 56, 150, 44, () => { for (let i = 3; i >= 0; i--) if (cur[i] >= 0) { cur[i] = -1; cs[i] = 1; break; } }, { size: 15 }); btn('Prüfen', K.W / 2 + 90, py + 56, 150, 44, sub, { size: 15, primary: !cur.includes(-1) }); hud('Versuch ' + Math.min(8, gs.length + 1) + ' von 8'); } }); }

{ let cur, nx, sc, ph, tm, okv, an; const cw = 116, ch = 164, OFF = 132, nm = v => ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'][v];
const hf = mkey(v => (c, w, h) => { ivoryFace(c, w, h); const t = nm(v), red = v > 10 ? PL.rubinDark : '#15130f'; K.stxt(t, w / 2, h * .62, w * .5, red, 'center', '700'); K.stxt(t, w * .17, h * .17, w * .17, red, 'center', '700'); c.save(); c.translate(w * .83, h * .83); c.rotate(Math.PI); K.stxt(t, 0, 0, w * .17, red, 'center', '700'); c.restore(); });
const card = (x, y, v, o) => X.card3d(ctx, x - cw / 2, y - ch / 2, cw, ch, Object.assign({ key: 'hl' + v, face: hf(v), r: 11 }, o));
const guess = up => { if (ph !== 'ask') return; nx = 1 + rnd(13); okv = up ? nx >= cur : nx <= cur; ph = 'fly'; const a = an = { u: 0, f: 0, s: 0, sh: 0 };
  tw(a, { u: 1 }, 420, 'inout', G(() => tw(a, { f: 1 }, 350, 'inout', G(() => { ph = 'res'; tm = .6; })))); M.beep(350, 420, .05); };
const res = () => { const cx = K.W / 2, cy = K.H * .38; if (okv) { sc++; M.ok(); X.burst(cx + OFF, cy, { n: 16, speed: 150 }); X.pop('+1', cx + OFF, cy - 100, { size: 26 }); ph = 'shift'; const a = an; tw(a, { s: 1 }, 320, 'inout', G(() => { cur = nx; an = null; ph = 'ask'; })); } else { M.bad(); an.sh = pnow(); ph = 'fail'; tm = .8; } };
M.add({ id: 'higherlower', start() { RID++; cur = 1 + rnd(13); sc = 0; ph = 'ask'; tm = 0; an = null; },
  draw(now, dt) { const cx = K.W / 2, cy = K.H * .38;
    if (ph === 'res') { tm -= dt; if (tm <= 0) res(); } else if (ph === 'fail') { tm -= dt; if (tm <= 0) { ph = 'x'; end(sc * 10, [sc + ' in Folge']); } }
    if (ph === 'ask') { ctx.strokeStyle = 'rgba(212,175,55,.25)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 6]); K.rr(cx + OFF - cw / 2, cy - ch / 2, cw, ch, 11); ctx.stroke(); ctx.setLineDash([]); }
    for (let j = 3; j >= 0; j--) card(cx - OFF - j * 1.6, cy - j * 2.4, 0, { flip: 0, shadow: j === 0, key: 'hlb', face: null }); /* Stapel */
    const s = an ? an.s : 0; ctx.save(); ctx.globalAlpha = 1 - s; card(cx - s * OFF, cy, cur); ctx.restore();
    if (an) { const u = an.u, e = Math.sin(Math.PI * u); let dx = 0; if (an.sh) { const t = (now - an.sh) / 420; if (t < 1) dx = Math.sin(t * 34) * 6 * (1 - t); }
      card(cx - OFF + (OFF * 2) * u - s * OFF + dx, cy - e * 38, nx, { flip: an.f, lift: Math.max(e * .9, Math.sin(Math.PI * an.f) * .5), tilt: e * .25 * (1 - u), key: 'hl' + nx }); }
    if (ph === 'ask') { btn('Höher', cx - 100, K.H * .76, 170, 60, () => guess(true), { size: 20, primary: true }); btn('Tiefer', cx + 100, K.H * .76, 170, 60, () => guess(false), { size: 20 }); }
    else if (ph === 'res' || ph === 'fail' || ph === 'shift') T(okv ? 'Richtig' : 'Falsch', cx, K.H * .76, 24, okv ? PL.smaragdLight : ROSE, 'center', '700');
    T('Gleich zählt als richtig', cx, K.H * .76 + 56, 13, TX, 'center', '500'); hud(sc + ' in Folge'); } }); }

{ let p, c, pts, die, turn, tm, msg, rolling, rd, rn, dw;
const hold = () => { if (rolling || turn !== 'p') return; p += pts; pts = 0; if (p >= 50) { M.ok(); end(100 + (50 - c) * 2, ['Du: ' + p + '  Gegner: ' + c]); return; } turn = 'c'; tm = .8; msg = ''; };
const land = who => { rolling = false; if (die === 1) { pts = 0; msg = who === 'p' ? 'Eine 1 – Zug verloren' : 'Gegner würfelt eine 1'; turn = who === 'p' ? 'c' : 'p'; tm = .8; M.bad(); X.shake(8, 300); } else { pts += die; if (who === 'c') tm = .7; } };
const roll = who => { if (rolling) return; die = 1 + rnd(6); rolling = true; dw = who; rn++; msg = ''; const d = rd = { t: 0 }; M.beep(300, 200, .08, 'square', .04); tw(d, { t: 1 }, 900, 'linear', G(() => land(who))); };
M.add({ id: 'pig', start() { RID++; p = 0; c = 0; pts = 0; die = 0; turn = 'p'; tm = 0; msg = ''; rolling = false; rd = { t: 1 }; rn = 0; dw = 'p'; },
  draw(now, dt) { const cx = K.W / 2; panel(cx - 95, 112, 190, 168, 20); ctx.save(); if (!die) ctx.globalAlpha = .5; const cp = dw === 'c'; X.die3d(ctx, cx, 192, 76, { value: die || 5, rollT: rd.t, seed: rn + 1, color: cp ? '#b8283f' : '#efe6d2', pip: cp ? '#f4ecd8' : '#15130f' }); ctx.restore();
    T('Du ' + p + '   Gegner ' + c + '   (Ziel 50)', cx, 312, 18, IV, 'center', '600'); T('Punkte dieser Runde: ' + pts, cx, 342, 16, TX, 'center', '500'); T(msg, cx, 372, 15, ROSE, 'center', '600');
    if (turn === 'p') { if (tm > 0) tm -= dt; if (tm <= 0 && !rolling) { btn('Würfeln', cx - 100, K.H * .66, 170, 60, () => roll('p'), { size: 20, primary: true }); btn('Behalten', cx + 100, K.H * .66, 170, 60, hold, { size: 20 }); } }
    else { if (!rolling) { tm -= dt; if (tm <= 0) { if (pts >= 16 || c + pts >= 50) { c += pts; pts = 0; if (c >= 50) { M.bad(); end(p, ['Gegner gewinnt: ' + c]); return; } msg = 'Gegner behält'; turn = 'p'; tm = .6; } else roll('c'); } } T('Gegner ist dran', cx, K.H * .66, 16, TX, 'center', '500'); } hud('Du ' + p + '  ·  Gegner ' + c); } }); }

{ let sc, lives, me, cp, ph, tm, du; const NM = ['Schere', 'Stein', 'Papier'], IC = [PL.rubinLight, PL.bernstein, PL.tuerkisLight], cw = 100, chh = 140;
const ico = (c, k, x, y, s, col) => { c.strokeStyle = c.fillStyle = col; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); if (k === 1) { c.arc(x, y, s * .8, 0, 7); c.fill(); } else if (k === 2) { c.rect(x - s * .7, y - s * .9, s * 1.4, s * 1.8); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(x - s * .35, y - s * .35); c.lineTo(x + s * .35, y - s * .35); c.moveTo(x - s * .35, y + s * .1); c.lineTo(x + s * .35, y + s * .1); c.stroke(); } else { c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke(); c.beginPath(); c.arc(x - s, y + s, 5, 0, 7); c.arc(x + s, y + s, 5, 0, 7); c.stroke(); } };
const face = mkey(k => (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#26221a'); g.addColorStop(1, '#14120e'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(212,175,55,.75)'; c.lineWidth = 1.4; K.rr(w * .06, w * .06, w * .88, h - w * .12, w * .06); c.stroke(); ico(c, k, w / 2, h * .42, w * .24, IC[k]); K.txt(NM[k], w / 2, h * .86, 14, IV, 'center', '600'); });
const reveal = () => { const r = (me - cp + 3) % 3, cx = K.W / 2, cy = K.H * .32; if (r === 1) { sc++; M.ok(); tw(du, { lm: 1 }, 380, 'back'); X.burst(cx - 80, cy, { n: 16, speed: 150 }); X.pop('+1', cx - 80, cy - 90, { size: 24 }); } else if (r === 2) { lives--; M.bad(); tw(du, { lc: 1 }, 380, 'back'); } else { tw(du, { lm: .35, lc: .35 }, 300, 'out'); } ph = 'show'; tm = 1.2; };
const play = k => { if (ph !== 'pick' || M.over()) return; ph = 'duel'; me = k; cp = rnd(3); const d = du = { a: 0, f: 0, lm: 0, lc: 0 }; M.beep(500, 600, .05); tw(d, { a: 1 }, 320, 'out', G(() => tw(d, { f: 1 }, 350, 'inout', G(reveal)))); };
M.add({ id: 'rps', start() { RID++; sc = 0; lives = 3; me = -1; cp = -1; ph = 'pick'; tm = 0; du = null; },
  draw(now, dt) { const cx = K.W / 2, cy = K.H * .32; if (ph === 'show') { tm -= dt; if (tm <= 0) { if (lives <= 0) { ph = 'x'; end(sc * 10, [sc + ' Siege']); return; } ph = 'pick'; du = null; me = -1; } }
    if (du) { const r = (me - cp + 3) % 3, a = du.a, e = K.ease(a); ctx.save(); ctx.globalAlpha = a * (ph === 'show' && r === 2 ? .6 : 1); X.card3d(ctx, cx - 80 - cw / 2, cy - chh / 2 + (1 - e) * 150, cw, chh, { flip: 1, lift: du.lm, key: 'rps' + me, face: face(me), r: 10 }); ctx.restore();
      ctx.save(); ctx.globalAlpha = a * (ph === 'show' && r === 1 ? .6 : 1); X.card3d(ctx, cx + 80 - cw / 2, cy - chh / 2 - (1 - e) * 110, cw, chh, { flip: du.f, lift: Math.max(du.lc, Math.sin(Math.PI * du.f) * .5), key: 'rps' + cp, face: face(cp), r: 10 }); ctx.restore(); T('gegen', cx, cy + 5, 14, TX);
      if (ph === 'show') T(r === 0 ? 'Unentschieden' : r === 1 ? 'Gewonnen' : 'Verloren', cx, cy + 112, 22, r === 1 ? PL.smaragdLight : r === 2 ? ROSE : TX, 'center', '700'); }
    else T('Wähle', cx, cy, 24, TX, 'center', '600');
    [0, 1, 2].forEach(k => { const x = cx + (k - 1) * 112, y = K.H * .72, st = K.btnFx(x, y, cw, chh), sel = me === k && ph !== 'pick', pk = ph === 'pick'; ctx.save(); if (!pk && !sel) ctx.globalAlpha = .4;
      X.card3d(ctx, x - cw / 2, y - chh / 2, cw, chh, { flip: 1, rot: (k - 1) * .07, lift: sel ? .8 : pk ? st.h * .5 + st.hold * .2 : 0, tilt: pk && st.h > .05 ? clamp((K.ptr.x - x) / 50, -1, 1) * .35 * st.h : 0, key: 'rps' + k, face: face(k), r: 10 }); ctx.restore(); K.addBtn(x - cw / 2, y - chh / 2, cw, chh, () => play(k), st); });
    hud(sc + ' Siege  ·  Leben ' + lives); } }); }

{ let g, fx, sel, t0, pa; const conflict = (r, c) => { const v = g[r][c]; if (!v) return false; for (let i = 0; i < 4; i++) { if (i !== c && g[r][i] === v) return true; if (i !== r && g[i][c] === v) return true; } const br = r - r % 2, bc = c - c % 2; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) if ((br + y !== r || bc + x !== c) && g[br + y][bc + x] === v) return true; return false; };
const gen = () => { const dg = shuffle([0, 1, 2, 3]), bands = pick([[0, 1], [1, 0]]), rows = [], cols = []; bands.forEach(b => shuffle([0, 1]).forEach(i => rows.push(b * 2 + i))); pick([[0, 1], [1, 0]]).forEach(b => shuffle([0, 1]).forEach(i => cols.push(b * 2 + i))); g = rows.map(r => cols.map(c => dg[(2 * (r % 2) + (r >> 1) + c) % 4] + 1)); fx = g.map(r => r.map(() => true)); shuffle(Array.from({ length: 16 }, (_, i) => i)).slice(0, 8).forEach(i => { g[i >> 2][i & 3] = 0; fx[i >> 2][i & 3] = false; }); };
const put = v => { if (!sel) return; const [r, c] = sel; if (fx[r][c]) return; g[r][c] = v; if (v) { M.beep(500, 520, .04); pa[r * 4 + c] = pnow(); } if (g.every((row, r) => row.every((x, c) => x && !conflict(r, c)))) { const s = (pnow() - t0) / 1000; M.ok(); end(Math.max(50, 600 - s * 4), [Math.round(s) + ' Sekunden']); } };
M.add({ id: 'sudoku4', start() { RID++; gen(); sel = null; t0 = pnow(); pa = Array(16).fill(-1e9); },
  draw(now) { const gr = M.grid(4); this.g = gr; panel(gr.x0 - 8, gr.y0 - 8, gr.s + 16, gr.s + 16, 16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = gr.x0 + c * gr.c, y = gr.y0 + r * gr.c, s = sel && sel[0] === r && sel[1] === c; M.R(x + 3, y + 3, gr.c - 6, gr.c - 6, 8, s ? 'rgba(212,175,55,.28)' : fx[r][c] ? '#1e1b15' : 'rgba(255,255,255,.05)');
      if (g[r][c]) { const e = X.reduced ? 1 : (now - pa[r * 4 + c]) / 260, sc = e < 1 ? 1 + .35 * Math.sin(Math.PI * e) : 1; ctx.save(); ctx.translate(x + gr.c / 2, y + gr.c / 2 + 14); ctx.scale(sc, sc); T(g[r][c], 0, 0, 42, conflict(r, c) ? ROSE : fx[r][c] ? IV : PL.saphirLight, 'center', '600'); ctx.restore(); } }
    ctx.strokeStyle = 'rgba(212,175,55,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gr.x0 + gr.s / 2, gr.y0); ctx.lineTo(gr.x0 + gr.s / 2, gr.y0 + gr.s); ctx.moveTo(gr.x0, gr.y0 + gr.s / 2); ctx.lineTo(gr.x0 + gr.s, gr.y0 + gr.s / 2); ctx.stroke();
    [1, 2, 3, 4, 0].forEach((v, i) => btn(v || 'C', K.W / 2 + (i - 2) * 64, gr.y0 + gr.s + 50, 54, 54, () => put(v), { size: 22 })); hud(Math.round((pnow() - t0) / 1000) + ' s'); },
  down(m) { const i = M.cell(m, this.g); if (i >= 0) sel = [i >> 2, i & 3]; }, key(e) { if (/^[1-4]$/.test(e.key)) put(+e.key); if (e.key === 'Backspace') put(0); } }); }
})();
