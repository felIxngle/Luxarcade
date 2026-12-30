"""lux.arcade – die Objekte der Spiel-Cover. Je Spiel eine Funktion mit dem Namen der internen ID (oder Adresse).
Rückgabe: Einstellungen für studio() (zoom, hoehe, ziel, …)."""
import math
from studio import *

M = {}


def mats():
    M.clear()
    M.update(o=onyx(), m=messing(), e=elfenbein())
    return M['o'], M['m'], M['e']


def _eichung():
    """Prüfbild: entspricht covers/odd.webp. Damit wurde das Studio abgeglichen."""
    o, m, e = mats()
    drehkoerper(o, [(0, 0), (1.42, 0), (1.62, .06), (1.72, .17), (1.70, .24), (1.60, .24), (1.5, .16), (0, .14)], f=.02)
    ring(m, 1.725, .012, (0, 0, .165))
    for i in range(6):
        a = RAD(60 * i + 42)
        kugel(e if i == 3 else o, .46, (.96 * math.cos(a), .96 * math.sin(a), .6))
    kugel(o, .46, (0, 0, .6))
    return dict(zoom=1.04, hoehe=26, ziel=(0, 0, .55))


# ---------- Paket A ----------
def breakout():
    o, m, e = mats()
    t = [quader(o, (2.9, .5, .16), (0, 0, .08), r=.04), quader(m, (2.92, .52, .025), (0, 0, .035), r=.008)]
    fehlt = {(0, 2), (0, 3), (1, 3), (1, 2), (0, 4)}
    for z in range(5):
        for x in range(5):
            if (z, x) not in fehlt:
                t.append(quader(m if z == 3 else e if (z + x) % 4 == 1 else o, (.53, .3, .25), (-1.12 + .56 * x, 0, .95 + .28 * z), r=.03))
    for x in (-1.43, 1.43):
        t.append(zylinder(m, .025, 2.05, (x, 0, 1.17)))
    for z in (0, 1, 2, 3, 4, 5):
        t.append(zylinder(m, .009, 2.86, (0, 0, .81 + .28 * z), (0, 90, 0), f=0))
    t += [quader(m, (.72, .3, .1), (-.15, 0, .23), r=.045), kugel(e, .13, (.32, 0, .62))]
    gruppe(t, dreh=(0, 0, 22))
    return dict(zoom=1.05, hoehe=12, ziel=(0, 0, 1.08))


def flap():
    o, m, e = mats()
    def saeule(x, y, h):
        """Kannelierte Säule mit Deckplatte, wie die Kolonnade im Spiel."""
        t = [quader(o, (.96, .96, .1), (0, 0, .05), r=.025), drehkoerper(o, [(0, .1), (.42, .1), (.43, .16), (.36, .22), (.31, .26), (.29, h - .26), (.33, h - .2), (.42, h - .12), (.42, h - .1), (0, h - .1)]), quader(o, (.96, .96, .1), (0, 0, h - .05), r=.025), ring(m, .33, .024, (0, 0, .25)), ring(m, .33, .024, (0, 0, h - .22))]
        t += [zylinder(m, .011, h - .5, (.3 * math.cos(RAD(a)), .3 * math.sin(RAD(a)), h / 2), f=0) for a in range(0, 360, 24)]
        gruppe(t, (x, y, 0), (0, 0, 24))
    saeule(1.0, .25, 1.35); saeule(-1.15, .5, .8)
    # Vogel
    t = [verschmelzen([kugel(e, .42, (0, 0, 0), (1.18, .86, .9)), kugel(e, .29, (.36, 0, .27)), kugel(e, .17, (-.5, 0, .07), (1.7, .7, .42), (0, 16, 0))], .018, 16)]
    t += [drehkoerper(m, [(.105, 0), (.085, .1), (0, .28)], (.61, 0, .26), (0, 98, 0)), kugel(o, .042, (.5, -.215, .36)), kugel(o, .042, (.5, .215, .36))]
    fl = [(.02, .17), (.24, .09), (.27, -.06), (.08, -.17), (-.25, -.16), (-.66, .06), (-.3, .13)]
    for s in (-1, 1):
        t.append(platte(m, [p[:2] for p in kurve([(*p, 0) for p in fl], 8, True)], .06, (-.04, .37 * s, .06), (90 + 18 * s, -20, 0), f=.024))
    gruppe(t, (-.12, -.1, 1.72), (0, -14, 14))
    zylinder(m, .014, 1.35, (-.14, -.1, .68), f=0); drehkoerper(m, [(0, 0), (.2, 0), (.19, .03), (.03, .05), (0, .05)], (-.14, -.1, 0))
    return dict(zoom=1.0, hoehe=12, ziel=(0, 0, 1.08))


def reaction():
    o, m, e = mats()
    drehkoerper(o, [(0, 0), (1.05, 0), (1.12, .05), (1.12, .2), (1.02, .28), (0, .28)], f=.03)
    ring(m, 1.115, .022, (0, 0, .09))
    drehkoerper(m, kurve([(1.0, .4), (1.0, .46), (.95, .66), (.8, .94), (.55, 1.14), (.26, 1.23), (.12, 1.245)], 8) + [(0, 1.245)])
    drehkoerper(m, [(.97, .4), (1.01, .385), (1.03, .41), (1.0, .44)]); ring(m, 1.0, .028, (0, 0, .41))
    drehkoerper(m, [(0, 1.2), (.17, 1.22), (.17, 1.28), (.09, 1.31), (.075, 1.4), (0, 1.4)], f=.01)
    drehkoerper(e, kurve([(.0, 1.38), (.14, 1.39), (.185, 1.44), (.14, 1.51), (.0, 1.535)], 6))
    return dict(zoom=1.12, hoehe=17, ziel=(0, 0, .72), licht=.9)


def simon():
    o, m, e = mats()
    g = email('gruen')
    t = [drehkoerper(o, [(0, 0), (1.3, 0), (1.42, .07), (1.42, .24), (1.33, .32), (0, .32)], f=.03), ring(m, 1.418, .02, (0, 0, .155))]
    for i, k in enumerate((g, e, m, o)):
        a0, a1 = 90 * i + 4, 90 * i + 86
        u = [(1.24 * math.cos(RAD(a)), 1.24 * math.sin(RAD(a))) for a in range(a0, a1 + 1, 2)] + [(.46 * math.cos(RAD(a)), .46 * math.sin(RAD(a))) for a in range(a1 - 5, a0 + 4, -3)]
        t.append(platte(k, u, .2, (0, 0, .4 + (.05 if i == 0 else 0)), f=.05))
    t += [drehkoerper(o, [(0, .3), (.36, .3), (.36, .5), (.3, .57), (0, .6)], f=.02), ring(m, .365, .02, (0, 0, .47)), drehkoerper(m, [(0, .58), (.12, .58), (.1, .63), (0, .65)], f=.01)]
    gruppe(t, (0, .1, .95), (52, 0, 20))
    zylinder(m, .05, 1.5, (0, .72, .72), (-18, 0, 0)); quader(o, (1.5, .9, .1), (0, .25, .05), (0, 0, 14)); quader(m, (1.0, .09, .12), (0, -.42, .13), (0, 0, 18), r=.03)
    return dict(zoom=1.0, hoehe=16, ziel=(0, 0, .98))


def whack():
    o, m, e = mats()
    loch = [(-.8, .42), (.12, .42), (-.4, -.44), (.58, -.44)]
    t = [platte(e, rundeck(2.7, 1.9, .14), .34, (0, 0, .17), f=.04, loecher=[kreis(.35, x, y) for x, y in loch]), quader(o, (2.6, 1.8, .06), (0, 0, .04), r=.01), platte(m, rundeck(2.73, 1.93, .15), .03, (0, 0, .07), f=.008)]
    for x, y in loch:
        t += [ring(m, .365, .026, (x, y, .345)), ]
    def maulwurf(x, y, h):
        z = h + .3
        t.extend([drehkoerper(o, kurve([(.27, -.3), (.285, 0), (.27, .2), (.19, .36), (0, .44)], 8), (x, y, z)),
                  kugel(o, .13, (x, y - .25, z + .12), (1, 1.35, .85)), kugel(m, .062, (x, y - .43, z + .15), (1.2, 1, .9)), kugel(e, .026, (x - .1, y - .225, z + .27)), kugel(e, .026, (x + .1, y - .225, z + .27))])
        for s in (-1, 1):
            t.append(kugel(m, .075, (x + .24 * s, y - .27, .39), (1, .8, .6)))
    maulwurf(-.4, -.44, .3); maulwurf(.12, .42, .12)
    gruppe(t, (-.12, 0, 0), (0, 0, 16))
    gruppe([zylinder(o, .27, .78, (0, 0, 0), (0, 90, 0), f=.05), ring(m, .272, .022, (.3, 0, 0), (0, 90, 0)), ring(m, .272, .022, (-.3, 0, 0), (0, 90, 0)),
            zylinder(m, .05, 1.15, (0, 0, -.75), r2=.042), kugel(m, .075, (0, 0, -1.33))], (.62, -.2, 1.62), (0, -50, -20))
    return dict(zoom=1.0, hoehe=24, ziel=(.05, 0, .8))


def tapdot():
    o, m, e = mats()
    t = [platte(o, rundeck(2.3, 2.3, .28), .2, f=.05), platte(m, rundeck(2.33, 2.33, .29), .03, (0, 0, -.03), f=.008)]
    for R, r in ((.96, .012), (.74, .02), (.52, .03)):
        t.append(ring(m, R, r, (0, 0, .105)))
    t.append(kugel(e, .3, (0, 0, .1), (1, 1, .72)))
    gruppe(t, (0, .1, 1.12), (76, 0, 24))
    quader(m, (1.2, .42, .1), (0, 0, .05), (0, 0, 24), r=.025)
    return dict(zoom=1.12, hoehe=14, ziel=(0, 0, 1.08))


def catch():
    o, m, e = mats()
    drehkoerper(o, [(0, 0), (.42, 0), (.44, .05), (.3, .1), (.28, .16)] + kurve([(.28, .16), (.7, .3), (1.05, .62), (1.18, .98)], 8)[1:] + [(1.12, 1.0)] + kurve([(1.12, .98), (.98, .66), (.65, .38), (0, .27)], 8)[1:], (0, 0, 0))
    ring(m, 1.15, .03, (0, 0, .99)); ring(m, .43, .02, (0, 0, .03))
    for x, y, z in ((-.35, .1, .62), (.3, .25, .64), (.12, -.3, .6)):
        kugel(m, .27, (x, y, z))
    kugel(m, .27, (-.02, .1, .98))
    kugel(e, .24, (-.5, -.1, 1.62)); kugel(m, .2, (.42, .05, 1.98)); kugel(e, .16, (-.08, .1, 2.32))
    k = kugel(o, .34, (1.38, -.62, .34)); zylinder(m, .1, .1, (1.5, -.68, .66), (14, 22, 0))
    rohr(m, kurve([(1.5, -.68, .68), (1.58, -.7, .82), (1.72, -.72, .86), (1.8, -.74, .98)], 8), .018); kugel(glut((1, .5, .15), 9), .035, (1.8, -.74, .99))
    return dict(zoom=.98, hoehe=16, ziel=(.15, 0, 1.1))


