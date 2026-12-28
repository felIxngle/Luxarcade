"""Cover rendern:  python rendern.py <ordner> [--test|--schnell] <spiel> [<spiel> …]   (braucht: pip install bpy pillow numpy)
--test: 400 px mit wenigen Strahlen. --schnell: 1000 px mit 40 statt 96 Strahlen, reicht dank Entrauschen meistens. Ohne --test: 1000 px, fertig als <ordner>/<spiel>.webp mit feinem Korn gegen Tonstufen."""
import pathlib
import sys
import time
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import studio
import motive

arg = [a for a in sys.argv[1:] if not a.startswith('--')]
test, schnell, ordner = '--test' in sys.argv, '--schnell' in sys.argv, pathlib.Path(arg[0]).resolve()
ordner.mkdir(parents=True, exist_ok=True)


def webp(png, ziel):
    """16-Bit-PNG mit Korn nach 8 Bit, damit die dunklen Verläufe nicht streifen."""
    import bpy
    import numpy as np
    from PIL import Image
    b = bpy.data.images.load(str(png)); b.colorspace_settings.name = 'Non-Color'
    w, h = b.size
    a = np.empty(w * h * 4, np.float32); b.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3] * 255
    a += np.random.default_rng(7).normal(0, .55, (h, w, 1)).astype(np.float32)
    Image.fromarray((a + .5).clip(0, 255).astype('uint8')).save(ziel, quality=90, method=6)


for n in arg[1:]:
    t = time.time()
    studio.leeren()
    studio.studio(**getattr(motive, n)())
    png = ordner / f'{n}.png'
    studio.rendern(png, 400 if test else 1000, 40 if test or schnell else 96)
    if not test:
        webp(png, ordner / f'{n}.webp')
    print(f'{n}: {time.time() - t:.0f} s', flush=True)
