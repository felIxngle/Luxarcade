// lux.arcade – bündelt die Kopf-Skripte jeder Seite zu einer Datei core.js (eine Anfrage statt fünf → schnellerer Seitenaufbau).
// Aufruf nach jeder Änderung an config.js, depth.js, fx.js, progress.js oder consent.js:  node tools/build-core.mjs
// Jede Datei läuft in einem eigenen try-Block: ein Fehler in einer Datei hält die übrigen nicht auf (wie bei getrennten <script>-Tags).
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FILES = ['config.js', 'depth.js', 'fx.js', 'progress.js', 'consent.js'];
let out = '/* core.js – automatisch erzeugt von tools/build-core.mjs. Nicht hier bearbeiten, sondern in: ' + FILES.join(', ') + ' */\n';
for (const f of FILES) out += `/* ---- ${f} ---- */\ntry {\n${fs.readFileSync(path.join(ROOT, f), 'utf8')}\n} catch (e) { console.error('${f}', e); }\n`;
fs.writeFileSync(path.join(ROOT, 'core.js'), out);
console.log('core.js', Math.round(out.length / 1024) + ' KB aus ' + FILES.length + ' Dateien');
