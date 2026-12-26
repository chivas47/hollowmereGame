# Builds assets/sprites/items.png (302): python3 tools/sprites/items.py assets/sprites/items.png [preview.png]
# What the Bag, the shops, the journal and the world show of an item that has no sheet of its own: 16 x 16 frames, ten a
# row, in the order of ITEMS_SHEET.order (src/data/sprites.js). A first drawing: paint any frame by hand after and a
# rebuild keeps it, drawing only the items added since at the end of the order (artsrc.save_frames, art/README.md).
#
# Fish look left. Most are fish(): the line of the back and of the belly column by column, coloured dark above and pale
# below, with their own fins, tail and marks put on it. What is no such shape (an octopus, a ray, a snail) is lettered.
import os, re, sys
from PIL import Image
from artsrc import ROOT, save_frames
from brush import INK, Pad
from carve import hexc, mix, ramp

N, PER = 16, 10
BLACK, WHITE = hexc('#17131a'), hexc('#fffdf4')

# ---- fish ----
TAILS = {   # by its middle row; it starts where the body ends
  'fork': ['..01', '.01.', '12..', '.12.', '..23'], 'deep': ['...0', '..01', '.12.', '12..', '.12.', '..23', '...3'],
  'fan': ['.01', '011', '112', '122', '.23'], 'square': ['011', '112', '122', '223'], 'round': ['.1.', '011', '122', '.2.'],
  'moon': ['..0', '.01', '.1.', '1..', '.2.', '.23', '..3'], 'small': ['.0', '1.', '.2'], 'veil': ['..00', '.011', '0112', '1122', '.122', '..23', '...3'],
}
def fish(p, x0, top, bot, side, belly, tail, fin, eye, fins=(), marks=(), mouth=None, dor=()):
    """top, bot: a hex digit a column, the first and last row of the body there; fins, marks: (x, y, rows, palette);
    dor: fins that stand on the back, (x, how long, how high, palette, 'fin' (falls away behind), 'sail', 'spiny' or 'quill')"""
    top, bot = [int(c, 16) for c in top], [int(c, 16) for c in bot]
    if tail:
        rows = TAILS[tail]; mid = (top[-1] + bot[-1]) / 2
        p.art(x0 + len(top) - 1, round(mid - (len(rows) - 1) / 2 + .01) , rows, leaf=fin)
    for x, y, rows, pal in fins: p.art(x, y, rows, leaf=pal)
    for x, w, h, pal, kind in dor:
        for i in range(w):
            if not 0 <= x + i - x0 < len(top): continue
            up = h * (1 - .75 * i / w) if kind == 'fin' else h * (1 - .5 * (i / w) ** 2) - (i % 2 * {'spiny': 1, 'quill': 3}.get(kind, 0))
            up = max(1, round(up - (i == 0) * {'fin': .6, 'quill': 0}.get(kind, 1))); y = top[x + i - x0]
            for j in range(up): p.put(x + i, y - 1 - j, pal[1 if j == up - 1 else 3 if i % 2 else 2])
    cells = {}
    for i, (t, b) in enumerate(zip(top, bot)):
        h = b - t + 1
        for j in range(h):
            q = (j + .5) / h
            c = side[3] if q < .22 else side[2] if q < .5 else side[1] if q < .66 else belly[1] if q < .86 else belly[2]
            if h > 3 and j == 1 and .15 < i / len(top) < .6: c = side[1]   # the light along the back
            if i > len(top) * .8 and q >= .5: c = belly[2] if q > .7 else side[2]
            cells[(x0 + i, t + j)] = c
    p.over(cells)
    for x, y, rows, pal in marks:
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != '.' and (x + i, y + j) in cells: p.put(x + i, y + j, pal[int(ch)])
    ex, ey = eye; p.put(ex, ey, BLACK); p.put(ex + 1, ey, WHITE)
    if mouth: p.dots(mouth, side[4])

