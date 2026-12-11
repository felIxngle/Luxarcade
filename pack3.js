(() => {
const M = Mini, K = M.K, ctx = M.ctx, { T, R, O, C, CO, btn, rnd, pick, shuffle, P, hud } = M, end = (s, l) => M.end(s, l), rf = (a, b) => a + Math.random() * (b - a);
const PL = K.PAL, IV = PL.ivory, GL = PL.gold, TX = PL.muted;
const CN = [['Rot', PL.rubin], ['Gelb', PL.bernstein], ['Grün', PL.smaragd], ['Blau', PL.saphir]];
const btnGrid = (labels, y0, fn, o = {}) => { const bw = Math.min(170, (K.W - 50) / 2), bh = o.h || 64; labels.forEach((l, i) => btn(l, K.W / 2 + (i % 2 ? 1 : -1) * (bw / 2 + 6), y0 + Math.floor(i / 2) * (bh + 12), bw, bh, () => fn(i), { size: o.size || 20, fill: o.fills && o.fills[i], color: o.color })); };

{ let w, ink, sc, tm;
const nw = () => { w = rnd(4); ink = Math.random() < .75 ? (w + 1 + rnd(3)) % 4 : w; };
M.add({ id: 'stroop', start() { sc = 0; tm = 30; nw(); },
  draw(now, dt) { tm -= dt; T(CN[w][0].toUpperCase(), K.W / 2, K.H * .3, 72, CN[ink][1], 'center', '700'); T('Welche FARBE hat das Wort?', K.W / 2, K.H * .3 + 44, 15, TX, 'center', '500');
    btnGrid(CN.map(c => c[0]), K.H * .55, i => { if (i === ink) { sc++; M.ok(); } else { tm -= 2; M.bad(); } nw(); }); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc); if (tm <= 0) end(sc * 10, [sc + ' richtig']); } }); }

{ let a, b, op, ans, opts, sc, lives;
const nq = () => { const r = 6 + Math.floor(sc / 3) * 3; op = pick(['+', '-', '×']); a = 2 + rnd(r + 4); b = 2 + rnd(op === '×' ? Math.min(9, r) : r + 4); if (op === '-' && b > a) [a, b] = [b, a]; ans = op === '+' ? a + b : op === '-' ? a - b : a * b; const s = new Set([ans]); while (s.size < 4) { const d = pick([-3, -2, -1, 1, 2, 3, 10, -10]); if (ans + d >= 0) s.add(ans + d); } opts = [...s].sort(() => Math.random() - .5); };
M.add({ id: 'mathrush', start() { sc = 0; lives = 3; nq(); },
  draw() { T(a + ' ' + op + ' ' + b, K.W / 2, K.H * .3, 64, IV, 'center', '700'); btnGrid(opts.map(String), K.H * .52, i => { if (opts[i] === ans) { sc++; M.ok(); } else { lives--; M.bad(); if (lives <= 0) { end(sc * 10, [sc + ' richtig']); return; } } nq(); }, { size: 26, h: 72 }); hud(sc + '  ·  Leben ' + lives); } }); }

{ let n, sc, tm, odd, hue, dl;
const nr = () => { n = Math.min(7, 2 + Math.floor(sc / 3)); odd = rnd(n * n); hue = rnd(360); dl = Math.max(4, 22 - sc * .9); };
M.add({ id: 'odd', start() { sc = 0; tm = 30; nr(); },
  draw(now, dt) { tm -= dt; const g = M.grid(n), pad = 6; for (let i = 0; i < n * n; i++) { const x = g.x0 + (i % n) * g.c, y = g.y0 + Math.floor(i / n) * g.c; M.R(x + pad / 2, y + pad / 2, g.c - pad, g.c - pad, 10, `hsl(${hue} 55% ${i === odd ? 56 + dl : 56}%)`); } this.g = g; hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc); if (tm <= 0) end(sc * 10, [sc + ' gefunden']); },
  down(m) { const i = M.cell(m, this.g); if (i < 0) return; if (i === odd) { sc++; M.ok(); nr(); } else { tm -= 2; M.bad(); } } }); }

