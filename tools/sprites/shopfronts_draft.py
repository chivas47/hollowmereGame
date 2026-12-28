# 303: first drafts of the shops and public buildings, one front each: art/buildings/storefront.<shop>.png, four frames (summer, winter,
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
OAK = ramp('#9a6a44', '#764c32', '#573624', '#3e261c', '#281814')
PLUM = ramp('#a86058', '#88443f', '#6a3234', '#4c242a', '#30181e')
BLUE = ramp('#8ab8e0', '#5c90c4', '#416fa4', '#2f517e', '#203858')
CLEAN = ramp('#ffffff', '#f2f6f6', '#dde6ea', '#b4c2cc', '#8294a0')
TEAL = ramp('#7ad0c0', '#48a89c', '#318078', '#23595a', '#183c40')
LEAF = ramp('#86d078', '#4cae5c', '#338048', '#245a38', '#183c28')
DUN = ramp('#c8baa0', '#ac9c84', '#908069', '#6c5e50', '#4a4038')
SAND = ramp('#fff6e0', '#eee0c2', '#d8c6a2', '#ac9674', '#786650')
COPPER = ramp('#a0dcc0', '#68b498', '#468e78', '#32685c', '#224842')
BRONZEDOOR = ramp('#d09a5c', '#a87440', '#80542e', '#583822', '#362216')
VIOLET = ramp('#a88cc8', '#7e64a4', '#604a84', '#443462', '#2c2242')
GREY = ramp('#d8dce0', '#b8bec6', '#9aa2ac', '#737c88', '#505864')
NAVY = ramp('#7aa0cc', '#4a74a8', '#34547e', '#223a5a', '#16263e')
WINE = ramp('#c8606a', '#9c3c4c', '#782a3e', '#561e32', '#361222')
TURQ = ramp('#a4ece0', '#58c8c0', '#36a0a4', '#267480', '#1a4e5c')
ADOBE = ramp('#fff0cc', '#f2d6a0', '#dcb67c', '#b48a58', '#80603e')
NIGHT = ramp('#9a70b8', '#6c4a8c', '#4e3468', '#36234c', '#221632')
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
    def shine(s, mask, k=0.2):
        """a lamp or a lit sign: a patch of its own, like glow, but only what is drawn"""
        s.glow({q for q in mask if q in s.px}, k)
    def amber(s, mask):
        """bottle glass: warm by day too"""
        for q in mask:
            if s.px[q] in GLASS: s.px[q] = s.pane[q] = mix(s.px[q], hexc('#f0a040'), 0.7)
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

