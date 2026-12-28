// lux.arcade – ein Bauschritt für alles:  node tools/build.mjs
// 1. covers.js aus covers/*.webp  2. core.js  3. Spiel-, Kategorie-Seiten und Sitemap  4. Versionsstempel an allen Skripten und Stilen
// Der Stempel (?v=<Hash des Inhalts>) sorgt dafür, dass nach einem Update nie neue Seiten auf alte, noch gecachte Dateien treffen.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { ROOT } from './katalog.mjs';

const run = (f, ...a) => execFileSync(process.execPath, [path.join(ROOT, 'tools', f), ...a], { stdio: 'inherit' });
run('build-covers.mjs', ...process.argv.slice(2)); run('build-core.mjs'); run('build-seo.mjs');

const hashes = new Map();
const hash = f => { if (!hashes.has(f)) { const p = path.join(ROOT, f); hashes.set(f, fs.existsSync(p) ? crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex').slice(0, 8) : null); } return hashes.get(f); };
const pages = ['', 'spiele', 'kategorie'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.html')).map(f => path.join(d, f)));
let n = 0;
for (const f of pages) {
  const alt = fs.readFileSync(path.join(ROOT, f), 'utf8');
  /* ES-Module bleiben ohne Stempel: ihre Importe untereinander tragen auch keinen. */
  let neu = alt.replace(/<(script|link)\b[^>]*>/g, tag => /type="module"|modulepreload/.test(tag) ? tag : tag.replace(/\b(src|href)="(\/?)([\w./-]+\.(?:js|css))(?:\?v=\w+)?"/, (m, a, s, u) => { const h = hash(u); return h ? `${a}="${s}${u}?v=${h}"` : m; }));
  /* Der Startseiten-Würfel wird per import() geholt, sein Standbild per <img>: beide ebenfalls stempeln */
  neu = neu.replace(/\/(wuerfel\.js|icons\/wuerfel\.webp)(?:\?v=\w+)?(?=['"])/g, (m, u) => `/${u}?v=${hash(u)}`);
  /* Nachgeladene Pakete (mp.html, play.html): Die Seite hängt den Stempel aus ihrer Tabelle „const V = {…}“ an. Eingetragen wird jede .js-Datei, die im Seitenskript in einer Zeichenkette steht. */
  neu = neu.replace(/const V = \{[^}]*\};/, () => {
    const skripte = [...neu.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1].replace(/const V = \{[^}]*\};/, '')).join('\n'), namen = new Set();
    for (const [, z] of skripte.matchAll(/'([^'\n]*\.js)'/g)) for (const n of z.split(' ')) if (/^[\w/-]+\.js$/.test(n)) namen.add(n);
    if (/'pack' \+ n /.test(skripte)) for (const n of fs.readdirSync(ROOT).filter(n => /^pack\d+\.js$/.test(n)).sort()) namen.add(n);
    return `const V = {${[...namen].filter(hash).map(n => `'${n}': '${hash(n)}'`).join(', ')}};`;
  });
  if (neu !== alt) { fs.writeFileSync(path.join(ROOT, f), neu); n++; }
}
console.log(`${n} von ${pages.length} Seiten neu gestempelt`);
