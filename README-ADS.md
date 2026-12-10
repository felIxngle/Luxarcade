# Werbung in lux.arcade (Pre-Roll-Platzhalter)

**Stand:** `ads.js` (Live-Lade-Werbesystem, `LuxAds.gate()` / `LuxAds.showOnce()`) zeigt beim Spielstart eine als „Werbung“ gekennzeichnete **Hauswerbung** – einmal pro Start-Flow, überspringbar nach 3 s, **nie für Pro-Mitglieder**, `?noads` schaltet sie ab. Ein/Aus, Dauer, Skip-Zeit, Mindestabstand und Anbieter stellt der Admin im Dashboard ein (Tab „Werbung & Einstellungen“, braucht `supabase/001_tags_admin.sql`, Zugriff über `Arcade.publicSettings`). Ohne Migration gelten die Defaults in `ads.js` (6 s, Skip nach 3 s, kein Mindestabstand). Fremdwerbung läuft nur, wenn ein Anbieter eingetragen **und** die CSP angepasst ist; bis dahin fällt alles auf Hauswerbung zurück.

## Anbieter mit API/SDK (für echte Anzeigen)
| Anbieter | Format | Anbindung | Hinweis |
|---|---|---|---|
| Google AdSense – H5 Games Ads | Interstitial/Pre-Roll per `adBreak()` | Adapter `adsense` in `ads.js` (ungetestet) | Spiele-Freischaltung durch Google nötig |
| Google Ad Manager + IMA SDK | VAST-Video-Pre-Roll | Adapter `ima` in `ads.js` (ungetestet) | flexibelste Option, auch mit anderen VAST-Anbietern/SSPs nutzbar |
| GameDistribution | SDK, Rev-Share | Adapter fehlt noch | Spiele werden in deren Portal eingereicht |
| Poki / CrazyGames | SDK, Portal-Verteilung | nicht vorgesehen | Werbung läuft auf deren Plattform, nicht auf eigener Domain |
| AdinPlay u. a. | Pre-Roll für HTML5-Spiele | Adapter fehlt noch | Konditionen/Mindesttraffic prüfen |

## Vor dem Scharfschalten (Pflicht)
1. **CSP in `vercel.json` erweitern.** Aktuell blockiert sie fremde Skripte, Frames und Bilder (`script-src 'self' …jsdelivr`, `img-src 'self' data:`, kein `frame-src`). Je Anbieter die dokumentierten Domains ergänzen.
2. **Einwilligung (Cookie-/TCF-Banner)** vor dem Laden jeder Fremdwerbung (EU: § 25 TDDDG, DSGVO). Ohne Consent keine Anbieter-Skripte laden.
3. **Datenschutzerklärung (Abschnitt 7) und Werbehinweise** an den gewählten Anbieter anpassen.
4. Texte „Ohne Werbung“ prüfen: Seite wirbt jetzt mit „werbefrei mit Pro“.
