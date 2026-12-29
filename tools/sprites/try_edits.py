# 267: makes the edits a painter makes, in a copy of the repository, and checks that each builds or is refused with
# nothing lost (CI's Art workflow):
#   python3 tools/sprites/try_edits.py
import os, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

def files(root): return {os.path.join(d, n)[len(root):]: open(os.path.join(d, n), 'rb').read() for t in ('art', 'assets/sprites', 'src/data') for d, _, ns in os.walk(os.path.join(root, t)) for n in ns}

def case(name, edit, works, says='', script='build_art.py', args=(), picture=None, then=()):
    with tempfile.TemporaryDirectory() as tmp:
        for d in ('art', 'assets', 'src', 'tools'): shutil.copytree(f'{ROOT}/{d}', f'{tmp}/{d}', ignore=shutil.ignore_patterns('node_modules', '__pycache__', '*.ogg', '*.mp3', '*.wav'))
        for f in ('index.html', 'styles.css', 'manifest.webmanifest', 'precache.json', 'sw.js'): shutil.copy(f'{ROOT}/{f}', tmp)
        for path, change in edit.items():
            im = Image.open(f'{tmp}/{path}').convert('RGBA'); im = change(im) or im; im.save(f'{tmp}/{path}')
        if picture: picture(tmp).save(f'{tmp}/painting.jpg', quality=88)   # 360: what a painter brings
        before = files(tmp)
        r = subprocess.run([sys.executable, f'tools/sprites/{script}', *args], cwd=tmp, capture_output=True, text=True); out = r.stdout + r.stderr
        for more in then if r.returncode == 0 else ():   # what is run after it must work as well
            r = subprocess.run([sys.executable, f'tools/sprites/{more}'], cwd=tmp, capture_output=True, text=True); out += r.stdout + r.stderr
            if r.returncode: break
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

def bigger(im):   # a building's canvas a tile wider and a tile deeper in each of its four frames
    fw = im.width // 4; out = Image.new('RGBA', (im.width + 64, im.height + 16))
    for i in range(4): out.paste(im.crop((i * fw, 0, i * fw + fw, im.height)), (i * (fw + 16), 0))
    return out
def both(*edits):
    def f(im):
        for e in edits: im = e(im) or im
        return im
    return f

