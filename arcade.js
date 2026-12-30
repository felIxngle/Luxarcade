/* Gemeinsames Modul: Konto (Benutzername + Passwort oder Google) + Bestenliste (Supabase). Funktioniert auch ohne Konfiguration (Offline-Modus). */
(() => {
'use strict';
const cfg = window.ARCADE_CONFIG || {};
const enabled = !!(cfg.url && cfg.key && !/YOUR_/.test(cfg.url + cfg.key));
const GAMES = { blocks: 'Block Puzzle', match3: 'Juwelen-Match', chess: 'Schach', memory: 'Paare', g2048: '2048', snake: 'Snake', tetris: 'Steinschlag', mines: 'Minesweeper', sudoku: 'Sudoku', connect4: 'Vier gewinnt', breakout: 'Breakout', flap: 'Flappy', simon: 'Simon', reaction: 'Reaktion', lights: 'Licht aus', slide: 'Schiebepuzzle', maumau: 'Mau-Mau', blackjack: 'Blackjack', quizroyale: 'Quiz Royale', schlund: 'Goldschlund' };
let sb = null, user = null, laden = null, proInfo = { pro: false };
let lastFinish = { k: '', t: 0 }; // Idempotenz: derselbe Finish-Aufruf zählt nur einmal (3-s-Fenster)
const kennt = g => typeof g === 'string' && Object.prototype.hasOwnProperty.call(GAMES, g); // nur eigene Einträge, nicht „toString“ & Co.
const listeners = new Set();
const PENDING = 'arcade-pending';

function profile() {
  if (!user) return null;
  const a = user.app_metadata || {};
  const name = a.username || 'Spieler'; // nie den Klarnamen von Google/Apple öffentlich zeigen
  return { id: user.id, name, avatar: '', pro: !!proInfo.pro, label: (proInfo.pro ? '(PRO) ' : '') + name };
}
function emit() { listeners.forEach(f => { try { f(profile()); } catch (e) {} }); }

/* Die Supabase-Bibliothek (227 KB) kommt erst, wenn sie gebraucht wird: sofort bei gespeicherter Anmeldung oder Rückkehr vom Login,
   sonst bei Anmelden, client() und Ähnlichem. Bestenliste, Tags und Einstellungen lesen Gäste direkt über die REST-Schnittstelle.
   bereit() ersetzt das frühere „ready“: ohne gespeicherte Anmeldung steht sofort fest, dass niemand angemeldet ist. */
const SITZUNG = (() => { try { return 'sb-' + new URL(cfg.url).hostname.split('.')[0] + '-auth-token'; } catch (e) { return ''; } })();
const gastSicher = () => { if (laden) return false; if (!enabled) return true; try { return !(SITZUNG && localStorage.getItem(SITZUNG)) && !/[?&#](code|access_token|refresh_token|error|error_code|error_description)=/.test(location.search + location.hash); } catch (e) { return true; } };
const lade = () => laden || (laden = init());
const bereit = () => gastSicher() ? Promise.resolve() : lade();
const KOPF = { 'Content-Type': 'application/json', apikey: cfg.key, Authorization: 'Bearer ' + cfg.key };
async function rest(weg, daten) {
  const r = await fetch(cfg.url + '/rest/v1/' + weg, daten ? { method: 'POST', headers: KOPF, body: JSON.stringify(daten) } : { headers: KOPF });
  return r.ok ? { data: await r.json(), error: null } : { data: null, error: { message: 'HTTP ' + r.status } };
}
async function init() {
  if (!enabled) return;
  try {
    const { createClient } = await import('./vendor/supabase.esm.js');
    sb = createClient(cfg.url, cfg.key, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'pkce' } });
    const { data } = await sb.auth.getSession();
    user = data.session ? data.session.user : null;
    sb.auth.onAuthStateChange((_e, s) => { const was = user && user.id; user = s ? s.user : null; if (!user) proInfo = { pro: false }; emit(); if (user) { flushPending(); if (was !== user.id) { loadPro(); setTimeout(brauchtName, 0); } } });
    emit(); if (user) { flushPending(); loadPro(); setTimeout(brauchtName, 0); }
  } catch (e) { console.warn('Supabase konnte nicht geladen werden', e); sb = null; }
}
async function loadPro() {
  if (!sb || !user) { proInfo = { pro: false }; return proInfo; }
  try { const { data, error } = await sb.rpc('my_pro'); if (!error && data && typeof data === 'object') { proInfo = { pro: !!data.pro, until: typeof data.until === 'string' ? data.until : undefined, discord: typeof data.discord === 'string' ? data.discord : undefined, waitlist: !!data.waitlist }; emit(); } } catch (e) {}
  return proInfo;
}
async function proInterest() { if (gastSicher()) return enabled ? 'login' : 'offline'; await lade(); if (!sb) return 'offline'; if (!user) return 'login'; try { const { error } = await sb.rpc('pro_interest'); if (!error) { proInfo.waitlist = true; emit(); } return error ? 'error' : 'ok'; } catch (e) { return 'error'; } }
if (!gastSicher()) lade();
/* Anmeldung in einem anderen Tab: hier nachladen, sonst bliebe dieser Tab beim Gast */
addEventListener('storage', e => { if (SITZUNG && e.key === SITZUNG && e.newValue && !laden) lade(); });

const mail = n => n.toLowerCase() + '@spieler.arcade.invalid';
async function loginName(name, pw) {
  await lade();
  if (!sb) return 'Online-Modus ist nicht erreichbar.';
  const { error } = await sb.auth.signInWithPassword({ email: mail(name), password: pw });
  return error ? 'Benutzername oder Passwort stimmt nicht.' : '';
}
async function signupName(name, pw) {
  await lade();
  if (!sb) return 'Online-Modus ist nicht erreichbar.';
  let r;
  try { r = await fetch(cfg.url + '/functions/v1/signup', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg.key }, body: JSON.stringify({ username: name, password: pw }) }); }
  catch (e) { return 'Keine Verbindung.'; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) return j.error || 'Konto konnte nicht erstellt werden.';
  return loginName(name, pw);
}
let anbieter = null;
const provider = () => anbieter || (anbieter = fetch(cfg.url + '/auth/v1/settings', { headers: { apikey: cfg.key } }).then(r => r.ok ? r.json() : null).then(j => ['google', 'apple'].filter(p => j && j.external && j.external[p] === true)).catch(() => { anbieter = null; return []; }));
async function loginMit(p) {
  await lade();
  if (!sb) return 'Online-Modus ist nicht erreichbar.';
  const { error } = await sb.auth.signInWithOAuth({ provider: p, options: { redirectTo: location.origin + location.pathname + location.search } });
  return error ? 'Anmeldung nicht möglich. Bitte später erneut versuchen.' : '';
}
/* Konto über Google/Apple: einmal einen Benutzernamen wählen, sonst gibt es keine Bestenliste */
let nameModal = null;
function brauchtName() {
  if (!user || nameModal) return;
  const a = user.app_metadata || {};
  if (a.username || a.provider === 'email' || !a.provider) return;
  const box = nameModal = document.createElement('div'); box.className = 'ar-modal'; box.style.zIndex = 100001;
  box.innerHTML = `<div class="ar-card"><div class="ar-head"><h2>Dein Spielername</h2><button class="ar-x" aria-label="Schließen">✕</button></div>
    <form class="ar-form"><label class="ar-sr" for="ar-name">Benutzername</label><input class="ar-in" id="ar-name" placeholder="Benutzername" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20" required>
    <div class="ar-hint">So stehst du in der Bestenliste. 3–20 Zeichen: Buchstaben, Zahlen, _ . -</div><div class="ar-err"></div><button class="ar-btn wide" type="submit">Speichern</button></form></div>`;
  document.body.appendChild(box);
  const f = box.querySelector('form'), inp = box.querySelector('input'), err = box.querySelector('.ar-err'), zu = () => { box.remove(); nameModal = null; };
  box.querySelector('.ar-x').onclick = zu;
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; const name = inp.value.trim();
    if (!/^[A-Za-z0-9_.-]{3,20}$/.test(name)) { err.textContent = 'Benutzername: 3–20 Zeichen aus Buchstaben, Zahlen, _ . -'; return; }
    const { data, error } = await sb.rpc('claim_username', { p_name: name });
    if (error || (data !== 'ok' && data !== 'have')) { err.textContent = data === 'taken' ? 'Dieser Benutzername ist schon vergeben.' : data === 'reserved' ? 'Dieser Benutzername ist nicht erlaubt.' : 'Speichern hat nicht geklappt.'; return; }
    await sb.auth.refreshSession(); zu(); toast('Willkommen, ' + name); flushPending();
  };
  setTimeout(() => inp.focus(), 50);
}
async function logout() { await bereit(); if (sb) { try { await sb.auth.signOut(); } catch (e) {} } user = null; emit(); }

