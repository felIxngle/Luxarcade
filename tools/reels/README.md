# Reels
- `plan-bauen.py`: alle Texte und Termine. Nach Änderungen `python3 tools/reels/plan-bauen.py` ausführen, das schreibt `plan.json`.
- `reel.cjs`: spielt das Spiel im Browser und schreibt ein MP4 (1080×1920, 15 s) plus Textdatei mit Bildunterschrift.
- `.github/workflows/reels.yml`: rendert jeden Donnerstag die kommende Woche. Download unter Actions → Reels der Woche → Artifacts.
- Musik wird vom Skript selbst erzeugt, es stecken keine fremden Aufnahmen darin. Veröffentlicht wird nichts automatisch.
