# Draws the first pictures of the Dunes' land (roadmap 273): python3 tools/sprites/dunes_land.py [sand rock palms bits]
# They are ordinary paintings in assets/sprites/ from then on: paint over them, keep their size, run build_art.py. This
# script keeps one you have painted since (artsrc.save_sheet). What each holds, and how the game lays it, is in
# art/README.md, "The Dunes' land"; the layout is src/data/dunesLand.js, the renderer src/render/dunesLand.js.
#
#   dunes-sand.png   256 x 256: the open sand, one picture that joins itself on every side
#   dunes-rock.png   256 x 304: the ridges' top (joins itself too), their cliff, the low cliff of a second storey, colours
#   dunes-palms.png  56 x 64 a palm, its foot at the bottom middle
#   dunes-bits.png   16 x 16 each: what lies on the sand, then what lies on the rock
import math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import save_sheet

N, OUT = 256, 'assets/sprites'
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
ramp = lambda *c: [hx(v) for v in c]
CLEAR = (0, 0, 0, 0)

def rnd(x, y, s=0):   # 0 to 1, the same every run
    n = (x * 374761393 + y * 668265263 + s * 1442695041) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535
ease = lambda t: t * t * (3 - 2 * t)
def noise(x, y, cx, cy, s):   # smooth, cx x cy cells across the picture, joining itself at its edges
    X, Y = x * cx / N, y * cy / N; i, j = math.floor(X), math.floor(Y); a, b = ease(X - i), ease(Y - j)
    v = lambda p, q: rnd(p % cx, q % cy, s)
    return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b
def pick(tones, v): return tones[max(0, min(len(tones) - 1, int(v * len(tones))))]

# ---- the sand: long dunes lit from the upper left, a lit crest over a soft slope, wind ripples on some of them, bare between ----
SAND = ramp('#cda470', '#d9b27c', '#e4c08a', '#ebca96', '#f1d5a3', '#f8e3b8')
def sand():
    img = Image.new('RGBA', (N, N)); rows = 3; gap = N / rows
    for y in range(N):
        for x in range(N):
            bend = (noise(x, y, 3, 2, 1) - 0.5) * 74 + math.sin(x * math.tau / N) * 15 + (noise(x, y, 9, 6, 2) - 0.5) * 9
            d = (y + bend) % gap                                                  # px below the crest above
            row = math.floor((y + bend) / gap) % rows
            swell = ease(max(0, min(1, (noise(x, 0, 5, 1, 20 + row) - 0.34) * 3.2)))   # each crest rises, runs and dies away
            tone = 3
            if swell > 0.12:
                if d < 1: tone = 5 if swell > 0.45 else 4
                elif d < 1 + 5 * swell: tone = 1 if swell > 0.5 and d < 1 + 2.6 * swell else 2   # the lee, in shade
                elif d > gap - 9 * swell: tone = 4                                # the last of the climb, in the sun
            if tone == 3:
                patch = noise(x, y, 6, 5, 3)
                if patch > 0.55:   # ripples: broken lines that bend with the dune
                    k = (y + bend * 0.45 + noise(x, y, 14, 8, 4) * 7) % (N / 43)
                    if noise(x, y, 24, 40, 5) > 0.4: tone = 2 if k < 1 else 4 if k < 2 and patch > 0.62 else 3
            g = rnd(x, y, 9)                                                      # a grain here and there
            if g > 0.9955: tone = 1
            elif g < 0.005: tone = 5
            img.putpixel((x, y), SAND[tone])
    return img

