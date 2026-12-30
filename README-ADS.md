# Werbung in lux.arcade (Pre-Roll-Platzhalter)

**Stand:** `ads.js` (Live-Lade-Werbesystem, `LuxAds.gate()` / `LuxAds.showOnce()`) zeigt beim Spielstart eine als „Werbung“ gekennzeichnete **Hauswerbung** – einmal pro Start-Flow, überspringbar nach 3 s, höchstens alle 10 Minuten, **nie für Pro-Mitglieder**, `?noads` schaltet sie ab. Ein/Aus, Dauer, Skip-Zeit, Mindestabstand und Anbieter stellt der Admin im Dashboard ein (Tab „Werbung & Einstellungen“, braucht `supabase/001_tags_admin.sql`, Zugriff über `Arcade.publicSettings`). Ohne Migration gelten die Defaults in `ads.js` (6 s, Skip nach 3 s, 10 Minuten Mindestabstand). Fremdwerbung läuft nur, wenn ein Anbieter eingetragen **und** die CSP angepasst ist; bis dahin fällt alles auf Hauswerbung zurück.

## Anbieter mit API/SDK (für echte Anzeigen)
| Anbieter | Format | Anbindung | Hinweis |
|---|---|---|---|
| Google AdSense – H5 Games Ads | Interstitial/Pre-Roll per `adBreak()` | Adapter `adsense` in `ads.js` (ungetestet) | Spiele-Freischaltung durch Google nötig |
| Google Ad Manager + IMA SDK | VAST-Video-Pre-Roll | Adapter `ima` in `ads.js` (ungetestet) | flexibelste Option, auch mit anderen VAST-Anbietern/SSPs nutzbar |
| GameDistribution | SDK, Rev-Share | Adapter fehlt noch | Spiele werden in deren Portal eingereicht |
| Poki / CrazyGames | SDK, Portal-Verteilung | nicht vorgesehen | Werbung läuft auf deren Plattform, nicht auf eigener Domain |
| AdinPlay u. a. | Pre-Roll für HTML5-Spiele | Adapter fehlt noch | Konditionen/Mindesttraffic prüfen |

## Google AdSense scharfschalten (Stand: vorbereitet)
1. AdSense-Konto anlegen, Website `luxarcade.de` hinzufügen und von Google prüfen lassen.
2. In `config.js` stehen bei `window.LUX_ADSENSE` Publisher-ID und Anzeigenblock. **Nach der Zulassung `seiten: true` setzen**, `node tools/build.mjs` ausführen und ausrollen. Dann füllt `anzeigen.js` die Plätze in den Ratgebern und im Textteil der Spielseiten. Vorschau ohne Google: `?anzeigen=vorschau` an eine Adresse hängen.
   Vor dem Spielstart laufen bewusst keine normalen Anzeigenblöcke (Richtlinie). `h5: true` erst setzen, wenn Google „H5 Games Ads“ freigeschaltet hat.
3. `ads.txt` liegt im Hauptordner (pub-1393475239485811).
4. In AdSense unter **Datenschutz & Mitteilungen → Europäische Vorschriften** die DSGVO-Mitteilung aktivieren (von Google zertifizierte CMP, Pflicht für Anzeigen im EWR).
5. Neu deployen (Push → Image wird gebaut → auf dem VPS neu ziehen).

Einwilligung: `consent.js` fragt erst, wenn eine Google-Anzeige anstünde. Ohne „Werbung erlauben“ wird nichts von Google geladen, dann läuft Hauswerbung. Widerruf über „Datenschutz-Einstellungen“ in der Fußzeile. Die CSP für die Google-Domains steht in `deploy/Caddyfile`.
