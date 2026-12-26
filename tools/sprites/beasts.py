# 318: first drafts of every tame animal: animals.png (coop, barn, Tamsin's pen, the horse) and pets.png (tinted).
#   python3 tools/sprites/beasts.py [preview.png]
# A sheet painted by hand since is kept (artsrc.save_frames), and only rows it has nothing in yet are drawn into it.
#
# One frame each, S x S, facing right (the game mirrors it), feet on the bottom row, the middle of the animal at S / 2.
# Columns, the same for every kind (src/data/beasts.js FRAMES): stand, four beats of the walk, feed and chew, look, call,
# rest. An animal is parts laid back to front: legs, a body lit from the top left, a head stamped in letters.
import math, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from artsrc import save_frames

S = 32
POSES = ['stand', 'walk1', 'walk2', 'walk3', 'walk4', 'feed', 'chew', 'look', 'call', 'rest']
INK = (43, 33, 26)
LEAVES = []   # what a part drew past its frame: none may
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, k):
    if len(a) == 4: return (round(a[0] * (1 - 0.72 * k)),) * 3 + (a[3],)   # a pet's grey keeps its layer
    return tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))
def pal(*hs): return [hexc(h) for h in hs]   # five tones, light to dark

class Cel:
    def __init__(s): s.px = {}
    def over(s, cells, edge=0.4):
        """a part in front of what is there, which darkens just round it so the two read apart"""
        for (x, y) in cells:
            for q in ((x + 1, y), (x, y + 1), (x - 1, y)):
                if q not in cells and q in s.px and edge: s.px[q] = mix(s.px[q], INK, edge)
        s.px.update(cells)
    def blob(s, cx, cy, rx, ry, p, power=2.5, tilt=0.0, edge=0.4, skin=None):
        """a round body: tilt lifts its right end; skin(x, y, tone) may colour a spot"""
        cells = {}
        for y in range(int(cy - ry - 5), int(cy + ry + 6)):
            for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                nx = (x + .5 - cx) / rx; ny = (y + .5 - cy + tilt * (x + .5 - cx)) / ry
                if abs(nx) ** power + abs(ny) ** power > 1: continue
                lit = -0.35 * nx - 0.85 * ny + 0.15
                t = 0 if lit > 0.78 else 1 if lit > 0.3 else 2 if lit > -0.28 else 3 if lit > -0.66 else 4
                cells[(x, y)] = (skin(x, y, t) if skin else None) or p[t]
        s.over(cells, edge); return cells
    def limb(s, pts, w, p, foot=None, footrows=1, edge=0.0):
        cells = {}; low = max(q[1] for q in pts)
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(1, round(max(abs(x1 - x0), abs(y1 - y0)) * 2))
            for k in range(n + 1):
                x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)
                for d in range(w): cells[(x + d, y)] = p[1] if d == 0 and w > 1 else p[2] if d < w - 1 or w == 1 else p[3]
        if foot:
            for (x, y) in cells:
                if y > low - footrows: cells[(x, y)] = foot
        s.over(cells, edge)
    def stamp(s, x, y, rows, cols, edge=0.4):
        s.over({(x + i, y + j): cols[ch] for j, r in enumerate(rows) for i, ch in enumerate(r) if ch not in '. '}, edge)
    def dots(s, pts, c):
        for q in pts: s.px[q] = c
    def outline(s):
        out = {}
        for (x, y), c in s.px.items():
            for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
                if q in s.px: continue
                k = mix(c, INK, 0.72)
                if q not in out or sum(k) < sum(out[q]): out[q] = k
        s.px.update(out); return s
    def image(s, dx=0, layer=None, size=S):
        if dx: s.px = {(x + dx, y): c for (x, y), c in s.px.items()}
        im = Image.new('RGBA', (size, size))
        for (x, y), c in s.px.items():
            if layer is not None and (c[3] if len(c) == 4 else 0) != layer: continue
            if 0 <= x < size and 0 <= y < size: im.putpixel((x, y), tuple(c[:3]) + (255,))
        out = [q for q in s.px if not (0 <= q[0] < size and 0 <= q[1] < size)]
        if out: LEAVES.append((min(out), max(out)))
        return im

def turn(rows):
    """a head turned nose down (a quarter turn clockwise)"""
    w = max(map(len, rows)); rows = [r.ljust(w, '.') for r in rows]
    return [''.join(rows[len(rows) - 1 - j][i] for j in range(len(rows))) for i in range(w)]
def swap(rows, **ch):
    return [''.join(ch.get(k, k) for k in r) for r in rows]

# How far ahead of its hip each foot is on each beat, and how far it is lifted: far hind, far fore, near hind, near fore.
WALK = {'walk1': ((2, 0), (-2, 0), (-2, 0), (2, 0)), 'walk2': ((0, 0), (0, 2), (1, 2), (0, 0)),
        'walk3': ((-2, 0), (2, 0), (2, 0), (-2, 0)), 'walk4': ((1, 2), (0, 0), (0, 0), (0, 2))}
STILL = ((0, 0),) * 4
F = 30   # the row of the feet

def legs(c, pose, hips, top, w, p, foot, near, footrows=1):
    """near False: the far pair, a shade darker"""
    steps = WALK.get(pose, STILL)
    dark = [mix(q, INK, 0.34) for q in p]
    for i, x in enumerate(hips):
        if (i >= 2) != near: continue
        ahead, lift = steps[i]
        knee = (x + ahead * 0.4 + (1 if lift else 0), (top + F - lift) / 2)
        c.limb([(x, top), knee, (x + ahead, F - lift)], w, p if near else dark, foot if near else mix(foot, INK, 0.2), footrows)

