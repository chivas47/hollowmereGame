# The Sunless King: he was afraid of the dark, and it has him now. Tall and starved, under a mantle the colour of night
# with stars worn through it, a stole of little bronze mirrors, nothing in his hood but two lamps of eyes, and a crown of
# the sun's rays gone black. Thrown open, the light has blown the mantle off him: bone and gold, an arm before his face.
# In his last stage the hem is burning with it, and the crown is lit.
import math
from .paint import *
LINE = '#0a0614'
NIGHT = ramp('#120c26', '#1e1640', '#2e2460', '#443888', '#6656b0')
INSIDE = ramp('#0c0818', '#3a1230', '#5e1c3c', '#8a2e48')
GOLD = ramp('#4a2c10', '#86561c', '#c08a30', '#e8bc54', '#ffe490', '#fffbe0')
BLACK = ramp('#1a1216', '#3a2c2a', '#5e4a3c', '#8a7050', '#b89a68')
MIRROR = ramp('#4a2c10', '#7a8a90', '#a8bcc0', '#dceef0', '#ffffff')
BONE = ramp('#4a3a30', '#8a7660', '#bca888', '#e4d6b4', '#fff6dc')
SUN = ramp('#f08018', '#ffb838', '#ffe88c', '#fffff0')

def crown(c, x, y, last, tilt=0):   # nine rays, the middle one longest
    R = GOLD if last else BLACK
    for i in range(-4, 5):
        a = -math.pi / 2 + i * .27 + tilt; n = (15, 9, 12, 7, 8)[abs(i)]; bx, by = x + i * 1.9, y - 1 + abs(i) * .35
        tip = (bx + math.cos(a) * n, by + math.sin(a) * n)
        c.part(poly((bx - 1.5, by), tip, (bx + 1.5, by)), R, flat=.75 if i <= 0 else .45)
        if last: c.stroke([(bx, by - 2), ((bx + tip[0]) / 2, (by + tip[1]) / 2)], SUN[2], True)
    c.part(poly((x - 9, y - 2), (x + 9, y - 2), (x + 8.4, y + 3), (x - 8.4, y + 3)), GOLD, flat=.6, tex=lambda px, py, v: v - .03 * (px - x))
    for i in (-5, 0, 5): c.dot(x + i, y, SUN[2] if last else '#a8323a', last); c.dot(x + i, y + 1, SUN[1] if last else '#6a1c26', last)

def hand(c, x, y, s, up=False):
    c.part(ell(x, y, 2.8, 2.6), BONE)
    for i in range(4): a = (-math.pi / 2 if up else math.pi / 2) + (i - 1.5) * .42 * s; c.stroke([(x, y), (x + math.cos(a) * 6.5, y + math.sin(a) * 6.5)], BONE[3 if i % 2 else 2])

def opened(c, p):   # the light has him
    X = 45; top = 32
    # the mantle, blown back behind him
    c.part(poly((X - 8, top + 6), (X + 9, top + 4), (X + 26, top + 9), (X + 38, top + 3), (X + 35, top + 17), (X + 42, top + 24), (X + 33, top + 31), (X + 37, 76), (X + 12, 74), (X - 16, 76), (X - 14, top + 24)), INSIDE, flat=.5, tex=lambda x, y, v: v + .3 * math.sin(x * .4 + y * .25))
    for a, b in (((X + 9, top + 4), (X + 26, top + 9)), ((X + 26, top + 9), (X + 38, top + 3)), ((X + 35, top + 17), (X + 42, top + 24)), ((X + 33, top + 31), (X + 37, 75))): c.stroke([a, b], GOLD[3])
    # a skirt of rags, the spine and the ribs over it
    c.part(poly((X - 9, top + 27), (X + 8, top + 27), (X + 13, 76), (X + 5, 72), (X, 76), (X - 6, 72), (X - 14, 76)), NIGHT, flat=.55, tex=lambda x, y, v: v + .2 * math.sin((x - X) * 1.2))
    c.part(cap(X, top + 8, X, top + 28, 2, 1.7), BONE, tex=lambda x, y, v: v - .3 * (y % 3 == 0))
    for i in range(5):
        w = 10.5 - abs(i - 1) * 1.3
        for s in (-1, 1): c.part(tube([(X, top + 9 + i * 3.8), (X + s * w * .8, top + 8.5 + i * 3.8), (X + s * w, top + 12 + i * 3.8)], 1.3, .8, 4), BONE)
    c.part(ell(X, top + 16, 2.8, 3.2), SUN, glow=True)   # what is left of the sun he was promised
    c.part(poly((X - 9, top + 27), (X + 9, top + 27), (X + 9, top + 30), (X - 9, top + 30)), GOLD, flat=.6)
    c.part([cap(X - 11, top + 9, X - 21, top + 19, 2.4, 2), cap(X - 21, top + 19, X - 25, top + 32, 2, 1.6)], BONE); hand(c, X - 25, top + 34, -1)
    # the skull, turned from it, and the arm he has thrown up
    hx_, hy = X - 3, top - 3
    c.part([ell(hx_, hy, 7, 7.2), cap(hx_ - .5, hy + 5, hx_ - .5, hy + 8, 4, 3.4)], BONE, lift=.08)
    for s in (-1, 1): c.part(ell(hx_ - 1 + s * 3, hy + 1.5, 2, 2.3), [hx(LINE)] * 2, flat=0, edge=False)
    c.dot(hx_ - 1, hy + 5, LINE); c.stroke([(hx_ - 4, hy + 9), (hx_ + 3, hy + 9)], BONE[0])
    crown(c, hx_, hy - 7, p.last, -.16)
    c.part([cap(X + 11, top + 9, X + 22, top + 2, 2.5, 2.1), cap(X + 22, top + 2, X + 12, top - 8, 2.1, 1.7)], BONE); hand(c, X + 11, top - 9, 1, True)
    if p.last:
        for i in range(6): c.flame(X - 15 + i * 9.5, 76, 8 + (i * 5) % 7, [SUN[0], SUN[1], SUN[3]], 2)

