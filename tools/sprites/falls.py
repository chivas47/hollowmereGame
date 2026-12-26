# Draws the first pictures of the falls (roadmap 304c): python3 tools/sprites/falls.py [rock water]
# From then on they are paintings: paint over them, keep their size, run build_art.py. This script keeps one you have
# painted since. What each picture holds: art/README.md, "The falls"; where it goes: src/data/falls.js.
#   falls-rock.png    160 x 96 a cell: a row for each rock (crag, bank), a column for each season. The water shows through
#                     the gap in its middle (x 64 to 96), so whatever is painted in the gap stands in front of the water.
#   falls-water.png   32 x 64 a cell: falling water, running on from its foot to its top without a seam. Columns: the body,
#                     the threads (faster, over it); then the same two in winter. Under them the foam, 48 x 16, four frames
#                     and four in winter.
import math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carve import Cell, ramp, mix, hexc, disc, rows
from artsrc import save_sheet
from farm_rooms import noise, smooth

OUT = 'assets/sprites'
W, H, G0, G1 = 160, 96, 64, 96
SEASONS = ('spring', 'summer', 'autumn', 'winter')
INK = hexc('#1c1a20')
# light to dark, one more step than carve's ramps
CRAG = ramp('#d3cdbf', '#aeaaa0', '#8b8a86', '#696b6d', '#4c4f56', '#34363f')
BANK = ramp('#c0bd9c', '#9a9a7e', '#777b68', '#585f55', '#3f4744', '#2b3134')
WET = hexc('#22405a')
SNOW = ramp('#ffffff', '#e8f1f8', '#c6d8e8', '#9db7d0')
TURF = {'spring': ramp('#a3cb64', '#83b04e', '#618a3a', '#446a30'), 'summer': ramp('#94bf50', '#6fa044', '#4f7f36', '#385f2c'),
        'autumn': ramp('#c9b052', '#a58f40', '#7f7034', '#5a5028'), 'winter': SNOW}
FERN = {'spring': ramp('#a8d468', '#74a848', '#4a7c38', '#2f5630'), 'summer': ramp('#8cc458', '#5c9444', '#3c6e36', '#28502c'),
        'autumn': ramp('#e8a04c', '#c0702e', '#8c4a22', '#5c301c'), 'winter': ramp('#a89878', '#7c6c54', '#584c3e', '#3c342e')}
HEATH = {'spring': ramp('#8fae62', '#64854a', '#46653a', '#304a2e'), 'summer': ramp('#dca0dc', '#b06cb8', '#6a7a48', '#42583a'),
         'autumn': ramp('#c87ca4', '#96567c', '#6a5a3c', '#483c2c'), 'winter': ramp('#a08c7c', '#74645c', '#544844', '#3a3234')}

def tone(pal, v): return pal[max(0, min(len(pal) - 1, round(v)))]

