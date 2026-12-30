"""The limbs of the seven stars, and small pieces: the golden seam, the wrecks of the background.

The seven limbs are sculpted like the enemies and share one picture. The small pieces wear one of the matters of the game.
A limb is rooted at zero and reaches up to about 1.7.
Usage: python tools/forge/limbs.py <folder>
"""
import math
import os
import sys
from pickle import dump

import bpy
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

from coats import brass, bronze, lit, old_bone, porcelain, steel
from flesh import ball, bezier, blade, brick, cells, engrave, fbm, mirror, mix, rod, smax, smin, solid, spin, spline, step, turned, vec
from shapes import box, tube
from ships import slab

BARE = dict(shine=0.0)


def shining(k):
    return dict(shine=0.0, glow=k)


def arc(r, a, b, n, at=(0, 0), z=0.0, lift=0.0):
    out = []
    for i in range(n):
        k = i / (n - 1)
        t = math.radians(a + (b - a) * k)
        out.append((at[0] + r * math.cos(t), at[1] + r * math.sin(t), z + lift * math.sin(k * math.pi)))
    return out


def betelgeuse():
    """Ribs that close like a hand, on what is left of a spine."""
    ribs = []
    for side in (-1, 1):
        for i, (r, reach) in enumerate(((0.62, 140), (0.48, 132), (0.34, 124))):
            y = 0.18 + i * 0.26
            path = spline([(side * x, yy, z) for x, yy, z in arc(r, -75, -75 + reach, 9, (0, y + r * 0.9), 0.05, 0.22)], 160)
            ribs.append((path, 0.078 - i * 0.011))

    def f(p):
        out = 1e9
        for path, r in ribs:
            out = np.minimum(out, blade(p, path, lambda t, r=r: r * (1 - t) ** 0.75 * (1 + 0.35 * np.exp(-((t - 0.02) / 0.05) ** 2)) + 0.010, 0.62))
        for i in range(5):
            y = -0.02 + 0.165 * i
            k = 1 - 0.09 * i
            body = np.maximum(np.hypot(p[..., 0], p[..., 2] - 0.03) - (0.125 - 0.030 * np.cos((p[..., 1] - y) / 0.075 * 1.5)) * k, np.abs(p[..., 1] - y) - 0.066)
            horn = blade(mirror(p), bezier((0.06 * k, y, 0.03), (0.17 * k, y + 0.01, 0.0), (0.235 * k, y - 0.045, 0.02)), lambda t: 0.036 * (1 - 0.55 * t) * k, 0.8)
            crest = blade(p, bezier((0, y, 0.10), (0, y - 0.02, 0.19), (0, y - 0.075, 0.215)), lambda t: 0.034 * (1 - 0.6 * t) * k, 2.0, 0)
            out = smin(out, smin(body, smin(horn, crest, 0.03), 0.03), 0.022)
        return out

    bones = old_bone(solid(f, (-0.78, -0.16, -0.16), (0.78, 1.55, 0.42), 0.0105, 0.4, shine=0.35, keep=1750), 60, crack=0.7)
    core = solid(lambda p: ball(p, (0, 0.62, 0.05), (0.095, 0.17, 0.095)), (-0.12, 0.42, -0.08), (0.12, 0.82, 0.17), 0.012, shine=0.2, glow=0.9, keep=90, detail=0.4)
    return [bones, lit(core, (1, 0.72, 0.42))]


