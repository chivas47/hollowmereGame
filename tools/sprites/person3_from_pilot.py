# 182a: cuts the pilot farmer (tools/sprites/pilot_farmer.py, art/pilot) into art/person3 parts in the person palette's
# letters (art/person.gpl): body.png (down, up, right x stand, step a, pass, step b, seated), hair-short, eyes-round,
# brows-soft and mouth-small. The pilot's outlines are dropped where they face the outside (the build draws those) and
# kept as inner lines (letters 7 8 9 0 d) inside; skin is filled in under the hair (a skull) so a bald head reads round.
#   python3 tools/sprites/person3_from_pilot.py
# Overwrites those five PNGs: once they are edited by hand, edit them instead (art/README.md).
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import pilot_farmer as P
from PIL import Image
OX, OY = 6, 12          # pilot 20 x 28 grid -> 32 x 40 frame
HAIR = {'A': '2', 'B': 'H', 'C': 'h', 'D': 'j'}
SKIN = {'a': '1', 'b': 'S', 'c': 's', 'd': 'z', 'r': 'S'}
SHIRT = {'S': '3', 'T': 'C', 'U': 'c', 'V': 'k', 'r': '3', 'R': 'c'}
PANTS = {'L': 'q', 'Y': '4', 'P': '4', 'Q': 'P', 'X': 'p'}
SHOES = {'g': '5', 'G': 'F', 'H': 'f'}
EYE = {'W': '6', 'w': '6', 'I': 'I', 'K': 'E'}
OUTL = {'skin': '7', 'shirt': '8', 'pants': '9', 'shoes': '0', 'hair': 'd'}
def kind(ch, head_row):
    if head_row:
        if ch in HAIR: return 'hair'
        if ch in SKIN: return 'skin'
        if ch in EYE: return 'eye'
    else:
        if ch in SKIN: return 'skin'
        if ch in SHIRT: return 'shirt'
        if ch in PANTS: return 'pants'
        if ch in SHOES: return 'shoes'
    return None
def letter(ch, k):
    return {'hair': HAIR, 'skin': SKIN, 'shirt': SHIRT, 'pants': PANTS, 'shoes': SHOES, 'eye': EYE}[k][ch]

def split(rows, view, brows, mouth, skull, dy=0):
    """rows: a 28-row pilot figure -> {part: {(x, y): letter}}"""
    out = {k: {} for k in ('body', 'hair', 'eyes', 'brows', 'mouth')}
    H = len(rows)
    get = lambda x, y: rows[y][x] if 0 <= y < H and 0 <= x < 20 else '.'
    for y, row in enumerate(rows):
        head = y - dy < 17
        for x, ch in enumerate(row):
            q = (x + OX, y + OY)
            if ch == '.': continue
            if head and (x, y - dy) in brows: out['brows'][q] = 'T'; out['body'][q] = 'S'; continue
            if head and (x, y - dy) in mouth: out['mouth'][q] = 'M'; out['body'][q] = 'S'; continue
            if ch == 'O':
                nb = [get(x + 1, y), get(x - 1, y), get(x, y + 1), get(x, y - 1)]
                if '.' in nb: continue
                ks = [kind(c, head) for c in nb if c != 'O']
                ks = [k for k in ks if k]
                if not ks: continue
                if 'hair' in ks:
                    out['hair'][q] = OUTL['hair']
                    if skull(x, y - dy): out['body'][q] = 'S'
                else:
                    k = max(set(ks), key=ks.count)
                    if k == 'eye': k = 'skin'
                    out['body'][q] = OUTL[k]
                continue
            k = kind(ch, head)
            if k == 'hair':
                out['hair'][q] = letter(ch, k)
                if skull(x, y - dy): out['body'][q] = 'S'
            elif k == 'eye':
                out['eyes'][q] = letter(ch, k); out['body'][q] = 'S'
            elif k: out['body'][q] = letter(ch, k)
    return out

def ell(cx, cy, rx, ry):
    return lambda x, y: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1
SK = {'down': ell(9.5, 9.5, 8.0, 7.2), 'up': ell(9.5, 9.5, 8.0, 7.2), 'right': ell(8.5, 9.5, 8.2, 7.2)}
BROWS = {'down': {(6, 10), (7, 10), (12, 10), (13, 10)}, 'up': set(), 'right': {(14, 10), (15, 10)}}
MOUTH = {'down': {(9, 14), (10, 14)}, 'up': set(), 'right': {(16, 14)}}

def shade_skull(body, view, dy=0):
    """Skin under the hair: lit top-left, shaded right, so a bald head still reads round."""
    xs = [x for (x, y) in body]; 
    for (x, y), L in list(body.items()):
        if L != 'S' or y > OY + 9 + dy: continue
        if (x - OX) <= 6 and y <= OY + 6 + dy: body[(x, y)] = '1'
        elif (x - OX) >= 15: body[(x, y)] = 's'

