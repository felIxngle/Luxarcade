/* Rudelnacht – Regelwerk. Läuft nur auf dem Gerät, das den Raum führt. Kein DOM, kein Netz, keine Uhr:
   Zeit (ms) und Zufall kommen von außen, damit sich ganze Partien ohne Browser durchrechnen lassen.
   Spieler heißen hier „Platz“ (0 … n-1). Nach außen gehen nur zwei Ansichten:
     offen(S, now)      – was alle wissen dürfen
     geheim(S, platz)   – was nur dieser Platz wissen darf
   Alles andere (Rollen, Nachtwahl) bleibt in S. Auch die Bots bekommen nur diese beiden Ansichten. */

export const NAECHTE = 12; // zwölf Rauhnächte: danach ist das Lampenöl leer, und das Rudel gewinnt
export const MIN = 4, MAX = 12;

/* seite: 'dorf' | 'rudel'. Der Zuträger ist ein Mensch, gewinnt aber mit dem Rudel. */
export const ROLLEN = {
  graupelz: { name: 'Graupelz', seite: 'rudel', kurz: 'Löscht nachts mit dem Rudel ein Licht.', text: 'Am Tag wohnst du im Dorf wie alle. Nachts wählst du mit deinem Rudel ein Haus, in dem das Licht ausgeht.' },
  zutraeger: { name: 'Zuträger', seite: 'rudel', kurz: 'Mensch, hält aber zum Rudel.', text: 'Du bist ein Mensch und hältst trotzdem zum Rudel. Du weißt, wer die Graupelze sind. Sie wissen nichts von dir.' },
  tuermerin: { name: 'Türmerin', seite: 'dorf', kurz: 'Sieht jede Nacht in ein Haus.', text: 'Von deinem Turm siehst du jede Nacht in ein Haus und erfährst sofort, ob dort ein Graupelz wohnt.' },
  wache: { name: 'Laternenwache', seite: 'dorf', kurz: 'Schützt jede Nacht ein Haus.', text: 'Du stellst deine Laterne jede Nacht vor ein Haus. Dort kommt kein Graupelz hinein. Zweimal nacheinander dasselbe Haus geht nicht.' },
  apotheke: { name: 'Apothekerin', seite: 'dorf', kurz: 'Ein Gegengift, ein Gift.', text: 'Du siehst, wen das Rudel heute Nacht holt. Einmal im Spiel kannst du retten, einmal vergiften.' },
  dorf: { name: 'Dorfbewohner', seite: 'dorf', kurz: 'Hört zu, zählt mit, stimmt ab.', text: 'Du hast keine Gabe, nur deinen Verstand. Hör zu, merk dir die Stimmen und finde die Graupelze am Tag.' }
};

/* Rollen nach Dorfgröße, ausgewogen per Simulation */
const TAFEL = {
  4: ['graupelz', 'tuermerin'],
  5: ['graupelz', 'zutraeger', 'tuermerin'],
  6: ['graupelz', 'zutraeger', 'tuermerin', 'wache'],
  7: ['graupelz', 'graupelz', 'tuermerin', 'wache', 'apotheke'],
  8: ['graupelz', 'graupelz', 'zutraeger', 'tuermerin', 'wache', 'apotheke'],
  9: ['graupelz', 'graupelz', 'zutraeger', 'tuermerin', 'wache', 'apotheke'],
  10: ['graupelz', 'graupelz', 'zutraeger', 'tuermerin', 'wache', 'apotheke'],
  11: ['graupelz', 'graupelz', 'graupelz', 'tuermerin', 'wache', 'apotheke'],
  12: ['graupelz', 'graupelz', 'graupelz', 'zutraeger', 'tuermerin', 'wache', 'apotheke']
};
export function verteilung(n) { const r = (TAFEL[n] || []).slice(); while (r.length < n) r.push('dorf'); return r; }
export function zaehle(n) { const z = {}; for (const r of verteilung(n)) z[r] = (z[r] || 0) + 1; return z; }

