/* lux.arcade – Service Worker. Ziel: schnell, offline nutzbar und als App installierbar, ohne je veraltete Seiten auszuliefern.
   - Adressen mit ?v=<Prüfsumme> (tools/build.mjs) ändern ihren Inhalt nie: zuerst aus dem Cache. Kommt eine neue Prüfsumme, fliegt die alte Fassung hinaus.
   - vendor/, fonts/ und icons/ ohne Prüfsumme: sofort aus dem Cache, im Hintergrund auffrischen.
   - Seiten und alles Übrige: immer zuerst das Netz, nur ohne Netz der zuletzt gesehene Stand. So zeigt nach einem Update jede Seite sofort auf die neuen Dateien.
   Fremde Adressen (Supabase, Google-Werbung) fasst der Service Worker nicht an. */
const CACHE = 'lux-v10', MAX = 400;
const CORE = ['/', '/games.html', '/logo.svg', '/manifest.webmanifest'];
/* Start- und Spieleseite samt der Skripte und Stile, die sie einbinden (die liegen dank Prüfsumme meist schon im Browser-Cache) */
async function vorrat() {
  const c = await caches.open(CACHE); await c.addAll(CORE);
  const dateien = new Set();
  for (const s of ['/', '/games.html']) { const r = await c.match(s); if (r) for (const m of (await r.text()).matchAll(/(?:src|href)="\/?([\w./-]+\.(?:js|css)\?v=\w+)"/g)) dateien.add('/' + m[1]); }
  await Promise.all([...dateien].map(d => c.add(d).catch(() => {})));
}
self.addEventListener('install', e => { e.waitUntil(vorrat().catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
  await self.clients.claim();
})()); });

let zaehler = 0;
async function merken(r, res) {
  const c = await caches.open(CACHE), u = new URL(r.url), fest = u.searchParams.has('v');
  /* Seiten ohne Abfrage ablegen (?g=…, ?los=1 liefern dieselbe Datei), sonst wüchse der Cache mit jedem Aufruf */
  await c.put(r.mode === 'navigate' ? u.origin + u.pathname : r, res);
  if (fest) for (const k of await c.keys(r, { ignoreSearch: true })) if (k.url !== r.url) await c.delete(k);
  if (++zaehler % 25 === 0) { const ks = await c.keys(); for (const k of ks.slice(0, Math.max(0, ks.length - MAX))) if (!CORE.includes(new URL(k.url).pathname)) await c.delete(k); }
}
const holen = (e, r, vorab) => Promise.resolve(vorab).catch(() => null).then(v => v || fetch(r)).then(res => {
  if (res.status === 200 && res.type === 'basic') e.waitUntil(merken(r, res.clone()).catch(() => {}));
  return res;
});
const notfalls = async r => await caches.match(r) || await caches.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? await caches.match('/') : null) || Response.error();
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname === '/sw.js' || u.pathname.startsWith('/admin') || r.headers.has('range')) return;
  if (r.mode === 'navigate') { e.respondWith(holen(e, r, e.preloadResponse).catch(() => notfalls(r))); return; }
  if (u.searchParams.has('v')) { e.respondWith(caches.match(r).then(hit => hit || holen(e, r)).catch(() => notfalls(r))); return; }
  if (/^\/(vendor|fonts|icons)\//.test(u.pathname)) {
    e.respondWith(caches.match(r).then(hit => { const neu = holen(e, r); if (!hit) return neu; e.waitUntil(neu.catch(() => {})); return hit; }).catch(() => notfalls(r))); return;
  }
  e.respondWith(holen(e, r).catch(() => notfalls(r)));
});
