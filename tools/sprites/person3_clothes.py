# 182e: clothes, hats and accessories of the 32 x 40 chibi sheet (art/person3), in art/person.gpl's letters:
#   python3 tools/sprites/person3_clothes.py
# Then edit the PNGs by hand; rerunning this overwrites the styles it lists.
#
# Outfits are worked out from art/person3/body.png's own frames (every view and step, and the seated one), so they fit
# every walking frame and, through the build, every body type: a waistcoat and a cardigan over the shirt (acc), a long
# coat and a dress continuing the shirt below the belt (shirt), overalls and a skirt in the trousers' colour (pants),
# shorts baring the shins (skin), an apron (acc). Hats cover the head down to row 17 (the hair shows from row 18,
# hatLine 14), except the garland, which sits on the hair. Glasses frame the eyes (rows 23-24); earrings hang from the
# ears (columns 7 and 24 facing you); necklaces lie on the collar (rows 29-30); the satchel's strap crosses the chest
# to a bag at the hip.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from artsrc import read_frames
from person import TONE
W, H = 32, 40
VIEWS = ('down', 'up', 'right')

def pal():
    out = {}
    for line in open(os.path.join(ROOT, 'art', 'person.gpl')):
        p = line.split()
        if len(p) >= 4 and p[0].isdigit(): out[p[3]] = (int(p[0]), int(p[1]), int(p[2]), 255)
    return out
P = pal()
BODY = read_frames(os.path.join(ROOT, 'art', 'person3', 'body.png'), W, H, {v[:3]: k for k, v in P.items()})
LET = {'shirt': {240: '3', 255: 'C', 205: 'c', 160: 'k', 105: '8'}, 'pants': {240: '4', 255: 'P', 205: 'p', 160: 'q', 105: '9'},
       'skin': {240: '1', 255: 'S', 205: 's', 160: 'z', 105: '7'}, 'acc': {240: 'X', 255: 'X', 205: 'x', 160: 'x', 105: 'x'},
       'shoes': {240: '5', 255: 'F', 170: 'f', 105: '0'}}
def tone(L): return TONE[L][1] if L in TONE else None
def layer(L): return TONE[L][0] if L in TONE else None
def put(d, q, lay, t): d[q] = LET[lay][t]

# ---------------- outfits, per frame ----------------
def arm(view, x, y):
    """Is (x, y) an arm (or a hand), not the torso? Facing you or away the arms are outside columns 11-20; from the
    side the near arm is columns 13-17."""
    if y < 29: return False
    return x <= 10 or x >= 21 if view in ('down', 'up') else 13 <= x <= 17 and y <= 34

def aline(f, view, y0, y1, flare=0):
    """An A-line skirt from the belt (y0) to y1: each row as wide as the widest legs so far, wider by `flare` lower."""
    rows = {}
    for (x, y), L in f.items():
        if layer(L) in ('pants', 'shoes') and y >= y0: lo, hi = rows.get(y, (99, -1)); rows[y] = (min(lo, x), max(hi, x))
    out, lo, hi = {}, 99, -1
    for y in range(y0, y1 + 1):
        if y in rows: lo, hi = min(lo, rows[y][0]), max(hi, rows[y][1])
        if hi < 0: continue
        f2 = flare if y >= y0 + 1 else 0
        a, b = lo - f2, hi + f2
        for x in range(a, b + 1):
            t = 240 if x == a else 205 if x >= b - 1 else 255
            if y == y1: t = 160 if t != 240 else 205
            out[(x, y)] = t
    return out

def shins(d, f, y0):
    """Bare legs below a hem at y0: the trousers' pixels under it in skin."""
    for (x, y), L in f.items():
        if y > y0 and layer(L) == 'pants' and (x, y) not in d:
            t = tone(L); put(d, (x, y), 'skin', 205 if t in (105, 160) else t)

