/* Automatische Tests für Kritzel-Party (Engine, Wortvergleich, Datenformat): node --test kritzel/test/ */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const E = require('../engine.js'), C = require('../codec.js'), W = require('../words.js');

const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pl = n => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'Spieler ' + i, bot: false }));
const cfg = o => Object.assign(E.defCfg(), o);
const DRAW = C.encode([{ t: 'b', c: 0, s: 1, x: 10, y: 10 }, { t: 'l', p: [20, 20, 30, 25] }]);
const contentFor = t => t.kind === 't' ? 'Ein Satz' : DRAW;
/* Alle Spieler geben im aktuellen Schritt ab */
function allSubmit(s, except) {
  for (const id of s.order) { if (id === except || s.gone[id]) continue; const t = E.myTask(s, id); assert.ok(E.submit(s, id, s.step, t.kind, contentFor(t)), 'Abgabe von ' + id); }
}

test('Wortpool: mindestens 200 Begriffe, alle Kategorien, keine Dubletten', () => {
  assert.ok(W.list.length >= 200, 'nur ' + W.list.length);
  const seen = new Set();
  for (const x of W.list) { assert.ok(W.CATS[x.c], x.c); assert.ok([1, 2, 3].includes(x.d)); const k = E.norm(x.w); assert.ok(!seen.has(k), 'doppelt: ' + x.w); seen.add(k); }
  for (const c of [...W.COMBO_A, ...W.COMBO_B]) assert.ok(W.list.some(x => x.c === c));
});

test('Einstellungen werden streng geprüft', () => {
  assert.ok(E.okCfg(E.defCfg()));
  assert.ok(!E.okCfg(cfg({ mode: 'gartic' })));
  assert.ok(!E.okCfg(cfg({ time: 33 })));
  assert.ok(!E.okCfg(cfg({ rounds: 9 })));
  assert.ok(!E.okCfg(cfg({ words: 'x'.repeat(4000) })));
  assert.ok(!E.okCfg(Object.assign(cfg({}), { evil: 1, a: 1, b: 1 })));
  assert.deepEqual(E.parseWords('Pirat, pirat ,  Kühlschrank;\nA, Omas Kuchen'), ['Pirat', 'Kühlschrank', 'Omas Kuchen']);
});

test('Wortvergleich: Umlaute, Groß/Klein, knapp daneben, Kombi', () => {
  assert.equal(E.match('kuehlschrank', [E.norm('Kühlschrank')]), 'hit');
  assert.equal(E.match('  KÜHL-SCHRANK!', [E.norm('Kühlschrank')]), 'hit');
  assert.equal(E.match('Kühlschrnk', [E.norm('Kühlschrank')]), 'close');
  assert.equal(E.match('Hund', [E.norm('Katze')]), 'miss');
  const parts = [E.norm('Pirat'), E.norm('Kühlschrank')];
  assert.equal(E.match('Pirat Kühlschrank', parts), 'hit');
  assert.equal(E.match('kühlschrank und pirat', parts), 'hit');
  assert.equal(E.match('Pirat', parts), 'half');
  assert.equal(E.match('Banane', parts), 'miss');
});

test('Stille Post: Rotation – jeder bearbeitet jede Kette genau einmal, Text/Bild wechseln sich ab', () => {
  const N = 5, s = E.init(pl(N), cfg({ mode: 'post' }), 0, seeded(1));
  assert.equal(s.steps, N);
  const seen = s.order.map(() => new Set());
  let t = 0;
  for (let n = 0; n < N; n++) {
    assert.equal(s.phase, 'work'); assert.equal(s.step, n);
    s.order.forEach((id, i) => { const k = E.myTask(s, id); seen[i].add(k.c); assert.equal(k.task, n === 0 ? 'write' : n % 2 ? 'draw' : 'guess'); });
    allSubmit(s); t += 1000; assert.ok(E.tick(s, t, pl(N)));
  }
  seen.forEach(set => assert.equal(set.size, N));
  assert.equal(s.phase, 'reveal');
  s.chains.forEach(ch => assert.equal(ch.e.map(e => e.k).join(''), 'tdtdt'));
});