R = lambda *c: ramp(*c)
SILVER = R('#ffffff', '#dfeaf0', '#b4c6d2', '#7f95a8', '#50627a'); PALE = R('#ffffff', '#f4f6f2', '#d4dcdc', '#a4b0b8', '#74808c')
CREAM = R('#fffdf0', '#f8eed4', '#e0cfa8', '#b49c74', '#806a4a')
STONE = R('#e4dccc', '#c0b5a0', '#968a76', '#6a6052', '#443c34'); MUD = R('#cdb48c', '#a38659', '#786040', '#54422e', '#36291e')
SAGE = R('#d8e6d4', '#aec4b0', '#82a08a', '#5a7866', '#3c5448'); REED = R('#dcea98', '#aecb62', '#82a044', '#5a7634', '#3a5028')
OLIVE = R('#d2d694', '#a8ac5e', '#7e823e', '#58602e', '#3a4022'); COPPER = R('#ffd09a', '#ee9a56', '#c96e34', '#944824', '#5e2c1a')
RED = R('#ffb49a', '#ee6a50', '#cc3f34', '#942a2c', '#5c1a22'); ROSE = R('#ffdcd8', '#f4a8a8', '#d8787e', '#a44e5a', '#6c303e')
BROOK = R('#f2dcb0', '#cda874', '#a07c50', '#74583c', '#4a3828'); ICE = R('#f0fcff', '#bfe0ee', '#8ab8d0', '#5c86a4', '#3a5a78')
STEEL = R('#dce8f0', '#a4bccc', '#7292a8', '#4c6a82', '#30465c'); DUSK = R('#e4dcf8', '#b8acdc', '#8c80b8', '#625a8c', '#403a62')
GOLD = R('#fff8b8', '#ffd95c', '#ecab30', '#b87820', '#7c4a18'); BLUE = R('#b4dcf4', '#5c9cd0', '#3870a4', '#264c78', '#183050')
GREEN = R('#c4e49c', '#86b85c', '#5a8c44', '#3e6636', '#284628'); ORANGE = R('#ffe09c', '#ffac4c', '#ee7e28', '#b8541e', '#743018')
SAND = R('#fff0c4', '#efd08c', '#d2a85c', '#a07a3e', '#6c4e2a'); SLATE = R('#c0ccd8', '#8c9cb0', '#627288', '#445266', '#2c3646')
MOSS = R('#c8d878', '#8caa48', '#5e7e38', '#40592e', '#283c22'); VIOLET = R('#d8b8f4', '#a27ed0', '#7454a4', '#4e3876', '#30224c')
PEARL = R('#ffffff', '#f4eef8', '#d4d8ec', '#a4accc', '#7078a0'); INKY = R('#8c84b0', '#5c5480', '#403a60', '#2c2844', '#1c1a2e')
BLUSH = R('#fff0ec', '#fcd4cc', '#ecaca8', '#c07c80', '#8a5058'); LIGHT = R('#ffffff', '#fffbc0', '#ffe67a', '#f0b84a', '#b07c30')
AQUA = R('#e4fff4', '#94ecd8', '#4cc4b8', '#2e8c90', '#1e5c68')

def minnow(p):   # a pair of slips of silver, one over the other
    for x, y, f in ((4, 3, SILVER), (1, 8, SILVER)):
        t = ''.join('%x' % (y + d) for d in (1, 0, 0, 0, 0, 1, 1, 1)); b = ''.join('%x' % (y + d) for d in (2, 3, 3, 3, 3, 3, 2, 2))
        fish(p, x, t, b, STEEL, PALE, 'small', f, (x + 1, y + 1), marks=[(x + 3, y + 2, ['1111'], PALE)])
def gudgeon(p): fish(p, 1, '876666677788', '99aaaaaaa999', STONE, CREAM, 'fan', STONE, (3, 7), [(4, 10, ['12', '.2'], STONE), (9, 9, ['12', '.2'], STONE)], [(4, 8, ['3..3..3'], STONE), (5, 7, ['3..3..3'], STONE)], mouth=[(1, 10), (2, 11)], dor=[(5, 5, 2, STONE, 'fin')])
def loach(p):   # long and whiskered, bent as it goes
    p.art(0, 5, ['..........222.', '..233....23332', '.2333322233.232', '222332333321.33', '.112233332211.3', '1.11111222211..', '1..1..1111.....', '.1.............'], leaf=MUD); p.dots([(5, 6), (7, 7), (9, 7), (11, 6), (8, 8)], MUD[4]); p.put(2, 7, BLACK); p.put(3, 7, WHITE)
