/* Mehrspieler-Shell: Raumcode, Lobby, Host-Logik. Spiele registrieren sich mit MP.add({...}). Der Host rechnet, alle anderen schicken nur Aktionen. */
(() => {
'use strict';
const K = Kit, M = Mini, { T, R, O, C, btn } = M, ctx = K.ctx;
const MP = window.MP = { games: {}, add(g) { MP.games[g.id] = g; }, hot: (x, y, w, h, fn) => K.buttons.push({ x, y, w, h, action: fn }) };
M.over = () => false;
const BN = ['Ada', 'Max', 'Lia', 'Tom', 'Eva', 'Jan'];
let G, net = null, isHost = false, hostId = '', code = '', players = [], st = null, msg = '', inp = '', over = null, scored = false, botT = 0, joinAt = 0, joinT = 0, lastRecv = 0, hbT = 0, syncT = 0, ui = {}, netOk = true;
let pendingAct = null, myHand = null, myHandSeq = -1, roundStart = 0, hostGoneAt = 0, rematchAsked = false;
const me = { id: Net.id };
/* Quiz Royale Rejoin: stabiles Spieler-Token – 12 Zeichen in localStorage ('lux-quiz-token'),
   plus eine sitzungsgebundene Endung (sessionStorage), damit zwei Tabs desselben Browsers
   als zwei Spieler zählen, ein Reload im selben Tab aber denselben Spieler zurückbringt. */
const quizRand = n => { const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', out = []; while (out.length < n) { const b = crypto.getRandomValues(new Uint8Array(12)); for (const v of b) if (v < 248 && out.length < n) out.push(AB[v % 62]); } return out.join(''); };
const quizToken = () => {
  let base = ''; try { base = localStorage.getItem('lux-quiz-token') || ''; } catch (e) {}
  if (!/^[A-Za-z0-9]{12}$/.test(base)) { base = quizRand(12); try { localStorage.setItem('lux-quiz-token', base); } catch (e) {} }
  let tab = ''; try { tab = sessionStorage.getItem('lux-quiz-tab') || ''; } catch (e) {}
  if (!/^[A-Za-z0-9]{6}$/.test(tab)) { tab = quizRand(6); try { sessionStorage.setItem('lux-quiz-tab', tab); } catch (e) {} }
  return base + '-' + tab;
};
let roomMax = 0;
const isPro = () => { const u = window.Arcade && Arcade.user && Arcade.user(); return !!(u && u.pro); };
const maxP = () => roomMax || (isPro() && G.proMax ? G.proMax : G.max);
const pub = a => a.map(p => ({ id: p.id, name: p.name, bot: !!p.bot }));
const nameOf = id => (players.find(p => p.id === id) || { name: '?' }).name;
const myName = () => { const u = window.Arcade && Arcade.user && Arcade.user(); if (u && u.name) return (u.pro ? '(PRO) ' : '') + u.name.split(' ')[0].slice(0, 14); try { let n = localStorage.getItem('mp-name'); if (!n) { n = 'Spieler' + (10 + K.rnd(90)); localStorage.setItem('mp-name', n); } return n; } catch (e) { return 'Spieler'; } };
const send = o => { if (net) net.send(isHost ? Object.assign({ from: me.id }, o) : o); }; // Host-Nachrichten tragen die Absender-ID, Clients prüfen sie (siehe onMsg)
// Eingehende Daten sind unvertrauenswürdig (jeder im Kanal kann senden): Form, Länge und Größe prüfen
const okId = v => typeof v === 'string' && /^[a-z0-9]{1,16}$/.test(v);
const okPlayers = a => Array.isArray(a) && a.length >= 1 && a.length <= 12 && a.every(p => p && typeof p === 'object' && okId(p.id) && typeof p.name === 'string' && p.name.length <= 24 && typeof p.bot === 'boolean');
const okState = s => s && typeof s === 'object' && !Array.isArray(s) && JSON.stringify(s).length < 30000;
const CODE_LEN = 6, CODE_AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => { const out = []; while (out.length < CODE_LEN) { const b = crypto.getRandomValues(new Uint8Array(12)); for (const v of b) if (v < 240 && out.length < CODE_LEN) out.push(CODE_AB[v % 24]); } return out.join(''); }; // ohne Modulo-Verzerrung
const now = () => performance.now();
function closeNet() { if (net) { net.close(); net = null; } }
function openNet() { closeNet(); netOk = true; net = Net.open(code, onMsg, s => { if (s === 'error') { netOk = false; msg = 'Verbindung zum Server fehlgeschlagen'; } }); }
function leave(keepMsg) { if (net) { send({ t: 'bye', id: me.id }); closeNet(); } isHost = false; st = null; over = null; players = []; code = ''; inp = ''; pendingAct = null; myHand = null; myHandSeq = -1; if (!keepMsg) msg = ''; K.go('home'); }
/* Fairness: Clients bekommen nur den öffentlichen Stand (keine fremden Hände, keine Deck-Reihenfolge).
   Eigene Hände gehen als gezielte Nachricht an den jeweiligen Spieler (net.js filtert nach `to`). */
function publicState(s) {
  if (!s || typeof s !== 'object') return s;
  if (G && typeof G.public === 'function') return G.public(s);
  const p = Object.assign({}, s);
  if (Array.isArray(s.deck)) { p.deckN = s.deck.length; p.deck = []; }
  if (s.hands && typeof s.hands === 'object' && !Array.isArray(s.hands)) { const h = {}; for (const id of Object.keys(s.hands)) h[id] = Array.isArray(s.hands[id]) ? s.hands[id].length : s.hands[id]; p.hands = h; }
  return p;
}
function sendHands() {
  if (!st || !st.hands || typeof st.hands !== 'object') return;
  for (const p of players) { if (p.bot || p.id === me.id) continue; const h = st.hands[p.id]; if (Array.isArray(h)) send({ t: 'hand', to: p.id, seq: st.seq, hand: h.slice() }); }
}
function sendState() { if (!st) return; send({ t: 'state', s: publicState(st), players: pub(players) }); sendHands(); }
function mergeHand(s) {
  if (!s || myHand === null || myHandSeq !== s.seq) return s;
  if (!s.hands || typeof s.hands !== 'object') return s;
  const h = Object.assign({}, s.hands); h[me.id] = myHand.slice(); return Object.assign({}, s, { hands: h });
}
const okHand = h => Array.isArray(h) && h.length <= 150 && h.every(c => typeof c === 'string' && c.length >= 1 && c.length <= 4);
function bump() { if (!st) return; st.seq = (st.seq || 0) + 1; sendState(); checkOver(); }
function lobbyMsg() { send({ t: 'lobby', host: me.id, max: maxP(), players: pub(players) }); }
function checkOver() { const r = st && G.result(st); if (r && !over) { over = Object.assign({ at: now() + 600, startedAt: roundStart }, r); if (!scored) { scored = true; const winners = Array.isArray(r.winners) ? r.winners : (r.winner ? [{ id: r.winner, pts: r.pts }] : []); const mine = winners.find(w => w && w.id === me.id); if (mine && mine.pts > 0) { try { Arcade.finish(G.id, mine.pts); } catch (e) {} } } } else if (!r) { over = null; scored = false; } }
function doAct(pid, a) { if (!st || over) return false; if (G.apply(st, pid, a, players)) { botT = 0; bump(); return true; } return false; }
const act = a => { if (over) return; if (isHost) doAct(me.id, a); else { pendingAct = { a, seq: st ? st.seq : -1, at: now(), tries: 0 }; send({ t: 'act', id: me.id, a }); } };
function startGame() { st = G.init(pub(players)); ui = {}; over = null; scored = false; botT = 0; pendingAct = null; myHand = null; myHandSeq = -1; roundStart = performance.now(); hostGoneAt = 0; rematchAsked = false; K.go('play'); st.seq = 0; send({ t: 'start', players: pub(players), s: publicState(st) }); sendHands(); checkOver(); }
function hostRoom(online) {
  isHost = true; hostId = me.id; roomMax = 0; roomMax = maxP(); players = [{ id: me.id, name: myName(), bot: false, seen: now() }]; msg = '';
  if (online) { code = newCode(); openNet(); K.go('lobby'); }
  else { code = ''; while (players.length < maxP()) addBot(); startGame(); }
}
function addBot() { const n = players.filter(p => p.bot).length; const suf = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(36)).join('').slice(0, 8); players.push({ id: 'bot' + suf, name: 'Bot ' + BN[n % BN.length], bot: true, seen: 0 }); }
function joinRoom(c) { roomMax = 0; hostId = ''; code = c; isHost = false; players = []; msg = ''; pendingAct = null; myHand = null; myHandSeq = -1; openNet(); joinAt = now(); joinT = 0; K.go('wait'); }
function onMsg(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string') return; const t = now();
  if (m.to && m.to !== me.id) return; // gezielte Nachricht (z. B. eigene Hand) für jemand anderen
  if (isHost) {
    if (!okId(m.id)) return;
    const p = players.find(x => x.id === m.id);
    if (m.t === 'join') {
      const tk = typeof m.token === 'string' && /^[A-Za-z0-9]{12}-[A-Za-z0-9]{6}$/.test(m.token) ? m.token : '';
      const old = tk ? players.find(x => x.token === tk && x.id !== me.id) : null; // Quiz Royale Rejoin: bekanntes Token = derselbe Spieler (neue Verbindungs-ID, Name und Punkte bleiben)
      if (old) {
        if (st && !(G && typeof G.rejoin === 'function')) { send({ t: 'reject', id: m.id, why: 'Das Spiel läuft schon' }); return; } // Spiele ohne Rejoin-Hook: altes Verhalten (ablehnen)
        const oldId = old.id; old.id = m.id; old.bot = false; old.seen = t;
        if (st && oldId !== m.id) { try { G.rejoin(st, oldId, m.id); } catch (e) {} }
        lobbyMsg(); if (st) bump(); return;
      }
      if (!p) { if (K.scene !== 'lobby' || players.length >= maxP()) { send({ t: 'reject', id: m.id, why: K.scene === 'lobby' ? 'Der Raum ist voll' : 'Das Spiel läuft schon' }); return; } players.push({ id: m.id, name: String(m.name || 'Spieler').slice(0, 14), bot: false, seen: t, token: tk }); } else p.seen = t; lobbyMsg(); }
    else if (m.t === 'hb' && p) p.seen = t;
    else if (m.t === 'bye' && p) { if (K.scene === 'lobby') players = players.filter(x => x !== p); else p.bot = true; K.scene === 'lobby' ? lobbyMsg() : bump(); }
    else if (m.t === 'act' && p && m.a && typeof m.a === 'object' && !Array.isArray(m.a)) doAct(m.id, m.a); // Doppelte Aktionen sind harmlos: apply() prüft Zug/Stand und lehnt veraltete Aktionen ab
    else if (m.t === 'rematch' && p && over) startGame(); // Nicht-Host bittet um Revanche
  } else {
    if (m.t === 'reject' && m.id === me.id && okId(m.from) && (!hostId || m.from === hostId)) { msg = String(m.why || 'Beitritt abgelehnt').slice(0, 60); leave(true); }
    else if (m.t === 'hand' && m.to === me.id && Number.isInteger(m.seq) && okHand(m.hand)) { myHand = m.hand.slice(); myHandSeq = m.seq; if (st && st.seq === m.seq) { st = mergeHand(st); } }
    else if (m.t === 'lobby') { if (!okId(m.host) || m.from !== m.host || !okPlayers(m.players) || (hostId && m.host !== hostId)) return; hostId = m.host; roomMax = Math.max(2, Math.min(12, (m.max | 0) || G.max)); players = m.players; lastRecv = t; if (players.some(p => p.id === me.id) && (K.scene === 'wait' || K.scene === 'lobby')) { if (K.scene === 'wait') K.go('lobby'); } }
    else if (m.t === 'start' && m.from === hostId && okPlayers(m.players) && okState(m.s) && m.players.some(p => p.id === me.id) && (K.scene === 'wait' || K.scene === 'lobby' || !st)) { players = m.players; st = mergeHand(m.s); ui = {}; over = null; scored = false; pendingAct = null; lastRecv = t; hostGoneAt = 0; rematchAsked = false; K.go('play'); checkOver(); }
    else if (m.t === 'state' && (K.scene === 'play' || K.scene === 'wait' || K.scene === 'lobby') && m.from === hostId && okPlayers(m.players) && okState(m.s) && m.players.some(p => p.id === me.id)) { st = mergeHand(m.s); players = m.players; lastRecv = t; hostGoneAt = 0; if (pendingAct && st.seq > pendingAct.seq) pendingAct = null; if (K.scene !== 'play') { ui = {}; over = null; scored = false; K.go('play'); } checkOver(); }
    else if (m.t === 'back' && K.scene === 'play' && m.from === hostId) { st = null; over = null; pendingAct = null; myHand = null; myHandSeq = -1; K.go('lobby'); }
    else if (m.t === 'bye' && m.id === hostId && m.from === hostId) { msg = 'Der Host hat den Raum verlassen'; leave(true); }
  }
}
function toLobby() { if (!isHost || !net) return; st = null; over = null; pendingAct = null; myHand = null; myHandSeq = -1; send({ t: 'back' }); lobbyMsg(); K.go('lobby'); }
/* Steuerung für Spiele mit eigenem Ergebnis-Fenster (G.ownOver): dieselben Aktionen wie drawOver, die Host-Logik bleibt hier */
const CTL = { again: () => { if (isHost && over) startGame(); else if (!isHost && over) CTL.rematch(); }, rematch: () => { if (!isHost && net && over && !rematchAsked) { rematchAsked = true; send({ t: 'rematch', id: me.id }); } }, lobby: toLobby, leave: () => leave() };
const X = () => ({ W: K.W, H: K.H, s: st, me: me.id, players, nm: nameOf, act, hot: MP.hot, ui, now: now(), isHost, over: !!over, res: over, net: !!net, ctl: CTL });
const title = (y, a, b) => { T('LUX.ARCADE', K.W / 2, y - 44, 11, '#b8995a', 'center', '600'); K.stxt(a, K.W / 2, y, 44, K.gold(y - 36, y)); ctx.fillStyle = '#d4af37'; ctx.fillRect(K.W / 2 - 28, y + 12, 56, 1); if (b) T(b, K.W / 2, y + 40, 15, '#9a917f', 'center', '500'); };
function drawHome() {
  const W = K.W; title(130, G.title.toUpperCase(), G.desc); T(G.min + (G.max > G.min ? '–' + G.max : '') + ' Spieler' + (G.proMax ? ' · Pro-Räume bis ' + G.proMax : '') + ' · Bots füllen leere Plätze', W / 2, 192, 14, '#7d7464', 'center', '500');
  const bw = Math.min(300, W - 80); let y = 260;
  btn('Gegen Bots spielen', W / 2, y, bw, 56, () => hostRoom(false), { primary: true, size: 18 }); y += 68;
  btn('Raum erstellen', W / 2, y, bw, 52, () => hostRoom(true), { size: 18 }); y += 64;
  btn('Raum beitreten', W / 2, y, bw, 52, () => { inp = ''; msg = ''; K.go('join'); }, { size: 18 }); y += 66;
  T('Du spielst als ' + myName(), W / 2, y + 10, 14, '#9a917f', 'center', '500');
  if (msg) T(msg, W / 2, y + 40, 15, '#e5718a', 'center', '600');
  if (Net.local) T('Testmodus (lokal)', W / 2, y + 70, 12, '#7d7464', 'center', '500');
}
function typeCode(ch) { if (ch === 'BACK') inp = inp.slice(0, -1); else if (ch === 'ENTER') { if (inp.length === CODE_LEN) joinRoom(inp); } else if (/^[A-Z]$/.test(ch) && inp.length < CODE_LEN) { inp += ch; if (inp.length === CODE_LEN) joinRoom(inp); } }
function drawJoin() {
  const W = K.W; title(110, 'Raum beitreten', 'Code vom Host eingeben');
  for (let i = 0; i < CODE_LEN; i++) { const x = W / 2 + (i - (CODE_LEN - 1) / 2) * 52; M.O(x - 22, 190, 44, 64, 12, inp[i] ? '#f4ecd8' : 'rgba(212,175,55,.35)', 1.5); if (inp[i]) T(inp[i], x, 235, 34, '#f4ecd8', 'center', '700'); }
  if (msg) T(msg, W / 2, 285, 15, '#e5718a', 'center', '600');
  M.kb(Math.max(320, K.H - 230), null, typeCode, true);
}
function drawWait() {
  const W = K.W, t = now();
  title(150, 'Raum ' + code, 'Verbinde …');
  if (t - joinT > 1000) { joinT = t; send({ t: 'join', id: me.id, name: myName(), token: quizToken() }); } // Quiz Royale Rejoin: Token mitsenden
  if (t - joinAt > 9000 || !netOk) { msg = netOk ? 'Raum nicht gefunden' : msg; leave(true); }
}
function drawLobby() {
  const W = K.W; title(110, 'Raum ' + code, isHost ? 'Andere öffnen diese Seite und geben den Code ein' : 'Warte auf den Host …');
  const mx = maxP(), rh = mx > 6 ? 40 : 54, bh = mx > 6 ? 34 : 44;
  players.forEach((p, i) => { const y = 200 + i * rh; M.R(W / 2 - 150, y, 300, bh, 12, 'rgba(212,175,55,.07)'); T(p.name + (p.id === me.id ? ' (du)' : ''), W / 2 - 134, y + bh * .64, 17, '#f4ecd8', 'left', '600'); T(p.id === hostId || (isHost && p.id === me.id) ? 'Host' : p.bot ? 'Bot' : '', W / 2 + 134, y + bh * .64, 13, '#9a917f', 'right', '600'); });
  for (let i = players.length; i < mx; i++) M.O(W / 2 - 150, 200 + i * rh, 300, bh, 12, 'rgba(255,255,255,.12)', 1);
  let y = 200 + mx * rh + 26;
  if (isHost) {
    btn('Spiel starten', W / 2, y, 240, 54, () => { if (players.length >= G.min) startGame(); }, { primary: players.length >= G.min, size: 18 }); y += 64;
    btn('Bot hinzufügen', W / 2 - 62, y, 118, 44, () => { if (players.length < mx) { addBot(); lobbyMsg(); } }, { size: 14 });
    btn('Bot entfernen', W / 2 + 62, y, 118, 44, () => { const i = players.map(p => p.bot).lastIndexOf(true); if (i >= 0) { players.splice(i, 1); lobbyMsg(); } }, { size: 14 }); y += 54;
    btn('Link kopieren', W / 2, y, 240, 44, () => { const u = location.origin + location.pathname + '?g=' + G.id + '&room=' + code + (Net.local ? '&local' : ''); try { navigator.clipboard.writeText(u); msg = 'Link kopiert'; } catch (e) { msg = u; } }, { size: 14 }); y += 50;
    if (players.length < G.min) T('Mindestens ' + G.min + ' Spieler nötig', W / 2, y + 6, 13, '#9a917f', 'center', '500');
  }
  if (msg) T(msg, W / 2, y + 28, 14, '#9a917f', 'center', '500');
}
function drawOver() {
  const { W, H } = K; if (now() < over.at) return;
  ctx.fillStyle = 'rgba(8,8,10,.82)'; ctx.fillRect(0, 0, W, H);
  const cw = 330, ch = 380, sc = Math.min(1, (W - 20) / cw, (H - 20) / ch);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc);
  ctx.fillStyle = '#14120f'; K.rr(-165, -190, 330, 380, 22); ctx.fill(); ctx.strokeStyle = 'rgba(212,175,55,.4)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#d4af37'; ctx.fillRect(-28, -156, 56, 1);
  const w = over.winner, title = w === me.id ? 'Gewonnen' : w ? nameOf(w) + ' gewinnt' : 'Unentschieden';
  K.stxt(title.length > 18 ? title.slice(0, 17) + '…' : title, 0, -120, 30, '#f4ecd8');
  K.stxt(String(over.pts || 0), 0, -58, 52, K.gold(-100, -50));
  let lines = (over.lines || []).slice(0, 10).map(l => String(l).slice(0, 44));
  if (over.startedAt) { const sec = Math.max(0, Math.round((performance.now() - over.startedAt) / 1000)); lines.push('Spielzeit: ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0')); }
  let rw = null; try { if (window.LuxProgress && LuxProgress.lastReward && LuxProgress.lastReward.game === G.id && Date.now() - LuxProgress.lastReward.at < 20000) rw = LuxProgress.lastReward; } catch (e) {}
  if (rw) lines.push('+' + rw.gain + ' XP' + (rw.laurels ? ' · +' + rw.laurels + (rw.laurels === 1 ? ' Lorbeer' : ' Lorbeeren') : ''));
  lines.slice(0, 8).forEach((l, i) => T(l, 0, -22 + i * 22, 14, '#9a917f', 'center', '500'));
  ctx.restore();
  const by = H / 2 + 78;
  if (isHost) { btn('Nochmal spielen', W / 2, by, 230, 50, startGame, { primary: true, size: 18 }); if (net) btn('Zur Lobby', W / 2, by + 58, 230, 46, toLobby, { size: 16 }); btn('Zurück zu den Spielen', W / 2, by + (net ? 114 : 58), 230, 46, () => { leave(); location.href = 'games.html'; }, { size: 16 }); }
  else { if (rematchAsked) T('Rematch angefragt – warte auf den Host …', W / 2, by + 4, 15, '#9a917f', 'center', '500'); else btn('Nochmal spielen', W / 2, by, 230, 50, () => CTL.rematch(), { primary: true, size: 18 }); btn('Zurück zu den Spielen', W / 2, by + 58, 230, 46, () => { leave(); location.href = 'games.html'; }, { size: 16 }); }
}
function drawHostGone() {
  const { W, H } = K;
  ctx.fillStyle = 'rgba(8,8,10,.85)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#14120f'; K.rr(W / 2 - 165, H / 2 - 150, 330, 300, 22); ctx.fill(); ctx.strokeStyle = 'rgba(212,175,55,.4)'; ctx.lineWidth = 1; ctx.stroke();
  K.stxt('Host weg', W / 2, H / 2 - 80, 30, '#f4ecd8');
  T('Der Host hat das Spiel verlassen.', W / 2, H / 2 - 30, 15, '#9a917f', 'center', '500');
  T('Die Runde ist beendet.', W / 2, H / 2 - 6, 15, '#9a917f', 'center', '500');
  btn('Zurück zu den Spielen', W / 2, H / 2 + 60, 230, 50, () => { leave(); location.href = 'games.html'; }, { primary: true, size: 18 });
  btn('Zum Menü', W / 2, H / 2 + 120, 230, 46, () => leave(), { size: 16 });
}
function hostTick(dt) {
  const t = now();
  if (G.tick && G.tick(st, t, players, dt)) bump();
  const tp = !over && G.turn && G.turn(st), p = tp && players.find(x => x.id === tp);
  if (p && p.bot) { if (!botT) botT = t + 800 + Math.random() * 700; else if (t >= botT) { botT = 0; const a = G.bot(st, tp, players); if (a) doAct(tp, a); } } else botT = 0;
  players.forEach(q => { if (!q.bot && q.id !== me.id && t - q.seen > 9000) { q.bot = true; if (st && st.bots) st.bots[q.id] = true; bump(); } });
  if (net && t - syncT > 3000) { syncT = t; if (st) st.seq = (st.seq || 0) + 1; sendState(); if (st) { send({ t: 'start', players: pub(players), s: publicState(st) }); sendHands(); } }
}
let lastT = 0;
function frame(t) {
  K.bg('', '', '', '#d4af37'); const dt = Math.min(.05, lastT ? (t - lastT) / 1000 : .016); lastT = t; const sc = K.scene;
  if (net && t - hbT > 2000) { hbT = t; if (!isHost) send({ t: 'hb', id: me.id }); else if (sc === 'lobby') lobbyMsg(); }
  if (sc === 'home') drawHome(); else if (sc === 'join') drawJoin(); else if (sc === 'wait') drawWait(); else if (sc === 'lobby') drawLobby();
  else if (sc === 'play' && st) {
    if (isHost) hostTick(dt); else if (net && t - lastRecv > 10000) { if (st && K.scene === 'play') { hostGoneAt = hostGoneAt || t; } else { msg = 'Verbindung zum Host verloren'; leave(true); return; } }
    else if (lastRecv && t - lastRecv < 5000) hostGoneAt = 0;
    else if (!isHost && net && pendingAct && t - pendingAct.at > 1000) { if (pendingAct.tries >= 5) pendingAct = null; else { pendingAct.tries++; pendingAct.at = t; send({ t: 'act', id: me.id, a: pendingAct.a }); } }
    if (st) { try { G.draw(X(), dt); } catch (e) { console.warn(e); msg = 'Ungültige Daten empfangen'; leave(true); return; } T(G.title + (code ? ' · ' + code : ''), K.W / 2, 40, 16, '#9a917f', 'center', '600'); if (over && !G.ownOver) drawOver(); else if (hostGoneAt && !over) drawHostGone(); }
  }
  if (G.sleep && !(K.scene === 'play' && st)) G.sleep(); // Spiele mit eigener DOM-Ebene blenden sie außerhalb des Spiels aus
  K.circle(sc === 'home' ? '⌂' : '←', 34, 34, () => { if (sc === 'home') K.home(); else if (sc === 'join') K.go('home'); else leave(); });
}
MP.boot = () => {
  const gid = new URLSearchParams(location.search).get('g');
  G = gid && Object.prototype.hasOwnProperty.call(MP.games, gid) ? MP.games[gid] : null; if (!G) { location.replace('games.html'); return; }
  document.title = G.title + ' online – lux.arcade'; K.typing = true;
  const room = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  K.run(frame, {
    down(m, e) { if (!over && st && G.down) G.down(X(), m, e); },
    move(m, e) { if (!over && st && G.move) G.move(X(), m, e); },
    up(m, e) { if (!over && st && G.up) G.up(X(), m, e); },
    key(e) { if (K.scene === 'join') { if (e.key === 'Backspace') typeCode('BACK'); else if (e.key === 'Enter') typeCode('ENTER'); else if (/^[a-zA-Z]$/.test(e.key)) typeCode(e.key.toUpperCase()); }
      else if (K.scene === 'lobby' && isHost && e.key === 'Enter' && players.length >= G.min) startGame();
      else if (K.scene === 'play' && st && G.key && !over) G.key(X(), e); }
  });
  K.go('home'); if (new RegExp('^[A-Z]{' + CODE_LEN + '}$').test(room)) joinRoom(room);
  if (window.Arcade && Arcade.onAuth) Arcade.onAuth(() => { if (isHost && K.scene === 'lobby' && net) { roomMax = 0; roomMax = maxP(); lobbyMsg(); } });
  MP.act = act; MP.debug = () => ({ scene: K.scene, code, isHost, players, st, over, msg });
};
})();
