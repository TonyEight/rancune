"""The four ships, built in Blender. Each one is made of what its pilot lost.

Ilan: the hull of a ferry in black glass, with sixty empty seats cut into two lids that open on an eye.
Nova: a wreck welded back together, a wing taken from another craft, a harpoon.
Suri: a rescue seaplane, the lamp of a clinic, wings sewn back with blue thread.
Watchers: all the same, with the name plate filed off.
A ship is a set of parts that move: src/js/ships.js knows where each one turns.
Usage: python tools/forge/ships.py <folder> [ship]
"""
import math
import os
import sys
from pickle import dump

import bpy
import numpy as np
from PIL import Image

from shapes import bake, box, loft, paint, plate, ring, tube

SIDE = 512
BLUE = (0.03, 0.20, 0.75)


def both(*shapes):
    return [*shapes, *[s.flip() for s in shapes]]


def ilan():
    paints = {
        "hull": paint("hull", (0.014, 0.019, 0.032), (0.62, 0.78, 0.92), (0.34, 0.16), wear=0.62),
        "blade": paint("blade", (0.012, 0.016, 0.028), (0.80, 0.94, 1.0), None, wear=0.80, brush=0.06),
        "deck": paint("deck", (0.085, 0.10, 0.12), (0.55, 0.64, 0.70), (0.12, 0.12), wear=0.6),
        "steel": paint("steel", (0.12, 0.14, 0.16), (0.55, 0.60, 0.64), wear=0.6, brush=0.4),
        "seat": paint("seat", (0.34, 0.40, 0.44), (0.62, 0.62, 0.58), wear=0.4),
        "vest": paint("vest", (0.80, 0.17, 0.02), (0.75, 0.70, 0.62), wear=0.45),
        "light": paint("light", (0.45, 0.85, 1.0), wear=0, dirt=(0.2, 0.5, 0.7)),
        "dark": paint("dark", (0.006, 0.007, 0.010), wear=0),
    }
    hull = [
        # The ferry: straight sides, a square stern, a bow that has become a point.
        loft([(-1.12, 0.27, 0.17, -0.15), (-1.02, 0.36, 0.20, -0.20), (-0.55, 0.42, 0.20, -0.23), (0.25, 0.41, 0.19, -0.22), (0.72, 0.30, 0.17, -0.18), (1.12, 0.14, 0.13, -0.10), (1.52, 0.02, 0.05, -0.02)], 16, 3.4, shine=0.95),
        # Where the lids lie: a well, with the eye at the bottom.
        plate([(-0.30, -0.80), (0.30, -0.80), (0.33, 0.0), (0.22, 0.52), (0, 0.66), (-0.22, 0.52), (-0.33, 0.0)], 0.215, 0.05, 0.03, 0.3, paint="dark", shine=0.8),
        # The bridge of the captain, and its lit window.
        box(0, 0.80, 0.14, 0.26, 0.20, 0.13, 0.72, paint="hull", shine=0.9),
        box(0, 0.905, 0.185, 0.20, 0.02, 0.05, paint="light", shine=1, glow=0.7),
        tube([(0, 0.78, 0.25), (0, 0.74, 0.40)], [0.018, 0.008], 5, paint="steel", shine=0.7),
        # The ramp, folded on the stern.
        box(0, -1.06, 0.10, 0.42, 0.05, 0.14, 0.9, paint="steel", shine=0.5),
    ]
    hull += both(
        tube([(0.40, -0.98, 0.02), (0.455, -0.5, 0.02), (0.45, 0.25, 0.02), (0.335, 0.74, 0.02), (0.15, 1.16, 0.02)], 0.030, 6, paint="steel", shine=0.6),
        tube([(0.20, -0.95, -0.02), (0.20, -1.18, -0.02), (0.20, -1.34, -0.02)], [0.12, 0.135, 0.10], 10, paint="steel", shine=0.7),
        tube([(0.20, -1.33, -0.02), (0.20, -1.36, -0.02)], [0.085, 0.07], 10, paint="light", shine=0, glow=1),
        ring(0.30, -0.93, 0.215, 0.066, 0.024, 14, 6, paint="vest", shine=0.35),
        plate([(0.30, -0.70), (0.74, -1.30), (0.70, -1.52), (0.24, -1.02)], 0.02, 0.05, 0.05, paint="blade", shine=0.9).turn("y", -0.35),
    )
    # A blade swept forward, as long as the ship. It opens at full speed.
    wing = [
        plate([(0.02, -0.34), (0.26, -0.60), (0.62, -0.50), (0.78, -0.10), (0.80, 0.55), (0.70, 1.42), (0.62, 0.62), (0.50, 0.16), (0.30, 0.02), (0.02, 0.10)], 0.0, 0.085, 0.085, 0.0, paint="blade", shine=0.95),
        plate([(0.10, -0.36), (0.30, -0.46), (0.58, -0.36), (0.66, -0.02), (0.40, -0.06), (0.10, 0.0)], 0.045, 0.035, 0.02, 0.5, paint="hull", shine=0.9),
        plate([(0.50, -0.52), (0.86, -0.92), (0.72, -0.42)], 0.0, 0.05, 0.04, paint="blade", shine=0.95),
        box(0.70, 0.20, 0.03, 0.035, 0.42, 0.02, paint="light", shine=0, glow=0.55),
        box(0.02, -0.12, -0.04, 0.10, 0.34, 0.10, paint="steel", shine=0.6),
    ]
    # Half of the deck: thirty seats that nobody has filled.
    lid = [plate([(0.0, -0.78), (0.28, -0.78), (0.31, 0.0), (0.20, 0.50), (0.0, 0.63)], 0.0, 0.035, 0.02, 0.4, paint="deck", shine=0.55)]
    for row in range(10):
        y = -0.70 + row * 0.118
        for col in range(3):
            x = 0.055 + col * (0.082 if y < 0.18 else 0.082 - (y - 0.18) * 0.09)
            lid += [box(x, y, 0.016, 0.062, 0.055, 0.020, 0.92, paint="seat", shine=0.25), box(x, y - 0.026, 0.016, 0.062, 0.016, 0.050, 0.9, paint="seat", shine=0.25)]
    lid = [s.move(-0.31, 0, 0) for s in lid]
    # What was under the deck: an eye as long as the ship, with a slit for a pupil.
    ball = lambda z, k, **more: loft([(-0.24 * k, 0.03, z, z - 0.02), (-0.17 * k, 0.17 * k, z + 0.035, z - 0.02), (0, 0.24 * k, z + 0.055, z - 0.02), (0.17 * k, 0.17 * k, z + 0.035, z - 0.02), (0.24 * k, 0.03, z, z - 0.02)], 20, 2.0, **more)
    eye = [
        ball(0.0, 1.0, paint="sclera", shine=0.8),
        ball(0.022, 0.72, paint="iris", shine=0.9, glow=0.45),
        ball(0.040, 0.52, paint="light", shine=0.9, glow=0.30),
        plate([(0, -0.15), (0.032, 0), (0, 0.15), (-0.032, 0)], 0.102, 0.02, 0.01, 0.2, paint="dark", shine=1),
    ]
    paints["sclera"] = paint("sclera", (0.55, 0.52, 0.47), wear=0, spots=(0.42, 0.20, 0.18))
    paints["iris"] = paint("iris", (0.05, 0.30, 0.52), (0.6, 0.9, 1.0), wear=0.5, brush=0.7)
    return {"hull": hull, "wing": [s.move(3, 0, 0) for s in wing], "lid": [s.move(5, 0, 0) for s in lid], "eye": [s.move(7, 0, 0) for s in eye]}, paints, {"wing": 3, "lid": 5, "eye": 7}


