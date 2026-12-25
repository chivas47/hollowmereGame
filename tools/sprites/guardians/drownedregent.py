# The Drowned Regent: crowned by the rising water. A queen or a king, no one can tell now: tall, thin and blue, coral
# grown into a crown, a gown that is a jellyfish's bell and trails off into the tide, hair of kelp, a lantern on a stalk.
# In its last stage the water stands up round it.
import math
from .paint import *
LINE = '#061a26'
SKIN = ramp('#1c4458', '#3a7088', '#649cac', '#9cc8cc', '#d8f0e8')
GOWN = ramp('#0a2038', '#123a58', '#1a5674', '#28788e', '#48a0a8', '#84d4cc')
CORAL = ramp('#4e1434', '#8e2a4c', '#c64c60', '#f08478', '#ffc8ac')
KELP = ramp('#0e2c1c', '#1c5030', '#347a40', '#60a852')
PEARL = ramp('#7a8aa8', '#c4ccdc', '#f4f4fa', '#ffffff')
DEEP = ramp('#0c7c80', '#38d0c0', '#a8ffe4')
WATER = ramp('#10405e', '#1c6488', '#2f8cae', '#62bcd0', '#c4f4f4')

def draw(c, p):
    X = 47; fl = [0, -1, -2, -1][p.f] if p.walk else 0; top = 25 + fl + (15 if p.open else -2 if p.cast else 0); t = p.f * math.pi / 2
    wv = lambda i, k=2.0: math.sin(t + i * .9) * k
    up = p.cast or (p.last and not p.open and not p.hit)
    if p.last and not p.open:   # the water standing up behind it
        for s in (-1, 1):
            q = [(X + s * 14, 76), (X + s * 30, 66), (X + s * 35 + wv(s), 46), (X + s * 28, 24 + wv(1)), (X + s * 20, 20)]
            c.part(tube(q, 6, 1.4, 6), WATER, tex=lambda x, y, v: v + .16 * math.sin((x - X) * s * 1.1 - y * .12 + t))
            for k in range(5): c.dot(X + s * (24 + k * 3), 22 + k * 5 + wv(k), WATER[4], free=True)
    hx_, hy = X + (4 if p.hit else 0) + (3 if p.open else 0), top
    # kelp hair, down its back
    for i in range(9):
        u = i / 8 * 2 - 1; l = 38 + 8 * math.cos(u * 2.2) - (12 if p.open else 0)
        c.part(tube([(hx_ + u * 7, hy - 3), (hx_ + u * 13 + wv(i), hy + l * .35), (hx_ + u * 14 + wv(i + 1), hy + l * .7), (hx_ + u * 18 + wv(i + 2, 3), hy + l)], 2.4, .8, 5), KELP, lift=.08 * (i % 2))
    # the gown: tentacles, then the bell over them
    wy = top + 30
    for i in range(11):
        u = i / 10 * 2 - 1; y0 = wy + 8; e = 76 - (i * 5 % 4) - (3 if i % 2 else 0)
        c.part(tube([(X + u * 17, y0), (X + u * 20 + wv(i, 2.5), (y0 + e) / 2 + 2), (X + u * 23 + wv(i + 1, 3), e)], 2.6 if i % 2 else 1.7, .7, 5), GOWN if i % 2 else CORAL, lift=.05)
    bell = lambda x, y, v: v + .16 * math.sin((x - X) * .8) - .1 * (noise(x, y) > .9)
    c.part([ell(X, wy + 5, 20, 13), cap(X, top + 14, X, wy, 7, 9)], GOWN, tex=bell, keep=lambda x, y: y < wy + 11 + 2.4 * math.sin((x - X) * .75 + t))
    for x in range(X - 20, X + 21):   # its hem alight
        y = wy + 10 + 2.4 * math.sin((x - X) * .75 + t) - 0
        if (x, int(y)) in c.px and abs(x - X) < 19: c.dot(x, y, DEEP[1 if x % 3 else 2], True)
    for i, (dx, dy, r) in enumerate(((-9, 2, 2.4), (0, 5, 3), (9, 2, 2.4), (-14, 7, 1.6), (14, 7, 1.6))): c.part(ell(X + dx, wy + dy, r, r), DEEP, glow=True)
    # the bodice: ribs of shell, a rope of pearls
    c.part([ell(X, top + 16, 10, 7), cap(X, top + 17, X, wy - 3, 7.5, 5.4)], SKIN, lift=-.12)
    c.part(poly((X - 8, top + 16), (X, top + 20), (X + 8, top + 16), (X + 6, wy), (X, wy + 5), (X - 6, wy)), CORAL, flat=.55, tex=lambda x, y, v: v + .2 * math.sin((x - X) * 1.5) - .03 * (y - top - 18))
    for i in range(9): a = math.pi * i / 8; c.part(ell(hx_ * .3 + X * .7 + math.cos(a) * 8, top + 13 + math.sin(a) * 7, 1.5, 1.5), PEARL)
    # arms, long, webbed, sleeves of torn water
    for s in (-1, 1):
        x0, y0 = X + s * 10, top + 14
        if up: h = (X + s * 28, top + 1 - (3 if p.cast else 0)); e = (X + s * 22, top + 17)
        elif p.hit: h = (X + s * 32, top + 20); e = (X + s * 21, top + 22)
        elif p.open: h = (X + s * 23, 73); e = (X + s * 20, top + 26)
        else: h = (X + s * 24 + p.s * s, top + 31); e = (X + s * 19, top + 25)
        for k in range(4):
            f = .3 + k * .17; q = (x0 + (e[0] - x0) * f * 1.4, y0 + (e[1] - y0) * f * 1.4)
            c.part(tube([q, (q[0] + s * 2 + wv(k), q[1] + 8), (q[0] + s * 4 + wv(k + 1), q[1] + 14 - k)], 2.8, .7, 4), GOWN, lift=.1)
        c.part(tube([(x0, y0), e, h], 3.4, 1.9, 6), SKIN)
        dy = -1 if up else 1
        for k in (-1, 0, 1): c.stroke([(h[0] + k * 1.5, h[1]), (h[0] + k * 2.6 + s, h[1] + dy * 6 - abs(k) * dy)], SKIN[3])
        c.part(ell(x0 + s, y0, 5, 3.4, s * .4), PEARL if s < 0 else CORAL, lift=-.05)   # shell pauldrons
        for k in range(3): c.stroke([(x0 + s + k * 2 - 2, y0 - 2), (x0 + s + k * 3 - 3, y0 + 2)], CORAL[1] if s > 0 else PEARL[0])
        if up:
            r = 5 if p.cast else 4; c.part(ell(h[0] + s, h[1] - 10, r, r), WATER, tex=lambda x, y, v: v + .15); c.part(ell(h[0] + s + 1, h[1] - 9.5, r * .5, r * .5), DEEP, glow=True, edge=False)
    # the head: long, still, pearl-eyed
    c.part(cap(hx_, hy + 6, X, top + 13, 3, 3.4), SKIN, lift=-.15)
    c.part([ell(hx_, hy, 7, 8), cap(hx_, hy + 3, hx_ + .5, hy + 7, 4.6, 2.4)], SKIN, lift=.1)
    for s in (-1, 1):
        c.part(tube([(hx_ + s * 6, hy - 6), (hx_ + s * 8.4 + wv(s, .6), hy + 3), (hx_ + s * 8.6 + wv(s + 1, 1), hy + 13)], 2.6, 1, 5), KELP)
        c.part(poly((hx_ + s * 6, hy + 1), (hx_ + s * 13, hy - 3), (hx_ + s * 11, hy + 1), (hx_ + s * 12, hy + 5), (hx_ + s * 6, hy + 4)), GOWN, flat=.62)   # fins for ears
        if p.open: c.stroke([(hx_ + s * 3 - 1, hy + 1), (hx_ + s * 3 + 1, hy + 1)], SKIN[0])
        else: c.part(ell(hx_ + s * 3.2, hy + .6, 2.4, 1.9), [hx(LINE)] * 2, flat=0, edge=False); c.stroke([(hx_ + s * 3.2 - 1, hy + .6), (hx_ + s * 3.2 + .6, hy + .6)], DEEP[2], True)
    c.stroke([(hx_ - 1, hy + 7), (hx_ + 1, hy + 7)], SKIN[0]); 
    if p.hit or p.cast: c.part(ell(hx_, hy + 7, 1.8, 2.2), [hx(LINE)] * 2, flat=0, edge=False)
    # the crown: coral, branched, barnacled, pearls at its foot
    for i, (u, l) in enumerate(((-1.05, 11), (-.55, 16), (0, 20), (.55, 16), (1.05, 11))):
        bx, by = hx_ + u * 6, hy - 5 - (1 - abs(u)) * 2; tx, ty = bx + u * 7, by - l
        c.part(tube([(bx, by), ((bx + tx) / 2 - u, (by + ty) / 2), (tx, ty)], 2, .9, 5), CORAL)
        for s, f in ((1 if u >= 0 else -1, .5),): qx, qy = bx + (tx - bx) * f, by + (ty - by) * f; c.part(tube([(qx, qy), (qx + s * 3.4, qy - 2), (qx + s * 4, qy - 5)], 1.2, .8, 3), CORAL, lift=.1)
    for i in range(6): c.part(ell(hx_ - 6.5 + i * 2.6, hy - 5.4 - (1.2 if 1 < i < 4 else .3), 1.5, 1.5), PEARL)
    # the lantern on its stalk
    lx, ly = hx_ + 17 + wv(3, 1), hy - 4 + wv(4, 1) + (12 if p.open else 0)
    c.part(tube([(hx_ + 1, hy - 8), (hx_ + 9, hy - 18), (lx, ly - 5)], 1, .6, 6), GOWN, lift=.2)
    c.part(ell(lx, ly, 3.4, 3.8), DEEP, glow=not p.open)
    for i in range(6): c.dot(X - 30 + i * 12 + wv(i), 68 - (i * 13 + p.f * 3) % 44, DEEP[1], True, free=True)   # bubbles
