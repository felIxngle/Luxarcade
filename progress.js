/* lux.arcade – Fortschritt über alle Spiele: Erfahrung (XP), Ränge, drei Lorbeeren pro Spiel, Spiel des Tages. Lokal im Browser gespeichert. */
(() => {
'use strict';
const KEY = 'lux-progress';
const DAILY_IDS = 'tetris snake breakout flap reaction blocks match3 g2048 lights slide memory mines sudoku simon chess connect4 whack tapdot catch dodge jump stack pong invaders balloon fruit orbit gravity rhythm knife cps aim stopwatch maze lunar darts stroop mathrush odd schulte memgrid scramble hangman compare quiz countdots tictactoe nim watersort flood hanoi mastermind higherlower pig rps sudoku4 typing arrows chain pump tunnel guess popstar wordle estimate colormix uno c4net blitz maumau blackjack quizroyale reversi tttnet boxes estate'.split(' ');
// Kritzel-Party braucht mindestens drei Menschen und ist deshalb nicht Teil der Tagesspiel-Auswahl (die Reihenfolge der Tagesspiele bleibt so auch unverändert).
// Meme-Fabrik kam später dazu und bleibt ebenfalls außerhalb der Tagesspiel-Auswahl (sonst verschöbe sich die Reihenfolge).
// Goldschlund und Rudelnacht kamen ebenfalls später dazu und stehen aus demselben Grund nur hier.
const NEUE = 'dame muehle schachnet heimlauf backgammon fuenf flotte domino kalaha leiter bluff wuerfel paarnet hus solitaer tagesraetsel'.split(' ');
const IDS = DAILY_IDS.concat(['kritzel', 'meme', 'schlund', 'rudelnacht'], NEUE);
const MULTI = 'estate uno c4net blitz maumau blackjack quizroyale reversi tttnet boxes kritzel meme rudelnacht'.split(' ').concat(NEUE);
const RANKS = [[0, 'Novize'], [600, 'Bronze'], [1800, 'Silber'], [4500, 'Gold'], [9500, 'Platin'], [17500, 'Diamant'], [30000, 'Legende']];
// Sicherheit: localStorage ist änderbar (Konsole, Fremdskripte) und wird teils per innerHTML angezeigt. Darum nur Zahlen und sichere Spiel-IDs übernehmen.
const num = (v, max = 1e9) => { v = Math.floor(Number(v)); return Number.isFinite(v) ? Math.min(Math.max(v, 0), max) : 0; };
const clean = d => { const o = { xp: 0, games: {} }; if (!d || typeof d !== 'object') d = {}; o.xp = num(d.xp, 1e8);
  if (d.games && typeof d.games === 'object') Object.keys(d.games).slice(0, 200).forEach(k => { const g = d.games[k]; if (!/^[a-z0-9]{1,24}$/.test(k) || !g || typeof g !== 'object') return;
    o.games[k] = { plays: num(g.plays, 1e7), best: num(g.best), records: num(g.records, 1e7), last: num(g.last, 1e14), daily: num(g.daily, 99999999) }; });
  const st = d.streak && typeof d.streak === 'object' ? d.streak : {};
  o.streak = { n: num(st.n, 99999), best: num(st.best, 99999), last: num(st.last, 99999999) };
  const q = d.quests && typeof d.quests === 'object' ? d.quests : {};
  o.quests = { day: num(q.day, 99999999), plays: num(q.plays, 9999), records: num(q.records, 9999), daily: num(q.daily, 9), multi: num(q.multi, 9999),
    seen: Array.isArray(q.seen) ? q.seen.filter(k => typeof k === 'string' && IDS.includes(k)).slice(0, 80) : [], done: Array.isArray(q.done) ? q.done.slice(0, 3).map(Boolean) : [], all: !!q.all };
  o.ach = Array.isArray(d.ach) ? d.ach.filter(k => typeof k === 'string' && ACH_IDS.includes(k)) : [];
  return o; };
const load = () => { try { return clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return clean(null); } };
const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
const day = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const daily = list => { if (!list || !list.length) return null; let h = day(); h = (h * 2654435761) >>> 0; return list[h % list.length]; };
const dayOf = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayOf(d); };
// Tagesaufgaben: jeden Tag drei aus dem Pool, für alle gleich (aus dem Datum abgeleitet)
const QPOOL = [
  ['plays', 3, 'Spiele 3 Runden', 25], ['plays', 6, 'Spiele 6 Runden', 40], ['seen', 3, 'Spiele 3 verschiedene Spiele', 30],
  ['seen', 5, 'Probiere 5 verschiedene Spiele', 45], ['records', 1, 'Stelle einen persönlichen Rekord auf', 30], ['records', 2, 'Knacke zwei Rekorde', 45],
  ['daily', 1, 'Spiele das Spiel des Tages', 25], ['multi', 1, 'Spiele eine Mehrspieler-Partie', 35]];
function questsFor(dy) { let h = (dy * 2246822519) >>> 0; const pool = QPOOL.map((q, i) => i), out = [];
  while (out.length < 3 && pool.length) { h = (h * 1664525 + 1013904223) >>> 0; const i = pool.splice(h % pool.length, 1)[0]; if (!out.some(j => QPOOL[j][0] === QPOOL[i][0])) out.push(i); }
  return out.map(i => QPOOL[i]); }
const qval = (q, k) => k === 'seen' ? q.seen.length : q[k] || 0;
function quests(d) { d = d || load(); const td = day(), q = d.quests && d.quests.day === td ? d.quests : { day: td, plays: 0, records: 0, daily: 0, multi: 0, seen: [], done: [], all: false };
  return { list: questsFor(td).map(([k, n, t, xp], i) => ({ key: k, target: n, title: t, xp, have: Math.min(qval(q, k), n), done: !!q.done[i] })), all: q.all, bonus: 50 }; }
// Erfolge: [id, Titel, Beschreibung, Prüfung(Daten, Statistik)]
const ACH = [
  ['first', 'Erster Zug', 'Spiele dein erstes Spiel.', (d, s) => s.plays >= 1],
  ['p25', 'Stammgast', 'Spiele 25 Runden.', (d, s) => s.plays >= 25],
  ['p100', 'Dauerbrenner', 'Spiele 100 Runden.', (d, s) => s.plays >= 100],
  ['p500', 'Unermüdlich', 'Spiele 500 Runden.', (d, s) => s.plays >= 500],
  ['v10', 'Entdecker', 'Spiele 10 verschiedene Spiele.', (d, s) => s.variety >= 10],
  ['v30', 'Weltenbummler', 'Spiele 30 verschiedene Spiele.', (d, s) => s.variety >= 30],
  ['vall', 'Komplettist', 'Spiele jedes Spiel mindestens einmal.', (d, s) => s.variety >= IDS.length],
  ['r10', 'Rekordjäger', 'Stelle 10 persönliche Rekorde auf.', (d, s) => s.records >= 10],
  ['r50', 'Rekordmaschine', 'Stelle 50 persönliche Rekorde auf.', (d, s) => s.records >= 50],
  ['l3', 'Lorbeerkranz', 'Hole alle drei Lorbeeren in einem Spiel.', (d, s) => s.full >= 1],
  ['l10', 'Lorbeerhain', 'Hole alle drei Lorbeeren in 10 Spielen.', (d, s) => s.full >= 10],
  ['s3', 'Dranbleiber', 'Spiele 3 Tage in Folge.', d => d.streak.best >= 3],
  ['s7', 'Wochenserie', 'Spiele 7 Tage in Folge.', d => d.streak.best >= 7],
  ['s30', 'Monatsserie', 'Spiele 30 Tage in Folge.', d => d.streak.best >= 30],
  ['m5', 'Gesellig', 'Spiele 5 Mehrspieler-Partien.', (d, s) => s.multi >= 5],
  ['qall', 'Tagwerk', 'Erledige alle Tagesaufgaben eines Tages.', d => !!(d.quests && d.quests.all)],
  ['gold', 'Goldrang', 'Erreiche den Rang Gold.', d => d.xp >= RANKS[3][0]],
  ['legend', 'Legende', 'Erreiche den höchsten Rang.', d => d.xp >= RANKS[6][0]]];
const ACH_IDS = ACH.map(a => a[0]), ACH_XP = 50;
function stats(d) { let plays = 0, records = 0, full = 0, variety = 0, multi = 0;
  Object.keys(d.games).forEach(k => { const g = d.games[k]; if (!IDS.includes(k)) return; plays += g.plays; records += g.records; if (g.plays) variety++; if (laurels(g).every(Boolean)) full++; if (MULTI.includes(k)) multi += g.plays; });
  return { plays, records, full, variety, multi }; }
function achievements(d) { d = d || load(); const s = stats(d); return ACH.map(([id, title, desc, ok]) => ({ id, title, desc, won: d.ach.includes(id), ready: !!ok(d, s) })); }
function laurels(g) { g = g || {}; return [g.plays >= 1, g.plays >= 10, (g.records || 0) >= 3]; }
function rank(xp) { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++; const cur = RANKS[i], nx = RANKS[i + 1]; return { name: cur[1], level: i, xp, next: nx ? nx[0] : null, nextName: nx ? nx[1] : null, pct: nx ? (xp - cur[0]) / (nx[0] - cur[0]) : 1 }; }
// Rangreise: jeder Rang hat fünf gleich große Etappen, allein aus den XP-Schwellen gerechnet. Gespeichert wird dafür nichts.
const ETAPPEN = 5;
function weg(xp) { xp = num(xp === undefined ? load().xp : xp, 1e8); const o = [{ rang: 0, name: RANKS[0][1], nr: 0, von: ETAPPEN, xp: 0, ab: 0, tor: true, fertig: true }];
  RANKS.slice(1).forEach(([b, n], i) => { const a = RANKS[i][0]; for (let k = 1; k <= ETAPPEN; k++) { const z = Math.round(a + (b - a) * k / ETAPPEN); o.push({ rang: k === ETAPPEN ? i + 1 : i, name: k === ETAPPEN ? n : RANKS[i][1], nr: k, von: ETAPPEN, xp: z, ab: o[o.length - 1].xp, tor: k === ETAPPEN, fertig: xp >= z }); } });
  const j = o.findIndex(s => !s.fertig); if (j > 0) { o[j].jetzt = true; o[j].pct = (xp - o[j].ab) / (o[j].xp - o[j].ab); } return o; }
// Die letzten sieben Tage, nur aus gespeicherten Daten: Serie und letzter Spieltag je Spiel. true = gespielt, null = darüber ist nichts gespeichert.
function woche() { const d = load(), tage = new Set(); Object.keys(d.games).forEach(k => { const g = d.games[k]; if (g.last) tage.add(dayOf(new Date(g.last))); if (g.daily) tage.add(g.daily); });
  if (d.streak.last && d.streak.n) { const s = String(d.streak.last), t = new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8)); for (let i = 0; i < Math.min(d.streak.n, 400); i++) { tage.add(dayOf(t)); t.setDate(t.getDate() - 1); } }
  return Array.from({ length: 7 }, (_, i) => { const t = new Date(); t.setDate(t.getDate() - 6 + i); return { tag: dayOf(t), kurz: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][t.getDay()], heute: i === 6, gespielt: tage.has(dayOf(t)) || null }; }); }