def antares():
    """The pincer of a scorpion, in copper that the harbour has turned green."""
    def shell(p):
        out = 1e9
        for i in range(3):
            y = i * 0.215
            q = turned(p, "z", 0.13 * (i - 1), (0, y, 0))
            w = 0.142 + 0.012 * np.sin((q[..., 1] - y) * 16)
            ring_ = np.maximum(np.hypot(q[..., 0], q[..., 2] * 1.12) - w, np.abs(q[..., 1] - y - 0.06) - 0.105)
            out = np.minimum(out, smin(ring_, np.hypot(np.hypot(q[..., 0], q[..., 2] * 1.12) - w, q[..., 1] - y - 0.150) - 0.022, 0.015))
        palm = ball(p, (0, 0.86, 0.01), (0.285, 0.30, 0.185))
        palm = smin(palm, ball(mirror(p), (0.17, 1.02, 0.0), (0.12, 0.13, 0.12)), 0.05)
        for x, y, r in ((0.13, 0.78, 0.030), (-0.10, 0.90, 0.026), (0.02, 0.70, 0.030), (0.21, 0.95, 0.024), (-0.20, 0.80, 0.026), (0.06, 1.00, 0.022)):
            palm = smin(palm, ball(p, (x, y, 0.185 - 0.5 * (x * x + (y - 0.86) ** 2)), (r, r, r * 1.6)), 0.018)
        return smin(out, palm, 0.03)

    body = solid(shell, (-0.36, -0.14, -0.24), (0.36, 1.22, 0.27), 0.0105, 0.4, shine=0.75, keep=980)
    parts = [body]
    for side, k in ((1, 1.0), (-1, 0.72)):
        claw_ = spline([(side * x * k, 1.0 + y * k, 0) for x, y in ((0.10, -0.03), (0.255, 0.14), (0.285, 0.36), (0.225, 0.62), (0.100, 0.86))], 200)

        def jaw(p, claw_=claw_, k=k, side=side):
            f = blade(p, claw_, lambda t: k * (0.118 * (1 - t) ** 0.62 * (0.80 + 0.55 * np.sin(np.clip(t * 1.5, 0, 1) * math.pi)) + 0.006), 0.80)
            # Teeth on the inside, that hold what they have taken.
            for i in range(5):
                t = 0.26 + 0.125 * i
                c = claw_[int(t * 199)] - (side * k * (0.088 - 0.055 * t), 0, 0)
                f = smin(f, ball(p, c, k * (0.036 - 0.015 * t)), 0.010)
            return f

        lo, hi = claw_.min(0) - 0.17, claw_.max(0) + 0.17
        parts.append(solid(jaw, lo, hi, 0.0095, 0.4, shine=0.8, keep=int(420 * k)))
    for i, p in enumerate(parts):
        bronze(p, 61 + i, 0.62, (0.58, 0.27, 0.10))
        pits = step(0.70, 0.86, fbm(p.v, 24, 3, 5))
        p.carve(-0.008 * pits).paint((0.03, 0.05, 0.045), 0.6 * pits)
    slit = solid(lambda p: brick(turned(p, "z", 0.5, (0, 0.74, 0)), (0, 0.74, 0.190), (0.045, 0.105, 0.022), 0.016), (-0.14, 0.60, 0.14), (0.14, 0.88, 0.24), 0.0085, shine=0, glow=0.9, keep=50, detail=0.3)
    parts.append(lit(slit, (0.62, 1.0, 0.84)))
    return parts


