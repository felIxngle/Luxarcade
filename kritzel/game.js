/* Kritzel-Party: Anbindung an die Mehrspieler-Shell (mp.js) und die Oberfläche (eigene DOM-Ebene wie bei Letzte Karte).
   Datenwege:
   - Kleiner öffentlicher Stand über die Shell (engine.publicState): Phase, Timer, wer abgegeben hat, Punkte, Chat.
   - Inhalte (Sätze, Zeichnungen) als 'gx'-Nachrichten in Stücken (≤ 12 kB): Spieler → Host ('sub'); der Host prüft,
     speichert und schickt jeden angenommenen Beitrag EINMAL an alle ('blob'). Clients halten sie im Cache, die
     Auswertung braucht deshalb keine zweite Übertragung. Fehlt etwas (z. B. nach Rejoin), fragt der Client nach ('need').
   - Live-Zeichnen: der Zeichner schickt alle 150 ms neue Ereignisse ('ink') an den Host, der sie in Reihenfolge prüft
     und an alle weitergibt. Lücken werden erkannt und nachgefordert.
   - Das geheime Wort geht nur gezielt an den Zeichner ('sec'), private Hinweise nur an den Tippenden ('priv').
   Ehrlich: Supabase Broadcast ist ein offener Kanal (siehe mp.js). „Gezielt“ heißt: ehrliche Clients zeigen es nicht an –
   ein manipulierter Client kann mitlesen. Für ein Partyspiel unter Freunden ist das bewusst so gewählt.
   Sendetakt: Supabase drosselt pro Client (~20 Nachrichten/s). Große Daten laufen deshalb über eine eigene
   Warteschlange mit höchstens 10 Nachrichten pro Sekunde (Live-Striche haben Vorrang). */
