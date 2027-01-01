"""The enemies, sculpted one by one: bone, horn, bronze, rust, cloth and drowned skin.

Usage: MAKEHUMAN=/somewhere python tools/forge/foes.py <folder> [name...]
"""
import math
import os
import sys
from pickle import dump

import bpy
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

from coats import BONE, both, brass, bronze, cloth, enamel, leather, lit, old_bone, porcelain, scrolls, skull, steel
from drowned import bearer, buoy, eel, ferrier, fry, lamp, moored, thief
from flesh import Part, around, ball, bezier, blade, brick, cells, cut, engrave, fbm, human, lathe, mirror, mix, near, relief, rod, smax, smin, solid, spin, spline, step, taper, turned, vec

# ------------------------------------------------------------------ the mask


def mask():
    """Porcelain cast on the face of someone who was never allowed to speak: a sewn mouth, violet tears."""
    who = dict(sex="male", age=48, origin={"caucasian": 0.45, "asian": 0.40, "african": 0.15}, muscle=-0.4, weight=-0.95,
               shape={"head/head-oval": 0.5, "cheek/*-cheek-bones": 0.7, "cheek/*-cheek-volume": -0.6, "nose/nose-hump": 0.3, "chin/chin-triangle": 0.35})
    v, tri, at = human(who, fine=2)
    eye = (at["eye.L"] + at["eye.R"] * (-1, 1, 1)) / 2
    v = (v - (0, eye[1], eye[2])) * 0.90
    v = v * (1, 1.10, 0.92) + (0, 0.06, 0.30)
    v, tri = cut(v, tri, (v[:, 1] > -1.75) & (v[:, 1] < 1.7) & (v[:, 2] > -0.75))
    v[:, 0] *= np.interp(v[:, 1], (-1.15, -0.6, 0.2, 1.0), (0.80, 0.95, 1.0, 1.0))
    ex, ey = abs(eye[0]) * 0.90, 0.06
    skin = near(v, tri)
    mouth = v[(np.abs(v[:, 0]) < 0.05) & (v[:, 1] < -0.45) & (v[:, 1] > -0.95)]
    lips = -0.70 if not len(mouth) else float(mouth[np.argmin(np.abs(mouth[:, 1] + 0.70))][1])
    front = lambda x, y: float(v[(np.abs(v[:, 0] - x) < 0.03) & (np.abs(v[:, 1] - y) < 0.03)][:, 2].max())

    def shell(p):
        q, f = mirror(p), skin(p)
        f = smax(f, -(f + 0.085), 0.02)
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        edge = np.hypot(x / 0.76, (y - 0.02) / np.where(y > 0, 1.10, 1.22)) - 1
        f = smax(f, edge * 0.7, 0.03)
        f = smax(f, -(z + 0.12 - 0.10 * np.abs(x)), 0.02)
        # Two holes for the eyes, narrow and falling outwards.
        s = turned(q, "z", -0.16, (ex, ey, 0))
        hole = np.hypot((s[..., 0] - ex) / 0.185, (s[..., 1] - ey) / (0.078 - 0.05 * np.clip((s[..., 0] - ex) / 0.2, -1, 1))) - 1
        f = smax(f, -np.maximum(hole * 0.075, 0.1 - z), 0.02)
        # A piece of the temple is gone.
        gone = np.linalg.norm(p - vec(-0.70, 0.78, 0.30), axis=-1) - 0.27 - 0.16 * (fbm(p, 3.5, 2, 5) - 0.5)
        return smax(f, -gone, 0.006)

    face = solid(shell, (-0.85, -1.30, -0.25), (0.85, 1.20, 1.0), 0.0085, 0.8, shine=0.80, keep=3400, detail=1.05)
    v0, soft = face.v.copy(), fbm(face.v, 3, 4, 2)
    x, y, z = v0.T
    out = step(0.20, 0.45, face.n[:, 2] + 0.2)
    crack, plate = cells(v0 + 0.05 * (soft[:, None] - 0.5), 5.5, 3)
    ways = [spline(c, 80) for c in ([(-0.55, 0.60), (-0.30, 0.50), (-0.20, 0.28), (-0.27, 0.02), (-0.15, -0.25), (-0.30, -0.52)], [(-0.30, 0.50), (-0.08, 0.64), (0.10, 0.60), (0.24, 0.92)], [(0.58, -0.30), (0.34, -0.52), (0.44, -0.80), (0.30, -1.0)])]
    long = cKDTree(np.concatenate(ways)).query(v0[:, :2] + 0.05 * np.c_[soft - 0.5, fbm(v0, 6, 3, 8) - 0.5])[0]
    fine = step(0.007, 0.0, crack) * step(0.46, 0.60, fbm(v0, 1.6, 2, 9))
    deep = step(0.013, 0.003, long) * out
    chip = step(0.60, 0.64, fbm(v0, 6, 5, 12)) * step(0.10, 0.02, long)
    ring = np.abs(np.hypot(x, y - 0.66) - 0.105)
    seal = step(0.016, 0.009, ring) * out
    face.carve(-0.004 * fine - 0.022 * deep - 0.010 * chip - 0.010 * seal + 0.002 * (soft - 0.5))
    face.colour[:] = mix(vec(0.46, 0.41, 0.35), vec(0.63, 0.57, 0.49), soft)
    # Lacquer: brows, a veil under the eyes that runs down in two tears, the lips, the ring.
    dx, ax = np.abs(x) - ex, np.abs(x)
    wave = 0.05 * (fbm(v0, 5, 3, 4) - 0.5)
    brow = step(0.045, 0.025, np.abs(y - (0.30 + 0.12 * np.clip(dx, -1, 1) - 1.4 * dx**2) + wave) + 0.02 * np.abs(dx) * 4) * step(0.36, 0.30, np.abs(dx))
    socket = step(1.0, 0.86, np.hypot(dx / 0.30, (y - ey - 0.01) / 0.165) + wave * 2)
    tear = step(0.052, 0.036, np.abs(ax - ex - 0.02 + wave * 0.5) + 0.055 * step(-0.1, -1.05, y)) * step(-1.05, -0.9, y) * (y < ey)
    lip = step(1.0, 0.80, np.hypot(x / 0.25, (y - lips) / 0.105))
    worn = step(0.62, 0.68, fbm(v0, 9, 5, 21) + 0.10 * step(0.2, 0.9, face.curve(6)))
    lacquer = np.clip(np.maximum.reduce([brow, socket, tear, lip, seal]) * out, 0, 1) * (1 - worn)
    face.paint(mix(vec(0.085, 0.018, 0.17), vec(0.17, 0.035, 0.30), fbm(v0, 12, 3, 6)), lacquer)
    face.carve(0.004 * lacquer)
    low = face.soft(face.curve(20), 6)
    face.paint(vec(0.36, 0.26, 0.22), 0.45 * step(0.0, -0.9, low) * (1 - lacquer))
    face.paint(vec(0.20, 0.13, 0.10), np.clip(0.55 * fine + chip * 0.8, 0, 1))
    face.paint(vec(0.02, 0.012, 0.015), np.clip(deep * 1.2 + step(0.15, -0.25, face.n[:, 2]) * 0.92, 0, 1))
    thread = []
    for i, sx in enumerate((-0.21, -0.13, -0.045, 0.045, 0.13, 0.21)):
        lean, z0 = 0.022 * (-1) ** i, front(sx, lips)
        c = spline([(sx - lean, lips + 0.105, front(sx, lips + 0.10) - 0.025), (sx - lean * 0.7, lips + 0.07, z0 + 0.020), (sx, lips, z0 + 0.035), (sx + lean * 0.7, lips - 0.07, z0 + 0.018), (sx + lean, lips - 0.115, front(sx, lips - 0.11) - 0.025)], 60)
        t = solid(lambda p: rod(p, c, 0.0165), c.min(0) - 0.03, c.max(0) + 0.03, 0.005, shine=0.15, keep=60, detail=0.8)
        t.colour[:] = vec(0.12, 0.015, 0.02)
        t.shade(0.55 + 0.75 * (np.sin(t.v[:, 1] * 190 + t.v[:, 0] * 150) > 0))
        thread.append(t)
    eyes = [lit(solid(lambda p: ball(p, (k * ex, ey, front(ex + 0.22, ey) - 0.16), (0.115, 0.075, 0.075)), (k * ex - 0.14, ey - 0.1, -0.2), (k * ex + 0.14, ey + 0.1, 0.8), 0.012, shine=0, glow=1.0, keep=90, detail=0.4), (0.9, 0.7, 1.0)) for k in (-1, 1)]
    return [face, *thread, *eyes]


# ------------------------------------------------------------------ horn


def horned():
    """The skull of a buffalo, and horns that kept growing."""

    def skull(p):
        q = mirror(p)
        f = ball(p, (0, 0.16, -0.10), (0.40, 0.36, 0.34))
        f = smin(f, blade(p, bezier((0, 0.35, 0.10), (0, -0.30, 0.34), (0, -1.05, 0.22)), lambda t: 0.33 - 0.17 * t, 0.62), 0.12)
        # Cheeks: a bar that leaves the eye and joins the jaw.
        f = smin(f, blade(q, bezier((0.40, -0.02, 0.02), (0.40, -0.30, 0.16), (0.20, -0.72, 0.18)), lambda t: 0.105 - 0.04 * t, 0.8), 0.06)
        f = smin(f, blade(q, bezier((0.13, 0.20, 0.32), (0.34, 0.22, 0.28), (0.46, 0.02, 0.06)), 0.070, 0.8), 0.06)
        f = smin(f, blade(q, bezier((0.09, -1.02, 0.20), (0.13, -1.28, 0.20), (0.085, -1.46, 0.10)), lambda t: 0.105 - 0.035 * t, 0.62), 0.05)
        f = smax(f, -ball(turned(q, "z", 0.5, (0.32, -0.01, 0)), (0.32, -0.01, 0.30), (0.150, 0.125, 0.25)), 0.03)
        # The nose: a long opening, split by a thin wall, under two blades of bone.
        f = smax(f, -blade(q, bezier((0.075, -0.70, 0.40), (0.10, -0.95, 0.38), (0.055, -1.18, 0.34)), lambda t: 0.078 * np.sin(np.pi * np.clip(0.12 + 0.80 * t, 0, 1)) + 0.004, 1.6), 0.02)
        f = smin(f, blade(q, bezier((0.055, -0.20, 0.44), (0.060, -0.52, 0.45), (0.022, -0.90, 0.40)), lambda t: 0.055 * (1 - t) + 0.012, 0.5), 0.03)
        f = smax(f, -blade(q, bezier((0.27, -0.24, 0.42), (0.21, -0.42, 0.40), (0.16, -0.62, 0.38)), lambda t: 0.026 * np.sin(np.pi * t) + 0.004, 1.4), 0.03)
        f = smax(f, -ball(q, (0.20, 0.24, 0.40), (0.022, 0.030, 0.10)), 0.012)
        return smin(f, blade(q, bezier((0.20, 0.32, -0.02), (0.36, 0.38, 0), (0.50, 0.36, 0.0)), lambda t: 0.185 - 0.01 * t, 0.85), 0.05)

    head = old_bone(solid(skull, (-0.75, -1.55, -0.50), (0.75, 0.62, 0.62), 0.0095, 0.6, shine=0.35, keep=2600, detail=1.1), 1, vec(0.78, 0.62, 0.42))
    parts = [head]
    for k in range(5):
        y, x = -0.52 - 0.105 * k, 0.195 - 0.020 * k
        tooth = solid(lambda p: smin(brick(p, (x, y, 0.045), (0.036, 0.040, 0.10), 0.03), ball(p, (x, y, -0.06), (0.042, 0.046, 0.035)), 0.02), (x - 0.07, y - 0.07, -0.12), (x + 0.07, y + 0.07, 0.17), 0.006, shine=0.6, keep=50, detail=0.8)
        tooth.colour[:] = mix(vec(0.40, 0.27, 0.14), vec(0.80, 0.72, 0.54), step(0.12, -0.05, tooth.v[:, 2]))
        parts += [tooth, tooth.twin()]
    path = spline([(0.40, 0.38, 0.00), (0.72, 0.36, 0.03), (1.10, 0.48, 0.08), (1.36, 0.86, 0.16), (1.30, 1.32, 0.26), (1.02, 1.66, 0.34), (0.80, 1.80, 0.34)], 400)
    width = lambda t: 0.205 * (1 - 0.35 * t) * np.clip(1 - t, 0, 1) ** 0.45 + 0.004
    horn = solid(lambda p: blade(p, path, width, 0.80), (0.3, 0.05, -0.30), (1.65, 1.95, 0.60), 0.010, 0.5, shine=0.62, keep=950, detail=0.95)
    t = cKDTree(path).query(horn.v)[1] / 399
    side = np.arctan2(horn.v[:, 2] - path[(t * 399).astype(int), 2], np.linalg.norm(horn.v[:, :2] - path[(t * 399).astype(int), :2], axis=1))
    beat = (t * 26 + 0.5 * fbm(horn.v, 3, 2, 4)) % 1
    ridge = np.where(beat < 0.75, beat / 0.75, (1 - beat) / 0.25) * step(0.86, 0.45, t)
    fibre = fbm(np.c_[t * 1.5, np.sin(side), np.cos(side)], 9, 4, 6, 0.7)
    horn.carve(0.042 * (ridge - 0.5) * (1 - t) + 0.012 * (fibre - 0.5))
    horn.colour[:] = mix(vec(0.34, 0.20, 0.10), vec(0.030, 0.020, 0.018), step(0.05, 0.62, t + 0.25 * (fibre - 0.5)))
    horn.paint(vec(0.012, 0.008, 0.008), 0.80 * step(0.30, 0.02, ridge) * step(0.9, 0.5, t)).paint(vec(0.62, 0.46, 0.30), 0.45 * step(0.72, 1.0, ridge) * fibre)
    collar = solid(lambda p: np.hypot(np.linalg.norm((p - path[8])[..., 1:], axis=-1) - 0.205, p[..., 0] - 0.44) - 0.040, (0.30, 0.05, -0.32), (0.60, 0.75, 0.36), 0.011, shine=0.3, keep=170, detail=0.8)
    old_bone(collar.carve(0.03 * (fbm(collar.v, 9, 3, 2) - 0.5)), 3, vec(0.5, 0.36, 0.22))
    parts += [horn, horn.twin(), collar, collar.twin()]
    parts += [lit(solid(lambda p: ball(p, (k * 0.30, -0.02, 0.10), 0.060), (k * 0.30 - 0.08, -0.10, 0.02), (k * 0.30 + 0.08, 0.06, 0.18), 0.012, shine=0, glow=1.0, keep=80, detail=0.4), (1, 0.8, 0.4)) for k in (-1, 1)]
    return parts


