/* Lux Estate – Bots in drei Stufen. Läuft wie rules.js im Browser und auf dem Server (identische Kopie in supabase/functions/estate/).
   botMove(state, spieler, stufe, rng) liefert genau eine Aktion; der Aufrufer wendet sie mit act() an und fragt erneut. */
import { BOARD, GROUPS, legal, actor, ownsAll, canBuild, canSellHouse, canMortgage, canUnmortgage, mortValue, unmortCost, rentOf, worth, liquid, BUYABLE, JAIL_FINE, tradeValid } from './rules.js';

const LEVELS = ['easy', 'normal', 'hard'];
export const LEVEL_NAMES = { easy: 'Einfach', normal: 'Normal', hard: 'Schwer' };
/* Wie stark Spieler auf einer Gruppe landen (aus der Würfelstatistik: Orange und Rot sind am meisten wert) */
const HEAT = [0.85, 0.95, 1.05, 1.25, 1.2, 1.05, 1.0, 0.95];

/* Größte Miete, die ein Gegner von mir in den nächsten Würfen verlangen kann → Reserve */
function danger(s, p) {
  let m = 0;
  for (let t = 0; t < 40; t++) { const o = s.own[t]; if (o >= 0 && o !== p && !s.players[o].out) m = Math.max(m, rentOf(s, t, 7, 1)); }
  return m;
}
function reserve(s, p, lvl) {
  if (lvl === 'easy') return 200;
  const d = danger(s, p);
  return lvl === 'hard' ? Math.min(2500, Math.max(300, d * 0.2)) : Math.min(3000, Math.max(300, d * 0.3));
}
/* Wert eines Feldes für Spieler p (Kaufpreis, angepasst an Gruppenlage) */
export function valueOf(s, p, t, lvl) {
  const b = BOARD[t]; if (!BUYABLE(t)) return 0;
  let v = b.price;
  if (b.type === 'prop') {
    const gr = GROUPS[b.g], mine = gr.filter(x => s.own[x] === p).length, others = new Set(gr.filter(x => s.own[x] >= 0 && s.own[x] !== p).map(x => s.own[x]));
    if (lvl !== 'easy') v *= HEAT[b.g];
    if (others.size === 0) v *= 1 + 0.45 * mine + (mine === gr.length - 1 ? 0.6 : 0); /* fehlt nur noch dieses Feld */
    else if (others.size === 1 && mine === 0 && gr.filter(x => s.own[x] >= 0).length === gr.length - 1) v *= 1.5; /* Blockieren */
    else v *= 0.9;
  } else if (b.type === 'jet') v *= 1 + 0.3 * BOARD.filter(x => x.type === 'jet' && s.own[x.i] === p).length;
  else v *= 0.85;
  return v;
}

