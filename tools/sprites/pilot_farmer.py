# Pilot: one hand-placed farmer at 32 x 40 frames (art/pilot/). Not wired into the game.
#   python3 tools/sprites/pilot_farmer.py
import os, sys
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PAL = {
 'O': '#2b1b24',                                     # outline
 'A': '#f2b36a', 'B': '#c8743c', 'C': '#8f4a2a', 'D': '#5c2c1c',   # hair
 'a': '#ffe6c8', 'b': '#f5bd8f', 'c': '#d98a64', 'd': '#a85a46',   # skin
 'W': '#f4f0ea', 'w': '#ffffff', 'I': '#4a6fb0', 'K': '#1c1c38',   # eyes
 'r': '#e8695a', 'R': '#b03a3a',                                   # kerchief
 'S': '#86d6c6', 'T': '#3f9e98', 'U': '#2a6e78', 'V': '#1d4854',   # shirt
 'L': '#6b4026', 'Y': '#f0c850',                                   # belt, buckle
 'P': '#9c7a58', 'Q': '#755538', 'X': '#4e3624',                   # trousers
 'g': '#9a6844', 'G': '#6a4430', 'H': '#3f2618',                   # boots
}

HEAD_DOWN = [
 "......O....OO.......",
 ".....OAO..OAAO.O....",
 "....OOBAOOABAOOBO...",
 "...OABDBAABDBBABBO..",
 "..OABBBDBBBDBBBDBO..",
 ".OABBDBBBBDBBBDBCBO.",
 ".OBBDBBCBBDBBCBDBCO.",
 ".OCBBCCDBBBCCDBBCDO.",
 ".OCBCDbbDBCDbbDCbDO.",
 ".OCDaabbbbbbbbbcDCO.",
 ".OCDabOObbbbOObcDCO.",
 "ObODbWwKbbbbwKWcDOcO",
 "ObODbWIIbbbbIIWcDOcO",
 "OcODbrbbbcbbbbrcDOdO",
 ".OODbbbbbddbbbbcDOO.",
 "..OODbbbbbbbbbcDOO..",
 "....OOcbbbbbbcOO....",
]
BODY_DOWN = [
 "...OOTSrrRRrRTUOO...",
 "..OSTOSTTRRTTUOTUO..",
 "..OSTOSTTTRTTUOTUO..",
 "..OSUOTTTTTTTUOUVO..",
 "..ObcOTTTTTTUUOccO..",
 "...OOOLLLYYLLLOOO...",
 ".....OPQQQQQQXO.....",
 ".....OPQQOOQQXO.....",
 ".....OPQXOOQQXO.....",
 ".....OgGHOOgGHO.....",
 ".....OOOOOOOOOO.....",
]

HEAD_DOWN_BLINK = HEAD_DOWN[:11] + [
 "ObODbbbbbbbbbbbcDOcO",
 "ObODbdOObbbbOOdcDOcO",
] + HEAD_DOWN[13:]

HEAD_UP = HEAD_DOWN[:7] + [
 ".OCBBBCBBBBBCBBBCBO.",
 ".OCBBCDBBBBCDBBBCDO.",
 ".OCBBCDBBBBCDBBCCDO.",
 ".OCBCDDBBBCCDBBCDCO.",
 "ObODBCDCBBCDDBCCDOcO",
 "ObODCDDCBCDDCBCDDOcO",
 "OcOODCDDCCDDCCDDOOdO",
 ".OOODDDCDDDCDDDOOOO.",
 "..OOODDDDDDDDDDOO...",
 "....OOcbbbbbbcOO....",
]

