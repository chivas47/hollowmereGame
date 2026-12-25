# What tools/sprites/graveyard.py and lairs.py draw with: a cell of pixels, and shapes given as sets of pixels that are
# lit from the top left, grained and outlined the same way, so stone, iron and wood match from one sheet to the next.
import math, random
from PIL import Image

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mix(a, b, k): return tuple(round(x + (y - x) * k) for x, y in zip(a, b))
def ramp(*hs): return [hexc(h) for h in hs]   # lit, light, body, shade, deep

INK = hexc('#17131a')
STONE = ramp('#e2ddd0', '#bdb7aa', '#989287', '#716b64', '#4c4743')
PALE = ramp('#f2ecdc', '#d6cfbd', '#b3ab99', '#898173', '#5d574e')
SLATE = ramp('#a9b0b8', '#868d97', '#676d78', '#4b505b', '#343741')
CRYPT = ramp('#c9c3b7', '#a19b90', '#7d776e', '#5c5751', '#3e3a37')
IRON = ramp('#c3c8d2', '#878c99', '#5c606c', '#3f424c', '#282a32')
WOOD = ramp('#c89a68', '#a0744a', '#785334', '#543824', '#372418')
GOLD = ramp('#fff0b0', '#f2c95c', '#cf9636', '#946422', '#5c3c16')
BRONZE = ramp('#b8f0d8', '#6cc4a8', '#46917e', '#2f675d', '#1f453f')
BRASS = ramp('#ffe9a8', '#e6b95e', '#b98638', '#805826', '#4e3418')
WAX = ramp('#fffdf0', '#f4e8c8', '#dccba2', '#b59f78', '#80694e')
YEW = ramp('#5f8a5c', '#42694a', '#2f5039', '#21392b', '#16271f')
MOSS = ramp('#a4c266', '#7a9c48', '#587838', '#3e572c', '#2a3c22')
BONE = ramp('#fffaea', '#ece0c4', '#cdbd9a', '#9c8b6c', '#66583f')

class Cell:
    def __init__(s, w, h, seed=1): s.w, s.h, s.px, s.R = w, h, {}, random.Random(seed)
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.px[(x, y)] = c
    def rect(s, x, y, w, h, c):
        for j in range(y, y + h):
            for i in range(x, x + w): s.put(i, j, c)
    def line(s, x0, y0, x1, y1, c, wide=1):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for k in range(int(n) + 1):
            for d in range(wide): s.put(round(x0 + (x1 - x0) * k / n) + d, round(y0 + (y1 - y0) * k / n), c)
    # A shape lit from the top left: its upper and left edges bright, its lower and right ones dark, the rest darkening
    # across (round: as a column does; flat: hardly), with a little grain.
    def solid(s, mask, pal, grain=0.1, round_=False, flat=False):
        if not mask: return
        for (x, y) in mask:
            xs = 0
            if round_ or not flat:
                a = x
                while (a - 1, y) in mask: a -= 1
                b = x
                while (b + 1, y) in mask: b += 1
                xs = (x - a) / max(1, b - a)
            t = 2
            if (x, y - 1) not in mask or (x - 1, y) not in mask: t = 1 if not ((x, y - 1) not in mask and (x - 1, y) not in mask) else 0
            elif (x + 1, y) not in mask or (x, y + 1) not in mask: t = 3
            elif round_: t = 1 if xs < 0.35 else 2 if xs < 0.62 else 3
            elif not flat and xs > 0.72: t = 2 if (x + y) % 2 else 3
            if t == 2 and s.R.random() < grain: t = s.R.choice((1, 3))
            s.put(x, y, pal[t])
    # a shape in front of what is already there: a dark line round it first, so it reads against its own colour
    def part(s, mask, pal, ink=None, **k):
        for (x, y) in mask:
            for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
                if q not in mask and q in s.px: s.px[q] = ink or pal[4]
        s.solid(mask, pal, **k)
    # the same shape with a side: what of it goes back, to its right
    def block(s, mask, pal, depth=2, **k):
        for d in range(depth, 0, -1):
            for (x, y) in mask: s.put(x + d, y - (d + 1) // 2, pal[4] if d == depth else pal[3])
        s.solid(mask, pal, **k)
    def outline(s, bottom=True, ink=INK, sides=True, keep=0.35):
        """one pixel round it, a dark of the colour it borders; sides: also at its left and right ends"""
        out = {}
        xs = [x for x, _ in s.px]
        lo, hi = min(xs), max(xs)
        for (x, y), c in s.px.items():
            for a, b in ((x + 1, y), (x - 1, y), (x, y - 1)) + (((x, y + 1),) if bottom else ()):
                if (a, b) in s.px or not (0 <= a < s.w and 0 <= b < s.h): continue
                if not sides and (a < lo or a > hi): continue
                out[(a, b)] = mix(ink, c, keep * 0.5)
        for q, c in out.items(): s.px[q] = c
    def moss(s, n, y0, y1, pal=MOSS):
        spots = [q for q in s.px if y0 <= q[1] <= y1]
        for _ in range(n):
            if not spots: return
            x, y = s.R.choice(spots)
            for dx, dy, t in ((0, 0, 0), (1, 0, 1), (0, 1, 2), (1, 1, 3), (-1, 1, 2)):
                if (x + dx, y + dy) in s.px: s.px[(x + dx, y + dy)] = pal[t]
    def crack(s, x, y, n, c, way=1):
        for i in range(n):
            if (x, y) in s.px: s.px[(x, y)] = c
            y += 1; x += s.R.choice((0, 0, way, way, -way))
    def paste(s, o, dx=0, dy=0, flip=False):
        for (x, y), c in o.px.items(): s.put((o.w - 1 - x if flip else x) + dx, y + dy, c)

def box(x, y, w, h): return {(i, j) for j in range(y, y + h) for i in range(x, x + w)}
def disc(cx, cy, rx, ry=None):
    ry = ry or rx
    return {(i, j) for j in range(int(cy - ry - 1), int(cy + ry + 2)) for i in range(int(cx - rx - 1), int(cx + rx + 2)) if ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2 <= 1.0}
def ring(cx, cy, r0, r1): return disc(cx, cy, r1) - disc(cx, cy, r0)
def rows(cx, y, widths):
    """a shape by its rows' widths, centred on cx (half pixels allowed)"""
    return {(i, y + j) for j, w in enumerate(widths) for i in range(round(cx - w / 2), round(cx - w / 2) + round(w))}
def shift(m, dx, dy): return {(x + dx, y + dy) for x, y in m}
def poly(pts):
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]; out = set()
    for y in range(int(min(ys)), int(max(ys)) + 1):
        for x in range(int(min(xs)), int(max(xs)) + 1):
            inside = False; j = len(pts) - 1
            for i in range(len(pts)):
                (ax, ay), (bx, by) = pts[i], pts[j]
                if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: inside = not inside
                j = i
            if inside: out.add((x, y))
    return out

def sheet(cells, columns, w, h):
    """cells laid out row after row"""
    n = (len(cells) + columns - 1) // columns
    img = Image.new('RGBA', (w * columns, h * n), (0, 0, 0, 0))
    for k, cell in enumerate(cells):
        for (x, y), c in cell.px.items(): img.putpixel((k % columns * w + x, k // columns * h + y), tuple(c) + ((255,) if len(c) == 3 else ()))
    return img
def preview(img, path, k=4, ground=(74, 88, 72)):
    bg = Image.new('RGBA', img.size, ground + (255,)); bg.alpha_composite(img)
    bg.resize((img.width * k, img.height * k), Image.NEAREST).convert('RGB').save(path)
