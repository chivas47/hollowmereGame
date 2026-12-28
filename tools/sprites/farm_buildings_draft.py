# 347: first drafts of what you build on the farm, and 349 the boathouse on the mere: art/buildings/<building>.png, four frames (summer, winter, what is lit at
# night, marks), as art/README.md "Buildings" says. Painted by hand after: a picture painted since is kept.
#   python3 tools/sprites/farm_buildings_draft.py [barn coop ...] [--overwrite-painted]     then build_art.py
#
# Drawn with the shops' brushes (shopfronts_draft.py). (0, 0) is the corner of the building's first tile and y 31 its foot.
# They stand as tall as the neighbours' homes; nothing goes above y -15: on
# row 1 that is the top of the farm, and a picture that covers the whole tile row behind it (coveredTiles in
# render/buildings.js) takes away the floor you laid there.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from artsrc import save_sheet
from carve import hexc, mix, ramp, box, disc, poly, INK, STONE, SLATE, IRON, WOOD, GOLD
from shopfronts_draft import (Front, LEFT, TOP, H, SNOW, CREAM, RED, BARN, WHITE, HONEY, PINE, ROCK, STRAW, SOOT, OAK, LEAF, ADOBE,
                              GLASS, LIT, WARM, TEAL, BRICK)

THATCH = ramp('#f0d488', '#d8b45c', '#b98e40', '#8c6830', '#5c421f')
FRAME = ramp('#ffffff', '#e2ebe8', '#b8c8c6', '#8399a0', '#4c6068')

