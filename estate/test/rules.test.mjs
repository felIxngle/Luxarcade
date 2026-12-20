/* Automatische Tests für Regeln und Bots: node --test estate/test/ */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../rules.js';
import { botMove, botTurnOf, autoMove } from '../bots.js';

const seeded = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const fixed = vals => { let i = 0; return () => vals[i++ % vals.length]; };
const die = n => (n - 1) / 6 + 0.01; /* rng-Wert, der genau diese Augenzahl ergibt */
const seats = (n, bot) => Array.from({ length: n }, (_, i) => ({ name: 'S' + i, bot: bot || null }));

function check(s) {
  for (let t = 0; t < 40; t++) {
    if (!R.BUYABLE(t)) { assert.equal(s.own[t], -1); assert.equal(s.lv[t], 0); continue; }
    if (s.lv[t] > 0) { assert.ok(R.ownsAll(s, s.own[t], R.BOARD[t].g), 'Haus ohne volle Gruppe'); assert.ok(!s.mort[t]); }
    if (s.own[t] >= 0) assert.ok(!s.players[s.own[t]].out, 'Besitz eines Ausgeschiedenen');
  }
  s.players.forEach((p, i) => { if (s.phase !== 'debt' || s.debt.who !== i) assert.ok(p.cash >= 0, 'negatives Geld ' + p.cash); assert.ok(p.pos >= 0 && p.pos < 40); });
  JSON.stringify(s); /* Stand bleibt serialisierbar */
}

test('Brett hat 40 Felder und alle Feldtypen', () => {
  assert.equal(R.BOARD.length, 40);
  const types = new Set(R.BOARD.map(t => t.type));
  ['start', 'prop', 'jet', 'util', 'tax', 'fortune', 'vault', 'jail', 'lounge', 'gotojail'].forEach(x => assert.ok(types.has(x), x));
  assert.equal(R.GROUPS.flat().length, 22);
});

test('Würfeln, Ziehen, Kaufen und Miete', () => {
  let s = R.newGame(seats(2));
  let r = R.act(s, 0, { a: 'roll' }, fixed([die(1), die(2)])); /* 3 Felder → Kupferweg */
  assert.ok(r.ok); s = r.state;
  assert.equal(s.players[0].pos, 3); assert.equal(s.phase, 'buy');
  assert.equal(R.act(s, 1, { a: 'buy' }).ok, false, 'falscher Spieler darf nicht kaufen');
  s = R.act(s, 0, { a: 'buy' }).state;
  assert.equal(s.own[3], 0); assert.equal(s.players[0].cash, R.START_CASH - 700);
  s = R.act(s, 0, { a: 'end' }).state; assert.equal(s.cur, 1);
  s = R.act(s, 1, { a: 'roll' }, fixed([die(1), die(2)])).state;
  assert.equal(s.players[1].cash, R.START_CASH - R.BOARD[3].rents[0]);
  assert.equal(s.players[0].cash, R.START_CASH - 700 + R.BOARD[3].rents[0]);
});

test('Ablehnen startet eine Versteigerung, Höchstbietender bekommt das Feld', () => {
  let s = R.newGame(seats(3));
  s = R.act(s, 0, { a: 'roll' }, fixed([die(2), die(4)])).state; /* Atelierplatz */
  s = R.act(s, 0, { a: 'decline' }).state;
  assert.equal(s.phase, 'auction'); assert.equal(R.actor(s), 1);
  assert.equal(R.act(s, 1, { a: 'bid', v: 20000 }).ok, false, 'Gebot über Bargeld');
  s = R.act(s, 1, { a: 'bid', v: 300 }).state;
  assert.equal(R.act(s, 2, { a: 'bid', v: 300 }).ok, false, 'Gebot muss höher sein');
  s = R.act(s, 2, { a: 'pass' }).state;
  s = R.act(s, 0, { a: 'pass' }).state;
  assert.equal(s.own[6], 1); assert.equal(s.players[1].cash, R.START_CASH - 300); assert.equal(s.phase, 'end');
});

test('Bauen nur mit voller Gruppe und gleichmäßig', () => {
  let s = R.newGame(seats(2));
  s.own[1] = 0; s.own[3] = 0;
  assert.ok(R.canBuild(s, 0, 1));
  s = R.act(s, 0, { a: 'build', t: 1 }).state;
  assert.equal(R.act(s, 0, { a: 'build', t: 1 }).ok, false, 'ungleichmäßig');
  s = R.act(s, 0, { a: 'build', t: 3 }).state;
  assert.equal(s.lv[1] + s.lv[3], 2);
  assert.equal(R.act(s, 0, { a: 'mortgage', t: 1 }).ok, false, 'Hypothek mit Haus');
  assert.equal(R.act(s, 0, { a: 'build', t: 6 }).ok, false, 'fremde Gruppe');
  assert.equal(R.act(s, 0, { a: 'build', t: '1' }).ok, false, 'Feld als Text');
});

