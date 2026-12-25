# The Ember Wyrm: the fire under the mountain. A long coiling dragon of cooling basalt, its scales plates of black rock
# with the melt bright between them, a mane and a tail of flame, horns swept back. In its last stage it burns white.
import math
from .paint import *
LINE = '#1a0808'
ROCK = ramp('#140a10', '#2c1a22', '#43262c', '#5e3636', '#80504a', '#a87462')
BELLY = ramp('#8a2410', '#d84c14', '#ff8c28', '#ffc85a', '#fff2b0')
HORN = ramp('#20100e', '#4a3028', '#86604a', '#c8a07c', '#f0d8b4')

def draw(c, p):
    HOT = [hx(t) for t in (('#ff9a30', '#ffe28a', '#ffffff') if p.last else ('#d83a10', '#ff8c28', '#ffe08a'))]
    t = p.f * math.pi / 2 if p.walk else 0; up = -1.2 * p.s
    if p.open: pts = [(6, 70), (17, 64), (28, 69), (40, 71), (50, 64), (45, 54), (54, 55), (66, 66)]; hx_, hy = 72, 67
    else:
        hx_, hy = (66, 24) if p.cast else (75, 40) if p.hit else (70, 27 + up)
        w = lambda i: 2.4 * math.sin(t - i * 1.1)
        pts = [(8, 42 + w(0)), (13, 55 + w(1)), (24, 63 + w(2)), (38, 60 + w(3)), (45, 49 + w(4)), (38, 38 + w(5) * .6), (42, 27 + w(5) * .4), (54, 22 + w(5) * .3 + (4 if p.hit else 0)), (hx_ - 5, hy - 1)]
    P = curve(pts, 9); m = len(P) - 1
    rad = lambda i: 2 + 8.2 * min(1, (i / m) * 1.75) - 1.6 * max(0, i / m - .7) / .3
    # the tail's fire
    for k, (dx, h) in enumerate(((0, 18), (-3, 12), (4, 12))): c.flame(P[0][0] + dx, P[0][1] + 5, h + (p.f + k) % 2 * 2, HOT, lean=-4 + k * 2)
    order = range(m)
    # flames along its spine, behind the body
    for i in range(6, m - 4, 6):
        (x, y), (x1, y1) = P[i], P[i + 1]; L = math.hypot(x1 - x, y1 - y) or 1; nx, ny = (y1 - y) / L, -(x1 - x) / L
        if ny > .35: continue
        r = rad(i); c.flame(x + nx * r * .8, y + ny * r * .8 + 2, 11 + (i // 3 + p.f) % 3 * 2.5 + (4 if p.last else 0), HOT, lean=nx * 7 - 3)
    # the body, tail first: each link a plate of rock over a molten belly
    for i in order:
        (x, y), (x1, y1) = P[i], P[i + 1]; r, r1 = rad(i), rad(i + 1); L = math.hypot(x1 - x, y1 - y) or 1; nx, ny = (y1 - y) / L, -(x1 - x) / L
        seam = False
        c.part(cap(x, y, x1, y1, r, r1), ROCK, edge=False, tex=(lambda a, b, v: v - .34) if seam else (lambda a, b, v, i=i: v + .1 * (i % 4 == 2) + .1 * (noise(a, b) > .86)))
        q = [(x - nx * r * .62, y - ny * r * .62), (x1 - nx * r1 * .62, y1 - ny * r1 * .62)]
        c.part(cap(*q[0], *q[1], r * .42, r1 * .42), [mix(z, HOT[2], .3) for z in BELLY] if p.last else BELLY, edge=False, glow=not seam, tex=lambda a, b, v: v)
    for i in range(5, m - 3, 4):   # the melt between its plates
        (x, y), (x1, y1) = P[i], P[i + 1]; r = rad(i); L = math.hypot(x1 - x, y1 - y) or 1; nx, ny = (y1 - y) / L, -(x1 - x) / L; ux, uy = -ny, nx
        q = [(x + nx * r * k + ux * (1.6 - 3.2 * abs(k - .3)), y + ny * r * k + uy * (1.6 - 3.2 * abs(k - .3))) for k in (.92, .6, .25, -.1, -.3)]
        c.stroke(q, HOT[1], True); 
        if p.last or p.cast: c.stroke([(a + ux, b + uy) for a, b in q[1:]], HOT[2], True)
        c.stroke([(a - ux * 1.2, b - uy * 1.2) for a, b in q], ROCK[0])
    for i in range(4, m, 4):   # the plates' tips along its back
        (x, y), (x1, y1) = P[i - 1], P[i]; L = math.hypot(x1 - x, y1 - y) or 1; ux, uy = (x1 - x) / L, (y1 - y) / L; nx, ny = uy, -ux; r = rad(i)
        if r > 4: c.part(poly((x + nx * r * .8 + ux * 3, y + ny * r * .8 + uy * 3), (x + nx * r * .8 - ux * 2, y + ny * r * .8 - uy * 2), (x + nx * (r + 4.5) - ux * 4, y + ny * (r + 4.5) - uy * 4)), HORN, flat=.45)
    # small useless wings of ash and ember
    wx, wy = P[int(m * .74)]; f = (-1, -9, -1, 5)[p.f] if p.walk else -12 if p.cast else 4
    if not p.open:
        for k, (a, b) in enumerate(((-24, -13 + f), (-25, -3 + f), (-20, 6 + f * .6))): 
            c.part(poly((wx + 1, wy - 2), (wx + a * .5, wy + b * .9 - 4), (wx + a, wy + b), (wx + a * .55, wy + b * .5 + 4)), BELLY, flat=.3 + .13 * k, glow=True); c.part(tube([(wx + 1, wy - 2), (wx + a * .5, wy + b * .9 - 4), (wx + a, wy + b)], 1.4, .6, 4), HORN)
    # the mane, then the head
    for k in range(6):
        a = -2.9 + k * .42; c.flame(hx_ - 4 + math.cos(a) * 6, hy + math.sin(a) * 5 + 3, 14 + (k + p.f) % 2 * 4 + (4 if p.last or p.cast else 0), HOT, lean=-8)
    gape = 7 if p.hit else 4 if p.cast else 1.5 if not p.open else 3; tilt = -4 if p.cast else 2 if p.hit else 0
    for y0, l in ((-6, 0), (-3, -.2)):
        c.part(tube([(hx_ - 3, hy + y0 + 1), (hx_ - 12, hy + y0 - 7), (hx_ - 22, hy + y0 - 8 + (y0 + 6))], 3, .7), HORN, lift=l)
    c.part([cap(hx_ + 1, hy + 4, hx_ + 13, hy + 5 + gape + tilt, 4, 2)], ROCK, lift=-.05)
    if p.cast or p.hit: c.part(poly((hx_ + 4, hy + 2), (hx_ + 17, hy + 2 + tilt), (hx_ + 14, hy + 4 + gape + tilt), (hx_ + 5, hy + 4 + gape * .5)), HOT, flat=.9, glow=True, edge=False)
    c.part([ell(hx_, hy, 8, 7.4), cap(hx_ + 3, hy, hx_ + 17, hy + 1.5 + tilt, 5.4, 3.4)], ROCK, lift=.08, tex=lambda a, b, v: v + .12 * (noise(a, b) > .86))
    c.part(cap(hx_ - 1, hy - 5, hx_ + 8, hy - 3 + tilt * .4, 2.6, 1.4), HORN, lift=-.05)
    c.dot(hx_ + 18, hy - 1 + tilt, HOT[1], True); c.dot(hx_ + 17, hy - 1 + tilt, HOT[1], True)
    for x in (8, 11, 14, 17): c.dot(hx_ + x, hy + 5 + tilt * x / 17, HORN[4]); c.dot(hx_ + x, hy + 6 + tilt * x / 17, HORN[3])
    if p.open: c.stroke([(hx_ + 3, hy - 1), (hx_ + 6, hy)], HOT[0])
    else: c.part(poly((hx_ + 2, hy - 2), (hx_ + 8, hy - .5), (hx_ + 6, hy + 2), (hx_ + 3, hy + 1.5)), HOT, flat=.9, glow=True); c.dot(hx_ + 5, hy, LINE)
    for s in (0, 1): c.stroke([(hx_ + 10, hy + 9 + gape * .6 + tilt + s), (hx_ + 7, hy + 13 + gape * .6 + tilt), (hx_ + 3, hy + 14 + gape * .6)], HOT[1 - s], True, free=True)
