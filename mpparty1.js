/* Party-Spiele im Mehrspieler: Lügenwürfel, Fünf Würfel, Leiterspiel, Paare online. Der Host würfelt, mischt und prüft jede Aktion streng
   (Typ, Bereich, Zug, Regel). Geheimes bleibt beim Host: Becher in s.hands (nur an den Besitzer), Kartenwerte in s.deck (nie im öffentlichen Stand).
   Lädt nach mpboard.js. Alles Statische liegt in Sprites. */
(() => {
'use strict';
const K = Kit, M = Mini, { T } = M, ctx = K.ctx;
const BOT = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join('').slice(0, 8);
const botOk = (pl, pid, a) => { const q = Array.isArray(pl) ? pl.find(p => p && p.id === pid) : null; return !!q && (!q.bot || a.bt === BOT); };
const { isObj, int, L3, TAU, R, cl, EO, EB, RM, sh, rrp, spr, blit, shadowAt } = MPBoard;
const okIds = (o, a, b) => Array.isArray(o) && o.length >= a && o.length <= b && o.every(v => typeof v === 'string' && v.length > 0 && v.length < 20) && new Set(o).size === o.length;
const quer = x => x.W > x.H * 1.15, d6 = () => 1 + K.rnd(6), PC = ['gold', 'rubin', 'saphir', 'smaragd', 'amethyst', 'tuerkis'];
const okTw = s => s.tw === undefined || (typeof s.tw === 'number' && Number.isFinite(s.tw));
/* Wartezeit des Hosts (Auflösung zeigen, Figur laufen lassen): true, sobald ms seit dem ersten Aufruf um sind */
const warte = (s, t, ms) => { if (typeof s.tw !== 'number') { s.tw = t + ms; return false; } if (t < s.tw) return false; delete s.tw; return true; };
/* ---------- gemeinsame Bausteine ---------- */
const kugel = (i, r) => spr('pkg' + i, r * 2.6, r * 2.8, (g, w) => L3.sphere(w / 2, r * 1.2, r, PC[i], {}));
function schild(x, p, o) { /* kompaktes Schild für bis zu sechs Spieler */
  const on = o.on, cy = p.y + p.h / 2, r = Math.min(20, p.h / 2), k = RM() ? 1 : .55 + .45 * Math.sin(x.now / 300);
  ctx.save(); if (o.out) ctx.globalAlpha = .42;
  if (on) { ctx.save(); ctx.globalAlpha *= k; blit(spr('psg', p.w + 40, p.h + 40, g => { g.shadowColor = '#f6e3a1'; g.shadowBlur = 16 * (K.scale || 1); g.strokeStyle = '#f6e3a1'; g.lineWidth = 2.4; rrp(g, 18, 18, p.w + 4, p.h + 4, r + 2); g.stroke(); }), p.x - 20, p.y - 20, p.w + 40, p.h + 40); ctx.restore(); }
  blit(spr('ps' + (on ? 1 : 0), p.w + 32, p.h + 32, () => L3.plate(16, 10, p.w, p.h, { r, fill: on ? 'rgba(64,53,32,.97)' : 'rgba(32,28,23,.95)', fill2: on ? 'rgba(26,21,13,.98)' : 'rgba(12,11,9,.96)' })), p.x - 16, p.y - 10, p.w + 32, p.h + 32);
  const ir = p.h * .24, q = kugel(o.i, ir); blit(q, p.x + 6 + ir * .2, cy - ir * 1.2, ir * 2.6, ir * 2.8);
  const tx = p.x + 12 + ir * 2.5, room = p.w - 12 - ir * 2.5 - (o.score != null ? 38 : 10), gr = p.h > 44, max = Math.max(3, Math.floor(room / (gr ? 8.8 : 7.1))); let nm = String(o.name); if (nm.length > max) nm = nm.replace(/^Bot /, ''); if (nm.length > max) nm = nm.slice(0, max - 1) + '…';
  T(nm, tx, cy + (o.sub ? -1 : 5), gr ? 17 : 13, on ? '#f4ecd8' : '#cfc4ab', 'left', '600'); if (o.sub) T(o.sub, tx, cy + (gr ? 16 : 13), gr ? 12 : 10, on ? '#f6e3a1' : '#a0957d', 'left', '700');
  if (o.score != null) T(String(o.score), p.x + p.w - 12, cy + 7, 19, '#f6e3a1', 'right', '700');
  if (o.view) { ctx.fillStyle = '#d4af37'; ctx.fillRect(p.x + r, p.y + p.h - 2, p.w - 2 * r, 2); }
  ctx.restore();
}
function knopf(label, cx, cy, w, h, fn, o = {}) {
  const st = K.btnFx(cx, cy, w, h), col = o.col || (o.primary ? 'gold' : '#4a3f2e'), s = o.size || 18, sc = st.sc || 1;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); if (o.off) ctx.globalAlpha = .38;
  blit(spr('pk' + col, w + 12, h + 18, () => L3.block(6, 4, w, h, col, { depth: 6, r: Math.min(16, h * .3) })), -w / 2 - 6, -h / 2 - 4, w + 12, h + 18);
  if (st.h > .02 && !o.off) { ctx.globalAlpha = st.h * .6; ctx.strokeStyle = '#f6e3a1'; ctx.lineWidth = 1.6; rrp(ctx, -w / 2, -h / 2, w, h, Math.min(16, h * .3)); ctx.stroke(); ctx.globalAlpha = 1; }
  if (label) T(label, 0, s * .35, s, o.color || (o.primary ? '#1a1408' : '#f4ecd8'), 'center', '700'); ctx.restore();
  if (!o.off) K.addBtn(cx - w / 2, cy - h / 2, w, h, fn, st);
}
/* Ruhender Würfel: Blick von oben, damit genau eine Zahl zu lesen ist (die Eins trägt Rubin, sie ist oft etwas Besonderes) */
const AUG = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const ruhe = (v, sz, col) => spr('pw' + v + (col || ''), sz * 1.7, sz * 1.8, (g, w) => { const a = sz * 1.24, x0 = (w - a) / 2, y0 = sz * .16, c = col || '#efe6d2', rr = a * .22;
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = sz * .22 * (K.scale || 1); g.shadowOffsetY = sz * .12 * (K.scale || 1); g.fillStyle = sh(c, .45); rrp(g, x0, y0 + sz * .17, a, a, rr); g.fill(); g.restore();
  const s1 = g.createLinearGradient(x0, 0, x0 + a, 0); s1.addColorStop(0, sh(c, .78)); s1.addColorStop(1, sh(c, .5)); g.fillStyle = s1; rrp(g, x0, y0 + sz * .15, a, a, rr); g.fill();
  const t = g.createLinearGradient(x0, y0, x0 + a, y0 + a); t.addColorStop(0, sh(c, 1.6)); t.addColorStop(.5, sh(c, 1)); t.addColorStop(1, sh(c, .84)); g.fillStyle = t; rrp(g, x0, y0, a, a, rr); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(.6, sz * .025); rrp(g, x0 + .8, y0 + .8, a - 1.6, a - 1.6, rr); g.stroke();
  AUG[v].forEach(q => { const X = x0 + a / 2 + q[0] * a * .27, Y = y0 + a / 2 + q[1] * a * .27, R1 = a * (v === 1 ? .15 : .098); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(X + R1 * .1, Y + R1 * .16, R1, 0, TAU); g.fill(); const h = g.createRadialGradient(X + R1 * .3, Y + R1 * .4, 0, X, Y, R1); h.addColorStop(0, v === 1 ? '#e0566a' : '#4a443a'); h.addColorStop(1, v === 1 ? '#7a1226' : '#0d0b09'); g.fillStyle = h; g.beginPath(); g.arc(X, Y, R1, 0, TAU); g.fill(); }); });
const wurf = (v, cx, cy, sz, o = {}) => { /* rollend: K.fx.die3d live, blendet am Ende in den ruhenden Würfel über */
  const u = o.u === undefined || RM() ? 1 : o.u, k = u >= 1 ? 1 : cl((u - .84) / .16); if (k < 1) { ctx.save(); ctx.globalAlpha *= 1 - k * k; K.fx.die3d(ctx, cx, cy, sz, { value: v, rollT: u, seed: o.seed || 1, color: o.col }); ctx.restore(); }
  if (k > 0) { ctx.save(); ctx.globalAlpha *= k; blit(ruhe(v, sz, o.col), cx - sz * .85, cy - sz * .8, sz * 1.7, sz * 1.8); ctx.restore(); } };
const klack = n => { if (RM()) { K.beep(300, 200, .05, 'triangle', .04); return; } for (let i = 0; i < n; i++) K.beep(240 + K.rnd(240), 150, .035, 'square', .02, .08 + i * .09 + Math.random() * .05); };
const jubel = (A, s, W, y) => { if (s.done && !A.done) { A.done = true; K.fx.burst(W / 2, y, { n: 40, speed: 270, life: 1200, size: .9, dir: -Math.PI / 2, spread: 2.8, gravity: 260 }); } else if (!s.done) A.done = false; };
const zeile = (t, x, y, mine) => mine ? L3.text(t, x, y, 23, '#f6e3a1') : T(t, x, y + 6, K.W > K.H * 1.15 ? 20 : 16, '#d8cdb2', 'center', '600');

/* ---------------- Lügenwürfel ---------------- */
const nW = (s, i) => { const h = s.hands[s.order[i]]; return Array.isArray(h) ? h.length : h; };
const okGeb = b => b === null || (Array.isArray(b) && b.length === 2 && int(b[0], 1, 30) && int(b[1], 2, 6));
const okBl = s => { if (!isObj(s) || !okIds(s.order, 2, 6) || !isObj(s.hands)) return false; const n = s.order.length;
  if (!s.order.every(id => { const h = Object.prototype.hasOwnProperty.call(s.hands, id) ? s.hands[id] : null; return int(h, 0, 5) || (Array.isArray(h) && h.length <= 5 && h.every(v => typeof v === 'string' && /^[1-6]$/.test(v))); })) return false;
  if (!int(s.cur, 0, n - 1) || !int(s.by, -1, n - 1) || !okGeb(s.bid) || !int(s.rd, 0, 99) || (s.ph !== 'bid' && s.ph !== 'show') || typeof s.done !== 'boolean' || !okTw(s)) return false;
  if ((s.bid === null) !== (s.by < 0) || !Array.isArray(s.lb) || s.lb.length !== n || !s.lb.every(okGeb)) return false;
  const w = s.show; if (s.ph === 'bid') return w === null;
  return isObj(w) && s.bid !== null && Array.isArray(w.d) && w.d.length === n && w.d.every(v => typeof v === 'string' && /^[1-6]{0,5}$/.test(v)) && int(w.c, 0, n - 1) && int(w.l, 0, n - 1) && int(w.n, 0, 30); };
const volle = s => s.order.every(id => Array.isArray(s.hands[id])), alleW = s => s.order.reduce((a, _, i) => a + nW(s, i), 0);
const minQ = (b, f) => !b ? 1 : f > b[1] ? b[0] : b[0] + 1;
const naechst = (s, i) => { for (let k = 1; k <= s.order.length; k++) { const j = (i + k) % s.order.length; if (nW(s, j) > 0) return j; } return i; };
const P3 = (n, k) => { if (k <= 0) return 1; if (k > n) return 0; let p = Math.pow(2 / 3, n), sum = 0; for (let i = 0; i <= n; i++) { if (i >= k) sum += p; p = p * (n - i) / (i + 1) * .5; } return Math.min(1, sum); }; // P(mindestens k Treffer bei n fremden Würfeln, je 1/3)
function neueRunde(s) { const l = s.show.l, id = s.order[l], left = s.hands[id].length - 1; s.order.forEach((q, i) => { const n = i === l ? left : s.hands[q].length; s.hands[q] = Array.from({ length: n }, () => String(d6())); });
  s.ph = 'bid'; s.show = null; s.bid = null; s.by = -1; s.rd++; s.lb = s.order.map(() => null); s.cur = left > 0 ? l : naechst(s, l); if (s.order.filter((_, i) => nW(s, i) > 0).length < 2) s.done = true; }
const BA = { rd: -1, t: 0, q: 1, f: 0, k: '', sh: 0, tick: 0, done: false };
MP.add({ id: 'bluff', title: 'Lügenwürfel', desc: 'Bieten, bluffen, auffliegen. Einser zählen als Joker.', min: 2, max: 6, solo: 4,
  init: pl => { const o = pl.map(p => p.id), hands = {}; o.forEach(id => { hands[id] = Array.from({ length: 5 }, () => String(d6())); }); return { order: o, hands, cur: K.rnd(o.length), bid: null, by: -1, lb: o.map(() => null), ph: 'bid', show: null, rd: 0, done: false }; },
  turn: s => !okBl(s) || s.done || s.ph !== 'bid' ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okBl(s) || !volle(s) || typeof pid !== 'string' || !isObj(a) || s.done || s.ph !== 'bid' || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    if (a.k === 'bid') { if (!int(a.f, 2, 6) || !int(a.q, 1, alleW(s)) || a.q < minQ(s.bid, a.f)) return false; s.bid = [a.q, a.f]; s.by = s.cur; s.lb[s.cur] = [a.q, a.f]; s.cur = naechst(s, s.cur); return true; }
    if (a.k === 'lie') { if (!s.bid) return false; const d = s.order.map(id => s.hands[id].join('')), f = String(s.bid[1]); let n = 0; for (const h of d) for (const c of h) if (c === '1' || c === f) n++;
      s.show = { d, c: s.cur, n, l: n >= s.bid[0] ? s.cur : s.by }; s.ph = 'show'; delete s.tw; return true; }
    return false; },
  bot(s, pid) {
    if (!okBl(s) || !Array.isArray(s.hands[pid])) return null;
    const h = s.hands[pid], tot = alleW(s), un = tot - h.length, own = f => h.filter(v => v === '1' || v === String(f)).length, P = (q, f) => P3(un, q - own(f)), c = [];
    if (!s.bid) { const fs = [2, 3, 4, 5, 6].sort((a, b) => own(b) - own(a) || Math.random() - .5), f = Math.random() < .2 ? 2 + K.rnd(5) : fs[0]; return { k: 'bid', q: Math.max(1, Math.min(tot, own(f) + Math.floor(un / 3 * (.35 + Math.random() * .6)))), f, bt: BOT }; }
    for (let f = 2; f <= 6; f++) { const q = minQ(s.bid, f); for (let e = 0; e < 2; e++) if (q + e <= tot) c.push([q + e, f, P(q + e, f) - e * .04 + (Math.random() - .5) * .16]); }
    c.sort((p, q) => q[2] - p[2]); const wahr = P(s.bid[0], s.bid[1]);
    if (!c.length || (1 - wahr) * (.86 + Math.random() * .3) > c[0][2]) return { k: 'lie', bt: BOT };
    return { k: 'bid', q: c[0][0], f: c[0][1], bt: BOT }; },
  tick(s, t) { if (!okBl(s) || s.done || s.ph !== 'show' || !volle(s)) return false; if (!warte(s, t, 3600 + s.show.n * 170)) return false; neueRunde(s); return true; },
  result(s) { if (!okBl(s) || !s.done) return null; const w = s.order.findIndex((_, i) => nW(s, i) > 0); if (w < 0) return { winner: null, pts: 0, lines: ['Niemand hat noch Würfel'] };
    return { winner: s.order[w], pts: 100 + (s.order.length - 1) * 40 + nW(s, w) * 20, lines: [nW(s, w) + (nW(s, w) === 1 ? ' Würfel' : ' Würfel') + ' übrig', s.rd + ' Runden gespielt'] }; },
  draw(x) { if (!okBl(x.s)) throw new Error('bad state'); R(() => drawBl(x)); } });
