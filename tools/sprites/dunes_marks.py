# Draws the first pictures of the Dunes' landmarks (roadmap 276): python3 tools/sprites/dunes_marks.py [gate ruins ribs sisters wagon]
# From then on they are paintings: paint over them, keep their size, run build_art.py. This script keeps one you have
# painted since. What each cell holds: art/README.md, "The Dunes' landmarks"; the layout: src/data/dunesLand.js MARKS.
import math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from guardians import paint
from guardians.paint import Canvas, ell, cap, tube, poly, curve, ramp, hx, noise, mix
from artsrc import save_sheet

OUT = 'assets/sprites'
STONE = ramp('#3b2a20', '#6b5038', '#8d6d48', '#ab8a5b', '#c8a973', '#e0c792', '#f5e5ba')
SAND = ramp('#cda470', '#d9b27c', '#e4c08a', '#ebca96', '#f1d5a3', '#f8e3b8')
BRONZE = ramp('#35200f', '#6a411d', '#98632a', '#c58a3a', '#e8b659', '#ffe7a4')
PATINA = ramp('#1f4440', '#33695f', '#549484', '#8cc4ac')
BONE = ramp('#4a3a2c', '#96825f', '#bfaa82', '#dccba3', '#f0e5c6', '#fffaf0')
WOOD = ramp('#33201a', '#5c3a22', '#835632', '#a87547', '#cb9a62')
CLOTH = ramp('#6d5a44', '#a99268', '#d3c093', '#ecdfb6', '#fbf4da')
DARK = hx('#140e14')

def canvas(w, h, line): paint.W, paint.H = w, h; return Canvas(line)
def onto(img, c, X, Y):
    for (x, y), v in c.px.items(): img.putpixel((X + x, Y + y), tuple(v[:3]) + (255,))
    return img
tone = lambda T, v: T[max(0, min(len(T) - 1, int(v)))]

