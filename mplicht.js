/* Lichterstadt (Mehrspieler, 2–4 Spieler, Pro-Räume bis 6). Ein Ring aus 24 Orten: Lokale kaufen, aufhellen, übernehmen.
   Der Host rechnet; jede Aktion wird streng geprüft (Phase, Spieler am Zug, Typen, Wertebereiche, Bezahlbarkeit).
   Bots spielen nur über legale Aktionen (legal()), Menschen ohne Aktion in 45 s übernimmt der Host per tick(). */
(() => {
'use strict';
const K = Kit, M = Mini, { T } = M, ctx = K.ctx;
const isObj = a => !!a && typeof a === 'object' && !Array.isArray(a);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const BOT = Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(36)).join('');
const rnd = n => Math.floor(Math.random() * n);
const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/* ---------------- Daten ---------------- */
const NPL = 24, ROUNDS = 12, START = 1200, PASS = 150, QBONUS = 150, POT0 = 100, IDLE = 45000, WARN = 15000;
const SEATB = 14, ENT = .26, UPC = .6, LVM = [1, 2.3, 4.5], SETM = [1, 1, 1.5, 2];
const QN = ['Hafen', 'Altmarkt', 'Kinomeile', 'Klangviertel', 'Dachgärten', 'Goldhöhe'];
const VEN = [['Fischbude', 100], ['Kutterbar', 110], ['Leuchtturm', 130], ['Backstube', 140], ['Trödelhalle', 150], ['Ratskeller', 170],
  ['Popcornbude', 180], ['Lichtspielhaus', 190], ['Filmstudio', 210], ['Plattenladen', 220], ['Jazzkeller', 230], ['Konzerthalle', 250],
  ['Teehaus', 260], ['Gewächshaus', 280], ['Skybar', 300], ['Galerie', 320], ['Grandhotel', 340], ['Opernhaus', 360]];
const SPN = { 0: 'Zentrale', 4: 'Nachtpost', 8: 'Jackpot', 12: 'Umspannwerk', 16: 'Nachtpost', 20: 'Taxi' };
const SPD = { 0: 'Wer hier vorbeikommt oder landet, bekommt 150 L.', 4: 'Nachtpost: Wer landet, erlebt ein Ereignis.', 8: 'Jackpot: Wer landet, nimmt den ganzen Topf.',
  12: 'Umspannwerk: Du löschst die Lichter eines Gegners.', 16: 'Nachtpost: Wer landet, erlebt ein Ereignis.', 20: 'Taxi: Flieg zu einem beliebigen anderen Ort.' };
const NAME = [], PRICE = [], QOF = [], QI = [[], [], [], [], [], []];
{ let v = 0; for (let i = 0; i < NPL; i++) { if (i % 4 === 0) { NAME.push(SPN[i]); PRICE.push(0); QOF.push(-1); } else { NAME.push(VEN[v][0]); PRICE.push(VEN[v][1]); QOF.push(i >> 2); QI[i >> 2].push(i); v++; } } }
const isV = i => i % 4 !== 0;
const PH = ['roll', 'mv', 'buy', 'up', 'take', 'dk', 'taxi', 'done'];
const SHAPES = 6;
const ownerCnt = (s, k, q) => QI[q].filter(i => s.own[i] === k).length;
const inv = (s, i) => Math.round(PRICE[i] * (1 + UPC * s.lv[i]));
const upCost = i => Math.round(PRICE[i] * UPC);
const entry = (s, i) => { const o = s.own[i]; if (o < 0) return 0; return Math.round(PRICE[i] * ENT * LVM[s.lv[i]] * SETM[ownerCnt(s, o, QOF[i])]); };
const quarters = (s, k) => { let c = 0; for (let q = 0; q < 6; q++) if (ownerCnt(s, k, q) === 3) c++; return c; };
const wealth = (s, k) => { let w = s.cash[k] + QBONUS * quarters(s, k); for (let i = 0; i < NPL; i++) if (s.own[i] === k) w += inv(s, i); return w; };
const venuesOf = (s, k) => { const o = []; for (let i = 0; i < NPL; i++) if (s.own[i] === k) o.push(i); return o; };
const fmtL = v => v + ' L';

/* ---------------- Validierung ---------------- */
const okStr = (v, a, b) => typeof v === 'string' && v.length >= a && v.length <= b && !/[\u0000-\u001F\u007F]/.test(v);
function okS(s) {
  if (!isObj(s) || !int(s.n, 2, 6)) return false;
  const n = s.n, arrN = (a, f) => Array.isArray(a) && a.length === n && a.every(f), arr24 = (a, f) => Array.isArray(a) && a.length === NPL && a.every(f);
  if (!arrN(s.order, v => okStr(v, 1, 19)) || new Set(s.order).size !== n) return false;
  if (!arrN(s.nm, v => okStr(v, 1, 12)) || !arrN(s.cash, v => int(v, 0, 1e6)) || !arrN(s.pos, v => int(v, 0, 23))) return false;
  if (!arrN(s.dark, v => typeof v === 'boolean') || !arrN(s.jmp, v => typeof v === 'boolean')) return false;
  if (!arr24(s.own, (v, i) => int(v, -1, n - 1) && (isV(i) || v === -1)) || !arr24(s.lv, (v, i) => int(v, 0, 2) && (v === 0 || s.own[i] >= 0))) return false;
  if (!int(s.pot, 0, 1e6) || !int(s.round, 1, ROUNDS) || !int(s.cur, 0, n - 1) || !PH.includes(s.ph) || !int(s.rn, 0, 1e6)) return false;
  if (!Array.isArray(s.d) || s.d.length !== 2 || !s.d.every(v => int(v, 0, 6)) || (s.ph === 'mv' && (s.d[0] < 1 || s.d[1] < 1))) return false;
  if (!Array.isArray(s.lg) || s.lg.length !== 2 || !s.lg.every(v => typeof v === 'string' && v.length <= 90)) return false;
  if (!isObj(s.bots) || Object.keys(s.bots).length > 6 || !Object.values(s.bots).every(v => v === true)) return false;
  if (s.endsAt !== undefined && !(typeof s.endsAt === 'number' && Number.isFinite(s.endsAt))) return false;
  if (s.left !== undefined && !(typeof s.left === 'number' && Number.isFinite(s.left) && s.left >= 0 && s.left <= 1e6)) return false;
  const k = s.cur, p = s.pos[k];
  if (s.ph === 'buy' && !(isV(p) && s.own[p] === -1)) return false;
  if (s.ph === 'up' && !(isV(p) && s.own[p] === k && s.lv[p] < 2)) return false;
  if (s.ph === 'take' && !(isV(p) && s.own[p] >= 0 && s.own[p] !== k)) return false;
  if (s.ph === 'dk' && p !== 12) return false;
  return true;
}

/* ---------------- Regeln ---------------- */
/* Verkauft die billigsten Lokale zum halben Wert, bis `need` gedeckt ist (oder nichts mehr da ist). */
function sellFor(s, k, need) {
  let sold = 0;
  while (s.cash[k] < need) {
    let b = -1; for (let i = 0; i < NPL; i++) if (s.own[i] === k && (b < 0 || inv(s, i) < inv(s, b))) b = i;
    if (b < 0) break;
    s.cash[k] += Math.floor(inv(s, b) / 2); s.own[b] = -1; s.lv[b] = 0; sold++;
  }
  return sold;
}
/* to: Sitz, -1 = Jackpot, -2 = Bank. Zahlt höchstens, was da ist (nach Zwangsverkauf). */
function pay(s, from, to, amt, autosell) {
  const sold = autosell ? sellFor(s, from, amt) : 0, paid = Math.max(0, Math.min(amt, s.cash[from]));
  s.cash[from] -= paid; if (to === -1) s.pot += paid; else if (to >= 0) s.cash[to] += paid;
  return { paid, sold };
}
const soldTxt = n => n ? ' · ' + n + (n === 1 ? ' Lokal verkauft' : ' Lokale verkauft') : '';
function endTurn(s) {
  s.cur = (s.cur + 1) % s.n;
  if (s.cur === 0) { s.round++; if (s.round > ROUNDS) { s.round = ROUNDS; s.ph = 'done'; return; } }
  s.dark[s.cur] = false; s.ph = 'roll'; s.d = [0, 0];
}
function walk(s, k, steps, L) {
  const from = s.pos[k], to = (from + steps) % NPL;
  if (from + steps >= NPL) { s.cash[k] += PASS; L.pass = true; }
  s.pos[k] = to; s.jmp[k] = false; return to;
}
function event(s, k, L, depth) {
  const nm = s.nm[k], pool = depth >= 2 ? [0, 1, 2, 3, 4, 5, 7, 8, 10] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], e = pool[rnd(pool.length)];
  L[0] = nm + ': Nachtpost';
  if (e === 0) { const c = venuesOf(s, k).length, g = 40 * c; s.cash[k] += g; L[1] = c ? 'Straßenfest: +' + fmtL(g) + ' (40 L je Lokal)' : 'Straßenfest – aber kein Lokal'; }
  else if (e === 1) { s.cash[k] += 150; L[1] = 'Förderbescheid: +150 L'; }
  else if (e === 2) { const r = pay(s, k, -1, 120, true); L[1] = 'Rohrbruch: ' + fmtL(r.paid) + ' in den Jackpot' + soldTxt(r.sold); }
  else if (e === 3) { const a = Math.floor(s.cash[k] / 10), r = pay(s, k, -1, a, false); L[1] = 'Steuerprüfung: ' + fmtL(r.paid) + ' in den Jackpot'; }
  else if (e === 4) { let t = 0; for (let j = 0; j < s.n; j++) if (j !== k) { const r = pay(s, j, k, 40, false); t += r.paid; } L[1] = 'Sammelaktion: +' + fmtL(t) + ' von den anderen'; }
  else if (e === 5) { let t = 0; for (let j = 0; j < s.n; j++) if (j !== k) { const r = pay(s, k, j, 30, false); t += r.paid; } L[1] = 'Runde spendiert: ' + fmtL(t) + ' verteilt'; }
  else if (e === 6) { const to = walk(s, k, 3, L); L[0] = nm + ': Rückenwind → ' + NAME[to] + (L.pass ? ' · +150 L' : ''); return landing(s, k, to, L, depth + 1); }
  else if (e === 7) {
    let b = -1; for (const i of venuesOf(s, k)) if (s.lv[i] < 2 && (b < 0 || PRICE[i] < PRICE[b])) b = i;
    if (b >= 0) { s.lv[b]++; L[1] = 'Handwerker: ' + NAME[b] + ' gratis heller'; } else { s.cash[k] += 30; L[1] = 'Handwerker-Rabatt: +30 L'; }
  }
  else if (e === 8) { s.dark[k] = true; L[1] = 'Stromausfall: deine Lichter sind aus'; }
  else if (e === 9) { s.ph = 'taxi'; L[1] = 'Taxi-Gutschein: flieg, wohin du willst'; return; }
  else { s.pot += 80; L[1] = 'Sponsor: Jackpot +80 L'; }
  endTurn(s);
}
/* Landung auf Ort i (Bonus fürs Vorbeikommen ist beim Ziehen schon verbucht). */
function landing(s, k, i, L, depth) {
  const nm = s.nm[k], cash = s.cash[k];
  if (i === 0) { L[1] = 'Zentrale' + (L.pass ? ': +150 L' : ''); return endTurn(s); }
  if (i === 4 || i === 16) return event(s, k, L, depth);
  if (i === 8) { const p = s.pot; s.cash[k] += p; s.pot = POT0; L[1] = 'Jackpot: +' + fmtL(p) + (L.pass ? ' & Zentrale' : ''); return endTurn(s); }
  if (i === 12) { L[1] = 'Umspannwerk: wessen Lichter?'; s.ph = 'dk'; return; }
  if (i === 20) { L[1] = 'Taxi: wohin soll es gehen?'; s.ph = 'taxi'; return; }
  const o = s.own[i];
  if (o < 0) { if (cash >= PRICE[i]) { L[1] = 'Frei – ' + fmtL(PRICE[i]); s.ph = 'buy'; } else { L[1] = 'Frei – zu teuer (' + fmtL(PRICE[i]) + ')'; endTurn(s); } return; }
  if (o === k) { if (s.lv[i] < 2 && cash >= upCost(i)) { L[1] = 'Dein Lokal – heller für ' + fmtL(upCost(i)); s.ph = 'up'; } else { L[1] = 'Dein Lokal' + (s.lv[i] >= 2 ? ' – volle Helligkeit' : ''); endTurn(s); } return; }
  if (s.dark[o]) L[1] = s.nm[o] + ' ist dunkel – kein Eintritt';
  else { const r = pay(s, k, o, entry(s, i), true); L[1] = 'Eintritt ' + fmtL(r.paid) + ' an ' + s.nm[o] + soldTxt(r.sold); }
  if (s.cash[k] >= 2 * inv(s, i)) { s.ph = 'take'; return; }
  endTurn(s);
}
const EXPECT = { roll: [], mv: ['c'], buy: [], up: [], take: [], no: [], dk: ['t'], taxi: ['i'] };
/* Führt eine (bereits als berechtigt geprüfte) Aktion aus. Gibt false zurück, ohne den Stand zu ändern, wenn sie nicht legal ist. */
function applyCore(s, k, a) {
  if (!isObj(a) || typeof a.k !== 'string' || !hasOwn(EXPECT, a.k)) return false;
  const ks = Object.keys(a).filter(x => x !== 'bt' && x !== 'k'), ex = EXPECT[a.k];
  if (ks.length !== ex.length || !ex.every(f => ks.includes(f))) return false;
  if (!okS(s) || s.ph === 'done' || k !== s.cur) return false;
  const nm = s.nm[k], pos = s.pos[k], L = ['', ''];
  switch (s.ph) {
    case 'roll':
      if (a.k !== 'roll') return false;
      s.d = [1 + rnd(6), 1 + rnd(6)]; s.rn++; s.ph = 'mv'; L[0] = nm + ' würfelt ' + s.d[0] + ' und ' + s.d[1]; L[1] = 'Würfel oder Summe wählen'; break;
    case 'mv': {
      if (a.k !== 'mv' || !int(a.c, 0, 2)) return false;
      const steps = a.c === 0 ? s.d[0] : a.c === 1 ? s.d[1] : s.d[0] + s.d[1], to = walk(s, k, steps, L);
      L[0] = nm + ' → ' + NAME[to] + (L.pass ? ' · +150 L' : ''); landing(s, k, to, L, 0); break; }
    case 'buy':
      if (a.k === 'no') { L[0] = nm + ' geht weiter'; L[1] = NAME[pos] + ' bleibt frei'; endTurn(s); break; }
      if (a.k !== 'buy' || s.cash[k] < PRICE[pos]) return false;
      s.cash[k] -= PRICE[pos]; s.own[pos] = k; s.lv[pos] = 0; L[0] = nm + ' kauft ' + NAME[pos]; L[1] = 'für ' + fmtL(PRICE[pos]) + (ownerCnt(s, k, QOF[pos]) === 3 ? ' – ganzes Viertel!' : ''); endTurn(s); break;
    case 'up':
      if (a.k === 'no') { L[0] = nm + ' lässt es dunkel'; L[1] = NAME[pos] + ' bleibt, wie es ist'; endTurn(s); break; }
      if (a.k !== 'up' || s.cash[k] < upCost(pos)) return false;
      s.cash[k] -= upCost(pos); s.lv[pos]++; L[0] = nm + ' hellt ' + NAME[pos] + ' auf'; L[1] = 'Stufe ' + (s.lv[pos] + 1) + ' für ' + fmtL(upCost(pos)); endTurn(s); break;
    case 'take': {
      if (a.k === 'no') { L[0] = nm + ' übernimmt nichts'; L[1] = NAME[pos] + ' bleibt bei ' + s.nm[s.own[pos]]; endTurn(s); break; }
      const c = 2 * inv(s, pos), o = s.own[pos];
      if (a.k !== 'take' || s.cash[k] < c) return false;
      s.cash[k] -= c; s.cash[o] += c; s.own[pos] = k; L[0] = nm + ' übernimmt ' + NAME[pos]; L[1] = fmtL(c) + ' an ' + s.nm[o] + (ownerCnt(s, k, QOF[pos]) === 3 ? ' – ganzes Viertel!' : ''); endTurn(s); break; }
    case 'dk':
      if (a.k !== 'dk' || !int(a.t, 0, s.n - 1) || a.t === k) return false;
      s.dark[a.t] = true; L[0] = nm + ' löscht die Lichter'; L[1] = s.nm[a.t] + ' verdient bis zum nächsten Zug nichts'; endTurn(s); break;
    case 'taxi':
      if (a.k !== 'taxi' || !int(a.i, 0, NPL - 1) || a.i === 20 || a.i === pos) return false;
      s.pos[k] = a.i; s.jmp[k] = true; L[0] = nm + ' fliegt → ' + NAME[a.i]; landing(s, k, a.i, L, 1); break;
    default: return false;
  }
  s.lg = [L[0].slice(0, 90), L[1].slice(0, 90)]; s.endsAt = performance.now() + IDLE;
  return true;
}

