# 252: what is worn on the legs (data/clothing.js slot pants), from Nuno's sheet (art/person3/legwear-reference.png: that
# sheet at its own pixels), redrawn at our size in shirt_draft.py's letters and laid over every frame of
# art/person3/body.png. Writes art/person3/outfits/<name>.png. The dress neighbours wear is outfit_draft's own.
#   python3 tools/sprites/legwear_draft.py [name ...] [--force]
#
# front, back   ten letters a row (x 7..16) from the collar to the waist, over the shirt; '.' leaves the shirt
# legs          the trousers' rows from the waist down (x 7..16); from the side they follow the body's own shading
# skirt         fourteen letters (x 5..18): the first row, the middle ones and the hem, down to the feet; shin: to a row
#               above them, the shin bare below
# arms          'S' bare from the shoulder, 'puff' a short sleeve
#   S s z   bare skin, its shade and its line; P p the ribbon and its shade, kept as drawn whatever the dye
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import person_full as P
import outfit_draft as OUTFITS
import shirt_draft as SHIRTS
from PIL import Image

SKIN = {'S': (246, 196, 180), 's': (222, 158, 140), 'z': (176, 104, 96)}   # person3_worn.SKIN_ADDED
RIBBON = {'P': (238, 142, 176), 'p': (206, 98, 142)}
ARM = {'d': 'z', 'c': 's', 'C': 'S', 'L': 'S'}   # the body's sleeve by letter, bared

LEGWEAR = {
    'trousers': {'layer': 'pants', 'ramp': [(82, 56, 34), (138, 104, 66), (190, 148, 96), (206, 164, 110), (222, 184, 132)],
        'legs': ['dmllmmllmd', 'ddlmddmldd', 'dmlmoomlmd']},
    'overalls': {'layer': 'pants', 'ramp': [(30, 48, 32), (48, 76, 48), (72, 106, 68), (86, 124, 80), (106, 146, 98)],
        'front': ['.d......d.', '.G......G.', '.dmmmmmmd.', 'dmmddddmmd', 'dmlmmmmlmd'],
        'back':  ['.d......d.', '..d....d..', '...dmmd...', '..dmllmd..', 'dddddddddd'],
        'legs': ['dmlmmmmlmd', 'dmmmddmmmd', 'dmlmoomlmd']},
    'skirt': {'layer': 'pants', 'ramp': [(58, 34, 24), (94, 58, 38), (130, 86, 56), (148, 102, 70), (168, 122, 88)], 'shin': True,
        'front': ['', '', '', '', 'dddddddddd'], 'back': ['', '', '', '', 'dddddddddd'],
        'skirt': ['..dldmllmdld..', '..dldmllmdld..', '.dmldmllmdlmd.']},
    'shorts': {'layer': 'pants', 'ramp': [(120, 76, 24), (172, 116, 36), (224, 168, 48), (236, 188, 78), (246, 210, 120)],
        'legs': ['dlllmmllld', 'dmlmddmlmd', 'zSSszzsSSz']},
    'sundress': {'layer': 'shirt', 'ramp': [(140, 122, 96), (190, 172, 140), (232, 220, 194), (240, 230, 208), (250, 244, 228)], 'arms': 'S',
        'front': ['Shs....shS', 'zhdSSSSdhz', 'dlhhhhhhld', 'dmllllllmd', 'dddddddddd'],
        'back':  ['Shsssssshs', 'zhmssssmhz', 'dlhhhhhhld', 'dmllllllmd', 'dddddddddd'],
        'skirt': ['..dmlmllmlmd..', '.dlmllmmllmld.', 'dhmlhmllmhlmhd']},
    'ribbondress': {'layer': 'shirt', 'ramp': [(110, 84, 118), (158, 130, 164), (206, 182, 212), (218, 198, 224), (234, 218, 238)], 'arms': 'puff',
        'front': ['mlh....hlm', 'dmlh..hlmd', 'dmllllllmd', 'dmlmmmmpPd', 'pPPPPPPPpP'],
        'back':  ['mlhhhhhhlm', 'dmllllllmd', 'dmllllllmd', 'dmlPmmPlmd', 'pPPPppPPPp'],
        'skirt': ['..dmlmllmpmP..', '.dlmllmmllmld.', 'dPmlPmllPmlmPd']},
}

