"""The heads of the seven people of the game, and the muscles that move them.

They start from the human body of MakeHuman, whose data are in the public domain (CC0). Everybody shares the same
mesh, so that one smile, one blink or one vowel serves for seven faces. Blender smooths the heads that
tools/wardrobe.py dresses, and measures the light hidden in the folds. No picture is kept: src/js/faces.js paints.
"""
import json
import os
import struct
from functools import lru_cache
from pathlib import Path

import numpy as np

DATA = Path(os.environ.get("MAKEHUMAN", "makehuman")) / "makehuman" / "data"

#: Height under which the body is cut, hidden by the coat, in units of MakeHuman.
CUT = 5.05

#: Parts kept, and the number that the program of the faces knows them by.
PARTS = {"body": 0, "helper-upper-teeth": 3, "helper-lower-teeth": 4, "helper-tongue": 5, "helper-l-eye": 6, "helper-r-eye": 6, "helper-l-eyelashes-2": 7, "helper-r-eyelashes-2": 7}

#: Height of every head, from chin to crown, and place of the eyes, in units of the game.
TALL, EYES = 1.60, (0.018, 0.405)


def load():
    """Points, faces and part of each face of the body of MakeHuman."""
    points, faces, parts, part = [], [], [], None
    for line in open(DATA / "3dobjs" / "base.obj"):
        w = line.split()
        if not w:
            continue
        if w[0] == "v":
            points.append([float(x) for x in w[1:4]])
        elif w[0] == "g":
            part = w[1]
        elif w[0] == "f" and part in PARTS:
            faces.append([int(x.split("/")[0]) - 1 for x in w[1:]])
            parts.append(PARTS[part])
    return np.array(points), np.array(faces), np.array(parts)


@lru_cache(None)
def target(name):
    """A shape of MakeHuman: how far each point of the body goes."""
    move = np.zeros((19158, 3))
    for line in open(DATA / "targets" / f"{name}.target"):
        w = line.split()
        if len(w) == 4 and w[0] != "#":
            move[int(w[0])] = [float(x) for x in w[1:]]
    return move


def both(name):
    """The same shape on both sides of the face. The name holds a star where the side goes."""
    a, b = ("l", "r") if name.split("/")[-1].startswith("*-") else ("left", "right")
    return target(name.replace("*", a)) + target(name.replace("*", b))


#: Who is who: sex, age, origins, then what makes the face theirs. A negative amount takes the opposite shape.
PEOPLE = {
    "ilan": dict(sex="male", age=33, origin={"caucasian": 0.75, "asian": 0.25}, muscle=0.35, weight=-0.35, shape={
        "head/head-rectangular": 0.35, "chin/chin-prominent": 0.25, "chin/chin-width": 0.15, "chin/chin-bones": 0.35, "nose/nose-scale-horiz": -0.25,
        "nose/nose-hump": 0.25, "eyes/*-eye-scale": 0.95, "eyebrows/eyebrows-trans~down/up": 0.25, "cheek/*-cheek-volume": -0.35, "head/head-fat": -0.35, "mouth/mouth-scale-horiz": 0.10}),
    "nova": dict(sex="female", age=27, origin={"caucasian": 0.70, "asian": 0.30}, muscle=-0.2, weight=-0.30, shape={
        "head/head-oval": 0.45, "chin/chin-triangle": 0.30, "chin/chin-height": -0.20, "nose/nose-scale-horiz": -0.40, "nose/nose-scale-vert": -0.20, "nose/nose-point~up/down": 0.25,
        "eyes/*-eye-scale": 0.95, "eyes/*-eye-corner2~up/down": 0.45, "mouth/mouth-upperlip-volume": 0.45, "mouth/mouth-lowerlip-volume": 0.55, "mouth/mouth-scale-horiz": -0.15, "mouth/mouth-cupidsbow": 0.40, "cheek/*-cheek-bones": 0.15}),
    "suri": dict(sex="female", age=29, origin={"african": 0.90, "caucasian": 0.10}, muscle=-0.1, weight=-0.10, shape={
        "head/head-oval": 0.35, "eyes/*-eye-scale": 0.75, "nose/nose-scale-horiz": -0.15, "mouth/mouth-lowerlip-volume": 0.25, "chin/chin-height": -0.10, "cheek/*-cheek-bones": 0.25}),
    "dorn": dict(sex="female", age=58, origin={"caucasian": 1.0}, muscle=-0.1, weight=-0.45, shape={
        "head/head-rectangular": 0.25, "chin/chin-triangle": 0.15, "nose/nose-hump": 0.40, "nose/nose-scale-horiz": -0.35, "nose/nose-scale-depth": 0.25, "mouth/mouth-upperlip-volume": -0.35, "mouth/mouth-lowerlip-volume": -0.25,
        "cheek/*-cheek-bones": 0.40, "cheek/*-cheek-volume": -0.35, "eyes/*-eye-scale": 0.45}),
    "awa": dict(sex="female", age=56, origin={"african": 0.90, "caucasian": 0.10}, muscle=-0.2, weight=0.25, shape={
        "head/head-oval": 0.25, "eyes/*-eye-scale": 0.55, "nose/nose-scale-horiz": 0.05, "cheek/*-cheek-volume": 0.25, "mouth/mouth-laugh-lines~in/out": 0.35}),
    "josue": dict(sex="male", age=62, origin={"african": 0.45, "caucasian": 0.55}, muscle=0.2, weight=0.05, shape={
        "head/head-square": 0.30, "nose/nose-hump": 0.30, "nose/nose-scale-horiz": 0.15, "chin/chin-width": 0.20, "eyes/*-eye-bag": 0.35, "eyes/*-eye-scale": 0.80, "head/head-age": 0.20}),
    "lou": dict(sex="female", age=9, origin={"caucasian": 0.6, "asian": 0.4}, muscle=-0.2, weight=0.0, shape={
        "head/head-round": 0.25, "eyes/*-eye-scale": 0.45, "cheek/*-cheek-volume": 0.35}),
}

