# Builds assets/sprites/thicket.png: python3 tools/sprites/thicket.py assets/sprites/thicket.png [preview.png]
# The dead trees and thick weeds of the western woods, Mournfield and the Briarwild (roadmap 272), drawn sorted with
# everyone (render/thicket.js, systems/duskmarch.js). 48 x 64 cells, a column per name in the order of
# THICKET_SHEET.names (src/data/sprites.js); the thing's own tile is the 16 x 16 at (16, 48), its feet near the bottom
# of it. Row 0 as drawn, row 1 winter. Original art. To paint it by hand, edit the PNG: this script then keeps it.
import sys
from artsrc import save_sheet
from carve import *

W, H, CX, FOOT = 48, 64, 24, 61
BARK = ramp('#a89480', '#857260', '#655447', '#483b34', '#2e2524')
GREY = ramp('#b4aea4', '#918a82', '#6e6863', '#4d4847', '#312d2f')
CHAR = ramp('#7c7470', '#565050', '#3c383a', '#2a272b', '#1c1a1e')
LEAF = ramp('#a2c864', '#6fa548', '#47803a', '#2f5e31', '#1e4027')   # nettles, thistles
DOCK = ramp('#b4c868', '#86a048', '#5d7c36', '#40592b', '#293c20')
BRAM = ramp('#8cb86a', '#5a8c4c', '#3b6a3e', '#294c32', '#1a3324')
REED = ramp('#e8dca0', '#c4b86c', '#94974c', '#687338', '#434f2a')
PINK = ramp('#f0b8f0', '#d07ad0', '#a050a8', '#6e347c', '#46204f')
FRAMES = []
def frame(name):
    def add(fn): FRAMES.append((name, fn)); return fn
    return add

# ---- dead trees: limbs that taper, bend and fork ----
def limb(c, out, x, y, way, n, w, bend=0.0, forks=(), tip=1.0):
    """from (x, y) towards way (degrees, 90 is up), n px long, w px thick to tip; forks: (at, turn, share of n)"""
    a = way
    for i in range(n):
        k = i / max(1, n - 1); t = w + (tip - w) * k; a += bend + c.R.uniform(-5, 5)
        x += math.cos(math.radians(a)); y -= math.sin(math.radians(a))
        r = t / 2
        for j in range(math.floor(y - r + .5), math.floor(y + r + .5)):
            for q in range(math.floor(x - r + .5), math.floor(x + r + .5)): out.add((q, j))
        out.add((round(x), round(y)))
        for at, turn, share in forks:
            if i == int(at * n): limb(c, out, x, y, a + turn, int(n * share), max(1, t * .62), bend * -.6, ((.45, -turn * .9, .6),) if n * share > 9 else ())
