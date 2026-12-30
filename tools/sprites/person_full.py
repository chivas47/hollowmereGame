# 183b: the person sheet from full-colour art (Nuno, December 2026: no palette limit). Builds assets/sprites/person3.png
# and src/data/personSheet3.js, in the same layout tools/sprites/person.py writes for the other sheets, from:
#   art/person3/body.png   24 x 32 frames, the feet on the bottom row; rows down, up, right, left; columns stand, step a,
#                          pass, step b, seated (183c).
#   art/person3/faces.png  183c: one row per face style (FACES, in order), columns down, right, left: the farmer with
#                          that style painted on. A style is the pixels that differ from the plain farmer (row 1, round
#                          eyes); an eye style also keeps the round eyes' place, so what it paints over goes with it.
#   art/person3/hair.png   183d: one row per HAIR_ROWS entry, columns down, up, right, left (as body.png's rows), at the
#                          stand: row 1 the bald head (the scalp), which replaces body.png's head in every frame; a
#                          hair style is the pixels it adds to the scalp, a beard the pixels it adds to the short hair.
#   python3 tools/sprites/person_full.py
#
# Each pixel is given to a part by tools/sprites/person3_split.py (by colour and place) and stored as a grey: where its
# brightness falls in that part's own range, the part's middle brightness at 204. The game recolours a band by
# gradient map (render/ramp.js gradient): grey 0 is the part colour's outline, 204 the colour picked, 255 its lit tone,
# so every shade the artist drew survives and each neighbour still gets their own hair, skin and clothes. Eye whites
# and the black line are kept as drawn (the ink layer). A face style's skin, hair and eye pixels use the body's own
# ranges, so a nose drawn a shade darker than the cheek stays a shade darker on every skin.
#
# The frames follow the head: a step or the seat that draws the head lower (183c: a pixel on a step, two seated) moves
# the face with it, and the sheet's bobs and seat say how far. The face is drawn over the hair on this sheet
# (data: faceOver), since the art puts brows and lashes where the short hair's fringe is.
#
# Hair and beards (183d) follow the head the same way. 183e: hats, extras, jewels, the satchel, outfits, the child and
# the body types come from tools/sprites/person3_worn.py. 183f: the idle poses from art/person3/poses.png (their own
# columns after the seated ones; a raised arm's part above the collar is the reach part, drawn over the head).
import glob, colorsys, hashlib, json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import re
import person3_split as SPLIT

W, H = 24, 32
CX = W // 2
VIEWS = ['down', 'up', 'left', 'right']     # the sheet's column order (data: dirs)
ART_ROW = {'down': 0, 'up': 1, 'right': 2, 'left': 3}   # rows of art/person3/body.png
STEPS = 5                                    # 188: stand, step a, pass, step b, pass the other way
NECK = 23                                    # 183f: the stand's first row below the chin (a pose's arm above it is the reach part)
SEAT_COL = 5                                 # art/person3/body.png's seated column
FACE_VIEWS = ['down', 'right', 'left']       # art/person3/faces.png's columns (no face from behind)
FACES = [('eyes', 'round'), ('eyes', 'bright'), ('eyes', 'narrow'), ('eyes', 'wide'), ('eyes', 'lashes'),
         ('brows', 'soft'), ('brows', 'straight'), ('brows', 'arched'), ('brows', 'thick'),
         ('nose', 'small'), ('nose', 'broad'), ('nose', 'long'), ('mouth', 'smile'), ('mouth', 'grin'), ('mouth', 'small'),
         ('face', 'square'), ('face', 'full'),
         ('mark', 'freckles'), ('mark', 'mole'), ('mark', 'scar'), ('mark', 'birthmark'), ('mark', 'tattoo')]   # faces.png rows
POSES = ['stretch', 'watch', 'hathold', 'wave', 'wave2', 'umbrella', 'scratch', 'scratch2', 'fan', 'fan2', 'hug', 'hug2']
BODY = {'skin': 'body|skin', 'shoes': 'body|shoes', 'pants': 'body|pants', 'shirt': 'body|shirt', 'ink': 'body|ink'}
HAIR_ROWS = ['scalp', 'short', 'crop', 'buzz', 'bald', 'long', 'bob', 'wavy', 'locs', 'braids', 'ponytail', 'pigtails', 'bun',
             'curly', 'coily', 'swept', 'beard:full', 'beard:moustache', 'beard:goatee', 'beard:stubble', 'beard:sideburns',
             'beard:chinstrap']   # art/person3/hair.png's rows
HAIR_SUB = ['skin', 'hair', 'hair2', 'beard', 'ink']   # a hair style's or beard's layers, bottom to top
SUB = ['skin', 'hair', 'brow', 'eye', 'ink']   # a face style's layers, bottom to top
ART = os.path.join(ROOT, 'art', 'person3')

def cell(im, col, row):
    return im.crop((col * W, row * H, col * W + W, row * H + H)).convert('RGBA')

def top(im):
    return min(y for y in range(H) for x in range(W) if im.getpixel((x, y))[3])

def split_frame(im, view, dy):
    """{(x, y): (part, rgba)} for a frame whose head is dy rows lower than the stand's."""
    v = ART_ROW[view]; out = {}
    for y in range(H):
        for x in range(W):
            p = im.getpixel((x, y))
            if p[3]: out[(x, y)] = (SPLIT.part(p, y - dy, v, x), p)
    return out

NAPE = {'down': 23, 'up': 25, 'left': 23, 'right': 23}   # 188: the scalp art's head ends here (its body is the old one); behind, the nape shows over the collar

def bald(im, stand, scalp, dy, view):
    """183d: a frame with its head (dy rows lower than the stand's) swapped for the scalp's: each pixel the scalp
    changes, where the frame still shows the stand's own pixel (a hand in front of the head stays)."""
    im = im.copy()
    for y in range(NAPE[view]):
        for x in range(W):
            s, t = scalp.getpixel((x, y)), stand.getpixel((x, y))
            if s != t and y + dy < H and im.getpixel((x, y + dy)) == t: im.putpixel((x, y + dy), s)
    return im

