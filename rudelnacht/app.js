/* Rudelnacht – Oberfläche. Kennt nur das Modell aus raum.js (eigene Ansicht), nie den ganzen Spielstand.
   Fremder Text (Namen, Meldungen) kommt ausschließlich über textContent auf die Seite. */
import * as R from './regeln.js';
import * as Raum from './raum.js';
import { rollenbild, haus, ZEICHEN } from './bilder.js';
import { szene } from './szene.js';

const $ = s => document.querySelector(s), app = $('#app'), himmel = szene($('#himmel'));
function h(sel, o, ...kinder) {
  const [tag, ...kl] = sel.split('.'), e = document.createElement(tag || 'div'); if (kl.length) e.className = kl.join(' ');
  if (o && (typeof o !== 'object' || o.nodeType || Array.isArray(o))) { kinder.unshift(o); o = null; }
  for (const k in o || {}) { const v = o[k]; if (v === undefined || v === null || v === false) continue; if (k === 'svg') { e.innerHTML = v; e._svg = v; } else if (k === 'an') { e._an = v; e.addEventListener('click', x => e._an(x)); } else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  if (tag === 'button' && !e.type) e.type = 'button';
  for (const k of kinder.flat()) if (k !== null && k !== undefined && k !== false) e.append(k); return e;
}
const zeichen = (n, kl) => h('span.i' + (kl ? '.' + kl : ''), { svg: ZEICHEN[n] || '' });
const rein = k => k.flat(3).filter(x => x !== null && x !== undefined && x !== false).map(x => x.nodeType ? x : document.createTextNode(x));
const setze = (e, ...k) => { e.replaceChildren(...rein(k)); return e; };
/* Inhalt angleichen statt austauschen: Ein Knopf, auf dem gerade ein Finger liegt, bleibt so derselbe Knopf (und behält den Fokus) */
function gleiche(e, ...k) { angleichen(e, rein(k)); return e; }
function angleichen(e, neu) {
  const alt = [...e.childNodes]; neu.forEach((n, i) => { const a = alt[i]; if (!a) { e.append(n); return; } if (a.nodeType !== n.nodeType || a.nodeName !== n.nodeName) { a.replaceWith(n); return; }
    if (n.nodeType === 3) { if (a.data !== n.data) a.data = n.data; return; } if (!!a._an !== !!n._an || a._svg !== n._svg) { a.replaceWith(n); return; }
    for (const x of [...a.attributes]) if (!n.hasAttribute(x.name)) a.removeAttribute(x.name); for (const x of n.attributes) if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
    a._an = n._an; if (n.onchange) a.onchange = n.onchange; if (n.nodeName === 'INPUT') a.checked = n.checked; if (!n._svg) angleichen(a, [...n.childNodes]); });
  alt.slice(neu.length).forEach(x => x.remove());
}
const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];
const zahl = (n, e, m) => n === 1 ? e : (['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'][n] || n) + ' ' + m;
const merke = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };

/* ---- Ton: eine Glocke, mehr nicht ---- */
let ac = null, stumm = merke('bpd-muted') === '1';
function glocke(f, wann = 0, laut = .11, dauer = 2.4) {
  if (stumm) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const t = ac.currentTime + wann;
    for (const [m, v] of [[1, 1], [2.01, .42], [2.76, .24], [5.4, .08]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(laut * v, t + .008); g.gain.exponentialRampToValueAtTime(.0004, t + dauer / Math.sqrt(m)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dauer); } } catch (e) {}
}
const KLANG = { nacht: () => { glocke(196); glocke(147, .9); }, morgen: () => glocke(392, .2, .09), wahl: () => { glocke(262); glocke(262, .7); }, urteil: () => glocke(165, .1, .13, 3.2), ende: () => { glocke(262); glocke(330, .35); glocke(392, .7); } };

let raum = null, versuch = 0, M = null, ansicht = '', hinweisT = 0;
function hinweis(t) { const e = $('#hinweis'); e.textContent = t; e.classList.add('an'); clearTimeout(hinweisT); hinweisT = setTimeout(() => e.classList.remove('an'), 3200); }
const wach = { s: null, async an() { try { this.s = await navigator.wakeLock.request('screen'); } catch (e) {} }, aus() { try { this.s && this.s.release(); } catch (e) {} this.s = null; } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && raum) wach.an(); });

