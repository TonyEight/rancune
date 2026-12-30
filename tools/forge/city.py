"""Walls and roofs of the drowned city: each one is built in metres, with its balconies, pipes and laundry, then
photographed by Blender from the front. The picture repeats on every side.

Usage: python tools/forge/city.py <folder> [name...]
Red: matter, with its dirt and the dark of its corners. Green: the light that comes from the upper left, with the shadow
of each balcony. Blue: one behind glass, one half on painted cloth and shutters.
"""
import math
import os
import random
import sys

import bpy
import mathutils
import numpy as np
from PIL import Image

from shapes import box, ring, tube

#: Points of a side, once reduced.
SIDE = 384
#: Matters: how clear they are, and what they are for the game (0 wall, 0.5 painted, 1 glass).
PAINTS = {
    "wall": (0.62, 0), "pale": (0.80, 0), "dark": (0.30, 0), "iron": (0.22, 0), "steel": (0.50, 0), "black": (0.13, 0),
    "glass": (0.35, 1), "cloth": (0.85, 0.5), "sheet": (0.62, 0.5), "shut": (0.45, 0.5), "wood": (0.38, 0), "lead": (0.42, 0),
}


def block(x0, x1, y0, y1, z0, z1, paint="wall"):
    return box((x0 + x1) / 2, (y0 + y1) / 2, z0, x1 - x0, y1 - y0, z1 - z0, paint=paint)


def pipe(path, r, paint="iron", n=10):
    return tube(path, r, n, paint=paint)


def hole(x0, x1, y0, y1, wx0, wx1, wy0, wy1, deep=0.35, paint="wall", front=0.0):
    """A piece of wall around an opening."""
    return [
        block(x0, wx0, y0, y1, -deep, front, paint),
        block(wx1, x1, y0, y1, -deep, front, paint),
        block(wx0, wx1, y0, wy0, -deep, front, paint),
        block(wx0, wx1, wy1, y1, -deep, front, paint),
    ]


def sash(x0, x1, y0, y1, z=-0.30, bars=(1, 1), w=0.05, paint="pale"):
    """A window: its pane, its frame and its bars."""
    out = [block(x0, x1, y0, y1, z - 0.05, z, "glass")]
    out += [block(x0, x1, y0, y0 + w, z, z + 0.05, paint), block(x0, x1, y1 - w, y1, z, z + 0.05, paint)]
    out += [block(x0, x0 + w, y0, y1, z, z + 0.05, paint), block(x1 - w, x1, y0, y1, z, z + 0.05, paint)]
    for i in range(1, bars[0] + 1):
        x = x0 + (x1 - x0) * i / (bars[0] + 1)
        out.append(block(x - w / 2, x + w / 2, y0, y1, z, z + 0.045, paint))
    for i in range(1, bars[1] + 1):
        y = y0 + (y1 - y0) * i / (bars[1] + 1)
        out.append(block(x0, x1, y - w / 2, y + w / 2, z, z + 0.045, paint))
    return out


def cooler(x, y, z=0.0):
    """The box of an air conditioner, with its fan and its hose."""
    out = [block(x - 0.45, x + 0.45, y, y + 0.62, z + 0.08, z + 0.42, "steel"), ring(x - 0.1, y + 0.31, z + 0.43, 0.22, 0.025, 20, 6, paint="iron")]
    for a in range(4):
        out.append(block(-0.02, 0.02, -0.21, 0.21, 0, 0.02, "dark").turn("z", a * math.pi / 4).move(x - 0.1, y + 0.31, z + 0.42))
    out += [block(x - 0.40, x - 0.34, y - 0.10, y, z, z + 0.40, "iron"), block(x + 0.34, x + 0.40, y - 0.10, y, z, z + 0.40, "iron")]
    out.append(pipe([(x + 0.38, y + 0.2, z + 0.2), (x + 0.55, y + 0.1, z + 0.12), (x + 0.55, y - 0.8, z + 0.05)], 0.03, "pale", 8))
    return out


