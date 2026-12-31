# Builds assets/sprites/cover.png (roadmap 418): python3 tools/sprites/cover.py [assets/sprites/cover.png]
# The ground cover of the open country (data/scenery.js BIOMES): 16 x 16 cells, a row per kind (and season) in the order
# of COVER_SHEET.rows (src/data/sprites.js), four looks across. Small and quiet on purpose: soft edges in the colour of
# what they border, never the dark outline of things that can be picked up or cleared, so the two are not mistaken.
# Light from the top left. Keep a pixel clear all round: the game shifts a cell by one, so rows do not line up.
import os, re, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ROOT, save_sheet
from brush import Pad
from carve import hexc, mix

LOOKS, S = 4, 16
P = lambda *c: [hexc(x) for x in c]
GREEN = P('#a4d468', '#7fbe52', '#5a9c40', '#3f7c34', '#2f642c')
FERN = P('#a2d066', '#74b24a', '#4a8c3a', '#326c30', '#235228')
RUST = P('#f0b858', '#d88a38', '#b0602a', '#824222', '#5e301c')
STRAW = P('#f0dc94', '#d6b866', '#b09048', '#866a34', '#64502a')
STONE = P('#d2cec4', '#b2aea4', '#8e8a82', '#6c6862', '#504c48')
MOSS = P('#b4d868', '#8cba4c', '#68983c', '#4a7830', '#365c28')
SNOW = P('#ffffff', '#f6fafd', '#e2ecf4', '#c2d2e0', '#9cb0c4')
WOOD = P('#eadfc8', '#cfc0a2', '#a89878', '#7e6f56', '#5c5040')
STALK = P('#d0ac74', '#ac8656', '#84623e', '#64482e', '#4a3424')
SOIL = hexc('#2c4a26')

def soft(p, ink=SOIL, k=0.55, up=False):
    """an edge below and at the sides, in the colour of what it borders; up: over the top too, for what stands clear"""
    out = {}
    for (x, y), c in p.px.items():
        for q in ((x, y + 1), (x + 1, y), (x - 1, y)) + (((x, y - 1),) if up else ()):
            if q in p.px or not (0 <= q[0] < S and 0 <= q[1] < S): continue
            e = mix(c, ink, k)
            if q not in out or sum(e) < sum(out[q]): out[q] = e
    p.px.update(out); return p

def wisps(blades, pal, tip, ink=SOIL, foot=13):
    """single blades with air between them, bending over at the tip: (how far, how high) each; a little shade at the foot"""
    p = Pad(); lo, hi = min(b[0] for b in blades), max(b[0] for b in blades)
    for i, (dx, y) in enumerate(blades):
        for k in range(foot - y + 1):
            t = k / (foot - y); x = round(7.5 + dx * 0.3 + dx * 0.7 * t ** 1.8)
            p.put(x, foot - k, pal[3] if t < 0.2 else tip if t > 0.86 else pal[1 + i % 2])
    for x in range(round(7.5 + lo * 0.3) - 1, round(7.5 + hi * 0.3) + 2): p.put(x, foot + 1, pal[4])
    return p

# ---- Flowers: leaves at the foot, stems, and heads of a shape of their own by look ----
HEADS = {   # letters: a light, b the petal, c its shade, h the heart
    'daisy': ['.ab.', 'abhb', 'bhbc', '.bc.'], 'cup': ['a.b', 'abb', 'bbc', '.c.'], 'star': ['.a.', 'ahb', '.c.'], 'bell': ['ab.', 'abb', 'c.c'], 'bud': ['ab', 'bc'],
}
def head(p, x, y, kind, pal, heart):
    cells = {}
    for j, row in enumerate(HEADS[kind]):
        for i, ch in enumerate(row):
            if ch != '.': cells[(x + i, y + j)] = heart if ch == 'h' else pal['abc'.index(ch)]
    p.over(cells)