# ------------------------------------------------------------------ the Hand


def shaft(a, b, r, head=1.7, bend=0.0, seed=0, foot=None):
    """A long bone: thin in the middle, swollen at both ends, the far end split in two knuckles."""
    a, b = np.array(a, float), np.array(b, float)
    foot = head if foot is None else foot
    long = np.linalg.norm(b - a)
    way = (b - a) / long
    side = np.cross(way, (0, 0, 1.0))
    side /= np.linalg.norm(side)
    c = bezier(a, (a + b) / 2 + vec(0, 0, bend), b)
    end = r * head
    f = lambda p: np.minimum(
        smin(rod(p, c, lambda t: r * (0.82 + 0.35 * np.abs(2 * t - 1) ** 2.2)), ball(p, a + way * r * 0.5, (r * foot,) * 2 + (r * foot * 0.85,)), r * 0.9),
        smin(smin(ball(p, b - way * end * 0.7 + side * end * 0.48, end * 0.70), ball(p, b - way * end * 0.7 - side * end * 0.48, end * 0.70), r * 0.35), rod(p, c, r * 0.95), r * 0.9))
    lo, hi = np.minimum(a, b) - r * 2.4, np.maximum(a, b) + r * 2.4
    return f, lo - vec(0, 0, abs(bend)), hi + vec(0, 0, abs(bend))


SINEW = vec(0.36, 0.045, 0.035)


def sinew(points, r, keep=90):
    c = spline(points, 80)
    s = solid(lambda p: blade(p, c, lambda t: r * (0.75 + 0.5 * np.abs(2 * t - 1)), 0.45), c.min(0) - 2 * r, c.max(0) + 2 * r, max(0.007, r * 0.22), shine=0.5, keep=keep, detail=0.6)
    line = fbm(s.v, 22, 3, 5, 0.6)
    s.carve(r * 0.35 * (line - 0.5))
    s.colour[:] = mix(SINEW * 0.35, mix(SINEW, vec(0.72, 0.52, 0.42), 0.45), line)
    return s


FLESHED = vec(0.80, 0.68, 0.54)


def palm():
    """The bones of a hand as large as a house, held by what is left of its tendons, and an eye where a palm should be."""
    parts, bones = [], []
    roots = [(-0.34, -0.62), (-0.13, -0.56), (0.09, -0.57), (0.30, -0.64)]
    tips = [(-0.62, 0.60), (-0.22, 0.72), (0.20, 0.72), (0.60, 0.60)]
    for i, ((x0, y0), (x1, y1)) in enumerate(zip(roots, tips)):
        bones.append((*shaft((x0, y0, 0.0), (x1, y1 + 0.05, 0.0), 0.082, 1.75, 0.10, i), 620))
    bones.append((*shaft((-0.42, -0.72, 0.06), (-0.90, -0.02, 0.14), 0.088, 1.6, 0.06, 5), 460))
    bones.append((*shaft((-0.20, -2.28, 0.0), (-0.17, -1.10, 0.02), 0.115, 1.75, 0.05, 6, 1.35), 560))
    bones.append((*shaft((0.21, -2.28, 0.0), (0.21, -1.08, -0.02), 0.085, 1.55, -0.04, 7, 1.7), 480))
    for i, (x, y, z, a, b, c) in enumerate(((-0.33, -0.80, 0.02, 0.13, 0.12, 0.12), (-0.12, -0.75, 0.04, 0.12, 0.13, 0.12), (0.09, -0.76, 0.03, 0.12, 0.13, 0.13), (0.29, -0.82, 0.0, 0.12, 0.12, 0.12), (-0.24, -0.99, 0.0, 0.15, 0.12, 0.13), (0.03, -0.98, 0.02, 0.14, 0.12, 0.13), (0.24, -1.01, -0.01, 0.11, 0.11, 0.12))):
        bones.append((lambda p, k=(x, y, z, a, b, c), i=i: ball(p, k[:3], k[3:]) + 0.05 * (fbm(p, 5, 2, i) - 0.5), vec(x - a - 0.05, y - b - 0.05, z - c - 0.05), vec(x + a + 0.05, y + b + 0.05, z + c + 0.05), 130))
    for i, (f, lo, hi, keep) in enumerate(bones):
        parts.append(old_bone(solid(f, lo, hi, 0.0125, 0.5, shine=0.35, keep=keep), i, FLESHED, 0.8))
    for (x0, y0), (x1, y1) in zip(roots, tips):
        parts.append(sinew([(x0 * 0.7, -1.02, 0.12), (x0, y0 + 0.05, 0.14), ((x0 + x1) / 2, (y0 + y1) / 2, 0.21), (x1, y1 - 0.08, 0.13)], 0.026))
    for a, b in (((-0.34, 0.0), (-0.12, 0.10)), ((-0.10, 0.12), (0.12, 0.10)), ((0.12, 0.08), (0.36, 0.0)), ((-0.62, -0.42), (-0.27, -0.28))):
        parts.append(sinew([(*a, 0.06), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.10, 0.02), (*b, 0.06)], 0.034, 80))
    parts += [sinew([(-0.28, -1.15, 0.13), (0.0, -1.06, 0.16), (0.30, -1.13, 0.10)], 0.040), sinew([(-0.10, -1.9, 0.04), (0.02, -1.6, 0.02), (0.14, -1.35, 0.03)], 0.030)]
    eye = solid(lambda p: ball(p, (0, -0.04, 0.05), (0.17, 0.17, 0.13)), (-0.2, -0.25, -0.1), (0.2, 0.17, 0.2), 0.010, shine=0.9, glow=0.9, keep=160, detail=0.6)
    r = np.hypot(eye.v[:, 0], eye.v[:, 1] + 0.04)
    eye.colour[:] = (1, 0.75, 0.6)
    eye.paint(vec(0.95, 0.16, 0.05), step(0.095, 0.08, r)).paint(vec(0, 0, 0), step(0.045, 0.036, r))
    return [*parts, eye]


def phalanx():
    f, lo, hi = shaft((0, 0.0, 0), (0, 1.04, 0), 0.098, 1.75, 0.05, 1, 1.75)
    bone = old_bone(solid(f, lo, hi, 0.010, 0.5, shine=0.35, keep=520), 11, FLESHED, 0.9)
    return [bone, sinew([(0.02, 0.10, 0.15), (0.03, 0.5, 0.16), (-0.02, 0.95, 0.17)], 0.024, 80), sinew([(-0.10, 0.16, 0.06), (-0.13, 0.45, 0.05), (-0.12, 0.86, 0.06)], 0.018, 60)]


def claw():
    """The last bone of a finger, and the black nail that went on growing."""
    f, lo, hi = shaft((0, 0.0, 0), (0, 0.62, 0.08), 0.10, 1.1, 0.03, 2, 1.7)
    bone = old_bone(solid(f, lo, hi, 0.010, 0.5, shine=0.35, keep=300), 12, FLESHED, 0.9)
    path = spline([(0, 0.40, 0.10), (0, 0.72, 0.16), (0, 1.04, 0.06), (0, 1.36, -0.30)], 200)
    nail = solid(lambda p: smax(blade(p, path, taper(0.175, 0.3, 0.75), 0.80), -blade(p, path + (0, -0.06, -0.10), taper(0.10, 0.3, 0.8), 1.0), 0.02), (-0.22, 0.2, -0.40), (0.22, 1.42, 0.36), 0.009, 0.4, shine=0.9, keep=420)
    line = fbm(nail.v * (6, 0.8, 1), 4, 4, 3, 0.7)
    nail.carve(0.012 * (line - 0.5))
    nail.colour[:] = mix(vec(0.10, 0.045, 0.040), vec(0.018, 0.012, 0.018), step(0.45, 0.95, nail.v[:, 1]))
    nail.paint(vec(0.42, 0.26, 0.18), 0.40 * step(0.60, 0.85, line))
    return [bone, nail]


# ------------------------------------------------------------------ those who walk


