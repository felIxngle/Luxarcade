/* Mehrspieler-Shell: Raumcode, Lobby, Host-Logik. Spiele registrieren sich mit MP.add({...}). Der Host rechnet, alle anderen schicken nur Aktionen.
   SICHERHEIT (ehrlich, Stand dieser Datei): Supabase Broadcast ist ein offener Kanal – jeder mit dem Raumcode kann
   Nachrichten senden und (mit einem eigenen Client, der den `to`-Filter umgeht) alle Nachrichten lesen. Darum:
   - Alle eingehenden Nachrichten werden validiert (Typ, Felder, Wertebereiche, Größe, Sequenz/Dedup); Unbekanntes wird verworfen.
   - Nur der öffentliche Stand wird gebroadcastet; Hände/gezogene Karten gehen gezielt (`to`), Antworten gezielt an den Host.
   - Was damit NICHT schließbar ist: Absender-Identität (jede ID ist fälschbar), Host-Impersonation, Mitlesen durch
     böswillige Clients, Score-Manipulation per Konsole (Arcade.finish ist clientseitig). Das bräuchte echte
     Server-Autorität (Server-Funktion + Supabase Service-Key, RLS/serverseitige Score-Prüfung) – bewusst nicht gefakt. */
(() => {
'use strict';
const K = Kit, M = Mini, { T, R, O, C, btn } = M, ctx = K.ctx;
const MP = window.MP = { games: {}, add(g) { MP.games[g.id] = g; }, hot: (x, y, w, h, fn) => K.buttons.push({ x, y, w, h, action: fn }) };
M.over = () => false;
const BN = ['Ada', 'Max', 'Lia', 'Tom', 'Eva', 'Jan'];
let G, net = null, isHost = false, hostId = '', code = '', players = [], st = null, msg = '', inp = '', over = null, scored = false, botT = 0, joinAt = 0, joinT = 0, lastRecv = 0, hbT = 0, syncT = 0, ui = {}, netOk = true;
let pendingAct = null, myHand = null, myHandSeq = -1, myDrawn = null, myDrawnSeq = -1, roundStart = 0, hostGoneAt = 0, rematchAsked = false;
/* Nachrichten-Sequenzen (Replay/Dedup): jede gesendete Nachricht trägt eine streng
   steigende Nummer (_s). Der Host prüft sie pro Spieler-ID, Clients prüfen sie für
   Host-Nachrichten. Das ersetzt keine Authentifizierung (Absender-IDs im Broadcast
   sind fälschbar, siehe SECURITY.md-Hinweis in mpquiz/mp.js-Kommentaren) – es macht
   aber Replays und versehentliche Duplikate wirkungslos. */
let sendSeq = -1, lastHostSeq = -1;
const joinAttempts = []; // Zeitstempel fehlgeschlagener Beitrittsversuche (Client-Rate-Limit)
const hostJoinAttempts = []; // Zeitstempel aller Join-Nachrichten am Host (Host-Rate-Limit)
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
let roomMax = 0, roomCfg = null; // roomCfg: Lobby-Einstellungen des Spiels (G.settings), vom Host festgelegt und mit der Lobby-Nachricht verteilt
const isPro = () => { const u = window.Arcade && Arcade.user && Arcade.user(); return !!(u && u.pro); };
const maxP = () => roomMax || (isPro() && G.proMax ? G.proMax : G.max);
const pub = a => a.map(p => ({ id: p.id, name: p.name, bot: !!p.bot }));
const nameOf = id => (players.find(p => p.id === id) || { name: '?' }).name;
const myName = () => { const u = window.Arcade && Arcade.user && Arcade.user(); if (u && u.name) return sanitizeName((u.pro ? '(PRO) ' : '') + u.name.split(' ')[0]); try { let n = localStorage.getItem('mp-name'); if (!n) { n = 'Spieler' + (10 + K.rnd(90)); localStorage.setItem('mp-name', n); } return sanitizeName(n); } catch (e) { return 'Spieler'; } };
/* Namen: Steuerzeichen entfernen, trimmen, auf 20 Zeichen begrenzen. Alle Namen werden
   nur per Canvas-TEXT bzw. textContent gerendert (kein innerHTML) – das hier verhindert
   zusätzlich Zeilenumbruch-/Steuerzeichen-Tricks und überlange Namen in Logs/Ergebnissen. */
const sanitizeName = v => String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 20) || 'Spieler';
const send = o => { if (!net) return; sendSeq++; const m = Object.assign({ _s: sendSeq, from: me.id }, o);
  /* Aktionen/Heartbeat gehen gezielt an den Host (net.js filtert `to` bei ehrlichen
     Clients) – Quiz-Antworten u. ä. stehen damit nicht mehr im Klartext im Broadcast
     für jeden Mitspieler. Ein böswilliger Client, der den Filter umgeht, kann sie
     weiterhin lesen (Broadcast-Kanal, kein E2E) – siehe offenes Restrisiko. */
  if (!isHost && hostId && (o.t === 'act' || o.t === 'hb' || o.t === 'bye' || o.t === 'rematch' || o.t === 'gx')) m.to = hostId;
  net.send(m); };
// Eingehende Daten sind unvertrauenswürdig (jeder im Kanal kann senden): Form, Länge und Größe prüfen
const okId = v => typeof v === 'string' && /^[a-z0-9]{1,16}$/.test(v);
const okSeq = v => v === undefined || (Number.isInteger(v) && v >= 0 && v <= 1e9);
const okPlayers = a => Array.isArray(a) && a.length >= 1 && a.length <= 12 && a.every(p => p && typeof p === 'object' && okId(p.id) && typeof p.name === 'string' && p.name.length <= 20 && !/[\u0000-\u001F\u007F]/.test(p.name) && typeof p.bot === 'boolean');
const okState = s => s && typeof s === 'object' && !Array.isArray(s) && JSON.stringify(s).length < 30000;
const okResult = r => r && typeof r === 'object' && !Array.isArray(r) && (r.winner === null || typeof r.winner === 'string') &&
  (!r.winners || (Array.isArray(r.winners) && r.winners.length <= 12 && r.winners.every(w => w && typeof w === 'object' && typeof w.id === 'string' && Number.isInteger(w.pts) && w.pts >= 0 && w.pts <= 10000))) &&
  (!r.pts || (Number.isInteger(r.pts) && r.pts >= 0 && r.pts <= 10000)) &&
  (!r.lines || (Array.isArray(r.lines) && r.lines.length <= 12 && r.lines.every(l => typeof l === 'string' && l.length <= 80)));
/* Aktion-Validierung (generisch, vor den spielspezifischen apply()-Prüfungen):
   höchstens 8 Felder, kurze String-Werte, kein verschachteltes Objekt/Array. */
const okAct = a => !!a && typeof a === 'object' && !Array.isArray(a) && Object.keys(a).length >= 1 && Object.keys(a).length <= 8 &&
  Object.values(a).every(v => v === null || typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 8));