test('Doppelte und verspätete Abgaben werden abgelehnt (Race-Schutz)', () => {
  const s = E.init(pl(3), cfg({ mode: 'post' }), 0, seeded(2));
  assert.ok(E.submit(s, 'p0', 0, 't', 'Hallo'));
  assert.equal(E.submit(s, 'p0', 0, 't', 'Nochmal'), null, 'zweite Abgabe');
  assert.equal(E.submit(s, 'p1', 1, 't', 'Zukunft'), null, 'falscher Schritt');
  assert.equal(E.submit(s, 'p1', 0, 'd', DRAW), null, 'falsche Art');
  assert.equal(E.submit(s, 'zz', 0, 't', 'Fremd'), null, 'unbekannt');
  assert.equal(s.blobs['0.0'], 'Hallo');
});

test('Timer: nach Ablauf + Schonfrist geht es weiter, fehlende Beiträge werden übersprungen', () => {
  const s = E.init(pl(3), cfg({ mode: 'post', time: 30 }), 0, seeded(3));
  E.submit(s, 'p0', 0, 't', 'Nur einer');
  assert.ok(!E.tick(s, s.endsAt + E.GRACE - 1, pl(3)), 'noch in der Schonfrist');
  assert.ok(E.tick(s, s.endsAt + E.GRACE, pl(3)));
  assert.equal(s.step, 1);
  assert.deepEqual(s.chains.map(c => c.e[0].k), ['t', 's', 's']);
  /* Nach einem übersprungenen Start wird dort neu geschrieben statt gezeichnet */
  const tasks = s.order.map(id => E.myTask(s, id));
  assert.deepEqual(tasks.map(t => t.task).sort(), ['draw', 'write', 'write']);
  /* Leere Abgabe zählt als übersprungen */
  const draw = tasks.find(t => t.task === 'draw'), who = s.order.find(id => E.myTask(s, id).task === 'draw');
  assert.ok(E.submit(s, who, 1, 'd', '')); assert.equal(s.chains[draw.c].e[1].k, 's');
});

test('Disconnect: verlassener Spieler wird übersprungen, die Lobby friert nicht ein', () => {
  const P = pl(4), s = E.init(P, cfg({ mode: 'post' }), 0, seeded(4));
  allSubmit(s, 'p2');
  assert.ok(!E.tick(s, 100, P), 'wartet noch auf p2');
  P[2].bot = true; // Shell markiert p2 als verlassen
  assert.ok(E.tick(s, 200, P));
  assert.equal(s.step, 1, 'Schritt endet sofort');
  assert.ok(s.gone.p2);
  const c = E.myTask(s, 'p2').c;
  assert.equal(s.chains[c].e[1].k, 's', 'p2s Beitrag in Schritt 1 sofort übersprungen');
  allSubmit(s); assert.ok(E.tick(s, 300, P)); assert.equal(s.step, 2);
  /* Zwei weitere gehen: unter zwei Aktiven endet die Partie in der Auswertung */
  P[1].bot = true; P[3].bot = true; E.tick(s, 400, P);
  assert.equal(s.phase, 'reveal');
});

test('Auswertung: nur der Host deckt auf, Herzen nur für Aufgedecktes und nicht für sich selbst', () => {
  const s = E.init(pl(3), cfg({ mode: 'post' }), 0, seeded(5));
  for (let n = 0; n < 3; n++) { allSubmit(s); E.tick(s, n + 1, pl(3)); }
  assert.equal(s.phase, 'reveal'); assert.equal(s.rc, 0); assert.equal(s.ri, 1);
  assert.ok(!E.act(s, 'p1', { k: 'nx', q: 1 }).ok, 'Nicht-Host');
  assert.ok(E.act(s, 'p0', { k: 'nx', q: 1 }).ok); assert.equal(s.ri, 2);
  assert.ok(!E.act(s, 'p0', { k: 'nx', q: 1 }).ok, 'Duplikat (gleiche q)');
  const by = s.chains[0].e[1].by, fan = s.order.find(id => id !== by);
  assert.ok(!E.act(s, by, { k: 'lk', c: 0, n: 1, q: 5 }).ok, 'eigenes');
  assert.ok(!E.act(s, fan, { k: 'lk', c: 0, n: 2, q: 5 }).ok, 'noch verdeckt');
  assert.ok(E.act(s, fan, { k: 'lk', c: 0, n: 1, q: 6 }).ok);
  assert.ok(!E.act(s, fan, { k: 'lk', c: 0, n: 1, q: 7 }).ok, 'zweimal');
  assert.equal(s.likes['0.1'], 1); assert.equal(s.score[by], 3 * 10 + 25); // drei Beiträge + ein Herz
  let q = 10; while (s.phase === 'reveal') assert.ok(E.act(s, 'p0', { k: 'nx', q: q++ }).ok);
  const r = E.result(s); assert.ok(r && r.winners.length >= 1 && r.lines.length === 3);
});