export const TAGZEITEN = [60, 90, 120, 180];
export const STANDARD = { tag: 90, geister: true };
export const okCfg = c => !!c && typeof c === 'object' && TAGZEITEN.includes(c.tag) && typeof c.geister === 'boolean';

const DAUER = { karten: 30e3, nacht: 40e3, morgen: 9e3, wahl: 35e3, urteil: 11e3 };
const NACHT_MIN = 9e3, RUDEL_FRIST = 12e3;
const TEXT_MAX = 140;

/* Sprüche. {T} = gemeinter Mensch, {X} = zweiter Name. Bots benutzen dieselben Bausteine wie die Knöpfe. */
export const SPRUECHE = {
  verdacht: ['{T} kommt mir nicht geheuer vor.', 'Ich habe {T} im Auge.', '{T} war heute Nacht noch spät draußen. Komisch, oder?', '{T} redet viel und sagt wenig.', 'Mein Bauch sagt: {T}.', 'Frag mal jemand {T}, woher der Schnee an den Stiefeln kommt.', 'Ich würde {T} vor das Tor schicken.'],
  still: ['{T} ist auffällig still.', 'Von {T} habe ich heute noch nichts gehört.', '{T} sagt nichts. Warum eigentlich?'],
  irrte: ['{T} wollte {X} loswerden, und {X} war unschuldig.', 'Wer hat gegen {X} gestimmt? {T} war dabei.'],
  schonte: ['{T} hat nicht gegen {X} gestimmt. Jetzt wissen wir, warum.', 'Als es um {X} ging, hat {T} sich herausgehalten.'],
  vertrauen: ['{T} glaube ich.', 'Für {T} lege ich die Hand ins Feuer.', '{T} ist sauber, da bin ich ziemlich sicher.'],
  unschuld: ['Ich war es nicht.', 'Ich habe geschlafen wie ein Stein.', 'Ich? Ich habe doch nicht mal einen Hund.', 'Ihr verschwendet eure Stimme an mich.'],
  frage: ['{T}, was sagst du dazu?', '{T}, wo warst du heute Nacht?'],
  wolf: ['Ich bin die Türmerin. {T} ist ein Graupelz.'],
  mensch: ['Ich bin die Türmerin. {T} ist kein Graupelz.']
};
export const KNOPF_SPRUECHE = ['verdacht', 'vertrauen', 'frage', 'unschuld', 'wolf', 'mensch'];
const MIT_ZIEL = { verdacht: 1, still: 1, irrte: 1, schonte: 1, vertrauen: 1, frage: 1, wolf: 1, mensch: 1 };

export const saubererText = v => String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, TEXT_MAX);

const mische = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const waehle = (a, rnd) => a[Math.floor(rnd() * a.length)];

export function neuesSpiel(spieler, cfg, now, rnd) {
  const n = spieler.length; if (n < MIN || n > MAX) throw new Error('Spielerzahl');
  const rollen = mische(verteilung(n), rnd);
  const S = {
    rnd, id: Math.floor(rnd() * 1e9), cfg: okCfg(cfg) ? { tag: cfg.tag, geister: cfg.geister } : { ...STANDARD }, v: 0,
    pl: spieler.map((p, i) => ({ name: p.name, bot: !!p.bot, rolle: rollen[i], lebt: true, wie: '', tag: 0 })),
    phase: 'karten', nacht: 0, bis: now + DAUER.karten, seit: now, dauer: DAUER.karten,
    bereit: new Set(), N: null, stimmen: {}, verlauf: [], morgen: null, urteil: null, sieger: '', grund: '',
    traenke: { heil: 1, gift: 1 }, gesehen: {}, letzteWache: -1, ahnung: {}, chat: [], chatNr: 0, zuletzt: {}, treffer: {}
  };
  sys(S, 'Die Rauhnächte beginnen. In jedem Haus brennt Licht.');
  return S;
}

