// Gemeinsam für die Bau-Skripte: liest config.js (Adressnamen) und catalog.js.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const sandbox = code => { const c = { window: {}, document: { addEventListener() {} }, addEventListener() {} }; vm.runInNewContext(code, c); return c; };
const slugs = fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8').match(/^window\.LUX_SLUG = .*$/m)[0];
export const CATALOG = sandbox(slugs + '\n' + fs.readFileSync(path.join(ROOT, 'catalog.js'), 'utf8') + '\n;this.CATALOG = CATALOG;').CATALOG;
