// lux.arcade – Vorschaubilder für geteilte Links: /og/<spiel>.jpg (1200×630) je Spiel und /og/site.jpg.
// Mit Cover zeigt das Bild das Objekt, ohne Cover nur Name und Nummer.
// Aufruf: node tools/build-og.cjs [id …]   (braucht Playwright mit Chromium; ohne IDs alle)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ctx = { window: {} }; vm.runInNewContext(read('covers.js'), ctx);
const COVER = new Map(ctx.window.LUX_COVERS.map(c => [c[0], c[1].split('?')[0]]));
const uri = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(ROOT, decodeURIComponent(f))).toString('base64');
const FONT = uri('fonts/ysabeau-office.woff2', 'font/woff2');
const page = (id, title, sub, nr) => `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><style>
@font-face{font-family:Y;src:url(${FONT});font-weight:1 1000}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#0d0c0b;color:#ece5d8;font:300 34px/1.35 Y;position:relative;overflow:hidden}
.m{position:absolute;left:72px;top:58px;font-size:38px;font-weight:500}.m i{font-style:normal;color:#c9a55f}
.t{position:absolute;left:72px;bottom:62px;width:560px}h1{font-weight:300;font-size:104px;line-height:1;letter-spacing:-.025em;margin:0 0 20px -.03em;hyphens:none}p{color:#a39c8f;font-weight:400}
img{position:absolute;right:-20px;top:-15px;width:660px;height:660px;-webkit-mask-image:radial-gradient(closest-side,#000 60%,transparent 99%)}
.n{position:absolute;right:64px;top:50%;transform:translateY(-52%);font-size:470px;line-height:.8;font-weight:100;letter-spacing:-.04em;color:#332e26}
</style></head><body>${COVER.has(id) ? `<img src="${uri(COVER.get(id), 'image/webp')}">` : `<div class="n">${nr}</div>`}<div class="m">lux<i>.</i>arcade</div><div class="t"><h1>${title}</h1><p>${sub}</p></div>
<script>(() => { const h = document.querySelector('h1'); let s = 104; document.fonts.ready.then(() => { while (s > 56 && (h.scrollWidth > 562 || h.offsetHeight > s * 2.1)) h.style.fontSize = (s -= 4) + 'px'; }); })()</script></body></html>`;
(async () => {
  const { CATALOG } = await import('./katalog.mjs'), nur = process.argv.slice(2);
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  const shoot = async (file, html) => { await p.setContent(html); await p.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map(i => i.decode())))); await p.waitForTimeout(60); await p.screenshot({ path: path.join(ROOT, 'og', file), type: 'jpeg', quality: 84 }); };
  const list = CATALOG.filter(g => !nur.length || nur.includes(g.id));
  for (const g of list) await shoot(g.slug + '.jpg', page(g.id, g.title, g.cat === 'multi' ? 'Online mit Freunden spielen' : 'Kostenlos im Browser spielen', String(g.num).padStart(2, '0')));
  if (!nur.length) await shoot('site.jpg', page('chess', 'Nur noch eine Runde.', CATALOG.length + ' Spiele im Browser', ''));
  await b.close(); console.log(list.length + (nur.length ? 0 : 1), 'Vorschaubilder erzeugt');
})();
