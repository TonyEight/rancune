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
    q = mirror(p)
    keel = blade(p, bezier((0, -1.0, 0), (0, 0.2, 0.10), (0, 2.1, 0)), lambda t: 0.27 * np.sin(np.pi * np.clip(t * 0.93 + 0.07, 0, 1) ** 0.62) ** 0.9 * (1 - t * 0.45) + 0.004, 0.62)
    spine = tube(p, bezier((0, -0.95, 0.10), (0, 0.1, 0.27), (0, 1.75, 0.03)), lambda t: 0.045 * (1 + 0.6 * np.maximum(0, np.sin(t * 70))) * (1 - t * 0.8))
    f = smin(keel, spine, 0.05)
    for y, l, d, w in ((0.34, 0.92, 0.62, 0.115), (0.0, 1.12, 0.80, 0.125), (-0.36, 0.98, 0.98, 0.11)):
        f = smin(f, blade(q, bezier((0.10, y, 0.03), (0.10 + l * 0.62, y + 0.28, 0.20), (0.12 + l, y - d * 0.28, 0.04), (0.02 + l * 0.98, y - d, -0.10)), taper(w, power=0.75), 0.42), 0.05)
    slit = ellipsoid(p, (0, 0.12, 0.24), (0.062, 0.30, 0.12))
    f = smax(f, -slit, 0.025)
    core = ellipsoid(p, (0, 0.12, 0.15), (0.05, 0.27, 0.05))
    f = np.minimum(f, core)
    vents = np.minimum.reduce([ellipsoid(q, (0.14, y, 0.13), (0.10, 0.018, 0.10)) for y in (0.52, 0.62, 0.72, -0.5, -0.6)])
    f = smax(f, -vents, 0.015)
    return f + 0.012 * noise(shape, 3, 4, 10), np.exp(-np.clip(core, 0, 1) / 0.012)


def scythe(p, shape):
    f = blade(p, bezier((0, 0, 0), (0.75, 0.75, 0.22), (1.75, 0.35, 0.10), (1.62, -1.75, -0.25)), taper(0.24, power=0.7), 0.26, 0.05)
    inner = blade(p, bezier((0.05, -0.10, 0), (0.55, 0.30, 0.10), (1.10, -0.05, 0.0), (1.05, -0.95, -0.15)), taper(0.13, power=0.8), 0.3)
    f = smin(f, inner, 0.08)
    for t in (0.35, 0.5, 0.64, 0.77):
        c = bezier((0, 0, 0), (0.75, 0.75, 0.22), (1.75, 0.35, 0.10), (1.62, -1.75, -0.25))[int(t * 159)]
        f = smin(f, blade(p, bezier(tuple(c), tuple(c + [0.22, 0.12, 0]), tuple(c + [0.36, 0.42 - t * 0.5, -0.05])), taper(0.055), 0.5), 0.03)
    return f + 0.010 * noise(shape, 5, 4, 10), np.zeros(shape)


def horn(p, shape):
    f = blade(p, bezier((0, 0, 0), (0.45, 0.35, 0.10), (0.62, 1.10, 0.12), (0.18, 1.85, -0.05)), taper(0.15, power=0.8), 0.55, 0.10)
    return f + 0.008 * noise(shape, 6, 3, 10), np.zeros(shape)


def mask(p, shape):
    q = mirror(p)
    y = p[..., 1]
    w = np.interp(y, (-1.25, -0.9, -0.4, 0.1, 0.55, 0.95), (0.62, 0.72, 0.86, 1.0, 1.02, 1.0))
    s = p / np.stack([w, np.ones_like(w), np.ones_like(w)], -1)
    f = ellipsoid(s, (0, -0.05, -0.08), (0.74, 1.08, 0.50))
    f = smax(f, -ellipsoid(p, (0, -0.1, -0.62), (0.62, 0.95, 0.52)), 0.05)
    f = smin(f, blade(q, bezier((0.06, 0.20, 0.40), (0.34, 0.36, 0.44), (0.62, 0.22, 0.16)), lambda t: 0.075 * (1 - 0.5 * t), 0.8), 0.09)
    f = smin(f, blade(q, bezier((0.60, -0.10, 0.12), (0.46, -0.32, 0.34), (0.22, -0.42, 0.40)), lambda t: 0.09 * np.sin(np.pi * (0.15 + 0.8 * t)), 0.8), 0.10)
    socket = ellipsoid(q @ np.array([[0.94, -0.34, 0], [0.34, 0.94, 0], [0, 0, 1]]), (0.35, -0.03, 0.46), (0.23, 0.125, 0.30))
    f = smax(f, -socket, 0.035)
    f = smax(f, -ellipsoid(q, (0.055, -0.27, 0.46), (0.045, 0.13, 0.14)), 0.02)
    teeth = np.minimum.reduce([ellipsoid(q, (x, -0.72 - 0.02 * i, 0.40 - x * 0.25), (0.020, 0.24 - 0.035 * i, 0.16)) for i, x in enumerate((0.0, 0.095, 0.19, 0.285))])
    f = smax(f, -teeth, 0.015)
    cracks = tube(p, np.concatenate([bezier((0.05, 1.05, 0.10), (0.16, 0.80, 0.34), (0.02, 0.62, 0.42)), bezier((0.02, 0.62, 0.42), (0.24, 0.50, 0.42), (0.20, 0.30, 0.42))]), lambda t: 0.022)
    f = smax(f, -cracks, 0.015)
    f = smax(f, -(np.linalg.norm(p - np.array((-0.62, 0.72, 0.1)), axis=-1) - 0.20 - 0.10 * noise(shape, 21, 2, 6)), 0.02)
    eye = np.linalg.norm(q - np.array((0.33, 0.06, 0.20)), axis=-1) - 0.062
    return np.minimum(f + 0.030 * noise(shape, 11, 5, 5), eye), np.exp(-np.clip(eye, 0, 1) / 0.01)


