# 183e: what the person3 sheet's people wear, read from Nuno's sheets for tools/sprites/person_full.py:
#   art/person3/hats.png      one hat per row (hat_draft.ROWS), columns down, up, right, left, each over the short hair
#                             with the hair inside the hat trimmed to the scalp. A hat's pixels are what differs from the
#                             short hair, less that trim; by colour (hat_draft.HATS): its ramp is the hat (the look's
#                             hat colour), its band's shades the band (the band colour), the rest ink.
#   art/person3/extras.png    one extra, jewel or the satchel per row (extras_draft.ROWS), drawn the same way. Frames,
#                             lenses, buckles and the cream beads are kept as drawn (ink); a scarf's wool is the
#                             scarf colour, a jewel's gold the jewel colour, the satchel's leather the bag colour.
#   art/person3/outfits/<name>.png   the farmer wearing it in every frame (body.png's layout): what differs from body.png.
#                             Trims and buttons (cream, brass) are ink, bare skin is skin, the cloth its outfit's layer.
#   art/person3/shirts/<name>.png    249: the same for a shirt (shirt_draft.SHIRTS): trims ink, the vest's sleeves a layer
#                             of their own (sleeve), the rest the shirt colour. Drawn under the outfits.
#   art/person3/footwear/<name>.png  265: the same for a pair of shoes (footwear_draft.FOOTWEAR): its ramp the shoe colour,
#                             bare toes skin, the rest (steel, embers, spikes) ink. Drawn over trousers, under a dress.
#   the child and the body types: the adult's bald frames cut and reshaped by child_draft and body_types_draft's rules,
#                             so whatever is worn on the body (outfits, the satchel) follows a body type the same way.
# Hats, extras and jewels are drawn at the stand and placed in every frame where the head is (its bob and seat); the
# satchel and the scarf move with the body the same way, as the whole figure bobs on this sheet.
import os
from PIL import Image
import person_full as P
import hat_draft as HATS, extras_draft as EXTRAS, outfit_draft as OUTFITS, shirt_draft as SHIRTS, jacket_draft as JACKETS, legwear_draft as LEGWEAR, footwear_draft as FOOTWEAR, body_types_draft as TYPES, child_draft as CHILD

W, H = P.W, P.H
ART = os.path.join(P.ROOT, 'art', 'person3')
HAT_LINE = 16   # under a hat the hair keeps only its rows from here down (no hat on this sheet shows hair above it)
OPEN_HATS = ['garland', 'wreath', 'hood']   # drawn over the whole hair: a wreath sits on it, a hood shows the fringe
# each outfit's cloth: the look colour its band is tinted to (data/people.js personParts: a coat's shirt band takes acc)
OUTFIT_LAYER = {'dress': 'shirt', 'coat': 'shirt', 'cardigan': 'acc', 'apron': 'acc',
                **{n: s['layer'] for n, s in LEGWEAR.LEGWEAR.items()}, 'vest': 'acc', 'downcoat': 'acc', 'frostcoat': 'acc'}
EXTRA_PART = {'glasses': 'extra', 'glasses-square': 'extra', 'sunglasses': 'extra', 'monocle': 'extra', 'scarf': 'extra',
              'studs': 'jewel', 'drops': 'jewel', 'hoops': 'jewel', 'chain': 'jewel', 'pendant': 'jewel', 'beads': 'jewel',
              'satchel': 'gear'}
EXTRA_LAYER = {'scarf': ('scarf', 'DM L'), 'satchel': ('bag', 'DML'), 'studs': ('jewel', 'gGc'), 'drops': ('jewel', 'gGc'),
               'hoops': ('jewel', 'gGc'), 'chain': ('jewel', 'gGc'), 'pendant': ('jewel', 'gGc'), 'beads': ('jewel', 'Gc')}   # tinted letters
SKIN_ADDED = {(246, 196, 180), (222, 158, 140), (176, 104, 96)}   # bare skin the outfit drafts paint (shins, forearms)

def diff(im, base, skip=None):
    """{(x, y): rgba} where im differs from base (and, given skip, from skip too: a trim back to the scalp)"""
    out = {}
    for y in range(H):
        for x in range(W):
            p = im.getpixel((x, y))
            if p != base.getpixel((x, y)) and p[3] and not (skip and p == skip.getpixel((x, y))): out[(x, y)] = p
    return out

def hats():
    """{f'hat:{name}': {view: {(x, y): (layer, rgba)}}}"""
    sheet = Image.open(os.path.join(ART, 'hats.png')).convert('RGBA')
    hair = Image.open(os.path.join(ART, 'hair.png')).convert('RGBA')
    short = P.HAIR_ROWS.index('short')
    out = {}
    for r, name in enumerate(HATS.ROWS):
        for view in P.VIEWS:
            c = P.ART_ROW[view]
            px = diff(P.cell(sheet, c, r), P.cell(hair, c, short), P.cell(hair, c, 0))
            out.setdefault(f'hat:{name}', {})[view] = {q: (HATS.layer(name, p[:3]), p) for q, p in px.items()}
    return out

def under_hat(hairs):
    """{f'{part}@hat': {view: px}}: each hair style trimmed for a hat (its rows from HAT_LINE down)"""
    return {f'{part}@hat': {view: {q: v for q, v in px.items() if q[1] >= HAT_LINE} for view, px in views.items()}
            for part, views in hairs.items() if part.startswith('hair:')}

