# The Tomb King: lord of a buried city. A colossus wound in linen, a mask of beaten gold under a striped headcloth,
# a collar of lapis and carnelian, a scarab for a heart, and a storm of sand where its legs should be. In its last stage
# the sceptre is thrown down, the mask is cracked and the sun behind its head has caught fire.
import math
from .paint import *
LINE = '#241208'
GOLD = ramp('#5a3410', '#946020', '#c89434', '#eec458', '#ffe890', '#fffbe0')
LAPIS = ramp('#0e1a4e', '#1c348a', '#2e58c0', '#5a8ae8')
LINEN = ramp('#4e3c2a', '#8a7050', '#b89e74', '#dcc69a', '#f4e6c4')
RED = ramp('#5a1410', '#a42c20', '#d85438', '#f49068')
JADE = ramp('#0c4a40', '#189078', '#48d0a8', '#b8ffe0')
SAND = ramp('#7a5a30', '#a88248', '#cfa868', '#ecd094', '#fff0c4')
SUN = ramp('#e87018', '#ffb030', '#ffe480', '#ffffe8')

def draw(c, p):
    X = 46; b = p.bob; top = 26 + b + (12 if p.open else -2 if p.cast else 0); sx = p.s * 1.5; t = p.f * 1.6
    hx_, hy = X + 1 + (3 if p.hit or p.open else 0), top
    # the sun behind it
    if p.last and not p.open:
        for i in range(16):
            a = i * math.pi / 8 + p.f * .2; r1 = 25 if i % 2 else 21; c.part(poly((hx_ + math.cos(a - .12) * 15, hy - 2 + math.sin(a - .12) * 15), (hx_ + math.cos(a) * r1, hy - 2 + math.sin(a) * r1), (hx_ + math.cos(a + .12) * 15, hy - 2 + math.sin(a + .12) * 15)), SUN, flat=.4 + .3 * (i % 2), glow=True, free=True)
        c.part(ell(hx_, hy - 2, 17, 17), SUN, flat=.3, glow=True, edge=False, tex=lambda x, y, v: .15 + .5 * (((x - hx_) ** 2 + (y - hy + 2) ** 2) / 289) ** 2)
    # the whirl of sand it stands in: rings, the back halves first
    rings = [(75, 24), (70, 21), (65, 17), (60, 14), (55, 12)]
    if p.open: rings = [(75, 30), (71, 25), (67, 18)]
    whirl = lambda x, y, v: v - .18 + .28 * math.sin((x - X) * .45 + y * 1.1 - t)
    for i, (y, w) in reversed(list(enumerate(rings))): c.part(ell(X + math.sin(t + i) * 1.6, y - 1, w, 4.6), SAND, tex=whirl)
    for i in range(9):   # blown off it
        a = t + i * 2.4; c.dot(X + math.cos(a) * (18 + i * 1.7), 72 - (i * 7 % 26), SAND[3], free=True)
    # the loincloth, over the storm
    wy = top + 30
    c.part(poly((X - 11, wy), (X + 11, wy), (X + 15 + sx, wy + 15), (X - 15 + sx, wy + 15)), LINEN, flat=.6, tex=lambda x, y, v: v + .18 * math.sin((x - X) * 1.1))
    c.part(poly((X - 4, wy), (X + 4, wy), (X + 5 + sx, wy + 18), (X + sx, wy + 21), (X - 5 + sx, wy + 18)), LAPIS, flat=.6)
    for k in range(4): c.stroke([(X - 3, wy + 4 + k * 4), (X + 3, wy + 4 + k * 4)], GOLD[3 if k % 2 else 4])
    # the body, wound in linen
    wraps = lambda x, y, v: v - .28 * ((y * 3 + int((x - X) * 1.1)) % 13 < 2) + .08 * (noise(x // 3, y) > .8)
    c.part([ell(X, top + 19, 16, 10), cap(X, top + 20, X, wy, 13, 10)], LINEN, tex=wraps)
    c.part(poly((X - 11, wy - 2), (X + 11, wy - 2), (X + 12, wy + 3), (X - 12, wy + 3)), GOLD, flat=.6, tex=lambda x, y, v: v - .3 * (x % 4 == 0))
    c.part(ell(X, wy + .5, 3.4, 3), RED)
    # the scarab over its heart
    ey = top + 24
    for s in (-1, 1): c.part(tube([(X + s * 2, ey + 1), (X + s * 7, ey - 1), (X + s * 12, ey - 5)], 2.4, .8, 4), GOLD)
    c.part(ell(X, ey, 3.6, 4.2), JADE, glow=not p.open); c.stroke([(X, ey - 1), (X, ey + 3)], JADE[0])
    # arms: folded over the storm, the sceptre in one
    def arm(s, hand, elbow):
        x0, y0 = X + s * 16, top + 16
        c.part([cap(x0, y0, *elbow, 5, 4.2), cap(*elbow, *hand, 4.2, 3.4)], LINEN, tex=lambda x, y, v: v - .28 * ((x + y * 2) % 7 < 2))
        ax, ay = elbow[0] + (hand[0] - elbow[0]) * .6, elbow[1] + (hand[1] - elbow[1]) * .6; c.part(ell(ax, ay, 4.6, 3), GOLD); c.dot(ax, ay, RED[2]); c.dot(ax - 1, ay, RED[2])
        c.part(ell(*hand, 3.8, 3.6), LINEN)
        c.part(tube([(hand[0], hand[1] + 3), (hand[0] + s * 1, hand[1] + 9), (hand[0] - s + p.s * 2, hand[1] + 14)], 1.2, .6, 4), LINEN)   # a loose end
    r_, l_ = (X + 25, top + 24), (X - 24, top + 26)
    if p.cast: r_, l_ = (X + 27, top + 2), (X - 27, top + 3)
    if p.hit: r_, l_ = (X + 28, top + 28), (X - 27, top + 24)
    if p.open: r_, l_ = (X + 27, top + 37), (X - 26, top + 36)
    if not p.last:   # the sceptre: a sun held between two horns
        q = 7 if p.hit or p.open else 0; x, y = r_; tx, ty = x + 2 + q * 1.4, y - 27 + q + (8 if p.cast else 0) + (8 if p.open else 0)
        c.part(cap(x - q * .8, min(77, y + 24), tx, ty + 6, 1.7, 1.5), GOLD); c.part(cap(x + (tx - x) * .5, y + (ty - y) * .5, x + (tx - x) * .62, y + (ty - y) * .62, 2.2), LAPIS)
        for s in (-1, 1): c.part(tube([(tx, ty + 7), (tx + s * 7, ty + 3), (tx + s * 6, ty - 5)], 1.8, .7, 5), GOLD)
        c.part(ell(tx, ty - 1, 4.4, 4.4), SUN, glow=True)
    arm(-1, l_, (X - 25, (top + 20 + l_[1]) / 2 + (2 if not p.cast else -2))); arm(1, r_, (X + 26, (top + 20 + r_[1]) / 2 + (2 if not p.cast else -2)))
    if p.last and not p.open:
        for h in (l_, r_): c.flame(h[0], h[1] + 1, 11 + p.f % 2 * 2 + (5 if p.cast or p.hit else 0), [SUN[0], SUN[1], SUN[3]], free=False)
    # the headcloth, striped, falling on the shoulders
    cloth = [(hx_ - 10, hy - 9), (hx_ - 4, hy - 13), (hx_ + 4, hy - 13), (hx_ + 10, hy - 9), (hx_ + 15, hy + 7), (hx_ + 14, hy + 18), (hx_ + 6, hy + 19), (hx_ - 6, hy + 19), (hx_ - 14, hy + 18), (hx_ - 15, hy + 7)]
    reg = c.part(poly(*cloth), GOLD, flat=.62, tex=lambda x, y, v: v - .012 * (x - hx_) - .1 * (abs(x - hx_) > 9))
    for (x, y) in reg:
        if (y + abs(x - hx_) // 3) % 4 < 2 and abs(x - hx_) > 1: c.dot(x, y, LAPIS[2 if x < hx_ + 4 else 1])
    # the collar, bead over bead
    for i, R in enumerate((GOLD, LAPIS, RED, GOLD)):
        w = 17 - i * 2.6; c.part(poly(*[(hx_ - 1 + math.cos(math.pi * k / 10) * w, hy + 12 + math.sin(math.pi * k / 10) * (11 - i * 2.1)) for k in range(11)]), R, flat=.62, tex=lambda x, y, v, i=i: v - (.3 if (x + i) % 3 == 0 else 0))
    # the mask
    c.part([ell(hx_, hy + 1, 8, 9.5), cap(hx_, hy + 4, hx_, hy + 7, 5.6, 4)], GOLD, lift=.12)
    c.part(cap(hx_, hy + 11, hx_, hy + 18, 2, 1.3), LAPIS, tex=lambda x, y, v: v - .3 * (y % 3 == 0))   # the beard
    for s in (-1, 1):
        ex = hx_ + s * 4; c.part(poly((ex - 3.4, hy + .6), (ex, hy - 1.6), (ex + 3.4, hy + .6), (ex, hy + 2.4)), [hx(LINE)] * 2, flat=0, edge=False)
        c.stroke([(ex + s * 2, hy + 1), (ex + s * 5, hy + 3)], LAPIS[1]); c.stroke([(ex - 3, hy - 3), (ex + 2, hy - 4 + (s > 0))], LAPIS[1])
        if not p.open: c.dot(ex - 1, hy, JADE[2], True); c.dot(ex, hy, JADE[3], True)
    c.stroke([(hx_, hy), (hx_ - 1, hy + 4)], GOLD[2]); c.stroke([(hx_ - 2, hy + 7), (hx_ + 2, hy + 7)], RED[1])
    c.stroke([(hx_ - 9, hy - 8), (hx_ - 4, hy - 10), (hx_ + 4, hy - 10), (hx_ + 9, hy - 8)], GOLD[5])
    c.part(tube([(hx_, hy - 8), (hx_ + 1, hy - 14), (hx_ + 5, hy - 17), (hx_ + 6, hy - 13)], 2, 1.1, 5), GOLD); c.dot(hx_ + 5, hy - 16, RED[3])   # the serpent on its brow
    if p.last: c.stroke([(hx_ + 3, hy - 8), (hx_ + 1, hy - 4), (hx_ + 5, hy - 1), (hx_ + 3, hy + 4), (hx_ + 6, hy + 8)], SUN[2], True); c.stroke([(hx_ + 4, hy - 8), (hx_ + 2, hy - 4), (hx_ + 6, hy - 1), (hx_ + 4, hy + 4)], LINE)
