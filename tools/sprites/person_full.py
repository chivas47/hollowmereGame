# 183b: the person sheet from full-colour art (Nuno, December 2026: no palette limit). Builds assets/sprites/person3.png
# and src/data/personSheet3.js, in the same layout tools/sprites/person.py writes for the other sheets, from
# art/person3/body.png (24 x 32 frames, the feet on the bottom row; rows down, up, right, left; the stand column).
#   python3 tools/sprites/person_full.py
#
# Each pixel is given to a part by tools/sprites/person3_split.py (by colour and place) and stored as a grey: where its
# brightness falls in that part's own range, the part's middle brightness at 204. The game recolours a band by
# gradient map (render/ramp.js gradient): grey 0 is the part colour's outline, 204 the colour picked, 255 its lit tone,
# so every shade the artist drew survives and each neighbour still gets their own hair, skin and clothes. Eye whites
# and the black line are kept as drawn (the ink layer).
#
# Worked out here until they are drawn: the walking steps (one foot lifted facing you or away, the feet apart from the
# side), the hands, the anchors. Not drawn yet (fall back in data/people.js): the seated frames and the idle poses (the
# stand), the child and the body types (the adult), other hair and eye styles (short hair, round eyes), faces, hats
# and clothes.
import hashlib, json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person3_split as SPLIT

W, H = 24, 32
CX = W // 2
VIEWS = ['down', 'up', 'left', 'right']     # the sheet's column order (data: dirs)
ART_ROW = {'down': 0, 'up': 1, 'right': 2, 'left': 3}   # rows of art/person3/body.png
STEPS = 4
LEGS = 29   # the legs' top row (person rows); the feet on row 31
POSES = ['stretch', 'watch', 'hathold', 'wave', 'wave2', 'umbrella', 'scratch', 'scratch2', 'fan', 'fan2', 'hug', 'hug2']
# part -> (band part, layer)
BAND = {'skin': ('body', 'skin'), 'shirt': ('body', 'shirt'), 'pants': ('body', 'pants'), 'shoes': ('body', 'shoes'),
        'ink': ('body', 'ink'), 'hair': ('hair:short', 'hair'), 'eye': ('eyes:round', 'eye'), 'white': ('eyes:round', 'ink')}
ORDER = ['body|skin', 'body|shoes', 'body|pants', 'body|shirt', 'body|ink', 'eyes:round|eye', 'eyes:round|ink', 'hair:short|hair']

def stands():
    """{view: {(x, y): (part, rgba)}} from the art's stand column."""
    src = SPLIT.im; parts = SPLIT.split(); out = {v: {} for v in VIEWS}
    for v in VIEWS:
        r = ART_ROW[v]
        for x in range(W):
            for y in range(H):
                k = parts.get((r, x, y))
                if k: out[v][(x, y)] = (k, src.getpixel((x, r * H + y)))
    return out

def lift(px, side):
    """One foot lifted a pixel: the legs on that side (side(x) true) drawn a row higher, their top row dropped."""
    out = {q: c for q, c in px.items() if not (q[1] >= LEGS and side(q[0]))}
    for (x, y), c in px.items():
        if y >= LEGS + 1 and side(x): out[(x, y - 1)] = c
    return out

def spread(px, front, by=1):
    """From the side: the front foot a pixel forward, the back foot a pixel back (feet rows only)."""
    out = {q: c for q, c in px.items() if q[1] < LEGS + 1}
    for (x, y), c in px.items():
        if y >= LEGS + 1: out[(x + (by if front(x) else -by), y)] = c
    return out

def steps(view, px):
    """The four walking frames: stand, step a, pass, step b (data: walk [1, 2, 3, 2])."""
    if view in ('down', 'up'):
        return [px, lift(px, lambda x: x < CX), px, lift(px, lambda x: x >= CX)]
    front = (lambda x: x >= CX) if view == 'right' else (lambda x: x < CX)
    return [px, spread(px, front), px, lift(spread(px, front), front)]

def lum(c): return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