class Farm(Front):
    def __init__(s, snow, wide): super().__init__(snow); s.wide = wide
    def image(s, layer):
        im = Image.new('RGBA', (s.wide * 16 + 32, H))
        for (x, y), c in layer.items():
            if 0 <= x + LEFT < im.width and 0 <= y + TOP < H: im.putpixel((x + LEFT, y + TOP), tuple(c) + (255,))
        return im
    def base(s, x0, x1, door, pal=STONE):
        """the stones a wall stands on, and the step before its door"""
        for x in range(x0, x1 + 1):
            if (x, 30) in s.px and door[0] <= x <= door[1]: continue
            s.put(x, 30, pal[1] if x % 5 else pal[3]); s.put(x, 31, pal[3] if x % 5 else pal[4])
        a, b = door; s.fill(box(a - 1, 30, b - a + 3, 1), STONE[1]); s.fill(box(a - 1, 31, b - a + 3, 1), STONE[2])
        s.put(a - 1, 31, STONE[3]); s.put(b + 1, 31, STONE[3])
    def leaf(s, x, y, w, h, pal, brace, cross=True):
        """one leaf of a big door: boards on end in a frame, braced corner to corner"""
        s.planks(box(x, y, w, h), pal, 3, x)
        for k in range(h * 2):
            i = round(k / (h * 2 - 1) * (w - 1)); j = k // 2
            s.put(x + i, y + j, brace[1])
            if cross: s.put(x + w - 1 - i, y + j, brace[2])
        s.fill(box(x, y, w, 1) | box(x, y + h - 1, w, 1) | box(x, y, 1, h) | box(x + w - 1, y, 1, h), brace[1])
        s.fill(box(x, y + h - 1, w, 1) | box(x + w - 1, y + 1, 1, h - 1), brace[2])
    def small_door(s, x, y, w, h, pal, frame, light=None):
        """a door for a person, w wide with its frame; light: a small pane in it, and the colour it glows"""
        s.fill(box(x, y, w, h), frame[4]); s.planks(box(x + 1, y + 1, w - 2, h - 1), pal, 3, x + 1)
        for j in (y + 3, y + h - 4): s.fill(box(x + 1, j, w - 2, 1), pal[3])
        s.put(x + w - 3, y + h // 2 + 1, GOLD[0]); s.put(x + w - 3, y + h // 2 + 2, GOLD[2])
        if light:
            for q in box(x + 3, y + 4, w - 6, 3): s.px[q] = s.pane[q] = mix(light, INK, 0.15); s.lit[q] = light
    def gable(s, cx, top, slope, y1, pal, thick=4, deep=3):
        """the two edges of a roof seen from its gable end; returns them"""
        rim = {(round(cx + sg * ((y - top) * slope - d)), y) for y in range(top, y1 + 1) for sg in (-1, 1) for d in range(thick) if (y - top) * slope - d > -1}
        s.tiles(rim, pal, 4, 3); s.cap(rim, deep, False); return rim
    def bale(s, x, y):
        s.fill(box(x, y, 8, 5), STRAW[2]); s.fill(box(x, y, 8, 1), STRAW[0]); s.fill(box(x, y + 4, 8, 1), STRAW[3])
        for i in range(0, 8, 2): s.put(x + i, y + 2, STRAW[1])
        s.fill(box(x + 2, y, 1, 5) | box(x + 5, y, 1, 5), WOOD[2])
        if s.snow: s.ledge(x, y, 8)
    def lantern(s, x, y):
        """hung from an iron arm: x, y the top of its glass"""
        s.fill(box(x - 1, y - 2, 4, 1), IRON[3]); s.fill(box(x - 1, y - 1, 3, 5), IRON[4])
        for q in box(x, y, 1, 3) | box(x - 1, y, 3, 2): s.px[q] = s.pane[q] = hexc('#d8c48c'); s.lit[q] = LIT

# ---- The barn: long side to the yard, a roof of two slopes, the hayloft over doors a cow walks through ----
def barn(s):
    s.planks(box(2, 6, 60, 24), BARN, 4, 2)
    low, high = poly([(-3, 8), (7, -3), (56, -3), (66, 8)]), poly([(7, -3), (13, -10), (50, -10), (56, -3)])
    s.tiles(low, OAK, 5, 3); s.tiles(high, OAK, 5, 3)
    s.fill(box(7, -3, 50, 1), OAK[0]); s.fill(box(7, -2, 50, 1), OAK[4]); s.fill(box(13, -10, 38, 1), OAK[0]); s.fill(box(-3, 8, 70, 1), OAK[4])
    s.cap(low | high)
    if s.snow: s.ledge(7, -3, 50); s.ledge(-3, 8, 70)
    s.fill(box(28, -14, 8, 5), WHITE[1]); s.fill(box(35, -14, 1, 5), WHITE[3])   # the little tower that airs it
    for y in (-12, -10): s.fill(box(30, y, 4, 1), SOOT[2])
    lid = box(27, -15, 10, 1) | box(28, -14, 8, 1); s.fill(lid, OAK[3]); s.fill(box(27, -15, 10, 1), SNOW[0] if s.snow else OAK[1])
    front = {(x, y) for x, y in box(20, -8, 24, 15) if abs(x - 31.5) <= (y + 8) * 1.3 + 1}   # the loft
    s.planks(front, BARN, 4, 20)
    s.fill(box(25, -2, 14, 9), WHITE[1]); s.fill(box(26, -1, 12, 7), SOOT[3])
    for x in range(26, 38):
        for y in range(2 - (x * 5 % 7 > 3) - (28 < x < 35), 6): s.put(x, y, STRAW[(x * 3 + y * 5) % 7 // 2])
    s.glow(box(26, -1, 12, 7), 0.55)
    rim = {(round(31.5 + sg * ((y + 9) * 1.3 + 1 - d)), y) for y in range(-9, 2) for sg in (-1, 1) for d in range(3) if (y + 9) * 1.3 + 1 - d > -1}
    s.fill(rim, WHITE[2]); s.fill({q for q in rim if (q[0], q[1] - 1) not in rim}, WHITE[0]); s.cap(rim, 2, False)
    s.fill(box(31, -5, 2, 2), WOOD[3]); s.put(32, -3, IRON[1])
    for x in (2, 60): s.fill(box(x, 9, 2, 21), WHITE[1]); s.fill(box(x + 1, 9, 1, 21), WHITE[3])
    s.shade(2, 61, 9, 3)
    s.fill(box(18, 11, 28, 1), WHITE[0]); s.fill(box(18, 12, 28, 18), WHITE[2])   # the doors, on their rail
    s.leaf(20, 13, 12, 17, BARN, WHITE); s.leaf(32, 13, 12, 17, BARN, WHITE)
    s.put(30, 22, IRON[0]); s.put(33, 22, IRON[0]); s.put(30, 23, IRON[2]); s.put(33, 23, IRON[2])
    s.window(7, 15, 7, 7, WHITE, bars=(3,), cross=3); s.window(50, 15, 7, 7, WHITE, bars=(3,), cross=3)
    s.base(2, 61, (19, 44)); s.bale(3, 26); s.bale(9, 27)
    s.stamp(53, 24, '.ii.\n.II.\niiII\n0iiI\n0iiI\niiiI\niiiI\nIIII', IRON)

# ---- The coop: small and warm, a hatch and a ramp for the hens, one of them in iron on the roof ----
def coop(s):
    s.planks(box(3, 8, 42, 22), BARN, 4, 3)
    roof = poly([(-1, 11), (8, -7), (39, -7), (48, 11)]); s.tiles(roof, WOOD, 4, 3)
    s.fill(box(8, -7, 32, 1), WOOD[0]); s.fill(box(-1, 11, 50, 1), WOOD[4]); s.cap(roof)
    if s.snow: s.ledge(-1, 11, 50)
    s.stamp(20, -14, '''
......r..
I....IIIy
II..IIIr.
IIIIIII..
.IIIII...
...I.....
.IIIIIII.
...I.....
...I.....''', IRON)
    for x in (3, 43): s.fill(box(x, 12, 2, 18), WHITE[1]); s.fill(box(x + 1, 12, 1, 18), WHITE[3])
    s.shade(3, 44, 12, 2)
    s.fill(box(18, 14, 12, 16), WHITE[1]); s.leaf(19, 15, 10, 15, BARN, WHITE); s.put(26, 22, GOLD[1])
    s.window(8, 16, 6, 5, WHITE, bars=(3,), cross=2); s.window(34, 15, 6, 4, WHITE, bars=(3,))
    s.fill(box(33, 22, 7, 8), WHITE[2]); s.fill(box(34, 23, 5, 7), SOOT[3])   # the hatch, a hen in it
    s.stamp(35, 24, '.r..\nyww.\n.www\n.wwW', WOOD)
    s.base(3, 44, (18, 29))
    for k in range(6): s.fill(box(33 + k, 27 + k // 2 + 1, 5, 1), WOOD[1 if k % 2 else 3])   # its ramp
    s.stamp(5, 25, '..w.w...\n.wWwWw..\ntttttttt\nTtTtTtTT\n.TTTTTT.', WOOD)   # a basket of eggs

# ---- The shed: gable to the yard, slate over boards, doors wide enough for a cart, the tools outside ----
def shed(s):
    front = {(x, y) for x, y in box(3, -12, 42, 42) if y >= 9 or abs(x - 23.5) <= (y + 12) * 1.18}
    s.planks(front, HONEY, 4, 3); s.gable(23.5, -14, 1.18, 9, SLATE, 5)
    s.fill(box(19, -4, 10, 9), WOOD[4]); s.window(20, -3, 8, 6, CREAM, bars=(3, 4), cross=3)
    s.fill(box(3, 9, 42, 1), HONEY[0]); s.fill(box(3, 10, 42, 1), HONEY[4])
    for x in (3, 43): s.fill(box(x, 11, 2, 19), HONEY[3]); s.fill(box(x, 11, 1, 19), HONEY[1])
    s.fill(box(12, 12, 24, 18), WOOD[4]); s.leaf(13, 13, 11, 17, HONEY, WOOD, False); s.leaf(24, 13, 11, 17, HONEY, WOOD, False)
    for y in (17, 25): s.fill(box(13, y, 4, 1) | box(31, y, 4, 1), IRON[2])
    s.put(22, 21, IRON[0]); s.put(25, 21, IRON[0]); s.put(22, 22, IRON[2]); s.put(25, 22, IRON[2])
    s.lantern(9, 14); s.base(3, 44, (12, 35))
    s.fill(box(39, 13, 1, 13), WOOD[1]); s.fill(box(38, 12, 3, 1), WOOD[3]); s.fill(box(38, 25, 3, 4), IRON[1]); s.fill(box(40, 25, 1, 4), IRON[3]); s.put(39, 29, IRON[2])   # a spade
    s.fill(box(3, 24, 8, 7), WOOD[2]); s.fill(box(3, 24, 8, 1), WOOD[0]); s.fill(box(3, 27, 8, 1) | box(3, 30, 8, 1), WOOD[4]); s.fill(box(10, 25, 1, 6), WOOD[3])
    if s.snow: s.ledge(3, 23, 8)

# ---- The stable: one stall under a steep gable, hay over it and a shoe over that ----
def stable(s):
    front = {(x, y) for x, y in box(1, -12, 30, 42) if y >= 6 or abs(x - 15.5) <= (y + 13) * 0.88}
    s.planks(front, WOOD, 4, 1); s.gable(15.5, -15, 0.88, 6, OAK, 4)
    s.stamp(13, -9, 'i....i\ni....i\nI....I\nII..II\n.IIII.', IRON)
    s.fill(box(9, -2, 14, 9), HONEY[1]); s.fill(box(10, -1, 12, 7), SOOT[3])
    for x in range(10, 22):
        for y in range(2 - (x * 5 % 7 > 3) - (12 < x < 19), 6): s.put(x, y, STRAW[(x * 3 + y * 5) % 7 // 2])
    s.glow(box(10, -1, 12, 7), 0.5)
    s.fill(box(1, 8, 30, 1), WOOD[0]); s.fill(box(1, 9, 30, 1), WOOD[4])
    s.fill(box(7, 11, 18, 19), HONEY[1]); s.fill(box(24, 12, 1, 18) | box(7, 12, 1, 0), HONEY[3]); s.fill(box(8, 12, 16, 18), SOOT[3])
    s.fill(box(8, 12, 16, 2), SOOT[4]); s.fill(box(10, 17, 12, 1), WOOD[2]); 
    for x in range(10, 22): s.put(x, 18, STRAW[x % 3]); s.put(x, 19, STRAW[1 + x % 2])
    s.glow(box(8, 12, 16, 9), 0.5)
    s.leaf(8, 21, 16, 9, HONEY, WOOD); s.put(21, 23, IRON[0])
    s.base(1, 30, (8, 23)); s.lantern(4, 13)
    s.stamp(26, 24, '.kk..\nk..k.\niiiiI\nibbBI\n.iII.\n.iII.', IRON) if not s.snow else s.stamp(26, 26, 'iiiiI\niwwwI\n.iII.\n.iII.', IRON)   # a bucket

# ---- The mill: a tower of pale stone narrowing to its cap. The sails are the game's (systems/lively.js) ----
def mill(s):
    half = lambda y: 8 + (y + 7) * 0.125
    tower = {(x, y) for x, y in box(1, -7, 30, 37) if abs(x - 15.5) <= half(y)}
    s.masonry(tower, CREAM, CREAM[3], 6, 4)
    for x, y in tower:
        k = (x - 15.5) / half(y)
        if k > 0.35: s.px[(x, y)] = mix(s.px[(x, y)], CREAM[4], (k - 0.35) * 0.75)
    cap = poly([(5, -6), (8, -12), (12, -15), (19, -15), (23, -12), (26, -6)]); s.tiles(cap, RED, 4, 3); s.fill(box(5, -6, 22, 1), RED[4]); s.cap(cap)
    s.shade(5, 26, -5, 2)
    s.window(13, 7, 5, 5, WOOD, bars=(2,), cross=2)
    s.fill(box(4, 15, 24, 1), WOOD[0]); s.fill(box(4, 16, 24, 1), WOOD[4])   # the stage the miller sets the sails from
    s.shade(4, 27, 17, 2)
    s.small_door(10, 18, 12, 12, WOOD, OAK, hexc('#ffd98a')); s.base(3, 28, (10, 21))
    for x, y in ((23, 25), (26, 26)): s.stamp(x, y, '.44.\n0112\n0113\n1123\n.33.', WHITE)   # flour
    s.marks[(16, -4)] = (255, 255, 0)

# ---- The helpers' hut: clay under a deep cap of thatch, the light in its door not quite a lamp's ----
def helperhut(s):
    s.masonry(box(4, 8, 24, 22), ADOBE, ADOBE[3], 6, 4)
    for x, y in box(4, 8, 24, 22):
        if x > 21: s.px[(x, y)] = mix(s.px[(x, y)], ADOBE[4], (x - 21) * 0.07)
    top = {(x, y) for x, y in box(-2, -12, 36, 26) if abs(x - 15.5) <= 2 + (y + 12) * 0.62 and not (y == 13 and x % 3 == 0)}
    for x, y in top:
        row = (y + 12) // 5; q = (y + 12) % 5
        s.put(x, y, THATCH[3] if q == 4 and (x + row) % 3 else THATCH[0] if q == 0 and x % 4 else THATCH[1 if (x * 3 + row) % 5 < 2 else 2])
        if x > 22: s.px[(x, y)] = mix(s.px[(x, y)], THATCH[4], (x - 22) * 0.04)
    s.cap(top, 4); s.fill(box(14, -14, 4, 3), THATCH[2]); s.fill(box(13, -12, 6, 1), WOOD[3]); s.put(14, -15, THATCH[1]); s.put(17, -15, THATCH[1])
    s.shade(4, 27, 14, 3)
    s.small_door(10, 15, 12, 15, OAK, OAK, hexc('#a8f078'))
    for x in (6, 24): 
        for q in disc(x, 20, 1.5): s.px[q] = s.pane[q] = mix(hexc('#a8f078'), INK, 0.3); s.lit[q] = hexc('#a8f078')
    s.base(4, 27, (10, 21))
    s.stamp(1, 25, '.r...\nrwr..\n.W..r\n.W.rw\n.W..W', CREAM)   # what grows by it

# ---- The clock tower. Its hands are the game's; its dial is lit until morning ----
def clocktower(s):
    s.masonry(box(5, -5, 22, 35), CREAM, CREAM[3], 6, 4)
    for x, y in box(21, -5, 6, 35): s.px[(x, y)] = mix(s.px[(x, y)], CREAM[4], (x - 20) * 0.08)
    roof = poly([(3, -5), (14, -14), (17, -14), (28, -5)]); s.tiles(roof, RED, 4, 3); s.fill(box(3, -5, 26, 1), RED[4]); s.cap(roof)
    s.fill(box(15, -15, 2, 2), GOLD[1]); s.put(16, -14, GOLD[2])
    s.shade(5, 26, -4, 2)
    s.fill(disc(16, 5, 7.4), GOLD[3]); s.fill(disc(16, 5, 6.4), GOLD[1]); face = disc(16, 5, 5.4); s.fill(face, CREAM[0])
    for x, y in ((16, 0), (16, 10), (11, 5), (21, 5)): s.put(x, y, OAK[2])
    for q in face: s.pane[q] = s.px[q]; s.lit[q] = mix(s.px[q], LIT, 0.45)
    for x in (5, 25): s.fill(box(x, -4, 2, 34), CREAM[1]); s.fill(box(x + 1, -4, 1, 34), CREAM[3])
    s.trim(4, 14, 24, 2, STONE)
    if s.snow: s.ledge(4, 13, 24)
    s.shade(5, 26, 16, 2)
    s.small_door(10, 18, 12, 12, WOOD, OAK); s.base(4, 27, (10, 21))
    for k in range(5): s.marks[(16, 5 - k)] = (0, 255, 255)

# ---- The greenhouse: white iron and glass on a low wall, beds green behind every pane ----
def greenhouse(s):
    s.masonry(box(1, 24, 62, 6), ROCK, ROCK[4], 6, 3)
    roof = poly([(-1, 9), (9, -9), (54, -9), (64, 9)])
    for x, y in roof:
        k = (y + 9) / 18; left, right = -1 + 10 * (1 - k), 64 - 10 * (1 - k); t = (x - left) / (right - left) * 8
        rib = int(t) != int(t + 8 / (right - left)) or y in (-9, 0, 9)
        c = FRAME[1] if rib else mix(GLASS[1], GLASS[0], 0.75 if (x + y) % 13 < 3 else 0.15 + 0.3 * (1 - k))
        s.put(x, y, c)
        if y < 9: s.pane[(x, y)] = c; s.lit[(x, y)] = mix(mix(c, hexc('#2c4a52'), 0.62), LIT, 0.12 if rib else 0.3)
    s.fill(box(-1, 9, 66, 1), FRAME[1]); s.fill(box(-1, 10, 66, 1), FRAME[3]); s.fill(box(9, -9, 46, 1), FRAME[0])
    for x in range(10, 54, 4): s.put(x, -10, FRAME[1]); s.put(x + 1, -11, FRAME[1]); s.put(x + 2, -10, FRAME[1])   # the cresting
    for x in (9, 54): s.fill(box(x, -13, 1, 4), FRAME[1])
    s.cap(roof, 4)
    posts = (1, 16, 31, 41, 52, 62)
    for a, b in zip(posts, posts[1:]):
        if a == 16: continue
        for x, y in box(a + 1, 11, b - a - 1, 13):
            s.put(x, y, mix(GLASS[1], GLASS[0], 0.8 if (x - a) + (y - 11) in (3, 4, 7) else 0.25 if y < 17 else 0.05))
        for x in range(a + 1, b):   # what grows in it
            tall = 4 + (x * 7 % 5) + (3 if (x // 3) % 3 == 0 else 0)
            for y in range(24 - tall, 24): s.put(x, y, LEAF[1 if (x + y) % 4 == 0 else 2 if (x * y) % 3 else 3])
            if x % 5 == 2: s.put(x, 24 - tall, hexc('#e8606a' if x % 2 else '#f4cc58'))
        s.fill(box(a + 1, 16, b - a - 1, 1), FRAME[2]); s.glow(box(a + 1, 11, b - a - 1, 13), 0.2)
        for q in box(a + 1, 11, b - a - 1, 13):
            if s.px[q][2] > 180: s.lit[q] = mix(LIT, WARM, (q[1] - 11) / 20)   # the glass between them, warm
    for x in posts: s.fill(box(x, 10, 1, 20), FRAME[1])
    s.fill(box(1, 24, 62, 1), FRAME[0]); s.fill(box(62, 11, 1, 19), FRAME[3])
    gab = {(x, y) for x, y in box(14, 3, 20, 8) if abs(x - 23.5) <= (y - 3) * 1.25 + 1}; s.fill(gab, FRAME[1])   # the porch
    s.fill({(x, y) for x, y in gab if 6 <= y <= 9 and abs(x - 23.5) <= (y - 5) * 1.25}, GLASS[1]); s.cap(gab, 2, False)
    s.fill(box(15, 11, 18, 19), FRAME[1]); s.fill(box(32, 11, 1, 19), FRAME[3])
    for x in (17, 24):   # two glazed leaves
        s.fill(box(x, 13, 7, 17), PINE[2]); s.fill(box(x, 13, 7, 1), PINE[1]); s.fill(box(x + 6, 14, 1, 16), PINE[3])
        s.fill(box(x + 1, 15, 5, 8), GLASS[1]); s.fill(box(x + 1, 15, 2, 2), GLASS[0]); s.fill(box(x + 1, 20, 5, 3), GLASS[2]); s.fill(box(x + 1, 25, 5, 4), PINE[3])
        s.glow(box(x + 1, 15, 5, 8), 0.75)
    s.put(23, 24, GOLD[0]); s.put(24, 24, GOLD[1])
    s.base(1, 62, (17, 30))

# ---- The waystones: the old ones, their signs cut clear enough to read: the Hollow's mouth, a roof in the village ----
SIGNS = {'wayhollow': ('.ooooo.\nooooooo\noo...oo\noo...oo\noo...oo\noo...oo', '#c08af0'), 'wayvillage': ('...o...\n..ooo..\n.ooooo.\nooooooo\n.oo.oo.\n.oo.oo.', '#6cb8f0')}
def waystone(site):
    def draw(s):
        half = lambda y: 5.5 + (y + 6) * 0.045
        slab = {(x, y) for x, y in box(0, -8, 16, 36) if abs(x - 7.5) <= half(y) and not (y < -5 and abs(x - 6) > (y + 9) * 2)}
        s.masonry(slab, ROCK, ROCK[2], 40, 40, False)
        for x, y in slab:
            k = (x - 7.5) / half(y); s.px[(x, y)] = ROCK[1] if k < -0.7 else ROCK[3] if k > 0.6 else mix(ROCK[2], ROCK[3], 0.5) if (x * 11 + y * 7) % 19 == 0 else ROCK[2]
        for q in ((5, 12), (6, 13), (6, 14), (7, 15), (10, 20), (9, 21)): s.put(*q, ROCK[4])   # cracks
        for q in ((3, 24), (4, 24), (3, 25), (4, 25), (5, 25), (3, 26), (11, 4), (11, 5)): s.put(*q, LEAF[3] if not s.snow else SNOW[2])
        text, colour = SIGNS[site]; c = hexc(colour)
        s.fill(box(3, -1, 9, 8), ROCK[4])
        for j, row in enumerate(text.split('\n')):
            for i, k in enumerate(row):
                if k == 'o': q = (4 + i, j); s.px[q] = s.pane[q] = mix(c, INK, 0.12); s.lit[q] = mix(c, (255, 255, 255), 0.35)
        s.cap(slab, 2, False)
        s.fill(box(1, 26, 14, 2), ROCK[1]); s.fill(box(1, 28, 14, 2), ROCK[2]); s.base(0, 15, (4, 11), ROCK)
    return draw

# ---- The boathouse on the mere (349): Garrow's shop and the boats below, Garrow above, under a hoist ----
def boathouse(s):
    half = lambda y: (y + 15) * 1.56
    upper = {(x, y) for x, y in box(2, -13, 44, 25) if abs(x - 23.5) <= half(y)}
    s.boards(upper, GREY_BOARD, 3, 0)
    s.masonry(box(37, -11, 6, 14), BRICK, BRICK[4], 4, 3); s.fill(box(36, -12, 8, 2), STONE[1]); s.fill(box(36, -11, 8, 1), STONE[3]); s.fill(box(38, -12, 4, 1), SOOT[3])   # the chimney
    if s.snow: s.ledge(36, -13, 8)
    s.marks[(39, -12)] = (255, 0, 255)
    s.gable(23.5, -15, 1.56, 2, SLATE, 7, 3)
    s.fill(box(22, -13, 4, 2), WOOD[1]); s.fill(box(22, -11, 4, 1), WOOD[4]); s.fill(box(23, -10, 1, 3), IRON[3]); s.put(24, -7, IRON[1]); s.put(23, -7, IRON[2])   # the hoist
    for x in (12, 29): s.window(x, 0, 7, 6, WHITE, bars=(3,), cross=3); s.fill(box(x - 2, 0, 1, 6) | box(x + 8, 0, 1, 6), TEAL[2])
    s.stamp(21, -4, '..rr..\n.r..r.\n.w..w.\n.w..w.\n.r..r.\n..rr..', WHITE)   # a lifebuoy on the boards
    for x in (2, 44): s.fill(box(x, 3, 2, 27), WHITE[1]); s.fill(box(x + 1, 3, 1, 27), WHITE[3])
    s.planks(box(4, 12, 40, 18), WOOD, 4, 4)
    s.trim(1, 10, 46, 2, WHITE)
    if s.snow: s.ledge(1, 9, 46)
    s.shade(4, 43, 12, 2)
    s.fill(box(16, 9, 16, 6), TEAL[4]); s.fill(box(17, 10, 14, 4), TEAL[2]); s.stamp(20, 10, '1..111.....\n11111011...\n11111111...\n1..111.....', WHITE)   # its sign, a fish
    s.small_door(18, 16, 12, 14, TEAL, WHITE, hexc('#ffd98a'))
    s.window(6, 16, 9, 6, WHITE, bars=(4,))
    for x, c in ((7, '#cf3f38'), (9, '#f4cc58'), (12, '#cf3f38')): s.put(x, 20, hexc(c)); s.put(x, 21, WHITE[1])   # floats in the shop window
    s.glow(box(7, 20, 6, 2), 0.3)
    s.fill(box(33, 14, 11, 16), WHITE[2]); s.fill(box(34, 15, 9, 15), SOOT[3])   # the boat door
    s.stamp(35, 16, '...0...\n..010..\n.01T10.\n.0TtT1.\n0TTtTT1\n0ttttt1\n0TTtTT1\n0TTtTT1\n0TTtTT1\n0ttttt1\n0TTtTT1\n0TTtTT1\n.1TtT2.\n.12222.', RED)   # a rowing boat stood on end
    s.base(2, 45, (18, 29))
    for x, c in ((6, RED), (10, CREAM)): s.fill(box(x, 25, 3, 5), c[1]); s.fill(box(x, 27, 3, 1), WHITE[0]); s.fill(box(x + 2, 25, 1, 5), c[3]); s.fill(box(x + 1, 23, 1, 2), WOOD[1])   # floats leant by the wall
GREY_BOARD = ramp('#dfe6e2', '#bccac8', '#9db0b0', '#768c90', '#4c6068')

FARM = {'boathouse': (boathouse, 'boathouse'), 'barn': (barn, 'barn.barn.4x2'), 'coop': (coop, 'coop.coop.3x2'), 'shed': (shed, 'shed.shed.3x2'), 'stable': (stable, 'stable.stable.2x2'),
        'mill': (mill, 'mill.mill.2x2'), 'helperhut': (helperhut, 'helperhut.helperhut.2x2'), 'clocktower': (clocktower, 'clocktower.clocktower.2x2'),
        'greenhouse': (greenhouse, 'greenhouse.greenhouse.4x2'), **{w: (waystone(w), f'waystone.{w}.1x2') for w in SIGNS}}

def picture(name):
    draw, key = FARM[name]; wide = int(key.split('.')[-1].split('x')[0]) if 'x' in key else 3; w = wide * 16 + 32; out = Image.new('RGBA', (w * 4, H)); seasons = []
    for f, snow in enumerate((False, True)):
        s = Farm(snow, wide); draw(s); s.edge(); seasons.append(s); im = s.image(s.px)
        for x in range(1, wide * 16 - 1):   # its shadow at its foot
            if not im.getpixel((x + LEFT, 32 + TOP))[3]: im.putpixel((x + LEFT, 32 + TOP), (0, 0, 0, 77))
        out.paste(im, (f * w, 0))
    s = seasons[0]
    out.paste(s.image(s.seen()), (2 * w, 0)); out.paste(s.image(s.marks), (3 * w, 0))
    return out

if __name__ == '__main__':
    for name in [a for a in sys.argv[1:] if not a.startswith('--')] or FARM:
        save_sheet(picture(name), os.path.join('art', 'buildings', FARM[name][1] + '.png'))
