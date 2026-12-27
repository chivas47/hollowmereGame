# 183e: starter drafts for Nuno's extras sheet, art/person3/extras.png, one extra per row (32 px), columns down, up,
# right, left (as art/person3/body.png's rows), each drawn over the farmer's short hair (art/person3/hair.png row 2), so
# the builder keeps only what the extra adds. Rows (EXTRAS order in src/data/people.js): glasses, glasses-square,
# sunglasses, monocle, scarf; drafted one at a time, each once Nuno approves the one before.
#   python3 tools/sprites/extras_draft.py [art/person3/extras.png] [--force]
#   python3 tools/sprites/extras_draft.py --only hoops,beads     326: draws these rows again, every other row as it is
# Drafting only: the game never reads this script. Rerunning it overwrites Nuno's painting, so it refuses an existing
# file unless --force is given.
import os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')

W, H = 24, 32
VIEWS = ['down', 'up', 'right', 'left']
ROWS = ['glasses', 'glasses-square', 'sunglasses', 'monocle', 'scarf', 'studs', 'drops', 'hoops', 'chain', 'pendant', 'beads', 'satchel']
# Each extra in its own colours; frames and lenses are drawn as they are (the game keeps them), cloth is recoloured.
COLOURS = {
    'glasses': {'K': (0, 0, 0), 'B': (96, 44, 17), 'G': (177, 193, 209), 'g': (233, 240, 248), 'a': (0, 0, 160), 'b': (255, 255, 255), 'q': (104, 129, 145), 'c': (60, 80, 230), 'd': (150, 170, 255)},
    'glasses-square': {'K': (0, 0, 0), 'B': (96, 44, 17), 'G': (177, 193, 209), 'g': (233, 240, 248), 'a': (0, 0, 160), 'b': (255, 255, 255), 'q': (104, 129, 145), 'c': (60, 80, 230), 'd': (150, 170, 255)},
    'sunglasses': {'K': (0, 0, 0), 'D': (40, 44, 60), 'd': (66, 74, 98), 'w': (196, 214, 236)},   # black frames, smoked
                                                                     # lenses lighter toward the bottom, a sky glint
    'monocle': {'K': (0, 0, 0), 'B': (96, 44, 17), 'G': (177, 193, 209), 'g': (233, 240, 248), 'a': (0, 0, 160), 'b': (255, 255, 255), 'q': (104, 129, 145), 'c': (60, 80, 230), 'd': (150, 170, 255)},
    'scarf': {'O': (40, 40, 40), 'D': (140, 40, 40), 'M': (196, 64, 56), 'L': (236, 108, 88), 's': (248, 220, 160)},
              # a red wool scarf with cream stripes on its tail; the game recolours the cloth like a hat
    'studs': {'g': (255, 244, 180), 'G': (232, 176, 48)},   # gold, a lit bead over its shade
    'drops': {'g': (255, 244, 180), 'G': (232, 176, 48), 'c': (150, 104, 30)},
              # a hook and link, a gem lit at its top. 326: every jewel is drawn in these shades alone, so all of it takes the colour picked
    'hoops': {'g': (255, 244, 180), 'G': (232, 176, 48), 'c': (150, 104, 30)},   # gold lit at the lobe, shaded at the bottom
    'chain': {'g': (255, 244, 180), 'G': (232, 176, 48)},   # gold links, lit and shaded in turn
    'pendant': {'g': (255, 244, 180), 'G': (232, 176, 48), 'c': (150, 104, 30)},
                # the chain's shades, a stone lit top left
    'beads': {'G': (232, 176, 48), 'b': (250, 238, 214), 'c': (150, 104, 30)},   # wooden beads: the colour picked, its shade, and plain cream between
    'satchel': {'D': (88, 54, 28), 'M': (146, 94, 48), 'L': (196, 136, 72), 'y': (232, 196, 80)},
                # tan leather, dark seams, a brass buckle; the game recolours the leather like a hat
}

