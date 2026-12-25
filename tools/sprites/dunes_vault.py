# Draws the first pictures of the Sun Vault and of what the sun is sent by (roadmap 278): python3 tools/sprites/dunes_vault.py [vault sun]
# From then on they are paintings: paint over them, keep their size, run build_art.py. This script keeps one you have
# painted since. What each cell holds: art/README.md, "The Sun Vault"; the layout: src/data/dunesLand.js ROOMS and MARKS.
import math, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from guardians import paint
from guardians.paint import ell, cap, poly, ramp, hx, noise, mix
from artsrc import save_sheet
from dunes_marks import canvas, onto, tone, tube, STONE, BRONZE, SAND, WOOD, DARK

OUT = 'assets/sprites'
WALL = ramp('#2e1d17', '#553725', '#7a5234', '#9c6d43', '#b98852', '#d3a566', '#ecc88a')     # the walls' warm stone
PAVE = ramp('#33241d', '#4c382b', '#5f4736', '#6d5340', '#7a5f49', '#8b6d54', '#a18466')     # the floor, darker, so what stands on it shows
LAPIS = ramp('#14263a', '#1f4460', '#2f6a86', '#58a0b0')
GLASS = ramp('#12333c', '#235c66', '#3f8c94', '#7cc6c4', '#d4f6ec')
GOLD = ramp('#5a3512', '#a86a22', '#e0a03a', '#ffd569', '#fff2b8')
LIGHT, HOT = hx('#ffe08a'), hx('#fffbe4')

# ---- the room: dunes-vault.png, 256 x 176 ----
class Pic:
    """a plain picture, painted a pixel at a time, joining itself where wrap says"""
    def __init__(self, w, h, wrap=False): self.w, self.h, self.wrap, self.px = w, h, wrap, {}
    def dot(self, x, y, c):
        x, y = math.floor(x), math.floor(y)
        if self.wrap: x %= self.w; y %= self.h
        if 0 <= x < self.w and 0 <= y < self.h: self.px[(x, y)] = c
    def line(self, x0, y0, x1, y1, c):
        n = max(1, math.ceil(max(abs(x1 - x0), abs(y1 - y0))))
        for i in range(n + 1): self.dot(x0 + (x1 - x0) * i / n + .5, y0 + (y1 - y0) * i / n + .5, c)
    def rect(self, x, y, w, h, c):
        for j in range(h):
            for i in range(w): self.dot(x + i, y + j, c)
    def ring(self, X, Y, r, c, t=1.0):
        for y in range(math.floor(Y - r - 1), math.ceil(Y + r + 2)):
            for x in range(math.floor(X - r - 1), math.ceil(X + r + 2)):
                if r - t < math.hypot(x + .5 - X, y + .5 - Y) <= r: self.dot(x, y, c)

