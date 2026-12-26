# Builds assets/sprites/crops.png (301): python3 tools/sprites/crops.py assets/sprites/crops.png [preview.png]
# A row a crop, in the order of CROPS_SHEET.order (src/data/sprites.js); columns seed, sprout, young, grown, ripe, dead
# and item (what you pick, as the Bag and the shops show it, in the lower half of its frame). Frames are 16 x 32: the
# crop stands on its tile, the frame's lower half, and may rise into the one behind it.
#
# Every crop is drawn by a function of its own, at(p, k): k 1 sprout, 2 young, 3 grown (all but its harvest), 4 ripe;
# item(p) is the picked thing on 16 x 16. They share only the brushes below: leaves along a curve and bodies by the
# widths of their rows, lit from the top left. This is a first drawing: paint any frame in crops.png by hand after, and
# a rebuild keeps it (art/README.md) and draws only the crops added since at the end of the order.
import json, math, os, re, sys
from PIL import Image
from artsrc import ROOT, save_sheet
from carve import hexc, mix, ramp

W, H, COLS = 16, 32, ['seed', 'sprout', 'young', 'grown', 'ripe', 'dead', 'item']
GROUND = 29   # the last row of a plant: one under it is left for its outline
INK = hexc('#1c2a1e')

# lit, light, body, shade, deep
LEAF = ramp('#b8e070', '#86c650', '#57a03e', '#3a7a38', '#275732')
LIME = ramp('#e0f290', '#b6dc62', '#8abf48', '#5f963c', '#3f6c34')
DARK = ramp('#8cc266', '#5a9c4a', '#3c7a40', '#2a5a38', '#1e4030')
BLUE = ramp('#c4e4d4', '#92c4b0', '#669e90', '#477a74', '#30565a')
GREY = ramp('#d8e4c8', '#aec4a4', '#84a084', '#5e7c68', '#425a50')
STRAW = ramp('#fff0b0', '#f2d478', '#d9ae4c', '#ac7c34', '#7a5428')
CANE = ramp('#e2bc84', '#c0925a', '#94683c', '#6a4628', '#48301e')
WITHER = ramp('#c8ac7c', '#a4845a', '#806242', '#5c4430', '#402e24')
CREAM = ramp('#fffdf0', '#f6eeda', '#e2d6bc', '#bcab8e', '#8c7c66')
RED = ramp('#ffb09a', '#f2604e', '#d23a3a', '#a02432', '#6c182a')
ORANGE = ramp('#ffd890', '#fba648', '#e97e24', '#b85618', '#803614')
GOLD = ramp('#fff6b0', '#fbdc58', '#ecb52c', '#bc801c', '#845214')
VIOLET = ramp('#dcb4ee', '#a86cc8', '#7c449e', '#562c74', '#381c50')
NIGHT = ramp('#a49cd8', '#62548e', '#40335f', '#2a2044', '#1a1430')
PINK = ramp('#ffd4e0', '#fa92b4', '#e0547f', '#ac3260', '#742044')
SKY = ramp('#d4e6ff', '#94b8fa', '#5c86e4', '#3c5cb8', '#283c84')
WHITE = ramp('#ffffff', '#fbf8ee', '#e8e2d2', '#c0b8a8', '#8e8678')

class Plant:
    def __init__(s, w=W, h=H): s.w, s.h, s.px = w, h, {}
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.px[(x, y)] = c
    def dots(s, spots, c):
        for x, y in spots: s.put(x, y, c)
    def over(s, cells):
        """a part in front of what is there: what it hides darkens just below and right of it, so the two read apart"""
        for (x, y) in cells:
            for q in ((x + 1, y), (x, y + 1)):
                if q not in cells and q in s.px: s.px[q] = mix(s.px[q], INK, 0.42)
        for (x, y), c in cells.items(): s.put(x, y, c)
    def body(s, cx, y, widths, pal, lean=0.0, ribs=0, glint=True):
        """a solid thing by the widths of its rows, from row y down, lit as round; ribs: grooves down it"""
        n, cells = len(widths), {}
        for j, w in enumerate(widths):
            x0 = round(cx - w / 2 + lean * j + 1e-6)
            for i in range(w):
                nx = (i + 0.5) / w * 2 - 1; ny = (j + 0.5) / n * 2 - 1
                lit = -0.62 * nx - 0.7 * ny + 0.25 * (1 - nx * nx - ny * ny)
                t = 0 if lit > 0.86 else 1 if lit > 0.34 else 2 if lit > -0.3 else 3 if lit > -0.86 else 4
                if not glint: t = max(1, t)
                if ribs and w > 4 and abs(math.sin((nx * 0.98) * ribs * math.pi / 2)) < 0.3 and t < 4: t += 1
                cells[(x0 + i, y + j)] = pal[t]
        s.over(cells); return cells
    def blade(s, x0, y0, x1, y1, w, pal, bend=0.0, fat=0.45, rib=True):
        """a leaf from its foot to its tip, w wide where it is fattest (fat of the way along), its middle pushed aside by bend"""
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1
        qx, qy = mx - dy / L * bend, my + dx / L * bend
        pts = []
        for k in range(33):
            t = k / 32; a, b, c = (1 - t) ** 2, 2 * t * (1 - t), t * t
            pts.append((a * x0 + b * qx + c * x1, a * y0 + b * qy + c * y1, t))
        cells = {}
        for y in range(int(min(p[1] for p in pts) - w) - 1, int(max(p[1] for p in pts) + w) + 2):
            for x in range(int(min(p[0] for p in pts) - w) - 1, int(max(p[0] for p in pts) + w) + 2):
                px, py, t = min(pts, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2); d = math.hypot(px - x, py - y)
                half = w / 2 * (math.sin(math.pi * min(1, t / fat) / 2) if t < fat else math.cos(math.pi * (t - fat) / (1 - fat) / 2)) ** 0.7
                if d > max(0.5, half): continue
                side = (x - px) * -0.6 + (y - py) * -0.8   # towards the light
                tone = 1 if side > 0.35 else 3 if side < -0.35 else 2
                if rib and w >= 3 and d < 0.5 and 0.1 < t < 0.85: tone = 0
                if t < 0.12: tone = 3
                cells[(x, y)] = pal[tone]
        s.over(cells); return cells
    def stem(s, pts, pal, w=1):
        cells = {}
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for k in range(int(n) + 1):
                x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)
                for d in range(w): cells[(x + d, y)] = pal[1 if d == 0 and w > 1 else 2 if d == 0 else 3]
        s.over(cells)
    def art(s, x, y, rows, **pals):
        """letters: 0 to 4 a tone of `leaf`, a to e a tone of `f`, v to z of `g`; . nothing"""
        cells = {}
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in '. ': continue
                k, base = ('leaf', '0') if ch in '01234' else ('f', 'a') if ch in 'abcde' else ('g', 'v')
                cells[(x + i, y + j)] = pals.get(k, LEAF)[ord(ch) - ord(base)]
        s.over(cells)
    def outline(s):
        out = {}
        for (x, y), c in s.px.items():
            for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
                if q in s.px or not (0 <= q[0] < s.w and 0 <= q[1] < s.h): continue
                k = mix(c, INK, 0.78)
                if q not in out or sum(k) < sum(out[q]): out[q] = k
        s.px.update(out); return s

G = GROUND
# ---- Leaves and small parts, as letters ----
TREFOIL = ['.01.01.', '0121123', '1223233', '.232332', '..3.3..']
VINE = ['..0.1..', '.01121.', '0112122', '1122232', '.12332.', '..233..', '...3...']      # a lobed vine leaf
VINE_S = ['.0.1.', '01122', '11232', '.133.']
HEART = ['.0.1.', '01122', '11232', '.123.', '..3..']
OVAL = ['.01.', '0122', '1223', '.33.']
TINY = ['01', '23']

SEEDLEAF = {   # what a seed puts up first, by family: (rows, their left edge, the stalk's top)
  'pair': (['01...12', '1220122', '.233223', '...33..'], 4, 3),             # two plain seed leaves
  'round': (['.01...12.', '01220112', '12232123', '.33.323.'], 3, 3),       # broad ones: gourds, vines
  'lobed': (['.0...1.', '011.112', '1223223', '.23.23.', '...3...'], 4, 4), # with the first true leaves cut
  'heart': (['..01...', '.01220.', '0123112', '.332123', '....33.'], 4, 4), # one over the other: beans, buckwheat
}
def sprout(p, pal, tall=0, kind='pair', stalk=None):
    rows, x, up = SEEDLEAF[kind]; top = G - up - tall - 1
    p.stem([(7, G), (7, top + len(rows) - 2)], stalk or pal); p.art(x, top, rows, leaf=pal)
def tuft(p, tips, pal, w=2, foot=(7.5, G), bend=1.2, **k):
    """leaves from one foot, back ones first"""
    for (x, y) in tips: p.blade(foot[0] + (x - 7.5) * 0.12, foot[1], x, y, w, pal, bend * (1 if x > 7.5 else -1 if x < 7.5 else 0), **k)
def fern(p, x0, y0, x1, y1, pal):
    """a feathery leaf: a rib with barbs either side"""
    n = max(abs(x1 - x0), abs(y1 - y0)); cells = {}
    for k in range(n + 1):
        x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n); cells[(x, y)] = pal[2]
        if k > n * 0.35 and k % 2 == 0:
            for d in (-1, 1): cells[(x + d, y - (abs(x1 - x0) < 3) * 0)] = pal[1 if d < 0 else 3]
            if k > n * 0.5 and k < n: cells[(x - 2, y - 1)] = pal[1]; cells[(x + 2, y - 1)] = pal[2]
    cells[(x1, y1)] = pal[0]; p.over(cells)
def stake(p, x, top, pal=CANE): p.stem([(x, G), (x, top)], pal)
def trellis(p, top):
    """two poles and the wires between them"""
    stake(p, 2, top); stake(p, 13, top)
    for y in range(top + 2, G - 3, 6): p.stem([(2, y), (13, y)], CANE)

