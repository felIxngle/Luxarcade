/* Rudelnacht – Bots. Sie sehen exakt das, was ein Mensch auf demselben Platz sieht (offen + geheim + Meldungen),
   und schicken dieselben Eingaben. Kein Zugriff auf fremde Rollen. Ihr Gedächtnis (M) liegt beim Raumgerät. */
import { ROLLEN } from './regeln.js';

export const BOTNAMEN = ['Alma', 'Bruno', 'Clara', 'Dario', 'Edda', 'Fritz', 'Greta', 'Henk', 'Ida', 'Jonas', 'Kaya', 'Levi', 'Mina', 'Nils', 'Olga', 'Pepe'];

export const neuesGedaechtnis = (n, rnd) => ({ sus: Array.from({ length: n }, () => (rnd() - .5) * .7), nr: 0, verl: 0, behauptet: {}, warnt: {}, gemeldet: 0, tag: -1, reden: 0, naechste: 0, geredet: {}, angesprochen: false, wahlUm: 0, nachtUm: 0, nacht: -1, falsch: rnd() < .3, mut: .6 + rnd() * .4, tote: 0 });

const top = (L, f) => L.reduce((a, b) => f(b) > f(a) ? b : a, L[0]);

/* Neues aus Meldungen, Abstimmungen und Todesfällen lernen */
function lerne(M, p, o, g, neu, rnd) {
  const boese = i => o.pl[i].r === 'graupelz' || o.pl[i].r === 'zutraeger';
  for (const e of neu) {
    M.nr = Math.max(M.nr, e.i); if (e.p < 0 || e.g) continue;
    M.geredet[e.p] = o.n; if (e.p === p || e.k !== 'spruch') continue;
    const glaub = Math.max(0, 1 - Math.max(0, M.sus[e.p]) * .5);
    if (e.s === 'wolf' || e.s === 'mensch') {
      const b = M.behauptet[e.p] || (M.behauptet[e.p] = {}); b[e.t] = e.s === 'wolf' ? 1 : 0;
      const gegen = Object.keys(M.behauptet).length > 1 || g.r === 'tuermerin';
      if (g.r === 'tuermerin') M.sus[e.p] += 5; // zwei Türmerinnen gibt es nicht
      else if (e.s === 'wolf') { if (e.t === p) M.sus[e.p] += 3; else M.sus[e.t] += (gegen ? 1.1 : 3.2) * glaub; if (gegen) for (const q in M.behauptet) M.sus[q] += .7; else M.sus[e.p] -= .8; }
      else { if (e.t !== p) M.sus[e.t] -= (gegen ? .4 : 1.6) * glaub; if (!gegen) M.sus[e.p] -= .5; }
    } else if (e.t === p) { M.angesprochen = true; if (e.s !== 'frage' && e.s !== 'vertrauen') M.sus[e.p] += .25; }
    else if (['verdacht', 'still', 'irrte', 'schonte'].includes(e.s)) { M.sus[e.t] += (.28 + rnd() * .2) * glaub; (M.warnt[e.p] = M.warnt[e.p] || []).push(e.t); }
    else if (e.s === 'vertrauen') M.sus[e.t] -= .2 * glaub;
  }
  while (M.verl < o.v.length) {
    const [raus, v] = o.v[M.verl++]; if (raus < 0 || !o.pl[raus].r) continue; const b = o.pl[raus].r === 'graupelz';
    v.forEach((t, i) => { if (t === -2 || i === p || i === raus) return; if (b) M.sus[i] += t === raus ? -.9 : .55; else if (t === raus) M.sus[i] += .3; });
    urteile(M, raus, b);
  }
  o.pl.forEach((q, i) => { if (!q.l && !(M.tote & (1 << i))) { M.tote |= 1 << i; if (q.w !== 'tor') { urteile(M, i, boese(i)); (M.warnt[i] || []).slice(-2).forEach(t => { M.sus[t] += .5; }); if (q.r === 'tuermerin' && M.behauptet[i]) glaube(M, i, 4); } } });
}
function glaube(M, q, w) { const b = M.behauptet[q] || {}; for (const t in b) M.sus[t] += b[t] ? w : -w; }
/* Eine Rolle ist aufgedeckt: stimmten die Behauptungen über diesen Platz? */
function urteile(M, i, boese) { for (const q in M.behauptet) { const b = M.behauptet[q]; if (b[i] === undefined) continue; if (!!b[i] === boese) { M.sus[q] -= 2.5; glaube(M, q, 1.5); } else { M.sus[q] += 5; for (const t in b) M.sus[t] += b[t] ? -2 : 1; } } }

