# Builds assets/sprites/props.png (v212): python3 tools/sprites/props.py assets/sprites/props.png [preview.png]
# Layout (assets/sprites/README.md): things on cave and special tiles, 16x16 over the tile, one row in the order of
# PROPS_SHEET.order (the map characters). No ground: the tile sets draw what lies under each (PROP_GROUND in
# src/render/tiles.js), so everything around a prop stays transparent. Lava and the hot spring fill their whole tile
# and repeat edge to edge, so they get no outline.
#
# Drawn as letters like tools/sprites/placed.py, from one palette of materials; each prop gets a one-pixel outline in a
# darker version of the colour it borders. The six rock kinds share one boulder, each with its own ore.
import sys
from PIL import Image
from artsrc import save_sheet

PAL = {
  # stone                                                   wood
  'S': '#d0ccc2', 'M': '#a39e96', 'm': '#7f7a73', 'n': '#5c5853', 'N': '#3f3c38',
  'H': '#d9a46a', 'W': '#a5753f', 'w': '#8a5a32', 'V': '#5c371e',
  # metal, gold, dark, fire
  'I': '#c9d0d7', 'i': '#8d939a', 'j': '#5f6870', 'J': '#3f4850',
  'Y': '#f6d878', 'y': '#e9b44c', 'z': '#b88a2a',
  'K': '#120e0c', 'k': '#2b211a',
  'F': '#ffe08a', 'f': '#f08a3a', 'R': '#d8482a', 'r': '#a8321e', 'q': '#7a1e14',
  # water, cart, stall, cabinet
  'A': '#7fc6d0', 'a': '#4f9aa8', 'b': '#3a7f8c', 'E': '#e6f6f8',
  'P': '#8a5a9a', 'p': '#6a4078', 'G': '#7fbf5a', 'X': '#d8484a', 'B': '#5fa8d3', 'C': '#c0443a', 'U': '#3f5a6a', 'u': '#2f4250',
  'L': '#a070c8', 'T': '#7fc4e8',
}
ROCK = [
  '................',
  '................',
  '.....nmmmmn.....',
  '...nmSSMMMmmn...',
  '..nMSMMMMMMmmn..',
  '.nMSMMOoMMMMmmn.',
  '.mMMMMooMMMMmmn.',
  '.mMMMMMMMMOoMmn.',
  '.mMMOoMMMMMoMmn.',
  '.nmMMoMMMMMMmmn.',
  '.nmmMMMMMMMmmnn.',
  '..nmmmmmmmmmnn..',
  '...nnnnnnnnnn...',
  '................',
  '................',
  '................',
]
def rock(ore, shade):
    rows = [r_.replace('O', 'O').replace('o', 'o') for r_ in ROCK]
    if ore is None: rows = [r_.replace('O', 'S').replace('o', 'm') for r_ in rows]
    return rows, ({'O': ore, 'o': shade} if ore else {})