def mira():
    """A vane of porcelain with its iron rib, and the veils of a comet behind it."""
    blade_ = slab([(-0.09, 0), (0.09, 0), (0.20, 0.7), (0.10, 1.3), (0.0, 1.85), (-0.05, 1.2), (-0.16, 0.6)], 0, 0.17, 0.10, 0.05, 430, shine=0.95, name="body")
    porcelain(blade_, 62, (0.80, 0.84, 0.92))
    x, y = blade_.v[:, 0], blade_.v[:, 1]
    # Blue painted by hand: waves that go up, as on the plates of a trousseau.
    wave = np.abs(np.abs(x) - 0.075 - 0.028 * np.sin(y * 17)) * (1 - 0.35 * y)
    dots = np.hypot(((y / 0.115) % 1 - 0.5) * 0.115, np.abs(x) - 0.035) - 0.012
    blade_.paint((0.045, 0.10, 0.36), 0.88 * np.maximum(step(0.0095, 0.005, wave), step(0.003, -0.002, dots)) * (y > 0.08) * (y < 1.42))
    parts = [blade_]
    for side in (-1, 1):
        for i in range(3):
            y = 0.18 + 0.30 * i
            veil = slab([(side * 0.08, y), (side * (0.40 - 0.05 * i), y + 0.40), (side * (0.52 - 0.08 * i), y + 0.92), (side * (0.30 - 0.05 * i), y + 0.52), (side * 0.08, y + 0.22)], -0.04 * i, 0.040, 0.03, 0.35, 190, 0.009, shine=0.25)
            v = veil.v
            far = np.hypot(v[:, 0], v[:, 1] - y)
            fold = np.sin((np.arctan2(v[:, 1] - y + 0.1, np.abs(v[:, 0]))) * 34 + 4 * fbm(v, 2.5, 3, i))
            veil.carve(0.009 * fold)
            veil.colour[:] = mix(vec(0.20, 0.27, 0.42), vec(0.66, 0.74, 0.90), 0.5 + 0.5 * fold)
            veil.paint((0.86, 0.90, 0.98), 0.7 * step(0.25, 0.85, far)).paint((0.04, 0.05, 0.09), 0.8 * step(0.0, -1.0, veil.soft(veil.curve(12), 4)))
            parts.append(veil)
    ribs = solid(lambda p: np.min([rod(p, bezier((0, 0.0, 0.075), (0, 0.6, 0.100), (0, 1.45, 0.045)), 0.017), *[np.maximum(np.hypot(p[..., 0], p[..., 2] - 0.02) - 0.115 + 0.05 * j, np.abs(p[..., 1] - 0.04 - 0.16 * j) - 0.022) for j in (0, 1)]], 0), (-0.15, -0.04, -0.13), (0.15, 1.50, 0.16), 0.0085, 0.3, shine=0.85, keep=230, detail=0.7)
    parts.append(steel(ribs, (0.40, 0.44, 0.52), 0.25, 63, 0.001))
    parts.append(lit(solid(lambda p: brick(p, (0, 0.62, 0.108), (0.013, 0.34, 0.010), 0.008), (-0.04, 0.25, 0.08), (0.04, 0.99, 0.14), 0.0080, shine=0, glow=1.0, keep=40, detail=0.3), (0.80, 0.92, 1.0)))
    return parts


def capella():
    """The horn of the goat, ringed and gilded, and the small sun it holds."""
    path = []
    for i in range(16):
        k = i / 15
        a, q = k * 4.4 - 0.4, 0.62 * (1 - 0.72 * k)
        path.append((0.55 - q * math.cos(a), 0.55 + q * math.sin(a) * 1.25, 0.30 * k))
    line = spline([(0.0, -0.08, 0), *path], 420)
    radius = lambda t: 0.178 * np.clip(1 - t, 0, 1) ** 0.75 + 0.014
    horn = solid(lambda p: rod(p, line, radius), line.min(0) - 0.21, line.max(0) + 0.21, 0.0105, 0.4, shine=0.6, keep=900)
    i = cKDTree(line).query(horn.v)[1]
    long = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))][i]
    beat = (long * 13.5 + 0.12 * np.sin(np.arctan2(horn.n[:, 2], horn.n[:, 0]) * 3)) % 1
    horn.carve(radius(i / 419) * (0.20 * np.exp(-(((beat - 0.35) / 0.20) ** 2)) - 0.05) + 0.004 * (fbm(horn.v, 14, 4, 2, 0.7) - 0.5))
    old_bone(horn, 64, vec(0.52, 0.36, 0.17), 0.35, 0.5)
    # Gold leaf, that stays on the rings only.
    horn.paint((1.0, 0.68, 0.20), 0.88 * step(0.22, 0.02, np.abs(beat - 0.35)) * step(0.30, 0.45, fbm(horn.v, 8, 5, 3)))
    end = np.array(path[-1]) + (0, 0.05, 0)

    def cage(p):
        q = p - end
        r = np.linalg.norm(q, axis=-1)
        f = np.hypot(r - 0.128, q[..., 1]) - 0.012
        return np.minimum(f, np.minimum(np.hypot(r - 0.128, q[..., 0]) - 0.012, np.hypot(r - 0.128, q[..., 2]) - 0.012))

    sun = solid(lambda p: ball(p, end, 0.098), end - 0.13, end + 0.13, 0.0105, shine=0, glow=1.0, keep=130, detail=0.4)
    collar = solid(lambda p: np.maximum(np.hypot(p[..., 0] - line[4, 0], p[..., 2]) - 0.205 - 0.012 * np.cos(np.arctan2(p[..., 0], p[..., 2]) * 14), np.abs(p[..., 1] + 0.035) - 0.035), (-0.26, -0.09, -0.26), (0.26, 0.03, 0.26), 0.0095, 0.3, shine=0.85, keep=130, detail=0.8)
    return [horn, brass(collar, 65), brass(solid(cage, end - 0.16, end + 0.16, 0.0085, 0.3, shine=0.9, keep=330, detail=0.6), 66), lit(sun, (1, 0.86, 0.52))]


