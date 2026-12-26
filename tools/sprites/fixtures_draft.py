# 306: the mines' and catacombs' fixtures, shaded and outlined like the rocks they stand among. Frames of pieces.png
# (16 x 16, by tile character: data/tiles.js), laid over the code art's by tools/sprites/pieces.py. First drafts: once
# pieces.png has been painted by hand, it is kept (art/README.md).
#   python3 tools/sprites/pieces.py assets/sprites/pieces.png
# To see them enlarged: python3 tools/sprites/fixtures_draft.py preview.png
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from carve import Cell, hexc, mix, ramp, box, disc, poly, INK, STONE, SLATE, IRON, WOOD, GOLD, BRASS, BONE

ROCK = ramp('#b8b0a4', '#948b80', '#736b63', '#524c48', '#342f30')
BRICK = ramp('#c08468', '#a0634c', '#7e4a3c', '#5a342e', '#38201f')
VIOLET = ramp('#f0e0ff', '#c8a8f4', '#9a74d0', '#6c4ca0', '#432e6c')
AQUA = ramp('#f0ffff', '#a8f4f4', '#5cd0dc', '#349cb4', '#1f6480')
SKY = ramp('#f0fbff', '#a8dcfc', '#60aeec', '#3a7cc4', '#234c88')
INDIGO = ramp('#eef0ff', '#b0b8fc', '#7480ec', '#4c54bc', '#2e327c')
CURSED = ramp('#e07ac8', '#b0489c', '#84307a', '#5a1f58', '#36133a')
SILVER = ramp('#eceff4', '#c0c6d0', '#8e95a2', '#626874', '#3e424c')
SANDSTONE = ramp('#ecd49c', '#cdb078', '#a88c58', '#7c6540', '#51412c')
CARPET = ramp('#c04a54', '#96323e', '#74242f', '#541a26', '#36101a')
ICE = ramp('#ffffff', '#d8f2fc', '#a4d8f0', '#6cacd4', '#40749c')
F0, F1, F2, F3 = (hexc(c) for c in ('#fff6c0', '#ffd25a', '#f28a2a', '#b8401c'))   # fire, from its heart out
SHADOW = (0, 0, 0, 90)

class Fixture(Cell):
    def __init__(s): super().__init__(16, 16, 306)
    def stamp(s, x, y, rows, pal, more={}):
        for j, row in enumerate(rows.strip('\n').split('\n')):
            for i, k in enumerate(row):
                if k not in '. ': s.put(x + i, y + j, pal[int(k)] if k.isdigit() else more[k])
        return s
    def done(s, x0=None, x1=None, y=15, bottom=True):
        """outlined, on a shadow from x0 to x1 (none for what hangs on a wall or lies in the floor)"""
        s.outline(bottom=bottom, keep=0.5)
        if x0 is not None:
            for x in range(x0, x1 + 1):
                if (x, y) not in s.px: s.px[(x, y)] = SHADOW
        return s

FIRE = {'a': F0, 'b': F1, 'c': F2, 'd': F3}

