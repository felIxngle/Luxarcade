/* lux.arcade – Werbe-Platzhalter beim Öffnen eines Spiels (Pre-Roll).
   - Läuft nur auf Spielseiten (Canvas), nie für PRO-Mitglieder.
   - Standard ist ein lokaler Platzhalter (kein Netzwerk, keine Tracker).
   - Frequenzbegrenzung: höchstens eine Einblendung pro 2 Minuten und Sitzung.
   - Ein/Aus, Anbieter und Dauer kommen aus dem Admin-Dashboard (RPC public_settings); ohne Datenbank gelten die Defaults unten.
   Echte Anbieter (Adapter unten) sind UNGETESTET und brauchen vorher Anpassungen an der Content-Security-Policy in vercel.json
   sowie eine Einwilligungsabfrage (Cookie-/TCF-Banner), siehe README-ADS.md. */
(() => {
'use strict';
const DEFAULTS = { enabled: true, provider: 'placeholder', durationSec: 5, skipAfterSec: 3, minGapSec: 120, publisherId: '', adTagUrl: '' };
const isGamePage = () => !!(document.getElementById('c') || document.querySelector('body > canvas'));
const KEY = 'lux-ad-last';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const race = (p, ms) => Promise.race([p, sleep(ms).then(() => null)]);

const CSS = `
.lx-ad{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:16px;background:rgba(6,5,4,.94);backdrop-filter:blur(8px);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#f4ecd8;animation:lxIn .3s ease}
@keyframes lxIn{from{opacity:0}}
.lx-card{width:min(560px,100%);background:#14110c;border:1px solid rgba(212,175,55,.35);border-radius:20px;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.7)}
.lx-top{display:flex;justify-content:space-between;align-items:center;padding:10px 16px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#a99a72;border-bottom:1px solid rgba(212,175,55,.15)}
.lx-slot{position:relative;aspect-ratio:16/9;display:grid;place-items:center;text-align:center;padding:20px;overflow:hidden;background:radial-gradient(circle at 25% 20%,rgba(212,175,55,.22),transparent 55%),radial-gradient(circle at 80% 90%,rgba(246,227,161,.1),transparent 50%),#0f0c08}
.lx-slot:before{content:"";position:absolute;inset:-40%;background:conic-gradient(from 0deg,transparent 0 70%,rgba(246,227,161,.14) 80%,transparent 90%);animation:lxSpin 6s linear infinite}
@keyframes lxSpin{to{transform:rotate(360deg)}}
.lx-copy{position:relative}.lx-copy h3{margin:0 0 6px;font:400 clamp(22px,5vw,34px)/1.1 Georgia,"Times New Roman",serif;color:#f6e3a1}
.lx-copy p{margin:0;color:#a99a72;font-size:14px;line-height:1.5}
.lx-bar{height:3px;background:rgba(212,175,55,.15)}.lx-bar i{display:block;height:100%;background:linear-gradient(90deg,#9c7a24,#f6e3a1);transform-origin:left;transform:scaleX(0)}
.lx-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 16px;flex-wrap:wrap}
.lx-count{font-size:13px;color:#a99a72}
.lx-btns{display:flex;gap:8px}
.lx-btn{font:600 13px system-ui,sans-serif;border-radius:10px;padding:9px 16px;border:1px solid rgba(212,175,55,.4);background:transparent;color:#f6e3a1;cursor:pointer;text-decoration:none}
.lx-btn[disabled]{opacity:.4;cursor:not-allowed}.lx-btn.p{background:linear-gradient(#f6e3a1,#d4af37);color:#1a1408;border:0}
.lx-vid,.lx-vid video,.lx-vid div{width:100%;height:100%}
@media(prefers-reduced-motion:reduce){.lx-slot:before,.lx-ad{animation:none}}`;

// ---------- Adapter (Promise resolved IMMER; Fehler dürfen das Spiel nie blockieren) ----------
const loadScript = (src, attrs = {}) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v)); s.onload = res; s.onerror = () => rej(new Error('load ' + src)); document.head.appendChild(s); });
const adapters = {
  // 1) lokaler Platzhalter
  placeholder(cfg, root, done) {
    const slot = root.querySelector('.lx-slot');
    slot.innerHTML = '<div class="lx-copy"><h3>Hier läuft deine Werbung</h3><p>Pre-Roll-Slot (16:9). Anbieter und Dauer stellt der Admin ein.<br>Mit lux.arcade Pro spielst du ohne Werbung.</p></div>';
    return { dur: cfg.durationSec, skip: cfg.skipAfterSec, ticking: true };
  },
  // 2) Google IMA SDK (VAST/VMAP-Video) – ungetestet. Braucht CSP: script-src/frame-src/img-src/connect-src für imasdk.googleapis.com, pubads.g.doubleclick.net u. a.
  ima(cfg, root, done) {
    if (!cfg.adTagUrl) { done('no-ad-tag'); return null; }
    const slot = root.querySelector('.lx-slot'); slot.innerHTML = '<div class="lx-vid"><video playsinline muted></video><div></div></div>';
    loadScript('https://imasdk.googleapis.com/js/sdkloader/ima3.js').then(() => {
      const v = slot.querySelector('video'), box = slot.querySelector('.lx-vid div'), adc = new google.ima.AdDisplayContainer(box, v); adc.initialize();
      const loader = new google.ima.AdsLoader(adc);
      loader.addEventListener(google.ima.AdErrorEvent.Type.AD_ERROR, () => done('ima-error'));
      loader.addEventListener(google.ima.AdsManagerLoadedEvent.Type.ADS_MANAGER_LOADED, e => {
        const m = e.getAdsManager(v);
        [google.ima.AdErrorEvent.Type.AD_ERROR, google.ima.AdEvent.Type.ALL_ADS_COMPLETED, google.ima.AdEvent.Type.SKIPPED].forEach(t => m.addEventListener(t, () => { try { m.destroy(); } catch (e) {} done('ima'); }));
        const r = box.getBoundingClientRect(); m.init(r.width || 560, r.height || 315, google.ima.ViewMode.NORMAL); m.start();
      });
      const req = new google.ima.AdsRequest(); req.adTagUrl = cfg.adTagUrl; loader.requestAds(req);
    }).catch(() => done('ima-load-failed'));
    return { dur: 30, skip: 0, ticking: false };
  },
  // 3) Google AdSense „H5 Games Ads“ (adBreak) – ungetestet. Braucht Freischaltung durch Google + CSP für pagead2.googlesyndication.com.
  adsense(cfg, root, done) {
    if (!cfg.publisherId) { done('no-publisher-id'); return null; }
    loadScript('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.publisherId), { crossorigin: 'anonymous' }).then(() => {
      window.adsbygoogle = window.adsbygoogle || []; window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
      window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
      window.adBreak({ type: 'start', name: 'game-start', adBreakDone: () => done('adsense') });
    }).catch(() => done('adsense-load-failed'));
    return { dur: 12, skip: 0, ticking: false };
  }
};