def dodge():
    o, m, e = mats()
    def block(x, y, z, s, dr, mat=o):
        w = [quader(mat, (s, s, s), r=.05)]
        if mat is o:
            h = s / 2 - .035
            for a in (-1, 1):
                for b in (-1, 1):
                    w += [zylinder(m, .012, s - .16, (a * h * 1.045, b * h * 1.045, 0), f=0), zylinder(m, .012, s - .16, (a * h * 1.045, 0, b * h * 1.045), (90, 0, 0), f=0), zylinder(m, .012, s - .16, (0, a * h * 1.045, b * h * 1.045), (0, 90, 0), f=0)]
        gruppe(w, (x, y, z), dr)
    block(-.98, .25, .36, .72, (0, 0, 14)); block(.98, .15, .36, .72, (0, 0, -20)); block(.8, .3, 1.75, .66, (14, 18, 24)); block(-.52, .2, 1.62, .6, (-12, -16, 10)); block(.12, .4, 2.45, .44, (20, 10, 35), m)
    kugel(e, .25, (.02, -.35, .25))
    return dict(zoom=1.0, hoehe=12, ziel=(0, 0, 1.22))


def jump():
    o, m, e = mats()
    quader(o, (3.3, .95, .12), (0, 0, .06), r=.04); quader(m, (3.32, .97, .02), (0, 0, .03), r=.006)
    for x, h in ((-.85, .55), (.12, .85), (1.05, .5)):
        for y in (-.32, .32):
            zylinder(o, .05, h, (x, y, .12 + h / 2), f=.012); kugel(m, .065, (x, y, .14 + h))
        quader(e, (.05, .64, .13), (x, 0, h - .02), r=.02); quader(m, (.03, .64, .035), (x, 0, h - .2), r=.008)
    bahn = lambda x: 1.95 - 1.15 * (x - .12) ** 2
    p = [(x / 40, 0, bahn(x / 40)) for x in range(-44, -1)]
    for i in range(0, len(p), 4):
        kugel(m, .018 + .0006 * i, p[i])
    kugel(e, .24, (.16, 0, 1.96)); gruppe([ob for ob in bpy.context.scene.objects if ob.parent is None], dreh=(0, 0, -24))
    return dict(zoom=1.03, hoehe=14, ziel=(0, 0, 1.0))


def pong():
    o, m, e = mats()
    t = [quader(o, (3.0, 1.7, .14), (0, 0, .07), r=.05), quader(m, (3.02, 1.72, .025), (0, 0, .035), r=.008)]
    t += [quader(m, (.03, .16, .012), (0, -.68 + .272 * i, .145), r=.004) for i in range(6)]
    t += [quader(e, (.15, .74, .62), (-1.24, -.22, .47), r=.06), quader(m, (.15, .74, .62), (1.24, .2, .47), r=.06), kugel(e, .17, (.36, .02, .33))]
    t += [kugel(m, .02 + .012 * i, (-.42 + .15 * i, -.12 + .025 * i, .33)) for i in range(4)]
    gruppe(t, dreh=(0, 0, 20))
    return dict(zoom=1.02, hoehe=24, ziel=(0, 0, .42))


def invaders():
    o, m, e = mats()
    def ufo(x, y, z, s, k):
        w = [drehkoerper(o, kurve([(0, -.16), (.34, -.15), (.72, -.04), (.8, .02), (.7, .08), (.38, .17), (.33, .19)], 7) + [(0, .19)]), ring(m, .795, .03, (0, 0, .02)), drehkoerper(k, kurve([(.32, .17), (.3, .32), (.18, .44), (0, .48)], 7)), ring(m, .33, .02, (0, 0, .185))]
        w += [kugel(m, .038, (.58 * math.cos(RAD(a)), .58 * math.sin(RAD(a)), .118)) for a in range(0, 360, 36)]
        w += [drehkoerper(m, [(.2, -.2), (.24, -.14), (0, -.12)])]
        gruppe(w, (x, y, z), (8, 6, 0), s); zylinder(m, .013, z - .12, (x, y, (z - .12) / 2), f=0)
    ufo(0, .35, 1.95, 1.0, e); ufo(-.98, .35, 1.2, .72, m); ufo(1.0, .3, 1.25, .72, m)
    quader(o, (3.0, 1.1, .1), (0, .2, .05), r=.035); quader(m, (3.02, 1.12, .02), (0, .2, .025), r=.006)
    drehkoerper(e, [(0, .1), (.26, .1), (.26, .2), (.16, .28), (0, .3)], (.45, -.12, 0), f=.02); zylinder(e, .05, .3, (.45, -.12, .4))
    kugel(m, .04, (.45, -.12, .78)); kugel(m, .04, (.45, -.12, 1.02)); kugel(m, .04, (.45, -.12, 1.26))
    return dict(zoom=.98, hoehe=10, ziel=(0, 0, 1.2))


def balloon():
    o, m, e = mats()
    def ballon(x, y, z, s, k, fuss):
        p = kurve([(0, -.78), (.045, -.74), (.13, -.66), (.42, -.33), (.6, .05), (.56, .38), (.34, .64), (0, .72)], 10)
        gruppe([drehkoerper(k, p), drehkoerper(k, [(.0, -.77), (.03, -.78), (.075, -.86), (.055, -.865), (0, -.8)]), ring(m, .035, .014, (0, 0, -.775))], (x, y, z), (0, x * 7, 0), s)
        u = z - .84 * s
        rohr(m, kurve([(x - x * .1 * s, y, u), (x * .72, y + .05, u * .72), (x * .3, y, u * .38), fuss], 12), .009)
    f = (0, 0, .2)
    ballon(.02, .3, 2.0, 1.02, o, f); ballon(-.72, -.05, 1.62, .82, e, f); ballon(.74, -.08, 1.55, .8, m, f)
    drehkoerper(o, [(0, 0), (.4, 0), (.42, .04), (.34, .14), (.12, .2), (0, .21)], f=.015); ring(m, .415, .016, (0, 0, .035)); kugel(m, .055, (0, 0, .22))
    return dict(zoom=.98, hoehe=9, ziel=(0, 0, 1.36), licht=.92)


def fruit():
    o, m, e = mats()
    aussen = kurve([(0, -.62), (.2, -.72), (.5, -.62), (.82, -.2), (.86, .24), (.6, .6), (.28, .66), (.1, .56), (0, .46)], 8)
    def haelfte(ort, dreh):
        n = 48
        E, F = [], []
        for r, z in aussen:
            E += [(r * math.cos(math.pi * i / n), r * math.sin(math.pi * i / n), z) for i in range(n + 1)]
        for a in range(len(aussen) - 1):
            for i in range(n):
                k = a * (n + 1) + i; F.append((k, k + 1, k + n + 2, k + n + 1))
        w = [netz(o, E, F)]
        rand = [(r, z) for r, z in aussen] + [(-r, z) for r, z in reversed(aussen[1:-1])]
        w.append(platte(e, [(x * .985, z * .985) for x, z in rand], .05, (0, .012, 0), (90, 0, 0), f=.012))
        w.append(rohr(m, [(x, -.012, z) for x, z in rand], .016, zu=True))
        kern = kurve([(0, .3, 0), (.2, .12, 0), (.22, -.12, 0), (0, -.34, 0), (-.22, -.12, 0), (-.2, .12, 0)], 8, True)
        w.append(rohr(m, [(x, -.018, y) for x, y, _ in kern], .009, zu=True))
        for s in (-1, 1):
            w.append(kugel(o, .055, (.09 * s, -.03, -.02), (.75, .5, 1.5), (0, 14 * s, 0)))
        return gruppe(w, ort, dreh)
    haelfte((-.72, .1, .73), (-14, 0, -14)); haelfte((.84, -.12, .80), (-20, 34, 20))
    rohr(m, kurve([(-.72, .0, 1.17), (-.7, .02, 1.40), (-.6, .04, 1.57)], 8), .032, radien=[1 + .02 * i for i in range(17)])
    bl = kurve([(0, 0, 0), (.2, .13, 0), (.45, .1, 0), (.62, 0, 0), (.42, -.09, 0), (.18, -.09, 0)], 6, True)
    platte(email('gruen'), [p[:2] for p in bl], .03, (-.66, .02, 1.41), (70, -18, 10), f=.012)
    return dict(zoom=1.02, hoehe=14, ziel=(.05, 0, .88))


def orbit():
    o, m, e = mats()
    drehkoerper(o, [(0, 0), (.5, 0), (.53, .05), (.42, .13), (.1, .2), (.05, .3), (0, .3)], f=.015); ring(m, .525, .016, (0, 0, .045)); zylinder(m, .035, .5, (0, 0, .45), f=0)
    t = [kugel(o, .56), ring(m, .565, .012, dreh=(90, 0, 30))]
    for R, r, d in ((.95, .022, (18, 12, 0)), (1.32, .022, (-14, 20, 0))):
        t.append(ring(m, R, r, dreh=d))
    def auf(R, d, a):
        v = Matrix.Rotation(RAD(d[1]), 3, 'Y') @ Matrix.Rotation(RAD(d[0]), 3, 'X') @ Vector((R * math.cos(RAD(a)), R * math.sin(RAD(a)), 0)); return tuple(v)
    t += [kugel(e, .19, auf(1.32, (-14, 20, 0), 215)), kugel(m, .12, auf(.95, (18, 12, 0), -28)), kugel(o, .13, auf(1.32, (-14, 20, 0), 60))]
    gruppe(t, (0, 0, 1.3))
    return dict(zoom=1.04, hoehe=13, ziel=(0, 0, 1.12))


# ---------- Paket B ----------
def gravity():
    o, m, e = mats()
    quader(o, (2.5, 1.5, .14), (0, 0, .07), r=.05); quader(m, (2.52, 1.52, .025), (0, 0, .03), r=.008)
    for y in (-.55, .55):
        rohr(m, kurve([(-1.0, y, .12), (-1.0, y, 1.9), (-.93, y, 2.05), (-.78, y, 2.12)], 8) + kurve([(.78, y, 2.12), (.93, y, 2.05), (1.0, y, 1.9), (1.0, y, .12)], 8), .036)
    for i in range(5):
        x, a = -.72 + .36 * i, -38 if i == 0 else 0
        dx, dz = 1.5 * math.sin(RAD(a)), 1.5 * math.cos(RAD(a))
        k = (x + dx, 0, 2.12 - dz); kugel(e if i == 0 else o, .178, k); zylinder(m, .03, .05, (k[0] - .19 * math.sin(RAD(a)), 0, k[2] + .19 * math.cos(RAD(a))), (0, -a, 0), f=.006)
        for y in (-.55, .55):
            rohr(m, [(x, y, 2.12), (k[0] - .2 * math.sin(RAD(a)), 0, k[2] + .2 * math.cos(RAD(a)))], .007)
    gruppe([ob for ob in bpy.context.scene.objects if ob.parent is None], dreh=(0, 0, 24))
    return dict(zoom=.98, hoehe=13, ziel=(-.1, 0, 1.05))


