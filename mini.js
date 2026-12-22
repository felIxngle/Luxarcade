/* Mini-Engine: gemeinsame Helfer + Spielschleife für kleine Spiele (nutzt kit.js) */
(() => {
'use strict';
const K = Kit, M = window.Mini = { games: {}, add(o) { M.games[o.id] = o; }, K, ctx: K.ctx };
/* Juwelen-Palette (PALETTE.md): Rubin, Bernstein, Smaragd, Saphir, Amethyst, Türkis */
M.P = ['#e0566a', '#f5c45a', '#3cc489', '#5b8ee0', '#a982e0', '#52c9d6'];
M.T = (t, x, y, s = 16, c = '#f4f4f5', a = 'center', w = '600') => K.txt(String(t), x, y, s, c, a, w);
/* Exakte Farben (z. B. Farbmischen: rgb(r,g,b) ohne Alpha) werden nicht auf die Juwelen-Palette gezogen */
const RAWC = /^rgb\(\d+,\d+,\d+\)$/;
M.R = (x, y, w, h, r, c) => { const ctx = K.ctx; if (RAWC.test(c) && window.__luxRaw) window.__luxRaw(() => { ctx.fillStyle = c; }); else ctx.fillStyle = c; K.rr(x, y, w, h, r); if (RAWC.test(c) && window.__luxRaw) window.__luxRaw(() => ctx.fill()); else ctx.fill(); };
M.O = (x, y, w, h, r, c, lw = 1.5) => { const ctx = K.ctx; ctx.strokeStyle = c; ctx.lineWidth = lw; K.rr(x, y, w, h, r); ctx.stroke(); };
M.C = (x, y, r, c) => { const ctx = K.ctx; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7); ctx.fill(); };
M.CO = (x, y, r, c, lw = 2) => { const ctx = K.ctx; ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, 7); ctx.stroke(); };
M.hit = (m, x, y, w, h) => m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
M.rnd = K.rnd; M.pick = a => a[K.rnd(a.length)];
M.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = K.rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
M.nr = x => ((x % 6.2832) + 6.2832) % 6.2832;
M.df = (p, q) => { const d = Math.abs(M.nr(p) - M.nr(q)); return Math.min(d, 6.2832 - d); };
M.beep = (f, f2 = f, d = .08, t = 'sine', v = .06) => K.beep(f, f2, d, t, v);
const nearTap = () => performance.now() - K.ptr.t < 700;
M.ok = () => { M.beep(600, 900, .1); if (nearTap()) K.fx.burst(K.ptr.x, K.ptr.y, { n: 7, speed: 90, life: 520, size: .7, gravity: 60, kinds: [1, 2] }); };
M.bad = () => { M.beep(220, 110, .25, 'sawtooth', .07); };
let hudText = ''; M.hud = s => { hudText = s; };
M.grid = n => { const { W, H } = K, s = Math.max(80, Math.min(W - 40, H - 220, 480)), c = s / n; return { n, s, c, x0: (W - s) / 2, y0: Math.max(100, (H - s) / 2 + 10) }; };
M.cell = (m, g) => { const x = Math.floor((m.x - g.x0) / g.c), y = Math.floor((m.y - g.y0) / g.c); return x >= 0 && y >= 0 && x < g.n && y < g.n ? y * g.n + x : -1; };
M.btn = (label, x, y, w, h, fn, o = {}) => {
  const ctx = K.ctx, st = K.btnFx(x, y, w, h), rad = o.r === undefined ? 14 : o.r; ctx.save(); ctx.translate(x, y); if (st.sc !== 1) ctx.scale(st.sc, st.sc);
  if (!o.fill && o.r === undefined) { /* Rahmen-Knopf im Stil der Website; Knöpfe mit eigener Farbe gehören zum Spielfeld und bleiben */
    const fs = (o.size || 18) + 1; K.knopf(w, h, st, 1, o.primary); K.ut(label, 0, fs * .33, fs, o.color || (o.primary ? '#14110b' : '#ece5d8'), 'center', o.primary ? '600' : '400', w - 12); ctx.restore();
    K.addBtn(x - w / 2, y - h / 2, w, h, () => { if (!M.over()) fn(); }, st); return; }
  ctx.fillStyle = o.fill || (o.primary ? '#d4af37' : '#2b2721'); K.rr(-w / 2, -h / 2, w, h, rad); ctx.fill();
  if (st.h > .02) { ctx.globalAlpha = st.h * .7; ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 1.2; K.rr(-w / 2 + .5, -h / 2 + .5, w - 1, h - 1, rad); ctx.stroke(); ctx.globalAlpha = 1; }
  if (o.primary && !K.fx.reduced) { const ph = (((K.frameNow + (x * 3 + y) * 7) % 4600) / 4600) / .2; if (ph < 1) K.fx.shine(ctx, -w / 2, -h / 2, w, h, rad, ph); }
  if (st.pulse > .01) { ctx.globalAlpha = st.pulse * .22; ctx.fillStyle = '#f6e3a1'; K.rr(-w / 2, -h / 2, w, h, rad); ctx.fill(); ctx.globalAlpha = 1; }
  K.txt(label, 0, (o.size || 18) * .35, o.size || 18, o.color || (o.primary ? '#1a1408' : '#efe6d2'), 'center', '600'); ctx.restore();
  K.addBtn(x - w / 2, y - h / 2, w, h, () => { if (!M.over()) fn(); }, st);
};
const ROWS = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'];
M.kb = (y, st, fn, special) => {
  const { W } = K, kw = Math.min(44, (W - 20) / 10 - 4), kh = kw * 1.25;
  ROWS.forEach((r, i) => { const x0 = W / 2 - r.length * (kw + 4) / 2 + 2, yy = y + i * (kh + 5) + kh / 2;
    [...r].forEach((ch, j) => M.btn(ch, x0 + j * (kw + 4) + kw / 2, yy, kw, kh, () => fn(ch), { fill: (st && st[ch]) || '#302b24', size: 17, r: 8 }));
    if (special && i === 2) { M.btn('OK', x0 - kw * .95, yy, kw * 1.5, kh, () => fn('ENTER'), { fill: '#d4af37', color: '#1a1408', size: 14, r: 8 }); M.btn('⌫', x0 + r.length * (kw + 4) + kw * .35, yy, kw * 1.5, kh, () => fn('BACK'), { size: 16, r: 8 }); } });
  return y + 3 * (kh + 5);
};
M.words = 'HAUS BAUM TISCH STUHL FENSTER GARTEN SCHULE BUCH LAMPE KATZE HUND VOGEL FISCH APFEL BIRNE BANANE BROT MILCH WASSER FEUER ERDE LUFT SONNE MOND STERN WOLKE REGEN SCHNEE WIND BERG FLUSS MEER STRAND WALD BLUME KUCHEN AUTO ZUG SCHIFF STRASSE TURM SCHLOSS FREUND FAMILIE MUSIK SPIEL FARBE NACHT WOCHE'.split(' ');
M.w5 = 'APFEL BIRNE BLUME BRIEF DACHS ENGEL FEUER FISCH FRAGE GABEL GEIST HAFEN HONIG HUMOR INSEL KATZE KLEID KRAFT LEBEN LICHT MAUER MEISE NACHT NADEL OZEAN PFERD PLATZ RADIO REGEN ROBOT SALAT SCHAF SONNE STERN STUHL TASSE TIGER TISCH TRAUM VOGEL WOLKE ZEBRA'.split(' ');

