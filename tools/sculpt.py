"""Sculpts the bone models of the game and writes them to src/models/models.bin.

Each model is a signed distance field (smooth unions of blades, ellipsoids and capsules) turned into
triangles, simplified, then stored with its normals, the light it hides from itself and the parts
that glow. Nothing comes from a model library.

    python3 tools/sculpt.py            every model
    python3 tools/sculpt.py mask horn  only these ones, the others are kept
"""
import json, struct, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification

OUT = Path(__file__).parent.parent / "src" / "models"


def bezier(*points, n=160):
    """Points along a Bezier curve of any degree."""
    t = np.linspace(0, 1, n)[:, None]
    layers = [np.repeat(np.array(p, float)[None], n, 0) for p in points]
    while len(layers) > 1:
        layers = [a * (1 - t) + b * t for a, b in zip(layers, layers[1:])]
    return layers[0]


def smin(a, b, k):
    """Union of two fields with a rounded seam."""
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    """Intersection with a rounded edge; with -b, digs b out of a."""
    return -smin(-a, -b, k)


def ellipsoid(p, center, radii):
    """Approximate distance to an ellipsoid."""
    q = (p - np.array(center)) / np.array(radii)
    k = np.linalg.norm(q, axis=-1)
    g = np.linalg.norm(q / np.array(radii), axis=-1) + 1e-6
    return k * (k - 1) / g


def blade(p, curve, width, flat=0.35, ridge=0.0):
    """A blade along a curve. width gives its half width from 0 to 1, flat its thickness ratio."""
    s = np.array([1, 1, 1 / flat])
    d, i = cKDTree(curve * s).query(p * s, workers=1, distance_upper_bound=1e3)
    t = i / (len(curve) - 1)
    r = width(t)
    f = (d - r) * (0.45 + 0.55 * flat)
    return f - ridge * r * np.maximum(0, np.sin(t * 60)) ** 4 if ridge else f


def tube(p, curve, radius):
    """A round tube along a curve, with a radius that depends on the position from 0 to 1."""
    d, i = cKDTree(curve).query(p, workers=1)
    return d - radius(i / (len(curve) - 1))


def noise(shape, seed, octaves=4, start=4):
    """Smooth random relief over the grid, from -0.5 to 0.5."""
    rng, out, amp = np.random.default_rng(seed), 0, 1
    for o in range(octaves):
        n = start * 2**o + 3
        g = rng.random((n, n, n)).astype(np.float32)
        out = out + amp * nd.zoom(g, [s / n for s in shape], order=1, grid_mode=True, mode="nearest")[: shape[0], : shape[1], : shape[2]]
        amp *= 0.5
    return out / (2 - 0.5 ** (octaves - 1)) - 0.5


def mirror(p):
    """The right half of space, so that a shape drawn once appears on both sides."""
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


def taper(a, b=None, start=0.12, power=1.0):
    """Width of a claw: grows from its root, then ends in a point."""
    return lambda t: a * np.minimum(1, (t + 0.05) / start) ** 0.6 * np.clip(1 - t, 0, 1) ** power + 0.004


# --- Models. Each one returns (field, glow) for the points of the grid.


def hull(p, shape):
    """A dagger of bone: segmented spine, three pairs of jointed ribs, a socket with its eyelids."""
    q = mirror(p)
    keel = blade(p, bezier((0, -1.05, 0), (0, 0.15, 0.10), (0, 2.15, 0)), lambda t: 0.25 * np.sin(np.pi * np.clip(t * 0.93 + 0.07, 0, 1) ** 0.62) ** 0.9 * (1 - t * 0.5) + 0.004, 0.62)
    # Facets along the blade of the prow, then one groove on each side of its edge.
    keel = smax(keel, np.abs(p[..., 0]) * 0.8 + p[..., 2] * 0.62 - 0.150 + 0.036 * np.clip(p[..., 1], 0, 2.2), 0.02)
    f = smax(keel, -tube(q, bezier((0.050, 0.62, 0.15), (0.045, 1.1, 0.125), (0.018, 1.75, 0.055)), lambda t: 0.017 * (1 - 0.5 * t)), 0.008)
    spine = np.minimum.reduce([ellipsoid(p, (0, y, 0.19 - 0.05 * abs(y + 0.3)), (0.075 - 0.010 * i, 0.050, 0.060)) for i, y in enumerate((-0.42, -0.54, -0.66, -0.78, -0.90))])
    f = smin(f, spine, 0.018)
    for y, l, d, w in ((0.36, 0.92, 0.62, 0.105), (0.02, 1.14, 0.82, 0.118), (-0.34, 1.00, 1.00, 0.10)):
        c = bezier((0.08, y, 0.03), (0.10 + l * 0.62, y + 0.30, 0.20), (0.12 + l, y - d * 0.28, 0.04), (0.02 + l * 0.98, y - d, -0.10))
        rib = blade(q, c, taper(w, power=0.75), 0.42)
        # Two joints: the rib is cut, and each cut wears a knuckle with a spur.
        for t in (0.30, 0.56):
            at = c[int(t * 159)]
            rib = smax(rib, -(np.linalg.norm(q - at, axis=-1) - w * 0.62), 0.012)
            rib = np.minimum(rib, np.linalg.norm(q - at, axis=-1) - w * 0.50)
            rib = smin(rib, blade(q, bezier(tuple(at), tuple(at + [0.05, 0.11, 0.02]), tuple(at + [0.03, 0.21, -0.02])), taper(w * 0.34), 0.6), 0.015)
        f = smin(f, rib, 0.035)
    f = smin(f, blade(q, bezier((0.10, 0.52, 0.05), (0.30, 0.80, 0.10), (0.26, 1.20, 0.02)), taper(0.075), 0.5), 0.03)
    f = smin(f, blade(q, bezier((0.05, -0.85, 0.03), (0.22, -1.10, 0.02), (0.20, -1.55, -0.04)), taper(0.065), 0.6), 0.03)
    f = smax(f, -ellipsoid(p, (0, 0.12, 0.24), (0.070, 0.31, 0.13)), 0.014)
    f = smin(f, blade(q, bezier((0.0, 0.46, 0.17), (0.115, 0.14, 0.20), (0.0, -0.22, 0.17)), lambda t: 0.024 + 0 * t, 0.9), 0.012)
    core = ellipsoid(p, (0, 0.12, 0.15), (0.052, 0.275, 0.05))
    f = np.minimum(f, core)
    vents = np.minimum.reduce([ellipsoid(q, (0.15, y, 0.12), (0.11, 0.013, 0.10)) for y in (0.56, 0.63, 0.70, 0.77)])
    f = smax(f, -vents, 0.008)
    return f + 0.006 * noise(shape, 3, 4, 10), np.exp(-np.clip(core, 0, 1) / 0.012)


def scythe(p, shape):
    f = blade(p, bezier((0, 0, 0), (0.75, 0.75, 0.22), (1.75, 0.35, 0.10), (1.62, -1.75, -0.25)), taper(0.24, power=0.7), 0.26, 0.05)
    inner = blade(p, bezier((0.05, -0.10, 0), (0.55, 0.30, 0.10), (1.10, -0.05, 0.0), (1.05, -0.95, -0.15)), taper(0.13, power=0.8), 0.3)
    f = smin(f, inner, 0.08)
    for t in (0.35, 0.5, 0.64, 0.77):
        c = bezier((0, 0, 0), (0.75, 0.75, 0.22), (1.75, 0.35, 0.10), (1.62, -1.75, -0.25))[int(t * 159)]
        f = smin(f, blade(p, bezier(tuple(c), tuple(c + [0.22, 0.12, 0]), tuple(c + [0.36, 0.42 - t * 0.5, -0.05])), taper(0.055), 0.5), 0.03)
    return f + 0.005 * noise(shape, 5, 4, 10), np.zeros(shape)


