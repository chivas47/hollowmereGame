# Builds assets/sprites/tools.png (v211): python3 tools/sprites/tools.py assets/sprites/tools.png [preview.png]
# Layout (assets/sprites/README.md): tool and weapon icons, 16x16, one column per tool in the order of TOOLS_SHEET.order
# and one row per upgrade tier (data/upgrades.js; v411: TOOLS_SHEET.tiers rows, a tool past its last tier repeats it).
# Colours are drawn in; each tier recolours the tool's metal (or the rod's wood) by TIERS below. The same pictures are the tools in the farmer's hand (render/animation.js): held at (4, 12), or at
# (3, 10) for the can and the pan, so every handle runs through that point as before.
#
# Drawn as letters from one palette: H W w V wood lit to dark, S M m n steel, Y y gold, E e cream, R r red, B b d the
# can's blue, L leather. Every silhouette gets an outline in a darker version of the colour it borders.
import sys
from PIL import Image
from artsrc import save_sheet

PAL = {'H': '#d9a46a', 'W': '#a5753f', 'w': '#8a5a32', 'V': '#5c371e',
       'S': '#f4f7fa', 'M': '#c9d0d7', 'm': '#9aa3ab', 'n': '#6f7a84',
       'Y': '#f6d878', 'y': '#c9a043', 'E': '#f4ead2', 'e': '#c9bca0', 'R': '#e05a4a', 'r': '#a03030',
       'B': '#b8d0e2', 'b': '#7d9bb3', 'd': '#5d7a90', 'L': '#6e4626', 'G': '#e9c46a'}
ART = {
  'hoe': [
    '................',
    '.........nmmmmn.',
    '.........mSSSMm.',
    '.........nMMMmn.',
    '..........nWmn..',
    '..........HWw...',
    '.........HWw....',
    '........HWw.....',
    '.......HWw......',
    '......HWw.......',
    '.....HWw........',
    '....HWw.........',
    '...HWw..........',
    '...VWw..........',
    '...VV...........',
    '................',
  ],
  'rod': [
    '...............w',
    '..............wE',
    '.............w.E',
    '............w..E',
    '...........w...E',
    '..........w....E',
    '.........w.....E',
    '........W......E',
    '.......W......RRR',
    '......W.......RSR',
    '.....W........EEE',
    '....ME.........e.',
    '...MnE..........',
    '..EEE...........',
    '..EeE...........',
    '..VV............',
  ],
  'pick': [
    '................',
    '.....nmmmn......',
    '....mSSSSMmn....',
    '...mMn...nMSMn..',
    '..mMn.....HnMSn.',
    '..mn.....HWw.nMn',
    '..n.....HWw...nm',
    '.......HWw.....n',
    '......HWw.......',
    '.....HWw........',
    '....HWw.........',
    '...HWw..........',
    '...VWw..........',
    '...VV...........',
    '................',
    '................',
  ],
  'sword': [
    '..............S.',
    '.............SMn',
    '............SMn.',
    '...........SMn..',
    '..........SMn...',
    '.........SMn....',
    '........SMn.....',
    '.......SMn......',
    '..Y...SMn.......',
    '..yY.SMn........',
    '...yYYn.........',
    '....LYy.........',
    '...LLyY.........',
    '..YLL..y........',
    '.yY.............',
    '................',
  ],
  'axe': [
    '........nmmmn...',
    '.......nMSSMmS..',
    '.......mMMMMMSS.',
    '.......mMWWMMSS.',
    '.......nmHWmmS..',
    '........nWwn....',
    '........HWw.....',
    '.......HWw......',
    '......HWw.......',
    '.....HWw........',
    '....HWw.........',
    '...HWw..........',
    '...VWw..........',
    '...VV...........',
    '................',
    '................',
  ],
  'pan': [
    '................',
    '................',
    '................',
    '................',
    '..HWWWWWWWWWW...',
    '.HwwwwwwwwwwwW..',
    '.WwEEeeeeeeewW..',
    '.WweeGeeeGeewWVV',
    '.WweeeeGeeeewWVV',
    '..WwwwwwwwwwwW..',
    '...VVVVVVVVVV...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  'can': [
    '................',
    '................',
    '....dddd........',
    '...d....d.......',
    '...d....d....dd.',
    '..BBBBBBBB..dBB.',
    '..BSBBBBBb.dBb..',
    '..BSBBBBBbdBb...',
    '..BBBBBBBbBb....',
    '..BBBBBBBbb.....',
    '..BBBBBBBb......',
    '..bbbbbbbb......',
    '..dddddddd......',
    '................',
    '................',
    '................',
  ],
  'dagger': [
    '................',
    '................',
    '................',
    '................',
    '............S...',
    '...........SMn..',
    '..........SMn...',
    '.........SMn....',
    '........SMn.....',
    '.....Y.SMn......',
    '.....yYMn.......',
    '......LYy.......',
    '.....LLyY.......',
    '....YL..y.......',
    '................',
    '................',
  ],
  'club': [
    '.........WWWW...',
    '........WHHWWw..',
    '.......WHWWnWWw.',
    '.......WWWWWWWw.',
    '.......WnWWWwWw.',
    '........WWWWww..',
    '........HWwww...',
    '.......HWw......',
    '......HWw.......',
    '.....HWw........',
    '....HWw.........',
    '...HWw..........',
    '...VWw..........',
    '...VV...........',
    '................',
    '................',
  ],
  # v426: the pick and the axe seen end on, for a swing facing up or down (render/animation.js, data/animation.js
  # SWINGS endOn). Their heads lie in the plane of the swing, so from in front they run in line with the handle: the
  # pick's crossbar a pointed bar round the handle's end, the axe's blade a wedge thinning to its edge at the tip.
  # The hoe has none: its blade lies across the swing and is wide from in front as from the side.
  'pickEnd': [
    '................',
    '................',
    '.............S..',
    '...........SM...',
    '..........SMm...',
    '.........SMmn...',
    '........SMm.....',
    '........Mm......',
    '.......m........',
    '.....HWw........',
    '....HWw.........',
    '...HWw..........',
    '...VWw..........',
    '...VV...........',
    '................',
    '................',
  ],
  'axeEnd': [
    '................',
    '.............S..',
    '............SM..',
    '...........SMn..',
    '..........nMMn..',
    '.........nmmn...',
    '........HWw.....',
    '.......HWw......',
    '......HWw.......',
    '.....HWw........',
    '....HWw.........',
    '...HWw..........',
    '...VWw..........',
    '...VV...........',
    '................',
    '................',
  ],
}
# Each tier's metal, laid over the steel letters S M m n (lit to dark).
COPPER  = {'S': '#f8d2ae', 'M': '#e08c4c', 'm': '#b0602c', 'n': '#743a1a'}
STEEL   = {'S': '#e6edf2', 'M': '#8e9dab', 'm': '#5f6e7c', 'n': '#36414d'}   # darker gunmetal, apart from the basic tools' light iron
GOLD    = {'S': '#fff4c2', 'M': '#f2cf5e', 'm': '#c9982c', 'n': '#856016'}
UMBRITE = {'S': '#ead9ff', 'M': '#ab82e4', 'm': '#7a4fb0', 'n': '#4a2c74'}
def onto(metal, letters):   # the same metal on other letters, lit to dark (the can's B b d, the pan's rim H W w V)
    return {a: metal[b] for a, b in letters.items()}
