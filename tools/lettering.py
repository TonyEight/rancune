"""Cuts the name of the game: seven letters drawn with a blade, whose fourth one is an eye that does not close.

Each letter is a set of strokes. A stroke is a curve with a width at each point: it swells, thins down and ends
in a point, as a knife does in wood. The strokes are joined, then their border is broken a little.

The same blade cuts a whole alphabet for the names of the game: capitals, numbers and accents. There are no small
letters: their place holds a second cut of each capital, so that two letters that meet are never the same.

    python3 tools/lettering.py        writes src/js/lettering.js and src/fonts/lame.woff2 (needs numpy, shapely, fonttools, brotli)
"""
from pathlib import Path

import numpy as np
from shapely import affinity
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

SRC = Path(__file__).parent.parent / "src"
OUT = SRC / "js" / "lettering.js"
FONT = SRC / "fonts" / "lame.woff2"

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


def carve(strokes, rng, rough=0.85, step=(2.2, 6.2)):
    """Joins the strokes, then breaks the border: small flat cuts of uneven length, and a few splinters. step: how long the cuts are."""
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
            at += rng.uniform(*step)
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



def stem(x=14, tail=(8, 110)):
    """The upright that many capitals share."""
    return [(x, -9, 0.8), (x + 1, 8, 7), (x - 2, 52, 6), (x, 95, 7), (*tail, 0.4)]


def bowl(wide=53, low=48):
    """The round of a P, of a B and of an R."""
    return [(1, 9, 0.6), (18, 3, 5), (42, 4, 6.5), (wide, low * 0.42, 7.3), (43, low * 0.84, 6), (17, low, 3)]


