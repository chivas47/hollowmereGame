# Builds assets/sprites/graveyard.png: python3 tools/sprites/graveyard.py assets/sprites/graveyard.png [preview.png]
# What stands in Mournfield (data/mournfield.js), drawn sorted with everyone (systems/graveyard.js): stones by ward, the
# four mourners, lamps, walls, mausolea, yews. 32 x 64 cells, a column per name in the order of GRAVE_SHEET.names
# (src/data/sprites.js); the thing's own tile is the 16 x 16 at (8, 48), its feet near the bottom of it. Row 0 as drawn,
# row 1 winter. A piece that runs on into the next tile (walls, crypts) fills columns 8 to 23 and no more.
# Original art. To paint it by hand, edit the PNG: this script then keeps it (art/README.md).
import sys
from artsrc import save_sheet
from carve import *

W, H, CX, FOOT = 32, 64, 15.5, 61
FRAMES = []
def frame(name, run=False, seed=None):
    def add(fn): FRAMES.append((name, fn, run, seed if seed is not None else len(FRAMES) * 7 + 3)); return fn
    return add

def base(c, pal, w, h=3): c.block(box(round(CX - w / 2 + .5), FOOT - h + 1, w, h), pal, 1)
def tufts(c, x0, x1, n=5):
    for _ in range(n):
        x = c.R.randint(x0, x1); k = c.R.randint(1, 3)
        for j in range(k): c.put(x, FOOT - j, MOSS[3 if j == 0 else 2 if j < 2 else 1])
def words(c, x, y, w, n, col):
    for i in range(n):
        a = x + c.R.randint(0, 1); b = x + w - c.R.randint(0, 2)
        for k in range(a, b):
            if c.R.random() > 0.18: c.put(k, y + i * 2, col)
def round_top(x, y, w, h):   # a slab with a rounded head
    r = w / 2; return {(i, j) for (i, j) in box(x, y, w, h) if j >= y + r or ((i + .5 - x - r) / r) ** 2 + ((j + .5 - y - r) / r) ** 2 <= 1.02}

# ---- the stones ----
@frame('slab')
def slab(c):
    m = round_top(9, 38, 12, 22); c.block(m, STONE, 2)
    c.solid(round_top(11, 41, 8, 16), [STONE[3], STONE[3], STONE[2], STONE[1], STONE[1]], 0.06, flat=True)
    words(c, 12, 46, 6, 4, STONE[4]); c.moss(3, 54, 61); base(c, STONE, 16); tufts(c, 8, 23)
@frame('slabCross')
def slab_cross(c):
    m = poly([(8, 61), (8, 43), (10, 41), (11, 38), (15, 35), (20, 38), (21, 41), (23, 43), (23, 61)]); c.block(m, SLATE, 2)
    c.rect(15, 40, 2, 11, SLATE[4]); c.rect(12, 43, 8, 2, SLATE[4]); c.rect(16, 40, 1, 11, SLATE[1]); c.rect(12, 45, 8, 1, SLATE[1])
    words(c, 11, 54, 9, 2, SLATE[4]); c.moss(3, 50, 61); tufts(c, 7, 23)
@frame('slabSkull')
def slab_skull(c):   # a winged skull over the name
    m = round_top(8, 37, 15, 24); c.block(m, PALE, 2)
    for i, (y, w) in enumerate(((43, 6), (44, 5), (45, 3))): c.rect(9, y, w - 1, 1, PALE[3]); c.rect(22 - w + 1, y, w - 1, 1, PALE[3])
    c.solid(disc(15.5, 43.5, 2.6, 2.6), BONE, 0); c.put(14, 43, PALE[4]); c.put(16, 43, PALE[4]); c.put(17, 43, PALE[4]); c.put(13, 43, BONE[1]); c.rect(14, 46, 3, 2, BONE[2]); c.put(15, 47, PALE[4])
    words(c, 11, 50, 9, 4, PALE[4]); c.crack(20, 38, 8, PALE[4], -1); base(c, PALE, 18); tufts(c, 7, 24)
@frame('slabTwin')
def slab_twin(c):   # two who would not be parted
    m = round_top(5, 41, 11, 20) | round_top(15, 41, 11, 20); c.block(m, STONE, 2)
    for x in (7, 17): words(c, x, 48, 7, 4, STONE[4]); c.put(x + 3, 44, STONE[4]); c.rect(x + 2, 45, 3, 1, STONE[4])
    c.rect(15, 49, 2, 12, STONE[3]); c.moss(4, 52, 61); base(c, STONE, 24, 2); tufts(c, 4, 27, 7)
@frame('slabBroken')
def slab_broken(c):   # snapped across, its head lying in the grass
    m = {q for q in round_top(8, 36, 13, 25) if q[1] > 45 + (q[0] - 8) * 0.55 + (q[0] % 3 == 0)}; c.block(m, STONE, 2)
    words(c, 10, 55, 8, 2, STONE[4]); c.crack(14, 52, 6, STONE[4])
    c.block(poly([(18, 61), (19, 56), (23, 54), (27, 56), (28, 61)]), STONE, 1); c.rect(21, 57, 4, 1, STONE[4]); c.moss(4, 52, 61); tufts(c, 6, 28, 7)
