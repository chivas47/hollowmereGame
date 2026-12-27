# 327: face styles drawn to one head: painted into their rows of art/person3/faces.png over the plain farmer of row 1,
# as tools/sprites/marks_draft.py does the marks.
#   python3 tools/sprites/faces_draft.py [eyes:wide,nose:long]     then python3 tools/sprites/people.py
# Rerunning it paints over the rows it is given (all it knows, unless named); every other row is left alone.
#
# The face: eyes in columns 8 to 10 and 13 to 15, rows 18 to 20 (what a blink covers), the lid above; brows on rows 16
# and 17; the nose between the eyes; the mouth on rows 21 and 22; the jaw line from row 20 down. From the right the eye
# is columns 15 to 17 and the profile's line column 18.
# FRONT is drawn on the left half and mirrored (x to 23 - x); RIGHT is facing right, and facing left mirrors it (22 - x).
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P

C = {'U': (0, 0, 160), 'E': (60, 80, 230), 'e': (150, 170, 255), 'W': (255, 255, 255), 'w': (198, 196, 218), 'i': (30, 15, 38),   # the eye's paints
     'S': (255, 206, 180), 's': (240, 172, 152), 'm': (224, 152, 134), 'd': (206, 132, 116), 'l': (160, 84, 74), 'o': (120, 62, 58),   # skin, its shades, a lip, the outline
     'h': (122, 56, 8), 'H': (176, 86, 12)}   # a brow: its line and a lighter end

# each style: (FRONT, RIGHT), a view as (first row, first column, rows of letters); '.' leaves the plain face
STYLES = {
    # two glints over a wide iris, the lid right across
    'eyes:bright': ((18, 8, ['iii', 'WUW', 'EEe']), (18, 15, ['iii', 'WUW', 'EEe'])),
    # a row taller than the round eye, the lid up on row 17 and the iris round about the pupil; row 18 is no eye colour (185f)
    'eyes:wide': ((17, 8, ['iii', 'wiW', 'EUE', 'WeW']), (17, 15, ['iii', 'wiW', 'EUE', 'WeW'])),
    # the lid right across, one lash flicking up at the outer end
    'eyes:lashes': ((17, 7, ['i...', '.iii', '.wUW', '.WEe']), (17, 14, ['i...', '.iii', '.wUW', '.WEe'])),
    # inner end low, outer end high, in one line; clear of column 7, which some hair covers on row 16
    'brows:arched': ((16, 8, ['hh.', '.hh']), (16, 15, ['hh.', '.hh'])),
    'nose:small': ((20, 11, ['m']), (20, 18, ['d'])),
    'nose:broad': ((20, 11, ['d', 's']), (20, 18, ['So'])),
    'nose:long': ((18, 11, ['s', 's', 'd']), (19, 18, ['So', 'So'])),
    'mouth:smile': ((21, 10, ['d.', '.l']), (21, 16, ['ld'])),
    'mouth:grin': ((21, 10, ['lW', '.l']), (21, 16, ['lW'])),
    # the jaw stays as wide as the cheek down to a flat chin
    'face:square': ((21, 6, ['oS', '.ooo']), (21, 16, ['..o', 'sso'])),
    # the cheeks swell past the jaw, with a flush on each
    'face:full': ((20, 5, ['oS', '.oSd']), (21, 14, ['dd'])),
}

def cells(spec, view):
    y0, x0, rows = spec
    px = {(x0 + i, y0 + j): C[ch] for j, row in enumerate(rows) for i, ch in enumerate(row) if ch != '.'}
    if view == 'down': return {**px, **{(23 - x, y): c for (x, y), c in px.items()}}
    return px if view == 'right' else {(22 - x, y): c for (x, y), c in px.items()}

def paint(names):
    path = os.path.join(P.ART, 'faces.png'); im = Image.open(path).convert('RGBA')
    for name in names:
        kind, style = name.split(':'); row = P.FACES.index((kind, style)); front, side = STYLES[name]
        for i, view in enumerate(P.FACE_VIEWS):
            cell = P.cell(im, i, 0)
            for q, c in cells(front if view == 'down' else side, view).items(): cell.putpixel(q, c + (255,))
            im.paste(cell, (i * P.W, row * P.H))
    im.save(path)

if __name__ == '__main__':
    paint(sys.argv[1].split(',') if len(sys.argv) > 1 else list(STYLES))