def algol():
    """An eyelid of black glass, with its lashes and the eye that it hides."""
    top, low = arc(0.95, 15, 165, 24, (0, 0.18)), arc(1.25, 38, 142, 20, (0, -0.42))
    lid = slab([(x, y) for x, y, _ in top] + [(x, y) for x, y, _ in reversed(low)], 0, 0.17, 0.10, 0.12, 460, shine=1.0)
    r = np.hypot(lid.v[:, 0], lid.v[:, 1] - 0.18)
    a = np.arctan2(lid.v[:, 0], lid.v[:, 1] - 0.18)
    fold = np.sin((0.95 - r) * 82 + 1.3 * np.sin(a * 3))
    lid.carve(0.010 * fold * step(0.02, 0.06, lid.rim))
    lid.colour[:] = mix(vec(0.010, 0.013, 0.030), vec(0.055, 0.075, 0.150), 0.5 + 0.5 * fold)
    d, _ = cells(lid.v + 0.05 * (fbm(lid.v, 4, 3, 2)[:, None] - 0.5), 5, 7)
    lid.paint((0.36, 0.52, 0.78), 0.75 * step(0.010, 0.002, d)).paint((0.62, 0.78, 1.0), 0.7 * step(0.022, 0.004, lid.rim))
    lines = []
    for i in range(9):
        t = math.radians(26 + i * 16)
        c, s = math.cos(t), math.sin(t)
        l = 0.34 + 0.20 * math.sin(math.radians(i * 22.5))
        lines.append((bezier((0.90 * c, 0.18 + 0.90 * s, 0), ((0.95 + l * 0.6) * c, 0.18 + (0.95 + l * 0.6) * s, 0.02), ((0.95 + l) * c * 1.06, 0.18 + (0.95 + l) * s, 0.15)), 0.042))
    lashes = solid(lambda p: np.min([rod(p, q, lambda t, r=r: r * np.clip(1 - t, 0, 1) ** 0.8 + 0.004) for q, r in lines], 0), (-1.55, 0.45, -0.06), (1.55, 1.75, 0.22), 0.0115, 0.3, shine=0.6, keep=430, detail=0.6)
    old_bone(lashes, 67, vec(0.70, 0.66, 0.60), 0.2, 0.3)

    def stalk(p):
        f = 1e9
        for k in range(3):
            t = np.clip((p[..., 1] + 0.10) / 1.08, 0, 1)
            w = 0.075 * (1 - 0.65 * t)
            c = t * 7 + k * 2.094
            f = smin(f, np.maximum(np.hypot(p[..., 0] - w * np.sin(c), p[..., 2] - w * np.cos(c)) - 0.062 * (1 - 0.5 * t), np.abs(p[..., 1] - 0.44) - 0.54) * 0.8, 0.012)
        return f

    nerve = solid(stalk, (-0.17, -0.13, -0.17), (0.17, 1.01, 0.17), 0.0105, 0.3, shine=0.95, keep=330)
    nerve.colour[:] = mix(vec(0.05, 0.016, 0.035), vec(0.26, 0.10, 0.18), fbm(nerve.v, 8, 4, 5))
    nerve.paint((0.02, 0.02, 0.05), 0.8 * step(0.0, -1.0, nerve.soft(nerve.curve(14), 4)))
    eye = solid(lambda p: ball(p, (0, 0.62, 0.075), (0.195, 0.195, 0.105)), (-0.23, 0.40, -0.06), (0.23, 0.84, 0.21), 0.0085, 0.3, shine=1.0, glow=0.10, keep=240)
    x, y = eye.v[:, 0], eye.v[:, 1] - 0.62
    r, a = np.hypot(x, y), np.arctan2(x, y)
    fibre = fbm(np.c_[np.cos(a) * 3, np.sin(a) * 3, r * 3], 7, 4, 9)
    eye.colour[:] = mix(vec(0.05, 0.22, 0.42), vec(0.55, 0.90, 1.0), step(0.3, 0.75, fibre))
    eye.paint((0.78, 0.80, 0.80), step(0.125, 0.140, r)).paint((0.40, 0.05, 0.08), 0.6 * step(0.15, 0.19, r))
    eye.paint((0.003, 0.004, 0.01), step(0.048, 0.040, np.maximum(np.abs(x) * 2.6, np.abs(y) * 0.55)))
    return [lid, lashes, nerve, eye]


