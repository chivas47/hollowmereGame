# 303: first drafts of the town's shops, one front each: art/buildings/storefront.<shop>.png, four frames (summer, winter,
# what is lit at night, marks), as art/README.md "Buildings" says. Painted by hand after: a picture painted since is kept.
#   python3 tools/sprites/shopfronts_draft.py [store smithy ...] [--overwrite-painted]     then building_sheet.py
#
# (0, 0) is the corner of the building's first tile. Its walls stand on x 0 to 47, y 8 to 31, the door on x 17 to 30, as
# every shop's do: people walk up to it, so only what is above and around the door is each shop's own.
import os, random, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from artsrc import save_sheet
from carve import hexc, mix, ramp, box, disc, poly, INK, STONE, SLATE, IRON, WOOD, GOLD

W, H, LEFT, TOP = 80, 96, 16, 48
SNOW = ramp('#ffffff', '#eef4fb', '#d6e4f0', '#b4c8dc', '#8fa8c4')
CREAM = ramp('#fff8e6', '#f3e6c6', '#e4d1a7', '#c2a87c', '#8f7654')
RED = ramp('#e8705a', '#cf4a3c', '#b03430', '#842428', '#5a1a22')
BARN = ramp('#d06a4c', '#b84c3a', '#9a3a32', '#742a2c', '#4c1c24')
WHITE = ramp('#ffffff', '#f4efe4', '#dcd4c6', '#b4aa9c', '#857c72')
HONEY = ramp('#f0c988', '#dba964', '#bd8748', '#936234', '#623f26')
PINE = ramp('#8fae62', '#6b9050', '#4e7443', '#375738', '#243c2c')
ROCK = ramp('#c4c0ba', '#a09c98', '#807c7c', '#605c62', '#403e48')
BRICK = ramp('#d08a68', '#b56a4e', '#97523e', '#733c32', '#4a2828')
STRAW = ramp('#fff0a0', '#f0d068', '#d8ac44', '#aa7e30', '#745422')
SOOT = ramp('#6e6862', '#4e4844', '#38322f', '#262120', '#181416')
GLASS = [hexc(c) for c in ('#e4f4fb', '#8fc8e8', '#5e9cc4', '#3f6f98')]
LIT, WARM, FIRE = hexc('#ffd98a'), hexc('#f0b050'), hexc('#ff8a34')

