# Draws the first pictures of the farm's rooms (roadmap 304b): python3 tools/sprites/farm_rooms.py [greenhouse cave shrine attic shed stands sun]
# From then on they are paintings: paint over them, keep their size, run build_art.py. This script keeps one you have
# painted since. What each picture holds: art/README.md, "The farm's rooms"; the layout: src/data/roomPictures.js.
import math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carve import Cell, ramp, mix, hexc, box, disc, ring, poly, rows, sheet, preview, STONE, PALE, SLATE, IRON, WOOD, GOLD, MOSS, BONE
from artsrc import save_sheet

OUT = 'assets/sprites'
W, H = 384, 256   # a room is one screen, 24 x 16 tiles
NIGHT = hexc('#14100c')   # past a room's walls (render/renderer.js BEYOND)

def noise(x, y, s=0):
    n = (int(x) * 374761393 + int(y) * 668265263 + s * 1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535
def smooth(x, y, s=0):
    a, b = math.floor(x), math.floor(y); u, v = x - a, y - b; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (noise(a, b, s) * (1 - u) + noise(a + 1, b, s) * u) * (1 - v) + (noise(a, b + 1, s) * (1 - u) + noise(a + 1, b + 1, s) * u) * v
def tone(pal, v):   # pal runs from light (0) to dark
    v = max(0, min(len(pal) - 1, round(v))); return pal[v]

class Room(Cell):
    def __init__(s, seed=1): super().__init__(W, H, seed)
    def fill(s, x, y, w, h, f):
        for j in range(y, y + h):
            for i in range(x, x + w):
                c = f(i, j)
                if c: s.put(i, j, c)
    def shade(s, x, y, w, h, k, to=(10, 6, 10)):   # k: a number, or of (x, y)
        for j in range(y, y + h):
            for i in range(x, x + w):
                if (i, j) in s.px:
                    q = k(i, j) if callable(k) else k
                    if q > 0: s.px[(i, j)] = mix(s.px[(i, j)], to, min(1, q))
    def thing(s, cell, x, y):   # a small picture set down in the room, its shadow on what is under it
        lo = max(q[1] for q in cell.px)
        for (i, j) in list(cell.px):
            if j > lo - 4: s.shade(x + i + 1, y + j + 1, 1, 1, .4)
        s.paste(cell, x, y)
    def image(s):
        img = Image.new('RGBA', (W, H), NIGHT + (255,))
        for (x, y), c in s.px.items(): img.putpixel((x, y), tuple(c[:3]) + (255,))
        return img

def small(w, h, seed, draw, bottom=True):
    c = Cell(w, h, seed); draw(c); c.outline(bottom=bottom); return c

# ---- what lies about in them ----
CLOTH = ramp('#f2e6c8', '#dcc89c', '#bfa476', '#957a54', '#655039')
RED = ramp('#f0a080', '#d06a50', '#a84638', '#7a2f2c', '#4c1f22')
BLUE = ramp('#b4d2e4', '#7ea8c6', '#557fa4', '#3c5a7c', '#273a54')
CLAY = ramp('#f0b48c', '#d88a60', '#b46844', '#874a32', '#573024')
LEAF = ramp('#c2dc78', '#8cb850', '#5c9040', '#3c6a36', '#264a2c')
DARKWOOD = ramp('#a87a50', '#84593a', '#64412b', '#462c20', '#2c1b16')
def barrel(c, x=2, y=2):
    c.solid(rows(x + 7, y + 3, [11, 13, 14, 14, 14, 14, 14, 14, 13, 11]), WOOD, round_=True)
    for j in (5, 10):
        for i in range(x, x + 14): c.put(i, y + j, tone(IRON, 1 + (i - x) / 5))
    c.solid(disc(x + 6.5, y + 3, 5.6, 2), DARKWOOD, flat=True)
def sack(c, x, y, pal=CLOTH, tied=True):
    c.part(rows(x + 6, y + 4, [7, 10, 12, 12, 12, 12, 12, 11]), pal, round_=True)
    if tied: c.part(rows(x + 6, y, [6, 4, 3, 5]), pal); c.rect(x + 5, y + 2, 3, 1, RED[2])
    for k in range(3): c.put(x + 3 + k * 3, y + 9 - k % 2, pal[3])
def crate(c, x, y, w=14, h=11, pal=WOOD):
    c.part(box(x, y, w, h), pal, flat=True)
    for i in range(x + 1, x + w - 1): c.put(i, y + 3, pal[4]); c.put(i, y + 7, pal[4])
    for j in range(y + 1, y + h - 1): c.put(x + 2, j, pal[1]); c.put(x + w - 3, j, pal[3])
def trunk(c, x, y, pal=DARKWOOD):
    c.solid(box(x, y + 6, 22, 9), pal, flat=True); c.part(rows(x + 11, y, [18, 20, 22, 22, 22, 22]), pal, flat=True)
    for k in (3, 18): c.rect(x + k, y, 2, 15, BR[2]); c.put(x + k, y + 1, BR[0])
    c.rect(x, y + 6, 22, 1, pal[4]); c.rect(x + 10, y + 5, 3, 4, BR[1]); c.put(x + 11, y + 7, pal[4])
BR = ramp('#ffe9a8', '#e6b95e', '#b98638', '#805826', '#4e3418')
def pot(c, cx, y, w=8, pal=CLAY):
    c.part(rows(cx, y, [w, w, w - 2, w - 2, w - 3, w - 4][:max(4, w - 2)]), pal, round_=True)
def tuft(c, cx, y, n, pal=LEAF, seed=1, high=7, spread=5):
    for k in range(n):
        a = (k + .5) / n * 2 - 1; tip = (cx + a * spread, y - high * (1 - a * a * .5) * (.75 + noise(k, seed) * .4))
        c.line(cx + a * 1.2, y, tip[0], tip[1], pal[3 - (k % 3 == 1)])
        for d in ((0, 0), (1, 0), (0, 1)): c.put(round(tip[0]) + d[0], round(tip[1]) + d[1], pal[0 if d == (0, 0) else 1])

# ---- boards and beams ----
def boards(s, x, y, w, h, pal, wide=7, seed=1, lie=True, base=2.0):
    """planks lying along the room (lie) or standing up it, each its own shade, grained, a knot and nails here and there"""
    def f(i, j):
        a, b = (i, j - y) if lie else (j, i - x)
        n, k = b // wide, b % wide; long_ = 58 + int(noise(n, 1, seed) * 30); cut = (a + int(noise(n, 2, seed) * 80)); m, q = cut // long_, cut % long_
        v = base + (noise(n, m, seed + 3) - .5) * 1.5
        if k == wide - 1: return pal[4] if noise(i // 3, j // 3, seed + 9) > .2 else pal[3]
        if q == 0 and lie: return pal[4]
        if k == 0: v -= .8
        if smooth(a / 9, b * 1.4, seed + 4) > .7: v += .8
        if noise(a // 5, b, seed + 5) > .9: v += .7
        kx, ky = 14 + int(noise(n, m, seed + 6) * 30), wide // 2 - 1
        if noise(n, m, seed + 7) > .7 and abs(q - kx) < 3 and abs(k - ky) < 2: v = 3.4 if abs(q - kx) < 2 else v + .7
        if lie and q in (2, long_ - 2) and k in (1, wide - 3): return pal[4]
        return tone(pal, v)
    s.fill(x, y, w, h, f)
def beam(s, x, y, w, h, pal=DARKWOOD, seed=1):
    up = h > w
    def f(i, j):
        k, n, a = (i - x, w, j) if up else (j - y, h, i)
        v = 1 if k == 0 else 4 if k == n - 1 else 1.8 + k / n * 1.6
        if 0 < k < n - 1 and noise(a // 6, k, seed) > .72: v += .8
        return tone(pal, v)
    s.fill(x, y, w, h, f)
FLOORWOOD = ramp('#8f6240', '#7a5135', '#69442d', '#573725', '#3c251b')
WALLWOOD = ramp('#c9a06c', '#b08555', '#977046', '#785637', '#523a28')
def cut(s, x, y, w, h):   # a wall cut through, seen from above: its top
    beam(s, x, y, w, h, ramp('#7a5a3c', '#654930', '#523a28', '#402c20', '#2a1c16'))
def webs(s, x, y, way):
    for k in range(4):
        r = 4 + k * 4
        for a in range(0, 91, 6): i, j = math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r; s.shade(round(x + way * i), round(y + j), 1, 1, .34, (225, 220, 215))
    for a in (4, 30, 58, 86):
        for r in range(17): s.shade(round(x + way * math.cos(math.radians(a)) * r), round(y + math.sin(math.radians(a)) * r), 1, 1, .3, (225, 220, 215))

def shed():
    s = Room(3)
    boards(s, 40, 48, 304, 146, FLOORWOOD, 8, 5)
    for n in range(60):   # sawdust and scuffs
        x, y = 66 + noise(n, 1, 8) * 250, 52 + noise(n, 2, 8) * 136
        s.shade(int(x), int(y), 2 + n % 3, 1, .22, WALLWOOD[0] if n % 2 else (20, 10, 8))
    boards(s, 40, 0, 304, 48, WALLWOOD, 8, 11, lie=False)
    s.shade(40, 0, 304, 26, lambda x, y: .5 * (1 - y / 26))
    beam(s, 40, 0, 304, 6); beam(s, 40, 31, 304, 3, seed=4); beam(s, 40, 45, 304, 3, seed=6)
    for x in (40, 97, 159, 221, 283, 339): beam(s, x, 5, 5, 43, seed=x)
    s.shade(40, 48, 304, 7, lambda x, y: .5 * (1 - (y - 48) / 7))
    # what hangs over the rail: a saw, a spade, a rake; jars and tins; a sickle, rope, a horseshoe. Below it the wall is yours.
    t = Cell(64, 30, 2)
    t.line(8, 4, 8, 20, WOOD[1], 2); t.solid(rows(9, 18, [8, 8, 8, 7, 6, 4]), IRON)                       # a spade
    t.line(24, 5, 24, 25, WOOD[1], 2); t.rect(19, 6, 12, 2, IRON[1]); [t.rect(19 + k * 3, 8, 1, 3, IRON[2]) for k in range(4)]   # a rake
    t.solid(poly([(36, 9), (53, 14), (53, 19), (36, 17)]), IRON); t.solid(box(33, 8, 5, 10), WOOD); t.rect(35, 11, 2, 4, DARKWOOD[4])   # a saw
    t.outline(); s.thing(t, 41, 1)
    t = Cell(56, 26, 3); t.rect(0, 22, 54, 2, WOOD[1]); t.rect(0, 24, 54, 1, WOOD[4])
    for k, (x, w, h, p) in enumerate(((2, 7, 10, BLUE), (11, 6, 8, CLOTH), (19, 7, 11, LEAF), (28, 9, 7, RED), (39, 6, 10, BR), (47, 6, 8, CLAY))):
        t.part(box(x, 22 - h, w, h), p, round_=True); t.rect(x, 21 - h, w, 2, IRON[2] if k % 2 else CLOTH[2]); t.rect(x + 1, 25 - h, w - 2, 2, CLOTH[0] if k % 3 else p[0])
    s.thing(t, 165, 5)
    t = Cell(56, 28, 4)
    t.solid(ring(12, 14, 4.5, 8), CLOTH, round_=True); t.rect(9, 5, 6, 3, CLOTH[3])                          # rope
    t.solid(ring(29, 13, 3.6, 6) - box(26, 14, 7, 8), IRON)                                                 # a horseshoe
    t.solid({q for q in ring(45, 13, 6, 8.6) if q[0] > 42 or q[1] < 8}, IRON); t.solid(box(41, 18, 3, 8), WOOD)   # a sickle
    t.outline(); s.thing(t, 288, 2)
    # down the west side: a workbench with a vice; barrels and sacks
    t = Cell(24, 62, 5); t.solid(box(2, 10, 18, 38), WOOD, flat=True); t.rect(2, 48, 18, 9, WOOD[3]); t.rect(4, 50, 14, 6, WOOD[4]); t.rect(2, 57, 3, 3, WOOD[3]); t.rect(17, 57, 3, 3, WOOD[4])
    for j in (19, 29, 39): t.rect(3, j, 16, 1, WOOD[3])
    t.part(box(10, 12, 9, 6), IRON); t.rect(19, 14, 3, 2, IRON[1]); t.part(box(5, 24, 11, 3), WOOD); t.part(box(13, 22, 3, 7), IRON); t.part(box(5, 33, 7, 5), RED); t.part(box(14, 36, 3, 9), BR); t.outline(); s.thing(t, 41, 52)
    s.thing(small(18, 18, 6, barrel), 43, 122); s.thing(small(18, 18, 7, barrel), 42, 137)
    s.thing(small(16, 14, 8, lambda c: sack(c, 2, 1)), 45, 158); s.thing(small(16, 14, 9, lambda c: sack(c, 2, 1, CLOTH, True)), 43, 173)
    # down the east side: cut logs, boards on end, crates
    t = Cell(24, 48, 10)
    for r in range(6):
        for k in range(3 - r % 2):
            x, y = 5 + k * 7 + (r % 2) * 3, 42 - r * 6
            t.part(disc(x, y, 3.4), DARKWOOD); t.solid(disc(x, y, 2.3), CLOTH, flat=True); t.put(x, y, CLOTH[4]); t.put(x + 1, y - 1, CLOTH[3])
    t.outline(); s.thing(t, 321, 55)
    s.thing(small(18, 15, 11, lambda c: crate(c, 1, 1)), 324, 105); s.thing(small(18, 15, 12, lambda c: crate(c, 1, 1, 15, 12)), 322, 118)
    t = Cell(20, 46, 13)
    for k, p in enumerate((WOOD, WALLWOOD, WOOD, DARKWOOD)): t.part(box(2 + k * 4, 3 + (k * 5) % 7, 4, 40 - (k * 5) % 7), p, flat=True)
    t.outline(); s.thing(t, 324, 140)
    # the walls cut away at the sides and the front, the door between its posts
    cut(s, 32, 0, 8, 208); cut(s, 344, 0, 8, 208); cut(s, 32, 194, 320, 14)
    s.fill(176, 192, 16, 16, lambda x, y: mix(FLOORWOOD[1], hexc('#f4e2b0'), .15 + .5 * (y - 192) / 16))
    beam(s, 171, 188, 5, 20, seed=2); beam(s, 192, 188, 5, 20, seed=3)
    mat(s, 177, 193, RED); s.shade(40, 185, 130, 9, .18); s.shade(198, 185, 146, 9, .18)
    return s
def mat(s, x, y, pal):
    s.solid(box(x, y, 14, 10), pal, flat=True); s.rect(x + 2, y + 2, 10, 1, CLOTH[1]); s.rect(x + 2, y + 7, 10, 1, CLOTH[1])
    for k in range(0, 14, 2): s.put(x + k, y + 10, CLOTH[2])

def attic():
    s = Room(4); ROOF = ramp('#8d6a4a', '#74543a', '#5f432f', '#493225', '#2d1f1a')
    boards(s, 40, 48, 304, 114, FLOORWOOD, 9, 21, base=2.2)
    # the roof coming down behind: boards along it, rafters down it, a purlin; the low wall under it is yours to hang on
    boards(s, 28, 0, 328, 32, ROOF, 6, 23, base=2.3); s.shade(28, 0, 328, 32, lambda x, y: .72 * (1 - y / 32) ** 1.4)
    boards(s, 28, 32, 328, 16, WALLWOOD, 9, 25, lie=False, base=2.4); beam(s, 28, 30, 328, 4); beam(s, 28, 45, 328, 3, seed=7)
    for k in range(9): x = 28 + k * 40; beam(s, x, 0, 6, 32, DARKWOOD, k + 3); s.shade(x + 6, 0, 2, 30, .3)
    s.shade(28, 0, 328, 9, lambda x, y: .5 * (1 - y / 9))
    s.shade(28, 48, 328, 7, lambda x, y: .5 * (1 - (y - 48) / 7))
    # the eaves on both sides: the roof again, rafters lying across it, what was put away under them
    for side in (0, 1):
        x0 = 28 if not side else 320
        s.fill(x0, 48, 36, 114, lambda x, y: tone(ROOF, 2.2 + (noise(x // 6, y // 30, 31) - .5) + (.9 if (x - x0) % 6 == 5 else 0)) if (x - x0 < 14 if not side else x - x0 > 21) else None)
        for y in range(54, 160, 34): beam(s, x0 if not side else x0 + 20, y, 16, 5, DARKWOOD, y)
        s.shade(x0, 48, 36, 114, lambda x, y: .75 * max(0, 1 - ((x - x0) if not side else (x0 + 35 - x)) / 26))
    s.thing(small(26, 18, 5, lambda c: trunk(c, 1, 1)), 38, 60); s.thing(small(26, 18, 6, lambda c: trunk(c, 1, 1, RED)), 40, 92)
    hat = lambda p, q: (lambda c: (c.solid(rows(8, 4, [13, 13, 13, 13, 13, 12]), p, round_=True), c.part(disc(7.5, 4, 6.6, 2.6), q, flat=True), c.rect(7, 2, 2, 8, CLOTH[0])))
    s.thing(small(17, 14, 7, hat(BLUE, BLUE)), 44, 81); s.thing(small(17, 14, 8, hat(CLOTH, RED)), 41, 114)
    t = Cell(20, 36, 9)   # rolled rugs on end
    for k, p in enumerate((RED, BLUE, CLOTH)):
        t.part(box(2 + k * 5, 6 - k % 2 * 3, 6, 27 + k % 2 * 3), p, round_=True); t.solid(disc(4.5 + k * 5, 6 - k % 2 * 3, 2.6, 1.6), CLOTH, flat=True)
        for j in (11, 27): t.rect(2 + k * 5, j, 6, 1, CLOTH[1])
    t.outline(); s.thing(t, 41, 124)
    # east: a dress stand, framed pictures stacked, a cane chair, a chest of drawers
    t = Cell(18, 34, 10); t.line(8, 18, 8, 30, WOOD[2], 2); t.rect(4, 30, 10, 2, WOOD[3]); t.solid(rows(9, 5, [5, 8, 10, 11, 11, 10, 9, 8, 8, 9, 10, 11, 11, 10]), CLOTH, round_=True); t.solid(box(7, 2, 4, 3), WOOD); t.outline(); s.thing(t, 322, 52)
    t = Cell(22, 24, 11)
    for k, p in enumerate((BLUE, LEAF, RED)): t.part(box(2 + k * 3, 2 + k * 3, 14, 16), BR, flat=True); t.solid(box(4 + k * 3, 4 + k * 3, 10, 12), p, flat=True)
    t.rect(12, 13, 5, 1, RED[0]); t.outline(); s.thing(t, 321, 84)
    t = Cell(22, 26, 12); t.solid(box(2, 4, 18, 19), DARKWOOD, flat=True); t.rect(1, 2, 20, 3, DARKWOOD[1])
    for j in (6, 12, 18): t.rect(4, j, 14, 5, DARKWOOD[2]); t.rect(4, j, 14, 1, DARKWOOD[1]); t.rect(4, j + 4, 14, 1, DARKWOOD[4]); t.put(7, j + 2, BR[1]); t.put(14, j + 2, BR[1])
    t.outline(); s.thing(t, 321, 109)
    s.thing(small(18, 15, 13, lambda c: crate(c, 1, 1, 15, 12)), 323, 140)
    webs(s, 29, 1, 1); webs(s, 354, 1, -1); webs(s, 64, 34, 1)
    cut(s, 20, 0, 8, 176); cut(s, 356, 0, 8, 176); cut(s, 20, 162, 344, 14)
    # the hatch, its ladder standing up out of the light below
    s.fill(176, 160, 16, 16, lambda x, y: mix(hexc('#1a120e'), hexc('#e8b060'), .1 + .45 * (y - 160) / 16))
    beam(s, 172, 158, 4, 18, seed=2); beam(s, 192, 158, 4, 18, seed=3); beam(s, 172, 158, 24, 3, seed=9)
    for x in (178, 188): s.rect(x, 152, 2, 24, WOOD[1]); s.rect(x + 1, 152, 1, 24, WOOD[3])
    for y in (155, 161, 167, 173): s.rect(180, y, 8, 2, WOOD[1]); s.rect(180, y + 1, 8, 1, WOOD[4])
    return s

# ---- the greenhouse ----
FRAME = ramp('#f4f6ee', '#d6ddd4', '#aebbb2', '#7f8f88', '#4c5b58')
FLAG = ramp('#d6c8ac', '#beae92', '#a7967b', '#8b7b64', '#665947')
BRICK = ramp('#d49a78', '#b87a5a', '#9c6048', '#7a4838', '#523028')
SOIL = ramp('#7a5534', '#6b482c', '#5a3b24', '#4a2f1d', '#352015')
def pane(x, y, h):
    """glass: sky at the top, a blur of the garden through it lower down, a glint across"""
    k = y / h; hill = .55 + .2 * smooth(x / 17, 3, 51) + .08 * smooth(x / 5, 9, 52)
    c = mix(hexc('#dff2f4'), hexc('#a8d4de'), min(1, k * 1.6))
    if k > hill: c = mix(c, hexc('#5f9a78'), .6 if (k - hill) > .1 else .4)
    if (x + y) % 32 in (6, 7, 8, 9, 12): c = mix(c, (255, 255, 255), .45)
    return c
def greenhouse():
    s = Room(5)
    # worn flags, moss in their joints; a grate over the hot pipes down each side of the beds
    def flags(x, y):
        r_ = y // 12; off = (r_ * 37) % 24; n, a = (x + off) // 24, (x + off) % 24; b = y % 12
        v = 1.8 + (noise(n, r_, 61) - .5) * 1.7
        if a == 23 or b == 11: return MOSS[3] if smooth(x / 14, y / 14, 62) > .66 else FLAG[4]
        if a == 0 or b == 0: v -= .8
        if a == 22 or b == 10: v += .7
        if noise(x // 2, y, 63) > .93: v += 1
        if smooth(x / 9, y / 9, 64) > .72: v += .6
        return tone(FLAG, v)
    s.fill(0, 0, W, H, flags)
    # the beds: timber kerbs, dug earth
    for x, y, w, h in ((27, 59, 341, 5), (27, 160, 341, 5), (27, 59, 5, 106)): beam(s, x, y, w, h, WOOD, x + y)
    s.shade(27, 165, 341, 3, .3); s.shade(24, 62, 3, 103, .16)
    def soil(x, y):
        v = 2 + (smooth(x / 6, y / 4, 71) - .5) * 2.2 + (noise(x // 2, y, 72) - .5) * 1.5
        return tone(SOIL, v)
    s.fill(32, 64, 336, 96, soil); s.shade(32, 64, 336, 4, lambda x, y: .4 * (1 - (y - 64) / 4)); s.shade(32, 64, 3, 96, .25)
    for n in range(90):   # stones and straw in it
        x, y = 34 + int(noise(n, 1, 73) * 330), 67 + int(noise(n, 2, 73) * 90); c = FLAG[2] if n % 3 else CLOTH[2]
        s.put(x, y, c); s.put(x + 1, y, mix(c, SOIL[3], .4)); s.put(x, y + 1, SOIL[4])
    # the north wall: brick to the knee, tall glass in white iron over it, arched heads
    s.fill(0, 0, W, 24, lambda x, y: pane(x, y, 24))
    s.fill(0, 24, W, 8, lambda x, y: BRICK[4] if (y - 24) % 4 == 3 or (x + (y // 4) * 5) % 10 == 9 else tone(BRICK, 1.6 + noise((x + (y // 4) * 5) // 10, y // 4, 75) * 1.8))
    for x in range(0, W, 16):
        big = x % 48 == 0; s.fill(x - (1 if big else 0), 0, 3 if big else 1, 24, lambda i, j: FRAME[0 if i <= x - (1 if big else 0) else 2])
        if big: s.fill(x + 2, 0, 1, 24, lambda i, j: FRAME[4])
        for k in range(1, 16):   # the arch at each pane's head
            y = 3 + round(4 * abs((k - 8) / 8) ** 2.2); s.put(x + k, y, FRAME[1]); s.put(x + k, y + 1, FRAME[3])
            for j in range(0, y): s.shade(x + k, j, 1, 1, .12, (255, 255, 255))
    s.fill(0, 0, W, 2, lambda x, y: FRAME[y]); s.fill(0, 14, W, 1, lambda x, y: FRAME[1]); s.fill(0, 15, W, 1, lambda x, y: FRAME[3])
    s.fill(0, 22, W, 3, lambda x, y: FRAME[(0, 1, 4)[y - 22]])
    # the potting bench along its foot, on trestles
    def bench(x, w):
        s.fill(x, 18, w, 8, lambda i, j: tone(WOOD, (1 if j == 18 else 1.6 + noise(i // 9, j // 3, 77) * .9 + (1 if (j - 18) % 3 == 2 else 0)))); s.fill(x, 26, w, 2, lambda i, j: WOOD[3 + (j == 27)])
        s.shade(x, 28, w, 8, lambda i, j: .55 * (1 - (j - 28) / 8))
        for k in range(x + 2, x + w - 2, 26): s.rect(k, 28, 3, 5, WOOD[2]); s.rect(k + 2, 28, 1, 5, WOOD[4])
    bench(24, 146); bench(214, 146)
    for n, x in enumerate((30, 43, 57, 96, 110, 152, 222, 262, 276, 318, 332, 346)):
        c = Cell(18, 26, n); pot(c, 9, 17, 8 if n % 3 else 9, CLAY if n % 4 else BLUE)
        kind = n % 5; pal = (LEAF, MOSS, LEAF, ramp('#d8e8a0', '#a8c878', '#789c58', '#4f7444', '#32502f'), LEAF)[kind]
        tuft(c, 9, 17, 6 + n % 3, pal, n, 8 + n % 4, 5 + n % 3)
        if kind in (0, 2):
            for k in range(4): a = (k * 5 + n) % 11 - 5; q = RED if n % 2 else ramp('#fff4b0', '#ffd860', '#e8a838', '#b47424', '#6e4418'); c.rect(9 + a, 8 + (k * 3 + n) % 6, 2, 2, q[1]); c.put(9 + a, 8 + (k * 3 + n) % 6, q[0])
        c.outline(bottom=False); s.paste(c, x, 1)
    for x in (72, 124, 238, 292):   # trays of seedlings
        s.rect(x, 17, 20, 6, WOOD[3]); s.rect(x + 1, 18, 18, 4, SOIL[3])
        for k in range(6): s.rect(x + 2 + k * 3, 16 - k % 2, 1, 4, LEAF[1]); s.put(x + 1 + k * 3, 16, LEAF[0]); s.put(x + 3 + k * 3, 15, LEAF[0])
    # between the benches: the thermometer and the vine trained over the middle bay
    s.rect(191, 8, 3, 12, FRAME[4]); s.rect(192, 9, 1, 10, RED[1]); s.put(192, 18, RED[2])
    for side in (-1, 1):
        for k in range(26):
            x, y = 192 + side * (3 + k * .95), 27 - 22 * math.sin(k / 26 * 1.7); s.put(round(x), round(y), LEAF[3])
            if k % 3 == 0:
                for d in ((0, 0, 0), (1, 0, 1), (-1, 0, 2), (0, 1, 2), (1, 1, 3)): s.put(round(x) + d[0], round(y) + d[1] + k % 2, LEAF[d[2]])
    # the side walls: glass seen along, sill and frame, down to the front
    for side in (0, 1):
        x0 = 0 if not side else 368
        s.fill(x0, 24, 16, 218, lambda x, y: pane((x - x0) * 2 + y, 5 + (y % 24) * .3, 24))
        for y in range(40, 242, 24): s.fill(x0, y, 16, 3, lambda i, j: FRAME[(0, 2, 4)[j - y]])
        edge = [(0, 4), (1, 1), (2, 0), (11, 0), (12, 1), (13, 3)] + [(14, 'b'), (15, 'b')]
        for k, t in edge: s.fill(x0 + (k if not side else 15 - k), 24, 1, 218, lambda i, j, t=t: (BRICK[4] if j % 5 == 4 else BRICK[2]) if t == 'b' else FRAME[t])
        s.shade(16 if not side else 364, 32, 4, 208, .22)
    # the front: a low wall cut away, the door standing open in it onto the light
    s.fill(0, 240, W, 16, lambda x, y: FRAME[1 if y == 240 else 0 if y < 243 else 3 if y == 243 else 4] if y < 245 else (BRICK[4] if (y - 245) % 4 == 3 or (x + (y // 4) * 5) % 10 == 9 else tone(BRICK, 2 + noise((x + (y // 4) * 5) // 10, y // 4, 78) * 1.4)))
    s.fill(192, 240, 16, 16, lambda x, y: mix(flags(x, y), hexc('#fff2c0'), .15 + .6 * (y - 240) / 16))
    for x in (188, 208): s.fill(x, 232, 4, 24, lambda i, j, x=x: FRAME[(0, 1, 2, 4)[i - x]]); s.fill(x, 231, 4, 1, lambda i, j: FRAME[0])
    mat(s, 193, 241, LEAF)
    return s

# ---- the caves ----
EARTH = ramp('#7d6648', '#69543a', '#58462f', '#473725', '#33271c')
ROCK = ramp('#94816a', '#76644f', '#5b4b3b', '#42352b', '#2b221d', '#1b1513')
def cavern(s, open_, floor, face, top, tall, seed):
    """a room dug in the rock. open_: its floor tiles; tall: how high its north faces stand. floor(x, y, d) and face(x, y, k): d, px
    from the wall; k, 0 at the brink to 1 at the foot."""
    on = lambda x, y: (x // 16, y // 16) in open_
    def soft(x, y):   # the tiles' corners worn round and their sides rough, never far off the tiles
        n = sum(on(x + a, y + b) for a in (-7, -3, 0, 3, 7) for b in (-7, -3, 0, 3, 7)) / 25
        return n + (smooth(x / 5, y / 5, seed) - .5) * .22 > .5
    M = {(x, y): soft(x, y) for y in range(H) for x in range(W)}
    far, edge = {q: 0 for q in M if M[q]}, [q for q in M if M[q]]
    for n in range(1, 70):   # how far each pixel of rock is from the floor
        new = []
        for x, y in edge:
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in M and q not in far: far[q] = n; new.append(q)
        edge = new
    for y in range(H):
        for x in range(W):
            if M[x, y]:
                d = next((r for r in range(1, 12) if not (M.get((x - r, y)) and M.get((x + r, y)) and M.get((x, y - r)) and M.get((x, y + r)))), 12)
                s.put(x, y, floor(x, y, d)); continue
            up = next((r for r in range(1, tall + 5) if M.get((x, y + r))), 0); high = tall + round((smooth(x / 7, 1, seed + 3) - .5) * 7)
            if 0 < up <= high: s.put(x, y, face(x, y, 1 - (up - 1) / high)); continue
            d = far.get((x, y), 70); d = max(1, d - tall) if up else d
            s.put(x, y, top(x, y, d, up == high + 1 or (not up and d == 1)))
    return M
def cave():
    s = Room(6)
    open_ = {(x, y) for y in range(4, 12) for x in range(6, 18)} - set(CAVE_WALLS) | {(11, 12)}
    def floor(x, y, d):
        v = 1.9 + (smooth(x / 11, y / 8, 81) - .5) * 2.4 + (smooth(x / 3.2, y / 2.4, 82) - .5) * 1.1 + max(0, 5 - d) * .42
        lx = abs(x - 184) / 26 + (0 if y > 150 else (150 - y) / 40)   # trodden, from the way in to the crate
        if abs(x - 184 - 5 * math.sin(y / 17)) < 13 + 3 * smooth(y / 6, 0, 83): v -= .75
        return tone(EARTH, v)
    def face(x, y, k):
        v = .9 + k * 2.3 + (smooth(x / 6, y / 11, 84) - .5) * 2.2 + (.9 if smooth(x / 20, y / 3.4, 85) > .66 else 0) + (.8 if noise(x // 2, y // 2, 86) > .9 else 0)
        if k < .06: v = 0
        if k > .93: v += 1
        return tone(ROCK, v)
    def top(x, y, d, brink):
        if brink: return ROCK[1]
        v = 2.9 + min(1.6, d / 22) + (smooth(x / 8, y / 6, 87) - .5) * 2 + (-.8 if noise(x // 3, y // 2, 88) > .94 else 0) - (.8 if d < 3 else 0)
        return mix(tone(ROCK, v), NIGHT, min(.94, .12 + d / 52))
    M = cavern(s, open_, floor, face, top, 36, 80)
    R = lambda n, k: noise(n, k, 90)
    for n in range(17):   # roots down the back wall, some reaching out over the floor
        x, y = 86 + R(n, 1) * 200, 20 + R(n, 2) * 9; long_ = 14 + int(R(n, 3) * 26); w = 2 if n % 4 == 0 else 1
        while M.get((round(x), round(y))) or s.px[round(x), round(y)] not in ROCK[:4]: y += 1 if y < 60 else -99; x += 0 if y > 0 else 9
        for k in range(long_):
            x += (R(n * 40 + k, 4) - .5) * 1.7 + .25 * math.sin(k / 6 + n)
            for a in range(w + 1): s.put(round(x) + a, round(y + k), (DARKWOOD[0], DARKWOOD[2], DARKWOOD[4])[a + (0 if w == 2 else 1 if a else 0)])
            if k in (9, 18) and n % 2: s.line(round(x), round(y + k), round(x) + (4 if n % 4 == 1 else -4), round(y + k + 5), DARKWOOD[2])
    for n in range(46):   # pebbles, leaves blown in
        x, y = 100 + int(R(n, 5) * 180), 70 + int(R(n, 6) * 112)
        if s.px[x, y] not in EARTH: continue
        p = ROCK if n % 3 else (ramp('#e0a860', '#b87838', '#8a5428', '#5c381e', '#3a2418') if n % 2 else MOSS)
        s.rect(x, y, 2 + n % 2, 1 + (n % 4 == 0), p[1]); s.put(x, y, p[0]); s.rect(x, y + 1 + (n % 4 == 0), 2 + n % 2, 1, EARTH[4])
    for n in range(120):   # moss at the foot of the wall and where the daylight reaches
        x, y = (100 + int(R(n, 7) * 190), 62 + int(R(n, 8) * 9)) if n % 2 else (160 + int(R(n, 7) * 48), 168 + int(R(n, 8) * 30))
        if (x, y) in s.px and s.px[x, y] in EARTH: s.rect(x, y, 2, 1, MOSS[2 + n % 2]); s.put(x, y - 1, MOSS[1])
    for x, y, n in ((152, 76, 1), (222, 75, 2), (103, 162, 3), (268, 164, 4), (281, 112, 5), (101, 118, 6), (279, 142, 7)):   # caps by the walls
        c = Cell(18, 14, n)
        for k, (a, b, w) in enumerate(((4, 5, 5), (10, 3, 7), (14, 7, 4))[: 2 + n % 2]):
            c.rect(a, b + 2, 2, 5, BONE[1]); c.put(a + 1, b + 4, BONE[3]); c.part(rows(a + 1, b - 1, [w - 2, w, w]), CLAY if n % 2 else BONE)
        c.outline(bottom=False); s.thing(c, x - 9, y - 10)
    return s
# corners of the farm cave's old square floor that are rock now (src/data/roomPictures.js CAVE_CORNERS says the same)
CAVE_WALLS = [(6, 4), (17, 4), (7, 4), (6, 5), (6, 11), (7, 11), (17, 11), (16, 11), (17, 10)]

HALL = ramp('#c4cad0', '#a0a8b2', '#7f8894', '#626a78', '#474e5c', '#2e3340')
PAVE = ramp('#8d95a0', '#757d8a', '#626a78', '#515867', '#3d4352', '#2a2f3b')
SKILLS = ('farming', 'foraging', 'fishing', 'mining', 'combat', 'ranching')
TINT = {k: hexc(v) for k, v in zip(SKILLS, ('#86b86a', '#5d8a4a', '#69aedb', '#c9ccd6', '#c8352f', '#e9c46a'))}   # src/data/books.js SHRINE.colors
STANDS_AT = {k: x * 16 + 8 for k, x in zip(SKILLS, (6, 8, 10, 13, 15, 17))}
SIGN = {   # each skill's sign, 11 x 11: # its body, + its light, - its shade
    'farming': ['...........', '.+#.....#+.', '+###...###+', '+####.####-', '.####.###-.', '..###+##-..', '....+#-....', '.....#.....', '.....#.....', '....+#-....', '...+###-...'],
    'foraging': ['.......+##.', '.....+####.', '...+####-#.', '..+####-##.', '.+###+-###.', '.####-###-.', '.##+-####..', '.#+-####-..', '.+-####-...', '.#.---.....', '#..........'],
    'fishing': ['...........', '....+##....', '...+####...', '.++#####.+#', '+#######+##', '#-#########', '+#######-##', '.--#####.-#', '...-###-...', '....-#.....', '...........'],
    'mining': ['...+####...', '.+######+..', '+##-.+##-#.', '#-...##+-#.', '.....##..#-', '....+#-..#.', '....##...-.', '...+#-.....', '...##......', '..+#-......', '..#-.......'],
    'combat': ['.....+.....', '....+#-....', '....+#-....', '....+#-....', '....+#-....', '....+#-....', '....+#-....', '..+#####-..', '.....#.....', '.....#.....', '....+#-....'],
    'ranching': ['+.........+', '#+.......+#', '##.......##', '##+.....+#-', '-##+...+##-', '.####+###-.', '..#######..', '...+###-...', '...####-...', '....##-....', '....+#.....'],
}
def sign(c, k, x, y, lit, body, dark):
    for j, row in enumerate(SIGN[k]):
        for i, ch in enumerate(row):
            if ch != '.': c.put(x + i, y + j, {'+': lit, '#': body, '-': dark}[ch])
def shrine():
    s = Room(7); G = GOLD
    X0, X1, Y0, Y1 = 64, 320, 48, 192   # the floor
    def rock(x, y):
        d = max(X0 - 12 - x, x - X1 - 11, y - Y1 - 11, 0); v = 4.2 + (smooth(x / 7, y / 7, 97) - .5) * 1.3
        return mix(tone(HALL, v), NIGHT, min(.92, .35 + d / 50))
    s.fill(0, 0, W, H, rock)
    # the paving: squares on the slant with a dark key between them, a band of gold and slate round the hall
    def pave(x, y):
        a, b = x + y, x - y + 512; n, m, u, v_ = a // 24, b // 24, a % 24, b % 24
        v = 1.8 + (noise(n, m, 91) - .5) * 1.5 + ((n + m) % 2) * .8
        if u == 0 or v_ == 0: return PAVE[4]
        if u == 1 or v_ == 23: v -= .8
        if noise(x // 2, y // 2, 92) > .93: v += .8
        if smooth(x / 10, y / 8, 93) > .7: v += .6
        return tone(PAVE, v)
    s.fill(X0, Y0, X1 - X0, Y1 - Y0, pave)
    for d, c in ((5, PAVE[4]), (6, G[2]), (7, PAVE[5]), (8, PAVE[4]), (9, PAVE[5]), (10, G[3]), (11, PAVE[4])):
        for x in range(X0 + d, X1 - d): s.put(x, Y0 + d, c); s.put(x, Y1 - 1 - d, c)
        for y in range(Y0 + d, Y1 - d): s.put(X0 + d, y, c); s.put(X1 - 1 - d, y, c)
    for x in range(X0 + 14, X1 - 12, 12): s.put(x, Y1 - 9, G[1]); s.put(x, Y0 + 8, G[1])
    # the step the six stand on
    s.shade(82, 97, 222, 5, lambda x, y: .5 * (1 - (y - 97) / 5))
    s.fill(80, 74, 224, 18, lambda x, y: tone(HALL, 1.6 + (noise(x // 28, 0, 94) - .5) + (1.5 if x % 28 == 27 else 0) + (-.9 if y == 74 else 0) + (.7 if noise(x // 2, y // 2, 95) > .92 else 0)))
    s.fill(80, 92, 224, 6, lambda x, y: tone(HALL, (0 if y == 92 else 2.9 + (y - 93) * .3) + (1 if x % 28 == 27 else 0)))
    s.shade(80, 74, 224, 2, .1)
    for k, x in STANDS_AT.items():   # a round of its colour under each
        for (i, j) in disc(x - .5, 84, 11):
            r = math.hypot(i - x + .5, (j - 84)); 
            if abs(j - 84) < 8: s.put(i, j, mix(TINT[k], HALL[4], .45) if r > 9 else G[2] if r > 8 else s.px[i, j])
    # the sun of six in the middle of the floor
    cx, cy = 191.5, 140.5
    for j in range(100, 182):
        for i in range(150, 234):
            r, a = math.hypot(i - cx, j - cy), (math.degrees(math.atan2(j - cy, i - cx)) + 90) % 360
            if r > 38: continue
            k = SKILLS[int(a / 60 + .5) % 6]; off = abs((a + 30) % 60 - 30)   # degrees from the middle of its petal
            if r > 36: c = PAVE[4]
            elif r > 34: c = G[1] if a > 200 or a < 60 else G[2]
            elif r > 31: c = PAVE[5]
            elif r > 11 and off < 24 * math.sin((r - 9) / 24 * math.pi) ** .6 if 11 < r < 31 else False: c = mix(TINT[k], PAVE[4], .42 + .22 * (noise(i // 2, j // 2, 96) > .6) - (.18 if off < 2 else 0))
            elif r > 11: c = PAVE[3] if noise(i // 3, j // 3, 98) > .3 else PAVE[4]
            elif r > 9: c = G[2]
            elif r > 7: c = PAVE[4]
            else: c = G[1] if i - cx + j - cy < 0 else G[2]
            s.put(i, j, c)
    for q in range(6):
        a = math.radians(q * 60 - 90 + 30)
        for r in range(12, 34): s.put(round(cx + math.cos(a) * r), round(cy + math.sin(a) * r), G[2])
    # the north wall: cut stone, a pilaster between each two, an arched niche behind each pedestal with its sign over it
    def wall(x, y):
        row = y // 10; n = (x + (row % 2) * 14) // 28; q = (x + (row % 2) * 14) % 28
        v = 1.7 + y / 48 * 1.5 + (noise(n, row, 99) - .5) * 1.1
        if y % 10 == 9 or q == 27: v += 1.4
        elif y % 10 == 0: v -= .6
        if noise(x // 2, y // 2, 100) > .92: v += .8
        return tone(HALL, v)
    s.fill(X0 - 12, 0, X1 - X0 + 24, 48, wall)
    for k, x in STANDS_AT.items():
        for j in range(8, 46):
            half = 9 if j > 18 else math.sqrt(max(0, 81 - (18 - j) ** 2 * .81))
            for i in range(math.ceil(x - half - 2), math.floor(x + half + 2)):
                e = abs(i + .5 - x); s.put(i, j, HALL[0 if i < x else 2] if e > half else tone(HALL, 4.4 - (j - 8) / 38 * 1.2 + (1 if i < x - half + 3 else 0)))
        sign(s, k, x - 5, 12, mix(TINT[k], (255, 255, 255), .3), mix(TINT[k], HALL[3], .3), mix(TINT[k], HALL[5], .55))
    # the middle bay: the great seal, six small lights round it
    for (i, j) in disc(191.5, 23, 12): r = math.hypot(i - 191.5, j - 23); s.put(i, j, G[1 if i + j < 214 else 3] if r > 10 else HALL[4] if r > 8.8 else HALL[3 if (i + j) % 3 else 2])
    for q, k in enumerate(SKILLS):
        a = math.radians(q * 60 - 90); X, Y = round(191.5 + math.cos(a) * 6), round(23 + math.sin(a) * 6); s.rect(X - 1, Y - 1, 2, 2, mix(TINT[k], HALL[5], .2)); s.put(X - 1, Y - 1, mix(TINT[k], (255, 255, 255), .5))
    s.rect(190, 21, 4, 4, G[1]); s.put(190, 21, G[0]); s.put(193, 24, G[3])
    for x in (55, 85, 117, 149, 229, 261, 293, 322):   # pilasters
        s.fill(x, 4, 7, 44, lambda i, j, x=x: HALL[(1, 0, 1, 2, 2, 3, 5)[i - x]] if j not in (7, 42) else HALL[4]); s.rect(x - 1, 4, 9, 3, HALL[0]); s.rect(x - 1, 6, 9, 1, HALL[3]); s.rect(x - 1, 43, 9, 5, HALL[1]); s.rect(x - 1, 47, 9, 1, HALL[4])
    s.fill(X0 - 12, 0, X1 - X0 + 24, 4, lambda x, y: (HALL[0], G[1] if x % 8 < 5 else G[3], HALL[2], HALL[5])[y])
    s.shade(X0, 48, X1 - X0, 9, lambda x, y: .55 * (1 - (y - 48) / 9))
    # its other walls cut away: a dressed kerb, rough rock past it
    for d in range(12):
        c = lambda n: tone(HALL, (4.6 if d == 0 else 1 if d == 1 else 2.2 + d / 6 if d < 9 else 4.4) + (1 if n % 22 == 21 else 0) + (noise(n // 22, d // 4, 101) - .5))
        for y in range(0, Y1 + d + 1): s.put(X0 - 1 - d, y, c(y)) if y >= 48 or d > 8 else None; s.put(X1 + d, y, c(y + 9)) if y >= 48 or d > 8 else None
        for x in range(X0 - 1 - d, X1 + d + 1): s.put(x, Y1 + d, c(x))
    s.shade(X0, 48, 5, 144, lambda x, y: .3 * (1 - (x - X0) / 5)); s.shade(X1 - 5, 48, 5, 144, lambda x, y: .25 * (x - X1 + 6) / 5)
    # the way out, down a step
    s.fill(174, 192, 20, 14, lambda x, y: tone(HALL, (1 if y in (192, 199) else 2.4 if y < 199 else 3.2) + (2 if x in (174, 193) else 0))); s.shade(176, 200, 16, 6, .3)
    s.fill(176, 206, 16, 4, lambda x, y: mix(HALL[5], NIGHT, .5))
    return s

# ---- what stands in them: room-stands.png, cells of 32 x 56, the foot at (16, 52) ----
CW, CH, FOOT = 32, 56, 52
def pedestal(k, lit):
    c = Cell(CW, CH, 3 + SKILLS.index(k)); P = HALL
    c.solid(box(6, 47, 20, 5), P, flat=True); c.part(box(8, 43, 16, 4), P, flat=True)                     # foot
    c.part(box(10, 25, 12, 18), P, round_=True); [c.rect(x, 27, 1, 14, P[3]) for x in (13, 16, 19)]         # shaft
    c.part(box(7, 20, 18, 5), P, flat=True); c.rect(7, 20, 18, 1, P[0]); c.rect(9, 25, 14, 1, P[4])          # head
    c.rect(8, 22, 16, 1, GOLD[1] if lit else P[3]); t = TINT[k]
    if lit: sign(c, k, 11, 7, mix(t, (255, 255, 255), .6), mix(t, (255, 255, 255), .08), mix(t, hexc('#2a2030'), .4)); c.rect(13, 19, 7, 1, mix(t, (255, 255, 255), .4))
    else: sign(c, k, 11, 8, P[0], P[2], P[4])
    c.outline(); return c
def column():
    c = Cell(CW, CH, 21); c.solid(box(5, 46, 22, 6), HALL, flat=True); c.part(box(7, 42, 18, 4), HALL, flat=True); c.part(box(9, 9, 14, 33), HALL, round_=True)
    for x in (12, 15, 18, 20): c.rect(x, 11, 1, 30, HALL[3])
    c.part(box(7, 5, 18, 4), HALL, flat=True); c.part(box(5, 1, 22, 4), HALL, flat=True); c.rect(9, 11, 14, 1, GOLD[2]); c.rect(9, 40, 14, 1, GOLD[2]); c.outline(); return c
def brazier(n):
    c = Cell(CW, CH, 22); c.line(11, 38, 8, 51, IRON[1], 2); c.line(20, 38, 23, 51, IRON[3], 2); c.line(15, 38, 15, 50, IRON[2], 2)
    c.part(rows(16, 31, [18, 18, 16, 14, 11, 7]), IRON); c.rect(7, 31, 18, 1, GOLD[1]); F = ramp('#fff8d0', '#ffd860', '#ff9a30', '#d8501c', '#8a2a18'); c.outline()
    for j, w in enumerate(([3, 4, 6, 8, 9, 10, 11, 11, 10], [2, 3, 5, 6, 8, 10, 11, 12, 10])[n]):
        for i in range(w): q = abs(i - w / 2 + .5) / (w / 2); c.put(16 - w // 2 + i + (1 if (j < 3) == (n == 0) else 0), 22 + j, F[0 if q < .35 and j > 4 else 1 if q < .6 and j > 1 else 2 if q < .85 else 3])
    c.put(13 + n * 5, 19, F[2]); c.put(18 - n * 4, 17, F[3]); return c
def fruitcrate(full):
    c = Cell(CW, CH, 23); c.solid(box(6, 37, 20, 6), DARKWOOD, flat=True); c.rect(8, 38, 16, 4, DARKWOOD[4])
    if full == 2:
        for n, (x, y, w) in enumerate(((9, 37, 6), (15, 36, 7), (21, 37, 6), (12, 34, 6), (18, 33, 7))): c.rect(x, y + 1, 2, 3, BONE[1]); c.part(rows(x + 1, y - 2, [w - 3, w - 1, w]), CLAY if n % 3 else BONE); c.put(x, y - 1, BONE[0])
    elif full:
        for n, (x, y) in enumerate(((10, 38), (15, 37), (20, 38), (12, 35), (18, 35), (15, 33))): c.part(disc(x + .5, y, 3), (RED, ramp('#ffe0a0', '#f4b048', '#d08028', '#98541c', '#5c3214'), LEAF)[n % 3], round_=True); c.put(x, y - 2, (255, 246, 220))
    c.part(box(5, 42, 22, 10), WOOD, flat=True); [c.rect(6, y, 20, 1, WOOD[4]) for y in (45, 48)]; [c.rect(x, 42, 2, 10, WOOD[1]) for x in (8, 22)]; [c.put(x, y, IRON[1]) for x in (8, 23) for y in (43, 50)]
    c.outline(); return c
def log(full):
    c = Cell(CW, CH, 24); [c.line(x, 41, x + 5, 51, DARKWOOD[2], 2) or c.line(x + 5, 41, x, 51, DARKWOOD[3], 2) for x in (4, 22)]
    c.part({(x, y) for x in range(2, 28) for y in range(34, 44)} | disc(27, 38.5, 2.5, 5), DARKWOOD, flat=True)
    for n in range(12): x, y = 3 + n * 2, 35 + (n * 5) % 8; c.rect(x, y, 3, 1, DARKWOOD[3 if n % 2 else 1])
    c.solid(disc(27, 38.5, 2.6, 4.6), CLOTH, flat=True); c.put(27, 38, CLOTH[3]); c.moss(9, 34, 37)
    if full:
        for n, (x, y, w) in enumerate(((5, 30, 6), (11, 27, 8), (18, 30, 7), (23, 33, 5), (8, 37, 5), (15, 37, 6))): c.rect(x + 1, y + 2, 2, 4, BONE[1]); c.put(x + 2, y + 4, BONE[3]); c.part(rows(x + 1.5, y - 1, [w - 3, w - 1, w]), CLAY if n % 3 else BONE); c.put(x, y, BONE[0])
    else: [c.put(x, 36 + x % 5, BONE[2]) for x in (6, 11, 14, 19, 23)]
    c.outline(); return c
def bat(n):
    c = Cell(CW, CH, 25); B = ramp('#a88494', '#7e5e70', '#5c4254', '#40303e', '#281e2a')
    c.rect(14, 22, 1, 3, B[3]); c.rect(17, 22, 1, 3, B[3]); w = [5, 8, 10, 10, 10, 9, 8, 8, 7, 6] if not n else [5, 9, 12, 13, 13, 12, 10, 8, 7, 6]
    c.solid(rows(16, 25, w), B, round_=True); c.part(rows(16, 27, [4, 5, 5, 5, 4]), ramp('#e0b088', '#c08c68', '#966850', '#6c4a3e', '#402c2a')); c.rect(16, 26, 1, 8, B[4])
    c.part(disc(15.5, 36, 3.4, 2.8), B); c.solid(poly([(12, 37), (14.6, 37), (12.5, 42)]), B); c.solid(poly([(17.4, 37), (20, 37), (18.8, 42)]), B); c.put(14, 36, (255, 220, 140) if not n else B[4]); c.put(17, 36, (255, 220, 140) if not n else B[4]); c.outline(); return c
def potted(k):
    c = Cell(CW, CH, 30 + k)
    if k == 3:   # a tall fern in a glazed pot
        for n in range(13):
            a = (n + .5) / 13 * 2 - 1
            for t in range(15): x, y = 16 + a * t * .95, 40 - t * (1.5 - abs(a) * .5) + (t * t) * .055 * (abs(a) + .3); c.put(round(x), round(y), LEAF[1 if t % 2 else 3]); c.put(round(x), round(y) + 1, LEAF[2 if t % 2 else 4])
        c.part(rows(16, 40, [14, 15, 15, 14, 14, 13, 12, 12, 11, 11, 10, 10]), BLUE, round_=True); c.rect(9, 41, 15, 1, BLUE[0]); c.outline(); return c
    c.line(15, 26, 15, 41, DARKWOOD[1], 2); c.put(17, 34, DARKWOOD[3]); crown = set()
    for x, y, r in (((16, 17, 9), (10, 21, 6), (21, 21, 6.5), (16, 25, 7)), ((16, 14, 7), (12, 21, 7), (20, 22, 7), (16, 27, 6)), ((16, 13, 5.5), (16, 20, 8), (16, 26, 9.5)))[k]: crown |= disc(x, y, r)
    c.solid(crown, LEAF, round_=True)
    for q in range(60):
        x, y = c.R.choice(sorted(crown)); t = 0 if x + y < 34 else 1 if x + y < 38 else 3
        for d in ((0, 0), (1, 0), (0, 1)):
            if (x + d[0], y + d[1]) in crown: c.put(x + d[0], y + d[1], LEAF[min(4, t + (d != (0, 0)))])
    fr = (ramp('#fff8b0', '#ffe04c', '#e8b028', '#b07c1c', '#6a4814'), ramp('#ffd0a0', '#ff9c40', '#e07020', '#a44c18', '#602c14'), RED)[k]
    for x, y in ((10, 20), (16, 14), (21, 22), (14, 27), (19, 28), (12, 15))[: 6 - k]: c.part(disc(x, y, 1.6), fr); c.put(x - 1, y - 1, fr[0])
    c.part(rows(16, 40, [16, 16, 14, 14, 13, 13, 13, 12, 12, 11, 11, 11]), CLAY, round_=True); c.rect(8, 41, 16, 1, CLAY[3]); c.outline(); return c
def stands(): return sheet([pedestal(k, 0) for k in SKILLS] + [column(), brazier(0), brazier(1), fruitcrate(0), fruitcrate(1), log(0)] + [pedestal(k, 1) for k in SKILLS] + [log(1), bat(0), bat(1)] + [potted(0), potted(1), potted(3), fruitcrate(2)], 12, CW, CH)

# ---- the sun in them: room-sun.png, a picture for each of greenhouse, cave, shrine, attic, shed, laid over it by day ----
def sun():
    img = Image.new('RGBA', (W, H * 5), (0, 0, 0, 0)); warm = (255, 236, 170)
    def put(n, x, y, a):
        if 0 <= x < W and 0 <= y < H and a > 0: img.putpixel((x, n * H + y), warm + (max(img.getpixel((x, n * H + y))[3], round(a / 6) * 6),))
    for y in range(32, 240):   # through the roof: long leaning panes, the bars between them in shade
        for x in range(16, 368):
            u = (x + (y - 32) * .55); a, b = u % 48, (y - 32) % 58
            if a > 4 and b > 4 and (a - 4) % 22 > 1.5: put(0, x, y, 24 if (u // 48) % 2 else 18)
    for y in range(104, 206):   # in at the cave's mouth
        half = 7 + (206 - y) * .2
        for x in range(120, 250):
            q = abs(x + .5 - 184) / half
            if q < 1: put(1, x, y, 96 * (1 - q * q) * ((y - 104) / 102) ** 1.2)
    for y in range(96, 184):   # down through the shrine's roof, onto the six
        for x in range(146, 238):
            r = math.hypot(x - 191.5, y - 140.5)
            if r < 42: put(2, x, y, 60 if r < 33 else 30)
    for n in (3, 4):   # each window's light on the boards
        for wx in (120, 248):
            for y in range(52, 100):
                k = (y - 52) / 48
                for x in range(wx + 2 + round(k * 26), wx + 14 + round(k * 34)):
                    m = (x - wx - 2 - k * 26) / (12 + k * 8)
                    if abs(m - .5) > .05 and abs(k - .48) > .03: put(n, x, y, 66 * (1 - k * .55))
    return img

DRAW = {'greenhouse': greenhouse, 'cave': cave, 'shrine': shrine, 'attic': attic, 'shed': shed}
if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or [*DRAW, 'stands', 'sun']
    for n in names: save_sheet(DRAW[n]().image() if n in DRAW else {'stands': stands, 'sun': sun}[n](), f'{OUT}/room-{n}.png')
