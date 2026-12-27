# 326: the marks a face can have, painted into their rows of art/person3/faces.png over the plain farmer of row 1.
#   python3 tools/sprites/marks_draft.py [scar,tattoo]     then python3 tools/sprites/people.py
# A mark is only its own pixels: the build keeps whatever a row changes from row 1, so a mark painted on an older face
# stamps that face's eye over the eye the player picked (the scar and the tattoo did, from 245 to 326). Run this again
# after the plain farmer of row 1 changes. None may touch an eye of any style (tests/creator-art.test.mjs).
# Rerunning it paints over the rows it is given (all it knows, unless named); every other row is left alone.
#
# A mark on one cheek shows from that side only: the farmer's right is on the left of the front view and faces you when
# they walk right.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P

SCAR, MOLE, BLUE, STAIN = (190, 112, 100), (164, 92, 82), (48, 70, 150), (180, 98, 92)   # skin shades follow the skin picked; the blue is drawn as it is
MARKS = {   # mark: {view: {(x, y): colour}}
    'mole': {'down': {(14, 21): MOLE}, 'left': {(8, 21): MOLE}},
    'scar': {'down': {(14, 17): SCAR, (14, 21): SCAR, (13, 22): SCAR},   # one cut: a nick in the brow, then on below the eye
             'left': {(7, 17): SCAR, (8, 21): SCAR, (9, 22): SCAR}},
    'birthmark': {'down': {(8, 21): STAIN, (9, 21): STAIN, (7, 20): STAIN},
                  'right': {(14, 20): STAIN, (14, 21): STAIN, (13, 21): STAIN}},
    'tattoo': {'down': {(16, 19): BLUE, (16, 20): BLUE, (15, 21): BLUE},
               'left': {(8, 19): BLUE, (9, 20): BLUE, (8, 21): BLUE}},
}

def paint(names):
    path = os.path.join(P.ART, 'faces.png'); im = Image.open(path).convert('RGBA')
    for name in names:
        row = P.FACES.index(('mark', name))
        for i, view in enumerate(P.FACE_VIEWS):
            cell = P.cell(im, i, 0)
            for q, c in MARKS[name].get(view, {}).items(): cell.putpixel(q, c + (255,))
            im.paste(cell, (i * P.W, row * P.H))
    im.save(path)

if __name__ == '__main__':
    paint(sys.argv[1].split(',') if len(sys.argv) > 1 else list(MARKS))
