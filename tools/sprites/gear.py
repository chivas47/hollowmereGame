# Builds assets/sprites/gear.png: python3 tools/sprites/gear.py [preview.png] [key,key]
# The pictures of gear that is not a weapon (roadmap 254): rings, boots, trinkets, helmets, chest armor, gloves,
# amulets and off hands, 32x32, GEAR_SHEET.per to a row in the order of GEAR_SHEET.order (src/data/sprites.js).
# Weapons have a sheet of their own (weapons.py), whose materials (RAMPS) these share, so a set looks like one set.
#
# A picture is a function that puts parts on an Art, back to front. A part is a set of pixels (ell, poly, line, their
# sums and differences) in one material; put() rounds it off with light from the upper left, darkens what lies just
# below its edge, and dots() adds the small things by hand. The outline comes last.
import math, os, re, sys
from PIL import Image
from artsrc import save_sheet
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from weapons import RAMPS as SHARED, hexc, mix, clamp

SIZE, PER = 32, 9
RAMPS = dict(SHARED, **{k: [hexc(c) for c in v.split()] for k, v in {
  'tan':    '2e1a12 5a3820 86582e b07e46 d2a666 ecca90 fcecc4',
  'canvas': '2e2418 54452c 7e6a44 a88f60 cbb384 e6d4aa fbf0d2',
  'jet':    '08070e 14131f 23222f 38384a 5a5a72 9090ac e0e0f4',
  'deep':   '0c121c 1a2632 2c3c4a 445868 688092 9ab2c0 dceaf0',
  'pink':   '4a1a2c 7e3448 b45c6c dc8c90 f2b8b0 fcdccc fff6ec',
  'ember':  '4a0c0c 8c1c10 cc3c14 f0701c fca838 ffdc70 fffbd0',
  'frost':  '1c3058 345c90 5a92c4 8cc4e4 bce4f4 e2f8ff ffffff',
  'green':  '0c2a1a 164a28 28703a 46984a 74c05e aee486 ecffc8',
  'teal':   '0c2226 16393a 265652 3c7868 5c9e84 92c8a4 d8f0d0',
  'bolt':   '4a3408 86641a c49a28 ecc83c fae868 fffaa8 ffffff',
  'toad':   '1c2412 364420 566a2c 7a9038 a2b650 cedb80 f2f6c4',
  'moth':   '34202a 5e4240 8c6c58 b89a78 dcc49c f4e6c4 fffcec',
  'olive':  '1c1a08 34320f 5a561e 837c32 aaa24c ceca7c f0ecbc',
  'coal':   '100a0e 1e151a 30242a 48383e 68565c 948086 d0c0c4',
  'slateblue':'0e1424 1c2640 30406a 4c6292 7490ba a6c2de e0eefa',
  'petrol': '0a121a 142230 223848 385468 587c92 90b4c8 d6ecf6',
  'umbrite':'160a30 321a5c 54308c 7a4fb8 a47ade d0aef6 f8ecff',
}.items()})

# ---- Pixels ----
ALL = [(x, y) for y in range(SIZE) for x in range(SIZE)]
def ell(cx, cy, rx, ry=None):
    ry = ry or rx
    return {(x, y) for x, y in ALL if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1}
def poly(*p):
    out = set()
    for x, y in ALL:
        a, b, hit = x + .5, y + .5, False
        for (x0, y0), (x1, y1) in zip(p, p[1:] + p[:1]):
            if (y0 > b) != (y1 > b) and a < (x1 - x0) * (b - y0) / (y1 - y0) + x0: hit = not hit
        if hit: out.add((x, y))
    return out
def line(w, *p):
    out = set()
    for (x0, y0), (x1, y1) in zip(p, p[1:]):
        dx, dy = x1 - x0, y1 - y0; n = dx * dx + dy * dy or 1
        for x, y in ALL:
            a, b = x + .5, y + .5; k = clamp(((a - x0) * dx + (b - y0) * dy) / n)
            if math.hypot(a - x0 - k * dx, b - y0 - k * dy) <= w / 2: out.add((x, y))
    return out
def box(x, y, w, h): return {(i, j) for i in range(x, x + w) for j in range(y, y + h)}
def flip(s): return {(SIZE - 1 - x, y) for x, y in s}
def both(s): return s | flip(s)
def shift(s, dx, dy): return {(x + dx, y + dy) for x, y in s}

class Art:
    def __init__(self): self.px = {}
    def put(self, s, mat, bevel=3, base=.52, amp=.42, fall=.12, shadow=.26):
        """A part: rounded over `bevel` pixels from its edge, `amp` how strongly lit, `fall` darker towards its foot."""
        s = {q for q in s if 0 <= q[0] < SIZE and 0 <= q[1] < SIZE}
        if not s: return self
        edge = [(x + i, y + j) for x, y in s for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if (x + i, y + j) not in s]
        def height(x, y):
            if (x, y) not in s: return 0
            d = min(math.hypot(x - i, y - j) for i, j in edge); t = min(1, d / (bevel + .5))
            return math.sqrt(1 - (1 - t) ** 2)
        h = {q: height(*q) for q in s | set(edge)}
        ys = [y for _, y in s]; top, tall = min(ys), max(1, max(ys) - min(ys))
        for x, y in edge:   # what lies under the part's lower right edge is in its shade
            if (x, y) in self.px and ((x - 1, y) in s or (x, y - 1) in s): m, t = self.px[(x, y)]; self.px[(x, y)] = (m, t - shadow)
        for x, y in s:
            gx = h.get((x + 1, y), 0) - h.get((x - 1, y), 0); gy = h.get((x, y + 1), 0) - h.get((x, y - 1), 0)
            self.px[(x, y)] = (mat, base + amp * clamp((gx * .6 + gy * .8) * 1.1, -1, 1) + fall * (.5 - (y - top) / tall))
        return self
    def dots(self, mat, tone, *pts):
        for q in pts: self.px[q] = (mat, tone)
        return self
    def tint(self, s, by):   # lighter or darker where something is already drawn
        for q in s:
            if q in self.px: m, t = self.px[q]; self.px[q] = (m, t + by)
        return self
    def cut(self, s):
        for q in s: self.px.pop(q, None)
        return self
    def gem(self, s, mat, glint=None):
        self.put(s, mat, 2, .5, .3, -.35)   # a gem gathers light at its foot
        x, y = glint or min(s, key=lambda q: (q[0] + q[1] * 1.2, q[1])); q = (x + (0 if glint else 1), y + (0 if glint else 1))
        self.px[q] = (mat, 1); return self
    def done(self):
        out = {}
        for q, (m, t) in self.px.items(): out[q] = RAMPS[m][min(6, int(clamp(t) * 6.99))] + (255,)
        for (x, y), (m, _) in self.px.items():
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q not in self.px and 0 <= q[0] < SIZE and 0 <= q[1] < SIZE: out.setdefault(q, mix(RAMPS[m][0], (12, 6, 14), .35) + (255,))
        return out