def flowers(sets):
    LAY = [   # [(foot), [(head x, y, kind)]]
        ((7, 13), [(2, 5, 'daisy'), (9, 3, 'daisy'), (6, 8, 'star'), (11, 9, 'star')]),
        ((8, 13), [(3, 7, 'cup'), (7, 3, 'cup'), (11, 6, 'cup')]),
        ((7, 13), [(2, 8, 'star'), (5, 4, 'star'), (9, 6, 'star'), (12, 9, 'star'), (7, 10, 'bud')]),
        ((8, 13), [(4, 4, 'bell'), (9, 6, 'bell'), (3, 9, 'bud'), (12, 10, 'bud')]),
    ]
    out = []
    for (foot, heads), (pal, heart) in zip(LAY, sets):
        p = Pad(); pal, heart = P(*pal), hexc(heart)
        for hx, hy, k in heads: p.stem([foot, ((foot[0] + hx + 1) / 2, hy + 4), (hx + 1, hy + 2)], [GREEN[2]] * 4)
        for a, b in ((-4, 11), (4, 11), (-2, 10), (2, 10)): p.blade(foot[0], foot[1], foot[0] + a, b, 2, GREEN, bend=a * 0.2, rib=False)
        soft(p)
        for hx, hy, k in heads: head(p, hx, hy, k, pal, heart)
        out.append(p)
    return out

def clover():
    out = []
    for spots, bloom in ([[(4, 8), (9, 6), (7, 11), (12, 10)], [(6, 4)]], [[(4, 6), (8, 10), (12, 7), (4, 12)], []], [[(5, 6), (10, 8), (4, 11), (9, 12)], [(12, 4), (2, 7)]], [[(6, 8), (11, 10), (6, 12)], [(10, 5)]]):
        p = Pad()
        for x, y in spots:
            p.dots([(x, y - 1), (x - 1, y), (x - 2, y + 1), (x + 2, y + 1)], GREEN[1]); p.dots([(x + 1, y - 1), (x + 1, y), (x - 1, y + 1), (x + 1, y + 1)], GREEN[2]); p.dots([(x, y)], GREEN[0]); p.dots([(x, y + 1)], GREEN[3])
        soft(p, k=0.4)
        for x, y in bloom:
            p.stem([(x, y + 2), (x, y + 5)], [GREEN[2]] * 4)
            p.art(x - 1, y - 1, ['.a.', 'aab', 'bcb'], f=P('#fdf6ee', '#f2d4dc', '#d09cb0'))
        out.append(p)
    return out

def tall(pal, seed=None):
    out = []
    for blades in ([(-6, 8), (-4, 4), (-1, 6), (1, 2), (3, 5), (6, 7)], [(-6, 10), (-3, 6), (0, 4), (3, 2), (5, 8)], [(-6, 5), (-3, 3), (-1, 8), (2, 5), (6, 9)], [(-4, 7), (-2, 9), (1, 4), (4, 6), (6, 10)]):
        p = wisps(blades, pal, pal[0])
        if seed:
            for dx, y in sorted(blades, key=lambda b: b[1])[:2]:
                x = round(7.5 + dx); p.dots([(x, y - 1), (x, y)], seed[0]); p.dots([(x, y + 1), (x + (1 if dx > 0 else -1), y)], seed[1])
        out.append(p)
    return out

ROCKS = [   # [(cx, top, widths)], one lot a look
    [(6, 7, [4, 6, 7, 6]), (12, 10, [2, 3, 3])],
    [(5, 9, [3, 4, 4]), (10, 6, [3, 5, 5]), (10, 12, [2, 3])],
    [(8, 8, [4, 7, 8, 7]), (3, 12, [2, 2])],
    [(4, 7, [2, 3, 3]), (8, 11, [3, 4]), (12, 8, [2, 3, 2])],
]
def pebbles(snow=False):
    out = []
    for lot in ROCKS:
        p = Pad()
        for cx, y, w in lot: p.body(cx, y, w, STONE)
        if snow: cap(p, 1)
        out.append(soft(p, k=0.5))
    return out