/* ---------------- Bot ---------------- */
const qState = (s, k, q) => { let mine = 0, others = 0; for (const i of QI[q]) { if (s.own[i] === k) mine++; else if (s.own[i] >= 0) others++; } return { mine, others }; };
const reserve = (s) => s.round >= 11 ? 0 : s.round >= 9 ? 30 : s.round >= 6 ? 60 : 70;
function landVal(s, k, i, wrap) {
  const cash = s.cash[k] + (wrap ? PASS : 0); let v = wrap ? PASS : 0;
  if (!isV(i)) { if (i === 8) v += s.pot; else if (i === 4 || i === 16) v += 15; else if (i === 12) v += 25; else if (i === 20) v += 35; return v; }
  const o = s.own[i], q = QOF[i], st = qState(s, k, q), res = reserve(s);
  if (o < 0) { if (cash >= PRICE[i]) { const fin = st.mine === 2 && st.others === 0; if (cash - PRICE[i] >= res || fin) v += PRICE[i] * .4 + st.mine * 60 + (fin ? 220 : 0) - (st.others ? 20 : 0); } return v; }
  if (o === k) { if (s.lv[i] < 2 && cash >= upCost(i) && cash - upCost(i) >= res * .6) v += 25 + PRICE[i] * .05; return v; }
  const fee = s.dark[o] ? 0 : Math.min(entry(s, i), cash); v -= fee;
  if (st.mine === 2 && st.others === 1 && cash - fee >= 2 * inv(s, i)) v += 180;
  return v;
}
/* alle legalen Aktionen des Spielers am Zug (nur für Bots/Tests, kein Zugriff durch Fremde) */
function legal(s, k) {
  if (!okS(s) || s.ph === 'done' || k !== s.cur) return [];
  const pos = s.pos[k], out = [];
  switch (s.ph) {
    case 'roll': out.push({ k: 'roll' }); break;
    case 'mv': for (let c = 0; c < 3; c++) out.push({ k: 'mv', c }); break;
    case 'buy': out.push({ k: 'no' }); if (s.cash[k] >= PRICE[pos]) out.push({ k: 'buy' }); break;
    case 'up': out.push({ k: 'no' }); if (s.cash[k] >= upCost(pos)) out.push({ k: 'up' }); break;
    case 'take': out.push({ k: 'no' }); if (s.cash[k] >= 2 * inv(s, pos)) out.push({ k: 'take' }); break;
    case 'dk': for (let t = 0; t < s.n; t++) if (t !== k) out.push({ k: 'dk', t }); break;
    case 'taxi': for (let i = 0; i < NPL; i++) if (i !== 20 && i !== pos) out.push({ k: 'taxi', i }); break;
  }
  return out;
}
function botAct(s, k) {
  const lg = legal(s, k); if (!lg.length) return null;
  const pos = s.pos[k], res = reserve(s), pick = () => lg[0];
  let best = null;
  const has = kk => lg.find(a => a.k === kk);
  switch (s.ph) {
    case 'mv': {
      let bv = -1e9;
      for (const a of lg) { const steps = a.c === 0 ? s.d[0] : a.c === 1 ? s.d[1] : s.d[0] + s.d[1], to = (pos + steps) % NPL, v = landVal(s, k, to, pos + steps >= NPL) + Math.random() * 16; if (v > bv) { bv = v; best = a; } }
      break; }
    case 'buy': { const q = QOF[pos], st = qState(s, k, q), fin = st.mine === 2 && st.others === 0; best = has('buy') && (s.cash[k] - PRICE[pos] >= res || fin) ? has('buy') : has('no'); break; }
    case 'up': best = has('up') && s.cash[k] - upCost(pos) >= res * .6 ? has('up') : has('no'); break;
    case 'take': { const q = QOF[pos], st = qState(s, k, q); best = has('take') && st.mine === 2 && st.others === 1 ? has('take') : has('no'); break; }
    case 'dk': { let bw = -1; for (const a of lg) { const w = wealth(s, a.t); if (w > bw) { bw = w; best = a; } } break; }
    case 'taxi': { let bv = -1e9; for (const a of lg) { const v = landVal(s, k, a.i, false) + Math.random() * 8; if (v > bv) { bv = v; best = a; } } break; }
    default: best = pick();
  }
  return best || pick();
}

