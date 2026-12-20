/* Automatische Tests für die Meme-Fabrik (Engine und Bildvorlagen): node --test meme/test/ */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const E = require('../engine.js'), A = require('../scenes.js');

const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pl = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Spieler ' + i, bot: false }));
const start = (n, cfg, seed) => { const r = seeded(seed || 1); return { s: E.init(pl(n), cfg || E.defCfg(), 0, r, A.count), r }; };
const writeAll = (s, r, now) => s.order.forEach((id, i) => assert.ok(E.act(s, id, { k: 'cap', a: 'Oben ' + i, b: 'Unten ' + i }, now, r).ok));

test('Vorlagen: genug eigene Szenen, jede mit Namen, Emojis und Bot-Sprüchen', () => {
  assert.ok(A.count >= 40, 'nur ' + A.count);
  A.scenes.forEach((sc, i) => {
    assert.ok(sc.n && Array.isArray(sc.bg) && sc.bg.length === 2, 'Szene ' + i);
    assert.ok(sc.L ? !!sc.lab : sc.e.length >= 1 && sc.e.every(e => typeof e[0] === 'string' && e[1] >= 0 && e[1] <= 1 && e[2] >= 0 && e[2] <= 1), 'Emojis ' + i);
    assert.ok(sc.c.length >= 2 && sc.c.every(c => c.length === (sc.slots || 2) && c.every(t => typeof t === 'string' && t.length <= E.MAXLEN)), 'Bot-Sprüche ' + i);
    assert.equal(A.slots(i), sc.slots || 2); assert.equal(A.labels(i).length, A.slots(i)); assert.equal(A.holders(i).length, A.slots(i));
  });
  const r = seeded(3); for (let i = 0; i < 400; i++) { const t = i % A.count, c = A.botCaption(t, r); assert.ok(c.a.length <= E.MAXLEN && c.b.length <= E.MAXLEN); if (A.slots(t) > 2) assert.ok(c.c, 'Feld c fehlt bei Vorlage ' + t); if (A.slots(t) > 3) assert.ok(c.d, 'Feld d fehlt'); }
});

test('Start: jeder bekommt ein eigenes Bild, Einstellungen werden geprüft', () => {
  const { s } = start(6);
  assert.equal(s.phase, 'write'); assert.equal(s.round, 1); assert.equal(s.rounds, 3);
  assert.equal(new Set(Object.values(s.tpl)).size, 6, 'Bilder doppelt vergeben');
  assert.equal(E.okCfg({ rounds: 3, time: 90 }), true);
  assert.equal(E.okCfg({ rounds: 9, time: 90 }), false);
  assert.equal(E.okCfg({ rounds: 3, time: 90, x: 1 }), false);
  const bad = E.init(pl(2), { rounds: 99 }, 0, seeded(2), A.count); assert.deepEqual(bad.cfg, E.defCfg());
});

test('Sprüche: werden gesäubert und gekürzt, leere Abgabe zählt nicht', () => {
  const { s, r } = start(3);
  assert.equal(E.act(s, 'p0', { k: 'cap', a: '   ', b: '' }, 0, r).ok, false);
  assert.ok(E.act(s, 'p0', { k: 'cap', a: 'Hallo\n\u0000 Welt  ', b: 'x'.repeat(200) }, 0, r).ok);
  assert.deepEqual(s.caps.p0, { a: 'Hallo Welt', b: 'x'.repeat(E.MAXLEN) });
  assert.equal(E.act(s, 'p0', { k: 'cap', a: 'nochmal', b: '' }, 0, r).ok, false, 'doppelte Abgabe');
  assert.ok(E.act(s, 'p0', { k: 'edit' }, 0, r).ok); assert.equal(s.done.p0, false);
  assert.equal(E.act(s, 'fremd', { k: 'cap', a: 'x', b: '' }, 0, r).ok, false, 'Unbekannter Spieler');
});

test('Neu würfeln: höchstens zweimal, anderes Bild, Duplikate (gleiche Aktionsnummer) zählen nicht', () => {
  const { s, r } = start(3);
  const t0 = s.tpl.p0;
  assert.ok(E.act(s, 'p0', { k: 'roll', q: 5 }, 0, r).ok); assert.notEqual(s.tpl.p0, t0);
  assert.equal(E.act(s, 'p0', { k: 'roll', q: 5 }, 0, r).ok, false, 'Wiederholung');
  assert.ok(E.act(s, 'p0', { k: 'roll', q: 6 }, 0, r).ok);
  assert.equal(E.act(s, 'p0', { k: 'roll', q: 7 }, 0, r).ok, false, 'dritter Wurf');
  assert.equal(new Set(Object.values(s.tpl)).size, 3, 'Bild kollidiert mit Mitspieler');
});