def rail(x0, x1, y, z, h=0.95, step=0.14):
    """A railing, seen from the front."""
    out = [block(x0, x1, y + h - 0.05, y + h, z - 0.05, z, "iron"), block(x0, x1, y + 0.05, y + 0.09, z - 0.04, z, "iron")]
    x = x0
    while x <= x1:
        out.append(block(x, x + 0.028, y, y + h, z - 0.035, z - 0.005, "iron"))
        x += step
    return out


def line(x0, x1, y, z, r):
    """Laundry on its line."""
    out = [pipe([(x0, y, z), ((x0 + x1) / 2, y - 0.06, z), (x1, y, z)], 0.012, "black", 5)]
    x = x0 + 0.1
    while x < x1 - 0.35:
        w, h = r.uniform(0.28, 0.6), r.uniform(0.45, 0.95)
        w = min(w, x1 - x - 0.05)
        for i in range(6):
            out.append(block(x + w * i / 6, x + w * (i + 1) / 6, y - h - 0.04 * math.sin(i * 1.7), y - 0.04, z - 0.02, z + 0.015 + 0.05 * math.sin(i * 2.1 + x * 5) ** 2, r.choice(["cloth", "sheet", "pale", "sheet"])))
        x += w + r.uniform(0.04, 0.2)
    return out


def flats(r):
    """Housing blocks: balconies where people keep what they have left."""
    out, W, H = [], 3.4, 3.0
    for j in range(4):
        y = j * H
        out.append(block(0, 4 * W, y - 0.14, y + 0.14, -0.4, 0.16, "pale"))
        for i in range(4):
            x = i * W
            if (i + j * 2) % 4 in (0, 1):
                out += hole(x, x + W, y, y + H, x + 0.35, x + W - 0.45, y + 0.14, y + 2.45, 0.5)
                out += sash(x + 0.35, x + W - 0.45, y + 0.14, y + 2.45, -0.45, (2, 0))
                out += [block(x + 0.08, x + W - 0.08, y - 0.02, y + 0.16, 0, 1.05, "wall"), *rail(x + 0.10, x + W - 0.10, y + 0.16, 1.03)]
                if r.random() < 0.7:
                    out += line(x + 0.2, x + W - 0.2, y + 2.35, 0.85, r)
                if r.random() < 0.5:
                    out.append(block(x + 0.12, x + r.uniform(1.0, 2.0), y + 0.22, y + 0.95, 0.99, 1.02, "sheet"))
                for k in range(r.randint(1, 3)):
                    q = x + 0.4 + k * 0.8 + r.uniform(0, 0.4)
                    out.append(block(q, q + 0.32, y + 0.16, y + 0.45, 0.5, 0.85, "wood"))
            else:
                out += hole(x, x + W, y, y + H, x + 0.75, x + 2.65, y + 0.95, y + 2.35)
                out += sash(x + 0.75, x + 2.65, y + 0.95, y + 2.35, -0.30, (1, 0))
                out.append(block(x + 0.65, x + 2.75, y + 0.84, y + 0.95, -0.1, 0.14, "pale"))
                if r.random() < 0.55:
                    low = r.uniform(1.0, 1.9)
                    for k in range(int((2.35 - low) / 0.09)):
                        out.append(block(x + 0.78, x + 2.62, y + 2.35 - 0.09 * (k + 1) + 0.012, y + 2.35 - 0.09 * k, -0.24, -0.18, "shut"))
                if r.random() < 0.7:
                    out += cooler(x + r.choice([0.9, 2.3]), y + 0.18)
                else:
                    out += [ring(0, 0, 0, 0.30, 0.03, 18, 6, paint="pale").move(x + 3.05, y + 1.6, 0.35), pipe([(x + 3.05, y + 1.6, 0), (x + 3.05, y + 1.6, 0.5)], 0.03, "iron")]
    for x in (0.02, 2 * W + 0.05):
        out.append(pipe([(x + 0.12, -1, 0.14), (x + 0.12, 13, 0.14)], 0.075, "dark"))
        out += [pipe([(x + 0.12, k * 3 + 1.2, 0.14), (x + 0.12, k * 3 + 1.32, 0.14)], 0.10, "iron") for k in range(4)]
    return out, 4 * W, 4 * H