def nova():
    paints = {
        "hull": paint("hull", (0.16, 0.035, 0.022), (0.42, 0.40, 0.38), (0.26, 0.20), wear=0.75, spots=(0.20, 0.075, 0.025), bump=0.7),
        "other": paint("other", (0.62, 0.60, 0.54), (0.35, 0.33, 0.32), (0.22, 0.15), wear=0.55, bump=0.5),
        "stripe": paint("stripe", (0.06, 0.12, 0.20), (0.5, 0.5, 0.5), wear=0.7),
        "patch": paint("patch", (0.22, 0.20, 0.19), (0.58, 0.56, 0.54), wear=0.8, brush=0.5, spots=(0.24, 0.09, 0.03)),
        "steel": paint("steel", (0.10, 0.09, 0.09), (0.62, 0.58, 0.55), wear=0.7, brush=0.4),
        "weld": paint("weld", (0.35, 0.27, 0.20), (0.7, 0.62, 0.5), wear=0.4, bump=0.9),
        "light": paint("light", (1.0, 0.30, 0.10), wear=0, dirt=(0.8, 0.15, 0.03)),
    }
    rng = np.random.default_rng(4)
    hull = [
        loft([(-1.05, 0.20, 0.16, -0.16), (-0.8, 0.27, 0.22, -0.20), (-0.1, 0.26, 0.24, -0.20), (0.5, 0.20, 0.17, -0.15), (0.92, 0.12, 0.09, -0.09), (1.06, 0.07, 0.05, -0.06)], 12, 2.2, shine=0.35),
        plate([(-0.09, 0.30), (0.09, 0.30), (0.07, 0.62), (-0.06, 0.62)], 0.205, 0.07, 0.03, 0.2, paint="stripe", shine=0.95).turn("x", -0.10),
        # The wing of a liner: too large, and of another colour.
        plate([(0.18, 0.34), (1.42, -0.62), (1.50, -0.92), (1.30, -0.94), (0.20, -0.52)], 0.03, 0.075, 0.05, 0.25, paint="other", shine=0.5),
        plate([(0.98, -0.30), (1.10, -0.39), (1.02, -0.80), (0.88, -0.75)], 0.074, 0.012, paint="stripe", shine=0.5),
        plate([(1.38, -0.70), (1.52, -0.90), (1.58, -1.30), (1.44, -1.10)], 0.10, 0.05, 0.03, 0.3, paint="other", shine=0.5).turn("y", -0.1),
        tube([(0.72, -0.10, -0.08), (0.72, -0.5, -0.08), (0.72, -0.82, -0.08)], [0.10, 0.12, 0.08], 10, paint="other", shine=0.5),
        tube([(0.72, -0.81, -0.08), (0.72, -0.84, -0.08)], [0.065, 0.05], 10, paint="light", shine=0, glow=1),
        # What is left of her own wing: a stump, and the frame that held it.
        plate([(-0.18, 0.22), (-0.52, 0.02), (-0.60, -0.10), (-0.50, -0.16), (-0.66, -0.30), (-0.46, -0.34), (-0.50, -0.52), (-0.18, -0.46)], 0.02, 0.07, 0.03, 0.4, paint="hull", shine=0.35),
        tube([(-0.40, -0.05, 0.0), (-0.86, -0.30, 0.0), (-1.02, -0.56, 0.0)], [0.025, 0.02, 0.012], 5, paint="steel", shine=0.6),
        tube([(-0.40, -0.40, 0.0), (-0.86, -0.30, 0.0)], 0.016, 5, paint="steel", shine=0.6),
        tube([(-0.40, -0.22, 0.0), (-0.72, -0.44, 0.0), (-0.95, -0.48, 0.0)], 0.014, 5, paint="steel", shine=0.6),
        # One engine and a half.
        tube([(0.05, -0.90, 0.02), (0.05, -1.15, 0.02), (0.05, -1.40, 0.02)], [0.17, 0.20, 0.14], 12, paint="steel", shine=0.6),
        tube([(0.05, -1.39, 0.02), (0.05, -1.42, 0.02)], [0.12, 0.09], 12, paint="light", shine=0, glow=1),
        tube([(-0.24, -0.72, 0.0), (-0.24, -1.12, 0.0)], [0.09, 0.075], 8, paint="hull", shine=0.4),
        ring(-0.05, -0.45, 0.225, 0.12, 0.030, 16, 5, paint="steel", shine=0.6),
        ring(-0.05, -0.45, 0.255, 0.085, 0.024, 14, 5, paint="patch", shine=0.6),
    ]
    for x, y, w, d, a in ((0.10, -0.12, 0.20, 0.26, 0.2), (-0.12, 0.10, 0.16, 0.18, -0.3), (0.14, -0.72, 0.18, 0.2, 0.1), (-0.13, -0.76, 0.14, 0.2, 0.4)):
        hull.append(box(0, 0, 0, w, d, 0.022, 0.94, paint="patch", shine=0.6).turn("z", a).move(x, y, 0.205))
        for k in range(5):
            hull.append(box(0, 0, 0, 0.03, 0.03, 0.018, 0.6, paint="weld", shine=0.5).move(-w / 2, -d / 2 + d * k / 4, 0.014).turn("z", a).move(x, y, 0.205))
    for k in range(9):
        hull.append(box(0.19 + rng.uniform(-0.01, 0.01), -0.46 + k * 0.09, 0.055, 0.045, 0.045, 0.03, 0.6, paint="weld", shine=0.5))
    # The harpoon leaves on the side where she has nothing left.
    harpoon = [
        tube([(-0.34, -0.55, 0.06), (-0.34, 1.35, 0.06)], [0.030, 0.026], 6, paint="steel", shine=0.8),
        plate([(-0.34, 1.86), (-0.22, 1.34), (-0.30, 1.42), (-0.30, 1.28), (-0.38, 1.28), (-0.38, 1.42), (-0.46, 1.34)], 0.06, 0.06, 0.05, paint="patch", shine=0.95),
        box(-0.34, 0.10, -0.02, 0.10, 0.34, 0.12, paint="hull", shine=0.4),
        box(-0.34, -0.42, 0.0, 0.09, 0.14, 0.11, paint="steel", shine=0.6),
    ]
    return {"hull": hull, "harpoon": harpoon}, paints, {}


