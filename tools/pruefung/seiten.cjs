#!/usr/bin/env node
/* Prüft jede Adresse der Sitemap am Handy-Format: Skriptfehler, seitliches Überlaufen, fehlende Überschrift oder Beschreibung, tote interne Links.
   Aufruf aus dem Projektordner: node tools/pruefung/seiten.cjs   (braucht Playwright mit Chromium) */
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), TYP = { html: 'text/html;charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', json: 'application/json' };
const datei = u => { let p = path.join(ROOT, path.normalize(decodeURIComponent(u))); if (!p.startsWith(ROOT)) return null; if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); return fs.existsSync(p) ? p : fs.existsSync(p + '.html') ? p + '.html' : null; };
const server = http.createServer((q, a) => { const p = datei(new URL(q.url, 'http://x').pathname); if (!p) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(a); });
(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const B = 'http://127.0.0.1:' + server.address().port;
  const urls = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/luxarcade\.de([^<]*)/g)].map(m => m[1] || '/'), offen = urls.slice(), links = new Map(), befunde = [];
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  await Promise.all([0, 1, 2, 3].map(async () => { const c = await b.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }); await c.route(u => u.hostname !== '127.0.0.1', r => r.abort());
    while (offen.length) { const u = offen.shift(), p = await c.newPage(), e = []; p.on('pageerror', x => e.push('Skriptfehler: ' + x.message));
      try { await p.goto(B + u, { waitUntil: 'load' }); await p.waitForTimeout(500);
        const r = await p.evaluate(() => ({ breit: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length, desc: (document.querySelector('meta[name=description]') || {}).content, titel: document.title, links: [...document.querySelectorAll('a[href]')].map(a => a.href) }));
        if (r.breit > 1) e.push('läuft ' + r.breit + ' px über'); if (!r.h1) e.push('keine h1'); if (!r.desc) e.push('keine Beschreibung'); if (!r.titel) e.push('kein Titel');
        r.links.forEach(h => { if (h.startsWith(B)) links.set(new URL(h).pathname, u); });
      } catch (x) { e.push('lädt nicht: ' + x.message.split('\n')[0]); }
      e.forEach(x => befunde.push(u + '  ' + x)); await p.close(); } }));
  for (const [l, von] of links) if (!datei(l)) befunde.push(`${von}  toter Link: ${l}`);
  await b.close(); server.close(); befunde.forEach(x => console.log(x)); console.log(`${urls.length} Seiten, ${links.size} Links, ${befunde.length} Befunde`); process.exitCode = befunde.length ? 1 : 0;
})();