/* Spiele mit eigenen, größeren Aktionen (z. B. Kritzel-Party: Chat-Text) prüfen selbst (G.okAct). */
const actOk = a => G && typeof G.okAct === 'function' ? !!G.okAct(a) : okAct(a);
/* Spielerweiterung 'gx': spieleigene Nachrichten (z. B. Zeichnungen in Stücken). Clients senden nur an den Host,
   der Host sendet an alle oder gezielt (o.to). Prüfung und Auswertung übernimmt G.onMsg. */
const gx = o => { if (!net || !o || typeof o !== 'object' || Array.isArray(o)) return; send(Object.assign({}, o, { t: 'gx', id: me.id })); };
const CODE_LEN = 7, CODE_AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // 24^7 ≈ 4,6 Mrd. (≈32 Bit) – 6 Zeichen (24^6 ≈ 191 Mio.) waren für einen online ratbaren Code zu wenig
const newCode = () => { const out = []; while (out.length < CODE_LEN) { const b = crypto.getRandomValues(new Uint8Array(12)); for (const v of b) if (v < 240 && out.length < CODE_LEN) out.push(CODE_AB[v % 24]); } return out.join(''); }; // ohne Modulo-Verzerrung
const now = () => performance.now();
function closeNet() { if (net) { net.close(); net = null; } }
function openNet() { closeNet(); netOk = true; net = Net.open(code, onMsg, s => { if (s === 'error') { netOk = false; msg = 'Verbindung zum Server fehlgeschlagen'; } }); }
function leave(keepMsg) { if (net) { send({ t: 'bye', id: me.id }); closeNet(); } isHost = false; hostId = ''; lastHostSeq = -1; sendSeq = -1; st = null; over = null; players = []; code = ''; inp = ''; pendingAct = null; myHand = null; myHandSeq = -1; myDrawn = null; myDrawnSeq = -1; if (!keepMsg) msg = ''; K.go('home'); }
/* Fairness: Clients bekommen nur den öffentlichen Stand (keine fremden Hände, keine Deck-Reihenfolge).
   Eigene Hände gehen als gezielte Nachricht an den jeweiligen Spieler (net.js filtert nach `to`).
   Die gezogene Karte (`drawn`) steht NICHT im öffentlichen Stand: Sie geht gezielt nur an
   den Spieler, der gezogen hat (sendHands), sonst wüssten alle, welche Karte er gezogen hat. */
