# Builds assets/sprites/woods.png: python3 tools/sprites/woods.py assets/sprites/woods.png [preview.png]
# The trees and undergrowth on the tree tiles of every outdoor map but the island, the dig site and the Dunes (roadmap 281), drawn
# sorted with everyone (render/woods.js, systems/jungle.js). 48 x 64 cells, a column per name in the order of
# WOODS_SHEET.names (src/data/sprites.js); the tree's own tile is the 16 x 16 at (16, 48), its feet near the bottom of it.
# Rows: spring, summer, autumn, winter. Original art. To paint it by hand, edit the PNG: this script then keeps it.
import sys
from artsrc import save_sheet
from carve import *
from thicket import limb, roots, FOOT, W, H

SPRING, SUMMER, AUTUMN, WINTER = range(4)
SNOW = ramp('#ffffff', '#f2f6f8', '#dde8ee', '#bccdd9', '#93a9ba')
OAKBARK = ramp('#b08a62', '#8a6844', '#6b4c32', '#4b3424', '#2f2119')
FIRBARK = ramp('#a8765a', '#845640', '#643f30', '#472c24', '#2d1c1a')
PALEBARK = ramp('#f6f2e8', '#dcd8cc', '#b8b4aa', '#87837e', '#4a4644')
# leaves by kind and season (none: bare)
def three(sp, su, au, wi=None): return [ramp(*sp.split()), ramp(*su.split()), ramp(*au.split()), wi and ramp(*wi.split())]
OAK = three('#a8d468 #74b04c #4a8a42 #306638 #1f452e', '#8cc45c #559a46 #357a3c #245a34 #183e2b', '#f0b850 #d48a38 #ac602c #7c4026 #4e2920')
BEECH = three('#c0e078 #8cc058 #5e9c48 #3e743c #284e30', '#9ccc64 #68a64c #43843e #2c6136 #1d432c', '#f4cc60 #dc9c3c #bc6e2e #8a4a28 #583020')
MAPLE = three('#b8dc74 #84b854 #569444 #386c3a #24492e', '#94c860 #5ea04a #3c7e3c #285c34 #1a402b', '#f49a58 #dc6838 #b8442e #862e2a #541f22')
BIRCH = three('#d0e88c #a0cc64 #70a84c #4a803e #305832', '#b4d870 #80b654 #559444 #386e3a #244c30', '#fce080 #ecbc4c #cc9034 #96642a #604020')
FIR = three(*['#7cb878 #4c8c5c #326c4e #224e40 #163430'] * 2, '#74ac6c #488454 #306648 #214a3c #16322e', '#7aa886 #50806a #386252 #274840 #1a302e')
PINE = three(*['#98c070 #64945a #446f4c #2f503e #1e352e'] * 2, '#94b468 #608a54 #426846 #2e4a3a #1e322c', '#8cb084 #5e8468 #446452 #304a40 #20322e')
YEW_ = three(*['#6ca068 #42784e #2c5a42 #1f4236 #152c28'] * 2, '#6c9860 #42704a #2c543e #1f3e34 #152a28', '#74987c #4c7460 #36584c #26423c #1a2c2c')
GNARL = three('#98b468 #688a4c #486a3e #334d32 #213428', '#7ca45c #507e48 #38603c #284630 #1b3026', '#c89a54 #a0703c #784c30 #543326 #35201d')
HOLLY = three(*['#a0cc8c #4c8c58 #2e6846 #1f4c38 #14322a'] * 3, '#a0c898 #508468 #346050 #244840 #18302e')
FRAMES = []
def frame(name):
    def add(fn): FRAMES.append((name, fn)); return fn
    return add

