/* lux.arcade – Fortschritt über alle Spiele: Erfahrung (XP), Ränge, drei Lorbeeren pro Spiel, Spiel des Tages. Lokal im Browser gespeichert. */
(() => {
'use strict';
const KEY = 'lux-progress';
const IDS = 'tetris snake breakout flap reaction blocks match3 g2048 lights slide memory mines sudoku simon chess connect4 whack tapdot catch dodge jump stack pong invaders balloon fruit orbit gravity rhythm knife cps aim stopwatch maze lunar darts stroop mathrush odd schulte memgrid scramble hangman compare quiz countdots tictactoe nim watersort flood hanoi mastermind higherlower pig rps sudoku4 typing arrows chain pump tunnel guess popstar wordle estimate colormix uno c4net blitz maumau blackjack quizroyale'.split(' ');
const RANKS = [[0, 'Novize'], [120, 'Bronze'], [360, 'Silber'], [800, 'Gold'], [1600, 'Platin'], [3200, 'Diamant'], [6400, 'Legende']];
// Sicherheit: localStorage ist änderbar (Konsole, Fremdskripte) und wird teils per innerHTML angezeigt. Darum nur Zahlen und sichere Spiel-IDs übernehmen.
const num = (v, max = 1e9) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0; };
const clean = d => { const o = { xp: 0, games: {} }; if (!d || typeof d !== 'object') return o; o.xp = num(d.xp, 1e8);
  if (d.games && typeof d.games === 'object') Object.keys(d.games).slice(0, 200).forEach(k => { const g = d.games[k]; if (!/^[a-z0-9]{1,24}$/.test(k) || !g || typeof g !== 'object') return;
    o.games[k] = { plays: num(g.plays, 1e7), best: num(g.best), records: num(g.records, 1e7), last: num(g.last, 1e14), daily: num(g.daily, 99999999) }; });
  return o; };
const load = () => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return { xp: 0, games: {} }; } };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
const day = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const daily = list => { if (!list || !list.length) return null; let h = day(); h = (h * 2654435761) >>> 0; return list[h % list.length]; };
function laurels(g) { g = g || {}; return [g.plays >= 1, g.plays >= 10, (g.records || 0) >= 3]; }
function rank(xp) { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++; const cur = RANKS[i], nx = RANKS[i + 1]; return { name: cur[1], level: i, xp, next: nx ? nx[0] : null, nextName: nx ? nx[1] : null, pct: nx ? (xp - cur[0]) / (nx[0] - cur[0]) : 1 }; }
function record(game, score) {
  if (typeof game !== 'string' || !IDS.includes(game)) return 0;
  score = Number.isFinite(+score) ? Math.max(0, Math.min(1e9, Math.floor(+score))) : 0;
  const d = load(), g = d.games[game] || (d.games[game] = { plays: 0, best: 0, records: 0 });
  const before = laurels(g).filter(Boolean).length;
  g.plays++; g.last = Date.now(); let gain = 10; const isRecord = score > g.best;
  if (isRecord) { g.records++; gain += 15; g.best = score; }
  const dly = daily(IDS);
  if (dly === game && g.daily !== day()) { g.daily = day(); gain += 40; }
  const laurelsWon = laurels(g).filter(Boolean).length - before;
  gain += laurelsWon * 30;
  const r0 = rank(d.xp).level; d.xp += gain; save(d);
  try { const lw = { game, gain, isRecord, laurels: laurelsWon, at: Date.now() }; record.last = lw; if (window.LuxProgress) window.LuxProgress.lastReward = lw; } catch (e) {}
  const r1 = rank(d.xp);
  setTimeout(() => { const A = window.Arcade; if (A && A.toast) A.toast(r1.level > r0 ? `Neuer Rang: ${r1.name} · +${gain} XP` : `+${gain} XP`); }, 2600);
  return gain;
}
window.LuxProgress = { load, rank, laurels, record, lastReward: null, daily: () => daily(IDS), RANKS, game: id => load().games[id] || { plays: 0, best: 0, records: 0 }, today: day };
// Jeden Score, den ein Spiel über Arcade.finish meldet, auch für den Fortschritt zählen
let A;
try {
  const existingArcade = window.Arcade; // Falls arcade.js wider Erwarten vor progress.js lief, geht der Wert nicht verloren
  Object.defineProperty(window, 'Arcade', { configurable: true, get: () => A, set(v) {
    A = v; if (v && typeof v.finish === 'function' && !v.finish.__lux) { const f = v.finish; v.finish = function (game, score) { try { if (typeof game === 'string') { const s2 = Number.isFinite(+score) ? Math.max(0, Math.min(1e9, Math.floor(+score))) : 0, now2 = Date.now(); const seen = v.finish.__seen || (v.finish.__seen = {}); /* Idempotenz-Schlüssel ist nur das Spiel: mehrfache Finish-Aufrufe desselben Spiels binnen 3 s zählen einmal, auch bei wechselndem Score */ if (seen.key === game && now2 - seen.t < 3000) return Promise.resolve('dup'); seen.key = game; seen.t = now2; record(game, s2); } } catch (e) {} return f.apply(this, arguments); }; v.finish.__lux = 1; }
  } });
  if (existingArcade) window.Arcade = existingArcade;
} catch (e) {}
})();
