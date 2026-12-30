// Supabase-Projekt "lux.arcade". Der publishable Key ist öffentlich gedacht – die Sicherheit kommt von den RLS-Regeln.
window.ARCADE_CONFIG = {
  url: 'https://yxapbknkquofblvfzpoq.supabase.co',
  key: 'sb_publishable_szdhoJsdEB40nCJc8UWRqA_RVzp7PNq'
};
// Google AdSense: Publisher-ID (ca-pub-…) und Anzeigenblock-ID aus dem AdSense-Konto eintragen.
// Leer = keine Google-Werbung, nur Hauswerbung. Google wird ohnehin erst nach Einwilligung geladen (consent.js).
// Ohne slot laufen keine Google-Anzeigen (nur Hauswerbung). h5: true = H5-Games-Anzeigen (adBreak), braucht Freischaltung durch Google.
// seiten: true = Anzeigen auf Ratgebern und im Textteil der Spielseiten (anzeigen.js). Erst nach der Zulassung durch Google einschalten.
window.LUX_ADSENSE = { client: 'ca-pub-1393475239485811', slot: '2447980497', h5: false, seiten: false };
/* Öffentliche Adressnamen, die von der internen Spiel-ID abweichen (Umbenennung Dez 2026).
   Die IDs selbst bleiben unverändert: an ihnen hängen Bestenlisten, Datenbank und gespeicherter Fortschritt. */
window.LUX_SLUG = { tetris: 'steinschlag', uno: 'letzte-karte', memory: 'paare' };
window.LUX_ID = q => Object.keys(window.LUX_SLUG).find(k => window.LUX_SLUG[k] === q) || q;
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
/* Relative Links absolut machen. Die Seiten unter /spiele/ und die 404-Seite nutzen <base href="/">.
   Fremd-Skripte (z. B. Google-Vignetten nach „Werbung erlauben“) und manche Safari-Versionen lösen
   relative Links aber gegen die Seitenadresse auf → /spiele/spiele/x.html → 404. Mit absoluten Pfaden
   ist das egal. Läuft vor jedem Tippen/Klicken (Capture-Phase) und für alles, was gerendert wird. */
(function () {
  const REL = /^(?![a-z][a-z0-9+.-]*:|\/|#|\?)/i;
  const fixA = a => { try { const h = a.getAttribute('href'); if (h && REL.test(h)) { const u = new URL(a.href); if (u.origin === location.origin) a.setAttribute('href', u.pathname + u.search + u.hash); } } catch (e) {} };
  const fixAll = root => { try { (root.querySelectorAll ? root : document).querySelectorAll('a[href]').forEach(fixA); } catch (e) {} };
  ['pointerdown', 'touchstart', 'mousedown', 'click'].forEach(t => addEventListener(t, e => { const a = e.target && e.target.closest && e.target.closest('a[href]'); if (a) fixA(a); }, { capture: true, passive: true }));
  document.addEventListener('DOMContentLoaded', () => {
    fixAll(document);
    try { new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { if (n.matches('a[href]')) fixA(n); fixAll(n); } }))).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  });
})();