# ---- Rings: a band seen a little from above, and what each one carries ----
def band(mat, wide=3.2, cy=20, r=10):
    a = Art(); outer, inner = ell(16, cy, r, r - .6), ell(16, cy + .3, r - wide, r - .6 - wide)
    a.put(outer - inner, mat, 2, .5, .45)
    return a
def claws(a, mat): return a.put(poly((11, 13), (21, 13), (19, 10), (13, 10)), mat, 2)
def emberring():
    a = claws(band('brass'), 'brass')
    a.gem(poly((16, 1), (18, 5), (21, 5), (21, 9), (18.5, 12), (13.5, 12), (11, 9), (11, 6), (13, 7)), 'ember', (13, 9))
    return a.dots('ember', .95, (16, 8), (15, 9), (16, 9), (16, 10), (15, 10), (17, 9))
def stonering():
    a = band('stone', 4.6, 18, 12); a.put(poly((9, 10), (10, 4), (22, 4), (23, 10), (20, 12), (12, 12)), 'stone', 2)
    a.dots('stone', .12, (13, 6), (14, 7), (15, 8), (16, 8), (17, 7), (18, 6), (15, 10), (16, 10))
    return a.dots('stone', .2, (6, 16), (7, 17), (7, 18), (24, 22), (23, 23), (23, 24), (12, 27), (13, 28)).dots('moss', .6, (5, 21), (6, 22), (6, 23), (7, 24))
def tidering():
    a = band('silver')
    a.put(line(3.4, (8, 13), (9, 8), (13, 4.5), (18, 4.5), (21, 7.5), (19.5, 10.5), (17, 10)), 'blue', 2, .6, .35)
    a.dots('silver', .9, (13, 3), (14, 3), (17, 3), (20, 5), (21, 6), (10, 5), (22, 8)); a.gem(ell(23, 13, 2.6), 'crystal', (22, 12))
    return a
def mossring():
    a = band('bark', 3.6)
    for x, y in ((8, 14), (7, 20), (9, 26), (15, 29), (22, 27), (25, 21), (24, 15)): a.tint(line(1.2, (x - 1.5, y + 1.5), (x + 1.5, y - 1.5)), -.25)
    a.put(ell(9, 24, 2.6, 2) | ell(12, 27, 2, 1.6) | ell(23.5, 17, 2, 2.6), 'moss', 2, .6)
    a.put(poly((16, 11), (8, 9), (5, 3), (13, 4)), 'green', 2, .55).put(poly((16, 11), (24, 9), (27, 4), (19, 4)), 'green', 2, .5)
    a.dots('green', .15, (8, 5), (9, 6), (11, 7), (12, 8), (14, 9), (23, 6), (22, 7), (20, 8), (19, 9))
    return a.gem(ell(16, 10, 3), 'emerald', (15, 9))
def leechring():
    a = band('plum', 3.8, 19.5, 10.5)
    for x, y in ((6, 16), (6, 20), (8, 25), (12, 28), (18, 28), (23, 25), (25, 20), (25, 16)): a.tint(line(1.1, (x, y), (16 + (x - 16) * .6, 19.5 + (y - 19.5) * .6)), -.22)
    a.put(ell(16, 8, 6.4, 5.6), 'plum', 2, .5).put(ell(16, 8, 4, 3.4), 'red', 1, .2, .1)
    a.dots('bone', .9, (13, 6), (16, 5), (19, 6), (13, 9), (16, 10), (19, 9)).dots('bone', .6, (14, 7), (18, 7), (14, 8), (18, 8))
    return a.dots('ruby', .75, (16, 7), (16, 8), (15, 8), (17, 8))
def slimeward():
    a = band('gold'); a.put(poly((7, 13), (7.5, 8), (11, 4), (16, 2.5), (21, 4), (24.5, 8), (25, 13), (20, 14.5), (12, 14.5)), 'temper', 4, .6, .35)
    a.put(ell(9, 15, 1.6, 2.4), 'temper', 1, .6)
    return a.dots('jet', .1, (13, 8), (13, 9), (19, 8), (19, 9), (15, 11), (16, 12), (17, 11)).dots('temper', .98, (11, 6), (12, 5), (11, 7)).dots('temper', 1, (12, 8), (18, 8))
def thiefring():
    a = band('jet', 3.6); a.put(ell(16, 8, 7), 'gold', 2, .55).put(ell(16, 8, 4.6), 'gold', 1, .42, -.3)
    a.dots('gold', .08, (14, 6), (15, 5), (16, 5), (17, 6), (17, 7), (16, 8), (15, 9), (16, 10), (16, 11)[:2])
    return a.dots('gold', 1, (12, 4), (11, 5), (11, 6)).put(line(1.6, (5.5, 11), (9, 14)), 'jet', 1, .6).put(line(1.6, (26.5, 11), (23, 14)), 'jet', 1, .5)
def glowring():
    a = claws(band('gold'), 'gold')
    a.dots('bolt', .8, (16, 0), (15, 0), (8, 2), (9, 3), (23, 2), (22, 3), (6, 8), (7, 8), (25, 8), (24, 8))
    return a.put(ell(16, 8, 5.4), 'bolt', 4, .8, .22).dots('bolt', 1, (14, 6), (15, 6), (14, 7), (15, 7), (16, 7), (15, 8))
def blastring():
    a = band('iron'); a.put(ell(15.5, 10, 6), 'jet', 5, .45, .5).put(poly((17, 4), (20, 6), (21.5, 4.5), (18.5, 2.5)), 'iron', 1, .6)
    a.dots('canvas', .6, (21, 3), (22, 2), (23, 2), (24, 3)); a.dots('jet', .98, (12, 7), (13, 7), (12, 8))
    return a.dots('ember', .9, (25, 3), (25, 4), (26, 4), (25, 5), (24, 4)).dots('ember', .5, (26, 2), (27, 5), (24, 6), (27, 3), (26, 6)).dots('ember', 1, (25, 4))
def savagering():
    a = band('bone', 3.6); a.put(poly((8, 14), (9, 10), (23, 10), (24, 14), (16, 16)), 'brown', 2)
    for x, top, lean in ((10.5, 4, -3), (16, 1.5, 0), (21.5, 4, 3)): a.put(poly((x - 2.4, 12), (x + lean - .4, top), (x + lean + .6, top), (x + 2.4, 12)), 'bone', 2, .62)
    return a.dots('red', .7, (12, 13), (16, 13), (15, 13), (20, 13))
