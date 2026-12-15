# 183d: starter drafts for Nuno's hair sheet, art/person3/hair.png. Each hair style is drawn as its own shape (an outline
# per view, shaded in the short hair's colours), not built from the short hair; Nuno repaints them. Rows (32 px each),
# columns down, up, right, left (as art/person3/body.png):
#   1 scalp (the bare head every style sits on), 2 short (Nuno's art, unchanged), 3-16 the other styles (HAIR order),
#   17-22 beards (BEARDS order) drawn on the short hair.
#   python3 tools/sprites/hair_draft.py [art/person3/hair.png] [preview.png] [--force]
# It writes the rows drafted so far (build: rows); the rest are redrawn one style at a time.
# Drafting only: the game never reads this script. Rerunning it overwrites Nuno's painting, so it refuses an existing file
# unless --force is given.
import os, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person3_split as SPLIT

W, H = 24, 32
VIEWS = ['down', 'up', 'right', 'left']          # body.png rows and hair.png columns
HAIR = ['short', 'crop', 'buzz', 'bald', 'long', 'bob', 'wavy', 'locs', 'braids', 'ponytail', 'pigtails', 'bun', 'curly',
        'coily', 'swept']
BEARDS = ['full', 'moustache', 'goatee', 'stubble', 'sideburns', 'chinstrap']

# Colours, sampled from the short hair and the face in body.png
OUT = (104, 54, 30)                               # the hair's outline: the short hair's own dark brown
RAMP = [(150, 70, 62), (198, 112, 62), (228, 150, 52), (246, 190, 50), (254, 220, 92), (255, 246, 172)]
SKIN_OUT = (100, 44, 37)                          # the jaw's line in body.png
SKIN = [(214, 118, 108), (243, 152, 138), (255, 188, 180), (255, 212, 214), (255, 234, 230)]

def hsh(*a):
    h = 2166136261
    for v in a:
        h = ((h ^ (int(v) & 0xffff)) * 16777619) & 0xffffffff
    return (h >> 8 & 0xffff) / 65535

