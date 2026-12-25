# The Mossmother: still water. A hill of clear green jelly under a hanging mantle of moss, lilies for a crown, reeds at
# her back, and her young asleep and shining inside her. In her last stage the mantle hangs torn and they show.
import math
from .paint import *
LINE = '#0f2016'
JELLY = ramp('#1d4a30', '#2b6a3e', '#3f8c4a', '#5fae58', '#8ccf6e', '#c4f09a')
MOSS = ramp('#1a3016', '#2c4a1c', '#446a26', '#648c32', '#8cb044', '#b8d464')
PAD = ramp('#174030', '#23694a', '#36905c', '#62ba72')
PINK = ramp('#8a3a62', '#d06a96', '#f2a4c0', '#ffe4ee')
YOUNG = ramp('#5a9a2a', '#a8e04a', '#dcff80', '#ffffd8')

def draw(c, p):
    # she rests, breathes, crouches and springs (frames 0 to 3); 4 crouched low, 5 in the air, 6 run flat
    w, h = [(33, 44), (34, 42), (38, 35), (28, 52), (40, 31), (27, 54), (42, 27), (28, 52)][p.f]; X, B = 48, 76; T_ = B - h
    air = p.f == 3 or p.hit
    for i, (x, l) in enumerate(((22, 20), (27, 27), (70, 24), (75, 17))):   # reeds and rushes
        bx, by = X + (x - 48) * w / 36, T_ + 18; tx = bx + (x - 48) * .14 + p.s * 1.5
        c.part(tube([(bx, by + 6), (bx, by - l * .5), (tx, by - l)], 1.1, .6), PAD)
        if i in (1, 2): c.part(cap(tx, by - l - 1, tx, by - l + 6, 1.9), ramp('#2a1a10', '#5a3a20', '#8a5c34', '#b98a54'))
    body = c.part([ell(X, B - h * .46, w * .86, h * .54), ell(X, B - 8, w, 9.5 if not air else 7), ell(X - w * .5, B - 11, w * .42, 11), ell(X + w * .5, B - 11, w * .42, 11)], JELLY)
    for x in range(int(X - w), int(X + w)):   # the light that comes through her, low down
        for y in range(B - 9, B - 2):
            if (x, y) in body and (x + y) % 2 and noise(x, y) > .35: c.dot(x, y, JELLY[4])
    # her young, asleep in her
    n = [(-13, 7, 4.6), (1, 6, 5.2), (14, 7, 4.6)] + ([(-23, 15, 5.6), (23, 14, 5.6), (-25, 5, 3.4), (26, 5, 3.4)] if p.last else [])
    for i, (x, y, r) in enumerate(n):
        x, y = X + x * w / 34, B - y * h / 44 - 1 + (p.f + i) % 2 * .6
        c.part(ell(x, y, r, r * .82), YOUNG, glow=True, edge=False)
        if r > 3.8: c.stroke([(x - 2.5, y), (x - 1.5, y)], JELLY[0]); c.stroke([(x + 1.5, y), (x + 2.5, y)], JELLY[0])
    if p.last:   # torn at both sides, and bright within
        for s in (-1, 1): c.part(poly((X + s * w * .5, T_ + h * .3), (X + s * w * .74, T_ + h * .5), (X + s * w * .66, T_ + h * .66), (X + s * w * .84, T_ + h * .88), (X + s * w * .56, T_ + h * .78), (X + s * w * .5, T_ + h * .55)), YOUNG, flat=.3, glow=True, tex=lambda a, b, v: v + .5 * noise(a, b))
    # the mantle: tufts of moss row over row, hanging longer at her sides, open over her face
    def tuft(x, y, l, r, t=0): c.part(tube([(x, y), (x + p.s * .6, y + l * .6), (x + (x - X) * .05 + p.s, y + l)], r, .7, 4), MOSS, lift=t, tex=lambda a, b, v: v - .22 * (noise(a, b // 3) > .7) + .12 * (noise(a, b, 5) > .85))
    gap = 9 if p.last else 12
    for row, (y, span, l) in enumerate(((.50, .93, 19), (.34, .82, 17), (.2, .62, 14), (.08, .42, 11))):
        k = 13 - row * 2
        for i in range(k):
            u = (i / (k - 1)) * 2 - 1; x = X + u * w * span; yy = T_ + h * (y + .13 * u * u)
            if row < 2 and abs(x - X) < gap + 3: continue
            if p.last and row < 3 and .42 < abs(u) < .86: continue
            tuft(x, yy, l * (.72 + .5 * noise(i, row, 7)) * (h / 44) ** .5, 3.4 - row * .2, (.1 - row * .02) if u < 0 else -.08)
    c.part(ell(X, T_ + 6, w * .5, 7), MOSS, tex=lambda a, b, v: v - .25 * (noise(a, b) > .72) + .16 * (noise(a, b, 5) > .85))
    # her face: heavy lids, a wide soft mouth
    fy = T_ + h * .44
    for s in (-1, 1):
        ex = X + s * 8
        if p.open: c.stroke([(ex - 3, fy), (ex, fy + 2), (ex + 3, fy)], JELLY[0])
        else:
            c.part(ell(ex, fy, 4.6, 4.2), ramp('#1a3a14', '#f0e88a', '#fdf8c0'), edge=False, flat=.7); c.part(ell(ex + .6, fy + .6, 1.7, 3), ramp('#10180c'), edge=False, flat=0); c.dot(ex - 1, fy - 2, '#ffffff')
            c.part(poly((ex - 6, fy - 5), (ex + 6, fy - 5), (ex + 5, fy - (1 if s > 0 else 2)), (ex - 5, fy - (2 if s > 0 else 1))), JELLY, flat=.55)
    m = 7 if p.hit or p.f == 3 else 5 if p.open else 0
    if m: c.part(ell(X, fy + 9, 9, m * .6), ramp('#12261a', '#1e3c26', '#8a3a4a'), edge=False)
    else: c.stroke([(X - 10, fy + 9), (X - 6, fy + 8), (X, fy + 7), (X + 6, fy + 8), (X + 10, fy + 9)], JELLY[0])
    # her crown: pads and lilies
    for x, y, r in ((-13, 5, 7), (13, 5, 7), (0, 2, 9)):
        c.part(ell(X + x, T_ + y, r, r * .42), PAD, flat=.6, tex=lambda a, b, v: v + (.3 if (a + b) % 5 == 0 else 0))
    for x, y, r in ((0, -3, 6), (-12, 2, 4), (13, 2, 4)):
        fx, fz = X + x, T_ + y
        for a in (-1.25, 1.25, -.65, .65, 0): c.part(ell(fx + math.sin(a) * r * .8, fz - math.cos(a) * r * .55, r * .34, r * .8, a), PINK, lift=.1)
        c.dot(fx, fz - 1, '#ffe07a'); c.dot(fx - 1, fz - 1, '#f0b040'); c.dot(fx + 1, fz, '#f0b040')
    c.part(ell(X - w * .52, T_ + h * .62, 2, 4, .5), ramp('#eaffc8'), edge=False) if not p.last else None
