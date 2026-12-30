"""What the enemies are made of: old bone, steel, bronze, cloth, porcelain, drowned skin, rope, and a human skull."""
import numpy as np

from flesh import around, ball, bezier, blade, cells, fbm, mirror, mix, smax, smin, solid, spline, step, vec

BONE, MARROW, EARTH = vec(0.74, 0.64, 0.47), vec(0.30, 0.17, 0.09), vec(0.075, 0.045, 0.030)


def old_bone(p, seed=0, tone=BONE, crack=0.5, pores=1.0):
    """Bone that stayed outside: pores, long cracks, brown in the hollows, polished on the edges."""
    v = p.v
    grain, wide = fbm(v, 9, 5, seed), fbm(v, 2.2, 4, seed + 1)
    pit = np.maximum(0, fbm(v, 26, 3, seed + 2, 0.7) - 0.66) * pores
    line, _ = cells(v * (1.0, 0.45, 1.0) + 0.10 * (fbm(v, 4, 3, seed + 3)[:, None] - 0.5), 4.2, seed)
    split = step(0.022, 0.0, line) * step(0.50, 0.62, wide) * crack
    p.carve(0.010 * (grain - 0.5) - 0.030 * pit - 0.014 * split)
    c, low = p.curve(3), p.soft(p.curve(24), 6)
    p.colour[:] = mix(tone * 0.80, tone, grain)
    p.paint(MARROW, 0.62 * step(0.45, 0.80, wide) + 0.35 * step(0.05, -0.9, low))
    p.paint(EARTH, np.clip(1.1 * step(-0.05, -1.0, c) + 0.75 * step(-0.2, -1.1, low) + split + 2.2 * pit, 0, 0.94))
    return p.paint(np.minimum(tone * 1.28, 1), 0.70 * step(0.10, 0.80, c))


def lit(p, colour=(1.0, 0.86, 0.6)):
    p.colour[:] = colour
    return p


def scratched(p, seed=0):
    """Fine lines in every way, as on a metal that has served."""
    v = p.v + 0.02 * fbm(p.v, 6, 2, seed)[:, None]
    a, b = (np.abs(np.sin(v @ np.array(w) * 60 + 9 * fbm(v, 3, 2, seed + i))) for i, w in enumerate(((0.8, 0.5, 0.3), (-0.4, 0.9, 0.2))))
    return step(0.06, 0.0, np.minimum(a, b)) * step(0.55, 0.75, fbm(v, 4, 3, seed + 5))


def steel(p, tone=(0.34, 0.36, 0.40), rust=0.5, seed=0, dent=0.004):
    """Iron: bright on the edges, brown scabs where water stays."""
    v = p.v
    soft, grain = fbm(v, 2.4, 5, seed), fbm(v, 14, 4, seed + 1, 0.7)
    p.carve(dent * (fbm(v, 5, 3, seed + 2) - 0.5))
    c, low = p.curve(3), p.soft(p.curve(20), 5)
    scab = np.clip(step(0.88 - 0.60 * rust, 0.98 - 0.60 * rust, soft + 0.22 * (grain - 0.5) - 0.10 * low), 0, 1)
    p.carve(0.006 * scab * (grain - 0.35))
    p.colour[:] = mix(np.array(tone) * 0.62, tone, grain)
    p.paint(np.minimum(np.array(tone) * 2.0, 1), 0.65 * step(0.15, 0.9, c) + 0.35 * scratched(p, seed))
    p.paint(mix(vec(0.10, 0.030, 0.012), vec(0.46, 0.155, 0.040), grain), scab * 0.92)
    return p.paint((0.025, 0.018, 0.016), 0.75 * step(-0.1, -1.1, low) + 0.4 * step(-0.2, -1.0, c))


