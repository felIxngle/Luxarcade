// lux.arcade – erzeugt die Vorschaubilder für geteilte Links: /og/<id>.jpg (1200×630) je Spiel und /og/site.jpg.
// Aufruf: node tools/build-og.cjs   (braucht Playwright mit Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ctx = { window: { LUX_SLUG: { tetris: 'steinschlag', uno: 'letzte-karte' } }, document: { addEventListener() {} }, addEventListener() {} };
vm.runInNewContext(read('catalog.js') + ';this.CATALOG = CATALOG;', ctx);
const CATN = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denkspiel', brett: 'Brettspiel', multi: 'Mehrspieler' };

const page = (icon, title, kicker, foot) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:radial-gradient(ellipse at 30% 40%,#2a2210 0,#0b0a09 62%);color:#f5f1e8;font-family:"Avenir Next",system-ui,sans-serif;display:flex;align-items:center;gap:70px;padding:0 90px;overflow:hidden;position:relative}
body:before{content:"";position:absolute;inset:26px;border:2px solid rgba(214,173,85,.45);border-radius:28px}
.coin{flex:none;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fbe7a6,#d6ad55 45%,#8a6520 100%);box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 0 0 10px rgba(255,240,200,.35),inset 0 -14px 30px rgba(80,50,10,.5);display:grid;place-items:center}
.coin svg{width:190px;height:190px;color:#2a1f0a;stroke:#2a1f0a;filter:drop-shadow(0 2px 0 rgba(255,240,200,.5))}
.t{display:flex;flex-direction:column;gap:18px;min-width:0}
.k{font-size:26px;letter-spacing:.32em;text-transform:uppercase;color:#d6ad55;font-weight:600}
h1{font:400 ${title.length > 16 ? 76 : 96}px/1.02 Didot,"Bodoni 72","Playfair Display",Georgia,serif;color:#fff}
.f{font-size:30px;color:#cbbd9e}.f b{color:#f4d58a;font-weight:600}
.brand{position:absolute;right:70px;bottom:56px;font:italic 400 40px Didot,"Bodoni 72",Georgia,serif;color:#f4d58a}.brand span{font-style:normal;color:#fff}
</style></head><body><div class="coin">${icon}</div><div class="t"><div class="k">${kicker}</div><h1>${title}</h1><div class="f">${foot}</div></div><div class="brand">lux<span>.arcade</span></div></body></html>`;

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
    const svg = await withIcons(g.id);
    await shoot(g.slug + '.jpg', page(svg, g.title, CATN[g.cat] + ' · kostenlos', g.cat === 'multi' ? 'Online mit Freunden – <b>jetzt spielen</b>' : 'Im Browser, ohne Download – <b>jetzt spielen</b>'));
  }
  await shoot('site.jpg', page(await withIcons('crown'), 'Spielen, veredelt.', `${n} Spiele · kostenlos`, 'Arcade, Puzzle, Denk- und Brettspiele – <b>luxarcade.de</b>'));
  await b.close();
  console.log(n + 1, 'Vorschaubilder erzeugt');
})();
