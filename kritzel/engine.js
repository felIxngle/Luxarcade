/* Kritzel-Party: Spiel-Engine (reine Logik, kein DOM, kein Netz – läuft beim Host und in den Node-Tests).
   Zwei Familien teilen sich Lobby, Timer, Sync und Siegerehrung, kapseln aber ihre Phasen selbst:
   - Ketten-Modi (alle gleichzeitig): post (Stille Post), knock (Abklatsch), blind (Blindflug), flip (Daumenkino)
       work[step 0..S-1] → reveal(rc, ri) → done
       In Schritt n bearbeitet Spieler i die Kette (i − n) mod N; nach N Schritten war jeder an jeder Kette.
   - Live-Rate-Modi (einer zeichnet, alle raten): guess (Wort-Raten), combo (Kombi-Chaos)
       choose → draw → end → (nächster Zug) … → done
   Nur der Host ruft tick()/act()/submit() auf und ist damit die einzige Instanz, die Phasen wechselt.
   Jede Abgabe trägt den Schritt; pro Spieler und Schritt zählt nur die erste – doppelte oder verspätete
   Abgaben (Timer-Ablauf und Klick gleichzeitig, Wiederholungen) sind dadurch wirkungslos.
   Wer das Spiel verlässt (die Shell markiert ihn als „bot“), wird übersprungen: In Ketten wird sein
   Beitrag als „übersprungen“ eingetragen (die Kette läuft mit dem letzten echten Inhalt weiter), im
   Rate-Modus entfällt sein Zug. Mit weniger als zwei aktiven Spielern endet die Partie. */
(function (root) {
'use strict';
const NODE = typeof module !== 'undefined' && module.exports;
const Words = NODE ? require('./words.js') : root.KritzelWords;

/** @typedef {'post'|'knock'|'blind'|'flip'|'guess'|'combo'} ModeId */
/** @typedef {{mode: ModeId, time: number, rounds: number, len: number, start: 'word'|'free', theme: 'shared'|'own', words: string, only: boolean}} Cfg */
const MODES = {
  post: { kind: 'chain', name: 'Stille Post', min: 3, short: 'Satz → Bild → Satz', desc: 'Jeder schreibt einen Satz, dann wird reihum gezeichnet und geraten. Am Ende deckt ihr jede Kette auf.' },
  knock: { kind: 'chain', name: 'Abklatsch', min: 3, short: 'Nachzeichnen aus dem Gedächtnis', desc: 'Du siehst das Bild deines Vorgängers drei Sekunden lang und zeichnest es aus dem Gedächtnis nach – immer schneller.' },
  blind: { kind: 'chain', name: 'Blindflug', min: 3, short: 'Zeichnen ohne Sicht', desc: 'Wie Stille Post – aber beim Zeichnen siehst du nur deinen Cursor. Erst bei der Auswertung wird es sichtbar.' },
  flip: { kind: 'chain', name: 'Daumenkino', min: 3, short: 'Bild für Bild zum Film', desc: 'Jeder zeichnet das nächste Einzelbild, das vorige schimmert durch. Am Ende läuft alles als Endlosschleife.' },
  guess: { kind: 'live', name: 'Wort-Raten', min: 2, short: 'Einer zeichnet, alle raten', desc: 'Der Zeichner wählt einen Begriff, alle anderen raten im Chat. Wer schneller rät, bekommt mehr Punkte.' },
  combo: { kind: 'live', name: 'Kombi-Chaos', min: 2, short: 'Zwei Begriffe auf einmal', desc: 'Das System kombiniert zwei Begriffe wie „Pirat + Kühlschrank“ – gemeinsam zeichnen, gemeinsam erraten.' }
};
const MODE_IDS = Object.keys(MODES);
const TIMES = [30, 45, 60, 90], LENS = [0, 4, 6, 8];
const GRACE = 3000, MEMO = 3000, CHOOSE = 15000, TURN_END = 5000, TEXT_MAX = 45000;
const KNOCK_F = [1, 0.67, 0.45, 0.27];
const CHAT_KEEP = 30, CHAT_GAP = 350;
const DIFF = ['Eigen', 'Leicht', 'Mittel', 'Schwer'];

/* ---------- Einstellungen ---------- */
/** @returns {Cfg} */
const defCfg = () => ({ mode: 'post', time: 60, rounds: 2, len: 0, start: 'word', theme: 'shared', words: '', only: false });
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
/** Prüft eine (unvertrauenswürdige) Einstellung aus der Lobby. */
function okCfg(c) {
  return isObj(c) && Object.keys(c).length <= 10 && MODE_IDS.includes(c.mode) && TIMES.includes(c.time) &&
    Number.isInteger(c.rounds) && c.rounds >= 1 && c.rounds <= 5 && LENS.includes(c.len) &&
    (c.start === 'word' || c.start === 'free') && (c.theme === 'shared' || c.theme === 'own') &&
    typeof c.words === 'string' && c.words.length <= 3200 && typeof c.only === 'boolean';
}
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F\u200B-\u200F\u2028-\u202E\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
/* Vergleichsform: klein, Umlaute ausgeschrieben, nur Buchstaben und Ziffern. */
const norm = v => String(v == null ? '' : v).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
/** Eigene Begriffe: Komma, Semikolon oder Zeilenumbruch getrennt, je 2–30 Zeichen, höchstens 100, ohne Dubletten. */
function parseWords(str) {
  const out = [], seen = {};
  for (const raw of String(str || '').split(/[,;\n]/)) {
    const w = clean(raw, 30), k = norm(w);
    if (k.length < 2 || seen[k]) continue;
    seen[k] = 1; out.push(w);
    if (out.length >= 100) break;
  }
  return out;
}
function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < best) best = cur[j]; }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
/** Vergleicht einen Tipp mit den Begriffsteilen: 'hit' | 'half' | 'close' | 'miss'. */
function match(guess, parts) {
  const g = norm(guess);
  if (!g || !Array.isArray(parts) || !parts.length) return 'miss';
  if (parts.length === 1) {
    const t = parts[0];
    if (g === t) return 'hit';
    if (t.length >= 4 && lev(g, t, t.length >= 8 ? 2 : 1) <= (t.length >= 8 ? 2 : 1)) return 'close';
    return 'miss';
  }
  const [a, b] = parts, both = a.length + b.length;
  if (g.includes(a) && g.includes(b) && g.length <= both + 6) return 'hit';
  if (lev(g, a + b, 2) <= 2 || lev(g, b + a, 2) <= 2) return 'close';
  if ((g.includes(a) && g.length <= a.length + 6) || (g.includes(b) && g.length <= b.length + 6)) return 'half';
  return 'miss';
}
const isLetter = ch => /[\p{L}\p{N}]/u.test(ch);
const rid = rng => Array.from({ length: 6 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(rng() * 32)]).join('');
const pickOf = (a, rng) => a[Math.floor(rng() * a.length)];