def cap(p, deep):
    top = {}
    for x, y in p.px:
        if (x, y - 1) not in p.px: top.setdefault(x, []).append(y)
    for x, ys in top.items():
        for y in ys:
            for d in range(deep):
                if (x, y + d) in p.px: p.px[(x, y + d)] = SNOW[1] if d < deep - 1 or deep == 1 else SNOW[3]

BOULDERS = [[(8, 6, [5, 8, 10, 11, 11, 10])], [(6, 6, [4, 6, 8, 8, 8, 7]), (12, 9, [3, 4, 4, 3])], [(9, 7, [6, 9, 10, 10, 9]), (4, 11, [3, 4])], [(8, 5, [4, 6, 8, 9, 10, 10, 9])]]
def moss(snow=False):
    """a stone sunk in the ground, moss lying over its shoulder and hanging down in tongues"""
    out = []
    for n, lot in enumerate(BOULDERS):
        p = Pad()
        for cx, y, w in lot: p.body(cx, y, w, STONE)
        if snow: cap(p, 2)
        else:
            top = {}
            for x, y in p.px: top[x] = min(y, top.get(x, 99))
            lo, hi = min(top), max(top); reach = lo + (hi - lo) * (0.72 if n % 2 else 0.6)
            for x, y in top.items():
                if not (lo < x < reach if n != 2 else x > hi - (hi - lo) * 0.65): continue
                d = [2, 3, 2, 4, 1][(x * 3 + n) % 5]
                for k in range(d):
                    if (x, y + k) in p.px: p.px[(x, y + k)] = MOSS[0 if k == 0 and x % 3 == n % 3 else 1 if k == 0 else 3 if k == d - 1 else 2]
        out.append(soft(p, k=0.5))
        if not snow:   # grass grown up against its foot
            low = max(y for _, y in p.px); side = 3 + n * 2
            p.dots([(side, low), (side, low - 1), (side + 2, low), (side + 6, low), (side + 6, low - 1)], GREEN[2])
    return out

FERNS = [   # tones 0 to 4; fronds that spring from one crown, arch over and droop
    ['......0.......', '..00.010.00...', '.01210202101..', '00.12.2.21.10.', '1.0123.3210.1.', '.011.232.110..', '0121123211210.', '12.223332.2.21', '1...23332...1.', '..1223.3221...', '.12.2.4.2.21..', '......4.......'],
    ['...00.........', '..0110...00...', '.0.121.00110..', '.011.21.12.10.', '....1232.21.0.', '.001.232.2....', '01121123221100', '12.2.233.2.211', '1..122332.2..1', '..12..42.21...', '..1...4...1...'],
    ['.........00...', '..000...0110..', '.01110.012.0..', '01.1210.21.10.', '1.0..212.2.1..', '.01122.232.00.', '012.1223211210', '1..12.332.2.21', '..12.2332.12.1', '..1...42...1..'],
    ['.....00.......', '....0120.000..', '.00..121.1110.', '01110.2.21.10.', '1.0121232.1.1.', '.011.2332.00..', '012.22332221..', '1..12.33.2.10.', '..12.2332..21.', '..1...4.1...1.', '......4.......'],
]
def fern(pal):
    out = []
    for rows in FERNS:
        p = Pad(); y0 = 14 - len(rows)
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != '.': p.put(1 + i, y0 + j, pal[int(ch)])
        for x, y in list(p.px):   # leaf over leaf: a shade right under each, so the fronds stand off the grass
            if y > y0 + 3 and (x, y + 1) not in p.px and y < 14: p.put(x, y + 1, pal[4])
        out.append(p)
    return out