def bracering():
    a = band('steel', 4.4, 19.5, 11)
    for q in ((7, 20), (9, 26), (22, 26), (24, 20)): a.dots('brass', .8, q)
    a.put(poly((9, 3), (16, 1.5), (23, 3), (23, 9), (20, 13), (16, 15.5), (12, 13), (9, 9)), 'brass', 1, .6)
    a.put(poly((11, 5), (16, 3.8), (21, 5), (21, 9), (18.5, 11.8), (16, 13.4), (13.5, 11.8), (11, 9)), 'blue', 2, .55)
    return a.put(box(15, 5, 2, 7) | box(13, 7, 6, 2), 'steel', 1, .85, .1)
def shellring():
    a = band('brass'); a.put(poly((13, 14), (6.5, 9), (7, 5), (11, 2.2), (16, 1.2), (21, 2.2), (25, 5), (25.5, 9), (19, 14)), 'pink', 3, .66, .3)
    for x, y in ((9, 5), (12, 3), (16, 2), (20, 3), (23, 5)): a.tint(line(.9, (x + .3, y + .5), (16, 13.5)), -.24)
    return a.put(box(13, 13, 6, 2), 'pink', 1, .5)
def noonring():   # 272: a small gold sun on a gold band, its rays all round
    a = band('brass')
    for k in range(8): q = math.pi * k / 4; a.put(line(1.6, (16 + 5 * math.cos(q), 8.4 + 5 * math.sin(q)), (16 + 7.6 * math.cos(q), 8.4 + 7.6 * math.sin(q))), 'bolt', 1, .7)
    a.put(ell(16, 8.4, 5, 5), 'bolt', 2, .75, .25); return a.put(ell(16, 8.4, 2.6, 2.6), 'ember', 1, .8).dots('bolt', 1, (15, 7), (14, 6))
def mournring():
    a = claws(band('jet'), 'silver'); a.put(ell(16, 8, 6.6, 6.8), 'silver', 1, .5).put(ell(16, 8, 5, 5.2), 'jet', 4, .3, .4)
    a.put(poly((16, 4), (18.2, 8.4), (17.6, 10.6), (16, 11.4), (14.4, 10.6), (13.8, 8.4)), 'plum', 1, .75, .2)
    return a.dots('plum', 1, (15, 8), (15, 9)).dots('jet', .95, (12, 5), (13, 4))
def guardring():
    a = band('silver')
    wing = poly((14, 13), (4, 11), (1.5, 3), (7, 5.5), (12, 6))
    a.put(wing, 'silver', 2, .62).put(flip(wing), 'silver', 2, .55)
    for q in ((4, 7), (5, 8), (6, 9), (7, 8), (8, 9), (9, 10)): a.dots('silver', .3, q, (31 - q[0], q[1]))
    return a.gem(poly((16, 1), (20.5, 6), (20, 10.5), (16, 15), (12, 10.5), (11.5, 6)), 'blue', (14, 6)).dots('blue', .9, (15, 5), (14, 7), (17, 11), (17, 10))
def umbriteband():
    a = band('umbrite', 4.6, 19, 11.5)
    for x, y in ((5, 18), (8, 26), (15, 29), (23, 26), (26, 18)): a.dots('gold', .8, (x, y), (x + 1, y)).dots('gold', .55, (x, y + 1))
    for p in (((9, 13), (7, 5), (10, 3), (14, 12)), ((23, 13), (25, 5), (22, 3), (18, 12))): a.put(poly(*p), 'umbrite', 2, .62)
    a.gem(poly((16, 0.8), (20, 5), (19, 13), (13, 13), (12, 5)), 'ember', (14, 6)); return a.dots('bolt', .95, (15, 5), (15, 8), (16, 9), (16, 10))

# ---- Boots: one boot from the side, toe to the right ----
LEG, FOOT = [(8, 3), (18, 3), (18, 15)], [(21, 17), (27, 19), (28.5, 22), (28.5, 26), (7, 26)]
def boot(mat, sole='jet', top=3, thick=2):
    a = Art(); a.put(poly((8, top), (18.5, top), (18, 15), *FOOT), mat, 4, .5)
    return a.put(box(6, 26, 23, thick), sole, 1, .4, .3)
# 265: the colours and the mark of each pair are those it has on the feet (footwear_draft.py), from Nuno's sheet.
TOE = poly((21, 17), (27, 19), (28.5, 22), (28.5, 26), (21, 26))
def sandals():
    a = Art(); a.put(poly((3, 24), (9, 22), (17, 23), (28, 22), (30, 25), (28, 28.5), (4, 28.5)), 'brown', 1, .5)   # a woven sole under broad straps
    a.dots('tan', .6, *[(x, 26) for x in range(5, 29, 2)])
    a.put(poly((16, 24), (18, 17), (22, 15), (26, 18), (28, 23.5)), 'tan', 3, .6).put(poly((5, 24), (5, 15), (9, 13), (10, 24)), 'tan', 2, .55)
    a.put(line(3, (6, 14.5), (13, 13)) | line(3, (12, 13), (20, 18)), 'tan', 2, .68).put(line(2.6, (5.5, 9.5), (13.5, 8)) | line(2, (6.5, 14), (6.5, 9)) | line(2, (12.5, 13), (12.5, 8.5)), 'tan', 1, .66)
    for x, y in ((19, 19), (21, 17), (23, 19), (25, 21), (21, 21), (23, 23), (19, 23), (25, 17), (7, 17), (7, 20), (7, 23), (8, 14), (11, 13), (15, 15), (9, 9), (12, 9)): a.tint({(x, y), (x + 1, y - 1)}, -.3)
    return a.put(ell(12.6, 13, 1.9), 'brass', 1, .7)
def boots():
    a = boot('brown', 'jet'); a.put(box(8, 3, 10, 3), 'tan', 1, .6)
    a.put(poly((22, 18), (27, 19), (28.5, 22), (28.5, 26), (22, 26)), 'brown', 2, .42)
    for y in (8, 11, 14): a.dots('canvas', .85, (15, y), (16, y), (17, y + 1), (14, y + 1))
    return a.dots('tan', .7, *[(x, 24) for x in range(8, 21, 2)])
def fieldboots():
    a = boot('olive', 'jet', 2, 3); a.put(box(7, 2, 12, 4), 'olive', 1, .72).put(box(8, 15, 10, 2), 'brown', 1, .5)
    a.dots('brass', .85, (15, 15), (16, 15), (15, 16)).tint(line(1, (11.5, 8), (11.5, 13)), .2)
    for x in range(8, 28, 4): a.dots('jet', .1, (x, 28), (x + 1, 28))
    return a.dots('bark', .4, (9, 25), (12, 24), (13, 25), (18, 25), (24, 25), (25, 24), (21, 25))