function publicState(s) {
  if (!s || typeof s !== 'object') return s;
  if (G && typeof G.public === 'function') { const p = G.public(s); if (p && typeof p === 'object' && 'drawn' in p) p.drawn = null; return p; }
  const p = Object.assign({}, s);
  if (Array.isArray(s.deck)) { p.deckN = s.deck.length; p.deck = []; }
  if (s.hands && typeof s.hands === 'object' && !Array.isArray(s.hands)) { const h = {}; for (const id of Object.keys(s.hands)) h[id] = Array.isArray(s.hands[id]) ? s.hands[id].length : s.hands[id]; p.hands = h; }
  if ('drawn' in p) p.drawn = null;
  return p;
}
function sendHands() {
  if (!st || !st.hands || typeof st.hands !== 'object') return;
  for (const p of players) { if (p.bot || p.id === me.id) continue; const h = st.hands[p.id]; if (Array.isArray(h)) send({ t: 'hand', to: p.id, seq: st.seq, hand: h.slice(), drawn: (st.drew && Array.isArray(st.order) && st.order[st.cur] === p.id && typeof st.drawn === 'string') ? st.drawn : null }); }
}
function sendState() { if (!st) return; send({ t: 'state', s: publicState(st), players: pub(players) }); sendHands(); }
function mergeHand(s) {
  if (!s) return s;
  let out = s;
  if (myHand !== null && myHandSeq === s.seq && s.hands && typeof s.hands === 'object') { const h = Object.assign({}, s.hands); h[me.id] = myHand.slice(); out = Object.assign({}, s, { hands: h }); }
  if (myDrawn !== null && myDrawnSeq === s.seq) out = Object.assign({}, out, { drawn: myDrawn });
  return out;
}
const okHand = h => Array.isArray(h) && h.length <= 150 && h.every(c => typeof c === 'string' && c.length >= 1 && c.length <= 4);
const okDrawn = v => v === null || (typeof v === 'string' && v.length >= 1 && v.length <= 4);
function bump() { if (!st) return; st.seq = (st.seq || 0) + 1; sendState(); checkOver(); }
function lobbyMsg() { const m = { t: 'lobby', host: me.id, max: maxP(), players: pub(players) }; if (roomCfg !== null) m.cfg = roomCfg; send(m); }
/* Spielmodi (G.modes = [{ id, name, desc }]): Auswahl im Menü und in der Lobby, cfg = { mode }. Spiele ohne eigene Lobby bekommen das generisch. */
const modeKey = () => 'mp-mode-' + G.id;
const okMode = c => !!(G && Array.isArray(G.modes) && c && typeof c === 'object' && !Array.isArray(c) && Object.keys(c).length === 1 && typeof c.mode === 'string' && G.modes.some(m => m.id === c.mode));
const savedMode = () => { let id = ''; try { id = localStorage.getItem(modeKey()) || ''; } catch (e) {} return G.modes.some(m => m.id === id) ? id : G.modes[0].id; };
const modeOf = () => { const c = roomCfg && roomCfg.mode ? roomCfg.mode : savedMode(); return G.modes.find(m => m.id === c) || G.modes[0]; };
function stepMode(d) { const L = G.modes, i = L.indexOf(modeOf()), m = L[(i + d + L.length) % L.length]; try { localStorage.setItem(modeKey(), m.id); } catch (e) {} if (isHost && K.scene === 'lobby') setCfg({ mode: m.id }); }
/* Wählzeile: ‹ Name › mit Beschreibung darunter (Beschreibung bricht in höchstens zwei Zeilen um). Rückgabe: belegte Höhe */
function drawModes(y, edit, compact) {
  const W = K.W, m = modeOf(), bw = Math.min(330, W - 40);
  T('SPIELMODUS', W / 2, y, 11, '#b8995a', 'center', '600');
  M.R(W / 2 - bw / 2, y + 10, bw, 46, 14, 'rgba(212,175,55,.08)'); M.O(W / 2 - bw / 2, y + 10, bw, 46, 14, 'rgba(212,175,55,.35)', 1);
  T(m.name, W / 2, y + 40, 19, '#f6e3a1', 'center', '600');
  if (edit) { btn('‹', W / 2 - bw / 2 + 26, y + 33, 40, 36, () => stepMode(-1), { size: 22, r: 10 }); btn('›', W / 2 + bw / 2 - 26, y + 33, 40, 36, () => stepMode(1), { size: 22, r: 10 }); }
  if (compact) return 66;
  ctx.font = '500 13px ' + SANS_T; const words = String(m.desc || '').split(' '), lines = ['']; for (const w of words) { const t = (lines[lines.length - 1] ? lines[lines.length - 1] + ' ' : '') + w; if (ctx.measureText(t).width > bw && lines[lines.length - 1]) { if (lines.length === 2) break; lines.push(w); } else lines[lines.length - 1] = t; }
  lines.forEach((l, i) => T(l, W / 2, y + 76 + i * 17, 13, '#9a917f', 'center', '500'));
  return 66 + lines.length * 17 + 8;
}
function setCfg(c) { if (!isHost || !G || !(typeof G.okCfg === 'function' ? G.okCfg(c) : okMode(c))) return false; roomCfg = c; if (net) lobbyMsg(); return true; }
function awardWinners(winners) {
  if (scored) return; scored = true;
  const mine = (winners || []).find(w => w && w.id === me.id);
  if (mine && Number.isInteger(mine.pts) && mine.pts > 0 && mine.pts <= 10000) { try { Arcade.finish(G.id, mine.pts); } catch (e) {} }
}
/* Ergebnis: Der Host rechnet die Punkte aus seinem vollständigen Stand (er kennt alle
   Hände) und schickt sie per 'over' an alle. Clients werten ihr lokal aus dem
   öffentlichen Stand gerechnetes Ergebnis NICHT für Punkte aus: Dort stehen fremde
   Hände nur als Anzahlen, Letzte Karte/Mau-Mau hätten sonst fälschlich immer 50 Punkte
   ergeben. Offline (kein Netz) bzw. als Host ist der lokale Stand vollständig,
   dort wird direkt gewertet. */
