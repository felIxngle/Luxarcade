/* Dame, Mühle und Schach online (je 2 Spieler). Der Host rechnet; jede Aktion wird streng geprüft
   (Typ, Feldindex, nur der Spieler am Zug, nur gültige Züge). Bots füllen freie Plätze (Alpha-Beta mit Zeitdeckel).
   Darstellung: Nussholz- und Marmorbretter mit Messing, dicke Steine und gedrechselte Figuren als Sprites; Tippen und Ziehen. */
(() => {
'use strict';
const K = Kit, M = Mini, { T } = M, ctx = K.ctx;
const BOT = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join('');
const botOk = (pl, pid, a) => { const q = Array.isArray(pl) ? pl.find(p => p && p.id === pid) : null; return !!q && (!q.bot || a.bt === BOT); };
const okOrder = o => Array.isArray(o) && o.length === 2 && o.every(v => typeof v === 'string' && v.length > 0 && v.length < 20);
const { isObj, int, L3, TAU, R, cl, EO, EB, RM, rrp, spr, blit, plate, status, shadowAt } = MPBoard;
const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const EIO = t => { t = cl(t); return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
const CFG = { ms: 100 }; // Bedenkzeit der Bots in ms
const rnd = sd => () => (sd = sd * 16807 % 2147483647) / 2147483647;
const klack = (v = .07) => { K.beep(190, 95, .05, 'triangle', v); K.beep(620, 300, .025, 'square', v * .16); };

/* ---------------- Suche: Negamax mit Alpha-Beta, iterativ vertieft, harter Zeitdeckel ---------------- */
const STOP = { stop: 1 };
function denk(P, E, list, nz, noise) {
  const end = performance.now() + CFG.ms; let n = 0;
  const nega = (d, al, be, ply) => {
    if (!(++n & 127) && performance.now() > end) throw STOP;
    const still = d <= 0 && !(E.force && ply < 26 && E.force(P)); let best = -1e9, any = false, ms;
    if (still) { best = E.ev(P); if (best >= be || ply > 16 || !E.caps) return best; if (best > al) al = best; ms = E.caps(P); } else ms = E.gen(P);
    for (const m of ms) { const u = E.mk(P, m); if (!u) continue; any = true; const v = -nega(d - 1, -be, -al, ply + 1); E.un(P, u);
      if (v > best) best = v; if (v > al) al = v; if (al >= be) break; }
    return any || still ? best : E.none(P, ply); };
  let z = list[0]; const ord = list.map((m, i) => [m, nz[i]]);
  try { for (let d = 1; d < 40; d++) { let b = -1e9, bi = 0;
    for (let i = 0; i < ord.length; i++) { const u = E.mk(P, ord[i][0]); if (!u) continue; const v = -nega(d - 1, -1e9, -(b - noise), 1) + ord[i][1]; E.un(P, u); if (v > b) { b = v; bi = i; } }
    z = ord[bi][0]; ord.unshift(ord.splice(bi, 1)[0]); if (Math.abs(b) > 9e5 || ord.length === 1) break; } } catch (e) { if (e !== STOP) throw e; }
  return z;
}

/* ---------------- Material: Holz, Marmor, Messing, Steine ---------------- */
function holz(c, x, y, w, h, F, rn) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const q = c.createLinearGradient(x, y, x + w, y + h), o = rn() * .3; q.addColorStop(0, F[0]); q.addColorStop(.5 + o - .15, F[1]); q.addColorStop(1, F[2]); c.fillStyle = q; c.fillRect(x, y, w, h);
  for (let k = 0; k < w / 2.6; k++) { const a = x + rn() * w, s = (rn() - .5) * w * .22; c.strokeStyle = rn() < .6 ? `rgba(30,14,4,${.05 + rn() * .16})` : `rgba(255,226,180,${.03 + rn() * .08})`; c.lineWidth = .5 + rn() * 1.3; c.beginPath(); c.moveTo(a, y - 2); c.bezierCurveTo(a + s, y + h * .3, a - s, y + h * .65, a + s * .6, y + h + 2); c.stroke(); }
  c.restore(); }
function marmor(c, x, y, w, h, F, rn, dicht = 1) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const q = c.createLinearGradient(x, y, x + w, y + h); q.addColorStop(0, F[0]); q.addColorStop(1, F[1]); c.fillStyle = q; c.fillRect(x, y, w, h);
  for (let k = 0; k < 3 * dicht; k++) { const a = x + rn() * w, b = y + rn() * h, r = Math.min(w, h) * (.25 + rn() * .4), z = c.createRadialGradient(a, b, 0, a, b, r); z.addColorStop(0, F[2]); z.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = .5; c.fillStyle = z; c.fillRect(x, y, w, h); } c.globalAlpha = 1;
  for (let k = 0; k < 2.6 * dicht; k++) { let a = x + rn() * w, b = y; const dx = (rn() - .5) * w * .5; c.strokeStyle = F[3]; c.globalAlpha = .25 + rn() * .6; c.lineWidth = .4 + rn() * 1.1; c.beginPath(); c.moveTo(a, b); for (let j = 0; j < 5; j++) { const na = a + dx * .4 + (rn() - .5) * w * .18, nb = b + h / 5; c.quadraticCurveTo(a + (rn() - .5) * w * .15, b + h * .1, na, nb); a = na; b = nb; } c.stroke(); }
  c.restore(); }
const msg = (c, x0, y0, x1, y1) => { const q = c.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, '#fff1c0'); q.addColorStop(.35, '#d4af37'); q.addColorStop(.65, '#8a6a1f'); q.addColorStop(1, '#e8cd7a'); return q; };
const HOLZ = { hell: ['#e3bd86', '#cf9f63', '#b98549'], dunkel: ['#6d4024', '#55301a', '#3e2110'] };
const STEINM = { hell: ['#f3ecdc', '#d8ccb2', 'rgba(255,255,255,.55)', 'rgba(140,116,78,.55)'], dunkel: ['#3f5a4e', '#22372f', 'rgba(120,170,150,.22)', 'rgba(210,225,205,.35)'], platte: ['#f1eadb', '#cfc3a9', 'rgba(255,255,255,.6)', 'rgba(128,104,70,.5)'] };
/* 8×8-Brett mit Messingrahmen, Feldkanten und Koordinaten (statisch) */
const brett8 = (g, art, fl) => spr('b1' + art + (fl ? 1 : 0), g.bw + 2 * g.pad, g.bh + 2 * g.pad, c => { const p = g.pad, cs = g.cs, rn = rnd(art === 'sc' ? 771 : 413);
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 7; c.strokeRect(p - 3, p - 2, g.bw + 6, g.bh + 6); c.strokeStyle = msg(c, 0, 0, g.bw, g.bh); c.lineWidth = 3.4; c.strokeRect(p - 2.4, p - 2.4, g.bw + 4.8, g.bh + 4.8);
  for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) { const x = p + q * cs, y = p + r * cs, dk = (r + q) % 2;
    if (art === 'sc') marmor(c, x, y, cs, cs, dk ? STEINM.dunkel : STEINM.hell, rn); else holz(c, x, y, cs, cs, dk ? HOLZ.dunkel : HOLZ.hell, rn);
    c.fillStyle = dk ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.4)'; c.fillRect(x, y, cs, 1.1); c.fillRect(x, y, 1.1, cs); c.fillStyle = 'rgba(0,0,0,.34)'; c.fillRect(x, y + cs - 1.2, cs, 1.2); c.fillRect(x + cs - 1.2, y, 1.2, cs); }
  c.strokeStyle = 'rgba(212,175,55,.42)'; c.lineWidth = .8; for (let k = 1; k < 8; k++) { c.beginPath(); c.moveTo(p + k * cs, p); c.lineTo(p + k * cs, p + g.bh); c.moveTo(p, p + k * cs); c.lineTo(p + g.bw, p + k * cs); c.stroke(); }
  const l = c.createLinearGradient(p, p, p + g.bw, p + g.bh); l.addColorStop(0, 'rgba(255,248,225,.2)'); l.addColorStop(.45, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.3)'); c.fillStyle = l; c.fillRect(p, p, g.bw, g.bh);
  const aus = p >= 24, fs = aus ? 12 : Math.max(8, cs * .2); c.font = `700 ${fs}px ${K.FONT}`; c.textBaseline = 'middle';
  for (let k = 0; k < 8; k++) { const f = 'abcdefgh'[fl ? 7 - k : k], z = String(fl ? k + 1 : 8 - k);
    if (aus) { c.fillStyle = 'rgba(246,227,161,.72)'; c.textAlign = 'center'; c.fillText(f, p + (k + .5) * cs, p + g.bh + p * .55); c.fillText(z, p * .45, p + (k + .5) * cs); }
    else { c.fillStyle = k % 2 ? 'rgba(40,24,10,.6)' : 'rgba(255,240,205,.6)'; c.textAlign = 'right'; c.fillText(f, p + (k + 1) * cs - 3, p + g.bh - fs * .7); c.fillStyle = k % 2 ? 'rgba(255,240,205,.6)' : 'rgba(40,24,10,.6)'; c.textAlign = 'left'; c.fillText(z, p + 3, p + k * cs + fs * .8); } } });
/* Stein: 1 Elfenbein, 2 Rubin, 3 Onyx, 4 Saphir – gerillter Rand, Rillen, Goldring; Dame = zwei Steine mit Krone */
const SF = { 1: { s: ['#7a6646', '#d9c9a2', '#fffaf0', '#c4b185', '#6b5839'], t: ['#fffdf6', '#f0e5ca', '#c7b388'], r: 'rgba(110,86,48,.55)', l: 'rgba(255,255,255,.8)', m: '#a98a45' },
  2: { s: ['#2a050b', '#8d1f33', '#e06a7e', '#741627', '#24040a'], t: ['#f29aa7', '#b92b43', '#6d1424'], r: 'rgba(50,4,12,.6)', l: 'rgba(255,190,200,.45)', m: '#f0cf72' },
  3: { s: ['#000', '#25211c', '#7d7468', '#171410', '#000'], t: ['#857b6e', '#2f2b26', '#0c0b0a'], r: 'rgba(0,0,0,.8)', l: 'rgba(255,240,210,.22)', m: '#d4af37' },
  4: { s: ['#061229', '#2558ad', '#93bcf6', '#163a75', '#050f22'], t: ['#b4d1fb', '#2f6fd0', '#143568'], r: 'rgba(4,16,40,.6)', l: 'rgba(200,225,255,.5)', m: '#f0cf72' } };
const RY = .9;
function scheibe(c, cx, cy, r, th, S) { const ry = r * RY, q = c.createLinearGradient(cx - r, 0, cx + r, 0); [0, .2, .36, .72, 1].forEach((p, i) => q.addColorStop(p, S.s[i]));
  c.beginPath(); c.moveTo(cx - r, cy); c.lineTo(cx - r, cy + th); c.ellipse(cx, cy + th, r, ry, 0, PI, 0, true); c.lineTo(cx + r, cy); c.closePath(); c.fillStyle = q; c.fill(); c.beginPath(); c.ellipse(cx, cy, r, ry, 0, 0, TAU); c.fill();
  for (let k = 1; k < 24; k++) { const a = k / 24 * PI, x = cx - Math.cos(a) * r, y = cy + Math.sin(a) * ry; c.strokeStyle = k % 2 ? 'rgba(0,0,0,.26)' : 'rgba(255,255,255,.14)'; c.lineWidth = Math.max(.6, r * .035); c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + th); c.stroke(); }
  c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; c.beginPath(); c.ellipse(cx, cy + th, r - .5, ry - .5, 0, 0, PI); c.stroke();
  const o = c.createRadialGradient(cx - r * .4, cy - ry * .45, r * .05, cx, cy, r * 1.05); S.t.forEach((f, i) => o.addColorStop([0, .45, 1][i], f)); c.fillStyle = o; c.beginPath(); c.ellipse(cx, cy, r, ry, 0, 0, TAU); c.fill();
  c.strokeStyle = S.l; c.lineWidth = Math.max(.8, r * .05); c.beginPath(); c.ellipse(cx, cy, r * .965, ry * .965, 0, PI * 1.02, PI * 1.75); c.stroke();
  for (const f of [.8, .5]) { c.strokeStyle = S.r; c.lineWidth = Math.max(.8, r * .055); c.beginPath(); c.ellipse(cx, cy, r * f, ry * f, 0, 0, TAU); c.stroke(); c.strokeStyle = S.l; c.lineWidth = Math.max(.5, r * .03); c.beginPath(); c.ellipse(cx, cy + r * .045, r * f, ry * f, 0, .1 * PI, .9 * PI); c.stroke(); }
  c.strokeStyle = msg(c, cx - r, cy - r, cx + r, cy + r); c.lineWidth = Math.max(1, r * .07); c.beginPath(); c.ellipse(cx, cy, r * .66, ry * .66, 0, 0, TAU); c.stroke(); }
