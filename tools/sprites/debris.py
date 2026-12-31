# Builds assets/sprites/debris.png (v198): python3 tools/sprites/debris.py assets/sprites/debris.png
# Layout (assets/sprites/README.md): 16x16 frames over the tile, a column per kind in the order of DEBRIS_SHEET.order
# (src/data/sprites.js), its looks under one another, then the same under snow (roadmap 334). Colours are drawn in; the game shifts them by season (SEASON_WASH).
#
# Drawn as letters like tools/sprites/forage.py: rows of letters from (x0, y0), a palette per kind, a one-pixel outline
# in a darker version of the colour it borders. No ground shadow: the game's lighting engine casts it (roadmap 179).
import sys
from PIL import Image
from artsrc import save_sheet

S = 16
ORDER = ['grass', 'weeds', 'stone', 'twig', 'stump', 'copperrock', 'ironrock', 'crate', 'alderstump', 'meteorite']

STONE = {'S': '#a09c94', 's': '#7d7a73', 'H': '#c8c4ba', 'r': '#5e5b55', 'k': '#4c4a45', 'M': '#8fb552', 'm': '#5f8a3c'}
COPPER = {'S': '#9a968e', 's': '#77746d', 'H': '#c4c0b6', 'r': '#58554f', 'O': '#d98a4a', 'o': '#a85e2a', 'P': '#f6b47e'}
IRON = {'S': '#8c8a87', 's': '#6a6865', 'H': '#b4b2ae', 'r': '#4e4c4a', 'O': '#c9ccd6', 'o': '#8f94a2', 'P': '#f4f7fc'}
TWIG = {'H': '#b58a5c', 'T': '#8a6440', 't': '#5e4028', 'E': '#e0bd86', 'e': '#b88e58', 'G': '#7fc35f', 'g': '#4f9440'}
LEAF = {'G': '#7dba4c', 'g': '#4f8f3a', 'd': '#36662a'}
TUFT = {'G': '#7cc85c', 'g': '#4fa040', 'd': '#3a7a32'}
STUMP_WOOD = {'R': '#d8b07a', 'r': '#a8804e', 'k': '#6b4a2a'}
STUMP = {**STUMP_WOOD, 'B': '#7a4e2c', 'b': '#56341c', 'M': '#8fb552', 'm': '#5f8a3c'}
ALDERSTUMP = {**STUMP_WOOD, 'B': '#7a5a3a', 'b': '#5a3e26', 'M': '#8fb552', 'm': '#5f8a3c'}

ROCK = [
  '.....SSSSS....', '...SSHHSSSSs..', '..SHHSSOoSSss.', '.SHSSSSoSSSss.', '.SSOPSSSSSsss.', 'SSSOoSSSSOPsss',
  'SSSSSSSSSoosss', 'sSSSSSsSSSsssr', '.ssSPOsssssrr.', '..sssossssrr..', '....rrrrrr....',
]
ROCK2 = [
  '......SSSS....', '....SHHHSSs...', '...SHHSSSSss..', '..SHSSPOSsss..', '.SHSSSOoSssss.', '.SSSSSSSssOPs.',
  'SSPOSSSsssoosr', 'SSOoSSssPOsssr', 'sSSSSsssOosssr', '.sssssssssrrr.', '...rrrrrrrr...',
]