def dace(p): fish(p, 1, '87655566677', '89aaaaaa998', SAGE, PALE, 'fork', SAGE, (3, 7), [(6, 10, ['12.', '.2.'], SAGE)], [(5, 6, ['4.4.4', '.4.4.', '4.4..'], SAGE)], dor=[(6, 4, 3, SAGE, 'fin')])
def perch(p): fish(p, 1, '87544456677', '89abbbba998', REED, CREAM, 'fork', ORANGE, (3, 7), [(5, 11, ['12', '.2'], ORANGE), (8, 10, ['12', '.2'], ORANGE)], [(5, 4, ['4.4.4', '4.4.4', '4.4.4', '4.4.4', '..4..'], REED)], dor=[(4, 6, 3, REED, 'spiny')])
def rudd(p): fish(p, 2, '8643334567', '9abcccba98', COPPER, GOLD, 'fork', RED, (4, 6), [(5, 12, ['12', '.3'], RED), (9, 10, ['12', '.2'], RED)], [(6, 6, ['1.1.', '.1.1', '1.1.'], GOLD)], dor=[(6, 4, 2, RED, 'fin')])
def trout(p): fish(p, 1, '87655556677', '99aaaaaa999', BROOK, CREAM, 'square', BROOK, (3, 7), [(4, 10, ['12', '.2'], ORANGE), (9, 9, ['12'], ORANGE)], [(5, 6, ['3.3.3.', '......', '.3.3.3'], BROOK), (6, 7, ['1..1'], RED)], dor=[(6, 4, 2, BROOK, 'fin')])
def char(p): fish(p, 1, '76544445666', '89abbbba998', STEEL, ROSE, 'fork', ROSE, (3, 6), [(5, 11, ['01', '.2'], ROSE), (8, 10, ['01', '.2'], ROSE)], [(5, 6, ['1.1.1', '.....', '.1.1.'], PALE)], dor=[(6, 4, 2, STEEL, 'fin')])
def pike(p): fish(p, 0, '999876666666', '9abbbbbbbaa9', ICE, PALE, 'fork', STEEL, (4, 7), [(8, 11, ['12', '.2'], STEEL)], [(5, 8, ['1.1.1', '.1.1.'], PALE)], mouth=[(0, 10), (1, 10), (2, 10)], dor=[(8, 4, 2, STEEL, 'fin')])
def grayling(p): fish(p, 1, '88766667788', '9abbbbbba99', DUSK, PALE, 'fork', DUSK, (3, 8), [(5, 11, ['12', '.2'], VIOLET)], [(5, 8, ['3..3', '..3.'], DUSK)], dor=[(4, 7, 5, VIOLET, 'sail')]); p.dots([(7, 3), (9, 4), (6, 4)], ROSE[0])
def scales(x, y, pal, w=6, h=4): return (x, y, [('1.' * w if j % 2 else '.1' * w)[:w] for j in range(h)], pal)
def carp(p): fish(p, 1, '9753333456', '9accdddcba', GOLD, LIGHT, 'fork', ORANGE, (3, 7), [(4, 12, ['12', '.3'], ORANGE), (8, 11, ['12', '.3'], ORANGE)], [scales(5, 5, LIGHT, 5, 5)], mouth=[(1, 10), (2, 11)], dor=[(5, 5, 3, ORANGE, 'sail')])
def koi(p): fish(p, 1, '8655555666', '9abbbbba99', PALE, PALE, 'veil', PALE, (3, 7), [(4, 11, ['112', '.22'], PALE), (8, 10, ['12', '.2'], PALE)], [(4, 5, ['221', '2221', '.22'], ORANGE), (8, 6, ['221', '.21'], ORANGE), (7, 9, ['1.'], ORANGE)], mouth=[(1, 10), (2, 11)], dor=[(4, 5, 3, PALE, 'sail')])
def snoweel(p):   # coiled
    p.art(1, 2, ['.0111.........', '012221........', '1222231.......', '.33.1223......', '.....1223.....', '......1223....', '.....11223....', '...1112233....', '.11222333.....', '11223333..11..', '122333...1223.', '.1222222222333', '...3333333333.'], leaf=PALE)
    p.dots([(3, 5), (4, 5), (5, 11), (6, 10), (7, 9)], ICE[1]); p.dots([(8, 6), (9, 8), (4, 11), (8, 13), (11, 13)], PALE[4]); p.put(3, 3, BLACK); p.put(4, 3, WHITE); p.dots([(7, 5), (10, 8), (3, 10), (7, 14)], ICE[2])
def mereel(p):   # swimming, thrown into two bends
    p.art(0, 3, ['..........111..', '.111.....12221.', '12222...1223221', '122222.1223.122', '1332222223...12', '..13322233...12', '....133333...1.', '......33.......'], leaf=MOSS)
    p.dots([(5, 8), (6, 8), (7, 8), (3, 7)], OLIVE[0]); p.dots([(4, 5), (6, 7), (9, 5), (11, 4), (13, 5)], MOSS[4]); p.put(2, 5, BLACK); p.put(3, 5, WHITE)
def whitefish(p): fish(p, 1, '98765556677', '9aabbbbaa98', ICE, PALE, 'deep', ICE, (3, 8), [(6, 11, ['12'], ICE)], [(5, 8, ['0.0.0.'], PALE), (5, 6, ['0..0'], PALE)], dor=[(6, 4, 2, ICE, 'fin')])
def sprat(p):   # three together
    for x, y in ((5, 2), (1, 6), (5, 10)):
        t = ''.join('%x' % (y + d) for d in (1, 0, 0, 0, 1, 1)); b = ''.join('%x' % (y + d) for d in (1, 2, 2, 2, 2, 1))
        fish(p, x, t, b, BLUE, PALE, 'small', STEEL, (x + 1, y + 1))
