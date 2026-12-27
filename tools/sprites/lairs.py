# Builds the guardians' rooms' art (roadmap 272; render/lairArt.js): python3 tools/sprites/lairs.py assets/sprites [preview.png]
#   lair.png     what stands in each room to help you: 48 x 64 cells, a row per guardian in the order of LAIR_SHEET.rows
#                (src/data/sprites.js), its feet at (24, 60). Columns: just used (two pictures, turn about), coming back,
#                ready (two pictures, turn about).
#   lair-fx.png  what a blow leaves on the ground: 32 x 32 cells, a row per effect in the order of LAIR_FX.rows, feet at
#                (16, 28), 8 columns: four pictures of it moving, then the four again a little changed; the two rows of
#                chain links are one link turned through half a circle, seen flat on and edge on.
# Original art. To paint them by hand, edit the PNGs: this script then keeps them (art/README.md).
import os, sys
from artsrc import save_sheet
from carve import *

W, H, X, Y = 48, 64, 24, 60
ROOT = ramp('#c49a68', '#96704a', '#6e4e34', '#4a3324', '#2c1e16')
ROCK = ramp('#c4bab0', '#9a9088', '#746b66', '#504947', '#332e2f')
ICE = ramp('#ffffff', '#d4ecff', '#a0cbec', '#6a98c4', '#40688e')
BLUE = ramp('#aac0d8', '#7f98b6', '#5c7494', '#3f536e', '#27364c')
BASALT = ramp('#c8968a', '#96685e', '#6e4a46', '#4c3234', '#2e1e24')
WATER = ramp('#eaffff', '#9ae0f0', '#4eacc8', '#2c7698', '#1c4a66')
CLEAR = ramp('#ffffff', '#dcecff', '#aac4f0', '#7a90cc', '#4c5a94')
CLOUD = ramp('#a098bc', '#7a7298', '#5c5478', '#423c5a', '#2a2640')
SEA = ramp('#c0d8cc', '#8aa89c', '#617e76', '#425a56', '#28393a')
PAPER = ramp('#f0dcae', '#d2b27c', '#ae8852', '#7e5e38', '#4e3a24')
FIRE = ramp('#fff8d0', '#ffd860', '#ff9a30', '#e4501c', '#8a2418')
SOIL = ramp('#9a7a5a', '#745640', '#533c2e', '#38281f', '#1e1512')

def wasp(c, x, y): c.put(x, y, GOLD[1]); c.put(x + 1, y, INK); c.put(x + 2, y, GOLD[2]); c.put(x + 1, y - 1, hexc('#e8f0f4'))
def rubble(c, n=6, pal=ROCK, w=11):
    for _ in range(n): x, r = c.R.randint(X - w, X + w), c.R.choice((1.4, 1.9, 2.6)); c.part(disc(x, Y - r + .5, r, r * .85), pal, grain=0)