def offices(r):
    """A tower of glass and fins, half of its panes boarded or gone."""
    out, W, H = [], 2.25, 3.0
    for j in range(4):
        y = j * H
        out += [block(0, 4 * W, y, y + 0.75, -0.3, -0.02, "dark"), block(0, 4 * W, y + 0.70, y + 0.80, -0.3, 0.05, "steel"), block(0, 4 * W, y - 0.05, y + 0.05, -0.3, 0.05, "steel")]
        for i in range(4):
            x = i * W
            kind = r.random()
            if kind < 0.72:
                out += sash(x + 0.12, x + W - 0.12, y + 0.80, y + 2.95, -0.14, (1, 1), 0.045, "steel")
                if kind < 0.18:
                    out.append(block(x + 0.15, x + W - 0.15, y + r.uniform(1.6, 2.3), y + 2.92, -0.13, -0.11, "shut"))
            elif kind < 0.88:
                out.append(block(x + 0.12, x + W - 0.12, y + 0.8, y + 2.95, -0.2, -0.16, "black"))
                for k in range(4):
                    out.append(block(-1.25, 1.25, -0.13, 0.13, 0, 0.04, "wood").turn("z", r.uniform(-0.25, 0.25)).move(x + W / 2, y + 1.05 + k * 0.52, -0.14 + 0.02 * k))
            else:
                out.append(block(x + 0.12, x + W - 0.12, y + 0.8, y + 2.95, -0.2, -0.10, "steel"))
                out += [block(x + 0.25, x + W - 0.25, y + 1.0 + k * 0.17, y + 1.08 + k * 0.17, -0.12, -0.04, "dark") for k in range(11)]
    for i in range(4):
        x = i * W
        out += [block(x - 0.10, x + 0.10, -1, 13, -0.3, 0.34, "pale"), block(x - 0.03, x + 0.03, -1, 13, 0.3, 0.38, "steel")]
    return out, 4 * W, 4 * H


