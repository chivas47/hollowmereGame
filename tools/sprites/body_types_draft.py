# 183e: draft body types for Nuno to repaint: art/person3/body-<type>.png in body.png's layout (rows down, up, right,
# left; columns stand, step a, pass, step b, seated). As on the older sheets (person.py 180d), each type is the adult's
# frames reshaped, not redrawn, so every outfit and extra can follow it by the same rule; at 24 x 32:
#   slim    from the collar down a pixel narrower each side: the torso loses its two middle columns, each leg facing you
#           or away its inner column (the gap between the legs stays); from the side only the torso
#   broad   the shoulders and arms a pixel wider each side (the two middle columns doubled); 328: the waist row and the
#           legs as they are, so the outline narrows downwards
#   round   328: the waist row and the hips down to the knee a pixel wider each side, the shoulders, arms and feet as they
#           are, so the outline widens downwards; from the side a belly, in front only
#   tall    two rows more: a chest row and a leg row doubled, the head two rows higher
#   petite  two rows less: a chest row and a leg row taken out, the head two rows lower
# Seated, the legs come forward, so tall and petite change two torso rows there instead.
#   python3 tools/sprites/body_types_draft.py [type ...] [--force]
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P

W, H = 24, 32
CX = W // 2
ROWS = ['down', 'up', 'right', 'left']
COLS = P.SEAT_COL + 1
KNEE = H - 3   # the last row of a round body's hips
TYPES = ['slim', 'broad', 'round', 'tall', 'petite']

def reshape(px, t, collar, hips, view, seated):
    """{(x, y): rgba} reshaped; collar the shirt's first row, hips the trousers' first row in this frame"""
    side = view in ('right', 'left')
    out = {}
    if t in ('slim', 'broad', 'round'):
        lo, hi = {'slim': (collar, hips - 1 if side else H - 1), 'broad': (collar, hips - 2),
                  'round': (collar + 2 if side else hips - 1, KNEE)}[t]
        for (x, y), c in px.items():
            if not lo <= y <= hi: out[(x, y)] = c; continue
            if t == 'slim':
                drop = (CX - 2, CX + 1) if y >= hips else (CX - 1, CX)   # legs: each one's inner column
                if side:   # 188: the shade behind the arm and one of the arm's three columns, so the hand stays
                    drop = (9, 11) if view == 'right' else (11, 13)
                    if x not in drop: out[(x + (1 if x < drop[0] else -1 if x > drop[1] else 0), y)] = c
                    continue
                if x in drop: continue
                out[(x + (1 if x < drop[0] else 0) if x < CX else x - (1 if x > drop[1] else 0), y)] = c
            elif t == 'round' and side:   # in profile the belly is in front only
                at = 14 if y >= hips else 15   # 188: ahead of the arm, so the hand keeps its width
                front = x >= at if view == 'right' else x <= 22 - at
                out[(x + (1 if view == 'right' else -1) if front else x, y)] = c
                if x == (at if view == 'right' else 22 - at): out[(x, y)] = c
            elif t == 'round' and y >= hips:   # the hips: each leg a pixel wider, the gap between them as it is
                out[(x - 1 if x < CX - 1 else x + 1 if x > CX else x, y)] = c
                if x in (CX - 2, CX + 1): out[(x, y)] = c
            elif side:   # 188: broad: the chest and the back wider, the arm between them as it is
                lo_x, hi_x = (9, 15) if view == 'right' else (7, 13)
                if x <= lo_x: out[(x - 1, y)] = c
                if x >= hi_x: out[(x + 1, y)] = c
                if lo_x <= x <= hi_x: out[(x, y)] = c
            else:
                out[(x - 1 if x < CX else x + 1, y)] = c
                if x in (CX - 1, CX): out[(x, y)] = c   # the middle doubled
        return out
    sgn = -1 if t == 'tall' else 1
    # the rows doubled or taken out; 310: on a step's short torso the foot is up in the second leg row, so the first goes
    chest, leg = collar + 2, hips + (hips - collar >= 5)
    cut = [chest, chest + 1] if seated else [chest, leg]   # seated, two torso rows: the head moves as far either way
    for (x, y), c in px.items():
        n = sum(1 for r in cut if y < r)   # how many cut rows are below this pixel: it moves that far
        if t == 'tall':
            out[(x, y - n)] = c
            if y in cut: out[(x, y - n - 1)] = c   # the row doubled
        else:
            if y in cut: continue
            out[(x, y + n)] = c
    return out

def build(t, force=False):
    body = Image.open(os.path.join(ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    out = Image.new('RGBA', body.size)
    for r, view in enumerate(ROWS):
        stand = P.cell(body, 0, r)
        for c in range(COLS):
            im = P.cell(body, c, r)
            dy = P.top(im) - P.top(stand)
            parts = {q: k for q, (k, _) in P.split_frame(im, view, 0).items()}
            collar = 23 + dy
            legs = [y for (x, y), k in parts.items() if k == 'pants' and y >= collar]
            hips = min(legs) if legs else H
            px = {(x, y): im.getpixel((x, y)) for x in range(W) for y in range(H) if im.getpixel((x, y))[3]}
            cell = Image.new('RGBA', (W, H))
            for (x, y), p in reshape(px, t, collar, hips, view, c == P.SEAT_COL).items():
                if 0 <= x < W and 0 <= y < H: cell.putpixel((x, y), p)
            out.alpha_composite(cell, (c * W, r * H))
    path = os.path.join(ROOT, 'art', 'person3', f'body-{t}.png')
    if os.path.exists(path) and not force: sys.exit(f'{path} exists (--force to overwrite)')
    out.save(path)

if __name__ == '__main__':
    for t in [a for a in sys.argv[1:] if not a.startswith('--')] or TYPES: build(t, '--force' in sys.argv)
