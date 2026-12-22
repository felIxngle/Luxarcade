/* lux.arcade – Fortschritt über alle Spiele: Erfahrung (XP), Ränge, drei Lorbeeren pro Spiel, Spiel des Tages. Lokal im Browser gespeichert. */
(() => {
'use strict';
const KEY = 'lux-progress';
const DAILY_IDS = 'tetris snake breakout flap reaction blocks match3 g2048 lights slide memory mines sudoku simon chess connect4 whack tapdot catch dodge jump stack pong invaders balloon fruit orbit gravity rhythm knife cps aim stopwatch maze lunar darts stroop mathrush odd schulte memgrid scramble hangman compare quiz countdots tictactoe nim watersort flood hanoi mastermind higherlower pig rps sudoku4 typing arrows chain pump tunnel guess popstar wordle estimate colormix uno c4net blitz maumau blackjack quizroyale reversi tttnet boxes estate'.split(' ');
// Kritzel-Party braucht mindestens drei Menschen und ist deshalb nicht Teil der Tagesspiel-Auswahl (die Reihenfolge der Tagesspiele bleibt so auch unverändert).
// Meme-Fabrik kam später dazu und bleibt ebenfalls außerhalb der Tagesspiel-Auswahl (sonst verschöbe sich die Reihenfolge).
// Goldschlund und Rudelnacht kamen ebenfalls später dazu und stehen aus demselben Grund nur hier.
const IDS = DAILY_IDS.concat(['kritzel', 'meme', 'schlund', 'rudelnacht']);
const MULTI = 'estate uno c4net blitz maumau blackjack quizroyale reversi tttnet boxes kritzel meme rudelnacht'.split(' ');
const RANKS = [[0, 'Novize'], [120, 'Bronze'], [360, 'Silber'], [800, 'Gold'], [1600, 'Platin'], [3200, 'Diamant'], [6400, 'Legende']];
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
  ['gold', 'Goldrang', 'Erreiche den Rang Gold.', d => d.xp >= 800],
  ['legend', 'Legende', 'Erreiche den höchsten Rang.', d => d.xp >= 6400]];
const ACH_IDS = ACH.map(a => a[0]), ACH_XP = 50;
function stats(d) { let plays = 0, records = 0, full = 0, variety = 0, multi = 0;
  Object.keys(d.games).forEach(k => { const g = d.games[k]; if (!IDS.includes(k)) return; plays += g.plays; records += g.records; if (g.plays) variety++; if (laurels(g).every(Boolean)) full++; if (MULTI.includes(k)) multi += g.plays; });
  return { plays, records, full, variety, multi }; }
function achievements(d) { d = d || load(); const s = stats(d); return ACH.map(([id, title, desc, ok]) => ({ id, title, desc, won: d.ach.includes(id), ready: !!ok(d, s) })); }
function laurels(g) { g = g || {}; return [g.plays >= 1, g.plays >= 10, (g.records || 0) >= 3]; }
function rank(xp) { let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++; const cur = RANKS[i], nx = RANKS[i + 1]; return { name: cur[1], level: i, xp, next: nx ? nx[0] : null, nextName: nx ? nx[1] : null, pct: nx ? (xp - cur[0]) / (nx[0] - cur[0]) : 1 }; }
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
  setTimeout(() => {
    const A = window.Arcade, parts = [`+${gain} XP`];
    if (streakUp && d.streak.n > 1) parts.push(`${d.streak.n} Tage Serie`);
    if (questsDone.length) parts.push(`Aufgabe erledigt: ${questsDone[0]}`);
    if (achNew.length) parts.push(`Erfolg: ${achNew.join(', ')}`);
    if (r1.level > r0) celebrate(r1); else if (A && A.toast) A.toast(parts.join(' · '));
  }, 2600);
  return gain;
}
// Rang-Aufstieg: kurzer, festlicher Moment über dem Spiel (nur DOM + textContent, kein HTML aus Daten)
function celebrate(r) {
  try {
    if (!document.getElementById('lux-rk-css')) { const st = document.createElement('style'); st.id = 'lux-rk-css';
      st.textContent = '.lux-rk{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(circle at 50% 45%,rgba(212,175,55,.22),rgba(5,4,3,.86) 60%);animation:luxrkIn .35s ease-out;cursor:pointer}.lux-rk>div{text-align:center;color:#f4ecd8;font-family:"Avenir Next",system-ui,sans-serif;padding:24px}.lux-rk small{display:block;letter-spacing:.32em;text-transform:uppercase;color:#d4af37;font-size:12px}.lux-rk b{display:block;font:400 clamp(52px,12vw,110px)/1.05 Didot,"Bodoni 72","Playfair Display",Georgia,serif;margin:14px 0 8px;background:linear-gradient(180deg,#f6e3a1,#d4af37 55%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent}.lux-rk span{color:#9a917f;font-size:15px}.lux-rk i{position:absolute;width:8px;height:14px;top:-20px;border-radius:2px;animation:luxrkF linear forwards}@keyframes luxrkIn{from{opacity:0;transform:scale(1.04)}}@keyframes luxrkF{to{transform:translateY(110vh) rotate(720deg)}}@media(prefers-reduced-motion:reduce){.lux-rk,.lux-rk i{animation:none}.lux-rk i{display:none}}';
      document.head.appendChild(st); }
    const o = document.createElement('div'); o.className = 'lux-rk'; o.setAttribute('role', 'alert');
    const box = document.createElement('div'), a = document.createElement('small'), b = document.createElement('b'), c = document.createElement('span');
    a.textContent = 'Neuer Rang'; b.textContent = r.name; c.textContent = r.next ? `Nächstes Ziel: ${r.nextName} bei ${r.next} XP` : 'Höchster Rang erreicht'; box.append(a, b, c); o.appendChild(box);
    for (let i = 0; i < 40; i++) { const f = document.createElement('i'); f.style.left = Math.random() * 100 + '%'; f.style.background = ['#f6e3a1', '#d4af37', '#9c7a24', '#f4ecd8'][i % 4]; f.style.animationDuration = 1.6 + Math.random() * 1.8 + 's'; f.style.animationDelay = Math.random() * .6 + 's'; o.appendChild(f); }
    const close = () => o.remove(); o.onclick = close; setTimeout(close, 4200); document.body.appendChild(o);
  } catch (e) {}
}
window.LuxProgress = { load, rank, laurels, record, lastReward: null, daily: () => daily(DAILY_IDS), RANKS, game: id => load().games[id] || { plays: 0, best: 0, records: 0 }, today: day,
  quests, achievements, streak: () => { const s = load().streak; return { n: s.last === day() || s.last === yesterday() ? s.n : 0, best: s.best, today: s.last === day() }; }, stats: () => stats(load()), celebrate };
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