def quad(pose, K):
    """an animal on four legs, from its table K"""
    c = Cel(); rest = pose == 'rest'
    bob = 1 if pose in ('walk2', 'walk4') else 0
    dy = K['sink'] if rest and K.get('sink') else -bob
    cx, cy, rx, ry = K['body']; cy += dy
    lying = rest and K.get('sink')
    if not lying: legs(c, pose, K['hips'], K['top'] - bob, K['w'], K['leg'], K['foot'], False, K.get('hoof', 1))
    if K.get('tail'): K['tail'](c, pose, dy)
    if lying:   # the folded legs show under it
        c.blob(cx + rx * 0.5, F - 1, rx * 0.42, 1.6, K['leg'], edge=0); c.blob(cx - rx * 0.4, F - 1, rx * 0.45, 1.6, K['leg'], edge=0)
    else: legs(c, pose, K['hips'], K['top'] - bob, K['w'], K['leg'], K['foot'], True, K.get('hoof', 1))
    if K.get('under') and not lying: K['under'](c, dy)
    key = {'feed': 'low', 'chew': 'low'}.get(pose, 'up')
    hx, hy = K['head'][key]; rows = K['face']
    if key == 'low': rows = K.get('low') or turn(rows)
    hdy = {'chew': -1, 'look': -K.get('lift', 1), 'call': -K.get('lift', 1)}.get(pose, 0) + (dy if key == 'up' else 0)
    if pose == 'call': rows = K['call']
    if rest: rows = swap(rows, K='k', W='k'); hdy += K.get('nod', 0)
    if K.get('neck'):
        (nx, ny), wide = K['neck'], K['nw']; ex, ey = hx + K['nape'][key][0], hy + hdy + K['nape'][key][1]
        for k in range(9):
            t = k / 8; c.blob(nx + (ex - nx) * t, ny + dy + (ey - ny - dy) * t, wide * (1.15 - 0.3 * t), wide * (1.15 - 0.3 * t), K['coat'], edge=0)
    c.blob(cx, cy, rx, ry, K['coat'], K.get('power', 2.6), K.get('tilt', 0), edge=0.25, skin=K.get('skin') and (lambda x, y, t: K['skin'](x, y - dy, t)))
    if K.get('over'): K['over'](c, dy)
    c.stamp(hx, hy + hdy, rows, K['cols'])
    if K.get('front'): K['front'](c, pose, hx, hy + hdy, key)
    return c.outline().image(K.get('dx', 1))

# ---- the barn ----
CREAM = pal('#fffdf2', '#fbf2dc', '#efe2c4', '#d6c4a2', '#b39f80')
BROWN = pal('#8a6248', '#73503a', '#5e402e', '#4a3226', '#3a271e')
def cow_skin(x, y, t):
    spots = ((8, 14, 3.6, 3.2), (15.5, 20.5, 3.4, 2.4), (5.5, 21, 2.2, 1.8), (18.5, 14.5, 1.8, 1.8))
    return BROWN[t] if any(((x + .5 - a) / u) ** 2 + ((y + .5 - b) / v) ** 2 < 1 for a, b, u, v in spots) else None
def cow_tail(c, pose, dy):
    s = 1 if pose in ('walk1', 'look', 'chew') else 0
    c.limb([(3, 15 + dy), (2, 18 + dy), (2 - s, 22 + dy)], 1, CREAM); c.stamp(1 - s, 22 + dy, ['bb', 'bb', '.b'], {'b': BROWN[3]})
COW_COLS = {'H': hexc('#e9dcbc'), 'h': hexc('#b9a27c'), 'E': CREAM[3], 'e': hexc('#e3a7a0'), 'A': CREAM[0], 'B': CREAM[1], 'b': CREAM[2], 'c': CREAM[3],
            'S': BROWN[1], 's': BROWN[2], 'K': INK, 'k': BROWN[4], 'W': hexc('#ffffff'), 'P': hexc('#f2b9b0'), 'p': hexc('#d98f8b'), 'n': hexc('#8f5350'), 'R': hexc('#b8434a')}
COW = dict(body=(11.5, 18, 9.2, 5.9), hips=(8, 16, 4, 12), top=21, w=2, leg=CREAM, foot=hexc('#4a3b32'), hoof=2, coat=CREAM, skin=cow_skin, sink=5, dx=2,
    head={'up': (18, 8), 'low': (20, 17)}, neck=(18, 16), nw=3.6, nape={'up': (2, 6), 'low': (3, 2)}, cols=COW_COLS, tail=cow_tail, nod=1,
    under=lambda c, dy: c.blob(8.5, 24 + dy, 2.6, 1.8, pal('#f7c9c0', '#f2b9b0', '#e8a49d', '#d98f8b', '#c07878')),
    face=['.H....H..', '.hH..Hh..', 'EEABBBcEE', '.eSSBBSe.', '..SKWBKW.', '..SKKBKK.', '..sSBBBS.', '..bPPPPPp', '..PPnPPnp', '...pppppp'],
    call=['.H....H..', '.hH..Hh..', 'EEABBBcEE', '.eSSBBSe.', '..SKWBKW.', '..SKKBKK.', '..sSBBBS.', '..PPnPPnp', '..PPPPPPp', '...RRRRR.', '...ppppp.'],
    low=['.H....H.', '.hH..Hh.', 'EABBBcEE', 'eSSBBSe.', '.SSBBSb.', '.SKKBKK.', '.sSBBBS.', '.bPPPPp.', '.PPnPnPp', '.ppppppp'])