def draw(c, p):
    if p.open: return opened(c, p)
    X = 45; b = p.bob; top = 22 + b - (2 if p.cast else 0); sx = p.s * 1.6; lean = 3 if p.hit else 0
    N = X + lean; hy = top
    # the mantle's inside, seen where it falls open
    c.part(poly((N - 11, top + 14), (N + 11, top + 14), (X + 14 + sx, 76), (X - 14 + sx, 76)), INSIDE, flat=.42, tex=lambda x, y, v: v + .2 * math.sin((x - X) * .9))
    # its two halves, down to a hem that drags
    stars = lambda x, y, v: v + (.55 if noise(x, y, 3) > .985 else 0)
    for s in (-1, 1):
        w = 24 + sx * s; hem = [(X + s * w, 76), (X + s * (w - 6), 73), (X + s * (w - 11), 76), (X + s * (w - 16), 73.5), (X + s * 6 + sx, 76)]
        out = 33 if p.cast else 24
        side = [(N + s * 5, top + 9), (N + s * 15, top + 12), (N + s * (out - 5), top + (17 if p.cast else 24)), (N + s * (out - 3), top + 38)]
        c.part(poly(*side, *hem, (N + s * 4, top + 26)), NIGHT, flat=.5, tex=lambda x, y, v, s=s: stars(x, y, v + .22 * math.sin((x - X) * .62 + (y - top) * .05) - .012 * (x - X)))
        c.stroke([(N + s * 5, top + 12), (N + s * 4, top + 26), (X + s * 6 + sx, 75)], GOLD[3]); c.stroke([hem[0], hem[1], hem[2], hem[3], hem[4]], GOLD[2])
    # the shoulders: a high collar behind the hood, then the stole of mirrors
    c.part(poly((N - 16, top + 3), (N - 9, top + 1), (N + 9, top + 1), (N + 16, top + 3), (N + 18, top + 15), (N, top + 19), (N - 18, top + 15)), NIGHT, flat=.72, tex=lambda x, y, v: v - .018 * (x - N))
    c.stroke([(N - 18, top + 15), (N - 16, top + 3), (N - 9, top + 1)], GOLD[4]); c.stroke([(N + 9, top + 1), (N + 16, top + 3), (N + 18, top + 15)], GOLD[2])
    for i in range(-3, 4):
        mx, my = N + i * 5, top + 18 - abs(i) * 1.7; c.part(ell(mx, my, 2.9, 2.9), GOLD, flat=.55); c.part(ell(mx, my, 1.8, 1.8), MIRROR, flat=.35 if i > 0 else .7, edge=False); c.dot(mx - 1, my - 1, MIRROR[4])
    c.part(cap(N, top + 21, N, top + 27, 1.2, 1), GOLD); c.part(ell(N, top + 30, 4.4, 4.4), GOLD, flat=.6); c.part(ell(N, top + 30, 3.2, 3.2), MIRROR, flat=.3); c.stroke([(N - 2, top + 30), (N, top + 28)], MIRROR[4])   # the great one: it shows nothing
    # sleeves and hands
    def arm(s, elbow, wrist, up=False):
        c.part([cap(N + s * 15, top + 13, *elbow, 5.4, 5), cap(*elbow, *wrist, 5, 6)], NIGHT, tex=lambda x, y, v: v + .12 * math.sin(x + y)); c.part(ell(*wrist, 4.6, 4.2), INSIDE, flat=.2)
        hand(c, wrist[0] + s, wrist[1] + (-4 if up else 4), s, up)
    if p.cast: arm(-1, (N - 27, top + 14), (N - 31, top + 2), True); arm(1, (N + 27, top + 14), (N + 31, top + 2), True)
    elif p.hit: k = 0 if p.f == 5 else 7; arm(-1, (N - 22, top + 25), (N - 24, top + 34)); arm(1, (N + 27, top + 15 + k / 2), (N + 38, top + 14 + k))
    else: arm(-1, (N - 22, top + 24), (N - 18 + sx, top + 34)); arm(1, (N + 22, top + 24), (N + 18 + sx, top + 34))
    # the hood and the dark in it
    c.part([ell(N, hy + 1, 9.6, 10.4), cap(N, hy + 6, N, hy + 11, 8, 6)], NIGHT, lift=.1)
    c.part([ell(N + 1, hy + 2.6, 6.8, 7.6), cap(N + 1, hy + 6, N + 1, hy + 10, 5, 3.4)], [hx('#05030c')] * 2, flat=0, edge=False)
    for s in (-1, 1):
        ex = N + 1 + s * 3.2; tone = SUN if p.last else GOLD[2:]
        c.dot(ex, hy + 2, tone[3], True); c.dot(ex - 1, hy + 2, tone[2], True); c.dot(ex, hy + 3, tone[1], True)
        if p.cast or p.hit: c.dot(ex, hy + 1, tone[2], True)
    crown(c, N, hy - 7, p.last)
    if p.last:   # the hem has caught
        for i in range(9): c.flame(X - 22 + i * 5.5 + sx, 76, 6 + ((i * 7 + p.f * 5) % 9), [SUN[0], SUN[1], SUN[3]], p.s * 2)