def rhythm():
    o, m, e = mats()
    def stumpf(u, ob, h, f, mat):
        E = [(sx * u / 2, sy * u / 2 * .82, 0) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(sx * ob / 2, sy * ob / 2 * .82, h) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        return netz(mat, E, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], f=f)
    k = stumpf(1.5, .55, 2.15, .05, o); k.location = (0, 0, .18)
    t = [k, quader(o, (1.72, 1.42, .16), (0, 0, .1), r=.04), quader(m, (1.74, 1.44, .025), (0, 0, .05), r=.008), drehkoerper(m, [(0, 0), (.09, 0), (.12, .06), (.08, .13), (0, .15)], (0, 0, 2.33))]
    n = 90 + math.degrees(math.atan2(.5 * .82 * (1.5 - .55), 2.15))  # Neigung der Vorderseite
    def vorn(z, y=0):  # Punkt auf der Vorderseite
        return -(1.5 - (1.5 - .55) * z / 2.15) * .41 - y
    w = 180 - n
    sk = [(-.3, .0), (.3, .0), (.17, 1.45), (-.17, 1.45)]
    t.append(platte(e, sk, .03, (0, vorn(.42, .012), .6), (w, 0, 0), f=.01))
    for i in range(9):
        t.append(quader(tinte(), (.2 if i % 2 else .3, .012, .014), (0, vorn(.62 + .135 * i, .034), .8 + .135 * i), r=.003))
    p = gruppe([zylinder(m, .02, 1.95, (0, 0, .92)), platte(m, [(-.13, -.12), (.13, -.12), (.19, .12), (-.19, .12)], .11, (0, -.01, 1.28), (90, 0, 0), f=.02)], (0, vorn(.3, .1), .45), (180 - n - 90, 0, 0))
    q = gruppe([p]); q.location = (0, 0, 0)
    d = gruppe([q]); t.append(d)
    # Pendel schwingt um den Fuß der Skala
    d.matrix_world = Matrix.Translation((0, 0, .5)) @ Matrix.Rotation(RAD(17), 4, 'Y') @ Matrix.Translation((0, 0, -.5))
    gruppe(t, dreh=(0, 0, 20))
    return dict(zoom=1.08, hoehe=12, ziel=(.05, 0, 1.22))


def knife():
    o, m, e = mats()
    t = [zylinder(o, 1.0, .42, dreh=(90, 0, 0), f=.05, n=128), ring(m, 1.0, .022, (0, -.16, 0), (90, 0, 0)), ring(m, 1.0, .022, (0, .16, 0), (90, 0, 0)), zylinder(e, .84, .03, (0, -.21, 0), (90, 0, 0), f=.01, n=128)]
    t += [ring(m, R, .011, (0, -.228, 0), (90, 0, 0)) for R in (.22, .43, .64)] + [zylinder(m, .08, .06, (0, -.22, 0), (90, 0, 0))]
    kl = [(-.075, 0), (.0, -.12), (.075, 0), (.075, .5), (-.075, .5)]
    for a in (20, 74, 128, 238, 318):
        w = [platte(m, kl, .035, (0, 0, .88), (90, 0, 0), f=.012), quader(m, (.3, .1, .06), (0, 0, 1.4), r=.02), zylinder(o, .062, .42, (0, 0, 1.63), f=.02), kugel(m, .075, (0, 0, 1.86))]
        t.append(gruppe(w, dreh=(0, a, 0)))
    gruppe(t, (0, 0, 1.62), (0, 0, 24))
    quader(o, (1.3, .8, .12), (0, 0, .06), (0, 0, 24), r=.04); zylinder(m, .06, .62, (.0, .12, .4)); quader(m, (1.32, .82, .02), (0, 0, .03), (0, 0, 24), r=.006)
    return dict(zoom=.88, hoehe=10, ziel=(0, 0, 1.52))


def cps():
    o, m, e = mats()
    t = [drehkoerper(m, [(0, -.36), (.86, -.36), (.95, -.28), (.95, .28), (.86, .36), (0, .36)], dreh=(90, 0, 0), f=.03), zylinder(o, .8, .06, (0, -.36, 0), (90, 0, 0), f=.02), ring(m, .8, .03, (0, -.37, 0), (90, 0, 0))]
    t += [quader(m, (1.2, .07, .47), (0, -.39, .1), r=.03), quader(o, (1.1, .07, .37), (0, -.405, .1), r=.02)]
    for i, z in enumerate('0098'):
        x = -.4 + .267 * i
        t += [quader(e, (.235, .07, .33), (x, -.42, .1), r=.025), text(tinte(), z, .32, (x, -.458, .095), (90, 0, 0), dicke=.012, f=.002)]
    t += [zylinder(m, .11, .22, (0, 0, 1.02)), zylinder(e, .17, .14, (0, 0, 1.19), f=.05), zylinder(o, .1, .14, (.98, 0, .3), (0, 72, 0)), zylinder(m, .16, .1, (1.09, 0, .335), (0, 72, 0), f=.02)]
    t += [text(m, 'KLICKS', .13, (0, -.4, -.4), (90, 0, 0), dicke=.012, f=.002)]
    gruppe(t, (0, 0, 1.12), (-8, 0, 24))
    drehkoerper(o, [(0, 0), (.62, 0), (.64, .05), (.5, .15), (.3, .2), (0, .2)], f=.02); ring(m, .635, .018, (0, 0, .04))
    return dict(zoom=1.16, hoehe=13, ziel=(0, 0, 1.12))


def aim():
    o, m, e = mats()
    t = [drehkoerper(o, [(.92, -.12), (1.1, -.12), (1.14, -.08), (1.14, .08), (1.1, .12), (.92, .12), (.89, .08), (.89, -.08), (.92, -.12)], dreh=(90, 0, 0)), ring(m, 1.145, .02, dreh=(90, 0, 0)), ring(m, .895, .016, (0, -.08, 0), (90, 0, 0))]
    for a in range(0, 360, 90):
        t.append(gruppe([zylinder(m, .02, .54, (0, 0, .63)), zylinder(m, .045, .3, (0, 0, 1.02))], dreh=(0, a, 0)))
    t += [ring(m, .36, .02, dreh=(90, 0, 0)), kugel(e, .23)]
    gruppe(t, (0, 0, 1.55), (0, 0, 24))
    zylinder(m, .05, .34, (0, 0, .28)); drehkoerper(o, [(0, 0), (.6, 0), (.62, .05), (.48, .13), (.12, .19), (0, .2)], f=.02); ring(m, .615, .018, (0, 0, .045))
    return dict(zoom=1.0, hoehe=11, ziel=(0, 0, 1.36))


def stopwatch():
    o, m, e = mats()
    ti = tinte()
    t = [drehkoerper(o, [(0, -.2), (.95, -.2), (1.08, -.1), (1.08, .1), (.95, .2), (0, .2)], dreh=(90, 0, 0), f=.03), drehkoerper(m, [(.88, .16), (1.0, .16), (1.0, .23), (.93, .26), (.88, .22), (.88, .16)], dreh=(90, 0, 0)), zylinder(e, .89, .04, (0, -.2, 0), (90, 0, 0), f=0, n=128)]
    for i in range(60):
        l = .13 if i % 5 == 0 else .055
        t.append(gruppe([quader(ti, (.024 if i % 5 == 0 else .01, .01, l), (0, -.224, .84 - l / 2), r=.002)], dreh=(0, 6 * i, 0)))
    for s, a in (('15', 90), ('30', 180), ('45', 270), ('60', 0)):
        t.append(text(ti, s, .2, (.6 * math.sin(RAD(a)), -.224, .6 * math.cos(RAD(a))), (90, 0, 0), dicke=.008, f=0))
    t += [gruppe([platte(m, [(-.02, -.2), (.02, -.2), (.007, .74), (-.007, .74)], .02, (0, -.25, 0), (90, 0, 0), f=.004)], dreh=(0, 292, 0)), zylinder(m, .055, .06, (0, -.25, 0), (90, 0, 0))]
    t += [zylinder(m, .11, .2, (0, 0, 1.14)), zylinder(m, .19, .17, (0, 0, 1.3), f=.03), ring(m, .3, .032, (0, 0, 1.42), (90, 0, 0))]
    for a in (-42, 42):
        t.append(gruppe([zylinder(m, .06, .16, (0, 0, 1.13)), zylinder(o, .1, .1, (0, 0, 1.24), f=.025)], dreh=(0, a, 0)))
    gruppe(t, (0, 0, 1.2), (-10, 0, 24))
    quader(m, (.8, .5, .13), (0, 0, .065), (0, 0, 24), r=.03)
    return dict(zoom=1.0, hoehe=12, ziel=(0, 0, 1.38))


def maze():
    import random
    o, m, e = mats()
    n, r = 7, random.Random(11); wand = {(x, y, d) for x in range(n) for y in range(n) for d in 'RU'}; besucht, st = {(0, 0)}, [(0, 0)]
    while st:
        x, y = st[-1]
        nb = [(a, b) for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)) if 0 <= a < n and 0 <= b < n and (a, b) not in besucht]
        if not nb:
            st.pop(); continue
        a, b = r.choice(nb); besucht.add((a, b)); st.append((a, b))
        wand.discard((min(x, a), min(y, b), 'R' if a != x else 'U'))
    c, h = .36, n * .18
    t = [quader(o, (2 * h + .3, 2 * h + .3, .2), r=.05), quader(m, (2 * h + .32, 2 * h + .32, .03), (0, 0, -.05), r=.008)]
    mauer = lambda x, y, lx, ly: t.append(quader(m, (lx, ly, .2), (x, y, .18), r=.014, stufen=3))
    for x, y, d in wand:
        if d == 'R' and x < n - 1: mauer(-h + c * (x + 1), -h + c * (y + .5), .055, c + .055)
        if d == 'U' and y < n - 1: mauer(-h + c * (x + .5), -h + c * (y + 1), c + .055, .055)
    mauer(-h, 0, .055, 2 * h + .055); mauer(h, 0, .055, 2 * h + .055); mauer(-c / 2, h, 2 * h - c, .055); mauer(c / 2, -h, 2 * h - c, .055)
    t.append(kugel(e, .125, (-h + c * 3.5, -h + c * 2.5, .225)))
    gruppe(t, (0, 0, 1.12), (42, 0, 24)); quader(m, (1.5, .3, .1), (.12, -.62, .05), (0, 0, 24), r=.03); quader(o, (1.3, .2, 1.1), (-.2, .45, .5), (-26, 0, 24), r=.05)
    return dict(zoom=1.0, hoehe=20, ziel=(0, 0, 1.02))


def lunar():
    import random
    o, m, e = mats()
    r = random.Random(4); R = 1.75
    n, E, F = 160, [], []
    kr = [(RAD(r.uniform(0, 360)), RAD(r.uniform(4, 56)), r.uniform(.12, .34)) for _ in range(26)]
    kr = [(Vector((math.sin(p) * math.cos(a), math.sin(p) * math.sin(a), math.cos(p))), g) for a, p, g in kr]
    for i in range(n + 1):
        for j in range(n):
            p, a = RAD(62) * i / n, 2 * math.pi * j / n
            v = Vector((math.sin(p) * math.cos(a), math.sin(p) * math.sin(a), math.cos(p))); d = 0
            for k, g in kr:
                q = (v - k).length / (g / R)
                if q < 1.35: d += g * (.2 * (q * q - 1) if q < 1 else .055 * math.sin((q - 1) / .35 * math.pi))
            E.append(v * (R + d))
    F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(n) for j in range(n)]
    netz(e, E, F, (0, 0, -.92)); ring(m, 1.56, .035, (0, 0, .03)); zylinder(o, 1.62, .06, (0, 0, .03), n=160)
    t = [drehkoerper(o, [(0, 0), (.42, 0), (.5, .08), (.5, .3), (.42, .38), (0, .38)], n=8, f=.02), drehkoerper(m, [(0, .38), (.33, .38), (.4, .52), (.36, .74), (.2, .86), (0, .88)], n=8, f=.02), ring(m, .5, .02, (0, 0, .19), n=8), drehkoerper(m, [(.1, .02), (.24, -.2), (.22, -.2), (.08, .0)]), kugel(e, .13, (0, -.33, .62), (1, .5, 1)), zylinder(m, .012, .4, (.12, .1, 1.04)), kugel(m, .035, (.12, .1, 1.25))]
    for a in (45, 135, 225, 315):
        c, s = math.cos(RAD(a)), math.sin(RAD(a))
        t += [rohr(m, [(.42 * c, .42 * s, .3), (.86 * c, .86 * s, -.42)], .026), rohr(m, [(.4 * c, .4 * s, .02), (.76 * c, .76 * s, -.26)], .016), zylinder(m, .13, .04, (.88 * c, .88 * s, -.44), f=.012)]
    gruppe(t, (0, -.05, 1.42), (0, 5, 14), .92)
    return dict(zoom=1.02, hoehe=13, ziel=(0, 0, 1.12))