export const lebende = S => S.pl.map((_, i) => i).filter(i => S.pl[i].lebt);
const rudel = S => lebende(S).filter(i => S.pl[i].rolle === 'graupelz');
const mit = (S, rolle) => lebende(S).find(i => S.pl[i].rolle === rolle);
const lebt = (S, t) => Number.isInteger(t) && t >= 0 && t < S.pl.length && S.pl[t].lebt;

function eintrag(S, e) { e.i = ++S.chatNr; e.n = S.nacht; S.chat.push(e); if (S.chat.length > 400) S.chat.shift(); S.v++; return e; }
const sys = (S, x) => eintrag(S, { k: 'sys', p: -1, x });

function gehe(S, phase, now, dauer) { S.phase = phase; S.seit = now; S.dauer = dauer; S.bis = now + dauer; S.bereit = new Set(); S.v++; }

function starteNacht(S, now) {
  S.nacht++; S.morgen = null; S.urteil = null;
  S.N = { ruhe: S.nacht === 1, wahl: {}, opfer: null, fest: false, blick: null, schutz: null, trank: null, fertig: new Set() };
  gehe(S, 'nacht', now, S.nacht === 1 ? 30e3 : DAUER.nacht);
}
/* Rudel legt sich fest: Mehrheit, bei Gleichstand Los. Ohne Wahl entscheidet der Zufall, damit die Partie weitergeht. */
function legeFest(S, zwang) {
  const N = S.N; if (N.fest || N.ruhe) return; const w = rudel(S), z = {};
  for (const i of w) { const t = N.wahl[i]; if (t !== undefined && lebt(S, t)) z[t] = (z[t] || 0) + 1; }
  const einig = Object.keys(z).length === 1 && w.every(i => N.wahl[i] !== undefined);
  if (!einig && !zwang) return;
  const max = Math.max(0, ...Object.values(z)), beste = max ? Object.keys(z).filter(k => z[k] === max).map(Number) : lebende(S).filter(i => S.pl[i].rolle !== 'graupelz');
  N.opfer = waehle(beste, S.rnd); N.fest = true; for (const i of w) N.fertig.add(i); S.v++;
}
/* Wer muss diese Nacht noch? Alle tippen etwas an, damit Nichtstun niemanden verrät. */
const offenNacht = S => lebende(S).filter(i => !S.N.fertig.has(i));

function loesche(S, i, wie) { const p = S.pl[i]; if (!p.lebt) return; p.lebt = false; p.wie = wie; p.tag = S.nacht; }
function pruefe(S, now) {
  const w = rudel(S).length, alle = lebende(S).length;
  let s = '', g = '';
  if (!w) { s = 'dorf'; g = 'Kein Graupelz ist mehr im Dorf.'; }
  else if (w >= alle - w) { s = 'rudel'; g = 'Das Rudel ist nicht mehr zu überstimmen.'; }
  else if (S.nacht >= NAECHTE && S.phase === 'urteil') { s = 'rudel'; g = 'Nach zwölf Nächten ist das Lampenöl leer.'; }
  if (!s) return false;
  S.sieger = s; S.grund = g; S.N = null; gehe(S, 'ende', now, 0); S.bis = Infinity; return true;
}

