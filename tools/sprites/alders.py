# Builds assets/sprites/alders.png: python3 tools/sprites/alders.py assets/sprites/alders.png [preview.png]
# The farm's wild alders (redrawn in roadmap 304 with the brushes of woods.py, so they stand beside the woods' trees).
# 48 x 64 cells, the tree's own tile the 16 x 16 at (16, 48), as on woods.png. Columns: stages 0 (the cone) to 4
# (grown), then the tree tap. Rows: spring, summer, autumn, winter. The tap's drop of syrup is drawn in code
# (render/sprites.js drawTap). To paint it by hand, edit the PNG: this script then keeps it.
import sys
from carve import *
from woods import crown, wood, snowy, dots, tufts, three, cells, sheet_of, OAKBARK, SPRING, AUTUMN, WINTER, W, H, FOOT

BARK = ramp('#a8988a', '#83736a', '#62544e', '#443a38', '#2a2426')
LEAF = three('#a4cc78 #6ca658 #44804a #2c5c3e #1c3e30', '#84b868 #549250 #387246 #26523a #18382c', '#dcc060 #b4943e #866a32 #5e4a2a #3c3020')
CONE = [hexc('#6e4a30'), hexc('#38241c')]
CATKIN = [hexc('#d8c468'), hexc('#a08a3c')]
FORKS = ((.34, 40, .42), (.42, -42, .42), (.56, 34, .36), (.62, -36, .36), (.76, 28, .3), (.8, -30, .28))
# a stage: its trunk (thick, tall) and its clumps, back to front: a tall egg of a crown, narrower than an oak's
STAGES = {
  1: ((2, 11), [(22, 50, 3, 2.6), (26, 49, 3, 2.6), (24, 46, 3, 3)]),
  2: ((2.4, 20), [(20.5, 45, 4.4, 4), (27.5, 44.5, 4.4, 4), (24, 39, 4.8, 5), (24, 46, 4.6, 3.6)]),
  3: ((3.4, 29), [(24, 33, 5, 5), (19, 39, 5, 4.6), (29, 38, 5, 4.6), (24, 38, 6, 5), (20, 44, 5, 4), (28, 44, 5, 4)]),
  4: ((5, 45), [(24, 16, 5, 5), (19, 23, 6, 5.4), (29, 22, 6, 5.4), (24, 24, 7, 6), (15.5, 31, 6, 5.4), (32.5, 30, 6, 5.4), (24, 32, 8, 6), (18, 38, 6.4, 4.6), (30, 38, 6.4, 4.6), (24, 40, 6, 4)]),
}
def cone(c, s):   # pushed into a little turned earth
    earth = ramp('#a47c54', '#80593a', '#634430', '#483226', '#30221c')
    c.solid(disc(24, 59.4, 5, 2), earth, .1)
    c.solid(disc(24, 56.4, 2.4, 3.2), ramp('#d09a60', '#a87244', '#80502f', '#5a3724', '#3a241a'), 0)
    for x, y in ((23, 55), (25, 56), (23, 58), (25, 58)): c.put(x, y, CONE[1])
    c.put(24, 52, OAKBARK[3])
def alder(stage):
    def draw(c, s):
        (w, n), clumps = STAGES[stage]; forks = FORKS if stage > 1 else ((.5, 40, .4), (.6, -40, .4))
        if s == WINTER: wood(c, BARK, 24, w, n, 90, 0, forks, foot=stage > 2); snowy(c, 56, 1)
        else:
            wood(c, BARK, 24, w, n - (3 if stage < 4 else 10), 90, 0, forks[:2] if stage > 2 else (), foot=stage > 2); crown(c, clumps, LEAF[s], 41 + stage)
        if stage == 4:
            if s == SPRING: dots(c, LEAF[s], 12, 4, CATKIN)
            if s == AUTUMN: dots(c, LEAF[s], 10, 4, CONE)
        if stage > 2: tufts(c, 18, 30, stage, s)
    return draw
def tap(c, s):   # a spile in the trunk and a pail under it
    iron, pail = ramp('#d8dce4', '#a8acb6', '#7c808a', '#54575f', '#33353c'), ramp('#d09a64', '#aa7446', '#825434', '#5c3a28', '#3a251c')
    c.rect(25, 47, 4, 1, iron[1]); c.rect(28, 48, 1, 1, iron[2])
    c.solid({(x, y) for y in range(50, 57) for x in range(25 + (y > 54), 32 - (y > 54))}, pail, 0)
    c.rect(25, 50, 7, 1, pail[0]); c.rect(26, 54, 5, 1, iron[2])
    c.line(25, 49, 28, 48, iron[3]); c.line(31, 49, 28, 48, iron[3])

FRAMES = [('cone', cone), *((f'alder{n}', alder(n)) for n in (1, 2, 3, 4)), ('tap', tap)]

if __name__ == '__main__': sheet_of(cells(FRAMES), len(FRAMES), sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/alders.png', sys.argv[2] if len(sys.argv) > 2 else None)
