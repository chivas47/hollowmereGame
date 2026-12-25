# The Thornback: the heart of the Briarwild. A boar as old as the wood, humped like a hill, a thicket of briar rooted in
# its back and in flower, bark on its brow, tusks like ploughs. In its last stage the hide has burst into thorn.
import math
from .paint import *
LINE = '#170b0c'
HIDE = ramp('#241214', '#42231f', '#61352a', '#825038', '#a8744e', '#cc9c70')
MANE = ramp('#140a10', '#2a161e', '#42242c', '#60383a')
SNOUT = ramp('#3a1a1c', '#7a4640', '#a86c5c', '#d49c84')
TUSK = ramp('#4a3a28', '#9a8058', '#d4bc88', '#f6e8c0', '#fffdf0')
STEM = ramp('#1c2a12', '#34501e', '#54782c', '#82a640', '#b4cc68')
THORN = ramp('#4a2420', '#a86a50', '#e4b48c', '#fff0d8')
ROSE = ramp('#3e0818', '#741028', '#a81c34', '#d83a48', '#ff8078')
EYE = ramp('#d82020', '#ff6a3a', '#ffe0a0')

def bloom(c, x, y, r, lit):
    c.part(ell(x, y, r, r * .9), ROSE, lift=.05); c.part(ell(x + .4, y + .3, r * .55, r * .5), ROSE[1:], lift=.1, glow=lit, edge=False)
    c.stroke([(x - 1.4, y + 1), (x + .4, y + 1.6), (x + 1.6, y), (x + .6, y - 1.4), (x - .8, y - .8)], ROSE[1]); c.dot(x, y, ROSE[4], lit)   # petals folded round

