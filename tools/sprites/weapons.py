# Builds the weapon art: python3 tools/sprites/weapons.py [preview.png] [weapon,weapon]
# Each weapon is painted once, by a function below, and drawn twice from that painting:
#   assets/sprites/weapons.png: the icons, 32x32, a column per weapon in the order of WEAPONS_SHEET.order
#     (src/data/sprites.js, the keys of src/data/weapons.js WEAPONS), a row per temper tier (data/guild.js WEAPON_TIERS):
#     as forged, Honed, Tempered, Wardsteel. Handle at the bottom left, head at the top right.
#   assets/sprites/weapons-held.png: in the farmer's hand, lying flat and pointing right at its true length beside a
#     person of 24x32, HELD_W x HELD_H with the hand's pixel at HAND, a row per weapon, a column per tier, no outline
#     (src/render/heldArt.js turns it and outlines it after).
#
# A painting is a list of layers, front first. A layer is a function of (a, s): a runs along the weapon from the pommel
# (0) to the point (about 42), s across it, negative on the lit upper-left side, both in icon pixels. It answers None
# (nothing there) or (material, tone), tone 0 dark to 1 light. RAMPS gives each material seven colours whose hue moves
# from cool shadow to warm light. Wear is part of the painting: chips cut into an edge, rust, verdigris,
# scratches, frayed wraps. Better weapons are better kept (CONDITION) and
# tempering cleans the rest: `worn` runs from 1, a wreck, to 0, as good as new.
import json, math, sys
from PIL import Image
from artsrc import save_sheet

RAMPS = {k: v.split() for k, v in {
  'steel':   '1b1f3a 34406a 566a94 8298b8 b0c4d6 dde9ef ffffff',
  'iron':    '1c1a26 35333f 55545f 7b7c84 a3a7a8 cfd0c8 f6f2e4',
  'old':     '1e1c2c 3a3a50 5c6072 868a94 b2b2b0 dad6c8 f8f2e2',
  'silver':  '2a2350 4a4a86 7383bb 9fb6de c8def2 eaf6ff ffffff',
  'hollow':  '0e2a2e 1c4a48 327262 57a084 8cca9e c4ebbc f4ffe0',
  'obsidian':'0e0820 22104a 43207e 7238b0 a85ae0 e88cf0 ffdcff',
  'bone':    '3a2a2c 6a4e44 987a5e c4a67e e2cda0 f5ead0 fffdf2',
  'amber':   '3c1010 74260e ae4a10 dc7c1c f6b03c ffdc78 fff6cc',
  'ward':    '0c0e24 1c2450 34407c 5668a8 8a9cd4 c4d0f6 ffffff',
  'brass':   '3a1a14 6e3a16 a0641e c98c2c e8bc4c ffe48a fffad4',
  'gold':    '4a1a10 8a4212 c4761a eca428 ffd048 fff092 ffffe0',
  'wardgold':'1e1238 3c2668 62449c 8e6ccc bc9cf0 e4d0ff ffffff',
  'rust':    '2e120e 54200f 863414 b4521c d87a2c eda04a f8c878',
  'verd':    '14383c 1f5a54 34826e 58aa8a 88cca6 b8e6c4 e0f8e0',
  'brown':   '24100f 45201a 693422 8f4e2c b4713e d29a60 ecc490',
  'blue':    '10143a 1c2a64 2c4896 3f6cc0 6298dc 98c4f0 d4ecff',
  'red':     '2c0818 560e20 861a26 b43030 d85644 f08c68 ffc8a0',
  'plum':    '1e0c2c 3a184c 5c2a70 844494 ac68b4 d29ad0 f0d0ec',
  'linen':   '3c2c34 66504c 927a68 bca488 dccaa8 f2e6ca fffaea',
  'slate':   '12121e 24243a 3a3c58 565a7a 7a80a0 a6acc4 d6daea',
  'wood':    '2e1418 54281c 7e4426 a86634 ce9048 eabe78 fce6b0',
  'bark':    '1e1418 3a2826 5c4034 805c44 a68058 caa87a ead2a4',
  'stone':   '2a2838 4a4858 6e6c78 94929a bab8b4 dedacc f8f4e4',
  'moss':    '142a1c 26481e 40701e 66982c 94c044 c4e070 ecf8b0',
  'crystal': '141c58 1c3ea0 2874dc 48b0f4 8ce4fc d4fcff ffffff',
  'temper':  '0c3a34 146450 26946c 46c48a 7ce8a4 b8fcc4 f0fff0',
  'rune':    '4a1080 7a20c0 a840f0 cc74ff e4a4ff f6d4ff ffffff',
  'ruby':    '3c0418 7a0a24 c01c30 f04440 ff8060 ffc0a0 ffffff',
  'emerald': '04302c 0a5c3c 189050 38c868 80f090 c8ffc0 ffffff',
}.items()}
def hexc(h): return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
RAMPS = {k: [hexc(c) for c in v] for k, v in RAMPS.items()}
def mix(a, b, k): return tuple(round(x + (y - x) * k) for x, y in zip(a, b))
clamp = lambda v, lo=0.0, hi=1.0: max(lo, min(hi, v))

# ---- Noise: the same speckle every build ----
def cell(i, j, seed=0):
    n = (i * 374761393 + j * 668265263 + seed * 974711) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 0xffff