const becher = w => spr('cup', w * 1.3, w * 1.4, (g, W2) => { const cx = W2 / 2, t = w * .14, b = w * 1.16, a = w * .37, e = w * .5;
  const kor = (y0, r0, y1, r1) => { g.beginPath(); g.ellipse(cx, y0, r0, r0 * .26, 0, Math.PI, TAU); g.lineTo(cx + r1, y1); g.ellipse(cx, y1, r1, r1 * .26, 0, 0, Math.PI); g.closePath(); };
  const lg = g.createLinearGradient(cx - e, 0, cx + e, 0); [[0, '#2a130a'], [.22, '#8a4a25'], [.38, '#c07c46'], [.62, '#7a3f1e'], [1, '#210f07']].forEach(q => lg.addColorStop(q[0], q[1])); g.fillStyle = lg; kor(t, a, b, e); g.fill();
  const tg = g.createRadialGradient(cx - a * .3, t - 2, 0, cx, t, a); tg.addColorStop(0, '#c98a55'); tg.addColorStop(1, '#5a2d15'); g.fillStyle = tg; g.beginPath(); g.ellipse(cx, t, a, a * .26, 0, 0, TAU); g.fill();
  const gd = g.createLinearGradient(cx - e, 0, cx + e, 0); gd.addColorStop(0, '#5e4510'); gd.addColorStop(.35, '#fff1c0'); gd.addColorStop(.6, '#c9a24a'); gd.addColorStop(1, '#4a360c'); g.strokeStyle = gd;
  [[.22, 2.2], [.82, 3]].forEach(([u, lw]) => { const y = t + (b - t) * u, r = a + (e - a) * u; g.lineWidth = Math.max(1.5, w * .02 * lw); g.beginPath(); g.ellipse(cx, y, r, r * .26, 0, 0, Math.PI); g.stroke(); });
  g.setLineDash([w * .045, w * .035]); g.strokeStyle = 'rgba(246,227,161,.45)'; g.lineWidth = 1; [.29, .75].forEach(u => { const y = t + (b - t) * u, r = a + (e - a) * u; g.beginPath(); g.ellipse(cx, y, r, r * .26, 0, .1, Math.PI - .1); g.stroke(); }); g.setLineDash([]); });
