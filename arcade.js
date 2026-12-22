/* Gemeinsames Modul: Konto (Benutzername + Passwort oder Google) + Bestenliste (Supabase). Funktioniert auch ohne Konfiguration (Offline-Modus). */
(() => {
'use strict';
const cfg = window.ARCADE_CONFIG || {};
const enabled = !!(cfg.url && cfg.key && !/YOUR_/.test(cfg.url + cfg.key));
const GAMES = { blocks: 'Block Puzzle', match3: 'Juwelen-Match', chess: 'Schach', memory: 'Memory', g2048: '2048', snake: 'Snake', tetris: 'Steinschlag', mines: 'Minesweeper', sudoku: 'Sudoku', connect4: 'Vier gewinnt', breakout: 'Breakout', flap: 'Flappy', simon: 'Simon', reaction: 'Reaktion', lights: 'Licht aus', slide: 'Schiebepuzzle', maumau: 'Mau-Mau', blackjack: 'Blackjack', quizroyale: 'Quiz Royale', schlund: 'Goldschlund' };
let sb = null, user = null, ready = null, proInfo = { pro: false };
let lastFinish = { k: '', t: 0 }; // Idempotenz: derselbe Finish-Aufruf zählt nur einmal (3-s-Fenster)
const listeners = new Set();
const PENDING = 'arcade-pending';

function profile() {
  if (!user) return null;
  const m = user.user_metadata || {};
  const a = user.app_metadata || {};
  const name = a.username || m.full_name || m.name || 'Spieler';
  return { id: user.id, name, avatar: m.avatar_url || m.picture || '', pro: !!proInfo.pro, label: (proInfo.pro ? '(PRO) ' : '') + name };
}
function emit() { listeners.forEach(f => { try { f(profile()); } catch (e) {} }); }

async function init() {
  if (!enabled) return;
  try {
    const { createClient } = await import('./vendor/supabase.esm.js');
    sb = createClient(cfg.url, cfg.key, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
    const { data } = await sb.auth.getSession();
    user = data.session ? data.session.user : null;
    sb.auth.onAuthStateChange((_e, s) => { const was = user && user.id; user = s ? s.user : null; if (!user) proInfo = { pro: false }; emit(); if (user) { flushPending(); if (was !== user.id) loadPro(); } });
    emit(); if (user) { flushPending(); loadPro(); }
  } catch (e) { console.warn('Supabase konnte nicht geladen werden', e); sb = null; }
}
async function loadPro() {
  if (!sb || !user) { proInfo = { pro: false }; return proInfo; }
  try { const { data, error } = await sb.rpc('my_pro'); if (!error && data && typeof data === 'object') { proInfo = { pro: !!data.pro, until: typeof data.until === 'string' ? data.until : undefined, discord: typeof data.discord === 'string' ? data.discord : undefined, waitlist: !!data.waitlist }; emit(); } } catch (e) {}
  return proInfo;
}
async function proInterest() { await ready; if (!sb) return 'offline'; if (!user) return 'login'; try { const { error } = await sb.rpc('pro_interest'); if (!error) { proInfo.waitlist = true; emit(); } return error ? 'error' : 'ok'; } catch (e) { return 'error'; } }
ready = init();

const mail = n => n.toLowerCase() + '@spieler.arcade.invalid';
async function loginName(name, pw) {
  await ready;
  if (!sb) return 'Online-Modus ist nicht erreichbar.';
  const { error } = await sb.auth.signInWithPassword({ email: mail(name), password: pw });
  return error ? 'Benutzername oder Passwort stimmt nicht.' : '';
}
async function signupName(name, pw) {
  await ready;
  if (!sb) return 'Online-Modus ist nicht erreichbar.';
  let r;
  try { r = await fetch(cfg.url + '/functions/v1/signup', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg.key }, body: JSON.stringify({ username: name, password: pw }) }); }
  catch (e) { return 'Keine Verbindung.'; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return j.error || 'Konto konnte nicht erstellt werden.';
  return loginName(name, pw);
}
async function logout() { await ready; if (sb) { try { await sb.auth.signOut(); } catch (e) {} } user = null; emit(); }

async function submit(game, score) {
  if (typeof game !== 'string' || !(game in GAMES)) return 'skip';
  score = Number.isFinite(+score) ? Math.floor(Math.max(0, Math.min(1e9, +score))) : 0;
  if (!(score > 0)) return 'skip';
  await ready;
  if (!enabled || !sb) return 'offline';
  if (!user) { queuePending(game, score); return 'login'; }
  try {
    const { data, error } = await sb.rpc('submit_score', { p_game: game, p_score: score });
    if (error) { console.warn(error); return 'error'; }
    return data === 'saved' ? 'saved' : data === 'kept' ? 'kept' : data === 'login' ? 'login' : 'error';
  } catch (e) { console.warn(e); return 'error'; }
}
function readPending() {
  try {
    const raw = localStorage.getItem(PENDING); if (!raw) return [];
    const parsed = JSON.parse(raw);
    // Altes Format (einzelnes Objekt) abwärtskompatibel lesen
    const list = Array.isArray(parsed) ? parsed : [parsed];
    return list.filter(p => p && typeof p.game === 'string' && (p.game in GAMES) && Number.isFinite(+p.score)).map(p => ({ id: typeof p.id === 'string' ? p.id.slice(0, 64) : p.game + ':' + p.score + ':' + Math.random().toString(36).slice(2, 8), game: p.game, score: Math.max(0, Math.min(1e9, Math.floor(+p.score))) })).filter(p => p.score > 0);
  } catch (e) { return []; }
}
function writePending(list) {
  try {
    const seen = new Set(), uniq = [];
    for (const p of list) { const k = p.id || (p.game + ':' + p.score); if (!seen.has(k)) { seen.add(k); uniq.push(p); } }
    if (!uniq.length) localStorage.removeItem(PENDING); else localStorage.setItem(PENDING, JSON.stringify(uniq.slice(-100)));
  } catch (e) {}
}
function queuePending(game, score) {
  if (typeof game !== 'string' || !(game in GAMES)) return;
  score = Number.isFinite(+score) ? Math.floor(Math.max(0, Math.min(1e9, +score))) : 0;
  if (!(score > 0)) return;
  const list = readPending();
  list.push({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 8), game, score });
  writePending(list);
}
async function flushPending() {
  try {
    const pending = readPending(); if (!pending.length) return;
    const failed = [];
    for (const { id, game, score } of pending) {
      const r = await submit(game, score);
      if (r === 'saved') toast(`Dein Score ${score} (${GAMES[game]}) wurde gespeichert 🏆`);
      else if (r === 'login') { failed.push({ id, game, score }); }
      else if (r !== 'kept') failed.push({ id, game, score });
      // 'kept': bereits gespeichert, kein erneuter Versuch nötig
    }
    // Nur erfolgreich gespeicherte Scores entfernen; Fehlgeschlagene bleiben für den nächsten Versuch erhalten
    writePending(failed);
  } catch (e) {}
}
async function top(game, n = 20) {
  if (typeof game !== 'string' || !(game in GAMES)) return null;
  n = Number.isFinite(+n) ? Math.max(1, Math.min(50, Math.floor(+n))) : 20;
  await ready;
  if (!sb) return null;
  try {
    const { data, error } = await sb.from('leaderboard').select('user_id,display_name,score,pro').eq('game', game).order('score', { ascending: false }).limit(n);
    return error ? null : data;
  } catch (e) { return null; }
}


// ---------- Tags (Rollen/Titel neben dem Namen). Brauchen die RPC tags_for aus supabase/001_tags_admin.sql; ohne sie bleibt alles beim PRO-Abzeichen. ----------
const tagCache = new Map();
const HEX = /^#[0-9a-fA-F]{6}$/;
async function tagsFor(ids) {
  await ready; const out = {};
  const want = [...new Set((ids || []).filter(Boolean))].slice(0, 100);
  if (!sb || !want.length) return out;
  const miss = want.filter(id => { const c = tagCache.get(id); return !c || Date.now() - c.t > 60000; });
  if (miss.length) {
    try { const { data, error } = await sb.rpc('tags_for', { p_ids: miss });
      if (!error && Array.isArray(data)) { miss.forEach(id => tagCache.set(id, { t: Date.now(), tags: [] })); data.forEach(r => { const c = tagCache.get(r.user_id); if (c) c.tags.push({ tag: String(r.tag), label: String(r.label || r.tag), color: HEX.test(r.color) ? r.color : '#d4af37' }); }); } } catch (e) {}
  }
  want.forEach(id => { const c = tagCache.get(id); if (c) out[id] = c.tags; });
  return out;
}
const tagChips = list => (list || []).map(t => `<b class="ar-tag" style="--tc:${HEX.test(t.color) ? t.color : '#d4af37'}">${esc(t.label)}</b>`).join('');
async function publicSettings() { await ready; if (!sb) return null; try { const { data, error } = await sb.rpc('public_settings'); return error ? null : data; } catch (e) { return null; } }
async function isAdmin() { await ready; if (!sb || !user) return false; try { const { data, error } = await sb.rpc('is_admin'); return !error && data === true; } catch (e) { return false; } }
async function rpc(name, args) { await ready; if (!sb) return { error: { message: 'offline' } }; if (!user) return { error: { message: 'login' } }; return sb.rpc(name, args || {}); }

// ---------- UI: Toast + Bestenlisten-Fenster ----------
const css = document.createElement('style');
css.textContent = `
.ar-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,30px);background:#18181c;color:#f4f4f5;border:1px solid rgba(255,255,255,.18);
  padding:12px 18px;border-radius:14px;font:700 14px Bricolage Grotesque,system-ui,sans-serif;opacity:0;transition:.3s;z-index:99999;max-width:88vw;text-align:center}
.ar-toast.on{opacity:1;transform:translate(-50%,0)}
.ar-modal{position:fixed;inset:0;background:rgba(6,5,24,.78);display:flex;align-items:center;justify-content:center;z-index:99998;
  font-family:Bricolage Grotesque,system-ui,sans-serif;color:#fff;-webkit-user-select:none;user-select:none}
.ar-card{background:#16161a;border:1px solid rgba(255,255,255,.14);border-radius:22px;width:min(440px,92vw);max-height:86vh;display:flex;flex-direction:column;
  box-shadow:0 20px 70px rgba(0,0,0,.6);overflow:hidden}
.ar-head{padding:18px 20px 8px;display:flex;align-items:center;justify-content:space-between}
.ar-head h2{margin:0;font-size:24px}
.ar-x{background:rgba(255,255,255,.12);border:0;color:#fff;width:36px;height:36px;border-radius:50%;font-size:18px;cursor:pointer}
.ar-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:4px 16px 10px}
.ar-tab{flex:1 0 22%;background:rgba(255,255,255,.08);border:0;color:#cfc8ff;font:700 13px inherit;font-family:inherit;padding:8px 4px;border-radius:12px;cursor:pointer;white-space:nowrap}
.ar-tab.on{background:#f4f4f5;color:#0e0e11}
.ar-sel{width:100%;background:#1c1c21;border:1px solid rgba(255,255,255,.18);color:#f4f4f5;font:600 15px inherit;font-family:inherit;padding:11px 12px;border-radius:12px;outline:none}
.ar-list{overflow:auto;padding:4px 14px 14px;min-height:120px}
.ar-row{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:12px;background:rgba(255,255,255,.05);margin-bottom:6px}
.ar-row.me{background:rgba(255,255,255,.12);outline:1px solid rgba(255,255,255,.3)}
.ar-rank{width:28px;text-align:center;font-weight:800;color:#ffd43b}
.ar-av{width:30px;height:30px;border-radius:50%;background:#3a3080;object-fit:cover;flex:none;display:flex;align-items:center;justify-content:center;font-size:14px}
.ar-name{flex:1;min-width:0;font-weight:700}.ar-name .nm{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ar-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}
.ar-tag{--tc:#d4af37;display:inline-block;font:700 10px/1 Bricolage Grotesque,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--tc);border:1px solid var(--tc);border-radius:99px;padding:3px 7px;background:rgba(255,255,255,.04)}
.ar-score{font-weight:800;font-variant-numeric:tabular-nums}
.ar-msg{padding:26px 18px;text-align:center;color:#b9b2ee;font-weight:600;line-height:1.5}
.ar-foot{padding:12px 16px 16px;display:flex;gap:8px;align-items:center;justify-content:center;border-top:1px solid rgba(255,255,255,.1)}
.ar-btn{background:#f4f4f5;color:#0e0e11;border:0;border-radius:24px;padding:11px 20px;font:800 15px Bricolage Grotesque,system-ui,sans-serif;cursor:pointer}
.ar-btn.alt{background:rgba(255,255,255,.14);color:#fff}
.ar-me{font-size:13px;color:#cfc8ff;font-weight:600}
`;
document.head.appendChild(css);

const css2 = document.createElement('style');
css2.textContent = `
.ar-form{padding:6px 20px 18px;display:flex;flex-direction:column;gap:10px}
.ar-seg{display:flex;gap:6px}.ar-seg button{flex:1;background:rgba(255,255,255,.08);border:0;color:#a1a1aa;font:700 14px inherit;font-family:inherit;padding:10px;border-radius:12px;cursor:pointer}
.ar-seg button.on{background:#f4f4f5;color:#0e0e11}
.ar-in{background:#1c1c21;border:1px solid rgba(255,255,255,.18);color:#f4f4f5;font:600 16px inherit;font-family:inherit;padding:12px;border-radius:12px;outline:none;-webkit-user-select:text;user-select:text}
.ar-in:focus{border-color:#f4f4f5}
.ar-err{color:#f0868b;font-size:14px;font-weight:600;min-height:18px}
.ar-hint{color:#8b8b94;font-size:12.5px;line-height:1.45}
.ar-btn.wide{width:100%}
.ar-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;
document.head.appendChild(css2);

let toastEl, toastT;
function toast(t) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'ar-toast'; document.body.appendChild(toastEl); }
  toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), 3200);
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let authModal = null;
function login(mode) {
  mode = mode === 'up' ? 'up' : 'in';
  if (authModal) authModal.remove();
  authModal = document.createElement('div'); authModal.className = 'ar-modal'; authModal.style.zIndex = 100000;
  authModal.innerHTML = `<div class="ar-card"><div class="ar-head"><h2>Konto</h2><button class="ar-x" aria-label="Schließen">✕</button></div>
    <form class="ar-form" autocomplete="on">
      <div class="ar-seg"><button type="button" data-m="in">Anmelden</button><button type="button" data-m="up">Konto erstellen</button></div>
      <label class="ar-sr" for="ar-user">Benutzername</label>
      <input class="ar-in" id="ar-user" name="username" placeholder="Benutzername" aria-label="Benutzername" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="20" required>
      <label class="ar-sr" for="ar-pw">Passwort</label>
      <input class="ar-in" id="ar-pw" name="password" type="password" placeholder="Passwort" aria-label="Passwort" autocomplete="current-password" maxlength="72" required>
      <div class="ar-hint" id="arh"></div><div class="ar-err" id="are"></div>
      <button class="ar-btn wide" type="submit" id="ars">Anmelden</button>
    </form></div>`;
  document.body.appendChild(authModal);
  const f = authModal.querySelector('form'), err = authModal.querySelector('#are'), hint = authModal.querySelector('#arh'), sub = authModal.querySelector('#ars');
  const close = () => { if (authModal) { authModal.remove(); authModal = null; } };
  authModal.addEventListener('pointerdown', e => { if (e.target === authModal) close(); });
  authModal.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  authModal.querySelector('.ar-x').onclick = close;
  const setMode = m => {
    mode = m; err.textContent = '';
    authModal.querySelectorAll('.ar-seg button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    sub.textContent = m === 'in' ? 'Anmelden' : 'Konto erstellen';
    f.password.autocomplete = m === 'in' ? 'current-password' : 'new-password';
    hint.textContent = m === 'up' ? 'Benutzername: 3–20 Zeichen (Buchstaben, Zahlen, _ . -). Passwort: mindestens 8 Zeichen. Ohne E-Mail gibt es keine Passwort-Wiederherstellung. Bitte merke dir das Passwort.' : '';
  };
  authModal.querySelectorAll('.ar-seg button').forEach(b => b.onclick = () => setMode(b.dataset.m));
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; const name = f.username.value.trim(), pw = f.password.value;
    if (!/^[A-Za-z0-9_.-]{3,20}$/.test(name)) { err.textContent = 'Benutzername: 3–20 Zeichen aus Buchstaben, Zahlen, _ . -'; return; }
    if (mode === 'up' && pw.length < 8) { err.textContent = 'Passwort: mindestens 8 Zeichen.'; return; }
    sub.disabled = true; sub.textContent = 'Einen Moment …';
    const m = await (mode === 'in' ? loginName(name, pw) : signupName(name, pw));
    sub.disabled = false; sub.textContent = mode === 'in' ? 'Anmelden' : 'Konto erstellen';
    if (m) { err.textContent = m; return; }
    close(); toast('Angemeldet als ' + name);
  };
  setMode(mode);
  setTimeout(() => f.username.focus(), 50);
}

let modal = null;
async function openBoard(game = 'blocks') {
  closeBoard();
  modal = document.createElement('div'); modal.className = 'ar-modal';
  modal.innerHTML = `<div class="ar-card"><div class="ar-head"><h2>🏆 Bestenliste</h2><button class="ar-x" aria-label="Schließen">✕</button></div>
    <div class="ar-tabs"></div><div class="ar-list"><div class="ar-msg">Lade …</div></div><div class="ar-foot"></div></div>`;
  document.body.appendChild(modal);
  modal.addEventListener('pointerdown', e => { if (e.target === modal) closeBoard(); });
  modal.querySelector('.ar-x').onclick = closeBoard;
  const tabs = modal.querySelector('.ar-tabs'), list = modal.querySelector('.ar-list'), foot = modal.querySelector('.ar-foot');
  const renderFoot = () => {
    const p = profile();
    foot.innerHTML = p ? `<span class="ar-me">Angemeldet als ${esc(p.label)}</span><button class="ar-btn alt">Abmelden</button>`
                       : `<button class="ar-btn">Anmelden</button>`;
    foot.querySelector('button').onclick = p ? async () => { await logout(); renderFoot(); load(); } : () => login();
  };
  async function load() {
    const sel = tabs.querySelector('select'); if (sel) sel.value = game;
    list.innerHTML = '<div class="ar-msg">Lade …</div>';
    if (!enabled) { list.innerHTML = '<div class="ar-msg">Der Online-Modus ist noch nicht eingerichtet.<br>Sobald die Datenbank verbunden ist, erscheint hier die Bestenliste.</div>'; return; }
    const rows = await top(game, 25);
    if (!rows) { list.innerHTML = '<div class="ar-msg">Bestenliste konnte nicht geladen werden.</div>'; return; }
    if (!rows.length) { list.innerHTML = '<div class="ar-msg">Noch keine Einträge – sei der Erste! 🚀</div>'; return; }
    const me = profile(), tg = await tagsFor(rows.map(r => r.user_id));
    list.innerHTML = rows.map((r, i) => `<div class="ar-row${me && r.user_id === me.id ? ' me' : ''}">
      <div class="ar-rank">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</div>
      <div class="ar-av">👤</div>
      <div class="ar-name"><span class="nm">${r.pro ? '<b class="ar-pro">PRO</b> ' : ''}${esc(r.display_name || 'Spieler')}</span>${(tg[r.user_id] || []).length ? `<div class="ar-tags">${tagChips(tg[r.user_id])}</div>` : ''}</div><div class="ar-score">${Number.isFinite(+r.score) ? Number(r.score).toLocaleString('de-DE') : '–'}</div></div>`).join('');
  }
  const sel = document.createElement('select'); sel.className = 'ar-sel';
  Object.entries(GAMES).sort((a, b) => a[1].localeCompare(b[1], 'de')).forEach(([k, n]) => { const o = document.createElement('option'); o.value = k; o.textContent = n; sel.appendChild(o); });
  sel.onchange = () => { game = sel.value; load(); }; tabs.appendChild(sel);
  listeners.add(renderFoot); renderFoot(); load();
  modal._cleanup = () => listeners.delete(renderFoot);
}
function closeBoard() { if (modal) { modal._cleanup && modal._cleanup(); modal.remove(); modal = null; } }

window.Arcade = {
  enabled, GAMES,
  user: profile, login, logout, submit, top, openBoard, closeBoard, toast,
  tagsFor, tagChips, isAdmin, rpc, publicSettings,
  pro: () => proInfo, loadPro: async () => { await ready; return loadPro(); }, proInterest,
  onAuth(f) { listeners.add(f); ready.then(() => f(profile())); },
  /* Supabase-Client für Seiten mit eigener Online-Logik (z. B. Lux Estate) */
  async client() { await ready; return sb; },
  // Praktisch für Spiele: Score senden und passende Meldung zeigen
  async finish(game, score) {
    if (typeof game !== 'string' || !(game in GAMES)) return 'skip';
    const s = Number.isFinite(+score) ? Math.max(0, Math.min(1e9, Math.floor(+score))) : 0;
    if (!(s > 0)) return 'skip';
    /* Idempotenz-Schlüssel ist bewusst nur das Spiel (nicht Spiel:Score): Wiederholte Finish-Aufrufe
       desselben Spiels innerhalb von 3 s – z. B. mehrfaches Tippen auf „Home/Neustart" – dürfen nicht
       mehrfach zählen, auch wenn sich der Score zwischen den Aufrufen ändert. */
    const _k = game, _t = Date.now();
    if (lastFinish.k === _k && _t - lastFinish.t < 3000) return 'dup';
    lastFinish = { k: _k, t: _t };
    const r = await submit(game, s);
    if (r === 'saved') toast(`Score ${s} gespeichert 🏆`);
    else if (r === 'login') toast('Melde dich an, um deinen Score zu speichern.');
    else if (r === 'error') toast('Score konnte nicht gespeichert werden.');
    return r;
  }
};
})();
