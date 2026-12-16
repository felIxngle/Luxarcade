/* Kritzel-Party: kompaktes Vektorformat für Zeichnungen.
   Eine Zeichnung ist eine Folge von Ereignissen auf einer festen Fläche von 800×600:
     {t:'b', c, s, x, y}   Strich beginnen (Farbe c 0–16, 16 = Radierer; Größe s 0–3)
     {t:'l', p:[x,y,…]}    Punkte an den offenen Strich anhängen (absolute Koordinaten)
     {t:'f', c, x, y}      Fläche füllen
     {t:'u'}               letzte Operation zurücknehmen
     {t:'c'}               alles leeren (rücknehmbar)
   Kodierung: Zahlen als ZigZag-Varint (5 Bit je Zeichen, Bit 6 = „es geht weiter“) in einem
   Base64url-Alphabet; Strichpunkte als Differenz zum vorigen Punkt (meist 1–2 Zeichen).
   Kodierer und Dekodierer haben einen Zustand, damit ein Live-Strom aus Stücken genauso
   dekodiert wie die zusammengesetzte Zeichenkette. Eingehende Daten sind unvertrauenswürdig:
   decode() prüft jedes Feld und liefert bei Fehlern null. */
(function (root) {
'use strict';
const W = 800, H = 600, COLORS = 17, SIZES = 4, MAX_PTS = 4000;
const MAX_LEN = 48000; /* Obergrenze für eine abgegebene Zeichnung (Zeichen) */
const MAX_LIVE = 90000; /* Obergrenze für einen Live-Strom inkl. Rücknahmen */
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VAL = new Int8Array(128).fill(-1); for (let i = 0; i < 64; i++) VAL[AB.charCodeAt(i)] = i;
const zz = n => n >= 0 ? n * 2 : -n * 2 - 1, unzz = v => (v & 1) ? -(v + 1) / 2 : v / 2;
function put(out, n) { let v = zz(n); do { let d = v & 31; v = Math.floor(v / 32); if (v) d |= 32; out.push(AB[d]); } while (v); }
const okXY = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < W && y >= 0 && y < H;
/* Kodierer mit Zustand (letzter Punkt). encode(events) liefert das nächste Stück. */
function encoder() {
  let lx = 0, ly = 0;
  return {
    encode(evs) {
      const out = [];
      for (const e of evs) {
        if (e.t === 'b') { put(out, 0); put(out, e.c); put(out, e.s); put(out, e.x); put(out, e.y); lx = e.x; ly = e.y; }
        else if (e.t === 'l') { const n = e.p.length / 2; if (!n) continue; put(out, 1); put(out, n); for (let i = 0; i < e.p.length; i += 2) { put(out, e.p[i] - lx); put(out, e.p[i + 1] - ly); lx = e.p[i]; ly = e.p[i + 1]; } }
        else if (e.t === 'f') { put(out, 2); put(out, e.c); put(out, e.x); put(out, e.y); }
        else if (e.t === 'u') put(out, 3);
        else if (e.t === 'c') put(out, 4);
      }
      return out.join('');
    }
  };
}
const encode = evs => encoder().encode(evs);
/* Dekodierer: st = {x, y, open} wird fortgeschrieben (für Live-Stücke). */
function decode(str, st) {
  if (typeof str !== 'string' || str.length > MAX_LIVE) return null;
  st = st ? { x: st.x, y: st.y, open: st.open } : { x: 0, y: 0, open: false };
  let i = 0;
  const num = () => { let v = 0, mul = 1, k = 0; for (;;) { if (i >= str.length || k > 5) return NaN; const c = str.charCodeAt(i++), d = c < 128 ? VAL[c] : -1; if (d < 0) return NaN; v += (d & 31) * mul; mul *= 32; k++; if (!(d & 32)) break; } return unzz(v); };
  const evs = [];
  while (i < str.length) {
    const op = num();
    if (op === 0) { const c = num(), s = num(), x = num(), y = num(); if (!(c >= 0 && c < COLORS && Number.isInteger(c)) || !(s >= 0 && s < SIZES && Number.isInteger(s)) || !okXY(x, y)) return null; evs.push({ t: 'b', c, s, x, y }); st.x = x; st.y = y; st.open = true; }
    else if (op === 1) {
      const n = num(); if (!st.open || !Number.isInteger(n) || n < 1 || n > MAX_PTS) return null;
      const p = new Array(n * 2);
      for (let k = 0; k < n; k++) { const dx = num(), dy = num(); if (!Number.isInteger(dx) || !Number.isInteger(dy)) return null; st.x += dx; st.y += dy; if (!okXY(st.x, st.y)) return null; p[k * 2] = st.x; p[k * 2 + 1] = st.y; }
      evs.push({ t: 'l', p });
    }
    else if (op === 2) { const c = num(), x = num(), y = num(); if (!(c >= 0 && c < COLORS - 1 && Number.isInteger(c)) || !okXY(x, y)) return null; evs.push({ t: 'f', c, x, y }); st.open = false; }
    else if (op === 3) { evs.push({ t: 'u' }); st.open = false; }
    else if (op === 4) { evs.push({ t: 'c' }); st.open = false; }
    else return null;
  }
  return { evs, st };
}
/* Ereignisse → Operationsliste (was am Ende zu sehen ist). Rücknahmen werden aufgelöst. */
function ops(evs) {
  const o = [];
  let open = null;
  for (const e of evs) {
    if (e.t === 'b') { open = { t: 's', c: e.c, s: e.s, p: [e.x, e.y] }; o.push(open); }
    else if (e.t === 'l') { if (open) for (const v of e.p) open.p.push(v); }
    else if (e.t === 'f') { open = null; o.push({ t: 'f', c: e.c, x: e.x, y: e.y }); }
    else if (e.t === 'c') { open = null; o.push({ t: 'c' }); }
    else if (e.t === 'u') { open = null; o.pop(); }
  }
  return o;
}
/* Operationsliste → kompakte Ereignisse (ohne Rücknahme-Verlauf, alles vor dem letzten „Leeren“ entfällt). */
function compact(o) {
  let from = 0; for (let k = o.length - 1; k >= 0; k--) if (o[k].t === 'c') { from = k + 1; break; }
  const evs = [];
  for (let k = from; k < o.length; k++) {
    const q = o[k];
    if (q.t === 's') { evs.push({ t: 'b', c: q.c, s: q.s, x: q.p[0], y: q.p[1] }); if (q.p.length > 2) evs.push({ t: 'l', p: q.p.slice(2) }); }
    else if (q.t === 'f') evs.push({ t: 'f', c: q.c, x: q.x, y: q.y });
  }
  return evs;
}
/* Prüft eine abgegebene Zeichnung ('' = leer ist gültig). */
const valid = s => typeof s === 'string' && s.length <= MAX_LEN && (s === '' || decode(s) !== null);
const isEmpty = s => { if (!s) return true; const d = decode(s); return !d || compact(ops(d.evs)).length === 0; };
const api = { W, H, COLORS, SIZES, MAX_LEN, MAX_LIVE, encoder, encode, decode, ops, compact, valid, isEmpty };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KritzelCodec = api;
})(this);