function beendeNacht(S, now) {
  const N = S.N; legeFest(S, true); const tote = [];
  if (N.opfer !== null) {
    const geschuetzt = N.schutz === N.opfer, geheilt = N.trank && N.trank.art === 'heil';
    if (!geschuetzt && !geheilt) tote.push([N.opfer, 'rudel']);
  }
  if (N.trank && N.trank.art === 'gift' && !tote.some(t => t[0] === N.trank.ziel)) tote.push([N.trank.ziel, 'gift']);
  S.letzteWache = N.schutz === null ? -1 : N.schutz;
  for (const [i, wie] of tote) loesche(S, i, wie);
  S.morgen = { tote: tote.map(t => t[0]), ruhe: N.ruhe };
  gehe(S, 'morgen', now, tote.length > 1 ? DAUER.morgen + 3000 : DAUER.morgen);
  if (N.ruhe) sys(S, 'Die erste Nacht bleibt ruhig. Aber im Schnee sind Spuren.');
  else if (!tote.length) sys(S, 'Alle Lichter brennen noch.');
  else for (const [i, wie] of tote) sys(S, wie === 'gift' ? `Bei ${S.pl[i].name} ist das Licht aus. Es riecht nach Bittermandel. Rolle: ${ROLLEN[S.pl[i].rolle].name}.` : `Bei ${S.pl[i].name} ist das Licht aus. Rolle: ${ROLLEN[S.pl[i].rolle].name}.`);
}
function beendeWahl(S, now) {
  const n = S.pl.length, v = Array.from({ length: n }, (_, i) => S.pl[i].lebt ? (S.stimmen[i] === undefined ? -1 : S.stimmen[i]) : -2), z = {};
  let keiner = 0; v.forEach(t => { if (t >= 0) z[t] = (z[t] || 0) + 1; else if (t === -1) keiner++; });
  const max = Math.max(0, ...Object.values(z)), top = Object.keys(z).filter(k => z[k] === max).map(Number);
  const raus = max > 0 && top.length === 1 && max > keiner ? top[0] : -1;
  const grund = raus >= 0 ? '' : max > 0 && top.length > 1 && max > keiner ? 'gleich' : 'keiner';
  S.verlauf.push([raus, v, S.nacht]); S.urteil = { raus, v, grund };
  if (raus >= 0) loesche(S, raus, 'tor');
  gehe(S, 'urteil', now, DAUER.urteil);
  sys(S, raus >= 0 ? `Das Dorf schickt ${S.pl[raus].name} vor das Tor. Rolle: ${ROLLEN[S.pl[raus].rolle].name}.` : grund === 'gleich' ? 'Gleichstand. Das Tor bleibt zu.' : 'Die meisten enthalten sich. Das Tor bleibt zu.');
}

/* Uhr weiterstellen. Rückgabe true, wenn sich etwas geändert hat. */
export function tick(S, now) {
  const v0 = S.v, menschen = lebende(S).filter(i => !S.pl[i].bot), rest = S.bis - now, um = rest <= 0;
  if (S.phase === 'karten') { if (um || (now - S.seit > 1500 && S.pl.every((p, i) => p.bot || S.bereit.has(i)))) starteNacht(S, now); }
  else if (S.phase === 'nacht') {
    if (!S.N.fest && !S.N.ruhe) legeFest(S, rest <= RUDEL_FRIST);
    if (um || (now - S.seit >= NACHT_MIN && !offenNacht(S).length)) beendeNacht(S, now);
  }
  else if (S.phase === 'morgen') { if (um && !pruefe(S, now)) { S.stimmen = {}; gehe(S, 'tag', now, S.cfg.tag * 1000); } }
  else if (S.phase === 'tag') { const ja = menschen.filter(i => S.bereit.has(i)).length; if (um || (menschen.length ? ja * 2 > menschen.length : now - S.seit > 26e3)) { S.stimmen = {}; gehe(S, 'wahl', now, DAUER.wahl); } }
  else if (S.phase === 'wahl') { if (um || (now - S.seit > 2500 && lebende(S).every(i => S.stimmen[i] !== undefined))) beendeWahl(S, now); }
  else if (S.phase === 'urteil') { if (um && !pruefe(S, now)) starteNacht(S, now); }
  return S.v !== v0;
}

