# Carves assets/sprites/statues.png (roadmap 297): Aurel's statue of each guardian, straight from its own painting
# (art/guardians/<kind>.png, the first frame), so a statue always matches its guardian. guardian_sheet.py calls it; there is
# nothing to draw by hand. One frame a guardian, W x H, side by side in the guardians' order, the foot of its plinth on row FOOT.
import bisect
from PIL import Image

W, H, FOOT = 36, 50, 48
WIDE, TALL = 32, 38      # the most room a figure takes
PLINTH = 22              # px across
DARK = 0.45              # how much its darkest lines count for
CUT = 1.3                # how deep the lines are cut
STONE = [(66, 60, 64), (88, 82, 84), (110, 104, 103), (134, 128, 122), (158, 151, 141), (181, 174, 160), (206, 199, 183), (230, 224, 208)]   # cool in the shade, warm in the light
LINE = (46, 41, 40)
BRASS = [(120, 84, 42), (201, 152, 74), (240, 204, 128)]

def figure(img):
    """the painting made small and turned to stone: its own light and dark, evened out so a dark beast carves as well as a
    pale one, with what is darker than around it (a line, an eye, a mouth) cut deep, and lit from the top left"""
    img = img.crop(img.getbbox()); s = min(WIDE / img.width, TALL / img.height)
    small = img.convert('RGBa').resize((round(img.width * s), round(img.height * s)), Image.BOX).convert('RGBA')
    w, h = small.size; px = small.load()
    on = lambda x, y: 0 <= x < w and 0 <= y < h and px[x, y][3] > 110
    light = {(x, y): (px[x, y][0] * 3 + px[x, y][1] * 6 + px[x, y][2]) / 10 for x in range(w) for y in range(h) if on(x, y)}
    cut = {}   # the darkest of the painting under each pixel: averaged away, a mouth or an eye would be lost
    for (x, y) in light:
        under = [p for i in range(x * img.width // w, max(x * img.width // w + 1, (x + 1) * img.width // w)) for j in range(y * img.height // h, max(y * img.height // h + 1, (y + 1) * img.height // h)) if (p := img.getpixel((i, j)))[3]]
        cut[x, y] = min((p[0] * 3 + p[1] * 6 + p[2]) / 10 for p in under or [px[x, y]])
    light = {p: v * (1 - DARK) + cut[p] * DARK for p, v in light.items()}
    order = sorted(light.values()); even = {p: bisect.bisect(order, v) / len(order) for p, v in light.items()}
    def around(x, y, r):
        near = [even[q] for q in ((x + i, y + j) for i in range(-r, r + 1) for j in range(-r, r + 1)) if q in even]
        return sum(near) / len(near)
    tone = {}
    for (x, y), v in even.items():
        t = 0.56 + 0.5 * (around(x, y, 2) - 0.5) + CUT * (v - around(x, y, 2)) + 0.12 * (0.5 - y / h)
        t += 0.13 * (not on(x, y - 1) or not on(x - 1, y)) - 0.15 * (not on(x, y + 1) or not on(x + 1, y))
        tone[x, y] = min(7, max(0, int(t * 8)))
    for (x, y), v in list(tone.items()):   # a speck unlike all it touches goes to the nearest of them
        near = [tone[q] for q in ((x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j) if q in tone]
        if near and not min(near) <= v <= max(near): tone[x, y] = min(near, key=lambda n: abs(n - v))
        elif near and sum(abs(n - v) <= 1 for n in near) < 2: tone[x, y] = sorted(near)[len(near) // 2]
    out = Image.new('RGBA', (w + 2, h + 2)); o = out.load()
    for (x, y), v in tone.items(): o[x + 1, y + 1] = STONE[v] + (255,)
    for x in range(w + 2):
        for y in range(h + 2):
            if not o[x, y][3] and any(on(x - 1 + i, y - 1 + j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): o[x, y] = LINE + (255,)
    return out

# The plinth from its top down: [px in from its widest, tone at its left end, in its middle, at its right end].
STEPS = [(1, 7, 7, 6), (1, 6, 5, 3), (3, 5, 4, 2), (3, 5, 4, 2), (3, 5, 4, 2), (3, 4, 3, 1), (1, 7, 6, 5), (0, 6, 5, 3), (0, 4, 3, 1)]

def carve(img):
    out = Image.new('RGBA', (W, H)); o = out.load(); left = (W - PLINTH) // 2; top = FOOT - len(STEPS)
    for i, (inset, a, b, c) in enumerate(STEPS):
        x0, x1 = left + inset, left + PLINTH - 1 - inset
        for x in range(x0, x1 + 1): o[x, top + i] = (LINE if x in (x0, x1) else STONE[a if x < x0 + 4 else c if x > x1 - 5 else b]) + (255,)
    for x in range(left, left + PLINTH): o[x, FOOT] = LINE + (255,)
    for x in range(W // 2 - 4, W // 2 + 4):   # a brass plate
        for y in range(3): o[x, top + 2 + y] = BRASS[2 if y == 0 else 0 if y == 2 else 1] + (255,)
    f = figure(img); out.alpha_composite(f, ((W - f.width) // 2, top + 2 - f.height))
    return out

def sheet(paintings):
    out = Image.new('RGBA', (W * len(paintings), H))
    for i, img in enumerate(paintings): out.paste(carve(img), (i * W, 0))
    return out