async function submit(game, score) {
  if (!kennt(game)) return 'skip';
  score = Number.isFinite(+score) ? Math.floor(Math.max(0, Math.min(1e9, +score))) : 0;
  if (!(score > 0)) return 'skip';
  if (!enabled) return 'offline';
  if (gastSicher()) { queuePending(game, score); return 'login'; }
  await lade();
  if (!sb) return 'offline';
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
    return list.filter(p => p && kennt(p.game) && Number.isFinite(+p.score)).map(p => ({ id: typeof p.id === 'string' ? p.id.slice(0, 64) : p.game + ':' + p.score + ':' + Math.random().toString(36).slice(2, 8), game: p.game, score: Math.max(0, Math.min(1e9, Math.floor(+p.score))) })).filter(p => p.score > 0);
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
  if (!kennt(game)) return;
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
      if (r === 'saved') toast(`Dein Score ${score} (${GAMES[game]}) wurde gespeichert`);
      else if (r === 'login') { failed.push({ id, game, score }); }
      else if (r !== 'kept') failed.push({ id, game, score });
      // 'kept': bereits gespeichert, kein erneuter Versuch nötig
    }
    // Nur erfolgreich gespeicherte Scores entfernen; Fehlgeschlagene bleiben für den nächsten Versuch erhalten
    writePending(failed);
  } catch (e) {}
}
async function top(game, n = 20) {
  if (!kennt(game)) return null;
  n = Number.isFinite(+n) ? Math.max(1, Math.min(50, Math.floor(+n))) : 20;
  await bereit();
  if (!enabled || (laden && !sb)) return null;
  try {
    if (!sb) { const { data, error } = await rest(`leaderboard?select=user_id,display_name,score,pro&game=eq.${encodeURIComponent(game)}&order=score.desc&limit=${n}`); return error ? null : data; }
    const { data, error } = await sb.from('leaderboard').select('user_id,display_name,score,pro').eq('game', game).order('score', { ascending: false }).limit(n);
    return error ? null : data;
  } catch (e) { return null; }
}

