"""Tools to sculpt a body very finely, paint it point by point, then engrave all of it on a light one.

A body is a list of parts. Each part has a fine mesh of some hundred thousand points, whose relief and colours are
numbers computed at each point, and a light mesh drawn by the game. Blender unfolds the light one, measures the light
hidden in the folds of the fine one, then lays colour, relief and light on one picture.
"""
import json
import math
import os
import sys
from functools import lru_cache

import bpy
import fast_simplification
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import people as folk  # noqa: E402

# ------------------------------------------------------------------ numbers


def vec(*k):
    return np.array(k, float)


def step(a, b, x):
    """From 0 to 1 when x goes from a to b, without a corner."""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, k):
    """Between two colours, or two numbers. k holds one number per point."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    if a.ndim or b.ndim:
        k = np.asarray(k)[..., None] if np.ndim(k) else k
    return a * (1 - k) + b * k


@lru_cache(None)
def _lattice(seed):
    return np.random.default_rng(seed).random((32, 32, 32)).astype(np.float32)


def fbm(p, scale, octaves=4, seed=0, rough=0.5):
    """Smooth random relief at any point, from 0 to 1. scale: grains per unit."""
    out, amp, total = 0.0, 1.0, 0.0
    for o in range(octaves):
        q = np.asarray(p) * scale * 2**o + 7.3 * o + seed * 3.17
        i = np.floor(q)
        t = q - i
        q = i + t * t * (3 - 2 * t)
        out = out + amp * nd.map_coordinates(_lattice(seed * 7 + o), q.reshape(-1, 3).T, order=1, mode="grid-wrap").reshape(q.shape[:-1])
        total += amp
        amp *= rough
    return np.clip((out / total - 0.5) * 1.6 + 0.5, 0, 1)


def cells(p, scale, seed=0, chaos=1.0):
    """Distance to the border between two cells, and a number for each cell."""
    lo, hi = p.min(0) * scale - 2, p.max(0) * scale + 2
    n = np.ceil(hi - lo).astype(int)
    rng = np.random.default_rng(seed)
    g = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing="ij"), -1).reshape(-1, 3)
    seeds = lo + g + 0.5 + (rng.random(g.shape) - 0.5) * chaos
    d, i = cKDTree(seeds).query(p * scale, k=2, workers=-1)
    return (d[:, 1] - d[:, 0]) / scale, rng.random(len(seeds))[i[:, 0]]


def bezier(*points, n=160):
    t = np.linspace(0, 1, n)[:, None]
    layers = [np.repeat(np.array(p, float)[None], n, 0) for p in points]
    while len(layers) > 1:
        layers = [a * (1 - t) + b * t for a, b in zip(layers, layers[1:])]
    return layers[0]


def spline(points, n=200):
    """A smooth curve that goes through all its points."""
    from scipy.interpolate import CubicSpline

    q = np.array(points, float)
    far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    return CubicSpline(far / far[-1], q)(np.linspace(0, 1, n))


# ------------------------------------------------------------------ fields: distance to a shape, negative inside


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def ball(p, at, r):
    q = (p - np.array(at, float)) / np.array(r, float) if np.ndim(r) else (p - np.array(at, float)) / r
    k = np.linalg.norm(q, axis=-1)
    if not np.ndim(r):
        return (k - 1) * r
    return k * (k - 1) / (np.linalg.norm(q / np.array(r, float), axis=-1) + 1e-6)


def rod(p, curve, radius):
    """A round bar along a curve. radius: a number, or its value from 0 to 1."""
    d, i = cKDTree(curve).query(p, workers=1)
    return d - (radius(i / (len(curve) - 1)) if callable(radius) else radius)


def blade(p, curve, width, flat=0.35, axis=2):
    """A flattened bar along a curve. flat: thickness for one of width, on the given axis."""
    s = np.ones(3)
    s[axis] = 1 / flat
    d, i = cKDTree(curve * s).query(p * s, workers=1)
    t = i / (len(curve) - 1)
    return (d - (width(t) if callable(width) else width)) * (0.45 + 0.55 * flat)


def brick(p, at, half, soft=0.02):
    q = np.abs(p - np.array(at, float)) - np.array(half, float) + soft
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - soft


def mirror(p):
    q = p.copy()
    q[..., 0] = np.abs(q[..., 0])
    return q


def turned(p, axis, a, at=(0, 0, 0)):
    """The point as seen by a shape turned by a, in radians, around at."""
    c, s = math.cos(a), math.sin(a)
    i, j = {"x": (1, 2), "y": (2, 0), "z": (0, 1)}[axis]
    q = p - np.array(at, float)
    o = q.copy()
    o[..., i], o[..., j] = q[..., i] * c + q[..., j] * s, -q[..., i] * s + q[..., j] * c
    return o + np.array(at, float)


def around(p, n, axis=1, turn=0.0):
    """Brings every slice of a wheel onto the first one, that looks at z. Returns the point and the number of the slice."""
    i, j = {1: (0, 2), 2: (0, 1), 0: (1, 2)}[axis]
    r, a = np.hypot(p[..., i], p[..., j]), np.arctan2(p[..., i], p[..., j]) - turn
    k = np.round(a / (2 * math.pi) * n)
    b = a - k * 2 * math.pi / n
    q = p.copy()
    q[..., i], q[..., j] = np.sin(b) * r, np.cos(b) * r
    return q, k % n


def taper(a, start=0.12, power=1.0, end=0.004):
    return lambda t: a * np.minimum(1, (t + 0.05) / start) ** 0.6 * np.clip(1 - t, 0, 1) ** power + end


# ------------------------------------------------------------------ meshes


def normals(v, tri):
    face = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    n = np.stack([np.bincount(tri.ravel(), np.repeat(face[:, k], 3), len(v)) for k in range(3)], 1)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def links(v, tri):
    """Mean of the neighbours, as a matrix."""
    e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
    e = np.concatenate([e, e[:, ::-1]])
    m = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v), len(v))).tocsr()
    m.data[:] = 1
    from scipy.sparse import diags

    return diags(1 / np.maximum(np.asarray(m.sum(1)).ravel(), 1)) @ m


#: How many of its triangles a part receives. A lamp has no relief to hide its corners: it needs more of them.
FINE, LAMP = 1.25, 2.4


class Part:
    """One piece of a body: a fine mesh with its colour, and how many triangles the game may spend on it."""

    def __init__(self, v, tri, colour=(0.5, 0.5, 0.5), shine=0.3, glow=0.0, keep=600, name="body", detail=1.0):
        self.v, self.tri = np.asarray(v, float), np.asarray(tri, np.int64)
        self.base = self.v
        self.colour = np.broadcast_to(np.asarray(colour, float), (len(self.v), 3)).copy()
        self.shine, self.glow, self.keep, self.name, self.detail = shine, glow, keep, name, detail
        self._links = None
        #: Light mesh drawn by hand, for what no simplification respects: a net, a grid.
        self.low = None

    @property
    def n(self):
        return normals(self.v, self.tri)

    def soft(self, a, times=1):
        """The same numbers, softened over the surface."""
        if self._links is None:
            self._links = links(self.v, self.tri)
        for _ in range(times):
            a = 0.5 * a + 0.5 * (self._links @ a)
        return a

    def curve(self, reach=4):
        """How much each point stands out: above zero on an edge, below zero in a hollow. About one on a sharp edge."""
        n, far = self.n, self.soft(self.v, reach)
        size = np.sqrt(np.mean(np.sum((self.v - far) ** 2, 1))) + 1e-9
        return np.clip(np.einsum("ij,ij->i", self.v - far, n) / size, -3, 3) / 2

    def carve(self, height):
        """Pushes each point along its normal. The light mesh keeps the shape it had before."""
        self.v = self.v + self.n * np.asarray(height)[:, None]
        return self

    def paint(self, colour, k=1.0):
        """Lays a colour, where k says so."""
        self.colour = mix(self.colour, colour, np.broadcast_to(np.asarray(k, float), len(self.v)))
        return self

    def shade(self, k):
        self.colour = self.colour * np.broadcast_to(np.asarray(k, float), len(self.v))[:, None]
        return self

    def move(self, way=(0, 0, 0), scale=1.0, turn=None):
        for k in ("v", "base"):
            p = getattr(self, k) * scale
            if turn is not None:
                p = p @ np.asarray(turn).T
            setattr(self, k, p + np.array(way, float))
        return self

    def twin(self):
        """The same piece on the other side."""
        o = Part(self.v * (-1, 1, 1), self.tri[:, ::-1], self.colour, self.shine, self.glow, self.keep, self.name, self.detail)
        o.base = self.base * (-1, 1, 1)
        return o


def solid(field, lo, hi, grain=0.01, soft=0, **more):
    """Skin of a field, between two corners of a box. grain: distance between two points."""
    axes = [np.arange(a - 2 * grain, b + 3 * grain, grain, dtype=np.float32) for a, b in zip(lo, hi)]
    # A box is cut in slices: a fine field would not fit in memory at once.
    f = np.concatenate([field(np.stack(np.meshgrid(s, *axes[1:], indexing="ij"), -1).astype(np.float64)).astype(np.float32) for s in np.array_split(axes[0], max(1, len(axes[0]) // 24))])
    if soft:
        f = nd.gaussian_filter(f, soft)
    v, tri, _, _ = marching_cubes(f, 0, spacing=(grain,) * 3, gradient_direction="descent")
    return Part(v + [a[0] for a in axes], tri, **more)


def lathe(profile, n=256, **more):
    """A turned piece: height and radius of its outline, from bottom to top."""
    q = np.array(profile, float)
    if len(q) < 200:
        far = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
        t = np.linspace(0, far[-1], 220)
        q = np.stack([np.interp(t, far, q[:, k]) for k in range(2)], 1)
    a = np.linspace(0, 2 * math.pi, n, endpoint=False)
    v = np.stack([q[:, None, 1] * np.sin(a), np.repeat(q[:, None, 0], n, 1), q[:, None, 1] * np.cos(a)], -1).reshape(-1, 3)
    i = np.arange((len(q) - 1) * n).reshape(-1, n)
    j = np.roll(i, -1, 1)
    tri = np.concatenate([np.stack([i, j, j + n], -1).reshape(-1, 3), np.stack([i, j + n, i + n], -1).reshape(-1, 3)])
    return Part(v, tri, **more)


# ------------------------------------------------------------------ people


@lru_cache(None)
def _body():
    """Points of MakeHuman, squares of the body alone, bones and weights."""
    points, faces, part = [], [], None
    for line in open(folk.DATA / "3dobjs" / "base.obj"):
        w = line.split()
        if not w:
            continue
        if w[0] == "v":
            points.append([float(x) for x in w[1:4]])
        elif w[0] == "g":
            part = w[1]
        elif w[0] == "f" and part == "body":
            faces.append([int(x.split("/")[0]) - 1 for x in w[1:]])
    rig = json.load(open(folk.DATA / "rigs" / "default.mhskel"))
    weights = json.load(open(folk.DATA / "rigs" / "default_weights.mhw"))["weights"]
    return np.array(points), np.array(faces), rig, weights


def spin(axis, degrees):
    a = np.array({"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}.get(axis, axis), float)
    a /= np.linalg.norm(a)
    t = math.radians(degrees)
    k = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + math.sin(t) * k + (1 - math.cos(t)) * k @ k


def human(who, pose=None, fine=2):
    """The body of someone, in a pose. pose: bone -> turns (axis, degrees), one after the other. Returns points, triangles, joints."""
    points, faces, rig, weights = _body()
    rest = folk.person(points, dict(dict(sex="male", age=30, origin={"caucasian": 1.0}, muscle=0, weight=0, shape={}), **who))
    at = {k: rest[j].mean(0) for k, j in rig["joints"].items()}
    turns = {}

    def place(bone):
        """Turn and shift of a bone, after the one that carries it."""
        if bone in turns:
            return turns[bone]
        b = rig["bones"][bone]
        r, t = place(b["parent"]) if b["parent"] else (np.eye(3), np.zeros(3))
        own = np.eye(3)
        for axis, a in (pose or {}).get(bone, ()):
            own = spin(axis, a) @ own
        c = at[b["head"]]
        turns[bone] = (r @ own, r @ (c - own @ c) + t)
        return turns[bone]

    out, total = np.zeros_like(rest), np.zeros(len(rest))
    for bone, pairs in weights.items():
        if bone not in rig["bones"]:
            continue
        r, t = place(bone)
        i, w = np.array([int(k) for k, _ in pairs]), np.array([k for _, k in pairs])
        out[i] += w[:, None] * (rest[i] @ r.T + t)
        total[i] += w
    out = np.where(total[:, None] > 1e-6, out / np.maximum(total, 1e-6)[:, None], rest)
    joints = {k: place(k)[0] @ at[b["head"]] + place(k)[1] for k, b in rig["bones"].items()}
    used, quads = np.unique(faces, return_inverse=True)
    v, tri = smoothed(out[used], quads.reshape(-1, 4), fine)
    return v, tri, joints


def relief(who, pose=None):
    """The depth of a face looked at from the front, as a function of x and y: one unit from the eyes to the chin."""
    from scipy.interpolate import RegularGridInterpolator

    v, tri, at = human(who, pose, 2)
    eye = (at["eye.L"] + at["eye.R"]) / 2
    v = (v - eye) / 1.15
    n = normals(v, tri)
    v = v[(np.abs(v[:, 0]) < 1.1) & (np.abs(v[:, 1] + 0.1) < 1.6) & (v[:, 2] > -0.6) & (n[:, 2] > 0)]
    k = np.linspace(-1.4, 1.4, 180)
    g = np.stack(np.meshgrid(k, k, indexing="ij"), -1)
    d, i = cKDTree(v[:, :2]).query(g, k=6)
    z = (v[i][..., 2] / (d + 1e-3) ** 2).sum(-1) / (1 / (d + 1e-3) ** 2).sum(-1)
    # Only what stands out of the round shape of the head is kept.
    z = nd.gaussian_filter(z - 0.85 * np.sqrt(np.clip(1.0 - g[..., 0] ** 2 * 0.6 - g[..., 1] ** 2 * 0.25, 0, 1)), 1.0)
    f = RegularGridInterpolator((k, k), z - np.median(z), bounds_error=False, fill_value=0)
    return lambda x, y: f(np.stack([x, y], -1))


def smoothed(v, faces, times):
    """A mesh subdivided by Blender, in triangles."""
    mesh = bpy.data.meshes.new("smooth")
    mesh.from_pydata(np.asarray(v).tolist(), [], np.asarray(faces).tolist())
    o = bpy.data.objects.new("smooth", mesh)
    bpy.context.scene.collection.objects.link(o)
    o.modifiers.new("smooth", "SUBSURF").levels = times
    done = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    p, tri = read(done)
    bpy.data.objects.remove(o)
    return p, tri


def read(mesh):
    mesh.calc_loop_triangles()
    v, tri = np.zeros(len(mesh.vertices) * 3), np.zeros(len(mesh.loop_triangles) * 3, int)
    mesh.vertices.foreach_get("co", v)
    mesh.loop_triangles.foreach_get("vertices", tri)
    return v.reshape(-1, 3), tri.reshape(-1, 3)


def cut(v, tri, keep):
    """Keeps the triangles whose three points are kept."""
    tri = tri[keep[tri].all(1)]
    used, tri = np.unique(tri, return_inverse=True)
    return v[used], tri.reshape(-1, 3)


def near(v, tri, thick=None):
    """The field of a mesh: distance to its skin, negative inside. Good near the skin, rough far from it."""
    n, tree = normals(v, tri), cKDTree(v)

    def field(p):
        q = np.asarray(p).reshape(-1, 3)
        d, i = tree.query(q, k=4, workers=-1)
        way = np.einsum("kij,kij->ki", q[:, None] - v[i], n[i]).mean(1)
        out = np.where(d[:, 0] < 0.05, way, np.sign(way) * d[:, 0])
        return out.reshape(np.asarray(p).shape[:-1])

    return field


# ------------------------------------------------------------------ from the fine mesh to the light one


def _object(name, v, tri):
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(v))
    mesh.vertices.foreach_set("co", np.asarray(v, np.float32).ravel())
    mesh.loops.add(len(tri) * 3)
    mesh.loops.foreach_set("vertex_index", np.asarray(tri, np.int32).ravel())
    mesh.polygons.add(len(tri))
    mesh.polygons.foreach_set("loop_start", np.arange(0, len(tri) * 3, 3, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(tri), bool))
    mesh.update(calc_edges=True)
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o


def _only(*objects):
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[-1]


def strands(lines, r):
    """Light mesh of threads and railings: each one is a bar of three sides, bent at each of its points."""
    points, faces, k = [], [], 0
    for line in lines:
        line = np.asarray(line, float)
        along = np.gradient(line, axis=0)
        along /= np.linalg.norm(along, axis=1, keepdims=True)
        side = np.cross(along, (0.31, 0.17, 0.93))
        side /= np.linalg.norm(side, axis=1, keepdims=True)
        up = np.cross(side, along)
        points.append(np.stack([line + r * (math.cos(t) * up + math.sin(t) * side) for t in (0, 2.094, 4.189)], 1).reshape(-1, 3))
        for i in range(len(line) - 1):
            for j in range(3):
                a, b = k + i * 3 + j, k + i * 3 + (j + 1) % 3
                faces += [[a, b + 3, b], [a, a + 3, b + 3]]
        k += len(line) * 3
    v, tri = np.concatenate(points), np.array(faces)
    middle = np.repeat(np.concatenate([(p.reshape(-1, 3, 3).mean(1)[:-1] + p.reshape(-1, 3, 3).mean(1)[1:]) / 2 for p in points]), 6, 0)
    n = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    back = np.einsum("ij,ij->i", n, v[tri].mean(1) - middle) < 0
    tri[back] = tri[back][:, ::-1]
    return v, tri


def _light(p):
    """The light mesh of a part: the shape it had before its relief."""
    if p.low is not None:
        return p.low
    v, tri = p.base.astype(np.float32), p.tri.astype(np.int32)
    keep = round(p.keep * (LAMP if p.glow > 0.5 else FINE))
    if len(tri) > keep:
        v, tri = fast_simplification.simplify(v, tri, target_count=keep, agg=3)
    if len(tri) > 1.1 * keep:
        # What resists is finished by Blender, slower and more careful.
        o = _object("light", v, tri)
        m = o.modifiers.new("fewer", "DECIMATE")
        m.ratio, m.use_collapse_triangulate = keep / len(tri), True
        v, tri = read(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh())
        v, tri = v.astype(np.float32), tri.astype(np.int32)
        bpy.data.objects.remove(o)
    area = np.linalg.norm(np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]]), axis=1)
    return cut(v.astype(float), tri[area > 1e-10], np.ones(len(v), bool))


def _occlusion(parts, reach):
    """How open to the sky each point of the fine meshes is."""
    joined = np.concatenate([p.v for p in parts])
    first = np.cumsum([0] + [len(p.v) for p in parts])
    o = _object("all", joined, np.concatenate([p.tri + k for p, k in zip(parts, first)]))
    a = o.data.color_attributes.new("light", "FLOAT_COLOR", "POINT")
    o.data.color_attributes.active_color = a
    m = bpy.data.materials.new("plain")
    m.use_nodes = True
    o.data.materials.append(m)
    s = bpy.context.scene
    s.world = s.world or bpy.data.worlds.new("w")
    s.world.light_settings.distance = reach
    s.cycles.samples = 48
    _only(o)
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    out = np.empty(len(joined) * 4, np.float32)
    o.data.color_attributes["light"].data.foreach_get("color", out)
    bpy.data.objects.remove(o)
    return np.split(out.reshape(-1, 4)[:, 0], first[1:-1])


def _emitter():
    """A matter that shows the numbers written on the points."""
    m = bpy.data.materials.new("numbers")
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    a, e, o = t.nodes.new("ShaderNodeAttribute"), t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
    a.attribute_name = "number"
    t.links.new(a.outputs["Vector"], e.inputs[0])
    t.links.new(e.outputs[0], o.inputs[0])
    return m


def _lost(mesh):
    """Triangles of the pieces that Blender could not lay flat: crushed, or folded over themselves."""
    from scipy.sparse.csgraph import connected_components

    n = len(mesh.polygons)
    uv, vert, area = np.empty(n * 6), np.empty(n * 3, int), np.empty(n)
    mesh.uv_layers.active.data.foreach_get("uv", uv)
    mesh.loops.foreach_get("vertex_index", vert)
    mesh.polygons.foreach_get("area", area)
    uv = uv.reshape(-1, 3, 2)
    a, b = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]
    flat = (a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) / 2
    key = np.unique(np.c_[vert, np.round(uv.reshape(-1, 2) * 1e5)], axis=0, return_inverse=True)[1].reshape(-1, 3)
    m = key.max() + 1
    k = connected_components(coo_matrix((np.ones(n * 2), (np.r_[key[:, 0], key[:, 1]], np.r_[key[:, 1], key[:, 2]])), (m, m)), directed=False)[1][key[:, 0]]
    total = lambda x: np.bincount(k, x)
    ratio = total(np.abs(flat)) / (total(area) + 1e-12)
    folded = np.abs(total(flat)) < 0.80 * total(np.abs(flat))
    return (folded | (ratio < 0.10 * np.median(ratio[total(area) > np.median(total(area))])))[k]


def _seams(o):
    """Cuts a body in two halves, the one that looks at the player and the other: a seam is only ever on the outline."""
    import bmesh

    b = bmesh.new()
    b.from_mesh(o.data)
    b.faces.ensure_lookup_table()
    normal = np.array([f.normal for f in b.faces])
    pairs = np.array([[f.index for f in e.link_faces] for e in b.edges if len(e.link_faces) == 2]).reshape(-1, 2)
    n = len(b.faces)
    near_ = coo_matrix((np.ones(len(pairs) * 2), (np.r_[pairs[:, 0], pairs[:, 1]], np.r_[pairs[:, 1], pairs[:, 0]])), (n, n)).tocsr()
    z = normal[:, 2] + 0.12
    for _ in range(3):
        z = 0.5 * z + 0.5 * (near_ @ z) / 3
    side = z > 0
    from scipy.sparse.csgraph import connected_components

    for _ in range(4):
        # An island of a few triangles joins what surrounds it.
        same = side[pairs[:, 0]] == side[pairs[:, 1]]
        q = pairs[same]
        k = connected_components(coo_matrix((np.ones(len(q)), (q[:, 0], q[:, 1])), (n, n)), directed=False)[1]
        small = np.bincount(k)[k] < 14
        edge = np.bincount(np.r_[pairs[~same, 0], pairs[~same, 1]], minlength=n) > 0
        whole = np.zeros(k.max() + 1, bool)
        whole[k[edge]] = True
        turn = small & whole[k]
        if not turn.any():
            break
        side = np.where(turn, ~side, side)
    for e in b.edges:
        if len(e.link_faces) != 2:
            continue
        f, g = e.link_faces
        e.seam = bool(side[f.index] != side[g.index])
    b.to_mesh(o.data)
    b.free()


def _unfold(o, parts, front):
    """Unfolds the light body on one square. What looks at the player gets more room than the back."""
    _seams(o)
    _only(o)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0.004)
    # What refuses to lie flat is cut by angle, as a last resort.
    bpy.ops.object.mode_set(mode="OBJECT")
    lost = _lost(o.data)
    if lost.any():
        o.data.polygons.foreach_set("select", lost)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_mode(type="FACE")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004)
        bpy.ops.mesh.select_all(action="SELECT")
    else:
        bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    mesh = o.data
    uv = np.empty(len(mesh.loops) * 2)
    mesh.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 3, 2)
    vert = np.empty(len(mesh.loops), int)
    mesh.loops.foreach_get("vertex_index", vert)
    # Islands: triangles that share a corner at the same place of the square.
    key = np.unique(np.c_[vert, np.round(uv.reshape(-1, 2) * 1e5)], axis=0, return_inverse=True)[1].reshape(-1, 3)
    from scipy.sparse.csgraph import connected_components

    n = key.max() + 1
    g = coo_matrix((np.ones(len(key) * 2), (np.r_[key[:, 0], key[:, 1]], np.r_[key[:, 1], key[:, 2]])), (n, n))
    island = connected_components(g, directed=False)[1][key[:, 0]]
    normal = np.empty(len(mesh.polygons) * 3)
    mesh.polygons.foreach_get("normal", normal)
    size = np.empty(len(mesh.polygons))
    mesh.polygons.foreach_get("area", size)
    z = np.bincount(island, normal.reshape(-1, 3)[:, 2] * size) / np.bincount(island, size)
    detail = np.bincount(island, parts * size) / np.bincount(island, size)
    k = detail * np.interp(z, (-1, -0.2, 0.3, 1), (front, 0.5 + 0.5 * front, 1, 1.08))
    mesh.uv_layers.active.data.foreach_set("uv", (uv * k[island][:, None, None]).ravel())
    _only(o)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=0.006, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    out = np.empty(len(mesh.loops) * 2)
    mesh.uv_layers.active.data.foreach_get("uv", out)
    return out.reshape(-1, 2)


def engrave(name, parts, side=512, reach=0.5, front=0.55, cage=0.05):
    """Lays everything on one picture. Returns the corners of each piece, then colour, relief and light.

    side: of the picture. reach: how far a fold hides the light. front: size of the back, for one of the front."""
    s = bpy.context.scene
    s.render.engine, s.cycles.use_denoising, s.cycles.device = "CYCLES", False, "CPU"
    light = _occlusion(parts, reach)
    lights = []
    for p, ao in zip(parts, light):
        v, tri = _light(p)
        # What no light reaches is inside another part: nobody will see it.
        _, i = cKDTree(p.base).query(np.concatenate([v[tri].mean(1), *(v[tri[:, k]] for k in range(3))]))
        seen = ao[i].reshape(4, -1).max(0) > 0.012
        v, tri = cut(v, tri[seen], np.ones(len(v), bool))
        lights.append((v, tri))
    first = np.cumsum([0] + [len(v) for v, _ in lights])
    points = np.concatenate([v for v, _ in lights])
    faces = np.concatenate([t + k for (_, t), k in zip(lights, first)])
    owner = np.concatenate([np.full(len(t), i) for i, (_, t) in enumerate(lights)])
    low = _object(name, points, faces)
    uv = _unfold(low, np.array([p.detail for p in parts])[owner], front)
    bpy.data.objects.remove(low)
    big = side * 2
    pictures = {k: np.full((big, big, 3), -9.0, np.float32) for k in ("colour", "normal", "light")}
    number = _emitter()
    s.cycles.samples = 4
    s.render.bake.use_selected_to_active, s.render.bake.margin, s.render.bake.use_clear = True, 0, False
    vertex = np.zeros_like(points)
    for i, (p, ao) in enumerate(zip(parts, light)):
        mine = owner == i
        if not mine.any():
            continue
        v, tri = lights[i]
        fine, thin = _object("fine", p.v, p.tri), _object("thin", v, tri)
        soft = normals(p.base, p.tri)
        near_ = cKDTree(p.base).query(v)[1]
        vertex[first[i] : first[i + 1]] = soft[near_]
        thin.data.uv_layers.new(name="uv").data.foreach_set("uv", uv.reshape(-1, 3, 2)[mine].ravel().astype(np.float32))
        fine.data.materials.append(number)
        sheet = bpy.data.materials.new("sheet")
        sheet.use_nodes = True
        spot = sheet.node_tree.nodes.new("ShaderNodeTexImage")
        sheet.node_tree.nodes.active = spot
        thin.data.materials.append(sheet)
        span = np.ptp(p.base, axis=0).max()
        s.render.bake.cage_extrusion = min(cage, 0.12 * span + 0.01)
        s.render.bake.max_ray_distance = 2.5 * s.render.bake.cage_extrusion
        a = fine.data.attributes.new("number", "FLOAT_VECTOR", "POINT")
        for kind, values in (("colour", p.colour), ("normal", p.n), ("light", np.repeat(ao[:, None], 3, 1))):
            a.data.foreach_set("vector", np.asarray(values, np.float32).ravel())
            fine.data.update()
            image = bpy.data.images.new(kind, big, big, float_buffer=True)
            image.colorspace_settings.name = "Non-Color"
            image.pixels.foreach_set(np.full(big * big * 4, -9.0, np.float32))
            spot.image = image
            _only(fine, thin)
            bpy.ops.object.bake(type="EMIT")
            got = np.empty(big * big * 4, np.float32)
            image.pixels.foreach_get(got)
            got = got.reshape(big, big, 4)[::-1, :, :3]
            seen = got.min(-1) > -2
            pictures[kind][seen] = got[seen]
            bpy.data.images.remove(image)
        bpy.data.objects.remove(fine)
        bpy.data.objects.remove(thin)
    out = {}
    mask = (pictures["normal"].min(-1) > -2) & (np.abs(pictures["normal"]).sum(-1) > 0.2)
    for k, a in pictures.items():
        # Half the size, then every empty point takes the colour of its nearest neighbour.
        full = mask.reshape(side, 2, side, 2).sum((1, 3))
        a = np.where(mask[..., None], a, 0).reshape(side, 2, side, 2, 3).sum((1, 3)) / np.maximum(full, 1)[..., None]
        far = nd.distance_transform_edt(full == 0, return_distances=False, return_indices=True)
        out[k] = a[far[0], far[1]]
    n = out["normal"]
    out["normal"] = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)
    corners = {}
    for i, p in enumerate(parts):
        mine = np.flatnonzero(owner == i)
        c = faces[mine].ravel()
        corners.setdefault(p.name, []).append(np.c_[points[c], vertex[c], uv.reshape(-1, 3, 2)[mine].reshape(-1, 2), np.full(len(c), p.shine), np.full(len(c), p.glow)])
    fill = full.astype(bool).mean()
    print(f"{name:10} {len(faces):6} triangles  {sum(len(p.v) for p in parts):8} fine points  sheet {fill:.0%}", flush=True)
    return {k: np.concatenate(v) for k, v in corners.items()}, out
