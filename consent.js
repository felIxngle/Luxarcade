/* lux.arcade – Einwilligung (DSGVO / § 25 TDDDG)
   Ohne Einwilligung wird NICHTS von Google oder anderen Dritten geladen.
   Gefragt wird erst, wenn wirklich ein Werbeanbieter (Google AdSense / IMA)
   eingerichtet ist und eine Anzeige anstünde. Die Entscheidung liegt nur im
   localStorage dieses Browsers und lässt sich jederzeit über
   „Datenschutz-Einstellungen“ in der Fußzeile ändern.
   Zusätzlich muss im AdSense-Konto unter „Datenschutz & Mitteilungen“ die
   DSGVO-Mitteilung (von Google zertifizierte CMP, TCF v2.2) aktiviert sein –
   Google verlangt das für Anzeigen im EWR. */
(() => {
'use strict';
const KEY = 'lux-consent', VERSION = 1;
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.v === VERSION ? o : null; } catch (e) { return null; } };
const write = ads => { try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, ads: !!ads, t: new Date().toISOString().slice(0, 10) })); } catch (e) {} };

let css = false;
function style() {
  if (css) return; css = true;
  const s = document.createElement('style');
  s.textContent = [
    '.lux-cs{position:fixed;inset:0;z-index:300;display:grid;place-items:end center;padding:16px;box-sizing:border-box;background:rgba(8,7,6,.8)}',
    '.lux-cs-box{width:min(100%,600px);background:var(--lx-onyx-2,#151412);border:1px solid #4a4438;border-radius:4px;padding:26px 28px 24px;color:#ece5d8;font:400 18px/1.5 var(--lx-font,sans-serif);box-shadow:0 24px 70px rgba(0,0,0,.6);box-sizing:border-box}',
    '.lux-cs-box h2{font:300 32px/1.15 var(--lx-font,sans-serif);letter-spacing:-.015em;color:#ece5d8;margin:0 0 14px}',
    '.lux-cs-box p{margin:0 0 12px;color:#b9b1a3}.lux-cs-box b{color:#ece5d8;font-weight:500}.lux-cs-box a{color:#ece5d8;text-decoration:underline;text-decoration-color:#7a6b4c;text-underline-offset:4px}',
    '.lux-cs-row{display:flex;gap:14px;flex-wrap:wrap;margin-top:16px}',
    /* Beide Knöpfe sehen genau gleich aus: gleiche Größe, Farbe und Schrift. */
    '.lux-cs-row button{flex:1 1 200px;min-height:52px;border-radius:3px;font:500 18px var(--lx-font,sans-serif);cursor:pointer;border:1px solid #c9a55f;background:transparent;color:#ece5d8}',
    '@media(hover:hover){.lux-cs-row button:hover{background:#25211a}}',
    '.lux-cs-row button:focus-visible{outline:2px solid #ece5d8;outline-offset:3px}'
  ].join('\n');
  document.head.appendChild(s);
}

let pending = null;
/* Zeigt den Dialog. Beide Knöpfe gleich groß und gleich erreichbar (kein Dark Pattern). */
function open() {
  if (pending) return pending;
  pending = new Promise(resolve => {
    const show = () => {
      style();
      const cur = read();
      const wrap = document.createElement('div');
      wrap.className = 'lux-cs';
      wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-labelledby', 'lux-cs-h');
      wrap.innerHTML = '<div class="lux-cs-box"><h2 id="lux-cs-h">Datenschutz-Einstellungen</h2>' +
        '<p class="lux-cs-why"><b>Werbung hält lux.arcade kostenlos.</b> Sie deckt nur die Kosten für den Server – deshalb gibt es nur kurze Anzeigen rund um den Spielstart, nie mitten im Spiel.</p>' +
        '<p>lux.arcade läuft auf einem Server in Deutschland und speichert nur, was für das Spielen nötig ist.</p>' +
        '<p><b>Werbung von Google erlauben:</b> Beim Spielstart lädt Google AdSense eine Anzeige. Dabei können Cookies bzw. Kennungen gespeichert und Daten wie deine IP-Adresse an Google (Irland, ggf. USA) übertragen werden – je nach deiner Auswahl im anschließenden Google-Dialog auch für personalisierte Werbung.</p>' +
        '<p><b>Nur notwendige:</b> Es wird nichts an Google übertragen; du siehst nur unsere eigene Hauswerbung. Werbefrei geht es mit <a href="pro.html">Pro</a>.</p>' +
        '<p style="font-size:16px">Du kannst deine Wahl jederzeit unter „Datenschutz-Einstellungen“ unten auf der Seite ändern. Mehr in der <a href="datenschutz.html">Datenschutzerklärung</a>' + (cur ? ' · aktuell: <b>' + (cur.ads ? 'Werbung erlaubt' : 'nur notwendige') + '</b>' : '') + '.</p>' +
        '<div class="lux-cs-row"><button type="button" data-v="0">Nur notwendige</button><button type="button" class="p" data-v="1">Werbung erlauben</button></div></div>';
      const done = v => { write(v); try { wrap.remove(); } catch (e) {} pending = null; resolve(v); if (cur && cur.ads && !v) location.reload(); };
      wrap.querySelectorAll('button').forEach(b => b.addEventListener('click', () => done(b.getAttribute('data-v') === '1')));
      wrap.addEventListener('keydown', e => { if (e.key === 'Escape') done(cur ? cur.ads : false); });
      document.body.appendChild(wrap);
      try { wrap.querySelector('button').focus(); } catch (e) {}
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show, { once: true });
  });
  return pending;
}

window.LuxConsent = {
  /* null = noch nicht gefragt, true/false = Entscheidung */
  state: () => { const c = read(); return c ? c.ads : null; },
  ads: () => { const c = read(); return !!(c && c.ads); },
  /* Fragt nur, wenn noch keine Entscheidung vorliegt. */
  ask: () => { const c = read(); return c ? Promise.resolve(c.ads) : open(); },
  open
};
})();
