# 186a: a key-colour monster strip (art/monsters/<shape>.png, art/monsters.gpl) turned into full-colour art
# (art/monsters3/<shape>.png) with the same pixels: each key painted in the tone the game's ramp (render/ramp.js) gives
# it, so the full-colour build (tools/sprites/monsters.py) recolours it as people are and the drawing stays the one
# Nuno knows. The body's lit key (B) is the colour itself; b, c and x its shade, deep shade and a deeper one; the
# outline (L) the ramp's outline; the shine (W) its lit tone. Other colours are copied as they are. Removes the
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

PAINT = '#7fbf5a'   # any mid colour will do: the build keeps only each pixel's brightness among the body's
def convert(shape):
    src = os.path.join(ROOT, 'art', 'monsters', f'{shape}.png')
    R = ramp(PAINT); deep = tuple((a + b) // 2 for a, b in zip(R[160], R[105]))
    keys = {(150, 190, 255): R[255], (100, 140, 235): R[205], (70, 100, 200): R[160], (40, 60, 160): deep,
            (200, 0, 200): R[105], (255, 255, 255): R[240]}
    if any(k in keys for k in ((0, 255, 128), (30, 190, 70))): sys.exit(f'{shape}: has a glow; full-colour art has no glow part yet')
    im = Image.open(src).convert('RGBA'); out = Image.new('RGBA', im.size)
    for x in range(im.width):
        for y in range(im.height):
            p = im.getpixel((x, y))
            if p[3]: out.putpixel((x, y), keys.get(p[:3], p[:3]) + (255,))
    os.makedirs(os.path.join(ROOT, 'art', 'monsters3'), exist_ok=True)
    out.save(os.path.join(ROOT, 'art', 'monsters3', f'{shape}.png'))
    os.remove(src)
    print(f'art/monsters/{shape}.png -> art/monsters3/{shape}.png')

if __name__ == '__main__':
    for shape in sys.argv[1:]: convert(shape)