test('Abklatsch: Zufallsbegriffe, Gedächtnis-Aufgabe und immer kürzere Zeiten', () => {
  const N = 5, s = E.init(pl(N), cfg({ mode: 'knock', time: 45 }), 0, seeded(6));
  assert.equal(s.seeds.length, N); assert.ok(s.seeds.every(w => typeof w === 'string' && w));
  const durs = [];
  for (let n = 0; n < N; n++) {
    durs.push(s.dur);
    s.order.forEach(id => assert.equal(E.myTask(s, id).task, n === 0 ? 'draw' : 'memo'));
    allSubmit(s); E.tick(s, (n + 1) * 1000, pl(N));
  }
  assert.deepEqual(durs, [45000, 33000, 23000, 15000, 15000]); // 45 → 30 → 20 → 12 s (+3 s Einprägen)
  assert.equal(s.phase, 'reveal'); assert.equal(s.ri, N, 'ganze Kette auf einmal');
});

test('Daumenkino: Thema gemeinsam oder eigenes, sonst nur Einzelbilder; Blindflug wie Stille Post', () => {
  const a = E.init(pl(3), cfg({ mode: 'flip', theme: 'shared' }), 0, seeded(7));
  assert.ok(a.theme); assert.ok(a.order.every(id => E.myTask(a, id).task === 'frame'));
  const b = E.init(pl(3), cfg({ mode: 'flip', theme: 'own' }), 0, seeded(7));
  assert.equal(b.theme, ''); assert.ok(b.order.every(id => E.myTask(b, id).task === 'write'));
  allSubmit(b); E.tick(b, 1, pl(3)); assert.ok(b.order.every(id => E.myTask(b, id).task === 'frame'));
  const c = E.init(pl(4), cfg({ mode: 'blind', len: 4 }), 0, seeded(7));
  assert.equal(c.steps, 4); assert.equal(E.myTask(c, 'p0').task, 'write');
});

