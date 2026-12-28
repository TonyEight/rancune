"""Makes the fluid simulator of Blender work when Blender is a Python module.

Mantaflow copies what each class inherits when the first fluid domain is created. As a Python module, Blender
loads Mantaflow with `import bpy`, before that copy: LevelsetGrid then lacks setConst and every simulation
stops. The module is built again once a first domain exists. Seen with bpy 5.0.1 and 5.3.1.
"""
import ctypes
import shutil
import sys
from tempfile import mkdtemp

import bpy


def domain(kind, grid, folder):
    """A closed box of four units where something flows. kind: GAS or LIQUID."""
    bpy.ops.mesh.primitive_cube_add(size=4)
    box = bpy.context.object
    box.modifiers.new("fluid", "FLUID").fluid_type = "DOMAIN"
    d = box.modifiers["fluid"].domain_settings
    d.domain_type, d.resolution_max, d.cache_type, d.cache_directory = kind, grid, "REPLAY", folder
    return box, d


def repair():
    """Gives back to Mantaflow what its classes inherit. The errors printed by the first domain are expected."""
    import manta

    if hasattr(manta.LevelsetGrid, "setConst"):
        return
    folder = mkdtemp()
    box, _ = domain("GAS", 8, folder)
    bpy.context.scene.frame_set(1)
    library = next(l.split()[-1] for l in open("/proc/self/maps") if l.rstrip().endswith("bpy/__init__.so"))
    build = ctypes.PyDLL(library).PyInit_manta_main
    build.restype = ctypes.py_object
    sys.modules["manta"] = build()
    bpy.context.scene.collection.objects.unlink(box)
    shutil.rmtree(folder, ignore_errors=True)
    if not hasattr(sys.modules["manta"].LevelsetGrid, "setConst"):
        raise RuntimeError("Mantaflow still lacks what its classes inherit")
