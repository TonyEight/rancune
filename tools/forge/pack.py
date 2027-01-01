"""Gathers what Blender has made into the two files of the game: src/models/forge.bin and src/models/textures.bin.

Usage: python tools/forge/pack.py <folder>
What the folder does not hold is kept as it was: one ship can be made again without the others.
"""
import io
import json
import os
import struct
import sys
from pickle import load

import numpy as np
from PIL import Image

import engrave

from shapes import pack

FOES = ["mask", "horned", "pilgrim", "palm", "lantern", "bell", "weaver", "buoy", "wagon", "mistress", "quill", "sting", "bearer", "thief", "ferrier", "eel", "moored", "soul", "limbs", "barge"]
#: These four share one picture.
SMALL = ["phalanx", "claw", "vertebra", "fry"]
SHIPS = ["ilan", "nova", "suri", "watcher"]
MATTERS = ["bone", "porcelain", "copper", "rust", "metal", "cloth", "glass", "concrete", "skin", "strands"]
BOOKS = ["burst", "ink", "flame", "water"]
WALLS = ["flats", "offices", "tenement", "works", "stone", "roof"]


def webp(image, quality):
    out = io.BytesIO()
    image.save(out, "WEBP", quality=quality, method=6)
    return out.getvalue()


def opened(path):
    """A file of the game: its header, then its body."""
    with open(path, "rb") as f:
        data = f.read()
    size = struct.unpack("<I", data[:4])[0]
    return json.loads(data[4 : 4 + size]), data[4 + size :]


def corners(head, body):
    """The models of a file, as the corners that pack() receives."""
    for name, (scale, start, points, triangles, *_) in head.items():
        raw = np.frombuffer(body, [("p", "<i2", 3), ("s", "u1", 2), ("n", "i1", 4), ("u", "<u2", 2)], points, start)
        index = np.frombuffer(body, "<u2", triangles * 3, start + points * 16)
        u = raw["u"] / 65535
        yield name, np.c_[raw["p"] / 32767 * scale, raw["n"][:, :3] / 127, u[:, 0], 1 - u[:, 1], raw["n"][:, 3] / 127, raw["s"][:, 1] / 255][index]


def main(folder):
    path = lambda name: os.path.join(folder, name)
    head, body = opened("src/models/forge.bin")
    models = {k: v for k, v in corners(head, body) if len(head[k]) < 6}
    sheets, pixels = opened("src/models/textures.bin")
    kept = {(stack, layer): (planes, pixels[at : at + size]) for stack, layer, planes, at, size in sheets if planes}
    for f in sorted(os.listdir(folder)):
        if f.endswith(".pickle"):
            with open(path(f), "rb") as file:
                models.update(load(file))
    # Where each enemy finds its picture: its layer, then its corner when it shares it.
    foes = [f for f in FOES if os.path.exists(path(f"foe_{f}.pickle"))]
    small = [f for f in SMALL if os.path.exists(path(f"foe_{f}.pickle"))]
    layer = {f: i for i, f in enumerate(foes)}
    layer.update({f: len(foes) + i // 4 for i, f in enumerate(small)})
    hides = {}
    for f, i in layer.items():
        with open(path(f"foe_{f}.pickle"), "rb") as file:
            for part in load(file):
                hides[part] = i
                if f in small:
                    k = small.index(f) % 4
                    models[part][:, 6] = models[part][:, 6] / 2 + k % 2 / 2
                    models[part][:, 7] = models[part][:, 7] / 2 + (1 - k // 2) / 2
    for name, (_, _, points, triangles, *_) in pack(models, "src/models/forge.bin", hides, [k for k in models if k.split(".")[0] in SHIPS]).items():
        print(f"{name:16} {triangles:6} triangles {points:6} points")
    entries, body = [], b""

    def add(stack, layer, name, planes, quality, clean=False):
        nonlocal body
        if isinstance(name, str) and not os.path.exists(path(name)):
            planes, data = kept[stack, layer]
            entries.append([stack, layer, planes, len(body), len(data)])
            body += data
            return
        image = Image.open(path(name)).convert("RGB") if isinstance(name, str) else name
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
        print(f"{stack:8} {layer:3} {len(data):7}")

    for i, k in enumerate(SHIPS):
        add("skins", i, f"ship_{k}_colour.png", 1, 74)
        add("skins", i + 4, f"ship_{k}_relief.png", 3, 58)
    for i, k in enumerate(MATTERS):
        add("matters", i, f"matter_{k}.png", 3, 72)
    for i, k in enumerate(BOOKS):
        add("books", i, f"book_{k}.png", 3, 62, clean=True)
    for i, k in enumerate(WALLS):
        add("walls", i, f"wall_{k}.png", 3, 62)
    for kind, stack, planes, quality, side in (("colour", "hides", 1, 66, 512), ("relief", "reliefs", 3, 52, 384)):
        for f in foes:
            name = f"foe_{f}_{kind}.png"
            add(stack, layer[f], name if side == 512 else Image.open(path(name)).convert("RGB").resize((side, side), Image.LANCZOS), planes, quality)
        for i in range(0, len(small), 4):
            sheet = Image.new("RGB", (512, 512), (128, 128, 255))
            for k, f in enumerate(small[i : i + 4]):
                sheet.paste(Image.open(path(f"foe_{f}_{kind}.png")), (k % 2 * 256, k // 2 * 256))
            add(stack, len(foes) + i // 4, sheet.resize((side, side), Image.LANCZOS), planes, quality)
    head = json.dumps(entries, separators=(",", ":")).encode()
    head += b" " * (-len(head) % 4)
    with open("src/models/textures.bin", "wb") as f:
        f.write(struct.pack("<I", len(head)) + head + body)
    print("textures", len(body) + len(head) + 4)
    # A body that has changed bends another way: the hand of the engraver follows by itself.
    engrave.main([])


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]))