def outfit(kind, view, f, seated):
    """{(x, y): letter} of one outfit over one body frame f."""
    d = {}
    belt = min((y for (x, y), L in f.items() if layer(L) == 'pants'), default=34)
    shirt = {q: L for q, L in f.items() if layer(L) == 'shirt'}
    if kind == 'vest':
        for (x, y), L in shirt.items():
            if arm(view, x, y): continue
            if view == 'down' and x in (15, 16) and y >= 30: continue
            if view == 'right' and 13 <= x <= 17: continue
            put(d, (x, y), 'acc', tone(L))
        if view == 'down': d[(14, belt - 3)] = 'Y'; d[(14, belt - 1)] = 'Y'
    elif kind == 'cardigan':
        for (x, y), L in shirt.items():
            if view == 'down' and 14 <= x <= 17 and not arm(view, x, y): continue
            if view == 'right' and x >= 19 and not arm(view, x, y): continue
            put(d, (x, y), 'acc', tone(L))
    elif kind in ('coat', 'dress'):
        lay = 'shirt'
        if seated:
            for (x, y), L in f.items():
                if layer(L) == 'pants': put(d, (x, y), lay, tone(L) if tone(L) != 105 else 160)
        else:
            sk = aline(f, view, belt, 36 if kind == 'dress' else 37, flare=1 if kind == 'dress' else 0)
            for q, t in sk.items(): put(d, q, lay, t)
            if kind == 'dress': shins(d, f, 36)
            if kind == 'coat' and view == 'down':
                for y in range(belt + 1, 38): d[(15, y)] = 'k'
                for y in (belt - 3, belt - 1, belt + 1): d[(16, y)] = 'Y'
            if kind == 'coat' and view == 'up':
                for y in range(belt + 2, 38): d[(15, y)] = 'k'
            if kind == 'coat':   # the belt hidden: the coat closes over it
                for (x, y), L in f.items():
                    if y == belt and layer(L) == 'pants' and (x, y) not in d: put(d, (x, y), lay, 205)
    elif kind == 'skirt':
        if seated:
            for (x, y), L in f.items():
                if layer(L) == 'pants' and y > belt: put(d, (x, y), 'pants', tone(L) if tone(L) != 105 else 160)
        else:
            for q, t in aline(f, view, belt, 36, flare=1).items(): put(d, q, 'pants', t)
            shins(d, f, 36)
    elif kind == 'overalls':
        if view == 'down':
            for x in range(13, 19):
                for y in range(belt - 3, belt + 1): put(d, (x, y), 'pants', 240 if x == 13 else 205 if x == 18 else 255)
            for y in range(29, belt - 3): put(d, (13, y), 'pants', 255); put(d, (18, y), 'pants', 205)
            d[(13, belt - 3)] = 'Y'; d[(18, belt - 3)] = 'Y'
        elif view == 'up':
            for x in range(13, 19): put(d, (x, belt - 1), 'pants', 255); put(d, (x, belt), 'pants', 205)
            for i, y in enumerate(range(29, belt - 1)): put(d, (13 + i, y), 'pants', 255); put(d, (18 - i, y), 'pants', 205)
        else:
            for x in range(18, 21):
                for y in range(belt - 3, belt + 1): put(d, (x, y), 'pants', 255 if x < 20 else 205)
            for y in range(29, belt - 3): put(d, (18, y), 'pants', 255)
            d[(18, belt - 3)] = 'Y'
        for (x, y), L in f.items():   # the trousers' belt row in denim too
            if y == belt and layer(L) == 'pants': put(d, (x, y), 'pants', 205)
    elif kind == 'shorts':
        for (x, y), L in f.items():
            if layer(L) == 'pants' and y >= belt + 2 and tone(L) != 105 and not seated:
                put(d, (x, y), 'skin', {240: 240, 255: 255, 205: 205, 160: 205}[tone(L)])
    elif kind == 'apron':
        if view == 'down':
            for y in range(belt - 3, belt + 4 if not seated else belt + 2):
                x0, x1 = (13, 18) if y < belt else (12, 19)
                for x in range(x0, x1 + 1): put(d, (x, y), 'acc', 240 if x == x0 else 205 if x == x1 else 255)
            put(d, (13, belt - 4), 'acc', 255); put(d, (18, belt - 4), 'acc', 205)
            for x in range(12, 20): put(d, (x, belt), 'acc', 205)
        elif view == 'up':
            for q in ((14, belt), (17, belt), (15, belt + 1), (16, belt + 1), (15, belt), (16, belt)): put(d, q, 'acc', 255)
        else:
            for y in range(belt - 3, belt + 4 if not seated else belt + 2):
                for x in (19, 20, 21 if y >= belt else 20): put(d, (x, y), 'acc', 255 if x < 21 else 205)
            put(d, (18, belt - 4), 'acc', 255)
    return d

