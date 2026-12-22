/* Goldschlund – Spiellogik ohne Grafik: Miniaturstadt, Verkehr, Löcher, Kippen und Verschlucken, Bots.
   Endlose Arena: Verschlucktes wächst außer Sicht nach, große Löcher bekommen Hunger und schrumpfen ohne Futter.
   Betriebsarten (mode): solo · demo (Menü) · host (Mehrspieler, entscheidet alles) · guest (Mehrspieler, sagt nur das eigene Loch voraus).
   Läuft im Browser (window.SchlundWelt) und in Node (module.exports), damit sich die Balance simulieren lässt. */
(root => {
'use strict';
const HALF = 62, STEP = 1 / 60, TAU = Math.PI * 2, SLOTS = 6, MAX_PTS = 1000000;

/* r = Grundflächen-Radius (entscheidet, ob das Loch groß genug ist), h = Höhe, pts = Punkte */
const TYPES = {
  muenze: { r: .36, h: .25, pts: 1 }, perle: { r: .34, h: .7, pts: 1 }, poller: { r: .34, h: .9, pts: 1 },
  juwel: { r: .45, h: .8, pts: 2 }, kuebel: { r: .55, h: 1.2, pts: 2 },
  taler: { r: .68, h: .8, pts: 3 }, laterne: { r: .65, h: 2.7, pts: 3 },
  bank: { r: .95, h: 1.1, pts: 5 }, baum: { r: 1.15, h: 3.2, pts: 7 }, statue: { r: 1.35, h: 3.4, pts: 10 },
  stand: { r: 1.6, h: 2.6, pts: 13 }, brunnen: { r: 1.8, h: 2.6, pts: 16 }, auto: { r: 1.75, h: 1.6, pts: 16 },
  pavillon: { r: 2.5, h: 4.4, pts: 30 }, haus: { r: 2.85, h: 5.6, pts: 36 },
  turm: { r: 3.1, h: 11, pts: 55 }, villa: { r: 3.6, h: 5.4, pts: 60 }, uhrturm: { r: 3.7, h: 13, pts: 80 },
  palast: { r: 5.5, h: 10, pts: 180 }
};

/* Größenstufen: [Radius, benötigte Masse, Name]. Der Zuwachs wird nach oben immer kleiner. */
const STAGES = [[.95, 0, 'Kiesel'], [1.35, 15, 'Taler'], [1.85, 60, 'Rubin'], [2.45, 190, 'Karosse'], [3.15, 480, 'Pavillon'], [3.9, 1000, 'Palazzo'], [4.7, 1800, 'Turmschlucker'], [5.5, 3000, 'Goldschlund'], [6.25, 4800, 'Stadtschlund'], [7, 7400, 'Nachtschlund'], [7.7, 11000, 'Abgrund']];
const BIGGER = 1.12; /* so viel größer muss ein Loch sein, um ein anderes zu schlucken */
const stageOf = pts => { let i = 0; while (i + 1 < STAGES.length && pts >= STAGES[i + 1][1]) i++; return i; };
const canEat = (R, r) => r <= R * .96;

const NAMES = ['Graf Schluckauf', 'Oma Staubsauger', 'Käpt’n Krümel', 'Tante Raffzahn', 'Herr Vielfraß', 'Baron Nimmersatt', 'Frau Mampfred', 'Lord Schlürf', 'Gully-Gundula', 'Kanal-Kalle', 'Prinzessin Happs', 'Dr. Abfluss'];
/* Metallfarben der Lochränder: Du = Gold, Bots = Silber, Kupfer, Rubin, Smaragd, Saphir, Amethyst */
const PLAYER_COLOR = '#e9c14a', BOT_COLORS = ['#dfe3ee', '#e08a55', '#e0566a', '#3cc489', '#5b8ee0', '#a982e0'];
const STARTS = [[-37.5, -37.5], [37.5, -37.5], [-37.5, 37.5], [37.5, 37.5], [-12.5, -37.5], [12.5, 37.5], [-37.5, 12.5], [37.5, -12.5]];

const rng = seed => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- Stadtplan: 5×5 Quartiere zwischen vier Straßen je Richtung ----------
   g Pavillongarten · h Häuser · m Markt · v Villen · p Park · t Schatzhof · u Uhrturm · w Türme · c Palast */
const PLAN = ['ghmvp', 'hptuw', 'mwcgh', 'vutpm', 'phghv'];
const BLOCKS = [-50, -25, 0, 25, 50], ROADS = [-37.5, -12.5, 12.5, 37.5];

const LOOP = 125, SPEED = 4.2; /* Rundkurs der Autos und ihr Tempo */
function drive(ob, clock) {
  const l = ob.lane, p = (((l.a + l.dir * SPEED * clock) % LOOP) + LOOP) % LOOP - LOOP / 2;
  if (l.vert) { ob.x = l.s; ob.z = p; } else { ob.x = p; ob.z = l.s; }
  ob.edge = clamp((LOOP / 2 - Math.abs(p)) / 2.5, 0, 1); /* am Stadtrand ein- und ausblenden */
}

function makeCity(rand) {
  const list = [];
  const add = (k, x, z, yaw, tint) => list.push({ k, x, z, yaw: yaw === undefined ? rand() * TAU : yaw, tint: tint || 0 });
  const ring = (k, cx, cz, R, n, ph = 0, face = false) => { for (let i = 0; i < n; i++) { const a = ph + i / n * TAU; add(k, cx + Math.cos(a) * R, cz + Math.sin(a) * R, face ? -a + Math.PI / 2 * 3 : undefined, i % 4); } };
  const scatter = (k, cx, cz, n, sp) => { for (let i = 0; i < n; i++) add(k, cx + (rand() - .5) * sp, cz + (rand() - .5) * sp, undefined, Math.floor(rand() * 4)); };
  const corners = (k, cx, cz, d, yaw) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(k, cx + sx * d, cz + sz * d, yaw, Math.floor(rand() * 4)); };
  const BUILD = {
    h(x, z) { for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add('haus', x + sx * 4.9, z + sz * 4.9, sz > 0 ? 0 : Math.PI, Math.floor(rand() * 4));
      for (let i = -4; i <= 4; i++) { add('muenze', x + i * 1.8, z); if (i) add('muenze', x, z + i * 1.8); }
      add('kuebel', x - 8.6, z - 1.3); add('kuebel', x + 8.6, z + 1.3); add('laterne', x - 1.3, z - 8.6); add('laterne', x + 1.3, z + 8.6); },
    v(x, z) { add('villa', x - 4.9, z - 1.2, 0, 0); add('villa', x + 4.9, z + 1.2, Math.PI, 2);
      for (const sx of [-7.6, -4.9, -2.2]) { add('baum', x + sx, z + 6.8); add('baum', x - sx, z - 6.8); }
      for (let i = 0; i < 6; i++) { add('kuebel', x - 8 + i * 1.5, z + 3.8); add('kuebel', x + 8 - i * 1.5, z - 3.8); }
      scatter('muenze', x, z, 14, 17); scatter('perle', x, z, 8, 17); },
    p(x, z) { add('statue', x, z); ring('muenze', x, z, 2.4, 10); ring('bank', x, z, 4.4, 4, TAU / 8, true); ring('kuebel', x, z, 5.6, 8, 0);
      ring('baum', x, z, 7.9, 10, .2); corners('laterne', x, z, 8.6); scatter('perle', x, z, 6, 12); },
    g(x, z) { add('pavillon', x, z, 0); ring('juwel', x, z, 4.3, 10); ring('perle', x, z, 6.3, 18); corners('baum', x, z, 7.6); add('bank', x - 8, z, Math.PI / 2); add('bank', x + 8, z, -Math.PI / 2); add('kuebel', x, z - 8); add('kuebel', x, z + 8); },
    m(x, z) { for (const sz of [-1, 1]) for (const sx of [-1, 0, 1]) add('stand', x + sx * 5.6, z + sz * 4.6, sz > 0 ? Math.PI : 0, Math.floor(rand() * 4));
      for (let i = -3; i <= 3; i++) add('taler', x + i * 2.4, z + (i % 2 ? .6 : -.6));
      for (let i = -5; i <= 5; i++) { add('muenze', x + i * 1.5, z + 1.9); add('perle', x + i * 1.5, z - 1.9); }
      corners('laterne', x, z, 8.6); scatter('kuebel', x, z + 7.8, 4, 12); scatter('juwel', x, z - 7.8, 4, 12); },
    t(x, z) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) add('taler', x + i * 2.6, z + j * 2.6);
      ring('juwel', x, z, 5.6, 14); ring('muenze', x, z, 7.2, 24); corners('statue', x, z, 7.4); scatter('muenze', x, z, 14, 9); scatter('perle', x, z, 8, 14); },
    u(x, z) { add('uhrturm', x, z, 0); ring('muenze', x, z, 5.2, 18); ring('kuebel', x, z, 6.8, 8, .4); corners('laterne', x, z, 8.6); corners('bank', x, z, 6.6, 0); },
    w(x, z) { add('turm', x - 4.6, z + 4.4, undefined, Math.floor(rand() * 4)); add('turm', x + 4.6, z - 4.4, undefined, Math.floor(rand() * 4));
      add('brunnen', x + 5, z + 5); add('brunnen', x - 5, z - 5); ring('juwel', x, z, 2.2, 6); scatter('muenze', x, z, 18, 17); scatter('taler', x, z, 4, 15); },
    c(x, z) { add('palast', x, z, 0); corners('brunnen', x, z, 7.4); ring('juwel', x, z, 7, 20, .16); for (const s of [-1, 1]) { add('laterne', x + s * 2.4, z + 8.6); add('laterne', x + s * 2.4, z - 8.6); add('statue', x + s * 8.4, z, -s * Math.PI / 2); } }
  };
  PLAN.forEach((row, j) => [...row].forEach((c, i) => BUILD[c](BLOCKS[i], BLOCKS[j])));
  /* Straßen: Münzspur in der Mitte, Laternen am Gehweg */
  const nearCross = v => ROADS.some(r => Math.abs(v - r) < 3.6);
  for (const s of ROADS) for (const vert of [true, false]) {
    const put = (k, across, along, yaw, tint) => vert ? add(k, s + across, along, yaw, tint) : add(k, along, s + across, yaw === undefined ? undefined : yaw + Math.PI / 2, tint);
    for (let a = -59; a <= 59; a += 2.6) if (vert || !ROADS.some(r => Math.abs(a - r) < 2)) put('muenze', 0, a);
    for (let a = -58; a <= 58; a += 9.7) { if (nearCross(a)) continue; put('laterne', -2.95, a); put('poller', 2.95, a); put('poller', 2.95, a + 1.5); put('perle', 2.95, a + 3.2); }
  }
  /* Verkehr: Rechtsverkehr, alle gleich schnell. Längs- und Querstraßen sind um einen halben Block versetzt,
     dadurch treffen sich auf den Kreuzungen nie zwei Autos. Der Ort ergibt sich allein aus der Uhr (siehe drive). */
  const lanes = []; for (const s of ROADS) for (const vert of [true, false]) for (const dir of [-1, 1]) for (let n = 0; n < LOOP / 25; n++) lanes.push({ vert, dir, s: s + (vert ? -dir : dir) * 1.4, a: n * 25 + (vert ? 0 : 12.5) });
  for (let n = 0; n < 36; n++) { /* immer gleich viele Autos: die Zahl der Objekte darf nicht vom Startwert abhängen (Abgleich im Mehrspieler) */
    const lane = lanes.splice(Math.floor(rand() * lanes.length), 1)[0]; list.push({ k: 'auto', x: 0, z: 0, yaw: lane.vert ? (lane.dir > 0 ? 0 : Math.PI) : lane.dir * Math.PI / 2, tint: Math.floor(rand() * 4), lane }); }
  /* Rand: Baumreihe */
  for (let a = -59; a <= 59; a += 5.9) { if (nearCross(a)) continue; add('baum', a, -61); add('baum', a, 61); add('baum', -61, a); add('baum', 61, a); }
  return list;
}