#: Ages of the bodies that MakeHuman measured.
AGES = (("baby", 1), ("child", 12), ("young", 25), ("old", 90))


def mixed(value, names):
    """Shares of three shapes, minimum, average and maximum, for a value between -1 and 1."""
    low, mid, high = names
    return {low: max(-value, 0), mid: 1 - abs(value), high: max(value, 0)}


def person(points, who):
    """The body of someone, in units of MakeHuman."""
    body = points.copy()
    i = next(i for i in range(3) if who["age"] <= AGES[i + 1][1])
    old = (who["age"] - AGES[i][1]) / (AGES[i + 1][1] - AGES[i][1])
    for age, share in ((AGES[i][0], 1 - old), (AGES[i + 1][0], old)):
        for origin, part in who["origin"].items():
            body += share * part * target(f"macrodetails/{origin}-{who['sex']}-{age}")
        for muscle, m in mixed(who["muscle"], ("minmuscle", "averagemuscle", "maxmuscle")).items():
            for weight, w in mixed(who["weight"], ("minweight", "averageweight", "maxweight")).items():
                if share * m * w > 0:
                    body += share * m * w * target(f"macrodetails/universal-{who['sex']}-{age}-{muscle}-{weight}")
    for name, amount in who["shape"].items():
        name, _, ends = name.partition("~")
        more, less = ends.split("/") if ends else ("incr", "decr")
        single = name.split("/")[-1] in ("head-rectangular", "head-oval", "head-square", "head-round", "chin-triangle")
        full = name if single else f"{name}-{more if amount > 0 else less}"
        body += abs(amount) * (both(full) if "*" in full else target(full))
    return body


#: Muscles, in the order of the program: name, then the shapes of MakeHuman that make it.
UNITS = "expression/units/caucasian/"
MUSCLES = {
    "open": {"mouth-open": 1.0},
    "round": {"mouth-pursing": 0.65, "mouth-protusion": 0.6},
    "smile": {"mouth-corner-puller": 1.0},
    "frown": {"mouth-depression": 1.0},
    "bare": {"mouth-elevation": 0.8, "nose-*-elevation": 0.7},
    "shut": {"eye-*-closure": 1.0},
    "wide": {"eye-*-opened-up": 1.0},
    "squint": {"eye-*-slit": 1.0},
    "up": {"eyebrows-*-up": 1.0, "eyebrows-*-extern-up": 0.4},
    "inner": {"eyebrows-*-inner-up": 1.0},
    "knit": {"eyebrows-*-down": 1.0},
    "stretch": {"mouth-retraction": 0.8, "mouth-part-later": 0.5},
}


def muscle(recipe):
    return sum(k * (both(UNITS + n) if "*" in n else target(UNITS + n)) for n, k in recipe.items())


def frame(body, skin, eyes):
    """Puts a head at the size and at the place of the game. Returns the way: scale, then shift."""
    middle = body[eyes].mean(0)
    face = body[skin]
    front = face[(np.abs(face[:, 0]) < 0.15) & (face[:, 1] < middle[1]) & (face[:, 1] > middle[1] - 1.6)]
    # The chin: the lowest point that still looks ahead.
    chin = front[front[:, 2] > middle[2] - 0.10][:, 1].min()
    k = TALL / (face[:, 1].max() - chin)
    return k, np.array([0, EYES[0], EYES[1]]) - k * middle * np.array([0, 1, 1])