/* ---------- Wortwahl ---------- */
const onlyCustom = s => s.cfg.only && s.custom.length >= 3;
function takeCustom(s, rng) {
  const fresh = s.custom.filter(w => !s.used[norm(w)]), w = pickOf(fresh.length ? fresh : s.custom, rng);
  s.used[norm(w)] = 1; return { w, d: 0 };
}
function takePool(s, rng, cats, d) {
  const ok = x => (!cats || cats.includes(x.c)) && (!d || x.d === d);
  let cand = Words.list.filter(x => ok(x) && !s.used[norm(x.w)]);
  if (!cand.length) cand = Words.list.filter(ok);
  if (!cand.length) cand = Words.list;
  const x = pickOf(cand, rng); s.used[norm(x.w)] = 1; return { w: x.w, d: x.d, c: x.c };
}
/** Ein Begriff (für Wort-Raten, Abklatsch-Start, Daumenkino-Thema). */
function pickWord(s, rng, d) {
  if (s.custom.length && (onlyCustom(s) || rng() < 0.35)) return takeCustom(s, rng);
  return takePool(s, rng, null, d);
}
function pickCombo(s, rng, d) {
  const own = s.custom.length && (onlyCustom(s) || rng() < 0.35);
  let a, b;
  if (own && onlyCustom(s)) { a = takeCustom(s, rng); let k = 0; do { b = takeCustom(s, rng); } while (norm(b.w) === norm(a.w) && ++k < 8); }
  else {
    const ca = pickOf(Words.COMBO_A, rng), cb = pickOf(Words.COMBO_B, rng);
    a = own && rng() < 0.5 ? takeCustom(s, rng) : takePool(s, rng, [ca], d);
    b = own && !a.d ? takePool(s, rng, [cb], d) : own ? takeCustom(s, rng) : takePool(s, rng, [cb], d);
  }
  return { w: a.w + ' + ' + b.w, d: a.d && b.d ? d : 0, parts: [norm(a.w), norm(b.w)] };
}
function makeChoices(s, rng) {
  const out = [];
  for (const d of [1, 2, 3]) {
    if (s.mode === 'combo') out.push(pickCombo(s, rng, d));
    else { const x = pickWord(s, rng, d); out.push({ w: x.w, d: x.d, parts: [norm(x.w)] }); }
  }
  return out.map(c => Object.assign(c, { label: DIFF[c.d] || 'Mittel' }));
}

