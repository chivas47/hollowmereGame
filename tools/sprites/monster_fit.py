# Fits a big painting of a creature to the game's strip, art/monsters3/<shape>.png (art/README.md "From a big painting"):
#   python3 tools/sprites/monster_fit.py <shape> <picture>    a new painting: keeps it, writes its recipe, fits it
#   python3 tools/sprites/monster_fit.py <shape> ...          fits again from art/monsters3/source/, after a change to a recipe
#   ... --sheet out.png                                       the strip before and after, on a cave floor, to look at
# The painting holds four poses in a grid of 2 x 2 on plain magenta or green (one pose for a sleeping disguise), facing
# right. The guardians' fitter (guardian_fit.py) shrinks a painting to 96 px by averaging; at 24 px that is mush, so here
# each game pixel takes the one colour most of it is painted in, the poses are laid over each other so that the body holds
# still while the legs or wings move, and the outline is drawn again, one pixel thick.
# Then `python3 tools/sprites/build_art.py`.
import json, math, os, re, shutil, sys
from PIL import Image, ImageChops, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ROOT, ArtError, run, save_sheet
from guardian_fit import BACKDROPS, BESIDE, cut, groups, light, unfringed

S = 24
ART = 'art/monsters3'; SOURCE = f'{ART}/source'
TINTED = {'slime'}       # the game gives these a colour by floor, so they stay greys it can recolour (monsters.py full_cells)
FLOOR = (59, 52, 48)     # the Hollow's floor
DEEP = 40                # how light a dark outline may be: darker than the floor, even round bone
PLACES = ['top left', 'top right', 'bottom left', 'bottom right']
hexed = lambda c: '#%02x%02x%02x' % tuple(c[:3])
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
mean = lambda cs: tuple(round(sum(c[k] for c in cs) / len(cs)) for k in range(3))
def say(shape, what): print(f'{shape}: {what}')

def drawn(shape):
    """The strip's frames, and of each the box of its body (its biggest part: no sparks or crumbs)."""
    im = Image.open(f'{ART}/{shape}.png').convert('RGBA'); frames = [im.crop((x, 0, x + S, S)) for x in range(0, im.width, S)]; boxes = []
    for f in frames:
        body = groups((x, y) for x in range(S) for y in range(S) if f.getpixel((x, y))[3])[0]; xs, ys = zip(*body)
        boxes.append((min(xs), min(ys), max(xs) + 1, max(ys) + 1))
    return frames, boxes

def rim_of(shape):
    """The outline the game gives this shape's creature (src/data/sprites.js MONSTERS.kinds rim: the dark ones' lighter line), or None."""
    with open('src/data/sprites.js') as f: kinds = f.read().split('export const MONSTERS = {')[1].split('\n};')[0]
    for kind, entry in re.findall(r"(\w+): \{ (code: [^{}]*)\}", kinds):
        own = re.search(r"shape: '(\w+)'", entry); rim = re.search(r"rim: '(#\w{6})'", entry)
        if (own.group(1) if own else kind) == shape: return rim and rim.group(1)

