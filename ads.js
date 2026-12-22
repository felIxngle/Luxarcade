/* lux.arcade – Lade-Werbesystem (Hauswerbung beim Spielstart)
   ------------------------------------------------------------------
   Google AdSense ist vorbereitet: Publisher-ID und Anzeigenblock in config.js
   (window.LUX_ADSENSE) eintragen. Google wird NUR nach Einwilligung geladen
   (consent.js); ohne Einwilligung oder ohne ID läuft Hauswerbung
   (eigene Spots: PRO-Upsell, Sudoku, Quiz Royale, Letzte Karte).

   Einbau:
   - game.html:  LuxAds.showOnce({ carry: true }) vor dem Launch-Overlay
   - Spielseiten: LuxAds.gate() vor dem Boot (kit.js K.run, play.html,
     mp.html, sudoku.html) – einmal pro Seitenaufruf / Start-Flow
   - PRO-Nutzer (Arcade.user().pro, Supabase-RPC my_pro) sehen NIE Werbung.

   Echte Fremdwerbung später: siehe Abschnitt „ANBIETER-STELLE" unten
   und README-ADS.md (Account, Publisher-ID, CSP in deploy/Caddyfile).

   Admin-Einstellungen (admin.html → „Werbung"): Ein/Aus, Dauer, Skip-Zeit,
   Mindestabstand und Anbieter kommen über die RPC public_settings
   (Arcade.publicSettings). Ohne Datenbank gelten die Standardwerte unten
   (= bisheriges Verhalten: Hauswerbung, einmal pro Start-Flow, ?noads aus). */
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
   ACHTUNG: Ein anderer Provider braucht zusätzlich eine CSP-Anpassung in
   deploy/Caddyfile (script-src / frame-src für die Ad-Domain) – siehe README-ADS.md.
   ========================================================================== */
window.LUX_ADS_PROVIDER = null;

/* Einstellungen aus dem Admin-Dashboard (Standard = bisheriges Verhalten). */
const AS = window.LUX_ADSENSE || {};
const CFG = { enabled: true, duration: null, skip: null, gap: 0, provider: 'placeholder', publisherId: /^ca-pub-\d{10,20}$/.test(AS.client || '') ? AS.client : '', adSlot: /^\d{6,20}$/.test(AS.slot || '') ? AS.slot : '', adTagUrl: '' };
const GAP_KEY = 'lux-ad-last';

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
  { tag: 'Denken', title: 'Sudoku', body: 'Neun mal neun Logik auf grünem Filz. Drei Schwierigkeiten, Notizen und Bestenliste.', cta: 'Sudoku spielen', href: 'spiele/sudoku.html' },
  { tag: 'Mehrspieler', title: 'Quiz Royale', body: 'Zehn Fragen, bis zu vier Spieler, je 20 Sekunden. Wer weiß am meisten?', cta: 'Quiz Royale spielen', href: 'mp.html?g=quizroyale' },
  { tag: 'Mehrspieler', title: 'Letzte Karte', body: 'Karten ablegen – wer zuerst keine hat, gewinnt. Mit Freunden oder gegen Bots.', cta: 'Letzte Karte spielen', href: 'mp.html?g=uno' }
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

/* ---------- Einstellungen laden (Admin-Dashboard) ---------- */
const loadScript = (src, attrs) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; Object.entries(attrs || {}).forEach(([k, v]) => s.setAttribute(k, v)); s.onload = res; s.onerror = () => rej(new Error('load')); document.head.appendChild(s); });
/* Anbieter-Adapter. google:true = läuft nur nach Einwilligung (consent.js).
   run(slotEl, done): done() beendet das Interstitial; Fehler -> stilles Fallback auf Hauswerbung. */
