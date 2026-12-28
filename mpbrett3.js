/* Flottenduell (2), Domino (2–4) und Kalaha (2). Der Host rechnet; jede Aktion wird streng geprüft (Typ, Bereich, Spieler am Zug, Regel).
   Geheim: Flotten und Dominosteine stehen nur in s.hands[pid] (geht gezielt an den Besitzer); public(s) gibt ausschließlich eine Positivliste frei.
   Darstellung: Lux3D plus gecachte Sprites (Wasser, Schiffe, Elfenbeinsteine, Mulden, Edelsteine). Lädt nach mpboard.js. */
(() => {
const K = Kit, M = Mini, { T } = M, ctx = K.ctx;
const BOT = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join('');
const { isObj, int, L3, TAU, R, cl, EO, EB, RM, sh, rrp, spr, blit, plate, status, shadowAt } = MPBoard;
const okIds = (o, a, b) => Array.isArray(o) && o.length >= a && o.length <= b && o.every((v, i) => typeof v === 'string' && v.length > 0 && v.length < 20 && o.indexOf(v) === i);
const botOk = (pl, pid, a) => { const q = Array.isArray(pl) ? pl.find(p => p && p.id === pid) : null; return !!q && (!q.bot || a.bt === BOT); };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const rnd = n => Math.random() * n | 0;
const mix = (a, b, u) => a + (b - a) * u;
const landOf = x => x.W > x.H * 1.15;

/* ---------------- Flottenduell ---------------- */
{
const F = 10, LEN = [5, 4, 3, 3, 2], KEY = ['a', 'b', 'c', 'd', 'e'], FLY = 520;
/* Schiff = 4 Zeichen: Zeile, Spalte, h|v, Länge – z. B. "34h5" */
const parse = v => { if (typeof v !== 'string' || !/^\d\d[hv][2-5]$/.test(v)) return null; const r = +v[0], c = +v[1], h = v[2] === 'h', n = +v[3]; return (h ? c : r) + n > F ? null : { r, c, h, n }; };
const cells = p => Array.from({ length: p.n }, (_, k) => p.h ? p.r * F + p.c + k : (p.r + k) * F + p.c);
const zone = cs => { const o = new Set(); for (const i of cs) { const r = i / F | 0, c = i % F; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (r + a >= 0 && r + a < F && c + b >= 0 && c + b < F) o.add((r + a) * F + c + b); } return o; };
const clash = f => { const P = f.map(parse), bad = []; for (let i = 0; i < 5; i++) { if (!P[i] || P[i].n !== LEN[i]) { bad.push(i); continue; } const z = zone(cells(P[i])); if (P.some((q, j) => j !== i && q && cells(q).some(k => z.has(k)))) bad.push(i); } return bad; };
const okFleet = f => Array.isArray(f) && f.length === 5 && f.every(v => typeof v === 'string') && !clash(f).length;
const rndFleet = () => { for (let t = 0; t < 300; t++) { const f = [], used = new Set(); for (const n of LEN) for (let q = 0; q < 70; q++) { const h = Math.random() < .5, v = '' + rnd(h ? F : F + 1 - n) + rnd(h ? F + 1 - n : F) + (h ? 'h' : 'v') + n, cs = cells(parse(v)); if (cs.some(i => used.has(i))) continue; zone(cs).forEach(i => used.add(i)); f.push(v); break; }
  if (okFleet(f)) return f; } return ['00h5', '20h4', '40h3', '60h3', '80h2']; };
const cnt = (g, q) => { let n = 0; for (const c of g) if (q.includes(c)) n++; return n; };
/* Seekarte je Spieler (Schüsse AUF ihn): 0 unbekannt, 1 Wasser, 2 Treffer, 3 versenkt, 4 automatisch Wasser */
const okFl = s => isObj(s) && okIds(s.order, 2, 2) && int(s.cur, 0, 1) && int(s.ph, 0, 2) && Array.isArray(s.rdy) && s.rdy.length === 2 && s.rdy.every(v => v === 0 || v === 1) && isObj(s.hands) &&
  Array.isArray(s.g) && s.g.length === 2 && s.g.every(g => typeof g === 'string' && /^[0-4]{100}$/.test(g)) && Array.isArray(s.sk) && s.sk.length === 2 && s.sk.every(l => Array.isArray(l) && l.length <= 5 && l.every(v => !!parse(v))) &&
  int(s.n, 0, 400) && (s.last === null || (Array.isArray(s.last) && s.last.length === 3 && int(s.last[0], 0, 1) && int(s.last[1], 0, 99) && int(s.last[2], 1, 3))) && int(s.win, -1, 1) && (s.rev === null || (Array.isArray(s.rev) && s.rev.length === 2 && s.rev.every(okFleet)));
/* Bot: Wahrscheinlichkeitskarte über alle möglichen Lagen; offene Treffer werden zuerst verfolgt, sonst Schachbrett-Suche. Kennt nur die öffentliche Karte. */
const aim = (g, sk) => {
  const left = LEN.slice(), W = new Float64Array(100), open = g.includes('2'); sk.forEach(v => { const i = left.indexOf(+v[3]); if (i >= 0) left.splice(i, 1); });
  for (const n of left) for (let h = 0; h < 2; h++) for (let r = 0; r < (h ? F : F + 1 - n); r++) for (let c = 0; c < (h ? F + 1 - n : F); c++) { let hit = 0, ok = true;
    for (let k = 0; k < n && ok; k++) { const q = g[h ? r * F + c + k : (r + k) * F + c]; if (q === '2') hit++; else if (q !== '0') ok = false; }
    if (!ok || (open && !hit)) continue; const w = open ? Math.pow(30, hit) : 1; for (let k = 0; k < n; k++) W[h ? r * F + c + k : (r + k) * F + c] += w; }
  const min = left.length ? Math.min(...left) : 2; let best = -1, bv = -1;
  for (let i = 0; i < 100; i++) if (g[i] === '0') { let v = W[i] + .01; if (!open && ((i / F | 0) + i % F) % min) v *= .3; v *= .7 + Math.random() * .6; if (v > bv) { bv = v; best = i; } }
  return best;
};
MP.add({ id: 'flotte', title: 'Flottenduell', desc: 'Zwei Flotten, ein Raster: Wer zuerst alles versenkt, darf angeben.', min: 2, max: 2,
  init: pl => { const hands = {}; pl.forEach(p => { hands[p.id] = rndFleet(); }); const rdy = pl.map(p => p.bot ? 1 : 0);
    return { order: pl.map(p => p.id), cur: rnd(2), ph: rdy[0] && rdy[1] ? 1 : 0, rdy, hands, g: ['0'.repeat(100), '0'.repeat(100)], sk: [[], []], last: null, n: 0, win: -1, rev: null }; },
  public: s => { const hands = {}; s.order.forEach(id => { hands[id] = 5; }); return { order: s.order, cur: s.cur, ph: s.ph, rdy: s.rdy, hands, g: s.g, sk: s.sk, last: s.last, n: s.n, win: s.win, rev: s.ph === 2 ? s.rev : null, seq: s.seq }; },
  turn: s => !okFl(s) || s.ph === 2 ? null : s.ph === 0 ? s.order[s.rdy[0] ? 1 : 0] : s.order[s.cur],
  tick(s, t, pl) { if (!okFl(s) || s.ph !== 0 || !Array.isArray(pl)) return false; let ch = false; /* wer beim Aufstellen geht, wird vom Bot mit der vorgeschlagenen Flotte vertreten */
    pl.forEach(p => { const w = s.order.indexOf(p.id); if (p.bot && w >= 0 && !s.rdy[w]) { if (!okFleet(s.hands[p.id])) s.hands[p.id] = rndFleet(); s.rdy[w] = 1; ch = true; } });
    if (ch && s.rdy[0] && s.rdy[1]) s.ph = 1; return ch; },
  apply(s, pid, a, pl) {
    if (!okFl(s) || typeof pid !== 'string' || !isObj(a) || s.ph === 2 || !botOk(pl, pid, a)) return false;
    const w = s.order.indexOf(pid), o = 1 - w; if (w < 0) return false;
    if (s.ph === 0) { if (s.rdy[w]) return false;
      if (a.k === 'set') { const f = KEY.map(k => a[k]); if (!okFleet(f)) return false; s.hands[pid] = f; } else if (a.k !== 'rdy' || !okFleet(s.hands[pid])) return false;
      s.rdy[w] = 1; if (s.rdy[o]) s.ph = 1; return true; }
    if (a.k !== 'f' || !int(a.i, 0, 99) || s.cur !== w || s.g[o][a.i] !== '0') return false;
    const fl = s.hands[s.order[o]]; if (!okFleet(fl)) return false;
    const g = [...s.g[o]], v = fl.find(q => cells(parse(q)).includes(a.i)); let res = 1;
    if (!v) { g[a.i] = '1'; s.cur = o; }
    else { g[a.i] = '2'; res = 2; const cs = cells(parse(v));
      if (cs.every(i => g[i] === '2')) { res = 3; zone(cs).forEach(i => { if (g[i] === '0') g[i] = '4'; }); cs.forEach(i => { g[i] = '3'; }); s.sk[o].push(v); } }
    s.g[o] = g.join(''); s.last = [o, a.i, res]; s.n++;
    if (s.sk[o].length === 5) { s.ph = 2; s.win = w; s.rev = [s.hands[s.order[0]].slice(), s.hands[s.order[1]].slice()]; }
    return true; },
  bot(s, pid) { const w = s.order.indexOf(pid); return s.ph === 0 ? { k: 'rdy', bt: BOT } : { k: 'f', i: aim(s.g[1 - w], s.sk[1 - w]), bt: BOT }; },
  result(s) { if (!okFl(s) || s.ph !== 2 || s.win < 0) return null; const w = s.win, heil = 17 - cnt(s.g[w], '23'), n = cnt(s.g[1 - w], '123');
    return { winner: s.order[w], pts: 100 + heil * 10, lines: [n + ' Schüsse, ' + Math.round(1700 / n) + ' % Treffer', 5 - s.sk[w].length === 1 ? 'Ein Schiff schwimmt noch' : 5 - s.sk[w].length + ' Schiffe schwimmen noch'] }; },
  draw(x) { if (!okFl(x.s)) throw new Error('bad state'); if (x.s.ph === 0) drawPlace(x); else R(() => drawSea(x)); },
  down(x, m) { const u = uiF(x); u.dn = true; if (x.s.ph === 0) grab(x, u, m); else u.aim = cellF(x, m); },
  move(x, m) { const u = uiF(x); if (x.s.ph === 0) dragTo(x, u, m); else u.aim = cellF(x, m); },
  up(x, m) { const u = uiF(x), was = u.dn; u.dn = false; if (x.s.ph === 0) { drop(x, u); return; } const i = cellF(x, m); if (K.ptr.on === false) u.aim = -1; if (was && i >= 0 && myF(x) && x.s.g[1 - seat(x)][i] === '0') x.act({ k: 'f', i }); } });
const seat = x => Math.max(0, x.s.order.indexOf(x.me));
const uiF = x => x.ui.f || (x.ui.f = { aim: -1, dn: false, fleet: null, pos: [], drag: null, sent: 0, n: -1, t: -1e9, g: null, sk: null, boom: 0, sunkT: {}, pi: 0 });
const busyF = (x, u) => !RM() && x.now - u.t < FLY + 120;
const myF = x => okFl(x.s) && x.s.ph === 1 && x.s.order[x.s.cur] === x.me && !x.over && !busyF(x, uiF(x));
/* ---- Geometrie ---- */
const geoP = x => { const { W, H } = x, cs = Math.floor(Math.min(landOf(x) ? 42 : 38, (W - 34) / F, (H - 262) / F)), bw = cs * F; return { cs, x0: (W - bw) / 2, y0: Math.max(126, (H - bw - 90) / 2 + 8), bw }; };
const geoF = x => { const { W, H } = x;
  if (landOf(x)) { const cs = Math.floor(Math.min(46, (H - 210) / F, (W - 130) / 17.5)), c2 = Math.floor(cs * .68), gap = 74, wd = (cs + c2) * F + gap, y0 = 66 + 56 + 24 + Math.max(0, (H - 210 - cs * F) / 2), xa = (W - wd) / 2;
    return { land: true, big: { cs, x0: xa + c2 * F + gap, y0 }, own: { cs: c2, x0: xa, y0: y0 + (cs - c2) * F / 2 }, sy: y0 + cs * F + 40, pl: [{ x: xa + c2 * F / 2 - 102, y: y0 + (cs - c2) * F / 2 - 80, w: 204, h: 56 }, { x: xa + c2 * F + gap + cs * F / 2 - 102, y: 66, w: 204, h: 56 }] }; }
  const cs = Math.floor(Math.min(38, (W - 34) / F, (H - 216) / 15.4)), c2 = Math.floor(Math.min(cs * .64, (H - 216 - cs * F) / F)), rest = Math.max(0, H - 206 - (cs + c2) * F), y0 = 62 + 54 + 20 + rest * .25;
  return { land: false, big: { cs, x0: (W - cs * F) / 2, y0 }, own: { cs: c2, x0: (W - c2 * F) / 2, y0: y0 + cs * F + 50 + rest * .2 }, sy: y0 + cs * F + 34 + rest * .1, pl: [{ x: 12, y: 60 + rest * .12, w: (W - 34) / 2, h: 54 }, { x: W / 2 + 5, y: 60 + rest * .12, w: (W - 34) / 2, h: 54 }] }; };
const cellF = (x, m) => { const g = geoF(x).big, c = Math.floor((m.x - g.x0) / g.cs), r = Math.floor((m.y - g.y0) / g.cs); return c >= 0 && c < F && r >= 0 && r < F ? r * F + c : -1; };
/* ---- Sprites ---- */
const seaSpr = cs => { const p = 14, w = cs * F; return spr('sea', w + 2 * p, w + 2 * p + 8, g => {
  g.fillStyle = 'rgba(0,0,0,.5)'; rrp(g, 2, 8, w + 2 * p - 4, w + 2 * p - 2, 14); g.fill();
  const b = g.createLinearGradient(0, 0, w, w); b.addColorStop(0, '#f3dc94'); b.addColorStop(.3, '#a8832c'); b.addColorStop(.6, '#5f4714'); b.addColorStop(1, '#c39a38'); g.fillStyle = '#3d2c0b'; rrp(g, 0, 4, w + 2 * p, w + 2 * p, 14); g.fill(); g.fillStyle = b; rrp(g, 0, 0, w + 2 * p, w + 2 * p, 14); g.fill();
  g.fillStyle = '#0b0a09'; rrp(g, 5, 5, w + 2 * p - 10, w + 2 * p - 10, 10); g.fill(); g.strokeStyle = 'rgba(246,227,161,.45)'; g.lineWidth = 1; rrp(g, 1, 1, w + 2 * p - 2, w + 2 * p - 2, 13); g.stroke();
  const q = g.createRadialGradient(p + w * .3, p + w * .22, 0, p + w * .5, p + w * .5, w * .85); q.addColorStop(0, '#1d5f78'); q.addColorStop(.4, '#103e55'); q.addColorStop(1, '#061824'); g.fillStyle = q; g.fillRect(p - 2, p - 2, w + 4, w + 4);
  g.save(); g.beginPath(); g.rect(p - 2, p - 2, w + 4, w + 4); g.clip(); let sd = 7; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) { const X = p + rn() * w, Y = p + rn() * w, r = w * (.05 + rn() * .16), z = g.createRadialGradient(X, Y, 0, X, Y, r); z.addColorStop(0, rn() > .5 ? 'rgba(60,150,170,.10)' : 'rgba(0,8,16,.22)'); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.fillRect(X - r, Y - r, 2 * r, 2 * r); }
  const sd2 = g.createLinearGradient(0, p, 0, p + 16); sd2.addColorStop(0, 'rgba(0,0,0,.6)'); sd2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sd2; g.fillRect(p - 2, p - 2, w + 4, 18); const sd3 = g.createLinearGradient(p, 0, p + 14, 0); sd3.addColorStop(0, 'rgba(0,0,0,.5)'); sd3.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sd3; g.fillRect(p - 2, p - 2, 16, w + 4); g.restore(); }); };
/* Lichtnetz auf dem Wasser: eine Textur, zweimal versetzt gezeichnet – billig und lebendig */
const causSpr = () => spr('caus', 540, 540, (g, w) => { let sd = 91; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647; g.lineCap = 'round';
  for (let i = 0; i < 210; i++) { const X = rn() * w, Y = rn() * w, l = 14 + rn() * 38, d = 3 + rn() * 7; g.strokeStyle = `rgba(150,225,235,${.05 + rn() * .16})`; g.lineWidth = .8 + rn() * 1.6; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + l * .25, Y - d, X + l * .5, Y); g.quadraticCurveTo(X + l * .75, Y + d, X + l, Y); g.stroke(); } });
const gridSpr = (cs, lab) => spr('sgrid' + (lab ? 1 : 0), cs * F, cs * F, (g, w) => { for (let k = 0; k <= F; k++) { const a = Math.min(w - .5, Math.max(.5, k * cs)); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(a + 1, 0); g.lineTo(a + 1, w); g.moveTo(0, a + 1); g.lineTo(w, a + 1); g.stroke(); g.strokeStyle = 'rgba(222,188,96,.42)'; g.beginPath(); g.moveTo(a, 0); g.lineTo(a, w); g.moveTo(0, a); g.lineTo(w, a); g.stroke(); }
  if (lab) { g.fillStyle = 'rgba(246,227,161,.42)'; g.font = `600 ${Math.round(cs * .24)}px ${K.FONT}`; g.textBaseline = 'middle'; for (let k = 0; k < F; k++) { g.textAlign = 'left'; g.fillText('ABCDEFGHIJ'[k], k * cs + 3, cs * .17); if (k) g.fillText(String(k + 1), 3, k * cs + cs * .17); } } });
const TUR = { 5: [.17, .33, .74], 4: [.19, .72], 3: [.24, .7], 2: [.36] };
const shipSpr = (n, cs, h, dead) => spr('ship' + n + (h ? 'h' : 'v') + (dead ? 'x' : ''), (h ? n : 1) * cs, (h ? 1 : n) * cs, g => {
  if (!h) { g.translate(cs, 0); g.rotate(Math.PI / 2); } const L = n * cs, w = cs * .66, cy = cs / 2, off = (a, b) => h ? [a, b] : [b, -a];
  const hull = (o, s) => { const a = w / 2 * s, l = cs * .09 + (1 - s) * cs * .34, r = L - cs * .06 - (1 - s) * cs * .55, X = o[0], Y = cy + o[1]; g.beginPath(); g.moveTo(l + a * .6 + X, Y - a); g.lineTo(r - cs * .8 + X, Y - a); g.quadraticCurveTo(r - cs * .2 + X, Y - a * .78, r + X, Y); g.quadraticCurveTo(r - cs * .2 + X, Y + a * .78, r - cs * .8 + X, Y + a); g.lineTo(l + a * .6 + X, Y + a); g.quadraticCurveTo(l + X, Y + a, l + X, Y + a * .3); g.lineTo(l + X, Y - a * .3); g.quadraticCurveTo(l + X, Y - a, l + a * .6 + X, Y - a); g.closePath(); };
  if (!dead) { g.fillStyle = 'rgba(0,0,0,.38)'; hull(off(3, 5), 1); g.fill(); g.fillStyle = 'rgba(190,235,240,.13)'; hull(off(-1, -1), 1.1); g.fill(); }
  g.fillStyle = dead ? '#0c0d0e' : '#15191e'; hull(off(.6, 2.4), 1); g.fill();
  const q = g.createLinearGradient(0, cy - w / 2, 0, cy + w / 2), C = dead ? ['#4a4640', '#26231f', '#100e0c'] : ['#aeb8c2', '#66717d', '#2f3840']; q.addColorStop(0, h ? C[0] : C[2]); q.addColorStop(.5, C[1]); q.addColorStop(1, h ? C[2] : C[0]); g.fillStyle = q; hull([0, 0], 1); g.fill();
  g.strokeStyle = dead ? 'rgba(90,70,40,.6)' : '#c9a344'; g.lineWidth = Math.max(1, cs * .035); hull([0, 0], .97); g.stroke();
  const d = g.createLinearGradient(0, 0, L, 0); d.addColorStop(0, dead ? '#1c1713' : '#7b6239'); d.addColorStop(1, dead ? '#0f0c0a' : '#4b3a1f'); g.fillStyle = d; hull([0, 0], .7); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = .7; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(cs * .3, cy + k * w * .1); g.lineTo(L - cs * .62, cy + k * w * .1); g.stroke(); }
  const box = (a, b, ww, hh, c1, c2) => { const o = off(1.4, 2.4); g.fillStyle = 'rgba(0,0,0,.45)'; rrp(g, a - ww / 2 + o[0], b - hh / 2 + o[1], ww, hh, hh * .28); g.fill(); const z = g.createLinearGradient(a - ww / 2, b - hh / 2, a + ww / 2, b + hh / 2); z.addColorStop(0, c1); z.addColorStop(1, c2); g.fillStyle = z; rrp(g, a - ww / 2, b - hh / 2, ww, hh, hh * .28); g.fill(); };
  if (n > 2) { box(L * .5, cy, cs * (n > 4 ? 1.05 : .8), cs * .36, dead ? '#3a352f' : '#d5dbe0', dead ? '#1a1714' : '#717c87'); box(L * .5 + cs * .1, cy, cs * .34, cs * .24, dead ? '#2a2622' : '#f6e3a1', dead ? '#14110e' : '#9c7a24'); }
  else box(L * .66, cy, cs * .34, cs * .3, dead ? '#3a352f' : '#d5dbe0', dead ? '#1a1714' : '#717c87');
  for (const t of TUR[n]) { const X = L * t, r = cs * .14, dir = t > .6 ? 1 : -1; g.strokeStyle = dead ? '#1a1714' : '#3a424b'; g.lineWidth = Math.max(1, cs * .05); for (const k of [-1, 1]) { g.beginPath(); g.moveTo(X, cy + k * r * .42); g.lineTo(X + dir * cs * .32, cy + k * r * .42); g.stroke(); }
    const z = g.createRadialGradient(X - r * .3, cy - r * .3, 0, X, cy, r); z.addColorStop(0, dead ? '#4a4640' : '#fff1c0'); z.addColorStop(.5, dead ? '#26231f' : '#c9a344'); z.addColorStop(1, dead ? '#0c0b0a' : '#5e4510'); g.fillStyle = z; g.beginPath(); g.arc(X, cy, r, 0, TAU); g.fill(); } });