{ let nums, nx, t0, bad;
M.add({ id: 'schulte', start() { nums = M.shuffle(Array.from({ length: 16 }, (_, i) => i + 1)); nx = 1; t0 = 0; bad = -1; },
  draw(now) { const g = M.grid(4); this.g = g; for (let i = 0; i < 16; i++) { const x = g.x0 + (i % 4) * g.c, y = g.y0 + Math.floor(i / 4) * g.c, v = nums[i]; if (v < nx) continue; M.R(x + 4, y + 4, g.c - 8, g.c - 8, 12, i === bad ? PL.rubin : PL.onyx3); M.O(x + 4, y + 4, g.c - 8, g.c - 8, 12, 'rgba(212,175,55,.35)', 1.5); T(v, x + g.c / 2, y + g.c / 2 + 11, 34, IV, 'center', '600'); }
    if (bad >= 0 && now > this.bt) bad = -1; const el = t0 ? (performance.now() - t0) / 1000 : 0; hud('Suche ' + Math.min(nx, 16) + '  ·  ' + el.toFixed(1) + ' s'); },
  down(m) { const i = M.cell(m, this.g); if (i < 0) return; if (!t0) t0 = performance.now(); if (nums[i] < nx) return; if (nums[i] === nx) { nx++; M.ok(); if (nx > 16) { const s = (performance.now() - t0) / 1000; end(Math.max(10, 1000 - s * 25), [s.toFixed(1) + ' Sekunden']); } } else { bad = i; this.bt = performance.now() + 300; M.bad(); } } }); }

{ let n, lit, ph, tt, sel, lv, g, rid = 0;
const nr = () => { n = lv < 3 ? 3 : lv < 7 ? 4 : 5; const k = Math.min(n * n - 2, 2 + Math.floor(lv * .7) + 1); lit = new Set(); while (lit.size < k) lit.add(rnd(n * n)); sel = new Set(); ph = 'show'; tt = 1.2 + k * .15; };
M.add({ id: 'memgrid', start() { lv = 0; rid++; nr(); },
  draw(now, dt) { g = M.grid(n); if (ph === 'show') { tt -= dt; if (tt <= 0) ph = 'in'; } if (ph === 'ok') { tt -= dt; if (tt <= 0) { lv++; nr(); } }
    for (let i = 0; i < n * n; i++) { const x = g.x0 + (i % n) * g.c, y = g.y0 + Math.floor(i / n) * g.c, on = ph === 'show' ? lit.has(i) : sel.has(i), bad2 = ph === 'bad' && lit.has(i) && !sel.has(i); M.R(x + 4, y + 4, g.c - 8, g.c - 8, 10, bad2 ? PL.rubin : on ? (ph === 'ok' ? PL.smaragd : IV) : PL.onyx3); }
    T(ph === 'show' ? 'Merken' : ph === 'in' ? 'Nachbauen' : '', K.W / 2, g.y0 + g.s + 36, 18, TX, 'center', '600'); hud('Stufe ' + (lv + 1)); },
  down(m) { if (ph !== 'in') return; const i = M.cell(m, g); if (i < 0 || sel.has(i)) return; sel.add(i); if (!lit.has(i)) { ph = 'bad'; M.bad(); const l0 = lv, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(l0 * 10, ['Stufe ' + (l0 + 1)]); }, 900); } else { M.beep(500, 600, .05); if (sel.size === lit.size) { ph = 'ok'; tt = .6; M.ok(); } } } }); }