const stein = (v, r, kg) => spr('b1s' + v + (kg ? 'k' : ''), r * 2 + 10, r * 3.2 + 12, (c, w, h) => { const S = SF[v], th = r * .32, cx = w / 2, by = h - 6 - r * RY;
  scheibe(c, cx, by - th, r, th, S); if (kg) scheibe(c, cx, by - th * 2.05, r, th, S);
  const ty = by - th * (kg ? 2.05 : 1);
  if (kg) { const a = r * .42; c.save(); c.translate(cx, ty + r * .02); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = r * .1; c.shadowOffsetY = r * .06; c.fillStyle = msg(c, -a, -a, a, a); c.beginPath(); c.moveTo(-a, a * .62); c.lineTo(-a * 1.08, -a * .5); c.lineTo(-a * .48, a * .04); c.lineTo(0, -a * .86); c.lineTo(a * .48, a * .04); c.lineTo(a * 1.08, -a * .5); c.lineTo(a, a * .62); c.closePath(); c.fill(); c.shadowColor = 'transparent'; c.strokeStyle = 'rgba(70,46,8,.7)'; c.lineWidth = Math.max(.6, r * .035); c.stroke();
    c.fillStyle = '#fff6d6'; for (const [px, py] of [[-1.08, -.58], [0, -.94], [1.08, -.58]]) { c.beginPath(); c.arc(px * a, py * a, a * .14, 0, TAU); c.fill(); } c.restore(); }
  else { c.fillStyle = S.m; c.globalAlpha = .85; const d = r * .2; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU - PI / 2, q = k % 2 ? d * .45 : d; c.lineTo(cx + Math.cos(a) * q, ty + Math.sin(a) * q * RY); } c.closePath(); c.fill(); c.globalAlpha = 1; }
  c.save(); c.beginPath(); c.ellipse(cx, ty, r, r * RY, 0, 0, TAU); c.clip(); const hl = c.createRadialGradient(cx - r * .42, ty - r * .5, 0, cx - r * .42, ty - r * .5, r * .75); hl.addColorStop(0, 'rgba(255,255,255,.6)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = hl; c.fillRect(cx - r, ty - r, r * 2, r * 2); c.restore(); });
function steinAt(cx, cy, r, v, kg, o = {}) { const rr = Math.max(4, Math.round(r)), w = rr * 2 + 10, h = rr * 3.2 + 12, l = o.lift || 0, sc = (o.sc || 1) * r / rr, a = o.a == null ? 1 : o.a;
  if (o.shadow !== false) shadowAt(cx + r * .1 + l * .3, cy + r * .42 + l * .1, r * (1.12 + l / r * .16), a * (1 - Math.min(.6, l / r * .22)));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy + r * .16 - l); if (o.rot) ctx.rotate(o.rot); ctx.scale(sc, sc * (o.sy || 1)); blit(stein(v, rr, kg), -w / 2, -(h - 6 - rr * RY), w, h); ctx.restore(); }
/* Zugpunkte: Messingknopf fürs freie Feld, Ring fürs Schlagen */
const punkt = r => spr('b1pt', r * 3, r * 3, (c, w) => { const m = w / 2; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(m + r * .1, m + r * .22, r, 0, TAU); c.fill(); const q = c.createRadialGradient(m - r * .35, m - r * .4, 0, m, m, r); q.addColorStop(0, '#fff8dc'); q.addColorStop(.5, '#e3c063'); q.addColorStop(1, '#8a6a1f'); c.fillStyle = q; c.beginPath(); c.arc(m, m, r, 0, TAU); c.fill(); });
const zielPunkt = (px, py, cs, now, ring) => { const k = RM() ? .5 : .5 + .5 * Math.sin(now / 240), r = cs * (.13 + .02 * k);
  if (ring) { ctx.strokeStyle = `rgba(246,227,161,${.65 + .3 * k})`; ctx.lineWidth = Math.max(2.4, cs * .065); ctx.beginPath(); ctx.arc(px, py, cs * (.42 + .02 * k), 0, TAU); ctx.stroke(); } else { const rr = Math.round(cs * .15); blit(punkt(rr), px - r * 1.5, py - r * 1.5, r * 3, r * 3); } };
const feldGlanz = (x, y, cs, f, a) => { ctx.fillStyle = `rgba(${f},${a})`; ctx.fillRect(x - cs / 2, y - cs / 2, cs, cs); ctx.strokeStyle = `rgba(${f},${Math.min(1, a * 2.1)})`; ctx.lineWidth = 2; ctx.strokeRect(x - cs / 2 + 1, y - cs / 2 + 1, cs - 2, cs - 2); };

/* ---------------- Gemeinsam: Lage, Ablage, Eingabe ---------------- */
const seat = x => x.s.order.indexOf(x.me), flip = x => seat(x) === 1;
const geo8 = x => { const la = x.W > x.H * 1.15; return MPBoard.lay(x, 8, 8, { max: 62, pad: la ? 26 : 10, top: la ? 0 : 34, under: la ? 0 : 34, luft: la ? 14 : 4 }); };
const at8 = (g, fl, i) => { const r = i >> 3, c = i & 7; return [g.x0 + ((fl ? 7 - c : c) + .5) * g.cs, g.y0 + ((fl ? 7 - r : r) + .5) * g.cs]; };
const cell8 = (x, m) => { const g = geo8(x), c = Math.floor((m.x - g.x0) / g.cs), r = Math.floor((m.y - g.y0) / g.cs); return inB(r, c) ? (flip(x) ? 63 - (r * 8 + c) : r * 8 + c) : -1; };
/* Platz k in der Ablage von Spieler v: quer unter dem Schild, hoch über bzw. unter dem Brett */
function ablage(x, g, v, k, sp, row) { if (g.land) { const p = g.pl[v]; return [p.x + 16 + sp * .5 + (k % row) * sp, p.y + p.h + 28 + (k / row | 0) * (sp * 1.12)]; }
  const unten = v === Math.max(0, seat(x)); return [g.x0 - g.pad + 14 + sp * .5 + k * sp, unten ? g.y0 + g.bh + g.pad + 21 : g.y0 - g.pad - 17]; }
const leer = () => ({ n: -1, t: -1e9, sel: -1, path: [], d: null, drop: null, hov: -1, l: null, ln: -1, land: 0, done: false, prom: null });
/* Neuer Zug im Stand? Dann Animation starten; beim ersten Stand (Beitritt, Neustart) nichts nachspielen */
function neu(A, x, ziel) { const s = x.s; if (A.n === s.n && A.o === s.order) return; const erst = A.n < 0 || s.n === 0 || Math.abs(s.n - A.n) > 2, gl = A.n === s.n; A.o = s.order; if (gl) return;
  A.n = s.n; A.t = erst ? -1e9 : x.now; A.land = erst ? 9 : 0; A.sel = -1; A.path = []; A.d = null; A.prom = null; A.done = false; A.von = A.drop && A.drop.t === ziel && x.now - A.drop.at < 4000 ? A.drop : null; A.drop = null; }
/* Tippen und Ziehen; o: mine, cell, kann(x,i) = eigener ziehbarer Stein, ziel(x,i,pos) = Zug versuchen */
const EIN = {
  down(A, x, m, e, o) { A.d = null; A.tipp = false; if (!o.mine(x)) return; const i = o.cell(x, m); A.tipp = true;
    if (i >= 0 && o.kann(x, i)) { A.d = { i, x0: m.x, y0: m.y, x: m.x, y: m.y, mv: false, war: A.sel === i && A.path.length < 2, tch: !!e && e.pointerType === 'touch' }; A.sel = i; A.path = [i]; A.pk = x.now; K.beep(320, 420, .035, 'sine', .035); } },
  move(A, x, m, e, o) { A.hov = o.cell(x, m); const d = A.d; if (d) { d.x = m.x; d.y = m.y; if (Math.hypot(m.x - d.x0, m.y - d.y0) > 8) d.mv = true; } },
  up(A, x, m, e, o) { const d = A.d, tp = A.tipp; A.d = null; A.tipp = false; if (!tp || !o.mine(x)) return; const i = o.cell(x, m);
    if (d) { if (d.mv) { if (i >= 0 && i !== d.i) { if (!o.ziel(x, i, { x: m.x, y: m.y - (d.tch ? 22 : 0) })) K.beep(170, 120, .07, 'sine', .04); } } else if (d.war) A.sel = -1; }
    else if (A.sel >= 0 && (i < 0 || !o.ziel(x, i, null))) { A.sel = -1; A.path = []; } } };
const zieht = x => String(x.nm(x.s.order[x.s.cur]));
const jubel = (A, s, g) => { if (s.end && !A.done) { A.done = true; if (s.w >= 0) K.fx.burst(g.W / 2, g.y0 + g.bh / 2, { n: 34, speed: 260, life: 1100, size: .9, dir: -PI / 2, spread: 2.8, gravity: 260 }); } };
const schilder = (x, g, icon) => x.s.order.forEach((id, i) => plate(x, g.pl[i], { name: x.nm(id), on: !x.s.end && x.s.cur === i, me: id === x.me, sub: icon.sub(i), icon: (cx, cy, r) => icon(i, cx, cy, r) }));
const flug = (a, b, u, h) => [mix(a[0], b[0], EIO(u)), mix(a[1], b[1], EIO(u)) - Math.sin(cl(u) * PI) * h];
const hops = u => u <= 0 || u >= 1 ? 0 : Math.abs(Math.sin(u * PI * 2)) * (1 - u); // Nachfedern nach der Landung

/* ================= Dame ================= */
// Steine: 1 Elfenbein, 2 Rubin, 3/4 die Damen dazu. Spieler 0 (Elfenbein) sitzt unten und beginnt; gespielt wird auf den dunklen Feldern.
const DD = [[-1, -1], [-1, 1], [1, -1], [1, 1]], dv = p => (p - 1) % 2;
function kette(b, i, p, path, xs, out) { // alle vollständigen Schlagketten ab Feld i (das Startfeld ist geleert)
  const r = i >> 3, c = i & 7, v = dv(p), kg = p > 2; if (out.length > 300) return;
  for (const [dr, dc] of DD) { if (!kg && (v ? dr < 0 : dr > 0)) continue; let a = r + dr, e = c + dc;
    if (kg) while (inB(a, e) && !b[a * 8 + e]) { a += dr; e += dc; }
    if (!inB(a, e)) continue; const o = a * 8 + e; if (!b[o] || dv(b[o]) === v || xs.includes(o)) continue;
    const L = []; a += dr; e += dc; while (inB(a, e) && !b[a * 8 + e]) { L.push(a * 8 + e); if (!kg) break; a += dr; e += dc; }
    const sub = L.map(l => { const q = []; kette(b, l, p, path.concat(l), xs.concat(o), q); return q; }), weiter = sub.some(q => q.length); // weiterschlagen ist Pflicht
    L.forEach((l, k) => { if (sub[k].length) out.push(...sub[k]); else if (!weiter) out.push({ p: path.concat(l), x: xs.concat(o) }); }); }
}
function dZuege(b, v) { const S = [], Z = [];
  for (let i = 0; i < 64; i++) { const p = b[i]; if (!p || dv(p) !== v) continue; b[i] = 0; kette(b, i, p, [i], [], S); b[i] = p; }
  if (S.length) return S;
  for (let i = 0; i < 64; i++) { const p = b[i]; if (!p || dv(p) !== v) continue; const r = i >> 3, c = i & 7;
    for (const [dr, dc] of DD) { if (p < 3 && (v ? dr < 0 : dr > 0)) continue; let a = r + dr, e = c + dc; while (inB(a, e) && !b[a * 8 + e]) { Z.push({ p: [i, a * 8 + e], x: [] }); if (p < 3) break; a += dr; e += dc; } } }
  return Z; }
const kron = (p, t) => p === 1 && t < 8 ? 3 : p === 2 && t > 55 ? 4 : p;
const okD = s => isObj(s) && Array.isArray(s.b) && s.b.length === 64 && s.b.every((v, i) => int(v, 0, 4) && (!v || ((i >> 3) + i) % 2 === 1)) && okOrder(s.order) && (s.cur === 0 || s.cur === 1) && int(s.n, 0, 9999) && int(s.q, 0, 99) && ['', 'aus', 'fest', 'lang'].includes(s.end) && int(s.w, -1, 1) &&
  (s.lm === null || (isObj(s.lm) && [s.lm.p, s.lm.x, s.lm.v].every(a => Array.isArray(a) && a.length <= 14 && a.every(v => int(v, 0, 63))) && s.lm.p.length > 1 && s.lm.v.length === s.lm.x.length && s.lm.v.every(v => int(v, 1, 4)) && int(s.lm.a, 1, 4) && typeof s.lm.c === 'boolean'));
function dZug(s, m) { const f = m.p[0], t = m.p[m.p.length - 1], a = s.b[f], z = kron(a, t); s.lm = { p: m.p.slice(), x: m.x.slice(), v: m.x.map(i => s.b[i]), a, c: z !== a };
  s.b[f] = 0; m.x.forEach(i => { s.b[i] = 0; }); s.b[t] = z; s.q = m.x.length || a < 3 ? 0 : s.q + 1; s.n++; const nx = 1 - s.cur;
  if (!s.b.some(p => p && dv(p) === nx)) { s.end = 'aus'; s.w = s.cur; } else if (!dZuege(s.b, nx).length) { s.end = 'fest'; s.w = s.cur; } else if (s.q >= 40) { s.end = 'lang'; s.w = -1; }
  s.cur = nx; }
const DE = { force: P => { P.l = dZuege(P.b, P.v); return P.l.length > 0 && P.l[0].x.length > 0; }, gen: P => { const l = P.l || dZuege(P.b, P.v); P.l = null; return l; }, none: (P, ply) => -1e6 + ply,
  mk(P, m) { const b = P.b, f = m.p[0], t = m.p[m.p.length - 1], a = b[f], u = [m, a, m.x.map(i => b[i])]; b[f] = 0; for (const i of m.x) b[i] = 0; b[t] = kron(a, t); P.v = 1 - P.v; P.l = null; return u; },
  un(P, u) { const m = u[0], b = P.b; b[m.p[m.p.length - 1]] = 0; b[m.p[0]] = u[1]; m.x.forEach((i, k) => { b[i] = u[2][k]; }); P.v = 1 - P.v; P.l = null; },
  ev(P) { let w = 0, n = 0, mt = 0; for (let i = 0; i < 64; i++) { const p = P.b[i]; if (!p) continue; n++; const r = i >> 3, c = i & 7, v = dv(p), vor = v ? r : 7 - r; let e;
      if (p < 3) { e = 100 + vor * vor * .9 + (vor === 0 ? 9 : 0) + (c > 1 && c < 6 ? 4 : 0); mt += v ? -100 : 100; } else { e = 330 - (Math.abs(r - 3.5) + Math.abs(c - 3.5)) * 3; mt += v ? -330 : 330; }
      w += v ? -e : e; }
    w += mt * (24 - n) * .012; return P.v ? -w : w; } };
const DA = leer(), myD = x => okD(x.s) && !x.s.end && x.s.order[x.s.cur] === x.me && !x.over;
const dLeg = x => { if (DA.ln !== x.s.n || DA.lb !== x.s.b) { DA.ln = x.s.n; DA.lb = x.s.b; DA.l = dZuege(x.s.b, x.s.cur); } return DA.l; };
const dKand = x => { const p = DA.path; return DA.sel < 0 ? [] : dLeg(x).filter(m => p.every((v, k) => m.p[k] === v)); };
const DI = { mine: myD, cell: cell8, kann: (x, i) => dLeg(x).some(m => m.p[0] === i),
  ziel(x, i, pos) { const ka = dKand(x); if (!ka.length) return false; let k = DA.path.length, w = ka.filter(m => m.p[k] === i);
    const los = m => { const t = m.p[m.p.length - 1]; DA.drop = pos && m.p.length === 2 ? { t, x: pos.x, y: pos.y, at: x.now } : null; x.act({ k: 'mv', f: m.p[0], t, z: dLeg(x).indexOf(m) }); return true; };
    if (w.length === 1) return los(w[0]); if (w.length > 1) { DA.path.push(i); const e = w.find(m => m.p.length === DA.path.length); if (e) return los(e); K.beep(420, 520, .04, 'sine', .04); return true; }
    w = ka.filter(m => m.p[m.p.length - 1] === i).sort((a, b) => b.x.length - a.x.length); return w.length ? los(w[0]) : false; } };
MP.add({ id: 'dame', title: 'Dame', desc: 'Schräg ziehen, Pflicht zum Schlagen, Krone holen.', min: 2, max: 2, _cfg: CFG,
  init: pl => { const b = Array(64).fill(0); for (let i = 0; i < 64; i++) if (((i >> 3) + i) % 2) { if (i < 24) b[i] = 2; else if (i > 39) b[i] = 1; } return { b, order: pl.map(p => p.id), cur: 0, n: 0, q: 0, lm: null, end: '', w: -1 }; },
  turn: s => !okD(s) || s.end ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okD(s) || typeof pid !== 'string' || !isObj(a) || a.k !== 'mv' || !int(a.f, 0, 63) || !int(a.t, 0, 63) || !int(a.z, 0, 400)) return false;
    if (s.end || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    const m = dZuege(s.b, s.cur)[a.z]; if (!m || m.p[0] !== a.f || m.p[m.p.length - 1] !== a.t) return false; dZug(s, m); return true; },
  bot(s, pid) { if (!okD(s) || s.end) return null; const v = s.order.indexOf(pid), l = dZuege(s.b, v); if (!l.length) return null; let m = l[0]; const ns = s.n < 6 ? 14 : 6;
    try { m = denk({ b: s.b.slice(), v, l: null }, DE, l.slice(), l.map(() => Math.random() * ns), ns); } catch (e) { m = l[0]; }
    return { k: 'mv', f: m.p[0], t: m.p[m.p.length - 1], z: Math.max(0, l.indexOf(m)), bt: BOT }; },
  result(s) { if (!okD(s) || !s.end) return null; if (s.w < 0) return { winner: null, pts: 0, lines: ['Remis – zusammen 40 Züge ohne Schlag und Steinzug'] };
    const r = s.b.filter(p => p && dv(p) === s.w).length; return { winner: s.order[s.w], pts: 200 + r * 20, lines: [s.end === 'aus' ? 'Alle Steine geschlagen' : 'Kein Zug mehr möglich', r + (r === 1 ? ' Stein übrig' : ' Steine übrig')] }; },
  draw(x) { if (!okD(x.s)) throw new Error('bad state'); R(() => drawD(x)); },
  down: (x, m, e) => EIN.down(DA, x, m, e, DI), move: (x, m, e) => EIN.move(DA, x, m, e, DI), up: (x, m, e) => EIN.up(DA, x, m, e, DI) });
