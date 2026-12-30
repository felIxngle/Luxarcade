// lux.arcade – erzeugt die Such-Landingpages /spiele/<id>.html, die Sitemap und die Seitenbeschreibungen der Spielseiten.
// Aufruf nach jeder Änderung an catalog.js oder game.html:  node tools/build-seo.mjs
// Die Vorschaubilder (/og/*.jpg) erzeugt tools/build-og.cjs (braucht Playwright).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, CATALOG } from './katalog.mjs';

const SITE = 'https://luxarcade.de';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
/* Unterseiten (/spiele/, /kategorie/): alle festen Links und Dateien mit absolutem Pfad schreiben.
   <base href="/"> allein reicht nicht – Fremd-Skripte (Google-Werbung) und Safari lösen relative Links
   teils gegen die Seitenadresse auf (→ /kategorie/spiele/estate.html → 404). Skript-Blöcke bleiben unberührt. */
const absolutize = html => html.split(/(<script\b[\s\S]*?<\/script>)/i).map((part, i) => i % 2 ? part.replace(/^<script\b[^>]*>/i, t => t.replace(/\bsrc="(?![a-z][a-z0-9+.-]*:|\/)([^"]*)"/i, 'src="/$1"'))
  : part.replace(/\b(href|src)="(?![a-z][a-z0-9+.-]*:|\/|#|\?|\$\{)([^"]*)"/gi, (m, a, u) => `${a}="/${u.replace(/^\.\//, '')}"`)).join('');
const write = (f, s) => { if (/^(spiele|kategorie)\//.test(f) && f.endsWith('.html')) s = absolutize(s); fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s); };

const CATN = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denkspiel', brett: 'Brettspiel', multi: 'Mehrspieler' };
const GENRE = { arcade: 'Arcade', puzzle: 'Puzzle', denken: 'Denkspiel', brett: 'Brettspiel', multi: 'Mehrspieler' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clip = (s, n) => s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';

/* Spiele ohne Bots */
const NOBOTS = new Set(['kritzel']);
/* Spiele aus anderen Kategorien, die man auch online mit Freunden spielen kann */
const ALSO_MP = new Set(['schlund']);
/* Online mit Freunden oder gegen Bots: alles aus dem Mehrspieler-Paket und der Salon Mehrspieler */
const ONLINE = g => g.pack === 9 || g.cat === 'multi';
const titleOf = g => ONLINE(g) ? `${g.title} online mit Freunden spielen – kostenlos | lux.arcade` : `${g.title} kostenlos online spielen | lux.arcade`;
const descOf = g => clip(`${g.title} kostenlos im Browser spielen: ${g.desc.replace(/\.?$/, '.')} ${NOBOTS.has(g.id) ? 'Online mit Freunden, ohne Download.' : ONLINE(g) ? 'Online mit Freunden oder gegen Bots.' : 'Ohne Download, am Handy, Tablet und PC.'} Mit Bestenliste und Rängen.`, 158);

const TEXTS = JSON.parse(read('tools/game-texts.json')), MEHR = JSON.parse(read('tools/game-mehr.json'));
const tpl = read('game.html');
if (!tpl.includes('<title>Spiel – lux.arcade</title>') || !tpl.includes('<main class="wrap" id="main"></main>')) throw new Error('game.html hat sich verändert – Generator anpassen');


// Anleitung je Spiel: eigene Sätze, jede Regel gegen den Spielcode geprüft. Keine Kategorie-Bausteine: Fehlt der Text, bricht der Bau ab.
const howOf = g => { const h = (TEXTS[g.id] || {}).how; if (!h || h.length < 2) throw new Error('Anleitung fehlt: ' + g.id + ' (tools/game-texts.json, Feld „how“)'); return h; };

// Eigener Fließtext je Spiel (tools/game-texts.json): Hintergrund, Tipps, häufige Fragen. game.html übernimmt diesen Block beim Rendern.
const textOf = g => { const t = TEXTS[g.id]; if (!t) return '';
  const mehr = (MEHR[g.id] || []).map(([h, x]) => `<h2>${esc(h)}</h2><p>${esc(x)}</p>`).join('');
  return `<section class="seo-text"><h2>Über ${esc(g.title)}</h2><p>${esc(t.about)}</p>${mehr}<h2>Tipps und Strategie</h2><ul>${t.tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div data-anzeige></div><h2>Häufige Fragen</h2><dl>${t.faq.map(f => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join('')}</dl></section>`; };
const faqLd = g => { const t = TEXTS[g.id]; return t && t.faq.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) } : null; };

/* Tempo der Spielseiten: Das Cover setzt erst das Skript ein, deshalb steht es als preload im Kopf (gleiche Größen wie bild() in site.js).
   Die Dateien des Spiels selbst holt der Browser im Leerlauf (prefetch), damit „Spiel starten“ nicht wartet. Prüfsummen ergänzt tools/build.mjs. */
const COVERS = new Map([...read('covers.js').matchAll(/^(\[.*\]),?$/gm)].map(m => JSON.parse(m[1])).map(c => [c[0], c]));
const coverVorab = g => { const c = COVERS.get(g.id); if (!c) return ''; const klein = c[3] ? c[1].replace('/covers/', '/covers/480/').replace(/\?v=.*$/, '?v=' + c[3]) : '';
  return `\n<link rel="preload" as="image" href="${c[1]}"${klein ? ` imagesrcset="${klein} 480w, ${c[1]} 1000w" imagesizes="(max-width:820px) 92vw, 460px"` : ''} fetchpriority="high">`; };
const skripteIn = html => [...html.matchAll(/<script src="([\w./-]+\.js)/g)].map(m => m[1]);
const SCHON = new Set(skripteIn(tpl));
const spielVorab = g => { const f = g.href.split('?')[0]; if (!fs.existsSync(path.join(ROOT, f))) return '';
  const html = read(f), paket = f === 'play.html' ? [`pack${g.pack}.js`] : f === 'mp.html' ? ((html.match(new RegExp(`\\['(?:[\\w ]+ )?${g.id}(?: [\\w ]+)?', '([^']+)'\\]`)) || [])[1] || '').split(' ').filter(Boolean) : [];
  return [...skripteIn(html), ...paket].filter(x => !SCHON.has(x) && fs.existsSync(path.join(ROOT, x))).map(x => `\n<link rel="prefetch" as="script" href="/${x}">`).join(''); };

const today = new Date().toISOString().slice(0, 10);
const pages = [];
for (const g of CATALOG) {
  const url = `${SITE}/spiele/${g.slug}.html`, title = titleOf(g), desc = descOf(g), img = `${SITE}/og/${g.slug}.jpg`;
  const sim = CATALOG.filter(x => x.cat === g.cat && x.id !== g.id).slice(0, 6);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'VideoGame', name: g.title, description: g.desc, url, image: img, inLanguage: 'de', genre: GENRE[g.cat], gamePlatform: ['Webbrowser', 'iOS', 'Android'], applicationCategory: 'Game', operatingSystem: 'Alle', isAccessibleForFree: true,
      playMode: NOBOTS.has(g.id) ? 'MultiPlayer' : ONLINE(g) || ALSO_MP.has(g.id) ? ['MultiPlayer', 'SinglePlayer'] : 'SinglePlayer', publisher: { '@type': 'Organization', name: 'lux.arcade', url: SITE + '/' },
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
<script>window.LUX_GAME_ID = ${JSON.stringify(g.id)};</script>${coverVorab(g)}${spielVorab(g)}`;
  // Inhalt für Suchmaschinen ohne JavaScript – das Skript der Seite ersetzt ihn sofort durch die volle Ansicht.
  const body = `<main class="wrap" id="main"><article class="seo">
  <p class="crumb"><a href="games.html">Spiele</a> · <a href="kategorie/${g.cat}.html">${esc(CATN[g.cat])}</a></p>
  <h1>${esc(g.title)}</h1>
  <p class="desc">${esc(g.desc)} ${NOBOTS.has(g.id) ? 'Spiele online mit bis zu zwölf Freunden – im Browser auf Handy, Tablet und PC.' : ONLINE(g) ? 'Spiele online mit Freunden oder sofort gegen Bots.' : 'Kostenlos, ohne Download und ohne Anmeldung – im Browser auf Handy, Tablet und PC.'}</p>
  <p><a class="btn p lg" href="${esc(g.href)}">${esc(g.title)} jetzt spielen</a></p>
  <h2>So spielst du ${esc(g.title)}</h2>
  <ul class="how">${howOf(g).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
  ${textOf(g)}
  ${JSON.parse(read('tools/ratgeber.json')).filter(r => r.spiel === g.id).map(r => `<p><a href="${r.f}">Ratgeber: ${esc(r.titel)}</a></p>`).join('')}
  <h2>Ähnliche Spiele</h2>
  <ul>${sim.map(x => `<li><a href="spiele/${x.slug}.html">${esc(x.title)}</a></li>`).join('')}</ul>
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
  let s = read(f);
  /* snake.html und spiele/snake.html sind dasselbe Spiel: Für Google zählt nur die Seite mit Anleitung. */
  const eins = s.replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}/spiele/${g.slug}.html">`);
  if (/<meta name="description"/.test(s)) { if (eins !== s) write(f, eins); continue; }
  s = s.replace(/(<title>[^<]*<\/title>)/, `$1\n<meta name="description" content="${esc(descOf(g))}">\n<link rel="canonical" href="${SITE}/spiele/${g.slug}.html">`);
  write(f, s); touched++;
}

const RATGEBER = JSON.parse(read('tools/ratgeber.json'));
const main = [...RATGEBER.map(r => r.f), 'ratgeber.html', 'ueber.html', '', 'minispiele.html', 'spiele-zu-zweit.html', 'games.html', 'erfolge.html', 'pro.html', 'faq.html', 'impressum.html', 'datenschutz.html', 'agb.html', 'widerruf.html'];
const prio = p => p === '' ? '1.0' : ['games.html', 'minispiele.html', 'spiele-zu-zweit.html'].includes(p) ? '0.9' : p.startsWith('spiele/') ? '0.8' : p.endsWith('.html') && ['erfolge.html', 'pro.html', 'faq.html'].includes(p) ? '0.6' : '0.3';
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${main.concat(pages).map(p => `  <url><loc>${SITE}/${p}</loc><lastmod>${today}</lastmod><priority>${prio(p)}</priority></url>`).join('\n')}
</urlset>
`);
console.log(`${pages.length} Spielseiten, ${touched} Beschreibungen ergänzt, Sitemap mit ${main.length + pages.length} Adressen`);

// Kategorie-Seiten /kategorie/<kat>.html aus games.html: eigene Adresse, Titel und Text je Kategorie (für Suchanfragen wie „Puzzle-Spiele kostenlos“)
const CATP = {
  arcade: ['Arcade-Spiele', 'Schuld ist immer der Daumen. Reaktion und Geschick, viele Runden sind in ein, zwei Minuten vorbei.'],
  puzzle: ['Puzzle-Spiele', 'Sieht leicht aus. Das ist der Trick. Zahlen, Farben, Steine und Wege, meistens ohne Uhr.'],
  denken: ['Denkspiele', 'Für Leute, die beim Einkaufen mitrechnen. Merken, rechnen, raten und Wörter finden.'],
  brett: ['Brett- und Kartenspiele', 'Der Computer verliert, ohne beleidigt zu sein. Schach, Dame, Mühle, Backgammon und Würfel, die meisten auch online mit Freunden.'],
  multi: ['Mehrspieler-Spiele', 'Freundschaften halten das aus. Meistens. Raum öffnen, Code verschicken; hat niemand Zeit, springen fast überall Bots ein.']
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
<meta property="og:image" content="${SITE}/og/kategorie-${k}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}/og/kategorie-${k}.jpg">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<script>window.LUX_CAT = ${JSON.stringify(k)}; window.LUX_CATD = ${JSON.stringify(Object.fromEntries(Object.entries(CATP).map(([a, b]) => [a, b[1]])))};</script>
`;
  const a = gtpl.indexOf(gTitle), b = gtpl.indexOf(gEnd);
  let html = gtpl.slice(0, a) + head + gtpl.slice(b);
  html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">')
    .replace('<h1 class="rv pg" id="h1">Alle Spiele</h1>', `<h1 class="rv pg" id="h1">${esc(name)}</h1>`)
    .replace('<p class="lead rv" id="catlead" hidden></p>', `<p class="lead rv" id="catlead">${esc(blurb)}</p>`)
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

// Spielezahl auf den festen Seiten aktuell halten
for (const f of ['index.html', 'games.html', 'faq.html']) { const s = read(f), n = s.replace(/\b(?:9\d|1\d\d)(?=(?: kostenlose)?(?: Online-)? ?(?:Spiele|Minigames))|(?<=<span id="n0">)\d+/g, String(CATALOG.length)); if (n !== s) write(f, n); }

// Ratgeber-Seiten für häufige Suchanfragen. Kopf und Stil kommen aus faq.html.
{
  const shell = read('faq.html'), N = CATALOG.length;
  const link = id => { const g = CATALOG.find(x => x.id === id); if (!g) throw new Error('Spiel fehlt: ' + id); return `<a href="spiele/${g.slug}.html">${esc(g.title)}</a>`; };
  const list = ids => `<ul>${ids.map(id => { const g = CATALOG.find(x => x.id === id); return `<li>${link(id)} – ${esc(g.desc)}</li>`; }).join('')}</ul>`;
  const SEITEN = [
    { f: 'minispiele.html', title: `Minispiele online: ${N} kostenlose Minigames ohne Download | lux.arcade`, h1: 'Minispiele online',
      desc: `${N} Minispiele kostenlos im Browser: Arcade, Puzzle, Denk- und Brettspiele. Ohne Download und ohne Anmeldung, am Handy und PC.`,
      lead: `${N} Minigames, die sofort starten. Kein Download, keine Anmeldung, am Handy genauso wie am PC.`,
      teile: [['Für zwei Minuten Pause', 'Kurze Runden, eine Regel, sofort verstanden.', ['snake', 'g2048', 'flap', 'reaction', 'whack', 'stack']],
        ['Zum Knobeln', 'Ohne Zeitdruck: hier zählt der nächste gute Zug.', ['sudoku', 'mines', 'slide', 'watersort', 'wordle', 'hanoi']],
        ['Klassiker', 'Die Spiele, die jeder kennt.', ['chess', 'tetris', 'breakout', 'connect4', 'memory', 'simon']]],
      faq: [['Sind die Minispiele wirklich kostenlos?', 'Ja. Alle Spiele sind kostenlos, vor dem Start kann eine kurze Werbung laufen.'], ['Brauche ich ein Konto?', 'Nein. Ein Konto brauchst du nur, wenn deine Punkte in der Bestenliste stehen sollen.'], ['Laufen die Spiele auf dem Handy?', 'Ja, alle Spiele laufen im Browser auf iPhone, Android, Tablet und PC.']] },
    { f: 'spiele-zu-zweit.html', title: 'Spiele zu zweit online – kostenlos mit Freunden | lux.arcade', h1: 'Spiele zu zweit',
      desc: 'Online zu zweit spielen: Schach, Dame, Mühle, Kalaha, Hus und mehr. Raum öffnen, Code verschicken, losspielen. Kostenlos und ohne Download.',
      lead: 'Raum öffnen, Code verschicken, losspielen. Jeder am eigenen Handy, ohne App.',
      teile: [['Brettspiele', 'Ruhige Duelle mit Nachdenken.', ['schachnet', 'dame', 'muehle', 'backgammon', 'fuenf', 'kalaha', 'hus', 'flotte']],
        ['Karten, Würfel und Runden', 'Lauter, schneller, gern auch zu mehr als zweit.', ['uno', 'maumau', 'domino', 'wuerfel', 'bluff', 'quizroyale']]],
      faq: [['Wie spiele ich online mit einem Freund?', 'Spiel öffnen, „Raum erstellen“ wählen und den Raumcode oder Link verschicken.'], ['Und wenn gerade niemand Zeit hat?', 'In fast allen Mehrspieler-Spielen springen Bots ein.'], ['Muss mein Freund etwas installieren?', 'Nein, der Browser reicht.']] },
  ];
  for (const p of SEITEN) {
    const url = `${SITE}/${p.f}`;
    const ld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: p.h1, description: p.desc, url, inLanguage: 'de' },
      { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }];
    const html = shell
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(p.title)}</title>\n<link rel="canonical" href="${url}">`)
      .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(p.desc)}`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(p.title)}`)
      .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(p.desc)}`)
      .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
      .replace(/(content=")https:\/\/luxarcade\.de\/og\/faq\.jpg/g, `$1${SITE}/og/site.jpg`)
      .replace(/<script type="application\/ld\+json" id="faq-ld">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)
      .replace(/<main class="wrap">[\s\S]*<\/main>/, `<main class="wrap">
  <div class="hero"><h1>${esc(p.h1)}</h1><p>${esc(p.lead)}</p></div>
  <section class="faq">${p.teile.map(([h, t, ids]) => `<details open><summary>${esc(h)}</summary><p>${esc(t)}</p>${list(ids)}</details>`).join('')}
  ${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>
  <div class="more"><a class="btn p" href="games.html">Alle ${N} Spiele</a></div>
</main>`);
    write(p.f, html);
  }
  console.log(`${SEITEN.length} Ratgeber-Seiten`);
}

// Ratgeber-Artikel (tools/ratgeber.json), ihre Übersicht und „Über lux.arcade“
{
  const shell = read('faq.html');
  const seite = (f, title, desc, ld, main) => write(f, shell
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>\n<link rel="canonical" href="${SITE}/${f}">`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${SITE}/${f}`)
    .replace(/(content=")https:\/\/luxarcade\.de\/og\/faq\.jpg/g, `$1${SITE}/og/site.jpg`)
    .replace(/<script type="application\/ld\+json" id="faq-ld">[\s\S]*?<\/script>/, `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`)
    .replace(/<main class="wrap">[\s\S]*<\/main>/, `<main class="wrap">${main}</main>`));
  const text = (kopf, lead, teile, ende, platz) => `\n  <div class="hero"><h1>${esc(kopf)}</h1><p>${esc(lead)}</p></div>\n  <article class="faq">${teile.map(([h, t], i) => `${platz && i === 3 ? '<div data-anzeige></div>' : ''}<h2>${esc(h)}</h2><p>${esc(t)}</p>`).join('')}</article>\n  <div class="more">${ende}</div>\n`;
  for (const r of RATGEBER) { const g = CATALOG.find(x => x.id === r.spiel); if (!g) throw new Error('Spiel fehlt: ' + r.spiel);
    seite(r.f, `${r.titel} | lux.arcade`, r.desc, { '@context': 'https://schema.org', '@type': 'Article', headline: r.titel, description: r.desc, inLanguage: 'de', mainEntityOfPage: `${SITE}/${r.f}`, author: { '@type': 'Organization', name: 'lux.arcade', url: SITE + '/ueber.html' } },
      text(r.titel, r.lead, r.abschnitte, `<a class="btn p" href="spiele/${g.slug}.html">${esc(g.title)} spielen</a> <a class="btn" href="ratgeber.html">Alle Ratgeber</a>`, true)); }
  seite('ratgeber.html', 'Spiele-Ratgeber: Regeln und Strategien | lux.arcade', 'Regeln und Strategien zu Sudoku, Schach-Alternativen wie Dame und Mühle, Backgammon, Reversi, 2048 und mehr.', { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Ratgeber' },
    `\n  <div class="hero"><h1>Ratgeber</h1><p>Regeln und Strategien zu Spielen, die mehr sind als Tippen.</p></div>\n  <section class="faq">${RATGEBER.map(r => `<h2><a href="${r.f}">${esc(r.titel)}</a></h2><p>${esc(r.lead)}</p>`).join('')}</section>\n`);
  seite('ueber.html', 'Über lux.arcade – wer dahintersteckt', 'Was lux.arcade ist, wer die Seite betreibt, wie sie sich finanziert und wie du uns erreichst.', { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'Über lux.arcade' },
    text('Über lux.arcade', 'Eine deutschsprachige Spielesammlung für den Browser.', [
      ['Was du hier findest', `${CATALOG.length} Spiele aus den Bereichen Arcade, Puzzle, Denken, Brett und Mehrspieler. Alles läuft direkt im Browser, am Handy, Tablet und PC. Zu jedem Spiel gibt es eine eigene Seite mit Anleitung, Tipps und häufigen Fragen.`],
      ['Wer dahintersteckt', 'lux.arcade wird von Felix Nägele betrieben. Die vollständigen Angaben stehen im Impressum.'],
      ['Wie sich die Seite finanziert', 'Die Spiele sind kostenlos. Vor einem Start kann eine als Werbung gekennzeichnete Einblendung laufen. Auf Textseiten wie den Ratgebern sind gekennzeichnete Anzeigen möglich, von Google laden wir sie nur mit deiner Einwilligung. Wer Pro nutzt, sieht keine Werbung.'],
      ['Deine Daten', 'Spielen geht ohne Konto. Dein Fortschritt bleibt in deinem Browser. Nur wenn du ein Konto anlegst, erscheinen Benutzername und Punktzahl in der Bestenliste. Details stehen in der Datenschutzerklärung.'],
      ['Kontakt', 'Fehler gefunden oder einen Spielwunsch? Schreib an info@getatmo.tech.']], `<a class="btn p" href="impressum.html">Impressum</a> <a class="btn" href="datenschutz.html">Datenschutz</a>`));
  console.log(`${RATGEBER.length} Artikel, Übersicht und Über-Seite`);
}