def begin(shape, picture):
    """Keeps a new painting, with a recipe if it has none: as big as the creature is now, on the ground or in the air as it is."""
    if not os.path.exists(f'{ART}/{shape}.png'): raise ArtError(f'no creature is called {shape}. There are: ' + ', '.join(sorted(f[:-4] for f in os.listdir(ART) if f.endswith('.png'))))
    end = os.path.splitext(picture)[1].lower()
    try: img = Image.open(picture); img.load(); img = img.convert('RGB')
    except OSError: raise ArtError(f'{picture} is not a picture that can be read')
    r, g, b = mean([img.getpixel((x, y)) for x in (3, img.width - 4) for y in (3, img.height - 4)])
    back = next((k for k, (tinge, _) in BACKDROPS.items() if tinge(r, g, b) > 120), None)
    if not back: raise ArtError(f'{picture}: the corners are {hexed((r, g, b))}, not plain magenta or green')
    path = f'{SOURCE}/{shape}.json'; new = not os.path.exists(path)
    if new:
        _, boxes = drawn(shape)
        recipe = {'grid': [1, 1] if shape.endswith(('sleep', 'crabrock')) else [2, 2],
                  'big': round(sum(math.sqrt((c - a) * (d - b)) for a, b, c, d in boxes) / len(boxes), 1), 'foot': max(b[3] for b in boxes), 'colours': 20}
        if shape in TINTED: recipe['tinted'] = True
        elif rim_of(shape): recipe['line'] = rim_of(shape)
    else:
        with open(path) as f: recipe = json.load(f)
    os.makedirs(SOURCE, exist_ok=True); kept = f'{SOURCE}/{shape}{end}'
    old = recipe.get('picture')
    if 'small' in recipe and old and os.path.exists(f'{SOURCE}/{old}'):   # places on the painting before it: on another they are anywhere
        with open(f'{SOURCE}/{old}', 'rb') as a, open(picture, 'rb') as b: same = a.read() == b.read()
        if not same: del recipe['small']; say(shape, 'another painting, so the "small" details of the one before are out of its recipe: place them again on this one')
    if os.path.abspath(picture) != os.path.abspath(kept): shutil.copyfile(picture, kept)
    if old and old != f'{shape}{end}' and os.path.exists(f'{SOURCE}/{old}'): os.remove(f'{SOURCE}/{old}')
    recipe = {**recipe, 'picture': f'{shape}{end}', 'backdrop': back}
    with open(path, 'w') as f: json.dump({k: recipe[k] for k in sorted(recipe, key=lambda k: (k != 'picture', k))}, f, indent=1); f.write('\n')
    return new

def spots(shape, item, i):
    """Where a small detail stands in pose i: [[x, y], ...], px of the painting."""
    if i >= len(item['at']): raise ArtError(f'{shape}: a "small" detail says where it stands in {len(item["at"])} poses, and there are more ([] for one without it)')
    return item['at'][i]

def within(shape, spot, box, n):
    for x, y in spot:
        if not (box[0] <= x < box[2] and box[1] <= y < box[3]): raise ArtError(f'{shape}: a "small" detail at {x}, {y} is not on the pose {PLACES[n]}')

def wiped(q, spot, wide, x0, y0, size, loose, fill):
    """Takes a detail too fine to shrink out of the painting, so that none of it is left under the one drawn in game px: the
    box round it (wide: [across, down]) takes the colour fill, or else the one most of its border has, or nothing at all when it is loose (a leg, a feeler: what hangs off the body)."""
    for x, y in spot:
        a, b = round(x - x0 - wide[0] / 2), round(y - y0 - wide[1] / 2); c, d = a + wide[0], b + wide[1]; on = lambda u, v: 0 <= u < size[0] and 0 <= v < size[1] and q[u, v][3]
        border = [] if loose or fill else [q[u, v] for u in range(a - 2, c + 2) for v in range(b - 2, d + 2) if not (a <= u < c and b <= v < d) and on(u, v)]
        ink = rgb(fill) + (255,) if fill else max(set(border), key=border.count) if border else (0, 0, 0, 0)
        for u in range(a, c):
            for v in range(b, d):
                if on(u, v): q[u, v] = ink

def detailed(frame, items, line):
    """The details drawn in game px, each with its middle on its spot, on the body only unless it is loose. "line" is the outline's colour."""
    for item, x, y in items:
        rows = item['pixels']; x0, y0 = math.floor(x - len(rows[0]) / 2 + 0.5), math.floor(y - len(rows) / 2 + 0.5)
        for v, row in enumerate(rows):
            for u, ch in enumerate(row):
                if ch in item['colours'] and ((x0 + u, y0 + v) in frame or item.get('loose') and 0 <= x0 + u < S and 0 <= y0 + v < S): frame[x0 + u, y0 + v] = line if item['colours'][ch] == 'line' else rgb(item['colours'][ch])
    return frame