// ---------- Tags (Rollen/Titel neben dem Namen). Brauchen die RPC tags_for aus supabase/001_tags_admin.sql; ohne sie bleibt alles beim PRO-Abzeichen. ----------
const tagCache = new Map();
const HEX = /^#[0-9a-fA-F]{6}$/;
async function tagsFor(ids) {
  await bereit(); const out = {};
  const want = [...new Set((ids || []).filter(Boolean))].slice(0, 100);
  if (!enabled || (laden && !sb) || !want.length) return out;
  const miss = want.filter(id => { const c = tagCache.get(id); return !c || Date.now() - c.t > 60000; });
  if (miss.length) {
    try { const { data, error } = await (sb ? sb.rpc('tags_for', { p_ids: miss }) : rest('rpc/tags_for', { p_ids: miss }));
      if (!error && Array.isArray(data)) { miss.forEach(id => tagCache.set(id, { t: Date.now(), tags: [] })); data.forEach(r => { const c = tagCache.get(r.user_id); if (c) c.tags.push({ tag: String(r.tag), label: String(r.label || r.tag), color: HEX.test(r.color) ? r.color : '#d4af37' }); }); } } catch (e) {}
  }
  want.forEach(id => { const c = tagCache.get(id); if (c) out[id] = c.tags; });
  return out;
}
const tagChips = list => (list || []).map(t => `<b class="ar-tag" style="--tc:${HEX.test(t.color) ? t.color : '#d4af37'}">${esc(t.label)}</b>`).join('');
async function publicSettings() { await bereit(); if (!enabled || (laden && !sb)) return null; try { const { data, error } = await (sb ? sb.rpc('public_settings') : rest('rpc/public_settings', {})); return error ? null : data; } catch (e) { return null; } }
async function isAdmin() { await bereit(); if (!sb || !user) return false; try { const { data, error } = await sb.rpc('is_admin'); return !error && data === true; } catch (e) { return false; } }
async function rpc(name, args) { if (enabled && gastSicher()) return { error: { message: 'login' } }; await bereit(); if (!sb) return { error: { message: 'offline' } }; if (!user) return { error: { message: 'login' } }; return sb.rpc(name, args || {}); }