def tenement(r):
    """Old brick houses, with their fire stairs."""
    out, W, H = [], 2.6, 3.0
    for j in range(4):
        y = j * H
        out += [block(0, 4 * W, y - 0.08, y + 0.10, -0.3, 0.12, "pale"), block(0, 4 * W, y - 0.16, y - 0.08, -0.3, 0.07, "pale")]
        for i in range(4):
            x = i * W
            a, b = x + 0.72, x + W - 0.72
            out += hole(x, x + W, y, y + H, a, b, y + 0.85, y + 2.45)
            out += sash(a, b, y + 0.85, y + 2.45, -0.26, (0, 1), 0.06)
            out += [block(a - 0.12, b + 0.12, y + 0.74, y + 0.85, -0.1, 0.12, "pale"), block(a - 0.14, b + 0.14, y + 2.45, y + 2.68, -0.1, 0.06, "pale"), block(x + W / 2 - 0.10, x + W / 2 + 0.10, y + 2.42, y + 2.74, -0.1, 0.11, "pale")]
            k = r.random()
            if k < 0.35:
                for s in (a - 0.52, b + 0.04):
                    out.append(block(s, s + 0.48, y + 0.86, y + 2.44, 0, 0.05, "shut"))
                    out += [block(s + 0.05, s + 0.43, y + 0.95 + q * 0.105, y + 1.02 + q * 0.105, 0.05, 0.075, "shut") for q in range(14)]
            elif k < 0.55:
                out += [block(-0.75, 0.75, -0.11, 0.11, 0, 0.04, "wood").turn("z", r.uniform(-0.3, 0.3)).move(x + W / 2, y + 1.1 + q * 0.45, 0.01 + 0.03 * q) for q in range(3)]
            elif k < 0.8 and i > 1:
                out += cooler(x + W / 2, y + 0.9, -0.1)
        # Courses of stone, large enough to be seen from the sky.
        for q in range(10):
            shift = (q % 2) * 0.35
            for p in range(15):
                if r.random() < 0.55:
                    s = p * 0.7 + shift
                    for i in range(4):
                        a, b = i * W + 0.72, i * W + W - 0.72
                        if not (0.62 < q * 0.3 + 0.15 < 2.75 and a - 0.75 < s + 0.35 < b + 0.75):
                            continue
                        break
                    else:
                        out.append(block(s + 0.015, s + 0.685, y + q * 0.3 + 0.015, y + q * 0.3 + 0.285, -0.05, r.uniform(0.012, 0.04), r.choice(["wall", "wall", "lead", "wood"])))
        # Fire stairs on the first two bays.
        out.append(block(0.35, 4.85, y + 0.42, y + 0.50, 0.05, 1.05, "iron"))
        out += rail(0.35, 4.85, y + 0.50, 1.05, 0.85, 0.22)
        way = 1 if j % 2 else -1
        for k in range(9):
            t = (k + 0.5) / 9
            cx = 2.6 + way * (t - 0.5) * 2.6
            out.append(block(cx - 0.17, cx + 0.17, y + 0.5 + t * 3.0 - 0.03, y + 0.5 + t * 3.0 + 0.03, 0.35, 0.80, "iron"))
        for z in (0.33, 0.80):
            out.append(pipe([(2.6 - way * 1.35, y + 0.45, z), (2.6 + way * 1.35, y + 3.45, z)], 0.045, "iron", 6))
    out.append(pipe([(4 * W - 0.1, -1, 0.12), (4 * W - 0.1, 13, 0.12)], 0.08, "dark"))
    return out, 4 * W, 4 * H


def works(r):
    """Sheet metal, tall panes and pipes: the factories that turned the names into light."""
    out, W, H = [], 3.2, 3.2
    for k in range(64):
        out.append(tube([(k * 0.2 + 0.1, -1, -0.02), (k * 0.2 + 0.1, 14, -0.02)], 0.075, 8, paint="steel"))
    for j in range(4):
        y = j * H
        out += [block(0, 4 * W, y - 0.09, y + 0.09, -0.1, 0.16, "iron"), block(0, 4 * W, y - 0.02, y + 0.02, 0.16, 0.24, "iron")]
        for i in range(4):
            x = i * W
            out.append(block(x - 0.10, x + 0.10, y, y + H, 0, 0.14, "iron"))
            out += [block(x + s - 0.02, x + s + 0.02, y + q * 0.4 + 0.1, y + q * 0.4 + 0.14, 0.14, 0.17, "steel") for q in range(8) for s in (-0.06, 0.06)]
            if (i + j) % 2 == 0:
                out += [block(x + 0.4, x + W - 0.4, y + 0.4, y + 2.8, 0, 0.07, "dark"), *sash(x + 0.5, x + W - 0.5, y + 0.5, y + 2.7, 0.09, (4, 3), 0.045, "iron")]
                for _ in range(3):
                    a, b = r.randint(0, 4), r.randint(0, 3)
                    u, v = (W - 1) / 5, 2.2 / 4
                    out.append(block(x + 0.5 + a * u + 0.03, x + 0.5 + (a + 1) * u - 0.03, y + 0.5 + b * v + 0.03, y + 0.5 + (b + 1) * v - 0.03, 0.09, 0.115, r.choice(["wood", "sheet", "black"])))
            elif r.random() < 0.6:
                out += [block(x + 0.6, x + 2.6, y + 0.6 + k * 0.24, y + 0.76 + k * 0.24, 0.05, 0.22, "steel") for k in range(8)]
                out += [block(x + 0.5, x + 0.6, y + 0.5, y + 2.6, 0.05, 0.25, "iron"), block(x + 2.6, x + 2.7, y + 0.5, y + 2.6, 0.05, 0.25, "iron")]
            else:
                # A plate patched over the sheets.
                out += [block(-0.9, 0.9, -0.7, 0.7, 0, 0.04, "shut").turn("z", r.uniform(-0.12, 0.12)).move(x + 1.6, y + 1.6, 0.07)]
    for x, w, z in ((3.2, 0.20, 0.45), (3.75, 0.11, 0.38), (9.65, 0.15, 0.42)):
        out.append(pipe([(x, -1, z), (x, 14, z)], w, "lead", 16))
        out += [pipe([(x, k * 1.6 + 0.5, z), (x, k * 1.6 + 0.66, z)], w * 1.35, "iron", 16) for k in range(8)]
    out.append(pipe([(3.2, 5.0, 0.45), (5.0, 5.0, 0.55), (7.8, 5.0, 0.55), (9.65, 5.0, 0.42)], 0.13, "lead", 14))
    out += [ring(0, 0, 0, 0.26, 0.035, 20, 6, paint="shut").move(6.4, 5.0, 0.78), pipe([(6.4, 5.0, 0.5), (6.4, 5.0, 0.8)], 0.05)]
    return out, 4 * W, 4 * H