def pilchard(p): fish(p, 1, '87655555667', '99aaaaaaa99', BLUE, SILVER, 'deep', STEEL, (3, 7), [(7, 10, ['12'], STEEL)], [(5, 8, ['4.4.4'], BLUE)], dor=[(6, 3, 2, STEEL, 'fin')])
def snapper(p): fish(p, 1, '9643333456', 'abccccba99', RED, BLUSH, 'fork', RED, (4, 6), [(5, 12, ['12', '.3'], RED), (8, 10, ['12', '.3'], RED)], [scales(6, 5, ROSE, 4, 3)], mouth=[(1, 10), (2, 10), (3, 10)], dor=[(4, 7, 3, RED, 'spiny')])
def flatfish(p):   # from above, both eyes on one side
    p.art(1, 2, ['....010101....', '...12121212...', '..1222222221..', '.12322232222..', '1222222222232.', '1223222322222.', '12222222222232', '.1222322232222', '..122222222.23', '...12322222..3', '....2323232...', '.....3.3.3....'], leaf=SAND)
    p.dots([(3, 5), (3, 8)], BLACK); p.dots([(4, 5), (4, 8)], WHITE); p.dots([(8, 5), (6, 7), (10, 7), (8, 10), (11, 9)], SAND[3]); p.dots([(7, 6), (9, 8)], SAND[0])
def bluefin(p): fish(p, 0, '98755556788', '9abccccba98', BLUE, PALE, 'moon', BLUE, (2, 7), [(6, 12, ['12', '.2'], BLUE), (4, 9, ['11', '.2'], BLUE), (8, 10, ['1.1'], GOLD)], dor=[(4, 4, 3, BLUE, 'fin'), (8, 3, 3, GOLD, 'spiny')])
def inkfish(p):
    p.art(1, 1, ['.........11...', '........1221..', '.......122221.', '......1222233.', '.....122222.33', '....11222233..', '...112222333..', '..1122222.3...', '.11222223.....', '1.12222.......', '1.121.21......', '.1.1.1.1......', '1..1..1.......', '..1..1........'], leaf=CREAM)
    p.dots([(4, 9), (7, 10)], BLACK); p.dots([(9, 4), (8, 6), (10, 6), (7, 7)], ROSE[2])
def blowfish(p):
    p.body(7, 3, [4, 8, 10, 10, 10, 10, 10, 8, 4], GOLD); p.art(12, 6, ['.01', '112', '.23'], leaf=ORANGE)
    p.dots([(4, 9), (5, 10), (6, 10), (7, 10), (8, 10), (5, 9), (6, 9), (7, 9), (4, 8), (6, 11), (7, 11)], CREAM[1]); p.dots([(2, 3), (5, 1), (8, 1), (11, 3), (1, 6), (1, 9), (3, 12), (6, 13), (9, 13), (11, 12)], CREAM[3]); p.dots([(7, 4), (9, 5), (10, 7), (7, 6), (9, 8)], GOLD[3])
    p.put(4, 5, BLACK); p.put(5, 5, WHITE); p.dots([(1, 7), (2, 8)], GOLD[4])
def octopus(p):
    p.art(1, 1, ['.....1111.....', '....110122....', '...10122222...', '...11222222...', '...12222223...', '...12222223...', '....222223....', '.1.12222231.1.', '1..12232223..2', '1112.23.32.222', '..12.2.1.322..', '.12.12.21..21.', '12..1...2...21', '.1..11.22..11.'], leaf=RED)
    p.dots([(5, 6), (8, 6)], WHITE); p.dots([(5, 7), (8, 7)], BLACK); p.dots([(2, 10), (4, 11), (11, 11), (7, 11), (3, 13), (12, 13)], BLUSH[1])
def firefin(p):   # a fan of long spines, barred red and white
    fish(p, 2, '9866678', 'abccccb', ORANGE, CREAM, 'fan', RED, (4, 8), [(3, 13, ['1.2.1', '1...1'], RED)], [(5, 6, ['3.3.', '3.3.', '3.3.', '3.3.', '3.3.', '3.3.', '3.3.'], RED)], dor=[(3, 6, 6, RED, 'quill')]); p.dots([(2, 6), (2, 7), (10, 5), (11, 4), (11, 5), (10, 6)], RED[1])
def lanternray(p):
    p.art(0, 2, ['......11.......', '.....1221......', '...11222211....', '..1222222221...', '.122222222222..', '12222222222223.', '.1.222222223.3.', '...12222223....', '.....2222......', '......33.......', '.......3.......', '........3......', '........33.....'], leaf=VIOLET)
    p.dots([(6, 4), (9, 4)], WHITE); p.dots([(6, 5), (9, 5)], BLACK); p.dots([(4, 6), (11, 6), (7, 7), (8, 8), (2, 7), (13, 7), (5, 8), (10, 8), (10, 14)], LIGHT[1]); p.dots([(3, 7), (12, 7), (7, 6)], AQUA[1])