ART = {
  '~': ([
    'rrqqrrrrrrqqrrrr',
    'rRRRrrqqrRRRRrrq',
    'RfffRrqqRffffRrq',
    'RfFFfRqqRfFFfRrr',
    'RffffRqqrRffRrqq',
    'rRRRRrqqqrRRrqqq',
    'qrrrrqqqqqrrqqqr',
    'qqqqqqrrrqqqqqrR',
    'rrqqqrRRRrqqqrRf',
    'RRrqrRfffRrqqRfF',
    'fRrqRffFFfRqqRff',
    'fRrqRfFFffRqqrRR',
    'RrqqrRfffRrqqqrr',
    'rqqqqrRRRrqqqqqq',
    'qqrrqqrrrqqqrrqq',
    'qrRRrqqqqqqrRRrq',
  ], {}),
  '>': ([
    '..nnnnnnnnnnnn..',
    '.nMSSMMMMMMMMmn.',
    '.nMMnnnnnnnnMmn.',
    '.nMnKKKKKKKKnmn.',
    '.nMnKKKKKKKKnmn.',
    '.nSnKKKKKKKKnmn.',
    '.nMnKKKKKKKKnmn.',
    '.nMnKKKKKKKKnmn.',
    '.nMnKKKKKKKKnmn.',
    '.nMnKKqrrqKKnmn.',
    '.nSnKqrRRrqKnmn.',
    '.nMnqrRffRrqnmn.',
    '.nMnrRfFFfRrnmn.',
    '.nMnRfFFFFfRnmn.',
    '.nmnfFFFFFFfnmn.',
    '.nnnnnnnnnnnnnn.',
  ], {}),
  '=': ([
    '..........f.....',
    '.........fFf....',
    '..........f.....',
    '.....rRffRr.....',
    '................',
    '..iIIIIIIIIIIj..',
    'iIIIIIIIIIIIIIj.',
    '.jiiiiiiiiiiiJ..',
    '....jiiiiiJ.....',
    '.....jiiiJ......',
    '.....jiiiJ......',
    '....jiiiiiJ.....',
    '...jJJJJJJJJ....',
    '................',
    '................',
    '................',
  ], {}),
  'U': ([
    '....kKKKKKKk....',
    '....wYYYYYYw....',
    '....WkkkkkkW....',
    '....WHHHHHHW....',
    '....WkkkkkkW....',
    '....WkkkkkkW....',
    '....WkkkkkkW....',
    '....WHHHHHHW....',
    '....WkkkkkkW....',
    '....WkkkkkkW....',
    '....WkkkkkkW....',
    '....WHHHHHHW....',
    '....WkkkkkkW....',
    '....WkkkkkkW....',
    '....WkkkkkkW....',
    '....WHHHHHHW....',
  ], {}),
  '^': ([
    '..nnnnnnnnnnnn..',
    '.nWWWWWWWWWWWWn.',
    '.nHHHHHHHHHHHHn.',
    '.nwVKKKKKKKKVwn.',
    '.nWwKyYYYYyKwWn.',
    '.nWwKKKKKKKKwWn.',
    '.nWwKKKKKKKKwWn.',
    '.nWwKKKKfKKKwWn.',
    '.nWwKKKfFfKKwWn.',
    '.nWwKKKKfKKKwWn.',
    '.nWwKKKKKKKKwWn.',
    '.nWwKKKKKKKKwWn.',
    '.nWwKKKKKKKKwWn.',
    '.nWwKKKKKKKKwWn.',
    '.nVwKKKKKKKKwVn.',
    '.nnnnnnnnnnnnnn.',
  ], {}),
  '!': ([
    '................',
    '................',
    '....nmmmmmmn....',
    '..nmMSSMMMMmmn..',
    '.nMSmnnnnnnmMmn.',
    '.mMnKKKKKKKKnMm.',
    '.mnKKKKKKKKKKnm.',
    '.mnKKKKKKKKKKnm.',
    '.mnKKKKKKKKKKnm.',
    '.mnKKKKKKKKKKnm.',
    '.nMnKKKKKKKKnmn.',
    '.nmMnnnnnnnnmmn.',
    '..nnmmmmmmmmnn..',
    '....nnnnnnnn....',
    '................',
    '................',
  ], {}),
  'L': ([
    '................',
    '..nnnnnnnnnnnn..',
    '.nmKKKKKKKKKKmn.',
    '.nKKWkkkkkkWKKn.',
    '.nKKWHHHHHHWKKn.',
    '.nKKWkkkkkkWKKn.',
    '.nKKWkkkkkkWKKn.',
    '.nKKwHHHHHHwKKn.',
    '.nKKwkkkkkkwKKn.',
    '.nKKwkkkkkkwKKn.',
    '.nKKVwwwwwwVKKn.',
    '.nKKVkkkkkkVKKn.',
    '.nmKKKKKKKKKKmn.',
    '..nnnnnnnnnnnn..',
    '................',
    '................',
  ], {}),
  't': ([
    '................',
    '................',
    '................',
    '..VVVVVVVVVVVV..',
    '..VHHHHVVHHHHV..',
    '..VWWWWVVWWWWV..',
    '..VWwWWVVWwWWV..',
    '..VWWWWVVWWWWV..',
    '..VVVVVVVVVVVV..',
    '..VHHHHVVHHHHV..',
    '..VWWWWVVWWWWV..',
    '..VWWwWVVWWWwV..',
    '..VWWWWVVWWWWV..',
    '..VVVVVVVVVVVV..',
    '................',
    '................',
  ], {}),
  '$': ([
    '................',
    '................',
    '................',
    '...yWWWWWWWWy...',
    '..yWHHHHHHHHWy..',
    '..yWWWWWWWWWWy..',
    '..YVVVVyyVVVVY..',
    '..ywwwwYzwwwwy..',
    '..yWWWWyyWWWWy..',
    '..ywwwwwwwwwwy..',
    '..yWWWWWWWWWWy..',
    '..yVVVVVVVVVVy..',
    '..zzzzzzzzzzzz..',
    '................',
    '................',
    '................',
  ], {}),
  '|': ([
    '................',
    '................',
    '................',
    '................',
    '.....G..........',
    'WWWWWGWWWWWWHHH.',
    'HHHHHHHHHHHHwWHH',
    'WWWWWWWWWWWHWwWH',
    'wWWwWWWWwWWHWVWH',
    'WWWWWwWWWWWHWwWH',
    'wwwwwwwwwwwHwWHH',
    'VVVVVVVVVVVVHHH.',
    '................',
    '................',
    '................',
    '................',
  ], {}),
  '}': ([
    '................',
    '................',
    '........nmmn....',
    '.......nSMMmn...',
    '..nmmn.nMMMmn...',
    '.nSMMmnnmmmmn...',
    '.nMMMMmnnnnn....',
    '.nmmmmmn.nmmmn..',
    '..nnnnnnnSMMmmn.',
    '....nmmnnMMMMmn.',
    '...nSMMmnmmmmmn.',
    '...nMMMMmnnnnn..',
    '...nmmmmmn......',
    '....nnnnnn......',
    '................',
    '................',
  ], {}),
  ';': ([
    '................',
    '................',
    '..JJJJJJJJJJJJ..',
    '..JiIiIiIiIiIJ..',
    '..JKiKiKiKiKiJ..',
    '..JKiKiKiKiKiJ..',
    '..JKiKiKiKiKiJ..',
    '..JiiiiiiiiiiJ..',
    '..JKiKiKiKiKiJ..',
    '..JKiKiKiKiKiJ..',
    '..JKiKiKiKiKiJ..',
    '..JjjjjjjjjjjJ..',
    '..JJJJJJJJJJJJ..',
    '................',
    '................',
    '................',
  ], {}),
  '{': ([
    'aaaaaaaaaaaaaaaa',
    'aaEEAaaaaaaaaaaa',
    'aAAaaaaaaaaaEaaa',
    'aaaaaaaabaaaEaaa',
    'aaaaaaabbbaaaaaa',
    'aaAAAaaaaaaaaaaa',
    'aaaaaaaaaaaAAaaa',
    'aaaaaabaaaaaaaaa',
    'aaaaaaaaaaaaaaaa',
    'aaaEaaaaaaAAAAaa',
    'aaaEaaaaaaaaaaaa',
    'aaaaaaaaaabaaaaa',
    'aaAAAaaaaaaaaaaa',
    'aaaaaaaaaaaaEEaa',
    'aaaaaabbaaaaaaaa',
    'aaaaaaaaaaaaaaaa',
  ], {}),
  '?': ([
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '..UUUUUUUUUUUU..',
    '..UBBuBBuBBuBU..',
    '..UuuuuuuuuuuU..',
    '..uuuuuuuuuuuu..',
    '................',
    '................',
  ], {}),
  '¢': ([
    '................',
    '..YYYYYYYYYYYY..',
    '.YyyyyyyyyyyyyY.',
    '..PPPPPPPPPPPP..',
    '..PGGPPXXPPBBp..',
    '..PGGPPXXPPBBp..',
    '..PPPPPPPPPPPp..',
    '..ppppppppppppp.',
    '..pPPPPPPPPPPp..',
    '..pppppppppppp..',
    '...VV.....VV....',
    '..VHHV...VHHV...',
    '..VHVV...VHVV...',
    '...VV.....VV....',
    '................',
    '................',
  ], {}),
  '§': ([
    '.UUUUUUUUUUUUUU.',
    '.uUUUUUUUUUUUUu.',
    '.uuuuuuuuuuuuuu.',
    '..V..........V..',
    '..V..........V..',
    '..V.CBYGLCBY.V..',
    '..V.CBYGLCBY.V..',
    '..V.CBYGLCBY.V..',
    '.HHHHHHHHHHHHHH.',
    '.WWWWWWWWWWWWWW.',
    '.wWWWWWWWWWWWWw.',
    '.wwwwwwwwwwwwww.',
    '.VV..........VV.',
    '.VV..........VV.',
    '................',
    '................',
  ], {}),
  '¤': ([
    '................',
    '...yYYYYYYYYy...',
    '...yTTTTTTTTy...',
    '...yTXXTTTTTy...',
    '...yTXXTTGTTy...',
    '...yTTTTTTTTy...',
    '...yyyyyyyyyy.k.',
    '...yYYYYYYYYyk..',
    '...yYkkkkYYYk...',
    '...yYYYYYYYYy...',
    '...yYYkkkkYYy...',
    '...yYYkKKkYYy...',
    '...yYYYYYYYYy...',
    '...zzzzzzzzzz...',
    '................',
    '................',
  ], {}),
}
ROCKS = {'r': (None, None), 'c': ('#e0a066', '#a85e2a'), 'i': ('#e6ecf2', '#9aa3ab'), '%': ('#f6d878', '#c9a043'),
         '*': ('#c9a0ec', '#8a5ab0'), '#': ('#ffb070', '#e8862a')}
