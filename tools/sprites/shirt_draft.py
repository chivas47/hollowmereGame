# 248: the nine shirts of data/clothing.js, from Nuno's sheet (art/person3/shirts-reference.png: that sheet at its own
# pixels). The sheet's farmer is 24 px wide in a frame where ours is 16, so each shirt is redrawn at our size by hand,
# as rows of letters below, and laid over every frame of art/person3/body.png. Writes art/person3/shirts/<name>.png in
# body.png's layout, the farmer wearing the shirt in the sheet's colours; the game recolours the cloth by brightness.
#   python3 tools/sprites/shirt_draft.py [name ...] [--force]
#
# FRONT and BACK: ten letters a row (the body between the arms, x 7..16), the five rows from the collar to the waist,
# then the hem over the trousers' first row (x 8..15, the outer two unused). The arms and the side views follow the
# body's own shading, so a step moves the sleeve with the arm.
#   o d m l h   the shirt's colour, from its line to its highlight (m is the colour dyed)
#   W           white trim, B b the belt and its shade, G a brass button: kept as drawn whatever the dye
#   C c         the cream shirt under the vest, and its shade
#   .           left as the body has it (the open neck, the trousers)
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P
import outfit_draft as OUTFITS

W, H = P.W, P.H
FIXED = {'W': (244, 238, 226), 'w': (176, 180, 196), 'B': (150, 92, 48), 'b': (92, 48, 34), 'G': (232, 184, 72)}
SLEEVE = {'C': (250, 232, 192), 'c': (222, 190, 140), 'e': (164, 122, 70)}   # the vest's shirt sleeves: a layer of their own (data/people.js TOPS sleeve)