def row(edge, gum, front):
    """A row of teeth as a bent band, its edge turned inwards: points, squares."""
    across = np.linspace(-1, 1, 33)
    x = 0.175 * np.sin(across * 1.25) / np.sin(1.25)
    lines = ((gum, 0.0), (0.5 * (gum + edge), 0.004), (edge, 0.0), (edge, -0.022), (gum, -0.030))
    points = np.array([(a, y, front + z - 3.1 * a * a) for y, z in lines for a in x])
    i = np.arange(4 * 33).reshape(4, 33)[:, :-1]
    turn = (i, i + 1, i + 34, i + 33) if gum < edge else (i, i + 33, i + 34, i + 1)
    return points, np.stack(turn, -1).reshape(-1, 4)


def throat():
    """The dark behind the tongue, or the scenery would show through an open mouth: points, squares."""
    turn, deep = np.meshgrid(np.linspace(0, 2 * np.pi, 21), np.linspace(0, 1, 6), indexing="ij")
    wide = np.cos(deep * np.pi / 2) ** 0.6
    points = np.stack([0.215 * wide * np.cos(turn), -0.465 + 0.115 * wide * np.sin(turn), 0.455 - 0.42 * deep - 0.10 * np.abs(np.cos(turn)) * wide], -1).reshape(-1, 3)
    i = (np.arange(20)[:, None] * 6 + np.arange(5)).ravel()
    return points, np.stack([i, i + 1, i + 7, i + 6], -1)


def follow(old, new, points):
    """Where points go when the ones around them go from old to new: the nearest move without a fold."""
    way = np.linalg.lstsq(np.c_[old, np.ones(len(old))], new, rcond=None)[0]
    return np.c_[points, np.ones(len(points))] @ way


def dentist(quads, part, people, muscles):
    """Clean teeth in place of the rough ones of MakeHuman, and a tongue that goes down with the jaw."""
    mean = np.mean(list(people.values()), 0)
    jaw = muscles["open"][part == 4]
    tongue = part == 5
    for shape in people.values():
        shape[tongue] = shape[tongue] * (1, 0.75, 1) + (0, -0.165, -0.015)
    muscles["open"][tongue] = 0.85 * (follow(mean[part == 4], mean[part == 4] + jaw, mean[tongue]) - mean[tongue])
    gone = (part == 3) | (part == 4)
    first = len(part) - gone.sum()
    where = np.cumsum(~gone) - 1
    quads = where[quads[~gone[quads[:, 0]]]]
    out, moves, kinds = {n: [p[~gone]] for n, p in people.items()}, {m: [d[~gone]] for m, d in muscles.items()}, [part[~gone]]
    for kind, (edge, gum, front) in ((3, (-0.488, -0.365, 0.580)), (4, (-0.484, -0.560, 0.560))):
        points, own = row(edge, gum, front)
        old = part == kind
        for n, p in people.items():
            out[n].append(follow(mean[old], p[old], points))
        for m, d in muscles.items():
            moves[m].append(follow(mean[old], mean[old] + d[old], points) - points)
        quads = np.concatenate([quads, own + first])
        kinds.append(np.full(len(points), kind))
        first += len(points)
    points, own = throat()
    low = np.clip((-0.42 - points[:, 1:2]) / 0.09, 0, 1)
    old = part == 4
    for n, p in people.items():
        out[n].append(follow(mean[old], p[old], points))
    for m, d in muscles.items():
        moves[m].append(low * (follow(mean[old], mean[old] + d[old], points) - points))
    quads = np.concatenate([quads, own + first])
    kinds.append(np.full(len(points), 1))
    return quads, np.concatenate(kinds), {n: np.concatenate(p) for n, p in out.items()}, {m: np.concatenate(d) for m, d in moves.items()}


def heads():
    """Everyone on the same mesh: faces, part of each point, positions by name, muscles."""
    points, faces, parts = load()
    keep = np.array([p != 0 or points[f][:, 1].min() > CUT for f, p in zip(faces, parts)])
    faces, parts = faces[keep], parts[keep]
    used, quads = np.unique(faces, return_inverse=True)
    quads = quads.reshape(-1, 4)
    part = np.zeros(len(used), int)
    for f, p in zip(quads, parts):
        part[f] = p
    skin, eyes = used[part == 0], used[part == 6]
    out = {}
    scales = []
    for name, who in PEOPLE.items():
        body = person(points, who)
        k, shift = frame(body, skin, eyes)
        scales.append(k)
        done = body[used] * k + shift
        # Smoothing makes a ball smaller: it is blown up first.
        for side in (1, -1):
            ball = (part == 6) & (done[:, 0] * side > 0)
            middle = (done[ball].max(0) + done[ball].min(0)) / 2
            done[ball] = middle + (done[ball] - middle) * 1.035
        out[name] = done
    k = float(np.mean(scales))
    return dentist(quads, part, out, {m: muscle(r)[used] * k for m, r in MUSCLES.items()})


