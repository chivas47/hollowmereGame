# Builds assets/sprites/trees.png: python3 tools/sprites/trees.py assets/sprites/trees.png [preview.png]
# The fruit trees (redrawn in roadmap 304 with the brushes of woods.py: a tree of its own for every fruit). 48 x 64 cells,
# the tree's own tile the 16 x 16 at (16, 48), as on woods.png. A row per fruit, in the order of TREES_SHEET.rows
# (src/data/sprites.js). Columns: stages 0 to 4 in spring, then in summer, autumn and winter, then one fruit as it hangs,
# its middle at (24, 32). The game hangs up to three of them on a grown tree at TREES_SHEET.spots, which are inside its
# crown (tests/farm-trees.test.mjs). A new fruit: a row at the end here and in `rows`. To paint it by hand, edit the PNG: this
# script then keeps it.
import sys
from carve import *
from woods import crown, wood, snowy, caps, dots, tufts, three, sheet_of, OAKBARK, PALEBARK, FIRBARK, SPRING, SUMMER, AUTUMN, WINTER, W, H, FOOT

GREYBARK = ramp('#cfc8bc', '#a69f94', '#7f7972', '#5a5653', '#393739')
REDBARK = ramp('#b88a78', '#8f6256', '#6c4640', '#4b302f', '#2e1f21')
WHITE, PINK = ramp('#ffffff', '#f6f0e4', '#d8ccc0'), ramp('#ffe4ee', '#f4a4c0', '#c86c90')

# leaf: its colours by season (winter: only an evergreen's); at: the grown crown's clumps, back to front; forks, trunk (thick,
# tall, way): the wood, and what winter shows of it; bloom: (colours, how many) in spring; gap: how ragged the leaves are
KINDS = {
  'plum': dict(bark=REDBARK, trunk=(5, 36, 90), bloom=(WHITE, 24), gap=0,     # a neat round head, purple in the leaf
    leaf=three('#a4c880 #74a05c #567a4e #44583f #302f36', '#8cac74 #64865a #50644c #433f4a #2e2836', '#d8809c #a85078 #7c385e #562a48 #351d30'),
    forks=((.36, 44, .46), (.4, -46, .46), (.6, 28, .4), (.66, -30, .4)),
    at=[(24, 24, 7, 6), (16.5, 29, 6.5, 6), (31.5, 28, 6.5, 6), (24, 31, 8.5, 6.5), (17.5, 36, 6, 5), (30.5, 36, 6, 5), (24, 38, 7, 4)]),
  'loquat': dict(bark=GREYBARK, trunk=(5, 34, 90), bloom=None, gap=.1,        # broad, dark, evergreen, in big leaves
    leaf=three(*['#a8c878 #5c9458 #357048 #23503c #17342e'] * 3, '#98bc80 #54885c #32664a #224a3e #172f2e'),
    forks=((.4, 52, .46), (.44, -52, .46), (.6, 30, .4), (.64, -30, .4)),
    at=[(24, 26, 8, 5), (14.5, 31, 6.5, 5), (33.5, 31, 6.5, 5), (20, 32, 7, 5), (29, 33, 7, 5), (17, 38, 7, 4.4), (31, 38, 7, 4.4), (24, 39, 7, 4)]),
  'fig': dict(bark=GREYBARK, trunk=(4.4, 26, 90), stems=((21, 116), (27, 64)), bloom=None, gap=.16,   # low and wide, from several stems
    leaf=three('#b8dc78 #84b850 #589444 #3a6c3c #244a32', '#98c860 #64a048 #427e3e #2c5c36 #1c402e', '#f0d868 #d0ac40 #a07c30 #6c542a #44361f'),
    forks=((.4, 46, .5), (.46, -46, .5), (.7, 24, .4)),
    at=[(24, 32, 8, 5.4), (13.5, 38, 6, 5), (34.5, 38, 6, 5), (19, 37, 6.4, 5), (29.5, 37, 6.4, 5), (15, 45, 6, 4.4), (33, 45, 6, 4.4), (24, 44, 8, 5)]),
  'nectarine': dict(bark=REDBARK, trunk=(4.6, 34, 90), bloom=(PINK, 34), gap=.05,   # pruned open, like a cup: three heads on three boughs
    leaf=three('#bce080 #88bc5c #5c9850 #3e7044 #284c38', '#9ccc6c #68a454 #46824a #306040 #204434', '#fcc864 #e8963c #bc6630 #84442c #542c24'),
    forks=((.3, 42, .6), (.32, -42, .6), (.5, 4, .46), (.7, 30, .3), (.74, -30, .3)),
    at=[(24, 24, 6, 5.4), (13.5, 28, 6, 5.4), (34.5, 27.5, 6, 5.4), (24, 29, 6, 4.4), (15, 34, 6, 4.4), (33, 34, 6, 4.4)]),
  'pear': dict(bark=OAKBARK, trunk=(4.8, 44, 90), bloom=(WHITE, 38), gap=0,   # a tall spire
    leaf=three('#b4dc80 #7cb458 #528e4a #366840 #224836', '#90c464 #5c9a4c #3c7842 #28563a #1a3e30', '#fce474 #e4b844 #b48434 #7c582a #4c3820'),
    forks=((.3, 28, .4), (.36, -28, .4), (.5, 24, .36), (.56, -24, .36), (.72, 22, .28), (.78, -22, .28)),
    at=[(24, 16, 4, 4.6), (24, 22, 5.6, 5), (20, 28, 5.4, 5), (28, 27, 5.4, 5), (24, 32, 7, 5), (17.5, 36, 5.4, 4.6), (30.5, 35, 5.4, 4.6), (24, 39, 8, 4.6)]),
  'persimmon': dict(bark=FIRBARK, trunk=(5.4, 38, 90), bloom=None, gap=.04,   # wide shoulders and hanging skirts, a fire in autumn
    leaf=three('#acd070 #78a850 #508646 #35603c #214232', '#7cb45c #4c8c48 #306a40 #205038 #16382e', '#fcb05c #ec7434 #c44a2c #8c302a #561f22'),
    forks=((.42, 60, .46), (.46, -60, .46), (.62, 38, .4), (.68, -40, .4)),
    at=[(24, 21, 7, 5.4), (17, 26, 7, 5.4), (31, 26, 7, 5.4), (12.5, 33, 5, 6), (35.5, 33, 5, 6), (24, 30, 8, 6), (18, 36, 6, 5), (30, 36, 6, 5)]),
}
# how big it is at each stage (a share of the grown tree) and how much of its trunk
SIZE = {1: (.36, .34), 2: (.56, .56), 3: (.8, .8), 4: (1, 1)}