def noise(x, y, seed=0):
    i, j = math.floor(x), math.floor(y); fx, fy = x - i, y - j
    top = cell(i, j, seed) * (1 - fx) + cell(i + 1, j, seed) * fx
    low = cell(i, j + 1, seed) * (1 - fx) + cell(i + 1, j + 1, seed) * fx
    return top * (1 - fy) + low * fy

# ---- Shapes (layers) ----
def curve(*pts):
    """A smooth line through (a, s) points: s at a."""
    def f(a):
        if a <= pts[0][0]: return pts[0][1]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            if a <= x1:
                k = (a - x0) / (x1 - x0); return y0 + (y1 - y0) * k
        return pts[-1][1]
    return f

def blade(mat, a0, a1, top, bot, edge='both', bevel=1.42, fuller=None, chips=(), glint=22, saw=None):
    """A blade between the lines top and bot. edge: the ground side(s), a bright bevel with a dark line behind it.
    fuller: (half width, from, to). chips: (a, 't' or 'b', depth, half width) bites. saw: (side, pitch, depth, from, to)."""
    def f(a, s):
        if not a0 <= a <= a1: return None
        t, b = top(a), bot(a); near = 0
        for ca, side, depth, w in chips:
            cut = max(0, depth * (1 - abs(a - ca) / w))
            if side == 't': t += cut
            else: b -= cut
            near = max(near, cut)
        if saw and saw[3] <= a <= saw[4]:
            cut = saw[2] * (((a - saw[3]) % saw[1]) / saw[1])
            if saw[0] == 't': t += cut
            else: b -= cut
        if s < t or s > b: return None
        dt, db, mid = s - t, b - s, (t + b) / 2
        tone = 0.56 if s < mid else 0.4
        if fuller and fuller[1] <= a <= fuller[2] and abs(s - mid) < fuller[0]: tone = 0.2 if s < mid + 0.3 else 0.3; m = 'F'
        else: m = mat
        if edge in ('both', 't'):
            if dt < bevel: tone = 0.98
        elif dt < 0.9: tone = 0.74
        if edge in ('both', 'b'):
            if db < bevel: tone = 0.74 if edge == 'both' else 0.97
        elif db < 1.1: tone = 0.2
        g = a + s * 0.8 - glint   # one slanted glint, a broad band and a thin one
        if m == mat and tone < 0.9 and (0 <= g < 2.6 or 3.8 <= g < 4.7): tone += 0.22
        if a - a0 < 1.6: tone -= 0.22   # the guard's shadow
        if near > 0.4 and min(dt, db) < 1: tone = 0.3
        return m, clamp(tone)
    return f

def grip(mat, a0, a1, w, pitch=2.9, slant=0.8, seam=0.9, bend=lambda a: 0):
    """A round grip wrapped in bands."""
    def f(a, s):
        s -= bend(a)
        if not a0 <= a <= a1 or abs(s) > w: return None
        tone = 0.62 - 0.36 * s / w
        return mat, clamp(tone - (0.34 if pitch and (a + s * slant) % pitch < seam else 0))
    return f
def bar(mat, at, thick, up, down, lean=0, flare=0):
    """A crossguard: thick along the weapon, reaching up (s negative) and down, leaning towards the point at its ends."""
    def f(a, s):
        reach = down if s > 0 else up
        if abs(s) > reach: return None
        c = at + lean * abs(s) / max(up, down); w = thick / 2 + flare * abs(s) / max(up, down)
        if abs(a - c) > w: return None
        return mat, clamp(0.62 - 0.26 * s / reach - (0.3 if a - c > w - 0.8 else 0) + (0.2 if abs(s) > reach - 1.2 and s < 0 else 0))
    return f
def ball(mat, at, off, r, long=1.0, facet=False):
    def f(a, s):
        x, y = (a - at) / long, s - off; d = math.hypot(x, y)
        if d > r: return None
        if facet: return mat, 0.98 if y < -r * 0.25 and x > -r * 0.2 and x < r * 0.5 else 0.68 if y < 0 else 0.4 if x < r * 0.3 else 0.22
        lit = 0.56 - 0.42 * y / r
        return mat, 1 if math.hypot(x - r * 0.05, y + r * 0.45) < r * 0.3 else clamp(lit)
    return f
def ring(mat, at, off, r, w):
    def f(a, s):
        d = math.hypot(a - at, s - off)
        return (mat, clamp(0.6 - 0.35 * (s - off) / r)) if abs(d - r) <= w / 2 else None
    return f
