/* Rudelnacht – Raum. Ein Gerät (wer den Raum aufmacht) führt das Spiel, alle anderen schicken Eingaben und bekommen Ansichten.
   Beide Seiten liefern der Oberfläche dasselbe Modell, auch das Raumgerät selbst: Die Oberfläche sieht nie den ganzen Spielstand.

   Was mitlesende Dritte und Mitspieler sehen können: dass jemand sendet, nicht was. Nachts sendet jedes Gerät im festen Takt
   ein gleich großes Paket, egal ob etwas getippt wurde, und das Raumgerät antwortet im selben Takt allen gleich lang.
   Was das Raumgerät technisch sehen könnte: alles. Es kennt die Rollen, weil es sie austeilt. Die Oberfläche zeigt sie nicht an,
   aber wer dort die Entwicklerwerkzeuge öffnet, käme heran. Das ließe sich nur mit einem Server verhindern. */
import * as K from './krypto.js';
import * as R from './regeln.js';
import { denke, neuesGedaechtnis, BOTNAMEN } from './bots.js';

const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ', LEN = 7, TAKT = 2000;
export const codeOk = c => typeof c === 'string' && c.length === LEN && [...c].every(x => AB.includes(x));
export const CODE_LEN = LEN;
const zufall = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const neuerCode = () => { let s = ''; while (s.length < LEN) for (const v of crypto.getRandomValues(new Uint8Array(12))) if (v < 240 && s.length < LEN) s += AB[v % 24]; return s; };
export const saubererName = v => R.saubererText(v).slice(0, 14) || 'Gast';
const okId = v => typeof v === 'string' && /^[a-z0-9]{12}$/.test(v), okB = (v, n = 60000) => typeof v === 'string' && v.length > 20 && v.length < n && /^[\w-]+$/.test(v), okPub = v => typeof v === 'string' && /^[\w-]{87}$/.test(v);
const jetzt = () => performance.now();
let zaehler = 0; const naechste = () => (zaehler = Math.max(zaehler + 1, Date.now()));

const lager = (art, k, v) => { try { const s = art === 's' ? sessionStorage : localStorage; if (v === undefined) return JSON.parse(s.getItem(k)); if (v === null) s.removeItem(k); else s.setItem(k, JSON.stringify(v)); } catch (e) {} return null; };

/* Kanal mit Wiederaufbau: bricht die Verbindung ab, wird sie mit kleiner Pause neu geöffnet. */
function kanal(code, empfang, status) {
  let h = null, zu = false, t = 0, versuch = 0;
  const auf = () => { if (zu) return; const mein = h = Net.open('rn' + code, m => { if (h === mein) empfang(m); }, s => { if (zu || h !== mein) return; if (s === 'ok') { versuch = 0; status('ok'); } else { status('weg'); clearTimeout(t); t = setTimeout(() => { try { mein.close(); } catch (e) {} auf(); }, Math.min(8000, 1200 * ++versuch)); } }); };
  auf();
  return { send: o => h && h.send(o), zu() { zu = true; clearTimeout(t); try { h && h.close(); } catch (e) {} } };
}
/* Nachrichten der Reihe nach verarbeiten (Entschlüsseln ist asynchron) */
const reihe = f => { let p = Promise.resolve(); return m => { p = p.then(() => f(m)).catch(() => {}); return p; }; };

/* ================= Raumgerät ================= */
const setzen = (k, v) => v instanceof Set ? { __s: [...v] } : v === Infinity ? '__inf' : typeof v === 'function' ? undefined : v;
const holen = (k, v) => v && typeof v === 'object' && Array.isArray(v.__s) ? new Set(v.__s) : v === '__inf' ? Infinity : v;
export const hostStand = () => { const s = lager('s', 'rn-host'); return s && Date.now() - s.zeit < 45 * 60e3 ? s : null; };
export const vergissHost = () => lager('s', 'rn-host', null);