OUTFITS = ['apron', 'cardigan', 'coat', 'dress', 'overalls', 'shorts', 'skirt', 'vest']

# ---------------- hats, one frame per view ----------------
def ell(cx, cy, rx, ry, cut=None):
    return {(x, y) for x in range(int(cx - rx) - 1, int(cx + rx) + 2) for y in range(int(cy - ry) - 1, int(cy + ry) + 2)
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0 and (cut is None or cut(x, y))}

def shade_hat(px, band=(), cx=15.5):
    out = {}
    if not px: return out
    bot = max(y for _, y in px)
    for (x, y) in px:
        if (x, y) in band:
            out[(x, y)] = 'm' if x > cx + 2 or (x, y + 1) not in px else 'N'; continue
        t = 'A'
        if x > cx + 3 or (x + 1, y) not in px: t = 'a'
        if (x, y + 1) not in px: t = 'n' if y >= bot - 1 else 'a'
        out[(x, y)] = t
    return out

def hat(kind, view):
    cx = 15.5 if view != 'right' else 15.0
    band = set()
    if kind == 'beanie':
        px = ell(cx, 17.5, 9, 7.5, lambda x, y: y <= 19)
        band = {q for q in px if q[1] >= 18}
        px |= {(int(cx), 9), (int(cx) + 1, 9)}
    elif kind == 'beret':
        dx = -1 if view != 'right' else -2
        px = ell(cx + dx, 15, 10, 3.3) | {(int(cx), 11), (int(cx), 10)}
        band = {q for q in px if q[1] >= 18}
    elif kind == 'bucket':
        px = ell(cx, 14.5, 7, 4.5, lambda x, y: y <= 17)
        band = {q for q in px if q[1] == 16}
        for y, (a, b) in ((17, (8, 23)), (18, (7, 24)), (19, (6, 25))): px |= {(x, y) for x in range(a, b + 1)}
    elif kind == 'cap':
        px = ell(cx, 17.5, 9, 6.5, lambda x, y: y <= 18)
        px |= {(int(cx), 10)}
        band = {(int(cx), 10)}
        if view == 'down': px |= {(x, y) for x in range(10, 22) for y in (19, 20)}; band |= {(x, 20) for x in range(10, 22)}
        if view == 'right': px |= {(x, y) for x in range(20, 28) for y in (18, 19)}; band |= {(x, 19) for x in range(20, 28)}
    elif kind == 'garland':
        ring = ell(cx, 17.5, 9.5, 5, lambda x, y: y <= 17) - ell(cx, 18.5, 7.5, 4.5)
        px = ring
        band = {q for q in ring if (q[0] * 2 + q[1]) % 5 == 0}
    elif kind == 'hood':
        px = ell(cx, 19.5, 10.5, 10)
        if view == 'down': hole = ell(cx, 24.5, 6.6, 5.6, lambda x, y: y >= 19)
        elif view == 'right': hole = ell(21.5, 24.5, 5, 5.5, lambda x, y: y >= 19)
        else: hole = set()
        px = {q for q in px if q not in hole and q[1] <= 30}
        band = {q for q in px if any(n in hole for n in ((q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)))}
    elif kind == 'pointed':
        px = ell(cx, 18, 11.5, 2)
        for y in range(3, 18):
            half = (y - 3) / 15 * 6.5 + 0.5
            bend = 1 if y < 6 else 0
            px |= {(x, y) for x in range(int(cx - half + bend), int(cx + half + bend) + 1)}
        band = {q for q in px if q[1] in (15, 16) and abs(q[0] - cx) < 7}
    elif kind == 'straw':
        px = ell(cx, 18, 13.5, 2.5) | ell(cx, 14, 6.5, 4, lambda x, y: y <= 17)
        band = {q for q in px if q[1] == 16 and abs(q[0] - cx) <= 7}
    elif kind == 'top':
        px = {(x, y) for x in range(10, 22) for y in range(4, 17)} | ell(cx, 17.5, 10, 1.8)
        band = {(x, y) for x in range(10, 22) for y in (14, 15)}
    px = {q for q in px if 0 <= q[0] < W and 0 <= q[1] < H}
    out = shade_hat(px, band, cx)
    if kind == 'straw':   # a weave
        for (x, y), L in list(out.items()):
            if L == 'A' and (x + y) % 2: out[(x, y)] = 'a'
    return out