GOAT = pal('#f3e6c8', '#e2cfa6', '#cbb485', '#a98f63', '#876f4c')
GDARK = pal('#7d6248', '#665040', '#544034', '#433228', '#36281f')
GOAT_COLS = {'H': hexc('#a08c74'), 'h': hexc('#6f5e4e'), 'B': GOAT[1], 'A': GOAT[0], 'b': GOAT[2], 'c': GOAT[3], 'S': GDARK[1], 's': GDARK[2], 'K': INK, 'k': GDARK[3],
             'W': hexc('#ffe9a0'), 'P': hexc('#d9a596'), 'p': hexc('#8a5a50'), 'T': hexc('#fff8e8'), 't': hexc('#d8cbb0'), 'R': hexc('#b8434a')}
def goat_skin(x, y, t): return GDARK[t] if y < 15 - (x < 5) or (x < 7 and y > 20) else None
def goat_tail(c, pose, dy):
    s = 1 if pose in ('look', 'walk2', 'chew', 'call') else 0; c.stamp(2, 12 + dy - s, ['S..', 'SS.', '.SS'], {'S': GDARK[2]})
KID = dict(body=(11.5, 18, 8.2, 4.9), hips=(8, 16, 5, 13), top=20, w=2, leg=GOAT, foot=hexc('#3a2c24'), hoof=2, coat=GOAT, skin=goat_skin, sink=7,
    head={'up': (17, 7), 'low': (20, 18)}, neck=(17, 15), nw=2.9, nape={'up': (3, 7), 'low': (3, 2)}, cols=GOAT_COLS, tail=goat_tail, nod=1,
    face=['.hh...', '.HHh..', '..HHB..', 'SSBBBB..', 'sSSBKWB.', '..SBKKBB', '..bSBBBP', '...bBBPp', '....TtT.', '....Tt..', '.....t..'],
    call=['.hh...', '.HHh..', '..HHB..', 'SSBBBB..', 'sSSBKWB.', '..SBKKBP', '..bSBBPp', '...bRRR.', '....TBt.', '....Tt..', '.....t..'],
    low=['hHH....', '.hHHB..', 'SSBBBB.', 'sSSBKB.', '..SBKBB', '..bBBBB', '...BBPP', '...TPpp', '...Tt..'])

WOOL = pal('#ffffff', '#f8f3e6', '#e8dfca', '#cdbfa4', '#a99a80')
FACE = pal('#6b5c56', '#54484a', '#433a3e', '#352e32', '#292427')
SHEEP_COLS = {'A': WOOL[0], 'B': WOOL[1], 'b': WOOL[2], 'c': WOOL[3], 'F': FACE[1], 'f': FACE[2], 'g': FACE[3], 'G': FACE[0], 'K': INK, 'W': hexc('#fff3c9'), 'k': FACE[4], 'n': hexc('#8a6a68'), 'R': hexc('#c8505a')}
def fleece(c, dy):   # curls along the back and flanks
    for i, (x, y) in enumerate(((5, 14), (9, 12), (13, 13), (17, 14), (3, 18), (7, 17), (11, 17), (15, 18), (5, 21), (9, 21), (13, 22), (17, 21))):
        c.dots([(x, y + dy + 1), (x + 1, y + dy + 1)], WOOL[3] if y > 16 else WOOL[2]); c.dots([(x + 2, y + dy)], WOOL[2]); c.dots([(x, y + dy - 1), (x + 1, y + dy - 1)], WOOL[0])
    for x, y in ((4, 11), (8, 10), (12, 10), (16, 11)): c.dots([(x, y + dy), (x + 1, y + dy)], WOOL[0])
SHEEP = dict(body=(11.5, 17.5, 9.6, 6.7), power=2.3, hips=(8, 16, 5, 13), top=22, w=2, leg=FACE, foot=FACE[4], coat=WOOL, over=fleece, sink=5,
    head={'up': (18, 10), 'low': (20, 18)}, cols=SHEEP_COLS, neck=(17, 17), nw=3.0, nape={'up': (3, 5), 'low': (3, 2)}, nod=1,
    tail=lambda c, pose, dy: c.blob(2.5, 17 + dy, 2, 2.4, WOOL),
    face=['..ABAb..', '.ABAABb.', 'GFBABBfG', 'gFFFFFfg', '.FKWFKW.', '.FKKFKK.', '.GFFFFf.', '..FFFFg.', '..fnFn..', '...gg...'],
    call=['..ABAb..', '.ABAABb.', 'GFBABBfG', 'gFFFFFfg', '.FKWFKW.', '.FKKFKK.', '.GFFFFf.', '..fnFng.', '..RRRR..', '...gg...'],
    low=['..ABAb..', '.ABAABb.', 'GFBABBfG', 'gFFFFFfg', '.FFFFFf.', '.FKKFKK.', '.GFFFFf.', '..FFFFg.', '..fnFn..', '...gg...'])

PINK = pal('#ffd9cf', '#f9c0b6', '#eda69e', '#d5867f', '#b06a66')
PIG_COLS = {'A': PINK[0], 'B': PINK[1], 'b': PINK[2], 'c': PINK[3], 'd': PINK[4], 'K': INK, 'W': hexc('#ffffff'), 'k': PINK[4], 'N': hexc('#f7a79f'), 'n': hexc('#94504d'), 'R': hexc('#a83c44')}
def pig_tail(c, pose, dy):
    s = 1 if pose in ('look', 'walk1', 'walk3', 'chew') else 0; c.stamp(0, 14 + dy - s, ['bB.', 'b.b', '.bb'], PIG_COLS)