export async function oeffneRaum({ name, solo, groesse, cfg, weiter, melde }) {
  const alt = weiter || null, krypto = K.moeglich();
  if (!solo && !krypto) throw new Error('krypto');
  const ident = solo ? null : await K.neueIdentitaet(alt && alt.ek), sig = solo ? null : await K.neueSignatur(alt && alt.sk);
  const code = solo ? '' : alt ? alt.code : neuerCode(), gkRoh = solo ? '' : alt ? alt.gk : K.neuerRaumschluessel(), gk = solo ? null : await K.raumSchluessel(gkRoh);
  const fp = solo ? '' : await K.fingerabdruck(code, ident.pub, sig.pub), ichId = solo ? 'ich' : ident.id;
  let leute = [{ id: ichId, name: saubererName(name), da: true }], ziel = groesse || 8, S = null, M = [], plaetze = [];
  cfg = R.okCfg(cfg) ? cfg : { ...R.STANDARD };
  let uhr = 0, letzte = jetzt(), tempo = 1, zu = false, netz = 'ok', kan = null;
  let v = 1, vGesendet = 0, chatGesendet = 0, geistGesendet = 0, sendeUm = 0, pingUm = 0, botUm = 0, sichern = 0, gesichert = 0, sv = -1;
  if (alt) {
    zaehler = Math.max(zaehler, alt.z || 0); cfg = alt.cfg; ziel = alt.ziel; v = (alt.v || 1) + 5; leute = alt.leute.map(l => ({ ...l, da: l.id === ichId, seh: jetzt() }));
    for (const l of leute) if (l.pub && !solo) l.key = await K.paarSchluessel(ident, l.pub, code, ident.pub, l.pub);
    if (alt.S) { try { const d = JSON.parse(alt.S, holen); S = d.S; M = d.M; plaetze = d.P; uhr = d.U; S.rnd = zufall; } catch (e) { S = null; } }
  }
  const gaeste = () => leute.filter(l => l.id !== ichId && l.key), gesamt = () => Math.max(ziel, leute.length, R.MIN);
  const platz = id => plaetze.indexOf(id);

  function speichern() {
    const o = { zeit: Date.now(), solo: !!solo, code, gk: gkRoh, ek: ident && ident.jwk, sk: sig && sig.jwk, cfg, ziel, v, z: zaehler, leute: leute.map(({ id, name, pub }) => ({ id, name, pub })) };
    if (S) o.S = JSON.stringify({ S, M, P: plaetze, U: uhr }, setzen); lager('s', 'rn-host', o);
  }
  /* ---- Modell für die eigene Oberfläche: nur die Ansicht des eigenen Platzes ---- */
  function modell() {
    const p = platz(ichId), m = { host: true, solo: !!solo, code, link: solo ? '' : verweis(code, fp), netz, lobby: { leute: leute.map(l => ({ id: l.id, name: l.name, da: l.da })), ziel: gesamt(), cfg, host: ichId }, ich: ichId, tempo };
    if (S) { m.platz = p; m.o = R.offen(S, uhr); m.g = R.geheim(S, p); m.bis = jetzt() + m.o.rest / tempo; m.chat = R.meldungen(S, p, 0); m.o.pl.forEach((q, i) => { const l = leute.find(x => x.id === plaetze[i]); if (l) q.b = 0; if (l && S.pl[i].bot) q.x = 1; }); if (S.phase === 'ende') m.punkte = R.punkte(S, p); }
    return m;
  }
  const zeige = () => { if (!zu) melde(modell()); };
  const aendere = () => { v++; sichern = 1; zeige(); };

  /* ---- Senden ---- */
  const offenPaket = async (t, o) => { o.c = naechste(); const b = await K.schliesse(gk, t, o); return { t, b, s: await K.signiere(sig, code + t + b) }; };
  async function sendeStand() {
    if (solo || !kan || !gaeste().length) { vGesendet = v; return; }
    const meinV = v; vGesendet = v;
    const o = { v: meinV, host: ichId, leute: leute.map(l => [l.id, l.name, l.da ? 1 : 0]), ziel: gesamt(), cfg };
    if (S) { o.o = R.offen(S, uhr); o.o.pl.forEach((q, i) => { const l = leute.find(x => x.id === plaetze[i]); if (l) { q.b = 0; if (S.pl[i].bot) q.x = 1; } }); o.P = plaetze; }
    kan.send(await offenPaket('st', o));
    if (S) {
      const g = gaeste().filter(l => platz(l.id) >= 0), inhalt = g.map(l => { const p = platz(l.id), e = { v: meinV, c: naechste(), g: R.geheim(S, p) }; if (S.phase === 'ende') e.pt = R.punkte(S, p); return e; });
      const len = Math.max(508, ...inhalt.map(K.laenge)) + 4, bs = {}; // alle gleich lang
      for (let i = 0; i < g.length; i++) bs[g[i].id] = await K.schliesse(g[i].key, 'pr', inhalt[i], 256, Math.ceil(len / 256) * 256);
      if (g.length) kan.send({ t: 'pr', bs });
    }
  }
  async function sendeMeldungen(ab) {
    if (solo || !kan || !S) return; const alle = S.chat.filter(e => !e.g), neu = alle.filter(e => e.i > ab).slice(-120); if (!neu.length) return;
    const vor = alle.filter(e => e.i < neu[0].i).pop(); chatGesendet = Math.max(chatGesendet, neu[neu.length - 1].i);
    kan.send(await offenPaket('ch', { vor: vor ? vor.i : 0, m: neu }));
  }
  async function sendeGeister(ab) {
    const neu = S.chat.filter(e => e.g && e.i > ab).slice(-40); if (!neu.length) return; geistGesendet = Math.max(geistGesendet, neu[neu.length - 1].i);
    const bs = {}; for (const l of gaeste()) { const p = platz(l.id); if (p >= 0 && !S.pl[p].lebt) bs[l.id] = await K.schliesse(l.key, 'gh', { c: naechste(), m: neu }); }
    if (Object.keys(bs).length && kan) kan.send({ t: 'gh', bs });
  }

  /* ---- Empfangen ---- */
  const beitritte = []; let fremdUm = 0;
  const empfange = reihe(async m => {
    if (zu || !m || typeof m.t !== 'string' || !okId(m.id)) return;
    const t = jetzt();
    if (m.t === 'hi' || m.t === 'jo') { while (beitritte.length && t - beitritte[0] > 10e3) beitritte.shift(); if (beitritte.length >= 40) return; beitritte.push(t); }
    if (m.t === 'hi') { kan.send({ t: 'ke', p: ident.pub, s: sig.pub, an: m.id }); return; }
    if (m.t === 'jo') {
      if (!okPub(m.p) || !okB(m.b, 2000) || await K.kennung(m.p) !== m.id || m.id === ichId) return;
      let l = leute.find(x => x.id === m.id); const key = l ? l.key : await K.paarSchluessel(ident, m.p, code, ident.pub, m.p), d = await K.oeffne(key, 'jo', m.b);
      if (!d || !Number.isInteger(d.c) || (l && d.c <= (l.c || 0))) return;
      const antwort = async o => kan.send({ t: 'we', id: m.id, b: await K.schliesse(key, 'we', Object.assign({ c: naechste() }, o)) });
      if (!l) {
        if (S) return antwort({ nein: 'laeuft' }); if (leute.length >= R.MAX) return antwort({ nein: 'voll' });
        let n = saubererName(d.n), i = 2; const basis = n; while (leute.some(x => x.name.toLowerCase() === n.toLowerCase())) n = basis.slice(0, 11) + ' ' + i++;
        l = { id: m.id, name: n, pub: m.p, key }; leute.push(l);
      }
      l.c = d.c; l.da = true; l.seh = t; l.v = 0; l.cp = 0; l.cg = 0; l.nachUm = 0; if (S && platz(l.id) >= 0) S.pl[platz(l.id)].bot = false;
      await antwort({ gk: gkRoh }); aendere(); await sendeStand(); return;
    }
    const l = leute.find(x => x.id === m.id); if (!l) { if (m.t === 'fr' && t > fremdUm) { fremdUm = t + 4000; v++; } return; } // war länger weg und ist hier nicht mehr gemeldet: Stand schicken, dann meldet es sich neu an
    if (!l.key || !okB(m.b, 6000)) return;
    const d = await K.oeffne(l.key, 'fr', m.b); if (!d || !Number.isInteger(d.c) || d.c <= (l.c || 0)) return; // Wiederholung
    l.c = d.c; l.seh = t; const p = platz(l.id);
    if (d.tschuess) { if (S) { if (p >= 0) S.pl[p].bot = true; l.da = false; } else leute = leute.filter(x => x !== l); aendere(); return; }
    if (!l.da) { l.da = true; if (S && p >= 0) S.pl[p].bot = false; aendere(); }
    if (Number.isInteger(d.v)) l.v = d.v; if (Number.isInteger(d.cp)) l.cp = d.cp; if (Number.isInteger(d.cg)) l.cg = d.cg;
    if (d.a && S && p >= 0) R.handle(S, p, d.a, uhr);
  });

  /* ---- Takt ---- */
  let beschaeftigt = false;
  const lauf = setInterval(async () => {
    if (zu) return; const t = jetzt(); let dt = t - letzte; letzte = t;
    if (dt > 3000) { dt = 250; for (const l of leute) l.seh = t; } // Gerät war weg (Bildschirm aus): Spiel hat pausiert
    if (S) {
      uhr += dt * tempo; const v0 = S.v; R.tick(S, uhr);
      if (t > botUm) { botUm = t + 400 / tempo; const o = R.offen(S, uhr); for (let p = 0; p < S.pl.length; p++) if (S.pl[p].bot) { const a = denke(M[p], p, o, R.geheim(S, p), R.meldungen(S, p, M[p].nr), uhr, zufall); if (a) R.handle(S, p, a, uhr); } }
      if (S.v !== v0 || S.v !== sv) { sv = S.v; aendere(); }
    }
    for (const l of gaeste()) { const weg = t - (l.seh || 0); if (weg > (S ? 40e3 : 20e3) && l.da) { l.da = false; const p = platz(l.id); if (S && p >= 0) S.pl[p].bot = true; aendere(); } else if (!S && weg > 120e3) { leute = leute.filter(x => x !== l); aendere(); } }
    if (sichern && t > gesichert + 1500) { gesichert = t; sichern = 0; speichern(); }
    if (solo || beschaeftigt || !kan) return; beschaeftigt = true;
    try {
      const nacht = S && S.phase === 'nacht';
      if (nacht ? t > sendeUm : v !== vGesendet || t > sendeUm) {
        const g = gaeste().filter(l => l.da), alt2 = g.some(l => (l.v || 0) < vGesendet && t - (l.nachUm || 0) > 5000);
        if (v !== vGesendet || alt2) { if (alt2) g.forEach(l => { l.nachUm = t; }); await sendeStand(); }
        if (S) {
          const off = S.chat.filter(e => !e.g).pop(), ge = S.chat.filter(e => e.g).pop();
          if (off && off.i > chatGesendet) await sendeMeldungen(chatGesendet);
          else { const f = g.filter(l => off && (l.cp || 0) < off.i && t - (l.chUm || 0) > 5000); if (f.length) { f.forEach(l => { l.chUm = t; }); await sendeMeldungen(Math.min(...f.map(l => l.cp || 0))); } }
          if (ge && ge.i > geistGesendet) await sendeGeister(geistGesendet);
          else if (ge) { const f = g.filter(l => { const p = platz(l.id); return p >= 0 && !S.pl[p].lebt && (l.cg || 0) < ge.i && t - (l.geUm || 0) > 5000; }); if (f.length) { f.forEach(l => { l.geUm = t; }); await sendeGeister(Math.min(...f.map(l => l.cg || 0))); } }
        }
        sendeUm = t + (nacht ? TAKT : 400);
      }
      if (t > pingUm) { pingUm = t + 5000; if (gaeste().length) kan.send(await offenPaket('pi', { v: vGesendet })); }
    } catch (e) { console.warn(e); } finally { beschaeftigt = false; }
  }, 120);

  if (!solo) kan = kanal(code, empfange, s => { netz = s; zeige(); });
  const raum = {
    host: true, eingabe(a) { if (!S) return false; const ok = R.handle(S, platz(ichId), a, uhr); if (ok) { sv = S.v; aendere(); } return ok; },
    start() {
      const n = gesamt(); if (S && S.phase !== 'ende') return; const namen = new Set(leute.map(l => l.name.toLowerCase())), vorrat = BOTNAMEN.filter(b => !namen.has(b.toLowerCase())).sort(() => zufall() - .5);
      let sp = leute.map(l => ({ id: l.id, name: l.name, bot: !l.da })); while (sp.length < n) sp.push({ id: 'bot' + sp.length, name: vorrat.pop() || 'Bot ' + sp.length, bot: true });
      for (let i = sp.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [sp[i], sp[j]] = [sp[j], sp[i]]; }
      plaetze = sp.map(s => s.id); tempo = 1; S = R.neuesSpiel(sp, cfg, uhr, zufall); M = sp.map(() => neuesGedaechtnis(n, zufall)); chatGesendet = geistGesendet = 0; leute.forEach(l => { l.cp = l.cg = 0; }); aendere();
    },
    lobby() { if (S && S.phase !== 'ende' && !solo) return; S = null; plaetze = []; leute = leute.filter(l => l.da); aendere(); },
    setze(o) { if (S) return; if (Number.isInteger(o.ziel)) ziel = Math.max(R.MIN, leute.length, Math.min(R.MAX, o.ziel)); if (o.cfg && R.okCfg(o.cfg)) cfg = o.cfg; aendere(); },
    entferne(id) { if (S || id === ichId) return; const l = leute.find(x => x.id === id); if (!l) return; leute = leute.filter(x => x !== l); if (l.key) K.schliesse(l.key, 'we', { c: naechste(), nein: 'entfernt' }).then(b => kan.send({ t: 'we', id, b })); aendere(); },
    schneller(x) { if (solo) { tempo = x; zeige(); } },
    async verlasse() { if (zu) return; vergissHost(); clearInterval(lauf); if (kan) { try { kan.send(await offenPaket('zu', {})); } catch (e) {} setTimeout(() => kan.zu(), 300); } zu = true; }
  };
  addEventListener('pagehide', () => { if (!zu) speichern(); });
  speichern(); setTimeout(zeige, 0); return raum;
}

