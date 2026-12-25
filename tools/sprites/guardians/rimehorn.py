# The Rimehorn: the winter that stayed. A shaggy white ram the height of a door, horns of clear ice coiled twice, a
# glacier broken through its back, icicles for a beard. In its last stage the ice has split and shines blue.
import math
from .paint import *
LINE = '#141c34'
FUR = ramp('#36446e', '#5f76a2', '#8ea6c8', '#b9cde2', '#dde9f4', '#ffffff')
DARK = ramp('#1c2444', '#2e3c64', '#475a88', '#6b82ae')
ICE = ramp('#1d4a86', '#2f78b8', '#58aee0', '#96dcf6', '#d4f8ff', '#ffffff')
HOOF = ramp('#10162a', '#26304e', '#46547a')
COLD = ramp('#2a80e0', '#5cc4ff', '#b4f0ff', '#ffffff')

def shard(c, x, y, tx, ty, w, glow=False):   # a splinter of ice: a lit face, a dark one
    dx, dy = tx - x, ty - y; L = math.hypot(dx, dy); nx, ny = -dy / L * w, dx / L * w; m = .3
    a, b, t = (x + nx, y + ny), (x - nx, y - ny), (tx, ty); ka, kb = (a[0] + dx * m * 1.6, a[1] + dy * m * 1.6), (b[0] + dx * m, b[1] + dy * m)
    if nx > 0: a, b, ka, kb = b, a, kb, ka
    c.part(poly(a, ka, t, kb, b), ICE, flat=.3); core = (x + dx * .45, y + dy * .45)
    c.part(poly(a, ka, t, core, (x, y)), ICE, flat=.78, edge=False)
    c.stroke([(ka[0], ka[1]), t], ICE[5])
    if glow:   # split, and lit from inside
        c.part(poly(a, ka, core, (x, y)), COLD, flat=.35, glow=True, edge=False); c.stroke([a, core, kb], COLD[3], True); c.stroke([core, t], COLD[2], True)

