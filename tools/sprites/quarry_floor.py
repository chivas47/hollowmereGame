# Draws the first picture of the quarry's floor (roadmap 315): python3 tools/sprites/quarry_floor.py
# It is an ordinary painting, assets/sprites/quarry-floor.png, from then on: paint over it, keep its size, run
# build_art.py. This script keeps one you have painted since (artsrc.save_sheet). What it holds: art/README.md, "The
# quarry's floor"; the game lays it from src/data/quarryFloor.js.
#
#   384 x 512: the whole pit as you see it, 24 x 16 tiles, bare; under it the same in winter
import math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import save_sheet

W, H, OUT = 384, 256, 'assets/sprites/quarry-floor.png'
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
STONE = [hx(c) for c in ('#5a544c', '#6f685e', '#807970', '#8c857a', '#968e83', '#a0988c', '#aca497', '#bdb5a7')]   # the walls' greys (render/quarryWall.js FACE), closer together
SNOW = [hx(c) for c in ('#6f7780', '#8d979f', '#a9b4bb', '#bcc7cd', '#ccd5da', '#d9e1e5', '#e6ecee', '#f4f7f8')]
DUST = [hx(c) for c in ('#766a59', '#8b7e6b', '#a09280', '#ab9d8a', '#b6a894')]   # where the carts run, ground to grit

def rnd(x, y, s=0):   # 0 to 1, the same every run
    n = (int(x) * 374761393 + int(y) * 668265263 + s * 1442695041) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535
def noise(size, s, tall=None):   # smooth ups and downs over the whole pit, `size` px across (tall: down), 0 to 1
    tall = tall or size; cx, cy = W // size + 3, H // tall + 3
    g = np.array([[rnd(i, j, s) for i in range(cx)] for j in range(cy)])
    x, y = np.arange(W) / size, np.arange(H) / tall; i, j = x.astype(int), y.astype(int); e = lambda t: t * t * (3 - 2 * t)
    a, b = e(x - i)[None, :], e(y - j)[:, None]
    return (g[np.ix_(j, i)] * (1 - a) + g[np.ix_(j, i + 1)] * a) * (1 - b) + (g[np.ix_(j + 1, i)] * (1 - a) + g[np.ix_(j + 1, i + 1)] * a) * b

# Where stone was cut: a grid of blocks each, its corner at x, y; the columns' widths and the rows' heights in px; and how
# far down each block is, in steps: . never cut, 1 lifted out, 2 one more taken from under it.
BEDS = [
    (22, 8, (30, 22, 34, 26), (24, 20, 26), ('1121', '121.', '.1..')),
    (146, 8, (24, 32, 20), (22, 24), ('121', '.1.')),
    (278, 8, (26, 22, 34, 14), (20, 28, 22, 24), ('..11', '1121', '.122', '..11')),
    (40, 168, (32, 24, 30), (22, 26, 20), ('.11', '121', '11.')),
    (166, 182, (28, 36, 22, 30), (24, 22, 20), ('11..', '1221', '.111')),
    (318, 176, (22, 30), (26, 20, 24), ('.1', '12', '11')),
]
# The carts' ways from the gate (0, 120) to the faces they were loaded at, as points a curve runs through.
WAYS = [[(-20, 120), (60, 120), (130, 112), (190, 96), (236, 62), (250, 14)], [(96, 118), (150, 130), (220, 146), (290, 150), (384, 140)]]

def curve(pts):
    out = []
    for k in range(len(pts) - 1):
        p = [pts[max(0, k - 1)], pts[k], pts[k + 1], pts[min(len(pts) - 1, k + 2)]]
        for n in range(60):
            t = n / 60
            out.append(tuple(0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * t + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * t * t + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * t ** 3) for d in (0, 1)))
    return np.array(out)