def dunedarter(p): fish(p, 0, '88777777888', '899999a9999', SAND, CREAM, 'fork', SAND, (2, 8), [(4, 10, ['12', '.2'], SAND)], [(3, 7, ['33.33.33'], SAND)], dor=[(4, 3, 3, SAND, 'fin'), (7, 3, 3, SAND, 'fin')])
def stingcarp(p): fish(p, 0, '976555667', '9abcccba9', COPPER, SAND, None, COPPER, (2, 7), [(4, 12, ['12', '.3'], COPPER), (8, 1, ['..111.', '.1.222', '3...12', '....12', '...122', '..122.', '.122..', '12....'], COPPER)], [(4, 6, ['4.4.', '4.4.4', '4.4.4', '4.4.4'], COPPER)], mouth=[(0, 10)], dor=[(3, 5, 2, COPPER, 'fin')])
def redfin(p): fish(p, 2, '87666677', '99aaaa99', SILVER, PALE, 'fork', RED, (4, 7), [(5, 10, ['12', '.2'], RED), (8, 9, ['12', '.2'], RED)], [(6, 7, ['2222'], RED)], dor=[(5, 4, 3, RED, 'fin')])
def riverbass(p): fish(p, 1, '87655556677', '9aabbbba998', GREEN, CREAM, 'fork', GREEN, (3, 7), [(5, 11, ['12', '.2'], GREEN)], [(5, 6, ['.4..4..', '4.44.44', '.4..4..'], GREEN)], mouth=[(1, 9), (2, 9)], dor=[(4, 7, 2, GREEN, 'spiny')])
def shad(p): fish(p, 1, '8754444566', '9accccba98', SILVER, PALE, 'deep', STEEL, (3, 7), [(7, 11, ['12'], STEEL)], [(5, 6, ['4..3.3'], SLATE), (5, 8, ['0.0.', '.0.0', '0.0.'], PALE)], dor=[(6, 3, 2, STEEL, 'fin')])
def runsalmon(p): fish(p, 0, '98654455667', '9abbbbbaa98', RED, BLUSH, 'square', GREEN, (3, 7), [(5, 11, ['12', '.2'], RED), (9, 10, ['12'], RED)], [(0, 6, ['.222', '1122', '1122', '11..'], GREEN)], mouth=[(0, 11), (1, 10)], dor=[(6, 3, 3, GREEN, 'fin'), (5, 4, 2, RED, 'spiny')])
def stripetrout(p): fish(p, 1, '87655556677', '99aabbaa999', GOLD, CREAM, 'square', BROOK, (3, 7), [(5, 11, ['12', '.2'], ORANGE)], [(4, 5, ['4.4.4.4', '4..4.4.', '.4.4..4', '4.4..4.', '4..4.4.'], BROOK)], dor=[(6, 4, 2, BROOK, 'fin')])
def goldfin(p): fish(p, 0, '98755556667', '9aabbbba998', AQUA, GOLD, 'deep', GOLD, (2, 7), [(4, 11, ['112', '.22'], GOLD), (8, 10, ['12', '.2'], GOLD)], [(4, 8, ['1.1.1'], LIGHT)], dor=[(3, 7, 3, GOLD, 'sail')])
def mudcat(p): fish(p, 1, '86555566777', 'aaabbaa9998', MUD, CREAM, 'round', MUD, (3, 7), [(5, 11, ['12', '.2'], MUD), (8, 10, ['1222'], MUD)], [(6, 6, ['3..3', '.3..'], MUD)], mouth=[(1, 9), (2, 9)], dor=[(6, 3, 3, MUD, 'fin')]); p.dots([(0, 7), (0, 6), (0, 11), (1, 12), (3, 12), (2, 13)], MUD[1])
def lakecarp(p): fish(p, 1, '9754444567', '9abccccba9', BROOK, CREAM, 'fork', BROOK, (3, 7), [(5, 12, ['12'], BROOK), (8, 11, ['12'], BROOK)], [scales(5, 6, CREAM, 5, 4)], mouth=[(1, 10)], dor=[(5, 5, 2, BROOK, 'sail')])
def bullhead(p): fish(p, 1, '75445667778', 'accbaaa9999', STONE, CREAM, 'round', STONE, (3, 5), [(1, 9, ['10', '112', '.12', '..2'], STONE)], [(5, 6, ['3.3.3', '.3.3.'], STONE)], mouth=[(1, 9), (2, 9), (3, 9)], dor=[(6, 5, 3, STONE, 'fin')])
def chub(p): fish(p, 1, '86555555666', 'aabbbbbaa99', SLATE, PALE, 'square', SLATE, (3, 7), [(5, 11, ['12'], ROSE), (8, 11, ['12'], ROSE)], [scales(5, 6, PALE, 5, 3)], mouth=[(1, 9), (2, 9)], dor=[(6, 4, 2, SLATE, 'fin')])
def lakebass(p): fish(p, 1, '65444455667', 'cdccccba998', GREEN, PALE, 'fan', GREEN, (4, 6), [(6, 12, ['12', '.2'], GREEN)], [(5, 7, ['4444444'], GREEN)], dor=[(4, 6, 3, GREEN, 'spiny')]); p.dots([(1, 8), (1, 9), (1, 10), (2, 9), (2, 10)], RED[3]); p.dots([(3, 10)], GREEN[4])
def mooncarp(p): fish(p, 1, '9754444567', '9abccccba9', DUSK, PEARL, 'fork', VIOLET, (3, 7), [(5, 12, ['12', '.2'], VIOLET)], [(6, 6, ['.11', '1..', '1..', '.11'], LIGHT)], mouth=[(1, 10)], dor=[(5, 5, 3, VIOLET, 'sail')]); p.dots([(10, 6)], LIGHT[0])
def sturgeon(p): fish(p, 0, 'a98877777888', 'aabbbbaaa999', SLATE, PALE, None, SLATE, (3, 9), [(11, 3, ['..01', '..12', '.12.', '12..', '122.', '..23'], SLATE), (5, 11, ['12', '.2'], SLATE), (9, 10, ['12'], SLATE)], [(3, 9, ['0..0..0'], STONE)], dor=[(4, 7, 2, STONE, 'spiny')]); p.dots([(1, 11), (2, 12)], SLATE[1])
def reedperch(p): fish(p, 1, '9864445677', '9abcccba98', OLIVE, GOLD, 'round', COPPER, (3, 7), [(5, 12, ['12', '.2'], COPPER), (8, 11, ['12'], COPPER)], [(5, 5, ['4..4', '4..4', '4..4', '4..4', '...4'], OLIVE)], dor=[(4, 5, 3, OLIVE, 'sail')])
def frostpike(p): fish(p, 0, 'aa9887777777', 'abbcccccbbaa', PALE, ICE, 'deep', ICE, (4, 9), [(8, 12, ['12', '.2'], ICE)], [(5, 9, ['2.2.2', '.2.2.'], ICE)], mouth=[(0, 11), (1, 11), (2, 11)], dor=[(4, 7, 3, ICE, 'sail')])
def glideskip(p):   # out of the water on its wings
    fish(p, 1, '98877777888', '9aaaaaaa999', MOSS, CREAM, 'fork', MOSS, (3, 8), [(5, 1, ['....01', '..0011', '.01112', '011122', '11222.', '1222..'], AQUA)]); p.art(5, 10, ['112.', '.122', '..12'], leaf=AQUA); p.dots([(2, 13), (3, 14), (6, 14), (10, 13), (11, 14)], AQUA[1])