def horn(p, shape):
    f = blade(p, bezier((0, 0, 0), (0.45, 0.35, 0.10), (0.62, 1.10, 0.12), (0.18, 1.85, -0.05)), taper(0.15, power=0.8), 0.55, 0.10)
    return f + 0.008 * noise(shape, 6, 3, 10), np.zeros(shape)


def mask(p, shape):
    """A face that was never allowed to speak: hollow cheeks, closed brow, mouth sewn with thread."""
    q = mirror(p)
    y = p[..., 1]
    w = np.interp(y, (-1.25, -0.95, -0.55, -0.1, 0.35, 0.95), (0.46, 0.55, 0.72, 0.98, 1.02, 0.95))
    s = p / np.stack([w, np.ones_like(w), np.ones_like(w)], -1)
    f = ellipsoid(s, (0, -0.05, -0.08), (0.74, 1.10, 0.50))
    f = smax(f, -ellipsoid(p, (0, -0.1, -0.62), (0.62, 0.95, 0.52)), 0.05)
    # Bones of the face: brow, cheekbone, nose, chin.
    f = smin(f, blade(q, bezier((0.05, 0.16, 0.45), (0.30, 0.36, 0.47), (0.66, 0.26, 0.14)), lambda t: 0.070 * (1 - 0.55 * t), 0.8), 0.05)
    f = smin(f, blade(q, bezier((0.64, -0.06, 0.10), (0.50, -0.30, 0.36), (0.24, -0.34, 0.42)), lambda t: 0.085 * np.sin(np.pi * (0.15 + 0.8 * t)), 0.8), 0.06)
    f = smin(f, blade(p, bezier((0, 0.20, 0.42), (0, -0.05, 0.52), (0, -0.30, 0.60)), lambda t: 0.045 + 0.045 * t, 1.0), 0.05)
    f = smin(f, ellipsoid(p, (0, -0.98, 0.26), (0.14, 0.10, 0.12)), 0.06)
    f = smax(f, -ellipsoid(q, (0.40, -0.58, 0.40), (0.13, 0.26, 0.13)), 0.06)
    socket = ellipsoid(q @ np.array([[0.94, -0.34, 0], [0.34, 0.94, 0], [0, 0, 1]]), (0.35, -0.03, 0.46), (0.235, 0.120, 0.30))
    f = smax(f, -socket, 0.018)
    f = smax(f, -ellipsoid(q, (0.045, -0.34, 0.58), (0.026, 0.040, 0.06)), 0.01)
    # Mouth: two lips pressed together, a seam, six stitches crossing it.
    f = smin(f, blade(q, bezier((0, -0.585, 0.50), (0.16, -0.575, 0.47), (0.30, -0.665, 0.34)), lambda t: 0.050 * (1 - 0.6 * t), 0.9), 0.02)
    f = smin(f, blade(q, bezier((0, -0.715, 0.48), (0.14, -0.735, 0.45), (0.28, -0.685, 0.34)), lambda t: 0.050 * (1 - 0.6 * t), 0.9), 0.02)
    f = smax(f, -blade(q, bezier((0, -0.650, 0.52), (0.16, -0.655, 0.49), (0.36, -0.680, 0.32)), lambda t: 0.020 + 0 * t, 1.6), 0.008)
    stitches = np.minimum.reduce([tube(q, bezier((x - 0.012, -0.535, 0.515 - x * 0.42), (x, -0.65, 0.575 - x * 0.42), (x + 0.016, -0.775, 0.49 - x * 0.42)), lambda t: 0.0135 + 0 * t) for x in (0.045, 0.135, 0.225)])
    f = np.minimum(f, stitches)
    # Tears worn into the bone, one mark on the forehead, a break at the temple.
    f = smax(f, -tube(q, bezier((0.30, -0.16, 0.42), (0.33, -0.42, 0.40), (0.27, -0.80, 0.34)), lambda t: 0.018 * (1 - 0.6 * t)), 0.008)
    f = smax(f, -np.abs(np.linalg.norm(p[..., :2] - np.array((0, 0.58)), axis=-1) - 0.115) + 0.014 - 0.2 * np.clip(0.2 - p[..., 2], 0, 1), 0.008)
    cracks = tube(p, np.concatenate([bezier((0.10, 1.05, 0.10), (0.24, 0.85, 0.32), (0.18, 0.70, 0.38)), bezier((0.18, 0.70, 0.38), (0.36, 0.52, 0.36), (0.30, 0.34, 0.40))]), lambda t: 0.016)
    f = smax(f, -cracks, 0.008)
    f = smax(f, -(np.linalg.norm(p - np.array((-0.64, 0.70, 0.1)), axis=-1) - 0.20 - 0.12 * noise(shape, 21, 2, 6)), 0.012)
    eye = np.linalg.norm(q - np.array((0.33, 0.055, 0.20)), axis=-1) - 0.058
    return np.minimum(f + 0.012 * noise(shape, 11, 5, 5), eye), np.exp(-np.clip(eye, 0, 1) / 0.01)


def horned(p, shape):
    q = mirror(p)
    f = ellipsoid(p, (0, 0.05, 0), (0.42, 0.50, 0.36))
    f = smin(f, blade(p, bezier((0, 0.05, 0.05), (0, -0.7, 0.20), (0, -1.55, -0.02)), lambda t: 0.30 * (1 - t) ** 0.65 + 0.004, 0.75), 0.14)
    f = smin(f, blade(q, bezier((0.22, 0.25, 0), (1.10, 0.10, 0.05), (1.45, 0.95, 0.20), (0.78, 1.75, 0.30)), taper(0.20, power=0.7), 0.75, 0.24), 0.05)
    f = smin(f, blade(q, bezier((0.30, -0.05, 0.02), (0.72, -0.20, 0.05), (0.80, -0.55, 0.0)), taper(0.10), 0.6), 0.06)
    f = smin(f, blade(q, bezier((0.07, 0.10, 0.34), (0.26, 0.18, 0.36), (0.44, 0.10, 0.18)), lambda t: 0.055 + 0 * t, 0.8), 0.07)
    f = smax(f, -ellipsoid(q @ np.array([[0.90, 0.43, 0], [-0.43, 0.90, 0], [0, 0, 1]]), (0.235, 0.075, 0.36), (0.155, 0.085, 0.26)), 0.03)
    f = smax(f, -ellipsoid(q, (0.075, -0.78, 0.22), (0.035, 0.22, 0.12)), 0.02)
    f = smax(f, -np.minimum.reduce([ellipsoid(q, (0.23 - 0.03 * i, -0.45 - 0.17 * i, 0.10), (0.10, 0.018, 0.16)) for i in range(5)]), 0.012)
    eye = np.linalg.norm(q - np.array((0.235, -0.035, 0.18)), axis=-1) - 0.05
    return np.minimum(f + 0.010 * noise(shape, 13, 5, 5), eye), np.exp(-np.clip(eye, 0, 1) / 0.01)


