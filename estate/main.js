/* Lux Estate – Steuerung und Oberfläche. Lokales Spiel gegen Bots läuft komplett im Browser;
   online entscheidet der Server (Supabase Edge Function "estate"), der Browser zeigt nur an (online.js). */
import * as R from './rules.js';
import { botMove, botTurnOf, LEVEL_NAMES } from './bots.js';
import { createScene } from './scene.js';
import * as Online from './online.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const B = R.BOARD, fmt = R.fmt;
const nm = t => R.tname(state, t);            /* Feldname in der gewählten Edition */
const stn = () => R.edition(state).station[0].toUpperCase();
const SAVE = 'lux-estate-local', PREF = 'lux-estate-prefs';
const prefs = Object.assign({ token: 'ecar', bots: ['normal', 'normal', 'normal'], rounds: 20, edition: 'lux', sound: true, rotate: true, quality: null, fast: false }, safeJSON(localStorage.getItem(PREF)));
function safeJSON(s) { try { const v = JSON.parse(s); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify(prefs)); } catch (e) {} };

let scene, thumbs = {};
let mode = null;            /* 'local' | 'online' */
let state = null;           /* zuletzt angezeigter Stand */
let me = 0;                 /* mein Platz */
let busy = false;           /* Animation läuft */
const queue = [];           /* noch abzuspielende Stände */
let botTimer = null, sheetKind = null, selTile = -1, game = null; /* game: Online-Spiel (id, code, ver, …) */

/* ---------- Start ---------- */
boot();
async function boot() {
  try {
    scene = createScene($('gl'), { quality: prefs.quality ?? undefined, onQuality: (q, auto) => { if (auto) toast('Grafik automatisch auf „' + ['Sparsam', 'Ausgewogen', 'Hoch'][q] + '“ gestellt.'); prefs.quality = q; savePrefs(); } });
  } catch (e) {
    console.warn(e);
    $('loading').querySelector('p').textContent = 'WebGL ist auf diesem Gerät nicht verfügbar. Lux Estate braucht 3D-Grafik.';
    return;
  }
  scene.setMuted(!prefs.sound); scene.setRotate(prefs.rotate);
  thumbs = scene.thumbnails(R.TOKEN_IDS, 160);
  scene.setPlayers([]);
  scene.onTile(t => { if (state && t >= 0) openTile(t); });
  wire();
  layout(); addEventListener('resize', layout);
  setTimeout(() => $('loading').classList.add('out'), 200); setTimeout(() => $('loading').hidden = true, 900);
  const code = new URLSearchParams(location.search).get('r');
  if (code) joinFlow(code.toUpperCase()); else menu();
}

/* Kamera so einstellen, dass das Brett den freien Bereich nutzt */
function layout() {
  if (!scene) return;
  const W = innerWidth, H = innerHeight, ing = !$('top').hidden;
  if (!ing) { scene.setInsets({ top: 0, bottom: 0, left: 0, right: 0 }); return; }
  const rect = id => { const el = $(id); return el && !el.hidden && getComputedStyle(el).display !== 'none' ? el.getBoundingClientRect() : null; };
  const top = rect('top'), hand = rect('hand'), panel = rect('panel'), side = rect('side'), fab = rect('fab');
  const t = top ? top.bottom / H : 0.1;
  if (matchMedia('(max-height:520px) and (orientation:landscape) and (pointer:coarse)').matches) {
    /* Handy quer: Grundstücke und Würfeln stehen rechts, das Brett bekommt die volle Höhe links */
    const r = Math.max(hand ? (W - hand.left) / W : 0, fab ? (W - fab.left) / W : 0) + 0.01;
    scene.setInsets({ top: t, bottom: 0.03, left: 0.02, right: r }); return;
  }
  let b = Math.max(hand ? (H - hand.top) / H : 0, fab ? (H - fab.top) / H : 0);
  const l = side ? side.right / W : 0.02, r = panel ? (W - panel.left) / W : 0.02;
  scene.setInsets({ top: t, bottom: b, left: l, right: r });
}

function wire() {
  $('bBack').onclick = () => confirmLeave();
  $('bSound').onclick = () => { prefs.sound = !prefs.sound; savePrefs(); scene.setMuted(!prefs.sound); $('bSound').classList.toggle('off', !prefs.sound); };
  $('bSound').classList.toggle('off', !prefs.sound);
  /* Nah-Ansicht (nur Hochformat): Kamera folgt der Figur am Zug; der Knopf schaltet aufs ganze Brett um */
  const zoomUi = () => { const z = $('bZoom'), on = scene.follow; z.hidden = !scene.canFollow; z.classList.toggle('off', !on); z.setAttribute('aria-pressed', on ? 'true' : 'false'); z.setAttribute('aria-label', on ? 'Ganzes Brett zeigen' : 'Nah-Ansicht einschalten'); };
  if (prefs.follow === false) scene.setFollow(false);
  $('bZoom').onclick = () => { prefs.follow = !scene.follow; savePrefs(); scene.setFollow(prefs.follow); zoomUi(); };
  addEventListener('resize', zoomUi); zoomUi();
  $('bMain').onclick = mainAction;
  $('bMenu').onclick = () => sheet('menu');
  document.querySelectorAll('[data-sheet]').forEach(b => b.onclick = () => sheet(b.dataset.sheet));
  $('sheetWrap').addEventListener('pointerdown', e => { if (e.target === $('sheetWrap') && closable()) closeSheet(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && closable()) closeSheet(); if ((e.key === ' ' || e.key === 'Enter') && $('sheetWrap').hidden && $('screen').hidden && !$('bMain').disabled && document.activeElement === document.body) { e.preventDefault(); mainAction(); } });
}
const closable = () => !['buy', 'auction', 'debt', 'offer', 'over'].includes(sheetKind) || !myDecision();

/* ---------- Menüs ---------- */
function showGame(on) { ['top', 'side', 'panel', 'hand', 'fab'].forEach(id => $(id).hidden = !on); layout(); }
function screen(html) { const s = $('screen'); s.innerHTML = html; s.hidden = false; return s; }
function hideScreen() { $('screen').hidden = true; $('screen').innerHTML = ''; }
function tokImg(id, cls) { return `<img class="${cls || ''}" src="${thumbs[id] || ''}" alt="">`; }

