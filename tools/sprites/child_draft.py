# 183e: a draft child for Nuno to repaint: art/person3/body-child.png in body.png's layout (rows down, up, right, left;
# columns stand, step a, pass, step b, seated). As on the older sheets (person.py, v223), a child is the adult's head
# CHILD_DY rows lower on a shorter, narrower body, so the head is most of the height and every hair, hat and face style
# fits a child unchanged (the game draws the head's parts CHILD_DY lower). The head does not bob on a step.
#   python3 tools/sprites/child_draft.py [--force]
#
# The body is cut from each adult frame: rows KEEP (shoulders, the hands, the waist, a leg row and the feet),
# and in the front and back views the two columns beside the middle taken out, so the shoulders come in a pixel a side.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P

W, H = 24, 32
ROWS = ['down', 'up', 'right', 'left']
COLS = P.SEAT_COL + 1
CHILD_DY = 4   # about four fifths of an adult's height: 5 left a head on feet, 3 a short adult
NECK = 23
KEEP = [25, 26, 28, 30, 31]   # the adult's body rows a child keeps (stand): shoulders, the hands, the waist, the legs, the feet
NARROW = (8, 15)                   # front and back: these columns go, the sides closing in

def child(frame, view, dy, stand, seated=False):
    out = Image.new('RGBA', (W, H))
    head, n = (frame, NECK + dy) if seated else (stand, NECK)   # the stand's head, lower, never bobbing; seated, the
    for y in range(n):                                           # seat's (as low as the adult's, so the hair fits it)
        for x in range(W):
            p = head.getpixel((x, y))
            if p[3] and y + CHILD_DY < H: out.putpixel((x, y + CHILD_DY), p)
    top = H - len(KEEP)
    for i, sy in enumerate(KEEP):
        src = min(sy + dy, H - 1)
        xs = [x for x in range(W) if view in ('right', 'left') or x not in NARROW]
        off = (W - len(xs)) // 2 if view in ('down', 'up') else 0
        for j, x in enumerate(xs):
            p = frame.getpixel((x, src))
            if not p[3]: continue
            q = (j + off if view in ('down', 'up') else x, top + i)
            if not out.getpixel(q)[3] or i: out.putpixel(q, p)   # the chin stays over the collar
    return out

def build(force=False):
    body = Image.open(os.path.join(ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    out = Image.new('RGBA', body.size)
    for r, view in enumerate(ROWS):
        stand = P.cell(body, 0, r)
        for c in range(COLS):
            im = P.cell(body, c, r)
            out.alpha_composite(child(im, view, P.top(im) - P.top(stand), stand, c == COLS - 1), (c * W, r * H))
    path = os.path.join(ROOT, 'art', 'person3', 'body-child.png')
    if os.path.exists(path) and not force: sys.exit(f'{path} exists (--force to overwrite)')
    out.save(path)

if __name__ == '__main__':
    build('--force' in sys.argv)