YY, XX = np.mgrid[0:H, 0:W]
def ell(cx, cy, rx, ry): return ((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2 <= 1
def rect(x0, y0, x1, y1): return (XX >= x0) & (XX <= x1) & (YY >= y0) & (YY <= y1)
def poly(pts):
    im = Image.new('L', (W, H)); ImageDraw.Draw(im).polygon(pts, fill=1)
    return np.array(im).astype(bool)
def none(): return np.zeros((H, W), bool)
def mirror(m, shift=23): # x -> shift - x
    out = none()
    for x in range(W):
        if 0 <= shift - x < W: out[:, shift - x] = m[:, x]
    return out

def depth(m):
    """4-neighbour distance to the outside of the mask: 1 on its edge."""
    d = np.where(m, 99, 0)
    for y in range(H):
        for x in range(W):
            if m[y, x] and (x in (0, W - 1) or y in (0, H - 1) or not (m[y - 1, x] and m[y + 1, x] and m[y, x - 1] and m[y, x + 1])):
                d[y, x] = 1
    for k in range(2, 6):
        for y in range(1, H - 1):
            for x in range(1, W - 1):
                if d[y, x] == 99 and min(d[y - 1, x], d[y + 1, x], d[y, x - 1], d[y, x + 1]) == k - 1: d[y, x] = k
    return d

def tone(t, ramp):
    n = len(ramp)
    return ramp[max(0, min(n - 1, int(t * n)))]

# ---------------------------------------------------------------- the body and the scalp
body = Image.open(os.path.join(ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
PARTS = SPLIT.split()

def stand(v):
    return body.crop((0, v * H, W, v * H + H))

# The bald head, drawn here row by row (x from, x to): no pixel of the short hair is kept. Facing you and from behind
# share a skull; facing right is drawn, facing left mirrors it at 22 - x (which puts the drawn left view's eyes where
# they are).
SPANS = {   # 183d (Nuno, December 2026): a small head, 12 wide and 8 tall, the top three rows above the lashes
    'front': {15: (8, 15), 16: (7, 16), **{y: (6, 17) for y in range(17, 22)}, 22: (7, 16)},
    'right': {15: (10, 16), 16: (8, 18), **{y: (7, 19) for y in range(17, 21)}, 21: (8, 19), 22: (9, 18)},
}
EYES = {'down': [(x, y) for y in (19, 20, 21) for x in (8, 9, 10, 13, 14, 15)],       # the lash, white and iris boxes
        'right': [(x, y) for y in (18, 19, 20) for x in (14, 15, 16, 17)],
        'left': [(x, y) for y in (18, 19, 20) for x in (5, 6, 7, 8)], 'up': []}
MOUTH = {'down': [(x, y) for y in (21, 22) for x in range(9, 15)], 'right': [(18, 21)], 'left': [(4, 21)], 'up': []}   # as drawn
NECK = {'down': [], 'up': [(x, y) for y in (22, 23) for x in range(10, 14)], 'right': [], 'left': []}   # the nape the hair hid
CHIN = {'down': range(8, 16), 'up': range(8, 16), 'right': range(10, 17), 'left': range(6, 13)}   # row 22: no line under the jaw
# The back of the collar the short hair hung over (from behind): the collar's own teal
COLLAR_UP = {(9, 23): (82, 19, 55), (14, 23): (82, 19, 55), (15, 23): (140, 200, 185), (10, 24): (125, 190, 175),
             (11, 24): (138, 206, 190), (12, 24): (138, 206, 190), (13, 24): (125, 190, 175), (14, 24): (110, 175, 165),
             (15, 24): (98, 165, 155)}

def skull(view):
    sp = SPANS['right' if view in ('right', 'left') else 'front']
    m = none()
    for y, (x0, x1) in sp.items(): m[y, x0:x1 + 1] = True
    return mirror(m, 22) if view == 'left' else m

def is_tip(p):
    """A hair tip left on the collar: warm yellow."""
    import colorsys
    h, l, s = colorsys.rgb_to_hls(*[c / 255 for c in p[:3]])
    return 25 < h * 360 < 70 and s > 0.4 and 0.25 < l < 0.85     # not the pale neck

def scalp(v, view):
    """The bald farmer: {(x, y): rgba}. The body from row 23 down as drawn (hair tips on the collar recoloured as the
    collar, or cleared at its edge), the head repainted in skin, only the eyes kept from the art."""
    im = stand(v)
    px = {}
    for y in range(23, H):
        for x in range(W):
            p = im.getpixel((x, y))
            if p[3]: px[(x, y)] = p
    for y in (23, 24):                                   # the short hair's tips over the collar
        for x in range(W):
            if (x, y) in px and is_tip(px[(x, y)]):
                near = [px[(x + d, y)] for d in (1, -1, 2, -2) if (x + d, y) in px and not is_tip(px[(x + d, y)])]
                if near and (x - 1, y) in px and (x + 1, y) in px: px[(x, y)] = near[0]
                else: del px[(x, y)]
    for q in {'right': [(7, 23)], 'left': [(15, 23)]}.get(view, []): px.pop(q, None)   # the nape under the old hair
    sk = skull(view)
    neck = set(NECK[view])
    full = sk.copy()
    for x, y in neck: full[y, x] = True
    d = depth(full)
    cx = 11.5 if view in ('down', 'up') else (13 if view == 'right' else 9)
    for y in range(H):
        for x in range(W):
            if not full[y, x]: continue
            line = d[y, x] == 1 and (x, y) not in neck and not (y == 22 and x in CHIN[view])
            if line: px[(x, y)] = SKIN_OUT + (255,); continue
            nx, ny = (x - cx) / 6.5, (y - 18.5) / 4.5
            if view == 'down':
                t = 0.80 - 0.10 * nx - 0.12 * ny - 0.30 * (nx * nx + ny * ny)
            elif view == 'up':
                t = 0.72 - 0.10 * nx - 0.30 * ny - 0.25 * (nx * nx + ny * ny)
            else:
                f = nx if view == 'right' else -nx                 # toward the face
                t = 0.74 + 0.08 * f - 0.22 * ny - 0.28 * (nx * nx + ny * ny)
            if d[y, x] == 2: t -= 0.10
            if (x, y) in neck: t = 0.30
            px[(x, y)] = tone(t, SKIN) + (255,)
    for q in EYES[view] + MOUTH[view]: px[q] = im.getpixel(q)
    if view == 'up':
        for q, c in COLLAR_UP.items(): px[q] = c + (255,)
    shine = {'down': [(9, 16), (10, 16), (8, 17)], 'up': [(9, 16), (10, 16), (8, 17)],
             'right': [(10, 16), (11, 16), (9, 17)], 'left': [(12, 16), (11, 16), (13, 17)]}[view]
    for q in shine: px[q] = SKIN[-1] + (255,)
    ears(view, px)
    return px

def ears(view, px):
    o, sh, mid = SKIN_OUT + (255,), SKIN[0] + (255,), SKIN[2] + (255,)
    if view in ('down', 'up'):                          # an ear each side of the 12-wide head, rows 17 to 20
        for x0, s in ((5, -1), (18, 1)):
            px[(x0, 17)] = o; px[(x0 + s, 18)] = o; px[(x0 + s, 19)] = o; px[(x0, 20)] = o
            px[(x0, 18)] = mid; px[(x0, 19)] = sh
    else:                                               # side on: a soft C, open to the face
        dk = (178, 88, 80, 255)
        ear = {(10, 17): dk, (11, 17): sh, (9, 18): dk, (10, 18): mid, (11, 18): mid, (9, 19): dk, (10, 19): mid,
               (11, 19): sh, (10, 20): dk, (11, 20): sh}
        for (x, y), c in ear.items(): px[(22 - x if view == 'left' else x, y)] = c

# ---------------------------------------------------------------- shading a hair shape
def shade(m, view, flow='v', seed=0, lines=None, cx=None, outline=True, fall=12):
    """{(x, y): rgb} for a hair mask: outlined, lit from above with a shine band near the top of each column, darker
    with length, and strands along the flow."""
    d = depth(m)
    cx = cx if cx is not None else (11.5 if view in ('down', 'up') else 10.5 if view == 'right' else 12)
    tops = {x: min([y for y in range(H) if m[y, x]], default=0) for x in range(W)}
    out = {}
    for y in range(H):
        for x in range(W):
            if not m[y, x]: continue
            if d[y, x] == 1 and outline: out[(x, y)] = OUT; continue
            k = y - tops[x]
            t = 0.78 - 0.34 * min(1, k / fall) - 0.05 * (x - cx) / 8
            if 2 <= k <= 3 and y <= 14: t += 0.22 * (1 if hsh(seed, x, 7) > 0.3 else 0.3)   # the shine
            if d[y, x] == 2: t -= 0.16
            if flow == 'v':   n = hsh(seed, x, (y + int(hsh(seed, x) * 6)) // 6)
            elif flow == 'w': n = hsh(seed, (x + (y // 2) % 3) // 2, y // 3)
            elif flow == 'curl': n = hsh(seed, x // 2, (y + (x // 2) % 2) // 2)
            elif flow == 'coil': n = hsh(seed, x, y)
            else:             n = hsh(seed, (x + y // 2), y // 4)        # 'd': swept on a slant
            t += (n - 0.5) * 0.42
            out[(x, y)] = tone(t, RAMP)
    for q in (lines or []):
        if q in out and out[q] != OUT: out[q] = RAMP[0]
    return out

# ---------------------------------------------------------------- the styles
# Each style returns (back, front, lines, flow): masks for hair behind the body and over the head, and extra dark
# strand lines. Shapes are drawn facing you, from behind and facing right; facing left mirrors the right view at 22 - x.
def cap(view, top=9.0, grow=1.3, low=18):
    """A close cap over the skull, grown by `grow` px, down to row `low`."""
    if view in ('down', 'up'):
        return ell(11.5, 16.6, 7.6 + grow, 16.6 - top) & (YY <= low)
    m = ell(10.8, 16.6, 7.0 + grow, 16.6 - top)
    return m & (YY <= low) & ~rect(15, 16, 23, 31)

def face_cut(view, brow=17, open_top=None):
    """The face's window: what hair must leave bare facing you (down) or facing right (side)."""
    if view == 'down':
        top = open_top if open_top is not None else brow
        return poly([(6.5, brow), (8, top), (15, top), (16.5, brow), (16.5, 23), (6.5, 23)])
    if view == 'right':
        return poly([(13, brow), (15, brow - 1), (22, brow - 1), (22, 24), (12, 24)])
    return none()

def wave(y0, y1, x0, amp, per, ph=0):
    return [(x0 + amp * np.sin((y - y0) * 2 * np.pi / per + ph), y) for y in range(y0, y1 + 1)]

def strands(cols, y0, y1):
    return [(x, y) for x in cols for y in range(y0, y1) if hsh(x, y, 3) > 0.25]

def style(name, view):
    D, U, S = view == 'down', view == 'up', view in ('right', 'left')
    back, front, lines, flow = none(), none(), [], 'v'
    if name == 'crop':
        front = cap(view, 10, 0.7)
        if D: front &= ~face_cut('down', 16)
        if S: front = (front & ~face_cut('right', 16)) | (ell(11.5, 17, 1.2, 2.2))
        if U: front |= ell(11.5, 16, 8.0, 6.2) & (YY <= 20)
        flow = 'curl'
    elif name == 'long':
        if D:
            front = cap(view, 9) | poly([(3, 15), (6, 16), (6, 22), (7, 26), (4, 28), (2, 26), (2, 18)]) \
                | poly([(20, 15), (17, 16), (17, 22), (16, 26), (19, 28), (21, 26), (21, 18)])
            front &= ~poly([(11.5, 12.5), (7, 17), (7, 23), (16, 23), (16, 17)])
            lines = [(11, 11), (11, 12), (12, 12)] + strands((4, 19), 19, 26)
        elif U:
            front = cap(view, 9) | poly([(3, 15), (20, 15), (21, 21), (20, 27), (17, 28), (14, 27), (11, 28), (8, 27), (5, 28), (3, 27), (2, 21)])
            lines = strands((7, 11, 15), 18, 27)
        else:
            front = cap(view, 9) | poly([(3, 14), (11, 15), (12, 20), (11, 25), (9, 28), (6, 28), (3, 27), (2, 21)])
            front &= ~face_cut('right', 17) | poly([(12, 11), (16, 13), (15, 16), (13, 17)])
            lines = strands((7,), 19, 26)
    elif name == 'bob':
        if D:
            front = cap(view, 9) | poly([(2.5, 14), (6.5, 15), (6.5, 21), (8, 23), (5, 24), (2.5, 22)]) \
                | poly([(20.5, 14), (16.5, 15), (16.5, 21), (15, 23), (18, 24), (20.5, 22)])
            front &= ~face_cut('down', 18)
            lines = [(x, 17) for x in (8, 11, 14)]
        elif U:
            front = cap(view, 9) | (ell(11.5, 17, 9.2, 7) & (YY <= 23)) | rect(3, 15, 20, 21)
            lines = strands((8, 15), 18, 22)
        else:
            front = cap(view, 9) | poly([(3, 14), (13, 15), (13, 22), (11, 24), (5, 24), (2.5, 21)])
            front &= ~face_cut('right', 18)
            lines = strands((8,), 19, 22)
    elif name == 'wavy':
        flow = 'w'
        if D:
            L = wave(15, 27, 2.2, 0.9, 5) ; R = wave(15, 27, 20.8, 0.9, 5, np.pi)
            Li = wave(17, 27, 6.2, 0.8, 5); Ri = wave(17, 27, 16.8, 0.8, 5, np.pi)
            front = cap(view, 8.5, 1.8) | poly(L + Li[::-1]) | poly(R + Ri[::-1])
            front &= ~poly([(9.5, 12.5), (6.6, 17), (6.6, 24), (16.4, 24), (16.4, 17), (14, 15.5)])
            lines = [(9, 11), (9, 12)] + strands((4, 19), 18, 27)
        elif U:
            front = cap(view, 8.5, 1.8) | poly(wave(14, 28, 2.0, 0.9, 5) + wave(14, 28, 21.0, 0.9, 5, np.pi)[::-1])
            lines = strands((6, 10, 13, 17), 18, 28)
        else:
            front = cap(view, 8.5, 1.8) | poly(wave(14, 28, 2.0, 0.9, 5) + wave(15, 28, 11.5, 0.9, 5, np.pi)[::-1])
            front &= ~face_cut('right', 17) | poly([(12, 10), (17, 12), (16, 16), (13, 17)])
            lines = strands((6, 9), 18, 27)
    elif name == 'locs':
        flow = 'v'
        drop = lambda x: 25 + int(hsh(x, 11) * 4)
        if D:
            ropes = none()
            for x in list(range(2, 7)) + list(range(17, 22)):
                ropes |= rect(x, 14, x, drop(x))
            for x in (7, 8, 15, 16):
                ropes |= rect(x, 14, x, 17 + (x in (8, 15)))
            front = cap(view, 9) | ropes
            front &= ~(face_cut('down', 18, 16) & ~ropes) | ropes
            front &= ~rect(7, 19, 16, 31)
            lines = [(x, y) for x in (3, 5, 18, 20) for y in range(15, 30)] + [(x, y) for x in range(4, 20) for y in (12,) if x % 2]
        elif U:
            front = cap(view, 9)
            for x in range(2, 22): front |= rect(x, 14, x, drop(x))
            lines = [(x, y) for x in range(3, 21, 2) for y in range(14, 30)]
        else:
            front = cap(view, 9)
            for x in range(2, 13): front |= rect(x, 14, x, drop(x))
            front &= ~face_cut('right', 17)
            lines = [(x, y) for x in range(3, 13, 2) for y in range(15, 30)]
    elif name == 'braids':
        braid = lambda x0, y0, y1: rect(x0, y0, x0 + 2, y1) | rect(x0 + 1, y1 + 1, x0 + 1, y1 + 2)
        blines = lambda x0, y0, y1: [(x0 + (y % 2) * 2, y) for y in range(y0, y1 + 1)] + [(x0 + 1, y1) for _ in (0,)]
        if D:
            front = cap(view, 9, 1.0, 20) & ~face_cut('down', 17, 14) | braid(2, 19, 27) | braid(19, 19, 27)
            front &= ~poly([(11.5, 12.5), (7, 16), (16, 16)])
            lines = [(11, 11), (11, 12), (12, 12)] + blines(2, 20, 27) + blines(19, 20, 27)
        elif U:
            front = cap(view, 9, 1.0, 21) | braid(5, 20, 28) | braid(16, 20, 28)
            lines = [(11, y) for y in range(10, 21)] + blines(5, 21, 28) + blines(16, 21, 28)
        else:
            front = cap(view, 9, 1.0, 20) & ~face_cut('right', 17) | braid(6, 19, 28)
            lines = blines(6, 20, 28)
    elif name == 'ponytail':
        if D:
            front = cap(view, 10, 0.8) & ~face_cut('down', 16) | (ell(11.5, 9, 2.6, 1.6))
            back = poly([(19, 12), (22, 14), (23, 20), (21, 24), (20, 18)])
            lines = [(10, 9), (13, 9)]
        elif U:
            front = cap(view, 10, 0.8, 20) | poly([(9.5, 12), (13.5, 12), (15, 17), (14, 24), (11.5, 27), (9, 24), (8, 17)])
            lines = [(x, 12) for x in range(10, 14)] + strands((11, 12), 15, 25)
        else:
            front = cap(view, 10, 0.8) & ~face_cut('right', 16) | poly([(4, 11), (6, 12), (4, 17), (3, 23), (1, 26), (0, 22), (1, 15)])
            lines = [(4, 11), (5, 12)] + strands((2,), 16, 24)
    elif name == 'pigtails':
        tail = lambda cx: ell(cx, 19.5, 2.2, 6.2) | ell(cx + (1 if cx < 12 else -1), 14.5, 1.6, 1.6)
        if D:
            front = cap(view, 9) & ~face_cut('down', 17, 14) | tail(1.8) | tail(21.2)
            front &= ~poly([(11.5, 12.5), (8, 15), (15, 15)])
            lines = [(11, 11), (11, 12), (12, 12), (2, 15), (3, 15), (21, 15), (20, 15)] + strands((1, 22), 18, 25)
        elif U:
            front = cap(view, 9, 1.3, 20) | tail(1.8) | tail(21.2)
            lines = [(11, y) for y in range(10, 20)] + [(2, 15), (3, 15), (21, 15), (20, 15)]
        else:
            front = cap(view, 9) & ~face_cut('right', 17) | tail(3.5)
            lines = [(4, 15), (5, 15)] + strands((3,), 18, 25)
    elif name == 'bun':
        if D:
            front = cap(view, 10, 0.9) & ~face_cut('down', 16) | ell(11.5, 7.2, 3.4, 3.0)
            lines = [(x, 10) for x in range(9, 15)] + [(10, 6), (11, 7), (13, 6)]
        elif U:
            front = cap(view, 10, 0.9, 20) | ell(11.5, 8.5, 3.4, 3.0)
            lines = [(x, 11) for x in range(9, 15)] + [(10, 8), (11, 9), (13, 8)]
        else:
            front = cap(view, 10, 0.9) & ~face_cut('right', 16) | ell(6.5, 8.5, 3.2, 3.0)
            lines = [(8, 10), (9, 11), (5, 8), (6, 9)]
    elif name == 'curly':
        flow = 'curl'
        bumps = lambda cx, cy, rx, ry, n, r: np.any([ell(cx + rx * np.cos(a), cy + ry * np.sin(a), r, r)
                                                      for a in np.linspace(0, 2 * np.pi, n, endpoint=False)], axis=0)
        mass = ell(11.5, 15, 9, 7) | bumps(11.5, 15, 9, 7, 14, 1.9)
        if D:
            front = mass & (YY <= 23) & ~face_cut('down', 18, 17)
            front |= ell(9, 16.5, 1.4, 1.4) | ell(14, 16.5, 1.4, 1.4)
            front &= ~rect(7, 19, 16, 31)
        elif U:
            front = mass & (YY <= 24)
        else:
            mass = ell(10, 15, 8.5, 7) | bumps(10, 15, 8.5, 7, 13, 1.9)
            front = mass & (YY <= 24) & ~face_cut('right', 18) | ell(15, 13.5, 2, 2)
        lines = [(x, y) for x in range(W) for y in range(H) if (x * 3 + y * 2) % 7 == 0 and hsh(x, y) > 0.4]
    elif name == 'coily':
        flow = 'coil'
        if D:
            front = ell(11.5, 13, 11.2, 8.6) & ~face_cut('down', 17, 16)
            front &= ~rect(6, 18, 17, 31)
        elif U:
            front = ell(11.5, 13.5, 11.2, 9)
        else:
            front = ell(9.5, 13, 10, 8.6) & ~face_cut('right', 17)
        lines = [(x, y) for x in range(W) for y in range(H) if hsh(x, y, 5) > 0.82]
    elif name == 'swept':
        flow = 'd'
        if D:
            front = cap(view, 9, 1.0) | poly([(4, 12), (6, 8), (10, 6), (13, 7), (11, 9)])
            front &= ~poly([(17.5, 14), (8, 17), (6.5, 17), (6.5, 23), (17, 23), (17, 14)])
            lines = [(12, 12), (11, 13), (10, 14), (9, 15), (14, 11), (13, 12)]
        elif U:
            front = cap(view, 9, 1.0, 20) | poly([(5, 12), (7, 8), (11, 6), (14, 7), (12, 9)])
            lines = [(x, y) for x in range(5, 19, 3) for y in range(11, 19) if (x + y) % 4 == 0]
        else:
            front = cap(view, 9, 1.0) & ~face_cut('right', 16) | poly([(12, 10), (15, 7), (18, 8), (17, 12), (15, 14)])
            lines = [(13, 10), (12, 11), (11, 12), (15, 9)]
    return back, front, lines, flow

def buzz(view, px):
    """Stubble over the scalp, above the hairline: the skin mixed with the hair's dark mid tone."""
    sk = skull(view) & (YY <= (20 if view == 'up' else 18))
    if view == 'down': sk &= ~face_cut('down', 16)
    if view in ('right', 'left'):
        sk &= ~(face_cut('right', 16) if view == 'right' else mirror(face_cut('right', 16), 22))
    for y in range(H):
        for x in range(W):
            if sk[y, x] and (x, y) in px:
                c = px[(x, y)]
                mix = 0.45 if (x + y) % 2 else 0.6
                h = RAMP[1]
                px[(x, y)] = tuple(round(c[i] * (1 - mix) + h[i] * mix) for i in range(3)) + (255,)

def tufts(view):
    if view == 'down': return ell(3.6, 16, 1.6, 2.8) | ell(19.4, 16, 1.6, 2.8)
    if view == 'up': return (ell(11.5, 16.6, 9.0, 7.6) & ~ell(11.5, 14.2, 7.0, 5.2)) & (YY >= 14) & (YY <= 21)
    return ell(7, 16.5, 3.6, 2.6) & (YY >= 14)

# ---------------------------------------------------------------- short hair, refit
# Nuno's short hair, fitted to the small head: each pixel samples body.png's hair at the matching place. The eye line
# stays where it is; above it the hair is 0.7 as tall (its top from row 9 to row 12) and 0.78 as wide about the head's
# middle (facing right: 0.8 as deep, the face's edge fixed). Eyes and mouth are never covered; the silhouette is
# re-outlined in the hair's own dark brown.
FIT = {'down': (11.5, 0.78), 'up': (11.5, 0.78), 'right': (19, 0.8), 'left': (3, 0.8)}   # x anchor, x scale
def short_refit(v, view, sc):
    im = stand(v)
    ax, kx = FIT[view]
    hair = {}
    for ty in range(H):
        for tx in range(W):
            sx = round(ax + (tx - ax) / kx - 0.01)
            sy = round(9 + (ty - 12) / 0.7) if ty < 19 else ty + (ty - 19) * 0   # below the eyes: as drawn
            if not (0 <= sx < W and 0 <= sy < 23) or (view == 'down' and ty >= 22): continue   # not the old jaw's line
            if PARTS.get((v, sx, sy)) == 'hair':
                hair[(tx, ty)] = im.getpixel((sx, sy))
    for q in EYES[view] + MOUTH[view]: hair.pop(q, None)
    m = none()
    for x, y in hair: m[y, x] = True
    d = depth(m)
    for (x, y), c in list(hair.items()):
        if d[y, x] == 1 and (x, y) not in sc:          # the outer edge, not where it meets the face
            l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
            if l > 80: hair[(x, y)] = OUT + (255,)
    cell = compose(sc, {}, {})
    for q, c in hair.items(): cell.putpixel(q, c[:3] + (255,))
    return cell

# ---------------------------------------------------------------- styles drawn pixel by pixel
# Letter grids in the short hair's own colours, on the small head. Each: (first row, first column, rows); '.' leaves
# the scalp. Facing left mirrors facing right at 22 - x.
INK = {'o': (104, 54, 30), 'd': (168, 92, 44), 'm': (226, 150, 50), 'y': (246, 194, 48), 'l': (254, 224, 96),
       'h': (255, 248, 180), 'p': (214, 110, 118),
       # stubble: the hair's yellow blended into the skin, lit to shaded
       'e': (255, 214, 150), 'a': (240, 186, 120), 'b': (212, 148, 96), 'c': (186, 118, 80)}
GRIDS = {
    'crop': {
        'down': (13, 4, ['......oooo......',
                         '....oolhhloo....',
                         '...oyllllyymo...',
                         '..odmyyymyymdo..',
                         '..od.d..d..ddo..',
                         '...d........d...']),
        'up': (13, 4, ['......oooo......',
                       '....oolhhloo....',
                       '...oyllllyymo...',
                       '..oymyllyyymmo..',
                       '..omyyymyymmdo..',
                       '..odmymmymmddo..',
                       '...odmmdmmddo...',
                       '....oooooooo....']),
        'right': (13, 4, ['.......oooo.....',
                          '.....oolhhloo...',
                          '....oyllllyymo..',
                          '...odmyyyymyymmo',
                          '..odmm..d..d.d..',
                          '..odm...d.......',
                          '..odm...........',
                          '...od...........']),
    },
    'buzz': {
        'down': (15, 4, ['....oooooooo....',
                         '...oeeaeaaabo...',
                         '..obaaabaababo..',
                         '...b........b...']),
        'up': (15, 4, ['....oooooooo....',
                       '...oeeaeaaabo...',
                       '..oeaaeaaaabbo..',
                       '..oaaabaaabbbo..',
                       '..oabaabaabbbo..',
                       '..obbabbabbcbo..']),
        'right': (15, 4, ['......ooooooo...',
                          '....oeeaeaaaabo.',
                          '...oaa..ababb...',
                          '...oa...b.......',
                          '...ob...........',
                          '...oc...........']),
    },
    'bald': {   # balding: the crown bare, a ring of hair round the sides and back at the ears
        'down': (16, 4, ['..oo........oo..',
                         '.oym........myo.',
                         '..od........do..']),
        'up': (16, 4, ['..oo........oo..',
                       '.oym........myo.',
                       '..omd.m..m.dmo..',
                       '..oyylyyllyymo..',
                       '..odmmdmmdmmdo..',
                       '...odmddmddmo...']),
        'right': (16, 4, ['...ood.d........',
                          '..oyym..d.......',
                          '..oym...d.......',
                          '..odm...........',
                          '..odd...........',
                          '...oo...........']),
    },
    'long': {
        'down': (13, 3, ['.......oooo.......',
                         '.....oolhhloo.....',
                         '....oylhdllymo....',
                         '...oyllydmyymdo...',
                         '..oyymd....dmydo..',
                         '.olymd......dmymo.',
                         '.olyd........dmdo.',
                         '.oymd........dymo.',
                         '.olmd........dmdo.',
                         '.oyld........dlmo.',
                         '.olymo......omydo.',
                         '.oyldo......odmyo.',
                         '.omydo......odymo.',
                         '.odmdo......odmdo.',
                         '..odo........odo..',
                         '...o..........o...']),
        'up': (13, 3, ['.......oooo.......',
                       '.....oolhhloo.....',
                       '....oyllhllymo....',
                       '...oylllhllymdo...',
                       '..oylymyllymymdo..',
                       '.oylymdyllydmymdo.',
                       '.olymydlylydmydmo.',
                       '.oymydmlymdmydmdo.',
                       '.olmydmylmdmydmdo.',
                       '.oymydmlymdmydmdo.',
                       '.olmydmymdmmydmdo.',
                       '.oymdmmlmdmmddmdo.',
                       '.omdmdmmdmdmddmdo.',
                       '.odmdmdmdmdmdddmo.',
                       '..oddoddooddoddo..',
                       '...oo.oo..oo.oo...']),
        'right': (13, 3, ['........oooo......',
                          '......oolhhloo....',
                          '....oyllhllyymo...',
                          '...oyllyllyymymo..',
                          '..oylmyllymdmdmdo.',
                          '.oyllmylymd.......',
                          '.olymyllmyd.......',
                          '.oylmylymld.......',
                          '.olmylyymmd.......',
                          '.oymlyymdmo.......',
                          '.olmyymdo.........',
                          '.oymlymdo.........',
                          '.olmymddo.........',
                          '.omdmdmdo.........',
                          '..odoodo..........',
                          '...o..o...........']),
    },
    'bob': {
        'down': (13, 3, ['.......oooo.......',
                         '.....oolhhloo.....',
                         '....oyllhllymo....',
                         '...oyllhllyymdo...',
                         '..oyllyllyyymmdo..',
                         '.oylmdmdmmdmdmmdo.',
                         '.olyd........dmdo.',
                         '.oymd........dymo.',
                         '.olmd........dmdo.',
                         '.oymdo......odmmo.',
                         '..oddo......oddo..',
                         '...oo........oo...']),
        'up': (13, 3, ['.......oooo.......',
                       '.....oolhhloo.....',
                       '....oyllhllymo....',
                       '...oylllhllymdo...',
                       '..oylymyllymymdo..',
                       '.oylymdyllydmymdo.',
                       '.olymydlylydmydmo.',
                       '.oymydmlymdmydmdo.',
                       '.olmydmylmdmydmdo.',
                       '.omdmdmmdmdmddmdo.',
                       '.oddmddmddmddmddo.',
                       '..oooooooooooooo..']),
        'right': (13, 3, ['........oooo......',
                          '......oolhhloo....',
                          '....oyllhllyymo...',
                          '...oyllyllyymymo..',
                          '..oylmyllymymymdo.',
                          '.oyllmylymd.......',
                          '.olymyllmyd.......',
                          '.oylmylymld.......',
                          '.olmylyymmd.......',
                          '.oymlyymdmo.......',
                          '..odmddmdo........',
                          '...oooooo.........']),
    },
    'braids': {
        'down': (13, 3, ['.......oooo.......',
                         '.....oolhhloo.....',
                         '....oylhdllymo....',
                         '...oyllydmyymdo...',
                         '..oyymd....dmydo..',
                         '.olymd......dmymo.',
                         '.olyd........dmdo.',
                         '.oymo........omyo.',
                         'olyo..........olyo',
                         'omdo..........omdo',
                         'oylo..........oylo',
                         'odmo..........odmo',
                         'olyo..........olyo',
                         'omdo..........omdo',
                         'oylo..........oylo',
                         'oppo..........oppo',
                         'oyyo..........oyyo',
                         '.oo............oo.']),
        'up': (13, 3, ['.......oooo.......',
                       '.....oolhhloo.....',
                       '....oylldllymo....',
                       '...oyllydlyymdo...',
                       '..oylmyldlymymdo..',
                       '.olymylmdlymymdmo.',
                       '.oymylmydmlymdmdo.',
                       '.omdmyooooooymdmo.',
                       '.omdmo......omdmo.',
                       '.olyo........olyo.',
                       '.omdo........omdo.',
                       '.oylo........oylo.',
                       '.odmo........odmo.',
                       '.olyo........olyo.',
                       '.omdo........omdo.',
                       '.oppo........oppo.',
                       '.oyyo........oyyo.',
                       '..oo..........oo..']),
        'right': (13, 3, ['........oooo......',
                          '......oolhhloo....',
                          '....oyllhllyymo...',
                          '...oyllyllyymymo..',
                          '..oylmyllymdmdmdo.',
                          '..oyllmylmd.......',
                          '..olymylmo........',
                          '...oommooo........',
                          '....olyo..........',
                          '....omdo..........',
                          '....oylo..........',
                          '....odmo..........',
                          '....olyo..........',
                          '....omdo..........',
                          '....oylo..........',
                          '....oppo..........',
                          '....oyyo..........',
                          '.....oo...........']),
    },
    'ponytail': {
        'down': (13, 3, ['.......oooo.......',
                         '.....oolhhloo.....',
                         '....oyllhllymo....',
                         '...oymlyyllymdo...',
                         '...od........do...']),
        'down_back': (13, 16, ['..oo..',      # the tail, seen behind the head (under it and the ear)
                               '.oylo.',
                               '.omylo',
                               '..omyo',
                               '...oyo',
                               '...omo',
                               '...oyo',
                               '...omo',
                               '...odo',
                               '....o.']),
        'up': (13, 3, ['.......oooo.......',
                       '.....oolhhloo.....',
                       '....oyllhllymo....',
                       '...oyllmppmlymo...',
                       '..oyydolyymodymo..',
                       '.olydyolyymomdymo.',
                       '.oydymoylymommdmo.',
                       '.omymmolymdommmdo.',
                       '..ooooolyymooooo..',
                       '......olyymo......',
                       '......oyldmo......',
                       '......olymdo......',
                       '.......oydo.......',
                       '.......omdo.......',
                       '........oo........']),
        'right': (13, 2, ['.........oooo......',
                          '..ooo..oolhhloo....',
                          '.oylppyllhllyymo...',
                          'oymdodmyyyymyymmdo.',
                          'oymolymm..d........',
                          'oydoymd...d........',
                          'omyoymd............',
                          'oydoood............',
                          'omdo...............',
                          'oydo...............',
                          'omdo...............',
                          '.oo................']),
    },
    'pigtails': {
        'down': (13, 1, ['.........oooo.........',
                         '.......oolhhloo.......',
                         '.ooop.oylhdllymo.pooo.',
                         'oylypoyllydmyymdopmymo',
                         'olymoyymd....dmydomydo',
                         'oymo.od........do.omdo',
                         'olyo..............omdo',
                         'oymo..............odmo',
                         'omyo..............omdo',
                         'oymo..............odmo',
                         'omdo..............oddo',
                         '.oo................oo.']),
        'up': (13, 1, ['.........oooo.........',
                       '.......oolhhloo.......',
                       '.ooop.oylldllymo.pooo.',
                       'oylypoyllydlyymdopmymo',
                       'olymoylmyldlymymdomydo',
                       'oymoylymyldmymymdmomdo',
                       'olyolymylmdlymdmdmodmo',
                       'oymoymymymdmymdmdmomdo',
                       'omyo.oooooooooooo.omdo',
                       'oymo..............odmo',
                       'omdo..............oddo',
                       '.oo................oo.']),
        'right': (13, 2, ['.........oooo......',
                          '.......oolhhloo....',
                          '.....oyllhllyymo...',
                          '.....oppyyymyymmdo.',
                          '....olyo..d........',
                          '....oymo..d........',
                          '....omyo...........',
                          '....oymo...........',
                          '....omyo...........',
                          '....oymo...........',
                          '....omdo...........',
                          '.....oo............']),
    },
    'bun': {
        'down': (8, 3, ['.......oooo.......',
                        '......olhlyo......',
                        '.....oylhllmo.....',
                        '.....omylymdo.....',
                        '......odmmdo......',
                        '......oppppo......',
                        '.....oolhhloo.....',
                        '....oyllhllymo....',
                        '...oymlyyllymdo...',
                        '...od........do...']),
        'up': (8, 3, ['.......oooo.......',
                      '......olhlyo......',
                      '.....oylhllmo.....',
                      '.....omylymdo.....',
                      '......odmmdo......',
                      '......oppppo......',
                      '.....oolhhloo.....',
                      '....oyllhllymo....',
                      '...oydllhlyydmo...',
                      '..oydyllylyymdmo..',
                      '.oydyylyyylymmdmo.',
                      '.omymyymyymymmmdo.',
                      '.ommdmmmdmmmdmddo.',
                      '..oooooooooooooo..']),
        'right': (8, 2, ['....oooo...........',
                         '...olhlyo..........',
                         '..oylhllmo.........',
                         '..omylymdo.........',
                         '...odmmdo..........',
                         '...oppppooooo......',
                         '....oymyllhhloo....',
                         '.....oyllhllyymo...',
                         '.....odmyyyymyymmo.',
                         '....odmm..d........',
                         '....odm...d........',
                         '....odm............',
                         '.....od............']),
    },
}

def wave_grid(spans, view, part=(), tex=None, soft=False):
    """A grid from row spans, filled with a zig-zag strand pattern (S-waves): outlined on the silhouette, a softer dark
    edge where the hair ends over the face, a shine near the crown and one tone darker below the jaw."""
    have = {(x, y) for y, segs in spans.items() for x0, x1 in segs for x in range(x0, x1 + 1)}
    sk = skull('right' if view in ('right', 'left') else view)
    tones = 'lyyymdmy'                                   # one dark line a wave
    zig = [0, 1, 2, 3, 3, 2, 1, 0]
    y0, ys = min(spans), max(spans)
    rows = []
    for y in range(y0, ys + 1):
        row = ''
        for x in range(2, 22):
            if (x, y) not in have: row += '.'; continue
            edge = (x - 1, y) not in have or (x + 1, y) not in have or (x, y - 1) not in have
            below = (x, y + 1) not in have
            if edge or (below and not sk[min(y + 1, H - 1), x]): row += 'o'; continue
            if below and soft: row += 'dm'[x % 2]; continue      # a broken hairline, not a band
            if below or (x, y) in part: row += 'd'; continue
            t = tex(x, y) if tex else tones[(x + zig[y % 8]) % 8]
            if y <= 15 and 8 <= x <= 13 and t != 'd': t = 'h' if (x + y) % 3 == 0 else 'l'   # the crown's shine
            far = x >= 17 if view in ('down', 'up') else x <= 6 if view == 'left' else False
            if far or y >= 25: t = {'h': 'l', 'l': 'y', 'y': 'm', 'm': 'm', 'd': 'd'}[t]   # away from the light
            row += t
        rows.append(row)
    return (y0, 2, rows)

WAVY = {
    'down': {13: [(10, 13)], 14: [(8, 15)], 15: [(7, 16)], 16: [(6, 17)], 17: [(4, 8), (12, 19)],
             18: [(3, 7), (14, 20)], 19: [(2, 7), (16, 21)], 20: [(3, 7), (16, 20)], 21: [(3, 7), (16, 20)],
             22: [(2, 7), (16, 21)], 23: [(2, 8), (15, 21)], 24: [(3, 8), (15, 20)], 25: [(3, 8), (15, 20)],
             26: [(2, 8), (15, 21)], 27: [(3, 7), (16, 20)], 28: [(4, 5), (18, 19)]},
    'up': {13: [(10, 13)], 14: [(8, 15)], 15: [(7, 16)], 16: [(6, 17)], 17: [(4, 19)], 18: [(3, 20)], 19: [(2, 21)],
           20: [(3, 20)], 21: [(3, 20)], 22: [(2, 21)], 23: [(2, 21)], 24: [(3, 20)], 25: [(3, 20)], 26: [(2, 21)],
           27: [(3, 20)], 28: [(4, 5), (8, 9), (14, 15), (18, 19)]},
    'right': {13: [(11, 14)], 14: [(9, 16)], 15: [(7, 17)], 16: [(6, 18)], 17: [(4, 18)], 18: [(3, 13)], 19: [(2, 13)],
              20: [(3, 13)], 21: [(3, 13)], 22: [(2, 13)], 23: [(2, 11)], 24: [(3, 11)], 25: [(3, 11)], 26: [(2, 10)],
              27: [(3, 10)], 28: [(4, 5), (8, 9)]},
}
GRIDS['wavy'] = {v: wave_grid(sp, v, part=[(9, 15), (9, 16)] if v == 'down' else ()) for v, sp in WAVY.items()}

def loc_grid(cap, ropes, view):
    """Locs: a cap (row spans) and ropes (x, first row, last row), each two pixels wide and twisted (its light side
    swaps every two rows), a dark parting between ropes side by side, each rope outlined to its own end."""
    have, role = set(), {}
    for y, segs in cap.items():
        for x0, x1 in segs:
            for x in range(x0, x1 + 1): have.add((x, y)); role[(x, y)] = ('cap', 0, 0)
    for i, (x0, ya, yb) in enumerate(ropes):
        for x in (x0, x0 + 1):
            for y in range(ya, yb + 1): have.add((x, y)); role[(x, y)] = ('rope', x - x0, i)
    for (xa, ya, yb), (xb, yc, yd) in zip(ropes, ropes[1:]):
        if xb == xa + 3:                                  # the parting between two ropes
            for y in range(max(ya, yc), min(yb, yd)): have.add((xa + 2, y)); role[(xa + 2, y)] = ('gap', 0, 0)
    gaps = {xa + 2 for (xa, _, _), (xb, _, _) in zip(ropes, ropes[1:]) if xb == xa + 3}
    sk = skull('right' if view in ('right', 'left') else view)
    y0, y1 = min(y for _, y in have), max(y for _, y in have)
    rows = []
    for y in range(y0, y1 + 1):
        row = ''
        for x in range(2, 22):
            if (x, y) not in have: row += '.'; continue
            edge = (x - 1, y) not in have or (x + 1, y) not in have or (x, y - 1) not in have
            below = (x, y + 1) not in have
            if edge or (below and not sk[min(y + 1, H - 1), x]): row += 'o'; continue
            if below: row += 'd'; continue
            kind, c, i = role[(x, y)]
            if kind == 'gap' or (kind == 'cap' and x in gaps and y >= 15): row += 'd'; continue
            if kind == 'cap': t = 'h' if 8 <= x <= 13 and y <= 15 and (x + y) % 3 == 0 else 'l' if y <= 15 else 'y'
            else: t = (('m', 'd'), ('l', 'y'), ('y', 'm'))[(y + 2 * i) % 3][c]   # a twist: a dark notch steps across
            far = x >= 17 if view in ('down', 'up') else False
            if far or y >= 25: t = {'h': 'l', 'l': 'y', 'y': 'm', 'm': 'd', 'd': 'd'}[t]
            row += t
        rows.append(row)
    return (y0, 2, rows)

LOC_CAP = {
    'down': {13: [(10, 13)], 14: [(8, 15)], 15: [(7, 16)], 16: [(6, 17)], 17: [(4, 10), (13, 19)]},
    'up': {13: [(10, 13)], 14: [(8, 15)], 15: [(7, 16)], 16: [(6, 17)], 17: [(4, 19)]},
    'right': {13: [(11, 14)], 14: [(9, 16)], 15: [(7, 17)], 16: [(6, 18)], 17: [(4, 18)]},
}
LOC_ROPES = {
    'down': [(3, 17, 27), (6, 17, 26), (9, 17, 18), (13, 17, 18), (16, 17, 26), (19, 17, 27)],
    'up': [(3, 17, 27), (6, 17, 28), (9, 17, 26), (12, 17, 28), (15, 17, 27), (18, 17, 25)],
    'right': [(3, 17, 27), (6, 17, 28), (9, 17, 26), (12, 17, 22)],
}
GRIDS['locs'] = {v: loc_grid(LOC_CAP[v], LOC_ROPES[v], v) for v in LOC_CAP}

CURL = ['llym',      # one curl: lit top left, shaded bottom right; curls laid like bricks
        'lymd',
        'ymmd',
        'mddm']
def curl_tex(x, y):
    return CURL[y % 4][(x + 2 * ((y // 4) % 2)) % 4]

CURLY = {
    'down': {11: [(8, 9), (11, 12), (14, 15)], 12: [(7, 16)], 13: [(6, 17)], 14: [(5, 18)], 15: [(4, 19)], 16: [(4, 19)],
             17: [(3, 9), (14, 20)], 18: [(3, 7), (16, 20)], 19: [(2, 7), (16, 21)], 20: [(3, 7), (16, 20)],
             21: [(2, 7), (16, 21)], 22: [(3, 7), (16, 20)], 23: [(4, 6), (17, 19)]},
    'up': {11: [(8, 9), (11, 12), (14, 15)], 12: [(7, 16)], 13: [(6, 17)], 14: [(5, 18)], 15: [(4, 19)], 16: [(3, 20)],
           17: [(3, 20)], 18: [(2, 21)], 19: [(3, 20)], 20: [(2, 21)], 21: [(3, 20)], 22: [(3, 20)],
           23: [(4, 7), (9, 14), (16, 19)]},
    'right': {11: [(8, 9), (11, 12), (14, 15)], 12: [(8, 16)], 13: [(6, 17)], 14: [(5, 18)], 15: [(4, 19)], 16: [(3, 19)],
              17: [(3, 18)], 18: [(2, 13)], 19: [(3, 13)], 20: [(2, 13)], 21: [(3, 12)], 22: [(2, 12)],
              23: [(4, 6), (8, 11)]},
}
GRIDS['curly'] = {v: wave_grid(sp, v, tex=curl_tex) for v, sp in CURLY.items()}

COIL = ['lyy',       # tight coils: a three-pixel tile that slides one along every three rows
        'ymd',
        'ydm']
UP_TONE = {'d': 'm', 'm': 'y', 'y': 'l', 'l': 'h', 'h': 'h'}
DOWN_TONE = {'h': 'l', 'l': 'y', 'y': 'm', 'm': 'd', 'd': 'd'}
def coil_tex(cx, cy):
    def tex(x, y):
        t = COIL[y % 3][(x + y // 3) % 3]
        light = -0.3 * (x - cx) / 10 - 0.6 * (y - cy) / 8       # the round mass lit from the top left
        return UP_TONE[t] if light > 0.25 else DOWN_TONE[t] if light < -0.3 else t
    return tex

def ellipse_spans(cx, cy, rx, ry, cut):
    """Row spans of an ellipse, less the pixels cut(x, y) leaves bare."""
    out = {}
    for y in range(H):
        xs = [x for x in range(W) if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and not cut(x, y)]
        segs = []
        for x in xs:
            if segs and segs[-1][1] == x - 1: segs[-1][1] = x
            else: segs.append([x, x])
        if segs: out[y] = [tuple(g) for g in segs]
    return out

COILY = {
    'down': ellipse_spans(11.5, 14.8, 9.6, 8.2, lambda x, y: (y >= 17 and 8 <= x <= 15) or (y >= 18 and 7 <= x <= 16) or y >= 22),
    'up': ellipse_spans(11.5, 14.8, 9.6, 8.2, lambda x, y: False),
    'right': ellipse_spans(10.5, 14.8, 9.0, 8.2, lambda x, y: (y >= 17 and x >= 14) or (y >= 18 and x >= 13) or y >= 22),
}
GRIDS['coily'] = {v: wave_grid(sp, v, tex=coil_tex(11.5 if v != 'right' else 10.5, 14.5), soft=True)
                  for v, sp in COILY.items()}

def grid_px(name, view, layer=''):
    g = GRIDS[name]
    key = ('right' if view == 'left' else view) + layer
    if key not in g: return {}
    y0, x0, rows = g[key]
    out = {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.': continue
            x = x0 + i
            out[(22 - x if view == 'left' else x, y0 + j)] = INK[ch]
    return out

# ---------------------------------------------------------------- the sheet
def compose(base, back, front):
    """A cell: the back hair, the body and scalp, the front hair, the eyes kept over it all."""
    im = Image.new('RGBA', (W, H))
    for (x, y), c in back.items(): im.putpixel((x, y), c + (255,))
    for (x, y), c in base.items(): im.putpixel((x, y), c)
    for (x, y), c in front.items(): im.putpixel((x, y), c + (255,))
    return im

# swept: a quiff swept to the wearer's left, a diagonal fringe that stops above the eyes, short sides, ears clear
GRIDS['swept'] = {
    'down': (12, 4, ['.........ooo....',
                     '......ooolhlo...',
                     '....oolhhllyymo.',
                     '...oylllyyymmdo.',
                     '..oymyyyymmmmdo.',
                     '..od..dyymmmdo..',
                     '..od.....dmmdo..',
                     '...d........do..']),
    'up': (12, 4, ['....oooo........',
                   '..oolhhloo......',
                   '.oylhhllyyoo....',
                   '.oyllllyyyymo...',
                   '..oymyllyyymmo..',
                   '..omyyymyymmdo..',
                   '..odmymmymmddo..',
                   '...odmmdmmddo...',
                   '....oooooooo....']),
    'right': (12, 4, ['..........ooo...',
                      '.......ooolhlo..',
                      '.....oolhhllyyo.',
                      '....oyllllyyymdo',
                      '...odmyyyymmmmdo',
                      '..odmm..d...ddo.',
                      '..odm...........',
                      '..odm...........',
                      '...od...........']),
}

# beards: drawn over the face of the short-hair head; the back view shows the short hair alone (planned, ignored)
LIPS = {'down': [(11, 22), (12, 22)], 'right': [(18, 21)], 'left': [(4, 21)], 'up': []}
GRIDS['beard:full'] = {   # jaw to jaw round the mouth, a moustache over the lips, the chin full over the collar
    'down': (20, 5, ['omm........ddo',   # a shade darker than the hair, so the face still reads
                     'omm...dd...ddo',
                     'ommmdm..mddddo',
                     '.ommymmmmdddo.',
                     '..oddmmmdddo..',
                     '...oooooooo...']),
    'right': (19, 12, ['dm......',
                       'dm......',
                       'dmmmdd..',
                       'dmymmddo',
                       '.odmmddo',
                       '..odddo.',
                       '...ooo..']),
}

GRIDS['beard:moustache'] = {   # a bar over the lips, its ends drooping beside them
    'down': (21, 10, ['.md.',
                      'm..d']),
    'right': (20, 16, ['..md',
                       '.d..']),
}

GRIDS['beard:goatee'] = {   # the moustache joined to a pointed tuft on the chin
    'down': (21, 9, ['..md..',
                     '.m..d.',
                     'ommddo',
                     '.omdo.',
                     '..oo..']),
    'right': (20, 15, ['...md',
                       '..d..',
                       '..md.',
                       '.omdo',
                       '..oo.']),
}

GRIDS['beard:stubble'] = {   # a few days' growth: hair-tinted skin on the jaw and upper lip, no outline, nothing past the face
    'down': (20, 7, ['a........b',
                     'a...ea...b',
                     '.aea..abb.']),
    'right': (20, 12, ['ba....',
                       'baeaeb',
                       '.baeab']),
}

GRIDS['beard:sideburns'] = {   # strips down from the hair along the cheeks, stopping at the jaw
    'down': (20, 5, ['omd........ddo',
                     'omd........ddo',
                     '.oo........oo.']),
    'right': (19, 12, ['dm',
                       'dm',
                       'dm',
                       'oo']),
}

GRIDS['beard:chinstrap'] = {   # a thin line from the sideburns along the jaw and under the chin, the lip and cheeks bare
    'down': (20, 5, ['od..........do',
                     '.od........do.',
                     '..od......do..',
                     '...dmmmmmmd...',
                     '....oooooo....']),
    'right': (19, 12, ['d......',
                       'd......',
                       'dd.....',
                       '.dmmmd.',
                       '..oooo.']),
}

def draw_beard(name, v, view, sc):
    cell = short_refit(v, view, sc)
    for q, c in grid_px(name, view).items():
        if q not in EYES[view] + LIPS[view]: cell.putpixel(q, c + (255,))
    return cell

def draw_row(name, v, view, sc):
    if name.startswith('beard:'):
        return draw_beard(name, v, view, sc)
    if name == 'short':
        return short_refit(v, view, sc)
    if name in GRIDS:
        cell = compose(sc, grid_px(name, view, '_back'), {})   # behind the head: shows only where nothing else is
        for q, c in grid_px(name, view).items():
            if q not in EYES[view] + MOUTH[view]: cell.putpixel(q, c + (255,))
        return cell
    if name == 'buzz':
        px = dict(sc); buzz(view, px); return compose(px, {}, {})
    if name == 'bald':
        f = tufts(view) if view != 'left' else tufts('right')
        b, lines, flow = none(), [], 'curl'
    else:
        b, f, lines, flow = style(name, view)
    if view == 'left':
        b, f, lines = mirror(b, 22), mirror(f, 22), [(22 - x, y) for x, y in lines]
    back = shade(b, view, flow, seed=hash(name) % 97, lines=lines)
    front = shade(f, view, flow, seed=hash(name) % 97 + 1, lines=lines)
    cell = compose(sc, back, front)
    for (x, y), c in sc.items():          # the eyes stay over any fringe
        k = PARTS.get((v, x, y))
        if y < 23 and k in ('eye', 'white') and view != 'up': cell.putpixel((x, y), c)
    return cell

def build(path, preview, force=False):
    if os.path.exists(path) and not force:
        sys.exit(f'{path} exists (Nuno may have painted it): pass --force to overwrite')
    rows = ['scalp', 'short', 'crop', 'buzz', 'bald', 'long', 'bob', 'wavy', 'locs', 'braids', 'ponytail', 'pigtails', 'bun', 'curly', 'coily', 'swept', 'beard:full', 'beard:moustache', 'beard:goatee', 'beard:stubble', 'beard:sideburns', 'beard:chinstrap']   # 183d: styles join one at a time, each once Nuno approves the one before
    sheet = Image.new('RGBA', (W * 4, H * len(rows)))
    for v, view in enumerate(VIEWS):
        sc = scalp(v, view)
        for r, name in enumerate(rows):
            if name == 'scalp':
                cell = compose(sc, {}, {})
            else:
                cell = draw_row(name, v, view, sc)
            sheet.alpha_composite(cell, (v * W, r * H))
    sheet.save(path)
    if preview:
        Z = 6; pad = 4
        pv = Image.new('RGBA', ((W * 4 + pad * 3) * Z + 60, H * len(rows) * Z), (96, 140, 80, 255))
        d = ImageDraw.Draw(pv)
        for r, name in enumerate(rows):
            d.text((4, r * H * Z + 8), f'{r + 1}', fill=(255, 255, 255, 255))
            d.text((4, r * H * Z + 22), name.replace('beard:', 'b:')[:9], fill=(230, 230, 200, 255))
            for v in range(4):
                c = sheet.crop((v * W, r * H, v * W + W, r * H + H)).resize((W * Z, H * Z), Image.NEAREST)
                pv.alpha_composite(c, (60 + v * (W + pad) * Z, r * H * Z))
        pv.save(preview)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.chdir(ROOT)
    build(args[0] if args else 'art/person3/hair.png', args[1] if len(args) > 1 else None, '--force' in sys.argv)