// ---------- UI: Toast + Bestenlisten-Fenster ----------
const css = document.createElement('style');
css.textContent = `
.ar-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,30px);background:#18181c;color:#f4f4f5;border:1px solid rgba(255,255,255,.18);
  padding:12px 18px;border-radius:14px;font:700 14px system-ui,sans-serif;opacity:0;transition:.3s;z-index:99999;max-width:88vw;text-align:center}
.ar-toast.on{opacity:1;transform:translate(-50%,0)}
.ar-modal{position:fixed;inset:0;background:rgba(6,5,24,.78);display:flex;align-items:center;justify-content:center;z-index:99998;
  font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#fff;-webkit-user-select:none;user-select:none}
.ar-card{background:#16161a;border:1px solid rgba(255,255,255,.14);border-radius:22px;width:min(440px,92vw);max-height:86vh;display:flex;flex-direction:column;
  box-shadow:0 20px 70px rgba(0,0,0,.6);overflow:hidden}
.ar-head{padding:18px 20px 8px;display:flex;align-items:center;justify-content:space-between}
.ar-head h2{margin:0;font-size:24px}
.ar-x{background:rgba(255,255,255,.12);border:0;color:#fff;width:36px;height:36px;border-radius:50%;font-size:18px;cursor:pointer}
.ar-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:4px 16px 10px}
.ar-sel{width:100%;background:#1c1c21;border:1px solid rgba(255,255,255,.18);color:#f4f4f5;font:600 15px inherit;font-family:inherit;padding:11px 12px;border-radius:12px;outline:none}
.ar-list{overflow:auto;padding:4px 14px 14px;min-height:120px}
.ar-row{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:12px;background:rgba(255,255,255,.05);margin-bottom:6px}
.ar-row.me{background:rgba(255,255,255,.12);outline:1px solid rgba(255,255,255,.3)}
.ar-rank{width:28px;text-align:center;font-weight:800;color:#ffd43b}
.ar-name{flex:1;min-width:0;font-weight:700}.ar-name .nm{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ar-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}
.ar-tag{--tc:#d4af37;display:inline-block;font:700 10px/1 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--tc);border:1px solid var(--tc);border-radius:99px;padding:3px 7px;background:rgba(255,255,255,.04)}
.ar-score{font-weight:800;font-variant-numeric:tabular-nums}
.ar-msg{padding:26px 18px;text-align:center;color:#b9b2ee;font-weight:600;line-height:1.5}
.ar-foot{padding:12px 16px 16px;display:flex;gap:8px;align-items:center;justify-content:center;border-top:1px solid rgba(255,255,255,.1)}
.ar-btn{background:#f4f4f5;color:#0e0e11;border:0;border-radius:24px;padding:11px 20px;font:800 15px system-ui,sans-serif;cursor:pointer}
.ar-btn.alt{background:rgba(255,255,255,.14);color:#fff}
.ar-me{font-size:13px;color:#cfc8ff;font-weight:600}
.ar-form{padding:6px 20px 18px;display:flex;flex-direction:column;gap:10px}
.ar-seg{display:flex;gap:6px}.ar-seg button{flex:1;background:rgba(255,255,255,.08);border:0;color:#a1a1aa;font:700 14px inherit;font-family:inherit;padding:10px;border-radius:12px;cursor:pointer}
.ar-seg button.on{background:#f4f4f5;color:#0e0e11}
.ar-in{background:#1c1c21;border:1px solid rgba(255,255,255,.18);color:#f4f4f5;font:600 16px inherit;font-family:inherit;padding:12px;border-radius:12px;outline:none;-webkit-user-select:text;user-select:text}
.ar-in:focus{border-color:#f4f4f5}
.ar-err{color:#f0868b;font-size:14px;font-weight:600;min-height:18px}
.ar-hint{color:#8b8b94;font-size:12.5px;line-height:1.45}
.ar-btn.wide{width:100%}
.ar-social{display:flex;flex-direction:column;gap:8px}.ar-social[hidden]{display:none}
.ar-oder{display:flex;align-items:center;gap:10px;color:#8b8b94;font-size:12.5px}.ar-oder::before,.ar-oder::after{content:'';flex:1;height:1px;background:rgba(255,255,255,.12)}
.ar-card .ar-social button.ar-btn{display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:none;text-shadow:none}.ar-card .ar-social button.ar-google{background:#fff!important;color:#1f1f1f!important;border:1px solid #dadce0}.ar-card .ar-social button.ar-apple{background:#000!important;color:#fff!important;border:1px solid rgba(255,255,255,.45)}
.ar-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
`;
document.head.appendChild(css);

