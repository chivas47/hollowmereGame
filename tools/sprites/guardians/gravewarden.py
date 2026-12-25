# The Gravewarden: it lets nothing leave. A sexton in rusted iron, a broad hat pulled low over a skull, a headstone
# strapped to its back, broken chains, a ring of keys, a lantern of corpse light and the spade that dug every grave here.
# In its last stage the spade is broken, the lantern with it, and the green fire has got into its bones.
import math
from .paint import *
LINE = '#0d1210'
IRON = ramp('#18201f', '#303c3b', '#4b5a56', '#6e7f76', '#9caf9f', '#d0e0cc')
RUST = ramp('#2c1a14', '#523022', '#78492e', '#a27248')
COAT = ramp('#161a1e', '#272e32', '#3b4548', '#546062')
BONE = ramp('#3e3a30', '#80785e', '#b4aa84', '#dcd4ac', '#f8f4da')
STONE = ramp('#2c2e30', '#50544f', '#747a70', '#9aa292', '#c4ccb8')
HAT = ramp('#120e10', '#2a2022', '#43332f', '#614a40', '#84685a')
WOOD = ramp('#2a1a10', '#553820', '#805834', '#ac8050')
SOUL = ramp('#0c6a3c', '#24b468', '#6cf49c', '#d4ffdc')