#: Points of the head on a subdivided mesh, for whoever sculpts on it: hair, scarf, beard, coat.
@lru_cache(None)
def dense(name):
    """Points, normals and triangles of a head smoothed by Blender."""
    import bpy

    quads, part, people, _ = everyone()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(people[name].tolist(), [], quads[part[quads[:, 0]] == 0].tolist())
    body = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(body)
    body.modifiers.new("smooth", "SUBSURF").levels = 2
    done = body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    done.calc_loop_triangles()
    v, n = np.zeros(len(done.vertices) * 3), np.zeros(len(done.vertices) * 3)
    done.vertices.foreach_get("co", v)
    done.vertices.foreach_get("normal", n)
    tri = np.zeros(len(done.loop_triangles) * 3, int)
    done.loop_triangles.foreach_get("vertices", tri)
    used = np.unique(tri)
    where = np.zeros(len(v) // 3, int)
    where[used] = np.arange(len(used))
    return v.reshape(-1, 3)[used], n.reshape(-1, 3)[used], where[tri].reshape(-1, 3)


@lru_cache(None)
def everyone():
    """Every head, once the inside of the mouth is told from the skin: no ray that leaves it reaches the sky."""
    quads, part, people, muscles = heads()
    mean = np.mean(list(people.values()), 0)
    skin = quads[part[quads[:, 0]] == 0]
    tri = np.concatenate([skin[:, :3], skin[:, [0, 2, 3]]])
    near = np.flatnonzero((part == 0) & (np.abs(mean[:, 0]) < 0.26) & (mean[:, 1] > -0.70) & (mean[:, 1] < -0.28) & (mean[:, 2] > 0) & (mean[:, 2] < 0.615))
    open_ = sky(mean[near], normals(mean, tri)[near], [(mean, tri)], 48, 3.0)
    part[near[open_ < 0.45]] = 1
    return quads, part, people, muscles


def sky(points, normals, bodies, rays=72, reach=0.75):
    """How open to the sky each point is: rays sent by Blender against everything the person wears."""
    import bpy  # noqa: F401, it brings mathutils
    from mathutils.bvhtree import BVHTree

    trees = [BVHTree.FromPolygons(v.tolist(), t.tolist()) for v, t in bodies]
    k = np.arange(rays) + 0.5
    up, turn = np.sqrt(k / rays), k * 2.399963
    fan = np.stack([np.sqrt(1 - up**2) * np.cos(turn), np.sqrt(1 - up**2) * np.sin(turn), up], 1)
    out = np.ones(len(points))
    for i, (p, n) in enumerate(zip(points, normals)):
        side = np.cross(n, (0, 1, 0) if abs(n[1]) < 0.9 else (1, 0, 0))
        side /= np.linalg.norm(side) + 1e-9
        ways = fan @ np.stack([side, np.cross(n, side), n])
        at = p + n * 0.006
        hidden = 0.0
        for w in ways:
            far = min((h[3] for h in (t.ray_cast(at, w, reach) for t in trees) if h[3] is not None), default=None)
            if far is not None:
                hidden += 1 - far / reach
        out[i] = 1 - hidden / rays
    return out


def normals(v, tri):
    """One normal per point, weighted by the size of the triangles."""
    face = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    n = np.zeros_like(v)
    for k in range(3):
        np.add.at(n, tri[:, k], face)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def write(path, light):
    """The file read by src/js/people.js. light: name -> how open each point is, from 0 to 1.

    Numbers travel as differences with the previous one, low bytes first, then high bytes: they fold better."""
    quads, part, people, muscles = everyone()
    names = list(people)
    zig = lambda d: ((d << 1) ^ (d >> 31)).astype(np.uint32)
    plane = lambda a: b"".join(((zig(np.diff(c, prepend=0)) >> s) & 255).astype(np.uint8).tobytes() for c in a.T for s in (0, 8))
    grid = lambda a: np.round(a / STEP).astype(np.int64)
    first = grid(people[names[0]])
    body = plane(quads) + part.astype(np.uint8).tobytes() + plane(first)
    body += b"".join(plane(grid(people[n]) - first) for n in names[1:])
    body += b"".join(plane(grid(m)) for m in muscles.values())
    body += b"".join(np.diff(np.round(light[n] * 255).astype(int), prepend=0).astype(np.uint8).tobytes() for n in names)
    head = json.dumps({"points": len(part), "quads": len(quads), "step": STEP, "people": names, "muscles": list(muscles)}).encode()
    head += b" " * (-len(head) % 4)
    Path(path).write_bytes(struct.pack("<I", len(head)) + head + body)


#: Smallest move kept, in units of the game.
STEP = 1 / 4096