test('Pasch: nochmal würfeln, dreimal Pasch → Gefängnis', () => {
  let s = R.newGame(seats(2));
  s = R.act(s, 0, { a: 'roll' }, fixed([die(1), die(1)])).state; /* 2 → Tresor */
  if (s.phase === 'buy') s = R.act(s, 0, { a: 'decline' }).state;
  while (s.phase === 'auction') s = R.act(s, R.actor(s), { a: 'pass' }).state;
  assert.equal(s.phase, 'roll'); assert.equal(s.cur, 0);
  s.players[0].pos = 12; s.own[14] = -1;
  s = R.act(s, 0, { a: 'roll' }, fixed([die(2), die(2)])).state;
  while (s.phase === 'buy' || s.phase === 'auction') s = R.act(s, R.actor(s), { a: s.phase === 'buy' ? 'decline' : 'pass' }).state;
  s = R.act(s, 0, { a: 'roll' }, fixed([die(3), die(3)])).state;
  assert.equal(s.players[0].pos, R.JAIL); assert.equal(s.players[0].jail, 1); assert.equal(s.phase, 'end');
});

test('Gefängnis: drei Fehlversuche, dann Zahlung', () => {
  let s = R.newGame(seats(2));
  s.players[0].pos = 10; s.players[0].jail = 1;
  for (let k = 0; k < 2; k++) { s = R.act(s, 0, { a: 'roll' }, fixed([die(1), die(2)])).state; assert.equal(s.players[0].pos, 10); s = R.act(s, 0, { a: 'end' }).state; s = R.act(s, 1, { a: 'roll' }, fixed([die(1), die(2)])).state; while (R.actor(s) === 1 && s.phase !== 'roll') s = R.act(s, 1, s.phase === 'buy' ? { a: 'decline' } : s.phase === 'auction' ? { a: 'pass' } : { a: 'end' }).state; while (s.phase === 'auction') s = R.act(s, R.actor(s), { a: 'pass' }).state; if (s.phase === 'end') s = R.act(s, 1, { a: 'end' }).state; }
  const cash = s.players[0].cash;
  s = R.act(s, 0, { a: 'roll' }, fixed([die(1), die(2)])).state;
  assert.equal(s.players[0].jail, 0); assert.equal(s.players[0].pos, 13);
  assert.ok(s.players[0].cash <= cash - R.JAIL_FINE);
});

test('Schulden: Hypothek aufnehmen, dann zahlen', () => {
  let s = R.newGame(seats(2));
  s.own[39] = 1; s.own[37] = 1; /* Saphir komplett → doppelte Miete 580 */
  s.own[1] = 0; s.own[3] = 0; s.players[0].cash = 100; s.players[0].pos = 36;
  s = R.act(s, 0, { a: 'roll' }, fixed([die(1), die(2)])).state; /* 39 */
  assert.equal(s.phase, 'debt'); assert.equal(R.actor(s), 0); assert.equal(s.debt.amount, 580);
  assert.equal(R.act(s, 0, { a: 'paydebt' }).ok, false);
  assert.equal(R.act(s, 0, { a: 'end' }).ok, false, 'Zug beenden mit Schulden');
  s = R.act(s, 0, { a: 'mortgage', t: 1 }).state; s = R.act(s, 0, { a: 'mortgage', t: 3 }).state;
  s = R.act(s, 0, { a: 'paydebt' }).state;
  assert.equal(s.phase, 'end'); assert.equal(s.players[1].cash, R.START_CASH + 580); assert.equal(s.players[0].cash, 100 + 300 + 350 - 580);
});

test('Bankrott: alles geht an den Gläubiger, letzter Spieler gewinnt', () => {
  let s = R.newGame(seats(2));
  s.own[39] = 1; s.own[37] = 1; s.own[1] = 0; s.players[0].cash = 100; s.players[0].pos = 36;
  s = R.act(s, 0, { a: 'roll' }, fixed([die(1), die(2)])).state;
  assert.equal(s.phase, 'over', 'kann nicht zahlen → bankrott'); assert.equal(s.winner, 1); assert.equal(s.own[1], 1);
});

