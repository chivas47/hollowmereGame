# Builds assets/sprites/wayside.png (roadmap 419): python3 tools/sprites/wayside.py [assets/sprites/wayside.png]
# The small things that stand by the ways (WAYSIDE_SHEET in src/data/sprites.js): signposts, notices, fallen trunks and
# the neighbours' left things (data/vignettes.js). Cells are 24 x 40: the tile is the 16 x 16 at (4, 24), a thing's feet
# on row 38, its outline on 39. A column each, in the order of ART; the first row as it is, the second in winter.
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ROOT, save_sheet
from brush import Pad
from carve import hexc, mix

W, H = 24, 40
P = lambda *c: [hexc(x) for x in c]
WOOD = P('#e2b678', '#c48e54', '#9c683a', '#74482a', '#54321e')
PALE = P('#f0d8a4', '#dcb87c', '#b88e58', '#8e683e', '#684a2c')
BARK = P('#a87c50', '#86603c', '#684628', '#4c321e', '#362214')
IRON = P('#c8d0d8', '#98a2b0', '#6c7686', '#4a5260', '#323844')
STONE = P('#dcdad2', '#bab8b2', '#94928e', '#6e6c6c', '#4c4a50')
RED = P('#f4907c', '#dc5a4c', '#b43a38', '#862a30', '#5e2028')
LEAF = P('#b0dc6c', '#84bc50', '#5a963e', '#3c7032', '#28502a')
STRAW = P('#fae49c', '#e8c468', '#c89a40', '#9a702c', '#6c4c20')
SACK = P('#ecd8b0', '#d4b888', '#b09464', '#887048', '#605030')
RUST = P('#e09a64', '#bc6e42', '#92502f', '#6a3a26', '#48281e')
TEAL = P('#8cb8c4', '#5e90a0', '#42707e', '#2e525e', '#203a44')
PAPER, SHEET, INK, GOLD, SNOW, SHADE = P('#fff8e4', '#e6d8b8', '#8a7a68', '#f4c64c', '#ffffff', '#cfe0ec')
WATER, ICE = P('#9cdcec', '#5cacd0', '#3a80b0', '#2a5c8c', '#1e4468'), P('#ffffff', '#e6f4fa', '#c4e0ee', '#9cc4da', '#74a0bc')

