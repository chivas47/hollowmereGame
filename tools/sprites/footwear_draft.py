# 265: drafts for what is worn on the feet, after Nuno's sheet of eight (art/person3/footwear-reference.png): art/person3/
# footwear/<name>.png, the farmer wearing it in every frame of the body (body.png's layout), as the shirts are.
#   python3 tools/sprites/footwear_draft.py [name ...] [--force]
# At game size a shoe is one row of three pixels, too few to tell two pairs apart. So a pair is drawn over the trousers: the
# foot a pixel wider at the toe, and one row of the leg above it (two for a tall boot). It is worked out from each frame's own
# feet, so the steps, the seat and a foot lifted off the ground follow the body.
# Letters: o d m l h the pair's ramp from its line to its highlight, recoloured to its colour (ramp[2], the colour in
# src/data/clothing.js); S s bare skin; every FIXED letter is drawn as it is.
# Drafting only: the game never reads this script; it refuses an existing file unless --force is given.
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import person_full as P

SKIN = {'S': (246, 196, 180), 's': (222, 158, 140)}
FIXED = {'w': (238, 242, 246), 'k': (166, 174, 186),                                                        # a steel cap
         'Y': (255, 220, 104), 'E': (246, 138, 48), 'R': (226, 62, 36), 'r': (150, 30, 32),                 # embers in the sole
         'i': (222, 242, 252), 'I': (132, 172, 204)}                                                        # ice spikes
# each pair, from the front: leg, the rows above the foot, nearest first, and foot, both from the outside in (foot: its line, its
# toe, its three pixels); heel: the foot from behind; from the side: shin, the rows above, and sole, both from the toe back.
FOOTWEAR = {
    'sandals':     {'ramp': [(92, 62, 34), (140, 100, 58), (190, 150, 96), (214, 180, 126), (232, 206, 158)],
                    'leg': ['mSm'], 'foot': 'oSmSm', 'heel': 'odSmS', 'shin': ['mSSmS'], 'sole': 'SmSmSd'},       # rope over bare toes
    'boots':       {'ramp': [(44, 24, 16), (78, 44, 26), (118, 70, 40), (156, 98, 58), (188, 128, 80)],
                    'leg': ['hmd'], 'foot': 'olhmd', 'heel': 'odmmd', 'shin': ['hlmmd'], 'sole': 'lhmmdd'},
    'fieldboots':  {'ramp': [(46, 44, 18), (78, 74, 28), (116, 110, 44), (152, 146, 66), (186, 180, 96)],
                    'leg': ['lmd', 'hld'], 'foot': 'ohlmd', 'heel': 'odmmd', 'shin': ['lmmmd', 'hllmd'], 'sole': 'hlmmmd'},   # tall
    'ironboots':   {'ramp': [(22, 22, 26), (40, 40, 46), (62, 62, 70), (92, 92, 102), (124, 126, 136)],
                    'leg': ['lmd'], 'foot': 'owkmd', 'heel': 'odmmd', 'shin': ['lmmmd'], 'sole': 'wkkmmd'},       # a steel toecap
    'tunnelboots': {'ramp': [(48, 34, 26), (82, 60, 46), (122, 94, 72), (156, 124, 96), (186, 154, 122)],
                    'leg': ['hlm'], 'foot': 'olomo', 'heel': 'omomo', 'shin': ['hlmmd'], 'sole': 'lomomo'},       # a cleated sole
    'emberboots':  {'ramp': [(28, 20, 24), (46, 34, 40), (70, 54, 60), (100, 80, 86), (130, 108, 112)],
                    'leg': ['Emd'], 'foot': 'rRYER', 'heel': 'rREER', 'shin': ['mEmmd'], 'sole': 'RYYERR'},       # the sole glows
    'deepboots':   {'ramp': [(26, 34, 54), (46, 60, 90), (74, 94, 134), (112, 138, 176), (160, 186, 214)],
                    'leg': ['hmd'], 'foot': 'ohlmd', 'heel': 'odmmd', 'shin': ['hlmmd'], 'sole': 'hlmmdd'},
    'icecleats':   {'ramp': [(20, 32, 44), (34, 52, 68), (54, 78, 98), (96, 130, 152), (176, 208, 226)],
                    'leg': ['hmm'], 'foot': 'iIiIi', 'heel': 'iIiIi', 'shin': ['hhmmd'], 'sole': 'iIiIiI'},       # spikes under a dark boot
}

def cells(im, view):
    return {q: k for q, (k, _) in P.split_frame(im, view, 0).items()}

def draw(s, im, view, seated):
    ink = {**dict(zip('odmlh', s['ramp'])), **SKIN, **FIXED}
    pt = cells(im, view)
    def put(q, letter):
        if 0 <= q[0] < P.W and 0 <= q[1] < P.H: im.putpixel(q, ink[letter] + (255,))
    shoe = {q for q, k in pt.items() if k == 'shoes'}
    for q in shoe: put(q, 'm')
    runs = []   # each foot: its row and its columns
    for y in sorted({y for _, y in shoe}):
        for x in sorted(x for x, yy in shoe if yy == y):
            if runs and runs[-1][0] == y and runs[-1][1][-1] == x - 1: runs[-1][1].append(x)
            else: runs.append((y, [x]))
    if view in ('down', 'up'):
        for y, xs in runs:
            out = -1 if xs[0] < 12 else 1
            a = xs if out < 0 else xs[::-1]   # from the outside in
            for x, letter in zip([a[0] + 2 * out, a[0] + out, *a], s['foot' if view == 'down' else 'heel']): put((x, y), letter)
            if seated: continue
            for i, row in enumerate(s['leg'], 1):
                for x, letter in zip(a, row):
                    if pt.get((x, y - i)) == 'pants': put((x, y - i), letter if view == 'down' else 'd' if letter in 'Smd' and i == 1 and x == a[-1] else 'm')
        return
    toe = 1 if view == 'right' else -1
    pick = lambda row, i, n: row[-1] if i == n - 1 and n > 2 else row[min(i, len(row) - 2)]
    for y, xs in runs:
        a = xs[::-1] if toe > 0 else xs   # from the toe back
        if seated:   # the foot stands on its heel, its sole to the front
            for x, letter in zip(a, (s['sole'][0 if y == min(y for _, y in shoe) else 2], s['shin'][0][0])): put((x, y), letter)
            continue
        if len(a) < 3: continue   # the heel of a foot behind the other
        for i, x in enumerate(a): put((x, y), pick(s['sole'], i, len(a)))
        for j, row in enumerate(s['shin'], 1):
            leg = [x for x in range(min(a) - 1, max(a) + 2) if pt.get((x, y - j)) == 'pants']
            leg = leg[::-1] if toe > 0 else leg
            for i, x in enumerate(leg): put((x, y - j), pick(row, i, len(leg)))

def build(name, force=False):
    body = Image.open(os.path.join(P.ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    out = Image.new('RGBA', body.size)
    for view, r in P.ART_ROW.items():
        for c in range(P.SEAT_COL + 1):
            im = P.cell(body, c, r).copy()
            draw(FOOTWEAR[name], im, view, c == P.SEAT_COL)
            out.alpha_composite(im, (c * P.W, r * P.H))
    path = os.path.join(P.ROOT, 'art', 'person3', 'footwear', name + '.png')
    if os.path.exists(path) and not force: sys.exit(f'{path} exists (--force to overwrite)')
    os.makedirs(os.path.dirname(path), exist_ok=True); out.save(path)

if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if not a.startswith('--')] or list(FOOTWEAR): build(n, '--force' in sys.argv)