const ADAPTERS = {
  ima: cfg => !cfg.adTagUrl ? null : { google: true, maxSec: 35, run(slot, done) {
    slot.innerHTML = '<div style="width:100%;aspect-ratio:16/9"><video playsinline muted style="width:100%;height:100%"></video><div style="position:absolute;inset:0"></div></div>';
    loadScript('https://imasdk.googleapis.com/js/sdkloader/ima3.js').then(() => {
      const v = slot.querySelector('video'), box = v.nextElementSibling, adc = new google.ima.AdDisplayContainer(box, v); adc.initialize();
      const loader = new google.ima.AdsLoader(adc);
      loader.addEventListener(google.ima.AdErrorEvent.Type.AD_ERROR, () => done());
      loader.addEventListener(google.ima.AdsManagerLoadedEvent.Type.ADS_MANAGER_LOADED, e => {
        const m = e.getAdsManager(v);
        [google.ima.AdErrorEvent.Type.AD_ERROR, google.ima.AdEvent.Type.ALL_ADS_COMPLETED, google.ima.AdEvent.Type.SKIPPED].forEach(t => m.addEventListener(t, () => { try { m.destroy(); } catch (x) {} done(); }));
        const r = box.getBoundingClientRect(); m.init(r.width || 480, r.height || 270, google.ima.ViewMode.NORMAL); m.start();
      });
      const req = new google.ima.AdsRequest(); req.adTagUrl = cfg.adTagUrl; loader.requestAds(req);
    }).catch(() => {});
  } },
  adsense: cfg => !cfg.publisherId || !(cfg.adSlot || AS.h5) ? null : cfg.adSlot ? { google: true, maxSec: 0, run(slot) {
    /* Normaler AdSense-Anzeigenblock im Interstitial. Bleibt er leer, kommt die Hauswerbung zurück. */
    const keep = slot.innerHTML;
    slot.innerHTML = '';
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.cssText = 'display:block;min-height:250px;width:100%';
    ins.setAttribute('data-ad-client', cfg.publisherId);
    ins.setAttribute('data-ad-slot', cfg.adSlot);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    slot.appendChild(ins);
    try { const n = slot.parentNode.querySelector('.lux-ad-note'); if (n) n.textContent = 'Anzeige – bereitgestellt von Google AdSense.'; } catch (e) {}
    const back = () => { try { if (ins.isConnected && (ins.getAttribute('data-ad-status') === 'unfilled' || !ins.querySelector('iframe'))) slot.innerHTML = keep; } catch (e) {} };
    loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.publisherId), { crossorigin: 'anonymous' })
      .then(() => { (window.adsbygoogle = window.adsbygoogle || []).push({}); setTimeout(back, 2500); })
      .catch(() => { slot.innerHTML = keep; });
  } } : { google: true, maxSec: 15, run(slot, done) {
    loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.publisherId), { crossorigin: 'anonymous' }).then(() => {
      window.adsbygoogle = window.adsbygoogle || []; window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
      window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
      window.adBreak({ type: 'start', name: 'game-start', adBreakDone: () => done() });
    }).catch(() => {});
  } }
};
const num = v => (v === null || v === undefined || v === '') ? NaN : Number(v);
let settingsP = null;
function loadSettings() {
  if (settingsP) return settingsP;
  settingsP = Promise.race([
    Promise.resolve().then(() => (window.Arcade && typeof Arcade.publicSettings === 'function') ? Arcade.publicSettings() : null),
    new Promise(r => setTimeout(() => r(null), 1500))
  ]).then(r => {
    if (!r || typeof r !== 'object') return;
    if (typeof r.ads_enabled === 'boolean') CFG.enabled = r.ads_enabled;
    if (typeof r.ads_provider === 'string' && (r.ads_provider === 'placeholder' || ADAPTERS[r.ads_provider])) CFG.provider = r.ads_provider;
    [['duration', 'ads_duration'], ['skip', 'ads_skip'], ['gap', 'ads_gap']].forEach(([k, rk]) => { const n = num(r[rk]); if (Number.isFinite(n) && n >= 0 && n <= 1800) CFG[k] = n; });
    if (typeof r.ads_publisher_id === 'string' && /^ca-pub-\d{10,20}$/.test(r.ads_publisher_id.trim())) CFG.publisherId = r.ads_publisher_id.trim();
    if (typeof r.ads_tag_url === 'string' && /^https:\/\//.test(r.ads_tag_url)) CFG.adTagUrl = r.ads_tag_url.slice(0, 2000);
  }).catch(() => {}).then(() => {
    // Anbieter aus dem Admin, sonst AdSense, sobald in config.js eine Publisher-ID steht.
    // Nur nutzen, wenn im Code (LUX_ADS_PROVIDER) keiner fest eingetragen ist.
    const name = CFG.provider !== 'placeholder' ? CFG.provider : (CFG.publisherId ? 'adsense' : '');
    if (!window.LUX_ADS_PROVIDER && ADAPTERS[name]) { const a = ADAPTERS[name](CFG); if (a) window.LUX_ADS_PROVIDER = a; }
  });
  return settingsP;
}
function gapBlocks() {
  if (!(CFG.gap > 0)) return false;
  try { return Date.now() - (Number(sessionStorage.getItem(GAP_KEY)) || 0) < CFG.gap * 1000; } catch (e) { return false; }
}
function noteShown() { try { sessionStorage.setItem(GAP_KEY, String(Date.now())); } catch (e) {} }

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
function tryProvider(slotEl, onDone) {
  const p = window.LUX_ADS_PROVIDER;
  if (p && p.google && !(window.LuxConsent && LuxConsent.ads())) return false; // ohne Einwilligung nichts von Google
  if (p && typeof p === 'object' && typeof p.run === 'function') { try { p.run(slotEl, onDone); return p; } catch (e) { return false; } }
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
    let maxMs = rm ? RM_MAX_MS : (CFG.duration !== null ? Math.max(1, CFG.duration) * 1000 : MAX_MS);
    let skipMs = rm ? RM_SKIP_MS : (CFG.skip !== null ? CFG.skip * 1000 : SKIP_MS);
    skipMs = Math.min(skipMs, maxMs);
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
      const providerActive = tryProvider(spotEl, finish);
      // Video-/Netzwerk-Anbieter brauchen länger als die Haus-Spots.
      if (providerActive && providerActive.maxSec) maxMs = Math.max(maxMs, providerActive.maxSec * 1000);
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
  if (/[?&]noads\b/.test(location.search)) return Promise.resolve(false);
  return Promise.all([resolvePro(), loadSettings()]).then(([isPro]) => {
    if (isPro || !CFG.enabled || gapBlocks() || shownThisPage || consumeFlag()) return false;
    const p = window.LUX_ADS_PROVIDER;
    return ((p && p.google && window.LuxConsent) ? LuxConsent.ask().catch(() => false) : Promise.resolve()).then(() => showInterstitial()).then(shown => {
      shownThisPage = !!shown;
      if (shown) noteShown();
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
  config: CFG,
  adapters: Object.keys(ADAPTERS),
  version: 2
};
})();