def steps(view):
    V = P.VIEWS[view]
    return V[:4]

# step frames, drawn level: the pilot's step frames had the hips one row shorter; put the hip row back
def level(head, up, legs, first):
    return P.figure(head, up, [first] + legs)
FR = {
 'down': [P.figure(P.HEAD_DOWN, P.UP_DOWN, P.LEGS_DOWN), level(P.HEAD_DOWN, P.UP_DOWN_A, P.LEGS_DOWN_A, P.LEGS_DOWN[0]),
          P.figure(P.HEAD_DOWN, P.UP_DOWN, P.LEGS_DOWN), level(P.HEAD_DOWN, P.UP_DOWN_B, P.LEGS_DOWN_B, P.LEGS_DOWN[0])],
 'up': [P.figure(P.HEAD_UP, P.back(P.UP_DOWN), P.LEGS_DOWN), level(P.HEAD_UP, P.back(P.UP_DOWN_B), P.LEGS_DOWN_A, P.LEGS_DOWN[0]),
        P.figure(P.HEAD_UP, P.back(P.UP_DOWN), P.LEGS_DOWN), level(P.HEAD_UP, P.back(P.UP_DOWN_A), P.LEGS_DOWN_B, P.LEGS_DOWN[0])],
 'right': [P.figure(P.HEAD_RIGHT, P.UP_RIGHT, P.LEGS_RIGHT), level(P.HEAD_RIGHT, P.UP_RIGHT_A, P.LEGS_RIGHT_A, P.LEGS_RIGHT[0]),
           P.figure(P.HEAD_RIGHT, P.UP_RIGHT, P.LEGS_RIGHT), level(P.HEAD_RIGHT, P.UP_RIGHT_B, P.LEGS_RIGHT_B, P.LEGS_RIGHT[0])],
}
# seated (seat 2): the upper body two rows lower; facing you the knees under the belt and the boots where they stood,
# from behind the seat hides the legs, from the side the thighs forward and the boots under the knees
SEAT = 2
SEATED_LEGS = {
 'down': [".....OPQQQQQQXO.....", "....OPPQQXXQQQXO....", ".....OgGHOOgGHO....."],
 'up': [".....OPQQQQQQXO.....", ".....OPQQQQQQXO.....", ".....OXXXXXXXXO....."],
 'right': [".....OPQQQQQQQXO....", ".....OXXXXXPQQXO....", "..........OgGGGHO..."],
}
def seated(view):
    rows = FR[view][0][:23] + SEATED_LEGS[view]
    assert len(rows) == 28 - SEAT, (view, len(rows))
    return ['.' * 20] * SEAT + rows

def save(name, cols_by_view, ncols):
    img = Image.new('RGBA', (32 * ncols, 40 * 3), (0, 0, 0, 0))
    pal = {}
    for line in open(os.path.join(ROOT, 'art', 'person.gpl')):
        p = line.split()
        if len(p) >= 4 and p[0].isdigit(): pal[p[3]] = (int(p[0]), int(p[1]), int(p[2]), 255)
    for r, view in enumerate(('down', 'up', 'right')):
        for c, d in enumerate(cols_by_view[view]):
            for (x, y), L in d.items():
                if 0 <= x < 32 and 0 <= y < 40: img.putpixel((c * 32 + x, r * 40 + y), pal[L])
    img.save(os.path.join(ROOT, 'art', 'person3', f'{name}.png'))

parts = {k: {v: [] for v in ('down', 'up', 'right')} for k in ('body', 'hair', 'eyes', 'brows', 'mouth')}
for view in ('down', 'up', 'right'):
    for i, rows in enumerate(FR[view] + [seated(view)]):
        assert len(rows) == 28, (view, i, len(rows))
        s = split(rows, view, BROWS[view], MOUTH[view], SK[view], SEAT if i == 4 else 0)
        if i == 4:   # seated: head parts are shifted by the build (seat), body drawn in place
            parts['body'][view].append(s['body']); continue
        shade_skull(s['body'], view)
        parts['body'][view].append(s['body'])
        if i == 0:
            for k in ('hair', 'eyes', 'brows', 'mouth'): parts[k][view].append(s[k])
for view in ('down', 'up', 'right'):   # the seated body's skull shaded like the standing one
    shade_skull(parts['body'][view][4], view, SEAT)
