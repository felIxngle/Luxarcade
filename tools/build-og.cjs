// lux.arcade – erzeugt die Vorschaubilder für geteilte Links: /og/<id>.jpg (1200×630) je Spiel und /og/site.jpg.
// Aufruf: node tools/build-og.cjs   (braucht Playwright mit Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ctx = { window: { LUX_SLUG: { tetris: 'steinschlag', uno: 'letzte-karte' } }, document: { addEventListener() {} }, addEventListener() {} };
vm.runInNewContext(read('catalog.js') + read('covers.js') + ';this.CATALOG = CATALOG; this.C = window.LuxCovers;', ctx);
const { CATALOG, C } = ctx, b64 = f => fs.readFileSync(path.join(ROOT, f)).toString('base64');
const FONT = `@font-face{font-family:"Bricolage Grotesque";src:url(data:font/woff2;base64,${b64('fonts/bricolage-grotesque.woff2')}) format("woff2");font-weight:200 800;font-stretch:75% 100%}@font-face{font-family:"Space Mono";src:url(data:font/woff2;base64,${b64('fonts/space-mono-400.woff2')}) format("woff2")}`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/* Schild links, Name rechts. Spiele ohne gezeichnetes Cover zeigen ihr Spielbild im Rahmen. */
const sign = g => C.art(g) || `<div class="fr" style="background:${C.tone(g)}"><b>${C.num(g)}</b>${fs.existsSync(path.join(ROOT, 'previews', g.slug + '.jpg')) ? `<img src="data:image/jpeg;base64,${b64('previews/' + g.slug + '.jpg')}">` : ''}</div>`;
const page = (left, title, foot) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${FONT}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#0b0a09;color:#f3ebdd;font-family:"Bricolage Grotesque";display:grid;grid-template-columns:auto 1fr;gap:64px;align-items:center;padding:0 72px;overflow:hidden}
.sign{width:386px;height:500px;border-radius:28px;overflow:hidden}.sign svg{display:block;width:100%;height:100%}
.fr{height:100%;padding:28px}.fr b{display:block;font-weight:800;font-size:48px;line-height:1;margin-bottom:36px}.fr img{width:100%;border-radius:12px;display:block}
h1{font-weight:800;font-size:${title.length > 16 ? 76 : title.length > 10 ? 88 : 116}px;line-height:.92;letter-spacing:-.035em;color:#d4af37;margin-bottom:26px;overflow-wrap:break-word;hyphens:auto}p{font:400 26px/1.4 "Space Mono"}p+p{margin-top:34px;font:800 34px "Bricolage Grotesque"}
</style></head><body><div class="sign">${left}</div><div lang="de"><h1>${title}</h1><p>${foot}</p><p>lux.arcade</p></div></body></html>`;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  fs.mkdirSync(path.join(ROOT, 'og'), { recursive: true });
  const shoot = async (file, html) => { await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(ROOT, 'og', file), type: 'jpeg', quality: 84 }); };
  for (const g of CATALOG) await shoot(g.slug + '.jpg', page(sign(g), esc(g.title), g.cat === 'multi' ? 'Online mit Freunden, im Browser.' : 'Kostenlos, im Browser, ohne Download.'));
  await shoot('site.jpg', page(sign(CATALOG.find(g => g.id === 'snake')), 'Nur noch eine Runde.', CATALOG.length + ' Spiele, kostenlos im Browser.'));
  await b.close();
  console.log(CATALOG.length + 1, 'Vorschaubilder erzeugt');
})();
