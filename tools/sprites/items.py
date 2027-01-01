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

# ---- animal goods ----
IVORY = R('#fffdf2', '#faf0d8', '#e8d6b0', '#c4a87c', '#8e7450'); WOOL = R('#ffffff', '#f8f0e2', '#e4d6c0', '#bca88c', '#867460')
GLASS = R('#ffffff', '#dff0f4', '#b0d0dc', '#7ca0b0', '#50707e'); CLAY = R('#f4bc90', '#d88c5c', '#b4663c', '#844428', '#54281a')
WOOD = R('#e8bc84', '#c8925a', '#a06c3c', '#744a28', '#4a2c18'); DARKWOOD = R('#c08a5c', '#94603a', '#6c4226', '#4a2a18', '#2e180e')
BARK = R('#94704e', '#745236', '#563a26', '#3c2618', '#24150e'); IRON = R('#f4f8fc', '#ccd6e0', '#9caab8', '#6c7a8a', '#444e5e')
BRONZE = R('#f8dc94', '#d8a850', '#a87a34', '#745024', '#443014'); VERDI = R('#c4ecd8', '#88c8ae', '#569a84', '#386c60', '#234840')
COAL = R('#a4a4b0', '#6c6a78', '#454250', '#2e2a36', '#1c1822'); ROCK = R('#dcd6cc', '#b4aca2', '#8e867e', '#66605c', '#444040')
UMBR = R('#f0d8ff', '#bc90ec', '#8c5cc8', '#5c3a90', '#38225c'); FLAME = R('#fff8c0', '#ffd45c', '#fb923c', '#d8502c', '#8c2a20')
CLOTH = R('#fffaea', '#f0e4c8', '#d8c6a0', '#ac9670', '#766448'); PAPER = R('#fffdf0', '#f2ead0', '#d8caa4', '#a89672', '#70624a')
BONE = R('#fffef6', '#f2ecdc', '#d8ccb4', '#a89a80', '#746852'); STRAW = R('#fff2b0', '#ecd078', '#cca84c', '#98782e', '#64501c')
def egg(p): p.body(7.5, 2, [4, 6, 8, 9, 10, 11, 11, 11, 10, 9, 6], IVORY)
def duckegg(p):   # longer, green, freckled
    p.body(7.5, 1, [3, 5, 6, 7, 8, 8, 9, 9, 9, 9, 8, 7, 5], R('#f8fff0', '#dcecc8', '#bcd4a4', '#8eaa7a', '#64805a')); p.dots([(6, 6), (9, 5), (8, 9), (5, 10), (10, 10), (7, 12)], SAGE[3])
def bigegg(p):   # fills both hands
    p.body(7.5, 1, [5, 8, 10, 11, 12, 13, 13, 13, 13, 13, 12, 11, 8], IVORY); p.art(4, 4, ['.23......', '.33...2..', '.....233.', '2........', '33...2...', '....233..', '.........', '..23.....'], leaf=BROOK)
def mossegg(p):   # a hillock's egg: moss on its crown and a shoot out of it
    p.body(7.5, 4, [6, 8, 10, 11, 11, 11, 11, 10, 9, 6], ROCK); p.art(2, 3, ['....1111....', '..11122222..', '.1112222223.', '112.222.2233', '1...22...23.', '....2.......'], leaf=MOSS); leaf(p, 7, 4, 4, 1, 2.6); leaf(p, 8, 4, 12, 1, 2.6)
def cowmilk(p):   # a glass bottle with a foil cap
    p.art(4, 1, ['..aabb..', '..bccd..', '...11...', '..1112..', '.111122.', '10111223', '10111223', '10111223', '10111223', '10111223', '10111223', '11111223', '.222233.'], leaf=GLASS, f=RED); p.art(5, 5, ['.0011.', '000112', '000112', '000112', '000112', '000112', '001112'], leaf=PALE)
def goatmilk(p):   # an earthen jug
    p.art(2, 2, ['...11111....', '..1000012...', '...22222....', '...1122.....', '..111223.33.', '.11112223..3', '101112223..3', '101112223..3', '10111222333.', '111122233...', '.12222333...', '..333333....'], leaf=CLAY); p.dots([(5, 3), (6, 3), (7, 3), (8, 3)], PALE[1]); p.dots([(x, 9) for x in range(3, 11)], CREAM[1])
def feather(p):
    p.art(2, 1, ['.........11.', '.......1112.', '.....111022.', '....1110222.', '...11102223.', '..11102223..', '..1102222...', '.1.022.23...', '.1022233....', '.0222.......', '.0.3........', '0...........', '0...........'], leaf=PALE); p.dots([(10, 2), (11, 2), (10, 3), (12, 2)], VERDI[2]); p.dots([(11, 3)], VERDI[3])
def wool(p):   # a fleece, all curls
    for x, y in ((5, 3), (10, 3), (3, 6), (12, 6), (7.5, 4), (5, 9), (10, 9), (7.5, 8)): p.body(x, y, [3, 5, 5, 5, 3], WOOL)
    p.dots([(4, 6), (8, 7), (11, 9), (6, 11)], WOOL[3])
def luckypaw(p):   # a pad with four toes, and a thread to hang it by
    p.art(3, 3, ['..11.11..', '..12.12..', '11.....11', '12.111.12', '..11112..', '.1111222.', '.1112223.', '.1122233.', '..22.33..'], leaf=COPPER); p.dots([(6, 9), (7, 8), (8, 8), (9, 9), (7, 9), (8, 9)], ROSE[1]); p.stem([(7, 2), (5, 1), (3, 2)], RED)