def darts():
    o, m, e = mats()
    t = [zylinder(o, 1.2, .2, dreh=(90, 0, 0), f=.04, n=160), ring(m, 1.2, .025, (0, -.02, 0), (90, 0, 0))]
    def sektor(k, r0, r1, a0, a1, y=-.105):
        u = [(r1 * math.cos(RAD(a0 + (a1 - a0) * i / 8)), r1 * math.sin(RAD(a0 + (a1 - a0) * i / 8))) for i in range(9)] + [(r0 * math.cos(RAD(a1 - (a1 - a0) * i / 8)), r0 * math.sin(RAD(a1 - (a1 - a0) * i / 8))) for i in range(9)]
        return platte(k, u, .024, (0, y, 0), (90, 0, 0), f=.004)
    rot = email('rot')
    for i in range(20):
        a = 18 * i - 9; hell = i % 2
        t += [sektor(e if hell else o, .17, .62, a, a + 18), sektor(e if hell else o, .7, .97, a, a + 18), sektor(rot if hell else m, .62, .7, a, a + 18), sektor(rot if hell else m, .97, 1.05, a, a + 18)]
    for R in (.17, .62, .7, .97, 1.05):
        t.append(ring(m, R, .007, (0, -.12, 0), (90, 0, 0)))
    t += [zylinder(m, .165, .03, (0, -.105, 0), (90, 0, 0), f=.004), zylinder(rot, .08, .03, (0, -.115, 0), (90, 0, 0), f=.004)]
    def pfeil(x, z, dr):
        w = [zylinder(m, .012, .3, (0, 0, .13), r2=.018, f=0), drehkoerper(m, [(.02, .26), (.055, .32), (.06, .62), (.035, .7), (.02, .72)]), zylinder(o, .02, .34, (0, 0, .88), f=0)]
        fl = [(0, 0), (.15, .12), (.15, .32), (0, .38)]
        w += [platte(e, fl, .012, (0, 0, .98), (90, 0, 45 + 90 * i), f=.002) for i in range(4)]
        return gruppe(w, (x, -.13, z), dr)
    t += [pfeil(.03, .02, (82, 0, 6)), pfeil(-.42, .5, (86, 0, -8)), pfeil(.5, -.3, (78, 0, 10))]
    gruppe(t, (0, .15, 1.3), (-6, 0, 28)); quader(o, (1.1, .55, .14), (0, .15, .07), (0, 0, 28), r=.04); quader(m, (1.12, .57, .022), (0, .15, .035), (0, 0, 28), r=.006)
    return dict(zoom=1.0, hoehe=12, ziel=(0, 0, 1.24))


def stroop():
    o, m, e = mats()
    g = email('gruen'); f = '/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf'
    t = [text(g, b, 1.85, (x, 0, .75), (90, 0, dr), dicke=.36, f=.03, schrift=f) for b, x, dr in (('R', -1.02, 6), ('O', .02, 0), ('T', 1.05, -6))]
    t += [quader(o, (3.1, .8, .14), (0, 0, .07), r=.05), quader(m, (3.12, .82, .025), (0, 0, .035), r=.008)]
    gruppe(t, dreh=(0, 0, 18))
    return dict(zoom=1.02, hoehe=13, ziel=(0, 0, .74))