def rootgnawer(c, s):   # a root let down from the roof into the floor, two boulders in its grip
    def strand(x0, y0, x1, y1, w, sway):
        m = set(); n = y1 - y0
        for y in range(y0, y1): k = (y - y0) / max(1, n); cx = x0 + (x1 - x0) * k + math.sin(k * 7 + sway) * 1.8; m |= {(round(cx + d), y) for d in range(-(w // 2), w - w // 2)}
        return m
    for dx in (-9, -5, 4, 9): c.line(X + dx // 3, Y - 7, X + dx, Y - 1, ROOT[2 if dx < 0 else 3], 2); c.line(X + dx // 3, Y - 8, X + dx, Y - 2, ROOT[1 if dx < 0 else 2])
    if s < 2:   # cut: a frayed end above, the stump below, what it held on the ground
        c.solid(strand(X, 14, X - 1 + s, 25, 5, 0), ROOT)
        for d in (-3, 0, 3): c.line(X + d // 2, 24, X + d + (s and 1), 29 + abs(d) % 2, ROOT[1])
        c.part(rows(X, Y - 9, [5, 6, 6, 7, 8, 8, 9]), ROOT); c.solid(disc(X - .5, Y - 9, 2.6, 1.4), PAPER, 0); rubble(c, 7)
    elif s == 2: c.solid(strand(X, 14, X, Y - 4, 3, 1), ROOT); [c.line(X, y, X + d, y + 4, ROOT[1]) for y, d in ((26, 4), (36, -4), (45, 4))]
    else:
        c.solid(strand(X - 2, 14, X - 1, Y - 3, 5, 0.4), ROOT, 0.2); c.part(strand(X + 3, 14, X + 2, Y - 3, 4, 3.4), ROOT, grain=0.2)
        c.part(disc(X - 7, 31, 6, 5.4), ROCK, grain=0.15); c.part(disc(X + 7, 40, 6.4, 6), ROCK, grain=0.15); c.crack(X - 8, 28, 5, ROCK[4]); c.crack(X + 8, 37, 5, ROCK[4])
        for x0, y0, x1, y1 in ((X, 24, X - 13, 33), (X - 13, 33, X - 2, 39), (X + 1, 32, X + 14, 42), (X + 14, 42, X + 2, 48)): c.line(x0, y0 + 1, x1, y1 + 1, ROOT[3], 2); c.line(x0, y0, x1, y1, ROOT[1], 2)   # it holds them
        for x, y in ((X + 6, 22), (X - 8, 44)): c.line(X, y, x, y + 4, ROOT[1]); c.put(x, y + 5, ROOT[2])
        if s == 4: c.put(X - 6, 39, ROCK[1]); c.put(X + 8, 49, ROCK[1])   # grit falls from it
    for x in range(X - 6, X + 8):   # out of the dark of the roof
        for y in range(12, 20):
            if (x, y) in c.px and (x + y) % 2 == 0 and y < 17: del c.px[(x, y)]

def mossmother(c, s):   # a bronze wheel on the sluice's stone, its pipe behind
    c.block(box(X - 8, Y - 10, 16, 11), SEA, 2); c.solid(box(X - 5, Y - 7, 10, 6), [SEA[4], SEA[3], SEA[3], SEA[2], SEA[1]], 0, flat=True)
    for x in (-3, 0, 3): c.rect(X + x - 1, Y - 6, 1, 5, SEA[4])
    c.solid(box(X - 2, Y - 24, 5, 15), BRONZE, 0.1, round_=True); c.moss(5, Y - 12, Y)
    a = {0: 0.2, 1: 0.6, 2: 0.95}.get(s, 0); cy = Y - 27
    c.part(ring(X + .5, cy, 7.6, 10.6), BRASS, grain=0.05)
    for i in range(3):
        t = a + i * math.pi / 3
        for k in range(-13, 14):
            x, y = X + .5 + math.cos(t) * k, cy + math.sin(t) * k
            c.put(round(x), round(y), BRASS[1 if abs(k) < 8 else 2]); c.put(round(x), round(y) + 1, BRASS[3])
            if abs(k) > 11: c.put(round(x) + 1, round(y), BRASS[1])
    c.part(disc(X + .5, cy, 3), BRASS, grain=0)
    if s >= 3: k = (s - 3) * 3; c.rect(X + 1, Y - 6 + k, 1, 3, WATER[1]); c.rect(X - 4, Y, 8, 1, WATER[2])
    if s < 2: [c.rect(X - 4 + i * 3, Y - 6, 2, 7, WATER[1 if (i + s) % 2 else 2]) for i in range(3)]; c.rect(X - 8, Y, 17, 1, WATER[1])

def rimehorn(c, s):   # a pillar of blue stone hung with icicles
    c.block(box(X - 10, Y - 5, 20, 6), BLUE, 2); c.solid(box(X - 8, Y - 38, 16, 33), BLUE, 0.12, round_=True)
    for y in (Y - 15, Y - 26): c.rect(X - 8, y, 16, 1, BLUE[4]); c.rect(X - 8, y + 1, 11, 1, BLUE[0])
    c.block(box(X - 11, Y - 45, 22, 7), BLUE, 2); c.solid(box(X - 11, Y - 46, 23, 2), ICE, 0)
    if s < 3: c.crack(X - 3, Y - 36, 16, BLUE[4]); c.crack(X + 3, Y - 24, 12, BLUE[4], -1)
    if s < 2: rubble(c, 6, ICE, 14)
    for i, (dx, n) in enumerate(((-10, 14), (-7, 21), (-4, 13), (-1, 25), (2, 16), (5, 22), (8, 12))):
        n = 2 if s < 2 else n // 3 if s == 2 else n
        for j in range(n):
            w = 3 if j < n * .45 else 2 if j < n * .75 else 1
            for k in range(w): c.put(X + dx + k, Y - 39 + j, ICE[(1, 0, 2)[k] if w > 1 else 0])
        if n > 4: c.put(X + dx + 3, Y - 38, BLUE[4]); c.put(X + dx + 2, Y - 37 + n // 2, ICE[3])
    if s == 4: c.put(X - 6, Y - 30, ICE[0]); c.put(X - 6, Y - 32, ICE[0]); c.put(X - 7, Y - 31, ICE[0]); c.put(X - 5, Y - 31, ICE[0])

def flame(c, x, y, big, f):
    d = 1 if f else -1
    c.solid(rows(x + .5, y - big, [1, 2, 3, 4, 5, 5, 4, 3][8 - big:] if big < 8 else [1, 2, 3, 4, 5, 5, 4, 3]), [FIRE[2], FIRE[1], FIRE[1], FIRE[2], FIRE[3]], 0); c.rect(x, y - big // 2, 2, big // 2, FIRE[0]); c.put(x + (d > 0), y - big - 1, FIRE[2])
def boneabbot(c, s):   # a candle as tall as you on an iron stand, a skull at its foot
    for dx in (-8, 8): c.line(X, Y - 8, X + dx, Y, IRON[2], 2); c.line(X, Y - 9, X + dx, Y - 1, IRON[1])
    c.solid(box(X - 1, Y - 22, 3, 18), IRON, 0); c.part(disc(X + .5, Y - 13, 2.6, 2), IRON, grain=0)
    c.part(box(X - 7, Y - 24, 15, 2), IRON, grain=0); [c.put(X + d, Y - 25, IRON[1]) for d in (-7, 7)]
    h = 11 if s < 2 else 5 if s == 2 else 19; top = Y - 24 - h
    c.solid(box(X - 3, top, 7, h), WAX, 0.03, round_=True)
    for x, n in ((-4, 6), (-1, 9), (2, 5), (4, 8)): c.rect(X + x, Y - 25 - min(n, h - 2), 1, min(n, h - 2) + 1 + (x + 5) % 3, WAX[1 if x < 0 else 2])
    c.rect(X - 2, top, 5, 1, WAX[0]); c.rect(X, top - 2, 1, 2, INK)
    if s < 2: flame(c, X, top, 8, s)
    if s == 2: c.put(X, top - 2, FIRE[2])
    c.part(disc(X - 7, Y - 2.6, 3.2, 2.8), BONE, grain=0); c.put(X - 9, Y - 3, INK); c.put(X - 6, Y - 3, INK); c.rect(X - 8, Y - 1, 3, 1, BONE[3])

def emberwyrm(c, s):   # a stone cistern on trunnions, brimming; tipped, it lies over and drains
    for dx in (-13, 9): c.block(rows(X + dx + 2.5, Y - 15, [3, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7]), BASALT, 1)
    if s < 2:
        m = poly([(X - 13, Y - 13), (X - 2, Y - 20), (X + 11, Y - 9), (X + 3, Y - 1), (X - 9, Y - 2)]); c.block(m, BASALT, 1); c.part(poly([(X + 1, Y - 17), (X + 11, Y - 9), (X + 4, Y - 1), (X, Y - 8)]), [BASALT[4]] * 5, grain=0)
        for i in range(6): c.rect(X + 5 + i, Y - 4 + (i + s) % 2, 1, 5, WATER[(i + s) % 3])
        c.rect(X + 2, Y, 14, 1, WATER[1])
    else:
        c.block(rows(X, Y - 16, [24, 24, 23, 23, 22, 22, 21, 20, 19, 17, 15, 12]), BASALT, 1, round_=True); c.block(box(X - 13, Y - 20, 26, 4), BASALT, 2)
        c.solid(disc(X - .5, Y - 20, 12, 3), [BASALT[4]] * 5, 0)
        if s > 2:
            c.solid(disc(X - .5, Y - 20, 11, 2.6), [WATER[2], WATER[1], WATER[2], WATER[2], WATER[3]], 0); d = (s - 3) * 3; c.rect(X - 7 + d, Y - 21, 6, 1, WATER[0]); c.rect(X + 1 - d, Y - 19, 5, 1, WATER[0])
            for x, n in ((-10, 7), (7, 9)): c.rect(X + x, Y - 17, 1, n, WATER[1]); c.put(X + x, Y - 17 + n + (s - 3), WATER[0])
        else: c.solid(disc(X - .5, Y - 19, 7, 1.4), [WATER[2], WATER[2], WATER[3], WATER[3], WATER[3]], 0)
        for x in (-8, -1, 6): c.solid(disc(X + x + .5, Y - 11, 2, 2), [BASALT[4], BASALT[3], BASALT[1], BASALT[1], BASALT[0]], 0)

def prismgolem(c, s):   # a cluster of clear crystal; bent light clouds it
    p = CLOUD if s < 2 else [mix(a, b, .5) for a, b in zip(CLOUD, CLEAR)] if s == 2 else CLEAR
    def shard(x, y, w, h, lean):
        tip = (x + lean, y - h); L, R, k = x - w, x + w, y - h + w * 1.3
        c.part(poly([tip, (L + lean * .7, k), (L, y + 1), (x - w * .3, y + 1), (x + lean * .7 - w * .3, k + 2)]), [p[1]] * 2 + [p[1], p[1], p[2]], grain=0)
        c.solid(poly([tip, (x + lean * .7 - w * .3, k + 2), (x - w * .3, y + 1), (x + w * .45, y + 1), (x + lean * .7 + w * .45, k + 2)]), [p[0], p[0], p[0] if s > 2 else p[1], p[1], p[1]], 0.05)
        c.solid(poly([tip, (x + lean * .7 + w * .45, k + 2), (x + w * .45, y + 1), (R, y + 1), (R + lean * .7, k)]), [p[2], p[2], p[3], p[3], p[4]], 0.05)
    shard(X - 8, Y - 3, 4, 20, -3); shard(X + 8, Y - 3, 4, 24, 3); shard(X, Y - 1, 7, 45, 0); shard(X - 5, Y, 3, 11, -3); shard(X + 6, Y, 3, 13, 2)
    rubble(c, 6, CLOUD, 12)
    if s > 2:
        y = Y - 36 + (s - 3) * 14
        for i, h in enumerate(('#ffb0d8', '#ffe8a0', '#a8f0c8', '#a8c8ff')): c.line(X - 4, y + i * 2, X + 4, y + i * 2 - 4, hexc(h))
        for a, b in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2)): c.put(X + 5 - (s - 3) * 9 + a, Y - 30 + (s - 3) * 8 + b, CLEAR[0])

def tombking(c, s):   # a bronze plate in the floor with the sun of its tomb on it; sunk until it rises again
    up = s >= 3; T0 = Y - 14; p = BRASS if s > 1 else [mix(a, SOIL[3], .4) for a in BRASS]
    c.rect(X - 8, T0, 16, 16, SOIL[4]); c.rect(X - 8, T0 + 15, 16, 1, SOIL[1])
    d = 0 if up else 1; c.solid(box(X - 7, T0 + d, 14, 14 - d), p, 0.05, flat=True); c.solid(box(X - 5, T0 + 2 + d, 10, 10 - d), [p[4], p[3], p[2], p[1], p[1]], 0.05, flat=True)
    if up: c.rect(X - 7, T0 + 13, 14, 2, p[4]); c.rect(X - 7, T0, 14, 1, p[0])
    for i in range(8): t = i * math.pi / 4; c.put(round(X - .5 + math.cos(t) * 3.4), round(T0 + 6.5 + d + math.sin(t) * 3.4), p[0])
    c.solid(disc(X - .5, T0 + 6.5 + d, 1.8), GOLD if s != 4 else [GOLD[0]] * 5, 0)
    for a, b in ((-6, 1), (4, 1), (-6, 11), (4, 11)): c.rect(X + a, T0 + b + d - (b > 5 and d), 2, 2, INK); s < 2 and c.rect(X + a, T0 + b - 5, 1, 7, IRON[1 - s % 2])

def drownedregent(c, s):   # a green bell in an arch the sea has been at
    for x in (X - 14, X + 9): c.block(box(x, Y - 38, 5, 39), SEA, 1, grain=0.15); c.block(box(x - 1, Y - 4, 7, 5), SEA, 1); [c.rect(x, y, 5, 1, SEA[4]) for y in range(Y - 30, Y - 6, 8)]
    c.block(poly([(X - 16, Y - 36), (X - 12, Y - 43), (X, Y - 48), (X + 12, Y - 43), (X + 16, Y - 36), (X + 9, Y - 36), (X, Y - 41), (X - 9, Y - 36)]), SEA, 1)
    d = {0: -3, 1: 3}.get(s, 0); p = BRONZE if s >= 3 else [mix(a, SEA[4], .25) for a in BRONZE]
    c.rect(X - 1 + d // 3, Y - 41, 2, 5, IRON[2])
    bell = rows(X, Y - 36, [4, 7, 9, 10, 10, 11, 11, 11, 12, 12, 13, 13, 14, 16, 17, 17]); n = 16
    c.part({(x + round(d * (y - Y + 36) / n), y) for x, y in bell}, p, grain=0.08, round_=True)
    for y in (Y - 30, Y - 25): [c.put(x + round(d * (y - Y + 36) / n), y, p[4]) for x in range(X - 4, X + 5)]
    c.rect(X - 4 + d // 2, Y - 33, 1, 9, p[0]); c.part(disc(X - .5 + d * 1.5, Y - 19, 1.8), BRASS, grain=0)
    for x, n in ((X - 13, 9), (X - 11, 5), (X + 11, 11), (X + 13, 6)): [c.put(x + (j // 3) % 2, Y - 36 + j, MOSS[1 + j % 3]) for j in range(n)]   # weed hangs off it
    for x, y in ((X - 13, Y - 6), (X + 11, Y - 10), (X + 12, Y - 5)): c.part(disc(x, y, 1.6, 1.3), PALE, grain=0); c.put(round(x), round(y), INK)
    if s >= 3: c.put(X - 3, Y - 21 + 3 * (s - 3), WATER[0]); c.rect(X - 10, Y, 20, 1, WATER[3])

def thornback(c, s):   # a paper nest in a dead thorn tree
    c.solid(rows(X + 7, Y - 40, [2] * 5 + [3] * 12 + [4] * 12 + [5] * 6 + [6, 7, 9, 11, 13]), ROOT, 0.2, round_=True)
    for a, b, d, e, w in ((X + 6, Y - 36, X - 10, Y - 46, 2), (X + 6, Y - 37, X - 9, Y - 40, 1), (X + 8, Y - 30, X + 17, Y - 40, 2), (X + 7, Y - 39, X + 11, Y - 50, 2), (X + 14, Y - 37, X + 20, Y - 38, 1)): c.line(a, b + 1, d, e + 1, ROOT[3], w); c.line(a, b, d, e, ROOT[1], w)
    for x, y in ((X - 2, Y - 43), (X + 12, Y - 36), (X + 5, Y - 25), (X + 10, Y - 18)): c.put(x, y, PAPER[0]); c.put(x + (1 if x > X + 6 else -1), y - 1, PAPER[1])
    if s < 2:   # torn down: shreds of it on the ground
        c.solid(rows(X - 5, Y - 41, [4, 5, 3]), PAPER, 0); [c.part(poly([(x, Y), (x + 1, Y - 3 - i), (x + 5, Y - 2), (x + 6, Y)]), PAPER, grain=0) for i, x in enumerate((X - 13, X - 6, X - 1))]
        for i in range(5): wasp(c, X - 14 + (i * 7 + s * 3) % 22, Y - 12 - (i * 5 + s * 4) % 18)
    else:
        n = 9 if s == 2 else 24
        m = rows(X - 5, Y - 41, ([4, 7, 10, 12, 14, 15, 16, 17, 17, 18, 18, 18, 18, 17, 17, 16, 15, 14, 13, 11, 9, 7, 5, 3])[:n]); c.part(m, PAPER, grain=0, round_=True)
        for (x, y) in m:
            if (y + abs(x - X + 5) // 3) % 4 == 0: c.put(x, y, PAPER[3])
            elif (y + abs(x - X + 5) // 3) % 4 == 1 and x < X - 4: c.put(x, y, PAPER[0])
        if s > 2: c.part(disc(X - 7, Y - 25, 2.6, 2.2), [INK] * 5, grain=0); [wasp(c, x, y) for x, y in (((X - 19, Y - 30), (X - 9, Y - 13), (X + 1, Y - 44)) if s == 3 else ((X - 17, Y - 37), (X - 2, Y - 12), (X - 11, Y - 25)))]

def link(c, x, y, flat, pal=IRON):
    if flat: c.part(disc(x, y, 3, 2.2) - disc(x, y, 1.3, .8), pal, grain=0)
    else: c.part(disc(x, y, 2.2, 1.1), pal, grain=0)
def gravewarden(c, s):   # an iron winch: a drum of chain between two frames, its end through a ring in the floor
    for x in (X - 13, X + 10):
        c.solid(poly([(x + 1, Y - 24), (x + 3, Y - 24), (x + 7, Y + 1), (x + 4, Y + 1), (x + 2, Y - 16), (x, Y + 1), (x - 3, Y + 1)]), IRON, 0.05); c.rect(x - 1, Y - 8, 6, 2, IRON[2]); c.solid(box(x - 4, Y - 1, 12, 2), IRON, 0)
    c.part(box(X - 11, Y - 26, 23, 12), WOOD, grain=0.15); c.rect(X - 11, Y - 26, 23, 2, WOOD[1]); c.rect(X - 11, Y - 16, 23, 2, WOOD[4])
    n = 2 if s < 2 else 3 if s == 2 else 5   # how much of it is wound on
    for i in range(n):
        x = X - 7 + i * 3.6
        for j in range(4): link(c, x + (j % 2) * .8, Y - 25 + j * 3.4, j % 2 == 0)
    for x in (X - 12, X + 11): c.part(disc(x, Y - 20, 2.4, 7), IRON, grain=0)
    t = {0: .9, 1: 2.5, 2: 1.6}.get(s, -.9); hx, hy = X + 16 + math.cos(t) * 5, Y - 20 + math.sin(t) * 8   # the crank
    c.rect(X + 12, Y - 21, 5, 2, IRON[1]); c.line(X + 16, Y - 20, hx, hy, IRON[1], 2); c.part(box(round(hx), round(hy) - 1, 5, 3), GOLD if s >= 3 else WOOD, grain=0)
    c.part(ring(X, Y - 2, 1.6, 3.6), IRON, grain=0)
    for j in range(5): link(c, X + (0 if s >= 3 else (-.6 if (j + s) % 2 else .6)), Y - 13 + j * 2.6, j % 2 == 0)

PIECES = [('rootgnawer', rootgnawer), ('mossmother', mossmother), ('rimehorn', rimehorn), ('boneabbot', boneabbot), ('emberwyrm', emberwyrm), ('prismgolem', prismgolem), ('tombking', tombking), ('drownedregent', drownedregent), ('thornback', thornback), ('gravewarden', gravewarden)]

# ---- what a blow leaves ----
S, FX, FY = 32, 16, 28
def fx_flame(c, f, v):
    h = (15, 19, 17, 21)[f] - v * 4; lean = (-1, 1, 2, 0)[f] * (-1 if v else 1)
    for t, k in ((3, 1), (2, .74), (1, .5), (0, .26)):
        hh = max(3, round(h * k)); c.solid({(round(x + lean * ((FY - y) / h) ** 2 * 2 + math.sin(y * .8 + f * 1.6) * .8 * ((FY - y) / h)), y) for x, y in rows(FX, FY - hh + 1, [max(1, 9 * k * math.sin((i + 1) / hh * 2.5) ** .8) for i in range(hh)])}, [FIRE[t]] * 5, 0)
    c.put(FX + (3, -4, 4, -3)[f], FY - h - (0, 2, 1, 3)[f] + 2, FIRE[1])
def fx_steam(c, f, v):
    st = ramp('#ffffff', '#f0f6fa', '#d4e0e8', '#b0c0cc', '#8c9eac')
    for i in range(4): c.part(disc(FX + (-6, 4, -1, 6)[i] * (1 + f * .1) * (-1 if v else 1), FY - 5 - i * 4 - f, 5.5 - i * .7 + f * .3), st, ink=st[3], grain=0)
def fx_crest(c, f, v):   # a current running right: a streak with foam at its head
    for i in range(3):
        x, y, n = 3 + (i * 9 + f * 5 + v * 4) % 16, FY - 8 + i * 4, 9 + (i * 3) % 5
        c.rect(x, y, n, 1, WATER[1]); c.rect(x + 2, y + 1, n - 2, 1, WATER[2]); c.rect(x + n - 2, y, 3, 1, WATER[0]); c.put(x + n + 1, y + 1, WATER[0])
def fx_tide(c, f, v):   # a breaking wave seen end on, coming right: its back, its curl, spray
    b = (0, 1, 2, 1)[f]; m = poly([(5, FY + 1), (6, FY - 10), (10, FY - 19 - b), (17, FY - 22 - b), (24, FY - 18), (26, FY - 12), (22, FY - 15), (18, FY - 13), (17, FY - 6), (20, FY + 1)])
    c.solid(m, [WATER[1], WATER[2], WATER[3], WATER[3], WATER[4]], .06)
    for k in range(4): c.line(8 + k * 2, FY - 1, 9 + k * 2, FY - 13 - k, WATER[2 if k % 2 else 1])
    for x, y in ((10, -18), (13, -20), (16, -22), (19, -21), (22, -19), (25, -15), (26, -11)): c.solid(disc(x, FY + y - b, 2 - (x > 24) * .5), [WATER[0], WATER[0], WATER[0], WATER[1], WATER[1]], 0)
    for i in range(4): c.put(23 + (i * 5 + f * 3) % 7, FY - 23 + (i * 7 + f * 4) % 13, WATER[0])
    for i in range(6): c.rect(5 + i * 3 + f % 2, FY - (i + f) % 2, 2, 1, WATER[0])
def fx_bone(c, f, v):
    h = (9, 16, 18, 13)[f]
    for x, k, l in ((FX, 1, 0), (FX - 5, .65, -2), (FX + 5, .55, 2)):
        n = round(h * k); m = {(round(x + l * (j / max(1, n)) + d), FY - j) for j in range(n) for d in range(-1 if j < n * .6 else 0, 2 if j < n * .85 else 1)}; c.part(m, BONE, grain=0)
    [c.part(disc(FX + d, FY, 2.2, 1.3), SOIL, grain=0) for d in (-7, -2, 3, 8)]
def fx_spear(c, f, v):
    h = (10, 20, 22, 16)[f]
    for d, k in ((-4, .8), (3, 1)):
        n = round(h * k); c.rect(FX + d, FY - n + 5, 2, n - 4, WOOD[2]); c.rect(FX + d, FY - n + 5, 1, n - 4, WOOD[1]); c.part(rows(FX + d + 1, FY - n, [1, 2, 3, 4, 3, 2]), BRASS, grain=0)
        c.rect(FX + d - 1, FY, 4, 1, INK)
def fx_thorn(c, f, v):
    g = ramp('#a8c060', '#728a3e', '#4e652e', '#364822', '#222e18'); n = (5, 9, 11, 11)[f]
    for s in (-1, 1):
        for j in range(n): t = j / 10 * math.pi; x, y = FX + s * (2 + (1 - math.cos(t)) * 4.5), FY - math.sin(t) * (9 if s > 0 else 7); c.part(box(round(x), round(y), 2, 2), g, grain=0)
        for j in range(1, n, 3): t = j / 10 * math.pi; x, y = round(FX + s * (2 + (1 - math.cos(t)) * 4.5)), round(FY - math.sin(t) * (9 if s > 0 else 7)); c.put(x + s * 2, y - 1, BONE[1]); c.put(x + s, y - 1, BONE[2])
    if v: c.part(disc(FX + 1, FY - 8, 2.2, 1.8), ramp('#ff9aa0', '#d85c6a', '#a83c50', '#74283a', '#481824'), grain=0)
def fx_grave(c, f, v):   # a grave thrown open, and what reaches out of it
    c.solid(disc(FX - .5, FY - 8, 15, 10.6), SOIL, .3); c.solid(disc(FX - .5, FY - 8, 11.6, 7.6), [SOIL[3], SOIL[4], INK, INK, INK], 0)
    for i in range(12): t = i * math.pi / 6; c.part(disc(FX - .5 + math.cos(t) * 13, FY - 8 + math.sin(t) * 9, 2 + (i % 3) * .4, 1.6), SOIL, grain=0)
    g = ramp('#d8ffe4', '#a4ecbc', '#6cc48c', '#3e8460', '#24503e'); h = (3, 9, 13, 10)[f]; x = FX - 2 + v * 3
    c.part(box(x, FY - 5 - h, 3, h), g, grain=0)
    if h > 4:
        c.part(disc(x + 1, FY - 6 - h, 3, 2.2), g, grain=0)
        for i, d in enumerate((-3, -1, 1, 3, 5)): c.line(x + 1 + (d - 1) * .5, FY - 7 - h, x + d + (f == 2), FY - 12 - h + abs(i - 2) + (i == 4) * 2, g[1])
def fx_moss(c, f, v):
    b = (0, 1, 0, -1)[f]
    for i, (dx, dy, r) in enumerate(((0, -3, 5), (-6, -1, 3.6), (6, -1, 4), (1, 1, 5))): c.part(disc(FX + dx, FY + dy, r + b * .3, r * .5), MOSS, grain=.2)
    x, y = FX + (-3 if v else 4), FY - 5 - f; c.part(disc(x, y + 1, 1 + f * .5), [MOSS[0], MOSS[1], MOSS[1], MOSS[2], MOSS[2]], grain=0); c.put(round(x), round(y), hexc('#f0ffd0'))
def fx_wasps(c, f, v):
    for i in range(4): t = f * math.pi / 2 + i * 1.7 + v; wasp(c, round(FX + math.cos(t) * (5 + i * 2)), round(FY - 10 + math.sin(t * 1.0 + i) * (4 + i * 1.6)))
def fx_light(c, f, v):   # a mote of a vigil's light, rising
    y = FY - 4 - f * 5; g = [hexc('#fffdf0'), hexc('#ffe9a8'), hexc('#ffce6a')]
    for d in (1, 2): [c.put(FX + a * d, y + b * d, g[d] ) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    c.put(FX, y, g[0])
def turned(c, k, flat):   # one link at k of eight steps round half a circle (0 lies across, 4 stands up)
    t = k * math.pi / 8; ux, uy = math.cos(t), math.sin(t); m = set()
    for y in range(6, 26):
        for x in range(6, 26):
            dx, dy = x - 15.5, y - 15.5; a, b = dx * ux + dy * uy, -dx * uy + dy * ux
            d = math.hypot(max(0, abs(a) - 2.2), b)   # how far from the link's middle line
            if (1.35 <= d <= 3.3) if flat else (d <= 1.45 and abs(a) < 4.4): m.add((x, y))
    c.solid(m, IRON, 0)
def fx_shackle(c, f, v):   # an iron band with a pin: where the chains take hold
    c.solid(ring(15.5, 15.5, 2.6, 5.4), IRON, 0); c.part(box(14, 9, 4, 3), BRASS, grain=0)
def fx_bones(c, f, v):   # a heap that will get up again: it shakes harder as it does
    j = (0, 1, 0, -1)[f] * (1 + v)
    for a, b, x, y in ((-7, -1, 2, -3), (-1, 0, 7, -2), (-5, -4, 5, -1)): c.line(FX + a, FY + b, FX + x + j, FY + y, BONE[2], 2); c.line(FX + a, FY + b - 1, FX + x + j, FY + y - 1, BONE[0], 2)
    c.part(disc(FX + j - .5, FY - 7, 4, 3.6), BONE, grain=0); c.rect(FX + j - 2, FY - 5, 4, 3, BONE[1]); [c.rect(FX + j + d, FY - 8, 2, 2, INK) for d in (-3, 1)]; c.put(FX + j, FY - 5, INK); [c.put(FX + j + d, FY - 3, BONE[3]) for d in (-1, 1)]
    if v: [c.put(FX + j + d, FY - 7, hexc('#b8a0ff')) for d in (-2, 2)]
def fx_icicle(c, f, v):   # what comes off the roof: falling, then broken
    if v: rubble_at(c, ICE, f); return
    y = FY - 20 + f * 4; c.solid(rows(FX, y, [6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1]), ICE, 0); c.rect(FX - 1, y - 5, 1, 4, ICE[2]); c.rect(FX + 2, y - 7, 1, 5, ICE[2])
def fx_boulder(c, f, v):
    if v: rubble_at(c, ROCK, f); return
    y = FY - 16 + f * 3; c.part(disc(FX - .5, y, 6, 5.4), ROCK, grain=.15); c.crack(FX - 1, y - 3, 5, ROCK[4]); c.rect(FX - 3, y - 11, 1, 4, ROCK[2]); c.rect(FX + 3, y - 10, 1, 3, ROCK[2])
def rubble_at(c, pal, f):
    for i in range(6): t = i * 1.05 + .3; c.part(disc(FX + math.cos(t) * (4 + f * 1.6), FY - 2 + math.sin(t) * 2 - (3, 5, 3, 0)[f] * (i % 2), 2.4 - (i % 3) * .5), pal, grain=0)
NIGHT = ramp('#b49cf4', '#6a54b4', '#3a2c74', '#221848', '#120c2a')
def fx_dark(c, f, v):   # a hand of the dark come up out of the floor: reaching, open, closing
    h, lean = (6, 13, 17, 12)[f], (1 if v else -1); top = FY - h
    c.solid(disc(FX - .5, FY - .5, 6, 2), [NIGHT[3]] * 5, 0)
    c.solid({(round(FX + lean * math.sin((FY - y) / 6) * 1.6 + d), y) for y in range(top, FY + 1) for d in range(-2 - (y > FY - 3), 2 + (y > FY - 3))}, NIGHT, 0)
    x = round(FX + lean * math.sin(h / 6) * 1.6); c.solid(disc(x - .5, top, 3.6, 2.8), NIGHT, 0)
    for i, d in enumerate((-4, -1, 2, 4)):   # its fingers, spread as it reaches and hooked as it closes
        n = (3, 5, 6, 4)[f] - (i in (0, 3)); s = (0.3, 0.7, 0.5, -0.2)[f] * (d / 2)
        c.line(x + d * .8, top - 1, x + d + s, top - 1 - n, NIGHT[1], 2); c.put(round(x + d + s), top - 2 - n, NIGHT[0]); c.put(round(x + d * .8), top - 2, NIGHT[0])
EFFECTS = [('flame', fx_flame), ('steam', fx_steam), ('crest', fx_crest), ('tide', fx_tide), ('bone', fx_bone), ('spear', fx_spear), ('thorn', fx_thorn), ('grave', fx_grave), ('moss', fx_moss), ('wasps', fx_wasps), ('light', fx_light), ('bones', fx_bones), ('icicle', fx_icicle), ('boulder', fx_boulder), ('linkFlat', None), ('linkEdge', None), ('shackle', fx_shackle), ('dark', fx_dark)]
BARE = {'wasps', 'light', 'crest', 'steam', 'flame', 'tide'}   # light and air: no dark edge

def cells():
    a, b = [], []
    for n, (name, fn) in enumerate(PIECES):
        for s in range(5): c = Cell(W, H, n * 31 + 5); fn(c, s); name == 'tombking' or c.outline(bottom=False); a.append(c)
    for n, (name, fn) in enumerate(EFFECTS):
        for k in range(8):
            c = Cell(S, S, n * 17 + 3)
            if fn: fn(c, k % 4, k // 4)
            else: turned(c, k, name == 'linkFlat')
            if name not in BARE: c.outline()
            b.append(c)
    return a, b
if __name__ == '__main__':
    if '--names' in sys.argv: print([n for n, _ in PIECES]); print([n for n, _ in EFFECTS]); sys.exit()
    out = sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites'; a, b = cells(); A, B = sheet(a, 5, W, H), sheet(b, 8, S, S)
    save_sheet(A, os.path.join(out, 'lair.png')); save_sheet(B, os.path.join(out, 'lair-fx.png'))
    if len(sys.argv) > 2:
        pv = Image.new('RGBA', (W * 10 + S * 16, H * 5), (0, 0, 0, 0)); pv.paste(A.crop((0, 0, W * 5, H * 5)), (0, 0)); pv.paste(A.crop((0, H * 5, W * 5, H * 10)), (W * 5, 0))
        pv.paste(B.crop((0, 0, S * 8, S * 9)), (W * 10, 0)); pv.paste(B.crop((0, S * 9, S * 8, S * 18)), (W * 10 + S * 8, 0)); preview(pv, sys.argv[2], 2 if '--small' in sys.argv else 3, (62, 60, 66))
