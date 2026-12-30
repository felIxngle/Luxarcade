/* lux.arcade – Anzeigenplätze auf Inhaltsseiten (Ratgeber und Text der Spielseiten).
   Platzhalter im HTML: <div data-anzeige></div> (setzt tools/build-seo.mjs).
   Geladen wird erst, wenn alles zutrifft:
   1. config.js: LUX_ADSENSE.seiten === true (erst nach der Zulassung durch Google einschalten)
   2. kein Pro  3. Einwilligung erteilt  4. der Platz kommt in die Nähe des Bildschirms
   Nie auf Spielflächen, Ladefenstern oder Seiten ohne eigenen Text.
   Vorschau ohne Google: ?anzeigen=vorschau */
(() => {
'use strict';
const C = window.LUX_ADSENSE || {}, vorschau = /[?&]anzeigen=vorschau\b/.test(location.search);
const ok = C.seiten === true && /^ca-pub-\d{10,20}$/.test(C.client || '') && /^\d{6,20}$/.test(C.slot || '');
if (!ok && !vorschau) return;
const css = document.createElement('style');
css.textContent = '.anzeige{margin:44px 0;padding:10px 0 0;border-top:1px solid rgba(212,175,55,.18);border-bottom:1px solid rgba(212,175,55,.18);min-height:310px;clear:both}.anzeige>small{display:block;text-align:center;font-size:12px;color:#9a917f;margin-bottom:8px}.anzeige ins{display:block;min-height:280px}.anzeige.leer,.anzeige:has(ins[data-ad-status=unfilled]){display:none}.anzeige .muster{height:280px;display:grid;place-items:center;color:#9a917f;background:repeating-linear-gradient(45deg,#15120d 0 12px,#1b1711 12px 24px)}';
let script = null;
const laden = () => script || (script = new Promise((ja, nein) => { const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + C.client; s.onload = ja; s.onerror = nein; document.head.appendChild(s); }));
function fuellen(p) {
  p.className = 'anzeige'; p.setAttribute('role', 'complementary'); p.setAttribute('aria-label', 'Anzeige'); p.innerHTML = '<small>Anzeige</small>';
  if (vorschau) { p.insertAdjacentHTML('beforeend', '<div class="muster">Anzeigenplatz (Vorschau)</div>'); return; }
  const i = document.createElement('ins'); i.className = 'adsbygoogle';
  Object.assign(i.dataset, { adClient: C.client, adSlot: C.slot, adFormat: 'auto', fullWidthResponsive: 'true' }); p.appendChild(i);
  laden().then(() => (window.adsbygoogle = window.adsbygoogle || []).push({})).catch(() => p.classList.add('leer'));
}
/* Pro-Status wie in ads.js: angemeldet? Dann kurz auf die Antwort warten. Unklar = keine Anzeige für Angemeldete. */
async function pro() { try { const A = window.Arcade; if (!A || typeof A.user !== 'function') return false; if ((A.user() || {}).pro) return true; if (!A.user() || typeof A.loadPro !== 'function') return false;
  return await Promise.race([Promise.resolve(A.loadPro()).then(() => !!(A.user() || {}).pro), new Promise(r => setTimeout(() => r(true), 4000))]); } catch (e) { return false; } }
async function start() {
  const plaetze = [...document.querySelectorAll('[data-anzeige]')]; if (!plaetze.length) return;
  document.head.appendChild(css);
  const io = new IntersectionObserver(es => es.forEach(async e => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    if (!vorschau && await pro()) return;
    if (vorschau || (window.LuxConsent && await LuxConsent.ask())) fuellen(e.target);
  }), { rootMargin: '500px 0px' });
  plaetze.forEach(p => { p.style.minHeight = '1px'; io.observe(p); });
}
if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