class Front:
    """a building's picture in one season; lit: what glows at night, marks: what moves on it"""
    def __init__(s, snow): s.px, s.lit, s.pane, s.marks, s.snow, s.R = {}, {}, {}, {}, snow, random.Random(303)
    def put(s, x, y, c): s.px[(x, y)] = c
    def fill(s, mask, c):
        for q in mask: s.px[q] = c
    # ---- what walls are made of ----
    def boards(s, mask, pal, lap=3, y0=0):
        """boards laid along: each lit on its upper edge, dark under its lap, here and there a joint"""
        for x, y in mask:
            r, n = (y - y0) % lap, (y - y0) // lap
            s.put(x, y, pal[1] if r == 0 else pal[3] if r == lap - 1 else pal[2])
            if (x * 7 + n * 23) % 41 == 0 and r != lap - 1: s.put(x, y, pal[3])
    def planks(s, mask, pal, w=4, x0=0):
        """boards on end"""
        for x, y in mask:
            r, n = (x - x0) % w, (x - x0) // w
            c = pal[1] if r == 0 else pal[3] if r == w - 1 else pal[2]
            if r not in (0, w - 1) and (y * 5 + n * 17) % 23 < 2: c = mix(pal[2], pal[3], 0.5)
            s.put(x, y, c)
    def masonry(s, mask, pal, mortar, w=6, h=4, rough=True):
        """stones in courses, each its own tone and lit from the top left"""
        tone = {}
        for x, y in mask:
            row = y // h; off = (row % 2) * (w // 2) + (row * 5 % 3 if rough else 0); col = (x + off) // w
            r, q = (x + off) % w, y % h
            k = tone.setdefault((row, col), s.R.choice((0, 0.12, 0.25, -0.12) if rough else (0, 0, 0.15, -0.1)))
            c = mix(pal[2], pal[1] if k < 0 else pal[3], abs(k) * 2)
            if q == h - 1 or r == w - 1: c = mortar
            elif q == 0 or r == 0: c = mix(c, pal[0], 0.35)
            elif q == h - 2: c = mix(c, pal[4], 0.22)
            s.put(x, y, c)
    def tiles(s, mask, pal, w=4, h=3):
        """a roof in courses, darker down its right"""
        xs = [x for x, _ in mask]; lo, hi = min(xs), max(xs); tone = {}
        for x, y in mask:
            row = y // h; r, q = (x + (row % 2) * (w // 2)) % w, y % h; col = (x + (row % 2) * (w // 2)) // w
            k = tone.setdefault((row, col), s.R.choice((-0.2, 0, 0, 0.2)))
            c = mix(pal[2], pal[1] if k < 0 else pal[3], abs(k) * 1.6)
            if q == h - 1: c = pal[3]
            elif q == 0: c = mix(c, pal[0], 0.28)
            if r == w - 1: c = mix(c, pal[4], 0.45)
            s.put(x, y, mix(c, pal[4], 0.28 * max(0, (x - lo) / max(1, hi - lo) - 0.55) * 2))
    def trim(s, x, y, w, h, pal):
        """a beam or a board edge on: lit above and left, dark below"""
        for i, j in box(x, y, w, h): s.put(i, j, pal[0] if (j == y and h > 1) or (i == x and w > 1 and h > w) else pal[3] if (j == y + h - 1 and h > 1) or (i == x + w - 1 and h > w and w > 1) else pal[1])
    # ---- what every shop has ----
    def door(s, pal, knob=GOLD, glass=False, frame=None):
        frame = frame or pal
        s.fill(box(17, 18, 14, 12), frame[4]); s.fill(box(18, 19, 12, 11), pal[2])
        for i, j in box(18, 19, 12, 11): 
            if i == 18: s.put(i, j, pal[1])
            if i == 29: s.put(i, j, pal[3])
        for y in (20, 25):
            for x in (20, 25):
                s.fill(box(x, y, 3, 4), pal[3]); s.fill(box(x, y, 3, 1), pal[4]); s.fill(box(x, y + 3, 3, 1), pal[1])
        if glass:
            for x in (20, 25): s.fill(box(x, 20, 3, 4), GLASS[1]); s.put(x, 20, GLASS[0]); s.fill(box(x, 23, 3, 1), GLASS[2])
        s.put(28, 24, knob[0]); s.put(28, 25, knob[2])
        s.fill(box(17, 30, 14, 1), STONE[1]); s.fill(box(17, 31, 14, 1), STONE[2]); s.put(17, 31, STONE[3]); s.put(30, 31, STONE[3])
    def window(s, x, y, w, h, frame, bars=(), sill=True, cross=None):
        """glass x, y, w, h in a frame a pixel wide; bars: columns of it that are wood; lit at night as one pane"""
        s.fill(box(x - 1, y - 1, w + 2, h + 2), frame[1]); s.fill(box(x - 1, y - 1, w + 2, 1), frame[3])
        for i, j in box(x, y, w, h):
            c = GLASS[1] if j - y < h * 0.55 else GLASS[2]
            if (i - x) + (j - y) in (2, 3) and j - y < h - 1: c = GLASS[0]
            if i - x in bars or j - y == cross: c = frame[1]
            s.put(i, j, c); s.pane[(i, j)] = c; s.lit[(i, j)] = mix(LIT, WARM, 0.8 if j - y >= h - 1 else 0.45 if i - x in bars or j - y == cross else 0)
        if sill: s.fill(box(x - 2, y + h + 1, w + 4, 1), frame[0]); s.ledge(x - 2, y + h, w + 4) if s.snow else None
    def glow(s, mask, k=0.35):
        """what stands in a lit window: lit itself, in its own colours"""
        for q in mask: s.lit[q] = mix(s.px[q], LIT, k); s.pane[q] = s.px[q]
    def seen(s):
        """what is lit, but for what something has been put in front of"""
        return {q: c for q, c in s.lit.items() if s.px.get(q) == s.pane[q]}
    def foot(s, pal, x0=1, x1=46):
        """the stones a wall stands on"""
        for x in range(x0, x1 + 1):
            if (x, 30) in s.px and 17 <= x <= 30: continue
            s.put(x, 30, pal[1] if x % 5 else pal[3]); s.put(x, 31, pal[3] if x % 5 else pal[4])
    def ledge(s, x, y, w):
        """snow lying along something"""
        for i in range(x, x + w): s.put(i, y, SNOW[1] if (i * 5) % 7 else SNOW[2])
    def cap(s, mask, deep=3, drip=True):
        """snow on whatever of a roof lies open to the sky"""
        if not s.snow: return
        for x in {x for x, _ in mask}:
            top = min(y for i, y in mask if i == x); n = deep + (x * 7 % 5 in (1, 3) if drip else 0)
            for d in range(n):
                if (x, top + d) in mask: s.put(x, top + d, SNOW[0] if d == 0 else SNOW[1] if d < n - 1 else SNOW[3])
    def shade(s, x0, x1, y, n=2, k=0.35):
        """the shadow eaves throw on the wall under them"""
        for j in range(n):
            for x in range(x0, x1 + 1):
                if (x, y + j) in s.px: s.px[(x, y + j)] = mix(s.px[(x, y + j)], INK, k * (1 - j / n))
    def stamp(s, x, y, text, pal):
        """letters: 0 to 4 a tone of pal; any other key of LETTERS"""
        for j, row in enumerate(text.strip('\n').split('\n')):
            for i, k in enumerate(row):
                if k in '. ': continue
                s.put(x + i, y + j, pal[int(k)] if k.isdigit() else LETTERS[k])
    def edge(s, k=0.62):
        """its outline: the pixels at its edge go dark in their own colour, but for snow and the foot"""
        snow = set(SNOW)
        rim = [(x, y) for x, y in s.px if y < 30 and any(q not in s.px for q in ((x - 1, y), (x + 1, y), (x, y - 1)))]
        for q in rim:
            if s.px[q] not in snow: s.px[q] = mix(s.px[q], INK, k)
    def image(s, layer):
        im = Image.new('RGBA', (W, H))
        for (x, y), c in layer.items():
            if 0 <= x + LEFT < W and 0 <= y + TOP < H: im.putpixel((x + LEFT, y + TOP), tuple(c) + (255,))
        return im