# ---- The Lantern: timber and plaster under a deep roof, amber panes, and the lantern it is named for over the door ----
def tavern(s):
    s.fill(box(1, 2, 46, 28), CREAM[1])
    for x, y in box(1, 2, 46, 28):
        if (x * 13 + y * 29) % 31 == 0: s.put(x, y, CREAM[2])
    s.fill(box(1, 24, 46, 6), ROCK[2]); s.masonry(box(1, 24, 46, 6), ROCK, ROCK[4], 6, 3)
    for x in (1, 14, 31, 44): s.trim(x, 3, 3, 27, OAK)
    for y in (2, 11, 23): s.trim(1, y, 46, 2, OAK)
    for i in range(7):   # braces between the beams
        for x in (4 + i, 43 - i): s.put(x, 10 - i, OAK[2]); s.put(x + (1 if x < 24 else -1), 10 - i, OAK[1])
    roof = poly([(-3, 5), (6, -15), (41, -15), (50, 5)]); s.tiles(roof, PLUM, 4, 3)
    s.fill(box(-3, 4, 53, 1), PLUM[4]); s.fill(box(6, -15, 35, 1), PLUM[0]); s.cap(roof - box(-3, 4, 54, 1))
    s.masonry(box(20, -14, 8, 11), ROCK, ROCK[4], 4, 3); s.fill(box(27, -14, 1, 11), ROCK[3])   # 348: the kitchen's chimney
    s.fill(box(19, -15, 10, 2), ROCK[1]); s.fill(box(19, -14, 10, 1), ROCK[3]); s.fill(box(21, -15, 6, 1), SOOT[3])
    s.fill(box(19, -3, 10, 1), hexc('#a39f97')); s.shade(20, 27, -13, 1)
    if s.snow: s.ledge(19, -3, 10); s.put(19, -15, SNOW[0]); s.put(20, -15, SNOW[0]); s.put(27, -15, SNOW[0]); s.put(28, -15, SNOW[0])
    s.marks[(23, -15)] = (255, 0, 255)
    s.shade(1, 46, 5, 3, 0.45)
    for cx in (12, 35):   # two rooms under the roof
        gab = {(x, y) for x, y in box(cx - 6, -10, 13, 10) if abs(x - cx) <= y + 10}; s.fill(gab, CREAM[2])
        s.fill(box(cx - 4, -5, 9, 6), OAK[2]); s.window(cx - 3, -5, 7, 5, OAK, bars=(3,), cross=2, sill=False)
        rim = {(cx + sg * i, -11 + i + j) for sg in (-1, 1) for i in range(8) for j in range(2)}; s.fill(rim, PLUM[3])
        for x, y in rim:
            if (x, y - 1) not in rim: s.put(x, y, PLUM[1])
        s.cap(rim, 2, False)
    for x in (5, 35): s.window(x, 14, 8, 8, OAK, bars=(2, 5), cross=4); s.amber(box(x, 14, 8, 8))
    s.door(ramp('#b0744a', '#8c5434', '#6a3c28', '#482820', '#2c1816'), frame=OAK); s.trim(16, 16, 16, 2, OAK)
    # the lantern, hung from the eave
    s.stamp(17, 3, '''
......22......
......22......
.....2332.....
...22333322...
..2333333332..
..3ffffffff3..
..3ffwwwwff3..
..3fwwFFwwf3..
..3fwFFFFwf3..
..3ffwFFwff3..
..3yffffffy3..
...33333333...
.....3223.....''', IRON)
    s.shine(box(20, 8, 8, 6))
    if s.snow: s.ledge(20, 5, 8)
    s.foot(ROCK)
    for x in (-3, 5):   # barrels
        s.stamp(x, 22, '.TttT.\nTtttTT\nIIIIII\nTtttTT\nTtttTT\nIIIIII\nTtttTT\n.TTTT.', OAK); s.fill(box(x + 1, 22, 4, 1), OAK[0])
        if s.snow: s.ledge(x + 1, 21, 4)
    s.fill(box(33, 25, 13, 2), HONEY[2]); s.fill(box(33, 25, 13, 1), HONEY[0]); s.fill(box(33, 26, 13, 1), HONEY[3])   # a bench
    for x in (34, 43): s.fill(box(x, 27, 2, 4), HONEY[3])
    if s.snow: s.ledge(33, 24, 13)

