"""The enemies that come from the water: a mine, a stevedore, a wrecker, a ferryman, a fish, a moray and the drowned."""
import math

import numpy as np
from scipy.spatial import cKDTree

from coats import BONE, both, brass, cloth, enamel, leather, lit, old_bone, rope, scrolls, skin, skull, steel, wood
from flesh import Part, around, ball, bezier, blade, brick, cells, cut, fbm, human, lathe, mirror, mix, near, rod, smax, smin, solid, spin, spline, step, strands, taper, turned, vec


def lamp(at, r, tone=(1, 1, 1), keep=70, grain=0.010):
    """Something that shines."""
    at, r = vec(*at), np.broadcast_to(np.array(r, float), 3)
    return lit(solid(lambda p: ball(p, at, r), at - r * 1.3, at + r * 1.3, grain, shine=0, glow=1.0, keep=keep, detail=0.3), tone)


def buoy():
    """A mine of the harbour, orange under the rust, and the skull of the last one who touched it."""
    c = vec(0, -0.12, 0)

    def ball_(p):
        d = p - c
        r = np.linalg.norm(d, axis=-1)
        f = r - 0.60
        lat, lon = np.arcsin(np.clip(d[..., 1] / (r + 1e-9), -1, 1)), np.arctan2(d[..., 0], d[..., 2])
        # Plates that overlap, a belt, and rivets along each joint.
        f = f - 0.010 * (np.sin(lon * 3 + (lat > 0) * 1.05) > 0)
        # The belt stops on both sides of the skull.
        r_ = r + 0.2 * (np.abs(lon) < 0.62)
        f = smin(f, np.maximum(np.abs(r_ - 0.615) - 0.030, np.abs(d[..., 1]) - 0.052), 0.01)
        return smin(f, np.maximum(np.abs(np.hypot(d[..., 0], d[..., 2]) + (r_ - r) - 0.645) - 0.016, np.abs(np.abs(d[..., 1]) - 0.045) - 0.012), 0.006)

    shell = solid(ball_, (-0.72, -0.80, -0.72), (0.72, 0.56, 0.72), 0.0118, 0.4, shine=0.55, keep=1200, detail=1.2)
    d = shell.v - c
    lat, lon = np.arcsin(np.clip(d[:, 1] / np.linalg.norm(d, axis=1), -1, 1)), np.arctan2(d[:, 0], d[:, 2])
    dots = lambda u, w, n: np.hypot(((u * n) % 1 - 0.5) / n, w)
    seam = np.abs(((lon * 3 + (lat > 0) * 1.05) / math.pi) % 1 - 0.5) - 0.5
    rivet = np.minimum(dots(lat / math.pi, (np.abs(seam) - 0.045) * 0.33 * np.cos(lat), 30), dots(lon / (2 * math.pi), np.abs(lat) * 0.16 - 0.0, 40) + 9 * (np.abs(lat) > 0.09))
    shell.carve(0.018 * step(0.0105, 0.004, rivet) - 0.012 * step(0.012, 0.004, np.abs(seam)) * (np.abs(lat) > 0.09))
    enamel(shell, (0.86, 0.27, 0.045), 3, 0.62)
    band = step(0.10, 0.09, np.abs(lat - 0.46)) * (d[:, 2] < 0.45)
    shell.paint((0.86, 0.83, 0.74), band * 0.75 * step(0.3, 0.6, fbm(shell.v, 9, 4, 2)))
    weed = step(0.55, 0.75, fbm(shell.v, 4, 4, 9) + 0.35 * step(-0.2, -1.1, lat))
    shell.paint((0.045, 0.12, 0.055), 0.85 * weed).carve(0.014 * weed * fbm(shell.v, 24, 3, 4))
    parts = [shell]
    face = solid(lambda p: skull((p - (0, -0.10, 0.36)) / 0.92, 0.03) * 0.92, (-0.36, -0.68, 0.20), (0.36, 0.40, 0.86), 0.0075, 0.5, shine=0.35, keep=1500, detail=1.35)
    parts.append(old_bone(face, 9, vec(0.72, 0.64, 0.45), 1.0).paint((0.30, 0.10, 0.03), 0.5 * step(0.5, 0.8, fbm(face.v * (1, 0.3, 1), 9, 3, 5))))
    ways = [(1, 0.1, 0.25), (-1, 0.1, 0.25), (0.62, -0.72, 0.45), (-0.62, -0.72, 0.45), (0, -1, 0.05), (0.55, 0.1, -0.85), (-0.55, 0.1, -0.85), (0.80, 0.66, 0), (-0.80, 0.66, 0)]
    for i, w in enumerate(ways):
        w = vec(*w) / np.linalg.norm(w)

        def horn(p):
            q = p - c
            h = q @ w
            r = np.linalg.norm(q - h[..., None] * w, axis=-1)
            f = np.maximum(r - np.interp(h, (0.56, 0.62, 0.66, 0.70, 0.76, 0.80, 1.10), (0.155, 0.150, 0.115, 0.118, 0.100, 0.086, 0.004)), 0.54 - h) * 0.85
            return f

        lo = np.minimum(c + w * 0.5, c + w * 1.12) - 0.17
        hi = np.maximum(c + w * 0.5, c + w * 1.12) + 0.17
        t = solid(horn, lo, hi, 0.0105, 0.4, shine=0.75, keep=120, detail=0.7 if w[2] > -0.5 else 0.4)
        h = (t.v - c) @ w
        t.carve(0.006 * np.sin(h * 210) * step(0.80, 0.84, h) * step(1.05, 0.98, h))
        parts.append(steel(t, (0.30, 0.29, 0.30), 0.75, i).paint((0.75, 0.70, 0.62), 0.5 * step(0.98, 1.10, h)))

    def cage(p):
        s, _ = around(p, 4, turn=0.78)
        f = blade(s, bezier((0, 0.44, 0.25), (0, 0.80, 0.24), (0, 1.12, 0.02)), 0.026, 0.8, 0)
        r = np.hypot(p[..., 0], p[..., 2])
        for h, w in ((0.50, 0.245), (0.72, 0.215), (0.90, 0.135)):
            f = smin(f, np.hypot(r - w, p[..., 1] - h) - 0.017, 0.01)
        f = np.minimum(f, np.maximum(r - 0.105, np.abs(p[..., 1] - 0.55) - 0.045))
        return smin(f, ball(p, (0, 1.12, 0), 0.042), 0.02)

    parts.append(steel(solid(cage, (-0.32, 0.40, -0.32), (0.32, 1.2, 0.32), 0.0095, 0.3, shine=0.7, keep=700, detail=0.8), (0.36, 0.34, 0.33), 0.6, 4))
    parts.append(rope([(0.64, -0.02, -0.1), (0.60, -0.20, 0.32), (0.22, -0.52, 0.60), (-0.32, -0.46, 0.56), (-0.66, -0.10, 0.16), (-0.62, 0.05, -0.24)], 0.040, 260))
    return [*parts, lamp((0, 0.72, 0), (0.095, 0.13, 0.095), keep=90), lamp((0.124, -0.123, 0.585), 0.045), lamp((-0.124, -0.123, 0.585), 0.045)]


C, T = math.cos(0.92), math.sin(0.92)


