/* Meme-Fabrik: Anbindung an die Mehrspieler-Shell (mp.js) und die Oberfläche (eigene DOM-Ebene wie Kritzel-Party).
   Der Host rechnet (MemeEngine), alle anderen schicken nur Aktionen. Der öffentliche Stand verrät während des Schreibens
   keine Sprüche und während der Bewertung keinen Autor (ehrliche Clients – siehe Sicherheitshinweis in mp.js).
   Bilder sind eigene Szenen (MemeArt), es werden nur Vorlagen-Nummern und Texte übertragen – keine Bilddaten. */
(() => {
'use strict';
const E = MemeEngine, A = MemeArt, K = Kit;
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const okId = v => typeof v === 'string' && /^[a-z0-9]{1,16}$/.test(v);
const okStr = (v, n) => typeof v === 'string' && v.length <= n;
const mk = (tag, cls, par, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (par) par.appendChild(e); return e; };
const button = (label, cls, par, fn) => { const b = mk('button', 'mf-btn' + (cls ? ' ' + cls : ''), par, label); b.type = 'button'; b.onclick = e => { e.preventDefault(); K.audio && K.audio(); fn && fn(b); }; return b; };
const beep = (a, b, d) => { try { K.beep(a, b, d || .1, 'sine', .045); } catch (e) {} };
const GEMS = ['#d4af37', '#e0566a', '#3cc489', '#5b8ee0', '#a982e0', '#52c9d6', '#f5c45a', '#e9a06b'];

let X = null;
let qn = Math.max(1, Math.floor(Date.now() / 1000) - 1.7e9); // Aktionsnummer: steigt auch über Neuladen hinweg
const act = a => { if (X) X.act(Object.assign({ q: ++qn }, a)); };
const nameOf = (v, id) => (v && v.names && v.names[id]) || '?';
const gemOf = (v, id) => GEMS[Math.max(0, v.order.indexOf(id)) % GEMS.length];
function avatar(par, v, id, cls) {
  const a = mk('span', 'mf-av' + (cls ? ' ' + cls : ''), par, (Array.from(String(nameOf(v, id)).trim())[0] || '?').toUpperCase());
  a.style.setProperty('--av', gemOf(v, id)); a.setAttribute('aria-hidden', 'true'); return a;
}
const stars = n => '★★★★★'.slice(0, Math.max(0, Math.min(5, n))) + '☆☆☆☆☆'.slice(0, 5 - Math.max(0, Math.min(5, n)));

/* ---------- Eigene Merker (nur dieser Browser) ---------- */
let mine = null;        // zuletzt abgegebenes eigenes Meme { gid, round, tpl, a, b, c, d } – um es in der Bewertung zu erkennen
let draft = { k: '', a: '', b: '', c: '', d: '' };  // Entwurf je Runde (überlebt Neuaufbau des Bildschirms)
const myVotes = new Map(); // "gid:round:vi" → Sterne
let autoKey = '';       // Runde, in der kurz vor Ablauf automatisch abgegeben wurde

/* ---------- Meme speichern / teilen ---------- */
function saveMeme(m, btn) {
  const cv = document.createElement('canvas'); A.render(cv, m.tpl, m, 1080, true);
  const name = 'meme-' + (String(m.a || m.b || m.c || m.d || 'lux').toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'lux') + '.png';
  cv.toBlob(blob => {
    if (!blob) return;
    try {
      const f = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] }) && navigator.share) { navigator.share({ files: [f], title: 'Meme von lux.arcade' }).catch(() => {}); return; }
    } catch (e) {}
    const u = URL.createObjectURL(blob), l = mk('a', '', document.body); l.href = u; l.download = name; l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    if (btn) { const t = btn.textContent; btn.textContent = 'Gespeichert ✓'; setTimeout(() => { btn.textContent = t; }, 1600); }
  }, 'image/png');
}
function memeBox(par, cls) {
  const w = mk('div', 'mf-meme' + (cls ? ' ' + cls : ''), par), cv = mk('canvas', '', w);
  cv.setAttribute('role', 'img');
  let sig = '';
  return { el: w, cv, set(m) { const s = [m.tpl, m.a, m.b, m.c, m.d].join('|'); if (s === sig) return; sig = s; A.render(cv, m.tpl, m, 600, false); cv.setAttribute('aria-label', 'Meme: ' + [m.a, m.b, m.c, m.d].filter(Boolean).join(' – ') + ' (' + (A.names[m.tpl] || 'Bild') + ')'); } };
}

