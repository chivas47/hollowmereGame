# 313: a first draft of the farmhouse's front, art/buildings/house.png, four frames (summer, winter, what is lit at night,
# marks), as art/README.md "Buildings" says. Painted by hand after: a picture painted since is kept.
#   python3 tools/sprites/farmhouse_draft.py [--overwrite-painted]     then building_sheet.py
#
# (0, 0) is the corner of the building's first tile. It stands on five tiles by three: walls on x 1 to 78, y 22 to 47, the
# door in the middle, on x 33 to 46. Kept clear: x 66 to 79 from y 32 down, where the mailbox stands (systems/mail.js), and
# a place on each post for the reckoning's lamps (systems/reckoning.js), 4 wide and 6 tall. The roof stays under
# y -16, the top of the farm. Walls, roof, windows and snow are the shops' own (shopfronts_draft.py).
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import save_sheet
from carve import mix, ramp, box, poly, INK, STONE, WOOD, GOLD
import shopfronts_draft as shops
from shopfronts_draft import BRICK, CREAM, HONEY, LEAF, OAK, PINE, RED, ROCK, SNOW, SOOT, WHITE

W, H, LEFT, TOP, BASE = 128, 112, 16, 48, 46   # BASE: the row the stones at its foot begin on
ROOF = ramp('#d8705a', '#b85040', '#9a3c32', '#742c2a', '#4c1e20')
SHUT = ramp('#7ab09c', '#548a7a', '#3e6e62', '#2c5049', '#1c3632')
LAMPS = ((1, 27), (26, 27), (50, 27), (75, 27))   # one on each post

