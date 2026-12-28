# 348: first drafts of the farm's buildings going up: art/buildings/scaffold.<building>.png, as art/README.md "Buildings"
# says. Painted by hand after: a picture painted since is kept.
#   python3 tools/sprites/scaffolds_draft.py [barn coop ...] [--overwrite-painted]     then build_art.py
#
# Each is half of what it will be: its own walls begun, on dug ground, the bare timbers of its own roof over them, a
# deck to stand on and what is still to go up lying by. The pond, the pen, the statue and the waystones have no frame:
# they start from their finished picture, so draw those again after repainting them.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from artsrc import save_sheet
from carve import hexc, mix, ramp, box, disc, INK, STONE, SLATE, IRON, WOOD, GOLD
from shopfronts_draft import LEFT, TOP, SNOW, CREAM, BARN, WHITE, HONEY, ROCK, OAK, ADOBE, GLASS
from farm_buildings_draft import Farm, THATCH, FRAME

ART = os.path.join(HERE, '..', '..', 'art', 'buildings')
EARTH = ramp('#a98560', '#8c6a48', '#735338', '#5a3f2c', '#402c20')
RAW = ramp('#f2d6a0', '#dcb478', '#c0935a', '#94693c', '#66452a')   # timber fresh from the saw
SACK = ramp('#ece0c4', '#d4c4a0', '#b4a27c', '#8c7a5a', '#64563f')

