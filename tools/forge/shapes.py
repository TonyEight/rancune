"""Small tools shared by what Blender builds: solids, painted matters, baking, and the format of the game."""
import json
import math
import struct

import bpy
import numpy as np

from joints import JOINTS, joints


class Shape:
    """A solid as points and faces, that remembers its paint, its shine and its light."""

    def __init__(self, points, faces, paint="hull", shine=0.3, glow=0.0):
        self.p = np.array(points, float).reshape(-1, 3)
        self.f = [tuple(f) for f in faces]
        self.paint, self.shine, self.glow = paint, shine, glow

    def move(self, x=0, y=0, z=0):
        self.p = self.p + (x, y, z)
        return self

    def turn(self, axis, a):
        c, s = math.cos(a), math.sin(a)
        i, j = {"x": (1, 2), "y": (2, 0), "z": (0, 1)}[axis]
        q = self.p.copy()
        q[:, i], q[:, j] = self.p[:, i] * c - self.p[:, j] * s, self.p[:, i] * s + self.p[:, j] * c
        self.p = q
        return self

    def flip(self):
        """Its twin on the other side."""
        return Shape(self.p * (-1, 1, 1), [f[::-1] for f in self.f], self.paint, self.shine, self.glow)


def loft(stations, n=16, square=2.6, **more):
    """A hull through sections. A section: y, half width, top, bottom, and how far it leans to the side."""
    points = []
    for y, w, top, low, *x in stations:
        for i in range(n):
            a = 2 * math.pi * (i + 0.5) / n
            c, s = math.cos(a), math.sin(a)
            u, v = math.copysign(abs(c) ** (2 / square), c), math.copysign(abs(s) ** (2 / square), s)
            points.append((u * w + (x[0] if x else 0), y, (top + low) / 2 + v * (top - low) / 2))
    faces = [tuple(reversed(range(n))), tuple(range(len(points) - n, len(points)))]
    for r in range(len(stations) - 1):
        faces += [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for i in range(n)]
    return Shape(points, [f[::-1] for f in faces], **more)


def plate(outline, z=0.0, thick=0.06, edge=0.0, sharp=0.0, **more):
    """A flat piece cut along an outline. edge: how far its rim is thinned. sharp: what is left of its thickness there."""
    o = np.array(outline, float)
    if np.sum(o[:, 0] * np.roll(o[:, 1], -1) - np.roll(o[:, 0], -1) * o[:, 1]) < 0:
        o = o[::-1]
    n, mid = len(o), o.mean(0)
    if not edge:
        ring = [(o, thick / 2), (o, -thick / 2)]
    else:
        a, b = np.roll(o, 1, 0) - o, np.roll(o, -1, 0) - o
        a, b = a / np.linalg.norm(a, axis=1)[:, None], b / np.linalg.norm(b, axis=1)[:, None]
        way = a + b
        turn = np.sign(b[:, 0] * a[:, 1] - b[:, 1] * a[:, 0])[:, None]
        way = np.where(np.linalg.norm(way, axis=1)[:, None] < 0.05, mid - o, way * turn)
        way /= np.linalg.norm(way, axis=1)[:, None]
        near = np.minimum(edge, 0.45 * np.linalg.norm(o - mid, axis=1))[:, None]
        inner = o + way * near
        ring = [(inner, thick / 2), (o, thick / 2 * sharp), (o, -thick / 2 * sharp), (inner, -thick / 2)] if sharp else [(inner, thick / 2), (o, 0), (inner, -thick / 2)]
    points = [(x, y, z + h) for r, h in ring for x, y in r]
    last = len(ring) - 1
    faces = [tuple(range(n)), tuple(reversed(range(last * n, last * n + n)))]
    for r in range(last):
        faces += [(r * n + i, (r + 1) * n + i, (r + 1) * n + (i + 1) % n, r * n + (i + 1) % n) for i in range(n)]
    return Shape(points, faces, **more)