def floor():
    X, Y = np.meshgrid(np.arange(W), np.arange(H)); checker = ((X + Y) % 2) * 0.12
    grain = np.array([[rnd(x, y, 5) for x in range(W)] for y in range(H)])
    lump = noise(46, 1) * 0.6 + noise(17, 2) * 0.4
    tone = np.clip(np.floor(3 + (lump - 0.28) * 4.4 + checker), 3, 5).astype(int)   # weathered stone, in broad patches
    layer = noise(70, 3, 9); tone[(layer > 0.71) & (layer < 0.75)] -= 1           # its grain, running across the pit
    dust = np.zeros((H, W), int) - 1; fresh = np.zeros((H, W))                       # fresh: what the snow has not settled on

    # beds: each step down has a lip in shade on its north and west and a lit brink on the south and east; the channels the
    # masons cut round a block, where it met one as deep; saw marks on some
    depth = np.zeros((H, W), int); cell = np.zeros((H, W), int); wx = np.rint(noise(15, 7) * 5 - 2.5).astype(int); wy = np.rint(noise(15, 8) * 5 - 2.5).astype(int); chip = noise(7, 9) * 5
    for n, (x, y, cols, rows, plan) in enumerate(BEDS):
        cx, cy = x + np.cumsum((0,) + cols), y + np.cumsum((0,) + rows)
        for q, line in enumerate(plan):
            for c, ch in enumerate(line):
                if ch == '.': continue
                m = (X + wx >= cx[c]) & (X + wx < cx[c + 1]) & (Y + wy >= cy[q]) & (Y + wy < cy[q + 1])
                depth[m] = int(ch); cell[m] = n * 100 + q * 10 + c + 1
    for _ in range(2):   # its corners broken off
        around = sum(np.roll(depth, (b, a), (0, 1)) >= np.maximum(depth, 1) for a in (-2, 0, 2) for b in (-2, 0, 2)); gone = (depth > 0) & (around < 5) & (chip > 1.2); depth[gone] -= 1
    cell[depth == 0] = 0
    up = lambda k: np.roll(depth, k, 0); left = lambda k: np.roll(depth, k, 1); worn = noise(13, 11)
    cut = depth > 0
    tone[cut] = np.where(lump[cut] * 0.7 + checker[cut] > 0.38, 6, 5)   # fresh stone is paler than what has weathered
    tone[depth == 2] = np.where(lump[depth == 2] + checker[depth == 2] > 0.52, 4, 3)
    saw = cut & (cell % 3 == 1) & ((X + Y * 2) % 11 == 0) & (worn < 0.6); tone[saw] -= 1
    seam = cut & (((cell != np.roll(cell, 1, 0)) & (depth == up(1))) | ((cell != np.roll(cell, 1, 1)) & (depth == left(1)))) & (worn > 0.34)
    tone[seam] = 3; lit = np.roll(seam, (1, 1), (0, 1)) & cut & ~seam; tone[lit] = 7
    tone[(left(4) < depth) | (up(7) < depth)] = 3; tone[(left(3) < depth) | (up(5) < depth)] = 2; tone[(left(1) < depth) | (up(3) < depth)] = 1; tone[up(1) < depth] = 0
    brink = (np.roll(depth, -1, 0) > depth) | (np.roll(depth, -1, 1) > depth) ; tone[brink] = 6
    tone[(up(1) > depth) | (left(1) > depth)] = 7
    fresh[(up(4) < depth) | (left(2) < depth)] = 1

    # cracks that wander off across the bare stone
    for n in range(15):
        x, y, a = 20 + rnd(n, 1, 21) * 344, 20 + rnd(n, 2, 21) * 220, rnd(n, 3, 21) * math.tau
        for k in range(int(12 + rnd(n, 4, 21) * 26)):
            a += (rnd(n, k, 22) - 0.5) * 1.1; x += math.cos(a); y += math.sin(a) * 0.8; i, j = int(x), int(y)
            if 0 < i < W - 1 and 0 < j < H - 1 and rnd(n, k, 23) > 0.1:
                tone[j, i] = 2 if tone[j, i] > 2 else tone[j, i]
                if tone[j + 1, i] in (4, 5): tone[j + 1, i] += 1

    # the carts' ways: grit ground over the stone, two ruts in it
    for w, pts in enumerate(WAYS):
        p = curve(pts); far = np.full((H, W), 1e9); side = np.zeros((H, W)); run = np.zeros((H, W))
        for k in range(len(p) - 1):
            v = p[k + 1] - p[k]; L = np.hypot(*v) or 1; q = np.hypot(X - p[k][0], Y - p[k][1]); m = q < far
            far[m] = q[m]; side[m] = ((X[m] - p[k][0]) * -v[1] + (Y[m] - p[k][1]) * v[0]) / L; run[m] = k
        wide = 13 + noise(21, 31 + w) * 7 - 3.5; grit = (far < wide - 3) | ((far < wide + 3) & (grain > (far - wide + 3) / 6))
        dust[grit] = np.clip(np.floor(1.7 + (lump[grit] + noise(8, 33)[grit] * 0.5) * 1.7 + checker[grit]), 2, 4)
        for off in (-6, 6):   # a second way's ruts begin where it has left the first
            r = np.abs(side - off + (noise(19, 35)[...] - 0.5) * 2); keep = (noise(24, 37 + off) > 0.22) & ((w == 0) | (run > 62))
            dust[grit & (r < 1.6) & keep] = 1; dust[grit & (r < 0.7) & keep] = 0
            lit = np.roll((r < 1.6) & keep, 1, 0) & ~((r < 1.6) & keep); dust[grit & lit] = 4
            fresh[grit & (r < 1.6)] = 1
        fresh[grit & (grain > 0.62)] = 1

    bare = np.array(STONE)[np.clip(tone, 0, 7)]; bare[dust >= 0] = np.array(DUST)[dust[dust >= 0]]
    # snow: it fills the open stone, thins on the ways and under the lips, and lies deepest where the wind leaves it
    deep = noise(38, 41) * 0.65 + noise(12, 42) * 0.35
    s = np.clip(np.floor(5 + (deep - 0.35) * 4 + checker), 5, 7).astype(int); s[tone <= 2] = 3; s[tone == 1] = 2; s[tone == 0] = 1; s[(tone == 7)] = 7
    s[(dust >= 2)] = np.clip(s[dust >= 2] - 1, 4, 6); s[dust == 1] = 3; s[dust == 0] = 1
    cold = np.array(SNOW)[s]; blown = (deep + (grain - 0.5) * 0.05 < 0.29) & (dust < 0) & (fresh == 0); cold[blown] = (np.array(STONE)[np.clip(tone, 2, 6)][blown] * 0.75 + np.array(SNOW[4]) * 0.25)

    # chips: broken stone, thick at the foot of the walls and round the beds, a few anywhere
    for n in range(900):
        x, y = int(rnd(n, 1, 51) * W), int(rnd(n, 2, 51) * H); wall = min(x - 12, W - 13 - x, y - 13, H - 13 - y)
        bed = 0 if depth[max(0, y - 6):y + 7, max(0, x - 6):x + 7].any() else 9
        if wall < 0 or dust[y, x] >= 0 or rnd(n, 3, 51) > (0.55 if wall < 9 else 0.3 if wall < 20 else 0.4 if bed < 5 else 0.12): continue
        big = 1 + (rnd(n, 4, 51) > 0.55) + (rnd(n, 5, 51) > 0.85 and wall < 20); hue = 5 + int(rnd(n, 6, 51) * 2)
        for j in range(big + 1):
            for i in range(big + 1 + (big > 1)):
                a, b = x + i, y + j
                if a >= W or b >= H or (big > 1 and j == 0 and i in (0, big + 1)): continue
                t = 1 if j == big else 7 if j == 0 or (i == 0 and big > 1) else hue - 1
                bare[b, a] = STONE[t]; cold[b, a] = STONE[1] if j == big else SNOW[7] if j == 0 else STONE[3]
    return Image.fromarray(np.concatenate([bare, cold]).astype('uint8'), 'RGB').convert('RGBA')

if __name__ == '__main__': save_sheet(floor(), OUT)