def draw(c, p):
    X = 46; b = p.bob; top = 27 + b + (12 if p.open else -1 if p.cast else 0); s_ = p.s * 1.6; FIRE = SOUL[1:]
    # the headstone on its back
    gx = X - 7 - (4 if p.open else 0); gy = top + 4
    c.part([ell(gx, gy, 19, 17)], STONE, flat=.55, keep=lambda x, y: y <= gy, tex=lambda x, y, v: v + .012 * (gx - x) - .15 * (noise(x // 2, y // 2, 3) > .8))
    c.part(poly((gx - 19, gy), (gx + 19, gy), (gx + 18, gy + 34), (gx - 18, gy + 34)), STONE, flat=.5, edge=False, tex=lambda x, y, v: v + .012 * (gx - x) - .15 * (noise(x // 2, y // 2, 3) > .8))
    c.stroke([(gx - 16, gy + 1), (gx - 12, gy - 10), (gx - 4, gy - 14)], STONE[4])
    c.stroke([(gx - 14, gy + 4), (gx - 14, gy + 12)], STONE[1]); c.stroke([(gx - 16, gy + 7), (gx - 12, gy + 7)], STONE[1])
    for i in range(5): c.part(ell(gx - 18 + (i * 7 % 6), gy + 2 + i * 6, 2.6, 1.7), ramp('#24401e', '#3e6a2c', '#66963e'), edge=False)
    if p.last: c.stroke([(gx - 8, gy - 16), (gx - 12, gy - 8), (gx - 9, gy - 2), (gx - 15, gy + 6), (gx - 12, gy + 16)], SOUL[1], True)
    # legs in iron
    for s in (-1, 1):
        up = max(0, p.s * s) * 4 if p.walk else 0; fx = X + s * (7 + (4 if p.open else 0)); fy = 76 - up; hip = top + 36
        c.part([cap(X + s * 6, min(hip, 66), fx, fy - 5, 5.6, 4.6)], IRON, lift=-.12); c.part(ell(fx, (hip + fy) / 2 - 1, 4.6, 3.6), RUST); c.part([ell(fx + 1.5, fy - 2.4, 7, 3.4)], IRON, keep=lambda x, y: y < fy)
    # the coat: long tails, torn
    w = top + 32
    for i in range(7):
        u = i / 6 * 2 - 1; c.part(poly((X + u * 11 - 4, w - 4), (X + u * 11 + 4, w - 4), (X + u * 17 + 3 + s_, 73 - i * 5 % 6), (X + u * 17 - 2 + s_, 71 - i * 3 % 5)), COAT, flat=.35 + .2 * (i % 2)) if abs(u) > .3 or p.open else None
    # the breastplate, ribs showing through where it has rusted away
    c.part([ell(X, top + 20, 16, 12), cap(X, top + 22, X, w, 12, 10)], IRON, tex=lambda x, y, v: v - .3 * (noise(x // 2, y // 2, 11) > .86))
    c.part(poly((X + 1, top + 17), (X + 10, top + 16), (X + 11, top + 24), (X + 7, top + 30), (X + 1, top + 28)), [hx(LINE)] * 2, flat=0, edge=False)
    if p.last or p.cast: c.flame(X + 6, top + 28, 14 + p.f % 2 * 2, FIRE, free=False)
    for i in range(4): c.stroke([(X + 1, top + 18 + i * 3), (X + 6, top + 17 + i * 3), (X + 10, top + 19 + i * 3)], BONE[3 if i < 2 else 2])
    c.stroke([(X, top + 13), (X, top + 31)], IRON[4]); c.stroke([(X + 1, top + 13), (X + 1, top + 31)], IRON[0])
    for x, y in ((X - 11, top + 18), (X - 9, top + 27), (X - 4, top + 14)): c.dot(x, y, IRON[5]); c.dot(x + 1, y + 1, IRON[0])
    # chains across it, a lock, a belt with keys
    def chain(pts, hang=0):
        P = curve(pts, 7)
        for i, (x, y) in enumerate(P):
            if i % 2 == 0: c.part(ell(x, y, 2.3, 1.7), IRON, lift=.22)
            else: c.part(ell(x, y, 1.2, 1.9), RUST, lift=.1)
    chain([(X - 14, top + 15), (X - 5, top + 24), (X + 6, top + 30), (X + 12, top + 32)])
    c.part(poly((X - 12, w - 3), (X + 12, w - 3), (X + 12, w + 2), (X - 12, w + 2)), RUST, flat=.5); c.part(poly((X - 3, w - 4), (X + 3, w - 4), (X + 3, w + 3), (X - 3, w + 3)), IRON, flat=.75); c.dot(X, w, LINE); c.dot(X, w + 1, LINE)
    kx = X - 9 + s_ * .7
    c.stroke([(kx, w + 2), (kx - 2, w + 5), (kx, w + 8), (kx + 3, w + 6), (kx + 1, w + 3)], RUST[3])
    for k in range(3): c.stroke([(kx - 1 + k * 2, w + 8), (kx - 2 + k * 3, w + 13 + k % 2)], RUST[3] if k % 2 else IRON[4]); c.dot(kx - 1 + k * 3, w + 13 + k % 2, IRON[4])
    # where its hands are
    if p.cast: R, L_ = (X + 25, top + 8), (X - 26, top + 6)
    elif p.hit: R, L_ = (X + 25, top + 33), (X - 25, top + 26)
    elif p.open: R, L_ = (X + 28, 71), (X - 25, 70)
    else: R, L_ = (X + 24, top + 27 + s_ * .5), (X - 23, top + 27 - s_ * .5)
    def spade(x0, y0, x1, y1, blade=True, head=True):
        L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; nx, ny = -uy, ux
        c.part(cap(x0, y0, x1, y1, 1.8), WOOD)
        if head: c.part(cap(x0 + nx * 4, y0 + ny * 4, x0 - nx * 4, y0 - ny * 4, 1.6), RUST)
        if blade:
            q = lambda a, n: (x1 + ux * a + nx * n, y1 + uy * a + ny * n)
            c.part(poly(q(-2, -6), q(-2, 6), q(9, 6), q(16, 0), q(9, -6)), IRON, flat=.55); c.part(poly(q(-1, 0), q(-1, -5), q(8, -5), q(14, 0)), IRON, flat=.85, edge=False); c.stroke([q(-3, 0), q(5, 0)], RUST[2]); c.stroke([q(9, -6), q(16, 0), q(9, 6)], IRON[5])
        else:   # snapped
            for k in (-1, 0, 1): c.stroke([(x1 + nx * k, y1 + ny * k), (x1 + nx * k + ux * (3 + k), y1 + ny * k + uy * (3 + k))], WOOD[3])
    if p.last:
        spade(R[0] - 3, R[1] + 8, R[0] + 4, max(17, R[1] - 12), head=False)
        spade(L_[0] + 1, min(74, L_[1] + 9), L_[0] - 3, L_[1] - 9, False)
    else:   # the spade in one hand, planted; the lantern in the other
        if p.cast: spade(R[0] + 1, 72, R[0] + 1, 18)
        elif p.hit: spade(R[0] - 9, R[1] - 20, R[0] + 5, R[1] + 0)
        elif p.open: spade(X + 14, 74, X + 34, 72)
        else: spade(R[0] - 1, 74, R[0] + 2, 21 + b)
    for s, h in ((-1, L_), (1, R)):
        x0, y0 = X + s * 15, top + 17; e = ((x0 + h[0]) / 2 + s * 4, (y0 + h[1]) / 2 + (3 if not p.cast else 5))
        c.part(tube([(x0, y0), e, h], 5, 4, 5), COAT, lift=.12); m = (e[0] * .4 + h[0] * .6, e[1] * .4 + h[1] * .6); c.part(ell(*m, 4.8, 4.2), IRON)
        c.part(ell(*h, 3.4, 3.2), BONE); 
        for k in range(3): c.dot(h[0] - 2 + k * 2, h[1] + 1, BONE[1])
        c.part([ell(x0 + s * 2, y0 - 3, 9, 6.5, s * .35)], IRON); c.part([ell(x0 + s * 3, y0 + 1, 8, 3.6, s * .5)], RUST, lift=.05)
        for k in (-1, 1): c.part(poly((x0 + s * 3 + k * 3 - 1.6, y0 - 6), (x0 + s * 3 + k * 3 + 1.6, y0 - 6), (x0 + s * 5 + k * 3, y0 - 14)), IRON, flat=.8 if k * s < 0 else .5)
        if s < 0 and not p.last:
            lx, ly = h[0] + s_ * .8, min(66, h[1] + 9); c.stroke([(h[0] - 2, h[1] + 2), (lx - 3, ly - 4)], IRON[4]); c.stroke([(h[0] + 2, h[1] + 2), (lx + 3, ly - 4)], IRON[4])
            c.part(poly((lx - 5, ly - 3), (lx, ly - 7), (lx + 5, ly - 3)), IRON, flat=.6); c.part(poly((lx - 4, ly - 3), (lx + 4, ly - 3), (lx + 4, ly + 6), (lx - 4, ly + 6)), SOUL, flat=.4, glow=True, tex=lambda x, y, v: 1 - .2 * math.hypot(x - lx + .5, (y - ly - 1) * .8)); c.part(poly((lx - 5, ly + 6), (lx + 5, ly + 6), (lx + 5, ly + 8), (lx - 5, ly + 8)), IRON, flat=.5)
            for k in (-4, 0, 3): c.stroke([(lx + k, ly - 3), (lx + k, ly + 5)], IRON[1])
    # broken shackles swinging from its wrists
    for h, s in ((R, 1), (L_, -1)):
        if s > 0 or p.last: chain([(h[0], h[1] + 4), (h[0] + s * 2 + s_, h[1] + 9), (h[0] + s * 1 + s_ * 2, h[1] + 14)])
    # the head under the hat
    hx_, hy = X + 2 + (4 if p.hit or p.open else 0), top + 4
    c.part([ell(X, top + 13, 12, 5)], COAT, lift=.1)
    if p.last:
        for k, (x, h) in enumerate(((-7, 13), (0, 18), (7, 13))): c.flame(hx_ + x, hy - 3, h + (k + p.f) % 2 * 3, FIRE, lean=-2)
    jaw = 3 if p.cast or p.hit or p.open else 0
    c.part(poly((hx_ - 5, hy + 5 + jaw), (hx_ + 6, hy + 5 + jaw), (hx_ + 4, hy + 10 + jaw), (hx_ - 3, hy + 10 + jaw)), BONE, flat=.45)
    c.part([ell(hx_, hy, 8, 7), cap(hx_ - 2, hy + 4, hx_ + 4, hy + 4, 3.8)], BONE, lift=-.02)
    for s in (-1, 1):
        ex = hx_ + 1 + s * 3.4; c.part(ell(ex, hy + 1.4, 2.6, 2.4), [hx(LINE)] * 2, flat=0, edge=False)
        if not p.open: c.stroke([(ex - 1, hy + 1.6), (ex, hy + 1.6)], SOUL[2], True); c.dot(ex, hy + .6, SOUL[1], True)
    c.dot(hx_ + 1, hy + 4, LINE); c.dot(hx_, hy + 5, LINE); c.dot(hx_ + 1, hy + 5, LINE)
    for i in range(5): c.dot(hx_ - 3 + i * 2, hy + 7, BONE[0])
    c.part(ell(hx_, hy - 3.6, 17, 3.6, .04), HAT, lift=-.05); c.stroke([(hx_ - 14, hy - 5), (hx_ - 6, hy - 6)], HAT[4])
    if not p.last:
        c.part([cap(hx_ - 1, hy - 7, hx_ - 2, hy - 13, 8, 5.6)], HAT, keep=lambda x, y: y < hy - 4); c.part(poly((hx_ - 9, hy - 8), (hx_ + 8, hy - 8), (hx_ + 8, hy - 5), (hx_ - 9, hy - 5)), RUST, flat=.5); c.part(ell(hx_ - 4, hy - 15, 3, 1.6), [hx(LINE)] * 2, flat=0, edge=False)
        c.part(ell(hx_ + 4, hy - 6.6, 1.8, 1.8), BONE)
    else:   # its crown burned away
        for x, h in ((-7, 6), (-3, 9), (2, 5), (6, 8)): c.part(poly((hx_ + x - 2, hy - 5), (hx_ + x + 3, hy - 5), (hx_ + x, hy - 5 - h)), HAT, flat=.45)
        c.stroke([(hx_ - 7, hy - 7), (hx_ - 3, hy - 9), (hx_ + 2, hy - 7), (hx_ + 6, hy - 9)], SOUL[1], True)
