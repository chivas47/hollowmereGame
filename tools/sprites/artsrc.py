# Editable source art (art/README.md): palettes in GIMP .gpl files and frames in ordinary PNGs, shared by
# tools/sprites/person.py and tools/sprites/monsters.py.
#
# A palette line is "R G B<tab><letter> <name>": the letter is how the build scripts know the colour (person.py's
# letters; monsters.py's B b c x G g L W), the name is what an editor shows. Most editors (Aseprite, LibreSprite, GIMP,
# Krita, Pixelorama, Piskel through its import) load .gpl files.
import contextlib, hashlib, json, os, sys
from PIL import Image

class ArtError(Exception): pass

def gpl_entries(path):
    """[(letter, (r, g, b), label)] of a .gpl palette, in its order."""
    out = []
    for line in open(path):
        line = line.strip()
        if not line or line.startswith(('GIMP', 'Name:', 'Columns:', '#')): continue
        r, g, b, rest = line.split(None, 3)
        letter, _, label = rest.partition(' ')
        out.append((letter, (int(r), int(g), int(b)), label.strip()))
    return out

def read_gpl(path, letters):
    """{(r, g, b): letter} of a .gpl palette whose letters are all among `letters` (what the build script knows)."""
    entries = gpl_entries(path)
    unknown = sorted({L for L, _, _ in entries} - set(letters))
    if unknown: raise ArtError(f'{path}: letters {unknown} mean nothing to the build (it knows {"".join(sorted(letters))})')
    pal = {rgb: L for L, rgb, _ in entries}
    if len(pal) != len(entries): raise ArtError(f'{path}: a colour is listed twice')
    return pal

def swatches(gpl, path, cell=24):
    """A PNG of a .gpl palette, one labelled square per colour, for editors without .gpl support (rebuilt every build,
    so it follows the palette)."""
    from PIL import ImageDraw
    entries = gpl_entries(gpl)
    img = Image.new('RGBA', (cell * 10, cell * len(entries)), (40, 36, 32, 255))
    d = ImageDraw.Draw(img)
    for n, (letter, rgb, label) in enumerate(entries):
        d.rectangle([2, n * cell + 2, cell - 3, n * cell + cell - 3], fill=rgb + (255,))
        d.text((cell + 4, n * cell + 6), f'{letter}  {label}', fill=(240, 230, 210, 255))
    img.save(path)