const verweis = (code, fp) => location.origin + location.pathname + '?room=' + code + (Net.local ? '&local' : '') + (fp ? '#k=' + fp : '');

/* ================= Gast ================= */
/* Eigene Kennung je Raum merken, damit ein Neuladen denselben Platz zurückbringt. Ein zweiter Tab ist ein zweiter Mensch (Web Locks). */
const sperre = (name, warte) => new Promise(ok => { if (!navigator.locks) return ok(false); let fertig = false; const c = new AbortController(); const t = setTimeout(() => { if (!fertig) { fertig = true; c.abort(); ok(false); } }, warte);
  navigator.locks.request(name, { signal: c.signal }, () => { clearTimeout(t); if (fertig) return; fertig = true; ok(true); return new Promise(() => {}); }).catch(() => { if (!fertig) { fertig = true; ok(false); } }); });
async function gastIdentitaet(code) {
  const k = 'rn-ich-' + code, frisch = o => o && o.jwk && Date.now() - o.zeit < 6 * 3600e3;
  try { for (let i = localStorage.length - 1; i >= 0; i--) { const n = localStorage.key(i); if (n && n.startsWith('rn-ich-') && !frisch(lager('l', n))) localStorage.removeItem(n); } } catch (e) {}
  for (const [art, warte] of [['s', 1500], ['l', 120]]) {
    const o = lager(art, k); if (!frisch(o)) continue;
    try { const id = await K.neueIdentitaet(o.jwk); if ((!navigator.locks && art === 's') || await sperre('rn-' + id.id, warte)) { lager('s', k, o); return id; } } catch (e) {}
  }
  const id = await K.neueIdentitaet(), o = { jwk: id.jwk, id: id.id, zeit: Date.now() }; lager('s', k, o); lager('l', k, o); sperre('rn-' + id.id, 500); return id;
}
/* Direkt zurück an den alten Platz? Nach Neuladen ja; aus einem neuen Tab nur, wenn kein anderer Tab dort gerade spielt */
export async function kannZurueck(code) {
  if (lager('s', 'rn-ich-' + code)) return true; const o = lager('l', 'rn-ich-' + code); if (!o || !o.id || Date.now() - o.zeit > 6 * 3600e3 || !navigator.locks) return false;
  try { return !(await navigator.locks.query()).held.some(l => l.name === 'rn-' + o.id); } catch (e) { return false; }
}

