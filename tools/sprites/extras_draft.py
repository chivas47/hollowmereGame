# 183e: starter drafts for Nuno's extras sheet, art/person3/extras.png, one extra per row (32 px), columns down, up,
# right, left (as art/person3/body.png's rows), each drawn over the farmer's short hair (art/person3/hair.png row 2), so
# the builder keeps only what the extra adds. Rows (EXTRAS order in src/data/people.js): glasses, glasses-square,
# sunglasses, monocle, scarf; drafted one at a time, each once Nuno approves the one before.
#   python3 tools/sprites/extras_draft.py [art/person3/extras.png] [--force]
# Drafting only: the game never reads this script. Rerunning it overwrites Nuno's painting, so it refuses an existing
# file unless --force is given.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')

W, H = 24, 32
VIEWS = ['down', 'up', 'right', 'left']
ROWS = ['glasses']
# Each extra in its own colours; frames and lenses are drawn as they are (the game keeps them), cloth is recoloured.
COLOURS = {
    'glasses': {'F': (70, 46, 34), 'f': (120, 84, 58)},   # tortoiseshell wire frames, dark and lit
}

# each extra: {view: (y0, x0, rows)}; facing left mirrors facing right at 22 - x; a view left out draws nothing
GRIDS = {
    'glasses': {   # round rims round each eye (the eyes stay clear), a thin bridge between, arms back to the ears
        'down': (18, 6, ['..fff..fff..',
                         'FF...ff...FF',
                         '.F........F.',
                         '.F........F.',
                         '..FFF..FFF..']),
        'right': (17, 10, ['....ffff.',
                           'FFFF....F',
                           '...F....F',
                           '...F....F',
                           '....FFFF.']),
    },
}

def grid_px(name, view):
    g, ink = GRIDS[name], COLOURS[name]
    spec = g.get('right' if view == 'left' else view)
    if not spec: return {}
    y0, x0, rows = spec
    out = {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': out[(22 - (x0 + i) if view == 'left' else x0 + i, y0 + j)] = ink[ch]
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
    build(args[0] if args else 'art/person3/extras.png', '--force' in sys.argv)