M.boot = id => {
  const G = M.games[id]; document.title = (G.title || id) + ' – lux.arcade';
  let over = false, overAt = 0, best = 0, lastT = 0, lines = [], score = 0, startT = 0;
  M.elapsed = () => startT ? (performance.now() - startT) / 1000 : 0;
  const bk = 'mini-best-' + id; try { best = +localStorage.getItem(bk) || 0; if (!Number.isFinite(best) || best < 0) best = 0; best = Math.min(best, 1e9); } catch (e) { best = 0; }
  M.over = () => over;
  M.end = (s, l) => { if (over) return; over = true; overAt = performance.now() + 450; score = Number.isFinite(+s) ? Math.max(0, Math.min(1e9, Math.round(+s))) : 0; lines = Array.isArray(l) ? l : []; const wasRecord = score > best; M.lastRecord = wasRecord; if (wasRecord) { best = score; try { localStorage.setItem(bk, best); } catch (e) {} } try { if (typeof Arcade !== 'undefined' && Arcade && typeof Arcade.finish === 'function') { const r = Arcade.finish(id, score); if (r && typeof r.catch === 'function') r.catch(() => {}); } } catch (e) {} };
  const start = () => { over = false; lastT = 0; hudText = ''; startT = performance.now(); K.typing = !!G.typing; K.audio(); G.start(); K.go('play'); };
  const words = G.title.split(' '), rows = G.title.length > 14 && words.length > 1 ? words : [G.title];
  K.run(now => {
    K.bg('', '', '', '#d4af37');
    if (K.scene === 'menu') { K.typing = false; K.menu(now, { rows, pal: [], sub: G.desc || '', play: start, game: id, best: () => best }); return; }
    const dt = Math.min(.05, lastT ? (now - lastT) / 1000 : .016); lastT = now; hudText = '';
    G.draw(now, dt);
    K.circle('⌂', 34, 34, () => K.go('menu')); K.circle('↻', K.W - 34, 34, start);
    if (hudText) K.txt(hudText, K.W / 2, 40, 18, '#efe6d2', 'center', '600');
    if (over && now > overAt) K.over(now, { at: overAt, title: typeof G.overTitle === 'function' ? G.overTitle() : (G.overTitle || 'Fertig'), big: score, accent: '#d4af37', again: start, game: id, record: !!M.lastRecord, time: M.elapsed(), lines: [M.lastRecord ? 'Neuer Rekord' : 'Rekord: ' + best, ...lines] });
  }, {
    down(m, e) { if (!over && G.down) G.down(m, e); }, move(m, e) { if (!over && G.move) G.move(m, e); }, up(m, e) { if (!over && G.up) G.up(m, e); },
    key(e) { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (over && e.code === 'Escape') { location.href = 'games.html'; return; }
      if (K.scene === 'menu' || over) { if (e.code === 'Enter' || (e.code === 'Space' && !G.typing)) start(); return; }
      if (G.key) G.key(e); }
  });
};
})();