def greys(frames):
    """Each tinted part's brightness range (over every frame), as a function to a grey: min 0, median 204, max 255."""
    seen = {}
    for px in frames.values():
        for k, c in px.values(): seen.setdefault(k, []).append(lum(c))
    fit = {}
    for k, ls in seen.items():
        ls.sort(); lo, mid, hi = ls[0], ls[len(ls) // 2], ls[-1]
        fit[k] = (lambda lo, mid, hi: lambda L: round(204 * (L - lo) / (mid - lo or 1)) if L <= mid
                  else round(204 + 51 * (L - mid) / (hi - mid or 1)))(lo, mid, hi)
    return fit

def anchors(st):
    d, r = st['down'], st['right']
    # the eyes: the iris (blue) pixels, with the white beside each facing you and the lash row above them
    blue = lambda px: [(x, y) for (x, y), (k, _) in px.items() if k == 'eye']
    rows = sorted({y for x, y in blue(d)})
    rows = [rows[0] - 1] + rows
    eyes = lambda px, side: sorted({x for x, y in blue(px)} | {x for (x, y), (k, _) in px.items() if k == 'white'}
                                   | ({x - 1 if x < CX else x + 1 for x, y in blue(px)} if not side else set()))
    hair = [x for (x, y), (k, _) in d.items() if k == 'hair' and y == rows[0]]
    shirt = [y for (x, y), (k, _) in d.items() if k == 'shirt']
    pants = [y for (x, y), (k, _) in d.items() if k == 'pants']
    ed, er, el = ([x - CX for x in eyes(px, side)] for px, side in ((d, False), (r, True), (st['left'], True)))   # the left view is drawn, not mirrored
    eye, n = rows[0] - H, len(rows)
    return {'eye': eye, 'eyeRows': n, 'eyes': {'down': ed, 'right': er, 'left': el, 'up': []},
            'mouth': eye + n + 1, 'mouths': {'down': [-1, 0], 'right': [max(er) + 1], 'left': [min(el) - 1], 'up': []},
            'cheek': eye + n, 'cheeks': {'down': [min(ed) - 1, max(ed) + 1], 'right': [max(er)], 'left': [min(el)], 'up': []},
            'head': [min(hair) - CX, max(hair) - CX], 'hem': max(shirt) - H, 'shoulders': min(shirt), 'hips': min(pants), 'seat': 2}

def hand_points(px):
    """The two hands, from the feet: the lowest skin pixel each side of the body (one not seen: the other mirrored)."""
    skin = [(x, y) for (x, y), (k, _) in px.items() if k == 'skin' and y >= 25]
    sides = [[q for q in skin if q[0] < CX], [q for q in skin if q[0] >= CX]]
    pts = [max(s, key=lambda q: (q[1], -abs(q[0] - CX))) if s else None for s in sides]
    if not pts[0] and not pts[1]: return [[-6, -6], [5, -6]]
    pts = [p or (2 * CX - 1 - pts[1 - i][0], pts[1 - i][1]) for i, p in enumerate(pts)]   # the other hand, mirrored
    return [[x - CX, y - H] for x, y in pts]

def build(path='assets/sprites/person3.png', js='src/data/personSheet3.js'):
    st = stands()
    st['left'] = st['left']   # drawn by Nuno, not mirrored
    frames = {}   # column -> {(x, y): (part, rgba)}
    for v, view in enumerate(VIEWS):
        for s, px in enumerate(steps(view, st[view])): frames[v * STEPS + s] = px
    grey = greys(frames)
    columns = len(VIEWS) * STEPS
    img = Image.new('RGBA', (W * columns, H * len(ORDER)), (0, 0, 0, 0))
    for f, px in frames.items():
        for (x, y), (k, c) in px.items():
            if not (0 <= x < W and 0 <= y < H): continue
            band = '|'.join(BAND[k]); n = ORDER.index(band)
            g = max(0, min(255, grey[k](lum(c)))) if BAND[k][1] != 'ink' else None
            img.putpixel((f * W + x, n * H + y), (g, g, g, 255) if g is not None else c[:3] + (255,))
    img.save(path, optimize=True)
    rev = hashlib.sha1(open(path, 'rb').read()).hexdigest()[:8]
    stand = {view: v * STEPS for v, view in enumerate(VIEWS)}
    hands = {view: [hand_points(frames[v * STEPS + s]) for s in range(STEPS)] for v, view in enumerate(VIEWS)}
    umbrella = {view: [hands[view][0][1 if view in ('down', 'right') else 0][0], hands[view][0][0][1] - 2] for view in VIEWS}
    data = {'sheet': 'person3', 'rev': rev, 'w': W, 'h': H, 'columns': columns, 'origin': [-CX, -H],
            'dirs': {'down': 0, 'up': 1, 'left': 2, 'right': 3}, 'full': True,
            'seated': dict(stand),                                   # not drawn yet: the stand
            'poses': {p: dict(stand) for p in POSES},                # not drawn yet: the stand
            'poseHands': {'umbrella': umbrella},
            'steps': STEPS, 'bobs': [0, 0, 0, 0], 'walk': [1, 2, 3, 2], 'hatLine': 0, 'anchors': anchors(st),
            'styles': {'hair': ['short'], 'eyes': ['round']},
            'fallback': {'hair': 'short', 'eyes': 'round', 'bald': 'hair:short'},   # data/people.js: a style not drawn yet; a bald head as the short hair's shape in skin
            'bodies': {'adult': {'dy': 0, 'bob': True}},
            'hands': {'adult': hands},
            'layers': ORDER}
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/person_full.py (do not edit by hand): the layout of assets/sprites/person3.png.\n')
        f.write('// Full-colour art (183b): bands hold greys recoloured by gradient map (render/ramp.js), the ink layer as drawn.\n')
        f.write('// Frames w x h, the feet at -origin; columns: dirs x steps (seated and poses use the stand until drawn).\n')
        f.write('export const PERSON3 = ' + json.dumps(data) + ';\n')
    print(len(ORDER), 'bands,', img.width, 'x', img.height)

if __name__ == '__main__':
    os.chdir(ROOT)
    build()