function menu() {
  stopBot(); Online.leaveChannel(); mode = null; game = null;
  showGame(false); scene.setPlayers([]); scene.select(-1); scene.setEdition('lux');
  const saved = safeJSON(localStorage.getItem(SAVE)), canResume = !!(saved.players && saved.phase !== 'over');
  const s = screen(`<div class="le-box le-glass">
    <div class="le-hero"><div class="le-logo"><i>lux</i> estate</div><p>Kaufe Grundstücke, baue Häuser und Hotels und werde zum reichsten Spieler am Tisch.</p></div>
    <div class="stack" style="display:flex;flex-direction:column;gap:10px">
      ${canResume ? '<button class="le-btn" id="mResume">Weiterspielen <small>Runde ' + (saved.round | 0) + '</small></button>' : ''}
      <button class="le-btn${canResume ? ' alt' : ''}" id="mBots">Gegen Bots spielen</button>
      <div class="le-row"><button class="le-btn alt" id="mCreate">Online-Raum erstellen</button><button class="le-btn alt" id="mJoin">Mit Code beitreten</button></div>
      <div id="mMine"></div>
      <div class="le-row"><button class="le-btn alt" id="mRules">Spielregeln</button><a class="le-btn alt" href="games.html" style="text-decoration:none">Alle Spiele</a></div>
    </div>
    <p class="le-hint">Online-Spiele brauchen ein lux.arcade-Konto. Gegen Bots spielst du sofort.</p>
  </div>`);
  s.querySelector('#mBots').onclick = setupBots;
  const r = s.querySelector('#mResume'); if (r) r.onclick = () => startLocal(saved, true);
  s.querySelector('#mCreate').onclick = () => needLogin(createRoom);
  s.querySelector('#mJoin').onclick = () => needLogin(() => askCode());
  s.querySelector('#mRules').onclick = () => sheet('rules');
  Online.mine().then(list => {
    const box = s.querySelector('#mMine'); if (!box || !list || !list.length) return;
    box.innerHTML = '<h3>Deine laufenden Online-Spiele</h3><div class="le-games">' + list.map(g => `<button class="le-btn alt" data-g="${esc(g.code)}">Raum ${esc(g.code)} <small>${g.status === 'lobby' ? 'Warteraum' : 'Runde ' + g.round}</small></button>`).join('') + '</div>';
    box.querySelectorAll('[data-g]').forEach(b => b.onclick = () => joinFlow(b.dataset.g));
  }).catch(() => {});
}

