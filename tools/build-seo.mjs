// lux.arcade – erzeugt die Such-Landingpages /spiele/<id>.html, die Sitemap und die Seitenbeschreibungen der Spielseiten.
// Aufruf nach jeder Änderung an catalog.js oder game.html:  node tools/build-seo.mjs
// Die Vorschaubilder (/og/*.jpg) erzeugt tools/build-og.cjs (braucht Playwright).
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = 'https://luxarcade.de';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
/* Unterseiten (/spiele/, /kategorie/): alle festen Links und Dateien mit absolutem Pfad schreiben.
   <base href="/"> allein reicht nicht – Fremd-Skripte (Google-Werbung) und Safari lösen relative Links
   teils gegen die Seitenadresse auf (→ /kategorie/spiele/estate.html → 404). Skript-Blöcke bleiben unberührt. */
const absolutize = html => html.split(/(<script\b[\s\S]*?<\/script>)/i).map((part, i) => i % 2 ? part.replace(/^<script\b[^>]*>/i, t => t.replace(/\bsrc="(?![a-z][a-z0-9+.-]*:|\/)([^"]*)"/i, 'src="/$1"'))
  : part.replace(/\b(href|src)="(?![a-z][a-z0-9+.-]*:|\/|#|\?|\$\{)([^"]*)"/gi, (m, a, u) => `${a}="/${u.replace(/^\.\//, '')}"`)).join('');
const write = (f, s) => { if (/^(spiele|kategorie)\//.test(f) && f.endsWith('.html')) s = absolutize(s); fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); };

const ctx = { window: { LUX_SLUG: { tetris: 'steinschlag', uno: 'letzte-karte' } }, document: { addEventListener() {} }, addEventListener() {} }; vm.runInNewContext(read('catalog.js') + ';this.CATALOG = CATALOG;', ctx);
const CATALOG = ctx.CATALOG;
const CATN = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denkspiel', brett: 'Brettspiel', multi: 'Mehrspieler' };
const GENRE = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denkspiel', brett: 'Brettspiel', multi: 'Mehrspieler' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';

/* Spiele ohne Bots */
const NOBOTS = new Set(['kritzel']);
const titleOf = g => g.cat === 'multi' ? `${g.title} online mit Freunden spielen – kostenlos | lux.arcade` : `${g.title} kostenlos online spielen | lux.arcade`;
const descOf = g => clip(`${g.title} kostenlos im Browser spielen: ${g.desc.replace(/\.?$/, '.')} ${NOBOTS.has(g.id) ? 'Online mit Freunden, ohne Download.' : g.cat === 'multi' ? 'Online mit Freunden oder gegen Bots.' : 'Ohne Download, am Handy, Tablet und PC.'} Mit Bestenliste und Rängen.`, 158);

const TEXTS = JSON.parse(read('tools/game-texts.json'));
const tpl = read('game.html');
if (!tpl.includes('<title>Spiel – lux.arcade</title>') || !tpl.includes('<main class="wrap" id="main"></main>')) throw new Error('game.html hat sich verändert – Generator anpassen');


// Anleitung je Spiel: zwei bis drei eigene Sätze, jede Regel gegen den Spielcode geprüft. Keine Kategorie-Bausteine – fehlt der Text, bricht der Bau ab.
const howOf = g => { const h = (TEXTS[g.id] || {}).how; if (!h || h.length < 2) throw new Error('Anleitung fehlt: ' + g.id + ' (tools/game-texts.json, Feld „how“)'); return h; };
{ const seen = new Map(); for (const g of CATALOG) for (const t of howOf(g)) { if (seen.has(t)) throw new Error(`Gleicher Satz bei ${seen.get(t)} und ${g.id}: ${t}`); seen.set(t, g.id); } }

// Eigener Fließtext je Spiel (tools/game-texts.json): Hintergrund, Tipps, häufige Fragen. game.html übernimmt diesen Block beim Rendern.
const textOf = g => { const t = TEXTS[g.id]; if (!t) return '';
  return `<section class="seo-text"><h2>Über ${esc(g.title)}</h2><p>${esc(t.about)}</p><h2>Tipps und Strategie</h2><ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h2>Häufige Fragen</h2><dl>${t.faq.map(f => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join('')}</dl></section>`; };
const faqLd = g => { const t = TEXTS[g.id]; return t && t.faq.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) } : null; };

const today = new Date().toISOString().slice(0, 10);
const pages = [];
for (const g of CATALOG) {
  const url = `${SITE}/spiele/${g.slug}.html`, title = titleOf(g), desc = descOf(g), img = `${SITE}/og/${g.slug}.jpg`;
  const sim = CATALOG.filter(x => x.cat === g.cat && x.id !== g.id).slice(0, 6);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'VideoGame', name: g.title, description: g.desc, url, image: img, inLanguage: 'de', genre: GENRE[g.cat], gamePlatform: ['Webbrowser', 'iOS', 'Android'], applicationCategory: 'Game', operatingSystem: 'Alle', isAccessibleForFree: true,
      playMode: NOBOTS.has(g.id) ? 'MultiPlayer' : g.cat === 'multi' ? ['MultiPlayer', 'SinglePlayer'] : 'SinglePlayer', publisher: { '@type': 'Organization', name: 'lux.arcade', url: SITE + '/' },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'lux.arcade', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Spiele', item: SITE + '/games.html' },
      { '@type': 'ListItem', position: 3, name: g.title, item: url }] }
  ];
  const fl = faqLd(g); if (fl) ld.push(fl);
  const head = `<base href="/">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="lux.arcade">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${esc(g.title)} – kostenlos spielen auf lux.arcade">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${img}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<script>window.LUX_GAME_ID = ${JSON.stringify(g.id)};</script>`;
  // Inhalt für Suchmaschinen ohne JavaScript – das Skript der Seite ersetzt ihn sofort durch die volle Ansicht.
  const body = `<main class="wrap" id="main"><article class="seo">
  <p class="crumb"><a href="games.html">Spiele</a> · <a href="kategorie/${g.cat}.html">${esc(CATN[g.cat])}</a></p>
  <h1>${esc(g.title)}</h1>
  <p class="desc">${esc(g.desc)} ${NOBOTS.has(g.id) ? 'Spiele online mit bis zu zwölf Freunden – im Browser auf Handy, Tablet und PC.' : g.cat === 'multi' ? 'Spiele online mit Freunden oder sofort gegen Bots.' : 'Kostenlos, ohne Download und ohne Anmeldung – im Browser auf Handy, Tablet und PC.'}</p>
  <p><a class="btn p lg" href="${esc(g.href)}">${esc(g.title)} jetzt spielen</a></p>
  <h2>So spielst du ${esc(g.title)}</h2>
  <ul class="how">${howOf(g).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  ${textOf(g)}
  <h2>Ähnliche Spiele</h2>
  <ul>${sim.map(x => `<li><a href="spiele/${x.slug}.html">${esc(x.title)}</a> – ${esc(x.desc)}</li>`).join('')}</ul>
</article></main>`;
  let html = tpl.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + head.split('\n')[0])
    .replace('<title>Spiel – lux.arcade</title>', head.split('\n').slice(1).join('\n'))
    .replace('<meta name="robots" content="noindex, follow">\n', '')
    .replace('<main class="wrap" id="main"></main>', body);
  html = `<!-- Automatisch erzeugt von tools/build-seo.mjs aus game.html – nicht von Hand bearbeiten. -->\n` + html;
  write(`spiele/${g.slug}.html`, html);
  pages.push(`spiele/${g.slug}.html`);
}