PIG = dict(body=(12, 19, 9.4, 5.9), hips=(9, 17, 5, 13), top=23, w=2, leg=PINK, foot=hexc('#7a4a48'), coat=PINK, sink=5, power=2.4, dx=2,
    head={'up': (17, 11), 'low': (18, 18)}, cols=PIG_COLS, tail=pig_tail, nod=1,
    face=['.cb...cb..', '.bBb.bBb..', '.bBBBBBb..', '.BBAABBBb.', '.BKWBBKWb.', '.BKKNNNKN.', '.bBNNNNNNc', '.bbNnNNnNc', '..bcNNNNc.', '...cccc...'],
    call=['.cb...cb..', '.bBb.bBb..', '.bBBBBBb..', '.BBAABBBb.', '.BKWNNKWN.', '.BKNNNNNNc', '.bBNnNNnNc', '.bbcNNNNc.', '..bRRRRb..', '...cccc...'],
    low=['.cb...cb..', '.bBb.bBb..', '.bBBBBBb..', '.BBAABBBb.', '.BKKBBKKb.', '.BBNNNNBN.', '.bBNNNNNNc', '.bbNnNNnNc', '..cNNNNNc.'])

PLUME = pal('#85746a', '#665850', '#50443f', '#3e3431', '#302826')
SKIN = pal('#fbe7d2', '#ecd0b4', '#d8b493', '#b98f6e', '#94704f')
SHANK = pal('#f0c080', '#dca25e', '#c08648', '#996634', '#7a4f28')
def bird_legs(c, pose, hips, top, p, w=1, toe=True, span=1.0, low=F):
    for i, x in enumerate(hips):
        ahead, lift = {'walk1': ((2, 0), (-2, 0)), 'walk2': ((0, 0), (0, 2)), 'walk3': ((-2, 0), (2, 0)), 'walk4': ((0, 2), (0, 0))}.get(pose, ((0, 0), (0, 0)))[i]
        ahead = round(ahead * span); q = p if i else [mix(v, INK, 0.3) for v in p]
        c.limb([(x, top), (x + ahead * 0.3 - (1 if lift else 0), (top + low - lift) / 2), (x + ahead, low - lift)], w, q)
        if toe: c.over({(x + ahead + d, low - lift): q[1] for d in range(-1, 3 if w > 1 else 2)}, 0)
def strider(pose):
    c = Cel(); rest = pose == 'rest'; dy = 8 if rest else -1 if pose in ('walk2', 'walk4') else 0
    if not rest: bird_legs(c, pose, (14, 9), 19, SHANK, 2)
    else: c.limb([(9, F), (17, F)], 1, SHANK)
    white = pal('#ffffff', '#fbf4e6', '#e9dcc8', '#cdbba2', '#ab987f')
    c.blob(3.5, 15.5 + dy, 3.2, 3.3, white, 2)
    low = pose in ('feed', 'chew')
    if low: neck, hx, hy = [(17, 15), (21, 18), (23, 22 + (pose == 'chew'))], 22, 23 + (pose == 'chew')
    else:
        up = 1 if pose in ('look', 'call') else 0; nod = 1 if pose in ('walk1', 'walk3') else 0
        top = 5 - up + (dy + 1 if rest else 0) + (0 if rest else dy); neck = [(16, 15 + dy), (19, 12 + dy), (19 + nod, top + 2)]; hx, hy = 18 + nod, top - 2
    c.blob(10.5, 15.5 + dy, 7.8, 5.2, PLUME, 2.1, 0.12)
    for x, y in ((6, 13), (10, 12), (14, 13), (4, 17), (8, 16), (12, 16), (6, 19), (11, 19)): c.dots([(x, y + dy), (x + 1, y + dy + 1)], PLUME[3]); c.dots([(x + 1, y + dy)], PLUME[0])
    c.limb(neck, 2, SKIN, edge=0.35)
    cols = {'A': SKIN[0], 'B': SKIN[1], 'b': SKIN[2], 'K': INK, 'W': hexc('#ffffff'), 'k': SKIN[4], 'O': hexc('#f0a248'), 'o': hexc('#c47a2c'), 'T': PLUME[1], 'R': hexc('#b8434a')}
    face = ['.T.T...', '.TTAB..', '.ABKWB.', '.BBKKOO', '..bBooo'] if pose != 'call' else ['.T.T...', '.TTAB..', '.ABKWOO', '.BBKKRR', '..bBoo.']
    if rest: face = swap(face, K='k', W='k')
    if low: face = ['.TBAT.', '.BKWB.', '.BKKb.', '..OO..', '..oO..']
    c.stamp(hx, hy, face, cols); return c.outline().image(2)

# ---- the horse ----
BAY = pal('#c98a55', '#ad6d3f', '#925632', '#734126', '#5a321f')
MANE = pal('#5b4034', '#453028', '#35251f', '#2b1e1a', '#231815')
HORSE_COLS = {'A': BAY[0], 'B': BAY[1], 'b': BAY[2], 'c': BAY[3], 'd': BAY[4], 'M': MANE[1], 'm': MANE[2], 'L': MANE[0], 'K': INK, 'W': hexc('#ffffff'), 'k': BAY[4], 'V': hexc('#f4e6cf'), 'P': hexc('#6d4a3c'), 'n': MANE[3], 'R': hexc('#b8434a')}
def horse_tail(c, pose, dy):
    s = {'walk1': -1, 'walk2': 0, 'walk3': 1, 'look': -1, 'chew': 1}.get(pose, 0)
    c.limb([(4, 13 + dy), (2, 15 + dy), (1 + max(0, s), 19 + dy), (1 + (s > 0) - 0, 24 + dy)], 3, MANE, edge=0)