def suri():
    blue = [(1, 0, -0.62, -0.20, 0.42), (0.35, 1, -0.44, -0.9, -0.2), (0, 1, -0.16, -1.2, -0.72), (-1, 0, -0.95, -0.25, 0.4), (1, 0.4, 0.58, -0.3, 0.5)]
    paints = {
        "cloth": paint("cloth", (0.66, 0.60, 0.48), (0.40, 0.33, 0.24), None, wear=0.25, bump=0.5, stitch=dict(lines=blue, colour=BLUE)),
        "cloth2": paint("cloth2", (0.40, 0.44, 0.40), (0.3, 0.27, 0.22), None, wear=0.3, bump=0.5),
        "hull": paint("hull", (0.74, 0.18, 0.03), (0.70, 0.66, 0.58), (0.30, 0.22), wear=0.55),
        "white": paint("white", (0.72, 0.74, 0.72), (0.34, 0.36, 0.38), (0.24, 0.20), wear=0.45),
        "steel": paint("steel", (0.20, 0.22, 0.22), (0.62, 0.64, 0.64), wear=0.6, brush=0.4),
        "glass": paint("glass", (0.03, 0.07, 0.09), (0.3, 0.4, 0.45), wear=0.2),
        "light": paint("light", (1.0, 0.95, 0.78), wear=0, dirt=(0.8, 0.7, 0.5)),
    }
    hull = [
        loft([(-1.30, 0.03, 0.12, 0.02), (-0.9, 0.09, 0.14, -0.02), (-0.4, 0.20, 0.20, -0.14), (0.15, 0.24, 0.22, -0.17), (0.55, 0.20, 0.17, -0.14), (0.80, 0.10, 0.08, -0.08)], 12, 2.4, paint="white", shine=0.6),
        plate([(-0.12, 0.18), (0.12, 0.18), (0.13, 0.44), (0.07, 0.62), (-0.07, 0.62), (-0.13, 0.44)], 0.20, 0.10, 0.05, 0.1, paint="glass", shine=1).turn("x", -0.08),
        # The wing: canvas over a frame, one straight piece from tip to tip.
        plate([(-1.30, -0.26), (-1.34, 0.04), (-1.24, 0.22), (-0.2, 0.30), (0.2, 0.30), (1.24, 0.22), (1.34, 0.04), (1.30, -0.26), (0.2, -0.26), (-0.2, -0.26)], 0.25, 0.05, 0.05, 0.35, paint="cloth", shine=0.12),
        plate([(0.72, -0.20), (1.08, -0.20), (1.02, 0.14), (0.68, 0.10)], 0.278, 0.014, paint="cloth2", shine=0.1),
        plate([(-1.12, -0.12), (-0.86, -0.18), (-0.80, 0.18), (-1.06, 0.16)], 0.278, 0.014, paint="cloth2", shine=0.1),
        plate([(-0.40, -1.08), (0.40, -1.08), (0.44, -1.26), (0.10, -1.34), (-0.10, -1.34), (-0.44, -1.26)], 0.10, 0.03, 0.03, 0.4, paint="cloth", shine=0.12),
        box(0, -1.18, 0.10, 0.03, 0.30, 0.26, 0.6, paint="hull", shine=0.5),
        # The lamp of the clinic, that she took with her.
        tube([(0, 0.70, 0.0), (0, 0.98, 0.02)], 0.030, 6, paint="steel", shine=0.6),
        loft([(0.0, 0.05, 0.05, -0.05), (0.05, 0.19, 0.19, -0.19), (0.10, 0.22, 0.22, -0.22), (0.12, 0.20, 0.20, -0.20)], 16, 2.0, paint="white", shine=0.7).turn("x", 0.95).move(0, 0.98, 0.0),
    ]
    for k in range(6):
        a = k * 2 * math.pi / 5
        r = 0.115 if k < 5 else 0
        hull.append(loft([(0.0, 0.045, 0.045, -0.045), (0.02, 0.035, 0.035, -0.035)], 8, 2.0, paint="light", shine=0, glow=1).move(r * math.cos(a), 0.12, r * math.sin(a)).turn("x", 0.95).move(0, 0.98, 0.0))
    hull += both(
        loft([(-0.95, 0.03, -0.10, -0.17), (-0.6, 0.09, -0.07, -0.25), (0.1, 0.115, -0.06, -0.29), (0.7, 0.09, -0.06, -0.24), (1.02, 0.02, -0.08, -0.14)], 10, 2.4, paint="hull", shine=0.55).move(0.56, 0, 0),
        tube([(0.56, 0.32, -0.08), (0.50, 0.12, 0.24)], 0.018, 5, paint="steel", shine=0.6),
        tube([(0.56, -0.38, -0.08), (0.50, -0.14, 0.24)], 0.018, 5, paint="steel", shine=0.6),
        tube([(0.56, 0.3, -0.12), (0.16, 0.2, -0.10)], 0.014, 5, paint="steel", shine=0.6),
        tube([(0.56, -0.30, 0.30), (0.56, 0.05, 0.31), (0.56, 0.36, 0.30)], [0.05, 0.085, 0.07], 10, paint="white", shine=0.6),
        tube([(0.56, -0.30, 0.30), (0.56, -0.33, 0.30)], [0.045, 0.03], 8, paint="light", shine=0, glow=0.8),
    )
    blade = [
        tube([(0, 0, 0), (0, 0.07, 0)], [0.035, 0.01], 8, paint="steel", shine=0.8),
        *[plate([(-0.022, 0.02), (0.022, 0.02), (0.032, 0.24), (0.010, 0.30), (-0.02, 0.24)], 0, 0.012, paint="steel", shine=0.6).turn("x", math.pi / 2).turn("y", k * 2 * math.pi / 3).move(0, 0.025, 0) for k in range(3)],
    ]
    return {"hull": hull, "blade": [s.move(3, 0, 0) for s in blade]}, paints, {"blade": 3}