for k, (o, s) in ROCKS.items(): ART[k] = rock(o, s)
ORDER = ['~', '>', '=', 'r', 'c', 'i', '%', '*', '#', 'U', '^', '!', 'L', 't', '$', '|', '}', ';', '{', '?', '¢', '§', '¤']
FULL = {'~', '{'}    # whole-tile, repeating: no outline

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def darker(c): return tuple(int(v * 0.42 + w * 0.12) for v, w in zip(c, (60, 36, 24)))

def frame(key):
    rows, extra = ART[key]
    pal = {**PAL, **{k: v for k, v in extra.items() if v}}
    px = {}
    for y, row in enumerate(rows):
        assert len(row) == 16, (key, row, len(row))
        for x, ch in enumerate(row):
            if ch != '.': px[(x, y)] = hexc(pal[ch])
    out = {}
    if key not in FULL:
        for (i, j) in sorted(px, key=lambda q: (q[1], q[0])):
            for q in ((i + 1, j), (i - 1, j), (i, j - 1), (i, j + 1)):
                if q in px or q in out or not (0 <= q[0] < 16 and 0 <= q[1] < 16): continue
                out[q] = darker(px[(i, j)]) + (255,)
    for q, c in px.items(): out[q] = c + (255,)
    return out

def build(path, preview=None):
    img = Image.new('RGBA', (16 * len(ORDER), 16), (0, 0, 0, 0))
    for n, key in enumerate(ORDER):
        for (x, y), c in frame(key).items(): img.putpixel((n * 16 + x, y), c)
    save_sheet(img, path)
    if preview:
        bg = Image.new('RGBA', img.size, (70, 62, 56, 255)); bg.alpha_composite(img)
        bg.resize((img.width * 5, img.height * 5), Image.NEAREST).save(preview)

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/props.png', sys.argv[2] if len(sys.argv) > 2 else None)