def noise(x, y, s): return ((x * 374761 + y * 668265 + s * 97 ^ (x * y * 31 + s)) * 1274126177 >> 9) % 1000 / 1000
def crown(c, clumps, pal, seed=1, gap=0.0):
    """clumps of leaves (x, y, rx, ry), back to front, lit from the top left; each throws a shadow on those behind it"""
    for n, (cx, cy, rx, ry) in enumerate(clumps):
        s = seed * 13 + n * 7
        for (x, y) in disc(cx + .7, cy + 1.6, rx + .3, ry + .2):
            if (x, y) in c.px: c.put(x, y, pal[4])
        for y in range(int(cy - ry - 1), int(cy + ry + 2)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                a, b = (x - cx) / rx, (y - cy) / ry; d = a * a + b * b; k = noise(x, y, s); tuft = noise((x + y // 2) // 3, y // 2, s + 5)
                if d > .8 + k * .28 or tuft < gap and d > .25: continue
                lit = .52 - .34 * a - .52 * b + (tuft - .5) * .5 + (k - .5) * .34
                c.put(x, y, pal[min(4, max(0, 4 - int(lit * 5)))])
def snowy(c, y1=99, deep=2, top=0):
    """snow on every upper edge above y1"""
    old = dict(c.px)
    for (x, y) in old:
        if top <= y <= y1 and (x, y - 1) not in old:
            wide = (x - 1, y) in old or (x + 1, y) in old
            for j in range(deep if wide else 1):
                if (x, y + j) in old: c.put(x, y + j, SNOW[0 if j == 0 else 2])
def caps(c, clumps, seed=1):   # snow lying on each clump
    for n, (cx, cy, rx, ry) in enumerate(clumps):
        for x in range(int(cx - rx), int(cx + rx + 1)):
            a = (x - cx) / rx
            if abs(a) > .86: continue
            t = cy - ry * math.sqrt(1 - a * a) * .92; d = ry * .7 * (1 - a * a) + noise(x // 2, n, seed) * 2.4
            for y in range(int(t) - 1, int(t + d) + 1):
                if (x, y) in c.px: c.put(x, y, SNOW[2 if y > t + d - 1.4 else 0 if a < .2 else 1])
def wood(c, bark, x, w, n, way=90, bend=0.0, forks=(), foot=True, seams=True):
    out = set(); limb(c, out, x, FOOT, way, n, w, bend, forks, tip=1 if forks else max(2, w * .6))
    if foot: roots(c, out, x, w)
    out = {q for q in out if q[1] <= FOOT and 1 <= q[0] <= W - 2}; c.solid(out, bark, .12)
    if seams:
        for (px, py) in sorted(out):
            if all((px + d, py) in out for d in (-1, 1)) and (px * 5 + py // 4 * 3) % 7 == 0: c.put(px, py, bark[4])
    return out
def dots(c, pal, n, seed, colours, big=False):   # flowers, berries or fruit among leaves
    spots = [q for q, v in sorted(c.px.items()) if v in pal[:4] and all((q[0] + a, q[1] + b) in c.px for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    c.R.seed(seed); c.R.shuffle(spots); put = []
    for (x, y) in spots:
        if len(put) == n: break
        if any(abs(x - a) + abs(y - b) < (4 if big else 3) for a, b in put): continue
        put.append((x, y)); c.put(x, y, colours[0])
        if big: c.put(x + 1, y, colours[1]); c.put(x, y + 1, colours[1]); c.put(x + 1, y + 1, colours[2])
        else: c.put(x, y + 1, colours[-1])
def tufts(c, x0, x1, n, s):
    for i in range(n):
        x = c.R.randint(x0, x1)
        for j in range(c.R.randint(2, 4)): c.put(x, FOOT - j, (SNOW if s == WINTER else ramp('#d8c070', '#b89c50', '#94803e', '#6e5e32', '#4a4028') if s == AUTUMN else MOSS)[3 if j == 0 else 2 if j < 2 else 1])
BLOSSOM = ramp('#ffffff', '#fbe9ee', '#f0c8d6', '#cf98ae', '#8e6478')
BERRY = [hexc('#f07050'), hexc('#a82c30')]

def broadleaf(kind, bark, trunk, clumps, seed, forks):
    """a leafy tree: trunk (x, w, n); its boughs show under the crown and are what is left of it in winter"""
    def draw(c, s):
        x, w, n = trunk; pal = kind[s]
        if s == WINTER:
            wood(c, bark, x, w, n, 90, 0, forks); snowy(c, 50, 1); return
        wood(c, bark, x, w, n - 10, 90, 0, tuple((a, t, k * .7) for a, t, k in forks[:2])); crown(c, clumps, pal, seed)
    return draw
# ---- tall: deep in a wood, or along its back ----
_oak = broadleaf(OAK, OAKBARK, (24, 7, 42), [(24, 24, 12, 9), (12, 30, 8, 7), (36, 29, 8, 7), (17, 19, 8, 7), (31, 18, 8, 7), (24, 33, 9, 6), (24, 13, 7, 5)], 3, ((.34, 52, .56), (.38, -54, .56), (.56, 36, .5), (.62, -38, .5), (.75, 24, .4)))
@frame('oak')
def oak(c, s): _oak(c, s); tufts(c, 16, 32, 5, s)
_beech = broadleaf(BEECH, ramp('#c4beb0', '#a09a8c', '#7c766c', '#58534e', '#38353a'), (24, 6, 46), [(24, 28, 11, 9), (15, 24, 7, 8), (33, 25, 7, 8), (20, 34, 7, 6), (30, 34, 7, 5), (24, 16, 9, 8), (22, 9, 5, 4)], 5, ((.4, 30, .5), (.44, -32, .5), (.6, 24, .5), (.66, -26, .45), (.8, 18, .4)))
@frame('beech')
def beech(c, s): _beech(c, s); tufts(c, 17, 31, 4, s)
def conifer(c, pal, top, foot, half, tiers, seed, s):
    """boughs in tiers, each hanging over the one below, ragged at the tips, dark underneath"""
    for t in range(tiers - 1, -1, -1):
        y0 = top + (foot - top) * t / tiers; y1 = top + (foot - top) * (t + 1) / tiers + 3; w1 = half * (.24 + .76 * (t + 1) / tiers); w0 = w1 * (.3 if t else .05)
        for y in range(int(y0), int(y1) + 1):
            k = max(0, (y - y0) / (y1 - y0)); w = w0 + (w1 - w0) * k ** .8
            for x in range(int(CX_ - w), int(CX_ + w) + 1):
                a = (x - CX_) / max(1, w); drop = noise(x // 2, t, seed) * 3.4 * k
                if y > y1 - drop - (1 - abs(a)) * 1.2: continue
                n = noise(x + y, (y - abs(x - 24) // 2) // 2, seed + t); lit = .62 - .32 * a - .55 * k + (n - .5) * .5
                c.put(x, y, pal[min(4, max(0, 4 - int(lit * 5)))])
        if s == WINTER:   # snow lying along each tier's boughs
            for x in range(int(CX_ - w1), int(CX_ + w1) + 1):
                a = abs(x - CX_) / w1; y = int(y0 + (y1 - y0) * (.34 + .5 * a) - 1)
                if noise(x // 3, t, seed + 9) < .2: continue
                for j in range(3 if a < .75 else 2):
                    if (x, y + j) in c.px: c.put(x, y + j, SNOW[0 if j == 0 and x < 27 else 1 if j < 2 else 3])
CX_ = 23.5
@frame('fir')
def fir(c, s): wood(c, FIRBARK, 24, 5, 14); conifer(c, FIR[s], 8, 56, 13, 7, 3, s)
@frame('fir2')
def fir2(c, s): wood(c, FIRBARK, 24, 4, 14); conifer(c, FIR[s], 14, 55, 10.5, 6, 8, s)
@frame('pine')
def pine(c, s):   # a bare red trunk under flat clouds of needles
    wood(c, FIRBARK, 23, 5, 44, 88, .1, ((.5, 56, .36), (.62, -58, .4), (.78, 48, .3)))
    cl = [(24, 26, 7, 3.6), (14, 29, 7, 4), (34, 24, 8, 4.4), (17, 19, 8, 4.6), (30, 15, 7.5, 4.4), (22, 11, 7, 4.6)]
    crown(c, cl, PINE[s], 7); s == WINTER and caps(c, cl, 4); tufts(c, 17, 31, 4, s)
@frame('gnarl')
def gnarl(c, s):   # an old twisted oak of the dark woods, lichen hanging from it
    wood(c, OAKBARK, 22, 9, 38, 100, -.7, ((.3, -52, .7), (.42, 50, .66), (.62, -30, .6), (.74, 40, .5)))
    if s != WINTER: crown(c, [(12, 27, 8, 6), (36, 25, 8, 6), (18, 18, 8, 6), (30, 16, 8, 6), (24, 26, 8, 5)], GNARL[s], 11, .12)
    else: snowy(c, 50, 1)
    for x, n in ((9, 7), (14, 5), (33, 8), (39, 5), (27, 6)):
        ys = [y for (a, y) in c.px if a == x and y < 44]
        if ys and s != WINTER:
            for j in range(n): c.put(x, max(ys) + 1 + j, ramp('#c4ceb4', '#9cab90', '#788a70', '#58694f', '#3c4a38')[min(3, 1 + j // 3)])
@frame('yew')
def yew(c, s):
    for x, way in ((21, 100), (26, 80), (24, 90)): wood(c, ramp('#b0785c', '#885444', '#643a34', '#452829', '#2b1a1e'), x, 5, 22, way, foot=x == 24)
    cl = [(24, 24, 11, 9), (12, 36, 8, 8), (36, 35, 8, 8), (16, 26, 8, 8), (32, 25, 8, 8), (24, 38, 10, 8), (24, 15, 8, 7)]
    crown(c, cl, YEW_[s], 13)
    if s == WINTER: caps(c, cl, 6)
    if s in (AUTUMN, WINTER): dots(c, YEW_[s], 9, 5, BERRY)
# ---- middling: one row in, or by itself in the open ----
_birch = broadleaf(BIRCH, PALEBARK, (24, 4, 38), [(24, 31, 7, 6), (17, 28, 6, 6), (31, 27, 6, 6), (23, 21, 7, 6), (29, 36, 5, 4), (18, 36, 4.5, 4)], 17, ((.42, 34, .45), (.5, -36, .45), (.68, 26, .4), (.76, -28, .36)))
@frame('birch')
def birch(c, s):
    _birch(c, s)
    for y in range(40, FOOT, 4): c.put(23 + y % 3, y, PALEBARK[4]); c.put(24 + y % 3 - (y % 8 == 0), y, PALEBARK[4])
    tufts(c, 18, 30, 4, s)
_maple = broadleaf(MAPLE, OAKBARK, (24, 5, 36), [(24, 30, 10, 7), (15, 35, 7, 6), (33, 34, 7, 6), (19, 26, 7, 6), (29, 25, 7, 6), (24, 38, 8, 4.5)], 19, ((.36, 46, .5), (.4, -48, .5), (.62, 30, .45), (.68, -32, .42)))
@frame('maple')
def maple(c, s): _maple(c, s); tufts(c, 17, 31, 4, s)
@frame('thorn')
def thorn(c, s):   # hawthorn, bent over by the wind: may in spring, haws in autumn
    wood(c, OAKBARK, 21, 5, 30, 76, .4, ((.4, 56, .6), (.46, -50, .6), (.7, -34, .5), (.74, 40, .4)))
    if s == WINTER: snowy(c, 50, 1); return
    crown(c, [(26, 34, 9, 5), (15, 37, 6, 4.5), (35, 33, 7, 5), (20, 31, 8, 5), (30, 27, 8, 5)], OAK[SUMMER] if s != AUTUMN else GNARL[s], 23, .08)
    if s == SPRING: dots(c, OAK[SUMMER], 34, 3, BLOSSOM[:3], True)
    if s == AUTUMN: dots(c, GNARL[s], 16, 3, BERRY)
    tufts(c, 16, 30, 4, s)
@frame('spruce')
def spruce(c, s): wood(c, FIRBARK, 24, 4, 10); conifer(c, FIR[s], 22, 57, 10.5, 5, 14, s)
# ---- low: where somebody can stand behind it ----
def bush(c, pal, clumps, s, seed, bark=OAKBARK, bare=False, gap=0.0, stem=1.0):
    """stems from one root under a mound of leaves; bare: only the stems in winter; stem: their length, of a full bush's"""
    for x, way, n in ((22, 118, 15), (26, 62, 15), (24, 92, 17), (23, 104, 16), (25, 76, 16)): wood(c, bark, x, 1.6, round(n * stem), way, 0, ((.5, 26, .5), (.6, -28, .5)) if bare and s == WINTER else (), foot=False, seams=False)
    if s == WINTER and bare: snowy(c, 59, 1); return
    crown(c, clumps, pal, seed, gap); s == WINTER and caps(c, clumps, seed)
@frame('hazel')
def hazel(c, s): bush(c, BEECH[s], [(24, 48, 10, 8), (15, 52, 6, 6), (33, 52, 6, 6), (20, 45, 6, 5), (29, 46, 6, 5), (24, 54, 9, 5)], s, 29, bare=True); s == AUTUMN and dots(c, BEECH[s], 6, 2, [hexc('#f4e0a8'), hexc('#8a5a30')])
@frame('holly')
def holly(c, s):
    cl = [(24, 42, 6, 5), (24, 49, 9, 7), (17, 54, 6, 5), (31, 54, 6, 5), (24, 55, 8, 5)]; bush(c, HOLLY[s], cl, s, 31); dots(c, HOLLY[s], 13 if s in (AUTUMN, WINTER) else 4, 7, BERRY)
@frame('elder')
def elder(c, s):   # its flat heads of flowers, then of berries
    cl = [(24, 47, 9, 7), (15, 50, 6, 6), (33, 49, 6, 6), (20, 54, 8, 5), (29, 55, 8, 5)]; bush(c, MAPLE[s] if s != AUTUMN else BIRCH[s], cl, s, 37, bare=True)
    heads = {SPRING: ramp('#fffdf0', '#f6efd0', '#dccf9c'), SUMMER: ramp('#fffdf0', '#f6efd0', '#dccf9c')}.get(s)
    if s == AUTUMN: dots(c, BIRCH[s], 12, 3, [hexc('#5a3c70'), hexc('#2c2040')])
    if heads:
        for x, y in ((14, 46), (22, 42), (31, 45), (18, 52), (28, 51), (35, 52)): c.rect(x - 2, y, 5, 2, heads[1]); c.rect(x - 1, y - 1, 3, 1, heads[0]); c.rect(x - 1, y + 2, 3, 1, heads[2])
def fronds(c, s, arcs, wide):
    """arching fronds (from x, to x, how high), back to front; wide: px of leaf either side"""
    pal = [BIRCH[SPRING], BEECH[SUMMER], ramp('#e8b060', '#c07c3c', '#94552c', '#663824', '#40241c'), ramp('#c8a078', '#98704c', '#6e4e38', '#4c362a', '#30231e')][s]
    for x0, x1, top in arcs:
        n = 26 if wide > 4 else 18
        for i in range(n):
            k = i / (n - 1); x = x0 + (x1 - x0) * k; y = FOOT - 2 - top * (1.7 * k - .9 * k * k) * 1.2
            z = round(wide * math.sin(math.pi * min(1, k * .9 + .12)))
            for d in (-1, 1):
                for j in range(1, z + 1):
                    if i % 2 == 0: c.put(round(x + d * j), round(y + j * .55), pal[(1 if d < 0 else 2) + (j == z)])
                    else: c.put(round(x + d * j), round(y + j * .55), pal[3 if j < z else 4])
            c.put(round(x), round(y), pal[0 if k > .4 else 2])
    s == WINTER and snowy(c, 56, 1)
@frame('bracken')
def bracken(c, s): fronds(c, s, ((24, 24, 24), (22, 14, 21), (26, 34, 21), (21, 8, 13), (27, 40, 13), (23, 19, 17), (25, 30, 17), (22, 11, 7), (26, 37, 7)), 4.2)   # to the waist, rust in autumn, brown under the snow
@frame('sapling')
def sapling(c, s): conifer(c, FIR[s], 37, 58, 8, 4, 20, s); c.rect(23, 58, 2, 4, FIRBARK[3])
@frame('gorse')
def gorse(c, s):
    cl = [(24, 49, 9, 7), (14, 53, 6, 5), (34, 53, 6, 5), (24, 55, 10, 5)]; bush(c, PINE[s], cl, s, 41); dots(c, PINE[s], [34, 14, 8, 10][s], 4, ramp('#fff09a', '#f4c83c', '#c8902a'), s == SPRING)
@frame('briar')
def briar(c, s):   # wild roses over their own thorned canes, hips after
    cl = [(23, 48, 10, 7), (13, 52, 6, 6), (35, 51, 7, 6), (24, 55, 11, 5)]; bush(c, OAK[s] if s != WINTER else None, cl, s, 43, ramp('#b07a68', '#8a5648', '#643c38', '#45292a', '#2c1a1e'), True)
    for x0, x1, top in ((10, 27, 5), (22, 41, 6)):
        for i in range(31):
            k = i / 30; x, y = round(x0 + (x1 - x0) * k), round(46 + 6 * k - top * 4 * k * (1 - k)); c.put(x, y, hexc('#8a5648')); i % 5 == 2 and c.put(x, y - 1, hexc('#c89a80'))
    if s in (SPRING, SUMMER): dots(c, OAK[s], 11 if s == SUMMER else 6, 3, ramp('#ffd8e4', '#f088ac', '#b84a78'), True)
    elif s == AUTUMN: dots(c, OAK[s], 14, 3, BERRY)
# ---- the maze: hedges clipped square, one tile running into the next ----
def hedge(c, s, seed, run=False):
    """run: it goes on towards you, so only its top shows"""
    pal = YEW_[s]
    def dust(x, y):   # a dusting only: under deep snow a hedge's top looks like the path beside it
        if noise((x + y) // 3, y // 2, seed + 3) < .3: c.put(x, y, SNOW[1 if noise(x, y, seed) < .6 else 3])
    for y in range(37, 62):
        for x in range(16, 32):
            n, m = noise(x // 2, y // 2, seed), noise(x, y, seed); up = y < 48 or run
            c.put(x, y, pal[(1 if n > .62 else 0 if n > .52 and m > .5 else 2) if up else 4 if y > 58 else 3 if n > .34 else 4 if m > .5 else 2])
    if run and s == WINTER:
        for y in range(37, 62):
            for x in range(16, 32): dust(x, y)
    for x in range(16, 32) if not run else ():
        c.put(x, 47, pal[0 if noise(x // 2, 1, seed) > .3 else 1]); c.put(x, 48, pal[3])
        if s == WINTER:
            for y in range(37, 48): dust(x, y)
            if noise(x // 2, 5, seed) > .4: c.put(x, 48, SNOW[3])
@frame('hedge')
def hedge1(c, s): hedge(c, s, 3)
@frame('hedge2')
def hedge2(c, s): hedge(c, s, 8); s != WINTER and [c.put(x, y, YEW_[s][4]) for x, y in ((21, 52), (22, 52), (21, 53), (26, 56), (27, 56))]
@frame('hedgerun')
def hedgerun(c, s): hedge(c, s, 5, True)
# ---- low and no wider than its tile: for paths one tile wide ----
@frame('fern')
def fern(c, s): fronds(c, s, ((24, 24, 14), (23, 19, 12), (25, 29, 12), (23, 16, 7), (25, 32, 7), (24, 21, 9), (24, 27, 9)), 2.4)
@frame('bilberry')
def bilberry(c, s):
    cl = [(24, 53, 6, 5), (19, 56, 4.5, 4), (29, 56, 4.5, 4), (24, 57, 7, 4)]; bush(c, HOLLY[s] if s != AUTUMN else MAPLE[s], cl, s, 47, stem=.45); s in (SUMMER, AUTUMN) and dots(c, HOLLY[s] if s != AUTUMN else MAPLE[s], 9, 3, [hexc('#8c94dc'), hexc('#3a3c7c')])
@frame('dogrose')
def dogrose(c, s):
    cl = [(24, 52, 6.5, 5), (18, 56, 4.5, 4), (30, 56, 4.5, 4), (24, 57, 7, 4)]; pal = OAK[s] if s != WINTER else GNARL[SUMMER]; bush(c, pal, cl, s, 53, stem=.45)
    if s in (SPRING, SUMMER): dots(c, pal, 4 if s == SPRING else 6, 3, ramp('#ffd8e4', '#f088ac', '#b84a78'), True)
    else: dots(c, pal, 7, 3, BERRY)

def cells(frames=FRAMES):
    out = []
    for s in range(4):
        for i, (name, fn) in enumerate(frames):
            c = Cell(W, H, i * 7 + 5); fn(c, s)
            if not name.startswith('hedge'): c.outline(bottom=False)
            out.append(c)
    return out
def sheet_of(cs, wide, path, look=None):   # the woods', the alders' (alders.py) and the fruit trees' (trees.py)
    img = sheet(cs, wide, W, H); save_sheet(img, path)
    if look: preview(img, look, 3)
if __name__ == '__main__': sheet_of(cells(), len(FRAMES), sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/woods.png', sys.argv[2] if len(sys.argv) > 2 else None)