test('Handel: Angebot, Annahme, Prüfung', () => {
  let s = R.newGame(seats(2));
  s.own[1] = 0; s.own[3] = 1;
  assert.equal(R.act(s, 0, { a: 'offer', to: 1, give: [3], get: [], cashGive: 0, cashGet: 0 }).ok, false, 'fremdes Feld anbieten');
  s = R.act(s, 0, { a: 'offer', to: 1, give: [], get: [3], cashGive: 1000, cashGet: 0 }).state;
  assert.equal(R.actor(s), 1);
  s = R.act(s, 1, { a: 'accept' }).state;
  assert.equal(s.own[3], 0); assert.equal(s.players[0].cash, R.START_CASH - 1000); assert.equal(s.players[1].cash, R.START_CASH + 1000);
});

test('Rundenlimit beendet das Spiel nach Vermögen', () => {
  let s = R.newGame(seats(2), { rounds: 5 });
  const rng = seeded(7);
  let guard = 0;
  while (s.phase !== 'over' && guard++ < 5000) { const p = R.actor(s); const a = botMove(s, p, 'normal', rng); s = R.act(s, p, a, rng).state; }
  assert.equal(s.phase, 'over'); assert.ok(s.round <= 5);
});

for (const lvl of ['easy', 'normal', 'hard']) {
  test(`300 Bot-Partien (${lvl}) ohne Regelverstoß, alle enden`, () => {
    let turns = 0, wins = 0;
    for (let g = 0; g < 300; g++) {
      const rng = seeded(1000 + g), n = 2 + (g % 5);
      let s = R.newGame(seats(n, lvl), { rounds: g % 3 ? 0 : 30 });
      let guard = 0;
      while (s.phase !== 'over' && guard++ < 80000) {
        const p = botTurnOf(s); assert.ok(p >= 0);
        const a = g % 7 === 0 && s.phase !== 'debt' ? autoMove(s, p) : botMove(s, p, lvl, rng);
        const r = R.act(s, p, a, rng);
        assert.ok(r.ok, `Bot-Zug abgelehnt: ${JSON.stringify(a)} → ${r.err} (Phase ${s.phase})`);
        s = r.state; check(s);
      }
      assert.equal(s.phase, 'over', 'Partie endet nicht');
      turns += s.turns; if (s.winner >= 0) wins++;
    }
    assert.equal(wins, 300);
    console.log(`  ${lvl}: Ø ${Math.round(turns / 300)} Züge pro Partie`);
  });
}

test('Schwer schlägt Einfach deutlich', () => {
  let hard = 0;
  for (let g = 0; g < 200; g++) {
    const rng = seeded(5000 + g);
    let s = R.newGame([{ name: 'H', bot: 'hard' }, { name: 'E', bot: 'easy' }].sort(() => (g % 2 ? 1 : -1)), { rounds: 40 });
    while (s.phase !== 'over') { const p = R.actor(s); s = R.act(s, p, botMove(s, p, s.players[p].bot, rng), rng).state; }
    if (s.players[s.winner].name === 'H') hard++;
  }
  console.log(`  Schwer gewinnt ${hard} von 200 gegen Einfach`);
  assert.ok(hard > 115);
});

test('Aufgeben eines Nicht-aktiven Spielers', () => {
  let s = R.newGame(seats(3));
  s.own[1] = 2;
  const r = R.resign(s, 2); assert.ok(r.ok); s = r.state;
  assert.ok(s.players[2].out); assert.equal(s.own[1], -1); assert.equal(s.cur, 0);
});

test('Editionen: alle Städte vollständig, eindeutige Straßennamen, Kartentexte ohne Platzhalter', () => {
  assert.ok(R.EDITION_IDS.length >= 8);
  for (const id of R.EDITION_IDS) {
    const s = R.newGame(seats(2), { edition: id });
    assert.equal(s.ed, id);
    const props = R.BOARD.filter(t => t.type === 'prop').map(t => R.tname(s, t.i));
    assert.equal(props.length, 22); assert.equal(new Set(props).size, 22, id + ': doppelte Straße');
    R.BOARD.forEach(t => assert.ok(R.tname(s, t.i), id + ' Feld ' + t.i));
    [...R.FORTUNE, ...R.VAULT].forEach(c => assert.ok(!/[{}]/.test(R.cardText(s, c.text)), id + ': ' + c.text));
  }
  assert.equal(R.newGame(seats(2), { edition: 'gibtsnicht' }).ed, 'lux');
});

test('Edition ändert nur Namen: Preise und Mieten bleiben gleich, Verlauf nutzt Stadtnamen', () => {
  let s = R.newGame(seats(2), { edition: 'muenchen' });
  s = R.act(s, 0, { a: 'roll' }, fixed([die(1), die(2)])).state;
  s = R.act(s, 0, { a: 'buy' }).state;
  assert.ok(s.log.some(l => l.includes(R.tname(s, 3))), 'Straßenname im Verlauf');
  assert.equal(s.own[3], 0); assert.equal(s.players[0].cash, R.START_CASH - 700);
});