CAN = {'S': 'S', 'B': 'M', 'b': 'm', 'd': 'n'}
RIM = {'H': 'S', 'W': 'M', 'w': 'm', 'V': 'n'}
# Per tool, the palette changes of each tier in data/upgrades.js order (tier 0 first); keep one per tier there.
# tests/tool-tiers.test.mjs checks the sheet has a row for every tier.
TIERS = {
  'hoe':  [{}, COPPER],
  'axe':  [{}, COPPER],
  'pick': [{}, COPPER, STEEL, GOLD, UMBRITE],
  'pickEnd': [{}, COPPER, STEEL, GOLD, UMBRITE],
  'axeEnd':  [{}, COPPER],
  'can':  [{}] + [onto(m, CAN) for m in (COPPER, STEEL, GOLD, UMBRITE)],
  'pan':  [onto(m, RIM) for m in (COPPER, STEEL, GOLD, UMBRITE)],
  'rod':  [{},                                                                   # bamboo
           {'W': '#e2c48e', 'w': '#b8955a', 'V': '#8a6a3e'},                     # ashwood, pale
           {'W': '#6a5550', 'w': '#46342f', 'V': '#2e2220', 'M': '#f2cf5e', 'n': '#856016'}],   # ironwood, dark with a gold reel
}
ROWS = max(len(t) for t in TIERS.values())

ORDER = ['hoe', 'rod', 'pick', 'sword', 'axe', 'pan', 'can', 'dagger', 'club', 'pickEnd', 'axeEnd']

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def darker(c): return tuple(int(v * 0.42 + w * 0.12) for v, w in zip(c, (60, 36, 24)))

def frame(kind, tier=0):
    tiers = TIERS.get(kind, [{}])
    pal = {**PAL, **tiers[min(tier, len(tiers) - 1)]}
    px = {}
    for y, row in enumerate(ART[kind]):
        for x, ch in enumerate(row[:16]):
            if ch != '.': px[(x, y)] = hexc(pal[ch])
    out = {}
    for (i, j) in sorted(px, key=lambda q: (q[1], q[0])):
        for q in ((i + 1, j), (i - 1, j), (i, j - 1), (i, j + 1)):
            if q in px or q in out or not (0 <= q[0] < 16 and 0 <= q[1] < 16): continue
            if kind == 'rod' and px[(i, j)] == hexc(pal['E']) and i >= 15: continue   # no outline on the fishing line
            out[q] = darker(px[(i, j)]) + (255,)
    for q, c in px.items(): out[q] = c + (255,)
    return out

def build(path, preview=None):
    img = Image.new('RGBA', (16 * len(ORDER), 16 * ROWS), (0, 0, 0, 0))
    for n, kind in enumerate(ORDER):
        for t in range(ROWS):
            for (x, y), c in frame(kind, t).items(): img.putpixel((n * 16 + x, t * 16 + y), c)
    save_sheet(img, path)
    if preview:
        bg = Image.new('RGBA', img.size, (90, 74, 60, 255)); bg.alpha_composite(img)
        bg.resize((img.width * 8, img.height * 8), Image.NEAREST).save(preview)

if __name__ == '__main__':
    build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/tools.png', sys.argv[2] if len(sys.argv) > 2 else None)