class Site(Farm):
    def __init__(s, snow, w, h): super().__init__(snow, w); s.h = h
    def image(s, layer):
        im = Image.new('RGBA', (s.wide * 16 + 32, 64 + s.h * 16))
        for (x, y), c in layer.items():
            if 0 <= x + LEFT < im.width and 0 <= y + TOP < im.height: im.putpixel((x + LEFT, y + TOP), tuple(c) + (255,))
        return im
    def dug(s, x0, y0, x1, y1):
        """ground dug over: ragged at its edge, clods in it, snow lying on it in winter"""
        for x, y in box(x0, y0, x1 - x0 + 1, y1 - y0 + 1):
            n = (x * 7 + y * 13) % 11; e = min(x - x0, x1 - x, y - y0, y1 - y)
            if e == 0 and n % 3 or e == 1 and n in (2, 7) or (x - x0 < 3 or x1 - x < 3) and (y - y0 < 2 or y1 - y < 2) and e < 2: continue
            c = EARTH[1] if n == 0 else EARTH[3] if n in (4, 9) and (x + y) % 2 else EARTH[2]
            if y == y0 + 1: c = EARTH[3]
            if s.snow and (e < 2 + (x // 4 * 5 + y // 3 * 3) % 3 or (x // 5 * 5 + y // 3 * 3) % 11 == 0): c = SNOW[1] if n % 4 else SNOW[2]
            s.put(x, y, c)
    def beam(s, x0, y0, x1, y1, pal=RAW, thick=2):
        """a timber from one point to another, lit above and to its left"""
        n = max(abs(x1 - x0), abs(y1 - y0)) or 1; up = abs(y1 - y0) > abs(x1 - x0)
        for i in range(n + 1):
            x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
            for d in range(thick): s.put(x + d * up, y + d * (not up), pal[1] if d == 0 else pal[3])
        if s.snow and not up:
            for i in range(n + 1):
                if i % 9 != 4: s.put(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n) - 1, SNOW[0 if i % 3 else 1])
    def deck(s, x0, x1, y, foot=31):
        """poles set in the ground with boards across them, tied on, and a ladder up"""
        for x in (x0, x1): s.beam(x, y - 9, x, foot, WOOD); 
        s.beam(x0 - 2, y, x1 + 3, y, WOOD, 2)
        s.beam(x0, y - 7, x1 + 1, y - 7, WOOD, 1)
        for x in (x0, x1):
            for j in (y, y - 7): s.put(x, j, SACK[0]); s.put(x + 1, j + 1, SACK[2])
    def ladder(s, x, y, foot=31):
        for j in range(y, foot + 1): s.put(x, j, WOOD[0]); s.put(x + 4, j, WOOD[2])
        for j in range(y + 2, foot, 3): s.fill(box(x + 1, j, 3, 1), WOOD[1])
    def heap(s, x, y, w, pal=EARTH):
        """a heap, its foot at y"""
        for i in range(w):
            t = round((1 - abs(i - w / 2 + 0.5) / (w / 2)) ** 0.6 * w * 0.42)
            for j in range(t + 1): s.put(x + i, y - j, pal[0] if j == t and i < w * 0.6 else pal[3] if i > w * 0.7 or j == 0 else pal[1 if (i * 3 + j * 5) % 7 == 0 else 2])
            if s.snow: s.put(x + i, y - t - 1, SNOW[1])
    def boards(s, x, y, w, pal=RAW, n=3):
        """boards stacked, their foot at y"""
        for k in range(n):
            s.fill(box(x + k % 2, y - k * 2 - 1, w - k % 2, 1), pal[0 if k == n - 1 else 1]); s.fill(box(x + k % 2, y - k * 2, w - k % 2, 1), pal[3])
        if s.snow: s.ledge(x + 1, y - n * 2, w - 2)
    def stones(s, x, y, pal, n=2):
        """dressed stones stacked, their foot at y"""
        for k in range(n):
            for i in range(n - k):
                a, b = x + i * 6 + k * 3, y - k * 4 - 3
                s.fill(box(a, b, 5, 4), pal[2]); s.fill(box(a, b, 5, 1), SNOW[0] if s.snow and k == n - 1 else pal[0]); s.fill(box(a, b, 1, 4), pal[1]); s.fill(box(a, b + 3, 5, 1) | box(a + 5, b, 1, 4), pal[4])

def house(wall, x0, x1, door, roof, eave, studs, tall=(15, 21), extra=None, deck=8, ladder=None, side=(0, 0)):
    """a building with walls and a roof. wall: 'planks' or 'masonry' and its colours; door: the gap left for it; roof: the
    line of its rafters; eave: where the walls will end; studs: the uprights; tall: how high each side has got"""
    def draw(s):
        W = s.wide * 16; kind, pal = wall
        s.dug(-2, min(12, eave + 6), W + 1, 32)
        for (ax, ay), (bx, by) in zip(roof, roof[1:]): s.beam(ax, ay, bx, by)
        xs = [x for x, _ in roof]; mid = [p for p in roof if xs[0] < p[0] < xs[-1]]
        top = lambda x: next((ay + (by - ay) * (x - ax) / ((bx - ax) or 1) for (ax, ay), (bx, by) in zip(roof, roof[1:]) if ax <= x <= bx), eave)
        for x in studs: s.beam(x, round(top(x)) + 1, x, 14 if door[0] - 2 <= x <= door[1] + 1 else 30)
        for (ax, ay), (bx, by) in zip(roof, roof[1:]): s.beam(ax, ay, bx, by)
        s.beam(x0, eave, x1 - 1, eave); s.beam(x0, eave + 1, x0, 30); s.beam(x1 - 1, eave + 1, x1 - 1, 30)
        for a, b in ((x0 + 2, 1), (x1 - 3, -1)):   # braces in the corners
            for i in range(5): s.put(a + i * b, eave + 7 - i, RAW[2]); s.put(a + i * b, eave + 8 - i, RAW[3])
        lap = 4 if kind == 'masonry' else 3   # the walls, as far as they have got
        up = lambda x: tall[0] + (x - x0) * (tall[1] - tall[0]) // (x1 - x0) // lap * lap + (lap if (x // 6) % 3 == 1 else 0)
        mask = {(x, y) for x, y in box(x0, 0, x1 - x0 + 1, 30) if y >= up(x) and not door[0] <= x <= door[1]}
        s.masonry(mask, pal, pal[3 if pal in (CREAM, ADOBE) else 4], 6, 4) if kind == 'masonry' else s.planks(mask, pal, 4, x0)
        for x in range(x0, x1 + 1):
            if (x, up(x)) in mask: s.put(x, up(x), SNOW[0] if s.snow else pal[0])
        for x in (door[0] - 1, door[1]): s.beam(x, 14, x, 30)
        s.beam(door[0] - 1, 14, door[1] + 1, 14)
        s.fill(box(x0, 30, x1 - x0 + 1, 1) - box(door[0] + 1, 30, door[1] - door[0] - 1, 1), STONE[1]); s.fill(box(x0, 31, x1 - x0 + 1, 1), STONE[3])
        s.deck(side[0], W - 2 + side[1], deck)
        if ladder is not None: s.ladder(ladder, deck - 3)
        if extra: extra(s)
    return draw

def pane(s, x, y, w, h):
    s.fill(box(x, y, w, h), FRAME[1]); s.fill(box(x + 1, y + 1, w - 2, h - 2), GLASS[1])
    for i in range(min(w, h) - 2): s.put(x + 1 + i, y + h - 2 - i, GLASS[0])
    s.fill(box(x + w - 1, y, 1, h), FRAME[3])
def of_barn(s): s.boards(3, 32, 13, BARN); s.leaf(47, 18, 11, 14, BARN, WHITE)
def of_coop(s): s.boards(30, 32, 12, BARN); s.fill(box(5, 27, 7, 5), WOOD[2]); s.fill(box(5, 27, 7, 1), SNOW[0] if s.snow else WOOD[0]); s.fill(box(5, 29, 7, 1), WOOD[4])
def of_shed(s): s.boards(31, 32, 13, HONEY, 4); s.stones(3, 31, SLATE, 1)
def of_stable(s): s.boards(1, 32, 11, WOOD); s.bale(22, 27)
def of_mill(s):   # a sail, waiting
    s.stones(1, 31, CREAM)
    s.beam(29, 8, 25, 31, WOOD, 2)
    for k in range(5): s.fill(box(24 - k // 2 + 1, 11 + k * 4, 4, 3), WHITE[1]); s.fill(box(24 - k // 2 + 1, 13 + k * 4, 4, 1), WHITE[3])
def of_hut(s):
    s.stones(1, 31, ADOBE, 1)
    for x, y in ((22, 27), (25, 24)):   # thatch in bundles
        s.fill(box(x, y, 7, 5), THATCH[2]); s.fill(box(x, y, 7, 1), SNOW[0] if s.snow else THATCH[0]); s.fill(box(x, y + 2, 7, 1), THATCH[1]); s.fill(box(x, y + 4, 7, 1), THATCH[3]); s.fill(box(x + 3, y, 1, 5), WOOD[3])
def of_clock(s):   # its dial, waiting
    s.stones(0, 31, CREAM)
    s.fill(disc(25, 25, 6.4), GOLD[3]); s.fill(disc(25, 25, 5.6), GOLD[1]); s.fill(disc(25, 25, 4.4), CREAM[0])
    for q in ((25, 21), (25, 29), (21, 25), (29, 25)): s.put(*q, OAK[2])
def of_glass(s): pane(s, 44, 20, 9, 12); pane(s, 48, 22, 9, 10); s.stones(3, 31, ROCK)

# ---- What has no frame starts from its finished picture ----
def finished(key, snow):
    im = Image.open(os.path.join(ART, key + '.png')).convert('RGBA'); w = im.width // 4
    return {(x - LEFT, y - TOP): im.getpixel((x + w * snow, y))[:3] for x in range(w) for y in range(im.height) if im.getpixel((x + w * snow, y))[3] == 255}
def spade(s, x, y):
    s.fill(box(x, y, 1, 9), WOOD[1]); s.fill(box(x - 1, y - 1, 3, 1), WOOD[3]); s.fill(box(x - 1, y + 8, 3, 3), IRON[1]); s.fill(box(x + 1, y + 8, 1, 3), IRON[3])

def pond(s):   # the hole dug, half its stones set
    done = finished('pond.pond.3x3', s.snow); cx, cy = 24, 25
    s.dug(-1, 2, 48, 47)
    for x, y in disc(cx, cy, 19, 18): s.put(x, y, EARTH[3])
    for r, c in ((18, EARTH[4]), (16, EARTH[3]), (11, EARTH[4]), (9, mix(EARTH[3], EARTH[4], 0.5))):
        for x, y in disc(cx, cy + 1, r, r - 1): s.put(x, y, mix(c, EARTH[2], 0.35) if (x * 7 + y * 11) % 13 == 0 else c)
    for (x, y), c in done.items():
        far = ((x - cx) / 24) ** 2 + ((y - cy) / 22.5) ** 2
        grey = max(c) - min(c) < 34
        if grey and far > 0.5 and (x < 15 or y < 9 and x < 33): s.put(x, y, c)
    s.heap(35, 14, 15); s.stones(37, 45, ROCK); spade(s, 33, 30); s.ladder(20, 9, 26)

def slimepen(s):   # the posts in, the far rail on, the ground turned
    done = finished('slimepen.slimepen.4x3', s.snow)
    ys = [y for _, y in done]; foot = max(ys)
    s.dug(0, 2, 63, foot - 3)
    for (x, y), c in done.items():
        if y < 2 or x % 15 in (14, 0, 1, 2, 3) and (y < 5 or y > foot - 12) or x < 3 or x > 60: s.put(x, y, c)
    s.boards(20, foot - 6, 18, WOOD, 4); s.heap(43, 26, 14); spade(s, 14, 20)

def statue(s):   # under sacking until it is unveiled
    done = finished('statue.statue.1x2', s.snow); s.dug(-1, 20, 16, 32)
    for q, c in done.items():
        if q[1] >= 23: s.put(*q, c)
    for y in range(2, 25):
        half = 2.6 + min(1, (y - 2) / 4) * 1.2 + (y - 2) * 0.12
        for x in range(16):
            k = (x - 7.5) / half
            if abs(k) <= 1: s.put(x, y, SNOW[0] if s.snow and y < 4 else SACK[4] if y == 24 else SACK[1] if k < -0.5 else SACK[3] if k > 0.5 or (x + y // 5) % 4 == 0 else SACK[2])
    for y in (9, 17):
        for x in range(16):
            if (x, y) in s.px: s.put(x, y, WOOD[1 if x < 8 else 3])
    s.beam(0, 6, 0, 31, WOOD); s.beam(14, 6, 14, 31, WOOD); s.beam(-1, 6, 16, 6, WOOD)

def waystone(site):   # stood up and roped to its props, its sign not cut yet
    def draw(s):
        done = finished(f'waystone.{site}.1x2', s.snow); s.dug(-1, 19, 16, 32)
        for q, c in done.items(): s.put(*q, c)
        for x, y in box(3, -1, 9, 8): s.put(x, y, ROCK[2] if (x * 11 + y * 7) % 19 else ROCK[3])
        for x, y in ((5, 1), (6, 0), (7, 0), (8, 0), (9, 1)): s.put(x, y, WHITE[1])   # chalked for the mason
        for y in (3, 4, 5): s.put(5, y, WHITE[1]); s.put(9, y, WHITE[1])
        for x in range(1, 15): s.put(x, 10, SACK[0 if x % 2 else 2]); s.put(x, 11, SACK[3])
        s.beam(2, 11, -2, 31, WOOD); s.beam(12, 11, 16, 31, WOOD)
    return draw

BUILDS = {
    'barn': ('barn.4x2', house(('planks', BARN), 2, 61, (19, 44), [(-2, 8), (7, -3), (13, -10), (50, -10), (56, -3), (65, 8)], 8, (13, 25, 37, 49), extra=of_barn, deck=6)),
    'coop': ('coop.3x2', house(('planks', BARN), 3, 44, (18, 29), [(-1, 11), (8, -7), (39, -7), (48, 11)], 11, (10, 23, 36), extra=of_coop, deck=5)),
    'shed': ('shed.3x2', house(('planks', HONEY), 3, 44, (12, 35), [(-3, 9), (23, -14), (24, -14), (50, 9)], 9, (13, 23, 33), extra=of_shed, deck=4)),
    'stable': ('stable.2x2', house(('planks', WOOD), 1, 30, (8, 23), [(-2, 6), (15, -14), (16, -14), (33, 6)], 7, (8, 22), extra=of_stable, deck=2, side=(-1, 1))),
    'mill': ('mill.2x2', house(('masonry', CREAM), 4, 27, (11, 20), [(5, -6), (8, -12), (12, -14), (19, -14), (23, -12), (26, -6)], -5, (10, 20), (9, 15), of_mill, 5, None)),
    'helperhut': ('helperhut.2x2', house(('masonry', ADOBE), 4, 27, (11, 20), [(-2, 13), (14, -13), (17, -13), (33, 13)], 12, (9, 21), (18, 22), of_hut, 5, None)),
    'clocktower': ('clocktower.2x2', house(('masonry', CREAM), 5, 26, (11, 20), [(3, -5), (14, -14), (17, -14), (28, -5)], -5, (11, 19), (9, 17), of_clock, 4, None)),
    'greenhouse': ('greenhouse.4x2', house(('masonry', ROCK), 1, 62, (17, 30), [(-1, 9), (9, -9), (54, -9), (64, 9)], 9, (9, 31, 41, 52), (24, 24), of_glass, 5)),
    'pond': ('pond.3x3', pond), 'slimepen': ('slimepen.4x3', slimepen), 'statue': ('statue.1x2', statue),
    'wayhollow': ('wayhollow.1x2', waystone('wayhollow')), 'wayvillage': ('wayvillage.1x2', waystone('wayvillage'))}

def picture(name):
    key, draw = BUILDS[name]; w, h = map(int, key.split('.')[-1].split('x')); out = None
    for f, snow in enumerate((False, True)):
        s = Site(snow, w, h); draw(s); im = s.image(s.px)
        out = out or Image.new('RGBA', (im.width * 4, im.height)); out.paste(im, (f * im.width, 0))
    return out

if __name__ == '__main__':
    for name in [a for a in sys.argv[1:] if not a.startswith('--')] or BUILDS:
        save_sheet(picture(name), os.path.join('art', 'buildings', f'scaffold.{BUILDS[name][0]}.png'))