def horse_front(c, pose, hx, hy, key):
    if key == 'up':
        c.limb([(hx + 1, hy + 2), (hx - 1, hy + 6), (hx - 3, hy + 10)], 3, MANE, edge=0.2); c.dots([(hx, hy + 5), (hx - 2, hy + 9)], MANE[0])
        c.dots([(hx + 3, hy + 2), (hx + 4, hy + 2)], MANE[1])
    else: c.limb([(18, 13), (21, 17), (hx + 1, hy + 1)], 2, MANE, edge=0.2)
def saddle(c, dy):
    c.over({(x, y + dy): col for y, a, b, col in ((12, 8, 14, hexc('#c8505a')), (13, 7, 14, hexc('#a83f4a')), (14, 7, 14, hexc('#a83f4a')), (15, 7, 14, hexc('#8b323e')), (16, 7, 14, hexc('#e6c67a')), ) for x in range(a, b)}, 0.3)
    c.over({(x, y + dy): col for y, a, b, col in ((11, 7, 9, hexc('#8a5a32')), (12, 7, 13, hexc('#7a4c2a')), (13, 9, 13, hexc('#623b22'))) for x in range(a, b)}, 0.3)
HORSE = dict(body=(11.5, 17, 9.4, 5.2), hips=(8, 17, 4, 13), top=20, w=3, leg=BAY, foot=hexc('#2f241f'), hoof=2, coat=BAY, over=saddle,
    head={'up': (20, 2), 'low': (22, 19)}, neck=(18, 15), nw=3.4, nape={'up': (2, 5), 'low': (2, 1)}, cols=HORSE_COLS, tail=horse_tail, nod=3, front=horse_front,
    face=['..c...', '.cBc.', '.BBBb..', '.BABBb..', '.BKWBVB.', '.bKKBBVB', '..bBBBBVb', '..cbBBBPP', '....cbPPn', '......nn.'],
    call=['.c....', 'cBb..', '.BBBb..', '.BABVb..', '.BKWBVBP', '.bKKBBPPn', '..bBBPPn.', '..cbRRR..', '...bBPP..', '....nn...'],
    low=['.c..c..', '.BBBBb.', '.BBVBb.', '.KKVKb.', '..BVBb.', '..BVBb.', '..BBBc.', '..PPPc.', '..PnPn.', '...nn..'])

# ---- the coop ----
HEN = pal('#ffffff', '#fdf6e8', '#eee0c8', '#d3bfa0', '#ad987c')
YOLK = pal('#ffd98a', '#f0b04a', '#d98f2e', '#b06f22', '#8a551c')
def fowl(pose, K):
    c = Cel(); rest = pose == 'rest'; low = pose in ('feed', 'chew')
    cx, cy, rx, ry = K['body']; dy = K['sink'] if rest else -1 if pose in ('walk2', 'walk4') else 0
    if not rest: bird_legs(c, pose, K['hips'], K['top'], YOLK, 1, True, 0.75)
    K['tail'](c, dy + (1 if low else 0), -1 if low else 0)
    hx, hy = K['head']['low' if low else 'up']
    if low: hy += pose == 'chew'
    else: hx += 1 if pose in ('walk1', 'walk3') else 0; hy += dy - (1 if pose in ('look', 'call') else 0) + (K['nod'] if rest else 0)
    c.blob((cx + rx * .5 + hx + 2) / 2 + .8, (cy + dy + hy + 4) / 2, K['nw'], K['nw'] + 1, K['coat'], edge=0)
    c.blob(cx, cy + dy, rx, ry, K['coat'], 2.1, 0.12, edge=0)
    c.stamp(round(cx - 3), round(cy - 1.5 + dy), K['wing'], K['cols'], 0.12)
    rows = K['call'] if pose == 'call' else K['low'] if low else K['face']
    if rest: rows = swap(rows, K='k', W='k')
    c.stamp(hx, hy, rows, K['cols'], 0.25); return c.outline().image(2)
HEN_COLS = {'A': HEN[0], 'B': HEN[1], 'b': HEN[2], 'c': HEN[3], 'K': INK, 'W': HEN[0], 'k': HEN[4], 'R': hexc('#e2483f'), 'r': hexc('#b22f33'), 'O': YOLK[1], 'o': YOLK[2], 'M': hexc('#8a2a30')}
CHICKEN = dict(body=(14, 24, 5.6, 4.2), hips=(15, 13), top=27, coat=HEN, cols=HEN_COLS, nw=2.4, sink=3, nod=0,
    head={'up': (16, 14), 'low': (19, 23)},
    tail=lambda c, dy, t: c.stamp(5, 17 + dy + t, ['bB..', 'BBb.', 'bABB', '.cBB', '..cB', '...c'], HEN_COLS),
    wing=['bAABb.', 'cBBBBc', '.cBBc.', '..cc..'],
    face=['.R.R..', '.RRRr.', '.AAB..', '.AKWB.', '.BKKOO', '.BBRo.', '..br..'], call=['.R.R..', '.RRRr.', '.AABO.', '.AKWOO', '.BKKM.', '.BBROo', '..br..'],
    low=['.RRr.', 'RAAB.', '.BKKB', '.bBrO', '..rO.', '...o.'])
