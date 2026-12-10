/* lux.arcade – Lade-Werbesystem (Hauswerbung beim Spielstart)
   ------------------------------------------------------------------
   Stand: Es gibt NOCH KEIN Werbenetzwerk und KEIN AdSense-Konto.
   Bis ein echter Anbieter angebunden ist, zeigt dieses Modul nur
   Hauswerbung (eigene Spots: PRO-Upsell, Sudoku, Quiz Royale, UNO).
   Es werden keine Werbeeinnahmen erzeugt oder vorgetäuscht.

   Einbau:
   - game.html:  LuxAds.showOnce({ carry: true }) vor dem Launch-Overlay
   - Spielseiten: LuxAds.gate() vor dem Boot (kit.js K.run, play.html,
     mp.html, sudoku.html) – einmal pro Seitenaufruf / Start-Flow
   - PRO-Nutzer (Arcade.user().pro, Supabase-RPC my_pro) sehen NIE Werbung.

   Echte Fremdwerbung später: siehe Abschnitt „ANBIETER-STELLE" unten
   und docs/advertising.md (Account, Publisher-ID, CSP in vercel.json). */
(() => {
'use strict';

/* ================= ANBIETER-STELLE (späteres Werbenetzwerk) =================
   Solange hier nichts konfiguriert ist (null), läuft nur Hauswerbung.
   Für echte Fremdwerbung hier den Provider eintragen, z. B.:
     window.LUX_ADS_PROVIDER = {
       scriptUrl: 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX',
       slotId: '1234567890',
       // Optional: eigene Render-Funktion, die den Slot in das übergebene
       // Element einbaut. Fehlt sie, wird nur das Skript geladen und danach
       // auf Hauswerbung zurückgefallen.
       render: slotEl => { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
     };
   ACHTUNG: Ein echter Provider braucht zusätzlich eine CSP-Anpassung in
   vercel.json (script-src / frame-src für die Ad-Domain) und einen
   AdSense-/Netzwerk-Account mit Publisher-ID – siehe docs/advertising.md.
   ========================================================================== */
window.LUX_ADS_PROVIDER = null;

const FLAG = 'lux-ads-shown'; // sessionStorage: Werbung in diesem Start-Flow schon gezeigt
const SKIP_MS = 3000;         // Skip-Button aktiv nach 3 s
const MAX_MS = 6000;          // Interstitial endet spätestens nach 6 s
const RM_SKIP_MS = 0;         // prefers-reduced-motion: Skip sofort
const RM_MAX_MS = 2000;       // prefers-reduced-motion: max. 2 s, statisch
const ROTATE_MS = 2200;       // Wechsel der Haus-Spots

const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/* Haus-Spots: nur eigene Inhalte, keine Fremdwerbung, keine Tracker. */
const SPOTS = [
  { tag: 'lux.arcade Pro', title: 'Werbefrei mit PRO', body: 'Keine Werbeeinblendung beim Spielstart – 1,99 € pro Monat oder Lifetime 24,99 € einmalig.', cta: 'Pro ansehen', href: 'pro.html' },
  { tag: 'Denken', title: 'Sudoku', body: 'Neun mal neun Logik auf grünem Filz. Drei Schwierigkeiten, Notizen und Bestenliste.', cta: 'Sudoku spielen', href: 'game.html?g=sudoku' },
  { tag: 'Mehrspieler', title: 'Quiz Royale', body: 'Zehn Fragen, bis zu vier Spieler, je 20 Sekunden. Wer weiß am meisten?', cta: 'Quiz Royale spielen', href: 'mp.html?g=quizroyale' },
  { tag: 'Mehrspieler', title: 'UNO', body: 'Karten ablegen – wer zuerst keine hat, gewinnt. Mit Freunden oder gegen Bots.', cta: 'UNO spielen', href: 'mp.html?g=uno' }
];

/* ---------- PRO-Erkennung (Arcade.user().pro, Supabase-RPC my_pro) ---------- */
function isProSync() {
  try { const A = window.Arcade; if (!A || typeof A.user !== 'function') return false; const u = A.user(); return !!(u && u.pro); } catch (e) { return false; }
}
function resolvePro() {
  try {
    if (isProSync()) return Promise.resolve(true);
    const A = window.Arcade;
    if (!A || typeof A.user !== 'function') return Promise.resolve(false);
    if (!A.user()) return Promise.resolve(false); // nicht angemeldet -> kein PRO
    if (typeof A.loadPro !== 'function') return Promise.resolve(false);
    // Angemeldet, PRO-Status lädt evtl. noch: kurz warten, aber nie blockieren.
    return Promise.race([
      Promise.resolve().then(() => A.loadPro()).then(() => isProSync()).catch(() => false),
      new Promise(r => setTimeout(() => r(isProSync()), 1200))
    ]);
  } catch (e) { return Promise.resolve(false); }
}

/* ---------- Session-Flag (einmal pro Start-Flow) ---------- */
function consumeFlag() {
  try { if (sessionStorage.getItem(FLAG)) { sessionStorage.removeItem(FLAG); return true; } } catch (e) {}
  return false;
}
function setFlag() { try { sessionStorage.setItem(FLAG, '1'); } catch (e) {} }

/* ---------- Interstitial ---------- */
let styleDone = false;
function ensureStyle() {
  if (styleDone) return; styleDone = true;
  const css = [
    '.lux-ad{position:fixed;inset:0;z-index:200;display:grid;place-items:center;padding:20px;box-sizing:border-box;background:radial-gradient(ellipse at 50% 28%,#1d4d33,#123524 55%,#0b0a09 100%);color:#f4ecd8;font-family:"Avenir Next",system-ui,-apple-system,"Segoe UI",sans-serif}',
    '.lux-ad-card{width:min(100%,520px);text-align:center;background:linear-gradient(#211d17,#14120e);border:1px solid rgba(212,175,55,.45);border-radius:20px;padding:28px 26px 22px;box-shadow:0 24px 60px rgba(0,0,0,.6),inset 0 1px 0 rgba(246,227,161,.15);box-sizing:border-box}',
    '.lux-ad-badge{display:inline-block;font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#d4af37;border:1px solid rgba(212,175,55,.6);border-radius:999px;padding:5px 12px;margin-bottom:18px}',
    '.lux-ad-spot{transition:opacity .35s ease}',
    '.lux-ad-spot.lux-ad-fade{opacity:0}',
    '.lux-ad-tag{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#9a917f;margin:0 0 8px}',
    '.lux-ad-title{font-family:Didot,"Bodoni 72","Playfair Display",Georgia,serif;font-weight:400;font-size:clamp(30px,6vw,44px);line-height:1.1;color:#f6e3a1;margin:0 0 10px}',
    '.lux-ad-body{color:#b8ad97;font-size:16px;line-height:1.6;margin:0 0 20px}',
    '.lux-ad-cta{display:inline-block;color:#1a1408;background:linear-gradient(#f6e3a1,#d4af37 55%,#b08d2c);border:1px solid #e9cf7c;border-radius:999px;padding:12px 26px;font-weight:700;font-size:15px;text-decoration:none;min-height:20px}',
    '.lux-ad-cta:focus-visible,.lux-ad-skip:focus-visible{outline:2px solid #f6e3a1;outline-offset:3px}',
    '.lux-ad-bar{height:3px;background:rgba(212,175,55,.18);border-radius:99px;overflow:hidden;margin:22px 0 14px}',
    '.lux-ad-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d4af37,#f6e3a1)}',
    '.lux-ad-skip{appearance:none;background:transparent;border:1px solid rgba(212,175,55,.4);color:#f4ecd8;border-radius:999px;padding:10px 22px;font:600 14px "Avenir Next",system-ui,sans-serif;cursor:pointer;min-height:44px}',
    '.lux-ad-skip[disabled]{opacity:.45;cursor:default}',
    '.lux-ad-note{font-size:12px;color:#7d7464;margin:12px 0 0}',
    '@media (prefers-reduced-motion: reduce){.lux-ad-spot{transition:none}}'
  ].join('\n');
  try {
    const st = document.createElement('style');
    st.setAttribute('data-lux-ads', '');
    st.textContent = css;
    document.head.appendChild(st);
  } catch (e) {}
}

/* Versucht, einen konfigurierten Fremd-Anbieter in den Slot zu laden.
   Gibt true zurück, wenn ein Provider-Versuch läuft; sonst false (Hauswerbung). */
function tryProvider(slotEl) {
  const p = window.LUX_ADS_PROVIDER;
  if (!p || typeof p !== 'object' || typeof p.scriptUrl !== 'string' || !p.scriptUrl) return false;
  try {
    const done = () => { try { if (typeof p.render === 'function') p.render(slotEl); } catch (e) {} };
    if (document.querySelector('script[src="' + p.scriptUrl + '"]')) { done(); return true; }
    const s = document.createElement('script');
    s.src = p.scriptUrl; s.async = true;
    s.onload = done; s.onerror = () => {};
    document.head.appendChild(s);
    return true;
  } catch (e) { return false; }
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}

function showInterstitial() {
  return new Promise(resolve => {
    let done = false;
    const timers = [];
    const later = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };
    const rm = reduced();
    const skipMs = rm ? RM_SKIP_MS : SKIP_MS;
    const maxMs = rm ? RM_MAX_MS : MAX_MS;
    const t0 = Date.now();
    let overlay = null, skipBtn = null, barFill = null, spotEl = null, rotId = null;

    const cleanup = () => {
      timers.forEach(clearTimeout);
      if (rotId !== null) clearInterval(rotId);
      try { document.removeEventListener('keydown', onKey, true); } catch (e) {}
      try { if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); } catch (e) {}
    };
    const finish = () => { if (done) return; done = true; cleanup(); resolve(true); };

    const onKey = e => {
      if (!e || (e.key !== 'Enter' && e.key !== 'Escape')) return;
      if (skipBtn && !skipBtn.disabled) { try { e.preventDefault(); e.stopPropagation(); } catch (err) {} finish(); }
    };

    try {
      ensureStyle();
      overlay = el('div', 'lux-ad');
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Werbung');

      const card = el('div', 'lux-ad-card');
      card.appendChild(el('span', 'lux-ad-badge', 'Werbung'));

      spotEl = el('div', 'lux-ad-spot');
      const tagEl = el('p', 'lux-ad-tag');
      const titleEl = el('h2', 'lux-ad-title');
      const bodyEl = el('p', 'lux-ad-body');
      const ctaEl = el('a', 'lux-ad-cta');
      spotEl.appendChild(tagEl); spotEl.appendChild(titleEl); spotEl.appendChild(bodyEl); spotEl.appendChild(ctaEl);
      card.appendChild(spotEl);

      const bar = el('div', 'lux-ad-bar');
      barFill = el('i');
      bar.appendChild(barFill);
      card.appendChild(bar);

      skipBtn = el('button', 'lux-ad-skip', 'Werbung überspringen');
      skipBtn.type = 'button';
      skipBtn.disabled = true;
      skipBtn.addEventListener('click', finish);
      card.appendChild(skipBtn);
      card.appendChild(el('p', 'lux-ad-note', 'Hauswerbung von lux.arcade – keine Fremdwerbung, keine Tracker.'));

      overlay.appendChild(card);
      document.body.appendChild(overlay);

      let idx = 0;
      const renderSpot = i => {
        const s = SPOTS[i % SPOTS.length];
        tagEl.textContent = s.tag; titleEl.textContent = s.title; bodyEl.textContent = s.body;
        ctaEl.textContent = s.cta; ctaEl.setAttribute('href', s.href);
      };
      renderSpot(0);
      // Fremd-Anbieter (falls konfiguriert) darf den Slot übernehmen; sonst Haus-Spots.
      const providerActive = tryProvider(spotEl);
      if (!rm && !providerActive) {
        rotId = setInterval(() => {
          idx++;
          spotEl.classList.add('lux-ad-fade');
          later(() => { renderSpot(idx); spotEl.classList.remove('lux-ad-fade'); }, 350);
        }, ROTATE_MS);
      }

      const tick = () => {
        if (done) return;
        const dt = Date.now() - t0;
        if (barFill) barFill.style.width = Math.min(100, (dt / maxMs) * 100) + '%';
        if (skipBtn) {
          if (dt >= skipMs) {
            if (skipBtn.disabled) { skipBtn.disabled = false; skipBtn.textContent = 'Werbung überspringen'; try { skipBtn.focus(); } catch (e) {} }
          } else {
            skipBtn.textContent = 'Werbung überspringen (' + Math.ceil((skipMs - dt) / 1000) + ')';
          }
        }
      };
      const tickId = setInterval(tick, 100); timers.push(tickId);
      tick();
      if (skipMs <= 0 && skipBtn) { skipBtn.disabled = false; try { skipBtn.focus(); } catch (e) {} }

      document.addEventListener('keydown', onKey, true);
      later(finish, maxMs);           // automatisches Ende
      later(finish, maxMs + 1500);    // Sicherheitsnetz: nie blockieren
    } catch (e) {
      finish();
    }
  });
}

/* ---------- Öffentliche API ---------- */
let gatePromise = null;
let shownThisPage = false;

function showOnce(opts) {
  opts = opts || {};
  if (shownThisPage || consumeFlag()) return Promise.resolve(false);
  return resolvePro().then(isPro => {
    if (isPro || shownThisPage || consumeFlag()) return false;
    return showInterstitial().then(shown => {
      shownThisPage = !!shown;
      if (shown && opts.carry) setFlag(); // Zielseite nach dem Redirect kein 2. Mal
      return shown;
    });
  }).catch(() => false);
}

function gate() {
  if (!gatePromise) gatePromise = showOnce();
  return gatePromise;
}

window.LuxAds = {
  gate,
  showOnce,
  isPro: isProSync,
  spots: SPOTS,
  version: 1
};
})();