# each extra: {view: (y0, x0, rows)}; facing left mirrors facing right at 22 - x; a view left out draws nothing
GRIDS = {
    'glasses': {   # Nuno's own (December 2026), as painted: thick black frames with brown corners, pale lenses over the eyes with the iris
                   # showing through, a black bridge. 326 cut them down to a frame; 329 put them back
        'down': (17, 5, ['..KBK....KBK..',
                         '.KGggK..KggGK.',
                         '.KgabKKKKbagK.',
                         '.KqcdK..KdcqK.',
                         'KKKKB....BKKKK']),
        'right': (17, 10, ['....KKKK.',
                           'KKKKggggK',
                           '...KgG..K',
                           '...KGG..K',
                           '....KKKK.']),
    },
    'glasses-square': {   # Nuno's own (December 2026), as painted: heavy black squares with brown inlays, the same lenses (back in 329)
        'down': (17, 5, ['KKBBKK..KKBBKK',
                         'KGgggK..KgggGK',
                         'KggabKKKKbaggK',
                         'KqGcdK..KdcGqK',
                         'KKKKBK..KBKKKK']),
        'right': (18, 10, ['....KKBKK',
                           'KKKKKggGK',
                           '....KgabK',
                           '....KGcdK',
                           '....KKKKK']),
    },
    'sunglasses': {   # aviators: a straight top bar that doubles as the bridge, lenses dropping to a rounded point,
                      # dark glass hiding the eyes, the same glint on both lenses (light from the top left)
        'down': (18, 5, ['KKKKKKKKKKKKKK',
                         'KwDDDK..KwDDDK',
                         'KDwDdK..KDwDdK',
                         '.KdddK..KdddK.',
                         '..KKKK..KKKK..']),
        'right': (18, 10, ['....KKKKK',
                           'KKKKKwDDK',
                           '....KDwdK',
                           '....KdddK',
                           '.....KKK.']),
    },
    'monocle': {   # one lens of the round glasses over the farmer's right eye and a short chain (back in 329); the head hides it from
                   # the left (326), so that view has none
        'down': (17, 5, ['..KBK.',
                         '.KGggK',
                         '.KgabK',
                         '.KqcdK',
                         '.KKKB.',
                         'B.....',
                         'K.....']),
        'right': (17, 12, ['..KKKK.',
                           '.KggggK',
                           '.KgG..K',
                           '.KGG..K',
                           '..KKKK.',
                           '.B.....',
                           'K......']),
        'left': None,
    },
    'scarf': {   # a snug roll round the neck under the chin, one striped tail with a fringe hanging down the chest;
                 # no outline, the dark shade edges it so it sits on the shirt instead of covering it
        'down': (23, 7, ['DLL....LLD',
                         'DMLLLLLLMD',
                         '.DDMMMMDD.',
                         '.....MLD..',
                         '.....sss..',
                         '.....MLD..',
                         '.....sss..',
                         '.....D.D..']),
        'up': (23, 7, ['DLLLLLLLLD',
                       'DMLLLLLLMD',
                       '.DDMMMMDD.']),
        'right': (23, 10, ['.DLLLLD',
                           'DMLLLLD',
                           '.DDMMDD',
                           '....MLD',
                           '....ssD',
                           '....MLD',
                           '....ssD',
                           '....D.D']),
    },
    'studs': {   # a gold bead on each earlobe, seen from the front and back, one from the side
        'down': (20, 5, ['g............g',
                         'G............G']),
        'up': (20, 5, ['g............g',
                       'G............G']),
        'right': (20, 9, ['g',
                          'G']),
    },
    'drops': {   # a gold hook through each lobe, a link, then a teardrop gem hanging to the jaw line
        'down': (20, 5, ['g............g',
                         'G............G',
                         'g............g',
                         'c............c']),
        'up': (20, 5, ['g............g',
                       'G............G',
                       'g............g',
                       'c............c']),
        'right': (20, 9, ['g', 'G', 'g', 'c']),
    },
    'hoops': {   # a round ring through each lobe, open in the middle; 326: drawn in against the jaw, so it hangs from the ear
        'down': (20, 5, ['.g..........g.',
                         'G.G........G.G',
                         'G.G........G.G',
                         '.c..........c.']),
        'up': (20, 5, ['.g..........g.',
                       'G.G........G.G',
                       'G.G........G.G',
                       '.c..........c.']),
        'right': (20, 8, ['.g.', 'G.G', 'G.G', '.c.']),
    },
    'chain': {   # a fine gold chain round the neck, dipping in a U on the chest; links alternate lit and shaded
        'down': (23, 8, ['g......G',
                         '.G....g.',
                         '..gGgG..']),
        'up': (23, 8, ['gGgGgGgG']),
        'right': (23, 11, ['gG...',
                           '..gG.',
                           '....g']),
    },
    'pendant': {   # the chain with a square ruby hanging from the bottom of its U
        'down': (23, 8, ['g......G',
                         '.G....g.',
                         '..gGgG..',
                         '...gG...',
                         '...Gc...']),
        'up': (23, 8, ['gGgGgGgG']),
        'right': (23, 11, ['gG...',
                           '..gG.',
                           '....g',
                           '....G',
                           '....c']),
    },
    'beads': {   # a string of painted beads, wider and fuller than the chain, colours in turn
        'down': (23, 7, ['G........G',
                         '.b......b.',
                         '..cbGGbc..']),
        'up': (23, 7, ['GbcbGGbcbG']),
        'right': (23, 11, ['Gb...',
                           '..cb.',
                           '....G']),
    },
    'satchel': {   # a leather bag hanging at the left hip, out past the body's edge, on a 2-pixel strap running from
                   # the right shoulder across the chest (dark leather, lit along its top edge so it shows on any shirt)
        'down': (23, 6, ['MD............',
                         '..MD..........',
                         '....MD........',
                         '......MD......',
                         '........MDLLLD',
                         '.........DLLLD',
                         '.........DDyDD',
                         '.........DMMMD',
                         '.........DDDDD']),
        'up': (23, 4, ['............DM',
                       '..........DM..',
                       '........DM....',
                       '......DM......',
                       'DLLLDDM.......',
                       'DLLLD.........',
                       'DDyDD.........',
                       'DMMMD.........',
                       'DDDDD.........']),
        'right': (23, 9, ['.MD...',
                          '..MD..',
                          '..MD..',
                          '..MD..',
                          'DLLLLD',
                          'DLLLLD',
                          'DDDyDD',
                          'DMMMMD',
                          'DDDDDD']),
    },
}

