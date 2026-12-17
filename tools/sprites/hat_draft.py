# 183e: starter drafts for Nuno's hat sheet, art/person3/hats.png, one hat per row (32 px), columns down, up, right,
# left (as art/person3/body.png's rows), each drawn over the farmer's short hair (art/person3/hair.png row 2), so the
# builder keeps only what the hat adds. Hat pixels are in the HAT shades, the band in the BAND shades, so the builder
# can tell them apart (each is recoloured to the look's hat and band colours); near-black is ink.
#   python3 tools/sprites/hat_draft.py [art/person3/hats.png] [--force]
# It writes the rows drafted so far (ROWS); the rest are drawn one hat at a time, each once Nuno approves the one before.
# Drafting only: the game never reads this script. Rerunning it overwrites Nuno's painting, so it refuses an existing
# file unless --force is given.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')

W, H = 24, 32
VIEWS = ['down', 'up', 'right', 'left']
# Each hat in its own colours (the game recolours every hat to a look's hat and band colours by brightness, so these
# only make the template readable): letters O outline, D M L hat shade to lit, r R band shade to lit.
OUTLINE = (40, 40, 40)
COLOURS = {
    'straw': ([(240, 160, 72), (248, 208, 88), (248, 232, 96)], [(192, 56, 56), (248, 80, 80)]),     # Nuno's reference
    'beanie': ([(44, 74, 140), (66, 110, 182), (104, 152, 216)], [(196, 186, 156), (236, 228, 200)]),  # blue knit, cream cuff
    'beret': ([(112, 28, 48), (154, 42, 64), (194, 70, 90)], [(60, 40, 30), (98, 66, 44)]),            # wine felt, leather rim
    'bucket': ([(122, 116, 66), (162, 154, 94), (198, 190, 128)], [(104, 66, 38), (148, 98, 54)]),      # khaki cotton, brown band
    'cap': ([(30, 96, 62), (46, 138, 86), (86, 180, 112)], [(196, 146, 40), (236, 190, 72)]),          # green crown, mustard peak
    'garland': ([(46, 104, 44), (74, 146, 60), (120, 188, 86)], [(206, 78, 124), (248, 152, 184)]),    # leaves, pink flowers
    'hood': ([(40, 48, 86), (58, 70, 120), (86, 102, 160)], [(196, 198, 210), (240, 240, 246)]),      # navy hoodie, white strings (Nuno's reference)
    'pointed': ([(70, 40, 110), (102, 62, 152), (144, 100, 194)], [(200, 150, 40), (242, 198, 82)]),    # purple felt, gold band
    'top': ([(52, 52, 66), (78, 78, 98), (120, 120, 142)], [(130, 30, 42), (182, 52, 62)]),        # charcoal silk, red band
}
def ink(name):
    (d, m, l), (r, R) = COLOURS[name]
    return {'O': OUTLINE, 'D': d, 'M': m, 'L': l, 'r': r, 'R': R, 'S': tuple(c * 2 // 5 for c in d)}   # S: shadow inside a hat
ROWS = ['straw', 'beanie', 'beret', 'bucket', 'cap', 'garland', 'hood', 'pointed', 'top']

# each hat: {view: (y0, x0, rows)}; facing left mirrors facing right at 22 - x ('up' falls back to 'down')
GRIDS = {
    'straw': {   # Nuno's reference: a domed crown, a deep red band, a thin flat brim over the brows; the same from every side
        'down': (10, 2, ['........OOOO........',
                         '......OODMMDOO......',
                         '.....ODLLMLMLDO.....',
                         '....ODLLLLDLDLDO....',
                         '....OrRRRRRRRRrO....',
                         '.OOOOrRRRRRRRRrOOOO.',
                         'ODMLLLLLLLLMLDMLLMDO',
                         '.OOOOOOOOOOOOOOOOOO.']),
    },
    'beanie': {   # a knitted dome in ribs with a bobble, a turned-up ribbed cuff (the band) over the brows
        'down': (8, 5, ['......OO......', '.....OLMO.....', '....OOOOOO....', '..OOLMLMLMDO..', '.OLMLMLMLMDDO.', 'OLMLMLMLMLMDDO', 'OLMLMLMLMLMDDO', 'OrRrRrRrRrRrrO', 'OrRrRrRrRrRrrO', '.OOOOOOOOOOOO.']),
        'right': (8, 5, ['.......OO......', '......OLMO.....', '.....OOOOOO....', '...OOLMLMLMDO..', '..OLMLMLMLMDDO.', '.OLMLMLMLMLMDDO', 'OLMLMLMLMLMLDDO', 'OrRrRrRrRrRrRrO', 'OrRrRrRrRrRrRrO', '.OOOOOOOOOOOOO.']),   # a pixel deeper at the back, over the hair's nape
    },
    'beret': {   # a soft flat crown slumped to one side, a stalk on top, a narrow band at the rim
        'down': (9, 3, ['..........O......', '.......OOOMOOO...', '....OOOLLLLLMMOO.', '..OOLLLLLLLLLMMDO', '.OLLLLLLLLLMMMMDO', 'OMLLLLLLLMMMMMMDO', 'ODMMMMMMMMMMMDDDO', '.OrRRRRRRRRRRRrO.', '..OOOOOOOOOOOOO..']),
    },
    'bucket': {   # a round-topped crown with a band, a short brim sloping down all round
        'down': (10, 4, ['.....OOOOOO.....', '....OLLLLLMO....', '...OLLLLLMMDO...', '...OLLLLMMMDO...', '...OrRRRRRRrO...', '..OMMMMMMMMMDO..', 'OOLLLLLLLMMMMDOO', 'OLLLLLLLMMMMMMDO', '.OOOOOOOOOOOOOO.']),
    },
    'cap': {   # a six-panel crown with a seam and a button, a peak to the front, the strap at the back
        'down': (10, 5, ['.....OOOO.....', '...OOLLDMOO...', '..OLLLLDMMDO..', '.OLLLLLDMMMDO.', 'OLLLLLLDMMMDDO', 'ORRRRRRRRRRrrO', '.OrRRRRRRRRrO.', '..OOOOOOOOOO..']),
        'up': (10, 5, ['.....OOOO.....', '...OOLLDMOO...', '..OLLLLDMMDO..', '.OLLLLLDMMMDO.', 'OLLLLLLDMMMDDO', 'ODMMMMrRrMMDDO', '.OOOOOOOOOOOO.']),
        'right': (10, 5, ['.....OOOO........', '...OOLLLMOO......', '..OLLLLMMMDO.....', '.OLLLLMMMMMDO....', 'OLLLLLMMMMMDDO...', 'ODMMMMMMMMMMRRRRO', '.OOOOOOOOOOOOOOO.']),
    },
    'garland': {   # a band of leaves with two flowers, sitting on the hair (no trim)
        'down': (13, 5, ['...OO....OO...', '.OORrOOOORrOO.', 'OLMRRMLMMRRMDO', 'OMDMMDDMDMMDDO', '.O..........O.']),
        'right': (13, 6, ['...OO....OO...', '.OORrOOOORrOO.', 'OLMRRMLMMRRMDO', 'OMDMMDDMDMMDDO', '.O..........O.']),
    },
    'hood': {   # a hoodie's hood (Nuno's references): a round soft hood, its edge a lit roll of cloth round the face, shadow
                # inside, drawstrings (the band) hanging on the chest. Front per Nuno's fix: the hair fills the opening, no chin flap
        'down': (9, 2, ['.......OOOOOO.......', '....OOOOLLLMOOOO....', '...OOLLLLLMMMMMOO...', '..OOLLLLLLMMMMMMOO..', '.OOLLLLLLMMMMMMMMOO.', '.OLLLLLLLLLLLLMMMDO.', '.OLLLL........LMDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OLLL..........LDDO.', '.OOMML........LDDOO.', '..OOOO........OOOO..', '........R..R........', '........R..R........', '........r..r........']),
        'up': (9, 2, ['......OOOOOOOO......', '....OOOLLLLMMOOO....', '...OOLLLLLMMMMMOO...', '..OOLLLLLLMMMMMMOO..', '.OOLLLLLLMMMMMMMMOO.', '.OLLLLLLMMMMMMMMMDO.', '.OLLLLLLMMMMMMMMDDO.', '.OLLLLLMMMMMMMMDDDO.', '.OLLLLMMMMMMMMMDDDO.', '.OLLLLMMMMMMMMDDDDO.', '.OLLLMMMMMMMMDDDDDO.', '.OLLMMMMMMMMMDDDDDO.', '.OLLMMMMMMMMDDDDDDO.', '.OOMMMMMMMMDDDDDDOO.', '..OOOOOOOOOOOOOOOO..', '....................', '....................', '....................']),
        'right': (9, 2, ['.....OOOOOOO........', '...OOOLLLMMOOO......', '..OOLLLLLMMMMOOO....', '.OOLLLLLLMMMMMMOO...', '.OLLLLLLMMMMMMMMOO..', 'OOLLLLLMMMMMMLLLLLO.', 'OLLLLLLMMMMMLSSSSS..', 'OLLLLLMMMMML........', 'OLLLLMMMMMML........', 'OLLLLMMMMMML........', 'OLLLMMMMMMML........', 'OLLMMMMMMMML........', 'OOLMMMMMMMML........', '.OOMMMMMMMDDL.......', '..OOOOOOOOOOL.......', '....................', '....................', '....................']),
    },
    'pointed': {   # a tall cone with its tip bent over, a band at the base, a wide flat brim
        'down': (2, 2, ['.............OO.....', '...........OOLO.....', '..........OLMO......', '.........OLMO.......', '........OLLMO.......', '........OLMMO.......', '.......OLLMDO.......', '.......OLLMMDO......', '......OLLLMMDO......', '......OLLLMMMDO.....', '.....OLLLLMMMDO.....', '.....OrRRRRRRrO.....', '....OrRRRRRRRRrO....', '..OOOLLLLLMMMMMDOO..', 'OLLLLLLLLLMMMMMMMMDO', '.OOOOOOOOOOOOOOOOOO.']),
    },
    'top': {   # a tall crown flared at the top, a band, a narrow brim curled up at the sides
        'down': (5, 4, ['..OOOOOOOOOOOO..', '..OLLLMMMMMMDO..', '...OLLMMMMMDO...', '...OLLMMMMMDO...', '...OLLMMMMMDO...', '...OLLMMMMMDO...', '...OLLMMMMMDO...', '...OrRRRRRRrO...', '...OrRRRRRRrO...', '.OOOLMMMMMMDOOO.', 'OLLLLMMMMMMMMDDO', '.OOOOOOOOOOOOOO.']),
    },
}
BRIM = {'straw': 16, 'beanie': 15, 'beret': 15, 'bucket': 16, 'cap': 15, 'garland': 0, 'hood': 0, 'pointed': 16, 'top': 15}   # the hair above this row is trimmed away (it is inside the hat)

def grid_px(name, view):
    g, INK = GRIDS[name], ink(name)
    y0, x0, rows = g.get('right' if view == 'left' else view) or g['down']
    out = {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': out[(22 - (x0 + i) if view == 'left' else x0 + i, y0 + j)] = INK[ch]
    return out

def build(path, force=False):
    if os.path.exists(path) and not force:
        sys.exit(f'{path} exists (Nuno may have painted it): pass --force to overwrite')
    hair = Image.open(os.path.join(ROOT, 'art', 'person3', 'hair.png')).convert('RGBA')
    sheet = Image.new('RGBA', (W * 4, H * len(ROWS)))
    for r, name in enumerate(ROWS):
        for v, view in enumerate(VIEWS):
            cell = hair.crop((v * W, H, v * W + W, 2 * H))   # the short hair
            scalp = hair.crop((v * W, 0, v * W + W, H))
            for y in range(BRIM[name]):                       # trimmed to sit inside the hat
                for x in range(W): cell.putpixel((x, y), scalp.getpixel((x, y)))
            for q, c in grid_px(name, view).items(): cell.putpixel(q, c + (255,))
            sheet.alpha_composite(cell, (v * W, r * H))
    sheet.save(path)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.chdir(ROOT)
    build(args[0] if args else 'art/person3/hats.png', '--force' in sys.argv)