DUCK_COLS = {**HEN_COLS, 'O': hexc('#f5a63c'), 'o': hexc('#cf7a22')}
DUCK = dict(body=(13.5, 24.5, 6.2, 3.9), hips=(15, 12), top=27, coat=HEN, cols=DUCK_COLS, nw=2.1, sink=3, nod=0,
    head={'up': (17, 13), 'low': (20, 23)},
    tail=lambda c, dy, t: c.stamp(5, 20 + dy + t, ['bB..', '.ABB', '..cB'], HEN_COLS),
    wing=['bAABBb.', 'cBBBBBb', '.ccBBc.', '...cc..'],
    face=['.AAB..', 'AABBB..', 'ABKWB..', 'ABKKOOO', '.BBBooo', '.BBb...', '.BBb...'], call=['.AAB..', 'AABBB..', 'ABKWBOO', 'ABKKOOo', '.BBBMM.', '.BBboo.', '.BBb...'],
    low=['AAB..', 'ABBB..', 'BBKKO.', '.bBBOO', '...ooO'])

FUR = pal('#ffffff', '#f3ebe0', '#ddd0c0', '#bfae9c', '#9a897a')
RAB = {'A': FUR[0], 'B': FUR[1], 'b': FUR[2], 'c': FUR[3], 'd': FUR[4], 'P': hexc('#f0b0b0'), 'p': hexc('#d58c90'), 'K': INK, 'W': hexc('#ffffff'), 'k': FUR[4], 'R': hexc('#b8434a')}
def rabbit(pose):
    c = Cel(); hop = {'walk1': 1, 'walk2': 3, 'walk3': 2}.get(pose, 0); rest = pose == 'rest'; low = pose in ('feed', 'chew'); sit = pose in ('look', 'call')
    long = pose == 'walk2'
    y = -hop
    c.blob(7.5, 25.5 + y, 2, 2, pal('#ffffff', '#ffffff', '#f7f1ea', '#e0d5c8', '#bfae9c'), 2)
    if hop:
        c.limb([(9, 27 + y), (6 if long else 8, F - (hop > 1))], 2, FUR); c.limb([(17, 27 + y), (20 if long else 18, F - (hop > 1))], 2, FUR)
    else: c.over({(x, F): FUR[2] for x in (*range(9, 15), 17, 18, 19)}, 0)
    c.blob(12, 25.6 + y + (0.6 if rest else 0), 5.6, 4.4 - (0.4 if rest else 0), FUR, 2.2, 0.05, edge=0)
    if sit: c.blob(15.5, 23, 3.4, 5.2, FUR, 2.2, edge=0)
    if not hop: c.blob(10, 27, 3, 2.8, FUR, 2.2, edge=0.22)
    ears = ['.B.bP.', '.BPbP.', '.BPbP.', '.BPbP.', '..BbB.']; back = ['BBB...', 'cPPBB.', '.ccBBb']
    face = ['..ABB..', '.ABBBb.', '.BBKWB.', '.BBKKBP', '.bBBBBb', '..bbb..'] if not rest else ['..ABB..', '.ABBBb.', '.BBBBB.', '.BBkkBP', '.bBBBBb', '..bbb..']
    hx, hy = (16, 20 + y) if not sit else (15, 15)
    if low: hx, hy = 17, 24 + (pose == 'chew') * 0
    c.stamp(hx, hy, face, RAB, 0.22)
    if hop or rest: c.stamp(hx - 3, hy - 1, back, RAB, 0.2)
    else: c.stamp(hx, hy - 5, ears, RAB, 0.2)
    if pose == 'chew': c.dots([(hx + 6, hy + 4)], RAB['p'])
    if pose == 'call': c.dots([(hx + 1, hy + 6), (hx + 2, hy + 6), (hx + 5, hy + 7), (hx + 4, hy + 7)], FUR[3])
    return c.outline().image(2)

MOSS = pal('#c4e37e', '#93c25a', '#6d9f47', '#4e7c3a', '#38602f')
HIDE = pal('#b9b98a', '#98a06e', '#7a8758', '#5d6a46', '#475238')
MB = {'A': HIDE[0], 'B': HIDE[1], 'b': HIDE[2], 'c': HIDE[3], 'K': INK, 'W': hexc('#ffd75e'), 'k': HIDE[4], 'G': MOSS[1], 'g': MOSS[2], 'R': hexc('#c8505a'), 'f': hexc('#fff0f4'), 'P': hexc('#e88aa8')}
def mossback(pose):
    c = Cel(); rest = pose == 'rest'; low = pose in ('feed', 'chew'); dy = 1 if rest else -1 if pose in ('walk2', 'walk4') else 0
    K = dict(hips=(10, 19, 8, 17))
    if not rest: legs(c, pose, K['hips'], 26, 2, HIDE, HIDE[3], False)
    s = {'walk1': 1, 'walk3': -1, 'look': 1, 'chew': 1}.get(pose, 0)
    c.limb([(8, 25 + dy), (5, 27 + dy), (3, 27 + dy - s), (1, 26 + dy - s * 2)], 2, HIDE)
    if not rest: legs(c, pose, K['hips'], 26, 2, HIDE, HIDE[3], True)
    c.blob(13, 25.5 + dy, 7.6, 3.6, HIDE, 2.3)
    c.blob(12.5, 23 + dy, 7, 4, MOSS, 2.1)
    for x, y in ((7, 22), (10, 20), (13, 21), (16, 21), (9, 24), (14, 24), (17, 24)): c.dots([(x, y + dy)], MOSS[0]); c.dots([(x + 1, y + dy + 1)], MOSS[3])
    c.stamp(9, 16 + dy, ['.f.', 'fPf', '.f.', '.g.'], MB, 0.15); c.dots([(14, 18 + dy), (14, 19 + dy)], MOSS[1]); c.dots([(15, 18 + dy)], MOSS[0])
    face = ['.ABBb.', 'ABBKWB', 'BBBKKBb', 'bBBBBBb', '.bccccc'] if pose != 'call' else ['.ABBb.', 'ABBKWBb', 'BBBKKBb', 'bBRRRR.', '.bBBBb.']
    if rest: face = swap(face, K='k', W='B')
    c.stamp(19, (20 if not low else 25 - (pose == 'chew')) + dy * (not low) - (pose in ('look', 'call')) + 2 * rest, face, MB); return c.outline().image(2)

