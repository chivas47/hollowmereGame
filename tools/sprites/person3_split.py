# 183b: Nuno's full-colour pilot (art/person3/body.png) split into parts by colour and place: hair, skin, eyes, shirt,
# trousers, shoes and the ink line. Pink in the head is hair above the fringe line (row 17) and skin below it, so the
# pink sheen in the hair stays hair; in the back view everything above the collar is hair.
#   python3 tools/sprites/person3_split.py [check.png]   (writes the colour-coded check beside the art)
import colorsys, os, sys
from PIL import Image
im = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'person3', 'body.png')).convert('RGBA')
CODE = {'white': (255, 255, 255), 'hair': (240, 200, 40), 'skin': (255, 160, 190), 'eye': (60, 90, 255), 'shirt': (40, 200, 120), 'pants': (150, 90, 40),
        'shoes': (220, 40, 40), 'ink': (0, 0, 0)}
# 188: the body's own paint (art/person3/body.png), known by its exact colour wherever it stands: a shoe lifted on
# a step stays a shoe (by its row alone it was split as trousers, and took their colour every other step).
PAINT = {(163, 226, 214): ('L', 'shirt'), (136, 186, 185): ('C', 'shirt'), (107, 153, 141): ('c', 'shirt'), (57, 83, 97): ('d', 'shirt'),
         (250, 208, 206): ('S', 'skin'), (218, 146, 128): ('s', 'skin'),
         (148, 82, 70): ('P', 'pants'), (98, 48, 52): ('p', 'pants'),
         (112, 80, 58): ('B', 'shoes'), (74, 52, 40): ('b', 'shoes'),
         (0, 0, 160): ('U', 'eye'), (60, 80, 230): ('E', 'eye'), (150, 170, 255): ('e', 'eye'),   # an iris: pupil, the colour picked, its lit part
         (255, 255, 255): ('W', 'white'), (198, 196, 218): ('w', 'white'),   # an eye's white and its shade under the lid; a glint is white too
         **{c: ('k', 'skin') for c in [(120, 62, 58), (206, 132, 116), (240, 172, 152), (255, 206, 180), (255, 222, 202)]},   # 245: the head's skin 
         **{c: ('h', 'hair') for c in [(122, 56, 8), (176, 86, 12), (214, 118, 18), (246, 158, 30), (255, 188, 52), (255, 218, 96)]},   # and its HAIR
         (30, 15, 38): ('i', 'ink')}   # an eyelid's line, drawn as is
def letter(p, kind):
    """which of a part's paints a pixel is: its own colour, or the nearest one once the body has been repainted (267)"""
    near = min((c for c, v in PAINT.items() if v[1] == kind), key=lambda c: sum((u - v) ** 2 for u, v in zip(c, p[:3])))
    return PAINT[near][0]
def part(p, y, view, x=0):
    if tuple(p[:3]) in PAINT: return PAINT[tuple(p[:3])][1]
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in p[:3]])
    hd = h * 360
    pink = hd >= 300 or hd < 25
    if y < 23:      # the head: frame rows 9..22
        if l < 0.1: return 'ink'
        if 200 < hd < 260 and s > 0.35: return 'eye' if l >= 0.3 else 'ink'   # 185f: a navy lid line is ink, not iris
        if l > 0.93 and s < 0.5 and view != 1: return 'white'
        face = view == 0 or (view == 2 and x >= 11) or (view == 3 and x <= 12)   # facing right, the face is the front half
        if pink and l >= 0.5 and y >= 17 and face: return 'skin'   # the face, under the fringe
        if pink and y >= 21 and face: return 'skin'               # the jaw's shade
        return 'hair'
    if l < 0.1: return 'ink'
    if 140 < hd < 200: return 'shirt'
    if pink and l >= 0.55 and s > 0.3: return 'skin'
    if hd < 30 and l >= 0.8 and s > 0.3: return 'skin'   # a light peach: the hand on the back view (Nuno's fix, 183f)
    if y >= 31: return 'shoes'
    if y >= 28: return 'pants'
    return 'shirt'
def split():
    out = {}
    for v in range(4):
        for y in range(32):
            for x in range(24):
                p = im.getpixel((x, v * 32 + y))
                if p[3]: out[(v, x, y)] = part(p, y, v, x)
    return out
if __name__ == '__main__':
    P = split()
    o = Image.new('RGBA', (24 * 8 + 16, 32 * 4 // 1 * 1), (96, 140, 80, 255))
    o = Image.new('RGBA', (24 * 8 + 24, 32), (96, 140, 80, 255))
    for v in range(4):
        o.alpha_composite(im.crop((0, v * 32, 24, v * 32 + 32)), (v * 54, 0))
        c = Image.new('RGBA', (24, 32))
        for (vv, x, y), k in P.items():
            if vv == v: c.putpixel((x, y), CODE[k] + (255,))
        o.alpha_composite(c, (v * 54 + 25, 0))
    o.resize((o.width * 6, o.height * 6), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else 'split.png')
