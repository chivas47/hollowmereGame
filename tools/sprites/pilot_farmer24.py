# Pilot, second size (roadmap 183a): the same farmer hand-placed at 24 x 32 frames, the figure 16 x 22 (Nuno, December
# 2026: the 32 x 40 pilot's 28-pixel figure towered over the world's doors and cottages). Same palette and letters as
# tools/sprites/pilot_farmer.py; not wired into the game.
#   python3 tools/sprites/pilot_farmer24.py [preview folder]
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from pilot_farmer import PAL
FW, FH, CW = 24, 32, 18   # frame, and the figure's columns

HEAD_DOWN = [
 "........DD........",
 "......DDBBD.DD....",
 "....DDABBBBADBAD..",
 "...DABBBABBBBAABD.",
 "..DABBABBBCBBBAABD",
 ".DABBACBBBBCABBACD",
 ".DABCACABBBCACBBAD",
 "DABCCbcCABBCcbCBAD",
 "DACDbbbcCACcbbbCAD",
 "DADbbKKbbbbKKbbDAD",
 "DCDbbWIbbbbIWbbDCD",
 "DCDcbIWbbbbWIbcDCD",
 ".DDcbbbbccbbbbcDD.",
 "..OOcbbbbbbbbcOO..",
]
HEAD_DOWN_BLINK = HEAD_DOWN[:9] + [
 "DADbbbbbbbbbbbbDAD",
 "DCDbbKKbbbbKKbbDCD",
 "DCDcbbbbbbbbbbcDCD",
] + HEAD_DOWN[12:]
HEAD_UP = HEAD_DOWN[:7] + [
 "DABCCAACABBCAACBAD",
 "DACDBACAACBACACDAD",
 "DCDCAACDACAACDACCD",
 "DCDCACCDCCACCDCDCD",
 "DDCCDCDDCDCDDCDCDD",
 ".DDDCDDDDDDDDCDDD.",
 "..OODcbbbbbbcDOO..",
]
HEAD_RIGHT = [
 ".......DDD........",
 ".....DDBBBD.DD....",
 "...DDABBBBBADBAD..",
 "..DABBBABBBBAABBD.",
 ".DABBABBBCBBBBAABD",
 "DABBACBBBBCABBACBD",
 "DABCACABBBCACBBCAD",
 "DACCACABCCbcCbCBD.",
 "DCCACACDcbbbbbbCD.",
 "DCACACDObbbbbbKKbO",
 "DCACACOcOcbbbbWIbO",
 "DCCACCOdOcbbbbIIbO",
 ".DCCDCDOOcbbbbbbcO",
 "..DDDDOOcbbbbbbOO.",
]

UP_DOWN = [
 "...OOTSrRRRrTUOO..",
 ".OSTOSTTRRTTUOUVO.",
 ".OSUOTTTTTTTUOUVO.",
 ".ObcOTTTTTTUUObcO.",
 "..OOOLLLYYLLLOOO..",
]
UP_DOWN_A = [
 "...OOTSrRRRrTUOO..",
 ".OSTOSTTRRTTUOUVO.",
 ".OSUOTTTTTTTUObcO.",
 ".OSUOTTTTTTUUOOO..",
 ".ObcOLLLYYLLLO....",
 ".OOO..............",
]
UP_DOWN_B = [
 "...OOTSrRRRrTUOO..",
 ".OSTOSTTRRTTUOUVO.",
 ".ObcOTTTTTTTUOUVO.",
 "..OOOTTTTTTUUOUVO.",
 "....OLLLYYLLLObcO.",
 "..............OOO.",
]
LEGS_DOWN = [
 "....OPQQQQQQXO....",
 "....OPQQOOQQXO....",
 "....OgGHOOgGHO....",
 "....OOOOOOOOOO....",
]
LEGS_DOWN_A = [
 "....OPQQOOgGHO....",
 "....OgGHOOOOOO....",
 "....OOOOO.........",
]
LEGS_DOWN_B = [
 "....OgGHOOQQXO....",
 "....OOOOOOgGHO....",
 ".........OOOOO....",
]
UP_RIGHT = [
 "....OOTSTTTrRO....",
 "....OSTTSTTTRUO...",
 "....OSTOSTTOTUO...",
 "....OSTObcOTUUO...",
 "....OOLOOOOLLYO...",
]
UP_RIGHT_A = [
 "....OOTSTTTrRO....",
 "...OSOSTTTTTRUO...",
 "...OSTOSTTTTTUO...",
 "...ObcOTTTTTUUO...",
 "....OOOLLLLLLYO...",
]
UP_RIGHT_B = [
 "....OOTSTTTrRO....",
 "....OSTTSTTTRUO...",
 "....OSTTTTTOSTO...",
 "....OSTTTTUOSTO...",
 "....OOLLLLLYObcO..",
]
LEGS_RIGHT = [
 "....OPQQQQQXO.....",
 "....OPQQXQQXO.....",
 "....OgGGGGGHGO....",
 "....OOOOOOOOOO....",
]
LEGS_RIGHT_A = [
 "...OPQXOOOOQQXO...",
 "...OgGHO...OgGGHO.",
 "...OOOO....OOOOOO.",
]
LEGS_RIGHT_B = [
 "...OXQQOOOOPQXO...",
 "...OGHO....OgGGHO.",
 "...OOOO....OOOOOO.",
]