# ramp: line, dark, the colour, lit, highlight. cuff: the sleeve's last row over the hand. collar: from the side.
SHIRTS = {
    'linen': {'ramp': [(134, 100, 62), (192, 156, 108), (226, 200, 154), (238, 216, 174), (250, 234, 200)], 'cuff': 'h', 'collar': 'h', 'belt': True,
        'front': ['mlh....hlm', 'mlld..dllm', 'dlmllmmlld', 'dmlmdlmlmd', 'bBBBBBBBBb', '.lhldllhl.'],
        'back':  ['mllllllllm', 'mlmmmmmmlm', 'dmlmmmmlmd', 'dmmlmmlmmd', 'bBBBBBBBBb', '.lhllllhl.']},
    'smock': {'ramp': [(84, 30, 70), (126, 46, 100), (170, 74, 138), (190, 94, 156), (210, 122, 178)], 'cuff': 'l', 'collar': 'd', 'hem': 'ml',
        'front': ['mld....dlm', 'mmld..dlmm', 'dmmlddlmmd', 'dmlmmmmlmd', 'dmmlmmlmmd', '.dmlmmlmd.'],
        'back':  ['mllddddllm', 'mlmmddmmlm', 'dmmlmmlmmd', 'dmlmmmmlmd', 'dmmlmmlmmd', '.dmlmmlmd.']},
    'jumper': {'ramp': [(88, 34, 16), (124, 52, 24), (166, 84, 44), (184, 102, 58), (204, 124, 78)], 'cuff': 'd', 'collar': 'd', 'hem': 'dl',
        'front': ['mld....dlm', 'mmlddddlmm', 'dmmllllmmd', 'dmllllllmd', 'dmmmllmmmd', '.dldldldl.'],
        'back':  ['mlddddddlm', 'mmllllllmm', 'dmmllllmmd', 'dmllllllmd', 'dmmmmmmmmd', '.dldldldl.']},
    'greenshirt': {'ramp': [(38, 62, 34), (56, 88, 48), (90, 128, 70), (110, 148, 86), (142, 178, 112)], 'cuff': 'l', 'collar': 'h', 'hem': 'dm',
        'front': ['mmh....hmm', 'mlhd..dhlm', 'dmlmdhmlmd', 'dmmmdlmmmd', 'dmmmdhmmmd', '.dmmddmmd.'],
        'back':  ['mmhhhhhhmm', 'mlllllllmm', 'dddddddddd', 'dmmmddmmmd', 'dmmmddmmmd', '.dmmmmmmd.']},
    'sailor': {'ramp': [(24, 32, 66), (34, 46, 88), (56, 74, 120), (72, 92, 140), (94, 116, 164)], 'cuff': 'W', 'collar': 'W', 'hem': 'dd', 'flap': True,
        'front': ['mmW....Wmm', 'mlmW..Wmlm', 'dmllWWllmd', 'dmmWddWmmd', 'dmmmmmmmmd', '.dddddddd.'],
        'back':  ['mWmmmmmmWm', 'mWmllllmWm', 'dWmmmmmmWd', 'dWWWWWWWWd', 'dmmmmmmmmd', '.dddddddd.']},
    'frostknit': {'ramp': [(98, 130, 168), (138, 170, 206), (184, 212, 228), (204, 226, 236), (234, 244, 248)], 'cuff': 'h', 'collar': 'h', 'hem': 'hd',
        'front': ['mlh....hlm', 'mlmhmmhmlm', 'dmllhhllmd', 'dmlmllmlmd', 'dmmlmmlmmd', '.hdhdhdhd.'],
        'back':  ['mlhhhhhhlm', 'mmllllllmm', 'dmlmllmlmd', 'dmmlmmlmmd', 'dmlmmmmlmd', '.hdhdhdhd.']},
    'blouse': {'ramp': [(98, 22, 40), (142, 34, 54), (190, 58, 76), (210, 82, 98), (238, 128, 140)], 'cuff': 'h', 'collar': 'h', 'hem': 'dd',
        'front': ['mlh....hlm', 'mmhh..hhmm', 'dmmmhdmmmd', 'dmlmldmlmd', 'dmmmhdmmmd', '.dmmdmmmd.'],
        'back':  ['mlhhhhhhlm', 'mmllllllmm', 'dmmlmmlmmd', 'dmmmmmmmmd', 'dmmmmmmmmd', '.dmmmmmmd.']},
    'vest': {'ramp': [(130, 78, 28), (182, 118, 44), (232, 172, 78), (240, 188, 98), (250, 210, 134)], 'cuff': 'C', 'collar': 'C', 'hem': 'ml', 'sleeves': True,
        'front': ['dmC....Cmd', 'dlmC..Cmld', 'dmldCCdlmd', 'dmlmddmlmd', 'dmmldGlmmd', '.mlm..mlm.'],
        'back':  ['dmmmmmmmmd', 'dlllllllld', 'dmllllllmd', 'ddddGddddd', 'dmmmmmmmmd', '.dmmmmmmd.']},
    'wispsilk': {'ramp': [(158, 126, 112), (206, 178, 164), (238, 224, 208), (246, 236, 222), (255, 252, 242)], 'cuff': 'h', 'collar': 'h', 'hem': 'mh',
        'front': ['mhl....lhm', 'mlhm..mhlm', 'dhlmhlmlhd', 'dlhlmhhhld', 'dmlhmhlmld', '.mhl..lhm.'],
        'back':  ['mhllllllhm', 'mlhhmmlhlm', 'dmlhhmmlhd', 'dhmlhhmmld', 'dlhmllhhmd', '.mlhmmhlm.']},
}
PAINTED = {c: v[0] for c, v in P.SPLIT.PAINT.items() if v[1] == 'shirt'}   # the body's shirt by letter: d line, c dark, C the colour, L lit
SHADE = {'d': 'o', 'c': 'd', 'C': 'm', 'L': 'l'}
SLEEVED = {'d': 'e', 'c': 'c', 'C': 'C', 'L': 'C'}

