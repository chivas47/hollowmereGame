# Builds assets/sprites/monsters.png and src/data/monsterSheet.js from the editable art in art/monsters/ (art/README.md):
#   python3 tools/sprites/monsters.py [assets/sprites/monsters.png] [preview.png]
#
# Each art/monsters/<shape>.png is one strip of 24x24 frames, as many as the drawing needs (242; the slimes' are four:
# resting, landing, taking off and mid-hop), painted with the key colours of art/monsters.gpl for the parts the game tints and
# any other colour for the rest, drawn as is:
#   B b c x  the body lit, mid, deep and deepest: tinted to the monster's colour (white while hurt)
#   G g      the glow: tinted to the kind's glow colour
#   L        the outline: a dark shade of the body, or the kind's rim colour (a lighter outline for a dark kind)
#   W        a see-through shine over the body
# Outlines are drawn, not worked out: draw them in L (or in an ink colour, which stays as drawn).
# Feet at (12, 24) for walkers; flyers are drawn at their rest height (code adds the bob). No shadows: code draws them.
# A new shape: add its PNG and give it a kind in src/data/sprites.js MONSTERS.kinds.
# The sheet: one band per shape and layer (body, glow if any, line, ink), shapes by name, as src/data/monsterSheet.js
# lists them. art/monsters-palette.png is redrawn from the palette on every build.
import colorsys, glob, hashlib, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ArtError, chips, read_frames, read_gpl, run, swatches

S = 24
MOST = 16   # 242: the most frames a shape may have (the sheet is as wide as the longest strip)
ART, GPL = 'art/monsters', 'art/monsters.gpl'
TONE = {'B': ('body', 255), 'b': ('body', 205), 'c': ('body', 160), 'x': ('body', 125), 'G': ('glow', 255), 'g': ('glow', 200)}
SHINE = (255, 255, 255, 130)
FULL_ART = 'art/monsters3'   # 186a: full-colour shapes, as the people (a shape here replaces its art/monsters/ strip)
FULL = sorted(os.path.basename(p)[:-4] for p in glob.glob(f'{FULL_ART}/*.png'))
def as_painted(shape):   # 360: fitted from a painting (monster_fit.py): drawn in its own colours, all but one the game colours itself (the slime)
    path = f'{FULL_ART}/source/{shape}.json'
    if not os.path.exists(path): return False
    with open(path) as f: return not json.load(f).get('tinted')
PAINTED = [s for s in FULL if as_painted(s)]
SHAPES = sorted({os.path.basename(p)[:-4] for p in glob.glob(f'{ART}/*.png')} | set(FULL))   # the game finds bands by name

_pal, _art, _warned = None, {}, set()
def other(kind, c):
    """A colour of its own, drawn as is; one a shade off a key colour is most likely a slip, so say so."""
    near = min(_pal, key=lambda k: max(abs(u - v) for u, v in zip(k, c)))
    if max(abs(u - v) for u, v in zip(near, c)) <= 24 and (kind, c[:3]) not in _warned:
        _warned.add((kind, c[:3]))
        print(f'warning: {ART}/{kind}.png has #{c[0]:02x}{c[1]:02x}{c[2]:02x}, close to key {_pal[near]} '
              f'(#{near[0]:02x}{near[1]:02x}{near[2]:02x}); it is drawn as is, not tinted')
    return c

def cells(kind, f):
    """{(x, y): key letter or rgba} for one frame of a shape."""
    global _pal
    if kind not in _art:
        _pal = _pal or read_gpl(GPL, set(TONE) | {'L', 'W'})
        rows = read_frames(f'{ART}/{kind}.png', S, S, _pal, other=lambda c: other(kind, c))
        if len(rows) != 1 or not 1 <= len(rows[0]) <= MOST: raise ArtError(f'{ART}/{kind}.png: not one strip of 1 to {MOST} frames of {S}x{S}')
        _art[kind] = rows[0]
    return _art[kind][f]

# 186a: a full-colour shape (art/monsters3/<shape>.png, a strip of 24 px frames, any colours) is split as the people are
# (tools/sprites/person_full.py): the body is every pixel near the shape's main hue, outline and shading included, stored
# as a grey by where its brightness falls in the body's range (the darkest 0, its most used tone 204, the brightest 255) and
# recoloured in the game by gradient map (render/ramp.js gradient), so the darkest tone becomes the colour's outline and
# every shade drawn survives. A glow is painted in violet to magenta (is_glow) and tinted to the kind's glow colour.
# The darkest body tone is the outline (186c), drawn in the kind's rim if it has one. Black, white and any other hue
# (eyes, a mouth, cheeks, a shine) are drawn as they are.
BODY = 0.75   # 282: the share of a creature's drawing, either side of its middle, that blows land on
def _hls(c):
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in c[:3]])
    return h * 360, l, s