function drawBl(x) {
  const { W, H, s, now } = x, Q = quer(x), n = s.order.length, mi = s.order.indexOf(x.me), rd = RM(), zeig = s.ph === 'show';
  if (BA.rd !== s.rd) { BA.rd = s.rd; BA.t = now; BA.sh = 0; klack(6); }
  if (zeig && !BA.sh) { BA.sh = now; BA.tick = 0; K.beep(180, 420, .18, 'triangle', .06); } else if (!zeig) BA.sh = 0;
  const age = rd ? 1e9 : now - BA.t, sa = zeig ? (rd ? 1e9 : now - BA.sh) : 0, auf = zeig ? EO(sa / 520) : 0;
  L3.stage({ mat: 'felt', x: 6, y: 58, w: W - 12, h: H - 76, r: 24 });
  const treffer = zeig ? s.show.n : 0, hell = zeig ? Math.min(treffer, Math.max(0, Math.floor((sa - 700) / 150))) : 0; let lauf = 0;
  if (zeig && hell > BA.tick) { BA.tick = hell; K.beep(480 + hell * 40, 560 + hell * 40, .06, 'triangle', .045); if (hell === treffer) K.beep(s.show.l === mi ? 220 : 640, s.show.l === mi ? 110 : 960, .25, 'triangle', .06, .15); }
  const fertig = zeig && sa > 900 + treffer * 150, F = s.bid ? s.bid[1] : 0;
  const ops = []; for (let k = 1; k <= n; k++) { const i = ((mi < 0 ? 0 : mi) + k) % n; if (i !== mi) ops.push(i); }
  const cols = Q ? ops.length : ops.length === 4 ? 2 : Math.min(3, ops.length), cw = Math.min(Q ? 194 : ops.length > 2 && cols === 3 ? 124 : 172, (W - 32) / cols), rh = Q ? 150 : 140, y0 = 76;
  ops.forEach((i, k) => { const r = k / cols | 0, inR = Math.min(cols, ops.length - r * cols), cx = W / 2 + (k % cols - (inR - 1) / 2) * cw, y = y0 + r * rh, c = nW(s, i), raus = c === 0;
    schild(x, { x: cx - cw / 2 + 4, y, w: cw - 8, h: Q ? 50 : 40 }, { name: x.nm(s.order[i]), i, on: !s.done && !zeig && s.cur === i, out: raus, sub: raus ? 'RAUS' : c + ' WÜRFEL' });
    if (raus) return; const by = y + (Q ? 104 : 92), w = 58, bx = cx - (zeig ? 0 : 24), rt = age < 700 ? Math.sin(age / 32) * .16 * (1 - age / 700) : 0;
    if (zeig) { const d = s.show.d[i], sz = 21, sp = Math.min(26, (cw - 14) / Math.max(1, d.length)); [...d].forEach((v, j) => { const hit = v === '1' || +v === F, an = hit && lauf++ < hell, dx = cx + (j - (d.length - 1) / 2) * sp, dy = by + 12; ctx.globalAlpha = hit || !fertig ? 1 : .55; wurf(+v, dx, dy - (an ? 4 : 0), sz, { col: an ? '#e8c765' : undefined }); ctx.globalAlpha = 1; }); }
    if (auf < 1 || !zeig) { ctx.save(); ctx.globalAlpha = zeig ? 1 - auf : 1; shadowAt(bx, by + 26, w * .6, .8); ctx.translate(bx, by - auf * 46); ctx.rotate(rt - auf * .5); blit(becher(w), -w * .65, -w * .62, w * 1.3, w * 1.4); ctx.restore(); }
    const lb = s.lb[i]; if (lb && !zeig) { const neu = s.by === i; ctx.globalAlpha = neu ? 1 : .6; T(lb[0] + ' ×', cx + 33, by + 8, Q ? 18 : 15, neu ? '#f6e3a1' : '#cfc4ab', 'right', '700'); wurf(lb[1], cx + 46, by + 2, 15); ctx.globalAlpha = 1; } });
  /* Mitte: Gebot bzw. Auflösung */
  const rows = Math.ceil(ops.length / cols), my0 = y0 + rows * rh, eh = Q ? 230 : 304, mm = my0 + Math.max(46, (H - 26 - eh - my0) / 2 - (Q ? 6 : 10));
  if (s.bid) { const bx = W / 2; blit(spr('gebot', 268, 96, () => L3.plate(18, 10, 232, 68, { r: 20, fill: 'rgba(20,34,26,.94)', fill2: 'rgba(9,17,12,.95)' })), bx - 134, mm - 44, 268, 96);
    L3.text(s.bid[0] + ' ×', bx - 26, mm + 1, 38); wurf(F, bx + 44, mm - 2, 36);
    T(zeig ? String(x.nm(s.order[s.show.c])) + ' ruft: Lüge!' : 'Gebot von ' + (s.by === mi ? 'dir' : String(x.nm(s.order[s.by]))), bx, mm - 48, Q ? 18 : 15, zeig ? '#f0a0a8' : '#d8cdb2', 'center', '600');
    if (zeig) { L3.text(String(hell), bx + 146 > W - 20 ? W - 34 : bx + 146, mm, 40); T('gezählt', bx + 146 > W - 20 ? W - 34 : bx + 146, mm + 34, 11, '#cbbf9f', 'center', '600'); } }
  else if (!s.done) { L3.text('Neue Runde', W / 2, mm - 8, 28); T(alleW(s) + ' Würfel im Spiel', W / 2, mm + 28, Q ? 18 : 15, '#cbbf9f', 'center', '600'); }
  /* eigener Becher */
  const uy = H - 26 - eh, nm = mi >= 0 ? nW(s, mi) : 0, hd = mi >= 0 && Array.isArray(s.hands[x.me]) ? s.hands[x.me] : null, mine = !x.over && !s.done && !zeig && mi >= 0 && s.cur === mi && nm > 0;
  if (mi >= 0) { const dy = uy + 46, sz = Q ? 38 : 42, sp = sz * 1.42;
    if (Q) schild(x, { x: 32, y: dy - 25, w: 186, h: 50 }, { name: x.nm(x.me), i: mi, on: mine, out: !nm, sub: nm ? nm + ' WÜRFEL' : 'RAUS' });
    if (hd) hd.forEach((v, j) => { const u = cl((age - 160 - j * 70) / 760), hit = zeig && (v === '1' || +v === F), an = hit && lauf++ < hell, dx = W / 2 + (j - (hd.length - 1) / 2) * sp + (Q ? 0 : 18); wurf(+v, dx - (1 - EO(u)) * 46, dy - (an ? 6 : 0), sz, { u, seed: j + 1 + s.rd, col: an ? '#e8c765' : undefined }); });
    const cx = Q ? W / 2 - sp * 3.6 : 40, cu = cl(age / 620); if (nm && !Q) { ctx.save(); ctx.translate(cx + (1 - EO(cu)) * 120, dy - Math.sin(cu * Math.PI) * 30); ctx.rotate(-.28 - (1 - cu) * .6); blit(becher(46), -30, -30, 60, 64); ctx.restore(); }
    if (!nm && !s.done) T('Du bist raus. Zuschauen ist auch schön.', W / 2, dy + 6, 14, '#cbbf9f', 'center', '600'); }
  if (fertig && !s.done) { const l = s.show.l, wahr = s.show.n >= s.bid[0]; L3.text(wahr ? 'Stimmt genau.' : 'Gelogen!', W / 2, uy + 116, 30); T((l === mi ? 'Du verlierst' : String(x.nm(s.order[l])) + ' verliert') + ' einen Würfel', W / 2, uy + 152, Q ? 19 : 16, '#e8ddc0', 'center', '600'); }
  else if (mine) { const tot = alleW(s), key = s.rd + ':' + (s.bid ? s.bid.join('x') : '-');
    if (BA.k !== key) { BA.k = key; const own = f => hd ? hd.filter(v => v === '1' || +v === f).length : 0; let best = 2, bs = -1e9; for (let f = 2; f <= 6; f++) { const v = own(f) * 2 - minQ(s.bid, f) * 1.5; if (minQ(s.bid, f) <= tot && v > bs) { bs = v; best = f; } } BA.f = best; BA.q = minQ(s.bid, best); K.beep(520, 780, .09, 'sine', .04); }
    const lo = minQ(s.bid, BA.f), geht = lo <= tot; BA.q = Math.max(Math.min(BA.q, tot), Math.min(lo, tot)); const yA = uy + (Q ? 108 : 112), yB = Q ? yA : uy + 178, xs = Q ? W / 2 - 170 : W / 2, xf = Q ? W / 2 + 140 : W / 2, fs = Q ? 54 : 62;
    knopf('−', xs - 82, yA, 56, 50, () => { BA.q = Math.max(lo, BA.q - 1); }, { size: 26, off: BA.q <= lo }); knopf('+', xs + 82, yA, 56, 50, () => { BA.q = Math.min(tot, BA.q + 1); }, { size: 24, off: BA.q >= tot });
    L3.text(String(BA.q), xs, yA - 3, 36); T('ANZAHL', xs, yA + 27, 11, '#a99f8b', 'center', '700');
    for (let f = 2; f <= 6; f++) { const fx = xf + (f - 4) * (fs + 8), w = BA.f === f, zu = minQ(s.bid, f) > tot; knopf('', fx, yB, fs, 54, () => { BA.f = f; }, { col: w ? 'gold' : '#3a3226', off: zu }); wurf(f, fx, yB - 3, 25); }
    const yC = uy + (Q ? 176 : 250), bw = Q ? 210 : Math.min(180, W / 2 - 32);
    knopf('Lüge!', W / 2 - bw / 2 - 6, yC, bw, 56, () => x.act({ k: 'lie' }), { col: 'rubin', size: 20, off: !s.bid }); knopf('Bieten: ' + BA.q + ' × ' + BA.f, W / 2 + bw / 2 + 6, yC, bw, 56, () => x.act({ k: 'bid', q: BA.q, f: BA.f }), { primary: true, size: 18, off: !geht }); }
  else if (!s.done && !zeig) zeile(String(x.nm(s.order[s.cur])) + ' überlegt …', W / 2, uy + 126, false);
  jubel(BA, s, W, mm);
}

/* ---------------- Fünf Würfel ---------------- */
const KAT = ['Einser', 'Zweier', 'Dreier', 'Vierer', 'Fünfer', 'Sechser', 'Dreierpasch', 'Viererpasch', 'Volles Haus', 'Kleine Straße', 'Große Straße', 'Fünfling', 'Chance'];
const wert = (d, c) => { const n = [0, 0, 0, 0, 0, 0, 0]; let sum = 0; for (const v of d) { n[v]++; sum += v; } if (c < 6) return n[c + 1] * (c + 1);
  const mx = Math.max(n[1], n[2], n[3], n[4], n[5], n[6]); let l = 0, best = 0; for (let v = 1; v <= 6; v++) { l = n[v] ? l + 1 : 0; if (l > best) best = l; }
  return c === 6 ? (mx >= 3 ? sum : 0) : c === 7 ? (mx >= 4 ? sum : 0) : c === 8 ? (mx === 3 && n.includes(2) ? 25 : 0) : c === 9 ? (best >= 4 ? 30 : 0) : c === 10 ? (best >= 5 ? 40 : 0) : c === 11 ? (mx === 5 ? 50 : 0) : sum; };
