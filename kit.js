/* lux.arcade – gemeinsames Mini-Framework für Canvas-Spiele (Menü, Buttons, Overlay, Ton) */
window.Kit = (() => {
'use strict';
const cv = document.getElementById('c');
if (!cv) { window.Kit = { cv: null, ctx: null, layout() {}, run() {}, menu() {}, over() {}, go() {}, home() {}, button() {}, circle() {}, txt() {}, stxt() {}, addBtn() {}, btnFx: () => ({ h: 0, p: -1e9, hold: 0, pulse: 0, sc: 1 }), hover: () => false, beep() {}, toggleSound() {}, audio() {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), ease: t => t, rnd: n => 0, bounce: t => t, gold: () => '#d4af37', shade: h => h, rr() {}, bg() {}, withCtx(c, fn) { fn(); }, fx: { reduced: true, shake() {}, burst() {}, pop() {}, ripple() {}, sparkle() {}, celebrate() {}, flash() {}, shine() {}, count: (i, v) => v, begin() {}, overlay() {}, shakeOffset: () => false, tween: (o, p) => { Object.assign(o, p); }, EASE: { back: t => t, inout: t => t, out: t => t } }, muted: false, W: 400, H: 640, land: false, buttons: [], scene: 'menu', t0: performance.now(), ptr: { x: -99, y: -99, on: false, down: false, t: 0 }, game: null, frameNow: performance.now(), dt: .016, PAL: { onyx: '#0b0a09', ivory: '#f4ecd8', gold: '#d4af37' }, auto: false, accent: '#fff', scale: 1, q: 1 }; return window.Kit; }
let ctx = cv.getContext('2d');
const FONT = 'Bricolage Grotesque,system-ui,sans-serif';
const SERIF = 'Bricolage Grotesque,system-ui,sans-serif';
const K = { cv, ctx, q: 1, scale: 1, ptr: { x: -99, y: -99, on: false, down: false, t: 0 }, FONT, SERIF, W: 400, H: 640, land: false, buttons: [], scene: 'menu', t0: performance.now(), muted: false, game: null, frameNow: performance.now(), dt: .016 };
try { K.auto = new URLSearchParams(location.search).has('los'); } catch (e) {}
try { K.muted = localStorage.getItem('bpd-muted') === '1'; } catch (e) {}
const clamp = K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
K.ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
K.rnd = n => Math.floor(Math.random() * n);
K.bounce = t => { t = clamp(t, 0, 1); if (t < 1 / 2.75) return 7.5625 * t * t; if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + .75; if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + .9375; return 7.5625 * (t -= 2.625 / 2.75) * t + .984375; };
const ease = K.ease;
K.PAL = window.LUX_PAL || { onyx: '#0b0a09', ivory: '#f4ecd8', gold: '#d4af37' };
try { try { K.fx = window.LuxFX ? LuxFX.init(K) : null; } catch (e) { K.fx = null; } } catch (e) { K.fx = null; }
const fx = K.fx || { reduced: true, shake() {}, burst() {}, pop() {}, ripple() {}, sparkle() {}, celebrate() {}, flash() {}, shine() {}, count: (i, v) => v, begin() {}, overlay() {}, shakeOffset: () => false, tween: (o, p) => { Object.assign(o, p); } };
if (!K.fx) { K.fx = fx; K.tween = fx.tween; }

K.withCtx = (c, fn) => { const p = ctx; ctx = c; K.ctx = c; try { fn(); } finally { ctx = p; K.ctx = p; } };
K.layout = () => {
  const ww = innerWidth, wh = innerHeight, asp = ww / wh, S = Math.max(1, Math.min(3, devicePixelRatio || 1) * K.q);
  cv.width = Math.round(ww * S); cv.height = Math.round(wh * S);
  K.land = asp > 1.2;
  if (K.land) { K.H = 640; K.W = K.H * asp; }
  else { const base = asp > 0.68 ? 720 : 640; K.W = Math.max(400, base * asp); K.H = Math.max(base, K.W / asp); }
  K.scale = cv.width / K.W; window.__luxScale = K.scale; ctx.setTransform(K.scale, 0, 0, K.scale, 0, 0);
};
addEventListener('resize', K.layout);

let actx = null;
K.audio = () => { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} };
K.beep = (f, f2, d, type = 'triangle', v = 0.07, delay = 0) => {
  if (type === 'sawtooth' && f2 < f && !K.muted) fx.shake(5, 300);
  if (K.muted || !actx) return;
  try { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d); } catch (e) {}
};
K.toggleSound = () => { K.muted = !K.muted; try { localStorage.setItem('bpd-muted', K.muted ? '1' : '0'); } catch (e) {} K.audio(); K.beep(600, 900, .1, 'sine', .05); };

