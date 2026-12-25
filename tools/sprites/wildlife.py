# Can build assets/sprites/penstock.png (v276, roadmap 92a), the village pen's animals:
#   python3 tools/sprites/wildlife.py assets/sprites --rebuild-penstock
# The hand-tuned penstock.png is preserved unless --rebuild-penstock is passed. The birds are tools/sprites/birds.py.
#
# penstock.png: 24x24 frames, 8 columns, facing right, feet at (12, 23); one row each for the sheep and the cow,
# colours drawn in. frames: 0 stand, 1-4 the walk (four beats), 5 graze (head down), 6 graze (chewing), 7 call.
#
# Drawn as letters like tools/sprites/monsters.py: B b c the body lit, mid, deep; W a shine; anything else an ink
# colour. Outlines are worked out, darker than the colour they edge.
import sys
from PIL import Image
from artsrc import save_sheet

INK = {'K': '#2b211a', 'O': '#e0a030', 'o': '#b07020', 'L': '#a06a3a', 'E': '#f4ead2', 'P': '#e2a0a0', 'p': '#c07878',
       'G': '#6aa444', 'g': '#4f8a34', 'H': '#d9c9a0', 'R': '#c8505a', 'F': '#3b3430', 'f': '#5a4e46',
         'S': '#3a3028', 's': '#5a4a3e', 'D': '#4a4a52', 'e': '#514d54'}
WOOL = {'B': '#f6f2e6', 'b': '#e2dccb', 'c': '#c8bfac', 'W': '#ffffff', 'x': '#a89e8a'}

def pad(rows):
    w = max(len(r) for r in rows)
    return [r.ljust(w, '.') for r in rows]

def over(rows, patch, x, y):
    out = [list(r) for r in pad(rows)]
    for j, pr in enumerate(patch):
        for i, ch in enumerate(pr):
            if ch == '.': continue
            while len(out) <= y + j: out.append(['.'] * len(out[0]))
            while len(out[y + j]) <= x + i: out[y + j].append('.')
            out[y + j][x + i] = ch
    return [''.join(r) for r in out]

# ---- pen animals ----
SHEEP_BODY = [
    '..bBbBBbBBbB....',
    '.bBBWWBbBBbBBb..',
    'bBBWBBbBBbBBBBb.',
    'bBbBBBBbBBBbBBb.',
    'bBBBbBBBBbBBBBb.',
    'cbBbBBbBBBbBBbc.',
    '.cbbcbbcbbcbbc..',
]
SHEEP_HEAD = {   # a black face with a woolly topknot, an ear out to the side, a white eye-glint
    'up':    (13, -3, ['..BBb.', 'fFFFF.', '.FFEFF', '.FFFFF', '..FFfF', '...FF.']),
    'down':  (14, 2, ['.BBb..', 'fFFF..', '.FFEF.', '.FFFF.', '..FFF.', '..FfF.', '.GgGg.']),
    'chew':  (14, 2, ['.BBb..', 'fFFF..', '.FFEF.', '.FFFF.', '..FFF.', '..FfF.', '...G..']),
    'call':  (13, -4, ['..BBb.', 'fFFFF.', '.FFEFF', '.FFFFF', '..FFRF', '..FRF.', '...F..']),
}
COW_BODY = [
    '....bBBBBBBBBb....',
    '..bBWWBBSSBBBBb...',
    '.bBWBBBSSSBBBBBb..',
    'bBBBBBBBSBBBSSBBb.',
    'bSSBBBBBBBBSSSBBb.',
    'bSSSBBBBBBBBSBBBb.',
    'cbSBBBBBBBBBBBBbc.',
    '.cbbbbPPbbbbbbbc..',
]
COW_HEAD = {
    'up':    (15, -3, ['H..H..', 'HbbbH.', '.bBBBb', '.BKBBB', '.BBBBB', '..PPPP', '..PpPP']),
    'down':  (16, 3, ['H..H.', 'HbbbH', '.bBBB', '.BKBB', '.BBBB', '.PPPP', '.PpPP', '.GgGg']),
    'chew':  (16, 3, ['H..H.', 'HbbbH', '.bBBB', '.BKBB', '.BBBB', '.PPPP', '.PpPP', '..G..']),
    'call':  (15, -4, ['H..H..', 'HbbbH.', '.bBBBb', '.BKBBB', '.BBBBB', '..PPPP', '..PRRP', '...PP.']),
}
# Legs, three rows (leg, leg, hoof): standing, then four beats (stride, pass, stride, pass). Thin for the sheep.
SHEEP_LEGS = {'stand': ['..F..F.....F..F..', '..F..F.....F..F..', '..K..K.....K..K..'],
              'walk': [['..F..F.....F..F..', '.F....F...F....F.', '.K....K...K....K.'],
                       ['...FF.......FF...', '...FF.......FF...', '...KK.......KK...'],
                       ['..F..F.....F..F..', '..F...F...F...F..', '..K...K...K...K..'],
                       ['...FF.......FF...', '...FF.......FF...', '...KK.......KK...']]}
