# 183f: draft idle poses for Nuno to repaint: art/person3/poses.png, one pose per row (ROWS), columns down, up, right,
# left (as body.png's rows), each drawn over the standing farmer (body.png's stand column). person_full.py takes a pose
# as the pixels it changes on the stand.
#   python3 tools/sprites/pose_draft.py [out.png] [--force]
#
# Chibi arms are short: a raised hand reaches the ear, not the top of the head. Facing you the arms are columns 4-6 and
# 17-19 (outline, sleeve, shade), sleeves rows 23-25, the hands row 26; from the side the near arm is columns 8-10, the
# hand at 11-12 rows 27-28.
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
W, H = 24, 32
VIEWS = ['down', 'up', 'right', 'left']
ROWS = ['stretch']
# Colours from body.png: the shirt's own tones (the torso's, not the hanging arm's brighter mint), the hand's skin
COL = {'K': (30, 15, 38), 'C': (136, 186, 185), 'c': (107, 153, 141), 'd': (57, 83, 97),
       'S': (233, 201, 163), 's': (202, 174, 154), 'p': (49, 21, 30)}

def grid(y0, x0, rows):
    return {(x0 + i, y0 + j): ch for j, row in enumerate(rows) for i, ch in enumerate(row) if ch != '.'}
def mirror(px): return {(W - 1 - x, y): c for (x, y), c in px.items()}

# The arm raised beside the head, the hand at the ear (the person's right facing you; mirrored for the other arm): the
# sleeve from the shoulder (columns 4-6, row 23) out and up, the hand above its cuff
ARM_UP = grid(16, 0, ['.KK.....',
                      'KSSK....',
                      'KSsK....',
                      'KCcK....',
                      'KCcK....',
                      '.KCcK...',
                      '..KCcK..',
                      '...KCcK.'])
# The hanging arm taken off facing you: its columns 4-6 (outline, sleeve, shade, the hand at row 26) cleared, the
# torso's side (column 7) outlined
ARM_OFF = {**{(x, y): '-' for x in (4, 5, 6) for y in range(24, 28)}, **{(7, y): 'K' for y in range(24, 27)}}
# From the side: the hand that hung at the hip (columns 11-12, rows 27-29) gives way to the shirt and the trousers
SIDE_OFF = {(11, 27): 'c', (12, 27): 'c', (11, 28): 'C', (12, 28): 'C', (11, 29): 'p', (12, 29): 'p'}

POSES = {
    'stretch': {   # both arms up beside the head, a morning stretch
        'down': {**ARM_OFF, **mirror(ARM_OFF), **ARM_UP, **mirror(ARM_UP)},
        'up': {**ARM_OFF, **mirror(ARM_OFF), **ARM_UP, **mirror(ARM_UP)},
        'right': {**SIDE_OFF, **{(x + 3, y): c for (x, y), c in ARM_UP.items()}},   # the near arm up at the back of the head, from the shoulder
    },
}

def build(path, force=False):
    if os.path.exists(path) and not force:
        sys.exit(f'{path} exists (Nuno may have painted it): pass --force to overwrite')
    body = Image.open(os.path.join(ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    sheet = Image.new('RGBA', (W * 4, H * len(ROWS)))
    for r, name in enumerate(ROWS):
        for v, view in enumerate(VIEWS):
            src = 'right' if view == 'left' else view
            cell = body.crop((0, VIEWS.index(src) * H, W, VIEWS.index(src) * H + H))
            for (x, y), ch in POSES[name][src].items():
                cell.putpixel((x, y), (0, 0, 0, 0) if ch == '-' else COL[ch] + (255,))
            if view == 'left': cell = cell.transpose(Image.FLIP_LEFT_RIGHT)   # a draft: the right view mirrored
            sheet.alpha_composite(cell, (v * W, r * H))
    sheet.save(path)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.chdir(ROOT)
    build(args[0] if args else 'art/person3/poses.png', '--force' in sys.argv)
