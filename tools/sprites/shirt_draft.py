# 249: the nine shirts of data/clothing.js, from Nuno's sheet (art/person3/shirts-reference.png: that sheet at its own
# pixels). The sheet's farmer is 24 px wide in a frame where ours is 16, so each shirt is redrawn at our size by hand,
# as rows of letters below, and laid over every frame of art/person3/body.png. Writes art/person3/shirts/<name>.png in
# body.png's layout, the farmer wearing the shirt in the sheet's colours; the game recolours the cloth by brightness.
#   python3 tools/sprites/shirt_draft.py [name ...] [--force]
#
# FRONT and BACK: ten letters a row (the body between the arms, x 7..16), the five rows from the collar to the waist,
# then the hem over the trousers' first row (x 8..15, the outer two unused). The arms and the side views follow the
# body's own shading, so a step moves the sleeve with the arm.
#   o d m l h   the shirt's colour, from its line to its highlight (m is the colour dyed)
#   W           white trim, B b the belt and its shade, G a brass button, F f white fur: kept as drawn whatever the dye
#   C c         the cream shirt under the vest, and its shade
#   .           left as the body has it (the open neck, the trousers)
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P
import outfit_draft as OUTFITS

W, H = P.W, P.H
FIXED = {'W': (244, 238, 226), 'w': (176, 180, 196), 'B': (150, 92, 48), 'b': (92, 48, 34), 'G': (232, 184, 72), 'F': (250, 252, 255), 'f': (204, 216, 236)}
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
# the body's shirt by letter (person3_split.letter): d line, c dark, C the colour, L lit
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

def draw(s, im, view, dy, seated):
    """a shirt's rows (SHIRTS) or a jacket's (jacket_draft.JACKETS) laid over one frame"""
    colour = {**dict(zip('odmlh', s['ramp'])), **FIXED, **SLEEVE}
    pt = OUTFITS.parts(im, view, dy)
    cloth = {q: P.SPLIT.letter(im.getpixel(q), 'shirt') for q, k in pt.items() if k == 'shirt'}
    hand = {q for q, k in pt.items() if k == 'skin' and q[1] >= OUTFITS.NECK + dy + 2}
    legs = [q for q, k in pt.items() if k == 'pants']
    n, w = OUTFITS.NECK + dy, min(y for _, y in legs)
    def put(q, letter):
        if letter != '.': im.putpixel(q, colour[letter] + (255,))
    facing = view in ('down', 'up')
    arm = {q for q in cloth if not 7 <= q[0] <= 16} if facing else side_arm(cloth)
    bare, long = s.get('bare'), s.get('long')   # 251: a jacket with no sleeves; one to the knee
    if not (bare and (facing or s.get('bib'))):
        for q, k in cloth.items():
            if not (bare and q in arm): put(q, SLEEVED[k] if s.get('sleeves') and q in arm else 'd' if not facing and k != 'd' and q[1] - n in s.get('quilt', ()) else SHADE[k])
    if not bare:
        for x, y in cloth:   # the cuffs
            if (x, y + 1) in hand and (x, y) in arm: put((x, y), s['cuff'])
    if facing:
        rows = s['front' if view == 'down' else 'back']
        for i, (y, row) in [*((y - n, (y, row)) for y, row in OUTFITS.torso(rows, n, w)), *((i, (w + i - 5, row)) for i, row in enumerate(rows[5:], 5))]:
            if seated and i >= (6 if long else 5): continue   # sitting, the hem is under the lap
            for x, letter in enumerate(row, 7):
                if (x, y) in cloth or (i >= 5 and pt.get((x, y)) in (('pants', 'ink', 'shoes') if long else ('pants',))) or (i < 2 and pt.get((x, y)) == 'skin'): put((x, y), letter)
        for i, row in enumerate(s.get('hood', ())):   # the hood lies round the neck, behind the head
            for x, letter in enumerate(row, 4):
                if (x, n - 2 + i) not in pt or pt[(x, n - 2 + i)] == 'shirt': put((x, n - 2 + i), letter)
        return
    front = max if view == 'right' else min
    back = min if view == 'right' else max
    at = lambda y: [x for x, yy in cloth if yy == y]
    sgn = 1 if view == 'right' else -1
    if s.get('bib'):   # an apron from the side: its front edge, wider over the legs, the tie round the waist
        for y in range(n + 1, w):
            for d in range(2):
                q = (front(at(y) or [0]) - sgn * d, y)
                if q in cloth: put(q, 'm' if d else 'l')
        for x in at(w - 1):
            if (x, w - 1) not in arm and abs(x - front(at(w - 1))) > 1: put((x, w - 1), 'd')
        for y in (w, w + 1):
            row = [x for (x, yy), k in pt.items() if yy == y and k in ('pants', 'ink', 'shoes')]
            if row and not seated:
                for d in range(4): put((front(row) - sgn * d, y), 'o' if y > w else 'dlmm'[d])
        return
    if at(n) and not bare:
        f, b = front(at(n)), back(at(n))
        put((f, n), s['collar']); put((f - sgn, n), s['collar'])
        if s.get('flap'):   # the sailor collar hangs down the back, trimmed
            put((b, n), 'm'); put((back(at(n + 1)), n + 1), 'W')
    if s.get('belt'):
        for x in at(w - 1): put((x, w - 1), 'b' if x in (min(at(w - 1)), max(at(w - 1))) else 'B')
    if s.get('hood') and at(n):   # bunched behind the neck
        lit, line = ('F', 'f') if 'F' in s['collar'] else ('m', 'o')
        for y in (n - 1, n):
            put((b - sgn, y), lit); put((b - 2 * sgn, y), line)
    if not seated:
        hip = [x for x, y in legs if y == w]
        for i, x in enumerate(sorted(hip)): put((x, w), s.get('hem', 'lh')[i % 2])
        if long:
            for x in (min(hip) - 1, max(hip) + 1): put((x, w), 'o')
            for x in range(min(hip) - 1, max(hip) + 2): put((x, w + 1), 'o' if x in (min(hip) - 1, max(hip) + 1) else 'd')

def moved_colour(s, letter, sleeve):
    """a pose's shirt pixel (pose_draft's letter) on this shirt; sleeve: on the arm, which on the vest is another cloth"""
    return SLEEVE[SLEEVED[letter]] if sleeve and s.get('sleeves') else s['ramp']['odmlh'.index(SHADE[letter])]

def build(name, force=False): lay(SHIRTS[name], os.path.join('shirts', name + '.png'), force)

def lay(s, file, force):
    body = Image.open(os.path.join(ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    out = Image.new('RGBA', body.size)
    for r, view in enumerate(OUTFITS.ROWS):
        for c in range(P.SEAT_COL + 1):
            im = P.cell(body, c, r).copy()
            draw(s, im, view, P.top(im) - P.top(P.cell(body, 0, r)), c == P.SEAT_COL)
            out.alpha_composite(im, (c * W, r * H))
    path = os.path.join(ROOT, 'art', 'person3', file)
    if os.path.exists(path) and not force: sys.exit(f'{path} exists (--force to overwrite)')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path)

if __name__ == '__main__':
    for n in [a for a in sys.argv[1:] if not a.startswith('--')] or list(SHIRTS): build(n, '--force' in sys.argv)