def ironboots():
    a = boot('jet', 'iron'); a.put(box(8, 3, 10, 3), 'jet', 1, .66)
    for y in (8, 11, 14): a.dots('steel', .7, (15, y), (16, y), (17, y + 1), (14, y + 1))
    return a.put(TOE, 'steel', 3, .66).dots('steel', 1, (23, 20), (24, 20), (23, 21))
def tunnelboots():
    a = boot('bark', 'jet', 3, 2); a.put(box(7, 3, 12, 3), 'brown', 1, .6)
    for y in (8, 11, 14): a.dots('canvas', .7, (15, y), (16, y), (17, y + 1), (14, y + 1))
    a.put(TOE, 'brown', 2, .5)
    for x in range(6, 29, 4): a.put(box(x, 28, 2, 2), 'jet', 1, .45)   # the cleats
    return a
def emberboots():
    a = boot('coal', 'ember', 3, 3)
    for p in (((9, 6), (11, 9), (10, 12), (13, 15), (12, 19)), ((16, 4), (15, 8), (17, 11)), ((15, 25), (18, 21), (22, 22), (25, 20))): a.put(line(1.1, *p), 'ember', 1, .6, .1, 0, 0)
    return a.dots('ember', .95, (10, 9), (12, 15), (16, 8), (19, 21), (22, 22)).dots('ember', .95, *[(x, 27) for x in range(8, 28, 3)])
def deepboots():
    a = boot('slateblue', 'jet', 3, 3)
    for y in (3, 8, 13): a.put(poly((6.5, y), (19.5, y), (18.5, y + 5), (13, y + 7), (7.5, y + 5)), 'slateblue', 2, .6)
    a.put(poly((17, 18), (24, 17.5), (29, 21), (29, 26), (19, 26)), 'slateblue', 3, .62)
    a.gem(poly((13, 6), (15.5, 9), (13, 13), (10.5, 9)), 'crystal', (12, 8)); return a.dots('crystal', .7, (23, 22), (24, 21), (25, 22), (24, 23))
def icecleats():
    a = boot('petrol', 'steel', 5, 2); a.put(ell(9, 5, 2.5) | ell(13, 4.5, 2.8) | ell(17.3, 5, 2.5), 'linen', 2, .8)
    a.put(line(2, (8, 15), (18, 16)) | line(2, (18, 17), (16, 26)) | line(2, (24, 18), (23, 26)), 'frost', 1, .6)
    for x in (8, 13, 18, 23, 27): a.put(poly((x - 1, 28), (x + 2, 28), (x + .6, 31.2)), 'frost', 1, .85)
    return a

# ---- Trinkets ----
def lanternmoth():
    a = Art(); up, low = poly((15, 15), (11, 7), (4, 3), (1.5, 6), (3, 13), (8, 17)), poly((15, 15), (8, 16.5), (4.5, 21), (7, 27), (11, 26), (15, 20))
    for w, k in ((low, .5), (up, .62)): a.put(w, 'moth', 3, k).put(flip(w), 'moth', 3, k - .06)
    for q in ((4, 6), (5, 7), (7, 9), (9, 11), (4, 9), (6, 12)): a.dots('moth', .25, q, (31 - q[0], q[1]))
    for x in (7, 24): a.put(ell(x + .5, 11, 2.2), 'bolt', 1, .75); a.dots('jet', .3, (x, 11), (x, 10))
    for x in (8, 23): a.put(ell(x + .5, 22, 1.6), 'bolt', 1, .65)
    a.dots('brown', .5, (14, 6), (13, 5), (12, 4), (11, 3), (17, 6), (18, 5), (19, 4), (20, 3)).put(ell(16, 9, 2.6), 'linen', 2, .7)
    a.put(ell(16, 14, 2.4, 4), 'moth', 2, .55); return a.put(ell(16, 21.5, 3.2, 5), 'bolt', 3, .82, .2).dots('bolt', .35, *[(x, y) for y in (19, 22, 24) for x in (14, 15, 16, 17)])
def magpie():
    a = Art(); a.put(poly((16, 17), (24, 22), (30, 29), (27, 30.5), (14, 24)), 'jet', 2, .5).put(ell(14, 17, 8, 7), 'linen', 4, .75, .25)
    a.put(poly((11, 10), (20, 13), (25, 23), (17, 22.5), (12, 18)), 'jet', 3, .45).put(poly((16, 14), (20, 16), (22, 20), (17, 18.5)), 'blue', 2, .55)
    a.put(ell(11.5, 9, 5.4), 'jet', 4, .42); a.dots('linen', 1, (10, 8), (11, 8)).dots('jet', 0, (10, 9)).dots('jet', .75, (12, 5), (13, 5))
    a.put(poly((7, 8), (7, 12), (1.5, 11.5)), 'slate', 1, .45)
    a.put(ell(4, 15.5, 3), 'gold', 1, .7).dots('gold', .2, (3, 15), (4, 15), (4, 16)).put(line(1.4, (12, 23.5), (11, 28.5), (8.5, 28.8)) | line(1.4, (16, 23.5), (16, 28.5), (13.5, 28.8)), 'brass', 1, .4)
    return a.dots('blue', .7, (25, 25), (26, 26), (27, 27), (28, 28))
def frostrod():
    a = Art(); a.put(line(3, (5, 28), (19, 13)), 'silver', 2, .5)
    for k in (0, .33, .66): x, y = 7 + 11 * k, 26 - 11.6 * k; a.put(line(1.4, (x - 1.6, y - 1.6), (x + 1.6, y + 1.6)), 'blue', 1, .5)
    a.put(ell(5, 27.5, 2.6), 'gold', 2, .6); a.put(poly((15, 13), (18, 10), (23, 15), (20, 18)), 'gold', 2, .6)
    a.gem(poly((17, 11), (15.5, 6), (19, 8)), 'frost').gem(poly((22, 15), (27, 17), (24, 13)), 'frost')
    a.put(poly((18, 13), (18, 7), (24, 2), (30, 2), (30, 8), (25, 14), (20, 15)), 'frost', 4, .6, .35)
    a.dots('frost', 1, (24, 4), (23, 5), (22, 6), (21, 7), (20, 9)).tint(line(1, (20, 14), (28, 4)), -.2)
    return a.dots('frost', .75, (9, 10), (9, 9), (9, 11), (8, 10), (10, 10), (27, 23), (27, 22), (27, 24), (26, 23), (28, 23), (12, 4), (5, 17))