def stone(r):
    """Churches and palaces: pilasters, round windows, balusters."""
    out, W, H = [], 3.0, 3.75
    for j in range(4):
        y = j * H
        out += [block(0, 4 * W, y - 0.12, y + 0.12, -0.3, 0.30, "pale"), block(0, 4 * W, y - 0.24, y - 0.12, -0.3, 0.20, "pale"), block(0, 4 * W, y - 0.34, y - 0.24, -0.3, 0.12, "pale")]
        out += [block(k * 0.3 + 0.06, k * 0.3 + 0.20, y - 0.24, y - 0.13, 0.2, 0.27, "pale") for k in range(40)]
        for i in range(4):
            x = i * W
            a, b, top = x + 0.80, x + W - 0.80, y + 2.35
            out += hole(x, x + W, y, y + H, a, b, y + 0.70, y + 3.05)
            # The corners of the arch are filled by steps.
            c, rad = (a + b) / 2, (b - a) / 2
            for k in range(12):
                h0, h1 = top + rad * k / 12, top + rad * (k + 1) / 12
                w = math.sqrt(max(0, 1 - ((k + 0.5) / 12) ** 2)) * rad
                out += [block(a - 0.01, c - w, h0, h1, -0.35, 0, "wall"), block(c + w, b + 0.01, h0, h1, -0.35, 0, "wall")]
            out.append(tube([(c + math.cos(t) * (rad + 0.08), top + math.sin(t) * (rad + 0.08), 0.02) for t in np.linspace(0, math.pi, 16)], 0.09, 8, paint="pale"))
            out += [block(a - 0.17, a, y + 0.7, top, -0.1, 0.08, "pale"), block(b, b + 0.17, y + 0.7, top, -0.1, 0.08, "pale"), block(c - 0.11, c + 0.11, top + rad - 0.02, top + rad + 0.32, 0, 0.18, "pale")]
            out += sash(a, b, y + 0.70, y + 3.05, -0.30, (1, 3), 0.05, "dark")
            for s in (x + 0.02, x + W - 0.34):
                out += [block(s, s + 0.32, y + 0.12, y + H - 0.34, 0, 0.16, "pale"), block(s - 0.05, s + 0.37, y + H - 0.55, y + H - 0.34, 0, 0.24, "pale"), block(s - 0.05, s + 0.37, y + 0.12, y + 0.32, 0, 0.24, "pale")]
                out += [block(s + 0.06 + q * 0.09, s + 0.09 + q * 0.09, y + 0.4, y + H - 0.62, 0.16, 0.19, "wall") for q in range(3)]
            for q in range(7):
                u = a + 0.10 + q * (b - a - 0.2) / 6
                out.append(tube([(u, y + 0.14, 0.18), (u, y + 0.26, 0.18), (u, y + 0.36, 0.18), (u, y + 0.52, 0.18), (u, y + 0.6, 0.18)], [0.04, 0.085, 0.06, 0.035, 0.05], 8, paint="pale"))
            out.append(block(a - 0.1, b + 0.1, y + 0.60, y + 0.70, 0, 0.28, "pale"))
    return out, 4 * W, 4 * H