HEAD_RIGHT = [
 ".......O...OO.......",
 "......OAO.OAAO.O....",
 ".....OBAOOABAABOBO..",
 "....OABDBAABDBBABBO.",
 "...OABBBDBBBDBBBDBBO",
 "..OABBDBBBBDBBBDBBBO",
 ".OBBDBBCBBDBBCBDBBBO",
 ".OCBBCCDBBBCDBBDBBO.",
 ".OCBCDCCDBCDbbDbbDO.",
 ".OCDCCDCDBDbbbbbbbO.",
 ".OCDCDCDOOdbbbOObbO.",
 ".OCCDCDObcObbbwKbaO.",
 ".OCCDCDObdObbbWIbbbO",
 "..OCDCDOOObbbbbbrbO.",
 "..OCCDDCObbbbbbbdbO.",
 "...OCDDOcbbbbbbbbO..",
 "....OOOOOcccbbbbOO..",
]

# upper body (collar to belt) and legs, per view and step
UP_DOWN = [
 "...OOTSrrRRrRTUOO...",
 "..OSTOSTTRRTTUOTUO..",
 "..OSTOSTTTRTTUOTUO..",
 "..OSUOTTTTTTTUOUVO..",
 "..ObcOTTTTTTUUOccO..",
 "...OOOLLLYYLLLOOO...",
]
UP_DOWN_A = [
 "...OOTSrrRRrRTUOO...",
 "..OSTOSTTRRTTUOTUO..",
 "..OSTOSTTTRTTUOTUO..",
 "..OSUOTTTTTTTUOccO..",
 "..OSUOTTTTTTUUOOO...",
 "..ObcOLLLYYLLLO.....",
 "..OOO...............",
]
UP_DOWN_B = [
 "...OOTSrrRRrRTUOO...",
 "..OSTOSTTRRTTUOTUO..",
 "..OSTOSTTTRTTUOTUO..",
 "..OccOTTTTTTTUOUVO..",
 "...OOOTTTTTTUUOUVO..",
 ".....OLLLYYLLLOccO..",
 "..............OOO...",
]
def back(rows):
    return [r.replace('rrRRrR', 'TTTTTT').replace('TTRRTT', 'TTTTTT').replace('TTTRTT', 'TTTTTT')
             .replace('LLLYYLLL', 'LLLLLLLL') for r in rows]
LEGS_DOWN = [
 ".....OPQQQQQQXO.....",
 ".....OPQQOOQQXO.....",
 ".....OPQXOOQQXO.....",
 ".....OgGHOOgGHO.....",
 ".....OOOOOOOOOO.....",
]
LEGS_DOWN_A = [
 ".....OPQQQQQQXO.....",
 ".....OPQXOOgGHO.....",
 ".....OgGHOOOOOO.....",
 ".....OOOOO..........",
]
LEGS_DOWN_B = [
 ".....OPQQQQQQXO.....",
 ".....OgGHOOQQXO.....",
 ".....OOOOOOgGHO.....",
 "..........OOOOO.....",
]
UP_RIGHT = [
 ".....OOTSTTrRRO.....",
 "....OSTTSTTTRRUO....",
 "....OSTOSTTOTTUO....",
 "....OSTOSTUOTTUO....",
 "....OSTObcOTTUUO....",
 "....OOLOOOOLLLYO....",
]
UP_RIGHT_A = [
 ".....OOTSTTrRRO.....",
 "....OSTTSTTTRRUO....",
 "...OSOTSTTTTTTUO....",
 "...OSTOSTTTTTUUO....",
 "...ObcOTTTTTUUO.....",
 "....OOOLLLLLYO......",
]
UP_RIGHT_B = [
 ".....OOTSTTrRRO.....",
 "....OSTTSTTTRRUO....",
 "....OSTTTTOSTOUO....",
 "....OSTTTTUOSTOO....",
 "....OSTTTUUObcO.....",
 "....OOLLLLLYOOO.....",
]
LEGS_RIGHT = [
 ".....OPQQQQXO.......",
 ".....OPQQQQXO.......",
 ".....OPQXQQXO.......",
 ".....OgGGGGHGO......",
 ".....OOOOOOOOO......",
]
LEGS_RIGHT_A = [
 "....OPQQQQQXO.......",
 "...OPQXOOOQQXO......",
 "..OgGHO...OgGGHO....",
 "..OOOOO...OOOOOO....",
]
LEGS_RIGHT_B = [
 "....OPQQQQQXO.......",
 "...OXQQOOOPQXO......",
 "..OGGHO...OgGGHO....",
 "..OOOOO...OOOOOO....",
]