def worn_styles(order):
    """183f: the worn kinds' style names, from the bands built (outfit:coat^tall|shirt is coat)."""
    out = {}
    for band in order:
        part = band.split('|')[0]
        if ':' not in part: continue
        kind, name = part.split(':', 1)
        if kind in ('top', 'outfit', 'shoes', 'gear', 'arms', 'extra', 'jewel', 'hat'):
            out.setdefault(kind, set()).add(re.split(r'[\^@~]', name)[0])
    return {k: sorted(v) for k, v in out.items()}

def frames_of(body, hair):
    """{view: [(frame px, head dy)] for stand, step a, pass, step b, seated}, the head bald (hair.png's scalp)."""
    out = {}
    for view in VIEWS:
        row = [cell(body, c, ART_ROW[view]) for c in range(SEAT_COL + 1)]
        t0, scalp = top(row[0]), cell(hair, ART_ROW[view], 0)
        new = {(x, y) for x in range(W) for y in range(NAPE[view]) if scalp.getpixel((x, y)) != row[0].getpixel((x, y))}
        out[view] = []
        for c, im in enumerate(row):
            dy = top(im) - t0
            px = split_frame(bald(im, row[0], scalp, dy, view), view, dy)
            # no hair is left on a bald head: what the scalp drew there is skin; a 'hair' pixel it kept is a lash or a
            # glint of the eye Nuno drew in the hair's shades, kept as drawn
            px = with_iris({(x, y): ((('skin' if (x, y - dy) in new else 'ink') if k == 'hair' else k), c)
                            for (x, y), (k, c) in px.items()})
            out[view].append((px, dy))
    return out

# 185a: the iris's dark side. Nuno's eyes are a blue column and a maroon one beside it (and on the lid row); the split
# takes only blue as eye, so the maroon stayed as drawn and the colour picked filled half of each iris. A maroon pixel
# touching the iris is the iris too, and takes a darker shade of the eye colour. The lid line (near-black, or violet
# like the left eye's) stays ink.
def maroon(c):
    if tuple(c[:3]) in SPLIT.PAINT: return False   # 245: paint with a part of its own (the face's outline beside a side view's iris)
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in c[:3]])
    return (h * 360 >= 300 or h * 360 < 20) and 0.15 <= l < 0.45 and s > 0.3

# 185f: only a maroon pixel on the iris's own row (left or right of it) is iris: the one diagonally above is a brow or
# fringe strand, and took the eye colour (Nuno: "the colour is colouring part of the brows").
def navy(c):
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in c[:3]])
    return 200 < h * 360 < 260 and s > 0.35

def with_iris(px):
    """px with every maroon pixel beside an eye pixel, on its row, moved to the eye."""
    eye = {q for q, (k, _) in px.items() if k == 'eye'}
    near = lambda x, y: (x - 1, y) in eye or (x + 1, y) in eye
    return {q: (('eye', c) if k not in ('eye', 'white') and maroon(c) and near(*q) else (k, c)) for q, (k, c) in px.items()}

def hair_styles(hair):
    """183d: {name: {view: {(x, y): (layer, rgba)}}} at the stand, from art/person3/hair.png: each hair style as what it
    adds to the scalp, each beard as what it adds to the short hair. Skin colours the scalp has stay skin (an ear a
    style redraws), near-black is ink, the rest is hair (a beard: the beard layer, in the hair colour)."""
    assert hair.height == H * len(HAIR_ROWS), f'hair.png has {hair.height // H} rows, HAIR_ROWS {len(HAIR_ROWS)}'
    out = {}
    for view in VIEWS:
        c = ART_ROW[view]; scalp, short = cell(hair, c, 0), cell(hair, c, HAIR_ROWS.index('short'))
        skin = {scalp.getpixel((x, y)) for x in range(W) for y in range(23) if scalp.getpixel((x, y))[3]}
        for r, name in enumerate(HAIR_ROWS[1:], 1):
            beard = name.startswith('beard:'); base, im = (short if beard else scalp), cell(hair, c, r)
            px = {}
            for y in range(H):
                for x in range(W):
                    p = im.getpixel((x, y))
                    if p == base.getpixel((x, y)) or not p[3]: continue
                    k = 'ink' if lum(p) < 26 else 'skin' if p in skin else 'beard' if beard else 'hair'
                    px[(x, y)] = (k, p)
            out.setdefault(name if beard else f'hair:{name}', {})[view] = px
    return out

def face_layer(kind, lab):
    if kind == 'brows': return 'ink' if lab == 'ink' else 'brow'
    if lab == 'white': return 'ink'
    if lab == 'eye': return 'eye' if kind == 'eyes' else 'ink'   # a blue tattoo stays as drawn
    return 'ink' if lab == 'ink' else 'skin'   # a lip, a nose's line, a freckle: shades of the skin

