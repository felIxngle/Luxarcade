#!/usr/bin/env node
/* lux.arcade – Reels automatisch erzeugen (1080×1920, 30 Bilder/s, mit eigener Musik).
   Spielt das Spiel im Browser, legt Hook, Texte und Schlusskarte darüber und schreibt MP4 + Bildunterschrift.
   Es wird nichts veröffentlicht.

     node tools/reels/reel.cjs --nr 1,2,3          einzelne Reels
     node tools/reels/reel.cjs --woche 2027-01-04  alle Reels der Woche, in der dieses Datum liegt
     node tools/reels/reel.cjs --woche naechste    die kommende Woche (für den Zeitplan in GitHub Actions)
     --ziel <Ordner>  (Standard: reels-fertig)     --schnell  halbe Auflösung zum Prüfen

   Braucht: Node 20+, Playwright mit Chromium, ffmpeg. Die Zeit läuft im Browser künstlich, Bild für Bild.
   Darum ruckelt nichts, auch wenn der Rechner langsam ist. */
const fs = require('fs'), path = require('path'), http = require('http'), { spawn } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), PLAN = JSON.parse(fs.readFileSync(path.join(__dirname, 'plan.json'), 'utf8'));
const arg = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1] || ''; };
const ZIEL = path.resolve(arg('ziel') || 'reels-fertig'), SCHNELL = process.argv.includes('--schnell');
const FPS = 30, LEN = 15, SCHLUSS = 2.8, HOOK = 2.6, DPR = SCHNELL ? 1.25 : 2.5;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- Auswahl ---------- */
const montag = d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7); return x.toISOString().slice(0, 10); };
function auswahl() {
  if (arg('nr')) { const n = arg('nr').split(',').map(Number); return PLAN.reels.filter(r => n.includes(r.nr)); }
  if (arg('woche')) { let d = arg('woche'); if (d === 'naechste') d = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(d)) throw new Error('Datum als JJJJ-MM-TT angeben'); const m = montag(d); return PLAN.reels.filter(r => montag(r.datum) === m); }
  throw new Error('Bitte --nr oder --woche angeben');
}

/* ---------- Kleiner Webserver für die Seite ---------- */
const TYP = { html: 'text/html;charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', json: 'application/json', woff2: 'font/woff2' };
const server = http.createServer((q, a) => { const p = path.join(ROOT, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname))); if (!p.startsWith(ROOT + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(a); });

