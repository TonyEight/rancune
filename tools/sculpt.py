"""Sculpts the bone models of the game and writes them to src/models/models.bin.

Each model is a signed distance field (smooth unions of blades, ellipsoids and capsules) turned into
triangles, simplified, then stored with its normals, the light it hides from itself and the parts
that glow. The faces, their hair and their coats come from tools/people.py and tools/wardrobe.py.

    python3 tools/sculpt.py            every model
    python3 tools/sculpt.py mask bell  only these ones, the others are kept
    python3 tools/sculpt.py bell --draft   four times faster and coarser, to look for a shape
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
    "shard": (shard, (1.1, 1.1, 1.1), 0.04, 420),
}


def surface(f, half, step, keep, force=4):
    """Vertices and triangles of a field, brought down to a number of triangles. force: how far from the field it may go."""
    v, tri, _, _ = marching_cubes(f, 0, spacing=(step,) * 3)
    v = v - np.array(half)
    return fast_simplification.simplify(v.astype(np.float32), tri.astype(np.int32), target_count=max(4, min(keep, len(tri) - 4)), agg=force)


def hollow(v, n, at, f):
    """How open to the sky each vertex is, from the distance to the body along its normal."""
    ao = np.ones(len(v))
    for d, w in ((0.04, 0.55), (0.10, 0.45), (0.22, 0.35), (0.42, 0.22)):
        ao -= w * np.clip(1 - at(v + n * d, f) / d, 0, 1)
    return np.clip(ao, 0, 1)


def make(name):
    """Turns a field into triangles: vertices, normals, occlusion, glow, indices, and matter.

    The ships and the limbs of the stars are hard bodies: they are built in Blender, see tools/forge."""
    field, half, step, keep = MODELS[name]
    axes = [np.arange(-h, h + step, step, dtype=np.float32) for h in half]
    shape = tuple(len(a) for a in axes)
    p = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    at = lambda q, a: nd.map_coordinates(a, ((q + np.array(half)) / step).T, order=1, mode="nearest")
    made = field(p, shape)
    f, glow, *more = made
    f = f.astype(np.float32)
    v, tri = surface(f, half, step, keep)
    smooth = nd.gaussian_filter(f, 0.8)
    n = np.stack([at(v, g) for g in np.gradient(smooth, step)], -1)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    if np.einsum("ij,ij->i", np.cross(b - a, c - a), n[tri[:, 0]]).mean() < 0:
        tri = tri[:, ::-1]
    kind = np.clip(at(v, more[0].astype(np.float32)), -1, 1) if more else np.zeros(len(v))
    return name, v, n, hollow(v, n, at, f), np.clip(at(v, glow.astype(np.float32)), 0, 1), tri, kind


def pack(made):
    """Header {name: [scale, first byte, vertices, triangles]} then 12 bytes per vertex and 16 bit indices."""
    head, body = {}, b""
    for name, v, n, ao, glow, tri, kind in made:
        scale = float(np.abs(v).max())
        assert len(v) < 65536, name
        rec = np.zeros(len(v), dtype=[("p", "<i2", 3), ("a", "u1"), ("g", "u1"), ("n", "i1", 4)])
        rec["p"] = np.round(v / scale * 32767)
        rec["a"], rec["g"] = np.round(ao * 255), np.round(glow * 255)
        rec["n"][:, :3], rec["n"][:, 3] = np.round(n * 127), np.round(kind * 127)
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
        yield name, rec["p"] / 32767 * scale, rec["n"][:, :3] / 127, rec["a"] / 255, rec["g"] / 255, tri, rec["n"][:, 3] / 127


if __name__ == "__main__":
    target = OUT / "models.bin"
    wanted = [a for a in sys.argv[1:] if a != "--draft"] or list(MODELS)
    if "--draft" in sys.argv:
        for n in wanted:
            field, half, step, keep = MODELS[n]
            MODELS[n] = (field, half, step * 1.7, keep // 2)
    kept = {m[0]: m for m in unpack(target.read_bytes())} if target.exists() else {}
    with ProcessPoolExecutor(4) as pool:
        for m in pool.map(make, wanted):
            kept[m[0]] = m
            print(m[0], len(m[1]), "sommets", len(m[5]), "triangles")
    # The busts come from tools/wardrobe.py: they stay as they are, after the others.
    order = [*MODELS, *(n for n in kept if n not in MODELS)]
    target.write_bytes(pack([kept[n] for n in order if n in kept]))
    print(target, target.stat().st_size, "octets")