# ---- the rock ----
ROCK = ramp('#3d1f1c', '#5f3027', '#7f4433', '#9f5c40', '#bd7950', '#d49564', '#e6b07c', '#f5cd9b')
TOP, CLIFF, LOW, INK = 0, 256, 284, 296   # the rows each part starts at
def top(img):
    # worn slabs: the cells of scattered points, wider than tall; only some of their seams have opened
    P = [((i + 0.15 + rnd(i, j, 31) * 0.7) * N / 7, (j + 0.15 + rnd(i, j, 32) * 0.7) * N / 11, rnd(i, j, 33)) for i in range(7) for j in range(11)]
    owner = {}
    for y in range(N):
        for x in range(N):
            wx, wy = x + (noise(x, y, 16, 16, 34) - 0.5) * 12, y + (noise(x, y, 16, 16, 35) - 0.5) * 9
            best = min(range(len(P)), key=lambda n: (min(abs(wx - P[n][0]), N - abs(wx - P[n][0])) / 1.5) ** 2 + min(abs(wy - P[n][1]), N - abs(wy - P[n][1])) ** 2)
            owner[(x, y)] = best
    for y in range(N):
        for x in range(N):
            me = owner[(x, y)]; at = lambda a, b: owner[((x + a) % N, (y + b) % N)]
            v = 5.0 + (P[me][2] - 0.5) * 0.75 + (noise(x, y, 4, 4, 36) - 0.5) * 0.9
            open_ = noise(x, y, 11, 9, 37)
            streak = noise(x, y, 7, 52, 38)                                       # the wind's long scratches
            if streak > 0.80: v -= 0.6
            elif streak < 0.17: v += 0.6
            if open_ > 0.52 and (at(0, 1) != me or at(1, 0) != me): v = 3.2 if open_ > 0.6 else 4.2
            elif open_ > 0.6 and (at(0, -1) != me or at(-1, 0) != me): v = 6.2
            g = rnd(x, y, 39)
            if g > 0.996: v = 3.5
            elif g < 0.003: v = 6.3
            img.putpixel((x, TOP + y), ROCK[max(1, min(7, int(v)))])
def cliff(img, y0, h, seed, wide):
    # leaning buttresses of uneven width, each round: lit on its left, dark into the crack on its right; worn rounder at
    # the lip, a few beds of harder rock running through them all
    cuts, x = [], 0
    while x < N - wide[0]: cuts.append(x); x += wide[0] + int(rnd(len(cuts), seed) ** 1.6 * wide[1])
    beds = [round(h * f) for f in ((0.34, 0.66) if h > 16 else (0.5,))]
    for y in range(h):
        edge = [c + round((noise(c, y * 7, 9, 14, seed + 6) - 0.5) * 5) for c in cuts]; edge.append(edge[0] + N)
        for n, (a, b) in enumerate(zip(edge, edge[1:])):
            out, w = rnd(n, seed, 3), b - a
            short = out < 0.3 and y > h * 0.55                                     # some stop on a ledge half way down
            for x in range(a, b):
                k, X = (x - a + 0.5) / w, x % N
                v = 5.1 + (out - 0.5) * 0.9 - 3.3 * max(0, k - 0.34) ** 1.15 - (0.8 if k < 0.09 else 0) - y / h * 0.9
                sag = round((noise(X, 0, 8, 1, seed + 7) - 0.5) * 5)
                for i, q in enumerate(beds):
                    d = y + sag + round(out * 2) - q
                    if d == 0 and noise(X, i * 40, 20, 5, seed + 8) > 0.34: v += 1.1     # the bed's lit edge
                    elif d in (1, 2) and noise(X, i * 40, 20, 5, seed + 8) > 0.34: v -= 0.7
                if x == b - 1 and y > 1 + rnd(n, seed, 4) * 3: v = 1.4
                if w > 12 and abs(x - a - w * 0.55 - (y % 7 == 3)) < 0.6 and h * 0.25 < y < h * (0.45 + out * 0.5): v -= 1.1   # a crack part way
                if short and k < 0.8: v = 6 if y == math.ceil(h * 0.55) else v - 0.5
                if rnd(X, y, seed + 9) > 0.975: v -= 0.9
                if y == 0: v = 7
                elif y == 1: v = max(v, 6) if k < 0.7 else 5
                elif y == h - 1: v = 1
                elif y == h - 2: v = min(v, 2.2)
                img.putpixel((X, y0 + y), ROCK[max(1, min(7, int(v)))])
# The colours of its edges, 8 px each: outline, sunlit rim, the rim's second px, shaded side, its second px, the shade on a lower storey, the shade on the sand, sand drifted at the foot
INKS = ['#4a2520', '#f7d3a2', '#e9b682', '#8f5039', '#ad6a48', '#a9674a', '#b98d5e', '#f3d9a8']
def rock():
    img = Image.new('RGBA', (N, 304), CLEAR); top(img)
    cliff(img, CLIFF, LOW - CLIFF, 5, (9, 16)); cliff(img, LOW, INK - LOW, 8, (8, 12))
    for i, c in enumerate(INKS): img.paste(hx(c), (i * 8, INK, i * 8 + 8, INK + 8))
    return img

