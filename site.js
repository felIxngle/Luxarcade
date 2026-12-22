/* lux.arcade – Kopf, Fuß, Konto, Kacheln und Verzeichnis für die Website-Seiten */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CATN = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denken', brett: 'Brett', multi: 'Mehrspieler' };
/* Saubere Adressen (/games, /spiele/snake) wie .html-Adressen behandeln */
const path = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
const slug = path.split('/').pop();
const TAB = path === '/' || path === '' ? 'start' : /^\/(games$|kategorie\/|spiele\/|sudoku$)/.test(path) ? 'spiele' : path === '/erfolge' ? 'erfolge' : path === '/pro' ? 'pro' : '';
const NOTAB = /^(sudoku|admin)$/.test(slug);
const cur = k => TAB === k ? ' aria-current="page"' : '';
const de = n => Number(n).toLocaleString('de-DE');
function header() {
  const h = $('#hdr'); if (!h) return;
  h.className = 'hdr wrap';
  h.innerHTML = `<a class="brand" href="/">lux<em>.</em>arcade</a><nav class="nav" aria-label="Hauptnavigation">
    <a class="link" href="/games.html"${cur('spiele')}>Spiele</a><a class="link" href="/erfolge.html"${cur('erfolge')}>Erfolge</a><a class="link" href="/pro.html"${cur('pro')}>Pro</a><span id="acct"></span></nav>`;
  /* Handy: Navigationsleiste am unteren Rand; per CSS nur auf schmalen Bildschirmen sichtbar */
  if (!NOTAB && !$('.tabbar')) {
    const bar = document.createElement('nav'); bar.className = 'tabbar'; bar.setAttribute('aria-label', 'Navigation');
    bar.innerHTML = [['start', '/', 'Start'], ['spiele', '/games.html', 'Spiele'], ['erfolge', '/erfolge.html', 'Erfolge'], ['pro', '/pro.html', 'Pro']].map(([k, u, t]) => `<a href="${u}"${cur(k)}>${t}</a>`).join('');
    document.body.appendChild(bar); document.body.classList.add('has-tab');
  }
  const acct = p => { const a = $('#acct'); if (!a) return;
    a.innerHTML = p ? `<button class="konto da" id="me" aria-label="Konto von ${esc(p.name)}">${p.pro ? '<span class="badge">Pro</span>' : ''}${esc(p.name.split(' ')[0].slice(0, 16))}</button>` : '<button class="konto" id="li">Anmelden</button>';
    if (p && window.Arcade && Arcade.tagsFor) { Arcade.tagsFor([p.id]).then(t => { const l = (t[p.id] || []).slice(0, 1), b = $('#me'); if (l.length && b && !b.querySelector('.ar-tag')) b.insertAdjacentHTML('beforeend', ' ' + Arcade.tagChips(l)); }).catch(() => {}); }
    if (p && window.Arcade && Arcade.isAdmin) { Arcade.isAdmin().then(ok => { const n = $('.nav'); if (ok && n && !n.querySelector('[data-adm]')) n.insertAdjacentHTML('afterbegin', '<a class="link adm-link" data-adm href="/admin.html">Admin</a>'); }).catch(() => {}); }
    const li = $('#li'), me = $('#me'); if (li) li.onclick = () => { try { if (window.Arcade && typeof Arcade.login === 'function') Arcade.login(); } catch (e) {} }; if (me) me.onclick = () => { try { if (window.Arcade && typeof Arcade.openBoard === 'function') Arcade.openBoard('tetris'); } catch (e) {} }; };
  try { if (window.Arcade && typeof Arcade.onAuth === 'function') { acct(null); Arcade.onAuth(acct); } else acct(null); } catch (e) { acct(null); }
}
function footer() {
  const f = $('#ftr'); if (!f) return; f.className = 'ftr wrap';
  f.innerHTML = `<span>© ${new Date().getFullYear()} lux.arcade</span><a href="#" id="finst" hidden>App installieren</a><a href="/faq.html">Fragen</a><a href="/impressum.html">Impressum</a><a href="/datenschutz.html">Datenschutz</a><a href="/agb.html">AGB</a><a href="/widerruf.html">Widerruf</a><a href="#" id="fcs" role="button">Datenschutz-Einstellungen</a>`;
  f.querySelector('#fcs').onclick = e => { e.preventDefault(); if (window.LuxConsent) LuxConsent.open(); };
  /* App installieren: Android/Chrome über das Installations-Angebot des Browsers, iPhone/iPad mit kurzer Anleitung */
  const inst = f.querySelector('#finst'), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const show = () => { if (!standalone) inst.hidden = false; };
  if (window.__luxInstall || ios) show(); addEventListener('lux-installable', show);
  addEventListener('appinstalled', () => { inst.hidden = true; });
  inst.onclick = e => { e.preventDefault(); const ev = window.__luxInstall;
    if (ev) { ev.prompt(); ev.userChoice.finally(() => { window.__luxInstall = null; inst.hidden = true; }); }
    else { const m = document.createElement('div'); m.className = 'ar-modal';
      m.innerHTML = `<div class="ar-card" style="padding:0 0 18px"><div class="ar-head"><h2>Als App installieren</h2><button class="ar-x" aria-label="Schließen">✕</button></div>
        <ol style="margin:4px 22px 0;padding-left:20px;line-height:1.9;"><li>Tippe auf das <b>Teilen-Symbol</b> (unten beim iPhone, oben beim iPad).</li><li>Wähle <b>„Zum Home-Bildschirm“</b>.</li><li>Tippe auf <b>„Hinzufügen“</b>.</li></ol>
        <p style="margin:12px 22px 0;color:var(--lx-muted)">Danach startet lux.arcade wie eine App – im Vollbild und ohne Adressleiste.</p></div>`;
      document.body.appendChild(m); const close = () => m.remove();
      m.addEventListener('pointerdown', ev => { if (ev.target === m) close(); }); m.querySelector('.ar-x').onclick = close; } };
}