K.rr = (x, y, w, h, r) => { r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
const tp = new Map();
K.txt = (t, x, y, size, col = '#fff', al = 'center', w = '800') => {
  ctx.font = `${w} ${size}px ${FONT}`; ctx.textAlign = al; ctx.fillStyle = col;
  if (size >= 28 && !fx.reduced && typeof t === 'string' && t.length < 9) { const c0 = t.charCodeAt(0);  /* große Zahlen (Punkte) poppen beim Anstieg */
    if (c0 > 47 && c0 < 58) { const k = (x | 0) * 4096 + (y | 0), v = +t; let e = tp.get(k); if (!e) { if (tp.size > 80) tp.clear(); e = { v, t0: -1e9 }; tp.set(k, e); } else if (v !== e.v) { if (v > e.v && v - e.v < 100000) e.t0 = K.frameNow; e.v = v; }
      const a = K.frameNow - e.t0; if (a < 300) { const s = 1 + .22 * Math.sin(Math.PI * a / 300); ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillText(t, 0, 0); ctx.restore(); return; } } }
  ctx.fillText(t, x, y); };
const sc = {};
/* Flaches Gold statt Verlauf (Richtung „Automat“). Name und Aufruf bleiben, damit die Spiele nichts merken. */
K.gold = () => '#d4af37';
K.goldGrad = (y0, y1) => { const m = ctx.__gc || (ctx.__gc = new Map()), k = Math.round(y0 * 4) * 65536 + Math.round(y1 * 4); let g = m.get(k); if (g) return g; if (m.size > 200) m.clear(); g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#f6e3a1'); g.addColorStop(.5, '#d4af37'); g.addColorStop(1, '#9c7a24'); m.set(k, g); return g; };
K.stxt = (t, x, y, size, col = '#f4ecd8', al = 'center', w = '800') => { if (w === '400') w = '800'; ctx.font = `${w} ${size}px ${SERIF}`; ctx.textAlign = al; ctx.fillStyle = col; ctx.fillText(t, x, y); };
K.shade = (hex, f) => { const k = hex + f; if (sc[k]) return sc[k]; const n = parseInt(hex.slice(1), 16), c = v => Math.round(clamp(f > 1 ? v + (255 - v) * (f - 1) : v * f, 0, 255)); return sc[k] = `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; };

K.accent = '#ffffff';
/* Hintergrund: Lux3D-Raum (Spotlicht, Paneele, Vignette – gecacht), sonst schlichtes Onyx */
K.bg = (c0, c1, c2, accent) => { K.accent = accent || '#fff'; if (window.Lux3D && ctx === K.ctx && !ctx.canvas.__off) { try { window.Lux3D.room(); return; } catch (e) {} } ctx.fillStyle = '#0b0a09'; ctx.fillRect(0, 0, K.W, K.H); };
/* Buttons: Zustand pro Position (Hover, Druck-Puls, Halten); Treffer-Objekte werden wiederverwendet. */
const bst = new Map(), bpool = []; let bn = 0;
const bstate = (x, y, w, h) => { const k = (Math.round(x) * 7919 + Math.round(y) * 104729 + Math.round(w)) | 0; let s = bst.get(k); if (!s) { if (bst.size > 300) bst.clear(); s = { h: 0, p: -1e9, hold: 0 }; bst.set(k, s); } return s; };
K.addBtn = (x, y, w, h, action, st) => { const b = bpool[bn] || (bpool[bn] = {}); bn++; b.x = x; b.y = y; b.w = w; b.h = h; b.action = action; b.st = st; K.buttons.push(b); return b; };
K.hover = (x, y, w, h) => K.ptr.on && K.ptr.x >= x && K.ptr.x <= x + w && K.ptr.y >= y && K.ptr.y <= y + h;
/* liefert Skalierung (<1 gedrückt, >1 Hover) und Puls 0..1 und aktualisiert den Zustand */
K.btnFx = (x, y, w, h) => { const st = bstate(x, y, w, h), now = K.frameNow, dt = K.dt || .016, over = K.hover(x - w / 2, y - h / 2, w, h);
  st.h += ((over ? 1 : 0) - st.h) * Math.min(1, dt * 14); st.hold += ((K.ptr.down && over ? 1 : 0) - st.hold) * Math.min(1, dt * 24); const age = now - st.p; st.pulse = age < 260 ? Math.sin(Math.PI * age / 260) : 0;
  st.sc = fx.reduced ? 1 : 1 + .022 * st.h - .05 * st.pulse - .025 * st.hold; return st; };
const RAW = fn => (window.__luxRaw ? window.__luxRaw(fn) : fn()); // Farben genau so zeichnen, nicht auf die Juwelen-Palette ziehen
K.button = (label, x, y, w, h, action, o = {}) => {
  const a = o.a === undefined ? 1 : o.a; if (a <= .02) return; const dy = o.dy || 0, st = K.btnFx(x, y + dy, w, h);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y + dy); if (st.sc !== 1) ctx.scale(st.sc, st.sc);
  const rad = Math.min(h / 2, 28); RAW(() => { ctx.fillStyle = o.primary ? (st.h > .3 ? '#f3ebdd' : '#d4af37') : (st.h > .3 ? '#3a342a' : '#2b261f'); K.rr(-w / 2, -h / 2, w, h, rad); ctx.moveTo(0, 0); /* zweiter Teilpfad: depth.js lässt die Fläche dann flach */ ctx.fill(); });
  if (st.pulse > .01) { ctx.globalAlpha = a * st.pulse * .22; ctx.fillStyle = '#f3ebdd'; K.rr(-w / 2, -h / 2, w, h, rad); ctx.moveTo(0, 0); ctx.fill(); ctx.globalAlpha = a; }
  K.txt(String(label == null ? '' : label).replace(/^[^\wÄÖÜäöü]+\s*/, ''), 0, h * .17, o.size ? Math.min(o.size, 20) : h * .36, o.primary ? '#0b0a09' : '#f3ebdd', 'center', '700'); ctx.restore();
  if (a > .6 && typeof action === 'function') K.addBtn(x - w / 2, y + dy - h / 2, w, h, action, st);
};
K.circle = (label, x, y, action) => {
  const st = K.btnFx(x, y, 44, 44); ctx.save(); ctx.translate(x, y); if (st.sc !== 1) ctx.scale(st.sc, st.sc); ctx.strokeStyle = 'rgba(212,175,55,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.stroke();
  if (st.h > .02 || st.pulse > .02) { ctx.globalAlpha = Math.min(1, st.h * .6 + st.pulse * .5); ctx.strokeStyle = '#f6e3a1'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  K.txt(label, 0, 6, 16, '#e8d08a', 'center', '400'); ctx.restore(); K.addBtn(x - 22, y - 22, 44, 44, action, st);
};
K.home = () => { const f = location.pathname.split('/').pop().replace(/\.html$/, ''), q = new URLSearchParams(location.search).get('g'), id = (f === 'play' || f === 'mp') ? q : f === '2048' ? 'g2048' : f; location.href = id && /^[a-z0-9-]+$/.test(id) ? 'spiele/' + id + '.html' : 'games.html'; };
/* Zuletzt gewählte Schwierigkeit je Spiel merken (nur lokal), damit der Direktstart sie übernimmt */
const lvKey = () => 'lx-stufe-' + location.pathname.split('/').pop().replace(/\.html$/, '');
K.savedLevel = (def, min, max) => { try { const v = parseInt(localStorage.getItem(lvKey()), 10); return v >= min && v <= max ? v : def; } catch (e) { return def; } };
K.saveLevel = v => { try { localStorage.setItem(lvKey(), String(v)); } catch (e) {} return v; };
K.go = s => { K.scene = s; K.t0 = performance.now(); };

// Menü (minimal). o: {rows:['MEMORY'], pal, sub, play, game, best, extra:[{label,fn}]}
K.menu = (now, o) => {
  o = o || {};
  const rows = Array.isArray(o.rows) && o.rows.length ? o.rows.map(r => String(r == null ? '' : r)) : ['LUX'];
  const { W, H } = K, t = now - K.t0, maxl = Math.max(1, ...rows.map(r => r.length)), s = Math.min(K.land ? 54 : 64, (W - 48) / (maxl * .66)), top = K.land ? 70 : Math.max(110, H * .14);
  /* Direktstart: Wer auf der Website „Spielen“ tippt, landet mit ?los=1 im laufenden Spiel statt in diesem Menü.
     Über das Haus-Symbol im Spiel kommt man hierher zurück (Stufe, Ton, Bestenliste). */
  if (K.auto) { K.auto = false; if (typeof o.play === 'function') { o.play(); return; } }
  const fi = ease(t / 500);
  ctx.globalAlpha = fi; K.txt('lux.arcade', W / 2, top - s * .95, 15, '#f3ebdd', 'center', '800');
  rows.forEach((w, r) => { const yy = top + r * s * 1.05 + (1 - fi) * 14; K.stxt(w, W / 2, yy, s, K.gold(yy - s * .8, yy), 'center', '400'); });
  const bottom = top + (rows.length - 1) * s * 1.05; 
  { /* Untertitel: passt er nicht in die Breite, am Punkt in der Mitte auf zwei Zeilen teilen */
    const sub = o.sub == null ? '' : String(o.sub); ctx.font = `500 15px ${FONT}`; const fit = ctx.measureText(sub).width <= W - 24, ps = sub.split(' · '), m = Math.ceil(ps.length / 2);
    const lines = fit || ps.length < 2 ? [sub] : [ps.slice(0, m).join(' · '), ps.slice(m).join(' · ')], lw = Math.max(...lines.map(l => ctx.measureText(l).width)), fs = Math.min(15, 15 * (W - 24) / lw);
    lines.forEach((l, i) => K.txt(l, W / 2, bottom + (lines.length > 1 ? 34 : 44) + i * 20, fs, '#b9b0a0', 'center', '500')); } ctx.globalAlpha = 1;
  const ready = t - 250, e = i => ease((ready - i * 70) / 400), dy = i => (1 - e(i)) * 20;
  const bw = Math.min(280, W - 80), nBtn = 4 + ((o.extra || []).length), bh0 = K.land ? 44 : 52;
  /* Kompakt-Layout: auf kurzen Querformat-Bildschirmen (Smartphone quer) würden die Buttons sonst unten herauslaufen */
  const bh = (bottom + 104 + nBtn * (bh0 + 10) + 36 > H && H < 560) ? Math.max(36, bh0 - 8) : bh0;
  const gap = bh === bh0 ? 10 : 8;
  let yy = Math.min(bottom + 104, H - (nBtn * (bh + gap) + 40)); yy = Math.max(yy, bottom + 64);
  const user = (() => { try { return (typeof Arcade !== 'undefined' && Arcade && typeof Arcade.user === 'function') ? Arcade.user() : null; } catch (e) { return null; } })(); let i = 0;
  const add = (label, fn, opt = {}) => { if (typeof fn !== 'function') return; K.button(label, W / 2, yy, bw, bh, fn, { a: e(i), dy: dy(i), size: 18, primary: opt.primary }); yy += bh + gap; i++; };
  add('Spielen', o.play, { primary: true });
  (o.extra || []).forEach(x => { try { add(x.label(), x.fn); } catch (e) {} });
  add('Bestenliste', () => { try { if (typeof Arcade !== 'undefined' && Arcade && typeof Arcade.openBoard === 'function') Arcade.openBoard(o.game); } catch (e) {} });
  add(user ? (user.pro ? '(PRO) ' : '') + String(user.name || 'Spieler').split(' ')[0].slice(0, 14) : 'Anmelden', () => { try { if (typeof Arcade === 'undefined' || !Arcade) return; if (user && typeof Arcade.openBoard === 'function') Arcade.openBoard(o.game); else if (typeof Arcade.login === 'function') Arcade.login(); } catch (e) {} });
  add(K.muted ? 'Ton: Aus' : 'Ton: An', K.toggleSound);
  let best = '–'; try { const b = o.best ? o.best() : 0; best = Number.isFinite(+b) ? Math.max(0, Math.min(1e9, Math.round(+b))) : '–'; } catch (e) {}
  ctx.globalAlpha = e(Math.max(0, i - 1)); K.txt('Rekord  ' + best, W / 2, Math.min(H - 16, yy + 18), 14, '#b8995a', 'center', '600'); ctx.globalAlpha = 1;
  K.circle('⌂', 34, 34, K.home);
};
// Ergebnis-Karte (einheitlicher lux.arcade-Abschied). o: {at, title, big, lines:[], again, game, accent, time (Sekunden), record}
const fmtTime = s => { s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
K.over = (now, o) => {
  o = o || {};
  const { W, H } = K, at = Number.isFinite(+o.at) ? +o.at : now, el = Math.max(0, now - at), t = ease(el / 400), pop = fx.reduced ? 1 : .94 + .06 * (el > 0 ? (K.fx.EASE ? K.fx.EASE.back(clamp(el / 520, 0, 1)) : 1) : 0);
  const rawLines = Array.isArray(o.lines) ? o.lines : [];
  if (K._ovAt !== at && el >= 0) { K._ovAt = at; K._ovRec = !!(o.record || rawLines.some(l => /neuer rekord|new record/i.test(String(l)))); fx.celebrate(K._ovRec, W / 2, H / 2 - 222); }
  const rec = K._ovRec, acc = (typeof o.accent === 'string' && o.accent) || '#d4af37';
  const title = String(o.title == null ? 'Fertig' : o.title);
  const lines = rawLines.slice(0, 4).map(l => String(l).replace(/^[^\wÄÖÜäöü]+\s*/, '').slice(0, 44));
  let rw = null; try { if (window.LuxProgress && LuxProgress.lastReward && LuxProgress.lastReward.game === o.game && Date.now() - LuxProgress.lastReward.at < 20000) rw = LuxProgress.lastReward; } catch (e) {}
  if (rw) lines.push('+' + (Math.max(0, Math.floor(+rw.gain) || 0)) + ' XP' + (rw.laurels ? ' · +' + (Math.max(0, Math.floor(+rw.laurels) || 0)) + (rw.laurels === 1 ? ' Lorbeer' : ' Lorbeeren') : ''));
  if (o.time) lines.push('Spielzeit: ' + fmtTime(o.time));
  const all = lines.slice(0, 6);
  const cw = 330, ch = 420, sc = Math.min(1, (W - 20) / cw, (H - 20) / ch);
  ctx.fillStyle = `rgba(8,8,10,${.82 * t})`; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = t; ctx.translate(W / 2, H / 2 + (1 - t) * 24); if (pop !== 1) ctx.scale(pop, pop); ctx.scale(sc, sc);
  ctx.fillStyle = '#14120f'; K.rr(-165, -210, 330, 420, 22); ctx.fill();
  ctx.strokeStyle = rec ? `rgba(246,227,161,${.55 + .2 * Math.sin(now / 420)})` : 'rgba(212,175,55,.4)'; ctx.lineWidth = rec ? 1.6 : 1; ctx.stroke();
  let big = String(o.big == null ? '' : o.big); if (!fx.reduced && /^\d{1,9}$/.test(big)) big = String(Math.round(+big * (1 - Math.pow(1 - clamp((el - 200) / 900, 0, 1), 3))));
  K.stxt(title.length > 16 ? title.slice(0, 18) : title, 0, -136, title.length > 16 ? 26 : 32, '#f4ecd8');
  K.stxt(big, 0, -74, 60, '#d4af37');
  all.forEach((l, i) => K.txt(l, 0, -44 + i * 19, 14, '#9a917f', 'center', '500'));
  ctx.restore();
  const dy = (1 - t) * 24;
  K.button('Nochmal spielen', W / 2, H / 2 + 76 * sc, 230, 52, typeof o.again === 'function' ? o.again : () => { location.href = 'games.html'; }, { primary: true, a: t, dy, size: 18 });
  K.button('Bestenliste', W / 2, H / 2 + 136 * sc, 230, 44, () => { try { if (typeof Arcade !== 'undefined' && Arcade && typeof Arcade.openBoard === 'function') Arcade.openBoard(o.game); } catch (e) {} }, { a: t, dy, size: 16 });
  K.button('Anderes Spiel', W / 2, H / 2 + 184 * sc, 230, 44, () => { location.href = 'games.html'; }, { a: t, dy, size: 16 });
};

// Start: draw(now) wird jedes Bild aufgerufen; h = {down,move,up,key}
K.run = (draw, h = {}) => {
  K.layout();
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * K.W, y: (e.clientY - r.top) / r.height * K.H }; };
  const P = K.ptr, track = (e, down) => { const r = cv.getBoundingClientRect(); P.x = (e.clientX - r.left) / r.width * K.W; P.y = (e.clientY - r.top) / r.height * K.H; P.on = e.pointerType === 'mouse'; if (down !== undefined) P.down = down; };
  cv.addEventListener('pointerdown', e => {
    K.audio(); track(e, true); P.t = performance.now(); const m = pos(e);
    for (let i = K.buttons.length - 1; i >= 0; i--) { const b = K.buttons[i]; if (m.x >= b.x && m.x <= b.x + b.w && m.y >= b.y && m.y <= b.y + b.h) { K.beep(700, 800, .04, 'sine', .04); if (b.st) b.st.p = performance.now(); fx.ripple(m.x, m.y, Math.min(34, b.h * .7)); if (typeof b.action === 'function') { try { b.action(); } catch (err) { console.warn(err); } } return; } }
    if (K.scene === 'play' && h.down) { try { cv.setPointerCapture(e.pointerId); } catch (x) {} try { h.down(m, e); } catch (err) { console.warn(err); } }
  });
  cv.addEventListener('pointermove', e => { track(e); if (K.scene === 'play' && h.move) { try { h.move(pos(e), e); } catch (err) { console.warn(err); } } });
  cv.addEventListener('pointerup', e => { track(e, false); if (K.scene === 'play' && h.up) { try { h.up(pos(e), e); } catch (err) { console.warn(err); } } });
  cv.addEventListener('pointerleave', () => { P.on = false; }); cv.addEventListener('pointercancel', () => { P.on = false; P.down = false; });
  addEventListener('keydown', e => { const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return; /* Tasten im Login-Formular (Leertaste im Passwort, Enter) dürfen kein Spiel starten / den Ton umschalten */
    K.audio(); if (e.code === 'KeyM' && !K.typing) return K.toggleSound(); if (h.key) { try { h.key(e); } catch (err) { console.warn(err); } } });
  let ema = 16, lastQ = 0, lastT = 0;
  /* Erst zeichnen, wenn die Hausschrift da ist (höchstens 0,8 s warten): Spiele legen Text in Bild-Zwischenspeicher ab. */
  const fonts = () => { try { return document.fonts && document.fonts.load ? Promise.race([Promise.all(['400 16px Bricolage Grotesque', '800 16px Bricolage Grotesque'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 800))]).catch(() => {}) : Promise.resolve(); } catch (e) { return Promise.resolve(); } };
  const startLoop = () => { fonts().then(runLoop); };
  const runLoop = () => { (function loop(now) { requestAnimationFrame(loop); now = now || performance.now(); K.frameNow = now; fx.begin(ctx, now); K.dt = fx.dt || .016; K.buttons.length = 0; bn = 0;
    /* adaptive Auflösung: bei dauerhaft langsamen Frames (alte iPads) Renderauflösung stufenweise senken */
    if (lastT) { ema += (Math.min(100, now - lastT) - ema) * .04; if (ema > 30 && now - lastQ > 2500 && K.scale > 1.05 && K.q > .5) { K.q *= .82; lastQ = now; K.layout(); ema = 18; } } lastT = now;
    const age = now - K.t0, S = K.scale, sk = fx.shakeOffset(), zoom = fx.reduced || age > 400 ? 0 : .02 * (1 - ease(age / 400));
    ctx.setTransform(S, 0, 0, S, 0, 0); ctx.globalAlpha = 1;
    if (sk) { ctx.fillStyle = '#0b0a09'; ctx.fillRect(-30, -30, K.W + 60, K.H + 60); ctx.translate(fx._sx, fx._sy); }
    if (zoom) { ctx.translate(K.W / 2, K.H / 2); ctx.scale(1 + zoom, 1 + zoom); ctx.translate(-K.W / 2, -K.H / 2); }
    draw(now);
    ctx.setTransform(S, 0, 0, S, 0, 0); fx.overlay(ctx);
    const fa = fx.reduced ? 0 : 1 - ease(age / 380); if (fa > .01) { ctx.fillStyle = `rgba(11,10,9,${fa})`; ctx.fillRect(0, 0, K.W, K.H); }
  })(); };
  /* Lade-Werbung (ads.js): Spielstart erst nach dem einmaligen Interstitial.
     PRO-Nutzer und Fehler im Werbemodul starten das Spiel sofort – der
     Spielfluss wird nie blockiert. */
  try { if (window.LuxAds && typeof LuxAds.gate === 'function') { LuxAds.gate().then(startLoop, startLoop); return; } } catch (e) {}
  startLoop();
};
return K;
})();