export async function tritteBei({ code, fp, name, melde, ende }) {
  if (!K.moeglich()) throw new Error('krypto');
  const ident = await gastIdentitaet(code);
  let phase = 'suche', hostPub = '', pruef = null, key = null, gk = null, zu = false, netz = 'ok', gestoert = false, wartet = '';
  let c = {}, stand = null, priv = null, bis = 0, pt = 0, meld = new Map(), cp = 0, cg = 0, v = 0, pv = 0, schlange = [], anfang = jetzt(), hiUm = 0, frUm = 0, hoerte = jetzt(), fremd = false;
  const leer = () => { meld = new Map(); cp = cg = 0; };
  function modell() {
    const m = { host: false, lange: jetzt() - anfang > 5000, code, link: '', netz: gestoert || netz !== 'ok' ? 'weg' : 'ok', phase, wartet, ich: ident.id };
    if (stand) { m.lobby = { leute: stand.leute.map(([id, n, da]) => ({ id, name: n, da: !!da })), ziel: stand.ziel, cfg: stand.cfg, host: stand.host };
      if (stand.o && priv) { m.platz = stand.P.indexOf(ident.id); m.o = stand.o; m.g = priv; m.bis = bis; m.chat = [...meld.values()].sort((a, b) => a.i - b.i); m.punkte = pt; if (m.platz < 0) { m.o = null; } } }
    return m;
  }
  const zeige = () => { if (!zu) melde(modell()); };
  const schluss = grund => { if (zu) return; zu = true; clearInterval(lauf); setTimeout(() => kan.zu(), 200); ende(grund); };
  const vergiss = () => { lager('s', 'rn-ich-' + code, null); lager('l', 'rn-ich-' + code, null); };
  const neuer = (art, d) => { if (!Number.isInteger(d.c) || d.c <= (c[art] || 0)) return false; c[art] = d.c; return true; };
  const okMeld = e => e && Number.isInteger(e.i) && typeof e.x === 'string' && e.x.length <= 220 && Number.isInteger(e.p);

  const empfange = reihe(async m => {
    if (zu || !m || typeof m.t !== 'string') return;
    if (m.t === 'ke') {
      if (key || m.an !== ident.id || !okPub(m.p) || !okPub(m.s)) return;
      if (fp && await K.fingerabdruck(code, m.p, m.s) !== fp) { fremd = true; return; } // nicht das Raumgerät aus dem Einladungslink
      hostPub = m.p; pruef = await K.pruefSchluessel(m.s); key = await K.paarSchluessel(ident, m.p, code, m.p, ident.pub); phase = 'beitritt'; hiUm = 0; hoerte = jetzt(); return;
    }
    if (!key) return;
    if (m.t === 'we') {
      if (m.id !== ident.id || !okB(m.b, 4000)) return; const d = await K.oeffne(key, 'we', m.b); if (!neuer('we', d)) return; hoerte = jetzt();
      if (d.nein === 'laeuft') { wartet = 'laeuft'; hiUm = jetzt() + 4000; zeige(); return; }
      if (d.nein) { vergiss(); schluss(d.nein); return; }
      gk = await K.raumSchluessel(d.gk); wartet = ''; phase = 'drin'; frUm = 0; return;
    }
    if (!gk) return;
    if (m.t === 'pr' || m.t === 'gh') {
      if (!m.bs || !okB(m.bs[ident.id])) return; const d = await K.oeffne(key, m.t, m.bs[ident.id]); if (!neuer(m.t, d)) return; hoerte = jetzt();
      if (m.t === 'gh') { d.m.filter(okMeld).forEach(e => { meld.set(e.i, e); cg = Math.max(cg, e.i); }); }
      else { priv = d.g; pv = d.v; pt = Number.isInteger(d.pt) ? d.pt : 0; }
      if (stand && pv === v) zeige(); return;
    }
    if (!['st', 'ch', 'pi', 'zu'].includes(m.t) || !okB(m.b, 90000) || !okB(m.s, 200) || !await K.stimmtSignatur(pruef, m.s, code + m.t + m.b)) return;
    const d = await K.oeffne(gk, m.t, m.b); if (!neuer(m.t, d)) return; hoerte = jetzt(); if (gestoert) { gestoert = false; zeige(); }
    if (m.t === 'zu') { vergiss(); schluss('zu'); }
    else if (m.t === 'st') {
      if (!Array.isArray(d.leute) || (d.o && !Array.isArray(d.o.pl))) return;
      if (!d.o || (stand && stand.o && d.o.ph === 'karten' && stand.o.ph !== 'karten')) { leer(); priv = null; }
      if (!d.leute.some(l => l[0] === ident.id)) { phase = 'beitritt'; anfang = jetzt(); hiUm = 0; return; }
      stand = d; v = d.v; if (d.o) bis = jetzt() + d.o.rest; if (!d.o || pv === v) zeige();
    } else if (m.t === 'ch') { d.m.filter(okMeld).forEach(e => meld.set(e.i, e)); if (d.m.length && d.vor <= cp) cp = Math.max(cp, d.m[d.m.length - 1].i); zeige(); }
  });
  const kan = kanal(code, empfange, s => { netz = s; if (s === 'ok') hiUm = 0; zeige(); });
  let sendet = false;
  const frage = async (a, extra) => { const o = Object.assign({ c: naechste(), v: Math.min(v, stand && stand.o ? pv : v), cp, cg }, extra); if (a) o.a = a; kan.send({ t: 'fr', id: ident.id, b: await K.schliesse(key, 'fr', o, 256) }); };
  const lauf = setInterval(async () => {
    if (zu || sendet) return; const t = jetzt(); sendet = true;
    try {
      if (phase !== 'drin') {
        if (t > hiUm) { hiUm = t + (wartet ? 5000 : 1100); if (phase === 'suche' && (zeige(), true)) kan.send({ t: 'hi', id: ident.id }); else kan.send({ t: 'jo', id: ident.id, p: ident.pub, b: await K.schliesse(key, 'jo', { n: name, c: naechste() }) }); }
        if (!wartet && t - anfang > (fremd ? 9e3 : fp ? 90e3 : 25e3)) schluss(fremd ? 'fremd' : 'unbekannt'); else if (wartet && t - hoerte > 30e3) schluss('zu');
      } else {
        const nacht = stand && stand.o && stand.o.ph === 'nacht';
        if (nacht) { if (t > frUm) { frUm = t + TAKT; await frage(schlange.shift()); } } // fester Takt, gleiche Länge, auch ohne Eingabe
        else if (schlange.length) { frUm = t + 5000; await frage(schlange.shift()); }
        else if (t > frUm) { frUm = t + 5000; await frage(); }
        if (t - hoerte > 14e3 && !gestoert) { gestoert = true; zeige(); }
        if (t - hoerte > 300e3) schluss('zu');
      }
    } catch (e) { console.warn(e); } finally { sendet = false; }
  }, 100);
  const wach = () => { if (!document.hidden) { hoerte = Math.max(hoerte, jetzt() - 13e3); frUm = 0; } };
  document.addEventListener('visibilitychange', wach);
  setTimeout(zeige, 0);
  return { host: false, eingabe(a) { if (schlange.length < 4) schlange.push(a); return true; },
    async verlasse() { if (zu) return; zu = true; clearInterval(lauf); try { if (gk) await frage(null, { tschuess: 1 }); } catch (e) {} vergiss(); setTimeout(() => kan.zu(), 300); } };
}