def overlay(top, bottom):
    """Stack rows; a body row that is longer than its part (a hand below the belt) overlaps the next part."""
    return top + bottom

def figure(head, up, legs):
    rows = head + up
    # parts written with trailing overhang rows (a hand under the belt) merge into the first leg row
    if len(up) == 7:
        rows = head + up[:-1]
        legs = [''.join(a if a != '.' else b for a, b in zip(up[-1], legs[0]))] + legs[1:]
    return rows + legs

VIEWS = {
 'down':  [figure(HEAD_DOWN, UP_DOWN, LEGS_DOWN), figure(HEAD_DOWN, UP_DOWN_A, LEGS_DOWN_A),
           figure(HEAD_DOWN, UP_DOWN, LEGS_DOWN), figure(HEAD_DOWN, UP_DOWN_B, LEGS_DOWN_B),
           figure(HEAD_DOWN_BLINK, UP_DOWN, LEGS_DOWN)],
 'up':    [figure(HEAD_UP, back(UP_DOWN), LEGS_DOWN), figure(HEAD_UP, back(UP_DOWN_B), LEGS_DOWN_A),
           figure(HEAD_UP, back(UP_DOWN), LEGS_DOWN), figure(HEAD_UP, back(UP_DOWN_A), LEGS_DOWN_B)],
 'right': [figure(HEAD_RIGHT, UP_RIGHT, LEGS_RIGHT), figure(HEAD_RIGHT, UP_RIGHT_A, LEGS_RIGHT_A),
           figure(HEAD_RIGHT, UP_RIGHT, LEGS_RIGHT), figure(HEAD_RIGHT, UP_RIGHT_B, LEGS_RIGHT_B)],
}

def frame(rows, w=32, h=40):
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ox, oy = (w - 20) // 2, h - len(rows)
    for y, row in enumerate(rows):
        assert len(row) == 20, (len(row), row)
        for x, ch in enumerate(row):
            if ch == '.': continue
            c = PAL[ch]
            im.putpixel((ox + x, oy + y), tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) + (255,))
    return im

if __name__ == '__main__':
    out = os.path.join(ROOT, 'art', 'pilot')
    order = [('down', VIEWS['down']), ('up', VIEWS['up']), ('right', VIEWS['right']),
             ('left', [None] * 4)]
    sheet = Image.new('RGBA', (32 * 5, 40 * 4), (0, 0, 0, 0))
    frames = {}
    for r, (name, fs) in enumerate(order):
        for c, rows in enumerate(fs):
            im = frame(rows) if rows else frames[('right', c)].transpose(Image.FLIP_LEFT_RIGHT)
            frames[(name, c)] = im
            sheet.paste(im, (c * 32, r * 40))
    sheet.save(os.path.join(out, 'farmer.png'))
    scr = sys.argv[1] if len(sys.argv) > 1 else out
    bg = Image.new('RGBA', sheet.size, (96, 140, 80, 255)); bg.alpha_composite(sheet)
    bg.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save(os.path.join(scr, 'preview.png'))
    gif = []
    for c in [0, 1, 2, 3]:
        g = Image.new('RGBA', (32 * 4, 40), (96, 140, 80, 255))
        for i, n in enumerate(['down', 'right', 'up', 'left']):
            g.alpha_composite(frames[(n, c)], (i * 32, 0))
        gif.append(g.resize((g.width * 6, g.height * 6), Image.NEAREST).convert('P'))
    gif[0].save(os.path.join(scr, 'walk.gif'), save_all=True, append_images=gif[1:], duration=160, loop=0)
