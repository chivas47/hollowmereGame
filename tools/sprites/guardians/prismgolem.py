# The Prism Golem: light given weight. No flesh and no joints: cut crystals of every colour that hang together round a
# bright heart, held by its light alone. In its last stage it has cracked apart, and the light pours out between.
import math
from .paint import *
LINE = '#1a1038'
def hue(*t): return ramp(*t)
VIO = hue('#2a1a5c', '#4a34a0', '#7a5cd8', '#ab92f4', '#dccbff', '#ffffff')
ROSE = hue('#5a1a56', '#a0388e', '#d868b8', '#f6a2d6', '#ffd8f0', '#ffffff')
CYAN = hue('#12405e', '#1f7a9c', '#3cb6cc', '#84e4e8', '#d0fffa', '#ffffff')
GOLD = hue('#5e3c14', '#a87428', '#e0b04a', '#fadc86', '#fff6cc', '#ffffff')
LIT = ramp('#b890ff', '#f0d0ff', '#ffffff')

def gem(c, pts, core, R, tones):   # a cut stone: facets fanned round a point, each as light as the way it faces
    n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]; mx, my = (a[0] + b[0]) / 2 - core[0], (a[1] + b[1]) / 2 - core[1]; L = math.hypot(mx, my) or 1
        c.part(poly(a, b, core), R, flat=tones(i, max(0, min(.95, .5 - .42 * (mx / L * .55 + my / L * .83)))), edge=False)
    for i in range(n): c.stroke([pts[i], core], R[min(5, 4 if pts[i][1] < core[1] else 2)])
    top = min(range(n), key=lambda i: pts[i][0] + pts[i][1] * 1.4); c.stroke([pts[top], pts[(top + 1) % n]], '#ffffff'); 
    seen = [k for k in c.px]

