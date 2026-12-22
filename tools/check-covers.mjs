// lux.arcade – prüft die Automatenschilder: eindeutige Nummern, Kontrast, keine doppelten Cover, alle Buchstaben des Namens vorhanden.
// Aufruf: node tools/check-covers.mjs   (Fehler → Abbruch mit Code 1)
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ctx = { window: {}, document: { addEventListener() {} }, addEventListener() {} };
vm.runInNewContext(read('config.js').split('/* document.write')[0] + read('catalog.js') + read('covers.js') + ';this.G = CATALOG; this.C = window.LuxCovers;', Object.assign(ctx, { document: { addEventListener() {} } }));
const { G, C } = ctx, bad = [];
const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
for (const [k, t] of Object.entries(C.TONE)) { const v = cr(C.IVORY, t), z = cr(C.GOLD, t); console.log(k.padEnd(8), 'Elfenbein', v.toFixed(2), '· Gold (nur Zeichnung)', z.toFixed(2)); if (v < 4.5) bad.push(k + ': Schrift unter 4,5'); if (z < 3) bad.push(k + ': Gold unter 3'); }
if (new Set(G.map(g => g.num)).size !== G.length) bad.push('Nummern doppelt');
if (new Set(G.map(g => g.slug)).size !== G.length) bad.push('Adressnamen doppelt');
const seen = new Map();
for (const g of G) { const svg = C.art(g); if (!svg) { if (!fs.existsSync(path.join(ROOT, 'previews', g.slug + '.jpg'))) bad.push(g.id + ': Spielbild fehlt'); continue; }
  const a = C.ART[g.id], texts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]), body = svg.replace(/<text x="12".*?<\/text>/, '').replace(/#[0-9a-f]{6}/g, '');
  if (texts[0] !== C.num(g)) bad.push(g.id + ': Nummer falsch');
  const want = [...a.name].sort().join(''), have = [...texts.slice(1).join('')].filter(c => a.name.includes(c)).sort().join('');
  if (g.id === 'reaction' ? want.replace('O', '') !== have : want !== have) bad.push(`${g.id}: Buchstaben ${have} statt ${want}`); // bei Reaktion ist das O die Lampe
  if (a.name !== g.title.toUpperCase().replace(/[^A-ZÄÖÜ0-9]/g, '')) bad.push(g.id + ': Covername passt nicht zum Titel');
  if (seen.has(body)) bad.push(`${g.id} sieht aus wie ${seen.get(body)}`); seen.set(body, g.id); }
console.log(seen.size + ' gezeichnete Cover, ' + (G.length - seen.size) + ' Spielbilder im Rahmen');
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