def stones(mask, seed, wide, high, bias=0):
    """a tone for each pixel of mask, broken into blocks taller than they are wide: each a plane of its own, lit from the top left,
    a bright edge above and to the left, a crack below and to the right."""
    pts = []
    for j in range(-1, H // high + 2):
        for i in range(-1, W // wide + 2):
            pts.append((i * wide + noise(i, j, seed) * wide * .9 + (j % 2) * wide / 2, j * high + noise(i, j, seed + 1) * high * .9, noise(i, j, seed + 2)))
    def own(x, y):
        x += (smooth(x / 5, y / 5, seed + 5) - .5) * 5; y += (smooth(x / 6, y / 4, seed + 6) - .5) * 5
        return min(range(len(pts)), key=lambda k: abs(x - pts[k][0]) / wide + abs(y - pts[k][1]) / high * 1.0)
    who = {q: own(*q) for q in mask}
    out = {}
    for (x, y), k in who.items():
        px, py, lit = pts[k]
        v = 1.5 + lit * 1.7 + bias + (x - px) / wide * .9 + (y - py) / high * .9
        up, left, dn, rt = (who.get(q, k) for q in ((x, y - 1), (x - 1, y), (x, y + 1), (x + 1, y)))
        if up != k: v -= 1.1
        elif left != k: v -= .7
        if dn != k: v += 1.7
        elif rt != k: v += 1.2
        v += (noise(x, y, seed + 3) > .93) * .8 - (noise(x, y, seed + 4) > .95) * .7
        out[x, y] = v
    return out

def rock(c, mask, pal, seed, wide=13, high=17, bias=0, shade=None):
    for (x, y), v in stones(mask, seed, wide, high, bias).items(): c.put(x, y, tone(pal, v + (shade(x, y) if shade else 0)))

def boulder(c, cx, cy, rx, ry, pal, seed, wet=True):
    m = {(x, y) for x in range(int(cx - rx) - 1, int(cx + rx) + 2) for y in range(int(cy - ry) - 1, int(cy + ry) + 2)
         if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + (smooth(x / 3, y / 3, seed) - .5) * .5}
    m = {q for q in m if q[1] < cy + ry * .75}
    lo = max(y for _, y in m)
    for (x, y) in m:
        v = 1.6 + ((x - cx) / rx * .9 + (y - cy) / ry * 1.5) + (smooth(x / 3, y / 2.5, seed + 1) - .5) * 1.5
        if (x, y - 1) not in m: v = min(v, .8)
        if (x + 1, y) not in m or y == lo: v = max(v, 4)
        col = tone(pal, v)
        if wet and y > lo - 4: col = mix(col, WET, .45)
        c.put(x, y, col)
    for (x, y) in m:
        for q in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if q not in m and q in c.px and q[1] < lo: c.px[q] = mix(c.px[q], INK, .55)
    return m

def cover(c, mask, pal, seed, deep=3, hang=.35):
    """turf or snow on every upper edge of mask, hanging over it here and there"""
    tops = sorted(q for q in mask if (q[0], q[1] - 1) not in mask)
    for x, y in tops:
        d = deep + round((smooth(x / 4, y / 9, seed) - .5) * 3) + (2 if noise(x, y, seed + 1) < hang else 0)
        for k in range(-1, d):
            if k < 0 or (x, y + k) in c.px: c.put(x, y + k, pal[min(3, 0 if k < 0 and noise(x, y, seed + 2) > .4 else 1 if k < max(1, d - 2) else 2 if k < d - 1 else 3)])

def tuft(c, x, y, pal, n=5, high=6, spread=4, seed=1):   # blades from one root
    for k in range(n):
        a = (k - (n - 1) / 2) / max(1, (n - 1) / 2); h = high * (1 - .35 * abs(a)) * (.8 + .4 * noise(k, seed, 9))
        for t in range(int(h) + 1): c.put(round(x + a * spread * (t / h) ** 1.5), round(y - t), pal[0 if t > h * .7 else 1 if (k + seed) % 2 else 2])
def fern(c, x, y, pal, seed=1, long_=9):   # fronds arching out of one crown
    for k, a in enumerate((-1, -.55, .1, .6, 1)):
        n = int(long_ * (.8 + .3 * noise(k, seed, 5)))
        for t in range(n):
            u = t / n; px, py = x + a * long_ * u, y - 6.5 * math.sin(u * 2.3) * (1.15 - abs(a) * .35)
            c.put(round(px), round(py), pal[1])
            if t % 2 and t < n - 1: c.put(round(px), round(py) + 1, pal[2]); c.put(round(px), round(py) - 1, pal[0])
def heather(c, x, y, pal, seed=1, r=6):
    for (i, j) in sorted(disc(x, y, r), key=lambda q: q[1]):
        if j > y + 2 or (j - y) * 1.6 < -r + 1: continue
        v = (j - y) / r * 1.4 + 1.6 + (noise(i, j, seed) - .5) * 1.8; c.put(i, j, tone(pal, v))
def icicles(c, xs, y, seed):
    for x in xs:
        n = 3 + int(noise(x, y, seed) * 9)
        for k in range(n): c.put(x, y + k, SNOW[0 if k < 2 else 1 if k < n - 2 else 2])
        if n > 7: [c.put(x + 1, y + k, SNOW[2]) for k in range(n - 4)]

def gapshade(c, mask, foot):   # the gap's own sides: the rock's shadow over the water's edges and under its lip
    for y in range(0, foot):
        for d, a in ((0, 150), (1, 95), (2, 50)):
            for x in (G0 + d, G1 - 1 - d):
                if (x, y) not in c.px: c.px[x, y] = (18, 34, 56, a)

def finish(c, foot):
    """dark round the whole, and dark ground under its foot"""
    solid = {q for q, col in c.px.items() if len(col) == 3}
    for (x, y) in list(solid):
        for q in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if q not in solid and not (G0 <= q[0] < G1 and q[1] < foot) and 0 <= q[0] < W and 0 <= q[1] < H: c.px[q] = mix(INK, c.px[x, y][:3], .22)

def crag(season):
    """Cragmoor: a grey crag in steps, heather on its ledges; its foot at y 44 to 52, the water's at 50"""
    c = Cell(W, H, 5); snow = season == 'winter'
    side = lambda y: 15 + (4 if y > 14 else 0) + (6 if y > 27 else 0) + round((smooth(y / 6, 3, 21) - .5) * 6)
    foot = lambda x: 47 + round((smooth(x / 9, 2, 22) - .5) * 9) - (5 if x < 32 or x > 127 else 0)
    back = {(x, y) for y in range(0, 56) for x in range(side(y), W - side(y) + round((smooth(y / 5, 8, 23) - .5) * 7)) if y < foot(x) and not (G0 <= x < G1)}
    rock(c, back, CRAG, 30, 15, 21, .55, lambda x, y: (.7 if y > foot(x) - 6 else 0) + (.7 if G0 - 5 <= x < G1 + 5 else 0))
    steps = []   # nearer steps, each standing before the last, lit on top
    for n, (x0, x1, top, low, lean) in enumerate(((22, 47, 17, 50, 2), (113, 139, 14, 49, -2), (44, 63, 9, 52, 1), (97, 115, 11, 53, -1), (31, 51, 33, 54, 1), (106, 127, 31, 54, 0))):
        m = {(x, y) for y in range(top - 2, low + 3) for x in range(x0, x1 + 1)
             if y >= top + round((smooth(x / 5, n, 24) - .5) * 6 + abs(x - (x0 + x1) / 2) * .14) and y < low + round((smooth(x / 4, n, 25) - .5) * 5)
             and x0 + round((smooth(y / 4, n, 26) - .5) * 5) <= x <= x1 + round((smooth(y / 4, n, 27) - .5) * 5) and not (G0 <= x < G1)}
        for (x, y) in m:
            for q in ((x - 1, y), (x + 1, y), (x, y - 1), (x + 2, y)):
                if q not in m and q in c.px: c.px[q] = mix(c.px[q], INK, .6 if q != (x + 2, y) else .3)
        rock(c, m, CRAG, 40 + n * 7, 11, 14, -.35 + (.2 if n < 2 else 0), lambda x, y, low=low: .9 if y > low - 4 else 0)
        steps.append(m)
    for x0, y0, w, h, n in ((G0 - 1, 24, 7, 12, 1), (G1 - 6, 13, 7, 9, 2)):   # two teeth that split the water
        m = {(x, y) for y in range(y0, y0 + h) for x in range(x0, x0 + w) if (y - y0) > abs(x - (x0 if n == 1 else x0 + w)) * .55 - .5 and (y - y0) < h - abs(x - (x0 if n == 1 else x0 + w)) * .9}
        rock(c, m, CRAG, 90 + n, 6, 7, .3)
        for (x, y) in m:
            if (x, y - 1) not in m and G0 <= x < G1: c.put(x, y - 1, hexc('#eaf6fc')); c.put(x, y, hexc('#b4dcf0'))
    for i, (x, y, rx, ry) in enumerate(((56, 52, 8, 6.5), (104, 53, 9, 6.6), (43, 54, 6, 4.6), (117, 55, 6, 4.4), (66, 55, 5, 4), (95, 56, 4.4, 3.6), (28, 50, 5, 4))): boulder(c, x, y, rx, ry, CRAG, 60 + i, wet=i != 6)
    if snow:
        for i, m in enumerate(steps): cover(c, m, SNOW, 70 + i, 3, .3)
        cover(c, {q for q in c.px if q[1] < 6}, SNOW, 69, 4, .3)
        icicles(c, (62, 60, 57, 98, 100, 103, 106, 50, 46, 112), 21, 7); icicles(c, (G0, G0 + 2, G0 + 5, G1 - 1, G1 - 3, G1 - 4, G1 - 7), 1, 9); icicles(c, (G0 + 1, G0 + 3, G0 + 4, G1 - 2, G1 - 5), 35, 11)
    else:
        for i, m in enumerate(steps): cover(c, {q for q in m if (q[0] + i * 5) % 17 < 12}, TURF[season], 70 + i, 2, .25)
        cover(c, {q for q in c.px if q[1] < 5}, TURF[season], 69, 3, .3)
    for i, (x, y, r) in enumerate(((29, 19, 6), (40, 17, 4), (122, 15, 6), (134, 17, 4), (37, 35, 5), (120, 33, 5), (50, 10, 4), (108, 12, 4))): heather(c, x, y, HEATH[season], 80 + i, r)
    if snow:
        for i, (x, y) in enumerate(((29, 16), (122, 12), (37, 32), (120, 30))): c.rect(x - 3, y, 6, 1, SNOW[0]); c.rect(x - 2, y + 1, 5, 1, SNOW[1])
    for i, (x, y) in enumerate(((24, 48), (35, 55), (132, 48), (125, 56), (47, 33), (103, 31), (18, 13), (142, 13))): tuft(c, x, y, FERN['winter'] if snow else TURF[season], 5, 6, 4, i)
    gapshade(c, None, 50); finish(c, 50); return c

def bank(season):
    """the grove: an old bank under the trees, green with moss, narrowing as it comes down; the water's foot at y 64"""
    c = Cell(W, H, 6); snow = season == 'winter'; MOSSY = ramp('#a4c266', '#7a9c48', '#587838', '#3e572c') if not snow else ramp('#8a9c70', '#6a7c58', '#4e5e46', '#38443a')
    half = lambda y: 61 - (0 if y < 16 else 9 if y < 32 else 25 if y < 48 else 30) + round((smooth(y / 5, 1, 31) - .5) * 6)
    m = {(x, y) for y in range(0, 68) for x in range(W) if not (G0 <= x < G1) and abs(x - 79.5) < half(y) + (smooth(y / 4, 4 if x < 80 else 9, 32) - .5) * 5
         and y < 65 + round((smooth(x / 4, 7, 33) - .5) * 5)}
    rock(c, m, BANK, 120, 14, 12, .5, lambda x, y: (.8 if G0 - 4 <= x < G1 + 4 else 0))
    steps = []
    for n, (x0, x1, top, low) in enumerate(((21, 45, 12, 33), (115, 140, 10, 32), (39, 63, 20, 50), (97, 121, 22, 49), (46, 64, 38, 66), (96, 113, 40, 67))):
        q = {(x, y) for y in range(top - 2, low + 3) for x in range(x0, x1 + 1)
             if y >= top + round((smooth(x / 5, n, 34) - .5) * 5 + ((x - (x0 + x1) / 2) / 9) ** 2) and y < low - round(((x - (x0 + x1) / 2) / 8) ** 2) + round((smooth(x / 4, n, 35) - .5) * 4) and not (G0 <= x < G1)}
        for (x, y) in q:
            for o in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1), (x + 2, y)):
                if o not in q and o in c.px: c.px[o] = mix(c.px[o], INK, .6)
        rock(c, q, BANK, 130 + n * 5, 12, 11, -.2, lambda x, y, low=low: .8 if y > low - 4 else 0); steps.append(q)
    for i, q in enumerate(steps):   # moss over the shoulders, running down the damp side
        for (x, y) in q:
            near = min(abs(x - G0), abs(x - G1 + 1)); up = next((k for k in range(1, 14) if (x, y - k) not in q), 14)
            v = smooth(x / 5, y / 4, 140 + i) + (.36 if up < 5 else .1 if up < 9 else -.12) + max(0, 14 - near) * .018
            if v > .74: c.put(x, y, tone(MOSSY, (0 if up < 2 else 1) + (noise(x, y, 141) > .6) + (v < .8)))
    if snow:
        for i, q in enumerate(steps): cover(c, q, SNOW, 150 + i, 3, .3)
        cover(c, {q for q in c.px if q[1] < 6}, SNOW, 149, 4, .3)
        icicles(c, (G0, G0 + 1, G0 + 3, G0 + 6, G1 - 1, G1 - 2, G1 - 5, 60, 56, 101, 105, 108), 2, 13); icicles(c, (50, 53, 58, 99, 104, 110, 42, 118), 32, 17)
    else: cover(c, {q for q in c.px if q[1] < 6}, TURF[season], 149, 4, .35)
    for x0, y0, w, h, n in ((G1 - 8, 33, 9, 11, 1), (G0 - 1, 14, 6, 9, 2)):
        a = x0 + w if n == 1 else x0; q = {(x, y) for y in range(y0, y0 + h) for x in range(x0, x0 + w) if (y - y0) > abs(x - a) * .5 - .5 and (y - y0) < h - abs(x - a) * .8}
        rock(c, q, BANK, 160 + n, 6, 7, .3)
        for (x, y) in q:
            if (x, y - 1) not in q and G0 <= x < G1: c.put(x, y - 1, hexc('#eaf6fc')); c.put(x, y, hexc('#b4dcf0'))
    for i, (x, y, rx, ry) in enumerate(((56, 66, 8, 6), (104, 67, 8.4, 6), (66, 69, 5, 4), (95, 70, 4.6, 3.6), (46, 65, 5, 4), (114, 66, 5, 4))):
        b = boulder(c, x, y, rx, ry, BANK, 170 + i)
        for (a, d) in b:
            if (a, d - 2) not in b and noise(a, d, 171) < .8: c.put(a, d, SNOW[1] if snow else MOSSY[1 if (a, d - 1) in b else 0])
    for i, (x, y, n) in enumerate(((27, 15, 9), (41, 24, 8), (131, 13, 9), (118, 27, 8), (49, 43, 8), (111, 45, 8), (36, 35, 7), (125, 34, 7))): fern(c, x, y, FERN[season], 180 + i, n)
    for i, (x, y) in enumerate(((52, 4), (57, 22), (102, 6), (108, 24), (32, 6), (126, 5))):   # ivy hanging
        for k in range(9 + int(noise(i, 1, 190) * 9)):
            a = x + round(math.sin(k / 3 + i) * 1.4)
            if (a, y + k) in c.px: c.put(a, y + k, MOSSY[3 if k % 3 == 0 else 1]); k % 2 and c.put(a + (1 if k % 4 == 1 else -1), y + k, MOSSY[0 if k % 4 == 1 else 2])
    gapshade(c, None, 64); finish(c, 64); return c