// Seitenbeschreibung für eigene Spielseiten (z. B. snake.html), falls keine vorhanden ist
let touched = 0;
for (const g of CATALOG.filter(x => x.pack === 0)) {
  const f = g.href; if (!fs.existsSync(path.join(ROOT, f))) continue;
  let s = read(f); if (/<meta name="description"/.test(s)) continue;
  s = s.replace(/(<title>[^<]*<\/title>)/, `$1\n<meta name="description" content="${esc(descOf(g))}">\n<link rel="canonical" href="${SITE}/${f}">`);
  write(f, s); touched++;
}

const main = ['', 'games.html', 'erfolge.html', 'pro.html', 'faq.html', 'impressum.html', 'datenschutz.html', 'agb.html', 'widerruf.html'];
const prio = p => p === '' ? '1.0' : p === 'games.html' ? '0.9' : p.startsWith('spiele/') ? '0.8' : p.endsWith('.html') && ['erfolge.html', 'pro.html', 'faq.html'].includes(p) ? '0.6' : '0.3';
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${main.concat(pages).map(p => `  <url><loc>${SITE}/${p}</loc><lastmod>${today}</lastmod><priority>${prio(p)}</priority></url>`).join('\n')}
</urlset>
`);
console.log(`${pages.length} Spielseiten, ${touched} Beschreibungen ergänzt, Sitemap mit ${main.length + pages.length} Adressen`);

// Kategorie-Seiten /kategorie/<kat>.html aus games.html: eigene Adresse, Titel und Text je Kategorie (für Suchanfragen wie „Puzzle-Spiele kostenlos“)
const CATP = {
  arcade: ['Arcade-Spiele', 'Reaktion, Geschick, Punkte. Viele Runden sind in ein, zwei Minuten vorbei, die nächste dauert dann meistens länger.'],
  puzzle: ['Puzzle-Spiele', 'Zahlen, Farben, Steine, Wege. Fast immer ohne Zeitdruck, dafür mit begrenzten Zügen.'],
  denken: ['Denkspiele', 'Merken, rechnen, raten, Wörter finden. Kurz genug für die Bahn.'],
  brett: ['Brett- und Kartenspiele', 'Schach, Vier gewinnt, Karten und Würfel gegen den Computer. Aufbauen und Einräumen entfällt.'],
  multi: ['Mehrspieler-Spiele', 'Raum aufmachen, Code verschicken, spielen. Hat gerade niemand Zeit, springen fast überall Bots ein.']
};
const gtpl = read('games.html');
const gTitle = '<title>Alle Spiele – kostenlose Online-Spiele | lux.arcade</title>', gEnd = '<meta name="theme-color" content="#0b0a09">';
if (!gtpl.includes(gTitle) || !gtpl.includes(gEnd) || !gtpl.includes('<div class="grid" id="grid"></div>')) throw new Error('games.html hat sich verändert – Generator anpassen');
const catPages = [];
for (const [k, [name, blurb]] of Object.entries(CATP)) {
  const list = CATALOG.filter(g => g.cat === k), url = `${SITE}/kategorie/${k}.html`;
  const title = `${name} kostenlos online spielen – ${list.length} Spiele | lux.arcade`;
  const desc = clip(`${list.length} ${name} kostenlos im Browser: ${list.slice(0, 4).map(g => g.title).join(', ')} und mehr. Ohne Download, am Handy und PC.`, 158);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${name} – lux.arcade`, description: desc, url, inLanguage: 'de',
      mainEntity: { '@type': 'ItemList', numberOfItems: list.length, itemListElement: list.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/spiele/${g.slug}.html`, name: g.title })) } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'lux.arcade', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Spiele', item: SITE + '/games.html' },
      { '@type': 'ListItem', position: 3, name, item: url }] }
  ];
  const head = `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="lux.arcade">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${esc(name)} kostenlos spielen – lux.arcade">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og/site.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og/site.jpg">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<script>window.LUX_CAT = ${JSON.stringify(k)}; window.LUX_CATD = ${JSON.stringify(Object.fromEntries(Object.entries(CATP).map(([a, b]) => [a, b[1]])))};</script>
`;
  const a = gtpl.indexOf(gTitle), b = gtpl.indexOf(gEnd);
  let html = gtpl.slice(0, a) + head + gtpl.slice(b);
  html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">')
    .replace('<h1 id="h1">Alle Spiele</h1>', `<h1 id="h1">${esc(name)}</h1>`)
    .replace('<p class="lead" id="catlead" hidden></p>', `<p class="lead" id="catlead">${esc(blurb)}</p>`)
    .replace('<div class="grid" id="grid"></div>', `<div class="grid" id="grid"><ul>${list.map(g => `<li><a href="spiele/${g.slug}.html">${esc(g.title)}</a> – ${esc(g.desc)}</li>`).join('')}</ul></div>`);
  write(`kategorie/${k}.html`, `<!-- Automatisch erzeugt von tools/build-seo.mjs aus games.html – nicht von Hand bearbeiten. -->\n` + html);
  catPages.push(`kategorie/${k}.html`);
}
{ const s = read('sitemap.xml'); write('sitemap.xml', s.replace('</urlset>', catPages.map(p => `  <url><loc>${SITE}/${p}</loc><lastmod>${today}</lastmod><priority>0.85</priority></url>`).join('\n') + '\n</urlset>')); }
console.log(`${catPages.length} Kategorie-Seiten`);

// FAQ: strukturierte Daten (FAQPage) aus den <details>-Einträgen von faq.html, damit Google die Antworten direkt anzeigen kann
{
  let s = read('faq.html');
  const strip = h => h.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const qa = [...s.matchAll(/<details[^>]*><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map(m => ({ '@type': 'Question', name: strip(m[1]), acceptedAnswer: { '@type': 'Answer', text: strip(m[2]) } }));
  const tag = `<script type="application/ld+json" id="faq-ld">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa }).replace(/</g, '\\u003c')}</script>`;
  s = /<script type="application\/ld\+json" id="faq-ld">[\s\S]*?<\/script>/.test(s) ? s.replace(/<script type="application\/ld\+json" id="faq-ld">[\s\S]*?<\/script>/, tag) : s.replace('<script src="core.js"', tag + '\n<script src="core.js"');
  write('faq.html', s);
  console.log(`FAQ: ${qa.length} Fragen als strukturierte Daten`);
}