/* ---------------- Ergebnis ---------------- */
function ranking(s) {
  const r = s.order.map((id, k) => ({ id, k, name: s.nm[k], w: wealth(s, k) })).sort((a, b) => b.w - a.w || a.k - b.k);
  r.forEach((x, i) => { x.place = i && r[i - 1].w === x.w ? r[i - 1].place : i + 1; });
  return r;
}
/* Die Standard-Ergebniskarte der Shell hat nur Platz für ~4 Zeilen: ab 5 Spielern werden Plätze 3–6 paarweise zusammengefasst. */
function resLines(r) {
  const one = x => x.place + '. ' + x.name.slice(0, 12) + ' – ' + fmtL(x.w), two = x => x.place + '. ' + x.name.slice(0, 7) + ' – ' + fmtL(x.w);
  if (r.length <= 4) return r.map(one);
  const out = [one(r[0]), one(r[1])]; for (let i = 2; i < r.length; i += 2) out.push(r[i + 1] ? two(r[i]) + ' · ' + two(r[i + 1]) : one(r[i])); return out;
}
const ptsOf = w => Math.max(0, Math.min(1000, Math.round(200 + w / 20)));

/* ---------------- Zeichnen ---------------- */
const FONT = K.FONT, SERIF = K.SERIF;
const IVORY = '#f4ecd8', GOLD = '#d4af37', MUTED = '#9a917f', ONYX = '#0b0a09', PANEL = '#14120f';
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function fit(t, maxW, size, w, min) {
  t = String(t); let z = size; ctx.font = w + ' ' + z + 'px ' + FONT;
  while (z > (min || 9) && ctx.measureText(t).width > maxW) { z--; ctx.font = w + ' ' + z + 'px ' + FONT; }
  if (ctx.measureText(t).width > maxW) { while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); t += '…'; }
  return [t, z];
}
const TX = (t, x, y, maxW, size, col, al, w) => { const [q, z] = fit(t, maxW, size, w || '600'); T(q, x, y, z, col, al || 'center', w || '600'); };
function wrapT(t, maxW, size, w) {
  ctx.font = w + ' ' + size + 'px ' + FONT; const words = String(t).split(' '), out = []; let c = '';
  for (const wd of words) { const tt = c ? c + ' ' + wd : wd; if (ctx.measureText(tt).width > maxW && c) { out.push(c); c = wd; } else c = tt; }
  if (c) out.push(c); return out;
}
function shapePath(k, x, y, r) {
  ctx.beginPath();
  if (k === 0) ctx.arc(x, y, r, 0, 7);
  else if (k === 1) { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.2); ctx.lineTo(x - r, y); ctx.closePath(); }
  else if (k === 2) { ctx.moveTo(x, y - r * 1.1); ctx.lineTo(x + r * 1.05, y + r * .8); ctx.lineTo(x - r * 1.05, y + r * .8); ctx.closePath(); }
  else if (k === 3) { ctx.rect(x - r * .85, y - r * .85, r * 1.7, r * 1.7); }
  else if (k === 4) { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .5 : r * 1.15; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
  else { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05); } ctx.closePath(); }
}
function shape(k, x, y, r, col, line, lw) {
  shapePath(k % SHAPES, x, y, r); ctx.fillStyle = col; ctx.fill();
  if (line) { ctx.strokeStyle = line; ctx.lineWidth = lw || 1.4; ctx.stroke(); }
}
/* handgezeichnete Ortssymbole, Koordinaten −1…1 */
function icon(kind, x, y, s, col, lw) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = col; ctx.lineWidth = (lw || 1.6) / s; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (kind === 0) { ctx.moveTo(-.85, .75); ctx.lineTo(.85, .75); ctx.moveTo(-.85, -.1); ctx.lineTo(0, -.8); ctx.lineTo(.85, -.1); ctx.closePath(); ctx.moveTo(-.55, 0); ctx.lineTo(-.55, .75); ctx.moveTo(0, 0); ctx.lineTo(0, .75); ctx.moveTo(.55, 0); ctx.lineTo(.55, .75); }
  else if (kind === 4) { ctx.rect(-.85, -.5, 1.7, 1.1); ctx.moveTo(-.85, -.5); ctx.lineTo(0, .12); ctx.lineTo(.85, -.5); }
  else if (kind === 8) { ctx.moveTo(-.5, -.65); ctx.lineTo(.5, -.65); ctx.lineTo(.88, -.1); ctx.lineTo(0, .85); ctx.lineTo(-.88, -.1); ctx.closePath(); ctx.moveTo(-.88, -.1); ctx.lineTo(.88, -.1); ctx.moveTo(-.25, -.65); ctx.lineTo(-.45, -.1); ctx.lineTo(0, .85); ctx.moveTo(.25, -.65); ctx.lineTo(.45, -.1); ctx.lineTo(0, .85); }
  else if (kind === 12) { ctx.moveTo(.18, -.9); ctx.lineTo(-.55, .12); ctx.lineTo(-.04, .12); ctx.lineTo(-.2, .9); ctx.lineTo(.55, -.18); ctx.lineTo(.04, -.18); ctx.closePath(); }
  else { ctx.moveTo(-.9, .3); ctx.lineTo(-.55, .3); ctx.lineTo(-.4, -.25); ctx.lineTo(.4, -.25); ctx.lineTo(.6, .3); ctx.lineTo(.9, .3); ctx.lineTo(.9, .62); ctx.lineTo(-.9, .62); ctx.closePath(); ctx.moveTo(-.12, -.25); ctx.lineTo(-.12, -.55); ctx.lineTo(.12, -.55); ctx.lineTo(.12, -.25); }
  ctx.stroke();
  if (kind === 20) { ctx.beginPath(); ctx.arc(-.5, .66, .17, 0, 7); ctx.arc(.5, .66, .17, 0, 7); ctx.fillStyle = col; ctx.fill(); }
  ctx.restore();
}
const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
function die(x, y, sz, v, dim) {
  ctx.save(); ctx.globalAlpha = dim ? .35 : 1; M.R(x - sz / 2, y - sz / 2, sz, sz, sz * .2, v ? IVORY : '#2b2721');
  if (v) { ctx.fillStyle = '#1a1408'; for (const [px, py] of PIPS[v]) { ctx.beginPath(); ctx.arc(x + px * sz * .26, y + py * sz * .26, sz * .08, 0, 7); ctx.fill(); } }
  else M.O(x - sz / 2, y - sz / 2, sz, sz, sz * .2, 'rgba(212,175,55,.4)', 1);
  ctx.restore();
}