def floor():
    """128 square of long flagstones in staggered courses, a few with a sign cut in them, sand in the joints"""
    c = Pic(128, 128, True)
    for row in range(8):
        x, n = (row * 11) % 16, 0; cuts = []; at = x
        while at < x + 128: w = min(x + 128 - at, (16, 24, 32, 24)[int(noise(row, n, 5) * 4)]); cuts.append((at, w)); at += w; n += 1
        for i, (a, w) in enumerate(cuts):
            if w < 9: w0 = w
            base = 3.4 + (noise(row, i, 8) - .5) * 1.5; warm = noise(row, i, 9)
            for y in range(16):
                for k in range(w):
                    v = base + (.8 if y == 1 or k == 1 else -.7 if y == 14 or k == w - 2 else 0) + (noise((a + k) // 3, (row * 16 + y) // 2, 11) - .5) * .7
                    if noise(a + k, row * 16 + y, 12) > .975: v -= 1.3
                    t = PAVE[1] if y == 15 or k == w - 1 else tone(PAVE, v)
                    if warm > .72 and not (y == 15 or k == w - 1): t = mix(t, hx('#9a5a3a'), .22)      # a redder stone here and there
                    c.dot(a + k, row * 16 + y, t)
            X, Y = a + w // 2, row * 16 + 7
            if noise(row, i, 21) > .8 and w > 16:   # a sign, worn by feet
                for d, col in ((1, PAVE[5]), (0, PAVE[1])):
                    if i % 3 == 0: c.ring(X, Y + d, 4, col); c.dot(X - 1, Y + d - 1, col); c.dot(X, Y + d - 1, col)
                    elif i % 3 == 1: [c.line(X - 5, Y - 3 + q * 3 + d, X - 2, Y - 4 + q * 3 + d, col) or c.line(X - 2, Y - 4 + q * 3 + d, X + 4, Y - 3 + q * 3 + d, col) for q in range(3)]
                    else: c.line(X - 5, Y + d, X, Y - 3 + d, col); c.line(X, Y - 3 + d, X + 5, Y + d, col); c.line(X - 5, Y + d, X + 5, Y + d, col); c.line(X, Y + d, X, Y + 4 + d, col)
            elif noise(row, i, 22) > .7:   # a crack, sand in it
                x0, y0 = a + 3 + int(noise(row, i, 23) * (w - 8)), row * 16 + 1
                for q in range(12): c.dot(x0, y0 + q, PAVE[1]); c.dot(x0 + 1, y0 + q, PAVE[5]); x0 += (0, 1, 0, -1, 1)[int(noise(q, i + row * 9, 24) * 5)]
    for n in range(70):   # sand blown in and trodden about
        X, Y = noise(n, 1, 31) * 128, noise(n, 2, 31) * 128
        for q in range(2 + n % 4): c.dot(X + q, Y + (q % 3 == 2), mix(PAVE[5], SAND[1], .35))
    return c
def border():
    """an inlaid line of blue and gold round the foot of every wall: N S W E, then the corners a wall only touches: NW NE SW SE"""
    out = []
    band = [(3, PAVE[1]), (4, GOLD[1]), (5, LAPIS[1]), (6, LAPIS[2]), (7, GOLD[1]), (8, PAVE[1])]
    def shade(col, x, y): return mix(col, PAVE[3], .28 + .3 * (noise(x // 2, y // 2, 41) > .6))
    for k in 'NSWE':
        c = Pic(16, 16)
        for i in range(16):
            for d, col in band:
                x, y = {'N': (i, d), 'S': (i, 15 - d), 'W': (d, i), 'E': (15 - d, i)}[k]
                if d in (5, 6) and i % 8 == 3: col = GOLD[2]
                c.dot(x, y, shade(col, x, y))
        out.append(c)
    for fx, fy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        c = Pic(16, 16)
        for y in range(9):
            for x in range(9):
                col = dict(band).get(max(x, y))
                if col: X, Y = 15 - x if fx else x, 15 - y if fy else y; c.dot(X, Y, shade(col, X, Y))
        out.append(c)
    return out
def medal():
    """the sun in the floor, 80 across: a face, rays by turns bronze and blue, a ring of the year's days"""
    c = Pic(80, 80); M = 40
    for y in range(80):
        for x in range(80):
            dx, dy = x + .5 - M, y + .5 - M; r = math.hypot(dx, dy); a = math.atan2(dy, dx)
            if r > 39: continue
            lit = (-dx - dy) / (r + 1) * .5
            if r > 37.6: t = PAVE[0]
            elif r > 35.5: t = tone(BRONZE, 2.6 + lit * 2)
            elif r > 29.5: t = LAPIS[1] if (a * 36 / math.pi / 2) % 1 > .22 else GOLD[2] if 31 < r < 34.5 else LAPIS[1]
            elif r > 28: t = tone(BRONZE, 2.2 + lit * 2)
            elif r > 12.5:
                k = (a / (math.pi * 2) * 16) % 1; w = abs(k - .5) * 2; n = int(a / (math.pi * 2) * 16 + 32) % 2; reach = 27 if n else 21
                on = w < (1 - (r - 12) / (reach - 11)) * 1.05
                t = (tone(BRONZE, 3.4 if k < .5 else 2.3) if n else (LAPIS[3] if k < .5 else LAPIS[2])) if on else tone(PAVE, 2.4)
            elif r > 11: t = BRONZE[1]
            else: t = tone(BRONZE, 3.5 + lit * 1.7)
            if noise(x // 2, y // 2, 51) > .8: t = mix(t, PAVE[3], .45)
            c.dot(x, y, mix(t, PAVE[3], .22))
    for s in (-1, 1): c.line(M + s * 4 - 1.5, M - 2, M + s * 4 + .5, M - 2, BRONZE[0]); c.line(M + s * 4 - 2, M - 4, M + s * 4 + 1, M - 5, BRONZE[1])
    c.line(M - .5, M - 2, M - .5, M + 2, BRONZE[1]); c.line(M - 3, M + 5, M + 2, M + 5, BRONZE[0]); c.line(M - 4, M + 4, M - 4, M + 4, BRONZE[0]); c.line(M + 3, M + 4, M + 3, M + 4, BRONZE[0])
    for x0, y0, n in ((22, 12, 26), (55, 40, 22)):   # cracked across, since
        for q in range(n): c.dot(x0, y0 + q, PAVE[1]); x0 += (0, 1, 0, 1, -1)[int(noise(q, n, 52) * 5)]
    return c
def wall(tall):
    """a wall's face, 128 long and joining itself: a lit brink, a painted band, a register of carving, a dado in shade"""
    c = Pic(128, tall, False); small = tall < 20
    for y in range(tall):
        for x in range(128):
            block = (x + (32 if y > tall * .55 else 0)) % 64
            v = 4.1 - y / tall * 1.5 + (noise(x // 3, y // 2, 61) - .5) * .8 + (noise(x // 32, 0, 62) - .5) * .5
            if y == 0: v = 6
            elif y == 1: v = 5.4
            elif y == 2: v = 2
            elif block == 0: v -= 1.4
            elif block == 1: v += .6
            if noise(x, y, 63) > .97: v -= 1
            c.dot(x, y, tone(WALL, max(.6, v)))
    y0 = 4 if not small else 3
    for x in range(128):   # the painted band
        for d, col in ((0, BRONZE[3]), (1, LAPIS[2] if (x // 4) % 2 else LAPIS[1]), (2, BRONZE[2])):
            if small and d == 2: continue
            if noise(x // 3, d, 64) < .86: c.dot(x, y0 + d, mix(col, WALL[2], .12))
    if small:
        for x in range(128): c.dot(x, tall - 1, WALL[0]); c.dot(x, tall - 2, WALL[1])
        return c
    def cut(f):   # carved: shade on the upper left of each line, light under it
        class D:
            def __init__(s, dx, dy, col): s.a = (dx, dy, col)
            def line(s, x0, y0, x1, y1): dx, dy, col = s.a; c.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, col)
            def ring(s, X, Y, r, t=1.0): dx, dy, col = s.a; c.ring(X + dx, Y + dy, r, col, t)
            def fill(s, x, y, w, h): dx, dy, col = s.a; c.rect(x + dx, y + dy, w, h, col)
        f(D(1, 1, WALL[5])); f(D(0, 0, WALL[1]))
    B = 21   # the figures' ground line
    def sun(d, X):
        d.ring(X, 14, 5, 5)
        for q in range(8): a = q * math.pi / 4; d.line(X - .5 + math.cos(a) * 6.5, 13.5 + math.sin(a) * 6.5, X - .5 + math.cos(a) * 8, 13.5 + math.sin(a) * 8)
    def person(d, X, h, arm): d.fill(X - 1, B - h, 3, 3); d.fill(X - 2, B - h + 4, 5, 3); d.line(X - 1, B - h + 7, X - 2, B); d.line(X, B - h + 7, X, B); d.line(X + 1, B - h + 7, X + 2, B); d.line(X + 3 * arm, B - h + 5, X + 5 * arm, B - h + 2)
    def eye(d, X): d.line(X - 7, 14, X, 10); d.line(X, 10, X + 7, 14); d.line(X - 7, 14, X, 17); d.line(X, 17, X + 7, 14); d.ring(X + .5, 14, 2.6, 3); d.line(X - 1, 18, X - 3, B); d.line(X - 7, 9, X, 7.6); d.line(X, 7.6, X + 6, 9)
    def throne(d, X): person(d, X, 13, 1); d.line(X - 4, B, X - 4, B - 11); d.line(X - 4, B - 4, X + 2, B - 4); d.line(X + 6, B, X + 6, B - 13); d.fill(X - 2, B - 15, 5, 1)
    def boat(d, X): d.line(X - 9, 16, X - 6, 19); d.line(X - 6, 19, X + 6, 19); d.line(X + 6, 19, X + 9, 16); d.ring(X, 13, 3.6, 4); d.line(X - 9, B, X + 9, B)
    cut(lambda d: sun(d, 12)); c.ring(12, 14, 4, BRONZE[3], 4); c.ring(11.5, 13.5, 2, BRONZE[5], 2)
    cut(lambda d: [person(d, X, h, 1 if X < 50 else -1) for X, h in ((28, 13), (37, 11), (46, 12))])
    cut(lambda d: eye(d, 64)); cut(lambda d: throne(d, 82)); cut(lambda d: boat(d, 101)); c.ring(101, 13, 2.6, BRONZE[3], 3)
    cut(lambda d: [person(d, 119, 12, -1)])
    for x in range(128):   # the dado
        c.dot(x, B + 2, WALL[5]); c.dot(x, B + 3, WALL[1])
        for y in range(B + 4, tall): c.dot(x, y, tone(WALL, 2.3 - (y - B - 4) * .45 - (1 if x % 16 == 0 else 0) + (.7 if x % 16 == 1 else 0)))
    return c
def vault_sheet():
    img = Image.new('RGBA', (256, 176), (0, 0, 0, 0))
    def put(p, X, Y):
        for (x, y), v in p.px.items(): img.putpixel((X + x, Y + y), tuple(v[:3]) + (255,))
    put(floor(), 0, 0); put(medal(), 128, 0); put(wall(29), 0, 128); put(wall(12), 0, 160)
    for i, b in enumerate(border()): put(b, 128 + i * 16, 96)
    return img

# ---- the pieces: dunes-sun.png, 320 x 120, in cells 32 x 40 with the foot at (16, 34) ----
INK = '#24160f'
def plinth(c, r=9): c.part([ell(16, 34, r, 3.6)], STONE, lift=-.2); c.part([ell(16, 32, r - 1.5, 3)], STONE, lift=.15)
def mirror(turned, lit):
    """a polished plate between two posts, standing along its diagonal: '/' climbs to the right, its turned twin to the left"""
    c = canvas(32, 40, INK); plinth(c, 10)
    L, R = ((5, 35), (27, 28)) if not turned else ((5, 28), (27, 35)); H = 14
    far, near = (R, L) if not turned else (L, R)
    c.part([cap(far[0], far[1] - H - 1, far[0], far[1], 1.5)], BRONZE, lift=-.15); c.part([ell(far[0], far[1] - H - 2, 2, 2)], BRONZE)
    corners = [(L[0], L[1] - H), (R[0], R[1] - H), (R[0], R[1] - 2), (L[0], L[1] - 2)]
    c.part([poly(*corners)], BRONZE, flat=.5)
    inner = c.part([poly((L[0] + 3, L[1] - H + 2), (R[0] - 2, R[1] - H + 3), (R[0] - 2, R[1] - 4.5), (L[0] + 3, L[1] - 5.5))], [BRONZE[4]], edge=False)
    slope = (R[1] - L[1]) / (R[0] - L[0])
    for (x, y) in inner:   # what it shows: the sky it was made for, and the shine going across
        v = y - (L[1] - H + (x - L[0]) * slope); g = (x + (y if not turned else -y)) % 14
        t = tone(ramp('#c79a58', '#b07c40', '#94602f', '#7a4a26', '#5f381f'), v / H * 4.6)
        if lit: t = mix(HOT, LIGHT, min(1, v / H))
        elif g in (3, 4, 5) or g == 8: t = mix(t, hx('#ffe6b0'), .62)
        c.px[(x, y)] = t
    c.part([cap(near[0], near[1] - H - 1, near[0], near[1], 1.7)], BRONZE); c.part([ell(near[0], near[1] - H - 2, 2.3, 2.3)], BRONZE, lift=.15); c.part([ell(near[0], near[1] + .5, 3, 1.6)], BRONZE, lift=-.1)
    c.done()
    if lit:
        for d in range(-5, 6): c.px[(16 + d, 23)] = HOT; c.px[(16, 23 + d)] = HOT
    return c
def eye(lit):
    """a stone head's one eye on its own block: a heavy lid, shut; open, a gold iris and the light in it"""
    c = canvas(32, 40, INK)
    c.part([poly((4, 36), (6, 8), (9, 5), (23, 5), (26, 8), (28, 36))], STONE, flat=.55, tex=lambda X, Y, v: v + (.2 if X < 8 else -.25 if X > 24 else 0) - (.12 if noise(X // 2, Y // 2, 71) > .82 else 0))
    c.part([poly((2, 37), (3, 32), (29, 32), (30, 37))], STONE, flat=.45); c.stroke([(3, 32), (28, 32)], STONE[6])
    c.stroke([(8, 6), (23, 6)], STONE[6])
    c.part([poly((6, 13), (11, 9), (21, 9), (26, 13), (25, 15), (20, 12), (12, 12), (7, 15))], BRONZE, flat=.62)        # the brow
    c.part([poly((4, 20), (10, 14.5), (16, 13), (22, 14.5), (28, 20), (22, 25), (16, 26.5), (10, 25))], [hx('#2a1a14')], edge=False)
    if lit:
        c.part([poly((6, 20), (11, 16), (16, 14.6), (21, 16), (26, 20), (21, 24), (16, 25), (11, 24))], [HOT], edge=False)
        c.part([ell(16, 20, 5.2, 5.2)], GOLD, lift=.05); c.part([ell(16, 20, 2.3, 2.6)], [hx('#3a1c10')], edge=False)
        for a in range(8): c.dot(16 + math.cos(a * math.pi / 4) * 3.7, 20 + math.sin(a * math.pi / 4) * 3.7, GOLD[4])
        c.dot(14, 18, HOT); c.dot(15, 18, HOT); c.dot(14, 19, HOT)
    else:
        c.part([poly((6, 20), (11, 15.6), (16, 14.4), (21, 15.6), (26, 20), (21, 23), (16, 24), (11, 23))], STONE, flat=.42, edge=False)
        for a, b in (((6, 20), (11, 23)), ((11, 23), (20, 23)), ((20, 23), (25, 20))): c.stroke([a, b], STONE[0])
        c.stroke([(9, 17), (15, 15), (21, 16)], STONE[5])
        for X in (9, 13, 18, 22): c.stroke([(X, 24), (X, 25)], STONE[1])
    c.part([poly((13, 27), (18, 27), (16, 32))], LAPIS if not lit else GOLD, flat=.7)                                    # its one tear
    c.done()
    return c
def glass(lit):
    c = canvas(32, 40, INK); plinth(c, 7)
    c.part([cap(16, 25, 16, 32, 1.8)], BRONZE); c.part([ell(16, 28.5, 3, 1.8)], BRONZE, lift=.1)
    c.part([ell(16, 20, 8.5, 8.5)], BRONZE, lift=-.05)
    c.part([ell(16, 20, 6.4, 6.4)], GLASS if not lit else ramp('#d99a3e', '#ffcf62', '#ffe9a0', '#fff8d8', '#ffffff'), lift=.1)
    for q in ((12, 18), (12, 17), (13, 16), (14, 15)): c.dot(*q, hx('#ffffff'))
    c.stroke([(18, 24), (20, 22)], GLASS[4] if not lit else HOT)
    for a in range(8): c.part([ell(16 + math.cos(a * math.pi / 4) * 8.6, 20 + math.sin(a * math.pi / 4) * 8.6, 1.3, 1.3)], BRONZE, lift=.2)
    c.done()
    if lit:
        for d in range(-4, 5): c.px[(16 + d, 20)] = HOT; c.px[(16, 20 + d)] = HOT
    return c
def well(lit):
    """where the sun comes in: a bronze sun set in a block, a slot through its middle that opens to the right"""
    c = canvas(32, 40, INK)
    c.part([poly((5, 36), (6, 6), (26, 6), (27, 36))], STONE, flat=.55, tex=lambda X, Y, v: v + (.2 if X < 8 else -.25 if X > 23 else 0) - (.12 if noise(X // 2, Y // 2, 81) > .82 else 0))
    c.part([poly((3, 9), (3, 4), (29, 4), (29, 9))], STONE, flat=.6); c.stroke([(3, 4), (28, 4)], STONE[6]); c.part([poly((3, 37), (4, 33), (28, 33), (29, 37))], STONE, flat=.45); c.stroke([(4, 33), (27, 33)], STONE[6])
    for a in range(12): t = a * math.pi / 6 + .26; c.part([poly((16 + math.cos(t - .2) * 6, 21 + math.sin(t - .2) * 6), (16 + math.cos(t) * 11.5, 21 + math.sin(t) * 11.5), (16 + math.cos(t + .2) * 6, 21 + math.sin(t + .2) * 6))], BRONZE, flat=.75 if t < math.pi * .9 or t > 5 else .4, edge=False)
    c.part([ell(16, 21, 7.6, 7.6)], BRONZE)
    c.part([poly((12, 24), (12, 30), (29, 30), (29, 24))], STONE, flat=.35); c.part([poly((13, 25), (13, 29), (29, 29), (29, 25))], [hx('#1c1210')], edge=False)   # the slot, at the height the beam goes
    hole = c.part([ell(16, 20, 4.4, 4.4)], [hx('#1c1210')], edge=False)
    if lit:
        for (x, y) in hole: c.px[(x, y)] = HOT if math.hypot(x - 15.5, y - 19.5) < 3.2 else LIGHT
        for x in range(13, 30):
            for y in range(25, 30): c.px[(x, y)] = HOT if y in (26, 27, 28) else LIGHT
    c.done()
    return c
def door(part):
    """a slab of stone and bronze with a sun rising on it: its left half, its right half, or a narrow one whole. 16 x 40"""
    W = 32 if part != 'whole' else 16; c = canvas(W, 40, INK); M = W / 2
    c.part([poly((0, 37), (0, 3), (W, 3), (W, 37))], WALL, flat=.62, tex=lambda X, Y, v: v - (.14 if noise(X // 2, Y // 2, 91) > .8 else 0))
    for y in (3, 4): c.stroke([(1, y), (W - 2, y)], WALL[6 if y == 3 else 5])
    for y in (8, 31): c.part([poly((0, y - 1.5), (W, y - 1.5), (W, y + 1.5), (0, y + 1.5))], BRONZE, flat=.65); [c.dot(x, y - .5, BRONZE[5]) for x in range(2, W, 5)]
    r = 7 if W == 32 else 4.5
    for a in range(9): t = math.pi + a * math.pi / 8; c.stroke([(M - .5 + math.cos(t) * (r + 2), 25 + math.sin(t) * (r + 2)), (M - .5 + math.cos(t) * (r + 6 if W == 32 else r + 3), 25 + math.sin(t) * (r + 6))], BRONZE[4 if a < 5 else 2])
    c.part([ell(M, 26, r, r)], BRONZE, keep=lambda x, y: y < 26); c.stroke([(1, 26), (W - 2, 26)], WALL[1]); c.stroke([(1, 27), (W - 2, 27)], WALL[5])
    if W == 32: c.stroke([(15, 4), (15, 36)], WALL[0]); c.stroke([(16, 4), (16, 36)], WALL[5])
    c.done()
    if W == 16: return c
    o = canvas(16, 40, INK); o.px = {(x % 16, y): v for (x, y), v in c.px.items() if (x < 16) == (part == 'left')}; return o
def chest(open_):
    c = canvas(32, 40, INK)
    if open_:
        c.part([poly((5, 22), (7, 13), (25, 13), (27, 22))], WOOD, flat=.4); c.part([poly((8, 21), (9, 15), (23, 15), (24, 21))], [hx('#3a2018')], edge=False)
        for X in (6, 24): c.part([poly((X, 22), (X + .5, 13), (X + 2.5, 13), (X + 2.5, 22))], BRONZE, flat=.6)
        c.part([poly((5, 21), (27, 21), (26, 26), (6, 26))], [hx('#180d0a')], edge=False)
    else:
        c.part([poly((4, 25), (5, 18), (9, 14), (23, 14), (27, 18), (28, 25))], WOOD, flat=.72, tex=lambda X, Y, v: v + (.25 if Y < 17 else -.05 if Y > 21 else .08))
        for y in (17, 21): c.stroke([(7, y), (25, y)], WOOD[1])
        for X in (6, 22): c.part([poly((X, 25), (X + 1, 15.5), (X + 4, 15.5), (X + 4.5, 25))], BRONZE, flat=.65)
    c.part([poly((4, 24), (28, 24), (27, 36), (5, 36))], WOOD, flat=.55); c.stroke([(5, 29), (26, 29)], WOOD[1]); c.stroke([(5, 32), (26, 32)], WOOD[1])
    c.part([poly((4, 24), (28, 24), (28, 26.5), (4, 26.5))], BRONZE, flat=.7)
    for X in (5, 23): c.part([poly((X, 26), (X + 4, 26), (X + 4, 36), (X, 36))], BRONZE, flat=.55); c.dot(X + 1, 28, BRONZE[5]); c.dot(X + 1, 33, BRONZE[5])
    c.part([ell(16, 28, 3.6, 3.6)], BRONZE, lift=.2); c.stroke([(16, 27), (16, 29)], BRONZE[0])
    for a in (0, 1, 3, 4): t = math.pi + a * math.pi / 4; c.dot(16 + math.cos(t) * 5, 28 + math.sin(t) * 5, BRONZE[4])
    c.done(); return c
def stair():
    """steps going down, a kerb of stone and bronze round them"""
    c = canvas(32, 40, INK)
    c.part([poly((2, 37), (2, 12), (30, 12), (30, 37))], STONE, flat=.55); c.stroke([(2, 12), (29, 12)], STONE[6])
    c.part([poly((4, 37), (4, 14), (28, 14), (28, 37))], BRONZE, flat=.4); c.part([poly((6, 37), (6, 16), (26, 16), (26, 37))], [DARK], edge=False)
    for n in range(5): y = 36 - n * 4; k = n * .2; c.part([poly((6 + n, y - 3), (26 - n, y - 3), (26 - n, y + 1), (6 + n, y + 1))], [mix(STONE[3], DARK, k)], edge=False); c.stroke([(6 + n, y - 3), (25 - n, y - 3)], mix(STONE[6], DARK, k))
    c.done(); return c
def plaque():
    c = canvas(32, 40, INK)
    c.part([poly((6, 36), (7, 11), (11, 6), (21, 6), (25, 11), (26, 36))], STONE, flat=.6, tex=lambda X, Y, v: v + (.18 if X < 9 else -.22 if X > 22 else 0) - (.12 if noise(X // 2, Y // 2, 95) > .84 else 0))
    c.part([poly((4, 37), (5, 33), (27, 33), (28, 37))], STONE, flat=.45); c.stroke([(5, 33), (26, 33)], STONE[6])
    c.part([ell(16, 13, 3.6, 3.6)], BRONZE); [c.stroke([(16 + math.cos(t) * 5, 13 + math.sin(t) * 5), (16 + math.cos(t) * 6, 13 + math.sin(t) * 6)], BRONZE[2]) for t in (0, math.pi, math.pi * 1.25, math.pi * 1.5, math.pi * 1.75)]
    for n in range(4):
        for x in range(10, 23):
            if x % 4 != 3 and noise(x // 2, n, 96) > .22: c.dot(x, 20 + n * 3, STONE[1]); c.dot(x, 21 + n * 3, STONE[5])
    c.done(); return c
def hoard(full):
    """what the king took with him, 128 x 40, heaped along a wall; and what is left when you have been"""
    c = canvas(128, 40, '#3a220e')
    def heap(X, w, h):
        c.part([poly((X - w, 37), (X - w * .7, 37 - h * .45), (X - w * .25, 37 - h * .95), (X + w * .2, 37 - h), (X + w * .7, 37 - h * .5), (X + w, 37))], GOLD, flat=.45, tex=lambda x, y, v: v + (noise(x // 2, y, 97) - .5) * .9 - (x - X) / w * .15)
        for n in range(int(w * h / 14)):
            a, k = (noise(n, 3, int(X)) - .5) * 2, noise(n, 4, int(X)); x = X + a * w * .85; y = 36 - k * h * (1 - abs(a)) * .85
            c.stroke([(x - 1, y), (x + 1, y)], GOLD[4]); c.stroke([(x - 1, y + 1), (x + 1, y + 1)], GOLD[1])
    def urn(X, y, T): c.part([ell(X, y - 7, 5, 6)], T); c.part([cap(X - 2, y - 14, X + 2, y - 14, 1.5)], T, lift=.2); c.part([cap(X - 2, y - 1, X + 2, y - 1, 1.6)], T); c.stroke([(X - 4, y - 8), (X + 3, y - 8)], GOLD[3])
    def gem(X, y, T): c.part([poly((X - 3, y - 2), (X, y - 5), (X + 3, y - 2), (X, y + 1))], T, flat=.7); c.dot(X - 1, y - 3, hx('#ffffff'))
    red, green = ramp('#4a1020', '#a02838', '#e0586a', '#ffb0b8'), ramp('#0e3a2a', '#1f7a54', '#4cc08a', '#b8f4d4')
    if full:
        c.part([ell(33, 15, 11, 11)], BRONZE); c.part([ell(33, 15, 8, 8)], BRONZE, lift=.2); c.part([ell(33, 15, 3, 3)], LAPIS)                # a great shield
        c.part([poly((88, 37), (90, 9), (102, 9), (104, 37))], LAPIS, flat=.6); c.part([ell(96, 9, 6, 7)], GOLD, lift=.1); c.part([poly((89, 6), (91, 17), (94, 17), (93, 5))], LAPIS, flat=.7); c.part([poly((99, 5), (98, 17), (101, 17), (103, 6))], LAPIS, flat=.4)   # a king's coffin, stood on end
        for X in (94, 98): c.stroke([(X, 9), (X + 1, 9)], GOLD[0])
        for y in (20, 25, 30): c.stroke([(90, y), (102, y)], GOLD[3])
        heap(20, 19, 17); heap(47, 17, 20); heap(80, 17, 18); heap(110, 17, 15); heap(64, 14, 9)
        urn(11, 36, LAPIS); urn(121, 36, ramp('#4a1f1c', '#8c3a2c', '#b9553a', '#dc8052')); c.part([cap(49, 17, 60, 9, 1.3)], BRONZE); c.part([ell(61, 8, 2.4, 2.4)], GOLD)          # a sceptre
        for X, y, T in ((26, 30, red), (43, 27, green), (53, 32, red), (76, 28, green), (86, 33, red), (108, 30, red), (64, 34, green), (36, 34, GLASS)): gem(X, y, T)
        c.part([poly((70, 21), (70, 14), (73, 17), (76, 12), (79, 17), (82, 14), (82, 21))], GOLD, lift=.1, flat=.8); c.dot(76, 18, red[2])      # a crown on the heap
    else:
        heap(18, 12, 5); heap(50, 13, 6); heap(104, 15, 6); urn(11, 36, LAPIS); c.part([ell(33, 27, 9, 9)], BRONZE, lift=-.05); c.part([ell(33, 27, 6.4, 6.4)], BRONZE, lift=.15)
        c.part([poly((88, 37), (90, 9), (102, 9), (104, 37))], LAPIS, flat=.6); c.part([ell(96, 9, 6, 7)], GOLD, lift=.1)
        c.part([poly((89, 6), (91, 17), (94, 17), (93, 5))], LAPIS, flat=.7); c.part([poly((99, 5), (98, 17), (101, 17), (103, 6))], LAPIS, flat=.4)
        for X in (94, 98): c.stroke([(X, 9), (X + 1, 9)], GOLD[0])
        for y in (20, 25, 30): c.stroke([(90, y), (102, y)], GOLD[3])
        for n in range(16): X = 6 + noise(n, 1, 99) * 114; c.stroke([(X, 36), (X + 1, 36)], GOLD[3])
        gem(66, 35, red)
    c.done(); return c
def sun_sheet():
    img = Image.new('RGBA', (320, 120), (0, 0, 0, 0))
    row = [mirror(False, False), mirror(True, False), mirror(False, True), mirror(True, True), eye(False), eye(True), glass(False), glass(True), well(False), well(True)]
    for i, c in enumerate(row): onto(img, c, i * 32, 0)
    for i, k in enumerate(('left', 'right', 'whole')): onto(img, door(k), i * 16, 40)
    for i, c in enumerate((chest(False), chest(True), stair(), plaque())): onto(img, c, 48 + i * 32, 40)
    for i, f in enumerate((True, False)): onto(img, hoard(f), i * 128, 80)
    return img

if __name__ == '__main__':
    all_ = dict(vault=vault_sheet, sun=sun_sheet)
    for k in sys.argv[1:] or all_: save_sheet(all_[k](), f'{OUT}/dunes-{k}.png')
