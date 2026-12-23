// lux.arcade – erzeugt die Vorschaubilder für geteilte Links: /og/<id>.jpg (1200×630) je Spiel und /og/site.jpg.
// Aufruf: node tools/build-og.cjs   (braucht Playwright mit Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ctx = { window: {}, document: { addEventListener() {} }, addEventListener() {} };
vm.runInNewContext(read('config.js').match(/^window\.LUX_SLUG = .*$/m)[0] + read('covers.js') + read('catalog.js') + ';this.CATALOG = CATALOG;', ctx);
const CATN = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denkspiel', brett: 'Brettspiel', multi: 'Mehrspieler' };

/* Mit Cover zeigt das Bild das gerenderte Objekt, ohne Cover die Münze mit dem Symbol. */
const COVER = new Map(ctx.window.LUX_COVERS.map(c => [c[0], c[1].split('?')[0]]));
const bild = id => `<img src="data:image/webp;base64,${fs.readFileSync(path.join(ROOT, decodeURIComponent(COVER.get(id)))).toString('base64')}">`;
const page = (icon, title, kicker, foot) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#0b0a09;color:#f5f1e8;font-family:"Avenir Next",system-ui,sans-serif;display:flex;align-items:center;gap:70px;padding:0 90px;overflow:hidden;position:relative}
body:before{content:"";position:absolute;inset:26px;border:2px solid rgba(214,173,85,.45);border-radius:28px}
.coin{flex:none;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fbe7a6,#d6ad55 45%,#8a6520 100%);box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 0 0 10px rgba(255,240,200,.35),inset 0 -14px 30px rgba(80,50,10,.5);display:grid;place-items:center}
.coin svg{width:190px;height:190px;color:#2a1f0a;stroke:#2a1f0a;filter:drop-shadow(0 2px 0 rgba(255,240,200,.5))}
img{flex:none;width:430px;height:430px;border-radius:24px;border:1px solid rgba(214,173,85,.45)}
.t{display:flex;flex-direction:column;gap:18px;min-width:0}
.k{font-size:30px;color:#d6ad55;font-weight:600}
h1{font:400 ${title.length > 14 ? 74 : 96}px/1.02 Didot,"Bodoni 72","Playfair Display",Georgia,serif;color:#fff}
.f{font-size:30px;color:#cbbd9e}.f b{color:#f4d58a;font-weight:600}
.brand{position:absolute;right:70px;bottom:56px;font:italic 400 40px Didot,"Bodoni 72",Georgia,serif;color:#f4d58a}.brand span{font-style:normal;color:#fff}
</style></head><body>${icon.startsWith('<img') ? icon : `<div class="coin">${icon}</div>`}<div class="t"><div class="k">${kicker}</div><h1>${title}</h1><div class="f">${foot}</div></div><div class="brand">lux<span>.arcade</span></div></body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('about:blank');
  await p.addScriptTag({ content: read('icons.js') });
  fs.mkdirSync(path.join(ROOT, 'og'), { recursive: true });
  const shoot = async (file, html) => { await p.setContent(html); await p.screenshot({ path: path.join(ROOT, 'og', file), type: 'jpeg', quality: 82 }); };
  const icon = id => p.evaluate(i => window.LuxIcons ? LuxIcons.icon(i) : '', id);
  // icons.js hängt sich an window – nach setContent erneut laden
  const withIcons = async id => { await p.setContent('<html></html>'); await p.addScriptTag({ content: read('icons.js') }); return icon(id); };
  const n = ctx.CATALOG.length;
  for (const g of ctx.CATALOG) {
    const svg = COVER.has(g.id) ? bild(g.id) : await withIcons(g.id);
    await shoot(g.slug + '.jpg', page(svg, g.title, CATN[g.cat], g.cat === 'multi' ? 'Online mit Freunden, kostenlos' : 'Kostenlos im Browser, ohne Download'));
  }
  await shoot('site.jpg', page(bild('chess'), 'Nur noch eine Runde.', `${n} Spiele, kostenlos`, 'Von Schach bis Schweinewürfeln'));
  await b.close();
  console.log(n + 1, 'Vorschaubilder erzeugt');
})();