def quiz():
    o, m, e = mats()
    t = [platte(o, rundeck(2.36, 2.36, .16), .16, f=.04), platte(m, rundeck(2.39, 2.39, .17), .03, (0, 0, -.02), f=.008)]
    for i, b in enumerate('ABCD'):
        x, y, an = -.55 + 1.1 * (i % 2), .55 - 1.1 * (i // 2), i == 2
        t += [platte(e if an else o, rundeck(.98, .98, .13), .2, (x, y, .16 + (.12 if an else 0)), f=.05), text(tinte() if an else m, b, .7, (x, y - .01, .262 + (.12 if an else 0)), dicke=.02, f=.004)]
        if not an:
            t.append(rohr(m, [(p, q, .262) for p, q in [(x + a, y + c) for a, c in rundeck(.82, .82, .09)]], .008, zu=True))
    gruppe(t, (0, .1, 1.2), (72, 0, 24)); quader(m, (1.4, .5, .12), (0, 0, .06), (0, 0, 24), r=.03)
    return dict(zoom=1.08, hoehe=14, ziel=(0, 0, 1.12))


def countdots():
    import random
    o, m, e = mats()
    r = random.Random(8); t = [platte(e, rundeck(2.5, 1.9, .2), .16, f=.04), platte(m, rundeck(2.53, 1.93, .21), .03, (0, 0, -.03), f=.008)]
    p = []
    while len(p) < 13:
        q = (r.uniform(-1.02, 1.02), r.uniform(-.72, .72))
        if all((q[0] - a) ** 2 + (q[1] - b) ** 2 > .13 for a, b in p): p.append(q)
    t += [kugel(o, .115, (x, y, .08), (1, 1, .7)) for x, y in p]
    gl = glas(ior=1.18)
    l = [drehkoerper(gl, [(0, -.035)] + kurve([(.1, -.035), (.3, -.03), (.52, -.012)], 6) + kurve([(.52, .012), (.3, .03), (.1, .035)], 6) + [(0, .035)]), ring(m, .545, .045), zylinder(m, .04, .2, (.42, -.42, 0), (90, 0, 45)), zylinder(o, .07, .85, (.76, -.76, 0), (90, 0, 45), f=.03), zylinder(m, .075, .05, (.47, -.47, 0), (90, 0, 45))]
    t.append(gruppe(l, (.34, -.05, .52), (0, 0, 8)))
    gruppe(t, (0, 0, 1.0), (58, 0, 22)); quader(m, (1.3, .3, .12), (.1, -.35, .06), (0, 0, 22), r=.03); quader(o, (1.1, .2, .95), (-.12, .36, .44), (-22, 0, 22), r=.05)
    return dict(zoom=1.0, hoehe=16, ziel=(.05, 0, .92))


# ---------- Paket C ----------
def watersort():
    o, m, e = mats()
    gl, g = glas(ior=1.12), email('smaragd')
    t = [quader(o, (2.6, .8, .16), (0, 0, .08), r=.05), quader(m, (2.62, .82, .025), (0, 0, .035), r=.008), quader(o, (2.3, .62, .07), (0, 0, 1.42), r=.03)]
    abziehen(t[2], *[zylinder(None, .315, .4, (x, 0, 1.42), f=0) for x in (-.76, 0, .76)])
    t += [ring(m, .32, .02, (x, 0, 1.46)) for x in (-.76, 0, .76)] + [zylinder(m, .035, 1.3, (x, y, .78)) for x in (-1.08, 1.08) for y in (-.24, .24)]
    for x, lagen in ((-.76, (g, e, g)), (0, (m, m, m)), (.76, (e, g))):
        u, R = .22, .27
        aussen = kurve([(0, 0), (R * .55, .05), (R * .93, .17), (R, .3)], 6) + [(R, 1.85), (R + .045, 1.9), (R + .02, 1.93)]
        t.append(drehkoerper(gl, aussen + [(R - .03, 1.9), (R - .035, .31)] + kurve([(R - .035, .3), (R * .82, .19), (R * .48, .08), (0, .035)], 6)[1:], (x, 0, u)))
        r = R - .045; z = .32
        t.append(drehkoerper(lagen[0], kurve([(0, .05), (r * .55, .1), (r * .93, .2), (r, .32)], 6) + [(r, .62), (0, .62)], (x, 0, u))); z = .62
        for k in lagen[1:]:
            t.append(drehkoerper(k, [(0, z + .004), (r, z + .004), (r, z + .4), (0, z + .4)], (x, 0, u))); z += .4
    gruppe(t, dreh=(0, 0, 20))
    return dict(zoom=1.02, hoehe=13, ziel=(0, 0, 1.08))


def flood():
    o, m, e = mats()
    b = email('blau'); n, c = 6, .37; h = c * (n - 1) / 2
    plan = ['BBBOMO', 'BBBBOE', 'OBBBBO', 'MOBBEO', 'OEOBOM', 'OOMOEO']
    t = [platte(o, rundeck(2.5, 2.5, .12), .18, f=.05), platte(m, rundeck(2.53, 2.53, .13), .03, (0, 0, -.03), f=.008)]
    for y, z in enumerate(plan):
        for x, k in enumerate(z):
            hoch = k == 'B'
            t.append(platte(dict(B=b, O=o, M=m, E=e)[k], rundeck(c - .03, c - .03, .05), .14, (-h + c * x, h - c * y, .13 + (.05 if hoch else 0)), f=.03))
    gruppe(t, (0, 0, 1.13), (50, 0, 24)); quader(m, (1.5, .3, .1), (.1, -.62, .05), (0, 0, 24), r=.03); quader(o, (1.3, .2, 1.1), (-.2, .4, .5), (-24, 0, 24), r=.05)
    return dict(zoom=1.04, hoehe=18, ziel=(0, 0, 1.04))


def arrows():
    o, m, e = mats()
    pf = lambda l: [(-l, -.17), (l - .3, -.17), (l - .3, -.34), (l + .08, 0), (l - .3, .34), (l - .3, .17), (-l, .17), (-l + .15, 0)]
    innen = [(-.82, -.125), (.665, -.125), (.665, -.24), (.933, 0), (.665, .24), (.665, .125), (-.82, .125), (-.71, 0)]
    drehkoerper(o, [(0, 0), (.62, 0), (.64, .05), (.5, .14), (.16, .2), (0, .2)], f=.02); ring(m, .635, .018, (0, 0, .045))
    zylinder(m, .06, 2.45, (0, 0, 1.35)); drehkoerper(m, kurve([(0, 0), (.1, .03), (.12, .12), (.07, .2), (0, .24)], 6), (0, 0, 2.55))
    for k, z, dr in ((e, 2.18, 8), (m, 1.56, 196), (o, .94, -14)):
        gruppe([platte(k, pf(.92), .15, (.12, -.13, 0), (90, 0, 0), f=.035)] + ([rohr(m, [(.12 + x, -.207, y) for x, y in innen], .012, zu=True)] if k is o else []) + [ring(m, .075, .03, (0, 0, .2)), ring(m, .075, .03, (0, 0, -.2))], (0, 0, z), (0, 0, dr))
    return dict(zoom=.98, hoehe=10, ziel=(0, 0, 1.36))


def chain():
    o, m, e = mats()
    pt = kurve([(-1.35, .55, 0), (-.75, .75, 0), (-.1, .42, 0), (.3, -.05, 0), (.85, -.3, 0), (1.42, -.05, 0)], 40)
    L = [0]
    for a, b in zip(pt, pt[1:]):
        L.append(L[-1] + (Vector(b) - Vector(a)).length)
    n = 11
    for i in range(n):
        s = L[-1] * i / (n - 1); j = min(range(len(L)), key=lambda q: abs(L[q] - s)); p, q = Vector(pt[max(j - 1, 0)]), Vector(pt[min(j + 1, len(pt) - 1)])
        r = math.degrees(math.atan2(q.y - p.y, q.x - p.x)); w = [66, 60, 52, 40, 24, 8][i] if i < 6 else 0
        k = e if i in (0, 4, 8) else m if i in (2, 6, 10) else o
        hh, d = .86, .13
        g = gruppe([quader(k, (d, .46, hh), (-d / 2, 0, hh / 2), r=.035)] + ([quader(m, (d + .006, .34, .014), (-d / 2, 0, hh / 2), r=.003)] if k is not m else []), (0, 0, 0), (0, w, 0))
        gruppe([g], (pt[j][0], pt[j][1], 0), (0, 0, r))
    kugel(m, .16, (-1.62, .3, .16))
    return dict(zoom=1.12, hoehe=27, ziel=(-.05, .12, .36))


def pump():
    o, m, e = mats()
    quader(o, (1.0, .7, .12), (-.8, 0, .06), r=.04); quader(m, (1.02, .72, .022), (-.8, 0, .03), r=.006)
    zylinder(m, .19, 1.2, (-.8, 0, .72)); ring(o, .195, .035, (-.8, 0, .2)); ring(o, .195, .035, (-.8, 0, 1.3)); zylinder(m, .2, .07, (-.8, 0, 1.33)); zylinder(m, .035, .75, (-.8, 0, 1.68))
    zylinder(e, .085, .8, (-.8, 0, 2.06), (0, 90, 16), f=.035); zylinder(m, .1, .12, (-.8, 0, 2.06), (0, 90, 16)); zylinder(m, .06, .12, (-.56, 0, .28), (0, 90, 0))
    rohr(o, kurve([(-.5, 0, .28), (-.2, -.25, .2), (.1, -.5, .07), (.45, -.52, .06), (.68, -.25, .1), (.72, 0, .34)], 14), .042)
    zylinder(m, .055, .12, (.72, .02, .4)); drehkoerper(o, [(.0, .42), (.03, .42), (.075, .47), (.05, .52), (0, .54)], (.72, .02, 0))
    drehkoerper(o, kurve([(0, .52), (.06, .56), (.3, .8), (.64, 1.22), (.76, 1.62), (.6, 2.02), (.3, 2.2), (0, 2.24)], 10), (.72, .02, 0))
    return dict(zoom=1.0, hoehe=11, ziel=(.02, 0, 1.12), licht=.95)


def tunnel():
    o, m, e = mats()
    for i in range(7):
        s = .86 ** i; y = -.5 + .62 * i
        u = rundeck(2.2, 2.2, .5, 14); v = rundeck(1.72, 1.72, .36, 14)
        gruppe([platte(o, u, .3, dreh=(90, 0, 0), f=.05, loecher=[v]), rohr(m, [(x * 1.0, -.155, z) for x, z in v], .02, zu=True)], (.16 * i + .012 * i * i, y, 1.16 + .0 * i), (0, 4 * i, 0), 1)
    kugel(e, .24, (.02, -.72, 1.0)); [kugel(m, .02 + .014 * (3 - i), (.1 + .1 * i, -.3 + .45 * i, 1.03 + .05 * i)) for i in range(4)]
    quader(m, (1.0, .32, .08), (0, -.5, .04), r=.02)
    return dict(zoom=.98, hoehe=10, ziel=(.12, 0, 1.14))


def popstar():
    o, m, e = mats()
    def st(k, R, ort, dr, d=.26):
        E = [(0, 0, d)] + [(x, y, 0) for x, y in stern(R, R * .47)] + [(0, 0, -d)]
        F = [(0, 1 + i, 1 + (i + 1) % 10) for i in range(10)] + [(11, 1 + (i + 1) % 10, 1 + i) for i in range(10)]
        return gruppe([netz(k, E, F, f=.028)], ort, dr)
    st(m, .98, (-.18, .25, 1.26), (84, 8, 20), .3); st(e, .58, (.98, -.08, 1.02), (82, -16, -14), .2); st(o, .5, (-1.08, -.3, .66), (82, 20, 26), .17); st(o, .36, (.86, .2, 2.1), (84, 14, 10), .13); st(e, .27, (-1.05, .1, 2.0), (84, -10, 20), .1)
    drehkoerper(o, [(0, 0), (1.3, 0), (1.34, .05), (1.2, .12), (0, .12)], f=.02); ring(m, 1.335, .018, (0, 0, .045))
    for x, y, z in ((-.18, .25, .62), (.98, -.08, .78), (-1.08, -.3, .4), (.86, .2, 1.95), (-1.05, .1, 1.86)):
        zylinder(m, .016, z - .1, (x, y, (z + .1) / 2), f=0)
    return dict(zoom=1.0, hoehe=11, ziel=(0, 0, 1.18))


def estimate():
    o, m, e = mats()
    ti = tinte(); L, w = 1.22, .3
    def glied(ort, r, z):
        t = [platte(e, rundeck(L, w, .14), .07, f=.02)] + [zylinder(m, .075, .1, (s * (L / 2 - .15), 0, 0), f=.012) for s in (-1, 1)]
        for i in range(17):
            l = .13 if i % 4 == 0 else .07
            t.append(quader(ti, (.012, l, .006), (-.36 + .045 * i, w / 2 - .02 - l / 2, .036), r=.001))
        gruppe(t, (ort[0], ort[1], z), (0, 0, r))
    p, r = Vector((-1.42, -.52)), [58, -58, 58, -58, 58]
    ob_vor = set(bpy.context.scene.objects)
    for i, a in enumerate(r):
        d = Vector((math.cos(RAD(a)), math.sin(RAD(a)))) * (L - .3)
        c = p + d / 2; glied((c.x, c.y), a, .06 + .075 * (i % 2)); p = p + d
    gruppe([x for x in bpy.context.scene.objects if x not in ob_vor and x.parent is None], (.2, 0, 1.06), (76, 0, 22), 1.02)
    quader(o, (3.0, .62, .16), (0, 0, .08), (0, 0, 22), r=.05); quader(m, (3.02, .64, .025), (0, 0, .035), (0, 0, 22), r=.008)
    return dict(zoom=1.02, hoehe=14, ziel=(0, 0, .9))


def colormix():
    o, m, e = mats()
    u = [p[:2] for p in kurve([(-1.35, .1, 0), (-1.0, .82, 0), (0, 1.05, 0), (1.05, .8, 0), (1.42, .05, 0), (1.05, -.7, 0), (.35, -.92, 0), (.12, -.52, 0), (-.3, -.42, 0), (-.62, -.72, 0), (-1.08, -.6, 0)], 10, True)]
    t = [platte(e, u, .13, f=.045, loecher=[kreis(.17, -.82, -.2)]), ring(m, .172, .02, (-.82, -.2, .065))]
    def farbe(k, x, y, s):
        t.append(gruppe([kugel(k, .2, dehn=(1, 1, .5)), kugel(k, .1, (.09, .05, .08), (1, 1, .7))], (x, y, .08), (0, 0, x * 70), s))
    farbe(email('blau'), -.82, .42, 1.05); farbe(email('bernstein'), -.12, .66, 1.05); farbe(o, .55, .56, .95); farbe(m, 1.0, .1, .85); farbe(email('gruen'), .42, -.08, 1.45)
    p = [drehkoerper(o, kurve([(0, -1.0), (.03, -.96), (.055, -.5), (.05, .1), (.06, .35)], 6)), drehkoerper(m, [(.06, .35), (.075, .37), (.085, .62), (.075, .66), (0, .66)]), drehkoerper(email('gruen'), kurve([(.07, .66), (.105, .78), (.07, .95), (0, 1.1)], 7))]
    t.append(gruppe(p, (.72, -.42, .3), (78, 0, 42)))
    gruppe(t, (0, 0, 1.0), (54, 0, 14)); quader(m, (1.4, .3, .12), (.05, -.42, .06), (0, 0, 14), r=.03); quader(o, (1.2, .2, 1.0), (-.08, .4, .46), (-24, 0, 14), r=.05)
    return dict(zoom=1.04, hoehe=17, ziel=(0, 0, .92))


def blitz():
    o, m, e = mats()
    b = [(.16, 1.0), (-.46, -.12), (-.06, -.12), (-.24, -1.0), (.48, .2), (.06, .2), (.42, 1.0)]
    platte(m, b, .26, (0, .12, 1.46), (90, 0, 14), f=.045)
    for x, k in ((-1.02, e), (1.02, o)):
        t = [drehkoerper(o, [(0, 0), (.6, 0), (.64, .05), (.64, .2), (.56, .27), (0, .27)], f=.025), ring(m, .638, .018, (0, 0, .12)), ring(m, .47, .035, (0, 0, .28)), drehkoerper(k, kurve([(.45, .26), (.44, .42), (.33, .57), (.16, .64), (0, .65)], 8))]
        gruppe(t, (x, -.12, 0), (0, 0, 0))
    drehkoerper(o, [(0, 0), (.34, 0), (.35, .04), (.25, .12), (0, .14)], (0, .12, 0), f=.015); zylinder(m, .035, .45, (-.2, .12, .34), (0, -4, 0), f=0)
    return dict(zoom=.98, hoehe=14, ziel=(0, 0, 1.1))


def quizroyale():
    o, m, e = mats()
    n, R, H = 160, .82, .5
    def h(a):
        x = (a * 6 / (2 * math.pi)) % 1; return .32 + .72 * (1 - abs(2 * x - 1)) ** 1.15
    E, F = [], []
    for i in range(n):
        a = 2 * math.pi * i / n; z = h(a + .0)
        for r, q in ((R, 0), (R + .05 + .16 * (z - .3), z), (R - .05 + .16 * (z - .3), z), (R - .06, 0)):
            E.append((r * math.cos(a), r * math.sin(a), q))
    for i in range(n):
        j = (i + 1) % n
        F += [(4 * i + k, 4 * j + k, 4 * j + (k + 1) % 4, 4 * i + (k + 1) % 4) for k in range(4)]
    t = [netz(m, E, F), drehkoerper(m, [(R - .07, -.02), (R + .05, -.02), (R + .08, .03), (R + .08, .17), (R + .05, .22), (R - .07, .22), (R - .07, -.02)])]
    for i in range(6):
        a = math.pi * 2 * (i + .5) / 6; z = 1.04; r = R + .16 * (z - .3) + .0
        t += [kugel(e, .095, (r * math.cos(a), r * math.sin(a), z + .08)), kugel(email('rot') if i % 2 else o, .085, ((R + .07) * math.cos(a), (R + .07) * math.sin(a), .1), (1, 1, .85)), kugel(e, .04, ((R + .08) * math.cos(a + .52), (R + .08) * math.sin(a + .52), .1))]
    kissen = kugel(o, 1.0, (0, 0, .62), (1.22, 1.22, .3)); kissen.data.shade_smooth()
    drehkoerper(o, [(0, 0), (1.05, 0), (1.12, .06), (1.12, .22), (1.0, .3), (0, .3)], f=.03); ring(m, 1.115, .02, (0, 0, .14)); ring(m, 1.22, .022, (0, 0, .62))
    gruppe(t, (0, 0, .92), (-7, 5, 12))
    return dict(zoom=1.02, hoehe=15, ziel=(0, 0, 1.02))


def kritzel():
    o, m, e = mats()
    t = [platte(o, rundeck(2.3, 1.8, .1), .12, (0, 0, -.09), f=.03), platte(m, rundeck(2.33, 1.83, .11), .02, (0, 0, -.1), f=.005), platte(e, rundeck(2.14, 1.64, .06), .06, f=.012), platte(e, rundeck(2.14, 1.64, .06), .03, (.015, .02, .04), (0, 0, 1.2), f=.008)]
    linie = kurve([(-.9, -.35, 0), (-.72, .42, 0), (-.5, -.28, 0), (-.28, .45, 0), (-.05, -.3, 0), (.12, .25, 0), (.34, .42, 0), (.48, .1, 0), (.24, -.05, 0), (.2, .28, 0), (.55, .3, 0), (.72, -.1, 0)], 14)
    t.append(rohr(tinte(), [(x, y, .062) for x, y, _ in linie], .026))
    st = [drehkoerper(o, [(.0, 0), (.022, .05)], f=0), drehkoerper(e, [(.022, .05), (.105, .32)], n=6), drehkoerper(o, [(.105, .32), (.105, 1.62)], n=6, f=.0), drehkoerper(m, [(.11, 1.6), (.118, 1.62), (.118, 1.82), (.11, 1.84)]), drehkoerper(e, kurve([(.1, 1.84), (.1, 1.94), (.06, 2.0), (0, 2.01)], 5))]
    t.append(gruppe(st, (.72, -.1, .07), (-28, 42, 0)))
    gruppe(t, (-.14, 0, .92), (42, 0, 20)); quader(m, (1.4, .3, .1), (-.02, -.55, .05), (0, 0, 20), r=.03); quader(o, (1.2, .2, .9), (-.25, .35, .42), (-24, 0, 20), r=.05)
    return dict(zoom=1.04, hoehe=18, ziel=(.05, 0, 1.0))


def meme():
    o, m, e = mats()
    B, H = 2.2, 1.7
    t = [platte(m, rundeck(B, H, .06), .16, f=.035, loecher=[rundeck(B - .3, H - .3, .03)]), platte(o, rundeck(B - .26, H - .26, .02), .05, (0, 0, -.02), f=.01)]
    berg = [(-.95, -.7), (.95, -.7), (.95, -.35), (.62, -.02), (.42, -.2), (.02, .3), (-.42, -.22), (-.62, -.04), (-.95, -.4)]
    t += [platte(m, berg, .05, (0, 0, .03), f=.012), kugel(e, .17, (-.52, .4, .03), (1, 1, .3))]
    gruppe(t, (-.12, .1, .95), (80, 0, 18))
    bl = rundeck(1.25, .72, .3, 12); i = 33  # Sprechblase mit Zipfel unten links
    bl = bl[:i] + [(-.42, -.36), (-.62, -.72), (-.12, -.36)] + bl[i:]
    sp = [platte(e, bl, .14, f=.04)] + [zylinder(tinte(), .075, .03, (x, .0, .072), f=.006) for x in (-.3, 0, .3)]
    gruppe(sp, (.72, -.32, 1.72), (84, -4, 10))
    quader(o, (2.2, .75, .14), (0, 0, .07), (0, 0, 18), r=.045); quader(m, (2.22, .77, .022), (0, 0, .035), (0, 0, 18), r=.006)
    return dict(zoom=1.0, hoehe=12, ziel=(.05, 0, 1.08))


def schlund():
    import random
    o, m, e = mats()
    r = random.Random(5); R = .78
    t = [platte(o, rundeck(2.9, 2.9, .2), .3, (0, 0, .15), f=.06, loecher=[kreis(R)]), platte(m, rundeck(2.93, 2.93, .21), .03, (0, 0, .06), f=.008), drehkoerper(m, [(R - .01, .1), (R + .07, .305), (R + .05, .33), (R - .02, .32), (R - .05, .28), (R - .01, .1)])]
    t += [ring(m, R - .05, .016, (0, 0, .2)), ring(m, R - .13, .012, (0, 0, .1))]
    def haus(x, y, b, h, k, dr=(0, 0, 0), z=.3):
        w = [quader(k, (b, b, h), (0, 0, h / 2), r=.015), quader(m if k is not m else e, (b * 1.06, b * 1.06, .035), (0, 0, h), r=.008)]
        n = max(2, int(h / .13))
        for i in range(n):
            for s in (-1, 1):
                w += [quader(m if k is o else tinte(), (b * .22, b * 1.012, h / n * .45), (s * b * .24, 0, h * (i + .5) / n), r=0.002), quader(m if k is o else tinte(), (b * 1.012, b * .22, h / n * .45), (0, s * b * .24, h * (i + .5) / n), r=0.002)]
        t.append(gruppe(w, (x, y, z), dr))
    for x, y, b, h, k in ((-1.12, .95, .36, 1.05, o), (-.6, 1.18, .34, .72, e), (.0, 1.15, .4, 1.35, e), (.6, 1.12, .34, .9, o), (1.12, .8, .38, .62, m), (1.18, .1, .32, .5, e), (-1.2, .3, .32, .55, m), (1.15, -.6, .3, .36, o), (-1.18, -.45, .3, .34, e)):
        haus(x, y, b, h, k)
    haus(.38, .42, .32, .8, e, (34, 22, 20), .2); haus(-.46, .1, .28, .55, m, (10, 42, 12), .16)
    gruppe(t, dreh=(0, 0, 20))
    return dict(zoom=.94, hoehe=32, ziel=(0, 0, .42))


def rudelnacht():
    o, m, e = mats()
    zylinder(e, 1.08, .14, (.12, .5, 1.42), (90, 0, 0), f=.05, n=160); ring(m, 1.085, .025, (.12, .5, 1.42), (90, 0, 0))
    for x, z, s in ((.55, .5, .17), (-.35, .62, .11), (.35, -.25, .13), (.75, .05, .08)):
        drehkoerper(e, [(s, 0), (s + .03, .02), (s + .055, 0)], (.12 + x, .43, 1.42 + z), (90, 0, 0))
    # Heulender Wolf im Profil, Schnauze nach oben rechts
    w = [(-.86, 0), (-.84, .2), (-.74, .5), (-.6, .78), (-.42, 1.0), (-.3, 1.2), (-.28, 1.36), (-.4, 1.52), (-.2, 1.5), (-.06, 1.56), (.12, 1.74), (.3, 1.93), (.39, 1.94), (.36, 1.82), (.25, 1.66), (.36, 1.7), (.42, 1.66), (.3, 1.5), (.2, 1.34), (.2, 1.16), (.26, .95), (.24, .7), (.2, .42), (.23, .12), (.34, .06), (.35, 0), (.08, 0), (.05, .32), (-.06, .46), (-.16, .3), (-.12, .1), (.0, .06), (0, 0)]
    platte(o, w, .3, (-.06, -.1, .34), (90, 0, 0), f=.045)
    sw = [p[:2] for p in kurve([(-.8, .1, 0), (-1.02, .06, 0), (-1.26, .2, 0), (-1.34, .42, 0), (-1.16, .34, 0), (-.96, .3, 0), (-.8, .3, 0)], 7, True)]
    platte(o, sw, .2, (-.06, -.1, .3), (90, 0, 0), f=.05)
    drehkoerper(o, kurve([(1.62, 0), (1.55, .14), (1.2, .28), (.6, .36), (0, .38)], 8), n=160); ring(m, 1.62, .025, (0, 0, .02))
    for x, y, h in ((1.02, -.05, .95), (1.32, .22, .7), (-1.22, .3, .85)):
        z = .2
        zylinder(m, .035, .3, (x, y, z))
        for i in range(3):
            s = 1 - .24 * i; drehkoerper(m, [(0, 0), (.27 * s * h, 0), (.25 * s * h, .03), (0, .5 * h * s)], (x, y, z + .1 + .27 * h * i), f=.008)
    return dict(zoom=.98, hoehe=9, ziel=(.02, 0, 1.24), licht=1.05)


# ---------- Paket D: Brettspiele und Mehrspieler (Dezember 2026) ----------
AUGEN = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(-1, -1), (1, -1), (-1, 1), (1, 1)], 5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}