function checkOver() {
  const r = st && G.result(st);
  if (r && !over) {
    over = Object.assign({ at: now() + 600, startedAt: roundStart }, r);
    const winners = Array.isArray(r.winners) ? r.winners : (r.winner ? [{ id: r.winner, pts: r.pts }] : []);
    if (isHost || !net) awardWinners(winners);
    if (isHost && net) send({ t: 'over', res: { winner: r.winner === undefined ? null : r.winner, winners, pts: r.pts || 0, lines: Array.isArray(r.lines) ? r.lines.slice(0, 10) : [] } });
  } else if (!r) { over = null; scored = false; }
}
function doAct(pid, a) { if (!st || over) return false; if (G.apply(st, pid, a, players)) { botT = 0; bump(); return true; } return false; }
const act = a => { if (over) return; if (isHost) doAct(me.id, a); else { pendingAct = { a, seq: st ? st.seq : -1, at: now(), tries: 0 }; send({ t: 'act', id: me.id, a }); } };
function startGame() { st = G.init(pub(players), roomCfg); ui = {}; over = null; scored = false; botT = 0; pendingAct = null; myHand = null; myHandSeq = -1; myDrawn = null; myDrawnSeq = -1; roundStart = performance.now(); hostGoneAt = 0; rematchAsked = false; K.go('play'); st.seq = 0; send({ t: 'start', players: pub(players), s: publicState(st) }); sendHands(); checkOver(); }
function hostRoom(online) {
  isHost = true; hostId = me.id; roomMax = 0; roomMax = maxP(); roomCfg = typeof G.defCfg === 'function' ? G.defCfg() : G.modes ? { mode: savedMode() } : null; players = [{ id: me.id, name: myName(), bot: false, seen: now() }]; msg = '';
  if (online) { code = newCode(); openNet(); K.go('lobby'); }
  else { code = ''; while (players.length < maxP()) addBot(); startGame(); }
}
function addBot() { const n = players.filter(p => p.bot).length; const suf = Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(36)).join('').slice(0, 8); players.push({ id: 'bot' + suf, name: 'Bot ' + BN[n % BN.length], bot: true, seen: 0 }); }
function joinRoom(c) {
  /* Client-Rate-Limit fürs Raten von Raumcodes: höchstens 5 Versuche in 60 s.
     (Der Host begrenzt zusätzlich eingehende Joins; ein verteiltes Raten über viele
     Clients/IDs bleibt im reinen Broadcast-Stack nicht schließbar.) */
  const t = now(); while (joinAttempts.length && t - joinAttempts[0] > 60000) joinAttempts.shift();
  if (joinAttempts.length >= 5) { msg = 'Zu viele Versuche – bitte eine Minute warten'; K.go('join'); return; }
  joinAttempts.push(t);
  roomMax = 0; roomCfg = null; hostId = ''; lastHostSeq = -1; sendSeq = -1; code = c; isHost = false; players = []; msg = ''; pendingAct = null; myHand = null; myHandSeq = -1; myDrawn = null; myDrawnSeq = -1; openNet(); joinAt = now(); joinT = 0; K.go('wait'); }