def draw(c, p):
    dip = -7 if p.cast else 9 if p.hit else 12 if p.open else p.bob; low = 9 if p.open else p.bob; X, Y = 42, 48 + low
    def leg(x, k, far):
        d = k * 5 if p.step else (-3 if p.cast else 3) if x > 48 else 0; up = max(0, -k) * 2 if p.step else (9 if p.cast and x > 48 and not far else 0)
        if p.open: d, up = (6 if x > 48 else -5), 0
        y = 75 - (2 if far else 0) - up; hip = Y + 5
        c.part([cap(x, hip, x + d * .3 - 1, (hip + y) / 2, 5.4, 4), cap(x + d * .3 - 1, (hip + y) / 2, x + d, y - 4, 3.6, 2.8)], DARK if far else FUR, lift=0 if far else -.1)
        c.part(poly((x + d - 4, y + 1), (x + d - 3, y - 5), (x + d + 3, y - 5), (x + d + 5, y + 1)), HOOF, flat=.6)
        if not far:
            for i in range(-1, 2): c.part(tube([(x + d * .6 + i * 3, y - 12), (x + d + i * 3.4, y - 3 - abs(i))], 2, .6, 3), FUR, lift=-.05)
    leg(31, -p.s, True); leg(60, p.s, True)
    c.part(tube([(15, Y - 4), (9, Y + 1), (8, Y + 8)], 4, 1.4), FUR)
    # the body, hung with locks of fur
    shag = lambda x, y, v: v - .2 * (noise(x, y // 4, 2) > .7) + .13 * (noise(x, y // 3, 9) > .82)
    c.part([ell(X - 11, Y, 17, 16), ell(X + 9, Y - 4, 19, 19)], FUR, tex=shag)
    for row in range(3):
        for i in range(10 - row):
            x = 18 + row * 2 + i * 5; y = Y + 4 - row * 7 + (i % 2) * 2 - (x > 48) * 3
            c.part(tube([(x, y), (x - 1, y + 6), (x - 3 + p.s, y + 11 + noise(i, row) * 3)], 3.2, .6, 4), FUR, tex=shag, lift=-.1 + row * .06)
    # the glacier through its back
    for x, y, tx, ty, w in ((22, Y - 9, 12, Y - 26, 4), (44, Y - 17, 47, Y - 43, 5), (28, Y - 12, 22, Y - 35, 5), (36, Y - 15, 36, Y - 46, 6), (51, Y - 17, 57, Y - 35, 4)): shard(c, x, y, tx, ty, w, p.last)
    for i in range(7):
        x = 19 + i * 6; c.part(ell(x, Y - 10 - 6 * math.sin(i / 6 * math.pi * .8), 5, 4), FUR, lift=.12, tex=shag)
    leg(27, p.s, False); leg(55, -p.s, False)
    # the head, the far horn curling out beyond it
    hx_, hy = 68 + (3 if p.hit else -2 if p.cast else 0), Y - 8 + dip
    c.part([cap(54, Y - 8, hx_ - 4, hy, 12, 9)], FUR, tex=shag)
    for i in range(13): c.part(cap(hx_ + 2 + 15 * math.sin(i * .17), hy - 19 + 15 * (1 - math.cos(i * .17)), hx_ + 2 + 15 * math.sin((i + 1) * .17), hy - 19 + 15 * (1 - math.cos((i + 1) * .17)), 4.4 - i * .26, 4.2 - i * .26), ICE, edge=i % 3 == 0, lift=-.3)
    c.part([ell(hx_, hy, 9, 9), cap(hx_ + 3, hy + 2, hx_ + 11, hy + 9, 7, 5)], DARK, lift=.28)
    c.part([ell(hx_ + 11, hy + 10, 5, 4)], ramp('#26304e', '#46547a', '#7288b0', '#a4b8d6'))
    c.dot(hx_ + 13, hy + 9, LINE); c.dot(hx_ + 14, hy + 9, LINE); c.stroke([(hx_ + 9, hy + 13), (hx_ + 14, hy + 12)], LINE)
    for i in range(5): c.part(tube([(hx_ - 4 + i * 3, hy - 7 - (i % 2)), (hx_ - 2 + i * 3, hy - 3 + i % 2 * 2)], 2.8, 1, 3), FUR, lift=.1)
    if p.open: c.stroke([(hx_ + 3, hy + 2), (hx_ + 6, hy + 3)], LINE)
    else: c.part(poly((hx_ + 2, hy), (hx_ + 8, hy + 2), (hx_ + 7, hy + 5), (hx_ + 3, hy + 4)), COLD, flat=.6, glow=True); c.dot(hx_ + 6, hy + 3, '#ffffff', True)
    for i in range(6):   # the beard
        x = hx_ - 5 + i * 3; l = 15 - abs(i - 3) * 2; y = hy + 9 + (i > 2)
        c.part(poly((x - 2, y), (x + 2, y), (x + .4, y + l)), ICE, flat=.55 + .3 * (i % 2)); c.stroke([(x - .5, y + 1), (x, y + l - 3)], ICE[5])
    # the horn, coiled twice, ridged
    cx, cy = hx_ - 9, hy - 4; pts = []
    for i in range(34):
        a = -.95 - i * .27; r = 16.5 - i * .43; pts.append((cx + math.cos(a) * r, cy + math.sin(a) * r * .98))
    for i in range(32, -1, -1):
        r = 5.8 - i * .13; c.part(cap(*pts[i], *pts[i + 1], r, r), ICE, edge=i % 3 == 0, lift=-.1 if i % 3 == 0 else .04)
    if p.last:
        for i in range(2, 30, 4): r = 5 - i * .13; (x, y), a = pts[i], -.95 - i * .27; c.stroke([(x + math.cos(a) * r, y + math.sin(a) * r), (x + 1.5, y - 1), (x - math.cos(a) * r, y - math.sin(a) * r)], COLD[1], True); c.dot(x, y, COLD[3], True)