# ---- Roots: the shoulder of each shows over the soil ----
def turnip(p, k):
    if k == 1: return sprout(p, LEAF)
    if k == 2: return tuft(p, [(3, 24), (12, 24), (5, 21), (10, 21)], LEAF, 3)
    if k == 4: p.body(7.5, 23, [6, 8, 10, 10, 10, 8, 6], TURNIP)
    f = (7.5, 24 if k == 4 else G); u = 0 if k == 4 else 3
    tuft(p, [(2, 19 + u), (13, 19 + u), (4, 14 + u), (11, 14 + u), (7.5, 13 + u)], LEAF, 3.6, f)
    if k == 3: p.body(7.5, 27, [5, 6, 5], TURNIP)
TURNIP = ramp('#f6d8fa', '#d08cdc', '#a858b4', '#7c3c8c', '#542862')
def turnip_i(p):
    tuft(p, [(3, 2), (12, 2), (5, 0.5), (10, 1)], LEAF, 3, (7.5, 6), .8)
    p.body(7.5, 5, [6, 10, 12, 12], TURNIP); c = p.body(7.5, 8, [12, 12, 10, 8, 4, 2], CREAM, glint=False)
    p.dots([(4, 8), (6, 8), (9, 8), (11, 8)], TURNIP[2]); p.stem([(7, 13), (7, 14)], CREAM)
    p.dots([(3, 6), (4, 6), (3, 7)], TURNIP[0])

def radish(p, k):
    if k == 1: return sprout(p, LIME, 0, 'round')
    up = 3 * (k == 4)
    if k == 4: [p.body(x, y, [3, 5, 5, 4, 2], RADISH) for x, y in ((3.5, 25), (11.5, 25), (7.5, 25))]
    for x, y, b in {2: [(3, 24, -1), (12, 24, 1), (7.5, 21, 0)], 3: [(2, 23, -1), (13, 23, 1), (4, 18, -1), (11, 18, 1), (7.5, 16, 0)], 4: [(2, 21, -1), (13, 21, 1), (4, 16, -1), (11, 16, 1), (7.5, 14, 0)]}[k]: p.blade(7.5, G - up, x, y, 4, LIME, b, .68)
    if k == 3: p.body(7.5, 27, [4, 5, 4], RADISH)
RADISH = ramp('#ffc4cc', '#f4617a', '#d8304e', '#a01c3c', '#6c122c')
def radish_i(p):
    for x, y, t in ((4.5, 7, 3), (11, 8, 12), (7.5, 9, 7.5)): p.blade(x + 0.5, y, t, y - 6.5, 3.4, LIME, 0, .6)
    for x, y in ((4.5, 6), (11, 7), (7.5, 8)): p.body(x, y, [3, 5, 5, 5, 3], RADISH); p.dots([(round(x - .5), y + 5)], CREAM[1])

def carrot(p, k):
    if k == 1: p.stem([(7, G), (7, 25)], LEAF); fern(p, 7, 27, 4, 24, LEAF); return fern(p, 7, 27, 11, 24, LEAF)
    t = {2: [(3, 23), (12, 23), (7, 20)], 3: [(2, 20), (13, 20), (5, 16), (10, 17), (7, 15)], 4: [(2, 18), (13, 18), (4, 14), (11, 14), (7, 12)]}[k]
    for x, y in t: fern(p, 7, G - 3 * (k == 4), x, y, LEAF)
    if k > 2: p.body(7.5, 27 if k == 3 else 25, [4, 4, 3] if k == 3 else [5, 6, 6, 5, 4], ORANGE); p.dots([(6, 27), (7, 27)] if k == 4 else [], ORANGE[3])
def carrot_i(p):
    for x, y in ((9, 0), (14, 1), (15, 5), (12, 0)): fern(p, 11, 5, x, y, LEAF)
    for d, (cx, w) in enumerate([(11, 4), (10.5, 5), (9.5, 6), (8.5, 6), (7.5, 6), (6.5, 5), (5.5, 4), (4.5, 4), (3.5, 3), (2.5, 2), (1.5, 1)]):
        for i in range(w): p.put(round(cx - w / 2) + i, 4 + d, ORANGE[0 if i == 1 and 1 < d < 6 else 1 if i < w * .4 else 2 if i < w * .75 else 3])
    p.dots([(9, 7), (10, 7), (7, 9), (5, 11), (6, 11)], ORANGE[3])

def beet(p, k):
    if k == 1: return sprout(p, DARK, 0, 'pair', RED)
    t = {2: [(3, 24), (12, 24), (7.5, 21)], 3: [(2, 21), (13, 21), (5, 17), (10, 17)], 4: [(2, 18), (13, 18), (4.5, 14), (10.5, 14), (7.5, 13)]}[k]
    if k == 4: p.body(7.5, 24, [6, 9, 9, 8, 6], BEET)
    for x, y in t:
        p.blade(7.5, G - 5 * (k == 4), x, y, 4, DARK, 1 if x > 8 else -1, .62, rib=False); fx, fy = 7.5 + (x - 7.5) * .75, G - 5 * (k == 4); p.stem([(7.5 + (x > 8) * .6, fy), (7.5 + (x - 7.5) * .8, fy + (y - fy) * .72)], RED)
    if k == 3: p.body(7.5, 27, [5, 6, 5], BEET)
BEET = ramp('#f09ab4', '#c04a70', '#8e2850', '#661a40', '#441030')
def beet_i(p):
    for x, y in ((3, 1), (12, 1), (7.5, 0)): p.blade(7.5, 7, x, y, 3.8, DARK, 0, .62, False); p.stem([(7.5, 6), (7.5 + (x - 7.5) * .6, 6 + (y - 6) * .7)], RED)
    p.body(7.5, 5, [5, 9, 11, 11, 11, 9, 7, 4, 2], BEET); p.stem([(7, 14), (8, 15)], BEET)

def celeriac(p, k):
    if k == 1: return sprout(p, LEAF, 0, 'lobed')
    n = {2: [(4, 24), (11, 24), (7, 22)], 3: [(3, 21), (12, 21), (5, 18), (10, 18)], 4: [(2, 18), (13, 18), (5, 14), (10, 14), (7, 16)]}[k]
    if k == 4: p.body(7.5, 24, [7, 10, 11, 10, 8], ROOTY); p.dots([(4, 26), (7, 27), (10, 26), (6, 25), (9, 28)], ROOTY[4])
    for x, y in n: p.stem([(7 + (x > 7), G - 5 * (k == 4)), (x, y + 1)], LIME); p.art(x - 2, y - 2, ['.0.1.', '01212', '12.23'], leaf=LEAF)
    if k == 3: p.body(7.5, 27, [6, 8, 6], ROOTY)
ROOTY = ramp('#fbf2d0', '#e2d2a4', '#c0aa78', '#907a52', '#625038')
def celeriac_i(p):
    for x in (5, 7, 10): p.stem([(7, 5), (x, 2)], LIME, 2)
    p.art(3, 0, ['.0.', '012', '.2.'], leaf=LEAF); p.art(9, 0, ['.01.', '0122', '.23.'], leaf=LEAF)
    p.body(7.5, 4, [6, 10, 12, 13, 13, 12, 11, 8, 6], ROOTY); p.dots([(4, 8), (5, 8), (8, 7), (11, 9), (7, 10), (3, 9), (9, 11)], ROOTY[3]); p.dots([(5, 13), (6, 14), (8, 13), (9, 14), (10, 12), (11, 13)], ROOTY[3])

def tubes(p, k, pal, n):
    for x, y, b in n: p.blade(7.5 + (x - 7.5) * .15, G - 4 * (k == 4), x, y, 2, pal, b, .3, rib=False)
def onion(p, k):
    if k == 1: return tubes(p, k, DARK, [(6, 23, 0), (9, 24, 0)])
    if k == 4: p.body(7.5, 23, [4, 8, 10, 10, 9, 7], ONION); p.dots([(5, 26), (5, 27), (9, 25), (9, 26), (9, 27)], ONION[3])
    tubes(p, k, DARK, {2: [(4, 21, -1), (11, 21, 1), (7.5, 19, 0)], 3: [(3, 18, -2), (12, 18, 2), (6, 15, 0), (9, 14, 0)], 4: [(1.5, 19, -3), (13.5, 20, 3), (5, 14, -1), (10, 13, 1), (7.5, 15, 0)]}[k])
    if k == 3: p.body(7.5, 27, [4, 6, 5], ONION)
ONION = ramp('#fac4dc', '#d06a98', '#a33e6c', '#762850', '#4e1a38')
def onion_i(p):
    p.stem([(7, 4), (7, 1)], STRAW, 2); p.dots([(6, 1), (9, 0)], STRAW[2])
    p.body(7.5, 3, [2, 4, 8, 11, 12, 12, 12, 11, 9, 5], ONION); p.dots([(4, 7), (4, 8), (4, 9), (5, 11), (7, 5), (7, 6), (10, 6), (10, 7), (10, 8), (10, 9), (9, 11)], ONION[3]); p.dots([(6, 13), (8, 13), (7, 14), (9, 13)], CREAM[2])

def garlic(p, k):
    if k == 1: return tubes(p, k, BLUE, [(5, 24, 0), (9, 23, 0)])
    tips = {2: [(3, 23), (12, 23), (7.5, 20)], 3: [(2, 21), (13, 21), (4, 17), (11, 17), (7.5, 15)], 4: [(1.5, 21), (13.5, 21), (3, 16), (12, 16), (6, 13), (9, 13)]}[k]
    if k == 4: p.body(7.5, 24, [4, 7, 9, 9, 7], WHITE, ribs=3)
    tuft(p, tips, BLUE, 2, (7.5, G - 4 * (k == 4)), 1.5, rib=False)
    if k == 3: p.body(7.5, 27, [4, 5, 4], WHITE)
def garlic_i(p):
    p.stem([(8, 4), (9, 0)], CREAM, 2); p.body(7.5, 3, [3, 5, 9, 11, 12, 13, 13, 12, 10, 6], WHITE)
    for x, d in ((4, -1), (7, 0), (10, 1)): p.stem([(7 + d, 5), (x, 8), (x, 11), (7 + d, 12)], GARLIC)
    p.dots([(6, 13), (7, 13), (8, 13), (9, 13)], CREAM[3])
GARLIC = ramp('#e8dcec', '#dcc8e0', '#c0a4c8', '#9c80a8', '#705a80')

