# Builds assets/sprites/lights.png (roadmap 424): python3 tools/sprites/lights.py [assets/sprites/lights.png]
# What gives light: hearths, stoves, ranges, the forge, lamps, lanterns and candles, and the flames that move in them
# (LIGHTS_SHEET in src/data/sprites.js). Three bands of 48 rows, as furniture.png: main and second in the greys that
# render/ramp.js turns into a piece's two colours (240 lit, 255 the colour, 205 its shade, 160 its deep shade, 105 the
# outline), and ink, whose colours are its own. A fixture stands on row 46 with its outline on 47. Under the bands, the
# flames: a row a kind, 4 frames across, in their own colours. Fixtures are painted unlit; the game lays the flame in.
import math, os, random, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ROOT, save_sheet
from carve import hexc, mix, ramp

H, BANDS = 48, ('main', 'second', 'ink')
TONE = (240, 255, 205, 160, 105)
M, S = [('main', t) for t in TONE], [('second', t) for t in TONE]
I = lambda *hs: [('ink', c) for c in ramp(*hs)]
DARK = hexc('#1a1418')
IRON = I('#aab4c0', '#6e7885', '#4c5560', '#353b45', '#22262e')
WOOD = I('#e0ac6c', '#b47e48', '#8c5c34', '#663f24', '#432818')
BRASS = I('#fff0b0', '#ecc060', '#c4913c', '#8e6226', '#583a1a')
WAX = I('#fffef4', '#f8ecd0', '#e4d2aa', '#bea57c', '#8c7252')
GLOW = I('#fffdf0', '#fff0b8', '#ffd87c', '#f2ac4c', '#b8702c')
SOOT = I('#4a3830', '#33262a', '#261c22', '#1b1419', '#120d11')
BARK = I('#a87a50', '#7c5434', '#583a26', '#3c271c', '#281a14')
STONE = I('#d2ccba', '#aca694', '#878170', '#625c50', '#454038')
STEEL = I('#f0f4f8', '#c2cad4', '#929ca8', '#68717c', '#444b55')

class Art:
    def __init__(s, w): s.w, s.px = w, {}
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < H: s.px[(x, y)] = c
    def fill(s, x, y, w, h, c):
        for j in range(h):
            for i in range(w): s.put(x + i, y + j, c)
    def under(s, cells):
        """what a part hides darkens a step just below it"""
        for x, y in cells:
            q = (x, y + 1)
            if q in cells or q not in s.px: continue
            b, c = s.px[q]
            s.px[q] = (b, {240: 205, 255: 205, 205: 160}.get(c, c)) if b != 'ink' else (b, mix(c, DARK, 0.35))
    def box(s, x, y, w, h, pal, round_=False):
        """a slab lit from the top left; round_: shaded across, as a pipe or a post is"""
        cells = {}
        for j in range(h):
            for i in range(w):
                if round_: k = (i + 0.5) / w; t = 1 if k < 0.3 else 2 if k < 0.6 else 3; t = 0 if w > 2 and i == 1 and w > 3 or w == 3 and i == 0 else t
                else: t = 0 if j == 0 and i < w - 1 else 1 if i == 0 else 3 if j == h - 1 or i == w - 1 else 1
                cells[(x + i, y + j)] = pal[t]
        s.under(cells)
        for q, c in cells.items(): s.put(*q, c)
    def rows(s, cx, y, widths, pal):
        """a turned thing by the widths of its rows, lit as round"""
        cells = {}
        for j, w in enumerate(widths):
            x0 = math.floor(cx - w / 2 + 0.5)
            for i in range(w):
                k = (i + 0.5) / w
                cells[(x0 + i, y + j)] = pal[1 if w < 3 and i == 0 else 3 if w < 3 else 0 if 0.16 < k < 0.36 and w > 4 else 1 if k < 0.5 else 2 if k < 0.8 else 3]
        s.under(cells)
        for q, c in cells.items(): s.put(*q, c)
    def outline(s):
        out = {}
        for (x, y), (b, c) in s.px.items():
            for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
                if q in s.px or not (0 <= q[0] < s.w and 0 <= q[1] < H): continue
                k = (b, 105) if b != 'ink' else (b, mix(c, DARK, 0.78))
                if q not in out or b != 'ink': out[q] = k
        s.px.update(out); return s