def _wuerfel(k, auge, a, seiten, ort, dreh=(0, 0, 0)):
    """Würfel mit Kante a auf ort (Unterseite); seiten: Augen oben, vorn, rechts, links."""
    t, h, q = [quader(k, (a, a, a), r=a * .13)], a / 2, a * .265
    for n, (lage, dehn) in zip(seiten, ((lambda u, v: (u, v, h), (1, 1, .3)), (lambda u, v: (u, -h, v), (1, .3, 1)), (lambda u, v: (h, u, v), (.3, 1, 1)), (lambda u, v: (-h, u, v), (.3, 1, 1)))):
        t += [kugel(auge, a * (.13 if n == 1 else .095), lage(u * q, v * q), dehn, n=32) for u, v in AUGEN[n]]
    return gruppe(t, (ort[0], ort[1], ort[2] + h), dreh)


def _stein(k, r, h, ort=(0, 0, 0), dreh=(0, 0, 0)):
    """Gedrehter Spielstein mit Rille und Messingreif."""
    return gruppe([drehkoerper(k, [(0, 0), (r * .93, 0), (r, h * .14), (r, h * .86), (r * .93, h), (r * .78, h), (r * .74, h * .82), (r * .5, h * .82), (r * .46, h), (0, h)], f=.008), ring(M['m'], r * .62, h * .07, (0, 0, h * .84))], ort, dreh)


def dame():
    o, m, e = mats()
    t = [quader(o, (2.7, 2.7, .2), (0, 0, .1), r=.05), quader(m, (2.73, 2.73, .025), (0, 0, .06), r=.008), platte(m, rundeck(2.34, 2.34, .02), .02, (0, 0, .2), f=.004)]
    for x in range(4):
        for y in range(4):
            t.append(quader(e if (x + y) % 2 else o, (.56, .56, .05), (-.855 + .57 * x, -.855 + .57 * y, .21), r=.008))
    def feld(x, y): return (-.855 + .57 * x, -.855 + .57 * y)
    for x, y, k in ((3, 3, o), (1, 3, o), (3, 1, e), (0, 2, o)):
        t.append(_stein(k, .235, .15, (*feld(x, y), .235)))
    for i in range(2):
        t.append(_stein(e, .235, .15, (*feld(1, 1), .235 + .152 * i)))
    t.append(drehkoerper(m, [(0, 0), (.13, 0), (.15, .03), (.12, .06), (0, .06)], (*feld(1, 1), .53)))
    for i in range(5):
        a = RAD(72 * i); t += [drehkoerper(m, [(.045, 0), (.03, .1), (0, .17)], (feld(1, 1)[0] + .11 * math.cos(a), feld(1, 1)[1] + .11 * math.sin(a), .56)), kugel(e, .028, (feld(1, 1)[0] + .11 * math.cos(a), feld(1, 1)[1] + .11 * math.sin(a), .745), n=24)]
    gruppe(t, dreh=(0, 0, 24))
    return dict(zoom=1.0, hoehe=28, ziel=(0, 0, .3))


