// lux.arcade – erzeugt die Vorschaubilder für geteilte Links (1200×630): /og/<spiel>.jpg, /og/site.jpg und die Unterseiten (SEITEN).
// Aufruf: node tools/build-og.cjs [name …]   (braucht Playwright mit Chromium; ohne Namen alle, sonst z. B. pong pro kategorie-brett)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const ctx = { window: {}, document: { addEventListener() {} }, addEventListener() {} };
vm.runInNewContext(read('config.js').match(/^window\.LUX_SLUG = .*$/m)[0] + read('covers.js') + read('icons.js') + read('catalog.js') + ';this.CATALOG = CATALOG;', ctx);
const CATN = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denkspiel', brett: 'Brettspiel', multi: 'Mehrspieler' };

/* Mit Cover zeigt das Bild das gerenderte Objekt, ohne Cover die Münze mit dem Symbol. */
const COVER = new Map(ctx.window.LUX_COVERS.map(c => [c[0], c[1].split('?')[0]]));
/* Unterseiten mit einem Cover, das es (noch) nicht gibt, zeigen das Symbol */
const bild = id => !COVER.has(id) ? ctx.window.LuxIcons.icon(id) : `<img src="data:image/webp;base64,${fs.readFileSync(path.join(ROOT, decodeURIComponent(COVER.get(id)))).toString('base64')}">`;
/* Unterseiten: Dateiname, Spiel mit dem gezeigten Cover, Titel, Zeile darüber, Zeile darunter */
const SEITEN = [
  ['pro', 'quizroyale', 'Weniger Werbung geht nicht.', 'lux.arcade Pro', '1,99 € pro Monat oder 24,99 € einmalig'],
  ['faq', 'guess', 'Gute Frage.', 'Fragen und Antworten', 'Kosten, Konto, Mehrspieler, Datenschutz'],
  ['erfolge', 'popstar', 'Sieben Ränge, null Sonderrechte.', 'Dein Fortschritt', 'XP, Tages-Serie, Aufgaben und Lorbeeren']
];
const KATEGORIEN = [
  ['arcade', 'snake', 'Arcade-Spiele', 'Schuld ist immer der Daumen.'],
  ['puzzle', 'match3', 'Puzzle-Spiele', 'Sieht leicht aus. Das ist der Trick.'],
  ['denken', 'mastermind', 'Denkspiele', 'Für Leute, die beim Einkaufen mitrechnen.'],
  ['brett', 'chess', 'Brett- und Kartenspiele', 'Der Computer verliert, ohne beleidigt zu sein.'],
  ['multi', 'uno', 'Mehrspieler-Spiele', 'Freundschaften halten das aus. Meistens.']
];
const page = (icon, title, kicker, foot) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#0b0a09;color:#f5f1e8;font-family:"Avenir Next",system-ui,sans-serif;display:flex;align-items:center;gap:70px;padding:0 90px;overflow:hidden;position:relative}
body:before{content:"";position:absolute;inset:26px;border:2px solid rgba(214,173,85,.45);border-radius:28px}
.coin{flex:none;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fbe7a6,#d6ad55 45%,#8a6520 100%);box-shadow:0 30px 80px rgba(0,0,0,.6),inset 0 0 0 10px rgba(255,240,200,.35),inset 0 -14px 30px rgba(80,50,10,.5);display:grid;place-items:center}
.coin svg{width:190px;height:190px;color:#2a1f0a;stroke:#2a1f0a;filter:drop-shadow(0 2px 0 rgba(255,240,200,.5))}
img{flex:none;width:430px;height:430px;border-radius:24px;border:1px solid rgba(214,173,85,.45)}
.t{display:flex;flex-direction:column;gap:18px;min-width:0}
.k{font-size:30px;color:#d6ad55;font-weight:600}
h1{font:400 ${title.length > 22 ? 64 : title.length > 14 ? 74 : 96}px/1.02 Didot,"Bodoni 72","Playfair Display",Georgia,serif;color:#fff}
.f{font-size:30px;color:#cbbd9e}.f b{color:#f4d58a;font-weight:600}
.brand{position:absolute;right:70px;bottom:56px;font:italic 400 40px Didot,"Bodoni 72",Georgia,serif;color:#f4d58a}.brand span{font-style:normal;color:#fff}
</style></head><body>${icon.startsWith('<img') ? icon : `<div class="coin">${icon}</div>`}<div class="t"><div class="k">${kicker}</div><h1>${title}</h1><div class="f">${foot}</div></div><div class="brand">lux<span>.arcade</span></div></body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  fs.mkdirSync(path.join(ROOT, 'og'), { recursive: true });
  const nur = process.argv.slice(2), n = ctx.CATALOG.length; let z = 0;
  const shoot = async (name, ...inhalt) => { if (nur.length && !nur.includes(name)) return; await p.setContent(page(...inhalt)); await p.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); await p.screenshot({ path: path.join(ROOT, 'og', name + '.jpg'), type: 'jpeg', quality: 82 }); z++; };
  for (const g of ctx.CATALOG) await shoot(g.slug, bild(g.id), g.title, CATN[g.cat], g.cat === 'multi' ? 'Online mit Freunden, kostenlos' : 'Kostenlos im Browser, ohne Download');
  await shoot('site', bild('chess'), 'Nur noch eine Runde.', `${n} Spiele, kostenlos`, 'Von Schach bis Schweinewürfeln');
  for (const [name, id, titel, oben, unten] of SEITEN) await shoot(name, bild(id), titel, oben, unten);
  for (const [k, id, titel, unten] of KATEGORIEN) await shoot('kategorie-' + k, bild(id), titel, `${ctx.CATALOG.filter(g => g.cat === k).length} Spiele, kostenlos`, unten);
  await b.close();
  console.log(z, 'Vorschaubilder erzeugt');
})();
