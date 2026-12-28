/* Quiz Royale (Mehrspieler, 2–4 Spieler, Host rechnet). Zehn Fragen, je 20 Sekunden,
   vier Antworten A–D, richtige Antwort = 100 Punkte. Darstellung als Gameshow-Bühne
   (DOM-Ebene über dem Canvas): Spotlichter, Gold-Pulte pro Spieler, plastische Antwortplatten.
   Fairness: Die korrekte Antwort und die einzelnen Antworten stehen NUR im Host-State;
   public() schickt vor der Auflösung nur, wer schon abgegeben hat (submitted-Flags).
   Hinweis (ehrlich): Die Fragenliste liegt in dieser Datei und wird damit an alle
   Clients ausgeliefert – bei diesem statischen Stack ist das bekannt und ok, solange
   die korrekte Antwort erst zur Auflösung freigegeben wird (siehe public()).
   Kein „Wer wird Millionär"-Logo, keine Originalsounds, alle Fragen sind eigene. */
(() => {
'use strict';
const K = Kit, M = Mini;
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
  (s.seed === undefined || int(s.seed, 0, 1e9)) && isObj(s.submitted) && isObj(s.lastGain) && (s.bots === undefined || (isObj(s.bots) && Object.values(s.bots).every(v => typeof v === 'boolean'))) &&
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
let lastSig = '', seqSeen = -1, recvAt = 0, recvLeft = TIME_MS, RM = false;
try {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  RM = !!mq.matches;
  const f = e => { RM = e.matches; };
  if (mq.addEventListener) mq.addEventListener('change', f); else if (mq.addListener) mq.addListener(f);
} catch (e) {}
/* ---------- Darstellung: Gameshow-Bühne als DOM-Ebene über dem Canvas ----------
   Rückwand mit Goldlichtleisten, zwei schwenkende Spotlichter, spiegelnder Bühnenboden,
   Fragen-Tafel mit Goldrahmen, Timer-Ring, plastische Antwortplatten (A–D) und
   Gold-Pulte pro Spieler (Lampe = hat abgegeben, nie WAS). Nur Ansicht, Logik oben unverändert. */
function makeQView() {
const DEG = Math.PI / 180, rnd = (a, b) => a + Math.random() * (b - a), f1 = v => (Math.round(v * 10) / 10).toString();
const D = ms => RM ? 0 : ms;
const CSS = `
body.hostgone .q3,body.hostgone .q3t{opacity:0!important;visibility:hidden}
.q3,.q3t{position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden;font-family:${SANS};color:#f4ecd8;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.q3{z-index:4;opacity:0;transition:opacity .5s}.q3.on{opacity:1}.q3t{z-index:6}
.q3 *,.q3t *{box-sizing:border-box}
.q3 button,.q3t button{font-family:inherit;-webkit-appearance:none;appearance:none;margin:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.q3-bg{position:absolute;left:0;top:0;width:100%;height:100%;background:radial-gradient(ellipse at 50% 8%,rgba(246,227,161,.12),rgba(0,0,0,0) 45%),repeating-linear-gradient(90deg,rgba(212,175,55,0) 0 calc(var(--bar) - 2px),rgba(212,175,55,.09) calc(var(--bar) - 2px) var(--bar)),linear-gradient(#120f0b,#0a0907 55%,#060504)}
.q3-arch{position:absolute;left:50%;top:-30vmin;width:150vmin;height:110vmin;margin-left:-75vmin;border-radius:50%;border:1px solid rgba(212,175,55,.16);box-shadow:0 0 0 2.4vmin rgba(212,175,55,.025),0 0 0 2.6vmin rgba(212,175,55,.1),inset 0 0 12vmin rgba(212,175,55,.06)}
.q3-sp{position:absolute;top:-10vh;width:44vmin;height:130vh;transform-origin:50% 0;background:linear-gradient(rgba(255,244,205,.30),rgba(255,236,180,.07) 60%,rgba(255,236,180,0));clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);filter:blur(6px);mix-blend-mode:screen;opacity:.75}
.q3-sp.l{left:4%;animation:q3sw 9s ease-in-out infinite alternate;--a0:-24deg;--a1:-8deg}
.q3-sp.r{right:4%;animation:q3sw 11s ease-in-out infinite alternate-reverse;--a0:24deg;--a1:8deg}
@keyframes q3sw{from{transform:rotate(var(--a0))}to{transform:rotate(var(--a1))}}
.q3-fl{position:absolute;left:50%;bottom:-36vh;width:150vw;height:70vh;margin-left:-75vw;border-radius:50%;background:radial-gradient(ellipse at 50% 30%,rgba(246,227,161,.1),rgba(0,0,0,0) 55%),radial-gradient(ellipse at 50% 40%,#1c1712,#0b0907 70%);box-shadow:inset 0 2px 0 rgba(246,227,161,.5),inset 0 6px 0 rgba(212,175,55,.15),0 -1vh 6vh rgba(212,175,55,.08)}
.q3-wr{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;padding:var(--pt) 14px calc(10px + env(safe-area-inset-bottom))}
.q3-hd{display:flex;align-items:center;gap:14px;width:min(920px,100%);justify-content:center}
.q3-ct{font:600 var(--sm)/1 ${SANS};letter-spacing:.26em;text-transform:uppercase;color:#d4af37;padding:.65em 1.2em;border-radius:2em;background:rgba(11,10,9,.7);box-shadow:0 0 0 1px rgba(212,175,55,.35)}
.q3-ct b{color:#f6e3a1}.q3-ct{white-space:nowrap}
@media (max-width:699px){.q3-hd{gap:10px}.q3-ct{letter-spacing:.1em;padding:.65em 1em}.q3-rd{gap:4px}.q3-rd i{width:7px;height:7px}}
.q3-rd{display:flex;gap:5px}.q3-rd i{width:9px;height:9px;border-radius:50%;background:rgba(212,175,55,.16);box-shadow:inset 0 0 0 1px rgba(212,175,55,.35)}
.q3-rd i.d{background:linear-gradient(#f6e3a1,#b08d2c)}.q3-rd i.c{background:#f6e3a1;box-shadow:0 0 10px rgba(246,227,161,.8)}
.q3-qp{position:relative;margin-top:var(--g);width:min(920px,100%);padding:var(--qpad) calc(var(--tm) + 34px) var(--qpad) 30px;border-radius:20px;background:radial-gradient(ellipse at 50% 0%,rgba(246,227,161,.12),rgba(0,0,0,0) 70%),linear-gradient(#17140f,#0c0a08);box-shadow:0 0 0 1px #6f561a,0 0 0 3px #0b0a09,0 0 0 4px rgba(246,227,161,.65),0 0 0 6px #8f6f20,0 18px 50px rgba(0,0,0,.7),inset 0 1px 0 rgba(246,227,161,.18);min-height:var(--qh);display:flex;align-items:center;justify-content:center}
.q3-qp.in{animation:q3in .6s cubic-bezier(.2,1.1,.3,1) both}
@keyframes q3in{from{opacity:0;transform:translateY(-14px) scale(.97)}}
.q3-q{font:400 var(--qf)/1.25 ${SERIF};text-align:center;color:#f7efdc;text-shadow:0 2px 12px rgba(0,0,0,.6)}
.q3-tm{position:absolute;right:16px;top:50%;width:var(--tm);height:var(--tm);margin-top:calc(var(--tm)/-2)}
.q3-tm svg{position:absolute;left:0;top:0;width:100%;height:100%;transform:rotate(-90deg)}
.q3-tm .bk{fill:rgba(11,10,9,.85);stroke:rgba(212,175,55,.18);stroke-width:6}
.q3-tm .fg{fill:none;stroke:url(#q3g);stroke-width:6;stroke-linecap:round;transition:stroke .3s}
.q3-tm .gw{fill:none;stroke:rgba(246,227,161,.22);stroke-width:13;stroke-linecap:round}.q3-tm .tk{fill:none;stroke:rgba(212,175,55,.5);stroke-width:4;stroke-dasharray:.5 4.5}
.q3-tm.lo .fg{stroke:#e5718a}.q3-tm.lo .gw{stroke:rgba(229,113,138,.35)}
.q3-tm b{position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;font:400 calc(var(--tm)*.42)/1 ${SERIF};color:#f6e3a1}
.q3-tm.lo b{color:#ff9aac;animation:q3beat 1s ease-in-out infinite}
.q3-tm.rv b{font-size:calc(var(--tm)*.15);letter-spacing:.1em;font-family:${SANS};font-weight:700;color:#d4af37}
@keyframes q3beat{50%{transform:scale(1.12)}}
.q3-an{margin-top:var(--g);width:min(920px,100%);display:grid;grid-template-columns:var(--cols);gap:var(--ag)}
.q3-a{position:relative;height:var(--ah);border:0;padding:0;background:none;cursor:pointer;pointer-events:auto;transition:transform .2s cubic-bezier(.2,.8,.2,1),opacity .4s,filter .4s}
.q3-a .rim{position:absolute;left:0;top:0;width:100%;height:100%;clip-path:polygon(var(--cx) 0,calc(100% - var(--cx)) 0,100% 50%,calc(100% - var(--cx)) 100%,var(--cx) 100%,0 50%);background:linear-gradient(#f6e3a1,#d4af37 30%,#7a5f1c 60%,#e9cf7a 80%,#8f6f20);filter:drop-shadow(0 6px 0 #3a2c0c)}
.q3-a .fc{position:absolute;left:2px;top:2px;right:2px;bottom:2px;clip-path:polygon(var(--cx) 0,calc(100% - var(--cx)) 0,100% 50%,calc(100% - var(--cx)) 100%,var(--cx) 100%,0 50%);background:linear-gradient(180deg,rgba(255,255,255,.12),rgba(255,255,255,0) 46%,rgba(0,0,0,.25) 100%),linear-gradient(#2a251d,#120f0b);transition:background .35s;overflow:hidden}
.q3-a .fc::after{content:"";position:absolute;top:0;left:-60%;width:40%;height:100%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,248,220,.45),rgba(255,255,255,0));transform:skewX(-20deg);opacity:0}
.q3-a.ok .fc::after{animation:q3shine 1.1s ease-out .1s}
@keyframes q3shine{0%{opacity:1;left:-60%}100%{opacity:0;left:130%}}
.q3-a .lt{position:absolute;left:calc(var(--cx) * .9);top:50%;width:calc(var(--ah)*.62);height:calc(var(--ah)*.62);margin-top:calc(var(--ah)*-.31);border-radius:50%;display:flex;align-items:center;justify-content:center;font:400 calc(var(--ah)*.34)/1 ${SERIF};color:#1a1408;background:radial-gradient(circle at 40% 30%,#fff4c8,#d4af37 55%,#8f6f20);box-shadow:0 0 0 2px rgba(11,10,9,.8),0 0 0 3px rgba(246,227,161,.5),0 3px 6px rgba(0,0,0,.5)}
.q3-a .tx{position:absolute;left:calc(var(--cx) * .9 + var(--ah)*.8);right:calc(var(--cx) + 8px);top:0;bottom:0;display:flex;align-items:center;font:600 var(--af)/1.15 ${SANS};color:#f4ecd8;text-align:left;text-shadow:0 1px 3px rgba(0,0,0,.6);overflow:hidden}
.q3-a:hover:not(.off){transform:translateY(-2px)}
.q3-a:active:not(.off){transform:none}
.q3-a::before{content:"";position:absolute;left:0;top:9px;width:100%;height:100%;clip-path:polygon(var(--cx) 0,calc(100% - var(--cx)) 0,100% 50%,calc(100% - var(--cx)) 100%,var(--cx) 100%,0 50%);background:linear-gradient(90deg,#2a1f08,#6e5214 22%,#3d2c0c 55%,#7a5f1c 80%,#2a1f08)}
.q3-a>i,.q3-a>.fc,.q3-a>.lt,.q3-a>.tx,.q3-a>.pk{translate:0 0;transition:translate .16s cubic-bezier(.2,.9,.3,1.3),background .35s}
.q3-a:active:not(.off)>i,.q3-a:active:not(.off)>b,.q3-a:active:not(.off)>span{translate:0 7px;transition-duration:.05s}
.q3-a.sel>i,.q3-a.sel>b,.q3-a.sel>span{translate:0 5px}
.q3-a.wait{animation:q3wait .5s ease-in-out infinite alternate}
@keyframes q3wait{from{filter:brightness(.92)}to{filter:brightness(1.22)}}
.q3-a.ok>i,.q3-a.ok>b,.q3-a.ok>span{translate:0 -3px}
.q3-a.bad>i,.q3-a.bad>b,.q3-a.bad>span,.q3-a.dim>i,.q3-a.dim>b,.q3-a.dim>span{translate:0 6px}
.q3-a.sel .fc{background:linear-gradient(180deg,rgba(255,255,255,.2),rgba(255,255,255,0) 50%,rgba(0,0,0,.25)),linear-gradient(#8f6f20,#5a4512)}
.q3-a.sel{filter:drop-shadow(0 0 16px rgba(246,227,161,.5))}
.q3-a.sel .tx{color:#fff6d8}
.q3-a.ok .fc{background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,0) 50%,rgba(0,0,0,.25)),linear-gradient(#2fae78,#0f5a39)}
.q3-a.ok{filter:drop-shadow(0 0 20px rgba(60,196,137,.55))}
.q3-a.bad .fc{background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,0) 50%,rgba(0,0,0,.25)),linear-gradient(#c23a52,#6e1222)}
.q3-a.bad{animation:q3shake .45s}
@keyframes q3shake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.q3-a.dim{opacity:.38;filter:saturate(.4)}
.q3-a.off{cursor:default}
.q3-a.pop{animation:q3pop .5s cubic-bezier(.2,1.3,.35,1) both}
@keyframes q3pop{from{opacity:0;transform:translateY(16px) scale(.94)}}
.q3-a .pk{position:absolute;right:calc(var(--cx) + 4px);top:50%;transform:translateY(-50%);display:flex;gap:3px}
.q3-a .pk i{width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 1.5px rgba(11,10,9,.8),0 0 6px rgba(0,0,0,.5)}
.q3-ms{margin-top:var(--g);min-height:1.4em;font:600 var(--sm)/1.3 ${SANS};letter-spacing:.08em;color:#9a917f;text-align:center}
.q3-ms.ok{color:#5fd49e}.q3-ms.no{color:#ff8a9c}.q3-ms.wt{color:#d4af37}
.q3-pd{margin-top:auto;display:flex;justify-content:center;align-items:flex-end;gap:var(--pg);width:min(920px,100%)}
.q3-po{position:relative;flex:0 1 var(--pw);display:flex;flex-direction:column;align-items:center}
.q3-po .bm{position:absolute;bottom:40%;left:50%;width:220%;height:420%;margin-left:-110%;background:linear-gradient(rgba(255,244,205,0),rgba(255,240,190,.22));clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);opacity:0;transition:opacity .5s;filter:blur(4px);pointer-events:none}
.q3-po.lit .bm{opacity:1}
.q3-po .lamp{width:calc(var(--pw)*.2);height:calc(var(--pw)*.2);max-width:22px;max-height:22px;border-radius:50%;margin-bottom:6px;background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.35),var(--jc) 45%,rgba(0,0,0,.6));opacity:.3;box-shadow:0 0 0 2px rgba(11,10,9,.8),0 0 0 3px rgba(212,175,55,.4);transition:opacity .3s,box-shadow .3s}
.q3-po.sub .lamp{opacity:1;box-shadow:0 0 0 2px rgba(11,10,9,.8),0 0 0 3px rgba(246,227,161,.8),0 0 18px var(--jc)}
.q3-po .top{width:100%;height:calc(var(--ph)*.2);border-radius:50%;background:radial-gradient(ellipse at 50% 40%,#fff1c2,#d4af37 45%,#8f6f20);box-shadow:inset 0 -2px 4px rgba(0,0,0,.35);position:relative;z-index:2}
.q3-po .bx{width:94%;margin-top:calc(var(--ph)*-.1);height:var(--ph);border-radius:0 0 12px 12px;background:linear-gradient(90deg,#5a4512 0%,#b8932e 18%,#f2dc95 34%,#c9a43a 50%,#8f6f20 72%,#4a3812 100%);box-shadow:0 14px 30px rgba(0,0,0,.6),inset 0 -6px 12px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:calc(var(--ph)*.1)}
.q3-po .sc{min-width:72%;padding:.18em .4em;border-radius:8px;background:linear-gradient(#0d0b08,#1b1711);box-shadow:inset 0 2px 5px rgba(0,0,0,.9),0 0 0 1px rgba(246,227,161,.5);font:400 var(--pf)/1 ${SERIF};color:#f6e3a1;text-align:center;text-shadow:0 0 10px rgba(212,175,55,.5)}
.q3-po .nm{margin-top:.45em;max-width:92%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 var(--nf)/1.1 ${SANS};letter-spacing:.04em;color:#1a1408;text-shadow:0 1px 0 rgba(255,246,208,.6)}
.q3-po.me .bx{box-shadow:0 14px 30px rgba(0,0,0,.6),inset 0 -6px 12px rgba(0,0,0,.35),0 0 0 2px #fff3cf,0 0 26px rgba(246,227,161,.45)}
.q3-po .pa{position:absolute;top:-1.6em;left:50%;transform:translateX(-50%);font:400 calc(var(--pf)*.8)/1 ${SERIF};padding:.2em .55em;border-radius:1em;background:rgba(11,10,9,.85);box-shadow:0 0 0 1px rgba(212,175,55,.5);opacity:0;transition:opacity .3s}
.q3-po.rv .pa{opacity:1}
.q3-po .pa.ok{color:#5fd49e}.q3-po .pa.no{color:#ff8a9c}
.q3-fx{position:absolute;left:0;top:0;z-index:700;pointer-events:none;white-space:nowrap}
.q3-gn{font:400 var(--pf)/1 ${SERIF};color:#5fd49e;text-shadow:0 0 12px rgba(60,196,137,.7),0 2px 4px rgba(0,0,0,.8)}
.q3-bn{font:400 var(--bf)/1 ${SERIF};background:linear-gradient(#fff6d2,#f6e3a1 28%,#d4af37 60%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 .06em .12em rgba(0,0,0,.75))}
.q3-lf{position:absolute;left:0;top:0;z-index:720;pointer-events:none;background:linear-gradient(135deg,#fff8dc,#f6e3a1 28%,#d4af37 58%,#a8862c 82%,#e9cf7a);border-radius:1px}
.q3-ov{position:absolute;left:0;top:0;width:100%;height:100%;z-index:900;display:none;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(11,10,9,.45),rgba(5,4,3,.84));opacity:0;transition:opacity .45s}
.q3-ov.on{display:flex}.q3-ov.vis{opacity:1}
.q3-ov .pn{pointer-events:auto;width:min(380px,90vw);padding:26px 24px 22px;border-radius:22px;background:linear-gradient(#18160f,#0e0d0a);border:1px solid rgba(212,175,55,.42);box-shadow:0 30px 80px rgba(0,0,0,.75),0 0 60px rgba(212,175,55,.08);text-align:center;transform:translateY(22px) scale(.96);transition:transform .55s cubic-bezier(.2,1.2,.3,1)}
.q3-ov.vis .pn{transform:none}
.q3-ov .k{font:600 11px/1 ${SANS};letter-spacing:.34em;color:#b8995a}
.q3-ov h2{margin:12px 0 0;font:400 32px/1.1 ${SERIF};color:#f4ecd8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.q3-ov h2.gd{background:linear-gradient(#fff4c8,#f6e3a1 30%,#d4af37 62%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent}
.q3-ov .rule{width:56px;height:1px;background:#d4af37;margin:14px auto 12px}
.q3-ov .rk{display:flex;align-items:center;gap:10px;margin:6px 0;padding:8px 12px;border-radius:12px;background:rgba(212,175,55,.06);box-shadow:inset 0 0 0 1px rgba(212,175,55,.15);font:600 15px/1.2 ${SANS};color:#d9d0bc;text-align:left}
.q3-ov .rk.me{box-shadow:inset 0 0 0 1px rgba(246,227,161,.6);color:#f6e3a1}
.q3-ov .rk i{flex:0 0 26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:400 14px/1 ${SERIF};font-style:normal;color:#1a1408;background:radial-gradient(circle at 40% 30%,#fff4c8,var(--mc) 60%,rgba(0,0,0,.4))}
.q3-ov .rk span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.q3-ov .ln{margin-top:8px;font:500 14px/1.6 ${SANS};color:#9a917f}
.q3-ov .bt{display:block;width:100%;height:48px;margin-top:12px;border-radius:14px;border:1px solid rgba(212,175,55,.28);background:linear-gradient(#2e2a23,#211e19);color:#efe6d2;font:600 16px/46px ${SANS};cursor:pointer;box-shadow:0 1px 0 rgba(255,255,255,.07) inset,0 3px 0 #0a0908}
.q3-ov .bt.pri{margin-top:18px;background:linear-gradient(#f6e3a1,#d4af37 55%,#b08d2c);color:#1a1408;border:0;box-shadow:0 1px 0 #fff6d0 inset,0 3px 0 #7a5f1c,0 10px 22px rgba(0,0,0,.45)}
.q3-bk{position:absolute;left:14px;top:14px;z-index:20;width:40px;height:40px;border-radius:50%;border:1px solid rgba(212,175,55,.6);background:rgba(11,10,9,.55);color:#f6e3a1;font:400 20px/38px ${SANS};text-align:center;cursor:pointer;pointer-events:auto;padding:0;transition:background .2s}
.q3-bk:hover{background:rgba(212,175,55,.16)}
.q3-ti{position:absolute;left:0;right:0;top:0;height:var(--pt);display:flex;align-items:center;justify-content:center;padding-bottom:10px;font:400 var(--tf)/1 ${SERIF};letter-spacing:.18em;text-transform:uppercase;background:linear-gradient(#fff4c8,#f6e3a1 35%,#d4af37 65%,#9c7a24);-webkit-background-clip:text;background-clip:text;color:transparent;pointer-events:none}
@media (prefers-reduced-motion:reduce){.q3-sp{animation:none!important}.q3-a,.q3-qp,.q3-tm b{animation:none!important}}
`;
let root = null, tl = null, awake = false, X = null, frames = 0, gen = 0, lastKey = '', overKey = null, overAt = 0, overBuilt = false;
const E = {}, timers = new Set(), temps = new Set(), shownSc = {};
const mk = (tag, cls, par) => { const e = document.createElement(tag); if (cls) e.className = cls; if (par) par.appendChild(e); return e; };
function later(ms, fn) { const g = gen; if (!(ms > 0)) { fn(); return; } const id = setTimeout(() => { timers.delete(id); if (g === gen && awake) fn(); }, ms); timers.add(id); }
function ensure() {
  if (root) return;
  mk('style', '', document.head).textContent = CSS;
  root = mk('div', 'q3', document.body); root.style.display = 'none'; tl = mk('div', 'q3t', document.body); tl.style.display = 'none';
  mk('div', 'q3-bg', root); mk('div', 'q3-arch', root); mk('div', 'q3-sp l', root); mk('div', 'q3-sp r', root); mk('div', 'q3-fl', root);
  const wr = mk('div', 'q3-wr', root);
  E.ti = mk('div', 'q3-ti', root); E.ti.textContent = 'Quiz Royale';
  E.bk = mk('button', 'q3-bk', root); E.bk.type = 'button'; E.bk.textContent = '←'; E.bk.setAttribute('aria-label', 'Spiel verlassen'); E.bk.addEventListener('click', () => { K.audio(); const c = X && X.ctl; if (c && c.leave) c.leave(); });
  const hd = mk('div', 'q3-hd', wr); E.ct = mk('div', 'q3-ct', hd); E.rd = mk('div', 'q3-rd', hd); E.dots = []; for (let i = 0; i < ROUNDS; i++) E.dots.push(mk('i', '', E.rd));
  E.qp = mk('div', 'q3-qp', wr); E.q = mk('div', 'q3-q', E.qp);
  E.tm = mk('div', 'q3-tm', E.qp); E.tm.innerHTML = '<svg viewBox="0 0 100 100"><defs><linearGradient id="q3g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c8"/><stop offset=".5" stop-color="#d4af37"/><stop offset="1" stop-color="#9c7a24"/></linearGradient></defs><circle class="bk" cx="50" cy="50" r="44"/><circle class="tk" cx="50" cy="50" r="36" pathLength="60"/><circle class="gw" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="0"/><circle class="fg" cx="50" cy="50" r="44" stroke-dasharray="276.5" stroke-dashoffset="0"/></svg><b></b>';
  E.fg = E.tm.querySelector('.fg'); E.gw = E.tm.querySelector('.gw'); E.tn = E.tm.querySelector('b');
  E.an = mk('div', 'q3-an', wr); E.btn = LETTERS.map((L, i) => { const b = mk('button', 'q3-a', E.an); b.type = 'button'; mk('i', 'rim', b); mk('i', 'fc', b); mk('b', 'lt', b).textContent = L; const tx = mk('span', 'tx', b); const pk = mk('span', 'pk', b); b.addEventListener('click', () => { K.audio(); if (X) answer(X, L); }); return { b, tx, pk }; });
  E.ms = mk('div', 'q3-ms', wr); E.pd = mk('div', 'q3-pd', wr); E.pods = new Map();
  const o = E.ov = mk('div', 'q3-ov', tl); const pn = mk('div', 'pn', o); mk('div', 'k', pn).textContent = 'LUX.ARCADE · QUIZ ROYALE';
  E.ovt = mk('h2', '', pn); mk('div', 'rule', pn); E.ovr = mk('div', '', pn); E.ovl = mk('div', 'ln', pn); E.ovb = mk('div', '', pn);
}
function layout() {
  const w = innerWidth, h = innerHeight, port = h > w * 1.05, k = Math.min(w / 1280, h / 800), S = root.style;
  const V = (a, b) => S.setProperty(a, b), cl = (v, a, b) => Math.max(a, Math.min(b, v)), n = X && X.s && X.s.order ? X.s.order.length : 4;
  const ah = Math.round(cl(port ? h * .078 : h * .085, 48, 74));
  V('--pt', Math.round(port ? 66 : cl(h * .09, 60, 80)) + 'px'); V('--g', Math.round(cl(h * .02, 8, 20)) + 'px'); V('--bar', Math.round(cl(w / 14, 40, 110)) + 'px');
  V('--sm', Math.round(cl(w * .011, 10, 13)) + 'px'); V('--qf', Math.round(cl(port ? w * .058 : Math.min(w * .027, h * .042), 19, 36)) + 'px');
  V('--qpad', Math.round(cl(h * .03, 14, 30)) + 'px'); V('--qh', Math.round(cl(h * (port ? .15 : .19), 90, 170)) + 'px'); V('--tm', Math.round(cl(port ? w * .18 : h * .115, 62, 92)) + 'px');
  V('--cols', port || w < 560 ? '1fr' : '1fr 1fr'); V('--ag', Math.round(cl(h * .024, 14, 20)) + 'px'); V('--ah', ah + 'px'); V('--cx', Math.round(ah * .36) + 'px'); V('--af', Math.round(cl(ah * .3, 14, 20)) + 'px');
  const pw = Math.round(cl(Math.min((Math.min(920, w - 28) - (n - 1) * 14) / n, port ? 120 : 190), 74, 190)), ph = Math.round(cl(port ? h * .09 : h * .14, 60, 130));
  V('--pw', pw + 'px'); V('--ph', ph + 'px'); V('--pg', Math.round(cl(w * .02, 8, 28)) + 'px'); V('--pf', Math.round(cl(ph * .3, 17, 32)) + 'px'); V('--nf', Math.round(cl(pw * .1, 11, 15)) + 'px');
  V('--tf', Math.round(cl(w * .018, 15, 22)) + 'px');
  V('--bf', Math.round(cl(w * .06, 36, 76)) + 'px'); tl.style.setProperty('--bf', S.getPropertyValue('--bf')); tl.style.setProperty('--pf', S.getPropertyValue('--pf'));
  return { w, h, port, k };
}
let LW = 0, LH = 0, LN = 0;
function pods(s) {
  const key = s.order.join('|'); if (E.podKey === key) return; E.podKey = key; E.pd.textContent = ''; E.pods.clear();
  s.order.forEach((id, i) => { const po = mk('div', 'q3-po' + (id === X.me ? ' me' : ''), E.pd); po.style.setProperty('--jc', DOTC[i % DOTC.length]);
    mk('i', 'bm', po); mk('i', 'lamp', po); const pa = mk('b', 'pa', po); mk('i', 'top', po); const bx = mk('div', 'bx', po), sc = mk('div', 'sc', bx), nm = mk('div', 'nm', bx);
    nm.textContent = id === X.me ? 'Du' : String(s.names[id] || '?').slice(0, 14); shownSc[id] = s.scores[id] || 0; sc.textContent = String(shownSc[id]);
    E.pods.set(id, { po, sc, pa, nm }); });
}
function fxEl(cls, x, y) { const el = mk('div', 'q3-fx ' + (cls || ''), tl); el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; temps.add(el); return el; }
function drop(el) { temps.delete(el); el.remove(); }
function anim(el, kf, dur, o) { if (RM || !el.animate) { later(Math.min(dur, 800), () => drop(el)); return; } const a = el.animate(kf, Object.assign({ duration: dur, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }, o || {})); a.onfinish = () => drop(el); }
function goldLeaf(cx, cy, n, spread, life) {
  if (RM || !document.body.animate) return;
  for (let i = 0; i < n; i++) {
    const el = mk('i', 'q3-lf', tl), w = rnd(4, 9), h = w * rnd(.55, 1.35); temps.add(el); el.style.width = f1(w) + 'px'; el.style.height = f1(h) + 'px';
    const an = rnd(-172, -8) * DEG, sp = rnd(.3, 1) * spread * 2.6, vx = Math.cos(an) * sp, vy = Math.sin(an) * sp, vt = rnd(55, 125), k = 2.6, sw = rnd(5, 18), om = rnd(3, 7), ph = rnd(0, 6.3), sec = life * rnd(.75, 1.2) / 1000, rz = rnd(0, 360), wx = rnd(-600, 600);
    const kf = [0, .1, .25, .45, .65, .85, 1].map(f => { const t = f * sec, e = (1 - Math.exp(-k * t)) / k, x = cx + vx * e + sw * Math.sin(om * t + ph) * Math.min(1, t * 2), y = cy + vy * e + vt * t;
      return { offset: f, opacity: f < .7 ? 1 : (1 - f) / .3, transform: 'translate3d(' + f1(x) + 'px,' + f1(y) + 'px,0) rotateZ(' + f1(rz) + 'deg) rotateX(' + f1(wx * f) + 'deg)' }; });
    const a = el.animate(kf, { duration: sec * 1000, delay: rnd(0, 120), easing: 'linear', fill: 'both' }); a.onfinish = () => drop(el);
  }
}
function banner(text, x, y, dur) { const el = fxEl('', x, y); el.style.transform = 'translate(-50%,-50%)'; mk('div', 'q3-bn', el).textContent = text;
  anim(el, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.06)', offset: .25 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .7 }, { opacity: 0, transform: 'translate(-50%,-64%) scale(1)' }], dur || 1500); }
function onReveal(s) {
  const me = X.me, mine = (s.answers || {})[me];
  s.order.forEach(id => { const p = E.pods.get(id); if (!p) return; if ((s.lastGain || {})[id] === 100) { p.po.classList.add('lit');
    const r = p.sc.getBoundingClientRect(), el = fxEl('q3-gn', r.left + r.width / 2, r.top); el.textContent = '+100'; anim(el, [{ opacity: 0, transform: 'translate(-50%,0) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-30px) scale(1.1)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,-70px) scale(1)' }], 1500); } });
  if (mine && mine === s.correct) { const b = E.btn[LETTERS.indexOf(mine)].b.getBoundingClientRect(); goldLeaf(b.left + b.width / 2, b.top + b.height / 2, 34, Math.min(b.width, 260) * .5, 1700); }
}
/* Spannungsbogen: Tasten atmen, die falschen versinken nacheinander, zuletzt springt die richtige heraus */
let holdUntil = 0, lastSec = -1;
function stage(s, mine) {
  const wrong = LETTERS.filter(L => L !== s.correct), t0 = 260, st = 210; let i = 0; holdUntil = performance.now() + t0 + st * 3 + 160;
  wrong.sort((a, b) => (a === mine ? 1 : 0) - (b === mine ? 1 : 0)).forEach(L => { const o = E.btn[LETTERS.indexOf(L)]; later(t0 + st * i++, () => { o.b.classList.remove('wait', 'sel'); o.b.classList.add(L === mine ? 'bad' : 'dim'); K.beep(240 - i * 12, 170, .07, 'sine', .03); }); });
  later(t0 + st * 3 + 140, () => { if (!X || !X.s || X.s.phase !== 'reveal' || X.s.round !== s.round) return; revealed(X.s); });
}
function revealed(s) {
  const me = X.me, mine = (s.answers || {})[me], ok = mine && mine === s.correct, o = E.btn[LETTERS.indexOf(s.correct)];
  o.b.classList.remove('wait', 'sel'); o.b.classList.add('ok'); if (!RM && o.b.animate) o.b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045) translateY(-4px)', offset: .35 }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.2,1.2,.35,1)' });
  E.btn.forEach((b, i) => s.order.forEach((id, j) => { if ((s.answers || {})[id] === LETTERS[i]) { const d = mk('i', '', b.pk); d.style.background = DOTC[j % DOTC.length]; d.title = s.names[id] || ''; } }));
  E.ms.textContent = 'Richtig ist ' + s.correct + (mine ? (ok ? ' · Volltreffer, +100 Punkte' : ' · Leider daneben') : ' · Keine Antwort abgegeben'); E.ms.className = 'q3-ms ' + (ok ? 'ok' : 'no');
  E.pods.forEach((p, id) => { const a = (s.answers || {})[id]; p.po.classList.add('rv'); p.po.classList.toggle('sub', (s.lastGain || {})[id] === 100); p.pa.textContent = a || '–'; }); onReveal(s);
  if (ok) { K.beep(660, 880, .12, 'sine', .05); K.beep(880, 1320, .16, 'sine', .05, .1); } else K.beep(220, 160, .18, 'sine', .05);
}
function render(s, remain) {
  const me = X.me, q = curQ(s), mine = (s.answers || {})[me], sub = !!(s.submitted || {})[me];
  pods(s);
  const key = [s.phase, s.round, q.q, mine || '', sub, s.correct || '', JSON.stringify(s.submitted || {}), s.order.map(id => s.scores[id]).join(',')].join('#');
  if (key !== lastKey) {
    const prev = lastKey; lastKey = key; const newQ = prev.split('#').slice(1, 3).join('#') !== [s.round, q.q].join('#'), newPhase = prev.split('#')[0] !== s.phase;
    E.ct.innerHTML = ''; mk('span', '', E.ct).textContent = 'Frage '; mk('b', '', E.ct).textContent = s.round + ' / ' + ROUNDS; mk('span', '', E.ct).textContent = ' · ' + String(q.c || '');
    E.dots.forEach((d, i) => { d.className = i + 1 < s.round || (i + 1 === s.round && s.phase !== 'ask') ? 'd' : i + 1 === s.round ? 'c' : ''; });
    if (newQ) { E.q.textContent = q.q; E.qp.classList.remove('in'); void E.qp.offsetWidth; E.qp.classList.add('in'); }
    const staged = newPhase && s.phase === 'reveal' && !!s.correct && !!prev && !RM; // erst Spannung, dann Auflösung
    E.btn.forEach((o, i) => { const L = LETTERS[i]; o.tx.textContent = q.o[i]; const b = o.b;
      const rev = s.phase !== 'ask' && !!s.correct, cls = ['q3-a'];
      if (rev) { if (staged) cls.push(L === mine ? 'sel' : '', 'wait'); else if (L === s.correct) cls.push('ok'); else if (L === mine) cls.push('bad'); else cls.push('dim'); cls.push('off'); }
      else { if (L === mine) cls.push('sel'); if (sub) cls.push(L === mine ? 'off' : 'dim', 'off'); }
      if (newQ && s.phase === 'ask') cls.push('pop'); b.className = cls.join(' '); if (newQ && !RM) b.style.animationDelay = (i * 70) + 'ms'; else b.style.animationDelay = '';
      b.disabled = s.phase !== 'ask' || sub; b.setAttribute('aria-label', L + ': ' + q.o[i]);
      o.pk.textContent = ''; if (rev && !staged) s.order.forEach((id, j) => { if ((s.answers || {})[id] === L) { const d = mk('i', '', o.pk); d.style.background = DOTC[j % DOTC.length]; d.title = s.names[id] || ''; } }); });
    if (s.phase === 'ask') { E.ms.textContent = sub ? 'Antwort eingeloggt – warte auf die anderen …' : (innerWidth < 700 ? 'Wähle eine Antwort' : 'Wähle eine Antwort – tippen oder Taste A–D bzw. 1–4'); E.ms.className = 'q3-ms' + (sub ? ' wt' : ''); }
    else if (staged) { E.ms.textContent = 'Und richtig ist …'; E.ms.className = 'q3-ms wt'; }
    else if (s.phase === 'reveal') { const ok = mine && mine === s.correct; E.ms.textContent = 'Richtig ist ' + (s.correct || '–') + (mine ? (ok ? ' · Volltreffer, +100 Punkte' : ' · Leider daneben') : ' · Keine Antwort abgegeben'); E.ms.className = 'q3-ms ' + (ok ? 'ok' : 'no'); }
    else { E.ms.textContent = 'Das Finale ist vorbei'; E.ms.className = 'q3-ms wt'; }
    s.order.forEach(id => { const p = E.pods.get(id); if (!p) return; p.po.classList.toggle('sub', s.phase === 'ask' || staged ? !!(s.submitted || {})[id] : s.phase === 'reveal' && (s.lastGain || {})[id] === 100);
      if (s.phase !== 'reveal') p.po.classList.remove('lit');
      const a = (s.answers || {})[id]; p.po.classList.toggle('rv', s.phase === 'reveal' && !!s.correct && !staged); p.pa.textContent = a || '–'; p.pa.className = 'pa ' + (a && a === s.correct ? 'ok' : 'no'); });
    if (staged) stage(s, mine); else if (newPhase && s.phase === 'reveal') onReveal(s);
  }
  // Punkte zählen hoch
  if (performance.now() >= holdUntil) s.order.forEach(id => { const p = E.pods.get(id), v = s.scores[id] || 0; if (!p) return; let c = shownSc[id] === undefined ? v : shownSc[id]; if (c !== v) { c = RM ? v : c < v ? Math.min(v, c + 4) : v; shownSc[id] = c; p.sc.textContent = String(c); } });
  // Timer
  const total = s.phase === 'ask' ? TIME_MS : REVEAL_MS, fr = s.phase === 'done' ? 0 : Math.max(0, Math.min(1, remain / total)), secs = Math.ceil(remain / 1000), lo = s.phase === 'ask' && remain <= 5000;
  E.fg.setAttribute('stroke-dashoffset', f1(276.5 * (1 - fr))); E.gw.setAttribute('stroke-dashoffset', f1(276.5 * (1 - fr)));
  if (lo && s.phase === 'ask' && secs !== lastSec && secs > 0 && !(s.submitted || {})[me]) K.beep(secs === 1 ? 990 : 740, secs === 1 ? 990 : 740, .05, 'sine', .035); lastSec = secs; E.tm.classList.toggle('lo', lo); E.tm.classList.toggle('rv', s.phase !== 'ask');
  const tt = s.phase === 'ask' ? String(secs) : s.phase === 'reveal' ? 'GLEICH' : 'ENDE'; if (E.tn.textContent !== tt) E.tn.textContent = tt;
}
function showOver(r, s) {
  const rank = ranking(s), ws = Array.isArray(r.winners) ? r.winners : [], iWon = ws.some(w => w && w.id === X.me) || r.winner === X.me;
  E.ovt.textContent = iWon ? (ws.length > 1 ? 'Geteilter Sieg' : 'Champion!') : r.winner ? String(s.names[r.winner] || '?').slice(0, 16) + ' gewinnt' : 'Unentschieden'; E.ovt.className = iWon ? 'gd' : '';
  E.ovr.textContent = ''; const MC = ['#d4af37', '#cfd3d8', '#c58b54'];
  rank.forEach(x => { const d = mk('div', 'rk' + (x.id === X.me ? ' me' : ''), E.ovr), i = mk('i', '', d); i.textContent = String(x.place); i.style.setProperty('--mc', MC[x.place - 1] || '#6f6656'); mk('span', '', d).textContent = x.name.slice(0, 16) + (x.id === X.me ? ' (du)' : ''); mk('b', '', d).textContent = x.score + ' Pkt'; });
  E.ovl.textContent = '';
  if (r.startedAt) { const sec = Math.max(0, Math.round((performance.now() - r.startedAt) / 1000)); mk('div', '', E.ovl).textContent = 'Spielzeit: ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
  let rw = null; try { if (window.LuxProgress && LuxProgress.lastReward && LuxProgress.lastReward.game === 'quizroyale' && Date.now() - LuxProgress.lastReward.at < 20000) rw = LuxProgress.lastReward; } catch (e) {}
  if (rw) mk('div', '', E.ovl).textContent = '+' + rw.gain + ' XP' + (rw.laurels ? ' · +' + rw.laurels + (rw.laurels === 1 ? ' Lorbeer' : ' Lorbeeren') : '');
  E.ovb.textContent = ''; const c = X.ctl || {};
  const b = (label, fn, pri) => { const bt = mk('button', 'bt' + (pri ? ' pri' : ''), E.ovb); bt.type = 'button'; bt.textContent = label; bt.addEventListener('click', () => { K.audio(); hideOver(); if (fn) fn(); }); };
  const back = () => { if (c.leave) c.leave(); location.href = 'games.html'; };
  if (X.isHost) { b('Nochmal spielen', c.again, true); if (X.net) b('Zur Lobby', c.lobby); b('Zurück zu den Spielen', back); }
  else { b('Nochmal spielen', () => { if (c.rematch) c.rematch(); }, true); b('Zurück zu den Spielen', back); }
  E.ov.classList.add('on'); void E.ov.offsetWidth; E.ov.classList.add('vis'); overBuilt = true;
  if (iWon) { banner('Champion!', innerWidth / 2, innerHeight * .3, 2000); goldLeaf(innerWidth / 2, innerHeight * .32, 60, Math.min(innerWidth, innerHeight) * .35, 2400); }
}
function hideOver() { if (!E.ov) return; E.ov.classList.remove('vis', 'on'); overBuilt = false; }
function frame(x, s, remain) {
  X = x; ensure(); if (!awake) { awake = true; root.style.display = tl.style.display = ''; frames = 0; lastKey = ''; } if (++frames === 2) root.classList.add('on');
  const n = s.order.length; if (innerWidth !== LW || innerHeight !== LH || n !== LN) { LW = innerWidth; LH = innerHeight; LN = n; layout(); }
  const ti = 'Quiz Royale' + (x.code ? ' · ' + x.code : ''); if (E.ti.textContent !== ti) E.ti.textContent = ti;
  render(s, remain);
  const t = performance.now();
  if (x.res) { if (overKey !== x.res) { overKey = x.res; overAt = t + D(1400); } if (!overBuilt && t >= overAt) showOver(x.res, s); }
  else if (overKey) { overKey = null; hideOver(); }
}
function sleep() {
  if (!awake) return; awake = false; gen++; timers.forEach(clearTimeout); timers.clear(); temps.forEach(el => el.remove()); temps.clear();
  hideOver(); overKey = null; lastKey = ''; E.podKey = ''; LW = 0; root.classList.remove('on'); root.style.display = tl.style.display = 'none';
}
function probe() { if (!awake) return { active: false }; const c = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  return { active: true, ans: E.btn.map((o, i) => Object.assign({ L: LETTERS[i], dis: o.b.disabled }, c(o.b))), over: overBuilt ? [...E.ovb.querySelectorAll('button')].map(b => Object.assign({ t: b.textContent }, c(b))) : null }; }
MP.quizProbe = probe;
return { frame, sleep };
}
const QV = makeQView();
MP.add({
  id: 'quizroyale', title: 'Quiz Royale', desc: 'Zehn Fragen, bis zu vier Spieler, eine Bühne.', min: 2, max: 4, ownOver: true,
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
    delete p.qIdx; delete p.endsAt; delete p.seed; // Seed NICHT broadcasten: Aus dem Seed laesst sich pickQs() exakt nachrechnen (Fragen + richtige Antworten im Voraus). Der Seed bleibt nur beim Host.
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
    const { s, me } = x;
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
        if (s.phase === 'reveal' && !RM) K.beep(392, 392, .16, 'sine', .03); else if (s.phase === 'reveal') { const g = (s.lastGain || {})[me]; if (g === 100) { K.beep(660, 880, .12, 'sine', .05); K.beep(880, 1320, .16, 'sine', .05, .1); } else K.beep(220, 160, .18, 'sine', .05); }
        else if (s.phase === 'ask') K.beep(520, 660, .08, 'sine', .04);
      }
      lastSig = sig;
    }
    QV.frame(x, s, remain);
  },
  sleep: () => QV.sleep(),
  key(x, e) {
    const s = x.s;
    if (!okQ(s) || s.phase !== 'ask' || x.over) return;
    const map = { a: 'A', b: 'B', c: 'C', d: 'D', 1: 'A', 2: 'B', 3: 'C', 4: 'D' };
    const ans = map[String(e.key).toLowerCase()];
    if (ans) answer(x, ans);
  }
});
})();