/* ---------- Grundgerüst ---------- */
let root = null, hd = null, body = null, overEl = null, toastEl = null, toastT = 0, scr = null, awake = false, overKey = null;
function ensure() {
  if (root) return;
  if (!document.querySelector('link[data-mf]')) { const l = mk('link', '', document.head); l.rel = 'stylesheet'; l.href = 'meme/meme.css'; l.dataset.mf = '1'; }
  root = mk('div', 'mf', document.body); root.style.display = 'none';
  hd = mk('header', 'mf-hd', root);
  const back = button('← Verlassen', 'ghost small', hd, () => { if (X) X.ctl.leave(); });
  back.setAttribute('aria-label', 'Spiel verlassen');
  mk('div', 'mf-hd-t', hd);
  mk('div', 'mf-timer', hd).setAttribute('aria-live', 'off');
  body = mk('main', 'mf-body', root);
  overEl = mk('div', 'mf-over', root); overEl.style.display = 'none';
  toastEl = mk('div', 'mf-toast', root); toastEl.setAttribute('role', 'status');
}
function toast(t) { if (!toastEl || !t) return; toastEl.textContent = t; toastEl.classList.add('on'); toastT = performance.now(); }
const PH = { write: 'Sprüche schreiben', rate: 'Bewerten', reveal: 'Bewerten', board: 'Zwischenstand', done: 'Siegerehrung' };
function header(v, remain) {
  const t = hd.querySelector('.mf-hd-t'), txt = (innerWidth < 760 ? '' : 'Meme-Fabrik · ') + 'Runde ' + Math.min(v.round, v.rounds) + ' von ' + v.rounds + ' · ' + (PH[v.phase] || '');
  if (t.textContent !== txt) t.textContent = txt;
  const tm = hd.querySelector('.mf-timer'), show = v.phase === 'write' || v.phase === 'rate';
  const s = show ? String(Math.ceil(remain / 1000)) : '';
  if (tm.textContent !== s) tm.textContent = s;
  tm.classList.toggle('low', show && remain <= (v.phase === 'write' ? 10000 : 4000));
  tm.style.visibility = show ? 'visible' : 'hidden';
}
/* Restzeit: Host rechnet direkt, Clients aus dem mitgeschickten „left“ (Sprünge unter 1,2 s werden geglättet) */
let tSig = '', tDead = 0, tSeen = null;
function remainMs(v) {
  if (X.isHost) return Math.max(0, (X.s.end || 0) - performance.now());
  const now = performance.now(), sig = v.gid + v.phase + v.round + (v.vi | 0);
  if (sig !== tSig) { tSig = sig; tDead = now + (v.left || 0); tSeen = v; }
  else if (v !== tSeen) { tSeen = v; const d = now + (v.left || 0); if (Math.abs(d - tDead) > 1200) tDead = d; }
  return Math.max(0, tDead - now);
}
function bar(par) { const b = mk('div', 'mf-bar', par); mk('i', '', b); return b; }
function setBar(b, frac, low) { b.firstChild.style.width = (Math.max(0, Math.min(1, frac)) * 100).toFixed(1) + '%'; b.classList.toggle('low', !!low); }
function chips(par) { return mk('div', 'mf-chips', par); }
function setChips(el, v, ids, okFn) {
  const sig = ids.map(id => id + (okFn(id) ? 1 : 0)).join(','); if (el._sig === sig) return; el._sig = sig; el.textContent = '';
  ids.forEach(id => { const c = mk('span', 'mf-chip' + (okFn(id) ? ' ok' : ''), el); avatar(c, v, id); mk('span', '', c, nameOf(v, id) + (id === X.me ? ' (du)' : '')); if (okFn(id)) mk('b', '', c, '✓'); });
}