HATS = ['beanie', 'beret', 'bucket', 'cap', 'garland', 'hood', 'pointed', 'straw', 'top']

# ---------------- glasses, the scarf; earrings and necklaces; the satchel ----------------
def sym(px): return {**px, **{(W - 1 - x, y): L for (x, y), L in px.items()}}
def frame_ring(x0, x1, y0, y1, corners=False):
    out = {(x, y0): 'O' for x in range(x0 + 1, x1)} | {(x, y1): 'O' for x in range(x0 + 1, x1)}
    out.update({(x0, y): 'O' for y in range(y0 + 1, y1)}); out.update({(x1, y): 'O' for y in range(y0 + 1, y1)})
    if corners: out.update({(x0, y0): 'O', (x1, y0): 'O', (x0, y1): 'O', (x1, y1): 'O'})
    return out
def extra(kind):
    if kind in ('glasses', 'glasses-square'):
        c = kind == 'glasses-square'
        down = sym({**frame_ring(10, 14, 22, 25, c), (15, 23): 'O', (9, 23): 'O'})
        right = {**frame_ring(19, 22, 22, 25, c), **{(x, 23): 'O' for x in range(16, 19)}}
    elif kind == 'monocle':
        down = {**frame_ring(10, 14, 22, 25), (10, 26): 'Y', (10, 27): 'Y', (11, 28): 'Y'}
        right = {**frame_ring(19, 22, 22, 25), (19, 26): 'Y', (18, 27): 'Y', (18, 28): 'Y'}
    elif kind == 'sunglasses':
        lens = lambda xs, ys: {(x, y): 'U' for x in xs for y in ys}
        down = sym({**lens(range(10, 15), (23, 24)), **{(x, 22): 'O' for x in range(10, 15)}, (15, 23): 'O', (9, 23): 'O'})
        right = {**lens(range(19, 23), (23, 24)), **{(x, 22): 'O' for x in range(19, 23)}, **{(x, 23): 'O' for x in range(16, 19)}}
    elif kind == 'scarf':
        down = {(x, y): ('V' if x < 18 else 'v') if y < 30 else 'w' for x in range(10, 22) for y in (28, 29, 30)}
        down.update({(x, y): 'V' if x == 17 else 'v' for x in (17, 18) for y in range(31, 35)}); down[(17, 34)] = 'w'; down[(18, 34)] = 'w'
        up = {(x, y): 'V' if x < 18 else 'v' for x in range(10, 22) for y in (27, 28, 29)}
        right = {(x, y): 'V' if x < 19 else 'v' for x in range(12, 22) for y in (28, 29, 30)}
        right.update({(x, y): 'v' for x in (10, 11) for y in range(29, 34)})
        return {'down': down, 'up': up, 'right': right}
    return {'down': down, 'up': {}, 'right': right}