// Flache Medaillen als Platzhalter, bis die 3D-Fassung (rang3d.js) da ist, und für Geräte ohne WebGL
const MF = [['#b9b09f', '#5d564c'], ['#e0a06a', '#7a431f'], ['#f4f7fa', '#8b939d'], ['#f6e3a1', '#a47c22'], ['#eef4fa', '#8496a8'], ['#e2f0ff', '#5f8fc4'], ['#f9e6a4', '#b08423']];
function medaille(i, dunkel) { i = Math.min(6, Math.max(0, i | 0)); const id = 'lm' + i + (dunkel ? 'd' : ''), [a, b] = dunkel ? ['#3a342b', '#1c1914'] : MF[i], f = `url(#${id})`, k = dunkel ? '#14110d' : '#241b08';
  const l = (x, y, s, c = k) => `<path fill="${c}" transform="translate(${x} ${y}) scale(${s})" d="M-9-12H1v2h-3v20h7l2-5h2l-1 7H-9v-2h3v-20h-3z"/>`;
  const blatt = [1, -1].map(s => Array.from({ length: 8 }, (_, n) => { const w = (90 - s * (16 + n * 19)) * Math.PI / 180; return `<ellipse cx="${(32 + Math.cos(w) * 23).toFixed(1)}" cy="${(33 + Math.sin(w) * 23).toFixed(1)}" rx="2.6" ry="6" transform="rotate(${(w * 180 / Math.PI + s * 28).toFixed(0)} ${(32 + Math.cos(w) * 23).toFixed(1)} ${(33 + Math.sin(w) * 23).toFixed(1)})"/>`; }).join('')).join('');
  const F = [`<path fill="${f}" d="M9 35c0-13 9-21 24-21s23 8 23 19-9 18-24 18S9 46 9 35z"/>${l(32, 32, .8)}`, `<path fill="${f}" d="M32 6c8 1 15 3 21 7 1 22-6 36-21 45C17 49 10 35 11 13c6-4 13-6 21-7z"/><path fill="${k}" opacity=".35" d="M32 12c6 1 11 2 16 5 0 17-5 27-16 34-11-7-16-17-16-34 5-3 10-4 16-5z"/>${l(32, 30, .8, dunkel ? '#4a4338' : '#f3c795')}`,
    `<path fill="${f}" d="M32 3l5 14 13-8-5 14 16 3-14 6 14 9-16 1 5 14-13-8-5 13-5-13-13 8 5-14-16-1 14-9-14-6 16-3-5-14 13 8z"/><circle cx="32" cy="31" r="12" fill="#15130f"/>${l(32, 31, .62, dunkel ? '#4a4338' : '#eef2f6')}`, `<g fill="${f}">${blatt}<circle cx="32" cy="32" r="17"/></g><circle cx="32" cy="32" r="13.5" fill="none" stroke="${k}" stroke-opacity=".4"/>${l(32, 32, .8)}`,
    `<path fill="${f}" d="M32 9l20 11.5v23L32 55 12 43.500v-23z"/><path fill="#15130f" d="M32 17l13 7.500v15L32 47l-13-7.500v-15z"/>${l(32, 32, .66, dunkel ? '#4a4338' : '#eef4fa')}<ellipse cx="32" cy="32" rx="29" ry="9" fill="none" stroke="${f}" stroke-width="2.4" transform="rotate(-14 32 32)" stroke-dasharray="62 24 40 0"/>`,
    `<path fill="${f}" d="M18 15h28l12 13-26 28L6 28z"/><g fill="none" stroke="${dunkel ? '#4a4338' : '#fff'}" stroke-opacity=".75"><path d="M6 28h52M18 15l6 13 8 28 8-28 6-13M24 28l8-13 8 13"/></g>`, `<path fill="${f}" d="M10 50l-4-28 14 11 12-20 12 20 14-11-4 28z"/><path fill="${b}" d="M10 50h44v5H10z"/><g fill="${dunkel ? '#4a4338' : '#d4324c'}"><circle cx="32" cy="42" r="3.600"/><circle cx="20" cy="43" r="2.400"/><circle cx="44" cy="43" r="2.400"/></g><g fill="${f}"><circle cx="6" cy="21" r="3"/><circle cx="32" cy="12" r="3.400"/><circle cx="58" cy="21" r="3"/></g>`];
  return `<svg class="med" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${F[i]}</svg>`; }