def flat(v):
    """A point of the door as the workshop saw it: lying flat, x to the right, y up, z towards us."""
    d = v - vec(0, -0.62, 0.22)
    return np.stack([d[..., 0], d[..., 1] * C + d[..., 2] * T, -d[..., 1] * T + d[..., 2] * C], -1)


def bearer():
    """A stevedore, drowned and still at work, behind the watertight door that he tore from a ship."""

    def plate(p):
        q = flat(p)
        x, y, z = q[..., 0], q[..., 1], q[..., 2] + 0.16 * q[..., 0] ** 2
        edge = ((np.abs(x) / 1.36) ** 4 + (np.abs(y) / 0.80) ** 4) ** 0.25
        f = np.maximum((edge - 1) * 0.62, np.abs(z) - 0.045)
        f = smin(f, np.maximum(np.abs((edge - 0.93) * 0.70) - 0.045, np.abs(z - 0.03) - 0.055), 0.015)
        # Stiffeners pressed in the plate, and the hole of a shell with its lips turned out.
        for b in (-0.98, 0.98):
            f = smin(f, np.maximum(np.abs(x - b * 0.62) - 0.040, np.maximum(np.abs(y) - 0.58, np.abs(z - 0.05) - 0.030)), 0.02)
        f = smin(f, np.maximum(np.abs(np.hypot(x, y) - 0.44) - 0.035, np.abs(z - 0.05) - 0.030), 0.015)
        hole = np.hypot(x - 0.92, y + 0.28) + 0.05 * (fbm(p, 9, 3, 2) - 0.5)
        f = smin(f, np.hypot(hole - 0.115, z - 0.06) - 0.022, 0.03)
        return smax(f, 0.088 - hole, 0.02)

    def wheel(p):
        q = flat(p)
        x, y, z = q[..., 0], q[..., 1], q[..., 2] + 0.16 * q[..., 0] ** 2 - 0.20
        r, a = np.hypot(x, y), np.arctan2(y, x)
        f = np.hypot(r - 0.33, z) - 0.036 - 0.007 * np.cos(a * 24)
        k = np.abs((a / math.pi * 2.5 + 0.5) % 1 - 0.5) * math.pi / 2.5 * r
        f = smin(f, np.maximum(np.hypot(k, z + 0.03 - 0.03 * r / 0.33) - 0.024, r - 0.33), 0.02)
        f = smin(f, np.maximum(r - 0.075, np.abs(z + 0.04) - 0.075), 0.015)
        return smin(f, ball(np.stack([x, y, z], -1), (0, 0, 0.035), 0.040), 0.01)

    def dogs(p):
        q = flat(p)
        f = np.full(q.shape[:-1], 9.0)
        for x0, y0, a in ((-1.02, 0.42, 0.5), (1.02, 0.42, -0.5), (-1.08, -0.32, -0.4), (0.35, 0.60, 0.1), (-0.35, 0.60, -0.1), (0.35, -0.60, 0.1), (-0.35, -0.60, -0.1)):
            z = q[..., 2] + 0.16 * q[..., 0] ** 2
            x, y = q[..., 0] - x0, q[..., 1] - y0
            u, v = x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a)
            f = np.minimum(f, np.maximum(np.hypot(u, v) - 0.055, np.abs(z - 0.09) - 0.050))
            f = np.minimum(f, np.maximum(np.maximum(np.abs(u) - 0.024, np.abs(v + 0.10) - 0.13), np.abs(z - 0.125) - 0.020))
        return f

    lo, hi = (-1.42, -1.30, -0.55), (1.42, 0.30, 1.0)
    door = solid(plate, lo, hi, 0.0150, 0.5, shine=0.5, keep=1300, name="door", detail=1.15)
    q = flat(door.v)
    x, y = q[:, 0], q[:, 1]
    edge = ((np.abs(x) / 1.36) ** 4 + (np.abs(y) / 0.80) ** 4) ** 0.25
    a = np.arctan2(y / 0.80, x / 1.36)
    front = door.n @ vec(0, -T, C) > 0.3
    k = np.hypot(((a / (2 * math.pi) * 44) % 1 - 0.5) * 2 * math.pi / 44 * np.hypot(x, y), (edge - 0.93) * 0.8)
    door.carve(0.022 * step(0.027, 0.012, k) * front + 0.010 * (fbm(door.v, 3.2, 3, 5) - 0.5))
    enamel(door, (0.21, 0.33, 0.33), 2, 0.70)
    slash = ((x + y * 0.9) * 3.4) % 1
    warn = front * step(0.045, 0.035, np.abs(np.hypot(x, y) - 0.545)) * step(0.3, 0.45, fbm(door.v, 8, 4, 3))
    door.paint(np.where((slash > 0.5)[:, None], vec(0.90, 0.62, 0.06), vec(0.03, 0.03, 0.03)), warn * 0.95)
    door.paint((0.86, 0.84, 0.76), front * 0.8 * step(0.30, 0.45, fbm(door.v, 9, 4, 13)) * ((np.abs(y - 0.02) < 0.16) & ((np.abs(np.hypot(x + 0.95, (y - 0.02) * 0.75) - 0.085) < 0.020) | (np.abs(x + 0.74) < 0.018))))
    gash = np.min([np.abs((x - x0) * math.cos(b) + (y - y0) * math.sin(b)) + 0.05 * step(0.10, 0.26, np.abs(-(x - x0) * math.sin(b) + (y - y0) * math.cos(b))) for x0, y0, b in ((0.55, 0.30, 0.8), (0.63, 0.28, 0.8), (0.71, 0.24, 0.8), (-0.55, -0.40, 2.2))], 0)
    door.paint((0.72, 0.74, 0.76), front * step(0.011, 0.004, gash)).carve(-0.012 * front * step(0.012, 0.004, gash))
    handle = solid(wheel, (-0.42, -1.10, -0.05), (0.42, -0.15, 0.85), 0.0115, 0.3, shine=0.7, keep=520, name="door")
    enamel(handle, (0.62, 0.055, 0.035), 5, 0.6)
    lever = steel(solid(dogs, lo, hi, 0.0145, 0.2, shine=0.75, keep=520, name="door", detail=0.8), (0.38, 0.38, 0.38), 0.6, 3)
    s = 0.172
    v, tri, at = human(dict(sex="male", age=45, origin={"caucasian": 0.6, "african": 0.4}, muscle=1.0, weight=0.35), both({"upperarm01": [("z", 14)], "lowerarm01": [("x", 8)]}) | {"head": [("x", 16)], "neck01": [("x", 12)]})
    v = v * s * (1.06, 1, 1.08) + (0, -0.60, -0.12)
    v, tri = cut(v, tri, v[:, 1] > -1.05)
    man = skin(Part(v, tri, shine=0.5, keep=2500, detail=1.25, name="bearer.bare"), (0.33, 0.42, 0.42), 4, 0.7)
    eye = {k: at[f"eye.{k}"] * s * (1.06, 1, 1.08) + (0, -0.60, -0.12) for k in "LR"}
    for e in eye.values():
        man.paint((0.015, 0.02, 0.025), 0.95 * step(0.085, 0.035, np.linalg.norm((man.base - e) * (1, 1.5, 0.7), axis=1)))
    tattoo = np.abs(np.hypot(np.abs(man.base[:, 0]) - 0.22, (man.base[:, 1] - 0.20) * 1.1) - 0.085)
    man.paint((0.05, 0.09, 0.14), 0.75 * step(0.013, 0.006, tattoo) * (man.n[:, 2] > 0))
    parts = [door, handle, lever, man]

    def hook(p):
        q = mirror(p)
        c = spline([(0.40, 0.36, 0.05), (0.50, 0.68, -0.10), (0.63, 0.98, -0.14), (0.57, 1.24, -0.12), (0.40, 1.25, -0.10), (0.36, 1.08, -0.08)], 160)
        f = blade(q, c, lambda t: 0.046 * (1 - 0.85 * t**3), 0.85)
        return smin(f, np.hypot(np.hypot(q[..., 0] - 0.44, q[..., 1] - 0.47) - 0.075, q[..., 2] + 0.02) - 0.022, 0.01)

    parts.append(steel(solid(hook, (-0.72, 0.30, -0.26), (0.72, 1.34, 0.12), 0.0115, 0.3, shine=0.85, keep=460, name="bearer.bare", detail=0.7), (0.42, 0.42, 0.43), 0.5, 6))
    chest = cKDTree(man.base)
    for k in (-1, 1):
        way = spline([(k * 0.42, 0.62, -0.10), (k * 0.33, 0.62, 0.05), (k * 0.10, 0.28, 0.25), (-k * 0.16, -0.10, 0.22), (-k * 0.34, -0.36, 0.08)], 160)
        i = chest.query(way)[1]
        way = man.base[i] + 0.018 * man.n[i]
        way = np.stack([np.convolve(np.pad(way[:, j], 6, mode="edge"), np.ones(13) / 13, "valid") for j in range(3)], 1)
        belt = solid(lambda p: blade(p, way, 0.052, 0.45), way.min(0) - 0.08, way.max(0) + 0.08, 0.0088, 0.4, shine=0.4, keep=170, name="bearer.bare", detail=0.9)
        parts.append(leather(belt, seed=3 + k))
    ring = brass(solid(lambda p: np.hypot(np.hypot(p[..., 0], p[..., 1] - 0.12) - 0.070, p[..., 2] - float(man.base[chest.query((0, 0.12, 0.4))[1]][2]) - 0.02) - 0.018, (-0.12, 0.0, 0.0), (0.12, 0.24, 0.5), 0.0070, shine=0.9, keep=110, name="bearer.bare", detail=0.8), 2)
    parts.append(ring)
    for e in eye.values():
        p = lamp(e + (0, 0, 0.022), (0.036, 0.020, 0.024), keep=50, grain=0.006)
        p.name = "bearer.bare"
        parts.append(p)
    return parts


