/* Quiz Royale (Mehrspieler, 2–4 Spieler, Host rechnet). Zehn Fragen, je 20 Sekunden,
   vier Antworten A–D, richtige Antwort = 100 Punkte. Canvas-Darstellung im Lux-Stil:
   dunkelgrüner Filz, konzentrische Messingringe, smaragdgrünes Licht, Serifentitel.
   Fairness: Die korrekte Antwort und die einzelnen Antworten stehen NUR im Host-State;
   public() schickt vor der Auflösung nur, wer schon abgegeben hat (submitted-Flags).
   Hinweis (ehrlich): Die Fragenliste liegt in dieser Datei und wird damit an alle
   Clients ausgeliefert – bei diesem statischen Stack ist das bekannt und ok, solange
   die korrekte Antwort erst zur Auflösung freigegeben wird (siehe public()).
   Kein „Wer wird Millionär"-Logo, keine Originalsounds, alle Fragen sind eigene. */
(() => {
'use strict';
const K = Kit, M = Mini, { T } = M, ctx = K.ctx;
const SERIF = 'Didot,"Bodoni 72","Playfair Display",Georgia,"Times New Roman",serif';
const SANS = '"Avenir Next",Avenir,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
const ROUNDS = 10, TIME_MS = 20000, REVEAL_MS = 5000;
const LETTERS = ['A', 'B', 'C', 'D'];
const DOTC = ['#e0566a', '#f5c45a', '#3cc489', '#5b8ee0'];
/* Eigene deutschsprachige Allgemeinwissensfragen: {c: Kategorie, q: Frage, o: 4 Optionen, a: Index der richtigen} */
const QUESTIONS = [
  { c: 'Geografie', q: 'Welches ist die Hauptstadt von Australien?', o: ['Sydney', 'Canberra', 'Melbourne', 'Perth'], a: 1 },
  { c: 'Geografie', q: 'Welcher Fluss ist der längste Afrikas?', o: ['Amazonas', 'Nil', 'Jangtse', 'Donau'], a: 1 },
  { c: 'Geografie', q: 'Welches Land hat die meisten Einwohner?', o: ['China', 'USA', 'Indien', 'Indonesien'], a: 2 },
  { c: 'Geografie', q: 'In welchem Land liegt die Stadt Timbuktu?', o: ['Mali', 'Ägypten', 'Marokko', 'Nigeria'], a: 0 },
  { c: 'Geografie', q: 'Welcher Ozean ist der größte der Erde?', o: ['Atlantik', 'Indischer Ozean', 'Pazifik', 'Nordpolarmeer'], a: 2 },
  { c: 'Geografie', q: 'Welches ist die Hauptstadt von Kanada?', o: ['Toronto', 'Vancouver', 'Ottawa', 'Montreal'], a: 2 },
  { c: 'Geschichte', q: 'In welchem Jahr fiel die Berliner Mauer?', o: ['1979', '1985', '1989', '1991'], a: 2 },
  { c: 'Geschichte', q: 'Wer malte die Mona Lisa?', o: ['Rembrandt', 'Leonardo da Vinci', 'Michelangelo', 'Raffael'], a: 1 },
  { c: 'Geschichte', q: 'Wer war der erste Mensch auf dem Mond?', o: ['Buzz Aldrin', 'Juri Gagarin', 'Neil Armstrong', 'Michael Collins'], a: 2 },
  { c: 'Geschichte', q: 'In welchem Jahr begann der Zweite Weltkrieg?', o: ['1918', '1939', '1941', '1945'], a: 1 },
  { c: 'Geschichte', q: 'Wer schrieb das Drama „Faust"?', o: ['Friedrich Schiller', 'Heinrich Heine', 'Johann Wolfgang von Goethe', 'Thomas Mann'], a: 2 },
  { c: 'Geschichte', q: 'Welches Bauwerk steht in Rom?', o: ['Eiffelturm', 'Kolosseum', 'Akropolis', 'Big Ben'], a: 1 },
  { c: 'Wissenschaft', q: 'Was ist das chemische Symbol für Gold?', o: ['Ag', 'Au', 'Gd', 'Go'], a: 1 },
  { c: 'Wissenschaft', q: 'Welcher Planet ist für seine großen Ringe bekannt?', o: ['Mars', 'Venus', 'Jupiter', 'Saturn'], a: 3 },
  { c: 'Wissenschaft', q: 'Wie viele Beine hat eine Spinne?', o: ['Sechs', 'Acht', 'Zehn', 'Vier'], a: 1 },
  { c: 'Wissenschaft', q: 'Welches Organ pumpt das Blut durch den Körper?', o: ['Leber', 'Lunge', 'Herz', 'Niere'], a: 2 },
  { c: 'Wissenschaft', q: 'Wofür steht die chemische Formel H2O?', o: ['Sauerstoff', 'Wasser', 'Salz', 'Wasserstoff'], a: 1 },
  { c: 'Wissenschaft', q: 'Wie schnell ist Licht ungefähr?', o: ['300 km/s', '30.000 km/s', '300.000 km/s', '3.000.000 km/s'], a: 2 },
  { c: 'Wissenschaft', q: 'Welches ist das größte Landsäugetier der Welt?', o: ['Giraffe', 'Nilpferd', 'Afrikanischer Elefant', 'Nashorn'], a: 2 },
  { c: 'Wissenschaft', q: 'Wie viele Kontinente gibt es auf der Erde?', o: ['Fünf', 'Sechs', 'Sieben', 'Acht'], a: 2 },
  { c: 'Sport', q: 'Wie oft war Deutschland Gastgeber einer Fußball-Weltmeisterschaft der Männer?', o: ['Einmal', 'Zweimal', 'Dreimal', 'Viermal'], a: 1 },
  { c: 'Sport', q: 'Wie viele Spieler einer Mannschaft stehen beim Fußball auf dem Feld?', o: ['Neun', 'Zehn', 'Elf', 'Zwölf'], a: 2 },
  { c: 'Sport', q: 'In welcher Sportart gibt es den Begriff „Grand Slam"?', o: ['Golf', 'Tennis', 'Boxen', 'Rudern'], a: 1 },
  { c: 'Sport', q: 'Wie lang ist ein Marathon ungefähr?', o: ['26 km', '32 km', '42 km', '50 km'], a: 2 },
  { c: 'Sport', q: 'Wie viele Ringe hat das olympische Symbol?', o: ['Vier', 'Fünf', 'Sechs', 'Sieben'], a: 1 },
  { c: 'Musik', q: 'Wer komponierte die 9. Sinfonie mit der „Ode an die Freude"?', o: ['Mozart', 'Bach', 'Beethoven', 'Haydn'], a: 2 },
  { c: 'Musik', q: 'Welches Instrument hat 88 Tasten?', o: ['Gitarre', 'Klavier', 'Geige', 'Orgel'], a: 1 },
  { c: 'Musik', q: 'Wer sang das Lied „Imagine"?', o: ['John Lennon', 'Paul McCartney', 'Bob Dylan', 'Elton John'], a: 0 },
  { c: 'Alltag', q: 'Wie viele Minuten hat eine Stunde?', o: ['30', '45', '60', '90'], a: 2 },
  { c: 'Alltag', q: 'Welcher Wochentag folgt auf Dienstag?', o: ['Montag', 'Mittwoch', 'Donnerstag', 'Freitag'], a: 1 },
  { c: 'Alltag', q: 'Wie viele Tage hat ein Schaltjahr?', o: ['364', '365', '366', '367'], a: 2 },
  { c: 'Alltag', q: 'In welchem Monat ist der kürzeste Tag des Jahres (Nordhalbkugel)?', o: ['Juni', 'September', 'Dezember', 'März'], a: 2 },
  { c: 'Alltag', q: 'Wie viele Farben hat ein Regenbogen der Sage nach?', o: ['Fünf', 'Sechs', 'Sieben', 'Acht'], a: 2 },
  { c: 'Alltag', q: 'Welches ist die Hauptstadt von Bayern?', o: ['Stuttgart', 'München', 'Nürnberg', 'Augsburg'], a: 1 },
  { c: 'Alltag', q: 'In welchem Land stehen die Pyramiden von Gizeh?', o: ['Griechenland', 'Ägypten', 'Mexiko', 'Sudan'], a: 1 },
  { c: 'Alltag', q: 'Wie viele Zähne hat ein erwachsener Mensch normalerweise?', o: ['28', '30', '32', '34'], a: 2 },
  { c: 'Alltag', q: 'Welches Obst ist die Hauptzutat von Guacamole?', o: ['Mango', 'Avocado', 'Papaya', 'Limette'], a: 1 },
  { c: 'Alltag', q: 'Wie viele Sekunden hat eine Minute?', o: ['30', '60', '90', '100'], a: 1 }
];
const isObj = a => !!a && typeof a === 'object' && !Array.isArray(a);
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const okLetter = v => typeof v === 'string' && LETTERS.includes(v);
/* Host-State (voll) vs. öffentlicher State (public): qIdx/endsAt/answers/correct fehlen
   im öffentlichen State während 'ask' – okQ muss beides akzeptieren. */
const okQ = s => isObj(s) && Array.isArray(s.order) && s.order.length >= 2 && s.order.length <= 4 &&
  s.order.every(v => typeof v === 'string' && v.length < 20) && isObj(s.names) && isObj(s.scores) &&
  s.order.every(id => typeof s.names[id] === 'string' && int(s.scores[id], 0, ROUNDS * 100)) &&
  int(s.round, 1, ROUNDS) && int(s.qi, 0, ROUNDS - 1) && ['ask', 'reveal', 'done'].includes(s.phase) &&
  int(s.seed, 0, 1e9) && isObj(s.submitted) && isObj(s.lastGain) &&
  s.order.every(id => s.submitted[id] === undefined || typeof s.submitted[id] === 'boolean') &&
  (s.qIdx === undefined || (Array.isArray(s.qIdx) && s.qIdx.length === ROUNDS && s.qIdx.every(v => int(v, 0, QUESTIONS.length - 1)) && new Set(s.qIdx).size === ROUNDS)) &&
  (s.endsAt === undefined || Number.isFinite(s.endsAt)) &&
  (s.left === undefined || (Number.isFinite(s.left) && s.left >= 0 && s.left <= TIME_MS)) &&
  (s.correct === undefined || s.correct === null || okLetter(s.correct)) &&
  (s.answers === undefined || (isObj(s.answers) && Object.values(s.answers).every(okLetter))) &&
  (s.quest === undefined || s.quest === null || (isObj(s.quest) && typeof s.quest.q === 'string' && s.quest.q.length <= 300 &&
    Array.isArray(s.quest.o) && s.quest.o.length === 4 && s.quest.o.every(v => typeof v === 'string' && v.length <= 80) &&
    typeof s.quest.c === 'string'));
/* Seed pro Raum, vom Host gezogen: bestimmt, welche 10 Fragen in welcher Reihenfolge kommen. */
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pickQs(seed) { const r = rng(seed), idx = QUESTIONS.map((_, i) => i); for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; } return idx.slice(0, ROUNDS); }
const curQ = s => {
  if (s.quest) return s.quest;
  if (Array.isArray(s.qIdx) && QUESTIONS[s.qIdx[s.qi]]) { const q = QUESTIONS[s.qIdx[s.qi]]; return { q: q.q, o: q.o, c: q.c }; }
  return null;
};
function ranking(s) {
  const arr = s.order.map(id => ({ id, name: s.names[id] || '?', score: s.scores[id] || 0 }));
  arr.sort((a, b) => b.score - a.score);
  let place = 0, prev = null;
  arr.forEach((r, i) => { if (r.score !== prev) { place = i + 1; prev = r.score; } r.place = place; });
  return arr;
}
function resolve(s, t) {
  const q = QUESTIONS[s.qIdx[s.qi]];
  const correct = LETTERS[q.a];
  s.correct = correct;
  s.lastGain = {};
  s.order.forEach(id => { const g = s.answers[id] === correct ? 100 : 0; s.lastGain[id] = g; s.scores[id] += g; });
  s.phase = 'reveal'; s.endsAt = t + REVEAL_MS; s.left = REVEAL_MS;
  return true;
}
function answer(x, ans) {
  const s = x.s;
  if (!okQ(s) || x.over || s.phase !== 'ask') return;
  if (s.submitted && s.submitted[x.me]) { M.bad(); return; }
  x.act({ ans, round: s.round });
}
/* Rangliste melden: Die Shell (mp.js checkOver) meldet nur einen eindeutigen Gewinner.
   Bei Gleichstand auf Platz 1 meldet hier jeder Erstplatzierte einmalig seinen eigenen
   Punktestand – Guard per Spiel (Seed) im Modul und in localStorage gegen Refresh. */
let reportedKey = '';
function maybeReport(s, me) {
  if (s.phase !== 'done' || !me) return;
  const rank = ranking(s), top = rank.length ? rank[0].score : 0;
  if (!(top > 0)) return;
  const mine = rank.find(r => r.id === me);
  if (!mine || mine.score !== top) return;
  if (rank.filter(r => r.score === top).length < 2) return; // Einzelgewinner: meldet die Shell
  const key = 'lux-quiz-done:' + s.seed;
  if (reportedKey === key) return;
  reportedKey = key;
  try { if (localStorage.getItem(key) === '1') return; localStorage.setItem(key, '1'); } catch (e) {}
  try { if (window.Arcade && typeof Arcade.finish === 'function') Arcade.finish('quizroyale', mine.score); } catch (e) {}
}
let lastSig = '', seqSeen = -1, recvAt = 0, recvLeft = TIME_MS, RM = false;
try {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  RM = !!mq.matches;
  const f = e => { RM = e.matches; };
  if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f);
} catch (e) {}
function wrap(text, maxW, size, font) {
  ctx.font = size + 'px ' + font;
  const words = String(text).split(' '), lines = [];
  let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width <= maxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
  if (cur) lines.push(cur);
  return lines;
}
function trunc(t, maxW, size) {
  ctx.font = '600 ' + size + 'px ' + SANS;
  if (ctx.measureText(t).width <= maxW) return t;
  let s = String(t);
  while (s.length > 1 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return s + '…';
}
MP.add({
  id: 'quizroyale', title: 'Quiz Royale', desc: 'Zehn Fragen, bis zu vier Spieler, eine Bühne.', min: 2, max: 4,
  init(pl) {
    const seed = (Math.random() * 1e9) | 0;
    const s = { order: pl.map(p => p.id), names: {}, scores: {}, bots: {}, round: 1, qi: 0, phase: 'ask', qIdx: pickQs(seed), seed, endsAt: performance.now() + TIME_MS, left: TIME_MS, answers: {}, submitted: {}, lastGain: {}, correct: null };
    pl.forEach(p => { s.names[p.id] = String(p.name || 'Spieler').slice(0, 14); s.scores[p.id] = 0; if (p.bot) s.bots[p.id] = true; });
    return s;
  },
  /* Öffentlicher Stand: Frage (Text + 4 Optionen, ohne korrekte Antwort) ist öffentlich.
     Vor der Auflösung: weder die korrekte Antwort noch einzelne Antworten – nur submitted-Flags. */
  public(s) {
    const p = Object.assign({}, s);
    delete p.qIdx; delete p.endsAt;
    p.left = Math.max(0, Math.min(TIME_MS, Math.round((s.endsAt || performance.now()) - performance.now())));
    const q = curQ(s);
    p.quest = q ? { q: q.q, o: q.o.slice(), c: q.c } : null;
    if (s.phase === 'ask') { p.correct = null; p.answers = {}; }
    else p.answers = Object.assign({}, s.answers || {});
    p.submitted = Object.assign({}, s.submitted || {});
    p.lastGain = Object.assign({}, s.lastGain || {});
    return p;
  },
  /* turn() liefert nur Bots (für die Shell-Botlogik); Menschen antworten frei, ohne Zugreihenfolge. */
  turn(s) {
    if (!okQ(s) || s.phase !== 'ask') return null;
    return s.order.find(id => s.bots && s.bots[id] && !s.submitted[id]) || null;
  },
  apply(s, pid, a, pl) {
    if (!okQ(s) || typeof pid !== 'string' || !isObj(a)) return false;
    if (s.phase !== 'ask' || !s.order.includes(pid)) return false;
    if (a.round !== undefined && a.round !== s.round) return false; // falsche Runde
    if (!okLetter(a.ans)) return false;
    if (s.submitted[pid]) return false; // doppelte Antwort wird abgelehnt
    s.answers[pid] = a.ans; s.submitted[pid] = true;
    return true;
  },
  bot(s, pid) { return { ans: LETTERS[Math.floor(Math.random() * 4)], round: s.round }; },
  tick(s, t) {
    if (!okQ(s) || !Array.isArray(s.qIdx)) return false;
    if (s.phase === 'ask') {
      s.left = Math.max(0, (s.endsAt || t) - t);
      const all = s.order.every(id => s.submitted[id]);
      if (all || t >= (s.endsAt || 0)) return resolve(s, t); // alle abgegeben oder Zeit abgelaufen
      return false;
    }
    if (s.phase === 'reveal') {
      s.left = Math.max(0, (s.endsAt || t) - t);
      if (t >= (s.endsAt || 0)) {
        if (s.round >= ROUNDS) { s.phase = 'done'; s.left = 0; return true; }
        s.round++; s.qi++; s.phase = 'ask'; s.answers = {}; s.submitted = {}; s.lastGain = {}; s.correct = null;
        s.endsAt = t + TIME_MS; s.left = TIME_MS;
        return true;
      }
      return false;
    }
    return false;
  },
  /* Quiz Royale Rejoin (mp.js): Verbindungs-ID wechseln, Name und Punkte behalten. */
  rejoin(s, oldId, newId) {
    if (!okQ(s) || oldId === newId) return;
    const mv = o => { if (isObj(o) && Object.prototype.hasOwnProperty.call(o, oldId)) { o[newId] = o[oldId]; delete o[oldId]; } };
    s.order = s.order.map(id => id === oldId ? newId : id);
    [s.names, s.scores, s.answers, s.submitted, s.lastGain, s.bots].forEach(mv);
  },
  result(s) {
    if (!okQ(s) || s.phase !== 'done') return null;
    const rank = ranking(s), top = rank[0].score, first = rank.filter(r => r.score === top);
    return { winner: first.length === 1 ? first[0].id : null, winners: first.map(r => ({ id: r.id, pts: top })), pts: top, lines: rank.map(r => r.place + '. ' + r.name.slice(0, 12) + ' – ' + r.score + ' Punkte') };
  },
  draw(x, dt) {
    const { W, H, s, me } = x;
    if (!okQ(s)) throw new Error('bad state');
    const q = curQ(s);
    if (!q) throw new Error('bad state');
    /* Timer: Serverzeit = Host-Zeit. Der Host nutzt s.left direkt; Clients rechnen den
       vom Host gesendeten Restwert ab Empfangszeitpunkt herunter (Uhren laufen nicht synchron). */
    let remain;
    if (x.isHost) remain = typeof s.left === 'number' ? s.left : TIME_MS;
    else {
      if (s.seq !== seqSeen) { seqSeen = s.seq; recvAt = x.now; recvLeft = typeof s.left === 'number' ? s.left : TIME_MS; }
      else if (typeof s.left === 'number' && s.left > recvLeft - (x.now - recvAt) + 1500) { recvAt = x.now; recvLeft = s.left; }
      remain = Math.max(0, recvLeft - (x.now - recvAt));
    }
    const sig = s.phase + '|' + s.round;
    if (sig !== lastSig) {
      if (lastSig) {
        if (s.phase === 'reveal') { const g = (s.lastGain || {})[me]; if (g === 100) { K.beep(660, 880, .12, 'sine', .05); K.beep(880, 1320, .16, 'sine', .05, .1); } else K.beep(220, 160, .18, 'sine', .05); }
        else if (s.phase === 'ask') K.beep(520, 660, .08, 'sine', .04);
      }
      lastSig = sig;
    }
    if (s.phase === 'done') maybeReport(s, me);
    /* Bühne: dunkelgrüner Filz, konzentrische Messingringe, smaragdgrünes Licht (Canvas, kein Bild) */
    const cx = W / 2, cy = H * .40, rx = Math.min(W * .46, 340), ry = Math.min(H * .17, 130);
    const glowA = RM ? .10 : .08 + .05 * Math.sin(x.now / 700);
    let g = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(rx, ry) * 1.15);
    g.addColorStop(0, 'rgba(60,196,137,' + glowA + ')'); g.addColorStop(1, 'rgba(60,196,137,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx * 1.15, ry * 1.5, 0, 0, 7); ctx.fill();
    g = ctx.createRadialGradient(cx, cy - ry * .3, 10, cx, cy, Math.max(rx, ry));
    g.addColorStop(0, '#16301f'); g.addColorStop(1, '#0a140e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(212,175,55,.4)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(212,175,55,.18)';
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * .82, ry * .82, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * .6, ry * .6, 0, 0, 7); ctx.stroke();
    /* Spieler oben: Name, Punkte, Abgabe-Status (nur WER, nie WAS) */
    const n = s.order.length, chipW = Math.min(150, (W - 24) / n - 8), chipH = 46, chipY = 62;
    s.order.forEach((id, i) => {
      const px = W / 2 + (i - (n - 1) / 2) * (chipW + 8);
      ctx.fillStyle = id === me ? 'rgba(212,175,55,.16)' : 'rgba(212,175,55,.07)';
      K.rr(px - chipW / 2, chipY, chipW, chipH, 12); ctx.fill();
      ctx.strokeStyle = id === me ? 'rgba(246,227,161,.8)' : 'rgba(212,175,55,.28)'; ctx.lineWidth = 1; K.rr(px - chipW / 2, chipY, chipW, chipH, 12); ctx.stroke();
      ctx.fillStyle = DOTC[i % DOTC.length]; ctx.beginPath(); ctx.arc(px - chipW / 2 + 14, chipY + 15, 5, 0, 7); ctx.fill();
      T(String((s.names[id] || '?')).slice(0, 12) + (id === me ? ' (du)' : ''), px - chipW / 2 + 24, chipY + 20, 14, '#f4ecd8', 'left', '600');
      T((s.scores[id] || 0) + ' Pkt', px - chipW / 2 + 24, chipY + 37, 12, '#9a917f', 'left', '500');
      if (s.phase === 'ask' && s.submitted[id]) T('✓', px + chipW / 2 - 14, chipY + 24, 16, '#3cc489', 'center', '700');
      else if (s.phase === 'reveal') T((s.lastGain[id] === 100 ? '+100' : '±0'), px + chipW / 2 - 16, chipY + 24, 13, s.lastGain[id] === 100 ? '#3cc489' : '#9a917f', 'center', '700');
    });
    /* Timer (nur wenn das Spiel läuft) */
    if (s.phase !== 'done') {
      const secs = Math.ceil(remain / 1000), low = s.phase === 'ask' && remain <= 5000;
      T(String(secs), W / 2, 148, 34, low ? '#e5718a' : '#f6e3a1', 'center', '700');
      T(s.phase === 'ask' ? 'Sekunden' : 'Auflösung …', W / 2 + 34, 146, 12, '#9a917f', 'left', '500');
      const bw = 220, frac = remain / (s.phase === 'ask' ? TIME_MS : REVEAL_MS);
      ctx.fillStyle = 'rgba(255,255,255,.12)'; K.rr(W / 2 - bw / 2, 158, bw, 4, 2); ctx.fill();
      ctx.fillStyle = low ? '#e5718a' : '#d4af37'; K.rr(W / 2 - bw / 2, 158, Math.max(4, bw * Math.min(1, frac)), 4, 2); ctx.fill();
    }
    /* Frage */
    T('FRAGE ' + s.round + ' VON ' + ROUNDS + ' · ' + String(q.c || '').toUpperCase(), W / 2, 186, 12, '#b8995a', 'center', '600');
    const qLines = wrap(q.q, W - 48, 23, SERIF);
    qLines.slice(0, 4).forEach((l, i) => { ctx.font = '400 23px ' + SERIF; ctx.textAlign = 'center'; ctx.fillStyle = '#f4ecd8'; ctx.fillText(l, W / 2, 218 + i * 30); });
    /* Antwortbuttons A–D (groß, auch auf iPad/Smartphone gut erreichbar) */
    const cols = W >= 560 ? 2 : 1;
    const btnW = cols === 2 ? (W - 64) / 2 : Math.min(W - 40, 520), btnH = 56, gap = 12;
    const btnY0 = 218 + Math.min(4, qLines.length) * 30 + 16;
    const rows = Math.ceil(4 / cols);
    const mineAns = (s.answers || {})[me];
    q.o.forEach((opt, i) => {
      const L = LETTERS[i], col = i % cols, row = (i / cols) | 0;
      const bx = cols === 2 ? W / 2 + (col ? 1 : -1) * (btnW / 2 + 6) : W / 2;
      const by = btnY0 + row * (btnH + gap) + btnH / 2;
      let fill, color, primary = false;
      if (s.phase === 'reveal' && s.correct) {
        if (L === s.correct) { fill = '#1e8c5a'; color = '#f4ecd8'; }
        else if (L === mineAns) { fill = '#b8283f'; color = '#f4ecd8'; }
      } else if (s.phase === 'ask' && L === mineAns) primary = true;
      M.btn(L + ' · ' + trunc(opt, btnW - 64, 16), bx, by, btnW, btnH, () => answer(x, L), { size: 16, primary, fill, color });
    });
    /* Status + Zwischenstand */
    let sy = btnY0 + rows * (btnH + gap) + 26;
    if (s.phase === 'ask') T(s.submitted[me] ? 'Antwort abgegeben ✓ – warte auf die anderen …' : 'Wähle eine Antwort – tippen oder Taste A–D bzw. 1–4', W / 2, sy, 15, s.submitted[me] ? '#3cc489' : '#9a917f', 'center', '600');
    else if (s.phase === 'reveal') {
      T('Richtige Antwort: ' + (s.correct || '–') + (mineAns ? (mineAns === s.correct ? ' · Richtig! +100 Punkte' : ' · Leider falsch') : ' · Keine Antwort abgegeben'), W / 2, sy, 15, mineAns === s.correct ? '#3cc489' : '#f4ecd8', 'center', '600');
      sy += 26;
      T('Zwischenstand:', W / 2, sy, 12, '#b8995a', 'center', '600');
      ranking(s).forEach((r, i) => { const yy = sy + 22 + i * 20; if (yy < H - 8) T(r.place + '. ' + r.name.slice(0, 12) + ' – ' + r.score + ' Punkte', W / 2, yy, 14, r.id === me ? '#f6e3a1' : '#9a917f', 'center', '600'); });
    } /* Phase 'done': kein zweites Endbild hier – die Shell (mp.js drawOver) ist die einzige Endansicht. */
  },
  key(x, e) {
    const s = x.s;
    if (!okQ(s) || s.phase !== 'ask' || x.over) return;
    const map = { a: 'A', b: 'B', c: 'C', d: 'D', 1: 'A', 2: 'B', 3: 'C', 4: 'D' };
    const ans = map[String(e.key).toLowerCase()];
    if (ans) answer(x, ans);
  }
});
})();
