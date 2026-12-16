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
# straw shades, outline to lit, and a red band: stand-ins the game recolours by brightness
HAT = {'O': (96, 58, 26), 'D': (168, 116, 52), 'M': (212, 164, 80), 'L': (238, 204, 120), 'H': (255, 236, 172)}
BAND = {'r': (120, 30, 40), 'R': (182, 52, 56), 'q': (226, 96, 84)}
INK = {**HAT, **BAND}
ROWS = ['straw']

# each hat: {view: (y0, x0, rows)}; facing left mirrors facing right at 22 - x ('up' falls back to 'down')
GRIDS = {
    'straw': {   # a round crown with a band, a wide flat brim over the brows
        'down': (10, 3, ['......OOOOOO......',
                         '.....OLHHLLMO.....',
                         '.....OLLLLMMO.....',
                         '.....OqRRRRrO.....',
                         '..OOOOMMMMMMDOOOO.',
                         '.OLLLLLLLLMMMMMMDO',
                         'OLLOOOOOOOOOOOOMDO',
                         '.OO............OO.']),
        'up': (10, 3, ['......OOOOOO......',
                       '.....OLHLLMMO.....',
                       '.....OLLLMMDO.....',
                       '.....OqRRRRrO.....',
                       '..OOOOMMMMMMDOOOO.',
                       '.OLLLLLLMMMMMMMMDO',
                       'OLLOOOOOOOOOOOOMDO',
                       '.OO............OO.']),
        'right': (10, 3, ['......OOOOOO.......',
                          '.....OLHHLMMO......',
                          '.....OLLLLMDO......',
                          '.....OqRRRRrO......',
                          '.OOOOOMMMMMMDOOOOO.',
                          'OLLLLLLLLLLMMMMMMDO',
                          'OLLOOOOOOOOOOOOOMDO',
                          '.OO.............OO.']),
    },
}

def grid_px(name, view):
    g = GRIDS[name]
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
            for q, c in grid_px(name, view).items(): cell.putpixel(q, c + (255,))
            sheet.alpha_composite(cell, (v * W, r * H))
    sheet.save(path)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.chdir(ROOT)
    build(args[0] if args else 'art/person3/hats.png', '--force' in sys.argv)
