"""Gathers what Blender has made into the two files of the game: src/models/forge.bin and src/models/textures.bin.

Usage: python tools/forge/pack.py <folder>
"""
import io
import json
import os
import struct
import sys
from pickle import load

import numpy as np
from PIL import Image

from shapes import pack

SHIPS = ["ilan", "nova", "suri", "watcher"]
MATTERS = ["bone", "porcelain", "copper", "rust", "metal", "cloth", "glass", "concrete"]
BOOKS = ["burst", "ink", "flame", "water"]


def webp(image, quality):
    out = io.BytesIO()
    image.save(out, "WEBP", quality=quality, method=6)
    return out.getvalue()


def main(folder):
    path = lambda name: os.path.join(folder, name)
    models = {}
    for f in sorted(os.listdir(folder)):
        if f.endswith(".pickle"):
            with open(path(f), "rb") as file:
                models.update(load(file))
    for name, (_, _, points, triangles, _) in pack(models, "src/models/forge.bin").items():
        print(f"{name:16} {triangles:6} triangles {points:6} points")
    entries, body = [], b""

    def add(stack, layer, name, planes, quality, clean=False):
        nonlocal body
        image = Image.open(path(name)).convert("RGB")
        if clean:
            # Light and fire mean nothing where there is no smoke: left there, they would only weigh.
            a = np.asarray(image).astype(np.float32)
            solid = np.clip((np.maximum(a[:, :, 0], a[:, :, 2] * 0.6) - 5) / 14, 0, 1)
            a[:, :, 1] *= solid
            a[:, :, 0] *= np.clip((a[:, :, 0] - 3) / 6, 0, 1)
            image = Image.fromarray(a.round().astype(np.uint8))
        if planes > 1:
            image = Image.fromarray(np.concatenate(list(np.asarray(image).transpose(2, 0, 1))))
        data = webp(image, quality)
        entries.append([stack, layer, planes, len(body), len(data)])
        body += data
        print(f"{name:28} {len(data):7}")

    for i, k in enumerate(SHIPS):
        add("skins", i, f"ship_{k}_colour.png", 1, 82)
        add("skins", i + 4, f"ship_{k}_relief.png", 3, 78)
    for i, k in enumerate(MATTERS):
        add("matters", i, f"matter_{k}.png", 3, 72)
    for i, k in enumerate(BOOKS):
        add("books", i, f"book_{k}.png", 3, 62, clean=True)
    head = json.dumps(entries, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    with open("src/models/textures.bin", "wb") as f:
        f.write(struct.pack("<I", len(head)) + head + body)
    print("textures", len(body) + len(head) + 4)


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]))