/* Eine Eingabe von Platz p. Alles wird geprüft; Unpassendes ändert nichts und liefert false. */
export function handle(S, p, a, now) {
  if (!Number.isInteger(p) || !S.pl[p] || !a || typeof a !== 'object') return false;
  const ich = S.pl[p], k = a.k, t = a.t;
  if (k === 'text' || k === 'spruch') return rede(S, p, a, now);
  if (S.phase === 'karten' && k === 'bereit') { if (S.bereit.has(p)) return false; S.bereit.add(p); S.v++; return true; }
  if (!ich.lebt) return false;
  if (S.phase === 'nacht') return nachtzug(S, p, a);
  if (S.phase === 'tag' && k === 'bereit') { if (S.bereit.has(p)) S.bereit.delete(p); else S.bereit.add(p); S.v++; return true; }
  if (S.phase === 'wahl' && k === 'stimme') {
    if (S.stimmen[p] !== undefined || !(t === -1 || (lebt(S, t) && t !== p))) return false;
    S.stimmen[p] = t; S.v++; return true;
  }
  return false;
}
function nachtzug(S, p, a) {
  const N = S.N, r = S.pl[p].rolle, t = a.t, fertig = () => { N.fertig.add(p); S.v++; return true; };
  if (N.fertig.has(p)) return false;
  if (a.k === 'trank') {
    if (r !== 'apotheke' || N.ruhe) return false;
    if (a.art === 'nichts') return fertig();
    if (a.art === 'heil') { if (!S.traenke.heil || !N.fest || N.opfer === null) return false; S.traenke.heil = 0; N.trank = { art: 'heil', ziel: N.opfer }; return fertig(); }
    if (a.art === 'gift') { if (!S.traenke.gift || !lebt(S, t) || t === p) return false; S.traenke.gift = 0; N.trank = { art: 'gift', ziel: t }; return fertig(); }
    return false;
  }
  if (a.k !== 'ziel' || !lebt(S, t)) return false;
  if (r === 'graupelz' && !N.ruhe) { if (N.fest || S.pl[t].rolle === 'graupelz') return false; N.wahl[p] = t; S.v++; legeFest(S, false); return true; }
  if (r === 'tuermerin') { if (t === p) return false; N.blick = t; S.gesehen[t] = S.pl[t].rolle === 'graupelz' ? 1 : 0; return fertig(); }
  if (r === 'wache' && !N.ruhe) { if (t === S.letzteWache) return false; N.schutz = t; return fertig(); }
  if (r === 'apotheke' && !N.ruhe) return false;
  /* Alle anderen (und in der ruhigen ersten Nacht fast alle): eine Ahnung, ohne Wirkung. Zählt nur für die Auswertung am Ende. */
  if (t === p) return false;
  N.ahn = N.ahn || {}; N.ahn[p] = t; (S.ahnung[p] = S.ahnung[p] || []).push(t); return fertig();
}
function rede(S, p, a, now) {
  const tot = !S.pl[p].lebt, ende = S.phase === 'ende';
  if (!tot && !ende && S.phase !== 'tag' && S.phase !== 'wahl') return false;
  const z = S.zuletzt[p] || (S.zuletzt[p] = []); while (z.length && now - z[0] > 10e3) z.shift();
  if (z.length >= 5 || (z.length && now - z[z.length - 1] < 500)) return false; // höchstens fünf Meldungen in zehn Sekunden
  let e;
  if (a.k === 'text') { const x = saubererText(a.x); if (!x) return false; e = { k: 'text', p, x }; }
  else {
    const L = Object.hasOwn(SPRUECHE, a.s) ? SPRUECHE[a.s] : null; if (!L || tot || ende) return false;
    if (MIT_ZIEL[a.s] && (!lebt(S, a.t) || a.t === p)) return false;
    if ((a.s === 'irrte' || a.s === 'schonte') && !(Number.isInteger(a.u) && S.pl[a.u])) return false;
    const kurz = S.chat.slice(-8).map(e => e.f), frei = L.map((_, i) => i).filter(i => !kurz.includes(a.s + i)), f = waehle(frei.length ? frei : L.map((_, i) => i), S.rnd); // nicht dreimal derselbe Satz hintereinander
    const x = L[f].replaceAll('{T}', () => MIT_ZIEL[a.s] ? S.pl[a.t].name : '').replaceAll('{X}', () => S.pl[a.u] ? S.pl[a.u].name : '');
    e = { k: 'spruch', p, x, f: a.s + f, s: a.s, t: MIT_ZIEL[a.s] ? a.t : -1 };
  }
  z.push(now); if (tot && !ende) e.g = 1; // Geister hören nur Geister
  eintrag(S, e); return true;
}