def sol():
    """Rays cut in wood and gilded, still on their frame, as above the altar of the theatre."""
    parts = []
    for i, a in enumerate((-0.72, -0.36, 0, 0.36, 0.72)):
        long = (1.05, 1.35, 1.75, 1.35, 1.05)[i]
        q = lambda y: long * y

        def ray(p, q=q, long=long, i=i):
            y = p[..., 1] / long
            w = np.interp(y, (0.0, 0.05, 0.55, 1.0), (0.045, 0.055, 0.128, 0.002))
            # Two slopes and a hollow between them: a ray, the way a carver sees it.
            top = 0.060 * np.clip(1 - np.abs(p[..., 0]) / (w + 1e-4), 0, 1) + 0.014 * np.cos(p[..., 0] / (w + 0.01) * 6.0)
            return np.maximum(np.maximum(np.abs(p[..., 0]) - w, np.abs(p[..., 1] - long / 2) - long / 2), np.maximum(p[..., 2] - 0.02 * (i % 2) - top, -p[..., 2] - 0.035)) * 0.8

        part = solid(ray, (-0.16, -0.02, -0.06), (0.16, long + 0.02, 0.12), 0.0088, 0.4, shine=0.85, keep=230)
        parts.append(part.move(turn=spin("z", math.degrees(a))))
        line = solid(lambda p, long=long: brick(p, (0, long * 0.42, 0.075), (0.013, long * 0.17, 0.010), 0.008), (-0.03, long * 0.2, 0.04), (0.03, long * 0.62, 0.10), 0.0080, shine=0, glow=0.8, keep=30, detail=0.3)
        parts.append(line.move(turn=spin("z", math.degrees(a))))

    def frame(p):
        q = mirror(p)
        f = smin(brick(p, (0, 0.05, 0.01), (0.33, 0.075, 0.085), 0.02), brick(p, (0, 0.135, 0.02), (0.29, 0.020, 0.105), 0.01), 0.01)
        f = smin(f, np.hypot(np.hypot(q[..., 0] - 0.335, p[..., 1] - 0.06) - 0.062, p[..., 2] - 0.03) - 0.034, 0.012)
        f = smin(f, ball(p, (0, 0.06, 0.085), (0.085, 0.085, 0.060)), 0.012)
        r = np.hypot(p[..., 0], p[..., 1] + 0.05)
        hoop = np.maximum(np.hypot(r - 0.62, p[..., 2] - 0.045) - 0.040 - 0.008 * np.cos(np.arctan2(p[..., 0], p[..., 1] + 0.05) * 44), np.abs(p[..., 0]) - 0.52)
        return np.minimum(f, np.where(p[..., 1] > 0.1, hoop, 9))

    parts.append(solid(frame, (-0.58, -0.08, -0.12), (0.58, 0.65, 0.18), 0.0100, 0.3, shine=0.8, keep=520))
    for i, p in enumerate(parts):
        if p.glow > 0.5:
            lit(p, (1, 0.90, 0.62))
            continue
        v = p.v
        # Leaf laid on red clay, laid on wood: each layer shows where the one above has gone.
        gone = 0.6 * fbm(v, 9, 5, i) + 0.4 * fbm(v, 2.6, 3, i + 9) + 0.16 * np.clip(p.curve(4), 0, 1)
        p.carve(0.004 * (fbm(v, 20, 3, i) - 0.5))
        p.colour[:] = mix(vec(0.66, 0.40, 0.09), vec(1.0, 0.72, 0.24), fbm(v, 6, 4, i + 3))
        p.paint((0.36, 0.060, 0.030), step(0.60, 0.64, gone)).paint((0.20, 0.12, 0.07), step(0.68, 0.72, gone))
        p.paint((0.05, 0.022, 0.012), 0.8 * step(-0.05, -1.0, p.soft(p.curve(20), 5)))
    return parts


