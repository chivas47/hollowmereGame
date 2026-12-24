# 242: the farmer's head, hair and beards from Nuno's sheet of 24 December 2026, "Farmer - Hair & Facial Variations".
#   python3 tools/sprites/head_from_reference.py     then   python3 tools/sprites/people.py
#
# art/person3/hair-reference.png is that sheet snapped back to its own pixels (it came as a 756 px picture, about 3.46 by
# 3.13 px to a pixel): 24 x 24 cells, one row per style (REF), columns facing you, away, right, each figure at its
# cell's top left. This script fits it to the game's 24 x 32 frame and writes art/person3/hair.png:
#   one head     every style is hung on the same bald head by its eyelid row and its eyes, 14 wide facing you (the sheet
#                has 12, 13 and 14) and 13 from the side, the chin on row 22 over the collar
#   the left     the right mirrored (the sheet's left column is seated and stands a pixel off)
#   hair tones   each style's shades by rank onto one ramp: the sheet draws locs, braids and coily hair darker and redder,
#                and the game would have shown the same hair colour differently on each style
#   outline      closed again round every style (the picture's soft edges left gaps)
#   beards       nothing on the nape (the sheet wraps full beards and chinstraps round the back of the neck)
#   stubble      dotted along the jaw (on the sheet it does not show); balding has no row there: a fringe round the back
# and body.png's head and torso, from the same sheet (see TORSO).
# It overwrites both: paint over the result only once you are done running this.
import colorsys, os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); ART = os.path.join(ROOT, 'art', 'person3')
W, H, CELL = 24, 32, 24
VIEWS = ['down', 'up', 'right', 'left']   # hair.png's columns
LID, NECK = 18, 23                        # the frame's eyelid row; the first row of the shirt
HAIR = [(122, 56, 8), (176, 86, 12), (214, 118, 18), (246, 158, 30), (255, 188, 52), (255, 218, 96)]   # outline, deepest to shine
SKIN = {'O': (120, 62, 58), 'd': (206, 132, 116), 's': (240, 172, 152), 'm': (255, 206, 180), 'l': (255, 222, 202)}
BEARD = HAIR[:4]   # the hair's own tones: the sheet's beards are darker than its hair, which turned a white beard brown
EYE = {'W': (255, 255, 255), 'w': (198, 196, 218), 'e': (150, 170, 255), 'U': (0, 0, 160), 'E': (60, 80, 230), 'i': (30, 15, 38)}   # person3_split.py PAINT
# the sheet's rows: name -> (its eyelid row, the middle column facing you, the same away, the eyelid's first column from the side)
REF = {'bald': (6, 6, 7, 8), 'bob': (7, 7, 7, 9), 'long': (7, 7, 7, 9), 'wavy': (7, 6.5, 7, 10), 'ponytail': (6, 5.5, 7, 11),
       'short': (6, 6, 7, 8), 'crop': (6, 5.5, 7, 8), 'buzz': (5, 5.5, 7, 8), 'locs': (7, 7, 8, 10), 'braids': (6, 6, 7, 10),
       'pigtails': (6, 9, 9, 11), 'bun': (7, 6, 7, 10), 'curly': (7, 7.5, 8, 10), 'coily': (7, 8, 8, 10), 'swept': (6, 5.5, 7, 8),
       'full': (6, 5.5, 7, 8), 'moustache': (5, 5.5, 7, 8), 'goatee': (5, 5.5, 7, 8), 'stubble': (6, 5.5, 7, 8),
       'sideburns': (6, 5.5, 7, 8), 'chinstrap': (5, 6, 7, 8)}
RAISE = ['short', 'ponytail', 'braids', 'pigtails', 'swept']   # drawn flat on the skull: a crown row more
ROWS = ['scalp', 'short', 'crop', 'buzz', 'bald', 'long', 'bob', 'wavy', 'locs', 'braids', 'ponytail', 'pigtails', 'bun',
        'curly', 'coily', 'swept', 'full', 'moustache', 'goatee', 'stubble', 'sideburns', 'chinstrap']   # person_full.py HAIR_ROWS

