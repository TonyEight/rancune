"""Hair, scarf, beard, glasses and coats of the seven people, sculpted on their own skull.

    git clone --depth 1 https://github.com/makehumancommunity/makehuman.git /somewhere
    pip install bpy numpy scipy scikit-image fast-simplification
    MAKEHUMAN=/somewhere python3 tools/wardrobe.py [name...]

Writes src/models/people.bin (heads and muscles) and the seven busts of src/models/models.bin.
"""
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from scipy import ndimage as nd
from scipy.interpolate import PchipInterpolator
from scipy.spatial import cKDTree

import people as folk
from sculpt import MODELS, OUT, bezier, ellipsoid, mirror, noise, pack, smax, smin, surface, tube, unpack

#: Half size of the box around a bust, and step of its grid.
BOX, STEP = np.array((1.80, 1.62, 1.12)), 0.0105

#: Middle of the skull: directions of the scalp start from there.
MIDDLE = np.array((0, 0.20, -0.12))

#: Triangles kept for each matter.
KEEP = {"hair": 3600, "coat": 5200, "metal": 1400}

#: More triangles for those whose hair is one solid: braids, scarf, beard.
SOLID = {"suri": 16000, "awa": 9000, "josue": 10000}


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class Dummy:
    """A head without hair or clothes, and the tools to dress it."""

    def __init__(self, name):
        self.points, self.normals, self.tri = folk.dense(name)
        self.ribbons = []
        self.axes = [np.arange(-h, h + STEP, STEP, dtype=np.float32) for h in BOX]
        self.shape = tuple(len(a) for a in self.axes)
        self.p = np.stack(np.meshgrid(*self.axes, indexing="ij"), -1)
        # The distance to the skin changes slowly: measured on a coarse grid, then stretched.
        coarse = [np.linspace(-h, a[-1], n // 3) for h, a, n in zip(BOX, self.axes, self.shape)]
        q = np.stack(np.meshgrid(*coarse, indexing="ij"), -1)
        d, i = cKDTree(self.points).query(q, k=4)
        way = np.einsum("...kj,...kj->...k", q[..., None, :] - self.points[i], self.normals[i]).mean(-1)
        far = np.where(d[..., 0] < 0.04, way, np.sign(way) * d[..., 0])
        self.skin = nd.zoom(far.astype(np.float32), [a / b for a, b in zip(self.shape, far.shape)], order=1, grid_mode=False)
        v = self.points
        # The ears are not the skull.
        ear = (np.abs(v[:, 0]) > 0.505) & (v[:, 1] < 0.24) & (v[:, 1] > -0.42) & (v[:, 2] < 0.16) & (v[:, 2] > -0.46)
        skull = (v[:, 1] > -0.5) & ~ear
        away = self.points[skull] - MIDDLE
        bare = cKDTree(self.points[skull | (v[:, 1] < -0.5)])
        d2, i2 = bare.query(q, k=4)
        near = self.points[skull | (v[:, 1] < -0.5)][i2], self.normals[skull | (v[:, 1] < -0.5)][i2]
        way = np.einsum("...kj,...kj->...k", q[..., None, :] - near[0], near[1]).mean(-1)
        self.bare = nd.zoom(np.where(d2[..., 0] < 0.04, way, np.sign(way) * d2[..., 0]).astype(np.float32), [a / b for a, b in zip(self.shape, far.shape)], order=1)
        self.skull = (self.points[skull], self.normals[skull], cKDTree(away / np.linalg.norm(away, axis=1, keepdims=True)), np.linalg.norm(away, axis=1))

    def scalp(self, around, high, lift=0.0):
        """A point over the skull. around: 0 in front, 90 on her left, 180 behind. high: 90 at the top."""
        a, h = np.radians(around), np.radians(high)
        way = np.array((np.sin(a) * np.cos(h), np.sin(h), np.cos(a) * np.cos(h)))
        points, _, tree, far = self.skull
        _, i = tree.query(way, k=12)
        # Where an ear sticks out, the skull is under it.
        r = np.percentile(far[i], 25)
        return MIDDLE + way * (min(r, 0.76) + lift)

    def line(self):
        """Height of the hairline at each place, the one that the program of the faces paints."""
        x, z = np.abs(self.p[..., 0]), self.p[..., 2]
        return smax(self.high - 0.92 * x * x - 1.3 * np.maximum(0.24 - z, 0), -0.40 + 0.34 * step(-0.34, 0.06, z), 0.06)

    def cap(self, thick=0.03, high=0.55, above=0.02):
        """Hair that hugs the skull."""
        self.high = high
        x, y, z = np.abs(self.p[..., 0]), self.p[..., 1], self.p[..., 2]
        # Thin at the hairline, or the hair looks like a helmet.
        over = y - self.line()
        out = smax(self.bare + 0.008 - (thick + 0.008) * step(0.0, 0.20, over), (above - over) * 0.8, 0.01)
        # Beside an ear, the distance to the bare skull means nothing.
        ear = np.minimum((1 - np.hypot((z + 0.15) / 0.30, (y + 0.06) / 0.22)) * 0.2, x - 0.50)
        out = np.maximum.reduce([out, ear, x - 0.66, np.minimum(-0.12 - y, z + 0.30)])
        return out

    def lock(self, points, wide, flat=0.42, out=None, tip=0.0, root=0.55, bend=0.9, through=False):
        """Adds one lock along a curve: a curved ribbon that ends in a point, lying on the head.

        through: whether the curve passes by all the points, or only leans on them.

        Each point also carries its place across and along the lock: the program of the faces draws the strands with it."""
        n = 14
        t = np.linspace(0, 1, n)
        if through:
            # The lock passes by every point: for hair that lies on the skull.
            q = np.array(points, float)
            far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
            c = PchipInterpolator(far / far[-1], q)(t)
            c[1:-1] = (c[:-2] + 2 * c[1:-1] + c[2:]) / 4
        else:
            c = bezier(*points, n=n)
        w = wide * (root + (1 - root) * step(0, 0.35, t)) * np.maximum(1 - np.clip((t - 0.30) / 0.70, 0, 1) ** 1.7, tip)
        along = np.gradient(c, axis=0)
        along /= np.linalg.norm(along, axis=1, keepdims=True) + 1e-9
        away = (c - MIDDLE * np.array((1, 0.6, 1))) * np.array((1, 0.5, 1)) if out is None else np.broadcast_to(np.array(out, float), c.shape)
        away = away - np.einsum("ij,ij->i", away, along)[:, None] * along
        away /= np.linalg.norm(away, axis=1, keepdims=True) + 1e-9
        away = nd.gaussian_filter1d(away, 1.0, axis=0, mode="nearest")
        side = np.cross(along, away)
        across = np.array((-1, -0.55, 0, 0.55, 1, 0))
        lift = np.array((0, 0.7, 1, 0.7, 0, -0.25))
        v = c[:, None] + (w[:, None] * across)[..., None] * side[:, None] + (w[:, None] * flat * lift)[..., None] * away[:, None]
        nrm = away[:, None] * np.array((1, 1, 1, 1, 1, -1.0))[:, None] + side[:, None] * (across * bend)[:, None]
        k = len(across)
        i = np.arange((n - 1) * k).reshape(n - 1, k)
        j = np.roll(i, -1, 1)
        tri = np.concatenate([np.stack([i, j, j + k], -1).reshape(-1, 3), np.stack([i, j + k, i + k], -1).reshape(-1, 3)])
        self.ribbons.append((v.reshape(-1, 3), nrm.reshape(-1, 3), tri, np.tile(across * 0.5 + 0.5, n), np.repeat(t, k)))


# ------------------------------------------------------------------ hair


def hair_ilan(d, rng):
    """Black, thick, pushed back by hand all day: it stands on the top and falls on one brow."""
    f = d.cap(0.030, 0.55).astype(np.float32)
    S = d.scalp
    # Short sides and nape, combed backwards and down.
    for side in (1, -1):
        for a, h in ((62, 22), (74, 30), (74, 16), (86, 34), (88, 18), (100, 36), (102, 20), (116, 34), (118, 16), (118, 2), (134, 30), (136, 12), (138, -6), (154, 26), (156, 8), (158, -10), (172, 20), (174, 2), (176, -14)):
            a, h = a + rng.uniform(-4, 4), h + rng.uniform(-3, 3)
            d.lock((S(side * a, h, 0.02), S(side * (a + 9), h - 9, 0.07), S(side * (a + 16), h - 24 + rng.uniform(-4, 4), 0.045)), 0.078, through=True)
    # The top: long locks that leave the parting, rise, then fall back.
    for side, n in ((1, 17), (-1, 14)):
        for row, (rise, reach) in enumerate(((0.105, 38), (0.085, 54))):
            for i in range(n):
                k = i / (n - 1)
                a = side * (18 + 140 * k) + rng.uniform(-5, 5)
                top = S(-20 + 0.25 * a, 72 - 10 * row, 0.03)
                d.lock((top, S(a * 0.8, 70 - 8 * row, rise + rng.uniform(-0.02, 0.06)), S(a, 90 - reach, 0.095 + rng.uniform(-0.01, 0.03)), S(a + side * 8, 90 - reach - 20 + rng.uniform(-9, 5), 0.060 + rng.uniform(0, 0.03))), 0.076)
    # In front: parted on his left, it rises, sweeps across the brow and falls. Few locks, none of the same length.
    for end, y, w, up in ((-0.52, 0.00, 0.066, 0.00), (-0.50, 0.22, 0.070, 0.05), (-0.43, 0.05, 0.060, 0.02), (-0.40, 0.30, 0.074, 0.07), (-0.31, 0.10, 0.058, 0.03), (-0.27, 0.33, 0.074, 0.08), (-0.17, -0.02, 0.052, 0.04), (-0.13, 0.26, 0.066, 0.09), (-0.03, 0.17, 0.056, 0.06), (0.03, 0.37, 0.066, 0.10)):
        z = 0.665 - 0.85 * end * end
        d.lock(((0.17, 0.79, 0.10 + 0.25 * (end + 0.5)), (0.10 + 0.35 * end, 0.90 + up, 0.40), (0.30 * 0.14 + 0.86 * end + 0.04, 0.70 + 0.6 * up, 0.68 - 0.6 * end * end), (end - 0.02, 0.5 * (y + 0.50), z + 0.055), (end + 0.045, y, z)), w)
    for end, y, w, up in ((0.24, 0.34, 0.060, 0.05), (0.33, 0.20, 0.062, 0.05), (0.43, 0.32, 0.066, 0.05), (0.50, 0.10, 0.056, 0.02), (0.53, 0.26, 0.062, 0.04)):
        z = 0.665 - 0.85 * end * end
        d.lock(((0.19, 0.79, 0.30 - 0.4 * (end - 0.2)), (0.24 + 0.3 * end, 0.88 + up, 0.42 - 0.3 * end), (end + 0.02, 0.66, 0.66 - 0.75 * end * end), (end + 0.04, 0.45, z + 0.05), (end, y, z)), w)
    # Three that never obeyed.
    for a, h, rise in ((-30, 62, 0.20), (150, 60, 0.18), (60, 66, 0.17)):
        d.lock((S(a - 40, 74, 0.0), S(a - 10, 70, rise * 0.8), S(a + 10, h - 6, rise), S(a + 22, h - 22, rise * 0.95)), 0.055)
    return f


def hair_nova(d, rng):
    """Red, long, cut alone in front of a window: curtains around the face, uneven ends."""
    f = d.cap(0.030, 0.55).astype(np.float32)
    S = d.scalp
    part = (0.09, 0.80)
    # Behind and on the sides, down to the chest.
    for layer, (lift, w, n) in enumerate(((0.035, 0.105, 17), (0.078, 0.085, 19))):
        for i in range(n):
            k = i / (n - 1)
            for side in (1, -1):
                a = side * (68 + 112 * k)
                s, c = np.sin(np.radians(a)), np.cos(np.radians(a))
                low = -1.02 + rng.uniform(-0.22, 0.14) + 0.16 * layer
                wide = 0.60 + 0.03 * layer
                d.lock((S(a * 0.5 + 6, 80, 0.02), S(a * 0.92, 52, 0.06 + lift), S(a, 14, 0.03 + lift), (s * wide, -0.32, -0.16 + c * 0.58), (s * (wide - 0.02) + rng.uniform(-0.04, 0.04), -0.72, -0.17 + c * 0.46), (s * (wide - 0.10) + rng.uniform(-0.05, 0.05), low, -0.16 + c * 0.42)), w, through=True)
    # Two long locks in front of the shoulders.
    for side in (1, -1):
        for x, z, low, w in ((0.53, 0.20, -1.10, 0.085), (0.49, 0.30, -0.88, 0.070), (0.56, 0.08, -1.24, 0.090)):
            d.lock(((part[0] + side * 0.03, part[1], 0.18), (side * 0.40, 0.80, 0.34), (side * (x + 0.07), 0.32, z + 0.10), (side * (x + 0.03), -0.24, z + 0.05), (side * (x - 0.03) + rng.uniform(-0.03, 0.03), -0.66, z + 0.10), (side * (x - 0.10), low, z + 0.16)), w)
    # The curtains: from the parting, over the temples, along the cheekbones. Two layers of thin locks.
    for side, near, far, n in ((1, 0.27, 0.53, 7), (-1, 0.13, 0.53, 9)):
        for layer in (0, 1):
            for i in range(n):
                k = (i + 0.5 * layer) / (n - 0.5)
                x1 = near + (far - near) * k**0.85
                y = 0.30 - 0.42 * k - 0.45 * k**2.2 + rng.uniform(-0.08, 0.08)
                z = 0.645 + 0.025 * layer - 0.95 * x1 * x1
                x0 = x1 * 0.55
                rise = 0.055 + 0.045 * layer
                d.lock(((part[0] + side * 0.02, part[1] + 0.02, 0.22 - 0.30 * k), (part[0] * (1 - k) + side * x0 * 0.7, 0.82 + rise, 0.44 - 0.30 * k), (side * x0 * 1.18, 0.64 + rise * 0.6, 0.60 - 0.5 * x0 * x0 + rise * 0.6), (side * (x1 + 0.03), 0.42 + 0.5 * (y - 0.3), z + 0.05), (side * x1, y, z)), 0.062 + 0.012 * (1 - layer))
    # One thin lock that always escapes.
    d.lock(((part[0], 0.82, 0.24), (0.06, 0.92, 0.58), (0.015, 0.52, 0.70), (-0.050, 0.20, 0.665)), 0.036)
    return f


def braid(d, f, path, wide, turns, rng):
    """A braid that follows the skull."""
    c = bezier(*path, n=60) if len(path) < 9 else np.array(path)
    dist, i = cKDTree(c).query(d.p, distance_upper_bound=wide * 2)
    near = np.isfinite(dist)
    t = i[near] / (len(c) - 1)
    v = d.p[near] - c[i[near]]
    along = np.gradient(c, axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    side = np.cross(along, c - MIDDLE)
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    s = np.einsum("ij,ij->i", v, side[i[near]]) / wide
    # Two rows of beads that answer each other: the pattern of a plait.
    wave = np.abs(np.sin(np.pi * (t * turns + 0.5 * (s > 0) + 0.35 * np.abs(s))))
    f[near] = np.minimum(f[near], dist[near] - wide * (0.72 + 0.28 * wave) + 0.010 * np.exp(-((s / 0.14) ** 2)))


def hair_suri(d, rng):
    """Braids tight on the skull, gathered in a high knot: a haircut for sixteen hours of work."""
    f = d.cap(0.012, 0.53).astype(np.float32)
    knot = np.array((0, 0.93, -0.50))
    for i in range(13):
        a = (i - 6) / 6
        # From the hairline to the knot, on the skull.
        start = (a * 96, 33 - 26 * abs(a) ** 2.2)
        path = [d.scalp(start[0] * (1 - k) ** 0.75 + np.sign(a or 1) * 180 * k**2.2 * min(abs(a) * 1.4, 1), start[1] + (66 - start[1]) * np.sin(k * np.pi / 2) , 0.030) for k in np.linspace(0, 1, 26)]
        path += [path[-1] + (knot - path[-1]) * k for k in (0.4, 0.8)]
        fine = np.array([np.interp(np.linspace(0, 1, 90), np.linspace(0, 1, len(path)), c) for c in np.array(path).T]).T
        braid(d, f, nd.gaussian_filter1d(fine, 2, axis=0, mode="nearest"), 0.047, 15, rng)
    for i in range(8):
        a = np.pi * (0.62 + 0.76 * i / 7)
        path = [d.scalp(np.degrees(a) + 0, -4 - 24 * abs(np.sin((np.degrees(a) - 90) / 180 * np.pi)) + (66 + 20) * k, 0.028) for k in np.linspace(0, 1, 24)] + [knot]
        fine = np.array([np.interp(np.linspace(0, 1, 80), np.linspace(0, 1, len(path)), c) for c in np.array(path).T]).T
        braid(d, f, nd.gaussian_filter1d(fine, 2, axis=0, mode="nearest"), 0.050, 13, rng)
    # The knot: three braids wound on themselves.
    for r, lift, w in ((0.150, -0.02, 0.074), (0.105, 0.085, 0.070), (0.035, 0.165, 0.066)):
        a = np.linspace(0, 2 * np.pi, 70)
        ring = np.stack([r * np.cos(a), lift + 0 * a, r * np.sin(a)], 1)
        tilt = np.radians(-38)
        ring = np.stack([ring[:, 0], ring[:, 1] * np.cos(tilt) - ring[:, 2] * np.sin(tilt), ring[:, 1] * np.sin(tilt) + ring[:, 2] * np.cos(tilt)], 1) + knot
        braid(d, f, ring, w, 9, rng)
    return f


def hair_dorn(d, rng):
    """Silver, drawn back without one strand out of place, in a low knot."""
    f = d.cap(0.034, 0.56).astype(np.float32)
    S = d.scalp
    knot = (0, 0.02, -0.88)
    for i in range(22):
        k = i / 21
        for side in (1, -1):
            a = 4 + 88 * k
            h = 36 - 20 * k * k
            d.lock((S(side * a, h, -0.012), S(side * (a + 16), min(h + 26 * (1 - 0.4 * k), 80), 0.085 - 0.03 * k), S(side * (118 + 10 * k), 46 - 30 * k, 0.062), S(side * 160, 14 - 16 * k, 0.055), knot), 0.070, tip=0.5, through=True)
    for a in np.linspace(0, 2 * np.pi, 9)[:-1]:
        r = 0.115
        turn = [(knot[0] + r * np.cos(a + t) * (1 + 0.15 * t), knot[1] + r * np.sin(a + t) * (1 + 0.1 * t), knot[2] - 0.05 + 0.03 * t) for t in np.linspace(0, 2.4, 5)]
        d.lock(turn, 0.085, flat=0.8, out=(0, 0, -1), tip=0.5)
    # Two short strands before the ears: the only softness she allows.
    for side in (1, -1):
        d.lock((S(side * 66, 26, 0.02), (side * 0.545, 0.26, 0.20), (side * 0.540, 0.02, 0.17), (side * 0.50, -0.20, 0.20)), 0.026)
    return f


def scarf_awa(d, rng):
    """A scarf she sewed: tight on the brow, wound twice, knotted on the side."""
    p, x, y, z = d.p, d.p[..., 0], d.p[..., 1], d.p[..., 2]
    edge = 0.40 - 0.62 * np.clip(0.30 - z, 0, 1.0) - 0.10 * x
    a = np.arctan2(x, z + 0.12)
    # Cloth pulled towards the knot: folds that run around the head.
    pull = 0.012 * np.sin((y - 0.32 * np.cos(a - 0.9)) * 46 + 2.0 * np.sin(a * 2)) + 0.008 * np.sin((y + 0.25 * np.sin(a)) * 83 + a * 3)
    f = smax(d.skin - 0.065 - 0.05 * step(0.45, 0.85, y) + pull, edge - y, 0.025)
    for i, (lift, w, r) in enumerate(((0.56, 0.095, 0.60), (0.74, 0.100, 0.50), (0.90, 0.090, 0.33))):
        t = np.linspace(0, 2 * np.pi, 160)
        lean = 0.11 * np.sin(t + 0.6 * i) + 0.10 * np.cos(t)
        turn = np.stack([r * np.sin(t), lift + lean, -0.16 - 0.06 * i + (r + 0.09) * np.cos(t)], -1)
        dist, k = cKDTree(turn).query(p, distance_upper_bound=0.3)
        near = np.isfinite(dist)
        v = p[near] - turn[k[near]]
        spin = np.arctan2(v[:, 1], np.hypot(v[:, 0], v[:, 2]))
        one = dist[near] - w * (1 + 0.10 * np.sin(spin * 7 + k[near] * 0.05) + 0.06 * np.sin(k[near] * 0.31))
        f[near] = smin(f[near], one, 0.02)
    for c, w in ((((-0.34, 0.74, 0.40), (-0.52, 1.02, 0.50), (-0.70, 1.16, 0.34), (-0.80, 1.10, 0.20)), 0.15), (((-0.34, 0.72, 0.40), (-0.62, 0.78, 0.52), (-0.84, 0.66, 0.36), (-0.92, 0.50, 0.24)), 0.14)):
        d.lock(c, w, flat=0.30, out=(0.2, 0.3, 1), tip=0.55)
    f = smin(f, ellipsoid(p, (-0.36, 0.73, 0.42), (0.115, 0.100, 0.085)) + 0.006 * np.sin(y * 90 + x * 40), 0.015)
    return f.astype(np.float32)


def on_skin(d, x, y, lift):
    """The point of the face at a given place, seen from the front, lifted from the skin."""
    v, n = d.points, d.normals
    near = np.flatnonzero((v[:, 2] > -0.25) & (np.abs(v[:, 0] - x) < 0.12) & (np.abs(v[:, 1] - y) < 0.12) & (n[:, 2] > -0.35))
    i = near[np.argmin((v[near, 0] - x) ** 2 + (v[near, 1] - y) ** 2 - 0.02 * v[near, 2])]
    return v[i] + n[i] * lift


def hair_josue(d, rng):
    """Grey hair cropped short, and a beard trimmed on Sundays."""
    p, x, y, z = d.p, np.abs(d.p[..., 0]), d.p[..., 1], d.p[..., 2]
    f = d.cap(0.024, 0.57).astype(np.float32)
    # The beard: thin at the ears, full on the chin, open around the lips.
    edge = np.interp(x, (0, 0.05, 0.17, 0.21, 0.34, 0.43, 0.50, 0.60), (-0.350, -0.345, -0.40, -0.44, -0.40, -0.31, -0.20, -0.14))
    thick = 0.026 + 0.032 * step(-0.35, -0.72, y) * step(0.0, 0.35, z)
    beard = np.maximum.reduce([d.skin - thick, (y - edge) * 0.7, -0.22 - z + 0.35 * np.clip(-0.35 - y, 0, 1), (-0.86 - y) * 0.7 + 0.25 * np.clip(0.30 - z, 0, 1)])
    beard = np.maximum(beard, np.minimum(x - 0.50, y + 0.44))
    beard = smax(beard, -ellipsoid(p, (0, -0.470, 0.62), (0.172, 0.078, 0.30)), 0.012)
    for side in (1, -1):
        for x0, y0, drop, lean, w in ((0.38, -0.36, 0.24, -0.06, 0.046), (0.33, -0.40, 0.24, -0.05, 0.046), (0.28, -0.43, 0.24, -0.05, 0.046), (0.23, -0.44, 0.24, -0.04, 0.044), (0.48, -0.36, 0.22, -0.07, 0.048), (0.42, -0.45, 0.22, -0.08, 0.050), (0.36, -0.51, 0.20, -0.08, 0.050), (0.29, -0.54, 0.22, -0.07, 0.050), (0.22, -0.56, 0.24, -0.05, 0.050), (0.15, -0.58, 0.26, -0.03, 0.050), (0.08, -0.59, 0.28, -0.02, 0.052), (0.02, -0.58, 0.26, 0.00, 0.052), (0.44, -0.33, 0.20, -0.05, 0.036), (0.36, -0.42, 0.20, -0.06, 0.040), (0.26, -0.49, 0.20, -0.06, 0.040), (0.12, -0.62, 0.20, -0.03, 0.040), (0.05, -0.64, 0.20, 0.0, 0.040)):
            a, b = on_skin(d, side * x0, y0, -0.004), on_skin(d, side * (x0 + 0.5 * lean), y0 - 0.5 * drop, 0.036)
            c = b + np.array((side * 0.6 * lean, -0.55 * drop, -0.02 if y0 > -0.5 else 0.012))
            d.lock((a, b, c), 0.8 * w, root=0.6)
        # The moustache.
        for x0, x1, y1 in ((0.015, 0.09, -0.425), (0.045, 0.14, -0.435), (0.08, 0.19, -0.475), (0.115, 0.215, -0.54)):
            d.lock((on_skin(d, side * x0, -0.335, 0.0), on_skin(d, side * (x0 + x1) / 2, -0.365 - 0.25 * (x0 + x1) / 2, 0.034), on_skin(d, side * x1, y1, 0.026)), 0.032, root=0.6)
    return np.minimum(f, beard).astype(np.float32)


def hair_lou(d, rng):
    """Brown, straight, a fringe cut at home, down to the jaw."""
    f = d.cap(0.030, 0.55).astype(np.float32)
    S = d.scalp
    for i in range(24):
        k = i / 23
        for side in (1, -1):
            a = side * (58 + 122 * k)
            s, c = np.sin(np.radians(a)), np.cos(np.radians(a))
            low = -0.50 + 0.10 * k + rng.uniform(-0.05, 0.04)
            d.lock((S(a * 0.4, 84, 0.02), S(a * 0.9, 54, 0.10), S(a, 16, 0.075), (s * 0.66, -0.12, -0.14 + c * 0.64), (s * 0.58 + rng.uniform(-0.02, 0.02), low, -0.12 + c * 0.55)), 0.092, tip=0.10, through=True)
    for i in range(17):
        x = -0.43 + 0.86 * i / 16
        end = x * 1.06 + rng.uniform(-0.03, 0.03)
        d.lock(((x * 0.25, 0.82, 0.16), (x * 0.8, 0.96, 0.46), (x * 1.02, 0.62, 0.68 - 0.7 * x * x), (end, 0.245 + rng.uniform(-0.05, 0.05) - 0.25 * abs(x) ** 2, 0.665 - 0.85 * end * end)), 0.060, tip=0.10)
    return f


# ------------------------------------------------------------------ clothes


def cloth(d, thick=0.06, seed=3, soft=0.018):
    """A garment laid on the shoulders, with the folds of its weight."""
    x, y, z = d.p[..., 0], d.p[..., 1], d.p[..., 2]
    big = noise(d.shape, seed, 3, 4)
    fold = np.sin((np.abs(x) * 1.0 + 0.55 * y + 0.35 * z) * 15 + big * 5.5)
    return d.skin - thick - soft * (np.abs(fold) ** 0.7 * 1.6 - 0.6) * step(-0.85, -1.15, y) - 0.02 * big


def collar(d, gap, thick, low, high, flare, front, notch=1.6):
    """A standing collar around the neck. high: its top behind. front: half angle left open, wider at the top."""
    x, y, z = d.p[..., 0], d.p[..., 1], d.p[..., 2]
    a = np.abs(np.arctan2(x, z + 0.18))
    # Around the neck itself, not under the chin.
    r = np.hypot(x / 0.92, z + 0.20)
    k = np.clip((y - low) / (high - low), 0, 1.3)
    wall = np.abs(r - gap - flare * k * k) - thick * (1 - 0.35 * k)
    top = high - 0.20 * np.exp(-((a / 0.8) ** 2))
    return np.maximum.reduce([wall, y - top, low - 0.10 - y, (front + notch * 0.25 * k - a) * 0.35])


def lapels(d, wide=0.21, open_=0.15, high=-0.80, low=-1.75):
    """Two flaps turned back on the chest, laid on the coat."""
    q = mirror(d.p)
    x, y = q[..., 0], q[..., 1]
    k = np.clip((y - low) / (high - low), 0, 1)
    inner = open_ * k + 0.02
    outer = inner + wide * np.sin(np.pi * np.clip(k * 0.86 + 0.10, 0, 1)) ** 0.7
    notch = 0.07 * np.exp(-(((y + 1.02) / 0.03) ** 2))
    return np.maximum.reduce([d.skin - 0.125, 0.07 - d.skin, inner - x, x - outer + notch, y - high, -d.p[..., 2] - 0.05])


def opening(d, half, bottom, soft=0.03):
    """The V left open under the neck."""
    x, y, z = np.abs(d.p[..., 0]), d.p[..., 1], d.p[..., 2]
    return np.maximum(x - half * np.clip((y - bottom) / (-0.85 - bottom), 0, 1.4), -z - 0.05) + soft * 0


def neckline(d, coat, y0=-0.98, slope=0.30):
    """Leaves the neck free."""
    x, y, z = d.p[..., 0], d.p[..., 1], d.p[..., 2]
    r = np.hypot(x, z + 0.20)
    return smax(coat, y - (y0 + slope * (0.62 - r) + 0.12 * step(0.1, -0.5, z)), 0.03)


def seams(d, f, *curves):
    for c in curves:
        f = smax(f, -(tube(mirror(d.p), bezier(*c), lambda t: 0.011)), 0.008)
    return f


def coat_ilan(d):
    """The jacket of a rescuer: high collar, open, never closed since that night."""
    c = neckline(d, cloth(d, 0.075, 31), -0.92)
    c = smax(c, -np.maximum(opening(d, 0.17, -1.60), 0.03 - d.skin), 0.02)
    c = np.minimum(c, lapels(d, 0.20, 0.17, -0.90))
    c = smin(c, collar(d, 0.44, 0.030, -0.98, -0.56, 0.10, 0.55), 0.015)
    return seams(d, c, ((0.78, -0.98, 0.10), (0.84, -1.25, 0.30), (0.80, -1.62, 0.34)))


def coat_nova(d):
    """A hood thrown back, thick, the colour of dried blood."""
    x, z = d.p[..., 0], d.p[..., 2]
    c = neckline(d, cloth(d, 0.065, 32), -1.00)
    t = np.linspace(0, 2 * np.pi, 200)
    big = noise(d.shape, 77, 3, 6)
    for r, lift, w in ((0.52, -0.98, 0.100), (0.60, -1.08, 0.115)):
        ring = np.stack([r * 1.05 * np.sin(t), lift + 0.17 * -np.cos(t) - 0.10 * np.exp(-((np.mod(t + np.pi, 2 * np.pi) - np.pi) / 0.5) ** 2), -0.22 + r * 0.98 * np.cos(t)], 1)
        dist, k = cKDTree(ring).query(d.p, distance_upper_bound=0.4)
        near = np.isfinite(dist)
        one = np.full(d.shape, 1.0)
        one[near] = dist[near] - w * (1 + 0.16 * np.sin(k[near] * 0.24 + 7 * big[near]))
        c = smin(c, one, 0.03)
    c = smax(c, -np.maximum(np.abs(x) - 0.012, -z), 0.02)
    return c


def coat_suri(d):
    """The blouse of a nurse under a work jacket."""
    c = neckline(d, cloth(d, 0.060, 33), -0.96)
    c = smax(c, -np.maximum(opening(d, 0.24, -1.42), 0.03 - d.skin), 0.02)
    c = np.minimum(c, lapels(d, 0.17, 0.22, -0.90, -1.60))
    c = smin(c, collar(d, 0.42, 0.024, -1.00, -0.76, 0.12, 0.70), 0.015)
    return seams(d, c, ((0.70, -0.98, 0.10), (0.76, -1.25, 0.28), (0.74, -1.62, 0.34)))


def coat_dorn(d):
    """Closed to the chin: a uniform that nobody asked her to keep."""
    c = neckline(d, cloth(d, 0.070, 34, 0.011), -0.92)
    c = smin(c, collar(d, 0.400, 0.026, -0.98, -0.70, 0.05, 0.10, 0.5), 0.015)
    x, z = d.p[..., 0], d.p[..., 2]
    c = smax(c, -np.maximum(np.abs(x - 0.10) - 0.010, -z), 0.01)
    return seams(d, c, ((0.74, -0.96, 0.05), (0.80, -1.25, 0.28), (0.78, -1.62, 0.32)))


def coat_awa(d):
    """A wide neck, a cloth that falls straight from the shoulders."""
    x, y, z = d.p[..., 0], d.p[..., 1], d.p[..., 2]
    c = neckline(d, cloth(d, 0.070, 35, 0.024), -1.02, 0.20)
    r = np.hypot(x, z + 0.18)
    band = np.maximum(np.abs(d.skin - 0.085) - 0.022, np.abs(r - 0.60 + 0.10 * step(0.1, 0.6, z)) - 0.045)
    return smin(c, np.maximum(band, y + 0.94), 0.01)


def coat_josue(d):
    """The jacket he put on for the visit, over a shirt."""
    c = neckline(d, cloth(d, 0.080, 36), -0.94)
    c = smax(c, -np.maximum(opening(d, 0.20, -1.75), 0.05 - d.skin), 0.02)
    c = np.minimum(c, lapels(d, 0.24, 0.20, -0.92))
    shirt = np.maximum.reduce([d.skin - 0.045, opening(d, 0.24, -1.9), d.p[..., 1] + 0.98])
    c = np.minimum(c, smax(shirt, -(np.maximum(opening(d, 0.09, -1.25), 0.02 - d.skin)), 0.01))
    c = smin(c, collar(d, 0.44, 0.024, -1.00, -0.74, 0.10, 0.42), 0.012)
    return seams(d, c, ((0.80, -0.98, 0.05), (0.86, -1.25, 0.28), (0.82, -1.62, 0.32)))


def coat_lou(d):
    """A life vest, much too big for her."""
    p, y, z = d.p, d.p[..., 1], d.p[..., 2]
    m = mirror(p)
    puff = 0.030 * np.abs(np.sin((y + 0.02 * np.sin(p[..., 0] * 7)) * 13.5)) ** 0.6
    vest = smax(d.skin - 0.13 - puff, m[..., 0] - 0.74 + 0.25 * np.clip(-1.1 - y, 0, 1), 0.06)
    vest = neckline(d, vest, -0.92, 0.35)
    ring = tube(m, bezier((0.0, -0.98, 0.34), (0.38, -0.94, 0.28), (0.52, -0.80, -0.16), (0.30, -0.72, -0.56), (0.0, -0.70, -0.62)), lambda t: 0.105)
    vest = smin(vest, ring + 0.010 * np.sin(np.arctan2(p[..., 0], z + 0.18) * 26), 0.03)
    sleeve = d.skin - 0.045 - 0.010 * np.sin((np.abs(p[..., 0]) + 0.5 * y) * 40)
    sleeve = np.maximum(sleeve, np.maximum(y + 0.95, 0.60 - m[..., 0]))
    return np.minimum(vest, sleeve)


# ------------------------------------------------------------------ metal


def metal_suri(d):
    q = mirror(d.p)
    return np.hypot(np.hypot(q[..., 0] - 0.565, d.p[..., 1] + 0.375) - 0.066, d.p[..., 2] + 0.03) - 0.0135


def metal_dorn(d):
    """Narrow glasses."""
    p, q = d.p, mirror(d.p)
    bend = 0.60 * np.clip(q[..., 0] - 0.12, 0, 1) ** 1.5
    glass = np.hypot(np.maximum(np.abs(q[..., 0] - 0.222) - 0.072, 0), np.maximum(np.abs(p[..., 1] + 0.022) - 0.030, 0)) - 0.062
    frame = np.hypot(glass, p[..., 2] - 0.655 + bend) - 0.0115
    bridge = tube(q, bezier((0, 0.012, 0.672), (0.045, 0.012, 0.668), (0.09, -0.010, 0.655)), lambda t: 0.011)
    arm = tube(q, bezier((0.352, 0.000, 0.590), (0.53, 0.03, 0.30), (0.575, 0.05, -0.06)), lambda t: 0.010)
    return np.minimum.reduce([frame, bridge, arm])


def metal_awa(d):
    return np.linalg.norm(mirror(d.p) - np.array((0.575, -0.325, -0.02)), axis=-1) - 0.036


WARDROBE = {
    "ilan": (hair_ilan, coat_ilan, None),
    "nova": (hair_nova, coat_nova, None),
    "suri": (hair_suri, coat_suri, metal_suri),
    "dorn": (hair_dorn, coat_dorn, metal_dorn),
    "awa": (scarf_awa, coat_awa, metal_awa),
    "josue": (hair_josue, coat_josue, None),
    "lou": (hair_lou, coat_lou, None),
}


def dress(name):
    """The bust of someone: what models.bin holds, and the light left on the head."""
    d = Dummy(name)
    rng = np.random.default_rng(sum(map(ord, name)))
    hair, coat, metal = WARDROBE[name]
    shape = hair(d, rng)
    keep_ = {**KEEP, "hair": SOLID.get(name, 3600)}
    parts, first, bodies = [], 0, [(d.points, d.tri)]
    at = lambda v, a, o=1: nd.map_coordinates(a, ((v + BOX) / STEP).T, order=o, mode="nearest")
    for matter, field, kind, glow in (("hair", shape, 0.55, 0.5), ("coat", coat(d), -1.0, 0.0), ("metal", metal(d) if metal else None, 0.0, 1.0)):
        if field is None:
            continue
        field = field.astype(np.float32)
        v, tri = surface(field, BOX, STEP, keep_[matter] * 5 // 3, 5)
        # What the skull hides is not kept.
        keep = (at(v, d.skin) > -0.014)[tri].any(1)
        tri = tri[keep]
        used, tri = np.unique(tri, return_inverse=True)
        v, tri = v[used], tri.reshape(-1, 3)
        import fast_simplification

        if len(tri) > keep_[matter]:
            v, tri = fast_simplification.simplify(v.astype(np.float32), tri.astype(np.int32), target_count=keep_[matter], agg=5)
        smooth = nd.gaussian_filter(field, 0.7)
        n = np.stack([at(v, g) for g in np.gradient(smooth, STEP)], -1)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
        a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
        if np.einsum("ij,ij->i", np.cross(b - a, c - a), n[tri[:, 0]]).mean() < 0:
            tri = tri[:, ::-1]
        parts.append((v, n, tri + first, np.full(len(v), kind), np.full(len(v), glow)))
        bodies.append((v, tri))
        first += len(v)
    for v, n, tri, across, along in d.ribbons:
        n = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)
        parts.append((v, n, tri + first, 0.60 + 0.40 * along, across))
        bodies.append((v, tri))
        first += len(v)
    whole = np.cumsum([0] + [len(b[0]) for b in bodies])
    bodies = [(np.concatenate([b[0] for b in bodies]), np.concatenate([b[1] + k for b, k in zip(bodies, whole)]))]
    v, n, tri, kind, glow = (np.concatenate(x) for x in zip(*parts))
    quads, _, people, _ = folk.everyone()
    head = people[name]
    around = folk.normals(head, np.concatenate([quads[:, :3], quads[:, [0, 2, 3]]]))
    return (name, v, n, folk.sky(v, n, bodies, 40, 0.5), glow, tri, kind), folk.sky(head, around, bodies, 64, 0.6)


if __name__ == "__main__":
    import pickle

    # The light of the heads is kept beside the models, so that one person can be dressed again alone.
    memory = OUT.parent.parent / "node_modules" / ".light.pickle"
    light = pickle.loads(memory.read_bytes()) if memory.exists() else {}
    wanted = sys.argv[1:] or list(WARDROBE)
    target = OUT / "models.bin"
    kept = {m[0]: m for m in unpack(target.read_bytes())}
    with ProcessPoolExecutor(3) as pool:
        for made, open_ in pool.map(dress, wanted):
            kept[made[0]], light[made[0]] = made, open_
            print(made[0], len(made[1]), "sommets", len(made[5]), "triangles", flush=True)
    memory.write_bytes(pickle.dumps(light))
    order = [*MODELS, *WARDROBE]
    target.write_bytes(pack([kept[n] for n in dict.fromkeys(order) if n in kept]))
    folk.write(OUT / "people.bin", {n: light.get(n, np.ones(len(folk.everyone()[1]))) for n in folk.PEOPLE})
    for f in (target, OUT / "people.bin"):
        print(f, f.stat().st_size, "octets")