const oben = b => { let s = 0; for (let i = 0; i < 6; i++) if (b[i] > 0) s += b[i]; return s; }, bonus = b => oben(b) >= 63 ? 35 : 0, summe = b => b.reduce((a, v) => a + (v > 0 ? v : 0), 0) + bonus(b), voll = b => b.filter(v => v >= 0).length;
const okWu = s => { if (!isObj(s) || !okIds(s.order, 2, 6)) return false; const n = s.order.length;
  return int(s.cur, 0, n - 1) && Array.isArray(s.d) && s.d.length === 5 && s.d.every(v => int(v, 0, 6)) && int(s.r, 0, 3) && (s.r === 0 || s.d.every(v => v > 0)) && int(s.h, 0, 31) && int(s.n, 0, 9999) && (s.max === 13 || s.max === 6) && typeof s.done === 'boolean' &&
    Array.isArray(s.b) && s.b.length === n && s.b.every(b => Array.isArray(b) && b.length === 13 && b.every(v => int(v, -1, 50))) && int(s.lp, -1, n - 1) && int(s.lc, -1, 12); };
const PAR = [2, 5, 8, 12, 16, 20, 22, 14, 21, 26, 28, 12, 22];
const beste = (d, b) => { let c = -1, v = -1e9; for (let i = 0; i < 13; i++) if (b[i] < 0) { const w = wert(d, i), q = w - PAR[i] + (i < 6 && w >= 3 * (i + 1) ? 5 : 0); if (q > v) { v = q; c = i; } } return [c, v]; };
const WA = { n: -1, t: 0, hold: 0, u: [0, 0, 0, 0, 0], view: -1, cur: -1, ct: 0, ck: '', done: false };
MP.add({ id: 'wuerfel', title: 'Fünf Würfel', desc: 'Drei Würfe, dreizehn Felder und die Hoffnung auf den Fünfling.', min: 2, max: 6, solo: 3,
  modes: [{ id: 'short', name: 'Kurz', desc: '6 Runden, freie Wahl aus allen 13 Feldern.' }, { id: 'full', name: 'Voll', desc: '13 Runden, jedes Feld wird genau einmal gefüllt.' }],
  init: (pl, cfg) => ({ order: pl.map(p => p.id), cur: 0, d: [0, 0, 0, 0, 0], h: 0, r: 0, n: 0, max: cfg && cfg.mode === 'full' ? 13 : 6, b: pl.map(() => Array(13).fill(-1)), lp: -1, lc: -1, done: false }),
  turn: s => !okWu(s) || s.done ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okWu(s) || typeof pid !== 'string' || !isObj(a) || s.done || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    if (a.k === 'roll') { if (!int(a.h, 0, 31) || s.r >= 3 || (s.r === 0 ? a.h !== 0 : a.h === 31)) return false; for (let i = 0; i < 5; i++) if (!(a.h >> i & 1)) s.d[i] = d6(); s.h = a.h; s.r++; s.n++; return true; }
    if (a.k === 'set') { if (!int(a.c, 0, 12) || s.r < 1 || s.b[s.cur][a.c] >= 0 || voll(s.b[s.cur]) >= s.max) return false; s.b[s.cur][a.c] = wert(s.d, a.c); s.lp = s.cur; s.lc = a.c; s.r = 0; s.h = 0; s.n++; s.cur = (s.cur + 1) % s.order.length; if (s.b.every(b => voll(b) >= s.max)) s.done = true; return true; }
    return false; },
  bot(s, pid) {
    if (!okWu(s)) return null; const b = s.b[s.order.indexOf(pid)]; if (!b) return null; if (s.r === 0) return { k: 'roll', h: 0, bt: BOT };
    const jetzt = beste(s.d, b); if (s.r >= 3) return { k: 'set', c: jetzt[0], bt: BOT };
    let bm = 31, bv = jetzt[1] + .5; const seen = new Set(), t = [0, 0, 0, 0, 0];
    for (let m = 0; m < 31; m++) { const key = s.d.filter((_, i) => m >> i & 1).sort().join(''); if (seen.has(key)) continue; seen.add(key); let sum = 0; for (let k = 0; k < 14; k++) { for (let i = 0; i < 5; i++) t[i] = m >> i & 1 ? s.d[i] : d6(); sum += beste(t, b)[1]; } if (sum / 14 > bv) { bv = sum / 14; bm = m; } }
    return bm === 31 ? { k: 'set', c: jetzt[0], bt: BOT } : { k: 'roll', h: bm, bt: BOT }; },
  result(s) { if (!okWu(s) || !s.done) return null; const p = s.b.map(summe), mx = Math.max(...p), w = s.order.filter((_, i) => p[i] === mx), sort = s.order.map((_, i) => i).sort((a, b) => p[b] - p[a]);
    return { winner: w.length === 1 ? w[0] : null, winners: w.map(id => ({ id, pts: mx })), pts: mx, lines: sort.slice(0, 6).map((i, k) => (k + 1) + '. Platz: ' + p[i] + ' Punkte') }; },
  draw(x) { if (!okWu(x.s)) throw new Error('bad state'); R(() => drawWu(x)); } });
function feld(x, i, c, X, Y, w, h, o) { /* ein Feld des Wertungsblatts; frisch gefüllte Felder klappen um und zählen hoch */
  const s = x.s, v = s.b[i][c], neu = s.lp === i && s.lc === c, a = neu && !RM() ? cl((x.now - WA.ct) / 420) : 1, ky = a < 1 ? Math.max(.06, Math.abs(Math.cos(a * Math.PI))) : 1;
  const da = v >= 0 && (a >= .5), frei = v < 0 && o.frei; ctx.save(); ctx.translate(X + w / 2, Y + h / 2); ctx.scale(1, ky);
  blit(spr('wf' + (da ? neu ? 2 : 1 : frei ? 3 : 0), w, h, g => { const q = g.createLinearGradient(0, 0, 0, h); const col = da ? (neu ? ['#fbeec2', '#dcc078'] : ['#f1e8d2', '#d3c6a6']) : frei ? ['rgba(212,175,55,.34)', 'rgba(156,122,36,.2)'] : ['rgba(0,0,0,.34)', 'rgba(0,0,0,.2)']; q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); g.fillStyle = q; rrp(g, 1, 1, w - 2, h - 2, 7); g.fill(); g.strokeStyle = frei ? 'rgba(246,227,161,.75)' : da ? 'rgba(255,255,255,.5)' : 'rgba(212,175,55,.2)'; g.lineWidth = 1; rrp(g, 1.5, 1.5, w - 3, h - 3, 7); g.stroke(); }), -w / 2, -h / 2, w, h);
  const fs = Math.min(18, h * .5); if (o.label) T(KAT[c], -w / 2 + 11, 5, 14, da ? '#2a2114' : '#e8ddc0', 'left', '600'); const tx = o.label ? w / 2 - 12 : 0, al = o.label ? 'right' : 'center';
  if (da) T(String(neu ? Math.round(v * EO((x.now - WA.ct - 200) / 500)) : v), tx, fs * .36, fs, v ? '#1a1408' : '#94876a', al, '700'); else if (o.poss != null) T(String(o.poss), tx, fs * .36, fs, o.poss ? '#f6e3a1' : '#8f8571', al, o.frei ? '700' : '500');
  ctx.restore(); if (frei && o.fn) K.addBtn(X, Y, w, h, o.fn, K.btnFx(X + w / 2, Y + h / 2, w, h)); }