def face_styles(faces, stand):
    """{(kind, style): {view: {(x, y): (layer, rgba)}}} at the stand, from art/person3/faces.png."""
    base = {view: cell(faces, i, 0) for i, view in enumerate(FACE_VIEWS)}
    round_eye = {view: {q for q, (k, _) in stand[view].items() if k in ('eye', 'white')} for view in FACE_VIEWS}
    # 188: an eye is painted in its own exact colours (person3_split.py PAINT), so it is taken whole, also where it is
    # the same as the first row's
    eye_paint = {c for c, (_, part) in SPLIT.PAINT.items() if part in ('eye', 'white', 'ink')}
    # 185f: a maroon pixel touching the iris but off its row (above it, under the fringe) is the brow's: drawn in the
    # brow colour by every eye style, not the eye colour
    def lash(view):
        px = stand[view]; eye = {q for q, (k, _) in px.items() if k == 'eye'}
        return {(x, y) for (x, y), (k, c) in px.items() if k != 'eye' and maroon(c)
                and any((x + a, y + b) in eye for a in (-1, 0, 1) for b in (-1, 1))}
    brow_px = {view: lash(view) for view in FACE_VIEWS}
    out = {}
    for r, (kind, style) in enumerate(FACES):
        out[(kind, style)] = {}
        for i, view in enumerate(FACE_VIEWS):
            im, v = cell(faces, i, r), ART_ROW[view]
            keep = {(x, y) for x in range(W) for y in range(H) if im.getpixel((x, y)) != base[view].getpixel((x, y))}
            if kind == 'eyes':
                keep |= round_eye[view] | brow_px[view] | {(x, y) for x in range(W) for y in range(NECK) if im.getpixel((x, y))[:3] in eye_paint}
            px = {}
            for x, y in keep:
                p = im.getpixel((x, y))
                if not p[3]: continue
                px[(x, y)] = (face_layer(kind, SPLIT.part(p, min(y, 22), v, x)), p)
                if kind == 'eyes' and (x, y) in brow_px[view] and maroon(p): px[(x, y)] = ('brow', p)   # 185f
            if kind == 'eyes' and not any(k == 'eye' for k, _ in px.values()):   # 185f: a slit eye's iris is its navy pixel
                px = {q: (('eye', c) if k == 'ink' and navy(c) else (k, c)) for q, (k, c) in px.items()}
            if kind == 'eyes': px = with_iris(px)   # 185a
            out[(kind, style)][view] = px
    return out

def lum(c): return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

def greys(frames):
    """Each tinted part's brightness range (over the frames given), as a function to a grey: min 0, median 204, max 255."""
    seen = {}
    for px in frames.values():
        for k, c in px.values(): seen.setdefault(k, []).append(lum(c))
    fit = {}
    for k, ls in seen.items():
        ls.sort(); lo, mid, hi = ls[0], ls[len(ls) // 2], ls[-1]
        fit[k] = fitted(lo, mid, hi)
    return fit

def fitted(lo, mid, hi):
    return lambda L: round(204 * (L - lo) / (mid - lo or 1)) if L <= mid else round(204 + 51 * (L - mid) / (hi - mid or 1))
# 188: the same for each outfit in its own colour (darkest, the colour picked, lit). One not listed is measured on its
# standing frames; list it once its look is settled.
WORN_RANGE = {'outfit:dress~shirt': (43.24, 111.86, 169.2), 'outfit:coat~shirt': (33.32, 95.48, 136.16)}
JEWEL_RANGE = (60, 178.44, 239.72)   # 326: every jewel's: extras_draft's G is the colour picked, g lit, c in shade (measured by the piece, half a stud came out black)
RANGE = {'shirt': (15, 120, 255), 'eye': (0, 83, 173), 'pants': (22, 100, 130), 'shoes': (27, 87, 110),   # 188: brightness: darkest, the colour picked, lit
         **{k: (70.52, 170.32, 215.68) for k in ('hair', 'brow', 'beard', 'hair2')}}   # 245: hair.png's ramp: its outline, its middle tone, its shine; brows and beards are hair-coloured unless a look names their colour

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
            'mouth': eye + n,   # 245: the new head's chin is a row nearer the eyes
             'mouths': {'down': [-1, 0], 'right': [max(er) + 1], 'left': [min(el) - 1], 'up': []},
            'cheek': eye + n - 1, 'cheeks': {'down': [min(ed) - 1, max(ed) + 1], 'right': [max(er)], 'left': [min(el)], 'up': []},
            'head': [min(hair) - CX, max(hair) - CX], 'hem': max(shirt) - H, 'shoulders': min(shirt), 'hips': min(pants), 'seat': 2}

def hand_points(px, side=False):
    """The two hands, from the feet: the lowest skin pixel each side of the body (one not seen: the other mirrored).
    183f: side on, one hand shows, the lowest skin (a wrist above it is not a second hand)."""
    skin = [(x, y) for (x, y), (k, _) in px.items() if k == 'skin' and y >= 25]
    if side and skin:
        x, y = max(skin, key=lambda q: (q[1], -abs(q[0] - CX)))
        return [[x - CX, y - H]] * 2   # the same hand twice: every view lists two
    sides = [[q for q in skin if q[0] < CX], [q for q in skin if q[0] >= CX]]
    pts = [max(s, key=lambda q: (q[1], -abs(q[0] - CX))) if s else None for s in sides]
    if not pts[0] and not pts[1]: return [[-6, -6], [5, -6]]
    pts = [p or (2 * CX - 1 - pts[1 - i][0], pts[1 - i][1]) for i, p in enumerate(pts)]   # the other hand, mirrored
    return [[x - CX, y - H] for x, y in pts]

# 183f (180c on the old sheets): a second hair colour is never drawn, it is picked from each style's own hair pixels,
# following the hair (Nuno's brief: highlights along the hair's direction, defined roots, tips with natural variation):
#   highlights  strands from the crown, fanned over the scalp and hanging straight below the eyes, every fourth column,
#               each starting and stopping at its own row, so they read as strands, not stripes
#   roots       the scalp side of every column, two or three rows deep, so the band follows the head's curve unevenly
#   tips        each strand's end, one to three pixels by strand; a fringe over the face keeps the hair colour
#   split       two-tone, the parting down the middle
TONES = ['highlights', 'roots', 'tips', 'split']
GAP = 4     # columns between highlight strands at the eyes' row
CURLS = {'curly', 'coily'}   # styles whose highlights are glints
HANG = 19   # the eyes' row: above it strands fan from the crown, below it they hang straight
def vary(n, k): return (n * 2654435761 >> 9) % k   # a fixed per-strand variation (no randomness: the build is repeatable)

