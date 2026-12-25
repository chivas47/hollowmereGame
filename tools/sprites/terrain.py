# Builds assets/sprites/terrain-<season>.png: outdoor ground as Wang 2-corner ("dual grid") tile sets, full colour.
# One 64x80 block per terrain (grass, path, sand, quarry, water), 16px tiles. Rows 0-3: the 16 corner tiles, tile
# index = NW*1 + NE*2 + SW*4 + SE*8 (1 where that corner is the terrain), at column index % 4, row index // 4.
# Row 4: four more full tiles (variants of index 15). Grass is the base: only its full tiles are used.
# Colours come from PAL in src/data/seasons.js. Usage: python3 tools/sprites/terrain.py assets/sprites
import re, sys, random
from PIL import Image
from artsrc import save_sheet
S = 16
OUT = sys.argv[1]
src = open('src/data/seasons.js').read()
def pal(season):
    body = re.search(season + r": \{(.*?)\},\n", src).group(1)
    d = dict(re.findall(r"(\w+): '(#[0-9a-f]{6})'", body))
    d['snow'] = 'snow: true' in body
    return d
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (255,)

# Terrain colours per season: base, then texture marks as (colour, count, w, h), then the edge colour.
def colours(p):
    sand, quarry = ('#e6e2d6', '#c9cdd0') if p['snow'] else ('#e3cf9a', '#9a9286')
    return {
        'grass': (p['g'], [(p['gl'], 4, 1, 2), (p['gd'], 4, 1, 2)], None),
        'path': (p['path'], [(p['pathd'], 4, 2, 1)], p['pathd']),
        'sand': (sand, [('#cdb77f', 3, 1, 1), ('#f0e2b8', 3, 1, 1)], '#cdb77f'),
        'quarry': (quarry, [('#857d72', 3, 2, 1), ('#b3ab9e', 3, 2, 1)], '#857d72'),
        'water': (p['water'], [(p['ripple'], 2, 4, 1)], p['ripple']),
    }

def mix(c, k):
    """k under 1 darkens, over 1 lightens toward white."""
    return tuple(max(0, min(255, round(v + (255 - v) * (k - 1) if k >= 1 else v * k))) for v in c[:3]) + (255,)