EXTRAS = ['glasses', 'glasses-square', 'monocle', 'scarf', 'sunglasses']

def jewel(kind):
    ear_d, ear_s = (7, 26), (14, 27)
    if kind == 'studs': down, right = sym({ear_d: 'o'}), {ear_s: 'o'}
    elif kind == 'hoops': down, right = sym({(7, 26): 'r', (6, 27): 'o', (8, 27): 'r', (7, 28): 'r'}), {(14, 27): 'r', (13, 28): 'o', (15, 28): 'r', (14, 29): 'r'}
    elif kind == 'drops': down, right = sym({(7, 26): 'r', (7, 27): 'r', (7, 28): 'o'}), {(14, 27): 'r', (14, 28): 'r', (14, 29): 'o'}
    else:
        path = sym({(12, 29): 'r', (13, 30): 'o', (14, 30): 'r', (15, 30): 'o'})
        if kind == 'chain': path = {q: 'r' for q in path}
        if kind == 'pendant': path = {**{q: 'r' for q in path}, (15, 31): 'o', (16, 31): 'o', (15, 32): 'r', (16, 32): 'r'}
        side = {(18, 29): 'r', (19, 30): 'o', (20, 30): 'r'}
        if kind == 'chain': side = {q: 'r' for q in side}
        if kind == 'pendant': side = {**{q: 'r' for q in side}, (20, 31): 'o', (20, 32): 'r'}
        return {'down': path, 'up': {(11, 29): 'r', (20, 29): 'r'}, 'right': side}
    return {'down': down, 'up': down, 'right': right}
JEWELS = ['beads', 'chain', 'drops', 'hoops', 'pendant', 'studs']

def bag():
    def satchel(x0, strap):
        d = {q: 'l' for q in strap}
        for x in range(x0, x0 + 5):
            for y in range(33, 38):
                d[(x, y)] = 'g' if y == 37 else 'l' if x == x0 + 4 or y == 33 else 'L'
        d[(x0 + 2, 34)] = 'Y'
        return d
    down = satchel(7, [(20, 29), (19, 30), (18, 31), (17, 32), (16, 33), (15, 33), (14, 34), (13, 34), (12, 34)])
    up = {(W - 1 - x, y): L for (x, y), L in down.items()}
    up[(W - 1 - 9, 34)] = 'l'
    right = satchel(9, [(17, 29), (16, 30), (15, 31), (14, 32)])
    return {'down': down, 'up': up, 'right': right}

# ---------------- writing the PNGs ----------------
def save(name, cols):
    """cols: {view: [frame, ...]} (one column, or five: stand, step a, pass, step b, seated)."""
    n = max(len(c) for c in cols.values())
    img = Image.new('RGBA', (W * n, H * 3), (0, 0, 0, 0))
    for r, v in enumerate(VIEWS):
        for c, px in enumerate(cols.get(v, [{}])):
            for (x, y), L in px.items():
                if 0 <= x < W and 0 <= y < H: img.putpixel((c * W + x, r * H + y), P[L])
    img.save(os.path.join(ROOT, 'art', 'person3', f'{name}.png'))

if __name__ == '__main__':
    for k in OUTFITS:
        save(f'outfit-{k}', {v: [outfit(k, v, BODY[i][c], c == 4) for c in range(5)] for i, v in enumerate(VIEWS)})
    for k in HATS: save(f'hat-{k}', {v: [hat(k, v)] for v in VIEWS})
    for k in EXTRAS: save(f'extra-{k}', {v: [px] for v, px in extra(k).items()})
    for k in JEWELS: save(f'jewel-{k}', {v: [px] for v, px in jewel(k).items()})
    save('gear-bag', {v: [px] for v, px in bag().items()})
    print(f'art/person3: {len(OUTFITS)} outfits, {len(HATS)} hats, {len(EXTRAS)} extras, {len(JEWELS)} jewels, the satchel')
