// lux.arcade – meldet die Cover-Bilder an. Jede Datei covers/<spiel>.webp ist das Vorschaubild des Spiels.
// Aufruf nach dem Hineinkopieren neuer Bilder:  node tools/build-covers.mjs && node tools/build.mjs
// Dateiname: interne ID, Adressname oder Titel des Spiels (chess.webp, schach.webp, steinschlag.webp, vier-gewinnt.webp).
// Bildbeschreibung (alt) und Reihenfolge der Kacheln stehen in tools/cover-texte.json. Fehlt ein Text, gibt es einen einfachen Ersatz und einen Hinweis.
// Mit Ordner als Argument holt das Skript WebP-Dateien und Beschreibungen vorher von dort (Vorlage mit img/*.webp und spiele.js):
//   node tools/build-covers.mjs /pfad/zu/proto
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, CATALOG, sandbox } from './katalog.mjs';

const DIR = path.join(ROOT, 'covers'), TEXTE = path.join(ROOT, 'tools/cover-texte.json');
fs.mkdirSync(DIR, { recursive: true });
const texte = fs.existsSync(TEXTE) ? JSON.parse(fs.readFileSync(TEXTE, 'utf8')) : { reihenfolge: [], alt: {} };
const norm = s => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
const KURZ = { karte: 'uno' };
const find = n => CATALOG.find(g => g.id === n) || CATALOG.find(g => g.id === KURZ[n]) || CATALOG.find(g => norm(g.slug) === norm(n)) || CATALOG.find(g => norm(g.title) === norm(n));
const fehler = [];

const quelle = process.argv[2];
if (quelle) {
  for (const f of fs.readdirSync(path.join(quelle, 'img')).filter(f => f.endsWith('.webp')).sort()) {
    const g = find(f.slice(0, -5)); if (!g) { fehler.push(`${f}: kein Spiel mit diesem Namen`); continue; }
    fs.copyFileSync(path.join(quelle, 'img', f), path.join(DIR, g.slug + '.webp'));
  }
  const js = path.join(quelle, 'spiele.js');
  if (fs.existsSync(js)) for (const x of sandbox(fs.readFileSync(js, 'utf8') + ';this.OUT = SPIELE;').OUT) {
    const g = find(x.id); if (!g) { fehler.push(`spiele.js: ${x.id} unbekannt`); continue; }
    if (x.a) texte.alt[g.id] = String(x.a);
    if (!texte.reihenfolge.includes(g.id)) texte.reihenfolge.push(g.id);
  }
  fs.writeFileSync(TEXTE, JSON.stringify(texte, null, 1) + '\n');
}

/* Breite und Höhe aus dem WebP-Kopf */
function groesse(b) {
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WEBP') return null;
  const t = b.toString('latin1', 12, 16);
  if (t === 'VP8 ') return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
  if (t === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 16383) + 1, ((n >> 14) & 16383) + 1]; }
  if (t === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  return null;
}
/* Kleine Fassungen (covers/480/, erzeugt von tools/cover/klein.py): nur nehmen, wenn sie zum Original passen */
const KLEIN = path.join(DIR, '480'), QUELLE = path.join(KLEIN, 'quelle.json'), quellen = fs.existsSync(QUELLE) ? JSON.parse(fs.readFileSync(QUELLE, 'utf8')) : {};
const sha = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 8);
const kleinVon = (f, h) => quellen[f] === h && fs.existsSync(path.join(KLEIN, f)) ? sha(fs.readFileSync(path.join(KLEIN, f))) : null;
const da = new Map(), ohneKlein = [];
for (const f of fs.readdirSync(DIR).filter(f => f.endsWith('.webp')).sort()) {
  const g = find(f.slice(0, -5)), b = fs.readFileSync(path.join(DIR, f)), m = groesse(b);
  if (!g) { fehler.push(`covers/${f}: kein Spiel mit diesem Namen`); continue; }
  if (!m) { fehler.push(`covers/${f}: keine gültige WebP-Datei`); continue; }
  if (da.has(g.id)) { fehler.push(`covers/${f}: ${g.title} hat schon ${da.get(g.id).f}`); continue; }
  if (m[0] !== m[1] || m[0] < 800) console.warn(`Hinweis: covers/${f} ist ${m.join(' × ')}, vorgesehen sind mindestens 800 × 800 im Quadrat`);
  if (!texte.alt[g.id]) console.warn(`Hinweis: Bildbeschreibung fehlt für ${g.title} (tools/cover-texte.json, alt.${g.id})`);
  const v = sha(b), k = kleinVon(f, v); if (!k) ohneKlein.push(f);
  da.set(g.id, { f, v, k, a: texte.alt[g.id] || `${g.title}, als Objekt gerendert` });
}
if (ohneKlein.length) console.warn(`Hinweis: kleine Fassung fehlt oder ist veraltet (python3 tools/cover/klein.py): ${ohneKlein.join(', ')}`);
if (fehler.length) { console.error('Abbruch:\n  ' + fehler.join('\n  ')); process.exit(1); }
const ids = [...texte.reihenfolge.filter(id => da.has(id)), ...CATALOG.map(g => g.id).filter(id => da.has(id) && !texte.reihenfolge.includes(id))];
fs.writeFileSync(path.join(ROOT, 'covers.js'), `/* Automatisch erzeugt von tools/build-covers.mjs. Spiele mit Cover, in der Reihenfolge der Kacheln: [ID, Adresse, Bildbeschreibung, Prüfsumme der kleinen Fassung in /covers/480/] */
window.LUX_COVERS = [
${ids.map(id => { const c = da.get(id); return JSON.stringify([id, `/covers/${encodeURIComponent(c.f)}?v=${c.v}`, c.a, ...(c.k ? [c.k] : [])]); }).join(',\n')}
];
`);
console.log(`${ids.length} Cover angemeldet, ${CATALOG.length - ids.length} Spiele zeigen noch ihr Symbol`);