def masonry(s, x, y, w, h, pal, seed, course=4, inside=lambda i, j: True):
    """coursed stones of uneven length, each lit along its top and left, a few a shade darker, mortar between"""
    R = random.Random(seed)
    for j in range(h):
        for i in range(w):
            if inside(x + i, y + j): s.put(x + i, y + j, pal[3])
    top = 0
    while top < h:
        i, tall = -R.randrange(0, 5), min(course, h - top)
        while i < w:
            n, base = R.randrange(5, 9), R.choice((1, 1, 1, 2))
            for b in range(tall - 1):
                for a in range(n - 1):
                    q = (x + i + a, y + top + b)
                    if not (0 <= i + a < w and inside(*q)): continue
                    s.put(*q, pal[0 if b == 0 and a < n - 2 and base == 1 else base + 1 if b == tall - 2 or a == n - 2 else base])
            i += n
        top += course

def arch(cx, top, half, foot):
    """a mouth with a rounded head"""
    return lambda x, y: top <= y <= foot and abs(x + 0.5 - cx) <= half - (max(0, 3 - (y - top)) ** 2) * 0.42

def mouth(s, inside, x0, x1, top, foot, ring=None):
    """a firebox: the soot of its back, a few of its bricks, the glow low on its sides"""
    cells = [(x, y) for y in range(top, foot + 1) for x in range(x0, x1 + 1) if inside(x, y)]
    if ring:
        for x, y in cells:
            for q in ((x - 1, y), (x + 1, y), (x, y - 1), (x - 1, y - 1), (x + 1, y - 1)):
                if not inside(*q) and q[1] <= foot: s.put(*q, ring[0 if q[1] < top + 2 and (q[0] + q[1]) % 3 else 2 if (q[1] % 3 == 0 or q[1] < top + 2) else 1])
    for x, y in cells:
        k = (y - top) / max(1, foot - top)
        s.put(x, y, SOOT[4 if k < 0.2 else 3 if k < 0.45 else 2])
        if (y - top) % 3 == 2 and k > 0.2 and (x + (y - top)) % 5: s.put(x, y, SOOT[1 if k > 0.5 else 2])
        if k > 0.45 and (not inside(x - 1, y) or not inside(x + 1, y)): s.put(x, y, ('ink', hexc('#8a4426')))

def logs(s, x, y, w):
    """two logs on the irons, their cut ends pale, embers under them"""
    for i in range(w): s.put(x + i, y + 2, ('ink', hexc(('#e8642a', '#ffb040', '#b83c1c', '#e8642a', '#7a2a1a')[(i * 7) % 5])))
    for i in range(w): s.put(x + i, y, BARK[1 if i % 4 else 0]); s.put(x + i, y + 1, BARK[3 if i % 3 else 2])
    for a in (x, x + w - 1): s.put(a, y, WOOD[0]); s.put(a, y + 1, WOOD[1])

# ---- the hearths ----
def hearth(s):   # 36 wide, its two tiles at 2 to 33: a chimney breast, a beam of a mantel, an arched mouth, a slab before it
    masonry(s, 4, 18, 28, 12, M, 11)
    s.box(2, 17, 32, 2, M)   # the cornice
    s.fill(3, 19, 30, 1, M[3])
    inside = arch(18, 34, 9.5, 44)
    masonry(s, 2, 31, 32, 15, M, 5)
    s.box(2, 31, 4, 14, M); s.box(30, 31, 4, 14, M)   # the jambs, one stone to each course
    for y in (35, 39, 43):
        for x in (2, 30): s.fill(x, y, 4, 1, M[3])
    mouth(s, inside, 8, 28, 34, 44, ring=M)
    s.box(16, 32, 4, 3, M)   # the keystone
    logs(s, 11, 42, 14)
    for x in (10, 25): s.fill(x, 40, 1, 5, IRON[1]); s.put(x, 39, BRASS[1])   # firedogs
    s.box(1, 28, 34, 3, S); s.fill(1, 29, 34, 1, S[1])   # the mantel, on two brackets
    for i in range(3, 33, 6): s.put(i, 29, S[2]); s.put(i + 1, 29, S[2])
    for x in (4, 30): s.box(x, 31, 2, 2, S)
    s.box(1, 45, 34, 2, M)
    for x in (9, 18, 27): s.put(x, 45, M[2]); s.put(x, 46, M[4])

