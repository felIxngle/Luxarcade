# lux.arcade auf dem Hostinger-VPS (Düsseldorf)

Ziel: `https://luxarcade.de` läuft auf dem eigenen VPS in Deutschland, Vercel wird danach abgeschaltet.

## Aktueller Betrieb (seit 11.12.2026)
Auf dem VPS läuft das Docker-Projekt `luxarcade` aus `deploy/hostinger-compose.yml`: Es klont beim Start den Branch aus dem öffentlichen Repo und liefert ihn mit Caddy aus. Update: im Hostinger Docker-Manager das Projekt neu deployen. Wird das Repo wieder privat, auf das Image (`docker-compose.yml`, Package öffentlich) umstellen.

## Was im Paket steckt
- `Dockerfile` – fertiges Image: statische Seite + Caddy-Webserver (HTTPS automatisch per Let's Encrypt).
- `deploy/Caddyfile` – Sicherheits-Header und CSP (wie bisher in `vercel.json`, plus Google-Domains für AdSense), `www` → ohne `www`, keine Zugriffsprotokolle.
- `docker-compose.yml` – startet das Image auf dem VPS (Ports 80/443).
- `.github/workflows/image.yml` – baut bei jedem Push das Image `ghcr.io/felixngle/luxarcade:latest`.
- `vendor/supabase.esm.js` – supabase-js liegt jetzt auf dem eigenen Server (kein jsDelivr-CDN mehr).

## Einmalig einrichten
1. **DNS:** Für `luxarcade.de` A-Record `@` → `201.58.227.88`, CNAME `www` → `luxarcade.de` (AAAA `@` → `2a02:4780:7e:403f::1` optional).
2. **Image öffentlich machen:** Nach dem ersten Workflow-Lauf in GitHub unter *Packages → luxarcade → Package settings → Change visibility → Public*. Das Image enthält nur die öffentliche Website.
3. **Auf dem VPS starten:** Im Hostinger-Panel *VPS → Docker-Manager → Projekt anlegen* mit dem Inhalt von `docker-compose.yml` – oder per SSH:
   ```
   mkdir -p /opt/luxarcade && cd /opt/luxarcade
   # docker-compose.yml hierher kopieren
   docker compose up -d
   ```
4. **Supabase:** *Authentication → URL Configuration*: Site URL `https://luxarcade.de`, Redirect-URL `https://luxarcade.de/**` ergänzen.
5. **Stripe:** In beiden Payment Links die Weiterleitung nach dem Kauf auf `https://luxarcade.de/pro.html` umstellen.
6. **Hostinger-Firewall:** Ports 80 und 443 (TCP, für HTTP/3 auch 443 UDP) offen, 22 nur für dich.

## Updates
Push auf den Branch → Workflow baut das Image → auf dem VPS `docker compose pull && docker compose up -d` (oder im Docker-Manager „Neu deployen“).

## Vercel abschalten
Erst wenn `https://luxarcade.de` sicher läuft: in Vercel das Projekt `arcade-minigames` löschen (Settings → Delete Project). Die Weiterleitung `arcade-minigames-rust.vercel.app` → `luxarcade.de` steht in `vercel.json` (greift nach dem nächsten Vercel-Deploy). Solange alte Links im Umlauf sind, das Projekt lieber nicht löschen.

## Adressen
Caddy findet Seiten auch ohne `.html` (`/impressum`, `/spiele/snake`). `/spiele/` und `/kategorie/` leiten auf `/games.html`. Unbekannte Adressen zeigen `404.html` mit Link zur Startseite.
