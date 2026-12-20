# Lux Estate

3D-Immobilien-Handelsspiel für lux.arcade: eigene Felder, eigene Figuren, eigenes Design.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `estate.html` | Spielseite (liegt im Hauptordner, damit Login, Werbung und Fortschritt von luxarcade.de mitlaufen) |
| `estate/rules.js` | Komplettes Regelwerk: Kaufen, Versteigern, Miete, Häuser/Hotels, Karten, Gefängnis, Handel, Hypothek, Bankrott, Rundenlimit. Reine Funktionen ohne Browser-Abhängigkeit |
| `estate/bots.js` | Bots in drei Stufen (Einfach, Normal, Schwer) |
| `estate/scene.js`, `estate/tokens.js` | 3D-Ansicht mit Three.js: Brett, Würfel, 10 Figuren, Effekte, Kamera |
| `estate/main.js`, `estate/estate.css` | Bedienung, Menüs, Handy-Layout |
| `estate/online.js` | Online-Modus über Supabase |
| `supabase/functions/estate/` | Spielserver (Edge Function). `rules.js` und `bots.js` sind identische Kopien aus `estate/` |
| `supabase/002_estate.sql` | Tabelle `estate_games` mit Zugriffsregeln |
| `vendor/three-lux.js` | Three.js 0.187 mit OrbitControls, RoomEnvironment, RoundedBoxGeometry (gebündelt mit esbuild) |

## Entscheidungen

- **Kein Next.js/Vercel:** luxarcade.de ist eine statische Seite auf dem eigenen Server (Caddy). Lux Estate nutzt dieselbe Technik, damit Login, Werbung, Ränge und Bestenliste ohne zusätzliche Dienste funktionieren.
- **Server entscheidet online:** Der Browser schickt nur Zugwünsche. Die Edge Function prüft jeden Zug mit demselben Regelwerk, würfelt mit `crypto` und spielt die Bots. Gleichzeitige Züge werden über die Versionsnummer `ver` abgefangen.
- **Wiederverbinden:** Der Browser hört per Realtime auf Änderungen und holt den Stand neu, auch nach Funkloch oder Tab-Wechsel.
- **Abwesenheit:** Wer 90 Sekunden nicht zieht, wird von Mitspielern „angestupst“: Der Server macht einen vorsichtigen Zug. Nach dreimal übernimmt ein Bot.

## Städte-Editionen

`rules.js` enthält `EDITIONS` (Lux Classic, Erfurt, Berlin, München, Hamburg, Wien, New York, Madrid, Rom, Köln, Paris, London). Die Edition ändert nur Namen (22 Straßen, 4 Verkehrsfelder, 2 Versorger, Kartentexte über Platzhalter `{24}` / `{next}`), nicht Preise oder Regeln. Gespeichert in `state.ed`; Brett-Beschriftung zeichnet `scene.setEdition`. Neue Stadt = ein Eintrag in `EDITIONS` (der Test prüft Vollständigkeit). Online: Gastgeber wählt im Warteraum, Spalte `estate_games.edition` (`supabase/005_estate_edition.sql` vor dem Deployen der Function ausführen).

## Tests

```
node --test estate/test/rules.test.mjs
```

15 Tests, unter anderem je 300 komplette Bot-Partien pro Stufe mit Prüfung, dass kein Geld verschwindet und jedes Spiel endet.

Nach jeder Änderung an `estate/rules.js` oder `estate/bots.js`:

```
cp estate/rules.js estate/bots.js supabase/functions/estate/
```

## Veröffentlichen (nur nach Freigabe)

1. In `deploy/Caddyfile` die Sperre `@estate … respond 404` entfernen.
2. `catalog.js`: Eintrag `['estate','Lux Estate','multi','…',9]` ergänzen; `icons.js`: `estate: 'crown'`; `progress.js`: `estate` in `IDS` und `MULTI`.
3. Edge Function `estate` deployen (`verify_jwt: false`, die Funktion prüft das Login selbst).
4. Server neu starten (Docker-Projekt `luxarcade`).
5. Optional `play.luxarcade.de`: DNS-A-Eintrag auf den Server und in Caddy `play.luxarcade.de { redir https://luxarcade.de/estate.html }`. Eine Weiterleitung statt eigener Seite, weil Login und Spielstand an luxarcade.de hängen.