LETTERS = {k: hexc(v) for k, v in {'r': '#cf3f38', 'R': '#8f2630', 'o': '#ee8a34', 'O': '#b85a22', 'y': '#f4cc58', 'Y': '#c8922e', 'g': '#7ab648', 'G': '#467a34',
    'p': '#a25aa8', 'P': '#6e3678', 'w': '#fff8e6', 'W': '#d8cdb4', 'k': '#241c1e', 'K': '#4a3a32', 'b': '#5a8fc0', 'B': '#33587f', 'i': '#aab0ba', 'I': '#646a78',
    't': '#c89a62', 'T': '#8a5f38', 'c': '#eab890', 'f': '#ffe08a', 'F': '#ff8a34'}.items()}

# ---- Fenn's Provisions: a tall painted shop front, an awning over two windows full of goods, the morning's crates outside ----
def store(s):
    back = poly([(-1, 10), (6, -3), (42, -3), (49, 10)]); s.tiles(back, RED); s.cap(back)   # the roof, behind its front
    wall = box(1, 8, 46, 22) | box(4, -7, 40, 16) | box(12, -11, 24, 5) | box(17, -13, 14, 3)
    s.boards(wall, CREAM, 3, 1)
    for x, y, w in ((3, -8, 10), (35, -8, 10), (11, -12, 7), (30, -12, 7), (16, -14, 16)):   # the cornice, stepping up
        s.trim(x, y, w, 2, RED)
        if s.snow: s.ledge(x, y - 1, w)
    for x in (4, 42): s.trim(x, -6, 2, 15, CREAM)
    s.fill(box(8, -5, 32, 9), WOOD[4]); s.fill(box(9, -4, 30, 7), PINE[3]); s.fill(box(9, -4, 30, 1), PINE[2])   # the sign: what grows, in a row
    s.stamp(10, -4, '''
..g.g......g...........gg...
.ggGg..gg.gG...oo.g...gGg...
.wppw.g.ooog..yyoogG.rrgrr..
.pppP..ooOo..yyyoo...rrrrR..
..pP...oO...yYYo.....rRrR...
...P...O................R...''', CREAM)
    s.window(4, 19, 11, 7, WOOD, bars=(5,)); s.window(33, 19, 11, 7, WOOD, bars=(5,))
    s.stamp(4, 22, 'rr.oo.gg.yy\nrRroOogGgyY\nTTTTTTTTTTT\n'.strip(), WOOD); s.stamp(33, 22, 'bb.ww.pp.rr\nbBbwWwpPprR\nTTTTTTTTTTT', WOOD)
    s.glow(box(4, 22, 11, 3) | box(33, 22, 11, 3))
    s.door(ramp('#7ac0a0', '#4c9a80', '#357a68', '#255850', '#183a38'), glass=True)
    for x in range(1, 47):   # the awning, striped, scalloped
        red = (x - 1) // 4 % 2 == 0; pal = RED if red else WHITE; n = 6 + ((x - 1) % 4 in (1, 2))
        for j in range(n): s.put(x, 10 + j, pal[0] if j == 0 else pal[1] if j < 4 else pal[2] if j < 6 else pal[3])
        if s.snow: s.put(x, 9, SNOW[0]); s.put(x, 10, SNOW[1]); s.put(x, 11, SNOW[2] if x % 5 < 3 else s.px[(x, 11)])
    s.fill(box(1, 9 if not s.snow else 8, 46, 1), RED[4] if not s.snow else SNOW[0])
    s.shade(1, 46, 17, 2)
    s.foot(STONE)
    s.stamp(-1, 24, '''
.gg.gGg...
gGggGgGg..
tttttttt..
TtTtTtTt..
tttttttt..
TTTTTTTT..''' if not s.snow else '''
..........
wwwwwwww..
tttttttt..
TtTtTtTt..
tttttttt..
TTTTTTTT..''', WOOD)
    s.stamp(33, 25, '''
..oo.oo.......
.oOooOoo.rr.r.
tttttttttrRrRr
TtTtTtTtttttt.
tttttttttTtTt.
TTTTTTTTTTTTT.''', WOOD)