function drawWu(x) {
  const { W, H, s, now } = x, Q = quer(x), n = s.order.length, mi = s.order.indexOf(x.me), mine = !x.over && !s.done && s.cur === mi, rd = RM();
  if (WA.n !== s.n) { const ck = s.lp + ':' + s.lc + ':' + s.b.reduce((a, b) => a + voll(b), 0); if (s.r > 0) { WA.t = now; WA.hold = s.h; klack(5 - [0, 1, 2, 3, 4].filter(i => s.h >> i & 1).length); } else { WA.hold = 0; WA.view = -1; } if (ck !== WA.ck && s.lc >= 0) { WA.ct = now; const v = s.b[s.lp][s.lc]; K.beep(v ? 520 : 240, v ? 820 : 150, .12, 'triangle', .05); if (v >= 40) K.fx.burst(W / 2, H * .4, { n: 30, speed: 240, life: 1000 }); } WA.ck = ck; WA.n = s.n; }
  L3.stage({ mat: 'walnut', x: 6, y: 58, w: W - 12, h: H - 76, r: 24 });
  const wahl = c => () => x.act({ k: 'set', c }), pt = s.r > 0 ? KAT.map((_, c) => wert(s.d, c)) : null; let tx, ty, tw, th;
  if (!Q) { const pw = (W - 40) / Math.min(3, n), rows = Math.ceil(n / 3), view = WA.view >= 0 && WA.view < n ? WA.view : mine || mi < 0 ? s.cur : s.cur;
    s.order.forEach((id, i) => { const r = i / 3 | 0, inR = Math.min(3, n - r * 3), px = W / 2 + (i % 3 - inR / 2) * pw + 3, py = 74 + r * 45; schild(x, { x: px, y: py, w: pw - 6, h: 39 }, { name: x.nm(id), i, on: !s.done && s.cur === i, sub: summe(s.b[i]) + ' PUNKTE', view: view === i }); x.hot(px, py, pw - 6, 44, () => { WA.view = i; }); });
    const y0 = 74 + rows * 45 + 8, h = Math.min(45, (H - 26 - 250 - y0) / 7.6), w = (W - 48) / 2, b = s.b[view], cu = view === s.cur && pt;
    for (let c = 0; c < 13; c++) { const l = c < 6; feld(x, view, c, l ? 21 : 27 + w, y0 + (l ? c : c - 6) * h, w, h - 4, { label: 1, poss: cu ? pt[c] : null, frei: mine && view === mi && s.r > 0, fn: wahl(c) }); }
    const by = y0 + 6 * h; T('Bonus ab 63', 32, by + h * .5 + 2, 13, '#d8cdb2', 'left', '600'); T(bonus(b) ? '+35' : oben(b) + ' / 63', 21 + w - 12, by + h * .5 + 2, 15, bonus(b) ? '#f6e3a1' : '#cbbf9f', 'right', '700');
    T(String(x.nm(s.order[view])) + ': ' + K.fx.count('wu' + view, summe(b)) + ' Punkte', W / 2, y0 + 7 * h + 15, 15, '#f6e3a1', 'center', '700'); tx = 20; tw = W - 40; ty = y0 + 7 * h + 26; th = H - 34 - 70 - ty; }
  else { const lw = 118, cw = Math.min(92, (W * .6 - 40 - lw) / n), x0 = 30, y0 = 74, h = (H - 26 - y0 - 46) / 15.2;
    s.order.forEach((id, i) => { const X = x0 + lw + i * cw; let nm = String(x.nm(id)).replace(/^Bot /, ''); const mx = Math.floor(cw / 8.6); if (nm.length > mx) nm = nm.slice(0, mx - 1) + '…'; const on = !s.done && s.cur === i; if (on) { ctx.fillStyle = 'rgba(212,175,55,.16)'; rrp(ctx, X, y0, cw - 3, 28 + h * 15.1, 9); ctx.fill(); } T(nm, X + cw / 2 - 1, y0 + 19, 13, on ? '#f6e3a1' : '#d8cdb2', 'center', '700'); });
    for (let c = 0; c < 13; c++) { const Y = y0 + 28 + (c + (c > 5 ? 1 : 0)) * h; T(KAT[c], x0 + 4, Y + h * .5 + 4, 13.5, '#e8ddc0', 'left', '600'); s.order.forEach((_, i) => feld(x, i, c, x0 + lw + i * cw, Y, cw - 3, h - 3, { poss: i === s.cur && pt ? pt[c] : null, frei: mine && i === mi && s.r > 0, fn: wahl(c) })); }
    const Yb = y0 + 28 + 6 * h, Ys = y0 + 28 + 14 * h; T('Bonus ab 63', x0 + 4, Yb + h * .5 + 4, 12.5, '#b8ab8c', 'left', '600'); T('Summe', x0 + 4, Ys + h * .5 + 6, 16, '#f6e3a1', 'left', '700');
    s.b.forEach((b, i) => { const X = x0 + lw + (i + .5) * cw - 1; T(bonus(b) ? '+35' : String(oben(b)), X, Yb + h * .5 + 4, 13, bonus(b) ? '#f6e3a1' : '#b8ab8c', 'center', '600'); T(String(K.fx.count('wu' + i, summe(b))), X, Ys + h * .5 + 6, 18, '#f6e3a1', 'center', '700'); });
    tx = Math.max(x0 + lw + n * cw + 18, W * .6); tw = W - tx - 28; ty = 90; th = H - 34 - 150 - ty; }
  /* Würfelschale mit Messingschiene */
  blit(spr('schale', tw + 20, th + 24, g => { g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = '#1a1006'; rrp(g, 10, 8, tw, th, 18); g.fill(); g.restore(); const q = g.createRadialGradient(10 + tw / 2, th * .35, 0, 10 + tw / 2, th * .4, tw * .7); q.addColorStop(0, '#6e1a2b'); q.addColorStop(1, '#2e0811'); g.fillStyle = q; rrp(g, 16, 14, tw - 12, th - 12, 13); g.fill(); g.strokeStyle = 'rgba(246,227,161,.5)'; g.lineWidth = 1.2; rrp(g, 10.5, 8.5, tw - 1, th - 1, 18); g.stroke();
    const ry = 8 + th - 44, m = g.createLinearGradient(0, ry, 0, ry + 30); [[0, '#6b4d14'], [.2, '#fff1c0'], [.5, '#c9a24a'], [1, '#5e4510']].forEach(p => m.addColorStop(p[0], p[1])); g.fillStyle = m; rrp(g, 26, ry, tw - 32, 30, 9); g.fill(); g.fillStyle = 'rgba(30,18,4,.55)'; rrp(g, 32, ry + 7, tw - 44, 16, 7); g.fill(); }), tx - 10, ty - 8, tw + 20, th + 24);
  const sp = Math.min(76, (tw - 40) / 5), sz = Math.min(44, sp * .62), dyA = ty + (th - 44) * .52, dyB = ty + th - 38, age = rd ? 1e9 : now - WA.t, halt = mine && s.r > 0 && s.r < 3 && age > 700;
  if (s.r > 0) for (let i = 0; i < 5; i++) { const h = WA.hold >> i & 1, ziel = h ? 1 : 0; WA.u[i] += (ziel - WA.u[i]) * (rd ? 1 : .22); if (Math.abs(ziel - WA.u[i]) < .004) WA.u[i] = ziel;
      const rollt = !(s.h >> i & 1), u = rollt ? cl(age / (620 + i * 90)) : 1, cx = tx + tw / 2 + (i - 2) * sp + (1 - EO(u)) * 70, cy = dyA + (dyB - dyA) * WA.u[i] + (u < 1 ? 0 : (i % 2 ? 4 : -4) * (1 - WA.u[i])); wurf(s.d[i], cx, cy, sz * (1 - .16 * WA.u[i]), { u, seed: i + 1 + s.n % 7 });
      if (halt) x.hot(tx + tw / 2 + (i - 2) * sp - sp / 2, ty + 4, sp, th - 6, () => { WA.hold ^= 1 << i; K.beep(h ? 420 : 560, h ? 320 : 700, .05, 'triangle', .04); }); }
  else T(mine ? 'Neuer Zug, neues Glück' : String(x.nm(s.order[s.cur])) + ' greift zum Becher', tx + tw / 2, dyA + 4, 15, '#e0c9b4', 'center', '600');
  const kx = tx + tw / 2, ky = Q ? ty + th + 54 : H - 26 - 40, rest = 3 - s.r;
  if (mine && rest > 0) knopf(s.r === 0 ? 'Würfeln' : 'Nochmal (' + rest + ' übrig)', kx, ky, Math.min(tw, 260), 54, () => { if (s.r && now - WA.t < 650 && !rd) return; WA.view = -1; x.act({ k: 'roll', h: s.r ? WA.hold : 0 }); }, { primary: true, size: 19, off: s.r > 0 && WA.hold === 31 });
  else if (!s.done) zeile(mine ? 'Wähl ein Feld' : String(x.nm(s.order[s.cur])) + ' ist dran', kx, ky, mine);
  if (Q && mine && s.r > 0 && rest > 0) T('Würfel antippen = halten, Feld antippen = eintragen', kx, ky + 46, 12.5, '#cbbf9f', 'center', '500');
  jubel(WA, s, W, H * .4);
}

/* ---------------- Leiterspiel ---------------- */
const LEI = { 4: 25, 9: 31, 20: 42, 28: 50, 36: 56, 51: 72, 63: 81, 71: 91 }, SCH = { 22: 2, 47: 14, 62: 43, 84: 57, 87: 53, 95: 75, 99: 78 };
const ziel = n => LEI[n] || SCH[n] || 0, feldXY = n => { const r = (n - 1) / 10 | 0, c = (n - 1) % 10; return [r % 2 ? 9 - c : c, 9 - r]; };
const zugZu = (f, d) => f + d > 100 ? 200 - f - d : f + d; // exakt auf die 100, sonst zurückprallen
const okLe = s => { if (!isObj(s) || !okIds(s.order, 2, 6)) return false; const n = s.order.length, m = s.mv;
  return int(s.cur, 0, n - 1) && Array.isArray(s.pos) && s.pos.length === n && s.pos.every(v => int(v, 0, 100)) && int(s.n, 0, 99999) && (s.ph === 'roll' || s.ph === 'go') && int(s.win, -1, n - 1) && okTw(s) &&
    (m === null ? s.ph === 'roll' : isObj(m) && int(m.p, 0, n - 1) && int(m.f, 0, 99) && int(m.d, 1, 6) && int(m.v, 1, 100) && int(m.t, 1, 100)); };
const LA = { n: -1, t: 0, seen: -1, snd: -1, done: false, slid: 0 };
const zeitL = m => 640 + m.d * 190 + (m.v !== m.t ? 860 : 120);
MP.add({ id: 'leiter', title: 'Leiterspiel', desc: 'Leitern rauf, Schlangen runter. Können hilft hier nicht.', min: 2, max: 6, solo: 4,
  init: pl => ({ order: pl.map(p => p.id), pos: pl.map(() => 0), cur: K.rnd(pl.length), ph: 'roll', mv: null, n: 0, win: -1 }),
  turn: s => !okLe(s) || s.win >= 0 || s.ph !== 'roll' ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okLe(s) || typeof pid !== 'string' || !isObj(a) || a.k !== 'roll' || a.h !== undefined || s.win >= 0 || s.ph !== 'roll' || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    const d = d6(), f = s.pos[s.cur], v = zugZu(f, d), t = ziel(v) || v; s.mv = { p: s.cur, f, d, v, t }; s.pos[s.cur] = t; s.n++; s.ph = 'go'; delete s.tw; return true; },
  bot: (s, pid) => okLe(s) && s.order.includes(pid) ? { k: 'roll', bt: BOT } : null,
  tick(s, t) { if (!okLe(s) || s.ph !== 'go' || s.win >= 0 || !warte(s, t, zeitL(s.mv))) return false; s.ph = 'roll'; if (s.pos[s.cur] === 100) s.win = s.cur; else if (s.mv.d !== 6) s.cur = (s.cur + 1) % s.order.length; return true; },
  result(s) { if (!okLe(s) || s.win < 0) return null; const so = s.order.map((_, i) => i).filter(i => i !== s.win).sort((a, b) => s.pos[b] - s.pos[a]);
    return { winner: s.order[s.win], pts: 100 + (s.order.length - 1) * 40, lines: ['Ziel nach ' + s.n + ' Würfen aller Spieler', ...so.slice(0, 5).map((i, k) => (k + 2) + '. Platz: Feld ' + s.pos[i])] }; },
  draw(x) { if (!okLe(x.s)) throw new Error('bad state'); R(() => drawLe(x)); },
  key(x, e) { if ((e.key === ' ' || e.key === 'Enter') && okLe(x.s) && x.s.ph === 'roll' && x.s.order[x.s.cur] === x.me) x.act({ k: 'roll' }); } });