def lum(c): return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
def near(q): x, y = q; return [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]

def placed(ref, name, view):
    """{(x, y): rgb} of a style's figure in the frame"""
    lid, front, back, eye = REF[name]; r = list(REF).index(name)
    im = ref.crop((VIEWS.index(view) * CELL, r * CELL, VIEWS.index(view) * CELL + CELL, r * CELL + CELL))
    mid = front if view == 'down' else back
    out = {}
    for y in range(CELL):
        for x in range(CELL):
            p = im.getpixel((x, y))
            if not p[3]: continue
            if view == 'right':
                k = eye - 3                       # the column doubled, between the ear and the eye
                xs = [x + 15 - eye] if x > k else [x + 14 - eye] + ([x + 15 - eye] if x == k else [])
            elif mid % 1: xs = [int(x + 11.5 - mid)]
            else: xs = [x + 11 - mid] * (x <= mid) + [x + 12 - mid] * (x >= mid)
            ys = [y - lid + LID]
            if name in RAISE and y <= 2: ys = [ys[0] - 1] + ([ys[0]] if y == 2 else [])
            for X in xs:
                for Y in ys:
                    if 0 <= X < W and 0 <= Y < H: out[(X, Y)] = p[:3]
    return out

RED = ['locs', 'braids', 'coily']   # drawn redder than the rest: their hair reaches into the skin's hues
def is_hair(c, red=False):
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in c]); h *= 360
    if l < .12: return False
    if red and 8 < h < 60 and l < .64 and s > .3: return True
    return (10.5 < h < 60 and l < .58 and s > (.38 if l < .5 else .5)) or (22 <= h < 60 and l < .8 and s > .6)   # lighter and pinker is the cheek's shade

# the bald head, drawn over the sheet's: O outline, d s shades, m the skin, l lit
SCALP = {
    'down': (12, 5, ['....OOOOOO....', '..OOsmmmmsOO..', '.OsmmllllmmsO.', '.OmmllllllmmO.', '.OmmmllllmmmO.', '.OmmmmmmmmmmO.',
                     'OsmmmmmmmmmmsO', 'OdsmmmmmmmmsdO', '.OsmmmmmmmmsO.', '..OsmmmmmmsO..', '...OOssssOO...']),
    'up': (12, 5, ['....OOOOOO....', '..OOsmmmmsOO..', '.OsmmllllmmsO.', '.OmmllllllmmO.', '.OmmmllllmmmO.', '.OmmmmmmmmmmO.',
                   'OsmmmmmmmmmmsO', 'OdsmmmmmmmmsdO', '.OssmmmmmmssO.', '..OssssssssO..', '...OOddddOO...']),
    'right': (12, 6, ['...OOOOOOO...', '.OOsmmmmmsO..', '.OsmmllllmmO.', 'OsmmllllllmmO', 'OsmmmllllmmmO', 'OsmmmmmmmmmmO',
                      'OssmddmmmmmmO', 'OssdsmmmmmmmO', '.OssdmmmmmmmO', '..OsssmmmmmsO', '...OOOssssOO.']),
}
def eyes(rows, x0, both):   # the round eyes: a white, a pupil over the colour picked, its lit part and a glint
    px = {(x0 + i, 19 + j): k for j, row in enumerate(rows) for i, k in enumerate(row)}
    return {**px, **({(23 - x, y): k for (x, y), k in px.items()} if both else {})}
EYES = {'down': eyes(['wUW', 'WEe'], 8, True), 'right': eyes(['wUW', 'WEe'], 15, False), 'up': {}}
LIDS = {'down': [(8, 18), (9, 18), (14, 18), (15, 18)], 'right': [(15, 18), (16, 18), (17, 18)], 'up': []}

def scalp(view):
    y0, x0, rows = SCALP[view]
    return {(x0 + i, y0 + j): SKIN[k] for j, row in enumerate(rows) for i, k in enumerate(row) if k != '.'}