# ---- The Anvil: thick stone, a slate roof, an open forge on the left and the chimney over it ----
def smithy(s):
    stack = box(3, -15, 11, 16); s.masonry(stack, BRICK, BRICK[4], 5, 3, rough=False)
    s.trim(2, -16, 13, 3, ROCK); s.fill(box(5, -17, 7, 1), SOOT[3])
    if s.snow: s.ledge(2, -17, 3); s.ledge(12, -17, 3)
    s.marks[(8, -17)] = (255, 0, 255)
    roof = poly([(-2, 10), (14, -7), (43, -7), (50, 10)]) - stack; s.tiles(roof, SLATE, 5, 3)
    s.fill(box(-2, 9, 52, 2), SLATE[4]); s.fill(box(14, -7, 29, 1), SLATE[0]); s.cap(roof - box(-3, 9, 60, 3))
    if s.snow: s.ledge(-2, 8, 52); s.fill(box(-2, 9, 52, 1), SNOW[2])
    s.masonry(box(1, 11, 46, 19), ROCK, ROCK[4], 7, 4)
    s.shade(1, 46, 11, 3, 0.45)
    s.trim(16, 16, 16, 2, WOOD); s.door(ramp('#8a6a4c', '#6a4c36', '#4e3728', '#36261e', '#221816'), knob=IRON)
    for y in (21, 27): s.fill(box(18, y, 9, 1), IRON[2]); s.put(26, y, IRON[0])   # strap hinges
    # the forge: an arch, the fire in it, a hood and the anvil in front
    arch = {(x, y) for x, y in box(2, 14, 13, 16) if y > 18 or (x - 8) ** 2 / 42 + (y - 19) ** 2 / 26 <= 1}
    ring = {(x + a, y + b) for x, y in arch for a, b in ((1, 0), (-1, 0), (0, -1))} - arch
    s.fill({q for q in ring if q[1] < 30}, BRICK[1]); s.fill({q for q in ring if q[1] < 30 and (q[0] + q[1]) % 3 == 0}, BRICK[3])
    s.fill(arch, SOOT[3])
    for x, y in arch:
        d = ((x - 8) / 6) ** 2 + ((y - 25) / 5) ** 2
        if d < 1: s.put(x, y, mix(hexc('#ffb046'), SOOT[2], min(1, d ** 0.7)))
    s.stamp(4, 20, '''
....F....
..F.Ff...
..FfFfF..
.FFfffFF.
.FfffffF.
4o4oo4o44''', IRON)
    s.stamp(4, 26, '''
0000111..
.1222....
..23.....
.23334...''', IRON)
    for x, y in arch: q = (x, y); s.pane[q] = s.px[q]; s.lit[q] = s.px[q] if s.px[q][0] > 200 else mix(s.px[q], FIRE, 0.4 if y > 19 else 0.2)
    s.window(35, 18, 8, 6, WOOD, bars=(3,), cross=2)
    # the sign on two posts over the door, the quenching barrel, iron scrap
    for x in (18, 28): s.fill(box(x, 6, 2, 5), IRON[3])
    s.fill(box(15, -3, 18, 11), WOOD[4]); s.fill(box(16, -2, 16, 9), CREAM[1]); s.fill(box(16, 6, 16, 1), CREAM[3]); s.fill(box(16, -2, 1, 8), CREAM[0])
    s.stamp(17, -1, '''
.4333333333444
.3333333333333
..444333333...
.....3333.....
.....3334.....
...33333333...
...44444444...''', IRON)
    if s.snow: s.ledge(15, -4, 18)
    s.stamp(32, 26, 'TttttT\nI2222I\nTttTtT\nIIIIII\nTttTtT\nKTTTTK'.replace('2', 't'), WOOD); s.fill(box(33, 25, 4, 1), GLASS[2] if not s.snow else SNOW[1])
    s.stamp(40, 27, '.ii..\niiIIi\nIiiII\nIIIII', IRON)
    s.foot(ROCK)