function record(game, score) {
  if (typeof game !== 'string' || !IDS.includes(game)) return 0;
  score = Number.isFinite(+score) ? Math.max(0, Math.min(1e9, Math.floor(+score))) : 0;
  const d = load(), g = d.games[game] || (d.games[game] = { plays: 0, best: 0, records: 0 });
  const before = laurels(g).filter(Boolean).length;
  g.plays++; g.last = Date.now(); let gain = 10; const isRecord = score > g.best;
  if (isRecord) { g.records++; gain += 15; g.best = score; }
  const dly = daily(DAILY_IDS);
  if (dly === game && g.daily !== day()) { g.daily = day(); gain += 40; }
  const laurelsWon = laurels(g).filter(Boolean).length - before;
  gain += laurelsWon * 30;
  // Tages-Serie: erstes Spiel des Tages verlängert oder startet die Serie
  const td = day(); let streakUp = false;
  if (d.streak.last !== td) { d.streak.n = d.streak.last === yesterday() ? d.streak.n + 1 : 1; d.streak.last = td; d.streak.best = Math.max(d.streak.best, d.streak.n); streakUp = true; gain += Math.min(d.streak.n, 10) * 5; }
  // Tagesaufgaben fortschreiben
  if (d.quests.day !== td) d.quests = { day: td, plays: 0, records: 0, daily: 0, multi: 0, seen: [], done: [], all: false };
  const q = d.quests; q.plays++; if (isRecord) q.records++; if (dly === game) q.daily = 1; if (MULTI.includes(game)) q.multi++; if (!q.seen.includes(game)) q.seen.push(game);
  const questsDone = [];
  questsFor(td).forEach(([k, n, t, xp], i) => { if (!q.done[i] && qval(q, k) >= n) { q.done[i] = true; gain += xp; questsDone.push(t); } });
  if (!q.all && [0, 1, 2].every(i => q.done[i])) { q.all = true; gain += 50; }
  const r0 = rank(d.xp).level; d.xp += gain;
  // Erfolge (dürfen auch durch die eben gewonnenen XP ausgelöst werden)
  const achNew = []; const s1 = stats(d);
  ACH.forEach(([id, title, , ok]) => { if (!d.ach.includes(id) && ok(d, s1)) { d.ach.push(id); achNew.push(title); } });
  d.xp += achNew.length * ACH_XP; gain += achNew.length * ACH_XP;
  save(d);
  const r1 = rank(d.xp);
  try { const lw = { game, gain, isRecord, laurels: laurelsWon, streak: d.streak.n, streakUp, quests: questsDone, achievements: achNew, rankUp: r1.level > r0 ? r1.name : null, at: Date.now() }; record.last = lw; if (window.LuxProgress) window.LuxProgress.lastReward = lw; } catch (e) {}
  if (r1.level > r0) try { sessionStorage.setItem(NEU, r1.level + ':' + r0); } catch (e) {}
  setTimeout(() => {
    const parts = [];
    if (streakUp && d.streak.n > 1) parts.push(`${d.streak.n} Tage Serie`);
    if (questsDone.length) parts.push(`Aufgabe erledigt: ${questsDone[0]}`);
    if (achNew.length) parts.push(`Erfolg: ${achNew.join(', ')}`);
    if (r1.level > r0) aufstieg(r1, r0, gain); else hinweis(gain, parts, r1);
  }, 2600);
  return gain;
}
// XP-Hinweis: Rangring, Zuwachs und Reststrecke. Fängt keine Klicks ab, stört also kein laufendes Spiel.
let xpEl, xpT;
function hinweis(gain, parts, r) {
  try { stil(); if (!document.body) return; if (!xpEl) { xpEl = document.createElement('div'); xpEl.className = 'lux-xp'; xpEl.setAttribute('role', 'status'); xpEl.innerHTML = '<i><em></em></i><b></b><span></span>'; document.body.appendChild(xpEl); }
    const [i, b, s] = xpEl.children; i.style.setProperty('--p', Math.max(.02, Math.min(1, r.pct)).toFixed(3)); i.firstChild.textContent = r.level + 1; b.textContent = `+${gain} XP`; s.textContent = parts.length ? parts.join(' · ') : r.next ? `noch ${(r.next - r.xp).toLocaleString('de-DE')} bis ${r.nextName}` : r.name;
    xpEl.classList.remove('on'); void xpEl.offsetWidth; xpEl.classList.add('on'); const ts = document.querySelector('.ar-toast.on'); if (ts) ts.style.marginBottom = xpEl.offsetHeight + 10 + 'px'; clearTimeout(xpT); xpT = setTimeout(() => xpEl.classList.remove('on'), 3400);
  } catch (e) { const A = window.Arcade; if (A && A.toast) A.toast([`+${gain} XP`].concat(parts).join(' · ')); }
}
// Läuft schon die nächste Runde, wartet die Feier, bis sie vorbei ist. Wer vorher geht, sieht sie auf der nächsten Website-Seite.
const NEU = 'lux-rang-neu', spielt = () => !!(window.Kit && Kit.scene === 'play' && !window.MP);
function aufstieg(r, von, gain) { if (!spielt()) return celebrate(r, von, gain); hinweis(gain, [`Neuer Rang: ${r.name}. Gefeiert wird nach der Runde.`], r); const t = setInterval(() => { if (!spielt()) { clearInterval(t); setTimeout(() => { if (!spielt()) celebrate(r, von, gain); else aufstieg(r, von, gain); }, 1400); } }, 700); }
addEventListener('load', () => setTimeout(() => { try { const v = /^([1-6]):([0-5])$/.exec(sessionStorage.getItem(NEU) || ''); if (!v || !window.LuxSite) return; const r = rank(load().xp); if (r.level === +v[1]) celebrate(r, +v[2]); else sessionStorage.removeItem(NEU); } catch (e) {} }, 900));
function stil() { if (document.getElementById('lux-rk-css')) return; const st = document.createElement('style'); st.id = 'lux-rk-css';
  st.textContent = `.lux-rk{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 50% 38%,rgba(44,33,14,.97),rgba(9,8,6,.975) 62%);animation:luxrkIn .35s ease-out;color:#f4ecd8;font-family:"Avenir Next",system-ui,sans-serif;text-align:center;-webkit-tap-highlight-color:transparent;touch-action:none}
.lux-rk .in{position:relative;display:grid;justify-items:center;padding:16px 20px max(20px,env(safe-area-inset-bottom));width:100%}
.lux-rk .bu{position:relative;width:min(78vw,44vh,400px);aspect-ratio:1;outline:0}.lux-rk .bu canvas,.lux-rk .bu .med{position:absolute;inset:0;width:100%;height:100%}.lux-rk .bu .med{inset:14%;width:72%;height:72%}.lux-rk .bu.lebt .med{display:none}
.lux-rk .str{position:absolute;left:50%;top:50%;width:170vmax;height:170vmax;margin:-85vmax;pointer-events:none;opacity:0;transition:opacity .9s;background:repeating-conic-gradient(rgba(246,227,161,.17) 0 5deg,transparent 9deg 16deg,rgba(212,175,55,.1) 19deg 21deg,transparent 25deg 30deg);-webkit-mask:radial-gradient(circle,#000 4%,transparent 42%);mask:radial-gradient(circle,#000 4%,transparent 42%);animation:luxrkR 50s linear infinite}
.lux-rk .tx{opacity:0;transform:translateY(18px);transition:opacity .5s .15s,transform .6s .15s cubic-bezier(.2,.9,.3,1.2)}.lux-rk.da .tx{opacity:1;transform:none}.lux-rk.da .str{opacity:1}
.lux-rk small{display:block;color:#d4af37;font-size:16px}.lux-rk h2{font:400 clamp(50px,13vw,104px)/1.04 Didot,"Bodoni 72","Playfair Display",Georgia,serif;margin:4px 0 8px;color:#f0d88a;text-shadow:0 2px 0 #6e5418,0 10px 30px rgba(0,0,0,.6)}.lux-rk .zl{font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}.lux-rk .zi{color:#b8ad97;font-size:15px;margin:6px 0 24px}
.lux-rk button{font:600 17px "Avenir Next",system-ui,sans-serif;min-height:54px;min-width:200px;padding:0 34px;border-radius:16px;border:1px solid #e9cf7c;color:#1a1408;background:linear-gradient(#f0d583,#cfa935);box-shadow:inset 0 1px 0 #fff3c4,0 5px 0 #6e5418,0 16px 30px rgba(0,0,0,.45);cursor:pointer;touch-action:manipulation}.lux-rk button:active{transform:translateY(4px);box-shadow:inset 0 1px 0 #fff3c4,0 1px 0 #6e5418}.lux-rk button:focus-visible{outline:3px solid #f6e3a1;outline-offset:4px}
.lux-rk .fl{position:absolute;left:50%;top:38%;width:9px;height:14px;border-radius:2px;pointer-events:none;animation:luxrkF 2.6s cubic-bezier(.15,.7,.4,1) both}.lux-rk .bu.beb .med{animation:luxrkB .95s ease-in}.lux-rk .bu.neu .med{animation:luxrkN .8s cubic-bezier(.2,.9,.3,1.3)}
@keyframes luxrkIn{from{opacity:0}}@keyframes luxrkR{to{transform:rotate(360deg)}}@keyframes luxrkF{0%{transform:translate(0,0) scale(.2);opacity:1}45%{opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--r)) scale(1);opacity:0}}@keyframes luxrkB{20%{transform:rotate(-3deg)}40%{transform:rotate(4deg)}60%{transform:rotate(-6deg) scale(1.02)}80%{transform:rotate(7deg) scale(1.05)}100%{transform:scale(1.4);filter:brightness(4);opacity:0}}@keyframes luxrkN{from{transform:scale(.1) rotateY(540deg);filter:brightness(4)}}
@media(max-height:560px){.lux-rk .in{grid-template-columns:auto auto;justify-content:center;align-items:center;gap:0 30px}.lux-rk .bu{width:min(80vh,40vw)}.lux-rk h2{font-size:54px}}
.lux-xp{position:fixed;left:50%;bottom:max(24px,env(safe-area-inset-bottom));transform:translate(-50%,24px) scale(.96);opacity:0;visibility:hidden;pointer-events:none;z-index:2147482000;display:flex;align-items:center;gap:11px;max-width:calc(100vw - 24px);padding:8px 18px 8px 9px;border-radius:999px;background:linear-gradient(#211c13,#13110d);border:1px solid rgba(212,175,55,.5);box-shadow:inset 0 1px 0 rgba(246,227,161,.18),0 3px 0 #050404,0 14px 30px rgba(0,0,0,.55);color:#cfc6b0;font:500 14px/1.25 "Avenir Next",system-ui,sans-serif;transition:opacity .3s,transform .4s cubic-bezier(.2,.9,.3,1.3),visibility 0s .4s}.lux-xp.on{opacity:1;visibility:visible;transform:translate(-50%,0);transition-delay:0s}
.lux-xp i{--p:0;flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#d4af37 calc(var(--p)*1turn),rgba(212,175,55,.2) 0)}.lux-xp em{width:25px;height:25px;border-radius:50%;display:grid;place-items:center;background:#15130f;color:#f6e3a1;font:700 13px system-ui,sans-serif}.lux-xp b{color:#f6e3a1;font-weight:700;font-size:16px;white-space:nowrap}.lux-xp span{overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}body.has-tab .lux-xp{bottom:calc(66px + env(safe-area-inset-bottom))}
@media(prefers-reduced-motion:reduce){.lux-rk,.lux-rk .str,.lux-rk .bu .med{animation:none!important}.lux-rk .tx,.lux-xp{transition:none}.lux-rk .fl{display:none}}`; document.head.appendChild(st); }
// Rang-Aufstieg: die alte Medaille bebt und zerspringt, die neue dreht sich aus dem Licht. Three.js wird erst hier geholt; ohne WebGL übernimmt die flache Medaille.
let fest = false;
function celebrate(r, von, gain) {
  if (fest || !document.body || !r) return; fest = true; try { sessionStorage.removeItem(NEU); } catch (e) {}
  let zu = () => { fest = false; };
  try {
    stil(); const ruhe = matchMedia('(prefers-reduced-motion:reduce)').matches, alt = Math.max(0, Math.min(6, von === undefined ? r.level - 1 : von)), vorher = document.activeElement, de = n => Math.round(n).toLocaleString('de-DE');
    const o = document.createElement('div'); o.className = 'lux-rk'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'lux-rk-n');
    o.innerHTML = `<div class="str"></div><div class="in"><div class="bu">${medaille(ruhe ? r.level : alt)}</div><div class="tx"><small>Neuer Rang</small><h2 id="lux-rk-n"></h2><div class="zl"></div><div class="zi"></div><button type="button">Weiter</button></div></div>`;
    const $ = q => o.querySelector(q), bu = $('.bu'), kn = $('button'), zl = $('.zl'); $('h2').textContent = r.name; $('.zi').textContent = r.next ? `Nächstes Ziel: ${r.nextName} bei ${de(r.next)} XP` : 'Höher geht es nicht. Wir haben nachgesehen.'; zl.textContent = de(r.xp) + ' XP';
    let b3 = null, da = false, weg = false, start = false; const uhren = [], nach = (f, ms) => uhren.push(setTimeout(f, ms));
    const taste = e => { if (e.key === 'Tab') { e.preventDefault(); kn.focus(); } else if (e.type === 'keydown' && (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && document.activeElement !== kn))) { e.preventDefault(); zu(); } e.stopImmediatePropagation(); };
    zu = () => { if (weg) return; weg = true; fest = false; uhren.forEach(clearTimeout); clearInterval(wacht); removeEventListener('keydown', taste, true); removeEventListener('keyup', taste, true); if (b3) b3.stopp(); o.remove(); try { if (vorher && vorher.focus) vorher.focus({ preventScroll: true }); } catch (e) {} };
    const wacht = setInterval(() => { if (spielt()) zu(); }, 500); // beginnt trotzdem eine neue Runde, macht die Feier Platz
    ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchend', 'touchmove', 'mousedown', 'mouseup', 'click', 'wheel'].forEach(n => o.addEventListener(n, e => e.stopPropagation(), { passive: true }));
    kn.addEventListener('click', () => zu()); addEventListener('keydown', taste, true); addEventListener('keyup', taste, true);
    const ton = () => { try { if (localStorage.getItem('bpd-muted') === '1') return; const T = [523, 659, 784, 1047, 1319]; if (window.Kit && Kit.beep) return T.forEach((f, i) => setTimeout(() => { if (!weg) Kit.beep(f, f, i > 3 ? .5 : .16, 'triangle', .06); }, i * 95)); const C = window.AudioContext || window.webkitAudioContext; if (!C || !(navigator.userActivation || {}).hasBeenActive) return; const c = new C(); T.forEach((f, i) => { const t = c.currentTime + i * .095, s = c.createOscillator(), g = c.createGain(); s.type = 'triangle'; s.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + (i > 3 ? .8 : .25)); s.connect(g).connect(c.destination); s.start(t); s.stop(t + 1); }); setTimeout(() => c.close(), 2200); } catch (e) {} };
    const knall = () => { if (da || weg) return; da = true; o.classList.add('da'); ton(); nach(() => { try { kn.focus({ preventScroll: true }); } catch (e) {} }, 350); nach(zu, 14000);
      if (ruhe) return; for (let i = 0; i < 44; i++) { const f = document.createElement('i'), w = Math.random() * 6.283, d = 24 + Math.random() * 46; f.className = 'fl'; f.style.cssText = `--x:${(Math.cos(w) * d).toFixed(0)}vmin;--y:${(Math.sin(w) * d + 22).toFixed(0)}vmin;--r:${(Math.random() * 1440 - 720).toFixed(0)}deg;background:${['#f6e3a1', '#d4af37', '#9c7a24', '#f4ecd8'][i % 4]};animation-delay:${(Math.random() * .25).toFixed(2)}s`; o.appendChild(f); }
      if (gain > 0) { const a = r.xp - gain, t0 = performance.now(), z = t => { if (weg) return; const k = Math.min(1, (t - t0) / 1100); zl.textContent = de(a + gain * (1 - Math.pow(1 - k, 3))) + ' XP'; if (k < 1) requestAnimationFrame(z); }; requestAnimationFrame(z); } };
    const flach = () => { if (start || weg) return; start = true; if (ruhe) return knall(); bu.classList.add('beb'); nach(() => { bu.classList.remove('beb'); bu.innerHTML = medaille(r.level); bu.classList.add('neu'); knall(); }, 930); };
    document.body.appendChild(o); try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    nach(flach, 2600); if (!window.WebGL2RenderingContext) flach();
    else import('/rang3d.js').then(m => { if (weg) return; const spaet = start; b3 = m.rang(bu, spaet || ruhe ? r.level : alt, { gross: true }); if (!b3) return flach(); if (spaet) return; start = true; if (ruhe) return knall(); nach(() => b3.wechsel(r.level, { knall }), 350); nach(knall, 3500); }).catch(flach);
  } catch (e) { zu(); }
}
window.LuxProgress = { load, rank, laurels, record, lastReward: null, daily: () => daily(DAILY_IDS), RANKS, game: id => load().games[id] || { plays: 0, best: 0, records: 0 }, today: day,
  quests, achievements, streak: () => { const s = load().streak; return { n: s.last === day() || s.last === yesterday() ? s.n : 0, best: s.best, today: s.last === day() }; }, stats: () => stats(load()), celebrate, weg, woche, medaille };