(() => {
'use strict';
const E = KritzelEngine, C = KritzelCodec, P = KritzelPad, WD = KritzelWords, K = Kit;
const CHUNK = 12000;
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const KEY_RE = /^\d{1,2}\.\d{1,2}$/;
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const okId = v => typeof v === 'string' && /^[a-z0-9]{1,16}$/.test(v);
const mk = (tag, cls, par, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (par) par.appendChild(e); return e; };
const button = (label, cls, par, fn) => { const b = mk('button', 'kz-btn' + (cls ? ' ' + cls : ''), par, label); b.type = 'button'; b.onclick = e => { e.preventDefault(); K.audio && K.audio(); fn && fn(); }; return b; };
const beep = (a, b, d) => { try { K.beep(a, b, d || .1, 'sine', .045); } catch (e) {} };

let X = null;                                     // letzter Shell-Kontext
let secKey = '';                                  // Host: zuletzt verteiltes Geheimnis (Zug:Phase)
let qn = Math.max(1, Math.floor(Date.now() / 1000) - 1.7e9); // Aktionsnummer: steigt auch über Neuladen hinweg (Rejoin)
const act = a => { if (X) X.act(Object.assign({ q: ++qn }, a)); };
const nameOf = (v, id) => (v && v.names && v.names[id]) || '?';
/* Avatare: Initiale auf einer Edelstein-Farbe. Jede Person im Raum bekommt die nächste freie Farbe
   (nach Reihenfolge der Spielerliste) und behält sie die ganze Partie über; erst ab neun Personen wiederholen sie sich. */
const GEMS = ['#d4af37', '#e0566a', '#3cc489', '#5b8ee0', '#a982e0', '#52c9d6', '#f5c45a', '#e9a06b'];
const hashId = id => { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const colOf = new Map();
function seatColors(ids) {
  const used = new Set();
  ids.forEach(id => { if (colOf.has(id)) used.add(colOf.get(id)); });
  ids.forEach(id => {
    if (colOf.has(id)) return;
    let k = 0; while (k < GEMS.length && used.has(k)) k++;
    if (k >= GEMS.length) k = hashId(id) % GEMS.length;
    colOf.set(id, k); used.add(k);
  });
}
const gemOf = id => GEMS[colOf.has(id) ? colOf.get(id) : hashId(id) % GEMS.length];
function avatar(par, id, name, cls) {
  const a = mk('span', 'kz-av' + (cls ? ' ' + cls : ''), par, (Array.from(String(name || '?').trim())[0] || '?').toUpperCase());
  a.style.setProperty('--av', gemOf(id)); a.setAttribute('aria-hidden', 'true'); return a;
}
/* Strich-Symbole (24er-Raster, Farbe über currentColor) */
const SVG = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const ICON = {
  post: SVG('<path d="M4 4h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M19 8h1a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-1v3l-4-3h-3"/>'),
  knock: SVG('<rect x="3" y="3" width="13" height="13" rx="2"/><path d="M8 21h11a2 2 0 0 0 2-2V8"/><path d="M6 12.5l3-4 2.2 2.6 1.6-2 2.2 3.4"/>'),
  blind: SVG('<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.7"/><path d="M4 20 20 4"/>'),
  flip: SVG('<rect x="7" y="3" width="13" height="16" rx="2"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/><path d="M11 8.5h5M11 12h3.5"/>'),
  guess: SVG('<path d="M3.5 20.5l4-1 9-9-3-3-9 9z"/><path d="M15 5l3 3"/><path d="M17.6 14.6a2.4 2.4 0 1 1 3.1 2.3c-.6.3-.7.7-.7 1.3"/><path d="M20 21h.01"/>'),
  combo: SVG('<circle cx="8.5" cy="12" r="5.5"/><circle cx="15.5" cy="12" r="5.5"/>'),
  pen: SVG('<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>'),
  text: SVG('<path d="M5 6h14M5 11h14M5 16h9"/>'),
  eye: SVG('<path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.7"/>'),
  ask: SVG('<path d="M9 9a3 3 0 1 1 4.2 2.8c-.8.4-1.2.9-1.2 1.7V14"/><path d="M12 18h.01"/><circle cx="12" cy="12" r="10"/>'),
  crown: SVG('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>')
};
const icon = (par, name, cls) => { const s2 = mk('span', 'kz-ico' + (cls ? ' ' + cls : ''), par); s2.innerHTML = ICON[name] || ''; return s2; };

/* ---------- Sende-Warteschlange (Drosselung) ---------- */
const hiQ = [], loQ = [], sentT = [];
function enqueue(o, hi) { (hi ? hiQ : loQ).push(o); pump(); }
function pump() {
  if (!X || !X.gx) return;
  const t = performance.now(), budget = X.net && !(window.Net && Net.local) ? 10 : 200;
  while (sentT.length && t - sentT[0] > 1000) sentT.shift();
  while ((hiQ.length || loQ.length) && sentT.length < budget) { sentT.push(t); X.gx(hiQ.length ? hiQ.shift() : loQ.shift()); }
}
setInterval(pump, 200); // auch in Hintergrund-Tabs (requestAnimationFrame pausiert dort)
const chunks = str => { const out = []; for (let i = 0; i < str.length; i += CHUNK) out.push(str.slice(i, i + CHUNK)); return out.length ? out : ['']; };

/* ---------- Inhalte (Cache auf Clients, Speicher beim Host) ---------- */
let curG = '';
const blobs = new Map(), asm = new Map(), wanted = new Map();
let sec = null, toastT = 0;
const inkRx = { key: '', have: 0, dec: null, q: new Map(), pad: null, lastNeed: 0 };
function resetFor(gid) {
  if (gid === curG) return;
  curG = gid; blobs.clear(); asm.clear(); wanted.clear(); sec = null; pendingSub = null; localSub = '';
  hiQ.length = 0; loQ.length = 0; inbox.clear(); needT.clear(); inkTx.reset();
  inkRx.key = ''; inkRx.q.clear(); inkRx.pad = null;
}
function blobOf(key) {
  if (!X || !X.s) return null;
  if (X.isHost) { const b = X.s.blobs; return b && Object.prototype.hasOwnProperty.call(b, key) ? b[key] : null; }
  const v = blobs.get(curG + '|' + key); return v === undefined ? null : v;
}
function want(keys) {
  if (!X || X.isHost || !keys.length) return;
  const t = performance.now(), miss = keys.filter(k => blobOf(k) === null && !(wanted.get(k) > t - 2500));
  if (!miss.length) return;
  miss.forEach(k => wanted.set(k, t));
  enqueue({ k: 'need', g: curG, keys: miss.slice(0, 40) }, true);
}
function sendBlob(key, data, to) {
  const parts = chunks(data);
  parts.forEach((d, p) => { const o = { k: 'blob', g: curG, key, p, P: parts.length, d }; if (to) o.to = to; enqueue(o, !!to); });
}

/* ---------- Host: Abgaben, Live-Strom, Nachforderungen ---------- */
const inbox = new Map(), needT = new Map();
function hostSub(pid, n, content) {
  const s = X.s, t = E.myTask(s, pid);
  if (!t || t.n !== n || s.phase !== 'work') return;
  let v;
  if (t.kind === 't') v = E.clean(content, 100);
  else { if (!C.valid(content)) return; v = C.isEmpty(content) ? '' : content; }
  const r = E.submit(s, pid, n, t.kind, v);
  if (!r) return;
  if (!r.empty) sendBlob(r.key, v);
  if (X.bump) X.bump();
}
function hostInk(pid, ti, o, d) {
  const s = X.s;
  if (s.kind !== 'live' || typeof d !== 'string' || d.length > CHUNK) return false;
  const r = C.decode(d, s.inkDec || undefined);
  if (!r || !E.addInk(s, pid, ti, o, d, r.st)) return false;
  enqueue({ k: 'ink', g: s.gid, ti, o, n: 1, d }, true);
  if (pid !== X.me) rxInk(s.gid, ti, o, 1, d); // der Host sieht mit
  return true;
}
function allowedKey(s, pid, key) {
  if (!KEY_RE.test(key)) return false;
  const c = +key.split('.')[0];
  if (s.phase === 'work') { const t = E.myTask(s, pid), n = +key.split('.')[1]; return !!t && c === t.c && n < s.step; } // nur frühere Beiträge der eigenen Kette
  return (s.phase === 'reveal' || s.phase === 'done') && c <= s.rc;
}
function sendSec(pid, st) {
  const s = st || (X && X.s);
  if (!s || s.kind !== 'live' || pid !== s.drawer) return;
  const o = { k: 'sec', g: s.gid, ti: s.ti };
  if (s.phase === 'choose') o.ch = s.choices.map(c => ({ w: c.w, l: c.label }));
  else if (s.word) o.w = s.word; else return;
  if (pid === X.me) { onSec(o); return; }
  o.to = pid; enqueue(o, true);
}
function sendInkFrom(pid, from) {
  const s = X.s; if (s.kind !== 'live' || from < 0 || from >= s.ink.length) return;
  let o = from;
  while (o < s.ink.length) { let d = '', n = 0; while (o + n < s.ink.length && d.length + s.ink[o + n].length <= CHUNK) { d += s.ink[o + n]; n++; } if (!n) break; enqueue({ k: 'ink', to: pid, g: s.gid, ti: s.ti, o, n, d }, true); o += n; }
}
function hostMsg(m, pid) {
  const s = X.s; if (!s || m.g !== s.gid) return;
  if (m.k === 'sub') {
    if (s.kind !== 'chain' || !Number.isInteger(m.n) || !Number.isInteger(m.p) || !Number.isInteger(m.P) || m.P < 1 || m.P > 5 || m.p < 0 || m.p >= m.P || typeof m.d !== 'string' || m.d.length > CHUNK) return;
    let b = inbox.get(pid);
    if (!b || b.n !== m.n || b.P !== m.P) { b = { n: m.n, P: m.P, parts: [] }; inbox.set(pid, b); }
    b.parts[m.p] = m.d;
    if (b.parts.filter(x => typeof x === 'string').length === b.P) { inbox.delete(pid); hostSub(pid, m.n, b.parts.join('')); }
  } else if (m.k === 'ink') {
    if (!Number.isInteger(m.ti) || !Number.isInteger(m.o)) return;
    if (!hostInk(pid, m.ti, m.o, m.d) && s.kind === 'live' && m.ti === s.ti && m.o > s.ink.length) enqueue({ k: 'inkack', to: pid, g: s.gid, ti: s.ti, have: s.ink.length }, true);
  } else if (m.k === 'need') {
    const t = performance.now(); if (t - (needT.get(pid) || 0) < 600) return; needT.set(pid, t);
    if (Array.isArray(m.keys) && s.kind === 'chain') m.keys.slice(0, 40).forEach(k => { if (typeof k === 'string' && allowedKey(s, pid, k) && s.blobs[k]) sendBlob(k, s.blobs[k], pid); });
    if (Number.isInteger(m.ink) && s.kind === 'live' && m.ti === s.ti) sendInkFrom(pid, m.ink);
    if (m.sec === 1 && s.kind === 'live') sendSec(pid);
  }
}

/* ---------- Client: eingehende Inhalte ---------- */
function onSec(m) {
  if (m.g !== curG || !Number.isInteger(m.ti)) return;
  if (!sec || sec.ti !== m.ti) sec = { ti: m.ti };
  if (Array.isArray(m.ch) && m.ch.length <= 3 && m.ch.every(c => isObj(c) && typeof c.w === 'string' && c.w.length <= 70 && typeof c.l === 'string' && c.l.length <= 10)) sec.ch = m.ch;
  if (typeof m.w === 'string' && m.w.length <= 70) sec.w = m.w;
}
function rxInk(g, ti, o, n, d) {
  const key = g + '|' + ti;
  if (inkRx.key !== key) { inkRx.key = key; inkRx.have = 0; inkRx.dec = null; inkRx.q.clear(); inkRx.pad = null; }
  if (o >= inkRx.have && !inkRx.q.has(o)) inkRx.q.set(o, { n, d });
  drainInk();
}
function drainInk() {
  if (!inkRx.pad) return;
  while (inkRx.q.has(inkRx.have)) {
    const c = inkRx.q.get(inkRx.have); inkRx.q.delete(inkRx.have);
    const r = C.decode(c.d, inkRx.dec || undefined);
    if (!r) { inkRx.q.clear(); return; }
    inkRx.dec = r.st; inkRx.have += c.n; inkRx.pad.feed(r.evs);
  }
  for (const o of inkRx.q.keys()) if (o < inkRx.have) inkRx.q.delete(o);
}
function needInk(ti) {
  const t = performance.now(); if (X.isHost || t - inkRx.lastNeed < 1500) return;
  inkRx.lastNeed = t; enqueue({ k: 'need', g: curG, ti, ink: inkRx.have }, true);
}
function clientMsg(m) {
  if (m.k === 'blob') {
    if (m.g !== curG || typeof m.key !== 'string' || !KEY_RE.test(m.key) || !Number.isInteger(m.p) || !Number.isInteger(m.P) || m.P < 1 || m.P > 5 || m.p < 0 || m.p >= m.P || typeof m.d !== 'string' || m.d.length > CHUNK) return;
    const id = curG + '|' + m.key; if (blobs.has(id)) return;
    let a = asm.get(id); if (!a || a.P !== m.P) { a = { P: m.P, parts: [] }; asm.set(id, a); }
    a.parts[m.p] = m.d;
    if (a.parts.filter(x => typeof x === 'string').length === a.P) { asm.delete(id); const v = a.parts.join(''); if (v.length <= C.MAX_LEN) blobs.set(id, v); }
  } else if (m.k === 'ink') {
    if (m.g !== curG || !Number.isInteger(m.ti) || !Number.isInteger(m.o) || !Number.isInteger(m.n) || m.n < 1 || typeof m.d !== 'string' || m.d.length > CHUNK) return;
    if (X.s && X.s.drawer === X.me) return; // eigener Strom
    rxInk(m.g, m.ti, m.o, m.n, m.d);
    if (m.o > inkRx.have) needInk(m.ti);
  } else if (m.k === 'inkack') {
    if (m.g === curG && Number.isInteger(m.have)) inkTx.resend(m.ti, m.have);
  } else if (m.k === 'sec') onSec(m);
  else if (m.k === 'priv') { if (m.g === curG && typeof m.x === 'string') toast(m.x.slice(0, 60)); }
}

/* ---------- Eigene Abgabe (Ketten-Modi) ---------- */
let pendingSub = null, localSub = '';
function doSubmit(n, content) {
  const tag = curG + ':' + n; if (localSub === tag) return; localSub = tag;
  if (X.isHost) { hostSub(X.me, n, content); return; }
  pendingSub = { n, content, at: performance.now(), tries: 0 };
  sendSub(pendingSub);
}
function sendSub(ps) { const parts = chunks(ps.content); parts.forEach((d, p) => enqueue({ k: 'sub', g: curG, n: ps.n, p, P: parts.length, d })); }
function checkPending(v) {
  if (!pendingSub || X.isHost) return;
  if (v.phase !== 'work' || v.step !== pendingSub.n || (v.sub && v.sub[X.me])) { pendingSub = null; return; }
  const t = performance.now();
  if (t - pendingSub.at > 3500 && pendingSub.tries < 3) { pendingSub.tries++; pendingSub.at = t; sendSub(pendingSub); }
}

/* ---------- Live-Strom des Zeichners ---------- */
const inkTx = {
  enc: null, out: [], ti: -1, g: '', base: 0,
  reset() { this.enc = null; this.out = []; this.ti = -1; this.g = ''; this.base = 0; },
  /* base: Stücke, die der Host für diesen Zug schon hat (Wiedereinstieg des Zeichners nach Neuladen) */
  start(ti, base) { this.enc = C.encoder(); this.out = []; this.ti = ti; this.g = curG; this.base = base || 0; },
  flush(pad) {
    if (!this.enc || !pad) return;
    const evs = pad.take(); if (!evs.length) return;
    const d = this.enc.encode(evs); if (!d) return;
    const o = this.base + this.out.length; this.out.push(d);
    if (X.isHost) hostInk(X.me, this.ti, o, d); else enqueue({ k: 'ink', g: this.g, ti: this.ti, o, d }, true);
  },
  resend(ti, have) {
    if (ti !== this.ti || X.isHost) return;
    for (let o = Math.max(have, this.base); o < this.base + this.out.length; o++) enqueue({ k: 'ink', g: this.g, ti, o, d: this.out[o - this.base] }, true);
  }
};

/* ---------- Timer ---------- */
let tSig = '', tDead = 0, tSeen = null;
function remainMs(v) {
  if (X.isHost) return Math.max(0, (X.s.endsAt || 0) - performance.now());
  const now = performance.now(), sig = v.gid + v.phase + (v.kind === 'chain' ? v.step : v.ti);
  if (sig !== tSig) { tSig = sig; tDead = now + (v.left || 0); tSeen = v; }
  else if (v !== tSeen) { tSeen = v; const d = now + (v.left || 0); if (Math.abs(d - tDead) > 1200) tDead = d; }
  return Math.max(0, tDead - now);
}

/* ---------- Oberfläche: Grundgerüst ---------- */
let root = null, hd = null, body = null, overEl = null, toastEl = null, scr = null, awake = false, overKey = null, viewS = null, viewSeq = -1, viewCache = null;
function ensure() {
  if (root) return;
  if (!document.querySelector('link[data-kz]')) { const l = mk('link', '', document.head); l.rel = 'stylesheet'; l.href = 'kritzel/kritzel.css'; l.dataset.kz = '1'; }
  root = mk('div', 'kz', document.body); root.style.display = 'none';
  hd = mk('header', 'kz-hd', root);
  const back = button('← Verlassen', 'ghost small', hd, () => { if (X) X.ctl.leave(); });
  back.setAttribute('aria-label', 'Spiel verlassen');
  hd.appendChild(mk('div', 'kz-hd-t'));
  mk('div', 'kz-timer', hd);
  body = mk('main', 'kz-body', root);
  overEl = mk('div', 'kz-over', root); overEl.style.display = 'none';
  toastEl = mk('div', 'kz-toast', root); toastEl.setAttribute('role', 'status');
}
function toast(t) { if (!toastEl || !t) return; toastEl.textContent = t; toastEl.classList.add('on'); toastT = performance.now(); }
function header(v, remain) {
  const t = hd.querySelector('.kz-hd-t'), M = E.MODES[v.mode];
  const ph = v.kind === 'chain'
    ? (v.phase === 'work' ? 'Schritt ' + (v.step + 1) + ' von ' + v.steps : v.phase === 'reveal' ? 'Auswertung' : 'Siegerehrung')
    : (v.phase === 'done' ? 'Siegerehrung' : 'Runde ' + Math.min(v.round, v.rounds) + ' von ' + v.rounds);
  const txt = 'Kritzel-Party · ' + M.name + ' · ' + ph;
  if (t.textContent !== txt) t.textContent = txt;
  const tm = hd.querySelector('.kz-timer'), show = v.phase === 'work' || v.phase === 'draw' || v.phase === 'choose';
  const s = show ? String(Math.ceil(remain / 1000)) : '';
  if (tm.textContent !== s) tm.textContent = s;
  tm.classList.toggle('low', show && remain <= 10000);
  tm.style.visibility = show ? 'visible' : 'hidden';
}
/* Bild-Komponente: zeigt eine kodierte Zeichnung (optional Strich für Strich). */
function Pic(par, cls) {
  const el = mk('div', 'kz-pic' + (cls ? ' ' + cls : ''), par), cv = mk('canvas', '', el);
  let src = null, pl = null, img = null, dirty = true, done = false;
  new ResizeObserver(() => { dirty = true; }).observe(el);
  return {
    el, cv,
    set(enc, animate) { if (enc === src) return; src = enc; done = false; dirty = true; if (animate && !RM && enc) { pl = P.player(enc); img = null; } else { pl = null; img = enc ? P.image(enc) : null; } },
    frame() {
      if (pl && !done) { done = pl.step(Math.max(4, Math.ceil(pl.total / 80))); dirty = true; }
      if (dirty) { dirty = false; P.paint(cv, pl ? pl.cv : img); }
    },
    paint(a, o) { P.paint(cv, a, o); }
  };
}
/* Zeitbalken unter Aufgaben */
function bar(par) { const b = mk('div', 'kz-bar', par); mk('i', '', b); return f => { b.firstChild.style.width = (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%'; b.classList.toggle('low', f < .2); }; }

/* ---------- Ketten-Modi: Arbeitsschritt ---------- */
const TASK_TXT = {
  write0: ['Schreib einen Satz', 'Etwas Lustiges, das die anderen zeichnen sollen.'],
  writeTheme: ['Thema fürs Daumenkino', 'Worum soll sich euer kleiner Film drehen?'],
  writeNew: ['Neuer Anfang', 'Hier ist die Kette leer – denk dir etwas Neues aus.'],
  guess: ['Was ist das?', 'Beschreibe die Zeichnung in einem Satz.'],
  draw: ['Zeichne', ''], memo: ['Merk es dir!', 'Gleich verschwindet das Bild – dann zeichnest du es nach.'],
  frame: ['Nächstes Einzelbild', 'Das vorige Bild schimmert durch. Bewege die Szene ein kleines Stück weiter.']
};
function workScreen(v, key) {
  const t = E.myTask(v, X.me), el = mk('div', 'kz-work'), card = mk('div', 'kz-card kz-task', el);
  const dots = mk('div', 'kz-dots', card); dots.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < v.steps; i++) mk('i', i < v.step ? 'done' : i === v.step ? 'on' : '', dots);
  const hrow = mk('div', 'kz-hrow', card), tic = icon(hrow, 'pen', 'kz-tico');
  const h = mk('h2', 'kz-h', hrow), sub = mk('p', 'kz-sub', card), quote = mk('p', 'kz-quote', card); quote.style.display = 'none';
  const setBar = bar(card), area = mk('div', 'kz-area', el), foot = mk('div', 'kz-foot', el);
  let pad = null, input = null, pic = null, sent = false, memoEnd = 0, memoLoaded = 0, padWait = 0, timer = 0;
  const kind = t.kind, step = v.step;
  const submit = () => {
    if (sent) return; sent = true;
    const content = kind === 't' ? E.clean(input ? input.value : '', 80) : (pad ? pad.export() : '');
    if (pad) pad.lock(true); if (input) input.disabled = true;
    doSubmit(step, content); beep(660, 880, .08);
  };
  const doneBtn = button('Fertig', 'primary', foot, submit);
  const prevTxt = () => { if (t.prevKind === 't') return blobOf(t.prev); return null; };
  let txt = TASK_TXT[t.task] || TASK_TXT.draw;
  if (t.task === 'write') txt = v.mode === 'flip' ? TASK_TXT.writeTheme : step === 0 ? TASK_TXT.write0 : TASK_TXT.writeNew;
  h.textContent = txt[0]; sub.textContent = txt[1];
  tic.innerHTML = ICON[t.task === 'write' ? 'text' : t.task === 'guess' ? 'ask' : t.task === 'memo' ? 'eye' : t.task === 'frame' ? 'flip' : 'pen'];
  if (t.task === 'draw') {
    if (v.mode === 'knock') { const seed = v.seeds[t.c]; h.textContent = seed ? 'Zeichne' : 'Freie Zeichnung'; sub.textContent = seed ? 'Die anderen zeichnen dein Bild nachher aus dem Gedächtnis nach.' : 'Zeichne, was du willst – die anderen zeichnen es nachher aus dem Gedächtnis nach.'; if (seed) { quote.style.display = ''; quote.textContent = '„' + seed + '“'; } }
    else { sub.textContent = v.mode === 'blind' ? 'Blindflug: Du siehst deine Striche nicht – nur deinen Cursor.' : 'Bring den Satz deines Vorgängers aufs Papier.'; quote.style.display = ''; quote.textContent = 'Lade …'; }
  }
  if (t.task === 'frame') { const th = v.theme || (v.meta[t.c][0] === 't' ? blobOf(t.c + '.0') : ''); if (th) { quote.style.display = ''; quote.textContent = 'Thema: ' + th; } }
  const makePad = onion => {
    pad = P.create({ edit: true, blind: v.mode === 'blind', onion, onFull: () => toast('Die Zeichnung ist voll – bitte abgeben.') });
    area.appendChild(pad.el); curPad = pad;
  };
  if (t.task === 'write' || t.task === 'guess') {
    if (t.task === 'guess') { pic = Pic(area, 'big'); }
    const row = mk('div', 'kz-inrow', area);
    input = mk('input', 'kz-in', row); input.type = 'text'; input.maxLength = 80; input.autocomplete = 'off'; input.spellcheck = false;
    input.placeholder = t.task === 'guess' ? 'Ich sehe …' : v.mode === 'flip' ? 'z. B. Ein Hund jagt seinen Schwanz' : 'z. B. Ein Pinguin im Urlaub';
    input.setAttribute('aria-label', h.textContent);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (input.value.trim()) submit(); } });
    if (t.task === 'write') button('Zufallsidee', 'ghost', row, () => { const w = WD.list[Math.floor(Math.random() * WD.list.length)].w; input.value = w; input.focus(); });
    setTimeout(() => { try { if (matchMedia('(pointer:fine)').matches) input.focus(); } catch (e) {} }, 60);
  } else if (t.task === 'draw') makePad(null);
  else if (t.task === 'memo') { pic = Pic(area, 'big'); doneBtn.disabled = true; }
  else if (t.task === 'frame') { if (!t.prev || t.prevKind !== 'd') makePad(null); else padWait = performance.now(); }
  if (t.prev) want([t.prev]);
  if (t.task === 'frame' && v.theme === '' && v.meta[t.c][0] === 't') want([t.c + '.0']);
  /* Auto-Abgabe auch, wenn der Tab im Hintergrund ist (Timer laufen dort weiter, rAF nicht) */
  let armed = 0;
  const arm = ms => { armed = performance.now() + ms; clearTimeout(timer); timer = setTimeout(submit, Math.max(0, ms - 400)); };
  arm(remainMs(v));
  return {
    key, el,
    update(v2, remain) {
      setBar(remain / Math.max(1, v2.dur));
      if (!sent && Math.abs(performance.now() + remain - armed) > 1000) arm(remain);
      if (!sent && remain <= 350) submit();
      if (t.task === 'draw' && v.mode !== 'knock') { const p = prevTxt(); if (p !== null) quote.textContent = '„' + p + '“'; else want([t.prev]); }
      if (t.task === 'frame' && !quote.textContent && v2.meta[t.c][0] === 't') { const th = blobOf(t.c + '.0'); if (th) { quote.style.display = ''; quote.textContent = 'Thema: ' + th; } }
      if (t.task === 'frame' && !pad) { const enc = blobOf(t.prev); if (enc !== null || performance.now() - padWait > 3000) makePad(enc); else want([t.prev]); }
      if (t.task === 'guess' && pic) { const enc = blobOf(t.prev); if (enc !== null) pic.set(enc, false); else want([t.prev]); pic.frame(); }
      if (t.task === 'memo') {
        const enc = blobOf(t.prev), now = performance.now();
        if (enc !== null && !memoLoaded) { memoLoaded = now; memoEnd = now + E.MEMO; pic.set(enc, false); }
        if (enc === null) want([t.prev]);
        if (pic) { pic.frame(); const left = Math.max(0, memoEnd - now); sub.textContent = memoLoaded ? 'Noch ' + Math.ceil(left / 1000) + ' s ansehen …' : 'Lade das Bild …'; }
        if (pic && memoLoaded && now >= memoEnd) { pic.el.remove(); pic = null; tic.innerHTML = ICON.pen; h.textContent = 'Jetzt nachzeichnen'; sub.textContent = 'Aus dem Gedächtnis – so genau du kannst.'; makePad(null); doneBtn.disabled = false; }
      }
    },
    destroy() { clearTimeout(timer); if (curPad === pad) curPad = null; el.remove(); }
  };
}
function waitScreen(v, key, gone) {
  const el = mk('div', 'kz-work'), card = mk('div', 'kz-card kz-center', el);
  if (gone) mk('div', 'kz-check', card, '!');
  else { const d = mk('div', 'kz-doodle', card); d.innerHTML = '<svg viewBox="0 0 160 70" aria-hidden="true"><path pathLength="1" d="M8 48C26 16 40 60 58 34S88 14 100 38s26 18 34-6 14-10 18 2"/></svg>'; icon(d, 'pen', 'kz-dpen'); }
  mk('h2', 'kz-h', card, gone ? 'Verbindung unterbrochen' : 'Abgegeben');
  const sub = mk('p', 'kz-sub', card, gone ? 'Du wurdest als abwesend markiert. Lade neu, um wieder einzusteigen.' : 'Warte auf die anderen …');
  if (gone) button('Neu verbinden', 'primary', card, () => { location.href = location.pathname + '?g=kritzel&room=' + X.code + (window.Net && Net.local ? '&local' : ''); });
  const chips = mk('div', 'kz-chips', card), setBar = bar(card);
  let sig = '';
  return {
    key, el,
    update(v2, remain) {
      setBar(remain / Math.max(1, v2.dur));
      const s2 = JSON.stringify([v2.sub, v2.gone, v2.meta]); if (s2 === sig) return; sig = s2;
      chips.textContent = '';
      let n = 0;
      v2.order.forEach((id, i) => {
        const c = E.chainOf(v2, i, v2.step), ks = v2.meta[c], done = (ks[v2.step] && ks[v2.step] !== '-') || v2.sub[id];
        if (done) n++;
        const ch = mk('span', 'kz-chip' + (done ? ' ok' : '') + (v2.gone[id] ? ' gone' : ''), chips); avatar(ch, id, nameOf(v2, id), 'xs'); mk('span', '', ch, nameOf(v2, id) + (done ? ' ✓' : ''));
      });
      if (!gone) sub.textContent = n + ' von ' + v2.order.length + ' fertig – es geht weiter, sobald alle abgegeben haben.';
    },
    destroy() { el.remove(); }
  };
}

/* ---------- Ketten-Modi: Auswertung ---------- */
const liked = new Set();
function realOf(ks) { const r = []; for (let i = 0; i < ks.length; i++) if (ks[i] === 't' || ks[i] === 'd') r.push(i); return r; }
function likeBtn(par, v, c, n) {
  const key = c + '.' + n, by = E.worker(v, c, n), b = mk('button', 'kz-like', par); b.type = 'button';
  const upd = v2 => { const cnt = (v2.likes && v2.likes[key]) || 0, l = '♥ ' + cnt, mine = liked.has(curG + key); if (b.textContent !== l) b.textContent = l; b.classList.toggle('on', mine); b.disabled = by === X.me || mine; };
  b.setAttribute('aria-label', 'Gefällt mir'); b.title = by === X.me ? 'Dein Beitrag' : 'Gefällt mir';
  b.onclick = () => { if (b.disabled) return; liked.add(curG + key); act({ k: 'lk', c, n }); beep(880, 1100, .06); upd(viewNow()); };
  upd(v); return upd;
}
function revealScreen(v, key) {
  const c = v.rc, ks = v.meta[c], items = realOf(ks), el = mk('div', 'kz-rev');
  const head = mk('div', 'kz-card kz-revhd', el);
  mk('div', 'kz-kicker', head, 'Kette ' + (c + 1) + ' von ' + v.N);
  mk('h2', 'kz-h', head, 'Gestartet von ' + nameOf(v, v.order[c]));
  const meta = mk('p', 'kz-sub', head);
  if (v.mode === 'knock') meta.textContent = v.seeds[c] ? 'Startbegriff: „' + v.seeds[c] + '“' : 'Freie Start-Zeichnung';
  else if (v.mode === 'flip') meta.textContent = v.theme ? 'Thema: ' + v.theme : '';
  else meta.textContent = v.mode === 'blind' ? 'Blindflug – so sah es wirklich aus.' : 'Vom ersten Satz bis zum letzten Tipp.';
  const ctr = mk('div', 'kz-revctl');
  const ups = [], pics = [];
  const keys = items.map(n => c + '.' + n);
  let shown = 0, stage = null, strip = null, t0 = performance.now();
  const list = mk('div', 'kz-chain', el);
  function addItem(n) {
    const by = E.worker(v, c, n), kd = ks[n], card = mk('div', 'kz-item ' + (kd === 't' ? 'txt' : 'img'), list);
    const top = mk('div', 'kz-itemhd', card), who = mk('span', 'kz-who', top); avatar(who, by, nameOf(v, by), 'sm'); mk('span', 'kz-by', who, nameOf(v, by) + (kd === 't' ? (n === 0 ? ' schrieb' : ' meinte') : ' zeichnete'));
    ups.push(likeBtn(top, v, c, n));
    if (kd === 't') { const q = mk('p', 'kz-say', card, '…'); pics.push({ n, q }); }
    else { const p = Pic(card); pics.push({ n, p, anim: true }); }
    beep(520 + shown * 40, 700 + shown * 40, .06);
    setTimeout(() => { try { card.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'end' }); } catch (e) {} }, 30);
  }
  if (v.mode === 'knock' || v.mode === 'flip') {
    list.classList.add('strip');
    stage = Pic(el, 'stage');
    el.insertBefore(stage.el, list);
    if (v.mode === 'flip' && ks[0] === 't') meta.textContent = 'Thema: …';
    strip = items.filter(n => ks[n] === 'd').map((n, i) => {
      const card = mk('div', 'kz-thumb', list), p = Pic(card, 'thumb'), lab = mk('div', 'kz-itemhd', card);
      mk('span', 'kz-by', lab, (v.mode === 'flip' ? 'Bild ' + (i + 1) : i === 0 ? 'Original' : 'Kopie ' + i) + ' · ' + nameOf(v, E.worker(v, c, n)));
      ups.push(likeBtn(lab, v, c, n)); return { n, p };
    });
  }
  el.appendChild(ctr);
  const nx = button('Weiter', 'primary', ctr, () => act({ k: 'nx' })), wait = mk('p', 'kz-sub', ctr, 'Der Host deckt auf …');
  want(keys);
  return {
    key, el,
    update(v2) {
      ups.forEach(u => u(v2));
      if (!stage) while (shown < Math.min(v2.ri, items.length)) addItem(items[shown++]);
      const missing = keys.filter(k => blobOf(k) === null); if (missing.length) want(missing);
      for (const it of pics) { const b = blobOf(c + '.' + it.n); if (b === null) continue; if (it.q) { if (it.q.textContent !== '„' + b + '“') it.q.textContent = '„' + b + '“'; } else { it.p.set(b, true); it.p.frame(); } }
      if (stage) {
        const imgs = strip.map(x => { const b = blobOf(c + '.' + x.n); if (b !== null) { x.p.set(b, false); x.p.frame(); } return b === null ? null : P.image(b); }).filter(Boolean);
        if (v.mode === 'flip' && ks[0] === 't') { const th = blobOf(c + '.0'); if (th !== null && meta.textContent !== 'Thema: ' + th) meta.textContent = 'Thema: ' + th; }
        const el2 = performance.now() - t0;
        if (imgs.length) {
          if (v.mode === 'flip') { const i = Math.floor(el2 / 167) % imgs.length; stage.paint(imgs[i]); }
          else { const per = 1900, cyc = per * imgs.length + 1200, tt = el2 % cyc, i = Math.min(imgs.length - 1, Math.floor(tt / per)), f = RM ? 0 : Math.max(0, Math.min(1, (tt - i * per - per + 500) / 500)); stage.paint(imgs[i], { src2: i + 1 < imgs.length ? imgs[i + 1] : null, alpha: 1 - (i + 1 < imgs.length ? f : 0), alpha2: f }); }
        }
      }
      const isHost = X.isHost, more = !stage && v2.ri < items.length;
      let nextChain = false; for (let k = c + 1; k < v2.N; k++) if (realOf(v2.meta[k]).length) { nextChain = true; break; }
      nx.style.display = isHost && v2.phase === 'reveal' ? '' : 'none'; wait.style.display = !isHost && v2.phase === 'reveal' ? '' : 'none';
      const lab = more ? 'Weiter' : nextChain ? 'Nächste Kette' : 'Zur Siegerehrung'; if (nx.textContent !== lab) nx.textContent = lab;
    },
    destroy() { el.remove(); }
  };
}