def line(mat, pts, w, tone=0.6):
    """A cord, crack or thorn along points; w its width, or (from, to)."""
    w0, w1 = w if isinstance(w, tuple) else (w, w)
    def f(a, s):
        for n, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
            k = clamp(((a - x0) * (x1 - x0) + (s - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2 or 1))
            d = s - y0 - (y1 - y0) * k; along = (n + k) / (len(pts) - 1); wide = (w0 + (w1 - w0) * along) / 2
            if math.hypot(a - x0 - (x1 - x0) * k, d) <= wide: return mat, clamp(tone - 0.24 * d / max(wide, 0.5))
        return None
    return f
def pole(mat, a0, a1, w, bend=lambda a: 0, seed=1):
    """A length of wood with grain and a knot or two."""
    def f(a, s):
        s -= bend(a); r = w(a) if callable(w) else w
        if not a0 <= a <= a1 or abs(s) > r: return None
        grain = noise(a * 0.22, s * 1.5, seed)
        return mat, clamp(0.6 - 0.34 * s / r + (0.22 if grain > 0.66 else -0.2 if grain < 0.3 else 0))
    return f
def poly(mat, pts, shade):
    """A flat facet: a filled polygon of one tone (or a tone by (a, s))."""
    def f(a, s):
        inside = False
        for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
            if (y0 > s) != (y1 > s) and a < (x1 - x0) * (s - y0) / (y1 - y0) + x0: inside = not inside
        return (mat, shade(a, s) if callable(shade) else shade) if inside else None
    return f

# ---- Wear: laid over what the layers painted, on metal only unless said ----
def rust(worn, spots, seed, on=None):
    """Rust creeping out from spots (a, s, radius), pitted by noise."""
    def f(a, s, m, tone):
        if not worn or (on and m not in on): return None
        for x, y, r in spots:
            d = math.hypot(a - x, (s - y) * 1.2) / (r * (0.1 + 0.9 * worn))
            if d + noise(a * 0.7, s * 0.7, seed) * 0.9 < 1.05:
                return 'rust', clamp(0.18 + tone * 0.45 + noise(a * 1.1, s * 1.1, seed + 9) * 0.4 - 0.1)
        return None
    return f
def patina(worn, mat, amount, seed, on, to='verd'):
    def f(a, s, m, tone): return (to, clamp(tone * 0.9)) if worn and m in on and noise(a * 0.55, s * 0.55, seed) < amount * worn else None
    return f
def bites(worn, chips):
    """An edge's chips, shallower the better kept it is, none on a weapon as good as new."""
    return [(a, side, depth * min(1, 0.35 + worn), half) for a, side, depth, half in chips] if worn >= 0.2 else []
def scratches(worn, lines, on):
    """Light scuffs: (a, s, length, slope)."""
    def f(a, s, m, tone):
        if worn < 0.2 or m not in on: return None
        for x, y, n, k in lines:
            if 0 <= a - x <= n and abs(s - y - (a - x) * k) < 0.42: return m, clamp(tone + (0.32 if tone < 0.7 else -0.35))
        return None
    return f

# ---- The sixteen weapons: worn, tier -> (layers, wear) ----
IN_HAND = False   # 189: drawing for the hand, about half the icon's size: the saber's curve and the shank's teeth are drawn bigger there, or they vanish
F = lambda v: (lambda a: v)
def oldblade(w, t):   # snapped off short, rust in its bites, one arm of its guard gone, a rag for a grip
    top, bot = curve((13, -3.3), (31, -3.3), (36.4, 2.4)), curve((13, 3.3), (36.4, 3.3))
    return [bar('G', 12, 2.8, 6.4, 3.6, 1.6, 0.3), line('linen', [(7.5, 1.6), (7.4, 4), (9.2, 5.6)], (1.8, 1.1), 0.66), grip('linen', 4.4, 11, 2.1, 3.3, -0.9, 1.0),
            ball('G', 3.2, 0, 2.3), blade('M', 13, 36.4, top, bot, 'both', 1.42, (0.9, 13, 28), bites(w, [(20, 't', 2.4, 1.8), (27.5, 'b', 2.4, 2)]), 22)], \
           [rust(w, [(14, 2, 2.2), (20, -1.8, 1.6), (27.5, 1.8, 2), (35.5, 1.6, 1.9)], 3, 'MFG'), scratches(w, [(16, -1.3, 4, 0.2)], 'M')]
def shortsword(w, t):   # a leaf blade, swelling before the point
    top, bot = curve((13, -2.8), (22, -2.8), (30, -4), (34, -3.6), (39.4, -1), (40.4, 0)), curve((13, 2.8), (22, 2.8), (30, 4), (34, 3.6), (39.4, 1), (40.4, 0))
    return [ball('J', 11.7, 0, 1.7, facet=True), bar('G', 11.8, 2.8, 6.6, 6.6, -1.8, 0.7), grip('blue', 4.8, 10.6, 1.9), ball('G', 3.2, 0, 2.5),
            blade('M', 13, 40.4, top, bot, 'both', 1.42, (0.8, 13, 32), bites(w, [(26, 't', 1.4, 1.2)]), 24)], \
           [rust(w, [(14, 2, 2), (26, -2.8, 1.4)], 8, 'MF'), patina(w, 'G', 0.3, 4, 'G')]
def saber(w, t):   # slim and deeply curved, a knuckle bow
    c = lambda a: (1.35 if IN_HAND else 1) * 3.2 * math.sin(clamp((a - 12) / 29) * math.pi * 0.92) - 2.2 * clamp((a - 30) / 11) ** 2
    top, bot = (lambda a: c(a) - 2.2 * (1 if a < 34 else (41.5 - a) / 7.5)), (lambda a: c(a) + 2.3 * (1 if a < 36 else (41.5 - a) / 5.5))
    return [ball('J', 11.4, 0, 1.4, facet=True), bar('G', 11.2, 2.4, 5, 3.6, 1.2, 0.2), line('G', [(11.5, 3.4), (9.8, 5.2), (6.4, 5.2), (3.8, 3.4), (3, 1)], 1.6, 0.62), grip('linen', 4, 10.2, 1.8, 2.2, 0.5, 0.7), ball('G', 3.2, 0, 2),
            blade('M', 12, 41.4, top, bot, 'b', 1.42, (0.75, 13, 30), bites(w, [(27, 'b', 1.3, 1.1)]), 20)], \
           [rust(w, [(14, 1.4, 2)], 11, 'M'), scratches(w, [(19, 1.2, 5, 0.14), (24, 2, 3, 0.3)], 'M')]
def cutlass(w, t):   # a butcher's weight at the end, clipped point, a bowl of brass round the hand
    top, bot = curve((13, -2.2), (22, -3), (31, -5.2), (35, -4.6), (39.6, -1.2)), curve((13, 2.6), (24, 3.2), (32, 3.6), (37, 2.4), (39.6, -0.8))
    def bowl(a, s):
        d = math.hypot((a - 11.8) / 0.62, s - 1)
        return ('G', clamp(0.95 if (a + s) < 9.2 and (a + s) > 8 else 0.68 - 0.07 * (s + 1))) if d < 6.2 and a < 12.9 and not (a < 9.6 and s < 2.2) else None
    return [bowl, grip('red', 4, 11, 2), ball('G', 3, 0, 2.3), blade('M', 12.8, 39.6, top, bot, 't', 1.42, (0.75, 15, 30), bites(w, [(21, 't', 1.8, 1.4), (28, 't', 1.2, 1)]), 25)], \
           [rust(w, [(15, 2.2, 3), (28, 3, 2.4)], 6, 'MF'), patina(w, 'G', 0.32, 2, 'G'), scratches(w, [(18, -0.4, 5, -0.15), (30, 0.4, 5, -0.3)], 'M')]
def greatsword(w, t):   # as wide as a hand, lugs above the guard, a two-hand grip
    top, bot = curve((14, -2.8), (17, -2.8), (17.4, -5.6), (18.8, -4.2), (36, -4.2), (40.2, -0.8), (40.8, 0)), curve((14, 2.8), (17, 2.8), (17.4, 5.6), (18.8, 4.2), (36, 4.2), (40.2, 0.8), (40.8, 0))
    return [ball('J', 12.8, 0, 1.9, facet=True), bar('G', 12.8, 3, 9, 9, 1.6, 0.4), grip('brown', 4.4, 11.4, 1.9, 2.4), ball('G', 3.2, 0, 2.5),
            blade('M', 14, 40.8, top, bot, 'both', 1.42, (1, 14, 34), bites(w, [(25.5, 't', 2, 1.6), (32, 'b', 2, 1.6)]), 27)], \
           [rust(w, [(17, 3.6, 2.6), (32, 3, 2), (13, 7.6, 2.4), (12.6, -7.8, 1.5)], 12, 'MG'), scratches(w, [(19.6, -1.8, 4, 0)], 'M')]
def duneblade(w, t):   # knapped volcanic glass: big facets, a scalloped edge, bound in gold
    top, bot = (lambda a: curve((13, -3.6), (34, -4.6), (41.6, 0))(a) + 1.3 * abs(math.sin((a - 13) * 0.55))), curve((13, 3), (34, 3.8), (41.6, 0))
    def glass(a, s):
        if not 13 <= a <= 41.6 or s < top(a) or s > bot(a): return None
        cut = (a - 13) % 5.71; k = math.floor((a - 13) / 5.71)   # a facet between two scallops
        if s - top(a) < 1.3: return 'M', 0.97
        if bot(a) - s < 0.9: return 'M', 0.5
        if s < 0.2: return 'M', (0.72 if cut < 2.2 else 0.44) if k % 2 else (0.56 if cut < 2.2 else 0.36)
        return ('F' if s < 1.2 and a < 37 and t >= 2 else 'M'), 0.3 if cut > 3.4 else 0.14
    return [ball('J', 11.6, 0, 1.8, facet=True), bar('G', 11.6, 3, 5.6, 5.6, 3.6, 0), grip('linen', 4.6, 10.2, 1.9, 2.6, 0.8), ball('J2', 3.2, 0, 1.2), ball('G', 3.2, 0, 2.5), line('G', [(18, -4), (19, 3.6)], 1.5, 0.7), glass], \
           []
def gravewarden(w, t):   # a blade ground from one long bone, a jagged back, a skull below the hand, grave-light in its cracks
    top, bot = curve((13, -3), (33, -3.6), (41.8, 1)), curve((13, 3), (24, 3.6), (35, 3), (41.8, 1.2))
    skull = [ball('K', 2.4, -0.9, 0.8), ball('K', 4.4, -0.9, 0.8), ball('B', 3.4, 0, 3), ]
    return skull + [ball('J', 11.6, 0, 1.6, facet=True), line('B', [(14.6, -8), (11.4, -4.5), (11.4, 4.5), (14.6, 8)], (2.2, 2.2), 0.66), grip('slate', 5.4, 10.4, 1.8, 2.4),
            line('emerald', [(17, 0.6), (20, -0.6), (23, 1), (26, 0)], 0.9, 0.7), line('emerald', [(29, 0.6), (31.4, -0.8), (34, 0.4)], 0.9, 0.7),
            blade('M', 13, 41.8, top, bot, 'b', 1.42, None, bites(w, [(30, 'b', 1.42, 1.3), (20.5, 'b', 1.2, 1)]), 2, ('t', 4.4, 2.6, 15, 33))], \
           [patina(w, 'M', 0.26, 15, 'MB', 'bark')]
def sunbrand(w, t):   # a king's blade of gold, broad past the hand and drawn to a long point, a sun for a guard, light down its middle
    top, bot = curve((13, -2.6), (22, -4.2), (32, -3), (42, 0)), curve((13, 2.6), (22, 4.2), (32, 3), (42, 0))
    rays = [line('G', [(11.6, 0), (11.6 + 5.4 * math.cos(a), 6.6 * math.sin(a))], (2.2, 0.8), 0.8) for a in (math.pi * k / 4 for k in (1.4, 2, 2.6, 5.4, 6, 6.6))]
    return [ball('J', 11.6, 0, 2.4, facet=True), ball('G', 11.6, 0, 3.6)] + rays + [grip('plum', 4.6, 10, 1.8, 2.2), ball('G', 3, 0, 2),
            line('amber', [(16, 0), (37, 0)], 1.1, 0.95), blade('M', 13, 42, top, bot, 'both', 1.3, None, (), 2)], []
def knife(w, t):   # out of a kitchen: a deep belly, a riveted handle
    top, bot = curve((15, -1.8), (29, -2.4), (35.6, 0.6)), curve((15, 3.8), (17, 4.2), (27, 4), (32, 2.8), (35.6, 0.8))
    return [ball('G', 7.6, 0.4, 0.75), ball('G', 11.6, 0.4, 0.75), pole('brown', 4.6, 14.6, 2.3, lambda a: 0.4 + 0.8 * clamp((7 - a) / 3), 4), ball('brown', 5, 1.2, 2.2), bar('G', 14.8, 1.6, 2.2, 3),
            blade('M', 15, 35.6, top, bot, 'b', 1.42, None, bites(w, [(23, 'b', 1.1, 1)]), 24)], \
           [rust(w, [(17, -0.6, 2)], 4, 'M'), scratches(w, [(19, 0.6, 4, 0)], 'M')]
def dirk(w, t):   # a narrow spike with a ring pommel
    top, bot = curve((14, -2.7), (38, -1), (39.6, -0.4)), curve((14, 2.7), (38, 1), (39.6, 0.4))
    return [ring('G', 3.8, 0, 2.1, 1.5), bar('G', 12.8, 2.2, 5, 5, 1.4, 0), ball('G', 14, -5, 1.2), ball('G', 14, 5, 1.2), grip('brown', 5.4, 11.8, 1.7, 2), blade('M', 13.6, 39.6, top, bot, 'both', 1.42, None, [], 40)], \
           [rust(w, [(15.4, 0.6, 2.4), (25, 1, 1.9), (13.6, 5, 2)], 21, 'MG'), scratches(w, [(19, -0.2, 6, 0)], 'M')]
def shank(w, t):   # a file broken and ground: saw teeth along the back, twine round a bone
    top, bot = curve((13, -4), (31.6, -4), (37, 1.4)), curve((13, 3), (31, 3.4), (37, 1.6))
    return [ball('J', 12, 0, 1.1, facet=True), line('linen', [(11.4, 1.8), (13.6, 4.8), (11.6, 7)], (1.3, 0.9), 0.7), grip('plum', 9.8, 13.4, 2.5, 1.5, 0.3, 0.6), pole('B', 4, 10, lambda a: 1.8 + 0.5 * abs(a - 7) / 3, seed=9), ball('B', 3.4, -1.4, 1.9), ball('B', 3.4, 1.4, 1.9),
            blade('M', 13, 37, top, bot, 'b', 1.42, (0.75, 15, 28), bites(w, [(23, 'b', 1.4, 1.2)]), 40, ('t', 5.6, 4.6, 14, 33) if IN_HAND else ('t', 4.4, 2.5, 14, 31.6))], \
           [rust(w, [(15, -1.4, 2.6), (24, -1.6, 1.9)], 17, 'MF')]
def mitefang(w, t):   # the fang itself, ridged and hooked, venom at the point
    cx, cy = 23.5, 5.6
    def fang(a, s):
        x, y = a - cx, s - cy; r = math.hypot(x, y); th = math.degrees(math.atan2(-y, -x)) % 360   # 0 at the grip side, turning over the top
        if th > 212: th -= 360
        if th < -14: return None
        k = clamp((th + 14) / 226); thick = 3.7 * (1 - k ** 1.7) + 0.5; mid = 9.6 - 0.6 * k
        if abs(r - mid) > thick: return None
        o = (r - mid) / thick
        if k > 0.86: return 'moss', clamp(0.6 + 0.4 * o)
        rib = (th % 21) < 4.5 and o > -0.35
        return ('F' if -0.3 < o < 0 and t >= 2 else 'M'), clamp(0.97 if o < -0.62 else 0.3 if o < -0.42 else 0.3 if rib else 0.56 + 0.34 * o)
    return [ball('J', 11.6, 0.2, 1.3, facet=True), line('B', [(13, -4.4), (11, -2), (11, 2.4), (13, 5)], (1.7, 1.7), 0.66), grip('plum', 4.4, 10.6, 2, 2.1, 0), ball('B', 3, 0, 2.2), fang], \
           [scratches(w, [(15, -2.5, 4, -0.6), (25, -4, 4, 0.35)], 'M')]
def club(w, t):   # a root end, split, banded with iron and driven through with nails
    r = curve((10, 1.9), (18, 2.6), (27, 5.4), (33, 5.8), (37, 4.6), (39.4, 2.4))
    spike = lambda a, s, d: line('I', [(a, s), (a + 1.6, s + d * 4)], (2, 0.7), 0.8)
    return [ball('I', 25, -1.4, 1.3), ball('I', 31, 2.6, 1.3), ball('I', 34.4, -2, 1.3), line('K', [(27, 0.8), (31, -0.4), (35, 0.6), (39.6, -0.2)], (0.5, 1.5), 0.1), grip('brown', 4.6, 11.6, 2.2, 2.3), ball('wood', 3.4, 0, 2.5),
            bar('I', 19.4, 2.8, 3.6, 3.6), pole('wood', 10, 39.4, r, seed=6), spike(24, -4, -1), spike(29.6, 5, 1), spike(24.4, 4.4, 1)], \
           [rust(w, [(19.4, 2, 2.2), (25.4, -7.4, 1.6), (31, 8.4, 1.8), (25, -1.4, 0.9)], 5, 'I')]
def mallet(w, t):   # a river stone, cracked and mossy, lashed crosswise to its haft
    def head(a, s):
        x, y = abs(a - 29.4), abs(s)
        if x > 6.6 or y > 8.6 or x / 6.6 + y / 8.6 > 1.72 or (a > 32.6 and s < -5.6): return None
        return 'stone', clamp(0.62 - 0.045 * s - (0.24 if a > 33.8 or s > 6.6 else 0) + (0.26 if s < -7 or a < 23.8 else 0) + (noise(a * 0.5, s * 0.5, 7) - 0.5) * 0.36)
    runes = [line('rune', [(25, -5.6), (27, -4), (26, -2.6)], 0.9, 0.8), line('rune', [(31, 4), (33, 5), (32, 6.6)], 0.9, 0.8)] if t == 3 else []
    return runes + [line('L', [(24, -4), (34, 4)], 1.9, 0.66), line('L', [(24, 4), (34, -4)], 1.9, 0.6), ] + ([line('K', [(25.4, 8.8), (26.6, 6.4), (25.8, 4.4), (27, 3)], (1.3, 0.6), 0.05)] if w >= 0.1 else []) + [head, line('linen', [(7, 2), (6.6, 4.4)], 1.2, 0.6), grip('brown', 4, 11, 2.1, 2.4), pole('wood', 2, 25, 1.9, seed=3)], \
           [patina(w, '', 0.34, 12, ('stone',), 'moss')]
def ashstaff(w, t):   # a crook that grew that way, a charm on a cord
    b = lambda a: 0.7 * math.sin(a * 0.3)
    hook = [(29, b(29)), (32, -2.6), (35.6, -3.6), (38.6, -1), (38, 2.6), (34.8, 4), (32.6, 1.8)]
    return [ball('J', 34.9, 0.6, 1.5, facet=True), line('red', [(30, 1.6), (29.4, 5)], 0.9, 0.6), poly('silver', [(28.4, 4.6), (30.6, 5), (30, 10), (28, 9.4)], lambda a, s: 0.8 if a > 29.2 else 0.5), line('wood', hook, (3.2, 1.8), 0.6),
            grip('L', 24.6, 27.4, 1.9, 1.5, 0.4, 0.6, b), grip('blue', 11, 18.4, 1.8, 2.3, 0.8, 0.9, b), pole('wood', 1.6, 30, lambda a: 1.55, b, 8), ], \
           [patina(w, '', 0.26, 6, ('wood',), 'bark')]
def thornstaff(w, t):   # briar grown round a dead branch, still in leaf, a rose at its head
    b = lambda a: 1.0 * math.sin(a * 0.42)
    vine = [(a, 2.3 * math.sin(a * 0.5 + 1)) for a in range(14, 34, 2)]
    thorns = [line('bark', [(a, b(a) + d * 1.2), (a + 1.4, b(a) + d * 4)], (1.6, 0.6), 0.75) for a, d in ((6, 1), (21, -1), (24.6, 1), (29, -1), (17, 1))]
    leaves = [ball('moss', a, s, 1.45, 1.8) for a, s in ((20, 4), (27, -4.4), (31, 4.8))]
    rose = [ball('red', 36.6, -0.6, 1.3), ring('K2', 36.4, 0, 2.2, 0.8), ball('red', 36.2, 0, 3.9)]
    studs = [ball('I', 13, b(13), 1.1), ball('I', 22, b(22), 1.1)]
    return rose + studs + leaves + [line('moss', vine, 1.3, 0.5)] + [grip('L', 8.4, 12, 2, 1.7, 0.4, 0.7, b)] + thorns + [pole('bark', 1.6, 34, lambda a: 1.6, b, 13)], \
           []
def crystalstaff(w, t):   # a cluster of crystal gripped by roots of silver
    q = lambda pts, tone: poly('C', pts, tone)
    big = [q([(27, 0), (30, -3.4), (36, -2.6), (41.4, 0.2), (36, 0)], 0.86), q([(30, -3.4), (32.6, -4.2), (37, -2.6), (36, -1.6)], 1), q([(27, 0), (36, 0), (41.4, 0.2), (36, 1.6)], 0.56), q([(27, 0), (36, 1.6), (41.4, 0.2), (36.4, 3.2), (30, 3.4)], 0.3)]
    side = [q([(27, -2), (31, -7.6), (32, -4), (30, -2)], 0.7), q([(27, -2), (29, -6), (31, -7.6), (29.6, -3)], 0.95), q([(27, 2), (30, 3), (32.4, 5.6), (31.4, 7.4)], 0.42), q([(27, 2), (28.4, 5), (31.4, 7.4), (30, 4)], 0.22)]
    prongs = [line('G', [(24, -1.4), (27, -4), (30.6, -3.8)], (2, 0.9), 0.72), line('G', [(24, 1.4), (27, 4), (30.6, 3.8)], (2, 0.9), 0.5), line('G', [(24, 0), (29, 0.4)], (2.2, 0.9), 0.66)]
    return prongs + big + side + [bar('G', 23, 2.6, 2.7, 2.7), grip('plum', 10, 17.4, 1.8, 2.2), bar('G', 18.4, 1.4, 2.2, 2.2), ball('G', 2.6, 0, 1.9), pole('bark', 2, 23, 1.5, seed=17)], \
           [patina(w, 'G', 0.3, 3, 'G', 'slate')]

# weapon: its painting, blade metal, guard metal, gem, and in the hand: where the hand is along it, px from hand to point.
LOOK = {
  'oldblade':    (oldblade, 'old', 'iron', None, 7.5, 14), 'shortsword': (shortsword, 'steel', 'brass', 'crystal', 7.5, 17),
  'saber':       (saber, 'silver', 'gold', 'crystal', 7, 18), 'cutlass': (cutlass, 'hollow', 'brass', 'emerald', 7.5, 17),
  'greatsword':  (greatsword, 'steel', 'iron', 'ruby', 9, 24), 'duneblade': (duneblade, 'obsidian', 'gold', 'amber', 7.5, 20),
  'knife':       (knife, 'steel', 'brass', None, 9.5, 12), 'dirk': (dirk, 'iron', 'iron', None, 8.5, 14),
  'shank':       (shank, 'iron', 'iron', 'rune', 7, 13), 'mitefang': (mitefang, 'amber', 'bone', 'emerald', 7.5, 14),
  'club':        (club, None, 'iron', None, 7.5, 18), 'mallet': (mallet, None, 'iron', None, 7.5, 18),
  'ashstaff':    (ashstaff, None, 'iron', 'crystal', 14.5, 21), 'thornstaff': (thornstaff, None, 'iron', None, 10, 22),
  'crystalstaff': (crystalstaff, None, 'silver', 'crystal', 13.5, 22), 'gravewarden': (gravewarden, 'bone', 'bone', 'emerald', 8, 21),
  'sunbrand':    (sunbrand, 'gold', 'gold', 'ruby', 7.5, 21),   # 279
}
ORDER, TIERS, SIZE = list(LOOK), 4, 32
HELD_W, HELD_H, HAND = 40, 19, (13, 9)   # src/data/sprites.js HELD_SHEET
WORN = [1, 0.5, 0.2, 0]   # by tier, of the weapon's own condition below
# How worn each is as forged, by its damage (src/data/weapons.js): 3 or less 1, to 8 0.6, to 11 0.3, to 17 0.12, better none.
CONDITION = dict(oldblade=1, knife=1, dirk=1, shortsword=0.6, ashstaff=0.6, shank=0.6, saber=0.3, cutlass=0.3, club=0.3,
                 mitefang=0.12, thornstaff=0.12, mallet=0.12, gravewarden=0, sunbrand=0, greatsword=0, crystalstaff=0, duneblade=0)
BETTER = {'iron': 'brass', 'brass': 'gold', 'gold': 'gold', 'bone': 'gold', 'silver': 'gold'}

FAT = dict(oldblade=0.8, shortsword=0.78, saber=0.78, cutlass=0.85, duneblade=0.85, gravewarden=0.85, sunbrand=0.85, knife=0.75, dirk=0.62, shank=0.75)   # in the hand, thin blades keep more of their width

def ramps(name, tier):
    """What a painting's shorthand materials are for one weapon at one tier."""
    _, metal, guard, gem, _, _ = LOOK[name]
    g = 'wardgold' if tier == 3 else BETTER[guard] if tier == 2 else guard
    r = dict(RAMPS, G=RAMPS[g], I=RAMPS['iron' if tier < 2 else 'silver' if tier == 2 else 'wardgold'], L=RAMPS['brown' if tier < 2 else 'gold' if tier == 2 else 'wardgold'],
             B=RAMPS['bone'], K=[(18, 10, 16)] * 7, K2=RAMPS['red'][:1] * 3 + RAMPS['red'][1:3] * 2)
    jewel = 'rune' if tier == 3 else gem
    r['J'] = r['C'] = RAMPS[jewel] if jewel else r['G']; r['J2'] = RAMPS['emerald' if tier == 2 else jewel or 'ruby']
    if metal:
        m = RAMPS[metal]
        if tier in (1, 2): m = [mix(c, RAMPS['silver'][min(6, i + 1)], 0.22) for i, c in enumerate(m)]   # polished
        if tier == 3: m = [mix(c, w, 0.62) for c, w in zip(m, RAMPS['ward'])]
        r['M'] = m; r['F'] = RAMPS['temper'] if tier == 2 else RAMPS['rune'] if tier == 3 else m
    if tier == 3: r['emerald'] = RAMPS['rune']
    return r

WEAR = ('rust', 'verd')
def paint(name, tier, place, w, h, n=1, skip=()):
    """{(x, y): (material, tone)}: every pixel takes the material most of it lies on, at its mean tone. place(x, y) -> (a, s)."""
    layers, wear = LOOK[name][0](WORN[tier] * CONDITION[name], tier); out = {}
    for y in range(h):
        for x in range(w):
            seen = {}
            for i in range(n * n):
                a, s = place(x + (i % n + 0.5) / n, y + (i // n + 0.5) / n)
                hit = next((q for q in (f(a, s) for f in layers) if q and q[0] not in skip), None)
                if not hit: continue
                for f in wear: hit = f(a, s, *hit) or hit
                m, tone = hit
                if m == 'F' and tier == 3: m, tone = ('F', 0.85) if a % 4.2 < 2 else ('M', 0.34)   # runes, not a line
                seen.setdefault(m, []).append(tone)
            if sum(map(len, seen.values())) >= n * n * 0.46:
                clean = [k for k in seen if k not in WEAR] or list(seen)   # in the hand a pixel is worn only when most of it is, or rust turns to speckle
                m = next((k for k in seen if k in WEAR and len(seen[k]) >= n * n * 0.75), None) or max(clean, key=lambda k: len(seen[k])); out[(x, y)] = (m, sum(seen[m]) / len(seen[m]))
    return out
def colour(r, hit): return r[hit[0]][min(6, int(clamp(hit[1]) * 6.99))]

def icon(name, tier):
    r2, r = math.sqrt(2), ramps(name, tier)
    px = paint(name, tier, lambda x, y: ((x + SIZE - y) / r2 * 1.03 - 1.7, (x + y - SIZE) / r2), SIZE, SIZE, 1)   # one sample a pixel: along the diagonal every line stays whole
    cut = [q for q in px if min(q) < 1 or max(q) > SIZE - 2]
    if cut: print(f'{name}: {len(cut)} px where the outline has no room', cut[:4])
    out = {q: colour(r, hit) + (255,) for q, hit in px.items()}
    for (x, y), (m, _) in px.items():
        for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
            if q not in px and 0 <= q[0] < SIZE and 0 <= q[1] < SIZE: out.setdefault(q, mix(r[m][0], (12, 6, 14), 0.35) + (255,))
    return out
def held(name, tier):
    global IN_HAND; IN_HAND = True
    try: return held_px(name, tier)
    finally: IN_HAND = False
def held_px(name, tier):
    _, _, _, _, at, reach = LOOK[name]; fat = FAT.get(name, 1)
    tip = {'shortsword': 40.4, 'greatsword': 40.8, 'oldblade': 36.4, 'cutlass': 39.6, 'knife': 35.6, 'dirk': 39.6, 'shank': 37, 'mitefang': 34.5, 'club': 39, 'mallet': 36, 'ashstaff': 39.5, 'thornstaff': 40, 'crystalstaff': 41.4}.get(name, 41.6)
    k, r = (tip - at) / (reach + 0.5), ramps(name, tier)
    px = paint(name, tier, lambda x, y: (at + (x - HAND[0] - 0.5) * k, (y - HAND[1] - 0.5) * k * fat), HELD_W, HELD_H, 5, ('silver', 'red') if name == 'ashstaff' else ())   # its charm would hang upwards when the staff turns over
    return {q: colour(r, hit) + (255,) for q, hit in px.items()}

SIZES = 'src/data/weaponSheet.js'
def sizes(path=SIZES, src='assets/sprites/weapons-held.png'):
    """Writes each weapon's size as drawn in the hand, for its light and its blows."""
    hand = Image.open(src).convert('RGBA')
    def size(n, t):
        a = hand.crop((t * HELD_W, n * HELD_H, (t + 1) * HELD_W, (n + 1) * HELD_H)).getchannel('A')
        return [a.getbbox()[2] - 1 - HAND[0], max(sum(1 for y in range(HELD_H) if a.getpixel((x, y))) for x in range(HAND[0], HELD_W))]
    with open(path, 'w') as f:
        f.write('// Generated by tools/sprites/weapons.py (do not edit by hand): [long, wide] of each weapon as drawn on\n')
        f.write('// assets/sprites/weapons-held.png, a pair per temper tier: px from the hand to\n// its point, and px across at its widest (a guard, a hammer head).\n')
        f.write('export const WEAPON_SIZES = ' + json.dumps({name: [size(n, t) for t in range(TIERS)] for n, name in enumerate(ORDER)}) + ';\n')

def build(preview=None, only=None):
    names = only.split(',') if only else ORDER
    img = Image.new('RGBA', (SIZE * len(names), SIZE * TIERS)); hand = Image.new('RGBA', (HELD_W * TIERS, HELD_H * len(names)))
    for n, name in enumerate(names):
        for t in range(TIERS):
            for (x, y), c in icon(name, t).items(): img.putpixel((n * SIZE + x, t * SIZE + y), c)
            for (x, y), c in held(name, t).items(): hand.putpixel((t * HELD_W + x, n * HELD_H + y), c)
    if not only:
        save_sheet(img, 'assets/sprites/weapons.png'); save_sheet(hand, 'assets/sprites/weapons-held.png'); sizes()
    if preview:
        for im, path, k in ((img, preview, 6), (hand, preview.replace('.png', '-held.png'), 6)):
            bg = Image.new('RGBA', im.size, (74, 56, 42, 255)); bg.alpha_composite(im); bg.resize((im.width * k, im.height * k), Image.NEAREST).save(path)

if __name__ == '__main__': build(*sys.argv[1:3])
