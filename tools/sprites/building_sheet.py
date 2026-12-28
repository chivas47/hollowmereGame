# Builds buildings.png, buildings-winter.png and buildings-night.png (one layout) and src/data/buildings.js from
# art/buildings/ (art/README.md):
#   python3 tools/sprites/building_sheet.py
# Each <key>.png is four frames side by side: summer, winter, what is lit at night, and marks for what moves. The corner of
# the building's first tile is at (16, 48) of each. The canvas may be any number of whole tiles, so a building can grow.
import glob, hashlib, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ArtError, run

ART, T, LEFT, TOP, WIDTH = 'art/buildings', 16, 16, 48, 512
FRAMES = ['summer', 'winter', 'night', 'marks']
SHEETS = {'summer': 'buildings', 'winter': 'buildings-winter', 'night': 'buildings-night'}
MARKS = {(255, 0, 255): 'smoke', (0, 255, 255): 'clock', (255, 255, 0): 'hub', (0, 255, 0): 'falls', (0, 0, 255): 'pool', (255, 128, 0): 'lamps', (255, 0, 0): 'eave'}
COLOURS = 'magenta ff00ff, cyan 00ffff, yellow ffff00, green 00ff00, blue 0000ff, orange ff8000, red ff0000'

def tidied(img):
    """a building's picture with its soft pixels made solid or clear, and how many: black see-through ones are shadows, kept"""
    img = img.convert('RGBA'); px, n, fw = img.load(), 0, img.width // 4
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = px[x, y]
            if a in (0, 255) or (x < fw * 2 and max(r, g, b) < 24): continue
            px[x, y] = (r, g, b, 255 if a >= 128 else 0); n += 1
    return img, n