class House(shops.Front):
    def edge(s, k=0.62):
        snow = set(SNOW)
        rim = [(x, y) for x, y in s.px if y < BASE and any(q not in s.px for q in ((x - 1, y), (x + 1, y), (x, y - 1)))]
        for q in rim:
            if s.px[q] not in snow: s.px[q] = mix(s.px[q], INK, k)
    def image(s, layer):
        im = Image.new('RGBA', (W, H))
        for (x, y), c in layer.items():
            if 0 <= x + LEFT < W and 0 <= y + TOP < H: im.putpixel((x + LEFT, y + TOP), tuple(c) + (255,))
        return im
    def shutters(s, x, y, w, h):
        """a pair, laid back on the wall either side of glass x, y, w, h"""
        for x0 in (x - 5, x + w + 1):
            s.fill(box(x0, y - 1, 4, h + 2), SHUT[1])
            for j in range(h + 2):
                for i in range(4): s.put(x0 + i, y - 1 + j, SHUT[0] if i == 0 else SHUT[3] if i == 3 else SHUT[1] if j % 2 else SHUT[2])
    def box_of_flowers(s, x, y, w):
        for i in range(w):
            if s.snow: s.put(x + i, y - 1, SNOW[1] if i % 5 else SNOW[2])
            else:
                s.put(x + i, y - 1, LEAF[1] if i % 3 else LEAF[2])
                if i % 3 == 1: s.put(x + i, y - 2, (RED[0], GOLD[0], WHITE[0])[i // 3 % 3])
                elif i % 3 == 2: s.put(x + i, y - 2, LEAF[1])
        s.trim(x, y, w, 3, WOOD)

def house(s):
    # the chimney, behind the ridge
    stack = box(58, -12, 11, 20); s.masonry(stack, BRICK, BRICK[4], 5, 3, rough=False)
    s.trim(57, -13, 13, 3, ROCK); s.fill(box(60, -14, 7, 1), SOOT[3]); s.marks[(63, -14)] = (255, 0, 255)
    if s.snow: s.ledge(57, -14, 3); s.ledge(67, -14, 3)
    # the wall, boards on a stone foot, a post at each corner
    s.boards(box(1, 20, 78, 28), CREAM, 4, 20)
    for x in (1, 76): s.trim(x, 20, 3, 26, WHITE)
    # the roof, hipped at both ends, its eaves past the walls
    roof = poly([(-6, 22), (13, -5), (66, -5), (85, 22)]); s.tiles(roof, ROOF, 5, 4)
    s.fill(box(13, -6, 54, 2), ROOF[1]); s.fill(box(13, -6, 54, 1), ROOF[0])   # the ridge
    for x in range(14, 66, 6): s.put(x, -5, ROOF[3])
    s.fill(box(-6, 21, 92, 1), ROOF[4]); s.fill(box(-5, 22, 90, 1), WOOD[3])   # the eave
    s.cap(roof | box(13, -6, 54, 2), 4)
    if s.snow: s.ledge(-6, 20, 92)
    s.shade(1, 78, 23, 3, 0.4)
    # the windows, with shutters and flowers
    for x in (12, 57):
        s.shutters(x, 29, 11, 9); s.window(x, 29, 11, 9, WHITE, bars=(5,), cross=4, sill=False); s.box_of_flowers(x - 2, 40, 15)
    # the porch: a gable on two posts over the door, a step before it
    s.fill(box(31, 24, 18, 22), CREAM[2])
    for x, y in box(31, 24, 18, 22): s.put(x, y, mix(CREAM[3], INK, 0.22) if y % 4 == 3 else mix(CREAM[2], INK, 0.12))
    d = House(s.snow); d.door(ramp('#b0744a', '#8c5434', '#6a3c28', '#482820', '#2c1816'), frame=WHITE, glass=True)
    for (x, y), c in d.px.items(): s.put(x + 16, y + 16, c)
    for (x, y), c in d.pane.items(): s.pane[(x + 16, y + 16)] = c
    s.window(35, 29, 10, 3, WHITE, bars=(3, 6), sill=False)   # the light over it
    gable = {(x, y) for x, y in box(25, 7, 30, 17) if abs(x - 39.5) <= (y - 7) * 0.95 + 1 and y < 22}
    s.fill(gable, CREAM[1])
    for x, y in gable:
        if y % 4 == 1: s.put(x, y, CREAM[3])
    s.trim(24, 22, 32, 2, WHITE); s.shade(31, 48, 24, 3, 0.45)
    s.stamp(35, 14, '''
..0000..
.012210.
01222210
01222210
.012210.
..0000..''', WHITE); s.fill(box(37, 16, 4, 2), WOOD[3])   # a round vent
    s.fill(box(38, 15, 2, 4), WOOD[3])
    rim = set()
    for x in range(21, 59):
        y = round(abs(x - 39.5) * 0.95 + 3.5); rim |= {(x, y + j) for j in range(4) if y + j < 24}
    for x, y in rim:
        d0 = y - round(abs(x - 39.5) * 0.95 + 3.5); s.put(x, y, ROOF[(0, 1, 2, 4)[d0]])
    s.cap(rim, 2, False)
    for x in (27, 50):   # its posts, on stone feet
        s.trim(x, 24, 3, 20, WHITE); s.fill(box(x - 1, 43, 5, 5), ROCK[1]); s.fill(box(x - 1, 43, 5, 1), ROCK[0]); s.fill(box(x + 3, 44, 1, 4), ROCK[3])
        s.fill(box(x - 1, 25, 5, 1), WHITE[1])
    foot(s)
    # logs split for the stove under the left window, a rose up the right corner of the porch
    s.stamp(4, 40, '''
..tt.....
.tccT....
.tccTtt..
.TtTtccT.
tt.TtccT.
ccTttTTtt
ccTccTccT
TTTTTTTTT'''[1:], WOOD)
    if s.snow: s.ledge(6, 39, 2); s.ledge(9, 41, 2)
    if not s.snow:
        for x, y in ((51, 41), (52, 39), (51, 36), (50, 34), (52, 32), (51, 30), (53, 28), (54, 26), (52, 26), (55, 25), (51, 43)):
            s.fill({(x, y), (x + 1, y), (x, y + 1)}, LEAF[2]); s.put(x, y, LEAF[1])
        for x, y in ((52, 40), (50, 36), (53, 32), (54, 27), (52, 29)): s.fill({(x, y), (x + 1, y)}, RED[0]); s.put(x + 1, y + 1, RED[2])
    for x, y in LAMPS: s.marks[(x, y)] = (255, 128, 0)

def foot(s):
    for x in range(1, 79):
        if 33 <= x <= 46 or (x, 47) not in s.px: continue
        if any(a <= x < a + 5 for a in (26, 49)): continue
        s.put(x, 46, STONE[1] if x % 6 else STONE[3]); s.put(x, 47, STONE[3] if x % 6 else STONE[4])

def picture():
    out = Image.new('RGBA', (W * 4, H)); fronts = []
    for f, snow in enumerate((False, True)):
        s = House(snow); house(s); s.edge(); fronts.append(s); im = s.image(s.px)
        for x in range(1, 79):   # its shadow at its foot
            if not im.getpixel((x + LEFT, 48 + TOP))[3]: im.putpixel((x + LEFT, 48 + TOP), (0, 0, 0, 77))
        out.paste(im, (f * W, 0))
    out.paste(fronts[0].image(fronts[0].seen()), (2 * W, 0)); out.paste(fronts[0].image(fronts[0].marks), (3 * W, 0))
    return out

if __name__ == '__main__': save_sheet(picture(), os.path.join('art', 'buildings', 'house.png'))
