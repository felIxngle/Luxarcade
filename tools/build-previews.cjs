// lux.arcade – erzeugt echte Spielszenen als Vorschaubilder für die Spielkarten: /previews/<id>.jpg (640×400).
// Startet jedes Spiel im Browser (Werbung übersprungen, Server-Anfragen geblockt), tippt auf „Spielen“ bzw.
// „Gegen Bots spielen“ und fotografiert nach kurzer Spielzeit.
// Aufruf: (Server im Repo starten, z. B. python3 -m http.server 8080) dann  node tools/build-previews.cjs [http://localhost:8080] [id …]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const BASE = (process.argv[2] && /^https?:/.test(process.argv[2])) ? process.argv[2] : 'http://localhost:8080';
const ONLY = process.argv.slice(2).filter(a => !/^https?:/.test(a));
const ctx0 = { window: { LUX_SLUG: { tetris: 'steinschlag', uno: 'letzte-karte', memory: 'paare' } }, document: { addEventListener() {} }, addEventListener() {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'catalog.js'), 'utf8') + ';this.CATALOG = CATALOG;', ctx0);
const games = ctx0.CATALOG.filter(g => !ONLY.length || ONLY.includes(g.id));
const OUT = path.join(ROOT, 'previews'); fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { sessionStorage.setItem('lux-ads-shown', '1'); localStorage.setItem('lux-consent', JSON.stringify({ v: 1, ads: false, t: '2026-01-01' })); localStorage.setItem('bpd-muted', '1'); } catch (e) {} });
  await ctx.route(/supabase\.co|googlesyndication|doubleclick|google/, r => r.abort());
  for (const g of games) {
    const p = await ctx.newPage();
    try {
      await p.goto(BASE + '/' + g.href, { waitUntil: 'load' }); await p.waitForTimeout(1800);
      /* Kit-Spiele: den obersten breiten Knopf (Spielen / Gegen Bots spielen) antippen */
      const hit = await p.evaluate(() => { const K = window.Kit; if (!K || !K.buttons || !K.buttons.length) return null; const dpr = devicePixelRatio || 1, s = K.scale / dpr;
        const bt = K.buttons.filter(x => x.w >= 150).sort((a, c) => a.y - c.y)[0]; return bt ? { x: (bt.x + bt.w / 2) * s, y: (bt.y + bt.h / 2) * s } : null; });
      if (hit) { await p.mouse.click(hit.x, hit.y); await p.waitForTimeout(500);
        /* zweiter Schritt (z. B. Schwierigkeit oder Bot-Anzahl), falls wieder ein Menü erscheint */
        const hit2 = await p.evaluate(() => { const K = window.Kit; if (!K || K.scene !== 'menu' || !K.buttons.length) return null; const s = K.scale / (devicePixelRatio || 1); const bt = K.buttons.filter(x => x.w >= 150).sort((a, c) => a.y - c.y)[0]; return bt ? { x: (bt.x + bt.w / 2) * s, y: (bt.y + bt.h / 2) * s } : null; });
        if (hit2) await p.mouse.click(hit2.x, hit2.y); }
      else { const btn = await p.$('button.p, .btn.p, [data-play]'); if (btn) { await btn.click().catch(() => {}); } }
      await p.waitForTimeout({ orbit: 700, lunar: 700, gravity: 500 }[g.id] || 3800); /* kein Zusatz-Input: so läuft noch jedes Spiel, statt sofort zu enden */
      const buf = await p.screenshot({ type: 'png' });
      const p2 = await ctx.newPage(); await p2.setViewportSize({ width: 640, height: 400 });
      await p2.setContent(`<html><body style="margin:0;background:#000"><img id="i" style="width:640px;height:400px;object-fit:cover" src="data:image/png;base64,${buf.toString('base64')}"></body></html>`);
      await p2.waitForSelector('#i'); const el = await p2.$('#i'); const jpg = await el.screenshot({ type: 'jpeg', quality: 78 });
      fs.writeFileSync(path.join(OUT, g.slug + '.jpg'), jpg); await p2.close();
      console.log('ok', g.id);
    } catch (e) { console.log('FEHLER', g.id, e.message); }
    await p.close();
  }
  await b.close();
})();
