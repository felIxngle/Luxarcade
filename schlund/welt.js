/* Goldschlund – Spiellogik ohne Grafik: Miniaturstadt, Löcher, Kippen und Verschlucken, Bots, Rundenzeit.
   Läuft im Browser (window.SchlundWelt) und in Node (module.exports), damit sich die Balance simulieren lässt. */
(root => {
'use strict';
const HALF = 62, ROUND = 120, STEP = 1 / 60, TAU = Math.PI * 2;

/* r = Grundflächen-Radius (entscheidet, ob das Loch groß genug ist), h = Höhe, pts = Punkte */
const TYPES = {
  muenze: { r: .36, h: .25, pts: 1, again: true }, perle: { r: .34, h: .7, pts: 1, again: true }, poller: { r: .34, h: .9, pts: 1, again: true },
  juwel: { r: .45, h: .8, pts: 2, again: true }, kuebel: { r: .55, h: 1.2, pts: 2, again: true },
  taler: { r: .68, h: .8, pts: 3, again: true }, laterne: { r: .65, h: 2.7, pts: 3, again: true },
  bank: { r: .95, h: 1.1, pts: 5 }, baum: { r: 1.15, h: 3.2, pts: 7 }, statue: { r: 1.35, h: 3.4, pts: 10 },
  stand: { r: 1.6, h: 2.6, pts: 13 }, brunnen: { r: 1.8, h: 2.6, pts: 16 }, auto: { r: 1.75, h: 1.6, pts: 16 },
  pavillon: { r: 2.5, h: 4.4, pts: 30 }, haus: { r: 2.85, h: 5.6, pts: 36 },
  turm: { r: 3.1, h: 11, pts: 55 }, villa: { r: 3.6, h: 5.4, pts: 60 }, uhrturm: { r: 3.7, h: 13, pts: 80 },
  palast: { r: 5.5, h: 10, pts: 180 }
};

/* Größenstufen: [Radius, benötigte Punkte, Name] */
const STAGES = [[.95, 0, 'Kiesel'], [1.35, 15, 'Taler'], [1.85, 55, 'Rubin'], [2.45, 160, 'Karosse'], [3.15, 370, 'Pavillon'], [3.95, 720, 'Palazzo'], [4.85, 1200, 'Turmschlucker'], [6, 1900, 'Goldschlund']];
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
  /* Straßen: Münzspur in der Mitte, geparkte Oldtimer, Laternen am Gehweg */
  const nearCross = v => ROADS.some(r => Math.abs(v - r) < 3.6);
  for (const s of ROADS) for (const vert of [true, false]) {
    const put = (k, across, along, yaw, tint) => vert ? add(k, s + across, along, yaw, tint) : add(k, along, s + across, yaw === undefined ? undefined : yaw + Math.PI / 2, tint);
    for (let a = -59; a <= 59; a += 2.6) if (vert || !ROADS.some(r => Math.abs(a - r) < 2)) put('muenze', 0, a);
    for (let a = -55; a <= 55; a += 7.4) { if (nearCross(a) || rand() < .35) continue; const side = rand() < .5 ? -1 : 1; put('auto', side * 1.55, a, side > 0 ? 0 : Math.PI, Math.floor(rand() * 4)); }
    for (let a = -58; a <= 58; a += 9.7) { if (nearCross(a)) continue; put('laterne', -2.95, a); put('poller', 2.95, a); put('poller', 2.95, a + 1.5); put('perle', 2.95, a + 3.2); }
  }
  /* Rand: Baumreihe */
  for (let a = -59; a <= 59; a += 5.9) { if (nearCross(a)) continue; add('baum', a, -61); add('baum', a, 61); add('baum', -61, a); add('baum', 61, a); }
  return list;
}

/* ---------- Spielzustand ---------- */
function create(o = {}) {
  const seed = o.seed === undefined ? (Math.random() * 1e9) | 0 : o.seed, rand = rng(seed), bots = clamp(o.bots === undefined ? 4 : o.bots, 1, 5), demo = !!o.demo;
  const objects = makeCity(rand).map((d, i) => { const T = TYPES[d.k]; return { i, k: d.k, x: clamp(d.x, -HALF + .4, HALF - .4), z: clamp(d.z, -HALF + .4, HALF - .4), yaw: d.yaw, tint: d.tint, r: T.r, h: T.h, pts: T.pts, state: 0, lean: 0, leanT: 0, dx: 0, dz: 0, touch: -1, t: 0, hole: null, ox: 0, oz: 0, back: 0, grow: 1 }; });
  /* state: 0 steht, 1 fällt, 2 weg */
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const starts = shuffle(STARTS.slice()), names = shuffle(NAMES.slice());
  const holes = [];
  for (let i = 0; i <= bots; i++) { const me = i === 0 && !demo;
    holes.push({ id: i, player: me, name: me ? 'Du' : names[i], color: me ? PLAYER_COLOR : BOT_COLORS[(i - 1 + BOT_COLORS.length) % BOT_COLORS.length], x: starts[i][0], z: starts[i][1], vx: 0, vz: 0, pts: 0, stage: 0, R: STAGES[0][0], alive: true, wait: 0, shield: 3, things: 0, devoured: 0, by: null,
      ai: me ? null : { think: rand() * .4, tx: 0, tz: 0, target: null, speed: .76 + rand() * .18, greed: .35 + rand() * .65, wob: rand() * TAU, until: 0 } }); }
  const moving = new Set(), leaning = new Set(), gone = new Set();
  /* changed: Objekte, deren Darstellung einmal nachgezogen werden muss (fertig gefallen, zurückgekippt, nachgewachsen) */
  const changed = [];
  const S = { seed, objects, holes, time: ROUND, clock: 0, step: 0, over: false, events: [], demo, moving, leaning, changed };
  const emit = e => { if (S.events.length < 200) S.events.push(e); };

  function addPoints(h, n) { h.pts += n; const s = stageOf(h.pts); if (s > h.stage) { h.stage = s; emit({ type: 'stage', hole: h, stage: s }); } else h.stage = s; }

  function swallow(h, ob) {
    ob.state = 1; ob.t = 0; ob.hole = h; ob.ox = ob.x - h.x; ob.oz = ob.z - h.z; ob.fx = ob.x; ob.fz = ob.z; ob.lean0 = ob.lean; ob.sink = 0; ob.fall = 0;
    const d = Math.hypot(ob.ox, ob.oz); if (d > .05) { ob.dx = -ob.ox / d; ob.dz = -ob.oz / d; } else if (!ob.dx && !ob.dz) { ob.dx = 1; }
    leaning.delete(ob); moving.add(ob); h.things++; addPoints(h, ob.pts); emit({ type: 'eat', hole: h, k: ob.k, pts: ob.pts });
  }

  function devour(a, b) {
    const bonus = Math.round(b.pts * .25) + 10;
    b.alive = false; b.wait = 3; b.by = a; b.pts = Math.floor(b.pts * .6); b.stage = stageOf(b.pts); b.vx = b.vz = 0; b.pull = a;
    a.devoured++; emit({ type: 'devour', by: a, victim: b, bonus }); addPoints(a, bonus);
  }

  function respawn(h) {
    let best = null, bd = -1;
    for (let n = 0; n < 40; n++) { const x = (rand() < .5 ? ROADS[Math.floor(rand() * 4)] : (rand() - .5) * 110), z = ROADS.some(r => r === x) ? (rand() - .5) * 110 : ROADS[Math.floor(rand() * 4)];
      let m = 1e9; for (const o of holes) if (o !== h && o.alive) m = Math.min(m, Math.hypot(o.x - x, o.z - z) - o.R); if (m > bd) { bd = m; best = [x, z]; } }
    h.x = best[0]; h.z = best[1]; h.alive = true; h.R = STAGES[h.stage][0]; h.shield = 2.5; h.by = h.pull = null; if (h.ai) { h.ai.think = 0; h.ai.target = null; }
    emit({ type: 'respawn', hole: h });
  }

  function think(h) {
    const ai = h.ai; ai.think = .24 + rand() * .26; ai.wob = rand() * TAU;
    let fx = 0, fz = 0, danger = false, prey = null, pd = 1e9;
    for (const o of holes) { if (o === h || !o.alive) continue; const d = Math.hypot(o.x - h.x, o.z - h.z);
      if (o.R >= h.R * 1.18 && d < o.R + 8) { const w = (o.R + 8 - d) + 1; fx += (h.x - o.x) / (d || 1) * w; fz += (h.z - o.z) / (d || 1) * w; danger = true; }
      else if (h.R >= o.R * 1.18 && o.shield <= 0 && d < h.R + 6 + ai.greed * 9 && d < pd) { prey = o; pd = d; } }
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

  /* input: {x, z} der gewünschten Richtung, Länge 0..1 */
  S.tick = (dt, input) => {
    if (S.over) return;
    S.clock += dt; S.step++;
    if (!demo) { S.time = Math.max(0, S.time - dt); }
    for (const h of holes) {
      if (!h.alive) { h.wait -= dt; if (h.pull) { const k = Math.min(1, dt * 7); h.x += (h.pull.x - h.x) * k; h.z += (h.pull.z - h.z) * k; h.R *= 1 - Math.min(1, dt * 4); } if (h.wait <= 0) respawn(h); continue; }
      h.shield = Math.max(0, h.shield - dt);
      h.R += (STAGES[h.stage][0] - h.R) * Math.min(1, dt * 6);
      let ix = 0, iz = 0, speed = 8.2 + h.R * .8;
      if (h.player) { if (input) { ix = input.x; iz = input.z; const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } } }
      else { const ai = h.ai; ai.think -= dt; if (ai.think <= 0) think(h);
        const dx = ai.tx - h.x, dz = ai.tz - h.z, d = Math.hypot(dx, dz); if (d > .15) { const w = Math.sin(S.clock * 2.3 + ai.wob) * .22, f = Math.min(1, d / 1.2) / d; ix = (dx - dz * w) * f; iz = (dz + dx * w) * f; } else ai.think = Math.min(ai.think, .05);
        speed *= ai.speed; }
      const k = Math.min(1, dt * 12); h.vx += (ix * speed - h.vx) * k; h.vz += (iz * speed - h.vz) * k;
      const m = HALF - Math.min(h.R * .5, 2);
      h.x = clamp(h.x + h.vx * dt, -m, m); h.z = clamp(h.z + h.vz * dt, -m, m);
    }
    /* Lochgegen­einander: verschlucken oder sanft abstoßen */
    for (let i = 0; i < holes.length; i++) for (let j = i + 1; j < holes.length; j++) {
      let a = holes[i], b = holes[j]; if (!a.alive || !b.alive) continue; if (b.R > a.R) { const t = a; a = b; b = t; }
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01;
      if (a.R >= b.R * 1.18 && b.shield <= 0) { if (d <= a.R - b.R * .35) devour(a, b); }
      else if (a.R < b.R * 1.18) { const min = (a.R + b.R) * .92; if (d < min) { const p = (min - d) * .5; a.x -= dx / d * p; a.z -= dz / d * p; b.x += dx / d * p; b.z += dz / d * p; } }
    }
    /* Objekte: Rand, Kippen, Verschlucken */
    for (const h of holes) {
      if (!h.alive) continue; const R = h.R;
      for (const ob of objects) {
        if (ob.state !== 0) continue; const dx = h.x - ob.x, reach = R + ob.r * .6; if (dx > reach || dx < -reach) continue; const dz = h.z - ob.z; if (dz > reach || dz < -reach) continue;
        const d = Math.hypot(dx, dz); if (d > reach) continue;
        const ok = canEat(R, ob.r);
        if (ok && d <= R - ob.r * .42) { swallow(h, ob); continue; }
        const over = clamp((reach - d) / (ob.r * 1.2), 0, 1), lean = over * (ok ? .5 : ob.r > R * 2.4 ? .035 : .11);
        if (ob.touch !== S.step || lean > ob.leanT) { ob.leanT = lean; ob.dx = dx / (d || 1); ob.dz = dz / (d || 1); ob.big = !ok; }
        ob.touch = S.step; leaning.add(ob);
      }
    }
    for (const ob of leaning) { const target = ob.touch === S.step ? ob.leanT : 0; ob.lean += (target - ob.lean) * Math.min(1, dt * 10); if (target === 0 && ob.lean < .004) { ob.lean = 0; leaning.delete(ob); changed.push(ob); } }
    for (const ob of moving) {
      if (ob.state === 1) { /* Fall: erst über den Rand kippen, dann in die Tiefe */
        const dur = .5 + ob.r * .11; ob.t += dt; const p = Math.min(1, ob.t / dur), pull = 1 - Math.pow(1 - Math.min(1, p * 1.5), 2), h = ob.hole;
        ob.x = h.x + ob.ox * (1 - pull); ob.z = h.z + ob.oz * (1 - pull); ob.tip = (ob.lean0 || 0) + p * p * 2.1 + p * .35; ob.fall = Math.max(0, p - .18) / .82; ob.sink = -(ob.h + 2.5) * ob.fall * ob.fall;
        if (p >= 1) { ob.state = 2; ob.hole = null; moving.delete(ob); gone.add(ob); changed.push(ob); ob.back = TYPES[ob.k].again && !demo ? S.clock + 20 + rand() * 12 : demo ? S.clock + 6 : 0; } }
      else if (ob.state === 0) { ob.grow = Math.min(1, ob.grow + dt * 2.5); if (ob.grow >= 1) { moving.delete(ob); changed.push(ob); } }
    }
    /* Kleinkram wächst nach, sobald kein Loch in der Nähe ist */
    if (S.step % 30 === 0) for (const ob of gone) { if (!ob.back || S.clock < ob.back || holes.some(h => h.alive && Math.hypot(h.x - ob.x, h.z - ob.z) < h.R + 4)) continue;
      ob.state = 0; ob.x = ob.fx; ob.z = ob.fz; ob.grow = 0; ob.lean = ob.tip = ob.sink = ob.fall = 0; gone.delete(ob); moving.add(ob); }
    if (!demo && S.time <= 0) { S.over = true; emit({ type: 'over' }); }
  };

  /* Rangliste: nach Punkten, bei Gleichstand gewinnt der Spieler */
  S.ranking = () => holes.slice().sort((a, b) => b.pts - a.pts || (b.player ? 1 : 0) - (a.player ? 1 : 0) || a.id - b.id);
  return S;
}

const API = { create, makeCity, rng, TYPES, STAGES, stageOf, canEat, HALF, ROUND, STEP, ROADS, BLOCKS, PLAN };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SchlundWelt = API;
})(typeof window !== 'undefined' ? window : globalThis);