def bronze(p, seed=0, green=0.5, tone=(0.52, 0.30, 0.105)):
    """Bronze left to the rain: green where water runs, brown elsewhere, bare on the edges."""
    v = p.v
    runs = fbm(v * (1, 0.22, 1), 7, 4, seed)
    soft, grain = fbm(v, 2.2, 4, seed + 1), fbm(v, 16, 4, seed + 2, 0.7)
    c, low = p.curve(3), p.soft(p.curve(24), 6)
    p.colour[:] = mix(np.array(tone) * 0.40, tone, 0.35 + 0.65 * grain)
    wet = np.clip(step(0.66 - 0.4 * green, 0.80 - 0.4 * green, 0.55 * runs + 0.45 * soft + 0.10 * (grain - 0.5) - 0.12 * low), 0, 1)
    p.paint(mix(vec(0.045, 0.19, 0.15), vec(0.25, 0.56, 0.44), grain), 0.90 * wet)
    p.paint((0.045, 0.028, 0.018), 0.78 * step(-0.05, -1.0, low))
    return p.paint((0.98, 0.70, 0.34), 0.75 * step(0.15, 0.95, c) * (1 - 0.5 * wet))


def brass(p, seed=0):
    return bronze(p, seed, 0.12, (0.72, 0.44, 0.13))


def enamel(p, colour, seed=0, worn=0.4, under=(0.30, 0.31, 0.34)):
    """Paint on iron: chips on the edges, rust that runs from each chip."""
    steel(p, under, 0.55, seed)
    v = p.v
    c, grain = p.curve(4), fbm(v, 11, 5, seed + 7, 0.65)
    bare = step(0.70 - 0.4 * worn, 0.75 - 0.4 * worn, grain * 0.8 + 0.14 * np.maximum(c, 0) + 0.25 * (fbm(v, 2.6, 3, seed + 8) - 0.5))
    p.carve(0.005 * (1 - bare))
    run = step(0.60, 0.85, fbm(v * (1, 0.12, 1), 12, 3, seed + 9))
    p.paint(mix(np.array(colour) * 0.72, colour, fbm(v, 5, 4, seed + 10)), 0.95 * (1 - bare))
    return p.paint((0.22, 0.070, 0.022), 0.50 * run * (1 - bare)).paint((0.025, 0.016, 0.014), 0.6 * step(-0.1, -1.0, p.soft(p.curve(20), 5)))


def cloth(p, colour, seed=0, weave=80, frayed=0.0):
    """Woven wool or linen: threads both ways, faded on the folds, dirty at the bottom."""
    v, n = p.v, np.abs(p.n)
    u = np.where(n[:, 0] > 0.7, v[:, 2], v[:, 0])
    thread = np.sin(u * weave * 2) * np.sin(v[:, 1] * weave * 2)
    p.carve(0.0016 * thread + 0.012 * (fbm(v, 5, 4, seed) - 0.5))
    low, c = p.soft(p.curve(24), 6), p.curve(4)
    p.colour[:] = mix(np.array(colour) * 0.55, np.array(colour) * 1.12, 0.55 * fbm(v, 7, 5, seed + 1, 0.65) + 0.45 * (0.5 + 0.5 * thread))
    p.paint(np.minimum(np.array(colour) * 2.0 + 0.05, 1), 0.42 * step(0.05, 0.9, low))
    return p.paint(np.array(colour) * 0.14, 0.85 * step(0.0, -1.0, low) + 0.3 * step(-0.2, -1.0, c))


def porcelain(p, seed=0, tone=(0.84, 0.79, 0.72)):
    v = p.v
    line, _ = cells(v + 0.05 * (fbm(v, 4, 3, seed)[:, None] - 0.5), 9, seed)
    fine = step(0.005, 0.0, line) * step(0.48, 0.62, fbm(v, 2, 2, seed + 1))
    p.carve(-0.003 * fine)
    p.colour[:] = mix(np.array(tone) * 0.86, tone, fbm(v, 3, 4, seed + 2))
    return p.paint((0.34, 0.24, 0.20), 0.45 * step(0.0, -0.9, p.soft(p.curve(20), 6))).paint((0.18, 0.12, 0.10), 0.6 * fine)