def potato(p, k):
    if k == 1: return sprout(p, DARK, 0, 'lobed')
    for x, y in {2: [(3, 23), (9, 23), (6, 20)], 3: [(1, 22), (10, 22), (3, 18), (9, 17), (5, 20), (6, 15)], 4: [(1, 20), (10, 20), (2, 16), (10, 15), (5, 18), (6, 13)]}[k]:
        p.stem([(7, G - 3 * (k == 4)), (x + 2, y + 2)], DARK); p.art(x, y, ['.01.', '0122', '1223', '.33.'], leaf=DARK)
    if k == 3: p.art(5, 14, ['.a.', 'awa', '.a.'], f=WHITE, g=GOLD); p.art(10, 16, ['.a.', 'awa', '.a.'], f=WHITE, g=GOLD)
    if k == 4: p.body(4, 25, [3, 5, 5, 4], SPUD); p.body(11, 26, [4, 5, 4], SPUD); p.body(7.5, 25, [4, 6, 6, 6, 4], SPUD); p.dots([(6, 27), (8, 28), (3, 27), (11, 27)], SPUD[3])
SPUD = ramp('#fbe4b0', '#e2bc7c', '#c0935a', '#906a40', '#62462e')
def potato_i(p):
    p.body(10, 2, [4, 6, 8, 8, 8, 6], SPUD); p.dots([(9, 4), (12, 5)], SPUD[4]); p.body(6.5, 6, [5, 9, 11, 12, 12, 11, 9, 5], SPUD); p.dots([(4, 9), (8, 8), (6, 11), (10, 10)], SPUD[4]); p.dots([(5, 9), (9, 8), (7, 11), (11, 10)], SPUD[1])

def sweetpotato(p, k):
    if k == 1: return sprout(p, SWEETLEAF, 0, 'heart', VIOLET)
    spots = {2: [(2, 24), (9, 24), (5, 21)], 3: [(0, 25), (10, 25), (2, 21), (8, 20), (5, 23)], 4: [(1, 21), (10, 21), (3, 17), (8, 17), (5, 20)]}[k]
    for x, y in spots: p.stem([(7, G - 2), (x + 2, y + 2)], VIOLET); p.art(x, y, HEART, leaf=SWEETLEAF)
    if k == 4: p.body(4, 25, [4, 6, 5, 3], YAM); p.body(11, 25, [4, 6, 5, 3], YAM); p.body(7.5, 25, [4, 5, 5, 4, 2], YAM)
SWEETLEAF = ramp('#a8d86c', '#74b450', '#4c8c48', '#40603f', '#38423a')
YAM = ramp('#ffc4a0', '#e88860', '#c65c40', '#943c34', '#642828')
def sweetpotato_i(p):
    for d, (cx, w) in enumerate([(13, 2), (12, 4), (11, 6), (10, 7), (9, 8), (8, 9), (7, 9), (6, 9), (5, 8), (4, 7), (3, 4), (2, 2)]):
        for i in range(w): p.put(round(cx - w / 2) + i, 2 + d, YAM[0 if i == 2 and 3 < d < 7 else 1 if i < w * .4 else 2 if i < w * .75 else 3])
    p.dots([(8, 7), (9, 7), (5, 10), (10, 5), (7, 11)], YAM[4]); p.dots([(0, 14), (15, 1), (14, 1)], YAM[3])

# ---- Fruit on the ground, among their leaves ----
def gourd(leaf, bloom, ripe):
    def at(p, k):
        if k == 1: return sprout(p, leaf, 0, 'round')
        for x, y in {2: [(2, 24), (8, 23), (5, 20)], 3: [(0, 24), (9, 24), (1, 19), (8, 19), (5, 16)], 4: [(0, 18), (9, 18), (5, 15)]}[k]:
            p.stem([(7, 27), (x + 3, y + 3)], leaf); p.art(x, y, VINE, leaf=leaf)
        if k == 3: p.art(6, 22, ['.a.a.', 'abwba', '.bvb.', 'ab.ba'], f=bloom, g=GOLD); p.body(5, 27, [3, 4, 3], ripe[1])
        if k == 4: ripe[0](p)
    return at
MELON = ramp('#e4f4a0', '#a8d468', '#74b04c', '#4a8440', '#2e5a34')
def melon_r(p): p.body(7.5, 20, [6, 10, 12, 13, 13, 13, 12, 10, 6], MELON); [p.dots([(x + (y in (20, 28)) * (1 if x < 7 else -1), y) for y in range(21, 28)], MELON[4 if (x != 3) else 3]) for x in (3, 7, 11)]; p.stem([(7, 20), (8, 18)], CANE)
melon = gourd(LEAF, GOLD, (melon_r, MELON))
def melon_i(p):   # a wedge cut from it
    c = {}
    for y in range(3, 14):
        for x in range(1, 15):
            d = math.hypot(x - 7.5, (y - 3) * 1.0)
            if d <= 6.9 + .4: c[(x, y)] = MELON[3] if d > 6.3 else MELON[0] if d > 5.4 else (ORANGE[1] if x + y < 9 else ORANGE[2] if x < 9 else MELONRED)
    for x in range(1, 15): c[(x, 3)] = ORANGE[0] if 2 < x < 13 else MELON[3]
    p.over(c); p.dots([(5, 5), (7, 6), (10, 5), (8, 8), (6, 8), (9, 4)], CREAM[1]); p.dots([(5, 6), (7, 7), (10, 6), (8, 9)], ORANGE[3])
MELONRED = hexc('#d86a2a')
def pumpkin_r(p): p.body(7.5, 20, [8, 12, 14, 14, 14, 14, 13, 11, 8], ORANGE, ribs=5); p.stem([(7, 21), (7, 18)], DARK, 2); p.dots([(9, 18), (10, 18)], DARK[2])
pumpkin = gourd(DARK, ORANGE, (pumpkin_r, LEAF))
def pumpkin_i(p):
    p.body(7.5, 4, [8, 12, 14, 14, 14, 14, 14, 13, 11, 8], ORANGE, ribs=5); p.stem([(7, 5), (6, 1)], DARK, 2); p.stem([(9, 3), (12, 2), (13, 3)], DARK)
SQUASH = ramp('#fffac0', '#fce57a', '#ecc248', '#bc8c2c', '#845c20')
def crook(p, x, y, flip=False):
    rows = ['.12..', '12...', '01...', '011..', '0122.', '01223', '.1233', '..33.']
    rows = [r[::-1] if flip else r for r in rows]; p.art(x, y, [r.translate(str.maketrans('0123', 'abcd')) for r in rows], f=SQUASH); p.dots([(x + (3 if flip else 1), y - 1)], DARK[2])
def squash(p, k):
    if k == 1: return sprout(p, LEAF, 0, 'round')
    for x, y in {2: [(3, 23), (12, 23), (7.5, 20)], 3: [(2, 21), (13, 21), (5, 17), (10, 17)], 4: [(2, 19), (13, 19), (5, 15), (10, 15)]}[k]:
        p.stem([(7.5, G), (x, y + 2)], LIME); p.art(round(x) - 3, round(y) - 2, VINE, leaf=LEAF)
    if k == 3: p.art(6, 23, ['a.a.a', '.bwb.', 'abvba', '..b..'], f=GOLD, g=ORANGE)
    if k == 4: crook(p, 1, 22); crook(p, 10, 22, True); crook(p, 6, 21)
def squash_i(p):
    c = [(5, 3), (4.5, 3), (4, 3), (4, 3), (4.5, 4), (5.5, 6), (7, 8), (8, 10), (8.5, 11), (9, 11), (9, 10), (9.5, 7)]
    for j, (cx, w) in enumerate(c):
        for i in range(w): p.put(round(cx - w / 2) + i, 2 + j, SQUASH[0 if i == 1 and j < 9 else 1 if i < w * .42 else 2 if i < w * .75 else 3])
    p.stem([(5, 2), (7, 0)], DARK, 2); p.dots([(9, 12), (6, 9), (11, 10)], SQUASH[3])
GLEAM = ramp('#ffffff', '#fff29a', '#fcd444', '#dc9a28', '#9c6420')
def star(p, cx, cy, r, pal):
    c = {}
    for y in range(int(cy - r) - 1, int(cy + r) + 2):
        for x in range(int(cx - r) - 1, int(cx + r) + 2):
            a = math.atan2(x - cx, -(y - cy)); d = math.hypot(x - cx, y - cy); e = r * (0.62 + 0.38 * abs(math.cos(a * 2.5)) ** 1.4)
            if d <= e: v = -(x - cx) * .6 - (y - cy) * .7; c[(x, y)] = pal[0 if d < r * .2 else 1 if v > r * .12 else 2 if v > -r * .4 else 3]
    p.over(c)
def gleamfruit(p, k):
    if k == 1: return sprout(p, BLUE, 1)
    p.stem([(7, G), (7, {2: 22, 3: 15, 4: 14}[k])], CANE)
    for x, y in {2: [(3, 22), (12, 22), (7.5, 19)], 3: [(2, 23), (13, 23), (2, 17), (13, 17), (7.5, 12)], 4: [(1.5, 24), (13.5, 24), (2, 16), (13, 16), (7.5, 11)]}[k]: p.blade(7.5, y + 3, x, y, 3.4, BLUE, 1 if x > 8 else -1)
    if k == 3: p.art(5, 17, ['.a.a.', 'abwba', '.bab.'], f=GOLD, g=WHITE)
    if k == 4: star(p, 7.5, 21, 5.4, GLEAM)
def gleamfruit_i(p): star(p, 7.5, 8, 7.4, GLEAM); p.art(5, 0, ['01.12', '.012.'], leaf=BLUE); p.dots([(4, 5), (5, 4)], WHITE[0])
def thistle(p, x, y, big=True):
    p.body(x + (3 if big else 2), y + (3 if big else 2), [4, 6, 6, 4] if big else [3, 4, 3], GREY); p.dots([(x + 1, y + 4), (x + 3, y + 5), (x + 5, y + 4)] if big else [], GREY[4])
    p.art(x, y, ['v.v.v.', '.wvwx.', '.wxwx.'] if big else ['v.v.', '.wx.'], g=VIOLET)