def box(x, y, z, w, d, h, taper=1.0, **more):
    """A block standing on its base."""
    p = [(sx * w / 2 * k, sy * d / 2 * k, sz) for sz, k in ((0, 1), (h, taper)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = [(4, 5, 6, 7), (0, 3, 2, 1), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return Shape(p, f, **more).move(x, y, z)


def tube(path, r, n=6, **more):
    """A pipe along a path. r: one radius, or one for each point."""
    path = np.array(path, float)
    r = [r] * len(path) if isinstance(r, (int, float)) else r
    points = []
    for i, p in enumerate(path):
        t = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
        t /= np.linalg.norm(t)
        u = np.cross(t, (0, 0, 1) if abs(t[2]) < 0.9 else (1, 0, 0))
        u /= np.linalg.norm(u)
        v = np.cross(t, u)
        points += [p + (u * math.cos(2 * math.pi * k / n) + v * math.sin(2 * math.pi * k / n)) * r[i] for k in range(n)]
    faces = [tuple(range(n)), tuple(reversed(range(len(points) - n, len(points))))]
    for j in range(len(path) - 1):
        faces += [(j * n + k, (j + 1) * n + k, (j + 1) * n + (k + 1) % n, j * n + (k + 1) % n) for k in range(n)]
    return Shape(points, faces, **more)


def ring(x, y, z, big, small, n=20, m=6, start=0.0, end=1.0, **more):
    """A hoop lying flat, whole or in part."""
    whole = end - start >= 1
    k = n if whole else n + 1
    a = [2 * math.pi * (start + (end - start) * i / n) for i in range(k)]
    points = [((big + small * math.cos(b)) * math.cos(t), (big + small * math.cos(b)) * math.sin(t), small * math.sin(b)) for t in a for b in (2 * math.pi * j / m for j in range(m))]
    faces = [(i * m + j, ((i + 1) % k) * m + j, ((i + 1) % k) * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(n) for j in range(m)]
    if not whole:
        faces += [tuple(range(m)), tuple(reversed(range(n * m, n * m + m)))]
    return Shape(points, faces, **more).move(x, y, z)


def paint(name, base, bare=(0.5, 0.52, 0.55), panels=None, dirt=(0.03, 0.03, 0.035), wear=0.5, bump=0.4, stitch=None, brush=0.0, spots=None):
    """A painted matter: its colour, what shows under it at the edges, its plates, its dirt in the hollows."""
    m = bpy.data.materials.new(name)
    if not m.node_tree:
        m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    node, link = t.nodes.new, t.links.new

    def math_(op, *v):
        n = node("ShaderNodeMath")
        n.operation, n.use_clamp = op, op in ("ADD", "SUBTRACT", "MULTIPLY")
        for i, k in enumerate(v):
            if isinstance(k, (int, float)):
                n.inputs[i].default_value = k
            else:
                link(k, n.inputs[i])
        return n.outputs[0]

    def step(v, a, b):
        n = node("ShaderNodeMapRange")
        n.interpolation_type = "SMOOTHSTEP"
        link(v, n.inputs[0])
        n.inputs[1].default_value, n.inputs[2].default_value = a, b
        return n.outputs[0]

    def blend(a, b, k):
        n = node("ShaderNodeMix")
        n.data_type = "RGBA"
        for v, i in ((k, 0), (a, 6), (b, 7)):
            if hasattr(v, "links"):
                link(v, n.inputs[i])
            else:
                n.inputs[i].default_value = v if isinstance(v, float) else (*v, 1)
        return n.outputs[2]

    at = node("ShaderNodeTexCoord").outputs["Object"]

    def noise(scale, detail=6, rough=0.6, squeeze=None):
        n, v = node("ShaderNodeTexNoise"), at
        if squeeze:
            k = node("ShaderNodeMapping")
            k.inputs["Scale"].default_value = squeeze
            link(at, k.inputs[0])
            v = k.outputs[0]
        link(v, n.inputs["Vector"])
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Roughness"].default_value = scale, detail, rough
        return n.outputs[0]

    # An edge is where the rounded surface leaves the flat one.
    soft, flat = node("ShaderNodeBevel"), node("ShaderNodeNewGeometry")
    soft.samples, soft.inputs[0].default_value = 6, 0.035
    dot = node("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    link(soft.outputs[0], dot.inputs[0])
    link(flat.outputs["Normal"], dot.inputs[1])
    edge = math_("SUBTRACT", 1.0, step(dot.outputs["Value"], 0.80, 0.985))
    hide = node("ShaderNodeAmbientOcclusion")
    hide.samples, hide.inputs["Distance"].default_value = 12, 0.16
    hollow = math_("SUBTRACT", 1.0, hide.outputs["AO"])
    flake = noise(7, 9, 0.7)
    grain = noise(38, 4, 0.7)
    height = math_("ADD", math_("MULTIPLY", grain, 0.10), 0.5)
    colour = blend(base, tuple(c * 0.62 for c in base), step(noise(2.6, 5), 0.40, 0.66))
    if brush:
        colour = blend(colour, bare, math_("MULTIPLY", noise(9, 4, 0.7, (1, 14, 1)), brush))
    if spots:
        colour = blend(colour, spots, step(noise(3.4, 7, 0.62), 0.55, 0.60))
    if panels:
        b = node("ShaderNodeTexBrick")
        k = node("ShaderNodeMapping")
        k.inputs["Rotation"].default_value = (0, 0, math.pi / 2)
        link(at, k.inputs[0])
        link(k.outputs[0], b.inputs["Vector"])
        b.inputs["Scale"].default_value, b.inputs["Mortar Size"].default_value, b.inputs["Mortar Smooth"].default_value = 1, 0.006, 0.2
        b.inputs["Brick Width"].default_value, b.inputs["Row Height"].default_value = panels
        b.inputs["Color1"].default_value, b.inputs["Color2"].default_value, b.inputs["Mortar"].default_value = (1, 1, 1, 1), (0.60, 0.60, 0.60, 1), (0.8, 0.8, 0.8, 1)
        mul = node("ShaderNodeMix")
        mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
        mul.inputs[0].default_value = 0.8
        link(colour, mul.inputs[6])
        link(b.outputs["Color"], mul.inputs[7])
        colour = blend(mul.outputs[2], dirt, math_("MULTIPLY", b.outputs["Fac"], 0.9))
        height = math_("SUBTRACT", height, math_("MULTIPLY", b.outputs["Fac"], 0.5))
    if stitch:
        # A seam sewn by hand: a line of short threads, over a cloth pulled together.
        sep = node("ShaderNodeSeparateXYZ")
        link(at, sep.inputs[0])
        x, y = sep.outputs[0], sep.outputs[1]
        for a, c, d, u0, u1 in stitch["lines"]:
            off = math_("ABSOLUTE", _sum(math_, x, y, a, c, d))
            along = _raw(node, link, "ADD", _raw(node, link, "MULTIPLY", x, -c), _raw(node, link, "MULTIPLY", y, a))
            here = math_("MULTIPLY", step(along, u0, u0 + 0.01), math_("SUBTRACT", 1.0, step(along, u1, u1 + 0.01)))
            fold = math_("MULTIPLY", math_("SUBTRACT", 1.0, step(off, 0.0, 0.03)), here)
            beat = _raw(node, link, "PINGPONG", _raw(node, link, "MULTIPLY", along, 11.0), 0.5)
            thread = math_("MULTIPLY", math_("MULTIPLY", math_("SUBTRACT", 1.0, step(off, 0.022, 0.034)), step(beat, 0.20, 0.28)), here)
            colour = blend(blend(colour, dirt, math_("MULTIPLY", fold, 0.75)), stitch["colour"], thread)
            height = math_("ADD", math_("SUBTRACT", height, math_("MULTIPLY", fold, 0.3)), math_("MULTIPLY", thread, 0.45))
    if wear:
        scraped = step(math_("ADD", math_("MULTIPLY", edge, 0.62), math_("MULTIPLY", flake, 0.55)), 0.86 - 0.36 * wear, 0.93 - 0.36 * wear)
        colour = blend(colour, bare, scraped)
        height = math_("SUBTRACT", height, math_("MULTIPLY", scraped, 0.10))
    run = step(noise(6, 5, 0.6, (1, 0.12, 1)), 0.48, 0.72)
    colour = blend(colour, dirt, math_("ADD", math_("MULTIPLY", hollow, 0.85), math_("MULTIPLY", run, 0.30)))

    relief = node("ShaderNodeBump")
    relief.inputs["Strength"].default_value, relief.inputs["Distance"].default_value = bump, 0.02
    link(height, relief.inputs["Height"])
    link(soft.outputs[0], relief.inputs["Normal"])
    skin, light, out, lit = (node("ShaderNode" + k) for k in ("BsdfPrincipled", "Emission", "OutputMaterial", "OutputMaterial"))
    link(relief.outputs[0], skin.inputs["Normal"])
    link(colour, skin.inputs["Base Color"])
    link(skin.outputs[0], out.inputs[0])
    link(colour, light.inputs[0])
    link(light.outputs[0], lit.inputs[0])
    out.name, lit.name = "body", "colour"
    spot = node("ShaderNodeTexImage")
    spot.name = "bake"
    return m


def _raw(node, link, op, *v):
    n = node("ShaderNodeMath")
    n.operation = op
    for i, k in enumerate(v):
        if isinstance(k, (int, float)):
            n.inputs[i].default_value = k
        else:
            link(k, n.inputs[i])
    return n.outputs[0]


def _sum(math_, x, y, a, c, d):
    n = x.node.id_data
    return _raw(n.nodes.new, n.links.new, "ADD", _raw(n.nodes.new, n.links.new, "ADD", _raw(n.nodes.new, n.links.new, "MULTIPLY", x, a), _raw(n.nodes.new, n.links.new, "MULTIPLY", y, c)), d)


def bake(name, parts, paints, side):
    """Unfolds the parts on one picture and bakes them. Returns the corners of each part, then colour and relief.

    parts: name of the part, then its shapes. Each part stays where it is, so that it shades the others.
    """
    points, faces, slots, owner, keys = [], [], [], [], list(paints)
    shapes = [(part, s) for part, some in parts.items() for s in some]
    for i, (part, s) in enumerate(shapes):
        base = len(points)
        points += [tuple(p) for p in s.p]
        for f in s.f:
            faces.append(tuple(base + k for k in f))
            slots.append(keys.index(s.paint))
            owner.append(i)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    for k in keys:
        mesh.materials.append(paints[k])
    mesh.polygons.foreach_set("material_index", slots)
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    for q in bpy.context.selected_objects:
        q.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.006, area_weight=0.3)
    bpy.ops.object.mode_set(mode="OBJECT")
    s = bpy.context.scene
    s.render.engine, s.cycles.samples, s.cycles.use_denoising = "CYCLES", 12, False
    s.render.bake.margin = 6
    pictures = {}
    for kind, out in (("EMIT", "colour"), ("NORMAL", "body"), ("AO", "body")):
        image = bpy.data.images.new(f"{name}-{kind}", side, side, float_buffer=True)
        image.colorspace_settings.name = "Non-Color"
        for k in keys:
            t = paints[k].node_tree
            t.nodes["body"].is_active_output, t.nodes["colour"].is_active_output = out == "body", out == "colour"
            t.nodes["bake"].image = image
            t.nodes.active = t.nodes["bake"]
        s.cycles.samples = 48 if kind == "AO" else 12
        bpy.ops.object.bake(type=kind)
        pictures[kind] = np.array(image.pixels[:], np.float32).reshape(side, side, 4)[::-1, :, :3]
    uv = np.empty(len(mesh.loops) * 2)
    mesh.uv_layers.active.data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    corners = {}
    mesh.calc_loop_triangles()
    normal = np.empty(len(mesh.polygons) * 3)
    mesh.polygons.foreach_get("normal", normal)
    normal = normal.reshape(-1, 3)
    for t in mesh.loop_triangles:
        part, shape = shapes[owner[t.polygon_index]]
        corners.setdefault(part, []).extend((*points[v], *normal[t.polygon_index], *uv[l], shape.shine, shape.glow) for v, l in zip(t.vertices, t.loops))
    relief = pictures["NORMAL"].copy()
    relief[:, :, 2] = pictures["AO"][:, :, 0]
    return {k: np.array(v) for k, v in corners.items()}, pictures["EMIT"], relief


def pack(models, path, hides=None, dressed=()):
    """Writes the models of the game: 16 bytes per corner. See loadModels in src/js/gl.js. hides: layer of the picture of an enemy.
    dressed: the other models that wear a picture. What faces the light is read there: the model only says which side it is on."""
    head, body = {}, b""
    for name, c in models.items():
        scale = float(np.abs(c[:, :3]).max()) * 1.0001
        raw = np.zeros(len(c), [("p", "<i2", 3), ("s", "u1", 2), ("n", "i1", 4), ("u", "<u2", 2)])
        raw["p"] = np.round(c[:, :3] / scale * 32767)
        raw["s"][:, 0], raw["s"][:, 1] = 255, np.round(np.clip(c[:, 9], 0, 1) * 255)
        if name in dressed or hides and name in hides:
            c = c.copy()
            c[:, 3:5], c[:, 5] = 0, np.round(c[:, 5] * 7) / 7
        raw["n"][:, :3], raw["n"][:, 3] = np.round(c[:, 3:6] * 127), np.round(np.clip(c[:, 8], 0, 1) * 127)
        if name in JOINTS:
            raw["n"][:, :2] = joints(name, c[:, :3])
        raw["u"] = np.round(np.clip(np.stack([c[:, 6], 1 - c[:, 7]], 1), 0, 1) * 65535)
        only, index = np.unique(raw, return_inverse=True)
        if len(only) > 65535:
            raise ValueError(f"{name} has too many points")
        head[name] = [round(scale, 5), len(body), len(only), len(index) // 3, 16]
        if hides and name in hides:
            head[name].append(hides[name])
        body += only.tobytes() + index.astype("<u2").tobytes()
        body += b"\0" * (-len(body) % 4)
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    with open(path, "wb") as f:
        f.write(struct.pack("<I", len(text)) + text + body)
    return head
