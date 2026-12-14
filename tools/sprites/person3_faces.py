# 182c: the face parts of the 32 x 40 chibi sheet (art/person3): eyes, brows, noses, mouths, face shapes and marks,
# beside the pilot's round eyes, soft brows and small mouth (tools/sprites/person3_from_pilot.py). Writes one PNG per
# style (rows down, up, right; one column), in art/person.gpl's letters:
#   python3 tools/sprites/person3_faces.py
# Then edit the PNGs by hand; rerunning this overwrites the styles it lists.
#
# Facing you, an eye is three columns (outer, middle, inner: 11-13 and 20-18) on rows 23-24, where the blink and the
# faces cover it (ANCHORS person3); brows on rows 21-22 over columns 11-14; the nose's tip at (15, 25); the mouth on row
# 26 at columns 15-16; cheeks at 11 and 20. From the side the eye is columns 20-21, the nose's tip (24, 24), the mouth
# (22, 26). Every face part is drawn once for the person's right and mirrored for their left (x -> 31 - x).
import os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
W = 32

def pal():
    out = {}
    for line in open(os.path.join(ROOT, 'art', 'person.gpl')):
        p = line.split()
        if len(p) >= 4 and p[0].isdigit(): out[p[3]] = (int(p[0]), int(p[1]), int(p[2]), 255)
    return out

def eye(rows, outer=11, step=1):
    """rows {y: [outer, middle, inner]} -> {(x, y): letter} for one eye, columns from outer inwards."""
    return {(outer + i * step, y): L for y, r in rows.items() for i, L in enumerate(r) if L != '.'}

def both(px):
    """A part drawn on the person's right (the viewer's left) and mirrored onto their left."""
    out = dict(px)
    out.update({(W - 1 - x, y): L for (x, y), L in px.items()})
    return out

def side_eye(rows):   # from the side: columns 20 (back) and 21 (front)
    return {(20 + i, y): L for y, r in rows.items() for i, L in enumerate(r) if L != '.'}

EYES = {
    # a big iris with the light on it: colour where the white was
    'bright': (both(eye({23: 'I6E', 24: 'IIi'})), side_eye({23: 'IE', 24: 'Ii'})),
    # dark lashes flicked out at the outer corner
    'lashes': (both({**eye({23: '66E', 24: '6II'}), (10, 22): 'E', (11, 22): 'E', (10, 23): 'E'}),
               {**side_eye({23: '6E', 24: '6I'}), (19, 22): 'E', (20, 22): 'E', (19, 23): 'E'}),
    # a heavy upper lid in the skin's shade
    'narrow': (both(eye({23: 'sss', 24: '6EI'})), side_eye({23: 'ss', 24: 'EI'})),
    # white all round the pupil: a stare
    'wide': (both(eye({23: '6E6', 24: '6I6'})), side_eye({23: 'E6', 24: 'I6'})),
}
BROWS = {
    'arched': (both({(11, 22): 't', (12, 21): 'T', (13, 21): 'T', (14, 22): 't'}), {(19, 22): 't', (20, 21): 'T', (21, 21): 'T'}),
    'straight': (both({(11, 22): 'T', (12, 22): 'T', (13, 22): 'T'}), {(19, 22): 'T', (20, 22): 'T', (21, 22): 'T'}),
    'thick': (both({**{(x, 21): 'T' for x in (11, 12, 13)}, **{(x, 22): 't' for x in (11, 12, 13)}}),
              {**{(x, 21): 'T' for x in (19, 20, 21)}, **{(x, 22): 't' for x in (19, 20, 21)}}),
}
NOSES = {
    'small': ({(15, 25): '1'}, {(24, 24): '1'}),
    'broad': ({(14, 25): 'z', (15, 25): '1', (16, 25): 'S', (17, 25): 'z'}, {(24, 24): 'S', (24, 25): 's', (25, 24): 's'}),
    'long': ({(15, 23): 's', (15, 24): 's', (15, 25): '1', (16, 25): 's'}, {(25, 23): 'S', (25, 24): 's', (24, 25): 's'}),
}
MOUTHS = {
    'smile': ({(14, 25): 'z', (17, 25): 'z', (15, 26): 'M', (16, 26): 'M'}, {(22, 25): 'z', (22, 26): 'M'}),
    'grin': ({(14, 26): 'M', (15, 26): '6', (16, 26): '6', (17, 26): 'M', (15, 27): 'z', (16, 27): 'z'}, {(21, 26): 'M', (22, 26): '6'}),
}
FACES = {
    'full': (both({(9, 26): 's', (10, 27): 's'}), {(23, 27): 's', (22, 28): 's'}),
    'square': (both({(10, 27): 's', (11, 28): 'z'}), {(22, 28): 'z', (23, 27): 's'}),
}
MARKS = {
    'freckles': (both({(11, 25): 'K', (12, 26): 'K', (13, 25): 'K'}), {(21, 25): 'K', (22, 26): 'K', (20, 26): 'K'}),
    'mole': ({(19, 26): 'J'}, {(21, 27): 'J'}),
    'scar': ({(10, 23): 'Z', (10, 24): 'Z', (11, 25): 'Z'}, {(18, 23): 'Z', (18, 24): 'Z', (19, 25): 'Z'}),
    'tattoo': ({(10, 24): 'e', (10, 25): 'e'}, {(18, 25): 'e', (18, 26): 'e'}),
    'birthmark': ({(19, 27): 'Q', (20, 27): 'Q', (20, 28): 'Q'}, {}),   # on the person's left cheek: never seen from their right
}

def save(name, down, right):
    P = pal()
    img = Image.new('RGBA', (W, 40 * 3), (0, 0, 0, 0))
    for r, px in ((0, down), (2, right)):   # row 1, from behind: no face
        for (x, y), L in px.items(): img.putpixel((x, r * 40 + y), P[L])
    img.save(os.path.join(ROOT, 'art', 'person3', f'{name}.png'))

if __name__ == '__main__':
    n = 0
    for kind, styles in (('eyes', EYES), ('brows', BROWS), ('nose', NOSES), ('mouth', MOUTHS), ('face', FACES), ('mark', MARKS)):
        for style, (down, right) in styles.items(): save(f'{kind}-{style}', down, right); n += 1
    print(f'art/person3: {n} face parts')