function drawD(x) {
  const s = x.s, g = geo8(x), cs = g.cs, fl = flip(x), now = x.now, rd = RM(), A = DA, sr = cs * .39, lm = s.lm, P = i => at8(g, fl, i), N = lm ? lm.p.length - 1 : 0;
  neu(A, x, lm ? lm.p[N] : -1); const mine = myD(x), hop = A.von ? 130 : lm && lm.x.length ? 310 : 260, dur = N * hop, age = rd ? 1e9 : now - A.t;
  L3.stage({ mat: 'walnut', x: g.x0 - g.pad, y: g.y0 - g.pad, w: g.bw + 2 * g.pad, h: g.bh + 2 * g.pad, r: g.land ? 18 : 12 });
  blit(brett8(g, 'da', fl), g.x0 - g.pad, g.y0 - g.pad, g.bw + 2 * g.pad, g.bh + 2 * g.pad);
  const ic = (i, cx, cy, r) => steinAt(cx, cy, r, i + 1, false); ic.sub = i => i ? 'RUBIN' : 'ELFENBEIN'; schilder(x, g, ic);
  if (lm) { const e = P(lm.p[N]), f = P(lm.p[0]); feldGlanz(f[0], f[1], cs, '246,227,161', .16); if (age > dur) feldGlanz(e[0], e[1], cs, '246,227,161', .24); for (let k = 1; k < N; k++) { const q = P(lm.p[k]); feldGlanz(q[0], q[1], cs, '246,227,161', .1); } }
  const leg = mine && age > dur ? dLeg(x) : [], ka = mine ? dKand(x) : [], pflicht = leg.length && leg[0].x.length, kk = rd ? .6 : .5 + .5 * Math.sin(now / 260), los = new Set(leg.map(m => m.p[0]));
  // Ablage: geschlagene Steine liegen beim Schläger
  const sp = g.land ? 27 : 20, tr = g.land ? 11 : 9, ges = [0, 1].map(v => 12 - s.b.filter(p => p && dv(p) === 1 - v).length), wer = lm ? dv(lm.a) : 0;
  const weg = lm ? lm.x.map((i, k) => (k + .55) * hop) : [], fliegt = lm ? weg.filter(t => age < t + 480).length : 0;
  for (const v of [0, 1]) for (let k = 0; k < ges[v] - (v === wer ? fliegt : 0); k++) { const q = ablage(x, g, v, k, sp, 6); steinAt(q[0], q[1], tr, 2 - v, false); }
  const zieh = A.d && A.d.mv && mine ? A.d.i : -1, still = [];
  for (let k = 0; k < 64; k++) { const i = fl ? 63 - k : k, p = s.b[i]; if (!p) continue; const [px, py] = P(i); if (lm && i === lm.p[N] && age < dur + 700) { still.push(i); continue; } if (i === zieh) { steinAt(px, py, sr, (p - 1) % 2 + 1, p > 2, { a: .3 }); continue; }
    const dran = i === A.sel; if (dran) { feldGlanz(px, py, cs, '246,227,161', .3); } else if (pflicht && los.has(i) && A.sel < 0) { ctx.strokeStyle = `rgba(246,227,161,${.4 + .5 * kk})`; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(px, py + sr * .1, sr * 1.18, sr * 1.12, 0, 0, TAU); ctx.stroke(); }
    let o = null; if (dran) o = { lift: cs * .13 * (rd ? 1 : EB((now - A.pk) / 200)) }; if (dran && A.path.length > 1) { const q = P(A.path[A.path.length - 1]); steinAt(q[0], q[1], sr, (p - 1) % 2 + 1, p > 2, { a: .55 }); }
    steinAt(px, py, sr, (p - 1) % 2 + 1, p > 2, o || undefined); }
  if (ka.length) { const z = new Map(), n = A.path.length; ka.forEach(m => { const t = m.p[n]; if (t != null) z.set(t, m.x.length > 0); }); z.forEach((c, t) => { const [px, py] = P(t); if (t === A.hov && A.d && A.d.mv) feldGlanz(px, py, cs, '246,227,161', .4); zielPunkt(px, py, cs, now, false); });
    if (ka[0].x.length) { const w = new Set(); ka.forEach(m => m.x.slice(n - 1, n).forEach(i => w.add(i))); w.forEach(i => { const [px, py] = P(i); ctx.strokeStyle = `rgba(240,110,130,${.5 + .4 * kk})`; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(px, py, sr * 1.16, 0, TAU); ctx.stroke(); }); } }
  // geschlagene Steine: erst liegen, dann im Bogen in die Ablage
  if (lm) lm.x.forEach((i, k) => { const t = age - weg[k], q = P(i), v = lm.v[k]; if (t < 0) steinAt(q[0], q[1], sr, (v - 1) % 2 + 1, v > 2); else if (t < 480) { if (A.land <= k) { A.land = k + 1; klack(.08); K.fx.burst(q[0], q[1], { n: 9, speed: 130, life: 480, size: .55, gravity: 140 }); }
    const z = ablage(x, g, wer, ges[wer] - lm.x.length + k, sp, 6), u = t / 480, [px, py] = flug(q, z, u, cs * 1.1); steinAt(px, py, mix(sr, tr, EIO(u)), (v - 1) % 2 + 1, v > 2, { rot: u * 5, lift: Math.sin(u * PI) * 8 }); } });
  // ziehender Stein mit Bogen, Landung und Krönung
  for (const i of still) { const p = s.b[i], v = dv(p) + 1, [ex, ey] = P(i);
    if (age < dur) { const k = Math.min(N - 1, age / hop | 0), u = (age - k * hop) / hop, a = k === 0 && A.von ? [A.von.x, A.von.y] : P(lm.p[k]), b = P(lm.p[k + 1]); steinAt(mix(a[0], b[0], EIO(u)), mix(a[1], b[1], EIO(u)), sr, v, lm.a > 2, { lift: Math.sin(u * PI) * cs * (A.von ? .1 : lm.x.length ? .7 : .3) + (A.von ? (1 - u) * cs * .3 : 0), sc: 1 + .08 * Math.sin(u * PI) }); }
    else { const t = age - dur; if (A.land < 20) { A.land = 20; klack(); if (lm.c) { K.beep(520, 1040, .3, 'triangle', .06); K.fx.sparkle(ex - cs * .5, ey - cs * .6, cs, cs, 16); } }
      if (lm.c && t < 700) { const u = EO(t / 420); L3.glow(ex, ey, cs * 1.1, '#f6e3a1', .6 * (1 - t / 700)); steinAt(ex, ey, sr, v, false); if (t < 420) steinAt(ex, ey - sr * .33, sr, v, false, { lift: (1 - u) * cs * 1.3, a: cl(t / 90), shadow: false }); else steinAt(ex, ey, sr, v, true, { lift: hops((t - 420) / 260) * cs * .1 }); }
      else steinAt(ex, ey, sr, v, p > 2, { lift: hops(t / 240) * cs * .13 }); } }
  if (zieh >= 0) { const p = s.b[zieh]; steinAt(A.d.x, A.d.y - (A.d.tch ? 22 : 0), sr * 1.1, dv(p) + 1, p > 2, { lift: cs * .3 }); }
  jubel(A, s, g);
  if (!s.end) { status(x, g, mine ? (pflicht ? (A.path.length > 1 ? 'Weiter schlagen' : 'Schlagen ist Pflicht') : 'Du bist dran') : zieht(x) + ' ist dran', mine); if (s.q >= 24) T('Remis in ' + (40 - s.q) + ' Zügen', g.W / 2, g.sy + 18, 12, '#8f8571', 'center', '600'); }
}