test('Ablauf: alle fertig → Bewertung, eigenes Meme nicht bewertbar, Punkte = 10 je Stern', () => {
  const { s, r } = start(3, { rounds: 1, time: 60 });
  writeAll(s, r, 0);
  assert.equal(s.phase, 'rate'); assert.equal(s.memes.length, 3);
  const m = s.memes[0], others = s.order.filter(id => id !== m.by);
  assert.equal(E.act(s, m.by, { k: 'vote', i: 0, v: 5 }, 0, r).ok, false, 'eigenes Meme');
  assert.equal(E.act(s, others[0], { k: 'vote', i: 1, v: 5 }, 0, r).ok, false, 'falscher Index');
  assert.equal(E.act(s, others[0], { k: 'vote', i: 0, v: 6 }, 0, r).ok, false, 'zu viele Sterne');
  assert.equal(E.act(s, others[0], { k: 'vote', i: 0, v: 2.5 }, 0, r).ok, false, 'keine ganze Zahl');
  assert.ok(E.act(s, others[0], { k: 'vote', i: 0, v: 5 }, 0, r).ok);
  assert.equal(E.act(s, others[0], { k: 'vote', i: 0, v: 1 }, 0, r).ok, false, 'doppelt');
  assert.ok(E.act(s, others[1], { k: 'vote', i: 0, v: 3 }, 0, r).ok);
  assert.equal(s.phase, 'reveal', 'alle haben bewertet');
  assert.equal(s.score[m.by], 80);
});

test('Zeitablauf: ohne Abgabe kein Meme, ohne Stimmen 0 Punkte, Runden laufen bis zum Ende', () => {
  const { s, r } = start(3, { rounds: 2, time: 45 });
  assert.ok(E.act(s, 'p1', { k: 'cap', a: 'nur ich', b: '' }, 0, r).ok);
  assert.equal(E.tick(s, 45000, new Set(), r), false, 'Kulanzzeit für automatische Abgaben');
  assert.ok(E.tick(s, 45000 + E.GRACE_MS, new Set(), r));
  assert.equal(s.phase, 'rate'); assert.equal(s.memes.length, 1);
  let t = 45000 + E.GRACE_MS;
  t += E.RATE_MS; E.tick(s, t, new Set(), r); assert.equal(s.phase, 'reveal'); assert.equal(s.memes[0].pts, 0);
  t += E.REVEAL_MS; E.tick(s, t, new Set(), r); assert.equal(s.phase, 'board');
  t += E.BOARD_MS; E.tick(s, t, new Set(), r); assert.equal(s.phase, 'write'); assert.equal(s.round, 2);
  t += 45000 + E.GRACE_MS; E.tick(s, t, new Set(), r); assert.equal(s.phase, 'board', 'niemand hat geschrieben → direkt Zwischenstand');
  t += E.BOARD_MS; E.tick(s, t, new Set(), r); assert.equal(s.phase, 'done');
  const res = E.result(s); assert.ok(res && Array.isArray(res.winners) && res.lines.length === 3);
});

test('Meme der Runde: bester Schnitt bekommt 30 Bonus', () => {
  const { s, r } = start(3, { rounds: 1, time: 60 });
  writeAll(s, r, 0);
  const want = { p0: 2, p1: 5, p2: 3 }; let t = 0;
  while (s.phase === 'rate' || s.phase === 'reveal') {
    if (s.phase === 'rate') { const m = s.memes[s.vi]; s.order.filter(id => id !== m.by).forEach(id => E.act(s, id, { k: 'vote', i: s.vi, v: want[m.by] }, t, r)); }
    else { t += E.REVEAL_MS; E.tick(s, t, new Set(), r); }
  }
  assert.equal(s.phase, 'board');
  assert.equal(s.score.p1, 5 * 2 * E.STAR_PTS + E.BEST_PTS);
  assert.equal(s.score.p0, 2 * 2 * E.STAR_PTS);
  assert.ok(s.hist.find(h => h.by === 'p1').best);
});

test('Bots: schreiben und bewerten selbst, eine ganze Partie läuft durch', () => {
  const { s, r } = start(4, { rounds: 2, time: 45 });
  const bots = new Set(['p1', 'p2', 'p3']);
  let t = 0, guard = 0;
  while (s.phase !== 'done' && guard++ < 5000) {
    if (s.phase === 'write' && !s.done.p0) E.act(s, 'p0', { k: 'cap', a: 'Mensch', b: 'hier' }, t, r);
    if (s.phase === 'rate') { const m = s.memes[s.vi]; if (m.by !== 'p0') E.act(s, 'p0', { k: 'vote', i: s.vi, v: 4 }, t, r); }
    t += 250; E.tick(s, t, bots, r, A.botCaption);
  }
  assert.equal(s.phase, 'done');
  assert.equal(s.hist.length, 8, 'vier Memes je Runde');
  assert.ok(s.hist.filter(h => h.by !== 'p0').every(h => h.a || h.b));
  assert.ok(t < 2 * (45000 + 8 * (E.RATE_MS + E.REVEAL_MS) + E.BOARD_MS), 'Bots warten nicht bis zum Ablauf');
});