# ---- The clinic: a white curved gable under a green cross, tall clean windows, herbs under each ----
def clinic(s):
    wing = poly([(-2, 10), (5, -4), (42, -4), (49, 10)]); s.tiles(wing, BLUE); s.fill(box(-2, 9, 51, 1), BLUE[4]); s.cap(wing - box(-3, 9, 60, 1))
    def half(y): return (10.5 ** 2 - (y + 5) ** 2) ** 0.5 if y < -5 else 11.5 if y < -2 else 11.5 + ((y + 2) / 11) ** 2 * 12
    front = {(x, y) for x, y in box(0, -15, 48, 24) if abs(x - 23.5) <= half(y)}
    wall = front | box(1, 9, 46, 21); s.masonry(wall, CLEAN, CLEAN[2], 6, 3, rough=False)
    rim = {q for q in front if any((q[0] + a, q[1] + b) not in wall for a in (-2, -1, 0, 1, 2) for b in (-2, -1, 0)) and q[1] < 9}
    s.fill(rim, BLUE[1])   # its coping
    for q in rim:
        if (q[0] - 1, q[1]) not in rim or (q[0], q[1] - 1) not in rim: s.put(*q, BLUE[0])
    s.cap(rim, 2, False)
    s.fill(disc(23.5, -3.5, 7.2), TEAL[3]); s.fill(disc(23.5, -3.5, 6.2), CLEAN[0]); s.fill(box(22, -8, 4, 10), LEAF[1]); s.fill(box(19, -5, 10, 4), LEAF[1])
    s.fill(box(22, -8, 1, 10), LEAF[0]); s.fill(box(19, -5, 10, 1), LEAF[0]); s.fill(box(25, -8, 1, 3), LEAF[2]); s.fill(box(19, -2, 10, 1), LEAF[2]); s.fill(box(22, 1, 4, 1), LEAF[2])
    s.fill(box(1, 8, 46, 2), BLUE[2]); s.fill(box(1, 8, 46, 1), BLUE[1]); s.fill(box(1, 9, 46, 1), BLUE[3])
    if s.snow: s.ledge(1, 7, 7); s.ledge(40, 7, 7)
    fan = {(x, y) for x, y in box(17, 11, 14, 7) if ((x - 23.5) / 6.8) ** 2 + ((y - 17.5) / 6.4) ** 2 <= 1}   # the light over the door
    s.fill(fan, CLEAN[1]); pane = {q for q in fan if ((q[0] - 23.5) / 5.6) ** 2 + ((q[1] - 17.5) / 5.2) ** 2 <= 1 and q[1] < 17}
    for x, y in pane:
        c = CLEAN[1] if abs(abs(x - 23.5) - (17.5 - y) * 0.8) < 0.6 else GLASS[1] if y < 15 else GLASS[2]
        s.put(x, y, c); s.pane[(x, y)] = c; s.lit[(x, y)] = LIT if c != CLEAN[1] else WARM
    s.door(TEAL, glass=True, frame=ramp('#ffffff', '#f4f6f6', '#dce4e6', '#a8b8c0', '#5c7480'))
    for x in (5, 36):
        s.window(x, 13, 7, 10, CLEAN, bars=(3,), cross=4)
        s.fill(box(x - 2, 25, 11, 3), HONEY[2]); s.fill(box(x - 2, 25, 11, 1), HONEY[1]); s.fill(box(x - 2, 27, 11, 1), HONEY[3])
        s.stamp(x - 2, 22, '.g...g..g..\ngGgpgGgwgGg\nGgGGgGgGGgG' if not s.snow else '...........\n.G..G...G..\nwwGwwwGwwww', LEAF)
    for x in (14, 32): s.fill(box(x, 17, 2, 1), IRON[2]); s.fill(box(x, 18, 2, 3), hexc('#ffe7a8')); s.fill(box(x, 21, 2, 1), IRON[3])
    s.foot(STONE)