const dotSpr = (k, cs) => spr('sdot' + k, cs, cs, (g, w) => { const m = w / 2;
  if (k === 1) { for (const [r, a] of [[.34, .22], [.25, .5]]) { g.strokeStyle = `rgba(205,240,245,${a})`; g.lineWidth = Math.max(1, w * .045); g.beginPath(); g.ellipse(m, m + 1, w * r, w * r * .8, 0, 0, TAU); g.stroke(); } const q = g.createRadialGradient(m - w * .05, m - w * .06, 0, m, m, w * .14); q.addColorStop(0, '#fff'); q.addColorStop(1, '#8fb9c4'); g.fillStyle = q; g.beginPath(); g.arc(m, m, w * .12, 0, TAU); g.fill(); }
  else { g.fillStyle = 'rgba(190,225,232,.34)'; g.beginPath(); g.arc(m, m, w * .07, 0, TAU); g.fill(); } });
const charSpr = cs => spr('schar', cs, cs, (g, w) => { const m = w / 2, q = g.createRadialGradient(m, m, 0, m, m, m); q.addColorStop(0, 'rgba(12,6,3,.95)'); q.addColorStop(.45, 'rgba(60,18,6,.75)'); q.addColorStop(.75, 'rgba(190,70,16,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
const fireSpr = r => spr('sfire', r * 2, r * 2.6, (g, w, h) => { const f = (k, c1, c2) => { const q = g.createRadialGradient(w / 2, h * .72, 0, w / 2, h * .62, w * .5 * k); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.beginPath(); g.moveTo(w / 2, h * (1 - .92 * k)); g.bezierCurveTo(w * (.5 + .16 * k), h * .4, w * (.5 + .5 * k), h * .55, w * (.5 + .38 * k), h * .8); g.quadraticCurveTo(w / 2, h * (.8 + .2 * k), w * (.5 - .38 * k), h * .8); g.bezierCurveTo(w * (.5 - .5 * k), h * .55, w * (.5 - .1 * k), h * .45, w / 2, h * (1 - .92 * k)); g.fill(); }; f(1, 'rgba(255,150,40,.95)', 'rgba(200,40,10,.25)'); f(.62, '#fff2b8', 'rgba(255,170,50,.6)'); });
const smokeSpr = () => spr('ssmoke', 40, 40, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(30,27,24,.6)'); q.addColorStop(1, 'rgba(30,27,24,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
const boomSpr = () => spr('sboom', 120, 120, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, '#fffbe0'); q.addColorStop(.25, 'rgba(255,214,110,.95)'); q.addColorStop(.55, 'rgba(240,110,30,.6)'); q.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
const shellSpr = () => spr('sshell', 34, 14, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff1c0'); q.addColorStop(.5, '#c9a344'); q.addColorStop(1, '#5e4510'); g.fillStyle = q; g.beginPath(); g.moveTo(4, 2); g.lineTo(20, 2); g.quadraticCurveTo(31, 3, 33, h / 2); g.quadraticCurveTo(31, h - 3, 20, h - 2); g.lineTo(4, h - 2); g.closePath(); g.fill(); g.fillStyle = '#7b1a1a'; g.fillRect(8, 2, 4, h - 4); });
function sea(x, b) { const p = 14, w = b.cs * F, S = K.scale || 1, c = causSpr(), t = RM() ? 0 : x.now / 1000; blit(seaSpr(b.cs), b.x0 - p, b.y0 - p, w + 2 * p, w + 2 * p + 8);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lay = (ox, oy, a) => { ctx.globalAlpha = a; ctx.drawImage(c, ox * S, oy * S, Math.min(w, 460) * S, Math.min(w, 460) * S, b.x0, b.y0, w, w); };
  lay(38 + 36 * Math.sin(t * .23), 38 + 34 * Math.cos(t * .19), .55 + .15 * Math.sin(t * .9)); lay(38 + 34 * Math.cos(t * .17 + 1), 38 + 36 * Math.sin(t * .21 + 2), .5 + .18 * Math.cos(t * .7)); ctx.restore();
  blit(gridSpr(b.cs, b.cs >= 30), b.x0, b.y0, w, w); }
const shipAt = (b, p, o = {}) => { const w = (p.h ? p.n : 1) * b.cs, h = (p.h ? 1 : p.n) * b.cs, X = o.x == null ? b.x0 + p.c * b.cs : o.x, Y = o.y == null ? b.y0 + p.r * b.cs : o.y; ctx.save(); ctx.globalAlpha *= o.a == null ? 1 : o.a; ctx.translate(X + w / 2, Y + h / 2 - (o.lift || 0)); ctx.scale(o.sc || 1, o.sc || 1); if (o.rot) ctx.rotate(o.rot); blit(shipSpr(p.n, b.cs, p.h, o.dead), -w / 2, -h / 2, w, h); ctx.restore(); };
/* ---- Aufstellen ---- */
const enc = p => '' + p.r + p.c + (p.h ? 'h' : 'v') + p.n;
const fleetOf = (x, u) => { if (!u.fleet) { const h = x.s.hands[x.me]; if (okFleet(h)) { u.fleet = h.slice(); u.pi = 1; } else if (!u.wait) u.wait = x.now; else if (x.now - u.wait > 1500) { u.fleet = rndFleet(); u.pi = 1; } } return u.fleet; };
/* nächstgelegene freie Lage suchen (gleiche Ausrichtung) */
const settle = (f, i, p, far) => { let best = null, bd = far * far + .01; for (let r = 0; r <= (p.h ? 9 : F - p.n); r++) for (let c = 0; c <= (p.h ? F - p.n : 9); c++) { const d = (r - p.r) ** 2 + (c - p.c) ** 2; if (d >= bd) continue; const n = f.slice(); n[i] = enc({ r, c, h: p.h, n: p.n }); if (!clash(n).length) { bd = d; best = n[i]; } } return best; };
function grab(x, u, m) { u.drag = null; if (x.s.rdy[seat(x)] || u.sent || !fleetOf(x, u)) return; const g = geoP(x); let bi = -1, bd = g.cs * .95, bk = 0;
  u.fleet.forEach((v, i) => cells(parse(v)).forEach((q, k) => { const d = Math.hypot(m.x - (g.x0 + (q % F + .5) * g.cs), m.y - (g.y0 + ((q / F | 0) + .5) * g.cs)); if (d < bd) { bd = d; bi = i; bk = k; } }));
  if (bi < 0) return; const p = parse(u.fleet[bi]); u.drag = { i: bi, k: bk, sx: m.x, sy: m.y, ox: m.x - (g.x0 + p.c * g.cs), oy: m.y - (g.y0 + p.r * g.cs), x: g.x0 + p.c * g.cs, y: g.y0 + p.r * g.cs, mv: false, p }; }
function dragTo(x, u, m) { const d = u.drag; if (!d) return; if (Math.hypot(m.x - d.sx, m.y - d.sy) > 8) d.mv = true; if (!d.mv) return; const g = geoP(x), p = d.p, w = (p.h ? p.n : 1) * g.cs, h = (p.h ? 1 : p.n) * g.cs;
  d.x = Math.max(g.x0, Math.min(g.x0 + g.bw - w, m.x - d.ox)); d.y = Math.max(g.y0, Math.min(g.y0 + g.bw - h, m.y - d.oy)); d.r = Math.round((d.y - g.y0) / g.cs); d.c = Math.round((d.x - g.x0) / g.cs); }
function drop(x, u) { const d = u.drag; u.drag = null; if (!d || !u.fleet) return; const p = d.p; let v;
  if (d.mv) { v = settle(u.fleet, d.i, { r: d.r, c: d.c, h: p.h, n: p.n }, 2.3); u.pos[d.i] = { x: d.x, y: d.y }; }
  else { const n = p.n, h = !p.h, r = p.h ? p.r - d.k : p.r + d.k, c = p.h ? p.c + d.k : p.c - d.k; v = settle(u.fleet, d.i, { r: Math.max(0, Math.min(h ? 9 : F - n, r)), c: Math.max(0, Math.min(h ? F - n : 9, c)), h, n }, 5); if (v) u.pos[d.i] = null; }
  if (v) { u.fleet[d.i] = v; K.beep(520, 340, .06, 'triangle', .05); } else K.beep(200, 150, .12, 'sine', .05); }
function drawPlace(x) { const u = uiF(x), g = geoP(x), f = fleetOf(x, u), w = seat(x), rdy = !!x.s.rdy[w] || !!u.sent, W = x.W, other = x.s.order[1 - w];
  R(() => { L3.room(); L3.text('Stell deine Flotte auf', W / 2, g.y0 - 48, landOf(x) ? 28 : 26, '#f6e3a1'); T(rdy ? 'Alles auf Position' : 'Ziehen verschiebt, antippen dreht. Abstand halten.', W / 2, g.y0 - 23, 13, '#a99f8b', 'center', '600'); sea(x, g);
    if (!f) return; const d = u.drag;
    if (d && d.mv) { const q = settle(f, d.i, { r: d.r, c: d.c, h: d.p.h, n: d.p.n }, 2.3), p = q && parse(q); if (p) { ctx.fillStyle = 'rgba(246,227,161,.20)'; ctx.strokeStyle = 'rgba(246,227,161,.85)'; ctx.lineWidth = 1.6; rrp(ctx, g.x0 + p.c * g.cs + 2, g.y0 + p.r * g.cs + 2, (p.h ? p.n : 1) * g.cs - 4, (p.h ? 1 : p.n) * g.cs - 4, 8); ctx.fill(); ctx.stroke(); } }
    f.forEach((v, i) => { if (d && d.i === i && d.mv) return; const p = parse(v), tx = g.x0 + p.c * g.cs, ty = g.y0 + p.r * g.cs; let q = u.pos[i]; if (!q || RM()) q = u.pos[i] = { x: tx, y: ty }; q.x += (tx - q.x) * .25; q.y += (ty - q.y) * .25; shipAt(g, p, { x: q.x, y: q.y + (RM() ? 0 : Math.sin(x.now / 700 + i * 1.7) * 1.1) }); });
    if (d && d.mv) shipAt(g, d.p, { x: d.x, y: d.y, lift: 7, sc: 1.06 }); });
  const y = g.y0 + g.bw + 56; if (!rdy && f) { M.btn('Mischen', W / 2 - 84, y, 150, 50, () => { u.fleet = rndFleet(); u.pos = []; K.beep(300, 520, .12, 'triangle', .05); }, { size: 17 });
    M.btn('Bereit', W / 2 + 84, y, 150, 50, () => { if (u.sent || !okFleet(u.fleet)) return; const a = { k: 'set' }; KEY.forEach((k, i) => { a[k] = u.fleet[i]; }); u.sent = x.now; x.act(a); }, { primary: true, size: 17 }); }
  if (u.sent && !x.s.rdy[w] && x.now - u.sent > 6500) u.sent = 0;
  R(() => T(rdy ? 'Warte auf ' + String(x.nm(other)) + ' …' : x.s.rdy[1 - w] ? String(x.nm(other)) + ' ist schon bereit' : String(x.nm(other)) + ' stellt noch auf', W / 2, rdy ? y + 4 : y + 50, rdy ? 16 : 13, '#a99f8b', 'center', '600')); }
/* ---- Gefecht ---- */
const flicker = (x, i) => RM() ? 1 : .85 + .15 * Math.sin(x.now / 70 + i * 2.1) + .1 * Math.sin(x.now / 43 + i);
function burn(x, b, i, k) { const cs = b.cs, X = b.x0 + (i % F + .5) * cs, Y = b.y0 + ((i / F | 0) + .5) * cs, f = flicker(x, i) * k, r = cs * .3; blit(charSpr(cs), X - cs / 2, Y - cs / 2, cs, cs);
  if (!RM()) { const c = smokeSpr(); for (let q = 0; q < 2; q++) { const u = (x.now / 1700 + q * .5 + i * .37) % 1, z = cs * (.35 + u * .6); ctx.globalAlpha = (1 - u) * .7 * Math.min(1, u * 5); blit(c, X - z / 2 + u * cs * .35, Y - z / 2 - u * cs * .8, z, z); } ctx.globalAlpha = 1; }
  blit(fireSpr(Math.round(cs * .3)), X - r * f, Y + r * .75 - r * 2.3 * f, r * 2 * f, r * 2.6 * f); }
function field(x, b, who, u, own) { const s = x.s, me = seat(x), g = u.g[who], sk = u.sk[who], cs = b.cs; sea(x, b);
  const fl = own ? (Array.isArray(s.hands[x.me]) && okFleet(s.hands[x.me]) ? s.hands[x.me] : u.fleet) : s.rev && x.now - u.t > FLY ? s.rev[who] : null;
  if (fl) fl.forEach((v, i) => { if (!sk.includes(v)) shipAt(b, parse(v), { a: own ? 1 : .6, y: b.y0 + parse(v).r * cs + (RM() ? 0 : Math.sin(x.now / 800 + i * 1.7) * .8) }); });
  /* versenkte Schiffe: kippen, sacken ab und bleiben als dunkles Wrack */
  sk.forEach(v => { const key = who + v; if (!u.sunkT[key]) u.sunkT[key] = x.now; const q = RM() ? 1 : cl((x.now - u.sunkT[key]) / 1500), p = parse(v); if (q < 1) shipAt(b, p, { a: 1 - q, rot: Math.sin(q * 9) * .05 * (1 - q) + q * .06, lift: -q * cs * .12 }); shipAt(b, p, { a: cl(q * 1.4) * .82, dead: true, sc: 1 - .05 * q }); if (q < 1 && Math.random() < .25) { const cc = cells(p), i = cc[rnd(cc.length)]; K.fx.burst(b.x0 + (i % F + .5) * cs, b.y0 + ((i / F | 0) + .5) * cs, { n: 2, speed: 40, life: 600, size: .4, gravity: -50, kinds: [4] }); } });
  const c1 = dotSpr(1, cs), c4 = dotSpr(4, cs);
  for (let i = 0; i < 100; i++) { const q = g[i]; if (q === '0') continue; const X = b.x0 + (i % F) * cs, Y = b.y0 + (i / F | 0) * cs; if (q === '1') blit(c1, X, Y, cs, cs); else if (q === '4') blit(c4, X, Y, cs, cs); }
  for (let i = 0; i < 100; i++) if (g[i] === '2') burn(x, b, i, 1); else if (g[i] === '3') burn(x, b, i, .55); }
function drawSea(x) { const s = x.s, u = uiF(x), G = geoF(x), me = seat(x), op = 1 - me, now = x.now, W = x.W;
  if (!u.g) { u.g = s.g.slice(); u.sk = s.sk.map(l => l.slice()); u.n = s.n; s.sk.forEach((l, w) => l.forEach(v => { u.sunkT[w + v] = -1e9; })); }
  if (u.n !== s.n) { u.n = s.n; u.t = now; u.boom = 0; u.shot = s.last; if (s.last) K.beep(s.last[0] === op ? 340 : 700, s.last[0] === op ? 900 : 260, .42, 'sine', .035); }
  const age = now - u.t, fly = RM() ? 0 : FLY, L = u.shot;
  if (L && !u.boom && age >= fly) { u.boom = 1; u.g = s.g.slice(); u.sk = s.sk.map(l => l.slice()); const b = L[0] === op ? G.big : G.own, X = b.x0 + (L[1] % F + .5) * b.cs, Y = b.y0 + ((L[1] / F | 0) + .5) * b.cs;
    if (L[2] === 1) { K.beep(420, 130, .2, 'sine', .06); K.fx.burst(X, Y, { n: 9, speed: 120, life: 600, size: .5, dir: -Math.PI / 2, spread: 1.1, gravity: 320, kinds: [4] }); }
    else { K.beep(150, 45, L[2] === 3 ? .5 : .28, 'sawtooth', .06); K.fx.burst(X, Y, { n: L[2] === 3 ? 26 : 14, speed: 190, life: 700, size: .7, gravity: 160, kinds: [0, 1] }); } }
  else if (!L && u.g !== s.g) { u.g = s.g.slice(); }
  L3.room(); const mine = myF(x), act = s.ph === 1, pl = i => (i === me ? G.pl[0] : G.pl[1]);
  s.order.forEach((id, i) => plate(x, pl(i), { name: x.nm(id), on: act && s.cur === i, me: id === x.me, score: 5 - u.sk[i].length, sub: i === me ? 'DEINE FLOTTE' : 'FEINDLICHE SEE', icon: (cx, cy, r) => { const z = r * 1.02; ctx.save(); ctx.translate(cx, cy); ctx.rotate(-.5); blit(shipSpr(2, Math.round(z), true, false), -z, -z / 2, z * 2, z); ctx.restore(); } }));
  field(x, G.own, me, u, true); field(x, G.big, op, u, false);
  /* Fadenkreuz */
  const b = G.big; if (mine) { const k = RM() ? .6 : .45 + .25 * Math.sin(now / 300); ctx.strokeStyle = `rgba(246,227,161,${k})`; ctx.lineWidth = 2; rrp(ctx, b.x0 - 5, b.y0 - 5, b.cs * F + 10, b.cs * F + 10, 6); ctx.stroke();
    if (u.aim >= 0 && u.g[op][u.aim] === '0') { const c = u.aim % F, r = u.aim / F | 0, X = b.x0 + c * b.cs, Y = b.y0 + r * b.cs, m = b.cs / 2; ctx.fillStyle = 'rgba(246,227,161,.10)'; ctx.fillRect(b.x0, Y, b.cs * F, b.cs); ctx.fillRect(X, b.y0, b.cs, b.cs * F); ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(X + m, Y + m, m * .62, 0, TAU); ctx.moveTo(X + m, Y + 2); ctx.lineTo(X + m, Y + m * .7); ctx.moveTo(X + m, Y + b.cs - 2); ctx.lineTo(X + m, Y + m * 1.3); ctx.moveTo(X + 2, Y + m); ctx.lineTo(X + m * .7, Y + m); ctx.moveTo(X + b.cs - 2, Y + m); ctx.lineTo(X + m * 1.3, Y + m); ctx.stroke(); } }
  /* Geschoss, Einschlag, Fontäne */
  if (L && !RM() && age < fly + 700) { const to = L[0] === op ? G.big : G.own, fr = L[0] === op ? G.own : G.big, X1 = to.x0 + (L[1] % F + .5) * to.cs, Y1 = to.y0 + ((L[1] / F | 0) + .5) * to.cs, X0 = fr.x0 + fr.cs * 5, Y0 = fr.y0 + fr.cs * 5;
    if (age < fly) { const pos = v => [mix(X0, X1, v), mix(Y0, Y1, v) - Math.sin(v * Math.PI) * 120], v = cl(age / fly), p = pos(v), q = pos(v + .02), sc = .7 + Math.sin(v * Math.PI) * .8; shadowAt(mix(X0, X1, v), mix(Y0, Y1, v), 9, .6);
      const sm = smokeSpr(); for (let k = 1; k < 7; k++) { const a = pos(Math.max(0, v - k * .035)), z = 6 + k * 2.4; ctx.globalAlpha = (1 - k / 7) * .8; blit(sm, a[0] - z / 2, a[1] - z / 2, z, z); } ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); ctx.scale(sc, sc); blit(shellSpr(), -17, -7, 34, 14); ctx.restore(); }
    else { const v = cl((age - fly) / (L[2] === 1 ? 700 : 420)); if (v < 1) { ctx.save(); if (L[2] === 1) { for (let k = 0; k < 3; k++) { const w = cl(v * 1.5 - k * .22); if (w <= 0 || w >= 1) continue; ctx.strokeStyle = `rgba(215,245,250,${(1 - w) * .85})`; ctx.lineWidth = 2.2 * (1 - w) + .5; ctx.beginPath(); ctx.ellipse(X1, Y1, to.cs * (.15 + w * .95), to.cs * (.1 + w * .7), 0, 0, TAU); ctx.stroke(); }
        const hh = Math.sin(cl(v * 1.6) * Math.PI) * to.cs * 1.25, q = to.cs * .13; ctx.fillStyle = 'rgba(225,248,252,.8)'; ctx.beginPath(); ctx.moveTo(X1 - q, Y1); ctx.quadraticCurveTo(X1 - q * .3, Y1 - hh * .6, X1, Y1 - hh); ctx.quadraticCurveTo(X1 + q * .3, Y1 - hh * .6, X1 + q, Y1); ctx.fill(); }
      else { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - v; const z = to.cs * (1 + EO(v) * (L[2] === 3 ? 3.4 : 2.1)); blit(boomSpr(), X1 - z / 2, Y1 - z / 2, z, z); } ctx.restore(); } } }
  if (act) { const res = L && age > fly && age < fly + 1500 ? (L[2] === 3 ? 'Versenkt!' : L[2] === 2 ? 'Treffer – ' + (L[0] === op ? 'noch mal' : 'das tat weh') : L[0] === op ? 'Wasser' : 'Daneben') : null, tx = res || (s.cur === me ? 'Du bist dran – Feuer frei' : String(x.nm(s.order[op])) + ' zielt …'); L3.text(tx, G.land ? G.big.x0 + G.big.cs * 5 : W / 2, G.sy - 6, G.land ? 22 : 20, '#f6e3a1', { gold: s.cur === me || !!res }); }
  else { const w = s.win === me; if (!u.fin && age > fly) { u.fin = 1; if (w) K.fx.burst(W / 2, b.y0 + b.cs * 5, { n: 34, speed: 260, life: 1100, size: .9, dir: -Math.PI / 2, spread: 2.8, gravity: 260 }); } } }
}

/* ---------------- Domino ---------------- */
{
const ZIEL = 50, RMAX = 7, SET = []; for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) SET.push('' + a + b);
const okS = v => typeof v === 'string' && /^[0-6][0-6]$/.test(v), pip = v => +v[0] + +v[1], sum = h => h.reduce((n, v) => n + pip(v), 0), norm = v => v[0] <= v[1] ? v : v[1] + v[0];
const ends = s => s.ch.length ? [s.ch[0][0], s.ch[s.ch.length - 1][1]] : null;
const fits = (s, v, e) => { const q = ends(s); return !q || v.includes(q[e]); };
const can = (s, h) => h.some(v => fits(s, v, 0) || fits(s, v, 1));
const okH = h => Array.isArray(h) && h.length <= 28 && h.every(okS);
const okDo = s => isObj(s) && okIds(s.order, 2, 4) && int(s.cur, 0, s.order.length - 1) && int(s.hm, 0, s.order.length - 1) && int(s.ph, 0, 2) && isObj(s.hands) && s.order.every(id => has(s.hands, id) && (int(s.hands[id], 0, 28) || okH(s.hands[id]))) &&
  Array.isArray(s.ch) && s.ch.length <= 28 && s.ch.every((v, i) => okS(v) && (!i || s.ch[i - 1][1] === v[0])) && int(s.c0, 0, Math.max(0, s.ch.length - 1)) && Array.isArray(s.sc) && s.sc.length === s.order.length && s.sc.every(v => int(v, 0, 3000)) && int(s.rd, 1, RMAX) && int(s.dn, 0, 28) && int(s.n, 0, 9999) &&
  Array.isArray(s.ps) && s.ps.length <= 4 && s.ps.every(v => int(v, 0, 3)) && Array.isArray(s.last) && s.last.length === 3 && s.last.every(v => int(v, 0, 9)) && (s.rev === null || (Array.isArray(s.rev) && s.rev.length === s.order.length && s.rev.every(okH))) && (s.gain === null || (Array.isArray(s.gain) && s.gain.length === 3 && int(s.gain[0], -1, 3) && int(s.gain[1], 0, 400) && int(s.gain[2], 0, 1)));
const deal = s => { const d = SET.slice(); for (let i = d.length - 1; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; } const k = s.order.length === 2 ? 7 : 5; s.order.forEach(id => { s.hands[id] = d.splice(0, k).sort(); }); s.deck = d; s.dn = d.length; s.ch = []; s.c0 = 0; s.ps = []; s.rev = null; s.gain = null; s.tn = 0; };
function endRound(s, w, block) { const P = s.order.map(id => sum(s.hands[id])), all = P.reduce((a, b) => a + b, 0); let g = all;
  if (block) { const m = Math.min(...P); w = P.filter(v => v === m).length === 1 ? P.indexOf(m) : -1; g = w < 0 ? 0 : all - 2 * m; } /* blockiert: wenigste Augen gewinnen die Differenz, Gleichstand bringt nichts */
  if (w >= 0) s.sc[w] += g; s.gain = [w, g, block ? 1 : 0]; s.rev = s.order.map(id => s.hands[id].slice()); s.st = w >= 0 ? w : (s.cur + 1) % s.order.length; s.tn = 0; s.ph = Math.max(...s.sc) >= ZIEL || s.rd >= RMAX ? 2 : 1; }
/* nächster Spieler; ist der Vorrat leer und passt nichts, wird automatisch gepasst; kann niemand mehr, ist die Runde blockiert */
function pass(s) { const c = s.cur, N = s.order.length; for (let k = 1; k <= N; k++) { const q = (c + k) % N; if (s.deck.length || can(s, s.hands[s.order[q]])) { s.cur = q; return; } if (!s.ps.includes(q)) s.ps.push(q); } endRound(s, -1, true); }
const next = s => { s.rd++; s.ph = 0; s.cur = s.st; deal(s); s.n++; s.last = [s.cur, 3, 0]; };
MP.add({ id: 'domino', title: 'Domino', desc: 'Anlegen, nachziehen, auszählen – fünfzig Punkte, dann ist Ruhe.', min: 2, max: 4,
  init: pl => { const s = { order: pl.map(p => p.id), cur: 0, ph: 0, hands: {}, deck: [], dn: 0, ch: [], c0: 0, sc: pl.map(() => 0), rd: 1, n: 0, hm: Math.max(0, pl.findIndex(p => !p.bot)), last: [0, 3, 0], ps: [], rev: null, gain: null, st: 0, tn: 0 }; deal(s);
    let best = -1; s.order.forEach((id, i) => s.hands[id].forEach(v => { const q = pip(v) + (v[0] === v[1] ? 100 : 0); if (q > best) { best = q; s.cur = i; } })); s.last[0] = s.cur; return s; },
  public: s => { const hands = {}; s.order.forEach(id => { hands[id] = Array.isArray(s.hands[id]) ? s.hands[id].length : 0; }); return { order: s.order, cur: s.cur, ph: s.ph, hands, dn: s.dn, ch: s.ch, c0: s.c0, sc: s.sc, rd: s.rd, n: s.n, hm: s.hm, last: s.last, ps: s.ps, rev: s.ph ? s.rev : null, gain: s.gain, seq: s.seq }; },
  turn: s => !okDo(s) || s.ph === 2 ? null : s.order[s.ph === 1 ? s.hm : s.cur],
  tick(s, t) { if (!okDo(s) || s.ph !== 1) return false; if (!s.tn) { s.tn = t; return false; } if (t - s.tn < 12000) return false; next(s); return true; },
  apply(s, pid, a, pl) {
    if (!okDo(s) || !Array.isArray(s.deck) || typeof pid !== 'string' || !isObj(a) || s.ph === 2 || !botOk(pl, pid, a)) return false;
    const w = s.order.indexOf(pid); if (w < 0) return false; if (s.ph === 1) { if (a.k !== 'n') return false; next(s); return true; }
    const h = s.hands[pid]; if (s.cur !== w || !Array.isArray(h)) return false;
    if (a.k === 'd') { if (!s.deck.length || can(s, h)) return false; h.push(s.deck.pop()); s.dn = s.deck.length; s.n++; s.ps = []; s.last = [w, 2, 0]; if (!s.deck.length && !can(s, h)) { s.ps.push(w); pass(s); } return true; }
    if (a.k !== 'p' || !okS(a.t) || !int(a.e, 0, 1)) return false; const i = h.indexOf(a.t), q = ends(s); if (i < 0 || !fits(s, a.t, a.e)) return false;
    h.splice(i, 1); const r = a.t[1] + a.t[0]; if (!q) { s.ch = [a.t]; s.c0 = 0; } else if (a.e === 0) { s.ch.unshift(a.t[1] === q[0] ? a.t : r); s.c0++; } else s.ch.push(a.t[0] === q[1] ? a.t : r);
    s.n++; s.ps = []; s.last = [w, 1, a.e]; if (h.length) pass(s); else endRound(s, w, false); return true; },
  bot(s, pid) { if (s.ph === 1) return { k: 'n', bt: BOT }; const h = s.hands[pid], q = ends(s); let best = null, bv = -1e9;
    for (const v of h) for (let e = q ? 0 : 1; e < 2; e++) { if (!fits(s, v, e)) continue; const o = !q ? null : v[0] === q[e] ? v[1] : v[0], E = q ? [o, q[1 - e]] : [v[0], v[1]], rest = h.filter(z => z !== v), sc = pip(v) + (v[0] === v[1] ? 5 : 0) + rest.filter(z => z.includes(E[0]) || z.includes(E[1])).length * 2.6 + Math.random() * 3; if (sc > bv) { bv = sc; best = { k: 'p', t: v, e, bt: BOT }; } }
    return best || { k: 'd', bt: BOT }; },
  result(s) { if (!okDo(s) || s.ph !== 2) return null; const m = Math.max(...s.sc), W = m ? s.order.filter((id, i) => s.sc[i] === m) : [], pts = m ? 100 + Math.min(900, m) : 0;
    return { winner: W.length === 1 ? W[0] : null, winners: W.map(id => ({ id, pts })), pts, lines: ['Punkte: ' + s.sc.join(' · '), s.rd === 1 ? 'Eine Runde' : s.rd + ' Runden'] }; },
  draw(x, dt) { if (!okDo(x.s)) throw new Error('bad state'); drawDo(x); },
  down(x, m) { const u = uiD(x); u.dn = m; u.drag = null; const v = slotAt(x, m); u.hold = v; },
  move(x, m) { const u = uiD(x); if (u.dn && u.hold && myD(x) && Math.hypot(m.x - u.dn.x, m.y - u.dn.y) > 12 && (fits(x.s, u.hold, 0) || fits(x.s, u.hold, 1))) { u.drag = m; u.sel = u.hold; } else if (u.drag) u.drag = m; },
  up(x, m) { const u = uiD(x), was = u.dn; u.dn = null; const dr = u.drag; u.drag = null; if (!was || !myD(x)) return; const s = x.s, q = ends(s);
    if (u.sel && u.mk && (dr || !slotAt(x, m))) { let e = -1, bd = dr ? 130 : 60; u.mk.forEach((k, i) => { const d = Math.hypot(m.x - k.x, m.y - k.y); if (fits(s, u.sel, i) && d < bd) { bd = d; e = i; } }); if (dr && e < 0 && u.area && m.y < u.area.y + u.area.h) { const o = [0, 1].filter(i => fits(s, u.sel, i)); if (o.length === 1 || !q) e = o[o.length - 1]; }
      if (e >= 0) { play(x, u, u.sel, e); return; } if (dr) { u.sel = null; return; } }
    const v = slotAt(x, m); if (!v) { u.sel = null; return; } const l = fits(s, v, 0), r = fits(s, v, 1); if (!l && !r) { u.sel = null; K.beep(200, 150, .1, 'sine', .05); return; }
    if (q && l && r) { u.sel = u.sel === v ? null : v; K.beep(520, 640, .05, 'triangle', .04); } else play(x, u, v, r ? 1 : 0); } });
const uiD = x => x.ui.d || (x.ui.d = { pos: {}, slot: {}, sel: null, hold: null, drag: null, dn: null, n: -1, t: -1e9, rd: 0, mk: null, sent: 0 });
const meD = x => x.s.order.indexOf(x.me);
const handD = x => { const h = x.s.hands[x.me]; return Array.isArray(h) ? h : []; };
const myD = x => okDo(x.s) && x.s.ph === 0 && x.s.cur === meD(x) && !x.over && x.now - uiD(x).sent > 900;
const play = (x, u, v, e) => { u.sel = null; u.sent = x.now; x.act({ k: 'p', t: v, e }); };
const slotAt = (x, m) => { const u = uiD(x); for (const v of handD(x)) { const p = u.slot[v]; if (p && Math.abs(m.x - p.x) < p.u * .5 + 4 && Math.abs(m.y - p.y) < p.u + 10) return v; } return null; };
/* Schlange: zwei Arme vom Startstein aus, am Rand geht es mit einem senkrechten Stein in die nächste Reihe. Maße in halben Steinen. */
function arm(list, hw, x) { let X = x, Y = 0, d = 1, lh = .5, fresh = false; return list.map(db => { const c = db && !fresh, l = c ? 1 : 2; if (d * X + l <= hw || fresh) { const o = { x: X + d * l / 2, y: Y, d: d > 0 ? 0 : 2, c }; X += d * l; lh = c ? 1 : .5; fresh = false; return o; }
  const o = { x: X - d * .5, y: Y + lh + 1, d: 1, c: false }; Y += lh + 2.5; lh = .5; d = -d; fresh = true; return o; }); }
function snake(ch, c0, hw) { const st = ch[c0], db = v => v[0] === v[1], x0 = db(st) ? .5 : 1, out = [], add = (v, p, m, k) => { let x = p.x, y = p.y, d = p.d; if (m) { x = -x; y = -y; d = [2, 3, 0, 1][d]; } const i = m ? v[1] : v[0], o = m ? v[0] : v[1], h = p.c ? false : d === 0 || d === 2, fl = d === 2 || d === 3; out.push({ v, x, y, h, a: fl ? o : i, b: fl ? i : o, k }); };
  const Rr = ch.slice(c0 + 1), Lr = ch.slice(0, c0).reverse(), ar = arm(Rr.map(db).concat(false), hw, x0), al = arm(Lr.map(db).concat(false), hw, x0);
  add(st, { x: 0, y: 0, d: 0, c: db(st) }, false, 0); Rr.forEach((v, i) => add(v, ar[i], false, 1)); Lr.forEach((v, i) => add(v, al[i], true, 1)); add('00', al[al.length - 1], true, 2); add('00', ar[ar.length - 1], false, 2);
  let a = 9e9, b = -9e9, c = 9e9, e = -9e9; for (const o of out) { const w = o.h ? 1 : .5, h = o.h ? .5 : 1; a = Math.min(a, o.x - w); b = Math.max(b, o.x + w); c = Math.min(c, o.y - h); e = Math.max(e, o.y + h); } return { out, a, b, c, e }; }
function layD(x, u, A) { const s = x.s, k = [s.rd, s.ch.join(''), s.c0, A.w, A.h].join(); if (u.lk === k) return u.lv; u.lk = k; if (!s.ch.length) return (u.lv = null); let g, z = landOf(x) ? 34 : 30; for (; z > 7; z--) { g = snake(s.ch, s.c0, A.w / 2 / z); if ((g.e - g.c) * z <= A.h && (g.b - g.a) * z <= A.w + 1) break; }
  const ox = A.x + A.w / 2 - (g.a + g.b) / 2 * z, oy = A.y + A.h / 2 - (g.c + g.e) / 2 * z; g.out.forEach(o => { o.X = ox + o.x * z; o.Y = oy + o.y * z; }); g.u = z; return (u.lv = g); }
/* ---- Sprites: Elfenbeinstein mit Messingstift, Augen als gebohrte Mulden ---- */
const blankSpr = (h, z, back) => { const w = (h ? 2 : 1) * z, e = (h ? 1 : 2) * z, th = Math.max(2, z * .16); return spr('dom' + (h ? 'h' : 'v') + (back ? 'b' : ''), w + 8, e + 12, g => { const r = z * .17, X = 4, Y = 2, W = w - 1.4, H = e - 1.4;
  g.fillStyle = 'rgba(0,0,0,.42)'; rrp(g, X + 2, Y + th + 3, W, H, r); g.fill(); g.fillStyle = back ? '#050403' : '#8d7a55'; rrp(g, X, Y + th, W, H, r); g.fill(); g.fillStyle = back ? '#1a1510' : '#c9b78f'; rrp(g, X, Y + th * .5, W, H, r); g.fill();
  const q = g.createLinearGradient(X, Y, X + W * .6, Y + H); if (back) { q.addColorStop(0, '#4a3f2e'); q.addColorStop(.5, '#241e16'); q.addColorStop(1, '#0f0c09'); } else { q.addColorStop(0, '#fffdf4'); q.addColorStop(.5, '#f4ecd8'); q.addColorStop(1, '#dccba4'); } g.fillStyle = q; rrp(g, X, Y, W, H, r); g.fill();
  g.strokeStyle = back ? 'rgba(212,175,55,.6)' : 'rgba(255,255,255,.9)'; g.lineWidth = 1; rrp(g, X + 1, Y + 1, W - 2, H - 2, r * .85); g.stroke(); if (back) return; const cx = X + W / 2, cy = Y + H / 2, l = z * .34;
  g.strokeStyle = 'rgba(80,60,25,.6)'; g.lineWidth = Math.max(1, z * .045); g.beginPath(); if (h) { g.moveTo(cx, cy - l); g.lineTo(cx, cy + l); } else { g.moveTo(cx - l, cy); g.lineTo(cx + l, cy); } g.stroke();
  const p = g.createRadialGradient(cx - z * .04, cy - z * .05, 0, cx, cy, z * .12); p.addColorStop(0, '#fff6cf'); p.addColorStop(.5, '#d4af37'); p.addColorStop(1, '#6d5216'); g.fillStyle = p; g.beginPath(); g.arc(cx, cy, z * .105, 0, TAU); g.fill(); }); };
const PP = [[], [[.5, .5]], [[.27, .27], [.73, .73]], [[.25, .25], [.5, .5], [.75, .75]], [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], [[.26, .26], [.74, .26], [.5, .5], [.26, .74], [.74, .74]], [[.28, .24], [.28, .5], [.28, .76], [.72, .24], [.72, .5], [.72, .76]]];
const pipSpr = (n, z, h) => spr('dpip' + n + (h ? 'h' : 'v'), z, z, g => { for (const [a, b] of PP[n]) { const X = (h ? b : a) * z, Y = (h ? 1 - a : b) * z, r = z * .1; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(X + .5, Y + .9, r * 1.08, 0, TAU); g.fill(); const q = g.createRadialGradient(X + r * .3, Y + r * .4, 0, X, Y, r); q.addColorStop(0, '#4a4038'); q.addColorStop(1, '#0d0b09'); g.fillStyle = q; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); } });
/* Stein mittig bei X,Y; z = Kantenlänge der Hälfte, sc = Zusatzskalierung */
function stein(X, Y, z, h, a, b, o = {}) { const w = (h ? 2 : 1) * z, e = (h ? 1 : 2) * z; ctx.save(); ctx.globalAlpha *= o.a == null ? 1 : o.a; ctx.translate(X, Y - (o.lift || 0)); if (o.sc && o.sc !== 1) ctx.scale(o.sc, o.sc); if (o.rot) ctx.rotate(o.rot); blit(blankSpr(h, z, o.back), -w / 2 - 4, -e / 2 - 2, w + 8, e + 12);
  if (!o.back) { blit(pipSpr(+a, z, h), -w / 2 - .7, -e / 2 - .7, z, z); blit(pipSpr(+b, z, h), h ? -.7 : -w / 2 - .7, h ? -e / 2 - .7 : -.7, z, z); } ctx.restore(); }
function geoD(x, n) { const { W, H } = x, land = landOf(x), N = x.s.order.length, per = land ? N : 2, pw = Math.min(210, (W - (land ? 160 : 24) - (per - 1) * 10) / per), ph = land ? 52 : 48, rows = Math.ceil(N / per), y0 = 62;
  const pl = x.s.order.map((id, i) => { const r = i / per | 0, c = i % per, inR = r === rows - 1 ? N - r * per : per, tw = inR * pw + (inR - 1) * 10; return { x: (W - tw) / 2 + c * (pw + 10), y: y0 + r * (ph + 8), w: pw, h: ph }; });
  const mx = Math.max(1, Math.floor((W - 16) / 50)), hr = Math.max(1, Math.min(3, Math.ceil(n / mx))), per2 = Math.max(1, Math.ceil(n / hr)), hu = Math.min(land ? 50 : 46, (W - 16) / per2 - 5, hr > 1 ? 38 + (land ? 0 : 4) : 99), hh = hr * (2 * hu + 14), hy = H - 10 - hh, top = y0 + rows * (ph + 8) + 6;
  const A = { x: 10, y: top, w: W - 20, h: hy - 58 - top }; if (land) { A.x = Math.max(10, W * .06); A.w = W - 2 * A.x; } return { pl, hu, hr, per2, hy, A, in: { x: A.x + 24, y: A.y + 24, w: A.w - 48, h: A.h - 50 }, sy: hy - 30 }; }
function drawDo(x) { const s = x.s, u = uiD(x), now = x.now, rd = RM(), hand = handD(x), g = geoD(x, hand.length), me = meD(x), W = x.W, mine = myD(x), stuck = mine && !can(s, hand);
  if (u.rd !== s.rd) { u.rd = s.rd; u.pos = {}; u.slot = {}; u.sel = null; u.lk = ''; }
  if (u.n !== s.n) { if (u.n >= 0) { u.t = now; u.sent = 0; if (s.last[1] === 2) K.beep(300, 420, .07, 'triangle', .05); } u.n = s.n; u.sel = u.sel && hand.includes(u.sel) ? u.sel : null; }
  R(() => { L3.stage({ mat: 'felt', x: g.A.x, y: g.A.y, w: g.A.w, h: g.A.h, r: 22 }); u.area = g.A;
    s.order.forEach((id, i) => { const p = g.pl[i], c = Array.isArray(s.hands[id]) ? s.hands[id].length : s.hands[id], on = s.ph === 0 && s.cur === i, ps = s.ps.includes(i) && now - u.t < 2600; plate(x, p, { name: x.nm(id), on, me: id === x.me, score: s.sc[i], sub: ps ? 'PASST' : c + (c === 1 ? ' STEIN' : ' STEINE'), icon: (cx, cy, r) => { stein(cx, cy, Math.round(r * .82), false, 0, 0, { back: true }); L3.text(String(c), cx, cy, Math.round(r * .95), '#f6e3a1', { weight: 600 }); } }); });
    const L = layD(x, u, g.in), src = g.pl[s.last[0]] || g.pl[0]; u.mk = null;
    if (L) { const fly = [], mk = [];
      for (const o of L.out) { if (o.k === 2) { mk.push({ x: o.X, y: o.Y, h: o.h }); continue; } const key = norm(o.v); let p = u.pos[key];
        if (!p) { const sl = u.slot[key], fresh = u.seen && !rd; p = u.pos[key] = { x: fresh ? (sl ? sl.x : src.x + src.w / 2) : o.X, y: fresh ? (sl ? sl.y : src.y + src.h / 2) : o.Y, z: fresh ? (sl ? sl.u : 20) : L.u, t: fresh ? now : -1e9 }; p.fx = p.x; p.fy = p.y; p.fz = p.z; }
        const q = (now - p.t) / 380; if (q < 1) { fly.push([o, p, q]); continue; } if (p.t > 0 && !p.ck) { p.ck = 1; p.x = o.X; p.y = o.Y; p.z = L.u; K.beep(1500, 800, .025, 'square', .03); K.beep(260, 170, .06, 'triangle', .07); K.fx.burst(o.X, o.Y, { n: 6, speed: 70, life: 380, size: .4, gravity: 40, kinds: [4, 1] }); }
        const k = rd ? 1 : .2; p.x += (o.X - p.x) * k; p.y += (o.Y - p.y) * k; p.z += (L.u - p.z) * k; stein(p.x, p.y, L.u, o.h, o.a, o.b, { sc: Math.abs(p.z - L.u) < .3 ? 1 : p.z / L.u }); }
      for (const [o, p, q] of fly) { const e = EO(q), z = mix(p.fz, L.u, e); shadowAt(mix(p.fx, o.X, e) + 6, mix(p.fy, o.Y, e) + z * .8, z, .8 * (1 - q * .5)); stein(mix(p.fx, o.X, e), mix(p.fy, o.Y, e), L.u, o.h, o.a, o.b, { lift: Math.sin(q * Math.PI) * 26, sc: z / L.u * (1 + Math.sin(q * Math.PI) * .12), rot: (1 - e) * (o.h ? -.7 : .25) }); }
      u.mk = mk; if (mine && u.sel) mk.forEach((k, i) => { if (!fits(s, u.sel, i)) return; const z = L.u, w = (k.h ? 2 : 1) * z, h = (k.h ? 1 : 2) * z, b = rd ? .7 : .55 + .35 * Math.sin(now / 200); ctx.fillStyle = `rgba(246,227,161,${b * .35})`; ctx.strokeStyle = `rgba(246,227,161,${b})`; ctx.lineWidth = 2; rrp(ctx, k.x - w / 2, k.y - h / 2, w, h, z * .18); ctx.fill(); ctx.stroke(); }); }
    else { u.mk = [{ x: g.A.x + g.A.w / 2, y: g.A.y + g.A.h / 2 }, { x: g.A.x + g.A.w / 2, y: g.A.y + g.A.h / 2 }]; T('Runde ' + s.rd + ' · Ziel ' + ZIEL + ' Punkte', W / 2, g.A.y + g.A.h / 2 + 5, 15, 'rgba(244,236,216,.5)', 'center', '600'); }
    u.seen = true;
    /* eigene Hand */
    const all = hand.length, lifted = []; hand.forEach((v, i) => { const r = i / g.per2 | 0, c = i % g.per2, inR = r === g.hr - 1 ? all - r * g.per2 : g.per2, st = g.hu + 5, tx = W / 2 + (c - (inR - 1) / 2) * st, ty = g.hy + r * (2 * g.hu + 14) + g.hu + 4, ok = mine && (fits(s, v, 0) || fits(s, v, 1)); let p = u.slot[v]; if (!p) p = u.slot[v] = { x: rd || !u.hs ? tx : W - 60, y: rd ? ty : u.hs ? g.sy : ty + 60 + i * 12, u: g.hu }; p.u = g.hu; const k = rd ? 1 : .22; p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; if (u.drag && u.sel === v) { lifted.push(v); return; }
      stein(p.x, p.y, Math.round(g.hu), false, v[0], v[1], { lift: u.sel === v ? 14 : ok ? 6 : 0, a: s.ph === 0 && s.cur === me && !ok ? .5 : 1 }); if (u.sel === v) { ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 2.5; rrp(ctx, p.x - g.hu / 2 - 2, p.y - g.hu - 16, g.hu + 4, 2 * g.hu + 4, g.hu * .2); ctx.stroke(); } }); if (all) u.hs = 1;
    for (const k of Object.keys(u.slot)) if (!hand.includes(k) && u.pos[k]) delete u.slot[k];
    for (const v of lifted) stein(u.drag.x, u.drag.y - 34, Math.round(g.hu), false, v[0], v[1], { sc: 1.08, rot: -.06 });
    if (s.ph === 0) { const nm = String(x.nm(s.order[s.cur])), txt = stuck ? (s.dn ? 'Nichts passt – zieh nach' : '') : mine ? u.sel ? 'Links oder rechts anlegen?' : 'Du bist dran' : s.cur === me ? '…' : nm + ' ist dran'; if (mine || s.cur === me) L3.text(txt, 16, g.sy, W < 420 ? 18 : 22, '#f6e3a1', { align: 'left' }); else T(txt, 16, g.sy + 5, 15, '#a99f8b', 'left', '600'); } });
  if (s.ph === 0) { if (stuck && s.dn) M.btn('Ziehen (' + s.dn + ')', W - 80, g.sy, 136, 46, () => { if (!myD(x)) return; u.sent = x.now; x.act({ k: 'd' }); }, { primary: true, size: 16 }); else R(() => { for (let i = Math.min(3, s.dn) - 1; i >= 0; i--) stein(W - 34 - i * 4, g.sy + 1 - i * 2, 17, false, 0, 0, { back: true }); T(s.dn ? 'Vorrat ' + s.dn : 'Vorrat leer', W - (s.dn ? 60 : 16), g.sy + 5, 13, '#9a917f', 'right', '600'); }); }
  if (s.ph && s.gain && s.rev && (now - u.t > 900 || rd)) summary(x, u, g); }
/* Rundenende: offene Hände, Augen und Punktestand */
function summary(x, u, g) { const s = x.s, W = x.W, N = s.order.length, w = Math.min(W - 24, 460), rh = 50, h = 92 + N * rh + (s.ph === 1 ? 66 : 8), X = (W - w) / 2, Y = Math.max(66, g.A.y + (g.A.h - h) / 2), [wi, pts, bl] = s.gain;
  R(() => { L3.plate(X, Y, w, h, { r: 20, fill: 'rgba(30,26,20,.97)', fill2: 'rgba(12,10,8,.98)' }); L3.text(wi < 0 ? 'Blockiert – kein Punkt' : (s.order[wi] === x.me ? 'Runde an dich' : 'Runde an ' + String(x.nm(s.order[wi])).slice(0, 12)) + ': +' + pts, W / 2, Y + 34, 24, '#f6e3a1'); T(bl ? 'Nichts geht mehr, die wenigsten Augen zählen' : 'Alle Steine abgelegt', W / 2, Y + 62, 13, '#a99f8b', 'center', '600');
    s.order.forEach((id, i) => { const y = Y + 82 + i * rh, L = s.rev[i], z = Math.min(16, (w - 210) / Math.max(1, L.length) - 3); if (i === wi) { ctx.fillStyle = 'rgba(212,175,55,.13)'; rrp(ctx, X + 10, y, w - 20, rh - 6, 10); ctx.fill(); } T(String(x.nm(id)).slice(0, 11), X + 22, y + 27, 15, i === wi ? '#f6e3a1' : '#cfc4ab', 'left', '600'); L.forEach((v, k) => stein(X + 130 + k * (z + 3), y + 21, Math.max(6, Math.round(z)), false, v[0], v[1])); if (!L.length) T('leer', X + 122, y + 27, 13, '#8f8571', 'left', '600'); T(L.length ? sum(L) + ' Augen' : '', X + w - 70, y + 27, 12, '#8f8571', 'right', '600'); L3.text(String(s.sc[i]), X + w - 36, y + 23, 22, '#f6e3a1', { weight: 600 }); }); });
  if (s.ph === 1 && x.s.order.includes(x.me)) M.btn('Nächste Runde', W / 2, Y + h - 36, 200, 48, () => { if (x.now - u.sent < 900) return; u.sent = x.now; x.act({ k: 'n' }); }, { primary: true, size: 17 }); }
}

/* ---------------- Kalaha ---------------- */
{
/* 0–5 Mulden und 6 Kalaha von Sitz 0, 7–12 und 13 von Sitz 1; gesät wird aufsteigend, das fremde Kalaha wird übersprungen */
const STO = [6, 13], side = (b, w) => { let n = 0; for (let i = 0; i < 6; i++) n += b[w * 7 + i]; return n; };
const START = { vier: 4, drei: 3, sechs: 6 };
/* Zug ausführen; path: Folge der Mulden, cap: geschlagene Mulde oder -1, again: Extrazug, end: Spielende */
function sow(b0, w, p, path) { const b = b0.slice(); let n = b[p], i = p, cap = -1; b[p] = 0; while (n--) { i = (i + 1) % 14; if (i === STO[1 - w]) i = (i + 1) % 14; b[i]++; if (path) path.push(i); }
  if (i !== STO[w] && (i / 7 | 0) === w && b[i] === 1 && b[12 - i] > 0) { b[STO[w]] += b[12 - i] + 1; b[i] = b[12 - i] = 0; cap = i; }
  const end = !side(b, 0) || !side(b, 1); if (end) for (const q of [0, 1]) for (let k = 0; k < 6; k++) { b[STO[q]] += b[q * 7 + k]; b[q * 7 + k] = 0; } return { b, cap, again: !end && i === STO[w], end }; }
const okKa = s => isObj(s) && okIds(s.order, 2, 2) && int(s.cur, 0, 1) && [s.b, s.pb].every(b => Array.isArray(b) && b.length === 14 && b.every(v => int(v, 0, 72)) && b.reduce((a, v) => a + v, 0) === s.tot) && int(s.tot, 36, 72) && (s.mv === null || (Array.isArray(s.mv) && s.mv.length === 2 && int(s.mv[0], 0, 1) && int(s.mv[1], 0, 13) && s.mv[1] % 7 < 6 && (s.mv[1] / 7 | 0) === s.mv[0])) && int(s.n, 0, 2000) && typeof s.done === 'boolean' && typeof s.ag === 'boolean';
/* Bot: Alpha-Beta mit Extrazügen in derselben Ebene, Knotenzahl begrenzt */
let nodes = 0;
function ab(b, w, me, d, lo, hi) { if (!side(b, 0) || !side(b, 1) || d <= 0 || nodes > 40000) return (b[STO[me]] - b[STO[1 - me]]) * 4 + side(b, me) - side(b, 1 - me); nodes++; const mx = w === me; let best = mx ? -1e9 : 1e9;
  for (let k = 5; k >= 0; k--) { const p = w * 7 + k; if (!b[p]) continue; const r = sow(b, w, p), v = ab(r.b, r.again ? w : 1 - w, me, d - 1, lo, hi); if (mx) { if (v > best) best = v; if (v > lo) lo = v; } else { if (v < best) best = v; if (v < hi) hi = v; } if (lo >= hi) break; } return best; }
MP.add({ id: 'kalaha', title: 'Kalaha', desc: 'Steine säen, Extrazüge ernten, dem Gegenüber die Mulden leeren.', min: 2, max: 2,
  modes: [{ id: 'vier', name: '4 Steine', desc: 'Der Klassiker: vier Steine je Mulde.' }, { id: 'drei', name: '3 Steine', desc: 'Kurz und bissig: drei Steine je Mulde.' }, { id: 'sechs', name: '6 Steine', desc: 'Volles Brett, lange Ketten.' }],
  init: (pl, cfg) => { const q = START[isObj(cfg) && has(START, cfg.mode) ? cfg.mode : 'vier'], b = Array.from({ length: 14 }, (_, i) => i % 7 < 6 ? q : 0); return { order: pl.map(p => p.id), cur: rnd(2), b, pb: b.slice(), tot: q * 12, mv: null, n: 0, ag: false, done: false }; },
  turn: s => !okKa(s) || s.done ? null : s.order[s.cur],
  apply(s, pid, a, pl) { if (!okKa(s) || s.done || typeof pid !== 'string' || !isObj(a) || a.k !== 's' || !int(a.p, 0, 5) || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    const w = s.cur, p = w * 7 + a.p; if (!s.b[p]) return false; const r = sow(s.b, w, p); s.pb = s.b; s.b = r.b; s.mv = [w, p]; s.n++; s.ag = r.again; s.done = r.end; if (!r.again) s.cur = 1 - w; return true; },
  bot(s, pid) { const w = s.order.indexOf(pid); let best = -1, bv = -1e9; for (let k = 5; k >= 0; k--) { const p = w * 7 + k; if (!s.b[p]) continue; nodes = 0; const r = sow(s.b, w, p), v = ab(r.b, r.again ? w : 1 - w, w, 6, -1e9, 1e9) + Math.random() * 2.5; if (v > bv) { bv = v; best = k; } } return { k: 's', p: best, bt: BOT }; },
  result(s) { if (!okKa(s) || !s.done) return null; const a = s.b[6], b = s.b[13]; if (a === b) return { winner: null, pts: 0, lines: [a + ' : ' + b + ' – Unentschieden'] }; return { winner: s.order[a > b ? 0 : 1], pts: 100 + Math.abs(a - b) * 5, lines: [a + ' : ' + b + ' Steine'] }; },
  draw(x) { if (!okKa(x.s)) throw new Error('bad state'); R(() => drawKa(x)); },
  down(x, m) { const u = uiK(x); u.dn = true; u.hov = pitAt(x, m); }, move(x, m) { uiK(x).hov = pitAt(x, m); },
  up(x, m) { const u = uiK(x), was = u.dn, i = pitAt(x, m); u.dn = false; if (!K.ptr.on) u.hov = -1; if (!was || i < 0 || i > 5 || !myK(x)) return; if (!x.s.b[seatK(x) * 7 + i]) { K.beep(200, 150, .1, 'sine', .05); return; } u.sent = x.now; x.act({ k: 's', p: i }); } });
const seatK = x => Math.max(0, x.s.order.indexOf(x.me));
const uiK = x => x.ui.k || (x.ui.k = { hov: -1, dn: false, n: -1, q: [], an: null, pits: null, sent: 0, id: 0 });
const myK = x => { const u = uiK(x); return okKa(x.s) && !x.s.done && !x.over && x.s.order[x.s.cur] === x.me && !u.an && !u.q.length && u.n === x.s.n && x.now - u.sent > 700; };
/* Geometrie: relativ zum eigenen Sitz – 0–5 eigene Mulden, 6 eigenes Kalaha, 7–12 fremde, 13 fremdes. Hochformat: Brett gedreht, eigenes Kalaha unten */
const geoK = x => { const { W, H } = x, P = []; if (landOf(x)) { const c = Math.min(104, (W - 60) / 8.7), bw = c * 8.5, bh = c * 2.75, X = (W - bw) / 2, Y = Math.max(150, (H - bh) / 2 + 14), y1 = Y + bh * .27, y2 = Y + bh * .73;
    for (let i = 0; i < 6; i++) { P[i] = { x: X + c * (1.75 + i), y: y2, rx: c * .43, ry: c * .43 }; P[12 - i] = { x: X + c * (1.75 + i), y: y1, rx: c * .43, ry: c * .43 }; } P[6] = { x: X + bw - c * .68, y: Y + bh / 2, rx: c * .45, ry: c * 1.08 }; P[13] = { x: X + c * .68, y: Y + bh / 2, rx: c * .45, ry: c * 1.08 };
    return { land: true, c, X, Y, bw, bh, P, sy: Y + bh + 56, pl: [{ x: W / 2 + 14, y: Y - 80, w: 210, h: 56 }, { x: W / 2 - 224, y: Y - 80, w: 210, h: 56 }] }; }
  const top = 62 + 54 + 14, c = Math.min(82, (H - top - 66) / 8.35), bh = c * 8.3, bw = Math.min(W - 24, c * 3.5), X = (W - bw) / 2, Y = top + Math.max(0, (H - top - 60 - bh) / 2), x1 = X + bw * .27, x2 = X + bw * .73, r = Math.min(c * .43, bw * .2);
  for (let i = 0; i < 6; i++) { P[i] = { x: x1, y: Y + c * (1.65 + i), rx: r, ry: r }; P[12 - i] = { x: x2, y: Y + c * (1.65 + i), rx: r, ry: r }; } P[6] = { x: W / 2, y: Y + bh - c * .62, rx: bw * .4, ry: c * .42 }; P[13] = { x: W / 2, y: Y + c * .62, rx: bw * .4, ry: c * .42 };
  return { land: false, c, X, Y, bw, bh, P, sy: Y + bh + 40, pl: [{ x: 12, y: 60, w: (W - 34) / 2, h: 54 }, { x: W / 2 + 5, y: 60, w: (W - 34) / 2, h: 54 }] }; };
const pitAt = (x, m) => geoK(x).P.findIndex((p, i) => i < 6 && Math.abs(m.x - p.x) < p.rx + 6 && Math.abs(m.y - p.y) < p.ry + 6);
/* Gefräste Mulden im Nussholz: ein einziger Sprite */
const carve = (g, key) => spr(key || 'kbrett' + (g.land ? 'q' : 'h'), g.bw, g.bh, c => { for (const p of g.P) { const x = p.x - g.X, y = p.y - g.Y, r = Math.min(p.rx, p.ry), path = (d, ox = 0, oy = 0) => rrp(c, x - p.rx - d + ox, y - p.ry - d + oy, 2 * (p.rx + d), 2 * (p.ry + d), r + d);
    c.fillStyle = 'rgba(255,214,140,.30)'; path(2.5, 1, 2); c.fill(); c.fillStyle = 'rgba(0,0,0,.5)'; path(2, -.6, -1); c.fill(); const b = c.createLinearGradient(x - p.rx, y - p.ry, x + p.rx, y + p.ry); b.addColorStop(0, '#f3dc94'); b.addColorStop(.5, '#8a6a22'); b.addColorStop(1, '#d6b04c'); c.strokeStyle = b; c.lineWidth = 2; path(1.4); c.stroke();
    c.save(); path(0); c.clip(); const q = c.createLinearGradient(x - p.rx * .5, y - p.ry, x + p.rx * .5, y + p.ry); q.addColorStop(0, '#120904'); q.addColorStop(.45, '#2a170c'); q.addColorStop(1, '#5e3a1e'); c.fillStyle = q; c.fillRect(x - p.rx, y - p.ry, 2 * p.rx, 2 * p.ry);
    c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = r * .5 * (K.scale || 1); c.shadowOffsetX = r * .14 * (K.scale || 1); c.shadowOffsetY = r * .24 * (K.scale || 1); c.strokeStyle = '#000'; c.lineWidth = 5; path(3.5); c.stroke(); c.restore(); } });
const COL = ['#c62f48', '#1f9a62', '#2f6fd0', '#e09a2b', '#8b5bd6', '#22a9b8'];
const gemSpr = (k, r) => spr('kgem' + k, r * 2.8, r * 2.8, (g, w) => { const m = w / 2; g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(m + r * .16, m + r * .34, r * 1.02, r * .9, 0, 0, TAU); g.fill(); const C = COL[k], q = g.createRadialGradient(m - r * .35, m - r * .4, r * .05, m, m, r * 1.05); q.addColorStop(0, sh(C, 1.7)); q.addColorStop(.35, sh(C, 1.12)); q.addColorStop(.78, sh(C, .62)); q.addColorStop(1, sh(C, .34)); g.fillStyle = q; g.beginPath(); g.arc(m, m, r, 0, TAU); g.fill();
  const b = g.createRadialGradient(m + r * .3, m + r * .55, 0, m + r * .3, m + r * .55, r * .6); b.addColorStop(0, sh(C, 1.6, .65)); b.addColorStop(1, sh(C, 1.6, 0)); g.fillStyle = b; g.beginPath(); g.arc(m, m, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(m - r * .36, m - r * .44, r * .3, r * .17, -.6, 0, TAU); g.fill(); });
/* Ruheplatz des i-ten Steins: Sonnenblumen-Muster, in den Kalahas gestreckt */
const spot = (p, i, n, r, sd) => { const a = i * 2.39996 + sd * 1.3, k = Math.sqrt((i + .55) / Math.max(n, 5)), h = Math.sin(sd * 7.1 + i * 3.7) * r * .14; return [p.x + Math.cos(a) * k * (p.rx - r * 1.1) + h, p.y + Math.sin(a) * k * (p.ry - r * 1.1) - h]; };
const rel = (i, w) => (i - w * 7 + 14) % 14;
function build(u, b) { u.pits = b.map((n, i) => Array.from({ length: n }, (_, k) => ({ c: (i * 5 + k * 7 + (k >> 1)) % 6, x: null, y: null }))); }
/* Zug als Zeitplan: jeder Stein fliegt einzeln, danach Schlagen und Einsammeln */
function plan(u, e, now) { const path = [], r = sow(e.pb, e.mv[0], e.mv[1], path), ev = [], fast = u.q.length ? .55 : 1, st = Math.min(150, 1500 / path.length) * fast; let t = now + 60; path.forEach((to, k) => { ev.push({ t: t + k * st, from: e.mv[1], to, d: 300 * fast }); }); t += path.length * st + 330 * fast;
  if (r.cap >= 0) { const S = STO[e.mv[0]]; for (let k = 0; k <= e.pb[12 - r.cap] + (path.filter(q => q === 12 - r.cap).length); k++) ev.push({ t: t + k * 45, from: k ? 12 - r.cap : r.cap, to: S, d: 380, cap: 1 }); t += 460; }
  if (r.end) { for (let q = 0; q < 2; q++) for (let k = 0; k < 6; k++) for (let z = 0; z < 40; z++) ev.push({ t: t + z * 25 + k * 30, from: q * 7 + k, to: STO[q], d: 340, sweep: 1 }); } u.an = { ev, b: e.b, k: 0, fly: [] }; }
function drawKa(x) { const s = x.s, u = uiK(x), g = geoK(x), now = x.now, W = x.W, w = seatK(x), rd = RM(), r = Math.max(6, Math.round(g.c * .115)); const pos = i => g.P[rel(i, w)];
  if (!u.pits) { build(u, s.b); u.n = s.n; }
  if (u.n !== s.n) { if (s.n - u.n === 1 && s.mv && !rd) u.q.push({ pb: s.pb, mv: s.mv, b: s.b }); else { u.q = []; u.an = null; build(u, s.b); } u.n = s.n; }
  if (!u.an && u.q.length) { const e = u.q.shift(); if (u.pits.some((p, i) => p.length !== e.pb[i])) build(u, e.pb); plan(u, e, now); }
  if (u.an) { const A = u.an; while (A.k < A.ev.length && A.ev[A.k].t <= now) { const e = A.ev[A.k++], st = u.pits[e.from].pop(); if (!st) continue; const to = pos(e.to), n = u.pits[e.to].length + A.fly.filter(f => f.e.to === e.to).length, q = spot(to, n, n + 1, r, e.to); A.fly.push({ st, e, x0: st.x == null ? pos(e.from).x : st.x, y0: st.y == null ? pos(e.from).y : st.y, x1: q[0], y1: q[1], t: now }); }
    A.fly = A.fly.filter(f => { if (now - f.t < f.e.d) return true; f.st.x = f.x1; f.st.y = f.y1; u.pits[f.e.to].push(f.st); const v = u.pits[f.e.to].length; K.beep(f.e.to % 7 === 6 ? 980 : 620 + Math.min(12, v) * 30, 420, .035, 'triangle', .05); if (f.e.to % 7 === 6) K.fx.burst(f.x1, f.y1, { n: 4, speed: 60, life: 420, size: .4, gravity: 50, kinds: [1, 2] }); return false; });
    if (A.k >= A.ev.length && !A.fly.length) { u.an = null; if (u.pits.some((p, i) => p.length !== A.b[i])) build(u, A.b); } }
  L3.stage({ mat: 'walnut', x: g.X, y: g.Y, w: g.bw, h: g.bh, r: g.c * .5 }); blit(carve(g), g.X, g.Y, g.bw, g.bh);
  const mine = myK(x), on = !s.done && !u.an, k = rd ? .6 : .5 + .5 * Math.sin(now / 260);
  [w, 1 - w].forEach((q, i) => plate(x, g.pl[i], { name: x.nm(s.order[q]), on: !s.done && s.cur === q && on, me: q === w, score: u.pits[STO[q]].length, sub: i ? 'GEGENÜBER' : g.land ? 'UNTERE REIHE' : 'LINKE REIHE', icon: (cx, cy, z) => { const c = gemSpr(q ? 2 : 0, Math.round(z * .8)), d = Math.round(z * .8) * 2.8; blit(c, cx - d / 2, cy - d / 2, d, d); } }));
  for (let i = 0; i < 14; i++) { const p = pos(i), L = u.pits[i], me = (i / 7 | 0) === w, ri = rel(i, w), z = Math.min(p.rx, p.ry);
    if (mine && ri < 6 && L.length) { ctx.strokeStyle = `rgba(246,227,161,${u.hov === ri ? 1 : .35 + .4 * k})`; ctx.lineWidth = u.hov === ri ? 3 : 2; rrp(ctx, p.x - p.rx - 3, p.y - p.ry - 3, 2 * p.rx + 6, 2 * p.ry + 6, z + 3); ctx.stroke(); }
    for (let j = 0; j < L.length; j++) { const a = L[j], q = spot(p, j, L.length, r, i); if (a.x == null || rd) { a.x = q[0]; a.y = q[1]; } a.x += (q[0] - a.x) * .16; a.y += (q[1] - a.y) * .16; const lift = mine && u.hov === ri ? 2 : 0; blit(gemSpr(a.c, r), a.x - r * 1.4, a.y - r * 1.4 - lift, r * 2.8, r * 2.8); }
    const big = ri % 7 === 6, bx = big ? (g.land ? p.x : p.x + p.rx - 4) : g.land ? p.x : ri < 6 ? p.x - p.rx - 13 : p.x + p.rx + 13, by = big ? (g.land ? (ri === 6 ? p.y + p.ry - 4 : p.y - p.ry + 4) : p.y) : g.land ? (ri < 6 ? p.y + p.ry + 10 : p.y - p.ry - 10) : p.y, bw = big ? 38 : 26, bh = big ? 26 : 20;
    blit(spr('kzahl' + (big ? 'g' : 'k'), bw + 6, bh + 6, c => { c.fillStyle = 'rgba(0,0,0,.5)'; rrp(c, 4, 5, bw, bh, bh / 2); c.fill(); const q = c.createLinearGradient(0, 3, 0, bh + 3); q.addColorStop(0, '#f6e3a1'); q.addColorStop(.5, '#c9a344'); q.addColorStop(1, '#7d5f1c'); c.fillStyle = q; rrp(c, 3, 3, bw, bh, bh / 2); c.fill(); c.strokeStyle = 'rgba(255,250,220,.6)'; c.lineWidth = 1; rrp(c, 3.5, 3.5, bw - 1, bh - 1, bh / 2); c.stroke(); }), bx - bw / 2 - 3, by - bh / 2 - 3, bw + 6, bh + 6);
    ctx.fillStyle = '#1a1408'; ctx.font = `700 ${big ? 18 : 13}px ${K.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(L.length), bx, by + 1); ctx.textBaseline = 'alphabetic'; }
  if (u.an) for (const f of u.an.fly) { const v = cl((now - f.t) / f.e.d), h = Math.sin(v * Math.PI) * g.c * (f.e.cap ? .8 : .55), X = mix(f.x0, f.x1, v), Y = mix(f.y0, f.y1, v); shadowAt(X + h * .2, Y + r * .5, r * 1.1, .7); const z = r * 2.8 * (1 + h / g.c * .35); blit(gemSpr(f.st.c, r), X - z / 2, Y - h - z / 2, z, z); }
  if (s.done) { if (!u.an && !u.q.length && !u.fin) { u.fin = 1; if (s.b[STO[w]] > s.b[STO[1 - w]]) K.fx.burst(W / 2, g.Y + g.bh / 2, { n: 34, speed: 260, life: 1100, size: .9, dir: -Math.PI / 2, spread: 2.8, gravity: 260 }); } }
  else status(x, { sy: g.sy }, u.an ? '' : s.ag && s.n ? (s.cur === w ? 'Extrazug für dich' : String(x.nm(s.order[s.cur])) + ' darf noch mal') : s.cur === w ? 'Du bist dran – wähl eine Mulde' : String(x.nm(s.order[s.cur])) + ' ist dran', s.cur === w); }
/* ---------- Hus: namibisches Säspiel auf 4×8 Mulden ----------
   Je Spieler 16 Mulden als Ring: 0–7 hintere Reihe (von links), 8–15 vordere Reihe (von rechts). Spieler 1 liegt ab Index 16. */
const HUS0 = [2,2,2,2,2,2,2,2, 2,2,2,2,0,0,0,0];
/* Gegenüber der eigenen vorderen Mulde i (8–15): gegnerische vordere 23−i, hintere i−8 */
const husCap = (b, w, i, streng) => { if (i < 8) return false; const o = (1 - w) * 16; return b[o + 23 - i] > 0 && (!streng || b[o + i - 8] > 0); };
function husSow(src, w, i, streng, ev) { const b = src.slice(), me = w * 16, o = (1 - w) * 16; let hand = b[me + i], at = i, cap = 0, n = 0; b[me + i] = 0; if (ev) ev.push({ t: 'lift', p: me + i, n: hand });
  while (hand > 0 && n < 1500) { at = (at + 1) % 16; b[me + at]++; hand--; n++; if (ev) ev.push({ t: 'drop', p: me + at, hand });
    if (hand || b[me + at] < 2) continue;
    if (husCap(b, w, at, streng)) { const from = [o + 23 - at, o + at - 8].filter(q => b[q] > 0); for (const q of from) { hand += b[q]; cap += b[q]; b[q] = 0; } if (ev) ev.push({ t: 'cap', from, p: me + at, hand }); }
    else { hand = b[me + at]; b[me + at] = 0; if (ev) ev.push({ t: 'lift', p: me + at, n: hand }); } }
  if (hand) b[me + at] += hand; return { b, cap }; }
const husMoves = (b, w) => { const r = []; for (let i = 0; i < 16; i++) if (b[w * 16 + i] >= 2) r.push(i); return r; };
const husSum = (b, w) => { let v = 0; for (let i = 0; i < 16; i++) v += b[w * 16 + i]; return v; };
const okHus = s => isObj(s) && okIds(s.order, 2, 2) && int(s.cur, 0, 1) && [s.b, s.pb].every(b => Array.isArray(b) && b.length === 32 && b.every(v => int(v, 0, 48)) && b.reduce((a, v) => a + v, 0) === 48) && (s.mv === null || (Array.isArray(s.mv) && s.mv.length === 2 && int(s.mv[0], 0, 1) && int(s.mv[1], 0, 15))) && int(s.n, 0, 600) && int(s.cap, 0, 48) && typeof s.streng === 'boolean' && typeof s.done === 'boolean';
let hn = 0;
function husAb(b, w, me, streng, d, lo, hi) { const m = husMoves(b, w); if (!m.length) return (w === me ? -1 : 1) * (1000 + d); if (d <= 0 || hn > 6000) return husSum(b, me) - husSum(b, 1 - me); const mx = w === me; let best = mx ? -1e9 : 1e9;
  for (const i of m) { hn++; const v = husAb(husSow(b, w, i, streng).b, 1 - w, me, streng, d - 1, lo, hi); if (mx) { if (v > best) best = v; if (v > lo) lo = v; } else { if (v < best) best = v; if (v < hi) hi = v; } if (lo >= hi) break; } return best; }
MP.add({ id: 'hus', title: 'Hus', desc: 'Das Säspiel aus Namibia: säen, weiterziehen und dem Gegenüber die Mulden leeren.', min: 2, max: 2,
  modes: [{ id: 'klassisch', name: 'Klassisch', desc: 'Geschlagen wird, wenn die vordere Mulde gegenüber besetzt ist. Die hintere gibt es dazu.' }, { id: 'streng', name: 'Streng', desc: 'Geschlagen wird nur, wenn beide Mulden gegenüber besetzt sind.' }],
  init: (pl, cfg) => { const b = HUS0.concat(HUS0); return { order: pl.map(p => p.id), cur: rnd(2), b, pb: b.slice(), mv: null, n: 0, cap: 0, streng: !!(isObj(cfg) && cfg.mode === 'streng'), done: false }; },
  turn: s => !okHus(s) || s.done ? null : s.order[s.cur],
  apply(s, pid, a, pl) { if (!okHus(s) || s.done || typeof pid !== 'string' || !isObj(a) || a.k !== 's' || !int(a.p, 0, 15) || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    const w = s.cur; if (s.b[w * 16 + a.p] < 2) return false; const r = husSow(s.b, w, a.p, s.streng); s.pb = s.b; s.b = r.b; s.mv = [w, a.p]; s.cap = r.cap; s.n++; s.cur = 1 - w; s.done = !husMoves(s.b, s.cur).length || s.n >= 600; return true; },
  bot(s, pid) { const w = s.order.indexOf(pid); let best = -1, bv = -1e9; for (const i of husMoves(s.b, w)) { hn = 0; const v = husAb(husSow(s.b, w, i, s.streng).b, 1 - w, w, s.streng, 3, -1e9, 1e9) + Math.random() * 2.5; if (v > bv) { bv = v; best = i; } } return { k: 's', p: best, bt: BOT }; },
  result(s) { if (!okHus(s) || !s.done) return null; const a = husSum(s.b, 0), b = husSum(s.b, 1), stuck = !husMoves(s.b, s.cur).length; if (!stuck && a === b) return { winner: null, pts: 0, lines: [a + ' : ' + b + ' – Unentschieden'] }; const q = stuck ? 1 - s.cur : a > b ? 0 : 1; return { winner: s.order[q], pts: 100 + Math.abs(a - b) * 5, lines: [a + ' : ' + b + ' Steine'] }; },
  draw(x) { if (!okHus(x.s)) throw new Error('bad state'); R(() => drawHus(x)); },
  down(x, m) { const u = uiH(x); u.dn = true; u.hov = husAt(x, m); }, move(x, m) { uiH(x).hov = husAt(x, m); },
  up(x, m) { const u = uiH(x), was = u.dn, i = husAt(x, m); u.dn = false; if (!K.ptr.on) u.hov = -1; if (was && u.an) { u.an.st = 25; u.an.t = Math.min(u.an.t, x.now); return; } /* Antippen = vorspulen */
    if (!was || i < 0 || !myH(x)) return; if (x.s.b[seatK(x) * 16 + i] < 2) { K.beep(200, 150, .1, 'sine', .05); return; } u.sent = x.now; x.act({ k: 's', p: i }); } });
const uiH = x => x.ui.h || (x.ui.h = { hov: -1, dn: false, n: -1, v: null, an: null, q: [], sent: 0, fin: 0 });
const myH = x => { const u = uiH(x); return okHus(x.s) && !x.s.done && !x.over && x.s.order[x.s.cur] === x.me && !u.an && !u.q.length && u.n === x.s.n && x.now - u.sent > 700; };
/* Lage relativ zum eigenen Sitz: 0–15 eigene, 16–31 fremde Mulden. Hochformat: Brett um 90° gedreht, eigene Hälfte links */
const husGeo = x => { const { W, H } = x, land = landOf(x), top = 62 + 54 + 14, c = land ? Math.min(92, (W - 60) / 8.5, (H - 230) / 4.5) : Math.min(78, (H - top - 66) / 8.75, (W - 24) / 4.65), L = c * 8.65, T4 = c * 4.6, bw = land ? L : T4, bh = land ? T4 : L, X = (W - bw) / 2, Y = land ? Math.max(150, (H - bh) / 2 + 14) : top + Math.max(0, (H - top - 60 - bh) / 2), P = [], r = c * .43;
  for (let i = 0; i < 32; i++) { const mine = i < 16, j = i % 16, outer = j < 8, col = outer ? j : 15 - j, u = mine ? col : 7 - col, v = mine ? (outer ? 3 : 2) : (outer ? 0 : 1), along = (u + .825) * c, across = (v + .625) * c + (v > 1 ? c * .35 : 0);
    P[i] = land ? { x: X + along, y: Y + across, rx: r, ry: r } : { x: X + bw - across, y: Y + along, rx: r, ry: r }; }
  return { land, c, X, Y, bw, bh, P, sy: Y + bh + (land ? 56 : 40), pl: land ? [{ x: W / 2 + 14, y: Y - 72, w: 210, h: 56 }, { x: W / 2 - 224, y: Y - 72, w: 210, h: 56 }] : [{ x: 12, y: 60, w: (W - 34) / 2, h: 54 }, { x: W / 2 + 5, y: 60, w: (W - 34) / 2, h: 54 }] }; };
const husAt = (x, m) => husGeo(x).P.findIndex((p, i) => i < 16 && Math.hypot(m.x - p.x, m.y - p.y) < p.rx + 4);
function drawHus(x) { const s = x.s, u = uiH(x), g = husGeo(x), now = x.now, w = seatK(x), rd = RM(), r = Math.max(4, Math.round(g.c * .12)), pos = i => g.P[(i - w * 16 + 32) % 32];
  if (!u.v) { u.v = s.b.slice(); u.n = s.n; }
  /* Züge nacheinander abspielen: Kommt der nächste, während noch gesät wird, wartet er (sonst springt das Brett). */
  if (u.n !== s.n) { if (s.n - u.n === 1 && s.mv && !rd) u.q.push({ pb: s.pb, mv: s.mv, b: s.b, streng: s.streng }); else { u.q = []; u.an = null; u.v = s.b.slice(); } u.n = s.n; }
  if (!u.an && u.q.length) { const m = u.q.shift(), ev = []; husSow(m.pb, m.mv[0], m.mv[1], m.streng, ev); u.v = m.pb.slice(); u.an = { ev, k: 0, t: now + 250, st: Math.max(70, Math.min(220, 6500 / ev.length)), at: -1, hand: 0, b: m.b, w: m.mv[0], got: 0 }; }
  const A = u.an; if (A) { let steps = 0; while (A.k < A.ev.length && A.t <= now && steps++ < 40) { const e = A.ev[A.k++]; A.at = e.p;
        if (e.t === 'lift') { u.v[e.p] = 0; A.hand = e.n; A.t += A.st; K.beep(440, 560, .04, 'triangle', .04); }
        else if (e.t === 'drop') { u.v[e.p]++; A.hand = e.hand; A.t += A.st; K.beep(620 + Math.min(12, u.v[e.p]) * 30, 420, .03, 'triangle', .04); }
        else { for (const q of e.from) { u.v[q] = 0; const p = pos(q); K.fx.burst(p.x, p.y, { n: 8, speed: 90, life: 500, size: .5, gravity: 90, kinds: [1, 2] }); } A.got += e.hand; A.hand = e.hand; A.t += Math.max(600, A.st * 4); K.beep(880, 1320, .12, 'sine', .07); } }
    if (A.k >= A.ev.length && A.t <= now) { u.an = null; u.v = A.b.slice(); } }
  L3.stage({ mat: 'walnut', x: g.X, y: g.Y, w: g.bw, h: g.bh, r: g.c * .4 }); blit(carve(g, 'hbrett' + (g.land ? 'q' : 'h')), g.X, g.Y, g.bw, g.bh);
  /* Trennfuge zwischen den beiden Hälften */
  ctx.fillStyle = 'rgba(246,227,161,.35)'; if (g.land) ctx.fillRect(g.X + 12, g.Y + g.c * 2.17, g.bw - 24, 2); else ctx.fillRect(g.X + g.bw - g.c * 2.18, g.Y + 12, 2, g.bh - 24);
  const mine = myH(x), idle = !s.done && !u.an && !u.q.length, k = rd ? .6 : .5 + .5 * Math.sin(now / 260);
  [w, 1 - w].forEach((q, i) => plate(x, g.pl[i], { name: x.nm(s.order[q]), on: idle && s.cur === q, me: q === w, score: husSum(u.v, q), sub: i ? 'GEGENÜBER' : g.land ? 'UNTERE HÄLFTE' : 'LINKE HÄLFTE', icon: (cx, cy, z) => { const c = gemSpr(q ? 2 : 0, Math.round(z * .8)), d = Math.round(z * .8) * 2.8; blit(c, cx - d / 2, cy - d / 2, d, d); } }));
  for (let i = 0; i < 32; i++) { const p = pos(i), n = u.v[i], own = (i >> 4) === w, j = (i - w * 16 + 32) % 32;
    if (mine && own && n >= 2) { ctx.strokeStyle = `rgba(246,227,161,${u.hov === j ? 1 : .3 + .4 * k})`; ctx.lineWidth = u.hov === j ? 3 : 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.rx + 2.5, 0, TAU); ctx.stroke(); }
    if (u.an && u.an.at === i) { ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.rx + 3.5, 0, TAU); ctx.stroke(); }
    const shown = Math.min(n, 14); for (let z = 0; z < shown; z++) { const q = spot(p, z, shown, r, i); blit(gemSpr((i * 5 + z * 7) % 6, r), q[0] - r * 1.4, q[1] - r * 1.4, r * 2.8, r * 2.8); }
    if (n > 2) { ctx.fillStyle = 'rgba(10,6,2,.82)'; ctx.beginPath(); ctx.arc(p.x + p.rx * .66, p.y + p.ry * .66, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#f6e3a1'; ctx.font = `700 11px ${K.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(n), p.x + p.rx * .66, p.y + p.ry * .66 + .5); ctx.textBaseline = 'alphabetic'; } }
  if (u.an && u.an.at >= 0 && u.an.hand) { const p = pos(u.an.at), y = p.y - p.ry - 14; ctx.fillStyle = '#f6e3a1'; rrp(ctx, p.x - 17, y - 11, 34, 22, 11); ctx.fill(); ctx.fillStyle = '#1a1408'; ctx.font = `700 13px ${K.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(u.an.hand), p.x, y + .5); ctx.textBaseline = 'alphabetic'; }
  if (s.done && !u.an) { if (!u.fin) { u.fin = 1; if (husSum(s.b, w) > husSum(s.b, 1 - w)) K.fx.burst(x.W / 2, g.Y + g.bh / 2, { n: 34, speed: 260, life: 1100, size: .9, dir: -Math.PI / 2, spread: 2.8, gravity: 260 }); } }
  else status(x, { sy: g.sy }, u.an ? (u.an.w === w ? 'Du säst' : String(x.nm(s.order[u.an.w])) + ' sät') + (u.an.got ? ' – ' + u.an.got + ' geschlagen!' : u.an.st > 25 ? ' … antippen: schneller' : ' …') : s.cur === w ? 'Du bist dran – wähl eine Mulde' : String(x.nm(s.order[s.cur])) + ' ist dran', s.cur === w); }
}
})();