/* Schlange: Punkt auf der geschwungenen Bahn (u 0 Kopf … 1 Schwanz), Einheit Felder */
const bahn = (a, b, u) => { const [x0, y0] = feldXY(a), [x1, y1] = feldXY(b), dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), w = Math.sin(u * Math.PI * Math.max(2, Math.round(l))) * .2 * Math.sin(Math.min(1, u * 1.15) * Math.PI); return [x0 + .5 + dx * u - dy / l * w, y0 + .5 + dy * u + dx / l * w]; };
const SFA = ['smaragd', 'rubin', 'amethyst', 'tuerkis', 'bernstein', 'saphir', 'rubin'];
const brettL = (cs, pad) => spr('leiter', cs * 10 + pad * 2, cs * 10 + pad * 2, g => { g.translate(pad, pad);
  for (let n = 1; n <= 100; n++) { const [c, r] = feldXY(n), X = c * cs, Y = r * cs, hl = (c + r) % 2, q = g.createLinearGradient(X, Y, X + cs, Y + cs), z = n === 100; q.addColorStop(0, z ? '#fff1c0' : hl ? '#f3ead4' : '#5d3d24'); q.addColorStop(1, z ? '#c9a24a' : hl ? '#d6c9a8' : '#3f2714'); g.fillStyle = q; rrp(g, X + 1, Y + 1, cs - 2, cs - 2, cs * .1); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X + 3, Y + 1.8); g.lineTo(X + cs - 3, Y + 1.8); g.stroke(); g.fillStyle = z ? '#5a4210' : hl ? '#6b5836' : '#d9c79c'; g.font = `600 ${Math.max(9, cs * .24)}px ${K.FONT}`; g.textAlign = 'left'; g.fillText(String(n), X + cs * .1, Y + cs * .3); }
  const kreis = (cx, cy, r, col) => { const q = g.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r); q.addColorStop(0, sh(col, 1.6)); q.addColorStop(.5, sh(col, 1)); q.addColorStop(1, sh(col, .5)); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); };
  for (const k of Object.keys(LEI)) { const [a, b] = feldXY(+k), [c, d] = feldXY(LEI[k]), x0 = (a + .5) * cs, y0 = (b + .5) * cs, x1 = (c + .5) * cs, y1 = (d + .5) * cs, l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * cs * .17, ny = (x1 - x0) / l * cs * .17, lw = cs * .085; g.lineCap = 'round';
    const strich = (ax, ay, bx, by, w, col, dx = 0, dy = 0) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(ax + dx, ay + dy); g.lineTo(bx + dx, by + dy); g.stroke(); };
    for (const p of [0, 1]) { const st = p ? 0 : cs * .07, S = 'rgba(0,0,0,.45)', m = Math.max(3, Math.round(l / (cs * .4))); for (let i = 1; i < m; i++) { const u = i / m, X = x0 + (x1 - x0) * u, Y = y0 + (y1 - y0) * u; strich(X - nx, Y - ny, X + nx, Y + ny, lw * .9, p ? '#b58a2c' : S, st, st); if (p) strich(X - nx, Y - ny - 1, X + nx, Y + ny - 1, lw * .3, '#fbe9b4'); }
      for (const q of [-1, 1]) { strich(x0 + nx * q, y0 + ny * q, x1 + nx * q, y1 + ny * q, lw * 1.15, p ? '#a87d24' : S, st, st); if (p) strich(x0 + nx * q - 1, y0 + ny * q - 1, x1 + nx * q - 1, y1 + ny * q - 1, lw * .4, '#fff1c0'); } } }
  Object.keys(SCH).forEach((k, j) => { const col = SFA[j], M2 = 70; for (let i = M2; i >= 0; i--) { const u = i / M2, p = bahn(+k, SCH[k], u), r = cs * (.15 - .1 * u * u); g.fillStyle = 'rgba(0,0,0,.1)'; g.beginPath(); g.arc(p[0] * cs + cs * .06, p[1] * cs + cs * .09, r * 1.1, 0, TAU); g.fill(); }
    for (let i = M2; i >= 0; i--) { const u = i / M2, p = bahn(+k, SCH[k], u); kreis(p[0] * cs, p[1] * cs, cs * (.15 - .1 * u * u), i % 8 < 2 ? 'goldL' : col); }
    const h = bahn(+k, SCH[k], 0), hx = h[0] * cs, hy = h[1] * cs, r = cs * .23; kreis(hx, hy, r, col); for (const q of [-1, 1]) { g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(hx + q * r * .42, hy - r * .22, r * .3, 0, TAU); g.fill(); g.fillStyle = '#0b0a09'; g.beginPath(); g.arc(hx + q * r * .36, hy - r * .16, r * .15, 0, TAU); g.fill(); }
    g.strokeStyle = '#0b0a09'; g.lineWidth = Math.max(1, r * .12); g.beginPath(); g.arc(hx, hy + r * .2, r * .4, .15 * Math.PI, .85 * Math.PI); g.stroke(); }); });
const figur = (i, r) => spr('fig' + i, r * 2.6, r * 3.6, (g, w, h) => { const cx = w / 2, b = h - r * .55, q = g.createLinearGradient(cx - r, 0, cx + r, 0), c = PC[i]; g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(cx + r * .12, b + r * .12, r * 1.02, r * .38, 0, 0, TAU); g.fill();
  q.addColorStop(0, sh(c, .5)); q.addColorStop(.3, sh(c, 1.35)); q.addColorStop(.6, sh(c, .95)); q.addColorStop(1, sh(c, .38)); g.fillStyle = q; g.beginPath(); g.ellipse(cx, b, r * .92, r * .34, 0, 0, Math.PI); g.lineTo(cx - r * .92, b - r * .18); g.quadraticCurveTo(cx - r * .3, b - r * .5, cx - r * .28, b - r * 1.7); g.lineTo(cx + r * .28, b - r * 1.7); g.quadraticCurveTo(cx + r * .3, b - r * .5, cx + r * .92, b - r * .18); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, b - r * .18, r * .92, r * .3, 0, Math.PI * .1, Math.PI * .9); g.stroke();
  L3.sphere(cx, b - r * 2, r * .62, c, { shadow: false }); });
function ortL(s, now, i) { /* Ort der Figur i in Feldern: hüpft Feld für Feld, klettert oder rutscht danach */
  const m = s.mv, xy = n => n < 1 ? [-.12 + (i % 3) * .36, 10.32] : feldXY(n).map(v => v + .5); if (!m || m.p !== i || RM() || s.ph !== 'go') return [...xy(s.pos[i]), 0, false];
  const a = now - LA.t - 620; if (a < 0) return [...xy(m.f), 0, true]; const k = Math.floor(a / 190);
  if (k < m.d) { const u = a / 190 - k, p = xy(zugZu(m.f, k)), q = xy(zugZu(m.f, k + 1)); if (LA.snd !== k) { LA.snd = k; K.beep(420 + k * 45, 560 + k * 45, .05, 'triangle', .045); } return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, Math.sin(u * Math.PI) * .55, true]; }
  if (m.v === m.t) return [...xy(m.t), 0, true]; const u = cl((a - m.d * 190 - 60) / 740), e = u * u * (3 - 2 * u);
  if (!LA.slid) { LA.slid = 1; if (m.t > m.v) K.beep(420, 1250, .6, 'triangle', .05); else K.beep(900, 130, .65, 'sine', .07); }
  if (m.t < m.v) return [...bahn(m.v, m.t, e), 0, true]; const p = xy(m.v), q = xy(m.t); return [p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e, Math.abs(Math.sin(e * Math.PI * 5)) * .14, true]; }