# ---- the pets: greys the game tints to a look. The fourth number of a colour is its layer. ----
LAYERS = {'cat': ['body', 'acc'], 'dog': ['body', 'acc', 'ear'], 'turtle': ['body', 'acc']}   # then ink, drawn as it is
def grey(layer): return [(v, v, v, layer) for v in (255, 236, 208, 172, 138)]
BODY, ACC, EAR = grey(1), grey(2), grey(3)
PET = {**{k: BODY[i] for i, k in enumerate('ABbcd')}, **{k: ACC[i] for i, k in enumerate('UVvw')}, **{k: EAR[i] for i, k in enumerate('EFfe')},
       'K': INK, 'W': hexc('#ffffff'), 'k': BODY[4], 'N': hexc('#e88f96'), 'n': hexc('#2b211a'), 'R': hexc('#d0545c')}
SPOT = {}   # where a hat sits in each frame: the middle of the head's top (src/data/beasts.js PET_HAT)

CAT_FACE = ['B....B.', 'BB..BB.', 'BNBBNB.', 'ABBBBBb', 'AKWBKWb', 'BKKBKKb', 'BVUNUVb', '.bVUVb.']
DOG_FACE = ['.ABBBb...', 'EABBBBE..', 'EBBBBBE..', 'EBKWBKWe.', 'fBKKBKKe.', 'fBBUnnU..', '.bUUUUU..', '..VUUUv..', '...vvvv..']
def small(pose, dog):
    c = Cel(); rest, sit, low = pose == 'rest', pose in ('look', 'call'), pose in ('feed', 'chew')
    up = 1 if pose in ('walk2', 'walk4') else 0; face = DOG_FACE if dog else CAT_FACE
    k = 1 if dog else 0; hx, hy = 16, 14 - k * 2
    if rest:
        c.blob(13, 27, 7 + k, 3.6, BODY, 2.2); c.blob(15, 28.4, 5, 1.8, ACC, 2, edge=0)
        if dog: c.limb([(6, 28), (3, 29), (2, 30)], 2, BODY)
        else: c.limb([(6, 28), (8, 30), (15, 30)], 1, [BODY[2]] * 4, edge=0.3)
        hx, hy = 16 + k, 21 - k; face = swap(face, K='k', W='B')
    elif sit:
        wag = pose == 'call'
        c.limb([(8, 28), (4, 28 - wag), (3, 24 - wag)] if dog else [(8, 29), (4, 29), (3, 26), (4, 24)], 2 if dog else 1, BODY)
        c.limb([(17, 22), (17, F)], 2, [mix(q, INK, .3) for q in BODY], edge=0)
        c.blob(10.5, 26.8, 4.6, 3.7, BODY, 2.3); c.blob(14, 22.5, 3.6, 6, BODY, 2.4, -0.1, edge=0.2); c.blob(16.4, 22, 1.7, 3.6, ACC, 2, edge=0)
        c.limb([(14, 23), (15, F)], 2, BODY, ACC[1], edge=0.35); c.over({(x, F): BODY[2] for x in range(8, 13)}, 0.3)
        hx, hy = 14, 10 - k
    else:
        t = -1 if pose in ('walk1', 'chew') else 1 if pose == 'walk3' else 0
        legs(c, pose, (8, 16, 6, 14), 25 - up, 2, BODY, ACC[2], False)
        if dog: c.limb([(6, 21 - up), (4, 19 - up), (3 + t, 16 - up)], 2, BODY)
        else: c.limb([(6, 22 - up), (3, 21 - up), (2, 17 - up), (3 + t, 14 - up)], 1, BODY)
        legs(c, pose, (8, 16, 6, 14), 25 - up, 2, BODY, ACC[1], True)
        c.blob(11.8, 22.8 - up, 6.6, 3.4 + k * .4, BODY, 2.5); c.blob(11.5, 25.2 - up, 4.4, 1.2, ACC, 2, edge=0)
        if low: hx, hy = 17 - k, 21 - k * 2 + (pose == 'chew'); c.blob(17.5, 22, 2.6, 3, BODY, 2, edge=0)
        else: hy -= up; c.blob(16.5, 20.5 - up, 2.8, 3.4, BODY, 2, edge=0)
    if pose == 'call': face = [r.replace('.bVUVb.', '.bVRVb.') for r in face] if not dog else [r.replace('..VUUUv..', '..VRRRv..') for r in face]
    c.stamp(hx, hy, face, PET, 0.35); SPOT.setdefault('dog' if dog else 'cat', []).append((hx + 3 + AHEAD, hy + 1 - k))
    return c.outline()