def toned(px, ramp, cuts):
    """the pixels' shades by rank onto the ramp (its first tone kept for the outline)"""
    rank = sorted(lum(c) for c in px.values()); n = len(rank)
    def tone(c):
        at = rank.index(lum(c)) / max(1, n - 1)
        return ramp[1 + sum(at >= k for k in cuts)]
    return {q: tone(c) for q, c in px.items()}

LOPSIDED = ['ponytail', 'bun', 'swept']   # not the same on both sides facing you or away
EARS = ['short', 'crop', 'ponytail', 'pigtails', 'bun', 'swept']   # the ear shows from the side
EAR = [(10, 18), (11, 18), (9, 19), (10, 19), (11, 19), (10, 20)]
PLAITS = {'down': [(4, 21, ['040', '020', '040', '020', '.0.']), (17, 21, ['040', '020', '040', '020', '.0.'])],
          'up': [(6, 22, ['040', '020', '040', '020', '040', '.0.']), (15, 22, ['040', '020', '040', '020', '040', '.0.'])],
          'right': [(5, 20, ['0430', '0240', '.020', '.040', '.020', '.040', '..0.'])]}

def closed(px, head, view, name):
    """hair with its pinholes filled: gaps shut in by hair and head, and specks of skin no bigger than three pixels"""
    if view == 'right': px = {q: c for q, c in px.items() if not (name in EARS and q in EAR)}
    seen = set()
    for x in range(W):
        for y in range(H):
            q = (x, y)
            if q in px or q in seen: continue
            piece, todo, kind = set(), [q], q in head
            while todo:
                p = todo.pop()
                if p in piece or p in px or (p in head) != kind or not (0 <= p[0] < W and 0 <= p[1] < H): continue
                piece.add(p); todo += near(p)
            seen |= piece
            edge = any(p[0] in (0, W - 1) or p[1] in (0, H - 1) for p in piece)
            if edge or (kind and (len(piece) > 3 or not all(n in px or n in piece for p in piece for n in near(p)))): continue
            if not kind and len(piece) > 6: continue
            for p in piece: px[p] = HAIR[2]
    return px

def hair(ref, name, view):
    head, fig = scalp(view), placed(ref, name, view)
    px = {q: c for q, c in fig.items() if is_hair(c, name in RED)}
    if name == 'buzz':   # a shaved tint over the skull: the whole of it above the ears, down to the nape behind
        edge = {'down': 15, 'right': 16, 'up': 20}[view]
        px = {q: fig.get(q, SKIN['m']) for q, c in head.items() if q[1] <= edge or (view == 'right' and q[0] <= 9 and q[1] <= 20)}
        px = {q: c for q, c in px.items() if not (view == 'right' and q[0] >= 15 and q[1] > 14)}
    # soft edges: a pixel most of whose neighbours are hair is hair; a lone one is not
    for _ in range(2):
        for q in {n for p in px for n in near(p)} - set(px):
            if q[1] < LID and sum(n in px for n in near(q)) >= 3: px[q] = sorted((px[n] for n in near(q) if n in px), key=lum)[1]
        px = {q: c for q, c in px.items() if any(n in px for n in near(q))}
    # one pass keeps only pieces of some size (freckles of hair colour on the skin, the trousers' browns)
    seen, keep = set(), {}
    for q in px:
        if q in seen: continue
        piece, todo = set(), [q]
        while todo:
            p = todo.pop()
            if p in piece or p not in px: continue
            piece.add(p); todo += near(p)
        seen |= piece
        if len(piece) >= 5 and min(y for _, y in piece) < NECK: keep.update({p: px[p] for p in piece})
    px = keep
    if view != 'up':   # the face stays clear of the eyes
        px = {q: c for q, c in px.items() if q not in EYES[view] and q not in LIDS[view] and not (view == 'right' and q[0] >= 14 and q[1] >= 19)}
    # the skull must not show round the hair's own crown
    for x, y in list(head):
        if (x, y) not in px and y <= 14 and name != 'buzz': px[(x, y)] = px.get((x, y + 1), HAIR[3])
    if name not in LOPSIDED and view != 'right':   # the two halves the same: what one side has, the other does
        px = {**{(23 - x, y): c for (x, y), c in px.items()}, **px}
    if name == 'braids':   # the plaits, too thin on the sheet to survive its own shrinking
        px = {q: c for q, c in px.items() if q[1] < (23 if view != 'right' else 22) and not (view == 'right' and q[0] < 7 and q[1] > 20)}
    px = closed(px, head, view, name)
    rim = {q for q in px if any(n not in px and n not in head for n in near(q))}
    out = toned({q: c for q, c in px.items() if q not in rim}, HAIR, (.10, .30, .74, .93))
    if name == 'buzz': out = {q: HAIR[{HAIR[1]: 2, HAIR[2]: 2, HAIR[3]: 3, HAIR[4]: 3, HAIR[5]: 4}[c]] for q, c in out.items()}
    out.update({q: HAIR[0] for q in rim})
    if name == 'braids':
        for x0, y0, rows in PLAITS[view]:
            out.update({(x0 + i, y0 + j): HAIR[int(k)] for j, row in enumerate(rows) for i, k in enumerate(row) if k != '.'})
    return out