def side_arm(cloth):
    """the arm's cells in a side view: from each row's lit pixel out to the arm's line, and below it as far as the hand"""
    arm, last = set(), []
    for y in sorted({y for _, y in cloth})[1:]:   # the first row is the shoulder, the vest's own
        seeds = [x for x, yy in cloth if yy == y and cloth[(x, y)] == 'L'] or [x for x in last if cloth.get((x, y), 'd') != 'd']
        got = set()
        for s in seeds:
            for step in (-1, 1):
                x = s
                while cloth.get((x, y), 'd') != 'd': got.add(x); x += step
        arm |= {(x, y) for x in got}; last = sorted(got)
    return arm

def draw(name, im, view, dy, seated):
    s = SHIRTS[name]
    colour = {**dict(zip('odmlh', s['ramp'])), **FIXED, **SLEEVE}
    pt = OUTFITS.parts(im, view, dy)
    cloth = {q: PAINTED[im.getpixel(q)[:3]] for q, k in pt.items() if k == 'shirt'}
    hand = {q for q, k in pt.items() if k == 'skin' and q[1] >= OUTFITS.NECK + dy + 2}
    legs = [q for q, k in pt.items() if k == 'pants']
    n, w = OUTFITS.NECK + dy, min(y for _, y in legs)
    def put(q, letter):
        if letter != '.': im.putpixel(q, colour[letter] + (255,))
    facing = view in ('down', 'up')
    arm = {q for q in cloth if not 7 <= q[0] <= 16} if facing else side_arm(cloth)
    for q, k in cloth.items(): put(q, SLEEVED[k] if s.get('sleeves') and q in arm else SHADE[k])
    for x, y in cloth:   # the cuffs
        if (x, y + 1) in hand and (x, y) in arm: put((x, y), s['cuff'])
    if facing:
        for i, row in enumerate(s['front' if view == 'down' else 'back']):
            y = n + i if i < 5 else w
            if i == 5 and seated: continue   # sitting, the hem is under the lap
            for x, letter in enumerate(row, 7):
                if (x, y) in cloth or (i == 5 and pt.get((x, y)) == 'pants') or (i < 2 and pt.get((x, y)) == 'skin'): put((x, y), letter)
        return
    front = max if view == 'right' else min
    back = min if view == 'right' else max
    at = lambda y: [x for x, yy in cloth if yy == y]
    if at(n):
        f, b = front(at(n)), back(at(n)); sgn = 1 if view == 'right' else -1
        put((f, n), s['collar']); put((f - sgn, n), s['collar'])
        if s.get('flap'):   # the sailor collar hangs down the back, trimmed
            put((b, n), 'm'); put((back(at(n + 1)), n + 1), 'W')
    if s.get('belt'):
        for x in at(w - 1): put((x, w - 1), 'b' if x in (min(at(w - 1)), max(at(w - 1))) else 'B')
    if not seated:
        for i, x in enumerate(sorted(x for x, y in legs if y == w)): put((x, w), s.get('hem', 'lh')[i % 2])

def moved_colour(name, letter, sleeve):
    """a pose's shirt pixel (pose_draft's letter) on this shirt; sleeve: on the arm, which on the vest is another cloth"""
    s = SHIRTS[name]
    return SLEEVE[SLEEVED[letter]] if sleeve and s.get('sleeves') else s['ramp']['odmlh'.index(SHADE[letter])]

def build(name, force=False):
    body = Image.open(os.path.join(ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    out = Image.new('RGBA', body.size)
    for r, view in enumerate(OUTFITS.ROWS):
        for c in range(P.SEAT_COL + 1):
            im = P.cell(body, c, r).copy()
            draw(name, im, view, P.top(im) - P.top(P.cell(body, 0, r)), c == P.SEAT_COL)
            out.alpha_composite(im, (c * W, r * H))
    path = os.path.join(ROOT, 'art', 'person3', 'shirts', name + '.png')
    if os.path.exists(path) and not force: sys.exit(f'{path} exists (--force to overwrite)')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path)

if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if not a.startswith('--')] or list(SHIRTS): build(n, '--force' in sys.argv)