def poses(shape, recipe):
    """The figures of the painting, cut out, in the order they are played."""
    img = Image.open(f'{SOURCE}/{recipe["picture"]}').convert('RGB'); back = BACKDROPS[recipe['backdrop']]; cols, rows = recipe['grid']
    most = 1400
    if img.width > most: img = img.resize((most, round(img.height * most / img.width)), Image.LANCZOS)
    img = unfringed(cut(img, back), 3, back); p = img.load(); w, h = img.width / cols, img.height / rows
    edge = [(x, y) for x in range(img.width) for y in (1, img.height - 2)] + [(x, y) for y in range(img.height) for x in (1, img.width - 2)]
    if sum(p[q][3] > 0 for q in edge) > len(edge) * 0.4: raise ArtError(f'{shape}: the backdrop is not one flat {recipe["backdrop"]}')
    parts = {}
    for group in groups((x, y) for y in range(img.height) for x in range(img.width) if p[x, y][3]):
        if len(group) < 30: continue   # the grain of a JPEG
        held = {}
        for x, y in group: n = min(rows - 1, int(y / h)) * cols + min(cols - 1, int(x / w)); held[n] = held.get(n, 0) + 1
        n = max(held, key=held.get)
        if any(v > len(group) * 0.25 for k, v in held.items() if k != n) and len(group) > w * h * 0.05: raise ArtError(f'{shape}: two poses touch ({" and ".join(PLACES[k] for k in sorted(held, key=held.get)[-2:])}), so they cannot be told apart')
        parts.setdefault(n, []).append(group)
    out = []
    for n in recipe.get('cells', range(cols * rows)):
        if n not in parts: raise ArtError(f'{shape}: nothing is painted {PLACES[n]}')
        near = {(x // 8 + u, y // 8 + v) for x, y in parts[n][0] for u in (-1, 0, 1) for v in (-1, 0, 1)}   # a claw's tip a hair away from the rest is part of it; a spark is not
        on = [q for g in parts[n] if g is parts[n][0] or any((x // 8, y // 8) in near for x, y in g) for q in g]
        xs, ys = zip(*on); x0, y0, x1, y1 = min(xs), min(ys), max(xs) + 1, max(ys) + 1
        if x0 < 2 or y0 < 2 or x1 > img.width - 2 or y1 > img.height - 2: say(shape, f'the pose {PLACES[n]} runs off the picture: part of it is missing')
        fig = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0)); q = fig.load(); i = len(out)
        for x, y in on: q[x - x0, y - y0] = p[x, y]
        for item in recipe.get('small', []):
            spot = spots(shape, item, i); within(shape, spot, (x0, y0, x1, y1), n); wiped(q, spot, item['clear'], x0, y0, fig.size, item.get('loose'), item.get('fill'))
        if recipe.get('trim'): u0, _, u1, _ = fig.getbbox(); fig = fig.crop((u0, 0, u1, fig.height)); x0, x1 = x0 + u0, x0 + u1   # a long tail taken out leaves the body its room
        if len(out) in recipe.get('flip', []): fig = fig.transpose(Image.FLIP_LEFT_RIGHT)
        k = recipe.get('sizes', [1] * 4)[len(out)]
        if k != 1: fig = fig.resize((round(fig.width * k), round(fig.height * k)), Image.NEAREST)
        fig.info['at'] = lambda x, y, x0=x0, w=x1 - x0, y0=y0, k=k, turned=i in recipe.get('flip', []): ((w - (x - x0) if turned else x - x0) * k, (y - y0) * k)   # a spot of the painting, on the figure
        out.append(fig)
    area = [sum(f.getchannel('A').histogram()[1:]) for f in out]
    for i, a in enumerate(area):
        off = math.sqrt(a / sorted(area)[len(area) // 2])
        if abs(off - 1) > 0.12: say(shape, f'pose {i + 1} is painted {abs(off - 1):.0%} {"bigger" if off > 1 else "smaller"} than the others; "sizes" in its recipe evens them')
    return out

def flattened(figs, colours):
    """Every figure in the same few colours, so that nothing flickers from frame to frame: (each one's colours by number, the colours)."""
    every = []
    for f in figs: raw = f.tobytes(); every += [tuple(raw[i:i + 3]) for i in range(0, len(raw), 4) if raw[i + 3]]
    side = math.ceil(math.sqrt(len(every))); pool = Image.new('RGB', (side, side)); pool.putdata(every + [every[0]] * (side * side - len(every)))
    many = pool.quantize(96, method=Image.MEDIANCUT, kmeans=1); had = many.getpalette(); left = [[n, had[i * 3:i * 3 + 3]] for n, i in many.getcolors()]
    while len(left) > colours:   # the two nearest become one, common ones first: a pink snout is not lost in a brown hide, nor the hide's light turned pink
        _, i, j = min((sum((a - b) ** 2 for a, b in zip(left[i][1], left[j][1])) * math.sqrt(left[i][0] * left[j][0] / (left[i][0] + left[j][0])), i, j) for i in range(len(left)) for j in range(i))
        (n, c), (m, d) = left[i], left[j]; left[j] = [n + m, [(a * n + b * m) / (n + m) for a, b in zip(c, d)]]; del left[i]
    table = [tuple(round(v) for v in c) for _, c in left]; pal = Image.new('P', (1, 1)); pal.putpalette([v for c in table + [table[0]] * (256 - len(table)) for v in c])
    return [f.convert('RGB').quantize(palette=pal, dither=Image.NONE) for f in figs], table

def voted(num, clear, left, top, size, weight):
    """{(x, y): colour's number} for each game pixel at least half painted: the colour most of it is in. left, top: the
    painting's px at the frame's corner; size: its px to one game pixel. And how sure the votes were."""
    out, sure = {}, 0; n, a = num.load(), clear.load()
    for y in range(S):
        ys = range(max(0, round(top + y * size)), min(num.height, round(top + (y + 1) * size)))
        for x in range(S):
            xs = range(max(0, round(left + x * size)), min(num.width, round(left + (x + 1) * size))); votes = {}
            for v in ys:
                for u in xs:
                    if a[u, v]: votes[n[u, v]] = votes.get(n[u, v], 0) + 1
            got = sum(votes.values())
            if got < size * size * 0.5: sure += (size * size - got) ** 2; continue
            out[x, y] = max(votes, key=lambda c: votes[c] * weight[c]); sure += votes[out[x, y]] ** 2
    return out, sure

def laid_over(figs, size, air):
    """How far each pose stands from the first one's corner (px of the painting): where their pictures agree the most. One on
    the ground keeps its lowest px on it."""
    k = size / 2; thumb = lambda f: f.resize((max(1, round(f.width / k)), max(1, round(f.height / k))), Image.BOX); W = S * 4
    def on(f, x, y):
        out = Image.new('RGB', (W, W), (128, 0, 128)); t = thumb(f); out.paste(t.convert('RGB'), (x, y), t.getchannel('A').point(lambda v: 255 if v > 127 else 0)); return out
    first = figs[0]; x0 = y0 = S; ref = on(first, x0, y0); out = [(0, 0)]
    for f in figs[1:]:
        mid = round((first.width - f.width) / 2 / k); low = round((first.height - f.height) / k); best = None
        for dx in range(mid - 10, mid + 11):
            for dy in (range(low - 14, low + 15) if air else [low]):
                h = ImageChops.difference(ref, on(f, x0 + dx, y0 + dy)).convert('L').histogram(); far = sum(i * n for i, n in enumerate(h)) + (abs(dx - mid) + abs(dy - low)) * 4
                if best is None or far < best[0]: best = (far, dx, dy)
        out.append((best[1] * k, best[2] * k if air else first.height - f.height))
    return out

def filled(body):
    """The body without pinholes: a gap of one px, closed in on every side."""
    gaps = {(x + u, y + v) for x, y in body for u, v in BESIDE} - set(body); beside = lambda x, y: [body[x + u, y + v] for u, v in BESIDE if (x + u, y + v) in body]
    return {**body, **{q: sorted(beside(*q), key=light)[1] for q in gaps if len(beside(*q)) == 4}}

def outlined(body, line, rim, closed=False):
    """One line round it, a pixel thick, in the dark of what it goes round, or in the one colour rim. A bright part that
    reaches the edge (a tusk, a horn, a flame) keeps its own colour, and so does what is too thin to have an inside.
    closed: the line goes all the way round, over a light rim painted just inside it too."""
    edge = {(x, y) for x, y in body if any((x + u, y + v) not in body for u, v in BESIDE)}; out = dict(body)
    for x, y in edge:
        inner = [body[x + u, y + v] for u in (-1, 0, 1) for v in (-1, 0, 1) if (x + u, y + v) in body and (x + u, y + v) not in edge]; c = body[x, y]
        if not inner:
            if light(c) < 45 and rim: out[x, y] = rim
            continue
        near = sorted(inner, key=light)[len(inner) // 2]
        if not closed and light(c) > light(near) + 28 and sum(abs(a - b) for a, b in zip(c, near)) > 110: continue
        out[x, y] = rim or tuple(round(v * min(line, DEEP / max(1, light(near)))) for v in near)
    return out

def recolourable(frames):
    """For a creature the game gives its colour: one darkest tone, its outline, and no other so dark but plain black (its eyes)."""
    out = []; main = mean([c for f in frames for c in f.values() if light(c) > 60 and max(c) - min(c) > 40]); line = tuple(round(v * 0.3) for v in main)
    for f in frames:
        g = {}
        for (x, y), c in f.items():
            on_edge = any((x + u, y + v) not in f for u, v in BESIDE)
            if light(c) < light(line) + 22: c = line if on_edge else (24, 22, 20)
            elif max(c) - min(c) < 30 and light(c) > 170: c = (255, 255, 255)
            g[x, y] = c
        out.append(g)
    return out

def fit(shape):
    with open(f'{SOURCE}/{shape}.json') as f: recipe = json.load(f)
    figs = poses(shape, recipe); foot = recipe['foot']; air = foot < S
    size = sum(math.sqrt(f.width * f.height) for f in figs) / len(figs) / recipe['big']; size = max(size, max(f.height for f in figs) / foot)
    size = max(size, max(f.width for f in figs) / S)   # as big as the recipe says, or as the frame holds
    at = laid_over(figs, size, air); left = (figs[0].info['at'](recipe['middle'], 0)[0] if 'middle' in recipe else figs[0].width / 2) - S * size / 2; top = figs[0].height - foot * size   # the first pose over the middle, or its body where a feeler or a tail hangs out to one side
    inside = lambda at, long, corner: max(corner, min(at, corner + S * size - long))
    at = [(inside(x, f.width, left), inside(y, f.height, top)) for (x, y), f in zip(at, figs)]   # and none of them over the edge
    nums, table = flattened(figs, recipe['colours']); clear = [f.getchannel('A') for f in figs]; used = [0] * 256
    for n, a in zip(nums, clear):
        for i, v in zip(n.tobytes(), a.tobytes()):
            if v: used[i] += 1
    weight = [(sum(used) / u) ** recipe.get('rare', 0.2) if u else 0 for u in used]   # an eye or a tooth is small and matters more than its size
    frames, small = [], []; still = [[0, 0]] * len(figs)
    for (x, y), n, a, fig, i in zip(at, nums, clear, figs, range(S)):   # nudged by less than a game pixel to where the painting's own pixels fall on the game's
        nudges = [(u * size / 5, v * size / 5) for u in (-2, -1, 0, 1, 2) for v in ((-2, -1, 0, 1, 2) if air else (0,))]
        (votes, _), u, v = max(((voted(n, a, left - x + u, top - y + v, size, weight), u, v) for u, v in nudges), key=lambda r: r[0][1])
        small.append([(item, (fx - (left - x + u)) / size + item.get('by', still)[i][0], (fy - (top - y + v)) / size + item.get('by', still)[i][1]) for item in recipe.get('small', []) for fx, fy in (fig.info['at'](*q) for q in spots(shape, item, i))])
        body = {q: table[c] for q, c in votes.items()}; frames.append(filled({q: body[q] for q in groups(body)[0]}))
    if not recipe.get('tinted'):
        rim = rgb(recipe['line']) if 'line' in recipe else None
        frames = [outlined(f, 0.36, rim, recipe.get('closed')) for f in frames]
    else: frames = recolourable([outlined(f, 0.3, None, True) for f in frames])
    dark = rgb(recipe['line']) if 'line' in recipe else min((c for f in frames for q, c in f.items() if any((q[0] + u, q[1] + v) not in f for u, v in BESIDE)), key=light)
    frames = [detailed(f, items, dark) for f, items in zip(frames, small)]
    strip = Image.new('RGBA', (S * len(frames), S), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        for (x, y), c in f.items(): strip.putpixel((i * S + x, y), tuple(c[:3]) + (255,))
    return strip

def compared(rows, path, zoom=8):
    """Each strip before and after, on a cave floor."""
    out = Image.new('RGBA', (S * 4 * 2 + 8, (S + 4) * len(rows)), FLOOR + (255,)); d = ImageDraw.Draw(out)
    for i, pair in enumerate(rows):
        for j, img in enumerate(pair): out.alpha_composite(img.crop((0, 0, min(img.width, S * 4), S)), (j * (S * 4 + 8), i * (S + 4) + 2))
    out.resize((out.width * zoom, out.height * zoom), Image.NEAREST).save(path)

def main():
    args = sys.argv[1:]; sheet = None; here = os.getcwd()
    if '--sheet' in args: i = args.index('--sheet'); sheet = os.path.join(here, args[i + 1]); del args[i:i + 2]
    if not args: raise ArtError('which creature? python3 tools/sprites/monster_fit.py <shape> <picture>')
    pictures = [os.path.join(here, a) for a in args if '.' in a]; shapes = [a for a in args if '.' not in a]; os.chdir(ROOT); rows = []
    if pictures and (len(pictures) > 1 or len(shapes) != 1): raise ArtError('one creature and its one picture at a time')
    for shape in shapes:
        kept = {p: open(p, 'rb').read() for e in ('json', 'png', 'jpg', 'jpeg', 'webp') if os.path.exists(p := f'{SOURCE}/{shape}.{e}')}
        try:
            new = begin(shape, pictures[0]) if pictures else False
            if not os.path.exists(f'{SOURCE}/{shape}.json'): raise ArtError(f'{shape} has no painting in {SOURCE}/: give its picture too')
            was = Image.open(f'{ART}/{shape}.png').convert('RGBA'); now = fit(shape)
        except BaseException:   # a painting that cannot be used leaves the one before it as it was
            for e in ('json', 'png', 'jpg', 'jpeg', 'webp'):
                p = f'{SOURCE}/{shape}.{e}'
                if p in kept: open(p, 'wb').write(kept[p])
                elif os.path.exists(p): os.remove(p)
            raise
        save_sheet(now, f'{ART}/{shape}.png', force=new); rows.append((was, now))
    if sheet: compared(rows, sheet)

if __name__ == '__main__': run(main)