def roof(r):
    """What nobody was meant to see: ducts, fans, hatches and pools of rain."""
    S = 12.0
    out = [block(0, S, 0, S, -0.3, 0, "lead")]
    out += [block(0, S, k * 1.2 - 0.03, k * 1.2 + 0.03, 0, 0.03, "dark") for k in range(10)]
    out += [block(k * 3 - 0.03, k * 3 + 0.03, 0, S, 0, 0.025, "dark") for k in range(4)]
    # A duct that turns, on its feet.
    for a in ((1.0, 6.2, 1.2, 2.0), (5.4, 6.2, 2.0, 7.4), (5.4, 11.0, 6.6, 7.4)):
        out.append(block(*a, 0.25, 0.85, "steel"))
    out += [block(x - 0.04, x + 0.04, 1.14, 2.06, 0.22, 0.91, "iron") for x in np.arange(1.2, 5.2, 0.9)]
    out += [block(5.34, 6.26, y - 0.04, y + 0.04, 0.22, 0.91, "iron") for y in np.arange(2.4, 6.6, 0.9)]
    out += [block(x - 0.04, x + 0.04, 6.54, 7.46, 0.22, 0.91, "iron") for x in np.arange(6.8, 11.0, 0.9)]
    for x, y in ((2.2, 4.0), (2.2, 5.9), (8.4, 9.4), (10.2, 9.4)):
        out += [block(x - 0.75, x + 0.75, y - 0.75, y + 0.75, 0, 0.7, "steel"), ring(x, y, 0.72, 0.56, 0.06, 26, 8, paint="iron"), tube([(x, y, 0.5), (x, y, 0.71)], 0.54, 24, paint="black")]
        out += [block(-0.07, 0.07, 0, 0.5, 0, 0.03, "steel").turn("z", k * math.pi / 3).move(x, y, 0.72) for k in range(6)]
        out.append(tube([(x, y, 0.7), (x, y, 0.8)], 0.1, 12, paint="iron"))
    # Panes that look into a stairwell, a hatch, a ladder.
    out.append(block(8.0, 11.0, 2.4, 4.6, 0, 0.35, "dark"))
    for k in range(4):
        out += sash(8.1 + k * 0.72, 8.76 + k * 0.72, 2.5, 4.5, 0.42, (0, 2), 0.05, "iron")
    out += [block(1.0, 2.2, 8.2, 9.4, 0, 0.45, "shut"), block(1.1, 2.1, 8.3, 9.3, 0.45, 0.5, "steel"), ring(1.6, 8.8, 0.52, 0.13, 0.03, 14, 6, paint="iron")]
    out += [block(3.6, 5.0, 9.0 + k * 0.12, 9.05 + k * 0.12, 0.02, 0.10, "wood") for k in range(16)]
    for p in ([(0, 10.4, 0.12), (4.6, 10.4, 0.12), (7.0, 11.3, 0.12), (12, 10.4, 0.12)], [(9.0, 0, 0.1), (9.0, 1.4, 0.1), (11.5, 1.8, 0.1), (9.0, 12, 0.1)][:2] + [(9.0, 1.4, 0.1), (6.6, 5.4, 0.1)]):
        out.append(pipe(p, 0.07, "iron", 8))
    out += line(3.0, 4.9, 3.6, 0.9, r)
    for _ in range(34):
        x, y, a = r.uniform(0.3, 11.7), r.uniform(0.3, 11.7), r.uniform(0.08, 0.35)
        out.append(block(-a, a, -a * 0.6, a * 0.6, 0, r.uniform(0.05, 0.3), r.choice(["wood", "dark", "pale", "sheet"])).turn("z", r.uniform(0, 3)).move(x, y, 0))
    return out, S, S