def skin(p, tone=(0.42, 0.47, 0.44), seed=0, veins=0.5):
    """Skin that spent too long in the water: pale, marbled with veins, sores at the edges."""
    v = p.v
    soft, pore = fbm(v, 3, 5, seed), fbm(v, 30, 3, seed + 1, 0.7)
    line, _ = cells(v + 0.16 * (fbm(v, 3, 3, seed + 2)[:, None] - 0.5), 3.4, seed)
    vein = step(0.022, 0.0, line) * step(0.40, 0.65, fbm(v, 1.8, 2, seed + 3)) * veins
    p.carve(0.004 * (pore - 0.5) + 0.004 * vein)
    low, c = p.soft(p.curve(24), 6), p.curve(4)
    p.colour[:] = mix(np.array(tone) * 0.68, np.array(tone) * 1.18, soft)
    p.paint((0.12, 0.20, 0.26), 0.55 * vein).paint((0.34, 0.12, 0.13), 0.40 * step(0.62, 0.80, fbm(v, 4, 4, seed + 4)))
    p.paint(np.array(tone) * 0.16, 0.85 * step(0.0, -1.0, low))
    return p.paint(np.minimum(np.array(tone) * 1.75, 1), 0.40 * step(0.05, 0.9, low) + 0.15 * step(0.3, 1.0, c))


def rope(points, r, keep=200, colour=(0.42, 0.30, 0.165), turns=9.0, name="body", detail=0.9, grain=None):
    """Three strands twisted together, along a curve. turns: for each unit of length."""
    from scipy.spatial import cKDTree

    path = spline(points, 500)
    long = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
    way = np.gradient(path, axis=0)
    way /= np.linalg.norm(way, axis=1, keepdims=True)
    side = np.cross(way, (0.13, 0.31, 0.94))
    side /= np.linalg.norm(side, axis=1, keepdims=True) + 1e-9
    up = np.cross(way, side)
    tree = cKDTree(path)
    p = solid(lambda q: tree.query(q)[0] - r, path.min(0) - 1.5 * r, path.max(0) + 1.5 * r, grain or max(0.007, r * 0.16), shine=0.12, keep=keep, name=name, detail=detail)
    i = tree.query(p.v)[1]
    d = p.v - path[i]
    a = np.arctan2(np.einsum("ij,ij->i", d, up[i]), np.einsum("ij,ij->i", d, side[i])) + long[i] * turns * 2 * np.pi * 0.09 / r
    strand = np.abs(np.sin(a * 1.5))
    hair = np.sin(a * 14 + long[i] * 60)
    p.carve(r * (0.36 * strand**0.6 - 0.24 + 0.03 * hair))
    p.colour[:] = mix(np.array(colour) * 0.16, colour, step(0.05, 0.75, strand))
    return p.shade(0.88 + 0.14 * hair + 0.35 * (fbm(p.v, 6, 3, 3) - 0.5))


def skull(p, jaw=0.0, eyes=True):
    """The field of a human skull, one unit high, that looks at z. jaw: how far down the lower one hangs."""
    q = mirror(p)
    f = ball(p, (0, 0.17, -0.09), (0.345, 0.345, 0.43))
    f = smin(f, ball(p, (0, -0.06, 0.13), (0.235, 0.27, 0.215)), 0.09)
    f = smin(f, blade(q, bezier((0.03, 0.055, 0.345), (0.16, 0.115, 0.345), (0.295, 0.015, 0.19)), 0.042, 0.8), 0.05)
    f = smin(f, blade(q, bezier((0.12, -0.17, 0.27), (0.27, -0.16, 0.24), (0.335, -0.075, -0.04)), lambda t: 0.050 - 0.018 * t, 0.9), 0.045)
    f = smin(f, blade(q, bezier((0.285, 0.0, 0.19), (0.275, -0.07, 0.22), (0.24, -0.14, 0.23)), 0.034, 0.9), 0.03)
    f = smin(f, ball(p, (0, -0.265, 0.19), (0.150, 0.105, 0.125)), 0.05)
    f = smax(f, -ball(q, (0.46, 0.0, 0.10), (0.15, 0.19, 0.16)), 0.05)
    f = smin(f, blade(q, bezier((0.12, -0.17, 0.27), (0.27, -0.16, 0.24), (0.335, -0.075, -0.04)), lambda t: 0.040 - 0.012 * t, 0.9), 0.03)
    f = smin(f, blade(q, bezier((0.015, 0.02, 0.36), (0.022, -0.05, 0.385), (0.030, -0.085, 0.375)), 0.026, 0.9), 0.03)
    if eyes:
        f = smax(f, -ball(q, (0.135, -0.025, 0.36), (0.092, 0.080, 0.17)), 0.025)
    f = smax(f, -ball(q, (0.026, -0.155, 0.36), (0.036, 0.068, 0.10)), 0.014)
    d = p + (0, jaw, 0)
    low = blade(mirror(d), bezier((0.275, -0.10, -0.03), (0.285, -0.44, -0.04), (0.10, -0.50, 0.22)), lambda t: 0.058 - 0.010 * t, 0.75, 0)
    low = smin(low, ball(d, (0, -0.475, 0.225), (0.125, 0.060, 0.060)), 0.05)
    f = np.minimum(smin(f, low, 0.012), 9)
    for c, y, long in ((p, -0.345, 0.052), (d, -0.412, 0.045)):
        s, _ = around(c - (0, 0, 0.115), 26)
        tooth = ball(s, (0, y, 0.175), (0.0195, long, 0.021))
        f = smin(f, np.maximum(tooth, 0.03 - (c[..., 2] - 0.115)), 0.007)
    return f