#: The alphabet of the names, less pointed than the title: it is read at the size of a word.
ALPHABET = {
    "A": (65, [[(36, -12, 0.6), (30, 8, 6), (18, 52, 6.5), (8, 92, 7), (-3, 112, 0.4)], [(30, -2, 2), (41, 24, 6.5), (50, 64, 7), (56, 95, 7), (65, 111, 0.4)], [(8, 68, 1), (28, 64, 5), (57, 62, 1)]]),
    "B": (58, [stem(), bowl(50, 47), [(18, 47, 3), (44, 52, 6), (53, 72, 7.5), (43, 94, 6.5), (20, 100, 5), (1, 97, 0.4)]]),
    "C": (55, [[(57, 23, 0.5), (47, 6, 6), (30, 1, 5.5), (15, 14, 6.5), (9, 48, 7), (14, 82, 7), (29, 99, 6), (44, 93, 5), (59, 75, 0.4)]]),
    "D": (63, [stem(), [(0, 6, 0.6), (18, 2, 5), (42, 11, 6.5), (55, 40, 7.5), (51, 74, 7), (34, 95, 6), (3, 102, 0.5)]]),
    "E": (53, [stem(tail=(10, 106)), [(3, 6, 2), (26, 3, 6), (54, -6, 0.4)], [(12, 50, 3), (30, 48, 5.5), (47, 42, 0.4)], [(9, 97, 4), (32, 98, 6.5), (58, 84, 0.4)]]),
    "F": (50, [stem(tail=(7, 116)), [(3, 6, 2), (26, 3, 6), (55, -6, 0.4)], [(12, 52, 3), (30, 50, 5.5), (48, 43, 0.4)]]),
    "G": (62, [[(57, 21, 0.5), (46, 5, 6), (30, 1, 5.5), (15, 14, 6.5), (9, 48, 7), (14, 82, 7), (30, 99, 6), (46, 92, 6), (51, 72, 6.5), (52, 55, 4)], [(28, 58, 0.5), (44, 55, 5.5), (62, 50, 0.4)]]),
    "H": (65, [stem(), [(57, -11, 0.6), (52, 12, 6.5), (51, 54, 6), (53, 94, 7), (58, 110, 0.4)], [(6, 54, 1), (32, 51, 5.5), (60, 46, 1)]]),
    "I": (30, [[(17, -11, 0.6), (15, 10, 7.5), (13, 52, 6.5), (15, 92, 7), (9, 111, 0.4)]]),
    "J": (46, [[(36, -11, 0.6), (33, 10, 7), (32, 54, 6.5), (31, 84, 7), (19, 101, 6), (5, 92, 3.5), (-5, 76, 0.4)]]),
    "K": (62, [stem(), [(61, -11, 0.4), (45, 18, 6), (18, 52, 4.5)], [(23, 46, 3), (38, 66, 6.5), (51, 93, 7.5), (67, 113, 0.4)]]),
    "L": (49, [stem(tail=(11, 104)), [(8, 96, 4), (30, 98, 6.5), (55, 82, 0.4)]]),
    "M": (83, [[(3, 110, 0.4), (12, 92, 6.5), (14, 50, 6), (17, 6, 6), (13, -10, 0.6)], [(15, -2, 2), (27, 30, 6.5), (41, 68, 5)], [(67, -12, 0.6), (56, 28, 6), (41, 68, 5)], [(66, -4, 2), (67, 40, 6.5), (68, 92, 7), (76, 111, 0.4)]]),
    "N": (67, [[(5, 108, 0.4), (14, 92, 6.5), (13, 50, 5.5), (15, 4, 5)], [(8, -10, 0.6), (21, 18, 6.5), (37, 58, 6.5), (53, 98, 5), (56, 108, 0.4)], [(62, -12, 0.5), (55, 10, 6.5), (53, 50, 5.5), (54, 97, 4)]]),
    "O": (65, [[(44, -7, 0.5), (32, 1, 5), (16, 12, 6.5), (9, 48, 7.5), (15, 86, 7), (32, 100, 6), (49, 87, 7), (56, 50, 7.5), (49, 14, 6.5), (33, 1, 5), (22, -6, 0.4)]]),
    "P": (55, [stem(tail=(7, 116)), bowl(53, 56)]),
    "R": (61, [stem(tail=(8, 110)), bowl(51, 50), [(24, 50, 3), (38, 67, 6.5), (51, 94, 7.5), (67, 114, 0.4)]]),
    "S": (54, [[(55, 18, 0.5), (43, 3, 6), (25, 2, 6), (11, 18, 7), (18, 38, 6.5), (37, 53, 7), (47, 74, 7.5), (38, 95, 6.5), (18, 99, 5.5), (-3, 82, 0.4)]]),
    "T": (57, [[(-4, 12, 0.5), (14, 4, 6), (38, 3, 6.5), (63, -7, 0.4)], [(30, 4, 5), (29, 50, 6.5), (31, 90, 7), (24, 113, 0.4)]]),
    "U": (64, [[(12, -11, 0.6), (13, 10, 7), (11, 54, 7), (17, 88, 7), (32, 101, 6), (46, 87, 6.5), (52, 52, 6.5), (52, 10, 7), (59, -12, 0.4)]]),
    "V": (61, [[(3, -11, 0.5), (10, 8, 7), (22, 54, 7), (32, 98, 5.5), (34, 112, 0.4)], [(63, -12, 0.4), (53, 12, 6.5), (43, 58, 6), (32, 98, 4)]]),
    "W": (87, [[(3, -11, 0.5), (9, 10, 7), (16, 56, 6.5), (25, 99, 5)], [(47, 10, 0.6), (40, 44, 6), (25, 99, 4.5)], [(44, 16, 1), (50, 56, 6), (60, 99, 5)], [(88, -13, 0.4), (78, 12, 6.5), (71, 58, 6), (60, 100, 4)]]),
    "X": (62, [[(1, -10, 0.5), (12, 10, 6.5), (31, 50, 7), (49, 90, 7.5), (64, 111, 0.4)], [(62, -10, 0.4), (50, 12, 6), (31, 52, 5.5), (12, 90, 6.5), (-3, 110, 0.4)]]),
    "Y": (60, [[(-1, -10, 0.5), (10, 10, 6.5), (29, 50, 6)], [(63, -12, 0.4), (50, 12, 6), (29, 52, 5.5), (28, 84, 7), (22, 113, 0.4)]]),
    "Z": (58, [[(-1, 13, 0.5), (16, 4, 5.5), (50, 3, 5.5)], [(54, 0, 3), (34, 44, 6), (8, 96, 5.5)], [(4, 97, 4), (30, 97, 6.5), (61, 84, 0.4)]]),
    "0": (60, [[(40, -7, 0.5), (30, 1, 5), (15, 12, 6.5), (9, 48, 7), (14, 86, 7), (30, 100, 6), (45, 87, 7), (51, 50, 7), (45, 14, 6.5), (30, 1, 5), (20, -6, 0.4)]]),
    "1": (37, [[(-1, 27, 0.5), (12, 13, 5), (21, 0, 3)], [(23, -9, 1), (21, 14, 7), (19, 54, 6.5), (21, 92, 7), (14, 111, 0.4)]]),
    "2": (57, [[(-1, 26, 0.5), (11, 7, 6), (31, 0, 6), (46, 14, 7), (42, 38, 6), (22, 66, 6), (7, 96, 5)], [(4, 97, 4), (30, 97, 6.5), (60, 84, 0.4)]]),
    "3": (56, [[(1, 17, 0.5), (14, 5, 5.5), (46, 1, 5.5), (40, 22, 5), (26, 42, 3.5)], [(26, 42, 3.5), (43, 46, 6), (51, 64, 7), (47, 86, 7), (31, 100, 6), (12, 98, 4), (-5, 85, 0.4)]]),
    "4": (61, [[(37, -11, 0.6), (30, 10, 5.5), (18, 38, 5.5), (4, 65, 6)], [(-4, 68, 1), (6, 67, 6), (34, 65, 5), (61, 59, 0.5)], [(45, 24, 1), (43, 42, 7), (41, 72, 6), (43, 96, 6), (38, 112, 0.4)]]),
    "5": (57, [[(57, -7, 0.4), (36, 3, 6), (13, 5, 5)], [(14, 4, 3), (13, 26, 6), (12, 46, 4)], [(10, 47, 3), (32, 41, 6), (49, 57, 7), (47, 82, 7.5), (30, 99, 6.5), (11, 97, 4.5), (-5, 84, 0.4)]]),
    "6": (57, [[(50, -9, 0.4), (31, 8, 6), (15, 38, 7), (11, 72, 7.5), (24, 98, 6.5), (41, 94, 6.5), (48, 73, 7), (37, 54, 6), (21, 58, 4), (13, 70, 2)]]),
    "7": (55, [[(-2, 15, 0.5), (14, 4, 6), (48, 3, 5.5)], [(53, 0, 3), (39, 40, 6.5), (27, 84, 7), (19, 114, 0.4)]]),
    "8": (57, [[(29, 47, 4), (15, 32, 6), (14, 13, 6.5), (29, 0, 5.5), (43, 12, 6.5), (40, 33, 6), (24, 50, 5), (11, 72, 7), (17, 93, 6.5), (33, 100, 6), (47, 86, 7), (45, 64, 6.5), (29, 47, 4)]]),
    "'": (17, [[(10, -12, 0.4), (10, 2, 5.5), (3, 26, 0.4)]]),
    '"': (32, [[(10, -12, 0.4), (10, 2, 5.5), (3, 26, 0.4)], [(25, -12, 0.4), (25, 2, 5.5), (18, 26, 0.4)]]),
    ".": (22, [[(3, 92, 3), (10, 95, 7), (17, 97, 3)]]),
    ",": (22, [[(7, 88, 3), (12, 95, 7), (3, 116, 0.4)]]),
    ":": (22, [[(3, 92, 3), (10, 95, 7), (17, 97, 3)], [(3, 42, 3), (10, 45, 7), (17, 47, 3)]]),
    "-": (38, [[(-1, 56, 0.5), (16, 52, 6), (38, 47, 0.5)]]),
    "!": (25, [[(18, -14, 0.5), (14, 10, 7.5), (11, 48, 5.5), (9, 72, 0.5)], [(3, 92, 3), (10, 95, 7), (17, 97, 3)]]),
    "?": (50, [[(-1, 24, 0.5), (11, 6, 6), (30, 1, 6), (42, 16, 7), (36, 38, 6), (22, 52, 5.5), (20, 73, 0.5)], [(13, 92, 3), (20, 95, 7), (27, 97, 3)]]),
    "+": (48, [[(0, 58, 0.5), (22, 55, 5.5), (47, 50, 0.5)], [(26, 28, 0.5), (23, 55, 5.5), (20, 82, 0.5)]]),
    "\u00d7": (46, [[(3, 32, 0.5), (21, 55, 6), (41, 82, 0.5)], [(42, 30, 0.5), (22, 55, 5.5), (2, 80, 0.5)]]),
    "/": (44, [[(46, -14, 0.5), (26, 42, 5.5), (-3, 114, 0.5)]]),
    "%": (78, [[(60, -12, 0.5), (40, 46, 5), (16, 112, 0.5)], [(16, 2, 3), (8, 18, 5), (18, 36, 4.5), (27, 18, 5), (16, 2, 3)], [(60, 64, 3), (52, 80, 5), (62, 98, 4.5), (71, 80, 5), (60, 64, 3)]]),
}
ALPHABET["Q"] = (65, [*ALPHABET["O"][1], [(34, 72, 1), (48, 95, 6.5), (66, 116, 0.4)]])
ALPHABET["9"] = (57, [[(58 - x, 99 - y, w) for x, y, w in reversed(ALPHABET["6"][1][0])]])

