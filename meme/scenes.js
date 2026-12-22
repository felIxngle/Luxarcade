/* Meme-Fabrik: eigene Bildvorlagen (keine fremden Meme-Bilder) und der Meme-Zeichner.
   Jede Vorlage ist eine kleine Szene aus Verlauf, Deko und Emojis, gezeichnet auf ein quadratisches Canvas.
   Koordinaten in Anteilen der Kantenlänge (0..1). Emojis kommen aus der Systemschrift des Geräts.
   c: Sprüche für Bots ([oben, unten]) – passend zur Szene. */
(function (root) {
'use strict';
const NODE = typeof module !== 'undefined' && module.exports;
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';
const CAPF = 'Impact,"Anton","Haettenschweiler","Arial Narrow Bold","Arial Black","Helvetica Neue",Arial,sans-serif';

/* e: [Emoji, x, y, Größe, Drehung in Grad, gespiegelt] · d: Deko-Liste */
const S = [
  { n: 'Nachtschicht', bg: ['#141a33', '#05060d'], d: [['stars'], ['glow', .5, .62, .42, 'rgba(120,180,255,.35)'], ['desk', .78, '#2a2118']], e: [['🐱', .5, .5, .3], ['💻', .5, .7, .26], ['☕', .78, .7, .1]],
    c: [['Nur noch eine Folge', 'sagte ich um 21 Uhr'], ['Ich wollte nur kurz', 'meine Mails checken'], ['Wenn der Code läuft', 'und du weißt nicht warum']] },
  { n: 'Lachs mit Krone', bg: ['#7fd3ff', '#1d6fb8'], d: [['sun', .82, .16, .09], ['waves', .74, '#145a99']], e: [['🐟', .48, .48, .3, -28], ['👑', .44, .3, .14, -14], ['💦', .3, .7, .1], ['💦', .68, .66, .08, 20]],
    c: [['Wenn du als Einziger', 'gegen den Strom schwimmst'], ['Ich nach dem', 'ersten Gehalt'], ['König', 'des Teichs']] },
  { n: 'Büro-Hund', bg: ['#f2e3c6', '#cdb48a'], d: [['window', .2, .14, .26, .3], ['desk', .74, '#6b4a2b']], e: [['🐶', .5, .5, .3], ['☕', .3, .7, .12], ['📄', .7, .69, .12, 8], ['📄', .74, .64, .12, -6]],
    c: [['Montag, 8:02 Uhr', 'alles unter Kontrolle'], ['Wenn der Chef fragt', 'ob es schon fertig ist'], ['Ich mache das', 'professionell seit 3 Minuten']] },
  { n: 'Pinguin allein', bg: ['#cfe8ff', '#6aa6d6'], d: [['waves', .7, '#2f6ea6'], ['floe', .5, .7, .26]], e: [['🐧', .5, .55, .26]],
    c: [['Wenn alle Freunde', 'ein Date haben'], ['Ich auf der Party', 'nach 22 Uhr'], ['Endlich Ruhe', 'vom Gruppenchat']] },
  { n: 'Frosch auf dem Thron', bg: ['#3a1f4f', '#140b1e'], d: [['rays', .5, .45, 'rgba(212,175,55,.18)'], ['throne', .5, .62]], e: [['🐸', .5, .5, .26], ['👑', .5, .33, .13]],
    c: [['Wenn du als Einziger', 'die Hausaufgaben hast'], ['Ich nach drei', 'gewonnenen Runden'], ['Sitze hier', 'und urteile']] },
  { n: 'Strand-Ente', bg: ['#ffd37a', '#ff8f5a'], d: [['sun', .2, .2, .12], ['sand', .72, '#f1c27d'], ['waves', .62, '#3aa6c9']], e: [['🦆', .52, .62, .26], ['😎', .56, .53, .1], ['🍹', .78, .76, .11], ['🏖️', .2, .78, .12]],
    c: [['Ich, wenn jemand', '„Montag“ sagt'], ['Urlaub Tag 1', 'Handy? Welches Handy?'], ['Mein Konto', 'nach dem Urlaub: 🦆']] },
  { n: 'Flucht vor dem Geist', bg: ['#2b2f3a', '#0c0d11'], d: [['moon', .8, .18, .08], ['speed', .5, .6]], e: [['🏃', .42, .62, .22, 0, true], ['👻', .78, .5, .2]],
    c: [['Ich, wenn die Waage', '„Hallo“ sagt'], ['Meine Motivation', 'vor dem Sport'], ['Wenn jemand fragt', '„Hast du kurz Zeit?“']] },
  { n: 'Pizza gegen Salat', bg: ['#ffeed6', '#f4b08a'], d: [['vs', .5, .52]], e: [['🍕', .25, .52, .26, -10], ['🥗', .75, .52, .24, 10]],
    c: [['Mein Plan', 'vs. Mein Abend'], ['Neujahrsvorsatz', 'hielt bis 18:30'], ['Rate mal', 'wer gewinnt']] },
  { n: 'Sofa-Rakete', bg: ['#1b1440', '#4a2a7a'], d: [['stars'], ['smoke', .5, .86]], e: [['🛋️', .5, .72, .26], ['🚀', .5, .36, .24, -45]],
    c: [['Ich, wenn der', 'Lieferdienst klingelt'], ['Wochenende', 'ich komme!'], ['Couch-Modus:', 'Turbo']] },
  { n: 'Schnecken-Rennen', bg: ['#bfe8a8', '#4f9a3c'], d: [['grass', .74, '#3f7f2f'], ['finish', .82]], e: [['🐌', .32, .72, .18], ['🏁', .85, .55, .14], ['⏱️', .2, .2, .1]],
    c: [['Mein WLAN', 'beim Update'], ['Ich auf dem Weg', 'zur ersten Stunde'], ['Gleich da', 'versprochen']] },
  { n: 'Waschbär im Müll', bg: ['#30343a', '#14161a'], d: [['glow', .5, .2, .4, 'rgba(255,220,140,.25)'], ['ground', .82, '#22252a']], e: [['🗑️', .5, .68, .3], ['🦝', .5, .46, .2], ['🍌', .72, .82, .08, 30]],
    c: [['Ich um 2 Uhr', 'am Kühlschrank'], ['Mitternachts-Snack', 'Gourmet-Edition'], ['Was weg ist', 'ist mein']] },
  { n: 'Panischer Toast', bg: ['#ffe9b0', '#f2b663'], d: [['speedr', .5, .44]], e: [['🍞', .5, .38, .22], ['😱', .5, .4, .1], ['🔥', .3, .7, .1], ['🔥', .7, .7, .1]],
    c: [['Ich, wenn die Lehrerin', 'sagt: Test morgen'], ['Wenn du merkst', 'heute ist Abgabe'], ['Noch 5 % Akku', 'und kein Kabel']] },
  { n: 'Hamster mit Papierkram', bg: ['#e8e0d0', '#b8aa90'], d: [['desk', .74, '#5a4430']], e: [['🐹', .5, .55, .22], ['📚', .22, .66, .16], ['📄', .78, .63, .12, -8], ['📄', .72, .58, .12, 12], ['🖊️', .62, .74, .08, 40]],
    c: [['Ich beim', 'Berichtsheft schreiben'], ['Deadline morgen', 'Motivation heute: 3 %'], ['Bin gleich fertig', '(Lüge)']] },
  { n: 'Kuh im All', bg: ['#0a0b1e', '#26145a'], d: [['stars'], ['planet', .82, .2, .1, '#d4af37']], e: [['🐄', .48, .52, .28, 18], ['🌍', .18, .82, .16]],
    c: [['Ich nach dem', 'dritten Espresso'], ['Muuuh-ndlandung', 'gelungen'], ['Wenn die Milch', 'wieder teurer wird']] },
  { n: 'Gelehrte Eule', bg: ['#2a1d12', '#0f0a06'], d: [['glow', .7, .3, .3, 'rgba(255,200,120,.3)'], ['shelf']], e: [['🦉', .5, .5, .26], ['📖', .5, .72, .18], ['🕯️', .78, .58, .1]],
    c: [['Ich zwei Minuten', 'vor der Prüfung'], ['Hab ein Video gesehen', 'bin jetzt Experte'], ['Laut Wikipedia', 'habe ich recht']] },
  { n: 'Bär im Kanu', bg: ['#b9e2f5', '#4b8db5'], d: [['mountains', .58], ['waves', .74, '#2f6f96']], e: [['🛶', .5, .72, .3], ['🐻', .5, .6, .18]],
    c: [['Wenn der Plan', 'wackelt, aber hält'], ['Teamarbeit', 'aber allein'], ['Ich paddle mich', 'durch die Woche']] },
  { n: 'Groß und klein', bg: ['#fde1e8', '#e7a9c0'], d: [['ground', .82, '#c98aa6']], e: [['🐕', .34, .62, .34, 0, true], ['🐩', .74, .7, .16]],
    c: [['Erwartung', 'Realität'], ['Mein Ego', 'meine Leistung'], ['Großer Bruder', 'kleiner Bruder']] },
  { n: 'Dino und Kuchen', bg: ['#d7f4d2', '#86c47a'], d: [['confetti']], e: [['🦖', .32, .55, .3, 0, true], ['🎂', .72, .7, .18], ['🎈', .82, .3, .12]],
    c: [['Ich, wenn jemand', 'Kuchen mitbringt'], ['Diät?', 'Nie gehört'], ['Das ist alles', 'meins']] },
  { n: 'Obst-Boxkampf', bg: ['#2a2a2a', '#111'], d: [['ring'], ['rays', .5, .2, 'rgba(255,255,255,.07)']], e: [['🍌', .28, .55, .24, -15], ['🥒', .72, .55, .24, 15], ['🥊', .42, .45, .1], ['🥊', .58, .45, .1, 0, true]],
    c: [['Ich und mein', 'innerer Schweinehund'], ['Team Banane', 'vs. Team Gurke'], ['Wenn zwei Kollegen', 'denselben Parkplatz wollen']] },
  { n: 'Persönliche Regenwolke', bg: ['#e7ecf1', '#b3c1cd'], d: [['rainc', .5, .22]], e: [['🌧️', .5, .2, .2], ['🧍', .5, .66, .26], ['☀️', .86, .12, .1]],
    c: [['Alle anderen:', 'Sommer. Ich:'], ['Wenn du den Schirm', 'zu Hause gelassen hast'], ['Mein Glück', 'heute so']] },
  { n: 'Brokkoli-Bodybuilder', bg: ['#e6f7d6', '#8fcf6a'], d: [['rays', .5, .5, 'rgba(255,255,255,.35)']], e: [['🥦', .5, .5, .3], ['💪', .24, .5, .14, 0, true], ['💪', .76, .5, .14]],
    c: [['Ich nach einem', 'Salat'], ['Gesund essen', 'Level: Profi'], ['Keine Ausreden', 'nur Gemüse']] },
  { n: 'Faultier und Wecker', bg: ['#cfe0c3', '#7ea56a'], d: [['branch', .32]], e: [['🦥', .45, .48, .26], ['⏰', .78, .7, .14, 12], ['💤', .62, .3, .1]],
    c: [['Wecker: 6 Uhr', 'Ich: verhandle'], ['Noch fünf Minuten', 'sagte ich vor zwei Stunden'], ['Morgenmensch?', 'Nein danke']] },
  { n: 'Geist im Supermarkt', bg: ['#f6f3ea', '#d6ccb4'], d: [['shelfs']], e: [['👻', .44, .46, .22], ['🛒', .62, .7, .22], ['🧀', .2, .3, .08], ['🥫', .82, .3, .08]],
    c: [['Ich an der Kasse', 'als die Karte nicht geht'], ['Wenn du nur Milch wolltest', 'und mit 47 € rausgehst'], ['Selbstbedienungskasse', 'mein Endgegner']] },
  { n: 'Einhorn im Stau', bg: ['#ffd7f0', '#a98bd9'], d: [['road', .72]], e: [['🚗', .2, .74, .14], ['🦄', .52, .66, .22, 0, true], ['🚙', .84, .74, .14, 0, true], ['🌈', .5, .22, .2]],
    c: [['Ich auf dem Weg', 'zur Arbeit: magisch'], ['Montagmorgen', 'auf der A9'], ['Besonders sein', 'hilft im Stau nicht']] },
  { n: 'Roboter am Automaten', bg: ['#d8e4ec', '#8aa3b5'], d: [['machine', .74, .54]], e: [['🤖', .36, .55, .26], ['☕', .74, .62, .1], ['⚡', .58, .3, .1]],
    c: [['Ich vor dem', 'ersten Kaffee'], ['Systemstart', 'fehlgeschlagen'], ['Bitte Münze einwerfen', 'für Motivation']] },
  { n: 'Schwan auf Verfolgungsjagd', bg: ['#cdebd1', '#77b27f'], d: [['ground', .8, '#5d9466'], ['speed', .5, .62]], e: [['🦢', .72, .62, .22, 0, true], ['🏃', .3, .62, .2, 0, true]],
    c: [['Wenn du am See', 'nur Brot dabeihattest'], ['Mein Chef und ich', 'Freitag 16:59'], ['Lauf!', 'Einfach lauf!']] },
  { n: 'Huhn mit Zeitung', bg: ['#fff6dc', '#e8cf8f'], d: [['chair', .7]], e: [['🐔', .5, .48, .24], ['📰', .52, .66, .2, -6], ['☕', .82, .8, .1]],
    c: [['Ich lese die', 'AGB komplett'], ['Gute Nachrichten:', 'keine'], ['Wenn du die Nachrichten', 'lieber nicht gelesen hättest']] },
  { n: 'Krake im Multitasking', bg: ['#0f3d52', '#071a24'], d: [['bubbles']], e: [['🐙', .5, .52, .28], ['📱', .2, .38, .1, -20], ['💻', .82, .4, .12, 15], ['☕', .2, .76, .1], ['📚', .82, .78, .1]],
    c: [['Ich in der Ausbildung', 'Woche 1'], ['Multitasking', 'Level: Krake'], ['Klar mache ich das', 'auch noch']] },
  { n: 'Couch-Kartoffel', bg: ['#1a1226', '#3b1f4b'], d: [['fireworks'], ['sofa', .74]], e: [['🥔', .5, .64, .18], ['📺', .18, .66, .14], ['🍿', .78, .72, .1]],
    c: [['Silvester', 'meine Pläne'], ['Ich nach', 'einem langen Tag'], ['Großes Wochenende', 'großes Sofa']] },
  { n: 'Schaf zählt Menschen', bg: ['#1c2140', '#0b0d1c'], d: [['stars'], ['moon', .82, .18, .08]], e: [['🐑', .5, .56, .24], ['💤', .7, .36, .1], ['🧍', .2, .78, .08], ['🧍', .3, .8, .08]],
    c: [['Wenn du nicht schlafen', 'kannst und an 2014 denkst'], ['3 Uhr nachts', 'Gehirn: Party'], ['Eins, zwei …', 'immer noch wach']] },
  { n: 'Giraffe im Mini', bg: ['#ffefc2', '#f3c76c'], d: [['road', .8]], e: [['🚗', .5, .76, .22], ['🦒', .5, .44, .26]],
    c: [['Ich in der', 'Umkleidekabine'], ['Wenn das Budget', 'kleiner ist als der Plan'], ['Passt', 'irgendwie']] },
  { n: 'Gedankenvoll', bg: ['#2b2620', '#0f0d0a'], d: [['spot', .5, .5]], e: [['🤔', .5, .5, .4]],
    c: [['Wenn das Gratis-Probeabo', 'endet, aber wo?'], ['Hmm …', 'Kann man das essen?'], ['Wer hat eigentlich', 'den Montag erfunden?']] },
  { n: 'Selbstzufrieden', bg: ['#2e2440', '#120e1a'], d: [['spot', .5, .5]], e: [['😏', .5, .5, .4]],
    c: [['Wenn du die Antwort', 'schon vorher wusstest'], ['Ich habe es', 'euch ja gesagt'], ['Ein Punkt', 'für mich']] },
  { n: 'Schockstarre', bg: ['#3a2020', '#140909'], d: [['speedr', .5, .5]], e: [['😳', .5, .5, .4]],
    c: [['Wenn die Mutter', 'deinen Suchverlauf sieht'], ['Ich, wenn jemand', '„Wir müssen reden“ schreibt'], ['Moment mal', 'das war ich?']] },
  { n: 'Eiskalt', bg: ['#a9d8ff', '#3a6ea8'], d: [['snow']], e: [['🥶', .5, .5, .38]],
    c: [['Wenn die Heizung', 'aus ist, weil Spartipp'], ['Ich im Büro', 'Klimaanlage auf 16 °C'], ['Kalt', 'aber gelassen']] },
  { n: 'Partystimmung', bg: ['#2a0f3a', '#0f051a'], d: [['confetti'], ['rays', .5, .5, 'rgba(255,120,220,.15)']], e: [['🥳', .5, .5, .38]],
    c: [['Wenn das Wochenende', 'endlich da ist'], ['Ich nach dem', 'letzten Prüfungstag'], ['Freitag', '17:00 Uhr']] },
  /* ---- Klassische Meme-Formate (eigene Grafik, mehrere Textfelder). L: Layout, lab/ph: Feldnamen und Beispiele, slots: Anzahl Felder, c: Bot-Sprüche (ein Eintrag je Feld) ---- */
  { n: 'Das will ich / das nicht', L: 'drake', lab: ['Nein, danke', 'Ja, bitte'], ph: ['z. B. Früh aufstehen', 'z. B. Wecker auf später stellen'], bg: ['#f4efe3', '#f4efe3'], e: [],
    c: [['Hausaufgaben machen', 'Abschreiben im Bus'], ['Sparplan anlegen', 'Neues Handy kaufen'], ['Sport um 7 Uhr', 'Sport morgen'], ['Eine Mail schreiben', 'Eine Sprachnachricht von 4 Minuten']] },
  { n: 'Gehirn in vier Stufen', L: 'brain', slots: 4, lab: ['Stufe 1', 'Stufe 2', 'Stufe 3', 'Stufe 4'], ph: ['z. B. Wecker stellen', 'z. B. Zwei Wecker stellen', 'z. B. Fünf Wecker stellen', 'z. B. Gar nicht schlafen'], bg: ['#222', '#222'], e: [],
    c: [['Aufgaben aufschreiben', 'Aufgaben sortieren', 'Aufgaben delegieren', 'Aufgaben vergessen'], ['Früh ins Bett', 'Handy weglegen', 'Noch eine Folge', 'Sonnenaufgang gesehen'], ['Kaffee trinken', 'Zwei Kaffee', 'Kaffee-Abo', 'Kaffee im Blut']] },
  { n: 'Zwei Knöpfe', L: 'buttons', slots: 3, lab: ['Linker Knopf', 'Rechter Knopf', 'Unten (optional)'], ph: ['z. B. Ausschlafen', 'z. B. Pünktlich sein', 'z. B. Ich, jeden Morgen'], bg: ['#cfd8dc', '#90a4ae'], e: [],
    c: [['Pizza heute', 'Diät morgen', 'Ich um 20 Uhr'], ['Lernen', 'Serie schauen', 'Prüfungszeit'], ['Antworten', 'Auf gelesen lassen', 'Ich mit Nachrichten']] },
  { n: 'Abgelenkt am Straßenrand', L: 'distract', slots: 3, lab: ['Das Neue (rechts)', 'Du (Mitte)', 'Das Alte (links)'], ph: ['z. B. Neues Projekt', 'z. B. Ich', 'z. B. Das alte Projekt'], bg: ['#bfe3f5', '#6aa7c9'], e: [],
    c: [['Neue Serie', 'Ich', 'Mein Schlaf'], ['Last-Minute Urlaub', 'Mein Konto', 'Sparplan'], ['Neuer Kollege', 'Der Chef', 'Alter Kollege']] },
  { n: 'Schild-Debatte', L: 'sign', lab: ['Text auf dem Schild', 'Unten (optional)'], ph: ['z. B. Montag ist okay', 'z. B. Beweise mir das Gegenteil'], bg: ['#d9ead3', '#8dbb82'], e: [],
    c: [['Ananas gehört auf Pizza', 'Diskutiert mit mir'], ['Pause machen ist Arbeit', 'Überzeugt mich vom Gegenteil'], ['Kaffee ist ein Grundnahrungsmittel', 'Widerlegt mich']] },
  { n: 'Alles ist gut', bg: ['#ffcf8a', '#c4431d'], d: [['rays', .5, .6, 'rgba(255,230,120,.25)']], e: [['🔥', .18, .62, .22], ['🔥', .8, .58, .26], ['🔥', .5, .8, .2], ['🐶', .5, .52, .26], ['☕', .66, .64, .1]],
    c: [['Mein Plan für das Quartal', 'Alles in Ordnung'], ['Die Deadline brennt', 'Ich: Das passt schon'], ['Server down', 'Es ist alles gut']] }
];

/* Allgemeine Bot-Sprüche, falls die Szene keine eigenen (mehr) hat */
const GENERIC = [['Wenn der Akku', 'bei 1 % ist'], ['Ich', 'jeden Montag'], ['Niemand:', 'Absolut niemand:'], ['Mein Gesicht', 'wenn es Pizza gibt'], ['Wenn das WLAN', 'kurz weg ist'], ['Ich so:', 'na toll'],
  ['Das war', 'ein Plan'], ['Wenn du denkst', 'es ist Freitag'], ['Erwartung', 'Realität'], ['Alles im Griff', 'mehr oder weniger']];

/* Bot-Spruch: bei Klassikern immer passend zum Format, sonst meist szenenpassend, manchmal allgemein. Rückgabe { a, b[, c, d] } */
function botCaption(tpl, rnd) {
  const sc = S[tpl]; const pool = sc && sc.c && (sc.L || rnd() < .8) ? sc.c : GENERIC;
  const p = pool[Math.floor(rnd() * pool.length)] || GENERIC[0], o = { a: p[0], b: p[1] };
  if (p[2]) o.c = p[2]; if (p[3]) o.d = p[3]; return o;
}
/* Felder je Vorlage: Anzahl, Beschriftung, Beispieltext */
const sceneOf = t => S[((t % S.length) + S.length) % S.length];
const slots = t => sceneOf(t).slots || 2;
const labels = t => sceneOf(t).lab || ['Oben', 'Unten'];
const holders = t => sceneOf(t).ph || ['z. B. Wenn der Wecker klingelt', 'z. B. und du hast Urlaub'];

/* ---------- Zeichnen ---------- */
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
/* deterministischer Zufall je Vorlage (Sterne, Konfetti …), damit das Bild überall gleich aussieht */
const prng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
function deco(ctx, d, W, r) {
  const k = d[0];
  if (k === 'stars') { ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * W * .7, s = r() * 2.2 + .5; ctx.globalAlpha = .4 + r() * .6; ctx.beginPath(); ctx.arc(x, y, s * W / 600, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  else if (k === 'glow') { const g = ctx.createRadialGradient(d[1] * W, d[2] * W, 0, d[1] * W, d[2] * W, d[3] * W); g.addColorStop(0, d[4]); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W); }
  else if (k === 'spot') { const g = ctx.createRadialGradient(d[1] * W, d[2] * W, 0, d[1] * W, d[2] * W, W * .6); g.addColorStop(0, 'rgba(246,227,161,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W); }
  else if (k === 'sun') { ctx.fillStyle = '#ffe680'; ctx.shadowColor = 'rgba(255,220,90,.8)'; ctx.shadowBlur = W * .06; ctx.beginPath(); ctx.arc(d[1] * W, d[2] * W, d[3] * W, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
  else if (k === 'moon') { ctx.fillStyle = '#f4ecd8'; ctx.beginPath(); ctx.arc(d[1] * W, d[2] * W, d[3] * W, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc((d[1] + d[3] * .45) * W, (d[2] - d[3] * .2) * W, d[3] * W * .85, 0, 7); ctx.fill(); }
  else if (k === 'planet') { ctx.fillStyle = d[4]; ctx.beginPath(); ctx.arc(d[1] * W, d[2] * W, d[3] * W, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(246,227,161,.7)'; ctx.lineWidth = W * .008; ctx.beginPath(); ctx.ellipse(d[1] * W, d[2] * W, d[3] * W * 1.7, d[3] * W * .45, -.4, 0, 7); ctx.stroke(); }
  else if (k === 'waves') { ctx.fillStyle = d[2]; ctx.beginPath(); ctx.moveTo(0, W); const y0 = d[1] * W; ctx.lineTo(0, y0); for (let x = 0; x <= W; x += W / 24) ctx.lineTo(x, y0 + Math.sin(x / W * 18) * W * .012); ctx.lineTo(W, W); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 9; i++) ctx.fillRect(r() * W, y0 + W * .04 + r() * W * .2, W * .07, W * .006); }
  else if (k === 'sand' || k === 'ground' || k === 'grass') { ctx.fillStyle = d[2]; ctx.fillRect(0, d[1] * W, W, W); if (k === 'grass') { ctx.strokeStyle = 'rgba(30,70,20,.5)'; ctx.lineWidth = W * .004; for (let i = 0; i < 60; i++) { const x = r() * W, y = d[1] * W + r() * W * .25; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + W * .006, y - W * .02); ctx.stroke(); } } }
  else if (k === 'desk') { ctx.fillStyle = d[2]; ctx.fillRect(0, d[1] * W, W, W); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, d[1] * W, W, W * .012); }
  else if (k === 'window') { const x = d[1] * W, y = d[2] * W, w = d[3] * W, h = d[4] * W; ctx.fillStyle = '#9fd3f5'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#fff'; ctx.lineWidth = W * .012; ctx.strokeRect(x, y, w, h); ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke(); }
  else if (k === 'floe') { ctx.fillStyle = '#f4fbff'; ctx.beginPath(); ctx.ellipse(d[1] * W, d[2] * W, d[3] * W, d[3] * W * .22, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(80,140,190,.35)'; ctx.beginPath(); ctx.ellipse(d[1] * W, d[2] * W + W * .03, d[3] * W, d[3] * W * .12, 0, 0, Math.PI); ctx.fill(); }
  else if (k === 'rays') { ctx.save(); ctx.translate(d[1] * W, d[2] * W); ctx.fillStyle = d[3]; for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI / 7); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, -W * .09); ctx.lineTo(W, W * .09); ctx.fill(); } ctx.restore(); }
  else if (k === 'throne') { const x = d[1] * W, y = d[2] * W; ctx.fillStyle = '#9c7a24'; rr(ctx, x - W * .2, y - W * .28, W * .4, W * .42, W * .03); ctx.fill(); ctx.fillStyle = '#b8283f'; rr(ctx, x - W * .15, y - W * .22, W * .3, W * .3, W * .02); ctx.fill(); ctx.fillStyle = '#d4af37'; ctx.fillRect(x - W * .26, y + W * .1, W * .52, W * .06); }
  else if (k === 'speed' || k === 'speedr') { ctx.strokeStyle = k === 'speed' ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.28)'; ctx.lineWidth = W * .006;
    for (let i = 0; i < 26; i++) { if (k === 'speed') { const y = d[2] * W + (r() - .5) * W * .5, x = r() * W * .6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + W * (.08 + r() * .18), y); ctx.stroke(); } else { const a = r() * 7, r0 = W * (.28 + r() * .08); ctx.beginPath(); ctx.moveTo(d[1] * W + Math.cos(a) * r0, d[2] * W + Math.sin(a) * r0); ctx.lineTo(d[1] * W + Math.cos(a) * W, d[2] * W + Math.sin(a) * W); ctx.stroke(); } } }
  else if (k === 'vs') { ctx.font = '900 ' + Math.round(W * .13) + 'px ' + CAPF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = W * .012; ctx.strokeStyle = '#1a1408'; ctx.strokeText('VS', d[1] * W, d[2] * W); ctx.fillStyle = '#d4af37'; ctx.fillText('VS', d[1] * W, d[2] * W); }
  else if (k === 'smoke') { ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.arc((d[1] + (r() - .5) * .6) * W, d[2] * W + r() * W * .1, W * (.05 + r() * .06), 0, 7); ctx.fill(); } }
  else if (k === 'finish') { const x = d[1] * W, sq = W * .03; for (let j = 0; j < 12; j++) for (let i = 0; i < 2; i++) { ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff'; ctx.fillRect(x + i * sq, W * .62 + j * sq, sq, sq); } }
  else if (k === 'shelf' || k === 'shelfs') { ctx.fillStyle = k === 'shelf' ? '#3d2a18' : '#c9bea5'; for (let i = 0; i < 3; i++) ctx.fillRect(0, W * (.22 + i * .22), W, W * .02);
    const cols = k === 'shelf' ? ['#7a1526', '#163a75', '#0f5a39', '#9a6a14', '#4f2c7d'] : ['#e0566a', '#5b8ee0', '#3cc489', '#f5c45a'];
    for (let i = 0; i < 3; i++) for (let x = W * .02; x < W; x += W * .05 + r() * W * .03) { if (r() < .25) continue; ctx.fillStyle = cols[Math.floor(r() * cols.length)]; const h = W * (.08 + r() * .08); ctx.fillRect(x, W * (.22 + i * .22) - h, W * .035, h); } }
  else if (k === 'mountains') { ctx.fillStyle = '#7aa0b8'; ctx.beginPath(); ctx.moveTo(0, d[1] * W + W * .2); ctx.lineTo(W * .25, d[1] * W - W * .2); ctx.lineTo(W * .45, d[1] * W + W * .05); ctx.lineTo(W * .7, d[1] * W - W * .25); ctx.lineTo(W, d[1] * W + W * .1); ctx.lineTo(W, W); ctx.lineTo(0, W); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(W * .7, d[1] * W - W * .25); ctx.lineTo(W * .64, d[1] * W - W * .17); ctx.lineTo(W * .76, d[1] * W - W * .17); ctx.fill(); }
  else if (k === 'confetti') { const cs = ['#d4af37', '#e0566a', '#3cc489', '#5b8ee0', '#a982e0', '#f5c45a']; for (let i = 0; i < 60; i++) { ctx.save(); ctx.translate(r() * W, r() * W); ctx.rotate(r() * 7); ctx.fillStyle = cs[i % cs.length]; ctx.fillRect(-W * .008, -W * .003, W * .016, W * .006); ctx.restore(); } }
  else if (k === 'ring') { ctx.fillStyle = '#3a2a1a'; ctx.fillRect(0, W * .74, W, W); ctx.strokeStyle = '#b8283f'; ctx.lineWidth = W * .01; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(0, W * (.6 + i * .05)); ctx.lineTo(W, W * (.6 + i * .05)); ctx.stroke(); } }
  else if (k === 'rainc') { ctx.strokeStyle = 'rgba(70,110,160,.7)'; ctx.lineWidth = W * .005; for (let i = 0; i < 30; i++) { const x = (d[1] - .1 + r() * .2) * W, y = (d[2] + .06 + r() * .5) * W; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - W * .008, y + W * .03); ctx.stroke(); } }
  else if (k === 'branch') { ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = W * .04; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-W * .05, d[1] * W); ctx.quadraticCurveTo(W * .5, d[1] * W - W * .06, W * 1.05, d[1] * W + W * .02); ctx.stroke(); ctx.fillStyle = '#4f8a3a'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(r() * W, d[1] * W - W * .03 + (r() - .5) * W * .06, W * .03, W * .014, r() * 3, 0, 7); ctx.fill(); } }
  else if (k === 'road') { ctx.fillStyle = '#3b3b42'; ctx.fillRect(0, d[1] * W, W, W); ctx.fillStyle = '#f4ecd8'; for (let x = 0; x < W; x += W * .14) ctx.fillRect(x, d[1] * W + W * .1, W * .07, W * .012); }
  else if (k === 'machine') { const x = d[1] * W, y = d[2] * W; ctx.fillStyle = '#5a6670'; rr(ctx, x - W * .14, y - W * .3, W * .28, W * .6, W * .02); ctx.fill(); ctx.fillStyle = '#1e252b'; ctx.fillRect(x - W * .1, y - W * .24, W * .2, W * .12); ctx.fillStyle = '#3cc489'; ctx.fillRect(x - W * .08, y - W * .22, W * .1, W * .02); }
  else if (k === 'chair' || k === 'sofa') { ctx.fillStyle = k === 'sofa' ? '#7d4fb8' : '#9c7a24'; rr(ctx, W * .2, d[1] * W, W * .6, W * .2, W * .04); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(W * .2, d[1] * W + W * .14, W * .6, W * .06); }
  else if (k === 'bubbles') { ctx.strokeStyle = 'rgba(180,230,255,.45)'; ctx.lineWidth = W * .004; for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.arc(r() * W, r() * W, W * (.006 + r() * .02), 0, 7); ctx.stroke(); } }
  else if (k === 'fireworks') { const cs = ['#d4af37', '#e0566a', '#52c9d6', '#a982e0']; for (let f = 0; f < 4; f++) { const cx = (.15 + r() * .7) * W, cy = (.1 + r() * .3) * W; ctx.strokeStyle = cs[f]; ctx.lineWidth = W * .004; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * W * .02, cy + Math.sin(a) * W * .02); ctx.lineTo(cx + Math.cos(a) * W * .07, cy + Math.sin(a) * W * .07); ctx.stroke(); } } }
  else if (k === 'snow') { ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 70; i++) { ctx.beginPath(); ctx.arc(r() * W, r() * W, W * (.003 + r() * .006), 0, 7); ctx.fill(); } }
}
function emoji(ctx, ch, x, y, size, rot, flip) {
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot * Math.PI / 180); if (flip) ctx.scale(-1, 1);
  ctx.font = Math.round(size) + 'px ' + EMOJI; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = size * .08; ctx.shadowOffsetY = size * .04;
  ctx.fillText(ch, 0, 0); ctx.restore();
}
function scene(ctx, tpl, W, m) {
  const sc = sceneOf(tpl), r = prng(tpl * 7919 + 17);
  if (sc.L) { LAYOUT[sc.L](ctx, sc, W, m || {}); return true; }
  const g = ctx.createLinearGradient(0, 0, 0, W); g.addColorStop(0, sc.bg[0]); g.addColorStop(1, sc.bg[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
  (sc.d || []).forEach(d => { ctx.save(); try { deco(ctx, d, W, r); } catch (e) {} ctx.restore(); });
  sc.e.forEach(e => emoji(ctx, e[0], e[1] * W, e[2] * W, e[3] * W, e[4] || 0, !!e[5]));
  const v = ctx.createRadialGradient(W / 2, W / 2, W * .45, W / 2, W / 2, W * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.32)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, W);
  return false;
}


/* ---------- Layouts der klassischen Formate ---------- */
const SANS = 'Bricolage Grotesque,Helvetica Neue,Arial,sans-serif';
/* Text in ein Feld einpassen (mittig, größtmögliche Schrift, die ohne Silbentrennung hineinpasst) */
function fitText(ctx, text, x, y, w, h, color, font) {
  text = String(text || ''); if (!text) return;
  let size = Math.min(h * .5, w * .22), lines = [text];
  for (; size >= 9; size -= 1) { ctx.font = '800 ' + Math.round(size) + 'px ' + (font || SANS); lines = wrap(ctx, text, w); const wide = Math.max(...text.split(' ').map(t => ctx.measureText(t).width)); if (wide <= w && lines.length * size * 1.15 <= h) break; }
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lh = size * 1.15, y0 = y + h / 2 - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y0 + i * lh));
}
const LAYOUT = {
  /* zwei Felder: oben ablehnen, unten gutheißen */
  drake(ctx, sc, W, m) {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, W);
    [['#f2d6d1', '😖', '✋', m.a], ['#d5ead0', '😎', '👉', m.b]].forEach((p, r) => {
      const y = r * W / 2; ctx.fillStyle = p[0]; ctx.fillRect(0, y, W * .38, W / 2);
      emoji(ctx, p[1], W * .17, y + W * .25, W * .26, r ? 0 : -6); emoji(ctx, p[2], W * .3, y + W * (r ? .3 : .17), W * .12, r ? -20 : 10);
      fitText(ctx, p[3], W * .41, y + W * .03, W * .56, W * .44, '#111');
    });
    ctx.fillStyle = '#111'; ctx.fillRect(W * .38 - 2, 0, 4, W); ctx.fillRect(0, W / 2 - 2, W, 4);
  },
  /* vier Felder: Gehirn wird heller und größer */
  brain(ctx, sc, W, m) {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, W);
    const cols = ['#4a4a55', '#6b7fa8', '#c8a2f0', '#fff1a8'], tx = [m.a, m.b, m.c, m.d];
    for (let r = 0; r < 4; r++) {
      const y = r * W / 4; ctx.fillStyle = cols[r]; ctx.fillRect(0, y, W * .34, W / 4);
      const g = ctx.createRadialGradient(W * .17, y + W / 8, 0, W * .17, y + W / 8, W * (.07 + r * .035)); g.addColorStop(0, ['rgba(255,255,255,0)', 'rgba(150,200,255,.5)', 'rgba(210,150,255,.7)', 'rgba(255,255,200,1)'][r]); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, y, W * .34, W / 4);
      emoji(ctx, '🧠', W * .17, y + W / 8, W * (.14 + r * .03));
      fitText(ctx, tx[r], W * .37, y + W * .02, W * .59, W * .21, '#111');
    }
    ctx.fillStyle = '#111'; ctx.fillRect(W * .34 - 2, 0, 4, W); for (let r = 1; r < 4; r++) ctx.fillRect(0, r * W / 4 - 2, W, 4);
  },
  /* zwei rote Knöpfe, schwitzende Person, optionaler Spruch unten */
  buttons(ctx, sc, W, m) {
    const g = ctx.createLinearGradient(0, 0, 0, W); g.addColorStop(0, '#d7dee2'); g.addColorStop(1, '#8aa0ab'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = '#6d7f89'; rr(ctx, W * .06, W * .08, W * .88, W * .36, W * .04); ctx.fill();
    [[.1, m.a], [.54, m.b]].forEach(b => { const x = b[0] * W, y = W * .13, w = W * .36, h = W * .26;
      ctx.fillStyle = '#7d1218'; rr(ctx, x, y + W * .02, w, h, W * .05); ctx.fill(); ctx.fillStyle = '#e0343f'; rr(ctx, x, y, w, h, W * .05); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, x + w * .06, y + h * .08, w * .88, h * .22, W * .02); ctx.fill();
      fitText(ctx, b[1], x + w * .08, y + h * .08, w * .84, h * .84, '#fff'); });
    emoji(ctx, '😰', W * .5, W * .66, W * .3); emoji(ctx, '💦', W * .66, W * .54, W * .1, 15); emoji(ctx, '💦', W * .34, W * .56, W * .08, -15, true);
    caption(ctx, m.c, W, false);
  },
  /* drei Felder: Das Neue (rechts), Du (Mitte), Das Alte (links) */
  distract(ctx, sc, W, m) {
    const g = ctx.createLinearGradient(0, 0, 0, W); g.addColorStop(0, '#bfe3f5'); g.addColorStop(.6, '#e8f4fb'); g.addColorStop(1, '#bcd0c0'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = '#9fb4a4'; ctx.fillRect(0, W * .82, W, W); ctx.fillStyle = '#8aa090'; ctx.fillRect(0, W * .82, W, W * .015);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 5; i++) { ctx.fillRect(W * (.08 + i * .2), W * .92, W * .1, W * .012); }
    [['👩', .17, .7, .3, m.c, true], ['🧑', .5, .7, .3, m.b, false], ['💃', .83, .66, .3, m.a, false]].forEach(f => {
      emoji(ctx, f[0], f[1] * W, f[2] * W, f[3] * W, 0, f[5]);
      const bx = Math.max(.01, Math.min(.99 - .32, f[1] - .16)) * W; ctx.fillStyle = 'rgba(255,255,255,.95)'; rr(ctx, bx, W * .05, W * .32, W * .26, W * .02); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = W * .004; ctx.stroke();
      fitText(ctx, f[4], bx + W * .01, W * .06, W * .3, W * .24, '#111');
    });
    emoji(ctx, '👀', W * .5, W * .46, W * .1);
  },
  /* Schild in der Hand-Pose: oben Text auf dem Schild, optional Spruch unten */
  sign(ctx, sc, W, m) {
    const g = ctx.createLinearGradient(0, 0, 0, W); g.addColorStop(0, '#d9ead3'); g.addColorStop(1, '#8dbb82'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = '#a3865a'; ctx.fillRect(0, W * .74, W, W); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(0, W * .74, W, W * .012);
    ctx.fillStyle = '#f6e7c8'; ctx.beginPath(); ctx.arc(W * .27, W * .56, W * .19, 0, 7); ctx.fill(); emoji(ctx, '🧔', W * .27, W * .56, W * .3); emoji(ctx, '☕', W * .5, W * .76, W * .1);
    ctx.save(); ctx.translate(W * .68, W * .38); ctx.rotate(-.05);
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(-W * .02, W * .1, W * .04, W * .3);
    ctx.fillStyle = '#fff'; rr(ctx, -W * .27, -W * .2, W * .54, W * .36, W * .015); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = W * .006; ctx.stroke();
    fitText(ctx, m.a, -W * .24, -W * .18, W * .48, W * .32, '#111', SANS); ctx.restore();
    caption(ctx, m.b, W, false);
  }
};