def draw(s, im, view, dy, seated):
    colour = {**dict(zip('odmlh', s['ramp'])), **SHIRTS.FIXED, **SKIN, **RIBBON}
    pt = OUTFITS.parts(im, view, dy)
    cloth = {q: P.SPLIT.letter(im.getpixel(q), 'shirt') for q, k in pt.items() if k == 'shirt'}
    legs = {q for q, k in pt.items() if k == 'pants'}
    n, w = OUTFITS.NECK + dy, min(y for _, y in legs)
    facing, sgn = view in ('down', 'up'), -1 if view == 'left' else 1
    def put(q, letter):
        if letter != '.' and 0 <= q[0] < P.W and 0 <= q[1] < P.H: im.putpixel(q, colour[letter] + (255,))
    def leg_cells(y):   # the trousers of a row with the black lines round and between them, less a lifted shoe's
        return {x for (x, yy), k in pt.items() if yy == y and (k == 'pants' or (k == 'ink' and {(x - 1, y), (x + 1, y)} & legs))}
    arm = {q for q in cloth if not 7 <= q[0] <= 16} if facing else SHIRTS.side_arm(cloth)
    whole = 'arms' in s   # a dress: the shirt is its bodice
    if whole:
        for q, k in cloth.items():
            if q in arm and not (s['arms'] == 'puff' and q[1] <= n + 1): put(q, ARM[k])
            elif q in arm and s['arms'] == 'puff': put(q, 'm' if q[1] == n + 1 else 'l')
            else: put(q, SHIRTS.SHADE[k])
    if facing:
        for i, row in enumerate(s.get('front' if view == 'down' else 'back', ())):
            for x, letter in enumerate(row, 7):
                if (x, n + i) in cloth and (whole or n + i < w): put((x, n + i), letter)
    elif whole or 'front' in s:
        rows = {y: [x for x, yy in cloth if yy == y] for y in range(n, w)}
        front = lambda y, d=0: (max(rows[y]) if sgn > 0 else min(rows[y])) - sgn * d
        body = lambda y: [x for x in rows.get(y, ()) if (x, y) not in arm]
        if s['layer'] == 'pants' and s.get('legs'):   # the bib from the side, on its strap
            for y in range(n + 2, w):
                for d in range(3):
                    if rows[y] and (front(y, d), y) in cloth and (front(y, d), y) not in arm: put((front(y, d), y), 'dml'[d])
            if rows.get(n):
                for y, letter in ((n, 'd'), (n + 1, 'G')):
                    if rows[y]: put((front(y, 1), y), letter)
        if s.get('arms') == 'S' and rows.get(n):   # the shoulders bare but for the strap
            for x in rows[n]: put((x, n), 'S')
            put((front(n, 2), n), 'h'); put((front(n + 1), n + 1), 'S')
        for x in body(w - 1): put((x, w - 1), 'P' if s.get('arms') == 'puff' else 'd')
    if 'legs' in s:
        for i, y in enumerate(range(w, P.H - 1 if not seated else P.H)):
            cells = leg_cells(y)
            if not cells: continue
            letters = s['legs'][min(i, 2)]
            bare = letters[1] == 'S'
            for x in cells:
                ink = pt[(x, y)] == 'ink'
                if facing: letter = letters[x - 7] if 7 <= x <= 16 else 'd'
                elif bare: letter = 'z' if ink else 's' if P.SPLIT.letter(im.getpixel((x, y)), 'pants') == 'p' else 'S'
                else:
                    edge = ink or not {x - 1, x + 1} <= cells
                    far = P.SPLIT.letter(im.getpixel((x, y)), 'pants') == 'p'
                    letter = 'd' if edge or (far and i == 2) else 'm' if far else 'l'
                    if i == 1 and not edge and 'S' in s['legs'][2]: letter = 'd' if far else 'm'
                if bare and facing and ink and x in (min(cells), max(cells)): continue
                if not facing and bare and ink: continue
                put((x, y), letter)
    if 'skirt' in s:
        feet = P.H - 1
        last = feet - 2 if s.get('shin') else feet - 1
        if seated: last = max(y for _, y in legs)
        hips = [x for (x, y), k in pt.items() if y == w and k in ('pants', 'ink')]
        for y in range(w, last + 1):
            hem = y == last and not seated
            row = s['skirt'][2 if hem else 0 if y == w else 1]
            if facing:
                for x, letter in enumerate(row, 5):
                    if pt.get((x, y)) not in ('skin', 'shirt') and not (seated and not 7 <= x <= 16): put((x, y), letter)
            else:
                xs = sorted(x for x in range(P.W) if pt.get((x, y)) in ('pants', 'ink')) if seated else \
                     range(min(hips) - hem, max(hips) + 1 + hem)
                for j, x in enumerate(xs):
                    if pt.get((x, y)) in ('skin', 'shirt', 'shoes') and not (hem and pt.get((x, y)) == 'shoes'): continue
                    trim = hem and 'P' in row
                    put((x, y), 'd' if x in (xs[0], xs[-1]) else 'P' if trim and j % 3 == 1 else 'dml'[x % 3] if s.get('shin') else 'ml'[x % 2])
        if s.get('shin') and not seated:
            for (x, y), k in pt.items():
                if y <= last: continue
                if k == 'pants': put((x, y), 's' if P.SPLIT.letter(im.getpixel((x, y)), 'pants') == 'p' and not facing else 'S')
                elif k == 'ink' and y < feet and (x - 1, y) in pt and (x + 1, y) in pt and {(x - 2, y), (x + 2, y), (x - 1, y), (x + 1, y)} & legs and 8 <= x <= 15 and facing: put((x, y), 'z')

def moved(s, letter, body):
    """(layer, colour) of a pose's shirt pixel (pose_draft's letter) on a dress; body: the bodice the arm hung over"""
    if body: return s['layer'], s['ramp']['odmlh'.index(SHIRTS.SHADE[letter])]
    return 'skin', SKIN[ARM[letter]]

def build(name, force=False):
    body = Image.open(os.path.join(OUTFITS.ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    out = Image.new('RGBA', body.size)
    for r, view in enumerate(OUTFITS.ROWS):
        for c in range(P.SEAT_COL + 1):
            im = P.cell(body, c, r).copy()
            draw(LEGWEAR[name], im, view, P.top(im) - P.top(P.cell(body, 0, r)), c == P.SEAT_COL)
            out.alpha_composite(im, (c * P.W, r * P.H))
    path = os.path.join(OUTFITS.ROOT, 'art', 'person3', 'outfits', name + '.png')
    if os.path.exists(path) and not force: sys.exit(f'{path} exists (--force to overwrite)')
    out.save(path)

if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if not a.startswith('--')] or list(LEGWEAR): build(n, '--force' in sys.argv)