/* ---------- Bildschirm: Schreiben ---------- */
const FK = E.FIELDS;
const capOf = (o, n) => { const r = {}; FK.slice(0, n).forEach(k => { r[k] = (o && o[k]) || ''; }); return r; };
function writeScreen(v, key) {
  const el = mk('div', 'mf-screen mf-write'), dk = v.gid + ':' + v.round, tpl = v.tpl[X.me], n = A.slots(tpl);
  if (draft.k !== dk) draft = { k: dk, a: '', b: '', c: '', d: '' };
  const done = !!v.done[X.me];
  const left = mk('div', 'mf-col', el), right = mk('div', 'mf-col', el);
  const box = memeBox(left, 'big');
  const card = mk('div', 'mf-card', right);
  mk('div', 'mf-kicker', card, done ? 'Abgegeben' : 'Dein Bild · ' + (A.names[tpl] || ''));
  mk('h2', 'mf-h', card, done ? 'Stark. Jetzt warten die anderen.' : 'Mach ein Meme draus');
  const sub = mk('p', 'mf-sub', card, done ? 'Bis zum Ende der Zeit kannst du noch ändern.' : (n > 2 ? 'Fülle die Felder passend zum Format aus. Kurz ist meist lustiger.' : 'Schreib oben und/oder unten einen Spruch. Kurz ist meist lustiger.'));
  const inputs = [];
  let rollBtn = null;
  const mineNow = mine && mine.gid === v.gid && mine.round === v.round;
  const values = () => capOf(inputs.length ? Object.fromEntries(inputs.map((i, k) => [FK[k], i.value])) : (mineNow ? mine : draft), n);
  const preview = () => box.set(Object.assign({ tpl }, values()));
  if (!done) {
    const field = (k, label, val, ph) => { const w = mk('label', 'mf-field', card); mk('span', 'mf-label', w, label); const i = mk('input', 'mf-in', w); i.type = 'text'; i.maxLength = E.MAXLEN; i.value = val; i.placeholder = ph; i.autocomplete = 'off'; i.spellcheck = true; i.enterKeyHint = 'next'; const cn = mk('small', 'mf-count', w); const cnt = () => { cn.textContent = i.value.length + '/' + E.MAXLEN; }; cnt(); i.addEventListener('input', () => { cnt(); inputs.forEach((x, q) => { draft[FK[q]] = x.value; }); preview(); }); return i; };
    const labs = A.labels(tpl), phs = A.holders(tpl);
    for (let k = 0; k < n; k++) inputs.push(field(FK[k], labs[k], draft[FK[k]] || '', phs[k] || ''));
    inputs.forEach((i, k) => { const last = k === n - 1; i.enterKeyHint = last ? 'done' : 'next'; i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (last) submit(); else inputs[k + 1].focus(); } }); });
    const row = mk('div', 'mf-row', card);
    rollBtn = button('', 'ghost', row, () => { if ((v.rolls[X.me] || 0) < E.ROLLS) { act({ k: 'roll' }); beep(520, 700, .08); } });
    button('Fertig', 'primary', row, () => submit());
    const ideas = mk('div', 'mf-ideas', card); mk('span', 'mf-label', ideas, 'Ideen gefällig?');
    const idea = button('Spruch würfeln', 'small ghost', ideas, () => { const c = A.botCaption(tpl, Math.random); inputs.forEach((i, k) => { i.value = c[FK[k]] || ''; }); inputs[0].dispatchEvent(new Event('input')); });
    idea.title = 'Füllt einen Beispiel-Spruch ein – gern abändern';
    setTimeout(() => { try { if (matchMedia('(pointer:fine)').matches) inputs[0].focus({ preventScroll: true }); } catch (e) {} }, 60);
  } else {
    mk('div', 'mf-label', card, 'Wer ist fertig?');
  }
  const ch = chips(card);
  let editBtn = null;
  if (done) { const row = mk('div', 'mf-row', card); editBtn = button('Ändern', 'ghost', row, () => { if (mine) { draft = Object.assign({ k: dk, a: '', b: '', c: '', d: '' }, capOf(mine, 4)); } act({ k: 'edit' }); }); }
  const tb = bar(card);
  function submit() {
    const c = capOf(Object.fromEntries(inputs.map((i, k) => [FK[k], E.clean(i.value)])), n);
    if (!FK.some(k => c[k])) { toast('Schreib mindestens einen Spruch'); inputs[0].focus(); return; }
    mine = Object.assign({ gid: v.gid, round: v.round, tpl }, c); draft = Object.assign({ k: dk, a: '', b: '', c: '', d: '' }, c);
    act(Object.assign({ k: 'cap' }, c)); beep(660, 990, .12);
  }
  preview();
  return {
    key, el,
    update(v2, remain) {
      v = v2;
      if (rollBtn) { const r = E.ROLLS - (v.rolls[X.me] || 0); rollBtn.textContent = r > 0 ? 'Neues Bild (' + r + ')' : 'Kein neues Bild mehr'; rollBtn.disabled = r <= 0; }
      preview();
      setChips(ch, v, v.order, id => !!v.done[id]);
      setBar(tb, remain / (v.cfg.time * 1000), remain <= 10000);
      /* Kurz vor Ablauf automatisch abgeben, wenn schon etwas dasteht */
      if (!done && remain < 1200 && autoKey !== dk && inputs.length && inputs.some(i => E.clean(i.value))) { autoKey = dk; submit(); }
      if (editBtn) editBtn.disabled = remain < 1500;
      sub.textContent = done ? (v.order.filter(id => !v.done[id]).length ? 'Bis zum Ende der Zeit kannst du noch ändern.' : 'Alle sind fertig – gleich geht’s los!') : sub.textContent;
    },
    destroy() { el.remove(); }
  };
}