/* ---------- Rahmen um das Spiel ---------- */
const rahmen = (r, src) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:x;src:local("Inter")}*{box-sizing:border-box;user-select:none}html,body{margin:0;height:100%;overflow:hidden;background:#0b0a09;color:#f4ecd8;font-family:"Avenir Next",Inter,system-ui,sans-serif}
body:before{content:"";position:absolute;inset:0;background:radial-gradient(90% 40% at 50% 38%,rgba(212,175,55,.2),transparent)}
#t{position:absolute;left:26px;right:26px;top:30px;height:92px;display:grid;place-items:center;text-align:center;font-weight:800;font-size:30px;line-height:1.1;text-wrap:balance}
#g{position:absolute;left:50%;top:130px;width:404px;height:656px;transform:translateX(-50%) scale(.86);transform-origin:50% 0;border:0;border-radius:26px;box-shadow:0 0 0 2px #d4af37,0 0 90px rgba(212,175,55,.35);background:#0b0a09}
#u{position:absolute;left:0;right:0;top:704px;text-align:center;font-weight:700;font-size:17px;color:#f6e3a1}
#h{position:absolute;inset:0;display:grid;place-items:center;padding:0 34px 90px;text-align:center;background:rgba(8,7,6,.62);font-weight:900;font-size:43px;line-height:1.06;text-wrap:balance;text-shadow:0 4px 24px #000}
#e{position:absolute;inset:0;display:none;place-content:center;justify-items:center;gap:16px;padding:0 30px 80px;text-align:center;background:#0b0a09}
#e img{width:104px}#e b{font-size:32px;line-height:1.1;font-weight:900;text-wrap:balance}#e i{font-style:normal;font-weight:800;font-size:29px;color:#1a1408;background:linear-gradient(#f6e3a1,#d4af37);padding:12px 26px;border-radius:99px}#e span{color:#b8ad97;font-size:17px}
</style><iframe id="g" src="${src}"></iframe><div id="t"></div><div id="u">luxarcade.de</div><div id="h">${esc(r.hook)}</div><div id="e"><img src="/logo.svg" alt=""><b>${esc(r.schluss)}</b><i>luxarcade.de</i><span>Kostenlos. Ohne Download.</span></div>`;

/* ---------- Spielweisen: laufen im Spielfenster, einmal pro Bild ---------- */
async function spieler(seite, frame, r, bild) {
  const s = r.spielweise || 'bots', box = { x: 432 / 2 - 404 * .86 / 2, y: 130, k: .86 };
  const tipp = async (x, y) => { await seite.mouse.move(box.x + x * box.k, box.y + y * box.k); await seite.mouse.down(); await seite.mouse.up(); };
  const taste = k => frame.evaluate(k => { for (const a of ['keydown', 'keyup']) (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(a, { code: k, key: k, bubbles: true, cancelable: true })); }, k);
  /* Runde vorbei? Kurz das Ergebnis zeigen, dann neu starten, damit im Video weitergespielt wird */
  const ende = await frame.evaluate(w => { const K = window.Kit; if (!K || !K.button) return; if (!window.__neu) { const n = window.__neu = { n: 0, f: null }, alt = K.button; K.button = function (l, x, y, b, h, f) { if (l === 'Noch mal' || l === 'Nochmal spielen') n.f = f; return alt.apply(this, arguments); }; }
    const n = window.__neu; if (n.f) { if (++n.n > w) { const f = n.f; n.n = 0; n.f = null; f(); } else n.f = null; return true; } n.n = 0; }, r.still ? 0 : 26);
  if (ende) return;
  /* Mehrspieler: „Nochmal spielen“ ist der 230×50-Knopf des Ergebnisbilds */
  await frame.evaluate(w => { const M = window.MP && MP.debug && MP.debug(), K = window.Kit; if (!M || !M.over || !K) { window.__ende = 0; return; } window.__ende = (window.__ende || 0) + 1; if (window.__ende > w) { const d = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Nochmal spielen' && x.offsetWidth || x.textContent.trim() === 'Neue Runde' && x.offsetWidth); if (d) { window.__ende = 0; d.click(); return; } const b = K.buttons.find(b => b.w === 230 && b.h === 50); if (b) { window.__ende = 0; b.action(); } } }, r.still ? 1 : 32);
  if (s === 'bots') { if (bild % 10 === 0) await frame.evaluate(() => { if (window.MP && MP.debug) MP.debug().players.forEach(p => { p.bot = true; }); }); return; }
  if (s === 'ecke') { if (bild % 9 === 0) { const f = 'ldldldrdl'[(bild / 9) % 9]; await taste({ l: 'ArrowLeft', r: 'ArrowRight', d: 'ArrowDown' }[f]); if (bild % 81 === 72) { await taste('ArrowUp'); await taste('ArrowDown'); } } return; }
  if (s === 'pfeile') { if (bild % 14 === 0) await taste(['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'][(bild / 14 + r.nr) % 4 | 0]); return; }
  if (s === 'seitlich') { if (bild % 16 === 0) await taste((bild * 7 + r.nr) % 3 ? 'ArrowLeft' : 'ArrowRight'); return; }
  if (s === 'takt') { if (bild % (r.takt || 24) === 0) await tipp(202, 330); return; }
  if (s === 'schneiden') { const n = bild % 24; if (n === 0) { await seite.mouse.move(box.x + 40 * box.k, box.y + 420 * box.k); await seite.mouse.down(); } else if (n < 9) await seite.mouse.move(box.x + (40 + n * 38) * box.k, box.y + (420 - Math.sin(n / 9 * 3.14) * 170) * box.k); else if (n === 9) await seite.mouse.up(); return; }
  if (s === 'warten') return;
  if (s === 'raten') { if (bild % 48 === 40) await frame.evaluate(z => { const l = window.Kit.buttons.filter(b => b.w > 90 && b.h > 50); if (l.length) l[z % l.length].action(); }, (bild * 7919 + r.nr * 104729) >>> 4); return; }
  if (s === 'farben') { if (bild % 28 === 0) await frame.evaluate(z => { const l = window.Kit.buttons.filter(b => b.h === 64); if (l.length) l[z % l.length].action(); }, bild / 28 * 2 + r.nr); return; }
  if (s === 'kreisen') { if (bild % 40 === 0) await frame.evaluate(i => { const t = ['ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowUp', 'ArrowLeft'], w = (a, k) => dispatchEvent(new KeyboardEvent(a, { code: k, key: k, bubbles: true })); if (window.__halt) w('keyup', window.__halt); w('keydown', window.__halt = t[i % 8]); }, bild / 40); return; }
  if (s === 'ziehen') { const x = 202 + Math.sin(bild / 22) * 140; await seite.mouse.move(box.x + x * box.k, box.y + 560 * box.k); if (bild % 45 === 0) { await seite.mouse.down(); await seite.mouse.up(); } return; }
  if (s === 'tippen') { if (bild % (r.takt || 15) === 0) { const z = (bild * 7919 + r.nr * 104729) >>> 0; await tipp(60 + z % 284, 170 + (z >> 5) % 400); } }
}

/* ---------- Musik: eigener kurzer Beat, dadurch keine Rechte Dritter ---------- */
function musik(datei, nr) {
  const sr = 44100, n = sr * LEN, a = new Float32Array(n), bpm = 96 + nr % 4 * 6, b = 60 / bpm, wurzel = [110, 98, 123.47, 87.31][nr % 4], mol = [0, 3, 7, 10, 12, 15], f = h => wurzel * Math.pow(2, h / 12);
  const ton = (t0, d, hz, v, art) => { const s = t0 * sr | 0, e = Math.min(n, s + d * sr | 0); for (let i = s; i < e; i++) { const t = (i - s) / sr, h = Math.exp(-t * (art === 'pad' ? 1.2 : 6)); const w = 2 * Math.PI * hz * t; a[i] += v * h * Math.min(1, t * 200) * (art === 'bass' ? Math.sin(w) + .3 * Math.sin(2 * w) : Math.sin(w) + .4 * Math.sin(3 * w) * h); } };
  for (let k = 0; k * b < LEN; k++) { const t = k * b; if (k % 2 === 0) for (let i = 0; i < .16 * sr && t * sr + i < n; i++) { const x = i / sr; a[(t * sr | 0) + i] += .55 * Math.exp(-x * 22) * Math.sin(2 * Math.PI * (48 * x + 9 * (1 - Math.exp(-x * 30)))); }
    for (let i = 0, z = nr * 9301 + k; i < .035 * sr && (t + b / 2) * sr + i < n; i++) { z = (z * 16807) % 2147483647; a[((t + b / 2) * sr | 0) + i] += .07 * Math.exp(-i / sr * 90) * (z / 1073741823 - 1); }
    ton(t, b, f([0, 0, -4, -2][(k >> 2) % 4]) / 1, .2, 'bass'); for (let j = 0; j < 2; j++) ton(t + j * b / 2, .5, 4 * f(mol[(k * 5 + j * 3 + nr) % 6]), .07); if (k % 4 === 0) [0, 3, 7].forEach(h => ton(t, 4 * b, 2 * f(h + [0, 0, -4, -2][(k >> 2) % 4]), .035, 'pad')); }
  const o = Buffer.alloc(44 + n * 2); o.write('RIFF', 0); o.writeUInt32LE(36 + n * 2, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(1, 22); o.writeUInt32LE(sr, 24); o.writeUInt32LE(sr * 2, 28); o.writeUInt16LE(2, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) o.writeInt16LE(Math.tanh(a[i] * 1.1) * Math.min(1, (n - i) / sr / .6) * 28000 | 0, 44 + i * 2); fs.writeFileSync(datei, o);
}

async function reel(b, r, port) {
  const name = `${r.datum}-${String(r.nr).padStart(2, '0')}-${r.spiel}`, basis = path.join(ZIEL, name), wav = basis + '.wav', t0 = Date.now();
  const c = await b.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: DPR, serviceWorkers: 'block', locale: 'de-DE' }), p = await c.newPage(), fehler = [];
  p.on('pageerror', e => fehler.push(e.message)); await c.route(u => u.hostname !== '127.0.0.1', x => x.abort());
  await c.addInitScript(() => { try { localStorage.setItem('lux-consent', '{"v":1,"ads":false}'); } catch (e) {} });
  /* Manche Bots rechnen nach Uhr. Weil die künstliche Zeit stillsteht, rückt sie bei jeder Abfrage ein winziges Stück vor */
  const uhr = () => { for (const o of [performance, Date]) { const alt = o.now.bind(o); let b = -1, n = 0; o.now = () => { const t = alt(); if (t !== b) { b = t; n = 0; } return o === Date ? Math.floor(t + ++n * .004) : t + ++n * .004; }; } };
  await c.addInitScript(() => addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '.ar-toast,.lux-xp,.lux-share,#lux-share{display:none!important}'; document.head.append(s); }));
  const src = PLAN.adressen[r.spiel] || (r.spielweise ? `/play.html?g=${r.spiel}` : `/mp.html?g=${r.spiel}`), url = src + (src.includes('?') ? '&' : '?') + 'los=1&noads=1';
  await c.route(/\/__reel$/, x => x.fulfill({ contentType: TYP.html, body: rahmen(r, url) }));
  await p.clock.install({ time: new Date(r.datum + 'T10:00:00Z') }); await c.addInitScript(uhr); await p.goto(`http://127.0.0.1:${port}/__reel`, { waitUntil: 'load' });
  await p.waitForTimeout(700); for (let m = 400; ; m *= 2) { try { await p.clock.pauseAt(await p.evaluate(() => Date.now()) + m); break; } catch (e) { if (m > 6000) throw e; } } /* ohne Anhalten liefe die Uhr nebenher in Echtzeit weiter */
  const f = p.frames().find(x => x !== p.mainFrame()), vor = async s => { for (let i = 0; i < s * 10; i++) { await p.clock.runFor(100); if (i % 5 === 0) await spieler(p, f, { ...r, still: true }, i / 5 * 10).catch(() => {}); } };
  await p.waitForTimeout(400); await p.clock.runFor(1500);
  if (!r.spielweise || r.vorlauf) await vor(r.vorlauf === undefined ? 14 : r.vorlauf);
  musik(wav, r.nr);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', basis + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const zu = new Promise((ok, nein) => ff.on('close', k => k ? nein(new Error('ffmpeg ' + k)) : ok()));
  const zeilen = r.texte.map((t, i) => [HOOK + i * (LEN - HOOK - SCHLUSS) / r.texte.length, t]);
  for (let i = 0; i < LEN * FPS; i++) {
    const t = i / FPS, z = zeilen.filter(x => x[0] <= t).pop();
    await p.evaluate(([t, txt, H, E]) => { const $ = q => document.getElementById(q), h = $('h'), e = $('e'); $('t').textContent = txt; h.style.display = t < H ? 'grid' : 'none'; h.style.opacity = Math.min(1, (H - t) * 5); h.style.fontSize = 43 * (1 + .12 * Math.exp(-t * 9)) + 'px'; e.style.display = t >= E ? 'grid' : 'none'; e.style.opacity = Math.min(1, (t - E) * 5); }, [t, z ? z[1] : '', HOOK, LEN - SCHLUSS]);
    if (t < LEN - SCHLUSS + .3) { await spieler(p, f, r, i).catch(e => fehler.push('Steuerung: ' + e.message.split('\n')[0])); await p.clock.runFor(Math.round((i % 3 ? 33 : 34) * (r.tempo || (r.spielweise ? 1 : 2.4)))); }
    if (!ff.stdin.write(await p.screenshot({ type: 'jpeg', quality: 92 }))) await new Promise(ok => ff.stdin.once('drain', ok));
  }
  ff.stdin.end(); await zu; fs.unlinkSync(wav); await c.close();
  fs.writeFileSync(basis + '.txt', `${r.text}\n\n${r.tags}\n`);
  console.log(`${name}.mp4  ${Math.round((Date.now() - t0) / 1000)} s${fehler.length ? '  FEHLER: ' + fehler[0] : ''}`); return !fehler.length;
}

(async () => {
  const liste = auswahl(); if (!liste.length) { console.log('Für diese Woche ist nichts geplant.'); return; }
  fs.mkdirSync(ZIEL, { recursive: true }); await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}); let gut = true;
  try { for (const r of liste) gut = await reel(b, r, server.address().port) && gut; } finally { await b.close(); server.close(); }
  if (!gut) process.exitCode = 1;
})().catch(e => { console.error(e.message); process.exit(1); });