def pilgrim():
    """A penitent who gave up everything but the bones, nailed to a halo of tarnished gold."""
    pale = vec(0.66, 0.60, 0.58)
    head = old_bone(solid(lambda p: skull((p - (0, 1.0, 0.10)) / 0.74, 0.05) * 0.74, (-0.36, 0.52, -0.36), (0.36, 1.42, 0.50), 0.0062, 0.5, shine=0.4, keep=1300, detail=1.5), 4, pale, 0.8)
    parts = [head]
    spine = spline([(0, 0.62, -0.06), (0, 0.30, 0.04), (0, -0.30, 0.06), (0, -0.95, -0.02), (0, -1.72, -0.12)], 300)

    def column(p):
        d, i = cKDTree(spine).query(p)
        t = i / 299
        k = np.clip(np.round(t * 15 - 0.5), 0, 14)
        beat = np.abs(t * 15 - 0.5 - k) * 2
        size = 1.15 - 0.80 * t
        f = d - size * (0.115 - 0.035 * step(0.55, 0.95, beat))
        q = mirror(p)
        for j in range(12):
            c = spine[int((j + 0.5) / 15 * 299)]
            w = 0.20 * (1.15 - 0.80 * (j + 0.5) / 15)
            f = smin(f, blade(q, bezier(c + (0.05, 0, 0), c + (w * 0.8, 0.01, 0.02), c + (w * 1.3, -0.05, 0.0)), lambda t: 0.040 * (1 - 0.6 * t), 0.8), 0.03)
            f = smin(f, blade(p, bezier(c + (0, 0, 0.06), c + (0, -0.02, 0.14), c + (0, -0.08, 0.16)), lambda t: 0.036 * (1 - 0.6 * t), 0.8, 0), 0.03)
        return f

    parts.append(old_bone(solid(column, (-0.36, -1.80, -0.30), (0.36, 0.72, 0.34), 0.0105, 0.5, shine=0.35, keep=1100), 5, pale, 0.4))
    for i, (y, l, drop, w) in enumerate(((0.62, 0.95, 1.02, 0.078), (0.28, 1.22, 1.38, 0.086), (-0.12, 1.05, 1.42, 0.078), (-0.52, 0.72, 1.22, 0.068))):
        c = bezier((0.06, y, -0.02), (l * 0.8, y + 0.42, -0.12), (l * 1.18, y - drop * 0.4, 0.28), (l * 0.38, y - drop, 0.62), n=300)
        rib = solid(lambda p: blade(p, c, lambda t: w * (1.05 - 0.55 * t) * np.clip((1 - t) * 6, 0, 1) ** 0.5 + 0.004, 0.62), c.min(0) - 0.12, c.max(0) + 0.12, 0.0105, 0.4, shine=0.35, keep=230)
        old_bone(rib, 6 + i, pale, 0.9)
        parts += [rib, rib.twin()]
    at = vec(0, 1.05, -0.16)

    def halo(p):
        r, a = np.hypot(p[..., 0], p[..., 1] - at[1]), np.arctan2(p[..., 1] - at[1], p[..., 0])
        z = p[..., 2] - at[2]
        ring = np.maximum(np.abs(r - 0.80) - 0.072, np.abs(z) - 0.018)
        ring = np.minimum(ring, np.hypot(np.minimum(np.abs(r - 0.875), np.abs(r - 0.728)), z) - 0.024)
        k = np.abs((a / (2 * math.pi) * 48 + 0.5) % 1 - 0.5) * 2 * math.pi / 48 * r
        ring = np.minimum(ring, np.sqrt(k**2 + (r - 0.80) ** 2 + (z - 0.015) ** 2) - 0.022)
        for j in range(-1, 10):
            b = math.pi * j / 8
            w = vec(math.cos(b), math.sin(b), 0)
            ring = np.minimum(ring, rod(p, bezier(at + w * 0.70, at + w * 1.07), lambda t: 0.028 * (1 - t) + 0.006))
            ring = np.minimum(ring, ball(p, at + w * 0.80 + (0, 0, 0.03), (0.050, 0.050, 0.022)))
        torn = 0.05 * (fbm(p, 9, 3, 3) - 0.5)
        return smax(ring, -(p[..., 1] - 0.74 + torn), 0.01)

    parts.append(brass(solid(halo, (-1.1, 0.66, -0.24), (1.1, 2.16, -0.05), 0.0095, 0.3, shine=0.9, keep=1000, detail=0.9), 3))
    # A stole, violet, eaten by the years.
    for k in (-1, 1):
        c = spline([(k * 0.05, 0.60, -0.20), (k * 0.24, 0.62, 0.0), (k * 0.22, 0.30, 0.22), (k * 0.235, -0.35, 0.22), (k * 0.25, -0.95 - 0.12 * k, 0.12)], 200)

        def strip(p):
            d, i = cKDTree(c).query(p)
            e = p - c[i]
            t = i / 199
            wide = 0.075 + 0.045 * t
            f = np.maximum(np.abs(e[..., 0]) - wide, np.hypot(e[..., 1], e[..., 2]) - 0.016)
            return np.maximum(f, 0.7 * (t - 0.90 - 0.10 * fbm(p, 14, 2, 4)) * (t > 0.6))

        s = cloth(solid(strip, c.min(0) - 0.15, c.max(0) + 0.15, 0.0088, 0.7, shine=0.1, keep=260), vec(0.21, 0.055, 0.34), 5, 90)
        t = cKDTree(c).query(s.v)[1] / 199
        x = np.abs(s.v[:, 0] - c[(t * 199).astype(int), 0])
        cross = np.maximum(step(0.018, 0.010, x) * step(0.16, 0.15, np.abs(t - 0.76) * 3), step(0.05, 0.04, x) * step(0.018, 0.012, np.abs(t - 0.735)))
        s.paint((0.80, 0.55, 0.18), np.maximum(cross, step(0.014, 0.008, np.abs(x - (0.060 + 0.045 * t)))) * 0.9)
        parts.append(s)
    parts.append(lit(solid(lambda p: ball(p, (0, -0.15, 0.32), (0.16, 0.20, 0.15)), (-0.2, -0.4, 0.1), (0.2, 0.1, 0.5), 0.014, shine=0, glow=1.0, keep=150, detail=0.3), (1, 0.9, 0.7)))
    parts += [lit(solid(lambda p: ball(p, (k * 0.10, 0.982, 0.27), 0.034), (k * 0.10 - 0.05, 0.93, 0.2), (k * 0.10 + 0.05, 1.03, 0.33), 0.008, shine=0, glow=1.0, keep=60, detail=0.3)) for k in (-1, 1)]
    return parts


def lantern():
    """A brass censer that shelters the others, with an ember in its cage."""
    turn = lambda q: spline([(r, y, 0) for y, r in q], 260)[:, [1, 0]]
    cap = lathe(turn([(0.50, 0.40), (0.53, 0.44), (0.57, 0.42), (0.62, 0.30), (0.70, 0.27), (0.78, 0.24), (0.84, 0.15), (0.90, 0.10), (0.96, 0.12), (1.0, 0.08), (1.06, 0.045)]), 240, shine=0.9, keep=520)
    cup = lathe(turn([(-1.72, 0.004), (-1.55, 0.030), (-1.34, 0.050), (-1.20, 0.10), (-1.10, 0.075), (-1.02, 0.09), (-0.94, 0.20), (-0.80, 0.31), (-0.68, 0.36), (-0.62, 0.42), (-0.58, 0.44), (-0.55, 0.40)]), 240, shine=0.9, keep=620)
    parts = []
    for p in (cap, cup):
        a, y = np.arctan2(p.v[:, 0], p.v[:, 2]), p.v[:, 1]
        r = np.hypot(p.v[:, 0], p.v[:, 2])
        lobes = np.abs(np.sin(a * 8)) ** 0.7
        p.carve(0.020 * (lobes - 0.5) * step(0.14, 0.26, r) * step(0.42, 0.36, r))
        p.carve(0.008 * step(0.45, 0.5, np.abs(np.sin(a * 24))) * step(0.405, 0.42, r))
        parts.append(brass(p, 2))

    def cage(p):
        s, _ = around(p, 8)
        f = blade(s, bezier((0, 0.56, 0.38), (0, 0.40, 0.70), (0, -0.40, 0.70), (0, -0.60, 0.38)), lambda t: 0.040 + 0.010 * np.cos(t * 6 * math.pi), 0.7, 0)
        r = np.hypot(p[..., 0], p[..., 2])
        f = smin(f, np.hypot(r - 0.617, p[..., 1] + 0.02) - 0.034, 0.012)
        f = smin(f, np.maximum(np.abs(r - 0.617) - 0.016, np.abs(p[..., 1] + 0.02) - 0.075), 0.01)
        f = smin(f, np.hypot(r - 0.555, p[..., 1] - 0.27) - 0.021, 0.01)
        f = smin(f, np.hypot(r - 0.555, p[..., 1] + 0.31) - 0.021, 0.01)
        f = smin(f, ball(s, (0, -0.02, 0.655), 0.052), 0.008)
        half, _ = around(p, 8, turn=math.pi / 8)
        return smin(f, blade(half, bezier((0, 0.27, 0.555), (0, 0.13, 0.63), (0, 0.0, 0.617)), 0.018, 0.8), 0.01)

    parts.append(brass(solid(cage, (-0.76, -0.70, -0.76), (0.76, 0.66, 0.76), 0.0115, 0.4, shine=0.9, keep=2300), 4))

    def thorns(p):
        s, _ = around(p, 8, turn=0.2)
        f = blade(s, bezier((0, 0.72, 0.22), (0, 0.92, 0.42), (0, 1.22, 0.34)), taper(0.050), 0.8)
        s, _ = around(p, 4, turn=0.4)
        return np.minimum(f, blade(s, bezier((0, -0.72, 0.30), (0, -0.98, 0.66), (0, -1.46, 0.50)), taper(0.055), 0.8))

    parts.append(brass(solid(thorns, (-0.72, -1.52, -0.72), (0.72, 1.28, 0.72), 0.0125, 0.3, shine=0.9, keep=760, detail=0.6), 5))

    def chain(p):
        f = np.full(p.shape[:-1], 9.0)
        for j in range(6):
            q = turned(p, "y", (j % 2) * math.pi / 2 + 0.5) - (0, 1.10 + j * 0.118, 0)
            long = np.maximum(np.abs(q[..., 1]) - 0.038, 0)
            f = np.minimum(f, np.hypot(np.hypot(q[..., 0], long) - 0.040, q[..., 2]) - 0.0165)
        return f

    parts.append(steel(solid(chain, (-0.09, 1.0, -0.09), (0.09, 1.82, 0.09), 0.0062, 0.3, shine=0.7, keep=420, detail=0.5), rust=0.3))
    core = solid(lambda p: ball(p, (0, -0.04, 0), (0.25, 0.32, 0.25)) + 0.10 * (fbm(p, 4, 3, 2) - 0.5), (-0.35, -0.45, -0.35), (0.35, 0.36, 0.35), 0.016, shine=0, glow=1.0, keep=260, detail=0.5)
    ember = fbm(core.v, 6, 4, 3)
    core.colour[:] = mix(vec(1.0, 0.42, 0.10), vec(1.0, 0.92, 0.62), step(0.35, 0.65, ember))
    return [*parts, core]


