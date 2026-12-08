# Editable source art (art/README.md): palettes in GIMP .gpl files and frames in ordinary PNGs, shared by
# tools/sprites/person.py and tools/sprites/monsters.py.
#
# A palette line is "R G B<tab><letter> <name>": the letter is how the build scripts know the colour (person.py's
# letters; monsters.py's B b c x G g L W), the name is what an editor shows. Most editors (Aseprite, LibreSprite, GIMP,
# Krita, Pixelorama, Piskel through its import) load .gpl files.
import os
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