def truffle(p):   # dug up, one side cut to its marbling
    p.body(7.5, 3, [5, 8, 11, 12, 13, 13, 12, 11, 8, 5], BARK); p.dots([(4, 5), (3, 8), (6, 4), (5, 10), (4, 7), (6, 7)], BARK[4]); p.dots([(5, 6), (3, 6)], BARK[0]); p.art(8, 5, ['.111.', '10121', '12011', '11210', '.111.'], leaf=R('#f4e4cc', '#c8a888', '#8c684c', '#5c4030', '#382418'))

# ---- materials ----
def stone(p):   # three field stones
    p.body(9.5, 2, [4, 7, 8, 8, 6], ROCK); p.body(4.5, 7, [4, 6, 7, 7, 6, 4], ROCK); p.body(11, 8, [4, 6, 7, 6, 4], ROCK); p.dots([(4, 9), (10, 5), (11, 10)], ROCK[3])
def ore(p, x, y, rows, spots, pal):
    p.art(x, y, rows, leaf=ROCK)
    for a, b in spots: p.over({(a, b): pal[0], (a + 1, b): pal[1], (a, b + 1): pal[1], (a + 1, b + 1): pal[3]})
def copper(p): ore(p, 2, 3, ['...1111.....', '.11111222...', '1101112222..', '11111222223.', '111222222233', '122222222333', '.22222333333', '.2223333333.', '...333.33...'], [(4, 5), (8, 5), (6, 8), (10, 8), (3, 9)], COPPER)
def iron(p): ore(p, 2, 2, ['....1111....', '...110112...', '..11111223..', '.111112223..', '11111222233.', '111122222333', '112222233333', '122222333333', '.2223333333.', '..33333333..'], [(6, 4), (4, 7), (8, 7), (10, 9), (6, 10)], IRON)
def gold(p):
    ore(p, 1, 3, ['..111..111...', '.11111111222.', '110111222223.', '1111122222233', '1112222222333', '.122222233333', '.222223333333', '..2233.3333..'], [], GOLD); p.art(2, 4, ['..0......1..', '..10....01..', '...11..11...', '....1101....', '.1...11...0.', '.11..12..11.', '..1...1.1...'], leaf=GOLD)
def umbrite(p):   # crystals through the rock
    p.art(1, 7, ['...111.......', '.111122..111.', '1101122222223', '1111222222333', '.222222333333', '..33333.3333.'], leaf=ROCK); p.art(3, 1, ['...1......', '..102.....', '..1023....', '1.1023..1.', '02102310.2', '02102310.3', '0231231023', '.23.23.23.'], leaf=UMBR)
INGOT = ['...000000000.', '..0111111112.', '.01111111122.', '0000000000223', '1111111111233', '1112222211233', '1111111111.3.', '2222222222...']
def copperbar(p): p.art(1, 4, INGOT, leaf=COPPER)
def ironbar(p):   # two, one across the other
    p.art(2, 2, ['..00000000..', '.0111111112.', '000000000223', '11111111123.', '2222222222..'], leaf=IRON); p.art(1, 7, ['..000000000..', '.01111111112', '0000000000223', '1122222211233', '1111111111.3.', '2222222222...'], leaf=IRON)
def goldbar(p):   # three, stacked
    small = ['.00001.', '0111122', '0000023', '1122123', '222222.']; p.art(5, 2, small, leaf=GOLD); p.art(1, 7, small, leaf=GOLD); p.art(8, 7, small, leaf=GOLD); p.dots([(6, 1), (13, 4)], LIGHT[0])
def umbritebar(p):   # stood on end, still glowing from the furnace
    p.art(3, 1, ['...00001', '..001112', '.0011122', '00111122', '11111223', '10111223', '10122223', '10122223', '10122223', '11111223', '1111123.', '222223..'], leaf=UMBR); p.dots([(5, 8), (6, 9), (5, 10)], UMBR[0]); p.dots([(1, 3), (13, 2), (13, 10), (1, 12)], UMBR[1])
def coal(p):
    p.art(1, 2, ['.....111.....', '....10112....', '...1011223...', '...1112233...', '..11.223311..', '.1012.33011..', '110112311122.', '1111223112233', '1122233122333', '.22333.23333.'], leaf=COAL)
def cinder(p):   # a splinter of black stone that never went out
    p.art(3, 1, ['.....34..', '....3134.', '...31014.', '...310134', '..3100134', '..3101134', '.31001134', '.31011234', '310012234', '310112344', '.3112234.', '.332244..', '...444...'], leaf=[FLAME[0], FLAME[1], FLAME[2], COAL[2], COAL[3]]); p.dots([(2, 3), (4, 2), (13, 3), (1, 8), (13, 13)], FLAME[2])
def log(p, x, y, n, pal):
    p.over({(x + i, y + j): pal[(1, 2, 2, 3)[j]] for i in range(n) for j in range(4)}); p.art(x - 1, y, ['.11.', '1021', '1201', '.11.'], leaf=CREAM)
def wood(p): log(p, 6, 2, 8, WOOD); log(p, 3, 6, 9, WOOD); log(p, 5, 10, 9, WOOD); p.dots([(10, 4), (7, 8), (11, 12), (12, 3)], WOOD[4])
def hardwood(p):   # one great round of old timber
    p.art(1, 3, ['....111111111.', '...11122222223', '..122222222233', '.1222222222233', '12222222222333', '12222222222333', '12222222223333', '.222222223333.', '..2222233333..', '...3333333....'], leaf=DARKWOOD); p.body(4.5, 5, [4, 6, 7, 7, 7, 6, 4], CLAY); p.art(2, 6, ['.222.', '2...2', '2.3.2', '2...2', '.222.'], leaf=CLAY); p.dots([(10, 5), (11, 5), (9, 8), (12, 8), (10, 10)], DARKWOOD[4])
