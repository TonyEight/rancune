"""The limbs of the seven stars, and small pieces: the golden seam, the wrecks of the background.

These wear one of the shared matters instead of a skin of their own: the game chooses it, see src/js/ships.js.
A limb is rooted at zero and reaches up to about 1.7.
Usage: python tools/forge/limbs.py <folder>
"""
import math
import os
import sys
from pickle import dump

import numpy as np

from shapes import box, loft, plate, ring, tube

GLASS = dict(shine=1.0)
BARE = dict(shine=0.0)


def lit(k):
    return dict(shine=0.0, glow=k)


def arc(r, a, b, n, at=(0, 0), z=0.0, lift=0.0):
    out = []
    for i in range(n):
        k = i / (n - 1)
        t = math.radians(a + (b - a) * k)
        out.append((at[0] + r * math.cos(t), at[1] + r * math.sin(t), z + lift * math.sin(k * math.pi)))
    return out


def taper(big, small, n):
    return [big + (small - big) * (i / (n - 1)) ** 1.4 for i in range(n)]


def betelgeuse():
    """Ribs that close like a hand."""
    out = [tube([(0, -0.1, 0), (0, 0.25, 0.06), (0, 0.5, 0.08)], [0.16, 0.13, 0.10], 9, **BARE)]
    for side in (-1, 1):
        for i, (r, reach) in enumerate(((0.62, 100), (0.48, 92), (0.34, 84))):
            y = 0.18 + i * 0.26
            path = [(side * x, yy, z) for x, yy, z in arc(r, -75, -75 + reach + 40, 9, (0, y + r * 0.9), 0.05, 0.22)]
            out.append(tube(path, taper(0.085 - i * 0.012, 0.012, 9), 7, **BARE))
    out.append(loft([(0.45, 0.05, 0.14, 0.02), (0.62, 0.09, 0.18, 0.0), (0.78, 0.02, 0.12, 0.06)], 8, 2, **lit(0.9)))
    return out


def antares():
    """The pincer of a scorpion."""
    out = []
    for i in range(3):
        y = i * 0.24
        out.append(loft([(y - 0.06, 0.09, 0.09, -0.09), (y + 0.05, 0.15 - i * 0.01, 0.15, -0.13), (y + 0.20, 0.08, 0.08, -0.08)], 9, 2.3, **BARE).turn("z", 0.12 * (i - 1)))
    palm = [(0.60, 0.10, 0.10, -0.09), (0.78, 0.26, 0.17, -0.14), (0.98, 0.24, 0.16, -0.12), (1.10, 0.12, 0.08, -0.07)]
    out.append(loft(palm, 10, 2.4, **BARE))
    for side, big in ((1, 1.0), (-1, 0.72)):
        outline = [(side * x * big, 1.0 + y * big) for x, y in ((0.03, 0.0), (0.24, -0.02), (0.38, 0.26), (0.34, 0.56), (0.10, 0.86), (0.18, 0.52), (0.14, 0.40), (0.19, 0.30), (0.11, 0.20))]
        out.append(plate(outline, 0, 0.16 * big, 0.06, 0.1, **BARE))
    out.append(box(0, 0.72, 0.15, 0.10, 0.22, 0.03, 0.5, **lit(0.9)))
    return out


def mira():
    """A vane of porcelain, with the veils of a comet behind it."""
    out = [plate([(-0.09, 0), (0.09, 0), (0.20, 0.7), (0.10, 1.3), (0.0, 1.85), (-0.05, 1.2), (-0.16, 0.6)], 0, 0.16, 0.08, 0.05, **BARE)]
    for side in (-1, 1):
        for i in range(3):
            y = 0.18 + 0.30 * i
            out.append(plate([(side * 0.08, y), (side * (0.40 - 0.05 * i), y + 0.40), (side * (0.52 - 0.08 * i), y + 0.92), (side * (0.30 - 0.05 * i), y + 0.52), (side * 0.08, y + 0.22)], -0.04 * i, 0.05, 0.03, 0.1, **(BARE if i % 2 else GLASS)))
    out.append(box(0, 0.62, 0.07, 0.035, 0.75, 0.02, **lit(1)))
    return out