function editionGrid(sel, locked) {
  return '<div class="le-eds">' + R.EDITION_IDS.map(id => { const e = R.EDITIONS[id]; return `<button class="le-ed${id === sel ? ' on' : ''}" data-ed="${id}" ${locked ? 'disabled' : ''}><b>${esc(e.name)}</b><small>${esc(e.tag)}</small></button>`; }).join('') + '</div>';
}
function tokenGrid(sel, taken) {
  return '<div class="le-tokens">' + R.TOKENS.map(t => `<button class="le-tok${t.id === sel ? ' on' : ''}" data-tok="${t.id}" ${taken && taken.includes(t.id) && t.id !== sel ? 'disabled' : ''}>${tokImg(t.id)}<span>${esc(t.name)}</span></button>`).join('') + '</div>';
}
function setupBots() {
  const s = screen(`<div class="le-box le-glass wide">
    <h2>Neues Spiel gegen Bots</h2>
    <h3>Stadt</h3><div id="sEd"></div>
    <h3>Deine Spielfigur</h3><div id="sTok"></div>
    <h3>Mitspieler</h3><div class="le-seats" id="sBots"></div>
    <div class="le-row" style="margin-top:8px"><button class="le-btn alt" id="sAdd">+ Bot hinzufügen</button></div>
    <h3>Spieldauer</h3><div class="le-seg" id="sRounds">${[[10, '10 Runden'], [20, '20 Runden'], [30, '30 Runden'], [0, 'Bis zum Bankrott']].map(([v, l]) => `<button data-v="${v}" class="${prefs.rounds === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p class="le-hint">Mit Rundenlimit gewinnt am Ende, wer das größte Vermögen hat (Geld + Grundstücke + Gebäude).</p>
    <div class="le-row" style="margin-top:16px"><button class="le-btn alt" id="sBack">Zurück</button><button class="le-btn" id="sGo">Spiel starten</button></div>
  </div>`);
  const draw = () => {
    s.querySelector('#sEd').innerHTML = editionGrid(prefs.edition);
    s.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { prefs.edition = b.dataset.ed; savePrefs(); scene.setEdition(prefs.edition); draw(); });
    s.querySelector('#sTok').innerHTML = tokenGrid(prefs.token);
    s.querySelectorAll('[data-tok]').forEach(b => b.onclick = () => { prefs.token = b.dataset.tok; savePrefs(); draw(); });
    const others = R.TOKEN_IDS.filter(t => t !== prefs.token);
    s.querySelector('#sBots').innerHTML = prefs.bots.map((lv, i) => `<div class="le-seat">${tokImg(others[i])}<b>Bot ${i + 1}</b>
      <select data-i="${i}">${Object.entries(LEVEL_NAMES).map(([k, n]) => `<option value="${k}" ${k === lv ? 'selected' : ''}>${n}</option>`).join('')}</select>
      <button data-rm="${i}" aria-label="Entfernen" ${prefs.bots.length <= 1 ? 'disabled' : ''}>✕</button></div>`).join('');
    s.querySelectorAll('select[data-i]').forEach(x => x.onchange = () => { prefs.bots[+x.dataset.i] = x.value; savePrefs(); });
    s.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { prefs.bots.splice(+x.dataset.rm, 1); savePrefs(); draw(); });
    s.querySelector('#sAdd').disabled = prefs.bots.length >= 5;
  };
  draw();
  s.querySelector('#sAdd').onclick = () => { if (prefs.bots.length < 5) { prefs.bots.push('normal'); savePrefs(); draw(); } };
  s.querySelectorAll('#sRounds button').forEach(b => b.onclick = () => { prefs.rounds = +b.dataset.v; savePrefs(); s.querySelectorAll('#sRounds button').forEach(x => x.classList.toggle('on', x === b)); });
  s.querySelector('#sBack').onclick = menu;
  s.querySelector('#sGo').onclick = () => {
    const u = window.Arcade && Arcade.user && Arcade.user();
    const others = R.TOKEN_IDS.filter(t => t !== prefs.token);
    const seats = [{ name: u ? u.name : 'Du', token: prefs.token }].concat(prefs.bots.map((lv, i) => ({ name: BOTNAMES[i] + ' (' + LEVEL_NAMES[lv] + ')', token: others[i], bot: lv })));
    startLocal(R.newGame(seats, { rounds: prefs.rounds || 0, edition: prefs.edition }), false);
  };
}
const BOTNAMES = ['Anna', 'Luca', 'Max', 'Sofia', 'Noah'];

/* ---------- Lokales Spiel ---------- */
async function gate() { try { if (window.LuxAds && LuxAds.gate) await LuxAds.gate(); } catch (e) {} }
async function startLocal(st, resumed) {
  await gate();
  hideScreen(); mode = 'local'; me = 0; state = st; queue.length = 0; busy = false;
  enterGame(resumed);
  saveLocal(); scheduleBot();
}
function enterGame(resumed) {
  showGame(true);
  scene.setPlayers(state.players);
  scene.setState(state);
  render();
  if (!resumed) scene.intro();
}
function saveLocal() { if (mode !== 'local' || !state) return; try { if (state.phase === 'over') localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, JSON.stringify(Object.assign({}, state, { ev: [] }))); } catch (e) {} }

/* Eine Aktion ausführen (lokal: Regelwerk, online: Server) */
async function doAct(p, a) {
  if (mode === 'online') {
    if (p !== me) return;
    $('bMain').disabled = true;
    const r = await Online.act(game, a);
    if (!r.ok) { if (r.game) receive(r.game); if (!r.stale) toast(r.err || 'Aktion nicht möglich.'); render(); return; }
    receive(r.game);
    return;
  }
  const r = R.act(state, p, a);
  if (!r.ok) { toast(r.err); return; }
  push(r.state);
}
function push(st) { queue.push(st); pump(); }
async function pump() {
  if (busy) return;
  busy = true; render();
  while (queue.length) {
    const st = queue.shift();
    const prev = state; state = st;
    try {
      await scene.play(st.ev || [], st, { before: e => beforeEvent(e, prev, st) });
    } catch (e) { console.warn(e); scene.setState(st); }
    if (mode === 'local') saveLocal();
    render();
  }
  busy = false; render();
  if (state && state.phase === 'over') return gameOver();
  scheduleBot();
}
function beforeEvent(e, prev, st) {
  if (e.k === 'card') showCard(e.deck, e.text);
  if (e.k === 'pay') flashCash();
  if (e.k === 'offer' && e.to === me) setTimeout(() => sheet('offer'), 50);
  if (e.k === 'trade' && (e.from === me || e.to === me)) toast(e.ok ? 'Handel abgeschlossen.' : 'Angebot abgelehnt.');
}
function scheduleBot() {
  stopBot();
  if (mode !== 'local' || !state || state.phase === 'over') return;
  const p = botTurnOf(state); if (p < 0) return;
  botTimer = setTimeout(() => {
    if (busy || botTurnOf(state) !== p) return;
    const a = botMove(state, p, state.players[p].bot);
    if (!a) return;
    const r = R.act(state, p, a);
    if (r.ok) push(r.state); else console.warn('Bot-Zug abgelehnt', a, r.err);
  }, prefs.fast ? 120 : state.phase === 'auction' ? 520 : 380);
}
function stopBot() { if (botTimer) clearTimeout(botTimer); botTimer = null; }

/* ---------- Online ---------- */
async function needLogin(fn) {
  const u = window.Arcade && Arcade.user && Arcade.user();
  if (u) return fn();
  if (!window.Arcade || !Arcade.enabled) return toast('Online-Spiele sind gerade nicht verfügbar.');
  toast('Bitte melde dich an, um online zu spielen.');
  Arcade.login && Arcade.login();
  const off = setInterval(() => { if (Arcade.user()) { clearInterval(off); fn(); } }, 600);
  setTimeout(() => clearInterval(off), 120000);
}
function askCode() {
  const s = screen(`<div class="le-box le-glass"><h2>Raum beitreten</h2><p style="color:var(--mut)">Gib den sechsstelligen Code ein, den du bekommen hast.</p>
    <input class="le-input" id="cCode" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="z. B. K7M2QX" style="text-transform:uppercase;letter-spacing:.3em;text-align:center;font-size:22px">
    <div class="le-row" style="margin-top:14px"><button class="le-btn alt" id="cBack">Zurück</button><button class="le-btn" id="cGo">Beitreten</button></div></div>`);
  const inp = s.querySelector('#cCode'); inp.focus();
  s.querySelector('#cBack').onclick = menu;
  const go = () => { const c = inp.value.trim().toUpperCase(); if (/^[A-Z0-9]{6}$/.test(c)) joinFlow(c); else toast('Der Code hat sechs Zeichen.'); };
  s.querySelector('#cGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); };
}
async function createRoom() {
  screen('<div class="le-box le-glass"><p class="le-hint">Raum wird erstellt …</p></div>');
  const r = await Online.create(prefs.token);
  if (!r.ok) { toast(r.err); return menu(); }
  history.replaceState(null, '', '?r=' + r.game.code);
  openOnline(r.game);
}
async function joinFlow(code) {
  if (!window.Arcade || !Arcade.enabled) { toast('Online-Spiele sind gerade nicht verfügbar.'); return menu(); }
  await new Promise(res => Arcade.onAuth(() => res()));
  if (!Arcade.user()) { menu(); return needLogin(() => joinFlow(code)); }
  screen('<div class="le-box le-glass"><p class="le-hint">Verbinde mit Raum ' + esc(code) + ' …</p></div>');
  const r = await Online.join(code, prefs.token);
  if (!r.ok) { toast(r.err); return toMenu(); }
  history.replaceState(null, '', '?r=' + r.game.code);
  openOnline(r.game);
}
function openOnline(g) {
  mode = 'online'; game = g; queue.length = 0; busy = false;
  Online.listen(g.id, upd => receive(upd), st => { if (st === 'reconnect') refresh(); });
  if (g.status === 'lobby') lobby(); else startOnlineGame(g);
}
async function refresh() { if (!game) return; const r = await Online.get(game.id); if (r.ok) receive(r.game); }
function receive(g) {
  if (!game || g.id !== game.id || g.ver < game.ver) return;
  const wasLobby = game.status === 'lobby', fresh = g.ver > game.ver;
  game = g;
  if (g.status === 'lobby') { if ($('screen').hidden === false) lobby(); return; }
  if (wasLobby || !state) return startOnlineGame(g);
  me = g.me;
  if (fresh) push(g.state); else if (!busy) render();
}
async function startOnlineGame(g) {
  await gate();
  hideScreen(); game = g; me = g.me; state = g.state; queue.length = 0;
  enterGame(false);
}
function lobby() {
  const g = game, seats = g.seats || [], host = g.isHost, taken = seats.map(x => x.token);
  const mine = seats.find(x => x.me) || {};
  const s = screen(`<div class="le-box le-glass wide">
    <h2>Warteraum</h2>
    <div class="le-code">${esc(g.code)}</div>
    <div class="le-row"><button class="le-btn alt" id="lCopy">Einladungslink kopieren</button>${navigator.share ? '<button class="le-btn alt" id="lShare">Teilen</button>' : ''}</div>
    <h3>Spieler (${seats.length}/6)</h3>
    <div class="le-seats">${seats.map((x, i) => `<div class="le-seat">${tokImg(x.token)}<b>${esc(x.name)}${x.bot ? ' · Bot ' + LEVEL_NAMES[x.bot] : ''}${i === 0 ? ' · Gastgeber' : ''}</b>${host && x.bot ? `<button data-rm="${i}" aria-label="Bot entfernen">✕</button>` : ''}</div>`).join('')}</div>
    ${host ? `<div class="le-row" style="margin-top:8px">${Object.entries(LEVEL_NAMES).map(([k, n]) => `<button class="le-btn alt" data-bot="${k}" ${seats.length >= 6 ? 'disabled' : ''}>+ Bot ${n}</button>`).join('')}</div>` : ''}
    <h3>Stadt</h3>${editionGrid(g.edition || 'lux', !host)}
    <h3>Deine Figur</h3>${tokenGrid(mine.token, taken)}
    ${host ? `<h3>Spieldauer</h3><div class="le-seg" id="lRounds">${[[10, '10'], [20, '20'], [30, '30'], [0, 'Ohne Limit']].map(([v, l]) => `<button data-v="${v}" class="${(g.rounds ?? 20) === v ? 'on' : ''}">${l}${v ? ' Runden' : ''}</button>`).join('')}</div>` : ''}
    <div class="le-row" style="margin-top:16px"><button class="le-btn alt" id="lLeave">Verlassen</button>${host ? `<button class="le-btn" id="lStart" ${seats.length < 2 ? 'disabled' : ''}>Spiel starten</button>` : '<button class="le-btn" disabled>Warte auf den Gastgeber …</button>'}</div>
    <p class="le-hint">Freunde öffnen den Link oder geben den Code unter „Mit Code beitreten“ ein.</p>
  </div>`);
  const link = inviteLink();
  s.querySelector('#lCopy').onclick = copyInvite;
  const sh = s.querySelector('#lShare'); if (sh) sh.onclick = () => navigator.share({ title: 'Lux Estate', text: 'Spiel mit mir Lux Estate auf lux.arcade – Raum ' + g.code, url: link }).catch(() => {});
  s.querySelectorAll('[data-tok]').forEach(b => b.onclick = async () => { prefs.token = b.dataset.tok; savePrefs(); const r = await Online.lobby(game, { op: 'token', token: b.dataset.tok }); if (!r.ok) toast(r.err); else receive(r.game); });
  s.querySelectorAll('[data-ed]').forEach(b => b.onclick = async () => { const r = await Online.lobby(game, { op: 'edition', edition: b.dataset.ed }); if (!r.ok) toast(r.err); else { scene.setEdition(r.game.edition); receive(r.game); } });
  scene.setEdition(g.edition || 'lux');
  s.querySelectorAll('[data-bot]').forEach(b => b.onclick = async () => { const r = await Online.lobby(game, { op: 'addbot', level: b.dataset.bot }); if (!r.ok) toast(r.err); else receive(r.game); });
  s.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { const r = await Online.lobby(game, { op: 'rmbot', seat: +b.dataset.rm }); if (!r.ok) toast(r.err); else receive(r.game); });
  s.querySelectorAll('#lRounds button').forEach(b => b.onclick = async () => { const r = await Online.lobby(game, { op: 'rounds', rounds: +b.dataset.v }); if (!r.ok) toast(r.err); else receive(r.game); });
  s.querySelector('#lLeave').onclick = async () => { await Online.leave(game); toMenu(); };
  const st = s.querySelector('#lStart'); if (st) st.onclick = async () => { st.disabled = true; const r = await Online.start(game); if (!r.ok) { toast(r.err); st.disabled = false; } else receive(r.game); };
}

/* ---------- Oberfläche ---------- */
function myDecision() { return state && R.actor(state) === me && !state.players[me].out && state.phase !== 'over'; }
function render() {
  if (!state) return;
  const st = state, cur = st.players[st.cur];
  $('round').textContent = st.maxRounds ? `Runde ${st.round}/${st.maxRounds}` : `Runde ${st.round}`;
  $('players').innerHTML = st.players.map((p, i) => `<div class="le-player${i === st.cur && st.phase !== 'over' ? ' on' : ''}${p.out ? ' out' : ''}" style="--c:${p.color}" data-p="${i}">${tokImg(p.token)}<div><b>${esc(p.bot ? p.name.replace(/\s*\([^)]*\)\s*$/, '') : p.name)}${i === me && mode && p.name !== 'Du' ? ' (du)' : ''}</b><span>${p.out ? 'bankrott' : fmt(p.cash)}${p.bot ? '<i class="bot">' + esc(LEVEL_NAMES[p.bot] || 'Bot') + '</i>' : ''}</span></div></div>`).join('');
  /* Am Zug */
  const act = R.actor(st), actorP = st.players[act];
  $('turn').innerHTML = st.phase === 'over' ? `<div><h3>Spiel beendet</h3><p>${esc(st.players[st.winner].name)} gewinnt</p></div>` :
    `${tokImg(actorP.token, 'le-av')}<div><h3>${act === me ? 'Du bist dran' : esc(actorP.name)}</h3><p>${phaseText(st, act)}</p></div>`;
  $('turn').querySelector('img') && ($('turn').querySelector('img').style.borderColor = actorP ? actorP.color : '');
  /* Aktionen in der Seitenspalte */
  const A = $('actions'); A.innerHTML = '';
  if (myDecision() && !busy) {
    const L = R.legal(st, me), has = a => L.some(x => x.a === a);
    if (st.phase === 'roll' && st.players[me].jail) {
      if (has('payjail')) A.append(btn(`Freikaufen <small>${fmt(R.JAIL_FINE)}</small>`, () => doAct(me, { a: 'payjail' }), 'alt'));
      if (has('usefree')) A.append(btn('Freikarte nutzen', () => doAct(me, { a: 'usefree' }), 'alt'));
    }
    if (st.phase === 'buy') A.append(btn('Kaufen oder versteigern …', () => sheet('buy')));
    if (st.phase === 'auction') A.append(btn('Zur Versteigerung', () => sheet('auction')));
    if (st.phase === 'debt') A.append(btn('Schulden begleichen …', () => sheet('debt'), 'red'));
    if (st.trade) A.append(btn('Angebot ansehen', () => sheet('offer')));
    if (has('offer')) A.append(btn('Handel anbieten', () => sheet('trade'), 'alt'));
  }
  /* Verlauf */
  $('feed').innerHTML = st.log.slice(-14).map(l => `<div>${esc(l)}</div>`).join('');
  $('feed').scrollTop = 1e6;
  /* Handkarten */
  const mine = B.filter(t => st.own[t.i] === me);
  $('cards').innerHTML = mine.map(t => `<button class="le-pc${st.mort[t.i] ? ' mort' : ''}" data-t="${t.i}" style="--c:${t.type === 'prop' ? R.COLORS[t.g] : t.type === 'jet' ? '#3a3a40' : '#5a4a20'}"><div class="band">${t.type === 'prop' ? R.GROUP_NAMES[t.g].toUpperCase() : t.type === 'jet' ? stn().slice(0, 10) : 'VERSORGER'}</div><b>${esc(nm(t.i))}</b><div class="lv">${st.lv[t.i] === 5 ? '🏨' : '⌂'.repeat(st.lv[t.i])}</div><div class="pr">${fmt(t.price)}</div></button>`).join('')
    + (st.players[me] && st.players[me].free ? `<div class="le-pc free"><div class="band" style="background:#2a2213">KARTE</div><b>Gefängnis-Freikarte${st.players[me].free > 1 ? ' ×' + st.players[me].free : ''}</b><div class="pr">Einmal frei</div></div>` : '');
  $('cards').querySelectorAll('[data-t]').forEach(b => b.onclick = () => openTile(+b.dataset.t));
  /* Hauptknopf */
  mainButton();
  /* offene Entscheidungs-Blätter automatisch öffnen */
  if (!busy && myDecision()) {
    const want = st.trade ? 'offer' : st.phase === 'buy' ? 'buy' : st.phase === 'auction' ? 'auction' : st.phase === 'debt' ? 'debt' : null;
    if (want && sheetKind !== want && !(sheetKind === 'tile' && (st.phase === 'debt' || st.phase === 'buy'))) sheet(want);
    else if (sheetKind && ['buy', 'auction', 'debt', 'offer'].includes(sheetKind)) sheet(sheetKind, true);
  } else if (sheetKind && ['buy', 'auction', 'debt', 'offer'].includes(sheetKind)) closeSheet();
  if (sheetKind === 'tile' && selTile >= 0) sheet('tile', true);
}
function phaseText(st, p) {
  const pl = st.players[p];
  if (st.trade) return 'prüft ein Handelsangebot';
  switch (st.phase) {
    case 'roll': return pl.jail ? 'sitzt im Gefängnis' : (st.dbl ? 'darf nach einem Pasch nochmal würfeln' : 'würfelt');
    case 'buy': return 'überlegt, ' + nm(pl.pos) + ' zu kaufen';
    case 'auction': return 'Versteigerung: ' + nm(st.auction.t) + (st.auction.lead >= 0 ? ' · ' + fmt(st.auction.bid) : '');
    case 'debt': return 'muss ' + fmt(st.debt.amount) + ' aufbringen';
    case 'end': return 'beendet den Zug';
  }
  return '';
}
function btn(html, fn, cls) { const b = document.createElement('button'); b.className = 'le-btn ' + (cls || ''); b.innerHTML = html; b.onclick = fn; return b; }
function mainButton() {
  const b = $('bMain'), st = state; let label = 'Würfeln', sub = '', on = false, pulse = false;
  if (st.phase === 'over') { label = 'Ergebnis'; on = true; b.onclick = gameOver; }
  else if (busy) { label = 'Einen Moment …'; }
  else if (!myDecision()) { const a = st.players[R.actor(st)]; label = a.bot ? a.name.split(' ')[0] + ' spielt' : esc(a.name) + ' ist dran'; sub = phaseText(st, R.actor(st)); }
  else {
    on = true; pulse = true;
    switch (st.phase) {
      case 'roll': label = st.players[me].jail ? 'Auf Pasch würfeln' : 'Würfeln'; sub = st.dbl ? 'Pasch! Noch einmal' : st.players[me].jail ? `Versuch ${st.players[me].jail} von 3` : 'Du bist am Zug'; break;
      case 'end': label = 'Zug beenden'; sub = 'Vorher bauen oder handeln?'; pulse = false; break;
      case 'buy': label = 'Kaufen?'; sub = nm(st.players[me].pos); break;
      case 'auction': label = 'Bieten'; sub = 'Versteigerung läuft'; break;
      case 'debt': label = 'Schulden'; sub = fmt(st.debt.amount) + ' offen'; break;
    }
    if (st.trade) { label = 'Angebot'; sub = 'von ' + st.players[st.trade.from].name; }
    b.onclick = mainAction;
  }
  b.disabled = !on; b.classList.toggle('pulse', pulse);
  b.querySelector('b').textContent = label; b.querySelector('small').textContent = sub;
}
function mainAction() {
  if (!state) return;
  if (state.phase === 'over') return gameOver();
  if (busy || !myDecision()) return;
  if (state.trade) return sheet('offer');
  if (state.phase === 'roll') { closeSheet(); return doAct(me, { a: 'roll' }); }
  if (state.phase === 'end') { closeSheet(); return doAct(me, { a: 'end' }); }
  sheet(state.phase === 'buy' ? 'buy' : state.phase === 'auction' ? 'auction' : 'debt');
}

/* ---------- Blätter ---------- */
function closeSheet() { $('sheetWrap').hidden = true; $('sheet').innerHTML = ''; sheetKind = null; selTile = -1; scene.select(-1); }
function deed(t, st) {
  const b = B[t], col = b.type === 'prop' ? R.COLORS[b.g] : b.type === 'jet' ? '#34343a' : '#6b5426';
  let rows = '';
  if (b.type === 'prop') rows = ['Miete unbebaut', 'Mit ganzer Farbgruppe', '1 Haus', '2 Häuser', '3 Häuser', '4 Häuser', 'Hotel'].map((l, k) => { const v = k === 0 ? b.rents[0] : k === 1 ? b.rents[0] * 2 : b.rents[k - 1]; const now = st && st.own[t] >= 0 && (k >= 2 ? st.lv[t] === k - 1 : st.lv[t] === 0 && (k === 1) === R.ownsAll(st, st.own[t], b.g)); return `<tr class="${now ? 'now' : ''}"><td>${l}</td><td>${fmt(v)}</td></tr>`; }).join('') + `<tr><td>Haus / Hotel bauen</td><td>${fmt(b.house)}</td></tr>`;
  else if (b.type === 'jet') rows = [1, 2, 3, 4].map(n => `<tr><td>${n} ${R.edition(st).station[n > 1 ? 1 : 0]}</td><td>${fmt(250 * Math.pow(2, n - 1))}</td></tr>`).join('');
  else if (b.type === 'util') rows = '<tr><td>Ein Versorger</td><td>40 × Augenzahl</td></tr><tr><td>Beide Versorger</td><td>100 × Augenzahl</td></tr>';
  if (R.BUYABLE(t)) rows += `<tr><td>Hypothek</td><td>${fmt(R.mortValue(t))}</td></tr>`;
  return `<div class="le-deed" style="--c:${col}"><div class="hd"><small>${b.type === 'prop' ? R.GROUP_NAMES[b.g].toUpperCase() : b.type === 'jet' ? stn() : b.type === 'util' ? 'VERSORGER' : ''}</small><b>${esc(nm(t))}</b></div>${rows ? '<table>' + rows + '</table>' : ''}</div>`;
}
function openTile(t) { selTile = t; scene.select(t); sheet('tile'); }
function sheet(kind, refresh) {
  if (!state && !['rules', 'settings', 'menu'].includes(kind)) return;
  const S = $('sheet'), st = state;
  sheetKind = kind; $('sheetWrap').hidden = false;
  const x = '<button class="x" aria-label="Schließen" data-close>×</button>';
  let h = '';
  const L = st && myDecision() ? R.legal(st, me) : [];
  const has = (a, t) => L.some(v => v.a === a && (t === undefined || v.t === t));
  switch (kind) {
    case 'buy': {
      const t = st.players[me].pos, b = B[t];
      h = `<h2><small>DU BIST GELANDET AUF</small>${esc(nm(t))}</h2>${deed(t, st)}<div class="le-kv"><span>Preis</span><span>${fmt(b.price)}</span><span>Dein Guthaben</span><span>${fmt(st.players[me].cash)}</span></div>
        <div class="stack"><button class="le-btn" data-a="buy" ${has('buy') ? '' : 'disabled'}>Kaufen für ${fmt(b.price)}</button><button class="le-btn alt" data-a="decline">Nicht kaufen – versteigern</button>
        ${!has('buy') ? '<p class="le-hint">Nicht genug Geld. Du kannst über deine Karten Hypotheken aufnehmen oder Häuser verkaufen.</p>' : ''}</div>`;
      break;
    }
    case 'auction': {
      const au = st.auction; if (!au) return closeSheet();
      const lead = au.lead >= 0 ? st.players[au.lead].name : 'noch niemand', cash = st.players[me].cash, mine = R.actor(st) === me;
      const steps = [10, 50, 100, 500].map(d => au.bid + d).filter(v => v <= cash);
      h = `<h2><small>VERSTEIGERUNG</small>${esc(nm(au.t))}</h2>${deed(au.t, st)}<div class="le-bid">${au.lead >= 0 ? fmt(au.bid) : '–'}<small>Höchstgebot: ${esc(lead)} · Listenpreis ${fmt(B[au.t].price)}</small></div>
        ${mine ? `<div class="le-row" style="margin-top:14px">${steps.map(v => `<button class="le-btn alt" data-bid="${v}">${fmt(v)}</button>`).join('')}</div>
        <div class="le-row" style="margin-top:8px"><input class="le-input" id="bidIn" type="number" inputmode="numeric" min="${au.bid + 10}" max="${cash}" step="10" placeholder="Eigenes Gebot"><button class="le-btn" id="bidGo">Bieten</button></div>
        <div class="stack"><button class="le-btn alt" data-a="pass">Passen</button></div>` : `<p class="le-hint">${esc(st.players[R.actor(st)].name)} ist mit Bieten dran …</p>`}`;
      break;
    }
    case 'debt': {
      const d = st.debt; if (!d) return closeSheet();
      h = `<h2><small>ZAHLUNG FÄLLIG</small>${fmt(d.amount)}</h2><p>an ${d.to === -1 || d.to === 'all' ? 'die Bank' : esc(st.players[d.to].name)}. Du hast ${fmt(st.players[me].cash)}. Nimm Hypotheken auf oder verkaufe Gebäude über deine Karten unten.</p>
        <div class="le-kv"><span>Höchstens verfügbar</span><span>${fmt(R.liquid(st, me))}</span></div>
        <div class="stack">${L.filter(v => v.a === 'mortgage' || v.a === 'sell').slice(0, 8).map(v => `<button class="le-btn alt" data-a="${v.a}" data-t="${v.t}">${v.a === 'mortgage' ? 'Hypothek' : 'Gebäude verkaufen'}: ${esc(nm(v.t))} <small>+${fmt(v.a === 'mortgage' ? R.mortValue(v.t) : B[v.t].house / 2)}</small></button>`).join('')}
        <button class="le-btn" data-a="paydebt" ${has('paydebt') ? '' : 'disabled'}>Bezahlen</button><button class="le-btn red" data-a="bankrupt">Bankrott erklären</button></div>`;
      break;
    }
    case 'offer': {
      const tr = st.trade; if (!tr) return closeSheet();
      const from = st.players[tr.from], mine = tr.to === me;
      const li = (ts, cash) => (ts.map(t => `<div class="le-chk"><i style="--c:${B[t].type === 'prop' ? R.COLORS[B[t].g] : '#555'}"></i>${esc(nm(t))}<span>${fmt(B[t].price)}</span></div>`).join('') + (cash ? `<div class="le-chk"><i style="--c:var(--gold)"></i>Geld<span>${fmt(cash)}</span></div>` : '')) || '<p class="le-hint">nichts</p>';
      h = `<h2><small>HANDELSANGEBOT</small>${mine ? esc(from.name) + ' bietet dir' : 'Angebot an ' + esc(st.players[tr.to].name)}</h2>
        <h3 class="le-lbl">${mine ? 'DU BEKOMMST' : 'ER/SIE BEKOMMT'}</h3><div class="le-list">${li(tr.give, tr.cashGive)}</div>
        <h3 class="le-lbl">${mine ? 'DU GIBST' : 'DAFÜR'}</h3><div class="le-list">${li(tr.get, tr.cashGet)}</div>
        ${mine ? '<div class="le-row" style="margin-top:16px"><button class="le-btn alt" data-a="reject">Ablehnen</button><button class="le-btn" data-a="accept">Annehmen</button></div>' : '<p class="le-hint">Warte auf die Antwort …</p>'}`;
      break;
    }
    case 'tile': {
      const t = selTile; if (t < 0) return closeSheet();
      const b = B[t], o = st.own[t];
      const info = R.BUYABLE(t) ? `<div class="le-kv"><span>Besitzer</span><span>${o >= 0 ? esc(st.players[o].name) : 'Bank (frei)'}</span><span>Kaufpreis</span><span>${fmt(b.price)}</span>${st.mort[t] ? '<span>Status</span><span>mit Hypothek belastet</span>' : ''}${o >= 0 && !st.mort[t] && b.type !== 'util' ? `<span>Aktuelle Miete</span><span>${fmt(R.rentOf(st, t, 7))}</span>` : ''}</div>` : `<p>${TILE_HELP[b.type] || ''}</p>`;
      const acts = [];
      if (has('build', t)) acts.push(`<button class="le-btn" data-a="build" data-t="${t}">${st.lv[t] === 4 ? 'Hotel' : 'Haus'} bauen <small>${fmt(b.house)}</small></button>`);
      if (has('sell', t)) acts.push(`<button class="le-btn alt" data-a="sell" data-t="${t}">Gebäude verkaufen <small>+${fmt(b.house / 2)}</small></button>`);
      if (has('mortgage', t)) acts.push(`<button class="le-btn alt" data-a="mortgage" data-t="${t}">Hypothek aufnehmen <small>+${fmt(R.mortValue(t))}</small></button>`);
      if (has('unmortgage', t)) acts.push(`<button class="le-btn alt" data-a="unmortgage" data-t="${t}">Hypothek ablösen <small>${fmt(R.unmortCost(t))}</small></button>`);
      const why = o === me && b.type === 'prop' && !acts.length && myDecision() ? (!R.ownsAll(st, me, b.g) ? 'Zum Bauen brauchst du alle Felder der Farbgruppe.' : st.lv[t] >= 5 ? 'Hier steht schon ein Hotel.' : 'Baue gleichmäßig und halte genug Geld bereit.') : o === me && !myDecision() ? 'Bauen und Hypotheken gehen in deinem Zug.' : '';
      h = `${x}<h2><small>FELD ${t}</small>${esc(nm(t))}</h2>${R.BUYABLE(t) ? deed(t, st) : ''}${info}<div class="stack">${acts.join('')}${why ? `<p class="le-hint">${why}</p>` : ''}</div>`;
      break;
    }
    case 'trade': {
      if (!st) return closeSheet();
      const others = st.players.map((p, i) => i).filter(i => i !== me && !st.players[i].out);
      if (!myDecision() || !L.some(v => v.a === 'offer') || !others.length) { h = `${x}<h2>Handel</h2><p>Handeln kannst du in deinem Zug, bevor oder nachdem du gewürfelt hast.</p>`; break; }
      const to = S.dataset.to !== undefined && others.includes(+S.dataset.to) ? +S.dataset.to : others[0];
      const ok = (t, o) => st.own[t] === o && !(B[t].type === 'prop' && R.GROUPS[B[t].g].some(y => st.lv[y] > 0));
      const list = (o, name) => B.filter(t => R.BUYABLE(t.i) && ok(t.i, o)).map(t => `<label class="le-chk"><input type="checkbox" name="${name}" value="${t.i}"><i style="--c:${t.type === 'prop' ? R.COLORS[t.g] : '#555'}"></i>${esc(nm(t.i))}<span>${fmt(t.price)}${st.mort[t.i] ? ' · H' : ''}</span></label>`).join('') || '<p class="le-hint">keine handelbaren Felder</p>';
      h = `${x}<h2><small>HANDEL ANBIETEN</small>Mit wem?</h2><div class="le-seg" id="trTo">${others.map(i => `<button data-to="${i}" class="${i === to ? 'on' : ''}">${esc(st.players[i].name.split(' ')[0])}</button>`).join('')}</div>
        <h3 class="le-lbl gap">DU GIBST</h3><div class="le-list">${list(me, 'give')}</div><input class="le-input" id="trCG" type="number" inputmode="numeric" min="0" step="50" placeholder="+ Geld (max. ${fmt(st.players[me].cash)})" style="margin-top:6px">
        <h3 class="le-lbl gap">DU BEKOMMST</h3><div class="le-list">${list(to, 'get')}</div><input class="le-input" id="trCR" type="number" inputmode="numeric" min="0" step="50" placeholder="+ Geld (max. ${fmt(st.players[to].cash)})" style="margin-top:6px">
        <div class="stack"><button class="le-btn" id="trGo">Angebot senden</button></div>`;
      S.dataset.to = to;
      break;
    }
    case 'log': h = `${x}<h2>Spielverlauf</h2><div class="le-log">${st ? st.log.slice().reverse().map(l => `<div>${esc(l)}</div>`).join('') : '<p>Noch kein Spiel.</p>'}</div>`; break;
    case 'friends': {
      h = `${x}<h2>Mit Freunden spielen</h2>` + (mode === 'online' && game ? `<p>Dein Raum-Code:</p><div class="le-code">${esc(game.code)}</div><div class="stack"><button class="le-btn" id="fCopy">Einladungslink kopieren</button></div><p class="le-hint">Wer später kommt, kann nicht mehr einsteigen – laufende Spiele haben feste Plätze.</p>`
        : `<p>Erstelle einen Online-Raum und schick deinen Freunden den Link. Ihr spielt gleichzeitig in Echtzeit, auch mit zusätzlichen Bots.</p><div class="stack"><button class="le-btn" id="fNew">Online-Raum erstellen</button><button class="le-btn alt" id="fJoin">Mit Code beitreten</button></div>${mode === 'local' ? '<p class="le-hint">Dein Bot-Spiel bleibt gespeichert und du kannst es später fortsetzen.</p>' : ''}`);
      break;
    }
    case 'settings': h = `${x}<h2>Einstellungen</h2>
      <h3 class="le-lbl">GRAFIK</h3><div class="le-seg" id="qSeg">${['Sparsam', 'Ausgewogen', 'Hoch'].map((n, q) => `<button data-q="${q}" class="${scene.quality === q ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="le-hint" style="text-align:left">„Sparsam“ schaltet Schatten und Partikel ab – ideal für ältere Handys und lange Akkulaufzeit.</p>
      <div class="stack">
        <label class="le-chk"><input type="checkbox" id="oSound" ${prefs.sound ? 'checked' : ''}>Ton</label>
        <label class="le-chk"><input type="checkbox" id="oRot" ${prefs.rotate ? 'checked' : ''}>Kamera mit Wischen drehen und zoomen</label>
        <label class="le-chk"><input type="checkbox" id="oFast" ${prefs.fast ? 'checked' : ''}>Bots spielen schneller</label>
        <button class="le-btn alt" id="oCam">Kamera zurücksetzen</button>
      </div>`; break;
    case 'rules': h = `${x}<h2>Spielregeln</h2><div class="le-rules">${RULES}</div>`; break;
    case 'leave': h = `${x}<h2>Spiel verlassen?</h2><p>${mode === 'local' ? 'Dein Spiel wird gespeichert. Du kannst es im Menü fortsetzen.' : mode === 'online' ? 'Du kannst über den Link oder „Deine laufenden Online-Spiele“ jederzeit zurückkehren. Gibst du auf, übernimmt die Bank deine Felder.' : ''}</p>
      <div class="stack"><button class="le-btn" id="lvMenu">Zum Menü</button>${mode === 'online' && state && state.phase !== 'over' && !state.players[me].out ? '<button class="le-btn red" id="lvResign">Aufgeben</button>' : ''}${mode === 'local' ? '<button class="le-btn red" id="lvNew">Spiel beenden und löschen</button>' : ''}</div>`; break;
    case 'menu': h = `${x}<h2>Menü</h2><div class="stack">
      ${myDecision() && L.some(v => v.a === 'offer') ? '<button class="le-btn alt" data-go="trade">Handel anbieten</button>' : ''}
      <button class="le-btn alt" data-go="friends">Freunde einladen</button><button class="le-btn alt" data-go="log">Spielverlauf</button><button class="le-btn alt" data-go="rules">Spielregeln</button><button class="le-btn alt" data-go="settings">Einstellungen</button><button class="le-btn alt" data-go="leave">Spiel verlassen</button></div>`; break;
    case 'over': {
      const rank = st.players.map((p, i) => ({ p, i, w: p.out ? -1 : R.worth(st, i) })).sort((a, b) => (b.i === st.winner) - (a.i === st.winner) || b.w - a.w);
      h = `<h2><small>SPIEL BEENDET</small>${st.winner === me ? 'Du gewinnst!' : esc(st.players[st.winner].name) + ' gewinnt'}</h2>
        <p class="le-hint">Rangliste nach Vermögen: Geld + Grundstücke + Gebäude.</p><div class="le-over-rank">${rank.map((r, k) => `<div>${k + 1}. ${tokImg(r.p.token, 'le-av')}<b>${esc(r.p.name)}</b><span>${r.w < 0 ? 'bankrott' : fmt(r.w)}</span></div>`).join('')}</div>
        <div class="stack">${mode === 'local' ? '<button class="le-btn" id="ovAgain">Neues Spiel</button>' : ''}<button class="le-btn alt" id="ovMenu">Zum Menü</button><button class="le-btn alt" data-close>Brett ansehen</button></div>`;
      break;
    }
  }
  S.innerHTML = h;
  S.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet);
  S.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const a = { a: b.dataset.a }; if (b.dataset.t !== undefined) a.t = +b.dataset.t; if (['buy', 'decline', 'pass', 'accept', 'reject', 'paydebt', 'bankrupt'].includes(a.a) || kind !== 'tile') { if (a.a === 'bankrupt' && !confirm('Wirklich Bankrott erklären? Du scheidest aus.')) return; if (kind !== 'debt' && kind !== 'tile') closeSheet(); } doAct(me, a); });
  S.querySelectorAll('[data-bid]').forEach(b => b.onclick = () => doAct(me, { a: 'bid', v: +b.dataset.bid }));
  const bg = S.querySelector('#bidGo'); if (bg) bg.onclick = () => { const v = Math.round(+S.querySelector('#bidIn').value); if (!(v > st.auction.bid)) return toast('Dein Gebot muss höher sein als ' + fmt(st.auction.bid) + '.'); if (v > st.players[me].cash) return toast('So viel Geld hast du nicht.'); doAct(me, { a: 'bid', v }); };
  S.querySelectorAll('[data-go]').forEach(b => b.onclick = () => sheet(b.dataset.go));
  S.querySelectorAll('#trTo [data-to]').forEach(b => b.onclick = () => { S.dataset.to = b.dataset.to; sheet('trade'); });
  const tg = S.querySelector('#trGo'); if (tg) tg.onclick = () => {
    const pick = n => [...S.querySelectorAll(`input[name=${n}]:checked`)].map(i => +i.value);
    const a = { a: 'offer', to: +S.dataset.to, give: pick('give'), get: pick('get'), cashGive: Math.max(0, Math.round(+S.querySelector('#trCG').value || 0)), cashGet: Math.max(0, Math.round(+S.querySelector('#trCR').value || 0)) };
    if (!a.give.length && !a.get.length && !a.cashGive && !a.cashGet) return toast('Wähle mindestens ein Feld oder einen Betrag.');
    closeSheet(); doAct(me, a);
  };
  const fc = S.querySelector('#fCopy'); if (fc) fc.onclick = copyInvite;
  const fn = S.querySelector('#fNew'); if (fn) fn.onclick = () => { closeSheet(); needLogin(createRoom); };
  const fj = S.querySelector('#fJoin'); if (fj) fj.onclick = () => { closeSheet(); needLogin(askCode); };
  S.querySelectorAll('#qSeg [data-q]').forEach(b => b.onclick = () => { scene.setQuality(+b.dataset.q); prefs.quality = +b.dataset.q; savePrefs(); sheet('settings'); toast('Grafik geändert. Für die volle Wirkung die Seite neu laden.'); });
  const os = S.querySelector('#oSound'); if (os) os.onchange = () => { prefs.sound = os.checked; savePrefs(); scene.setMuted(!prefs.sound); $('bSound').classList.toggle('off', !prefs.sound); };
  const orr = S.querySelector('#oRot'); if (orr) orr.onchange = () => { prefs.rotate = orr.checked; savePrefs(); scene.setRotate(prefs.rotate); };
  const of = S.querySelector('#oFast'); if (of) of.onchange = () => { prefs.fast = of.checked; savePrefs(); };
  const oc = S.querySelector('#oCam'); if (oc) oc.onclick = () => { scene.resetCamera(); closeSheet(); };
  const lm = S.querySelector('#lvMenu'); if (lm) lm.onclick = () => { closeSheet(); toMenu(); };
  const lr = S.querySelector('#lvResign'); if (lr) lr.onclick = async () => { if (!confirm('Wirklich aufgeben?')) return; const r = await Online.resign(game); closeSheet(); if (!r.ok) toast(r.err); else receive(r.game); };
  const ln = S.querySelector('#lvNew'); if (ln) ln.onclick = () => { localStorage.removeItem(SAVE); closeSheet(); menu(); };
  const oa = S.querySelector('#ovAgain'); if (oa) oa.onclick = () => { closeSheet(); setupBots(); };
  const om = S.querySelector('#ovMenu'); if (om) om.onclick = () => { closeSheet(); toMenu(); };
  if (!refresh) S.scrollTop = 0;
}
function confirmLeave() { if (mode) sheet('leave'); else menu(); }
function toMenu() { history.replaceState(null, '', location.pathname); menu(); }
const inviteLink = () => location.origin + location.pathname + '?r=' + game.code;
function copyInvite() { const link = inviteLink(); if (!navigator.clipboard) return toast(link); navigator.clipboard.writeText(link).then(() => toast('Link kopiert.'), () => toast(link)); }