# ---- Bram's Carpentry: raw timber, a steep gable showing its frame, a great saw over the door, planks and logs to hand ----
def carpenter(s):
    gable = {(x, y) for x, y in box(0, -14, 48, 26) if abs(x - 23.5) <= (y + 14) * 0.98 + 1}
    s.planks(gable, HONEY, 4, 1)
    s.boards(box(1, 11, 46, 19), HONEY, 4, 11)
    for y, a, b in ((10, 1, 46), (-2, 13, 34)): s.trim(a, y, b - a + 1, 2, WOOD)   # the frame
    s.trim(1, 12, 3, 18, WOOD); s.trim(44, 12, 3, 18, WOOD)
    s.shade(4, 43, 12, 1, 0.3)
    s.fill(box(20, -10, 8, 7), WOOD[4]); s.window(21, -9, 6, 5, WOOD, bars=(2,), sill=False)   # the loft
    roof = set()
    for x in range(-3, 51):   # the roof edge on, two thick boards of it, down past the walls
        y = round(abs(x - 23.5) * 0.98 - 17); roof |= {(x, y + j) for j in range(6)}
    roof = {q for q in roof if q[1] < 12}
    for x, y in roof:
        d = y - round(abs(x - 23.5) * 0.98 - 17); s.put(x, y, PINE[(1, 0, 1, 2, 3, 4)[d]])
    s.cap(roof)
    # the saw, as long as the front
    s.stamp(8, 1, '''
............................KKK.
iiiiiiiiiiiiiiiiiiiiiiiiiiiTttTK
0iiiiiiiiiiiiiiiiiiiiiiiiiiTkkTK
iiIiiiIiiiIiiiIiiiIiiiIiiiITkkTK
IkIIkIIkIIkIIkIIkIIkIIkIIkITttTK
.k..k..k..k..k..k..k..k..k..KKK.''', IRON)
    s.window(6, 17, 8, 7, WOOD, bars=(3,), cross=3); s.window(34, 17, 8, 7, WOOD, bars=(3,), cross=3)
    s.trim(16, 16, 16, 2, WOOD); s.door(ramp('#a8c070', '#7f9c50', '#5f7e40', '#456034', '#2c4028'))
    s.foot(STONE)
    for x, h, k in ((3, 17, 1), (0, 22, 0), (-3, 14, 1)):   # planks leaning on the corner
        for j in range(h):
            at = x + (j > h // 2)
            for d, t in enumerate((0, 1, 2)): s.put(at + d, 31 - j, HONEY[t + k] if j < h - 1 else HONEY[0])
            s.put(at + 3, 31 - j, WOOD[3])
    for x, y in ((38, 28), (42, 28), (46, 28), (40, 25), (44, 25)):   # logs, end on
        s.fill(disc(x, y + 1, 2.3), WOOD[3]); s.fill(disc(x, y + 1, 1.5), HONEY[1]); s.put(x, y + 1, HONEY[3]); s.put(x - 1, y, HONEY[0])
        if s.snow and y == 25: s.ledge(x - 1, y - 2, 3)

# ---- Tamsin's Ranch Supply: a barn's front, red boards and white trim, hay in the loft and feed by the door ----
def ranch(s):
    def half(y): return 9 + (y + 15) * 1.7 if y < -7 else 22.5 + (y + 7) * 0.22   # a barn roof's two slopes
    front = {(x, y) for x, y in box(-2, -15, 52, 26) if abs(x - 23.5) <= half(y)}
    s.planks((front | box(1, 8, 46, 22)) - {q for q in front if q[1] > 8 and not 1 <= q[0] <= 46}, BARN, 4, 0)
    roof = set()
    for y in range(-16, 11):
        for sg in (-1, 1):
            e = half(max(-15, y)) + 1
            for d in range(4 if y < -7 else 3): roof.add((round(23.5 + sg * (e - d)), y))
    roof |= {(x, y) for x, y in box(13, -18, 22, 4)}
    for x, y in roof: s.put(x, y, SLATE[1] if x < 24 and (x + y) % 5 else SLATE[2] if (x + y) % 5 else SLATE[3])
    s.cap(roof, 3)
    # the loft: its doors open, hay to the sill, a beam and hook over it
    s.fill(box(16, -10, 16, 11), WHITE[1]); s.fill(box(16, 0, 16, 1), WHITE[3]); s.fill(box(17, -9, 14, 9), SOOT[3])
    for x in range(17, 31):
        for y in range(-5 + (x * 5 % 7 > 3) - (20 < x < 28), 0): s.put(x, y, STRAW[(x * 3 + y * 5) % 7 // 2])
    s.trim(22, -13, 4, 2, WOOD); s.fill(box(24, -11, 1, 3), IRON[1]); s.put(25, -8, IRON[1]); s.put(24, -7, IRON[1])
    for x0 in (9, 33):   # the two leaves, laid back on the wall
        s.fill(box(x0, -9, 6, 10), WHITE[1]); s.planks(box(x0 + 1, -8, 4, 8), BARN, 2)
        s.fill(box(x0, -5, 6, 1), WHITE[1])
    s.fill(box(1, 9, 46, 2), WHITE[1]); s.fill(box(1, 10, 46, 1), WHITE[3])
    for x in (1, 45): s.fill(box(x, 11, 2, 19), WHITE[1]); s.fill(box(x + 1, 11, 1, 19), WHITE[2])
    s.shade(3, 44, 11, 2)
    # the sign: a hen and her egg
    s.fill(box(12, 2, 24, 9), WOOD[4]); s.fill(box(13, 3, 22, 7), PINE[3]); s.fill(box(13, 3, 22, 1), PINE[2])
    s.stamp(14, 3, '''
....r.....i........i
....wwy...wwwwwwwwkw
W..www....wkkwwkkwww
WwwwwR...wwwkwwkkwcc
.wwwW....w.wwwwwww..
..yy.......wW..wW...''', CREAM)
    if s.snow: s.ledge(12, 1, 24)
    s.window(6, 18, 8, 6, WHITE, bars=(3,), cross=2); s.window(34, 18, 8, 6, WHITE, bars=(3,), cross=2)
    s.door(BARN, frame=WHITE); s.fill(box(17, 18, 14, 1), WHITE[1]); s.fill(box(17, 18, 1, 12), WHITE[1]); s.fill(box(30, 18, 1, 12), WHITE[2])
    s.foot(STONE)
    for x, y in ((35, 26), (42, 26), (39, 21)):   # bales
        s.fill(box(x, y, 7, 5), STRAW[2]); s.fill(box(x, y, 7, 1), STRAW[0]); s.fill(box(x, y + 4, 7, 1), STRAW[3])
        for i in range(0, 7, 2): s.put(x + i, y + 2, STRAW[1])
        s.fill(box(x + 2, y, 1, 5), WOOD[2]); s.put(x + 6, y + 1, STRAW[3])
        if s.snow: s.ledge(x, y - (y == 21), 7 if y == 21 else 4 if x == 35 else 0)
    for x in (3, 8):   # milk cans
        s.stamp(x, 24, '.ii.\n.II.\niiII\n0iiI\n0iiI\niiiI\niiiI\nIIII', IRON)
        if s.snow: s.ledge(x + 1, 23, 2)

SHOPS = {'store': store, 'smithy': smithy, 'carpenter': carpenter, 'ranch': ranch}
def picture(name):
    out = Image.new('RGBA', (W * 4, H)); fronts = []
    for f, snow in enumerate((False, True)):
        s = Front(snow); SHOPS[name](s); s.edge(); fronts.append(s)
        im = s.image(s.px)
        for x in range(1, 47):   # its shadow at its foot
            if not im.getpixel((x + LEFT, 32 + TOP))[3]: im.putpixel((x + LEFT, 32 + TOP), (0, 0, 0, 77))
        out.paste(im, (f * W, 0))
    s = fronts[0]
    out.paste(s.image(s.seen()), (2 * W, 0)); out.paste(s.image(s.marks), (3 * W, 0))
    return out

if __name__ == '__main__':
    for name in [a for a in sys.argv[1:] if not a.startswith('--')] or SHOPS:
        save_sheet(picture(name), os.path.join('art', 'buildings', f'storefront.{name}.png'))