class Thing(Pad):
    def __init__(s, winter): super().__init__(W, H); s.winter = winter
    def fill(s, x, y, w, h, c):
        for j in range(h):
            for i in range(w): s.put(x + i, y + j, c)
    def box(s, x, y, w, h, pal, grain=0):
        """a board, lit along its top and left; grain: dark flecks along it, from this seed"""
        s.over({(x + i, y + j): pal[1 if j == 0 else 3 if j == h - 1 or i == w - 1 else 1 if i == 0 else 2] for i in range(w) for j in range(h)})
        s.put(x, y, pal[0]); s.put(x + 1, y, pal[0])
        if grain:
            for j in range(1, h - 1):
                k = (grain * 5 + j * 7) % max(1, w - 5)
                for i in range(2 + (j + grain) % 2): s.put(x + 1 + k + i, y + j, pal[3] if (j + grain) % 3 else pal[1])
    def post(s, x, y, h, pal, w=3):
        s.over({(x + i, y + j): pal[0 if j == 0 else 1 if i == 0 else 3 if i == w - 1 else 2] for i in range(w) for j in range(h)})
        for j in range(3, h, 5): s.put(x + 1, y + j, pal[3])
    def ball(s, cx, cy, rx, ry, pal):
        cells = {}
        for y in range(int(cy - ry), int(cy + ry) + 2):
            for x in range(int(cx - rx), int(cx + rx) + 2):
                a, b = (x - cx) / rx, (y - cy) / ry; d = a * a + b * b
                if d > 1: continue
                lit = 0.52 - 0.36 * a - 0.56 * b - 0.12 * d
                cells[(x, y)] = pal[max(0, min(4, 4 - int(lit * 5)))]
        s.over(cells); return cells
    def wheel(s, cx, cy, rad, pal, hub=None):
        for (x, y) in [(x, y) for x in range(cx - rad, cx + rad + 1) for y in range(cy - rad, cy + rad + 1)]:
            d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            if d > rad + 0.35: continue
            s.put(x, y, pal[1] if d > rad - 0.7 and x + y < cx + cy else pal[3] if d > rad - 0.7 else pal[4] if (x - cx) * (y - cy) else pal[2])
        s.put(cx, cy, hub or pal[0])
    def writing(s, x, y, w, c, gaps=()):
        for i in range(w):
            if i not in gaps: s.put(x + i, y, c)
    def paper(s, x, y, w, h, pin=None):
        s.over({(x + i, y + j): PAPER if j < h - 1 and i < w - 1 else SHEET for i in range(w) for j in range(h)})
        for j in range(1, h - 1, 2): s.writing(x + 1, y + j + (1 if pin else 0), w - 2 - (j // 2) % 2, INK)
        if pin: s.put(x + w // 2, y, pin)
    def grass(s, *xs):
        """blades about its foot, so that it stands in the ground and not on it"""
        if s.winter: s.dots([q for x in xs for q in ((x - 1, 38), (x, 38), (x + 1, 38), (x, 37))], SNOW); return
        for x in xs: s.put(x, 38, LEAF[2]); s.put(x, 37, LEAF[1]); s.put(x + 1, 38, LEAF[3])
    def snowed(s, deep=2, skip=()):
        """snow on every top edge that is open to the sky"""
        for x in range(W):
            ys = [y for y in range(H) if (x, y) in s.px]
            if not ys or x in skip or ys[0] > 36: continue
            for i in range(deep):
                if (x, ys[0] + i) in s.px: s.px[(x, ys[0] + i)] = SNOW if i < deep - 1 or deep == 1 else SHADE
        return s

def arrow(way):
    def draw(s, snow):
        s.post(11, 20 if way in 'lr' else 22, 19, WOOD)
        if way in 'lr':   # a board cut to a point
            cells, top = {}, 17
            for j in range(8):
                reach = 17 + min(j, 7 - j)
                for i in range(1, reach + 1):
                    x = i + 1 if way == 'r' else 22 - i
                    cells[(x, top + j)] = PALE[0 if j == 0 else 3 if j == 7 else 2 if (j * 5 + i) % 11 < 3 else 1]
            s.over(cells)
            back = 2 if way == 'r' else 21
            for j in range(1, 7): s.put(back, top + j, PALE[2])
            s.writing(6, 20, 11, BARK[3], (3, 8)); s.writing(6, 22, 8, BARK[3], (4,))
            for x in (11, 13): s.put(x, 18, IRON[1])
        else:   # a square board, the way painted on it
            s.box(4, 13, 17, 12, PALE, 2)
            tip, d = (15, 1) if way == 'u' else (22, -1)
            for j in range(4):
                for i in range(-j, j + 1): s.put(12 + i, tip + d * j, BARK[3])
            for j in range(4, 8): s.fill(11, tip + d * j, 3, 1, BARK[3])
            for q in ((5, 14), (19, 14), (5, 23), (19, 23)): s.put(*q, IRON[1])
        s.grass(9, 14)
        if snow: s.snowed()
    return draw

def notice(s, snow):
    s.post(4, 18, 21, WOOD); s.post(18, 18, 21, WOOD)
    s.box(3, 18, 19, 14, WOOD); s.fill(5, 20, 15, 10, PALE[2])
    for y in (22, 25, 28): s.writing(5, y, 15, PALE[3], (4, 9, 10))
    s.paper(6, 20, 7, 9, RED[1]); s.paper(14, 21, 5, 6, TEAL[1])
    s.over({(x, y): RED[1 if y == 14 else 2 if y == 15 else 3] for y in range(14, 18) for x in range(4 - (y - 14), 21 + (y - 14)) if 0 < x < 24})   # its little roof
    for x in range(2, 23, 4): s.put(x, 16, RED[4]); s.put(x + 2, 15, RED[3]); s.put(x + 1, 17, RED[4])
    s.grass(3, 20)
    if snow: s.snowed()

def trunk(s, snow):
    rows = [1, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4]
    s.over({(x, 27 + j): BARK[t] for j, t in enumerate(rows) for x in range(3, 23 - (j in (0, 10)))})
    for x, y, n in ((8, 29, 5), (15, 31, 6), (7, 33, 4), (13, 34, 5), (18, 28, 4), (19, 35, 4), (9, 36, 3)):
        for i in range(n): s.put(x + i, y, BARK[min(4, rows[y - 27] + 1)]); s.put(x + i, y + 1, BARK[max(0, rows[min(10, y - 26)] - 1)])
    s.ball(4, 32, 3.6, 5.6, [PALE[0], PALE[1], PALE[1], PALE[2], PALE[3]])   # the broken end, and its rings
    for x, y in ((4, 29), (5, 30), (6, 32), (5, 34), (4, 35), (3, 34), (2, 32), (3, 30)): s.put(x, y, PALE[3])
    s.put(4, 32, BARK[2]); s.put(4, 31, PALE[2])
    s.post(15, 21, 7, BARK); s.put(18, 22, BARK[1]); s.put(19, 21, BARK[1]); s.put(18, 23, BARK[2])   # the stub of a bough
    moss = [(9, 27), (10, 27), (11, 27), (12, 27), (13, 27), (10, 28), (11, 28), (12, 28), (11, 29), (19, 27), (20, 27), (21, 27), (20, 28), (21, 28), (21, 29)]
    for x, y in moss: s.put(x, y, LEAF[1 if y == 27 else 2 if y == 28 else 3])
    s.dots([(9, 26), (12, 26), (20, 26)], LEAF[0])
    for x, y in ((12, 32), (15, 33)): s.fill(x, y, 3, 1, PALE[0]); s.fill(x, y + 1, 3, 1, RUST[1])   # shelves of fungus
    s.grass(7, 13, 21)
    if snow: s.snowed()

def gocart(s, snow):
    s.wheel(20, 34, 3, IRON, GOLD)   # the fourth, against its side
    s.box(3, 28, 14, 7, RED); s.fill(4, 31, 12, 1, RED[3]); s.fill(4, 32, 12, 1, RED[1])
    s.box(3, 24, 3, 6, RED)   # the seat's back
    s.over({(14 + i, 28 + j): RED[1 if j == 0 else 2] for i in range(4) for j in range(4)})
    s.stem([(12, 27), (13, 23)], IRON); s.fill(10, 22, 6, 1, IRON[4]); s.fill(11, 21, 4, 1, IRON[2])   # the wheel you steer by
    s.paper(7, 28, 6, 5); s.put(9, 28, IRON[3])
    s.wheel(6, 35, 3, IRON, GOLD); s.wheel(15, 35, 3, IRON, GOLD)
    if snow: s.snowed()

def barrow(s, snow):
    if snow:   # tucked up for the winter
        s.ball(10.5, 27, 7.5, 6, SACK)
        for x, y in ((8, 23), (7, 25), (7, 27), (8, 29), (13, 23), (14, 26), (14, 29)): s.put(x, y, SACK[3])
        s.fill(4, 27, 14, 1, WOOD[3]); s.put(10, 26, WOOD[1]); s.put(11, 28, WOOD[1])
    else:
        MARROW = P('#d4ec94', '#9ccc5c', '#6ca440', '#467c30', '#2c5626')
        s.ball(10.5, 26, 8.5, 5, MARROW)
        for x in range(4, 18):
            for k, y in enumerate((23, 26, 28)):
                if (x, y) in s.px and (x + k) % 5: s.put(x, y, MARROW[3 if k else 0])
        s.fill(18, 24, 3, 1, LEAF[3]); s.put(20, 23, LEAF[2])
        s.paper(15, 27, 4, 5)
    for j in range(6):   # the tray, wide at its lip
        s.over({(x, 30 + j): TEAL[0 if j == 0 else 1 if x < 5 + j else 3 if x > 15 - j // 2 else 2] for x in range(3 + j // 2, 18 - j // 2)})
    s.stem([(15, 33), (22, 31)], WOOD, 1); s.stem([(15, 34), (22, 32)], WOOD, 1); s.put(22, 31, RED[1]); s.put(22, 32, RED[2])
    s.post(15, 35, 4, WOOD, 2); s.wheel(6, 35, 3, IRON)
    if snow: s.snowed(skip=(20, 21, 22))

def bucket(s, snow):
    s.body(12, 28, [12, 12, 12, 11, 11, 11, 10, 10, 10, 9, 9], IRON)
    for y in (31, 36): s.fill(7, y, 10, 1, IRON[3]); s.fill(8, y, 3, 1, IRON[1])
    s.fill(6, 28, 12, 1, IRON[0]); s.fill(7, 29, 10, 1, BARK[3])
    s.stem([(5, 29), (5, 32)], IRON); s.stem([(18, 29), (18, 32)], IRON); s.dots([(5, 29), (18, 29)], GOLD)
    if snow: s.fill(7, 27, 10, 2, SNOW); s.fill(8, 26, 7, 1, SNOW); s.fill(7, 29, 10, 1, SHADE); return
    for x, y in ((6, 26), (9, 27), (13, 26), (16, 27), (11, 24)): s.ball(x, y, 2.6, 2.2, LEAF)
    for x, y in ((7, 22), (12, 19), (16, 22)):
        s.stem([(x, y + 1), (12, 27)], LEAF); s.ball(x, y, 2.5, 2.2, RED); s.dots([(x - 1, y - 1), (x + 1, y)], RED[0]); s.put(x, y, GOLD)

def saucer(s, snow):
    BOWL = P('#ffffff', '#f4eee2', '#dcd4c4', '#b4aa98', '#8c8272')
    for cx, full in ((6, False), (18, True)):
        s.over({(cx + i, y): BOWL[t] for y, half, t in ((33, 3, 0), (34, 5, 0), (35, 5, 1), (36, 4, 2), (37, 3, 3)) for i in range(-half, half + 1) if 0 < cx + i < 23})
        for y, half in ((34, 3), (35, 3)):
            for i in range(-half, half + 1): s.put(cx + i, y, BOWL[3 if y == 34 else 2] if not full else TEAL[0] if y == 34 else SNOW)
        s.writing(cx - 3, 36, 7, TEAL[1], (1, 3, 5))
    s.dots([(11, 31), (12, 31), (13, 31), (12, 30), (14, 30), (10, 32)], STONE[2]); s.dots([(11, 30), (13, 30)], STONE[1])   # a tuft of grey fur

def barrel(s, snow):
    s.body(12, 25, [12, 13, 14, 14, 15, 15, 15, 15, 14, 14, 13, 13, 12, 12], WOOD)
    for x in (8, 11, 14, 16):
        for y in range(27, 39): s.put(x, y, WOOD[4 if x > 14 else 3])
    for y in (28, 35):
        for x in range(3, 22):
            if (x, y) in s.px: s.px[(x, y)] = IRON[1 if x < 9 else 2 if x < 16 else 3]
            if (x, y + 1) in s.px: s.px[(x, y + 1)] = IRON[4]
    s.ball(12, 25, 6.4, 2.4, [WOOD[0], WOOD[1], WOOD[1], WOOD[2], WOOD[3]]); w = ICE if snow else WATER
    s.ball(12, 25.2, 5, 1.6, [w[2]] * 5); s.writing(9, 25, 4, w[0]); s.put(14, 26, w[1])
    s.stem([(18, 31), (19, 20)], IRON); s.stem([(20, 31), (18, 20)], IRON); s.dots([(17, 19), (20, 19), (17, 18), (20, 18)], IRON[2])   # tongs on the rim
    if snow: s.dots([(6, 24), (7, 23), (8, 23), (16, 23), (17, 24)], SNOW)

def slates(s, snow):
    s.post(5, 34, 5, WOOD, 2); s.post(18, 34, 5, WOOD, 2)
    for i, (x, y) in enumerate(((3, 24), (9, 23), (15, 24))):
        s.box(x, y, 6, 9, PALE); s.fill(x + 1, y + 1, 4, 7, hexc('#39444c')); s.fill(x + 1, y + 1, 4, 1, hexc('#26303a'))
        s.writing(x + 1, y + 3, 4 - i % 2, PAPER, (2,)); s.writing(x + 1, y + 5, 3, hexc('#a8b4b8'))
    s.dots([(18, 24), (17, 25), (18, 25), (19, 25), (18, 26)], GOLD); s.put(18, 25, PAPER)   # the gold star
    s.box(2, 32, 20, 3, WOOD, 1)
    if snow: s.snowed()

def campfire(s, snow):
    s.ball(12, 34, 6, 3, [BARK[4]] * 2 + [BARK[3]] + [BARK[4]] * 2)
    s.stem([(8, 35), (15, 32)], BARK, 2); s.stem([(8, 32), (16, 35)], BARK, 2); s.dots([(10, 33), (13, 34), (12, 32)], STONE[1]); s.put(12, 34, RUST[1])
    for x, y in ((6, 31), (11, 30), (16, 31), (19, 34), (4, 34), (7, 37), (12, 37), (17, 37)): s.ball(x, y, 2.5, 1.9, STONE)
    s.ball(18, 26, 4, 3.4, IRON); s.fill(15, 23, 7, 1, IRON[1]); s.fill(16, 24, 5, 1, IRON[4]); s.put(19, 27, IRON[4]); s.put(20, 27, IRON[1]); s.stem([(14, 24), (15, 21), (20, 21), (22, 24)], IRON)   # the dented pot
    if snow: s.snowed(); s.ball(12, 33.5, 4, 1.8, [SNOW, SNOW, SNOW, SHADE, SHADE])

def skep(s, snow):
    s.post(6, 35, 4, WOOD, 2); s.post(17, 35, 4, WOOD, 2); s.box(4, 34, 17, 2, WOOD)
    s.body(12, 19, [4, 7, 9, 10, 11, 12, 13, 13, 14, 14, 14, 14, 14, 14, 13], SACK if snow else STRAW)
    for y in range(21, 34, 3):   # the coils of the rope
        for x in range(4, 20):
            if (x, y) in s.px and (x, y + 1) in s.px: s.px[(x, y)] = (SACK if snow else STRAW)[3]; s.px[(x, y + 1)] = (SACK if snow else STRAW)[1 if x < 14 else 2]
    if snow:
        s.fill(5, 28, 14, 1, WOOD[3]); s.put(11, 27, WOOD[1]); s.put(12, 29, WOOD[1])
        for j in range(4): s.over({(x, 17 + j): BARK[1 if j < 2 else 2 if j == 2 else 3] for x in range(9 - 2 * j, 16 + 2 * j)})   # a roof of bark
        s.snowed(); return
    s.ball(12, 32, 2.4, 2, [BARK[4]] * 5); s.dots([(12, 18), (11, 18)], STRAW[1]); s.put(12, 17, STRAW[2])

def easel(s, snow):
    s.stem([(12, 17), (13, 36)], BARK, 2); s.stem([(8, 24), (5, 38)], WOOD, 2); s.stem([(15, 24), (19, 38)], WOOD, 2)
    s.box(2, 19, 20, 14, PALE); s.fill(3, 20, 18, 12, PAPER)
    s.fill(3, 20, 18, 4, hexc('#a4d8ec')); s.fill(5, 21, 4, 1, SNOW); s.fill(12, 20, 5, 1, SNOW)
    s.fill(3, 28, 11, 4, LEAF[1]); s.fill(3, 27, 8, 1, LEAF[2]); s.fill(6, 30, 5, 1, LEAF[2])
    for x, y in ((5, 26), (9, 25)): s.ball(x, y, 2.4, 3, LEAF); s.put(x, y + 3, BARK[2])
    for x in (13, 16, 19): s.dots([(x, 25), (x - 1, 26), (x + 1, 26), (x, 28)], SHEET)   # pencilled trees, where it stops
    s.writing(14, 29, 6, INK, (1, 4))
    s.box(3, 33, 18, 2, WOOD); s.dots([(6, 32), (7, 32)], RED[1]); s.dots([(9, 32), (10, 32)], TEAL[1])
    if snow: s.snowed()

def stake(flap):
    def draw(s, snow):
        s.post(11, 19, 20, PALE); s.put(12, 38, PALE[4]); s.put(11, 18, PALE[1]); s.put(12, 18, PALE[2])
        for i in range(8):   # the ribbon, in the wind
            y = 20 + (((i + 1) // 3) % 2 if not flap else (i // 2) % 3 - 1 if i > 1 else 0)
            for j in range(4 if i < 6 else 3): s.put(14 + i, y + j, RED[1 if j == 0 else 2 if j < 3 else 3])
        s.fill(11, 21, 3, 3, RED[2]); s.fill(11, 21, 3, 1, RED[1])
        s.paper(4, 26, 8, 8, IRON[2]); s.grass(9, 15)
        if snow: s.snowed(1, skip=range(14, 24))
    return draw

def stool(s, snow):
    s.stem([(4, 31), (13, 38)], IRON, 2); s.stem([(13, 31), (4, 38)], IRON, 2); s.put(9, 35, GOLD)
    s.box(2, 28, 14, 4, TEAL); s.fill(3, 30, 12, 1, TEAL[3]); s.dots([(3, 29), (14, 29)], IRON[0])
    s.body(19, 30, [4, 5, 5, 5, 5, 5, 5, 5, 5], P('#a8d890', '#70b068', '#4c8a50', '#34683e', '#224a30')); s.fill(17, 28, 4, 2, IRON[1]); s.fill(17, 28, 2, 1, IRON[0]); s.fill(17, 34, 5, 1, PAPER)   # the flask
    if snow:
        s.snowed()
        for x in (4, 9): s.ball(x + 1, 27, 2.4, 2, RED); s.fill(x + 3, 27, 1, 2, PAPER)

def orecart(s, snow):
    for x in (3, 10, 17): s.box(x, 37, 4, 2, BARK)
    s.fill(0, 36, 24, 1, IRON[1]); s.fill(0, 37, 24, 1, IRON[3])
    for x, y, r in ((7, 24, 3), (12, 22.5, 3.4), (17, 24, 3)): s.ball(x, y, r, r * 0.8, STONE)
    s.dots([(8, 23), (13, 21), (17, 23)], RUST[0]); s.put(12, 23, GOLD)
    for j in range(9): s.over({(x, 25 + j): RUST[0 if j == 0 else 1 if x < 5 + j // 3 else 3 if x > 18 - j // 3 else 2] for x in range(3 + j // 3, 21 - j // 3)})
    s.fill(3, 26, 18, 1, RUST[4]); s.dots([(5, 28), (18, 28), (6, 32), (17, 32)], RUST[0])
    s.dots([(8, 32), (9, 33), (14, 31), (15, 31), (7, 28), (16, 29)], RUST[1])
    s.writing(8, 28, 8, PAPER, (2, 5)); s.writing(8, 30, 6, SHEET, (3,))
    s.wheel(7, 34, 2, IRON); s.wheel(16, 34, 2, IRON)
    if snow: s.snowed(skip=(0, 1, 2, 21, 22, 23))

def suitcase(s, snow):
    s.stem([(9, 26), (9, 24), (14, 24), (14, 26)], BARK); s.fill(9, 24, 6, 1, BARK[1])
    s.box(3, 26, 18, 13, RUST); s.fill(4, 31, 16, 1, RUST[4]); s.fill(4, 32, 16, 1, RUST[1])
    for x in (6, 16): s.fill(x, 26, 2, 13, BARK[2]); s.fill(x, 26, 1, 13, BARK[1]); s.fill(x, 30, 2, 2, GOLD); s.put(x + 1, 31, STRAW[3])   # straps
    for q in ((3, 26), (4, 26), (3, 27), (20, 26), (19, 26), (20, 27), (3, 38), (4, 38), (3, 37), (20, 38), (19, 38), (20, 37)): s.put(*q, STRAW[2])
    s.paper(9, 33, 6, 5); s.dots([(10, 28), (11, 28), (10, 29), (11, 29)], TEAL[1]); s.dots([(13, 28), (14, 28)], RED[1])   # the label, old stickers
    if snow: s.snowed()

def cairn(s, snow):   # flat stones, each laid askew on the last
    for x, y, rx, ry in ((6.5, 36, 5, 2.9), (17, 36, 5.2, 2.9), (12, 37, 3.6, 2), (10.5, 32, 7, 2.6), (18, 32.5, 2.6, 1.8), (13, 28, 5.6, 2.3), (11, 24.5, 4.4, 1.9)): s.ball(x, y, rx, ry, STONE)
    s.dots([(5, 37), (6, 38), (17, 38), (8, 33), (9, 33), (17, 29)], LEAF[2]); s.dots([(4, 36), (7, 32), (16, 28)], LEAF[1])
    if snow: s.snowed()
    s.dots([(8, 23), (9, 23), (8, 22), (9, 22)], RED[1]); s.put(8, 22, RED[0])   # the button, the shell, the dried flower, the hook
    s.dots([(12, 22), (13, 22), (14, 22), (13, 21)], P('#fcc4d8')[0]); s.put(13, 22, P('#d88aa8')[0])
    s.dots([(18, 27), (19, 26), (20, 25)], STRAW[3]); s.dots([(20, 23), (21, 24), (19, 24)], GOLD); s.put(20, 24, RUST[1]); s.dots([(4, 31), (4, 32), (5, 33)], IRON[0])

def cross(s, snow):
    for x, y, w in ((3, 35, 18), (5, 31, 14), (7, 27, 10)):
        s.box(x, y, w, 4, STONE); s.fill(x + 1, y + 1, w - 2, 1, STONE[1]); s.fill(x + w // 2 - 3, y, 6, 1, STONE[1]); s.fill(x + w // 2 - 2, y + 1, 4, 1, STONE[2])   # worn steps
        s.put(x + 3, y + 2, STONE[3]); s.put(x + w - 4, y + 2, STONE[3])
    s.post(10, 11, 17, STONE, 4); s.box(9, 24, 6, 3, STONE); s.box(9, 14, 6, 2, STONE)
    s.dots([(11, 19), (12, 20), (12, 21)], STONE[3])
    s.over({(x, y): STONE[1 if y == 6 else 3 if y == 9 or x > 17 else 2] for x in range(5, 19) for y in range(6, 10)}); s.over({(x, y): STONE[0 if y == 2 else 1 if x == 10 else 3 if x == 13 else 2] for x in range(10, 14) for y in range(2, 13)})
    for q in ((8, 5), (8, 10), (15, 5), (15, 10), (9, 4), (9, 11), (14, 4), (14, 11), (7, 5), (16, 5)): s.put(*q, STONE[1 if q[1] < 7 else 3])   # the ring about it
    s.fill(11, 7, 2, 2, GOLD); s.put(11, 7, PAPER)
    s.dots([(4, 37), (5, 38), (17, 37), (18, 38), (6, 33), (16, 29), (13, 23)], LEAF[2]); s.dots([(4, 36), (17, 36), (7, 32)], LEAF[1])
    if snow: s.snowed(); s.fill(9, 13, 6, 2, RED[1]); s.fill(9, 15, 6, 1, RED[3]); s.fill(13, 16, 2, 6, RED[2]); s.fill(13, 19, 2, 1, PAPER); s.dots([(13, 22), (14, 22)], PAPER)   # somebody's scarf

def trough(s, snow):
    s.post(18, 17, 12, IRON, 3); s.fill(12, 17, 8, 2, IRON[1]); s.fill(12, 17, 8, 1, IRON[0]); s.fill(12, 19, 2, 2, IRON[2]); s.stem([(19, 16), (22, 14)], IRON); s.put(22, 13, RED[1])   # the pump
    s.box(2, 27, 20, 12, STONE); s.fill(3, 28, 18, 1, STONE[1]); w = ICE if snow else WATER
    s.fill(4, 28, 16, 4, w[3]); s.fill(4, 29, 16, 3, w[2]); s.writing(5, 29, 6, w[0]); s.writing(12, 30, 5, w[1]); s.fill(3, 32, 18, 1, STONE[0])
    if not snow: s.fill(12, 21, 1, 7, WATER[0]); s.dots([(11, 28), (13, 28), (12, 29)], PAPER)
    else: s.dots([(8, 30), (9, 29), (9, 31), (10, 30)], RUST[1]); s.put(9, 30, RUST[0]); s.fill(12, 21, 1, 3, ICE[1])
    s.writing(5, 34, 14, STONE[4], (3, 7, 11)); s.writing(6, 36, 7, STONE[3], (3,)); s.writing(14, 36, 5, PAPER, (2,))
    s.dots([(2, 38), (3, 37), (3, 38), (20, 38), (4, 38)], LEAF[2]); s.dots([(2, 37), (21, 36)], LEAF[1])
    if snow: s.dots([(x, 27) for x in range(2, 18)], SNOW); s.fill(18, 17, 3, 1, SNOW); s.fill(12, 17, 6, 1, SNOW)

def blessing(warm):
    def draw(s, snow):
        s.body(12, 20, [6, 8, 10, 11, 12, 12, 13, 13, 13, 13, 14, 14, 14, 14, 15, 15, 15, 14, 14], STONE)
        for q in ((8, 25), (9, 26), (16, 33), (15, 34), (15, 35), (7, 32), (17, 27)): s.put(*q, STONE[3])
        mark = [(12, 24), (11, 25), (13, 25), (10, 26), (14, 26), (9, 27), (15, 27), (12, 27), (12, 28), (12, 29), (12, 30), (12, 31), (10, 29), (14, 29), (11, 30), (13, 30)]   # a sprig, cut in it
        for x, y in mark:
            s.put(x, y, GOLD if warm else STONE[4])
            if (x + 1, y + 1) not in mark: s.put(x + 1, y + 1, STRAW[2] if warm else STONE[1])
        if warm: s.dots([(12, 24), (12, 28), (10, 26)], PAPER)
        for x, y, r in ((6, 36, 2.4), (18, 37, 2.2), (9, 21, 1.6)): s.ball(x, y, r, r * 0.7, LEAF)
        s.grass(4, 20)
        if snow: s.snowed()
    return draw

def rubble(s, snow):
    for x, y, rx, ry in ((8, 30, 4, 3), (16, 31, 4, 3), (12, 26, 3.6, 2.8)): s.ball(x, y, rx, ry, STONE)
    s.stem([(3, 25), (21, 30)], WOOD, 2); s.stem([(4, 26), (21, 31)], WOOD[1:] + WOOD[4:], 2); s.dots([(21, 29), (22, 31), (22, 29), (3, 24)], PALE[1])   # a beam, snapped off
    s.box(3, 32, 8, 5, STONE); s.box(14, 33, 8, 5, STONE); s.box(9, 34, 7, 4, STONE); s.box(5, 28, 6, 4, RUST); s.box(16, 26, 5, 4, STONE)   # squared blocks, a brick
    s.dots([(6, 34), (17, 35), (11, 36), (18, 36)], STONE[3]); s.dots([(2, 38), (12, 38), (22, 38), (21, 38), (3, 38)], STONE[1])
    s.grass(1, 13)
    if snow: s.snowed()

def herbs(s, snow):
    s.box(2, 31, 20, 8, WOOD, 3); s.fill(3, 34, 18, 1, WOOD[4]); s.fill(3, 35, 18, 1, WOOD[1]); s.dots([(3, 32), (20, 32), (3, 37), (20, 37)], IRON[1]); s.fill(3, 31, 18, 1, BARK[4])
    if snow: s.fill(3, 30, 18, 2, SNOW); s.fill(3, 32, 18, 1, SHADE); s.dots([(6, 29), (6, 28), (12, 29), (17, 29), (17, 28)], BARK[1]); return
    for x, y in ((5, 29), (9, 28), (13, 29), (18, 28)): s.ball(x, y, 3, 3, LEAF)
    s.stem([(8, 28), (8, 21)], LEAF); s.stem([(15, 28), (15, 22)], LEAF)
    for x, y in ((8, 21), (15, 22)): s.ball(x, y, 2.6, 2.4, LEAF)
    for x, y in ((7, 24), (9, 26), (14, 25), (17, 25)): s.fill(x, y, 2, 2, RED[1]); s.put(x, y, RED[0])
    s.dots([(4, 27), (6, 28), (19, 26), (12, 28)], GOLD); s.dots([(4, 26), (19, 25)], PAPER)

def crates(s, snow):
    GREY = P('#d8c8ac', '#b8a282', '#927c5e', '#6c5842', '#4a3a2c')
    for x, y, w, h in ((6, 19, 11, 9), (2, 28, 11, 11), (13, 29, 10, 10)):
        s.box(x, y, w, h, GREY); s.fill(x + 1, y + h // 2, w - 2, 1, GREY[3]); s.fill(x + 1, y + 2, 1, h - 3, GREY[0]); s.fill(x + w - 2, y + 2, 1, h - 3, GREY[3])
        s.fill(x + w // 2 - 1, y + 2, 4, 4, hexc('#2f4f78')); s.dots([(x + w // 2, y + 3), (x + w // 2 + 1, y + 4)], PAPER)   # Ashgrove's stamp
    if snow: s.snowed()

def plaque(s, snow):
    s.post(11, 28, 11, IRON); s.fill(8, 37, 9, 2, IRON[2]); s.fill(8, 37, 9, 1, IRON[1])
    s.box(2, 17, 20, 12, STRAW); s.fill(4, 19, 16, 8, GOLD); s.fill(4, 19, 16, 1, PAPER); s.fill(4, 26, 16, 1, STRAW[2])
    s.writing(6, 21, 12, STRAW[4], (4, 9)); s.writing(6, 23, 12, STRAW[4], (6,)); s.writing(8, 25, 8, STRAW[4], (3,))
    for q in ((3, 18), (20, 18), (3, 27), (20, 27)): s.put(*q, STRAW[4])
    s.grass(6, 17)
    if snow: s.snowed()

def minecart(s, snow):
    for x in (2, 9, 16): s.box(x, 36, 5, 3, BARK)
    s.fill(0, 36, 24, 1, IRON[0]); s.fill(0, 37, 24, 1, IRON[3])
    for j in range(9): s.over({(x, 25 + j): WOOD[1 if x < 5 + j // 3 else 3 if x > 18 - j // 3 or j in (3, 6) else 2] for x in range(3 + j // 3, 21 - j // 3)})
    s.fill(2, 23, 20, 3, IRON[2]); s.fill(2, 23, 20, 1, IRON[0]); s.fill(4, 24, 16, 1, BARK[4])   # an iron lip, room to sit
    for x in (6, 16): s.fill(x, 26, 2, 8, IRON[2]); s.fill(x, 26, 1, 8, IRON[1]); s.put(x, 28, IRON[0]); s.put(x, 32, IRON[0])
    s.fill(10, 28, 4, 4, IRON[3]); s.fill(11, 29, 2, 2, GOLD); s.put(11, 29, PAPER)   # its lamp
    s.wheel(7, 34, 2, IRON); s.wheel(16, 34, 2, IRON)
    if snow: s.snowed(skip=(0, 1, 22, 23))

ART = {
    'sign-right': arrow('r'), 'sign-left': arrow('l'), 'sign-up': arrow('u'), 'sign-down': arrow('d'), 'notice': notice, 'trunk': trunk,
    'gocart': gocart, 'barrow': barrow, 'bucket': bucket, 'saucer': saucer, 'barrel': barrel, 'slates': slates, 'campfire': campfire, 'skep': skep, 'easel': easel,
    'stake': stake(0), 'stake2': stake(1), 'stool': stool, 'orecart': orecart, 'suitcase': suitcase, 'cairn': cairn, 'cross': cross, 'trough': trough,
    'blessing': blessing(False), 'blessing-warm': blessing(True), 'rubble': rubble, 'herbs': herbs, 'crates': crates, 'plaque': plaque, 'minecart': minecart,
}

def build(path):
    img = Image.new('RGBA', (W * len(ART), H * 2), (0, 0, 0, 0))
    for col, make in enumerate(ART.values()):
        for row in (0, 1):
            t = Thing(row == 1); make(t, row == 1); t.outline()
            for (x, y), c in t.px.items(): img.putpixel((col * W + int(x), row * H + int(y)), tuple(c) + (255,))
    save_sheet(img, path)

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/sprites/wayside.png'))