def muehle():
    o, m, e = mats()
    t = [quader(o, (2.5, 2.5, .18), r=.06), quader(m, (2.53, 2.53, .025), (0, 0, -.03), r=.008)]
    for s in (1.0, .68, .36):
        t.append(rohr(m, [(-s, -s, .095), (s, -s, .095), (s, s, .095), (-s, s, .095)], .014, zu=True))
    for x, y in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        t.append(rohr(m, [(x * .36, y * .36, .095), (x, y, .095)], .014))
    for s in (1.0, .68, .36):
        t += [kugel(m, .034, (x * s, y * s, .095), (1, 1, .6), n=24) for x in (-1, 0, 1) for y in (-1, 0, 1) if x or y]
    t += [_stein(e, .165, .13, (x, -1.0, .1)) for x in (-1.0, 0, 1.0)]
    t += [_stein(o, .165, .13, (x, y, .1)) for x, y in ((-.68, .68), (.68, 0), (0, .36), (1.0, 1.0))] + [_stein(e, .165, .13, (-.36, 0, .1))]
    gruppe(t, (0, .1, 1.05), (50, 0, 22))
    quader(m, (1.3, .24, .1), (.06, -.62, .05), (0, 0, 22), r=.03); quader(o, (1.1, .2, 1.0), (-.12, .42, .42), (-24, 0, 22), r=.05)
    return dict(zoom=1.0, hoehe=16, ziel=(0, 0, 1.0))


def _koenig(k, ort, dreh):
    m = M['m']
    p = kurve([(.5, 0), (.52, .1), (.47, .2), (.36, .27), (.3, .34)], 6) + kurve([(.3, .34), (.2, .62), (.165, 1.0), (.2, 1.28)], 8)[1:] + [(.33, 1.33), (.33, 1.39), (.22, 1.43)] + kurve([(.22, 1.43), (.29, 1.68), (.31, 1.78)], 5)[1:] + [(.24, 1.84), (0, 1.9)]
    return gruppe([drehkoerper(k, [(0, 0)] + p), ring(m, .505, .022, (0, 0, .1)), ring(m, .335, .02, (0, 0, 1.36)), ring(m, .31, .016, (0, 0, 1.78)), quader(m, (.07, .06, .3), (0, 0, 2.03), r=.015), quader(m, (.21, .06, .07), (0, 0, 2.06), r=.015)], ort, dreh)


def schachnet():
    o, m, e = mats()
    _koenig(o, (-.5, .42, 0), (0, 0, 14))
    _koenig(e, (1.24, -.42, .52), (0, -96.8, 12))
    return dict(zoom=1.02, hoehe=13, ziel=(.05, 0, 1.0))


def _figur(k, ort, s=1.0):
    return gruppe([drehkoerper(k, [(0, 0)] + kurve([(.3, 0), (.31, .06), (.26, .13), (.15, .42), (.1, .62)], 8) + [(.16, .66), (.16, .69), (0, .69)]), kugel(k, .185, (0, 0, .83)), ring(M['m'], .3, .018, (0, 0, .05)), ring(M['m'], .15, .014, (0, 0, .675))], ort, (0, 0, 0), s)


def heimlauf():
    o, m, e = mats()
    g = email('smaragd')
    t = [drehkoerper(o, [(0, 0), (1.5, 0), (1.56, .05), (1.56, .16), (1.5, .21), (0, .21)], f=.02, n=160), ring(m, 1.56, .018, (0, 0, .1))]
    for i in range(16):
        a = RAD(22.5 * i); t += [zylinder(e if i % 4 else m, .15, .035, (1.24 * math.cos(a), 1.24 * math.sin(a), .22), f=.01, n=48)]
    for i in range(1, 4):
        a = RAD(270); t.append(zylinder(g, .13, .035, ((1.24 - .33 * i) * math.cos(a), (1.24 - .33 * i) * math.sin(a), .22), f=.01, n=48))
    for i, k in ((12, g), (3, o), (6, e), (15, m)):
        a = RAD(22.5 * i); t.append(_figur(k, (1.24 * math.cos(a), 1.24 * math.sin(a), .235), 1.12 if k is g else .92))
    t.append(_wuerfel(e, tinte(), .4, (6, 5, 3, 2), (.12, .34, .21), (0, 0, 28)))
    gruppe(t, dreh=(0, 0, -24))
    return dict(zoom=.98, hoehe=24, ziel=(0, 0, .5))


def backgammon():
    o, m, e = mats()
    r = email('rot')
    t = [quader(o, (3.0, 2.3, .16), (0, 0, .08), r=.04), quader(m, (3.03, 2.33, .022), (0, 0, .05), r=.007)]
    for x, y, b, h in ((0, 1.08, 3.0, .14), (0, -1.08, 3.0, .14), (-1.43, 0, .14, 2.3), (1.43, 0, .14, 2.3)):
        t += [quader(o, (b, h, .3), (x, y, .2), r=.03)]
    t.append(platte(m, rundeck(2.72, 2.02, .01), .012, (0, 0, .155), f=.003, loecher=[rundeck(2.69, 1.99, .01)]))
    for i in range(6):
        x = -1.12 + .448 * i
        for s in (-1, 1):
            t.append(platte(r if (i + (s > 0)) % 2 else e, [(x - .19, s * .99), (x + .19, s * .99), (x, s * .16)][::s], .02, (0, 0, .168), f=.004))
    def saeule(i, s, n, k):
        t.extend(_stein(k, .2, .1, (-1.12 + .448 * i, s * (.77 - .41 * j), .18)) for j in range(n))
    saeule(0, 1, 3, o); saeule(3, 1, 2, e); saeule(5, -1, 2, o); saeule(1, -1, 3, e); saeule(4, 1, 1, o)
    t += [_wuerfel(e, tinte(), .27, (6, 4, 5, 2), (.32, -.1, .17), (0, 0, 20)), _wuerfel(e, tinte(), .27, (6, 5, 3, 4), (.75, .03, .17), (0, 0, -32))]
    gruppe(t, dreh=(0, 0, 20))
    return dict(zoom=.96, hoehe=34, ziel=(0, 0, .15))


def fuenf():
    o, m, e = mats()
    t = [quader(o, (2.7, 2.7, .22), r=.05), quader(m, (2.73, 2.73, .025), (0, 0, -.04), r=.008)]
    for i in range(6):
        p = -1.1 + .44 * i
        t += [quader(m, (2.24, .014, .012), (0, p, .112), r=.003), quader(m, (.014, 2.24, .012), (p, 0, .112), r=.003)]
    def st(k, x, y): t.append(kugel(k, .2, (-1.1 + .44 * x, -1.1 + .44 * y, .19), (1, 1, .48)))
    for i in range(5):
        st(e, i, i)
    for x, y in ((1, 0), (2, 1), (4, 2), (1, 3), (3, 4), (5, 5)):
        st(o, x, y); t.append(ring(m, .198, .008, (-1.1 + .44 * x, -1.1 + .44 * y, .19)))
    gruppe(t, (0, .1, 1.0), (44, 0, 20))
    quader(m, (1.3, .24, .1), (.06, -.72, .05), (0, 0, 20), r=.03); quader(o, (1.1, .2, .9), (-.12, .4, .38), (-30, 0, 20), r=.05)
    return dict(zoom=1.0, hoehe=18, ziel=(0, 0, .95))


def flotte():
    o, m, e = mats()
    b = email('nacht')
    t = [quader(b, (3.0, 2.0, .16), (0, 0, .08), r=.05), quader(m, (3.03, 2.03, .025), (0, 0, .04), r=.008)]
    for i in range(1, 7):
        t.append(quader(m, (.012, 2.0, .01), (-1.5 + 3.0 * i / 7, 0, .16), r=.002))
    for i in range(1, 5):
        t.append(quader(m, (3.0, .012, .01), (0, -1.0 + .4 * i, .16), r=.002))
    rumpf = [p[:2] for p in kurve([(-1.2, -.2, 0), (-1.28, 0, 0), (-1.2, .2, 0), (-.5, .27, 0), (.4, .25, 0), (.95, .13, 0), (1.32, 0, 0), (.95, -.13, 0), (.4, -.25, 0), (-.5, -.27, 0)], 8, True)]
    s = [platte(o, rumpf, .34, (0, 0, .3), f=.05), platte(m, [(x * 1.004, y * 1.012) for x, y in rumpf], .025, (0, 0, .34), f=.006), platte(e, [(x * .93, y * .84) for x, y in rumpf], .03, (0, 0, .48), f=.008)]
    s += [quader(e, (.62, .3, .22), (-.12, 0, .6), r=.03), quader(o, (.36, .24, .2), (-.06, 0, .8), r=.03), quader(m, (.37, .25, .05), (-.05, 0, .82), r=.01), zylinder(o, .09, .4, (-.4, 0, .86), (0, -8, 0), f=.01), ring(m, .092, .014, (-.42, 0, 1.0), (0, -8, 0)), zylinder(m, .014, .62, (.02, 0, 1.18), f=0), quader(m, (.02, .3, .02), (.02, 0, 1.3), r=.004)]
    for x, w in ((.5, 1), (.82, 1), (-.82, -1)):
        s += [zylinder(m, .13, .06, (x, 0, .52), f=.01), drehkoerper(o, [(0, 0), (.13, 0), (.12, .09), (.07, .13), (0, .13)], (x, 0, .55))] + [zylinder(m, .017, .3, (x + .2 * w, y, .62), (0, 86 * w, 0), f=0) for y in (-.045, .045)]
    t.append(gruppe(s, (-.05, .05, .03), (0, 0, 8), 1.02))
    for x, y, k in ((.86, -.6, e), (.43, -.6, e), (-1.07, -.6, e), (-.64, .8, e), (1.28, .6, m)):
        t += [zylinder(m, .025, .14, (x, y, .2), f=0), kugel(k, .085, (x, y, .3), n=32)]
    gruppe(t, dreh=(0, 0, 22))
    return dict(zoom=1.0, hoehe=22, ziel=(0, 0, .5))


def domino():
    o, m, e = mats()
    ti = tinte()
    def tafel(a, b):
        t = [quader(e, (.8, .2, 1.6), (0, 0, .8), r=.05), quader(ti, (.6, .012, .016), (0, -.1, .8), r=.003), zylinder(m, .05, .03, (0, -.1, .8), (90, 0, 0), f=.008)]
        for n, z in ((a, 1.2), (b, .4)):
            t += [kugel(ti, .07, (.23 * u, -.1, z + .23 * v), (1, .3, 1), n=32) for u, v in AUGEN[n]]
        return t
    for i, (a, b, w, x) in enumerate(((6, 5, 0, 0), (5, 3, 0, .0), (3, 4, 17, .0), (4, 2, 36, .0))):
        g = gruppe(tafel(a, b), dreh=(0, 0, 0))
        g.matrix_world = Matrix.Rotation(RAD(-58), 4, 'Z') @ Matrix.Translation((0, 1.02 - .62 * i, 0)) @ Matrix.Rotation(RAD(w), 4, 'X')
    return dict(zoom=1.06, hoehe=14, ziel=(-.1, 0, .72))


