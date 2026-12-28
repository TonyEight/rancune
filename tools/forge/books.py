"""Simulates smoke, fire and water in Blender, lights them there, and writes them as books of pictures.

A book has 36 pictures, six per row. In a picture: red is how much it hides, green how much light it receives,
blue how hot it is. The game colours them with the light of the place.
Usage: python tools/forge/books.py <folder> [book]
"""
import os
import sys
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

from fluid import domain, repair

# Blender carries its own reader of smoke, away from the usual place.
sys.path.append(os.path.join(bpy.utils.resource_path("LOCAL"), "python", "lib", f"python{sys.version_info[0]}.{sys.version_info[1]}", "site-packages"))
import openvdb  # noqa: E402

SIDE, ACROSS, COUNT = 128, 6, 36

#: grid: cells across. first, skip: pages kept. blow: pictures during which the sources work.
BOOKS = {
    # A body that bursts: fire swallowed by its own smoke.
    "burst": dict(grid=64, first=2, skip=1, blow=4, kind="BOTH", speed=4.2, lift=0.2, curl=0.4, fade=46, burn=0.55, gust=5, thick=34),
    # Ink thrown in water: slow curls that open and thin out.
    "ink": dict(grid=64, first=3, skip=2, blow=6, kind="SMOKE", speed=2.6, lift=0.05, curl=0.45, fade=120, burn=0, gust=5, thick=26),
    # The breath of an engine or of a fire, that never stops. Its last pictures melt into the first ones.
    "flame": dict(grid=56, first=30, skip=1, blow=999, kind="BOTH", speed=3.0, lift=1.6, curl=0.3, fade=14, burn=0.6, gust=3, foot=True, thick=16),
    # A column of water, then its crown falling back.
    "water": dict(grid=56, first=2, skip=1, blow=5, kind="LIQUID", speed=6.5, foot=True, thick=14),
}


