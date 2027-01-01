"""Says which points of a body move, how much and when: two bytes that the normal of a dressed body leaves empty.

Usage: python tools/forge/joints.py
Writes them again in src/models/forge.bin, without Blender. pack() of shapes.py calls joints() at every new sculpture.
The hinge each body turns around, and how wide, is in src/js/joints.js: the same names there and here.
"""
import numpy as np


def ramp(a, b, x):
    """From 0 at a to 1 at b, without a corner."""
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def weaver(x, y):
    """Eight needles, one after the other, and a trunk that stays."""
    a = abs(x)
    return np.where(y > 0.5, ramp(0.45, 0.8, a), ramp(0.24, 0.7, a)) * np.sign(x), np.arctan2(y - 0.1, a) * 0.9


def eel(x, y):
    """Two jaws and two fins. The throat between the jaws hardly opens, or it would stretch like a cloth."""
    jaw = ramp(0.02, -0.55, y) * ramp(0.05, 0.24, abs(x))
    fin = ramp(0.35, 0.6, abs(x)) * (y > 0.15) * 0.9
    return np.maximum(jaw, fin) * np.sign(x), np.where(y > 0.15, 0.5, 0.0)


def pilgrim(x, y):
    """The ribs open from below, like a cage; the halo stays."""
    a = abs(x)
    return ramp(0.34, 0.95, a) * ramp(0.9, -0.9, y) * np.sign(x), np.arctan2(y - 0.2, a) * 0.7


def thief(x, y):
    """Claws and legs, under the net."""
    a = abs(x)
    return ramp(0.42, 0.9, a) * (y < 0.45) * np.sign(x), np.arctan2(y, a) * 1.1


def fry(x, y):
    """A wave that runs from the neck to the tail."""
    return ramp(-0.15, 1.0, y), -y * 0.45


def soul(x, y):
    """Hangs from the neck: the hair floats one way, the knees swing the other, later."""
    return ramp(0.35, 1.1, y) - 0.45 * ramp(0.25, -0.7, y), np.where(y > 0.35, -0.5 * y, 0.35)


def ferrier(x, y):
    """Leans on the oar: the lamp goes far, the hood a little, the boat not at all."""
    return np.maximum(0.5 * ramp(-0.35, 0.9, y), ramp(0.3, 0.75, x) * ramp(0.12, 0.45, y)), np.zeros_like(x)


def moored(x, y):
    """The free arm calls. Whatever the rope holds does not move."""
    return ramp(0.44, 0.66, x) * ramp(0.1, 0.3, y) * np.where((y > 0.8) & (x < 0.66), 0, 1), np.zeros_like(x)


JOINTS = {f.__name__: f for f in (weaver, eel, pilgrim, thief, fry, soul, ferrier, moored)}


def joints(name, p):
    """Two signed bytes per point: its share of the turn (negative on the left of the body), and its delay in the swing."""
    share, delay = JOINTS[name](p[:, 0], p[:, 1])
    return np.round(np.clip(np.stack([share, delay / np.pi], 1), -1, 1) * 127).astype("i1")


if __name__ == "__main__":
    import json
    import struct

    path = "src/models/forge.bin"
    with open(path, "rb") as f:
        data = bytearray(f.read())
    size = struct.unpack("<I", data[:4])[0]
    for name, (scale, start, points, *_) in json.loads(data[4 : 4 + size]).items():
        if name in JOINTS:
            raw = np.frombuffer(data, [("p", "<i2", 3), ("s", "u1", 2), ("n", "i1", 4), ("u", "<u2", 2)], points, 4 + size + start)
            raw["n"][:, :2] = joints(name, raw["p"] / 32767 * scale)
    with open(path, "wb") as f:
        f.write(data)