/* ---------- Gemeinsam ---------- */
const aliveIds = s => s.order.filter(id => !s.gone[id]);
/** Abgleich mit der Spielerliste der Shell: „bot“ = verlassen/getrennt. Liefert true bei Änderung. */
function syncGone(s, players) {
  if (!Array.isArray(players)) return false;
  let ch = false;
  for (const p of players) {
    if (!p || !s.order.includes(p.id)) continue;
    if (p.bot && !s.gone[p.id]) { s.gone[p.id] = true; ch = true; }
    else if (!p.bot && s.gone[p.id]) { delete s.gone[p.id]; ch = true; }
  }
  return ch;
}
/**
 * Neue Partie.
 * @param {{id:string,name:string,bot?:boolean}[]} pl  Spieler, pl[0] ist der Host
 * @param {Cfg} cfg
 */
function init(pl, cfg, now, rng) {
  rng = rng || Math.random; now = now || 0;
  if (!okCfg(cfg)) cfg = defCfg();
  const M = MODES[cfg.mode];
  const s = { v: 1, kind: M.kind, mode: cfg.mode, gid: rid(rng), host: pl[0].id, order: pl.map(p => p.id), names: {}, gone: {}, score: {}, q: {},
    cfg: { time: cfg.time, rounds: cfg.rounds, len: cfg.len, start: cfg.start, theme: cfg.theme, only: cfg.only },
    custom: parseWords(cfg.words), used: {}, phase: '', startAt: now, endsAt: 0, dur: 0 };
  pl.forEach(p => { s.names[p.id] = clean(p.name, 20) || 'Spieler'; s.score[p.id] = 0; if (p.bot) s.gone[p.id] = true; });
  if (M.kind === 'chain') {
    const N = s.order.length;
    Object.assign(s, { N, steps: cfg.len ? Math.min(N, cfg.len) : N, step: 0, chains: s.order.map(() => ({ e: [] })), blobs: {}, sub: {}, tasks: [],
      seeds: [], theme: '', rc: 0, ri: 0, likes: {}, liked: {} });
    if (cfg.mode === 'knock' && cfg.start === 'word') s.seeds = s.order.map(() => pickWord(s, rng).w);
    if (cfg.mode === 'flip' && cfg.theme === 'shared') s.theme = pickWord(s, rng).w;
    startStep(s, 0, now);
  } else {
    const turns = []; for (let r = 0; r < cfg.rounds; r++) for (const id of s.order) turns.push(id);
    Object.assign(s, { turns, ti: -1, drawer: '', choices: [], word: '', parts: [], mask: [], hints: [], guessed: {}, gain: {}, nGuess: 0,
      chat: [], chatN: 0, lastChat: {}, ink: [], inkDec: null, inkLen: 0, why: '' });
    nextTurn(s, now, rng);
  }
  return s;
}