/* ---------- Live-Rate-Modi ---------- */
let curPad = null;
function liveScreen(v, key) {
  const ti = v.ti, el = mk('div', 'kz-live'), info = mk('div', 'kz-card kz-linfo', el);
  const who = mk('div', 'kz-kicker', info), word = mk('div', 'kz-mask', info), setBar = bar(info);
  const grid = mk('div', 'kz-lgrid', el), left = mk('div', 'kz-lleft', grid), right = mk('div', 'kz-lright', grid);
  const boardWrap = mk('div', 'kz-lboard', left), ovl = mk('div', 'kz-lov', boardWrap);
  const players = mk('div', 'kz-card kz-plist', right), chatBox = mk('div', 'kz-card kz-chat', right), log = mk('div', 'kz-log', chatBox);
  log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
  const row = mk('form', 'kz-inrow', chatBox), input = mk('input', 'kz-in', row);
  input.type = 'text'; input.maxLength = 60; input.autocomplete = 'off'; input.spellcheck = false; input.placeholder = 'Dein Tipp …'; input.setAttribute('aria-label', 'Tipp oder Chat');
  button('Senden', 'small', row, () => row.requestSubmit ? row.requestSubmit() : row.onsubmit({ preventDefault() {} }));
  row.onsubmit = e => { e.preventDefault(); const x = input.value.trim(); if (x) act({ k: 'g', x: x.slice(0, 60) }); input.value = ''; };
  let pad = null, drawer = v.drawer === X.me, seen = -1, pSig = '', oSig = '', flushT = 0, maskSig = '';
  const mine = () => v.drawer === X.me;
  if (!drawer) { pad = P.create({ edit: false }); boardWrap.insertBefore(pad.el, ovl); inkRx.pad = null; rxInk(curG, ti, -1, 0, ''); inkRx.pad = pad; drainInk(); }
  function choose(v2) {
    ovl.textContent = ''; ovl.style.display = 'flex';
    const box = mk('div', 'kz-card kz-choose', ovl);
    if (mine()) {
      mk('h2', 'kz-h', box, 'Wähle deinen Begriff');
      if (!sec || sec.ti !== ti || !sec.ch) { mk('p', 'kz-sub', box, 'Lade Begriffe …'); if (!X.isHost) enqueue({ k: 'need', g: curG, ti, sec: 1 }, true); return; }
      const r = mk('div', 'kz-opts', box);
      sec.ch.forEach((c, i) => { const b = button('', 'opt', r, () => { act({ k: 'pk', i }); box.textContent = ''; mk('p', 'kz-sub', box, 'Los geht’s …'); }); b.dataset.lv = c.l; mk('small', '', b, c.l); mk('b', '', b, c.w); });
    } else { mk('h2', 'kz-h', box, nameOf(v2, v2.drawer) + ' wählt einen Begriff …'); mk('p', 'kz-sub', box, 'Gleich wird gezeichnet. Tippe deine Tipps unten in den Chat.'); }
  }
  function ending(v2) {
    ovl.textContent = ''; ovl.style.display = 'flex';
    const box = mk('div', 'kz-card kz-choose', ovl);
    if (v2.why === 'gone') mk('h2', 'kz-h', box, 'Zug übersprungen');
    else { mk('div', 'kz-kicker', box, v2.why === 'all' ? 'Alle haben es erraten!' : 'Die Zeit ist um'); const hw = mk('h2', 'kz-h kz-word', box, v2.word ? 'Das Wort war:' : ''); if (v2.word) tiles(hw, v2.word); }
    const g = mk('div', 'kz-gains', box);
    v2.order.filter(id => v2.gain[id]).sort((a, b) => v2.gain[b] - v2.gain[a]).forEach(id => { const r = mk('div', 'kz-gain', g); mk('span', '', r, nameOf(v2, id) + (id === v2.drawer ? ' (Zeichner)' : '')); mk('b', '', r, '+' + v2.gain[id]); });
    if (!g.childNodes.length && v2.why !== 'gone') mk('p', 'kz-sub', box, 'Niemand hat es erraten.');
  }
  return {
    key, el,
    update(v2, remain) {
      v = v2;
      const insider = mine() || !!v2.guessed[X.me];
      /* Kopfzeile: wer zeichnet, Wortmaske bzw. Begriff */
      const w1 = v2.phase === 'done' || !v2.drawer ? 'Spiel vorbei' : mine() ? 'Du zeichnest' : nameOf(v2, v2.drawer) + ' zeichnet'; if (who.textContent !== w1) who.textContent = w1;
      let ms;
      if (v2.phase === 'choose') ms = mine() ? 'Wähle einen Begriff' : '…';
      else if (v2.phase === 'draw') ms = mine() ? (sec && sec.ti === ti && sec.w ? sec.w : '…') : v2.guessed[X.me] ? 'Erraten! ✓' : v2.mask;
      else ms = v2.word || '';
      if (ms !== maskSig) {
        maskSig = ms; word.textContent = '';
        if (v2.phase === 'draw' && !mine() && !v2.guessed[X.me]) {
          // Wortweise gruppiert: umgebrochen wird nur zwischen Wörtern, nie mitten im Wort
          for (const t of ms.split(' ').filter(Boolean)) {
            if (t === '+') { mk('span', 'plus', word, '+'); continue; }
            const w = mk('span', 'w', word);
            for (const ch of Array.from(t)) mk('span', ch === '_' ? 'slot' : 'ch', w, ch === '_' ? '' : ch);
          }
          const n = Array.from(ms).filter(ch => ch !== ' ' && ch !== '+').length; mk('small', '', word, '(' + v2.mask.split(' + ').map(p => p.split(' ').map(w => Array.from(w).length).join(' ')).join(' + ') + ')');
          word.setAttribute('aria-label', 'Gesuchtes Wort mit ' + n + ' Zeichen');
        } else word.textContent = ms;
      }
      if (mine() && v2.phase === 'draw' && (!sec || sec.ti !== ti || !sec.w) && !X.isHost) enqueue({ k: 'need', g: curG, ti, sec: 1 }, true);
      setBar(v2.phase === 'end' ? 0 : remain / Math.max(1, v2.dur));
      /* Zeichenfläche */
      if (mine() && v2.phase === 'draw' && !pad) { pad = P.create({ edit: true, onFull: () => toast('Die Zeichnung ist voll.') }); boardWrap.insertBefore(pad.el, ovl); curPad = pad; inkTx.start(ti, v2.inkN || 0); }
      if (mine() && pad && v2.phase === 'draw' && performance.now() - flushT > 150) { flushT = performance.now(); inkTx.flush(pad); }
      if (mine() && pad && v2.phase !== 'draw') { inkTx.flush(pad); pad.lock(true); }
      if (!mine() && pad) { if (v2.inkN > inkRx.have && inkRx.key === curG + '|' + ti) needInk(ti); }
      if (mine() && !pad && v2.phase !== 'choose') { const ph = mk('div', 'kz-pad'); boardWrap.insertBefore(ph, ovl); pad = { el: ph, lock() {}, take: () => [] }; }
      /* Hinweis-Ebene */
      const os = v2.phase + '|' + (v2.phase === 'choose' ? (sec && sec.ti === ti && sec.ch ? 'c' : '') : v2.phase === 'end' ? JSON.stringify(v2.gain) + v2.word : '');
      if (os !== oSig) { oSig = os; if (v2.phase === 'choose') choose(v2); else if (v2.phase === 'end') { ending(v2); beep(440, 660, .12); } else { ovl.style.display = 'none'; ovl.textContent = ''; } }
      /* Spielerliste */
      const ps = JSON.stringify([v2.score, v2.guessed, v2.gone, v2.drawer]);
      if (ps !== pSig) {
        pSig = ps; players.textContent = ''; mk('div', 'kz-kicker', players, 'Punkte');
        v2.order.slice().sort((a, b) => (v2.score[b] || 0) - (v2.score[a] || 0)).forEach(id => {
          const r = mk('div', 'kz-prow' + (id === X.me ? ' me' : '') + (v2.guessed[id] ? ' ok' : '') + (v2.gone[id] ? ' gone' : ''), players);
          const w = mk('span', 'kz-who', r); avatar(w, id, nameOf(v2, id), 'sm');
          mk('span', 'kz-pn', w, (id === v2.drawer ? '✎ ' : v2.guessed[id] ? '✓ ' : '') + nameOf(v2, id) + (id === X.me ? ' (du)' : ''));
          mk('b', '', r, String(v2.score[id] || 0));
        });
      }
      /* Chat */
      for (const m of v2.chat) {
        if (m.i <= seen) continue; seen = m.i;
        if (m.k === 'in' && !insider && m.by !== X.me) continue;
        const line = mk('div', 'kz-msg ' + m.k, log);
        if (m.k === 'c' || m.k === 'in') { mk('b', '', line, m.n + ': '); line.appendChild(document.createTextNode(m.x)); }
        else line.textContent = m.x;
        if (m.k === 'ok') beep(780, 1170, .1);
        while (log.childNodes.length > 60) log.firstChild.remove();
        log.scrollTop = log.scrollHeight;
      }
      input.placeholder = mine() && v2.phase === 'draw' ? 'Chat (nur für Eingeweihte) …' : v2.guessed[X.me] && v2.phase === 'draw' ? 'Chat mit allen, die es wissen …' : 'Dein Tipp …';
    },
    destroy() { if (curPad === pad) curPad = null; if (inkRx.pad === pad) inkRx.pad = null; el.remove(); }
  };
}

