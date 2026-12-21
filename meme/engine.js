/* Meme-Fabrik: Spiel-Engine (reine Logik, kein DOM, kein Netz – läuft beim Host und in den Node-Tests).
   Ablauf je Runde:
     write  – jeder bekommt ein eigenes Bild und schreibt oben/unten einen Spruch drauf (bis zu 2× neu würfeln)
     rate   – die Memes erscheinen nacheinander (anonym), alle anderen vergeben 1 bis 5 Sterne
     reveal – kurz aufdecken: von wem, wie viele Sterne, wie viele Punkte
     board  – Zwischenstand und „Meme der Runde“ (+30 Punkte)
   Nach der letzten Runde: done (Siegerehrung mit Galerie aller Memes).
   Punkte: 10 je Stern, 30 Bonus für das Meme der Runde (bester Schnitt, bei Gleichstand mehr Sterne).
   Zeit: Der Host rechnet mit performance.now(); Clients bekommen nur die Restzeit (left). */
(function (root) {
'use strict';
const NODE = typeof module !== 'undefined' && module.exports;
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const TIMES = [45, 60, 90, 120];
const ROUNDS = [1, 2, 3, 4, 5];
const MAXLEN = 60;          // Zeichen je Textfeld
const FIELDS = ['a', 'b', 'c', 'd']; // bis zu vier Textfelder je Vorlage (Klassiker wie Gehirn-Stufen haben vier)
const ROLLS = 2;            // neue Bilder je Runde
const RATE_MS = 15000, REVEAL_MS = 4200, BOARD_MS = 8000, GRACE_MS = 1500;
const STAR_PTS = 10, BEST_PTS = 30;

const defCfg = () => ({ rounds: 3, time: 90 });
const okCfg = c => isObj(c) && Object.keys(c).length === 2 && ROUNDS.includes(c.rounds) && TIMES.includes(c.time);

/* Spruch säubern: Steuerzeichen raus, Leerraum zusammenziehen, kürzen. */
/* Nur die Textfelder eines Memes (a, b immer; c, d wenn vorhanden) */
const texts = m => { const o = { a: m.a || '', b: m.b || '' }; if (m.c) o.c = m.c; if (m.d) o.d = m.d; return o; };
const clean = v => String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAXLEN);

function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function init(players, cfg, now, rnd, nTpl) {
  const c = okCfg(cfg) ? Object.assign({}, cfg) : defCfg();
  const s = {
    gid: Math.floor(rnd() * 36 ** 6).toString(36), cfg: c, nTpl: Math.max(1, nTpl | 0),
    order: players.map(p => p.id), names: {}, score: {}, round: 0, rounds: c.rounds,
    phase: 'write', end: 0, tpl: {}, rolls: {}, caps: {}, done: {}, used: [],
    memes: [], vi: 0, hist: [], gain: {}, bt: {}, q: {}
  };
  players.forEach(p => { s.names[p.id] = String(p.name || 'Spieler').slice(0, 20); s.score[p.id] = 0; });
  startRound(s, now, rnd);
  return s;
}

/* Freies Bild ziehen: möglichst keins, das in dieser Partie schon dran war oder gerade jemand anderes hat. */
function drawTpl(s, rnd, avoid) {
  const busy = new Set(s.used.concat(Object.values(s.tpl), avoid == null ? [] : [avoid]));
  const free = []; for (let i = 0; i < s.nTpl; i++) if (!busy.has(i)) free.push(i);
  const pool = free.length ? free : Array.from({ length: s.nTpl }, (_, i) => i).filter(i => i !== avoid);
  const t = pool.length ? pool[Math.floor(rnd() * pool.length)] : 0;
  s.used.push(t); if (s.used.length > s.nTpl - 1) s.used = s.used.slice(-Math.max(0, s.nTpl - 1));
  return t;
}

function startRound(s, now, rnd) {
  s.round++; s.phase = 'write'; s.end = now + s.cfg.time * 1000;
  s.tpl = {}; s.rolls = {}; s.caps = {}; s.done = {}; s.memes = []; s.vi = 0; s.gain = {}; s.bt = {};
  s.order.forEach(id => { s.tpl[id] = drawTpl(s, rnd); s.rolls[id] = 0; s.gain[id] = 0; });
}

function toRate(s, now, rnd) {
  s.memes = shuffle(s.order.filter(id => s.caps[id]).map(id => Object.assign({ by: id, tpl: s.tpl[id], votes: {} }, s.caps[id])), rnd);
  s.vi = 0; s.bt = {};
  if (!s.memes.length) return toBoard(s, now);
  s.phase = 'rate'; s.end = now + RATE_MS;
}

function toReveal(s, now) {
  const m = s.memes[s.vi], vals = Object.values(m.votes), sum = vals.reduce((a, b) => a + b, 0), pts = sum * STAR_PTS;
  m.sum = sum; m.n = vals.length; m.pts = pts;
  s.score[m.by] = (s.score[m.by] || 0) + pts; s.gain[m.by] = (s.gain[m.by] || 0) + pts;
  s.hist.push(Object.assign({ r: s.round, by: m.by, tpl: m.tpl }, texts(m), { sum, n: m.n, best: false }));
  s.phase = 'reveal'; s.end = now + REVEAL_MS; s.bt = {};
}

function toBoard(s, now) {
  const mine = s.hist.filter(h => h.r === s.round && h.n > 0);
  if (mine.length) {
    const avg = h => h.sum / h.n;
    const top = mine.reduce((b, h) => (avg(h) > avg(b) || (avg(h) === avg(b) && h.sum > b.sum)) ? h : b);
    top.best = true; s.score[top.by] = (s.score[top.by] || 0) + BEST_PTS; s.gain[top.by] = (s.gain[top.by] || 0) + BEST_PTS;
  }
  s.phase = 'board'; s.end = now + BOARD_MS; s.bt = {};
}

/* Wer muss noch? (für vorzeitiges Weiterschalten) */
const writers = s => s.order.filter(id => !s.done[id]);
const voters = s => { const m = s.memes[s.vi]; return m ? s.order.filter(id => id !== m.by && !has(m.votes, id)) : []; };

function advance(s, now, rnd) {
  if (s.phase === 'write') toRate(s, now, rnd);
  else if (s.phase === 'rate') toReveal(s, now);
  else if (s.phase === 'reveal') { if (s.vi + 1 < s.memes.length) { s.vi++; s.phase = 'rate'; s.end = now + RATE_MS; s.bt = {}; } else toBoard(s, now); }
  else if (s.phase === 'board') { if (s.round >= s.rounds) { s.phase = 'done'; s.end = 0; } else startRound(s, now, rnd); }
}

/** Aktion eines Spielers. Rückgabe { ok } (ok = Stand hat sich geändert). */
function act(s, pid, a, now, rnd) {
  if (!s || !isObj(a) || !s.order.includes(pid) || s.phase === 'done') return { ok: false };
  /* Aktionsnummer (q): ein erneut gesendetes Duplikat (Shell-Wiederholung) zählt nicht doppelt, z. B. beim Neu-Würfeln */
  if (a.q !== undefined) { if (!Number.isInteger(a.q) || a.q <= (s.q[pid] || 0)) return { ok: false }; s.q[pid] = a.q; }
  const k = a.k;
  if (s.phase === 'write') {
    if (k === 'cap') {
      if (s.done[pid]) return { ok: false };
      const f = { a: clean(a.a), b: clean(a.b) };
      for (const k of FIELDS.slice(2)) { const v = clean(a[k]); if (v) f[k] = v; } // c und d nur, wenn die Vorlage sie nutzt und etwas drinsteht
      if (!FIELDS.some(k => f[k])) return { ok: false };
      s.caps[pid] = f; s.done[pid] = true;
      if (!writers(s).length) toRate(s, now, rnd);
      return { ok: true };
    }
    if (k === 'edit') { if (!s.done[pid]) return { ok: false }; s.done[pid] = false; return { ok: true }; }
    if (k === 'roll') {
      if (s.done[pid] || (s.rolls[pid] || 0) >= ROLLS) return { ok: false };
      s.rolls[pid] = (s.rolls[pid] || 0) + 1; const old = s.tpl[pid]; delete s.tpl[pid]; s.tpl[pid] = drawTpl(s, rnd, old);
      return { ok: true };
    }
    return { ok: false };
  }
  if (s.phase === 'rate' && k === 'vote') {
    const m = s.memes[s.vi];
    if (!m || a.i !== s.vi || pid === m.by || has(m.votes, pid) || !Number.isInteger(a.v) || a.v < 1 || a.v > 5) return { ok: false };
    m.votes[pid] = a.v;
    if (!voters(s).length) toReveal(s, now);
    return { ok: true };
  }
  return { ok: false };
}

/** Host-Takt: Zeitablauf und Bots. bots = Set der Bot-IDs, cap(tpl, rnd) liefert einen Bot-Spruch { a, b }. */
function tick(s, now, bots, rnd, cap) {
  if (!s || s.phase === 'done') return false;
  let ch = false;
  if (bots && bots.size) {
    for (const id of s.order) {
      if (!bots.has(id)) continue;
      const need = s.phase === 'write' ? !s.done[id] : s.phase === 'rate' ? voters(s).includes(id) : false;
      if (!need) continue;
      if (!s.bt[id]) { s.bt[id] = now + (s.phase === 'write' ? 4000 + rnd() * Math.min(14000, s.cfg.time * 300) : 2500 + rnd() * 6000); continue; }
      if (now < s.bt[id]) continue;
      delete s.bt[id];
      let r;
      if (s.phase === 'write') { const c = (cap && cap(s.tpl[id], rnd)) || { a: 'Ich', b: 'auch' }; r = act(s, id, Object.assign({ k: 'cap' }, c), now, rnd); }
      else r = act(s, id, { k: 'vote', i: s.vi, v: 2 + Math.floor(rnd() * 4) }, now, rnd);
      if (r.ok) ch = true;
      if (s.phase === 'done') return true;
    }
  }
  const lim = s.phase === 'write' ? s.end + GRACE_MS : s.end; // nach Ablauf kurz auf letzte automatische Abgaben warten
  if (s.end && now >= lim) { advance(s, now, rnd); ch = true; }
  return ch;
}

/** Öffentlicher Stand: keine Sprüche während des Schreibens, kein Autor während der Bewertung, keine Einzelstimmen. */
function publicState(s, now) {
  const v = { gid: s.gid, cfg: Object.assign({}, s.cfg), order: s.order.slice(), names: Object.assign({}, s.names), score: Object.assign({}, s.score),
    round: s.round, rounds: s.rounds, phase: s.phase, left: s.end ? Math.max(0, Math.round(s.end - now)) : 0, seq: s.seq };
  if (s.phase === 'write') { v.tpl = Object.assign({}, s.tpl); v.rolls = Object.assign({}, s.rolls); v.done = Object.assign({}, s.done); }
  if (s.phase === 'rate' || s.phase === 'reveal') {
    const m = s.memes[s.vi];
    v.vi = s.vi; v.vn = s.memes.length;
    v.cur = Object.assign({ tpl: m.tpl }, texts(m), { voted: Object.keys(m.votes), by: s.phase === 'reveal' ? m.by : null });
    if (s.phase === 'reveal') { v.cur.sum = m.sum; v.cur.n = m.n; v.cur.pts = m.pts; }
  }
  if (s.phase === 'board') { v.gain = Object.assign({}, s.gain); const b = s.hist.find(h => h.r === s.round && h.best); v.best = b ? Object.assign({}, b) : null; }
  if (s.phase === 'done') v.hist = s.hist.map(h => Object.assign({}, h));
  return v;
}

function ranking(s) {
  const r = s.order.map(id => ({ id, name: s.names[id] || '?', score: s.score[id] || 0 })).sort((a, b) => b.score - a.score);
  r.forEach(x => { x.place = 1 + r.filter(o => o.score > x.score).length; });
  return r;
}
function result(s) {
  if (!s || s.phase !== 'done') return null;
  const rank = ranking(s), top = rank[0].score, first = rank.filter(r => r.score === top);
  return { winner: first.length === 1 ? first[0].id : null, winners: first.map(r => ({ id: r.id, pts: Math.min(10000, top) })), pts: Math.min(10000, top),
    lines: rank.slice(0, 10).map(r => r.place + '. ' + r.name.slice(0, 16) + ' – ' + r.score + ' Punkte') };
}

/** Rejoin (gleiches Token, neue Verbindungs-ID): alle Verweise umschreiben. */
function rejoin(s, oldId, newId) {
  if (!s || oldId === newId || !s.order.includes(oldId) || s.order.includes(newId)) return;
  const mv = o => { if (isObj(o) && has(o, oldId)) { o[newId] = o[oldId]; delete o[oldId]; } };
  s.order = s.order.map(id => id === oldId ? newId : id);
  [s.names, s.score, s.tpl, s.rolls, s.caps, s.done, s.gain, s.bt, s.q].forEach(mv);
  s.memes.forEach(m => { if (m.by === oldId) m.by = newId; mv(m.votes); });
  s.hist.forEach(h => { if (h.by === oldId) h.by = newId; });
}

const api = { FIELDS, TIMES, ROUNDS, MAXLEN, ROLLS, RATE_MS, REVEAL_MS, BOARD_MS, GRACE_MS, STAR_PTS, BEST_PTS, defCfg, okCfg, clean, init, act, tick, publicState, result, ranking, rejoin };
if (NODE) module.exports = api; else root.MemeEngine = api;
})(this);