test('Wort-Raten: Wahl, Hinweise, Punkte (schneller = mehr), Zeichner anteilig, kein Spoiler im Chat', () => {
  const P = pl(3), s = E.init(P, cfg({ mode: 'guess', time: 60, rounds: 1 }), 0, seeded(8));
  assert.equal(s.phase, 'choose'); assert.equal(s.drawer, 'p0'); assert.equal(s.choices.length, 3);
  assert.deepEqual(s.choices.map(c => c.label), ['Leicht', 'Mittel', 'Schwer']);
  assert.ok(!E.act(s, 'p1', { k: 'pk', i: 0, q: 1 }).ok, 'nur der Zeichner wählt');
  assert.ok(E.act(s, 'p0', { k: 'pk', i: 2, q: 1 }, 0).ok);
  assert.equal(s.phase, 'draw');
  const pub = E.publicState(s, 0);
  assert.equal(pub.word, '', 'Wort nicht öffentlich'); assert.ok(!JSON.stringify(pub).includes(s.word), 'Wort nicht im Stand');
  assert.equal(pub.mask.replace(/[^_]/g, '').length, Array.from(s.word).filter(ch => /[\p{L}\p{N}]/u.test(ch)).length);
  /* Hinweise im Laufe des Timers */
  const before = s.mask.filter(c => c === '_').length;
  E.tick(s, s.startAt + s.dur * 0.9, P);
  assert.ok(s.mask.filter(c => c === '_').length <= before);
  /* Erster Rater bekommt mehr als der zweite */
  const r1 = E.act(s, 'p1', { k: 'g', x: s.word, q: 2 }, s.startAt + 10000);
  assert.ok(r1.ok); assert.ok(s.guessed.p1);
  assert.ok(!s.chat.some(m => m.x.includes(s.word) && m.k !== 'sys'), 'Treffer nicht im Klartext');
  assert.ok(s.chat.some(m => m.k === 'ok' && m.x === 'Spieler 1 hat das Wort erraten!'));
  /* Eingeweihte dürfen das Wort nicht verraten */
  const leak = E.act(s, 'p1', { k: 'g', x: 'es ist ' + s.word, q: 3 }, s.startAt + 11000);
  assert.ok(!leak.ok && leak.priv);
  E.act(s, 'p2', { k: 'g', x: s.word, q: 2 }, s.startAt + 40000);
  assert.ok(s.gain.p1 > s.gain.p2, 'schneller = mehr Punkte');
  assert.equal(s.gain.p0, Math.round(s.gain.p1 / 2) + Math.round(s.gain.p2 / 2), 'Zeichner anteilig');
  /* Alle haben geraten → Zug endet, Wort wird aufgedeckt */
  assert.ok(E.tick(s, s.startAt + 40001, P)); assert.equal(s.phase, 'end');
  assert.equal(E.publicState(s, 0).word, s.word);
});

test('Wort-Raten: Zeitablauf wählt automatisch, Zeichner weg → Zug übersprungen, Ende mit Siegerehrung', () => {
  const P = pl(3), s = E.init(P, cfg({ mode: 'guess', rounds: 1 }), 0, seeded(9));
  E.tick(s, E.CHOOSE, P); assert.equal(s.phase, 'draw', 'Auto-Wahl');
  P[0].bot = true; E.tick(s, E.CHOOSE + 10, P);
  assert.equal(s.phase, 'end'); assert.equal(s.why, 'gone');
  E.tick(s, s.endsAt, P); assert.equal(s.drawer, 'p1');
  E.tick(s, s.endsAt, P); E.tick(s, s.endsAt + 1, P); /* Wahl + Zeit ablaufen lassen */
  while (s.phase !== 'done') E.tick(s, (s.endsAt || 0) + 1, P);
  const r = E.result(s); assert.ok(r); assert.ok(r.lines.some(l => l.includes('(weg)')));
});

test('Kombi-Chaos: zwei Begriffe aus verschiedenen Kategorien, halb richtig bleibt privat', () => {
  const s = E.init(pl(2), cfg({ mode: 'combo', rounds: 1 }), 0, seeded(10));
  for (const c of s.choices) { assert.equal(c.parts.length, 2); assert.ok(c.w.includes(' + ')); }
  E.act(s, 'p0', { k: 'pk', i: 0, q: 1 }, 0);
  const [a] = s.word.split(' + ');
  const n = s.chat.length, r = E.act(s, 'p1', { k: 'g', x: a, q: 1 }, 100);
  assert.ok(!r.ok); assert.ok(/Halb richtig/.test(r.priv)); assert.equal(s.chat.length, n, 'kein öffentlicher Chat');
  assert.ok(E.act(s, 'p1', { k: 'g', x: s.word.replace(' + ', ' und '), q: 2 }, 900).ok);
  assert.ok(s.guessed.p1);
});

test('Eigene Begriffe: „Nur eigene“ nutzt ausschließlich sie, Mischen mischt', () => {
  const words = 'Chef im Urlaub, Omas Kuchen, Montagmorgen, Kaffeeautomat';
  const s = E.init(pl(2), cfg({ mode: 'guess', words, only: true }), 0, seeded(11));
  assert.ok(s.choices.every(c => E.parseWords(words).includes(c.w)));
  assert.ok(s.choices.every(c => c.label === 'Eigen'));
  let own = 0, pool = 0;
  for (let i = 0; i < 40; i++) { const t = E.init(pl(2), cfg({ mode: 'guess', words }), 0, seeded(100 + i)); for (const c of t.choices) (E.parseWords(words).includes(c.w) ? own++ : pool++); }
  assert.ok(own > 0 && pool > 0);
});