let toastEl, toastT;
function toast(t) {
  if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'ar-toast'; document.body.appendChild(toastEl); }
  toastEl.textContent = t; const xp = document.querySelector('.lux-xp.on'); toastEl.style.marginBottom = xp ? xp.offsetHeight + 10 + 'px' : ''; toastEl.classList.add('on'); clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), 3200);
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ZEICHEN = {
  google: '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.7c-.6 3-2.3 5.500-4.8 7.200l7.700 6c4.500-4.200 6.900-10.300 6.900-17.600z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.100.8-4.600l-7.900-6.200C1 16.400 0 20.100 0 24s1 7.600 2.600 10.800z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.100 1.400-4.900 2.300-8.200 2.300-6.3 0-11.600-4.200-13.500-9.9l-7.900 6.2C6.5 42.6 14.6 48 24 48z"/></svg>',
  apple: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M16.4 12.8c0-2.3 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.8.9-3.500.9s-1.800-.8-3-.8c-1.500 0-3 .9-3.700 2.300-1.6 2.8-.4 6.900 1.100 9.100.8 1.100 1.700 2.300 2.900 2.300 1.200-.1 1.600-.7 3-.7s1.800.7 3 .7 2-1.100 2.800-2.200c.900-1.300 1.200-2.500 1.300-2.600-.1 0-2.5-1-2.5-3.7zM14.100 6c.6-.8 1.100-1.800.9-2.900-.9 0-2.1.6-2.8 1.4-.6.7-1.100 1.800-1 2.800 1.100.1 2.2-.5 2.900-1.300z"/></svg>' };
let authModal = null;
function login(mode) {
  mode = mode === 'up' ? 'up' : 'in';
  if (enabled) lade(); // während des Tippens schon holen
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
      <div class="ar-social" hidden></div>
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
  if (enabled) provider().then(liste => { const box = authModal && authModal.querySelector('.ar-social'); if (!box || !liste.length) return; box.hidden = false;
    box.innerHTML = '<div class="ar-oder">oder</div>' + liste.map(p => `<button type="button" class="ar-btn wide ar-${p}" data-p="${p}">${ZEICHEN[p]}<span>Mit ${p === 'google' ? 'Google' : 'Apple'} anmelden</span></button>`).join('');
    box.querySelectorAll('button').forEach(b => b.onclick = async () => { err.textContent = await loginMit(b.dataset.p); }); });
  setTimeout(() => f.username.focus(), 50);
}

let modal = null;
async function openBoard(game = 'blocks') {
  closeBoard();
  modal = document.createElement('div'); modal.className = 'ar-modal';
  modal.innerHTML = `<div class="ar-card"><div class="ar-head"><h2>Bestenliste</h2><button class="ar-x" aria-label="Schließen">✕</button></div>
    <div class="ar-tabs"></div><div class="ar-list"><div class="ar-msg">Lade …</div></div><div class="ar-foot"></div></div>`;
  document.body.appendChild(modal);
  modal.addEventListener('pointerdown', e => { if (e.target === modal) closeBoard(); });
  modal.querySelector('.ar-x').onclick = closeBoard;
  modal.addEventListener('keydown', e => { if (e.key === 'Escape') closeBoard(); }); modal.querySelector('.ar-x').focus();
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
    if (!rows.length) { list.innerHTML = '<div class="ar-msg">Noch keine Einträge – Platz 1 ist frei.</div>'; return; }
    const me = profile(), tg = await tagsFor(rows.map(r => r.user_id));
    list.innerHTML = rows.map((r, i) => `<div class="ar-row${me && r.user_id === me.id ? ' me' : ''}">
      <div class="ar-rank">${i + 1}</div>
      <div class="ar-name"><span class="nm">${r.pro ? '<b class="ar-pro">PRO</b> ' : ''}${esc(r.display_name || 'Spieler')}</span>${(tg[r.user_id] || []).length ? `<div class="ar-tags">${tagChips(tg[r.user_id])}</div>` : ''}</div><div class="ar-score">${Number.isFinite(+r.score) ? Number(r.score).toLocaleString('de-DE') : '–'}</div></div>`).join('');
  }
  const sel = document.createElement('select'); sel.className = 'ar-sel';
  Object.entries(GAMES).sort((a, b) => a[1].localeCompare(b[1], 'de')).forEach(([k, n]) => { const o = document.createElement('option'); o.value = k; o.textContent = n; sel.appendChild(o); });
  sel.onchange = () => { game = sel.value; load(); }; tabs.appendChild(sel);
  listeners.add(renderFoot); renderFoot(); load();
  modal._cleanup = () => listeners.delete(renderFoot);
}
function closeBoard() { if (modal) { modal._cleanup && modal._cleanup(); modal.remove(); modal = null; } }