def grid_px(name, view):
    g, ink = GRIDS[name], COLOURS[name]
    spec = g[view] if view in g else g.get('right' if view == 'left' else view)
    if not spec: return {}
    y0, x0, rows = spec
    out = {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch != '.': out[(22 - (x0 + i) if view == 'left' else x0 + i, y0 + j)] = ink[ch]
    return out

def build(path, force=False, only=()):
    if os.path.exists(path) and not force and not only:
        sys.exit(f'{path} exists (Nuno may have painted it): pass --force to overwrite')
    hair = Image.open(os.path.join(ROOT, 'art', 'person3', 'hair.png')).convert('RGBA')
    sheet = Image.open(path).convert('RGBA') if only else Image.new('RGBA', (W * 4, H * len(ROWS)))
    for r, name in enumerate(ROWS):
        if only and name not in only: continue
        for v, view in enumerate(VIEWS):
            cell = hair.crop((v * W, H, v * W + W, 2 * H))   # the short hair
            for q, c in grid_px(name, view).items(): cell.putpixel(q, c + (255,))
            sheet.paste(cell, (v * W, r * H))
    sheet.save(path)

if __name__ == '__main__':
    only = sys.argv.pop(sys.argv.index('--only') + 1).split(',') if '--only' in sys.argv else ()
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.chdir(ROOT)
    build(args[0] if args else 'art/person3/extras.png', '--force' in sys.argv, only)
