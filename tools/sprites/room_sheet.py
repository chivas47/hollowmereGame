# 273: builds rooms.png, rooms-dye.png (one layout) and src/data/roomArt.js from art/rooms/ (art/README.md, "Rooms"):
#   python3 tools/sprites/room_sheet.py
#   python3 tools/sprites/room_sheet.py --map sofa.up   fills in that picture's map again from its two swatches, after a repaint
# Each <name>.<w>x<h>.png is one thing at a size in tiles: its picture, or the frames of its movement, side by side, and
# last its map: which pixels take a room's colours. One clear tile all round. The folders are only for people.
import glob, hashlib, json, os, re, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ArtError, run

ART, T, WIDTH, CHIP = 'art/rooms', 16, 1024, 4
RED, BLUE, GREEN = (255, 0, 0), (0, 0, 255), (0, 255, 0)
MAP = 'red ff0000 (the first colour), blue 0000ff (the second), green 00ff00 (glass)'
soft = lambda c: 0 < c[3] < 255 and not (max(c[:3]) < 24 or min(c[:3]) > 231)   # see-through black is a shadow and white a shine: kept

def paths(): return sorted(glob.glob(f'{ART}/**/*.png', recursive=True))
def named(path):
    m = re.fullmatch(r'([\w.]+)\.(\d+)x(\d+)\.png', os.path.basename(path))
    if not m: raise ArtError(f'{path}: name it <what>.<tiles wide>x<tiles high>.png, as sofa.up.3x1.png')
    return m[1], int(m[2]), int(m[3])
def frames(path, img):
    name, w, h = named(path); fw, fh = (w + 2) * T, (h + 2) * T
    if img.height != fh or img.width % fw or img.width < 2 * fw: raise ArtError(f'{path} is {img.width} x {img.height}: a thing of {w} x {h} tiles has frames of {fw} x {fh} side by side (a clear tile all round), the last its map')
    return [img.crop((x, 0, x + fw, fh)) for x in range(0, img.width, fw)]

def tidied(img):
    img = img.convert('RGBA'); px, n = img.load(), 0
    for y in range(img.height):
        for x in range(img.width):
            c = px[x, y]
            if soft(c): px[x, y] = c[:3] + (255 if c[3] >= 128 else 0,); n += 1
    return img, n

def swatches(map_):
    """the two colours the picture is painted in, 4 x 4 px each in the map's top left corner, or None"""
    return [c[:3] if (c := map_.getpixel((i * CHIP + 1, 1)))[3] == 255 else None for i in (0, 1)]
in_swatch = lambda x, y: y < CHIP and x < 2 * CHIP

def read(path):
    img = Image.open(path).convert('RGBA'); name, w, h = named(path); *shown, map_ = frames(path, img)
    if any(soft(c) for _, c in img.getcolors(img.width * img.height)): raise ArtError(f'{path} has see-through pixels: build with tools/sprites/build_art.py, which tidies them')
    boxes = [f.getbbox() for f in shown]
    if None in boxes: raise ArtError(f'{path}: nothing is drawn in frame {boxes.index(None) + 1}')
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    dye, glass, used, px = Image.new('RGBA', map_.size, (0, 0, 0, 0)), [], set(), map_.load()
    for y in range(map_.height):
        for x in range(map_.width):
            c = px[x, y]
            if not c[3] or in_swatch(x, y): continue
            if c[:3] == GREEN: glass.append((x, y))
            elif c[:3] in (RED, BLUE): dye.putpixel((x, y), c); used.add(c[:3])
            else: raise ArtError(f'{path}: pixel ({x + img.width - map_.width}, {y}), on its map, is #{"%02x%02x%02x" % c[:3]}, not one of {MAP}')
    chips = swatches(map_)
    for mark, chip, nth in ((RED, chips[0], 'first'), (BLUE, chips[1], 'second')):
        if mark in used and not chip: raise ArtError(f'{path}: its map marks the {nth} colour, but the {nth} swatch in the map\'s top left corner is empty')
    out = {'name': name, 'w': w, 'h': h, 'n': len(shown), 'cw': box[2] - box[0], 'ch': box[3] - box[1], 'dx': box[0] - T, 'dy': box[1] - T,
           'shown': [f.crop(box) for f in shown], 'dye': dye.crop(box), 'base': ['#%02x%02x%02x' % c if c and m in used else 0 for c, m in zip(chips, (RED, BLUE))]}
    if glass:
        xs, ys = [p[0] for p in glass], [p[1] for p in glass]
        out['glass'] = [min(xs) - T, min(ys) - T, max(xs) - min(xs) + 1, max(ys) - min(ys) + 1]
    return out