# kind: [(palette, x0, y0, rows), ...], one per look: the game gives a tile one of them, always the same (334).
ART = {
  'grass': [(TUFT, 1, 4, [
    '.......G......', '..G....Gg..G..', '..Gg..gGg..Gg.', '.gGg..gGg.gGg.', '.gGgG.gGggGgg.', '.ggGGgggGgGgg.',
    'g.gGGgGggGGg.g', 'gg.gGgGgGGgggg', 'gggggGggGgggg.', '.dgggggggggdd.', '..dddddddddd..']),
   (TUFT, 1, 4, [
    '...G......G...', '...Gg.G...Gg..', 'G..gG.Gg.gGg..', 'Gg.gGggG.gGg.G', 'gG..gGgGggG.gG', '.gGggGgGGgGgGg',
    '.ggGggGGgGggG.', '..gGgGgGgGgGg.', '.gggGggGggggg.', '.ddgggggggggd.', '...ddddddddd..']),
  ],
  # v215: leafy tips instead of yellow flowers, so the whole weed is green and the autumn wash turns it all.
  'weeds': [(LEAF, 1, 3, [
    '.....G..........', '....GgG...G.....', '.....g...GgG....', '.Gg..g.G..g..Gg.', '.gGg.gGg..g.gGg.', '..gGgg.g.gggGg..',
    '...gGg..gGgg....', '.GgggGg.gg..gG..', '..gGgdggg..gGg..', '...ggdgggggg....', '....dddddddd....']),
   # broad leaves lying open, like a dock or a plantain
   (LEAF, 1, 4, [
    '......GG......', '.....GGgg.....', '.GG..GGgg.GG..', 'GGGg.GGgg.GGgg', 'gGGgg.Ggd.GGgg', '.gGGggGgdgGgg.',
    '..gGGgggdGgg..', 'GGGggGgdgggGGG', 'gGGGggdggGGGgg', '.ggggddddgggg.', '....dddddd....']),
   # nettles: three stems of paired leaves
   (LEAF, 1, 3, [
    '......GG......', '.....GGgg.....', '..GG..gd..GG..', '.GGgg.gd.GGgg.', '..gdGGgdgg.gd.', '.GgdgGGggG.gdg', 'GGgdgg.gdGGgdg',
    '.ggdGGGgdggggd', '..GgdgGggdGgd.', '.gGGgdggdgGgg.', '..ggdgddgdgg..', '....dddddd....']),
  ],
  'stone': [(STONE, 2, 6, [
    '....SSSSS...', '..SSHHSSSSs.', '.SHHSSSSSSss', 'SHSSSSSsSSss', 'SSSSSSSSssss', 'sSSSSsSssssr', '.ssssssssrr.', '...rrrrrr...']),
   # a big one and a small one against it
   (STONE, 1, 5, [
    '..SSSSS.......', '.SHHHSSs......', 'SHHSSSSss.....', 'SHSSSSSsskSS..', 'SSSSsSSsskHSSs', 'sSSSSSsskSSSss', 'sssSssssksSssr',
    '.ssssssrkrsrr.', '...rrrr...rr..']),
   # a broken one: flat faces meeting at an edge
   (STONE, 2, 4, [
    '....HHHH....', '...HHHHHs...', '..HHHHHSss..', '.HHHHHSSsss.', '.SSHHSSSsss.', 'SSSSSSSkssss', 'SSSSSSSkssrr', 'SSSSSSSksrrr',
    'sSSSSSskrrr.', '.sssssrrrr..']),
   # an old one with moss on its shoulder
   (STONE, 2, 5, [
    '...MMMM.....', '..MMMMmSSs..', '.MMmMSSSSss.', '.mmSSSSSSsss', 'SmSSSSsSSsss', 'SSSsSSSSssss', 'SSSSSSSsssmr', 'sssssssssmMm',
    '..rrrrrrrrm.']),
  ],
  # 418: no thick log among them (its round cut end read as a snout). An outline fills a gap of two pixels: keep shoots apart.
  'twig': [(TWIG, 1, 5, [
    '......g.......', '.....gGg......', '......t.......', '......Tt....HE', '.......Tt.HHTt', '.....HHTTTTtt.', '...HHTTttt....',
    '.HHTttt.......', 'ETtt..........']),
   # a straight one lying the other way, a leafy shoot near its thin end
   (TWIG, 1, 5, [
    '..........gg..', '.........gGGg.', 'EH.......tGg..', 'eTHH....Tt....', '.tTTHH.Tt.....', '...tTTHTHH....', '.....tTTTTHH..', '.......ttTTTHT', '..........tttt']),
   # a bare forked one
   (TWIG, 1, 4, [
    '.T.........HT.', '.tT.......HTt.', '..tT.....HTt..', '...tT...HTt...', '....tTTHTt....', '.....HTTt.....', '.....HTt......', '....HTt.......', '...EHTt.......', '...eet........']),
   # two dropped across each other
   (TWIG, 1, 5, [
    'HE............', '.HTt.......gG.', '..HTt......gGg', '...HTt...HTTg.', '....HTtHHTtt..', '.....HTTtt....', '..HHHTTTt.....',
    'EHTtt..HTt....', 'ttt.....HTE...']),
  ],
  'stump': [(STUMP, 1, 3, [
    '...rRRRRRRr...', '.rRRrrrrrRRRr.', '.RRrRRRRRrRRR.', '.RRrRrrrRrRRr.', '.BRRrrrrrRRrB.', '.BbrRRRRRrrbB.', '.BBbbbbbbbbBB.',
    '.BbBBbBBBbBBb.', '.BbBBbBBBbBBb.', '.BbBBbBBbBBbb.', 'BBbBBbBBbBBbbB', 'BbbBbbBBbBbbbb', '.bb.bb.bb.bb..']),
   # split across its top, moss down one side
   (STUMP, 1, 3, [
    '...rRRRRRRr...', '.rRRrrkrrRRRr.', '.RRrRRkRRrRRR.', '.RRrRkrrRrRRr.', '.MMRrkrrrRRrB.', '.MMMkRRRRrrbB.', '.mMMmbbbbbbBB.',
    '.BmMBbBBBbBBb.', '.BbmBbBBBbBBb.', '.BbBBbBBbBBbb.', 'BBbBBbBBbBBbbB', 'BbbBbbBBbBbbbb', '.bb.bb.bb.bb..']),
  ],
  'copperrock': [(COPPER, 1, 4, ROCK), (COPPER, 1, 4, ROCK2)],
  'ironrock': [(IRON, 1, 4, ROCK), (IRON, 1, 4, ROCK2)],
  'crate': [({'F': '#8a5a30', 'f': '#5e3a1e', 'C': '#c9955a', 'c': '#a8743e', 'H': '#e0b47a', 'B': '#5fa8d3', 'b': '#3f7fa8'},
            2, 5, [
    'FFFFFFFFFFFF',
    'FHCCcFFHCCcF',
    'FCCCcFFCCCcF',
    'FCCCcFFCCCcF',
    'FFFFFFFFFFFF',
    'FHCCcFFHCCcF',
    'FCCCcFFCCCcF',
    'FBBCcFFCCCcF',
    'FBbCcFFCCCcF',
    'ffffffffffff',
  ])],
  # v218: a meteorite: a dark pitted rock, scorched, with glints of ore and a faint glow in its cracks.
  'meteorite': [({'S': '#6a6470', 's': '#4a4450', 'H': '#8a8494', 'r': '#2e2a34', 'O': '#b98ae0', 'o': '#7a4fb0', 'F': '#f08a3a'}, 1, 2, [
    '....ssSSSSs...',
    '..sSSHHSSSSs..',
    '.sSHHSsSSOSSs.',
    '.SSHSSSSSSosS.',
    'sSSSsrSSSSSSss',
    'sSOSSrFrSSSSss',
    'sSoSSSrSSOSSss',
    'sSSSSSSSSoSsss',
    '.sSSsSSSSSSsr.',
    '.ssSSSSOSSssr.',
    '..sssSSosssr..',
    '...rrrrrrrr...',
  ])],
  'alderstump': [(ALDERSTUMP, 3, 6, [
    '..rRRRRr..', '.RRrrrrRR.', '.RrRRRRrR.', '.BRrrrrRB.', '.BbRRRRbB.', '.BbBBbBBb.', '.BbBBbBBb.', 'BBbBbbBbbB', '.bb.bb.bb.']),
   # one the axe left a splinter on
   (ALDERSTUMP, 3, 5, [
    '.....rR...', '..rRRrRr..', '.RRrrrrRR.', '.RrRRkRrR.', '.BRrkrrRB.', '.BbRRRRMM.', '.BbBBbBMM.', '.BbBBbBmm.', 'BBbBbbBbbB', '.bb.bb.bb.']),
  ],
}

