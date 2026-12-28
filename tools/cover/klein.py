#!/usr/bin/env python3
"""lux.arcade – kleine Fassungen der Cover für die Kacheln (covers/480/<name>.webp).
Aufruf nach jedem neuen oder geänderten Cover, danach wie gewohnt node tools/build.mjs:
  python3 tools/cover/klein.py            nur fehlende und veraltete Bilder
  python3 tools/cover/klein.py --alle     alle neu rechnen
Braucht Pillow. Die Ergebnisse gehören ins Repo: Der Bau auf dem Server hat nur Node.
Ob eine kleine Fassung noch zum Original passt, steht in covers/480/quelle.json (Prüfsumme des Originals);
passt sie nicht, nimmt tools/build-covers.mjs für dieses Spiel nur das große Bild und gibt einen Hinweis aus."""
import hashlib, json, sys
from pathlib import Path
from PIL import Image

COVERS = Path(__file__).resolve().parents[2] / 'covers'
KLEIN, KANTE, QUALITAET = COVERS / '480', 480, 80
LISTE = KLEIN / 'quelle.json'

def main():
    KLEIN.mkdir(parents=True, exist_ok=True)
    alt = json.loads(LISTE.read_text('utf8')) if LISTE.exists() else {}
    neu, gerechnet, vorher, nachher = {}, 0, 0, 0
    for f in sorted(COVERS.glob('*.webp')):
        h, ziel = hashlib.sha1(f.read_bytes()).hexdigest()[:8], KLEIN / f.name
        if '--alle' in sys.argv or alt.get(f.name) != h or not ziel.exists():
            with Image.open(f) as b:
                b = b.convert('RGBA' if b.mode in ('RGBA', 'LA', 'P') else 'RGB').resize((KANTE, KANTE), Image.LANCZOS)
                b.save(ziel, 'WEBP', quality=QUALITAET, method=6)
            gerechnet += 1
        neu[f.name] = h; vorher += f.stat().st_size; nachher += ziel.stat().st_size
    for f in KLEIN.glob('*.webp'):
        if f.name not in neu: f.unlink()  # Original gibt es nicht mehr
    LISTE.write_text(json.dumps(neu, indent=0, sort_keys=True) + '\n', 'utf8')
    print(f'{gerechnet} von {len(neu)} Bildern neu gerechnet, {vorher // 1024} KB -> {nachher // 1024} KB')

if __name__ == '__main__':
    main()