export function botMove(s, p, lvl, rng) {
  lvl = LEVELS.includes(lvl) ? lvl : 'normal';
  const r = rng || Math.random, me = s.players[p], L = legal(s, p);
  if (actor(s) !== p || !L.length) return null;
  const has = a => L.some(x => x.a === a);
  const res = reserve(s, p, lvl);

  if (s.trade) return { a: judgeTrade(s, p, lvl, r) ? 'accept' : 'reject' };

  if (s.phase === 'auction') {
    const au = s.auction, val = valueOf(s, p, au.t, lvl);
    const pr = BOARD[au.t].price;
    const limit = lvl === 'easy' ? pr * (0.3 + r() * 0.5) : Math.min(lvl === 'hard' ? Math.min(val, pr * (val > pr * 1.5 ? 1.6 : 1)) : Math.min(val * 0.9, pr * 0.95), me.cash - (lvl === 'hard' ? 100 : res * 0.5));
    const step = au.bid < 1000 ? 50 : 100, next = au.bid + step;
    if (next <= limit && next <= me.cash) return { a: 'bid', v: Math.round(next / 10) * 10 };
    return { a: 'pass' };
  }

  if (s.phase === 'debt') {
    if (has('paydebt')) return { a: 'paydebt' };
    const raise = raiseCash(s, p); if (raise) return raise;
    return { a: 'bankrupt' };
  }

  if (s.phase === 'buy') {
    const t = me.pos, b = BOARD[t];
    let want;
    if (lvl === 'easy') want = b.price <= me.cash * 0.7 && r() < 0.6;
    else {
      const v = valueOf(s, p, t, lvl), completes = b.type === 'prop' && GROUPS[b.g].every(x => x === t || s.own[x] === p);
      const rich = Math.max(0, ...s.players.map((q, i) => i !== p && !q.out ? q.cash : 0));
      want = b.price <= me.cash * 0.8 || (completes && me.cash >= b.price) || (v > b.price * 1.4 && me.cash - b.price >= res * 0.4);
      /* Schwer: Kann kein Gegner den Listenpreis bezahlen, ist die Versteigerung billiger */
      if (lvl === 'hard' && rich < b.price * 0.8 && me.cash > rich + 100) want = false;
    }
    if (want && has('buy')) return { a: 'buy' };
    /* Hart: für ein Gruppenfeld lieber eine Hypothek aufnehmen als es abzugeben */
    if (lvl !== 'easy' && !has('buy') && liquid(s, p) - b.price > res && valueOf(s, p, t, lvl) > b.price * (lvl === 'hard' ? 1.3 : 1.6)) {
      const m = cheapMortgage(s, p); if (m) return m;
    }
    return { a: 'decline' };
  }

  if (s.phase === 'roll' && me.jail) {
    const early = BOARD.filter(t => BUYABLE(t.i) && s.own[t.i] < 0).length > 8;
    if (has('usefree')) return { a: 'usefree' };
    if (has('payjail') && (lvl === 'easy' ? r() < 0.5 : early && me.cash > JAIL_FINE + res)) return { a: 'payjail' };
    return { a: 'roll' };
  }

  /* Verwalten vor dem Würfeln und am Zugende */
  if (s.phase === 'roll' || s.phase === 'end') {
    if (lvl !== 'easy' || r() < 0.15) {
      const b = bestBuild(s, p, lvl, res); if (b) return b;
      if (lvl !== 'easy') { const u = L.find(x => x.a === 'unmortgage' && me.cash - unmortCost(x.t) > (lvl === 'hard' ? 8000 : res * 3)); if (u) return u; }
    }
    if (lvl !== 'easy' && s.phase === 'end') { const o = proposeTrade(s, p, lvl, r); if (o) return o; }
    if (me.cash < 0) { const raise = raiseCash(s, p); if (raise) return raise; }
    return { a: s.phase === 'roll' ? 'roll' : 'end' };
  }
  return L[0];
}

function bestBuild(s, p, lvl, res) {
  const me = s.players[p];
  let best = null, bs = -1;
  for (let t = 0; t < 40; t++) {
    if (!canBuild(s, p, t)) continue;
    const b = BOARD[t];
    const open = BOARD.filter(x => BUYABLE(x.i) && s.own[x.i] < 0).length;
    if (me.cash - b.house < (lvl === 'easy' ? 200 : lvl === 'hard' ? Math.max(200, danger(s, p) * 0.12) : res + (open ? 800 : 0))) continue;
    const gain = (b.rents[s.lv[t] + 1] - (s.lv[t] ? b.rents[s.lv[t]] : b.rents[0] * 2)) / b.house * (lvl === 'hard' ? HEAT[b.g] : 1);
    if (gain > bs) { bs = gain; best = t; }
  }
  return best === null ? null : { a: 'build', t: best };
}
function cheapMortgage(s, p) {
  let best = null, bv = Infinity;
  for (let t = 0; t < 40; t++) if (canMortgage(s, p, t)) { const v = valueOf(s, p, t, 'normal') + (BOARD[t].type === 'prop' && ownsAll(s, p, BOARD[t].g) ? 5000 : 0); if (v < bv) { bv = v; best = t; } }
  return best === null ? null : { a: 'mortgage', t: best };
}
function raiseCash(s, p) {
  /* Erst Hypotheken auf Einzelfelder, dann Gebäude verkaufen (billigste zuerst), dann restliche Hypotheken */
  let best = null, bv = Infinity;
  for (let t = 0; t < 40; t++) if (canMortgage(s, p, t) && !(BOARD[t].type === 'prop' && ownsAll(s, p, BOARD[t].g))) { const v = valueOf(s, p, t, 'normal'); if (v < bv) { bv = v; best = { a: 'mortgage', t }; } }
  if (best) return best;
  for (let t = 0; t < 40; t++) if (canSellHouse(s, p, t)) { const v = BOARD[t].house; if (v < bv) { bv = v; best = { a: 'sell', t }; } }
  if (best) return best;
  return cheapMortgage(s, p);
}

