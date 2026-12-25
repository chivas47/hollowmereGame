# Builds assets/sprites/wallpapers.png, floors.png and room-shell.png (v220, 272): python3 tools/sprites/rooms.py assets/sprites [preview.png]
# Layout (assets/sprites/README.md): 16x16 swatches in one row, in catalogue order (WALLPAPERS and FLOORS in
# src/data/furniture.js, read from there, so a new swatch is drawn without changing this file). Colours are drawn in.
# Swatches repeat edge to edge, so they are not outlined. A wallpaper is three rows of the sheet (272): the face of a low
# wall (paper shaded under the ceiling, skirting at the foot), then a tall wall's upper half (a cornice, no skirting) and
# its lower half (paper running on from the upper, the skirting).
# room-shell.png (272): what every room indoors is built of, ten frames: see SHELL below.
# Each pattern is drawn from the swatch's base and accent, with a lit and a shaded tone of each.
import re, sys
from PIL import Image
from artsrc import save_sheet

OUT = sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites'
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def tone(c, k): return tuple(max(0, min(255, round(v * k if k < 1 else v + (255 - v) * (k - 1)))) for v in c)
def mix(a, b, t): return tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def noise(x, y, n): return ((x * 7 + y * 13 + x * y * 5) ^ (x * 3 + 11)) % n   # repeatable speckle, the same every build

def swatches(name):
    src = open('src/data/furniture.js').read()
    block = src[src.index(f'export const {name} = ['):]
    block = block[:block.index('].map(')]
    return re.findall(r"\['([^']+)', '(#[0-9a-f]{6})', '(#[0-9a-f]{6})', '(\w+)'\]", block)

