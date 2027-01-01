#!/usr/bin/env python3
# Roadmap 432: letters of Pixelify Sans drawn again where the font's own read as another letter, in its own pixels and
# at every weight. Its capital B had round left corners and a middle bar that stopped short of the stem, so it read as a
# G ("Gram", "Guy"). Run it on the font as it comes from Google Fonts or on the one in the game: the result is the same.
#   pip install fonttools brotli
#   python3 tools/fonts/pixelify_letters.py assets/fonts/pixelify-sans-latin.woff2
# A letter: its contours as corners (outside clockwise, holes the other way), and for each line its corners stand on,
# how far that line moves from weight 400 to 700. Then set LETTERS_REV in tests/font-letters.test.mjs to the new file's sha1.
import sys
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphCoordinates
from fontTools.ttLib.tables.TupleVariation import TupleVariation
from fontTools.ttLib.tables.ttProgram import Program
from array import array

LETTERS = {
    'B': {
        'contours': [
            [(60, -12), (60, 631), (433, 631), (433, 540), (525, 540), (525, 350), (433, 350), (433, 270), (525, 270), (525, 78), (433, 78), (433, -12)],
            [(161, 88), (423, 88), (423, 260), (161, 260)],
            [(161, 359), (423, 359), (423, 530), (161, 530)],
        ],
        'x': {60: 1, 161: 27, 423: -9, 433: 20, 525: 17},
        'y': {-12: 1, 78: -4, 88: 37, 260: -14, 270: 27, 350: -19, 359: 22, 530: -29, 540: 12, 631: 7},
        'advance': 17,
    },
}

def redraw(font, ch, d):
    name = font.getBestCmap()[ord(ch)]; points = [p for c in d['contours'] for p in c]
    g = Glyph(); g.numberOfContours = len(d['contours']); ends, n = [], -1
    for c in d['contours']: n += len(c); ends.append(n)
    g.endPtsOfContours = ends; g.coordinates = GlyphCoordinates(points); g.flags = array('B', [1] * len(points)); g.program = Program(); g.program.fromBytecode(b'')
    font['glyf'][name] = g; g.recalcBounds(font['glyf'])
    font['hmtx'][name] = (font['hmtx'][name][0], g.xMin)
    moves = [(d['x'][x], d['y'][y]) for x, y in points] + [(0, 0), (d['advance'], 0), (0, 0), (0, 0)]   # the last four: the letter's own space
    font['gvar'].variations[name] = [TupleVariation({'wght': (0.0, 1.0, 1.0)}, moves)]

def main(path):
    font = TTFont(path, recalcTimestamp=False)
    for ch, d in LETTERS.items(): redraw(font, ch, d)
    font.flavor = 'woff2'; font.save(path)

if __name__ == '__main__': main(sys.argv[1])