{ let word, sc, tm, typed, scr, shake;
const nw = () => { word = pick(M.words); do { scr = shuffle([...word]).join(''); } while (scr === word); typed = ''; };
const key = k => { if (k === 'BACK') typed = typed.slice(0, -1); else if (k === 'ENTER') { if (typed === word) { sc++; M.ok(); nw(); } else { shake = .3; M.bad(); typed = ''; } } else if (k.length === 1 && typed.length < word.length) { typed += k; if (typed.length === word.length) { if (typed === word) { sc++; M.ok(); nw(); } else { shake = .3; M.bad(); typed = ''; } } } };
M.add({ id: 'scramble', typing: true, start() { sc = 0; tm = 60; shake = 0; nw(); },
  draw(now, dt) { tm -= dt; shake = Math.max(0, shake - dt); T(scr, K.W / 2, K.H * .22, 46, IV, 'center', '700'); const ox = Math.sin(now / 25) * shake * 20;
    for (let i = 0; i < word.length; i++) { const w = Math.min(44, (K.W - 40) / word.length), x = K.W / 2 + (i - (word.length - 1) / 2) * (w + 4) + ox; M.R(x - w / 2, K.H * .32, w, w * 1.2, 8, 'rgba(212,175,55,.08)'); T(typed[i] || '', x, K.H * .32 + w * .85, w * .6, IV); }
    btn('Überspringen', K.W / 2, K.H * .32 + 86, 180, 38, () => { tm -= 5; nw(); }, { size: 14 }); M.kb(K.H - 190, null, key, true); hud(Math.ceil(Math.max(0, tm)) + ' s  ·  ' + sc); if (tm <= 0) end(sc * 10, [sc + ' Wörter']); },
  key(e) { if (e.key === 'Backspace') key('BACK'); else if (e.key === 'Enter') { if (typed === word) { sc++; M.ok(); nw(); } else { shake = .3; M.bad(); typed = ''; } } else if (/^[a-zA-ZäöüÄÖÜ]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

{ let word, got, miss, sc, st, rid = 0;
const nw = () => { word = pick(M.words); got = new Set(); miss = 0; };
const key = k => { if (st === 'lost' || st === 'won' || k.length !== 1 || got.has(k)) return; got.add(k); if (!word.includes(k)) { miss++; M.bad(); if (miss >= 7) { st = 'lost'; const s = sc, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(s * 10, ['Gesucht: ' + word]); }, 900); } } else { M.beep(600, 700, .05); if ([...word].every(c => got.has(c))) { sc++; M.ok(); if (sc >= 5) { st = 'won'; const s = sc, r0 = rid; setTimeout(() => { if (r0 !== rid) return; end(s * 10, ['5 Wörter gelöst!']); }, 600); } else nw(); } } };
M.add({ id: 'hangman', typing: true, start() { sc = 0; st = ''; rid++; nw(); },
  draw() { const cx = K.W / 2, y0 = 96; ctx.strokeStyle = PL.gold; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); const px = cx - 90;
    ctx.moveTo(px - 30, y0 + 150); ctx.lineTo(px + 30, y0 + 150); if (miss > 0) { ctx.moveTo(px, y0 + 150); ctx.lineTo(px, y0); } if (miss > 1) { ctx.lineTo(px + 60, y0); } if (miss > 2) { ctx.lineTo(px + 60, y0 + 20); } ctx.stroke();
    ctx.strokeStyle = IV; ctx.lineWidth = 3; ctx.beginPath(); if (miss > 3) ctx.arc(px + 60, y0 + 34, 14, 0, 7); if (miss > 4) { ctx.moveTo(px + 60, y0 + 48); ctx.lineTo(px + 60, y0 + 98); } if (miss > 5) { ctx.moveTo(px + 60, y0 + 60); ctx.lineTo(px + 42, y0 + 84); ctx.moveTo(px + 60, y0 + 60); ctx.lineTo(px + 78, y0 + 84); } if (miss > 6) { ctx.moveTo(px + 60, y0 + 98); ctx.lineTo(px + 44, y0 + 128); ctx.moveTo(px + 60, y0 + 98); ctx.lineTo(px + 76, y0 + 128); } ctx.stroke();
    const w = Math.min(40, (K.W - 30) / word.length); [...word].forEach((c, i) => { const x = cx + (i - (word.length - 1) / 2) * (w + 4); ctx.fillStyle = 'rgba(212,175,55,.4)'; ctx.fillRect(x - w / 2 + 3, y0 + 205, w - 6, 3); T(got.has(c) || st === 'lost' ? c : '', x, y0 + 198, w * .7, st === 'lost' && !got.has(c) ? PL.rubin : IV, 'center', '700'); });
    const stt = {}; got.forEach(c => stt[c] = word.includes(c) ? PL.smaragdDark : PL.rubinDark); M.kb(K.H - 190, stt, key, false); hud(sc + ' Wörter  ·  Fehler ' + miss + '/7'); },
  key(e) { if (/^[a-zA-Z]$/.test(e.key)) key(e.key.toUpperCase()); } }); }

{ let L, Rr, sc, lives, ans;
const ex = () => { const t = rnd(3); if (t === 0) { const a = 2 + rnd(9), b = 2 + rnd(9); return { s: a + '×' + b, v: a * b }; } if (t === 1) { const a = 10 + rnd(60), b = 10 + rnd(60); return { s: a + '+' + b, v: a + b }; } let a = 30 + rnd(70), b = 5 + rnd(40); if (b > a) [a, b] = [b, a]; return { s: a + '−' + b, v: a - b }; };
const nq = () => { do { L = ex(); Rr = ex(); } while (L.v === Rr.v); };
const pickf = s => { if ((s === 0) === (L.v > Rr.v)) { sc++; M.ok(); } else { lives--; M.bad(); if (lives <= 0) { end(sc * 10, [sc + ' richtig']); return; } } nq(); };
M.add({ id: 'compare', start() { sc = 0; lives = 3; nq(); },
  draw() { const h = (K.H - 200) / 2, w = Math.min(K.W / 2 - 20, 190); [[L, -1], [Rr, 1]].forEach(([e, s]) => { const x = K.W / 2 + s * (w / 2 + 8); btn(e.s, x, K.H / 2 + 10, w, Math.min(240, h * 1.4), () => pickf(s < 0 ? 0 : 1), { size: 36 }); }); T('Welcher Wert ist größer?', K.W / 2, 100, 17, TX, 'center', '500'); hud(sc + '  ·  Leben ' + lives); } }); }

{ const Q = [
['Hauptstadt von Australien?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'], ['Wie viele Kontinente gibt es?', '7', '5', '6', '8'], ['Größter Planet im Sonnensystem?', 'Jupiter', 'Saturn', 'Neptun', 'Mars'], ['Chemisches Symbol für Gold?', 'Au', 'Ag', 'Go', 'Gd'],
['Wie viele Minuten hat eine Stunde?', '60', '50', '100', '90'], ['Längster Fluss Deutschlands?', 'Rhein', 'Elbe', 'Donau', 'Main'], ['Wer malte die Mona Lisa?', 'Da Vinci', 'Picasso', 'Monet', 'Dalí'], ['Wie viele Spieler hat ein Fußballteam auf dem Feld?', '11', '9', '10', '12'],
['Welches Tier ist das größte der Welt?', 'Blauwal', 'Elefant', 'Giraffe', 'Hai'], ['Hauptstadt von Italien?', 'Rom', 'Mailand', 'Neapel', 'Venedig'], ['Wie viele Seiten hat ein Sechseck?', '6', '5', '7', '8'], ['Höchster Berg der Erde?', 'Mount Everest', 'K2', 'Mont Blanc', 'Zugspitze'],
['Wie heißt der Erdtrabant?', 'Mond', 'Mars', 'Venus', 'Sonne'], ['Welches Gas atmen wir hauptsächlich ein?', 'Stickstoff', 'Sauerstoff', 'Helium', 'Wasserstoff'], ['Wie viel ist 12 × 12?', '144', '124', '132', '156'], ['Hauptstadt von Spanien?', 'Madrid', 'Barcelona', 'Lissabon', 'Sevilla'],
['Welche Farbe entsteht aus Blau und Gelb?', 'Grün', 'Orange', 'Lila', 'Braun'], ['Wie viele Tage hat ein Schaltjahr?', '366', '365', '364', '367'], ['Größter Ozean?', 'Pazifik', 'Atlantik', 'Indischer', 'Arktischer'], ['Wer schrieb den Faust?', 'Goethe', 'Schiller', 'Kafka', 'Mann'],
['Wie viele Saiten hat eine Gitarre normalerweise?', '6', '4', '5', '8'], ['Kleinste Primzahl?', '2', '1', '3', '0'], ['Welches Land hat die Form eines Stiefels?', 'Italien', 'Spanien', 'Griechenland', 'Portugal'], ['Hauptstadt von Österreich?', 'Wien', 'Graz', 'Salzburg', 'Linz'],
['Wie heißt das härteste natürliche Material?', 'Diamant', 'Stahl', 'Quarz', 'Granit'], ['Welcher Planet ist der Sonne am nächsten?', 'Merkur', 'Venus', 'Erde', 'Mars'], ['Wie viele Farben hat ein Regenbogen?', '7', '5', '6', '8'], ['Hauptstadt von Frankreich?', 'Paris', 'Lyon', 'Nizza', 'Marseille'],
['Wie viele Zähne hat ein Erwachsener (mit Weisheitszähnen)?', '32', '28', '30', '36'], ['Welches Tier gibt Wolle?', 'Schaf', 'Kuh', 'Ziege', 'Huhn']];
let qs, i, sc, op, ans, res, rid = 0;
const set = () => { const q = qs[i]; op = shuffle([q[1], q[2], q[3], q[4]]); ans = op.indexOf(q[1]); res = -1; };
M.add({ id: 'quiz', start() { qs = shuffle(Q.slice()).slice(0, 10); i = 0; sc = 0; rid++; set(); },
  draw(now) { const q = qs[i]; T(q[0], K.W / 2, K.H * .22, Math.min(24, (K.W - 40) / (q[0].length * .5)), IV, 'center', '600');
    btnGrid(op, K.H * .42, k => { if (res >= 0) return; res = k; if (k === ans) { sc++; M.ok(); } else M.bad(); const i0 = i, r0 = rid; setTimeout(() => { if (r0 !== rid || i0 !== i) return; if (i >= 9) end(sc * 100, [sc + ' von 10 richtig']); else { i++; set(); } }, 700); }, { size: 17, h: 70, fills: op.map((_, k) => res < 0 ? undefined : k === ans ? PL.smaragdDark : k === res ? PL.rubinDark : undefined) }); hud('Frage ' + (i + 1) + ' von 10  ·  ' + sc); } }); }

{ let n, dots, ph, tt, opts, sc, lives, ans;
const nr = () => { n = Math.min(40, 3 + Math.floor(sc / 2)); dots = []; const w = K.W - 80, h = 260, cols = Math.ceil(Math.sqrt(n * w / h)), rows = Math.ceil(n / cols), cw = w / cols, ch = h / rows, r = Math.min(13, (Math.min(cw, ch) - 12) / 2); shuffle(Array.from({ length: cols * rows }, (_, k) => k)).slice(0, n).forEach(k => dots.push({ x: 40 + (k % cols) * cw + cw / 2 + rf(-6, 6), y: 130 + Math.floor(k / cols) * ch + ch / 2 + rf(-6, 6), r })); ph = 'show'; tt = 1.1; const s = new Set([n]); while (s.size < 4) { const v = n + rnd(5) - 2; if (v > 0) s.add(v); } opts = [...s].sort((a, b) => a - b); ans = n; };
M.add({ id: 'countdots', start() { sc = 0; lives = 3; nr(); },
  draw(now, dt) { if (ph === 'show') { tt -= dt; if (tt <= 0) ph = 'ask'; dots.forEach(d => M.C(d.x, d.y, d.r, IV)); T('Zähle die Punkte', K.W / 2, K.H - 60, 16, TX, 'center', '500'); }
    else { T('Wie viele Punkte waren es?', K.W / 2, K.H * .3, 22, IV, 'center', '600'); btnGrid(opts.map(String), K.H * .46, i => { if (opts[i] === ans) { sc++; M.ok(); } else { lives--; M.bad(); if (lives <= 0) { end(sc * 10, [sc + ' Runden']); return; } } nr(); }, { size: 28, h: 72 }); } hud(sc + '  ·  Leben ' + lives); } }); }
})();
