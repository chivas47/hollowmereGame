# Builds assets/sprites/ducks.png, the ducks on the mere and the village pond (roadmap 215):
#   python3 tools/sprites/ducks.py assets/sprites/ducks.png [preview.png]
#
# 24x24 frames, 4 columns, facing right (code mirrors them), sitting on the water: the last row of a duck is row 16 and
# what is under it (the hull in the water, the ripples) is drawn in code (render/wildlife.js). A row each: drake, hen,
# duckling (DUCKS_SHEET.rows in src/data/sprites.js). Frames: 0 and 1 swim (the head pushes forward), 2 tail up to
# feed, 3 preen (a duckling looks behind it). Letters are parts, coloured and shaded as in birds.py:
#   C crown  H cheek  X the stripe through the eye  E eye  G neck ring  N back  W wing  S the blue on it, s its white edge
#   R breast  L flank  T tail  D under the tail  B bill  b its tip  K a foot
import sys
from PIL import Image
from artsrc import save_sheet
from birds import DEEP, EYE, LIGHT, hexc, mix

S, BASE = 24, 16
BODY = ['t..........GGGG...', 'TT...NNNNNNNRRRR..', '.TTNNWWWWWWNNRRRR.', '..TDWWWWWsssWRRRR.', '..DDLWWWSSSLLRRRR.', '...DLLLLLLLLLRR...']
def pushed(rows, n): return ['.' + r if i < n else r + '.' for i, r in enumerate(rows)]
HEAD = ['...........CCCC...', '..........CCCCCC..', '..........CCXEHBBB', '..........HHHHHBBb', '...........HHHH...']
YOUNG = ['T..NNNNRRR.', 'TNNWWWNRRR.', '.NWWWLLLR..']
YHEAD = ['.....CCCC..', '....CCCCCC.', '....HXXEHBB', '....HHHHHH.']
SHAPES = {
  'duck': [
    HEAD + BODY, pushed(HEAD + BODY, 5),
    ['....tT......', '...TTTD..K..', '...TTDDDKK..', '..NNDDDLLL..', '..NWWDDLLL..', '.NWWWLLLLLL.', '.NWWsLLLLLL.', '.WWWSsLLLRR.', '.WWWSLLLRRR.'],
    ['.......CCCC.......', '......CCCCCC......', '...BBBHEXCCC......', '...bBBHHHHHH......', '.......HHHHH......'] + ['t.......GGGGG.....'] + BODY[1:]],
  'duckling': [
    YHEAD + YOUNG, pushed(YHEAD + YOUNG, 4),
    ['...T....', '..TNN...', '..NNNN..', '.NNWLLL.', '.NWWLLL.'],
    ['....CCCC...', '...CCCCCC..', '.BBHEXXHH..', '...HHHHHH..'] + YOUNG],
}
FOLLOW = {'X': 'C', 'H': 'C', 'G': 'H', 'D': 'T', 't': 'T', 's': 'S', 'S': 'W', 'b': 'B', 'L': 'R'}
DUCKS = {
  # a bottle-green head, a white ring, a chestnut breast, grey flanks, a black stern with a curl
  'drake': ('duck', dict(C='#24764b', H='#1f6844', G='#f4f0e4', N='#8a7866', W='#a0a6a6', S='#2f6fb8', s='#f2f2ec', R='#7c4630', L='#c6c8c2', T='#e6e4da', D='#2c2c34', t='#2c2c34', B='#e6b83c', b='#8a6c28', K='#e8803a')),
  # mottled brown, a dark cap and eye stripe, an orange bill
  'hen': ('duck', dict(C='#5e432e', H='#c49c70', X='#4a3424', G='#b08a60', N='#7c5a3c', W='#84603f', S='#2f6fb8', s='#f2f2ec', R='#a87c52', L='#b48c60', T='#c8a67c', D='#a07850', t='#c8a67c', B='#d88a3a', b='#6a4a2c', K='#e8803a')),
  # yellow down, a brown cap, stripe and back
  'duckling': ('duckling', dict(C='#7a5a34', H='#f0d070', X='#5e432a', N='#80603a', W='#92703f', R='#f0d070', L='#e8c464', T='#6e5030', B='#b08a58')),
}

def colour(parts, ch):
    while ch not in parts: ch = FOLLOW[ch]
    return hexc(parts[ch])

def paint(name, f):
    shape, parts = DUCKS[name]
    rows = SHAPES[shape][f]
    # both swims sit at the same place: the body stays put and the head moves
    w = max(map(len, SHAPES[shape][0 if f == 1 else f]))
    x0, y0 = (S - w) // 2, BASE + 1 - len(rows)
    cells = {(x0 + i, y0 + j): ch for j, r in enumerate(rows) for i, ch in enumerate(r) if ch != '.'}
    out = {}
    for (x, y), ch in cells.items():   # the outline, a deep tone of the part it edges; none under the waterline
        if ch in 'Kt' or (ch in 'Bb' and shape == 'duckling'): continue
        base = mix(colour(parts, 'C' if ch == 'E' else ch), DEEP, 0.72)
        for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
            if q in cells or q[1] > BASE: continue
            if q not in out or sum(base) < sum(out[q]): out[q] = base
    for (x, y), ch in cells.items():
        if ch == 'E': out[x, y] = EYE; continue
        c = colour(parts, ch)
        if ch not in 'KSs':
            if (x, y - 1) not in cells: c = mix(c, LIGHT, 0.28)
            elif y == BASE: c = mix(c, DEEP, 0.24)
            elif name == 'hen' and ch in 'NWRLD' and (x * 3 + y * 5) % 7 in (0, 3): c = mix(c, DEEP, 0.34)   # mottling
            elif ch == 'W' and cells.get((x, y + 1)) not in ('W', 'S', 's'): c = mix(c, DEEP, 0.2)
        out[x, y] = c
    ex, ey = next(((x, y) for (x, y), ch in cells.items() if ch == 'E'), (None, None))
    if ex is not None and name == 'drake': out[ex, ey - 1] = mix(out[ex, ey - 1], (255, 255, 255), 0.35)   # a glint, so a dark eye reads on dark green
    return out

def build(path, preview=None):
    img = Image.new('RGBA', (S * 4, S * len(DUCKS)), (0, 0, 0, 0))
    for row, name in enumerate(DUCKS):
        for f in range(4):
            for (x, y), c in paint(name, f).items(): img.putpixel((f * S + x, row * S + y), c + (255,))
    save_sheet(img, path)
    if preview:
        bg = Image.new('RGBA', img.size, (58, 127, 184, 255)); bg.alpha_composite(img)
        bg.resize((img.width * 8, img.height * 8), Image.NEAREST).save(preview)

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/ducks.png', sys.argv[2] if len(sys.argv) > 2 else None)