def briar(c, pts, r, p, seed, thorn=4.5):   # a cane with thorns along both sides
    P = curve(pts, 6); m = len(P) - 1; c.part(tube(pts, r, .8, 6), STEM)
    for i in range(2, m, 3):
        (x, y), (x1, y1) = P[i], P[i + 1]; L = math.hypot(x1 - x, y1 - y) or 1; ux, uy = (x1 - x) / L, (y1 - y) / L; s = 1 if (i // 3 + seed) % 2 else -1
        w = r * (1 - i / m) + .6; nx, ny = uy * s, -ux * s; bx, by = x + nx * w * .7, y + ny * w * .7
        c.part(poly((bx + ux * 1.6, by + uy * 1.6), (bx - ux * 1.6, by - uy * 1.6), (bx + nx * thorn + ux, by + ny * thorn + uy)), THORN, flat=.7)
    return P

def draw(c, p):
    low = 8 if p.open else p.bob; X, Y = 40, 51 + low; dip = -4 if p.cast else 7 if p.hit else 6 if p.open else 0; big = 1.35 if p.last else 1; sw = p.s * 1.2
    def leg(x, k, far):
        d = k * 5 if p.step else (4 if p.hit and x > 48 else -2 if p.cast and x < 40 else 0); up = max(0, -k) * 2.5 if p.step else 5 if p.cast and x > 50 and not far else 0
        if p.open: d = 7 if x > 45 else -6
        y = 75 - (2 if far else 0) - up; hip = Y + 7
        c.part([cap(x, hip, x + d * .4, (hip + y) / 2 + 1, 7, 4.4), cap(x + d * .4, (hip + y) / 2, x + d, y - 3, 4, 2.7)], HIDE, lift=-.22 if far else -.04)
        c.part(poly((x + d - 3.4, y + 1), (x + d - 2.6, y - 4), (x + d + 2.6, y - 4), (x + d + 4.4, y + 1)), MANE, flat=.7); c.stroke([(x + d + 1, y - 2), (x + d + 1, y)], MANE[0])
    leg(27, -p.s, True); leg(57, p.s, True)
    # the thicket: the canes behind first
    canes = [([(18, Y - 8), (6, Y - 20), (4 + sw, Y - 32), (13 + sw, Y - 39 * big ** .3)], 2.6), ([(28, Y - 14), (20, Y - 32), (27 + sw, Y - 46), (38 + sw, Y - 44)], 3), ([(40, Y - 17), (46, Y - 36), (39 + sw, Y - 47), (28 + sw, Y - 41)], 3.2), ([(50, Y - 16), (60, Y - 32), (56 + sw, Y - 43), (46 + sw, Y - 38)], 2.8)]
    ends = [briar(c, q, r * big ** .5, p, i, 4.5 * big)[-1] for i, (q, r) in enumerate(canes)]
    if p.last: ends += [briar(c, q, 2.6, p, i, 6)[-1] for i, q in enumerate(([(22, Y - 10), (10, Y - 14), (2, Y - 8 + sw)], [(35, Y - 15), (33, Y - 34), (20 + sw, Y - 42)], [(48, Y - 15), (58, Y - 24), (69, Y - 27 + sw)]))]
    # the tail
    c.part(tube([(13, Y - 2), (6, Y - 4), (5 + sw, Y + 5)], 1.6, 1), HIDE); c.part(ell(5 + sw, Y + 7, 2.4, 3.4), MANE)
    # the body: haunch, barrel, the great hump
    coat = lambda x, y, v: v - .2 * (noise(x + y // 3, y // 3, 4) > .68) + .12 * (noise(x + y // 3, y // 2, 8) > .84)
    c.part([ell(24, Y + 1, 15, 15), ell(X, Y, 20, 15), ell(50, Y - 6, 17, 18)], HIDE, tex=coat)
    for i in range(14):   # moss on its flank and leaf litter caught in it
        x, y = 14 + (i * 17 % 40), Y - 9 + (i * 11 % 14); c.part(ell(x, y, 2.6, 1.6), STEM, edge=False, lift=-.1) if i % 2 else c.dot(x, y, HIDE[5])
    # the mane, down the spine to the brow
    for i in range(17):
        x = 13 + i * 3.1; y = Y - 9 - 13 * math.sin(min(1, max(0, (x - 8) / 46)) * math.pi * .62) + (max(0, x - 53) * .9)
        c.part(tube([(x, y + 7), (x - 2, y + 1), (x - 5 - i % 2, y - 5 - (i % 3))], 2.8, .6, 4), MANE, lift=.15 * (i % 2))
    if p.last:   # thorn through the hide
        for i in range(12):
            x = 13 + i * 4; y = Y - 5 + (i * 7 % 15) - (x > 40) * 3; c.part(poly((x - 1.8, y + 1), (x + 1.8, y + 2), (x - 4, y - 8 - i % 3 * 2)), THORN, flat=.6)
        for q in ([(20, Y - 4), (24, Y + 2), (22, Y + 8)], [(36, Y - 6), (40, Y + 1), (37, Y + 7)], [(50, Y - 12), (54, Y - 4), (51, Y + 3)]): c.stroke(q, EYE[1], True); c.stroke([(a + 1, b) for a, b in q], EYE[0], True)
    # low canes over its back, and the roses
    briar(c, [(14, Y - 3), (24, Y - 13), (38, Y - 14), (52, Y - 22)], 2, p, 1, 4 * big)
    for (x, y), r in zip(ends + [(26, Y - 14), (41, Y - 17)], (3.4, 4.6, 3.8, 3) + ((3.4, 3.4, 3.4) if p.last else ()) + (4.4, 3.8)): bloom(c, x, y, r * (1.1 if p.last else 1), p.last or p.cast)
    for x, y, r in ((8, Y - 23, .8), (24, Y - 32, -.6), (44, Y - 33, .5), (57, Y - 30, -.9)): c.part(ell(x + 3, y, 3.6, 1.7, r), STEM, lift=.15)   # leaves
    leg(22, p.s, False); leg(52, -p.s, False)
    # the head, low, all wedge
    hx_, hy = 67 + (3 if p.hit else -1 if p.cast else 0), Y - 1 + dip
    c.part([cap(53, Y - 5, hx_, hy, 14, 11), cap(hx_, hy, hx_ + 12, hy + 7, 10, 6)], HIDE, tex=coat, lift=-.1)
    for i in range(4): c.part(tube([(hx_ - 10 + i * 4, hy + 8), (hx_ - 10 + i * 4 + p.s, hy + 14 + i % 2 * 2)], 2.6, .6, 3), MANE)   # the jowl's beard
    c.part(ell(hx_ + 17, hy + 8, 4, 6), SNOUT, lift=.1); c.dot(hx_ + 17, hy + 6, SNOUT[0]); c.dot(hx_ + 17, hy + 7, SNOUT[0]); c.dot(hx_ + 17, hy + 10, SNOUT[0]); c.dot(hx_ + 17, hy + 11, SNOUT[0])
    c.part(poly((hx_ - 5, hy - 9), (hx_ + 3, hy - 11), (hx_ + 12, hy - 1), (hx_ + 5, hy - 1), (hx_ - 3, hy - 3)), STEM[:1] + HIDE[1:], flat=.3, tex=lambda x, y, v: v + .3 * ((x + y) % 4 == 0))   # bark on its brow
    c.stroke([(hx_ + 4, hy + 13), (hx_ + 13, hy + 12)], LINE)
    for x, y, tx, ty, r in ((hx_ + 13, hy + 11, hx_ + 20, hy - 1, 2.2), (hx_ + 6, hy + 12, hx_ + 14, hy - 3, 2.9)): c.part(tube([(x, y), (x + 7, y), (x + 9, y - 7), (tx, ty)], r, .7, 6), TUSK)
    if p.open: c.stroke([(hx_ + 1, hy + 1), (hx_ + 5, hy + 2)], LINE)
    else: c.part(poly((hx_, hy), (hx_ + 6, hy + 1.6), (hx_ + 5, hy + 4), (hx_ + 1, hy + 3)), EYE, flat=.6, glow=True); c.dot(hx_ + 4, hy + 2, EYE[2], True)
    for s, l in ((3, -.12), (-3, .05)): c.part(poly((hx_ - 9 + s, hy - 6), (hx_ - 14 + s, hy - 18), (hx_ - 2 + s, hy - 10)), HIDE, flat=.6 + l * 2)
    c.part(poly((hx_ - 11, hy - 8), (hx_ - 15, hy - 14), (hx_ - 7, hy - 10)), SNOUT, flat=.3, edge=False)