# ---- small things drawn as solids lit from the upper left, then outlined ----
class Pen:
    def __init__(self, w, h): self.w, self.h, self.px = w, h, {}
    def dot(self, x, y, c):
        x, y = math.floor(x), math.floor(y)
        if 0 <= x < self.w and 0 <= y < self.h: self.px[(x, y)] = c
    def ball(self, cx, cy, rx, ry, tones, flat=0):
        for y in range(math.floor(cy - ry), math.ceil(cy + ry) + 1):
            for x in range(math.floor(cx - rx), math.ceil(cx + rx) + 1):
                a, b = (x + .5 - cx) / rx, (y + .5 - cy) / ry; d = a * a + b * b
                if d <= 1: self.dot(x, y, pick(tones, 0.55 - 0.35 * a - 0.5 * b - 0.12 * d + flat))
    def line(self, x0, y0, x1, y1, c):
        n = max(1, math.ceil(max(abs(x1 - x0), abs(y1 - y0))))
        for i in range(n + 1): self.dot(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c)
    def outline(self, k=0.42, ink=None):
        for (x, y), c in list(self.px.items()):
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (x + a, y + b)
                if q not in self.px and 0 <= q[0] < self.w and 0 <= q[1] < self.h: self.px[q] = ('o', c)
        self.px = {q: (ink or tuple(int(v * k) for v in c[1][:3]) + (255,)) if c[0] == 'o' else c for q, c in self.px.items()}
    def onto(self, img, X, Y):
        for (x, y), c in self.px.items(): img.putpixel((X + x, Y + y), c)