# the small beards, a pixel at a time after the sheet's (d m l: BEARD's tones, shade to lit)
BEARDS = {
    'moustache': {'down': (21, 9, ['.mllm.', 'dd..dd']), 'right': (21, 15, ['.mlm', 'dd..'])},
    'goatee': {'down': (21, 10, ['mllm', 'd..d', 'dmmd']), 'right': (21, 15, ['.mlm', '.d..', 'ddmd'])},
    'stubble': {'down': (20, 7, ['m........m', '.m.m..m.m.', '..m.mm.m..']), 'right': (20, 12, ['m......', '.m.m.m.', '..m.m..'])},
    'sideburns': {'down': (18, 6, ['m..........m', 'mm........mm', 'dm........md', '.d........d.']), 'right': (17, 11, ['mm.', 'mlm', 'mlm', 'dmm', '.dd'])},
    'chinstrap': {'down': (19, 6, ['m..........m', 'm..........m', '.mm......mm.', '..dmmmmmmd..']), 'right': (18, 11, ['m.......', 'mm......', 'dm......', '.dmm....', '..ddmmm.'])},
}

def beard(ref, name, view):
    if view == 'up': return {}
    if name in BEARDS:
        y0, x0, rows = BEARDS[name][view]
        return {(x0 + i, y0 + j): BEARD['.dml'.index(k)] for j, row in enumerate(rows) for i, k in enumerate(row) if k != '.'}
    fig = placed(ref, name, view)
    px = {q: c for q, c in fig.items() if 17 <= q[1] <= 26 and is_hair(c) and lum(c) < 175 and q[0] <= 19}
    px = {q: c for q, c in px.items() if any(n in px for n in near(q)) and q not in EYES[view] and q not in LIDS[view]}
    return toned(px, BEARD, (.15, .4))

BALDING = {'down': [(5, 17), (6, 17), (6, 16), (5, 18), (6, 18), (18, 17), (17, 17), (17, 16), (18, 18), (17, 18)],
           'up': [(x, y) for y in range(17, 22) for x in range(5, 19)],
           'right': [(x, y) for y in range(16, 21) for x in range(6, 12)]}

