# 182d: the hair styles and beards of the 32 x 40 chibi sheet (art/person3), worked out from the head's own shape in
# art/person3/body.png and shaded the pilot's way (tools/sprites/pilot_farmer.py): a lit tone at the top left, the colour,
# a shade on the right and lower edges, deep ends, and a texture by kind (locks, strands, waves, curls, coils, ropes,
# plaits). The pilot's short hair is kept as drawn (person3_from_pilot.py); every other style is written here:
#   python3 tools/sprites/person3_hair.py
# Then edit the PNGs by hand; rerunning this overwrites the styles it lists.
#
# Facing you a fringe stops at row 20 over columns 10-21, so the brows (rows 21-22) and eyes (23-24) always show; side
# hair may run down columns 8-9 and 22-23 and further out. From the side the face is columns 14 and up.
import math, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from artsrc import read_frames, read_gpl
W, H = 32, 40
VIEWS = ('down', 'up', 'right')
LETTERS = set('SszFfPpqCckHhjBbAanNmXxVvwLlgIiTtorEGYOWUDMKJZQe1234567890d')

def pal():
    out = {}
    for line in open(os.path.join(ROOT, 'art', 'person.gpl')):
        p = line.split()
        if len(p) >= 4 and p[0].isdigit(): out[p[3]] = (int(p[0]), int(p[1]), int(p[2]), 255)
    return out

P = pal()
_rgb = {v[:3]: k for k, v in P.items()}
BODY = read_frames(os.path.join(ROOT, 'art', 'person3', 'body.png'), W, H, _rgb)
SKULL = {v: {q for q in BODY[i][0] if q[1] <= 28} for i, v in enumerate(VIEWS)}

def disc(px, r):
    if r <= 0: return set(px)
    out = set()
    for (x, y) in px:
        for dx in range(-r, r + 1):
            for dy in range(-r, r + 1):
                if dx * dx + dy * dy <= r * r + r: out.add((x + dx, y + dy))
    return out

def rows_of(px):
    out = {}
    for x, y in px: lo, hi = out.get(y, (99, -1)); out[y] = (min(lo, x), max(hi, x))
    return out

FACE = range(10, 22)   # facing you, the face's columns