def toad():
    a = Art(); leg = ell(6.5, 23, 5, 5.5); a.put(leg, 'toad', 3, .45).put(flip(leg), 'toad', 3, .38)
    a.put(ell(16, 19, 11, 9), 'toad', 6, .52).put(ell(9.5, 9.5, 4), 'toad', 2, .6).put(ell(22.5, 9.5, 4), 'toad', 2, .52)
    a.put(ell(16, 23, 7.4, 5), 'linen', 3, .66, .2); a.dots('toad', .05, *[(x, 17) for x in range(8, 24)], (7, 16), (24, 16))
    for x in (9, 22): a.put(ell(x + .5, 9.5, 2.4), 'gold', 1, .75); a.dots('jet', 0, (x - 1, 9), (x, 9), (x + 1, 9)).dots('gold', 1, (x - 1, 8))
    for q in ((12, 12), (13, 12), (19, 12), (16, 14), (6, 20), (25, 20), (5, 23), (26, 23)): a.dots('toad', .85, q).tint({(q[0], q[1] + 1)}, -.2)
    a.put(ell(7.5, 28, 3.4, 1.6), 'toad', 1, .6).put(ell(24.5, 28, 3.4, 1.6), 'toad', 1, .52); return a.dots('toad', .2, (6, 28), (8, 28), (23, 28), (25, 28))

# ---- Helmets ----
def leathercap():
    a = Art(); flap = poly((4.5, 15), (10, 16), (10.5, 25), (8, 28), (5, 24)); a.put(flap, 'brown', 2, .48).put(flip(flap), 'brown', 2, .4)
    a.put(poly((4, 17), (5, 10), (10, 4.5), (16, 3), (22, 4.5), (27, 10), (28, 17)), 'brown', 6, .54)
    a.dots('brown', .12, *[(16, y) for y in range(4, 15)]).dots('tan', .85, *[(15, y) for y in range(5, 14, 2)], *[(17, y) for y in range(5, 14, 2)])
    a.put(line(3.2, (4, 16.5), (16, 14.8), (28, 16.5)), 'tan', 1, .6); a.put(ell(16, 3.5, 1.8), 'brass', 1, .7)
    return a.dots('brass', .8, (7, 24), (24, 24), (7, 20), (24, 20))
def ironhelm():
    a = Art(); a.put(poly((5, 27), (4, 14), (8, 6), (16, 2.5), (24, 6), (28, 14), (27, 27), (20, 28), (20, 18), (12, 18), (12, 28)), 'iron', 4, .56)
    a.cut(box(12, 18, 8, 12)); a.put(box(12, 18, 8, 9), 'jet', 1, .12, .05).put(box(14, 3, 4, 13), 'iron', 1, .68)
    a.put(line(3, (4.5, 15.8), (27.5, 15.8)), 'brass', 1, .56).put(poly((14.4, 15), (17.6, 15), (17.4, 24), (16, 25.5), (14.6, 24)), 'iron', 1, .7)
    return a.dots('brass', .95, (6, 15), (11, 15), (20, 15), (25, 15)).dots('iron', .95, (6, 20), (6, 24), (25, 20), (25, 24)).dots('rust', .6, (9, 26), (8, 25), (22, 9), (23, 10))
def deephelm():
    a = Art(); horn = poly((7, 11), (2, 8), (1.5, 1.5), (5, 5), (10, 7)); a.put(horn, 'stone', 2, .55).put(flip(horn), 'stone', 2, .48)
    a.put(poly((5, 24), (5, 11), (10, 5), (16, 3), (22, 5), (27, 11), (27, 24), (21, 30), (16, 31), (11, 30)), 'deep', 4, .52)
    a.put(poly((7, 15), (14, 17.5), (14, 20.5), (8, 19)), 'jet', 1, .08, 0).put(poly((25, 15), (18, 17.5), (18, 20.5), (24, 19)), 'jet', 1, .08, 0)
    a.dots('crystal', .85, (10, 17), (11, 17), (11, 18), (21, 17), (20, 17), (20, 18)).put(poly((14, 4), (18, 4), (17, 27), (15, 27)), 'deep', 1, .72)
    a.gem(poly((16, 6), (18.6, 9.5), (16, 14), (13.4, 9.5)), 'crystal', (15, 8))
    return a.dots('jet', .1, *[(x, y) for x in (10, 12, 19, 21) for y in (24, 25, 26)])

# ---- Chest armor ----
BODY = [(8, 3), (12, 3), (14, 6), (18, 6), (20, 3), (24, 3), (27, 7), (25, 13), (25.5, 28), (6.5, 28), (7, 13), (5, 7)]
SLEEVE = [(8, 3), (3, 7), (1.5, 15), (6.5, 16.5), (8, 12)]
def jerkin():
    a = Art(); s = poly(*SLEEVE); a.put(s, 'linen', 2, .5).put(flip(s), 'linen', 2, .42).put(poly(*BODY), 'tan', 4, .56)
    for y in range(9, 28):
        for x in range(7, 25):
            if ((x + y) % 6 == 0 or (x - y) % 6 == 0) and (x, y) in poly(*BODY): a.tint({(x, y)}, -.17)
    a.put(box(15, 7, 2, 21), 'brown', 1, .45); a.dots('bone', .85, (15, 10), (16, 10), (15, 15), (16, 15), (15, 20), (16, 20), (15, 25), (16, 25))
    return a.put(line(2, (12, 3.5), (14, 6.5), (18, 6.5), (20, 3.5)), 'linen', 1, .7)
def leathervest():
    a = Art(); a.put(poly((9, 3), (12, 3), (16, 13), (20, 3), (23, 3), (26, 8), (25, 13), (25.5, 28), (6.5, 28), (7, 13), (6, 8)), 'brown', 4, .52)
    lap = poly((9.5, 3), (12, 3), (16, 13.5), (14.5, 15.5)); a.put(lap, 'tan', 1, .6).put(flip(lap), 'tan', 1, .52)
    a.dots('brown', .05, *[(16, y) for y in range(15, 28)]).put(box(6, 20, 20, 3), 'jet', 1, .5).put(box(14, 19, 5, 5), 'brass', 1, .65); a.dots('jet', .3, (16, 21), (16, 20), (16, 22))
    a.put(box(8, 24, 5, 3) | box(20, 24, 4, 3), 'brown', 1, .64)
    return a.dots('tan', .75, *[(x, y) for x in (9, 22) for y in (11, 13, 15, 17)])