def bell():
    """Bronze cast on somebody: the face is pressed from inside, the rim bites."""
    outline = [(-0.97, 0.86), (-0.985, 0.94), (-0.95, 0.985), (-0.84, 0.93), (-0.70, 0.815), (-0.50, 0.725), (-0.20, 0.645), (0.10, 0.60), (0.38, 0.555), (0.56, 0.50), (0.70, 0.41), (0.79, 0.28), (0.83, 0.12), (0.835, 0.002)]
    body = lathe(spline([(r, y, 0) for y, r in outline], 420)[:, [1, 0]], 560, shine=0.85, keep=2300)
    inner = lathe(spline([(r, y, 0) for y, r in [(0.70, 0.002), (0.66, 0.25), (0.45, 0.44), (0.0, 0.52), (-0.55, 0.64), (-0.88, 0.78), (-0.97, 0.86)]], 120)[:, [1, 0]], 160, shine=0.3, keep=260, detail=0.35)
    v = body.v
    a, y = np.arctan2(v[:, 0], v[:, 2]), v[:, 1]
    r = np.hypot(v[:, 0], v[:, 2])
    high = relief(dict(sex="male", age=55, origin={"caucasian": 0.7, "african": 0.3}, muscle=0.2, weight=-0.7, shape={"nose/nose-hump": 0.6, "cheek/*-cheek-bones": 0.8}), {"jaw": [("x", 16)]})
    fx, fy = np.sin(a) * r / 0.60, (y + 0.06) / 0.62
    depth = high(fx, fy) * (v[:, 2] > 0)
    # Only the middle of the face comes out of the metal, and its edge melts into it.
    hold = step(0.86, 0.42, np.hypot(fx, fy * 0.80)) * (v[:, 2] > 0)
    body.carve(0.34 * depth * hold)
    # The light mesh must follow the face: it is large.
    body.base = body.v.copy()
    band = lambda h, w: step(w, w * 0.6, np.abs(y - h))
    body.carve(0.022 * (band(-0.72, 0.016) + band(-0.64, 0.012) + band(0.50, 0.016) + band(0.42, 0.010)) * (1 - hold))
    letters = step(0.46, 0.54, fbm(np.c_[a * 5, y * 6, 0 * a], 3.2, 2, 9)) * step(0.20, 0.35, np.abs(np.sin(a * 21))) * band(-0.555, 0.045)
    arcs = step(0.10, 0.05, np.abs(np.hypot((a * 9 / math.pi + 0.5) % 1 - 0.5, (y - 0.29) * 5) - 0.42)) * (y > 0.27) * (y < 0.40)
    body.carve(0.013 * (letters + arcs) * (1 - hold) + 0.006 * (fbm(v, 9, 4, 3) - 0.5))
    crack = np.abs(a + 0.95 + 0.25 * (fbm(v, 5, 4, 8) - 0.5)) * r
    split = step(0.016, 0.004, crack) * step(-0.15, -0.35, y)
    body.carve(-0.03 * split)
    bronze(body, 1, 0.52).paint((0.02, 0.014, 0.01), split)
    bronze(inner, 2, 0.3).shade(0.25)
    parts = [body, inner]
    for j in range(18):
        b = 2 * math.pi * j / 18
        long, lean = 0.15 + 0.05 * math.sin(j * 2.4), 0.12 * math.sin(j * 5.1)

        def tooth(p):
            q = turned(p, "y", b) - (0, -0.96, 0.915)
            f = ball(q, (lean * 0.1, -0.04, 0), (0.082, 0.115, 0.066))
            f = smin(f, ball(q, (lean * 0.2, -long * 0.75, 0.004), (0.070, 0.090, 0.040)), 0.05)
            return f

        c = vec(math.sin(b) * 0.915, -1.02, math.cos(b) * 0.915)
        t = solid(tooth, c - (0.13, 0.17, 0.13), c + (0.13, 0.17, 0.13), 0.010, 0.4, shine=0.75, keep=56, detail=0.7 if math.cos(b) > -0.2 else 0.35)
        old_bone(t, j, vec(0.80, 0.70, 0.50), 0.8, 0.3).paint(vec(0.30, 0.15, 0.05), 0.75 * step(-0.99, -0.92, t.v[:, 1]))
        parts.append(t)

    def ring(p):
        f = np.hypot(np.hypot(p[..., 0], p[..., 1] - 1.12) - 0.16, p[..., 2]) - 0.050
        q = mirror(p)
        f = smin(f, blade(q, bezier((0.20, 0.78, 0), (0.22, 0.98, 0), (0.06, 1.0, 0)), 0.045, 0.9), 0.03)
        return smin(f, ball(p, (0, 0.86, 0), (0.17, 0.09, 0.14)), 0.03)

    parts.append(bronze(solid(ring, (-0.32, 0.74, -0.2), (0.32, 1.36, 0.2), 0.0095, 0.4, shine=0.85, keep=420, detail=0.7), 3, 0.4))
    clap = solid(lambda p: np.minimum(ball(p, (0, -1.14, 0), 0.19), rod(p, bezier((0, 0.5, 0), (0, -1.0, 0)), 0.035)), (-0.22, -1.36, -0.22), (0.22, 0.55, 0.22), 0.014, shine=0, glow=1.0, keep=220, detail=0.3)
    return [*parts, lit(clap, (0.8, 1, 0.95))]


def weaver():
    """A seamstress made of what she used: a porcelain head, a corset with its bones showing, eight needles for legs."""
    v, tri, at = human(dict(sex="female", age=22, origin={"asian": 0.6, "caucasian": 0.4}, weight=-0.6, shape={"head/head-round": 0.7, "forehead/forehead-nubian": 0.4}))
    eye = (at["eye.L"] + at["eye.R"]) / 2
    v = (v - eye) * 0.255 + (0, 0.80, 0.24)
    v, tri = cut(v, tri, v[:, 1] > 0.46)
    head = Part(v, tri, shine=0.9, keep=1050, detail=1.5)
    porcelain(head, 3)
    x, y, z = head.base.T
    ex = abs(at["eye.L"][0]) * 0.255
    fr = step(0.02, 0.10, z)
    hole = step(1.0, 0.75, np.hypot((np.abs(x) - ex) / 0.056, (y - 0.80) / 0.030)) * fr
    head.paint((0.30, 0.03, 0.06), 0.9 * step(1.0, 0.7, np.hypot(x / 0.045, (y - 0.625) / 0.026)) * fr).paint((0.75, 0.25, 0.25), 0.30 * step(0.09, 0.02, np.hypot(np.abs(x) - ex - 0.03, y - 0.70)) * fr)
    split = np.abs(x + 0.05 * (fbm(head.base, 8, 3, 4) - 0.5) - 0.01) + 9 * (z < 0)
    head.paint((0.02, 0.01, 0.015), np.maximum(hole, step(0.011, 0.005, split) * step(0.62, 0.70, y))).carve(-0.015 * hole)
    brow = step(0.011, 0.006, np.abs(y - 0.862 - 0.02 * np.cos((np.abs(x) - ex) * 20))) * step(0.055, 0.045, np.abs(np.abs(x) - ex)) * fr
    head.paint((0.05, 0.02, 0.03), brow)

    def hair(p):
        f = ball(p, (0, 0.90, 0.04), (0.232, 0.225, 0.215))
        f = smax(f, -ball(p, (0, 0.72, 0.36), (0.20, 0.25, 0.24)), 0.02)
        q = mirror(p)
        f = smin(f, ball(q, (0.20, 1.00, -0.02), (0.115, 0.105, 0.10)), 0.02)
        return f

    bun = solid(hair, (-0.36, 0.64, -0.22), (0.36, 1.16, 0.30), 0.0068, 0.5, shine=0.6, keep=520)
    q = bun.v - (0, 0.95, 0.1)
    s = np.where(np.abs(q[:, 0]) > 0.17, np.hypot(np.abs(q[:, 0]) - 0.20, q[:, 1] - 0.05) * 230, np.abs(q[:, 0]) * 260)
    bun.carve(0.004 * np.sin(s + 5 * fbm(bun.v, 6, 3, 2)))
    bun.colour[:] = mix(vec(0.018, 0.010, 0.016), vec(0.14, 0.055, 0.085), 0.5 + 0.5 * np.sin(s))
    pins = steel(solid(lambda p: np.minimum(blade(mirror(p), bezier((0.10, 0.98, 0.02), (0.36, 1.14, 0), (0.46, 0.92, -0.04)), taper(0.034), 0.8), ball(mirror(p), (0.10, 1.07, 0.10), 0.030)), (-0.5, 0.84, -0.12), (0.5, 1.18, 0.16), 0.0085, 0.3, shine=0.9, keep=220, detail=0.4), (0.62, 0.48, 0.24), 0.1)
    shape = lambda y: np.interp(y, (-1.0, -0.78, -0.55, -0.30, -0.05, 0.22, 0.40, 0.52), (0.012, 0.085, 0.165, 0.150, 0.145, 0.215, 0.185, 0.075))
    trunk = cloth(solid(lambda p: (np.hypot(p[..., 0], (p[..., 2] - 0.02) * 1.15) - shape(p[..., 1])) * 0.8, (-0.26, -1.0, -0.24), (0.26, 0.56, 0.28), 0.0070, 1.2, shine=0.45, keep=760, detail=1.2), vec(0.36, 0.045, 0.11), 3, 120)
    x, y, z = trunk.base.T
    a = np.arctan2(x, z)
    gap = step(0.050, 0.030, np.abs(x)) * (z > 0)
    lace = np.minimum(np.abs(((y * 13 + x * 9) % 1) - 0.5), np.abs(((y * 13 - x * 9) % 1) - 0.5))
    trunk.paint((0.02, 0.008, 0.012), gap * 0.9).paint((0.86, 0.72, 0.50), step(0.10, 0.05, lace) * step(0.062, 0.055, np.abs(x)) * (z > 0))
    trunk.paint((0.90, 0.68, 0.28), 0.8 * step(0.06, 0.03, np.abs((a * 7 / math.pi + 0.5) % 1 - 0.5)) * step(0.03, 0.06, np.abs((y * 24) % 1 - 0.5)) * (1 - gap))
    parts = [head, bun, pins, trunk]
    bones = []
    for j in range(5):
        y0, w = 0.30 - 0.125 * j, 0.25 - 0.018 * j
        c = bezier((0.02, y0 - 0.01, -0.20), (w * 1.25, y0 + 0.05, -0.14), (w * 1.15, y0 - 0.02, 0.20), (0.055, y0 - 0.075, 0.225))
        b = solid(lambda p: blade(p, c, lambda t: 0.024 * (1.1 - 0.4 * t), 0.7, 1), c.min(0) - 0.04, c.max(0) + 0.04, 0.0072, 0.3, shine=0.4, keep=90, detail=0.8)
        old_bone(b, j, BONE, 0.3, 0.3)
        bones += [b, b.twin()]
    parts += bones
    for i, (y, l, up, down) in enumerate(((0.34, 1.05, 0.95, 0.55), (0.14, 1.32, 0.62, -0.35), (-0.08, 1.22, 0.30, -1.10), (-0.30, 0.86, 0.02, -1.50))):
        knee = vec(l * 0.72, y + up * 0.62, 0.22)
        c1 = bezier((0.10, y, 0), (l * 0.40, y + up * 0.75, 0.16), knee)
        c2 = bezier(knee, (l * 1.10, y + (up + down) * 0.38, 0.12), (l * 1.02, y + down, -0.05))
        arm = solid(lambda p: smin(blade(p, c1, lambda t: 0.050 - 0.014 * t + 0.010 * np.cos(t * 30) * (t < 0.3), 0.8), ball(p, knee, 0.060), 0.02), c1.min(0) - 0.08, c1.max(0) + 0.08, 0.0098, 0.3, shine=0.6, keep=140, detail=0.7)
        enamel(arm, vec(0.055, 0.020, 0.035), i, 0.25, (0.6, 0.45, 0.2))
        turns = step(0.075, 0.068, np.linalg.norm(arm.v - knee, axis=1))
        arm.carve(0.008 * np.sin(arm.v[:, 1] * 300) * turns).paint((0.62, 0.10, 0.16), 0.95 * turns).shade(1 - 0.35 * turns * (np.sin(arm.v[:, 1] * 300) < 0))
        pin = solid(lambda p: smax(blade(p, c2, taper(0.046, power=0.55), 0.85), -blade(p, c2[6:22] + (0, 0, 0.03), 0.012, 0.9), 0.004), c2.min(0) - 0.07, c2.max(0) + 0.07, 0.0085, 0.3, shine=1.0, keep=130, detail=0.7)
        steel(pin, (0.56, 0.58, 0.64), 0.05, i, 0)
        parts += [arm, arm.twin(), pin, pin.twin()]
    core = solid(lambda p: ball(p, (0, -0.42, 0.17), (0.070, 0.15, 0.060)), (-0.1, -0.6, 0.06), (0.1, -0.24, 0.26), 0.010, shine=0, glow=1.0, keep=100, detail=0.4)
    eyes = [lit(solid(lambda p: ball(p, (k * ex, 0.80, float(z0)), (0.030, 0.014, 0.016)), (k * ex - 0.04, 0.77, z0 - 0.03), (k * ex + 0.04, 0.83, z0 + 0.03), 0.006, shine=0, glow=1.0, keep=40, detail=0.3)) for k, z0 in ((s, head.base[(np.abs(np.abs(head.base[:, 0]) - ex) < 0.012) & (np.abs(head.base[:, 1] - 0.80) < 0.012)][:, 2].max()) for s in (-1, 1))]
    return [*parts, lit(core, (1, 0.7, 0.8)), *eyes]