# v204: each ground has its own texture. Everything stays inside the tile, so tiles join at any offset.
def ground(name, base, p, seed):
    R = random.Random(seed)
    b = hexc(base)
    t = [[b] * S for _ in range(S)]
    def put(x, y, c):
        if 0 <= x < S and 0 <= y < S: t[y][x] = c
    # A soft patch of lighter and of darker ground in every tile, so wide areas are not flat.
    for k in (1.06, 0.93):
        cx, cy, rad = R.randrange(2, 14), R.randrange(2, 14), R.uniform(2.5, 4.5)
        for y in range(S):
            for x in range(S):
                d = (x - cx) ** 2 + (y - cy) ** 2
                if d <= rad * rad and ((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) % 7 < (6 if d < rad * rad * 0.5 else 3): t[y][x] = mix(b, k)
    if name == 'grass':
        gl, gd = hexc(p['gl']), hexc(p['gd'])
        for _ in range(5):   # tufts: two or three blades, lit tips over a dark root
            x, y = R.randrange(1, 14), R.randrange(2, 15)
            put(x, y, gd); put(x, y - 1, gl); put(x + 1, y, gd); put(x + 2, y - 1, gl); put(x + 2, y, gd)
            if R.random() < 0.5: put(x + 1, y - 2, gl)
        for _ in range(4): put(R.randrange(S), R.randrange(S), gd)
        for _ in range(2): put(R.randrange(S), R.randrange(S), mix(gl, 1.15))
    elif name == 'path':
        d, l = hexc(p['pathd']), mix(b, 1.18)
        for _ in range(3):   # pebbles: a lit top over a shadow
            x, y = R.randrange(1, 14), R.randrange(1, 14)
            put(x, y, l); put(x + 1, y, l); put(x, y + 1, d); put(x + 1, y + 1, d)
        for _ in range(5): put(R.randrange(S), R.randrange(S), d)
        x, y = R.randrange(2, 10), R.randrange(3, 13)   # a rut
        for i in range(R.randrange(3, 6)): put(x + i, y + (i // 3), mix(b, 0.88))
    elif name == 'sand':
        hi, lo = mix(b, 1.12), mix(b, 0.86)
        for _ in range(3):   # ripples: a lit crest over a shaded trough, gently curved
            x, y, n = R.randrange(0, 9), R.randrange(2, 14), R.randrange(4, 7)
            for i in range(n):
                dy = 1 if 0 < i < n - 1 else 0
                put(x + i, y - dy, hi); put(x + i, y - dy + 1, lo)
        for _ in range(3): put(R.randrange(S), R.randrange(S), lo)
        for _ in range(2): put(R.randrange(S), R.randrange(S), mix(b, 1.2))
    elif name == 'quarry':
        dk, lt = mix(b, 0.78), mix(b, 1.14)
        x, y = R.randrange(1, 8), R.randrange(2, 13)   # a crack that wanders
        for i in range(R.randrange(5, 9)):
            put(x, y, dk); x += 1
            if R.random() < 0.4: y += R.choice((-1, 1))
        for _ in range(3):   # loose chips
            x, y = R.randrange(1, 14), R.randrange(1, 14)
            put(x, y, lt); put(x + 1, y, lt); put(x, y + 1, dk); put(x + 1, y + 1, dk)
    elif name == 'water':
        rp, deep = hexc(p['ripple']), mix(b, 0.9)
        y = (seed * 5) % 12 + 2   # one long slow swell per tile
        for x in range(R.randrange(0, 6), R.randrange(9, 16)): t[y][x] = deep
        for _ in range(2):   # a wave: a short lit arc with a brighter cap
            x, y = R.randrange(1, 11), R.randrange(2, 14)
            put(x, y, rp); put(x + 1, y - 1, mix(rp, 1.2)); put(x + 2, y - 1, mix(rp, 1.2)); put(x + 3, y, rp)
        put(R.randrange(S), R.randrange(S), mix(rp, 1.3))
    return t

def region(index):
    """The terrain's shape in a corner tile: its quadrants, corners rounded (radius 3) by an open and a close."""
    bits = {(0, 0): index & 1, (1, 0): index & 2, (0, 1): index & 4, (1, 1): index & 8}
    P = 4   # pad by repeating the quadrants outwards, so the rounding sees past the tile's edge
    m = {(x, y): bool(bits[(int(min(max(x, 0), S - 1) >= 8), int(min(max(y, 0), S - 1) >= 8))]) for x in range(-P, S + P) for y in range(-P, S + P)}
    disk = [(i, j) for i in range(-3, 4) for j in range(-3, 4) if i * i + j * j <= 10]
    def erode(m, v): return {k: all(m.get((k[0] + i, k[1] + j), v) for i, j in disk) for k in m}
    def dilate(m, v): return {k: any(m.get((k[0] + i, k[1] + j), v) for i, j in disk) for k in m}
    m = dilate(erode(m, True), False)          # open: rounds the terrain's outer corners
    m = erode(dilate(m, False), True)          # close: rounds its inner corners
    return {(x, y): m[(x, y)] for x in range(S) for y in range(S)}

ORDER = ['grass', 'path', 'sand', 'quarry', 'water']
for season in ['Spring', 'Summer', 'Autumn', 'Winter']:
    p = pal(season)
    img = Image.new('RGBA', (64 * len(ORDER), 80), (0, 0, 0, 0))
    for b, name in enumerate(ORDER):
        base, marks, edge = colours(p)[name]
        for index in range(16):
            tex = ground(name, base, p, index * 31 + b * 7)
            inside = region(index)
            def at(x, y):
                return inside.get((x, y), inside[(min(max(x, 0), S - 1), min(max(y, 0), S - 1))])
            for (x, y), on in inside.items():
                X, Y = b * 64 + (index % 4) * S + x, (index // 4) * S + y
                if on:
                    near = lambda d: any(not at(x + i * d, y + j * d) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                    if edge and near(1): img.putpixel((X, Y), hexc(edge) if name != 'water' else mix(hexc(p['ripple']), 1.15))
                    elif edge and near(2): img.putpixel((X, Y), mix(hexc(edge), 1.12) if name != 'water' else hexc(p['ripple']))
                    else: img.putpixel((X, Y), tex[y][x])
                elif name == 'water' and any(inside.get((x + i, y + j), False) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    img.putpixel((X, Y), (0, 0, 0, 64))   # the bank's shadow just outside the water
        for v in range(4):
            tex = ground(name, base, p, 1000 + v * 13 + b)
            for x in range(S):
                for y in range(S): img.putpixel((b * 64 + v * S + x, 64 + y), tex[y][x])
    save_sheet(img, f'{OUT}/terrain-{season.lower()}.png')

# soil.png (v221): tilled soil, the same layout as a terrain block: dry (block 0) and watered (block 1), not seasonal.
# Ridges every 4 rows (a lit crest, the soil, a furrow in shadow) so the tiles join at any offset, clods with a lit top,
# and a raised bank round the edge (a lit lip inside a dark rim). Watered soil is darker, with wet glints in the
# furrows. Fertiliser dots are drawn in code.
SOIL = [('#8b5e3c', '#a8774c', '#6a4529', '#4f321c', None), ('#5a3b24', '#6e4a2e', '#40291a', '#2c1b0e', '#6e5a4c')]
img = Image.new('RGBA', (128, 80), (0, 0, 0, 0))
for b, (base, crest, furrow, edge, wet) in enumerate(SOIL):
    def tex(x, y, v=0):
        R = random.Random((x * 7 + v * 131 + b) * 1009 + y)
        r = y % 4
        if r == 3: return hexc(wet) if wet and R.random() < 0.08 else hexc(furrow)
        if r == 0: return mix(hexc(crest), 1.06) if R.random() < 0.15 else hexc(crest)
        k = R.random()
        if k < 0.05 and r == 1: return mix(hexc(crest), 1.1)    # a clod's lit top
        if k < 0.10: return hexc(furrow)
        return hexc(base)
    for index in range(16):
        inside = region(index)
        get = lambda x, y: inside.get((x, y), inside[(min(max(x, 0), S - 1), min(max(y, 0), S - 1))])
        for (x, y), on in inside.items():
            if not on: continue
            n4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
            if any(not get(x + i, y + j) for i, j in n4): col = hexc(edge)
            elif any(not get(x + i * 2, y + j * 2) for i, j in n4): col = hexc(crest)
            else: col = tex(x, y)
            img.putpixel((b * 64 + (index % 4) * S + x, (index // 4) * S + y), col)
    for v in range(4):
        for x in range(S):
            for y in range(S): img.putpixel((b * 64 + v * S + x, 64 + y), tex(x, y, v + 1))
save_sheet(img, f'{OUT}/soil.png')

# cave-<theme>.png (v221): cave ground per theme, full colour, two blocks in the terrain layout: floor (the base: only
# its full tiles are used) and wall (16 corner tiles over the floor). Colours come from CAVE_COLS in src/render/tiles.js
# (floor: base, light, dark; wall: top, face, rim), with each theme's own touch on the floor (THEME below).
# Floor: soft patches, pebbles lit on top, hairline cracks. Wall: a lumpy top with a lit rim; edges facing down show a
# 4px rock face (a lit lip, strata, darkest at the foot) and cast a shadow on the floor under it.
THEME = {   # the floor's extra: sand ripples, ember glow in the cracks, damp moss, ash; and the colour it uses
    'rock': (None, None), 'sand': ('ripple', '#9a7a52'), 'ember': ('glow', '#c8501e'),
    'sewer': ('moss', '#4f6a3a'), 'peak': ('glow', '#a8401a'),
    'root': ('roots', '#6a4e2c'),
    'flooded': ('moss', '#3f5a44'),
    'frost': ('ripple', '#8aa0b8'),
    'crypt': (None, None),
    'catacomb': (None, None),   # 204: the chapel catacombs
    'magma': ('glow', '#c8501e'),
    'tomb': ('ripple', '#8c7a58'),
    'sun': (None, None),   # 278: the Sun Vault
    'veins': ('glow', '#8a5ad8'),
    'necropolis': ('moss', '#2f4a44'),
    'slag': ('glow', '#d8601e'),
    'bellows': ('glow', '#e8902a'),
    'ash': ('ripple', '#8a867e'),
    'crown': ('glow', '#b04818'),   # v393: the Smoke Crown: heat glowing in the cracks   # v392: the Ash Slopes: ash blown into ripples   # v391: the Bellows: hot brass light in the cracks   # v390: the Slag Galleries: orange glow in the cracks   # v388: the Drowned Necropolis: damp moss on wet stone   # v387: the Umbrite Veins: violet light in the cracks   # v386: the Buried Streets: sand drifted over old paving
    'crystal': ('glow', '#9a7ae0'),   # v372: the Crystal Hollows: violet light in the cracks   # v371: the Magma Rifts: cracks glowing   # v370: the Bone Crypts: bare old stone   # v369: the Frost Halls: rime streaks   # v368: the Flooded Galleries: damp moss   # v366: the Rootways: fine roots across the floor
}
# Roadmap 161: each band's ground has its own structure under the shared touches, so two bands never read as one
# floor in two colours: worked flagstones (the Crypts, the Buried Streets, the Necropolis), plates of old ice (the Frost
# Halls), basalt joints (the Rifts, the Vent, the climbs), crystal facets, soft soil, wet silt streaks, drifted ash.
# Every line stays inside its tile or runs along its edge, so tiles join at any offset.
PATTERN = {
    'root': 'soil', 'flooded': 'silt', 'frost': 'plates', 'crypt': 'flags', 'magma': 'basalt', 'crystal': 'facets',
    'sand': 'soil', 'tomb': 'flags', 'sun': 'flags', 'veins': 'fissure', 'necropolis': 'flags', 'slag': 'basalt', 'bellows': 'flags',
    'catacomb': 'ledgers', 'ash': 'soil', 'crown': 'basalt', 'ember': 'basalt', 'peak': 'fissure', 'sewer': 'flags',
}
def pattern(kind, t, R, seed, base, light, dark):
    def put(x, y, c): t[y % S][x % S] = c
    v = seed % 5
    if kind == 'flags':   # slabs: grout along the tile's top and left, one more joint by variant, a worn lit edge
        for i in range(S): put(i, 0, mix(dark, 0.75)); put(0, i, mix(dark, 0.75)); put(i, 1, mix(base, 1.08)); put(1, i, mix(base, 1.05))
        if v in (1, 3):
            for i in range(1, S): put(8, i, mix(dark, 0.8))
            for i in range(2, S): put(9, i, mix(base, 1.05))
        elif v in (2, 4):
            for i in range(1, S): put(i, 8, mix(dark, 0.8))
            for i in range(1, S): put(i, 9, mix(base, 1.06))
        for _ in range(2): put(R.randrange(2, S), R.randrange(2, S), mix(base, 0.9))
    elif kind == 'ledgers':   # 204: grave slabs laid as a floor: big stones, worn hollow in the middle, some cut with a cross
        for i in range(S): put(i, 0, mix(dark, 0.7)); put(0, i, mix(dark, 0.7)); put(i, 1, mix(base, 1.14)); put(1, i, mix(base, 1.1)); put(i, 15, mix(base, 0.86)); put(15, i, mix(base, 0.88))
        for y in range(5, 12):
            for x in range(4, 13):
                if (x + y * 3 + v) % 5: put(x, y, mix(base, 0.95))
        if v == 1:
            for i in range(4, 12): put(8, i, mix(dark, 0.85)); put(9, i, mix(base, 1.12))
            for i in range(6, 11): put(i, 6, mix(dark, 0.85))
        if v == 3:
            for i in range(1, S): put(i, 8, mix(dark, 0.75)); put(i, 9, mix(base, 1.1))
    elif kind == 'plates':   # old ice under rime: pale plates split by fine dark cracks
        for y in range(S):
            for x in range(S): put(x, y, mix(t[y][x], 1.06 if (x + y * 2 + v) % 11 < 6 else 0.98))
        x, y = R.randrange(S), 0
        for _ in range(S + 2): put(x, y, mix(dark, 0.85)); y += 1; x += R.choice((0, 1, -1))
        y, x = R.randrange(S), 0
        for _ in range(S): put(x, y, mix(dark, 0.9)); x += 1; y += R.choice((0, 0, 1, -1))
    elif kind == 'basalt':   # columns of basalt: joints along the edges and one across, the column tops lit
        for i in range(S): put(i, 0, mix(dark, 0.7)); put(0, i, mix(dark, 0.7))
        j = 5 + v * 2
        for i in range(1, S): put(j + (i > 8), i, mix(dark, 0.75))
        for i in range(1, j): put(i, 1, mix(base, 1.1))
        for i in range(j + 2, S): put(i, 1, mix(base, 1.1))
    elif kind == 'facets':   # crystal-shot rock: angular lit and shaded facets
        for k in range(2):
            cx, cy, sz = R.randrange(S), R.randrange(S), R.randrange(3, 6)
            for d in range(sz):
                for e in range(sz - d): put(cx + e, cy + d, mix(base, 1.12 if k == 0 else 0.86))
            for e in range(sz): put(cx + e, cy, mix(light, 1.15))
    elif kind == 'soil':   # loose ground: fine speckle all over
        for _ in range(14): put(R.randrange(S), R.randrange(S), mix(base, R.choice((0.85, 0.9, 1.1, 1.15))))
    elif kind == 'silt':   # wet silt: a sheen of lighter streaks running across
        for k in range(2):
            y0, x0, n = R.randrange(S), R.randrange(S), R.randrange(5, 10)
            for i in range(n): put(x0 + i, y0, mix(base, 1.18)); put(x0 + i, y0 + 1, mix(base, 0.9))
    elif kind == 'fissure':   # deep dark fissures splitting the rock
        x, y = R.randrange(S), 0
        for _ in range(S): put(x, y, mix(dark, 0.6)); put(x + 1, y, mix(base, 1.1)); y += 1; x += R.choice((0, 0, 1, -1))

def cave_floor(theme, cols, seed):
    R = random.Random(seed)
    base, light, dark = (hexc(c) for c in cols)
    t = [[base] * S for _ in range(S)]
    def put(x, y, c): t[y % S][x % S] = c
    for k in (1.04, 0.95):   # faint patches
        cx, cy, rad = R.randrange(S), R.randrange(S), R.uniform(2.5, 4)
        for y in range(S):
            for x in range(S):
                d = min((x - cx) % S, (cx - x) % S) ** 2 + min((y - cy) % S, (cy - y) % S) ** 2
                if d <= rad * rad: put(x, y, mix(base, k))
    if theme in PATTERN: pattern(PATTERN[theme], t, random.Random(seed * 31 + len(theme)), seed, base, light, dark)
    kind, extra = THEME[theme]
    crack = hexc(extra) if kind == 'glow' else mix(dark, 0.8)
    x, y = R.randrange(S), R.randrange(S)   # a hairline crack in some tiles, wandering
    for _ in range(R.randrange(4, 7) if R.random() < 0.6 else 0):
        put(x, y, crack); x += R.choice((1, 1, 0)); y += R.choice((1, 0, -1))
    if kind == 'glow': put(x, y, mix(hexc(extra), 1.3))
    if kind == 'moss' and R.random() < 0.5: kind = None   # moss in half the tiles
    for _ in range(3):   # pebbles: a lit top over a dark foot
        x, y = R.randrange(S), R.randrange(S)
        put(x, y, light); put(x + 1, y, mix(light, 0.95)); put(x, y + 1, dark); put(x + 1, y + 1, dark)
    for _ in range(2): put(R.randrange(S), R.randrange(S), dark)
    if kind == 'ripple':
        y0 = R.randrange(S)
        for x in range(S):
            if (x + seed) % 7 < 5: put(x, y0 + (x // 5) % 2, hexc(extra))
    if kind == 'roots':   # a thin root wandering across the tile, a lit knot on it
        x, y = R.randrange(S), R.randrange(S)
        for _ in range(R.randrange(5, 10)):
            put(x, y, hexc(extra)); x += R.choice((1, 1, 0)); y += R.choice((0, 0, 1, -1))
        put(x, y, mix(hexc(extra), 1.35))
    if kind == 'moss':
        for _ in range(1):
            cx, cy = R.randrange(S), R.randrange(S)
            for i, j in ((0, 0), (1, 0), (0, 1), (-1, 0), (1, 1)): put(cx + i, cy + j, hexc(extra) if (i + j) % 2 == 0 else mix(hexc(extra), 0.8))
    return t

def wall_top(cols, seed):
    R = random.Random(seed)
    top, face, rim = (hexc(c) for c in cols)
    t = [[top] * S for _ in range(S)]
    for _ in range(4):   # lumps: a lit crown, a shaded underside
        cx, cy = R.randrange(S), R.randrange(S)
        for i in range(-2, 3):
            t[cy % S][(cx + i) % S] = rim if abs(i) < 2 else mix(rim, 0.9)
            t[(cy + 1) % S][(cx + i) % S] = mix(top, 0.8)
        t[(cy - 1) % S][cx % S] = mix(rim, 1.15)
    return t

# Roadmap 162: each band's walls are built their own way, not one lumpy rock recoloured. A style for the wall's top
# (what you see of the rock mass) and one for its face (the 4px band over the floor), with the band's accent colour
# (its THEME extra, or its own). Every pattern repeats every 8px across and 4px down, so pieces join at the half-tile
# offset the corner tiles sit at. 'rock' (the plain Hollow, the farm cave) keeps the old walls.
WALL = {   # theme: (top, face, accent)
    'root': ('roots', 'roots', '#6a4e2c'),
    'flooded': ('lumps', 'wet', '#3f6a4c'),
    'frost': ('snow', 'ice', '#d8e8f4'),
    'crypt': ('bricks', 'bricks', None),
    'catacomb': ('bricks', 'frieze', '#8a7f6a'),   # 204
    'magma': ('basalt', 'glow', '#e05a18'),
    'crystal': ('crystals', 'facets', '#b89aff'),
    'sand': ('strata', 'strata', '#b8925a'),
    'tomb': ('bricks', 'frieze', '#a89070'),
    'sun': ('bricks', 'frieze', '#b98852'),   # 278
    'veins': ('veins', 'glow', '#a070f0'),
    'necropolis': ('mossbricks', 'wet', '#3f6a4c'),
    'slag': ('slag', 'glow', '#d8601e'),
    'bellows': ('banded', 'bricks', '#8a7a70'),
    'ash': ('ash', 'strata', '#9a968e'),
    'crown': ('sulphur', 'columns', '#d0b838'),
    'ember': ('basalt', 'glow', '#c8501e'),
    'peak': ('ash', 'columns', '#8a7a70'),
    'sewer': ('mossbricks', 'bricks', '#4f6a3a'),
}
def lerp(a, b, k): return tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3)) + (255,)
def wall_tex(theme, cols, seed):
    """The wall top's texture for this theme (the old lumps for themes with no style)."""
    style, _, acc = WALL.get(theme, ('lumps', None, None))
    t = wall_top(cols, seed)
    if style == 'lumps': return t
    R = random.Random(seed * 7 + 1)
    top, face, rim = (hexc(c) for c in cols)
    a = hexc(acc) if acc else rim
    def put(x, y, c): t[y % S][x % S] = c
    def wander(x, y, n, c, end=None):
        for _ in range(n):
            put(x, y, c); x += R.choice((1, 1, 0, -1)); y += R.choice((1, 1, 0))
        if end: put(x, y, end)
    if style in ('bricks', 'mossbricks', 'banded'):   # courses of dressed stone: 4px high, 8px long, staggered
        for y in range(S):
            for x in range(S):
                joint = y % 4 == 0 or (x + (y // 4 % 2) * 4) % 8 == 0
                put(x, y, mix(top, 0.62) if joint else mix(rim, 1.08) if y % 4 == 1 else lerp(top, rim, 0.35) if (x * 3 + y) % 7 else top)
        if style == 'mossbricks':
            for _ in range(3):
                cx, cy = R.randrange(S), R.randrange(S)
                for i, j in ((0, 0), (1, 0), (-1, 0), (0, 1), (1, 1), (2, 1)): put(cx + i, cy + j, a if (i + j) % 2 == 0 else mix(a, 0.75))
        if style == 'banded':   # an iron band riveted across the brick
            for x in range(S): put(x, 6, hexc('#4a4048')); put(x, 7, hexc('#3a3238'))
            for x in range(3, S, 8): put(x, 6, hexc('#9a909a'))
    elif style == 'roots':   # earth bound up in roots
        for _ in range(3): wander(R.randrange(S), R.randrange(S), R.randrange(6, 11), a, mix(a, 1.4))
    elif style == 'snow':   # a crust of snow lying on the rock
        for y in range(S):   # a thin frost over all of it, so the drifts sit on rime, not on black rock
            for x in range(S): put(x, y, lerp(t[y][x], a, 0.22))
        for _ in range(2):
            cx, cy, rad = R.randrange(S), R.randrange(S), R.uniform(2.5, 4)
            for y in range(S):
                for x in range(S):
                    dd = min((x - cx) % S, (cx - x) % S) ** 2 + min((y - cy) % S, (cy - y) % S) ** 2
                    if dd <= rad * rad: put(x, y, lerp(top, a, 0.45 if dd > (rad - 1.2) ** 2 else 0.62))
    elif style == 'crystals':   # crystal points breaking out of the rock
        for _ in range(3):
            cx, cy, h = R.randrange(S), R.randrange(S), R.randrange(2, 5)
            for i in range(h): put(cx, cy - i, a); put(cx + 1, cy - i, mix(a, 0.6))
            put(cx, cy - h, mix(a, 1.5))
    elif style in ('basalt', 'sulphur'):   # columns of basalt: joints every 8px, staggered rows, lit crowns
        for y in range(S):
            for x in range(S):
                if (x + (y // 8 % 2) * 4) % 8 == 0 or y % 8 == 0: put(x, y, mix(top, 0.55))
                elif y % 8 == 1: put(x, y, mix(rim, 1.1))
        if style == 'sulphur':
            for _ in range(5): cx, cy = R.randrange(S), R.randrange(S); put(cx, cy, a); put(cx + 1, cy, mix(a, 0.8))
    elif style == 'veins':   # umbrite seams glowing through
        for _ in range(2): wander(R.randrange(S), R.randrange(S), R.randrange(7, 12), a, mix(a, 1.5))
    elif style == 'strata':   # wind-cut layers of sandstone or ash
        for y in range(S):
            for x in range(S):
                band = (y + (x // 5) % 2) // 2 % 3
                put(x, y, (mix(top, 1.12), top, mix(top, 0.85))[band])
        for _ in range(3): cx, cy = R.randrange(S), R.randrange(S); put(cx, cy, a); put(cx + 1, cy, a)
    elif style == 'slag':   # black slag in bubbles, a warm seam between them
        for _ in range(5):
            cx, cy = R.randrange(S), R.randrange(S)
            for i, j in ((0, -1), (1, 0), (0, 1), (-1, 0)): put(cx + i, cy + j, mix(top, 0.6))
            put(cx, cy, mix(rim, 1.2))
        wander(R.randrange(S), R.randrange(S), 6, a, mix(a, 1.4))
    elif style == 'ash':   # ash settled in drifts on the rock
        for _ in range(4):
            cx, cy = R.randrange(S), R.randrange(S)
            for i in range(-2, 3): put(cx + i, cy, mix(a, 1.1) if abs(i) < 2 else a)
            put(cx, cy + 1, mix(a, 0.85))
    return t
def face_px(theme, col, x, y, d, index, face, rim):
    """A rock face pixel (d: how far its foot is, 1 to 4) built in this theme's way."""
    style, acc = WALL.get(theme, (None, None, None))[1:] if theme in WALL else (None, None)
    a = hexc(acc) if acc else rim
    if style == 'bricks':   # coursed stone down the face
        if (y % 4 == 0 or (x + (y // 4 % 2) * 4) % 8 == 0) and d < 4: return mix(face, 0.6)
    elif style == 'frieze':   # a carved band along the face of a buried wall
        if d == 3: return mix(a, 1.1) if x % 4 else mix(a, 0.7)
        if d == 2 and x % 4 == 2: return mix(face, 0.6)
    elif style == 'roots':   # roots poking out of the earth face
        if d <= 3 and (x * 5 + index * 3) % 9 == 0: return a if d > 1 else mix(a, 1.35)
    elif style == 'ice':   # blue ice over the rock, a white lip, icicle teeth at the foot
        c = lerp(col, hexc('#a8c8e0'), 0.45)
        if d == 4: return a
        if d == 1: return mix(a, 0.95) if x % 3 == 0 else mix(c, 0.8)
        return c
    elif style == 'glow':   # heat or umbrite light in the cracks of the face
        if d in (2, 3) and (x * 7 + index) % 9 == 0: return a
        if d == 1 and (x * 7 + index) % 9 in (0, 1): return mix(a, 0.6)
    elif style == 'wet':   # a wet sheen, moss at the foot
        if d == 3 and x % 2 == 0: return mix(col, 1.18)
        if d == 1 and (x + index) % 3 != 2: return a
    elif style == 'facets':   # crystal-shot rock in angled facets
        k = (x // 3 + d) % 2
        if d < 4: col = mix(col, 1.15 if k else 0.82)
        if d == 3 and (x + index) % 6 == 0: return a
    elif style == 'strata':   # hard bands of sandstone or ash
        if d in (2, 4): return mix(a, 1.05 if d == 4 else 0.9)
    elif style == 'columns':   # basalt columns down the face
        if x % 4 == 0 and d < 4: return mix(face, 0.55)
        if x % 4 == 1 and d < 4: return mix(col, 1.12)
    return col

tiles_src = open('src/render/tiles.js').read()
for theme, fl, wl in re.findall(r"(\w+): +\{ floor: \[([^\]]*)\], wall: \[([^\]]*)\] \}", tiles_src):
    floor, wall = re.findall(r"#[0-9a-f]{6}", fl), re.findall(r"#[0-9a-f]{6}", wl)
    top, face, rim = (hexc(c) for c in wall)
    img = Image.new('RGBA', (128, 80), (0, 0, 0, 0))
    for v in range(5):
        t = cave_floor(theme, floor, 2000 + v)
        for x in range(S):
            for y in range(S):
                img.putpixel(((v % 4) * S + x if v < 4 else 15 % 4 * S + x, (64 + y) if v < 4 else (15 // 4) * S + y), t[y][x])
    for index in range(16):
        inside = region(index)
        wtex = wall_tex(theme, wall, 3000 + index)
        get = lambda x, y: inside.get((x, y), inside[(min(max(x, 0), S - 1), min(max(y, 0), S - 1))] if y < S else (index & 12) != 0 and inside[(min(max(x, 0), S - 1), S - 1)])
        for (x, y), on in inside.items():
            X, Y = 64 + (index % 4) * S + x, (index // 4) * S + y
            if not on:
                if get(x, y - 1): img.putpixel((X, Y), (0, 0, 0, 90))   # the face's shadow on the floor
                elif get(x, y - 2): img.putpixel((X, Y), (0, 0, 0, 45))
                continue
            d = next((d for d in range(1, 5) if not get(x, y + d)), 0)
            if d:   # the rock face: d is how far its foot is
                col = {4: mix(rim, 1.3), 3: mix(face, 1.12), 2: face, 1: mix(face, 0.72)}[d]
                if d < 4 and (x * 3 + index) % 5 == 0: col = mix(col, 0.78)   # strata
                if d == 2 and (x + index) % 7 == 3: col = mix(face, 1.2)
                col = face_px(theme, col, x, y, d, index, face, rim)   # roadmap 162
            elif any(not get(x + i, y + j) for i, j in ((1, 0), (-1, 0), (0, -1))): col = mix(rim, 1.2)
            elif any(not get(x + i * 2, y + j * 2) for i, j in ((1, 0), (-1, 0), (0, -1))): col = mix(top, 0.8)
            else: col = wtex[y][x]
            img.putpixel((X, Y), col)
    for v in range(4):
        t = wall_tex(theme, wall, 4000 + v)
        for x in range(S):
            for y in range(S): img.putpixel((64 + v * S + x, 64 + y), t[y][x])
    save_sheet(img, f'{OUT}/cave-{theme}.png')