const TILE_HELP = {
  start: 'Jedes Mal, wenn du über Start ziehst oder darauf landest, bekommst du 2.000 L.',
  jail: 'Wer nur zu Besuch ist, steht hier ganz normal. Wer im Gefängnis sitzt, kommt mit einem Pasch, 500 L oder einer Freikarte heraus. Nach drei Versuchen muss man zahlen.',
  lounge: 'Die VIP-Lounge: Hier passiert nichts. Genieße die Pause.',
  gotojail: 'Wer hier landet, muss sofort ins Gefängnis – ohne über Start zu ziehen.',
  fortune: 'Ziehe eine Fortuna-Karte: Reisen, Glück oder Pech.',
  vault: 'Ziehe eine Tresor-Karte: Geldgeschenke, Gebühren und Überraschungen.',
  tax: 'Hier wird eine Abgabe an die Bank fällig.'
};
const RULES = `<p>Alle starten mit ${fmt(R.START_CASH)} auf dem Startfeld. Wer an der Reihe ist, würfelt mit zwei Würfeln und zieht entsprechend viele Felder im Uhrzeigersinn.</p>
<h3>Grundstücke</h3><p>Landest du auf einem freien Grundstück, Bahnhof, Flughafen (bzw. Jet-Terminal) oder Versorger, darfst du es zum Listenpreis kaufen. Willst du nicht, wird es sofort versteigert – alle dürfen mitbieten, auch du.</p>
<h3>Miete</h3><p>Wer auf einem fremden Feld landet, zahlt Miete. Gehört dir eine ganze Farbgruppe, verdoppelt sich die Miete auf unbebauten Feldern. Verkehrsfelder werden mit jedem weiteren teurer, Versorger kosten ein Vielfaches der Augenzahl.</p>
<h3>Häuser und Hotels</h3><p>Mit einer kompletten Farbgruppe kannst du in deinem Zug Häuser bauen – gleichmäßig verteilt, bis zu vier pro Feld, danach ein Hotel. Gebäude erhöhen die Miete stark. Verkaufen bringt die Hälfte der Baukosten zurück.</p>
<h3>Hypotheken</h3><p>Unbebaute Felder kannst du mit einer Hypothek belasten und bekommst den halben Kaufpreis. Solange die Hypothek läuft, gibt es dort keine Miete. Ablösen kostet 10 % Zinsen.</p>
<h3>Pasch und Gefängnis</h3><p>Ein Pasch erlaubt einen weiteren Wurf. Wer dreimal hintereinander einen Pasch würfelt, auf „Ab ins Gefängnis“ landet oder eine entsprechende Karte zieht, muss ins Gefängnis. Heraus kommst du mit einem Pasch, mit ${fmt(R.JAIL_FINE)} oder mit einer Freikarte.</p>
<h3>Karten</h3><p>Fortuna- und Tresor-Felder lösen eine Karte aus – von Dividenden bis zur Renovierung deiner Gebäude.</p>
<h3>Handel</h3><p>In deinem Zug kannst du anderen Spielern Felder und Geld anbieten. Bebaute Farbgruppen kann man nicht handeln.</p>
<h3>Bankrott und Sieg</h3><p>Kannst du eine Zahlung auch mit Hypotheken und Verkäufen nicht leisten, bist du bankrott und scheidest aus. Dein Besitz geht an den Gläubiger. Wer als Letzter übrig bleibt, gewinnt. Mit Rundenlimit gewinnt am Ende das größte Vermögen.</p>`;