def crystal(s, x, base, w, h, pal):
    """a six-sided point standing on base: a lit face, a middle one and a dark one"""
    cut, m = max(2, w // 2), {}
    for j in range(h):
        n = w if j >= cut else max(1, round(w * (j + 0.6) / cut)); a = x + (w - n) // 2
        for i in range(n): m[(a + i, base - h + 1 + j)] = i / max(1, n - 1)
    for (i, j), k in m.items(): s.put(i, j, pal[1] if k < 0.34 else pal[2] if k < 0.7 else pal[3])
    for j in range(cut, h - 1): s.put(x, base - h + 1 + j, pal[0] if j < h * 0.6 else pal[1])
    s.put(x + w // 2, base - h + 1 + cut, pal[0]); s.put(x + w - 1, base, pal[4])

def footing(s, cx, base, w):
    """the broken rock a crystal grows from"""
    for i in range(w):
        x = cx - w // 2 + i; s.put(x, base, ROCK[2 if i < w * 0.6 else 3]); s.put(x, base + 1, ROCK[3 if i < w * 0.6 else 4])
        if i % 3 == 1: s.put(x, base - 1, ROCK[1])

def pillar():
    s = Fixture(); crystal(s, 1, 13, 4, 7, VIOLET); crystal(s, 11, 13, 4, 9, VIOLET); crystal(s, 5, 13, 6, 14, VIOLET); footing(s, 8, 13, 14); return s.done(0, 15)
def song(n):
    """three notes, three heights: the shorter the higher drawn, as they always were; a ring round each says it sings"""
    s = Fixture(); w, h, pal = ((4, 7, AQUA), (6, 10, SKY), (7, 13, INDIGO))[n]; crystal(s, 7 - w // 2, 13, w, h, pal); footing(s, 7, 13, w + 4); s.done(1, 13)
    for x, y in ((13, 3), (12, 2), (14, 2), (13, 1)): s.put(x, y + (2 - n) * 2, pal[0])   # a glint, where the sound comes from
    return s
def seal():
    s = Fixture(); s.rect(0, 14, 16, 2, ROCK[3]); s.rect(0, 0, 16, 1, ROCK[4])
    for x, w, h in ((0, 3, 13), (3, 4, 15), (7, 3, 12), (10, 4, 14), (14, 3, 13)): crystal(s, x, 14, w, h, VIOLET)
    for x in range(16):
        for y in range(1, 4):
            if (x, y) not in s.px: s.put(x, y, VIOLET[4])
    return s

def smelter():
    s = Fixture(); s.solid(box(1, 5, 13, 9) | box(2, 4, 11, 1), BRICK, grain=0)
    for y in (6, 9, 12):
        for x in range(1, 14): s.put(x, y, BRICK[3])
        for x in range(2 + (y // 3 % 2) * 2, 14, 4): s.put(x, y - 1, BRICK[3]); s.put(x, y - 2, BRICK[3])
    s.solid(box(9, 0, 4, 5), BRICK, grain=0); s.rect(8, 0, 6, 1, ROCK[1]); s.rect(9, 1, 4, 1, BRICK[4])   # its chimney
    s.rect(1, 4, 8, 1, ROCK[1]); s.rect(1, 13, 13, 1, ROCK[2])
    s.stamp(3, 7, '''
.44444.
4cdddc4
4cbbbc4
4babab4
4baaab4
1111111''', IRON, FIRE)
    return s.done(1, 15, 14)

def anvil():
    s = Fixture(); s.stamp(1, 5, '''
..0011111111..
12211111111223
.3322222222233
...33222223...
.....22333....
.....22333....
....2223333...
...111122233..
...233333344..''', SILVER)
    s.stamp(4, 1, '''
..1110..
.110223.
.1022233
33222334''', VIOLET)   # a geode on it, split
    s.stamp(6, 2, 'ab\nbc', IRON, {'a': VIOLET[0], 'b': AQUA[1], 'c': AQUA[2]}); return s.done(2, 14, 14)

def chest():
    s = Fixture(); s.solid(box(1, 8, 13, 6), CURSED, grain=0); s.solid(box(1, 4, 13, 4) | box(2, 3, 11, 1), CURSED, grain=0)
    s.rect(1, 7, 13, 1, CURSED[4]); s.rect(2, 3, 11, 1, CURSED[0])
    for x in (3, 10): s.rect(x, 3, 2, 11, SILVER[2]); s.rect(x, 3, 1, 11, SILVER[1]); s.put(x + 1, 13, SILVER[3])
    s.rect(1, 13, 13, 1, CURSED[4])
    s.stamp(5, 5, '.000.\n01110\n04140\n01110\n.141.', BONE); return s.done(1, 15, 14)   # its lock is a skull

def hatch():
    s = Fixture(); s.solid(box(1, 2, 14, 12), WOOD, grain=0, flat=True)
    for x in (4, 7, 10): s.rect(x, 3, 1, 10, WOOD[4]); s.rect(x + 1, 3, 1, 10, WOOD[1])
    for y in (3, 11): s.rect(1, y, 14, 2, IRON[2]); s.rect(1, y, 14, 1, IRON[1]); [s.put(x, y, IRON[0]) for x in (2, 6, 9, 13)]
    s.stamp(6, 6, '0111\n1442\n1442\n2223', GOLD); return s.done()

def lamp():
    """the lost miner's lantern, at his feet"""
    s = Fixture(); s.stamp(11, 8, '.11.\n1..2\n2222\nabb3\nbab3\nabb3\n3333', IRON, FIRE); return s.done(11, 15, 15)

def tablet():
    s = Fixture(); m = box(3, 3, 10, 11) | box(4, 2, 8, 1) | box(5, 1, 6, 1); s.block(m, STONE, 1, grain=0.05); s.rect(2, 13, 12, 1, STONE[2]); s.rect(2, 14, 12, 1, STONE[4])
    for x, h in ((5, 2), (7, 4), (9, 6)):   # three notes, low to high
        s.rect(x, 10 - h, 2, h, STONE[4]); s.rect(x, 10 - h, 1, h, VIOLET[3]); s.rect(x, 10, 2, 1, STONE[0])
    s.crack(12, 3, 3, STONE[4]); return s.done(2, 14)

def peg(ice):
    s = Fixture(); s.rect(6, 1, 3, 13, WOOD[2]); s.rect(6, 1, 1, 13, WOOD[0]); s.rect(8, 1, 1, 13, WOOD[3]); s.rect(5, 0, 5, 1, WOOD[1])
    s.solid(box(2, 3, 11, 2), WOOD, grain=0); s.rect(6, 3, 3, 2, IRON[2]); s.put(6, 3, IRON[0])
    if ice:
        for x, h in ((2, 7), (9, 8)):
            for j in range(h):
                w = 4 if j < h * 0.55 else 3 if j < h * 0.75 else 2 if j < h - 1 else 1
                for i in range(w): s.put(x + i + (4 - w) // 2, 5 + j, ICE[0] if i == 0 and j < 5 else ICE[1] if i < w / 2 else ICE[2] if i < w - 1 else ICE[3])
    else:
        for x in (3, 11): s.rect(x, 5, 1, 2, IRON[1]); s.put(x, 7, IRON[2])
    s.rect(4, 13, 7, 1, ROCK[1]); s.rect(4, 14, 7, 1, ROCK[3]); return s.done(3, 12)

def grate():
    s = Fixture(); s.rect(0, 1, 15, 14, IRON[2]); s.rect(2, 3, 11, 10, hexc('#2a0e10'))
    for x, y in box(2, 6, 11, 7): s.put(x, y, mix(hexc('#2a0e10'), F3, (y - 5) / 9))
    s.rect(0, 1, 15, 1, IRON[0]); s.rect(0, 1, 1, 14, IRON[1]); s.rect(14, 2, 1, 13, IRON[3]); s.rect(0, 14, 15, 1, IRON[3])
    for x in (3, 6, 9, 12): s.rect(x, 3, 1, 10, IRON[1]); s.rect(x + 1, 3, 1, 10, IRON[3])
    s.rect(2, 7, 11, 1, IRON[2])
    for x, y in ((1, 2), (13, 2), (1, 13), (13, 13)): s.put(x, y, SILVER[0])
    return s.done()

def fumarole():
    s = Fixture()
    for j, (a, b) in enumerate(((5, 10), (4, 11), (3, 12), (3, 12), (2, 13), (2, 13), (1, 14), (1, 14))):
        for x in range(a, b + 1): s.put(x, 6 + j, SLATE[1] if x < a + 2 else SLATE[4] if x > b - 2 else SLATE[2] if (x * 5 + j * 3) % 7 else SLATE[3])
    s.rect(5, 6, 6, 1, SLATE[0]); s.rect(6, 7, 4, 2, hexc('#1c0c10')); s.stamp(6, 8, 'cbbc\n.cc.\n.d..\n.dc.\n..d.', IRON, FIRE)
    s.outline(keep=0.4)
    for x, y, a in ((7, 4, 150), (8, 4, 150), (6, 3, 110), (7, 3, 120), (8, 2, 90), (9, 2, 90), (9, 1, 60), (8, 0, 40)): s.put(x, y, (206, 200, 198, a))   # its breath
    for x in range(1, 15): s.px.setdefault((x, 14), SHADOW)
    return s

def lever(down, pal, grip):
    """a plate on the wall, a slot in it, the arm up or down"""
    s = Fixture(); s.solid(box(3, 5, 9, 9), pal, grain=0); s.rect(6, 6, 3, 7, INK); s.rect(8, 6, 1, 7, pal[4])
    for x, y in ((4, 6), (10, 6), (4, 12), (10, 12)): s.put(x, y, pal[0]); s.put(x, y + 1, pal[4]) if y < 12 else None
    s.solid(disc(7, 9, 1.6), SILVER, grain=0)
    a = 10 if down else 2; s.rect(6, a, 2, 6 if not down else 4, SILVER[1]); s.rect(7, a, 1, 6 if not down else 4, SILVER[3])
    k = 13 if down else 0; s.solid(box(5, k, 5, 3), grip, grain=0); return s.done()

def gate(up):
    s = Fixture()
    if up:   # drawn up into the wall: its points show
        s.rect(0, 0, 16, 2, IRON[2]); s.rect(0, 0, 16, 1, IRON[1])
        for x in (1, 5, 9, 13): s.rect(x, 2, 2, 2, IRON[1]); s.rect(x + 1, 2, 1, 2, IRON[3]); s.put(x, 4, IRON[2]); s.put(x + 1, 2, IRON[3])
        s.outline(sides=False, keep=0.4); return s
    for x in (1, 5, 9, 13): s.rect(x, 0, 2, 14, IRON[1]); s.rect(x + 1, 0, 1, 14, IRON[3]); s.rect(x, 0, 1, 2, IRON[0]); s.put(x, 14, IRON[2])
    for y in (3, 10):
        s.rect(0, y, 16, 2, IRON[2]); s.rect(0, y, 16, 1, IRON[0] if y == 3 else IRON[1])
        for x in (1, 5, 9, 13): s.put(x, y, SILVER[1]); s.put(x + 1, y + 1, IRON[4])
    s.outline(sides=False, keep=0.4)
    for x in range(16): s.px[(x, 15)] = SHADOW
    return s

def sconce(lit):
    s = Fixture(); s.stamp(4, 8, '01111112\n.122223.\n..1223..\n...12...\n..1223..\n...33...', IRON)
    s.rect(6, 7, 4, 1, F2 if lit else SOOT); s.rect(7, 7, 2, 1, F1 if lit else IRON[3]); return s.done()
SOOT = hexc('#1c1618')

def brazier(lit):
    s = Fixture(); s.stamp(1, 7, '''
00111111111112
.122222222223.
..1222222223..
...12222233...
.....1223.....
.....1223.....
...11.12.23...
..11..12..23..''', IRON)
    for x in range(2, 14): s.put(x, 6, (F2 if x % 3 else F1) if lit else (SOOT if x % 3 else IRON[3]))
    for x in range(4, 12): s.put(x, 5, (F1 if x % 2 else F2) if lit else SOOT if 5 < x < 11 else ROCK[3])
    return s.done(1, 14)

def plaque():
    s = Fixture(); s.solid(box(1, 3, 13, 10), WOOD, grain=0); s.solid(box(2, 4, 11, 8), BRASS, grain=0, flat=True)
    for y, a, b in ((6, 4, 10), (8, 4, 11), (10, 4, 8)): s.rect(a, y, b - a, 1, BRASS[4])
    for x, y in ((2, 4), (12, 4), (2, 11), (12, 11)): s.put(x, y, BRASS[0])
    return s.done()

def plate():
    """a spike plate, its spikes down: a slab of iron with the holes they come out of (render/catacombs.js drawSpikes)"""
    s = Fixture(); s.solid(box(0, 1, 16, 14), ROCK, grain=0.04, flat=True); s.rect(1, 2, 14, 1, ROCK[1])
    for j in range(2):
        for i in range(4): x, y = 2 + i * 4, 7 + j * 6; s.rect(x - 1, y - 1, 4, 2, ROCK[4]); s.rect(x, y - 1, 2, 2, INK); s.put(x, y, SILVER[2]); s.rect(x - 1, y + 1, 4, 1, ROCK[1])
    s.rect(0, 15, 16, 1, ROCK[4]); return s

def rune(lit):
    s = Fixture(); a, b, c = (AQUA[0], AQUA[1], AQUA[3]) if lit else (SLATE[4], SLATE[4], SLATE[4])
    s.solid(disc(7.5, 7.5, 7), SLATE, grain=0.06, flat=True)
    for x, y in disc(7.5, 7.5, 5.8) - disc(7.5, 7.5, 4.8): s.put(x, y, c if lit else SLATE[4])
    s.stamp(4, 4, '...11...\n..1001..\n.1.11.1.\n10.11.01\n10.11.01\n.1.11.1.\n...11...\n...11...', [a, b, c, c, c]); return s

def cracked(floor):
    """over a wall, or a floor: a break in it, dark, its far edge catching the light"""
    s = Fixture(); run = [(3, 2), (4, 3), (5, 4), (5, 5), (6, 6), (7, 7), (7, 8), (8, 9), (9, 10), (9, 11), (10, 12), (11, 13)] if floor else [(8, 0), (8, 1), (7, 2), (7, 3), (6, 4), (7, 5), (8, 6), (8, 7), (7, 8), (6, 9), (6, 10), (7, 11), (8, 12), (8, 13), (7, 14)]
    side = [(8, 6), (9, 5), (10, 5), (11, 4), (12, 3), (6, 8), (5, 9), (4, 10), (3, 10), (10, 11), (12, 10)] if floor else [(9, 5), (10, 4), (11, 4), (12, 3), (5, 5), (4, 6), (3, 6), (9, 8), (10, 9), (11, 9), (12, 10), (5, 11), (4, 12), (3, 12)]
    for x, y in run + side:
        s.put(x + 1, y + (1 if floor else 0), (*ROCK[1], 150))
    for x, y in run: s.put(x, y, INK); s.put(x + 1, y, INK) if y % 4 and not floor else None
    for x, y in side: s.put(x, y, SOOT)
    for x, y in ((2, 14), (12, 14), (13, 13)) if not floor else ((13, 6), (2, 6), (5, 13)): s.put(x, y, ROCK[1]); s.put(x + 1, y, ROCK[3])   # what has come off
    return s

def fire():
    s = Fixture()
    s.stamp(2, 1, '''
.....b......
.....bb.....
....bab.b...
..b.baabb...
..bbaaab.c..
..cbaaabbc..
.ccbaaabcc..
.dcbbaabcd..''', IRON, FIRE)
    s.line(2, 11, 12, 8, WOOD[2], 2); s.line(3, 8, 12, 11, WOOD[1], 2); s.put(12, 11, WOOD[0]); s.put(2, 11, BONE[2])
    for x in range(5, 10): s.put(x, 9, F1 if x % 2 else F2)
    for i, (x, y) in enumerate(((0, 11), (3, 12), (7, 12), (10, 12), (13, 11))): s.part(box(x, y, 3, 2), ROCK, grain=0)
    return s.done(0, 15, 14)

def carpet():
    """the nave's runner, two tiles wide or more: a weave that meets itself on every side"""
    s = Fixture()
    for x, y in box(0, 0, 16, 16):
        d = min(abs(x - 7.5) + abs(y - 7.5), 16 - abs(x - 7.5) - abs(y - 7.5))   # diamonds, at its middle and its corners
        s.put(x, y, GOLD[3] if d == 8 and x % 2 else CARPET[3] if d == 7 else CARPET[1] if d <= 2 else CARPET[2] if (x + y) % 2 else mix(CARPET[2], CARPET[3], 0.5))
    return s

# The grave pieces that go with dusk.py's coffin and sarcophagus: the same wood and the same pale stone.
COFFIN = ramp('#d3a26e', '#a87743', '#7c5333', '#5a3a22', '#382211')
TOMBSTONE = ramp('#d2cbc2', '#aca59e', '#87807b', '#625c58', '#3a3533')
PIT = hexc('#0e0a0a')

def burst():
    """dusk.py's coffin where it lay, its boards round a dark inside; the lid in two, one half against its side"""
    s = Fixture(); spans = [(6, 9), (5, 10), (4, 11), (3, 12), (3, 12), (3, 12), (4, 11), (4, 11), (4, 11), (5, 10), (5, 10), (5, 10), (5, 10), (5, 10), (6, 9)]
    for j, (a, b) in enumerate(spans):
        for x in range(a, b + 1):
            edge = x == a or x == b or j in (0, 14)
            s.put(x, 1 + j, (COFFIN[0] if x == a or j == 0 else COFFIN[2]) if edge else COFFIN[3] if x == a + 1 or j == 1 else PIT)
    s.stamp(6, 11, '110\n.01\n10.', [mix(c, PIT, 0.35) for c in BONE])   # what is left of the lining
    s.part({(x, y) for y in range(7, 15) for x in range(10 + (y > 9), 15 - (y > 12))}, COFFIN, grain=0)
    s.stamp(12, 9, '4.\n44\n4.\n4.', COFFIN)
    s.outline(ink=COFFIN[4], keep=0.3)
    for x, y, k in ((1, 3, 1), (2, 2, 0), (1, 9, 2), (0, 10, 1), (2, 13, 1), (1, 13, 2), (13, 4, 1), (14, 3, 0)): s.put(x, y, COFFIN[k])   # splinters
    for x in range(3, 15): s.px.setdefault((x, 15), SHADOW)
    return s

def bier(empty):
    """a slab on a panelled block; on it, until it is taken, a piece of the old key on a cloth"""
    s = Fixture(); s.solid(box(1, 8, 14, 6), TOMBSTONE, grain=0, flat=True)
    for x in (2, 6, 10): s.rect(x, 9, 4, 4, TOMBSTONE[3]); s.rect(x + 1, 10, 3, 3, TOMBSTONE[2]); s.rect(x, 9, 1, 4, TOMBSTONE[4])
    s.rect(0, 4, 16, 3, TOMBSTONE[1]); s.rect(0, 4, 16, 1, TOMBSTONE[0]); s.rect(0, 7, 16, 1, TOMBSTONE[3]); s.rect(1, 8, 14, 1, TOMBSTONE[4]); s.rect(1, 14, 14, 1, TOMBSTONE[3])
    for x, y in ((2, 5), (12, 6), (13, 5)): s.put(x, y, TOMBSTONE[2])
    s.rect(4, 4, 7, 4, CARPET[2]); s.rect(4, 4, 7, 1, CARPET[1]); s.rect(4, 7, 7, 1, CARPET[3]); [s.put(x, 8, GOLD[2]) for x in range(4, 11, 2)]
    if not empty: s.stamp(5, 2, '.111.\n12233\n.334.', ramp('#e8f4c8', '#8fb088', '#648a68', '#44644c', '#2c4434')); s.put(9, 2, hexc('#fff3c4'))
    s.outline(keep=0.4)
    for x in range(16): s.px.setdefault((x, 15), SHADOW)
    return s

def grave_lamp(lit):
    """an iron cage on a stone foot; the flame in it, y 3 to 11, moves (render/catacombs.js drawFlame)"""
    s = Fixture(); s.rect(5, 3, 6, 9, hexc('#5a3a14') if lit else SOOT)
    if lit: s.stamp(6, 4, '.b..\n.bb.\ncabc\ncaac\ncaac\n.cc.', IRON, FIRE)
    else: s.rect(7, 9, 2, 2, BONE[2]); s.put(7, 8, INK)   # a candle end
    s.rect(4, 3, 1, 9, IRON[1]); s.rect(11, 3, 1, 9, IRON[3]); s.rect(7, 3, 1, 1, IRON[2])
    s.stamp(3, 0, '...1223...\n..122233..\n0111112223', IRON); s.solid(box(3, 12, 10, 3), TOMBSTONE, grain=0, flat=True); s.rect(4, 12, 8, 1, TOMBSTONE[0])
    return s.done(3, 13)

def tomb(opened):
    """a tomb's door in the wall of a mine: a slab with a mark cut in it, or the dark behind and the slab rolled aside"""
    s = Fixture()
    if opened:
        s.rect(1, 0, 11, 15, PIT); s.rect(1, 0, 11, 1, SANDSTONE[3]); s.rect(1, 1, 1, 14, SANDSTONE[4]); s.rect(2, 1, 9, 1, SANDSTONE[4])
        for y in (11, 13): s.rect(2, y, 9, 1, mix(PIT, SANDSTONE[4], 0.5))   # steps going down
        s.solid(box(11, 1, 4, 14), SANDSTONE, grain=0.05, flat=True); s.rect(11, 1, 1, 14, SANDSTONE[4])
        for y in (5, 6, 7): s.put(13, y, SANDSTONE[4])
        return s.done()
    s.solid(box(1, 1, 14, 14), SANDSTONE, grain=0.05, flat=True); s.rect(3, 3, 10, 10, SANDSTONE[3]); s.rect(4, 4, 9, 9, SANDSTONE[2]); s.rect(12, 4, 1, 8, SANDSTONE[1]); s.rect(4, 12, 9, 1, SANDSTONE[1])
    for m, c in ((1, SANDSTONE[0]), (0, SANDSTONE[4])): s.rect(7 + m, 5 + m, 2, 6, c); s.rect(5 + m, 7 + m, 6, 1, c); s.rect(6 + m, 10 + m, 4, 1, c)
    s.crack(13, 2, 3, SANDSTONE[4]); return s.done()

def niche():
    """the loose one: an empty niche, a line of dark all round its back slab, damp coming under it (render/crypts.js)"""
    wall = [hexc(c) for c in ('#b3a88f', '#857b68', '#5a5245', '#3e3830', '#29251f')]
    s = Fixture(); s.rect(0, 0, 16, 16, wall[1]); s.rect(0, 0, 16, 1, wall[0]); s.rect(15, 1, 1, 15, wall[2]); s.rect(1, 1, 13, 1, wall[2]); s.rect(2, 2, 12, 13, PIT)
    s.solid(box(3, 3, 10, 11), wall[1:] + [PIT], grain=0.05, flat=True); s.rect(2, 15, 12, 1, wall[0])
    s.rect(7, 5, 2, 6, PIT); s.rect(5, 7, 6, 1, PIT); s.rect(8, 11, 1, 1, wall[2])
    for x in range(1, 11): s.put(x, 15 if x > 4 else 14, hexc('#7f9a98') if x % 3 else hexc('#b4ccca'))
    return s

FIXTURES = {
    'ǩ': lambda: cracked(False), 'ȵ': fire, 'ɧ': smelter, 'ʉ': pillar, 'ʏ': lambda: song(0), 'ʐ': lambda: song(1), 'ʒ': lambda: song(2), 'ʑ': seal,
    'ʎ': anvil, 'ʓ': hatch, 'ʔ': chest, 'ɩ': lambda: rune(False), 'ɪ': lambda: rune(True), 'ɬ': lambda: cracked(True), 'ɫ': lamp, 'ʙ': tablet,
    'ʄ': lambda: peg(True), 'ɦ': lambda: peg(False), 'Ɋ': grate, 'Ɍ': fumarole,
    'ȿ': lambda: lever(False, SANDSTONE, GOLD), 'ɀ': lambda: lever(True, SANDSTONE, GOLD), 'ʭ': lambda: lever(False, ROCK, CARPET), 'ʮ': lambda: lever(True, ROCK, CARPET),
    'ʩ': lambda: gate(False), 'ʪ': lambda: gate(True), 'ʫ': lambda: sconce(False), 'ʬ': lambda: sconce(True), 'ʯ': plaque, 'ʰ': plate,
    'ʳ': lambda: brazier(False), 'ʴ': lambda: brazier(True), 'ᚠ': carpet,
    'Ʉ': lambda: tomb(False), 'Ʌ': lambda: tomb(True), 'ʵ': lambda: bier(False), 'ʶ': lambda: bier(True), 'ᛖ': burst, 'ᚢ': lambda: grave_lamp(False), 'ᛈ': lambda: grave_lamp(True), 'ᛋ': niche,
}
def pixels(name):
    """a fixture's pixels, {(x, y): (r, g, b, a)}, or None if pieces.png takes it from the code art"""
    return {q: (*c, 255) if len(c) == 3 else c for q, c in FIXTURES[name]().px.items()} if name in FIXTURES else None

if __name__ == '__main__':
    from PIL import Image
    z, n = 7, 9; o = Image.new('RGBA', (n * 18 * z, -(-len(FIXTURES) // n) * 18 * z), (66, 60, 60, 255))
    for i, k in enumerate(FIXTURES):
        im = Image.new('RGBA', (16, 16))
        for q, c in pixels(k).items(): im.putpixel(q, c)
        o.alpha_composite(im.resize((16 * z, 16 * z), 0), (i % n * 18 * z, i // n * 18 * z))
    o.save(sys.argv[1])