def scrolls(u, v):
    """Vine leaves drawn by a goldsmith: one on each side of a wave. u runs along the band, v goes from -1 to 1."""
    wave = np.abs(v - 0.55 * np.sin(np.pi * u))
    k = np.floor(u)
    x, y = u - k - 0.5, v + 0.30 * np.where(k % 2 < 1, 1, -1)
    r, a = np.hypot(x * 1.5, y) + 1e-6, np.arctan2(y, x * 1.5) * np.where(k % 2 < 1, 1, -1)
    curl = np.abs((np.log(r) * 1.1 + a / (2 * np.pi) + 0.5) % 1 - 0.5) * r * 1.7
    curl = np.where(r < 0.62, curl, 9)
    leaf = np.abs(np.hypot((u * 4) % 1 - 0.5, (v - 0.55 * np.sin(np.pi * u) - 0.22) * 2.4) - 0.30)
    return np.maximum(step(0.13, 0.05, wave), np.maximum(step(0.11, 0.04, curl), step(0.12, 0.05, leaf) * 0.8)) * (np.abs(v) < 1)


def leather(p, colour=(0.16, 0.075, 0.035), seed=0):
    v = p.v
    line, _ = cells(v, 22, seed)
    p.carve(-0.0025 * step(0.012, 0.0, line))
    c = p.curve(4)
    p.colour[:] = mix(np.array(colour) * 0.55, np.array(colour) * 1.35, fbm(v, 6, 4, seed))
    return p.paint(np.array(colour) * 2.6, 0.6 * step(0.1, 0.9, c)).paint(np.array(colour) * 0.15, 0.7 * step(-0.1, -1, p.soft(p.curve(20), 5)))


def wood(p, colour=(0.22, 0.13, 0.075), axis=0, seed=0, wet=0.4):
    """Planks that stayed in the sea: long veins, grey on top, green below."""
    q = p.v * np.where(np.arange(3) == axis, 0.10, 1.0)
    vein = fbm(q, 24, 4, seed, 0.65)
    line = np.abs(np.sin(vein * 22))
    p.carve(0.007 * (line - 0.5) + 0.006 * (vein - 0.5))
    p.colour[:] = mix(np.array(colour) * 0.45, np.array(colour) * 1.5, line * 0.6 + 0.4 * vein)
    p.paint((0.42, 0.40, 0.36), 0.45 * step(0.0, 0.8, p.n[:, 1]) + 0.40 * step(0.1, 0.9, p.curve(3)))
    p.paint((0.06, 0.13, 0.08), wet * step(0.50, 0.72, fbm(p.v, 3.5, 4, seed + 2)))
    return p.paint((0.02, 0.014, 0.01), 0.85 * step(-0.05, -1.0, p.soft(p.curve(18), 4)))


def both(pose):
    """The same gesture on both sides of a body."""
    out = {}
    for bone, turns in pose.items():
        out[f"{bone}.L"] = turns
        out[f"{bone}.R"] = [(axis, a if axis == "x" else -a) for axis, a in turns]
    return out