def pilgrim(p, shape):
    q = mirror(p)
    f = blade(p, bezier((0, 1.35, -0.1), (0, 0.3, 0.12), (0, -1.75, -0.1)), lambda t: 0.17 * np.sin(np.pi * np.clip(t, 0, 1) ** 0.8) ** 0.8 + 0.01, 0.8, 0.10)
    for y, l, drop, w in ((0.75, 0.95, 1.05, 0.10), (0.35, 1.22, 1.35, 0.11), (-0.08, 1.05, 1.45, 0.10), (-0.5, 0.72, 1.25, 0.085)):
        f = smin(f, blade(q, bezier((0.04, y, -0.02), (l * 0.8, y + 0.42, -0.12), (l * 1.18, y - drop * 0.4, 0.28), (l * 0.38, y - drop, 0.62)), taper(w, power=0.6), 0.6), 0.06)
    head = ellipsoid(p, (0, 0.98, 0.14), (0.27, 0.42, 0.24))
    head = smax(head, -ellipsoid(q, (0.11, 0.98, 0.34), (0.065, 0.11, 0.14)), 0.02)
    head = smax(head, -ellipsoid(p, (0, 0.72, 0.34), (0.020, 0.16, 0.12)), 0.02)
    f = smin(f, head, 0.06)
    r = np.linalg.norm(p[..., :2] - np.array((0, 1.05)), axis=-1)
    a = np.arctan2(p[..., 1] - 1.05, p[..., 0])
    halo = np.sqrt((r - 0.80) ** 2 + ((p[..., 2] + 0.14) * 1.3) ** 2) - 0.050 - 0.055 * np.maximum(0, np.cos(a * 8 + np.pi)) ** 14
    f = np.minimum(f, smax(halo, -(p[..., 1] - 0.72), 0.03))
    core = np.linalg.norm((p - np.array((0, -0.15, 0.30))) * np.array((1, 0.8, 1)), axis=-1) - 0.17
    eyes = np.linalg.norm(q - np.array((0.10, 0.98, 0.26)), axis=-1) - 0.032
    glow = np.minimum(core, eyes)
    return np.minimum(f + 0.007 * noise(shape, 17, 4, 7), glow), np.exp(-np.clip(glow, 0, 1) / 0.01)


def palm(p, shape):
    f = ellipsoid(p, (0, -0.55, 0), (0.30, 0.34, 0.22))
    for i, x in enumerate((-0.62, -0.22, 0.20, 0.60)):
        f = smin(f, tube(p, bezier((x * 0.35, -0.45, 0), (x * 0.75, 0.10, 0.10), (x, 0.72 - abs(x) * 0.25, 0)), lambda t: 0.085 + 0.07 * np.abs(2 * t - 1) ** 3), 0.07)
    f = smin(f, tube(p, bezier((-0.15, -0.45, 0), (-0.55, -0.35, 0.10), (-0.88, -0.10, 0.12)), lambda t: 0.09 + 0.06 * np.abs(2 * t - 1) ** 3), 0.07)
    f = smin(f, tube(p, bezier((-0.10, -0.75, 0), (-0.13, -1.4, 0.05), (-0.16, -2.2, 0)), lambda t: 0.12 + 0.07 * np.abs(2 * t - 1) ** 3), 0.05)
    f = smin(f, tube(p, bezier((0.14, -0.75, 0), (0.24, -1.4, -0.03), (0.17, -2.2, 0)), lambda t: 0.09 + 0.06 * np.abs(2 * t - 1) ** 3), 0.05)
    eye = ellipsoid(p, (0, -0.02, 0.10), (0.16, 0.16, 0.12))
    return np.minimum(f + 0.010 * noise(shape, 23, 4, 8), eye), np.exp(-np.clip(eye, 0, 1) / 0.01)


def phalanx(p, shape):
    f = tube(p, bezier((0, 0, 0), (0, 0.5, 0.03), (0, 1.0, 0)), lambda t: 0.095 + 0.085 * np.abs(2 * t - 1) ** 3.5)
    f = smax(f, -ellipsoid(p, (0, 0.98, 0.19), (0.05, 0.16, 0.06)), 0.03)
    return f + 0.012 * noise(shape, 29, 4, 6), np.zeros(shape)


def claw(p, shape):
    f = blade(p, bezier((0, 0, 0), (0, 0.5, 0.16), (0, 1.0, 0.05), (0, 1.35, -0.30)), taper(0.17, power=0.7), 0.8, 0.06)
    f = smin(f, np.linalg.norm(p, axis=-1) - 0.17, 0.05)
    return f + 0.016 * noise(shape, 31, 4, 6), np.zeros(shape)


def shard(p, shape):
    rng = np.random.default_rng(8)
    f = np.linalg.norm(p, axis=-1) - 0.95
    for _ in range(11):
        n = rng.normal(size=3)
        n /= np.linalg.norm(n)
        f = np.maximum(f, p @ n - rng.uniform(0.22, 0.6))
    return f + 0.03 * noise(shape, 37, 3, 6), np.zeros(shape)


def lantern(p, shape):
    """A censer that shelters the others: a cage of ribs around an ember, three chains, a crown of hooks."""
    q = mirror(p)
    a = np.arctan2(p[..., 0], p[..., 2])
    r = np.hypot(p[..., 0], p[..., 2])
    k = (a / (2 * np.pi) * 8 + 0.5) % 1 - 0.5
    side = np.stack([np.sin(k * 2 * np.pi / 8) * r, p[..., 1], np.cos(k * 2 * np.pi / 8) * r], -1)
    f = tube(side, bezier((0, 0.72, 0.10), (0, 0.55, 0.78), (0, -0.55, 0.78), (0, -0.86, 0.10)), lambda t: 0.040 + 0.020 * np.abs(2 * t - 1))
    for y, w, h in ((0.52, 0.40, 0.045), (-0.02, 0.60, 0.035), (-0.60, 0.36, 0.05)):
        f = smin(f, np.hypot(r - w, (p[..., 1] - y)) - h, 0.02)
    f = smin(f, ellipsoid(p, (0, 0.78, 0), (0.24, 0.15, 0.24)), 0.03)
    f = smin(f, blade(side, bezier((0, 0.80, 0.16), (0, 0.98, 0.40), (0, 1.24, 0.34)), taper(0.055), 0.6), 0.02)
    f = smin(f, tube(p, bezier((0, 0.85, 0), (0, 1.2, 0), (0, 1.75, 0)), lambda t: 0.028 + 0.022 * np.maximum(0, np.sin(t * 40))), 0.02)
    f = smin(f, blade(p, bezier((0, -0.80, 0), (0, -1.2, 0), (0, -1.70, 0)), taper(0.11), 0.9), 0.04)
    f = smin(f, blade(q, bezier((0.30, -0.62, 0.1), (0.62, -0.95, 0.12), (0.52, -1.45, 0.0)), taper(0.06), 0.6), 0.03)
    core = ellipsoid(p, (0, -0.05, 0), (0.25, 0.32, 0.25)) + 0.05 * noise(shape, 41, 3, 6)
    return np.minimum(f + 0.006 * noise(shape, 42, 4, 8), core), np.exp(-np.clip(core, 0, 1) / 0.012)


def bell(p, shape):
    """A bell cast from a jaw: teeth along its rim, a face pressed from the inside."""
    y = p[..., 1]
    r = np.hypot(p[..., 0], p[..., 2])
    a = np.arctan2(p[..., 0], p[..., 2])
    out = np.interp(y, (-0.95, -0.80, -0.45, 0.10, 0.55, 0.80, 0.92), (0.98, 0.90, 0.70, 0.58, 0.46, 0.26, 0.05))
    f = (r - out) * 0.72
    f = np.maximum(f, -(y + 0.95))
    f = smax(f, -((r - out + 0.13) * 0.72) if False else -np.maximum((r - out + 0.12) * 0.72, y - 0.62), 0.03)
    for h, w in ((-0.62, 0.022), (-0.54, 0.014), (0.40, 0.020)):
        f = smin(f, np.hypot((r - np.interp(h, (-0.80, -0.45, 0.10, 0.55), (0.90, 0.70, 0.58, 0.46))), y - h) - w * 1.6, 0.015)
    k = (a / (2 * np.pi) * 18 + 0.5) % 1 - 0.5
    f = smin(f, ellipsoid(np.stack([np.sin(k * 2 * np.pi / 18) * r, y, np.cos(k * 2 * np.pi / 18) * r], -1), (0, -0.98, 0.93), (0.085, 0.20, 0.075)), 0.02)
    q = mirror(p)
    f = smin(f, blade(q, bezier((0.04, 0.14, 0.60), (0.18, 0.24, 0.60), (0.34, 0.12, 0.50)), lambda t: 0.038, 0.9), 0.05)
    f = smin(f, blade(p, bezier((0, 0.14, 0.58), (0, -0.05, 0.68), (0, -0.16, 0.74)), lambda t: 0.035 + 0.03 * t, 1.0), 0.05)
    f = smax(f, -ellipsoid(q, (0.17, 0.04, 0.62), (0.095, 0.050, 0.10)), 0.02)
    f = smax(f, -ellipsoid(p, (0, -0.36, 0.72), (0.13, 0.10 , 0.14)), 0.02)
    f = smin(f, np.hypot(np.hypot(p[..., 0], y - 1.10) - 0.17, p[..., 2]) - 0.050, 0.03)
    clapper = np.minimum(tube(p, bezier((0, 0.5, 0), (0, -0.3, 0), (0, -1.0, 0)), lambda t: 0.035 + 0 * t), np.linalg.norm(p - np.array((0, -1.14, 0)), axis=-1) - 0.19)
    return np.minimum(f + 0.006 * noise(shape, 43, 4, 8), clapper), np.exp(-np.clip(np.linalg.norm(p - np.array((0, -1.14, 0)), axis=-1) - 0.19, 0, 1) / 0.01)


