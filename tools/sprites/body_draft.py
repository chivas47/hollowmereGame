# 188: the farmer's body below the head, repainted in every frame of art/person3/body.png (rows down, up, right, left;
# columns stand, step a, pass, step b, seated). Nuno's heads and his front and back tops are kept as painted; this paints:
#   side views   the whole body: a torso in profile with the near arm hanging over it, and a walk in which the legs
#                stride and the near arm swings against the near leg (step a: near leg forward, arm back; step b: near
#                leg back, arm forward; pass: the far foot lifted behind the planted one)
#   front, back  the legs: two trouser legs with a gap and their own shoes, one foot lifted on each step
# Drafting only, as the other *_draft.py: the game never reads it, and body.png is the source from then on.
#   python3 tools/sprites/body_draft.py --force     then outfit_draft.py --force, pose_draft.py --force, person_full.py
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from person3_split import PAINT

W, H = 24, 32
NECK = 23
K = (28, 14, 34)   # the line
COL = {'K': K, **{ch: rgb for rgb, (ch, _) in PAINT.items()}}
MIRROR = 22        # the left view is the right one at 22 - x, as Nuno's left head is

TORSO = ['..KcCCcdK.',
         '.KcdLCCdCK',
         '.KcdLCcdCK',
         '.KcdSSsdCK',
         '.KddSsddcK']
# facing right: column -> (first x, first y, rows down to the feet)
SIDE = {
    0: (7, 23, TORSO + ['..KpPPPpK.',
                        '..KpPPPpK.',
                        '..KppPPpK.',
                        '..KbBBBBbK']),
    1: (5, 24, ['....KcCCcdK...',
                '...KLCCdCCCK..',
                '..KLCcdCCCCK..',
                '..KSSdcCCCcK..',
                '..KSsKdccccK..',
                '....KpPPPPpK..',
                '...KppPKPPPpK.',
                '..KbbbK.KBBBbK']),
    2: (7, 23, TORSO + ['..KpPPPpK.',
                        '..KpPPPpK.',
                        '.KbpKPPpK.',
                        '....KBBBbK']),
    3: (5, 24, ['....KcCCcdK...',
                '...KcCdLCdCK..',
                '...KcCCdLCcK..',
                '...KcCCCdSSSK.',
                '...KdccccdSsK.',
                '....KPPPpppK..',
                '...KPPPKpppK..',
                '..KBBBK.KbbbbK']),
    4: (5, 25, ['....KcCCcdK...',
                '...KcLCcdCCK..',
                '...KcCCcdCCK..',
                '...KcCLCddcK..',
                '...KdcdCSSsK..',
                '...KpPPPPPPBBK',
                '....KppppppbbK']),
}
# facing you and away: the legs, from x 7
STAND = ['KpPPPPPPpK', 'KpPPppPPpK', 'KpPPKKPPpK', 'KBBbKKbBBK']
LIFT = ['KpPPPPPPpK', 'KBBbKPPPpK', '.....KbBBK']
LEGS = {0: (28, STAND), 1: (29, LIFT), 2: (28, STAND), 3: (29, [r[::-1] for r in LIFT])}
SEAT = {'down': (30, ['KpPPPPPPpK', 'KBBbKKbBBK']), 'up': (30, ['KpPPPPPPpK', 'KppppppppK'])}

def paint(im, ox, oy, x0, y0, rows, flip=False):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            x = MIRROR - (x0 + i) if flip else x0 + i
            if ch != '.': im.putpixel((ox + x, oy + y0 + j), COL[ch] + (255,))

def clear(im, ox, oy, y0):
    for y in range(y0, H):
        for x in range(W): im.putpixel((ox + x, oy + y), (0, 0, 0, 0))

def build(path):
    im = Image.open(path).convert('RGBA')
    for r, view in enumerate(['down', 'up', 'right', 'left']):
        for c in range(5):
            if view in ('right', 'left'): x0, y0, rows = SIDE[c]
            else: x0, (y0, rows) = 7, SEAT[view] if c == 4 else LEGS[c]
            clear(im, c * W, r * H, y0)
            paint(im, c * W, r * H, x0, y0, rows, view == 'left')
    im.save(path)

if __name__ == '__main__':
    if '--force' not in sys.argv: sys.exit('repaints art/person3/body.png below the head (Nuno may have painted it since): pass --force')
    build(os.path.join(ROOT, 'art', 'person3', 'body.png'))
