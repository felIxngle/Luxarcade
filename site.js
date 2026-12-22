/* lux.arcade – Kopf, Fuß, Konto, Rang und Startadressen für die Website-Seiten */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = window.LuxIcons || { logo: () => '', icon: () => '' };
const PR = window.LuxProgress || { rank: xp => ({ pct: 0, level: 0, name: 'Novize', xp: xp || 0 }), load: () => ({ xp: 0, games: {} }), laurels: () => [false, false, false], game: () => ({ plays: 0, best: 0, records: 0 }) };
const CATN = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denken', brett: 'Brett', multi: 'Mehrspieler' };
const brand = () => `<a class="brand" href="./" aria-label="lux.arcade, Startseite">lux<em>.</em>arcade</a>`;
const page = location.pathname.split('/').pop() || 'index.html';
/* Saubere Adressen (/games, /spiele/snake) wie .html-Adressen behandeln */
const path = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
const slug = page.replace(/\.html$/, '');
const TAB = path === '/' || path === '' ? 'start' : /^\/(games$|kategorie\/|spiele\/)/.test(path) ? 'spiele' : path === '/erfolge' ? 'erfolge' : path === '/pro' ? 'pro' : '';
const NOTAB = /^(sudoku|admin)$/.test(slug);
function header() {
  const h = $('#hdr'); if (!h) return;
  let r = { pct: 0, level: 0, name: 'Novize', xp: 0 };
  try { if (PR && typeof PR.rank === 'function' && typeof PR.load === 'function') { r = PR.rank(PR.load().xp); if (!Number.isFinite(r.pct)) r.pct = 0; r.pct = Math.max(0, Math.min(1, r.pct)); } } catch (e) {}
  h.className = 'hdr wrap';
  h.innerHTML = `${brand()}<nav class="nav" aria-label="Hauptnavigation">
    <a class="link${slug === 'games' ? ' on' : ''}" href="games.html" aria-label="Spiele">${I.icon('puzzle')}<span>Spiele</span></a>
    <a class="link${slug === 'pro' ? ' on' : ''}" href="pro.html" aria-label="Pro">${I.icon('pro')}<span>Pro</span></a>
    <a class="rank" href="erfolge.html" title="Dein Rang" aria-label="Dein Rang: ${esc(r.name)}, ${r.xp} XP"><span class="ring"><i>${r.level + 1}</i></span><b>Erfolge</b></a>
    <span id="acct"></span></nav>`;
  /* Handy: Navigationsleiste am unteren Rand (Daumen-Bedienung); per CSS nur auf schmalen Bildschirmen sichtbar */
  if (!NOTAB && !document.querySelector('.tabbar')) {
    const t = (k, href, label) => `<a href="${href}"${TAB === k ? ' class="on" aria-current="page"' : ''}>${label}</a>`;
    const bar = document.createElement('nav'); bar.className = 'tabbar'; bar.setAttribute('aria-label', 'Navigation');
    bar.innerHTML = t('start', './', 'Start') + t('spiele', 'games.html', 'Spiele') + t('erfolge', 'erfolge.html', 'Erfolge') + t('pro', 'pro.html', 'Pro');
    document.body.appendChild(bar); document.body.classList.add('has-tab');
  }
  const acct = p => { const a = $('#acct'); if (!a) return;
    a.innerHTML = p ? `<button class="btn sm" id="me">${p.pro ? '<span class="badge">PRO</span> ' : ''}${esc(p.name.split(' ')[0].slice(0, 16))}</button>` : `<button class="btn sm" id="li">Anmelden</button>`;
    if (p && window.Arcade && Arcade.tagsFor) { Arcade.tagsFor([p.id]).then(t => { const l = (t[p.id] || []).slice(0, 1), b = $('#me'); if (l.length && b && !b.querySelector('.ar-tag')) b.insertAdjacentHTML('beforeend', ' ' + Arcade.tagChips(l)); }).catch(() => {}); }
    if (p && window.Arcade && Arcade.isAdmin) { Arcade.isAdmin().then(ok => { const n = document.querySelector('.nav'); if (ok && n && !n.querySelector('[data-adm]')) n.insertAdjacentHTML('afterbegin', '<a class="link adm-link" data-adm href="admin.html"><span>Admin</span></a>'); }).catch(() => {}); }
    const li = $('#li'), me = $('#me'); if (li) li.onclick = () => { try { if (window.Arcade && typeof Arcade.login === 'function') Arcade.login(); } catch (e) {} }; if (me) me.onclick = () => { try { if (window.Arcade && typeof Arcade.openBoard === 'function') Arcade.openBoard('tetris'); } catch (e) {} }; };
  try { if (window.Arcade && typeof Arcade.onAuth === 'function') Arcade.onAuth(acct); else acct(null); } catch (e) { acct(null); }
}
function footer() {
  const f = $('#ftr'); if (!f) return; f.className = 'ftr wrap';
  /* Impressum und Datenschutz bleiben direkt erreichbar (gesetzlich „unmittelbar erreichbar“) */
  f.innerHTML = `<p class="claim">Spielen, veredelt.</p>
    <nav aria-label="Entdecken"><a href="games.html">Alle Spiele</a><a href="erfolge.html">Erfolge</a><a href="pro.html">Pro</a><a href="faq.html">Fragen</a><a href="#" id="finst" hidden>App installieren</a></nav>
    <nav class="flegal" aria-label="Rechtliches"><a href="impressum.html">Impressum</a><a href="datenschutz.html">Datenschutz</a><a href="agb.html">AGB</a><a href="widerruf.html">Widerruf</a><a href="#" id="fcs">Datenschutz-Einstellungen</a></nav>
    <p class="fbot">© ${new Date().getFullYear()} lux.arcade</p>`;
  $('#fcs').onclick = e => { e.preventDefault(); if (window.LuxConsent) LuxConsent.open(); };
  /* App installieren: Android/Chrome über das Installations-Angebot des Browsers, iPhone/iPad mit kurzer Anleitung */
  const inst = $('#finst'), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const show = () => { if (!standalone) inst.hidden = false; };
  if (window.__luxInstall || ios) show(); addEventListener('lux-installable', show);
  addEventListener('appinstalled', () => { inst.hidden = true; });
  inst.onclick = e => { e.preventDefault(); const ev = window.__luxInstall;
    if (ev) { ev.prompt(); ev.userChoice.finally(() => { window.__luxInstall = null; inst.hidden = true; }); }
    else { const m = document.createElement('div'); m.className = 'ar-modal';
      m.innerHTML = `<div class="ar-card" style="padding:0 0 18px"><div class="ar-head"><h2>Als App installieren</h2><button class="ar-x" aria-label="Schließen">✕</button></div>
        <ol style="margin:4px 22px 0;padding-left:20px;line-height:1.9;color:var(--ivory)"><li>Tippe auf das <b>Teilen-Symbol</b> (unten beim iPhone, oben beim iPad).</li><li>Wähle <b>„Zum Home-Bildschirm“</b>.</li><li>Tippe auf <b>„Hinzufügen“</b>.</li></ol>
        <p style="margin:12px 22px 0;color:var(--muted);font-size:14px">Danach startet lux.arcade wie eine App – im Vollbild und ohne Adressleiste.</p></div>`;
      document.body.appendChild(m); const close = () => m.remove();
      m.addEventListener('pointerdown', ev => { if (ev.target === m) close(); }); m.querySelector('.ar-x').onclick = close; } };
}
/* ---- Startadressen: ein Tipp, und das Spiel läuft (?los=1 überspringt das Zwischenmenü, siehe kit.js und mp.js).
   Werbung und Einwilligung laufen unverändert davor (ads.js, consent.js). ---- */
const SELF = /^(sudoku|estate)$/; // starten ohnehin ohne Zwischenmenü bzw. brauchen ihre eigene Auswahl
const start = g => '/' + g.href + (SELF.test(g.id) ? '' : (g.href.includes('?') ? '&' : '?') + 'los=1');
const page_ = g => '/spiele/' + encodeURIComponent(g.slug) + '.html';
const C = window.LuxCovers || { tile: g => `<a href="${page_(g)}">${esc(g.title)}</a>`, face: () => '', num: g => g.num };
window.LuxSite = { $, esc, CATN, start, page: page_, tile: C.tile, face: C.face, num: C.num };
const bootSite = () => { header(); footer(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootSite); else bootSite();
})();