/* ---- Spiele: Adressen, Kacheln, Verzeichnis ---- */
const COVER = new Map((window.LUX_COVERS || []).map(([id, src, alt], i) => [id, { src, alt, i }]));
const cover = g => COVER.get(g.id) || null;
const nr = g => String(g.num).padStart(2, '0');
const page = g => '/spiele/' + encodeURIComponent(g.slug) + '.html';
/* „Spielen“ führt mit ?los=1 direkt in die Runde (kit.js, mp.js, rudelnacht/app.js). Sudoku startet ohnehin sofort, Lux Estate braucht seine eigene Auswahl. */
const start = g => '/' + g.href + (/^(sudoku|estate)$/.test(g.id) ? '' : (g.href.includes('?') ? '&' : '?') + 'los=1');
const bild = (g, eager) => { const c = cover(g); return `<img src="${esc(c.src)}" width="1000" height="1000"${eager ? '' : ' loading="lazy"'} decoding="async" alt="${esc(c.alt)}">`; };
const kachel = (g, art = 'mittel') => `<a class="k ${art}" href="${page(g)}"><span class="bild">${bild(g)}</span><span class="t">${esc(g.title)}<span>${nr(g)}</span></span><p>${esc(g.desc)}</p></a>`;
/* Verteilt jede Anzahl auf volle Reihen: Fünferblock (eine große, vier kleine), Dreierreihe, Viererreihe, ein Paar oder eine breite Einzelkachel. */
function reihen(n) {
  if (n < 3) return n ? [n] : [];
  const r = []; for (let i = 0; i < Math.floor(n / 8); i++) r.push(5, 3);
  const rest = n % 8;
  if (rest === 1) { r.pop(); r.push(4); } else if (rest === 2) { r.pop(); r.push(5); } else if (rest === 6) { if (r.length) { r.pop(); r.push(4, 5); } else r.push(3, 3); } else if (rest === 7) r.push(4, 3); else if (rest) r.push(rest);
  return r;
}
function kacheln(list) {
  const l = list.filter(cover).sort((a, b) => cover(a).i - cover(b).i); let i = 0, seite = 0;
  return reihen(l.length).map(n => l.slice(i, i += n).map((g, j) => kachel(g, n === 1 ? 'solo' : n === 2 ? 'halb' : n === 3 ? (j ? 'mittel' : 'mittel erst') : n === 4 ? 'klein' : j ? 'klein' : seite++ % 2 ? 'gross rechts' : 'gross')).join('')).join('');
}
const eintrag = (g, info) => `<li><a href="${page(g)}"><span>${nr(g)}</span>${esc(g.title)}${info ? `<em>${esc(info)}</em>` : ''}</a></li>`;
window.LuxSite = { $, esc, de, CATN, nr, page, start, cover, bild, kachel, kacheln, reihen, eintrag };
const bootSite = () => { header(); footer(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootSite); else bootSite();
})();