/* Eine Entscheidung, oder null. now/rnd kommen vom Raumgerät. */
export function denke(M, p, o, g, neu, now, rnd) {
  lerne(M, p, o, g, neu, rnd);
  const lebt = o.pl.map((q, i) => i).filter(i => o.pl[i].l), andere = lebt.filter(i => i !== p), rudel = new Set(g.rudel || []), wolf = ROLLEN[g.r].seite === 'rudel';
  if (!o.pl[p].l) return null;
  if (g.seh) for (const t in g.seh) M.sus[t] = g.seh[t] ? 50 : -50;
  const verd = i => M.sus[i], frei = andere.filter(i => !rudel.has(i));
  if (o.ph === 'nacht') {
    if (M.nacht !== o.n) { M.nacht = o.n; M.nachtUm = now + 2500 + rnd() * 6500; }
    if (g.f || now < M.nachtUm) return null;
    if (g.r === 'graupelz' && !g.ruhe) {
      if (g.fest >= 0) return null; const w = Object.entries(g.wahl).filter(([q]) => +q !== p && o.pl[q].l), menschen = [...rudel].filter(i => i !== p && o.pl[i].l && !o.pl[i].b);
      const vorn = w.find(([q]) => !o.pl[q].b) || (menschen.length ? null : w[0]);
      if (vorn) return g.wahl[p] === vorn[1] ? null : { k: 'ziel', t: vorn[1] };
      if (g.wahl[p] !== undefined || (menschen.length && o.rest > 20e3)) return null; // dem Menschen im Rudel den Vortritt lassen
      const seherin = Object.keys(M.behauptet).map(Number).filter(i => o.pl[i].l && !rudel.has(i));
      if (seherin.length && rnd() < .7) return { k: 'ziel', t: seherin[0] };
      return { k: 'ziel', t: top(frei, i => -verd(i) + (M.warnt[i] || []).filter(t => rudel.has(t)).length * .6 + rnd() * 1.2) };
    }
    if (g.r === 'tuermerin') { const neuL = andere.filter(i => !(i in g.seh)); return { k: 'ziel', t: neuL.length ? top(neuL, i => verd(i) + rnd() * .8) : andere[0] }; }
    if (g.r === 'wache' && !g.ruhe) { const ok = lebt.filter(i => i !== g.lw), seherin = Object.keys(M.behauptet).map(Number).filter(i => ok.includes(i) && M.sus[i] < .6); return { k: 'ziel', t: seherin.length ? seherin[0] : top(ok, i => -verd(i) + rnd() * 1.5 + (i === p ? .3 : 0)) }; }
    if (g.r === 'apotheke' && !g.ruhe) {
      if (g.opfer < 0 && o.rest > 6e3) return null;
      if (g.opfer >= 0 && g.tr[0] && (g.opfer === p || rnd() < .75)) return { k: 'trank', art: 'heil' };
      const z = top(andere, verd); if (g.tr[1] && verd(z) > 2.4) return { k: 'trank', art: 'gift', t: z };
      return { k: 'trank', art: 'nichts' };
    }
    return { k: 'ziel', t: top(andere, i => verd(i) + rnd() * .5) };
  }
  if (o.ph === 'tag') {
    if (M.tag !== o.n) { M.tag = o.n; M.reden = rnd() < .25 ? 2 : 1; M.naechste = now + 2500 + rnd() * Math.min(20e3, 3200 * lebt.length); M.angesprochen = false; }
    if (now < M.naechste) return null;
    const sag = a => { M.naechste = now + 6000 + rnd() * 12e3; M.reden--; return Object.assign({ k: 'spruch' }, a); };
    if (M.angesprochen) { M.angesprochen = false; if (rnd() < .7) { M.reden++; return sag(rnd() < .6 || !andere.length ? { s: 'unschuld' } : { s: 'verdacht', t: top(wolf ? frei : andere, i => verd(i) + rnd() * .3) }); } }
    if (M.reden <= 0) return null;
    if (g.r === 'tuermerin') {
      const w = Object.keys(g.seh).map(Number).filter(i => g.seh[i] && o.pl[i].l), h = Object.keys(g.seh).map(Number).filter(i => !g.seh[i] && o.pl[i].l);
      if (w.length && M.gemeldet !== o.n) { M.gemeldet = o.n; return sag({ s: 'wolf', t: w[0] }); }
      if (h.length && M.gemeldet && M.gemeldet !== o.n) { M.gemeldet = o.n; return sag({ s: 'mensch', t: h[h.length - 1] }); }
      if (h.length && rnd() < .3) return sag({ s: 'vertrauen', t: h[0] });
    }
    if (wolf && M.falsch) { // dreiste Lüge: selbst die Türmerin spielen, wenn einer aus dem Rudel wackelt
      const beschuldigt = Object.values(M.behauptet).some(b => Object.keys(b).some(t => b[t] && (rudel.has(+t) || +t === p)));
      if (beschuldigt && !M.behauptet[p]) { M.falsch = false; M.behauptet[p] = {}; const q = Object.keys(M.behauptet).map(Number).filter(i => i !== p && o.pl[i].l && !rudel.has(i)); return sag({ s: 'wolf', t: q.length ? q[0] : top(frei, verd) }); }
    }
    const ziel = top(wolf ? frei : andere, i => verd(i) + rnd() * .5);
    const letzte = o.v[o.v.length - 1];
    if (letzte && letzte[0] >= 0 && rnd() < .6) {
      const [x, v] = letzte, b = o.pl[x].r === 'graupelz';
      if (!b && v[ziel] === x) return sag({ s: 'irrte', t: ziel, u: x });
      if (b && v[ziel] !== x && v[ziel] !== -2) return sag({ s: 'schonte', t: ziel, u: x });
    }
    if (M.geredet[ziel] !== o.n && rnd() < .3 && o.rest < o.dauer * .75) return sag({ s: 'still', t: ziel });
    if (rnd() < .2) { const f = top(andere, i => -verd(i) + rnd() * .5); if (f !== ziel) return sag({ s: 'vertrauen', t: f }); }
    return sag({ s: rnd() < .15 ? 'frage' : 'verdacht', t: ziel });
  }
  if (o.ph === 'wahl') {
    if (g.st !== undefined) return null;
    if (!M.wahlUm) M.wahlUm = now + 2500 + rnd() * 6500; if (now < M.wahlUm) return null; M.wahlUm = 0;
    if (wolf) {
      const z = top(frei, i => verd(i) + rnd() * .3), eng = top(andere, verd);
      if (rudel.has(eng) && verd(eng) > 2.5 && lebt.length > 5 && rnd() < .5) return { k: 'stimme', t: eng }; // verlorenes Rudelmitglied opfern
      return { k: 'stimme', t: z };
    }
    const z = top(andere, i => verd(i) + rnd() * .25);
    return { k: 'stimme', t: verd(z) > (o.n === 1 ? .35 : .1) || rnd() < .5 ? z : -1 };
  }
  return null;
}