/* ---------- Effekte in der Oberfläche ---------- */
let cardTimer = null;
function showCard(deck, text) {
  const el = $('cardPop'); el.innerHTML = `<h4>${deck === 'fortune' ? 'FORTUNA' : 'TRESOR'}</h4><h3>${deck === 'fortune' ? '?' : '◆'}</h3><p>${esc(text)}</p>`;
  el.style.borderColor = deck === 'fortune' ? '#b38cff' : '#5fd3a8'; el.hidden = false;
  clearTimeout(cardTimer); cardTimer = setTimeout(() => { el.hidden = true; }, prefs.fast ? 1600 : 2600);
  el.onclick = () => { el.hidden = true; };
}
function flashCash() { document.querySelectorAll('.le-player').forEach(p => { p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash'); }); }
let toastTimer = null;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3200); }

/* ---------- Spielende ---------- */
let reported = null;
function gameOver() {
  sheet('over');
  const key = (game ? game.id : 'local') + ':' + state.seq;
  if (reported === key) return; reported = key;
  const pl = state.players[me];
  if (!pl) return;
  const score = Math.max(0, Math.round((pl.out ? 0 : R.worth(state, me)) / 10) + (state.winner === me ? 1000 : 0));
  try { if (window.Arcade && Arcade.finish && score > 0) Arcade.finish('estate', score); } catch (e) {}
}
