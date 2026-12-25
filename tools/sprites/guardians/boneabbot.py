# The Bone Abbot: a vigil kept too long. A tall bent skeleton in violet vestments worn to ribbons, candles burned down
# on its shoulders, one flame kept in its ribs, a crozier of spine with a censer on a chain. In its last stage the hood
# is off: a bare skull, a halo of finger bones, every flame gone violet.
import math
from .paint import *
LINE = '#140c1e'
ROBE = ramp('#1e1230', '#35204e', '#4e306e', '#6c4690', '#9068b4')
IN = ramp('#100818', '#1a1026', '#281838')
BONE = ramp('#4a3a34', '#8a7660', '#bfae8c', '#e6dab6', '#fdf7e0')
GOLD = ramp('#4a3010', '#8a6420', '#c89a38', '#f2d06a', '#fff4b8')
WAX = ramp('#8a7a5a', '#d8ccaa', '#f8f2dc')
STOLE = ramp('#5a1424', '#8a2438', '#b83e4c')

def draw(c, p):
    FIRE = [hx(t) for t in (('#7a3ae0', '#b88aff', '#f2e4ff') if p.last else ('#e0701c', '#ffc048', '#fff6c8'))]
    b = p.bob; X = 45; top = 24 + b + (13 if p.open else -3 if p.cast else 0); sway = p.s * 2; low = 8 if p.open else 0
    # the staff, behind when it is only carried
    sx, sy = (71, 74) if not p.open else (80, 76); ty = 10 + b; lift = -1 if p.cast else 3 if p.hit else 0
    lean = 10 if p.open else 5 if p.hit else -2 if p.cast else 0
    def staff():
        a, z = (sx, sy + (lift if p.cast else 0)), (sx + lean, ty + lift + (10 if p.open else 0))
        for i in range(17):
            x, y = a[0] + (z[0] - a[0]) * i / 16, a[1] + (z[1] - a[1]) * i / 16
            c.part(ell(x, y, 2.5 if i % 2 == 0 else 1.5, 2.4), BONE); 
            if i % 2 == 0: c.dot(x - 3, y, BONE[2]); c.dot(x + 2, y, BONE[1])
        zx, zy = z
        hook = [(zx, zy), (zx - 1, zy - 5), (zx - 6, zy - 8), (zx - 11, zy - 5), (zx - 10, zy + 1), (zx - 6, zy + 1)]
        c.part(tube(hook, 2, 1.2), GOLD)
        wx, wy = zx - 11 + sway * 1.5 + (4 if p.hit else 0), zy + 12
        c.stroke([(zx - 11, zy - 3), (wx, wy - 3)], GOLD[2]); c.part(ell(wx, wy + 1, 4, 4), GOLD); c.stroke([(wx - 3, wy + 1), (wx + 2, wy + 1)], FIRE[1], True); c.dot(wx - 1, wy + 3, FIRE[1], True); c.dot(wx + 1, wy - 1, FIRE[1], True)
    # the robe: a bell of cloth, its hem in ribbons
    hem = 75; w = 23 + (5 if p.open else 0); body = poly((X - 10, top + 14), (X + 11, top + 14), (X + w * .75, 58), (X + w, 70), (X - w, 70), (X - w * .8, 58))
    for i in range(9):
        x = X - w + 3 + i * (2 * w - 5) / 8; c.part(poly((x - 4, 66), (x + 4, 66), (x + 1.5 + sway, hem - (i * 7 % 4)), (x - 1 + sway, hem - (i * 5 % 3))), ROBE, flat=.28 + .2 * (i % 2))
    fold = lambda x, y, v: .62 - .02 * (x - X) + .2 * math.sin((x - X) * (.75 - (y - top) * .005) + sway * .3) - .004 * (y - 45)
    c.part(body, ROBE, flat=.5, tex=fold)
    # open down the front: ribs, and the flame it keeps there
    c.part(poly((X - 6, top + 14), (X + 7, top + 14), (X + 9, 60), (X + 5, 70), (X - 4, 70), (X - 8, 58)), IN, flat=.5)
    ry = top + 19
    c.flame(X + .5, ry + 13, 13 if p.last or p.cast else 9 + p.f % 2, FIRE, free=False)
    for i in range(4): 
        for s in (-1, 1): c.part(tube([(X + .5, ry + i * 4), (X + .5 + s * (6 - i * .4), ry + 1 + i * 4), (X + .5 + s * (5 - i), ry + 4 + i * 4)], 1.1, .7, 4), BONE)
    c.part(cap(X + .5, ry - 2, X + .5, ry + 9, 1.1), BONE)
    for i in range(4): c.part(ell(X + .5, ry + 19 + i * 3, 1.8, 1.5), BONE)
    for s in (-1, 1):   # the stole
        c.part(poly((X + s * 8 - 2, top + 13), (X + s * 8 + 3, top + 13), (X + s * 12 + 2 + sway * .4, 64), (X + s * 12 - 3 + sway * .4, 64)), STOLE, flat=.6 if s < 0 else .4)
        for y in (top + 22, 56): c.rows(X + s * (9 if y < 50 else 11) - 1, y, [' g', 'gg', 'g '], {'g': GOLD[3]})
        c.stroke([(X + s * 12 - 3 + sway * .4, 64), (X + s * 12 + 1 + sway * .4, 64)], GOLD[3])
    staff()
    # shoulders, sleeves, hands of bone
    for s in (-1, 1):
        x0, y0 = X + s * 11, top + 17
        if s > 0: hx_, hy_ = sx + (lean * .45), (sy + ty) / 2 - 2 + lift + (4 if p.open else 0)
        elif p.cast: hx_, hy_ = X - 27, top + 2
        elif p.hit: hx_, hy_ = X - 23, top + 33
        else: hx_, hy_ = X - 20, top + 34 + (3 if p.open else 0) + p.s
        mx, my = (x0 + hx_) / 2 + s * 3, (y0 + hy_) / 2 + 4
        c.part(tube([(x0, y0), (mx, my), (hx_ - s * 2, hy_)], 5.5, 5, 4), ROBE, tex=lambda x, y, v: v - .15 * ((x + y) % 5 == 0))
        for k in range(3): c.part(poly((hx_ - s * 3 - 4 + k * 3, hy_ + 2), (hx_ - s * 3 - 1 + k * 3, hy_ + 2), (hx_ - s * 3 - 3 + k * 3, hy_ + 9 - k * 2)), ROBE, flat=.35)
        c.part(ell(hx_ + s, hy_, 2.6, 2.4), BONE)
        for k in range(3): c.stroke([(hx_ + s + (k - 1) * 2, hy_ + (1 if s > 0 or not p.cast else -1)), (hx_ + s * 2 + (k - 1) * 2, hy_ + (3 if s > 0 or not p.cast else -5))], BONE[3])
        c.part(ell(x0, y0 - 2, 8, 5, s * .35), ROBE, lift=.08); c.stroke([(x0 - 6, y0 + 1 + (s < 0)), (x0 + 5, y0 + 1 + (s > 0))], GOLD[2])
        for k, h in ((-1, 5), (0, 8), (1, 4)):   # candles burned into its shoulders
            cx, cy = x0 + k * 4 + s * 1, y0 - 5 + abs(k); c.part(poly((cx - 1.5, cy - h), (cx + 1.5, cy - h), (cx + 1.5, cy + 2), (cx - 1.5, cy + 2)), WAX, flat=.6); c.dot(cx - 2, cy + 1, WAX[1])
            c.flame(cx, cy - h, 7 if (k + p.f) % 2 else 9, FIRE)
    # the head
    hy = top + 7; hx0 = X + 3 + (3 if p.hit or p.open else 0)
    if p.last:
        for i in range(11):   # a halo of finger bones
            a = math.pi * (.98 + i * .104)
            c.part(cap(hx0 + math.cos(a) * 11, hy - 1 + math.sin(a) * 11, hx0 + math.cos(a) * (17 + i % 2 * 2), hy - 1 + math.sin(a) * (17 + i % 2 * 2), 1.2, .8), BONE)
        c.part(ell(X, top + 13, 10, 4), ROBE, lift=.1)
    else:
        c.part([ell(hx0 - 1, hy - 1, 11.5, 12), cap(hx0 - 3, hy - 10, hx0 - 9, hy - 14, 3.6, 1)], ROBE, tex=lambda x, y, v: v - .12 * ((x - y) % 7 == 0)); c.part(ell(hx0 + 1, hy + 1, 8.6, 9.6), IN, flat=.2)
        for i in range(12): a = math.pi * (.9 + i * .1); c.dot(hx0 + 1 + math.cos(a) * 9.2, hy + 1 + math.sin(a) * 10.2, GOLD[3] if i % 3 else GOLD[4])
    jaw = 3 if p.cast or p.hit or p.open else 0
    c.part(poly((hx0 - 3, hy + 5 + jaw), (hx0 + 6, hy + 5 + jaw), (hx0 + 4, hy + 10 + jaw), (hx0 - 1, hy + 10 + jaw)), BONE, flat=.45)
    c.part([ell(hx0 + 1, hy, 7, 7), cap(hx0 - 1, hy + 4, hx0 + 4, hy + 4, 3.4)], BONE, lift=.08)
    for s in (-1, 1):
        ex = hx0 + 2 + s * 3; c.part(ell(ex, hy + 1, 2.3, 2.5), IN, flat=0, edge=False)
        if not p.open: c.dot(ex - .5, hy + 1, FIRE[2], True); c.dot(ex - .5, hy, FIRE[1], True); c.dot(ex + .5, hy + 1, FIRE[1], True)
    c.dot(hx0 + 1, hy + 4, IN[1]); c.dot(hx0 + 2, hy + 4, IN[1]); c.dot(hx0 + 2, hy + 3, IN[1])
    for i in range(4): c.dot(hx0 - 2 + i * 2, hy + 7, IN[1])
    c.stroke([(hx0 - 4, hy - 5), (hx0 - 2, hy - 3), (hx0 - 3, hy - 1)], BONE[1])
