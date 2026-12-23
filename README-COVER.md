# Neue Cover einbauen
1. WebP-Dateien (quadratisch, 1000 × 1000) nach `covers/` kopieren. Name: ID, Adressname oder Titel des Spiels, zum Beispiel `pong.webp` oder `vier-gewinnt.webp`.
2. `node tools/build.mjs`

Danach zeigen Kachel, Spielseite und Startseite das Cover. Ohne Cover steht dort das Symbol des Spiels. Alle Bilder sitzen im selben 4:3-Rahmen, der oben und unten je ein Achtel des Quadrats abschneidet: Das Objekt also mittig halten. Bildbeschreibungen und die Reihenfolge der Kacheln stehen in `tools/cover-texte.json`.

Liegt eine Vorlage mit `img/*.webp` und `spiele.js` vor, holt `node tools/build.mjs /pfad/zur/vorlage` Bilder, Beschreibungen und Reihenfolge in einem Schritt.

Vorschaubilder für geteilte Links (braucht Playwright): `node tools/build-og.cjs` oder nur einzelne: `node tools/build-og.cjs pong connect4 pro kategorie-brett`. Motive und Texte der Unterseiten stehen oben in `tools/build-og.cjs`.

## Neue Cover rendern
Kamera, Licht und Materialien stehen in `tools/cover/studio.py`, die Objekte in `tools/cover/motive.py` (je Spiel eine Funktion mit der internen ID). Blender läuft als Python-Paket, eine Grafikkarte ist nicht nötig:
```
python3 -m venv venv && venv/bin/pip install bpy pillow numpy
venv/bin/python tools/cover/rendern.py /tmp/cover --test pong   # Probe, 400 px
venv/bin/python tools/cover/rendern.py /tmp/cover pong          # fertig, 1000 px WebP
```
Ein fertiges Cover dauert auf zwei Prozessorkernen etwa drei Minuten. Regeln: ein Objekt, mittig, nur Onyx, Messing, Elfenbein und höchstens ein Farb-Email, keine Anlehnung an bekannte Marken. Neben drei vorhandene Cover legen und Helligkeit vergleichen (`_eichung` entspricht `covers/odd.webp`). Die ersten 39 Cover entstanden mit einem früheren Stand dieser Szenen, der nicht mehr vorliegt.