/* ================= Mühle ================= */
// 24 Punkte: drei Ringe zu 8 (ab oben links im Uhrzeigersinn), ungerade Punkte sind über die Ringe verbunden
const MXY = []; for (let k = 0; k < 3; k++) for (const [a, b] of [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]]) MXY.push([k + a * (3 - k), k + b * (3 - k)]);
const NB = MXY.map((_, i) => { const k = i >> 3, p = i & 7, o = [k * 8 + (p + 1) % 8, k * 8 + (p + 7) % 8]; if (p % 2) { if (k) o.push(i - 8); if (k < 2) o.push(i + 8); } return o; });
const ML = []; for (let k = 0; k < 3; k++) for (const p of [0, 2, 4, 6]) ML.push([k * 8 + p, k * 8 + p + 1, k * 8 + (p + 2) % 8]); for (const p of [1, 3, 5, 7]) ML.push([p, p + 8, p + 16]);
const MI = MXY.map((_, i) => ML.filter(l => l.includes(i)));
const zu = (b, t, m) => MI[t].some(l => (l[0] === t || b[l[0]] === m) && (l[1] === t || b[l[1]] === m) && (l[2] === t || b[l[2]] === m));
const cnt = (b, m) => { let n = 0; for (let i = 0; i < 24; i++) if (b[i] === m) n++; return n; };
const nehm = (b, v) => { const o = 2 - v, al = [], fr = []; for (let i = 0; i < 24; i++) if (b[i] === o) { al.push(i); if (!zu(b, i, o)) fr.push(i); } return fr.length ? fr : al; };
function mZuege(b, h, v) { const m = v + 1, out = []; if (h[v] > 0) { for (let t = 0; t < 24; t++) if (!b[t]) out.push([-1, t]); return out; }
  const n = cnt(b, m); if (n < 3) return out; for (let f = 0; f < 24; f++) if (b[f] === m) { if (n === 3) { for (let t = 0; t < 24; t++) if (!b[t]) out.push([f, t]); } else for (const t of NB[f]) if (!b[t]) out.push([f, t]); } return out; }
const okM = s => isObj(s) && Array.isArray(s.b) && s.b.length === 24 && s.b.every(v => int(v, 0, 2)) && Array.isArray(s.h) && s.h.length === 2 && s.h.every(v => int(v, 0, 9)) && okOrder(s.order) && (s.cur === 0 || s.cur === 1) && typeof s.rm === 'boolean' && int(s.n, 0, 9999) && int(s.q, 0, 99) &&
  ['', 'zwei', 'fest', 'lang', 'drei'].includes(s.end) && int(s.w, -1, 1) && Array.isArray(s.hi) && s.hi.length <= 64 && s.hi.every(v => typeof v === 'string' && v.length < 30) && Array.isArray(s.ml) && s.ml.length <= 6 && s.ml.every(v => int(v, 0, 23)) &&
  (s.lm === null || (isObj(s.lm) && int(s.lm.f, -1, 23) && int(s.lm.t, -1, 23) && int(s.lm.x, -1, 23) && int(s.lm.v, 0, 1) && (s.lm.t >= 0 || s.lm.x >= 0)));
function mWeiter(s) { // Zugwechsel mit Schlussprüfung
  const nx = 1 - s.cur; if (cnt(s.b, nx + 1) + s.h[nx] < 3) { s.end = 'zwei'; s.w = s.cur; } else if (!mZuege(s.b, s.h, nx).length) { s.end = 'fest'; s.w = s.cur; }
  s.cur = nx; if (s.end || s.h[0] || s.h[1]) return; const k = s.b.join('') + nx; s.hi.push(k); if (s.hi.filter(v => v === k).length > 2) s.end = 'drei'; else if (s.q >= 50) s.end = 'lang'; }
const ME = { none: (P, ply) => -1e6 + ply, gen(P) { const { b, h, v } = P, m = v + 1, a = [], z = []; if (cnt(b, m) + h[v] < 3) return a;
    for (const [f, t] of mZuege(b, h, v)) { if (f >= 0) b[f] = 0; const c = zu(b, t, m); if (f >= 0) b[f] = m; const k = f + 1 | t << 5; if (c) { const w = nehm(b, v); if (w.length) for (const x of w) a.push(k | x + 1 << 10); else a.push(k); } else z.push(k); } return a.concat(z); },
  mk(P, m) { const f = (m & 31) - 1, t = m >> 5 & 31, x = (m >> 10) - 1, v = P.v; if (t < 24) { if (f >= 0) P.b[f] = 0; else P.h[v]--; P.b[t] = v + 1; } if (x >= 0) P.b[x] = 0; P.v = 1 - v; return [m]; },
  un(P, u) { const m = u[0], f = (m & 31) - 1, t = m >> 5 & 31, x = (m >> 10) - 1, v = P.v = 1 - P.v; if (x >= 0) P.b[x] = 2 - v; if (t < 24) { P.b[t] = 0; if (f >= 0) P.b[f] = v + 1; else P.h[v]++; } },
  ev(P) { const { b, h } = P; let w = (cnt(b, 1) + h[0] - cnt(b, 2) - h[1]) * 110; for (const l of ML) { let p = 0, q = 0; for (const i of l) { if (b[i] === 1) p++; else if (b[i] === 2) q++; } if (!q) w += p === 3 ? 24 : p === 2 ? 13 : 0; if (!p) w -= q === 3 ? 24 : q === 2 ? 13 : 0; }
    for (let i = 0; i < 24; i++) if (b[i]) { let f = 0; for (const n of NB[i]) if (!b[n]) f++; const e = f * 4 + NB[i].length * 2; w += b[i] === 1 ? e : -e; } return P.v ? -w : w; } };
const MA = leer(), myM = x => okM(x.s) && !x.s.end && x.s.order[x.s.cur] === x.me && !x.over;
const geoM = x => { const la = x.W > x.H * 1.15; return MPBoard.lay(x, 6, 6, { max: 78, pad: la ? 40 : 29, top: la ? 0 : 36, under: la ? 0 : 36, luft: la ? 10 : 4 }); };
const atM = (g, i) => [g.x0 + MXY[i][0] * g.cs, g.y0 + MXY[i][1] * g.cs];
const cellM = (x, m) => { const g = geoM(x); let b = -1, d = g.cs * .56; for (let i = 0; i < 24; i++) { const p = atM(g, i), q = Math.hypot(m.x - p[0], m.y - p[1]); if (q < d) { d = q; b = i; } } return b; };
const mLeg = x => { if (MA.ln !== x.s.n || MA.lb !== x.s.b) { MA.ln = x.s.n; MA.lb = x.s.b; MA.l = x.s.rm ? nehm(x.s.b, x.s.cur).map(i => [i, i]) : mZuege(x.s.b, x.s.h, x.s.cur); } return MA.l; };
const MG = { mine: myM, cell: cellM, kann: (x, i) => !x.s.rm && !x.s.h[x.s.cur] && mLeg(x).some(m => m[0] === i),
  ziel(x, i, pos) { const s = x.s; if (s.rm || s.h[s.cur]) return false; if (MA.sel < 0 || !mLeg(x).some(m => m[0] === MA.sel && m[1] === i)) return false; MA.drop = pos ? { t: i, x: pos.x, y: pos.y, at: x.now } : null; x.act({ k: 'mv', f: MA.sel, t: i }); return true; } };