def build(out='assets/sprites', js='src/data/roomArt.js'):
    all_ = sorted((read(p) for p in paths()), key=lambda b: (-b['ch'], b['name'], b['w'], b['h']))
    seen, x, y, row = set(), 0, 0, 0
    for b in all_:
        key = (b['name'], b['w'], b['h'])
        if key in seen: raise ArtError(f'{ART}: {b["name"]}.{b["w"]}x{b["h"]}.png is there twice, in two folders')
        seen.add(key); wide = b['cw'] * b['n']
        if wide > WIDTH: raise ArtError(f'{b["name"]}: {b["n"]} frames of {b["cw"]} px are wider than the sheet ({WIDTH})')
        if x + wide > WIDTH: x, y, row = 0, y + row, 0
        b['at'] = (x, y); x += wide; row = max(row, b['ch'])
    size, revs, art = (WIDTH, y + row), {}, {}
    sheets = {'rooms': Image.new('RGBA', size, (0, 0, 0, 0)), 'rooms-dye': Image.new('RGBA', size, (0, 0, 0, 0))}
    for b in all_:
        for i, f in enumerate(b['shown']): sheets['rooms'].paste(f, (b['at'][0] + i * b['cw'], b['at'][1]))
        sheets['rooms-dye'].paste(b['dye'], b['at'])
    for n, img in sheets.items():
        img.save(f'{out}/{n}.png', optimize=True); revs[n] = [hashlib.sha1(img.tobytes()).hexdigest()[:8], *size]
    for b in sorted(all_, key=lambda b: (b['name'], b['w'], b['h'])):
        art.setdefault(b['name'], []).append([b['w'], b['h'], b['n'], *b['at'], b['cw'], b['ch'], b['dx'], b['dy'], *b['base'], *([b['glass']] if 'glass' in b else [])])
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/room_sheet.py (do not edit by hand) from art/rooms/ (art/README.md).\n')
        f.write('// Each thing indoors by its name, at each size it is painted: [tiles wide, tiles high, frames, x and y on rooms.png, w, h,\n// dx and dy from its first tile, the first and second colour it is painted in (0: none), its glass [x, y, w, h] from its first tile].\n')
        f.write('export const ROOM_ART = {\n' + ''.join(f"  '{k}': {json.dumps(v)},\n" for k, v in art.items()) + '};\n')
        f.write('// The sheets this layout goes with (their pixels, width and height), so a browser never pairs an old picture with it.\n')
        f.write('export const ROOM_ART_REVS = ' + json.dumps(revs) + ';\n')
    print(len(all_), 'pictures of things indoors,', *size)

def remap(name):
    """marks every pixel that is a shade of one of the picture's two swatches, the nearer one"""
    def off(c, base):   # how far a colour is from the shades of another
        up = sum(c) >= sum(base); v = [255 - b for b in base] if up else list(base); d = [a - b for a, b in zip(c, base)] if up else list(c)
        k = max(0, min(1, sum(p * q for p, q in zip(d, v)) / max(1, sum(q * q for q in v))))
        return max(abs(p - k * q) for p, q in zip(d, v))
    found = [p for p in paths() if named(p)[0] == name]
    if not found: raise ArtError(f'no picture is called {name}')
    for path in found:
        img = Image.open(path).convert('RGBA'); *shown, map_ = frames(path, img); chips, n = swatches(map_), 0
        if not any(chips): raise ArtError(f'{path}: neither swatch in its map\'s top left corner is painted')
        for y in range(map_.height):
            for x in range(map_.width):
                if in_swatch(x, y) or map_.getpixel((x, y))[:] == GREEN + (255,): continue
                c = next((f.getpixel((x, y)) for f in shown if f.getpixel((x, y))[3] == 255), None)
                near = min(((off(c[:3], chip), mark) for chip, mark in zip(chips, (RED, BLUE)) if chip), default=None) if c else None
                hit = near and near[0] <= 14; n += bool(hit); map_.putpixel((x, y), near[1] + (255,) if hit else (0, 0, 0, 0))
        img.paste(map_, (img.width - map_.width, 0)); img.save(path, optimize=True); print(f'{path}: {n} pixels take a room\'s colours. Look it over, then build')

if __name__ == '__main__':
    if '--map' in sys.argv: run(lambda: remap(sys.argv[sys.argv.index('--map') + 1]))
    else: run(build)