def vesper():
    """The compass that closes the figures: two arms of steel, a wheel, a graduated arc."""
    def hub(p):
        q = p - (0, 0.16, 0)
        r, a = np.hypot(q[..., 0], q[..., 1]), np.arctan2(q[..., 1], q[..., 0])
        rim = np.hypot(np.maximum(np.abs(r - 0.175) - 0.020 - 0.010 * (np.cos(a * 30) > 0), 0), np.maximum(np.abs(q[..., 2]) - 0.045, 0)) - 0.010
        cap = np.maximum(r - 0.095 - 0.006 * np.cos(a * 26), np.abs(q[..., 2] - 0.02) - 0.125)
        spokes = np.maximum(np.minimum(np.abs(q[..., 0]), np.abs(q[..., 1])) - 0.018, np.maximum(r - 0.17, np.abs(q[..., 2]) - 0.028))
        slot = np.maximum(np.abs(q[..., 0] + q[..., 1]) - 0.016, 0.125 - q[..., 2])
        return smax(np.minimum(np.minimum(rim, cap), spokes), -np.maximum(slot, r - 0.08), 0.004)

    wheel = steel(solid(hub, (-0.23, -0.07, -0.13), (0.23, 0.39, 0.17), 0.0088, 0.3, shine=0.9, keep=420), (0.44, 0.42, 0.52), 0.12, 68, 0.001)
    parts = [wheel]
    for side in (-1, 1):
        def leg(p):
            y = p[..., 1]
            w = np.interp(y, (0.16, 0.30, 0.95, 1.28, 1.75), (0.050, 0.056, 0.044, 0.030, 0.002))
            f = np.maximum(np.maximum(np.abs(p[..., 0]) - w, np.abs(p[..., 2]) - w * 0.85), np.abs(y - 0.95) - 0.80)
            f = smax(f, (np.abs(p[..., 0]) + np.abs(p[..., 2])) * 0.72 - w * 1.05, 0.006)
            f = smin(f, brick(p, (0, 1.02, 0), (0.062, 0.050, 0.058), 0.012), 0.008)
            f = np.minimum(f, np.maximum(np.hypot(y - 1.02, p[..., 2]) - 0.036 - 0.004 * np.cos(np.arctan2(y - 1.02, p[..., 2]) * 16), np.abs(p[..., 0] - side * 0.075) - 0.028))
            return smax(f, -brick(p, (0, 0.62, 0.060), (0.020, 0.235, 0.028), 0.006), 0.003)

        bar = steel(solid(leg, (-0.13, 0.12, -0.08), (0.13, 1.78, 0.09), 0.0088, 0.4, shine=0.95, keep=330), (0.46, 0.44, 0.55), 0.12, 69, 0.001)
        bar.paint((0.92, 0.90, 1.0), 0.75 * step(1.35, 1.62, bar.v[:, 1]))
        glow = lit(solid(lambda p: brick(p, (0, 0.62, 0.040), (0.0165, 0.225, 0.014), 0.006), (-0.04, 0.36, 0.01), (0.04, 0.88, 0.08), 0.0080, shine=0, glow=0.8, keep=36, detail=0.3), (0.80, 0.62, 1.0))
        parts += [bar.move((0, 0, 0), turn=spin("z", math.degrees(-side * 0.30))), glow.move(turn=spin("z", math.degrees(-side * 0.30)))]

    def scale(p):
        r, a = np.hypot(p[..., 0], p[..., 1] - 0.05), np.arctan2(p[..., 0], p[..., 1] - 0.05)
        return np.maximum(np.hypot(np.maximum(np.abs(r - 0.95) - 0.028, 0), np.maximum(np.abs(p[..., 2] - 0.02) - 0.008, 0)) - 0.008, (np.abs(a) - 0.335) * 0.95)

    ruler = solid(scale, (-0.40, 0.85, -0.02), (0.40, 1.07, 0.06), 0.0068, 0.2, shine=0.9, keep=130, detail=1.0)
    a = np.arctan2(ruler.v[:, 0], ruler.v[:, 1] - 0.05)
    r = np.hypot(ruler.v[:, 0], ruler.v[:, 1] - 0.05)
    marks = step(0.0035, 0.0020, np.abs((a / 0.030) % 1 - 0.5) * 0.030) * (r > 0.955)
    brass(ruler, 70)
    parts.append(ruler.carve(-0.003 * marks).paint((0.02, 0.015, 0.02), 0.9 * marks))
    return parts


