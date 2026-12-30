/* Paket 6: Solitär (Klondike) und Tagesrätsel (Gold & Rubin) */
(() => {
'use strict';
const M = Mini, K = M.K, ctx = M.ctx, X = K.fx, L = window.Lux3D, TAU = Math.PI * 2;
const RAW = f => (window.__luxRaw ? window.__luxRaw(f) : f()), cl = (v, a, b) => Math.max(a, Math.min(b, v)), rm = () => !!X.reduced;
const SPR = new Map();
const spr = (key, w, h, draw) => { const s = Math.min(3, K.scale || 1), k = key + '|' + Math.round(w * 4) + 'x' + Math.round(h * 4) + '@' + s.toFixed(2); let cv = SPR.get(k);
  if (!cv) { cv = document.createElement('canvas'); cv.__off = 1; cv.width = Math.max(1, Math.ceil(w * s)); cv.height = Math.max(1, Math.ceil(h * s)); const g = cv.getContext('2d'); g.scale(s, s); RAW(() => K.withCtx(g, () => draw(g, w, h))); if (SPR.size > 300) SPR.clear(); SPR.set(k, cv); }
  return cv; };
const rrp = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const zeit = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

/* ===================== Solitär ===================== */
{
const NAME = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'], rot = c => c.s < 2; /* 0 Herz, 1 Karo, 2 Pik, 3 Kreuz */
let stock, waste, found, tab, back, drag, auto, autoT, moves, G, hint = null;
const farbe = (c, s, x, y, r, col) => { c.fillStyle = col; c.beginPath();
  if (s === 0) { c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .7, y - r * 1.3, x, y - r * .4); c.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .1, x, y + r); }
  else if (s === 1) { c.moveTo(x, y - r * 1.15); c.lineTo(x + r * .85, y); c.lineTo(x, y + r * 1.15); c.lineTo(x - r * .85, y); }
  else if (s === 2) { c.moveTo(x, y - r); c.bezierCurveTo(x + r * 1.6, y + r * .1, x + r * .7, y + r * 1.1, x + r * .12, y + r * .45); c.lineTo(x + r * .35, y + r); c.lineTo(x - r * .35, y + r); c.lineTo(x - r * .12, y + r * .45); c.bezierCurveTo(x - r * .7, y + r * 1.1, x - r * 1.6, y + r * .1, x, y - r); }
  else { const q = r * .46; c.arc(x, y - r * .5, q, 0, TAU); c.moveTo(x - r * .5 + q, y + r * .2); c.arc(x - r * .5, y + r * .2, q, 0, TAU); c.moveTo(x + r * .5 + q, y + r * .2); c.arc(x + r * .5, y + r * .2, q, 0, TAU); c.moveTo(x, y - r * .2); c.lineTo(x + r * .32, y + r); c.lineTo(x - r * .32, y + r); }
  c.closePath(); c.fill(); };
const vorn = (v, s, w, h) => spr('sv' + v + '_' + s, w, h, c => { const g = c.createLinearGradient(0, 0, w * .5, h); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#e6d8b8'); c.fillStyle = '#9c8a62'; rrp(c, 0, 0, w, h, w * .11); c.fill(); c.fillStyle = g; rrp(c, .7, .7, w - 1.4, h - 2.2, w * .1); c.fill();
  const ink = s < 2 ? '#a3243a' : '#17140f'; c.fillStyle = ink; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `700 ${w * .36}px ${K.SERIF}`; c.fillText(NAME[v], w * .08, h * .155); farbe(c, s, w * .77, h * .15, w * .13, ink);
  if (v > 10) { c.strokeStyle = 'rgba(156,122,36,.7)'; c.lineWidth = 1; rrp(c, w * .2, h * .32, w * .6, h * .58, w * .06); c.stroke(); c.fillStyle = 'rgba(212,175,55,.2)'; c.fill(); c.fillStyle = ink; c.textAlign = 'center'; c.font = `500 ${w * .52}px ${K.SERIF}`; c.fillText(NAME[v], w / 2, h * .62); }
  else farbe(c, s, w / 2, h * .62, w * .25, ink); });
const hinten = (w, h) => spr('sh', w, h, c => { c.fillStyle = '#c9a24a'; rrp(c, 0, 0, w, h, w * .11); c.fill(); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#7a1c33'); g.addColorStop(1, '#3d0a18'); c.fillStyle = g; rrp(c, 1.6, 1.6, w - 3.2, h - 3.8, w * .09); c.fill(); c.strokeStyle = 'rgba(246,227,161,.55)'; c.lineWidth = .9; rrp(c, w * .12, w * .12, w * .76, h - w * .25, w * .05); c.stroke(); c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); c.strokeRect(-w * .17, -w * .17, w * .34, w * .34); c.fillStyle = '#d4af37'; c.fillRect(-w * .08, -w * .08, w * .16, w * .16); c.restore(); });
const schatten = (w, h) => spr('ss', w + 16, h + 18, c => { c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 6 * (K.scale || 1); c.shadowOffsetY = 3 * (K.scale || 1); c.fillStyle = 'rgba(0,0,0,.45)'; rrp(c, 8, 7, w, h, w * .11); c.fill(); });

const lay = () => { const W = K.W, H = K.H, gp = 5, cw = Math.min((W - 26 - 6 * gp) / 7, H / 7.4), ch = cw * 1.42, w = 7 * cw + 6 * gp, x0 = (W - w) / 2, y0 = 72; return { cw, ch, gp, x0, y0, w, ty: y0 + ch + 16, x: i => x0 + i * (cw + gp), unten: H - 66 }; };
/* Ziellage jeder Karte; lange Stapel rücken enger zusammen */
const ziele = () => { const g = G; stock.forEach((c, i) => { c.tx = g.x(0) - Math.min(3, i * .15); c.ty = g.y0 - Math.min(3, i * .15); });
  waste.forEach((c, i) => { const k = Math.max(0, i - Math.max(0, waste.length - 3)); c.tx = g.x(1) + k * g.cw * .28; c.ty = g.y0; });
  found.forEach((f, j) => f.forEach(c => { c.tx = g.x(3 + j); c.ty = g.y0; }));
  tab.forEach((t, j) => { const zu = t.filter(c => !c.up).length, auf = t.length - zu, platz = g.unten - g.ty - g.ch, a = g.ch * .13, b = Math.min(g.ch * .34, (platz - zu * a) / Math.max(1, auf - 1)); let y = g.ty; t.forEach(c => { c.tx = g.x(j); c.ty = y; y += c.up ? Math.max(9, b) : a; }); }); };
const alle = () => [...stock, ...waste, ...found.flat(), ...tab.flat()];
const merk = () => { back.push({ m: moves, p: [stock, waste, ...found, ...tab].map(p => p.map(c => [c, c.up])) }); if (back.length > 300) back.shift(); };
const zurueck = () => { const b = back.pop(); if (!b || auto) return; const p = b.p.map(q => q.map(([c, u]) => { c.up = u; return c; })); stock = p[0]; waste = p[1]; found = p.slice(2, 6); tab = p.slice(6); moves = b.m + 1; M.beep(420, 320, .07); };
const passtAblage = (c, f) => f.length ? f[f.length - 1].s === c.s && f[f.length - 1].v === c.v - 1 : c.v === 1;
const passtReihe = (c, t) => { const o = t[t.length - 1]; return o ? o.up && rot(o) !== rot(c) && o.v === c.v + 1 : c.v === 13; };
const aufdecken = () => tab.forEach(t => { const o = t[t.length - 1]; if (o && !o.up) o.up = true; });
const lege = (von, i, nach, ton) => { merk(); const k = von.splice(i); k.forEach(c => { c.z = performance.now(); nach.push(c); }); aufdecken(); moves++; hint = null; M.beep(ton ? 640 : 380, ton ? 900 : 440, .07, 'sine', .05); if (ton && !rm()) { const c = k[0]; X.burst(c.tx + G.cw / 2, G.y0 + G.ch / 2, { n: 8, speed: 90, life: 480, size: .6 }); } };
const punkte = () => found.reduce((n, f) => n + f.length, 0);
const fertig = sieg => { const n = punkte(), t = M.elapsed(); M.end(n * 10 + (sieg ? 480 + Math.max(0, Math.round(600 - t)) : 0), [sieg ? 'Alle 52 Karten abgelegt' : n + ' von 52 Karten abgelegt', moves + ' Züge']); };
const ziehe = () => { if (auto) return; merk(); hint = null; if (stock.length) { const c = stock.pop(); c.up = true; c.z = performance.now(); waste.push(c); M.beep(330, 400, .05); } else if (waste.length) { stock = waste.reverse(); waste = []; stock.forEach(c => { c.up = false; }); M.beep(300, 200, .12); } else { back.pop(); return; } moves++; };
/* Tippen: Ablage zuerst, sonst die beste Reihe. Ein König zieht nur um, wenn er damit etwas freilegt */
const zielFuer = (von, i) => { const c = von[i]; if (i === von.length - 1) { const f = found.find(f => f !== von && passtAblage(c, f)); if (f) return f; } return tab.find(t => t !== von && t.length && passtReihe(c, t)) || (c.v === 13 && !(tab.includes(von) && i === 0) ? tab.find(t => !t.length) : null) || null; };
const greif = m => { const g = G, in_ = c => m.x >= c.tx && m.x <= c.tx + g.cw && m.y >= c.ty && m.y <= c.ty + g.ch; for (const t of tab) for (let i = t.length - 1; i >= 0; i--) if (in_(t[i])) return t[i].up ? { von: t, i } : null; const w = waste[waste.length - 1]; if (w && in_(w)) return { von: waste, i: waste.length - 1 }; for (const f of found) if (f.length && in_(f[f.length - 1])) return { von: f, i: f.length - 1 }; return null; };
const tipp = () => { for (const [von, i] of [...tab.map(t => [t, t.findIndex(c => c.up)]), ...tab.map(t => [t, t.length - 1]), [waste, waste.length - 1]]) { if (i < 0) continue; const z = zielFuer(von, i); if (z && !(von[i].v === 13 && i === 0 && tab.includes(von))) { hint = { c: von.slice(i), t: performance.now() }; M.beep(700, 760, .06); return; } } hint = { stapel: true, t: performance.now() }; M.beep(500, 460, .06); };

M.add({ id: 'solitaer', start() { const d = []; for (let s = 0; s < 4; s++) for (let v = 1; v <= 13; v++) d.push({ v, s, up: false, f: 0 }); M.shuffle(d); G = lay(); d.forEach(c => { c.x = G.x(0); c.y = G.y0; }); tab = Array.from({ length: 7 }, (_, j) => d.splice(0, j + 1)); tab.forEach((t, j) => { t[t.length - 1].up = true; t.forEach((c, i) => { c.w = (i * 7 + j) * .03; }); }); stock = d; waste = []; found = [[], [], [], []]; back = []; drag = null; auto = false; moves = 0; hint = null; },
  down(m) { if (auto) return; const g = G; if (m.x >= g.x(0) && m.x <= g.x(0) + g.cw && m.y >= g.y0 && m.y <= g.y0 + g.ch) return ziehe(); const h = greif(m); if (h) drag = { ...h, k: h.von.slice(h.i), sx: m.x, sy: m.y, x: m.x, y: m.y, weit: false }; },
  move(m) { if (!drag) return; drag.x = m.x; drag.y = m.y; if (Math.hypot(m.x - drag.sx, m.y - drag.sy) > 8) drag.weit = true; },
  up() { const d = drag; drag = null; if (!d) return; const c = d.k[0]; let z = null; if (!d.weit) z = zielFuer(d.von, d.i); else { const g = G, mx = c.tx + d.x - d.sx + g.cw / 2, my = c.ty + d.y - d.sy + g.ch / 2; let best = g.cw * 1.1; const pr = (p, x, y, ok) => { const e = Math.abs(mx - x - g.cw / 2) + Math.max(0, Math.abs(my - y - g.ch / 2) - g.ch * .6); if (p !== d.von && ok && e < best) { best = e; z = p; } };
      found.forEach((f, j) => pr(f, g.x(3 + j), g.y0, d.k.length === 1 && passtAblage(c, f))); tab.forEach((t, j) => pr(t, g.x(j), t.length ? t[t.length - 1].ty : g.ty, passtReihe(c, t))); }
    if (z) lege(d.von, d.i, z, found.includes(z)); else if (!d.weit) { c.nein = performance.now(); M.beep(200, 160, .09); } },
  key(e) { if (e.code === 'Space' || e.code === 'KeyZ' && !e.ctrlKey) { e.preventDefault(); if (e.code === 'Space') ziehe(); else zurueck(); } },
  draw(now, dt) { G = lay(); const g = G; ziele(); if (L) L.stage({ mat: 'felt', x: g.x0 - 9, y: g.y0 - 11, w: g.w + 18, h: g.unten - g.y0 + 18 });
    RAW(() => { const leer = (x, y) => { ctx.fillStyle = 'rgba(0,0,0,.2)'; rrp(ctx, x, y, g.cw, g.ch, g.cw * .11); ctx.fill(); ctx.strokeStyle = 'rgba(246,227,161,.32)'; ctx.lineWidth = 1; ctx.stroke(); };
      leer(g.x(0), g.y0); leer(g.x(1), g.y0); found.forEach((_, j) => { leer(g.x(3 + j), g.y0); ctx.globalAlpha = .4; K.txt('A', g.x(3 + j) + g.cw / 2, g.y0 + g.ch / 2 + g.cw * .16, g.cw * .46, '#e8d08a', 'center', '500'); ctx.globalAlpha = 1; }); tab.forEach((_, j) => leer(g.x(j), g.ty));
      if (!stock.length && waste.length) { ctx.strokeStyle = '#e8d08a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(g.x(0) + g.cw / 2, g.y0 + g.ch / 2, g.cw * .24, .6, TAU - .3); ctx.stroke(); } });
    const kd = rm() ? 1 : 1 - Math.exp(-dt * 15), ziehK = drag && drag.weit ? drag.k : null, oben = [];
    const mal = (c, hoch) => { const f = c.f, sx = Math.abs(f * 2 - 1), w = g.cw * Math.max(.04, sx), img = f > .5 ? vorn(c.v, c.s, g.cw, g.ch) : hinten(g.cw, g.ch); let x = c.x; if (c.nein && now - c.nein < 300) x += Math.sin((now - c.nein) / 24) * 3.5; if (hoch) ctx.drawImage(schatten(g.cw, g.ch), x - 5, c.y - 1, g.cw + 16, g.ch + 18); ctx.drawImage(img, x + (g.cw - w) / 2, c.y, w, g.ch);
      if (hint && hint.c && hint.c.includes(c)) RAW(() => { ctx.strokeStyle = `rgba(255,225,130,${.55 + .45 * Math.sin(now / 130)})`; ctx.lineWidth = 2.6; rrp(ctx, x, c.y, g.cw, g.ch, g.cw * .11); ctx.stroke(); }); };
    const stapel = (p, ab) => p.forEach((c, i) => { if (c.w > 0) { c.w -= dt; } else if (ziehK && ziehK.includes(c)) { c.x = c.tx + drag.x - drag.sx; c.y = c.ty + drag.y - drag.sy; } else { c.x += (c.tx - c.x) * kd; c.y += (c.ty - c.y) * kd; } const fz = c.up ? 1 : 0; c.f = rm() ? fz : cl(c.f + Math.sign(fz - c.f) * dt * 5.5, 0, 1); if (Math.abs(fz - c.f) < .01) c.f = fz;
      const fern = Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) > 2; if (fern || ziehK && ziehK.includes(c)) oben.push(c); else if (i >= ab) mal(c); });
    stapel(stock, Math.max(0, stock.length - 3)); stapel(waste, Math.max(0, waste.length - 4)); found.forEach(f => stapel(f, Math.max(0, f.length - 2))); tab.forEach(t => stapel(t, 0));
    oben.sort((a, b) => (ziehK ? ziehK.includes(a) - ziehK.includes(b) : 0) || (a.z || 0) - (b.z || 0)).forEach(c => mal(c, true));
    if (hint && now - hint.t > 2200) hint = null; if (hint && hint.stapel) RAW(() => { ctx.strokeStyle = `rgba(255,225,130,${.55 + .45 * Math.sin(now / 130)})`; ctx.lineWidth = 3; rrp(ctx, g.x(0), g.y0, g.cw, g.ch, g.cw * .11); ctx.stroke(); });
    const offen = tab.every(t => t.every(c => c.up)) && !stock.length && waste.length < 2;
    if (auto) { autoT -= dt; if (autoT <= 0) { autoT = .09; let ok = false; for (const p of [...tab, waste]) { const c = p[p.length - 1], f = c && found.find(f => passtAblage(c, f)); if (f) { p.pop(); c.z = now; f.push(c); moves++; M.beep(500 + punkte() * 9, 700 + punkte() * 9, .05); ok = true; break; } } if (!ok) auto = false; } }
    if (punkte() === 52 && !oben.length) { X.celebrate && X.celebrate(true, K.W / 2, K.H / 2); fertig(true); }
    const y = K.H - 32, bw = Math.min(118, (K.W - 40) / 3), cx = K.W / 2; M.btn('Zurück', cx - bw - 6, y, bw, 42, zurueck, { size: 15 }); if (offen && !auto) M.btn('Ablegen', cx, y, bw, 42, () => { merk(); auto = true; autoT = 0; }, { size: 15, primary: true }); else M.btn('Tipp', cx, y, bw, 42, tipp, { size: 15 }); M.btn('Aufgeben', cx + bw + 6, y, bw, 42, () => { if (!auto) fertig(false); }, { size: 15 });
    M.hud(punkte() + ' / 52  ·  ' + zeit(M.elapsed())); } });
M.solitaer = { stand: () => ({ stock, waste, found, tab, moves }), zielFuer, ziehe, lege, zurueck }; /* für den Test */
}

/* ===================== Tagesrätsel: Gold & Rubin =====================
   Jede Zeile und Spalte enthält gleich viele Gold- wie Rubinmünzen, nie liegen drei gleiche nebeneinander.
   Das Datum bestimmt das Rätsel. Es wird so ausgedünnt, dass reine Logik immer zum Ziel führt. */
{
const zufall = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const linien = n => { const l = []; for (let i = 0; i < n; i++) { l.push(Array.from({ length: n }, (_, k) => i * n + k)); l.push(Array.from({ length: n }, (_, k) => k * n + i)); } return l; };
/* Logik ohne Raten. Rückgabe: false bei Widerspruch, sonst true (g wird ausgefüllt, 0 = leer) */
const folgern = (g, n, li) => { let neu = true; while (neu) { neu = false; for (const l of li) { const z = [0, 0, 0]; l.forEach(i => z[g[i]]++); if (z[1] > n / 2 || z[2] > n / 2) return false; for (const f of [1, 2]) if (z[0] && z[f] === n / 2) { l.forEach(i => { if (!g[i]) g[i] = 3 - f; }); neu = true; z[0] = 0; }
      for (let k = 0; k + 2 < n; k++) { const a = l[k], b = l[k + 1], c = l[k + 2]; if (g[a] && g[a] === g[b] && g[b] === g[c]) return false; for (const [p, q, r] of [[a, b, c], [b, c, a], [a, c, b]]) if (g[p] && g[p] === g[q] && !g[r]) { g[r] = 3 - g[p]; neu = true; } } } } return true; };
const baue = (saat, n) => { const r = zufall(saat), li = linien(n), misch = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const voll = g => { if (!folgern(g, n, li)) return null; const i = g.indexOf(0); if (i < 0) return g; const leer = misch(g.map((v, k) => v ? -1 : k).filter(k => k >= 0))[0]; for (const f of misch([1, 2])) { const h = g.slice(); h[leer] = f; const e = voll(h); if (e) return e; } return null; };
  const loes = voll(Array(n * n).fill(0)), vor = loes.slice(); misch([...vor.keys()]).forEach(i => { const alt = vor[i]; vor[i] = 0; const t = vor.slice(); if (!folgern(t, n, li) || t.includes(0)) vor[i] = alt; }); return { n, li, loes, vor }; };
const heute = () => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
const gestern = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
const KEY = 'lux-tagesraetsel', lade = () => { let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} o = o && typeof o === 'object' ? o : {}; const z = v => Number.isFinite(+v) ? Math.max(0, +v) : 0; return { tag: z(o.tag), sek: z(o.sek), tipps: z(o.tipps), feld: Array.isArray(o.feld) ? o.feld.map(v => v === 1 || v === 2 ? v : 0) : [], zuletzt: z(o.zuletzt), zeit: z(o.zeit), serie: z(o.serie), beste: z(o.beste) }; };
const sichere = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
const datum = () => new Date().toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
let D, R, feld, modus, tipps, sek, cur = -1, pop = [], ende = 0, gespeichert = 0, meldung = '', meldT = 0;
const serie = () => D.zuletzt === heute() || D.zuletzt === gestern() ? D.serie : 0;
const neu = m => { modus = m; const wt = new Date().getDay(), n = m === 'tag' || m === 'fertig' ? (wt === 0 || wt === 6 ? 8 : 6) : 6; R = baue(m === 'uebung' ? Math.random() * 2 ** 31 | 0 : heute(), n); feld = R.vor.slice(); tipps = 0; sek = 0; ende = 0; cur = -1; pop = []; meldung = '';
  if (m === 'tag' && D.tag === heute() && D.feld.length === n * n) { feld = R.vor.map((v, i) => v || D.feld[i]); tipps = D.tipps; sek = D.sek; } if (m === 'fertig') feld = R.loes.slice(); };
const geo = () => { const s = Math.min(K.W - 40, K.H - 290, 460), c = s / R.n; return { n: R.n, s, c, x0: (K.W - s) / 2, y0: K.land ? 112 : Math.max(124, (K.H - s) / 2 - 22) }; };
const fehler = () => { const f = new Set(); for (const l of R.li) { for (let k = 0; k + 2 < R.n; k++) { const t = [l[k], l[k + 1], l[k + 2]]; if (feld[t[0]] && feld[t[0]] === feld[t[1]] && feld[t[1]] === feld[t[2]]) t.forEach(i => f.add(i)); } for (const v of [1, 2]) { const t = l.filter(i => feld[i] === v); if (t.length > R.n / 2) t.forEach(i => f.add(i)); } } return f; };
const merke = () => { if (modus !== 'tag') return; D.tag = heute(); D.feld = feld.slice(); D.sek = Math.round(sek); D.tipps = tipps; sichere(); };
const pruefe = () => { if (feld.includes(0) || fehler().size) return; ende = performance.now(); M.beep(520, 780, .14, 'triangle', .06); M.beep(780, 1170, .2, 'triangle', .05); X.celebrate && X.celebrate(true, K.W / 2, K.H * .4); };
const setze = i => { if (ende || modus === 'fertig' || R.vor[i]) { if (R.vor[i] && modus !== 'fertig') M.beep(190, 170, .06); return; } feld[i] = (feld[i] + 1) % 3; pop[i] = performance.now(); M.beep(feld[i] ? 430 + feld[i] * 90 : 300, feld[i] ? 520 + feld[i] * 90 : 260, .05); merke(); pruefe(); };
const helfen = () => { if (ende) return; const f = feld.map((v, i) => v && v !== R.loes[i] ? i : -1).filter(i => i >= 0), l = f.length ? f : feld.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (!l.length) return; let i = l[0]; if (!f.length) { const p = l.find(k => { const g = feld.slice(); return R.li.some(z => z.includes(k)) && (folgern(g, R.n, R.li.filter(z => z.includes(k))), g[k]); }); if (p !== undefined) i = p; } feld[i] = R.loes[i]; pop[i] = performance.now(); tipps++; cur = i; M.beep(700, 900, .09); merke(); pruefe(); };
const teile = async () => { const t = `lux.arcade Tagesrätsel, ${datum()}\nGelöst in ${zeit(D.zeit)}, Serie: ${D.serie} ${D.serie === 1 ? 'Tag' : 'Tage'}\nhttps://luxarcade.de/spiele/tagesraetsel.html`; try { if (navigator.share) { await navigator.share({ text: t }); return; } await navigator.clipboard.writeText(t); meldung = 'Kopiert'; } catch (e) { if (e && e.name === 'AbortError') return; meldung = 'Teilen hat nicht geklappt'; } meldT = performance.now(); };
const muenze = (x, y, r, v, fest) => { const cv = spr('tm' + v + (fest ? 'f' : ''), r * 2.6, r * 2.8, (c, w) => { const m = w / 2; c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(m, m + r * .2, r * 1.03, r * 1.03, 0, 0, TAU); c.fill(); const [a, b, d] = v === 1 ? ['#fff0b8', '#d9ae42', '#8a6418'] : ['#ff9db0', '#b32646', '#5a0f22']; c.fillStyle = d; c.beginPath(); c.arc(m, m + r * .1, r, 0, TAU); c.fill(); const g = c.createRadialGradient(m - r * .35, m - r * .45, r * .1, m, m, r * 1.05); g.addColorStop(0, a); g.addColorStop(.55, b); g.addColorStop(1, d); c.fillStyle = g; c.beginPath(); c.arc(m, m, r, 0, TAU); c.fill(); c.strokeStyle = v === 1 ? 'rgba(110,78,14,.75)' : 'rgba(255,205,215,.6)'; c.lineWidth = r * .09; c.beginPath(); c.arc(m, m, r * .72, 0, TAU); c.stroke();
    /* Form zusätzlich zur Farbe: Gold trägt eine Raute, Rubin einen Balken */ c.fillStyle = v === 1 ? '#6e4e0e' : '#ffd9e0'; c.beginPath(); if (v === 1) { c.moveTo(m, m - r * .36); c.lineTo(m + r * .3, m); c.lineTo(m, m + r * .36); c.lineTo(m - r * .3, m); } else c.rect(m - r * .36, m - r * .11, r * .72, r * .22); c.closePath(); c.fill(); }); return cv; };

M.add({ id: 'tagesraetsel', start() { D = lade(); neu(D.zuletzt === heute() ? 'fertig' : 'tag'); },
  down(m) { const g = geo(), i = M.cell(m, g); if (i >= 0) { cur = -1; setze(i); } },
  key(e) { const n = R.n, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -n, ArrowDown: n }[e.code]; if (d) { e.preventDefault(); if (cur < 0) cur = 0; else { const z = cur + d; if (z >= 0 && z < n * n && (Math.abs(d) > 1 || Math.floor(z / n) === Math.floor(cur / n))) cur = z; } } else if ((e.code === 'Space' || e.code === 'Enter') && cur >= 0) { e.preventDefault(); setze(cur); } },
  draw(now, dt) { const g = geo(), f = fehler(), cx = K.W / 2, wach = !document.hidden; if (!ende && modus !== 'fertig' && wach) { sek += Math.min(dt, .25); if (modus === 'tag' && sek - gespeichert > 5 || sek < gespeichert) { gespeichert = sek; merke(); } }
    if (L) L.stage({ mat: 'wood', x: g.x0 - 6, y: g.y0 - 6, w: g.s + 12, h: g.s + 12 });
    M.T(modus === 'uebung' ? 'Übungsrätsel' : 'Rätsel vom ' + datum(), cx, g.y0 - 44, 19, '#efe2c2'); M.T('Nie drei gleiche nebeneinander, je Reihe gleich viele', cx, g.y0 - 23, 12.5, '#a89e89', 'center', '500');
    for (let i = 0; i < g.n * g.n; i++) { const x = g.x0 + i % g.n * g.c, y = g.y0 + Math.floor(i / g.n) * g.c, p = 3; RAW(() => { ctx.fillStyle = f.has(i) ? 'rgba(190,40,60,.5)' : R.vor[i] ? 'rgba(0,0,0,.42)' : 'rgba(255,240,205,.1)'; rrp(ctx, x + p, y + p, g.c - 2 * p, g.c - 2 * p, 8); ctx.fill(); ctx.strokeStyle = i === cur ? '#f6e3a1' : f.has(i) ? 'rgba(255,150,165,.8)' : 'rgba(246,227,161,.16)'; ctx.lineWidth = i === cur ? 2.4 : 1; ctx.stroke(); });
      const v = feld[i]; if (v) { const r = g.c * .35, u = pop[i] ? cl((now - pop[i]) / 200, 0, 1) : 1, w = ende ? cl((now - ende - (i % g.n + Math.floor(i / g.n)) * 45) / 380, 0, 1) : 0, s = rm() ? 1 : (.6 + .4 * u + .16 * Math.sin(u * Math.PI)) * (1 + .22 * Math.sin(w * Math.PI)), q = r * s, cv = muenze(0, 0, r, v, R.vor[i]); ctx.drawImage(cv, x + g.c / 2 - q * 1.3, y + g.c / 2 - q * 1.3, q * 2.6, q * 2.8); } }
    const y = Math.min(K.H - 36, g.y0 + g.s + 54);
    if (modus === 'fertig') { M.btn('Teilen', cx - 82, y, 152, 48, teile, { size: 17, primary: true }); M.btn('Übung', cx + 82, y, 152, 48, () => neu('uebung'), { size: 17 }); M.T(meldung && now - meldT < 2500 ? meldung : 'Morgen gibt es ein neues Rätsel', cx, y + 50 < K.H ? y + 44 : g.y0 - 62, 13, '#c9bea6', 'center', '500'); M.hud('Heute gelöst: ' + zeit(D.zeit) + '  ·  Serie ' + serie()); }
    else { M.btn('Tipp', cx - 82, y, 152, 48, helfen, { size: 17 }); M.btn('Leeren', cx + 82, y, 152, 48, () => { if (ende) return; feld = R.vor.slice(); pop = []; merke(); M.beep(300, 200, .1); }, { size: 17 }); M.hud(zeit(sek) + (modus === 'tag' ? '  ·  Serie ' + serie() : '')); }
    if (ende && now - ende > 1500) { ende = Infinity; const s = Math.round(sek); let pkt = Math.max(100, 1000 - s * 2 - tipps * 100), z = [zeit(s) + ' Minuten' + (tipps ? ', ' + tipps + (tipps === 1 ? ' Tipp' : ' Tipps') : '')];
      if (modus === 'tag') { D.serie = D.zuletzt === gestern() ? D.serie + 1 : 1; D.beste = Math.max(D.beste, D.serie); D.zuletzt = heute(); D.zeit = s; sichere(); z.push('Serie: ' + D.serie + (D.serie === 1 ? ' Tag' : ' Tage')); } else { pkt = Math.round(pkt / 2); z.push('Übung zählt halbe Punkte'); } M.end(pkt, z); } } });
M.tagesraetsel = { baue, folgern, linien, stand: () => ({ R, feld, modus, D }), setze }; /* für den Test */
}
})();