/* Wort als Plättchen, die nacheinander umklappen (Screenreader bekommen das ganze Wort) */
function tiles(par, text) {
  const wrap = mk('span', 'kz-tiles', par); wrap.setAttribute('aria-label', text); let n = 0;
  for (const t of String(text).split(' ').filter(Boolean)) { const w = mk('span', 'kz-tw', wrap); w.setAttribute('aria-hidden', 'true'); for (const ch of Array.from(t)) { const i = mk('i', '', w, ch); i.style.setProperty('--d', Math.min(1.1, n++ * .055).toFixed(3) + 's'); } }
}
/* Punktzahl läuft hoch, sobald die Säule steht */
function countUp(node, to, suffix, delay) {
  if (RM || !(to > 0)) { node.textContent = to + suffix; return; } node.textContent = '0' + suffix; const t0 = performance.now() + delay;
  const step = now => { if (!node.isConnected) return; const k = Math.max(0, Math.min(1, (now - t0) / 700)); node.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))) + suffix; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}

/* ---------- Siegerehrung ---------- */
function showOver(v, res) {
  overEl.textContent = ''; overEl.style.display = 'flex';
  const card = mk('div', 'kz-card kz-podium', overEl);
  mk('div', 'kz-kicker', card, 'Siegerehrung');
  const wins = Array.isArray(res.winners) ? res.winners : [];
  mk('h2', 'kz-h big', card, wins.length > 1 ? 'Geteilter Sieg' : wins.length ? (wins[0].id === X.me ? 'Du gewinnst!' : nameOf(v, wins[0].id) + ' gewinnt') : 'Fertig');
  const rank = v.order.map(id => ({ id, s: v.score[id] || 0 })).sort((a, b) => b.s - a.s);
  const pod = mk('div', 'kz-pod', card);
  const place = r => 1 + rank.filter(o => o.s > r.s).length; // gleiche Punkte = gleicher Platz
  [1, 0, 2].forEach(i => { const r = rank[i]; if (!r) return; const pl = place(r), col = mk('div', 'kz-col p' + (i + 1) + (pl < i + 1 ? ' tie' + pl : ''), pod); if (pl === 1) icon(col, 'crown', 'kz-crown'); avatar(col, r.id, nameOf(v, r.id), 'lg'); mk('span', 'kz-pn', col, nameOf(v, r.id)); countUp(mk('b', '', col), r.s, ' P', [900, 500, 150][i]); mk('i', '', col, String(pl)); });
  const rest = mk('ol', 'kz-rank', card); rest.start = 4;
  rank.slice(3).forEach(r => { const li = mk('li', '', rest); mk('span', '', li, nameOf(v, r.id)); mk('b', '', li, r.s + ' P'); });
  if (v.kind === 'chain') mk('p', 'kz-sub', card, '10 Punkte je Beitrag, 25 Punkte je Herz.');
  const bt = mk('div', 'kz-foot', card);
  if (X.isHost) button('Nochmal spielen', 'primary', bt, () => X.ctl.again());
  else { const b = button('Nochmal spielen', 'primary', bt, () => { X.ctl.rematch(); b.textContent = 'Angefragt – warte auf den Host …'; b.disabled = true; }); }
  button('Zurück zu den Spielen', 'ghost', bt, () => { X.ctl.leave(); location.href = 'games.html'; });
  if (!RM) { const cf = mk('div', 'kz-confetti', overEl); cf.setAttribute('aria-hidden', 'true'); for (let k = 0; k < 36; k++) { const q = mk('i', '', cf); q.style.left = (Math.random() * 100).toFixed(1) + '%'; q.style.background = GEMS[k % GEMS.length]; q.style.animationDelay = (Math.random() * .6).toFixed(2) + 's'; q.style.animationDuration = (2.2 + Math.random() * 1.6).toFixed(2) + 's'; q.style.setProperty('--x', ((Math.random() - .5) * 160).toFixed(0) + 'px'); q.style.setProperty('--r', ((Math.random() - .5) * 1440).toFixed(0) + 'deg'); } setTimeout(() => cf.remove(), 4600); }
  try { K.fx.celebrate(true, K.W / 2, K.H / 3); } catch (e) {}
  beep(660, 990, .18);
}