def turtle(pose):
    c = Cel(); rest, low = pose == 'rest', pose in ('feed', 'chew'); up = 1 if pose in ('walk2', 'walk4') else 0
    dy = 1 if rest else -up; skin = pal('#c6dc98', '#a9c67c', '#8fae6a', '#6f8c50', '#566e3e')
    if not rest:
        legs(c, pose, (10, 17, 8, 16), 27, 2, skin, skin[3], False); c.limb([(7, 27 + dy), (4, 28 + dy)], 1, skin); legs(c, pose, (10, 17, 8, 16), 27, 2, skin, skin[3], True)
    c.blob(13, 24.4 + dy, 7, 5, BODY, 2.1)
    for x, y in ((9, 21), (13, 20), (17, 22), (8, 25), (13, 25), (17, 25)): c.dots([(x, y + dy), (x + 1, y + dy)], ACC[0]); c.dots([(x, y + dy + 1), (x + 1, y + dy + 1)], ACC[2])
    c.over({(x, 27 + dy): ACC[1 if x % 3 else 3] for x in range(7, 20)}, 0.2)
    cols = {'A': skin[0], 'B': skin[1], 'b': skin[2], 'c': skin[3], 'K': INK, 'W': hexc('#ffffff'), 'R': hexc('#c8505a')}
    face = ['.ABb.', 'ABKWb', 'BBKKb', 'bBBBb', '.ccc.']
    if pose == 'call': face[3:] = ['bBRRR', '.bBb.']
    hx, hy = 19, 20 - up
    if rest: hx, hy, face = 19, 26, ['ABb', 'BcB', 'bbb']
    elif low: hy = 25 + (pose == 'chew')
    elif pose in ('look', 'call'): hy = 18
    if not rest and not low: c.limb([(18, 26 - up), (20, hy + 4)], 3, skin)
    c.stamp(hx, hy, face, cols, 0.35); SPOT.setdefault('turtle', []).append((hx + 2 + AHEAD, hy))
    return c.outline()

AHEAD = 3   # px to the middle of the frame
PETS = [('cat', lambda p: small(p, False)), ('dog', lambda p: small(p, True)), ('turtle', turtle)]
def pet_sheet():
    """a band a layer: body, acc, (ear), ink"""
    rows = [(draw, n + 1 if n < len(LAYERS[k]) else 0) for k, draw in PETS for n in range(len(LAYERS[k]) + 1)]
    im = Image.new('RGBA', (S * len(POSES), S * len(rows))); SPOT.clear()
    for j, (draw, layer) in enumerate(rows):
        for i, p in enumerate(POSES): im.paste(draw(p).image(AHEAD, layer), (i * S, j * S)); LEAVES and print('pet', j, p, LEAVES.pop())
    return im
def pet_look(im, looks):
    """a preview: each kind in its looks, tinted as the game does it by multiplying"""
    out, y = [], 0
    for k, _ in PETS:
        for look in looks[k]:
            row = Image.new('RGBA', (im.width, S))
            for n, col in enumerate([*look, None][:len(LAYERS[k])] + [None]):
                b = im.crop((0, (y + n) * S, im.width, (y + n + 1) * S))
                if col: t = hexc(col); b = Image.merge('RGBA', [b.getchannel(q).point(lambda v, q=i: v * t[q] // 255) for i, q in enumerate('RGB')] + [b.getchannel('A')])
                row.alpha_composite(b)
            out.append(row)
        y += len(LAYERS[k]) + 1
    o = Image.new('RGBA', (im.width, S * len(out)), (106, 152, 84, 255))
    for i, r in enumerate(out): o.alpha_composite(r, (0, i * S))
    return o

ANIMALS = [('chicken', lambda p: fowl(p, CHICKEN)), ('duck', lambda p: fowl(p, DUCK)), ('rabbit', rabbit), ('mossback', mossback),
           ('cow', lambda p: quad(p, COW)), ('goat', lambda p: quad(p, KID)), ('sheep', lambda p: quad(p, SHEEP)), ('pig', lambda p: quad(p, PIG)),
           ('strider', strider), ('horse', lambda p: quad(p, HORSE))]

def animal_sheet():
    im = Image.new('RGBA', (S * len(POSES), S * len(ANIMALS)))
    for j, (_, draw) in enumerate(ANIMALS):
        for i, p in enumerate(POSES): im.paste(draw(p), (i * S, j * S)); LEAVES and print(_, p, 'leaves its frame', LEAVES.pop())
    return im

if __name__ == '__main__':
    animals, pets = animal_sheet(), pet_sheet()
    if len(sys.argv) > 1:
        looks = {'cat': [('#e8a35e', '#fff3e0'), ('#5a5048', '#d9d4cc'), ('#f4ead2', '#c98f5c')],
                 'dog': [('#a5753f', '#f4ead2', '#6e4626'), ('#2b211a', '#c9b68e', '#c9b68e'), ('#e9c46a', '#fff8e0', '#fff8e0')],
                 'turtle': [('#5d8a4a', '#c9b68e'), ('#7a5a3a', '#e9c46a'), ('#3f6b6e', '#bfe0d8')]}
        p = pet_look(pets, looks); o = Image.new('RGBA', (animals.width, animals.height + p.height), (106, 152, 84, 255))
        o.alpha_composite(animals); o.paste(p, (0, animals.height)); o.resize((o.width * 5, o.height * 5), 0).save(sys.argv[1])
        print('hats', {k: [tuple(q) for q in v[:len(POSES)]] for k, v in SPOT.items()})
    else:
        out = os.path.join(HERE, '../../assets/sprites'); save_frames(animals, f'{out}/animals.png', S, S); save_frames(pets, f'{out}/pets.png', S, S)