test('Rejoin: neue Verbindungs-ID übernimmt Platz, Punkte und Beiträge', () => {
  const s = E.init(pl(3), cfg({ mode: 'post' }), 0, seeded(12));
  E.submit(s, 'p1', 0, 't', 'Satz'); s.gone.p1 = true;
  E.rejoin(s, 'p1', 'n1');
  assert.ok(s.order.includes('n1') && !s.order.includes('p1')); assert.ok(!s.gone.n1);
  assert.equal(s.score.n1, 10); assert.ok(s.chains.some(c => c.e[0] && c.e[0].by === 'n1'));
});

test('Öffentlicher Stand bleibt klein und enthält keine Inhalte', () => {
  const N = 12, s = E.init(pl(N), cfg({ mode: 'post' }), 0, seeded(13));
  for (let n = 0; n < 3; n++) { allSubmit(s); E.tick(s, n + 1, pl(N)); }
  const p = JSON.stringify(E.publicState(s, 0));
  assert.ok(p.length < 8000, 'Größe ' + p.length); assert.ok(!p.includes(DRAW));
  const l = E.init(pl(N), cfg({ mode: 'guess' }), 0, seeded(14));
  for (let i = 0; i < 80; i++) E.act(l, 'p' + (1 + i % 11), { k: 'g', x: 'x'.repeat(60), q: i + 1 }, i * 1000);
  assert.ok(JSON.stringify(E.publicState(l, 0)).length < 12000);
});

test('Datenformat: Rundlauf, Live-Stücke = Ganzes, Rücknahme, Prüfung bösartiger Daten', () => {
  const evs = [{ t: 'b', c: 4, s: 2, x: 100, y: 200 }, { t: 'l', p: [110, 205, 300, 50, 0, 599] }, { t: 'f', c: 7, x: 400, y: 300 }, { t: 'u' }, { t: 'b', c: 16, s: 3, x: 799, y: 0 }, { t: 'c' }];
  const enc = C.encode(evs), d = C.decode(enc);
  assert.deepEqual(d.evs, evs);
  /* Stückweise kodiert und fortlaufend dekodiert ergibt dasselbe */
  const e2 = C.encoder(), a = e2.encode(evs.slice(0, 2)), b = e2.encode(evs.slice(2));
  assert.equal(a + b, enc);
  const da = C.decode(a), db = C.decode(b, da.st);
  assert.deepEqual([...da.evs, ...db.evs], evs);
  /* Rücknahme und Leeren werden in compact aufgelöst */
  assert.deepEqual(C.compact(C.ops(evs)), []);
  assert.ok(C.isEmpty(enc)); assert.ok(!C.isEmpty(DRAW));
  /* Bösartiges */
  for (const bad of ['!!!', 'A', C.encode([{ t: 'l', p: [1, 1] }]), 'x'.repeat(C.MAX_LEN + 1), 42, null]) assert.ok(!C.valid(bad), 'ungültig: ' + String(bad).slice(0, 20));
  const out = C.encode([{ t: 'b', c: 0, s: 0, x: 799, y: 599 }, { t: 'l', p: [800, 599] }]);
  assert.equal(C.decode(out), null, 'Koordinate außerhalb');
  assert.ok(C.valid(''));
  /* Kompakt: typische Zeichnung mit 3000 Punkten bleibt deutlich unter der Grenze */
  const rng = seeded(15), pts = []; let x = 400, y = 300;
  for (let i = 0; i < 3000; i++) { x = Math.max(0, Math.min(799, x + Math.round((rng() - .5) * 8))); y = Math.max(0, Math.min(599, y + Math.round((rng() - .5) * 8))); pts.push(x, y); }
  const big = C.encode([{ t: 'b', c: 0, s: 1, x: 400, y: 300 }, { t: 'l', p: pts }]);
  assert.ok(big.length < 12000, 'Länge ' + big.length);
});