def capella():
    """The horn of the goat, and the small sun it holds."""
    n = 16
    path, r = [], []
    for i in range(n):
        k = i / (n - 1)
        a = k * 4.4 - 0.4
        q = 0.62 * (1 - 0.72 * k)
        path.append((0.55 - q * math.cos(a), 0.55 + q * math.sin(a) * 1.25, 0.30 * k))
        r.append(0.17 * (1 - k) ** 0.8 + 0.018)
    out = [tube([(0, -0.05, 0), path[0]], [0.18, 0.17], 9, **BARE), tube(path, r, 9, **BARE)]
    for i in range(1, n - 3, 1):
        p, q = np.array(path[i]), np.array(path[i + 1])
        out.append(tube([p, p + (q - p) * 0.28], r[i] * 1.16, 9, **BARE))
    out.append(loft([(-0.10, 0.03, 0.03, -0.03), (-0.05, 0.10, 0.10, -0.10), (0.05, 0.10, 0.10, -0.10), (0.10, 0.03, 0.03, -0.03)], 10, 2, **lit(1)).move(path[-1][0], path[-1][1] + 0.05, 0.30))
    return out


def algol():
    """An eyelid of black glass, with its lashes."""
    top, low = arc(0.95, 15, 165, 11, (0, 0.18)), arc(1.25, 38, 142, 9, (0, -0.42))
    out = [plate([(x, y) for x, y, _ in top] + [(x, y) for x, y, _ in reversed(low)], 0, 0.13, 0.06, 0.1, **GLASS)]
    out.append(tube([(0, -0.1, 0), (0, 0.5, 0), (0, 0.98, 0.02)], [0.12, 0.09, 0.05], 8, **GLASS))
    for i in range(9):
        a = math.radians(26 + i * 16)
        c, s = math.cos(a), math.sin(a)
        l = 0.34 + 0.20 * math.sin(math.radians(i * 22.5))
        out.append(tube([(0.93 * c, 0.18 + 0.93 * s, 0), ((0.95 + l * 0.6) * c, 0.18 + (0.95 + l * 0.6) * s, 0.05), ((0.95 + l) * c * 1.06, 0.18 + (0.95 + l) * s, 0.12)], [0.038, 0.024, 0.005], 5, **BARE))
    out.append(ring(0, 0.62, 0.05, 0.17, 0.035, 18, 6, **lit(0.9)))
    return out


def sol():
    """Rays cut in wood and gilded, still on their frame."""
    out = [box(0, 0.05, -0.05, 0.34, 0.16, 0.12, 0.95, **BARE), tube(arc(0.62, 35, 145, 9, (0, -0.05)), 0.045, 6, **BARE)]
    for i, a in enumerate((-0.72, -0.36, 0, 0.36, 0.72)):
        long = (1.05, 1.35, 1.75, 1.35, 1.05)[i]
        out.append(plate([(-0.05, 0.05), (0.05, 0.05), (0.13, long * 0.55), (0, long), (-0.13, long * 0.55)], 0.02 * (i % 2), 0.09, 0.05, 0.1, **BARE).turn("z", a))
        out.append(box(0, long * 0.42, 0.055, 0.03, long * 0.34, 0.015, **lit(0.8)).turn("z", a))
    return out


def vesper():
    """The compass that closes the figures."""
    out = [ring(0, 0.16, 0, 0.17, 0.055, 18, 7, **BARE), tube([(0, 0.16, -0.10), (0, 0.16, 0.12)], 0.09, 10, **BARE)]
    for side in (-1, 1):
        a = -side * 0.30
        out += [
            plate([(-0.055, 0.18), (0.055, 0.18), (0.035, 1.25), (0, 1.75), (-0.035, 1.25)], 0, 0.085, 0.03, 0.2, **BARE).turn("z", a),
            box(0, 0.95, 0.03, 0.10, 0.10, 0.05, 0.8, **BARE).turn("z", a),
            box(0, 0.62, 0.04, 0.022, 0.42, 0.014, **lit(0.8)).turn("z", a),
        ]
    out.append(tube(arc(0.95, 72, 108, 7, (0, 0.05), 0.02), 0.028, 6, **BARE))
    return out


