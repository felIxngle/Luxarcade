// lux.arcade – App-Icons aus logo.svg (für Startbildschirm und App-Installation). Aufruf: node tools/build-icons.cjs
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), svg = fs.readFileSync(path.join(ROOT, 'logo.svg'), 'utf8');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  for (const [file, size, pad] of [['icon-192.png', 192, .03], ['icon-512.png', 512, .03], ['maskable-512.png', 512, .2], ['apple-touch-icon.png', 180, .03]]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<html><body style="margin:0;width:${size}px;height:${size}px;background:radial-gradient(circle at 50% 35%,#2a2210,#0b0a09 70%);display:grid;place-items:center"><div style="width:${Math.round(size * (1 - 2 * pad))}px;height:${Math.round(size * (1 - 2 * pad))}px">${svg.replace('<svg', '<svg width="100%" height="100%"')}</div></body></html>`);
    await p.screenshot({ path: path.join(ROOT, 'icons', file) }); }
  await b.close(); console.log('Icons erzeugt'); })();
