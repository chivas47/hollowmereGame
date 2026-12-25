# The Rootgnawer: earth and roots. A borer as big as a cart, bark for a shell, roots and fungus grown into it, two
# picks for jaws, and amber sap for blood. In its last stage the shell has split down to the sap.
import math
from .paint import *
LINE = '#1c100a'
BARK = ramp('#1e100c', '#3a2018', '#553122', '#74482e', '#96643e', '#bd8a56')
PLATE = ramp('#160c0e', '#2e1a1c', '#482a28', '#663e34', '#8a5a44', '#b08058')
LEG = ramp('#1a0f0a', '#4a2e22', '#72492f', '#a06c42', '#c8925c')
JAW = ramp('#3b2a18', '#7a5c36', '#b08f58', '#dcc38a', '#f8ecc4')
ROOT = ramp('#33200f', '#6b4a28', '#94703e', '#bd9a5c')
CAP = ramp('#5a1e18', '#a03c28', '#d0643a', '#f09a5a')
SAP = ramp('#9a4a10', '#e88a1c', '#ffc04a', '#fff0a8')

def draw(c, p):
    rear = 9 if p.cast else -2 if p.hit else 0; low = 5 if p.open else p.bob; X, Y = 45, 56 + low
    bite = 7 if p.cast else 0 if p.hit else 3 + (p.f % 2) * 1.5 if p.walk else 4
    def leg(x, i, far):
        k = p.s if i % 2 else -p.s; d = k * 4 if p.step else 0; up = max(0, p.c if i % 2 else -p.c) * 3
        y = 75 - (3 if far else 0) - up; kx, ky = x + (i - 1) * 8 + d * .5, Y + 3
        if p.open: kx, ky, y = x + (i - 1) * 11, Y + 6, 73 + i % 2
        c.part([cap(x, Y + 8, kx, ky, 3, 2.6), cap(kx, ky, x + (i - 1) * 11 + d, y, 2.6, .8)], LEG, lift=-.2 if far else 0)
    for i in range(3): leg(28 + i * 13, i, True)
    # the soft underside, ringed like a grub's
    c.part([ell(X - 1, Y + 6, 30, 9)], ramp('#4a3424', '#9a7a50', '#c8a878', '#e6cfa0', '#f8ecc8'), tex=lambda x, y, v: v - .3 * (x % 6 == 0))
    # the shell: three plates of bark, each over the next, hanging clear of the belly
    H0 = Y - 4 - rear * .3
    grain = lambda x, y, v: v - .22 * ((x * 2 + int(3 * math.sin(y * .5 + x * .13))) % 9 == 0) + .12 * (noise(x // 2, y) > .86)
    rim = lambda x, y: y < H0 + 7 + 3 * math.sin(x * .9) - ((x - 34) / 13) ** 2
    for x, h, r in ((17, 15, 14), (27, 22, 17), (40, 26, 19)):
        c.part(ell(x, H0 + 5, r, h), BARK, tex=lambda a, b, v: grain(a, b, v) + (.16 if b > H0 + 4 + 3 * math.sin(a * .9) - ((a - 34) / 13) ** 2 else 0), keep=rim)
    for a in ((24, H0 - 14), (35, H0 - 18)):
        x, y = a; crack = [(x, y), (x + 3, y + 6), (x, y + 11), (x + 4, y + 17), (x + 2, y + 22)]
        if p.last: c.part([cap(*crack[i], *crack[i + 1], (1.4, 4, 4.4, 3)[i], (4, 4.4, 3, 1)[i]) for i in range(4)], SAP, glow=True, keep=rim)
        else: c.stroke(crack, SAP[1], True)
    # moss on its back
    for x, y, l in ((10, -3, 6), (19, -13, 9), (28, -19, 7), (37, -20, 9), (46, -15, 6)):
        for k in range(4): c.part(tube([(x + k * 2 - 3, H0 + y + abs(k - 1.5)), (x + k * 2 - 4, H0 + y + l * (.6 + .5 * noise(x, k)))], 2.4, .6, 3), ramp('#24381a', '#3c5c24', '#5c8432', '#86b048', '#b4d468'), lift=.08)
    # roots grown over it, and out of it
    for q in ([(8, H0 + 4), (15, H0 - 6), (30, H0 - 17), (41, H0 - 16)], [(12, H0 + 5), (26, H0 + 1), (40, H0 - 4), (50, H0 + 6)]):
        c.part(tube(q, 2.4, 1.1), ROOT)
    sway = p.s * 2
    for x, y, tx, ty in ((20, H0 - 11, 13 + sway, H0 - 27), (31, H0 - 16, 33 + sway, H0 - 34), (9, H0, 3 + sway, H0 - 12)):
        c.part(tube([(x, y), ((x + tx) / 2 - 3, (y + ty) / 2), (tx, ty)], 2, .7), ROOT)
        c.part(tube([((x + tx) / 2 - 2, (y + ty) / 2), (tx + 5, ty + 5)], 1.1, .5), ROOT)
    for x, y, r in ((40, H0 - 20, 5.5), (47, H0 - 17, 3.6), (14, H0 - 6, 4)):   # shelf fungus
        c.part(cap(x, y, x, y + 4, 1.4), ramp('#8a7050', '#d8c49a', '#f4e6c0')); c.part(poly((x - r, y), (x - r * .7, y - r * .7), (x, y - r), (x + r * .7, y - r * .7), (x + r, y)), CAP, flat=.6, tex=lambda a, b, v: v + (.4 if noise(a, b, 3) > .78 else 0) - .12 * (b % 2))
    # the plate behind its head, and the head
    hx_, hy = 60 + (3 if p.hit else 0), Y - 3 - rear + (6 if p.open else 0)
    c.part(ell(54, H0 + 3 - rear * .4, 11, 17, -.15), PLATE, tex=grain)
    for i in range(4): c.part(poly((46 + i * 4, H0 - 13 + i * i * .9 - rear * .4), (50 + i * 4, H0 - 21 + i * 2.5 + i * i - rear * .4), (51 + i * 4, H0 - 11 + i * i * 1.3 - rear * .4)), JAW, flat=.55)
    c.part(ell(hx_ + 2, hy, 12, 10), PLATE, lift=.12, tex=grain)
    c.part([ell(hx_ + 7, hy - 6, 6, 3, .4)], BARK)   # its brow
    # jaws: two picks, the far one first
    for s, t in ((-1, -.25), (1, 0)):
        o = bite * s; bx, by = hx_ + 11, hy + 3 + s * 2
        c.part(tube([(bx, by), (bx + 9, by + 5 * s + o * 1.4 - 1), (bx + 17, by + 6 * s + o * 1.1), (bx + 21, by + 2.5 * s + o * .5)], 3.8, .7), JAW, lift=t)
        if not p.hit: c.part(poly((bx + 7, by + 3 * s + o), (bx + 11, by + 4 * s + o), (bx + 11, by + o * .6 + s)), JAW, flat=.7 + t)   # a tooth on the inside
    for k in (0, 1): c.part(tube([(hx_ + 6 + k * 3, hy - 7), (hx_ + 13 + k * 4, hy - 17 + k * 3), (hx_ + 22 + k * 3, hy - 17 + k * 5 + p.s * 2)], 1, .5), LEG, lift=.3)
    for x, y in ((hx_ + 6, hy - 2), (hx_ + 10, hy - 1), (hx_ + 4, hy + 2)):
        if p.open: c.stroke([(x, y), (x + 2, y)], SAP[0])
        else: c.part(ell(x + 1, y + 1, 1.9, 1.9), SAP[1:], glow=True); c.dot(x, y, SAP[3], True)
    for i in range(3): leg(25 + i * 14, i + 1, False)