def thief():
    """A wrecker: a crab as large as a boat, one claw turned into a hook, and on its back a net full of what it took."""

    def shell(p):
        q = mirror(p)
        f = ball(p, (0, -0.20, 0.04), (0.68, 0.33, 0.30))
        f = smin(f, ball(p, (0, -0.10, 0.14), (0.42, 0.22, 0.22)), 0.06)
        f = smin(f, blade(q, bezier((0.10, -0.06, 0.32), (0.40, 0.04, 0.30), (0.74, -0.04, 0.10)), 0.050, 0.8), 0.05)
        for j in range(6):
            t = j / 5
            c = vec(0.70 - 0.30 * t, -0.16 - 0.25 * t, 0.12 + 0.10 * t)
            f = smin(f, blade(q, bezier(c, c + (0.07, -0.03, 0.03), c + (0.12, 0.0, 0.05)), taper(0.040, 0.4), 0.9), 0.02)
        # The mouth, and the two hollows where the eyes stand.
        f = smax(f, -ball(q, (0.20, -0.42, 0.28), (0.09, 0.06, 0.09)), 0.02)
        return smin(f, brick(q, (0.055, -0.50, 0.20), (0.050, 0.07, 0.05), 0.02), 0.012)

    red, pale = vec(0.52, 0.13, 0.07), vec(0.80, 0.58, 0.38)

    def crust(p, seed):
        """Shell of a crab: grains on top, spots, pale below."""
        d, _ = cells(p.v, 15, seed)
        grain = step(0.0, 0.026, d) * step(0.35, 0.65, fbm(p.v, 3, 3, seed))
        p.carve(0.016 * grain + 0.006 * (fbm(p.v, 8, 4, seed + 1) - 0.5))
        low = p.soft(p.curve(24), 6)
        p.colour[:] = mix(red * 0.55, red * 1.35, fbm(p.v, 4, 4, seed + 2))
        p.paint(pale, 0.75 * step(0.55, 0.95, grain) * step(0.2, 0.9, fbm(p.v, 2, 2, seed + 3)) + 0.55 * step(0.0, -0.8, p.n[:, 1]))
        p.paint((0.20, 0.05, 0.20), 0.45 * step(0.55, 0.75, fbm(p.v, 2.3, 4, seed + 4)))
        return p.paint((0.045, 0.012, 0.015), 0.85 * step(-0.05, -1.0, low)).paint((0.98, 0.78, 0.56), 0.4 * step(0.15, 1, p.curve(4)))

    body = crust(solid(shell, (-0.95, -0.66, -0.30), (0.95, 0.20, 0.46), 0.0105, 0.4, shine=0.6, keep=1300, detail=1.25), 1)
    parts = [body]
    for i, (y, out, down) in enumerate(((0.00, 1.16, -0.20), (-0.18, 1.22, -0.62), (-0.34, 1.02, -0.98))):
        a, knee, foot = vec(0.48, y - 0.10, 0), vec(out * 0.70, y + 0.22 - 0.10 * i, -0.06), vec(out, down, 0.02)
        mid = knee + (foot - knee) * 0.40 + (0.13, 0.05, 0)

        def leg(p):
            f = blade(p, bezier(a, (a + knee) / 2 + (0, 0.10, 0.02), knee), lambda t: 0.062 + 0.022 * t, 0.8)
            f = np.minimum(f, blade(p, bezier(knee + (0.01, 0, 0), (knee + mid) / 2 + (0.03, 0.02, 0), mid), lambda t: 0.066 - 0.012 * t, 0.8))
            f = np.minimum(f, blade(p, bezier(mid, (mid + foot) / 2 + (0.05, 0, 0), foot), taper(0.056, 0.2, 0.7), 0.8))
            for j in range(4):
                b = bezier(a, (a + knee) / 2 + (0, 0.10, 0.02), knee)[40 + j * 30]
                f = smin(f, blade(p, bezier(b, b + (0, 0.07, 0.01), b + (0.03, 0.12, 0.01)), taper(0.020, 0.4)), 0.012)
            return f

        g = crust(solid(leg, (0.30, min(down, y) - 0.12, -0.18), (out + 0.18, y + 0.42, 0.18), 0.0108, 0.4, shine=0.55, keep=270, detail=0.8), 4 + i)
        parts += [g, g.twin()]

    def arm(p):
        f = blade(p, bezier((0.46, -0.30, 0.15), (0.80, -0.32, 0.28), (0.90, -0.52, 0.32)), lambda t: 0.090 + 0.035 * t, 0.9)
        f = np.minimum(f, ball(p, (0.86, -0.66, 0.32), (0.150, 0.165, 0.12)))
        hook = blade(p, bezier((0.86, -0.74, 0.32), (1.12, -1.26, 0.34), (0.42, -1.46, 0.34), (0.24, -0.98, 0.30)), taper(0.165, 0.10, power=0.8), 0.6)
        for j in range(5):
            b = bezier((0.86, -0.74, 0.32), (1.12, -1.26, 0.34), (0.42, -1.46, 0.34), (0.24, -0.98, 0.30))[56 + j * 17]
            hook = smin(hook, ball(p, b + (-0.01, 0.085 - 0.011 * j, 0), (0.034, 0.034, 0.030)), 0.02)
        f = smin(f, hook, 0.03)
        return np.minimum(f, blade(p, bezier((0.76, -0.78, 0.32), (0.56, -0.86, 0.34), (0.50, -1.08, 0.32)), taper(0.085), 0.7))

    big = crust(solid(arm, (0.12, -1.56, 0.10), (1.20, -0.16, 0.50), 0.0105, 0.4, shine=0.65, keep=900, detail=1.15), 8)
    big.paint((0.10, 0.03, 0.035), 0.85 * step(-1.05, -1.36, big.v[:, 1] + 0.3 * (big.v[:, 0] < 0.4) * -1 + 0.1 * (fbm(big.v, 5, 3, 2) - 0.5)))
    parts.append(big)

    def pincer(p):
        f = blade(p, bezier((-0.44, -0.32, 0.15), (-0.68, -0.44, 0.26), (-0.62, -0.62, 0.30)), lambda t: 0.070 + 0.02 * t, 0.9)
        f = np.minimum(f, ball(p, (-0.57, -0.76, 0.30), (0.105, 0.135, 0.085)))
        f = smin(f, blade(p, bezier((-0.60, -0.82, 0.30), (-0.72, -1.04, 0.30), (-0.46, -1.16, 0.28)), taper(0.072, 0.2), 0.75), 0.02)
        return np.minimum(f, blade(p, bezier((-0.50, -0.84, 0.30), (-0.42, -0.98, 0.31), (-0.44, -1.14, 0.28)), taper(0.056, 0.2), 0.75))

    parts.append(crust(solid(pincer, (-0.86, -1.24, 0.08), (-0.34, -0.20, 0.46), 0.0098, 0.4, shine=0.65, keep=380), 9))
    mid = vec(0, 0.44, -0.10)

    def net(p):
        d = (p - mid) / vec(1.0, 1.05, 0.85)
        s = np.linalg.norm(d, axis=-1)
        a, b = np.arctan2(d[..., 0], d[..., 2]), d[..., 1] / 0.56
        lat = np.arcsin(np.clip(b, -1, 1))
        u, w = a * 5 / math.pi, lat * 3.0
        round_ = np.cos(lat) * 0.56 * math.pi / 5
        k = np.minimum(np.abs((u + w + 0.5) % 1 - 0.5), np.abs((u - w + 0.5) % 1 - 0.5)) * round_ * 0.78
        knot = np.hypot(np.abs((u + w + 0.5) % 1 - 0.5), np.abs((u - w + 0.5) % 1 - 0.5)) * round_
        f = np.hypot(k, s - 0.56) - 0.0185
        f = np.minimum(f, np.hypot(knot, s - 0.565) - 0.034)
        return np.maximum(f * 0.8, np.abs(d[..., 1]) - 0.54)

    mesh = solid(net, (-0.62, -0.16, -0.64), (0.62, 1.06, 0.44), 0.0118, 0.3, shine=0.1, keep=2300, detail=0.8)
    mesh.colour[:] = mix(vec(0.10, 0.065, 0.035), vec(0.50, 0.38, 0.22), fbm(mesh.v, 12, 3, 3))
    mesh.shade(0.7 + 0.5 * (np.sin(mesh.v @ vec(120, 160, 90)) > 0))
    lines = []
    for way in (-1, 1):
        for m in range(10):
            w = np.arange(-3.75, 3.76, 0.5)
            lat, a = w / 3.0, (m + way * w) * math.pi / 5
            lines.append(mid + np.stack([np.cos(lat) * np.sin(a), np.sin(lat), np.cos(lat) * np.cos(a)], 1) * (0.56, 0.588, 0.476))
    mesh.low = strands(lines, 0.026)
    parts += [mesh, rope([(-0.10, 0.94, -0.02), (0.06, 1.02, 0.02), (0.05, 1.12, -0.08), (0.20, 1.22, -0.04), (0.24, 1.10, 0.02)], 0.040, 150)]
    # What it took: a watch, a helm, a boot, a crown, lit by the names inside.
    loot = []
    clock = lathe([(-0.035, 0.0001), (-0.035, 0.15), (0.0, 0.17), (0.03, 0.155), (0.022, 0.14), (0.022, 0.0001)], 90, shine=0.9, keep=170, detail=0.8).move((-0.20, 0.36, 0.22), turn=spin("x", 80))
    r = np.hypot(clock.v[:, 0] + 0.20, clock.v[:, 1] - 0.36)
    brass(clock, 3).paint((0.92, 0.88, 0.76), step(0.140, 0.134, r) * (clock.v[:, 2] > 0.2))
    a = np.arctan2(clock.v[:, 0] + 0.20, clock.v[:, 1] - 0.36)
    clock.paint((0.03, 0.02, 0.02), (clock.v[:, 2] > 0.2) * np.maximum(step(0.2, 0.1, np.abs((a / math.pi * 6 + 0.5) % 1 - 0.5)) * step(0.10, 0.105, r) * step(0.132, 0.126, r), step(0.010, 0.005, np.abs(clock.v[:, 0] + 0.20 - 0.4 * (clock.v[:, 1] - 0.36))) * (r < 0.10) * (clock.v[:, 1] > 0.36)))
    loot.append(clock)

    def crown(p):
        q = turned(p, "x", 0.5, (0.18, 0.62, 0.10))
        d = q - (0.18, 0.62, 0.10)
        r, a = np.hypot(d[..., 0], d[..., 2]), np.arctan2(d[..., 0], d[..., 2])
        top = 0.05 + 0.10 * np.abs(((a / (2 * math.pi) * 7) % 1) - 0.5) * 2
        return np.maximum(np.maximum(np.abs(r - 0.15 - 0.15 * d[..., 1]) - 0.012, d[..., 1] - top), -0.09 - d[..., 1]) * 0.8

    loot.append(brass(solid(crown, (-0.06, 0.42, -0.14), (0.42, 0.86, 0.36), 0.0082, 0.3, shine=1.0, keep=230, detail=0.7), 6))
    parts += loot
    parts += [lamp((0.02, 0.44, -0.02), (0.20, 0.22, 0.18), (1, 0.85, 0.6), 120, 0.02), lamp((0.24, 0.24, 0.06), 0.12, (1, 0.85, 0.6), 80, 0.014), lamp((-0.10, 0.72, 0.0), 0.12, (1, 0.85, 0.6), 80, 0.014)]
    for k in (-1, 1):
        stalk = crust(solid(lambda p: blade(p, bezier((k * 0.16, -0.42, 0.24), (k * 0.19, -0.56, 0.36), (k * 0.18, -0.66, 0.39)), 0.030, 1.0), (k * 0.17 - 0.08, -0.74, 0.18), (k * 0.17 + 0.08, -0.36, 0.46), 0.008, shine=0.6, keep=70, detail=0.5), 11)
        parts += [stalk, lamp((k * 0.18, -0.70, 0.40), 0.052)]
    return parts