def gutterpike(p): fish(p, 0, '999877777778', '9bcccbbbbbaa', OLIVE, REED, 'fork', MUD, (4, 8), [(8, 12, ['1.', '.2'], MUD)], [(5, 8, ['4.4..4', '..4.4.'], OLIVE)], dor=[(8, 3, 3, MUD, 'spiny')]); p.dots([(0, 10), (2, 10), (4, 11)], WHITE); p.dots([(1, 10), (3, 11)], OLIVE[4])
def crookcarp(p):   # bent, with an eye too many
    fish(p, 1, '86433345678', 'aabaaaabccc', MOSS, LIGHT, 'veil', VIOLET, (3, 6), [(5, 10, ['12', '.2'], VIOLET)], [(6, 6, ['1..1', '..1.', '.1..'], AQUA)], mouth=[(1, 9), (2, 9)], dor=[(5, 6, 3, VIOLET, 'spiny')]); p.put(5, 4, BLACK); p.put(6, 4, LIGHT[1]); p.dots([(4, 6)], RED[1])
def blindfin(p): fish(p, 1, '87655566777', '9abbbba9998', PALE, BLUSH, 'fan', BLUSH, (3, 7), [(5, 11, ['01', '.1'], BLUSH), (8, 10, ['01'], BLUSH)], [(5, 6, ['2..2', '.2.2'], BLUSH)], dor=[(5, 4, 2, BLUSH, 'fin')]); p.dots([(3, 7), (4, 7)], PALE[3])
def stonescale(p): fish(p, 1, '8644445677', 'accccccba9', STONE, STONE, 'square', SLATE, (3, 7), [(5, 12, ['12'], SLATE)], [(5, 5, ['0033.', '0133.', '3300.', '3301.', '0033.', '.....'], STONE)], mouth=[(1, 9), (2, 9)], dor=[(4, 5, 2, SLATE, 'spiny')]); p.dots([(6, 6), (8, 8)], AQUA[1])
def pearlgill(p): fish(p, 1, '8754444566', '9accccba99', PEARL, PEARL, 'veil', AQUA, (3, 7), [(5, 12, ['012', '.12'], AQUA)], [(5, 6, ['1', '1', '1', '1'], AQUA), (7, 6, ['0.0', '.0.', '0.0'], LIGHT)], dor=[(4, 5, 3, AQUA, 'sail')]); p.dots([(7, 7), (9, 7)], ROSE[0])
def crayfish(p):
    p.art(1, 1, ['.11......11...', '12.1....1.21..', '122.1..1.221..', '.122....221...', '..12.11.21....', '...1122211....', '..1.1222.1....', '.1.112221.1...', '..1.2333.1....', '.1.112221.1...', '....2333......', '....1222......', '...112221.....', '...1.12.1.....'], leaf=RED); p.dots([(5, 5), (8, 5)], BLACK); p.dots([(4, 0), (9, 0), (5, 2), (8, 2)], RED[1]); p.dots([(6, 7), (6, 10)], BLUSH[1])