/* ---------- Spielzustand ---------- */
/* Hunger: ab Stufe 4 verliert ein Loch laufend etwas Masse, große deutlich mehr. Punkte bleiben unberührt. */
const hunger = m => m <= 190 ? 0 : 2.6e-4 * Math.pow(m - 190, 1.5);

function create(o = {}) {
  const mode = o.demo ? 'demo' : o.mode || 'solo', demo = mode === 'demo', solo = mode === 'solo';
  const seed = o.seed === undefined ? (Math.random() * 1e9) | 0 : o.seed, rand = rng((seed ^ 0x5bd1e995) + (o.salt || 0)), n0 = clamp(o.holes || SLOTS, 1, SLOTS);
  const objects = makeCity(rng(seed)).map((d, i) => { const T = TYPES[d.k], x = clamp(d.x, -HALF + .4, HALF - .4), z = clamp(d.z, -HALF + .4, HALF - .4);
    return { i, k: d.k, lane: d.lane || null, x, z, fx: x, fz: z, yaw: d.yaw, tint: d.tint, r: T.r, h: T.h, pts: T.pts, state: 0, lean: 0, leanT: 0, dx: 0, dz: 0, touch: -1, t: 0, hole: null, ox: 0, oz: 0, back: 0, grow: 1, edge: 1, spin: 0, pred: 0 }; });
  /* state: 0 steht, 1 fällt, 2 weg */
  const cars = objects.filter(ob => ob.lane);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const starts = shuffle(STARTS.slice()), names = shuffle(NAMES.slice()); let nameAt = 0;
  const newAi = () => ({ think: rand() * .4, tx: 0, tz: 0, target: null, speed: .8 + rand() * .2, greed: .35 + rand() * .65, wob: rand() * TAU, until: 0 });
  const holes = [];
  for (let i = 0; i < n0; i++) holes.push({ slot: i, id: '', human: false, player: false, name: names[nameAt++ % names.length], color: BOT_COLORS[i], x: starts[i][0], z: starts[i][1], vx: 0, vz: 0, mass: 0, pts: 0, peak: 0, top: 0, stage: 0, R: STAGES[0][0], alive: true, wait: 0, shield: 3, life: 0, things: 0, devoured: 0, by: null, pull: null, away: false, ai: newAi(), net: null });
  const moving = new Set(), leaning = new Set(), gone = new Set();
  /* changed: Objekte, deren Darstellung einmal nachgezogen werden muss (fertig gefallen, zurückgekippt, nachgewachsen) */
  const changed = [];
  const S = { seed, mode, objects, cars, holes, me: -1, clock: 0, step: 0, over: false, overIn: 0, events: [], demo, moving, leaning, gone, changed,
    claims: new Map(), out: { eat: [], grow: [], dev: [] } };
  const emit = e => { if (S.events.length < 200) S.events.push(e); };
  const auth = () => S.mode !== 'guest', hosting = () => S.mode === 'host';
  for (const c of cars) drive(c, 0);

  /* Eigenes Loch festlegen (Platz 0 im Einzelspiel, sonst der zugeteilte Platz) */
  S.setMe = i => { S.me = i; holes.forEach((h, n) => { h.player = n === i; h.color = n === i ? PLAYER_COLOR : BOT_COLORS[n]; if (n === i) { h.human = true; h.ai = null; } }); };
  S.toBot = h => { h.human = h.player = false; h.id = ''; h.away = false; h.net = null; h.ai = newAi(); h.color = BOT_COLORS[h.slot]; const used = new Set(holes.map(q => q.name)); let n = names[nameAt++ % names.length]; for (let i = 0; i < names.length && used.has(n); i++) n = names[nameAt++ % names.length]; h.name = n; };
  S.newAi = newAi;

  function setMass(h, m) { h.mass = clamp(m, 0, MAX_PTS); let s = stageOf(h.mass);
    if (s < h.stage && h.mass > STAGES[h.stage][1] * .93) s = h.stage; /* kleiner Puffer, damit die Größe an der Grenze nicht flackert */
    if (s > h.stage && s > h.top) { h.top = s; emit({ type: 'stage', hole: h, stage: s }); } h.stage = s; }
  S.setMass = setMass;
  function addPoints(h, pts, mass) { h.pts = Math.min(MAX_PTS, h.pts + Math.max(0, Math.round(pts))); h.peak = Math.max(h.peak, h.pts); setMass(h, h.mass + mass); }

  function fall(h, ob) {
    ob.state = 1; ob.t = 0; ob.hole = h; ob.ox = ob.x - h.x; ob.oz = ob.z - h.z; ob.lean0 = ob.lean; ob.sink = ob.fall = ob.spin = ob.tip = 0; ob.dur = .5 + ob.r * .11 + (ob.h > 5 ? .35 : 0);
    const d = Math.hypot(ob.ox, ob.oz); if (d > .05) { ob.dx = -ob.ox / d; ob.dz = -ob.oz / d; } else if (!ob.dx && !ob.dz) ob.dx = 1;
    leaning.delete(ob); gone.delete(ob); moving.add(ob); emit({ type: 'eat', hole: h, ob, k: ob.k, pts: ob.pts });
  }
  function swallow(h, ob) {
    fall(h, ob);
    if (auth()) { h.things++; addPoints(h, ob.pts, ob.pts); if (hosting()) S.out.eat.push(ob.i, h.slot); }
    else { ob.pred = S.clock; S.claims.set(ob.i, S.clock); }
  }
  /* Bestätigtes Verschlucken aus dem Netz (Gast): beliebig oft anwendbar */
  S.applyEat = (slot, i) => { const ob = objects[i], h = holes[slot]; S.claims.delete(i); if (!ob || !h) return; ob.pred = 0; if (ob.state === 0) fall(h, ob); };
  S.applyGrow = i => { const ob = objects[i]; if (ob && ob.state !== 0 && !S.claims.has(i)) regrow(ob); };
  /* Meldung eines Gasts „ich habe i verschluckt“ (Host): nur gültig, wenn Größe und Abstand passen */
  S.claim = (slot, i) => { const ob = objects[i], h = holes[slot]; if (!ob || !h || !h.alive || ob.state !== 0 || !canEat(h.R * 1.03, ob.r)) return false; if (Math.hypot(ob.x - h.x, ob.z - h.z) > h.R + 4.5) return false; swallow(h, ob); return true; };

  function devour(a, b) {
    const bonus = Math.round(b.mass * .25) + 10;
    b.alive = false; b.wait = 3; b.by = b.pull = a; b.vx = b.vz = 0; a.devoured++;
    if (!(solo && b.player)) { b.pts = Math.floor(b.pts * .6); setMass(b, b.mass * .35); b.top = b.stage; }
    emit({ type: 'devour', by: a, victim: b, bonus }); addPoints(a, bonus, bonus); if (hosting()) S.out.dev.push(a.slot, b.slot, bonus);
    if (solo && b.player) S.overIn = 1.7;
  }
  S.applyDevour = (as, bs, bonus) => { const a = holes[as], b = holes[bs]; if (!a || !b || a === b || !b.alive) return; b.alive = false; b.wait = 3; b.by = b.pull = a; b.vx = b.vz = 0; emit({ type: 'devour', by: a, victim: b, bonus }); };

  /* Wiedereinstieg: je größer der Führende, desto größer der Neustart. Im Einzelspiel werden neue Rivalen mit der Zeit gefährlicher. */
  function comeback(h) {
    const me = solo ? holes[S.me] : null;
    if (me && h !== me) return Math.max(h.mass, Math.min(9000, me.mass * (.15 + rand() * (.6 + Math.min(1.4, S.clock / 300)))));
    let lead = 0; for (const q of holes) if (q !== h && q.alive) lead = Math.max(lead, q.mass);
    return Math.max(h.mass, Math.min(1500, lead * .3));
  }
  S.spot = h => {
    let best = null, bd = -1e9;
    for (let n = 0; n < 40; n++) { const x = (rand() < .5 ? ROADS[Math.floor(rand() * 4)] : (rand() - .5) * 110), z = ROADS.some(r => r === x) ? (rand() - .5) * 110 : ROADS[Math.floor(rand() * 4)];
      let m = 1e9; for (const q of holes) if (q !== h && q.alive) m = Math.min(m, Math.hypot(q.x - x, q.z - z) - q.R); if (m > bd) { bd = m; best = [x, z]; } }
    return best;
  };
  function respawn(h) {
    if (!demo) setMass(h, comeback(h)); h.top = h.stage;
    const p = S.spot(h); h.life = (h.life + 1) % 1000; S.revive(h, p[0], p[1]); h.shield = h.human ? 3.5 : 2.5;
  }
  S.revive = (h, x, z) => { h.x = x; h.z = z; h.vx = h.vz = 0; h.alive = true; h.wait = 0; h.R = STAGES[h.stage][0]; h.by = h.pull = null; h.net = null; if (h.ai) { h.ai.think = 0; h.ai.target = null; } emit({ type: 'respawn', hole: h }); };

  function think(h) {
    const ai = h.ai; ai.think = .24 + rand() * .26; ai.wob = rand() * TAU;
    let fx = 0, fz = 0, danger = false, prey = null, pd = 1e9;
    for (const q of holes) { if (q === h || !q.alive) continue; const d = Math.hypot(q.x - h.x, q.z - h.z);
      if (q.R >= h.R * BIGGER && d < q.R + 8) { const w = (q.R + 8 - d) + 1; fx += (h.x - q.x) / (d || 1) * w; fz += (h.z - q.z) / (d || 1) * w; danger = true; }
      else if (h.R >= q.R * BIGGER && q.shield <= 0 && d < h.R + 6 + ai.greed * 9 && d < pd) { prey = q; pd = d; } }
    if (danger) { const l = Math.hypot(fx, fz) || 1; let tx = h.x + fx / l * 14, tz = h.z + fz / l * 14;
      if (Math.abs(tx) > HALF - 3) { tz += (h.z >= 0 ? -1 : 1) * 14; tx = clamp(tx, -HALF + 3, HALF - 3); } if (Math.abs(tz) > HALF - 3) { tx += (h.x >= 0 ? -1 : 1) * 14; tz = clamp(tz, -HALF + 3, HALF - 3); }
      ai.tx = tx; ai.tz = tz; ai.target = null; return; }
    if (prey && rand() < .35 + ai.greed * .5) { ai.tx = prey.x + prey.vx * .4; ai.tz = prey.z + prey.vz * .4; ai.target = null; ai.think = .2; return; }
    if (ai.target && ai.target.state === 0 && canEat(h.R, ai.target.r) && S.clock < ai.until) { ai.tx = ai.target.x; ai.tz = ai.target.z; return; }
    let best = null, bv = -1;
    for (const ob of objects) { if (ob.state !== 0 || !canEat(h.R, ob.r)) continue; const dx = ob.x - h.x, dz = ob.z - h.z, v = (ob.pts + .6) / (dx * dx + dz * dz + 30) * (.65 + rand() * .7); if (v > bv) { bv = v; best = ob; } }
    ai.target = best; ai.until = S.clock + 4;
    if (best) { ai.tx = best.x; ai.tz = best.z; } else { ai.tx = (rand() - .5) * 90; ai.tz = (rand() - .5) * 90; }
  }

  const maxSpeed = h => 8.5 + h.R * .5;
  S.maxSpeed = maxSpeed;
  const limit = h => HALF - Math.min(h.R * .5, 2);
  function regrow(ob) { ob.state = 0; ob.hole = null; ob.x = ob.fx; ob.z = ob.fz; ob.grow = 0; ob.lean = ob.tip = ob.sink = ob.fall = ob.t = ob.spin = 0; ob.pred = 0; if (ob.lane) drive(ob, S.clock); gone.delete(ob); moving.add(ob); }
  S.regrow = regrow;
  S.backIn = ob => demo ? 6 : 6 + ob.r * 4 + rand() * 6; /* Münze ≈ 10 s, Haus ≈ 20 s, Palast ≈ 31 s */
  function finishFall(ob) { ob.state = 2; ob.hole = null; ob.t = 1; moving.delete(ob); leaning.delete(ob); gone.add(ob); changed.push(ob); ob.back = S.clock + S.backIn(ob); }
  S.vanish = finishFall;

  /* input: {x, z} der gewünschten Richtung, Länge 0..1 */
  S.tick = (dt, input) => {
    if (S.over) return;
    S.clock += dt; S.step++;
    if (S.overIn > 0) { S.overIn -= dt; if (S.overIn <= 0) { S.over = true; emit({ type: 'over' }); } }
    const A = auth();
    for (const h of holes) {
      if (!h.alive) { h.wait = Math.max(0, h.wait - dt); if (h.pull) { const k = Math.min(1, dt * 7); h.x += (h.pull.x - h.x) * k; h.z += (h.pull.z - h.z) * k; h.R *= 1 - Math.min(1, dt * 4); } if (h.wait <= 0 && A && !(solo && h.player)) respawn(h); continue; }
      h.shield = Math.max(0, h.shield - dt);
      if (A && !demo) { const l = hunger(h.mass) * dt; if (l > 0) setMass(h, h.mass - l); }
      h.R += (STAGES[h.stage][0] - h.R) * Math.min(1, dt * 6);
      const m = limit(h);
      if (h.net && !h.player) { /* anderer Mensch bzw. beim Gast jedes fremde Loch: letzte Meldung fortschreiben und weich nachziehen */
        const N = h.net; N.age += dt; const run = Math.min(N.age, .8), tx = clamp(N.x + N.vx * run, -m, m), tz = clamp(N.z + N.vz * run, -m, m), k = 1 - Math.exp(-dt * 11);
        if (!A && Math.hypot(tx - h.x, tz - h.z) > 18) { h.x = tx; h.z = tz; } /* weit daneben (Neubeitritt, lange Pause): springen statt rutschen; der Host lässt Menschen nie springen */
        let sx = (tx - h.x) * k, sz = (tz - h.z) * k; const l = Math.hypot(sx, sz), cap = maxSpeed(h) * 2.4 * dt; if (l > cap) { sx *= cap / l; sz *= cap / l; }
        h.x += sx; h.z += sz; h.vx = N.age < .8 ? N.vx : 0; h.vz = N.age < .8 ? N.vz : 0; continue; }
      let ix = 0, iz = 0, speed = maxSpeed(h);
      if (h.player) { if (input) { ix = input.x; iz = input.z; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } } }
      else if (h.ai && A) { const ai = h.ai; ai.think -= dt; if (ai.think <= 0) think(h);
        const dx = ai.tx - h.x, dz = ai.tz - h.z, d = Math.hypot(dx, dz); if (d > .15) { const w = Math.sin(S.clock * 2.3 + ai.wob) * .22, f = Math.min(1, d / 1.2) / d; ix = (dx - dz * w) * f; iz = (dz + dx * w) * f; } else ai.think = Math.min(ai.think, .05);
        speed *= ai.speed; }
      const k = Math.min(1, dt * 12); h.vx += (ix * speed - h.vx) * k; h.vz += (iz * speed - h.vz) * k;
      h.x = clamp(h.x + h.vx * dt, -m, m); h.z = clamp(h.z + h.vz * dt, -m, m);
    }
    /* Löcher gegeneinander: verschlucken (nur wer entscheidet) oder sanft abstoßen (nur Löcher, die hier bewegt werden) */
    for (let i = 0; i < holes.length; i++) for (let j = i + 1; j < holes.length; j++) {
      let a = holes[i], b = holes[j]; if (!a.alive || !b.alive) continue; if (b.R > a.R) { const t = a; a = b; b = t; }
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01;
      if (a.R >= b.R * BIGGER) { if (A && b.shield <= 0 && d <= a.R - b.R * .35) devour(a, b); }
      else { const min = (a.R + b.R) * .92; if (d < min) { const p = (min - d) * .5; if (!a.net) { a.x -= dx / d * p; a.z -= dz / d * p; } if (!b.net) { b.x += dx / d * p; b.z += dz / d * p; } } }
    }
    for (const c of cars) if (c.state === 0) drive(c, S.clock);
    /* Objekte: Rand, Kippen, Verschlucken */
    for (const h of holes) {
      if (!h.alive) continue; const R = h.R, mine = !h.net;
      for (const ob of objects) {
        if (ob.state !== 0) continue; const dx = h.x - ob.x, reach = R + ob.r * .6; if (dx > reach || dx < -reach) continue; const dz = h.z - ob.z; if (dz > reach || dz < -reach) continue;
        const d = Math.hypot(dx, dz); if (d > reach || ob.grow < .5) continue;
        const ok = canEat(R, ob.r);
        if (ok && mine && d <= R - ob.r * (ob.r < 1 ? .12 : .42)) { swallow(h, ob); continue; }
        const over = clamp((reach - d) / (ob.r * 1.2), 0, 1), lean = over * (ok ? .5 : ob.r > R * 2.4 ? .035 : .11);
        if (ob.touch !== S.step || lean > ob.leanT) { ob.leanT = lean; ob.dx = dx / (d || 1); ob.dz = dz / (d || 1); ob.big = !ok; }
        ob.touch = S.step; leaning.add(ob);
      }
    }
    for (const ob of leaning) { const target = ob.touch === S.step ? ob.leanT : 0; ob.lean += (target - ob.lean) * Math.min(1, dt * 10); if (target === 0 && ob.lean < .004) { ob.lean = 0; leaning.delete(ob); changed.push(ob); } }
    for (const ob of moving) {
      if (ob.state === 1) { /* Fall: erst über den Rand kippen, dann im Strudel in die Tiefe */
        ob.t += dt; const p = Math.min(1, ob.t / ob.dur), late = ob.h > 5 ? .3 : .16, pull = 1 - Math.pow(1 - Math.min(1, p * 1.4), 2), h = ob.hole;
        ob.spin = p * p * (ob.r < 1 ? 4.2 : ob.r < 2 ? 2.4 : 1); const c = Math.cos(ob.spin), s = Math.sin(ob.spin), q = 1 - pull;
        ob.x = h.x + (ob.ox * c - ob.oz * s) * q; ob.z = h.z + (ob.ox * s + ob.oz * c) * q;
        ob.tip = (ob.lean0 || 0) + (ob.h > 5 ? p * p * 1.05 + p * .15 : p * p * 2.1 + p * .35); ob.fall = Math.max(0, p - late) / (1 - late); ob.sink = -(ob.h + 2.5) * ob.fall * ob.fall;
        if (p >= 1) finishFall(ob); }
      else if (ob.state === 0) { ob.grow = Math.min(1, ob.grow + dt * 1.7); if (ob.grow >= 1) { moving.delete(ob); changed.push(ob); } }
    }
    if (S.step % 30 === 0) {
      /* Nachwachsen: erst wenn kein Loch in der Nähe ist (bei Menschen: außer Sicht), nach langer Wartezeit reicht etwas Abstand */
      if (A) for (const ob of gone) { if (S.clock < ob.back) continue; if (ob.lane) drive(ob, S.clock); else { ob.x = ob.fx; ob.z = ob.fz; } const late = S.clock > ob.back + 12;
        if (holes.some(h => h.alive && Math.hypot(h.x - ob.x, h.z - ob.z) < h.R + (h.human && !late ? clamp(13 + h.R * 2.4, 15, 28) : 5))) continue;
        regrow(ob); if (hosting()) S.out.grow.push(ob.i); }
      else for (const [i, t] of S.claims) if (S.clock - t > 2.5) { S.claims.delete(i); const ob = objects[i]; if (ob.state !== 0 && ob.pred) regrow(ob); } /* vom Host nie bestätigt: steht wieder da */
    }
  };

  /* Welche Objekte fehlen gerade? Sechs je Zeichen, für den regelmäßigen Abgleich */
  S.mask = () => { let s = ''; for (let i = 0; i < objects.length; i += 6) { let v = 0; for (let b = 0; b < 6 && i + b < objects.length; b++) if (objects[i + b].state !== 0) v |= 1 << b; s += AB[v]; } return s; };
  S.applyMask = m => { let fixed = 0; for (let i = 0; i < objects.length; i++) { const ob = objects[i], off = (AB.indexOf(m[(i / 6) | 0]) >> (i % 6)) & 1;
    if (off) S.claims.delete(i);
    if (off && ob.state === 0) { finishFall(ob); fixed++; } else if (!off && ob.state !== 0 && !S.claims.has(i)) { regrow(ob); fixed++; } } return fixed; };
  S.maskLen = Math.ceil(objects.length / 6);

  /* Rangliste: nach Punkten, bei Gleichstand gewinnt der Spieler */
  S.ranking = () => holes.slice().sort((a, b) => b.pts - a.pts || (b.player ? 1 : 0) - (a.player ? 1 : 0) || a.slot - b.slot);
  if (solo) { S.setMe(0); holes[0].name = 'Du'; }
  return S;
}
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

const API = { create, makeCity, rng, TYPES, STAGES, stageOf, canEat, hunger, BIGGER, HALF, STEP, SLOTS, MAX_PTS, ROADS, BLOCKS, PLAN };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SchlundWelt = API;
})(typeof window !== 'undefined' ? window : globalThis);
