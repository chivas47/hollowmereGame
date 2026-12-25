# 267: makes the edits a painter makes, in a copy of the repository, and checks that each builds or is refused with
# nothing lost (CI's Art workflow):
#   python3 tools/sprites/try_edits.py
import glob, os, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

def files(root): return {os.path.join(d, n)[len(root):]: open(os.path.join(d, n), 'rb').read() for t in ('art', 'assets/sprites', 'src/data') for d, _, ns in os.walk(os.path.join(root, t)) for n in ns}

def case(name, edit, works, says='', script='build_art.py', args=()):
    with tempfile.TemporaryDirectory() as tmp:
        for d in ('art', 'assets', 'src', 'tools'): shutil.copytree(f'{ROOT}/{d}', f'{tmp}/{d}', ignore=shutil.ignore_patterns('node_modules', '__pycache__', '*.ogg', '*.mp3', '*.wav'))
        for f in ('index.html', 'styles.css', 'manifest.webmanifest', 'precache.json', 'sw.js'): shutil.copy(f'{ROOT}/{f}', tmp)
        for path, change in edit.items():
            im = Image.open(f'{tmp}/{path}').convert('RGBA'); im = change(im) or im; im.save(f'{tmp}/{path}')
        before = files(tmp)
        r = subprocess.run([sys.executable, f'tools/sprites/{script}', *args], cwd=tmp, capture_output=True, text=True); out = r.stdout + r.stderr
        after, bad = files(tmp), []
        if (r.returncode == 0) != works: bad.append('worked' if not works else 'failed')
        if says not in out: bad.append(f'did not say "{says}"')
        if not works and after != before: bad.append('left files changed: ' + ', '.join(k for k in {**before, **after} if before.get(k) != after.get(k)))
        if script not in ('build_art.py', 'check_art.py') and any(after[f'/{p}'] != before[f'/{p}'] for p in edit): bad.append('the painting was lost')
        return name, bad, out

def shade(im):   # everything a little warmer
    r, g, b, a = im.split(); return Image.merge('RGBA', (r.point(lambda v: min(255, v + 4)), g, b.point(lambda v: max(0, v - 3)), a))
def soft(x, y):
    def f(im): im.putpixel((x, y), (120, 90, 200, 90)); im.putpixel((x + 1, y), im.getpixel((x + 1, y))[:3] + (200,))
    return f
def box(x, y, w, h, c): return lambda im: im.paste(c, (x, y, x + w, y + h))
def wider(im): out = Image.new('RGBA', (im.width + 8, im.height)); out.paste(im, (0, 0)); return out

def warmer(im):   # a building's summer, winter and night warmer, its marks left alone
    marks = im.width * 3 // 4; out = shade(im); out.paste(im.crop((marks, 0, im.width, im.height)), (marks, 0)); return out

def warmed(path):   # something indoors a shade warmer, its map (the last frame) left alone
    fw = (int(re.search(r'\.(\d+)x\d+\.png$', path)[1]) + 2) * 16
    def f(im): out = shade(im); out.paste(im.crop((im.width - fw, 0, im.width, im.height)), (im.width - fw, 0)); return out
    return f

def bigger(im):   # a building's canvas a tile wider and a tile deeper in each of its four frames
    fw = im.width // 4; out = Image.new('RGBA', (im.width + 64, im.height + 16))
    for i in range(4): out.paste(im.crop((i * fw, 0, i * fw + fw, im.height)), (i * (fw + 16), 0))
    return out
def both(*edits):
    def f(im):
        for e in edits: im = e(im) or im
        return im
    return f