def snail(p):
    p.art(1, 2, ['.....1111.....', '...11222231...', '..1123333231..', '..1231112331..', '..1231231231..', '..1231321231..', '..1223332331..', '...12222231...', '....333333....'], leaf=COPPER)
    p.art(0, 8, ['1.1............', '1.1............', '122............', '12221.......1..', '.122222222222..', '..1111111111...'], leaf=CREAM); p.dots([(0, 7), (2, 7)], BLACK)
def winkle(p):
    p.art(2, 1, ['........1...', '.......12...', '......122...', '.....1223...', '....11333...', '...122223...', '...133332...', '..1222223...', '..1333332...', '.12222233...', '.12444233...', '.1244423....', '..1222.....'], leaf=SLATE); p.dots([(4, 11), (5, 12)], CREAM[2]); p.dots([(5, 8), (6, 6), (4, 10)], SLATE[0]); p.dots([(9, 2), (8, 4)], ICE[0])
    p.art(9, 9, ['.1..', '122.', '1223', '.33.'], leaf=MUD)
def mossjaw(p):   # the old one: moss down its back, a jaw full of teeth and somebody's hook
    fish(p, 1, '75444444567', 'ccddddccba9', MOSS, OLIVE, 'fan', MOSS, (3, 6), [(3, 1, ['.0.01.0.', '01011212', '12122222'], REED), (5, 13, ['12'], MOSS)], [(4, 5, ['0.0.0.', '.0.0.0', '..3.3.'], REED), (5, 9, ['3.3.3'], MOSS)]); p.dots([(1, 9), (3, 9), (5, 9)], WHITE); p.dots([(2, 9), (4, 9), (6, 9)], MOSS[4]); p.dots([(1, 13), (1, 14), (2, 14)], SILVER[1])
def sunfin(p): fish(p, 2, '86444467', '9bccccba', ORANGE, LIGHT, 'veil', GOLD, (4, 7), [(2, 0, ['0..0..0.', '.0.01.01', '.0111112', '..122222'], GOLD), (3, 12, ['.12.12', '1..2..'], GOLD), (0, 6, ['0'], GOLD)], [(6, 6, ['.1.', '111', '.1.'], LIGHT)])
def duskangler(p): fish(p, 1, '86544566', 'cdddddcb', INKY, VIOLET, 'fan', VIOLET, (4, 7), [(6, 13, ['12'], VIOLET)], dor=[(6, 3, 3, VIOLET, 'spiny')]); p.stem([(5, 4), (4, 2), (2, 2)], VIOLET); p.dots([(1, 2), (1, 3), (0, 3), (2, 3), (1, 4)], LIGHT[1]); p.dots([(1, 3)], LIGHT[0]); p.dots([(1, 10), (2, 10), (3, 10), (4, 10), (5, 10)], INKY[4]); p.dots([(1, 9), (3, 9), (5, 9), (2, 11), (4, 11)], WHITE); p.dots([(4, 7)], LIGHT[2])
def frostcrown(p): fish(p, 1, '97655556677', '9abccccba98', ICE, PALE, 'veil', ICE, (3, 7), [(2, 0, ['0..0..0', '0.00.00', '0101010', '1111111', '.222222'], PALE), (5, 12, ['01', '.1'], ICE)], [(5, 7, ['0.0.0', '.0.0.', '0.0..'], PALE)]); p.dots([(5, 4), (8, 4)], BLUE[1])