def smallhearth(s):   # a tile wide, to buy: brick round its mouth in the second colour
    masonry(s, 3, 20, 12, 11, M, 3)
    s.box(2, 19, 14, 2, M)
    masonry(s, 1, 31, 16, 14, M, 21)
    inside = arch(9, 34, 5.5, 44)
    mouth(s, inside, 3, 14, 34, 44, ring=S)
    logs(s, 5, 42, 8)
    s.box(0, 29, 18, 2, WOOD); s.fill(1, 30, 16, 1, WOOD[2])
    s.box(0, 45, 18, 2, M); s.put(6, 46, M[4]); s.put(12, 46, M[4])

# ---- cast iron ----
def grate(s, x, y, w, h):
    """a fire seen through bars: the game lays its flame behind them"""
    s.fill(x, y, w, h, SOOT[3]); s.fill(x, y + h - 1, w, 1, ('ink', hexc('#c8501e')))
    for i in range(0, w, 2): s.put(x + i, y + h - 1, ('ink', hexc('#ffb040')))
def door(s, x, y, w, h, pal, knob=BRASS):
    s.box(x, y, w, h, pal); s.fill(x + 1, y + 1, w - 2, h - 2, pal[2]); s.fill(x + 1, y + 1, w - 2, 1, pal[1]); s.put(x + w - 2, y + h // 2, knob[0])
def pipe(s, x, top, foot):
    s.box(x, top, 4, foot - top, IRON, round_=True)
    for y in (top + 4, foot - 4): s.fill(x - 1, y, 6, 1, IRON[1]); s.fill(x - 1, y + 1, 6, 1, IRON[4])

def stove(s):   # 18 wide, its tile at 1 to 16: main the iron, second its rails
    pipe(s, 11, 17, 34)
    for x in (3, 13): s.fill(x, 45, 2, 2, M[3]); s.put(x, 45, M[2])
    s.box(2, 35, 14, 11, M); s.fill(14, 36, 1, 9, M[3])
    s.box(1, 33, 16, 2, M); s.fill(1, 35, 16, 1, S[1]); s.fill(12, 35, 5, 1, S[2])   # the plate and the rail round it
    s.box(4, 37, 9, 7, M); grate(s, 5, 38, 7, 5)
    for x in (5, 8, 11): s.put(x, 38, M[3])
    s.put(13, 40, S[0]); s.put(13, 41, S[2])
    s.fill(4, 45, 10, 1, M[4])

def range2(s):   # 34 wide, its two tiles at 1 to 32: an oven, a warming drawer, the firebox under the flue
    pipe(s, 26, 17, 34)
    for x in (3, 29): s.fill(x, 45, 2, 2, M[3])
    s.box(2, 35, 30, 11, M); s.fill(30, 36, 1, 9, M[3])
    s.box(1, 33, 32, 2, M); s.fill(1, 35, 32, 1, S[1]); s.fill(24, 35, 9, 1, S[2])
    for x in (4, 12): s.fill(x, 33, 5, 1, M[3]); s.fill(x + 1, 33, 3, 1, M[2])   # the plates' rings
    s.box(4, 37, 9, 8, M); s.fill(5, 38, 7, 6, M[2]); s.fill(5, 38, 7, 1, M[1]); s.fill(6, 40, 5, 1, S[0]); s.fill(6, 41, 5, 1, M[4])
    s.box(14, 37, 7, 4, M); s.fill(16, 39, 3, 1, S[0]); s.box(14, 41, 7, 4, M); s.fill(16, 43, 3, 1, S[0])
    s.box(22, 37, 9, 7, M); grate(s, 23, 38, 7, 5)
    for x in (23, 26, 29): s.put(x, 38, M[3])

def pot(s):   # what stands on a stove with nothing else on it: main its colour
    s.rows(5, 41, [8, 9, 9, 8, 6], M); s.fill(1, 41, 8, 1, M[0]); s.fill(2, 40, 6, 1, IRON[1]); s.put(4, 39, IRON[0]); s.put(5, 39, IRON[2])
    s.put(0, 42, IRON[2]); s.put(9, 42, IRON[3])

def forge(s):   # 52 wide, its three tiles at 2 to 49: main the stone, second the hood
    s.box(21, 16, 10, 7, S, round_=True); s.fill(20, 18, 12, 1, S[0]); s.fill(20, 19, 12, 1, S[3])
    for j in range(9):   # the hood, spreading as it comes down
        x0, x1 = 18 - j * 2 + (j > 5) * (j - 5), 33 + j * 2 - (j > 5) * (j - 5)
        for x in range(x0, x1 + 1): s.put(x, 23 + j, S[0 if j == 0 or x == x0 else 3 if x > x1 - 3 or j == 8 else 1 if x < 26 else 2])
    s.box(4, 31, 44, 2, S)
    for x in range(7, 46, 6): s.put(x, 31, S[0]); s.put(x, 32, S[4])
    masonry(s, 2, 37, 48, 9, M, 8)
    s.fill(4, 33, 3, 5, M[2]); s.fill(4, 33, 1, 5, M[0]); s.fill(45, 33, 3, 5, M[3]); s.fill(45, 33, 1, 5, M[1])
    s.fill(7, 33, 38, 5, SOOT[3]); s.fill(7, 35, 38, 1, SOOT[1])
    s.box(2, 37, 48, 2, M)
    R = random.Random(4)   # the bed of coals, heaped in the middle
    for x in range(8, 44):
        t = 2 - round(1.6 * max(0, 1 - abs(x - 26) / 17))
        for y in range(35 + t, 38): s.put(x, y, ('ink', hexc(R.choice(('#ffc04a', '#f07a2a', '#d0481e', '#7a2a1c', '#4a2220')))))
    s.box(2, 45, 48, 2, M)

# ---- lamps ----
def shade(s, cx, y, widths):
    """a lit lampshade in the main colour, bright where the flame is behind it, its rims in the colour itself"""
    n = len(widths)
    for j, w in enumerate(widths):
        x0 = math.floor(cx - w / 2 + 0.5)
        for i in range(w):
            k = abs((i + 0.5) / w * 2 - 1); d = k * k + ((j - n * 0.62) / n) ** 2 * 1.5
            edge = j == 0 or j == n - 1
            s.put(x0 + i, y + j, M[0 if i < w // 2 else 2] if edge else GLOW[0] if d < 0.12 else GLOW[1] if d < 0.34 else M[0] if d < 0.62 else M[1] if i < w / 2 else M[2])

def floorlamp(s):
    s.box(8, 27, 2, 18, S, round_=True)
    for y in (31, 40): s.fill(7, y, 4, 1, S[0]); s.fill(7, y + 1, 4, 1, S[3])
    s.rows(9, 43, [4, 8, 10], S)
    shade(s, 9, 18, [6, 8, 8, 10, 10, 12, 12, 14, 14])
    s.put(8, 17, BRASS[0]); s.put(9, 17, BRASS[2]); s.fill(12, 27, 1, 3, BRASS[2]); s.put(12, 30, BRASS[0])   # a finial, a pull chain

def tablelamp(s):   # on a little table in the second colour
    for x in (4, 12): s.box(x, 39, 2, 8, S, round_=True)
    s.box(2, 36, 14, 2, S); s.box(4, 38, 10, 4, S); s.put(8, 40, BRASS[0]); s.put(9, 40, BRASS[2])
    s.rows(9, 30, [2, 4, 6, 6, 4, 6], BRASS)
    shade(s, 9, 22, [6, 8, 10, 10, 12, 12, 12])
    s.put(8, 21, BRASS[0]); s.put(9, 21, BRASS[2])

def oillamp(s):   # stands on a table: a brass font, a glass chimney in a milk-glass shade
    s.rows(6, 42, [4, 8, 6, 4, 8], BRASS)
    s.fill(5, 32, 2, 3, GLOW[2])
    for j, w in enumerate([6, 8, 10, 10, 10, 8]):
        for i in range(w):
            k = (i + 0.5) / w; s.put(6 - w // 2 + i, 35 + j, GLOW[3] if j == 5 or k > 0.88 else GLOW[2] if k < 0.12 or k > 0.72 or j == 0 else GLOW[0] if 0.34 < k < 0.66 and j > 1 else GLOW[1])

# ---- lanterns ----
def housing(s, cx, y, n=9):
    """a lantern's cap, panes in the second colour with their bars, and foot: 9 wide"""
    s.rows(cx, y, [3, 5, 9], M)
    for j in range(n):
        for i in range(9):
            x = cx - 4 + i
            if i in (0, 8): s.put(x, y + 3 + j, M[0 if i == 0 else 3])
            else: s.put(x, y + 3 + j, S[0 if 1 <= j <= n - 3 and 3 <= i <= 5 else 2 if i in (1, 7) or j in (0, n - 1) else 1])
    s.put(cx - 2, y + 4, ('ink', hexc('#ffffff'))); s.put(cx - 2, y + 5, ('ink', hexc('#ffffff')))
    s.box(cx - 4, y + 3 + n, 9, 2, M)

def walllantern(s):   # 20 wide, its tile at 1 to 16: on an iron arm from a board
    s.box(1, 28, 4, 14, WOOD); s.put(2, 30, IRON[0]); s.put(2, 39, IRON[0])
    s.fill(5, 29, 9, 1, IRON[1]); s.fill(5, 30, 9, 1, IRON[4])
    for k in range(5): s.put(5 + k, 35 - k, IRON[2])   # the stay
    s.put(14, 29, IRON[0]); s.put(11, 31, IRON[1]); s.put(11, 32, IRON[3])
    housing(s, 11, 33, 7)

def standlantern(s):   # hung from a crook on a foot
    s.box(3, 22, 2, 23, M, round_=True); s.rows(6, 44, [6, 8, 10], M)
    for x, y in ((4, 20), (5, 19), (6, 18), (7, 18), (8, 18), (9, 19), (10, 20)): s.put(x, y, M[0]); s.put(x, y + 1, M[2])
    s.put(3, 21, M[1]); s.put(4, 21, M[2]); s.put(11, 21, M[1]); s.put(11, 22, M[3])
    housing(s, 11, 23, 9)

# ---- candles ----
def stick(s, x, y, h, w=2, pal=WAX):
    """a candle with its foot on row y, wax run down one side"""
    s.fill(x, y - h + 1, w, h, pal[1]); s.fill(x + w - 1, y - h + 1, 1, h, pal[3]); s.put(x, y - h + 1, pal[0])
    if w > 2: s.fill(x + 1, y - h + 2, w - 2, h - 1, pal[2])
    if h > 4: s.put(x - 1, y - h + 3, pal[0]); s.put(x - 1, y - h + 4, pal[2])

def candle(s):   # stands on a table: a brass dish with a ring to carry it by
    s.rows(5, 45, [8, 6], BRASS); s.put(10, 44, BRASS[1]); s.put(11, 45, BRASS[2]); s.put(10, 46, BRASS[3])
    s.fill(3, 44, 4, 1, BRASS[0]); stick(s, 4, 43, 6)

def candelabrum(s):   # main the candles, second what holds them
    s.rows(9, 43, [4, 8, 10], S); s.box(8, 33, 2, 10, S, round_=True); s.fill(7, 38, 4, 1, S[0]); s.fill(7, 39, 4, 1, S[3])
    for k, y in enumerate((38, 38, 37, 36, 35, 34)):
        s.put(7 - k + (k > 4), y, S[1]); s.put(10 + k - (k > 4), y, S[3])
    for x, y in ((2, 32), (8, 30), (14, 32)): s.fill(x - 1, y, 4, 1, S[0]); s.fill(x - 1, y + 1, 4, 1, S[2]); s.fill(x, y + 2, 2, 1, S[3]); stick(s, x, y - 1, 7, 2, M)

def candlestand(s):   # the crypts': five on an iron bar
    s.rows(9, 44, [4, 8, 10], IRON); s.box(8, 35, 2, 9, IRON, round_=True); s.fill(1, 34, 16, 1, IRON[0]); s.fill(1, 35, 16, 1, IRON[3])
    for x, h in ((1, 5), (4, 7), (8, 9), (12, 6), (15, 4)): stick(s, x, 33, h)
    s.put(5, 36, WAX[1]); s.put(5, 37, WAX[2]); s.put(12, 36, WAX[1]); s.put(12, 37, WAX[2]); s.put(12, 38, WAX[3])

def stubs(s):   # burnt down in a pool of their own wax
    s.rows(6, 45, [8, 11], WAX); stick(s, 2, 44, 3); stick(s, 5, 44, 6); stick(s, 8, 44, 4)

def gravelamp(s):   # an iron cage on a stone foot
    s.box(4, 43, 10, 4, STONE); s.fill(5, 45, 8, 1, STONE[2])
    s.box(5, 41, 8, 2, IRON)
    s.fill(6, 32, 6, 9, SOOT[2]); s.fill(6, 39, 6, 2, SOOT[1]); stick(s, 8, 40, 3)
    for x in (5, 12): s.fill(x, 32, 1, 9, IRON[0 if x == 5 else 3])
    s.rows(9, 28, [2, 4, 8, 10], IRON); s.put(8, 26, IRON[1]); s.put(9, 26, IRON[1]); s.put(7, 27, IRON[1]); s.put(10, 27, IRON[3])

FIXTURES = {   # in the order and widths of LIGHTS_SHEET.at
    'hearth': (36, hearth), 'smallhearth': (18, smallhearth), 'stove': (18, stove), 'range': (34, range2), 'pot': (10, pot), 'forge': (52, forge),
    'floorlamp': (18, floorlamp), 'tablelamp': (18, tablelamp), 'oillamp': (12, oillamp), 'walllantern': (20, walllantern), 'standlantern': (18, standlantern),
    'candle': (13, candle), 'candelabrum': (18, candelabrum), 'candlestand': (18, candlestand), 'stubs': (13, stubs), 'gravelamp': (18, gravelamp),
}

# ---- the flames ----
HEAT = [hexc(h) for h in ('#fffbe0', '#ffe27a', '#ffb43a', '#f07a24', '#c8401c', '#8a2418')]
def fire(w, h, tongues, seed, sparks=0):
    """4 frames of tongues [middle, how tall, how wide], leaning and stretching round a loop"""
    out = []
    for f in range(4):
        px, a = {}, f * math.pi / 2
        for y in range(h):
            for x in range(w):
                best = 0
                for n, (cx, tall, wide) in enumerate(tongues):
                    ph = a + n * 2.1 + seed; t = (h - 0.5 - y) / (tall * (1 + 0.16 * math.sin(ph)))
                    if t >= 1: continue
                    lean = math.sin(ph + 1 + t * 2.4) * t * wide * 0.32
                    half = wide / 2 * (1 - t) ** 0.62 * (0.82 + 0.5 * math.sin(math.pi * min(1, t * 1.5)))
                    d = 1 - abs(x + 0.5 - cx - lean) / max(0.5, half)
                    if d > 0: best = max(best, d ** 0.6 * (1.08 - 0.78 * t))
                if best > 0.12: px[(x, y)] = HEAT[0 if best > 0.86 else 1 if best > 0.68 else 2 if best > 0.48 else 3 if best > 0.3 else 4 if best > 0.17 else 5]
        R = random.Random(seed * 10 + f)
        for _ in range(sparks):
            q = (R.randrange(2, w - 2), R.randrange(0, max(1, h // 3)))
            if q not in px: px[q] = HEAT[R.choice((1, 2, 3))]
        out.append(px)
    return out
def wick():
    """a candle's: 3 wide, a blue root, swaying a pixel"""
    Y, O, B = HEAT[1], HEAT[2], hexc('#6a86c8')
    return [{(1, 0): Y, (1, 1): Y, (0, 2): O, (1, 2): HEAT[0], (2, 2): O, (0, 3): Y, (1, 3): HEAT[0], (2, 3): O, (1, 4): B},
            {(1, 1): Y, (1, 2): HEAT[0], (0, 2): O, (2, 2): O, (0, 3): Y, (1, 3): HEAT[0], (2, 3): Y, (1, 4): B},
            {(2, 0): O, (1, 1): Y, (2, 1): Y, (0, 2): O, (1, 2): HEAT[0], (2, 2): Y, (0, 3): O, (1, 3): HEAT[0], (2, 3): O, (1, 4): B},
            {(0, 0): O, (0, 1): Y, (1, 1): Y, (0, 2): Y, (1, 2): HEAT[0], (2, 2): O, (0, 3): O, (1, 3): HEAT[0], (2, 3): O, (1, 4): B}]
FLAMES = [   # in the order of LIGHTS_SHEET.flames: name, w, h, frames
    ('log', 18, 12, fire(18, 12, [(9, 8.4, 9), (4.6, 6, 6), (13.6, 6.4, 6)], 1)),
    ('pit', 14, 14, fire(14, 14, [(7, 13, 9), (3.6, 7, 5), (10.6, 8, 5)], 2, 1)),
    ('small', 10, 9, fire(10, 9, [(5, 8.4, 6), (2.6, 5, 4), (7.4, 5.4, 4)], 3)),
    ('grate', 7, 4, fire(7, 4, [(1.6, 3.4, 3), (3.8, 4, 3), (5.8, 3.2, 3)], 4)),
    ('coals', 30, 6, fire(30, 6, [(15, 6, 8), (8, 4, 6), (22, 4.4, 6), (3, 2.4, 4), (27, 2.4, 4)], 5)),
    ('torch', 8, 11, fire(8, 11, [(4, 10, 6), (2.6, 5, 4), (5.6, 5.4, 4)], 6)),
    ('wick', 3, 5, wick()),
    ('lamp', 6, 8, fire(6, 8, [(3, 7, 5)], 7)),
]

def build(path):
    wide = sum(w for w, _ in FIXTURES.values()); foot = H * 3
    img = Image.new('RGBA', (wide, foot + sum(h for _, _, h, _ in FLAMES)), (0, 0, 0, 0)); x = 0
    for w, make in FIXTURES.values():
        a = Art(w); make(a); a.outline()
        for (i, j), (b, c) in a.px.items(): img.putpixel((x + i, BANDS.index(b) * H + j), (c if b == 'ink' else (c,) * 3) + (255,))
        x += w
    y = foot
    for _, w, h, frames in FLAMES:
        for f, px in enumerate(frames):
            for (i, j), c in px.items(): img.putpixel((f * w + i, y + j), c + (255,))
        y += h
    save_sheet(img, path)
    return img

if __name__ == '__main__':
    img = build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/sprites/lights.png'))
    x, y = 0, H * 3   # the layout, for LIGHTS_SHEET
    print(f'{img.width} x {img.height}')
    for k, (w, _) in FIXTURES.items(): print(f"{k}: [{x}, {w}]", end=', '); x += w
    print()
    for k, w, h, _ in FLAMES: print(f"{k}: [{y}, {w}, {h}]", end=', '); y += h