/* ---------- Prüfung des öffentlichen Stands (Clients: unvertrauenswürdig) ---------- */
function okView(v) {
  if (!isObj(v) || (v.kind !== 'chain' && v.kind !== 'live') || !E.MODES[v.mode] || typeof v.gid !== 'string' || !Array.isArray(v.order) || v.order.length < 1 || v.order.length > 12 || !v.order.every(okId)) return false;
  if (!isObj(v.names) || !isObj(v.score) || !isObj(v.gone) || typeof v.phase !== 'string') return false;
  if (v.kind === 'chain') return Number.isInteger(v.N) && v.N === v.order.length && Number.isInteger(v.step) && v.step >= 0 && v.step < v.N && Array.isArray(v.meta) && v.meta.length === v.N && v.meta.every(m => typeof m === 'string' && m.length <= v.N) && Array.isArray(v.tasks) && v.tasks.length === v.N && isObj(v.sub) && Number.isInteger(v.rc) && v.rc >= 0 && v.rc < v.N && Number.isInteger(v.ri) && Array.isArray(v.seeds) && isObj(v.likes);
  return Number.isInteger(v.ti) && typeof v.mask === 'string' && v.mask.length <= 80 && isObj(v.guessed) && isObj(v.gain) && Array.isArray(v.chat) && v.chat.length <= 40 && v.chat.every(m => isObj(m) && Number.isInteger(m.i) && typeof m.x === 'string' && typeof m.k === 'string' && typeof m.n === 'string');
}
function viewNow() {
  if (!X || !X.s) return null;
  if (!X.isHost) return X.s;
  if (X.s !== viewS || X.s.seq !== viewSeq) { viewS = X.s; viewSeq = X.s.seq; viewCache = E.publicState(X.s, performance.now()); }
  return viewCache;
}
function screenKey(v) {
  if (v.kind === 'live') return 'l|' + v.gid + '|' + v.ti;
  if (v.phase === 'work') {
    if (v.gone[X.me]) return 'w|' + v.gid + '|' + v.step + '|gone';
    const t = E.myTask(v, X.me); if (!t) return 'w|' + v.gid + '|x';
    const done = t.done || !!v.sub[X.me] || localSub === v.gid + ':' + v.step;
    return 'w|' + v.gid + '|' + v.step + '|' + (done ? 'wait' : t.task + '|' + t.c);
  }
  return 'r|' + v.gid + '|' + v.rc;
}
function build(key, v) {
  const p = key.split('|');
  if (p[0] === 'l') return liveScreen(v, key);
  if (p[0] === 'r') return revealScreen(v, key);
  if (p[3] === 'wait' || p[3] === 'gone' || p[2] === 'x') return waitScreen(v, key, p[3] === 'gone');
  return workScreen(v, key);
}
function frame(x) {
  X = x; ensure();
  const v = viewNow();
  if (!okView(v)) throw new Error('Ungültiger Spielstand');
  resetFor(v.gid); seatColors(v.order);
  if (!awake) { awake = true; root.style.display = 'flex'; requestAnimationFrame(() => root.classList.add('on')); }
  pump(); if (v.kind === 'chain') checkPending(v);
  const remain = remainMs(v);
  header(v, remain);
  const key = screenKey(v);
  if (!scr || scr.key !== key) { if (scr) scr.destroy(); scr = build(key, v); body.textContent = ''; body.appendChild(scr.el); body.scrollTop = 0; }
  try { scr.update(v, remain); } catch (e) { console.warn(e); }
  if (x.over && x.res) { if (overKey !== x.res) { overKey = x.res; showOver(v, x.res); } }
  else if (overKey) { overKey = null; overEl.style.display = 'none'; overEl.textContent = ''; }
  if (toastT && performance.now() - toastT > 2400) { toastT = 0; toastEl.classList.remove('on'); }
}
function sleep() {
  if (!awake) return; awake = false;
  if (scr) { scr.destroy(); scr = null; }
  overKey = null; overEl.style.display = 'none'; overEl.textContent = '';
  root.classList.remove('on'); root.style.display = 'none'; body.textContent = '';
  curG = ''; tSig = ''; liked.clear();
}