COW_LEGS = {'stand': ['.SS..SS....SS..SS.', '.SS..SS....SS..SS.', '.KK..KK....KK..KK.'],
            'walk': [['.SS..SS....SS..SS.', 'SS....SS.SS....SS.', 'KK....KK.KK....KK.'],
                     ['..SSSS......SSSS..', '..SSSS......SSSS..', '..KKKK......KKKK..'],
                     ['.SS..SS....SS..SS.', '.SS...SS..SS..SS..', '.KK...KK..KK..KK..'],
                     ['..SSSS......SSSS..', '..SSSS......SSSS..', '..KKKK......KKKK..']]}

def animal(body, heads, LEGS, f):
    pose = 'up' if f <= 4 else 'down' if f == 5 else 'chew' if f == 6 else 'call'
    legs = LEGS['stand'] if f in (0, 5, 6, 7) else LEGS['walk'][f - 1]
    hx, hy, head = heads[pose]
    top, W = 4, len(body[0]) + 6
    upper = over(['.' * W] * top + [r.ljust(W, '.') for r in body], head, hx, top + hy)   # body and head
    bob = 1 if f in (2, 4) else 0   # the body dips on the passing beats, over the legs' top row
    rows = over(['.' * W] * (top + len(body) + len(legs)), legs, 0, top + len(body))
    return over(rows, upper, 0, bob)

def outline_cells(cells):
    """The outline: every empty neighbour of a drawn cell, keyed to the colour it edges."""
    edge = {}
    for i, j in cells:
        for q in ((i + 1, j), (i - 1, j), (i, j - 1), (i, j + 1)):
            if q not in cells and q not in edge: edge[q] = (i, j)
    return edge

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def darker(c): return tuple(int(v * 0.45 + w * 0.1) for v, w in zip(c, (60, 36, 24)))

def pen_sheet():
    S = 24
    img = Image.new('RGBA', (S * 8, S * 2), (0, 0, 0, 0))
    for row, (body, heads, legs, x0) in enumerate([(SHEEP_BODY, SHEEP_HEAD, SHEEP_LEGS, 2), (COW_BODY, COW_HEAD, COW_LEGS, 0)]):
        for f in range(8):
            rows = pad(animal(body, heads, legs, f)); y0 = 23 - len(rows) + 1
            cells = {(x0 + i, y0 + j): ch for j, r in enumerate(rows) for i, ch in enumerate(r) if ch != '.'}
            col = lambda ch: hexc(WOOL[ch]) if ch in WOOL else hexc(INK[ch])
            for (x, y), src in outline_cells(cells).items():
                if 0 <= x < S and 0 <= y < S: img.putpixel((f * S + x, row * S + y), darker(col(cells[src])) + (255,))
            for (x, y), ch in cells.items():
                if 0 <= x < S and 0 <= y < S: img.putpixel((f * S + x, row * S + y), col(ch) + (255,))
            for (x, y), ch in cells.items():
                if not (0 <= x < S and 0 <= y < S) or (x, y + 1) in cells:
                    continue
                img.putpixel((f * S + x, row * S + y), darker(col(ch)) + (255,))
    return img

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--rebuild-penstock']
    if '--rebuild-penstock' in sys.argv: save_sheet(pen_sheet(), f"{args[0] if args else 'assets/sprites'}/penstock.png", force=True)
    else: print('Preserving penstock.png; pass --rebuild-penstock to replace it.')