def kalaha():
    import random
    o, m, e = mats()
    b, r = email('bernstein'), random.Random(3)
    mu = [(-.72 + .48 * i, y) for i in range(4) for y in (-.3, .3)]
    end = [[(x + p[0], p[1]) for p in rundeck(.42, 1.0, .2)] for x in (-1.32, 1.32)]
    t = [platte(o, rundeck(3.3, 1.5, .45, 16), .3, (0, 0, .22), f=.06, loecher=[kreis(.2, x, y) for x, y in mu] + end), platte(o, rundeck(3.2, 1.4, .42, 16), .06, (0, 0, .05), f=.015), platte(m, rundeck(3.33, 1.53, .46, 16), .028, (0, 0, .16), f=.007)]
    t += [ring(m, .205, .014, (x, y, .37)) for x, y in mu]
    t += [rohr(m, [(p[0] * 1.01, p[1] * 1.01, .37) for p in u], .013, zu=True) for u in end]
    k = (e, m, b, e, b)
    for i, (x, y) in enumerate(mu):
        for j in range((4, 5, 3, 5, 0, 6, 4, 5)[i]):
            a = 2.2 * j + i; d = .085 if j else .02
            t.append(kugel(k[(i + j) % 5], .075, (x + d * math.cos(a), y + d * math.sin(a), .23 + .06 * (j // 3) + .02 * j), (1, 1, .82), n=32))
    for s, n in ((-1.32, 9), (1.32, 13)):
        for j in range(n):
            t.append(kugel(k[j % 5], .08, (s + r.uniform(-.1, .1), r.uniform(-.36, .36), .22 + .03 * (j // 2)), (1, 1, .82), n=32))
    gruppe(t, dreh=(0, 0, 18))
    return dict(zoom=.98, hoehe=36, ziel=(0, 0, .2))


def hus():
    o, m, e = mats()
    b = email('bernstein')
    mu = [(-1.225 + .35 * i, y) for i in range(8) for y in (-.62, -.22, .22, .62)]
    t = [platte(o, rundeck(3.05, 1.8, .3, 16), .3, (0, 0, .22), f=.05, loecher=[kreis(.14, x, y) for x, y in mu]), platte(o, rundeck(2.95, 1.7, .28, 16), .06, (0, 0, .05), f=.015), platte(m, rundeck(3.08, 1.83, .31, 16), .028, (0, 0, .16), f=.007)]
    t += [ring(m, .145, .011, (x, y, .37)) for x, y in mu]
    k = (e, m, b, e, b)
    for i, (x, y) in enumerate(mu):
        for j in range((2, 3, 2, 0, 2, 5, 2, 1)[(i * 5 + i // 4) % 8]):
            a = 2.4 * j + i; d = .055 if j else .012
            t.append(kugel(k[(i + j) % 5], .075, (x + d * math.cos(a), y + d * math.sin(a), .325 + .05 * (j // 3) + .016 * j), (1, 1, .82), n=28))
    gruppe(t, dreh=(0, 0, 18))
    return dict(zoom=.98, hoehe=38, ziel=(0, 0, .2))


def leiter():
    o, m, e = mats()
    g = email('smaragd')
    t = [zylinder(m, .055, 2.5, (x, 0, 1.25), f=.015) for x in (-.42, .42)] + [zylinder(m, .036, .84, (0, 0, .28 + .36 * i), (0, 90, 0), f=0) for i in range(6)] + [kugel(e, .085, (x, 0, 2.52), n=32) for x in (-.42, .42)]
    gruppe(t, (0, .05, .17), (-6, 0, 20))
    p, n = [], 150
    for i in range(n):
        u = i / (n - 1); a = 2 * math.pi * 1.55 * u + 2.5; r = .62 * (1 - .12 * u)
        p.append((r * math.cos(a), r * .74 * math.sin(a) - .0, .3 + 2.0 * u))
    p += [(p[-1][0] + .16 * k, p[-1][1] - .15 * k, p[-1][2] + .05 * k - .05 * k * k) for k in (.5, 1, 1.5, 2)]
    rad = [min(1, .12 + i / 38) for i in range(len(p))]
    rohr(g, p, .125, radien=rad)
    x, y, z = p[-1]
    kopf = gruppe([kugel(g, .19, (.06, 0, 0), (1.45, .95, .74)), kugel(m, .042, (.16, -.135, .085), n=24), kugel(m, .042, (.16, .135, .085), n=24), rohr(m, [(.32, 0, -.02), (.46, 0, 0), (.55, -.05, .01)], .012), rohr(m, [(.46, 0, 0), (.55, .05, .01)], .012)], (x, y, z), (0, 10, -40))
    for i in range(14, 145, 12):
        a, b = Vector(p[i]), Vector(p[i + 1]); q = (b - a).to_track_quat('Z', 'Y').to_euler()
        k = ring(m, .127 * rad[i], .009, tuple(a), n=48); k.rotation_euler = q
    drehkoerper(o, [(0, 0), (.98, 0), (1.03, .05), (1.03, .14), (.94, .2), (0, .2)], f=.02, n=128); ring(m, 1.03, .018, (0, 0, .09))
    return dict(zoom=.9, hoehe=13, ziel=(.05, 0, 1.3))


def bluff():
    o, m, e = mats()
    ti = tinte()
    b = [drehkoerper(o, [(.8, 0), (.84, .04), (.82, .1), (.66, 1.42), (.6, 1.5), (0, 1.5), (0, 1.42), (.56, 1.42), (.73, .1), (.76, .0), (.8, 0)], n=128), ring(m, .825, .03, (0, 0, .07)), ring(m, .745, .018, (0, 0, .78)), ring(m, .655, .024, (0, 0, 1.42)), drehkoerper(m, [(0, 1.5), (.3, 1.5), (.27, 1.53), (0, 1.54)])]
    g = gruppe(b)
    g.matrix_world = Matrix.Rotation(RAD(18), 4, 'Z') @ Matrix.Translation((-.28, .5, 0)) @ Matrix.Translation((0, .82, 0)) @ Matrix.Rotation(RAD(-31), 4, 'X') @ Matrix.Translation((0, -.82, 0))
    for k, a, s, p, w in ((e, ti, (5, 1, 4, 3), (-.55, -.42, 0), 24), (e, ti, (1, 5, 3, 2), (.02, -.72, 0), -14), (o, m, (6, 4, 5, 3), (.52, -.3, 0), 36), (e, ti, (2, 6, 4, 1), (-.02, -.12, 0), 8), (e, ti, (3, 1, 5, 2), (1.02, -.78, 0), 52)):
        _wuerfel(k, a, .42, s, p, (0, 0, w))
    return dict(zoom=1.04, hoehe=17, ziel=(.08, 0, .72))


def wuerfel():
    o, m, e = mats()
    ti = tinte()
    for k, a, s, p, w in ((e, ti, (6, 5, 4, 3), (-.78, -.12, 0), 28), (o, m, (6, 4, 5, 2), (.08, -.42, 0), 12), (e, ti, (6, 3, 5, 4), (.92, .0, 0), 40), (m, o, (6, 5, 3, 4), (-.32, -.12, .74), 46), (e, ti, (6, 4, 5, 3), (.5, -.16, .74), 18)):
        _wuerfel(k, a, .74, s, p, (0, 0, w))
    return dict(zoom=1.06, hoehe=20, ziel=(.06, 0, .72))


def paarnet():
    o, m, e = mats()
    v = email('violett')
    for x, y, w in ((-.72, .16, 26), (.74, -.02, 8)):
        t = [platte(e, rundeck(1.26, 1.62, .13), .09, f=.025), platte(m, rundeck(1.1, 1.46, .09), .014, (0, 0, .045), f=.003, loecher=[rundeck(1.07, 1.43, .08)]), platte(m, stern(.44, .19, 8), .05, (0, 0, .06), f=.012), drehkoerper(v, [(0, 0), (.2, 0), (.21, .03), (.13, .1), (0, .1)], (0, 0, .08), n=8)]
        t += [platte(m, stern(.075, .03, 4), .02, (sx * .42, sy * .6, .05), f=.004) for sx in (-1, 1) for sy in (-1, 1)]
        gruppe(t, (x, y, .95), (80, 0, w)); quader(m, (.6, .34, .1), (x, y - .02, .05), (0, 0, w), r=.025); quader(o, (.62, .36, .02), (x, y - .02, .02), (0, 0, w), r=.005)
    return dict(zoom=1.06, hoehe=12, ziel=(0, 0, .92))


def solitaer():
    """Aufgefächerte Elfenbeinkarten mit Messingkaro, davor ein kleiner Stapel."""
    o, m, e = mats()
    b = email('rot')
    for x, y, z, w, k in ((-.78, .34, .98, 20, 0), (-.04, .12, 1.0, 6, 1), (.72, -.1, .98, -8, 2)):
        h = o if k == 0 else e
        t = [platte(h, rundeck(1.12, 1.62, .12), .07, f=.02), platte(m, rundeck(.98, 1.48, .08), .012, (0, 0, .036), f=.003, loecher=[rundeck(.95, 1.45, .07)])]
        g = .3 if k else .24
        t.append(platte(b if k != 1 else o, [(0, g * 1.3), (-g, 0), (0, -g * 1.3), (g, 0)], .06, (0, 0, .05), f=.012))
        t += [platte(m, [(sx * .38, sy * .56 + .09), (sx * .38 - .065, sy * .56), (sx * .38, sy * .56 - .09), (sx * .38 + .065, sy * .56)], .03, (0, 0, .045), f=.004) for sx, sy in ((-1, 1), (1, -1))]
        gruppe(t, (x, y, z), (78, 0, w))
    quader(m, (2.5, .5, .1), (0, .12, .05), (0, 0, -16), r=.03)
    return dict(zoom=1.02, hoehe=12, ziel=(0, 0, .9))


def tagesraetsel():
    """Kleines Rätselbrett mit Messing- und Rubinmünzen."""
    o, m, e = mats()
    b = email('rot')
    t = [platte(o, rundeck(2.5, 2.5, .22, 16), .2, f=.04), platte(m, rundeck(2.54, 2.54, .23, 16), .03, (0, 0, -.04), f=.008)]
    muster = ((1, 2, 0, 1), (2, 0, 1, 2), (1, 1, 2, 0), (0, 2, 1, 2))
    for j, z in enumerate(muster):
        for i, v in enumerate(z):
            x, y = -.84 + .56 * i, .84 - .56 * j
            t.append(ring(m, .235, .009, (x, y, .105)))
            if v:
                t.append(drehkoerper(m if v == 1 else b, [(0, 0), (.2, 0), (.215, .02), (.215, .075), (.19, .095), (.15, .08), (0, .08)], (x, y, .105), n=48))
                t.append(platte(o if v == 1 else e, [(0, .085), (-.07, 0), (0, -.085), (.07, 0)] if v == 1 else rundeck(.17, .055, .02), .02, (x, y, .19), f=.003))
    gruppe(t, (0, .1, 1.0), (48, 0, 20))
    quader(m, (1.3, .24, .1), (.06, -.6, .05), (0, 0, 20), r=.03); quader(o, (1.1, .2, 1.0), (-.12, .42, .42), (-24, 0, 20), r=.05)
    return dict(zoom=1.0, hoehe=16, ziel=(0, 0, 1.0))