PERSON, BOSS, HOUSE, CLEAR = 'art/person3/', 'art/guardians/', 'art/buildings/cottage.', (0, 0, 0, 0)
named = lambda d, end: sorted(f[:-len(end)] for f in os.listdir(f'{ROOT}/{d}') if f.endswith(end))
FITTED = named(BOSS + 'source', '.json')   # the guardians, each fitted from a painting
FW = 96   # a cottage's frame
def poses(shape, back=(253, 3, 250), apart=1, k=13):   # 360: a creature's own four frames blown up as a painting of it, not quite evenly
    def f(tmp):
        strip = Image.open(f'{tmp}/art/monsters3/{shape}.png').convert('RGBA'); out = Image.new('RGB', (1344, 756), back)
        for i in range(4):
            n = round(24 * k * (1, 1.02, 0.98, 1.01)[i]); im = strip.crop((i * 24, 0, i * 24 + 24, 24)).resize((n, n), Image.NEAREST)
            out.paste(im, (672 + round((i % 2 * 2 - 1) * 336 * apart) - n // 2 + i * 5, 378 + (i // 2 * 2 - 1) * 189 - n // 2 - i * 3), im)
        return out
    return f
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
    ('a painted sheet on a wider canvas', {'assets/sprites/animals.png': wider}, False, 'animals.png is 328 x 320'),
    ('every building a shade warmer', {f'art/buildings/{f}': warmer for f in os.listdir(f'{ROOT}/art/buildings') if f.endswith('.png')}, True, 'Rebuilt'),
    ('a house with a tower, on a bigger canvas', {HOUSE + 'ines.png': both(box(20, 4, 12, 60, (150, 60, 50, 255)), box(FW + 20, 4, 12, 60, (240, 240, 250, 255)), bigger)}, True, 'Rebuilt'),
    ('a soft brush on a house', {HOUSE + 'kit.png': soft(40, 60)}, True, 'tidied art/buildings/cottage.kit.png: 2'),
    ('a window and a chimney moved', {HOUSE + 'odile.png': both(box(2 * FW, 0, 2 * FW, 96, CLEAR), box(2 * FW + 40, 60, 6, 5, (255, 200, 120, 255)), box(3 * FW + 30, 40, 1, 1, (255, 0, 255, 255)))}, True, 'Rebuilt'),
    ('a chimney with no roof under it', {HOUSE + 'odile.png': box(44, 51, 5, 4, CLEAR)}, True, 'the chimney hangs in the air'),   # 345
    ('a house wider by a few pixels', {HOUSE + 'ines.png': wider}, False, 'four frames side by side'),
    ('a house with no winter', {HOUSE + 'ines.png': box(FW, 0, FW, 96, CLEAR)}, False, 'nothing is drawn in its winter frame'),
    ('a window lit in the air', {HOUSE + 'ines.png': box(2 * FW + 2, 2, 4, 4, (255, 200, 120, 255))}, False, 'lit where the summer frame has no building'),
    ('two chimneys marked', {HOUSE + 'ines.png': box(3 * FW + 30, 40, 2, 1, (255, 0, 255, 255))}, False, 'mark the chimney'),
    ('a mark in the wrong colour', {HOUSE + 'ines.png': box(3 * FW + 30, 40, 1, 1, (200, 0, 0, 255))}, False, 'not one of the marks'),
    ('a building sheet painted directly', {'assets/sprites/buildings.png': shade}, False, 'Out of step with art/', 'check_art.py'),
    ('its script run over a painted sheet', {'assets/sprites/animals.png': shade}, True, 'kept assets/sprites/animals.png', 'beasts.py'),
    ('the Dunes repainted, then their draft run', {f'assets/sprites/dunes-{k}.png': shade for k in ('sand', 'rock', 'palms', 'bits')}, True, 'kept assets/sprites/dunes-rock.png', 'dunes_land.py'),
    ('the landmarks repainted, then their draft run', {f'assets/sprites/dunes-{k}.png': shade for k in ('gate', 'ruins', 'ribs', 'sisters', 'wagon')}, True, 'kept assets/sprites/dunes-gate.png', 'dunes_marks.py'),   # 273
    ('the vault repainted, then its draft run', {f'assets/sprites/dunes-{k}.png': shade for k in ('vault', 'sun')}, True, 'kept assets/sprites/dunes-sun.png', 'dunes_vault.py'),   # 278
    *((f'the {k} repainted, then fitted again', {f'{BOSS}{k}.png': shade}, True, f'kept {BOSS}{k}.png', 'guardian_fit.py', (k,)) for k in FITTED[:1]),
    # 360: creatures from paintings
    ('a creature painted', {}, True, 'Rebuilt', 'monster_fit.py', ('boar', 'painting.jpg'), poses('boar'), ('build_art.py', 'check_art.py')),
    ('the slime painted, still coloured by floor', {}, True, 'Rebuilt', 'monster_fit.py', ('slime', 'painting.jpg'), poses('slime'), ('build_art.py', 'check_art.py')),
    ('a flying creature painted on green', {}, True, 'Rebuilt', 'monster_fit.py', ('bat', 'painting.jpg'), poses('bat', (4, 250, 6)), ('build_art.py', 'check_art.py')),
    ('a creature painted on a white ground', {}, False, 'not plain magenta or green', 'monster_fit.py', ('boar', 'painting.jpg'), poses('boar', (250, 250, 250))),
    ('a creature whose poses touch', {}, False, 'two poses touch', 'monster_fit.py', ('boar', 'painting.jpg'), poses('boar', apart=0.42)),
    ('a creature nobody knows', {}, False, 'no creature is called pig', 'monster_fit.py', ('pig', 'painting.jpg'), poses('boar')),
]

if __name__ == '__main__':
    failed = 0
    with ThreadPoolExecutor(max(2, (os.cpu_count() or 2))) as pool:
        for name, bad, out in pool.map(lambda c: case(*c), CASES):
            print('ok    ' if not bad else 'FAILED', name, *(['-', '; '.join(bad), '\n' + out[-1500:]] if bad else []))
            failed += bool(bad)
    sys.exit(1 if failed else 0)