def cardoon(p, k):
    if k == 1: return sprout(p, GREY, 0, 'lobed')
    tips = {2: [(2, 24), (13, 24), (5, 20), (10, 20)], 3: [(1, 23), (14, 23), (3, 17), (12, 17), (7.5, 14)], 4: [(1, 23), (14, 23), (2, 18), (13, 18)]}[k]
    for x, y in tips:
        c = p.blade(7.5, G, x, y, 3.6, GREY, 2 if x > 8 else -2)
        p.dots([q for q in c if (q[0] + q[1] * 2) % 5 == 0 and (q[0] - 1, q[1]) not in c], GREY[3])
    if k == 3: thistle(p, 6, 15, False)
    if k == 4: p.stem([(7, G), (7, 14)], GREY, 2); p.stem([(7, 24), (3, 18)], GREY); p.stem([(8, 23), (12, 18)], GREY); thistle(p, 1, 15, False); thistle(p, 11, 14, False); thistle(p, 5, 8)
def cardoon_i(p):
    p.stem([(7, 12), (7, 15)], GREY, 2); p.body(7.5, 5, [8, 11, 12, 12, 10, 8, 5], GREY)
    p.dots([(3, 7), (6, 7), (9, 7), (12, 7), (4, 9), (8, 9), (11, 9), (6, 10), (10, 10)], GREY[4]); p.dots([(3, 6), (6, 6), (9, 6), (4, 8), (8, 8)], GREY[0])
    p.art(2, 0, ['v..v..v..v.', '.v.vw.v.v..', '..wvwvwvw..', '..wwxwwxwx.', '...wxwxwx..'], g=VIOLET)

# ---- Heads and leaves ----
def rosette(p, k, pal, w=4.2, fat=.62, up=0):
    if k == 1: return sprout(p, pal)
    t = {2: [(3, 24), (12, 24), (5, 21), (10, 21)], 3: [(1.5, 24), (13.5, 24), (3, 20), (12, 20), (7.5, 18)], 4: [(1.5, 24), (13.5, 24), (2, 20), (13, 20), (5, 17), (10, 17)]}[k]
    for x, y in t: p.blade(7.5, G, x, y - up * (k - 2), w - (k == 2), pal, .8 if x > 8 else -.8, fat)
def frill(p, x, y, rows): p.art(x, y, rows, leaf=LIME)
FRILL = ['.0.1.0..1.0.', '010121011210', '121321132121', '113213231232', '.21332332313', '..223123322.']
def lettuce(p, k):   # an open head: frilled leaves laid one over another
    if k == 1: return sprout(p, LIME, 0, 'round')
    if k == 2: return frill(p, 3, 23, ['.0.1.0.1.', '010121121', '121231232', '.22131233', '..23132..', '...232...'])
    if k == 3: frill(p, 2, 20, ['...0.10.1...', '..01121120..', '.0112312312.']); return frill(p, 2, 23, FRILL)
    frill(p, 4, 16, ['..0.1.0.', '.0112112', '01231232', '12132123']); frill(p, 1, 19, ['.0.1....0.1.0.', '011210.0112112', '12123111231232', '1132121321323.']); frill(p, 2, 23, FRILL)
    p.dots([(7, 28), (7, 27), (8, 26)], LIME[0])
def lettuce_i(p):
    frill(p, 4, 0, ['..0.1.0.', '.0112112', '01231232', '12132123']); frill(p, 1, 3, ['.0.1....0.1.0.', '011210.0112112', '12123111231232', '1132121321323.', '.123213213231.']); frill(p, 2, 7, FRILL); p.body(7.5, 12, [5, 3], CREAM); p.dots([(7, 12), (7, 11), (7, 10), (8, 9)], LIME[0])