# ---- The museum: a stone temple, four columns, a coiled shell the size of a cartwheel in its gable ----
def museum(s):
    s.masonry(box(1, 4, 46, 26), DUN, DUN[4], 7, 4, rough=False); s.shade(1, 46, 5, 4, 0.5)
    gable = {(x, y) for x, y in box(-3, -17, 54, 18) if abs(x - 23.5) <= (y + 17) * 1.5}
    s.fill(gable, COPPER[1])
    for x, y in gable:
        d = (y + 17) * 1.5 - abs(x - 23.5)
        if d > 6: s.put(x, y, SAND[2])
        elif d > 4.5: s.put(x, y, COPPER[3])
        elif d < 1.6: s.put(x, y, COPPER[0] if x < 24 else COPPER[1])
        else: s.put(x, y, COPPER[1] if x < 24 else COPPER[2])
    s.cap({q for q in gable if (q[1] + 17) * 1.5 - abs(q[0] - 23.5) <= 4.5}, 2)
    s.stamp(18, -10, '''
...444444...
..40003004..
.4003003034.
400444444034
403400004304
400404404034
430404004004
400404444034
403400000304
.40044444304
..403003003.
...4444444..''', SAND)   # the shell
    for x0, sg in ((9, 1), (38, -1)):   # a leaf either side
        for i in range(6): s.put(x0 + sg * i, -1 - i // 2, SAND[4]); s.put(x0 + sg * i, -2 - i // 2 + (i % 2), SAND[0])
    s.trim(-2, 1, 52, 4, SAND); s.fill(box(-2, 3, 52, 1), SAND[2])
    for x in range(1, 47, 3): s.put(x, 3, SAND[3])
    for x in (0, 11, 32, 43):   # columns
        s.trim(x - 1, 5, 7, 2, SAND); s.trim(x - 1, 28, 7, 2, SAND)
        for i, t in enumerate((1, 0, 1, 2, 3)): s.fill(box(x + i, 7, 1, 21), SAND[t])
        s.fill(box(x + 2, 8, 1, 19), SAND[2])
    for x in (6, 38): s.window(x + 1, 13, 3, 11, SAND, cross=5, sill=False)
    s.trim(16, 15, 16, 3, SAND); s.fill(box(20, 9, 8, 6), GOLD[3]); s.fill(box(21, 10, 6, 4), GOLD[1]); s.fill(box(21, 10, 6, 1), GOLD[0])   # a brass plate
    for y in (11, 13): s.fill(box(22, y, 4, 1), GOLD[4])
    s.door(BRONZEDOOR, frame=SAND)
    for x in range(-1, 49):   # steps, the width of it
        if not 17 <= x <= 30: s.put(x, 30, SAND[0] if not s.snow else SNOW[0]); s.put(x, 31, SAND[2])

# ---- The town hall: pale stone, a bell in its turret, a porch with the town's crest. look 'ashgrove': the company has it ----
def hall(s, grove=False):
    wall, roof, trim = (GREY, SLATE, NAVY) if grove else (SAND, VIOLET, GOLD)
    for i, (x, w) in enumerate(((36, 6),)):   # the chimney
        s.masonry(box(x, -11, w, 12), BRICK, BRICK[4], 4, 3, rough=False); s.trim(x - 1, -13, w + 2, 2, ROCK); s.marks[(x + w // 2, -13)] = (255, 0, 255)
        if s.snow: s.ledge(x - 1, -14, w + 2)
    hip = poly([(-3, 9), (7, -7), (40, -7), (50, 9)]) - box(36, -13, 6, 8); s.tiles(hip, roof); s.cap(hip)
    s.masonry(box(1, 9, 46, 21), wall, wall[3], 8, 4, rough=False); s.fill(box(-2, 8, 52, 1), roof[4]); s.shade(1, 46, 9, 2)
    if s.snow: s.ledge(-2, 7, 52)
    for x in (1, 43):   # dressed corners
        for y in range(9, 30): s.fill(box(x + (y // 3 % 2 if x > 20 else 0), y, 4 - y // 3 % 2, 1), wall[0] if y % 3 == 0 else wall[1] if y % 3 == 1 else wall[2])
    # the turret
    s.fill(box(17, -9, 14, 9), wall[1]); s.fill(box(17, -9, 1, 9), wall[0]); s.fill(box(29, -9, 2, 9), wall[2]); s.trim(16, -1, 16, 2, wall)
    s.fill({(x, y) for x, y in box(20, -8, 8, 7) if y > -7 or 21 <= x <= 26}, SOOT[2])
    if grove: s.stamp(21, -6, '.0110.\n.0110.\n.0110.\n.0110.\n.0110.', SLATE); [s.put(x, y, SLATE[3]) for y in (-7, -5, -3) for x in range(20, 28)]
    else: s.stamp(20, -7, '...33...\n...12...\n..0123..\n..0123..\n.011233.\n...34...', GOLD)
    cap = {(x, y) for x, y in box(14, -15, 20, 7) if abs(x - 23.5) <= (y + 15) * 1.25 + 1}; s.tiles(cap, roof, 4, 3); s.fill(box(15, -9, 18, 1), roof[4]); s.cap(cap, 2, False)
    for x in (5, 36):   # arched windows
        s.fill({(i, j) for i, j in box(x - 1, 12, 9, 4) if j > 12 or 0 < i - x < 6}, wall[0]); s.window(x, 15, 7, 8, wall, bars=(3,), cross=3)
        s.fill(box(x + 1, 14, 5, 1), GLASS[1]); s.put(x + 3, 14, wall[1]); s.fill(box(x + 3, 12, 1, 2), wall[3])
        for i in range(x + 1, x + 6): q = (i, 14); s.pane[q] = s.px[q]; s.lit[q] = LIT
    # the porch
    for x in (14, 31): s.fill(box(x, 15, 3, 15), wall[1]); s.fill(box(x, 15, 1, 15), wall[0]); s.fill(box(x + 2, 15, 1, 15), wall[3]); s.trim(x - 1, 28, 5, 2, wall)
    ped = {(x, y) for x, y in box(11, 4, 26, 10) if abs(x - 23.5) <= (y - 4) * 1.4 + 1}; s.fill(ped, wall[1]); s.trim(12, 13, 24, 3, wall)
    for x, y in ped:
        if (y - 4) * 1.4 + 1 - abs(x - 23.5) < 2.4: s.put(x, y, roof[1] if x < 24 else roof[2])
    s.cap(ped, 2, False)
    if grove:   # the company's board, across the porch
        s.fill(box(13, 8, 22, 9), NAVY[4]); s.fill(box(14, 9, 20, 7), NAVY[2]); s.fill(box(14, 9, 20, 1), NAVY[1])
        s.stamp(16, 10, '.w..www\nw.w.w..\nwww.w.w\nw.w.w.w\nw.w.www', NAVY); s.fill(box(25, 11, 7, 1), WHITE[2]); s.fill(box(25, 13, 5, 1), WHITE[2])
        if s.snow: s.ledge(13, 7, 22)
    else: s.stamp(20, 7, '..0112..\n.0gGgG2.\n.1GyyG2.\n.1gyYg3.\n..1GG3..\n...23...', GOLD)
    s.door(NAVY if grove else ramp('#8a5ca0', '#6c4486', '#50326a', '#38244c', '#221630'), frame=wall)
    s.foot(ROCK if grove else STONE)
    s.marks[(2, 9)] = s.marks[(45, 9)] = (255, 0, 0)

# ---- The Starlight Picture House: stepped plaster, a lit board over the door, film posters. Kept low: a lane runs behind it ----
def theatre(s):
    s.fill(box(1, 4, 46, 26) | box(5, -1, 38, 6) | box(11, -5, 26, 5), WINE[2])
    for x, y in list(s.px):   # fluted
        k = x % 4; s.put(x, y, WINE[1] if k == 0 else WINE[3] if k == 3 else WINE[2])
    for x, y, w in ((1, 3, 5), (42, 3, 5), (5, -2, 7), (36, -2, 7), (11, -6, 26)):
        s.trim(x, y, w, 2, GOLD)
        if s.snow: s.ledge(x, y - 1, w)
    for x in (13, 16, 31, 34): s.fill(box(x, -4, 1, 11), GOLD[1]); s.put(x, -4, GOLD[0])
    star = {(x + i - w // 2, y - 11) for y, (x, w) in enumerate(((24, 2), (24, 2), (24, 4), (24, 4), (24, 16), (24, 14), (24, 12), (24, 8), (24, 8), (24, 10), (24, 10), (20, 4), (19, 2))) for i in range(w)} | {(26, 0), (27, 0), (28, 0), (29, 0), (28, 1), (29, 1)}   # the star
    s.fill({(x + a, y + b) for x, y in star for a, b in ((0, 1), (1, 0), (-1, 0), (0, -1))}, GOLD[4])
    for x, y in star: s.put(x, y, GOLD[0] if x < 24 else GOLD[1])
    s.shine(star)
    # the board: today's film, bulbs round it
    s.fill(box(3, 7, 42, 9), WINE[4]); s.fill(box(3, 7, 42, 1), GOLD[1]); s.fill(box(3, 15, 42, 1), GOLD[2])
    for x in range(4, 45): s.put(x, 8, GOLD[0] if x % 2 == 0 else RED[2]); s.put(x, 14, GOLD[0] if x % 2 == 0 else RED[2])
    s.fill(box(5, 9, 38, 5), WHITE[0])
    s.stamp(8, 10, 'kk.k.k.kkk..kk.kk.k.kk.kkk.k.kk\nk.kk.kk.k.k.k.kk..kk.kk.k.kkk.k', IRON); s.fill(box(14, 13, 20, 1), RED[1])
    s.shine(box(4, 8, 41, 7), 0.15)
    if s.snow: s.ledge(3, 6, 42)
    s.shade(1, 46, 16, 3, 0.5)
    s.door(ramp('#fff0b0', '#e6b94c', '#c08f34', '#8a5e24', '#543614'), glass=True, frame=WINE)
    for x, t in ((4, 0), (35, 1)):   # posters behind glass
        s.fill(box(x - 1, 18, 11, 12), GOLD[2]); s.fill(box(x - 1, 18, 11, 1), GOLD[0]); s.fill(box(x, 19, 9, 10), NAVY[3] if t == 0 else TEAL[3])
        s.stamp(x, 19, ('...........\n......ff.\n......ff.\n.W.......\nwwW..b...\nWWWbbBbb.\nBbBBbBBBb\n.........\n.yyyyyy..' if t == 0 else '....F....\n...FfF...\n...fff...\n.g..f..g.\n.gg.t.gg.\nGgG.t.GgG\nGGGttTGGG\n.........\n..rrrrr..'), GOLD)
        s.shine(box(x, 19, 9, 10), 0.12)
    s.foot(STONE)

# ---- The Oasis: thick mud walls baked round, a turquoise dome, wares under an awning ----
def oasis(s):
    dome = {(x, y) for x, y in box(8, -14, 32, 20) if ((x - 23.5) / 13) ** 2 + ((y - 3) / 14) ** 2 <= 1}
    for x, y in dome:
        u, v = (x - 23.5) / 13, (y - 3) / 14; k = u * 0.75 + v * 0.55; t = 0 if k < -0.62 else 1 if k < -0.2 else 2 if k < 0.3 else 3
        s.put(x, y, TURQ[t])
        if (y + 14) % 5 == 4: s.put(x, y, TURQ[min(4, t + 1)])
    s.stamp(21, -14, '..00..\n.0112.\n..12..\n..12..', GOLD)
    wall = {(x, y) for x, y in box(1, 2, 46, 28) if not (y < 5 and (x < 1 + (5 - y) or x > 46 - (5 - y)))}
    for x, y in wall:
        k = (x * 11 + y * 17) % 29; s.put(x, y, mix(ADOBE[1], ADOBE[2], min(1, max(0, (x - 16) / 34 + (y - 14) / 60))) if k else ADOBE[2])
    for x in (*range(1, 9), *range(39, 47)): s.put(x, 5 - min(3, x - 1 if x < 20 else 46 - x), ADOBE[0])
    s.fill(box(9, 2, 30, 1), ADOBE[0]); s.fill(box(1, 28, 46, 2), ADOBE[3])
    for x in range(5, 46, 6): s.fill(box(x, 6, 2, 2), WOOD[1]); s.fill(box(x, 8, 2, 2), ADOBE[3]); s.put(x + 1, 7, WOOD[3])   # beam ends, and their shadows
    for x, y, n in ((3, 12, 5), (30, 10, 3)):   # where the plaster has gone from the bricks
        s.fill(box(x, y, n, 2), ADOBE[3]); s.fill(box(x + 1, y, 1, 2), ADOBE[4])
    arch = {(x, y) for x, y in box(14, 9, 20, 21) if ((x - 23.5) / 9.2) ** 2 + ((y - 19) / 9.4) ** 2 <= 1 or (y > 19 and 14 < x < 33)}
    for x, y in arch: s.put(x, y, WHITE[1] if (x + y) % 4 < 2 else TURQ[2] if (x - y) % 4 < 2 else TURQ[3])   # tiles round the door
    s.fill({(x, y) for x, y in box(17, 12, 14, 6) if ((x - 23.5) / 6.9) ** 2 + ((y - 18) / 6.2) ** 2 <= 1}, TURQ[4])
    s.stamp(20, 13, '...yy...\n..yffy..\n.yfwwfy.\n..yffy..', GOLD); s.shine(disc(23.5, 14.5, 2.6))
    s.door(ramp('#7ad0c8', '#48aaa8', '#2f8488', '#1f5c66', '#143c48'), frame=TURQ)
    key = {(x, y) for x, y in box(4, 14, 8, 10) if y > 17 or ((x - 7.5) / 4) ** 2 + ((y - 18) / 4) ** 2 <= 1}   # a lattice window
    s.fill({(x + a, y + b) for x, y in key for a in (-1, 0, 1) for b in (-1, 0, 1)}, ADOBE[3])
    for x, y in key: c = WOOD[1] if (x + y) % 3 == 0 else GLASS[3]; s.put(x, y, c); s.pane[(x, y)] = c; s.lit[(x, y)] = LIT if c == GLASS[3] else WARM
    s.fill(box(35, 17, 10, 8), SOOT[2])   # the stall
    s.stamp(35, 20, '.oo..g....\noOoogGg.pp\nwwwwwwwwPp\nrRrRyYyYbB\nTTTTTTTTTT', WOOD); s.shine(box(35, 17, 10, 7), 0.3)
    s.fill(box(34, 25, 12, 3), WOOD[1]); s.fill(box(34, 25, 12, 1), WOOD[0]); s.fill(box(34, 27, 12, 1), WOOD[3])
    for x in range(33, 48):
        for j in range(6): s.put(x, 12 + j - (x % 4 not in (1, 2) and j == 5), ((TURQ, WHITE)[(x - 33) // 3 % 2])[0 if j == 0 else 1 if j < 3 else 2])
    s.fill(box(33, 11, 15, 1), TURQ[4])
    s.foot(ADOBE)
    s.stamp(-2, 21, '.TttT.\n..tT..\n.ctTT.\ncttttT\nctttTT\nyYyYyY\nctttTT\ntttTTT\n.tTTT.\n..TT..', WOOD)   # a jar, a cactus in a pot
    s.stamp(6, 24, '..g...\ng.gG.g\nggGGgG\n..gG..\n.TttT.\n.TttT.\n..TT..', WOOD)

# ---- The casino: midnight purple, a gold dome on each tower, a coin as big as a door, a red carpet ----
def casino(s):
    s.masonry(box(9, 1, 30, 29), NIGHT, mix(NIGHT[2], NIGHT[3], 0.6), 8, 4, rough=False)
    for x in range(9, 39): s.fill(box(x, -1 if x % 4 < 2 else 1, 1, 3), NIGHT[1]); s.put(x, -1 if x % 4 < 2 else 1, GOLD[1])   # battlements
    for x0 in (0, 37):
        s.masonry(box(x0 + 1, 0, 9, 30), NIGHT, mix(NIGHT[2], NIGHT[3], 0.6), 5, 4, rough=False)
        s.fill(box(x0 + 1, 0, 1, 30), NIGHT[1]); s.fill(box(x0 + 8, 0, 2, 30), NIGHT[3])
        for y in (0, 9, 27): s.trim(x0, y, 11, 2, GOLD)
        cx = x0 + 5
        for j, w in enumerate((1, 1, 1, 3, 5, 7, 9, 11, 11, 11, 11, 9, 7, 7)):   # an onion dome
            for i in range(w):
                x = cx - w // 2 + i; k = i / max(1, w - 1); s.put(x, -14 + j, GOLD[0 if k < 0.3 and w > 1 else 1 if k < 0.55 else 2 if k < 0.8 else 3])
        s.put(cx - 2, -8, hexc('#ffffff')); s.put(cx - 2, -7, hexc('#ffffff'))
        key = {(x, y) for x, y in box(cx - 2, 13, 5, 11) if y > 15 or abs(x - cx) <= y - 13}
        s.fill({(x + a, y + b) for x, y in key for a in (-1, 0, 1) for b in (-1, 0, 1)}, GOLD[2])
        for x, y in key: c = GLASS[1] if (x - cx + y) % 5 else GLASS[0]; c = NIGHT[1] if x == cx else mix(c, hexc('#c050c0'), 0.4); s.put(x, y, c); s.pane[(x, y)] = c; s.lit[(x, y)] = WARM if x == cx else hexc('#ff9ad8') if y > 18 else LIT
        s.fill(box(cx - 1, 4, 3, 3), hexc(('#d8484a', '#4aa858')[x0 > 0])); s.put(cx - 1, 4, WHITE[0])
    # the coin
    s.fill(disc(23.5, 5.5, 8.4), GOLD[4]); s.fill(disc(23.5, 5.5, 7.5), GOLD[2]); s.fill(disc(23, 5, 6.6), GOLD[1]); s.fill(disc(23.5, 5.5, 6), RED[3])
    for x, y in disc(23.5, 5.5, 7.5) - disc(23.5, 5.5, 6.6):
        if (x + y) % 4 == 0: s.put(x, y, GOLD[0])
    s.stamp(20, 1, '...00...\n..0011..\n..0111..\n.0.11.1.\n00011112\n00111112\n.1.11.2.\n...12...\n..0112..', GOLD)
    s.shine(disc(23.5, 5.5, 7.5), 0.1)
    s.trim(14, 15, 20, 2, GOLD); s.fill(box(14, 17, 20, 13), RED[3])   # curtains, drawn back
    for x in (*range(14, 17), *range(31, 34)): s.fill(box(x, 17, 1, 13), RED[1 if x % 2 else 2])
    s.fill(box(14, 23, 3, 1), GOLD[1]); s.fill(box(31, 23, 3, 1), GOLD[1])
    s.door(ramp('#7a4a90', '#58346c', '#3c2450', '#281838', '#180e22'), frame=RED)
    s.foot(NIGHT)
    s.fill(box(18, 30, 12, 2), RED[2]); s.fill(box(18, 30, 12, 1), RED[1]); s.fill(box(18, 30, 1, 2), GOLD[1]); s.fill(box(29, 30, 1, 2), GOLD[1])
    for x in (12, 34): s.stamp(x, 26, 'yy\nYY\nYY\nYY\nyY', GOLD)

SHOPS = {'store': store, 'smithy': smithy, 'carpenter': carpenter, 'ranch': ranch, 'tavern': tavern, 'clinic': clinic, 'museum': museum,
         'hall': hall, 'hall.ashgrove': lambda s: hall(s, True), 'theatre': theatre, 'oasis': oasis, 'casino': casino}
WARM_MAPS = ('oasis', 'casino')   # the desert: it never snows there
def picture(name):
    out = Image.new('RGBA', (W * 4, H)); fronts = []
    for f, snow in enumerate((False, True)):
        s = Front(snow and name not in WARM_MAPS); SHOPS[name](s); s.edge(); fronts.append(s)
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