MP.add({ id: 'muehle', title: 'Mühle', desc: 'Drei in einer Reihe, und dem anderen fehlt ein Stein.', min: 2, max: 2, _cfg: CFG,
  init: pl => ({ b: Array(24).fill(0), h: [9, 9], order: pl.map(p => p.id), cur: 0, rm: false, n: 0, q: 0, lm: null, ml: [], hi: [], end: '', w: -1 }),
  turn: s => !okM(s) || s.end ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okM(s) || typeof pid !== 'string' || !isObj(a) || !int(a.t, 0, 23) || s.end || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false; const v = s.cur, t = a.t;
    if (a.k === 'rm') { if (!s.rm || !nehm(s.b, v).includes(t)) return false; s.b[t] = 0; s.rm = false; s.q = 0; s.hi = []; s.lm = { f: -1, t: -1, x: t, v }; s.n++; mWeiter(s); return true; }
    if (s.rm) return false; let f = -1;
    if (a.k === 'set') { if (!s.h[v] || s.b[t]) return false; s.h[v]--; s.hi = []; s.q = 0; }
    else if (a.k === 'mv') { if (!int(a.f, 0, 23) || !mZuege(s.b, s.h, v).some(m => m[0] === a.f && m[1] === t) || s.h[v]) return false; f = a.f; s.b[f] = 0; s.q++; } else return false;
    s.b[t] = v + 1; s.n++; s.lm = { f, t, x: -1, v }; s.ml = MI[t].filter(l => l.every(i => s.b[i] === v + 1)).reduce((o, l) => o.concat(l), []);
    if (s.ml.length && nehm(s.b, v).length) s.rm = true; else mWeiter(s); return true; },
  bot(s, pid) { if (!okM(s) || s.end) return null; const v = s.order.indexOf(pid), P = { b: s.b.slice(), h: s.h.slice(), v }; const l = s.rm ? nehm(s.b, v).map(x => 31 << 5 | x + 1 << 10) : ME.gen(P); if (!l.length) return null; let m = l[0]; const ns = s.h[v] ? 9 : 5;
    const sieht = s.rm ? [] : s.hi; try { m = denk(P, ME, l.slice(), l.map(c => { let z = Math.random() * ns; if (sieht.length) { const u = ME.mk(P, c); if (sieht.includes(P.b.join('') + P.v)) z -= 30; ME.un(P, u); } return z; }), ns); } catch (e) { m = l[0]; }
    const f = (m & 31) - 1, t = m >> 5 & 31; return s.rm ? { k: 'rm', t: (m >> 10) - 1, bt: BOT } : f < 0 ? { k: 'set', t, bt: BOT } : { k: 'mv', f, t, bt: BOT }; },
  result(s) { if (!okM(s) || !s.end) return null; if (s.w < 0) return { winner: null, pts: 0, lines: [s.end === 'drei' ? 'Remis – dreimal dieselbe Stellung' : 'Remis – zusammen 50 Züge ohne Mühle'] };
    const r = cnt(s.b, s.w + 1) + s.h[s.w], q = cnt(s.b, 2 - s.w) + s.h[1 - s.w]; return { winner: s.order[s.w], pts: 200 + Math.max(0, r - q) * 40, lines: [s.end === 'zwei' ? 'Nur noch zwei Steine übrig' : 'Eingesperrt – kein Zug möglich', r + ' : ' + q + ' Steine'] }; },
  draw(x) { if (!okM(x.s)) throw new Error('bad state'); R(() => drawM(x)); },
  down: (x, m, e) => EIN.down(MA, x, m, e, MG), move: (x, m, e) => EIN.move(MA, x, m, e, MG),
  up(x, m, e) { const s = x.s; if (myM(x) && (s.rm || s.h[s.cur])) { const i = cellM(x, m); if (i >= 0 && MA.tipp) { if (s.rm) { if (mLeg(x).some(q => q[0] === i)) x.act({ k: 'rm', t: i }); else K.beep(170, 120, .07, 'sine', .04); } else if (!s.b[i]) x.act({ k: 'set', t: i }); } MA.tipp = false; return; } EIN.up(MA, x, m, e, MG); } });