def masonry(c, rows, seed, tall=7, long=13, T=STONE, lift=0):
    """courses of cut stone, each laid across the joints below. rows: {y: (x0, x1)}, the wall's own outline"""
    y1 = max(rows)
    for y, (x0, x1) in rows.items():
        j = (y1 - y) // tall; up = tall - 1 - (y1 - y) % tall                       # its course from the ground, px down its block
        for x in range(math.floor(x0), math.ceil(x1)):
            at = x + (long // 2 if j % 2 else 0) + int(noise(j, 0, seed) * 4); n = at // long; i = at % long
            v = 3.9 + (noise(n, j, seed + 1) - 0.5) * 1.7 + lift - (x - x0) / max(1, x1 - x0) * 0.7
            if up == 0: v += 1.1
            if up == tall - 1 or i == long - 1: v = 1.6
            elif i == 0: v += 0.5
            if noise(x, y, seed + 2) > 0.965: v -= 1.3
            if noise(n, j, seed + 3) > 0.8 and i + up > long - 1 + noise(x, y, seed) * 2: v = 2                   # a corner gone
            c.dot(x, y, tone(T, max(1, v)))
def drift(c, x0, x1, base, tall, seed):
    """sand blown against a foot, over everything: no outline, a lit crest"""
    for x in range(x0, x1):
        k = (x - x0) / max(1, x1 - x0 - 1); h = tall * math.sin(math.pi * k) ** 0.8 * (0.65 + 0.5 * math.sin(x * 0.21 + seed) ** 2)
        for y in range(round(base - h), base + 1):
            if 0 <= x < paint.W and 0 <= y < paint.H: c.px[(x, y)] = SAND[5] if y == round(base - h) else SAND[4] if y < base - h * 0.55 else SAND[3]
        for y in range(base + 1 - int(noise(x // 3, int(seed * 10), 71) * 3.4 + noise(x, int(seed * 10), 72) * 1.4), paint.H): c.px.pop((x, y), None)   # nothing shows under the sand, and its near edge strays
def crack(c, pts, col, only=None):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        n = max(1, int(max(abs(x1 - x0), abs(y1 - y0))))
        for i in range(n + 1):
            k = (round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n))
            if k in c.px: c.px[k] = col
            if (k[0] + 1, k[1]) in c.px and i % 3 == 0: c.px[(k[0] + 1, k[1])] = mix(c.px[(k[0] + 1, k[1])], (255, 250, 220), 0.25)

# ---- the Buried Gate: a pylon with a bronze door, a sun over it, a keeper either side, walls running down into the sand ----
GW, GH, GX, GY = 208, 128, 104, 122   # the cell; the middle of its door and the ground there
def keeper(c, x, side, headless):
    """a robed watcher cut from the wall, hands on a staff, sunk to the knees"""
    y = GY; s = side
    c.part([cap(x, y - 30, x, y, 9, 11)], STONE)                                    # the robe
    for a in (-6, -2, 3, 7): c.stroke([(x + a * 0.7, y - 25), (x + a, y - 1)], STONE[2 if a > 0 else 3])
    c.part([cap(x - 7, y - 35, x + 7, y - 35, 5)], STONE)                           # shoulders
    c.part([cap(x - 9, y - 33, x - 2 * 1, y - 23, 2.6), cap(x + 9, y - 33, x + 2, y - 23, 2.6)], STONE)
    c.part([cap(x, y - 46, x, y - 2, 1.3)], BRONZE); c.part([ell(x, y - 24, 3.4, 2.4)], STONE)
    if headless: c.part([poly((x - 4, y - 38), (x - 3, y - 44), (x + 1, y - 41), (x + 4, y - 43), (x + 5, y - 38))], STONE, flat=0.75); return
    c.part([ell(x, y - 46, 8, 9)], STONE, lift=-.12); c.part([poly((x - 8, y - 46), (x - 9, y - 33), (x - 4, y - 35), (x - 4, y - 46))], STONE, flat=0.62); c.part([poly((x + 4, y - 46), (x + 4, y - 35), (x + 9, y - 33), (x + 8, y - 46))], STONE, flat=0.35)
    c.part([ell(x, y - 45, 5, 6.5)], STONE, lift=.12)                                # the face in its headcloth
    for a in (-3, 1): c.stroke([(x + a, y - 46), (x + a + 1, y - 46)], STONE[0])
    c.stroke([(x, y - 45), (x, y - 43)], STONE[2]); c.stroke([(x - 1, y - 41), (x + 1, y - 41)], STONE[1])
    c.part([cap(x - 6, y - 52, x + 6, y - 52, 1.4)], BRONZE); c.part([ell(x, y - 54, 2.4, 2.4)], BRONZE)
def gate(open_):
    c = canvas(GW, GH, '#2b1c18'); y = GY
    for s, dead in ((-1, False), (1, True)):   # the wings, stepping down as they go, their tops broken
        lo, hi = (16, 72) if s < 0 else (136, 192); rows = {}
        steps = [(0, 47), (15, 41), (27, 30), (40, 21), (50, 13)] if s < 0 else [(0, 44), (11, 33), (25, 36), (37, 20), (48, 11)]
        def top(x):
            d = (hi - x) if s < 0 else (x - lo); h = [h for a, h in steps if d >= a][-1]
            return y - h + round(noise(x // 3, 1, 40 + s) * 2.4)
        for x in range(lo, hi):
            for yy in range(top(x), y + 1): rows.setdefault(yy, [x, x + 1]); rows[yy][0] = min(rows[yy][0], x); rows[yy][1] = max(rows[yy][1], x + 1)
        w = canvas(GW, GH, '#2b1c18'); masonry(w, rows, 11 + s, 8, 15, lift=-.35)
        for (x, yy), v in w.px.items():
            if yy >= top(x): c.px[(x, yy)] = STONE[6] if yy == top(x) else STONE[5] if yy == top(x) + 1 else v
        for n in range(4):   # a frieze of small suns, worn away toward the end
            X = (hi - 9 - n * 13) if s < 0 else (lo + 9 + n * 13)
            if n < 3 and (X, y - 27) in c.px and top(X) < y - 31: c.stroke([(X - 2, y - 27), (X + 2, y - 27)], STONE[1]); c.stroke([(X, y - 29), (X, y - 25)], STONE[1]); c.dot(X, y - 27, STONE[6])
    # the pylon: two leaning towers and what they carry
    rows = {yy: (GX - 40 - (yy - (y - 84)) * 0.07, GX + 40 + (yy - (y - 84)) * 0.07) for yy in range(y - 84, y + 1)}; masonry(c, rows, 23, 9, 17, lift=.25)
    for yy, (a, b) in rows.items():   # the towers' corners: a sunlit roll on the left of each, shade on the right
        for x, v in ((a, 6), (a + 1, 5), (b - 1, 1), (b - 2, 2), (b - 3, 2), (GX - 29, 2), (GX - 28, 1), (GX + 28, 5)): c.dot(x, yy, STONE[v])
    c.part([cap(GX - 44, y - 86, GX + 44, y - 86, 4)], STONE); c.part([poly((GX - 50, y - 98), (GX + 50, y - 98), (GX + 45, y - 88), (GX - 45, y - 88))], STONE, flat=0.6)   # the cornice
    for x in range(GX - 47, GX + 48, 5): c.stroke([(x, y - 96), (x * 0.96 + GX * 0.04, y - 90)], STONE[2]); c.stroke([(x + 1, y - 96), ((x + 1) * 0.96 + GX * 0.04, y - 90)], STONE[5])
    c.stroke([(GX - 50, y - 99), (GX + 49, y - 99)], STONE[6]); c.stroke([(GX - 49, y - 98), (GX + 49, y - 98)], STONE[5])
    for a, b in ((GX + 33, 5), (GX + 40, 9), (GX + 46, 13)):   # a bite out of its far end
        for x in range(a, GX + 53):
            for yy in range(y - 104, y - 104 + b): c.px.pop((x, yy), None)
    # the lintel and the winged sun
    c.part([poly((GX - 31, y - 78), (GX + 31, y - 78), (GX + 31, y - 60), (GX - 31, y - 60))], STONE, flat=0.72)
    c.stroke([(GX - 31, y - 61), (GX + 30, y - 61)], STONE[2]); c.stroke([(GX - 31, y - 78), (GX + 30, y - 78)], STONE[6])
    for s in (-1, 1):
        for k, (l, d) in enumerate(((25, -4), (23, 0), (19, 4), (14, 7))): c.part([cap(GX + s * 8, y - 70 + k * 1.5, GX + s * l, y - 71 + d, 2.2, 1.2)], BRONZE if k % 2 == 0 else PATINA)
    sun = c.part([ell(GX, y - 70, 9.5, 9.5, deep=.6)], BRONZE, lift=.1); c.part([ell(GX, y - 70, 6, 6, deep=.8)], BRONZE, lift=.35, edge=False)
    for a in (-2.6, 1.6): c.stroke([(GX + a, y - 71), (GX + a + 1, y - 71)], BRONZE[1])
    c.stroke([(GX - 2, y - 67), (GX + 1, y - 67)], BRONZE[1])
    # the doorway, stepped back twice
    for n, (a, t) in enumerate(((27, 58), (25, 56))): c.part([poly((GX - a, y - t), (GX + a, y - t), (GX + a, y + 1), (GX - a, y + 1))], STONE, flat=0.12 if n else 0.32)
    c.part([poly((GX - 23, y - 54), (GX + 23, y - 54), (GX + 23, y + 1), (GX - 23, y + 1))], [DARK], edge=False)
    if open_:
        for n in range(6):   # stairs going down into the cool
            b, w = y - n * 5, 21 - n * 2.2; col = mix(STONE[4], DARK, 0.12 + n * 0.16)
            c.part([poly((GX - w, b - 4), (GX + w, b - 4), (GX + w + 1, b + 1), (GX - w - 1, b + 1))], [col], edge=False); c.stroke([(GX - w, b - 4), (GX + w - 1, b - 4)], mix(STONE[6], DARK, 0.05 + n * 0.16))
        for yy in range(y - 54, y - 2):   # the thread of sun
            w = 1 + (yy - y + 54) * 0.03
            for x in range(-4, 5):
                q = (GX + x, yy); k = 0.75 if abs(x) <= w else 0.28 if abs(x) <= w + 2 else 0
                if k: c.px[q] = mix(c.px[q], (255, 232, 150), k)
        for s in (-1, 1): c.part([poly((GX + s * 23, y - 54), (GX + s * 17, y - 50), (GX + s * 17, y - 2), (GX + s * 23, y))], BRONZE, flat=0.45 if s < 0 else 0.2); c.stroke([(GX + s * 17, y - 50), (GX + s * 17, y - 2)], BRONZE[4 if s < 0 else 2])
    else:
        c.part([poly((GX - 22, y - 53), (GX + 22, y - 53), (GX + 22, y + 1), (GX - 22, y + 1))], BRONZE, flat=0.5)
        for s in (-1, 1):
            a, b = (GX - 20, GX - 3) if s < 0 else (GX + 2, GX + 19)
            for t, u in ((-50, -39), (-19, -4)):   # panels, beaten out from behind
                c.part([poly((a, y + t), (b + 1, y + t), (b + 1, y + u), (a, y + u))], BRONZE, flat=0.28); c.stroke([(a, y + t), (b, y + t)], BRONZE[1]); c.stroke([(a, y + u - 1), (b, y + u - 1)], BRONZE[4]); c.stroke([(b, y + t), (b, y + u - 1)], BRONZE[4])
                m = (a + b) / 2
                if t == -50: c.part([ell(m + .5, y - 40, 4, 4)], BRONZE, lift=.2, keep=lambda x, yy: yy < y - 40); [c.stroke([(m, y - 46), (m + dx, y - 48)], BRONZE[4]) for dx in (-4, 0, 4)]
                else:
                    for q in range(3): c.stroke([(a + 2, y - 15 + q * 4), (m, y - 17 + q * 4), (b - 2, y - 15 + q * 4)], PATINA[2 if q % 2 else 1])
            for yy in range(y - 52, y, 5): c.dot(a - 1 if s < 0 else b + 1, yy, BRONZE[5])
        c.stroke([(GX, y - 53), (GX, y)], BRONZE[0]); c.stroke([(GX - 1, y - 53), (GX - 1, y)], BRONZE[4])
        for X in SOCKETS: c.part([ell(GX + X, y - 29, 6.4, 6.4, deep=.4)], BRONZE, lift=.15); c.part([ell(GX + X, y - 29, 4.4, 4.4)], [BRONZE[0]], edge=False); c.stroke([(GX + X - 2, y - 26), (GX + X + 1, y - 26)], BRONZE[2])
    keeper(c, GX - 50, -1, False); keeper(c, GX + 50, 1, True)
    c.part([ell(GX + 71, y - 3, 7, 6)], STONE); c.stroke([(GX + 69, y - 4), (GX + 70, y - 4)], STONE[0]); c.stroke([(GX + 73, y - 4), (GX + 74, y - 4)], STONE[0]); c.stroke([(GX + 71, y - 1), (GX + 73, y - 1)], STONE[1])   # and the head that fell
    c.done()
    crack(c, [(GX + 36, y - 84), (GX + 33, y - 72), (GX + 38, y - 60), (GX + 35, y - 48)], STONE[1]); crack(c, [(GX - 37, y - 40), (GX - 33, y - 28), (GX - 36, y - 16)], STONE[1])
    drift(c, 2, 62, y + 3, 9, 1); drift(c, 44, 82, y + 3, 6, 2); drift(c, 128, 166, y + 3, 7, 5); drift(c, 150, 206, y + 3, 12, 3)
    return c
SOCKETS = (-15, 0, 15)
def disc(tones):
    c = canvas(12, 12, '#35200f'); c.part([ell(6, 6, 5, 5, deep=.7)], tones); c.part([ell(6, 6, 2, 2)], [tones[-1]], edge=False)
    for a in range(8): c.dot(6 + math.cos(a * math.pi / 4) * 3.6, 6 + math.sin(a * math.pi / 4) * 3.6, tones[-2])
    return c
def gate_sheet():
    img = Image.new('RGBA', (GW * 2, GH + 12), (0, 0, 0, 0)); onto(img, gate(False), 0, 0); onto(img, gate(True), GW, 0)
    for i, T in enumerate((BRONZE, BONE, ramp('#143040', '#1f5566', '#3b8a96', '#74c6c4', '#c8f4e4'))): onto(img, disc(T), i * 12, GH)   # the day disc, the bone disc, the deep disc
    return img

# ---- old masonry: columns, 24 x 48 a cell, the foot at the bottom middle. Outdoors three heights and a fallen one, then two for halls ----
def column(h, kind, seed):
    c = canvas(24, 48, '#2b1c18'); y = 44; x0 = 12
    c.part([poly((3, y - 5), (21, y - 5), (21, y + 1), (3, y + 1))], STONE, flat=0.5); c.stroke([(3, y - 5), (20, y - 5)], STONE[6]); c.stroke([(3, y - 4), (20, y - 4)], STONE[5])   # its base
    r, top_ = 6.5, y - h
    for yy in range(top_, y - 4):
        drum = (y - 5 - yy) // 9
        for x in range(math.ceil(x0 - r), math.floor(x0 + r) + 1):
            k = (x - x0) / r
            if kind != 'whole' and yy < top_ + (x - x0 + r) * (0.35 if seed % 2 else -0.3) + (0 if seed % 2 else 4) + noise(x // 2, seed, 5) * 3: continue   # broken off aslant
            v = 4.7 - max(0, k + 0.35) * 2.6 - (0.9 if k < -0.8 else 0) + (noise(drum, seed, 3) - 0.5) * 0.9
            if (x + 1) % 3 == 0: v -= 0.8                                              # its flutes
            if (y - 5 - yy) % 9 == 8: v = 1.6
            elif (y - 5 - yy) % 9 == 7: v += 0.7
            if noise(x, yy, seed + 9) > 0.96: v -= 1
            c.dot(x, yy, tone(STONE, max(1, v)))
    if kind == 'whole':   # its head, a ring of bronze under it
        c.part([poly((x0 - 7, top_ + 5), (x0 + 7, top_ + 5), (x0 + 7, top_ + 8), (x0 - 7, top_ + 8))], BRONZE, flat=0.6)
        c.part([poly((x0 - 9, top_), (x0 + 9, top_), (x0 + 7, top_ + 5), (x0 - 7, top_ + 5))], STONE, flat=0.62); c.stroke([(x0 - 9, top_), (x0 + 8, top_)], STONE[6])
    c.done(); return c
def fallen():
    c = canvas(24, 48, '#2b1c18')
    for n, (x, y, r) in enumerate(((17, 36, 5.5), (8, 39, 6.5))):
        c.part([cap(x - 3, y, x + 3, y - 1, r)], STONE, lift=-.08); c.part([ell(x - 3, y, 3.4, r - 1)], STONE, lift=.2)
        c.part([ell(x - 3, y, 1.2, 1.8)], [STONE[2]], edge=False)
    c.done(); return c
def ruins():
    img = Image.new('RGBA', (24 * 6, 48), (0, 0, 0, 0))
    for i, c in enumerate((lambda: column(39, 'broken', 1), lambda: column(28, 'broken', 2), lambda: column(19, 'broken', 3), fallen, lambda: column(25, 'whole', 5), lambda: column(21, 'broken', 4))):
        k = c()
        if i < 4: drift(k, 0, 24, 46, 4, i * 2.1)
        onto(img, k, i * 24, 0)
    return img

# ---- the beast: ten ribs, 48 x 80 a cell, then its backbone, then its skull twice (the disc in its eye, and gone) ----
RW, RH = 48, 80
RIBS = [   # far side then near side: (height, how far it bows out, where its tip comes back to, thickness, broken at)
    (44, 12, 6, 3.4, 0), (56, 15, 9, 3.9, 0), (62, 17, 10, 4.2, 0), (53, 15, 7, 3.9, .66), (39, 11, 5, 3.2, 0),
    (48, 13, 3, 3.6, 0), (60, 16, 5, 4.2, .74), (68, 18, 7, 4.5, 0), (58, 16, 4, 4.1, 0), (41, 11, 3, 3.4, .55)]
def rib(i):
    h, bow, back, r, cut = RIBS[i]; c = canvas(RW, RH, '#3a2b22'); x, y = 14, 75
    pts = [(x, y + 2), (x + bow * .55, y - h * .3), (x + bow, y - h * .62), (x + bow * .85, y - h * .86), (x + back, y - h)]
    line = curve(pts, 8)
    if cut: line = line[:int(len(line) * cut)]
    n = len(line) - 1; w = lambda k: r * (1.12 - 0.72 * (k / (32 if cut else n)))
    c.part([cap(*line[k], *line[k + 1], max(1, w(k)), max(1, w(k + 1))) for k in range(n)], BONE, lift=.06, tex=lambda X, Y, v: v - (0.22 if noise(X // 2, Y // 5, 60 + i) > .8 else 0))
    if cut: a, b = line[-1]; c.part([ell(a, b, w(n) * .9, w(n) * .55)], ramp('#6e5a44', '#8d7656'), flat=0.9)
    c.done()
    for k in range(5 + i % 3, n - 4, 9 + i % 4): a, b = line[k]; crack(c, [(round(a - 1), round(b)), (round(a + 2), round(b - 2))], BONE[1])
    drift(c, x - 9, x + 13, y + 3, 6, i); return c
def bone_knob(i):
    c = canvas(24, 16, '#6b543c')
    c.part([cap(4, 10, 20, 10, 2.2)], BONE, lift=-.1); c.part([ell(12, 9, 5, 4.4)], BONE); c.part([cap(12, 7, 12 + (i - 1) * 1.5, 3, 1.8, 1)], BONE, lift=.1); c.done(); drift(c, 1, 23, 14, 4, i); return c
def skull(glint):
    c = canvas(112, 96, '#33251e'); g = 90   # it faces left, its jaw in the sand
    tx = lambda X, Y, v: v - (0.16 if noise(X // 3, Y // 2, 77) > .78 else 0) - (0.1 if noise(X, Y, 78) > .95 else 0)
    c.part(tube([(78, 42), (94, 34), (102, 20), (95, 9)], 6.5, 1, 8), ramp('#33251e', '#5a4636', '#7d6549', '#a18a66', '#c9b58c'), tex=lambda X, Y, v: v - (.22 if (X + Y) % 6 == 0 else 0))   # the far horn
    c.part([ell(69, 53, 27, 24)], BONE, tex=tx)                                       # the brain case
    c.part([cap(60, 60, 14, 69, 17, 8.5)], BONE, tex=tx)                              # the long snout
    c.part([cap(62, 70, 88, 62, 7, 9)], BONE, tex=tx, lift=-.12)                      # the cheek
    c.part([cap(20, 85, 74, 86, 5, 8)], BONE, tex=tx, lift=-.25); c.part([cap(74, 85, 88, 68, 7, 4)], BONE, lift=-.28)   # the lower jaw, up to its hinge
    c.part([poly((13, 76), (70, 76), (72, 82), (12, 81))], [hx('#2b1d1a')], edge=False)
    for n in range(9):   # teeth, longest in front
        X = 12 + n * 6.4; l = 9 - n * 0.55 + (n % 2)
        if n == 4: continue                                                            # one lost
        c.part([poly((X - 2, 73), (X + 3, 73.5), (X + .5, 74 + l))], BONE, flat=.95 if n % 2 else .75)
    for n in range(7): X = 17 + n * 7; c.part([poly((X - 2, 85), (X + 2, 85), (X, 78 + n * .4))], BONE, flat=.6)
    c.part([ell(12, 66, 4.6, 3.2, -.5)], [hx('#2b1d1a')], edge=False); c.stroke([(9, 63), (13, 62), (16, 64)], BONE[5])   # the nostril
    eye = c.part([ell(56, 50, 9.5, 8, -.25)], [hx('#1c1216')], edge=False)               # the eye, under a heavy brow
    for (X, Y) in eye:
        if (X, Y + 1) not in eye or (X + 1, Y) not in eye: c.px[(X, Y)] = hx('#5d4836')
    c.part(tube([(43, 49), (50, 39), (62, 38), (70, 44)], 3.4, 2.6, 6), BONE, lift=.16)
    c.part([ell(82, 50, 5, 7, .3)], [hx('#4a3729')], edge=False)                         # the hollow behind it
    c.part(tube([(68, 35), (82, 25), (84, 12), (74, 5)], 7.5, 1.2, 9), ramp('#33251e', '#6d5641', '#94795a', '#bca37a', '#e2d1a8', '#f7eed2'), tex=lambda X, Y, v: v - (.24 if (X * 2 + Y * 3) % 13 < 2 else 0), lift=.05)   # the near horn, ringed
    if glint:
        c.part([ell(57, 51, 5, 5, deep=.7)], BONE, lift=.1); c.part([ell(57, 51, 2, 2)], [hx('#ffe9a0')], edge=False)
        for X, Y in ((52, 45), (53, 44), (52, 44), (51, 44), (52, 43)): c.dot(X, Y, hx('#fffbe0'))
    c.done()
    crack(c, [(76, 30), (72, 38), (77, 44), (74, 52)], BONE[1]); crack(c, [(34, 55), (30, 60), (34, 66)], BONE[1]); crack(c, [(80, 70), (86, 66)], BONE[1])
    drift(c, 0, 50, g + 3, 8, 1); drift(c, 38, 111, g + 3, 11, 2); return c
def ribs():
    img = Image.new('RGBA', (RW * 10, RH + 96), (0, 0, 0, 0))
    for i in range(10): onto(img, rib(i), i * RW, 0)
    onto(img, skull(True), 0, RH); onto(img, skull(False), 112, RH)
    for i in range(3): onto(img, bone_knob(i), 224 + i * 24, RH)
    return img

def squeezed(mid, k):
    """the shapes and a canvas whose x closes in on mid, thicknesses as they were"""
    f = lambda x: mid + (x - mid) * k; pt = lambda p: (f(p[0]), p[1])
    class C(Canvas):
        def stroke(self, pts, *a, **kw): return super().stroke([pt(p) for p in pts], *a, **kw)
    return C, lambda x, *a, **kw: ell(f(x), *a, **kw), lambda a, b, c_, d, *r: cap(f(a), b, f(c_), d, *r), lambda *p: poly(*map(pt, p)), lambda pts, *r: tube([pt(p) for p in pts], *r)
# ---- the Three Sisters, 40 x 72 a cell, then the stone at the Far Well ----
GREY = [ramp('#2c2624', '#5a4d44', '#7d6d5e', '#a08e79', '#c0ae95', '#ddcfb5', '#f3ead4'), ramp('#2e241f', '#5f4a3b', '#836851', '#a68769', '#c6a784', '#dfc6a2', '#f3e2c4'), ramp('#28282c', '#4d4f55', '#6d7175', '#909694', '#b2b8ae', '#d0d5c6', '#ecefe0')]
def words(c, x, y, w, n, T, lean=0, seed=0):
    for j in range(n):
        for i in range(w):
            if noise(i // 2, j, seed) > .3 and i % 3 != 2: c.px[(round(x + i + lean * j), y + j * 3)] = T[1]
            if noise(i // 2, j, seed) > .3 and i % 3 != 2 and (round(x + i + lean * j), y + j * 3 + 1) in c.px: c.px[(round(x + i + lean * j), y + j * 3 + 1)] = T[5]
def eldest():   # upright, crowned, her face in profile to the east
    T = GREY[0]; c = canvas(40, 72, '#2c2624'); y = 67; tex = lambda X, Y, v: v - (.14 if noise(X // 2, Y // 3, 5) > .8 else 0)
    c.part([poly((8, y + 1), (11, y - 40), (27, y - 40), (31, y + 1))], T, flat=.55, tex=lambda X, Y, v: v + (.22 if X < 13 else -.3 if X > 25 else 0) - (.12 if noise(X // 2, Y // 3, 5) > .82 else 0))
    c.part([cap(12, y - 37, 26, y - 37, 4.5)], T, tex=tex)                            # shoulders
    c.part([poly((12, y - 56), (25, y - 56), (26, y - 51), (30, y - 46), (26, y - 46), (27, y - 43), (26, y - 39), (21, y - 37), (13, y - 38))], T, flat=.8, tex=lambda X, Y, v: v - (.18 if Y > y - 41 or X < 17 else 0))   # brow, nose, lips, chin, looking east
    c.part([poly((9, y - 56), (17, y - 56), (16, y - 44), (15, y - 32), (8, y - 30))], T, flat=.42); c.stroke([(10, y - 54), (10, y - 33)], T[4]); c.stroke([(13, y - 54), (12, y - 33)], T[4])   # hair down her back
    c.stroke([(21, y - 50), (24, y - 50)], T[0]); c.stroke([(21, y - 52), (25, y - 52)], T[3]); c.stroke([(25, y - 43), (26, y - 43)], T[1]); c.dot(27, y - 47, T[2])
    c.part([poly((8, y - 60), (26, y - 60), (26, y - 56), (8, y - 56))], T, flat=.62)
    for X, h in ((8, 4), (13, 6), (18, 6), (23, 4)): c.part([poly((X, y - 60), (X + 4, y - 60), (X + 2, y - 60 - h), (X + 1, y - 60 - h))], T, flat=.8 if X < 20 else .5, edge=False)
    c.stroke([(8, y - 60), (25, y - 60)], T[6]); c.part([cap(25, y - 34, 34, y - 31, 2, 1.4)], T, lift=.12)   # an arm, pointing as she looks
    c.done(); words(c, 13, y - 29, 13, 8, T, 0, 1); drift(c, 2, 38, y + 3, 6, 1); return c
def middle():   # leaning, cracked across, her head bowed over her own feet
    T = GREY[1]; c = canvas(40, 72, '#2e241f'); y = 67
    c.part([poly((4, y + 1), (12, y - 30), (28, y - 27), (27, y + 1))], T, flat=.55, tex=lambda X, Y, v: v + (.2 if X - (y - Y) * .25 < 8 else -.28 if X > 23 else 0) - (.14 if noise(X // 2, Y // 3, 15) > .8 else 0))
    c.part([cap(14, y - 28, 27, y - 25, 5)], T); c.part([cap(24, y - 36, 29, y - 31, 7, 5.5)], T, tex=lambda X, Y, v: v - .08)   # stooped shoulders, the head fallen forward
    c.part(tube([(20, y - 39), (26, y - 43), (33, y - 37), (34, y - 26)], 2.4, 1.6, 5), T, lift=-.12); c.part(tube([(20, y - 38), (17, y - 30), (18, y - 22)], 2.6, 1.4, 5), T, lift=-.05)   # a shawl of hair either side
    c.stroke([(26, y - 31), (28, y - 30)], T[0]); c.stroke([(30, y - 30), (31, y - 29)], T[0]); c.stroke([(28, y - 26), (30, y - 26)], T[1])
    c.part([cap(15, y - 22, 22, y - 14, 2.2, 1.6), cap(27, y - 21, 23, y - 14, 2.2, 1.6)], T, lift=.08)   # hands clasped, pointing down
    c.done(); crack(c, [(6, y - 12), (12, y - 14), (15, y - 9), (21, y - 11), (28, y - 8)], T[0]); words(c, 9, y - 7, 15, 2, T, 0, 2); drift(c, 0, 36, y + 3, 6, 4)
    return c
def youngest():   # slight, her back to you, her head thrown back to the north, a long plait
    T = GREY[2]; c = canvas(40, 72, '#28282c'); y = 67
    c.part([poly((10, y + 1), (14, y - 32), (25, y - 32), (29, y + 1))], T, flat=.6, tex=lambda X, Y, v: v + (.2 if X < 15 else -.28 if X > 23 else 0) - (.12 if noise(X // 2, Y // 3, 25) > .84 else 0))
    c.part([cap(14.5, y - 30, 24.5, y - 30, 3.6)], T); c.part([ell(19.5, y - 40, 6.4, 6.4)], T, lift=.05)
    c.part([ell(19.5, y - 44, 4.6, 2.4)], T, lift=.25)                                  # her brow, turned up to the sky
    for a in (-4, -2, 2, 4): c.stroke([(19.5 + a, y - 44 + abs(a) * .4), (19.5 + a * .4, y - 36)], T[2])   # her hair drawn back
    c.part([cap(19.5, y - 36, 19.5, y - 12, 3, 1.8)], T, lift=.12)
    for k in range(8): X, w = 19.5, 2.4 - k * .16; c.stroke([(X - w, y - 34 + k * 3), (X, y - 32.6 + k * 3)] if k % 2 else [(X, y - 32.6 + k * 3), (X + w, y - 34 + k * 3)], T[1])
    c.stroke([(18, y - 12), (20.5, y - 12)], hx('#8c3a2c'))
    c.part([cap(14, y - 29, 9, y - 40, 1.9, 1.5), cap(25, y - 29, 30, y - 40, 1.9, 1.5)], T, lift=.08)   # both arms lifted
    c.done()
    for X, seed in ((12, 3), (24, 4)): words(c, X + (0 if X < 20 else -1), y - 22, 4, 6, T, -.2 if X < 20 else .15, seed)
    drift(c, 4, 36, y + 3, 6, 7); return c
def rest_stone():
    T = GREY[0]; paint.W, paint.H = 40, 32; C, ell, cap, poly, _ = squeezed(20, .74); c = C('#2c2624'); y = 27
    c.part([ell(12, y - 3, 5, 5)], T, lift=-.2); c.part([ell(28, y - 3, 5, 5)], T, lift=-.25)
    c.part([poly((4, y - 12), (8, y - 16), (33, y - 16), (36, y - 12), (35, y - 7), (6, y - 7))], T, flat=.42)
    c.part([poly((4, y - 12), (8, y - 16), (33, y - 16), (36, y - 12))], T, flat=.88, edge=False)   # worn smooth where people sit
    for X in (10, 19, 27): c.stroke([(X, y - 14), (X + 5, y - 14)], T[4])
    red = ramp('#4a1f1c', '#8c3a2c', '#b9553a', '#dc8052'); c.part([poly((7, y - 15), (16, y - 15), (15, y - 11), (6, y - 11))], red, flat=.7); c.part([poly((6, y - 11), (15, y - 11), (15, y - 5), (6, y - 6))], red, flat=.4); c.stroke([(7, y - 13), (15, y - 13)], red[3]); c.stroke([(6, y - 8), (14, y - 8)], hx('#f0c878'))   # a folded blanket
    blue = ramp('#123a42', '#24626a', '#3f939a', '#7ccac6'); c.part([cap(26, y - 18, 26, y - 15, 3, 2.4)], blue); c.part([ell(26, y - 20, 3, 1.4)], [hx('#d8f6ee')]); c.stroke([(30, y - 19), (31, y - 18), (30, y - 16)], blue[2])   # the cup
    c.done(); drift(c, 2, 38, y + 2, 4, 2); return c
def sisters():
    img = Image.new('RGBA', (160, 72), (0, 0, 0, 0))
    for i, f in enumerate((eldest, middle, youngest)): onto(img, f(), i * 40, 0)
    return onto(img, rest_stone(), 120, 40)

# ---- the lost wagon, 72 x 64 a cell: laden and searched, the rags of its cover blown two ways ----
def wagon(laden, blow):
    paint.W, paint.H = 72, 64; C, ell, cap, poly, tube = squeezed(34, .8); c = C('#2a1a16'); y = 58
    sl = lambda x: (x - 10) * 0.17                                                       # it has gone down at the back
    def wheel(x, yy, r, flat=1):
        c.part([ell(x, yy, r, r * flat)], WOOD, lift=-.1); inner = c.part([ell(x, yy, r - 2.6, (r - 2.6) * flat)], [hx('#4a3020')], edge=False)
        for a in range(4): t = a * math.pi / 4 + .3; dx, dy = math.cos(t) * (r - 2), math.sin(t) * (r - 2) * flat; c.stroke([(x - dx, yy - dy), (x + dx, yy + dy)], WOOD[3], only=inner); c.stroke([(x - dx, yy - dy + 1), (x + dx, yy + dy + 1)], WOOD[2], only=inner)
        c.part([ell(x, yy, 2.4, 2.4 * flat)], BRONZE, lift=.15)
    wheel(17, y - 15, 9)                                                                 # the far wheel
    for n, x in enumerate((14, 27, 40, 53)):   # the hoops, the last one snapped
        b = y - 25 + sl(x); pts = [(x - 2, b), (x - 3, b - 14), (x + 2, b - 20), (x + 8, b - 18)] if n < 3 else [(x - 2, b), (x - 1, b - 9), (x + 3, b - 13)]
        c.part(tube(pts, 1.1, .9, 5), WOOD, lift=.1)
    c.part([poly((11, y - 44), (24, y - 45), (40, y - 41), (41, y - 27 + blow), (35, y - 30), (32, y - 24 + blow), (27, y - 31), (21, y - 25 - blow), (17, y - 30), (10, y - 25))], CLOTH, flat=.72, tex=lambda X, Y, v: v - (.3 if (X - 11) % 13 > 9 else 0) + (.2 if Y < y - 41 else 0))   # what is left of the cover
    c.part([poly((49, y - 35), (57 + blow * 2, y - 31 + blow), (55 + blow * 2, y - 25), (50, y - 27))], CLOTH, flat=.55)
    if laden:
        c.part([poly((36, y - 34), (47, y - 32), (47, y - 20), (36, y - 22))], WOOD, flat=.72); c.stroke([(36, y - 28), (46, y - 26)], WOOD[1]); c.stroke([(37, y - 33), (46, y - 23)], WOOD[2])
        red = ramp('#4a1f1c', '#8c3a2c', '#b9553a', '#dc8052', '#f4b483'); c.part([cap(20, y - 28, 31, y - 26, 4.4)], red); c.stroke([(24, y - 32), (23, y - 23)], hx('#f0c878')); c.stroke([(28, y - 31), (27, y - 22)], hx('#f0c878'))
        c.part([ell(53, y - 24, 4.4, 5)], PATINA); c.part([cap(51, y - 29, 55, y - 29, 1.4)], PATINA, lift=.2)
    # the bed: three boards, the grain running down them, iron straps
    for n in range(3):
        o = y - 24 + n * 5; c.part([poly((8, o), (60, o + 8.8), (60, o + 13.8), (8, o + 5))], WOOD, flat=.68 - n * .14)
        c.stroke([(8, o), (59, o + 8.6)], WOOD[4 if n == 0 else 3])
        for k in range(5): X = 11 + k * 10 + n * 3; c.stroke([(X, o + 2.5 + (X - 8) * .17), (X + 5, o + 2.5 + (X - 3) * .17)], WOOD[1])
    for X in (13, 34, 55): c.stroke([(X, y - 24 + (X - 8) * .17), (X, y - 10 + (X - 8) * .17)], hx('#4b4a50')); c.stroke([(X + 1, y - 24 + (X - 7) * .17), (X + 1, y - 10 + (X - 7) * .17)], hx('#85868c')); c.dot(X, y - 20 + (X - 8) * .17, hx('#c8cace'))
    c.part([poly((22, y - 21), (31, y - 19), (30, y - 13), (27, y - 15), (23, y - 12))], [hx('#2a1a16')], edge=False)                # a board stove in
    wheel(47, y - 9, 10.5); c.part([cap(60, y - 11, 70, y - 3, 1.6, 1.3)], WOOD)       # the near wheel, the broken shaft
    wheel(10, y - 2, 8, .42)                                                             # and one lying where it came off
    c.done(); drift(c, 14, 44, y + 3, 9, 1); drift(c, 38, 71, y + 3, 6, 3); return c
def wagons():
    img = Image.new('RGBA', (288, 64), (0, 0, 0, 0))
    for i, (l, b) in enumerate(((True, 0), (True, 2), (False, 0), (False, 2))): onto(img, wagon(l, b), i * 72, 0)
    return img

if __name__ == '__main__':
    all_ = dict(gate=gate_sheet, ruins=ruins, ribs=ribs, sisters=sisters, wagon=wagons)
    for k in sys.argv[1:] or all_: save_sheet(all_[k](), f'{OUT}/dunes-{k}.png')
