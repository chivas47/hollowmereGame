# 327: face styles drawn over the plain farmer of row 1 into their own rows of art/person3/faces.png, one at a time, each
# once Nuno has picked it.
#   python3 tools/sprites/face_draft.py [eyes:wide,brows:arched]     then python3 tools/sprites/people.py
# Rerunning it paints over the rows it is given (all it knows, unless named); every other row is left alone.
#
# An eye keeps to what a blink covers (render/sprites.js drawBlink, from the anchors): columns 8 to 10 and 13 to 15 facing you,
# 15 to 17 from the right, rows 18 to 20, and from the side the lash line on row 17. A pixel outside that stays when the eye
# shuts. No eye colour on row 18 (185f). Facing you row 17 is the brow's: a lash line there would stay too.
#
# A brow keeps to rows 16 and 17, which every hair style leaves bare. Shut from the side, the eye takes row 17 with it, so the part
# on row 16 must hold together alone; a low hat takes row 16, so the part on row 17 is two pixels, not a dot.
#
# A nose has columns 11 and 12 facing you, between the eyes, down to row 20: the mouth starts on row 21. From the side column 18 is
# the face's line; a nose stands one pixel out from it and two rows tall, as one row alone reads as a beak.
#
# A mouth has row 21 and the chin's shade below it, columns 10 to 13 facing you, 16 and 17 from the side: row 20 is the eye's.
# Teeth are pure white, or they take the skin's colour.
#
# A face shape redraws the edge below the eyes, rows 20 to 22, and closes it: the line ('o') runs on under the chin. The face is
# drawn over the hair but its sheet holds only what differs from the plain face, so a pixel left the same lets a curl show through.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P

C = {'U': (0, 0, 160), 'E': (60, 80, 230), 'e': (150, 170, 255), 'W': (255, 255, 255), 'w': (198, 196, 218), 'i': (30, 15, 38),   # person3_split.py PAINT
     'h': (122, 56, 8), 'H': (176, 86, 12),   # a brow, and its lighter ends
     'S': (255, 206, 180), 's': (240, 172, 152), 'd': (206, 132, 116), 'o': (120, 62, 58),   # skin, its shade, a deeper shade, the face's line
     'l': (228, 130, 140), 'm': (200, 80, 96)}   # a lip, and the line of a mouth
# each: (facing you, the left half, mirrored at 23 - x; facing right, mirrored at 22 - x), as (first row, first column, rows); '.' leaves
# the plain face
STYLES = {
    # a glint either side of the pupil, over a band of the eye colour, lit
    'eyes:bright': ((18, 8, ['ii.', 'WUW', 'eEe']), (18, 15, ['iii', 'WUW', 'eEe'])),
    # a row taller than the round eye, opening upward, the lid coming down at the outer corner
    'eyes:wide': ((18, 8, ['iwW', 'WUW', 'WEe']), (17, 15, ['iii', 'iwW', 'WUW', 'WEe'])),
    # the round eye with a lash down its outer corner; from the side it also turns up at the back
    'eyes:lashes': ((18, 8, ['ii.', 'iUW', 'WEe']), (17, 15, ['i..', 'iii', 'iUW', 'WEe'])),
    # raised over the eye, the tail dropping at the outer end
    'brows:arched': ((16, 7, ['.hhH', 'Hh..']), (16, 15, ['.hH', 'Hh.'])),
    # a soft shadow; from the side a tint on the face's line
    'nose:small': ((20, 11, ['s']), (20, 18, ['d'])),
    # one dark, low shadow; from the side low and blunt
    'nose:broad': ((20, 11, ['d']), (20, 18, ['So', 'so'])),
    # the whole bridge, with a dark tip; from the side a row higher
    'nose:long': ((18, 11, ['s', 's', 'd']), (19, 18, ['So', 'So'])),
    'mouth:small': ((21, 11, ['m']), (21, 17, ['m'])),
    # one line, softer at the corners
    'mouth:smile': ((21, 10, ['dm']), (21, 16, ['dm'])),
    # teeth between soft corners, over a lip
    'mouth:grin': ((21, 10, ['lW', '.l']), (21, 16, ['lW'])),
    # the jaw as wide as the cheeks, its corners clipped; from the side the plain chin, lit to its corner: a corner past it stood
    # alone below sunglasses and in the edge of a full beard
    'face:square': ((21, 6, ['osS', '.ooo']), (21, 17, ['S'])),
    # round cheeks a pixel past the jaw, shaded at the edge
    'face:full': ((20, 5, ['oss', '.osS', '..ooo']), (21, 14, ['ss'])),
}

def paint(names):
    path = os.path.join(P.ART, 'faces.png'); im = Image.open(path).convert('RGBA')
    for name in names:
        front, side = STYLES[name]
        for i, view in enumerate(P.FACE_VIEWS):
            cell = P.cell(im, i, 0); y0, x0, rows = front if view == 'down' else side
            for j, row in enumerate(rows):
                for n, ch in enumerate(row):
                    if ch == '.': continue
                    x = x0 + n
                    for q in ((x, 23 - x) if view == 'down' else (x,) if view == 'right' else (22 - x,)): cell.putpixel((q, y0 + j), C[ch] + (255,))
            im.paste(cell, (i * P.W, P.FACES.index(tuple(name.split(':'))) * P.H))
    im.save(path)

if __name__ == '__main__':
    paint(sys.argv[1].split(',') if len(sys.argv) > 1 else list(STYLES))