def ferrier():
    """The one who takes them back: a hood with nobody under it, standing in a boat, an oar and its lamp."""

    def robe(p):
        y = p[..., 1]
        x, z = p[..., 0], p[..., 2] * 1.30
        r, a = np.hypot(x, z), np.arctan2(x, z)
        out = np.interp(y, (-1.05, -0.60, -0.10, 0.28, 0.46, 0.60), (0.50, 0.41, 0.31, 0.35, 0.23, 0.10))
        fold = 0.070 * np.cos(a * 8 + 6 * fbm(p * (1, 0.5, 1), 2.5, 2, 3) + y * 1.3) + 0.034 * np.cos(a * 21 + 5 * fbm(p, 2, 2, 6) + y * 4)
        f = np.maximum((r - out - fold * np.clip(0.45 - y, 0, 1)) * 0.62, y - 0.58)
        return np.maximum(f, -(y + 0.98)) + 0.018 * (fbm(p, 7, 3, 8) - 0.5)

    def hood(p):
        f = ball(p, (0, 0.80, -0.02), (0.285, 0.36, 0.30))
        f = smin(f, blade(p, spline([(0, 0.98, -0.04), (0.01, 1.20, -0.14), (0.06, 1.36, -0.24), (0.15, 1.40, -0.40)], 120), taper(0.17, 0.2, 0.8), 0.85), 0.08)
        f = smin(f, np.hypot(np.hypot(p[..., 0], p[..., 1] - 0.52) * 0.9 - 0.25, p[..., 2] - 0.02) - 0.075, 0.08)
        f = smax(f, -ball(p, (0, 0.73, 0.30), (0.175, 0.265, 0.27)), 0.02)
        rim = np.abs(np.hypot(p[..., 0] / 0.185, (p[..., 1] - 0.73) / 0.275) - 1) * 0.2
        f = smin(f, np.hypot(rim, p[..., 2] - 0.23 + 0.25 * np.abs(p[..., 1] - 0.73)) - 0.022, 0.03)
        return f + 0.016 * np.cos(p[..., 1] * 26 + 14 * np.abs(p[..., 0])) * step(0.2, -0.2, p[..., 2])

    grey = vec(0.115, 0.125, 0.165)
    gown = cloth(solid(robe, (-0.62, -1.0, -0.52), (0.62, 0.62, 0.52), 0.0125, 0.5, shine=0.1, keep=950, detail=1.1), grey, 1, 70)
    y = gown.base[:, 1]
    gown.paint((0.30, 0.31, 0.33), 0.5 * step(-0.62, -0.95, y + 0.25 * (fbm(gown.base, 5, 4, 3) - 0.5)))
    cowl = cloth(solid(hood, (-0.36, 0.36, -0.56), (0.36, 1.52, 0.38), 0.0092, 0.5, shine=0.12, keep=900, detail=1.3), grey * 1.15, 2, 90)
    hem = np.abs(np.hypot(cowl.base[:, 0] / 0.185, (cowl.base[:, 1] - 0.73) / 0.275) - 1.13)
    cowl.paint((0.62, 0.50, 0.26), 0.8 * step(0.10, 0.06, hem) * (cowl.base[:, 2] > 0.10) * step(0.3, 0.5, np.sin(cowl.base[:, 1] * 130) * 0.5 + 0.5))
    cowl.paint((0.004, 0.004, 0.006), step(0.98, 0.86, np.hypot(cowl.base[:, 0] / 0.175, (cowl.base[:, 1] - 0.73) / 0.265)) * (cowl.base[:, 2] > -0.05))
    parts = [gown, cowl]
    # Two sleeves, and hands of bone closed on the oar.
    oar = lambda t: vec(-0.20, -0.98, 0.42) + t * (vec(0.94, 1.22, 0.34) - vec(-0.20, -0.98, 0.42))
    for j, (c, t0) in enumerate(((((0.26, 0.30, 0.06), (0.50, 0.12, 0.24), (0.53, 0.20, 0.40)), 0.615), (((-0.27, 0.28, 0.06), (-0.36, -0.02, 0.32), (0.10, -0.22, 0.44)), 0.38))):
        path = bezier(*c)
        end = path[-1]

        def sleeve(p):
            f = blade(p, path[:140], lambda t: 0.085 + 0.065 * t**1.5, 0.95) + 0.034 * (fbm(p @ np.array([[1, 0.6, 0], [0.4, 1, 0.3], [0, 0.5, 1]]), 5.5, 3, 4) - 0.5) + 0.010 * np.cos((p[..., 1] * 1.4 + p[..., 0]) * 30)
            return smax(f, -blade(p, path[118:], lambda t: 0.095, 0.95), 0.015)

        parts.append(cloth(solid(sleeve, path.min(0) - 0.17, path.max(0) + 0.17, 0.0105, 0.5, shine=0.1, keep=300, detail=0.8), grey, 5 + j, 70))
        grip, way = oar(t0), oar(1) - oar(0)
        way = way / np.linalg.norm(way)
        out = np.cross(way, (0, 0, 1.0))

        def hand(p):
            f = rod(p, bezier(path[110], (path[110] + grip) / 2, grip + (0, 0, 0.02)), 0.026)
            for n in range(4):
                b = grip + way * (n - 1.5) * 0.034
                f = smin(f, blade(p, spline([b - out * 0.052 + (0, 0, 0.0), b + (0, 0, 0.058), b + out * 0.055 + (0, 0, 0.015), b + out * 0.025 - (0, 0, 0.045)], 60), lambda t: 0.0145 + 0.004 * np.cos(t * 19), 0.9), 0.006)
            return f

        lo, hi = np.minimum(path[110], grip) - 0.12, np.maximum(path[110], grip) + 0.12
        parts.append(old_bone(solid(hand, lo, hi, 0.0060, 0.3, shine=0.4, keep=330, detail=0.9), 3 + j, BONE, 0.3, 0.3))
    keel = bezier((-1.14, -0.42, 0.10), (-0.72, -1.42, 0.12), (0.72, -1.42, 0.12), (1.14, -0.42, 0.10), n=400)
    kt = cKDTree(keel)
    full = lambda t: 0.055 + 0.19 * np.sin(np.pi * t) ** 0.8

    def hull(p):
        d, i = kt.query(p * (1, 1, 1))
        t = i / 399
        e = p - keel[i]
        w = full(t)
        f = np.sqrt((e[..., 0] ** 2 + e[..., 1] ** 2) / 1.0 + (e[..., 2] / 1.35) ** 2) - w
        inside = blade(p, bezier((-0.90, -0.42, 0.12), (-0.55, -0.99, 0.14), (0.55, -0.99, 0.14), (0.90, -0.42, 0.12)), lambda t: 0.02 + 0.14 * np.sin(np.pi * t), 1.9)
        f = smax(f, -inside, 0.02)
        # Planks laid over each other, like the feathers of a bird.
        across = (p[..., 1] + 0.55 * np.cos(np.clip(p[..., 0], -1.2, 1.2) * 1.25) + 0.52) * 9.5
        return f + 0.016 * (across % 1) - 0.008

    boat = wood(solid(hull, (-1.32, -1.42, -0.28), (1.32, -0.24, 0.50), 0.0135, 0.4, shine=0.35, keep=1500, detail=1.15), seed=4)
    nail = np.hypot(((boat.v[:, 0] * 7.0) % 1 - 0.5) / 7.0, ((((boat.v[:, 1] + 0.55 * np.cos(np.clip(boat.v[:, 0], -1.2, 1.2) * 1.25) + 0.52) * 9.5) % 1) - 0.25) / 9.5)
    boat.paint((0.50, 0.24, 0.10), 0.9 * step(0.016, 0.009, nail)).carve(0.008 * step(0.016, 0.008, nail))
    parts.append(boat)

    def ribs(p):
        q = mirror(p)
        f = np.full(p.shape[:-1], 9.0)
        for s in (0.32, 0.60, 0.86):
            f = np.minimum(f, blade(q, bezier((s * 0.86, -0.66 + 0.26 * s, 0.34), (s, -0.98 + 0.30 * s, 0.42), (s * 0.90, -1.24 + 0.42 * s, 0.26)), 0.030, 0.8))
        # The two ends rise and look back: heads of birds.
        f = np.minimum(f, blade(q, spline([(1.06, -0.52, 0.10), (1.20, -0.32, 0.10), (1.22, -0.10, 0.08), (1.12, 0.05, 0.06), (1.00, 0.0, 0.05)], 120), taper(0.080, 0.2, 0.7), 0.7))
        f = smin(f, ball(q, (1.15, 0.02, 0.06), (0.062, 0.055, 0.045)), 0.03)
        return f

    parts.append(wood(solid(ribs, (-1.36, -1.32, -0.02), (1.36, 0.16, 0.50), 0.0115, 0.4, shine=0.4, keep=760, detail=0.8), (0.30, 0.17, 0.09), 1, 7))

    def pole(p):
        a, b = oar(0), oar(1)
        f = rod(p, np.linspace(a, b, 200), 0.030)
        blade_ = blade(p, bezier((-0.18, -0.95, 0.42), (-0.32, -1.22, 0.43), (-0.46, -1.64, 0.42)), lambda t: 0.045 + 0.105 * np.sin(np.pi * np.clip(0.05 + t * 0.93, 0, 1)) ** 0.7, 0.28)
        f = smin(f, blade_, 0.03)
        return np.minimum(f, blade(p, spline([(0.92, 1.18, 0.34), (1.0, 1.30, 0.34), (1.10, 1.26, 0.34), (1.09, 1.08, 0.34)], 90), 0.020, 0.9))

    parts.append(wood(solid(pole, (-0.62, -1.72, 0.32), (1.16, 1.36, 0.50), 0.0105, 0.4, shine=0.4, keep=460), (0.34, 0.20, 0.11), 1, 8, 0.6))
    at = vec(1.09, 0.78, 0.34)

    def cage(p):
        q = p - at
        s, _ = around(q, 6)
        r = np.hypot(q[..., 0], q[..., 2])
        f = brick(s, (0, 0, 0.140), (0.012, 0.18, 0.012), 0.004)
        for y0, w, h in ((0.19, 0.165, 0.018), (-0.19, 0.170, 0.024), (-0.02, 0.150, 0.009)):
            f = np.minimum(f, np.maximum(r - w, np.abs(q[..., 1] - y0) - h) if y0 else 9)
        f = np.minimum(f, np.hypot(r - 0.143, q[..., 1] + 0.02) - 0.011)
        f = np.minimum(f, np.maximum((r - np.interp(q[..., 1], (0.20, 0.30, 0.34), (0.155, 0.045, 0.02))) * 0.6, np.abs(q[..., 1] - 0.27) - 0.075))
        return np.minimum(f, np.hypot(np.hypot(q[..., 0], q[..., 1] - 0.37) - 0.038, q[..., 2]) - 0.011)

    parts.append(brass(solid(cage, at - (0.2, 0.25, 0.2), at + (0.2, 0.44, 0.2), 0.0072, 0.3, shine=0.9, keep=720, detail=0.8), 4))
    parts.append(lamp(at, (0.080, 0.125, 0.080), keep=90))
    return [*parts, *(lamp((k * 0.072, 0.78, 0.12), (0.030, 0.019, 0.022), keep=44, grain=0.006) for k in (-1, 1))]


