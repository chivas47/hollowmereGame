# Fits a big painting of a guardian to the game's strip, art/guardians/<kind>.png (art/README.md "Guardians"):
#   python3 tools/sprites/guardian_fit.py <kind> [--preview out.png] [--overwrite-painted]
# The painting and its recipe stand in art/guardians/source/ (<kind>.json). One picture holds six poses on magenta:
# standing, gathering, striking, the strike's other half, thrown open, and standing in its last stage. From those come the
# strip's eight frames, twice: a step is the standing pose with its legs moved (or, for one that hops, the poses its recipe
# names), the last stage's other poses are the first stage's with the wounds of its last body laid on, and what shines (amber, embers) goes on the light's own layer.
# Then `python3 tools/sprites/build_art.py`.
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ROOT, ArtError, run, save_sheet
from guardian_sheet import W, H, COLS, ROWS, FOOT, ART

SOURCE = f'{ART}/source'
ORDER = ['step', 'step', 'step', 'step', 'gather', 'strike', 'open', 'strike2']
NEAR = 2          # px the nearest foot stands below the middle of its feet
STILL = [[0, 0], [1, 0]]   # marks that move nothing
DIM = 0.7         # what shines, on the body under its light

def shines(rules):
    """Whether a colour is light, by any of the recipe's rules: at least and at most so much of each, and one more than another by so much."""
    rules = [(r['least'], r['most'], [('rgb'.index(a), 'rgb'.index(b), n) for a, b, n in r['over']]) for r in (rules if isinstance(rules, list) else [rules])]
    return lambda c: any(all(l <= v <= h for l, v, h in zip(lo, c, hi)) and all(c[a] - c[b] >= n for a, b, n in over) for lo, hi, over in rules)

# The backdrops: how much of one is in a colour, and that colour with so much taken out.
BACKDROPS = {
    'magenta': (lambda r, g, b: min(r, b) - g, lambda r, g, b, n: (r - n, g, b - n, 255)),
    'green': (lambda r, g, b: g - max(r, b), lambda r, g, b, n: (r, g - n, b, 255)),
}