def roots(c, out, x, w):
    for d, n in ((-1, 6), (1, 6), (-1, 3), (1, 4)):
        for i in range(n): out |= {(round(x + d * (w / 2 - 1 + i)), FOOT - max(0, 3 - i) + j) for j in range(max(1, 3 - i // 2))}
def tree(c, pal, trunk, limbs, ground=True):
    out = set(); x, w, n, way, bend = trunk
    limb(c, out, x, FOOT, way, n, w, bend, (*limbs, (.8, 26, .22), (.86, -30, .2)), tip=1); roots(c, out, x, w)
    out = {q for q in out if q[1] <= FOOT and 1 <= q[0] <= W - 2}
    c.solid(out, pal, 0.14)
    for (px, py) in sorted(out):   # bark: long seams down the thick of it
        if all((px + d, py) in out for d in (-2, -1, 1, 2)) and (px * 5 + py // 5 * 3) % 7 == 0: c.put(px, py, pal[4])
    return out
def grass(c, x0, x1, n):
    for _ in range(n):
        x = c.R.randint(x0, x1); k = c.R.randint(2, 4)
        for j in range(k): c.put(x, FOOT - j, MOSS[3 if j == 0 else 2 if j < 2 else 1])
def hollow(c, x, y, rx, ry, pal):
    c.solid(disc(x, y, rx + 1, ry + 1), [pal[1], pal[1], pal[3], pal[3], pal[4]], 0); c.solid(disc(x, y, rx, ry), [INK] * 5, 0)
@frame('dead0')
def forked(c): tree(c, BARK, (24, 7, 48, 92, 0), ((.34, 48, .5), (.42, -50, .5), (.62, 38, .4), (.7, -36, .34))); grass(c, 14, 34, 7)
@frame('dead1')
def leaning(c):   # bent by the wind, an owl's hole in it
    tree(c, GREY, (27, 8, 44, 104, .3), ((.38, -62, .5), (.55, 34, .55), (.66, -48, .5), (.8, -44, .3))); hollow(c, 24, 47, 1.6, 2.6, GREY); grass(c, 18, 38, 6)
@frame('dead2')
def snag(c):   # its head gone in some storm, shelves of fungus up the side
    out = set()
    for y in range(24, FOOT + 1):
        w = 9 + (y - 24) // 16; out |= {(x, y) for x in range(24 - w // 2, 24 - w // 2 + w) if y > 24 + [9, 4, 0, 3, 7, 12, 6, 10, 14, 15, 16, 17][x - 24 + w // 2]}
    limb(c, out, 27, 42, 38, 13, 3, 1.5, ((.5, 40, .6),)); limb(c, out, 21, 36, 150, 8, 2.6, -2); roots(c, out, 24, 12); c.solid({q for q in out if q[1] <= FOOT}, BARK, 0.16)
    for x, y0 in ((21, 38), (24, 32), (26, 44), (23, 48)):
        for y in range(y0, y0 + 9): c.put(x, y, BARK[4 if y % 5 else 3])
    for x, y in ((18, 47), (17, 52), (18, 42)): c.part(box(x - 2, y, 5, 2), ramp('#f4dcae', '#dcb27a', '#b8864e', '#80582f', '#4c3420'), grain=0)
    grass(c, 15, 33, 7)
@frame('dead3')
def spread(c):   # low and wide, once the oldest of them
    tree(c, BARK, (24, 10, 34, 90, 0), ((.36, 56, .85), (.4, -56, .85), (.6, 30, .8), (.66, -34, .8))); hollow(c, 24, 52, 1.5, 3, BARK); grass(c, 13, 35, 8)
@frame('dead4')
def struck(c):   # split by lightning, black down the wound
    out = set(); limb(c, out, 22, 60, 98, 42, 6, .25, ((.5, 46, .4), (.72, 40, .3))); limb(c, out, 26, 60, 74, 31, 6, -.2, ((.55, -40, .5),)); roots(c, out, 24, 9)
    out = {q for q in out if q[1] <= FOOT and 1 <= q[0] <= W - 2}; c.solid(out, GREY, 0.14)
    for (x, y) in out:
        if y > 26 and abs(x - 24) < 3 - abs(y - 44) / 14 + (y % 3 == 0): c.put(x, y, CHAR[2 if (x + y) % 3 else 3])
        elif y < 30 and (x + y) % 3: c.put(x, y, CHAR[1])
    grass(c, 14, 34, 6)
@frame('dead5')
def bearded(c):   # moss up its north side and grey lichen hanging from the boughs
    out = tree(c, BARK, (23, 8, 45, 84, .2), ((.36, 58, .55), (.48, -58, .5), (.62, 46, .5), (.76, -30, .35)))
    for (x, y) in sorted(out):
        if y > 34 and (x - 1, y) not in out and c.R.random() < .7: c.put(x, y, MOSS[1]); c.put(x + 1, y, MOSS[2 if y % 3 else 3])
        if y < 44 and (x, y + 1) not in out and abs(x - 23) > 5 and (x * 5 + y) % 4 == 0:
            for j in range(c.R.randint(3, 8)): c.put(x, y + 1 + j, ramp('#c4ceb4', '#9cab90', '#788a70', '#58694f', '#3c4a38')[min(4, 1 + j // 3)])
    grass(c, 14, 33, 7)

# ---- thick weeds: a clump of one kind each, dense at the foot, for a weapon to cut ----
def heap(c, pal, w=21, h=11):   # the tangle at the foot of every clump
    m = disc(CX - .5, FOOT - h / 2 + 1, w / 2, h / 2 + 1.5); m = {(x, y) for x, y in m if y <= FOOT and (y > FOOT - h + 1 or (x * 7 + y) % 3)}
    for (x, y) in m: c.put(x, y, pal[4 if y > FOOT - 3 or (x * 3 + y * 5) % 7 < 2 else 3])
def blade(c, x, n, lean, pal, tip=None):
    for j in range(n):
        k = j / n; a = round(x + lean * k * k * 6); c.put(a, FOOT - j, pal[3 if k < .3 else 2 if k < .65 else 1])
        if k < .55: c.put(a + 1, FOOT - j, pal[4 if k < .3 else 3])
    if tip: tip(round(x + lean * 6), FOOT - n)
def order(c, n, w=18): return sorted(((CX - w / 2 + w * (i + .5) / n + c.R.uniform(-.8, .8)) for i in range(n)), key=lambda _: c.R.random())
@frame('weeds0')
def tussock(c):   # long grass gone to seed
    heap(c, DOCK, 16, 6)
    def ear(x, y):
        for j in range(4): c.put(x, y + j - 2, REED[j % 2]); c.put(x + 1, y + j - 1, REED[2])
    for i, x in enumerate(order(c, 17, 14)): blade(c, x, c.R.randint(8, 12) if i < 11 else c.R.randint(5, 8), (x - CX) / 9 + c.R.uniform(-.3, .3), DOCK if i % 3 else REED, None)
    for x in order(c, 5, 11): blade(c, x, c.R.randint(13, 16), (x - CX) / 9, REED, ear)
def leaf(c, x, y, d, n, pal, thick=2):   # one leaf out from a stem and drooping, dark under it
    for i in range(1, n + 1):
        b = y + (0 if i < 3 else i - 3) // 2 + (i > n - 2); t = thick if 1 < i < n else 1
        for j in range(t): c.put(x + d * i, b + j, pal[(0 if j == 0 else 1) if d < 0 else (1 if j == 0 else 2)])
        c.put(x + d * i, b + t, pal[4])
@frame('weeds1')
def nettles(c):
    heap(c, LEAF, 17, 7)
    for x, n in ((20, 13), (27, 16), (16, 8), (31, 8), (23, 8)):   # leaves in pairs, smaller to the top
        for j in range(n): c.put(x, FOOT - j, LEAF[2]); c.put(x + 1, FOOT - j, LEAF[4])
        for k, j in enumerate(range(3, n + 1, 4)):
            z = 4 if n - j > 6 else 3 if n - j > 2 else 2; leaf(c, x, FOOT - j, -1, z, LEAF); leaf(c, x + 1, FOOT - j, 1, z, LEAF)
        c.rect(x, FOOT - n - 1, 2, 2, LEAF[0]); c.put(x - 1, FOOT - n, LEAF[1]); c.put(x + 2, FOOT - n, LEAF[1])
        if n > 12:
            for d in (-2, 3): c.put(x + d, FOOT - n + 3, REED[0]); c.put(x + d, FOOT - n + 4, REED[2])   # catkins
@frame('weeds2')
def thistles(c):
    heap(c, LEAF, 15, 5); P = PINK
    for x, n in ((23, 15), (17, 9), (29, 11)):
        for j in range(n): c.put(x, FOOT - j, LEAF[1]); c.put(x + 1, FOOT - j, LEAF[3])
        for k, j in enumerate(range(2, n - 2, 4)):   # each leaf a row of spines
            d = -1 if (k + x) % 2 else 1; z = 4 - k
            for d, y in ((d, FOOT - j), (-d, FOOT - j - 2)):
                for i in range(1, z + 1): c.put(x + (d > 0) + d * i, y - i // 2, LEAF[1]); c.put(x + (d > 0) + d * i, y - i // 2 + 1, LEAF[3]); i % 2 and c.put(x + (d > 0) + d * i, y - i // 2 - 1, LEAF[0])
        y = FOOT - n
        c.solid(disc(x + .5, y, 1.7), LEAF, 0); c.solid(rows(x + 1, y - 3, [4, 4]), P, 0)
        for a in (-1, 1, 2): c.put(x + a, y - 4, P[0 if a < 1 else 1])
@frame('weeds3')
def brambles(c):   # a mound of leaves in threes, canes arching out of it to root again, the last berries on them
    cane = ramp('#b07a68', '#8a5648', '#643c38', '#45292a', '#2c1a1e'); tops = [4, 6, 7, 8, 9, 10, 10, 11, 11, 10, 11, 10, 10, 9, 8, 7, 5]
    for i, h in enumerate(tops):
        for j in range(h): c.put(16 + i, FOOT - j, BRAM[4 if j < 3 or (i * 3 + j * 5) % 7 < 3 else 3])
    def arch(x0, x1, top):
        for i in range(41):
            k = i / 40; x, y = round(x0 + (x1 - x0) * k), round(FOOT - 2 - top * 4 * k * (1 - k)); c.put(x, y, cane[1]); c.put(x, y + 1, cane[3])
    arch(19, 34, 13); arch(27, 13, 11)
    spots = [(x, y) for y in range(FOOT - 10, FOOT - 1, 4) for x in range(17 + (y // 4 % 2) * 2, 32, 5) if FOOT - y < tops[min(16, max(0, x - 16))] + 1]
    for x, y in spots + [(30, 49), (17, 51)]:
        x += c.R.randint(-1, 1); y += c.R.randint(-1, 1)
        for a, b, t in ((0, 0, 1), (1, 0, 1), (0, -1, 0), (1, -1, 1), (-1, 1, 0), (-2, 1, 1), (-1, 2, 2), (-2, 2, 3), (2, 1, 1), (3, 1, 2), (2, 2, 3), (3, 2, 4), (0, 1, 2), (1, 1, 3), (0, 2, 4), (1, 2, 4)): c.put(x + a, y + b, BRAM[t])
    for x, y, r in ((21, 53, 0), (28, 55, 0)):
        q = ramp('#ffb0a0', '#d85048', '#a83438', '#702028', '#451219') if r else ramp('#b49ad8', '#54407c', '#332650', '#221938', '#150f24')
        for a, b, t in ((0, 0, 0), (1, 0, 1), (0, 1, 1), (1, 1, 2), (2, 1, 3), (1, 2, 3)): c.put(x + a, y + b, q[t])
@frame('weeds4')
def parsley(c):   # flat white heads over ferny leaves
    heap(c, LEAF, 15, 6)
    for x in order(c, 11, 14): blade(c, x, c.R.randint(5, 9), (x - CX) / 8, LEAF)
    for x, n, w in ((18, 10, 4), (30, 11, 5), (24, 16, 7)):
        for j in range(n): c.put(x, FOOT - j, DOCK[1 if j > n * .5 else 2]); c.put(x + 1, FOOT - j, DOCK[3])
        y = FOOT - n
        for i in range(-(w // 2), w // 2 + 1): c.put(x + i, y + 2 - (abs(i) > 1) - (abs(i) > 3), DOCK[2])
        for i in range(-(w // 2) - 1, w // 2 + 2):
            e = abs(i) > w // 2 - 1; c.put(x + i, y - 1 + e, WAX[0 if i < 1 else 1]); c.put(x + i, y + e, WAX[1 if i % 2 else 2])
            if not e: c.put(x + i, y - 2, WAX[0 if i % 2 else 1])
@frame('weeds5')
def docks(c):   # broad leaves, a rusty spike or two of seed
    heap(c, DOCK, 16, 6); rust = ramp('#eca06a', '#c4683c', '#984628', '#68301e', '#401d15')
    for x, n in ((20, 14), (28, 12), (24, 17)):
        for j in range(n): c.put(x, FOOT - j, rust[3])
        for j in range(n // 2, n + 2):
            s = 0 if j > n - 2 or j % 4 == 3 else 1
            for i in range(-s, s + 1): c.put(x + i, FOOT - j, rust[1 if i < 0 else 2 if i == 0 else 3])
    for x, y, a in ((19, 57, 135), (29, 57, 45), (21, 56, 112), (27, 56, 66), (18, 60, 160), (30, 60, 20), (24, 58, 95)):   # each leaf a paddle with a pale rib
        n = 7; m = set()
        for i in range(n): r = 2.1 * math.sin(math.pi * (.15 + .8 * i / n)); m |= disc(x + math.cos(math.radians(a)) * (i - 3), y - math.sin(math.radians(a)) * (i - 3), max(.7, r))
        c.part({q for q in m if q[1] <= FOOT}, DOCK, grain=.06)
        for i in range(1, n - 1): c.put(round(x + math.cos(math.radians(a)) * (i - 3)), round(y - math.sin(math.radians(a)) * (i - 3)), DOCK[0])

# ---- the sheet ----
SNOW = [hexc('#f6fafc'), hexc('#d8e4ee'), hexc('#b0c4d4')]
STRAW = ramp('#d8c898', '#b4a274', '#8a7a58', '#645742', '#42392e')
GREENS = {k: STRAW[i] for pal in (LEAF, DOCK, BRAM, MOSS, PINK) for i, k in enumerate(pal)}
def winter(c):   # greens gone to straw, snow along what faces up
    o = Cell(W, H); o.px = {q: GREENS.get(k, k) for q, k in c.px.items()}; weeds = c.name.startswith('weeds')
    for (x, y) in c.px:
        if y > 56 or (x, y - 1) in c.px: continue
        if weeds and (x * 5 + y * 3) % 5 > 2: continue
        o.px[(x, y)] = SNOW[0 if (x + y) % 4 else 1]
        if (x, y + 1) in c.px and (x, y + 2) in c.px and (x - 1, y + 1) in c.px: o.px[(x, y + 1)] = SNOW[1 if x % 3 else 2]
    return o
def cells():
    out = []
    for n, (name, fn) in enumerate(FRAMES): c = Cell(W, H, 300 + n * 7); c.name = name; fn(c); c.outline(bottom=False); out.append(c)
    return out + [winter(c) for c in out]
if __name__ == '__main__':
    img = sheet(cells(), len(FRAMES), W, H)
    save_sheet(img, sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/thicket.png')
    if len(sys.argv) > 2: preview(img, sys.argv[2], 3)
