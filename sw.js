/* lux.arcade – Service Worker. Ziel: offline nutzbar und als App installierbar, ohne je veraltete Dateien auszuliefern.
   Strategie: immer zuerst das Netz (frischer Stand nach jedem Update), nur ohne Netz der zuletzt gesehene Stand aus dem Cache.
   Fremde Adressen (Supabase, Google-Werbung) fasst der Service Worker nicht an. */
const CACHE = 'lux-v5';
const CORE = ['/', '/games.html', '/lux.css', '/site.css', '/core.js', '/arcade.js', '/catalog.js', '/icons.js', '/covers.js', '/site.js', '/fonts/bricolage-grotesque.woff2', '/fonts/space-mono-400.woff2', '/logo.svg', '/manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname === '/sw.js' || u.pathname.startsWith('/admin')) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(hit => hit || (r.mode === 'navigate' ? caches.match('/') : Response.error()))));
});