def quill():
    """A pen that draws the scenery: a real feather, barred and torn, on a split nib of gold."""
    spine = spline([(0, -0.98, 0), (0.03, -0.30, 0.04), (0.04, 0.45, 0.04), (0.16, 1.15, -0.02), (0.46, 1.78, -0.12)], 400)
    way = np.gradient(spine, axis=0)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    tree = cKDTree(spine)
    shaft_ = solid(lambda p: rod(p, spine, lambda t: 0.052 * (1 - t) ** 0.8 + 0.006), spine.min(0) - 0.08, spine.max(0) + 0.08, 0.0085, 0.3, shine=0.7, keep=300, detail=0.8)
    shaft_.colour[:] = mix(vec(0.80, 0.70, 0.54), vec(0.36, 0.22, 0.13), step(-0.2, 1.2, shaft_.v[:, 1]))

    def flat(p):
        _, i = tree.query(p)
        d = p - spine[i]
        across = d[..., 0] * way[i][..., 1] - d[..., 1] * way[i][..., 0]
        return i / 399, across, d[..., 2]

    rng = np.random.default_rng(5)
    cuts = [(k, t, w, h) for k in (-1, 1) for t, w, h in zip(rng.uniform(0.36, 0.95, 6), rng.uniform(0.004, 0.018, 6), rng.uniform(0.35, 0.95, 6))]

    def vane(p):
        t, s, z = flat(p)
        far = np.abs(s)
        u = t - far * 0.42
        wide = np.where(s > 0, 0.40, 0.29) * np.sin(math.pi * np.clip((u - 0.24) / 0.80, 0, 1) ** 0.75) ** 0.55
        wide = wide * (0.90 + 0.12 * fbm(np.stack([u * 9, np.sign(s), 0 * u], -1), 3, 3, 4))
        lift = 0.05 * (far / 0.35) ** 2 - 0.03
        f = np.maximum(np.abs(z - lift) - 0.014 * (1.15 - far / 0.45), (far - wide) * 0.6)
        for k, at_, w, h in cuts:
            f = np.where(s * k > 0, np.maximum(f, (w * np.clip((far / 0.40 - (1 - h)) / h, 0, 1) - np.abs(u - at_)) * 0.8), f)
        return np.maximum(f, 0.24 - u)

    feather = solid(vane, (-0.42, -0.45, -0.24), (0.90, 1.86, 0.16), 0.0080, 0.35, shine=0.25, keep=2000)
    t, s, z = flat(feather.v)
    u = t - np.abs(s) * 0.42
    beard = np.sin(u * 620 + 3 * fbm(feather.v, 5, 3, 2))
    feather.carve(0.0045 * beard)
    bars = step(0.05, 0.30, np.sin(u * 46 + 2.4 * (fbm(feather.v, 4, 3, 6) - 0.5)) - 0.35 + 0.5 * np.abs(s) / 0.4)
    feather.colour[:] = mix(vec(0.78, 0.70, 0.60), vec(0.17, 0.10, 0.075), 0.92 * bars)
    feather.shade(0.80 + 0.22 * beard).paint((0.9, 0.84, 0.76), 0.5 * step(0.30, 0.24, t))
    metal = lambda p: blade(p, bezier((0, -0.84, 0.0), (0, -1.20, 0.03), (0, -1.74, 0)), lambda t: 0.140 * np.sin(math.pi * np.clip(0.20 + 0.79 * t, 0, 1)) ** 0.9 + 0.004, 0.45)

    def nib(p):
        f = metal(p)
        f = smax(f, -np.maximum(np.abs(p[..., 0]) - 0.0075, p[..., 1] + 1.18), 0.003)
        f = smax(f, -(np.hypot(p[..., 0], p[..., 1] + 1.16) - 0.040), 0.008)
        return smin(f, np.maximum(np.abs(np.hypot(p[..., 0], p[..., 2]) - 0.062) - 0.018, np.abs(p[..., 1] + 0.86) - 0.11), 0.012)

    pen = solid(nib, (-0.18, -1.78, -0.10), (0.18, -0.72, 0.12), 0.0072, 0.3, shine=1.0, keep=520, detail=1.2)
    y, x = pen.v[:, 1], pen.v[:, 0]
    pen.carve(-0.006 * step(0.012, 0.006, np.abs(np.hypot(x, (y + 1.28) * 0.55) - 0.085)) * (pen.v[:, 2] > 0) - 0.005 * step(0.3, 0.1, np.abs(np.sin(y * 70))) * (y > -0.97))
    brass(pen, 3).paint((0.015, 0.008, 0.02), 0.92 * step(-1.36, -1.46, y + 0.10 * (fbm(pen.v, 9, 3, 2) - 0.5)))
    drop = lit(solid(lambda p: ball(p, (0, -1.77, 0), (0.050, 0.085, 0.050)), (-0.07, -1.88, -0.07), (0.07, -1.66, 0.07), 0.009, shine=0, glow=1.0, keep=80, detail=0.3))
    return [feather, shaft_, pen, drop]


# ------------------------------------------------------------------ names, lessons, venom


def wagon():
    """One car of the train of names: an old first class, its windows lit, its livery eaten, ribs where the walls were."""

    def frame(p):
        q = np.stack([np.abs(p[..., 0]), p[..., 1], np.abs(p[..., 2])], -1)
        f = brick(p, (0, -0.42, 0), (1.03, 0.055, 0.36), 0.015)
        f = np.minimum(f, brick(q, (0.5, -0.50, 0.30), (0.53, 0.050, 0.030), 0.008))
        # Truss rods under the floor, steps, buffers and hooks.
        f = np.minimum(f, blade(q, bezier((0.30, -0.55, 0.24), (0.16, -0.70, 0.24), (0.0, -0.70, 0.24)), 0.018, 0.9))
        f = np.minimum(f, brick(q, (0.86, -0.62, 0.40), (0.10, 0.014, 0.055), 0.005))
        f = np.minimum(f, brick(q, (0.86, -0.54, 0.365), (0.012, 0.09, 0.012), 0.004))
        f = np.minimum(f, np.maximum(np.hypot(q[..., 1] + 0.42, q[..., 2] - 0.22) - 0.030, np.abs(q[..., 0] - 1.09) - 0.07))
        f = np.minimum(f, np.maximum(np.hypot(q[..., 1] + 0.42, q[..., 2] - 0.22) - 0.075, np.abs(q[..., 0] - 1.165) - 0.016))
        return smin(f, blade(q, spline([(1.02, -0.36, 0), (1.14, -0.38, 0), (1.24, -0.30, 0), (1.25, -0.18, 0), (1.18, -0.16, 0)], 90), 0.032, 0.9), 0.01)

    def wheels(p):
        x, y, z = np.abs(p[..., 0]) - 0.52, p[..., 1] + 0.68, np.abs(p[..., 2])
        r, a = np.hypot(x, y), np.arctan2(y, x)
        f = np.maximum(np.abs(r - 0.198) - 0.026, np.abs(z - 0.31) - 0.045)
        f = np.minimum(f, np.maximum(np.abs(r - 0.225) - 0.016, np.abs(z - 0.27) - 0.012))
        k = np.abs((a / (2 * math.pi) * 10 + 0.5) % 1 - 0.5) * 2 * math.pi / 10 * r
        f = smin(f, np.maximum(np.hypot(k, z - 0.31) - 0.013, r - 0.19), 0.01)
        f = smin(f, np.maximum(r - 0.052, np.abs(z - 0.32) - 0.055), 0.01)
        f = np.minimum(f, np.maximum(r - 0.030, z - 0.32))
        # Leaf springs over each axle.
        for j in range(4):
            f = np.minimum(f, np.maximum(np.abs(p[..., 1] + 0.475 + 0.022 * j - 0.30 * x**2) - 0.009, np.maximum(np.abs(x) - 0.25 + 0.045 * j, np.abs(z - 0.41) - 0.022)))
        return np.minimum(f, brick(np.stack([x, p[..., 1], z], -1), (0, -0.60, 0.385), (0.050, 0.075, 0.018), 0.01))

    top = lambda x, z: 0.58 + 0.17 * (1 - (z / 0.36) ** 2) - 0.02 * x**2

    def roof(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], np.abs(p[..., 2])
        f = np.maximum(np.abs(y - top(x, np.minimum(z, 0.44))) * 0.75 - 0.022, np.maximum(x - 1.05, z - 0.40))
        f = np.minimum(f, brick(np.stack([x, y, z], -1), (0, 0.58, 0.40), (1.06, 0.030, 0.018), 0.006))
        f = np.minimum(f, brick(np.stack([x, y, z], -1), (0, 0.83, 0.0), (0.72, 0.055, 0.13), 0.02))
        f = np.minimum(f, brick(np.stack([x, y, z], -1), (0, 0.895, 0.0), (0.76, 0.014, 0.17), 0.006))
        for j in (0.18, 0.54):
            f = np.minimum(f, np.maximum(np.hypot(x - j, z) - 0.045, np.abs(y - 0.94) - 0.05))
            f = np.minimum(f, ball(np.stack([x, y, z], -1), (j, 0.985, 0), (0.075, 0.022, 0.075)))
        return smin(f, blade(np.stack([x, y, z], -1), spline([(0.94, 0.62, 0.10), (1.04, 0.84, 0.12), (1.00, 1.04, 0.06), (0.90, 1.14, 0.0)], 90), taper(0.055, 0.2, 0.8), 0.8), 0.02)

    def walls(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], np.abs(p[..., 2])
        side = np.stack([x, y, z], -1)
        # From the floor to the windows, planks; above, only the posts that bend like ribs.
        f = brick(side, (0, -0.24, 0.365), (1.00, 0.135, 0.018), 0.006)
        f = np.minimum(f, brick(side, (0, -0.10, 0.380), (1.02, 0.016, 0.026), 0.006))
        f = np.minimum(f, brick(side, (0, 0.47, 0.375), (1.02, 0.060, 0.022), 0.006))
        f = np.minimum(f, brick(side, (1.00, 0.06, 0), (0.018, 0.46, 0.36), 0.006))
        cell = np.abs(((x / 0.25 + 0.5) % 1) - 0.5) * 0.25
        bow = 0.385 + 0.075 * np.sin(math.pi * np.clip((y + 0.40) / 0.95, 0, 1))
        rib = np.maximum(np.hypot(cell * 1.1, z - bow) - 0.030 - 0.008 * np.cos(y * 26), np.maximum(np.abs(y - 0.08) - 0.50, x - 1.03))
        f = smin(f, rib * 0.85, 0.012)
        # Frames of the windows, and a brass bar across.
        f = np.minimum(f, np.maximum(np.abs(np.abs(((x / 0.25) % 1) - 0.5) * 0.25 - 0.095) - 0.008, np.maximum(np.abs(y - 0.16) - 0.25, np.maximum(np.abs(z - 0.372) - 0.012, x - 1.0))))
        return np.minimum(f, np.maximum(np.hypot(y - 0.06, z - 0.392) - 0.011, x - 1.0))

    box = lambda y0, y1, z: ((-1.30, y0, -z), (1.30, y1, z))
    under = steel(solid(frame, *box(-0.78, -0.10, 0.50), 0.0125, 0.3, shine=0.6, keep=800, detail=0.8), (0.20, 0.20, 0.22), 0.6, 2)
    rolling = steel(solid(wheels, (-0.84, -0.94, -0.48), (0.84, -0.40, 0.48), 0.0118, 0.3, shine=0.7, keep=2000, detail=0.7), (0.30, 0.28, 0.28), 0.55, 3)
    rolling.paint((0.55, 0.06, 0.05), 0.75 * step(0.175, 0.165, np.hypot(np.abs(rolling.v[:, 0]) - 0.52, rolling.v[:, 1] + 0.68)) * step(0.3, 0.5, fbm(rolling.v, 8, 4, 4)))
    lid = solid(roof, (-1.12, 0.50, -0.46), (1.12, 1.20, 0.46), 0.0118, 0.3, shine=0.6, keep=1100, detail=0.9)
    lid.carve(0.010 * step(0.10, 0.02, np.abs((lid.v[:, 0] * 5) % 1 - 0.5)))
    enamel(lid, (0.16, 0.20, 0.23), 4, 0.6)
    body = solid(walls, (-1.08, -0.44, -0.50), (1.08, 0.62, 0.50), 0.0105, 0.3, shine=0.65, keep=3600, detail=1.2)
    x, y, z = body.v.T
    low, high = np.abs(y + 0.24) < 0.13, np.abs(y - 0.47) < 0.055
    body.carve(-0.007 * step(0.05, 0.01, np.abs((x * 9) % 1 - 0.5)) * low * (np.abs(z) > 0.37))
    enamel(body, (0.055, 0.235, 0.30), 6, 0.42)
    gold = np.maximum(scrolls(x * 5.0, (y + 0.245) / 0.085) * (np.abs(x % 0.5 - 0.25) < 0.21), step(0.012, 0.007, np.abs(np.abs(y + 0.245) - 0.108))) * low
    signs = step(0.47, 0.53, fbm(np.c_[x * 7, y * 3, 0 * x], 3.4, 2, 5)) * step(0.030, 0.026, np.abs(y - 0.47)) * step(0.2, 0.35, np.abs(np.sin(x * 30))) * (np.abs(x) < 0.7) * high
    wear = step(0.30, 0.46, fbm(body.v, 8, 5, 9))
    body.paint((0.92, 0.66, 0.24), np.clip(gold + signs, 0, 1) * wear * (np.abs(z) > 0.37)).carve(0.004 * np.clip(gold + signs, 0, 1))
    old = step(0.45, 0.20, np.abs((x / 0.25 + 0.5) % 1 - 0.5) * 4) * step(-0.06, 0.04, y) * step(0.44, 0.38, y) * (np.abs(z) > 0.385)
    body.paint(mix(vec(0.40, 0.30, 0.19), vec(0.80, 0.68, 0.48), fbm(body.v, 9, 4, 3)), 0.9 * old)
    glow = solid(lambda p: brick(p, (0, 0.13, 0), (0.93, 0.27, 0.30), 0.05), (-0.98, -0.18, -0.34), (0.98, 0.44, 0.34), 0.020, shine=0, glow=1.0, keep=160, detail=0.7)
    # Behind the glass, those who sit there: only their shadows.
    q = glow.v
    seat = np.abs(((q[:, 0] / 0.25) % 1) - 0.5) * 0.25
    who = np.minimum(np.hypot(seat, (q[:, 1] - 0.17) * 0.85) - 0.052, np.maximum(np.hypot(seat, q[:, 1] + 0.06) - 0.10, q[:, 1] - 0.10))
    glow.colour[:] = mix(vec(1, 0.86, 0.56), vec(0.16, 0.08, 0.05), step(0.012, -0.012, who) * (np.floor(q[:, 0] / 0.25) % 3 != 1))
    return [under, rolling, lid, body, glow]