CAPS = {'brown': P('#e2b47c', '#c08a50', '#94623a', '#6c4428'), 'red': P('#f49078', '#d8503c', '#ac3430', '#7c2428')}
def mushrooms(autumn=False):
    big = ['..11..', '.1112.', '112223', '.sst..', '..st..', '..st..']; mid = ['.11.', '1123', '.st.', '.st.']; wee = ['12', 'st']
    LAY = [('brown', [(big, 2, 5), (mid, 8, 8)]), ('red', [(big, 6, 4), (mid, 2, 9), (wee, 12, 11)]), ('brown', [(mid, 3, 5), (mid, 8, 8), (wee, 5, 11)]), ('red', [(mid, 5, 8), (wee, 10, 11)])]
    extra = [[(wee, 6, 12), (mid, 11, 5)], [(wee, 11, 7)], [(big, 9, 2)], [(big, 8, 3)]]
    out = []
    for (hue, lot), more in zip(LAY, extra):
        p = Pad()
        for rows, x, y in sorted(lot + (more if autumn else []), key=lambda m: m[2] + len(m[0])):
            c = CAPS[hue]; cells = {}
            for j, row in enumerate(rows):
                for i, ch in enumerate(row):
                    if ch != '.': cells[(x + i, y + j)] = {'1': c[1], '2': c[1], '3': c[2], 's': hexc('#f6ecd8'), 't': hexc('#cdb898')}[ch]
            for (a, b) in list(cells):
                if (a, b - 1) not in cells and rows[b - y][a - x] == '1': cells[(a, b)] = c[0]
                if rows[b - y][a - x] in '123' and rows is not wee and (a, b + 1) in cells and rows[b - y + 1][a - x] in 'st': cells[(a, b)] = c[2]
            if hue == 'red' and rows is not wee: cells[(x + len(rows[0]) // 2, y + 1)] = hexc('#fff4e4')
            if hue == 'red' and rows is big: cells[(x + 1, y + 2)] = cells[(x + 4, y + 2)] = hexc('#ffe4d4')
            p.over(cells)
        out.append(soft(p, k=0.6, up=True))
    return out

LEAF = [['.12.', '1223', '.23s'], ['1..', '122', '.23', '..s'], ['.1.1', '1222', '.223', 's.3.'], ['12', '23']]
def leaves(hues, n):
    out = []
    SPOTS = [[(2, 9, 0), (9, 4, 1), (8, 11, 2), (4, 4, 3), (12, 9, 3)], [(3, 3, 2), (10, 8, 0), (4, 10, 1), (11, 3, 3), (8, 13, 3)], [(6, 6, 0), (2, 11, 3), (11, 10, 1), (10, 2, 2), (3, 2, 3)], [(9, 9, 2), (3, 6, 1), (7, 2, 0), (5, 12, 3), (12, 5, 3)]]
    for k, spots in enumerate(SPOTS):
        p = Pad()
        for i, (x, y, shape) in enumerate(spots[:n]):
            c = P(*hues[(i + k) % len(hues)])
            p.over({(x + a, y + b): c[3] if ch == 's' else c[int(ch) - 1] for b, row in enumerate(LEAF[shape]) for a, ch in enumerate(row) if ch != '.'})
        q = {}
        for (x, y) in p.px:
            if (x, y + 1) not in p.px: q[(x, y + 1)] = mix(hexc('#5a8c40'), SOIL, 0.5)   # its shade, no edge: it lies flat
        p.px.update({k: v for k, v in q.items() if k[1] < 15}); out.append(p)
    return out

def heather(pal):
    """a low mound of wiry stems with spikes of small bells"""
    bells, out = P(*pal), []
    for spikes in ([(2, 8), (4, 5), (7, 6), (9, 3), (12, 7)], [(3, 6), (6, 4), (8, 7), (11, 5), (13, 9)], [(2, 9), (5, 6), (8, 4), (10, 7), (12, 5)], [(3, 5), (5, 8), (8, 5), (10, 8), (13, 7)]):
        p = Pad(); p.body(7.5, 9, [7, 10, 12, 12, 10], P('#7c9a50', '#5f8040', '#486a36', '#38542e', '#2c4426'), glint=False)
        for i, (x, y) in enumerate(spikes): p.stem([(7.5 + (x - 7.5) * 0.7, 11), (x, y)], P('#6a8a44', '#5f8040', '#5f8040', '#486a36'))
        for i, (x, y) in enumerate(spikes):
            for d in range(4): p.put(x + (d % 2 if d else 0), y + d, bells[0 if d == 0 else 1 if d < 3 else 2]); p.put(x - (d == 2), y + d, bells[1 if d < 3 else 2])
        p.dots([(5, 10), (9, 10), (7, 12), (11, 12), (3, 12)], bells[2]); p.dots([(6, 9), (10, 11), (4, 11)], bells[1])
        out.append(soft(p, k=0.5))
    return out

def twigs():
    """dead stalks standing out of the snow, some bent over, some with a seed head"""
    out = []
    for lot in ([(-5, 6, 0), (-2, 3, 1), (1, 6, 0), (3, 2, 1), (6, 8, 0)], [(-4, 4, 1), (-1, 7, 0), (2, 4, 0), (5, 5, 1)], [(-6, 8, 0), (-3, 4, 0), (0, 3, 1), (4, 6, 0)], [(-3, 6, 1), (0, 4, 0), (2, 7, 0), (5, 3, 1), (-6, 9, 0)]):
        p = Pad()
        for i, (dx, y, seed) in enumerate(lot):
            p.stem([(7 + dx * 0.25, 13), (7 + dx * 0.6, (13 + y) / 2), (7 + dx, y)], [STALK[1]] * 2 + [STALK[1 + i % 2], STALK[2]])
            if seed: p.dots([(7 + dx, y - 1), (7 + dx, y)], STALK[0]); p.dots([(7 + dx + 1, y)], STALK[2]); p.dots([(7 + dx, y - 2)], SNOW[0])
            elif dx: s = 1 if dx > 0 else -1; p.dots([(7 + dx + s, y + 1), (7 + dx + s, y + 2)], STALK[2]); p.put(7 + dx, y - 1, SNOW[0])
        for x, y, w in ((4, 13, 7), (3, 14, 10)):
            for i in range(w): p.put(x + i, y, SNOW[1] if y == 13 else SNOW[3])
        out.append(p)
    return out

def shells():
    PINK, CREAM, BLUE = P('#fff0e4', '#f6c8b0', '#dc9880', '#b06c5c'), P('#fffaf0', '#f0e0c4', '#cfb490', '#a08462'), P('#f0f4fa', '#c8d0e4', '#98a2c4', '#6e7496')
    fan = ['.121.', '12121', '13131', '.232.', '..3..']; whorl = ['.112..', '122311', '132223', '.23333', '....3.']; star = ['...1...', '...2...', '1122233', '.12233.', '.12.23.', '.2...3.']; wee = ['121', '.3.']
    out = []
    for lot in ([(fan, PINK, 3, 5), (wee, CREAM, 10, 11)], [(whorl, CREAM, 6, 7), (wee, PINK, 2, 4)], [(star, P('#ffd09a', '#f09a5c', '#c86c40', '#984a30'), 5, 5)], [(fan, BLUE, 8, 8), (fan, CREAM, 2, 4)]):
        p = Pad()
        for rows, c, x, y in lot: p.over({(x + i, y + j): c[int(ch) - 1] for j, row in enumerate(rows) for i, ch in enumerate(row) if ch != '.'})
        out.append(soft(p, hexc('#8a6a48'), 0.55))
    return out

def weed():
    """seaweed left by the tide: ribbons with bladders"""
    KELP, out = P('#a8b058', '#7c8c40', '#5a6e34', '#40542c', '#304024'), []
    for ribs, bl in (([[(2, 8), (6, 6), (9, 9), (13, 7)], [(4, 11), (8, 9), (12, 11)]], [(6, 5), (12, 6), (5, 11)]), ([[(2, 6), (5, 9), (10, 7), (13, 10)], [(3, 11), (7, 12), (9, 9)]], [(4, 7), (11, 7), (6, 12)]),
                     ([[(3, 10), (6, 7), (11, 8), (13, 5)]], [(5, 7), (9, 8)]), ([[(2, 9), (7, 11), (13, 9)], [(5, 6), (7, 10), (11, 6)]], [(5, 5), (11, 5), (4, 10)])):
        p = Pad()
        for r in ribs: p.stem(r, [KELP[1], KELP[1], KELP[2], KELP[3]], w=2)
        soft(p, hexc('#8a6a48'), 0.5); p.dots(bl, KELP[0]); out.append(p)
    return out

def driftwood():
    out = []
    for a, b, fork in (((2, 9), (13, 7), [(8, 8), (10, 4)]), ((2, 6), (13, 10), [(6, 8), (4, 11)]), ((3, 11), (12, 5), [(7, 8), (6, 4)]), ((2, 10), (13, 10), [(5, 10), (3, 6)])):
        p = Pad(); p.stem(fork, [WOOD[1], WOOD[1], WOOD[2], WOOD[2]])
        n, cells = b[0] - a[0], {}
        for i in range(n + 1):
            y = round(a[1] + (b[1] - a[1]) * i / n); fat = 2 if i < 2 or i > n - 3 else 3
            for d in range(fat): cells[(a[0] + i, y + d)] = WOOD[0 if d == 0 else 1 if d < fat - 1 else 2]
            if fat == 3 and i % 4 == 2: cells[(a[0] + i, y + 1)] = WOOD[2]; cells[(a[0] + i + 1, y + 1)] = WOOD[2]
        cells[(a[0], a[1] + 1)] = WOOD[3]; p.over(cells); out.append(soft(p, hexc('#7a5c3c'), 0.55))
    return out

def cracks():
    DARK, LIT, out = hexc('#6a645a'), hexc('#c4beb2'), []
    for lines in ([[(2, 5), (6, 7), (8, 10), (13, 11)], [(6, 7), (9, 4)]], [[(3, 12), (6, 9), (7, 5), (11, 3)], [(6, 9), (11, 10)]], [[(2, 8), (7, 7), (10, 9), (13, 6)], [(10, 9), (11, 13)]], [[(4, 3), (6, 7), (5, 11), (8, 13)], [(6, 7), (12, 8)]]):
        p, q = Pad(), {}
        for l in lines: p.stem(l, [DARK] * 4)
        for x, y in p.px:
            if (x, y + 1) not in p.px: q[(x, y + 1)] = LIT
        p.px.update(q); out.append(p)
    return out

def bloom():
    """the island's big flowers: five petals round a gold heart over glossy leaves"""
    PET = ['.ab.ab.', 'aabbabb', '.bbhbbc', 'abbhhbb', 'bbc.cbc', '.c...c.']; BUD = ['.a.', 'abb', 'bbc', '.c.']
    LEAFY, out = P('#8cd070', '#56a84e', '#358440', '#246436', '#1a4c2c'), []
    for hues, at, bud in ((('#ffb09a', '#ee5c44', '#b8342e'), (4, 4), (11, 3)), (('#ffd0e4', '#f080b0', '#c04c84'), (5, 5), (2, 3)), (('#fff4d8', '#ffc85c', '#e08a30'), (3, 5), (11, 8)), (('#ffffff', '#f4d8ec', '#d09cc8'), (6, 4), (2, 8))):
        p = Pad(); fx, fy = at[0] + 3, 13
        for dx, ty in ((-6, 10), (6, 10), (-5, 6), (5, 7), (-2, 13), (3, 13)): p.blade(fx, 9, max(1, min(14, fx + dx)), ty, 3, LEAFY, bend=dx * 0.15)
        soft(p, k=0.5); c = [hexc(h) for h in hues]
        p.stem([(fx, 9), (bud[0] + 1, bud[1] + 3)], [LEAFY[2]] * 4)
        for rows, (x, y) in ((BUD, bud), (PET, at)): p.over({(x + i, y + j): hexc('#ffe070') if ch == 'h' else c['abc'.index(ch)] for j, row in enumerate(rows) for i, ch in enumerate(row) if ch != '.'})
        out.append(p)
    return out

def marram(snow=False):
    """dune grass, all of it bent the way the sea wind blows"""
    pal = P('#e6e6b8', '#aeb468', '#8a9450', '#6a7540', '#a08a5c') if not snow else P('#f4f6ee', '#b4b08e', '#98946f', '#7a7658', '#b0b0a4')
    LOTS = [[(-4, 8), (-1, 4), (2, 6), (4, 3), (6, 8)], [(-3, 6), (0, 3), (3, 7), (6, 5)], [(-5, 9), (-2, 5), (1, 7), (3, 2), (6, 6)], [(-2, 7), (1, 4), (4, 9), (6, 6)]]
    return [wisps(lot, pal, pal[0]) for lot in LOTS]

AUTUMN = [('#ffc46a', '#ec8a34', '#b8562a', '#7c3c22'), ('#f49a6a', '#d8543c', '#a03430', '#6c2828'), ('#f8dc80', '#dcae40', '#a87e2c', '#745620')]
FADED = [('#c8c070', '#9c9a48', '#747634', '#545628'), ('#d0a878', '#a87e50', '#7c5a38', '#5a4028')]
ART = {
    'flowers': lambda: flowers([(('#ffffff', '#f6eee0', '#d4c4b8'), '#f0be44'), (('#ffd4de', '#f49cb4', '#cc6c90'), '#ffffff'), (('#fff0a0', '#f4cc4c', '#cc9430'), '#e08a30'), (('#e0ccf8', '#b894e4', '#8a68bc'), '#ffffff')]),
    'flowers-Summer': lambda: flowers([(('#ffffff', '#f8f0dc', '#d8c8ac'), '#f0b03c'), (('#ff9a8c', '#e4505a', '#a83448'), '#ffffff'), (('#b4d4ff', '#74a4ec', '#4c74bc'), '#fff6c0'), (('#ffd878', '#f4a83c', '#c47428'), '#ffffff')]),
    'flowers-Autumn': lambda: flowers([(('#ffcc80', '#ec9238', '#b8602a'), '#7a4024'), (('#f8907c', '#d0503c', '#943030'), '#ffffff'), (('#e8c0e4', '#b880bc', '#845488'), '#f4d060'), (('#f8dc8c', '#d8aa40', '#a0782c'), '#ffffff')]),
    'clover': clover,
    'tall': lambda: tall(GREEN), 'tall-Summer': lambda: tall(GREEN, P('#ecd888', '#c4a454')), 'tall-Autumn': lambda: tall(STRAW, P('#f4dca0', '#b88848')),
    'pebbles': pebbles, 'pebbles-snow': lambda: pebbles(True),
    'fern': lambda: fern(FERN), 'fern-Autumn': lambda: fern(RUST),
    'mushrooms': mushrooms, 'mushrooms-Autumn': lambda: mushrooms(True),
    'leaves': lambda: leaves(FADED, 3), 'leaves-Autumn': lambda: leaves(AUTUMN, 5),
    'moss': moss, 'moss-snow': lambda: moss(True),
    'heather': lambda: heather(('#ecb4f0', '#c47cd0', '#8c4c9c')), 'heather-Spring': lambda: heather(('#f8d4e8', '#dca0c8', '#a86c98')), 'heather-Autumn': lambda: heather(('#d09aa4', '#a4647c', '#744058')),
    'twigs': twigs, 'shells': shells, 'weed': weed, 'driftwood': driftwood, 'marram': marram, 'marram-snow': lambda: marram(True), 'cracks': cracks, 'bloom': bloom,
}

def build(path):
    img = Image.new('RGBA', (S * LOOKS, S * len(ART)), (0, 0, 0, 0))
    for row, (name, make) in enumerate(ART.items()):
        pads = make(); assert len(pads) == LOOKS, name
        for look, p in enumerate(pads):
            for (x, y), c in p.px.items():
                if 1 <= x <= 14 and 1 <= y <= 14: img.putpixel((look * S + int(x), row * S + int(y)), tuple(c) + (255,))
    save_sheet(img, path)

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/sprites/cover.png'))