/* Marmorplatte mit eingelegten Messingbahnen und Punkten */
const brettM = g => spr('b1mu', g.bw + 2 * g.pad, g.bh + 2 * g.pad, (c, w, h) => { const p = g.pad, cs = g.cs, i = g.land ? 13 : 9, rn = rnd(1207); c.save(); rrp(c, i, i, w - 2 * i, h - 2 * i, 10); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 8; c.shadowOffsetY = 2; c.fillStyle = '#cfc3a9'; c.fill(); c.shadowColor = 'transparent'; c.clip(); marmor(c, i, i, w - 2 * i, h - 2 * i, STEINM.platte, rn, 4);
  const l = c.createLinearGradient(0, 0, w, h); l.addColorStop(0, 'rgba(255,255,255,.4)'); l.addColorStop(.4, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(70,46,16,.32)'); c.fillStyle = l; c.fillRect(0, 0, w, h); c.restore(); c.strokeStyle = msg(c, 0, 0, w, h); c.lineWidth = 2.4; rrp(c, i, i, w - 2 * i, h - 2 * i, 10); c.stroke();
  const bahn = (a, b) => { const A0 = MXY[a], B0 = MXY[b], q = [p + A0[0] * cs, p + A0[1] * cs, p + B0[0] * cs, p + B0[1] * cs], t = Math.max(4, cs * .085); const z = (d, f, lw) => { c.strokeStyle = f; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(q[0] + d, q[1] + d); c.lineTo(q[2] + d, q[3] + d); c.stroke(); }; z(1.3, 'rgba(255,255,255,.75)', t + 1.4); z(-.8, 'rgba(60,38,8,.7)', t + 1); z(0, '#9c7a24', t); z(-.4, '#d9b84d', t * .62); z(-t * .16, 'rgba(255,246,208,.9)', Math.max(.8, t * .2)); };
  for (let k = 0; k < 3; k++) for (const e of [0, 2, 4, 6]) bahn(k * 8 + e, k * 8 + (e + 2) % 8); for (const e of [1, 3, 5, 7]) bahn(e, e + 16);
  for (let k = 0; k < 24; k++) { const x = p + MXY[k][0] * cs, y = p + MXY[k][1] * cs, r = Math.max(6.5, cs * .15), q = c.createRadialGradient(x - r * .35, y - r * .4, 0, x, y, r); q.addColorStop(0, '#fff6d6'); q.addColorStop(.5, '#d4af37'); q.addColorStop(1, '#6e5418'); c.fillStyle = 'rgba(60,38,8,.6)'; c.beginPath(); c.arc(x + .6, y + 1.2, r + 1, 0, TAU); c.fill(); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(58,36,8,.55)'; c.beginPath(); c.arc(x, y, r * .5, 0, TAU); c.fill(); }
  const mx = p + 3 * cs, d = cs * .5; c.strokeStyle = 'rgba(156,122,36,.75)'; c.lineWidth = 1.4; c.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU - PI / 2, r = k % 2 ? d * .4 : d; c.lineTo(mx + Math.cos(a) * r, mx + Math.sin(a) * r); } c.closePath(); c.stroke(); c.fillStyle = 'rgba(212,175,55,.22)'; c.fill(); });
function drawM(x) {
  const s = x.s, g = geoM(x), cs = g.cs, now = x.now, rd = RM(), A = MA, sr = Math.min(27, cs * .37), lm = s.lm, P = i => atM(g, i); neu(A, x, lm ? lm.t : -1);
  const mine = myM(x), age = rd ? 1e9 : now - A.t, dur = A.von ? 130 : 340, FA = [3, 4], kk = rd ? .7 : .5 + .5 * Math.sin(now / 200), sp = g.land ? 21 : 18.5, tr = g.land ? 10 : 9;
  L3.stage({ mat: 'walnut', x: g.x0 - g.pad, y: g.y0 - g.pad, w: g.bw + 2 * g.pad, h: g.bh + 2 * g.pad, r: g.land ? 20 : 14 }); blit(brettM(g), g.x0 - g.pad, g.y0 - g.pad, g.bw + 2 * g.pad, g.bh + 2 * g.pad);
  const ic = (i, cx, cy, r) => steinAt(cx, cy, r, FA[i], false); ic.sub = i => s.h[i] ? 'NOCH ' + s.h[i] + ' ZU SETZEN' : cnt(s.b, i + 1) === 3 ? 'SPRINGT' : cnt(s.b, i + 1) + ' STEINE'; schilder(x, g, ic);
  // Ablage: Vorrat links, erbeutete Steine rechts bzw. darunter
  const platz = (v, k, beute) => g.land ? ablage(x, g, v, beute ? k + 9 : k, sp, 9) : (q => beute ? [g.x0 + g.bw + g.pad - 20 - k * sp, q[1]] : q)(ablage(x, g, v, k, sp, 9)), beute = v => 9 - s.h[1 - v] - cnt(s.b, 2 - v);
  for (const v of [0, 1]) { for (let k = 0; k < s.h[v]; k++) { const q = platz(v, k, false); steinAt(q[0], q[1], tr, FA[v], false); } const n = beute(v) - (lm && lm.x >= 0 && lm.v === v && age < 560 ? 1 : 0); for (let k = 0; k < n; k++) { const q = platz(v, k, true); steinAt(q[0], q[1], tr * .92, FA[1 - v], false, { a: .82 }); } }
  if (lm && lm.t >= 0) { for (const i of [lm.f, lm.t]) if (i >= 0) { const [px, py] = P(i); ctx.strokeStyle = 'rgba(120,84,16,.75)'; ctx.lineWidth = 2.4; ctx.setLineDash(i === lm.f ? [5, 4] : []); ctx.beginPath(); ctx.arc(px, py, sr * 1.22, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
  // geschlossene Mühle glüht
  const glueh = s.ml.length && (s.rm || (lm && lm.x >= 0 && age < 900)) && (lm.x >= 0 || age > dur); if (glueh) { const u = s.rm ? 1 : 1 - age / 900; for (let k = 0; k < s.ml.length; k += 3) { const a = P(s.ml[k]), b = P(s.ml[k + 2]); ctx.save(); ctx.globalAlpha = u; L3.beam(a[0], a[1], b[0], b[1], '#f6c94a', 7); ctx.restore(); } s.ml.forEach(i => { const [px, py] = P(i); L3.glow(px, py, sr * 2, '#f6b93a', u * (.35 + .4 * kk)); }); }
  const zieh = A.d && A.d.mv && mine ? A.d.i : -1, leg = mine ? mLeg(x) : [];
  for (let i = 0; i < 24; i++) { const v = s.b[i]; if (!v) continue; const [px, py] = P(i); if (lm && i === lm.t && age < dur + 260) continue; if (i === zieh) { steinAt(px, py, sr, FA[v - 1], false, { a: .3 }); continue; }
    const dran = i === A.sel; if (dran) { ctx.strokeStyle = 'rgba(212,160,40,.95)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, sr * 1.25, 0, TAU); ctx.stroke(); }
    steinAt(px, py, sr, FA[v - 1], false, dran ? { lift: cs * .13 * (rd ? 1 : EB((now - A.pk) / 200)) } : undefined);
    if (mine && s.rm && leg.some(q => q[0] === i)) { ctx.strokeStyle = `rgba(224,52,76,${.55 + .4 * kk})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py - sr * .1, sr * (1.2 + .06 * kk), 0, TAU); ctx.stroke(); } }
  if (mine && !s.rm && age > dur) { if (s.h[s.cur]) { if (A.hov >= 0 && !s.b[A.hov]) { const [px, py] = P(A.hov); steinAt(px, py, sr, FA[s.cur], false, { a: .45, shadow: false }); } } else if (A.sel >= 0) leg.forEach(m => { if (m[0] === A.sel) { const [px, py] = P(m[1]); zielPunkt(px, py, cs * .95, now, m[1] === A.hov); } }); }
  if (lm && lm.t >= 0 && s.b[lm.t] && age < dur + 260) { const e = P(lm.t), a = A.von ? [A.von.x, A.von.y] : lm.f >= 0 ? P(lm.f) : platz(lm.v, s.h[lm.v], false), u = age / dur, v = FA[lm.v];
    if (u < 1) steinAt(mix(a[0], e[0], EIO(u)), mix(a[1], e[1], EIO(u)), lm.f < 0 && !A.von ? mix(tr, sr, EO(u)) : sr, v, false, { lift: Math.sin(u * PI) * cs * (A.von ? .1 : .5) }); else { if (!A.land) { A.land = 1; klack(); K.fx.burst(e[0], e[1] + sr * .4, { n: 6, speed: 70, life: 380, size: .45, gravity: 60 }); if (s.ml.length) { K.beep(440, 880, .28, 'triangle', .07); s.ml.forEach(i => K.fx.burst(...P(i), { n: 7, speed: 120, life: 700, size: .7, gravity: 90 })); } } steinAt(e[0], e[1], sr, v, false, { lift: hops((age - dur) / 240) * cs * .13 }); } }
  if (lm && lm.x >= 0 && age < 560) { const q = P(lm.x), z = platz(lm.v, beute(lm.v) - 1, true), u = cl(age / 560), [px, py] = flug(q, z, u, cs * .9); if (!A.land) { A.land = 1; K.beep(260, 110, .12, 'triangle', .07); K.fx.burst(q[0], q[1], { n: 14, speed: 170, life: 600, size: .7, gravity: 160 }); } steinAt(px, py, mix(sr, tr * .92, EIO(u)), FA[1 - lm.v], false, { rot: u * 6, lift: 6 * Math.sin(u * PI) }); }
  if (zieh >= 0) steinAt(A.d.x, A.d.y - (A.d.tch ? 22 : 0), sr * 1.1, FA[s.b[zieh] - 1], false, { lift: cs * .28 }); jubel(A, s, g);
  if (!s.end) { const h = s.h[s.cur]; status(x, g, mine ? (s.rm ? 'Mühle! Nimm einen Stein' : h ? 'Setz einen Stein' : cnt(s.b, s.cur + 1) === 3 ? 'Drei Steine: Du springst' : 'Zieh einen Stein') : s.rm ? zieht(x) + ' hat eine Mühle' : zieht(x) + ' ist dran', mine); if (s.q >= 30) T('Remis in ' + (50 - s.q) + ' Zügen', g.W / 2, g.sy + 18, 12, '#8f8571', 'center', '600'); }
}

/* ================= Schach ================= */
// Figuren 1–6 Weiß (Bauer, Springer, Läufer, Turm, Dame, König), 7–12 Schwarz. Feld 0 = a8, 63 = h1. Rochaderechte: 1 K, 2 Q, 4 k, 8 q
const cv = p => p > 6 ? 1 : 0, RAY = [], NT = [], KT = []; for (let i = 0; i < 64; i++) { const r = i >> 3, c = i & 7; RAY.push([[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => { const o = []; let y = r + a, x = c + b; while (inB(y, x)) { o.push(y * 8 + x); y += a; x += b; } return o; }));
  KT.push(RAY[i].filter(l => l.length).map(l => l[0])); NT.push([[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]].filter(([a, b]) => inB(r + a, c + b)).map(([a, b]) => (r + a) * 8 + c + b)); }
const CMK = Array(64).fill(15); CMK[60] = 12; CMK[63] = 14; CMK[56] = 13; CMK[4] = 3; CMK[7] = 11; CMK[0] = 7;
function att(b, i, v) { const o = 6 * v, r = i >> 3, c = i & 7; if (v) { if (r > 0 && ((c > 0 && b[i - 9] === 7) || (c < 7 && b[i - 7] === 7))) return true; } else if (r < 7 && ((c > 0 && b[i + 7] === 1) || (c < 7 && b[i + 9] === 1))) return true;
  for (const j of NT[i]) if (b[j] === 2 + o) return true; for (const j of KT[i]) if (b[j] === 6 + o) return true;
  for (let d = 0; d < 8; d++) for (const j of RAY[i][d]) { const p = b[j]; if (!p) continue; if (p === 5 + o || p === (d < 4 ? 4 : 3) + o) return true; break; } return false; }
function sGen(P, caps) { const b = P.b, v = P.v, out = [], prom = (f, t) => { for (const k of [5, 2, 4, 3]) out.push(f | t << 6 | k << 12); };
  for (let i = 0; i < 64; i++) { const p = b[i]; if (!p || cv(p) !== v) continue; const t = p - 6 * v;
    if (t === 1) { const d = v ? 8 : -8, r = i >> 3, c = i & 7, vor = r === (v ? 6 : 1), z = i + d; if (!b[z]) { if (vor) prom(i, z); else if (!caps) { out.push(i | z << 6); if (r === (v ? 1 : 6) && !b[z + d]) out.push(i | z + d << 6 | 3 << 15); } }
      for (const e of [-1, 1]) { if (c + e < 0 || c + e > 7) continue; const q = b[z + e]; if (q) { if (cv(q) !== v) { if (vor) prom(i, z + e); else out.push(i | z + e << 6); } } else if (z + e === P.ep && P.ep >> 3 === (v ? 5 : 2)) out.push(i | z + e << 6 | 1 << 15); } }
    else if (t === 2 || t === 6) { for (const z of (t === 2 ? NT : KT)[i]) { const q = b[z]; if (q ? cv(q) !== v : !caps) out.push(i | z << 6); }
      const h = v ? 4 : 60, T0 = 4 + 6 * v; if (t === 6 && !caps && i === h && P.ca & (v ? 12 : 3) && !att(b, h, 1 - v)) {
        if (P.ca & (v ? 4 : 1) && b[h + 3] === T0 && !b[h + 1] && !b[h + 2] && !att(b, h + 1, 1 - v)) out.push(h | h + 2 << 6 | 2 << 15); if (P.ca & (v ? 8 : 2) && b[h - 4] === T0 && !b[h - 1] && !b[h - 2] && !b[h - 3] && !att(b, h - 1, 1 - v)) out.push(h | h - 2 << 6 | 2 << 15); } }
    else for (let d = t === 3 ? 4 : 0, e = t === 4 ? 4 : 8; d < e; d++) for (const z of RAY[i][d]) { const q = b[z]; if (!q) { if (!caps) out.push(i | z << 6); continue; } if (cv(q) !== v) out.push(i | z << 6); break; } }
  return out; }
function sMk(P, m) { const b = P.b, f = m & 63, t = m >> 6 & 63, pr = m >> 12 & 7, fl = m >> 15, p = b[f], v = P.v, u = [m, b[t], P.ca, P.ep, p]; b[f] = 0; b[t] = pr ? pr + 6 * v : p; if (fl === 1) b[v ? t - 8 : t + 8] = 0; else if (fl === 2) { const k = t > f; b[k ? f + 1 : f - 1] = b[k ? f + 3 : f - 4]; b[k ? f + 3 : f - 4] = 0; }
  P.ep = fl === 3 ? f + t >> 1 : -1; P.ca &= CMK[f] & CMK[t]; if (p === 6 + 6 * v) P.k[v] = t; P.v = 1 - v; if (att(b, P.k[v], 1 - v)) { sUn(P, u); return null; } return u; }
function sUn(P, u) { const m = u[0], b = P.b, f = m & 63, t = m >> 6 & 63, fl = m >> 15, v = P.v = 1 - P.v; b[f] = u[4]; b[t] = u[1]; P.ca = u[2]; P.ep = u[3]; if (u[4] === 6 + 6 * v) P.k[v] = f; if (fl === 1) b[v ? t - 8 : t + 8] = v ? 1 : 7; else if (fl === 2) { const k = t > f; b[k ? f + 3 : f - 4] = b[k ? f + 1 : f - 1]; b[k ? f + 1 : f - 1] = 0; } }
const sPos = s => ({ b: s.b.slice(), v: s.cur, ca: s.ca, ep: s.ep, k: [s.b.indexOf(6), s.b.indexOf(12)] });
const sLeg = P => sGen(P, false).filter(m => { const u = sMk(P, m); if (u) sUn(P, u); return !!u; });
const perft = (P, d) => { if (!d) return 1; let n = 0; for (const m of sGen(P, false)) { const u = sMk(P, m); if (!u) continue; n += perft(P, d - 1); sUn(P, u); } return n; };
/* Stellungsschlüssel für die Wiederholung (53-Bit-Hash); en passant zählt nur, wenn es wirklich geht */
const sKey = P => { let a = 0xdeadbeef, c = 0x41c6ce57; const ep = P.ep >= 0 && sLeg(P).some(m => m >> 15 === 1) ? P.ep : 64, f = v => { a = Math.imul(a ^ v, 2654435761); c = Math.imul(c ^ v, 1597334677); }; for (let i = 0; i < 64; i++) f(P.b[i] + i * 13 + 1); f(P.v + 900); f(P.ca + 910); f(ep + 930); a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(c ^ c >>> 13, 3266489909); c = Math.imul(c ^ c >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & c) + (a >>> 0)).toString(36); };
const matt0 = b => { let l = 0, f = -1; for (let i = 0; i < 64; i++) { const t = b[i] ? b[i] - 6 * cv(b[i]) : 0; if (!t || t === 6) continue; if (t === 2) { l++; if (l > 1) return false; f = 9; } else if (t === 3) { const q = ((i >> 3) + i) % 2; if (f === 9 || (f >= 0 && f !== q)) return false; f = q; l++; } else return false; } return true; };
const okC = s => isObj(s) && Array.isArray(s.b) && s.b.length === 64 && s.b.every((v, i) => int(v, 0, 12) && !((v === 1 || v === 7) && (i < 8 || i > 55))) && s.b.filter(v => v === 6).length === 1 && s.b.filter(v => v === 12).length === 1 && okOrder(s.order) && (s.cur === 0 || s.cur === 1) && int(s.ca, 0, 15) && int(s.ep, -1, 63) && int(s.hm, 0, 200) && int(s.n, 0, 9999) &&
  Array.isArray(s.hi) && s.hi.length <= 120 && s.hi.every(v => typeof v === 'string' && v.length < 16) && Array.isArray(s.cap) && s.cap.length === 2 && s.cap.every(a => Array.isArray(a) && a.length <= 16 && a.every(v => int(v, 1, 12))) && typeof s.ch === 'boolean' && ['', 'matt', 'patt', '50', 'mat', 'rep'].includes(s.end) && int(s.w, -1, 1) &&
  (s.lm === null || (isObj(s.lm) && int(s.lm.f, 0, 63) && int(s.lm.t, 0, 63) && int(s.lm.p, 1, 12) && int(s.lm.x, 0, 12) && int(s.lm.q, 0, 63) && int(s.lm.r, 0, 5) && int(s.lm.c, 0, 1)));
function sZug(s, m) { const P = sPos(s), f = m & 63, t = m >> 6 & 63, fl = m >> 15, v = s.cur, p = P.b[f], xq = fl === 1 ? (v ? t - 8 : t + 8) : t, xp = P.b[xq], ca = P.ca; if (!sMk(P, m)) return false;
  s.b = P.b; s.ca = P.ca; s.ep = P.ep; s.cur = P.v; s.n++; s.lm = { f, t, p, x: xp, q: xq, r: m >> 12 & 7, c: fl === 2 ? 1 : 0 }; if (xp && s.cap[v].length < 16) s.cap[v].push(xp);
  const fest = xp || p === 1 + 6 * v; s.hm = fest ? 0 : s.hm + 1; if (fest || ca !== s.ca) s.hi = []; const k = sKey(P); s.hi.push(k); if (s.hi.length > 110) s.hi.shift(); s.ch = att(P.b, P.k[P.v], 1 - P.v);
  if (!sLeg(P).length) { s.end = s.ch ? 'matt' : 'patt'; s.w = s.ch ? v : -1; } else if (matt0(s.b)) s.end = 'mat'; else if (s.hi.filter(q => q === k).length > 2) s.end = 'rep'; else if (s.hm >= 100) s.end = '50'; return true; }
const VAL = [0, 100, 320, 330, 500, 900, 0], PST = [], KE = []; // Feldwerte aus Formeln statt Tabellen (Sicht von Weiß)
for (let t = 0; t < 7; t++) { PST.push([]); for (let i = 0; i < 64; i++) { const r = i >> 3, c = i & 7, mt = Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5)) - .5, ma = Math.abs(r - 3.5) + Math.abs(c - 3.5) - 1, vor = 7 - r; PST[t].push([0, vor * vor * 1.1 + (c === 3 || c === 4 ? (vor === 3 ? 26 : vor === 1 ? -14 : 8) : c === 0 || c === 7 ? -4 : 0), 22 - mt * 17 - (vor === 0 ? 8 : 0), 14 - mt * 8 - (vor === 0 ? 10 : 0), (vor === 6 ? 14 : 0) + (vor === 0 && (c === 3 || c === 4) ? 6 : 0), 4 - mt * 3, vor === 0 ? (c > 5 || c < 3 ? 26 : 0) : -14 * vor][t]); if (t === 6) KE.push(26 - ma * 9); } }
const SE = { none: (P, ply) => att(P.b, P.k[P.v], 1 - P.v) ? -1e6 + ply : 0, mk: sMk, un: sUn, force: P => att(P.b, P.k[P.v], 1 - P.v),
  gen: P => sOrd(P, sGen(P, false)), caps: P => sOrd(P, sGen(P, true)),
  ev(P) { const b = P.b; let w = 0, off = 0, B = 0, S = 0; for (let i = 0; i < 64; i++) { const p = b[i]; if (!p) continue; if (p > 6) { const t = p - 6; w -= VAL[t]; S += VAL[t]; if (t > 1) off += VAL[t]; if (t < 6) w -= PST[t][i ^ 56]; } else { w += VAL[p]; B += VAL[p]; if (p > 1) off += VAL[p]; if (p < 6) w += PST[p][i]; } }
    const k0 = P.k[0], k1 = P.k[1]; if (off < 2700) { w += KE[k0] - KE[k1 ^ 56]; if (Math.abs(B - S) > 350 && (B < 400 || S < 400)) { const sg = B > S ? 1 : -1, l = B > S ? k1 : k0, d = Math.abs((k0 >> 3) - (k1 >> 3)) + Math.abs((k0 & 7) - (k1 & 7)); w += sg * (-KE[l] * 1.4 + (14 - d) * 7); } } else w += PST[6][k0] - PST[6][k1 ^ 56];
    return (P.v ? -w : w) + 8; } };
const sOrd = (P, l) => { const b = P.b, k = m => { const q = b[m >> 6 & 63], p = b[m & 63]; return (q ? 1000 + VAL[q - 6 * cv(q)] * 10 - VAL[p - 6 * cv(p)] : 0) + (m >> 12 & 7 ? 900 : 0); }; return l.map(m => [k(m), m]).sort((a, c) => c[0] - a[0]).map(q => q[1]); };
const CA = leer(), myC = x => okC(x.s) && !x.s.end && x.s.order[x.s.cur] === x.me && !x.over;
const cLeg = x => { if (CA.ln !== x.s.n || CA.lb !== x.s.b) { CA.ln = x.s.n; CA.lb = x.s.b; CA.l = sLeg(sPos(x.s)); } return CA.l; };
const CI = { mine: x => myC(x) && !CA.prom, cell: cell8, kann: (x, i) => { const p = x.s.b[i]; return !!p && cv(p) === x.s.cur; },
  ziel(x, i, pos) { const w = CA.sel < 0 ? [] : cLeg(x).filter(m => (m & 63) === CA.sel && (m >> 6 & 63) === i); if (!w.length) return false; CA.drop = pos ? { t: i, x: pos.x, y: pos.y, at: x.now } : null; if (w[0] >> 12 & 7) { CA.prom = { f: CA.sel, t: i, at: x.now }; return true; } x.act({ k: 'mv', f: CA.sel, t: i, p: 0 }); return true; } };
/* Auswahl beim Umwandeln: vier Figuren in einer Leiste über dem Brett */
const WAHL = [5, 4, 3, 2], pGeo = g => { const w = Math.min(76, (g.bw - 24) / 4), W = w * 4 + 24; return { w, x: g.x0 + g.bw / 2 - W / 2, y: g.y0 + g.bh / 2 - w * .8, W, H: w * 1.6 }; };
MP.add({ id: 'schachnet', title: 'Schach online', desc: 'Der König darf fallen, das WLAN nicht.', min: 2, max: 2, _cfg: CFG, _perft: d => perft(sPos({ b: START(), cur: 0, ca: 15, ep: -1 }), d), _fen: (b, cur, ca, ep, d) => perft(sPos({ b, cur, ca, ep }), d),
  init: pl => { const s = { b: START(), order: pl.map(p => p.id), cur: 0, ca: 15, ep: -1, hm: 0, n: 0, lm: null, cap: [[], []], hi: [], ch: false, end: '', w: -1 }; s.hi.push(sKey(sPos(s))); return s; },
  turn: s => !okC(s) || s.end ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okC(s) || typeof pid !== 'string' || !isObj(a) || a.k !== 'mv' || !int(a.f, 0, 63) || !int(a.t, 0, 63) || !(a.p === 0 || int(a.p, 2, 5))) return false; if (s.end || s.order[s.cur] !== pid || !botOk(pl, pid, a)) return false;
    const m = sLeg(sPos(s)).find(q => (q & 63) === a.f && (q >> 6 & 63) === a.t && (q >> 12 & 7) === a.p); return m === undefined ? false : sZug(s, m); },
  bot(s, pid) { if (!okC(s) || s.end || s.order[s.cur] !== pid) return null; const P = sPos(s), l = sOrd(P, sLeg(P)); if (!l.length) return null; let m = l[0]; const ns = s.n < 8 ? 24 : 8;
    try { const vorn = SE.ev(P) > 60, nz = l.map(c => { let z = Math.random() * ns; if (s.hi.length > 3) { const u = sMk(P, c); if (u) { if (s.hi.includes(sKey(P))) z -= vorn ? 90 : -4; sUn(P, u); } } return z; }); m = denk(P, SE, l.slice(), nz, ns); } catch (e) { m = l[0]; }
    return { k: 'mv', f: m & 63, t: m >> 6 & 63, p: m >> 12 & 7, bt: BOT }; },
  result(s) { if (!okC(s) || !s.end) return null; const z = Math.ceil(s.n / 2); if (s.w < 0) return { winner: null, pts: 0, lines: [{ patt: 'Patt – kein Zug, kein Schach', 50: 'Remis – 50 Züge ohne Schlag und Bauernzug', mat: 'Remis – zu wenig Material zum Matt', rep: 'Remis – dreimal dieselbe Stellung' }[s.end] || 'Remis'] };
    return { winner: s.order[s.w], pts: 300 + Math.max(0, 60 - z) * 5, lines: ['Schachmatt nach ' + z + (z === 1 ? ' Zug' : ' Zügen')] }; },
  draw(x) { if (!okC(x.s)) throw new Error('bad state'); R(() => drawC(x)); },
  down(x, m, e) { CA.pt = !!CA.prom; if (!CA.prom) EIN.down(CA, x, m, e, CI); }, move: (x, m, e) => EIN.move(CA, x, m, e, CI),
  up(x, m, e) { const q = CA.prom; if (q) { if (!CA.pt) return; const p = pGeo(geo8(x)), k = Math.floor((m.x - p.x - 12) / p.w); CA.prom = null; if (myC(x) && k >= 0 && k < 4 && m.y > p.y - 10 && m.y < p.y + p.H + 10) x.act({ k: 'mv', f: q.f, t: q.t, p: WAHL[k] }); else { CA.sel = -1; CA.drop = null; } return; } EIN.up(CA, x, m, e, CI); } });
function START() { const g = [4, 2, 3, 5, 6, 3, 2, 4]; return [...g.map(p => p + 6), ...Array(8).fill(7), ...Array(32).fill(0), ...Array(8).fill(1), ...g]; }
/* Figuren: gedrechselt aus Elfenbein und Onyx mit Goldringen – dieselbe Formensprache wie in chess.html */
const PROF = [null, { p: [[.2, .16], [.12, .30], [.09, .42], [.17, .46], [.17, .49], [.08, .52]], k: 'ball' }, { p: [[.25, .16], [.2, .2], [.2, .24]], k: 'horse' }, { p: [[.23, .16], [.13, .32], [.095, .58], [.18, .62], [.18, .655], [.085, .685]], k: 'mitre' }, { p: [[.25, .16], [.21, .22], [.18, .60], [.24, .66], [.24, .84]], k: 'rook' }, { p: [[.25, .16], [.14, .34], [.095, .68], [.18, .73], [.18, .765], [.11, .80], [.21, 1.0]], k: 'crown' }, { p: [[.26, .16], [.15, .34], [.1, .70], [.19, .76], [.19, .795], [.12, .83], [.2, 1.04], [.2, 1.07]], k: 'cross' }];
const PB = [[.36, 0], [.36, .065], [.31, .095], [.27, .13]], MAT = [{ a: '#fffaf0', b: '#efe3c6', c: '#b9a47a', d: '#7a6646' }, { a: '#776d60', b: '#302b25', c: '#181511', d: '#050404' }];
const figur = (p, U) => spr('b1f' + p, U, U * 1.62, (g, w, h) => { const v = cv(p), F = MAT[v], P0 = PROF[p - 6 * v], X = q => U / 2 + q * U, Y = q => h - U * .13 - q * U, au = v === 1;
  const hg = (a, b) => { const q = g.createLinearGradient(X(a), 0, X(b), 0); [[0, F.d], [.22, F.b], [.38, F.a], [.62, F.b], [.88, F.c], [1, F.d]].forEach(z => q.addColorStop(...z)); return q; }, kugel = (x, y, r, a = '#fff1c0', b = '#9c7a24') => { const q = g.createRadialGradient(x - r * .35, y - r * .4, 0, x, y, r * 1.1); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const ring = (b, y, gold) => { g.beginPath(); g.ellipse(X(0), Y(y), b * U, b * U * .28, 0, 0, PI); if (gold) { const q = g.createLinearGradient(X(-b), 0, X(b), 0); q.addColorStop(0, '#6e5418'); q.addColorStop(.35, '#fff1c0'); q.addColorStop(.7, '#b8922f'); q.addColorStop(1, '#5a4214'); g.strokeStyle = q; g.lineWidth = Math.max(1, U * .034); } else { g.strokeStyle = v ? 'rgba(246,227,161,.3)' : 'rgba(120,96,56,.5)'; g.lineWidth = Math.max(.8, U * .014); } g.stroke(); };
  const pr = PB.concat(P0.p), rumpf = () => { g.beginPath(); g.moveTo(X(-.36), Y(0)); g.ellipse(X(0), Y(0), .36 * U, .108 * U, 0, PI, 0, true); for (const [a, y] of pr) g.lineTo(X(a), Y(y)); for (let k = pr.length - 1; k >= 0; k--) g.lineTo(X(-pr[k][0]), Y(pr[k][1])); g.closePath(); };
  rumpf(); g.fillStyle = hg(-.36, .36); g.fill(); g.strokeStyle = v ? 'rgba(212,175,55,.5)' : 'rgba(70,50,20,.55)'; g.lineWidth = Math.max(.7, U * .014); g.stroke();
  g.fillStyle = v ? 'rgba(255,240,205,.12)' : 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(X(0), Y(.13), .27 * U, .07 * U, 0, 0, TAU); g.fill(); rumpf(); g.save(); g.clip(); g.fillStyle = hg(-.36, .36); g.globalAlpha = .75; g.fillRect(X(-.27), Y(.6), U * .54, U * .47); g.restore();
  ring(.36, .065, false); ring(.31, .095, true); for (let k = 0; k < P0.p.length - 1; k++) { const a = P0.p[k], b = P0.p[k + 1]; if (Math.abs(a[0] - b[0]) < .005 && a[0] > .15) ring(a[0], (a[1] + b[1]) / 2, true); }
  const kp = P0.k; if (kp === 'ball') { const cx = X(0), cy = Y(.63), r = .15 * U, q = g.createRadialGradient(cx - r * .4, cy - r * .45, r * .05, cx, cy, r); q.addColorStop(0, F.a); q.addColorStop(.5, F.b); q.addColorStop(1, F.d); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.strokeStyle = v ? 'rgba(212,175,55,.45)' : 'rgba(70,50,20,.45)'; g.lineWidth = Math.max(.6, U * .012); g.stroke(); }
  if (kp === 'rook') { const e = (r, y, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(X(0), Y(y), r * U, r * U * .3, 0, 0, TAU); g.fill(); }; g.fillStyle = hg(-.25, .25); g.fillRect(X(-.25), Y(.92), U * .5, U * .2); e(.25, .92, v ? '#4a443b' : '#fff8e6'); e(.17, .915, v ? '#080706' : '#8f7c58'); g.fillStyle = v ? '#0a0908' : '#6f5c3a'; for (const q of [-.17, -.03, .11]) g.fillRect(X(q), Y(.86), U * .065, U * .085); ring(.24, .69, true); }
  if (kp === 'mitre') { const cx = X(0), cy = Y(.86), a = .15 * U, b = .2 * U; g.beginPath(); g.moveTo(cx, cy - b * 1.15); g.bezierCurveTo(cx + a * 1.3, cy - b * .4, cx + a * 1.1, cy + b * .9, cx, cy + b); g.bezierCurveTo(cx - a * 1.1, cy + b * .9, cx - a * 1.3, cy - b * .4, cx, cy - b * 1.15); g.fillStyle = hg(-.17, .17); g.fill(); g.strokeStyle = v ? 'rgba(212,175,55,.5)' : 'rgba(70,50,20,.5)'; g.lineWidth = Math.max(.6, U * .013); g.stroke(); g.strokeStyle = au ? '#d4af37' : '#7a6646'; g.lineWidth = Math.max(1.2, U * .03); g.beginPath(); g.moveTo(cx + a * .6, cy - b * .6); g.lineTo(cx - a * .1, cy + b * .1); g.stroke(); kugel(cx, cy - b * 1.28, U * .05); }
  if (kp === 'crown' || kp === 'cross') { const q = kp === 'crown', y = q ? 1 : 1.07, b = q ? .21 : .2; g.fillStyle = v ? '#3a352d' : '#f6ecd2'; g.beginPath(); g.ellipse(X(0), Y(y), b * U, b * U * .28, 0, 0, TAU); g.fill(); ring(b, y, true);
    if (q) { for (let k = 0; k < 7; k++) { const a = -PI + k / 6 * PI, sx = Math.cos(a) * b, sz = Math.sin(a), bx = X(sx * 1.05), by = Y(y + .12) - sz * U * .05; g.strokeStyle = au ? '#d4af37' : '#a98f5c'; g.lineWidth = Math.max(1.2, U * .032); g.beginPath(); g.moveTo(X(sx * .9), Y(y) - sz * U * .04); g.lineTo(bx, by); g.stroke(); kugel(bx, by, U * .038); } g.fillStyle = hg(-.12, .12); g.beginPath(); g.ellipse(X(0), Y(y + .04), U * .12, U * .1, 0, PI, 0); g.fill(); kugel(X(0), Y(y + .18), U * .062); }
    else { g.fillStyle = hg(-.14, .14); g.beginPath(); g.ellipse(X(0), Y(y + .02), U * .15, U * .12, 0, PI, 0); g.fill(); const c = g.createLinearGradient(X(-.1), 0, X(.1), 0); c.addColorStop(0, '#7a5a1c'); c.addColorStop(.4, '#fff1c0'); c.addColorStop(1, '#9c7a24'); g.fillStyle = c; g.fillRect(X(-.034), Y(y + .36), U * .068, U * .25); g.fillRect(X(-.1), Y(y + .29), U * .2, U * .06); g.strokeStyle = 'rgba(60,40,8,.5)'; g.lineWidth = .7; g.strokeRect(X(-.034), Y(y + .36), U * .068, U * .07); } }
  if (kp === 'horse') { const pts = [[.2, .24], [.22, .42], [.2, .58], [.21, .74], [.17, .9], [.09, 1.0], [.06, 1.1], [0, 1.0], [-.1, .95], [-.22, .83], [-.29, .73], [-.27, .66], [-.19, .65], [-.08, .70], [-.03, .62], [-.12, .5], [-.17, .36], [-.2, .24]]; g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); g.closePath(); g.lineJoin = 'round'; g.fillStyle = hg(-.29, .24); g.fill(); g.strokeStyle = v ? 'rgba(212,175,55,.65)' : 'rgba(70,50,20,.6)'; g.lineWidth = Math.max(.8, U * .018); g.stroke();
    g.strokeStyle = au ? '#d4af37' : '#a5823a'; g.lineWidth = Math.max(1.5, U * .035); g.beginPath(); for (let k = 0; k < 5; k++) { g.moveTo(X(.13 - k * .008), Y(.46 + k * .1)); g.lineTo(X(.21 - k * .012), Y(.51 + k * .1)); } g.stroke(); g.fillStyle = au ? '#f6e3a1' : '#2a1d10'; g.beginPath(); g.arc(X(-.08), Y(.85), Math.max(1.2, U * .03), 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(-.27), Y(.7)); g.lineTo(X(-.17), Y(.72)); g.stroke(); }
  g.globalCompositeOperation = 'source-atop'; const gl = g.createLinearGradient(X(-.2), 0, X(-.04), 0); gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(.5, v ? 'rgba(255,240,210,.28)' : 'rgba(255,255,255,.5)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, U, h); g.globalCompositeOperation = 'source-over'; });
function figAt(p, cx, cy, cs, o = {}) { const U = Math.round(cs * .94), h = U * 1.62, l = o.lift || 0, sc = o.sc || 1, a = o.a == null ? 1 : o.a, fy = cy + cs * .3; if (o.shadow !== false) shadowAt(cx + cs * .06 + l * .25, fy + cs * .02 + l * .12, cs * .4 * sc * (1 + l / cs * .2), a * (1 - Math.min(.55, l / cs * .5)));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, fy - l); if (o.rot) ctx.rotate(o.rot); ctx.scale(sc, sc * (o.sy || 1)); blit(figur(p, U), -U / 2, -(h - U * .13), U, h); ctx.restore(); }
function drawC(x) {
  const s = x.s, g = geo8(x), cs = g.cs, fl = flip(x), now = x.now, rd = RM(), A = CA, lm = s.lm, P = i => at8(g, fl, i); neu(A, x, lm ? lm.t : -1);
  const mine = myC(x), weit = lm ? Math.hypot((lm.f >> 3) - (lm.t >> 3), (lm.f & 7) - (lm.t & 7)) : 0, dur = A.von ? 120 : 220 + weit * 34, age = rd ? 1e9 : now - A.t, kk = rd ? .7 : .5 + .5 * Math.sin(now / 210), spr8 = lm && (lm.p === 2 || lm.p === 8);
  L3.stage({ mat: 'walnut', x: g.x0 - g.pad, y: g.y0 - g.pad, w: g.bw + 2 * g.pad, h: g.bh + 2 * g.pad, r: g.land ? 18 : 12 }); blit(brett8(g, 'sc', fl), g.x0 - g.pad, g.y0 - g.pad, g.bw + 2 * g.pad, g.bh + 2 * g.pad);
  const wert = v => s.cap[v].reduce((n, p) => n + [0, 1, 3, 3, 5, 9, 0][p - 6 * cv(p)], 0), vor = wert(0) - wert(1); const ic = (i, cx, cy, r) => figAt(i ? 12 : 6, cx, cy + r * .5, r * 1.5, { shadow: false }); ic.sub = i => (i ? 'SCHWARZ' : 'WEISS') + ((i ? -vor : vor) > 0 ? ' · +' + Math.abs(vor) : ''); schilder(x, g, ic);
  if (lm) { const f = P(lm.f), t = P(lm.t); feldGlanz(f[0], f[1], cs, '246,205,90', .26); feldGlanz(t[0], t[1], cs, '246,205,90', .36); }
  const kq = s.ch ? s.b.indexOf(s.cur ? 12 : 6) : -1; if (kq >= 0 && age > dur) { const [px, py] = P(kq); feldGlanz(px, py, cs, '224,44,68', .32 + .25 * kk); L3.glow(px, py, cs * .95, '#e0344c', .3 + .35 * kk); }
  const ka = mine && A.sel >= 0 && !A.prom ? cLeg(x).filter(m => (m & 63) === A.sel) : [], zieh = A.d && A.d.mv && mine ? A.d.i : -1, sp = g.land ? 21 : 20;
  if (A.sel >= 0 && mine) { const [px, py] = P(A.sel); feldGlanz(px, py, cs, '246,227,161', .38); }
  const zl = new Set(ka.map(m => m >> 6 & 63)); zl.forEach(t => { const [px, py] = P(t); if (t === A.hov) feldGlanz(px, py, cs, '246,227,161', .34); if (!s.b[t]) zielPunkt(px, py, cs, now, false); });
  for (const v of [0, 1]) { const n = s.cap[v].length - (lm && lm.x && v === cv(lm.p) && age < dur * .7 + 460 ? 1 : 0); for (let k = 0; k < n; k++) { const q = ablage(x, g, v, k, sp, 8); figAt(s.cap[v][k], q[0], q[1], g.land ? 25 : 24, { shadow: false }); } }
  const wall = lm && lm.c ? (lm.t > lm.f ? [lm.t + 1, lm.t - 1] : [lm.t - 2, lm.t + 1]) : null;
  for (let k = 0; k < 64; k++) { const i = fl ? 63 - k : k, p = s.b[i]; let [px, py] = P(i), o;
    if (lm && lm.x && i === lm.q && age < dur * .7) figAt(lm.x, px, py, cs);
    if (!p) continue; if (i === zieh) { figAt(p, px, py, cs, { a: .28, shadow: false }); continue; } if (lm && i === lm.t && age < dur) continue;
    if (lm && i === lm.t) { const t = age - dur; if (!A.land) { A.land = 1; klack(lm.x ? .1 : .07); K.fx.burst(px, py + cs * .3, { n: lm.x ? 12 : 5, speed: lm.x ? 150 : 60, life: 420, size: .5, gravity: 80 }); if (lm.r) { K.beep(520, 1040, .3, 'triangle', .06); K.fx.sparkle(px - cs * .5, py - cs * .8, cs, cs, 16); } if (s.ch) K.beep(330, 220, .22, 'sawtooth', .04); } if (t < 240) o = { lift: hops(t / 240) * cs * .14 }; if (lm.r && t < 700) L3.glow(px, py - cs * .2, cs, '#f6e3a1', .6 * (1 - t / 700)); }
    if (wall && i === wall[1] && age < dur + 180) { const u = cl((age - 90) / dur), a = P(wall[0]); px = mix(a[0], px, EIO(u)); py = mix(a[1], py, EIO(u)); o = { lift: Math.sin(u * PI) * cs * .3 }; }
    if (i === A.sel && mine) o = { lift: cs * .12 * (rd ? 1 : EB((now - A.pk) / 200)) }; if (s.end === 'matt' && p === (s.w ? 6 : 12)) { const u = rd ? 1 : EO((age - dur - 250) / 600); if (u > 0) { figAt(p, px - cs * .28 * u, py, cs, { rot: 1.36 * K.bounce(u) }); continue; } }
    if (zl.has(i)) zielPunkt(px, py, cs, now, true); figAt(p, px, py, cs, o); }
  if (lm && lm.x) { const t = age - dur * .7; if (t >= 0 && t < 460) { const v = cv(lm.p), u = t / 460, z = ablage(x, g, v, s.cap[v].length - 1, sp, 8), [px, py] = flug(P(lm.q), z, u, cs * .9); figAt(lm.x, px, py, mix(cs, 25, EIO(u)), { rot: u * TAU * (v ? -1 : 1), shadow: false }); } }
  if (lm && age < dur) { const u = age / dur, a = A.von ? [A.von.x, A.von.y] : P(lm.f), b = P(lm.t); figAt(lm.p, mix(a[0], b[0], EIO(u)), mix(a[1], b[1], EIO(u)), cs, { lift: Math.sin(u * PI) * cs * (A.von ? .08 : spr8 ? .75 : .26) }); }
  if (zieh >= 0) figAt(s.b[zieh], A.d.x, A.d.y - (A.d.tch ? 22 : 0), cs * 1.12, { lift: cs * .25 });
  jubel(A, s, g); if (A.prom && !mine) A.prom = null;
  if (A.prom) { const q = pGeo(g), u = rd ? 1 : EO((now - A.prom.at) / 200); ctx.fillStyle = `rgba(8,7,6,${.55 * u})`; ctx.fillRect(g.x0, g.y0, g.bw, g.bh); ctx.save(); ctx.globalAlpha = u; L3.plate(q.x, q.y, q.W, q.H, { r: 16, fill: 'rgba(58,48,30,.98)', fill2: 'rgba(20,17,12,.98)' }); WAHL.forEach((p, k) => { const cx = q.x + 12 + (k + .5) * q.w; ctx.fillStyle = 'rgba(246,227,161,.1)'; rrp(ctx, cx - q.w / 2 + 3, q.y + 10, q.w - 6, q.H - 20, 10); ctx.fill(); figAt(p + 6 * s.cur, cx, q.y + q.H * .58, q.w * .82); }); ctx.restore(); T('Bauer wird zu …', g.W / 2, q.y - 12, 15, '#f6e3a1', 'center', '600'); }
  if (!s.end) { status(x, g, mine ? (A.prom ? 'Such dir was Schönes aus' : s.ch ? 'Schach! Rette deinen König' : 'Du bist dran') : zieht(x) + (s.ch ? ' steht im Schach' : ' ist dran'), mine); if (s.hm >= 80) T('Remis in ' + Math.ceil((100 - s.hm) / 2) + ' Zügen', g.W / 2, g.sy + 18, 12, '#8f8571', 'center', '600'); }
}
})();