function onMsg(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string' || m.t.length > 12) return;
  const t = now();
  /* Größenbremse gegen übergroße Payloads (einzelne Nachrichten; State hat eigene Grenze in okState) */
  try { if (JSON.stringify(m).length > 20000) return; } catch (e) { return; }
  if (m.to && m.to !== me.id) return; // gezielte Nachricht (z. B. eigene Hand) für jemand anderen
  if (m.from !== undefined && typeof m.from !== 'string') return;
  if (isHost) {
    /* Host-Seite: Absender-ID muss eine bekannte Spieler-ID sein; `from` muss – wenn
       gesetzt – mit `id` übereinstimmen (inkonsistente Nachrichten verwerfen). Achtung:
       Das ist keine Authentifizierung: Jeder im Kanal kann eine beliebige ID behaupten.
       Echte Absender-Authentifizierung bräuchte einen Server – siehe offenes Restrisiko. */
    if (!okId(m.id) || !Number.isInteger(m._s) || m._s < 0 || m._s > 1e9 || (m.from !== undefined && m.from !== m.id)) return; // _s ist Pflicht: ohne Sequenznummer kein Replay-/Dedup-Schutz moeglich
    if (m.t === 'join') {
      /* Host-Rate-Limit: höchstens 10 Joins in 10 s (global), sonst still verwerfen
         (kein Reject, damit der Angreifer kein schnelles Ja/Nein-Orakel bekommt). */
      while (hostJoinAttempts.length && t - hostJoinAttempts[0] > 10000) hostJoinAttempts.shift();
      if (hostJoinAttempts.length >= 10) return;
      hostJoinAttempts.push(t);
      const tk = typeof m.token === 'string' && /^[A-Za-z0-9]{12}-[A-Za-z0-9]{6}$/.test(m.token) ? m.token : '';
      const old = tk ? players.find(x => x.token === tk && x.id !== me.id) : null; // Quiz Royale Rejoin: bekanntes Token = derselbe Spieler (neue Verbindungs-ID, Name und Punkte bleiben)
      if (old) {
        if (Number.isInteger(m._s)) old.seqLast = m._s;
        if (st && !(G && typeof G.rejoin === 'function')) { send({ t: 'reject', to: m.id, id: m.id, why: 'Das Spiel läuft schon' }); return; } // Spiele ohne Rejoin-Hook: altes Verhalten (ablehnen)
        const oldId = old.id; old.id = m.id; old.bot = false; old.seen = t;
        if (st && oldId !== m.id) { try { G.rejoin(st, oldId, m.id); } catch (e) {} }
        lobbyMsg(); if (st) bump(); return;
      }
      const p = players.find(x => x.id === m.id);
      if (p && p.bot) { send({ t: 'reject', to: m.id, id: m.id, why: 'Ungültige Spieler-ID' }); return; } // Bot-IDs dürfen sich nicht als Spieler anmelden
      if (!p) { if (K.scene !== 'lobby' || players.length >= maxP()) { send({ t: 'reject', to: m.id, id: m.id, why: K.scene === 'lobby' ? 'Der Raum ist voll' : 'Das Spiel läuft schon' }); return; } players.push({ id: m.id, name: sanitizeName(m.name), bot: false, seen: t, token: tk, seqLast: Number.isInteger(m._s) ? m._s : -1 }); }
      else { if (Number.isInteger(m._s) && m._s <= (p.seqLast === undefined ? -1 : p.seqLast)) return; p.seqLast = m._s; p.seen = t; }
      lobbyMsg();
      return;
    }
    const p = players.find(x => x.id === m.id);
    if (!p || p.bot) return; // Unbekannte IDs und Bot-IDs dürfen keine Aktionen schicken (Bots spielt nur der Host)
    if (!Number.isInteger(m._s) || m._s <= (p.seqLast === undefined ? -1 : p.seqLast)) return; // Replay / Duplikat verwerfen
    p.seqLast = m._s; p.seen = t;
    if (m.t === 'hb') { /* nur Lebenszeichen, oben schon verbucht */ }
    else if (m.t === 'bye') { if (K.scene === 'lobby') players = players.filter(x => x !== p); else p.bot = true; K.scene === 'lobby' ? lobbyMsg() : bump(); }
    else if (m.t === 'act' && actOk(m.a)) doAct(m.id, m.a); // Doppelte Aktionen sind harmlos: apply() prüft Zug/Stand und lehnt veraltete Aktionen ab
    else if (m.t === 'rematch' && over) { if (G.rematchLobby) toLobby(); else startGame(); } // Nicht-Host bittet um Revanche (G.rematchLobby: zurück in die konfigurierte Lobby)
    else if (m.t === 'gx' && typeof G.onMsg === 'function') { try { G.onMsg(X(), m, m.id); } catch (e) { console.warn(e); } }
    /* Unbekannte Nachrichtentypen werden still verworfen (kein Default-Zweig). */
  } else {
    /* Client-Seite: Nur Nachrichten vom bekannten Host annehmen. `from` ist im
       Broadcast fälschbar – ein Angreifer im Raum kann sich als Host ausgeben
       (kritisch, nur mit Server-Autorität schließbar). Die _s-Prüfung macht
       zusätzlich Replays alter Host-Nachrichten wirkungslos. */
    if (!Number.isInteger(m._s) || m._s < 0 || m._s > 1e9) return; // _s ist Pflicht (s. o.)
    if (m._s <= lastHostSeq) return; lastHostSeq = m._s;
    if (m.t === 'reject' && m.id === me.id && okId(m.from) && (!hostId || m.from === hostId)) { msg = String(m.why || 'Beitritt abgelehnt').slice(0, 60); leave(true); }
    else if (m.t === 'hand' && m.from === hostId && m.to === me.id && Number.isInteger(m.seq) && okHand(m.hand) && okDrawn(m.drawn === undefined ? null : m.drawn)) { myHand = m.hand.slice(); myHandSeq = m.seq; myDrawn = m.drawn === undefined ? null : m.drawn; myDrawnSeq = m.seq; if (st && st.seq === m.seq) { st = mergeHand(st); } }
    else if (m.t === 'lobby') { if (!okId(m.host) || m.from !== m.host || !okPlayers(m.players) || (hostId && m.host !== hostId)) return; hostId = m.host; roomMax = Math.max(2, Math.min(12, (m.max | 0) || G.max)); players = m.players; lastRecv = t; if (m.cfg !== undefined && (typeof G.okCfg === 'function' ? G.okCfg(m.cfg) : okMode(m.cfg))) roomCfg = m.cfg; if (players.some(p => p.id === me.id) && (K.scene === 'wait' || K.scene === 'lobby')) { if (K.scene === 'wait') K.go('lobby'); } }
    else if (m.t === 'start' && m.from === hostId && okPlayers(m.players) && okState(m.s) && m.players.some(p => p.id === me.id) && (K.scene === 'wait' || K.scene === 'lobby' || !st || over)) { /* `|| over`: Rematch nach Spielende wurde früher verworfen (Soft-Lock), weil die Szene noch 'play' war */ players = m.players; st = mergeHand(m.s); ui = {}; over = null; scored = false; pendingAct = null; myHand = null; myHandSeq = -1; myDrawn = null; myDrawnSeq = -1; lastRecv = t; hostGoneAt = 0; rematchAsked = false; K.go('play'); checkOver(); }
    else if (m.t === 'state' && (K.scene === 'play' || K.scene === 'wait' || K.scene === 'lobby') && m.from === hostId && okPlayers(m.players) && okState(m.s) && m.players.some(p => p.id === me.id)) { if (st && Number.isInteger(m.s.seq) && Number.isInteger(st.seq) && m.s.seq < st.seq) return; /* veralteten Stand (Replay) verwerfen */ st = mergeHand(m.s); players = m.players; lastRecv = t; hostGoneAt = 0; if (pendingAct && st.seq > pendingAct.seq) pendingAct = null; if (K.scene !== 'play') { ui = {}; over = null; scored = false; K.go('play'); } checkOver(); }
    else if (m.t === 'over' && m.from === hostId && okResult(m.res)) { /* Host-autoritative Punkte (siehe checkOver): nur diese werten Clients für Arcade.finish aus */ const winners = Array.isArray(m.res.winners) ? m.res.winners : (m.res.winner ? [{ id: m.res.winner, pts: m.res.pts || 0 }] : []); if (!over) over = Object.assign({ at: now() + 600, startedAt: roundStart }, m.res); else { over.winner = m.res.winner; over.winners = winners; over.pts = m.res.pts || 0; over.lines = m.res.lines || []; } awardWinners(winners); }
    else if (m.t === 'back' && K.scene === 'play' && m.from === hostId) { st = null; over = null; pendingAct = null; myHand = null; myHandSeq = -1; myDrawn = null; myDrawnSeq = -1; K.go('lobby'); }
    else if (m.t === 'bye' && m.id === hostId && m.from === hostId) { msg = 'Der Host hat den Raum verlassen'; leave(true); }
    else if (m.t === 'gx' && hostId && m.from === hostId && typeof G.onMsg === 'function') { try { G.onMsg(X(), m, m.from); } catch (e) { console.warn(e); } }
  }
}
function toLobby() { if (!isHost || !net) return; st = null; over = null; pendingAct = null; myHand = null; myHandSeq = -1; myDrawn = null; myDrawnSeq = -1; send({ t: 'back' }); lobbyMsg(); K.go('lobby'); }
/* Steuerung für Spiele mit eigenem Ergebnis-Fenster (G.ownOver): dieselben Aktionen wie drawOver, die Host-Logik bleibt hier */
const CTL = { again: () => { if (isHost && over) { if (G.rematchLobby && net) toLobby(); else startGame(); } else if (!isHost && over) CTL.rematch(); }, rematch: () => { if (!isHost && net && over && !rematchAsked) { rematchAsked = true; send({ t: 'rematch', id: me.id }); } }, lobby: toLobby, leave: () => leave() };
const X = () => ({ mode: G.modes ? modeOf().id : null, W: K.W, H: K.H, s: st, me: me.id, players, nm: nameOf, act, hot: MP.hot, ui, now: now(), isHost, over: !!over, res: over, net: !!net, ctl: CTL, gx, bump: isHost ? bump : null, hostId: isHost ? me.id : hostId, code, cfg: roomCfg });
/* Lobby-Kontext für Spiele mit eigener Lobby (G.ownLobby) */
const roomLink = () => location.origin + location.pathname + '?g=' + ((window.LUX_SLUG || {})[G.id] || G.id) + '&room=' + code + (Net.local ? '&local' : '');
const LX = () => ({ isHost, code, me: me.id, hostId: isHost ? me.id : hostId, players: pub(players), max: maxP(), min: G.min, cfg: roomCfg, msg, local: Net.local, link: roomLink(),
  setCfg, start: () => { if (isHost && players.length >= G.min) startGame(); }, leave: () => leave(), kick: id => { if (!isHost || id === me.id) return; const i = players.findIndex(p => p.id === id); if (i > 0) { players.splice(i, 1); send({ t: 'reject', to: id, id, why: 'Vom Host entfernt' }); lobbyMsg(); } } });