# ---- walls ----
LOW, UPPER, LOWER = 0, 1, 2
def wall(base, acc, pat, part=LOW):
    B, A = hexc(base), hexc(acc)
    Bh, Bl, Ah, Al = tone(B, 1.12), tone(B, 0.9), tone(A, 1.15), tone(A, 0.85)
    px = {}
    for y in range(16 if part == UPPER else 13):
        for x in range(16):
            c = B
            if pat == 'plain':
                n = noise(x, y, 17)
                c = Bh if n == 0 else Bl if n == 1 else B
            elif pat == 'stripe':
                c = A if x % 8 in (3, 4) else Al if x % 8 == 5 else Bh if x % 8 == 0 else B
            elif pat == 'dots':   # a small four-petal flower on a half-drop grid, a seed dot between
                for cx, cy in ((4, 3), (12, 9)) if part == LOW else ((4, 7), (12, 15), (12, -1)):
                    d = abs(x - cx) + abs(y - cy)
                    if d == 0: c = Ah
                    elif d == 1: c = A
                for cx, cy in ((12, 3), (4, 9)) if part == LOW else ((12, 7), (4, 15)):
                    if (x, y) == (cx, cy): c = Al
            elif pat == 'check':   # 4-wide squares, lit on top
                on = (x // 4 + y // 4) % 2
                c = (Ah if y % 4 == 0 else A) if on else (Bh if y % 4 == 0 else B)
            elif pat == 'boards':   # upright boards, 4 wide: a lit left edge, a dark seam, a nail head under the rail
                c = Al if x % 4 == 3 else Bh if x % 4 == 0 else (Bl if noise(x, y, 9) == 0 else B)
                if part == LOW and y == 2 and x % 4 == 1: c = Al
            elif pat == 'brick':   # bricks 3 high and 8 long on pale mortar, every other course offset
                m = tone(mix(B, (200, 190, 175), 0.55), 1.0)
                row, off = y // 4, (4 if (y // 4) % 2 else 0)
                if y % 4 == 3 or (x + off) % 8 == 7: c = m
                elif y % 4 == 0: c = Bh
                elif noise((x + off) // 8, row, 3) == 0: c = A
            elif pat == 'sprig':   # a stem of leaves, two to a swatch on a half-drop
                for sx, sy in ((4, 1), (12, 7)):
                    dx, dy = x - sx, y - sy
                    if dx == 0 and 1 <= dy <= 5: c = Al
                    if (dx, dy) in ((-1, 2), (1, 3), (-1, 4), (1, 5)): c = A
                    if (dx, dy) in ((-2, 1), (2, 2), (-2, 3), (2, 4)): c = Ah
                    if (dx, dy) == (0, 0): c = A
            if part == LOW: c = tone(c, (0.82, 0.92)[y]) if y < 2 else c   # shade under the ceiling
            elif part == UPPER and y < 5: c = (hexc('#3f2c1c'), hexc('#c9a06a'), hexc('#8a5a32'), tone(c, 0.74), tone(c, 0.88))[y]   # the cornice and its shadow
            px[(x, y)] = c
    if part == UPPER: return px
    for x in range(16):   # skirting: a lit lip, the board, its shadow on the floor line
        px[(x, 13)] = hexc('#c9a06a') if x % 8 else hexc('#a5753f')
        px[(x, 14)] = hexc('#8a5a32') if (x + 3) % 8 else hexc('#6e4626')
        px[(x, 15)] = hexc('#3f3226')
    return px

# ---- floors ----
def floor(base, acc, pat):
    B, A = hexc(base), hexc(acc)
    Bh, Bl, Ah, Al = tone(B, 1.12), tone(B, 0.9), tone(A, 1.15), tone(A, 0.85)
    px = {}
    for y in range(16):
        for x in range(16):
            c = B
            if pat == 'boards':   # planks 4 high: a lit top, a dark seam under, grain, and butt joints that do not line up
                p, r = y // 4, y % 4
                joint = (5, 12, 2, 9)[p]
                if r == 3: c = A
                elif x == joint: c = A
                elif x == (joint + 1) % 16: c = Bh
                elif r == 0: c = Bh
                elif noise(x // 3, y, 5) == 0: c = Bl
            elif pat == 'tiles':   # 8x8 tiles in grout, each with a lit top-left and a shaded bottom-right
                gx, gy = x % 8, y % 8
                if gx == 7 or gy == 7: c = A
                elif gx == 0 or gy == 0: c = Bh
                elif gx == 6 or gy == 6: c = Bl
                elif noise(x, y, 13) == 0: c = Bl
            elif pat == 'check':   # 8x8 squares, bevelled
                on = (x // 8 + y // 8) % 2
                C, H, L = (A, Ah, Al) if on else (B, Bh, Bl)
                gx, gy = x % 8, y % 8
                c = H if gx == 0 or gy == 0 else L if gx == 7 or gy == 7 else C
            elif pat == 'weave':   # basket weave: 4x4 blocks of three strands, laid across and along in turn
                bx, by, gx, gy = x // 4, y // 4, x % 4, y % 4
                along = (bx + by) % 2
                s = gy if along else gx   # which strand
                k = gx if along else gy   # how far along it
                c = Al if s == 3 else Bh if s == 0 else B
                if s != 3 and k == 3: c = Bl
            px[(x, y)] = c
    return px

def sheet(name, draw, path):
    sw = swatches(name)
    rows = [draw] if draw is floor else [lambda *a, k=k: wall(*a, k) for k in (LOW, UPPER, LOWER)]
    img = Image.new('RGBA', (16 * len(sw), 16 * len(rows)), (0, 0, 0, 0))
    for n, (_, base, acc, pat) in enumerate(sw):
        for k, row in enumerate(rows):
            for (x, y), c in row(base, acc, pat).items(): img.putpixel((n * 16 + x, k * 16 + y), c + (255,))
    save_sheet(img, path)
    return img

# ---- the shell: wall tops, door frames, thresholds, the doormat, shade in the corners ----
# The first five are the top of a wall, seen from above, used by the quarter (render/rooms.js): each 8 x 8 quarter of a
# wall's top comes from the same quarter of `fill` (wall all round), `sides` (a room beside it), `ends` (a room above or
# below it), `outer` (both) or `inner` (a room only across the corner).
SHELL = ['fill', 'sides', 'ends', 'outer', 'inner', 'jambs', 'sill', 'step', 'mat', 'shade']
def shell():
    img = Image.new('RGBA', (16 * len(SHELL), 16), (0, 0, 0, 0))
    rail = [hexc(c) for c in ('#b08a5c', '#8a6440', '#5c4028', '#2e2118')]   # the moulding along a wall's edge, from the room in
    def fill(x, y): return hexc('#433225') if noise(x, y, 23) else hexc('#4c3a2b')
    def put(name, f):
        for y in range(16):
            for x in range(16):
                c = f(x, y)
                if c: img.putpixel((SHELL.index(name) * 16 + x, y), c if len(c) == 4 else c + (255,))
    near = lambda v: min(v, 15 - v)
    edge = lambda d, x, y: rail[d] if d < 4 else fill(x, y)
    put('fill', fill)
    put('sides', lambda x, y: edge(near(x), x, y))
    put('ends', lambda x, y: edge(near(y), x, y))
    put('outer', lambda x, y: edge(min(near(x), near(y)), x, y))
    put('inner', lambda x, y: edge(max(near(x), near(y)), x, y))
    # over the wallpaper above a doorway in a side wall: a post at each end under a lintel
    post = [hexc(c) for c in ('#5c4028', '#b08a5c', '#8a6440')]
    put('jambs', lambda x, y: post[near(x)] if near(x) < 3 else {13: hexc('#8a6440'), 14: hexc('#b08a5c'), 15: hexc('#2e2118')}.get(y) or ((0, 0, 0, 46) if near(x) == 3 else None))
    board = lambda i, k: hexc(('#c9a06a', '#a5753f', '#6e4626')[i]) if k % 16 not in (3, 12) or i else hexc('#8a5a32')
    put('sill', lambda x, y: board(y - 13, x) if y >= 13 else None)   # a threshold where a doorway goes up or down
    put('step', lambda x, y: board(x - 13, y) if x >= 13 else None)   # and where one goes through a side wall
    def mat(x, y):   # coir, bound in dark red, worn pale where feet land
        if not (1 <= x <= 14 and 2 <= y <= 13): return None
        if x in (1, 14) and y in (2, 13): return None
        if y == 13: return hexc('#4a1f18')
        if x in (1, 14) or y in (2, 12): return hexc('#7a3226')
        if x in (2, 13) or y in (3, 11): return hexc('#b5543c')
        if 5 <= x <= 10 and 6 <= y <= 8 and (x + y) % 2: return hexc('#dcb884')
        return hexc('#c79a5e') if (x + y) % 2 else hexc('#a87a44')
    put('mat', mat)
    put('shade', lambda x, y: (0, 0, 0, (64, 38, 18)[near(x)]) if near(x) < 3 else None)   # where a floor or a wall face meets a side wall
    save_sheet(img, f'{OUT}/room-shell.png')
    return img

shell()
walls = sheet('WALLPAPERS', wall, f'{OUT}/wallpapers.png')
floors = sheet('FLOORS', floor, f'{OUT}/floors.png')

if len(sys.argv) > 2:   # each swatch tiled 2x2 (wallpapers 2 across), to check the seams
    prev = Image.new('RGBA', (walls.width // 16 * 36, 32 + 4 + 32), (60, 50, 40, 255))
    for n in range(walls.width // 16):
        w = walls.crop((n * 16, 16, n * 16 + 16, 48))
        for k in range(2): prev.alpha_composite(w, (n * 36 + k * 16, 0))
    for n in range(floors.width // 16):
        f = floors.crop((n * 16, 0, n * 16 + 16, 16))
        for k in range(4): prev.alpha_composite(f, (n * 36 + (k % 2) * 16, 36 + (k // 2) * 16))
    prev.resize((prev.width * 5, prev.height * 5), Image.NEAREST).save(sys.argv[2])