def extras():
    """{part: {view: {(x, y): (layer, rgba)}}} for every extra, jewel and the satchel (gear:bag)"""
    sheet = Image.open(os.path.join(ART, 'extras.png')).convert('RGBA')
    hair = Image.open(os.path.join(ART, 'hair.png')).convert('RGBA')
    short = P.HAIR_ROWS.index('short')
    out = {}
    for r, name in enumerate(EXTRAS.ROWS):
        layer, letters = EXTRA_LAYER.get(name, ('ink', ''))
        tinted = {EXTRAS.COLOURS[name][k] for k in letters if k in EXTRAS.COLOURS[name]}
        part = 'gear:bag' if name == 'satchel' else f'{EXTRA_PART[name]}:{name}'
        for view in P.VIEWS:
            c = P.ART_ROW[view]
            px = diff(P.cell(sheet, c, r), P.cell(hair, c, short))
            out.setdefault(part, {})[view] = {q: (layer if p[:3] in tinted else 'eye' if P.SPLIT.PAINT.get(p[:3], ('', ''))[1] == 'eye' else 'ink', p) for q, p in px.items()}   # 188
    return out

def outfits(body):
    """{f'outfit:{name}': {view: [px per column]}} from art/person3/outfits/<name>.png"""
    skin = {p[:3] for v in P.VIEWS for c in range(P.SEAT_COL + 1)
            for p, k in [(P.cell(body, c, P.ART_ROW[v]).getpixel(q), k) for q, (k, _) in
                         P.split_frame(P.cell(body, c, P.ART_ROW[v]), v, 0).items()] if k == 'skin'}
    out = {}
    for name in [*OUTFITS.OUTFITS, *JACKETS.JACKETS, *LEGWEAR.LEGWEAR]:
        path = os.path.join(ART, 'outfits', f'{name}.png')
        if not os.path.exists(path): continue
        sheet, main = Image.open(path).convert('RGBA'), OUTFIT_LAYER[name]
        for view in P.VIEWS:
            r = P.ART_ROW[view]
            cols = []
            for c in range(P.SEAT_COL + 1):
                px = diff(P.cell(sheet, c, r), P.cell(body, c, r))
                cols.append({q: ('ink' if p[:3] in (OUTFITS.CREAM, OUTFITS.BRASS, *SHIRTS.FIXED.values(), *LEGWEAR.RIBBON.values()) or P.lum(p) < 26 else
                                 'skin' if p[:3] in skin | SKIN_ADDED else main, p) for q, p in px.items()})
            out.setdefault(f'outfit:{name}', {})[view] = cols
    return out

def shirts(body):
    """249: {f'top:{name}': {view: [px per column]}} from art/person3/shirts/<name>.png"""
    fixed, sleeve, out = set(SHIRTS.FIXED.values()), set(SHIRTS.SLEEVE.values()), {}
    for name in SHIRTS.SHIRTS:
        sheet = Image.open(os.path.join(ART, 'shirts', f'{name}.png')).convert('RGBA')
        out[f'top:{name}'] = {view: [{q: ('ink' if p[:3] in fixed or P.lum(p) < 26 else 'sleeve' if p[:3] in sleeve else 'shirt', p)
                                      for q, p in diff(P.cell(sheet, c, P.ART_ROW[view]), P.cell(body, c, P.ART_ROW[view])).items()}
                                     for c in range(P.SEAT_COL + 1)] for view in P.VIEWS}
    return out

def footwear(body):
    """265: {f'shoes:{name}': {view: [px per column]}} from art/person3/footwear/<name>.png"""
    out = {}
    for name, s in FOOTWEAR.FOOTWEAR.items():
        sheet = Image.open(os.path.join(ART, 'footwear', f'{name}.png')).convert('RGBA')
        kind = {**{c: 'shoes' for c in s['ramp']}, **{c: 'skin' for c in FOOTWEAR.SKIN.values()}}
        out[f'shoes:{name}'] = {view: [{q: (kind.get(p[:3], 'ink'), p) for q, p in diff(P.cell(sheet, c, P.ART_ROW[view]), P.cell(body, c, P.ART_ROW[view])).items()}
                                       for c in range(P.SEAT_COL + 1)] for view in P.VIEWS}
    return out

def frame_lines(px, dy):
    """the collar and the hips of a labelled frame whose head is dy rows lower than the stand's"""
    collar = CHILD.NECK + dy
    legs = [y for (x, y), (k, _) in px.items() if k == 'pants' and y >= collar]
    return collar, (min(legs) if legs else H)

def typed(px, t, lines, view, seated):
    return {q: v for q, v in TYPES.reshape(px, t, *lines, view, seated).items() if 0 <= q[0] < W and 0 <= q[1] < H}

def child(px, stand, view, dy, seated):
    """the child's frame (child_draft's rule) from the adult's labelled bald frame and stand"""
    out = {}
    head, n = (px, CHILD.NECK + dy) if seated else (stand, CHILD.NECK)
    for (x, y), v in head.items():
        if y < n and y + CHILD.CHILD_DY < H: out[(x, y + CHILD.CHILD_DY)] = v
    top = H - len(CHILD.KEEP)
    xs = [x for x in range(W) if view in ('right', 'left') or x not in CHILD.NARROW]
    off = (W - len(xs)) // 2 if view in ('down', 'up') else 0
    for i, sy in enumerate(CHILD.KEEP):
        src = min(sy + dy, H - 1)
        for j, x in enumerate(xs):
            if (x, src) not in px: continue
            q = (j + off if view in ('down', 'up') else x, top + i)
            if q not in out or i: out[q] = px[(x, src)]
    return out