function run(cfg, game) {
  return new Promise(resolve => {
    if (!document.getElementById('lx-ad-css')) { const st = document.createElement('style'); st.id = 'lx-ad-css'; st.textContent = CSS; document.head.appendChild(st); }
    const root = document.createElement('div'); root.className = 'lx-ad'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Anzeige');
    root.innerHTML = '<div class="lx-card"><div class="lx-top"><span>Anzeige</span><span>' + game + '</span></div><div class="lx-slot"></div><div class="lx-bar"><i></i></div>' +
      '<div class="lx-foot"><span class="lx-count"></span><span class="lx-btns"><a class="lx-btn" href="pro.html" target="_blank" rel="noopener">Werbefrei mit Pro</a><button class="lx-btn p" disabled>Überspringen</button></span></div></div>';
    document.body.appendChild(root);
    const bar = root.querySelector('.lx-bar i'), count = root.querySelector('.lx-count'), skip = root.querySelector('.lx-btn.p');
    let finished = false, raf = 0;
    const done = why => { if (finished) return; finished = true; cancelAnimationFrame(raf); root.remove(); try { sessionStorage.setItem(KEY, String(Date.now())); } catch (e) {} (window.LuxAdLog = window.LuxAdLog || []).push({ at: Date.now(), provider: cfg.provider, result: why }); resolve(why); };
    skip.onclick = () => done('skipped');
    const plan = (adapters[cfg.provider] || adapters.placeholder)(cfg, root, done);
    if (!plan) return;
    const t0 = performance.now(), hard = plan.dur + 8;
    (function tick(now) {
      if (finished) return; const t = (now - t0) / 1000;
      if (plan.ticking) bar.style.transform = 'scaleX(' + Math.min(1, t / plan.dur) + ')';
      if (t >= plan.skip) { if (skip.disabled) { skip.disabled = false; skip.focus(); } count.textContent = plan.ticking ? 'Spiel startet in ' + Math.max(0, Math.ceil(plan.dur - t)) + ' s' : ''; }
      else count.textContent = 'Überspringen in ' + Math.ceil(plan.skip - t) + ' s';
      if (plan.ticking && t >= plan.dur) return done('completed');
      if (t >= hard) return done('timeout');
      raf = requestAnimationFrame(tick);
    })(t0);
  });
}

async function main() {
  if (!isGamePage() || /[?&]noads\b/.test(location.search)) return;
  const A = window.Arcade; let cfg = { ...DEFAULTS };
  // Pro-Status und Admin-Einstellungen parallel holen, höchstens 1,8 s warten
  const [pro, remote] = await Promise.all([A && A.loadPro ? race(A.loadPro(), 1800) : null, A && A.publicSettings ? race(A.publicSettings(), 1800) : null]);
  if ((pro && pro.pro) || (A && A.pro && A.pro().pro)) return;
  if (remote && typeof remote === 'object') {
    if (typeof remote.ads_enabled === 'boolean') cfg.enabled = remote.ads_enabled;
    if (typeof remote.ads_provider === 'string' && adapters[remote.ads_provider]) cfg.provider = remote.ads_provider;
    ['durationSec:ads_duration', 'skipAfterSec:ads_skip', 'minGapSec:ads_gap'].forEach(p => { const [k, r] = p.split(':'), n = remote[r] === null || remote[r] === undefined || remote[r] === '' ? NaN : Number(remote[r]); if (Number.isFinite(n) && n >= 0 && n <= 60 * 30) cfg[k] = n; });
    if (typeof remote.ads_publisher_id === 'string') cfg.publisherId = remote.ads_publisher_id.slice(0, 60);
    if (typeof remote.ads_tag_url === 'string' && /^https:\/\//.test(remote.ads_tag_url)) cfg.adTagUrl = remote.ads_tag_url.slice(0, 2000);
  }
  if (!cfg.enabled) return;
  let last = 0; try { last = Number(sessionStorage.getItem(KEY)) || 0; } catch (e) {}
  if (Date.now() - last < cfg.minGapSec * 1000) return;
  const title = (document.title || '').replace(/\s*[–-]\s*lux\.arcade.*$/i, '').slice(0, 40);
  await run(cfg, title.replace(/[<>&"]/g, ''));
}
window.LuxAds = { defaults: DEFAULTS, adapters: Object.keys(adapters) };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main); else main();
})();