def tone_pick(mode, hp, view, skin, curls=False):
    import math
    cols = {}
    for x, y in hp: cols.setdefault(x, []).append(y)
    top = min(y for _, y in hp)
    if mode == 'split':   # the farmer's right half: the left of the front, the right of the back; 326: from a side, all of the half you see
        return {q for q in hp if view == 'right' or (view == 'down' and q[0] < CX) or (view == 'up' and q[0] >= CX)}
    if mode == 'roots':
        return {(x, y) for (x, y) in hp if y <= min(cols[x]) + 2 + vary(x + 31 * len(view), 2)}
    if mode == 'tips':
        out = set()
        for x, ys in cols.items():
            low = max(ys)
            if len(ys) < 4 or (view != 'up' and (x, low + 1) in skin): continue
            if vary(x, 4) == 0: continue   # here and there a strand keeps its colour to the end
            n = 1 + vary(x * 7 + 3, 3 if len(ys) >= 7 else 2)
            out |= {(x, y) for y in range(low - n + 1, low + 1) if (x, y) in hp}
        return out
    if curls:   # a curled texture catches light in glints, not strands: its lit pixels, here and there
        ls = sorted(lum(c) for c in hp.values()); lit = ls[len(ls) * 2 // 3]
        return {(x, y) for (x, y), c in hp.items() if y > top and lum(c) >= lit and vary(x * 13 + y, 3) == 0}
    # highlights: a strand's place is where it crosses the eyes' row, along a ray from the crown above it
    tx = [x for x, y in hp if y == top]
    cx, cy = sum(tx) / len(tx), top - 3
    out = set()
    for x, y in hp:
        if y <= top: continue
        u = cx + (x - cx) * (HANG - cy) / (y - cy) if y < HANG else x   # fanned on the scalp, straight below
        s = math.floor(u / GAP + 0.5)
        if abs(u - GAP * s) > 0.5 + 0.35 * max(0, HANG - y) / (HANG - cy): continue   # a strand thins to the crown
        start, stop = top + 1 + vary(s + 5, 3), max(cols[x]) - vary(s * 3 + 1, 4)
        if start <= y <= stop: out.add((x, y))
    return out

def hair_tones(hairs, stand):
    """{f'tone:{style}{@hat}~{mode}': {view: {(x, y): ('hair2', rgba)}}} from each hair style's hair pixels."""
    out = {}
    for part, views in hairs.items():
        if not part.startswith('hair:'): continue
        for m in TONES:
            got = {}
            for view, px in views.items():
                hp = {q: c for q, (k, c) in px.items() if k == 'hair'}
                skin = {q for q, (k, _) in stand[view].items() if k == 'skin'}
                curls = part[5:].split('@')[0] in CURLS
                got[view] = {q: ('hair2', hp[q]) for q in tone_pick(m, hp, view, skin, curls)} if hp else {}
            if any(got.values()): out[f'tone:{part[5:]}~{m}'] = got
    return out

def arm_parts(px, moved=()):
    """183f (134c on the old sheets): sleeves and mittens are not drawn, they come from the body's own hands. A hand is
    its skin below the neck (a raised hand: the top rows of the skin a pose moved). Short sleeves bare the sleeve row
    above each hand in the hand's own tone; mittens are the hands in the scarf colour."""
    hands = {q for q, (k, _) in px.items() if k == 'skin' and q[1] >= 25}
    up = [q for q in moved if px.get(q, ('',))[0] == 'skin' and q[1] < 25]
    if up:
        hands |= set(up)
    short = {}
    if up:   # 249: a raised arm wears its sleeve to the wrist: a short one bares the two rows under the hand
        low = max(y for x, y in up)
        bare = {'C': 'S', 'c': 's', 'd': 'o'}
        import pose_draft as PD
        for x, y in moved:
            k = PD.LETTER.get(moved[(x, y)][:3])
            if low < y <= low + 2 and y < NECK and k in bare: short[(x, y)] = PD.COL[bare[k]] + (255,)
    for x, y in hands:
        if px.get((x, y - 1), ('',))[0] == 'shirt' and (x, y - 1) not in hands: short[(x, y - 1)] = px[(x, y)][1]
    return {'short': {q: ('skin', c) for q, c in short.items()}, 'mittens': {q: ('scarf', px[q][1]) for q in hands}}

def raise_typed(px, t, lines, view, WORN):
    """249: what a pose raises above the collar on a body type: out or in with that type's shoulders, up with a tall one"""
    if t in ('slim', 'broad') and view in ('down', 'up'):
        out = 1 if t == 'broad' else -1
        return {(x - out if x < CX else x + out, y): v for (x, y), v in px.items()}
    return WORN.typed(px, t, lines, view, False)

PAGE_H = 2048   # 370: the tallest a page of the sheet gets

def cut_of(cells):
    """(w, h, left, top): the one box, the same in every frame, that holds all a band draws"""
    xs = [x for px in cells.values() for x, _ in px]; ys = [y for px in cells.values() for _, y in px]
    return max(xs) - min(xs) + 1, max(ys) - min(ys) + 1, min(xs), min(ys)

def fit(boxes, columns):
    """370: where each band goes, its frames side by side: [page, x, y, w, h, left, top], and each page's height.
    Tallest first, on shelves W * columns wide; a band goes on the first shelf of room."""
    shelves, cuts, heights = [], [None] * len(boxes), []
    for n in sorted(range(len(boxes)), key=lambda n: (-boxes[n][1], -boxes[n][0], n)):
        w, h, left, top = boxes[n]
        shelf = next((s for s in shelves if s['used'] + w <= W), None)
        if not shelf:
            if not heights or heights[-1] + h > PAGE_H: heights.append(0)
            shelf = {'page': len(heights) - 1, 'y': heights[-1], 'used': 0}
            shelves.append(shelf); heights[-1] += h
        cuts[n] = [shelf['page'], shelf['used'] * columns, shelf['y'], w, h, left, top]
        shelf['used'] += w
    return cuts, heights

def build(path='assets/sprites/person3.png', js='src/data/personSheet3.js'):
    body, faces = Image.open(os.path.join(ART, 'body.png')), Image.open(os.path.join(ART, 'faces.png'))
    hair = Image.open(os.path.join(ART, 'hair.png')).convert('RGBA')
    fr = frames_of(body, hair)
    stand = {view: fr[view][0][0] for view in VIEWS}
    hairs = hair_styles(hair)
    grey = greys(stand)
    # 188: fixed ranges, so repainting one view does not shift another's shades. The shirt's and the iris's are those of
    # Nuno's body.png of 183f (the iris's from its paint in person3_split.py: pupil, the colour picked, its lit part);
    # the trousers' and shoes' put the lit paint of body.png at the colour picked, its shade halfway to the line.
    grey.update({k: fitted(*v) for k, v in RANGE.items()})
    styles = face_styles(faces, stand)
    hairs.update(hair_tones(hairs, stand))   # 183f
    columns = len(VIEWS) * (STEPS + 1)   # dirs x steps, then a seated frame per dir
    col = lambda v, c: v * STEPS + c if c < STEPS else len(VIEWS) * STEPS + v
    bands = {}   # band -> {column: {(x, y): rgba or grey}}
    def put(band, column, x, y, c, k):
        if not (0 <= x < W and 0 <= y < H): return
        g = None if k == 'ink' else max(0, min(255, grey[k](lum(c))))
        bands.setdefault(band, {}).setdefault(column, {})[(x, y)] = c[:3] + (255,) if g is None else (g, g, g, 255)
    for v, view in enumerate(VIEWS):
        for c, (px, dy) in enumerate(fr[view]):
            for (x, y), (k, rgba) in px.items():
                if k in BODY: put(BODY[k], col(v, c), x, y, rgba, k)   # the round eyes come from faces.png
            for (kind, style), views in styles.items():
                for (x, y), (k, rgba) in views.get(view, {}).items():
                    put(f'{kind}:{style}|{k}', col(v, c), x, y + dy, rgba, k)
            for part, views in hairs.items():
                for (x, y), (k, rgba) in views[view].items():
                    put(f'{part}|{k}', col(v, c), x, y + dy, rgba, k)
    # 183e: what people wear, the child and the body types (tools/sprites/person3_worn.py)
    import person3_worn as WORN
    hats, under, worn = WORN.hats(), WORN.under_hat(hairs), WORN.extras()
    under.update({k.replace('~', '@hat~', 1): {view: {q: v for q, v in px.items() if q[1] >= WORN.HAT_LINE} for view, px in views.items()}
                  for k, views in hairs.items() if k.startswith('tone:')})   # 183f: the second colours, trimmed under a hat as the hair is
    dressed = {**WORN.shirts(body.convert('RGBA')), **WORN.outfits(body.convert('RGBA')), **WORN.footwear(body.convert('RGBA'))}   # 249: shirts; 265: shoes
    tint = lambda part, k: k if k in ('ink', 'skin', 'eye') else f'{part}~{k}'   # each worn part's grey from its own range
    seen = {}
    for part, views in {**hats, **worn}.items():
        for view, px in views.items(): seen[f'{part}|{view}'] = {q: (tint(part, k), c) for q, (k, c) in px.items()}
    for part, views in dressed.items():
        for view, cols in views.items():
            seen[f'{part}|{view}'] = {q: (tint(part, k), rgba) for q, (k, rgba) in cols[0].items()}   # 188: the stand alone, so another frame of the walk never shifts a coat's shades
    grey.update({k: f for k, f in greys(seen).items() if '~' in k})
    grey.update({k: fitted(*v) for k, v in WORN_RANGE.items()})   # 188
    grey.update({k: fitted(*JEWEL_RANGE) for k in grey if k.endswith('~jewel')})   # 326
    for name, s in WORN.SHIRTS.SHIRTS.items():   # 249: a shirt's range is its own ramp's: its line, its colour, its highlight
        grey[f'top:{name}~shirt'] = fitted(*(lum(s['ramp'][i]) for i in (0, 2, 4)))
    for name, s in WORN.JACKETS.JACKETS.items():   # 251
        grey[f'outfit:{name}~acc'] = fitted(*(lum(s['ramp'][i]) for i in (0, 2, 4)))
    for name, s in WORN.LEGWEAR.LEGWEAR.items():   # 252
        grey[f"outfit:{name}~{s['layer']}"] = fitted(*(lum(s['ramp'][i]) for i in (0, 2, 4)))
    for name, s in WORN.FOOTWEAR.FOOTWEAR.items():   # 265
        grey[f'shoes:{name}~shoes'] = fitted(*(lum(s['ramp'][i]) for i in (0, 2, 4)))
    for name, s in WORN.HATS.HATS.items():   # 253: the hood keeps the range measured on it
        if s['ramp']:
            grey[f'hat:{name}~hat'], grey[f'hat:{name}~band'] = fitted(*(lum(s['ramp'][i]) for i in (0, 2, 4))), fitted(*map(lum, s['band']))
    grey.update({f'top:{name}~sleeve': fitted(*(lum(WORN.SHIRTS.SLEEVE[k]) for k in 'eCC')) for name in WORN.SHIRTS.SHIRTS})
    TYPES = WORN.TYPES.TYPES
    def put_arms(px, column, t='', moved=()):   # the skin's grey for both: the mitten takes the scarf colour by gradient map
        for k, got in arm_parts(px, moved).items():
            for (x, y), (sub, rgba) in got.items(): put(f'arms:{k}{t}|{sub}', column, x, y, rgba, 'skin')
    for v, view in enumerate(VIEWS):
        stand_px = fr[view][0][0]
        for c, (px, dy) in enumerate(fr[view]):
            column, seated = col(v, c), c == SEAT_COL
            lines = WORN.frame_lines(px, dy)
            for part, views in {**under, **hats, **worn}.items():   # drawn at the stand, placed where the head is
                placed = {(x, y + dy): kc for (x, y), kc in views[view].items()}
                for (x, y), (k, rgba) in placed.items(): put(f'{part}|{k}', column, x, y, rgba, tint(part, k) if part in hats or part in worn else k)
                if part.startswith('gear:'):
                    for t in TYPES:
                        for (x, y), (k, rgba) in WORN.typed(placed, t, lines, view, seated).items(): put(f'{part}^{t}|{k}', column, x, y, rgba, tint(part, k))
            for part, views in dressed.items():
                for t in [''] + TYPES:
                    opx = views[view][c] if not t else WORN.typed(views[view][c], t, lines, view, seated)
                    for (x, y), (k, rgba) in opx.items(): put(f'{part}{"^" + t if t else ""}|{k}', column, x, y, rgba, tint(part, k))
            for t in TYPES:
                tpx = WORN.typed(px, t, lines, view, seated)
                for (x, y), (k, rgba) in tpx.items():
                    if k in BODY: put(BODY[k].replace('body|', f'body^{t}|'), column, x, y, rgba, k)
                put_arms(tpx, column, f'^{t}')
            put_arms(px, column)
            for (x, y), (k, rgba) in WORN.child(px, stand_px, view, dy, seated).items():
                if k in BODY: put(BODY[k].replace('body|', 'body:child|'), column, x, y, rgba, k)
    # 183f: the idle poses, from art/person3/poses.png (tools/sprites/pose_draft.py: a row per pose, columns down, up,
    # right, left). A pose is what it changes on the standing farmer (the left view: the right one's changes mirrored
    # onto the drawn left). What it raises above the collar is the reach part, drawn over the head (data/people.js
    # over), so a hand at the ear is in front of the hair. Outfits lose what the pose moved, and an outfit that covered
    # the moved arm takes its sleeve. The child keeps its stand.
    import pose_draft as PD
    poses_art = Image.open(os.path.join(ART, 'poses.png')).convert('RGBA')
    first = columns
    columns += len(POSES) * len(VIEWS)
    pose_col = lambda p, v: first + POSES.index(p) * len(VIEWS) + v
    umbrella_hand = {}
    POSE_PART = {PD.COL[k]: part for part, ks in {'ink': 'KgG', 'skin': 'Sso', 'shirt': 'Ccd', 'pants': 'p'}.items() for k in ks}
    for p in POSES:
        for v, view in enumerate(VIEWS):
            src = 'right' if view == 'left' else view
            base, art = cell(body, 0, ART_ROW[src]), cell(poses_art, PD.VIEWS.index(src), PD.ROWS.index(p))
            moved = {(x, y): art.getpixel((x, y)) for x in range(W) for y in range(H) if art.getpixel((x, y)) != base.getpixel((x, y))}
            if view == 'left': moved = {(W - 2 - x, y): c for (x, y), c in moved.items()}   # 188: the left view's mirror column
            column, stand_px = pose_col(p, v), fr[view][0][0]
            px = {q: kc for q, kc in stand_px.items() if q not in moved}
            for (x, y), c in moved.items():   # the arm's pixels by the pose palette (the brass watch is drawn as is, like ink)
                if c[3]: px[(x, y)] = (POSE_PART.get(c[:3]) or SPLIT.part(c, max(y, NECK), ART_ROW[view], x), c)
            for (x, y), (k, rgba) in px.items():
                if k in BODY: put(f'reach|{k}' if (x, y) in moved and y < NECK else BODY[k], column, x, y, rgba, k)
            if p == 'umbrella':
                fist = sorted(q for q, c in moved.items() if c[3] and c[:3] != PD.COL['o'] and px.get(q, ('',))[0] == 'skin')
                top_row = min(y for x, y in fist)
                xs = [x for x, y in fist if y == top_row]
                umbrella_hand[view] = [min(xs, key=lambda x: abs(x + .5 - CX)) - CX, top_row + 1 - H]
            for (kind, style), views in styles.items():
                for (x, y), (k, rgba) in views.get(view, {}).items(): put(f'{kind}:{style}|{k}', column, x, y, rgba, k)
            for part, views in hairs.items():
                for (x, y), (k, rgba) in views[view].items(): put(f'{part}|{k}', column, x, y, rgba, k)
            lines = WORN.frame_lines(px, 0)
            for part, views in {**under, **hats, **worn}.items():
                for (x, y), (k, rgba) in views[view].items(): put(f'{part}|{k}', column, x, y, rgba, tint(part, k) if part in hats or part in worn else k)
                if part.startswith('gear:'):
                    for t in TYPES:
                        for (x, y), (k, rgba) in WORN.typed(views[view], t, lines, view, False).items(): put(f'{part}^{t}|{k}', column, x, y, rgba, tint(part, k))
            sleeve = [q for q, c in moved.items() if c[3] and px[q][0] == 'shirt' and q[1] >= NECK]   # above the collar it is the reach part's
            letter = {q: PD.LETTER.get(moved[q][:3], 'C') for q in sleeve}
            torso = {q for q in sleeve if view in ('left', 'right') and PD.torso_side(q if view == 'right' else (W - 2 - q[0], q[1]), letter[q])}
            for part, views in dressed.items():
                was = views[view][0]
                opx = {q: kc for q, kc in was.items() if q not in moved}
                covered = [kc for q, kc in was.items() if q in moved and q[1] >= NECK and kc[0] not in ('ink', 'skin')]
                spec, cloth = (WORN.SHIRTS.SHIRTS.get(part[4:]), 'shirt') if part.startswith('top:') else (WORN.JACKETS.JACKETS.get(part[7:]), 'acc')
                legwear = WORN.LEGWEAR.LEGWEAR.get(part[7:])
                if part.startswith('shoes:'): pass   # 265: no pose moves the feet
                elif legwear:   # 252: nothing on the legs has a sleeve: a dress bares the arm, the rest leave it the shirt's
                    for q in moved:
                        if q in was and (q[0] in (7, 16) if view in ('down', 'up') else q in torso): opx[q] = was[q]
                        elif q in letter and 'arms' in legwear:
                            k, c = WORN.LEGWEAR.moved(legwear, letter[q], q in torso); opx[q] = (k, c + (255,))
                elif spec and spec.get('bare'):   # 251: no sleeves: the arm is the shirt's; the body it hung over is the jacket's
                    for q in moved:
                        if q in was and (q[0] in (7, 16) if view in ('down', 'up') else q in torso): opx[q] = was[q]
                        elif q in torso and not spec.get('bib'): opx[q] = (cloth, WORN.SHIRTS.moved_colour(spec, letter[q], False) + (255,))
                elif spec:   # 249: a shirt goes by the pose's own shading
                    # the torso where the arm hung is painted in the body's own colour, so it is no change to the body, but
                    # the shirt's cuff was there
                    bared = {} if view in ('down', 'up') else {(x if view == 'right' else W - 2 - x, y): k for (x, y), k in PD.POSES[p]['right'].items()
                             if k in 'Ccd' and y >= NECK and art.getpixel((x, y)) == base.getpixel((x, y)) == PD.COL[k] + (255,)}
                    for q, k in bared.items():
                        if px.get(q, ('',))[0] == 'shirt': opx[q] = (cloth, WORN.SHIRTS.moved_colour(spec, k, False) + (255,))
                    for q in sleeve:
                        c = WORN.SHIRTS.moved_colour(spec, letter[q], q not in torso)
                        opx[q] = ('sleeve' if c in WORN.SHIRTS.SLEEVE.values() else cloth, c + (255,))
                elif covered:   # the outfit had the arm: its sleeve goes where the arm went, in its own tones
                    tones = sorted((kc[1] for kc in was.values() if kc[0] == covered[0][0]), key=lum)
                    tone = {'d': tones[0], 'c': tones[len(tones) // 4], 'C': tones[len(tones) // 2]}   # 249: its own line, shade and middle
                    for q in sleeve: opx[q] = (covered[0][0], tone[letter[q]])
                for t in [''] + TYPES:
                    tpx = opx if not t else WORN.typed(opx, t, lines, view, False)
                    for (x, y), (k, rgba) in tpx.items(): put(f'{part}{"^" + t if t else ""}|{k}', column, x, y, rgba, tint(part, k))
            up = {q for q in moved if q in px and q[1] < NECK}
            for t in [''] + TYPES:   # 249: each body type raises its own arm, over the head, from where its shoulder is
                T, low = f'^{t}' if t else '', {q: v for q, v in px.items() if q not in up}
                place = lambda part: raise_typed(part, t, lines, view, WORN) if t else part
                if t:
                    for (x, y), (k, rgba) in WORN.typed(low, t, lines, view, False).items():
                        if k in BODY: put(BODY[k].replace('body|', f'body{T}|'), column, x, y, rgba, k)
                    for (x, y), (k, rgba) in place({q: px[q] for q in up}).items():
                        if k in BODY: put(f'reach{T}|{k}', column, x, y, rgba, k)
                put_arms(WORN.typed(low, t, lines, view, False) if t else low, column, T)
                for kind, got in arm_parts({q: px[q] for q in up}, {q: moved[q] for q in up}).items():
                    for (x, y), (k, rgba) in place(got).items(): put(f'reach:{kind}{T}|{k}', column, x, y, rgba, 'skin')
            for (x, y), (k, rgba) in WORN.child(stand_px, stand_px, view, 0, False).items():
                if k in BODY: put(BODY[k].replace('body|', 'body:child|'), column, x, y, rgba, k)
    WORN_SUB = ['eye', 'skin', 'shirt', 'sleeve', 'pants', 'shoes', 'acc', 'scarf', 'jewel', 'bag', 'hat', 'band', 'ink']
    bodies = [b.replace('body|', f'body{t}|') for t in [f'^{t}' for t in TYPES] + [':child'] for b in BODY.values()]
    worn_parts = [*dressed, *[f'{p}^{t}' for p in dressed for t in TYPES], 'gear:bag', *[f'gear:bag^{t}' for t in TYPES],
                  *[p for p in worn if not p.startswith('gear:')], *hats]
    order = list(BODY.values()) + [b for b in bodies if b in bands] + [f'reach{t}|{k}' for t in [''] + [f'^{t}' for t in TYPES] for k in BODY if f'reach{t}|{k}' in bands] \
        + [b for a in ('short', 'mittens') for t in [''] + [f'^{t}' for t in TYPES] for b in (f'reach:{a}{t}|skin', f'reach:{a}{t}|scarf') if b in bands] \
        + [f'{kind}:{style}|{k}' for kind, style in FACES for k in SUB if f'{kind}:{style}|{k}' in bands] \
        + [f'{part}|{k}' for part in [*hairs, *under] for k in HAIR_SUB if f'{part}|{k}' in bands] \
        + [f'{part}|{k}' for part in worn_parts for k in WORN_SUB if f'{part}|{k}' in bands] \
        + [b for k in ('short', 'mittens') for t in [''] + [f'^{t}' for t in TYPES] for b in (f'arms:{k}{t}|skin', f'arms:{k}{t}|scarf') if b in bands]
    img = Image.new('RGBA', (W * columns, H * len(order)), (0, 0, 0, 0))
    for n, band in enumerate(order):
        for column, px in bands[band].items():
            for (x, y), c in px.items(): img.putpixel((column * W + x, n * H + y), c)
    # 370: each band is saved cut to what it draws (nearly all of a 24 x 32 frame is empty) and the bands are fitted together
    # in pages (person3-0.png, ...) at most PAGE_H tall; the layout's cuts say where each went. 183f: pages, so no single
    # image passes a phone's texture or decode limits; render/sheets.js loads them as one sheet.
    cuts, heights = fit([cut_of(bands[band]) for band in order], columns)
    pages, sha = [], hashlib.sha1()
    for p, tall in enumerate(heights):
        page = Image.new('RGBA', (W * columns, tall), (0, 0, 0, 0))
        for n, (on, x, y, w, h, left, top) in enumerate(cuts):
            if on != p: continue
            for c in range(columns):
                page.paste(img.crop((c * W + left, n * H + top, c * W + left + w, n * H + top + h)), (x + c * w, y))
        name = f'{path[:-4]}-{p}.png'
        page.save(name, optimize=True)
        sha.update(open(name, 'rb').read()); pages.append(os.path.basename(name)[:-4])
    for old in glob.glob(f'{path[:-4]}-*.png'):   # a page no longer needed
        if os.path.basename(old)[:-4] not in pages: os.remove(old)
    rev = sha.hexdigest()[:8]
    stand_col = {view: col(v, 0) for v, view in enumerate(VIEWS)}
    hands = {view: [hand_points(fr[view][c][0], view in ('left', 'right')) for c in range(STEPS)] for view in VIEWS}
    body_hands = {t: {view: [hand_points(WORN.typed(fr[view][c][0], t, WORN.frame_lines(*fr[view][c]), view, False), view in ('left', 'right'))
                             for c in range(STEPS)] for view in VIEWS} for t in TYPES}
    body_hands['child'] = {view: [hand_points(WORN.child(fr[view][c][0], fr[view][0][0], view, fr[view][c][1], False), view in ('left', 'right'))
                                  for c in range(STEPS)] for view in VIEWS}
    umbrella_hand['left'] = [W - 2 - 2 * CX - umbrella_hand['right'][0], umbrella_hand['right'][1]]   # 183f: the mirror, whichever way a tie rounds; 188: about the left view's own column
    def type_umbrella(t):   # 183f: a body type's umbrella fist, moved as its hanging hands are from the adult's
        out = {}
        for view, (ux, uy) in umbrella_hand.items():
            a, b = hands[view][0], body_hands[t][view][0]
            out[view] = [ux + round(sum(q[0] - p[0] for p, q in zip(a, b)) / 2), uy + round(sum(q[1] - p[1] for p, q in zip(a, b)) / 2)]
        return out
    bobs = [fr['down'][c][1] for c in range(STEPS)]
    A = anchors({**stand, 'down': {**stand['down'], **hairs['hair:short']['down']}}); A['seat'] = fr['down'][SEAT_COL][1]
    # 183f: the top row of each hair style and hat (any view, from the feet), so the umbrella's canopy sits just over
    # what is on the head rather than over the frame's top
    A['crowns'] = {part: min(y for v in views.values() for (x, y) in v) - H for part, views in {**hairs, **hats}.items()
                   if part.split(':')[0] in ('hair', 'hat') and '@' not in part and any(views.values())}
    # 183f: the talk box's portrait crop [x, y, w, h] from the feet: a square, 4x into its 80px frame, from just under
    # the collar up past the top hat (a pointed hat's tip is cut, as the small sheet cut its hats' top row)
    A['portrait'] = [-10, A['shoulders'] - H + 2 - 20, 20, 20]
    A['crowns']['head'] = min(y for (x, y) in fr['down'][0][0]) - H   # the head itself, bald or under thin hair
    kinds = {}
    for kind, style in FACES: kinds.setdefault(kind, []).append(style)
    data = {'sheet': 'person3', 'rev': rev, 'pages': pages, 'w': W, 'h': H, 'columns': columns, 'origin': [-CX, -H],
            'dirs': {'down': 0, 'up': 1, 'left': 2, 'right': 3}, 'full': True, 'faceOver': True,
            'seated': {view: col(v, STEPS) for v, view in enumerate(VIEWS)},
            'poses': {p: {view: pose_col(p, v) for v, view in enumerate(VIEWS)} for p in POSES},   # 183f
            'poseHands': {'umbrella': umbrella_hand},
            'steps': STEPS, 'bobs': bobs, 'walk': [1, 2, 3, 4], 'hatLine': 0, 'anchors': A,
            'styles': {'hair': sorted(n for n in HAIR_ROWS[1:] if ':' not in n),
                       'beard': sorted(n.split(':')[1] for n in HAIR_ROWS if n.startswith('beard:')), **{k: sorted(v) for k, v in kinds.items()},
                       **worn_styles(order), 'tone': TONES, 'body': list(TYPES)},   # 183f: every kind, the small sheet's list retired
            'fallback': {'eyes': 'round'},   # data/people.js: a style not drawn yet
            'openHats': WORN.OPEN_HATS,   # 183e: hats drawn over the whole hair on this sheet (no @hat trim)
            'bodies': {'adult': {'dy': 0, 'bob': True}, 'child': {'dy': WORN.CHILD.CHILD_DY, 'bob': False},
                       **{t: {'dy': {'tall': -2, 'petite': 2}.get(t, 0), 'bob': True, 'poseHands': {'umbrella': type_umbrella(t)}} for t in TYPES}},
            'hands': {'adult': hands, **body_hands},
            'layers': order,
            'cuts': cuts}   # 370
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/person_full.py (do not edit by hand): the layout of assets/sprites/person3-*.png (pages of one sheet).\n')
        f.write('// Full-colour art (183b): bands hold greys recoloured by gradient map (render/ramp.js), the ink layer as drawn.\n')
        f.write('// Frames w x h, the feet at -origin; columns: dirs x steps, a seated frame per dir, then the idle poses (dirs each).\n')
        f.write('export const PERSON3 = ' + json.dumps(data) + ';\n')
    print(len(order), 'bands,', img.width, 'x', img.height)

if __name__ == '__main__':
    os.chdir(ROOT)
    build()