// Titel und Untertitel passen sich der Breite an: Titel wird kleiner, Untertitel bricht notfalls in zwei Zeilen um.
// Rückgabe: zusätzliche Höhe durch die zweite Zeile (für darunterliegende Zeilen).
const title = (y, a, b) => { const W = K.W, max = W - 32; T('LUX.ARCADE', W / 2, y - 44, 11, '#b8995a', 'center', '600');
  let ts = 44; ctx.font = '400 44px ' + SERIF_T; const tw = ctx.measureText(a).width; if (tw > max) ts = Math.max(26, Math.floor(44 * max / tw));
  K.stxt(a, W / 2, y, ts, K.gold(y - 36, y)); ctx.fillStyle = '#d4af37'; ctx.fillRect(W / 2 - 28, y + 12, 56, 1);
  if (!b) return 0; ctx.font = '500 15px ' + SANS_T;
  if (ctx.measureText(b).width <= max) { T(b, W / 2, y + 40, 15, '#9a917f', 'center', '500'); return 0; }
  const words = String(b).split(' '); let l1 = '', i = 0; ctx.font = '500 14px ' + SANS_T;
  while (i < words.length && ctx.measureText((l1 ? l1 + ' ' : '') + words[i]).width <= max) l1 += (l1 ? ' ' : '') + words[i++];
  T(l1, W / 2, y + 38, 14, '#9a917f', 'center', '500'); T(words.slice(i).join(' '), W / 2, y + 56, 14, '#9a917f', 'center', '500'); return 18; };