def _hue_gap(a, b): return abs((a - b + 180) % 360 - 180)
_full = {}
def full_cells(kind):
    """[{(x, y): ('body', grey), ('ink', rgba) or, of a painted one, ('paint', rgba)} for each frame] of a full-colour shape."""
    if kind in _full: return _full[kind]
    im = Image.open(f'{FULL_ART}/{kind}.png').convert('RGBA')
    if im.height != S or im.width % S or not 1 <= im.width // S <= MOST: raise ArtError(f'{FULL_ART}/{kind}.png: not one strip of 1 to {MOST} frames of {S}x{S}')
    px = [{(x, y): im.getpixel((f * S + x, y)) for x in range(S) for y in range(S) if im.getpixel((f * S + x, y))[3]} for f in range(im.width // S)]
    if kind in PAINTED: _full[kind] = [{q: ('paint', c) for q, c in fr.items()} for fr in px]; return _full[kind]   # 360
    coloured = [_hls(c)[0] for fr in px for c in fr.values() if _hls(c)[2] > 0.25 and 0.1 < _hls(c)[1] < 0.9 and not is_glow(c)]
    if not coloured: raise ArtError(f'{FULL_ART}/{kind}.png: no coloured body')
    main = max(range(0, 360, 10), key=lambda h: sum(_hue_gap(h, c) <= 30 for c in coloured))   # the body's hue
    is_body = lambda c: not is_glow(c) and _hls(c)[2] > 0.25 and _hue_gap(_hls(c)[0], main) <= 45 and not (_hls(c)[1] > 0.93)
    ls = sorted(lum(c) for fr in px for c in fr.values() if is_body(c))
    lo, hi = ls[0], ls[-1]
    inner = [L for L in ls if L != lo] or ls   # 186c: not the outline (a thin bat's outline outnumbers each of its tones)
    mid = max(set(inner), key=inner.count)   # the tone most of the body is painted in is the monster's colour (a median can land on a shade)
    grey = lambda L: round(204 * (L - lo) / (mid - lo or 1)) if L <= mid else round(204 + 51 * (L - mid) / (hi - mid or 1))
    # 186b: the glow's greys from black, not from its darkest pixel: a glow's dim tone is a dimmer light, not an outline
    gs = sorted(lum(c) for fr in px for c in fr.values() if is_glow(c))
    if gs:
        gmid, ghi = max(set(gs), key=gs.count), gs[-1]
        glow = lambda L: min(204, round(204 * L / gmid)) if L <= gmid else round(204 + 51 * (L - gmid) / (ghi - gmid or 1))
    # 186c: the body's darkest tone is its outline, on the line band: the game draws it in the kind's rim (a dark kind's
    # lighter outline on the Hollow's floor) or else the outline tone of the body's own colour, as the body's grey 0 would be
    part = lambda c: (('glow', glow(lum(c))) if is_glow(c) else (('line', 255) if lum(c) == lo else ('body', grey(lum(c))))
                      if is_body(c) else ('ink', c))
    _full[kind] = [{q: part(c) for q, c in fr.items()} for fr in px]
    return _full[kind]

# 186b: the glow (a spark, a lit eye, a glob) is painted in violet to magenta, hue 280 to 320 degrees, a family no
# monster's own drawn colours use (cheeks are pink, near 350): tinted to the kind's glow colour, as the body is to its own.
def is_glow(c):
    h, l, s = _hls(c)
    return 280 <= h <= 320 and s > 0.35 and 0.1 < l < 0.9
def lum(c): return 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

def has_glow(kind):
    if kind in FULL: return any(L == 'glow' for fr in full_cells(kind) for L, _ in fr.values())   # 186b
    return any(ch in ('G', 'g') for f in range(count(kind)) for ch in cells(kind, f).values())
# 242: what the game needs to know of a drawing, measured from it so nobody has to write it down: how many frames, and
# the row its top is on (a body that leans, leans from there; systems/gait.js).
def count(kind):
    if kind in FULL: return len(full_cells(kind))
    cells(kind, 0); return len(_art[kind])
def top(kind): return min(y for f in range(count(kind)) for _, y in (full_cells(kind)[f] if kind in FULL else cells(kind, f)))
def body(kind):
    """[front, back]: px from its middle that hold three quarters of what is drawn of it on that side, standing or moving:
    where a blow lands on it. The guardians' rule (guardian_sheet.py), so a wing tip or a horn makes nothing easier to hit."""
    at = [0] * S
    for f in range(count(kind)):
        for x, _ in (full_cells(kind)[f] if kind in FULL else cells(kind, f)): at[x] += 1
    return [next(b for b in range(1, S // 2 + 1) if sum(side[:b]) >= sum(side) * BODY) for side in (at[S // 2:], at[:S // 2][::-1])]
def tall(kind):
    """[low, high]: px above its feet that the middle three quarters of what is drawn of it lie between, as body() across."""
    at = [0] * S
    for f in range(count(kind)):
        for _, y in (full_cells(kind)[f] if kind in FULL else cells(kind, f)): at[S - 1 - y] += 1
    out, all_ = (1 - BODY) / 2, sum(at)
    return [next(b for b in range(S) if sum(at[:b + 1]) > all_ * out), next(b for b in range(1, S + 1) if sum(at[:b]) >= all_ * (1 - out))]
def layers(): return [f'{k}.{L}' for k in SHAPES for L in (['paint'] if k in PAINTED else ['body'] + (['glow'] if has_glow(k) else []) + ['line', 'ink'])]

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def build(path, js='src/data/monsterSheet.js', preview=None, swatch='art/monsters-palette.png'):
    LAYERS = layers()
    F = max(count(k) for k in SHAPES)
    img = Image.new('RGBA', (S * F, S * len(LAYERS)), (0, 0, 0, 0))
    row = {L: i for i, L in enumerate(LAYERS)}
    def put(kind, layer, f, x, y, c):
        img.putpixel((f * S + x, row[f'{kind}.{layer}'] * S + y), c)
    for kind in SHAPES:
        if kind in FULL:   # 186a
            for f, fr in enumerate(full_cells(kind)):
                for (x, y), (L, v) in fr.items(): put(kind, L, f, x, y, (v, v, v, 255) if L in ('body', 'glow', 'line') else v)
            continue
        for f in range(count(kind)):
            for (x, y), ch in cells(kind, f).items():
                if ch == 'L': put(kind, 'line', f, x, y, (255, 255, 255, 255))
                elif ch == 'W': put(kind, 'body', f, x, y, (255, 255, 255, 255)); put(kind, 'ink', f, x, y, SHINE)
                elif ch in TONE:
                    L, v = TONE[ch]
                    put(kind, L, f, x, y, (v, v, v, 255))
                else: put(kind, 'ink', f, x, y, ch)
    img.save(path, optimize=True)
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/monsters.py (do not edit by hand): the bands of assets/sprites/monsters.png,\n')
        f.write('// one 24 px row each, "<shape>.<layer>" (data/sprites.js MONSTERS).\n')
        f.write('export const MONSTER_LAYERS = ' + json.dumps(LAYERS) + ';\n')
        f.write('// 186a: shapes drawn in full colour (art/monsters3/): their body band is recoloured by gradient map, as people are.\n')
        f.write('export const MONSTER_FULL = ' + json.dumps([k for k in FULL if k not in PAINTED]) + ';\n')
        f.write('// 360: shapes fitted from a painting (art/monsters3/source/): one band, drawn in its own colours.\n')
        f.write('export const MONSTER_PAINTED = ' + json.dumps(PAINTED) + ';\n')
        f.write('// 242: measured from each drawing: its frames, the row its top is on, and (282) where blows land on it: px from its middle to the front, and to the back; tall: px above its feet, from and to. 423: chips: the colours that fly off a painted one.\n')
        f.write('export const MONSTER_ART = ' + json.dumps({k: {'frames': count(k), 'top': top(k), 'body': body(k), 'tall': tall(k)} | ({'chips': chips([c for fr in full_cells(k) for _, c in fr.values()])} if k in PAINTED else {}) for k in SHAPES}) + ';\n')
        f.write('// 242: the sheet this layout goes with (its pixels, width and height), so a browser never pairs an old picture with it.\n')
        f.write('export const MONSTER_SHEET = ' + json.dumps([hashlib.sha1(img.tobytes()).hexdigest()[:8], img.width, img.height]) + ';\n')
    if swatch: swatches(GPL, swatch)
    print(len(LAYERS), 'bands,', img.width, 'x', img.height)
    if preview: make_preview(img, row, preview)

# The preview: each kind's frames on the Hollow's floor, tinted like the game (rim: the dark kinds' outline).
PREVIEW = {'slime': ('#7fcf6a', None, None), 'mossslime': ('#6a9a3a', None, None), 'mite': ('#6b4a2b', None, '#b08a62'),
           'crab': ('#8a7a6a', None, None), 'crabrock': ('#8a8580', None, None), 'beetle': ('#5a4a6a', None, '#9a88b0'),
           'mole': ('#6a5040', None, None), 'bat': ('#4a3b5a', None, '#8f7aa8'), 'boar': ('#7a5a3a', None, None),
           'skeleton': ('#e8e0d0', None, None), 'ram': ('#9a928a', '#6f6862', None), 'puff': ('#3d3833', None, '#8a8070'),
           'serpent': ('#5f8a4a', None, None), 'wisp': ('#cfe6f0', '#ffe08a', None), 'hound': ('#3a3550', '#8a6ad0', '#7a72a0'),
           'spitter': ('#5a4a6a', '#b07ae0', '#9a88b0'), 'shell': ('#7a8a6a', None, None),
           'wraith': ('#d9c39a', None, None), 'rex': ('#c8352f', None, None), 'sprite': ('#e9862a', '#ffd98a', None),
           'golem': ('#5a3a30', '#e9862a', '#a8786a'), 'lurker': ('#a8352a', None, None),
           'scuttler': ('#c9a36a', None, None), 'bull': ('#a5753f', None, None), 'dustdevil': ('#c9a36a', None, None),
           'ashswarm': ('#6a5a58', None, '#a89490'), 'sandspitter': ('#b08a5a', '#e9c46a', None),
           'cragspitter': ('#4a3a36', '#e9862a', '#9a827a'), 'shade': ('#5a5070', '#b07ae0', '#9a90b8'),
           'emberslime': ('#e07a3a', '#ffd98a', None), 'cragshell': ('#5a4a44', None, '#9a8a82'),
           'stormwing': ('#3a4a6a', '#9fd8f0', '#7a8ab0'), 'cinder': ('#5a2a22', '#e9862a', '#a8665a'),
           'magmaram': ('#4a3430', '#e9862a', '#94786e'),
           'bramble': ('#6a8a3a', None, None), 'moth': ('#e9d27a', '#fff3a0', None), 'gourd': ('#c86a2a', None, None),
           'gourdsleep': ('#e8862a', None, None), 'frostwisp': ('#bfe0f2', '#9fd8f0', None),
           'bristle': ('#6a4a32', None, None), 'wasp': ('#d9a83a', None, None), 'stump': ('#8a6a44', None, None),
           'stumpsleep': ('#7a5a3a', None, None), 'rattler': ('#ddd4bc', None, None), 'shambler': ('#7a9a6a', None, None),
           'haunt': ('#b8c8e0', '#8ae0d0', None)}
def make_preview(img, row, path):
    def band(L, f, col):
        b = img.crop((f * S, row[L] * S, f * S + S, row[L] * S + S))
        if col:
            c = hexc(col); p = b.load()
            for x in range(S):
                for y in range(S):
                    r_, g_, b_, a = p[x, y]
                    if a: p[x, y] = (r_ * c[0] // 255, g_ * c[1] // 255, b_ * c[2] // 255, a)
        return b
    kinds = list(PREVIEW)
    F = max(count(k) for k in kinds)
    out = Image.new('RGBA', ((S * F + 4) * 2, S * ((len(kinds) + 1) // 2)), (59, 52, 48, 255))
    for k, kind in enumerate(kinds):
        col, glow, rim = PREVIEW[kind]
        line = rim or '#' + ''.join('%02x' % (v * 95 // 255) for v in hexc(col))
        if kind in FULL:   # 186a: as drawn (the game recolours it by gradient map)
            art = Image.open(f'{FULL_ART}/{kind}.png').convert('RGBA')
            out.alpha_composite(art, ((k % 2) * (S * F + 4), (k // 2) * S)); continue
        for f in range(count(kind)):
            fr = Image.new('RGBA', (S, S))
            fr.alpha_composite(band(f'{kind}.body', f, col))
            if f'{kind}.glow' in row: fr.alpha_composite(band(f'{kind}.glow', f, glow))
            fr.alpha_composite(band(f'{kind}.line', f, line))
            fr.alpha_composite(band(f'{kind}.ink', f, None))
            out.alpha_composite(fr, ((k % 2) * (S * F + 4) + f * S, (k // 2) * S))
    out.resize((out.width * 4, out.height * 4), Image.NEAREST).save(path)

if __name__ == '__main__':
    if '--layers' in sys.argv: print(layers()); sys.exit()
    run(lambda: build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/monsters.png', 'src/data/monsterSheet.js',
          sys.argv[2] if len(sys.argv) > 2 else None))