def fry():
    """One of the small ones: a fish of which only the bones and the hunger remain. It swims head down."""

    def head(p):
        q = mirror(p)
        f = ball(p, (0, -0.36, -0.01), (0.215, 0.34, 0.175))
        f = smin(f, blade(q, bezier((0.05, -0.05, 0.10), (0.20, -0.22, 0.16), (0.20, -0.50, 0.14)), 0.036, 0.8), 0.03)
        f = smin(f, blade(q, bezier((0.20, -0.18, 0.02), (0.27, -0.40, 0.02), (0.13, -0.80, 0.08)), lambda t: 0.055 - 0.015 * t, 0.7), 0.03)
        f = smax(f, -ball(q, (0.118, -0.36, 0.175), (0.080, 0.098, 0.10)), 0.02)
        f = smax(f, -ball(p, (0, -0.76, 0.06), (0.115, 0.17, 0.26)), 0.02)
        f = smax(f, -blade(q, bezier((0.16, -0.06, 0.10), (0.235, -0.16, 0.05), (0.25, -0.30, 0.02)), 0.012, 2.0), 0.006)
        for x, long in ((0.035, 0.15), (0.085, 0.20), (0.135, 0.14)):
            f = smin(f, blade(q, bezier((x, -0.58, 0.12), (x * 1.15, -0.68, 0.17), (x * 1.0, -0.60 - long, 0.12)), taper(0.020, 0.4), 0.9), 0.006)
        return f

    parts = [old_bone(solid(head, (-0.34, -0.92, -0.24), (0.34, 0.06, 0.30), 0.0085, 0.4, shine=0.5, keep=950, detail=1.4), 3, vec(0.74, 0.76, 0.72), 0.7)]

    def back(p):
        q = mirror(p)
        c = bezier((0, -0.05, 0), (0, 0.32, -0.05), (0, 0.68, 0))
        d, i = cKDTree(c).query(p)
        t = i / 159
        f = d - (0.050 - 0.018 * t) * (1 - 0.35 * step(0.5, 0.95, np.abs((t * 9) % 1 - 0.5) * 2))
        for j in range(6):
            y, w = 0.02 + j * 0.095, 0.27 - j * 0.032
            f = smin(f, blade(q, bezier((0.02, y, 0), (w * 0.85, y + 0.01, 0.06), (w, y + 0.17, 0.02)), taper(0.022, 0.3, 0.7), 0.7), 0.012)
        return f

    parts.append(old_bone(solid(back, (-0.34, -0.10, -0.12), (0.34, 0.76, 0.14), 0.0088, 0.4, shine=0.45, keep=700), 4, vec(0.74, 0.76, 0.72), 0.2, 0.4))

    def fins(p):
        q = mirror(p)
        x, y, z = q[..., 0], q[..., 1], q[..., 2]
        a, r = np.arctan2(x - 0.0, y - 0.58), np.hypot(x, y - 0.58)
        far = 0.42 + 0.06 * np.cos(a * 34) - 0.16 * step(0.30, 0.0, a)
        tail = np.maximum(np.maximum(np.abs(z) - 0.012 - 0.008 * np.cos(a * 34), (r - far) * 0.7), np.maximum((a - 0.62) * r, (0.02 - a) * r) * 0.9)
        b, s = np.arctan2(y + 0.28, x - 0.16), np.hypot(x - 0.16, y + 0.28)
        far = 0.33 + 0.045 * np.cos(b * 26)
        side = np.maximum(np.maximum(np.abs(z + 0.03) - 0.011 - 0.007 * np.cos(b * 26), (s - far) * 0.7), np.maximum((b - 1.0) * s, (-0.10 - b) * s) * 0.9)
        return np.minimum(tail, side)

    f = solid(fins, (-0.55, -0.40, -0.07), (0.55, 1.10, 0.05), 0.0092, 0.3, shine=0.6, keep=520, detail=0.9)
    low = f.soft(f.curve(8), 2)
    f.colour[:] = mix(vec(0.05, 0.20, 0.24), vec(0.40, 0.62, 0.60), step(-0.5, 0.5, low))
    f.paint((0.75, 0.80, 0.72), 0.5 * step(0.2, 0.9, f.curve(3)))
    return [*parts, f, *(lamp((k * 0.118, -0.36, 0.115), (0.044, 0.054, 0.040), keep=60) for k in (-1, 1))]


