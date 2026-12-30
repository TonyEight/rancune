"""The four ships, sculpted then engraved with the tools of the enemies. Each one is made of what its pilot lost.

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
from scipy.interpolate import PchipInterpolator

from coats import lit, rope, scratched, steel
from flesh import Part, around, ball, bezier, blade, brick, cells, engrave, fbm, lathe, mirror, mix, rod, smax, smin, solid, spin, spline, step, strands, turned, vec

SIDE = 512
BLUE = (0.04, 0.22, 0.85)

# ------------------------------------------------------------------ what a shipyard needs


def both(*parts):
    return [*parts, *[p.twin() for p in parts]]


def hull(stations, square=2.6, n=300, m=300, **more):
    """A smooth hull through sections. A section: place along the ship, half width, top, bottom.
    Returns the part, then where each point stands along the ship and around it, as lengths."""
    q = np.array(stations, float)
    y = np.linspace(q[0, 0], q[-1, 0], m)
    w, top, low = (PchipInterpolator(q[:, 0], q[:, k])(y) for k in (1, 2, 3))
    a = np.linspace(0, 2 * math.pi, n, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    u, v = np.sign(c) * np.abs(c) ** (2 / square), np.sign(s) * np.abs(s) ** (2 / square)
    points = np.stack([u * w[:, None], np.repeat(y[:, None], n, 1), ((top + low) / 2)[:, None] + v * ((top - low) / 2)[:, None]], -1)
    # The points of a section are spread evenly along its outline: a square section would leave its sides empty.
    for j in range(m):
        ring = np.r_[points[j], points[j][:1]]
        far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring, axis=0), axis=1))]
        points[j] = np.stack([np.interp(np.linspace(0, far[-1], n, endpoint=False), far, ring[:, k]) for k in range(3)], 1)
    round_ = np.linalg.norm(np.diff(np.concatenate([points, points[:, :1]], 1), axis=1), axis=-1)
    around_ = np.cumsum(round_, 1) - round_
    i = np.arange((m - 1) * n).reshape(-1, n)
    j = np.roll(i, -1, 1)
    tri = [np.stack([i, j + n, j], -1).reshape(-1, 3), np.stack([i, i + n, j + n], -1).reshape(-1, 3)]
    v = np.concatenate([points.reshape(-1, 3), points[[0, -1]].mean(1)])
    ends = np.arange(n)
    tri += [np.stack([np.full(n, m * n), ends, np.roll(ends, -1)], 1), np.stack([np.full(n, m * n + 1), (m - 1) * n + np.roll(ends, -1), (m - 1) * n + ends], 1)]
    p = Part(v, np.concatenate(tri), **more)
    # Counted from the middle of the top, so that the plates of both sides answer each other.
    quarter = around_ - around_[:, n // 4 : n // 4 + 1]
    return p, np.r_[np.repeat(y, n), y[0], y[-1]], np.r_[quarter.ravel(), 0, 0]


def edge_of(q, outline):
    """How far each point of a drawing is from an outline: negative inside."""
    a = np.array(outline, float)
    b = np.roll(a, -1, 0)
    best, inside = np.full(q.shape[:-1], 1e9), np.zeros(q.shape[:-1], bool)
    for (x0, y0), (x1, y1) in zip(a, b):
        ex, ey, wx, wy = x1 - x0, y1 - y0, q[..., 0] - x0, q[..., 1] - y0
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        best = np.minimum(best, np.hypot(wx - ex * t, wy - ey * t))
        inside ^= ((y0 > q[..., 1]) != (y1 > q[..., 1])) & (q[..., 0] < ex * (q[..., 1] - y0) / (ey + 1e-12) + x0)
    return np.where(inside, -best, best)


def slab(outline, z=0.0, thick=0.06, edge=0.05, sharp=0.15, keep=400, grain=0.010, **more):
    """A wing or a plate cut along an outline, round on its rim. sharp: what is left of its thickness there."""
    o = np.array(outline, float)

    def f(p):
        d = edge_of(p[..., :2], o)
        h = thick / 2 * (sharp + (1 - sharp) * np.sqrt(np.clip(1 - np.clip(1 + d / edge, 0, 1) ** 2, 0, 1)))
        side = np.abs(p[..., 2] - z) - h
        return np.where(d > 0, np.hypot(d, np.maximum(side, 0)) + 1e-4, np.maximum(side, d)) * 0.8

    lo, hi = o.min(0), o.max(0)
    p = solid(f, (*(lo - 0.03), z - thick), (*(hi + 0.03), z + thick), min(grain, thick / 3.2), 0.4, keep=keep, **more)
    p.rim = -edge_of(p.v[:, :2], o)
    return p


def plating(p, u, w, long=0.30, high=0.16, seed=0, gap=0.007, deep=0.009, rivets=0.052, where=1.0):
    """Sheets riveted side by side. u, w: place along and across. Returns the joints, then the tone of each sheet."""
    rng = np.random.default_rng(seed)
    row = np.floor(w / high).astype(int)
    first = row.min()
    shift = rng.random(row.max() - first + 1)[row - first] * long
    col = np.floor((u + shift) / long).astype(int)
    du, dw = (u + shift) - col * long, w - row * high
    near = np.minimum(np.minimum(du, long - du), np.minimum(dw, high - dw))
    joint = step(gap, gap * 0.35, near) * where
    tone = rng.random(4096)[(row * 131 + col * 17) % 4096]
    p.carve((-deep * joint + 0.004 * (tone - 0.5) * step(gap, gap * 2, near)) * np.broadcast_to(where, len(u)))
    if rivets:
        # A line of heads on each side of a joint.
        beside, along = np.where(np.minimum(du, long - du) < np.minimum(dw, high - dw), 0, 1), None
        along = np.where(beside == 0, dw, du)
        head = np.hypot(((along / rivets) % 1 - 0.5) * rivets, near - 0.021)
        p.carve(0.0055 * step(0.0095, 0.004, head) * where)
    return joint, tone


def livery(p, colour, seed=0, worn=0.35, joint=0.0, tone=0.5, under=(0.34, 0.36, 0.40)):
    """Paint of a ship: each sheet has its own age, black in the joints, metal where it was knocked."""
    v, colour, under = p.v, np.array(colour), np.array(under)
    c, low, grain = p.curve(3), p.soft(p.curve(18), 5), fbm(v, 21, 4, seed + 7, 0.62)
    p.colour[:] = mix(colour * 0.74, colour * 1.06, fbm(v, 5, 5, seed + 1))
    p.shade(0.78 + 0.40 * np.broadcast_to(tone, len(v)))
    # Rain and speed draw everything backwards; the paint leaves first where hands and shells have passed.
    p.paint(colour * 0.35, 0.55 * step(0.56, 0.86, fbm(v * (1, 0.14, 1), 13, 4, seed + 2)))
    chip = step(0.86 - 0.34 * worn, 0.90 - 0.34 * worn, 0.72 * grain + 0.20 * np.maximum(c, 0) + 0.30 * (fbm(v, 3.2, 3, seed + 8) - 0.35))
    p.carve(-0.004 * chip).paint(under * (0.55 + 0.6 * grain[:, None]), 0.92 * chip)
    if under[0] > 0.9 * under[2]:
        p.paint((0.20, 0.065, 0.022), 0.60 * step(0.60, 0.85, fbm(v * (1, 0.12, 1), 12, 3, seed + 9)) * step(0.45, 0.7, fbm(v, 2.6, 3, seed + 4)))
    p.paint(np.minimum(under * 1.3, 1), 0.55 * step(0.45, 1.1, c)).paint((0.010, 0.009, 0.010), 0.75 * step(-0.05, -1.0, low))
    return p.paint((0.012, 0.011, 0.013), 0.88 * np.broadcast_to(joint, len(p.v)))


def nozzle(x, z, front, back, r, seed=0, keep=360, petals=14, tone=(0.30, 0.31, 0.33)):
    """An engine: its rings, its petals blued by the heat, its fire inside."""
    long = front - back
    out = [(back + 0.30 * long, 0.0001), (back + 0.30 * long, r * 0.58), (back + 0.02, r * 0.80), (back, r * 0.86), (back + 0.01, r * 0.92), (back + 0.34 * long, r * 1.0), (back + 0.36 * long, r * 1.07), (back + 0.44 * long, r * 1.07), (back + 0.46 * long, r * 0.98), (back + 0.78 * long, r * 1.04), (back + 0.80 * long, r * 1.12), (back + 0.88 * long, r * 1.10), (front - 0.01, r * 0.84), (front, 0.0001)]
    p = lathe(out, 240, shine=0.75, keep=keep, detail=1.0)
    a, y = np.arctan2(p.v[:, 0], p.v[:, 2]), p.v[:, 1]
    far = np.hypot(p.v[:, 0], p.v[:, 2])
    low = step(back + 0.34 * long, back + 0.32 * long, y) * (far > r * 0.5)
    fold = np.abs((a / (2 * math.pi) * petals) % 1 - 0.5)
    p.carve(-0.010 * step(0.44, 0.49, fold) * low)
    ribs = np.abs(((y - back) / long * 22) % 1 - 0.5)
    p.carve(0.006 * step(0.30, 0.15, ribs) * (y > back + 0.48 * long) * (y < back + 0.76 * long))
    steel(p, tone, 0.35, seed)
    p.paint((0.20, 0.13, 0.32), 0.6 * step(back + 0.26 * long, back + 0.12 * long, y)).paint((0.55, 0.30, 0.10), 0.55 * step(back + 0.12 * long, back, y)).paint((0.015, 0.012, 0.012), 0.8 * step(0.44, 0.49, fold) * low)
    p.move((x, 0, z))
    fire = lathe([(back + 0.12 * long, 0.0001), (back + 0.13 * long, r * 0.50), (back + 0.22 * long, r * 0.64), (back + 0.24 * long, 0.0001)], 60, shine=0, glow=1.0, keep=44, detail=0.3).move((x, 0, z))
    return [p, lit(fire, (1, 0.94, 0.86))]


def hatch(at, half, turn=0.0, keep=60, slots=0, **more):
    """A raised trap with its bolts. slots: how many slits, for a vent."""
    at, (w, l, h) = vec(*at), half

    def f(p):
        q = turned(p - at, "z", turn)
        a = brick(q, (0, 0, 0), half, 0.35 * h)
        for i in range(slots):
            a = smax(a, -brick(q, (0, -l * 0.72 + 1.44 * l * i / max(1, slots - 1), h), (w * 0.72, l * 0.30 / slots * 1.6, h * 0.8), 0.002), 0.003)
        bolt = np.hypot(np.abs(q[..., 0]) - w * 0.80, np.abs(q[..., 1]) - l * 0.84)
        return np.minimum(a, np.maximum(bolt - min(w, l) * 0.11, q[..., 2] - h * 1.35)) if not slots else a

    r = math.hypot(w, l) + 0.01
    return solid(f, at - (r, r, h * 1.6), at + (r, r, h * 1.6), 0.0068, 0.3, keep=keep, **more)


def pipes(curves, r, keep=140, grain=0.0085, tone=(0.10, 0.10, 0.11), rust=0.4, seed=3, clamps=0.16, **more):
    """Cables or pipes in one piece, with a clamp here and there."""
    lines = [spline(c, 220) for c in curves]

    def f(p):
        out = 1e9
        for line in lines:
            out = np.minimum(out, rod(p, line, r))
        return out

    all_ = np.concatenate(lines)
    p = solid(f, all_.min(0) - 2 * r, all_.max(0) + 2 * r, min(grain, r * 0.45), 0.3, keep=keep, **{"shine": 0.5, "detail": 0.7, **more})
    u = p.v[:, 1] + 0.4 * p.v[:, 0]
    ring = step(0.030, 0.022, np.abs((u / clamps) % 1 - 0.5) * clamps)
    p.carve(r * 0.28 * ring)
    return steel(p, tone, rust, seed, 0.001).paint((0.45, 0.45, 0.46), 0.6 * ring)


# ------------------------------------------------------------------ Ilan


def ilan():
    glass, bare = (0.016, 0.022, 0.040), (0.46, 0.60, 0.74)
    # The ferry: straight sides, a square stern, a bow that has become a point.
    sides = [(-1.12, 0.29, 0.17, -0.15), (-1.06, 0.36, 0.195, -0.19), (-0.90, 0.395, 0.20, -0.215), (-0.55, 0.42, 0.20, -0.23), (0.25, 0.41, 0.19, -0.22), (0.72, 0.30, 0.17, -0.18), (1.12, 0.14, 0.13, -0.10), (1.40, 0.045, 0.075, -0.035), (1.52, 0.012, 0.045, -0.005)]
    body, u, w = hull(sides, 3.6, 380, 360, shine=0.95, keep=1100, detail=1.0)
    joint, tone = plating(body, u, w, 0.34, 0.118, 2)
    livery(body, glass, 3, 0.42, joint * 0.7, tone, bare)
    # A water line, and what the sea has left under it.
    body.paint((0.40, 0.055, 0.035), 0.85 * step(-0.105, -0.115, body.v[:, 2]) * step(0.35, 0.5, fbm(body.v, 7, 4, 4))).paint((0.60, 0.68, 0.72), 0.75 * step(0.010, 0.006, np.abs(body.v[:, 2] + 0.095)))
    d, _ = cells(body.v, 30, 5)
    shells = step(0.60, 0.72, fbm(body.v, 4, 3, 6)) * step(-0.10, -0.16, body.v[:, 2])
    body.carve(0.012 * shells * step(0, 0.012, d)).paint((0.50, 0.50, 0.46), 0.7 * shells)
    parts = [body]
    # Where the lids lie: a well with its ribs, and the eye at the bottom.
    well = slab([(-0.32, -0.82), (0.32, -0.82), (0.35, 0.0), (0.235, 0.53), (0, 0.69), (-0.235, 0.53), (-0.35, 0.0)], 0.205, 0.07, 0.035, 0.3, 420, shine=0.7)
    ribs = np.abs((well.v[:, 1] * 8.0) % 1 - 0.5)
    inside = step(0.045, 0.060, well.rim)
    well.carve(-0.020 * inside + 0.012 * inside * step(0.16, 0.10, ribs))
    steel(well, (0.050, 0.060, 0.075), 0.2, 6).paint(bare, 0.6 * (1 - inside) * step(0.3, 0.6, fbm(well.v, 12, 4, 7)))
    parts.append(well)
    # The bridge of the captain: its windows all around, a radar, an aerial.
    house = solid(lambda p: smin(brick(p * np.stack([1 + 1.5 * (p[..., 2].clip(0.14, 0.3) - 0.14), 1 + 0 * p[..., 2], 1 + 0 * p[..., 2]], -1), (0, 0.80, 0.215), (0.125, 0.095, 0.075), 0.016), brick(p, (0, 0.775, 0.305), (0.075, 0.060, 0.022), 0.010), 0.008), (-0.17, 0.66, 0.12), (0.17, 0.94, 0.35), 0.0066, 0.3, shine=0.9, keep=220, detail=1.2)
    hv = house.v
    band = step(0.018, 0.014, np.abs(hv[:, 2] - 0.232)) * (np.abs(hv[:, 2] - 0.232) < 0.03)
    livery(house, (0.05, 0.06, 0.085), 8, 0.4, 0, 0.6, bare)
    pane = band * step(0.42, 0.36, np.abs(((hv[:, 0] + (hv[:, 1] - 0.8)) / 0.052) % 1 - 0.5))
    house.carve(-0.007 * pane).paint((0.70, 0.95, 1.0), pane)
    parts.append(house)
    parts.append(solid(lambda p: brick(p, (0, 0.898, 0.232), (0.088, 0.006, 0.013), 0.002), (-0.11, 0.88, 0.21), (0.11, 0.915, 0.255), 0.004, shine=1, glow=0.75, keep=16, detail=0.3))
    lit(parts[-1], (0.6, 0.93, 1.0))
    aerial = solid(lambda p: np.minimum(np.minimum(rod(p, bezier((0, 0.77, 0.31), (0, 0.75, 0.46)), 0.0075), brick(turned(p, "z", 0.5, (0, 0.765, 0.375)), (0, 0.765, 0.375), (0.085, 0.012, 0.012), 0.004)), rod(p, bezier((0.055, 0.75, 0.31), (0.075, 0.70, 0.42)), 0.005)), (-0.11, 0.66, 0.29), (0.11, 0.84, 0.48), 0.0052, shine=0.7, keep=110, detail=0.6)
    parts.append(steel(aerial, (0.45, 0.50, 0.54), 0.2, 9, 0.001))
    # Deck of the bow: anchor winch, hatch, rails.
    parts.append(livery(hatch((0, 1.075, 0.125), (0.050, 0.075, 0.014), keep=60, shine=0.7, detail=0.9), (0.12, 0.14, 0.17), 10, 0.5))
    winch = solid(lambda p: np.minimum(np.maximum(np.hypot(p[..., 1] - 0.965, p[..., 2] - 0.165) - 0.022 - 0.010 * (np.abs(np.abs(p[..., 0]) - 0.045) < 0.010), np.abs(p[..., 0]) - 0.060), brick(p, (0, 0.965, 0.142), (0.070, 0.030, 0.014), 0.004)), (-0.09, 0.91, 0.11), (0.09, 1.02, 0.22), 0.0058, 0.3, shine=0.6, keep=120, detail=0.8)
    parts.append(steel(winch, (0.30, 0.32, 0.34), 0.5, 11, 0.001))

    def rails(p):
        q = mirror(p)
        line = spline([(0.375, -0.86, 0.265), (0.395, -0.5, 0.265), (0.388, 0.2, 0.258), (0.300, 0.66, 0.245), (0.175, 0.98, 0.220)], 200)
        f = np.minimum(rod(q, line, 0.0062), rod(q, line - (0, 0, 0.030), 0.0045))
        for y in np.arange(-0.84, 0.98, 0.14):
            x, z = np.interp(y, line[:, 1], line[:, 0]), np.interp(y, line[:, 1], line[:, 2])
            f = np.minimum(f, np.maximum(np.hypot(q[..., 0] - x, q[..., 1] - y) - 0.0058, np.abs(q[..., 2] - z + 0.04) - 0.042))
        return f

    guard = steel(solid(rails, (-0.42, -0.90, 0.16), (0.42, 1.02, 0.29), 0.0056, 0.2, shine=0.6, detail=0.45), (0.40, 0.46, 0.52), 0.4, 12, 0.0)
    line = spline([(0.375, -0.86, 0.265), (0.395, -0.5, 0.265), (0.388, 0.2, 0.258), (0.300, 0.66, 0.245), (0.175, 0.98, 0.220)], 200)
    bars = [line[::22], line[::33] - (0, 0, 0.030)]
    for y in np.arange(-0.84, 0.98, 0.14):
        spot = np.array([np.interp(y, line[:, 1], line[:, 0]), y, np.interp(y, line[:, 1], line[:, 2])])
        bars.append(np.array([spot, spot - (0, 0, 0.08)]))
    guard.low = strands([b * (k, 1, 1) for b in bars for k in (1, -1)], 0.0078)
    parts.append(guard)
    # Round windows along the sides, still lit.
    holes = [(s, y) for y in np.arange(-0.86, 0.50, 0.125) for s in (-1, 1)]
    width = lambda y: PchipInterpolator([a[0] for a in sides], [a[1] for a in sides])(y)
    panes = solid(lambda p: np.min([ball(p, (s * (width(y) - 0.004), y, 0.075), (0.013, 0.026, 0.026)) for s, y in holes], 0), (-0.45, -0.95, 0.03), (0.45, 0.60, 0.12), 0.0068, shine=0.4, glow=0.85, keep=440, detail=0.25)
    parts.append(lit(panes, (0.62, 0.92, 1.0)))
    # The ramp, folded on the stern, with its chains.
    ramp = solid(lambda p: np.minimum(brick(p, (0, -1.115, 0.045), (0.235, 0.022, 0.125), 0.008), np.maximum(np.abs(((p[..., 0] / 0.075) % 1 - 0.5) * 0.075) - 0.008, brick(p, (0, -1.135, 0.045), (0.215, 0.014, 0.110), 0.004))), (-0.27, -1.18, -0.11), (0.27, -1.06, 0.20), 0.0066, 0.3, shine=0.6, keep=150, detail=0.9)
    parts.append(livery(ramp, (0.16, 0.19, 0.22), 14, 0.6))
    parts += both(pipes([[(0.255, -1.10, 0.18), (0.30, -0.99, 0.215), (0.285, -0.86, 0.225)]], 0.013, 60, tone=(0.4, 0.4, 0.42), clamps=0.045))
    # Bumpers, vents, lifebuoys, engines, fins.
    side = [(0.405, -1.00, 0.0), (0.445, -0.5, 0.0), (0.438, 0.25, 0.0), (0.330, 0.72, 0.0), (0.165, 1.13, 0.0)]
    bumper = solid(lambda p: rod(p, spline(side, 240), 0.027) + 0.004 * (np.abs(((p[..., 1]) / 0.10) % 1 - 0.5) > 0.42), (0.10, -1.05, -0.04), (0.49, 1.18, 0.04), 0.0098, 0.3, shine=0.5, keep=170, detail=0.6)
    parts += both(steel(bumper, (0.10, 0.12, 0.15), 0.35, 15).paint((0.55, 0.75, 0.90), 0.25 * step(0.2, 0.9, bumper.curve(3))))
    parts += both(livery(hatch((0.355, 0.30, 0.198), (0.024, 0.095, 0.013), keep=70, slots=6, shine=0.6, detail=0.8), (0.08, 0.10, 0.13), 16, 0.5))
    buoy = solid(lambda p: np.hypot(np.hypot(p[..., 0] - 0.285, p[..., 1] + 0.945) - 0.062, p[..., 2] - 0.225) - 0.023, (0.18, -1.05, 0.19), (0.39, -0.84, 0.26), 0.0066, 0.3, shine=0.35, keep=150, detail=0.9)
    a = np.arctan2(buoy.v[:, 0] - 0.285, buoy.v[:, 1] + 0.945)
    buoy.colour[:] = mix(vec(0.62, 0.11, 0.015), vec(0.86, 0.20, 0.03), fbm(buoy.v, 14, 4, 2))
    buoy.paint((0.80, 0.77, 0.70), step(0.10, 0.07, np.abs((a / (2 * math.pi) * 4) % 1 - 0.5))).paint((0.06, 0.03, 0.02), 0.7 * step(0.0, -1, buoy.soft(buoy.curve(12), 4)))
    parts += both(buoy)
    parts += nozzle(0.20, -0.02, -0.98, -1.36, 0.118, 17) + nozzle(-0.20, -0.02, -0.98, -1.36, 0.118, 18)
    fin = slab([(0.30, -0.70), (0.74, -1.30), (0.70, -1.52), (0.24, -1.02)], 0.02, 0.055, 0.05, 0.05, 220, shine=0.95)
    joint, tone = plating(fin, (fin.v[:, 0] + fin.v[:, 1]) * 0.7, (fin.v[:, 0] - fin.v[:, 1]) * 0.7, 0.22, 0.13, 4)
    livery(fin, glass, 19, 0.45, joint * 0.7, tone, bare).paint((0.75, 0.92, 1.0), 0.85 * step(0.015, 0.003, fin.rim))
    parts += both(fin.move(turn=spin("y", -20)))
    # Pipes that run from the bridge to the engines, on the deck.
    parts += both(pipes([[(0.345, -0.92, 0.205), (0.372, -0.4, 0.206), (0.366, 0.18, 0.200)], [(0.362, -0.92, 0.190), (0.392, -0.4, 0.190), (0.384, 0.14, 0.186)]], 0.0115, 110, tone=(0.16, 0.20, 0.26)))

    # A blade swept forward, as long as the ship. It opens at full speed.
    shape = [(0.02, -0.34), (0.26, -0.60), (0.62, -0.50), (0.78, -0.10), (0.815, 0.55), (0.70, 1.42), (0.62, 0.62), (0.50, 0.16), (0.30, 0.02), (0.02, 0.10)]
    wing = slab(shape, 0.0, 0.095, 0.10, 0.04, 760, shine=0.98)
    x, y = wing.v[:, 0], wing.v[:, 1]
    joint, tone = plating(wing, y + 0.35 * x, x - 0.10 * y, 0.31, 0.135, 7, where=step(0.055, 0.075, wing.rim))
    livery(wing, glass, 20, 0.40, joint * 0.7, tone, bare)
    wing.paint((0.80, 0.94, 1.0), 0.92 * step(0.026, 0.004, wing.rim + 0.018 * (fbm(wing.v, 16, 4, 3) - 0.5)))
    armour = slab([(0.10, -0.38), (0.30, -0.49), (0.57, -0.38), (0.655, -0.02), (0.40, -0.05), (0.10, 0.01)], 0.050, 0.040, 0.022, 0.4, 200, shine=0.9)
    joint, tone = plating(armour, armour.v[:, 0], armour.v[:, 1], 0.20, 0.155, 8)
    livery(armour, (0.035, 0.046, 0.072), 21, 0.5, joint, tone, bare)
    heel = slab([(0.50, -0.52), (0.86, -0.92), (0.72, -0.42)], 0.0, 0.055, 0.045, 0.05, 90, shine=0.95)
    livery(heel, glass, 22, 0.45, 0, 0.6, bare).paint((0.80, 0.94, 1.0), 0.9 * step(0.016, 0.003, heel.rim))
    strip = solid(lambda p: brick(p, (0.705, 0.20, 0.046), (0.014, 0.21, 0.010), 0.006), (0.67, -0.03, 0.02), (0.74, 0.43, 0.07), 0.0066, shine=0, glow=0.7, keep=30, detail=0.4)
    rimmed = solid(lambda p: smax(brick(p, (0.705, 0.20, 0.044), (0.029, 0.232, 0.014), 0.008), -brick(p, (0.705, 0.20, 0.06), (0.017, 0.214, 0.03), 0.004), 0.004), (0.66, -0.06, 0.02), (0.75, 0.46, 0.08), 0.0062, 0.2, shine=0.8, keep=110, detail=0.8)
    hinge = solid(lambda p: np.minimum(np.maximum(np.hypot(p[..., 0] - 0.03, p[..., 2]) - 0.056 - 0.012 * (np.abs(((p[..., 1]) / 0.11) % 1 - 0.5) < 0.22), np.abs(p[..., 1] + 0.12) - 0.20), rod(p, bezier((0.04, -0.12, 0.05), (0.18, -0.16, 0.075), (0.33, -0.22, 0.075)), 0.020)), (-0.06, -0.35, -0.09), (0.36, 0.11, 0.11), 0.0085, 0.3, shine=0.7, keep=240, detail=0.9)
    wings = [wing, armour, heel, lit(strip, (0.5, 0.88, 1.0)), steel(rimmed, (0.30, 0.36, 0.42), 0.2, 23, 0.001), steel(hinge, (0.22, 0.25, 0.29), 0.4, 24)]
    wings.append(pipes([[(0.12, -0.02, 0.055), (0.30, -0.02, 0.066), (0.52, 0.06, 0.060), (0.66, 0.36, 0.050)], [(0.12, -0.33, 0.060), (0.34, -0.43, 0.082), (0.60, -0.30, 0.066), (0.70, -0.06, 0.056)]], 0.0105, 130, tone=(0.14, 0.17, 0.22), seed=25))

    # Half of the deck: thirty seats that nobody has filled.
    lid = slab([(0.0, -0.78), (0.28, -0.78), (0.31, 0.0), (0.20, 0.50), (0.0, 0.63)], 0.0, 0.040, 0.022, 0.4, 170, shine=0.55, detail=1.0)
    joint, tone = plating(lid, lid.v[:, 1], lid.v[:, 0], 0.236, 0.105, 9, rivets=0.04)
    livery(lid, (0.085, 0.10, 0.125), 26, 0.55, joint, tone, bare)
    lid.paint((0.72, 0.46, 0.06), 0.75 * step(0.024, 0.018, np.abs(lid.rim - 0.022)) * step(0.3, 0.5, fbm(lid.v, 10, 4, 5)) * (lid.v[:, 0] > 0.02))
    spots = []
    for row in range(10):
        y = -0.70 + row * 0.118
        spots += [(0.055 + col * (0.082 if y < 0.18 else 0.082 - (y - 0.18) * 0.09), y) for col in range(3)]

    def seats(p):
        f = np.full(p.shape[:-1], 1e9)
        for x, y in spots:
            q = p - (x, y, 0.016)
            if np.abs(q[..., :2]).max(-1).min() > 0.06:
                continue
            one = smin(brick(q, (0, 0.004, 0.014), (0.030, 0.026, 0.011), 0.007), brick(turned(q, "x", 0.18, (0, -0.026, 0.01)), (0, -0.028, 0.038), (0.030, 0.008, 0.033), 0.007), 0.006)
            one = smin(one, brick(q, (0, -0.033, 0.078), (0.018, 0.006, 0.010), 0.005), 0.004)
            f = np.minimum(f, np.minimum(one, brick(np.abs(q * (1, 1, 1)) * (1, 1, 0) + q * (0, 0, 1), (0.034, 0.0, 0.030), (0.0035, 0.022, 0.004), 0.002)))
        return f

    chairs = solid(seats, (0.0, -0.76, 0.0), (0.29, 0.42, 0.115), 0.0052, 0.3, shine=0.25, keep=1500, detail=1.15)
    chairs.colour[:] = mix(vec(0.24, 0.31, 0.37), vec(0.46, 0.54, 0.58), fbm(chairs.v, 16, 4, 2))
    chairs.paint((0.55, 0.40, 0.24), 0.8 * step(0.66, 0.72, fbm(chairs.v, 9, 4, 4))).paint((0.02, 0.022, 0.028), 0.9 * step(0.1, -0.9, chairs.soft(chairs.curve(8), 3))).paint((0.82, 0.88, 0.92), 0.45 * step(0.2, 1, chairs.curve(3)))
    lids = [lid, chairs]

    # What was under the deck: an eye as long as the ship, with a slit for a pupil.
    dome = lambda z, k: lambda p: ball(p, (0, 0, z - 0.02), (0.24 * k, 0.24 * k, 0.075))
    white = solid(dome(0.0, 1.0), (-0.27, -0.27, -0.03), (0.27, 0.27, 0.075), 0.0072, 0.3, shine=0.85, keep=300, detail=1.0)
    r, a = np.hypot(white.v[:, 0], white.v[:, 1]), np.arctan2(white.v[:, 0], white.v[:, 1])
    vein, _ = cells(np.c_[a * 1.6, r * 1.5, 0 * a] + 0.12 * (fbm(white.v, 9, 4, 3)[:, None] - 0.5), 5, 4)
    white.colour[:] = mix(vec(0.70, 0.66, 0.60), vec(0.48, 0.20, 0.17), step(0.17, 0.25, r) * 0.7)
    white.paint((0.52, 0.05, 0.06), 0.85 * step(0.020, 0.004, vein) * step(0.12, 0.2, r)).carve(0.003 * step(0.02, 0.0, vein))
    iris = solid(dome(0.022, 0.72), (-0.2, -0.2, 0.0), (0.2, 0.2, 0.10), 0.0058, 0.3, shine=0.95, glow=0.42, keep=240, detail=1.0)
    r, a = np.hypot(iris.v[:, 0], iris.v[:, 1]), np.arctan2(iris.v[:, 0], iris.v[:, 1])
    fibre = fbm(np.c_[np.cos(a) * 3, np.sin(a) * 3, r * 2.5], 7, 4, 6)
    iris.carve(0.008 * (fibre - 0.5))
    iris.colour[:] = mix(vec(0.015, 0.11, 0.26), vec(0.32, 0.78, 1.0), step(0.30, 0.75, fibre))
    iris.paint((0.004, 0.02, 0.05), step(0.150, 0.172, r)).paint((0.80, 0.97, 1.0), 0.8 * step(0.062, 0.040, r))
    slit = solid(lambda p: np.maximum(edge_of(p[..., :2], [(0, -0.155), (0.022, -0.06), (0.032, 0), (0.022, 0.06), (0, 0.155), (-0.022, 0.06), (-0.032, 0), (-0.022, -0.06)]), np.abs(p[..., 2] - 0.078 + 1.2 * (p[..., 0] ** 2 + p[..., 1] ** 2)) - 0.009), (-0.05, -0.18, 0.02), (0.05, 0.18, 0.10), 0.0052, 0.3, shine=1.0, keep=80, detail=0.8)
    slit.colour[:] = (0.004, 0.005, 0.008)
    lash = solid(lambda p: np.hypot(np.hypot(p[..., 0], p[..., 1]) - 0.242, p[..., 2] - 0.0) - 0.017 - 0.006 * np.cos(np.arctan2(p[..., 0], p[..., 1]) * 22), (-0.28, -0.28, -0.03), (0.28, 0.28, 0.03), 0.0078, 0.3, shine=0.8, keep=220, detail=0.8)
    steel(lash, (0.045, 0.050, 0.065), 0.1, 27)
    eye = [white, iris, slit, lash]
    return {"hull": parts, "wing": wings, "lid": [p.move((-0.31, 0, 0)) for p in lids], "eye": eye}


# ------------------------------------------------------------------ Nova


def patched(at, half, turn, seed, tone=(0.30, 0.28, 0.27)):
    """A plate laid over a hole, with the bead of its weld all around."""
    at, (w, l) = vec(*at), half

    def f(p):
        q = turned(p - at, "z", turn)
        d = np.maximum(np.abs(q[..., 0]) - w, np.abs(q[..., 1]) - l)
        sheet = np.maximum(d, np.abs(q[..., 2]) - 0.013)
        along = np.where(np.abs(q[..., 0]) / w > np.abs(q[..., 1]) / l, q[..., 1], q[..., 0])
        bead = np.hypot(d, q[..., 2] - 0.006) - 0.012 - 0.0045 * np.sin(along * 260)
        return smin(sheet, bead, 0.004)

    r = math.hypot(w, l) + 0.02
    p = solid(f, at - (r, r, 0.03), at + (r, r, 0.03), 0.0058, 0.2, shine=0.6, keep=90, detail=1.0)
    q = turned(p.v - at, "z", turn)
    d = np.maximum(np.abs(q[:, 0]) - w, np.abs(q[:, 1]) - l)
    steel(p, tone, 0.75, seed, 0.006)
    return p.paint((0.42, 0.31, 0.21), 0.75 * step(-0.012, -0.004, d)).paint((0.10, 0.07, 0.16), 0.45 * step(-0.045, -0.015, d) * step(-0.004, -0.012, d))


def nova():
    red, rusty = (0.24, 0.032, 0.020), (0.40, 0.37, 0.35)
    body, u, w = hull([(-1.06, 0.185, 0.15, -0.15), (-1.0, 0.215, 0.175, -0.17), (-0.8, 0.27, 0.22, -0.20), (-0.1, 0.26, 0.24, -0.20), (0.5, 0.20, 0.17, -0.15), (0.92, 0.12, 0.09, -0.09), (1.03, 0.07, 0.055, -0.065), (1.06, 0.03, 0.02, -0.03)], 2.25, 320, 330, shine=0.45, keep=820)
    joint, tone = plating(body, u, w, 0.27, 0.135, 21, deep=0.012)
    # Blows that the sheets have kept.
    d, k = cells(body.v, 2.6, 8)
    body.carve(-0.030 * step(0.10, 0.22, d) * (k > 0.55) + 0.010 * (fbm(body.v, 4, 4, 9) - 0.5))
    livery(body, red, 30, 0.72, joint, tone, rusty)
    x, y, z = body.v.T
    body.paint((0.72, 0.68, 0.60), 0.8 * step(0.030, 0.026, np.abs(y - 0.30)) * step(0.30, 0.5, fbm(body.v, 9, 5, 3))).paint((0.010, 0.009, 0.010), 0.75 * step(-0.55, -1.05, y + 0.3 * (fbm(body.v * (1, 0.3, 1), 5, 4, 2) - 0.5)))
    parts = [body]
    canopy = solid(lambda p: ball(p, (0, 0.44, 0.145), (0.092, 0.215, 0.105)), (-0.12, 0.2, 0.10), (0.12, 0.68, 0.28), 0.0068, 0.2, shine=1.0, keep=170, detail=1.1)
    cy = canopy.v[:, 1]
    bars = np.maximum(step(0.014, 0.010, np.abs(canopy.v[:, 0])), step(0.014, 0.010, np.abs(((cy - 0.24) / 0.135) % 1 - 0.5) * 0.135))
    canopy.carve(0.009 * bars)
    canopy.colour[:] = mix(vec(0.02, 0.05, 0.085), vec(0.10, 0.20, 0.30), step(0.2, 0.7, fbm(canopy.v, 5, 3, 5)))
    canopy.paint((0.26, 0.22, 0.20), bars)
    # One pane is broken: lines that leave from the blow.
    hit = canopy.v - (0.045, 0.50, 0.23)
    star_ = step(0.10, 0.03, np.abs(np.sin(np.arctan2(hit[:, 0], hit[:, 1]) * 4.5 + 2 * fbm(canopy.v, 20, 2, 3)))) * step(0.10, 0.02, np.linalg.norm(hit, axis=1))
    parts.append(canopy.paint((0.80, 0.86, 0.90), 0.8 * star_ * (1 - bars)))
    # The wing of a liner: too large, and of another colour.
    wing = slab([(0.16, 0.36), (1.42, -0.62), (1.50, -0.92), (1.30, -0.94), (0.16, -0.54)], 0.03, 0.085, 0.075, 0.12, 460, shine=0.55)
    x, y = wing.v[:, 0], wing.v[:, 1]
    joint, tone = plating(wing, x * 0.79 - y * 0.61, x * 0.61 + y * 0.79, 0.30, 0.145, 22)
    livery(wing, (0.66, 0.64, 0.58), 31, 0.42, joint, tone, (0.36, 0.34, 0.33))
    across = x * 0.79 - y * 0.61
    wing.paint((0.05, 0.12, 0.26), 0.9 * np.maximum(step(0.060, 0.055, np.abs(across - 0.98)), step(0.012, 0.009, np.abs(across - 1.085))) * step(0.25, 0.42, fbm(wing.v, 9, 5, 5)))
    flap = np.abs(-0.94 + (1.30 - x) * 0.35 - y + 0.17)
    wing.carve(-0.010 * step(0.012, 0.006, flap) * (x > 0.32)).paint((0.015, 0.014, 0.015), 0.85 * step(0.012, 0.006, flap) * (x > 0.32))
    parts.append(wing)
    tip = slab([(1.38, -0.68), (1.50, -0.86), (1.58, -1.30), (1.43, -1.10)], 0.10, 0.055, 0.04, 0.2, 90, shine=0.5)
    parts.append(livery(tip, (0.05, 0.12, 0.26), 32, 0.5).move(turn=spin("y", -5.7)))
    parts += nozzle(0.72, -0.08, -0.08, -0.86, 0.105, 33, 300, 12, (0.52, 0.50, 0.46))
    # What is left of her own wing: a torn stump, and the frame that held it.
    stump = slab([(-0.16, 0.24), (-0.52, 0.02), (-0.57, -0.06), (-0.60, -0.10), (-0.53, -0.13), (-0.50, -0.17), (-0.60, -0.24), (-0.66, -0.30), (-0.55, -0.31), (-0.46, -0.35), (-0.51, -0.43), (-0.50, -0.52), (-0.16, -0.48)], 0.02, 0.085, 0.04, 0.35, 260, shine=0.4)
    joint, tone = plating(stump, stump.v[:, 0], stump.v[:, 1], 0.17, 0.15, 23)
    torn = step(-0.40, -0.52, stump.v[:, 0] + 0.10 * (fbm(stump.v, 9, 4, 2) - 0.5))
    stump.carve(0.030 * torn * (fbm(stump.v, 11, 4, 7) - 0.5))
    parts.append(livery(stump, red, 34, 0.75, joint, tone, rusty).paint((0.62, 0.58, 0.54), 0.7 * step(0.020, 0.004, stump.rim)).paint((0.02, 0.016, 0.016), 0.6 * torn))

    def frame(p):
        f = 1e9
        for path, r in (([(-0.40, -0.05, 0.0), (-0.86, -0.30, 0.0), (-1.02, -0.56, 0.0)], 0.020), ([(-0.40, -0.40, 0.0), (-0.62, -0.36, 0.02), (-0.86, -0.30, 0.0)], 0.016), ([(-0.40, -0.22, 0.0), (-0.72, -0.44, 0.0), (-0.95, -0.48, 0.0)], 0.014), ([(-0.60, -0.16, 0.0), (-0.68, -0.40, 0.0)], 0.011), ([(-0.74, -0.24, 0.0), (-0.80, -0.45, 0.0)], 0.011)):
            f = np.minimum(f, rod(p, bezier(*path) if len(path) < 3 else spline(path), r))
        for c in ((-0.86, -0.30, 0), (-0.62, -0.17, 0), (-0.70, -0.42, 0)):
            f = smin(f, ball(p, c, 0.028), 0.01)
        return f

    parts.append(steel(solid(frame, (-1.08, -0.62, -0.05), (-0.36, 0.0, 0.05), 0.0088, 0.3, shine=0.65, keep=360, detail=0.7), (0.30, 0.28, 0.27), 0.8, 35))
    # Wires that hang from the wound, still live.
    parts.append(pipes([[(-0.52, -0.10, 0.02), (-0.70, -0.16, 0.05), (-0.78, -0.10, 0.03)], [(-0.55, -0.27, 0.03), (-0.72, -0.30, 0.08), (-0.80, -0.38, 0.05)], [(-0.48, -0.40, 0.03), (-0.60, -0.50, 0.06), (-0.58, -0.62, 0.02)]], 0.0085, 100, tone=(0.32, 0.05, 0.03), rust=0.1, seed=36, clamps=9))
    # One engine and a half.
    parts += nozzle(0.05, 0.02, -0.92, -1.42, 0.178, 37, 420, 16, (0.24, 0.20, 0.19))
    small = lathe([(-1.12, 0.0001), (-1.12, 0.055), (-1.13, 0.070), (-1.10, 0.082), (-0.98, 0.088), (-0.86, 0.095), (-0.76, 0.090), (-0.70, 0.050), (-0.69, 0.0001)], 200, shine=0.45, keep=200)
    small.carve(0.012 * (fbm(small.v, 7, 4, 4) - 0.5) - 0.008 * step(0.42, 0.48, np.abs((small.v[:, 1] / 0.09) % 1 - 0.5)))
    parts.append(livery(small, red, 38, 0.7, 0, 0.5, rusty).paint((0.012, 0.010, 0.010), 0.85 * step(-1.0, -1.10, small.v[:, 1])).move((-0.24, 0, 0)))

    def lid(p):
        r = np.hypot(p[..., 0] + 0.05, p[..., 1] + 0.45)
        f = np.hypot(r - 0.125, p[..., 2] - 0.228) - 0.026
        f = np.minimum(f, np.hypot(r - 0.072, p[..., 2] - 0.262) - 0.012)
        q, _ = around(p - (-0.05, -0.45, 0), 4, 2)
        f = np.minimum(f, np.maximum(np.hypot(q[..., 0], q[..., 2] - 0.258) - 0.010, np.abs(q[..., 1] - 0.036) - 0.036))
        f = np.minimum(f, np.maximum(r - 0.115, np.abs(p[..., 2] - 0.228) - 0.012))
        q, _ = around(p - (-0.05, -0.45, 0), 8, 2, 0.4)
        return np.minimum(f, np.maximum(np.hypot(q[..., 0], q[..., 1] - 0.125) - 0.012, np.abs(q[..., 2] - 0.250) - 0.012))

    parts.append(steel(solid(lid, (-0.24, -0.64, 0.18), (0.14, -0.26, 0.29), 0.0072, 0.3, shine=0.7, keep=420, detail=0.9), (0.36, 0.34, 0.33), 0.55, 39))
    for i, (x, y, z, w, d, a) in enumerate(((0.10, -0.12, 0.222, 0.10, 0.13, 0.2), (-0.12, 0.10, 0.205, 0.08, 0.09, -0.3), (0.14, -0.72, 0.198, 0.09, 0.10, 0.1), (-0.13, -0.80, 0.196, 0.07, 0.10, 0.4), (0.62, -0.30, 0.080, 0.10, 0.075, -0.65))):
        parts.append(patched((x, y, z), (w, d), a, 40 + i, (0.52, 0.50, 0.47) if i == 4 else (0.30, 0.28, 0.27)))
    # The seam where the wing of the liner was welded to her.
    seam = rod
    line = spline([(0.245, 0.30, 0.055), (0.268, 0.0, 0.070), (0.272, -0.25, 0.070), (0.262, -0.50, 0.060)], 260)
    bead = solid(lambda p: seam(p, line, lambda t: 0.024 + 0.007 * np.sin(t * 150)), line.min(0) - 0.05, line.max(0) + 0.05, 0.0072, 0.2, shine=0.5, keep=140, detail=0.9)
    parts.append(steel(bead, (0.46, 0.34, 0.24), 0.45, 46))
    parts.append(pipes([[(0.17, 0.34, 0.125), (0.215, 0.05, 0.135), (0.225, -0.35, 0.135), (0.20, -0.85, 0.12)], [(-0.16, 0.30, 0.14), (-0.215, -0.02, 0.145), (-0.225, -0.45, 0.14), (-0.20, -0.70, 0.13)]], 0.013, 130, tone=(0.12, 0.10, 0.10), rust=0.6, seed=47))
    # The harpoon leaves on the side where she has nothing left.
    x0 = -0.34
    shaft = lathe([(-0.56, 0.0001), (-0.56, 0.036), (-0.50, 0.040), (-0.47, 0.030), (0.2, 0.029), (1.26, 0.025), (1.30, 0.036), (1.36, 0.038), (1.40, 0.022), (1.41, 0.0001)], 90, shine=0.85, keep=150, detail=0.9).move((x0, 0, 0.06))
    steel(shaft, (0.42, 0.40, 0.40), 0.35, 48, 0.001).paint((0.30, 0.03, 0.02), 0.8 * step(0.03, 0.02, np.abs(shaft.v[:, 1] - 0.95)))
    point = slab([(-0.34, 1.88), (-0.285, 1.62), (-0.215, 1.33), (-0.295, 1.43), (-0.305, 1.28), (-0.375, 1.28), (-0.385, 1.43), (-0.465, 1.33), (-0.395, 1.62)], 0.06, 0.075, 0.060, 0.02, 170, 0.0085, shine=1.0)
    steel(point, (0.52, 0.51, 0.52), 0.25, 49).paint((0.92, 0.92, 0.94), 0.85 * step(0.026, 0.006, point.rim))

    def launcher(p):
        q = p - (x0, 0, 0)
        f = smax(brick(q, (0, 0.10, 0.03), (0.062, 0.19, 0.075), 0.014), -np.maximum(np.hypot(q[..., 0], q[..., 2] - 0.06) - 0.040, 0), 0.005)
        for y in (-0.05, 0.10, 0.25):
            f = np.minimum(f, np.maximum(np.abs(np.hypot(q[..., 0], q[..., 2] - 0.06) - 0.052) - 0.012, np.abs(q[..., 1] - y) - 0.018))
        f = np.minimum(f, brick(q, (0, -0.42, 0.04), (0.050, 0.075, 0.062), 0.012))
        return np.minimum(f, np.maximum(np.hypot(q[..., 1] + 0.20, q[..., 2] - 0.035) - 0.050 - 0.020 * (np.abs(np.abs(q[..., 0]) - 0.062) < 0.009), np.abs(q[..., 0]) - 0.072))

    gun = solid(launcher, (x0 - 0.09, -0.52, -0.06), (x0 + 0.09, 0.31, 0.15), 0.0072, 0.3, shine=0.55, keep=330, detail=1.0)
    livery(gun, red, 50, 0.65, 0, 0.6, rusty)
    coil = [(x0 + 0.050 * math.sin(a * 0.093) * 1.0, -0.20 + 0.058 * math.cos(a), 0.035 + 0.058 * math.sin(a)) for a in np.arange(0, 12 * math.pi, math.pi / 6)]
    harpoon = [shaft, point, gun, rope(coil, 0.0115, 260, (0.56, 0.44, 0.28), detail=0.7, grain=0.0062)]
    return {"hull": parts, "harpoon": harpoon}


# ------------------------------------------------------------------ Suri


def canvas(p, tone, seed, ribs, seams=()):
    """Cloth stretched over ribs: it sags between them, it is patched, and blue thread holds it."""
    v = p.v
    sag = np.abs((v[:, 0] / ribs) % 1 - 0.5) * 2
    p.carve(0.010 * sag**3 - 0.006 + 0.004 * (fbm(v * (1, 0.35, 1), 9, 3, seed) - 0.5))
    weave = np.sin(v[:, 0] * 330) * np.sin(v[:, 1] * 330)
    p.colour[:] = mix(np.array(tone) * 0.80, np.array(tone) * 1.10, 0.75 * fbm(v, 5, 5, seed + 1) + 0.25 * (0.5 + 0.5 * weave))
    p.paint(np.array(tone) * 0.45, 0.45 * step(0.55, 0.9, fbm(v * (1, 0.25, 1), 6, 4, seed + 2))).paint(np.minimum(np.array(tone) * 1.35, 1), 0.5 * step(0.90, 0.98, sag))
    for a, b in seams:
        a, b = vec(*a), vec(*b)
        long = np.linalg.norm(b - a)
        way = (b - a) / long
        d = v[:, :2] - a
        t, off = d @ way, d @ np.array([-way[1], way[0]]) + 0.010 * np.sin((d @ way) * 21)
        here = (t > 0) * (t < long)
        pull = step(0.045, 0.0, np.abs(off)) * here
        p.carve(-0.008 * step(0.010, 0.003, np.abs(off)) * here - 0.004 * pull * np.abs(np.sin(t * 60)))
        p.paint(np.array(tone) * 0.35, 0.7 * step(0.012, 0.004, np.abs(off)) * here)
        # Each stitch crosses the tear, a little askew.
        beat = np.abs(((t + 0.25 * off) / 0.048) % 1 - 0.5) * 0.048
        thread = step(0.0095, 0.0055, beat) * step(0.034, 0.029, np.abs(off)) * here
        p.carve(0.009 * thread).paint(BLUE, thread)
    return p


def suri():
    white, orange, linen = (0.70, 0.73, 0.72), (0.76, 0.17, 0.025), (0.74, 0.67, 0.53)
    body, u, w = hull([(-1.30, 0.025, 0.12, 0.04), (-0.9, 0.09, 0.14, -0.02), (-0.4, 0.20, 0.20, -0.14), (0.15, 0.24, 0.22, -0.17), (0.55, 0.20, 0.17, -0.14), (0.78, 0.115, 0.095, -0.09), (0.84, 0.045, 0.03, -0.04)], 2.4, 300, 330, shine=0.65, keep=760)
    joint, tone = plating(body, u, w, 0.25, 0.125, 31)
    livery(body, white, 60, 0.38, joint, tone, (0.34, 0.36, 0.38))
    x, y, z = body.v.T
    faded = step(0.25, 0.42, fbm(body.v, 8, 5, 5))
    body.paint(orange, 0.95 * faded * np.maximum(step(0.045, 0.040, np.abs(y + 0.62)), step(-0.115, -0.125, z - 0.05 * y)))
    # The cross of the clinic, on the back.
    cross = np.maximum(step(0.026, 0.023, np.abs(x)) * (np.abs(y + 0.40) < 0.080), step(0.026, 0.023, np.abs(y + 0.40)) * (np.abs(x) < 0.080)) * (z > 0.05)
    parts = [body.paint((0.62, 0.035, 0.03), 0.92 * cross * faded)]
    canopy = solid(lambda p: ball(p, (0, 0.40, 0.150), (0.125, 0.235, 0.115)), (-0.15, 0.14, 0.12), (0.15, 0.66, 0.28), 0.0068, 0.2, shine=1.0, keep=190, detail=1.1)
    cx, cy = canopy.v[:, 0], canopy.v[:, 1]
    bars = np.maximum(step(0.012, 0.009, np.abs(np.abs(cx) - 0.050)), step(0.013, 0.010, np.abs(((cy - 0.17) / 0.115) % 1 - 0.5) * 0.115))
    canopy.carve(0.009 * bars)
    canopy.colour[:] = mix(vec(0.03, 0.08, 0.10), vec(0.20, 0.32, 0.36), step(0.3, 0.8, fbm(canopy.v, 5, 3, 5)))
    parts.append(canopy.paint((0.66, 0.68, 0.66), bars))
    # The wing: canvas over a frame, one straight piece from tip to tip.
    outline = [(-1.30, -0.26), (-1.345, -0.10), (-1.34, 0.06), (-1.24, 0.22), (-0.2, 0.30), (0.2, 0.30), (1.24, 0.22), (1.34, 0.06), (1.345, -0.10), (1.30, -0.26), (0.2, -0.26), (-0.2, -0.26)]
    wing = slab(outline, 0.25, 0.085, 0.12, 0.12, 640, shine=0.12)
    canvas(wing, linen, 61, 0.19, [((-0.70, 0.24), (-0.30, -0.24)), ((1.24, 0.16), (0.74, -0.02)), ((0.34, 0.27), (0.52, -0.22)), ((-1.22, -0.18), (-0.84, -0.02))])
    x, y = wing.v[:, 0], wing.v[:, 1]
    hinge = np.abs(y + 0.155)
    wing.carve(-0.008 * step(0.010, 0.004, hinge) * (np.abs(x) > 0.5)).paint((0.10, 0.08, 0.06), 0.8 * step(0.010, 0.004, hinge) * (np.abs(x) > 0.5)).paint(orange, 0.85 * (np.abs(x) > 1.10) * step(0.28, 0.45, fbm(wing.v, 8, 5, 6)) * (np.abs(np.abs(x) - 1.18) < 0.05))
    parts.append(wing)
    for i, o in enumerate(([(0.72, -0.13), (1.06, -0.14), (1.02, 0.15), (0.69, 0.12)], [(-1.12, -0.10), (-0.86, -0.14), (-0.80, 0.18), (-1.06, 0.16)])):
        piece = slab(o, 0.290, 0.022, 0.012, 0.5, 60, 0.0068, shine=0.1)
        piece.colour[:] = mix(vec(0.24, 0.30, 0.29), vec(0.42, 0.48, 0.45), fbm(piece.v, 7, 5, i))
        along = piece.v[:, 0] * (np.abs(piece.v[:, 1] - np.mean([q[1] for q in o])) > 0.10) + piece.v[:, 1] * (np.abs(piece.v[:, 1] - np.mean([q[1] for q in o])) <= 0.10)
        stitch = step(0.011, 0.007, np.abs((along / 0.042) % 1 - 0.5) * 0.042) * step(0.030, 0.026, piece.rim)
        parts.append(piece.carve(0.006 * stitch).paint(BLUE, stitch))
    tail = slab([(-0.40, -1.08), (0.40, -1.08), (0.44, -1.17), (0.42, -1.27), (0.10, -1.35), (-0.10, -1.35), (-0.42, -1.27), (-0.44, -1.17)], 0.10, 0.050, 0.05, 0.2, 200, shine=0.12)
    parts.append(canvas(tail, linen, 62, 0.13, [((0.10, -1.12), (0.34, -1.26))]))
    rudder = solid(lambda p: np.maximum(edge_of(p[..., [1, 2]], [(-0.98, 0.10), (-1.10, 0.36), (-1.20, 0.38), (-1.36, 0.34), (-1.34, 0.08)]), np.abs(p[..., 0]) - 0.020) * 0.9, (-0.04, -1.40, 0.06), (0.04, -0.95, 0.41), 0.0072, 0.8, shine=0.5, keep=110)
    livery(rudder, orange, 63, 0.4).paint(white, 0.9 * step(0.024, 0.020, np.abs(rudder.v[:, 2] - 0.26)))
    parts.append(rudder)
    # The lamp of the clinic, that she took with her: six bulbs on a jointed arm.
    tilt = spin("x", 54)
    dish = lathe([(0.0, 0.0001), (0.0, 0.045), (0.035, 0.12), (0.055, 0.185), (0.075, 0.222), (0.115, 0.232), (0.125, 0.220), (0.105, 0.205), (0.095, 0.0001)], 220, shine=0.8, keep=260, detail=1.0)
    a, r = np.arctan2(dish.v[:, 0], dish.v[:, 2]), np.hypot(dish.v[:, 0], dish.v[:, 2])
    dish.carve(0.006 * step(0.30, 0.16, np.abs((a / (2 * math.pi) * 24) % 1 - 0.5)) * (r > 0.08) * (r < 0.2) * (dish.v[:, 1] < 0.07))
    livery(dish, (0.72, 0.76, 0.74), 64, 0.3, 0, 0.6, (0.4, 0.42, 0.43))
    parts.append(dish.move((0, 0.98, 0.0), turn=tilt))
    spots = [(0.128 * math.cos(k * 2 * math.pi / 5), 0.098, 0.128 * math.sin(k * 2 * math.pi / 5)) for k in range(5)] + [(0, 0.098, 0)]
    rings = solid(lambda p: np.min([np.hypot(np.hypot(p[..., 0] - x, p[..., 2] - z) - 0.050, p[..., 1] - 0.104) - 0.0085 for x, _, z in spots], 0), (-0.21, 0.08, -0.21), (0.21, 0.13, 0.21), 0.0066, 0.2, shine=0.9, keep=300, detail=0.6)
    parts.append(steel(rings, (0.50, 0.52, 0.52), 0.2, 65, 0.001).move((0, 0.98, 0.0), turn=tilt))
    bulbs = solid(lambda p: np.min([ball(p, s, (0.043, 0.024, 0.043)) for s in spots], 0), (-0.20, 0.06, -0.20), (0.20, 0.14, 0.20), 0.0075, shine=0, glow=1.0, keep=200, detail=0.3)
    parts.append(lit(bulbs, (1, 0.95, 0.80)).move((0, 0.98, 0.0), turn=tilt))
    arm = solid(lambda p: np.min([rod(p, bezier((0, 0.68, 0.0), (0.045, 0.80, 0.045)), 0.022), rod(p, bezier((0.045, 0.80, 0.045), (0, 0.98, 0.0)), 0.019), np.maximum(np.hypot(p[..., 1] - 0.80, p[..., 2] - 0.045) - 0.034, np.abs(p[..., 0] - 0.045) - 0.032), ball(p, (0, 0.975, 0), 0.042)], 0), (-0.06, 0.64, -0.06), (0.10, 1.03, 0.10), 0.0068, 0.3, shine=0.7, keep=170, detail=0.8)
    parts.append(steel(arm, (0.40, 0.43, 0.43), 0.35, 66, 0.001))
    # Floats, struts and engines.
    floater, u, w = hull([(-0.95, 0.02, -0.10, -0.15), (-0.6, 0.085, -0.07, -0.21), (-0.12, 0.112, -0.06, -0.25), (-0.10, 0.115, -0.06, -0.29), (0.1, 0.115, -0.06, -0.29), (0.7, 0.09, -0.06, -0.24), (0.95, 0.045, -0.07, -0.17), (1.03, 0.012, -0.10, -0.13)], 2.4, 200, 280, shine=0.6, keep=380, detail=0.8)
    joint, tone = plating(floater, u, w, 0.27, 0.115, 32)
    livery(floater, orange, 67, 0.48, joint, tone, (0.55, 0.52, 0.46)).paint((0.70, 0.72, 0.70), 0.85 * step(0.035, 0.030, np.abs(floater.v[:, 1] - 0.62)))
    d, _ = cells(floater.v, 32, 5)
    crust = step(0.55, 0.7, fbm(floater.v, 5, 3, 6)) * step(-0.17, -0.22, floater.v[:, 2])
    floater.carve(0.010 * crust * step(0, 0.012, d)).paint((0.50, 0.50, 0.44), 0.7 * crust)
    parts += both(floater.move((0.56, 0, 0)))

    def struts(p):
        q = mirror(p)
        f = 1e9
        for a, b, r in (((0.56, 0.32, -0.08), (0.50, 0.12, 0.23), 0.015), ((0.56, -0.38, -0.08), (0.50, -0.14, 0.23), 0.015), ((0.56, 0.30, -0.12), (0.16, 0.2, -0.10), 0.012), ((0.56, -0.34, -0.12), (0.16, -0.1, -0.10), 0.012), ((0.56, 0.32, -0.08), (0.50, -0.14, 0.23), 0.005), ((0.56, -0.38, -0.08), (0.50, 0.12, 0.23), 0.005)):
            f = np.minimum(f, rod(q, bezier(a, b), r))
        return f

    parts.append(steel(solid(struts, (-0.60, -0.42, -0.16), (0.60, 0.36, 0.26), 0.0088, 0.2, shine=0.65, keep=420, detail=0.45), (0.40, 0.43, 0.44), 0.5, 68, 0.001))
    pod = lathe([(-0.36, 0.0001), (-0.36, 0.034), (-0.30, 0.050), (-0.10, 0.076), (0.08, 0.088), (0.20, 0.092), (0.215, 0.100), (0.33, 0.100), (0.365, 0.088), (0.368, 0.068), (0.34, 0.040), (0.34, 0.0001)], 200, shine=0.65, keep=230)
    a, y = np.arctan2(pod.v[:, 0], pod.v[:, 2]), pod.v[:, 1]
    fins = step(0.30, 0.16, np.abs((a / (2 * math.pi) * 18) % 1 - 0.5)) * (y > 0.10) * (y < 0.20)
    pod.carve(-0.012 * fins - 0.006 * step(0.007, 0.003, np.abs(y - 0.02)))
    livery(pod, white, 69, 0.42, fins, 0.6, (0.3, 0.3, 0.3)).paint((0.02, 0.018, 0.018), 0.7 * step(-0.12, -0.34, y + 0.1 * (fbm(pod.v, 9, 3, 3) - 0.5)))
    parts += both(pod.move((0.56, 0, 0.30)))
    parts += both(lit(solid(lambda p: ball(p, (0.56, -0.345, 0.30), (0.036, 0.024, 0.036)), (0.51, -0.38, 0.25), (0.61, -0.31, 0.35), 0.0075, shine=0, glow=0.85, keep=36, detail=0.3), (1, 0.92, 0.75)))

    def screw(p):
        q, _ = around(p, 3)
        d = q - (0, 0.025, 0)
        h = q[..., 2]
        twist = np.interp(h, (0.02, 0.32), (0.75, 0.22))
        c, s = np.cos(twist), np.sin(twist)
        x, y = d[..., 0] * c + d[..., 1] * s, -d[..., 0] * s + d[..., 1] * c
        width = np.interp(h, (0.0, 0.05, 0.16, 0.27, 0.315), (0.014, 0.018, 0.036, 0.030, 0.006))
        f = np.maximum((np.hypot(x / width, y / 0.0095) - 1) * 0.0085, np.maximum(h - 0.315, -h))
        r = np.hypot(p[..., 0], p[..., 2])
        return smin(f, np.maximum(np.hypot(r, np.maximum(p[..., 1], 0) * 0.7) - 0.038, -p[..., 1]), 0.008)

    prop = solid(screw, (-0.33, -0.02, -0.33), (0.33, 0.08, 0.33), 0.0068, 0.2, shine=0.7, keep=330, detail=0.9)
    steel(prop, (0.30, 0.31, 0.31), 0.35, 70, 0.001).paint((0.80, 0.42, 0.04), 0.9 * step(0.255, 0.262, np.hypot(prop.v[:, 0], prop.v[:, 2])))
    return {"hull": parts, "blade": [prop]}


# ------------------------------------------------------------------ the Watchers


def watcher():
    grey, dark = (0.33, 0.345, 0.34), (0.050, 0.054, 0.060)
    dart = slab([(0, 1.29), (0.045, 1.08), (0.17, 0.52), (0.30, 0.10), (0.345, -0.30), (0.34, -0.62), (0.18, -0.92), (0, -0.80), (-0.18, -0.92), (-0.34, -0.62), (-0.345, -0.30), (-0.30, 0.10), (-0.17, 0.52), (-0.045, 1.08)], 0, 0.27, 0.19, 0.10, 760, shine=0.55, detail=1.05)
    x, y = dart.v[:, 0], dart.v[:, 1]
    joint, tone = plating(dart, y + 0.45 * np.abs(x), np.abs(x), 0.29, 0.112, 41)
    livery(dart, grey, 80, 0.34, joint, tone, (0.62, 0.62, 0.60))
    # Two bands of rank, the same on all of them.
    band = np.abs(((y + 0.45 * np.abs(x)) + 0.02) % 10 - 0.0)
    dart.paint((0.62, 0.50, 0.24), 0.85 * np.maximum(step(0.016, 0.013, band), step(0.007, 0.005, np.abs(band - 0.035))) * step(0.25, 0.42, fbm(dart.v, 9, 5, 4)))
    parts = [dart]
    spine = slab([(0, 1.00), (0.058, 0.42), (0.062, 0.02), (0.035, -0.06), (-0.035, -0.06), (-0.062, 0.02), (-0.058, 0.42)], 0.135, 0.055, 0.024, 0.3, 190, 0.0078, shine=0.95)
    livery(spine, dark, 81, 0.4, step(0.010, 0.005, np.abs((spine.v[:, 1] / 0.11) % 1 - 0.5) * 0.11), 0.6, (0.44, 0.44, 0.44))
    parts.append(spine)
    parts.append(lit(solid(lambda p: brick(p, (0, 0.30, 0.160), (0.017, 0.205, 0.010), 0.006), (-0.04, 0.07, 0.13), (0.04, 0.53, 0.19), 0.0062, shine=0, glow=0.95, keep=34, detail=0.4), (1, 0.92, 0.72)))
    parts.append(steel(solid(lambda p: smax(brick(p, (0, 0.30, 0.158), (0.030, 0.224, 0.014), 0.006), -brick(p, (0, 0.30, 0.18), (0.019, 0.210, 0.03), 0.004), 0.003), (-0.05, 0.05, 0.13), (0.05, 0.55, 0.19), 0.0058, 0.2, shine=0.9, keep=110, detail=0.8), (0.48, 0.46, 0.42), 0.15, 82, 0.0))
    # The place of the name: metal filed to the bone, and what the file has missed.
    plate_ = solid(lambda p: smin(brick(p, (0, -0.36, 0.142), (0.172, 0.080, 0.014), 0.006), np.min([ball(p, (sx * 0.150, -0.36 + sy * 0.060, 0.155), 0.011) for sx in (-1, 1) for sy in (-1, 1)], 0), 0.003), (-0.20, -0.47, 0.12), (0.20, -0.25, 0.18), 0.0056, 0.2, shine=0.95, keep=130, detail=1.6)
    v = plate_.v
    letters = step(0.46, 0.54, fbm(np.c_[v[:, 0] * 11, v[:, 1] * 6, 0 * v[:, 0]], 3.0, 2, 9)) * step(0.030, 0.024, np.abs(v[:, 1] + 0.36)) * step(0.2, 0.35, np.abs(np.sin(v[:, 0] * 62))) * (np.abs(v[:, 0]) < 0.13)
    filed = scratched(plate_, 3) + step(0.35, 0.65, np.abs(np.sin((v[:, 0] + 0.35 * v[:, 1]) * 210 + 5 * fbm(v, 6, 3, 2))))
    plate_.carve(-0.004 * letters * step(0.55, 0.7, fbm(v, 7, 3, 5)) - 0.002 * filed)
    plate_.colour[:] = mix(vec(0.44, 0.42, 0.38), vec(0.86, 0.84, 0.79), np.clip(0.6 * filed + 0.4 * fbm(v, 12, 4, 6), 0, 1))
    parts.append(plate_.paint((0.05, 0.045, 0.04), 0.75 * letters * step(0.50, 0.7, fbm(v, 7, 3, 5))).paint((0.04, 0.036, 0.034), 0.7 * step(0.0, -1, plate_.soft(plate_.curve(10), 4))))

    # A hoop, like the one over the heads of saints, that keeps them all at the same height.
    def hoop(p):
        q = p - (0, -0.28, 0)
        r, a = np.hypot(q[..., 0], q[..., 1]), np.arctan2(q[..., 1], q[..., 0]) / (2 * math.pi) % 1
        far = np.minimum(np.abs(a - 0.25) - 0.19, np.abs(a - 0.75) - 0.19) * 2 * math.pi * 0.94
        f = np.hypot(np.maximum(np.abs(r - 0.94) - 0.020, 0), np.maximum(np.abs(q[..., 2]) - 0.014, 0)) - 0.016
        return smax(f, far, 0.02)

    ring_ = solid(hoop, (-1.00, -1.28, -0.05), (1.00, 0.72, 0.05), 0.0125, 0.3, shine=0.8, keep=620, detail=0.75)
    a = np.arctan2(ring_.v[:, 1] + 0.28, ring_.v[:, 0]) / (2 * math.pi)
    steel(ring_, (0.105, 0.110, 0.120), 0.2, 83, 0.001)
    marks = step(0.13, 0.09, np.abs((a * 36) % 1 - 0.5)) * step(0.020, 0.014, np.abs(np.hypot(ring_.v[:, 0], ring_.v[:, 1] + 0.28) - 0.94))
    parts.append(ring_.paint((0.85, 0.66, 0.30), 0.9 * marks * (ring_.v[:, 2] > 0)))
    wing = slab([(0.24, 0.07), (0.90, -0.10), (0.98, -0.22), (0.98, -0.30), (0.90, -0.42), (0.24, -0.45)], 0, 0.080, 0.055, 0.15, 230, shine=0.55)
    joint, tone = plating(wing, wing.v[:, 0], wing.v[:, 1] + 0.25 * wing.v[:, 0], 0.24, 0.135, 42)
    livery(wing, grey, 84, 0.36, joint, tone, (0.62, 0.62, 0.60))
    fin = slab([(0.94, 0.30), (1.00, 0.02), (1.02, -0.24), (0.985, -0.80), (0.92, -0.50), (0.86, -0.26), (0.90, 0.02)], 0, 0.105, 0.060, 0.08, 230, shine=0.7)
    livery(fin, dark, 85, 0.42, step(0.010, 0.005, np.abs((fin.v[:, 1] / 0.19) % 1 - 0.5) * 0.19), 0.6, (0.46, 0.46, 0.46)).paint((0.80, 0.80, 0.76), 0.8 * step(0.012, 0.003, fin.rim))
    keel = solid(lambda p: brick(p - np.stack([0 * p[..., 2], 0.35 * (p[..., 2] - 0.1), 0 * p[..., 2]], -1), (0.145, -0.80, 0.115), (0.022, 0.13, 0.105), 0.012), (0.10, -1.02, 0.0), (0.19, -0.58, 0.24), 0.0072, 0.3, shine=0.7, keep=90, detail=0.8)
    livery(keel, dark, 86, 0.45, 0, 0.6, (0.46, 0.46, 0.46))
    parts += both(wing, fin, keel, *[livery(hatch((0.215, y0, 0.108), (0.030, 0.085, 0.013), 0.12, 70, 6, shine=0.6, detail=0.8), dark, 87, 0.4, 0, 0.7, (0.5, 0.5, 0.5)) for y0 in (-0.60,)])
    parts += both(pipes([[(0.10, -0.12, 0.136), (0.155, -0.24, 0.137), (0.205, -0.42, 0.128), (0.19, -0.74, 0.10)]], 0.0115, 70, tone=(0.20, 0.20, 0.21), seed=88))
    parts += nozzle(0.17, 0.0, -0.74, -1.045, 0.086, 89, 280, 12) + nozzle(-0.17, 0.0, -0.74, -1.045, 0.086, 90, 280, 12)
    return {"hull": parts}


#: How dark each hull stays: the one of Ilan is black glass.
DARK = {"ilan": 0.72, "nova": 0.9, "suri": 0.86}
SHIPS = {"ilan": ilan, "nova": nova, "suri": suri, "watcher": watcher}


def main(name, out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    away, parts = 0, []
    for k, some in SHIPS[name]().items():
        for p in some:
            # A part that turns is lit alone: it is set apart from the others.
            p.name = k
            # The light of the game is strong on them: paint stays under it, only lamps are left as they are.
            if p.glow < 0.4:
                p.shade(0.62 * DARK.get(name, 1))
            parts.append(p.move((away, 0, 0)))
        away += 4
    corners, sheet = engrave(name, parts, SIDE)
    for i, k in enumerate(corners):
        corners[k][:, 0] -= 4 * i
    save = lambda a, k: Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8)).save(os.path.join(out, f"ship_{name}_{k}.png"))
    save(np.clip(sheet["colour"], 0, 1) ** 0.5, "colour")
    save(np.concatenate([sheet["normal"][:, :, :2] * 0.5 + 0.5, sheet["light"][:, :, :1]], -1), "relief")
    with open(os.path.join(out, f"ship_{name}.pickle"), "wb") as f:
        dump({f"{name}.{k}": v for k, v in corners.items()}, f)


if __name__ == "__main__":
    folder = os.path.abspath(sys.argv[1])
    os.makedirs(folder, exist_ok=True)
    for ship in sys.argv[2:] or SHIPS:
        main(ship, folder)
