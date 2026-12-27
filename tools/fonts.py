"""Cuts the fonts of the page down to the characters it uses, and adds the letter of the title.

Shippori Mincho B1 has no "ū": the letter is built here from its own "u" and a bar as thick as its serifs.

    python3 tools/fonts.py <folder holding the original .ttf files>
"""
import sys
from io import BytesIO
from pathlib import Path
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

OUT = Path(__file__).parent.parent / "src" / "fonts"
LETTER = 0x16B
FACES = {
    "shippori": "ShipporiMinchoB1_800ExtraBold.ttf",
    "barlow-400": "Barlow_400Regular.ttf",
    "barlow-500": "Barlow_500Medium.ttf",
    "barlow-600": "Barlow_600SemiBold.ttf",
}


def bar_over_u(font):
    """Draws the missing letter: the u of the font, a bar above it."""
    name = font.getBestCmap()[ord("u")]
    u, table = font["glyf"][name], font["glyf"]
    pen = TTGlyphPen(font.getGlyphSet())
    font.getGlyphSet()[name].draw(pen)
    left, right, low = u.xMin + 40, u.xMax - 60, u.yMax + 95
    points = [(left, low), (left, low + 92), (right, low + 92), (right, low)]
    pen.moveTo(points[0])
    for p in points[1:]:
        pen.lineTo(p)
    pen.closePath()
    table["umacron"] = pen.glyph()
    font["hmtx"]["umacron"] = font["hmtx"][name]
    if "vmtx" in font:
        font["vmtx"]["umacron"] = font["vmtx"][name]
    for t in font["cmap"].tables:
        if t.isUnicode():
            t.cmap[LETTER] = "umacron"


for out, face in FACES.items():
    target = OUT / f"{out}.woff2"
    wanted = set(TTFont(target).getBestCmap()) | {LETTER}
    font = TTFont(next(Path(sys.argv[1]).rglob(face)))
    if LETTER not in font.getBestCmap():
        bar_over_u(font)
        kept = BytesIO()
        font.save(kept)
        kept.seek(0)
        font = TTFont(kept)
    options = Options()
    options.flavor = "woff2"
    options.layout_features = ["kern", "liga", "tnum", "ccmp", "locl", "mark"]
    options.hinting = False
    cut = Subsetter(options)
    cut.populate(unicodes=wanted)
    cut.subset(font)
    font.flavor = "woff2"
    font.save(target)
    print(target.name, target.stat().st_size, "octets", LETTER in TTFont(target).getBestCmap())