function drawLe(x) {
  const { W, H, s, now } = x, Q = quer(x), n = s.order.length, mi = s.order.indexOf(x.me), mine = !x.over && s.win < 0 && s.ph === 'roll' && s.cur === mi, rd = RM(), rows = Q ? 0 : Math.ceil(n / 3), pad = Q ? 16 : 11;
  if (LA.n !== s.n) { LA.n = s.n; LA.t = now; LA.snd = -1; LA.slid = 0; if (s.mv) klack(3); }
  const o0 = Q ? 64 : 66 + rows * 46, cs = Math.min((W - 14 - 2 * pad) / 10, (H - o0 - (Q ? 34 : 178)) / 10.7), bw = cs * 10, oy = o0 + (Q ? 0 : Math.max(0, Math.min(40, (H - o0 - bw - 2 * pad - 190) / 3))), x0 = (W - bw) / 2, y0 = oy + pad;
  L3.stage({ mat: 'walnut', x: x0 - pad, y: y0 - pad, w: bw + 2 * pad, h: bw + 2 * pad, r: Q ? 20 : 14 }); blit(brettL(cs, pad), x0 - pad, y0 - pad, bw + 2 * pad, bw + 2 * pad);
  s.order.forEach((id, i) => { const o = { name: x.nm(id), i, on: s.win < 0 && s.cur === i, sub: s.pos[i] ? 'FELD ' + (s.ph === 'go' && s.mv.p === i ? s.mv.f || 'START' : s.pos[i]) : 'AM START' };
    if (Q) { const l = i % 2, pw = Math.min(190, x0 - pad - 30); schild(x, { x: l ? W - pw - 14 : 14, y: 86 + (i >> 1) * 62, w: pw, h: 48 }, o); } else { const r = i / 3 | 0, inR = Math.min(3, n - r * 3), pw = (W - 16) / 3; schild(x, { x: W / 2 + (i % 3 - inR / 2) * pw + 3, y: 62 + r * 46, w: pw - 6, h: 40 }, o); } });
  const m = s.mv; if (m && s.ph === 'go' && !rd && m.v !== m.t && now - LA.t > 620 + m.d * 190) { const [c, r] = feldXY(m.v); L3.glow(x0 + (c + .5) * cs, y0 + (r + .5) * cs, cs * .9, m.t > m.v ? 'goldL' : 'rubin', .5); }
  const ort = s.order.map((_, i) => ortL(s, now, i)), rr = cs * .27, folge = s.order.map((_, i) => i).sort((a, b) => ort[a][3] - ort[b][3] || ort[a][1] - ort[b][1] || a - b);
  for (const i of folge) { const o = ort[i]; let dx = 0; if (!o[3] && s.pos[i] > 0) { const g = s.order.map((_, j) => j).filter(j => !ort[j][3] && s.pos[j] === s.pos[i]); dx = (g.indexOf(i) - (g.length - 1) / 2) * Math.min(.24, .7 / g.length); } else if (s.pos[i] === 0 && !o[3]) dx = 0;
    const px = x0 + (s.pos[i] === 0 && !o[3] ? .5 + i * .8 : o[0] + dx) * cs, py = y0 + (s.pos[i] === 0 && !o[3] ? 10.35 : o[1]) * cs, R2 = rr * (o[3] ? 1.12 : 1); if (o[2] > .02) shadowAt(px, py + cs * .22, rr, .7); blit(figur(i, Math.round(R2)), px - R2 * 1.3, py + cs * .3 - R2 * 3.05 - o[2] * cs, R2 * 2.6, R2 * 3.6); }
  /* Würfel und Knopf */
  const uy = y0 + bw + pad, bx = Q ? W - (x0 - pad) / 2 : W / 2 - 112, by = Q ? H - 210 : Math.min(H - 72, uy + 44 + (H - uy - 44) * .42), kx = Q ? bx : W / 2 + 54, ky = Q ? H - 92 : by, sz = Q ? 60 : 54;
  const tw = Q ? Math.min(150, x0 - pad - 24) : W - 40, th = 116; blit(spr('ltray', tw + 24, th + 28, g => { g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = '#7a5a1c'; rrp(g, 12, 10, tw, th, 22); g.fill(); g.restore(); const q = g.createLinearGradient(0, 10, tw, th); [[0, '#f6e3a1'], [.35, '#a8812c'], [.7, '#d8b45c'], [1, '#6b4d14']].forEach(p => q.addColorStop(p[0], p[1])); g.fillStyle = q; rrp(g, 12, 10, tw, th, 22); g.fill(); const f = g.createRadialGradient(tw * .4, th * .4, 0, tw / 2, th / 2, tw * .7); f.addColorStop(0, '#1d5a3f'); f.addColorStop(1, '#0b2419'); g.fillStyle = f; rrp(g, 18, 16, tw - 12, th - 12, 17); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; rrp(g, 19, 17, tw - 14, th - 14, 16); g.stroke(); }), (Q ? bx - tw / 2 : 20) - 12, by - 68, tw + 24, th + 28);
  if (m) wurf(m.d, bx, by, sz, { u: cl((now - LA.t) / 620), seed: s.n % 9 + 1 }); else wurf(6, bx, by, sz);
  if (mine) knopf(m && m.p === s.cur && m.d === 6 && s.n ? 'Sechs! Nochmal' : 'Würfeln', kx, ky, Q ? Math.min(190, x0 - pad - 24) : 196, 56, () => x.act({ k: 'roll' }), { primary: true, size: 19 });
  else if (s.win < 0) { const g = s.ph === 'go' && m.v !== m.t && now - LA.t > 620 + m.d * 190; T(g ? (m.t > m.v ? 'Aufwärts!' : 'Ab durch die Schlange …') : s.ph === 'go' ? (m.p === mi ? 'Du ziehst ' : 'Zieht ') + m.d : String(x.nm(s.order[s.cur])) + ' ist dran', kx, ky + 5, 15, g ? '#f6e3a1' : '#cbbf9f', 'center', '700'); }
  if (s.win >= 0 && !LA.done) { LA.done = true; K.fx.celebrate(true, W / 2, y0 + cs); } else if (s.win < 0) LA.done = false;
}

/* ---------------- Paare online ---------------- */
/* s.deck = Kartenwerte (nur beim Host, publicState leert es); s.v = öffentliche Werte: 0 verdeckt, sonst Wert+1 (offen oder gefunden) */
const okPa = s => { if (!isObj(s) || !okIds(s.order, 2, 4) || !(s.z === 24 || s.z === 30)) return false; const n = s.order.length;
  return int(s.cur, 0, n - 1) && Array.isArray(s.deck) && (s.deck.length === 0 || (s.deck.length === s.z && s.deck.every(v => int(v, 0, 14)))) && Array.isArray(s.v) && s.v.length === s.z && s.v.every(v => int(v, 0, 15)) && Array.isArray(s.own) && s.own.length === s.z && s.own.every(v => int(v, -1, n - 1)) &&
    Array.isArray(s.up) && s.up.length <= 2 && s.up.every(i => int(i, 0, s.z - 1)) && Array.isArray(s.sc) && s.sc.length === n && s.sc.every(v => int(v, 0, 15)) && (s.ph === 'pick' || s.ph === 'show') && int(s.n, 0, 99999) && typeof s.done === 'boolean' && okTw(s); };
const MEM = new WeakMap(), merk = (s, i) => { let m = MEM.get(s); if (!m) MEM.set(s, m = { t: 0, k: new Map() }); m.t++; m.k.set(i, { v: s.deck[i], t: m.t, q: s.order.map(() => Math.random()) }); };
const PA = { n: -1, at: [], was: [], own: [], ot: [], z: 0, done: false };
MP.add({ id: 'paarnet', title: 'Paare online', desc: 'Merken, aufdecken, abräumen. Wer war noch mal der Mond?', min: 2, max: 4, solo: 2,
  modes: [{ id: 'k24', name: '24 Karten', desc: 'Zwölf Paare, schnelle Runde.' }, { id: 'k30', name: '30 Karten', desc: 'Fünfzehn Paare für gute Köpfe.' }],
  init(pl, cfg) { const z = cfg && cfg.mode === 'k30' ? 30 : 24, w = M.shuffle(Array.from({ length: 15 }, (_, i) => i)).slice(0, z / 2); return { order: pl.map(p => p.id), z, deck: M.shuffle([...w, ...w]), v: Array(z).fill(0), own: Array(z).fill(-1), up: [], sc: pl.map(() => 0), cur: K.rnd(pl.length), ph: 'pick', n: 0, done: false }; },
  turn: s => !okPa(s) || s.done || s.ph !== 'pick' ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okPa(s) || s.deck.length !== s.z || typeof pid !== 'string' || !isObj(a) || a.k !== 'flip' || !int(a.i, 0, s.z - 1) || s.done || s.ph !== 'pick' || s.order[s.cur] !== pid || !botOk(pl, pid, a) || s.v[a.i] || s.up.length > 1) return false;
    s.v[a.i] = s.deck[a.i] + 1; s.up.push(a.i); s.n++; merk(s, a.i); if (s.up.length === 2) { s.ph = 'show'; delete s.tw; } return true; },
  bot(s, pid) { /* Bots merken sich nur, was offen lag, und vergessen mit der Zeit; ins Deck schauen sie nie */
    if (!okPa(s)) return null; const p = s.order.indexOf(pid), frei = []; for (let i = 0; i < s.z; i++) if (!s.v[i]) frei.push(i); if (p < 0 || !frei.length) return null;
    const m = MEM.get(s), weiss = new Map(); if (m) for (const i of frei) { const e = m.k.get(i); if (e && e.q[p] < .94 * Math.exp(-(m.t - e.t) / 26)) weiss.set(i, e.v); }
    const neu = frei.filter(i => !(m && m.k.has(i))), egal = () => M.pick(neu.length ? neu : frei);
    if (s.up.length === 1) { const v = s.v[s.up[0]] - 1; for (const [i, w] of weiss) if (w === v) return { k: 'flip', i, bt: BOT }; return { k: 'flip', i: egal(), bt: BOT }; }
    const by = new Map(); for (const [i, w] of weiss) { if (by.has(w)) return { k: 'flip', i, bt: BOT }; by.set(w, i); } return { k: 'flip', i: egal(), bt: BOT }; },
  tick(s, t) { if (!okPa(s) || s.done || s.ph !== 'show' || s.up.length !== 2) return false; const [a, b] = s.up, p = s.v[a] === s.v[b]; if (!warte(s, t, p ? 900 : 1500)) return false;
    if (p) { s.own[a] = s.own[b] = s.cur; s.sc[s.cur]++; if (s.v.every(v => v > 0)) s.done = true; } else { s.v[a] = s.v[b] = 0; s.cur = (s.cur + 1) % s.order.length; } s.up = []; s.ph = 'pick'; s.n++; return true; },
  result(s) { if (!okPa(s) || !s.done) return null; const mx = Math.max(...s.sc), w = s.order.filter((_, i) => s.sc[i] === mx), pts = 60 + mx * 20, so = s.order.map((_, i) => i).sort((a, b) => s.sc[b] - s.sc[a]);
    return { winner: w.length === 1 ? w[0] : null, winners: w.map(id => ({ id, pts })), pts, lines: so.map((i, k) => (k + 1) + '. Platz: ' + s.sc[i] + (s.sc[i] === 1 ? ' Paar' : ' Paare')) }; },
  draw(x) { if (!okPa(x.s)) throw new Error('bad state'); R(() => drawPa(x)); } });