def horned(p, shape):
    q = mirror(p)
    f = ellipsoid(p, (0, 0.05, 0), (0.42, 0.50, 0.36))
    f = smin(f, blade(p, bezier((0, 0.05, 0.05), (0, -0.7, 0.20), (0, -1.55, -0.02)), lambda t: 0.30 * (1 - t) ** 0.65 + 0.004, 0.75), 0.14)
    f = smin(f, blade(q, bezier((0.22, 0.25, 0), (1.10, 0.10, 0.05), (1.45, 0.95, 0.20), (0.78, 1.75, 0.30)), taper(0.20, power=0.7), 0.75, 0.16), 0.08)
    f = smin(f, blade(q, bezier((0.30, -0.05, 0.02), (0.72, -0.20, 0.05), (0.80, -0.55, 0.0)), taper(0.10), 0.6), 0.06)
    f = smin(f, blade(q, bezier((0.07, 0.10, 0.34), (0.26, 0.18, 0.36), (0.44, 0.10, 0.18)), lambda t: 0.055 + 0 * t, 0.8), 0.07)
    f = smax(f, -ellipsoid(q @ np.array([[0.90, 0.43, 0], [-0.43, 0.90, 0], [0, 0, 1]]), (0.235, 0.075, 0.36), (0.155, 0.085, 0.26)), 0.03)
    f = smax(f, -ellipsoid(q, (0.075, -0.78, 0.22), (0.035, 0.22, 0.12)), 0.02)
    f = smax(f, -np.minimum.reduce([ellipsoid(q, (0.23 - 0.03 * i, -0.45 - 0.17 * i, 0.10), (0.10, 0.018, 0.16)) for i in range(5)]), 0.012)
    eye = np.linalg.norm(q - np.array((0.235, -0.035, 0.18)), axis=-1) - 0.05
    return np.minimum(f + 0.022 * noise(shape, 13, 5, 5), eye), np.exp(-np.clip(eye, 0, 1) / 0.01)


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
    return np.minimum(f + 0.016 * noise(shape, 17, 4, 7), glow), np.exp(-np.clip(glow, 0, 1) / 0.01)


def palm(p, shape):
    f = ellipsoid(p, (0, -0.55, 0), (0.30, 0.34, 0.22))
    for i, x in enumerate((-0.62, -0.22, 0.20, 0.60)):
        f = smin(f, tube(p, bezier((x * 0.35, -0.45, 0), (x * 0.75, 0.10, 0.10), (x, 0.72 - abs(x) * 0.25, 0)), lambda t: 0.085 + 0.07 * np.abs(2 * t - 1) ** 3), 0.07)
    f = smin(f, tube(p, bezier((-0.15, -0.45, 0), (-0.55, -0.35, 0.10), (-0.88, -0.10, 0.12)), lambda t: 0.09 + 0.06 * np.abs(2 * t - 1) ** 3), 0.07)
    f = smin(f, tube(p, bezier((-0.10, -0.75, 0), (-0.13, -1.4, 0.05), (-0.16, -2.2, 0)), lambda t: 0.12 + 0.07 * np.abs(2 * t - 1) ** 3), 0.05)
    f = smin(f, tube(p, bezier((0.14, -0.75, 0), (0.24, -1.4, -0.03), (0.17, -2.2, 0)), lambda t: 0.09 + 0.06 * np.abs(2 * t - 1) ** 3), 0.05)
    eye = ellipsoid(p, (0, -0.02, 0.10), (0.16, 0.16, 0.12))
    return np.minimum(f + 0.022 * noise(shape, 23, 4, 8), eye), np.exp(-np.clip(eye, 0, 1) / 0.01)


def phalanx(p, shape):
    f = tube(p, bezier((0, 0, 0), (0, 0.5, 0.03), (0, 1.0, 0)), lambda t: 0.095 + 0.085 * np.abs(2 * t - 1) ** 3.5)
    f = smax(f, -ellipsoid(p, (0, 0.98, 0.19), (0.05, 0.16, 0.06)), 0.03)
    return f + 0.025 * noise(shape, 29, 4, 6), np.zeros(shape)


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


#: name: (function, half size of the box, step of the grid, triangles kept)
MODELS = {
    "hull": (hull, (1.45, 2.25, 0.55), 0.0175, 11000),
    "scythe": (scythe, (2.3, 2.1, 0.55), 0.020, 6000),
    "horn": (horn, (0.9, 2.05, 0.4), 0.018, 2600),
    "mask": (mask, (1.0, 1.3, 0.75), 0.0165, 9500),
    "horned": (horned, (1.75, 1.95, 0.65), 0.0195, 9000),
    "pilgrim": (pilgrim, (1.55, 2.05, 0.95), 0.021, 10500),
    "palm": (palm, (1.15, 2.45, 0.45), 0.021, 6500),
    "phalanx": (phalanx, (0.35, 1.3, 0.35), 0.017, 1600),
    "claw": (claw, (0.4, 1.6, 0.6), 0.019, 1800),
    "shard": (shard, (1.1, 1.1, 1.1), 0.04, 420),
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