def draw(c, p):
    X = 48; a = 4 if p.last else 0; b = p.bob; d = 10 if p.open else -3 if p.cast else b; tone = lambda i, v: v
    def at(dx, dy, pts, k=1): return [(X + dx + x * k, dy + y * k) for x, y in pts]
    def lined(pts, core, R): 
        c.part(poly(*pts), [R[0]], edge=False); gem(c, pts, core, R, tone)
        for i in range(len(pts)): 
            q, r_ = pts[i], pts[(i + 1) % len(pts)]
        c.stroke(pts + [pts[0]], R[0])
    # the light in it, seen between the stones
    cy = 41 + d
    c.part([ell(X, cy, 12 + a, 15 + a)], LIT, flat=.5, glow=True, edge=False, tex=lambda x, y, v: 1 - ((x - X) ** 2 + (y - cy) ** 2) ** .5 / (17 + a), free=False)
    # legs: blocks
    for s in (-1, 1):
        up = max(0, p.s * s) * 5 if p.walk else 0; fx = X + s * (11 + a * .6 + (4 if p.open else 0)); fy = 76 - up
        lined([(fx - 5, fy - 22 + d * .4), (fx + 4, fy - 23 + d * .4), (fx + 6, fy - 13), (fx - 6, fy - 12)], (fx - 1, fy - 17), VIO if s < 0 else CYAN)
        lined([(fx - 7, fy - 11), (fx + 6, fy - 11), (fx + 9, fy - 1), (fx - 9, fy - 1)], (fx + 1, fy - 7), CYAN if s < 0 else VIO)
    # hips
    lined([(X - 9, cy + 13 + a * .5), (X + 9, cy + 13 + a * .5), (X + 5, cy + 21), (X, cy + 24), (X - 5, cy + 21)], (X, cy + 16), ROSE)
    # the shards at its back
    for dx, y, h, w, R in ((-21, -8, 24, 4, CYAN), (21, -8, 22, 4, GOLD), (-11, -17, 19, 4, ROSE), (12, -17, 21, 4, VIO)):
        x = X + dx * (1 + a * .03); yy = cy + y - a * .8 + (p.f % 2) * (1 if dx < 0 else -1); lean = dx * .28
        lined([(x - w, yy + 4), (x - w + lean * .7, yy - h * .6), (x + lean, yy - h), (x + w + lean * .7, yy - h * .55), (x + w, yy + 4)], (x + lean * .5 - 1, yy - h * .3), R)
    # the chest: two halves round the heart
    for s in (-1, 1):
        o = X + s * (a * .8 + .6); R = VIO if s < 0 else ROSE
        lined([(o, cy - 15), (o + s * 17, cy - 13), (o + s * 19, cy - 2), (o + s * 10, cy + 12), (o, cy + 14), (o + s * 5, cy + 5), (o + s * 6, cy - 1), (o + s * 4, cy - 7)], (o + s * 11, cy - 4), R)
    hr = 6 + (3 if p.cast or p.last else 0) - (3 if p.open else 0)
    c.part(poly((X, cy - hr - 3), (X + hr, cy - 1), (X, cy + hr + 1), (X - hr, cy - 1)), LIT, flat=.6, glow=True, tex=lambda x, y, v: 1.2 - (abs(x - X + .5) + abs(y - cy + 1)) / hr)
    if p.cast or p.hit:
        for k in range(8): 
            g = k * math.pi / 4; r0 = hr + 3; r1 = r0 + (7 if p.hit else 4); c.stroke([(X + math.cos(g) * r0, cy + math.sin(g) * r0), (X + math.cos(g) * r1, cy + math.sin(g) * r1)], LIT[2], True)
    # arms: a stone at the shoulder, a fist hanging in the air below it
    for s in (-1, 1):
        R, Q = (GOLD, ROSE) if s < 0 else (CYAN, GOLD); sx, sy = X + s * (25 + a), cy - 10 - a * .5
        lined([(sx - 8, sy - 3), (sx - 2, sy - 10), (sx + 6, sy - 7), (sx + 9, sy + 2), (sx + 2, sy + 8), (sx - 7, sy + 6)], (sx - 1, sy - 2), R)
        if p.cast: fx, fy = X + s * 30, cy - 28
        elif p.hit: fx, fy = X + s * 21, cy + 9
        elif p.open: fx, fy = X + s * 35, 69
        else: fx, fy = X + s * (31 + a), cy + 13 - p.s * s * 3
        c.stroke([(sx + s * 2, sy + (8 if fy > sy else -8)), (fx, fy + (-9 if fy > sy else 9))], LIT[0], True, free=True)
        lined([(fx - 8, fy - 5), (fx, fy - 10), (fx + 7, fy - 6), (fx + 8, fy + 4), (fx + 2, fy + 9), (fx - 6, fy + 7)], (fx - 1, fy - 1), Q)
        if p.last: c.stroke([(fx - 3, fy - 7), (fx, fy - 2), (fx - 2, fy + 2), (fx + 1, fy + 7)], LIT[2], True)
    # the head: one long stone, a slit of light for its eyes
    hy = cy - 24 - a + (3 if p.open else 0); hx_ = X + (4 if p.hit else 0)
    lined([(hx_ - 8, hy - 1), (hx_ - 5, hy - 9), (hx_ + 1, hy - 15), (hx_ + 7, hy - 8), (hx_ + 8, hy), (hx_ + 4, hy + 8), (hx_ - 4, hy + 8)], (hx_ + 1, hy - 4), CYAN)
    if p.open: c.stroke([(hx_ - 4, hy + 2), (hx_ + 5, hy + 2)], CYAN[0])
    else: c.part(poly((hx_ - 6, hy), (hx_, hy + 2), (hx_ + 7, hy), (hx_ + 5, hy + 4), (hx_, hy + 5), (hx_ - 4, hy + 4)), [LINE and hx(LINE)] * 2, flat=.5, edge=False); c.stroke([(hx_ - 4, hy + 2), (hx_ - 1, hy + 3)], LIT[2], True); c.stroke([(hx_ + 2, hy + 3), (hx_ + 5, hy + 2)], LIT[2], True)
    if p.last:
        for q in ([(X - 15, cy - 12), (X - 12, cy - 5), (X - 14, cy + 1)], [(X + 17, cy - 11), (X + 13, cy - 4), (X + 15, cy + 2), (X + 11, cy + 8)], [(hx_ - 3, hy - 8), (hx_, hy - 4), (hx_ - 1, hy)]): c.stroke(q, LIT[2], True)
    for x, y in ((X - 19, cy - 22), (X + 34, cy - 20), (X + 7, hy - 9)): c.stroke([(x - 1, y), (x + 1, y)], '#ffffff'); c.stroke([(x, y - 1), (x, y + 1)], '#ffffff')