def read_frames(path, fw, fh, palette, other=None):
    """A PNG cut into fw x fh frames -> frames[row][col] = {(x, y): letter or other(rgba)}. Transparent pixels are
    empty. A colour not in the palette is an error naming the pixel, unless `other` takes it (monsters: drawn as is)."""
    img = Image.open(path).convert('RGBA')
    if img.width % fw or img.height % fh:
        raise ArtError(f'{path}: {img.width}x{img.height} is not a whole number of {fw}x{fh} frames')
    px = img.load()
    rows = []
    for fy in range(img.height // fh):
        row = []
        for fx in range(img.width // fw):
            cells = {}
            for y in range(fh):
                for x in range(fw):
                    r, g, b, a = px[fx * fw + x, fy * fh + y]
                    if a == 0: continue
                    ch = palette.get((r, g, b)) if a == 255 else None
                    if ch is None:
                        if other is None:
                            near = min(palette, key=lambda c: sum((u - v) ** 2 for u, v in zip(c, (r, g, b))))
                            raise ArtError(f'{os.path.relpath(path)}: pixel ({fx * fw + x}, {fy * fh + y}) is '
                                           f'#{r:02x}{g:02x}{b:02x} (alpha {a}), not a colour of the palette '
                                           f'(nearest: {palette[near]}, #{near[0]:02x}{near[1]:02x}{near[2]:02x})')
                        ch = other((r, g, b, a))
                    cells[(x, y)] = ch
            row.append(cells)
        rows.append(row)
    return rows

def run(main):
    """Runs a build, an art mistake printed as one line instead of a traceback."""
    try: main()
    except ArtError as e: raise SystemExit(f'art error: {e}')

# 267: painted work is never lost. art/sheets.json remembers each hand-editable sheet's size and, if a script drew it, its
# pixels then. save_sheet writes a sheet only while it is still as its script left it; one painted since is kept (or
# replaced on purpose with --overwrite-painted, taken out of the arguments here so no script mistakes it for a path).
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
RECORD = os.path.join(ROOT, 'art', 'sheets.json')
OVERWRITE = '--overwrite-painted' in sys.argv
if OVERWRITE: sys.argv.remove('--overwrite-painted')

def looks(img):
    """a picture's fingerprint: its size and what can be seen (editors differ in the colour they leave on clear pixels)"""
    img = img.convert('RGBA'); seen = Image.new('RGBA', img.size, (0, 0, 0, 0))
    seen.paste(img, (0, 0), img.getchannel('A').point(lambda a: 255 if a else 0))
    return hashlib.sha1(repr(img.size).encode() + seen.tobytes()).hexdigest()[:12]

def record(): return json.load(open(RECORD)) if os.path.exists(RECORD) else {}
def remember(name, img, drawn):
    all_ = record(); all_[name] = {'size': list(img.size), 'drawn': drawn}
    with open(RECORD, 'w') as f: f.write('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(all_[k])}' for k in sorted(all_)) + '\n}\n')

def save_sheet(img, path, force=False):
    """saves what a script drew; True unless the file there was painted by hand since, which is kept"""
    name = os.path.relpath(os.path.abspath(path), ROOT).replace(os.sep, '/')
    ours = name.startswith(('assets/sprites/', 'art/'))   # anywhere else is a trial run
    if ours and os.path.exists(path) and not (force or OVERWRITE):
        now = looks(Image.open(path))
        if now != looks(img) and now != record().get(name, {}).get('drawn'):
            print(f'kept {name}: it was painted by hand since its script drew it (--overwrite-painted replaces it)'); return False
    img.save(path, optimize=True)
    if ours: remember(name, img, looks(img))
    return True

def save_frames(img, path, w, h):
    """save_sheet for a sheet of w x h frames that grows at its end: one painted by hand is kept, and only the frames it
    has nothing in yet (a new crop, a new item) are drawn into it"""
    if save_sheet(img, path): return True
    old = Image.open(path).convert('RGBA'); new = 0
    if old.width != img.width or old.height > img.height: return False
    for y in range(0, img.height, h):
        for x in range(0, img.width, w):
            box = (x, y, x + w, y + h)
            if y < old.height and old.crop(box).getchannel('A').getbbox(): img.paste(old.crop(box), box)
            elif img.crop(box).getchannel('A').getbbox(): new += 1
    if new: save_sheet(img, path, force=True); print(f'drew {new} new frames beside the painted ones')
    return bool(new)

@contextlib.contextmanager
def undoing(folders):
    """a build that fails half way leaves every file in these folders as it was; one that works leaves alone each PNG that
    still looks the same (another Pillow packs the same picture into other bytes;
    the people's pages go with a layout stamped with their bytes: build_art.people_pages)"""
    files = lambda: {os.path.join(d, n) for top in folders for d, _, ns in os.walk(top) for n in ns}
    before = {p: open(p, 'rb').read() for p in files()}
    def put(p):
        with open(p, 'wb') as f: f.write(before[p])
    changed = lambda: [p for p in files() if p not in before or open(p, 'rb').read() != before[p]]
    try: yield changed
    except BaseException:
        for p in files() - set(before): os.remove(p)
        for p in before:
            if not os.path.exists(p) or open(p, 'rb').read() != before[p]: put(p)
        raise
    import io
    for p in changed():
        if p in before and p.endswith('.png') and 'person3-' not in p and looks(Image.open(p)) == looks(Image.open(io.BytesIO(before[p]))): put(p)

CHIPS, DIM = 3, 60   # DIM: a tone darker than this is an outline or a deep shade, unless most of the drawing is
def chips(pixels):
    """423: the colours that fly off a creature when it is struck: the CHIPS tones most of its drawing is in that are not
    much alike, most used first, its outline and darkest shade left out (they would be lost on a dark floor).
    pixels: every (r, g, b, a) drawn of it."""
    lum = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
    ls = sorted(lum(c) for c in pixels)
    third = len(ls) // 3
    floor, near = max(ls[third], min(DIM, ls[-third - 1])), {}
    for c in pixels:
        if lum(c) >= floor: near.setdefault(tuple(v // 24 for v in c[:3]), []).append(c[:3])
    tones = sorted((-len(cs), tuple(round(sum(v) / len(cs)) for v in zip(*cs))) for cs in near.values())   # alike ones as one, by how much is drawn in them
    out = [tones[0][1]]
    gap = lambda c: min(max(abs(u - v) for u, v in zip(c, o)) for o in out)
    while len(out) < min(CHIPS, len(tones)):
        out.append(max((t for t in tones if t[1] not in out), key=lambda t: (-t[0] * min(gap(t[1]), 64), t[1]))[1])
    return ['#%02x%02x%02x' % c for c in out]