/* Umbruch in Zeilen, die in die Breite passen (lange Wörter werden notfalls hart geteilt) */
function wrap(ctx, text, max) {
  const out = []; let line = '';
  for (let w of text.split(' ')) {
    while (ctx.measureText(w).width > max && w.length > 1) { let i = w.length - 1; while (i > 1 && ctx.measureText(w.slice(0, i)).width > max) i--; if (line) { out.push(line); line = ''; } out.push(w.slice(0, i)); w = w.slice(i); }
    const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width <= max) line = t; else { if (line) out.push(line); line = w; }
  }
  if (line) out.push(line); return out;
}
/* Spruch einpassen: größtmögliche Schrift, die in das obere bzw. untere Feld (je 30 % Höhe) passt */
function caption(ctx, text, W, top) {
  text = String(text || '').toUpperCase(); if (!text) return;
  const maxW = W * .92, maxH = W * .3; let size = W * .13, lines = [];
  /* erst verkleinern, bis auch das längste Wort ganz in die Zeile passt; hart getrennt wird nur im Notfall (ganz kleine Schrift) */
  for (; size >= W * .03; size -= W * .004) { ctx.font = '900 ' + Math.round(size) + 'px ' + CAPF; const wide = Math.max(...text.split(' ').map(w => ctx.measureText(w).width)); lines = wrap(ctx, text, maxW); if (wide <= maxW && lines.length * size * 1.05 <= maxH) break; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.lineWidth = Math.max(2, size * .16); ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
  const lh = size * 1.05, y0 = top ? W * .03 : W * .97 - lines.length * lh;
  lines.forEach((l, i) => { ctx.strokeText(l, W / 2, y0 + i * lh); ctx.fillText(l, W / 2, y0 + i * lh); });
}
/* Ganzes Meme auf ein Canvas zeichnen (Canvas wird auf size×size gesetzt). mark: kleines Wasserzeichen unten rechts */
function render(cv, tpl, m, size, mark) {
  m = m || {};
  const W = Math.round(size || 600); if (cv.width !== W) cv.width = W; if (cv.height !== W) cv.height = W;
  const ctx = cv.getContext('2d'); ctx.save(); ctx.clearRect(0, 0, W, W);
  const own = scene(ctx, tpl, W, m); if (!own) { caption(ctx, m.a, W, true); caption(ctx, m.b, W, false); }
  if (mark) { ctx.font = 'italic 600 ' + Math.round(W * .026) + 'px Bricolage Grotesque,system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillStyle = 'rgba(246,227,161,.75)'; ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 3; ctx.fillText('lux.arcade', W * .985, W * .995); }
  ctx.restore();
}

const api = { count: S.length, names: S.map(s => s.n), scenes: S, GENERIC, botCaption, render, slots, labels, holders };
if (NODE) module.exports = api; else root.MemeArt = api;
})(this);