def fiber(p):   # a sheaf, tied
    for x0, x1, b in ((5, 2, -1), (6, 5, 0), (8, 8, 0), (9, 11, 0), (10, 13, 1)): p.blade(x0, 9, x1, 1 + abs(8 - x1) // 2, 2.2, MOSS, b)
    for x0, x1 in ((6, 3), (7, 6), (8, 9), (9, 12)): p.blade(x0, 9, x1, 14, 2, MOSS, 0)
    p.art(5, 9, ['111112', '222223'], leaf=STRAW)
def cloth(p):   # a bolt, its end hanging
    p.art(1, 3, ['..1111111111..', '.111111111122.', '1000000000012.', '11111111112222', '22222222223232', '.0011111112323', '.0111111112223', '.111111111233.', '.11111111122..', '.1111111122...', '.2222222223...'], leaf=CLOTH); p.dots([(x, 11) for x in range(2, 10, 2)], RED[1]); p.dots([(x, 12) for x in range(3, 10, 2)], RED[2])
def prizeticket(p):
    p.art(1, 4, ['11111111111111', '10000000000012', '.0000000000002', '..00000000002.', '..00000000002.', '.0000000000002', '10000000000012', '12222222222222'], leaf=GOLD); p.art(5, 5, ['..a..', '.aab.', 'aabbc', '.bbc.', '.b.c.'], f=RED); p.dots([(4, 5), (4, 7), (4, 9), (11, 5), (11, 7), (11, 9)], GOLD[3])
def mysterybox(p):
    p.art(1, 5, ['11111111111112', '10111111111122', '22222222222223', '.111111111122.', '.111111111122.', '.111111111122.', '.111111111122.', '.111111111122.', '.222222222233.'], leaf=DUSK); p.art(6, 5, ['abb', 'abb', 'bcc', 'abb', 'abb', 'abb', 'abb', 'abb', 'bcc'], f=GOLD); p.art(3, 2, ['.aab...aab.', 'ab.bb.bb.bc', '.bbbcabbcc.'], f=GOLD)
def chitin(p):   # a shoulder plate off a crawler: ridged, with a row of spines
    p.art(1, 2, ['.0...0...0....', '.11..11..11...', '.112.112.112..', '.0111111111122', '01000111112223', '01011111122233', '33333333333334', '.0100111112223', '.1111111122233', '.3333333333334', '...01111122233', '....111222233.', '......33333...'], leaf=BROOK)
def leatherwing(p):
    p.art(1, 2, ['1............1', '11..........12', '.11........11.', '..111....111..', '..12211111222.', '.122322223222.', '.1232232223222', '12232232232232', '12.3223223.232', '1...32.32...32', '1....3..3....2'], leaf=DUSK)
def boneshard(p):   # snapped through
    p.art(2, 2, ['.......11.11', '......101102', '......111112', '.......11122', '......11122.', '.....11122..', '....11122...', '...11122....', '..1.1223....', '.1.1.33.....', '...3........'], leaf=BONE); p.art(2, 10, ['11...', '1012.', '.1122', '..23.'], leaf=BONE)
def wispsilk(p):   # wound on a card, and it gives off its own light
    p.art(3, 1, ['112....112', '1112111122', '.11111112.'], leaf=WOOD); p.art(3, 11, ['.11111112.', '1112222122', '122....222'], leaf=WOOD); p.art(3, 4, ['1000000112', '2111112223', '.00000111.', '.11111222.', '1000000112', '2111112223', '.00000111.'], leaf=ICE); p.dots([(13, 8), (14, 9), (14, 10), (13, 11), (1, 3), (14, 4)], ICE[1])
def sunmote(p):
    p.art(1, 1, ['......1......', '..1...1...1..', '...1..1..1...', '.....000.....', '....00000....', '...0000001...', '1110000001222', '...0000011...', '....00011....', '.....111.....', '...1..2..2...', '..1...2...2..', '......2......'], leaf=LIGHT); p.dots([(6, 6), (7, 6), (6, 7), (7, 7), (8, 6), (8, 8)], WHITE)
def gloommote(p):   # a drop of dark with the edges coming off
    p.body(7.5, 4, [4, 6, 8, 9, 9, 8, 6, 4], INKY); p.art(1, 1, ['......1.....1', '.....12....1.', '.1...22...22.', '.12.......2..', '..2..........', '.............', '.............', '.............', '............1', '.2.........2.', '12....22..22.', '.......12....', '........1....'], leaf=VIOLET); p.dots([(6, 7), (9, 7)], VIOLET[0]); p.dots([(6, 8), (9, 8)], VIOLET[1])

# ---- gems ----
def gem(p, x, y, rows, pal): p.art(x, y, rows, leaf=pal)
def gel(p):
    J = R('#e8ffe0', '#a8f0a4', '#66cc7c', '#3c9c68', '#22644c'); p.body(7.5, 4, [5, 9, 11, 12, 13, 13, 13, 13], J); p.dots([(1, 12), (2, 12), (4, 12), (5, 12), (10, 12), (12, 12), (13, 12), (14, 12)], J[3]); p.dots([(5, 9), (9, 7), (10, 10), (7, 11)], J[1]); p.dots([(4, 6), (5, 6), (4, 7)], WHITE)
def quartz(p):   # a spray of clear prisms
    q = R('#ffffff', '#eceef8', '#ccd0e4', '#9ca2c0', '#6a7090'); gem(p, 2, 1, ['......1.....', '.....102....', '.....1023...', '.1...1023...', '102..1023.1.', '1023.1023102', '10231023.102', '.10231023102', '.10231023023', '..102312023.', '...2223333..'], q); p.art(3, 11, ['.111222.1.', '1112222233', '.22333333.'], leaf=ROCK)
def violet(p): gem(p, 2, 3, ['...000111...', '.0011111122.', '001222222122', '012011112232', '012011112232', '012111122232', '112222222233', '.1122222233.', '...333333...'], VIOLET)
def ambergem(p):   # a tear of resin with an ant in it
    p.body(7.5, 1, [2, 3, 5, 7, 8, 9, 10, 11, 11, 11, 10, 9, 6], R('#fff0a8', '#ffcc54', '#f0a02c', '#c0701c', '#7c4214')); p.dots([(5, 11), (6, 10), (6, 11), (7, 10), (8, 9), (9, 8), (10, 7), (6, 8), (7, 9), (8, 11), (8, 10), (10, 9), (9, 9), (11, 7), (10, 6)], MUD[4])
def frosttear(p): p.art(3, 1, ['....1.....', '....02....', '...1022...', '...1022...', '..100223..', '..101223..', '.10012223.', '.10112223.', '1001122233', '1011122233', '1111222233', '.12222333.', '..333333..'], leaf=ICE); p.dots([(6, 9), (5, 10)], WHITE); p.dots([(12, 2), (13, 3), (12, 4), (11, 3)], ICE[1])
def emberquartz(p): gem(p, 1, 1, ['.......1.....', '......102....', '.....10123...', '..1..10123...', '.102.10123.1.', '.102310123102', '.102310123102', '1012310123102', '1012310123102', '.101231023123', '..1123112233.', '...33333333..'], R('#ffe0a0', '#ff8c50', '#e04838', '#a42a38', '#601a2c'))
def tidestone(p):   # round, ringed like water
    p.body(7.5, 3, [6, 9, 11, 12, 12, 12, 12, 11, 9, 6], AQUA); p.art(2, 5, ['..000.......', '00...00..000', '.......00...', '..11........', '11..11..1111', '......11....'], leaf=AQUA)
def heartstone(p): gem(p, 2, 3, ['.0011..0112.', '000111011122', '001111111122', '011111112223', '111122222223', '.1122222233.', '..12222233..', '...222233...', '....2333....', '.....33.....'], R('#ffe4e4', '#fc9ca0', '#e4606c', '#ac3650', '#6c2038'))
def starstone(p): gem(p, 1, 1, ['......0......', '......01.....', '.....001.....', '.....0011....', '0000000112222', '.00000111122.', '..000011122..', '...00011122..', '..000111122..', '..00111.1223.', '.0011....223.', '.01........3.'], LIGHT); p.dots([(6, 6), (7, 6), (6, 7)], WHITE)
def geode(p):   # a dull round stone, cracked just enough to see the glitter
    p.body(7.5, 2, [5, 8, 10, 11, 12, 12, 12, 11, 10, 8, 5], ROCK); p.stem([(9, 3), (7, 6), (9, 8), (8, 11)], [ROCK[4]] * 5); p.dots([(8, 5), (7, 7), (9, 9)], VIOLET[1]); p.dots([(4, 6), (5, 9), (11, 6), (11, 10)], ROCK[3])
def frostgeode(p):   # rimed, with spikes of ice grown out of it
    p.body(7.5, 4, [6, 9, 11, 12, 12, 11, 10, 8, 5], STEEL); p.art(2, 1, ['....0.......', '....01..0...', '.0..01.01..0', '.01.01101101', '001101111111', '.1.11.1.11..'], leaf=ICE); p.dots([(4, 9), (7, 8), (10, 10), (6, 11)], ICE[0])
def magmageode(p):   # black, and lit from within
    p.body(7.5, 2, [6, 9, 11, 13, 13, 13, 13, 12, 10, 6], COAL); p.stem([(4, 3), (6, 6), (4, 8), (5, 11)], [FLAME[1]] * 3 + [FLAME[2]] * 2); p.stem([(6, 6), (10, 7), (12, 5)], [FLAME[1]] * 3 + [FLAME[2]] * 2); p.stem([(10, 7), (9, 10)], [FLAME[2]] * 5); p.dots([(6, 6), (10, 7)], FLAME[0])

# ---- the museum ----
def tinspoon(p): p.art(1, 1, ['.........111..', '........10112.', '.......101223', '.......112223', '.......122233.', '......112333..', '.....112......', '....112.......', '...112........', '..112.........', '.1112.........', '11123.........', '.233..........'], leaf=IRON); p.dots([(3, 11), (6, 8), (10, 5), (11, 3)], SAGE[3])
def seaglass(p):   # frosted, no edge left on it
    p.body(5.5, 3, [4, 6, 7, 7, 7, 6, 4], AQUA, lean=.2); p.body(11, 7, [3, 5, 5, 5, 3], R('#f0fff0', '#c0e8b8', '#8cc890', '#5c9870', '#3c6850')); p.body(5, 11, [4, 5, 3], R('#ffffff', '#e4f0f4', '#c0d8e0', '#90b0bc', '#608490'))
def claysherd(p):   # off the rim of a pot, a thumb pressed into it
    p.art(1, 2, ['11111111111112', '10000000000012', '22222222222223', '.111aaa1111122', '.11aabaa111122', '.11abbba111123', '.11aabaa11112.', '..111aaa1112..', '..v.v.v.v.v2..', '...v.v.v1v23..', '....11111123..', '.....11.223...', '......1..3....'], leaf=CLAY, f=[CLAY[3], CLAY[4]], g=[CREAM[1]])
    for x, y in ((4, 10), (6, 10), (8, 10), (10, 10), (5, 11), (7, 11), (9, 11)): p.put(x, y, CLAY[2])
def flintpoint(p): p.art(3, 1, ['....1.....', '....12....', '...1023...', '...1123...', '..110223..', '..101223..', '.11112233.', '.10122233.', '1111222333', '1012222333', '.3.1223.3.', '...1123...', '...2233...'], leaf=SLATE); p.stem([(5, 12), (10, 12)], WOOD)
def marshcoin(p):   # the harbour's money: a heron on one leg, and the marsh still on it
    p.body(7.5, 1, [5, 8, 10, 12, 13, 13, 13, 13, 13, 12, 10, 8, 5], BRONZE, glint=False)
    p.art(3, 3, ['..00.....', '000.0....', '....0....', '...00....', '...0.00..', '...00000.', '....00000', '.....00..', '.....0...', '....00...'], leaf=[CREAM[0]]); p.dots([(x + 1, y + 1) for x, y in ((6, 6), (10, 9), (8, 11), (8, 12), (11, 8))], BRONZE[4])
    p.dots([(2, 9), (3, 10), (3, 11), (12, 4), (11, 3)], VERDI[2])
def strawdoll(p):   # plaited, tied at the neck and the waist
    p.art(2, 1, ['...3.1.3....', '....0111....', '...011112...', '...011112...', '....1122....', '....vwwx....', '.0011111122.', '01.011122.12', '1..011112..2', '...vwwwwx...', '...011122...', '..01112222..', '..1.12.2.2..'], leaf=STRAW, g=RED); p.dots([(6, 4), (8, 4)], BLACK)
def coilfossil(p): p.art(1, 2, ['....11111....', '..110000112..', '.10022222012.', '.102211122022', '1022100122023', '1022102212023', '1022121122023', '1022222220123', '.110000001223', '..1111112233.', '....333333...'], leaf=SAND)
def fernfossil(p): p.art(1, 2, ['..1111111111..', '.111111111122.', '11111111111122', '11111111111222', '11111111112222', '11111111112223', '11111111122223', '11111111222233', '.111112222233.', '..2222333333..'], leaf=ROCK); p.stem([(4, 11), (7, 7), (11, 3)], [SLATE[4]] * 5); p.dots([(5, 8), (4, 7), (6, 6), (5, 5), (8, 5), (7, 4), (9, 8), (10, 8), (8, 9), (9, 9), (10, 6), (11, 6), (11, 5), (12, 5), (6, 7), (7, 5), (6, 10), (7, 11)], SLATE[4])
def bonewhistle(p): p.art(1, 2, ['.........111..', '........11012.', '.......1101122', '......11411223', '.....110112233', '....1141122...', '...11011223...', '..11411223..', '.11011223.....', '11111223......', '1011223.....', '.1223.........'], leaf=BONE); p.dots([(4, 13), (5, 14), (6, 13), (6, 14)], RED[2])
def hornedskull(p):   # three horns, one of them on its nose
    p.art(1, 1, ['1...........1.', '12.........12.', '112...0...122.', '.112..1..122..', '..112.12.23...', '...11.12.2....'], leaf=MUD)
    p.art(3, 6, ['.aaabbbbb.', 'aabbbbbbbc', 'addabbbddc', 'addabbbddc', '.aaabbbcc.', '..abdbdc..', '..abbbbc..', '...bcbc...'], f=BONE); p.art(7, 3, ['0.', '1.', '12', '12', '22'], leaf=MUD)
def oldanchor(p): p.art(2, 1, ['.....111....', '.....1.2....', '.....122....', '...1112222..', '.....12.....', '.....12.....', '1....12....1', '11...12...12', '121..12..122', '.11..12..12.', '..11112222..', '...122233...', '.....33.....'], leaf=STEEL); p.dots([(7, 8), (4, 11), (12, 9), (8, 5)], CREAM[0]); p.dots([(8, 8), (5, 11), (13, 9)], CREAM[2]); p.dots([(9, 12), (3, 9)], COPPER[2])
def bronzebell(p): p.art(2, 1, ['....1112....', '....1..2....', '....1122....', '...110122...', '..11011223..', '..11011223..', '..11011223..', '..33333333..', '.1101112233.', '.1101112233.', '110111122233', '333333333333', '.....12.....', '.....23.....'], leaf=BRONZE); p.dots([(10, 5), (11, 9), (10, 10), (4, 10)], VERDI[2])
def runetablet(p):   # slate: a sun, and the days counted under it
    p.art(2, 1, ['...111111...', '.1111111122.', '111111111122', '111111111122', '111111111122', '111111111122', '111111111122', '111111111122', '111111111122', '11111111112.', '1111111122..', '111111122...', '22222333....'], leaf=SLATE)
    p.art(4, 3, ['...0....', '.0.0.0..', '..000...', '0000000.', '..000...', '.0.0.0..', '...0....', '........', '0.0.0.0.', '0.0.0...'], leaf=[CREAM[1]])
def elderegg(p):   # stone, in what is left of its nest
    p.body(7.5, 1, [4, 6, 8, 9, 9, 10, 10, 10, 9], SLATE); p.art(4, 3, ['..1.....', '.1.1..1.', '....1..1', '1..1.1..', '.1....1.'], leaf=VIOLET); p.art(1, 9, ['1..1..1...1..1', '.111111111111', '11223122311223', '.123311233123.', '..3322333233..'], leaf=BROOK)
def sunmask(p): p.art(1, 1, ['......1.......', '..1..101..1...', '..111101111', '...100000112..', '.110000000112', '..1044004412', '11100020011222', '..1000200112..', '.110044401122.', '...100000112..', '..1.111112.2', '..1..112..2...', '......2.......'], leaf=GOLD); p.dots([(4, 8), (10, 8)], RED[1])

# ---- odds and ends ----
def stormcell(p):   # lightning, corked
    p.art(3, 1, ['..vwwwwx..', '..wxxxxy..', '.11111122.', '1022222223', '1022222223', '1022222223', '1022222223', '1022222223', '1022222223', '1022222223', '1022222223', '.23333333.'], leaf=R('#e8f8ff', '#8cc4e8', '#3c6ca8', '#284a7c', '#182c50'), g=BRONZE); p.art(5, 4, ['..011', '.011.', '01111', '..11.', '.01..', '01...', '1....'], leaf=LIGHT); p.dots([(4, 5), (10, 10), (4, 11)], ICE[0])
def bouquet(p):
    p.art(3, 7, ['0111111112', '.01111122.', '.00111122.', '..011122..', '..vwwwwx..', '...1122...', '..111222..', '..1..2.2..'], leaf=PAPER, g=ROSE)
    for x, y, pal in ((4, 3, RED), (11, 3, VIOLET), (7.5, 1, GOLD), (2.5, 6, GOLD), (12.5, 6, RED), (7.5, 5, ROSE)): p.body(x, y, [2, 4, 4, 2], pal); p.dots([(int(x), y + 1)], CREAM[0])
    p.dots([(5, 7), (10, 7), (6, 4), (9, 4)], LEAF[2])
def pendant(p): p.stem([(7, 8), (2, 4), (3, 1), (7, 0), (11, 1), (13, 4), (8, 8)], IRON); p.art(5, 7, ['..vw..', '.0011.', '001112', '011122', '011122', '.1122.', '..23..'], leaf=AQUA, g=IRON); p.dots([(6, 9)], WHITE)
def shadowlantern(p): p.art(3, 1, ['...1112...', '..1....2..', '...1122...', '.11111222.', '1111112223', '.1......2.', '.1......2.', '.1......2.', '.1......2.', '.1......2.', '1111112223', '.12222333.'], leaf=COAL); p.art(5, 6, ['223322', '231132', '210012', '210012', '231132'], leaf=UMBR)
def gildedgourd(p): p.body(7.5, 4, [8, 12, 13, 14, 14, 14, 13, 12, 9], GOLD, ribs=4); p.stem([(7, 4), (7, 2), (9, 1)], BRONZE, 2); p.blade(8, 4, 13, 2, 3, BRONZE, .6); p.dots([(2, 2), (1, 3), (2, 4), (3, 3), (13, 12)], LIGHT[0])
def driftwood(p):   # a bough the sea has had
    p.stem([(5, 9), (3, 4), (4, 2)], STONE, 2); p.stem([(9, 8), (11, 3)], STONE, 2)
    p.art(1, 6, ['...........11.', '.......1111112', '...11111111123', '.1100111112223', '10011222222233', '1211222333333.', '12112233......', '.2222.........'], leaf=R('#f0e8d8', '#d0c2aa', '#a89880', '#786a58', '#4c4238')); p.dots([(3, 10), (6, 9), (7, 9), (8, 9), (10, 8), (11, 8)], STONE[3])
def wetpaper(p): p.art(1, 3, ['.111111111112.', '10000000000112', '11000000001122', '10110000110122', '10001111000122', '10000110000122', '10000000000122', '11000000001122', '.22222.222222.'], leaf=R('#ece8d8', '#ccc8b8', '#a0a49c', '#70787a', '#485054')); p.body(7.5, 6, [2, 4, 4, 2], RED); p.dots([(4, 13), (7, 12), (11, 13), (7, 14)], BLUE[0])
def glass(p):   # a bottle's neck and two splinters
    p.art(2, 1, ['.....1112...', '.....2223...', '......12....', '......123...', '.....1123...', '....10223..1', '....101223.1', '....1.1.2..2', '1....1......', '101......10.', '10212...1012', '.11222.10122', '...222.22223'], leaf=GREEN); p.dots([(7, 7), (3, 11), (11, 11)], WHITE)
def oldboot(p): p.art(2, 1, ['..1111112...', '..1000012...', '..2222223...', '..1112223...', '..1101223...', '..1122223...', '..1101223...', '..11122221..', '..1111122221', '..1111111222', '..1111122223', '..4444444444', '..44.4444444'], leaf=DARKWOOD); p.dots([(4, 2), (5, 2), (6, 2), (7, 2)], BARK[4]); p.dots([(8, 5), (8, 7)], CREAM[2]); p.dots([(12, 10), (13, 11)], ROSE[2]); p.dots([(4, 11), (5, 10)], MOSS[2])
def tin(p, pal): p.art(2, 7, ['11111111122', '.001111223', '.011111223', '.wwwwwwwx', '.011111223', '.011111223', '.222222333'], leaf=pal, g=RED)
def worm(p, pts): p.stem(pts, ROSE, 1); p.dots(pts[:1], ROSE[0])
def bait(p): worm(p, [(6, 7), (5, 4), (7, 3)]); worm(p, [(8, 7), (10, 5), (9, 3), (11, 2)]); tin(p, IRON)
def wildbait(p):   # wrapped in a leaf with whatever was under the log
    worm(p, [(5, 8), (4, 5), (6, 3)]); worm(p, [(8, 8), (8, 4), (10, 2)]); worm(p, [(10, 8), (12, 6), (11, 4)]); p.art(1, 7, ['.11111111111..', '1112222222222.', '11122222222233', '.1112222222333', '.vvwwwwwwwwxx.', '..11222223333.', '...222233333..'], leaf=MOSS, g=STRAW); p.dots([(5, 9), (7, 10), (9, 9), (6, 13), (9, 13)], MOSS[0])

# ---- what the dairy, the mill and the press make (goods made from one thing among many are in goods.py) ----
TRUF = R('#f4e4cc', '#c8a888', '#8c684c', '#5c4030', '#382418'); BUTTER = R('#fffcd0', '#fff0a0', '#f4d868', '#d0a83c', '#8c6c24'); OIL = R('#fffac8', '#ffe470', '#ecc038', '#b88a24', '#785614'); SACK = R('#f4e4c4', '#dcc296', '#bc9c6c', '#907248', '#604a2c')
def butter(p):   # a pat on its dish, one end cut
    p.art(3, 4, ['..00000001.', '.000000011.', '11111111122', '11111111122', '1111111112.', '222222222..'], leaf=BUTTER); p.stem([(6, 6), (6, 8)], [BUTTER[3]] * 5); p.art(1, 10, ['01111111111112', '.111111111122.', '...22222222...'], leaf=ICE)
def cheese(p):   # a wedge out of the wheel, rind at the back
    p.art(1, 2, ['.........000..', '.......000012.', '.....00000012.', '...0000000012.', '.000000000012.', '11111111111122', 'abbbbbbbbbbb22', 'abbccbbbbbbb22', 'abbccbbbccbb22', 'abbbbbbcdccb22', 'abbbbbbbccbb22', 'bbcbbbbbbbbc23', '.ccccccccccc3.'], leaf=GOLD, f=BUTTER)
def spread(p, pal, lid):   # a squat pot, a knife's swirl on top
    p.art(2, 6, ['.0111111112.', '011111111223', '0bbbbbbbbb23', '0bbbbbbbbb23', '0bbbbbbbbb23', '0bbbbbbbbb23', '.1111111223.', '..22222233..'], leaf=GLASS, f=pal); p.art(3, 2, ['....01....', '..001112..', '.00121112.', '0111222123'], leaf=pal); p.dots([(4, 9), (4, 10)], WHITE); p.art(3, 6, ['1111111112'], leaf=lid)
def mayo(p): spread(p, BUTTER, WOOD); p.art(6, 8, ['.ab.', 'abbb', 'abbc', '.bc.'], f=IVORY)
def duckmayo(p):   # greener, in a taller pot
    q = R('#fcffe0', '#e8f0b4', '#ccd888', '#9cac5c', '#66743a'); p.art(3, 4, ['1111111122', '.11111112.', '0bbbbbbb23', '0bbbbbbb23', '0bbbbbbb23', '0bbbbbbb23', '0bbbbbbb23', '0bbbbbbb23', '0bbbbbbb23', '.22222233.'], leaf=GLASS, f=q); p.art(4, 1, ['...01...', '.001112.', '01112223'], leaf=q); p.art(5, 7, ['.ab.', '.bb.', 'abbc', 'abbc', '.bc.'], f=SAGE)
def mossmayo(p):   # on a bed of its own moss
    spread(p, R('#e4f4b0', '#b4d470', '#88b04c', '#5e843a', '#3c5828'), DARKWOOD); p.art(6, 8, ['.ab.', 'abbb', 'cbbc', '.cc.'], f=STONE); p.dots([(6, 8), (7, 8), (8, 8), (9, 9)], MOSS[1]); p.dots([(1, 13), (2, 13), (3, 13), (11, 13), (12, 13), (13, 13), (1, 12), (14, 12)], MOSS[2])
def oil(p):   # tall and square, a cob on the label
    p.art(4, 1, ['...ab...', '...bc...', '...11...', '..1122..', '01111122', '01111122', '01111122', '01111122', '01111122', '01111122', '01111122', '01111122', '01111122', '22222233'], leaf=OIL, f=WOOD); p.art(5, 7, ['000000', '00bc00', '0abbc0', '0abbc0', '00bc00', '000000'], leaf=PAPER, f=GOLD); p.dots([(6, 10), (9, 10), (6, 11), (9, 11)], LEAF[2])
def truffleoil(p):   # a small dark flask, one shaving in it
    p.art(3, 1, ['....ab....', '....bc....', '....11....', '....12....', '...1122...', '..111223..', '.11112223.', '0111122223', '0111122223', '0111122223', '0111122233', '.11222233.', '..222333..'], leaf=OLIVE, f=WOOD); p.art(5, 9, ['.bb..', 'abcb.', 'bcab.', '.bb..'], f=TRUF); p.stem([(5, 5), (10, 5)], RED)
def honey(p):   # a round pot, the dipper standing in it
    p.stem([(10, 5), (13, 1)], WOOD, 2); p.art(2, 5, ['.0011111122.', '001111111122', '011111111223', '011111111223', '011111111223', '011111111223', '011111111223', '.1111112223.', '..11222233..'], leaf=COPPER); p.art(2, 5, ['.aabbbbbbbc.', 'abbbbbbbbbcc', 'b.bb..bbb.cc', '..b....b..c.', '.......b....'], f=GOLD); p.art(4, 10, ['.a.a', 'bbbb', '.a.a'], f=[GOLD[1], GOLD[4]])
def syrup(p):   # a jug with a loop for one finger, an alder leaf on it
    p.art(3, 1, ['...ab.....', '...bc.....', '...11.33..', '...12...3.', '..1122..3.', '.11122233.', '0111122223', '0111122223', '0111122223', '0111122223', '0111122223', '0111122233', '.11222233.'], leaf=COPPER, f=CREAM); p.art(5, 8, ['..1..', '.112.', '11122', '.122.', '..3..'], leaf=LEAF)
def flour(p):   # a sack with an ear of wheat on it, a little spilt
    p.art(3, 1, ['.11....12.', '..111222..', '...bccd...', '..111122..', '.11111222.', '0111112223', '0111112223', '0111112223', '0111112223', '0111112223', '0111122233', '.22222333.'], leaf=SACK, f=RED); p.art(6, 6, ['.ab.', 'a.bb', '.ab.', 'abbb', '.bb.', '.bb.'], f=GOLD); p.dots([(1, 13), (2, 13), (2, 12), (13, 13), (14, 13), (4, 13)], WHITE)
def sugar(p):   # a blue paper bag, open, lumps beside it
    p.art(2, 1, ['.0.00.00..', '0000000000', '1000000012', '1111111122', '1111111122', '1111111122', '1111111122', '1111111122', '1111111122', '1111111122', '1111111122', '1111111122', '.22222233.'], leaf=BLUE); p.art(2, 2, ['.000.0000.', '0000000000', '.00000000.'], leaf=PALE); p.art(4, 7, ['00000', '0...0', '00000'], leaf=PALE); p.art(9, 10, ['0001.', '01120', '01121', '.2211'], leaf=PALE)
def slimeegg(p):   # you can see it move in there
    p.body(7.5, 1, [3, 5, 7, 8, 9, 10, 10, 11, 11, 11, 10, 9, 6], R('#e8ffe0', '#a8f0a4', '#66cc7c', '#3c9c68', '#22644c')); p.over({(x, y): R('#54b888', '#3c9c78', '#2c7c64', '#1e5c4c', '#143c34')[1 if y < 9 else 2] for y, a, b in ((7, 6, 8), (8, 5, 10), (9, 4, 10), (10, 4, 10), (11, 5, 9)) for x in range(a, b + 1)}); p.dots([(6, 9), (9, 9)], WHITE); p.dots([(5, 4), (6, 3)], WHITE)

# ---- the kit: what goes on soil, a pot for the water, a charm ----
SOIL = R('#a07850', '#7c5838', '#5c3e28', '#40291a', '#281810'); TONIC = R('#e4ffc8', '#a8e078', '#68b850', '#3c8440', '#22543a'); STRONG = R('#e0fff0', '#80f0b0', '#30c888', '#188c6c', '#0e5850')
def kit_booster(p):   # a pouch, a seedling stamped on it
    p.art(3, 3, ['..11..12..', '...vwwx...', '..011122..', '.01111222.', '0111112223', '0111112223', '0111112223', '0111112223', '.11111223.', '..222233..'], leaf=SACK, g=WOOD); p.art(6, 7, ['a.a', 'bab', '.b.', '.b.'], f=LEAF)
def kit_booster2(p):   # a sack rolled open, heaped
    p.art(1, 1, ['.....1111.....', '...11111122...', '..1101111222..', '.111111112222.', '00000000000012', '11111111111122', '.222222222223.', '.111111111122.', '.1vvvvvvvvv22.', '.1wwwwwwwww22.', '.111111111122.', '.111111111223.', '.222222222333.'], leaf=SACK, g=GOLD)
    p.art(1, 1, ['.....abbb.....', '...abbcbbcc...', '..bbabbbcbcc..', '.bbbbcbbbccdd.'], f=SOIL); p.stem([(7, 2), (7, 0)], LEAF); p.dots([(6, 1), (8, 0)], LEAF[1])
def kit_booster3(p):   # an old lidded crock with a wax seal: what heirlooms are grown in
    p.art(2, 1, ['....0112....', '.0111111223.', '.1222222333.', '..vwwwwwwx..', '.0111111122.', '011111111223', '011111111223', '011111111223', '011111111223', '011111111223', '.1111111223.', '.1111112223.', '..22222333..'], leaf=DUSK, g=GOLD); p.art(5, 7, ['.aab.', 'aabbc', 'abbbc', '.bcc.'], f=GOLD); p.put(7, 8, GOLD[0])
def kit_tonic(p):   # a round flask, half full
    p.art(3, 2, ['...ab...', '...bc...', '..0112..', '...12...', '..0112..', '.011122.', '01111123', '0vvvvvv3', 'vvwwwwwx', 'vwwwwwwx', '.wwwwxx.', '..xxxx..'], leaf=GLASS, f=WOOD, g=TONIC); p.dots([(5, 11), (8, 10)], TONIC[0])
def kit_tonic2(p):   # a tall square bottle, full, with the leaf on its label
    p.art(3, 1, ['...aabb...', '...bbcc...', '....12....', '...0112...', '.00111122.', '0vvvvvvwx3', '0vwwwwwwx3', '0vwwwwwwx3', '0vwwwwwwx3', '0vwwwwwwx3', '0vwwwwwwx3', '0vwwwwwwx3', '0wwwwwwxx3', '.22222233.'], leaf=GLASS, f=RED, g=STRONG)
    p.art(5, 7, ['000000', '000000', '000001', '000011', '111111'], leaf=CREAM); p.art(6, 7, ['..ab', '.abb', 'abbc', 'bc..'], f=LEAF)
def kit_mulch(p):   # a forkful of chips and straw
    p.art(1, 6, ['......12......', '....112122....', '...12112212...', '..1121221123..', '.112112212223.', '11221122122233', '.222333223333.'], leaf=WOOD); p.stem([(3, 10), (7, 8)], STRAW); p.stem([(8, 11), (12, 9)], STRAW); p.stem([(6, 7), (10, 5)], STRAW); p.dots([(4, 11), (10, 11), (9, 8)], DARKWOOD[2])
def kit_mulch2(p):   # a whole bale of it, two cords round
    p.art(1, 3, ['..11111111112.', '.111111111122.', '11111111111223', '11111111111223', '11211211211223', '12112112112223', '11211121112223', '12112111211223', '11121121121233', '.222222222333.'], leaf=WOOD)
    for x in (4, 10): p.stem([(x, 3), (x - 1, 5), (x - 1, 12)], STRAW)
    p.dots([(3, 2), (7, 2), (12, 2), (6, 13), (12, 13)], STRAW[1]); p.dots([(6, 7), (8, 9), (2, 8)], DARKWOOD[2])
def kit_crabpot(p):   # net on a hooped frame, a float on its line
    p.art(1, 4, ['....1111122...', '..11.1.1.122..', '.11.1.1.1.122.', '1..1.1.1.1..22', '1.1.1...1.1.12', '11.1.....1.122', '1.1.1...1.1.12', '11.1.1.1.1.122', '11111111111122', '.2.........3..'], leaf=WOOD); p.stem([(8, 4), (9, 2), (11, 2)], STRAW); p.body(12, 1, [2, 3, 2], RED)
def kit_homecharm(p):   # a little house of copper on a knotted cord
    p.stem([(7, 5), (4, 2), (7, 0), (11, 2), (8, 5)], RED); p.art(2, 4, ['.....11.....', '....0112....', '...011122...', '..01111222..', '.0111111222.', '011111112223', '..01111122..', '..011ab122..', '..011bc122..', '..222bc333..'], leaf=COPPER, f=GOLD)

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