# Winter: snow lies on what faces up, thick on a broad top, a line of it along a stick: DEEP, how many pixels
# deep it lies at most. Plants are drawn in their dried colours, dusted.
DRY = {'G': '#c0b688', 'g': '#958c62', 'd': '#6b6446'}
DEEP = {'stone': 3, 'copperrock': 3, 'ironrock': 3, 'meteorite': 3, 'stump': 5, 'alderstump': 4, 'crate': 2, 'twig': 1, 'weeds': 1, 'grass': 1}
WINTER_BARE = {'stone': {'M': 'S', 'm': 's'}, 'stump': {'M': 'B', 'm': 'b'}, 'alderstump': {'M': 'B', 'm': 'b'}}   # moss dies back
SNOW, SNOW2 = (250, 253, 255), (214, 228, 242)

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def outline(c): return tuple(int(v * 0.42 + w * 0.12) for v, w in zip(c, (60, 36, 24)))

def frame(kind, look, winter=False):
    pal, x0, y0, rows = ART[kind][look]
    if winter: pal = DRY if kind in ('weeds', 'grass') else {**pal, **{k: pal[v] for k, v in WINTER_BARE.get(kind, {}).items()}}
    px, snow = {}, set()
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.' or (winter and kind == 'twig' and ch in 'Gg'): continue
            px[(x0 + i, y0 + j)] = hexc(pal[ch])
    if winter: snow = lay_snow(kind, px)
    out = {}
    for (i, j) in sorted(px, key=lambda k: (k[1], k[0])):
        for q in ((i + 1, j), (i - 1, j), (i, j - 1), (i, j + 1)):
            if q in px or not (0 <= q[0] < S and 0 <= q[1] < S): continue
            if q not in out: out[q] = ((104, 124, 152) if (i, j) in snow else outline(px[(i, j)])) + (255,)
    for q, c in px.items(): out[q] = c + (255,)
    return out