def source(b, at, way, radius):
    """Something that pours into the box for a while, pushed its own way."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=radius, location=at, segments=20, ring_count=10)
    o = bpy.context.object
    o.modifiers.new("fluid", "FLUID").fluid_type = "FLOW"
    f = o.modifiers["fluid"].flow_settings
    f.flow_type, f.flow_behavior, f.use_initial_velocity = b["kind"], "INFLOW", True
    f.velocity_coord, f.velocity_normal = tuple(way), 0.5
    if b["kind"] != "LIQUID":
        f.density, f.temperature, f.fuel_amount = 1.0, 1.5, 1.2
    for frame, on in ((1, True), (1 + b["blow"], False)):
        f.use_inflow = on
        f.keyframe_insert("use_inflow", frame=frame)


def flow(book, folder):
    """Smoke and fire of each page, as cubes: across, deep, up."""
    b = BOOKS[book]
    s, wet = bpy.context.scene, b["kind"] == "LIQUID"
    s.frame_end = 200
    box, d = domain("LIQUID" if wet else "GAS", b["grid"], os.path.join(folder, book))
    d.cache_frame_end = 200
    foot = b.get("foot")
    s.gravity = (0, 0, -9.81 if foot else 0)
    if not wet:
        d.alpha, d.beta, d.vorticity = 0, b["lift"], b["curl"]
        d.use_dissolve_smoke, d.dissolve_speed, d.use_dissolve_smoke_log = True, b["fade"], True
        if b["burn"]:
            d.burning_rate, d.flame_smoke, d.flame_vorticity = b["burn"], 1.2, 0.6
        bpy.ops.object.effector_add(type="TURBULENCE")
        bpy.context.object.field.strength, bpy.context.object.field.size = b["gust"], 0.8
    if foot:
        source(b, (0, 0, -1.55), (0, 0, b["speed"]), 0.32)
    else:
        # A single ball would stay a ball: several small ones are thrown apart.
        rng = np.random.default_rng(11)
        for _ in range(17):
            way = rng.normal(size=3)
            way /= np.linalg.norm(way)
            source(b, way * rng.uniform(0.05, 0.3), way * b["speed"] * rng.uniform(0.3, 1.3), rng.uniform(0.14, 0.30))
    pages = COUNT + (6 if book == "flame" else 0)
    for i in range(1, b["first"] + (pages - 1) * b["skip"] + 1):
        s.frame_set(i)
        if i < b["first"] or (i - b["first"]) % b["skip"]:
            continue
        o = box.evaluated_get(bpy.context.evaluated_depsgraph_get())
        m = o.modifiers["fluid"].domain_settings
        if wet:
            at = np.empty(len(o.particle_systems[0].particles) * 3, np.float32)
            o.particle_systems[0].particles.foreach_get("location", at)
            g, _ = np.histogramdd(at.reshape(-1, 3), bins=96, range=[(-2, 2)] * 3)
            yield gaussian_filter(g.astype(np.float32), 0.8) * 0.8, np.zeros_like(g, np.float32)
            continue
        n = tuple(m.domain_resolution)[::-1]
        read = lambda g: np.array(g[:], np.float32).reshape(n).transpose(2, 1, 0) if len(g) else np.zeros(n[::-1], np.float32)
        yield read(m.density_grid), read(m.flame_grid)


def studio(thick):
    """A camera in front of the box, one light above and one on the left. Returns the scene and the smoke."""
    s = bpy.data.scenes.new("studio")
    s.render.engine = "CYCLES"
    c = s.cycles
    c.samples, c.use_denoising, c.volume_bounces, c.max_bounces = 40, False, 1, 2
    s.render.resolution_x = s.render.resolution_y = SIDE
    s.render.film_transparent = True
    s.view_settings.view_transform = "Raw"
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "OPEN_EXR", "RGBA"
    s.world = bpy.data.worlds.new("night")
    eye = bpy.data.objects.new("eye", bpy.data.cameras.new("eye"))
    eye.location, eye.rotation_euler = (0, -10, 0), (np.pi / 2, 0, 0)
    eye.data.type, eye.data.ortho_scale = "ORTHO", 4
    s.collection.objects.link(eye)
    s.camera = eye
    for way, power in (((0.55, 0.75, 0), 5.0), ((0.4, -0.9, 0), 1.6)):
        sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
        sun.rotation_euler, sun.data.energy = way, power
        s.collection.objects.link(sun)
    m = bpy.data.materials.new("smoke")
    if not m.node_tree:
        m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    p, o, a, k = (t.nodes.new("ShaderNode" + n) for n in ("VolumePrincipled", "OutputMaterial", "Attribute", "Math"))
    a.attribute_name, k.operation, k.inputs[1].default_value = "density", "MULTIPLY", thick
    t.links.new(a.outputs["Fac"], k.inputs[0])
    t.links.new(k.outputs[0], p.inputs["Density"])
    p.inputs["Color"].default_value = (0.86, 0.86, 0.86, 1)
    p.inputs["Anisotropy"].default_value = 0.25
    t.links.new(p.outputs[0], o.inputs["Volume"])
    return s, m


def shoot(s, matter, smoke, folder):
    """How much the smoke hides and how much light it gives back, for each point of a page."""
    g = openvdb.FloatGrid()
    g.copyFromArray(np.where(smoke < 0.004, 0, smoke).astype(np.float32))
    g.name, g.gridClass = "density", openvdb.GridClass.FOG_VOLUME
    cell = 4 / smoke.shape[0]
    g.transform = openvdb.createLinearTransform([[cell, 0, 0, 0], [0, cell, 0, 0], [0, 0, cell, 0], [-2, -2, -2, 1]])
    # A new name each time: Blender remembers the smoke of a file it has already read.
    path = os.path.join(folder, f"smoke{len(os.listdir(folder))}.vdb")
    openvdb.write(path, grids=[g])
    v = bpy.data.volumes.new("smoke")
    v.filepath = path
    v.materials.append(matter)
    o = bpy.data.objects.new("smoke", v)
    s.collection.objects.link(o)
    s.render.filepath = os.path.join(folder, "page.exr")
    bpy.ops.render.render(write_still=True, scene=s.name)
    i = bpy.data.images.load(s.render.filepath, check_existing=False)
    p = np.array(i.pixels[:], np.float32).reshape(SIDE, SIDE, 4)[::-1]
    bpy.data.images.remove(i)
    bpy.data.volumes.remove(v)
    return p[:, :, 3], p[:, :, 1]


def make(book, out):
    with TemporaryDirectory() as folder:
        pages = [(smoke, fire) for smoke, fire in flow(book, folder)]
        s, matter = studio(BOOKS[book]["thick"])
        sheets = []
        for smoke, fire in pages:
            hide, lit = shoot(s, matter, smoke, folder)
            thick = smoke * BOOKS[book]["thick"] * 4 / smoke.shape[1]
            heat = (np.exp(-(np.cumsum(thick, 1) - thick) * 0.35) * fire).sum(1) * 4 / smoke.shape[1]
            heat = zoom(heat, SIDE / heat.shape[0], order=1)[:SIDE, :SIDE].T[::-1]
            hide = gaussian_filter(hide, 0.55)
            sheets.append([hide, gaussian_filter(lit, 0.6) / (gaussian_filter(hide, 0.6) + 1e-3) * (hide > 0.01), heat])
    pages = np.array(sheets)
    if book == "flame":
        for i in range(6):
            pages[i] = pages[i] * (i + 1) / 7 + pages[COUNT + i] * (6 - i) / 7
        pages = pages[:COUNT]
    for c, q in ((1, 97), (2, 98)):
        some = pages[:, c][pages[:, c] > 0.01]
        pages[:, c] /= np.percentile(some, q) if some.size else 1
    # Nothing may touch the border of its page: it would show as a straight line in the sky.
    y, x = np.mgrid[0:SIDE, 0:SIDE] / (SIDE - 1) * 2 - 1
    edge = np.clip((1 - np.maximum(abs(x), abs(y))) / 0.14, 0, 1)
    sheet = np.zeros((SIDE * ACROSS, SIDE * ACROSS, 3), np.uint8)
    for i, p in enumerate(pages):
        p[0] *= edge
        p[2] *= edge
        r, c = divmod(i, ACROSS)
        sheet[r * SIDE : (r + 1) * SIDE, c * SIDE : (c + 1) * SIDE] = np.clip(np.stack(p, -1), 0, 1) * 255
    Image.fromarray(sheet).save(os.path.join(out, f"book_{book}.png"))
    print("book", book, "hides", round(float(pages[:, 0].mean()), 3), "heat", round(float(pages[:, 2].mean()), 3), flush=True)


if __name__ == "__main__":
    target = os.path.abspath(sys.argv[1])
    os.makedirs(target, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    repair()
    make(sys.argv[2], target)
    # Blender closes noisily when a simulation is still open.
    os._exit(0)