# ---- the palms ----
PW, PH = 56, 64
BARK = ramp('#4c2f20', '#6d4730', '#8f6242', '#b28357', '#d0a676')
FROND = ramp('#1f4a35', '#2d6640', '#43874a', '#68a654', '#9cc766', '#cbe08a')
DATES = ramp('#6b2f1e', '#a4502a', '#d9863a', '#f2b860')
# The foot's lean, the crown, how thick, the fronds: (angle in degrees, 0 to the right and 90 up; length; how far it falls)
PALMS = [
    dict(bend=5, top=(31, 23), r=2.7, fronds=[(100, 15, 11), (62, 19, 15), (138, 20, 16), (28, 22, 17), (165, 23, 18), (2, 21, 16), (187, 20, 15), (-24, 16, 10), (212, 16, 11)], dates=1),
    dict(bend=-6, top=(24, 20), r=2.5, fronds=[(84, 15, 10), (50, 20, 16), (122, 18, 14), (20, 23, 18), (152, 20, 16), (-6, 21, 15), (180, 19, 15), (-30, 15, 9), (207, 15, 10)], dates=0),
    dict(bend=3, top=(29, 30), r=2.9, fronds=[(94, 13, 10), (58, 17, 14), (132, 17, 14), (24, 20, 16), (158, 20, 16), (-4, 19, 14), (184, 18, 13), (-28, 13, 8), (208, 14, 9)], dates=1),
]
def frond(pen, x, y, ang, long, fall, front):
    a = math.radians(ang); dx, dy = math.cos(a), -math.sin(a); pts = []
    for i in range(long * 2 + 1):
        t = i / (long * 2); pts.append((x + dx * long * t, y + dy * long * t * (1 - 0.35 * t) + fall * t * t))
    for i, (px, py) in enumerate(pts):   # leaflets hang from the rib, longest a third of the way out
        t = i / (len(pts) - 1); hang = 1 + 5.4 * math.sin(math.pi * min(1, 0.16 + t * 0.86)) ** 0.8
        side = 1 if dx >= 0 else -1
        for k in range(int(hang) + 1):
            u = k / max(1, hang); notch = (i // 2) % 3 == 0 and u > 0.35
            if notch: continue
            lit = (3.6 if dx < 0.25 else 2.9) - u * 2.4 + (0.6 if front else -0.5) - t * 0.4
            pen.dot(px + side * k * 0.35, py + k, FROND[max(0, min(5, int(lit)))])
    for i, (px, py) in enumerate(pts[:-2]): pen.dot(px, py, FROND[(5 if dx < 0.4 else 4) - (0 if front else 1)])
def lay(pen, draw, *a):   # over what is there, with a dark edge between them
    one = Pen(pen.w, pen.h); draw(one, *a)
    for x, y in list(one.px):
        if any((x + p, y + q) not in one.px and (x + p, y + q) in pen.px for p, q in ((0, -1), (0, 1), (1, 0), (-1, 0))) and y > a[1] - 6 and rnd(x, y, 3) > 0.12: one.px[(x, y)] = FROND[0]
    pen.px.update(one.px)
def palm(P):
    pen = Pen(PW, PH); fx, fy = PW / 2, PH - 3; (tx, ty) = P['top']
    line = []
    for y in range(fy - ty + 1):
        t = y / (fy - ty); line.append((fx + (tx - fx) * t + math.sin(t * math.pi) * P['bend'], fy - y, P['r'] * (1.55 - 0.7 * min(1, t * 3.2)) if t < 0.31 else P['r'] * (0.85 - 0.15 * t)))
    for n, (cx, y, r) in enumerate(line):
        for x in range(math.floor(cx - r), math.ceil(cx + r)):
            k = (x + .5 - cx) / r
            if abs(k) > 1.05: continue
            tone = 3 if k < -0.25 else 2 if k < 0.4 else 1
            ring = (n + (1 if k > 0.3 else 0)) % 4
            if ring == 0: tone -= 1
            elif ring == 1 and k < 0.1: tone += 1
            pen.dot(x, y, BARK[max(0, min(4, tone))])
    for x in (-5, -4, 4, 5): pen.dot(fx + x * 0.9, fy, BARK[1])                     # roots
    order = P['fronds']
    for f in order[:3]: lay(pen, frond, tx, ty, *f, False)
    pen.outline(ink=hx('#1c2f2a')); trunk = {q for q, c in pen.px.items() if q[1] > ty + 4}
    for q in trunk:
        if pen.px[q] == hx('#1c2f2a') and any((q[0] + a, q[1]) in pen.px and pen.px[(q[0] + a, q[1])] in BARK for a in (1, -1)) or q[1] >= fy: pen.px[q] = hx('#38221a') if pen.px[q] == hx('#1c2f2a') else pen.px[q]
    crown = Pen(PW, PH)
    for f in order[:2:-1]: lay(crown, frond, tx, ty, *f, True)
    crown.outline(ink=hx('#17352b')); pen.px.update(crown.px)
    heart = Pen(PW, PH)
    if P['dates']:
        for a, b in ((-3, 4), (-1.2, 5.6), (1.4, 5), (3.2, 3.6)): heart.ball(tx + a, ty + b, 1.7, 1.9, DATES)
        heart.outline(ink=hx('#3a1c18'))
    pen.px.update(heart.px)
    for a, b, c in ((-3, 0, 3), (-2, -1, 4), (-1, 0, 4), (0, -1, 5), (1, 0, 3), (2, -1, 3), (3, 0, 2), (-2, 1, 2), (0, 1, 3), (1, 1, 2), (3, 1, 1), (-1, 2, 1), (-4, 1, 2)): pen.dot(tx + a, ty + b, FROND[c])   # where the fronds meet
    return pen
def palms():
    img = Image.new('RGBA', (PW * len(PALMS), PH), CLEAR)
    for i, P in enumerate(PALMS): palm(P).onto(img, i * PW, 0)
    return img

# ---- the bits: on the sand (dry grass twice, stones, a cactus, a bone, a thornbush), then on the rock (boulders, a crack, a dry bush) ----
STRAW = ramp('#6e5530', '#94753e', '#bb9a54', '#dcc07a')
STONE = ramp('#6a3a2c', '#935640', '#bb7a55', '#dba274', '#f0c598')
CACTUS = ramp('#24503f', '#357050', '#53935c', '#86b56c')
BONE = ramp('#a08c6c', '#cdbd98', '#ece1c2', '#fffaf0')
THORN = ramp('#4a3426', '#6e5038', '#94704c')
def tuft(pen, blades):
    for x, h, lean, t in blades:
        for k in range(h): pen.dot(x + lean * (k / h) ** 1.6 * 3, 13 - k, STRAW[max(0, min(3, t + (1 if k > h * 0.55 else 0) - (1 if k < 2 else 0)))])
    pen.outline(ink=hx('#7d5f36'))
def bits():
    def grass(p): tuft(p, [(5, 5, -1.2, 1), (6, 8, -.8, 2), (7, 7, -.1, 1), (8, 9, .3, 2), (9, 7, .9, 2), (10, 5, 1.2, 1)])
    def grass2(p): tuft(p, [(6, 4, -1.2, 1), (7, 6, -.4, 2), (8, 5, .5, 1), (9, 4, 1.1, 2)])
    def stones(p): p.ball(6, 11, 3.2, 2.5, STONE); p.ball(11, 12.4, 1.8, 1.4, STONE); p.outline(ink=hx('#5a3026'))
    def cactus(p):
        p.ball(7.5, 8.5, 2.6, 5.6, CACTUS); p.ball(3.6, 7.8, 1.5, 2.6, CACTUS); p.ball(11.8, 6.6, 1.5, 2.6, CACTUS)
        for x, y in ((4, 10), (5, 10), (11, 9), (10, 9)): p.dot(x, y, CACTUS[1])
        p.outline(ink=hx('#173a30'))
        for x, y in ((6, 5), (8, 7), (6, 9), (8, 11), (3, 7), (11, 6)): p.dot(x, y, hx('#e6efb4'))
        p.dot(7, 2, hx('#f07c88')); p.dot(8, 2, hx('#d9506a')); p.dot(7, 1, hx('#ffb0b0'))
    def bone(p):
        p.line(4, 12, 11, 9, BONE[2]); p.line(4, 13, 11, 10, BONE[1]); p.ball(3.5, 12.2, 1.6, 1.6, BONE); p.ball(12, 9.2, 1.7, 1.6, BONE); p.outline(ink=hx('#7a6248'))
    def thorn(p):
        for a, b, c, d in ((8, 13, 4, 6), (8, 13, 7, 4), (8, 13, 12, 6), (6, 9, 2, 9), (7, 8, 10, 3), (10, 9, 14, 9), (11, 7, 13, 3), (4, 7, 3, 4)): p.line(a, b, c, d, THORN[1])
        for x, y in ((4, 6), (7, 4), (12, 6), (2, 9), (10, 3), (14, 9), (13, 3), (3, 4)): p.dot(x, y, THORN[2])
        for x, y in ((8, 13), (8, 12), (7, 13)): p.dot(x, y, THORN[0])
    def boulders(p): p.ball(6.5, 9, 5, 4.4, STONE); p.ball(11.6, 11.3, 3, 2.5, STONE); p.line(6, 6, 8, 10, STONE[1]); p.outline(ink=hx('#4a2520'))
    def slab(p): p.ball(8, 10.4, 6.2, 3, STONE); p.ball(6.4, 7.8, 4, 2.2, STONE); p.outline(ink=hx('#4a2520'))
    def crack(p):
        for a, b, c, d in ((1, 6, 6, 8), (6, 8, 9, 6), (9, 6, 14, 10), (6, 8, 7, 13)): p.line(a, b + 1, c, d + 1, STONE[4]); 
        for a, b, c, d in ((1, 6, 6, 8), (6, 8, 9, 6), (9, 6, 14, 10), (6, 8, 7, 13)): p.line(a, b, c, d, STONE[0])
    def pool(p):   # sand the wind left in a hollow
        for x, y, rx, ry, c in ((8, 9, 6.4, 3.4, SAND[2]), (7.6, 9.4, 5.4, 2.5, SAND[3]), (7, 9, 3.2, 1.2, SAND[4])): p.ball(x, y, rx, ry, [c])
    list_ = [grass, grass2, stones, cactus, bone, thorn, boulders, slab, crack, pool]
    img = Image.new('RGBA', (16 * len(list_), 16), CLEAR)
    for i, f in enumerate(list_): p = Pen(16, 16); f(p); p.onto(img, i * 16, 0)
    return img

if __name__ == '__main__':
    all_ = dict(sand=sand, rock=rock, palms=palms, bits=bits)
    for k in sys.argv[1:] or all_: save_sheet(all_[k](), f'{OUT}/dunes-{k}.png')