def back(rows):
    return [r.replace('rRRRr', 'TTTTT').replace('TTRRTT', 'TTTTTT').replace('LLLYYLLL', 'LLLLLLLL') for r in rows]

def figure(head, up, legs):
    """Head, upper body and legs stacked; an upper body's sixth row (a hand swung below the belt) lies over the
    first leg row."""
    if len(up) == 6:
        legs = [''.join(a if a != '.' else b for a, b in zip(up[5], legs[0]))] + legs[1:]
        up = up[:5]
    return head + up + legs

VIEWS = {
 'down':  [figure(HEAD_DOWN, UP_DOWN, LEGS_DOWN), figure(HEAD_DOWN, UP_DOWN_A, LEGS_DOWN_A),
           figure(HEAD_DOWN, UP_DOWN, LEGS_DOWN), figure(HEAD_DOWN, UP_DOWN_B, LEGS_DOWN_B),
           figure(HEAD_DOWN_BLINK, UP_DOWN, LEGS_DOWN)],
 'up':    [figure(HEAD_UP, back(UP_DOWN), LEGS_DOWN), figure(HEAD_UP, back(UP_DOWN_B), LEGS_DOWN_A),
           figure(HEAD_UP, back(UP_DOWN), LEGS_DOWN), figure(HEAD_UP, back(UP_DOWN_A), LEGS_DOWN_B)],
 'right': [figure(HEAD_RIGHT, UP_RIGHT, LEGS_RIGHT), figure(HEAD_RIGHT, UP_RIGHT_A, LEGS_RIGHT_A),
           figure(HEAD_RIGHT, UP_RIGHT, LEGS_RIGHT), figure(HEAD_RIGHT, UP_RIGHT_B, LEGS_RIGHT_B)],
}

def rgba(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
def frame(rows):
    im = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    ox, oy = (FW - CW) // 2, FH - len(rows)
    for y, row in enumerate(rows):
        assert len(row) == CW, (len(row), row)
        for x, ch in enumerate(row):
            if ch != '.': im.putpixel((ox + x, oy + y), rgba(PAL[ch]))
    return im

if __name__ == '__main__':
    out = os.path.join(ROOT, 'art', 'pilot')
    sheet = Image.new('RGBA', (FW * 5, FH * 4), (0, 0, 0, 0))
    frames = {}
    for r, name in enumerate(('down', 'up', 'right', 'left')):
        for c in range(len(VIEWS.get(name, VIEWS['right']))):
            im = frame(VIEWS[name][c]) if name != 'left' else frames[('right', c)].transpose(Image.FLIP_LEFT_RIGHT)
            frames[(name, c)] = im
            sheet.paste(im, (c * FW, r * FH))
    sheet.save(os.path.join(out, 'farmer24.png'))
    scr = sys.argv[1] if len(sys.argv) > 1 else out
    bg = Image.new('RGBA', sheet.size, (96, 140, 80, 255)); bg.alpha_composite(sheet)
    bg.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save(os.path.join(scr, 'preview24.png'))
    gif = []
    for c in range(4):
        g = Image.new('RGBA', (FW * 4, FH), (96, 140, 80, 255))
        for i, n in enumerate(('down', 'right', 'up', 'left')): g.alpha_composite(frames[(n, c)], (i * FW, 0))
        gif.append(g.resize((g.width * 6, g.height * 6), Image.NEAREST).convert('P'))
    gif[0].save(os.path.join(scr, 'walk24.gif'), save_all=True, append_images=gif[1:], duration=160, loop=0)