@frame('slabLean')
def slab_lean(c):   # sunk at one side, moss over its shoulder
    m = round_top(8, 39, 13, 22); m = {(x + round((61 - y) * 0.24), y) for x, y in m if y < 61}; c.block(m, SLATE, 2)
    for i in range(4): c.rect(12 + (3 - i) - 1, 47 + i * 3, 6 - i % 2, 1, SLATE[4])
    c.moss(9, 38, 61); tufts(c, 6, 24, 8)
def cross(c, pal, x, top, arm, w=4, reach=6):
    m = box(x - w // 2, top, w, FOOT - top + 1) | box(x - w // 2 - reach, arm, w + reach * 2, w); c.block(m, pal, 1); return m
@frame('crossStone')
def cross_stone(c):
    cross(c, STONE, 16, 34, 40, 4, 5)
    for a, b in ((9, 40), (21, 40), (14, 34)): c.rect(a, b - 1, 2 if a != 14 else 4, 1, STONE[1])
    c.put(15, 41, STONE[4]); c.put(16, 42, STONE[4]); c.block(box(11, 55, 10, 3), STONE, 1); base(c, STONE, 16, 4); c.moss(3, 53, 61); tufts(c, 7, 24)
@frame('crossCeltic')
def cross_celtic(c):   # a ringed cross, knotwork down its shaft
    c.block(ring(15.5, 40.5, 4.2, 7), CRYPT, 1); cross(c, STONE, 16, 31, 38, 5, 5)
    for i in range(9): c.put(14 + (i % 4 if i % 4 < 3 else 1), 47 + i, STONE[4]); c.put(17 - (i % 4 if i % 4 < 3 else 1), 47 + i, STONE[3])
    c.solid(disc(15.5, 40, 1.6), STONE, 0); base(c, STONE, 14, 5); c.moss(4, 45, 61); tufts(c, 8, 23)
def wood_cross(c, lean):
    for y in range(40, 62):
        x = 14 + round((61 - y) * lean)
        for i, t in enumerate((1, 2, 3)): c.put(x + i, y, WOOD[t if (y + i) % 7 else 4])
    ax, ay = 14 + round((61 - 46) * lean), 45
    for i in range(-5, 8):
        y = ay + round(i * lean * -1.2)
        c.put(ax + i, y, WOOD[1]); c.put(ax + i, y + 1, WOOD[2 if i % 4 else 3]); c.put(ax + i, y + 2, WOOD[4])
    for a, b in ((0, 0), (2, 0), (1, 1), (0, 2), (2, 2)): c.put(ax + a, ay + b, hexc('#d8c69a'))   # the cord that ties it
@frame('crossWood')
def cross_wood(c): wood_cross(c, 0); c.solid(box(11, 59, 3, 3) | box(18, 59, 4, 3), CRYPT); tufts(c, 8, 23, 7)
@frame('crossWoodLean')
def cross_wood_lean(c): wood_cross(c, 0.22); c.solid(disc(13, 60, 2.4, 1.8), CRYPT); tufts(c, 8, 22, 8)
@frame('fieldstone')
def fieldstone(c):   # a stone from the field, a mark scratched on it
    c.block(poly([(9, 61), (8, 54), (11, 49), (16, 47), (20, 49), (23, 55), (22, 61)]), CRYPT, 1, grain=0.2); c.rect(15, 51, 1, 6, CRYPT[4]); c.rect(13, 53, 5, 1, CRYPT[4]); c.moss(4, 50, 61); tufts(c, 6, 25, 8)
@frame('obelisk')
def obelisk(c):
    c.block(rows(CX + .5, 25, [2, 4, 6] + [6 + (i // 9) for i in range(26)]), PALE, 2)
    c.solid(disc(15, 38, 2.4), [PALE[3], PALE[3], PALE[2], PALE[1], PALE[1]], 0); words(c, 13, 43, 6, 3, PALE[4]); c.block(box(10, 51, 12, 3), PALE, 1); c.block(box(9, 54, 14, 4), PALE, 1); base(c, PALE, 18, 4); c.moss(3, 52, 61); tufts(c, 6, 25)
@frame('urn')
def urn(c):   # a draped urn on a tall pedestal
    c.block(box(10, 43, 11, 15), PALE, 2); c.solid(box(12, 46, 7, 9), [PALE[3], PALE[3], PALE[2], PALE[1], PALE[1]], 0, flat=True); words(c, 13, 47, 5, 4, PALE[4])
    c.block(box(8, 40, 15, 3), PALE, 1); c.solid(rows(CX + .5, 24, [2, 4, 3, 8, 10, 6, 8, 11, 12, 12, 11, 9, 7, 4, 4, 8]), PALE, 0, round_=True); c.rect(11, 28, 10, 1, PALE[4])
    c.part(poly([(12, 27), (17, 27), (23, 39), (19, 41), (16, 34)]), STONE, grain=0)
    base(c, PALE, 17, 4); c.moss(2, 54, 61); tufts(c, 6, 25)
@frame('angel')
def angel(c):   # wings half spread, hands together
    for s in (-1, 1):
        for i in range(4):
            c.solid(poly([(CX + s * 2, 32 + i * 2), (CX + s * (10 - i), 27 + i * 4), (CX + s * (10 - i), 33 + i * 4), (CX + s * 2, 42 + i * 2)]), PALE if s < 0 else [PALE[1], PALE[2], PALE[2], PALE[3], PALE[4]], 0)
    c.solid(rows(CX + .5, 33, [6, 7, 7, 6, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12]), PALE, 0.03, round_=True)
    for x in (13, 16, 18): c.rect(x, 42, 1, 9, PALE[3])
    c.solid(disc(15.5, 29.5, 3), PALE, 0); c.rect(14, 30, 4, 1, PALE[3]); c.rect(14, 36, 4, 2, PALE[0]); c.rect(15, 35, 2, 1, PALE[0])
    c.block(box(9, 51, 14, 7), PALE, 1); words(c, 11, 53, 10, 2, PALE[4]); base(c, PALE, 18, 3); tufts(c, 6, 25)
@frame('named')
def named(c):   # one of the four graves with a candle that never goes out
    m = poly([(6, 61), (6, 42), (8, 38), (12, 35), (15.5, 32), (19, 35), (23, 38), (25, 42), (25, 61)]); c.block(m, PALE, 2)
    c.solid(round_top(9, 40, 13, 16), [PALE[4], PALE[3], PALE[2], PALE[2], PALE[1]], 0.04, flat=True); c.rect(15, 42, 2, 6, PALE[4]); c.rect(13, 43, 6, 2, PALE[4]); words(c, 11, 50, 9, 3, PALE[4])
    base(c, PALE, 22, 3); c.solid(box(20, 55, 3, 6), WAX, 0); c.put(21, 54, INK); c.rect(21, 52, 1, 2, hexc('#ffb84a')); c.put(21, 51, hexc('#fff1b8')); c.rect(19, 60, 6, 1, WAX[2]); tufts(c, 5, 18)

# ---- the four who weep: soldier, mother, child, monk; looking south, north or east (west is east turned over) ----
def plinth(c, pal, top): c.block(box(8, top, 15, 61 - top), pal, 1); c.solid(box(10, top + 3, 11, 61 - top - 5), [pal[3], pal[3], pal[2], pal[1], pal[1]], 0.05, flat=True); c.block(box(7, top - 2, 17, 3), pal, 1); c.block(box(6, 59, 19, 3), pal, 1)
def folds(c, pal, xs, y0, y1):
    for x in xs:
        for y in range(y0, y1):
            if (x, y) in c.px: c.put(x, y, pal[3]); c.put(x - 1, y, pal[1])
def look(c, pal, x, y, side, eyes=True):   # a face 6 px wide from x: brow, eyes, a mouth; the nose out to the east
    if side == 'N': return
    if side == 'S':
        for a in (x + 1, x + 4): c.rect(a, y, 1, 2, pal[4])
        c.rect(x + 2, y + 3, 2, 1, pal[3])
    else: c.rect(x + 4, y, 1, 2, pal[4]); c.put(x + 6, y + 1, pal[1]); c.put(x + 6, y + 2, pal[3]); c.put(x + 4, y + 3, pal[3])
def soldier(c, side):
    p = PALE; plinth(c, p, 51)
    if side == 'N': c.solid(poly([(11, 28), (22, 28), (24, 51), (9, 51)]), p, 0.03); folds(c, p, (12, 16, 20), 33, 51); c.solid(box(10, 27, 12, 3), p, 0)
    else:
        c.solid(rows(16, 41, [11, 11, 12, 12, 12, 9, 9, 9, 9, 9]), p, 0.03); c.rect(15, 46, 2, 5, p[4])
        c.part(rows(16, 27, [10, 12, 12, 12, 11, 10, 10, 9, 9, 9, 9, 9, 10, 10]), p, grain=0.03, round_=True); c.rect(12, 39, 9, 1, p[4]); c.rect(12, 40, 9, 1, IRON[1])
        for x in (10, 20): c.part(disc(x + .5, 29, 2.4), p, grain=0)
    if side == 'S': c.part(box(15, 34, 2, 16), IRON, grain=0); c.part(box(12, 33, 8, 2), IRON, grain=0); c.part(box(14, 29, 4, 4), p, grain=0)
    if side == 'E': c.part(box(24, 28, 2, 23), IRON, grain=0); c.part(poly([(25, 20), (27, 25), (25, 30), (22, 25)]), IRON, grain=0); c.part(box(17, 34, 9, 3), p, grain=0)
    c.part(box(13, 18, 6, 9), p, grain=0); look(c, p, 13, 22, side)
    c.part(rows(16, 15, [4, 7, 8, 8, 8]), p, grain=0, round_=True); c.rect(12, 20, 8, 1, p[4])
    if side != 'E': c.rect(12, 20, 1, 5, p[2]); c.rect(19, 20, 1, 5, p[3])
    c.solid(box(15, 11, 2, 4) if side != 'E' else box(12, 12, 7, 3) - {(12, 12), (18, 12)}, p, 0)   # the crest of his helm
    if side == 'N': c.rect(13, 20, 6, 6, p[2]); c.rect(15, 19, 2, 7, p[1])
def mother(c, side):
    p = STONE; plinth(c, p, 51)
    c.solid(rows(16, 27, [9, 11, 12, 12, 12, 12, 11, 11, 11, 11, 11, 12, 12, 12, 13, 13, 14, 14, 14, 15, 15, 15, 15, 15]), p, 0.03, round_=True); folds(c, p, (12, 16, 20), 41, 51)
    hood = disc(15.5, 21.5, 5, 5.6); c.part(hood, p, grain=0, round_=True)
    if side == 'S': c.part(box(13, 19, 6, 7), PALE, grain=0); look(c, PALE, 13, 21, side)
    if side == 'E': c.part(box(16, 19, 5, 7), PALE, grain=0); c.rect(19, 21, 1, 2, PALE[4]); c.put(21, 22, PALE[1]); c.put(21, 23, PALE[3])
    if side == 'N': c.part(poly([(10, 27), (22, 27), (17, 44), (15, 44)]), p, grain=0.03)
    else:
        d = 0 if side == 'S' else 4
        c.part(poly([(9 + d, 33), (13 + d, 38), (21 + d, 37), (22 + d, 32), (17 + d, 31)]), PALE, grain=0); c.part(disc(19.5 + d, 31.5, 2.4), PALE, grain=0); c.rect(19 + d, 31, 1, 1, PALE[4]); c.rect(21 + d, 31, 1, 1, PALE[4])   # the child in her arms
        c.part(box(10 + d, 36, 8, 2), p, grain=0)
def child(c, side):
    p = PALE; plinth(c, p, 48)
    for x in (13, 17): c.solid(box(x, 43, 2, 5), p, 0)
    c.part(rows(16, 33, [6, 7, 8, 8, 8, 9, 10, 10, 11, 12, 12]), p, grain=0.03, round_=True); folds(c, p, (14, 18), 38, 44)
    hair = disc(15.5, 27.5, 4.6, 5); c.part(hair, p, grain=0, round_=True)
    red = ramp('#ff9c90', '#d85c54', '#b04444', '#7a2c30', '#501c22')
    if side == 'S': c.part(box(13, 26, 6, 6), p, ink=p[3], grain=0); look(c, p, 13, 28, side); c.part(disc(15.5, 37, 2), WOOD, grain=0); c.part(box(12, 38, 3, 2), p, grain=0); c.part(box(17, 38, 3, 2), p, grain=0)
    if side == 'E': c.part(box(16, 26, 5, 6), p, ink=p[3], grain=0); c.rect(19, 28, 1, 2, p[4]); c.put(21, 29, p[1]); c.part(box(17, 35, 6, 2), p, grain=0); c.part(disc(23.5, 35, 1.9), WOOD, grain=0)
    if side == 'N': c.part(poly([(12, 30), (19, 30), (17, 38), (14, 38)]), p, grain=0); [c.rect(13 + j % 2, 31 + j, 4, 1, p[3]) for j in range(0, 6, 2)]
    for a, b, t in ((18, 21, 1), (19, 21, 0), (21, 21, 1), (22, 21, 1), (18, 22, 1), (19, 22, 1), (20, 22, 3), (21, 22, 2), (22, 22, 2), (18, 23, 2), (22, 23, 3), (20, 23, 2), (21, 24, 2)): c.put(a, b, red[t])   # the ribbon that has not faded
def monk(c, side):
    p = SLATE; plinth(c, STONE, 51)
    c.solid(rows(16, 27, [10, 12, 13, 13, 13, 13, 13, 12, 12, 12, 12, 12, 13, 13, 13, 13, 14, 14, 14, 15, 15, 15, 15, 15]), p, 0.03, round_=True); folds(c, p, (12, 16, 20), 40, 51); c.rect(10, 38, 12, 1, GOLD[2]); c.rect(18, 39, 1, 6, GOLD[1]); c.put(18, 45, GOLD[3])
    c.part(rows(16, 13, [2, 4, 7, 9, 10, 11, 11, 11, 11, 11, 10, 10, 9, 8]), p, grain=0, round_=True)   # his hood
    if side == 'S': c.solid(disc(15.5, 21, 3.4, 4.2), [INK] * 5, 0); c.part(box(13, 21, 6, 4), STONE, ink=INK, grain=0); c.put(14, 21, INK); c.put(17, 21, INK)
    if side == 'E': c.solid(disc(18.5, 21, 2.6, 4.2), [INK] * 5, 0); c.solid(box(18, 21, 4, 4), STONE, 0); c.put(20, 21, INK); c.put(22, 22, STONE[1])
    if side != 'N':
        d = 0 if side == 'S' else 5
        c.part(poly([(10 + d, 31), (16 + d, 33), (22 + d, 31), (22 + d, 37), (16 + d, 39), (10 + d, 37)]), WOOD, grain=0); c.solid(poly([(11 + d, 31), (15 + d, 33), (15 + d, 37), (11 + d, 35)]), WAX, 0); c.solid(poly([(16 + d, 33), (21 + d, 31), (21 + d, 35), (16 + d, 37)]), WAX, 0)   # an open book
    else: c.part(rows(16, 27, [11, 10, 8, 6, 4, 2]), p, grain=0)
for who, fn in (('soldier', soldier), ('mother', mother), ('child', child), ('monk', monk)):
    for side in 'SNE': FRAMES.append((who + side, (lambda c, fn=fn, side=side: (fn(c, side), c.moss(3, 48, 61), tufts(c, 5, 25))), False, 60))

# ---- the lamps ----
def lamp(c, lit):
    c.solid(box(15, 38, 2, 22), IRON, 0); c.solid(box(13, 57, 6, 2) | box(12, 59, 8, 3), IRON, 0); c.solid(box(13, 43, 6, 1), IRON, 0)
    glass = ramp('#fff8d0', '#ffe08a', '#f4b04a', '#d08030', '#8a4a20') if lit else ramp('#8a8a7a', '#6a6a5e', '#55554c', '#40403a', '#2c2c28')
    c.solid(poly([(11, 29), (21, 29), (19, 38), (13, 38)]), glass, 0); c.rect(15, 29, 1, 9, IRON[3]); c.solid(box(11, 28, 10, 1) | box(13, 38, 6, 1), IRON, 0); c.solid(rows(16, 23, [2, 2, 4, 6, 8]), IRON, 0)
    if lit: c.rect(17, 32, 1, 4, glass[0]); c.rect(13, 32, 2, 4, glass[0])
@frame('lamp')
def lamp_out(c): lamp(c, False)
@frame('lampLit')
def lamp_lit(c): lamp(c, True)

# ---- the founders' tomb: a stone chest with two hands clasped on its lid ----
def tomb(c, open_):
    c.block(box(3, 57, 25, 5), PALE, 1); c.block(box(5, 44, 21, 13), PALE, 1)
    for x in (7, 13, 19): c.solid(round_top(x, 46, 5, 10), [PALE[4], PALE[3], PALE[3], PALE[2], PALE[1]], 0, flat=True); c.rect(x + 2, 49, 1, 6, PALE[1])
    if open_:
        c.solid(box(5, 38, 21, 6), [INK] * 5, 0); c.rect(5, 37, 21, 1, PALE[1]); c.rect(8, 41, 3, 1, GOLD[1]); c.rect(16, 42, 5, 1, BONE[2]); c.block(poly([(15, 44), (20, 34), (31, 34), (28, 44)]), PALE, 0)
    else:
        c.block(box(3, 39, 25, 5), PALE, 1); c.solid(poly([(5, 39), (8, 33), (23, 33), (26, 39)]), PALE, 0.05); c.rect(12, 35, 7, 2, PALE[0]); c.rect(12, 37, 7, 1, PALE[3]); c.rect(15, 35, 1, 2, PALE[3])
    c.moss(4, 50, 61); tufts(c, 2, 29, 6)
@frame('tomb')
def tomb_shut(c): tomb(c, False)
@frame('tombOpen')
def tomb_open(c): tomb(c, True)

# ---- the court's gate: two leaves of iron between stone posts ----
def leaf(c, right, open_):
    x0, x1 = (8, 21) if right else (10, 23)
    if open_:
        x = 19 if right else 9
        for y in range(34, 61): c.rect(x, y, 3, 1, IRON[2]); c.put(x, y, IRON[1])
        for y in (40, 54): c.rect(x, y, 4, 2, IRON[3])
    else:
        for i, x in enumerate(range(x0 + (0 if right else 1), x1, 3)):
            top = 32 + (i if right else 4 - i); c.rect(x, top, 2, 61 - top, IRON[2]); c.rect(x, top, 1, 61 - top, IRON[1]); c.rect(x, top - 2, 1, 2, IRON[0])
        for y in (41, 55): c.rect(8, y, 16, 2, IRON[3]); c.rect(8, y, 16, 1, IRON[1])
        for q in ring(CX + (-7.5 if right else 8.5), 47.5, 2.6, 4.2):
            if 8 <= q[0] <= 23: c.put(q[0], q[1], GOLD[2])
    px = 21 if right else 5
    c.block(box(px, 32, 6, 30), CRYPT, 1); c.block(box(px - 1, 30, 8, 3), CRYPT, 1); c.solid(disc(px + 2.5, 27.5, 2.6), CRYPT, 0)
for n, right, o in (('gateL', False, False), ('gateR', True, False), ('gateOpenL', False, True), ('gateOpenR', True, True)):
    FRAMES.append((n, (lambda c, right=right, o=o: leaf(c, right, o)), False, 5))

# ---- walls. Across: a face and the top of it. Along (V): the top alone, going back, and its face at the near end, which
# the next piece south covers. So a run of either reads as one wall, and a corner needs nothing of its own. ----
def bricks(c, x0, x1, y0, y1, pal):
    for y in range(y0, y1):
        for x in range(x0, x1):
            row = (61 - y) // 5; j = (61 - y) % 5 == 4 or (x + (row % 2) * 4) % 8 == 0
            t = 4 if j else 1 if (61 - y) % 5 == 3 else 2 if (x * 3 + row * 5) % 7 else 3
            c.put(x, y, pal[t])
def coping(c, pal, top, x0=8, x1=24): c.rect(x0, top, x1 - x0, 5, pal[1]); c.rect(x0, top, x1 - x0, 1, pal[0]); c.rect(x0, top + 5, x1 - x0, 1, pal[4]); c.rect(x0 + 7, top, 1, 5, pal[3])
def wall(c, along, v):
    p = CRYPT
    if along:
        bricks(c, 10, 22, 42, 62, p); c.rect(10, 42, 1, 20, p[1]); c.rect(21, 42, 1, 20, p[4])
        c.rect(9, 25, 14, 17, p[1]); c.rect(9, 25, 1, 17, p[0]); c.rect(21, 25, 2, 17, p[2]); c.rect(9, 41, 14, 1, p[4]); c.rect(9, 33 if v else 29, 14, 1, p[3]); c.rect(9, 34 if v else 30, 12, 1, p[0])
    else: bricks(c, 8, 24, 40, 62, p); coping(c, p, 36); c.rect(8, 61, 16, 1, p[4])
    if v:
        for i in range(12): x, y = 9 + c.R.randint(0, 13), 38 + int(i * 1.8); c.rect(x, y, 2, 2, MOSS[c.R.choice((1, 2, 3))]); c.put(x, y, MOSS[1])
for v in range(3): FRAMES.append((f'wallA{v}', (lambda c, v=v: wall(c, False, v % 3 == 1)), True, 200 + v))
for v in range(2): FRAMES.append((f'wallV{v}', (lambda c, v=v: wall(c, True, v)), True, 210 + v))

# the chapel's walls, broken at heights of their own
def ruin(c, along, tall, window=False):
    p, top = PALE, 61 - tall
    x0, x1 = (9, 23) if along else (8, 24)
    deep = 16 if along else 5
    bricks(c, x0, x1, top, 62, p)
    if along: c.rect(x0, top, 1, tall, p[1]); c.rect(x1 - 1, top, 1, tall, p[4])
    jag = 0
    for x in range(x0, x1):   # its broken top: rubble, lit
        if (x - x0) % 3 == 0: jag = c.R.randint(0, 3)
        for y in range(top - deep - jag, top + 1): c.put(x, y, p[1 if (x * 5 + y * 3) % 7 > 1 else 2 if (x + y) % 3 else 3])
        c.put(x, top - deep - jag, p[0]); c.put(x, top + 1, p[4])
    if window:   # a pointed window, its glass long gone
        m = {q for q in box(11, top + 7, 9, tall - 17) if q[1] >= top + 12 or abs(q[0] - 15) <= (q[1] - top - 7) * 0.9}
        for q in m: c.put(*q, hexc('#1b1c26'))
        for (x, y) in m:
            if (x - 1, y) not in m: c.put(x - 1, y, p[0])
            if (x + 1, y) not in m: c.put(x + 1, y, p[3])
            if (x, y - 1) not in m: c.put(x, y - 1, p[0])
        c.rect(15, top + 8, 1, tall - 18, p[2]); c.rect(10, 61 - 10, 11, 2, p[0])
        c.put(12, top + 13, hexc('#5a86a8')); c.put(13, top + 14, hexc('#a85a6a')); c.put(18, top + 15, hexc('#c8a050'))   # a few panes
    for _ in range(3 if along else 5):
        x, y = c.R.randint(x0, x1 - 3), c.R.randint(top - deep, 56)
        for i in range(5): c.rect(x + (i * 2) % 3, y + i, 2, 1, MOSS[(i + x) % 3 + 1])
    c.rect(x0, 60, x1 - x0, 2, p[4])
for v, (tall, win) in enumerate(((15, 0), (21, 0), (25, 0), (30, 0), (38, 1), (42, 1))): FRAMES.append((f'ruinA{v}', (lambda c, a=tall, w=win: ruin(c, False, a, w)), True, 220 + v))
for v, tall in enumerate((14, 20, 26, 30)): FRAMES.append((f'ruinV{v}', (lambda c, a=tall: ruin(c, True, a)), True, 230 + v))
def pillar(c, tall):   # where the chapel's pillars stood
    c.block(box(6, 57, 20, 5), PALE, 1); c.block(box(8, 54, 16, 3), PALE, 1)
    m = {(x, y) for (x, y) in box(10, 54 - tall, 12, tall) if y > 54 - tall + (x * 7 % 5) + (3 if x > 17 else 0)}; c.solid(m, PALE, 0.05, round_=True)
    for x in (12, 15, 18):
        for y in range(54 - tall + 6, 54): c.put(x, y, PALE[3])
    c.solid(disc(26, 59, 3, 2.6), PALE); c.moss(5, 40, 61); tufts(c, 4, 28, 6)
for v, t in enumerate((10, 20, 28)): FRAMES.append((f'pillar{v}', (lambda c, t=t: pillar(c, t)), False, 240 + v))

# ---- the mausolea, a column of 16 px each: ends, middles, the centre under its gable (sealed, or the way down) ----
def crypt(c, part, door=None):
    p = CRYPT; bricks(c, 8, 24, 34, 58, p)
    c.rect(8, 58, 16, 2, p[1]); c.rect(8, 60, 16, 2, p[3])   # steps
    c.rect(8, 20, 16, 8, p[2])   # the roof's slates
    for y in range(20, 28):
        for x in range(8, 24):
            if y % 3 == 2: c.put(x, y, p[4])
            elif (x + (y // 3) * 3) % 6 == 0: c.put(x, y, p[3])
    c.rect(8, 19, 16, 1, p[0]); c.rect(8, 28, 16, 2, p[0]); c.rect(8, 30, 16, 3, p[2]); c.rect(8, 33, 16, 1, p[4])   # cornice
    for x in range(9, 24, 4): c.rect(x, 31, 2, 2, p[3])
    if part in 'LR':
        x = 9 if part == 'L' else 17
        c.solid(box(x, 34, 6, 24), PALE, 0.04, round_=True); c.rect(x - 1, 34, 8, 2, PALE[1]); c.rect(x - 1, 56, 8, 2, PALE[2]); c.solid(rows(x + 3, 12, [2, 4, 3, 5, 6, 6, 4, 6]), PALE, 0, round_=True)
        for q in [q for q in c.px if (q[0] < 8 + (part == 'L') or q[0] > 23 - (part == 'R'))]: del c.px[q]
    if part == 'M': c.solid(round_top(11, 38, 10, 17), [p[4], p[3], p[3], p[2], p[1]], 0.06, flat=True); c.solid(rows(16, 43, [3, 5, 5, 3, 2, 4]), PALE, 0); c.rect(12, 53, 8, 1, p[1])   # a niche with an urn
    if part == 'C':
        c.solid(poly([(7, 30), (15.5, 14), (25, 30)]) & box(8, 10, 16, 21), p, 0.08); c.solid(disc(15.5, 24, 3), [p[4], p[3], INK, INK, p[1]], 0); c.rect(15, 21, 1, 6, p[1]); c.rect(13, 24, 6, 1, p[1])
        c.solid(box(15, 3, 2, 11) | box(12, 6, 8, 2), PALE, 0)
        m = round_top(9, 35, 14, 25); c.solid(m, PALE, 0.04); inner = round_top(11, 37, 10, 23)
        if door is None:
            c.solid(inner, [p[4], p[3], p[3], p[2], p[2]], 0.1, flat=True); c.rect(13, 43, 6, 5, PALE[2]); words(c, 14, 44, 5, 2, p[4]); c.rect(15, 50, 2, 6, p[4]); c.rect(13, 52, 6, 1, p[4])
        else:
            for q in inner: c.put(*q, INK)
            if door == 'shut':
                for x in (12, 14, 17, 19): c.rect(x, 40, 1, 20, IRON[1]); c.put(x, 39, IRON[0])
                for y in (44, 53): c.rect(11, y, 10, 2, IRON[2])
                c.solid(box(14, 47, 4, 4), BRONZE, 0); c.put(16, 49, INK)
            else: c.rect(11, 41, 2, 19, IRON[1]); c.rect(13, 42, 1, 18, IRON[3]); [c.rect(14 - i, 57 - i * 3 + 2, 7 + 0 * i, 1, p[4]) for i in range(3)]
    c.moss(3, 18, 60)
for n, part, door in (('cryptL', 'L', None), ('cryptM', 'M', None), ('cryptC', 'C', None), ('cryptR', 'R', None), ('cryptDoor', 'C', 'shut'), ('cryptDoorOpen', 'C', 'open')):
    FRAMES.append((n, (lambda c, part=part, door=door: crypt(c, part, door)), True, 250))

# ---- the yews: close, dark, older than the wall ----
def yew(c, v):
    c.solid(rows(16, 54, [4, 4, 5, 5, 6, 7, 9]), ramp('#8a7060', '#6a5448', '#4e3e38', '#382c2a', '#241c1c'), 0.2, round_=True)
    tiers = 5; top = 6 + v * 2
    for k in range(tiers):   # boughs from the bottom up, each lapping the one below
        q = tiers - 1 - k; y = top + 8 + q * 8; w = 4.5 + q * 1.75 + (v + q) % 2
        blob = set()
        for i in range(5): blob |= disc(CX + (i - 2) * w * 0.42 + c.R.uniform(-1, 1), y + abs(i - 2) * 1.4 + c.R.uniform(-1, 1), w * 0.42 + 1, 5.6)
        blob = {q_ for q_ in blob if 1 <= q_[0] <= 30}
        c.solid(blob, [YEW[1], YEW[2], YEW[3], YEW[4], YEW[4]], 0.12)
        for (x, yy) in blob:
            if c.R.random() < 0.16 and x < CX + w * 0.4: c.put(x, yy, YEW[1]); c.put(x + 1, yy, YEW[1]); c.put(x, yy - 1, YEW[0] if x < CX else YEW[1])
    c.solid(rows(16, top - 3, [2, 3, 4, 6, 6, 8, 8]), [YEW[1], YEW[2], YEW[3], YEW[4], YEW[4]], 0.1)
    for _ in range(5): x, y = c.R.randint(7, 24), c.R.randint(24, 50); (x, y) in c.px and (c.put(x, y, hexc('#d0505a')), c.put(x, y + 1, hexc('#8a2e3a')))
for v in range(4): FRAMES.append((f'yew{v}', (lambda c, v=v: yew(c, v)), False, 260 + v))

# ---- the sheet ----
SNOW = [hexc('#f6fafc'), hexc('#d8e4ee'), hexc('#b0c4d4')]
DULL = {k: mix(k, hexc('#a8a288'), 0.6) for k in MOSS}
def winter(c, run):   # snow on what faces up, the moss gone dull
    o = Cell(W, H); o.px = {q: DULL.get(k, k) for q, k in c.px.items()}
    for x in range(W):
        ys = [y for y in range(H) if (x, y) in c.px and (x, y - 1) not in c.px]
        for n, y in enumerate(ys[:2]):
            if y > 56: continue
            wide = sum((x + d, y + e) in c.px for d in (-2, 2) for e in (0, 1)) >= 2
            o.px[(x, y)] = SNOW[0]
            if wide: o.px[(x, y + 1)] = SNOW[0 if (x * 7 + y) % 3 else 1]; o.px[(x, y + 2)] = SNOW[1 if (x * 5) % 4 else 2]
    if c.name.startswith('yew'):
        for q, k in c.px.items():
            if k == YEW[0] or (k == YEW[1] and (q[0] + q[1]) % 3 == 0): o.px[q] = SNOW[1]
    if c.name.startswith(('wallV', 'ruinV')):   # their tops lie flat
        for (x, y) in c.px:
            if y < 44 and (x * 3 + y * 5) % 11 and y < min(b for a, b in c.px if a == x) + 14: o.px[(x, y)] = SNOW[0 if (x + y) % 5 else 1]
    return o
def cells():
    out = []
    for name, fn, run, seed in FRAMES:
        c = Cell(W, H, seed); fn(c); c.name = name
        if run:
            c.px = {q: k for q, k in c.px.items() if 8 <= q[0] <= 23}
            above = {}
            for (x, y), k in list(c.px.items()):
                if (x, y - 1) not in c.px: above[(x, y - 1)] = mix(INK, k, 0.2)
                if name[-2:-1] == 'V' or name in ('cryptL', 'cryptR'):
                    for a in (x - 1, x + 1):
                        if (a, y) not in c.px and 8 <= a <= 23: above[(a, y)] = mix(INK, k, 0.2)
            c.px.update(above)
        else: c.outline(bottom=False)
        out.append(c)
    return out + [winter(c, r) for c, (_, _, r, _) in zip(out, FRAMES)]
NAMES = [f[0] for f in FRAMES]
if __name__ == '__main__':
    if '--names' in sys.argv: print(NAMES); sys.exit()
    img = sheet(cells(), len(FRAMES), W, H)
    if save_sheet(img, sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/graveyard.png'): pass
    if len(sys.argv) > 2:
        half = (len(FRAMES) + 2) // 3; from PIL import Image as I
        pv = I.new('RGBA', (half * W, H * 6), (0, 0, 0, 0))
        for r in range(3): pv.paste(img.crop((r * half * W, 0, (r + 1) * half * W, H * 2)), (0, r * H * 2))
        preview(pv, sys.argv[2], 3)