/* ---------- Lobby (eigene DOM-Ebene) ---------- */
let lob = null, lobSig = '';
const CFG_KEY = 'kritzel-cfg';
function loadCfg() { try { const c = JSON.parse(localStorage.getItem(CFG_KEY) || 'null'); if (E.okCfg(c)) return c; } catch (e) {} return E.defCfg(); }
function saveCfg(c) { try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) {} }
function seg(par, label, opts) {
  const w = mk('div', 'kz-field', par); mk('div', 'kz-label', w, label);
  const r = mk('div', 'kz-seg', w); r.setAttribute('role', 'radiogroup'); r.setAttribute('aria-label', label);
  const bs = opts.map(o => { const b = mk('button', '', r, o.l); b.type = 'button'; b.setAttribute('role', 'radio'); b.onclick = () => { if (!b.disabled && w._on) w._on(o.v); }; return { b, v: o.v }; });
  return { w, set(val, dis, on) { w._on = on; bs.forEach(x => { x.b.classList.toggle('on', x.v === val); x.b.setAttribute('aria-checked', x.v === val ? 'true' : 'false'); x.b.disabled = dis; }); } };
}
function ensureLobby() {
  if (lob) return lob;
  ensure();
  const el = mk('div', 'kz kzl', document.body); el.style.display = 'none';
  const hdr = mk('header', 'kz-hd', el);
  const back = button('← Verlassen', 'ghost small', hdr, () => { if (lob.lx) lob.lx.leave(); });
  back.setAttribute('aria-label', 'Raum verlassen');
  const title = mk('div', 'kz-hd-t', hdr, 'Kritzel-Party · Lobby');
  const codeBox = mk('div', 'kz-code', hdr);
  const main = mk('main', 'kz-body', el), heroL = mk('div', 'kzl-hero', main);
  heroL.innerHTML = '<h1 class="kzl-title">Kritzel-<i>Party</i></h1><svg class="kzl-swash" viewBox="0 0 300 24" aria-hidden="true"><path pathLength="1" d="M6 15C60 4 92 22 150 12s96-2 144 4"/></svg><p class="kz-sub">Zeichnen, raten, lachen. Wählt einen Modus – dann geht’s los.</p>';
  const grid = mk('div', 'kzl-grid', main);
  const colA = mk('div', 'kzl-col', grid), colB = mk('div', 'kzl-col wide', grid);
  const pc = mk('div', 'kz-card', colA), pTitle = mk('div', 'kz-kicker', pc), plist = mk('div', 'kz-plist2', pc);
  const share = mk('div', 'kz-card', colA); mk('div', 'kz-kicker', share, 'Freunde einladen');
  const codeBig = mk('div', 'kz-codebig', share); const shareHint = mk('p', 'kz-sub', share, 'Freunde öffnen Kritzel-Party und geben den Code ein – oder du schickst ihnen den Link.');
  const copyBtn = button('Link kopieren', '', share, () => { const u = lob.lx && lob.lx.link; if (!u) return; try { navigator.clipboard.writeText(u).then(() => { copyBtn.textContent = 'Link kopiert ✓'; setTimeout(() => { copyBtn.textContent = 'Link kopieren'; }, 1800); }, () => { shareHint.textContent = u; }); } catch (e) { shareHint.textContent = u; } });
  const mc = mk('div', 'kz-card', colB); mk('div', 'kz-kicker', mc, 'Spielmodus');
  const modes = mk('div', 'kzl-modes', mc);
  const groups = [['Ketten-Modi · alle spielen gleichzeitig', ['post', 'knock', 'blind', 'flip']], ['Live-Raten · einer zeichnet, alle raten', ['guess', 'combo']]];
  const modeBtns = {};
  groups.forEach(([lab, ids]) => { mk('div', 'kz-label', modes, lab); const r = mk('div', 'kzl-mrow', modes); ids.forEach(id => { const M = E.MODES[id], b = mk('button', 'kzl-mode', r); b.type = 'button'; b.dataset.m = id; icon(b, id, 'kzl-mico'); mk('b', '', b, M.name); mk('span', '', b, M.short); mk('small', '', b, 'ab ' + M.min + ' Spielern'); b.title = M.desc; b.onclick = () => change({ mode: id }); modeBtns[id] = b; }); });
  const mdesc = mk('p', 'kz-sub', mc);
  const sc = mk('div', 'kz-card', colB); mk('div', 'kz-kicker', sc, 'Einstellungen');
  const sTime = seg(sc, 'Rundenzeit', E.TIMES.map(t => ({ v: t, l: t + ' s' })));
  const sRounds = seg(sc, 'Züge pro Spieler', [1, 2, 3, 4, 5].map(n => ({ v: n, l: String(n) })));
  const sLen = seg(sc, 'Kettenlänge', [{ v: 0, l: 'Volle Runde' }, { v: 4, l: '4 Schritte' }, { v: 6, l: '6 Schritte' }, { v: 8, l: '8 Schritte' }]);
  const sStart = seg(sc, 'Start', [{ v: 'word', l: 'Zufallsbegriff' }, { v: 'free', l: 'Freie Zeichnung' }]);
  const sTheme = seg(sc, 'Thema', [{ v: 'shared', l: 'Gemeinsam (zufällig)' }, { v: 'own', l: 'Jeder wählt selbst' }]);
  const tnote = mk('p', 'kz-sub small', sc);
  const wc = mk('div', 'kz-card', colB); mk('div', 'kz-kicker', wc, 'Eigene Begriffe');
  const ta = mk('textarea', 'kz-ta', wc); ta.maxLength = 3000; ta.rows = 3; ta.placeholder = 'Komma-getrennt, z. B. Chef im Urlaub, Omas Kuchen, Montagmorgen'; ta.setAttribute('aria-label', 'Eigene Begriffe, Komma-getrennt');
  const sOnly = seg(wc, 'Verwendung', [{ v: false, l: 'Mit Standard-Wortpool mischen' }, { v: true, l: 'Nur eigene Begriffe' }]);
  const wnote = mk('p', 'kz-sub small', wc);
  let taT = 0;
  ta.addEventListener('input', () => { clearTimeout(taT); taT = setTimeout(() => change({ words: ta.value.slice(0, 3000) }), 350); });
  const foot = mk('div', 'kz-foot sticky', el);
  const startBtn = button('Spiel starten', 'primary', foot, () => { if (lob.lx && !startBtn.disabled) { if (ta === document.activeElement) change({ words: ta.value.slice(0, 3000) }); lob.lx.start(); } });
  const fnote = mk('p', 'kz-sub', foot);
  function change(part) {
    const lx = lob.lx; if (!lx || !lx.isHost) return;
    const c = Object.assign({}, lx.cfg || E.defCfg(), part);
    if (E.okCfg(c) && lx.setCfg(c)) { saveCfg(c); lob.lx = Object.assign({}, lx, { cfg: c }); lobSig = ''; render(lob.lx); }
  }
  function render(lx) {
    const cfg = E.okCfg(lx.cfg) ? lx.cfg : E.defCfg(), M = E.MODES[cfg.mode], host = lx.isHost, dis = !host;
    title.textContent = 'Kritzel-Party · Lobby';
    codeBox.textContent = lx.code ? 'Raum ' + lx.code : ''; codeBig.textContent = lx.code || '';
    pTitle.textContent = 'Spieler (' + lx.players.length + '/' + lx.max + ')';
    plist.textContent = '';
    seatColors(lx.players.map(p => p.id));
    lx.players.forEach(p => { const r = mk('div', 'kz-prow' + (p.id === lx.me ? ' me' : ''), plist), w = mk('span', 'kz-who', r); avatar(w, p.id, p.name); mk('span', 'kz-pn', w, p.name + (p.id === lx.me ? ' (du)' : '')); mk('small', p.id === lx.hostId ? 'kz-host' : '', r, p.id === lx.hostId ? 'Host' : ''); if (host && p.id !== lx.me) { const k = mk('button', 'kz-x', r, '×'); k.type = 'button'; k.title = p.name + ' entfernen'; k.setAttribute('aria-label', p.name + ' entfernen'); k.onclick = () => lx.kick(p.id); } });
    for (let i = lx.players.length; i < Math.min(lx.max, Math.max(M.min, 4)); i++) mk('div', 'kz-prow empty', plist, 'frei');
    Object.keys(modeBtns).forEach(id => { modeBtns[id].classList.toggle('on', id === cfg.mode); modeBtns[id].disabled = dis; modeBtns[id].setAttribute('aria-pressed', id === cfg.mode ? 'true' : 'false'); });
    mdesc.textContent = M.desc;
    const on = (k) => v => change({ [k]: v });
    sTime.set(cfg.time, dis, on('time'));
    sRounds.set(cfg.rounds, dis, on('rounds')); sRounds.w.style.display = M.kind === 'live' ? '' : 'none';
    sLen.set(cfg.len, dis, on('len')); sLen.w.style.display = M.kind === 'chain' ? '' : 'none';
    sStart.set(cfg.start, dis, on('start')); sStart.w.style.display = cfg.mode === 'knock' ? '' : 'none';
    sTheme.set(cfg.theme, dis, on('theme')); sTheme.w.style.display = cfg.mode === 'flip' ? '' : 'none';
    sOnly.set(cfg.only, dis, on('only'));
    tnote.textContent = cfg.mode === 'knock' ? 'Die Zeit wird von Schritt zu Schritt kürzer (z. B. 45 → 30 → 20 → 12 s), plus 3 s zum Einprägen.'
      : M.kind === 'chain' ? 'Zeichnen: volle Rundenzeit · Schreiben/Raten: höchstens 45 s.' : 'Pro Zug 15 s zur Wortwahl, dann die Rundenzeit zum Zeichnen.';
    if (ta !== document.activeElement && ta.value !== cfg.words) ta.value = cfg.words;
    ta.disabled = dis;
    const n = E.parseWords(cfg.words).length;
    wnote.textContent = n ? n + (n === 1 ? ' eigener Begriff' : ' eigene Begriffe') + (cfg.only && n < 3 ? ' – für „Nur eigene“ sind mindestens 3 nötig, bis dahin wird gemischt.' : '') : host ? 'Optional. Ohne eigene Begriffe nutzt das Spiel den Wortpool mit über 250 Begriffen.' : 'Der Host kann eigene Begriffe festlegen.';
    const enough = lx.players.length >= M.min;
    startBtn.style.display = host ? '' : 'none'; startBtn.disabled = !enough;
    fnote.textContent = host ? (enough ? 'Alle bereit? Los geht’s.' : M.name + ' braucht mindestens ' + M.min + ' Spieler.') : (lx.msg || 'Warte auf den Host …');
    if (host && lx.msg) fnote.textContent = lx.msg;
  }
  lob = { el, render, lx: null };
  return lob;
}
function lobby(lx) {
  const L = ensureLobby(); L.lx = lx;
  if (L.el.style.display === 'none') { L.el.style.display = 'flex'; requestAnimationFrame(() => L.el.classList.add('on')); lobSig = ''; }
  pump();
  const sig = JSON.stringify([lx.players, lx.cfg, lx.isHost, lx.code, lx.msg, lx.hostId, lx.max]);
  if (sig !== lobSig) { lobSig = sig; L.render(lx); }
}
function lobbyOff() { if (lob && lob.el.style.display !== 'none') { lob.el.style.display = 'none'; lob.el.classList.remove('on'); lobSig = ''; } }