WALLS = [flats, offices, tenement, works, stone, roof]


def cloud(side, grain, seed, slope=1.7, stretch=(1, 1)):
    """Clouds that repeat on every side, from 0 to 1."""
    g = np.random.default_rng(seed).normal(size=(side, side))
    fy, fx = np.meshgrid(np.fft.fftfreq(side) * side * stretch[1], np.fft.fftfreq(side) * side * stretch[0], indexing="ij")
    f = np.hypot(fx, fy)
    k = np.where(f > 0, 1 / np.maximum(f, grain) ** slope, 0)
    a = np.fft.ifft2(np.fft.fft2(g) * k).real
    return np.argsort(np.argsort(a.ravel())).reshape(a.shape) / a.size


def shot(scene, matter, samples, folder):
    """One photograph with every surface made of the same matter."""
    scene.view_layers[0].material_override = matter
    scene.cycles.samples = samples
    scene.render.filepath = os.path.join(folder, "wall.exr")
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(scene.render.filepath)
    a = np.empty(len(image.pixels), np.float32)
    image.pixels.foreach_get(a)
    w, h = image.size
    bpy.data.images.remove(image)
    os.remove(scene.render.filepath)
    return a.reshape(h, w, -1)[::-1, :, :3]


def matter(kind):
    """What the camera reads: the numbers of a paint, or the light that reaches it, from everywhere ("light") or from the sun."""
    m = bpy.data.materials.new(kind)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    e, o = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
    t.links.new(e.outputs[0], o.inputs[0])
    if kind == "paint":
        a = t.nodes.new("ShaderNodeAttribute")
        a.attribute_name = "number"
        t.links.new(a.outputs["Vector"], e.inputs[0])
    elif kind == "sun":
        t.links.new(t.nodes.new("ShaderNodeBsdfDiffuse").outputs[0], o.inputs[0])
    else:
        a = t.nodes.new("ShaderNodeAmbientOcclusion")
        a.samples, a.inputs["Distance"].default_value = 16, 1.6
        t.links.new(a.outputs["AO"], e.inputs[0])
    return m