/* ---- Ansichten ---- */
export function offen(S, now) {
  const ende = S.phase === 'ende';
  const o = { id: S.id, ph: S.phase, n: S.nacht, rest: ende ? 0 : Math.max(0, Math.round(S.bis - now)), dauer: S.dauer, cfg: S.cfg,
    pl: S.pl.map(p => { const q = { n: p.name, b: p.bot ? 1 : 0, l: p.lebt ? 1 : 0 }; if (!p.lebt) { q.w = p.wie; q.t = p.tag; } if (!p.lebt || ende) q.r = p.rolle; return q; }), v: S.verlauf };
  if (S.phase === 'karten' || S.phase === 'tag') o.ok = [...S.bereit];
  if (S.phase === 'wahl') o.ab = Object.keys(S.stimmen).map(Number);
  if (S.phase === 'morgen') o.m = S.morgen;
  if (S.phase === 'urteil') o.u = S.urteil;
  if (ende) { o.s = S.sieger; o.g = S.grund; o.a = nase(S); }
  return o;
}
/* Beste Nase: wer mit seinen nächtlichen Ahnungen am häufigsten richtig lag */
function nase(S) { let b = null; for (const p in S.ahnung) { if (ROLLEN[S.pl[p].rolle].seite !== 'dorf') continue; const l = S.ahnung[p], r = l.filter(t => S.pl[t].rolle === 'graupelz').length; if (r > 0 && (!b || r / l.length > b[1] / b[2] || (r / l.length === b[1] / b[2] && r > b[1]))) b = [+p, r, l.length]; } return b; }

export function geheim(S, p) {
  const ich = S.pl[p], g = { r: ich.rolle }, N = S.N, nacht = S.phase === 'nacht' && N && ich.lebt;
  if (ich.rolle === 'graupelz' || ich.rolle === 'zutraeger') g.rudel = S.pl.map((q, i) => q.rolle === 'graupelz' ? i : -1).filter(i => i >= 0);
  if (ich.rolle === 'tuermerin') g.seh = S.gesehen;
  if (ich.rolle === 'apotheke') g.tr = [S.traenke.heil, S.traenke.gift];
  if (ich.rolle === 'wache') g.lw = S.phase === 'nacht' ? S.letzteWache : -1;
  if (nacht) {
    g.f = N.fertig.has(p) ? 1 : 0; g.ruhe = N.ruhe ? 1 : 0;
    if (ich.rolle === 'graupelz' && !N.ruhe) { g.wahl = N.wahl; g.fest = N.fest ? N.opfer : -1; }
    else if (ich.rolle === 'apotheke' && !N.ruhe) { g.opfer = N.fest ? N.opfer : -1; if (N.trank) g.z = N.trank.ziel; if (N.trank) g.art = N.trank.art; }
    else if (ich.rolle === 'tuermerin' && N.blick !== null) g.z = N.blick;
    else if (ich.rolle === 'wache' && N.schutz !== null) g.z = N.schutz;
    else if (N.ahn && N.ahn[p] !== undefined) g.z = N.ahn[p];
  }
  if (S.phase === 'wahl' && S.stimmen[p] !== undefined) g.st = S.stimmen[p];
  if (!ich.lebt && S.cfg.geister && S.phase !== 'ende') g.alle = S.pl.map(q => q.rolle);
  return g;
}
/* Meldungen ab Nummer „ab“, die dieser Platz lesen darf */
export const meldungen = (S, p, ab) => S.chat.filter(e => e.i > ab && (!e.g || (S.pl[p] && !S.pl[p].lebt) || S.phase === 'ende'));

export function punkte(S, p) {
  if (S.phase !== 'ende') return 0; const ich = S.pl[p]; if (ROLLEN[ich.rolle].seite !== S.sieger) return 0;
  return 40 + S.pl.length * 5 + (ich.lebt ? 25 : 0) + (S.sieger === 'rudel' ? 15 : 0);
}