ROOM = 'art/rooms/furniture/'
PERSON, BOSS, HOUSE, CLEAR = 'art/person3/', 'art/guardians/', 'art/buildings/cottage.', (0, 0, 0, 0)
FW = 96   # a cottage's frame
CASES = [
    ('nothing changed', {}, True, 'Nothing needed rebuilding'),
    ('the farmer a shade warmer', {PERSON + 'body.png': shade}, True, 'Rebuilt'),
    ('hair, hats and a shirt a shade warmer', {PERSON + 'hair.png': shade, PERSON + 'hats.png': shade, PERSON + 'shirts/' + sorted(os.listdir(f'{ROOT}/art/person3/shirts'))[0]: shade}, True, 'Rebuilt'),
    ('monsters and guardians a shade warmer', {f'{d}{f}': shade for d in ('art/monsters3/', BOSS) for f in os.listdir(f'{ROOT}/{d}') if f.endswith('.png')}, True, 'Rebuilt'),
    ('a soft brush', {BOSS + 'thornback.png': soft(40, 40), 'art/monsters3/bat.png': soft(2, 2), PERSON + 'hair.png': soft(1, 40)}, True, 'tidied'),
    ('a guardian taller thrown open than standing', {BOSS + 'mossmother.png': box(6 * 96 + 30, 2, 30, 60, (90, 140, 60, 255))}, True, 'Rebuilt'),
    ('a guardian frame rubbed out', {BOSS + 'rimehorn.png': box(6 * 96, 0, 96, 80, CLEAR)}, False, 'frame 7 (thrown open)'),
    ('a guardian on a wider canvas', {BOSS + 'rimehorn.png': wider}, False, 'rimehorn.png is 776 x 320'),
    ('the farmer with no shirt or trousers', {PERSON + 'body.png': box(0, 22, 144, 10, CLEAR)}, False, 'Nothing was changed'),
    ('a painted sheet', {'assets/sprites/animals.png': shade}, True, 'Nothing needed rebuilding'),
    ('a painted sheet on a wider canvas', {'assets/sprites/animals.png': wider}, False, 'animals.png is 104 x 216'),
    ('every building a shade warmer', {f'art/buildings/{f}': warmer for f in os.listdir(f'{ROOT}/art/buildings') if f.endswith('.png')}, True, 'Rebuilt'),
    ('a house with a tower, on a bigger canvas', {HOUSE + 'ines.png': both(box(20, 4, 12, 60, (150, 60, 50, 255)), box(FW + 20, 4, 12, 60, (240, 240, 250, 255)), bigger)}, True, 'Rebuilt'),
    ('a soft brush on a house', {HOUSE + 'kit.png': soft(40, 60)}, True, 'tidied art/buildings/cottage.kit.png: 2'),
    ('a window and a chimney moved', {HOUSE + 'odile.png': both(box(2 * FW, 0, 2 * FW, 96, CLEAR), box(2 * FW + 40, 60, 6, 5, (255, 200, 120, 255)), box(3 * FW + 30, 40, 1, 1, (255, 0, 255, 255)))}, True, 'Rebuilt'),
    ('a house wider by a few pixels', {HOUSE + 'ines.png': wider}, False, 'four frames side by side'),
    ('a house with no winter', {HOUSE + 'ines.png': box(FW, 0, FW, 96, CLEAR)}, False, 'nothing is drawn in its winter frame'),
    ('a window lit in the air', {HOUSE + 'ines.png': box(2 * FW + 2, 2, 4, 4, (255, 200, 120, 255))}, False, 'lit where the summer frame has no building'),
    ('two chimneys marked', {HOUSE + 'ines.png': box(3 * FW + 30, 40, 2, 1, (255, 0, 255, 255))}, False, 'mark the chimney'),
    ('a mark in the wrong colour', {HOUSE + 'ines.png': box(3 * FW + 30, 40, 1, 1, (200, 0, 0, 255))}, False, 'not one of the marks'),
    ('a building sheet painted directly', {'assets/sprites/buildings.png': shade}, False, 'Out of step with art/', 'check_art.py'),
    ('everything indoors a shade warmer', {'art/rooms/' + os.path.relpath(f, f'{ROOT}/art/rooms'): warmed(f) for f in glob.glob(f'{ROOT}/art/rooms/**/*.png', recursive=True)}, True, 'Rebuilt'),
    ('a soft brush on a sofa', {ROOM + 'sofa.2x1.png': soft(30, 24)}, True, 'tidied art/rooms/furniture/sofa.2x1.png: 2'),
    ('a sofa on a wider canvas', {ROOM + 'sofa.2x1.png': wider}, False, 'has frames of 64 x 48 side by side'),
    ('a chair rubbed out', {ROOM + 'chair.1x1.png': box(0, 0, 48, 48, CLEAR)}, False, 'nothing is drawn in frame 1'),
    ('a wrong colour on a map', {ROOM + 'chair.1x1.png': box(48 + 20, 20, 1, 1, (200, 0, 0, 255))}, False, 'not one of red ff0000'),
    ('a map with its swatch rubbed out', {ROOM + 'chair.1x1.png': box(48, 0, 4, 4, CLEAR)}, False, 'the first swatch'),
    ('a room sheet painted directly', {'assets/sprites/rooms.png': shade}, False, 'Out of step with art/', 'check_art.py'),
    ('a map filled in from its swatches', {}, True, "take a room's colours", 'room_sheet.py', ('--map', 'counter')),
    ('its script run over a painted sheet', {'assets/sprites/animals.png': shade}, True, 'kept assets/sprites/animals.png', 'animals.py'),
    ('its draft run over a painted guardian', {BOSS + 'tombking.png': shade}, True, 'kept art/guardians/tombking.png', 'guardian_draft.py', ('tombking',)),
]

if __name__ == '__main__':
    failed = 0
    with ThreadPoolExecutor(max(2, (os.cpu_count() or 2))) as pool:
        for name, bad, out in pool.map(lambda c: case(*c), CASES):
            print('ok    ' if not bad else 'FAILED', name, *(['-', '; '.join(bad), '\n' + out[-1500:]] if bad else []))
            failed += bool(bad)
    sys.exit(1 if failed else 0)