// Jeden Score, den ein Spiel über Arcade.finish meldet, auch für den Fortschritt zählen
let A;
try {
  const existingArcade = window.Arcade; // Falls arcade.js wider Erwarten vor progress.js lief, geht der Wert nicht verloren
  Object.defineProperty(window, 'Arcade', { configurable: true, get: () => A, set(v) {
    A = v; if (v && typeof v.finish === 'function' && !v.finish.__lux) { const f = v.finish; v.finish = function (game, score) { try { if (typeof game === 'string') { const s2 = Number.isFinite(+score) ? Math.max(0, Math.min(1e9, Math.floor(+score))) : 0, now2 = Date.now(); const seen = v.finish.__seen || (v.finish.__seen = {}); /* Idempotenz-Schlüssel ist nur das Spiel: mehrfache Finish-Aufrufe desselben Spiels binnen 3 s zählen einmal, auch bei wechselndem Score */ if (seen.key === game && now2 - seen.t < 3000) return Promise.resolve('dup'); seen.key = game; seen.t = now2; record(game, s2); if (s2 > 0) setTimeout(() => { try { window.LuxShare && LuxShare.offer(game, s2); } catch (e) {} }, 900); } } catch (e) {} return f.apply(this, arguments); }; v.finish.__lux = 1; }
  } });
  if (existingArcade) window.Arcade = existingArcade;
} catch (e) {}
})();