# ------------------------------------------------------------------ small pieces, that wear one of the shared matters


def taper(big, small, n):
    return [big + (small - big) * (i / (n - 1)) ** 1.4 for i in range(n)]


def seam():
    """Gold run into a crack, as one mends a bowl."""
    rng = np.random.default_rng(8)
    main = [(0, 0, 0)]
    for i in range(9):
        main.append((main[-1][0] + rng.uniform(-0.055, 0.055), main[-1][1] + 0.075, 0))
    out = [tube(main, [0.006, 0.014, 0.019, 0.022, 0.022, 0.021, 0.019, 0.016, 0.011, 0.005], 5, **shining(0.35))]
    for i, side in ((3, 1), (5, -1), (7, 1)):
        x, y, _ = main[i]
        out.append(tube([(x, y, 0), (x + side * 0.07, y + 0.05, 0), (x + side * 0.15, y + 0.05, -0.02)], [0.015, 0.011, 0.004], 5, **shining(0.35)))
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
    out.append(box(0, 3.0, -0.05, 0.10, 0.10, 0.10, **shining(1)))
    return out


def lamp():
    """A street lamp torn from the quay."""
    out = [tube([(0, -2.4, 0), (0, 1.6, 0), (0.12, 2.0, 0), (0.55, 2.2, 0)], [0.07, 0.05, 0.045, 0.035], 6, **BARE), box(0.72, 2.2, -0.05, 0.42, 0.16, 0.08, **BARE), box(0.72, 2.2, -0.07, 0.34, 0.11, 0.02, **shining(1))]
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


LIMBS = (betelgeuse, antares, mira, capella, algol, sol, vesper)


def main(out):
    with open(os.path.join(out, "limbs.pickle"), "wb") as f:
        dump({k: corners(make()) for k, make in (("seam", seam), ("mast", mast), ("lamp", lamp))}, f)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = []
    for i, make in enumerate(LIMBS):
        for p in make():
            # Each one is lit alone, far from the others.
            p.name = f"limb.{make.__name__}"
            parts.append(p.move((5 * i, 0, 0)))
    found, sheet = engrave("limbs", parts)
    for i, make in enumerate(LIMBS):
        found[f"limb.{make.__name__}"][:, 0] -= 5 * i
    save = lambda a, k: Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(os.path.join(out, f"foe_limbs_{k}.png"))
    save(np.clip(sheet["colour"], 0, 1) ** 0.5, "colour")
    save(np.concatenate([sheet["normal"][:, :, :2] * 0.5 + 0.5, sheet["light"][:, :, :1]], -1), "relief")
    with open(os.path.join(out, "foe_limbs.pickle"), "wb") as f:
        dump(found, f)


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]))