def cut(img, backdrop):
    """Clears the backdrop, and takes its tinge off the edges it touched."""
    img = img.convert('RGBA'); p = img.load(); tinge_of, less = backdrop
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, _ = p[x, y]; tinge = tinge_of(r, g, b)
            if tinge > 62: p[x, y] = (0, 0, 0, 0)
            elif tinge > 34: p[x, y] = less(r, g, b, tinge // 2)
    return img

def unfringed(img, near, backdrop):
    """Takes what is left of the backdrop out of the outermost `near` px ('all': the whole of it): a painting saved as JPEG
    bleeds it that far in."""
    if not near: return img
    p = img.load(); tinge_of, less = backdrop
    inner = None if near == 'all' else img.getchannel('A').point(lambda v: 255 if v else 0).filter(ImageFilter.MinFilter(near * 2 + 1)).load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, on = p[x, y]; tinge = tinge_of(r, g, b)
            if on and not (inner and inner[x, y]) and tinge > 0: p[x, y] = less(r, g, b, tinge)
    return img

def whole(img, recipe, w, h):
    """Each cell's figure with `pad` px more on either side: what reaches over into the next cell stays with the figure it is
    part of, which is the cell that holds most of it."""
    pad, cols = recipe['pad'], recipe['grid'][0]; p = img.load()
    art = {name: Image.new('RGBA', (w + pad * 2, h), (0, 0, 0, 0)) for name in recipe['cells']}; names = {n: name for name, n in recipe['cells'].items()}
    for group in groups((x, y) for y in range(img.height) for x in range(img.width) if p[x, y][3]):
        held = {}
        for x, y in group: n = y // h * cols + x // w; held[n] = held.get(n, 0) + 1
        n = max(held, key=held.get); left, top = n % cols * w - pad, n // cols * h; out = art[names[n]]
        for x, y in group:
            if 0 <= x - left < out.width and 0 <= y - top < h: out.putpixel((x - left, y - top), p[x, y])
    return art

def cracked(img, cracks, a, b):
    """The picture with glowing cracks across it: lines given on the last stage's picture, moved so that its marks a come to b."""
    k = complex(b[1][0] - b[0][0], b[1][1] - b[0][1]) / complex(a[1][0] - a[0][0], a[1][1] - a[0][1])
    at = lambda q: (lambda z: (b[0][0] + z.real, b[0][1] + z.imag))(k * complex(q[0] - a[0][0], q[1] - a[0][1]))
    over = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(over)
    for colour, wide in ((cracks['edge'], cracks['rim']), (cracks['core'], 0)):
        for line in cracks['lines']:
            path = [at(q) for q in line]; n = len(path) - 1
            for i in range(n):   # each runs out to a point
                t = (cracks['wide'] * (1 - 0.75 * i / n)) + wide; d.line([path[i], path[i + 1]], fill=colour, width=max(1, round(t)))
    out = img.copy(); out.paste(over, (0, 0), Image.composite(img.getchannel('A'), Image.new('L', img.size, 0), over.getchannel('A')))
    return out

def cells(recipe):
    img = Image.open(f'{SOURCE}/{recipe["picture"]}'); cols, rows = recipe['grid']; w, h = img.width // cols, img.height // rows; back = BACKDROPS[recipe.get('backdrop', 'magenta')]
    if recipe.get('pad'): art = whole(unfringed(cut(img, back), recipe.get('fringe', 0), back), recipe, w, h)
    else: art = {name: unfringed(cut(img.crop(((n % cols) * w, n // cols * h, (n % cols) * w + w, n // cols * h + h)), back), recipe.get('fringe', 0), back) for name, n in recipe['cells'].items()}
    w += recipe.get('pad', 0) * 2
    for s in recipe.get('swaps', []):   # a part one pose has wrong, from a pose that has it right
        mask = Image.new('L', (w, h), 0); ImageDraw.Draw(mask).polygon([tuple(q) for q in s['cut']], fill=255)
        part = Image.composite(art[s['from']], Image.new('RGBA', (w, h), (0, 0, 0, 0)), mask); moved = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        moved.paste(part, tuple(t - m for t, m in zip(s['at'], s['middle']))); onto = art[s['to']]
        if 'clear' in s: gone = Image.new('L', (w, h), 0); ImageDraw.Draw(gone).polygon([tuple(q) for q in s['clear']], fill=255); onto = Image.composite(Image.new('RGBA', (w, h), (0, 0, 0, 0)), onto, gone)
        if s.get('under'): moved.alpha_composite(onto); art[s['to']] = moved   # behind the figure
        else: onto.alpha_composite(moved); art[s['to']] = onto
    for name, spots in recipe.get('stars', {}).get('at', {}).items():   # a painted star and its halo, taken out so that `small` can set a crisp one there
        p = art[name].load(); dark = tuple(int(recipe['stars']['behind'][i:i + 2], 16) for i in (1, 3, 5)) + (255,)
        for cx, cy, r, rim in spots:   # above the rim there is air behind it, under it the hollow it stands in
            for y in range(max(0, cy - r), min(h, cy + r + 1)):
                for x in range(max(0, cx - r), min(w, cx + r + 1)):
                    c = p[x, y]
                    if c[3] and math.hypot(x - cx, y - cy) <= r and c[1] > 110 and c[1] >= c[0] - 12: p[x, y] = dark if y > rim else (0, 0, 0, 0)
    return art

def groups(at):
    """The parts of a picture (its drawn places) that do not touch, the biggest first."""
    left, out = set(at), []
    while left:
        group, todo = [], [left.pop()]
        while todo:
            x, y = spot = todo.pop(); group.append(spot)
            for n in [(x + u, y + v) for u in (-1, 0, 1) for v in (-1, 0, 1)]:
                if n in left: left.remove(n); todo.append(n)
        out.append(group)
    return sorted(out, key=lambda g: (-len(g), min(g)))

def moved(img, place):
    """The picture with each of its loose parts moved: place(n, middle x, middle y) -> (dx, dy)."""
    p = img.load(); out = Image.new('RGBA', img.size, (0, 0, 0, 0)); q = out.load()
    for n, group in enumerate(groups((x, y) for y in range(img.height) for x in range(img.width) if p[x, y][3])):
        xs, ys = [x for x, _ in group], [y for _, y in group]; by = place(n, (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2)
        dx, dy = round(by[0]), round(by[1])
        for x, y in group:
            if 0 <= x + dx < img.width and 0 <= y + dy < img.height: q[x + dx, y + dy] = p[x, y]
    return out

def drifting(img, f, reach, still):
    """The fth frame of four of loose parts that hang in the air: each rises and sinks in its own time, all but the still one."""
    return moved(img, lambda n, x, y: (0, 0) if still(n, x, y) else (0, reach * math.sin(math.pi / 2 * (f + n))))

def layer(img, lit, inside=lambda x, y: True):
    """What shines in a picture, alone."""
    out = Image.new('RGBA', img.size, (0, 0, 0, 0)); p, q = img.load(), out.load()
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = p[x, y]
            if a and lit((r, g, b)) and inside(x, y): q[x, y] = (r, g, b, 255)
    return out

def step(img, legs, stride, n):
    """The nth frame of four of a step: each foot goes back along the ground, then is lifted forward, the far legs drawn
    first; the body rises between. A leg is what lies nearest the line from its hip to its foot (its lowest px)."""
    out = Image.new('RGBA', img.size, (0, 0, 0, 0)); p, q = img.load(), out.load(); up = stride['bob'] * (n % 2)
    along = lambda l, y: max(0, min(1, (y - l['hip'][1]) / (l['foot'][1] - l['hip'][1])))
    def owner(x, y):
        near = [(abs(x - (l['hip'][0] + (l['foot'][0] - l['hip'][0]) * along(l, y))), i) for i, l in enumerate(legs) if l['hip'][1] < y <= l['foot'][1] + 2]
        near = [(d, i) for d, i in near if d <= legs[i].get('near', d)]   # farther off it is no leg: a coat, a lantern, a spade
        return min(near)[1] if near else None
    own = {(x, y): owner(x, y) for y in range(img.height) for x in range(img.width) if p[x, y][3]}
    joint = lambda x, y: own[x, y] is None or along(legs[own[x, y]], y) < 0.4   # what must not come apart: the body, the tops of its legs
    for (x, y) in own:
        if joint(x, y) and y >= up: q[x, y - up] = p[x, y]
    for i in sorted(range(len(legs)), key=lambda i: legs[i]['foot'][1]):
        l = legs[i]; beat = (n + l['beat']) % 4; dx, dy = [1, 0, -1, 0][beat] * stride['reach'], stride['lift'] if beat == 3 else 0
        for y in range(max(0, l['hip'][1] - 30), img.height):
            for x in range(img.width):
                k = along(l, y); k = k * k * (3 - 2 * k); at = (round(x - dx * k), round(y + dy * k + up * (1 - k)))
                if own.get(at, None) == i: q[x, y] = p[at]
    return out

def breath(img, k):
    """The same pose let down to k of its height, its feet where they were."""
    x0, y0, x1, y1 = img.getbbox(); h = round((y1 - y0) * k)
    out = Image.new('RGBA', img.size, (0, 0, 0, 0)); out.paste(img.crop((x0, y0, x1, y1)).resize((x1 - x0, h), Image.NEAREST), (x0, y1 - h))
    return out

def leaning(img, reach):
    """The same pose swayed `reach` px to one side at its top, its feet where they were."""
    _, y0, _, y1 = img.getbbox(); out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    for y in range(y0, y1): out.paste(img.crop((0, y, img.width, y + 1)), (round(reach * (y1 - y) / (y1 - y0)), y))
    return out

def waving(img, reach, length, f):
    """The fth frame of four of a wave that runs down a long body, from its head to its tail, up from where it lies."""
    out = Image.new('RGBA', img.size, (0, 0, 0, 0))
    for x in range(img.width): out.paste(img.crop((x, 0, x + 1, img.height)), (x, round(reach * (math.sin(2 * math.pi * (x / length + f / 4)) - 1))))
    return out

def warmed(cold, hot):
    """How the last stage's picture colours what the first stage's has: a function that does it to any pose. The darkest of the
    one becomes the darkest of the other and so on up, by how much of each picture is as dark, first what is grey (stone, hide)
    and then what is warm, so the shading holds."""
    light = lambda c: (c[0] * 3 + c[1] * 6 + c[2]) // 10; grey = lambda c: c[0] - c[2] < 60
    drawn = lambda img: [c for _, row in ((y, [img.getpixel((x, y)) for x in range(img.width)]) for y in range(img.height)) for c in row if c[3]]
    after = sorted(drawn(hot), key=lambda c: (light(c), c)); was = drawn(cold); parts = [[c for c in was if grey(c)], [c for c in was if not grey(c)]]; tables, start = [], 0
    for part in parts:
        n = [0] * 256; done = 0; table = []
        for c in part: n[light(c)] += 1
        for i in range(256):
            at = int((start + done + n[i] / 2) / len(was) * len(after)); done += n[i]; near = after[max(0, min(at, len(after) - 1) - 300):at + 300]
            table.append(tuple(round(sum(c[k] for c in near) / len(near)) for k in range(3)))
        tables.append(table); start += len(part)
    def warm(img):
        out = img.copy(); p = out.load()
        for y in range(img.height):
            for x in range(img.width):
                c = p[x, y]
                if c[3]: p[x, y] = tables[0 if grey(c) else 1][light(c)] + (255,)
        return out
    return warm

def brought(part, a, b):
    """A part moved, turned and sized so that the marks a on its own picture come to b."""
    (ax, ay), (bx, by) = a; (cx, cy), (dx, dy) = b
    k = complex(bx - ax, by - ay) / complex(dx - cx, dy - cy)
    return part.transform(part.size, Image.AFFINE, (k.real, -k.imag, ax - k.real * cx + k.imag * cy, k.imag, k.real, ay - k.imag * cx - k.real * cy), Image.NEAREST)

def dressed(img, last, worn, name, lit):
    """A pose with a part of the last stage's picture (a bared head) in place of its own, moved to where the pose has it: `at`,
    how far, or `marks`, two points of it in each pose, when it turns as well. `within`: the most of it a pose shows.
    `shining`: only what shines in it (flames, and not the hem behind them)."""
    def patch(points, by=(0, 0)): m = Image.new('L', img.size, 0); ImageDraw.Draw(m).polygon([(x + by[0], y + by[1]) for x, y in points], fill=255); return m
    none = Image.new('RGBA', img.size, (0, 0, 0, 0)); out = img.copy(); part = Image.composite(layer(last, lit) if worn.get('shining') else last, none, patch(worn['cut']))
    if 'clear' in worn: out = Image.composite(none, out, patch(worn['clear'], worn['at'][name]))
    if 'marks' in worn: part = brought(part, worn['marks']['last'], worn['marks'][name])
    else: moved = none.copy(); moved.paste(part, tuple(worn['at'][name])); part = moved
    if name in worn.get('within', {}): part = Image.composite(part, none, patch(worn['within'][name]))
    out.alpha_composite(part)
    return out

def without(img, outlines, closed, colour):
    """The picture with what these outlines hold taken out (what it no longer carries), and the hand closed where that was."""
    gone = Image.new('L', img.size, 0); d = ImageDraw.Draw(gone)
    for o in outlines: d.polygon([tuple(q) for q in o], fill=255)
    out = Image.composite(Image.new('RGBA', img.size, (0, 0, 0, 0)), img, gone); d = ImageDraw.Draw(out)
    for o in closed: d.polygon([tuple(q) for q in o], fill=colour)
    return out

def recoloured(img, lit, colour):
    """The picture with what shines in it in another colour, as bright as it was."""
    out = img.copy(); p = out.load()
    for y in range(img.height):
        for x in range(img.width):
            c = p[x, y]
            if c[3] and lit(c[:3]): k = max(c[:3]) / 255; p[x, y] = tuple(round(v * k) for v in colour) + (255,)
    return out

def laid(wounds, a, b, onto):
    """The wounds moved, turned and sized so that the marks a on their own picture come to b on this one."""
    moved = brought(wounds, a, b)
    out, p, m = onto.copy(), onto.load(), moved.load(); q = out.load()
    for y in range(onto.height):
        for x in range(onto.width):
            if m[x, y][3] and p[x, y][3]: q[x, y] = m[x, y]
    return out

def shrink(img, size, box):
    """One game pixel from the picture's pixels under it: what is clear is left out, so no backdrop bleeds in."""
    a = img.getchannel('A'); w, h = box
    small = [c.resize(size, Image.BOX) for c in Image.composite(img, Image.new('RGBA', img.size, (0, 0, 0, 0)), a).split()]
    r, g, b, a = [c.load() for c in small]; out = {}
    for y in range(size[1]):
        for x in range(size[0]):
            if a[x, y] >= 118: out[x, y] = tuple(min(255, round(c[x, y] * 255 / a[x, y])) for c in (r, g, b))
    return out

def tidied(body, least):
    """Without the scraps: what holds together in fewer than `least` px (a blown leaf, the bits of a reed)."""
    return {at: body[at] for group in groups(body) if len(group) >= least for at in group}

BESIDE = ((1, 0), (-1, 0), (0, 1), (0, -1))
light = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

def evened(body, how, glow):
    """The body with an even edge: no hairs, no notches, no pinholes (gaps it closes round, up to `hole` px), so that its line runs clean. What glows
    keeps its own shape: it is small (a mushroom, a flame), and its notches are what it is known by.
    `fine`: only what is one px deep goes, so fingers, a crown's points and the tip of a staff stay."""
    body = dict(body); beside = lambda x, y: [body[x + u, y + v] for u, v in BESIDE if (x + u, y + v) in body]
    mean = lambda cs: tuple(round(sum(c[k] for c in cs) / len(cs)) for k in range(3))
    fine = how.get('fine')
    def bump(x, y):   # it stands on something broad, and is not the end of something thin
        on = [(x + u, y + v) for u, v in BESIDE if (x + u, y + v) in body]
        return not fine or not on or len(beside(*on[0])) >= 4
    def nick(x, y):   # a dent, and not the bottom of a gap between two fingers
        out = [(u, v) for u, v in BESIDE if (x + u, y + v) not in body]
        return not fine or not out or not all((x + out[0][0] + k * out[0][1], y + out[0][1] + k * out[0][0]) in body for k in (1, -1))
    for _ in range(1 if fine else 2):
        for at in [at for at in body if len(beside(*at)) <= 1 and at not in glow and bump(*at)]: del body[at]
        near = {(x + u, y + v) for x, y in body for u, v in BESIDE} - set(body)
        body.update({at: mean(beside(*at)) for at in near if len(beside(*at)) >= 3 and nick(*at) and not any((at[0] + u, at[1] + v) in glow for u, v in BESIDE)})
    air = {(x, y) for y in range(-1, H + 1) for x in range(-1, W + 1)} - set(body)
    while air:
        todo = [air.pop()]; gap = []
        while todo:
            x, y = todo.pop(); gap.append((x, y))
            for u, v in BESIDE:
                if (x + u, y + v) in air: air.remove((x + u, y + v)); todo.append((x + u, y + v))
        if len(gap) <= how.get('hole', 4):
            rim = mean([c for at in gap for c in beside(*at)]); body.update({at: rim for at in gap})
    return body

def lined(body, how, line):
    """(the body without the painting's own dark edge, its line): the line is one px, each part of it the dark of what it
    goes round (moss, bark, a cap) and not one black. The painting's edge would make it two or three px thick here and there."""
    edge = {(x, y) for x, y in body if any((x + u, y + v) not in body for u, v in BESIDE)}; out = dict(body)
    for x, y in edge:
        inner = [body[x + u, y + v] for u in (-1, 0, 1) for v in (-1, 0, 1) if (x + u, y + v) in body and (x + u, y + v) not in edge]
        if inner:
            c = sorted(inner, key=light)[len(inner) // 2]
            if light(body[x, y]) < light(c) * how.get('lift', 0.8): out[x, y] = c
    rim = {}
    for x, y in edge:
        for u, v in BESIDE:
            if (x + u, y + v) not in body: rim.setdefault((x + u, y + v), []).append(out[x, y])
    k = how.get('tint', 0.3)
    return out, {at: tuple(round(l + (sum(c[i] for c in cs) / len(cs) - l) * k) for i, l in enumerate(line[:3])) + (255,) for at, cs in rim.items()}

def fit(kind):
    with open(f'{SOURCE}/{kind}.json') as f: recipe = json.load(f)
    lit = shines(recipe['shine']); art = cells(recipe); poly = Image.new('1', art['last'].size, 0)
    for w in recipe.get('wounds', []): ImageDraw.Draw(poly).polygon([tuple(p) for p in w], fill=1)
    held = poly.load(); wounds = layer(art['last'], lit, lambda x, y: held[x, y]); marks = recipe.get('marks')
    frames = []; parts = recipe.get('pieces')
    ground = art['last'].getbbox()[3]; warm = warmed(art['stand'], art['last']) if 'heated' in recipe else None
    def scattered(how):   # the last stage, in loose parts about its heart: spread from it, or fallen to the ground
        (mx, my), (sx, sy), fall = parts['middle'], how.get('spread', (1, 1)), how.get('fall')
        def place(n, x, y):
            return (0, (ground - 24 - y) * (1 - fall)) if fall is not None else ((x - mx) * (sx - 1), (y - my) * (sy - 1))
        return moved(art['last'], place)
    def wearing(name):   # one part of the last stage's picture, or several
        img = art[name]
        for part in recipe['worn'] if isinstance(recipe['worn'], list) else [recipe['worn']]: img = dressed(img, art['last'], part, name, lit)
        return img
    for last in (False, True):
        base = 'last' if last else 'stand'
        for f, name in enumerate(ORDER):
            if name == 'step' and 'step' in recipe: name = recipe['step'][f]
            if name == 'drift': frames.append((base, drifting(art[base], f, recipe['drift'], lambda n, x, y: n == 0 and not last)))
            elif last and parts: frames.append((f'last {name}', scattered(parts[name])))
            elif name == 'stand': frames.append((base, art[base]))
            elif name == 'sway': frames.append((base, leaning(art[base], recipe['sway'] * [0, 1, 0, -1][f])))
            elif name == 'wave': frames.append((base, waving(art[base], *recipe['wave'], f)))
            elif last and name in recipe.get('heated', []): frames.append((name, warm(art[name])))
            elif last and 'heated' in recipe: frames.append((name, art[name]))
            elif last and 'worn' in recipe and name != 'step': frames.append((name, wearing(name)))
            elif name == 'breath': frames.append((base, breath(art[base], recipe['breath'])))
            elif name == 'step': frames.append((base, step(art[base], recipe['legs'][base], recipe['stride'], f)))
            elif last and 'wounds' in recipe: frames.append((name, laid(wounds, marks['last'], marks[name], art[name])))
            else: frames.append((name, art[name]))
    if 'bare' in recipe: frames = [(n, without(img, recipe['bare'].get(n, []), recipe.get('closed', {}).get(n, []), recipe.get('fist')) if i >= COLS else img) for i, (n, img) in enumerate(frames)]
    cracks = recipe.get('cracks', [])   # a list when parts of the body move apart (an arm, a chest), each with marks of its own
    for part in cracks if isinstance(cracks, list) else [cracks]:
        if isinstance(part['lines'], dict):   # drawn on each pose by itself, where a body changes shape (a gown): lines by pose
            frames = [(n, cracked(img, {**recipe.get('crack', {}), **part, 'lines': part['lines'][n]}, STILL, STILL) if i >= COLS and n in part['lines'] else img) for i, (n, img) in enumerate(frames)]; continue
        at = part.get('marks', marks); frames = [(n, cracked(img, {**recipe.get('crack', {}), **part}, at['last'], at[n]) if i >= COLS else img) for i, (n, img) in enumerate(frames)]
    if 'burns' in recipe: frames = [(n, recoloured(img, lit, [int(recipe['burns'][k:k + 2], 16) for k in (1, 3, 5)]) if i >= COLS else img) for i, (n, img) in enumerate(frames)]
    dull = recipe.get('dull', 1)   # thrown open, it goes dark
    frames = [(n, Image.merge('RGBA', [c.point(lambda v: round(v * dull)) for c in img.split()[:3]] + [img.getchannel('A')]) if n.endswith('open') and dull != 1 else img) for n, img in frames]
    boxes = {n: art[n].getbbox() for n in art}; boxes.update({n: boxes['last'] for n, _ in frames if n not in boxes})   # about one middle, on one ground
    scale = min(recipe['wide'] / max(b[2] - b[0] for b in boxes.values()), (FOOT + NEAR - 1) / max(b[3] - b[1] for b in boxes.values()))
    bodies, lights, small = [], [], []
    for name, img in frames:   # every pose at one scale, its middle over the frame's, its nearest foot on one line
        x0, _, x1, y1 = boxes[name]; w, h = round((W - 2) / scale), round((FOOT + NEAR) / scale)
        left, top = (recipe['middle'][name] * 2 - w if 'middle' in recipe else x0 + x1 - w) // 2, y1 - h
        up = recipe['stride']['bob'] * (len(small) % 2) if name in ('stand', 'last') and 'stride' in recipe else 0
        sunk = recipe['breath'] if recipe.get('step', ORDER)[len(small) % COLS % 4] == 'breath' and len(small) % COLS < 4 else 1
        f = len(small) % COLS; sway = recipe['sway'] * [0, 1, 0, -1][f] / (y1 - boxes[name][1]) if f < 4 and recipe.get('step', ORDER)[f] == 'sway' else 0
        spots = lambda item: item['at'].get(f'last {name}' if len(small) >= COLS else name, item['at'].get(name, []))   # 'last gather': only so in the last stage
        small.append([(item, name, round((x + sway * (y1 - y) - left) * scale), round((y1 - (y1 - y) * sunk - up - top) * scale)) for item in recipe.get('small', []) for x, y in spots(item)])
        view = Image.new('RGBA', (w, h), (0, 0, 0, 0)); view.paste(img, (-left, -top))
        soft = Image.merge('RGBA', (*view.convert('RGB').filter(ImageFilter.MedianFilter(recipe.get('soft', 5))).split(), view.getchannel('A')))
        size = (W - 2, FOOT + NEAR)
        glow = shrink(layer(view, lit), size, (w, h)); body = tidied(shrink(soft, size, (w, h)), recipe.get('specks', 0))
        if 'edge' in recipe: body = evened(body, recipe['edge'], glow)
        bodies.append(body); lights.append({k: c for k, c in glow.items() if k in body})
    # one palette for the whole strip, so that nothing flickers from frame to frame
    more, base = recipe.get('contrast', [0.18, 8]); n = COLS * 2; flat = Image.new('RGB', ((W - 2) * n, FOOT + NEAR)); p = flat.load()
    for i, body in enumerate(bodies):
        for (x, y), c in body.items():
            g = sum(c) / 3; up = (g - 80) * more + base; p[i * (W - 2) + x, y] = tuple(max(0, min(255, round((v - g) * 1.1 + g + up))) for v in c)   # light and dark further apart, the hue kept
    flat = flat.filter(ImageFilter.UnsharpMask(1, 45, 0)).quantize(recipe['colours'], method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB'); p = flat.load()
    line = tuple(int(recipe['line'][i:i + 2], 16) for i in (1, 3, 5)) + (255,)
    strip = Image.new('RGBA', (W * COLS, H * ROWS), (0, 0, 0, 0))
    for i in range(n):
        ox, oy = i % COLS * W + 1, i // COLS * 2 * H; up = recipe.get('float', {}).get(ORDER[i % COLS], 0); up = up[i % COLS] if isinstance(up, list) else up
        oy -= up   # one that hangs in the air
        inside = {(x, y): p[i * (W - 2) + x, y] for x, y in bodies[i]}; rim = {}
        if 'edge' in recipe: inside, rim = lined(inside, recipe['edge'], line)
        for (x, y), c in inside.items():
            if (x, y) in lights[i]:
                strip.putpixel((ox + x, oy + H + y), c + (255,)); c = tuple(round(v * DIM) for v in c)
            strip.putpixel((ox + x, oy + y), c + (255,))
        for x in range(-1, W - 1):
            for y in range(up, H):
                if (x, y) not in bodies[i] and any((x + u, y + v) in bodies[i] for u, v in BESIDE): strip.putpixel((ox + x, oy + y), rim.get((x, y), line))
        # what the shrinking loses, set back in game pixels
        for item, name, sx, sy in small[i]:
            how = lambda key: item[key].get(name) or item[key].get(name.split()[0]) or item[key]['any']   # 'last strike' as 'last', if it has no own
            for v, row in enumerate(how('pixels')):
                for u, ch in enumerate(row):
                    at = (ox + sx + u - how('middle')[0], oy + sy + v - how('middle')[1])
                    if ch == ' ' or not i // COLS * 2 * H <= at[1] < i // COLS * 2 * H + H: continue
                    c = tuple(int(item['colours'][ch][k:k + 2], 16) for k in (1, 3, 5)); lamp = item.get('shines')
                    strip.putpixel(at, (tuple(round(v * DIM) for v in c) if lamp else c) + (255,)); strip.putpixel((at[0], at[1] + H), c + (255,) if lamp else (0, 0, 0, 0))
    return strip

def preview(kinds, path, zoom=2):
    out = Image.new('RGBA', (W * COLS, H * 2 * len(kinds)), (59, 52, 48, 255))
    for i, k in enumerate(kinds):
        art = Image.open(f'{ART}/{k}.png').convert('RGBA')
        for r in range(ROWS): out.alpha_composite(art.crop((0, r * H, W * COLS, r * H + H)), (0, (i * 2 + r // 2) * H))
    out.resize((out.width * zoom, out.height * zoom), Image.NEAREST).save(path)

def main():
    args = sys.argv[1:]; path = None; os.chdir(ROOT)
    if '--preview' in args: i = args.index('--preview'); path = args[i + 1]; del args[i:i + 2]
    kinds = [a for a in args if not a.startswith('--')]
    for kind in kinds:
        if not os.path.exists(f'{SOURCE}/{kind}.json'): raise ArtError(f'{kind} has no recipe in {SOURCE}/')
        save_sheet(fit(kind), f'{ART}/{kind}.png')
    if path: preview(kinds, path)

if __name__ == '__main__': run(main)
