"""Everything Blender makes for the game, from nothing to src/models/forge.bin and textures.bin.

Usage: npm run forge, with bpy, numpy, scipy and pillow installed in the python that runs it.
Another python: PYTHON=path/to/python npm run forge. About ten minutes on four cores without a graphics card.
"""
import os
import subprocess
import sys
from tempfile import mkdtemp

HERE = os.path.dirname(os.path.abspath(__file__))
BOOKS = ["burst", "ink", "flame", "water"]


def run(script, *args):
    print("==", script, *args, flush=True)
    subprocess.run([sys.executable, os.path.join(HERE, f"{script}.py"), *args], check=True)


if __name__ == "__main__":
    folder = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else mkdtemp()
    os.makedirs(folder, exist_ok=True)
    run("matters", folder)
    run("ships", folder)
    run("limbs", folder)
    # A simulation leaves Blender in no state to start another one: one process for each.
    for book in BOOKS:
        run("books", folder, book)
    run("pack", folder)