const LS = { sig: '', vis: null, sel: -1, selKey: '', rules: false, rollAt: -1e9, rn: -1, lock: 0, tx: -1, rx: 0, rxS: null, prev: null, step: 0 };
let GEO = null;
function geo(W, H, n) {
  const key = W + 'x' + H + 'x' + n; if (GEO && GEO.key === key) return GEO;
  const land = W / H > 1.2, gap = 5, cwMax = land ? 96 : 88, cw = Math.min(cwMax, (Math.min(W, 660) - 16 - (n - 1) * gap) / n), chH = 46, chY = 62, tw = cw * n + gap * (n - 1);
  const bt = chY + chH + 8, detH = 48, avail = H - bt - detH - 6;
  let r = 22, rx = 0, ry = 0, perim = 0, pts = [];
  for (let it = 0; it < 3; it++) {
    if (land) { ry = avail / 2 - r; rx = Math.min(ry * 1.85, W / 2 - 10 - r); } else { rx = W / 2 - 8 - r; ry = Math.min(avail / 2 - r, rx * 2.0); }
    const cx = W / 2, cy = bt + avail / 2, S = 720, xs = [], ys = [], cum = [0];
    for (let i = 0; i <= S; i++) { const th = -Math.PI / 2 + i / S * Math.PI * 2; xs.push(cx + rx * Math.cos(th)); ys.push(cy + ry * Math.sin(th)); if (i) cum.push(cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1])); }
    perim = cum[S]; pts = []; let j = 0;
    for (let i = 0; i < NPL; i++) { const t = i * perim / NPL; while (j < S - 1 && cum[j + 1] < t) j++; const f = (t - cum[j]) / ((cum[j + 1] - cum[j]) || 1), px = xs[j] + (xs[j + 1] - xs[j]) * f, py = ys[j] + (ys[j + 1] - ys[j]) * f, dx = cx - px, dy = cy - py, dl = Math.hypot(dx, dy) || 1; pts.push({ x: px, y: py, nx: dx / dl, ny: dy / dl }); }
    r = clamp(perim / NPL * .44, 13, 26);
  }
  const cx = W / 2, cy = bt + avail / 2, ia = (rx - r - 5) / Math.SQRT2, ib = (ry - r - 5) / Math.SQRT2;
  return GEO = { key, W, H, n, land, cw, chH, chY, chX: (W - tw) / 2, gap, bt, avail, r, rx, ry, cx, cy, pts, ia, ib, detY: cy + ry + r + 6 };
}
const quarterCol = q => M.P[q];
function placeInfo(s, i, me) {
  const pr = SPD[i];
  if (!isV(i)) return [NAME[i], i === 8 ? 'Jackpot: Wer landet, nimmt den Topf – jetzt ' + fmtL(s.pot) + '.' : pr];
  const q = QOF[i], o = s.own[i];
  if (o < 0) return [NAME[i] + ' · ' + QN[q], 'Frei · Preis ' + fmtL(PRICE[i]) + ' · Eintritt ' + fmtL(Math.round(PRICE[i] * ENT)) + ' (Stufe 1)'];
  return [NAME[i] + ' · ' + QN[q], (o === me ? 'Dein Lokal' : s.nm[o]) + ' · Stufe ' + (s.lv[i] + 1) + ' · Eintritt ' + fmtL(entry(s, i)) + (s.dark[o] ? ' · dunkel' : '')];
}
function dest(s, k, c) { const st = c === 0 ? s.d[0] : c === 1 ? s.d[1] : s.d[0] + s.d[1]; return { steps: st, to: (s.pos[k] + st) % NPL, wrap: s.pos[k] + st >= NPL }; }
function destInfo(s, k, t, wrap, me) {
  let x = '';
  if (isV(t)) { const o = s.own[t]; x = o < 0 ? 'frei · ' + fmtL(PRICE[t]) : o === k ? 'dein Lokal' : s.dark[o] ? s.nm[o] + ' (dunkel)' : s.nm[o] + ' · −' + fmtL(entry(s, t)); }
  else if (t === 0) x = '+150 L'; else if (t === 8) x = fmtL(s.pot);
  return x;
}
const RULES = [
  ['Ziel', 'Nach 12 Runden gewinnt das größte Vermögen: Bargeld + Wert deiner Lokale + 150 L je komplettem Viertel.'],
  ['Dein Zug', 'Würfle zwei Würfel und wähle dann: Würfel A, Würfel B oder die Summe – so weit ziehst du.'],
  ['Freies Lokal', 'Kaufen oder weitergehen. Eigenes Lokal: für 60 % des Preises aufhellen, bis Stufe 3.'],
  ['Fremdes Lokal', 'Du zahlst Eintritt. Danach darfst du es übernehmen: Das Doppelte seines Werts geht an den Besitzer.'],
  ['Viertel', 'Zwei Lokale eines Viertels: Eintritt ×1,5, alle drei: ×2. Farbe = Viertel, Form = Spieler.'],
  ['Besondere Orte', 'Zentrale: 150 L beim Vorbeikommen. Nachtpost: ein Ereignis. Jackpot: nimm den Topf. Umspannwerk: Bei einem Gegner fällt bis zu seinem nächsten Zug der Strom aus. Taxi: Flieg zu einem beliebigen Ort.'],
  ['Pleite?', 'Niemand scheidet aus. Wer nicht zahlen kann, verkauft Lokale zum halben Wert.'],
  ['Zeit', 'Pro Zug hast du 45 Sekunden, danach zieht ein Bot für dich. Enter oder Leertaste löst die Hauptaktion aus.']];