/* Sterne-Zeremonie: ein Stern nach dem anderen schlägt ein, jeder klingt etwas höher. Liefert die Dauer in ms. */
function starShow(par, n, scrEl) {
  const w = mk('div', 'mf-bigstars', par); w.setAttribute('role', 'img'); w.setAttribute('aria-label', n + ' von 5 Sternen');
  for (let i = 0; i < 5; i++) { const s = mk('i', i < n ? 'on' : '', w, '★'); s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--d', (.4 + i * .19).toFixed(2) + 's'); if (i < n && !RM) setTimeout(() => { if (scrEl.isConnected) beep(420 + i * 95, 560 + i * 150, .09); }, 480 + i * 190); }
  return RM ? 0 : 480 + n * 190;
}
function countUp(node, to, pre, suf, delay) {
  if (RM || !(to > 0)) { node.textContent = pre + to + suf; return; } node.textContent = pre + '0' + suf; const t0 = performance.now() + (delay || 0);
  const step = now => { if (!node.isConnected && now > t0) return; const k = Math.max(0, Math.min(1, (now - t0) / 650)); node.textContent = pre + Math.round(to * (1 - Math.pow(1 - k, 3))) + suf; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function sparks(par) { const w = mk('span', 'mf-sparks', par); w.setAttribute('aria-hidden', 'true'); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = 60 + (k % 3) * 26, q = mk('i', '', w); q.style.setProperty('--x', (Math.cos(a) * r).toFixed(0) + 'px'); q.style.setProperty('--y', (Math.sin(a) * r * .7).toFixed(0) + 'px'); } setTimeout(() => w.remove(), 1000); }
const CROWN = '<svg viewBox="0 0 32 26" width="34" height="28"><path d="M3 22 1.5 6l8 6L16 2l6.500 10 8-6L29 22z" fill="#f6e3a1" stroke="#9c7a24" stroke-width="1.4" stroke-linejoin="round"/><path d="M4 22h24v2.500H4z" fill="#d4af37"/></svg>';

/* ---------- Bildschirm: Bewerten / Aufdecken ---------- */
function rateScreen(v, key) {
  const el = mk('div', 'mf-screen mf-rate'), c = v.cur;
  const own = !!(mine && mine.gid === v.gid && mine.round === v.round && mine.tpl === c.tpl && mine.a === c.a && mine.b === c.b && (mine.c || '') === (c.c || '') && (mine.d || '') === (c.d || '') && v.phase === 'rate');
  const vk = v.gid + ':' + v.round + ':' + v.vi;
  const left = mk('div', 'mf-col', el), right = mk('div', 'mf-col', el);
  const box = memeBox(left, 'big' + (v.phase === 'reveal' ? ' reveal' : ' deal'));
  box.set(c);
  const card = mk('div', 'mf-card', right);
  mk('div', 'mf-kicker', card, 'Meme ' + (v.vi + 1) + ' von ' + v.vn);
  let starRow = null, info = null, tb = null, ch = null;
  if (v.phase === 'rate') {
    mk('h2', 'mf-h', card, own ? 'Das ist deins!' : 'Wie lustig ist das?');
    info = mk('p', 'mf-sub', card, own ? 'Pssst – die anderen bewerten gerade. Nichts verraten.' : 'Vergib 1 bis 5 Sterne. Von wem es ist, siehst du gleich.');
    if (!own) {
      starRow = mk('div', 'mf-stars', card); starRow.setAttribute('role', 'radiogroup'); starRow.setAttribute('aria-label', 'Sterne vergeben');
      for (let i = 1; i <= 5; i++) { const b = mk('button', 'mf-star', starRow, '★'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', i + (i === 1 ? ' Stern' : ' Sterne')); b.dataset.v = i;
        b.onclick = () => { if (myVotes.has(vk)) return; K.audio && K.audio(); myVotes.set(vk, i); act({ k: 'vote', i: v.vi, v: i }); beep(500 + i * 90, 700 + i * 120, .1); paint(); if (!RM) { b.classList.add('hit'); sparks(b); } };
        b.onmouseenter = () => { if (!myVotes.has(vk)) paint(i); }; b.onmouseleave = () => paint(); }
      mk('div', 'mf-starlab', card).innerHTML = '<span>geht so</span><span>zum Schreien</span>';
    }
    mk('div', 'mf-label', card, 'Bewertet');
    ch = chips(card);
    tb = bar(card);
  } else {
    const by = mk('div', 'mf-by', card); avatar(by, v, c.by, 'lg');
    const bt = mk('span', '', by); mk('small', '', bt, 'Meme von'); mk('b', '', bt, nameOf(v, c.by) + (c.by === X.me ? ' (du)' : ''));
    const sc = mk('div', 'mf-score', card);
    const avg = c.n ? c.sum / c.n : 0;
    const got = Math.round(avg), wait = starShow(sc, got, el);
    mk('p', 'mf-sub', sc, c.n ? 'Ø ' + avg.toFixed(1).replace('.', ',') + ' Sterne von ' + c.n + (c.n === 1 ? ' Stimme' : ' Stimmen') : 'Keine Stimmen');
    const pt = mk('div', 'mf-pts', sc); pt.style.setProperty('--d', (wait / 1000).toFixed(2) + 's'); countUp(pt, c.pts || 0, '+', ' Punkte', wait);
    if (got >= 5 && c.n && !RM) setTimeout(() => { if (el.isConnected) sparks(sc); }, wait);
    const row = mk('div', 'mf-row', card);
    button('Meme speichern', 'ghost small', row, b => saveMeme(c, b));
    if (c.by === X.me) beep(780, 1170, .15); else beep(620, 820, .08);
  }
  function paint(hover) {
    if (!starRow) return; const val = hover || myVotes.get(vk) || 0;
    [...starRow.children].forEach((b, i) => { b.classList.toggle('on', i < val); b.disabled = myVotes.has(vk); b.setAttribute('aria-checked', myVotes.get(vk) === i + 1 ? 'true' : 'false'); });
  }
  paint();
  return {
    key, el,
    update(v2, remain) {
      v = v2;
      if (v.phase !== 'rate') return;
      const ids = v.order.filter(id => !(own && id === X.me)), done = new Set(v.cur.voted);
      setChips(ch, v, ids, id => done.has(id));
      setBar(tb, remain / E.RATE_MS, remain <= 4000);
      if (!own && myVotes.has(vk)) info.textContent = 'Danke! ' + done.size + ' von ' + Math.max(1, ids.length - 1) + ' haben bewertet.';
    },
    destroy() { el.remove(); }
  };
}

/* ---------- Bildschirm: Zwischenstand ---------- */
function boardScreen(v, key) {
  const el = mk('div', 'mf-screen mf-board');
  const left = mk('div', 'mf-col', el), right = mk('div', 'mf-col', el);
  const bc = mk('div', 'mf-card mf-best', left);
  mk('div', 'mf-kicker', bc, 'Meme der Runde');
  if (v.best) {
    const box = memeBox(bc); box.set(v.best);
    const by = mk('p', 'mf-sub', bc); mk('b', '', by, nameOf(v, v.best.by) + (v.best.by === X.me ? ' (du)' : '')); by.appendChild(document.createTextNode(' · ' + stars(Math.round(v.best.sum / Math.max(1, v.best.n))) + ' · +' + E.BEST_PTS + ' Bonus'));
    const row = mk('div', 'mf-row', bc); button('Meme speichern', 'ghost small', row, b => saveMeme(v.best, b));
  } else mk('p', 'mf-sub', bc, 'Diesmal hat niemand Sterne bekommen.');
  const card = mk('div', 'mf-card', right);
  mk('div', 'mf-kicker', card, v.round >= v.rounds ? 'Endstand' : 'Zwischenstand nach Runde ' + v.round);
  const list = mk('ol', 'mf-rank', card);
  E.ranking(v).forEach(r => { const li = mk('li', r.id === X.me ? 'me' : '', list); mk('i', '', li, String(r.place)); avatar(li, v, r.id); mk('span', '', li, r.name + (r.id === X.me ? ' (du)' : '')); const g = (v.gain && v.gain[r.id]) || 0; mk('small', g ? 'up' : '', li, g ? '+' + g : ''); mk('b', '', li, String(r.score)); });
  mk('p', 'mf-sub small', card, v.round >= v.rounds ? 'Gleich kommt die Siegerehrung …' : 'Gleich geht’s weiter mit Runde ' + (v.round + 1) + ' …');
  if (v.best && v.best.by === X.me) { beep(660, 1320, .2); toast('Dein Meme ist das Meme der Runde!'); }
  return { key, el, update() {}, destroy() { el.remove(); } };
}
function waitScreen(v, key) {
  const el = mk('div', 'mf-screen mf-center');
  mk('div', 'mf-kicker', el, 'Meme-Fabrik'); mk('h2', 'mf-h', el, 'Gleich geht’s weiter'); mk('p', 'mf-sub', el, 'Die Ergebnisse werden ausgezählt …');
  return { key, el, update() {}, destroy() { el.remove(); } };
}

/* ---------- Siegerehrung mit Galerie ---------- */
function showOver(v, res) {
  overEl.textContent = ''; overEl.style.display = 'flex';
  const card = mk('div', 'mf-card mf-podium', overEl);
  mk('div', 'mf-kicker', card, 'Siegerehrung');
  const wins = Array.isArray(res.winners) ? res.winners : [];
  mk('h2', 'mf-h big', card, wins.length > 1 ? 'Geteilter Sieg' : wins.length ? (wins[0].id === X.me ? 'Du bist die Meme-Legende!' : nameOf(v, wins[0].id) + ' gewinnt') : 'Fertig');
  const rank = E.ranking(v), pod = mk('div', 'mf-pod', card);
  [1, 0, 2].forEach(i => { const r = rank[i]; if (!r) return; const col = mk('div', 'mf-pcol p' + (i + 1), pod); if (r.place === 1) mk('span', 'mf-crown', col).innerHTML = CROWN; avatar(col, v, r.id, 'lg'); mk('span', 'mf-pn', col, r.name); countUp(mk('b', '', col), r.score, '', ' P', [950, 550, 200][i]); mk('i', '', col, String(r.place)); });
  if (rank.length > 3) { const rest = mk('ol', 'mf-rank small', card); rest.start = 4; rank.slice(3).forEach(r => { const li = mk('li', r.id === X.me ? 'me' : '', rest); mk('i', '', li, String(r.place)); avatar(li, v, r.id); mk('span', '', li, r.name); mk('small', '', li, ''); mk('b', '', li, String(r.score)); }); }
  const hist = Array.isArray(v.hist) ? v.hist : [];
  if (hist.length) {
    mk('div', 'mf-kicker gal', card, 'Galerie · ' + hist.length + ' Memes');
    const gal = mk('div', 'mf-gal', card);
    hist.slice().sort((a, b) => (b.n ? b.sum / b.n : 0) - (a.n ? a.sum / a.n : 0)).forEach(h => {
      const it = mk('figure', 'mf-gi' + (h.best ? ' best' : ''), gal), box = memeBox(it); box.set(h);
      const cap = mk('figcaption', '', it); mk('b', '', cap, nameOf(v, h.by)); mk('span', '', cap, (h.n ? stars(Math.round(h.sum / h.n)) : 'ohne Stimmen') + (h.best ? ' · Meme der Runde' : ''));
      const sv = button('↓', 'icon', it, b => saveMeme(h, b)); sv.title = 'Meme speichern'; sv.setAttribute('aria-label', 'Meme speichern');
    });
  }
  mk('p', 'mf-sub small', card, E.STAR_PTS + ' Punkte je Stern, ' + E.BEST_PTS + ' Bonus für das Meme der Runde.');
  const bt = mk('div', 'mf-foot', card);
  if (X.isHost) button('Nochmal spielen', 'primary', bt, () => X.ctl.again());
  else { const b = button('Nochmal spielen', 'primary', bt, () => { X.ctl.rematch(); b.textContent = 'Angefragt – warte auf den Host …'; b.disabled = true; }); }
  button('Zurück zu den Spielen', 'ghost', bt, () => { X.ctl.leave(); location.href = 'games.html'; });
  if (!RM) { const cf = mk('div', 'mf-confetti', overEl); cf.setAttribute('aria-hidden', 'true'); for (let k = 0; k < 36; k++) { const q = mk('i', '', cf); q.style.left = (Math.random() * 100).toFixed(1) + '%'; q.style.background = GEMS[k % GEMS.length]; q.style.animationDelay = (Math.random() * .6).toFixed(2) + 's'; q.style.animationDuration = (2.2 + Math.random() * 1.6).toFixed(2) + 's'; q.style.setProperty('--x', ((Math.random() - .5) * 160).toFixed(0) + 'px'); q.style.setProperty('--r', ((Math.random() - .5) * 1440).toFixed(0) + 'deg'); } setTimeout(() => cf.remove(), 4600); }
  try { K.fx.celebrate(true, K.W / 2, K.H / 3); } catch (e) {}
  beep(660, 990, .18);
}

/* ---------- Prüfung des öffentlichen Stands (Clients: unvertrauenswürdig) ---------- */
const okTpl = t => Number.isInteger(t) && t >= 0 && t < A.count;
const okMeme = m => isObj(m) && okTpl(m.tpl) && okStr(m.a, E.MAXLEN) && okStr(m.b, E.MAXLEN) && (m.c === undefined || okStr(m.c, E.MAXLEN)) && (m.d === undefined || okStr(m.d, E.MAXLEN));
function okView(v) {
  if (!isObj(v) || typeof v.gid !== 'string' || !Array.isArray(v.order) || v.order.length < 1 || v.order.length > 12 || !v.order.every(okId)) return false;
  if (!isObj(v.names) || !isObj(v.score) || !isObj(v.cfg) || !E.okCfg(v.cfg) || !Number.isInteger(v.round) || !Number.isInteger(v.rounds) || typeof v.phase !== 'string') return false;
  if (!v.order.every(id => typeof v.names[id] === 'string' && Number.isInteger(v.score[id]))) return false;
  if (v.phase === 'write') return isObj(v.tpl) && isObj(v.rolls) && isObj(v.done) && v.order.every(id => okTpl(v.tpl[id]));
  if (v.phase === 'rate' || v.phase === 'reveal') return Number.isInteger(v.vi) && Number.isInteger(v.vn) && v.vi >= 0 && v.vi < v.vn && okMeme(v.cur) && Array.isArray(v.cur.voted) && v.cur.voted.every(okId) && (v.phase === 'rate' || (okId(v.cur.by) && Number.isInteger(v.cur.sum) && Number.isInteger(v.cur.n)));
  if (v.phase === 'board') return isObj(v.gain) && (v.best === null || (okMeme(v.best) && okId(v.best.by) && Number.isInteger(v.best.sum) && Number.isInteger(v.best.n)));
  if (v.phase === 'done') return Array.isArray(v.hist) && v.hist.length <= 60 && v.hist.every(h => okMeme(h) && okId(h.by) && Number.isInteger(h.sum) && Number.isInteger(h.n));
  return false;
}
let viewS = null, viewSeq = -1, viewPh = '', viewCache = null;
function viewNow() {
  if (!X || !X.s) return null;
  if (!X.isHost) return X.s;
  if (X.s !== viewS || X.s.seq !== viewSeq || X.s.phase !== viewPh) { viewS = X.s; viewSeq = X.s.seq; viewPh = X.s.phase; viewCache = E.publicState(X.s, performance.now()); }
  return viewCache;
}
function screenKey(v) {
  if (v.phase === 'write') return 'w|' + v.gid + '|' + v.round + '|' + (v.done[X.me] ? 'done' : 'edit') + '|' + v.tpl[X.me];
  if (v.phase === 'rate' || v.phase === 'reveal') return v.phase + '|' + v.gid + '|' + v.round + '|' + v.vi;
  if (v.phase === 'board') return 'b|' + v.gid + '|' + v.round;
  return 'x|' + v.gid;
}
function build(key, v) {
  if (v.phase === 'write') return writeScreen(v, key);
  if (v.phase === 'rate' || v.phase === 'reveal') return rateScreen(v, key);
  if (v.phase === 'board') return boardScreen(v, key);
  return waitScreen(v, key);
}
function frame(x) {
  X = x; ensure();
  const v = viewNow();
  if (!okView(v)) throw new Error('Ungültiger Spielstand');
  if (!awake) { awake = true; root.style.display = 'flex'; requestAnimationFrame(() => root.classList.add('on')); }
  const remain = remainMs(v);
  header(v, remain);
  const key = screenKey(v);
  if (!scr || scr.key !== key) {
    /* Fokus im Eingabefeld nicht verlieren, wenn nur der Stand neu kommt – neu aufgebaut wird nur bei neuem Bildschirm */
    if (scr) scr.destroy(); scr = build(key, v); body.textContent = ''; body.appendChild(scr.el); body.scrollTop = 0;
    if (!RM) { scr.el.classList.add('in'); }
  }
  try { scr.update(v, remain); } catch (e) { console.warn(e); }
  if (x.over && x.res) { if (overKey !== x.res) { overKey = x.res; showOver(v, x.res); } }
  else if (overKey) { overKey = null; overEl.style.display = 'none'; overEl.textContent = ''; }
  if (toastT && performance.now() - toastT > 2600) { toastT = 0; toastEl.classList.remove('on'); }
}
function sleep() {
  if (!awake) return; awake = false;
  if (scr) { scr.destroy(); scr = null; }
  overKey = null; overEl.style.display = 'none'; overEl.textContent = '';
  root.classList.remove('on'); root.style.display = 'none'; body.textContent = '';
  tSig = ''; mine = null; myVotes.clear(); autoKey = '';
}

/* ---------- Registrierung in der Shell ---------- */
MP.add({
  id: 'meme', title: 'Meme-Fabrik', desc: 'Bild bekommen, Spruch drauf, Sterne verteilen.', min: 2, max: 6, proMax: 10,
  ownOver: true,
  defCfg: () => E.defCfg(), okCfg: E.okCfg,
  okAct: a => isObj(a) && Object.keys(a).length <= 6 && typeof a.k === 'string' && a.k.length <= 5 && Object.values(a).every(v => v === null || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= E.MAXLEN + 4)),
  init: (pl, cfg) => E.init(pl, cfg, performance.now(), Math.random, A.count),
  public: s => E.publicState(s, performance.now()),
  apply: (s, pid, a) => !!E.act(s, pid, a, performance.now(), Math.random).ok,
  tick: (s, t, pl) => E.tick(s, t, new Set(pl.filter(p => p.bot).map(p => p.id)), Math.random, A.botCaption),
  turn: () => null, bot: () => null,
  result: s => E.result(s),
  rejoin: (s, a, b) => E.rejoin(s, a, b),
  draw: x => frame(x),
  sleep
});
})();