/* ---- Blätter (Regeln, Karte, Menü) ---- */
function blatt(titel, inhalt, kl) {
  const d = h('dialog.blatt' + (kl ? '.' + kl : ''), { 'aria-label': titel }, h('div.b-kopf', h('h2', titel), h('button.rund', { 'aria-label': 'Schließen', an: () => d.close() }, zeichen('zu'))), h('div.b-text', inhalt));
  d.addEventListener('click', e => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d;
}
const rollenZeile = (r, n) => h('li.r-zeile', h('span.r-bild', { svg: rollenbild(r) }), h('div', h('b', R.ROLLEN[r].name + (n > 1 ? ' × ' + n : '')), h('p', R.ROLLEN[r].text)));
function regeln() {
  blatt('So geht’s', [
    h('p', 'In Laternach brennt in jedem Haus Licht. Hinter ein paar Fenstern wohnen Graupelze: tagsüber Nachbarn, nachts ein Rudel. Das Dorf will sie finden, das Rudel will übrig bleiben.'),
    h('ol.ablauf', h('li', h('b', 'Nacht. '), 'Alle tippen auf ein Haus. Das Rudel wählt sein Opfer, wer eine Gabe hat, nutzt sie. Alle anderen merken sich eine Ahnung. So verrät niemand am Tippen, wer er ist.'), h('li', h('b', 'Morgen. '), 'Wo das Licht aus ist, ist jemand ausgeschieden. Die Rolle wird aufgedeckt. In der ersten Nacht passiert niemandem etwas.'), h('li', h('b', 'Tag. '), 'Ihr redet. Tipp auf ein Haus, um etwas über jemanden zu sagen, oder schreib selbst.'), h('li', h('b', 'Abend. '), 'Ihr stimmt ab, wer vor das Tor muss. Bei Gleichstand oder zu vielen Enthaltungen bleibt es zu.')),
    h('p', 'Das Dorf gewinnt, wenn kein Graupelz mehr da ist. Das Rudel gewinnt, sobald es nicht mehr zu überstimmen ist, spätestens nach zwölf Nächten: Dann ist das Lampenöl leer.'),
    h('h3', 'Rollen'), h('ul.r-liste', Object.keys(R.ROLLEN).map(r => rollenZeile(r))),
    h('h3', 'Was bleibt geheim?'), h('p', 'Rollen und Nachtwahl gehen verschlüsselt nur an das Gerät, das sie betrifft. Mitspielende können sie auch mit technischen Tricks nicht mitlesen. Eine Ausnahme: Das Gerät, das den Raum aufgemacht hat, teilt die Karten aus. Es zeigt nichts davon an, aber wer sich dort auskennt, könnte nachsehen. Macht den Raum also bei jemandem auf, dem ihr traut.')
  ]);
}

/* ---- Start ---- */
const kontoName = () => { try { const u = window.Arcade && Arcade.user && Arcade.user(); if (u && u.name) return u.name.split(' ')[0]; } catch (e) {} return ''; };
let meinName = ''; const name = () => meinName || (meinName = Raum.saubererName(merke('rn-name') || kontoName() || merke('mp-name') || 'Spieler' + (10 + Math.floor(Math.random() * 90))));
function namensfeld() { const i = h('input.eingabe', { id: 'name', maxlength: '14', autocomplete: 'nickname', enterkeyhint: 'done', spellcheck: 'false' }); i.value = name(); const ok = () => { const v = R.saubererText(i.value).slice(0, 14); if (v) { meinName = v; merke('rn-name', v); } else i.value = name(); }; i.addEventListener('change', ok); i.addEventListener('blur', ok); i.addEventListener('keydown', e => { if (e.key === 'Enter') i.blur(); }); return h('label.feld', h('span', 'Dein Name im Dorf'), i); }
const kopf = (links, rechts) => h('header.kopf', links || h('span'), h('span.fuell'), rechts || '');
const tonKnopf = () => { const b = h('button.rund', { 'aria-label': 'Ton', an: () => { stumm = !stumm; merke('bpd-muted', stumm ? '1' : '0'); mal(); if (!stumm) glocke(330, 0, .08, 1.4); } }), mal = () => { b.innerHTML = ZEICHEN[stumm ? 'stumm' : 'ton']; b.setAttribute('aria-pressed', String(!stumm)); }; mal(); return b; };
function schirm(n, zeit, ...inhalt) { ansicht = n; document.body.dataset.schirm = n; document.body.dataset.zeit = zeit; himmel.zeit(zeit); himmel.tief(n === 'lobby' || (n !== 'spiel' && innerHeight < 620) ? 2 : n === 'spiel' ? 0 : .34); setze(app, inhalt); app.scrollTop = 0; }

/* Kulisse für Start und Warteraum: dieselben Häuser wie im Spiel */
function kulisse(n) { const d = h('div.dorf.kulisse', { 'aria-hidden': 'true' }); baue(d, n, i => h('span.hs', { svg: haus(i) })); return d; }
const REIHEN = { 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [3, 4], 8: [4, 4], 9: [3, 3, 3], 10: [3, 4, 3], 11: [4, 4, 3], 12: [4, 4, 4] };
function baue(d, n, f) { let i = 0; d.dataset.n = n; const L = REIHEN[n] || [n]; d.style.setProperty('--sp', Math.max(...L)); d.style.setProperty('--rh', L.length); setze(d, L.map(k => h('div.reihe', Array.from({ length: k }, () => f(i++))))); beob.disconnect(); beob.observe(d); }
/* Schneehänge der Zeichnung genau unter die Häuserreihen legen */
const beob = new ResizeObserver(() => legeHaenge());
function legeHaenge() { const d = $('.dorf'); if (!d) return; const cv = $('#himmel').getBoundingClientRect(), l = [...d.querySelectorAll('.reihe')].map(r => { const a = r.firstElementChild.getBoundingClientRect(), hh = r.querySelector('.haus').getBoundingClientRect(); return { y: hh.bottom - cv.top, rand: a.left - cv.left, o: hh.top }; }); if (!l.length || !cv.height) return; himmel.reihen(l, Math.max(.12, (l[0].y - (l[0].y - (l[0].o - cv.top)) * .42) / cv.height)); }

function start(meldung) {
  raum = M = null; versuch++; wach.aus(); spielRefs = null; history.replaceState(null, '', location.pathname + (window.Net && Net.local ? '?local' : ''));
  schirm('start', 'nacht', kopf(h('a.rund', { href: 'games.html', 'aria-label': 'Alle Spiele' }, zeichen('zurueck')), tonKnopf()),
    h('div.titel', h('h1', 'Rudelnacht'), h('p', 'Zwölf Rauhnächte, ein Bergdorf. Irgendwer trägt nachts ein Fell.')), kulisse(5),
    h('div.pult', meldung && h('p.meldung', { role: 'alert' }, meldung), h('button.knopf.gold', { an: () => macheAuf(true) }, 'Allein gegen Bots'), h('div.zwei', h('button.knopf', { an: () => macheAuf(false) }, 'Raum aufmachen'), h('button.knopf', { an: () => beitritt() }, 'Code eingeben')), namensfeld(), h('button.textknopf', { an: regeln }, 'So geht’s')));
}
function beitritt(code, meldung) {
  const fest = Raum.codeOk(code), c = h('input.eingabe.code', { id: 'code', maxlength: '7', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', placeholder: '7 Buchstaben' });
  c.addEventListener('input', () => { c.value = c.value.toUpperCase().replace(/[^A-Z]/g, ''); }); const los = () => { const v = fest ? code : c.value; if (!Raum.codeOk(v)) { c.focus(); hinweis('Der Code hat sieben Buchstaben. Ein I oder O kommt nie vor.'); return; } document.activeElement && document.activeElement.blur(); trete(v); };
  c.addEventListener('keydown', e => { if (e.key === 'Enter') los(); });
  schirm('beitritt', 'nacht', kopf(h('button.rund', { 'aria-label': 'Zurück', an: () => start() }, zeichen('zurueck')), tonKnopf()), h('div.titel', h('h1', fest ? 'Du bist eingeladen' : 'Raum betreten'), h('p', fest ? 'Im Dorf ist noch ein Haus frei.' : 'Den Code zeigt das Handy, auf dem der Raum aufgemacht wurde.')), kulisse(5),
    h('div.pult', meldung && h('p.meldung', { role: 'alert' }, meldung), fest ? h('p.grosscode', code) : h('label.feld', h('span', 'Raumcode'), c), namensfeld(), h('button.knopf.gold', { an: los }, 'Ins Dorf')));
  if (!fest && matchMedia('(pointer:fine)').matches) c.focus();
}
const KRYPTO = 'Dein Browser kann hier nicht verschlüsseln. Öffne die Seite über https oder nimm einen neueren Browser.';
async function macheAuf(solo, weiter) {
  try { const cfg = JSON.parse(merke('rn-cfg') || 'null'); let frisch = true;
    const r = await Raum.oeffneRaum({ name: name(), solo, cfg, groesse: Math.min(R.MAX, Math.max(R.MIN, +merke('rn-gr') || 8)), weiter, melde: m => { if (frisch || raum === r) empfange(m); } }); raum = r; frisch = false; wach.an(); }
  catch (e) { console.warn(e); start(e.message === 'krypto' ? KRYPTO : 'Der Raum ließ sich nicht öffnen. Versuch es noch einmal.'); }
}
const fpAusLink = () => { const m = /[#&]k=([\w-]{16})/.exec(location.hash); return m ? m[1] : ''; };
async function trete(code) {
  const fp = new URLSearchParams(location.search).get('room') === code ? fpAusLink() : '';
  schirm('warte', 'nacht', kopf(h('button.rund', { 'aria-label': 'Abbrechen', an: () => { if (raum) raum.verlasse(); start(); } }, zeichen('zurueck'))), h('div.titel', h('h1', 'Raum ' + code), h('p', { id: 'wartetext', 'aria-live': 'polite' }, 'Wir klopfen an …')), kulisse(5));
  history.replaceState(null, '', location.pathname + '?room=' + code + (Net.local ? '&local' : '') + (fp ? '#k=' + fp : ''));
  const GRUND = { fremd: 'Der Link passt nicht zu diesem Raum. Lass dir einen neuen schicken.', unbekannt: 'Unter diesem Code antwortet niemand. Stimmt er, und ist der Raum noch offen?', voll: 'Der Raum ist voll.', entfernt: 'Du wurdest aus dem Raum genommen.', zu: 'Der Raum ist geschlossen. Das Gerät, das ihn aufgemacht hat, ist weg.' };
  const weg = ++versuch;
  try { const r = await Raum.tritteBei({ code, fp, name: name(), melde: m => { if (weg === versuch) empfange(m); }, ende: g => { if (weg !== versuch) return; raum = null; start(GRUND[g] || GRUND.zu); } }); if (weg !== versuch) { r.verlasse(); return; } raum = r; wach.an(); } catch (e) { console.warn(e); start(e.message === 'krypto' ? KRYPTO : GRUND.unbekannt); }
}
function empfange(m) {
  M = m;
  if (m.o) { spiel(m); return; }
  if (m.lobby && (m.host || m.phase === 'drin')) { lobby(m); return; }
  const t = $('#wartetext'); if (t) t.textContent = m.wartet === 'laeuft' ? 'Dort läuft gerade eine Partie. Bleib hier, du kommst danach automatisch dazu.' : m.lange ? 'Noch macht niemand auf. Rudelnacht muss auf dem Handy, das den Raum aufgemacht hat, gerade offen sein.' : 'Wir klopfen an …';
}
function verlassen() {
  const spielt = M && M.o && M.o.ph !== 'ende', host = M && M.host && !M.solo;
  const weg = () => { const r = raum; raum = null; if (r) r.verlasse(); start(); };
  if (!spielt && !host) { weg(); return; }
  const d = blatt(host ? 'Raum schließen?' : 'Partie verlassen?', [h('p', host ? 'Dein Gerät führt den Raum. Wenn du gehst, ist er für alle zu.' : M.solo ? 'Die Partie ist dann vorbei.' : 'Ein Bot spielt dann für dich weiter.'), h('div.zwei', h('button.knopf', { an: () => d.close() }, 'Bleiben'), h('button.knopf.gold', { an: () => { d.close(); weg(); } }, host ? 'Schließen' : 'Verlassen'))], 'klein');
}

/* ---- Warteraum ---- */
async function teile(m) { const t = 'Komm nach Laternach. Raum ' + m.code; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ title: 'Rudelnacht', text: t, url: m.link }); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(m.link); hinweis('Link kopiert. Schick ihn deinen Leuten.'); } catch (e) { prompt('Link zum Raum:', m.link); } }
function rollenKurz(n) { const z = R.zaehle(n); return h('ul.r-kurz', { 'aria-label': 'Rollen in dieser Partie' }, Object.keys(R.ROLLEN).filter(r => z[r]).map(r => h('li' + (R.ROLLEN[r].seite === 'rudel' ? '.rudel' : ''), zeichen(r), h('span', (z[r] > 1 ? z[r] + ' ' : '') + (z[r] > 1 ? { graupelz: 'Graupelze', dorf: 'Dorfbewohner' }[r] : R.ROLLEN[r].name))))); }
function lobby(m) {
  const L = m.lobby, neu = ansicht !== 'lobby'; if (neu) { spielRefs = null; schirm('lobby', 'nacht', kopf(h('button.rund', { 'aria-label': 'Verlassen', an: verlassen }, zeichen('zurueck')), tonKnopf()), h('div.lobby')); himmel.reihen([], .34); }
  const n = L.ziel, bots = n - L.leute.length, cfg = L.cfg, setze1 = o => { if (o.cfg) merke('rn-cfg', JSON.stringify(o.cfg)); if (o.ziel) merke('rn-gr', String(Math.max(R.MIN, Math.min(R.MAX, o.ziel)))); raum.setze(o); };
  const stufe = (t, d, aus) => h('button.rund', { 'aria-label': d > 0 ? 'Größer' : 'Kleiner', disabled: aus, 'data-f': 'gr' + d, an: () => setze1({ ziel: n + d }) }, t), fokus = document.activeElement && document.activeElement.dataset.f, y = app.scrollTop;
  gleiche($('.lobby'),
    m.solo ? h('div.titel', h('h1', 'Dein Dorf'), h('p', 'Du gegen Bots. Wer du bist, erfährst du gleich.')) : h('div.titel', h('h1.codezeile', m.code), h('p', m.host ? 'Schick den Link herum oder lies den Code vor.' : 'Du bist drin. Losgehen kann es, sobald ' + (L.leute.find(l => l.id === L.host) || { name: 'der Host' }).name + ' startet.')),
    m.host && !m.solo && h('button.knopf' + (L.leute.length < 2 ? '.gold' : ''), { 'data-f': 'teile', an: () => teile(m) }, zeichen('teilen'), 'Einladen'),
    !m.solo && h('section', h('h2', 'Im Dorf'), h('ul.leute', L.leute.map(l => h('li', h('b', l.name), h('span', [l.id === m.ich && 'du', l.id === L.host && 'führt den Raum', !l.da && 'kurz weg'].filter(Boolean).join(', ')), m.host && l.id !== m.ich && h('button.rund.klein', { 'aria-label': l.name + ' entfernen', an: () => raum.entferne(l.id) }, zeichen('zu')))), bots > 0 && h('li.frei', h('b', zahl(bots, 'Ein freies Haus', 'freie Häuser').replace(/^./, c => c.toUpperCase())), h('span', bots === 1 ? 'zieht ein Bot ein' : 'ziehen Bots ein')))),
    h('section', h('h2', 'Häuser'), m.host ? h('div.stufen', stufe('−', -1, n <= Math.max(R.MIN, L.leute.length)), h('output', String(n)), stufe('+', 1, n >= R.MAX)) : h('p.wert', String(n)), rollenKurz(n)),
    h('section', h('h2', 'Zeit zum Reden'), m.host ? h('div.wahl', { role: 'group', 'aria-label': 'Zeit zum Reden' }, R.TAGZEITEN.map(t => h('button', { 'aria-pressed': String(cfg.tag === t), 'data-f': 't' + t, an: () => setze1({ cfg: { ...cfg, tag: t } }) }, t < 120 ? t + ' s' : t / 60 + ' min'))) : h('p.wert', cfg.tag < 120 ? cfg.tag + ' Sekunden' : cfg.tag / 60 + ' Minuten'),
      m.host ? h('label.schalter', h('input', { type: 'checkbox', checked: cfg.geister, 'data-f': 'gei', onchange: e => setze1({ cfg: { ...cfg, geister: e.target.checked } }) }), h('span', 'Wer raus ist, sieht alle Rollen')) : h('p.klein', cfg.geister ? 'Wer raus ist, sieht alle Rollen.' : 'Wer raus ist, sieht die Rollen erst am Ende.')),
    h('div.fuss', m.host ? h('button.knopf.gold', { 'data-f': 'los', an: () => { glocke(262); raum.start(); } }, 'Karten austeilen') : h('p.meldung.ruhig', 'Warte auf den Start …'), h('button.textknopf', { an: regeln }, 'So geht’s')), m.netz !== 'ok' && h('p.meldung', { role: 'alert' }, 'Keine Verbindung. Wir versuchen es weiter.'));
  if (fokus) { const e = app.querySelector(`[data-f="${fokus}"]`); if (e) e.focus({ preventScroll: true }); } app.scrollTop = y;
}

/* ---- Spiel ---- */
let spielRefs = null, gewaehlt = -1, gesendet = '', karteOffen = false;
const ZEITVON = { karten: 'nacht', nacht: 'nacht', morgen: 'morgen', tag: 'tag', wahl: 'abend', urteil: 'urteil' };
const TITEL = { karten: 'Die Karten', nacht: 'Nacht', morgen: 'Morgen', tag: 'Tag', wahl: 'Abend', urteil: 'Am Tor', ende: 'Vorbei' };
const tu = a => { const ok = raum.eingabe(a); return ok; };
const nm = i => M.o.pl[i] ? M.o.pl[i].n : '?', ichLebe = () => !!M.o.pl[M.platz].l;

function spiel(m) {
  const o = m.o; let r = spielRefs;
  if (!r || r.id !== o.id) {
    gewaehlt = -1; gesendet = ''; karteOffen = false; document.querySelectorAll('dialog.blatt').forEach(d => d.close());
    r = spielRefs = { id: o.id, phase: '', panel: null, chat: 0, dorf: h('div.dorf'), feld: h('section.panel', { 'aria-live': 'polite' }), uhr: h('span.uhr', { role: 'timer' }), linie: h('i'), wo: h('b'), wann: h('span'), netz: h('p.netz', { hidden: true }, 'Verbindung weg. Wir warten auf den Raum …') };
    schirm('spiel', ZEITVON[o.ph] || 'nacht', h('header.kopf', h('button.rund', { 'aria-label': 'Menü', an: menue }, zeichen('menue')), h('div.wo', r.wo, r.wann), r.uhr), r.netz, r.dorf, h('div.zeitlinie', r.linie), r.feld);
    baue(r.dorf, o.pl.length, i => h('button.hs', { 'data-i': String(i), svg: haus(i), an: () => tippe(i) }, null)); r.dorf.querySelectorAll('.hs').forEach((b, i) => { b.append(h('span.marken'), h('span.nm', h('span.n'), h('span.zz'))); });
  }
  const neu = r.phase !== o.ph + o.n;
  if (neu) { const alt = r.phase; r.phase = o.ph + o.n; gewaehlt = -1; gesendet = ''; const zeit = o.ph === 'ende' ? (o.s === 'dorf' ? 'morgen' : 'nacht') : ZEITVON[o.ph]; document.body.dataset.zeit = zeit; document.body.dataset.ph = o.ph; himmel.zeit(zeit); if (alt && KLANG[o.ph]) KLANG[o.ph](); if (alt && o.ph === 'nacht' && ichLebe() && navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} if (o.ph !== 'karten') { const k = $('dialog.karte'); if (k && k.dataset.erst) k.close(); } }
  r.netz.hidden = m.netz === 'ok'; r.wo.textContent = o.ph === 'nacht' || o.ph === 'morgen' || o.ph === 'tag' ? TITEL[o.ph] + ' ' + o.n : TITEL[o.ph]; r.wann.textContent = o.ph === 'karten' || o.ph === 'ende' ? 'Laternach' : o.ph === 'nacht' ? 'von zwölf' : 'nach Nacht ' + o.n + ' von zwölf';
  if (o.ph === 'ende') { ende(m, neu); return; }
  const zettel = neu && o.ph === 'urteil' && o.u && !(m.tempo > 1) && !ruhig() ? o.u.v.map((t, i) => [i, t]).filter(([, t]) => t >= 0) : [], takt = Math.min(170, 1500 / (zettel.length || 1));
  if (neu) { r.flug = zettel.length ? { n: {}, rest: zettel.length } : null; r.feld.style.setProperty('--warte', (zettel.length ? (zettel.length * takt + 700) / 1000 : .7).toFixed(2) + 's'); if (o.ph !== 'karten') akt(r, o); }
  haeuser(m); panel(m, neu); tickUhr(); if (zettel.length) stimmflug(r, zettel, takt);
  if (o.ph === 'karten' && neu) zeigeKarte(true);
}
const ruhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Kurzer Titel über dem Dorf, wenn die Tageszeit wechselt */
const AKT = { nacht: 'Alle schlafen. Fast alle.', morgen: 'Wer fehlt?', tag: 'Jetzt wird geredet.', wahl: 'Jetzt wird abgestimmt.', urteil: 'Die Zettel werden gezählt.' };
function akt(r, o) { document.querySelectorAll('.akt').forEach(e => e.remove()); if (!AKT[o.ph] || ruhig()) return; const e = h('div.akt', { 'aria-hidden': 'true' }, h('b', TITEL[o.ph] + (o.ph === 'wahl' || o.ph === 'urteil' ? '' : ' ' + o.n)), h('span', AKT[o.ph])); const b = r.dorf.getBoundingClientRect(); e.style.left = b.left + 'px'; e.style.top = b.top + 'px'; e.style.width = b.width + 'px'; document.body.append(e); setTimeout(() => e.remove(), 2700); }
/* Stimmen fliegen als kleine Zettel von Haus zu Haus, dort zählt die Marke hoch. Erst danach geht das Licht aus. */
function stimmflug(r, zettel, takt) {
  const hs = [...r.dorf.querySelectorAll('.hs')], flug = r.flug, mitte = i => { const b = hs[i].querySelector('.haus').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height * .55]; }, ende = () => { if (r.flug === flug) { r.flug = null; if (spielRefs === r && M && M.o && M.o.ph === 'urteil') haeuser(M); } };
  zettel.forEach(([i, t], k) => {
    const [x1, y1] = mitte(i), [x2, y2] = mitte(t), dx = x2 - x1, dy = y2 - y1, hoch = 46 + Math.hypot(dx, dy) * .2, z = h('i.flugzettel', { 'aria-hidden': 'true' }); z.style.left = x1 + 'px'; z.style.top = y1 + 'px'; document.body.append(z);
    const a = z.animate([{ transform: 'translate(-50%,-50%) scale(.2) rotate(-30deg)', opacity: 0 }, { transform: `translate(calc(-50% + ${dx * .5}px),calc(-50% + ${dy * .5 - hoch}px)) scale(1.15) rotate(8deg)`, opacity: 1, offset: .5 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.5) rotate(26deg)`, opacity: .9 }], { duration: 620, delay: k * takt, easing: 'cubic-bezier(.4,.1,.5,1)', fill: 'both' });
    a.onfinish = () => { z.remove(); if (r.flug !== flug || spielRefs !== r) return; flug.n[t] = (flug.n[t] || 0) + 1; glocke(494 + flug.n[t] * 55, 0, .03, .5); if (!--flug.rest) ende(); else if (M && M.o && M.o.ph === 'urteil') haeuser(M); };
  });
  setTimeout(() => { document.querySelectorAll('.flugzettel').forEach(z => z.remove()); ende(); }, zettel.length * takt + 1600);
}
setInterval(() => tickUhr(), 250);
function tickUhr() { const r = spielRefs; if (!r || !M || !M.o || M.o.ph === 'ende') return; const s = Math.max(0, M.bis - performance.now()), n = Math.ceil(s / 1000), t = Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); if (r.uhr.textContent !== t) r.uhr.textContent = t; r.uhr.classList.toggle('knapp', n <= 10 && ['nacht', 'tag', 'wahl'].includes(M.o.ph)); r.linie.style.transform = `scaleX(${Math.min(1, s / ((M.o.dauer || 1) / (M.tempo || 1))).toFixed(4)})`; }

/* Welche Häuser lassen sich gerade antippen? */
function waehlbar(m, i) {
  const o = m.o, g = m.g, p = m.platz; if (!ichLebe() || !o.pl[i].l) return false;
  if (o.ph === 'nacht') { if (g.f || gesendet) { if (!(g.r === 'graupelz' && !g.ruhe && g.fest < 0)) return false; } if (g.r === 'graupelz' && !g.ruhe) return g.fest < 0 && !g.rudel.includes(i); if (g.r === 'wache' && !g.ruhe) return i !== g.lw; if (g.r === 'apotheke' && !g.ruhe) return i !== p && !!g.tr[1]; return i !== p; }
  if (o.ph === 'tag') return i !== p; if (o.ph === 'wahl') return i !== p && g.st === undefined && !gesendet; return false;
}
function tippe(i) { const m = M; if (!m || !m.o) return; if (!waehlbar(m, i)) { if (m.o.ph === 'nacht' && m.g.r === 'wache' && i === m.g.lw && !m.g.f) hinweis('Dort stand deine Laterne schon letzte Nacht.'); return; } gewaehlt = gewaehlt === i ? -1 : i; haeuser(m); panel(m, false); }
function haeuser(m) {
  const o = m.o, g = m.g, u = o.ph === 'urteil' ? o.u : null, stimmen = {}; if (u) u.v.forEach(t => { if (t >= 0) stimmen[t] = (stimmen[t] || 0) + 1; });
  const flug = u ? spielRefs.flug : null; /* Zettel noch unterwegs: Ergebnis an den Häusern noch nicht zeigen */
  const neueTote = o.ph === 'morgen' && o.m ? o.m.tote : u && u.raus >= 0 ? [u.raus] : [];
  spielRefs.dorf.querySelectorAll('.hs').forEach((b, i) => {
    const q = o.pl[i], offen = !!flug && u.raus === i, lebt = q.l || offen, kann = waehlbar(m, i), rolle = (offen ? '' : q.r) || (g.alle && g.alle[i]) || '', rud = g.rudel && g.rudel.includes(i), seh = g.seh && g.seh[i] !== undefined ? g.seh[i] : -1;
    b.className = 'hs' + (lebt ? '' : ' tot') + (q.x ? ' fort' : '') + (neueTote.includes(i) && !offen ? ' eben' : '') + (b.classList.contains('spricht') ? ' spricht' : '') + (gewaehlt === i ? ' an' : '') + (i === m.platz ? ' ich' : '') + (kann ? ' kann' : '') + (g.z === i && o.ph === 'nacht' ? ' fest' : '') + (g.opfer === i ? ' gefahr' : '') + (g.fest === i ? ' gefahr' : '') + ((o.ok && o.ph === 'tag' && o.ok.includes(i)) || (o.ab && o.ab.includes(i)) ? ' da' : '');
    b.setAttribute('aria-pressed', String(gewaehlt === i)); b.setAttribute('aria-disabled', String(!kann));
    const z = rolle || (rud ? 'graupelz' : seh === 1 ? 'graupelz' : seh === 0 ? 'haken' : ''), nam = b.querySelector('.n'), zz = b.querySelector('.zz'); if (nam.textContent !== q.n) nam.textContent = q.n;
    if (zz.dataset.z !== z) { zz.dataset.z = z; zz.innerHTML = z ? ZEICHEN[z] : ''; zz.className = 'zz' + (z === 'graupelz' || z === 'zutraeger' ? ' boese' : ''); }
    const mk = b.querySelector('.marken'); let t = '';
    if (u) t = flug ? (flug.n[i] ? String(flug.n[i]) : '') : stimmen[i] ? String(stimmen[i]) : ''; else if (o.ph === 'nacht' && g.wahl && g.fest < 0) t = Object.entries(g.wahl).filter(([p, t]) => t === i && +p !== m.platz).map(([p]) => nm(p)).join(', ');
    if (mk.textContent !== t) { mk.textContent = t; if (u && t) { mk.classList.remove('plopp'); void mk.offsetWidth; mk.classList.add('plopp'); } } mk.classList.toggle('name', !u && !!t);
    b.setAttribute('aria-label', [q.n, i === m.platz && 'du', q.x && 'gerade weg, ein Bot vertritt', q.l ? 'Licht an' : 'ausgeschieden', rolle && R.ROLLEN[rolle].name, !rolle && rud && 'im Rudel', !rolle && !rud && seh === 1 && 'Graupelz', seh === 0 && 'kein Graupelz', u && stimmen[i] && stimmen[i] + ' Stimmen'].filter(Boolean).join(', '));
  });
}
const satz = (t, s) => [h('h2', t), s && h('p', s)];
const gold = (t, an, aus) => h('button.knopf.gold', { an, disabled: aus }, t), normal = (t, an, aus) => h('button.knopf', { an, disabled: aus }, t);

function panel(m, neu) {
  const r = spielRefs, o = m.o, lebt = ichLebe(), redet = (o.ph === 'tag' || o.ph === 'wahl') && lebt || !lebt, key = redet && !(lebt && o.ph === 'wahl') ? 'chat' + lebt : 'x'; document.body.classList.toggle('geist', !lebt);
  if (key === 'x' || r.key !== key) { r.key = key; if (key === 'x') { (r.warX && !neu ? gleiche : setze)(r.feld, PANEL[o.ph](m), h('div.breit', h('h3', 'Rollen im Dorf'), rollenKurz(o.pl.length))); r.chat = null; r.warX = true; } else { baueChat(r, lebt); r.warX = false; } }
  if (key !== 'x') fuelleChat(r, m, lebt);
}
const leute = a => a.filter(i => i !== M.platz).map(nm);
const PANEL = {
  karten: m => { const n = m.o.pl.filter((q, i) => !q.b && !q.x && !m.o.ok.includes(i)).length; return [...satz('Schau dir deine Karte an.', m.o.ok.includes(m.platz) ? (n ? 'Es fehlen noch ' + zahl(n, 'eine Person', 'Leute') + '.' : 'Gleich wird es dunkel.') : 'Zeig sie niemandem.'), h('div.reihe-k', gold('Karte ansehen', () => zeigeKarte(true)))]; },
  nacht(m) {
    const g = m.g, w = gewaehlt, name = w >= 0 ? nm(w) : '', los = (t, a) => gold(w >= 0 ? t : 'Tipp auf ein Haus', () => { gesendet = 'x'; tu(a || { k: 'ziel', t: w }); panel(M, false); haeuser(M); }, w < 0), schlaf = 'Jetzt heißt es warten, bis es hell wird.';
    if (g.r === 'tuermerin') { if (g.f && g.z !== undefined) { const boese = g.seh[g.z]; return [h('div.fund' + (boese ? '.boese' : ''), zeichen(boese ? 'graupelz' : 'haken'), h('div', satz(boese ? nm(g.z) + ' ist ein Graupelz.' : nm(g.z) + ' ist kein Graupelz.', boese ? 'Sag es am Tag. Oder warte noch, denn das Rudel hört mit.' : 'Eine Sorge weniger. Mehr siehst du heute Nacht nicht.')))]; } return gesendet ? satz('Du stellst das Fernrohr scharf …', 'Einen Moment.') : [...satz('In welches Haus schaust du?', 'Du erfährst sofort, ob dort ein Graupelz wohnt.'), h('div.reihe-k', los('Bei ' + name + ' hineinsehen'))]; }
    if (g.r === 'graupelz' && !g.ruhe) {
      const rest = g.rudel.filter(i => i !== m.platz && m.o.pl[i].l), mein = g.wahl[m.platz]; if (g.fest >= 0) return satz('Bei ' + nm(g.fest) + ' geht das Licht aus.', 'Außer jemand steht mit einer Laterne davor. ' + schlaf);
      return [...satz('Bei wem geht das Licht aus?', rest.length ? (mein !== undefined ? 'Du willst zu ' + nm(mein) + '. ' + liste(rest.map(nm)) + (rest.length > 1 ? ' müssen' : ' muss') + ' noch zustimmen.' : 'Einigt euch auf ein Haus: du und ' + liste(rest.map(nm)) + '.') : 'Du bist allein unterwegs. Deine Wahl gilt sofort.'), h('div.reihe-k', gold(w >= 0 ? 'Zu ' + name : 'Tipp auf ein Haus', () => { tu({ k: 'ziel', t: w }); if (!M.host) hinweis('Dein Rudel sieht deine Wahl gleich.'); gewaehlt = -1; haeuser(M); panel(M, false); }, w < 0))];
    }
    if (g.r === 'wache' && !g.ruhe) return g.f || gesendet ? satz(g.z !== undefined ? (g.z === m.platz ? 'Deine Laterne steht vor deinem eigenen Haus.' : 'Deine Laterne steht bei ' + nm(g.z) + '.') : 'Du gehst los.', 'Dort kommt heute Nacht kein Graupelz hinein.') : [...satz('Vor welches Haus stellst du deine Laterne?', g.lw >= 0 ? 'Letzte Nacht stand sie bei ' + nm(g.lw) + ', dort geht es heute nicht. Dein eigenes Haus zählt auch.' : 'Dein eigenes Haus zählt auch.'), h('div.reihe-k', los(w === m.platz ? 'Bei mir bleiben' : 'Zu ' + name))];
    if (g.r === 'apotheke' && !g.ruhe) {
      if (g.f || gesendet) return satz(g.art === 'heil' ? nm(g.z) + ' übersteht die Nacht.' : g.art === 'gift' ? nm(g.z) + ' trinkt heute zum letzten Mal.' : 'Du lässt die Flaschen stehen.', schlaf);
      const tr = (t, a) => ({ t, an: () => { gesendet = 'x'; tu(Object.assign({ k: 'trank' }, a)); panel(M, false); haeuser(M); } }), leer = !g.tr[0] && !g.tr[1], kn = [];
      if (g.tr[0] && g.opfer >= 0) { const b = tr('Gegengift für ' + (g.opfer === m.platz ? 'mich' : nm(g.opfer)), { art: 'heil' }); kn.push(gold(b.t, b.an)); } if (g.tr[1]) { const b = tr(w >= 0 ? 'Gift für ' + name : 'Gift: tipp auf ein Haus', { art: 'gift', t: w }); kn.push(h('button.knopf.rubin', { an: b.an, disabled: w < 0 }, b.t)); } { const b = tr('Nichts tun', { art: 'nichts' }); kn.push(normal(b.t, b.an)); }
      return [...satz(g.opfer === m.platz ? 'Das Rudel steht vor deiner Tür.' : g.opfer >= 0 ? 'Das Rudel steht bei ' + nm(g.opfer) + '.' : 'Das Rudel ist noch unterwegs.', leer ? 'Dein Regal ist leer. Du kannst nur zusehen.' : g.opfer >= 0 ? (g.tr[0] ? 'Dein Gegengift reicht genau einmal.' : 'Das Gegengift ist schon verbraucht.') : 'Sobald es gewählt hat, siehst du hier, wen es trifft.'), h('div.reihe-k', kn)];
    }
    if (g.f || gesendet) return satz('Gemerkt.', schlaf);
    const frage = g.r === 'graupelz' ? ['Wer könnte die Türmerin sein?', (g.rudel.length > 1 ? 'Mit dir im Rudel: ' + liste(leute(g.rudel)) + '. ' : '') + 'Heute zieht ihr noch nicht los. Deine Ahnung bleibt bei dir.'] : ['Wer ist dir nicht geheuer?', g.r === 'zutraeger' ? 'Dein Rudel: ' + liste(leute(g.rudel)) + '. Tipp trotzdem auf ein Haus, dann fällst du nicht auf.' : (g.ruhe ? 'Die erste Nacht bleibt ruhig. ' : '') + 'Deine Ahnung bleibt geheim. Am Ende siehst du, wer die beste Nase hatte.'];
    return [...satz(...frage), h('div.reihe-k', los(name + ' merken'))];
  },
  morgen(m) { const t = m.o.m.tote; if (!t.length) return satz(m.o.m.ruhe ? 'Alle Lichter brennen. Aber im Schnee sind Spuren.' : 'Alle Lichter brennen noch.', m.o.m.ruhe ? 'Ab der nächsten Nacht zieht das Rudel los.' : 'Entweder hat jemand gut aufgepasst, oder das Rudel stand vor der falschen Tür.'); return [h('div.funde', t.map(i => aufgedeckt(i, i === m.platz ? 'Dein Licht ist aus.' : 'Bei ' + nm(i) + ' ist das Licht aus.')))]; },
  wahl(m) { const g = m.g, w = gewaehlt, ab = m.o.ab.length, alle = m.o.pl.filter(q => q.l).length, st = g.st !== undefined ? g.st : gesendet ? +gesendet : null; if (st !== null) return satz(st < 0 ? 'Du enthältst dich.' : 'Deine Stimme: ' + nm(st) + '.', ab + ' von ' + alle + ' haben abgestimmt.'); const los = t => { gesendet = String(t); tu({ k: 'stimme', t }); panel(M, false); haeuser(M); }; return [...satz('Wer soll vor das Tor?', 'Nachher sehen alle, wer wen gewählt hat.' + (ab ? ' ' + ab + ' von ' + alle + ' sind fertig.' : '')), h('div.reihe-k', gold(w >= 0 ? 'Für ' + nm(w) + ' stimmen' : 'Tipp auf ein Haus', () => los(w), w < 0), normal('Enthalten', () => los(-1)))]; },
  urteil(m) { const u = m.o.u; return [u.raus >= 0 ? aufgedeckt(u.raus, u.raus === m.platz ? 'Du musst vor das Tor.' : nm(u.raus) + ' muss vor das Tor.') : h('div', satz('Das Tor bleibt zu.', u.grund === 'gleich' ? 'Gleichstand. Heute geht niemand.' : 'Zu viele haben sich enthalten.')), stimmzettel(u.v)]; }
};
const aufgedeckt = (i, t) => { const r = M.o.pl[i].r; return h('div.fund.bild', h('span.wende', h('span.w-dreh', h('span.w-rueck', { svg: RUECKEN }), h('span.r-bild', { svg: rollenbild(r) }))), h('div', h('h2', t), h('p.rolle' + (R.ROLLEN[r].seite === 'rudel' ? '.boese' : ''), zeichen(r), R.ROLLEN[r].name))); };
function stimmzettel(v) { const z = {}; v.forEach((t, i) => { if (t !== -2) (z[t] = z[t] || []).push(i); }); return h('ul.zettel', Object.keys(z).map(Number).sort((a, b) => (a < 0) - (b < 0) || z[b].length - z[a].length).map(t => h('li', h('b', t < 0 ? 'Enthalten' : nm(t)), h('span.striche', { 'aria-label': z[t].length + ' Stimmen' }, String(z[t].length)), h('span', z[t].map(nm).join(', '))))); }

/* ---- Reden ---- */
function baueChat(r, lebt) {
  const inp = h('input.eingabe', { maxlength: '140', placeholder: lebt ? 'Oder schreib selbst …' : 'An die anderen Geister …', autocomplete: 'off', enterkeyhint: 'send', 'aria-label': 'Nachricht' }), los = () => { const x = R.saubererText(inp.value); if (!x) return; if (tu({ k: 'text', x })) inp.value = ''; else hinweis('Nicht so schnell.'); };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); los(); } }); inp.addEventListener('focus', () => document.body.classList.add('tippt')); inp.addEventListener('blur', () => setTimeout(() => document.body.classList.remove('tippt'), 120));
  r.chat = { kopf: h('div.c-kopf'), feed: h('ol.feed', { 'aria-label': 'Gespräch' }), spr: h('div.sprueche'), inp, nr: 0, los: h('form.c-form', { onsubmit: e => { e.preventDefault(); los(); } }, inp, h('button.rund.gold', { type: 'submit', 'aria-label': 'Senden', onpointerdown: e => e.preventDefault() }, zeichen('senden'))) };
  setze(r.feld, r.chat.kopf, r.chat.feed, r.chat.spr, r.chat.los);
}
function fuelleChat(r, m, lebt) {
  const c = r.chat, o = m.o, f = c.feed, unten = f.scrollHeight - f.scrollTop - f.clientHeight < 40, da = new Set([...f.children].map(x => +x.dataset.nr));
  for (const e of m.chat) if (!da.has(e.i)) { const li = h('li' + (e.k === 'sys' ? '.sys' : '') + (e.p === m.platz ? '.ich' : '') + (e.g ? '.g' : ''), { 'data-nr': String(e.i) }, e.p >= 0 && h('b', nm(e.p)), h('span', e.x)); let vor = null; for (const x of f.children) if (+x.dataset.nr > e.i) { vor = x; break; } f.insertBefore(li, vor); if (e.p >= 0 && c.nr && !e.g) { const hs = r.dorf.querySelector(`.hs[data-i="${e.p}"]`); if (hs) { hs.classList.remove('spricht'); void hs.offsetWidth; hs.classList.add('spricht'); setTimeout(() => hs.classList.remove('spricht'), 2600); } } }
  const runter = () => { f.scrollTop = f.scrollHeight; }; if (!c.nr) { runter(); requestAnimationFrame(runter); } c.unten = unten || !c.nr; c.nr = 1;
  if (!lebt) {
    const alle = !!m.g.alle; gleiche(c.kopf, h('div', h('h2', 'Dein Licht ist aus.'), h('p', alle ? 'Du siehst jetzt alle Rollen. Verrate nichts.' : 'Du schaust weiter zu.')), m.solo && h('button.knopf.schmal', { an: () => raum.schneller(m.tempo > 1 ? 1 : 5) }, m.tempo > 1 ? 'Normal' : 'Schneller')); c.spr.hidden = true; c.los.hidden = !!m.solo; if (c.unten) f.scrollTop = f.scrollHeight; return;
  }
  const menschen = o.pl.map((q, i) => i).filter(i => o.pl[i].l && !o.pl[i].b && !o.pl[i].x), ja = o.ok ? menschen.filter(i => o.ok.includes(i)).length : 0, ich = o.ok && o.ok.includes(m.platz), brauch = Math.floor(menschen.length / 2) + 1;
  gleiche(c.kopf, h('div', h('h2', 'Wer gehört zum Rudel?')), h('button.knopf.schmal' + (ich ? '.an' : ''), { 'aria-pressed': String(!!ich), an: () => tu({ k: 'bereit' }) }, menschen.length > 1 ? `Abstimmen ${ja}/${brauch}` : 'Abstimmen'));
  const w = gewaehlt, key = w + '|' + (w >= 0 ? nm(w) : ''); if (c.key !== key) { c.key = key; const sag = (t, a) => h('button.spruch', { onpointerdown: e => { if (document.activeElement === c.inp) e.preventDefault(); }, an: () => { if (!tu(Object.assign({ k: 'spruch' }, a))) hinweis('Nicht so schnell.'); else if (w >= 0) { gewaehlt = -1; haeuser(M); panel(M, false); } } }, t);
    setze(c.spr, w >= 0 ? [sag(nm(w) + ' verdächtigen', { s: 'verdacht', t: w }), sag('Vertrauen', { s: 'vertrauen', t: w }), sag('Fragen', { s: 'frage', t: w }), sag('„Als Türmerin: Graupelz“', { s: 'wolf', t: w }), sag('„Als Türmerin: harmlos“', { s: 'mensch', t: w })] : [sag('Ich war es nicht', { s: 'unschuld' }), h('span.tipp', 'Tipp auf ein Haus, um über jemanden zu reden')]); c.spr.scrollLeft = 0; }
  if (c.unten) f.scrollTop = f.scrollHeight;
}

/* ---- Karte ---- */
function zeigeKarte(erst) {
  const alt = $('dialog.karte'); if (alt) return; const g = M.g, r = g.r, R1 = R.ROLLEN[r], rudel = g.rudel ? leute(g.rudel) : [];
  const vorn = h('div.vorn', h('span.k-bild', { svg: rollenbild(r) }), h('div.k-text', h('small' + (R1.seite === 'rudel' ? '.boese' : ''), R1.seite === 'rudel' ? 'Du gewinnst mit dem Rudel' : 'Du gewinnst mit dem Dorf'), h('h2', R1.name), h('p', R1.text), rudel.length > 0 && h('p.k-rudel', zeichen('graupelz'), (r === 'zutraeger' ? (rudel.length > 1 ? 'Die Graupelze: ' : 'Der Graupelz: ') : 'Mit dir im Rudel: ') + liste(rudel))));
  const k = h('button.karte3' + (karteOffen && !erst ? '.um' : ''), { 'aria-label': 'Karte umdrehen', an: () => { k.classList.toggle('um'); karteOffen = true; zu.textContent = k.classList.contains('um') ? (d.dataset.erst ? 'Verstanden' : 'Weglegen') : 'Umdrehen'; glocke(k.classList.contains('um') ? 440 : 330, 0, .05, 1); } }, h('div.neige', h('div.dreh', h('div.hinten', { svg: RUECKEN }), vorn)));
  const zu = h('button.knopf.gold', { an: () => { if (!k.classList.contains('um')) { k.click(); return; } d.close(); } }, 'Umdrehen'), d = h('dialog.karte', { 'aria-label': 'Deine Karte' }, k, zu); if (erst && M.o.ph === 'karten') d.dataset.erst = '1';
  d.addEventListener('close', () => { if (d.dataset.erst && karteOffen && M && M.o && M.o.ph === 'karten') tu({ k: 'bereit' }); d.remove(); }); d.addEventListener('click', e => { if (e.target === d && !d.dataset.erst) d.close(); }); document.body.append(d); d.showModal(); zu.focus({ preventScroll: true });
  if (!ruhig()) { /* Karte neigt sich zum Finger oder Zeiger, ein Lichtstreif wandert mit */
    let bild = 0, nx = 0, ny = 0; const neige = () => { bild = 0; k.style.setProperty('--ny', nx.toFixed(2) + 'deg'); k.style.setProperty('--nx', ny.toFixed(2) + 'deg'); k.style.setProperty('--gl', (50 + nx * 5).toFixed(0) + '%'); }, plan = () => { if (!bild) bild = requestAnimationFrame(neige); };
    k.addEventListener('pointermove', e => { const b = k.getBoundingClientRect(); nx = Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1)) * 9; ny = -Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1)) * 7; plan(); }); ['pointerleave', 'pointerup', 'pointercancel'].forEach(t => k.addEventListener(t, () => { nx = ny = 0; plan(); }));
  }
}
const RUECKEN = `<svg viewBox="0 0 300 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="300" height="440" fill="#121a30"/><g fill="none" stroke="#d4af37" stroke-width="1.5"><rect x="16" y="16" width="268" height="408" rx="12"/><circle cx="150" cy="206" r="84" opacity=".5"/><circle cx="150" cy="206" r="104" opacity=".22"/><circle cx="150" cy="206" r="124" opacity=".1"/></g><path d="M150 134v14M126 162q24-26 48 0z" fill="#d4af37" stroke="#d4af37" stroke-width="4"/><path d="M122 162h56v9h-56zM116 254h68v11h-68z" fill="#d4af37"/><path d="M128 171h44l6 83h-56z" fill="#ffe6a3"/><path d="M150 188c13 17 19 30 13 43-4 9-22 9-26 0-6-13 0-26 13-43z" fill="#ee9a30"/><path d="M128 171l-6 83M172 171l6 83M150 171v14M150 240v14" stroke="#8a6a1e" stroke-width="4" fill="none"/><g fill="#f3ebdd">${[[44, 52], [92, 88], [250, 64], [214, 104], [58, 330], [102, 376], [236, 350], [196, 392], [252, 300], [40, 270]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1 + i % 3 * .6}"/>`).join('')}</g></svg>`;

function menue() {
  const o = M.o, ohne = stumm, d = blatt('Laternach', [
    h('div.m-knoepfe', normal('Meine Karte', () => { d.close(); zeigeKarte(false); }), normal('So geht’s', () => { d.close(); regeln(); }), normal(ohne ? 'Ton an' : 'Ton aus', () => { stumm = !stumm; merke('bpd-muted', stumm ? '1' : '0'); d.close(); }), normal(M.host && !M.solo ? 'Raum schließen' : 'Verlassen', () => { d.close(); verlassen(); })),
    M.code && h('p', 'Raum ' + M.code), h('h3', 'Rollen im Dorf'), rollenKurz(o.pl.length), o.v.length > 0 && [h('h3', 'Abstimmungen'), o.v.map(([raus, v, n]) => h('div.verlauf', h('b', 'Tag ' + n + ': ' + (raus >= 0 ? nm(raus) + ', ' + R.ROLLEN[o.pl[raus].r].name : 'niemand')), stimmzettel(v))).reverse()]]);
}

/* ---- Ende ---- */
function ende(m, neu) {
  const r = spielRefs, o = m.o, ich = o.pl[m.platz], dorf = o.s === 'dorf', sieg = R.ROLLEN[ich.r].seite === o.s; haeuser(m);
  if (neu) {
    document.querySelectorAll('dialog').forEach(d => d.close()); const schon = 'rn-gewertet'; let tat = ''; try { tat = sessionStorage.getItem(schon); sessionStorage.setItem(schon, String(o.id)); } catch (e) {} if (tat !== String(o.id)) { try { Arcade.finish('rudelnacht', m.punkte || 0); } catch (e) {} }
    document.body.classList.remove('geist'); r.key = 'ende';
  }
  const y = r.feld.scrollTop, a = o.a, w = o.pl.map((q, i) => i).sort((p, q) => (R.ROLLEN[o.pl[q].r].seite === 'rudel') - (R.ROLLEN[o.pl[p].r].seite === 'rudel') || o.pl[q].l - o.pl[p].l);
  (neu ? setze : gleiche)(r.feld, h('div.e-kopf', h('small', sieg ? 'Gewonnen' : 'Verloren'), h('h2', dorf ? 'Das Dorf bleibt hell.' : 'Das Rudel hat Laternach.'), h('p', o.g + (m.punkte ? ' Du bekommst ' + m.punkte + ' Punkte.' : ''))),
    h('div.reihe-k', m.host ? [gold('Noch eine Partie', () => raum.start()), normal(m.solo ? 'Anderes Dorf' : 'Zum Warteraum', () => raum.lobby())] : h('p.klein', 'Wer den Raum führt, kann direkt noch eine Partie starten.'), !m.host && normal('Verlassen', verlassen)),
    h('ul.e-liste', w.map(i => { const q = o.pl[i]; return h('li' + (q.l ? '' : '.tot'), h('span.r-bild', { svg: rollenbild(q.r) }), h('div', h('b', q.n + (i === m.platz ? ' (du)' : '')), h('span' + (R.ROLLEN[q.r].seite === 'rudel' ? '.boese' : ''), R.ROLLEN[q.r].name)), h('small', q.l ? 'Licht an' : { rudel: 'Nacht ' + q.t, gift: 'Gift, Nacht ' + q.t, tor: 'Tor, Tag ' + q.t }[q.w])); })),
    a && h('p.klein', 'Beste Nase: ' + nm(a[0]) + '. ' + a[1] + ' von ' + a[2] + ' Ahnungen waren richtig.'), m.host && h('button.textknopf', { an: verlassen }, m.solo ? 'Zum Start' : 'Raum schließen')); r.feld.scrollTop = neu ? 0 : y;
}

/* ---- Los ---- */
addEventListener('beforeunload', e => { if (raum && M && M.host && !M.solo && M.o && M.o.ph !== 'ende') { e.preventDefault(); } });
if (window.visualViewport) { const vv = visualViewport, f = () => document.documentElement.style.setProperty('--vh', vv.height + 'px'); vv.addEventListener('resize', f); f(); }
(async () => {
  const q = new URLSearchParams(location.search), code = (q.get('room') || '').toUpperCase(), stand = Raum.hostStand(), zurueck = Raum.codeOk(code) && await Raum.kannZurueck(code);
  document.body.dataset.zeit = 'nacht';
  if (stand && !code && (stand.S || !stand.solo)) { await macheAuf(stand.solo, stand); return; } // Raumgerät neu geladen: dort weitermachen, wo es war
  if (zurueck) { trete(code); return; }
  if (Raum.codeOk(code)) beitritt(code); else start();
  try { if (window.LuxAds && LuxAds.gate) await LuxAds.gate(); } catch (e) {}
  if (q.has('los') && !code) { await macheAuf(true); if (raum) raum.start(); }
})();
