# Neue Cover einbauen
1. WebP-Dateien (quadratisch, 1000 × 1000) nach `covers/` kopieren. Name: ID, Adressname oder Titel des Spiels, zum Beispiel `pong.webp` oder `vier-gewinnt.webp`.
2. `node tools/build.mjs`

Danach zeigen Kachel, Spielseite und Startseite das Cover statt der alten Spielszene aus `previews/`. Alle Bilder sitzen im selben 4:3-Rahmen, der oben und unten je ein Achtel des Quadrats abschneidet: Das Objekt also mittig halten. Bildbeschreibungen und die Reihenfolge der Kacheln stehen in `tools/cover-texte.json`.

Liegt eine Vorlage mit `img/*.webp` und `spiele.js` vor, holt `node tools/build.mjs /pfad/zur/vorlage` Bilder, Beschreibungen und Reihenfolge in einem Schritt.

Vorschaubilder für geteilte Links (braucht Playwright): `node tools/build-og.cjs` oder nur einzelne Spiele: `node tools/build-og.cjs pong connect4`.
