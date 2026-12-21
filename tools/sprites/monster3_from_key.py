# 186a: a key-colour monster strip (art/monsters/<shape>.png, art/monsters.gpl) turned into full-colour art
# (art/monsters3/<shape>.png) with the same pixels: each key painted in the tone the game's ramp (render/ramp.js) gives
# it, so the full-colour build (tools/sprites/monsters.py) recolours it as people are and the drawing stays the one
# Nuno knows. The body's lit key (B) is the colour itself; b, c and x its shade, deep shade and a deeper one; the
# outline (L) the ramp's outline; the shine (W) its lit tone; the glow (G, g) violet (186b). Other colours are copied. Removes the
# key-colour strip, as a shape is drawn in one folder only. Edit the result by hand from then on.
#   python3 tools/sprites/monster3_from_key.py slime [mossslime ...]
import colorsys, math, os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
WARM, COOL = 55, 250
def _turn(h, to, by):
    gap = ((to - h + 540) % 360) - 180
    return (h + math.copysign(min(by, abs(gap)), gap) + 360) % 360
def _rgb(h, s, l): return tuple(round(v * 255) for v in colorsys.hls_to_rgb(h / 360, l, s))
def ramp(hexc):
    """render/ramp.js ramp(): the colour, its lit tone, shade, deep shade and outline."""
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b); h *= 360
    return {255: (round(r * 255), round(g * 255), round(b * 255)),
            240: _rgb(_turn(h, WARM, 8), min(0.85, s), l + (1 - l) * 0.32),
            205: _rgb(_turn(h, COOL, 10), min(0.85, s), l * 0.82),
            160: _rgb(_turn(h, COOL, 20), min(0.85, s * 0.95), l * 0.62),
            105: _rgb(_turn(h, COOL, 30), min(1, s * 0.55 + 0.15), min(0.16, l * 0.35))}

# The body's paint: any mid colour will do, as the build keeps only each pixel's brightness among the body's; but the
# build finds the body by hue, so it is painted in the candidate farthest in hue from the strip's own colours (a moss
# slime's green moss stays moss).
PAINTS = ['#7fbf5a', '#5a7fbf', '#5abfb0', '#bf8a5a']   # never violet to magenta: that hue is the glow's (monsters.py is_glow)
GLOW = (200, 90, 216)   # the glow's lit key (G) in the glow's hue family; its dim key (g) the same light at 200/255
GLOWS = [(0, 255, 128), (30, 190, 70)]   # art/monsters.gpl G and g
KEYS = [(150, 190, 255), (100, 140, 235), (70, 100, 200), (40, 60, 160), (200, 0, 200), (255, 255, 255)]
def _hue(c):
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in c[:3]])
    return h * 360 if s > 0.25 and 0.1 < l < 0.9 else None
def paint_for(own):
    hues = [h for h in map(_hue, own) if h is not None]
    gap = lambda p: min((abs((_hue(tuple(int(p[i:i + 2], 16) for i in (1, 3, 5))) - h + 180) % 360 - 180) for h in hues), default=180)
    return max(PAINTS, key=lambda p: (min(gap(p), 90), -PAINTS.index(p)))   # the first far enough (90 degrees), else the farthest

def convert(shape):
    src = os.path.join(ROOT, 'art', 'monsters', f'{shape}.png')
    im = Image.open(src).convert('RGBA')
    seen = {im.getpixel((x, y))[:3] for x in range(im.width) for y in range(im.height) if im.getpixel((x, y))[3]}
    R = ramp(paint_for(seen - set(KEYS) - set(GLOWS))); deep = tuple((a + b) // 2 for a, b in zip(R[160], R[105]))
    keys = dict(zip(KEYS, [R[255], R[205], R[160], deep, R[105], R[240]]))
    keys.update({GLOWS[0]: GLOW, GLOWS[1]: tuple(v * 200 // 255 for v in GLOW)})   # 186b
    out = Image.new('RGBA', im.size)
    for x in range(im.width):
        for y in range(im.height):
            p = im.getpixel((x, y))
            if p[3]: out.putpixel((x, y), keys.get(p[:3], p[:3]) + (255,))
    print(f'{shape}: body painted {"#%02x%02x%02x" % keys[KEYS[0]]}')
    os.makedirs(os.path.join(ROOT, 'art', 'monsters3'), exist_ok=True)
    out.save(os.path.join(ROOT, 'art', 'monsters3', f'{shape}.png'))
    os.remove(src)
    print(f'art/monsters/{shape}.png -> art/monsters3/{shape}.png')

if __name__ == '__main__':
    for shape in sys.argv[1:]: convert(shape)