def main(maker, folder):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    r = random.Random(maker.__name__)
    shapes, w, h = maker(r)
    points, faces, numbers = [], [], []
    for shape in shapes:
        k = sum(len(p) for p in points)
        points.append(shape.p)
        faces += [tuple(i + k for i in f) for f in shape.f]
        tone, use = PAINTS[shape.paint]
        # Two pieces of the same matter never have quite the same tone.
        numbers += [(tone * r.uniform(0.82, 1.16), use, shape.paint in ("iron", "steel", "lead"))] * len(shape.p)
    mesh = bpy.data.meshes.new("wall")
    mesh.from_pydata(np.concatenate(points).tolist(), [], faces)
    mesh.attributes.new("number", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", np.array(numbers, np.float32).ravel())
    # Its neighbours stand around it: a balcony that comes out on the left comes in on the right.
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            o = bpy.data.objects.new("wall", mesh)
            o.location = (i * w, j * h, 0)
            s.collection.objects.link(o)
    eye = bpy.data.objects.new("eye", bpy.data.cameras.new("eye"))
    eye.data.type, eye.data.ortho_scale = "ORTHO", 1
    eye.location = (0.5, 0.5, 30)
    s.collection.objects.link(eye)
    s.camera = eye
    # The wall is squeezed into a square: the camera only knows square points.
    for o in s.collection.objects:
        if o is not eye:
            o.scale, o.location = (1 / w, 1 / h, 1), (o.location[0] / w, o.location[1] / h, 0)
    s.render.engine, s.cycles.device, s.cycles.use_denoising = "CYCLES", "CPU", False
    s.render.resolution_x = s.render.resolution_y = SIDE * 2
    s.render.image_settings.file_format, s.render.image_settings.color_depth = "OPEN_EXR", "32"
    s.view_settings.view_transform = "Raw"
    paint = shot(s, matter("paint"), 8, folder)
    for o in s.collection.objects:
        if o is not eye:
            o.scale, o.location = (1, 1, 1), (round(o.location[0]) * w, round(o.location[1]) * h, 0)
    eye.location, eye.data.ortho_scale = (w / 2, h / 2, 30), max(w, h)
    s.render.pixel_aspect_x, s.render.pixel_aspect_y = (1, 1)
    s.render.resolution_x, s.render.resolution_y = (SIDE * 2, round(SIDE * 2 * h / w)) if w >= h else (round(SIDE * 2 * w / h), SIDE * 2)
    square = lambda a: np.asarray(Image.fromarray(np.nan_to_num(a[:, :, 0])).resize((SIDE * 2, SIDE * 2), Image.BILINEAR))
    light = np.clip(square(shot(s, matter("light"), 12, folder)), 0, 1)
    lamp = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    # Low on the wall, so that the smallest ledge throws a long shadow.
    lamp.data.energy, lamp.data.angle = math.pi, 0.06
    lamp.rotation_euler = mathutils.Vector((-0.50, 0.62, 0.60 if maker is not roof else 0.5)).to_track_quat("Z", "Y").to_euler()
    s.collection.objects.link(lamp)
    s.cycles.max_bounces = 0
    sun = np.clip(square(shot(s, matter("sun"), 24, folder)) / 0.60 * 0.62, 0, 1)
    n = SIDE * 2
    glass = paint[:, :, 1]
    # Rain runs down from every ledge, rust under what is made of iron, damp at random.
    streaks, damp, grain = cloud(n, 6, 5, 1.2, (0.35, 6)), cloud(n, 3, 6, 1.6), cloud(n, 40, 7, 0.6)
    if maker is roof:
        streaks = cloud(n, 3, 8, 1.8)
    dirt = np.clip(0.55 + 0.75 * streaks, 0, 1.1) * np.clip(0.70 + 0.5 * damp, 0, 1.1) * (0.88 + 0.24 * grain)
    tone = paint[:, :, 0] * np.where(glass > 0.8, 1, dirt) * (0.12 + 0.88 * light**1.25)
    if maker is roof:
        # Pools of rain: flat, and as clear as glass.
        pool = np.clip((cloud(n, 2, 11, 2.2) - 0.80) * 14, 0, 1) * (light > 0.86) * (paint[:, :, 2] > 0.5)
        tone, glass = tone * (1 - 0.6 * pool), np.maximum(glass, pool * 0.98)
    sheet = np.stack([np.clip(np.nan_to_num(tone), 0, 1) ** 0.6, sun, np.clip(glass, 0, 1)], -1)
    sheet = sheet.reshape(SIDE, 2, SIDE, 2, 3).mean((1, 3))
    Image.fromarray((np.clip(sheet, 0, 1) * 255).round().astype(np.uint8)).save(os.path.join(folder, f"wall_{maker.__name__}.png"))
    print(f"{maker.__name__:10} {len(shapes)} pieces {w:.1f} x {h:.1f} m")


if __name__ == "__main__":
    out = os.path.abspath(sys.argv[1])
    os.makedirs(out, exist_ok=True)
    for wall in WALLS:
        if not sys.argv[2:] or wall.__name__ in sys.argv[2:]:
            main(wall, out)
