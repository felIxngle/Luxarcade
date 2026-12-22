/* Goldschlund – Mehrspieler-Netz über net.js (Supabase Broadcast, mit ?local BroadcastChannel).
   Aufteilung: Jeder Mensch meldet nur sein eigenes Loch (Ort, Tempo, „ich habe Objekt i geschluckt“). Der Host prüft das,
   steuert die Bots und entscheidet über Verschlucken, Größe und Punkte. Die Stadt entsteht überall aus demselben Startwert,
   der Verkehr aus derselben Uhr, beides kostet daher keine Nachrichten.
   Nachrichten (alle Zahlen ganzzahlig, Orte ×20):
     j  Beitritt      {i,k,a,v}            k = Tab-Schlüssel, damit ein Neuladen die eigenen Punkte zurückbringt
     x  Ablehnung     {to,h,g,w}           1 = voll, 2 = andere Version
     p  eigenes Loch  {i,g,n,d:[x,z,vx,vz,life],e:[Objekte]}
     s  Host, laufend {h,g,n,c,m:[[platz,x,z,vx,vz]],q:[[platz,masse,punkte,lebt,warten,schild]],e:[objekt,platz,…],w:[Objekte],k:[[wer,wen,bonus]]}
     f  Host, Abgleich{h,g,n,c,seed,o:Maske,r:[Plätze]}   alle 4 s und nach Beitritt; heilt jede verlorene Nachricht
     h  Übergabe      {h,g,w}              Host gibt an Spieler w ab
     b  Tschüss       {i}
   Alle Ereignisse sind idempotent (absolute Stände, Objekt-Nummern) und dürfen doppelt oder gar nicht ankommen.
   SICHERHEIT (ehrlich, wie in mp.js): Broadcast ist ein offener Kanal. Wer den Raumcode kennt, kann sich als jemand anderes
   ausgeben. Geprüft werden Form, Wertebereiche, Reihenfolge, Tempo und Reichweite – echte Absicherung bräuchte einen Server. */