def seam():
    """Gold run into a crack, as one mends a bowl."""
    rng = np.random.default_rng(8)
    main = [(0, 0, 0)]
    for i in range(9):
        main.append((main[-1][0] + rng.uniform(-0.055, 0.055), main[-1][1] + 0.075, 0))
    out = [tube(main, [0.006, 0.014, 0.019, 0.022, 0.022, 0.021, 0.019, 0.016, 0.011, 0.005], 5, **lit(0.35))]
    for i, side in ((3, 1), (5, -1), (7, 1)):
        x, y, _ = main[i]
        out.append(tube([(x, y, 0), (x + side * 0.07, y + 0.05, 0), (x + side * 0.15, y + 0.05, -0.02)], [0.015, 0.011, 0.004], 5, **lit(0.35)))
    return out


def mast():
    """What is left of a crane: it goes by, behind the fight."""
    out = []
    for x in (-0.16, 0.16):
        for z in (-0.16, 0.16):
            out.append(tube([(x, -3, z), (x, 3, z)], 0.032, 4, **BARE))
    for i in range(12):
        y, s = -3 + i * 0.5, 1 if i % 2 else -1
        out.append(tube([(-0.16 * s, y, 0.16), (0.16 * s, y + 0.5, 0.16)], 0.020, 4, **BARE))
        out.append(tube([(0.16, y, -0.16 * s), (0.16, y + 0.5, 0.16 * s)], 0.020, 4, **BARE))
        out.append(tube([(-0.16, y, 0.16), (0.16, y, 0.16)], 0.022, 4, **BARE))
    out += [tube([(0, 2.6, 0), (2.9, 2.75, 0)], [0.08, 0.05], 5, **BARE), tube([(0, 3.3, 0), (1.5, 2.68, 0)], 0.014, 4, **BARE), tube([(2.3, 2.7, 0), (2.3, 1.1, 0)], 0.012, 4, **BARE), box(2.3, 1.0, -0.06, 0.16, 0.16, 0.12, **BARE)]
    out.append(box(0, 3.0, -0.05, 0.10, 0.10, 0.10, **lit(1)))
    return out


def lamp():
    """A street lamp torn from the quay."""
    out = [tube([(0, -2.4, 0), (0, 1.6, 0), (0.12, 2.0, 0), (0.55, 2.2, 0)], [0.07, 0.05, 0.045, 0.035], 6, **BARE), box(0.72, 2.2, -0.05, 0.42, 0.16, 0.08, **BARE), box(0.72, 2.2, -0.07, 0.34, 0.11, 0.02, **lit(1))]
    out.append(tube([(0, 1.5, 0), (-1.0, 1.2, 0), (-2.2, 1.35, 0)], 0.014, 4, **BARE))
    return out


def corners(shapes):
    out = []
    for s in shapes:
        for f in s.f:
            p = s.p[list(f)]
            n = np.zeros(3)
            for i in range(len(f)):
                n += np.cross(p[i] - p[0], p[(i + 1) % len(f)] - p[0])
            n /= np.linalg.norm(n) + 1e-12
            for i in range(1, len(f) - 1):
                out += [(*p[k], *n, 0, 1, s.shine, s.glow) for k in (0, i, i + 1)]
    return np.array(out)


ALL = {f"limb.{f.__name__}": f for f in (betelgeuse, antares, mira, capella, algol, sol, vesper)} | {"seam": seam, "mast": mast, "lamp": lamp}

if __name__ == "__main__":
    with open(os.path.join(os.path.abspath(sys.argv[1]), "limbs.pickle"), "wb") as f:
        dump({k: corners(make()) for k, make in ALL.items()}, f)