def chainmail():
    a = Art(); s = poly((8, 3), (3, 7), (1.5, 18), (7, 19), (8, 12)); a.put(s, 'steel', 2, .45).put(flip(s), 'steel', 2, .37).put(poly(*BODY), 'steel', 5, .52)
    for q in list(a.px):
        x, y = q; k = (x + (y // 2) * 2) % 4
        a.tint({q}, .17 if k == 0 and y % 2 == 0 else -.2 if k == 2 or y % 2 else 0)
    a.put(line(2.4, (11.5, 3.5), (14, 7), (18, 7), (20.5, 3.5)), 'brass', 1, .6).put(box(7, 20, 18, 2), 'brown', 1, .5).dots('brass', .85, (15, 20), (16, 20), (15, 21), (16, 21))
    return a.cut({(x, 27) for x in range(7, 26, 4)} | {(x + 1, 27) for x in range(7, 24, 4)})
def plate(metal, trim):
    a = Art(); a.put(poly((9, 21), (23, 21), (25.5, 29), (6.5, 29)), metal, 2, .45)
    for x in (12, 16, 20): a.tint(line(1, (x, 22), (x + (x - 16) * .4, 29)), -.28)
    a.put(poly((9, 4), (12, 4), (14, 7), (18, 7), (20, 4), (23, 4), (25, 10), (24, 19), (21, 23), (11, 23), (8, 19), (7, 10)), metal, 5, .58)
    a.put(box(8, 21, 16, 2), trim, 1, .55); return a
def pads(a, metal, spike=0):
    p = poly((10, 3), (4, 4 - spike), (1.5, 9), (3, 14), (8.5, 12)); return a.put(p, metal, 3, .62).put(flip(p), metal, 3, .54)
def ironplate():
    a = pads(plate('iron', 'brown'), 'iron'); a.tint(line(1, (16, 8), (16, 20)), -.25).tint(line(1, (15, 8), (15, 20)), .18)
    a.dots('brass', .85, (15, 21), (16, 21), (15, 22), (16, 22), (10, 9), (21, 9)).dots('iron', .98, (4, 11), (27, 11)); return a.dots('rust', .55, (11, 17), (12, 18), (21, 26), (22, 26))
def umbriteplate():
    a = pads(plate('umbrite', 'gold'), 'umbrite', 3)
    a.put(line(1.4, (12, 5), (14, 8), (18, 8), (20, 5)), 'gold', 1, .7).dots('gold', .75, (3, 13), (4, 13), (5, 12), (6, 12), (7, 11), (28, 13), (27, 13), (26, 12), (25, 12), (24, 11))
    a.put(line(1.2, (9, 11), (13, 14)) | line(1.2, (23, 11), (19, 14)) | line(1.2, (11, 19), (14, 17)) | line(1.2, (21, 19), (18, 17)), 'gold', 1, .65)
    return a.gem(poly((16, 9.5), (19.5, 14.5), (16, 20), (12.5, 14.5)), 'rune', (15, 13))

# ---- Gloves: a left hand, back to you ----
def hand(mat, tips=0):
    a = Art(); a.put(line(4.4, (23, 18.5), (27.2, 12.5)), mat, 2, .46)
    for x, top in ((8.6, 7), (12.9, 4), (17.2, 4.4), (21.3, 7)): a.put(line(4, (x, top + (3 if tips else 0)), (x, 15)), mat, 2, .56)
    if tips: 
        for x, top in ((8.6, 7), (12.9, 4), (17.2, 4.4), (21.3, 7)): a.put(line(3.2, (x, top - .4), (x, top + 1)), 'pink', 1, .62); a.put(line(4, (x, top + 2.6), (x, top + 5)), mat, 1, .6)
    return a.put(poly((6.5, 12), (23.5, 12), (25, 19), (22, 24), (9, 24), (6.5, 18)), mat, 4, .56)
def workgloves():
    a = hand('canvas'); a.put(box(8, 23, 15, 6), 'red', 1, .55); a.dots('red', .85, *[(x, y) for x in range(9, 23, 3) for y in (24, 25, 26, 27)])
    a.put(poly((11, 14), (20, 14), (19.5, 19.5), (11.5, 19.5)), 'tan', 1, .56); return a.dots('brown', .4, (12, 15), (14, 15), (16, 15), (18, 15), (12, 18), (14, 18), (16, 18), (18, 18))
def grippers():
    a = hand('brown', 1); a.put(box(8, 23, 15, 6), 'brown', 1, .45).put(box(7, 24, 17, 2), 'tan', 1, .6).put(box(18, 23, 4, 4), 'brass', 1, .7); a.dots('jet', .3, (19, 24), (20, 24))
    for x in (9, 13, 17, 21): a.dots('jet', .12, (x - 1, 14), (x, 14)).dots('tan', .8, (x - 1, 13), (x, 13))
    return a.dots('tan', .7, (11, 18), (13, 20), (15, 18), (17, 20), (19, 18))
def ironfists():
    a = hand('iron')
    for x, top in ((8, 7), (12, 4), (16, 4), (20, 7)): a.dots('iron', .1, *[(x + i, y) for i in (0, 1) for y in (top + 3, top + 6)])
    a.put(poly((8, 22), (23, 22), (26, 30), (5, 30)), 'iron', 3, .6).put(box(8, 21, 15, 2), 'brass', 1, .6)
    for x in (8, 12, 17, 21): a.put(poly((x - 1, 14), (x + 2, 14), (x + .5, 10)), 'steel', 1, .85, .1)
    a.tint(line(1, (9, 18), (22, 18)), -.3); return a.dots('iron', 1, (10, 16), (20, 16), (8, 28), (23, 28))
def deftgloves():
    a = hand('teal'); a.put(poly((8, 22), (23, 22), (24, 30), (19, 28.5), (15.5, 30.5), (12, 28.5), (7, 30)), 'teal', 2, .5)
    a.dots('silver', .85, *[(x, 23) for x in range(8, 23)]).dots('silver', .45, *[(x, 24) for x in range(8, 23, 2)])
    for x, top in ((8, 7), (12, 4), (17, 4), (21, 7)): a.dots('silver', .75, *[(x, y) for y in range(top + 5, 15, 2)])
    return a.gem(poly((15.5, 14), (18.5, 17.5), (15.5, 21), (12.5, 17.5)), 'emerald', (14, 17))

# ---- Amulets: a cord or a chain, and what hangs from it ----
def hung(mat, chain=True, at=15):
    a = Art(); a.put(line(1.5, (4, 2), (6, 8), (11, at - 1.5), (16, at)) | line(1.5, (28, 2), (26, 8), (21, at - 1.5), (16, at)), mat, 1, .6)
    if chain:
        for x, y in list(a.px):
            if (x + y) % 3 == 0: a.tint({(x, y)}, -.4)
    return a
def shellcharm():
    a = hung('canvas', False, 14); a.put(ell(8, 12.4, 1.7), 'blue', 1, .7).put(ell(24, 12.4, 1.7), 'blue', 1, .7)
    a.put(poly((14, 14), (18, 14), (23, 18), (25, 23), (22, 28), (16, 30), (10, 28), (7, 23), (9, 18)), 'pink', 4, .72, .26)
    for x, y in ((9, 26), (13, 29), (16, 30), (19, 29), (23, 26)): a.tint(line(.9, (16, 15), (x, y)), -.25)
    return a.put(box(14, 13, 4, 3), 'pink', 1, .5)
def ambertooth():
    a = hung('brown', False, 12); a.put(poly((11, 11), (21, 11), (21.5, 15), (10.5, 15)), 'brass', 1, .6)
    a.put(poly((11, 15), (21.5, 15), (21.5, 20), (19, 26), (13, 30.5), (15, 24), (12, 20)), 'amber', 4, .64, .3)
    return a.dots('amber', 1, (13, 17), (13, 18), (14, 20)).dots('amber', .2, (17, 19), (18, 18), (17, 20)).dots('brass', .15, (13, 13), (16, 13), (19, 13))
def serpentfang():
    a = hung('jet', False, 11); a.put(ell(16, 13, 6, 4.4), 'green', 3, .55)
    for y in (11, 13): a.dots('green', .2, *[(x, y) for x in range(12, 21, 3)])
    a.dots('bolt', .9, (13, 12), (19, 12)).dots('jet', 0, (13, 13), (19, 13))
    for f in (poly((10, 15), (14.5, 16), (13.5, 24), (10.5, 28), (11, 21)), poly((22, 15), (17.5, 16), (18.5, 24), (21.5, 28), (21, 21))): a.put(f, 'bone', 2, .68)
    return a.dots('temper', .8, (10, 29), (10, 30), (21, 29), (21, 30), (11, 26), (20, 26))
def emberlocket():
    a = hung('gold', True, 12); a.put(ell(16, 13, 2.4), 'gold', 1, .6)
    heart = ell(12, 19, 5.2) | ell(20, 19, 5.2) | poly((7.4, 21), (24.6, 21), (16, 30.5)); a.put(heart, 'gold', 3, .56)
    a.put(ell(13, 19.5, 3) | ell(19, 19.5, 3) | poly((10.4, 21), (21.6, 21), (16, 27)), 'ruby', 3, .45, .3)
    return a.put(poly((16, 17), (18.5, 21), (17.5, 24.5), (14.5, 24.5), (13.5, 21)), 'ember', 2, .8, .2).dots('ember', 1, (15, 22), (16, 22), (16, 23)).dots('gold', 1, (9, 17), (10, 16))
def moonpendant():
    a = hung('silver', True, 12); a.put(ell(16, 21, 8.6) - ell(20.4, 19, 6.8), 'silver', 3, .68, .3)
    a.gem(poly((20.5, 14.5), (22, 18), (25, 19), (22, 20.4), (20.5, 24), (19, 20.4), (16, 19), (19, 18)), 'frost', (20, 18))
    return a.dots('silver', .4, (9, 20), (10, 24), (14, 27), (10, 22)).dots('frost', .8, (24, 27), (6, 15), (27, 14))

# ---- Off hands ----
def woodshield():
    a = Art(); disc = ell(16, 16, 13.4); a.put(disc, 'iron', 2, .55).put(ell(16, 16, 11.4), 'wood', 4, .54)
    for x in (9, 13, 18, 22): a.tint({(x, y) for y in range(5, 27)} & ell(16, 16, 11.4), -.3)
    for x, y in ((7, 12), (11, 20), (15, 7), (16, 25), (20, 22), (24, 14), (11, 9)): a.tint(box(x, y, 1, 3), -.16)
    a.put(ell(16, 16, 4.6), 'iron', 3, .6); return a.dots('iron', 1, (14, 14), (15, 13), (6, 8), (25, 8), (6, 23), (25, 23)).dots('iron', .1, (18, 18))
def ironshield():
    s = poly((5, 4), (11, 5), (16, 2.5), (21, 5), (27, 4), (28, 13), (25, 21), (16, 30.5), (7, 21), (4, 13)); a = Art(); a.put(s, 'brass', 2, .55)
    i = poly((7, 6.5), (11.5, 7), (16, 5), (20.5, 7), (25, 6.5), (25.8, 13), (23.2, 20), (16, 27.8), (8.8, 20), (6.2, 13)); a.put(i, 'iron', 4, .58)
    a.put({q for q in i if q[0] < 16 and q[1] < 15} | {q for q in i if q[0] >= 16 and q[1] >= 15}, 'blue', 2, .5, .3)
    return a.put(ell(16, 15, 3), 'brass', 2, .7)
def towershield():
    s = poly((6, 5), (10, 2), (22, 2), (26, 5), (26, 27), (22, 30.5), (10, 30.5), (6, 27)); a = Art(); a.put(s, 'deep', 3, .54)
    a.put(box(14, 3, 4, 27), 'steel', 1, .5).put(box(7, 8, 18, 3) | box(7, 21, 18, 3), 'steel', 1, .55)
    a.put(poly((16, 11), (20.5, 16), (16, 21), (11.5, 16)), 'steel', 3, .66).put(poly((16, 13.5), (18.4, 16), (16, 18.6), (13.6, 16)), 'red', 1, .6)
    return a.dots('steel', 1, (8, 9), (23, 9), (8, 22), (23, 22), (15, 4), (15, 27)).dots('deep', .1, (9, 14), (10, 15), (22, 17), (21, 18), (22, 18))
def book(cover, trim):
    a = Art(); a.put(poly((7, 4), (24, 4), (27, 7), (27, 29), (10, 29), (7, 26)), cover, 1, .35).put(poly((9, 25), (25, 25), (26.4, 28), (10.6, 28)), 'linen', 1, .8, .1)
    a.dots('linen', .45, *[(x, 26) for x in range(11, 26)]).put(box(24, 6, 2, 21), 'linen', 1, .7, .1); a.put(poly((5, 3), (23.5, 3), (23.5, 25), (5, 25)), cover, 2, .55)
    a.put(box(5, 3, 3, 22), cover, 1, .4); a.put(box(5, 6, 3, 2) | box(5, 20, 3, 2), trim, 1, .65)
    return a
def fieldguide():
    a = book('green', 'tan'); a.put(box(10, 6, 11, 12), 'canvas', 1, .75, .1).put(poly((15, 15), (11.5, 12), (12, 8.5), (16, 9), (19.5, 7.5), (19.5, 12)), 'moss', 1, .5)
    a.dots('green', .1, (15, 11), (15, 12), (15, 13), (15, 14), (15, 15), (15, 16), (14, 11), (17, 10), (13, 10)).dots('canvas', .85, *[(x, 21) for x in range(11, 20)], *[(x, 23) for x in range(13, 18)])
    return a.put(box(19, 24, 2, 6), 'red', 1, .6)
def scholarstome():
    a = book('plum', 'gold')
    for x, y, i, j in ((9, 4, 1, 1), (22, 4, -1, 1), (9, 23, 1, -1), (22, 23, -1, -1)): a.dots('gold', .8, (x, y), (x + i, y), (x + 2 * i, y), (x, y + j), (x, y + 2 * j)).dots('gold', .5, (x + i, y + j))
    a.put(ell(15.8, 14, 5.6), 'gold', 1, .6).put(ell(15.8, 14, 4), 'blue', 2, .3, .2); a.dots('bolt', .95, (15, 11), (15, 12), (15, 13), (15, 14), (15, 15), (15, 16), (13, 14), (14, 14), (16, 14), (17, 14))
    return a.put(box(21, 12, 6, 4), 'gold', 1, .62).dots('gold', .1, (24, 14))
def venomgland():
    a = Art(); a.put(line(3.4, (17, 10), (15, 6), (19, 3), (24, 3.5)), 'pink', 1, .52).dots('pink', .15, (24, 3), (25, 3), (24, 4))
    a.put(ell(21.5, 19.5, 7.6, 8.4), 'green', 5, .5, .42).put(ell(12, 18.5, 9.2, 10), 'green', 6, .58, .42)   # two lobes, veined
    for l in (((15, 9.5), (11, 13), (6, 15)), ((11, 13), (12, 19), (8, 24)), ((12, 19), (16, 23)), ((22, 13), (24, 18), (22, 24)), ((24, 18), (28, 20))): a.put(line(1, *l), 'plum', 1, .55, .1, shadow=0)
    a.dots('temper', .97, (8, 11), (9, 10), (7, 12), (10, 10), (20, 14)).dots('temper', .8, (15, 17), (16, 19), (10, 22), (13, 25), (20, 20), (25, 22))
    return a.put(ell(17, 29, 1.7, 2.2), 'temper', 1, .75).dots('temper', .7, (23, 30), (24, 30))
def embercore():
    a = Art(); core = ell(16, 17, 11.6, 11.4); a.put(core, 'jet', 5, .42, .45)
    for l in (((16, 7), (14, 12), (17, 16), (14, 21), (16, 27)), ((14, 12), (9, 13), (6, 17)), ((17, 16), (22, 14), (26, 16)), ((14, 21), (9, 22)), ((15.5, 19), (21, 21), (23, 24))): a.put(line(2, *l) & core, 'ember', 1, .75, .1, shadow=0)
    a.put(ell(16, 16.5, 3.4), 'ember', 3, .85, .2).dots('ember', 1, (15, 15), (16, 15), (15, 16), (16, 16), (16, 17))
    a.put(poly((13, 6.5), (14, 2), (16, 4), (18, 1), (20, 6.5)), 'ember', 2, .65); return a.dots('ember', .7, (6, 5), (25, 4), (28, 9), (4, 10))
def frostshard():
    a = Art()
    for p, k in ((((8, 27), (3, 15), (6, 12), (13, 25)), .45), (((24, 27), (29, 12), (25, 9), (18, 25)), .5), (((10, 27), (9, 10), (15, 1.5), (21, 8), (21, 27)), .62)): a.put(poly(*p), 'frost', 3, k, .3)
    a.put(poly((15, 2.5), (21, 8), (21, 27), (16, 27)), 'frost', 2, .42, .2, shadow=0); a.dots('frost', 1, (11, 11), (11, 12), (11, 13), (12, 9), (13, 7), (11, 18), (26, 13), (5, 15)).tint(line(1, (12, 24), (15, 17)), .2)
    return a.put(ell(9, 27.5, 5, 2.6) | ell(20, 28, 7, 2.6), 'linen', 2, .85, .2)
def stormglass():
    a = Art(); a.put(ell(16, 14, 11), 'slate', 6, .4, .35)
    a.put(ell(12, 9, 4, 2.6) | ell(18, 8.6, 5, 3) | ell(21, 10.4, 3.6, 2.2) | ell(14, 10.6, 5, 2), 'deep', 2, .75, .25, shadow=.1)
    a.put(poly((17, 11), (12, 17), (15, 17), (12.5, 23.5), (20, 15.5), (16.6, 15.5), (20, 11)), 'bolt', 1, .88, .12, shadow=0).dots('slate', 1, (9, 8), (8, 9), (8, 10), (8, 11)).dots('slate', .75, (24, 18), (23, 19), (22, 20))
    a.put(poly((9, 23), (23, 23), (25, 27), (26, 30), (6, 30), (7, 27)), 'brass', 2, .55); return a.dots('brass', .1, *[(x, 27) for x in range(8, 24)]).dots('bolt', .8, (15, 25), (16, 25))
def parryingdirk():
    a = Art(); a.put(line(3.6, (12, 20), (28.5, 3.5)), 'steel', 2, .62, .35); a.cut({(29, 1), (30, 2)}).dots('steel', .2, *[(12 + i, 19 - i) for i in range(1, 14)])
    a.put(line(2.4, (4.5, 13), (8, 14), (17.5, 23.5), (18.5, 27)), 'brass', 1, .6).put(ell(4.5, 12.6, 2), 'brass', 1, .7).put(ell(19, 27.5, 2), 'brass', 1, .6)
    a.put(line(3.4, (10.5, 21.5), (5.5, 26.5)), 'red', 1, .5); a.dots('red', .15, (9, 22), (8, 23), (7, 24), (6, 25)); a.put(ell(4.5, 27.5, 2.6), 'brass', 2, .65)
    return a.gem(ell(12.4, 19.6, 1.9), 'ruby', (12, 18))

def order():
    src = open('src/data/sprites.js', encoding='utf8').read(); m = re.search(r'export const GEAR_SHEET = \{(.*?)\};', src, re.S).group(1)
    return re.findall(r"'(\w+)'", re.search(r'order: \[(.*?)\]', m, re.S).group(1))
def build(preview=None, only=None):
    names = only.split(',') if only else order()
    img = Image.new('RGBA', (SIZE * PER, SIZE * -(-len(names) // PER)))
    for n, name in enumerate(names):
        for (x, y), c in globals()[name]().done().items(): img.putpixel((n % PER * SIZE + x, n // PER * SIZE + y), c)
    if not only: save_sheet(img, 'assets/sprites/gear.png')
    if preview:
        bg = Image.new('RGBA', img.size, (34, 25, 18, 255)); bg.alpha_composite(img); k = 5; bg.resize((img.width * k, img.height * k), Image.NEAREST).save(preview)
if __name__ == '__main__': build(*sys.argv[1:3])
