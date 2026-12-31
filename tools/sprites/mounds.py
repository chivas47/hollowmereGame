# Builds assets/sprites/mounds.png (roadmap 419): python3 tools/sprites/mounds.py [assets/sprites/mounds.png]
# What shows of a creature that is under the ground (MOUNDS_SHEET in src/data/sprites.js, drawMound in
# src/render/sprites.js): a row each, a guardian's in bigger cells at the foot of the sheet. Across: 4 frames travelling,
# 4 coming up (it swells and cracks, then what is under it breaks through) and 2 closing over one that digs down.
import math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ROOT, save_sheet
from brush import Pad
from carve import hexc, mix
from random import Random

P = lambda *c: [hexc(x) for x in c]
EARTH = P('#d0ac78', '#a8845a', '#80603e', '#5a4230', '#3a2a22')
DEEP = P('#b8925e', '#8e6a42', '#684a30', '#483224', '#2c1f1a')
CRUST = P('#8c4438', '#64302c', '#482428', '#341c22', '#22141a')
FIRE = P('#fff4b0', '#ffd058', '#ff9430', '#e0502a', '#96281e')
SHELL = P('#9488ac', '#6c5e84', '#524466', '#3a2e4c', '#241c30')
ROOT_ = P('#e0c078', '#b08c50', '#7c5c38', '#543c2a', '#342420')
CLAW = P('#fff4d8', '#e4cc9c', '#b09468', '#7c6248', '#4c3a30')
SNOUT = P('#ffc0c0', '#f08c98', '#c05c70', '#8c3c50', '#5c2838')
FRAMES = ('go0', 'go1', 'go2', 'go3', 'up0', 'up1', 'up2', 'up3', 'in0', 'in1')

class Heap(Pad):
    air = ()   # crumbs in the air, put on after the outline: they have none
    def over(s, cells, dim=hexc('#1c120e')):
        for (x, y) in cells:
            for q in ((x + 1, y), (x, y + 1)):
                if q not in cells and q in s.px: s.px[q] = mix(s.px[q], dim, 0.42)
        for (x, y), c in cells.items(): s.put(x, y, c)
    def edged(s, ink):
        out = {}
        for (x, y), c in s.px.items():
            for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
                if q not in s.px: out[q] = min(mix(c, ink, 0.7), out.get(q, (255, 255, 255)), key=sum)
        s.px.update(out)
        for x, y, c in s.air:
            if (x, y) not in s.px: s.put(x, y, c)
    def ball(s, cx, cy, rx, ry, pal, low=99):
        cells = {}
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                a, b = (x - cx) / rx, (y - cy) / ry; d = a * a + b * b
                if d > 1 or y > low: continue
                cells[(x, y)] = pal[max(0, min(4, 4 - int((0.55 - 0.36 * a - 0.6 * b - 0.12 * d) * 5)))]
        s.over(cells)
    def cracked(s, pts, c, lit=None):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for k in range(int(n) + 1):
                x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)
                if (x, y) in s.px:
                    s.px[(x, y)] = c
                    if lit and (x + 1, y) in s.px and s.px[(x + 1, y)] != c: s.px[(x + 1, y)] = lit

