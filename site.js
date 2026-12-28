/* lux.arcade – Kopf, Fuß, Konto, Rang und Spielkarten für die Website-Seiten */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const I = window.LuxIcons || { logo: () => '', icon: () => '' };
const PR = window.LuxProgress || { rank: xp => ({ pct: 0, level: 0, name: 'Novize', xp: xp || 0 }), load: () => ({ xp: 0, games: {} }), laurels: () => [false, false, false], game: () => ({ plays: 0, best: 0, records: 0 }) };
const CATN = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denken', brett: 'Brett', multi: 'Mehrspieler' };
const brand = () => `<a class="brand" href="/">${I.logo()}<span>lux<em>.</em>arcade</span></a>`;
/* Saubere Adressen (/games, /spiele/snake) wie .html-Adressen behandeln */
const path = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
const slug = path.split('/').pop() || 'index';
const TAB = path === '/' || path === '' ? 'start' : /^\/(games$|kategorie\/|spiele\/)/.test(path) ? 'spiele' : path === '/erfolge' ? 'erfolge' : path === '/pro' ? 'pro' : '';
const NOTAB = /^(sudoku|admin)$/.test(slug);
function header() {
  const h = $('#hdr'); if (!h) return;
  let r = { pct: 0, level: 0, name: 'Novize', xp: 0 };
  try { if (PR && typeof PR.rank === 'function' && typeof PR.load === 'function') { r = PR.rank(PR.load().xp); if (!Number.isFinite(r.pct)) r.pct = 0; r.pct = Math.max(0, Math.min(1, r.pct)); } } catch (e) {}
  h.className = 'hdr wrap';
  h.innerHTML = `${brand()}<nav class="nav" aria-label="Hauptnavigation">
    <a class="link${slug === 'games' ? ' on' : ''}" href="/games.html" aria-label="Spiele">${I.icon('puzzle')}<span>Spiele</span></a>
    <a class="link${slug === 'pro' ? ' on' : ''}" href="/pro.html" aria-label="Pro">${I.icon('pro')}<span>Pro</span></a>
    <a class="rank" href="/erfolge.html" title="Dein Rang" aria-label="Dein Rang: ${esc(r.name)}, ${r.xp} XP"><span class="ring" style="--p:${r.pct.toFixed(3)}"><i>${r.level + 1}</i></span><b>${r.name}</b><span>${r.xp} XP</span></a>
    <span id="acct"></span></nav>`;
  /* Handy: Navigationsleiste am unteren Rand (Daumen-Bedienung); per CSS nur auf schmalen Bildschirmen sichtbar */
  if (!NOTAB && !document.querySelector('.tabbar')) {
    const t = (k, href, ic, label) => `<a href="${href}"${TAB === k ? ' class="on" aria-current="page"' : ''}>${ic}<span>${label}</span></a>`;
    const bar = document.createElement('nav'); bar.className = 'tabbar'; bar.setAttribute('aria-label', 'Navigation');
    bar.innerHTML = t('start', '/', I.icon('gem'), 'Start') + t('spiele', '/games.html', I.icon('puzzle'), 'Spiele')
      + t('erfolge', '/erfolge.html', `<span class="ring" style="--p:${r.pct.toFixed(3)}" aria-hidden="true"><i>${r.level + 1}</i></span>`, 'Erfolge') + t('pro', '/pro.html', I.icon('pro'), 'Pro');
    document.body.appendChild(bar); document.body.classList.add('has-tab');
  }
  const acct = p => { const a = $('#acct'); if (!a) return;
    a.innerHTML = p ? `<button class="btn sm" id="me">${p.pro ? '<span class="badge">PRO</span> ' : ''}${esc(p.name.split(' ')[0].slice(0, 16))}</button>` : `<button class="btn sm" id="li">Anmelden</button>`;
    if (p && window.Arcade && Arcade.tagsFor) { Arcade.tagsFor([p.id]).then(t => { const l = (t[p.id] || []).slice(0, 1), b = $('#me'); if (l.length && b && !b.querySelector('.ar-tag')) b.insertAdjacentHTML('beforeend', ' ' + Arcade.tagChips(l)); }).catch(() => {}); }
    if (p && window.Arcade && Arcade.isAdmin) { Arcade.isAdmin().then(ok => { const n = document.querySelector('.nav'); if (ok && n && !n.querySelector('[data-adm]')) n.insertAdjacentHTML('afterbegin', '<a class="link adm-link" data-adm href="/admin.html"><span>Admin</span></a>'); }).catch(() => {}); }
    const li = $('#li'), me = $('#me'); if (li) li.onclick = () => { try { if (window.Arcade && typeof Arcade.login === 'function') Arcade.login(); } catch (e) {} }; if (me) me.onclick = () => { try { if (window.Arcade && typeof Arcade.openBoard === 'function') Arcade.openBoard('tetris'); } catch (e) {} }; };
  try { if (window.Arcade && typeof Arcade.onAuth === 'function') { acct(null); Arcade.onAuth(acct); } else acct(null); } catch (e) { acct(null); }
}
function footer() {
  const f = $('#ftr'); if (!f) return; f.className = 'ftr wrap';
  /* Kompakt: oben Marke + Hauptnavigation, unten Impressum/Datenschutz direkt (gesetzlich „unmittelbar erreichbar“), der Rest gebündelt unter „Rechtliches“ */
  f.innerHTML = `<div class="frow"><div class="fid">${brand()}<span class="ftag">Morgen ist auch noch ein Highscore.</span></div>
    <nav class="fmain" aria-label="Entdecken"><a href="/games.html">Spiele</a><a href="/minispiele.html">Minispiele</a><a href="/spiele-zu-zweit.html">Zu zweit</a><a href="/ratgeber.html">Ratgeber</a><a href="/ueber.html">Über uns</a><a href="/erfolge.html">Erfolge</a><a href="/pro.html">Pro</a><a href="/faq.html">FAQ</a><a href="#" id="finst" hidden>App installieren</a></nav></div>
    <div class="frow fbot"><span>© ${new Date().getFullYear()} lux.arcade</span>
    <nav class="flegal" aria-label="Rechtliches"><a href="/impressum.html">Impressum</a><a href="/datenschutz.html">Datenschutz</a>
    <details class="fmore"><summary>Rechtliches</summary><div class="fpop"><a href="/agb.html">AGB</a><a href="/widerruf.html">Widerrufsbelehrung</a><a href="#" id="fcs">Datenschutz-Einstellungen</a></div></details></nav></div>`;
  { const d = f.querySelector('.fmore'); document.addEventListener('pointerdown', e => { if (d.open && !d.contains(e.target)) d.open = false; }); document.addEventListener('keydown', e => { if (e.key === 'Escape') d.open = false; }); }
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
        <ol style="margin:4px 22px 0;padding-left:20px;line-height:1.9;color:#e9e2d0"><li>Tippe auf das <b>Teilen-Symbol</b> (unten beim iPhone, oben beim iPad).</li><li>Wähle <b>„Zum Home-Bildschirm“</b>.</li><li>Tippe auf <b>„Hinzufügen“</b>.</li></ol>
        <p style="margin:12px 22px 0;color:#a99570;font-size:14px">Danach startet lux.arcade wie eine App, im Vollbild und ohne Adressleiste.</p></div>`;
      document.body.appendChild(m); const close = () => m.remove();
      m.addEventListener('pointerdown', ev => { if (ev.target === m) close(); }); m.querySelector('.ar-x').onclick = close; } };
}
const motion = !matchMedia('(prefers-reduced-motion:reduce)').matches;
/* Kippen: ein Zuhörer für alle Kacheln. Maße werden nur beim Betreten gelesen, danach höchstens ein Schreibvorgang je Bild. Mit dem Finger neigt sich die Kachel zur gedrückten Stelle. */
let KT = null, KR = null, kx = 0, ky = 0, kraf = 0;
const halb = v => Math.max(-.5, Math.min(.5, v));
const kippAus = () => { if (!KT) return; KT.classList.remove('kipp'); ['--rx', '--ry', '--px', '--py'].forEach(k => KT.style.removeProperty(k)); KT = null; };
const kippAn = el => { if (el === KT) return; kippAus(); if (!el) return; const r = el.getBoundingClientRect(); KR = { x: r.left + scrollX, y: r.top + scrollY, w: r.width || 1, h: r.height || 1 }; KT = el; el.classList.add('kipp'); };
const kippMal = () => { kraf = 0; if (!KT) return; const x = halb((kx - KR.x) / KR.w - .5), y = halb((ky - KR.y) / KR.h - .5), s = KT.style; s.setProperty('--ry', (x * 13).toFixed(2) + 'deg'); s.setProperty('--rx', (-y * 11).toFixed(2) + 'deg'); s.setProperty('--px', x.toFixed(3)); s.setProperty('--py', y.toFixed(3)); };
const kachel = e => e.target && e.target.closest ? e.target.closest('.tilt') : null, still = { passive: true };
if (motion) {
  document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') { kx = e.pageX; ky = e.pageY; kippAn(kachel(e)); if (KT && !kraf) kraf = requestAnimationFrame(kippMal); } }, still);
  document.addEventListener('pointermove', e => { if (!KT) return; kx = e.pageX; ky = e.pageY; if (!kraf) kraf = requestAnimationFrame(kippMal); }, still);
  document.documentElement.addEventListener('pointerleave', kippAus, still);
  document.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; kippAn(kachel(e)); kx = e.pageX; ky = e.pageY; kippMal(); }, still);
  ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, e => { if (e.pointerType === 'touch') kippAus(); }, still));
}
/* iPhone: ohne diesen Zuhörer reagiert Safari nicht auf :active */
document.addEventListener('touchstart', () => {}, still);
/* Seitenwechsel: Das Bild der angetippten Karte wird zum großen Bild der Spielseite (View Transitions). Der Name darf je Seite nur einmal vorkommen. */
document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('a.card'), s = c && c.querySelector('.shot'); if (!s) return; document.querySelectorAll('.vtc').forEach(x => x.classList.remove('vtc')); s.classList.add('vtc'); });
const tilt = () => {};
let io;
function reveal(root) {
  const els = (root || document).querySelectorAll('.rv:not(.in)');
  if (!motion || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  io = io || new IntersectionObserver(es => { let n = 0; es.forEach(e => { if (!e.isIntersecting) return; const t = e.target; if (/\b(card|salon)\b/.test(t.className)) t.style.setProperty('--d', Math.min(n++, 9) * .045 + 's'); t.classList.add('in'); io.unobserve(t); }); }, { rootMargin: '0px 0px -24px 0px' });
  els.forEach(e => io.observe(e));
}
/* Spielstand einmal lesen statt einmal je Karte */
let SD; const stand = id => { if (!SD) { try { SD = PR.load().games || {}; } catch (e) { SD = {}; } } return SD[id] || { plays: 0, best: 0, records: 0 }; };
const laurels = id => { const l = PR.laurels(stand(id)); return `<span class="laurels" title="Lorbeeren: 1 Runde · 10 Runden · 3 neue Rekorde">${l.map(b => `<i class="${b ? 'on' : ''}"></i>`).join('')}</span>`; };
/* Vorschaubild: gerendertes Cover (covers.js). Hat ein neues Spiel noch keins, steht dort sein Symbol. */
const COVER = new Map((window.LUX_COVERS || []).map(([id, src, alt, k], i) => [id, { src, alt, i, k: k ? src.replace('/covers/', '/covers/480/').replace(/\?v=.*$/, '?v=' + k) : '' }]));
const cover = g => COVER.get(g.id) || null;
/* Kacheln laden die 480er-Fassung, große Flächen und sehr dichte Bildschirme das Original. eager = steht sofort im Bild (2 = nur Zierde, ohne Vorrang), groesse = Breite in der Seite (sizes) */
const bild = (g, eager, groesse) => { const c = cover(g), l = eager === 2 ? '' : eager ? ' fetchpriority="high"' : ' loading="lazy"';
  const s = c && c.k ? ` srcset="${esc(c.k)} 480w, ${esc(c.src)} 1000w" sizes="${groesse || (eager === true ? '(max-width:820px) 92vw, 460px' : '(max-width:600px) 46vw, 300px')}"` : '';
  return c ? `<img${l}${s} src="${esc(c.src)}" alt="" decoding="async" width="1000" height="1000">`
    : `<span class="ohne">${I.icon(g.id)}</span>`; };
/* Spiele mit Cover zuerst, in der Reihenfolge aus tools/cover-texte.json, dann die neuen; der Rest bleibt in Katalogreihenfolge. */
const nachBild = l => l.map((g, i) => [cover(g) ? cover(g).i : (g.isNew ? 500 : 1000) + i, g]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
/* „Spielen“ führt mit ?los=1 direkt in die Runde (kit.js, mp.js, rudelnacht/app.js). Sudoku startet ohnehin sofort, Lux Estate braucht seine eigene Auswahl. */
const start = g => '/' + g.href + (/^(sudoku|estate)$/.test(g.id) ? '' : (g.href.includes('?') ? '&' : '?') + 'los=1');
const OBEN = /^\/(games|kategorie\/\w+)$/.test(path); // nur dort stehen die ersten Kacheln beim Öffnen im Bild
/* Online spielbar: alles auf mp.html (auch Brettspiele), die Mehrspieler-Seiten und Goldschlund */
const online = g => /^\/?mp\.html/.test(g.href) || g.cat === 'multi' || g.id === 'schlund';
const card = (g, i = 0) => `<a class="card tilt rv${PR.laurels(stand(g.id)).every(Boolean) ? ' voll' : ''}" data-id="${esc(g.id)}" href="/spiele/${encodeURIComponent(g.slug)}.html"><div class="face"><span class="shot">${bild(g, OBEN && i < 2 ? 1 : 0)}${g.isNew ? '<span class="new">Neu</span>' : ''}${online(g) ? '<span class="onl">Online</span>' : ''}</span><h3>${esc(g.title)}</h3><p>${esc(g.desc)}</p><div class="foot"><span class="cat">${esc(CATN[g.cat] || '')}</span>${laurels(g.id)}</div></div></a>`;
const coin = (front, size) => `<div class="coin" style="--s:${size || 180}px"><div class="in"><div class="edge"></div><div class="edge e2"></div><div class="face">${front}</div><div class="face back">${I.logo()}</div></div></div>`;
window.LuxSite = { $, esc, CATN, card, coin, cover, bild, start, nachBild, online, stand, tilt, reveal, laurels, refresh(root) { tilt(root); reveal(root); } };
const bootSite = () => { header(); footer(); tilt(); reveal(); };
if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', bootSite); else bootSite(); // auch mit defer erst nach dem Seitenskript
})();
