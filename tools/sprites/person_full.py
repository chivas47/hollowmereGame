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
# the body types come from tools/sprites/person3_worn.py. Not drawn yet (fall back in data/people.js): the idle poses
# (the stand).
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
SEAT_COL = 4                                 # art/person3/body.png's seated column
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
HAIR_SUB = ['skin', 'hair', 'beard', 'ink']   # a hair style's or beard's layers, bottom to top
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

def bald(im, stand, scalp, dy):
    """183d: a frame with its head (dy rows lower than the stand's) swapped for the scalp's: each pixel the scalp
    changes, where the frame still shows the stand's own pixel (a hand in front of the head stays)."""
    im = im.copy()
    for y in range(H):
        for x in range(W):
            s, t = scalp.getpixel((x, y)), stand.getpixel((x, y))
            if s != t and y + dy < H and im.getpixel((x, y + dy)) == t: im.putpixel((x, y + dy), s)
    return im

def frames_of(body, hair):
    """{view: [(frame px, head dy)] for stand, step a, pass, step b, seated}, the head bald (hair.png's scalp)."""
    out = {}
    for view in VIEWS:
        row = [cell(body, c, ART_ROW[view]) for c in range(SEAT_COL + 1)]
        t0, scalp = top(row[0]), cell(hair, ART_ROW[view], 0)
        new = {(x, y) for x in range(W) for y in range(H) if scalp.getpixel((x, y)) != row[0].getpixel((x, y))}
        out[view] = []
        for im in row:
            dy = top(im) - t0
            px = split_frame(bald(im, row[0], scalp, dy), view, dy)
            # no hair is left on a bald head: what the scalp drew there is skin; a 'hair' pixel it kept is a lash or a
            # glint of the eye Nuno drew in the hair's shades, kept as drawn
            out[view].append(({(x, y): ((('skin' if (x, y - dy) in new else 'ink') if k == 'hair' else k), c)
                               for (x, y), (k, c) in px.items()}, dy))
    return out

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
    out = {}
    for r, (kind, style) in enumerate(FACES):
        out[(kind, style)] = {}
        for i, view in enumerate(FACE_VIEWS):
            im, v = cell(faces, i, r), ART_ROW[view]
            keep = {(x, y) for x in range(W) for y in range(H) if im.getpixel((x, y)) != base[view].getpixel((x, y))}
            if kind == 'eyes': keep |= round_eye[view]
            px = {}
            for x, y in keep:
                p = im.getpixel((x, y))
                if p[3]: px[(x, y)] = (face_layer(kind, SPLIT.part(p, min(y, 22), v, x)), p)
            out[(kind, style)][view] = px
    return out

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
    body, faces = Image.open(os.path.join(ART, 'body.png')), Image.open(os.path.join(ART, 'faces.png'))
    hair = Image.open(os.path.join(ART, 'hair.png')).convert('RGBA')
    fr = frames_of(body, hair)
    stand = {view: fr[view][0][0] for view in VIEWS}
    hairs = hair_styles(hair)
    grey = greys({**stand, 'short': hairs['hair:short']['down']})   # the hair's range: the short hair, as Nuno drew it
    grey['brow'] = grey['beard'] = grey['hair']   # brows and beards are hair-coloured unless a look names their colour
    styles = face_styles(faces, stand)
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
    dressed = WORN.outfits(body.convert('RGBA'))
    tint = lambda part, k: k if k in ('ink', 'skin') else f'{part}~{k}'   # each worn part's grey from its own range
    seen = {}
    for part, views in {**hats, **worn}.items():
        for view, px in views.items(): seen[f'{part}|{view}'] = {q: (tint(part, k), c) for q, (k, c) in px.items()}
    for part, views in dressed.items():
        for view, cols in views.items():
            for c, px in enumerate(cols): seen[f'{part}|{view}|{c}'] = {q: (tint(part, k), rgba) for q, (k, rgba) in px.items()}
    grey.update({k: f for k, f in greys(seen).items() if '~' in k})
    TYPES = WORN.TYPES.TYPES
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
                for (x, y), (k, rgba) in WORN.typed(px, t, lines, view, seated).items():
                    if k in BODY: put(BODY[k].replace('body|', f'body^{t}|'), column, x, y, rgba, k)
            for (x, y), (k, rgba) in WORN.child(px, stand_px, view, dy, seated).items():
                if k in BODY: put(BODY[k].replace('body|', 'body:child|'), column, x, y, rgba, k)
    WORN_SUB = ['skin', 'shirt', 'pants', 'acc', 'scarf', 'jewel', 'bag', 'hat', 'band', 'ink']
    bodies = [b.replace('body|', f'body{t}|') for t in [f'^{t}' for t in TYPES] + [':child'] for b in BODY.values()]
    worn_parts = [*dressed, *[f'{p}^{t}' for p in dressed for t in TYPES], 'gear:bag', *[f'gear:bag^{t}' for t in TYPES],
                  *[p for p in worn if not p.startswith('gear:')], *hats]
    order = list(BODY.values()) + [b for b in bodies if b in bands] \
        + [f'{kind}:{style}|{k}' for kind, style in FACES for k in SUB if f'{kind}:{style}|{k}' in bands] \
        + [f'{part}|{k}' for part in [*hairs, *under] for k in HAIR_SUB if f'{part}|{k}' in bands] \
        + [f'{part}|{k}' for part in worn_parts for k in WORN_SUB if f'{part}|{k}' in bands]
    img = Image.new('RGBA', (W * columns, H * len(order)), (0, 0, 0, 0))
    for n, band in enumerate(order):
        for column, px in bands[band].items():
            for (x, y), c in px.items(): img.putpixel((column * W + x, n * H + y), c)
    img.save(path, optimize=True)
    rev = hashlib.sha1(open(path, 'rb').read()).hexdigest()[:8]
    stand_col = {view: col(v, 0) for v, view in enumerate(VIEWS)}
    hands = {view: [hand_points(fr[view][c][0]) for c in range(STEPS)] for view in VIEWS}
    body_hands = {t: {view: [hand_points(WORN.typed(fr[view][c][0], t, WORN.frame_lines(*fr[view][c]), view, False))
                             for c in range(STEPS)] for view in VIEWS} for t in TYPES}
    body_hands['child'] = {view: [hand_points(WORN.child(fr[view][c][0], fr[view][0][0], view, fr[view][c][1], False))
                                  for c in range(STEPS)] for view in VIEWS}
    umbrella = {view: [hands[view][0][1 if view in ('down', 'right') else 0][0], hands[view][0][0][1] - 2] for view in VIEWS}
    bobs = [fr['down'][c][1] for c in range(STEPS)]
    A = anchors({**stand, 'down': {**stand['down'], **hairs['hair:short']['down']}}); A['seat'] = fr['down'][SEAT_COL][1]
    kinds = {}
    for kind, style in FACES: kinds.setdefault(kind, []).append(style)
    data = {'sheet': 'person3', 'rev': rev, 'w': W, 'h': H, 'columns': columns, 'origin': [-CX, -H],
            'dirs': {'down': 0, 'up': 1, 'left': 2, 'right': 3}, 'full': True, 'faceOver': True,
            'seated': {view: col(v, STEPS) for v, view in enumerate(VIEWS)},
            'poses': {p: dict(stand_col) for p in POSES},                # not drawn yet: the stand
            'poseHands': {'umbrella': umbrella},
            'steps': STEPS, 'bobs': bobs, 'walk': [1, 2, 3, 2], 'hatLine': 0, 'anchors': A,
            'styles': {'hair': sorted(n for n in HAIR_ROWS[1:] if ':' not in n),
                       'beard': sorted(n.split(':')[1] for n in HAIR_ROWS if n.startswith('beard:')), **{k: sorted(v) for k, v in kinds.items()}},
            'fallback': {'eyes': 'round'},   # data/people.js: a style not drawn yet
            'openHats': WORN.OPEN_HATS,   # 183e: hats drawn over the whole hair on this sheet (no @hat trim)
            'bodies': {'adult': {'dy': 0, 'bob': True}, 'child': {'dy': WORN.CHILD.CHILD_DY, 'bob': False},
                       **{t: {'dy': {'tall': -2, 'petite': 2}.get(t, 0), 'bob': True} for t in TYPES}},
            'hands': {'adult': hands, **body_hands},
            'layers': order}
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/person_full.py (do not edit by hand): the layout of assets/sprites/person3.png.\n')
        f.write('// Full-colour art (183b): bands hold greys recoloured by gradient map (render/ramp.js), the ink layer as drawn.\n')
        f.write('// Frames w x h, the feet at -origin; columns: dirs x steps, then a seated frame per dir (poses use the stand until drawn).\n')
        f.write('export const PERSON3 = ' + json.dumps(data) + ';\n')
    print(len(order), 'bands,', img.width, 'x', img.height)

if __name__ == '__main__':
    os.chdir(ROOT)
    build()
