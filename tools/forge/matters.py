"""Ten matters computed in Blender, each on a tile that repeats without a seam.

In a tile: red is the tone of the paint, green the height, blue how much time has changed it (rust that ran,
copper that turned green, bare bone). The game lights them, colours them and breaks them.
Skin and strands are for people: the pores of a face, and hair combed along the height of the tile.
Usage: python tools/forge/matters.py <folder> [name...]
"""
import os
import sys

import bpy

SIDE = 256

#: In the order of the layers in the game: see MATTER in src/js/render.js.
MATTERS = ["bone", "porcelain", "copper", "rust", "metal", "cloth", "glass", "concrete", "skin", "strands"]


class Board:
    """A board of nodes, written as sums."""

    def __init__(self, tree):
        self.t = tree
        # A flat tile rolled twice on itself, in four dimensions, has no border.
        uv = self.node("ShaderNodeTexCoord").outputs["UV"]
        x, y, _ = self.split(uv)
        self.x, self.y = x, y

    def node(self, kind, **more):
        n = self.t.nodes.new(kind)
        for k, v in more.items():
            setattr(n, k, v)
        return n

    def split(self, v):
        n = self.node("ShaderNodeSeparateXYZ")
        self.t.links.new(v, n.inputs[0])
        return n.outputs

    def put(self, v, at):
        if isinstance(v, (int, float, tuple)):
            at.default_value = v
        else:
            self.t.links.new(v, at)

    def m(self, op, *v, clamp=False):
        n = self.node("ShaderNodeMath", operation=op, use_clamp=clamp)
        for i, k in enumerate(v):
            self.put(k, n.inputs[i])
        return n.outputs[0]

    def ring(self, sx, sy):
        """Four coordinates of a point of the tile, sx and sy: how many grains across."""
        tau = 6.283185307
        a, b = self.m("MULTIPLY", self.x, tau), self.m("MULTIPLY", self.y, tau)
        r = [self.m("MULTIPLY", self.m(f, k), s / tau) for k, s in ((a, sx), (b, sy)) for f in ("COSINE", "SINE")]
        c = self.node("ShaderNodeCombineXYZ")
        for i in range(3):
            self.put(r[i], c.inputs[i])
        return c.outputs[0], r[3]

    def noise(self, sx, sy=None, detail=5, rough=0.55, seed=0.0, warp=0.0):
        v, w = self.ring(sx, sy or sx)
        n = self.node("ShaderNodeTexNoise", noise_dimensions="4D")
        self.put(v, n.inputs["Vector"])
        self.put(self.m("ADD", w, seed), n.inputs["W"])
        self.put(1.0, n.inputs["Scale"])
        self.put(float(detail), n.inputs["Detail"])
        self.put(rough, n.inputs["Roughness"])
        self.put(warp, n.inputs["Distortion"])
        return n.outputs[0]

    def cells(self, sx, sy=None, seed=0.0, feature="DISTANCE_TO_EDGE", out="Distance", chaos=1.0):
        v, w = self.ring(sx, sy or sx)
        n = self.node("ShaderNodeTexVoronoi", voronoi_dimensions="4D", feature=feature)
        self.put(v, n.inputs["Vector"])
        self.put(self.m("ADD", w, seed), n.inputs["W"])
        self.put(1.0, n.inputs["Scale"])
        self.put(chaos, n.inputs["Randomness"])
        return n.outputs[out]

    def step(self, v, a, b):
        n = self.node("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        for i, k in enumerate((v, a, b, 0.0, 1.0)):
            self.put(k, n.inputs[i])
        return n.outputs[0]

    def mix(self, a, b, k):
        return self.m("ADD", self.m("MULTIPLY", a, self.m("SUBTRACT", 1.0, k)), self.m("MULTIPLY", b, k))

    def wave(self, axis, n):
        return self.m("ADD", self.m("MULTIPLY", self.m("SINE", self.m("MULTIPLY", axis, 6.283185307 * n)), 0.5), 0.5)


def bone(b):
    pores = b.step(b.cells(26, seed=2.0, feature="F1"), 0.10, 0.34)
    grain, big = b.noise(5, 26, 6, 0.6), b.noise(3.2, detail=4, seed=5)
    crack = b.step(b.m("ABSOLUTE", b.m("SUBTRACT", b.noise(4, 3, 6, 0.5, 9, 0.6), 0.5)), 0.0, 0.014)
    height = b.m("MULTIPLY", b.m("ADD", b.m("MULTIPLY", pores, 0.45), b.m("MULTIPLY", grain, 0.75)), crack)
    old = b.step(b.m("ADD", big, b.m("MULTIPLY", b.m("SUBTRACT", 1.0, pores), 0.22)), 0.50, 0.72)
    return b.m("MULTIPLY", b.mix(0.62, 1.0, grain), b.mix(0.35, 1.0, crack)), height, old


def porcelain(b):
    net = b.cells(5.5, seed=1.0)
    fine = b.cells(17, seed=4.0)
    broken = b.step(b.noise(3, detail=3, seed=7), 0.44, 0.56)
    line = b.m("MULTIPLY", b.step(net, 0.004, 0.030), b.mix(1.0, b.step(fine, 0.002, 0.020), broken))
    lost = b.step(b.noise(4.5, detail=5, seed=12), 0.64, 0.665)
    tone = b.m("MULTIPLY", b.mix(0.9, 1.0, b.noise(3, detail=3)), b.mix(0.25, 1.0, line))
    return b.mix(tone, 0.55, lost), b.m("MULTIPLY", line, b.mix(0.9, 0.35, lost)), b.m("MAXIMUM", lost, b.m("MULTIPLY", b.m("SUBTRACT", 1.0, line), 0.8))


def copper(b):
    run = b.noise(11, 1.6, 6, 0.6, 3)
    bloom = b.noise(5, detail=8, rough=0.68, seed=6)
    green = b.step(b.m("ADD", b.m("MULTIPLY", run, 0.55), b.m("MULTIPLY", bloom, 0.55)), 0.50, 0.62)
    dent = b.noise(4, detail=2, seed=15)
    crust = b.noise(26, detail=4, seed=2)
    return b.mix(b.mix(0.72, 1.0, dent), b.mix(0.62, 1.0, crust), green), b.m("ADD", b.m("MULTIPLY", dent, 0.55), b.m("MULTIPLY", b.m("MULTIPLY", crust, green), 0.5)), green


def rust(b):
    flake = b.noise(7, detail=9, rough=0.7, seed=1, warp=0.4)
    run = b.noise(13, 1.3, 5, 0.6, 8)
    eaten = b.step(b.m("ADD", b.m("MULTIPLY", flake, 0.75), b.m("MULTIPLY", run, 0.32)), 0.50, 0.565)
    pit = b.step(b.cells(22, seed=3, feature="F1"), 0.06, 0.30)
    lip = b.m("SUBTRACT", b.step(flake, 0.40, 0.50), b.m("MULTIPLY", eaten, 0.65))
    return b.mix(0.95, b.mix(0.35, 0.95, flake), eaten), b.m("ADD", b.m("MULTIPLY", lip, 0.6), b.m("MULTIPLY", b.m("MULTIPLY", pit, eaten), 0.4)), eaten


def metal(b):
    brush = b.noise(3, 90, 3, 0.7, 4)
    scratch = b.step(b.noise(9, 1.2, 8, 0.75, 6, 1.2), 0.62, 0.66)
    stain = b.step(b.noise(3.5, detail=6, seed=9), 0.54, 0.70)
    return b.m("ADD", b.mix(0.66, 0.96, brush), b.m("MULTIPLY", scratch, 0.18)), b.m("ADD", b.m("MULTIPLY", brush, 0.30), b.m("MULTIPLY", scratch, -0.25)), stain


def cloth(b):
    a, c = b.wave(b.x, 30), b.wave(b.y, 30)
    twill = b.wave(b.m("ADD", b.x, b.y), 30)
    thread = b.m("MULTIPLY", b.m("ADD", b.m("MULTIPLY", a, twill), b.m("MULTIPLY", c, b.m("SUBTRACT", 1.0, twill))), 1.0)
    fold = b.noise(3, 2, 4, 0.5, 5, 0.8)
    dirt = b.step(b.noise(4, detail=6, seed=8), 0.50, 0.70)
    return b.m("MULTIPLY", b.mix(0.72, 1.0, thread), b.mix(0.7, 1.05, fold)), b.m("ADD", b.m("MULTIPLY", thread, 0.35), b.m("MULTIPLY", fold, 0.65)), dirt


def glass(b):
    bend = b.noise(2.5, detail=2, seed=3)
    dust = b.step(b.noise(14, 5, 7, 0.7, 11), 0.55, 0.75)
    nick = b.step(b.noise(8, 1.5, 8, 0.8, 2, 1.5), 0.655, 0.67)
    return b.m("ADD", b.mix(0.8, 1.0, bend), b.m("MULTIPLY", nick, 0.2)), b.m("MULTIPLY", bend, 0.6), b.m("MULTIPLY", dust, 0.7)


def concrete(b):
    # Panels cast one after the other, holes of their forms, rain that ran, plaster that fell.
    seam = b.m("MULTIPLY", b.step(b.m("PINGPONG", b.m("MULTIPLY", b.y, 4.0), 0.5), 0.0, 0.035), b.step(b.m("PINGPONG", b.m("MULTIPLY", b.x, 2.0), 0.5), 0.0, 0.018))
    run = b.step(b.noise(15, 1.0, 6, 0.6, 6), 0.46, 0.66)
    grit = b.noise(30, detail=5, seed=1)
    bare = b.step(b.noise(4, detail=8, rough=0.65, seed=3), 0.57, 0.60)
    crack = b.step(b.cells(4, seed=8), 0.0, 0.012)
    tone = b.m("MULTIPLY", b.m("MULTIPLY", b.mix(1.0, 0.52, run), b.mix(0.8, 1.05, grit)), b.m("MULTIPLY", b.mix(0.55, 1.0, seam), b.mix(0.4, 1.0, crack)))
    return b.mix(tone, b.m("MULTIPLY", tone, 1.25), bare), b.m("MULTIPLY", b.m("ADD", b.m("MULTIPLY", grit, 0.35), b.mix(0.6, 0.2, bare)), seam), b.m("MULTIPLY", run, 1.0)


def skin(b):
    # Pores between the plates of the skin, finer plates inside them, then a tone that is never even.
    plates, small = b.step(b.cells(34, seed=1.0), 0.0, 0.055), b.step(b.cells(62, 74, seed=5.0), 0.0, 0.050)
    pore = b.step(b.cells(30, seed=9.0, feature="F1"), 0.05, 0.26)
    soft = b.noise(5, detail=6, rough=0.6, seed=3)
    height = b.m("MULTIPLY", b.m("ADD", b.m("MULTIPLY", plates, 0.45), b.m("MULTIPLY", small, 0.35)), b.mix(0.15, 1.0, pore))
    return b.m("ADD", b.m("MULTIPLY", soft, 0.7), b.m("MULTIPLY", pore, 0.3)), b.m("ADD", height, b.m("MULTIPLY", soft, 0.2)), b.step(b.noise(9, detail=5, seed=11), 0.55, 0.75)


def strands(b):
    # Hair by hair, then by locks: each lock is a little higher than the next one.
    hair, fine = b.noise(64, 1.1, 2, 0.5, 2), b.noise(110, 2.2, 2, 0.6, 7)
    lock = b.noise(13, 0.9, 3, 0.5, 4)
    stray = b.step(b.noise(38, 3.0, 2, 0.5, 13), 0.62, 0.68)
    height = b.m("ADD", b.m("MULTIPLY", b.step(hair, 0.30, 0.70), 0.55), b.m("MULTIPLY", b.step(lock, 0.30, 0.70), 0.45))
    return b.m("ADD", b.m("MULTIPLY", b.step(b.m("ADD", b.m("MULTIPLY", hair, 0.6), b.m("MULTIPLY", fine, 0.4)), 0.32, 0.68), 0.8), b.m("MULTIPLY", stray, 0.2)), height, b.step(lock, 0.28, 0.72)


def main(out, names):
    os.makedirs(out, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_denoising = 1, False
    s.render.resolution_x = s.render.resolution_y = SIDE
    s.view_settings.view_transform = "Raw"
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGB"
    s.render.filter_size = 0.01
    s.world = bpy.data.worlds.new("w")
    bpy.ops.mesh.primitive_plane_add(size=1)
    plane = bpy.context.object
    bpy.ops.object.camera_add(location=(0, 0, 1))
    s.camera = bpy.context.object
    s.camera.data.type, s.camera.data.ortho_scale = "ORTHO", 1
    for name in names or MATTERS:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.node_tree.nodes.clear()
        b = Board(mat.node_tree)
        tone, height, old = globals()[name](b)
        c = b.node("ShaderNodeCombineColor")
        for i, v in enumerate((tone, height, old)):
            b.put(v, c.inputs[i])
        e = b.node("ShaderNodeEmission")
        b.put(c.outputs[0], e.inputs[0])
        o = b.node("ShaderNodeOutputMaterial")
        b.put(e.outputs[0], o.inputs[0])
        plane.data.materials.clear()
        plane.data.materials.append(mat)
        s.render.filepath = os.path.join(out, f"matter_{name}.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]), sys.argv[2:])
