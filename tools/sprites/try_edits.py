# 267: makes the edits a painter makes, in a copy of the repository, and checks that each builds or is refused with
# nothing lost (CI's Art workflow):
#   python3 tools/sprites/try_edits.py
import os, shutil, subprocess, sys, tempfile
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
        if script != 'build_art.py' and any(after[f'/{p}'] != before[f'/{p}'] for p in edit): bad.append('the painting was lost')
        return name, bad, out

def shade(im):   # everything a little warmer
    r, g, b, a = im.split(); return Image.merge('RGBA', (r.point(lambda v: min(255, v + 4)), g, b.point(lambda v: max(0, v - 3)), a))
def soft(x, y):
    def f(im): im.putpixel((x, y), (120, 90, 200, 90)); im.putpixel((x + 1, y), im.getpixel((x + 1, y))[:3] + (200,))
    return f
def box(x, y, w, h, c): return lambda im: im.paste(c, (x, y, x + w, y + h))
def wider(im): out = Image.new('RGBA', (im.width + 8, im.height)); out.paste(im, (0, 0)); return out

PERSON, BOSS, CLEAR = 'art/person3/', 'art/guardians/', (0, 0, 0, 0)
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
    ('its script run over a painted sheet', {'assets/sprites/animals.png': shade}, True, 'kept assets/sprites/animals.png', 'animals.py'),
    ('the Dunes repainted, then their draft run', {f'assets/sprites/dunes-{k}.png': shade for k in ('sand', 'rock', 'palms', 'bits')}, True, 'kept assets/sprites/dunes-rock.png', 'dunes_land.py'),   # 273
    ('its draft run over a painted guardian', {BOSS + 'tombking.png': shade}, True, 'kept art/guardians/tombking.png', 'guardian_draft.py', ('tombking',)),
]

if __name__ == '__main__':
    failed = 0
    with ThreadPoolExecutor(max(2, (os.cpu_count() or 2))) as pool:
        for name, bad, out in pool.map(lambda c: case(*c), CASES):
            print('ok    ' if not bad else 'FAILED', name, *(['-', '; '.join(bad), '\n' + out[-1500:]] if bad else []))
            failed += bool(bad)
    sys.exit(1 if failed else 0)