def watcher():
    paints = {
        "hull": paint("hull", (0.30, 0.31, 0.31), (0.60, 0.60, 0.58), (0.30, 0.18), wear=0.35),
        "dark": paint("dark", (0.045, 0.048, 0.052), (0.42, 0.42, 0.42), (0.18, 0.12), wear=0.45),
        # The place of the name: metal filed to the bone.
        "filed": paint("filed", (0.52, 0.50, 0.46), (0.86, 0.84, 0.80), wear=0.9, brush=0.95, bump=0.9),
        "steel": paint("steel", (0.16, 0.16, 0.16), (0.62, 0.62, 0.60), wear=0.5, brush=0.3),
        "light": paint("light", (1.0, 0.93, 0.76), wear=0, dirt=(0.7, 0.6, 0.4)),
    }
    hull = [
        plate([(0, 1.28), (0.17, 0.52), (0.30, 0.10), (0.34, -0.62), (0.18, -0.92), (0, -0.80), (-0.18, -0.92), (-0.34, -0.62), (-0.30, 0.10), (-0.17, 0.52)], 0, 0.26, 0.13, 0.12, paint="hull", shine=0.45),
        plate([(0, 0.98), (0.055, 0.40), (0.055, 0.02), (-0.055, 0.02), (-0.055, 0.40)], 0.125, 0.04, 0.02, 0.4, paint="dark", shine=0.9),
        box(0, 0.30, 0.135, 0.040, 0.42, 0.02, paint="light", shine=0, glow=0.9),
        box(0, -0.36, 0.115, 0.34, 0.15, 0.030, 0.96, paint="filed", shine=0.9),
        # A hoop, like the one over the heads of saints, that keeps them all at the same height.
        ring(0, -0.28, 0, 0.94, 0.036, 40, 6, start=0.56, end=0.94, paint="dark", shine=0.7),
        ring(0, -0.28, 0, 0.94, 0.036, 40, 6, start=0.06, end=0.44, paint="dark", shine=0.7),
    ]
    hull += both(
        plate([(0.26, 0.06), (0.90, -0.10), (0.98, -0.30), (0.90, -0.42), (0.28, -0.44)], 0, 0.07, 0.04, 0.3, paint="hull", shine=0.45),
        plate([(0.94, 0.28), (1.02, -0.24), (0.98, -0.78), (0.86, -0.26)], 0, 0.09, 0.05, 0.2, paint="dark", shine=0.6),
        box(0.14, -0.80, 0.02, 0.05, 0.26, 0.20, 0.7, paint="dark", shine=0.6),
        tube([(0.17, -0.82, 0.0), (0.17, -1.02, 0.0)], [0.075, 0.09], 10, paint="steel", shine=0.6),
        tube([(0.17, -1.01, 0.0), (0.17, -1.04, 0.0)], [0.07, 0.055], 10, paint="light", shine=0, glow=1),
    )
    return {"hull": hull}, paints, {}


SHIPS = {"ilan": ilan, "nova": nova, "suri": suri, "watcher": watcher}


def main(name, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts, paints, away = SHIPS[name]()
    corners, colour, relief = bake(name, parts, paints, SIDE)
    # Parts baked beside the ship come back around the point where they turn.
    for k, x in away.items():
        corners[k][:, 0] -= x
    save = lambda a, k: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, f"ship_{name}_{k}.png"))
    save(np.clip(colour, 0, 1) ** (1 / 2.2), "colour")
    save(relief, "relief")
    with open(os.path.join(out, f"ship_{name}.pickle"), "wb") as f:
        dump({f"{name}.{k}": v for k, v in corners.items()}, f)
    print(name, {k: len(v) // 3 for k, v in corners.items()}, flush=True)


if __name__ == "__main__":
    folder = os.path.abspath(sys.argv[1])
    os.makedirs(folder, exist_ok=True)
    for ship in sys.argv[2:] or SHIPS:
        main(ship, folder)