def weaver(p, shape):
    """A seamstress: a small masked head, a corset of ribs, eight needles for legs."""
    q = mirror(p)
    f = blade(p, bezier((0, 0.55, 0), (0, 0.1, 0.14), (0, -0.95, -0.05)), lambda t: 0.20 * np.sin(np.pi * np.clip(t * 0.9 + 0.08, 0, 1)) ** 0.7 + 0.01, 0.8, 0.14)
    head = ellipsoid(p, (0, 0.80, 0.10), (0.21, 0.30, 0.20))
    head = smax(head, -ellipsoid(q, (0.085, 0.80, 0.29), (0.055, 0.035, 0.10)), 0.012)
    head = smax(head, -tube(p, bezier((0, 0.98, 0.26), (0, 0.80, 0.32), (0, 0.56, 0.24)), lambda t: 0.012), 0.006)
    f = smin(f, head, 0.04)
    f = smin(f, blade(q, bezier((0.06, 1.00, 0.0), (0.34, 1.12, -0.02), (0.44, 0.86, -0.04)), taper(0.055), 0.6), 0.03)
    for i, (y, l, up, down) in enumerate(((0.34, 1.05, 0.95, 0.55), (0.14, 1.32, 0.62, -0.35), (-0.08, 1.22, 0.30, -1.10), (-0.30, 0.86, 0.02, -1.50))):
        knee = (l * 0.72, y + up * 0.62, 0.22)
        f = smin(f, tube(q, bezier((0.08, y, 0), (l * 0.40, y + up * 0.75, 0.16), knee), lambda t: 0.050 - 0.012 * t), 0.03)
        f = smin(f, np.linalg.norm(q - np.array(knee), axis=-1) - 0.062, 0.015)
        f = smin(f, blade(q, bezier(knee, (l * 1.10, y + (up + down) * 0.38, 0.12), (l * 1.02, y + down, -0.05)), taper(0.052, power=0.55), 0.8), 0.012)
    core = ellipsoid(p, (0, -0.30, 0.17), (0.075, 0.16, 0.06))
    f = smax(f, -ellipsoid(p, (0, -0.30, 0.22), (0.11, 0.20, 0.10)), 0.012)
    return np.minimum(f + 0.005 * noise(shape, 44, 4, 8), core), np.exp(-np.clip(core, 0, 1) / 0.01)


def buoy(p, shape):
    """A mine of the harbour: a drowned skull ringed with spikes, a cage and a lamp on top."""
    d = p / (np.linalg.norm(p, axis=-1, keepdims=True) + 1e-6)
    f = np.linalg.norm(p - np.array((0, -0.12, 0)), axis=-1) - 0.62
    ways = [(1, 0.1, 0.25), (-1, 0.1, 0.25), (0.62, -0.72, 0.45), (-0.62, -0.72, 0.45), (0, -1, 0.05), (0.55, 0.1, -0.85), (-0.55, 0.1, -0.85), (0.80, 0.66, 0), (-0.80, 0.66, 0)]
    for w in ways:
        w = np.array(w, float) / np.linalg.norm(w)
        a = w * 0.52 + np.array((0, -0.12, 0))
        f = smin(f, blade(p, bezier(a, a + w * 0.30, a + w * 0.56), taper(0.13, power=0.8), 0.95), 0.05)
    q = mirror(p)
    f = smax(f, -ellipsoid(q, (0.21, 0.02, 0.52), (0.135, 0.115, 0.20)), 0.03)
    f = smax(f, -ellipsoid(p, (0, -0.20, 0.55), (0.055, 0.085, 0.16)), 0.02)
    for x in (-0.18, -0.09, 0.0, 0.09, 0.18):
        f = smax(f, -ellipsoid(p, (x, -0.42 + 0.35 * x * x, 0.50), (0.016, 0.10, 0.14)), 0.01)
    f = smin(f, np.hypot(np.hypot(p[..., 0], p[..., 2]) - 0.60, p[..., 1] + 0.14) - 0.045, 0.02)
    for k in range(4):
        c, t = np.cos(k * np.pi / 2 + 0.78), np.sin(k * np.pi / 2 + 0.78)
        f = smin(f, tube(p, bezier((c * 0.26, 0.40, t * 0.26), (c * 0.22, 0.80, t * 0.22), (0, 1.12, 0)), lambda t: 0.030 + 0 * t), 0.02)
    core = np.minimum(ellipsoid(p, (0, 0.72, 0), (0.11, 0.14, 0.11)), ellipsoid(q, (0.21, 0.02, 0.44), (0.06, 0.05, 0.06)))
    return np.minimum(f + 0.012 * noise(shape, 51, 4, 6), core), np.exp(-np.clip(core, 0, 1) / 0.012)