/* 15 Motive: Edelsteine, Kugeln, Münze, Würfel und eigene Formen */
const form = (g, r, col, f) => { const q = g.createLinearGradient(-r, -r, r, r); q.addColorStop(0, sh(col, 1.55)); q.addColorStop(.5, sh(col, 1)); q.addColorStop(1, sh(col, .5)); g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = r * .25; g.shadowOffsetY = r * .14; g.fillStyle = q; g.beginPath(); f(); g.fill('evenodd'); g.restore(); g.strokeStyle = sh(col, 1.8, .7); g.lineWidth = Math.max(1, r * .05); g.stroke(); };
const gemm = (col, cut, k = 1) => (g, r) => L3.gem(0, 0, r * k, col, { cut, sparkle: false });
const MOT = [gemm('rubin', 'heart', 1.05), gemm('saphir', 'square', 1), gemm('smaragd', 'hex'), gemm('tuerkis', 'diamond', .9), gemm('amethyst', 'tri', 1.05), (g, r) => L3.coin(0, -r * .08, r * .92, { label: 'L' }), (g, r) => L3.sphere(0, 0, r * .9, 'perle'), (g, r) => K.fx.die3d(g, 0, 0, r * 1.15, { value: 5 }),
  (g, r) => form(g, r, 'gold', () => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r * 1.05; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }),
  (g, r) => form(g, r, '#b9c4d6', () => { g.arc(0, 0, r * .95, .35 * Math.PI, 1.65 * Math.PI); g.arc(r * .42, 0, r * .84, 1.62 * Math.PI, .38 * Math.PI, true); g.closePath(); }),
  (g, r) => { form(g, r, 'gold', () => { g.moveTo(-r * .9, r * .6); g.lineTo(-r, -r * .5); g.lineTo(-r * .45, 0); g.lineTo(0, -r * .85); g.lineTo(r * .45, 0); g.lineTo(r, -r * .5); g.lineTo(r * .9, r * .6); g.closePath(); }); [[-1, -.55, 'rubin'], [0, -.9, 'saphir'], [1, -.55, 'rubin']].forEach(q => L3.sphere(q[0] * r, q[1] * r, r * .16, q[2], { shadow: false })); },
  (g, r) => form(g, r, 'bernstein', () => { g.arc(0, -r * .5, r * .5, 0, TAU); g.moveTo(r * .2, -r * .5); g.arc(0, -r * .5, r * .2, 0, TAU); g.rect(-r * .12, 0, r * .24, r); g.rect(r * .12, r * .35, r * .34, r * .2); g.rect(r * .12, r * .74, r * .44, r * .22); }),
  (g, r) => { form(g, r, 'smaragd', () => { g.rect(-r * .06, 0, r * .12, r * .98); }); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; L3.sphere(Math.cos(a) * r * .5, Math.sin(a) * r * .5 - r * .1, r * .46, 'smaragd', { shadow: false }); } },
  (g, r) => form(g, r, 'rubin', () => { g.moveTo(-r * .75, -r); g.lineTo(r * .75, -r); g.quadraticCurveTo(r * .7, -r * .25, r * .1, 0); g.quadraticCurveTo(r * .7, r * .25, r * .75, r); g.lineTo(-r * .75, r); g.quadraticCurveTo(-r * .7, r * .25, -r * .1, 0); g.quadraticCurveTo(-r * .7, -r * .25, -r * .75, -r); }),
  (g, r) => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; L3.sphere(Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .36, 'amethyst', { shadow: false }); } L3.sphere(0, 0, r * .36, 'gold', { shadow: false }); }];
const kVorn = (v, w, h) => spr('kv' + v, w, h, g => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#fbf5e6'); q.addColorStop(1, '#d9ccac'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(156,122,36,.7)'; g.lineWidth = 1.2; rrp(g, w * .07, w * .07, w * .86, h - w * .14, w * .07); g.stroke(); g.translate(w / 2, h / 2); MOT[v](g, w * .27); });
const kRueck = (w, h) => spr('kr', w, h, g => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#3a1420'); q.addColorStop(1, '#16060b'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(212,175,55,.2)'; g.lineWidth = 1; for (let i = -h; i < w + h; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } g.strokeStyle = 'rgba(212,175,55,.85)'; g.lineWidth = 1.5; rrp(g, w * .07, w * .07, w * .86, h - w * .14, w * .07); g.stroke();
  g.fillStyle = '#1a070d'; g.beginPath(); g.arc(w / 2, h / 2, w * .25, 0, TAU); g.fill(); g.stroke(); L3.gem(w / 2, h / 2, w * .13, 'gold', { cut: 'diamond', shadow: false, sparkle: false }); });
function drawPa(x) {
  const { W, H, s, now } = x, Q = quer(x), n = s.order.length, mi = s.order.indexOf(x.me), mine = !x.over && !s.done && s.ph === 'pick' && s.cur === mi, rd = RM();
  if (PA.z !== s.z || s.n < PA.n) { PA.z = s.z; PA.at = Array(s.z).fill(-1e9); PA.ot = Array(s.z).fill(-1e9); PA.was = s.v.slice(); PA.own = s.own.slice(); PA.n = s.n; }
  if (PA.n !== s.n) { PA.n = s.n; let paar = 0; for (let i = 0; i < s.z; i++) { if (!PA.was[i] !== !s.v[i]) { PA.at[i] = now; K.beep(s.v[i] ? 520 : 360, s.v[i] ? 720 : 240, .06, 'triangle', .04); } if (PA.own[i] !== s.own[i]) { PA.ot[i] = now; paar++; } } if (paar) { K.beep(660, 990, .14, 'triangle', .05); K.beep(990, 1320, .16, 'triangle', .04, .1); } PA.vor = PA.was; PA.was = s.v.slice(); PA.own = s.own.slice(); }
  const cols = Q ? (s.z === 24 ? 8 : 10) : (s.z === 24 ? 4 : 5), rows = s.z / cols, top = Q ? 124 : n > 2 ? 170 : 122, bot = Q ? 70 : 78, aw = W - (Q ? 60 : 30), ah = H - top - bot - 24, gp = Q ? 10 : 8, w = Math.min(Q ? 104 : 96, (aw - gp * (cols - 1)) / cols, ((ah - gp * (rows - 1)) / rows) / 1.28), h = w * 1.28, bw = cols * w + (cols - 1) * gp, bh = rows * h + (rows - 1) * gp, x0 = (W - bw) / 2, y0 = top + 12 + Math.max(0, (ah - bh) / 2);
  L3.stage({ mat: 'navy', x: Math.max(4, x0 - 24), y: y0 - 22, w: Math.min(W - 8, bw + 48), h: bh + 48, r: 22 });
  const pc = Q ? n : 2, pw = Math.min(210, (W - 24) / pc), PL = s.order.map((_, i) => { const r = i / pc | 0, inR = Math.min(pc, n - r * pc); return { x: W / 2 + (i % pc - inR / 2) * pw + 4, y: (Q ? 66 : 62) + r * 47, w: pw - 8, h: Q ? 46 : 41 }; });
  s.order.forEach((id, i) => schild(x, PL[i], { name: x.nm(id), i, on: !s.done && s.cur === i, score: s.sc[i], sub: s.sc[i] === 1 ? '1 PAAR' : s.sc[i] + ' PAARE' }));
  const flug = [];
  const karte = i => { const X = x0 + (i % cols) * (w + gp), Y = y0 + (i / cols | 0) * (h + gp), u = rd ? 1 : cl((now - PA.at[i]) / 420), e = u * u * (3 - 2 * u), offen = !!s.v[i], v = offen ? s.v[i] - 1 : PA.vor && PA.vor[i] ? PA.vor[i] - 1 : 0, o = s.own[i];
    if (o >= 0) { const z = rd ? 1 : cl((now - PA.ot[i]) / 620); if (z >= 1) { ctx.globalAlpha = .3; const c = kVorn(v, w, h); ctx.save(); rrp(ctx, X, Y, w, h, w * .09); ctx.clip(); blit(c, X, Y, w, h); ctx.restore(); ctx.globalAlpha = 1; blit(kugel(o, 7), X + w - 21, Y + 3, 18.2, 19.6); return; }
      const p = PL[o], q = EO(z), S = 1 - .72 * q, tx = p.x + p.w / 2 - w * S / 2, ty = p.y + p.h / 2 - h * S / 2; ctx.save(); ctx.translate(X + (tx - X) * q, Y + (ty - Y) * q - Math.sin(z * Math.PI) * 30); ctx.scale(S, S); K.fx.card3d(ctx, 0, 0, w, h, { flip: 1, lift: 1 - z, face: c => c.drawImage(kVorn(v, w, h), 0, 0, w, h), key: 'pv' + v }); ctx.restore(); return; }
    const auf = s.up.includes(i), paar = auf && s.up.length === 2 && s.v[s.up[0]] === s.v[s.up[1]]; if (paar && !rd) { ctx.save(); ctx.globalAlpha = .5 + .5 * Math.sin(now / 90); L3.glow(X + w / 2, Y + h / 2, w * .95, 'goldL', .45); ctx.restore(); }
    K.fx.card3d(ctx, X, Y, w, h, { flip: offen ? e : 1 - e, lift: u < 1 ? Math.sin(u * Math.PI) : auf ? .35 : 0, face: c => c.drawImage(kVorn(v, w, h), 0, 0, w, h), back: c => c.drawImage(kRueck(w, h), 0, 0, w, h), key: 'pk' + v });
    if (mine && !offen) x.hot(X - gp / 2, Y - gp / 2, w + gp, h + gp, () => { if (!s.v[i]) x.act({ k: 'flip', i }); }); };
  for (let i = 0; i < s.z; i++) if (now - PA.ot[i] < 620 || now - PA.at[i] < 420) flug.push(i); else karte(i); flug.forEach(karte);
  const sy = Math.min(H - 26, y0 + bh + 74); if (!s.done) { const p2 = s.ph === 'show' && s.v[s.up[0]] === s.v[s.up[1]]; zeile(s.ph === 'show' ? (p2 ? (s.cur === mi ? 'Paar! Du darfst nochmal' : 'Paar! ' + String(x.nm(s.order[s.cur])) + ' darf nochmal') : 'Leider kein Paar') : mine ? (s.up.length ? 'Und die zweite Karte?' : 'Du bist dran') : String(x.nm(s.order[s.cur])) + ' ist dran', W / 2, sy, mine); }
  jubel(PA, s, W, y0 + bh / 2);
}
})();