#: Accents, centred on 0, their foot above the head of the capitals.
MARKS = {
    "acute": [[(-9, -17, 0.5), (1, -27, 5), (17, -43, 0.5)]],
    "grave": [[(9, -17, 0.5), (-1, -27, 5), (-17, -43, 0.5)]],
    "hat": [[(-20, -18, 0.5), (-8, -28, 4.5), (1, -38, 3)], [(-1, -39, 3), (9, -28, 4.5), (20, -18, 0.5)]],
    "dots": [[(-17, -26, 2), (-11, -25, 5.5), (-5, -24, 2)], [(6, -28, 2), (12, -27, 5.5), (18, -26, 2)]],
    # The eyelid of the title.
    "bar": [[(-34, -33, 0.5), (-18, -25, 4.5), (4, -21, 6.5), (22, -26, 4.5), (38, -40, 0.4)]],
    "tail": [[(2, 98, 2), (6, 108, 4.5), (-2, 118, 3.5), (-14, 120, 0.4)]],
}
ACCENTS = {
    "\u00c9": "E acute", "\u00c8": "E grave", "\u00ca": "E hat", "\u00cb": "E dots", "\u00c0": "A grave", "\u00c2": "A hat", "\u00c7": "C tail",
    "\u00ce": "I hat", "\u00cf": "I dots", "\u00d4": "O hat", "\u00d9": "U grave", "\u00db": "U hat", "\u016a": "U bar",
}  # fmt: skip
#: Heavier than it is drawn, and more so where the blade leans: a name is read over a sky.
WEIGHT = 1.36
#: How far the points of the title and of the alphabet go beyond their drawing.
REACH = {"title": 1.5, "font": 1.45}
#: The title is the heaviest of all.
BOLD = 1.3
#: One hundred units of the drawing for a capital of 700 thousandths.
SCALE = 7