def tree(name, stage):
    k = KINDS[name]; seed = 60 + 7 * list(KINDS).index(name)
    def draw(c, s):
        pal = k['leaf'][s]
        if stage == 0:   # a whip in the ground: two pairs of leaves, or buds
            c.line(24, FOOT, 24, 51, k['bark'][2]); c.line(25, FOOT, 25, 54, k['bark'][3])
            for x, y, d in ((23, 56, -1), (25, 54, 1), (23, 52, -1), (25, 51, 1)):
                if pal is None: c.put(x, y, k['bark'][1]); continue
                for q, t in (((x, y), 2), ((x + d, y - 1), 1), ((x + 2 * d, y - 1), 0 if d < 0 else 1), ((x + d, y), 3), ((x + 2 * d, y), 2)): c.put(*q, pal[t])
            return
        size, tall = SIZE[stage]; w, n, way = k['trunk']; w = max(2, w * (.4 + .6 * size)); n = round(n * tall); lift = lambda y: FOOT - (FOOT - y) * tall
        clumps = [(24 + (x - 24) * size, lift(y), max(2.4, rx * size), max(2.2, ry * size)) for x, y, rx, ry in k['at']]
        bare = pal is None; forks = k['forks'] if bare else tuple((a, t, z * .75) for a, t, z in k['forks'][:3])
        for x, lean in k.get('stems', ()) if stage > 1 else (): wood(c, k['bark'], 24 + (x - 24) * size, w * .7, round(n * .9), lean, .0, forks[:2], foot=False)
        wood(c, k['bark'], 24, w, n if bare else round(n * .8), way, 0, forks, foot=stage > 2)
        if bare: snowy(c, 56, 1)
        else:
            crown(c, clumps, pal, seed + stage, k['gap'] if stage > 2 else 0)
            if s == WINTER: caps(c, clumps[:3], seed)
        if s == SPRING and k['bloom'] and stage > 2: dots(c, pal, round(k['bloom'][1] * (.5 if stage == 3 else 1)), seed, k['bloom'][0], True)
        if stage > 2: tufts(c, 18, 30, 4, s)
    return draw
# the fruit as they hang, by their rows; every one has its shine and its stalk
FRUIT = {
  'plum': (ramp('#c49ae0', '#8c58b4', '#6a3a8a', '#4a2868', '#2e1a44'), ['.33.', '1022', '1122', '2223', '.23.']),
  'loquat': (ramp('#fff0b0', '#fcc864', '#f0a83a', '#c47c28', '#84501c'), ['.12.', '1012', '1122', '2223', '.23.']),
  'fig': (ramp('#b08098', '#84506c', '#5a3050', '#40223c', '#281626'), ['.12.', '.12.', '1022', '1122', '2223', '.33.']),
  'nectarine': (ramp('#ffe0a0', '#ffac68', '#f07a4a', '#c44a38', '#84302c'), ['.12.', '10123', '11223', '12233', '.233.']),
  'pear': (ramp('#f4f8b0', '#dce47c', '#c0cc50', '#8ea03c', '#5c6c2c'), ['.12.', '.12.', '1022', '1122', '2223', '.23.']),
  'persimmon': (ramp('#ffd088', '#fc9c44', '#e8701a', '#b44c18', '#743018'), ['.33..', '10122', '11223', '12233', '.233.']),
}
def fruit(name):
    def draw(c, s):
        pal, rows = FRUIT[name]; x0, y0 = 24 - max(map(len, rows)) // 2, 32 - len(rows) // 2
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != '.': c.put(x0 + i, y0 + j, pal[int(ch)])
        c.put(24, y0 - 1, OAKBARK[3])
        if name == 'persimmon': c.put(23, y0, hexc('#5c7c3c')); c.put(24, y0, hexc('#3e5c30'))
    return draw
def cells():
    out = []
    for name in KINDS:
        for i in range(21):
            c = Cell(W, H, i % 5 * 7 + 5 + len(name)); s, stage = divmod(i, 5)
            (fruit(name) if i == 20 else tree(name, stage))(c, min(s, 3)); c.outline(bottom=i == 20); out.append(c)
    return out

if __name__ == '__main__': sheet_of(cells(), 21, sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/trees.png', sys.argv[2] if len(sys.argv) > 2 else None)