# 182d: the side view's ear, a C open to the face (the pilot's closed ring read as a swirl once other hair left it bare):
# skin with a deep fold, an inner line only on its back edge; the gaps the pilot's hair lines left round it filled in
EAR = {(13, 23): '7', (13, 24): '7', (13, 25): '7', (14, 22): '7', (14, 26): '7',
       (14, 23): 'S', (15, 23): 's', (14, 24): 's', (15, 24): 'z', (14, 25): 'S', (15, 25): 's', (16, 23): 'S', (16, 24): 'S', (16, 25): 'S',
       (15, 22): 'S', (16, 22): 'S', (15, 26): 'S', (13, 22): 'S', (13, 26): 'S', (12, 23): 'S', (12, 24): 'S', (12, 25): 'S', (14, 27): 'S', (13, 27): 'S'}
for i, d in enumerate(parts['body']['right']):
    dy = SEAT if i == 4 else 0
    for (x, y), L in EAR.items(): d[(x, y + dy)] = L
    for (x, y) in [(x, y) for (x, y) in list(d) if 9 <= x <= 16 and 20 + dy <= y <= 28 + dy]:
        pass
    for x in range(9, 17):   # holes inside the head's outline, filled
        for y in range(19 + dy, 28 + dy):
            if (x, y) not in d and (x - 1, y) in d and any((x2, y) in d for x2 in range(x + 1, 20)): d[(x, y)] = 'S'
save('body', parts['body'], 5)
save('hair-short', parts['hair'], 1)
save('eyes-round', parts['eyes'], 1)
save('brows-soft', parts['brows'], 1)
save('mouth-small', parts['mouth'], 1)

# 182b: a child (body-child.png): the adult's head CHILD_DY rows lower on a body of six rows (collar to shoes), so the
# figure is about 24 rows to the adult's 28. Grids are 20 columns at x 6, rows from y 33 (y 35 seated, the seat 2 lower).
CHILD_DY = 4
KID = {
 'down': [["......83CCCCc8......", "....3C83CCCCc8Cc....", "....3c83CCCCc8ck....", "....Ss7qq44qq7Ss....", ".......4P99Pp.......", ".......5F00Ff......."],
          ["......83CCCCc8......", "....3C83CCCCc8Cc....", "....3c83CCCCc8ck....", "....Ss7qq44qq7Ss....", ".......4P995f.......", ".......5F0.........."],
          None,
          ["......83CCCCc8......", "....3C83CCCCc8Cc....", "....3c83CCCCc8ck....", "....Ss7qq44qq7Ss....", ".......5f99Pp.......", "..........0Ff......."],
          ["......83CCCCc8......", "....3C83CCCCc8Cc....", "....3c83CCCCc8ck....", "....Ss7qq44qq7Ss....", ".......4PPPPp......."]],
 'up': [["......8CCCCCc8......", "....3C83CCCCc8Cc....", "....3c83CCCCc8ck....", "....Ss7qqqqqq7Ss....", ".......4P99Pp.......", ".......5F00Ff......."],
        ["......8CCCCCc8......", "....3C83CCCCc8Cc....", "....3c83CCCCc8ck....", "....Ss7qqqqqq7Ss....", ".......4P99Pp.......", "..........0Ff......."],
        None,
        ["......8CCCCCc8......", "....3C83CCCCc8Cc....", "....3c83CCCCc8ck....", "....Ss7qqqqqq7Ss....", ".......4P99Pp.......", ".......5F0.........."],
        ["......8CCCCCc8......", "....3C83CCCCc8Cc....", "....3c83CCCCc8ck....", "....Ss7qqqqqq7Ss....", ".......4PPPPp......."]],
 'right': [["......83CCcc8.......", ".....3C83C8Cc.......", ".....3C83c8Cc.......", ".....qq7Ss7qq.......", ".......4Pp..........", ".......5FFf........."],
           ["......83CCcc8.......", ".....3C83C8Cc.......", ".....3C83c8Cc.......", ".....qq7Ss7qq.......", "......4p.4Pp........", ".....5f..5FFf......."],
           None,
           ["......83CCcc8.......", ".....3C83C8Cc.......", ".....3C83c8Cc.......", ".....qq7Ss7qq.......", "......pq.4Pp........", ".....FF..5FFf......."],
           ["......83CCcc8.......", ".....3C83C8Cc.......", ".....3C83c8Cc.......", ".....qq7Ss7qq.......", ".......4PPPPp......."]],
}
kid = {v: [] for v in ('down', 'up', 'right')}
for view in ('down', 'up', 'right'):
    for i in range(5):
        rows = KID[view][i] or KID[view][0]
        seat = SEAT if i == 4 else 0
        adult = parts['body'][view][0]
        d = {(x, y + CHILD_DY + seat): L for (x, y), L in adult.items() if y < 29}   # the head and its chin
        for r, row in enumerate(rows):
            for c, L in enumerate(row):
                if L != '.': d[(c + OX, 33 + seat + r)] = L
        kid[view].append(d)
save('body-child', kid, 5)
print('art/person3: body, body-child, hair-short, eyes-round, brows-soft, mouth-small')