/* ---------- Ketten-Modi ---------- */
const worker = (s, c, n) => s.order[(c + n) % s.N];
const chainOf = (s, i, n) => (((i - n) % s.N) + s.N) % s.N;
const kinds = (s, c) => s.chains[c].e.map(e => e ? e.k : '-').join('');
const lastReal = (ks, n) => { for (let i = Math.min(n, ks.length) - 1; i >= 0; i--) if (ks[i] === 't' || ks[i] === 'd') return i; return -1; };
/** Aufgabe für Kette c in Schritt n, abgeleitet aus dem letzten echten Beitrag: write | guess | draw | memo | frame. */
function taskFor(mode, cfg, ks, n) {
  const pi = lastReal(ks, n), prev = pi >= 0 ? ks[pi] : '';
  if (mode === 'knock') return n === 0 || prev !== 'd' ? 'draw' : 'memo';
  if (mode === 'flip') return n === 0 && cfg.theme === 'own' ? 'write' : 'frame';
  return n === 0 || !prev ? 'write' : prev === 't' ? 'draw' : 'guess';
}
const kindOf = task => task === 'write' || task === 'guess' ? 't' : 'd';
function stepTime(s, n) {
  const base = s.cfg.time * 1000, anyDraw = s.tasks.some(t => kindOf(t) === 'd');
  if (s.mode === 'knock') return n === 0 ? base : Math.max(10000, Math.round(base * KNOCK_F[Math.min(n, 3)] / 1000) * 1000) + (s.tasks.includes('memo') ? MEMO : 0);
  return anyDraw ? base : Math.min(base, TEXT_MAX);
}
function skip(s, c, n) { if (!s.chains[c].e[n]) s.chains[c].e[n] = { k: 's', by: worker(s, c, n) }; }
function startStep(s, n, now) {
  s.step = n; s.phase = 'work'; s.sub = {};
  s.tasks = s.chains.map((_, c) => taskFor(s.mode, s.cfg, kinds(s, c), n));
  s.dur = stepTime(s, n); s.startAt = now; s.endsAt = now + s.dur;
  s.chains.forEach((_, c) => { if (s.gone[worker(s, c, n)]) skip(s, c, n); });
}
const realIdx = (s, c) => s.chains[c].e.map((e, i) => e && e.k !== 's' ? i : -1).filter(i => i >= 0);
const stepwise = s => s.mode === 'post' || s.mode === 'blind';
function openChain(s, c) { s.rc = c; s.ri = stepwise(s) ? 1 : realIdx(s, c).length; }
function startReveal(s, now) {
  s.phase = 'reveal'; s.steps = Math.min(s.steps, s.step + 1); s.endsAt = 0; s.dur = 0; s.startAt = now;
  const c = s.chains.findIndex((_, k) => realIdx(s, k).length > 0);
  if (c < 0) { s.phase = 'done'; return; }
  openChain(s, c);
}
/**
 * Abgabe für den laufenden Schritt. content: Text bzw. kodierte Zeichnung; '' = leer (wird als übersprungen gewertet).
 * @returns {{key:string,c:number,n:number,empty:boolean}|null}
 */
function submit(s, pid, n, kind, content) {
  if (!s || s.kind !== 'chain' || s.phase !== 'work' || n !== s.step || typeof content !== 'string') return null;
  const i = s.order.indexOf(pid); if (i < 0 || s.gone[pid]) return null;
  const c = chainOf(s, i, n);
  if (s.chains[c].e[n] || kindOf(s.tasks[c]) !== kind) return null;
  const empty = content === '';
  if (empty) skip(s, c, n);
  else { s.chains[c].e[n] = { k: kind, by: pid }; s.blobs[c + '.' + n] = content; s.score[pid] += 10; }
  s.sub[pid] = true;
  return { key: c + '.' + n, c, n, empty };
}
/** Was Spieler pid im laufenden Schritt tun soll (für Host-Prüfung und Oberfläche). */
function myTask(s, pid) {
  const i = s.order.indexOf(pid); if (i < 0) return null;
  const c = chainOf(s, i, s.step), ks = Array.isArray(s.meta) ? s.meta[c] : kinds(s, c);
  const task = Array.isArray(s.tasks) ? s.tasks[c] : taskFor(s.mode, s.cfg, ks, s.step);
  const pi = lastReal(ks, s.step);
  return { c, n: s.step, task, kind: kindOf(task), prev: pi >= 0 ? c + '.' + pi : '', prevKind: pi >= 0 ? ks[pi] : '', done: !!(ks[s.step] && ks[s.step] !== '-') };
}
function tickChain(s, now) {
  let ch = false;
  if (s.phase !== 'work') return ch;
  s.chains.forEach((_, c) => { if (!s.chains[c].e[s.step] && s.gone[worker(s, c, s.step)]) { skip(s, c, s.step); ch = true; } });
  const alive = aliveIds(s).length;
  const all = s.chains.every(x => x.e[s.step]);
  if (all || alive < 2 || now >= s.endsAt + GRACE) {
    s.chains.forEach((_, c) => skip(s, c, s.step));
    if (s.step + 1 < s.steps && alive >= 2) startStep(s, s.step + 1, now); else startReveal(s, now);
    return true;
  }
  return ch;
}
function actChain(s, pid, a) {
  if (a.k === 'nx') {
    if (pid !== s.host || s.phase !== 'reveal') return false;
    const items = realIdx(s, s.rc);
    if (stepwise(s) && s.ri < items.length) { s.ri++; return true; }
    for (let c = s.rc + 1; c < s.N; c++) if (realIdx(s, c).length) { openChain(s, c); return true; }
    s.phase = 'done'; return true;
  }
  if (a.k === 'lk') {
    if (s.phase !== 'reveal' || !Number.isInteger(a.c) || !Number.isInteger(a.n) || a.c < 0 || a.c >= s.N || a.n < 0 || a.n >= s.N) return false;
    const e = s.chains[a.c].e[a.n], key = a.c + '.' + a.n, lk = pid + '@' + key;
    if (!e || e.k === 's' || e.by === pid || s.liked[lk]) return false;
    const pos = realIdx(s, a.c).indexOf(a.n);
    if (a.c > s.rc || (a.c === s.rc && pos >= s.ri)) return false; // noch nicht aufgedeckt
    s.liked[lk] = 1; s.likes[key] = (s.likes[key] || 0) + 1; s.score[e.by] = (s.score[e.by] || 0) + 25;
    return true;
  }
  return false;
}