def mistress():
    """A schoolmistress. She turns her back: a bun, a shawl, a dress of the last century, and a ruler that has served."""
    s = 0.166
    pose = both({"upperarm01": [("z", -22), ("x", 10)], "lowerarm01": [("x", -62)]})
    v, tri, at = human(dict(sex="female", age=58, origin={"caucasian": 1.0}, weight=-0.7, muscle=-0.3, shape={"cheek/*-cheek-bones": 0.6, "nose/nose-hump": 0.5}), pose)
    put = lambda p: np.asarray(p) * (-s, s, -s) + (0, -0.43, 0.02)
    v = put(v)
    head_, tri_h = cut(v, tri, v[:, 1] > 0.50)
    head = Part(head_, tri_h, shine=0.45, keep=700, detail=1.0)
    porcelain(head, 5, (0.72, 0.62, 0.56))
    for k in "LR":
        head.paint((0.01, 0.008, 0.012), 0.95 * step(0.075, 0.035, np.linalg.norm((head.base - put(at[f"eye.{k}"])) * (1, 1.6, 0.7), axis=1)))
    wrist = {k: put(at[f"wrist.{k}"]) for k in "LR"}
    d = np.minimum(*(np.linalg.norm(v - w, axis=1) for w in wrist.values()))
    arm = np.abs(v[:, 0]) > 0.235
    hand, tri_g = cut(v, tri, (d < 0.26) & arm & (np.minimum(*((v - w) @ (w - put(at[f"lowerarm01.{k}"])) for k, w in wrist.items())) > -0.012) | (d < 0.17) & arm)
    hands = porcelain(Part(hand, tri_g, shine=0.4, keep=520, detail=0.7), 6, (0.72, 0.62, 0.56))
    # The bodice is the body itself, a little larger; the sleeves swell at the shoulder.
    keep = (v[:, 1] > -0.42) & (v[:, 1] < 0.60) & (d > 0.05)
    b, tri_b = cut(v, tri, keep)
    top = Part(b, tri_b, shine=0.25, keep=1000, detail=1.1)
    sh = np.minimum(*(np.linalg.norm(b - put(at[f"upperarm01.{k}"]), axis=1) for k in "LR"))
    puff = 0.020 + 0.055 * np.exp(-((sh - 0.05) / 0.13) ** 2) * (b[:, 1] < 0.72)
    top.carve(puff + 0.010 * np.sin(b[:, 1] * 70 + 30 * np.abs(b[:, 0])) * step(0.030, 0.060, puff))
    top.base = top.v.copy()
    dye = vec(0.125, 0.045, 0.155)
    cloth(top, dye, 2, 110)
    back = b[:, 2] > 0.02
    x, y = b[:, 0], b[:, 1]
    top.paint((0.03, 0.012, 0.035), 0.8 * step(0.010, 0.005, np.abs(np.abs(x) - 0.075 - 0.10 * np.clip(y, -0.4, 0.6))) * back)
    button = np.hypot(x, ((y * 16) % 1 - 0.5) / 16)
    top.paint((0.90, 0.80, 0.62), step(0.0155, 0.0115, button) * back * (y < 0.46)).carve(0.012 * step(0.016, 0.008, button) * back * (y < 0.46))

    def skirt(p):
        y = p[..., 1]
        r, a = np.hypot(p[..., 0], (p[..., 2] - 0.05 * np.clip(-y, 0, 1)) * 1.08), np.arctan2(p[..., 0], p[..., 2])
        out = np.interp(y, (-1.62, -1.30, -0.80, -0.50, -0.32, -0.22), (0.72, 0.64, 0.50, 0.375, 0.245, 0.185))
        # Pleats sewn at the waist, a bustle behind, a flounce at the bottom.
        fold = np.abs((a * 22 / (2 * math.pi)) % 1 - 0.5) * 2
        deep = 0.030 * np.clip((-y - 0.25) * 2, 0, 1)
        f = r - out - deep * (fold - 0.5) - 0.05 * np.exp(-((y + 0.52) / 0.18) ** 2) * np.clip(np.cos(a), 0, 1)
        f = np.where(y < -1.34, f - 0.032 - 0.018 * np.cos(a * 46), f)
        return np.maximum(np.maximum(f * 0.7, y + 0.20), -(y + 1.60))

    dress = cloth(solid(skirt, (-0.84, -1.64, -0.78), (0.84, -0.18, 0.84), 0.0145, 0.4, shine=0.22, keep=1300, detail=1.1), dye, 3, 60)
    y = dress.base[:, 1]
    a = np.arctan2(dress.base[:, 0], dress.base[:, 2])
    dress.paint((0.030, 0.010, 0.040), 0.85 * step(0.022, 0.016, np.abs(y + 1.30)) + 0.85 * step(0.010, 0.006, np.abs(y + 1.24)))
    lace = scrolls(a * 12, (y + 1.13) / 0.070)
    dress.paint((0.55, 0.36, 0.58), 0.8 * lace)
    dress.paint((0.80, 0.78, 0.74), 0.5 * step(0.60, 0.75, fbm(dress.base, 6, 5, 7)) * step(-1.1, -1.6, y))

    def shawl(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        near_ = body(p)
        tip = 0.36 - 0.78 * np.clip(1 - np.abs(x) / 0.42, 0, 1) * (z > 0) + 0.02 * np.cos(x * 60)
        f = np.abs(near_ - 0.085 - 0.012 * np.cos(np.hypot(x, y - 0.6) * 52)) - 0.013
        return np.maximum(np.maximum(f, tip - y), y - 0.56)

    body = near(top.v, top.tri)
    wrap = cloth(solid(shawl, (-0.56, -0.50, -0.34), (0.56, 0.60, 0.42), 0.0115, 0.6, shine=0.1, keep=900, detail=1.1), (0.30, 0.10, 0.13), 6, 50)
    r = np.hypot(wrap.base[:, 0], wrap.base[:, 1] - 0.55)
    wrap.paint((0.78, 0.62, 0.42), 0.75 * np.maximum(step(0.035, 0.028, np.abs(r - 0.62)) * scrolls(np.arctan2(wrap.base[:, 0], 0.55 - wrap.base[:, 1]) * 9, (r - 0.62) / 0.034), step(0.008, 0.005, np.abs(np.abs(r - 0.62) - 0.05))))

    def hair(p):
        f = ball(p, (0, 0.985, 0.055), (0.232, 0.250, 0.235))
        f = smax(f, -ball(p, (0, 0.86, -0.30), (0.185, 0.235, 0.22)), 0.02)
        q = p - (0, 1.255, 0.165)
        r, a = np.linalg.norm(q / vec(1, 0.85, 0.95), axis=-1), np.arctan2(q[..., 0], q[..., 1])
        coil = 0.018 * np.cos((np.arctan2(np.hypot(q[..., 0], q[..., 1]), q[..., 2]) * 4.2 + a) * 1.0)
        f = smin(f, r - 0.155 - coil, 0.03)
        return smin(f, np.hypot(np.hypot(q[..., 0], q[..., 2] + 0.02) - 0.120, q[..., 1] + 0.10) - 0.034, 0.015)

    bun = solid(hair, (-0.30, 0.68, -0.26), (0.30, 1.46, 0.36), 0.0072, 0.4, shine=0.55, keep=700, detail=1.2)
    q = bun.v - (0, 1.255, 0.165)
    up = np.linalg.norm(q, axis=1) < 0.20
    line = np.where(up, (np.arctan2(np.hypot(q[:, 0], q[:, 1]), q[:, 2]) * 4.2 + np.arctan2(q[:, 0], q[:, 1])) * 9, np.arctan2(bun.v[:, 0], np.abs(bun.v[:, 1] - 1.18) + 0.05) * 42)
    line = np.sin(line + 6 * fbm(bun.v, 4, 3, 3))
    bun.carve(0.0045 * line)
    bun.colour[:] = mix(vec(0.075, 0.060, 0.065), vec(0.46, 0.42, 0.42), 0.5 + 0.5 * line)
    bun.paint((0.02, 0.015, 0.02), 0.8 * step(-0.1, -1, bun.soft(bun.curve(20), 5)))
    pin = brass(solid(lambda p: np.minimum(rod(p, bezier((-0.30, 1.38, 0.24), (0.32, 1.12, 0.12)), 0.011), ball(p, (-0.31, 1.385, 0.243), 0.036)), (-0.36, 1.06, 0.06), (0.36, 1.44, 0.30), 0.0070, 0.2, shine=1.0, keep=130, detail=0.4), 3)
    hold = max(wrist.values(), key=lambda w: w[0])
    a, z = hold + (0.02, -0.24, -0.10), hold + (0.44, 1.02, -0.16)
    way = (z - a) / np.linalg.norm(z - a)
    side = np.cross(way, (0, 0, 1.0))

    def stick(p):
        q = p - a
        h, w = q @ way, q @ side
        return np.maximum(np.maximum(np.abs(w) - 0.046, np.abs(q[..., 2] - h * way[2]) - 0.011), np.maximum(-h, h - np.linalg.norm(z - a)))

    ruler = solid(stick, np.minimum(a, z) - 0.07, np.maximum(a, z) + 0.07, 0.0085, 0.3, shine=0.45, keep=60, detail=1.0)
    h, w = (ruler.v - a) @ way, (ruler.v - a) @ side
    ruler.colour[:] = mix(vec(0.42, 0.24, 0.10), vec(0.72, 0.48, 0.22), fbm(np.c_[h * 0.5, w * 6, 0 * h], 9, 4, 2))
    mark = step(0.10, 0.05, np.abs((h * 20) % 1 - 0.5)) * (w > np.where(np.round(h * 20 - 0.5) % 5 == 0, -0.012, 0.016))
    ruler.paint((0.03, 0.015, 0.01), 0.95 * mark).paint((0.40, 0.02, 0.02), 0.85 * step(0.52, 0.66, fbm(ruler.v, 7, 4, 5) + 0.35 * step(0.9, 1.3, h)))
    collar = cloth(solid(lambda p: np.hypot(np.hypot(p[..., 0], p[..., 2] - 0.03) - 0.105 - 0.010 * np.cos(np.arctan2(p[..., 0], p[..., 2]) * 26), (p[..., 1] - 0.565) * 0.6) - 0.020, (-0.17, 0.50, -0.14), (0.17, 0.63, 0.20), 0.0070, 0.3, shine=0.2, keep=260, detail=0.8), (0.80, 0.76, 0.70), 4, 120)
    eyes = [lamp(put(at[f"eye.{k}"]) + (0, 0, -0.012), (0.026, 0.018, 0.022), keep=44, grain=0.006) for k in "LR"]
    return [head, hands, top, dress, wrap, bun, pin, ruler, collar, *eyes]


def sting():
    """The dart of a scorpion as large as a tower: keels, bristles, a gland that shows through."""
    path = spline([(0, -0.25, 0.02), (0.08, 0.35, 0.18), (0.06, 0.95, 0.16), (-0.06, 1.36, -0.02), (-0.24, 1.60, -0.22)], 300)

    def dart(p):
        f = ball(p, (0, -0.55, 0), (0.33, 0.45, 0.30))
        a = np.arctan2(p[..., 0], p[..., 2])
        f = f - 0.026 * np.abs(np.cos(a * 4)) ** 6 * step(-0.10, -0.35, p[..., 1])
        f = smin(f, blade(p, path, taper(0.215, 0.2, 0.75), 0.85), 0.10)
        q = mirror(p)
        f = smin(f, blade(q, bezier((0.18, -0.24, 0.02), (0.46, 0.12, 0.06), (0.40, 0.62, 0.02)), taper(0.085), 0.8), 0.05)
        r = np.hypot(p[..., 0], p[..., 2])
        f = smin(f, np.maximum(r - 0.125 - 0.045 * np.cos((p[..., 1] + 1.18) * 14) ** 2, np.abs(p[..., 1] + 1.16) - 0.20), 0.04)
        return smax(f, -ball(p, (0, -0.52, 0.33), (0.070, 0.28, 0.10)), 0.02)

    s = solid(dart, (-0.52, -1.42, -0.38), (0.52, 1.70, 0.42), 0.0120, 0.4, shine=0.85, keep=1500, detail=1.2)
    y = s.base[:, 1]
    d, _ = cells(s.base, 15, 2)
    grain = step(0.0, 0.026, d) * step(0.25, -0.15, y)
    s.carve(0.012 * grain + 0.006 * (fbm(s.base, 9, 4, 1) - 0.5) + 0.006 * np.sin(y * 85) * step(0.3, 0.6, y) * step(1.2, 0.9, y))
    amber = mix(vec(0.44, 0.17, 0.040), vec(0.80, 0.44, 0.12), fbm(s.base, 4, 5, 2))
    s.colour[:] = mix(amber, vec(0.035, 0.012, 0.018), step(0.05, 0.95, y + 0.25 * (fbm(s.base, 3, 3, 4) - 0.5)))
    s.paint((0.04, 0.14, 0.05), 0.55 * step(0.22, 0.05, np.hypot(s.base[:, 0], (y + 0.52) * 0.55)) * (s.base[:, 2] > 0))
    s.paint((0.06, 0.018, 0.012), 0.85 * step(-0.05, -1.0, s.soft(s.curve(20), 5))).paint((1.0, 0.78, 0.42), 0.5 * step(0.15, 0.95, s.curve(4)))

    def hairs(p):
        f = np.full(p.shape[:-1], 9.0)
        rng = np.random.default_rng(4)
        for a, y0 in zip(rng.uniform(-2.2, 2.2, 14), np.linspace(-0.95, -0.15, 14)):
            r = 0.31 * math.sqrt(max(0.05, 1 - ((y0 + 0.55) / 0.47) ** 2))
            w = vec(math.sin(a), 0.25, math.cos(a))
            b = vec(math.sin(a) * r, y0, math.cos(a) * r)
            f = np.minimum(f, rod(p, bezier(b, b + w * 0.10, b + w * 0.17 + (0, 0.05, 0)), taper(0.013, 0.3)))
        return f

    h = solid(hairs, (-0.56, -1.05, -0.40), (0.56, 0.12, 0.54), 0.0080, 0.2, shine=0.5, keep=330, detail=0.3)
    h.colour[:] = (0.10, 0.04, 0.02)
    return [s, h, lamp((0, -0.52, 0.255), (0.045, 0.23, 0.045), keep=90)]


def vertebra():
    """One link of the tail: a real vertebra, with its arch, its wings and what is left of its disc."""

    def bone(p):
        q = mirror(p)
        r = np.hypot(p[..., 0], p[..., 2] * 1.08)
        f = np.maximum(r - 0.215 - 0.075 * np.abs(p[..., 1] / 0.27) ** 2.2, np.abs(p[..., 1]) - 0.27) * 0.8
        f = smin(f, blade(q, bezier((0.18, 0.06, 0.02), (0.46, 0.16, 0.04), (0.70, -0.22, -0.02)), lambda t: 0.105 - 0.055 * t, 0.65), 0.05)
        f = smin(f, ball(q, (0.69, -0.20, -0.02), (0.075, 0.085, 0.055)), 0.03)
        f = smin(f, blade(p, bezier((0, 0.10, 0.18), (0, 0.12, 0.42), (0, -0.24, 0.55)), lambda t: 0.090 - 0.040 * t, 0.8), 0.04)
        f = smin(f, blade(q, bezier((0.13, 0.12, 0.20), (0.20, 0.30, 0.24), (0.17, 0.40, 0.18)), lambda t: 0.066 - 0.018 * t, 0.7), 0.03)
        f = smin(f, blade(q, bezier((0.13, -0.08, 0.20), (0.21, -0.26, 0.24), (0.18, -0.36, 0.18)), lambda t: 0.060 - 0.016 * t, 0.7), 0.03)
        f = smax(f, -ball(q, (0.105, 0.10, 0.34), (0.050, 0.16, 0.06)), 0.02)
        return smax(f, -ball(q, (0.21, 0.0, 0.12), (0.035, 0.045, 0.05)), 0.015)

    b = old_bone(solid(bone, (-0.82, -0.44, -0.34), (0.82, 0.48, 0.66), 0.0105, 0.5, shine=0.4, keep=1000), 21, vec(0.74, 0.62, 0.44), 0.9)
    disc = solid(lambda p: np.maximum(np.hypot(p[..., 0], p[..., 2] * 1.08) - 0.250, np.abs(np.abs(p[..., 1]) - 0.295) - 0.035) + 0.05 * (fbm(p, 6, 3, 3) - 0.5), (-0.32, -0.38, -0.32), (0.32, 0.38, 0.32), 0.0125, 0.6, shine=0.6, keep=240, detail=0.7)
    disc.colour[:] = mix(vec(0.20, 0.03, 0.03), vec(0.62, 0.26, 0.20), fbm(disc.v, 9, 4, 2))
    return [b, disc]


def soul():
    """Someone held in the air, folded around their knees. Lit from inside: this one must be caught, not cut."""
    pose = both({"upperleg01": [("x", -128), ("z", 3)], "lowerleg01": [("x", 142)], "foot": [("x", -28)], "upperarm01": [("z", -26), ("x", -52)], "lowerarm01": [("y", -62), ("x", -14)]})
    pose |= {"spine04": [("x", 14)], "spine03": [("x", 14)], "spine02": [("x", 14)], "spine01": [("x", 10)], "neck01": [("x", 4)], "head": [("x", -6), ("y", 14), ("z", 9)]}
    v, tri, at = human(dict(sex="female", age=24, origin={"caucasian": 0.4, "african": 0.3, "asian": 0.3}, weight=-0.4), pose)
    mid, k = (v.min(0) + v.max(0)) / 2, 1.46 / np.ptp(v[:, 1])
    put = lambda a: (np.asarray(a) - mid) * k + (0, 0.08, 0)
    v = put(v)
    head = put((at["eye.L"] + at["eye.R"]) / 2)
    # A shroud: everything but the head, wrapped in one cloth that spans the hollows.
    grain = 0.02
    lo = v.min(0) - 0.3
    size = np.ceil((np.ptp(v, axis=0) + 0.6) / grain).astype(int)
    solid_ = np.zeros(size, bool)
    solid_[tuple(((v - lo) / grain).round().astype(int).T)] = True
    solid_ = nd.binary_fill_holes(nd.binary_dilation(solid_, iterations=2))
    grid = np.stack(np.meshgrid(*(np.arange(n) * grain + lo[i] for i, n in enumerate(size)), indexing="ij"), -1)
    dome = v[(v[:, 1] > head[1] + 0.02) & (np.linalg.norm(v - head, axis=1) < 0.55)]
    big = np.ptp(dome[:, 0]) / 2
    top = vec(*(dome[:, [0, 2]].min(0) + dome[:, [0, 2]].max(0)) / 2, 0)[[0, 2, 1]] + (0, dome[:, 1].max() - big * 1.02, 0)
    solid_ &= (np.linalg.norm(grid - top, axis=-1) > big * 1.75) & (np.linalg.norm(grid - (head + (0, 0.02, -0.06)), axis=-1) > 0.25)
    span = nd.distance_transform_edt(~solid_) * grain < 0.17
    skin_ = nd.gaussian_filter(0.150 - nd.distance_transform_edt(span) * grain, 1.2)

    def drape(p):
        q = np.moveaxis((np.asarray(p) - lo) / grain, -1, 0)
        a = np.arctan2(p[..., 0], p[..., 2] + 0.1)
        fold = np.sin(a * 13 + 5 * fbm(p * (1, 0.35, 1), 2.4, 3, 5) + p[..., 1] * 2.2) * 0.013 + 0.008 * np.sin(a * 29 + 7 * fbm(p, 2.0, 2, 8) - p[..., 1] * 5)
        return nd.map_coordinates(skin_, q, order=1, mode="nearest") - fold * step(0.55, 0.1, p[..., 1])

    wrap = solid(drape, v.min(0) - 0.12, v.max(0) + 0.12, 0.0125, 0.5, shine=0.15, glow=0.02, keep=2700, detail=1.1)
    man = Part(v, tri, shine=0.3, glow=0.05, keep=2300, detail=1.1)
    man.colour[:] = mix(vec(0.40, 0.30, 0.25), vec(0.66, 0.55, 0.47), fbm(v, 4, 3, 2))
    for p, dark in ((man, 0.8), (wrap, 0.9)):
        low = p.soft(p.curve(24), 6)
        if p is wrap:
            weave = 0.5 + 0.5 * np.sin(p.v @ vec(170, 40, 30)) * np.sin(p.v @ vec(-30, 190, 20))
            p.colour[:] = mix(vec(0.40, 0.36, 0.30), vec(0.70, 0.66, 0.57), 0.75 * fbm(p.v, 3, 4, 3) + 0.25 * weave)
            p.paint((0.86, 0.60, 0.26), 0.55 * step(0.62, 0.80, fbm(p.v, 2.2, 3, 12)))
        p.paint((0.10, 0.07, 0.07), dark * step(0.0, -1.1, low)).paint((0.95, 0.90, 0.80), 0.5 * step(0.2, 1.0, p.curve(5)))
    # Hair that nothing weighs on: it opens like ink in water.
    rng, locks = np.random.default_rng(11), []
    for i in range(60):
        a, b = rng.uniform(-math.pi, math.pi), rng.uniform(0.0, 1.5)
        way = vec(math.sin(b) * math.sin(a), math.cos(b), -abs(math.sin(b) * math.cos(a)) * 0.9 + 0.10)
        root = top + way * big * (0.98, 0.98, 1.15)
        far = way * 0.35 + vec(0.85, 0.42 + 0.35 * math.sin(3 * a + b), -0.10)
        drift = vec(rng.uniform(-0.09, 0.09), rng.uniform(-0.02, 0.10), rng.uniform(-0.05, 0.05))
        long = rng.uniform(0.26, 0.58)
        locks.append((bezier(root - way * 0.03, root + way * 0.10, root + far * long * 0.6 + (0, 0.10, 0), root + far * long + drift - (0, 0.03, 0), n=60), rng.uniform(0.030, 0.050)))

    def hair(p):
        f = ball(p, top + (0, 0.02, -0.02), (big * 1.10, big * 1.10, big * 1.27))
        f = smax(f, -ball(p, head + (0, -0.17, 0.12), (big * 0.80, big * 0.92, big * 1.0)), 0.03)
        for line, r in locks:
            f = smin(f, blade(p, line, lambda t, r=r: r * np.clip(1 - t, 0, 1) ** 0.7 + 0.002, 0.7), 0.016)
        return f

    mane = solid(hair, top - 0.75, top + 0.80, 0.0105, 0.2, shine=0.45, glow=0.02, keep=1100, detail=0.8)
    d = mane.v - top
    fibre = fbm(np.c_[np.arctan2(d[:, 0], d[:, 1]) * 5, np.arctan2(d[:, 2], d[:, 1]) * 5, np.linalg.norm(d, axis=1) * 1.2], 6, 4, 4, 0.7)
    mane.carve(0.012 * (fibre - 0.5))
    mane.colour[:] = mix(vec(0.035, 0.022, 0.020), vec(0.30, 0.20, 0.145), step(0.35, 0.8, fibre))
    mane.paint((0.012, 0.009, 0.011), 0.7 * step(0.0, -1.0, mane.soft(mane.curve(12), 4)))
    return [man, wrap, mane]


def barge():
    """The ferry of the crossing: a flat working boat, its deck open to the rain, a wheelhouse with its lamp on, tyres along the hull."""
    half = lambda x: 0.36 * np.clip(1 - np.clip((np.abs(x) - 0.72) / 0.62, 0, 1) ** 2.2, 0.02, 1)
    sheer = lambda x: -0.10 + 0.13 * np.clip((np.abs(x) - 0.45) / 0.8, 0, 1) ** 1.6

    def hull(p):
        x, y, z = p[..., 0], p[..., 1], np.abs(p[..., 2])
        keel = -0.52 + 0.30 * np.clip((np.abs(x) - 0.62) / 0.66, 0, 1) ** 1.5
        wide = half(x) * (0.72 + 0.28 * np.clip((y + 0.52) / 0.30, 0, 1))
        f = np.maximum(np.maximum(z - wide, keel - y) * 0.8, y - sheer(x))
        f = np.maximum(f, np.abs(x) - 1.24)
        # A deck sunk behind the bulwark, where people sit.
        f = smax(f, -np.maximum(np.maximum(z - wide + 0.035, sheer(x) - 0.13 - y), np.abs(x) - 1.10), 0.01)
        # The rubbing strake: a thick band of wood all around.
        return np.minimum(f, np.maximum(np.hypot((y - sheer(x) + 0.05) * 1.1, z - wide - 0.004) - 0.026, np.abs(x) - 1.22))

    def house(p):
        x, y, z = p[..., 0] + 0.66, p[..., 1], np.abs(p[..., 2])
        q = np.stack([np.abs(x), y, z], -1)
        f = brick(q, (0, 0.10, 0), (0.25, 0.28, 0.215), 0.02)
        for j in (0.0, 0.16):
            f = smax(f, -brick(q, (j, 0.19, 0.2), (0.062, 0.10, 0.06), 0.01), 0.004)
        f = np.minimum(f, brick(q, (0, 0.395, 0), (0.33, 0.022, 0.275), 0.012))
        f = np.minimum(f, brick(q, (0, 0.425, 0), (0.20, 0.022, 0.16), 0.012))
        # A funnel, a mast and its stay, a rail of pipes around the deck.
        f = np.minimum(f, np.maximum(np.hypot(x + 0.02, p[..., 2] + 0.06) - 0.062, np.abs(y - 0.58) - 0.16))
        f = np.minimum(f, np.maximum(np.hypot(x + 0.02, p[..., 2] + 0.06) - 0.078, np.abs(y - 0.70) - 0.02))
        mast = blade(p, bezier((0.40, -0.2, 0), (0.41, 0.4, 0), (0.42, 0.86, 0)), 0.018, 1)
        mast = np.minimum(mast, blade(p, bezier((0.42, 0.82, 0), (0.1, 0.52, 0), (-0.50, 0.44, 0)), 0.006, 1))
        return np.minimum(f, mast)

    def rail(p):
        x, y, z = p[..., 0], p[..., 1], np.abs(p[..., 2])
        edge = half(x) - 0.02
        bars = np.minimum(np.hypot(y - sheer(x) - 0.13, z - edge), np.hypot(y - sheer(x) - 0.065, z - edge)) - 0.0095
        cell = np.abs(((x / 0.19 + 0.5) % 1) - 0.5) * 0.19
        posts = np.maximum(np.hypot(cell, z - edge) - 0.0105, np.abs(y - sheer(x) - 0.06) - 0.075)
        return np.maximum(np.minimum(bars, posts), np.maximum(-0.36 - x, x - 1.08))

    def tyres(p):
        f = np.full(p.shape[:-1], 9.0)
        for j in (-0.78, -0.26, 0.26, 0.78):
            x, y, z = p[..., 0] - j, p[..., 1] + 0.27, np.abs(p[..., 2]) - half(np.array(j)) - 0.015
            f = np.minimum(f, np.hypot(np.hypot(x, y) - 0.092, z * 1.2) - 0.036)
            f = np.minimum(f, np.maximum(np.hypot(x, z) - 0.006, np.abs(y - 0.15) - 0.07))
        return f

    def benches(p):
        x, y, z = p[..., 0], p[..., 1], np.abs(p[..., 2])
        q = np.stack([x, y, z], -1)
        f = brick(q, (0.36, -0.135, 0.20), (0.62, 0.014, 0.062), 0.006)
        cell = np.abs(((x / 0.30 + 0.5) % 1) - 0.5) * 0.30
        f = np.minimum(f, np.maximum(brick(np.stack([cell, y, z], -1), (0, -0.19, 0.20), (0.012, 0.05, 0.05), 0.004), np.abs(x - 0.36) - 0.6))
        # A bollard at each end, a coil of rope.
        f = np.minimum(f, np.maximum(np.hypot(np.abs(x) - 1.13, z) - 0.030, np.abs(y - 0.08) - 0.07))
        return np.minimum(f, np.hypot(np.hypot(x - 1.0, p[..., 2]) - 0.075, (np.abs(y + 0.10) % 0.045) - 0.022 + 9 * (np.abs(y + 0.12) > 0.06)) - 0.020)

    body = solid(hull, (-1.34, -0.60, -0.48), (1.34, 0.14, 0.48), 0.0115, 0.3, shine=0.6, keep=1500, detail=1.2)
    x, y, z = body.v.T
    enamel(body, (0.07, 0.20, 0.24), 7, 0.55)
    low = step(-0.30, -0.36, y + 0.03 * fbm(body.v, 6, 3, 2))
    body.paint((0.36, 0.075, 0.05), 0.85 * low).paint((0.60, 0.58, 0.46), 0.8 * step(0.018, 0.010, np.abs(y + 0.315)))
    wood = (np.hypot((y - sheer(x) + 0.05) * 1.1, np.abs(z) - half(x)) < 0.05) | (y > sheer(x) - 0.14) & (np.abs(z) < half(x) - 0.05)
    body.paint(mix(vec(0.20, 0.13, 0.09), vec(0.50, 0.38, 0.26), fbm(body.v * (1, 5, 5), 5, 4, 3)), 0.9 * wood)
    body.carve(-0.006 * step(0.05, 0.01, np.abs((z * 14) % 1 - 0.5)) * wood)
    top = solid(house, (-1.10, -0.24, -0.34), (1.10, 0.92, 0.34), 0.0110, 0.3, shine=0.55, keep=1400, detail=1.0)
    enamel(top, (0.72, 0.69, 0.58), 9, 0.45)
    top.paint((0.62, 0.10, 0.07), 0.9 * step(0.53, 0.55, top.v[:, 1]) * step(0.66, 0.64, top.v[:, 1]) * (top.v[:, 0] < -0.5))
    pipes = steel(solid(rail, (-0.42, -0.14, -0.42), (1.14, 0.26, 0.42), 0.0095, 0.25, shine=0.7, keep=800, detail=0.5), (0.62, 0.60, 0.52), 0.45, 5)
    rubber = solid(tyres, (-0.95, -0.44, -0.46), (0.95, 0.02, 0.46), 0.0105, 0.3, shine=0.35, keep=500, detail=0.6)
    rubber.colour[:] = mix(vec(0.030, 0.028, 0.030), vec(0.12, 0.11, 0.11), fbm(rubber.v, 9, 3, 4))
    seats = solid(benches, (-1.20, -0.26, -0.30), (1.20, 0.17, 0.30), 0.0105, 0.3, shine=0.3, keep=420, detail=0.7)
    seats.colour[:] = mix(vec(0.24, 0.16, 0.10), vec(0.56, 0.43, 0.28), fbm(seats.v * (1, 4, 4), 7, 4, 6))
    glow = solid(lambda p: brick(p, (-0.66, 0.16, 0), (0.215, 0.17, 0.19), 0.03), (-0.92, -0.04, -0.22), (-0.42, 0.36, 0.22), 0.020, shine=0, glow=1.0, keep=70, detail=0.7)
    glow.colour[:] = vec(1, 0.80, 0.42)
    lamp = solid(lambda p: ball(p, (0.42, 0.90, 0), (0.05, 0.06, 0.05)), (0.32, 0.80, -0.1), (0.52, 1.0, 0.1), 0.014, shine=0, glow=1.0, keep=50, detail=0.5)
    lamp.colour[:] = vec(1, 0.72, 0.34)
    return [body, top, pipes, rubber, seats, glow, lamp]


# ------------------------------------------------------------------ all of them

#: These bodies are small on the screen: a quarter of a picture is enough.
SMALL = {"phalanx", "claw", "vertebra", "fry"}
FOES = [mask, horned, palm, phalanx, claw, pilgrim, lantern, bell, weaver, buoy, wagon, mistress, quill, soul, sting, vertebra, bearer, thief, ferrier, fry, eel, moored, barge]


def main(maker, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    name = maker.__name__
    corners, sheet = engrave(name, maker(), 256 if name in SMALL else 512)
    save = lambda a, k: Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(os.path.join(out, f"foe_{name}_{k}.png"))
    save(np.clip(sheet["colour"], 0, 1) ** 0.5, "colour")
    save(np.concatenate([sheet["normal"][:, :, :2] * 0.5 + 0.5, sheet["light"][:, :, :1]], -1), "relief")
    with open(os.path.join(out, f"foe_{name}.pickle"), "wb") as f:
        dump({name if k == "body" else k: c for k, c in corners.items()}, f)


if __name__ == "__main__":
    folder = os.path.abspath(sys.argv[1])
    os.makedirs(folder, exist_ok=True)
    for foe in FOES:
        if not sys.argv[2:] or foe.__name__ in sys.argv[2:]:
            main(foe, folder)