def heap(w, h, rx, ry, pal, frame, seed, under=None, clods=10, size=1.9):
    """a heap of broken ground, foot on row h - 3. rx, ry: its size travelling. The clods roll down from the crown as it goes."""
    p, R, cx, foot = Heap(w, h), Random(seed), w / 2 - 0.5, h - 3
    kind, n = frame[:2], int(frame[2]); up = kind == 'up'
    grow = {'go': 1, 'up': 1.02 + n * 0.08, 'in': (0.55, 0.8)[n % 2]}[kind]
    tall = ry * grow * ((1, 1.08, 1, 0.94)[n] if kind == 'go' else 1.05 if up else 1); wide = rx * min(grow, 1.14)
    for k in range(int(w * 0.7)):   # the ground it has thrown aside, low and loose about its foot
        a = R.random() * math.tau; x, y = cx + math.cos(a) * wide * (1 + R.random() * 0.16), foot - 0.5 + math.sin(a) * h * 0.09
        p.ball(x, y, 1.3 + R.random() * size * 0.4, 1 + R.random() * 0.5, pal[1:] + pal[4:], foot + 1)
    dome = {}
    for y in range(int(foot - tall) - 1, foot + 1):
        for x in range(w):
            a, b = (x - cx) / wide, (foot - y) / tall
            edge = 1 + 0.07 * math.sin(x * 1.7 + seed) + 0.05 * math.sin(x * 0.9 + y + seed * 2)
            d = abs(a) ** 2.2 + abs(b) ** 1.7
            if d > edge: continue
            t = 2.1 + a * 1.15 - b * 1.7 + 0.35 * d + R.uniform(-0.35, 0.35)
            dome[(x, y)] = pal[max(0, min(4, round(t)))]
    p.over(dome)
    for k in range(clods):   # each clod starts near the crown and rolls outward, then another takes its place
        ang = (k * 0.7549 % 1) * 2 - 1; roll = ((k * 0.5698 + (n if kind == 'go' else n * 0.5) / 4) % 1)
        out = 0.25 + roll * 0.7; x = cx + ang * wide * out; y = foot - tall * (1 - (abs(ang) * out) ** 1.6) * (1 - roll * 0.92) + size * 0.6
        rad = size * (0.5 + (k * 0.77 % 1) * 0.5); shade = 1 if ang > 0.35 else 0
        p.ball(x, min(foot - 0.6, y), rad * 1.15, rad * 0.9, pal[shade:] + pal[4:] * shade, foot + 1)
    if up:   # it splits open from the crown
        for i, side in enumerate((-0.8, 0.9, -0.2, 0.4)[:n + 1 if w > 30 else min(n + 1, 2)]):
            reach = wide * (0.35 + 0.16 * n) * side
            pts = [(cx, foot - tall + 1), (cx + reach * 0.45 + i % 2, foot - tall * 0.68), (cx + reach * 0.7 - 1, foot - tall * 0.42), (cx + reach, foot - tall * 0.2)]
            p.cracked(pts, pal[4], pal[1] if w > 30 else None)
    if under and (kind != 'in'): under(p, cx, foot, tall, n if up else -1)
    jump = {'go': 3, 'up': 3 + n * 2, 'in': 3}[kind]
    for k in range(jump):   # crumbs in the air
        a = (k * 0.618 + n * 0.29) % 1 * 2 - 1; x = cx + a * wide * 0.95; y = foot - tall * (1.05 - abs(a) * 0.55) - 1 - (k * 5 + n * 3) % (4 + (n if up else 0) + h // 16)
        q = [(x, y)] + ([(x + 1, y), (x, y + 1)] if k % 3 == 0 and w > 30 else [])
        for a_, b_ in q: p.air += ((round(a_), round(b_), pal[k % 3]),)
    return p

# What breaks through, by the frame coming up (-1 travelling)
def beetle(p, cx, foot, tall, n):
    out = max(0, n)
    top = foot - tall - 0.6 - out * 0.5; half = 4.6 + out * 0.8; low = round(top + 3 + out * 0.9)
    p.ball(cx, top + 4, half, 4.4, SHELL, low)   # the hump of its back, in the crown
    x, y = round(cx + 0.5), round(top)
    for q in range(y + 1, low + 1): p.put(x, q, SHELL[4])
    p.dots([(x - 3, y + 1), (x - 2, y + 1)], SHELL[0])
    for k in range(-3, 4):   # earth still heaped against it
        if (k + n) % 2: p.ball(cx + k * half / 3, low + 0.8, 1.3, 1, EARTH)
def mole(p, cx, foot, tall, n):
    if n < 1: return
    x, y = round(cx), round(foot - tall)
    if n >= 2: p.ball(cx, y, 3, 2.4, P('#a08064', '#7c5e48', '#5c4436', '#443028', '#30221e'), y + 1); p.dots([(x, y - 1), (x + 1, y - 1)], SNOUT[1]); p.put(x, y - 1, SNOUT[0])
    for side in (-1, 1):   # its claws over the edge
        for i in range(3): p.put(x + side * (4 + i * (1 if n < 3 else 1)) + (0 if side < 0 else 1), y + 2 + i, CLAW[0]); p.put(x + side * (4 + i) + (0 if side < 0 else 1), y + 3 + i, CLAW[2])
PAINTED = Image.open(os.path.join(ROOT, 'art/guardians/rootgnawer.png')).convert('RGBA')
HUMP, BACK = 49, 10   # the middle of its back in its first frame, and the row of its top
def gnawer(p, cx, foot, tall, n):
    """the Rootgnawer: its own painted back, the growths and the axes in it, riding in the crown and heaving out as it comes"""
    show = (13, 17, 22, 28)[n] if n >= 0 else 11; top = round(foot - tall) - (3 if n < 0 else 2 + n * 2); half = 17 + max(0, n) * 3
    cells = {}
    for y in range(show):
        reach = half * math.sqrt(min(1, (y + 3) / show * 1.15))
        for x in range(-half, half + 1):
            c = PAINTED.getpixel((HUMP + x, BACK + y))
            if c[3] and abs(x) <= reach and y < show - (x / half) ** 2 * -1.5 - 1: cells[(round(cx) + x, top + y)] = c[:3]
    p.over(cells)
    for k in range(15):   # the ground still heaped against it
        a = k / 7 - 1; x = cx + a * half; y = top + show - 0.5 + 3 * a * a + (k * 5 % 3) * 0.7
        p.ball(x, y, 2.2 + (k * 3 % 4) * 0.4, 1.8 + (k * 2 % 3) * 0.3, DEEP)

def lava(w, h, frame):
    """the lava lurker: a swelling in its pool, plates of crust riding on it"""
    p, cx, foot = Heap(w, h), w / 2 - 0.5, h - 3
    kind, n = frame[:2], int(frame[2]); up = kind == 'up'
    grow = {'go': 1 + 0.04 * (n % 2), 'up': 1.06 + n * 0.09, 'in': (0.6, 0.85)[n % 2]}[kind]; rx, ry = 8.4 * min(1.15, grow), 5.6 * grow
    for k, rad in enumerate((1.22, 1.1)):   # rings going out over the pool
        for x in range(w):
            a = (x - cx) / (rx * rad)
            if abs(a) < 1 and (x + n + k) % 5: p.put(x, round(foot + 0.4 + (1 - k * 0.4) * math.sqrt(1 - a * a)), FIRE[2 + k])
    for y in range(int(foot - ry) - 1, foot + 1):
        for x in range(w):
            a, b = (x - cx) / rx, (foot - y) / ry; d = a * a + b ** 1.8
            if d > 1: continue
            t = 1.7 + a * 0.9 - b * 1.3 + d * 1.1
            p.put(x, y, FIRE[max(0, min(4, round(t)))])
    for k in range(6):   # the plates, sliding off the crown; coming up, they are thrown apart
        a = (k * 0.618 % 1) * 2 - 1; roll = (k * 0.41 + (n / 4 if kind == 'go' else 0.1 * n)) % 1
        out = (0.2 + 0.75 * roll) * (1 + 0.12 * n if up else 1); x = cx + a * rx * out; y = foot - ry * (1 - (abs(a) * out) ** 1.7) * (1 - roll * 0.75)
        if up and n == 3 and abs(a) < 0.35: continue
        p.ball(x, y + 0.8, 2 - roll * 0.5, 1.2, CRUST, foot)
    if up and n >= 2:   # two hot eyes under it
        y = round(foot - ry * 0.55); p.dots([(cx - 2.5, y), (cx + 2.5, y), (cx - 1.5, y), (cx + 3.5, y)], CRUST[4]); p.px = {(round(x), y_): c for (x, y_), c in p.px.items()}
        for x in (9, 14): p.put(x, y, FIRE[0]); p.put(x, y - 1, CRUST[4])
    for k in range(3 + (n * 2 if up else 0)):
        a = (k * 0.618 + n * 0.31) % 1 * 2 - 1; p.air += ((round(cx + a * rx), round(foot - ry * (1.1 - abs(a) * 0.5) - 1 - (k * 3 + n * 2) % 5), FIRE[k % 3]),)
    return p

SMALL, BIG = (24, 20), (72, 48)
ROWS = {
    'earth': lambda f: heap(*SMALL, 8, 7, EARTH, f, 3), 'lava': lambda f: lava(*SMALL, f),
    'mole': lambda f: heap(*SMALL, 8, 7, EARTH, f, 3, mole), 'beetle': lambda f: heap(*SMALL, 8.4, 6, EARTH, f, 8, beetle),
    'rootgnawer': lambda f: heap(*BIG, 24, 19, DEEP, f, 5, gnawer, clods=34, size=2.8),
}

def build(path):
    big = ['rootgnawer']; cells = [(n, BIG if n in big else SMALL) for n in ROWS]
    img = Image.new('RGBA', (len(FRAMES) * BIG[0], sum(c[1] for _, c in cells)), (0, 0, 0, 0)); y0 = 0
    for name, (w, h) in cells:
        for col, f in enumerate(FRAMES):
            p = ROWS[name](f); p.edged(hexc('#5a1810' if name == 'lava' else '#1e1412'))
            for (x, y), c in p.px.items():
                if 0 <= x < w and 0 <= y < h: img.putpixel((col * w + int(x), y0 + int(y)), tuple(c) + (255,))
        y0 += h
    save_sheet(img, path)

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets/sprites/mounds.png'))