def eel():
    """The head of a moray: spotted, scarred, a jaw that opens sideways, needles inside. It comes mouth first."""
    jaw = bezier((0.20, 0.20, 0.05), (0.50, -0.42, 0.06), (0.16, -1.16, 0.10))

    def head(p):
        q = mirror(p)
        f = ball(p, (0, 0.42, -0.02), (0.36, 0.54, 0.32))
        f = smin(f, blade(q, jaw, taper(0.17, 0.5, power=0.7), 0.95), 0.09)
        f = smin(f, blade(p, bezier((0, 0.40, 0.22), (0, -0.16, 0.32), (0, -0.66, 0.15)), taper(0.165, 0.6), 0.9), 0.08)
        f = smin(f, ball(q, (0.20, 0.52, 0.20), (0.15, 0.12, 0.12)), 0.05)
        f = smax(f, -ball(q, (0.21, 0.40, 0.29), (0.090, 0.072, 0.13)), 0.02)
        f = smin(f, np.hypot(np.hypot((q[..., 0] - 0.21), (q[..., 1] - 0.40) * 1.2) - 0.092, q[..., 2] - 0.235) - 0.020, 0.02)
        for y in (0.06, -0.06, -0.18):
            f = smax(f, -blade(q, bezier((0.12, y, 0.40), (0.20, y + 0.03, 0.34), (0.30, y + 0.12, 0.24)), 0.012, 1.6), 0.01)
        # Folds of the neck, gills, and two small tubes for a nose.
        f = f + 0.012 * np.cos(q[..., 1] * 42 + 7 * q[..., 0]) * step(0.62, 0.86, q[..., 1])
        return smin(f, blade(q, bezier((0.055, -0.46, 0.20), (0.075, -0.52, 0.30), (0.085, -0.60, 0.33)), 0.022, 1.0), 0.015)

    s = solid(head, (-0.60, -1.24, -0.40), (0.60, 1.02, 0.46), 0.0112, 0.5, shine=0.75, keep=2300, detail=1.2)
    v = s.base
    edge, own = cells(v + 0.05 * (fbm(v, 4, 3, 2)[:, None] - 0.5), 8.5, 5)
    spot = step(0.004, 0.030, edge)
    s.carve(0.008 * spot + 0.005 * (fbm(v, 14, 4, 3) - 0.5))
    s.colour[:] = mix(vec(0.055, 0.060, 0.020), mix(vec(0.36, 0.36, 0.07), vec(0.62, 0.50, 0.13), own), spot)
    inside = step(0.02, -0.03, np.abs(v[:, 0]) - np.interp(-v[:, 1], (-0.1, 0.5, 1.2), (0.12, 0.36, 0.10))) * step(0.0, -0.12, v[:, 1]) * (np.abs(v[:, 0]) > 0.10)
    s.paint((0.42, 0.045, 0.075), 0.90 * inside)
    s.paint((0.80, 0.74, 0.50), 0.55 * step(-0.2, -0.9, s.n[:, 2] * 0 + v[:, 1] * 0.8) * step(0.1, 0.6, s.n[:, 2]) * (1 - inside))
    low = s.soft(s.curve(24), 6)
    s.paint((0.018, 0.020, 0.010), 0.85 * step(-0.05, -1.0, low)).paint((0.95, 0.92, 0.60), 0.35 * step(0.15, 1.0, s.curve(4)))
    scar = np.min([np.abs((v[:, 0] + 0.16) + 0.35 * (v[:, 1] - 0.75) - 0.05 * j) + 0.1 * step(0.16, 0.30, np.abs(v[:, 1] - 0.75)) for j in range(3)], 0)
    s.paint((0.75, 0.45, 0.40), 0.8 * step(0.014, 0.005, scar) * (v[:, 2] > 0)).carve(-0.012 * step(0.014, 0.005, scar))
    parts = [s]

    def teeth(p):
        q = mirror(p)
        f = np.full(p.shape[:-1], 9.0)
        for j in range(9):
            c = jaw[int((0.24 + j * 0.082) * 159)]
            long = 1.25 if j % 3 == 0 else 0.8
            f = np.minimum(f, blade(q, bezier(c + (-0.06, 0.02, 0.05), c + vec(-0.16, -0.05, 0.08) * long, c + vec(-0.19, -0.19, 0.04) * long), taper(0.027, 0.4), 0.9))
        for j in range(5):
            c = vec(0.075 - 0.008 * j, -0.20 - 0.095 * j, 0.24 - 0.030 * j)
            f = np.minimum(f, blade(q, bezier(c, c + (0.05, -0.05, 0.03), c + (0.055, -0.15, 0.02)), taper(0.021, 0.4), 0.9))
        return f

    t = solid(teeth, (-0.52, -1.30, 0.02), (0.52, 0.0, 0.36), 0.0085, 0.3, shine=0.9, keep=900, detail=0.6)
    t.colour[:] = mix(vec(0.92, 0.88, 0.72), vec(0.50, 0.34, 0.16), step(0.3, 0.8, fbm(t.v, 7, 3, 2)))
    parts.append(t)

    def crest(p):
        q = mirror(p)
        f = np.full(p.shape[:-1], 9.0)
        for k, (x, l) in enumerate(((0.10, 0.62), (0.28, 0.52), (0.40, 0.36))):
            rays = [bezier((x, 0.62 - 0.16 * k - 0.05 * j, -0.06), (x + 0.22, 0.86 - 0.14 * k - 0.10 * j, -0.14), (x + 0.16 + l * 0.25 + 0.05 * j, 0.62 + l - 0.17 * j, -0.20)) for j in range(3)]
            for j, r in enumerate(rays):
                f = np.minimum(f, blade(q, r, taper(0.030, 0.3, 0.7), 0.7))
                if j:
                    web = np.concatenate([rays[j - 1][:118] * (1 - m) + r[:118] * m for m in np.linspace(0, 1, 9)])
                    f = smin(f, cKDTree(web).query(q)[0] - 0.016, 0.01)
        return f

    c = solid(crest, (-0.86, 0.18, -0.28), (0.86, 1.32, 0.04), 0.0118, 0.4, shine=0.6, keep=1000, detail=0.8)
    low = c.soft(c.curve(8), 2)
    c.colour[:] = mix(vec(0.30, 0.035, 0.06), vec(0.80, 0.38, 0.10), step(-0.4, 0.6, low))
    c.paint((0.06, 0.05, 0.02), 0.6 * step(0.50, 0.70, fbm(c.v, 6, 3, 4)))
    parts.append(c)
    return [*parts, *(lamp((k * 0.21, 0.40, 0.205), (0.066, 0.054, 0.05), keep=70) for k in (-1, 1))]