test('Öffentlicher Stand: keine Sprüche beim Schreiben, kein Autor und keine Einzelstimmen beim Bewerten', () => {
  const { s, r } = start(3, { rounds: 1, time: 60 });
  E.act(s, 'p0', { k: 'cap', a: 'GEHEIM', b: 'TEXT' }, 0, r);
  let v = E.publicState(s, 1000);
  assert.ok(!JSON.stringify(v).includes('GEHEIM')); assert.equal(v.done.p0, true); assert.equal(v.left, 59000);
  E.act(s, 'p1', { k: 'cap', a: 'b', b: '' }, 0, r); E.act(s, 'p2', { k: 'cap', a: 'c', b: '' }, 0, r);
  const m = s.memes[0], voter = s.order.find(id => id !== m.by);
  E.act(s, voter, { k: 'vote', i: 0, v: 4 }, 0, r);
  v = E.publicState(s, 0);
  assert.equal(v.cur.by, null); assert.deepEqual(v.cur.voted, [voter]);
  assert.ok(!('votes' in v.cur) && !('caps' in v) && !('bt' in v) && !('memes' in v));
  assert.ok(JSON.stringify(v).length < 30000);
});

test('Größe: 10 Spieler × 5 Runden mit langen Sprüchen passen in eine Nachricht', () => {
  const { s, r } = start(10, { rounds: 5, time: 45 });
  let t = 0;
  while (s.phase !== 'done') {
    if (s.phase === 'write') s.order.forEach(id => E.act(s, id, { k: 'cap', a: 'Ä'.repeat(80), b: 'ß'.repeat(80) }, t, r));
    else if (s.phase === 'rate') { const m = s.memes[s.vi]; s.order.filter(id => id !== m.by).forEach(id => E.act(s, id, { k: 'vote', i: s.vi, v: 3 }, t, r)); }
    else { t += 10000; E.tick(s, t, new Set(), r); }
  }
  const v = E.publicState(s, t);
  assert.equal(v.hist.length, 50);
  assert.ok(JSON.stringify({ t: 'state', s: v, players: pl(10) }).length < 20000, 'zu groß: ' + JSON.stringify(v).length);
});

test('Rejoin: neue Verbindungs-ID übernimmt Bild, Spruch, Stimmen und Punkte', () => {
  const { s, r } = start(3, { rounds: 1, time: 60 });
  const t = s.tpl.p1; s.score.p1 = 40;
  E.act(s, 'p1', { k: 'cap', a: 'x', b: '' }, 0, r);
  E.rejoin(s, 'p1', 'neu');
  assert.ok(s.order.includes('neu') && !s.order.includes('p1'));
  assert.equal(s.tpl.neu, t); assert.equal(s.score.neu, 40); assert.equal(s.done.neu, true);
  E.act(s, 'p0', { k: 'cap', a: 'a', b: '' }, 0, r); E.act(s, 'p2', { k: 'cap', a: 'b', b: '' }, 0, r);
  assert.ok(s.memes.some(m => m.by === 'neu'));
});

test('Klassiker mit vier Feldern: c und d werden gesäubert, gespeichert und öffentlich ausgeliefert', () => {
  const { s, r } = start(3, { rounds: 1, time: 60 });
  assert.ok(E.act(s, 'p0', { k: 'cap', a: 'eins', b: 'zwei', c: ' drei\n', d: 'v'.repeat(99) }, 0, r).ok);
  assert.deepEqual(s.caps.p0, { a: 'eins', b: 'zwei', c: 'drei', d: 'v'.repeat(E.MAXLEN) });
  assert.ok(E.act(s, 'p1', { k: 'cap', a: 'nur a', b: '' }, 0, r).ok); assert.deepEqual(s.caps.p1, { a: 'nur a', b: '' }, 'ohne c/d keine leeren Zusatzfelder');
  assert.equal(E.act(s, 'p2', { k: 'cap', a: '', b: '', c: '', d: '' }, 0, r).ok, false);
  assert.ok(E.act(s, 'p2', { k: 'cap', a: '', b: '', c: 'nur c' }, 0, r).ok, 'ein Text in c genügt');
  const v = E.publicState(s, 0), cur = v.cur;
  const m = s.memes.find(x => x.by === 'p0');
  while (s.memes[s.vi] !== m) { s.vi++; }
  const pub = E.publicState(s, 0).cur; assert.equal(pub.c, 'drei'); assert.equal(pub.d, 'v'.repeat(E.MAXLEN)); assert.ok(!('c' in E.publicState(Object.assign(s, { vi: s.memes.indexOf(s.memes.find(x => x.by === 'p1')) }), 0).cur));
});