function sync(s, x, dt) {
  const sig = s.order.join('|');
  if (!LS.vis || LS.vis.length !== s.n || LS.sig !== sig || (LS.prev && s.round < LS.prev.round)) { LS.sig = sig; LS.vis = s.pos.slice(); LS.rn = s.rn; LS.sel = -1; LS.tx = -1; LS.prev = null; LS.rules = false; }
  if (LS.rxS !== s) { LS.rxS = s; LS.rx = x.now; }
  if (s.rn !== LS.rn) { if (s.rn > LS.rn && !K.fx.reduced) LS.rollAt = x.now; LS.rn = s.rn; }
  const key = s.round + ':' + s.cur + ':' + s.ph; if (key !== LS.selKey) { LS.selKey = key; LS.sel = -1; LS.tx = -1; }
  let walking = false;
  for (let k = 0; k < s.n; k++) {
    const to = s.pos[k], v = LS.vis[k]; let f = ((to - v) % NPL + NPL) % NPL;
    if (f < .02 || f > NPL - .02) { LS.vis[k] = to; continue; }
    if (s.jmp[k] || K.fx.reduced || f > 13) { LS.vis[k] = to; continue; }
    const step = Math.min(f, 7.5 * dt); LS.vis[k] = (v + step) % NPL; walking = true;
    const fl = Math.floor(LS.vis[k]); if (fl !== LS.step) { LS.step = fl; K.beep(480 + k * 20, 520 + k * 20, .04, 'sine', .025); }
  }
  LS.walking = walking;
  /* kleine Töne bei Änderungen */
  const sg = s.rn + ':' + s.lg[0] + s.lg[1] + s.ph;
  const me = s.order.indexOf(x.me);
  if (LS.prev && LS.prev.sg !== sg) {
    const p = LS.prev;
    if (me >= 0 && s.cash[me] > p.cash[me]) K.beep(620, 940, .12, 'sine', .05);
    else if (me >= 0 && s.cash[me] < p.cash[me]) K.beep(340, 220, .14, 'sine', .05);
    else if (s.own.some((o, i) => o !== p.own[i])) K.beep(700, 900, .1, 'triangle', .04);
    if (s.cur !== p.cur && s.cur === me && s.ph === 'roll') K.beep(780, 1040, .12, 'sine', .05);
  }
  if (!LS.prev || LS.prev.sg !== sg) LS.prev = { sg, cash: s.cash.slice(), own: s.own.slice(), cur: s.cur, round: s.round };
}