const SERIF_T = '"Didot","Bodoni 72","Bodoni MT","Playfair Display",Georgia,serif', SANS_T = '"Avenir Next","SF Pro Rounded",system-ui,-apple-system,"Segoe UI",sans-serif'; // wie in kit.js
function drawHome() {
  const W = K.W, dy = title(130, G.title.toUpperCase(), G.desc); T(G.min + (G.max > G.min ? '–' + G.max : '') + ' Spieler' + (G.proMax ? ' · Pro-Räume bis ' + G.proMax : '') + (G.noBots ? ' · online mit Freunden' : ' · Bots füllen leere Plätze'), W / 2, 192 + dy, dy ? 13 : 14, '#7d7464', 'center', '500');
  const bw = Math.min(300, W - 80); let y = 260;
  if (G.modes) { roomCfg = null; y = 226 + dy; y += drawModes(y, true) + 30; }
  if (!G.noBots) { btn('Gegen Bots spielen', W / 2, y, bw, 56, () => hostRoom(false), { primary: true, size: 18 }); y += 68; }
  btn('Raum erstellen', W / 2, y, bw, G.noBots ? 56 : 52, () => hostRoom(true), { size: 18, primary: !!G.noBots }); y += G.noBots ? 68 : 64;
  btn('Raum beitreten', W / 2, y, bw, 52, () => { inp = ''; msg = ''; K.go('join'); }, { size: 18 }); y += 66;
  T('Du spielst als ' + myName(), W / 2, y + 10, 14, '#9a917f', 'center', '500');
  if (msg) T(msg, W / 2, y + 40, 15, '#e5718a', 'center', '600');
  if (Net.local) T('Testmodus (lokal)', W / 2, y + 70, 12, '#7d7464', 'center', '500');
}
function typeCode(ch) { if (ch === 'BACK') inp = inp.slice(0, -1); else if (ch === 'ENTER') { if (inp.length === CODE_LEN) joinRoom(inp); } else if (/^[A-Z]$/.test(ch) && inp.length < CODE_LEN) { inp += ch; if (inp.length === CODE_LEN) joinRoom(inp); } }
function drawJoin() {
  const W = K.W; title(110, 'Raum beitreten', 'Code vom Host eingeben');
  const csp = Math.min(52, (W - 32) / CODE_LEN); for (let i = 0; i < CODE_LEN; i++) { const x = W / 2 + (i - (CODE_LEN - 1) / 2) * csp; M.O(x - 22, 190, 44, 64, 12, inp[i] ? '#f4ecd8' : 'rgba(212,175,55,.35)', 1.5); if (inp[i]) T(inp[i], x, 235, 34, '#f4ecd8', 'center', '700'); }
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
  if (G.ownLobby && typeof G.lobby === 'function') { try { G.lobby(LX()); } catch (e) { console.warn(e); } return; }
  const W = K.W; title(110, 'Raum ' + code, isHost ? 'Andere öffnen diese Seite und geben den Code ein' : 'Warte auf den Host …');
  const mx = maxP(), rh = mx > 6 ? 40 : G.modes ? (mx > 4 ? 44 : 48) : 54, bh = mx > 6 ? 34 : G.modes ? (mx > 4 ? 36 : 40) : 44, y0 = G.modes ? 176 + drawModes(176, isHost, true) : 200;
  players.forEach((p, i) => { const y = y0 + i * rh; M.R(W / 2 - 150, y, 300, bh, 12, 'rgba(212,175,55,.07)'); T(p.name + (p.id === me.id ? ' (du)' : ''), W / 2 - 134, y + bh * .64, 17, '#f4ecd8', 'left', '600'); T(p.id === hostId || (isHost && p.id === me.id) ? 'Host' : p.bot ? 'Bot' : '', W / 2 + 134, y + bh * .64, 13, '#9a917f', 'right', '600'); });
  for (let i = players.length; i < mx; i++) M.O(W / 2 - 150, y0 + i * rh, 300, bh, 12, 'rgba(255,255,255,.12)', 1);
  let y = y0 + mx * rh + 26;
  if (isHost) {
    btn('Spiel starten', W / 2, y, 240, 54, () => { if (players.length >= G.min) startGame(); }, { primary: players.length >= G.min, size: 18 }); y += 64;
    btn('Bot hinzufügen', W / 2 - 62, y, 118, 44, () => { if (players.length < mx) { addBot(); lobbyMsg(); } }, { size: 14 });
    btn('Bot entfernen', W / 2 + 62, y, 118, 44, () => { const i = players.map(p => p.bot).lastIndexOf(true); if (i >= 0) { players.splice(i, 1); lobbyMsg(); } }, { size: 14 }); y += 54;
    btn('Link kopieren', W / 2, y, 240, 44, () => { const u = roomLink(); try { navigator.clipboard.writeText(u); msg = 'Link kopiert'; } catch (e) { msg = u; } }, { size: 14 }); y += 50;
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
  const w = over.winner, wins = Array.isArray(over.winners) ? over.winners : [];
  const title = wins.length > 1 ? (wins.some(x => x && x.id === me.id) ? 'Gewonnen (geteilt)' : wins.length + ' Gewinner') : w === me.id ? 'Gewonnen' : w ? nameOf(w) + ' gewinnt' : 'Unentschieden';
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
  if (net && t - syncT > 3000) { syncT = t; if (st) { st.seq = (st.seq || 0) + 1; sendState(); } }
}
let lastT = 0;
function frame(t) {
  K.bg('', '', '', '#d4af37'); const dt = Math.min(.05, lastT ? (t - lastT) / 1000 : .016); lastT = t; const sc = K.scene;
  if (net && t - hbT > 2000) { hbT = t; if (!isHost) send({ t: 'hb', id: me.id }); else if (sc === 'lobby') lobbyMsg(); }
  if (sc === 'home') drawHome(); else if (sc === 'join') drawJoin(); else if (sc === 'wait') drawWait(); else if (sc === 'lobby') drawLobby();
  else if (sc === 'play' && st) {
    if (isHost) hostTick(dt); else if (net && t - lastRecv > 10000) { if (st && K.scene === 'play') { hostGoneAt = hostGoneAt || t; if (t - hostGoneAt > 30000) { msg = 'Der Host hat das Spiel verlassen'; leave(true); return; } } else { msg = 'Verbindung zum Host verloren'; leave(true); return; } }
    else if (lastRecv && t - lastRecv < 5000) hostGoneAt = 0;
    else if (!isHost && net && pendingAct && t - pendingAct.at > 1000) { if (pendingAct.tries >= 5) pendingAct = null; else { pendingAct.tries++; pendingAct.at = t; send({ t: 'act', id: me.id, a: pendingAct.a }); } }
    if (st) { try { G.draw(X(), dt); } catch (e) { console.warn(e); msg = 'Ungültige Daten empfangen'; leave(true); return; } T(G.title + (G.modes && modeOf() !== G.modes[0] ? ' · ' + modeOf().name : '') + (code ? ' · ' + code : ''), K.W / 2, 40, 16, '#9a917f', 'center', '600'); if (over && !G.ownOver) drawOver(); else if (hostGoneAt && !over) drawHostGone(); document.body.classList.toggle('hostgone', !!(hostGoneAt && !over)); }
  }
  if (G.sleep && !(K.scene === 'play' && st)) G.sleep();
  if (G.lobbyOff && K.scene !== 'lobby') G.lobbyOff(); // Spiele mit eigener DOM-Ebene blenden sie außerhalb des Spiels aus
  K.circle(sc === 'home' ? '⌂' : '←', 34, 34, () => { if (sc === 'home') K.home(); else if (sc === 'join') K.go('home'); else leave(); });
}
MP.boot = () => {
  const gid = window.LUX_ID ? LUX_ID(new URLSearchParams(location.search).get('g')) : new URLSearchParams(location.search).get('g');
  G = gid && Object.prototype.hasOwnProperty.call(MP.games, gid) ? MP.games[gid] : null; if (!G) { location.replace('games.html'); return; }
  document.title = G.title + ' online – lux.arcade'; K.typing = true;
  const room = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  K.run(frame, {
    down(m, e) { if (!over && st && G.down) G.down(X(), m, e); },
    move(m, e) { if (!over && st && G.move) G.move(X(), m, e); },
    up(m, e) { if (!over && st && G.up) G.up(X(), m, e); },
    key(e) { if (K.scene === 'join') { if (e.key === 'Backspace') typeCode('BACK'); else if (e.key === 'Enter') typeCode('ENTER'); else if (/^[a-zA-Z]$/.test(e.key)) typeCode(e.key.toUpperCase()); }
      else if (K.scene === 'lobby' && isHost && e.key === 'Enter' && players.length >= G.min && !G.ownLobby) startGame();
      else if (K.scene === 'play' && st && G.key && !over) G.key(X(), e); }
  });
  K.go('home'); if (new RegExp('^[A-Z]{' + CODE_LEN + '}$').test(room)) joinRoom(room);
  /* Direktstart gegen Bots (?los=1): ein Tipp auf der Website genügt. Räume mit Freunden laufen weiter über das Menü. */
  else if (K.auto && !G.noBots) { K.auto = false; hostRoom(false); }
  if (window.Arcade && Arcade.onAuth) Arcade.onAuth(() => { if (isHost && K.scene === 'lobby' && net) { roomMax = 0; roomMax = maxP(); lobbyMsg(); } });
  MP.act = act; MP.gx = gx; MP.debug = () => ({ scene: K.scene, code, isHost, players, st, over, msg });
};
/* Test-Hook (nur für den Node-Harness, keine neue Fähigkeit: onMsg ist ohnehin über
   den Broadcast-Kanal erreichbar). Ermöglicht bösartige Payload-Tests gegen onMsg. */
MP._test = { onMsg, publicState, sanitizeName, okAct, okPlayers, okState, okResult };
})();
