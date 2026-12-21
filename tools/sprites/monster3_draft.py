# 186a: a first draft of a full-colour monster (art/monsters3/, tools/sprites/monsters.py), painted by code so the style
# can be judged before anyone paints the rest by hand. Draws the slime's four frames (resting, landing, taking off,
# mid-hop) in the people's manner: a round lit body shaded in hue-shifted tones (the game's ramp, render/ramp.js), an
# outline in the body's own darkest tone, big glossy eyes with a catchlight, a small mouth and pink cheeks.
#   python3 tools/sprites/monster3_draft.py [slime]
# The PNG it writes is the source from then on: edit it by hand like any other art; rerun this only to start over.
import colorsys, math, os, sys
from PIL import Image

S, F = 24, 4
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')

# render/ramp.js's ramp, in Python: the colour, its lit tone, shade, deep shade and outline.
WARM, COOL = 55, 250
def _turn(h, to, by):
    gap = ((to - h + 540) % 360) - 180
    return (h + math.copysign(min(by, abs(gap)), gap) + 360) % 360
def _rgb(h, s, l): return tuple(round(v * 255) for v in colorsys.hls_to_rgb(h / 360, l, s))
def ramp(hexc):
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b); h *= 360
    return {255: (round(r * 255), round(g * 255), round(b * 255)),
            240: _rgb(_turn(h, WARM, 8), min(0.85, s), l + (1 - l) * 0.32),
            205: _rgb(_turn(h, COOL, 10), min(0.85, s), l * 0.82),
            160: _rgb(_turn(h, COOL, 20), min(0.85, s * 0.95), l * 0.62),
            105: _rgb(_turn(h, COOL, 30), min(1, s * 0.55 + 0.15), min(0.16, l * 0.35))}

INK, WHITE, CHEEK, MOUTH = (28, 23, 18, 255), (255, 255, 255, 255), (240, 138, 150, 255), (58, 30, 34, 255)

def blob(w, h, base=23, cx=12):
    """{(x, y): (nx, ny, nz)} for a slime w wide and h tall standing on row base: a dome, widest low down, tucked in a
    little at the foot. n: the surface's normal, for the light."""
    out, top = {}, base - h + 1
    for y in range(top, base + 1):
        t = (y + 0.5 - top) / h   # 0 the crown, 1 the foot
        k = math.sqrt(max(0.0, 1 - ((0.72 - t) / 0.72) ** 2)) if t < 0.72 else 1 - 0.16 * ((t - 0.72) / 0.28) ** 3
        half = w / 2 * k
        for x in range(S):
            dx = x + 0.5 - cx
            if abs(dx) > half: continue
            nx, ny = dx / (w / 2), (t - 0.72) / 0.72 if t < 0.72 else (t - 0.72) / 0.6
            nz = math.sqrt(max(0.0, 1 - min(1, nx * nx + ny * ny)))
            out[(x, y)] = (nx, ny, nz)
    return out

LIGHT = (-0.45, -0.65, 0.61)   # from the top left, towards you
def tone(R, nx, ny, nz):
    """The tone of a point on the body: lit, the colour, shade or deep shade by how it faces the light; a soft bounce
    light low on the shadow side."""
    lit = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]
    if ny > 0.25 and nx > 0.35: return R[205]   # the floor's bounce, a shade up from the deep shade it would be
    return R[240] if lit > 0.93 else R[255] if lit > 0.55 else R[205] if lit > 0.22 else R[160]

def paint(colour, w, h, eye_y, sparkle=True):
    R, body = ramp(colour), blob(w, h)
    fr = {q: tone(R, *n) + (255,) for q, n in body.items()}
    for (x, y) in body:   # the outline: a body pixel beside the outside, in the darkest tone of the body's own hue
        if any((x + a, y + b) not in body for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): fr[(x, y)] = R[105] + (255,)
    xs = [x for x, _ in body]; cx = (min(xs) + max(xs) + 1) / 2
    # a glossy shine, two pixels and a dot, high on the lit side
    top = min(y for _, y in body)
    sx, sy = round(cx - w * 0.28), top + 2
    for q in ((sx, sy), (sx + 1, sy), (sx - 1, sy + 1)):
        if q in fr and fr[q][:3] != R[105]: fr[q] = WHITE
    # the eyes: two pixels wide and three tall, a catchlight in the top outer corner; the mouth and cheeks under them
    for side in (-1, 1):
        ex = round(cx + side * 3) - (1 if side < 0 else 0)
        for dx in (0, 1):
            for dy in (0, 1, 2): fr[(ex + dx, eye_y + dy)] = INK
        fr[(ex + (0 if side < 0 else 1), eye_y)] = WHITE
        cheek = (ex - 1 if side < 0 else ex + 2, eye_y + 3)
        edge = any(fr.get((cheek[0] + a, cheek[1]), R[105] + (255,))[:3] == R[105] for a in (-1, 1))
        if cheek in fr and not edge: fr[cheek] = CHEEK
    fr[(round(cx) - 1, eye_y + 3)] = MOUTH; fr[(round(cx), eye_y + 3)] = MOUTH
    return fr

# resting, landing (squashed), taking off (stretched), mid-hop: (width, height, the eyes' top row)
FRAMES = {'slime': [(18, 13, 15), (21, 10, 17), (14, 17, 12), (16, 14, 14)]}
COLOUR = {'slime': '#7fcf6a'}

def draft(shape):
    im = Image.new('RGBA', (S * F, S), (0, 0, 0, 0))
    for f, (w, h, ey) in enumerate(FRAMES[shape]):
        for (x, y), c in paint(COLOUR[shape], w, h, ey).items(): im.putpixel((f * S + x, y), c)
    os.makedirs(os.path.join(ROOT, 'art', 'monsters3'), exist_ok=True)
    path = os.path.join(ROOT, 'art', 'monsters3', f'{shape}.png')
    im.save(path)
    print('wrote', os.path.relpath(path, ROOT))

if __name__ == '__main__':
    for shape in sys.argv[1:] or list(FRAMES): draft(shape)
