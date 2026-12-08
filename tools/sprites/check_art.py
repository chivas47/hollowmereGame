# Checks that the committed sheets are what the editable art in art/ builds (art/README.md): run from the repo root,
#   python3 tools/sprites/check_art.py
# It rebuilds person.png and monsters.png (and their layouts) into a temporary folder and compares them with the
# committed ones pixel by pixel, not byte by byte (PNG compression differs between machines). It fails when someone
# edited art/ without rebuilding, or edited a sheet directly: the next rebuild would undo that edit.
import importlib.util, os, re, sys, tempfile
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ArtError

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

def main():
    bad = []
    with tempfile.TemporaryDirectory() as tmp:
        try:
            module('person').build(f'{tmp}/person.png', f'{tmp}/personSheet.js', swatch=None)
            module('monsters').build(f'{tmp}/monsters.png', f'{tmp}/monsterSheet.js', swatch=None)
        except ArtError as e: sys.exit(f'art error: {e}')
        if not same_png(f'{tmp}/person.png', 'assets/sprites/person.png'): bad.append('assets/sprites/person.png')
        if not same_text(f'{tmp}/personSheet.js', 'src/data/personSheet.js', r'"rev": "\w+"'): bad.append('src/data/personSheet.js')
        if not same_png(f'{tmp}/monsters.png', 'assets/sprites/monsters.png'): bad.append('assets/sprites/monsters.png')
        if not same_text(f'{tmp}/monsterSheet.js', 'src/data/monsterSheet.js'): bad.append('src/data/monsterSheet.js')
    if bad:
        sys.exit('Out of step with art/: ' + ', '.join(bad) + '.\nRebuild with tools/sprites/person.py and monsters.py '
                 '(art/README.md). If a sheet was edited directly, make the edit in art/ instead: a rebuild would undo it.')
    print('Sheets match art/.')

if __name__ == '__main__':
    main()