def patches(points):
    """the separate patches of some pixels (corners touch), each as [x, y, w, h], left to right"""
    left, out = set(points), []
    while left:
        stack, seen = [left.pop()], []
        while stack:
            x, y = stack.pop(); seen.append((x, y))
            for q in [(x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]:
                if q in left: left.remove(q); stack.append(q)
        xs, ys = [p[0] for p in seen], [p[1] for p in seen]
        out.append([min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1])
    return sorted(out)

def measured(name, night, marks, seen):
    """what the game needs to know of a building, read from its third and fourth frames, in px from its first tile"""
    def pixels(img): return {(i % img.width - LEFT, i // img.width - TOP): c[:3] for i, c in enumerate(img.get_flattened_data() if hasattr(img, 'get_flattened_data') else img.getdata()) if c[3]}
    lit, out = pixels(night), {}
    for x, y in sorted(lit):
        if not seen.getpixel((x + LEFT, y + TOP))[3]: raise ArtError(f'{name}: pixel ({x + LEFT}, {y + TOP}) of the night frame is lit where the summer frame has no building')
    if lit: out['glass'] = patches(lit)
    found = {}
    for at, c in pixels(marks).items():
        if c not in MARKS: raise ArtError(f'{name}: pixel ({at[0] + LEFT}, {at[1] + TOP}) of the marks frame is #{"%02x%02x%02x" % c}, not one of the marks ({COLOURS})')
        found.setdefault(MARKS[c], []).append(at)
    for k in ('smoke', 'hub'):
        if k in found:
            if len(found[k]) > 1: raise ArtError(f'{name}: {len(found[k])} pixels mark the {"chimney" if k == "smoke" else "hub of the sails"} in the marks frame: one, please')
            out[k] = list(found[k][0])
    if 'clock' in found:
        x, y, w, h = (p := patches(found['clock']))[0]
        if len(p) > 1 or w > 1 or h < 2: raise ArtError(f'{name}: the clock is marked by one upright cyan line, its minute hand at twelve')
        out['clock'] = [x, y + h - 1, h - 1]
    if 'falls' in found:
        out['falls'] = []
        for x, y, w, h in patches(found['falls']):
            if w > 1: raise ArtError(f'{name}: falling water is marked by upright green lines one pixel wide, apart from each other')
            out['falls'].append([x, y, y + h])
    if 'lamps' in found: out['lamps'] = [list(p) for p in sorted(found['lamps'])]
    if 'eave' in found:
        if len(p := sorted(found['eave'])) != 2 or p[0][1] != p[1][1]: raise ArtError(f'{name}: an eave is marked by two red pixels, at its left and right ends')
        out['eave'] = [*p[0], p[1][0] - p[0][0] + 1]
    if 'pool' in found:
        (x0, y0), (x1, y1) = (p := sorted(found['pool']))[0], p[-1]
        if len(p) != 2 or y0 != y1: raise ArtError(f'{name}: water is marked by two blue pixels, at its left and right ends')
        out['pool'] = [x0, y0, x1 - x0 + 1]
    return out

def hanging(img, mark):
    """how many columns of a chimney of brick or stone have air under them (345), and the highest foot. A pipe, under 5 px wide, may bend"""
    px, w, h = img.getchannel('A').load(), img.width, img.height
    (x, y), runs = mark, []
    for row in range(y + 3, min(y + 10, h)):   # under the cap, where the stack is narrowest
        a = b = x
        while a > 0 and px[a - 1, row]: a -= 1
        while b < w - 1 and px[b + 1, row]: b += 1
        if px[x, row]: runs.append((b - a, row, a, b))
    if not runs: return 0, 0
    _, row, a, b = min(runs); feet = []
    if not 4 <= b - a < 14: return 0, 0   # a pipe; or a pipe so deep in snow that the roof is all there is
    for c in range(a, b + 1): feet.append(next((r for r in range(row, h) if not px[c, r]), h))
    short = [f for f in feet if f < h * 2 // 3]   # what stands on the house runs on down its wall
    return len(short), min(short, default=0)

def read(path):
    """one building: its key, its pictures cropped alike, and where they sit"""
    img, soft = tidied(Image.open(path)); fw, fh, key = img.width // 4, img.height, os.path.basename(path)[:-4]
    if soft: raise ArtError(f'{path} has {soft} see-through pixels: build with tools/sprites/build_art.py, which tidies them')
    if img.width % (4 * T) or fh % T or fw < LEFT + T or fh < TOP + T: raise ArtError(f'{path} is {img.width} x {fh}: it must be four frames side by side ({", ".join(FRAMES)}), each a whole number of 16 px tiles')
    f = {n: img.crop((i * fw, 0, i * fw + fw, fh)) for i, n in enumerate(FRAMES)}
    for n in ('summer', 'winter'):
        if not f[n].getbbox(): raise ArtError(f'{path}: nothing is drawn in its {n} frame')
    marked = f['marks'].load(); smoke = next(((x, y) for y in range(fh) for x in range(fw) if marked[x, y] == (255, 0, 255, 255)), None)
    for n in ('summer', 'winter') if smoke else ():
        cols, foot = hanging(f[n], smoke)
        if cols: print(f'look at {path}: in its {n} frame the chimney hangs in the air, {cols} px of it end at y {foot} with nothing under them')
    a, b = f['summer'].getbbox(), f['winter'].getbbox(); box = (min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]))
    return {'key': key, 'w': box[2] - box[0], 'h': box[3] - box[1], 'dx': box[0] - LEFT, 'dy': box[1] - TOP,
            'marks': measured(path, f['night'], f['marks'], f['summer']), **{n: f[n].crop(box) for n in SHEETS}}

def build(out='assets/sprites', js='src/data/buildings.js'):
    all_ = sorted((read(p) for p in glob.glob(f'{ART}/*.png')), key=lambda b: (-b['h'], b['key']))
    x = y = row = 0
    for b in all_:   # in rows, the tallest first
        if b['w'] > WIDTH: raise ArtError(f'{ART}/{b["key"]}.png draws a building {b["w"]} px wide: the sheet takes {WIDTH}')
        if x + b['w'] > WIDTH: x, y, row = 0, y + row, 0
        b['at'] = (x, y); x += b['w']; row = max(row, b['h'])
    size, revs = (WIDTH, y + row), {}
    for n, sheet in SHEETS.items():
        img = Image.new('RGBA', size, (0, 0, 0, 0))
        for b in all_: img.paste(b[n], b['at'])
        img.save(f'{out}/{sheet}.png', optimize=True)
        revs[sheet] = [hashlib.sha1(img.tobytes()).hexdigest()[:8], *size]
    all_.sort(key=lambda b: b['key'])
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/building_sheet.py (do not edit by hand) from art/buildings/ (art/README.md).\n')
        f.write('// Each building by its key (render/buildings.js buildingKey): [x, y, w, h] on the three sheets, then [dx, dy], where\n// that sits from its first tile, in px.\n')
        f.write('export const BUILDINGS = {\n' + ''.join(f"  '{b['key']}': {json.dumps([*b['at'], b['w'], b['h'], b['dx'], b['dy']])},\n" for b in all_) + '};\n')
        f.write('// What is measured from its drawing, in px from its first tile. glass: each window that lights, [x, y, w, h]; smoke: the\n// top of its chimney; clock: [x, y] of the middle and the minute hand\'s length; hub: what its sails turn on; falls: each\n// stream of water, [x, from y, to y]; pool: the water\'s left end and width;\n// lamps: the top left corner of each lamp hung on it, left to right; eave: [x, y, length] of the line bunting hangs along.\n')
        f.write('export const BUILDING_MARKS = {\n' + ''.join(f"  '{b['key']}': {json.dumps(b['marks'])},\n" for b in all_ if b['marks']) + '};\n')
        f.write('// The sheets this layout goes with (their pixels, width and height), so a browser never pairs an old picture with it.\n')
        f.write('export const BUILDING_REVS = ' + json.dumps(revs) + ';\n')
    print(len(all_), 'buildings,', *size)

if __name__ == '__main__': run(build)