# Recolours the pixels of px that snow covers; returns them.
def lay_snow(kind, px):
    top = {}
    for (x, y) in px: top[x] = min(y, top.get(x, 99))
    deep, snow, lo, hi = DEEP[kind], set(), min(top), max(top)
    for x, y in top.items():
        edge = min(x - lo, hi - x)
        if kind in ('weeds', 'grass'):
            if y <= top.get(x - 1, 99) and y <= top.get(x + 1, 99): px[(x, y)] = SNOW; snow.add((x, y))   # the tips only
            continue
        n = deep if edge > 1 else max(1, deep - 1) if edge == 1 else (0 if deep > 1 else 1)
        if deep > 2 and x % 4 == 1: n -= 1      # its lower edge is uneven
        if y > min(top.values()) + (5 if deep > 1 else 99): n = min(n, 1)
        for d in range(n):
            if (x, y + d) in px: px[(x, y + d)] = SNOW; snow.add((x, y + d))
    if deep > 1:                                 # its shaded lower edge
        for (x, y) in snow:
            if (x, y + 1) not in snow and (x, y - 1) in snow: px[(x, y)] = SNOW2
    return snow

def build(path):
    looks = max(map(len, ART.values()))
    img = Image.new('RGBA', (S * len(ORDER), S * looks * 2), (0, 0, 0, 0))
    for n, kind in enumerate(ORDER):
        for v in range(len(ART[kind])):
            for w in (0, 1):
                for (x, y), c in frame(kind, v, w == 1).items(): img.putpixel((n * S + x, (v + w * looks) * S + y), c)
    save_sheet(img, path)

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/debris.png')