def heavy(strokes, k, reach):
    """The same strokes, with a wider blade that thins down more, and points that go further. The points stay points."""
    out = []
    for s in strokes:
        s = [(x, y, w * (1 + (k - 1) * min(1, max(0, (w - 3.5) / 3)))) if w > 1 else (x, y, w) for x, y, w in s]
        for end, near in ((0, 1), (-1, -2)):
            x, y, w = s[end]
            if w <= 1:
                a, b, _ = s[near]
                s[end] = (a + (x - a) * (1 + (reach - 1) * 0.7), b + (y - b) * reach, w)
        out.append(s)
    return out


def engrave(shape, rng):
    """The light on the letters: short cuts that lean all the same way, as on the skies of the game, near the head of each one."""
    inside, cuts = shape.buffer(-3.4), []
    left, _, right, _ = shape.bounds
    for x in np.arange(left - 60, right + 60, 4.6):
        low = rng.uniform(34, 60)
        line = stroke([(x + 34, -24, 0.9), (x + 17, 8, 1.1), (x - low * 0.5 + 17, low, 0.2)])
        cuts.append(line.intersection(inside))
    return unary_union([g for c in cuts for g in getattr(c, "geoms", [c]) if g.geom_type == "Polygon" and g.area > 3])


def font():
    """Writes the alphabet as a font. Small letters are a second cut of the capitals."""
    from fontTools.fontBuilder import FontBuilder
    from fontTools.pens.ttGlyphPen import TTGlyphPen

    def glyph(strokes, rng):
        pen = TTGlyphPen(None)
        shape = carve(heavy(strokes, WEIGHT, REACH["font"]), rng, 0.8, (4, 11))
        for g in getattr(shape, "geoms", [shape]):
            for hole, ring in [(False, g.exterior), *((True, r) for r in g.interiors)]:
                pts = np.array(ring.simplify(0.45).coords)[:-1]
                if len(pts) < 3 or Polygon(pts).area < 6:
                    continue
                turn = np.sum(pts[:, 0] * np.roll(pts[:, 1], -1) - np.roll(pts[:, 0], -1) * pts[:, 1]) > 0
                pts = pts if turn != hole else pts[::-1]
                pts = [(int(round(x * SCALE)), int(round((100 - y) * SCALE))) for x, y in pts]
                pen.moveTo(pts[0])
                for p in pts[1:]:
                    pen.lineTo(p)
                pen.closePath()
        return pen.glyph()

    glyphs, widths, codes = {".notdef": TTGlyphPen(None).glyph(), "space": TTGlyphPen(None).glyph()}, {".notdef": 300, "space": 250}, {32: "space", 0xA0: "space"}
    letters = dict(ALPHABET)
    for sign, made in ACCENTS.items():
        base, mark = made.split()
        wide, strokes = ALPHABET[base]
        letters[sign] = (wide, [*strokes, *[[(x + wide / 2 + 1, y, w) for x, y, w in s] for s in MARKS[mark]]])
    for cut, seed in (("", 7), (".second", 19)):
        for sign, (wide, strokes) in letters.items():
            small = sign.lower()
            if cut and small == sign:
                continue
            rng = np.random.default_rng(seed + ord(sign))
            name = f"u{ord(sign):04X}{cut}"
            if cut:
                # The second cut leans a little the other way, and stands a little lower.
                strokes = [[(x + (50 - y) * 0.03, 50 + (y - 50) * 0.97 + 1.5, w) for x, y, w in s] for s in strokes]
            glyphs[name], widths[name] = glyph(strokes, rng), int((wide + 4) * SCALE)
            codes[ord(small if cut else sign)] = name
    # The typed apostrophe and the printed one are the same cut.
    codes[0x2019] = codes[ord("'")]
    build = FontBuilder(1000, isTTF=True)
    build.setupGlyphOrder(list(glyphs))
    build.setupCharacterMap(codes)
    build.setupGlyf(glyphs)
    build.setupHorizontalMetrics({k: (w, glyphs[k].xMin if glyphs[k].numberOfContours else 0) for k, w in widths.items()})
    build.setupHorizontalHeader(ascent=930, descent=-170)
    build.setupNameTable({"familyName": "Lame", "styleName": "Regular"})
    build.setupOS2(sTypoAscender=930, sTypoDescender=-170, sTypoLineGap=0, usWinAscent=1020, usWinDescent=180, sCapHeight=700)
    build.setupPost(keepGlyphNames=False)
    build.font.flavor = "woff2"
    build.font.save(FONT)
    print(FONT, FONT.stat().st_size, "octets", len(codes), "signes")