/* Seiten vorab holen, sobald der Zeiger kurz auf einem Link ruht oder der Finger ihn berührt (nur das HTML; Browser ohne Speculation Rules überspringen das) */
try {
  if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules') && !(navigator.connection && navigator.connection.saveData)) {
    const sr = document.createElement('script'); sr.type = 'speculationrules';
    sr.textContent = JSON.stringify({ prefetch: [{ where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/admin*' } }] }, eagerness: 'moderate' }] });
    document.head.appendChild(sr);
  }
} catch (e) {}

window.Arcade = {
  enabled, GAMES,
  user: profile, login, logout, submit, top, openBoard, closeBoard, toast,
  tagsFor, tagChips, isAdmin, rpc, publicSettings,
  pro: () => proInfo, loadPro: async () => { await bereit(); return loadPro(); }, proInterest,
  onAuth(f) { listeners.add(f); bereit().then(() => f(profile())); },
  /* Supabase-Client für Seiten mit eigener Online-Logik (z. B. Lux Estate) */
  async client() { await lade(); return sb; },
  // Praktisch für Spiele: Score senden und passende Meldung zeigen
  async finish(game, score) {
    if (!kennt(game)) return 'skip';
    const s = Number.isFinite(+score) ? Math.max(0, Math.min(1e9, Math.floor(+score))) : 0;
    if (!(s > 0)) return 'skip';
    /* Idempotenz-Schlüssel ist bewusst nur das Spiel (nicht Spiel:Score): Wiederholte Finish-Aufrufe
       desselben Spiels innerhalb von 3 s – z. B. mehrfaches Tippen auf „Home/Neustart" – dürfen nicht
       mehrfach zählen, auch wenn sich der Score zwischen den Aufrufen ändert. */
    const _k = game, _t = Date.now();
    if (lastFinish.k === _k && _t - lastFinish.t < 3000) return 'dup';
    lastFinish = { k: _k, t: _t };
    const r = await submit(game, s);
    if (r === 'saved') toast(`Score ${s} gespeichert`);
    else if (r === 'login') toast('Melde dich an, um deinen Score zu speichern.');
    else if (r === 'error') toast('Score konnte nicht gespeichert werden.');
    return r;
  }
};
})();