def moored():
    """Half of a pair: a drowned one grown into a bollard, wound in the rope that holds the other."""
    post = lathe([(-1.32, 0.0001), (-1.32, 0.60), (-1.27, 0.635), (-1.20, 0.62), (-1.15, 0.50), (-1.06, 0.42), (-0.90, 0.365), (-0.40, 0.335), (-0.28, 0.36), (-0.20, 0.40), (-0.14, 0.39), (-0.10, 0.28), (-0.09, 0.0001)], 260, shine=0.6, keep=520)
    cap = lathe(np.c_[spline([(0.60, 0.88, 0), (0.62, 0.97, 0), (0.55, 1.07, 0), (0.34, 1.13, 0), (0.12, 1.15, 0), (0.0001, 1.155, 0)], 120)[:, [1, 0]]], 260, shine=0.6, keep=420)
    under = lathe([(0.98, 0.0001), (0.93, 0.26), (0.875, 0.42), (0.86, 0.55), (0.88, 0.60)], 200, shine=0.4, keep=160, detail=0.5)
    parts = []
    for i, p in enumerate((post, cap, under)):
        a, y, r = np.arctan2(p.v[:, 0], p.v[:, 2]), p.v[:, 1], np.hypot(p.v[:, 0], p.v[:, 2])
        bolt = np.hypot(((a / (2 * math.pi) * 10) % 1 - 0.5) * 2 * math.pi / 10 * r, (r - 0.545)) + 9 * (i != 0) + 9 * (y > -1.10)
        p.carve(0.045 * step(0.050, 0.040, bolt) + 0.012 * (fbm(p.v, 4, 4, i) - 0.5))
        steel(p, (0.17, 0.19, 0.20), 0.85, 7 + i, 0.010)
        # Shells and weed at the foot, the white of the gulls on top.
        d, _ = cells(p.v, 13, 3)
        lime = step(-0.55, -0.95, y + 0.6 * (fbm(p.v, 3, 3, 5) - 0.5)) if i == 0 else 0 * y
        p.carve(0.030 * step(0.0, 0.03, d) * lime).paint((0.72, 0.68, 0.58), 0.85 * lime * step(0.004, 0.020, d)).paint((0.05, 0.13, 0.06), 0.7 * step(0.55, 0.7, fbm(p.v, 5, 4, 8)) * (y < -0.3))
        if i == 1:
            p.paint((0.82, 0.82, 0.78), 0.8 * step(0.60, 0.68, fbm(p.v, 3.4, 5, 2)) * (y > 1.0))
        parts.append(p)
    s = 0.196
    pose = {"upperarm01.L": [("z", 28), ("x", -12)], "lowerarm01.L": [("z", 88), ("x", -18)], "upperarm01.R": [("z", 14), ("x", -6)], "lowerarm01.R": [("x", -20), ("y", 55)], "head": [("x", 10), ("z", 6)], "neck01": [("x", 8)], "jaw": [("x", 22)]}
    v, tri, at = human(dict(sex="male", age=62, origin={"caucasian": 1.0}, muscle=-0.2, weight=-0.9), pose)
    v = v * s + (0, -0.86, -0.10)
    v, tri = cut(v, tri, (v[:, 1] > -0.32) & ((v[:, 1] < 0.985) | (np.hypot(v[:, 0], v[:, 2]) > 0.40)))
    man = skin(Part(v, tri, shine=0.55, keep=2300, detail=1.25), (0.40, 0.50, 0.43), 8, 0.9)
    eye = {k: at[f"eye.{k}"] * s + (0, -0.86, -0.10) for k in "LR"}
    mouth = (eye["L"] + eye["R"]) / 2 + (0, -0.155, 0.05)
    for e in eye.values():
        man.paint((0.012, 0.02, 0.02), 0.95 * step(0.085, 0.035, np.linalg.norm((man.base - e) * (1, 1.4, 0.7), axis=1)))
    man.paint((0.012, 0.02, 0.02), 0.95 * step(0.075, 0.035, np.linalg.norm((man.base - mouth) * (1, 0.9, 0.6), axis=1)))
    d, _ = cells(man.v, 11, 6)
    grown = step(0.05, -0.20, man.base[:, 1] + 0.5 * (fbm(man.base, 3, 3, 6) - 0.5))
    man.carve(0.028 * step(0.0, 0.03, d) * grown).paint((0.66, 0.64, 0.55), 0.8 * grown * step(0.004, 0.022, d))
    parts.append(man)
    hand = at["wrist.L"] * s + (0, -0.86, -0.10)
    hook = spline([hand + (0.02, -0.16, 0.06), hand + (0.02, 0.05, 0.07), hand + (0.05, 0.28, 0.06), hand + (-0.05, 0.46, 0.05), hand + (-0.22, 0.42, 0.04), hand + (-0.24, 0.26, 0.04)], 160)
    parts.append(steel(solid(lambda p: blade(p, hook, lambda t: 0.034 * (1 - 0.85 * t**4), 0.9), hook.min(0) - 0.05, hook.max(0) + 0.05, 0.0092, 0.3, shine=0.85, keep=200, detail=0.7), (0.45, 0.45, 0.45), 0.6, 5))
    for y0, w, n in ((-0.84, 0.415, 3), (-0.02, 0.40, 2)):
        coil = [(math.sin(a) * w, y0 + 0.115 * a / (2 * math.pi) + 0.02 * math.sin(2 * a), math.cos(a) * w * (0.80 if n == 2 else 1.0) - (0.03 if n == 2 else 0)) for a in np.arange(0, n * 2 * math.pi + 0.1, math.pi / 6)]
        parts.append(rope(coil, 0.060, 1000 if n == 3 else 700, (0.46, 0.36, 0.20), detail=0.9, grain=0.0105))
    parts.append(rope([(0.36, -0.14, 0.24), (0.52, -0.42, 0.22), (0.50, -0.74, 0.20), (0.70, -1.02, 0.16), (0.78, -1.34, 0.12)], 0.052, 170))
    return [*parts, *(lamp(e + (0, 0, 0.025), (0.034, 0.024, 0.026), keep=50, grain=0.006) for e in eye.values())]
