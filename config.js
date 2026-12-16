// Supabase-Projekt "lux.arcade". Der publishable Key ist öffentlich gedacht – die Sicherheit kommt von den RLS-Regeln.
window.ARCADE_CONFIG = {
  url: 'https://yxapbknkquofblvfzpoq.supabase.co',
  key: 'sb_publishable_szdhoJsdEB40nCJc8UWRqA_RVzp7PNq'
};
// Google AdSense: Publisher-ID (ca-pub-…) und Anzeigenblock-ID aus dem AdSense-Konto eintragen.
// Leer = keine Google-Werbung, nur Hauswerbung. Google wird ohnehin erst nach Einwilligung geladen (consent.js).
// Ohne slot laufen keine Google-Anzeigen (nur Hauswerbung). h5: true = H5-Games-Anzeigen (adBreak), braucht Freischaltung durch Google.
window.LUX_ADSENSE = { client: 'ca-pub-1393475239485811', slot: '2447980497', h5: false };
/* document.write ist hier bewusst synchron: depth.js/fx.js/progress.js müssen VOR arcade.js laufen,
   weil progress.js einen Setter auf window.Arcade installiert, der Arcade.finish umschließt.
   Auf keinen Fall auf dynamisch eingefügte Skripte (async) umstellen – dann liefe arcade.js zuerst,
   und window.Arcade würde beim Installieren des Setters verloren gehen. */
/* Seiten mit data-head="static" binden diese Dateien selbst ein (schneller: der Browser sieht sie sofort). */
if (!(document.currentScript && document.currentScript.dataset.head === 'static')) document.write('<link rel="icon" href="logo.svg" type="image/svg+xml"><link rel="stylesheet" href="lux.css"><script src="depth.js"><\/script><script src="fx.js"><\/script><script src="progress.js"><\/script><script src="consent.js"><\/script>');
(function () {
  const fix = () => { const t = document.title.replace(/\s*[–-]\s*(Arcade|ohne Werbung)\s*$/i, ''), n = /lux\.arcade/.test(t) ? t : t + ' – lux.arcade'; if (document.title !== n) document.title = n; };
  document.addEventListener('DOMContentLoaded', () => { fix(); if (document.getElementById('c') || document.querySelector('body > canvas')) document.documentElement.classList.add('lux-game'); });
  new MutationObserver(fix).observe(document.querySelector('title') || document.head, { childList: true, subtree: true, characterData: true });
})();
/* App-Installation und Offline-Nutzung */
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__luxInstall = e; dispatchEvent(new Event('lux-installable')); });