MP.add({ id: 'lichter', title: 'Lichterstadt', desc: 'Kaufe Lokale, bring die Stadt zum Leuchten und werde am reichsten.', min: 2, max: 4, proMax: 6,
  init(pl) {
    const n = pl.length, s = { n, order: pl.map(p => p.id), nm: pl.map(p => String(p.name || 'Spieler').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 12) || 'Spieler'),
      cash: Array.from({ length: n }, (_, k) => START + (n > 2 ? SEATB * k : 0)), pos: Array(n).fill(0), dark: Array(n).fill(false), jmp: Array(n).fill(false), own: Array(NPL).fill(-1), lv: Array(NPL).fill(0),
      pot: POT0, round: 1, cur: 0, ph: 'roll', d: [0, 0], rn: 0, lg: ['Die Lichter gehen an …', 'Viel Erfolg!'], bots: {}, endsAt: performance.now() + IDLE };
    pl.forEach(p => { if (p.bot) s.bots[p.id] = true; });
    return s;
  },
  public(s) { const p = Object.assign({}, s); delete p.endsAt; p.left = Math.max(0, Math.min(1e6, Math.round((s.endsAt || performance.now()) - performance.now()))); return p; },
  turn: s => !okS(s) || s.ph === 'done' ? null : s.order[s.cur],
  apply(s, pid, a, pl) {
    if (!okS(s) || typeof pid !== 'string' || !isObj(a) || s.ph === 'done') return false;
    const k = s.order.indexOf(pid); if (k < 0 || k !== s.cur) return false;
    const q = Array.isArray(pl) ? pl.find(p => p && p.id === pid) : null; if (!q) return false;
    if (q.bot ? a.bt !== BOT : hasOwn(a, 'bt')) return false;
    return applyCore(s, k, a);
  },
  bot(s, pid) { const k = okS(s) ? s.order.indexOf(pid) : -1; if (k < 0) return null; const a = botAct(s, k); return a ? Object.assign({ bt: BOT }, a) : null; },
  /* Nach 45 s ohne Aktion spielt der Host den Bot-Zug für den Menschen (nie für Bots – die laufen über die Shell). */
  tick(s, t, pl) {
    if (!okS(s) || s.ph === 'done') return false;
    const id = s.order[s.cur], p = Array.isArray(pl) ? pl.find(q => q && q.id === id) : null; if (!p || p.bot || s.bots[id]) return false;
    if (typeof s.endsAt === 'number' && t >= s.endsAt) { const a = botAct(s, s.cur); if (a && applyCore(s, s.cur, a)) return true; s.endsAt = t + IDLE; }
    return false;
  },
  rejoin(s, oldId, newId) {
    if (!okS(s) || oldId === newId || typeof newId !== 'string' || !s.order.includes(oldId) || s.order.includes(newId)) return;
    s.order = s.order.map(id => id === oldId ? newId : id);
    if (hasOwn(s.bots, oldId)) { delete s.bots[oldId]; }
    s.endsAt = performance.now() + IDLE;
  },
  result(s) {
    if (!okS(s) || s.ph !== 'done') return null;
    const r = ranking(s), top = r[0].w, win = r.filter(x => x.w === top);
    return { winner: win.length === 1 ? win[0].id : null, winners: win.map(x => ({ id: x.id, pts: ptsOf(x.w) })), pts: ptsOf(top),
      lines: resLines(r) };
  },
  wealth, legal, _t: { applyCore, okS, entry, inv, ranking, ptsOf, botAct, BOT },
  key(x, e) {
    const s = x.s; if (!okS(s)) return;
    if (LS.rules) { if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space' || e.key === '?') { e.preventDefault(); LS.rules = false; } return; }
    if (e.key === '?') { LS.rules = true; return; }
    const a = primary(x); if ((e.code === 'Enter' || e.code === 'Space') && a) { e.preventDefault(); go(x, a); return; }
    if (e.code === 'Space' || e.code === 'Enter') e.preventDefault();
    const m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code); if (m && isMine(x) && s.ph === 'mv' && ready(x)) go(x, { k: 'mv', c: +m[1] - 1 });
  },
  draw(x, dt) {
    const { W, H, s } = x; if (!okS(s)) throw new Error('bad state');
    const now = x.now, n = s.n, g = geo(W, H, n), r = g.r, me = s.order.indexOf(x.me), cur = s.cur, done = s.ph === 'done';
    sync(s, x, dt || .016);
    const mine = isMine(x), rdy = ready(x), reduced = K.fx.reduced;
    /* ---- Spieler-Chips ---- */
    for (let k = 0; k < n; k++) {
      const cx0 = g.chX + k * (g.cw + g.gap), cy0 = g.chY, w = g.cw, h = g.chH, act = !done && k === cur, bot = !!s.bots[s.order[k]] || !!(x.players.find(p => p.id === s.order[k]) || {}).bot, dk = s.dark[k];
      ctx.save(); ctx.globalAlpha = dk ? .62 : 1;
      M.R(cx0, cy0, w, h, 10, act ? 'rgba(212,175,55,.16)' : 'rgba(255,255,255,.05)'); M.O(cx0, cy0, w, h, 10, act ? GOLD : 'rgba(212,175,55,.2)', act ? 2 : 1);
      shape(k, cx0 + 12, cy0 + 14, 5.6, k === me ? GOLD : IVORY, ONYX, 1);
      TX(s.nm[k].replace(/^Bot /, ''), cx0 + 20, cy0 + 18, w - 24, 12, k === me ? '#f6e3a1' : IVORY, 'left', '600');
      TX(fmtL(s.cash[k]), cx0 + 7, cy0 + 37, w - 12, 13, act ? '#f6e3a1' : '#cfc6b1', 'left', '700');
      ctx.restore();
      if (bot) { const bx = cx0 + w - 4, by = cy0 + 3; M.C(bx, by, 7, '#2b2721'); M.CO(bx, by, 7, 'rgba(212,175,55,.6)', 1); ctx.fillStyle = IVORY; ctx.fillRect(bx - 3.5, by - 1.5, 7, 4.5); ctx.fillStyle = '#2b2721'; ctx.fillRect(bx - 2.2, by - .2, 1.4, 1.4); ctx.fillRect(bx + .8, by - .2, 1.4, 1.4); ctx.fillStyle = IVORY; ctx.fillRect(bx - .5, by - 4.2, 1, 2); }
      if (dk) { const bx = cx0 + w - 4, by = cy0 + h - 3; M.C(bx, by, 7, '#2b2721'); M.CO(bx, by, 7, '#e5718a', 1); ctx.strokeStyle = '#e5718a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(bx, by - .5, 2.6, 0, 7); ctx.moveTo(bx - 3.6, by + 3.2); ctx.lineTo(bx + 3.6, by - 4); ctx.stroke(); }
    }
    /* ---- Ring ---- */
    const sel = LS.sel >= 0 ? LS.sel : s.pos[cur], tgt = {};
    if (mine && s.ph === 'mv' && rdy) for (let c = 0; c < 3; c++) { const d = dest(s, cur, c); (tgt[d.to] = tgt[d.to] || []).push(c); }
    const pulse = reduced ? .5 : .5 + .5 * Math.sin(now / 280);
    ctx.strokeStyle = 'rgba(212,175,55,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(g.cx, g.cy, g.rx, g.ry, 0, 0, 7); ctx.stroke();
    for (let i = 0; i < NPL; i++) {
      const p = g.pts[i], px = p.x, py = p.y;
      if (!isV(i)) {
        const gr = ctx.createRadialGradient(px, py - r * .3, r * .1, px, py, r); gr.addColorStop(0, '#26221b'); gr.addColorStop(1, '#14120f'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
        M.CO(px, py, r - .8, 'rgba(212,175,55,.55)', 1.3); icon(i === 16 ? 4 : i, px, py - (i === 8 ? r * .12 : 0), r * .5, '#e8d08a', Math.max(1.3, r * .08));
        if (i === 8) TX(String(s.pot), px, py + r * .66, r * 1.5, Math.round(r * .42), '#f6e3a1', 'center', '700');
      } else {
        const q = QOF[i], col = quarterCol(q), o = s.own[i], dkd = o >= 0 && s.dark[o];
        if (o < 0) {
          const gr = ctx.createRadialGradient(px, py - r * .3, r * .1, px, py, r); gr.addColorStop(0, '#26221b'); gr.addColorStop(1, '#14120f'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
          M.CO(px, py, r - .8, col, 1.6); TX(String(PRICE[i]), px, py + r * .2, r * 1.5, Math.round(r * .62), '#cfc6b1', 'center', '600');
        } else {
          if (!dkd) { const gl = ctx.createRadialGradient(px, py, r * .7, px, py, r * 1.75); gl.addColorStop(0, hexA(col, .5)); gl.addColorStop(1, hexA(col, 0)); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py, r * 1.75, 0, 7); ctx.fill(); }
          const gr = ctx.createRadialGradient(px - r * .25, py - r * .3, r * .1, px, py, r); gr.addColorStop(0, K.shade(col, 1.35)); gr.addColorStop(1, col); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
          M.C(px, py - r * .08, r * .5, ONYX); shape(o, px, py - r * .08, r * .3, o === me ? GOLD : IVORY, null);
          for (let d = 0; d <= s.lv[i]; d++) { const dx = (d - s.lv[i] / 2) * r * .36; M.C(px + dx, py + r * .74, r * .11, '#fffaf0'); }
          if (dkd) { ctx.globalAlpha = .6; M.C(px, py, r + .5, ONYX); ctx.globalAlpha = 1; M.CO(px, py, r - .8, hexA(col, .5), 1.2); }
        }
      }
      if (i === sel) M.CO(px, py, r + 3, IVORY, 1.6);
      if (tgt[i]) { M.CO(px, py, r + 4 + pulse * 2, GOLD, 2.2); const bx = px - r * .75, by = py - r * .75; M.C(bx, by, 8, GOLD); T(String(dest(s, cur, tgt[i][0]).steps), bx, by + 4, 11, '#1a1408', 'center', '800'); }
      if (s.ph === 'taxi' && mine && i !== 20 && i !== s.pos[cur]) { M.CO(px, py, r + 3, i === LS.tx ? GOLD : 'rgba(212,175,55,.35)', i === LS.tx ? 2.4 : 1.2); }
    }
    /* ---- Spielfiguren ---- */
    const groups = {}; for (let k = 0; k < n; k++) (groups[s.pos[k]] = groups[s.pos[k]] || []).push(k);
    for (const key in groups) {
      const list = groups[key], m = list.length;
      list.forEach((k, j) => {
        const vf = LS.vis[k], a = g.pts[Math.floor(vf) % NPL], b = g.pts[(Math.floor(vf) + 1) % NPL], f = vf - Math.floor(vf);
        const ax = a.x + (b.x - a.x) * f, ay = a.y + (b.y - a.y) * f, nx = a.nx + (b.nx - a.nx) * f, ny = a.ny + (b.ny - a.ny) * f;
        const row = m > 3 ? (j < 3 ? 0 : 1) : 0, cnt = m > 3 ? (j < 3 ? 3 : m - 3) : m, idx = m > 3 && j >= 3 ? j - 3 : j, tr = r * .36;
        const off = (idx - (cnt - 1) / 2) * (tr * 2.3), ox = ax + nx * (r * 1.1 + row * tr * 1.7) - ny * off, oy = ay + ny * (r * 1.1 + row * tr * 1.7) + nx * off;
        if (k === cur && !done) { ctx.strokeStyle = hexA(GOLD, .55 + pulse * .35); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(ox, oy, tr + 3.5, 0, 7); ctx.stroke(); }
        shape(k, ox, oy, tr, k === me ? GOLD : IVORY, ONYX, 1.6);
      });
    }
    /* ---- Tippen auf Orte (vor den Knöpfen der Mitte registriert: der zuletzt registrierte Knopf gewinnt) ---- */
    x.hot(g.cx - g.rx - r - 4, g.cy - g.ry - r - 4, 2 * (g.rx + r + 4), 2 * (g.ry + r + 4), () => {
      const px = K.ptr.x, py = K.ptr.y; let b = -1, bd = r + 9;
      for (let i = 0; i < NPL; i++) { const d = Math.hypot(px - g.pts[i].x, py - g.pts[i].y); if (d < bd) { bd = d; b = i; } }
      if (b < 0) return;
      const st = x.s;
      if (isMine(x) && st.ph === 'mv' && ready(x)) { const c = [0, 1, 2].find(c => dest(st, st.cur, c).to === b); if (c !== undefined) { go(x, { k: 'mv', c }); return; } }
      if (isMine(x) && st.ph === 'taxi' && ready(x) && b !== 20 && b !== st.pos[st.cur]) { LS.tx = b; LS.sel = b; K.beep(560, 700, .05, 'sine', .03); return; }
      LS.sel = b; K.beep(520, 600, .04, 'sine', .025);
    });
    /* ---- Mitte ---- */
    const showBtn = mine && rdy && now >= LS.lock && !x.over, compact = s.ph === 'dk' && n >= 5, bh = 44, gp = compact ? 3 : 4;
    const nb = !showBtn ? 0 : s.ph === 'roll' ? 1 : s.ph === 'mv' ? 3 : s.ph === 'dk' ? n - 1 : s.ph === 'taxi' ? 1 : 2;
    const ds = clamp(g.ib * .16, 26, 34), contentH = 54 + (compact ? 2 : ds + 7 + 34) + (nb ? nb * (bh + gp) - gp : 0);
    const y0 = clamp(g.cy - contentH / 2, g.cy - g.ib, g.cy), bw = Math.min(236, Math.max(160, g.ia * 2 + 10));
    const curName = s.nm[cur];
    ctx.fillStyle = hexA(GOLD, .035); ctx.beginPath(); ctx.ellipse(g.cx, g.cy, g.rx - r - 4, g.ry - r - 4, 0, 0, 7); ctx.fill();
    K.stxt('Runde ' + s.round + '/' + ROUNDS, g.cx, y0 + 18, 22, K.gold(y0, y0 + 20));
    let left = 1e9; if (!done && !(s.bots[s.order[cur]] || (x.players.find(p => p.id === s.order[cur]) || {}).bot)) left = typeof s.endsAt === 'number' ? s.endsAt - now : typeof s.left === 'number' ? s.left - (now - LS.rx) : 1e9;
    const lsec = Math.max(0, Math.ceil(left / 1000)), warn = left <= WARN;
    let head;
    if (done) head = 'Die Lichter sind aus';
    else if (mine) head = s.ph === 'roll' ? 'Du bist dran' : s.ph === 'mv' ? 'Wähle deinen Weg' : s.ph === 'buy' ? 'Kaufen?' : s.ph === 'up' ? 'Heller machen?' : s.ph === 'take' ? 'Übernehmen?' : s.ph === 'dk' ? 'Wessen Lichter löschen?' : 'Wohin fliegen?';
    else head = curName + (s.ph === 'roll' ? ' würfelt' : s.ph === 'mv' ? ' wählt den Weg' : s.ph === 'taxi' ? ' ruft ein Taxi' : s.ph === 'dk' ? ' wählt ein Ziel' : ' überlegt');
    TX(head + (warn && !done ? ' · ' + lsec + ' s' : ''), g.cx, y0 + 40, bw, 14, warn && lsec <= 5 ? '#e5718a' : mine ? '#f6e3a1' : '#cfc6b1', 'center', '600');
    if (warn && !done && left > 0) { const fw = bw * .6; M.R(g.cx - fw / 2, y0 + 46, fw, 3, 1.5, 'rgba(255,255,255,.12)'); M.R(g.cx - fw / 2, y0 + 46, fw * clamp(left / WARN, 0, 1), 3, 1.5, lsec <= 5 ? '#e5718a' : GOLD); }
    let y = y0 + 54;
    if (!compact) {
      const rolling = now - LS.rollAt < 450 && !reduced, fk = Math.floor(now / 70);
      const v0 = rolling ? 1 + (fk * 7 + 3) % 6 : s.d[0], v1 = rolling ? 1 + (fk * 5 + 1) % 6 : s.d[1], dim = s.ph === 'roll' || done;
      die(g.cx - ds * .7, y + ds / 2, ds, v0, dim); die(g.cx + ds * .7, y + ds / 2, ds, v1, dim);
      if (rolling && now - LS.rollAt < 20) K.beep(260, 420, .12, 'square', .03);
      y += ds + 7;
      TX(s.lg[0], g.cx, y + 9, g.ia * 2 + 30, 12, IVORY, 'center', '600'); TX(s.lg[1], g.cx, y + 25, g.ia * 2 + 30, 12, '#b8ad96', 'center', '500'); y += 34;
    } else y = y0 + 56;
    const btn2 = (idx, l1, l2, fn, o) => {
      const by = y + idx * (bh + gp) + bh / 2; o = o || {};
      M.btn('', g.cx, by, bw, bh, fn, { primary: !!o.primary, r: 12 });
      if (o.dot !== undefined) M.C(g.cx - bw / 2 + 15, by, 5.5, o.dot);
      const tx0 = o.dot !== undefined ? g.cx + 8 : g.cx, mw = bw - (o.dot !== undefined ? 40 : 18);
      if (l2 && l1) { TX(l1, tx0, by - 5, mw, 10.5, o.primary ? '#4a3a10' : '#a89f89', 'center', '600'); TX(l2, tx0, by + 12, mw, 14, o.primary ? '#1a1408' : '#efe6d2', 'center', '700'); }
      else TX(l2 || l1, tx0, by + 5, mw, 16, o.primary ? '#1a1408' : '#efe6d2', 'center', '700');
    };
    if (showBtn) {
      if (s.ph === 'roll') btn2(0, '', 'Würfeln', () => go(x, { k: 'roll' }), { primary: true });
      else if (s.ph === 'mv') for (let c = 0; c < 3; c++) {
        const d = dest(s, cur, c), info = destInfo(s, cur, d.to, d.wrap, me);
        btn2(c, (c < 2 ? 'Würfel ' : 'Summe ') + d.steps + (d.wrap && d.to !== 0 ? ' · +150 L' : ''), NAME[d.to] + (info ? ' · ' + info : ''), () => go(x, { k: 'mv', c }), { primary: c === 2, dot: isV(d.to) ? quarterCol(QOF[d.to]) : GOLD });
      }
      else if (s.ph === 'buy') { const p = s.pos[cur]; btn2(0, NAME[p] + ' · ' + QN[QOF[p]], 'Kaufen für ' + fmtL(PRICE[p]), () => go(x, { k: 'buy' }), { primary: true, dot: quarterCol(QOF[p]) }); btn2(1, '', 'Weitergehen', () => go(x, { k: 'no' })); }
      else if (s.ph === 'up') { const p = s.pos[cur]; btn2(0, NAME[p] + ' · Stufe ' + (s.lv[p] + 1) + ' → ' + (s.lv[p] + 2), 'Aufhellen für ' + fmtL(upCost(p)), () => go(x, { k: 'up' }), { primary: true, dot: quarterCol(QOF[p]) }); btn2(1, '', 'Lassen', () => go(x, { k: 'no' })); }
      else if (s.ph === 'take') { const p = s.pos[cur]; btn2(0, NAME[p] + ' von ' + s.nm[s.own[p]], 'Übernehmen: ' + fmtL(2 * inv(s, p)), () => go(x, { k: 'take' }), { primary: true, dot: quarterCol(QOF[p]) }); btn2(1, '', 'Lassen', () => go(x, { k: 'no' })); }
      else if (s.ph === 'dk') { let j = 0; for (let t = 0; t < n; t++) if (t !== cur) { const tt = t; btn2(j++, '', s.nm[t] + ' · ' + fmtL(s.cash[t]), () => go(x, { k: 'dk', t: tt })); } }
      else if (s.ph === 'taxi') { if (LS.tx >= 0) btn2(0, 'Taxi-Ziel', 'Fliegen: ' + NAME[LS.tx], () => go(x, { k: 'taxi', i: LS.tx }), { primary: true, dot: isV(LS.tx) ? quarterCol(QOF[LS.tx]) : GOLD }); else TX('Tippe ein Ziel auf der Karte', g.cx, y + 22, bw, 14, '#b8ad96', 'center', '500'); }
      if (s.ph === 'dk') for (let t = 0, j = 0; t < n; t++) if (t !== cur) { shape(t, g.cx - bw / 2 + 16, y + (j++) * (bh + gp) + bh / 2, 6, t === me ? GOLD : IVORY, ONYX, 1); }
    } else if (mine && !done && !rdy) TX('…', g.cx, y + 20, bw, 18, '#b8ad96', 'center', '500');
    /* ---- Details unter dem Ring ---- */
    const [d1, d2] = placeInfo(s, sel, me), dy = Math.min(H - 40, g.detY + 12);
    { const [t1, z1] = fit(d1, Math.min(W - 50, 420), 14, '700'), w1 = ctx.measureText(t1).width; if (isV(sel)) M.C(g.cx - w1 / 2 - 9, dy - 4, 4.5, quarterCol(QOF[sel])); T(t1, g.cx + (isV(sel) ? 5 : 0), dy, z1, IVORY, 'center', '700'); }
    TX(d2, g.cx, dy + 18, Math.min(W - 24, 560), 12, '#b8ad96', 'center', '500');
    /* ---- Regeln ---- */
    K.circle('?', W - 34, 34, () => { LS.rules = !LS.rules; });
    if (LS.rules) rules(x);
  } });

function isMine(x) { const s = x.s; return !x.over && s.ph !== 'done' && s.order[s.cur] === x.me; }
function ready(x) { return !LS.walking && x.now - LS.rollAt > 450; }
function go(x, a) { if (x.now < LS.lock || !isMine(x)) return; LS.lock = x.now + 650; x.act(a); }
function primary(x) {
  const s = x.s; if (!isMine(x) || !ready(x) || x.now < LS.lock) return null;
  switch (s.ph) { case 'roll': return { k: 'roll' }; case 'mv': return { k: 'mv', c: 2 }; case 'buy': return { k: 'buy' }; case 'up': return { k: 'up' }; case 'take': return { k: 'take' };
    case 'taxi': return LS.tx >= 0 ? { k: 'taxi', i: LS.tx } : null; default: return null; }
}
function rules(x) {
  const { W, H } = x, pw = Math.min(W - 24, 540), px = (W - pw) / 2, inner = pw - 36, top = 96, bot = H - 70, legendH = 44;
  ctx.fillStyle = '#0b0a09'; ctx.fillRect(0, 0, W, H);
  let sz = 15, lines;
  for (; sz >= 10; sz--) { let h = 0; lines = RULES.map(([a, b]) => { const l = wrapT(b, inner, sz, '500'); h += sz + 6 + l.length * (sz + 3) + 8; return [a, l]; }); if (h + 28 + legendH <= bot - top) break; }
  K.stxt('Regeln', W / 2, 80, 26, K.gold(56, 80));
  M.R(px, top, pw, bot - top, 16, PANEL); M.O(px, top, pw, bot - top, 16, 'rgba(212,175,55,.35)', 1);
  let y = top + 16;
  for (const [h, l] of lines) { T(h, px + 18, y + sz * .8, sz, '#e8d08a', 'left', '700'); y += sz + 6; for (const t of l) { T(t, px + 18, y + sz * .8, sz, '#d6cdb8', 'left', '500'); y += sz + 3; } y += 8; }
  y = bot - legendH + 6; const cols = 6, cw = inner / cols; for (let i = 0; i < cols; i++) shape(i, px + 18 + cw * (i + .5), y + 6, 6, i === 0 ? GOLD : IVORY, ONYX, 1);
  T('Formen = Spieler (deine ist gold) · Farben = Viertel', W / 2, y + 30, 11, MUTED, 'center', '500');
  M.btn('Schließen', W / 2, H - 34, 160, 44, () => { LS.rules = false; }, { primary: true, size: 16 });
  MP.hot(0, 0, W, H - 60, () => { LS.rules = false; });
  K.circle('?', W - 34, 34, () => { LS.rules = false; });
}
})();
