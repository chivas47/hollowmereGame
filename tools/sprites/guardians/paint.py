# The brush the guardians are drafted with (tools/sprites/guardian_draft.py): solid shapes lit from the upper left in a
# few flat tones, each part lined where it lies over another, and the whole outlined. Plain Python and Pillow.
#
# A frame is W x H px, one game pixel each, the feet at FEET. Parts are painted back to front. A ramp is a part's tones,
# darkest (its line) to lightest. Glow is what gives light: kept on a layer of its own, a dimmer copy under it, so the
# game can make it breathe and brighten (render/guardianArt.js).
import math

W, H, FEET = 96, 80, (48, 76)
LIGHT = (-0.48, -0.66, 0.58)

def hx(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def ramp(*tones): return [hx(t) for t in tones]
def mix(a, b, k): return tuple(round(u + (v - u) * k) for u, v in zip(a, b))
def noise(x, y, s=0):   # 0 to 1, the same every run
    n = (x * 374761393 + y * 668265263 + s * 1442695041) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535

# ---- shapes: (box, height): height(x, y) is how far the surface stands off the page, None outside ----
def ell(cx, cy, rx, ry, rot=0, deep=1):
    c, s, m, R = math.cos(rot), math.sin(rot), min(rx, ry) * deep, max(rx, ry)
    def at(x, y):
        dx, dy = x - cx, y - cy; u, v = (dx * c + dy * s) / rx, (dy * c - dx * s) / ry; d = u * u + v * v
        return math.sqrt(1 - d) * m if d <= 1 else None
    return (cx - R, cy - R, cx + R, cy + R), at
def cap(x0, y0, x1, y1, r0, r1=None):   # a limb, r0 thick at one end and r1 at the other
    r1 = r0 if r1 is None else r1; vx, vy = x1 - x0, y1 - y0; L = vx * vx + vy * vy or 1; R = max(r0, r1)
    def at(x, y):
        k = max(0, min(1, ((x - x0) * vx + (y - y0) * vy) / L)); r = r0 + (r1 - r0) * k
        d = (x - x0 - vx * k) ** 2 + (y - y0 - vy * k) ** 2
        return math.sqrt(r * r - d) if d <= r * r else None
    return (min(x0, x1) - R, min(y0, y1) - R, max(x0, x1) + R, max(y0, y1) + R), at
def curve(pts, n=6):   # a smooth line through the points
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [tuple(pts[-1])]
def tube(pts, r0, r1, n=6, swell=0):   # a tapering bent limb
    P = curve(pts, n); m = len(P) - 1; r = lambda i: r0 + (r1 - r0) * i / m + swell * math.sin(math.pi * i / m)
    return [cap(*P[i], *P[i + 1], max(0.5, r(i)), max(0.5, r(i + 1))) for i in range(m)]
def poly(*pts):   # flat: a facet, a plate, cloth
    def at(x, y):
        inside = False; j = len(pts) - 1
        for i in range(len(pts)):
            (xi, yi), (xj, yj) = pts[i], pts[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: inside = not inside
            j = i
        return 0 if inside else None
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return (min(xs), min(ys), max(xs), max(ys)), at

class Canvas:
    def __init__(self, line): self.px, self.lit, self.line, self.free = {}, {}, hx(line), set()
    def dot(self, x, y, c, glow=False, free=False):
        x, y = int(math.floor(x)), int(math.floor(y))
        if not (0 <= x < W and 0 <= y < H): return
        c = hx(c) if isinstance(c, str) else c; k = (x, y)
        self.free.discard(k); self.lit.pop(k, None)
        if free and k not in self.px: self.free.add(k)
        self.px[k] = mix(c, self.line, 0.35) if glow else c
        if glow: self.lit[k] = c
    # shapes as one surface. flat: the tone (0 to 1) of a facet, unlit; tex(x, y, v): changes the light; glow: it gives
    # light; edge: lined where it lies over what is there; only: painted on these pixels alone (a stripe, a stain); keep(x, y): cut.
    def part(self, shapes, tones, flat=None, tex=None, glow=False, edge=True, only=None, free=False, lift=0, keep=None):
        shapes = [shapes] if isinstance(shapes, tuple) else shapes
        hs = {}
        for (x0, y0, x1, y1), at in shapes:
            for y in range(max(0, math.floor(y0)), min(H, math.ceil(y1) + 1)):
                for x in range(max(0, math.floor(x0)), min(W, math.ceil(x1) + 1)):
                    h = at(x + .5, y + .5)
                    if h is not None and h > hs.get((x, y), -1): hs[(x, y)] = h
        if only is not None: hs = {k: v for k, v in hs.items() if k in only}
        if keep: hs = {k: v for k, v in hs.items() if keep(*k)}
        n, out = len(tones), {}
        for (x, y), h in hs.items():
            if flat is None:
                gx = hs.get((x + 1, y), h - 1.2) - hs.get((x - 1, y), h - 1.2); gy = hs.get((x, y + 1), h - 1.2) - hs.get((x, y - 1), h - 1.2)
                nx, ny, nz = -gx / 2, -gy / 2, 1; L = math.sqrt(nx * nx + ny * ny + 1)
                v = 0.36 + 0.64 * (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / L
            else: v = flat
            v += lift
            if tex: v = tex(x, y, v)
            i = max(1, min(n - 1, 1 + int(v * (n - 1)))) if n > 1 else 0
            if edge and n > 1 and any((x + a, y + b) not in hs and (x + a, y + b) in self.px for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): i = 0
            out[(x, y)] = tones[i]
        for (x, y), c in out.items(): self.dot(x, y, c, glow, free)
        return set(hs)
    # A line of single pixels through the points.
    def stroke(self, pts, c, glow=False, only=None, free=False):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(1, math.ceil(max(abs(x1 - x0), abs(y1 - y0))))
            for i in range(n + 1):
                x, y = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
                if only is None or (math.floor(x), math.floor(y)) in only: self.dot(x, y, c, glow, free)
    def rows(self, x, y, art, key, glow=''):   # small things by hand: a row of letters a line, key: letter -> colour
        for j, row in enumerate(art):
            for i, ch in enumerate(row):
                if ch in key: self.dot(x + i, y + j, key[ch], ch in glow)
    def flame(self, x, y, h, tones, lean=0, free=True):   # a tongue of fire standing on (x, y)
        for i, k in enumerate((1, 0.68, 0.38)):
            hh, w = h * k, max(0.8, h * 0.3 * k)
            self.part(tube([(x, y - w * .6), (x + lean * .4, y - hh * .5), (x + lean, y - hh)], w, 0.5, 4), [tones[i]], glow=True, edge=False, free=free)
    def done(self):   # the outline, all round what is solid
        edge = {}
        for (x, y) in self.px:
            if (x, y) in self.free: continue
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                k = (x + a, y + b)
                if (k not in self.px or (k in self.free and k not in self.lit)) and 0 <= k[0] < W and 0 <= k[1] < H: edge[k] = self.line
        for k, c in edge.items(): self.px[k] = c; self.lit.pop(k, None)
        return self.px, self.lit

# How a frame stands: f 0 to 3 a step, 4 gathering itself, 5 and 7 striking (its two halves: a charger's gallop), 6 thrown
# open; last: its last stage. s, c: the swing of a step; step: its legs are moving.
class Pose:
    def __init__(self, f, last):
        self.f, self.last, self.walk = f, last, f < 4
        a = f * math.pi / 2 if f < 4 else 0
        self.s, self.c = {5: 1, 7: -1}.get(f, math.sin(a)), math.cos(a) if f < 4 else 0
        self.cast, self.hit, self.open, self.step = f == 4, f in (5, 7), f == 6, f not in (4, 6)
        self.bob = 1 if f in (1, 3) else 0
