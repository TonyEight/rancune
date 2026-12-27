"""Cuts the name of the game: seven letters drawn with a blade, whose fourth one is an eye that does not close.

Each letter is a set of strokes. A stroke is a curve with a width at each point: it swells, thins down and ends
in a point, as a knife does in wood. The strokes are joined, then their border is broken a little.

    python3 tools/lettering.py        writes src/js/lettering.js
"""
from pathlib import Path

import numpy as np
from shapely import affinity
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

OUT = Path(__file__).parent.parent / "src" / "js" / "lettering.js"

#: letter: (advance, strokes). A stroke is a list of (x, y, half width), the top of a letter at 0, its foot at 100.
LETTERS = {
    "R": (66, [
        [(17, -9, 1), (19, 6, 7.5), (15, 50, 5.5), (18, 92, 7), (11, 112, 0.4)],
        [(2, 10, 0.6), (18, 5, 5), (44, 2, 6.5), (57, 14, 6.5), (54, 36, 5.5), (38, 49, 5), (17, 52, 3)],
        [(27, 49, 3), (40, 66, 6.5), (55, 96, 7.5), (76, 127, 0.4)],
    ]),
    "4": (60, [
        [(35, -12, 0.6), (30, 10, 5.5), (18, 38, 5.5), (3, 64, 6)],
        [(-6, 67, 1), (6, 66, 6), (34, 64, 5), (62, 58, 0.5)],
        [(44, 22, 1), (43, 40, 7), (41, 72, 6), (44, 98, 6), (39, 118, 0.4)],
    ]),
    "N": (66, [
        [(4, 12, 0.6), (14, 2, 5), (16, 30, 6), (13, 74, 5.5), (16, 96, 6.5), (6, 108, 0.4)],
        [(13, -4, 1), (22, 18, 6.5), (38, 58, 6), (52, 97, 6.5), (55, 108, 0.5)],
        [(60, -14, 0.5), (54, 8, 7), (52, 48, 5.5), (54, 98, 5)],
    ]),
    "C": (56, [
        [(58, 20, 0.5), (47, 6, 6), (30, 1, 5.5), (15, 14, 6.5), (10, 48, 7), (14, 82, 7), (29, 98, 6), (44, 93, 5), (60, 74, 0.4)],
        [(47, 6, 3), (50, 22, 4), (47, 33, 0.4)],
    ]),
    "3": (58, [
        [(2, 15, 0.5), (14, 5, 5.5), (46, 0, 5.5), (52, 6, 4), (40, 24, 5), (26, 42, 3.5)],
        [(26, 42, 3.5), (44, 45, 6), (54, 62, 7), (50, 86, 7), (33, 101, 6), (10, 100, 4), (-12, 88, 0.4)],
    ]),
    "n": (68, []),
}
#: The fourth letter, apart: the hull of a boat, an eyelid above it, a red eye in the middle.
HULL = [
    [(3, 20, 0.6), (12, 24, 5.5), (15, 46, 7.5), (15, 72, 7.5), (25, 94, 7.5), (37, 108, 5), (38, 126, 0.4)],
    [(70, 14, 0.6), (62, 24, 6.5), (60, 48, 7.5), (60, 72, 7.5), (50, 94, 7.5), (37, 108, 5)],
]
LID = [[(-7, -6, 0.5), (8, 3, 5), (28, 9, 7.5), (40, 9, 7.5), (60, 0, 5.5), (82, -17, 0.4)]]
WIDE = 74


def curve(points, n=26):
    """A smooth curve through the points, position and width together."""
    p = np.array(points, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        # Tight curves: a blade turns in corners more than in loops.
        k = 0.34
        out.append((2 * t**3 - 3 * t**2 + 1) * b + (t**3 - 2 * t**2 + t) * k * (c - a) + (3 * t**2 - 2 * t**3) * c + (t**3 - t**2) * k * (d - b))
    out = np.vstack([*out, p[-2]])
    out[:, 2] = np.maximum(out[:, 2], 0.15)
    return out


def stroke(points):
    c = curve(points)
    way = np.gradient(c[:, :2], axis=0)
    way /= np.linalg.norm(way, axis=1, keepdims=True) + 1e-9
    side = np.stack([-way[:, 1], way[:, 0]], -1) * c[:, 2:]
    a, b = c[:, :2] + side, c[:, :2] - side
    parts = [Polygon([a[i], a[i + 1], b[i + 1], b[i]]).convex_hull for i in range(len(c) - 1)]
    return unary_union(parts + [Point(*q[:2]).buffer(q[2] * 0.96, 3) for q in c[3:-3:4]])


def carve(strokes, rng, rough=0.85):
    """Joins the strokes, then breaks the border: small flat cuts of uneven length, and a few splinters."""
    shape = unary_union([stroke(s) for s in strokes]).buffer(0)
    rings = []
    for ring in [shape.exterior, *shape.interiors] if shape.geom_type == "Polygon" else [r for g in shape.geoms for r in (g.exterior, *g.interiors)]:
        if ring.length < 12:
            continue
        at, pts = 0.0, []
        while at < ring.length:
            q, near = ring.interpolate(at), ring.interpolate(at + 0.3)
            n = np.array([near.y - q.y, q.x - near.x])
            n = n / (np.linalg.norm(n) + 1e-9)
            off = rng.normal(0, rough * 0.55) + (rng.random() < 0.05) * rng.choice([-1.7, 1.5])
            pts.append((q.x + n[0] * off, q.y + n[1] * off))
            at += rng.uniform(2.2, 6.2)
        rings.append(Polygon(pts).buffer(0))
    # Corners and points of the drawing are kept as they were cut.
    body = rings[0]
    for r in rings[1:]:
        body = body.union(r) if not body.contains(r.representative_point()) else body.difference(r)
    tips = unary_union([stroke(s[-2:]) for s in strokes if s[-1][2] < 1] + [stroke(s[:2]) for s in strokes if s[0][2] <= 1])
    return body.union(tips).buffer(0)


def path(shape):
    out = []
    for g in getattr(shape, "geoms", [shape]):
        for ring in (g.exterior, *g.interiors):
            pts = np.round(np.array(ring.simplify(0.18).coords)[:-1], 1)
            if len(pts) > 2:
                out.append("M" + "L".join(f"{x:g} {y:g}" for x, y in pts) + "z")
    return "".join(out)


if __name__ == "__main__":
    rng = np.random.default_rng(41)
    x, before, after = 0.0, [], []
    for i, sign in enumerate("R4NC*N3"):
        if sign == "*":
            hole = x
            x += WIDE + 3
            continue
        wide, strokes = LETTERS[sign]
        lift = (0, 3, -2, 1, 0, 2, -3)[i]
        shape = affinity.translate(carve(strokes, rng), x, lift)
        (before if i < 4 else after).append(path(shape))
        x += wide + 3
    hull, lid = path(carve(HULL, rng)), path(carve(LID, rng))
    OUT.write_text(
        "/** Made by tools/lettering.py: do not edit. The letters of the name, cut with a blade. */\n"
        f"/** The six plain letters, 100 high. */\nexport const LETTERS =\n  \"{''.join(before + after)}\";\n"
        f"/** Width of the name, and where its fourth letter stands. */\nexport const NAME = {{ wide: {round(x, 1)}, mark: {round(hole, 1)} }};\n"
        f"/** The fourth letter: a hull seen from the front. */\nexport const HULL =\n  \"{hull}\";\n"
        f"/** The eyelid above it. */\nexport const LID =\n  \"{lid}\";\n"
    )
    print(OUT, OUT.stat().st_size, "octets", round(x, 1))