if __name__ == "__main__":
    rng = np.random.default_rng(41)
    x, letters = 0.0, []
    for i, sign in enumerate("R4NC*N3"):
        if sign == "*":
            hole = x
            x += WIDE + 5
            continue
        wide, strokes = LETTERS[sign]
        # The first and the last letter hold the others, as two hands.
        lift, k = (0, 4, -3, 2, 0, 3, -4)[i], (1.14, 1, 1.04, 1, 1, 1.04, 1.12)[i]
        shape = affinity.scale(carve(heavy(strokes, BOLD, REACH["title"]), rng, 1.05, (2.4, 7.5)), k, k, origin=(0, 50))
        letters.append(affinity.translate(shape, x, lift))
        x += wide * k + 4
    hull, lid = (carve(heavy(s, 1.16, 1.05), rng, 1, (2.4, 7)) for s in (HULL, LID))
    cuts = engrave(unary_union([*letters, affinity.translate(unary_union([hull, lid]), hole)]), rng)
    OUT.write_text(
        "/** Made by tools/lettering.py: do not edit. The letters of the name, cut with a blade. */\n"
        f"/** The six plain letters, 100 high. */\nexport const LETTERS =\n  \"{''.join(map(path, letters))}\";\n"
        f"/** Width of the name, and where its fourth letter stands. */\nexport const NAME = {{ wide: {round(x, 1)}, mark: {round(hole, 1)} }};\n"
        f"/** The fourth letter: a hull seen from the front. */\nexport const HULL =\n  \"{path(hull)}\";\n"
        f"/** The eyelid above it. */\nexport const LID =\n  \"{path(lid)}\";\n"
        f"/** The light cut in the head of all the letters. */\nexport const CUTS =\n  \"{path(cuts)}\";\n"
    )
    print(OUT, OUT.stat().st_size, "octets", round(x, 1))
    font()