def image(cells, w, h, cols):
    img = Image.new('RGBA', (w * cols, h * -(-len(cells) // cols)), (0, 0, 0, 0))
    for n, c in enumerate(cells):
        for (x, y), q in c.px.items(): img.putpixel((n % cols * w + x, n // cols * h + y), tuple(q) if len(q) == 4 else tuple(q) + (255,))
    return img
def rocks(): return image([f(s) for f in (crag, bank) for s in SEASONS], W, H, 4)

BLUE = ramp('#eaf6fc', '#b4dcf0', '#83bfe0', '#5fa3cf', '#4a8bbb', '#3a73a4')
COLD = ramp('#ffffff', '#e2eff8', '#c2d9ea', '#a4c3da', '#88acc8', '#7096b4')
def water():
    img = Image.new('RGBA', (32 * 4, 64 + 32), (0, 0, 0, 0))
    wrap = lambda a, b, s, hi: smooth(a, b, s) * (1 - b / hi) + smooth(a, b - hi + 40, s) * (b / hi)   # joins its foot to its top
    for k, pal in enumerate((BLUE, COLD)):
        for y in range(64):
            for x in range(32):
                e = abs(x - 15.5) / 15.5
                v = 3.1 + (smooth(x / 2.6, 0, 200) - .5) * 2.2 + (wrap(x / 1.9, y / 13, 201, 64 / 13) - .5) * 1.9 + e ** 3 * .9
                img.putpixel((k * 64 + x, y), tone(pal, max(2, v)) + (255,))
        for n in range(26):   # threads, each its own length, thin at both ends
            x, y, long_ = int(noise(n, 1, 210) * 31), int(noise(n, 2, 210) * 64), 9 + int(noise(n, 3, 210) * 17)
            for t in range(long_):
                p = (k * 64 + 32 + x, (y + t) % 64); img.putpixel(p, pal[0 if .25 < t / long_ < .85 else 1] + (255 if 2 < t < long_ - 2 else 150,))
                if n % 3 == 0 and 3 < t < long_ - 3 and x < 31: img.putpixel((p[0] + 1, p[1]), pal[1] + (190,))
        for f in range(4):   # foam: what boils up where it lands, and the rings that leave it
            X, Y = (f % 2) * 48, 0
            cell = Image.new('RGBA', (48, 16), (0, 0, 0, 0))
            for i in range(17):
                cx = 7.5 + i * 2.05; q = math.sin(i * 2.6 + f * math.pi / 2); r = 1.5 + 1.7 * q * q + (i % 3 == 0) * .7; cy = 7.5 + math.sin(i * 2.3) * 1.1 - r * .75
                for (a, b) in disc(cx, cy, r):
                    if 0 <= a < 48 and 0 <= b < 16: cell.putpixel((a, b), pal[0 if b < cy + .3 else 1] + (255,))
            for i in range(9):
                a, b = 4 + int(noise(i, f, 220) * 40), 8 + int(noise(i, f, 221) * 5)
                for d in range(3 + i % 3):
                    if a + d < 48 and not cell.getpixel((a + d, b))[3]: cell.putpixel((a + d, b), pal[1] + (170,))
            foam[k * 4 + f] = cell
    out = Image.new('RGBA', (48 * 4, 64 + 32), (0, 0, 0, 0)); out.paste(img.crop((0, 0, 128, 64)), (0, 0))
    for n, cell in foam.items(): out.paste(cell, (n % 4 * 48, 64 + n // 4 * 16))
    return out
foam = {}

if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or ['rock', 'water']
    for n in names: save_sheet({'rock': rocks, 'water': water}[n](), f'{OUT}/falls-{n}.png')