def wagon(p, shape):
    """One car of the train of names: a chest of ribs on two pairs of discs, a light behind the bars."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    q = np.stack([np.abs(x), y, np.abs(z)], -1)
    box = lambda c, h, r: np.linalg.norm(np.maximum(np.abs(p - np.array(c)) - np.array(h) + r, 0), axis=-1) + np.minimum(np.max(np.abs(p - np.array(c)) - np.array(h) + r, -1), 0) - r
    f = np.minimum(box((0, -0.42, 0), (1.02, 0.07, 0.36), 0.03), box((0, 0.56, 0), (0.96, 0.05, 0.30), 0.03))
    f = smin(f, tube(p, bezier((-1.05, 0.62, 0), (0, 0.80, 0), (1.05, 0.62, 0)), lambda t: 0.05 + 0.02 * np.abs(np.sin(t * 34))), 0.04)
    for c in (0.0, 0.24, 0.48, 0.72, 0.94):
        f = smin(f, tube(q, bezier((c, 0.62, 0.04), (c * 1.02, 0.56, 0.52), (c * 1.02, -0.10, 0.46), (c, -0.42, 0.34)), lambda t: 0.040 + 0.018 * np.abs(2 * t - 1)), 0.03)
    for c in (0.52,):
        r = np.hypot(q[..., 0] - c, y + 0.66)
        wheel = np.maximum(np.abs(r - 0.20) - 0.045, np.abs(q[..., 2] - 0.32) - 0.045) * 0.8
        f = smin(f, np.minimum(wheel, np.maximum(r - 0.07, np.abs(z) - 0.40)), 0.02)
    f = smin(f, blade(q, bezier((0.98, -0.36, 0), (1.14, -0.38, 0), (1.24, -0.22, 0)), lambda t: 0.055, 0.8), 0.03)
    f = smin(f, blade(q, bezier((0.86, 0.60, 0.10), (1.02, 0.86, 0.12), (0.92, 1.10, 0.02)), taper(0.055), 0.7), 0.03)
    core = box((0, 0.02, 0), (0.80, 0.26, 0.13), 0.08) + 0.06 * noise(shape, 52, 3, 6)
    return np.minimum(f + 0.007 * noise(shape, 53, 4, 7), core), np.exp(-np.clip(core, 0, 1) / 0.012)


def mistress(p, shape):
    """A schoolmistress. From behind, a bun and a shawl; on the other side, a face with nothing in it but two eyes."""
    q = mirror(p)
    y = p[..., 1]
    r = np.hypot(p[..., 0], p[..., 2] * 1.25)
    a = np.arctan2(p[..., 0], p[..., 2])
    out = np.interp(y, (-1.60, -1.30, -0.60, -0.10, 0.25, 0.48), (0.70, 0.62, 0.40, 0.25, 0.34, 0.12))
    f = np.maximum((r - out - 0.035 * np.cos(a * 11) * np.clip(-y * 0.8, 0, 1)) * 0.75, np.maximum(-(y + 1.58), y - 0.46))
    f = smin(f, tube(p, bezier((0, 0.40, 0), (0, 0.55, 0), (0, 0.66, 0)), lambda t: 0.085 + 0 * t), 0.05)
    face = ellipsoid(p, (0, 0.90, 0), (0.235, 0.31, 0.25))
    face = smax(face, -ellipsoid(q, (0.095, 0.93, -0.255), (0.070, 0.045, 0.12)), 0.012)
    face = smax(face, -ellipsoid(p, (0, 0.735, -0.25), (0.085, 0.012, 0.10)), 0.006)
    f = smin(f, face, 0.04)
    hair = smin(ellipsoid(p, (0, 0.98, 0.075), (0.265, 0.27, 0.235)), ellipsoid(p, (0, 1.24, 0.16), (0.155, 0.135, 0.145)), 0.05)
    hair = hair + 0.012 * np.sin(p[..., 0] * 60 + y * 20)
    f = smin(f, hair, 0.015)
    f = smin(f, blade(p, bezier((-0.26, 1.36, 0.22), (0, 1.24, 0.17), (0.30, 1.10, 0.10)), taper(0.028, 0.02), 0.9), 0.01)
    f = smin(f, tube(q, bezier((0.27, 0.30, 0), (0.52, -0.05, 0.02), (0.40, -0.42, -0.24)), lambda t: 0.085 - 0.03 * t), 0.05)
    f = smin(f, blade(p, bezier((0.38, -0.42, -0.24), (0.62, 0.20, -0.30), (0.86, 0.90, -0.34)), lambda t: 0.050, 0.35), 0.01)
    core = ellipsoid(q, (0.095, 0.93, -0.205), (0.040, 0.028, 0.03))
    return np.minimum(f + 0.006 * noise(shape, 54, 4, 8), core), np.exp(-np.clip(core, 0, 1) / 0.01)


def quill(p, shape):
    """A pen that draws the scenery: a torn feather, a split nib, a drop of light at its tip."""
    x, y = p[..., 0], p[..., 1]
    spine = bezier((0, -0.95, 0), (0.05, -0.1, 0.05), (0.02, 0.8, 0.02), (0.42, 1.75, -0.12))
    f = tube(p, spine, lambda t: 0.055 - 0.040 * t)
    for side in (1, -1):
        for i in range(15):
            t = 0.26 + i * 0.047
            c = spine[int(t * 159)]
            long = (0.62 if side > 0 else 0.50) * np.sin(np.pi * min(1, (t - 0.18) / 0.86)) ** 0.6 * (0.45 if i in (4, 10) else 1)
            tip = c + np.array((side * long, 0.34 * long + 0.10, -0.05))
            f = smin(f, blade(p, bezier(c, c + np.array((side * long * 0.6, 0.05, 0.03)), tip), taper(0.052, power=0.7), 0.35), 0.018)
    nib = blade(p, bezier((0, -0.86, 0.02), (0, -1.20, 0.05), (0, -1.72, 0)), lambda t: 0.135 * np.sin(np.pi * np.clip(0.18 + 0.80 * t, 0, 1)) + 0.004, 0.45)
    nib = smax(nib, -tube(p, bezier((0, -1.16, 0.2), (0, -1.40, 0.2), (0, -1.74, 0.2)), lambda t: 0.012 + 0.19 * 0 * t), 0.004)
    nib = smax(nib, -ellipsoid(p, (0, -1.14, 0), (0.035, 0.045, 0.3)), 0.008)
    f = smin(f, nib, 0.03)
    core = ellipsoid(p, (0, -1.76, 0), (0.050, 0.085, 0.050))
    return np.minimum(f + 0.004 * noise(shape, 55, 4, 8), core), np.exp(-np.clip(core, 0, 1) / 0.012)


def soul(p, shape):
    """Someone held in the air, folded around their knees. Bright inside: this one must be caught, not cut."""
    q = mirror(p)
    f = ellipsoid(p, (0, 0.62, 0.10), (0.20, 0.25, 0.22))
    f = smin(f, tube(p, bezier((0, 0.45, -0.02), (0, 0.10, -0.32), (0, -0.42, -0.10)), lambda t: 0.17 + 0.05 * np.sin(np.pi * t)), 0.10)
    f = smin(f, tube(q, bezier((0.13, -0.38, -0.05), (0.20, -0.02, 0.48), (0.19, 0.16, 0.34)), lambda t: 0.115 - 0.02 * t), 0.05)
    f = smin(f, tube(q, bezier((0.19, 0.16, 0.36), (0.20, -0.20, 0.44), (0.17, -0.56, 0.24)), lambda t: 0.085 - 0.02 * t), 0.03)
    f = smin(f, tube(q, bezier((0.22, 0.32, -0.05), (0.42, 0.00, 0.20), (0.06, 0.00, 0.50)), lambda t: 0.068 - 0.015 * t), 0.03)
    return f + 0.006 * noise(shape, 45, 3, 6), np.ones(shape) * 0.8


def sting(p, shape):
    """The dart of Antares: a swollen bulb, a hook, two smaller ones that hold the wound open."""
    f = ellipsoid(p, (0, -0.55, 0), (0.34, 0.46, 0.30))
    ridge = np.abs((p[..., 1] * 9) % 1 - 0.5)
    f = f + 0.020 * smin(ridge, np.full(shape, 0.3), 0.1) * (p[..., 1] < -0.2)
    f = smin(f, blade(p, bezier((0, -0.20, 0), (0.10, 0.45, 0.22), (0.02, 1.10, 0.12), (-0.22, 1.55, -0.18)), taper(0.22, power=0.7), 0.8), 0.10)
    f = smin(f, blade(mirror(p), bezier((0.16, -0.20, 0), (0.46, 0.15, 0.05), (0.40, 0.62, 0.02)), taper(0.085), 0.7), 0.05)
    f = smin(f, tube(p, bezier((0, -0.9, 0), (0, -1.15, 0), (0, -1.35, 0)), lambda t: 0.13 + 0.05 * np.abs(2 * t - 1)), 0.05)
    slit = ellipsoid(p, (0, -0.52, 0.27), (0.045, 0.24, 0.05))
    f = smax(f, -ellipsoid(p, (0, -0.52, 0.32), (0.075, 0.28, 0.10)), 0.015)
    return np.minimum(f + 0.006 * noise(shape, 46, 4, 7), slit), np.exp(-np.clip(slit, 0, 1) / 0.01)


def vertebra(p, shape):
    """One link of a tail: a drum of bone, a spur on each side, a crest."""
    q = mirror(p)
    r = np.hypot(p[..., 0], p[..., 2])
    f = np.maximum(r - 0.25 - 0.07 * np.abs(p[..., 1] / 0.30) ** 2, np.abs(p[..., 1]) - 0.30) * 0.8
    f = smin(f, blade(q, bezier((0.18, 0.05, 0), (0.50, 0.12, 0.02), (0.66, -0.22, -0.02)), taper(0.10), 0.6), 0.05)
    f = smin(f, blade(p, bezier((0, 0.05, 0.18), (0, 0.10, 0.42), (0, -0.20, 0.52)), taper(0.085), 0.8), 0.04)
    f = smax(f, -np.hypot(r - 0.29, p[..., 1]) + 0.045, 0.02)
    return f + 0.006 * noise(shape, 47, 4, 6), np.zeros(shape)


# --- Faces. The same skull for all, then what a life made of it.


def head(p, shape, wide=1.0, jaw=1.0, chin=0.0, cheek=1.0, nose=(1.0, 0.0), brow=1.0, lip=1.0, age=0.0, lid=0.0, tense=0.0, sunk=0.0):
    """A bust, looking ahead. Returns the skin, the eyes and the half space used for symmetric details."""
    q = mirror(p) / np.array((wide, 1, 1))
    y = p[..., 1]
    f = ellipsoid(q, (0, 0.30, -0.12), (0.555, 0.60, 0.66))
    f = smin(f, ellipsoid(q, (0, 0.10, 0.10), (0.47, 0.55, 0.47)), 0.10)
    # Jaw: a line from the ear to the chin, filled in.
    f = smin(f, tube(q, bezier((0.445 * jaw, -0.02, -0.10), (0.43 * jaw, -0.50, 0.06), (0.09, -0.68 - chin, 0.42)), lambda t: 0.105 - 0.015 * t), 0.16)
    f = smin(f, ellipsoid(q, (0, -0.36, 0.20), (0.30 * jaw, 0.34, 0.32)), 0.12)
    f = smin(f, ellipsoid(q, (0, -0.665 - chin, 0.470), (0.115, 0.085, 0.085)), 0.07)
    f = smin(f, ellipsoid(q, (0.325, -0.085, 0.330), (0.120, 0.075, 0.110)), 0.09 / cheek)
    f = smax(f, -ellipsoid(q, (0.42, -0.40, 0.42), (0.135, 0.22, 0.14)), 0.12)
    # Brow, sockets, then the nose between them.
    f = smin(f, blade(q, bezier((0.06, 0.135 - 0.03 * tense, 0.530), (0.22, 0.215, 0.530), (0.43, 0.115, 0.330)), lambda t: 0.048 * brow, 1.0), 0.06)
    f = smax(f, -ellipsoid(q, (0.215, 0.030, 0.575), (0.150, 0.085, 0.135 + 0.03 * sunk)), 0.055)
    n, hook = nose
    f = smin(f, blade(p, bezier((0, 0.115, 0.520), (0, 0.00 + hook, 0.600 * n + 0.02), (0, -0.215, 0.725 * n)), lambda t: 0.036 + 0.026 * t, 1.0), 0.045)
    f = smin(f, ellipsoid(q, (0, -0.235, 0.690 * n), (0.056, 0.048, 0.056)), 0.03)
    f = smin(f, ellipsoid(q, (0.072, -0.250, 0.615), (0.042, 0.036, 0.056)), 0.022)
    f = smax(f, -ellipsoid(q, (0.045, -0.290, 0.635), (0.022, 0.018, 0.034)), 0.010)
    f = smax(f, -blade(p, bezier((0, -0.310, 0.640), (0, -0.35, 0.620), (0, -0.385, 0.615)), lambda t: 0.012, 1.0), 0.02)
    # Mouth.
    f = smin(f, ellipsoid(q, (0, -0.430, 0.480), (0.170, 0.115, 0.125)), 0.05)
    f = smin(f, blade(q, bezier((0, -0.402, 0.618), (0.075, -0.385, 0.600), (0.165, -0.440, 0.500)), lambda t: 0.024 * lip * (1 - 0.6 * t) + 0.003, 1.0), 0.012)
    f = smin(f, blade(q, bezier((0, -0.468, 0.606), (0.070, -0.478, 0.590), (0.150, -0.446, 0.505)), lambda t: 0.030 * lip * (1 - 0.6 * t) + 0.003, 1.0), 0.012)
    f = smax(f, -blade(q, bezier((0, -0.434, 0.645), (0.085, -0.428, 0.610), (0.185, -0.452, 0.500)), lambda t: 0.0105, 1.6), 0.005)
    # Eyes: a ball, two lids, the iris is a hole with a glint left in it.
    c = np.array((0.215, 0.018, 0.405))
    ball = np.linalg.norm(q - c, axis=-1) - 0.128
    shell = np.linalg.norm(q - c, axis=-1) - 0.147
    up = shell + 0
    slant = (q[..., 0] - 0.215) * (0.10 + 0.16 * tense)
    top = 0.052 - lid - 1.5 * (q[..., 0] - 0.205) ** 2 + slant
    low = -0.036 + 0.020 * lid + 1.0 * (q[..., 0] - 0.225) ** 2 + slant * 0.6
    opening = np.maximum(q[..., 1] - 0.018 - top, low - (q[..., 1] - 0.018))
    f = smin(f, smax(up, -opening, 0.006), 0.022)
    crease = np.maximum(np.abs(shell - 0.004) - 0.010, np.abs(q[..., 1] - 0.018 - top - 0.034) - 0.0065)
    f = smax(f, -crease, 0.005)
    iris = np.hypot(q[..., 0] - 0.212, y - 0.022)
    ball = np.maximum(ball, -np.maximum(np.maximum(iris - 0.050, -(q[..., 2] - 0.42)), -(iris - 0.018) * 0 - 1))
    ear = smax(ellipsoid(q, (0.545, 0.02, -0.12), (0.055, 0.165, 0.115)), -ellipsoid(q, (0.600, 0.03, -0.085), (0.035, 0.105, 0.070)), 0.02)
    f = smin(f, ear, 0.02)
    f = smin(f, tube(p, bezier((0, -0.35, -0.16), (0, -0.85, -0.16), (0, -1.35, -0.22)), lambda t: 0.300 - 0.03 * np.sin(np.pi * t)), 0.09)
    f = smin(f, tube(q, bezier((0.40, -0.30, -0.18), (0.24, -0.80, 0.04), (0.05, -1.16, 0.12)), lambda t: 0.055), 0.07)
    if age:
        for (a, b, c2, w) in (((0.115, -0.255, 0.600), (0.200, -0.36, 0.555), (0.215, -0.500, 0.470), 0.013), ((0.09, 0.335, 0.560), (0.2, 0.350, 0.530), (0.34, 0.325, 0.430), 0.010), ((0.08, 0.410, 0.545), (0.2, 0.425, 0.510), (0.32, 0.400, 0.420), 0.009), ((0.12, -0.085, 0.545), (0.22, -0.125, 0.535), (0.33, -0.075, 0.455), 0.010), ((0.36, 0.02, 0.40), (0.42, 0.00, 0.33), (0.46, -0.03, 0.26), 0.008)):
            f = smax(f, -tube(q, bezier(a, b, c2), lambda t: w * age), 0.012)
    return f, ball, q


def locks(p, list_, blend=0.03, flat=0.45):
    """Hair, one lock per curve: (points, width)."""
    out = None
    for points, w in list_:
        one = blade(p, bezier(*points), taper(w, power=0.55, start=0.06), flat)
        out = one if out is None else smin(out, one, blend)
    return out


def bust(p, f, eyes, extra, seed, shape):
    """Skin, hair and clothes together. Only the eyes are marked as glowing: the drawing whitens them."""
    f = np.minimum(f + 0.0025 * noise(shape, seed, 4, 9), eyes)
    for e in extra:
        f = np.minimum(f, e)
    q = mirror(p)
    near = np.exp(-np.clip(eyes, 0, 1) / 0.006) * (np.hypot(q[..., 0] - 0.206, p[..., 1] - 0.022) > 0.052)
    for e in extra:
        near = np.where(e < eyes, 0, near)
    return f, near


def collar(p, high=0.0, open_=0.10):
    """A heavy coat: shoulders, two lapels standing around the neck."""
    q = mirror(p)
    coat = ellipsoid(p, (0, -1.62, -0.20), (1.02, 0.56, 0.52))
    coat = smax(coat, -ellipsoid(p, (0, -1.02, -0.02), (0.34, 0.42, 0.36)), 0.03)
    lapel = blade(q, bezier((0.06 + open_, -1.62, 0.36), (0.40, -1.25, 0.32), (0.46, -0.82 + high, 0.02), (0.30, -0.70 + high, -0.42)), lambda t: 0.165 * np.sin(np.pi * np.clip(0.12 + 0.86 * t, 0, 1)) ** 0.6 + 0.01, 0.30)
    seam = tube(q, bezier((0.62, -1.18, 0.10), (0.66, -1.40, 0.24), (0.58, -1.70, 0.30)), lambda t: 0.013)
    return smax(smin(coat, lapel, 0.02), -seam, 0.008)


def ilan(p, shape):
    f, eyes, q = head(p, shape, jaw=1.04, nose=(1.02, 0.012), brow=1.10, tense=0.9, lid=0.012, sunk=0.8, age=0.55)
    L = []
    rng = np.random.default_rng(4)
    # Hair pushed back by hand from a side parting: long flat strands, uneven ends, a few that fell on the brow.
    for side, n in ((1, 17), (-1, 12)):
        for i in range(n):
            k = i / (n - 1)
            z = 0.36 - 0.86 * k
            out = side * (0.60 + rng.uniform(-0.01, 0.05))
            L.append((((-0.17, 0.90 - 0.10 * k * k, z), (side * 0.30, 1.10 - 0.16 * k + rng.uniform(-0.03, 0.05), z - 0.02), (out, 0.74, z - 0.10), (out + side * rng.uniform(-0.04, 0.05), 0.30 + rng.uniform(-0.14, 0.08), z - 0.22 - 0.1 * (1 - k))), 0.066))
    for x, drop, lean in ((-0.36, 0.30, -0.06), (-0.27, 0.12, -0.02), (-0.10, 0.10, 0.10), (0.02, 0.33, 0.16), (0.10, 0.18, 0.20), (0.22, 0.08, 0.20), (0.34, 0.25, 0.12)):
        L.append((((-0.17 + 0.25 * x, 0.90, 0.30), (x * 0.9, 0.96, 0.60), (x + lean * 0.6, 0.70, 0.63 - abs(x) * 0.35), (x + lean, 0.62 - drop, 0.57 - abs(x + lean) * 0.48)), 0.052))
    for i in range(9):
        x = -0.40 + 0.10 * i
        L.append((((x, 0.62, -0.62), (x * 1.05, 0.20, -0.80), (x * 0.9, -0.22 + rng.uniform(-0.08, 0.05), -0.62)), 0.075))
    cap = ellipsoid(p, (0, 0.37, -0.17), (0.565, 0.560, 0.635))
    cap = np.maximum(cap, -(p[..., 1] - 0.42 + 0.50 * np.clip(-p[..., 2], -0.5, 1)))
    hair = smin(cap, locks(p, L, 0.012, 0.36), 0.015)
    # Stubble-free, tired, a scar that opens the right brow where Algol came in.
    f = smax(f, -tube(p, bezier((0.27, 0.36, 0.52), (0.235, 0.18, 0.60), (0.30, -0.16, 0.50)), lambda t: 0.012), 0.006)
    return bust(p, f, eyes, [hair, collar(p, 0.06)], 51, shape)


def nova(p, shape):
    f, eyes, q = head(p, shape, wide=0.95, jaw=0.93, chin=-0.02, nose=(0.99, 0.008), brow=0.85, lip=1.12, tense=0.8, lid=0.016, sunk=0.5)
    L = []
    rng = np.random.default_rng(9)
    # Cropped on one side, long on the other: she cut it herself.
    for i in range(26):
        k = i / 25
        L.append((((0.04 - 0.10 * k, 0.86 - 0.05 * k, 0.26 - 0.75 * k), (-0.62, 0.66, 0.34 - 0.80 * k), (-0.70 + rng.uniform(-0.04, 0.03), -0.10, 0.26 - 0.62 * k), (-0.56 + rng.uniform(-0.08, 0.10), -0.95 + rng.uniform(-0.15, 0.2), 0.20 - 0.45 * k)), 0.090))
    for i in range(16):
        k = i / 15
        L.append((((0.04, 0.87 - 0.05 * k, 0.26 - 0.70 * k), (0.34, 0.90, 0.24 - 0.72 * k), (0.56, 0.56 + rng.uniform(-0.04, 0.05), 0.16 - 0.60 * k)), 0.070))
    L.append((((-0.02, 0.86, 0.26), (-0.30, 0.78, 0.62), (-0.44, 0.30, 0.52), (-0.42, -0.30, 0.46)), 0.075))
    L.append((((0.0, 0.85, 0.28), (-0.16, 0.74, 0.62), (-0.33, 0.44, 0.58), (-0.36, 0.05, 0.53)), 0.060))
    cap = ellipsoid(p, (0, 0.36, -0.17), (0.560, 0.555, 0.630))
    cap = np.maximum(cap, -(p[..., 1] - 0.42 + 0.42 * np.clip(-p[..., 2], -0.5, 1)))
    f = smax(f, -np.minimum.reduce([tube(p, bezier((0.30, y, 0.36), (0.42, y - 0.03, 0.26), (0.50, y - 0.02, 0.10)), lambda t: 0.010) for y in (-0.22, -0.28, -0.34)]), 0.005)
    return bust(p, f, eyes, [smin(cap, locks(p, L), 0.02), collar(p, 0.16, 0.02)], 52, shape)


def suri(p, shape):
    f, eyes, q = head(p, shape, wide=0.97, jaw=0.95, nose=(0.94, -0.004), brow=0.75, lip=1.45, lid=0.004, cheek=1.35)
    f = smin(f, ellipsoid(mirror(p), (0.080, -0.248, 0.600), (0.052, 0.040, 0.056)), 0.02)
    # Braids drawn back, tied high.
    L = []
    for i in range(13):
        a = (i - 6) / 6 * 1.35
        c = bezier((np.sin(a) * 0.50, 0.56 - 0.16 * a * a + 0.12, 0.40 * np.cos(a) - 0.02), (np.sin(a) * 0.44, 0.98 - 0.20 * abs(a), 0.05), (0.02 * a, 0.88, -0.52))
        d, k = cKDTree(c).query(p, workers=1)
        t = k / 159
        L.append(d - 0.050 - 0.014 * np.sin(t * 58 + i))
    cap = ellipsoid(p, (0, 0.33, -0.16), (0.550, 0.560, 0.620))
    cap = np.maximum(cap, -(p[..., 1] - 0.30 + 0.35 * np.clip(-p[..., 2], -0.7, 1)))
    hair = np.minimum.reduce([cap + 0.01] + L)
    knot = np.linalg.norm((p - np.array((0, 0.98, -0.62))) / np.array((1, 0.9, 1)), axis=-1) - 0.24 - 0.022 * np.sin(np.arctan2(p[..., 1] - 0.98, p[..., 0]) * 7 + p[..., 2] * 16)
    ring = np.hypot(np.hypot(mirror(p)[..., 0] - 0.565, p[..., 1] + 0.235) - 0.070, p[..., 2] + 0.09) - 0.013
    return bust(p, f, eyes, [np.minimum(hair, knot), ring, collar(p, -0.04, 0.16)], 53, shape)


def dorn(p, shape):
    f, eyes, q = head(p, shape, wide=0.96, jaw=0.98, chin=0.015, nose=(1.05, 0.024), brow=0.80, lip=0.62, age=1.25, lid=0.020, sunk=1.0, cheek=1.5)
    L = []
    for i in range(30):
        k = i / 29
        for s in (1, -1):
            L.append((((s * 0.10, 0.90 - 0.06 * k, 0.20 - 0.70 * k), (s * 0.52, 0.80, 0.26 - 0.70 * k), (s * 0.60, 0.25 - 0.1 * k, 0.02 - 0.45 * k), (s * 0.24, -0.06, -0.72)), 0.060))
    cap = ellipsoid(p, (0, 0.36, -0.17), (0.575, 0.560, 0.640))
    cap = np.maximum(cap, -(p[..., 1] - 0.44 + 0.62 * np.clip(-p[..., 2], -0.5, 1)))
    hair = smin(cap, locks(p, L[:60], 0.02), 0.02)
    bun = ellipsoid(p, (0, 0.05, -0.82), (0.26, 0.24, 0.18))
    # Narrow glasses, low on the nose.
    q = mirror(p)
    glass = np.hypot(np.maximum(np.abs(q[..., 0] - 0.215) - 0.075, 0), np.maximum(np.abs(p[..., 1] + 0.070) - 0.018, 0)) - 0.058
    frame = np.hypot(glass, p[..., 2] - 0.640 + 0.55 * np.clip(q[..., 0] - 0.12, 0, 1) ** 1.5) - 0.0125
    bridge = tube(q, bezier((0, -0.050, 0.690), (0.05, -0.040, 0.670), (0.09, -0.060, 0.645)), lambda t: 0.012)
    arm = tube(q, bezier((0.345, -0.055, 0.575), (0.50, 0.00, 0.20), (0.555, 0.06, -0.10)), lambda t: 0.011)
    return bust(p, f, eyes, [smin(hair, bun, 0.03), np.minimum(np.minimum(frame, bridge), arm), collar(p, 0.20, 0.0)], 54, shape)


#: name: (function, half size of the box, step of the grid, triangles kept)
MODELS = {
    "hull": (hull, (1.45, 2.30, 0.55), 0.0150, 15000),
    "scythe": (scythe, (2.3, 2.1, 0.55), 0.020, 6000),
    "horn": (horn, (0.9, 2.05, 0.4), 0.018, 2600),
    "mask": (mask, (1.0, 1.3, 0.80), 0.0140, 13000),
    "horned": (horned, (1.75, 1.95, 0.65), 0.0195, 9000),
    "pilgrim": (pilgrim, (1.55, 2.05, 0.95), 0.021, 10500),
    "palm": (palm, (1.15, 2.45, 0.45), 0.021, 6500),
    "phalanx": (phalanx, (0.35, 1.3, 0.35), 0.017, 1600),
    "claw": (claw, (0.4, 1.6, 0.6), 0.019, 1800),
    "shard": (shard, (1.1, 1.1, 1.1), 0.04, 420),
    "lantern": (lantern, (0.95, 1.85, 0.95), 0.0190, 9000),
    "bell": (bell, (1.15, 1.45, 1.15), 0.0200, 9000),
    "weaver": (weaver, (1.55, 1.85, 0.60), 0.0180, 9000),
    "buoy": (buoy, (1.20, 1.30, 1.20), 0.0210, 6500),
    "wagon": (wagon, (1.35, 1.15, 0.62), 0.0190, 7000),
    "mistress": (mistress, (1.00, 1.65, 0.75), 0.0190, 8000),
    "quill": (quill, (0.80, 1.90, 0.32), 0.0150, 6500),
    "soul": (soul, (0.60, 1.05, 0.75), 0.0190, 2600),
    "sting": (sting, (0.70, 1.70, 0.60), 0.0190, 4000),
    "vertebra": (vertebra, (0.80, 0.45, 0.65), 0.0190, 2200),
    "ilan": (ilan, (1.12, 1.62, 1.05), 0.0150, 17000),
    "nova": (nova, (1.12, 1.62, 1.05), 0.0150, 17000),
    "suri": (suri, (1.12, 1.62, 1.05), 0.0150, 17000),
    "dorn": (dorn, (1.12, 1.62, 1.12), 0.0150, 17000),
}


def make(name):
    """Turns a field into triangles: vertices, normals, occlusion, glow, indices."""
    field, half, step, keep = MODELS[name]
    axes = [np.arange(-h, h + step, step, dtype=np.float32) for h in half]
    shape = tuple(len(a) for a in axes)
    p = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    f, glow = field(p, shape)
    f = f.astype(np.float32)
    v, tri, _, _ = marching_cubes(f, 0, spacing=(step,) * 3)
    v = v - np.array(half)
    v, tri = fast_simplification.simplify(v.astype(np.float32), tri.astype(np.int32), target_count=min(keep, len(tri) - 4), agg=4)
    at = lambda q, a: nd.map_coordinates(a, ((q + np.array(half)) / step).T, order=1, mode="nearest")
    smooth = nd.gaussian_filter(f, 0.8)
    n = np.stack([at(v, g) for g in np.gradient(smooth, step)], -1)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    ao = np.ones(len(v))
    for d, w in ((0.04, 0.55), (0.10, 0.45), (0.22, 0.35), (0.42, 0.22)):
        ao -= w * np.clip(1 - at(v + n * d, f) / d, 0, 1)
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    if np.einsum("ij,ij->i", np.cross(b - a, c - a), n[tri[:, 0]]).mean() < 0:
        tri = tri[:, ::-1]
    return name, v, n, np.clip(ao, 0, 1), np.clip(at(v, glow.astype(np.float32)), 0, 1), tri


def pack(made):
    """Header {name: [scale, first byte, vertices, triangles]} then 12 bytes per vertex and 16 bit indices."""
    head, body = {}, b""
    for name, v, n, ao, glow, tri in made:
        scale = float(np.abs(v).max())
        assert len(v) < 65536, name
        rec = np.zeros(len(v), dtype=[("p", "<i2", 3), ("a", "u1"), ("g", "u1"), ("n", "i1", 4)])
        rec["p"] = np.round(v / scale * 32767)
        rec["a"], rec["g"] = np.round(ao * 255), np.round(glow * 255)
        rec["n"][:, :3] = np.round(n * 127)
        data = rec.tobytes() + tri.astype("<u2").tobytes()
        head[name] = [round(scale, 5), len(body), len(v), len(tri)]
        body += data + b"\0" * (-len(data) % 4)
    text = json.dumps(head).encode()
    text += b" " * (-len(text) % 4)
    return struct.pack("<I", len(text)) + text + body


def unpack(data):
    """Reads a file back, to keep the models that are not sculpted again."""
    size = struct.unpack("<I", data[:4])[0]
    head, body = json.loads(data[4 : 4 + size]), data[4 + size :]
    for name, (scale, start, nv, nt) in head.items():
        rec = np.frombuffer(body, [("p", "<i2", 3), ("a", "u1"), ("g", "u1"), ("n", "i1", 4)], nv, start)
        tri = np.frombuffer(body, "<u2", nt * 3, start + nv * 12).reshape(-1, 3)
        yield name, rec["p"] / 32767 * scale, rec["n"][:, :3] / 127, rec["a"] / 255, rec["g"] / 255, tri


if __name__ == "__main__":
    target = OUT / "models.bin"
    wanted = sys.argv[1:] or list(MODELS)
    kept = {m[0]: m for m in unpack(target.read_bytes())} if target.exists() else {}
    with ProcessPoolExecutor(4) as pool:
        for m in pool.map(make, wanted):
            kept[m[0]] = m
            print(m[0], len(m[1]), "sommets", len(m[5]), "triangles")
    target.write_bytes(pack([kept[n] for n in MODELS if n in kept]))
    print(target, target.stat().st_size, "octets")