/* Ergebnis teilen und Herausforderungs-Links.
   Nach jeder Runde (Arcade.finish) erscheint oben kurz „Ergebnis teilen“. Der geteilte Link
   luxarcade.de/spiele/<spiel>.html?beat=<punkte> zeigt Freunden die vorgelegte Punktzahl.
   Bewusst nur die Zahl, kein Name: niemand kann über einen Link fremden Text auf die Seite bringen. */
(() => {
  const SITE = 'https://luxarcade.de', KEY = 'lux-beat';
  let chal = null;
  try {
    const n = parseInt(new URLSearchParams(location.search).get('beat'), 10);
    if (window.LUX_GAME_ID && n > 0 && n < 1e9) sessionStorage.setItem(KEY, JSON.stringify({ g: window.LUX_GAME_ID, s: n }));
    const c = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (c && typeof c.g === 'string' && Number.isFinite(c.s)) chal = c;
  } catch (e) {}
  let el, hideT;
  const css = () => {
    if (document.getElementById('lux-share-css')) return;
    const s = document.createElement('style'); s.id = 'lux-share-css';
    s.textContent = '.lux-share{position:fixed;left:50%;top:max(12px,env(safe-area-inset-top));transform:translate(-50%,-140%);z-index:2147483000;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:8px 8px 8px 16px;border-radius:999px;background:#14120f;border:1px solid rgba(212,175,55,.5);box-shadow:0 10px 30px rgba(0,0,0,.5);color:#e9e1cf;font:600 14px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;transition:transform .35s cubic-bezier(.2,.9,.3,1.2)}'
      + '.lux-share.on{transform:translate(-50%,0)}.lux-share span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.lux-share button{border:0;border-radius:999px;cursor:pointer;font:inherit}.lux-share .go{padding:8px 14px;background:linear-gradient(180deg,#f6e3a1,#d4af37);color:#14120f}.lux-share .x{width:32px;height:32px;background:transparent;color:#b8ad97;font-size:18px}'
      + '@media (prefers-reduced-motion:reduce){.lux-share{transition:none}}';
    document.head.appendChild(s);
  };
  const hide = () => { if (el) el.classList.remove('on'); };
  function offer(game, score) {
    try {
      if (typeof game !== 'string' || !(score > 0) || !document.body) return;
      const name = (window.Arcade && Arcade.GAMES && Arcade.GAMES[game]) || 'lux.arcade';
      const rw = window.LuxProgress && LuxProgress.lastReward;
      let msg = rw && rw.game === game && rw.isRecord ? 'Neuer Rekord: ' : 'Ergebnis: ';
      msg += score.toLocaleString('de-DE') + ' Punkte';
      if (chal && chal.g === game) {
        if (score > chal.s) { msg = 'Herausforderung geschafft!'; try { sessionStorage.removeItem(KEY); } catch (e) {} chal = null; }
        else msg = 'Noch ' + (chal.s - score + 1).toLocaleString('de-DE') + ' Punkte bis zum Sieg';
      }
      css();
      if (!el) {
        el = document.createElement('div'); el.className = 'lux-share'; el.setAttribute('role', 'status');
        el.innerHTML = '<span></span><button type="button" class="go">Teilen</button><button type="button" class="x" aria-label="Schließen">×</button>';
        el.querySelector('.x').onclick = hide;
        document.body.appendChild(el);
      }
      el.querySelector('span').textContent = msg;
      const url = SITE + '/spiele/' + encodeURIComponent((window.LUX_SLUG || {})[game] || game) + '.html?beat=' + score;
      const text = 'Ich habe ' + score.toLocaleString('de-DE') + ' Punkte bei ' + name + ' auf lux.arcade geschafft. Schaffst du mehr?';
      el.querySelector('.go').onclick = async () => {
        clearTimeout(hideT);
        try { if (navigator.share) { await navigator.share({ title: name + ' · lux.arcade', text, url }); hide(); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(text + ' ' + url); if (window.Arcade && Arcade.toast) Arcade.toast('Link kopiert. Schick ihn an deine Freunde!'); hide(); }
        catch (e) { prompt('Link zum Teilen:', url); }
      };
      requestAnimationFrame(() => el.classList.add('on'));
      clearTimeout(hideT); hideT = setTimeout(hide, 12000);
    } catch (e) {}
  }
  window.LuxShare = { offer, challenge: () => chal };
})();
