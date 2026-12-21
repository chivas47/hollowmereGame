# 183e: draft outfits for Nuno to repaint, drawn over every frame of art/person3/body.png (rows down, up, right,
# left; columns stand, step a, pass, step b, seated). Writes art/person3/outfits/<name>.png in body.png's layout, the
# farmer wearing the outfit in its draft colours; the game will recolour the cloth by brightness like the hats.
#   python3 tools/sprites/outfit_draft.py [name ...] [--force]
#
# An outfit is worked out from each frame's own parts (person3_split: shirt, pants, skin, shoes), so the steps and the
# seat follow the body Nuno drew: the shirt's pixels keep their shading in the outfit's ramp (dark, mid, lit), and
# cloth the outfit adds (a skirt over the legs) is shaded by the same ramp with a dark edge.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P

W, H = 24, 32
ROWS = ['down', 'up', 'right', 'left']   # body.png's rows
COLS = 5

# each outfit's ramp: outline, dark, mid, lit
COLOURS = {
    'dress': [(70, 28, 52), (128, 52, 92), (186, 84, 132), (232, 136, 176)],   # rose
    'coat': [(44, 30, 22), (86, 58, 38), (128, 88, 56), (176, 126, 82)],      # brown wool
    'cardigan': [(44, 24, 52), (84, 48, 98), (124, 78, 140), (170, 124, 184)],   # plum knit (sage sank into the grass, mustard into blond hair)
    'apron': [(96, 84, 72), (176, 164, 146), (222, 212, 192), (250, 246, 236)],   # unbleached canvas
    'skirt': [(64, 24, 20), (120, 44, 36), (170, 70, 56), (214, 110, 90)],   # brick red
    'shorts': [(70, 60, 34), (134, 116, 70), (180, 160, 104), (220, 204, 150)],   # khaki
    'vest': [(30, 30, 36), (58, 58, 68), (92, 92, 106), (136, 136, 152)],   # charcoal
    'overalls': [(24, 34, 60), (44, 66, 110), (70, 104, 160), (112, 150, 204)],   # denim
}
BRASS = (232, 184, 72)
CREAM = (250, 238, 214)   # collars and trims, kept as drawn

def lum(c): return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

def ramp(cols, t):
    """t 0..1 over the ramp's dark, mid, lit."""
    _, d, m, l = cols
    a, b, u = (d, m, t * 2) if t < .5 else (m, l, t * 2 - 1)
    return tuple(round(a[i] + (b[i] - a[i]) * u) for i in range(3))

NECK = 23   # the stand's first row below the chin: above it nothing is clothing (the split reads some hair as shirt)

def parts(im, view, dy=0):
    return {q: k for q, (k, _) in P.split_frame(im, view, 0).items() if k not in ('shirt', 'pants') or q[1] >= NECK + dy}

