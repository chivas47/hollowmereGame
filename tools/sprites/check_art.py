# Checks that the committed sheets are what the editable art in art/ builds (art/README.md): run from the repo root,
#   python3 tools/sprites/check_art.py
# It rebuilds person3.png (183f: the only person sheet), monsters.png, guardians.png (266) and the buildings' three (271) (and their layouts) into a temporary folder and compares them with the
# committed ones pixel by pixel, not byte by byte (PNG compression differs between machines). It fails when someone
# edited art/ without rebuilding, or edited a sheet directly: the next rebuild would undo that edit.
import importlib.util, os, re, sys, tempfile
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ArtError
import build_art

def module(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(os.path.dirname(os.path.abspath(__file__)), f'{name}.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m

def same_png(a, b):
    A, B = Image.open(a).convert('RGBA'), Image.open(b).convert('RGBA')
    return A.size == B.size and A.tobytes() == B.tobytes()

def same_text(a, b, ignore=None):
    t = [open(p).read() for p in (a, b)]
    if ignore: t = [re.sub(ignore, '', x) for x in t]
    return t[0] == t[1]

def walking(people):
    """310: each frame of the walk has a foot off the ground or a stride: one that is the stand again reads as a pause"""
    P = people.P; body = Image.open(people.BODY).convert('RGBA')
    for view, row in P.ART_ROW.items():
        cells = [P.cell(body, c, row).tobytes() for c in range(P.STEPS)]
        for c in range(1, P.STEPS):
            if cells[c] == cells[0]: sys.exit(f'art/person3/body.png: step {c} facing {view} is the same picture as standing still, so the walk stops for a moment there')

def main():
    people = module('people')
    if people.pixels(people.BODY) != people.pixels(people.FITTED):   # 188: outfits and poses still drawn over an older body
        sys.exit('art/person3/body.png changed since the outfits and poses were fitted to it: run python3 tools/sprites/build_art.py')
    build_art.sizes()   # 267
    walking(people)   # 310
    bad = []
    with tempfile.TemporaryDirectory() as tmp:
        try:
            module('person_full').build(f'{tmp}/person3.png', f'{tmp}/person3.js')   # 183b: the full-colour 24 x 32 sheet
            module('monsters').build(f'{tmp}/monsters.png', f'{tmp}/monsterSheet.js', swatch=None)
            module('guardian_sheet').build(f'{tmp}/guardians.png', f'{tmp}/guardianSheet.js', f'{tmp}/statues.png')   # 266
            module('placed').sizes(f'{tmp}/placedSizes.js')   # 298
            module('building_sheet').build(tmp, f'{tmp}/buildings.js')   # 271
        except ArtError as e: sys.exit(f'art error: {e}')
        for page in sorted(f for f in os.listdir(tmp) if f.startswith('person3-')):   # 183f: the sheet's pages
            if not os.path.exists(f'assets/sprites/{page}') or not same_png(f'{tmp}/{page}', f'assets/sprites/{page}'): bad.append(f'assets/sprites/{page}')
        if not same_text(f'{tmp}/person3.js', 'src/data/personSheet3.js', r'"rev": "\w+"'): bad.append('src/data/personSheet3.js')
        if not same_png(f'{tmp}/monsters.png', 'assets/sprites/monsters.png'): bad.append('assets/sprites/monsters.png')
        if not same_text(f'{tmp}/monsterSheet.js', 'src/data/monsterSheet.js'): bad.append('src/data/monsterSheet.js')
        if not same_png(f'{tmp}/guardians.png', 'assets/sprites/guardians.png'): bad.append('assets/sprites/guardians.png')
        if not same_png(f'{tmp}/statues.png', 'assets/sprites/statues.png'): bad.append('assets/sprites/statues.png')   # 297
        if not same_text(f'{tmp}/guardianSheet.js', 'src/data/guardianSheet.js'): bad.append('src/data/guardianSheet.js')
        if not same_text(f'{tmp}/placedSizes.js', 'src/data/placedSizes.js'): bad.append('src/data/placedSizes.js')
        for sheet in ('buildings', 'buildings-winter', 'buildings-night'):
            if not os.path.exists(f'assets/sprites/{sheet}.png') or not same_png(f'{tmp}/{sheet}.png', f'assets/sprites/{sheet}.png'): bad.append(f'assets/sprites/{sheet}.png')
        if not same_text(f'{tmp}/buildings.js', 'src/data/buildings.js'): bad.append('src/data/buildings.js')
    if bad:
        sys.exit('Out of step with art/: ' + ', '.join(bad) + '.\nRebuild with python3 tools/sprites/build_art.py '
                 '(art/README.md). If a sheet was edited directly, make the edit in art/ instead: a rebuild would undo it.')
    print('Sheets match art/.')

if __name__ == '__main__':
    try: main()
    except ArtError as e: sys.exit(f'art error: {e}')
