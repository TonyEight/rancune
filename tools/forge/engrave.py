"""The hand of the engraver: which way the pen goes on every body and every hull.

Usage: python tools/forge/engrave.py [name of a body]..., with numpy, scipy, pillow, libigl and opencv-python-headless.
It reads what the game already carries, src/models/forge.bin and textures.bin, and adds a small picture to each relief.
Neither Blender nor a work folder: a few seconds for everything. pack.py calls it at the end.

Only the directions travel, about one kilobyte a body. The game pulls the strokes along them when it opens (COMB in
textures.js), then lays them in the shadows of the moment (engrave() in shaders.js).
"""
import io
import json
import struct
import sys

import cv2
import igl
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter

FORGE, TEXTURES = "src/models/forge.bin", "src/models/textures.bin"
#: Side of the picture where the triangles are laid, side of the one that travels, and its quality.
SIDE, WAY, QUALITY = 256, 48, 70
POINT = [("p", "<i2", 3), ("s", "u1", 2), ("n", "i1", 4), ("u", "<u2", 2)]


def opened(path):
    """A file of the game: its header, then its body."""
    with open(path, "rb") as f:
        data = f.read()
    size = struct.unpack("<I", data[:4])[0]
    return json.loads(data[4 : 4 + size]), data[4 + size :]


def bending(points, faces):
    """For each triangle, the direction in which the surface bends most: a stroke goes round a form, not along it."""
    # A seam cuts the mesh in two where the form goes on: the points are joined again first.
    joined, back = np.unique(np.round(points, 3), axis=0, return_inverse=True)
    whole = back.reshape(-1)[faces]
    good = (whole[:, 0] != whole[:, 1]) & (whole[:, 1] != whole[:, 2]) & (whole[:, 0] != whole[:, 2])
    first, second, k1, k2, *_ = igl.principal_curvature(joined.astype(np.float64), whole[good].astype(np.int64), 5)
    way = np.nan_to_num(np.where((np.abs(k1) >= np.abs(k2))[:, None], first, second))[whole]
    # A direction has no sign: the three corners are turned the same way before they are added.
    way *= np.sign(np.einsum("tki,ti->tk", way, way[:, 0]) + 1e-9)[:, :, None]
    return way.mean(1), good


def lay(side, points, faces, uv, field, known):
    """Lays the directions of one body on its picture, as double angles."""
    way, good = bending(points, faces)
    edge = np.stack([points[faces[:, 1]] - points[faces[:, 0]], points[faces[:, 2]] - points[faces[:, 0]]], 2)
    place = uv[faces] * side
    turn = np.stack([place[:, 1] - place[:, 0], place[:, 2] - place[:, 0]], 2)
    flat = np.einsum("tij,tj->ti", turn, np.einsum("tij,tj->ti", np.linalg.pinv(edge), way))
    long_ = np.hypot(*flat.T)
    for t in np.flatnonzero(good & (long_ > 1e-7)):
        x, y = flat[t] / long_[t]
        corners = np.round(place[t] * 8).astype(np.int32)
        for plane, value in zip(field, (x * x - y * y, 2 * x * y)):
            cv2.fillConvexPoly(plane, corners, float(value), shift=3)
        cv2.fillConvexPoly(known, corners, 1.0, shift=3)


def soft(field, known):
    """Carries the directions past the edge of each piece, and keeps them small: they turn slowly."""
    near = distance_transform_edt(known == 0, return_distances=False, return_indices=True)
    planes = [cv2.resize(gaussian_filter(p[near[0], near[1]], SIDE / 70), (WAY, WAY), interpolation=cv2.INTER_AREA) for p in field]
    strength = np.maximum(np.hypot(*planes), 1e-4)
    return np.concatenate([p / strength for p in planes])


def main(only):
    head, body = opened(FORGE)
    entries, pixels = opened(TEXTURES)
    sheets, hull = {}, {"ilan": 4, "nova": 5, "suri": 6, "watcher": 7}
    for name, (scale, start, count, triangles, _, *hide) in head.items():
        where = ("reliefs", hide[0]) if hide else ("skins", hull[name.split(".")[0]]) if name.split(".")[0] in hull else None
        if not where:
            continue
        raw = np.frombuffer(body, POINT, count, start)
        faces = np.frombuffer(body, "<u2", triangles * 3, start + count * 16).reshape(-1, 3).astype(np.int64)
        sheets.setdefault(where, []).append((name, raw["p"] / 32767 * scale, faces, raw["u"] / 65535))
    drawn = {}
    for where, parts in sheets.items():
        if only and not any(name.split(".")[0] in only for name, *_ in parts):
            continue
        field, known = np.zeros((2, SIDE, SIDE), np.float32), np.zeros((SIDE, SIDE), np.float32)
        for _, points, faces, uv in parts:
            lay(SIDE, points, faces, uv, field, known)
        drawn[where] = soft(field, known)
    kept, out, weight = [], b"", 0
    for stack, layer, planes, at, size in entries:
        if planes or (stack, layer) not in drawn:
            kept.append([stack, layer, planes, len(out), size])
            out += pixels[at : at + size]
    for (stack, layer), grey in drawn.items():
        file = io.BytesIO()
        Image.fromarray((grey * 127 + 127.5).round().astype(np.uint8)).save(file, "WEBP", quality=QUALITY, method=6)
        kept.append([stack, layer, 0, len(out), file.tell()])
        out += file.getvalue()
        weight += file.tell()
    text = json.dumps(kept, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    with open(TEXTURES, "wb") as f:
        f.write(struct.pack("<I", len(text)) + text + out)
    print(f"{len(drawn)} pictures of directions, {weight} bytes")


if __name__ == "__main__":
    main(sys.argv[1:])