def cabbage(pal, core):
    def at(p, k):
        rosette(p, k, pal, 5)
        if k == 3: p.body(7.5, 23, [4, 6, 6, 5], core)
        if k == 4: head(p, 7.5, 18, 1)
    def head(p, cx, y, small=0):
        p.body(cx, y, [5, 8, 10, 10, 10, 9, 7] if small else [6, 9, 11, 12, 12, 12, 11, 9], core)
        x = int(cx); h = 6 if small else 8
        p.stem([(x, y + h - 1), (x, y + 1)], [core[0]] * 5); p.stem([(x, y + h // 2 + 1), (x - 3, y + 2)], [core[0]] * 5); p.stem([(x, y + h // 2 + 2), (x + 3, y + 3)], [core[1]] * 5)
    def item(p):
        p.blade(7.5, 14, 0.5, 5, 6, pal, -2); p.blade(7.5, 14, 14.5, 5, 6, pal, 2); head(p, 7.5, 3); p.blade(6, 14, 2, 9, 3.4, pal, -1); p.blade(9, 14, 13, 9, 3.4, pal, 1)
    return at, item
CAB = ramp('#c8c4cc', '#a088a4', '#785880', '#563a62', '#3a2644'); CABCORE = ramp('#f8c8e4', '#cc6ca4', '#9c3e7c', '#702a5e', '#4a1c42')
redcabbage, redcabbage_i = cabbage(CAB, CABCORE)
def curly(p, c, pal):
    """frilled edges: the rim of a leaf broken into teeth"""
    for (x, y) in list(c):
        if ((x - 1, y) not in c or (x + 1, y) not in c or (x, y - 1) not in c):
            if (x * 3 + y * 5) % 4 == 0: p.put(x, y, pal[0])
            elif (x * 3 + y * 5) % 4 == 2: p.put(x, y, pal[4])
def kaleof(pal, rib, tall):
    def at(p, k):
        if k == 1: return sprout(p, pal)
        t = {2: [(3, 23), (12, 23), (7.5, 21)], 3: [(2, 22), (13, 22), (4, 18), (11, 18), (7.5, 16)], 4: [(1.5, 23), (13.5, 23), (2, 18), (13, 18), (5, 14), (10, 14), (7.5, 17)]}[k]
        for x, y in t:
            y -= tall * (k - 2); c = p.blade(7.5, G, x, y, 3.4 + .5 * (k > 2), pal, 1 if x > 8 else -1, .66, False); curly(p, c, pal); p.stem([(7.5, G - 1), (7.5 + (x - 7.5) * .7, G + (y - G) * .7)], rib)
    def item(p):
        for x, y in ((3, 5), (12.5, 5), (7.5, 2)): c = p.blade(7.5, 14, x, y, 6, pal, 0, .7, False); curly(p, c, pal); p.stem([(7, 14), (7 + (x - 7.5) * .7, 14 + (y - 14) * .72)], rib)
        p.body(7.5, 12, [4, 4, 3], rib)
    return at, item
kale, kale_i = kaleof(DARK, LIME, 1)
FROST = ramp('#f4fffc', '#c0e4e0', '#8cbcbc', '#5f9098', '#3f6474')
frostkale, frostkale_i = kaleof(FROST, WHITE, 0)
BROC = ramp('#a4dc84', '#62ac60', '#3e8450', '#2a6044', '#1c4236')
def florets(p, x, y, big):
    for a, b, w in (((0, 3, 5), (8, 3, 5), (4, 0, 6), (2, 4, 5), (6, 4, 5)) if big else ((0, 2, 4), (5, 2, 4), (2, 0, 5))):
        p.body(x + a + w / 2, y + b, [w - 2, w, w, w - 1], BROC); p.dots([(x + a + 1, y + b + 2), (x + a + w - 2, y + b + 1)], BROC[3])
def broccoli(p, k):
    rosette(p, k, BLUE, 4, .55, 0 if k < 4 else 1)
    if k == 3: florets(p, 3, 22, False)
    if k == 4: p.stem([(7, 27), (7, 23)], LIME, 3); florets(p, 1, 16, True)
def broccoli_i(p): p.body(7.5, 8, [6, 6, 5, 4, 4, 5], LIME); p.stem([(5, 10), (3, 7)], LIME, 2); p.stem([(10, 10), (12, 7)], LIME, 2); florets(p, 1, 1, True)
def pakchoi(p, k):
    if k == 1: return sprout(p, LEAF)
    for x, y in {2: [(3, 23), (12, 23), (7.5, 21)], 3: [(2, 21), (13, 21), (5, 18), (10, 18)], 4: [(1.5, 20), (13.5, 20), (4, 16), (11, 16), (7.5, 15)]}[k]:
        p.blade(7.5, G, x, y, 4.4 if k > 2 else 3.4, LEAF, 1 if x > 8 else -1, .7); fx, fy = 7.5 + (x - 7.5) * .5, G + (y - G) * .5; p.blade(7.5 + (x - 7.5) * .2, G, fx, fy, 2.6, WHITE, 0, .3, False)
    if k == 4: p.body(7.5, 25, [6, 8, 8, 7, 5], WHITE, ribs=3)
def pakchoi_i(p):
    for x, y in ((2.5, 3), (12.5, 3), (7.5, 1.5)): p.blade(7.5, 11, x, y, 5.4, LEAF, .8 if x > 8 else -.8, .7)
    p.body(7.5, 7, [6, 8, 9, 10, 10, 9, 8, 5], WHITE, ribs=3)
RUBY = ramp('#ffb4bc', '#ec5c74', '#c42e50', '#8e1c40', '#5c1230')
def rubystalk(p, k):
    if k == 1: return sprout(p, LEAF, 1, 'lobed', RUBY)
    for x, y in {2: [(3, 23), (12, 23), (7.5, 21)], 3: [(2, 20), (13, 20), (7.5, 16)], 4: [(1.5, 20), (13.5, 20), (4, 14), (11, 14), (7.5, 11)]}[k]:
        p.stem([(7 + (x > 9) - (x < 6), G), (x, y + 3)], RUBY, 2 if k > 2 else 1); p.art(round(x) - 3, round(y) - 2, VINE if k > 2 else ['..0.1..', '.01122.', '.11232.', '..133..'], leaf=LEAF)
def rubystalk_i(p):
    for x, t in ((4, 2), (7, 7), (10, 12)): p.stem([(x, 14), (t, 5)], RUBY, 3); p.stem([(x, 14), (t, 5)], [RUBY[0]] * 5)
    p.art(0, 1, VINE_S, leaf=LEAF); p.art(10, 1, VINE_S, leaf=LEAF); p.art(5, 0, ['.0.1..', '011122', '112232', '.1233.'], leaf=LEAF); p.dots([(5, 14), (8, 14), (11, 14)], RUBY[4])

# ---- Grasses ----
def ear(p, x, y, n=6, pal=STRAW):
    for j in range(n): p.put(x, y + j, pal[1 if j % 2 else 0]); p.put(x + 1, y + j, pal[3 if j % 2 else 2]); (j % 2 == 0) and p.put(x - 1, y + j, pal[1]); (j % 2) and p.put(x + 2, y + j, pal[3])
    p.dots([(x, y - 1), (x + 1, y - 2)], pal[0])
def wheat(p, k):
    pal = STRAW if k == 4 else LEAF
    if k == 1: return tuft(p, [(5, 25), (8, 23), (11, 25)], LIME, 1.4, rib=False)
    if k == 2: return tuft(p, [(2, 22), (13, 22), (5, 19), (10, 19), (7.5, 18)], LIME, 1.8, rib=False)
    for x0, x1, y in ((4, 2, 13), (11, 12, 14), (6, 5, 10), (9, 9, 11), (7, 7, 15)): p.stem([(x0, G), (x1, y + 5)], pal); ear(p, x1, y, 5 if k == 3 else 6, STRAW if k == 4 else LIME)
    p.blade(5, G, 1, 22, 1.8, pal, -1.5, rib=False); p.blade(10, G, 14, 22, 1.8, pal, 1.5, rib=False)
def wheat_i(p):
    for x, y, f in ((2, 3, 6), (12, 3, 9), (5, 2, 7), (9, 2, 8), (7, 1, 7)): p.stem([(f, 11), (x, y + 4)], STRAW); ear(p, x, y, 6)
    p.stem([(5, 14), (6, 11)], STRAW, 2); p.stem([(9, 14), (8, 11)], STRAW, 2); p.stem([(7, 14), (7, 11)], STRAW, 2); p.stem([(5, 10), (10, 10)], RED); p.stem([(6, 11), (9, 11)], [RED[3]] * 5)
CORN = ramp('#fffbc8', '#ffe66c', '#f4c234', '#c48a20', '#885a18')
def cob(p, x, y, ripe):
    if ripe: p.art(x, y, ['.ab.', 'abac', 'babc', 'abac', '0bc2', '0122', '.12.'], f=CORN, leaf=LIME)
    else: p.art(x, y, ['.a.', '.0.', '012', '012', '012', '.2.'], f=PINK, leaf=LIME)
def corn(p, k):
    if k == 1: return tuft(p, [(5, 24), (10, 23)], LIME, 2, rib=False)
    top = {2: 19, 3: 12, 4: 11}[k]; p.stem([(7, G), (7, top)], LIME, 2 if k > 2 else 1)
    leaves = {2: [(27, 2, 21), (26, 13, 20), (23, 5, 17), (22, 10, 16)], 3: [(27, 1, 24), (26, 14, 23), (23, 1, 18), (21, 14, 17), (17, 3, 13), (16, 12, 12)], 4: [(27, 1, 24), (26, 14, 23), (22, 1, 17), (21, 14, 16), (16, 3, 12), (15, 12, 11)]}[k]
    for f, x, y in leaves: p.blade(7.5, f, x, y, 2.4, LEAF, 2.2 if x > 8 else -2.2, .4, False)
    if k > 2: p.art(5, top - 4, ['a.a.a', '.bab.', '.aba.', '..b..'], f=STRAW)
    if k == 3: cob(p, 9, 18, False)
    if k == 4: cob(p, 9, 17, True); cob(p, 3, 20, True)
def corn_i(p):
    p.body(7.5, 1, [4, 6, 7, 8, 8, 8, 8, 8, 7, 6], CORN)
    for y in range(2, 11):
        for x in range(4, 12):
            if (x, y) in p.px and x % 2 == y % 2: p.px[(x, y)] = mix(p.px[(x, y)], CORN[3], .38)
    p.blade(7, 15, 1.5, 5, 4.4, LIME, -2.4); p.blade(8, 15, 13.5, 5, 4.4, LEAF, 2.4); p.blade(7.5, 15, 7.5, 8, 3.4, LIME, 0)
BUCK = ramp('#ffeaf0', '#f8b4c4', '#e27a90', '#b44a62', '#7c2e44'); BUCKSTEM = ramp('#f09080', '#d06058', '#a84448', '#7c303a', '#54202c')
def buckwheat(p, k):
    if k == 1: return sprout(p, LEAF, 1, 'heart', BUCKSTEM)
    n = {2: [(4, 23), (11, 22), (7, 20)], 3: [(2, 18), (12, 18), (5, 15), (9, 14)], 4: [(2, 16), (12, 16), (5, 12), (9, 11), (7, 17)]}[k]
    for x, y in n: p.stem([(7, G), (x, y)], BUCKSTEM)
    for x, y in ((2, 24), (9, 24), (5, 21)) if k > 2 else ((2, 23), (9, 22), (5, 19)): p.art(x, y, HEART, leaf=LEAF)
    if k > 2:
        for x, y in n: p.art(x - 1, y - 2, ['.a.', 'aba', 'bab', '.b.'] if k == 3 else ['.a.b', 'abca', 'bcab', 'cabc', '.cd.'], f=WHITE if k == 3 else BUCK)
def buckwheat_i(p):   # its three-cornered seeds under a sprig
    p.stem([(8, 9), (7, 4)], BUCKSTEM); p.stem([(8, 7), (12, 4)], BUCKSTEM); p.art(4, 0, ['.a.b.', 'abaca', 'bcabc', '.cbd.'], f=BUCK); p.art(10, 2, ['.ab.', 'abca', '.cd.'], f=BUCK); p.art(1, 4, HEART, leaf=LEAF)
    for x, y in ((3, 10), (9, 10), (6, 11)): p.art(x, y, ['..a..', '.abc.', 'abbcd', '.ccd.'], f=CANE)
def fiberseed(p, k):
    if k == 1: return tuft(p, [(5, 25), (10, 25)], GREY, 1.6, rib=False)
    t = {2: [(2, 23), (13, 23), (5, 19), (10, 20)], 3: [(1, 21), (14, 21), (3, 16), (12, 16), (6, 14), (9, 14)], 4: [(1, 20), (14, 20), (2, 15), (13, 15), (5, 12), (10, 12), (7.5, 11)]}[k]
    tuft(p, t, FIBER, 2, bend=2, rib=False)
    if k == 4: [p.art(round(x) - 1, round(y) - 1, ['.a.', 'aba', '.b.'], f=WHITE) for x, y in ((2, 15), (13, 15), (5, 12), (10, 12))]
FIBER = ramp('#dce8a0', '#b2c670', '#8aa254', '#627c44', '#445a38')

# ---- Climbers and bushes ----
def pod(p, x, y, pal, long=5, lean=0):
    for j in range(long): p.put(x + round(lean * j), y + j, pal[0 if j == 1 else 1]); p.put(x + 1 + round(lean * j), y + j, pal[3 if j % 2 else 2])
FAVA = ramp('#eafab8', '#bce07c', '#90bc58', '#668e44', '#466834')
def fava(p, k):   # upright stems with paired leaves, blooms with a black eye, pods that stand out from the stem
    if k == 1: return sprout(p, BLUE, 1, 'heart')
    top = {2: 21, 3: 13, 4: 11}[k]; xs = (7,) if k == 2 else (4, 11)
    for x in xs:
        p.stem([(7 if k == 2 else x + (1 if x < 7 else -1), G), (x, G - 6), (x, top + 2)], BLUE)
        for j, y in enumerate(range(top, G - 3, 5)):
            p.blade(x, y + 3, x - 3.4, y + 1, 2.8, BLUE, -.5, rib=False); p.blade(x, y + 2, x + 3.4, y, 2.8, BLUE, .5, rib=False)
        p.blade(x, top + 3, x, top - 1, 2.4, BLUE, 0, rib=False)
    if k == 3: [p.art(x, y, ['aab', 'aeb', '.b.'], f=[WHITE[0], WHITE[2], WHITE[2], INK, INK]) for x, y in ((3, 17), (10, 16), (6, 21), (11, 22))]
    if k == 4: [p.body(x + 1, y, [2, 2, 3, 2, 3, 2, 1], FAVA) for x, y in ((1, 15), (6, 13), (12, 15), (4, 21), (9, 20))]
def fava_i(p):
    p.art(1, 2, ['..........ab..', '........aabbc.', '......aabbbcc.', '....aabbbbcc..', '...abbbbccc...', '..abbbccc.....', '.abbccc.......', 'abbcc.........', 'bcc...........'], f=FAVA)
    p.art(2, 8, ['.........aab', '......aabbbc', '....aabeebcc', '..aabeebbcc.', '.abeebbcc...', 'abbbccc.....', '.ccc........'], f=[WHITE[0], FAVA[0], FAVA[1], FAVA[3], FAVA[4]])
    p.dots([(12, 1), (13, 1)], FAVA[4])
SNAP = ramp('#f0ffb0', '#c0f070', '#90d850', '#5ca840', '#386c34')
def snappea(p, k):   # up two poles
    if k == 1: return sprout(p, LEAF, 1, 'heart')
    top = {2: 18, 3: 11, 4: 11}[k]; stake(p, 3, top); stake(p, 12, top); p.stem([(3, top + 1), (12, top + 1)], CANE); p.stem([(3, top + 9), (12, top + 9)], CANE)
    for x, y in {2: [(2, 24), (9, 23), (5, 21)], 3: [(1, 24), (10, 24), (5, 23), (10, 19), (1, 19), (5, 17), (9, 13), (2, 12)], 4: [(1, 23), (10, 24), (5, 22), (10, 17), (1, 17), (5, 14), (9, 11), (2, 11)]}[k]: p.art(x, y, OVAL, leaf=DARK)
    if k == 3: [p.art(x, y, ['.a.', 'aba'], f=PINK) for x, y in ((4, 15), (10, 17), (2, 22), (8, 20), (11, 23))]
    if k == 4: [p.body(x, y, [1, 2, 3, 2, 3, 2, 1], SNAP) for x, y in ((3.5, 14), (8, 16), (12.5, 13), (5, 22), (11.5, 21), (2.5, 20))]
def snappea_i(p):
    p.art(1, 2, ['...........ab.', '.........aabc.', '......aaabbc..', '...aaabbbcc...', '.aabbbbcc.....', 'abbccc........'], f=SNAP); p.dots([(13, 1), (14, 1)], DARK[2])
    p.art(1, 7, ['...........abc', '.........aabcd', '......aaabbcd.', '...aaabbbccd..', '.aabbbbccd....', 'abbbccdd......', '.dddd.........'], f=SNAP); [p.art(x, y, ['ab', 'bc'], f=LIME) for x, y in ((3, 10), (6, 9), (9, 8))]
def tomato(p, k):
    if k == 1: return sprout(p, LEAF, 1, 'lobed')
    top = {2: 19, 3: 11, 4: 10}[k]; stake(p, 8, top)
    for x, y in {2: [(1, 23), (8, 22), (4, 19)], 3: [(0, 23), (9, 23), (1, 18), (8, 17), (4, 13), (5, 21)], 4: [(0, 22), (9, 21), (1, 17), (8, 16), (4, 12), (5, 19)]}[k]: p.art(x, y, TREFOIL, leaf=LEAF)
    if k == 3: [p.art(x, y, ['a.a', '.b.', 'a.a'], f=GOLD) for x, y in ((3, 20), (10, 19), (6, 15))]; p.body(11, 25, [2, 2], LIME)
    if k == 4:
        for x, y in ((2, 21), (5, 23), (3, 25), (11, 20), (13, 22), (10, 24), (6, 16), (9, 18)): p.body(x + .5, y, [2, 4, 4, 2] if (x + y) % 2 else [2, 3, 3], RED)
def tomato_i(p):
    p.stem([(4, 1), (8, 3), (12, 2)], LEAF); p.stem([(8, 3), (8, 8)], LEAF); [p.dots(q, LEAF[3]) for q in ([(4, 3), (5, 2)], [(12, 4)])]
    for x, y in ((4, 4), (11.5, 5), (7.5, 9)): p.body(x, y, [4, 6, 6, 6, 4], RED); p.art(int(x) - 1, y - 1, ['1.1', '.2.'], leaf=LEAF)
CUKE = ramp('#b8dc80', '#6cac54', '#3e8244', '#2a5e38', '#1c422e')
def cucumber(p, k):
    if k == 1: return sprout(p, LEAF, 0, 'round')
    top = {2: 18, 3: 11, 4: 11}[k]; trellis(p, top)
    for x, y in {2: [(2, 23), (8, 21)], 3: [(0, 22), (9, 22), (1, 16), (8, 16), (5, 11), (5, 20)], 4: [(0, 21), (9, 22), (0, 15), (9, 14), (4, 10), (5, 23)]}[k]: p.art(x, y, VINE, leaf=LIME)
    if k == 3: [p.art(x, y, ['.a.', 'aba', '.a.'], f=GOLD) for x, y in ((4, 14), (10, 20), (3, 21))]
    if k == 4:
        for x, y in ((3, 19), (7, 16), (12, 18)): p.body(x + .5, y, [2, 3, 3, 3, 3, 3, 3, 2], CUKE); p.dots([(x, y + 2), (x + 1, y + 4), (x, y + 6)], CUKE[0]); p.dots([(x, y + 8)], GOLD[1])
def cucumber_i(p):
    for d, (cx, w) in enumerate([(12.5, 3), (12, 4), (11, 5), (10, 6), (9, 6), (8, 6), (7, 6), (6, 6), (5, 6), (4, 5), (3, 4), (2.5, 2)]):
        for i in range(w): p.put(round(cx - w / 2) + i, 2 + d, CUKE[0 if i == 1 and d % 3 else 1 if i < w * .4 else 2 if i < w * .7 else 3])
    p.dots([(10, 5), (8, 7), (9, 6), (6, 9), (7, 8), (4, 11), (5, 10)], CUKE[4]); p.dots([(14, 1), (13, 1)], DARK[1]); p.dots([(2, 14), (1, 13)], GOLD[1])
def bushy(p, k, pal, tall, stem_=CANE, leaf_w=3.2, long=5):
    if k == 1: return sprout(p, pal, 1, 'heart' if pal is GREY else 'pair', stem_)
    top = {2: 21, 3: G - tall + 2, 4: G - tall}[k]; p.stem([(7, G), (7, top + 3)], stem_, 2 if k > 2 else 1)
    n = {2: 2, 3: 3, 4: 3}[k]
    for j in range(n):
        y = G - 3 - j * (G - 3 - top) / n; r = long if k > 2 else long - 1
        p.blade(7.5, y, 7.5 - r - (j == 0), y - 3.4, leaf_w, pal, -1.2); p.blade(7.5, y - 1, 7.5 + r + (j == 0), y - 4.4, leaf_w, pal, 1.2)
    p.blade(7.5, top + 5, 5, top, leaf_w, pal, -.5); p.blade(7.5, top + 5, 10, top, leaf_w, pal, .5)
def bell(p, x, y): p.art(x, y, ['.2..', 'abbc', 'abcc', 'bbcd', '.bd.'], f=PEPPER, leaf=DARK)
PEPPER = ramp('#fff4a8', '#fcd44c', '#eeaa24', '#c07418', '#884a14')
def pepper(p, k):
    bushy(p, k, DARK, 16)
    if k == 3: [p.art(x, y, ['.a.', 'aba', '.a.'], f=WHITE) for x, y in ((3, 21), (10, 20), (6, 17))]
    if k == 4: bell(p, 2, 21); bell(p, 10, 20); bell(p, 6, 23); bell(p, 6, 16)
def pepper_i(p):
    p.body(7.5, 4, [8, 11, 12, 12, 12, 11, 11, 10, 9], PEPPER, ribs=3); p.dots([(5, 12), (8, 12), (6, 13), (7, 12)], PEPPER[4]); p.stem([(7, 5), (7, 3), (9, 1)], DARK, 2); p.dots([(5, 4), (6, 4), (9, 4), (10, 4)], DARK[2]); p.dots([(4, 6), (4, 7), (4, 8)], WHITE[0])
EGG = ramp('#d0a8e8', '#7c4c9c', '#52306e', '#381f50', '#241436')
def eggfruit(p, x, y): p.art(x, y, ['.13.', '1223', '.bc.', 'abcd', 'abcd', 'bbcd', '.cd.'], f=EGG, leaf=LEAF)
def aubergine(p, k):
    bushy(p, k, GREY, 17, VIOLET, 3.6)
    if k == 3: [p.art(x, y, ['a.a', 'bwb', 'a.a'], f=VIOLET, g=GOLD) for x, y in ((2, 21), (10, 20), (6, 16))]
    if k == 4: eggfruit(p, 1, 20); eggfruit(p, 11, 19); eggfruit(p, 6, 21)
def aubergine_i(p):
    for d, (cx, w) in enumerate([(11, 5), (10.5, 6), (10, 7), (9, 8), (8, 9), (7.5, 10), (7, 10), (6.5, 10), (6, 9), (5.5, 8), (5, 5)]):
        for i in range(w): p.put(round(cx - w / 2) + i, 4 + d, EGG[0 if i == 2 and 2 < d < 8 else 1 if i < w * .35 else 2 if i < w * .72 else 3])
    p.art(8, 1, ['....01', '...01.', '.0112.', '011222', '1.2.32', '..2..3'], leaf=LEAF)
def berries(leaf, fruit, kind):
    def at(p, k):
        if kind == 'low':
            if k == 1: return sprout(p, leaf)
            for x, y in {2: [(3, 25), (9, 25), (6, 22)], 3: [(1, 25), (10, 25), (3, 21), (9, 21), (6, 23), (6, 18)], 4: [(1, 25), (10, 25), (2, 20), (9, 20), (6, 23), (6, 17)]}[k]: p.stem([(7, G), (x + 2, y + 1)], CANE); p.art(x, y, OVAL, leaf=leaf)
            if k == 3: [p.art(x, y, ['ab', '.b'], f=PINK) for x, y in ((5, 21), (10, 24), (3, 24), (9, 19))]
            if k == 4: [p.body(x + 1, y, [2, 3, 2] if i % 2 else [2, 2], fruit) for i, (x, y) in enumerate(((4, 19), (6, 21), (11, 19), (3, 23), (8, 25), (12, 23), (9, 22), (5, 26)))]
        else:
            if k == 1: return sprout(p, leaf, 1)
            for x in (3, 7, 11): p.stem([(7, G), (x, {2: 22, 3: 14, 4: 13}[k])], CANE)
            for x, y in {2: [(1, 21), (9, 21), (5, 19)], 3: [(0, 21), (9, 21), (1, 15), (8, 14), (5, 11), (5, 18)], 4: [(0, 20), (9, 20), (1, 14), (8, 13), (5, 10)]}[k]: p.art(x, y, VINE if k > 2 else VINE_S, leaf=leaf)
            if k == 3: [p.dots([(x, y), (x + 1, y + 1), (x, y + 2)], LIME[0]) for x, y in ((3, 20), (11, 19), (7, 16))]
            if k == 4:
                for x, y in ((2, 19), (12, 18), (7, 17)): [p.body(x + a, y + b, [2, 2], fruit) for a, b in ((0, 0), (2, 1), (0, 2), (2, 3), (1, 5))]
    return at
LINGON = ramp('#ffc0b4', '#f05a56', '#cc2c3c', '#961a34', '#641028')
lingon = berries(DARK, LINGON, 'low'); blackcurrant = berries(LEAF, NIGHT, 'cane')
def lingon_i(p):
    p.stem([(2, 13), (13, 2)], CANE); [p.art(x, y, OVAL, leaf=DARK) for x, y in ((8, 0), (11, 4), (1, 7), (4, 3))]
    for x, y in ((6, 6), (10, 8), (5, 10), (9, 11.4)): p.body(x + .5, int(y), [2, 4, 4, 2], LINGON); p.dots([(int(x) + 1, int(y) + 3)], LINGON[4])
def blackcurrant_i(p):
    p.art(0, 0, VINE, leaf=LEAF); p.stem([(7, 2), (10, 4), (9, 12)], LIME)
    for x, y in ((6, 3), (10, 2), (5, 7), (9, 6), (12, 5.5), (8, 10)): p.body(x + .5, int(y), [2, 4, 4, 2], NIGHT)
BERRY = ramp('#ffb8a4', '#f8544c', '#dc2a3a', '#a41a34', '#6c1028')
def strawb(p, x, y): p.art(x, y, ['1023', 'abbc', 'bbcd', '.cd.'], f=BERRY, leaf=LEAF); p.dots([(x + 1, y + 2)], GOLD[0])
def strawberry(p, k):
    if k == 1: return sprout(p, LEAF, 0, 'lobed')
    for x, y in {2: [(1, 24), (8, 23), (4, 21)], 3: [(0, 24), (9, 24), (1, 20), (8, 19), (4, 17)], 4: [(0, 22), (9, 22), (1, 18), (8, 17), (4, 15)]}[k]: p.stem([(7, G), (x + 3, y + 3)], LIME); p.art(x, y, TREFOIL, leaf=LEAF)
    if k == 3: [p.art(x, y, ['.a.', 'awa', '.a.'], f=WHITE, g=GOLD) for x, y in ((3, 23), (10, 22), (7, 26))]
    if k == 4: strawb(p, 1, 25); strawb(p, 11, 25); strawb(p, 6, 24); strawb(p, 4, 20); strawb(p, 9, 20)
def strawberry_i(p):
    p.body(7.5, 4, [9, 11, 12, 12, 11, 10, 8, 6, 4, 2], BERRY); p.dots([(5, 7), (8, 6), (11, 7), (6, 10), (9, 9), (7, 12), (4, 9), (10, 11)], GOLD[0]); p.art(2, 1, ['....11.....', '0.0.12.1.2.', '01011221223', '..12.23.33.'], leaf=LEAF)
GRAPE = ramp('#c8a8e4', '#7c5098', '#532f6c', '#381f4e', '#241434')
def bunch(p, x, y, n=5):
    for j, row in enumerate((3, 2, 3, 2, 1)[:n]):
        for i in range(row): p.body(x + (3 - row) + i * 2 + 1, y + j * 1.5 // 1 if False else y + j + (j > 2), [2, 2], GRAPE)
def blackgrape(p, k):
    if k == 1: return sprout(p, LIME, 1, 'lobed')
    top = {2: 17, 3: 11, 4: 11}[k]; trellis(p, top); p.stem([(7, G), (6, 24), (8, 18), (7, top + 2)], CANE, 2 if k > 2 else 1)
    for x, y in {2: [(3, 21), (8, 18)], 3: [(0, 10), (9, 10), (4, 8), (0, 17), (9, 18)], 4: [(0, 10), (9, 10), (4, 8), (0, 15), (9, 15)]}[k]: p.art(x, y, VINE if k > 2 else VINE_S, leaf=LEAF)
    if k == 3: [p.art(x, y, ['010', '.1.', '.0.'], leaf=LIME) for x, y in ((3, 15), (10, 15), (6, 14))]
    if k == 4: bunch(p, 0, 19); bunch(p, 9, 19); bunch(p, 5, 14)
def blackgrape_i(p):
    p.stem([(7, 4), (8, 0)], CANE, 2)
    for y, xs in ((3, (3, 6, 9, 12)), (6, (4, 7.5, 11)), (9, (6, 9)), (12, (7.5,))): [p.body(x, y, [2, 4, 4, 2], GRAPE) for x in xs]
    p.art(9, 0, ['.0.1.', '01122', '11232', '.133.'], leaf=LEAF)

# ---- Flowers ----
def bluebell(p, k):   # arching stems hung with bells
    if k == 1: return tuft(p, [(5, 25), (10, 25)], DARK, 1.8, rib=False)
    tuft(p, {2: [(2, 24), (13, 24), (6, 20), (9, 21)], 3: [(1, 24), (14, 24), (3, 20), (12, 20)], 4: [(1, 24), (14, 24), (3, 21), (12, 21)]}[k], DARK, 2, bend=1.8, rib=False)
    if k < 3: return
    for pts, bells in (([(7, G), (6, 16), (3, 13)], ((1, 14), (4, 16), (3, 19))), ([(8, G), (9, 14), (12, 12)], ((12, 13), (9, 15), (10, 18)))):
        p.stem(pts, LEAF)
        for x, y in bells: p.art(x, y, ['.b.', 'abc', 'abd', 'b.c'] if k == 4 else ['b', 'c'], f=SKY)
def bluebell_i(p):
    p.blade(6, 15, 1, 6, 2.4, DARK, -1.5); p.stem([(7, 15), (7, 5), (10, 1), (12, 2)], LEAF, 1)
    for x, y in ((10, 3), (3, 4), (7, 7), (3, 9)): p.art(x, y, ['.bc.', 'abbc', 'abcd', 'abcd', 'b.cd'], f=SKY)
def disc_flower(p, x, y, petals, heart, rows): p.art(x, y, rows, f=petals, g=heart)
def primrose(p, k):   # a low rosette of crinkled leaves with the blooms sitting in it
    if k == 1: return sprout(p, LIME)
    for x, y in {2: [(2, 25), (13, 25), (7.5, 21)], 3: [(1, 24), (14, 24), (3, 20), (12, 20)], 4: [(1, 24), (14, 24), (2, 19), (13, 19)]}[k]: p.blade(7.5, G, x, y, 3.8, LIME, 1 if x > 8 else -1, .6)
    if k == 3: [p.art(x, y, ['ab', 'bc'], f=GOLD) for x, y in ((5, 21), (9, 20), (7, 23))]
    if k == 4: [p.art(x, y, ['.a.b.', 'abwba', '.wxw.', 'abwbc', '.b.c.'], f=PRIM, g=ORANGE) for x, y in ((1, 19), (9, 18), (5, 15), (6, 22))]
PRIM = ramp('#fffbd0', '#fdee8c', '#f2d45c', '#c89c38', '#8c6828')
def primrose_i(p):
    p.blade(7, 14, 1, 11, 4, LIME, -1); p.blade(8, 14, 14, 11, 4, LIME, 1); p.stem([(7, 14), (7, 9)], LIME)
    p.art(2, 0, ['..ab..ab...', '.abbababbc.', '.bbbwwwbbc.', '..bwxxxwb..', 'abbwxyxwbbc', 'abbbwxwbbbc', '.bbcbwbcbc.', '..c.bbb.c..', '....abc....', '.....c.....'], f=PRIM, g=ORANGE)
def cornflower(p, k):   # thin grey stems, ragged blue heads
    if k == 1: return sprout(p, GREY, 1)
    n = {2: [(4, 22), (11, 21), (7, 19)], 3: [(3, 16), (12, 17), (7, 12)], 4: [(3, 15), (12, 16), (7, 10)]}[k]
    for x, y in n: p.stem([(7, G), (x, y)], GREY); p.blade(7 + (x - 7) * .4, G - 5, 7 + (x - 7) * 1.3 + (x > 7) - (x < 7), G - 9, 1.6, GREY, 0, rib=False)
    p.blade(7, G, 2, 24, 1.8, GREY, -1, rib=False); p.blade(7, G, 13, 24, 1.8, GREY, 1, rib=False)
    if k == 3: [p.art(x - 1, y - 1, ['.b.', '232', '.3.'], leaf=GREY, f=CORNF) for x, y in n]
    if k == 4: [p.art(x - 2, y - 3, ['a.a.b', '.bab.', 'abvbc', '.bwc.', 'b.c.c', '.232.'], leaf=GREY, f=CORNF, g=VIOLET) for x, y in n]
CORNF = ramp('#c4d8ff', '#7ca0fa', '#4870e8', '#3048b8', '#202e80')
def cornflower_i(p):
    p.stem([(8, 15), (7, 9)], GREY); p.blade(8, 14, 13, 10, 1.8, GREY, 1, rib=False); p.blade(8, 14, 3, 12, 1.8, GREY, -1, rib=False)
    p.art(1, 0, ['..a..a..b..', 'a.ab.b.bb.b', '.abbababbc.', '..bbvwvbc..', 'abbvwxwvbbc', '.bbwvxvwcc.', 'abcbvwvbccd', 'b.bcbcbcc.d', '..c.c.c.d..', '...12323...', '....233....'], leaf=GREY, f=CORNF, g=VIOLET)
MARI = ramp('#fff0a0', '#fdc040', '#f29420', '#c05e18', '#843a14')
def pompon(p, cx, y, big):
    p.art(round(cx) - (3 if big else 2), y, ['.abab..', 'abcbabc', 'bcvbvcd', 'abvwbbc', 'bcbvbcd', '.cbcdc.'] if big else ['.aba.', 'abvbc', 'bvwcd', '.bcd.'], f=MARI, g=RED)
def marigold(p, k):   # feathery leaves, orange pompons
    if k == 1: return sprout(p, DARK, 0, 'lobed')
    for x, y in {2: [(3, 23), (12, 23), (7, 21)], 3: [(2, 23), (13, 23), (3, 18), (12, 18), (7, 16)], 4: [(2, 23), (13, 23), (3, 20), (12, 19), (7, 18)]}[k]: fern(p, 7, G, x, y, DARK)
    if k == 3: [p.art(x, y, ['.b.', '121', '.2.'], f=MARI, leaf=DARK) for x, y in ((3, 17), (11, 16), (7, 13))]
    if k == 4: pompon(p, 3, 18, False); pompon(p, 12, 17, False); pompon(p, 7, 12, True)
def marigold_i(p):
    p.stem([(7, 15), (7, 10)], DARK, 2); fern(p, 7, 14, 2, 10, DARK); fern(p, 8, 14, 13, 10, DARK)
    p.art(1, 0, ['...ab.ab.b...', '.abbabbabbc..', '.bcbcbabcbbc.', 'abbvbbvbbvbcd', 'bcbbvwbwvbbcd', 'abvbbwxwbbvcd', 'bcbvbvwvbbccd', '.bcbbvbbvbcd.', '.cbcbcbcbccd.', '..ccdccdcd...', '....dd.dd....'], f=MARI, g=RED)
DAHL = ramp('#ffdcec', '#fa8cb8', '#dc4c86', '#a62c68', '#701c4a')
def dahlia(p, k):   # tall, with one great bloom over the rest
    if k == 1: return sprout(p, DARK, 1)
    bushy(p, min(k, 3), DARK, 15 if k == 4 else 14, DARK, 3.4)
    if k == 3: [p.art(x, y, ['.b.', 'bcd', '122', '.2.'], f=DAHL, leaf=LEAF) for x, y in ((6, 13), (2, 18), (11, 17))]
    if k == 4:
        p.stem([(7, 18), (7, 12)], DARK, 2); p.art(1, 7, ['....a.b....'[1:], '.ab.abc.bc.'[:13], '..abbabbcc..', 'aabbcvcbbccd', '.abcvwvcbcd.', 'abbcvwvcbccd', '..bccvccccd.', '.bc.bcd.cd..', '....bcd.....'], f=DAHL, g=GOLD)
        [p.art(x, y, ['.a.b.', 'abvbc', '.bcd.'], f=DAHL, g=GOLD) for x, y in ((1, 19), (10, 18))]
def dahlia_i(p):
    p.stem([(7, 15), (7, 12)], DARK, 2); p.blade(7, 15, 1.5, 12, 3, DARK, -1); p.blade(8, 15, 13.5, 12, 3, DARK, 1)
    p.art(1, 0, ['.....ab......', '..ab.abc.bc..', '..abbabcbbc..', 'ab.bbcbcbb.cd', 'abbbcvbvcbbcd', '..bcvwvwvcc..', 'aabbvwxwvbccd', '.abcvwvwvccd.', '..bbcvcvcbc..', '.abbbcbccbcd.', '.bc.bbcbcc.d.', '....bc.cd....', '.....c.d.....'], f=DAHL, g=GOLD)

# ---- Wild seeds: what comes up is the season's forage ----
def wildspring(p, k):
    if k == 1: return tuft(p, [(5, 25), (10, 24)], LEAF, 1.8, rib=False)
    tuft(p, {2: [(2, 23), (13, 23), (6, 20), (10, 21)], 3: [(1, 21), (14, 21), (4, 17), (11, 17)], 4: [(1, 20), (14, 20), (4, 15), (11, 15), (7.5, 14)]}[k], LEAF, 2.6, bend=1.6)
    if k == 4: p.body(7.5, 26, [4, 5, 5, 4], WHITE)
    for x, y in ((0, 24), (11, 24)) if k > 2 else (): p.art(x, y, ['01.12', '12223', '.232.'], leaf=LIME)
    if k == 4: p.dots([(2, 23), (13, 23)], WHITE[0])
def wildsummer(p, k):
    if k == 1: return sprout(p, LIME)
    for x, y in {2: [(3, 24), (9, 24), (6, 21)], 3: [(1, 24), (10, 24), (3, 20), (9, 20), (6, 17)], 4: [(1, 23), (10, 23), (3, 19), (9, 19), (6, 16), (6, 22)]}[k]: p.art(x, y, OVAL, leaf=LEAF)
    if k > 2: [p.stem([(7, G), (x, y)], GREY) for x, y in ((1, 20), (14, 19))]; [p.dots([(x, y), (x + 1, y + 1), (x, y + 2)], VIOLET[1]) for x, y in ((1, 18), (13, 17))]
    if k == 4: [p.body(x + 1, y, [2, 3, 2], GOLD) for x, y in ((4, 20), (10, 20), (7, 18), (2, 25), (11, 25), (7, 24))]
def wildautumn(p, k):
    if k == 1: return sprout(p, FIBER, 0, 'lobed')
    if k == 2: return tuft(p, [(3, 23), (12, 23), (7.5, 21)], FIBER, 2.6)
    p.stem([(10, G), (11, 20), (13, 15)], CANE); p.stem([(11, 22), (14, 20)], CANE); [p.art(x, y, OVAL, leaf=FIBER) for x, y in ((8, 17), (11, 13), (11, 22))]
    if k == 4: [p.body(x + 1, y, [2, 2, 2], RED) for x, y in ((9, 21), (13, 18), (12, 25), (9, 15))]
    n = 0 if k == 4 else 2
    p.body(4.5, 23 + n, [3, 3, 4, 4, 3, 3, 3][n:], CREAM); p.body(4.5, 19 + n, [4, 6, 8, 8][n // 2:], CAP); n or p.dots([(3, 20), (6, 21), (2, 22)], CREAM[0])
CAP = ramp('#f2b088', '#cc6c44', '#a4482c', '#783224', '#50221c')
def wildwinter(p, k):
    if k == 1: return sprout(p, FROST)
    p.body(11, 25 if k > 2 else 26, [4, 7, 8, 8, 6] if k > 2 else [4, 6, 6, 4], ICE)
    tuft(p, {2: [(2, 24), (8, 23)], 3: [(1, 21), (10, 21), (5, 18)], 4: [(1, 18), (10, 18), (5, 14)]}[k], FROST, 2.6, (5, G - 4 * (k == 4)))
    if k == 4: p.body(5, 23, [5, 7, 7, 6, 5, 3, 2], WHITE); p.dots([(11, 26), (13, 27)], WHITE[0]); p.body(11.5, 25, [4, 6, 7, 7, 5], ICE)
ICE = ramp('#ecffff', '#a8e0dc', '#6cb4b4', '#468890', '#305c68')

def seed(p, pal):
    for x, y in ((4, 24), (10, 22), (7, 27), (12, 26)): p.dots([(x, y)], pal[1]); p.dots([(x - 1, y + 1)], pal[2]); p.dots([(x, y + 1)], pal[3])
def withered(p):
    """the grown plant dried out: leaning, slumped a little, its colours gone to straw"""
    top = min(y for _, y in p.px); out = {}
    for (x, y), c in sorted(p.px.items(), key=lambda q: q[0][1]):
        l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255; t = 0 if l > .8 else 1 if l > .62 else 2 if l > .46 else 3 if l > .32 else 4
        h = (G - y) / max(1, G - top); X, Y = x + round(2.5 * h * h), y + round(h * (G - top) * .16)
        if X < W - 1: out[(X, Y)] = WITHER[t]
    # thinned: gaps open between the leaves, away from the stalk
    for q in [q for q in out if (q[0] * 5 + q[1] * 3) % 7 == 0 and abs(q[0] - 7.5) > 1.5 and G - q[1] > 3]: del out[q]
    p.px = {q: c for q, c in out.items() if any((q[0] + a, q[1] + b) in out for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))}
SEEDS = {'pumpkin': CREAM, 'melon': CREAM, 'squash': CREAM, 'corn': CORN, 'fava': FAVA, 'snappea': SNAP, 'wheat': STRAW, 'garlic': WHITE, 'potato': SPUD, 'sweetpotato': YAM, 'beet': CANE, 'radish': CANE, 'turnip': CANE, 'buckwheat': CANE, 'gleamfruit': GLEAM, 'wildwinter': FROST, 'onion': NIGHT, 'cardoon': GREY}

def order():
    """the crops, as the game lists them (CROPS_SHEET.order)"""
    js = open(os.path.join(ROOT, 'src/data/sprites.js')).read(); at = js.index('export const CROPS_SHEET')
    return re.findall(r"'(\w+)'", re.search(r'order: \[(.*?)\]', js[at:], re.S).group(1))

def cell(name, col):
    draw, p = globals()[name], Plant()
    if col == 'item':
        if name + '_i' not in globals(): return p   # wild and fiber seeds: what you pick is another item
        q = Plant(16, 16); globals()[name + '_i'](q); q.outline(); p.px = {(x, y + 16): c for (x, y), c in q.px.items()}; return p
    if col == 'seed': seed(p, SEEDS.get(name, STRAW)); return p
    draw(p, {'sprout': 1, 'young': 2, 'grown': 3, 'ripe': 4, 'dead': 3}[col])
    p.px = {(x, y): c for (x, y), c in p.px.items() if y <= G}
    if col == 'dead': withered(p)
    return p.outline()

def build(path, preview=None):
    names = order(); img = Image.new('RGBA', (W * len(COLS), H * len(names)), (0, 0, 0, 0))
    for j, name in enumerate(names):
        for i, col in enumerate(COLS):
            for (x, y), c in cell(name, col).px.items(): img.putpixel((i * W + x, j * H + y), tuple(c) + (255,))
    if not save_sheet(img, path):   # painted by hand since: kept, and only the crops it has no row for yet are drawn under it
        old = Image.open(path).convert('RGBA')
        if old.width == img.width and old.height < img.height:
            img.paste(old, (0, 0)); save_sheet(img, path, force=True); print(f'drew the {(img.height - old.height) // H} new crops under the painted ones')
    if preview:   # four crops across, on soil
        per = 11; n = -(-len(names) // per); out = Image.new('RGBA', ((W * len(COLS) + 6) * n, H * per), (107, 74, 46, 255))
        for j in range(len(names)): out.alpha_composite(img.crop((0, j * H, img.width, (j + 1) * H)), (j // per * (W * len(COLS) + 6), j % per * H))
        out.resize((out.width * 4, out.height * 4), Image.NEAREST).convert('RGB').save(preview)

def sizes(js='src/data/cropSizes.js', path='assets/sprites/crops.png'):
    """how tall each crop stands at each stage, read off the picture (so one painted by hand counts too)"""
    img, out = Image.open(path).convert('RGBA').getchannel('A').point(lambda v: 255 if v >= 128 else 0), {}
    for j, name in enumerate(order()):
        box = [img.crop((i * W, j * H, i * W + W, j * H + H)).getbbox() for i in range(COLS.index('item'))]
        out[name] = [G + 1 - b[1] if b else 0 for b in box]
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/crops.py from assets/sprites/crops.png (do not edit by hand; build_art.py keeps it in step):\n')
        f.write('// how tall each crop stands, px, by the columns of its row (data/sprites.js CROPS_SHEET): seed, sprout, young, grown, ripe, dead.\n')
        f.write('export const CROP_SIZES = ' + json.dumps(out) + ';\n')

if __name__ == '__main__':
    os.chdir(ROOT) if len(sys.argv) < 2 else None
    build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/crops.png', sys.argv[2] if len(sys.argv) > 2 else None)
    if len(sys.argv) < 2 or 'assets/sprites' in sys.argv[1]: sizes()