# ---- the orchard ----
LEAF = R('#c0e878', '#86c650', '#57a03e', '#3a7a38', '#275732')
PLUM = R('#d4b4f0', '#9a68c0', '#6c3e94', '#4a2868', '#2e1844'); FIG = R('#b494b8', '#7c5080', '#583460', '#3c2244', '#26142e')
PEAR = R('#fbf8b0', '#dfe46c', '#b8c444', '#8a9634', '#5e6a28'); PERS = R('#ffd494', '#fc9c40', '#ea721c', '#b84e18', '#7c3014')
LOQ = R('#fff0ac', '#ffcc58', '#f2a430', '#bc741e', '#804a18'); NECT = R('#ffe0a0', '#ffb05c', '#f07a48', '#c44838', '#84283a')
def leaf(p, x0, y0, x1, y1, w=3.4, b=.6): p.blade(x0, y0, x1, y1, w, LEAF, b)
def plum(p):   # two, with the bloom still on them
    p.body(10.5, 5, [4, 6, 7, 7, 7, 6, 4], PLUM); p.stem([(10, 5), (9, 2)], MUD); p.stem([(6, 6), (9, 2)], MUD); leaf(p, 9, 2, 14, 2)
    p.body(5.5, 6, [4, 7, 8, 8, 8, 8, 7, 5], PLUM); p.stem([(6, 7), (7, 9), (7, 11), (6, 13)], [PLUM[3]] * 5); p.dots([(3, 8), (4, 8), (3, 9)], PLUM[0])
def loquat(p):   # a cluster of small ones
    p.stem([(8, 6), (8, 1)], MUD, 2); leaf(p, 8, 3, 1, 2, 3.4, -1); leaf(p, 9, 3, 15, 3, 3.4, 1)
    for x, y in ((11.5, 6), (4, 6), (7.5, 8)): p.body(x, y, [3, 5, 6, 6, 5, 3], LOQ); p.dots([(int(x), y + 5), (int(x) - 1, y + 5)], MUD[3])
def fig(p):   # one whole, one cut
    p.stem([(5, 4), (5, 1)], LEAF, 2); p.body(5.5, 3, [2, 3, 5, 7, 9, 9, 9, 8, 6], FIG, ribs=3)
    p.body(11, 7, [3, 5, 6, 7, 6, 5, 3], CREAM); p.body(11, 8, [2, 4, 5, 4, 2], RED); p.dots([(10, 9), (12, 10), (11, 11), (9, 10)], LOQ[0]); p.dots([(11, 10)], RED[4])
def nectarine(p):   # red where the sun was
    p.body(7.5, 4, [6, 9, 11, 12, 12, 12, 11, 9, 6], NECT); p.dots([(x, y) for x in range(9, 14) for y in range(6, 12) if (x, y) in p.px and x + y > 15 and (x + y) % 2 == 0], RED[2]); p.stem([(7, 4), (6, 6), (6, 9), (7, 11)], [NECT[3]] * 5); p.stem([(7, 4), (8, 2)], MUD); leaf(p, 8, 3, 14, 1)
def pear(p):
    p.body(7.5, 2, [3, 4, 4, 5, 6, 8, 10, 11, 11, 11, 10, 7], PEAR); p.stem([(7, 2), (8, 0)], MUD); leaf(p, 8, 2, 14, 2); p.dots([(9, 8), (6, 11), (10, 10), (8, 12), (5, 9), (8, 6)], PEAR[3])
def persimmon(p):   # squat, under its four-leaved cap
    p.body(7.5, 5, [9, 12, 13, 13, 13, 12, 10, 7], PERS); p.art(3, 3, ['.01..12..', '011122.12', '.01122233', '..12.123.', '.....2...'], leaf=LEAF); p.stem([(7, 4), (7, 2)], MUD, 2)

def order():
    js = open(os.path.join(ROOT, 'src/data/sprites.js')).read(); at = js.index('export const ITEMS_SHEET')
    return re.findall(r"'(\w+)'", re.search(r'order: \[(.*?)\]', js[at:], re.S).group(1))

def build(path, preview=None):
    names = order(); img = Image.new('RGBA', (N * PER, N * -(-len(names) // PER)), (0, 0, 0, 0))
    for n, name in enumerate(names):
        p = Pad(N, N); globals()[name](p); p.outline()
        for (x, y), c in p.px.items(): img.putpixel((n % PER * N + x, n // PER * N + y), tuple(c) + (255,))
    save_frames(img, path, N, N)
    if preview:
        out = Image.new('RGBA', ((N + 2) * PER, (N + 2) * -(-len(names) // PER)), (138, 122, 94, 255))
        for n in range(len(names)):
            x, y = n % PER, n // PER; out.alpha_composite(img.crop((x * N, y * N, x * N + N, y * N + N)), (x * (N + 2) + 1, y * (N + 2) + 1))
        out.resize((out.width * 8, out.height * 8), Image.NEAREST).convert('RGB').save(preview)

if __name__ == '__main__': build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/items.png', sys.argv[2] if len(sys.argv) > 2 else None)