/* Handel: Bot bewertet, was er bekommt und abgibt */
function tradeScore(s, p, gets, gives, cashIn, cashOut, lvl) {
  let v = cashIn - cashOut;
  gets.forEach(t => { v += valueOf(s, p, t, lvl) * (s.mort[t] ? 0.6 : 1); });
  gives.forEach(t => { v -= valueOf(s, p, t, lvl) * (s.mort[t] ? 0.6 : 1); });
  return v;
}
function judgeTrade(s, p, lvl, r) {
  const tr = s.trade; if (!tradeValid(s, tr)) return false;
  if (lvl === 'easy') return r() < 0.35;
  const v = tradeScore(s, p, tr.give, tr.get, tr.cashGive, tr.cashGet, lvl);
  /* Gibt der Bot ein Feld ab, das dem anderen eine Gruppe komplettiert? Dann nur gegen deutlichen Aufschlag. */
  const other = tr.from;
  const sim = s.own.slice(); tr.give.forEach(t => { sim[t] = p; }); tr.get.forEach(t => { sim[t] = other; });
  const completes = GROUPS.some((gr, g) => gr.every(x => sim[x] === other) && !gr.every(x => s.own[x] === other));
  const need = completes ? (lvl === 'hard' ? 2500 : 1200) : (lvl === 'hard' ? 300 : 0);
  if (s.players[p].cash + tr.cashGive - tr.cashGet < 200) return false;
  return v >= need;
}
function proposeTrade(s, p, lvl, r) {
  if (s.turns - (s.tradeCool[p] ?? -9) < (lvl === 'hard' ? 6 : 10) || r() > 0.5) return null;
  const me = s.players[p];
  for (let g = 0; g < GROUPS.length; g++) {
    const gr = GROUPS[g], missing = gr.filter(x => s.own[x] !== p);
    if (missing.length !== 1 || gr.some(x => s.lv[x])) continue;
    const t = missing[0], o = s.own[t];
    if (o < 0 || s.players[o].out || s.mort[t] && lvl !== 'hard') continue;
    if (GROUPS[BOARD[t].g].some(x => s.lv[x] > 0)) continue;
    const price = Math.round(BOARD[t].price * (lvl === 'hard' ? 1.6 : 1.4) / 100) * 100 + (o >= 0 && s.players[o].bot ? 1300 : 0);
    if (me.cash - price < 1000) continue;
    const tr = { a: 'offer', to: o, give: [], get: [t], cashGive: price, cashGet: 0 };
    if (tradeValid(s, { from: p, to: o, give: [], get: [t], cashGive: price, cashGet: 0 })) return tr;
  }
  return null;
}

/* Wer am Zug ist, wenn es ein Bot ist (für die Schleife beim Aufrufer) */
export function botTurnOf(s) {
  const a = actor(s);
  if (a < 0) return -1;
  const pl = s.players[a];
  return pl && pl.bot ? a : -1;
}
/* Ersatzzug bei Zeitüberschreitung eines Menschen: vorsichtig, ohne Käufe oder Angebote */
export function autoMove(s, p) {
  const L = legal(s, p); if (!L.length) return null;
  const has = a => L.some(x => x.a === a);
  if (s.trade) return { a: 'reject' };
  if (s.phase === 'auction') return { a: 'pass' };
  if (s.phase === 'buy') return { a: 'decline' };
  if (s.phase === 'debt') return botMove(s, p, 'normal');
  if (has('roll')) return { a: 'roll' };
  if (has('end')) return { a: 'end' };
  return L[0];
}
export { worth };
