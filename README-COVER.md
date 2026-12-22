# Neue Cover einbauen
1. WebP-Dateien (quadratisch, 1000 × 1000) nach `covers/` kopieren. Name: ID, Adressname oder Titel des Spiels, zum Beispiel `pong.webp` oder `vier-gewinnt.webp`.
2. `node tools/build.mjs`

Danach steht das Spiel als Kachel im Katalog, mit Cover auf seiner Seite, und fehlt unten im Verzeichnis. Bildbeschreibungen und die Reihenfolge der Kacheln stehen in `tools/cover-texte.json`.

Liegt eine Vorlage mit `img/*.webp` und `spiele.js` vor, holt `node tools/build.mjs /pfad/zur/vorlage` Bilder, Beschreibungen und Reihenfolge in einem Schritt.

Vorschaubilder für geteilte Links (braucht Playwright): `node tools/build-og.cjs` oder nur einzelne Spiele: `node tools/build-og.cjs pong connect4`.