/* ---------- Registrierung in der Shell ---------- */
MP.add({
  id: 'kritzel', title: 'Kritzel-Party', desc: 'Zeichnen, raten, lachen – sechs Modi von Stille Post bis Kombi-Chaos.', min: 2, max: 12,
  noBots: true, ownLobby: true, ownOver: true, rematchLobby: true,
  defCfg: loadCfg, okCfg: E.okCfg,
  okAct: a => isObj(a) && Object.keys(a).length <= 6 && typeof a.k === 'string' && a.k.length <= 3 && Object.values(a).every(v => v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 100)),
  init(pl, cfg) { inbox.clear(); return E.init(pl, cfg, performance.now(), Math.random); },
  public: s => E.publicState(s, performance.now()),
  apply(s, pid, a) {
    const r = E.act(s, pid, a, performance.now(), Math.random);
    if (r && r.priv) { if (pid === X.me) toast(r.priv); else enqueue({ k: 'priv', to: pid, g: s.gid, x: r.priv }, true); }
    return !!(r && r.ok);
  },
  tick(s, t, pl) {
    const ch = E.tick(s, t, pl, Math.random);
    if (s.kind === 'live') { const k = s.gid + ':' + s.ti + ':' + s.phase; if (k !== secKey && X) { secKey = k; if (s.phase === 'choose' || s.phase === 'draw') sendSec(s.drawer, s); } }
    return ch;
  },
  turn: () => null, bot: () => null,
  result: s => E.result(s),
  rejoin: (s, a, b) => E.rejoin(s, a, b),
  onMsg(x, m, from) { X = x; if (!isObj(m) || typeof m.k !== 'string') return; if (x.isHost) { if (okId(from) && from !== x.me) hostMsg(m, from); } else clientMsg(m); },
  draw: (x) => frame(x),
  sleep, lobby, lobbyOff,
  key(x, e) { if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && curPad && curPad.undo) { e.preventDefault(); curPad.undo(); } }
});
})();