/* ---------- Live-Rate-Modi ---------- */
function say(s, k, x, by) { s.chat.push({ i: s.chatN++, k, x: clean(x, 90), by: by || '', n: by ? s.names[by] || '?' : '' }); if (s.chat.length > CHAT_KEEP) s.chat.splice(0, s.chat.length - CHAT_KEEP); }
function nextTurn(s, now, rng) {
  s.ti++;
  while (s.ti < s.turns.length && s.gone[s.turns[s.ti]]) s.ti++;
  Object.assign(s, { word: '', parts: [], mask: [], hints: [], guessed: {}, gain: {}, ink: [], inkDec: null, inkLen: 0, why: '', choices: [] });
  if (aliveIds(s).length < 2 || s.ti >= s.turns.length) { s.phase = 'done'; s.drawer = ''; s.endsAt = 0; return; }
  s.drawer = s.turns[s.ti]; s.choices = makeChoices(s, rng);
  s.phase = 'choose'; s.startAt = now; s.dur = CHOOSE; s.endsAt = now + CHOOSE;
  s.nGuess = aliveIds(s).filter(id => id !== s.drawer).length;
}
function pick(s, i, now, rng) {
  const ch = s.choices[i]; if (!ch) return false;
  s.word = ch.w; s.parts = ch.parts.slice(); s.phase = 'draw'; s.dur = s.cfg.time * 1000; s.startAt = now; s.endsAt = now + s.dur;
  s.mask = Array.from(ch.w, c => isLetter(c) ? '_' : c);
  const pos = s.mask.map((c, k) => c === '_' ? k : -1).filter(k => k >= 0), L = pos.length;
  const nh = L <= 3 ? 0 : Math.min(3, Math.floor(L / 3), Math.floor(L / 2));
  const F = [0.5, 0.68, 0.84]; s.hints = [];
  for (let h = 0; h < nh; h++) { const k = Math.floor(rng() * pos.length); s.hints.push({ at: s.startAt + s.dur * F[h], i: pos.splice(k, 1)[0] }); }
  say(s, 'sys', s.names[s.drawer] + ' zeichnet jetzt.');
  return true;
}
function endTurn(s, now, why) {
  s.phase = 'end'; s.why = why; s.startAt = now; s.dur = TURN_END; s.endsAt = now + TURN_END;
  if (why === 'gone') say(s, 'sys', (s.names[s.drawer] || 'Der Zeichner') + ' hat das Spiel verlassen – Zug übersprungen.');
  if (s.word) say(s, 'sys', 'Das Wort war: ' + s.word);
}
function tickLive(s, now, rng) {
  if (s.phase === 'done') return false;
  if (aliveIds(s).length < 2) { say(s, 'sys', 'Zu wenige Spieler – die Partie endet.'); s.phase = 'done'; s.endsAt = 0; return true; }
  if (s.phase === 'choose') {
    if (s.gone[s.drawer]) { nextTurn(s, now, rng); return true; }
    if (now >= s.endsAt) { pick(s, Math.min(1, s.choices.length - 1), now, rng); return true; }
    return false;
  }
  if (s.phase === 'draw') {
    if (s.gone[s.drawer]) { endTurn(s, now, 'gone'); return true; }
    let ch = false;
    for (const h of s.hints) if (!h.done && now >= h.at) { h.done = true; s.mask[h.i] = Array.from(s.word)[h.i]; ch = true; }
    const want = aliveIds(s).filter(id => id !== s.drawer);
    if (want.length && want.every(id => s.guessed[id])) { endTurn(s, now, 'all'); return true; }
    if (now >= s.endsAt) { endTurn(s, now, 'time'); return true; }
    return ch;
  }
  if (s.phase === 'end' && now >= s.endsAt) { nextTurn(s, now, rng); return true; }
  return false;
}
/** Chat/Tipp. Rückgabe {ok, priv?}: priv geht nur an den Tippenden. */
function guess(s, pid, text, now) {
  const x = clean(text, 60);
  if (!x || !s.order.includes(pid) || s.gone[pid]) return { ok: false };
  if (s.lastChat[pid] && now - s.lastChat[pid] < CHAT_GAP) return { ok: false };
  s.lastChat[pid] = now;
  if (s.phase === 'draw') {
    const insider = pid === s.drawer || s.guessed[pid];
    if (insider) {
      const g = norm(x);
      if (s.parts.some(p => p && g.includes(p))) return { ok: false, priv: 'Psst – nicht verraten!' };
      say(s, 'in', x, pid); return { ok: true };
    }
    const m = match(x, s.parts);
    if (m === 'hit') {
      const rank = Object.keys(s.guessed).length, remain = Math.max(0, s.endsAt - now);
      const pts = Math.max(50, Math.round(100 + 400 * remain / s.dur) - 20 * rank);
      const dp = Math.round(pts / Math.max(1, s.nGuess));
      s.guessed[pid] = true; s.gain[pid] = pts; s.score[pid] += pts;
      s.gain[s.drawer] = (s.gain[s.drawer] || 0) + dp; s.score[s.drawer] += dp;
      say(s, 'ok', s.names[pid] + ' hat das Wort erraten!');
      return { ok: true, priv: 'Richtig! +' + pts + ' Punkte' };
    }
    if (m === 'half') return { ok: false, priv: 'Halb richtig – ein Begriff stimmt!' };
    say(s, 'c', x, pid);
    return { ok: true, priv: m === 'close' ? 'Knapp daneben!' : '' };
  }
  say(s, 'c', x, pid); return { ok: true };
}
/** Live-Strom: nimmt das nächste Stück des Zeichners an. dec = Dekodierer-Zustand nach diesem Stück (vom Aufrufer geprüft). */
function addInk(s, pid, ti, o, d, dec) {
  if (s.kind !== 'live' || s.phase !== 'draw' || pid !== s.drawer || ti !== s.ti || o !== s.ink.length || typeof d !== 'string') return false;
  if (s.inkLen + d.length > 90000) return false;
  s.ink.push(d); s.inkLen += d.length; s.inkDec = dec; return true;
}