(root => {
'use strict';
const VER = 1, Q = 20, SLOTS = 6, FULL_MS = 4000, AWAY_MS = 3000, DROP_MS = 11000, HOST_MS = 3200, KEEP_MS = 180000;
const CODE_LEN = 7, CODE_AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; /* wie mp.js: 24^7 ≈ 4,6 Mrd. Codes */
const newCode = () => { const out = []; while (out.length < CODE_LEN) for (const v of crypto.getRandomValues(new Uint8Array(12))) if (v < 240 && out.length < CODE_LEN) out.push(CODE_AB[v % 24]); return out.join(''); };
const okCode = c => typeof c === 'string' && new RegExp('^[' + CODE_AB + ']{' + CODE_LEN + '}$').test(c);
/* Namen: Steuer-, Richtungs- und unsichtbare Zeichen raus, höchstens 14 Zeichen. Ausgabe nur über Canvas-Text und textContent. */
const cleanName = (v, max = 14) => Array.from(String(v == null ? '' : v).slice(0, 80).replace(/[\u0000-\u001F\u007F-\u009F\u00AD\u061C\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF\uFFF0-\uFFFF<>]/g, '').replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim();
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const okId = v => typeof v === 'string' && /^[a-z0-9]{4,16}$/.test(v);
const okKey = v => typeof v === 'string' && /^[a-z0-9]{12,24}$/.test(v);
const ints = (a, max, lo, hi) => Array.isArray(a) && a.length <= max && a.every(v => int(v, lo, hi));
const P = 63 * Q, V = 24 * Q, C_MAX = 1e10;
const r = v => Math.round(v * Q);

/* o: { W, net, code, create, name, key, now, on: { ready, note, link, reject } } */
function open(o) {
  const { W, code } = o, on = o.on || {}, now = o.now || (() => performance.now()), call = (f, ...a) => { if (typeof f === 'function') f(...a); };
  const id = o.id || o.net.id, NOBJ = W.create({ seed: 1, mode: 'guest' }).objects.length, MASK = Math.ceil(NOBJ / 6), MASK_RE = new RegExp('^[A-Za-z0-9_-]{' + MASK + '}$');
  let ch = null, S = null, role = 'join', hostId = '', epoch = 0, seq = Math.max(0, Math.floor((Date.now() / 1000 - 1.7e9) * 5)), hostSeq = -1, link = 'wait', linkAt = now(), closed = false, hidden = false;
  let people = []; /* Menschen: {id, slot, order, seen, seq, key, name} */
  let hostSeen = now(), sendAt = 0, fullAt = 0, joinAt = 0, started = now(), lastF = 0, orderNo = 0, outsideAt = 0, retryAt = 0, reopening = false, yieldAt = 0;
  /* kept: Punkte von Weggegangenen · keys: Kennung → Tab-Schlüssel aus Beitritten, falls dieser Teilnehmer später Host wird */
  const kept = new Map(), keys = new Map(), sent = [], joins = [], mine = { x: 0, z: 0, vx: 0, vz: 0, at: -1e9 }, shown = new Map();
  const stats = { out: 0, in: 0, bytesOut: 0, since: now(), maxOut: 0, byType: {} };
  const send = m => { if (!ch || closed) return; stats.out++; stats.byType[m.t] = (stats.byType[m.t] || 0) + 1; if (o.measure) { const l = JSON.stringify(m).length; stats.bytesOut += l; stats.maxOut = Math.max(stats.maxOut, l); } ch.send(m); };
  const person = i => people.find(p => p.id === i), note = (t, hot) => call(on.note, t, !!hot);
  const setLink = s => { if (s !== link) { link = s; linkAt = now(); call(on.link, s); } };
  const newEpoch = () => Math.max(epoch + 1, Math.floor(Date.now() / 1000));
  /* Sendetakt: höchstens 9 je Sekunde, bei vollem Raum weniger. Jede Nachricht wird an alle anderen zugestellt und zählt dort
     mit (n Menschen × n Zustellungen), so bleibt ein Raum bei höchstens rund 100 gezählten Nachrichten je Sekunde. */
  const pace = () => { const n = Math.max(2, people.length); return Math.max(110, n * n * 1000 / 100); };

  function connect() {
    const my = {}; reopening = false; ch = null; const c = o.net.open('gs-' + code, m => { if (!closed && connect.cur === my) receive(m); }, st => { if (closed || connect.cur !== my) return;
      if (st === 'ok') { setLink('ok'); hostSeen = now(); joinAt = 0; if (role === 'host') fullAt = 0; } else { setLink('lost'); retryAt = now() + 5000; } });
    connect.cur = my; ch = c;
  }
  function reconnect() { if (reopening || closed) return; reopening = true; connect.cur = null; try { ch && ch.close(); } catch (e) {} ch = null; setTimeout(() => { if (!closed) connect(); }, 700); retryAt = now() + 9000; }

  /* ---------- Aufbau ---------- */
  function begin(seed, mode) { S = W.create({ seed, mode, salt: (Math.random() * 1e9) | 0 }); shown.clear(); }
  function found() { /* Raum eröffnen */
    epoch = newEpoch(); role = 'host'; hostId = id; begin((Math.random() * 1e9) | 0, 'host'); S.setMe(0); const h = S.holes[0]; h.id = id; h.name = o.name; h.shield = 5;
    people = [{ id, slot: 0, order: orderNo = 1, seen: now(), seq: -1, key: o.key, name: o.name }]; fullAt = 0; call(on.ready, S);
  }
  const flags = h => [h.slot, Math.round(h.mass), h.pts, h.alive ? 1 : 0, Math.ceil(h.wait * 10), Math.ceil(h.shield * 10)];
  function sendFull() { fullAt = now() + FULL_MS; hostSeqOut++;
    send({ t: 'f', v: VER, h: id, g: epoch, n: hostSeqOut, c: Math.round(S.clock * 100), seed: S.seed, o: S.mask(), r: S.holes.map(h => { const p = h.human ? people.find(q => q.slot === h.slot) : null;
      return [h.slot, p ? p.id : '', h.name, p ? p.order : 0, h.life, h.things, h.devoured, h.away ? 1 : 0, r(h.x), r(h.z), r(h.vx), r(h.vz), ...flags(h).slice(1)]; }) }); }
  let hostSeqOut = 0;

  /* ---------- Host ---------- */
  function hostSend(t) {
    if (t >= fullAt) sendFull();
    if (t < sendAt) return; const O = S.out, m = [], q = [];
    for (const h of S.holes) {
      let k = shown.get(h.slot); if (!k) shown.set(h.slot, k = { x: 1e9, z: 0, vx: 0, vz: 0, at: -1e9, f: '', life: -1 });
      if (h.alive && !(h.human && !h.player)) { const run = Math.min(.8, (t - k.at) / 1000), off = Math.hypot(k.x + k.vx * run - h.x, k.z + k.vz * run - h.z);
        if (off > .3 + h.R * .05 || t - k.at > 900 || k.life !== h.life) { m.push([h.slot, r(h.x), r(h.z), r(h.vx), r(h.vz)]); Object.assign(k, { x: h.x, z: h.z, vx: h.vx, vz: h.vz, at: t }); } }
      const f = Math.round(Math.log(h.mass + 20) / .015) + '|' + h.pts + '|' + h.alive + '|' + h.life; if (f !== k.f) { k.f = f; const row = flags(h); if (h.life !== k.life) { k.life = h.life; row.push(h.life, r(h.x), r(h.z)); } q.push(row); }
    }
    if (!m.length && !q.length && !O.eat.length && !O.grow.length && !O.dev.length && t - lastS < 900) return;
    if (people.length < 2 && t - lastS < 900) { O.eat.length = O.grow.length = O.dev.length = 0; for (const k of shown.values()) k.at = -1e9; return; } /* allein im Raum: nur Lebenszeichen */
    sendAt = t + pace(); lastS = t; hostSeqOut++; const msg = { t: 's', h: id, g: epoch, n: hostSeqOut, c: Math.round(S.clock * 100) };
    if (m.length) msg.m = m; if (q.length) msg.q = q; if (O.eat.length) msg.e = O.eat.splice(0, 160); if (O.grow.length) msg.w = O.grow.splice(0, 120);
    if (O.dev.length) { msg.k = []; while (O.dev.length) msg.k.push(O.dev.splice(0, 3)); } send(msg);
  }
  let lastS = 0;
  function drop(p, why) { /* Mensch geht: Punkte kurz aufheben, Platz übernimmt ein Bot */
    const h = S.holes[p.slot]; people = people.filter(q => q !== p); if (h) { const k = { pts: h.pts, mass: h.mass, peak: h.peak, things: h.things, devoured: h.devoured, at: now() }; kept.set(p.id, k); if (p.key || keys.get(p.id)) kept.set(p.key || keys.get(p.id), k); note(h.name + why); S.toBot(h); h.pts = Math.floor(h.pts * .5); } fullAt = 0; }
  function admit(m, t) {
    while (joins.length && t - joins[0] > 10000) joins.shift(); if (joins.length >= 15) return; joins.push(t);
    if (m.v !== VER) { send({ t: 'x', to: m.i, h: id, g: epoch, w: 2 }); return; }
    const old = person(m.i); if (old) { old.seen = t; if (t - lastF > 600) { lastF = t; sendFull(); } return; }
    const twin = people.find(p => (p.key || keys.get(p.id)) === m.k && p.id !== m.i && p.id !== id && t - p.seen > 1500); if (twin) { twin.id = m.i; twin.seen = t; twin.seq = -1; S.holes[twin.slot].id = m.i; lastF = t; sendFull(); return; } /* Neuladen im selben Tab */
    if (people.length >= SLOTS) { send({ t: 'x', to: m.i, h: id, g: epoch, w: 1 }); return; }
    const free = S.holes.filter(h => !h.human).sort((a, b) => a.mass - b.mass)[0]; if (!free) return;
    const back = kept.get(m.k) || kept.get(m.i); for (const [k, v] of kept) if (v === back) kept.delete(k); let lead = 0; for (const h of S.holes) lead = Math.max(lead, h.mass);
    S.toBot(free); free.human = true; free.ai = null; free.id = m.i; free.name = uniq(cleanName(m.a) || 'Gast', free); free.pts = back ? back.pts : 0; free.peak = back ? back.peak : 0; free.things = back ? back.things : 0; free.devoured = back ? back.devoured : 0;
    free.mass = 0; free.stage = free.top = 0; S.setMass(free, back ? back.mass : Math.min(1500, lead * .3)); free.top = free.stage; S.events = S.events.filter(e => !(e.type === 'stage' && e.hole === free)); free.life = (free.life + 1) % 1000;
    const at = S.spot(free); S.revive(free, at[0], at[1]); free.shield = 5; free.net = { x: at[0], z: at[1], vx: 0, vz: 0, age: 0 };
    people.push({ id: m.i, slot: free.slot, order: ++orderNo, seen: t, seq: -1, key: m.k, name: free.name }); note(free.name + ' ist dabei', true); lastF = t; sendFull();
  }
  const uniq = (n, h) => { let x = n, i = 2; while (S.holes.some(q => q !== h && q.name === x)) x = Array.from(n).slice(0, 12).join('') + ' ' + i++; return x; };
  function hostWatch(t) {
    for (const p of people.slice()) { if (p.id === id) continue; const h = S.holes[p.slot], quiet = t - p.seen; h.away = quiet > AWAY_MS; if (quiet > DROP_MS) drop(p, ' ist weg'); }
    for (const [k, v] of kept) if (t - v.at > KEEP_MS) kept.delete(k);
  }
  /* lonely: übernommen, ohne sonst jemanden zu hören. Vielleicht ist nur die eigene Leitung tot (Handy war gesperrt) und die anderen
     spielen längst weiter. Dann keine Stände senden, nur anklopfen; meldet sich ein Host mit ebenso weiter Uhr, gilt dessen Welt. */
  let lonely = false, knockAt = 0;
  function promote(given) { /* Host übernehmen */
    lonely = !given && !people.some(p => p.id !== id && p.id !== hostId && now() - p.seen < 4500);
    epoch = newEpoch(); role = 'host'; hostId = id; hostSeqOut = 0; S.mode = 'host'; S.claims.clear(); S.out.eat.length = S.out.grow.length = S.out.dev.length = 0; shown.clear(); const t = now();
    for (const h of S.holes) if (!h.human) { h.net = null; h.ai = S.newAi(); }
    for (const ob of S.gone) ob.back = S.clock + Math.random() * S.backIn(ob);
    for (const p of people) { p.seen = p.seen > t - AWAY_MS ? t : t - AWAY_MS; orderNo = Math.max(orderNo, p.order); }
    note('Du leitest jetzt den Raum', true); fullAt = 0; if (!lonely) hostSend(t);
  }
  function heir() { const t = now(); return people.filter(p => p.id !== id && t - p.seen < AWAY_MS).sort((a, b) => a.order - b.order)[0] || null; }
  function handOver() { const w = role === 'host' && heir(); if (!w) return false; sendFull(); send({ t: 'h', h: id, g: epoch, n: ++hostSeqOut, w: w.id }); role = 'guest'; S.mode = 'guest'; hostId = w.id; hostSeq = -1; hostSeen = now(); for (const h of S.holes) if (!h.player) { h.ai = null; h.net = { x: h.x, z: h.z, vx: 0, vz: 0, age: 9 }; } return true; }

  /* ---------- Gast ---------- */
  function guestSend(t) {
    const h = S.holes[S.me]; if (!h || t < sendAt) return; const run = Math.min(.8, (t - mine.at) / 1000), off = Math.hypot(mine.x + mine.vx * run - h.x, mine.z + mine.vz * run - h.z);
    const e = []; for (const [i, c] of S.claims) { const tries = sent[i] || 0; if (S.clock - c > tries * .7) { sent[i] = tries + 1; e.push(i); if (e.length >= 40) break; } }
    if (!e.length && t - mine.at < 900 && (off < .25 + h.R * .04 || !h.alive)) return;
    sendAt = t + pace(); mine.x = h.x; mine.z = h.z; mine.vx = h.vx; mine.vz = h.vz; mine.at = t; const m = { t: 'p', i: id, g: epoch, n: ++seq, d: [r(h.x), r(h.z), r(h.vx), r(h.vz), h.life] }; if (e.length) m.e = e; send(m);
  }
  function hostOk(m) { /* Darf diese Nachricht vom Host stammen? Höhere Amtszeit gewinnt, bei Gleichstand die kleinere Kennung. */
    if (!okId(m.h) || m.h === id || !int(m.g, 1, 1e11) || !int(m.n, 0, 1e9)) return false;
    if (m.g < epoch) return false;
    if (m.g === epoch) { if (m.h === hostId) return m.n > hostSeq; return hostId ? m.h < hostId : true; }
    return !S || m.h === hostId || !!person(m.h) || now() - hostSeen > 2000 || role === 'host';
  }
  function follow(m) { if (m.h !== hostId || m.g !== epoch) hostSeq = -1; hostId = m.h; epoch = m.g; hostSeq = m.n; hostSeen = now(); const p = person(m.h); if (p) p.seen = hostSeen; }
  const okRow = a => Array.isArray(a) && a.length === 17 && int(a[0], 0, SLOTS - 1) && (a[1] === '' || okId(a[1])) && typeof a[2] === 'string' && a[2].length <= 30 && int(a[3], 0, 1e6) && int(a[4], 0, 999) && int(a[5], 0, 1e7) && int(a[6], 0, 1e6) && int(a[7], 0, 1)
    && int(a[8], -P, P) && int(a[9], -P, P) && int(a[10], -V, V) && int(a[11], -V, V) && int(a[12], 0, W.MAX_PTS) && int(a[13], 0, W.MAX_PTS) && int(a[14], 0, 1) && int(a[15], 0, 60) && int(a[16], 0, 80);
  const okFull = m => m.v === VER && int(m.c, 0, C_MAX) && int(m.seed, 0, 2 ** 31) && typeof m.o === 'string' && MASK_RE.test(m.o) && Array.isArray(m.r) && m.r.length === SLOTS && m.r.every(okRow) && new Set(m.r.map(a => a[0])).size === SLOTS;
  function status(h, a) { /* a: [masse, punkte, lebt, warten, schild] – absolute Stände */
    h.pts = a[1]; h.peak = Math.max(h.peak, h.pts); S.setMass(h, a[0]); h.shield = a[4] / 10; if (!a[2] && h.alive) { h.alive = false; h.vx = h.vz = 0; } if (!h.alive) h.wait = a[3] / 10; }
  function place(h, life, x, z, alive) { if (h.life === life && h.alive === !!alive) return; const fresh = h.life !== life || !h.alive; h.life = life; if (alive && fresh) { h.top = h.stage; S.revive(h, x, z); if (!h.player) h.net = { x, z, vx: 0, vz: 0, age: 0 }; else mine.at = -1e9; } }
  function clock(c) { const t = c / 100, d = t - S.clock; if (Math.abs(d) > .6) S.clock = t; else S.clock += d * .15; }
  function onFull(m) {
    const t = now(), fresh = !S || S.seed !== m.seed, my = m.r.find(a => a[1] === id), first = role === 'join';
    if (!my) { follow(m); if (role === 'host' || role === 'guest') { role = 'guest'; if (S) S.mode = 'guest'; } if (!outsideAt) { outsideAt = t; joinAt = 0; } return; } /* ich stehe nicht in der Liste: neu anmelden */
    outsideAt = 0; const wasHost = role === 'host', before = people; follow(m); role = 'guest';
    if (fresh) begin(m.seed, 'guest'); S.mode = 'guest';
    if (S.me !== my[0]) { S.setMe(my[0]); shift = true; }
    people = m.r.filter(a => a[1]).map(a => { const old = before.find(p => p.id === a[1]); return { id: a[1], slot: a[0], order: a[3], seen: old ? old.seen : t, seq: old ? old.seq : -1, key: old ? old.key : '', name: cleanName(a[2], 18) || 'Gast' }; });
    const hp = person(hostId); if (hp) hp.seen = t;
    if (fresh) S.clock = m.c / 100; else clock(m.c);
    for (const a of m.r) { const h = S.holes[a[0]], was = h.id; h.id = a[1]; h.human = !!a[1]; h.name = cleanName(a[2], 18) || 'Gast'; h.things = a[5]; h.devoured = a[6]; h.away = !!a[7]; if (!h.player) h.ai = null;
      if (fresh || was !== h.id) { h.top = 99; }
      status(h, a.slice(12)); place(h, a[4], a[8] / Q, a[9] / Q, a[14]); if (fresh) h.R = W.STAGES[h.stage][0]; if (h.top === 99) h.top = h.stage;
      if (!h.player && (!h.human || h.id === hostId || !h.net || fresh)) h.net = { x: a[8] / Q, z: a[9] / Q, vx: a[10] / Q, vz: a[11] / Q, age: 0 };
      if (h.player) h.net = null; if (fresh) { h.x = a[8] / Q; h.z = a[9] / Q; } }
    if (!fresh && !first) for (const p of people) if (p.id !== id && !before.some(q => q.id === p.id)) note(p.name + ' ist dabei', true);
    if (!fresh) for (const p of before) if (p.id !== id && !person(p.id)) note(p.name + ' ist weg');
    stats.fixed = S.applyMask(m.o); if (fresh) { S.events.length = 0; for (const h of S.holes) h.top = h.stage; }
    if (first || fresh || shift) { shift = false; call(on.ready, S); } else if (wasHost) note('Jemand anderes leitet den Raum');
  }
  let shift = false;
  function onState(m) {
    if (!S || role === 'join') return;
    if (!int(m.c, 0, C_MAX) || (m.m !== undefined && !(Array.isArray(m.m) && m.m.length <= SLOTS && m.m.every(a => ints(a, 5, -P, P) && a.length === 5 && int(a[0], 0, SLOTS - 1) && int(a[3], -V, V) && int(a[4], -V, V))))
      || (m.q !== undefined && !(Array.isArray(m.q) && m.q.length <= SLOTS && m.q.every(a => Array.isArray(a) && (a.length === 6 || a.length === 9) && ints(a, 9, -P, W.MAX_PTS) && int(a[0], 0, SLOTS - 1) && a[1] >= 0 && a[2] >= 0 && int(a[3], 0, 1) && int(a[4], 0, 60) && int(a[5], 0, 80) && (a.length === 6 || (int(a[6], 0, 999) && int(a[7], -P, P) && int(a[8], -P, P))))))
      || (m.e !== undefined && !(ints(m.e, 160, 0, NOBJ - 1) && m.e.length % 2 === 0)) || (m.w !== undefined && !ints(m.w, 120, 0, NOBJ - 1))
      || (m.k !== undefined && !(Array.isArray(m.k) && m.k.length <= 12 && m.k.every(a => ints(a, 3, 0, W.MAX_PTS) && a.length === 3 && a[0] < SLOTS && a[1] < SLOTS)))) return;
    const wasHost = role === 'host'; follow(m); if (wasHost) { role = 'guest'; S.mode = 'guest'; for (const h of S.holes) if (!h.player) { h.ai = null; h.net = h.net || { x: h.x, z: h.z, vx: 0, vz: 0, age: 0 }; } }
    clock(m.c);
    for (const a of m.w || []) S.applyGrow(a);
    for (let i = 0; m.e && i < m.e.length; i += 2) if (m.e[i + 1] < SLOTS) { sent[m.e[i]] = 0; S.applyEat(m.e[i + 1], m.e[i]); }
    for (const a of m.k || []) S.applyDevour(a[0], a[1], a[2]);
    for (const a of m.q || []) { const h = S.holes[a[0]]; status(h, a.slice(1)); if (a.length === 9) place(h, a[6], a[7] / Q, a[8] / Q, a[3]); }
    for (const a of m.m || []) { const h = S.holes[a[0]]; if (!h.player) h.net = { x: a[1] / Q, z: a[2] / Q, vx: a[3] / Q, vz: a[4] / Q, age: 0 }; }
  }

  /* ---------- Eingang ---------- */
  function receive(m) {
    stats.in++; const t = now(); if (!m || typeof m.t !== 'string' || m.t.length !== 1) return;
    if (m.t === 'j') { if (!okId(m.i) || m.i === id || !okKey(m.k) || typeof m.a !== 'string' || m.a.length > 80) return; if (keys.size > 60) keys.delete(keys.keys().next().value); keys.set(m.i, m.k); if (role !== 'host') return; lonely = false; admit(m, t); if (hidden) handOver(); return; }
    if (m.t === 'x') { if (role === 'join' && m.to === id && okId(m.h) && int(m.w, 1, 2)) call(on.reject, m.w === 1 ? 'Der Raum ist voll (6 Spieler).' : 'Der Raum läuft mit einer anderen Version. Bitte lade die Seite neu.'); return; }
    if (m.t === 'p') { if (!S || !okId(m.i) || m.i === id || !int(m.n, 0, 1e9) || !ints(m.d, 5, -P, P) || m.d.length !== 5 || !int(m.d[2], -V, V) || !int(m.d[3], -V, V) || !int(m.d[4], 0, 999) || (m.e !== undefined && !ints(m.e, 40, 0, NOBJ - 1))) return;
      const p = person(m.i); if (!p || m.n <= p.seq) return; p.seq = m.n; p.seen = t; const h = S.holes[p.slot]; if (!h || h.player || h.id !== m.i) return; h.away = false;
      if (m.d[4] !== h.life || !h.alive) return; /* Meldung aus einem früheren Leben */
      const top = S.maxSpeed(h) * 1.15, v = Math.hypot(m.d[2], m.d[3]) / Q, f = v > top ? top / v : 1; h.net = { x: m.d[0] / Q, z: m.d[1] / Q, vx: m.d[2] / Q * f, vz: m.d[3] / Q * f, age: 0 };
      if (role === 'host' && m.e) for (const i of m.e) { if (!S.claim(p.slot, i) && S.objects[i].state !== 0 && !(S.objects[i].hole === h)) continue; }
      return; }
    if (m.t === 'b') { const p = okId(m.i) && person(m.i); if (!p || p.id === id) return; if (role === 'host') drop(p, ' ist gegangen'); else if (p.id === hostId) { hostSeen = t - HOST_MS; p.seen = -1e9; } return; }
    if (m.t === 'h') { if (!S || !hostOk(m) || m.h !== hostId || !person(m.w)) return; follow(m); const p = person(m.h); if (p) p.seen = t - AWAY_MS; if (m.w === id) promote(true); else { hostId = m.w; hostSeq = -1; epoch = m.g; } return; }
    if (m.t === 's' || m.t === 'f') {
      if (role === 'host' && lonely && okId(m.h) && m.h !== id && int(m.c, 0, C_MAX) && int(m.g, 1, 1e11)) { lonely = false; if (m.c / 100 >= S.clock - 2) { role = 'guest'; S.mode = 'guest'; epoch = 0; hostId = ''; hostSeq = -1; outsideAt = t; } }
      if (role === 'host' && okId(m.h) && m.h !== id && int(m.g, 1, 1e11) && (m.g < epoch || (m.g === epoch && id < m.h))) { if (t - yieldAt > 1000) { yieldAt = t; sendFull(); } return; } /* alter Host kommt zurück: ihm den aktuellen Stand zeigen */
      if (!hostOk(m)) return; if (m.t === 'f') { if (okFull(m)) onFull(m); } else onState(m); }
  }

  /* ---------- Takt (einmal je Bild) ---------- */
  function pump() {
    if (closed) return; const t = now();
    if (link !== 'ok' && t > retryAt && t - linkAt > 5000 && !reopening) reconnect();
    if (link !== 'ok') return;
    if (role === 'join' || outsideAt) { if (t - joinAt > 1200) { joinAt = t; send({ t: 'j', v: VER, i: id, k: o.key, a: o.name }); } if (role === 'join') return; }
    if (role === 'host') { hostWatch(t); if (!lonely) hostSend(t); else { S.out.eat.length = S.out.grow.length = S.out.dev.length = 0; if (t > knockAt) { knockAt = t + 2000; send({ t: 'j', v: VER, i: id, k: o.key, a: o.name }); } } return; }
    guestSend(t);
    /* Host stumm? Der Reihe nach übernehmen, wer am längsten dabei ist. */
    const quiet = t - hostSeen; if (quiet > HOST_MS && !(typeof navigator !== 'undefined' && navigator.onLine === false)) {
      const line = people.filter(p => p.id !== hostId && (p.id === id || t - p.seen < AWAY_MS + 1500)).sort((a, b) => a.order - b.order), at = line.findIndex(p => p.id === id); if (at >= 0 && quiet > HOST_MS + at * 1500) promote(); }
  }
  function sleep() { if (closed || hidden) return; hidden = true; if (role === 'host') handOver(); }
  function wake() { if (!hidden) return; hidden = false; const t = now(); hostSeen = t; for (const p of people) if (p.id !== id) p.seen = Math.max(p.seen, t - AWAY_MS); if (role === 'host') fullAt = 0; joinAt = 0; }
  function leave() { if (closed) return; if (role === 'host') handOver(); if (role !== 'join') send({ t: 'b', i: id }); closed = true; const c = ch; setTimeout(() => { try { c && c.close(); } catch (e) {} }, 120); }

  if (o.create) found(); connect();
  return { pump, sleep, wake, leave, found: () => { if (role === 'join') { found(); } }, code, id, stats, _receive: receive,
    get sim() { return S; }, get role() { return role; }, get isHost() { return role === 'host'; }, get link() { return link; }, get linkAge() { return now() - linkAt; }, get hostQuiet() { return role === 'guest' ? now() - hostSeen : 0; }, get waited() { return now() - started; }, get people() { return people; }, get hostId() { return hostId; }, get epoch() { return epoch; } };
}
const API = { open, newCode, okCode, cleanName, CODE_LEN, CODE_AB, VER };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.SchlundNetz = API;
})(typeof window !== 'undefined' ? window : globalThis);