def balding(view):
    head, px = scalp(view), {}
    for x, y in BALDING[view]:
        if (x, y) not in head: continue
        edge = head[(x, y)] == SKIN['O']
        px[(x, y)] = HAIR[0] if edge else HAIR[1 + (y >= 20 and 0 or 1 + (x * 7 + y * 3) % 3 // 1 % 3)]
    if view == 'right': px = {q: c for q, c in px.items() if q not in {(10, 18), (9, 19), (10, 19), (11, 19), (10, 20), (11, 20)}}   # the ear
    return px

def flip(px): return {(22 - x, y): c for (x, y), c in px.items()}

def heads(ref):
    """{row: {view: {(x, y): rgb}}}: the bald head, then what each style adds to it"""
    out = {}
    for name in ROWS:
        got = {}
        for view in ('down', 'up', 'right'):
            if name == 'scalp': got[view] = {**scalp(view), **{q: EYE[k] for q, k in EYES[view].items()}}
            elif name == 'bald': got[view] = balding(view)
            else: got[view] = (beard if ROWS.index(name) >= 16 else hair)(ref, name, view)
        got['left'] = flip(got['right']); out[name] = got
    return out

# The body, redrawn after the sheet's front and back: a dark sleeve line in the shirt's own colour (it was open to the
# grass), an open collar and a seam, a dark waist. Letters: person3_split.py PAINT's. The legs, the side views and the
# seat are body.png's own: the sheet has one step and no side stride, so there is nothing there to take them from.
PAINT = {'L': (163, 226, 214), 'C': (136, 186, 185), 'c': (107, 153, 141), 'd': (57, 83, 97), 'S': (250, 208, 206), 's': (218, 146, 128)}
TORSO = {'down': ['..dCCcSssScCCd..', '.dCCCCcsscCCCCd.', 'dCLCCCCccCCCCLCd', 'dSScCCCccCCCcSSd', '..ddccccccccdd..'],
         'up': ['..dCCCccccCCCd..', '.dCCCCCCCCCCCCd.', 'dCLCCCCCCCCCCLCd', 'dSccCCCCCCCCccSd', '..ddccccccccdd..']}
DROP = [0, 1, 0, 1, 0, 2]   # how much lower the head and torso are in each of body.png's columns (stand, step a, pass, step b, pass, seated)

def torso(view, col):
    """{(x, y): rgb}; on a step the arm of the leg behind swings a row up"""
    px = {(4 + i, NECK + DROP[col] + j): k for j, row in enumerate(TORSO[view]) for i, k in enumerate(row) if k != '.'}
    if col in (1, 3):
        arm = (4, 5, 6) if col == 1 else (17, 18, 19)
        moved = {(x, y - 1): k for (x, y), k in px.items() if x in arm and y >= NECK + 3}
        px = {q: k for q, k in px.items() if not (q[0] in arm and q[1] >= NECK + 2)}
        px.update(moved)
    return {q: PAINT[k] for q, k in px.items()}

def dressed_head(im, H_):
    """body.png with the new head (short hair, round eyes) and torso in every frame"""
    out = im.copy()
    for c, dy in enumerate(DROP):
        for v, view in enumerate(VIEWS):
            put = lambda q, p: out.putpixel((c * W + q[0], v * H + q[1]), p)
            for y in range(NECK + dy + (5 if view in TORSO else 0)):
                for x in range(W):
                    old = im.getpixel((c * W + x, v * H + y))
                    if y >= 28 and 7 <= x <= 16 and old[:3] not in PAINT.values(): continue   # a leg raised beside the hem
                    put((x, y), (0, 0, 0, 0))
            if view in TORSO:
                for q, p in torso(view, c).items(): put(q, p + (255,))
            side = 'right' if view == 'left' else view
            lids = {q: EYE['i'] for q in LIDS[side]}
            for px in (H_['scalp'][view], H_['short'][view], flip(lids) if view == 'left' else lids):
                for (x, y), p in px.items(): put((x, y + dy), tuple(p) + (255,))
    return out

def build():
    ref = Image.open(os.path.join(ART, 'hair-reference.png')).convert('RGBA')
    body = Image.open(os.path.join(ART, 'body.png')).convert('RGBA')
    H_ = heads(ref); body = dressed_head(body, H_); body.save(os.path.join(ART, 'body.png')); sheet = Image.new('RGBA', (W * 4, H * len(ROWS)))
    for r, name in enumerate(ROWS):
        for v, view in enumerate(VIEWS):
            cell = Image.new('RGBA', (W, H)); cell.paste(body.crop((0, v * H + NECK, W, v * H + H)), (0, NECK))
            layers = [H_['scalp'][view]] + ([H_['short'][view]] if r >= 16 else []) + ([H_[name][view]] if r else [])
            for px in layers:
                for q, c in px.items():
                    if 0 <= q[0] < W and 0 <= q[1] < H: cell.putpixel(q, tuple(c) + (255,))
            sheet.paste(cell, (v * W, r * H))
    sheet.save(os.path.join(ART, 'hair.png'))

if __name__ == '__main__': build()