/* ---------- Schnittstelle für die Shell ---------- */
/** Aktionen (klein, über MP.act): {k:'nx'|'lk'|'pk'|'g', …, q}. q = streng steigende Nummer je Spieler (Duplikat-Schutz). */
function act(s, pid, a, now, rng) {
  rng = rng || Math.random; if (!Number.isFinite(now)) now = 0;
  if (!isObj(a) || typeof a.k !== 'string' || !Number.isInteger(a.q) || a.q < 1) return { ok: false };
  if (a.q <= (s.q[pid] || 0)) return { ok: false, dup: true };
  if (!s.order.includes(pid)) return { ok: false };
  s.q[pid] = a.q;
  if (s.kind === 'chain') return { ok: actChain(s, pid, a) };
  if (a.k === 'pk') { if (s.phase !== 'choose' || pid !== s.drawer || !Number.isInteger(a.i) || a.i < 0 || a.i > 2) return { ok: false }; return { ok: pick(s, a.i, now, rng) }; }
  if (a.k === 'g' && typeof a.x === 'string') return guess(s, pid, a.x, now);
  return { ok: false };
}
function tick(s, now, players, rng) {
  if (!s || !Number.isFinite(now)) return false;
  const g = syncGone(s, players);
  return (s.kind === 'chain' ? tickChain(s, now) : tickLive(s, now, rng || Math.random)) || g;
}
/** Öffentlicher Stand: keine Inhalte (die gehen als Blobs), kein geheimes Wort, keine Wortwahl. */
function publicState(s, now) {
  const p = { v: 1, kind: s.kind, mode: s.mode, gid: s.gid, host: s.host, order: s.order.slice(), names: Object.assign({}, s.names), gone: Object.assign({}, s.gone),
    score: Object.assign({}, s.score), phase: s.phase, dur: s.dur, left: s.endsAt ? Math.max(0, Math.round(s.endsAt - now)) : 0, cfg: Object.assign({}, s.cfg), seq: s.seq };
  if (s.kind === 'chain') Object.assign(p, { N: s.N, steps: s.steps, step: s.step, tasks: s.tasks.slice(), meta: s.chains.map((_, c) => kinds(s, c)), sub: Object.assign({}, s.sub),
    seeds: s.seeds.slice(), theme: s.theme, rc: s.rc, ri: s.ri, likes: Object.assign({}, s.likes) });
  else Object.assign(p, { ti: s.ti, turns: s.turns.length, round: Math.floor(Math.max(0, s.ti) / s.order.length) + 1, rounds: s.cfg.rounds, drawer: s.drawer,
    mask: s.mask.join(''), word: s.phase === 'end' || s.phase === 'done' ? s.word : '', guessed: Object.assign({}, s.guessed), gain: Object.assign({}, s.gain),
    nGuess: s.nGuess, why: s.why, chat: s.chat.map(m => Object.assign({}, m)), inkN: s.ink.length });
  return p;
}
function ranking(s) {
  const r = s.order.map(id => ({ id, name: s.names[id] || '?', score: s.score[id] || 0, gone: !!s.gone[id] })).sort((a, b) => b.score - a.score || (a.gone - b.gone));
  let place = 0, last = null; r.forEach((x, i) => { if (x.score !== last) { place = i + 1; last = x.score; } x.place = place; });
  return r;
}
function result(s) {
  if (!s || s.phase !== 'done') return null;
  const rank = ranking(s), active = rank.filter(r => !r.gone), pool = active.length ? active : rank, top = pool[0].score, first = pool.filter(r => r.score === top);
  return { winner: first.length === 1 ? first[0].id : null, winners: first.map(r => ({ id: r.id, pts: Math.min(10000, top) })), pts: Math.min(10000, top),
    lines: rank.slice(0, 12).map(r => r.place + '. ' + r.name.slice(0, 16) + ' – ' + r.score + ' Punkte' + (r.gone ? ' (weg)' : '')) };
}
/** Rejoin (gleiches Token, neue Verbindungs-ID): alle Verweise umschreiben. */
function rejoin(s, oldId, newId) {
  if (!s || oldId === newId || !s.order.includes(oldId)) return;
  const mv = o => { if (isObj(o) && Object.prototype.hasOwnProperty.call(o, oldId)) { o[newId] = o[oldId]; delete o[oldId]; } };
  s.order = s.order.map(id => id === oldId ? newId : id);
  if (s.host === oldId) s.host = newId;
  [s.names, s.score, s.q, s.gone, s.sub, s.guessed, s.gain, s.lastChat].forEach(mv);
  delete s.gone[newId];
  if (s.kind === 'chain') {
    s.chains.forEach(ch => ch.e.forEach(e => { if (e && e.by === oldId) e.by = newId; }));
    for (const k of Object.keys(s.liked)) if (k.startsWith(oldId + '@')) { s.liked[newId + k.slice(oldId.length)] = 1; delete s.liked[k]; }
  } else {
    s.turns = s.turns.map(id => id === oldId ? newId : id);
    if (s.drawer === oldId) s.drawer = newId;
    s.chat.forEach(m => { if (m.by === oldId) m.by = newId; });
  }
}
const api = { MODES, MODE_IDS, TIMES, LENS, GRACE, MEMO, CHOOSE, TURN_END, defCfg, okCfg, parseWords, norm, clean, match, lev, init, tick, act, submit, addInk,
  publicState, result, ranking, rejoin, myTask, taskFor, kindOf, chainOf, worker, realIdx, lastReal };
if (NODE) module.exports = api; else root.KritzelEngine = api;
})(this);