def shirt_tone(body, part='shirt'):
    """the brightness range of a part (the shirt) over every frame, so each of its pixels keeps its place in the ramp"""
    ls = []
    for r, view in enumerate(ROWS):
        for c in range(COLS):
            im = P.cell(body, c, r)
            ls += [lum(im.getpixel(q)) for q, k in parts(im, view, P.top(im) - P.top(P.cell(body, 0, r))).items()
                   if k == part]
    ls.sort()
    lo, hi = ls[len(ls) // 20], ls[-len(ls) // 20]
    return lambda p: max(0., min(1., (lum(p) - lo) / (hi - lo)))

def recolour_shirt(im, pt, cols, tone):
    for q, k in pt.items():
        if k == 'shirt': im.putpixel(q, ramp(cols, tone(im.getpixel(q))) + (255,))

def skirt(im, pt, cols, view, seated, depth=None, gap=(), pleats=True, stripe=None):
    """cloth from the waist (the first row of trousers) to the row above the feet, as wide as the body there and
    flaring a pixel at the hem; the legs under it hidden, the hem and sides edged dark. Seated: over the lap."""
    legs = [q for q, k in pt.items() if k == 'pants']
    if not legs: return
    w = min(y for _, y in legs)
    feet = [y for (x, y), k in pt.items() if k == 'shoes']
    h = (max(feet) - 1) if feet else H - 2   # 188: the planted foot's, so the hem does not jump on a step
    if seated: h = max(y for _, y in legs)
    if depth: h = min(h, w + depth - 1)   # a coat's tails stop above the feet
    body = [q for q, k in pt.items() if k in ('pants', 'shirt', 'ink', 'skin') and q[1] >= w - 1]
    for y in range(w, h + 1):
        row = [x for x, yy in body if yy == y] or [x for x, yy in body if yy == y - 1]
        if not row: continue
        f = 1 if (y == h and not seated) else 0
        x0, x1 = min(row) - f, max(row) + f
        if view in ('right', 'left') and not seated:   # in profile the skirt flares front and back
            hip = [x for x, yy in body if yy == w]   # 188: no wider than the hips and the flare, so a stride does not drag the hem out
            x0, x1 = max(min(row) - f, min(hip) - 1), min(max(row) + f, max(hip) + 1)
        for x in range(x0, x1 + 1):
            if x in gap: continue
            edge = x in (x0, x1) or y == h or x - 1 in gap or x + 1 in gap
            t = (.25 if edge else .85 if y == h - 1 else .6 if (x - x0) % 2 else .4) if pleats else (.25 if edge else .5)
            if stripe and y == h - 1 and not edge and (x - x0) % 2: t = None   # a stitched trim, every other pixel
            im.putpixel((x, y), (cols[0] if (edge and y == h) else stripe if t is None else ramp(cols, t)) + (255,))

def put(im, q, c):
    if 0 <= q[0] < W and 0 <= q[1] < H: im.putpixel(q, c + (255,))

def dress(im, pt, view, col, tone, dy):
    """the shirt in the dress's ramp with a round cream collar, short puffed sleeves over bare arms (front and back),
    a sash at the waist (a bow behind) and the pleated skirt"""
    cols = COLOURS['dress']; n = NECK + dy
    shirt = {q for q, k in pt.items() if k == 'shirt'}
    recolour_shirt(im, pt, cols, tone)
    skirt(im, pt, cols, view, col == 4)
    legs = [y for (x, y), k in pt.items() if k == 'pants']
    w = (min(legs) - 1) if legs else None
    if w is not None:
        for (x, y), k in pt.items():
            if y == w and k in ('shirt', 'ink'): put(im, (x, y), cols[1])
    if view in ('down', 'up'):
        for x, y in shirt:   # sleeves: puffed and lit on the shoulders, the arm bare below
            if x <= 5 or x >= 18:
                if y <= n + 2: put(im, (x, y), ramp(cols, .95 if y == n + 1 else .7))
                elif w is None or y < w: put(im, (x, y), im.getpixel((17, n + 3))[:3] if pt.get((17, n + 3)) == 'skin' else (246, 196, 180))
        for x in range(7, 17):   # the collar along the neck
            if (x, n) in shirt: put(im, (x, n), CREAM)
        if view == 'down':
            put(im, (9, n + 1), CREAM); put(im, (14, n + 1), CREAM)   # its two rounded points
        elif w is not None:   # the sash's bow at the back
            for x, c in ((10, cols[2]), (11, cols[3]), (12, cols[3]), (13, cols[2])): put(im, (x, w), c)
            put(im, (11, w + 1), cols[1]); put(im, (12, w + 1), cols[1])
    else:
        front = max(x for x, y in shirt if y == n) if any(y == n for _, y in shirt) else None
        if front is not None:
            for x in range(front - 2, front + 1):
                if (x, n) in shirt: put(im, (x, n), CREAM)
            if (front - 1, n + 1) in shirt: put(im, (front - 1, n + 1), CREAM)

def coat(im, pt, view, col, tone, dy):
    """a long coat over the shirt and trousers: open down the front (the shirt shows) with lit lapels and brass
    buttons, full sleeves, tails over the thighs to above the knee; from behind a vent up the tails"""
    cols = COLOURS['coat']; n = NECK + dy
    shirt = {q for q, k in pt.items() if k == 'shirt'}
    legs = [y for (x, y), k in pt.items() if k == 'pants']
    w = min(legs) if legs else H
    if view == 'down': opening = {(x, y) for x, y in shirt if 10 <= x <= 13 and y >= n}
    elif view in ('right', 'left'):
        fx = {y: (max if view == 'right' else min)(x for x, yy in shirt if yy == y) for _, y in shirt}
        opening = {(fx[y], y) for y in fx if y >= n + 1}
    else: opening = set()
    for q in shirt - opening: put(im, q, ramp(cols, tone(im.getpixel(q))))
    if view == 'down':
        for y in range(n, w):   # lapels lit down to the chest, then the coat's edge
            for x in (9, 14):
                if (x, y) in shirt: put(im, (x, y), ramp(cols, .95) if y <= n + 2 else ramp(cols, .2))
        for y in (n + 3, n + 5):
            for x in (8, 15):
                if (x, y) in shirt: put(im, (x, y), BRASS)
    elif view in ('right', 'left'):
        for y in range(n + 1, w):
            q = (fx[y] - (1 if view == 'right' else -1), y) if y in fx else None
            if q and q in shirt: put(im, q, ramp(cols, .95 if y <= n + 2 else .2))
    gap = set(range(10, 14)) if view == 'down' else set()
    skirt(im, pt, cols, view, col == 4, depth=2, gap=gap, pleats=False)
    if view == 'up':
        for y in range(w, w + 2): put(im, (11, y), cols[0])

def overalls(im, pt, view, col, tone, dy):
    """denim trousers with a bib over the chest on two straps (brass buttons where they meet it), a stitched pocket on
    the bib; from behind the straps cross the back to the waistband"""
    cols = COLOURS['overalls']; n = NECK + dy
    shirt = {q for q, k in pt.items() if k == 'shirt'}
    legs = [y for (x, y), k in pt.items() if k == 'pants']
    w = min(legs) if legs else H
    den = lambda q, t=None: put(im, q, ramp(cols, tone(im.getpixel(q)) if t is None else t))
    for q, k in pt.items():
        if k == 'pants': put(im, q, ramp(cols, PANTS(im.getpixel(q))))
    band = [q for q in shirt if q[1] == w - 1]
    if view == 'down':
        for q in shirt:
            if 8 <= q[0] <= 15 and q[1] >= n + 2: den(q)
        for q in band: den(q, .3)
        for x in (8, 15):
            for y in (n, n + 1):
                if (x, y) in shirt: den((x, y), .55)
            if (x, n + 2) in shirt: put(im, (x, n + 2), BRASS)
        for x in range(10, 14):   # the pocket's stitched top and sides
            if (x, n + 3) in shirt: put(im, (x, n + 3), cols[1])
        for x in (10, 13):
            if (x, n + 4) in shirt: put(im, (x, n + 4), cols[1])
    elif view == 'up':
        for q in band: den(q, .3)
        for y in range(n, w - 1):
            for x in (9, 14):
                if (x, y) in shirt: den((x, y), .55)
        for x in range(10, 14):
            if (x, n + 2) in shirt: den((x, n + 2), .45)
    else:
        sgn = 1 if view == 'right' else -1
        fx = {y: (max if view == 'right' else min)(x for x, yy in shirt if yy == y) for _, y in shirt}
        for y in range(n + 2, w):
            for d in range(3):
                q = (fx[y] - sgn * d, y) if y in fx else None
                if q and q in shirt: den(q)
        for q in band: den(q, .3)
        if n in fx:
            for y in (n, n + 1):
                q = (fx[n] - sgn * 2, y)
                if q in shirt: den(q, .55)
            q = (fx.get(n + 2, fx[n]) - sgn * 2, n + 2)
            if q in shirt: put(im, q, BRASS)

def cardigan(im, pt, view, col, tone, dy):
    """a knit cardigan to the waist over the shirt: a V neck opening to a straight front, a lit button band with cream
    buttons on one side, a ribbed hem and cuffs, the knit's stitches in a light checker"""
    cols = COLOURS['cardigan']; n = NECK + dy
    shirt = {q for q, k in pt.items() if k == 'shirt'}
    legs = [y for (x, y), k in pt.items() if k == 'pants']
    w = min(legs) if legs else H
    if view == 'down':
        opening = {(x, y) for x, y in shirt if (9 <= x <= 14 and y == n) or (10 <= x <= 13 and y > n)}
    elif view in ('right', 'left'):
        fx = {y: (max if view == 'right' else min)(x for x, yy in shirt if yy == y) for _, y in shirt}
        opening = {(fx[y], y) for y in fx if y >= n}
    else: opening = set()
    for q in shirt - opening:
        t = tone(im.getpixel(q)) + (.06 if (q[0] + q[1]) % 2 else -.06)   # the knit
        put(im, q, ramp(cols, max(0, min(1, t))))
    for (x, y) in shirt - opening:   # the ribbed hem along the waist
        if y == w - 1: put(im, (x, y), ramp(cols, .7 if x % 2 else .3))
    if view == 'down':
        for y in range(n + 1, w - 1):
            for x in (9, 14):
                if (x, y) in shirt: put(im, (x, y), ramp(cols, .9))
        for y in (n + 2, n + 4):
            if (9, y) in shirt: put(im, (9, y), CREAM)
        for y in range(n + 2, w):   # cuffs: the sleeves' last row ribbed
            for x in (4, 5, 18, 19):
                if (x, y) in shirt and (x, y + 1) not in shirt: put(im, (x, y), ramp(cols, .7 if x % 2 else .3))
    elif view in ('right', 'left'):
        sgn = 1 if view == 'right' else -1
        for y in range(n, w - 1):
            q = (fx[y] - sgn, y) if y in fx else None
            if q and q in shirt: put(im, q, CREAM if y in (n + 2, n + 4) else ramp(cols, .9))

def apron(im, pt, view, col, tone, dy):
    """a canvas apron over whatever is worn: a bib on a neck strap, tied at the waist, its skirt over the thighs with a
    pocket; from behind only the ties show (a bow at the waist, the strap round the neck)"""
    cols = COLOURS['apron']; n = NECK + dy
    shirt = {q for q, k in pt.items() if k == 'shirt'}
    body = {q for q, k in pt.items() if k in ('shirt', 'pants', 'ink', 'skin')}
    legs = [y for (x, y), k in pt.items() if k == 'pants']
    w = min(legs) if legs else H
    feet = [y for (x, y), k in pt.items() if k == 'shoes']
    h = min(w + 1, (max(feet) - 1) if feet else H - 2)
    ties = cols[1]
    if view == 'down':
        for y in range(n + 1, h + 1):
            x0, x1 = (9, 14) if y < w else (8, 15)
            for x in range(x0, x1 + 1):
                if y < w and (x, y) not in shirt: continue
                edge = x in (x0, x1) or y == h
                put(im, (x, y), cols[0] if (y == h and y >= w) else ramp(cols, .3 if edge else .6 if y < w else .5))
        for x in (9, 14):
            if (x, n) in shirt: put(im, (x, n), ties)
        for x, y in shirt:   # the ties round the waist, under the arms
            if y == w - 1 and 6 <= x <= 17 and not 9 <= x <= 14: put(im, (x, y), ties)
        for x in (10, 11, 12, 13):   # the pocket's stitched top on the skirt
            if h > w: put(im, (x, w), ramp(cols, .25 if x in (10, 13) else .9))
    elif view == 'up':
        for x, y in shirt:
            if y == w - 1 and 6 <= x <= 17: put(im, (x, y), ties)
        for x, c in ((10, cols[2]), (11, cols[3]), (12, cols[3]), (13, cols[2])): put(im, (x, w - 1), c)
        put(im, (11, w), ties); put(im, (12, w), ties)
        for x in range(9, 15):
            if (x, n) in shirt: put(im, (x, n), ties)
    else:
        sgn = 1 if view == 'right' else -1
        fx = {}
        for x, y in body:
            if y >= n + 1 and y <= h: fx[y] = (max if view == 'right' else min)(fx.get(y, x), x)
        for y in range(n + 1, h + 1):
            if y not in fx: continue
            for d in range(2 if y < w else 3):
                put(im, (fx[y] + (sgn if y >= w else 0) - sgn * d, y), cols[0] if y == h and y >= w else ramp(cols, .6 if d else .85))
        for x, y in shirt:
            if y == w - 1 and (x - fx.get(y, x)) * sgn < -1: put(im, (x, y), ties)

def skirt_outfit(im, pt, view, col, tone, dy):
    """a pleated skirt to above the feet under the shirt (tucked in at a waistband), its trim in its own colour (185c)"""
    cols = COLOURS['skirt']
    legs = [y for (x, y), k in pt.items() if k == 'pants']
    if not legs: return
    w = min(legs)
    skirt(im, pt, cols, view, col == 4)
    for (x, y), k in pt.items():   # the waistband over the shirt's last row
        if y == w - 1 and k in ('shirt', 'ink') and 6 <= x <= 17: put(im, (x, y), cols[1])

def shorts(im, pt, view, col, tone, dy):
    """khaki shorts: the trousers' top two rows in the shorts' ramp (a darker turned-up hem), the legs below bare,
    shaded from the trousers' own shading in the skin's tones; the line between the legs kept"""
    cols = COLOURS['shorts']
    legs = [(x, y) for (x, y), k in pt.items() if k == 'pants']
    if not legs: return
    w = min(y for _, y in legs)
    lit, dark = (246, 196, 180), (222, 158, 140)   # the body's hand and shin tones
    # the trousers are drawn dark with black lines between and round the legs: the black inside a leg row becomes
    # the shorts' crease or the shin's shade, the black at its ends stays the outline
    rows = {}
    for (x, y), k in pt.items():
        if y >= w and k in ('pants', 'ink'): rows.setdefault(y, []).append(x)
    for y, xs in rows.items():
        x0, x1 = min(xs), max(xs)
        for x in xs:
            k = pt[(x, y)]
            if k == 'ink' and x in (x0, x1): continue
            if y <= w + 1:
                put(im, (x, y), ramp(cols, .3 if (y == w + 1 or k == 'ink') else PANTS(im.getpixel((x, y))) * .6 + .4))
            else:
                put(im, (x, y), dark if k == 'ink' else lit)
        if y > w + 1 and view in ('down', 'up') and all(x in xs for x in range(10, 14)):
            for x in (11, 12): put(im, (x, y), (176, 104, 96))   # the gap between the shins

def vest(im, pt, view, col, tone, dy):
    """a sleeveless waistcoat over the shirt (the sleeves stay the shirt's): a V neck, brass buttons down the front, two
    points dipping below the waist; behind, a darker cinch strap with its buckle; in profile the arm (the shirt) between
    the waistcoat's front and back"""
    cols = COLOURS['vest']; n = NECK + dy
    shirt = {q for q, k in pt.items() if k == 'shirt'}
    legs = [y for (x, y), k in pt.items() if k == 'pants']
    w = min(legs) if legs else H
    if view in ('down', 'up'):
        torso = {(x, y) for x, y in shirt if 7 <= x <= 16}   # the arms outside stay the shirt's sleeves
        if view == 'down':   # the V opens under the chin, which hides the waistcoat's top
            vee = {(x, y) for x, y in torso if (y <= n + 2 and 10 <= x <= 13) or (y == n + 3 and 11 <= x <= 12)}
            torso -= vee
    else:
        torso = set()
        for y in {y for _, y in shirt}:
            xs = sorted(x for x, yy in shirt if yy == y)
            torso |= {(x, y) for x in xs[:2] + xs[-2:]}
        fx = (max if view == 'right' else min)(x for x, y in shirt if y == n) if any(y == n for _, y in shirt) else None
        if fx is not None: torso -= {(fx, n), (fx, n + 1)}
    for q in torso: put(im, q, ramp(cols, tone(im.getpixel(q))))
    if view == 'down':
        for y in (n + 4,):
            for x in (11, 12):
                if (x, y) in torso: put(im, (x, y), BRASS if x == 11 else cols[1])
        for q in ((9, n + 2), (14, n + 2), (10, n + 3), (13, n + 3)):   # the V's lapel edges, lit
            if q in torso: put(im, q, ramp(cols, .95))
        for x in (10, 13): put(im, (x, w), cols[1])
    elif view == 'up':
        for x in range(8, 16):
            if (x, n + 3) in torso: put(im, (x, n + 3), BRASS if x == 11 else cols[1])

OUTFITS = {'dress': dress, 'coat': coat, 'overalls': overalls, 'cardigan': cardigan, 'apron': apron,
           'skirt': skirt_outfit, 'shorts': shorts, 'vest': vest}

def build(name, force=False):
    body = Image.open(os.path.join(ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    global PANTS
    tone, PANTS = shirt_tone(body), shirt_tone(body, 'pants')
    out = Image.new('RGBA', body.size)
    for r, view in enumerate(ROWS):
        for c in range(COLS):
            im = P.cell(body, c, r).copy()
            dy = P.top(im) - P.top(P.cell(body, 0, r))
            OUTFITS[name](im, parts(im, view, dy), view, c, tone, dy)
            out.alpha_composite(im, (c * W, r * H))
    path = os.path.join(ROOT, 'art', 'person3', 'outfits', name + '.png')
    if os.path.exists(path) and not force: sys.exit(f'{path} exists (--force to overwrite)')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path)

if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(OUTFITS)
    for n in names: build(n, '--force' in sys.argv)