def edge(kind, x, y0, view):
    """The fringe's lowest row at column x (facing you, or from the side over the face)."""
    if kind == 'straight': return y0
    if kind == 'locks': return y0 - (x % 3 == 1)
    if kind == 'parted':
        c = 15.5 if view == 'down' else 22
        return y0 - max(0, 3 - int(abs(x - c)))
    if kind == 'swept': return min(20, y0 + (x - 10) // 3) if view == 'down' else min(20, y0 + (x - 14) // 3)
    if kind == 'back': return y0 - (1 if view == 'down' and x in (15, 16) else 0)
    return y0

def cap(view, vol, fringe, fringe_y, side_y, back_y, width=0):
    """The hair round the head: the skull grown by vol, cut at the fringe over the face and at side_y beside it (back_y
    from behind); hair longer than the head falls straight down at its sides (or across the back) to that row."""
    sk = SKULL[view]
    grown = disc(sk, vol)
    R = rows_of(sk)
    lo28, hi28 = R[max(y for y in R if y <= 26)]
    out = set()
    for (x, y) in grown:
        if not (0 <= x < W and 0 <= y < H): continue
        if view == 'down':
            if 10 <= x <= 21 and y > edge(fringe, x, fringe_y, view): continue
            if y > side_y: continue
        elif view == 'up':
            if y > back_y: continue
        else:
            if x >= 14 and y > edge(fringe, x, fringe_y, view): continue
            if x >= 14 and y > min(side_y, 22): continue
            if y > side_y: continue
        out.add((x, y))
    # long hair: straight down below the head
    if view == 'down' and side_y > 26:
        for y in range(23, side_y + 1):
            for x in list(range(lo28 - vol - width, 10)) + list(range(22, hi28 + vol + width + 1)):
                if x < 10 and x >= lo28 - vol - width or x > 21: out.add((x, y))
    if view == 'up' and back_y > 26:
        for y in range(24, back_y + 1):
            for x in range(lo28 - vol - width, hi28 + vol + width + 1): out.add((x, y))
    if view == 'right' and side_y > 26:
        R2 = rows_of(sk)
        for y in range(24, side_y + 1):
            for x in range(R2[24][0] - vol - width, 13): out.add((x, y))
    return out

def bumpy(px, seed=0):
    """Curls: the outer edge bitten and bulged every few pixels."""
    out = set(px)
    for (x, y) in px:
        n = [(x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)]
        if any(q not in px for q in n) and (x * 7 + y * 3 + seed) % 5 == 0: out.discard((x, y))
        for q in n:
            if q not in px and (q[0] * 5 + q[1] * 11 + seed) % 7 == 0 and q[1] < 30: out.add(q)
    return out

def blob(cx, cy, rx, ry):
    return {(x, y) for x in range(int(cx - rx - 1), int(cx + rx + 2)) for y in range(int(cy - ry - 1), int(cy + ry + 2))
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0}

def strand(x0, y0, x1, y1, w=2):
    """A tail, a braid: a w-wide line from (x0, y0) down to (x1, y1)."""
    out, n = set(), max(abs(y1 - y0), abs(x1 - x0), 1)
    for i in range(n + 1):
        x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
        for k in range(w): out.add((x + k, y))
    return out

def shade(px, kind, view, extra_lines=()):
    """Letters for a hair region: 2 lit, H, h shade, j deep, d an inner line."""
    if not px: return {}
    ys = [y for _, y in px]; top, bot = min(ys), max(ys)
    xs = [x for x, _ in px]; cx = (min(xs) + max(xs)) / 2
    skin = {q for q in BODY[VIEWS.index(view)][0]}
    out = {}
    for (x, y) in px:
        up, dn, lf, rt = (x, y - 1) not in px, (x, y + 1) not in px, (x - 1, y) not in px, (x + 1, y) not in px
        t = 'H'
        if kind == 'straight' and y > top + 2 and (x - int(cx)) % 3 == 0: t = 'h'
        if kind == 'wavy' and y > top + 2 and (x + int(1.6 * math.sin(y / 1.7))) % 3 == 0: t = 'h'
        if kind == 'curly' and ((x // 2) + (y // 2)) % 2 == 0 and (x + y) % 2 == 0: t = 'h'
        if kind == 'coily': t = 'h' if (x * 2 + y) % 3 == 0 else 'j' if (x + y * 2) % 7 == 0 else 'H'
        if kind == 'locs': t = 'd' if (x % 3 == 2 and y > top + 3) else ('h' if (x + y) % 2 else 'H')
        if kind == 'buzz': t = 'h' if (x + y) % 2 else 'H'
        if kind == 'crop' and (x + 2 * y) % 5 == 0 and y > top: t = 'h'
        if kind == 'locks' and (x - y // 2) % 4 == 0 and y > top + 1: t = 'j'
        if (x, y) in extra_lines: t = 'j'
        # light from the top left, shade to the right and below
        if (up or lf) and x <= cx + 1 and y <= top + (bot - top) * 0.45 and kind not in ('buzz',): t = '2' if t != 'd' else t
        elif up and y <= top + 1 and kind != 'buzz': t = '2' if x < cx + 3 else 'H'
        if rt and x > cx: t = 'h' if t != 'd' else t
        if dn:
            t = 'j' if (y >= bot - 1 or (x, y + 1) in skin) else 'h'
        out[(x, y)] = t
    return out

def tie(px, y_tie):
    """A band round a tail at row y_tie: a deep row."""
    return {q for q in px if q[1] == y_tie}

def style(name):
    """{view: {(x, y): letter}} for one style."""
    out = {}
    for view in VIEWS:
        lines = set()
        if name == 'bald':   # a balding fringe of hair round the back and sides
            px = cap(view, 1, 'straight', 0, 25, 27) - {q for q in disc(SKULL[view], 1) if q[1] < 20}
            if view == 'up': px = {q for q in cap(view, 1, 'straight', 0, 25, 27) if q[1] >= 20}
            kind = 'straight'
        elif name == 'bob':
            px = cap(view, 1, 'straight', 20, 29, 29, width=0); kind = 'straight'
        elif name == 'braids':
            px = cap(view, 1, 'parted', 20, 24, 27); kind = 'straight'
            if view == 'down': b = strand(7, 24, 6, 36) | strand(23, 24, 24, 36)
            elif view == 'up': b = strand(7, 25, 6, 36) | strand(23, 25, 24, 36)
            else: b = strand(10, 25, 9, 36)
            lines |= {q for q in b if (q[1] + q[0]) % 3 == 0}
            lines |= tie(b, 34); px |= b
        elif name == 'bun':
            px = cap(view, 1, 'back', 18, 23, 27); kind = 'straight'
            bun = blob(15.5, 12.5, 3.2, 2.6) if view == 'down' else blob(15.5, 17, 3.4, 3) if view == 'up' else blob(8, 15, 3, 3)
            lines |= {q for q in bun if (q[0] - q[1]) % 4 == 0}
            px |= bun
        elif name == 'buzz':
            px = cap(view, 0, 'back', 17, 22, 26); kind = 'buzz'
        elif name == 'coily':
            px = bumpy(cap(view, 3, 'straight', 19, 25, 28), 1); kind = 'coily'
        elif name == 'crop':
            px = cap(view, 1, 'locks', 18, 22, 26); kind = 'crop'
        elif name == 'curly':
            px = bumpy(cap(view, 2, 'straight', 20, 27, 28), 2); kind = 'curly'
        elif name == 'locs':
            px = cap(view, 1, 'locks', 20, 34, 34); kind = 'locs'
        elif name == 'long':
            px = cap(view, 1, 'parted', 20, 35, 35); kind = 'straight'
        elif name == 'pigtails':
            px = cap(view, 1, 'straight', 20, 24, 27); kind = 'straight'
            if view == 'down': t = blob(5, 27, 2, 4) | blob(26, 27, 2, 4)
            elif view == 'up': t = blob(6, 27, 2, 4) | blob(25, 27, 2, 4)
            else: t = blob(7, 26, 2, 4)
            lines |= tie(t, 23) | {q for q in t if q[1] == 22}; px |= t
        elif name == 'ponytail':
            px = cap(view, 1, 'back', 19, 23, 27); kind = 'straight'
            if view == 'up': t = strand(15, 20, 15, 33)
            elif view == 'right': t = strand(6, 18, 5, 31) | strand(7, 18, 6, 28, 1)
            else: t = set()
            lines |= tie(t, 21 if view == 'up' else 19); px |= t
        elif name == 'swept':
            px = cap(view, 2, 'swept', 16, 23, 27); kind = 'straight'
        elif name == 'wavy':
            px = cap(view, 2, 'parted', 20, 31, 32); kind = 'wavy'
        px = {q for q in px if 0 <= q[0] < W and 0 <= q[1] < H}
        out[view] = shade(px, kind, view, lines)
    return out

STYLES = ['bald', 'bob', 'braids', 'bun', 'buzz', 'coily', 'crop', 'curly', 'locs', 'long', 'pigtails', 'ponytail', 'swept', 'wavy']

# ---------------- beards, in the beard colour (B, b) ----------------
def beard(name):
    def sym(px): return {**px, **{(W - 1 - x, y): L for (x, y), L in px.items()}}
    if name == 'full':
        d = {}
        for y in range(23, 28): d[(10, y)] = 'b'; d[(9, y)] = 'b' if y > 24 else d.get((9, y))
        d = {q: L for q, L in d.items() if L}
        for x in range(11, 15): d[(x, 26)] = 'B' if x > 11 else 'b'
        for x in range(11, 16): d[(x, 27)] = 'B'; d[(x, 28)] = 'B' if x > 11 else 'b'
        for x in range(12, 16): d[(x, 29)] = 'B' if x > 12 else 'b'
        for x in range(13, 16): d[(x, 30)] = 'b'
        d[(15, 27)] = 'b'
        down = sym(d); down[(15, 27)] = 'b'; down[(16, 27)] = 'b'
        right = {(x, y): ('B' if 16 < x < 21 else 'b') for x in range(15, 22) for y in (26, 27, 28)}
        right.update({(x, 29): 'b' for x in range(17, 22)}); right.update({(15, y): 'b' for y in (23, 24, 25)}); right.update({(16, 25): 'b', (22, 27): 'b', (22, 28): 'b'})
    elif name == 'goatee':
        down = sym({(14, 27): 'b', (15, 27): 'B', (14, 28): 'B', (15, 28): 'B', (15, 29): 'b', (14, 26): 'b'})
        right = {(21, 27): 'B', (22, 27): 'b', (20, 28): 'b', (21, 28): 'B', (22, 28): 'B', (21, 29): 'b', (22, 29): 'b', (21, 26): 'b'}
    elif name == 'moustache':
        down = sym({(12, 27): 'b', (13, 26): 'B', (14, 26): 'B', (14, 25): 'b'})
        right = {(20, 26): 'B', (21, 25): 'B', (22, 25): 'b', (20, 27): 'b'}
    elif name == 'chinstrap':
        down = sym({**{(10, y): 'b' for y in (22, 23, 24, 25, 26)}, (11, 27): 'b', (12, 28): 'b', (13, 28): 'b', (14, 28): 'b', (15, 28): 'b'})
        right = {**{(15, y): 'b' for y in (22, 23, 24, 25, 26)}, (16, 27): 'b', **{(x, 28): 'b' for x in range(17, 22)}}
    elif name == 'sideburns':
        down = sym({(9, 21): 'B', (10, 21): 'b', (9, 22): 'B', (10, 22): 'b', (9, 23): 'b', (10, 23): 'b', (10, 24): 'b', (10, 25): 'b'})
        right = {(15, 21): 'B', (16, 21): 'b', (15, 22): 'B', (16, 22): 'b', (16, 23): 'b', (16, 24): 'b', (16, 25): 'b'}
    elif name == 'stubble':
        down = sym({**{(x, 27): 'b' for x in (11, 13, 15)}, **{(x, 28): 'b' for x in (12, 14)}, (10, 25): 'b', (10, 26): 'b', (13, 26): 'b'})
        right = {**{(x, 27): 'b' for x in (16, 18, 20, 22)}, **{(x, 28): 'b' for x in (17, 19, 21)}, (16, 25): 'b'}
    return {'down': down, 'up': {}, 'right': right}
BEARDS = ['chinstrap', 'full', 'goatee', 'moustache', 'sideburns', 'stubble']

def save(name, views):
    img = Image.new('RGBA', (W, H * 3), (0, 0, 0, 0))
    for r, v in enumerate(VIEWS):
        for (x, y), L in views.get(v, {}).items():
            if 0 <= x < W and 0 <= y < H: img.putpixel((x, r * H + y), P[L])
    img.save(os.path.join(ROOT, 'art', 'person3', f'{name}.png'))

if __name__ == '__main__':
    for s in STYLES: save(f'hair-{s}', style(s))
    for b in BEARDS: save(f'beard-{b}', beard(b))
    print(f'art/person3: {len(STYLES)} hair styles, {len(BEARDS)} beards')
