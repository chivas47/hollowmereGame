# Builds the last small sheets (v213): python3 tools/sprites/small.py assets/sprites [preview.png]
# - greenhouse.png, 48x16: the greenhouse floor, the soil bed, then the boards on even columns, then on odd columns
#   (render/tiles.js drawGreenhouseFloor). Each repeats edge to edge.
# - packet.png, 16x48: the seed packet in three bands (main tinted to the crop's colour, second to its top colour or its
#   colour, ink drawn as is), as icons.js draws it in the hotbar.
# - children.png, 48x32: the farm's children, 16x16 frames with the feet at (8, 14); columns baby (in the crib),
#   crawler, toddler; a row per child in that child's colours (KIDS in render/sprites.js). Colours drawn in.
# Drawn as letters like the other generators; sprites get a one-pixel outline in a darker version of what they border.
import sys
from PIL import Image
from artsrc import save_sheet

OUT = sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites'
def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def darker(c): return tuple(int(v * 0.42 + w * 0.12) for v, w in zip(c, (60, 36, 24)))

def paint(img, ox, oy, rows, pal, outline=True, size=16):
    px = {(x, y): pal[ch] for y, row in enumerate(rows) for x, ch in enumerate(row) if ch != '.'}
    if outline:
        ring = {}
        for (i, j) in sorted(px, key=lambda q: (q[1], q[0])):
            for q in ((i + 1, j), (i - 1, j), (i, j - 1), (i, j + 1)):
                if q in px or q in ring or not (0 <= q[0] < size and 0 <= q[1] < size): continue
                c = px[(i, j)]
                if len(c) == 4: continue
                ring[q] = darker(c) + (255,)
        for (x, y), c in ring.items(): img.putpixel((ox + x, oy + y), c)
    for (x, y), c in px.items(): img.putpixel((ox + x, oy + y), c if len(c) == 4 else c + (255,))

# ---- greenhouse floor ----
GH = {'D': hexc('#4a3020'), 'd': hexc('#3a2416'), 'S': hexc('#6b4a2b'), 's': hexc('#5a3b24'), 'G': hexc('#7a9a4a'),
      'B': hexc('#b08a5a'), 'b': hexc('#9a7448'), 'H': hexc('#c9a272'), 'L': hexc('#7a5634'), 'N': hexc('#5c3e24')}
SOIL = [
  'sSssSsssSssSsssS',
  'dDDdDDDDdDDDdDDD',
  'sssSsssssSssssSs',
  'SsssssSssssssSss',
  'dDDDdDDDDdDDDDdD',
  'ssSsssSsssSsssss',
  'sssssssssssssSss',
  'DdDDDDdDDDDDdDDD',
  'sSssssssSsssssss',
  'ssssSsssssssSsss',
  'dDDDDdDDDDDdDDDd',
  'sssssssSsssssSss',
  'sSsssssssssSssss',
  'DDdDDDDDdDDDDDdD',
  'ssssSsssssSsssss',
  'sssssssssssssssS',
]
def boards(odd):
    a, b = (4, 11) if odd else (11, 4)
    rows = []
    for y in range(16):
        top = y in (0, 8)
        line = y in (7, 15)
        row = ''
        for x in range(16):
            seam = (x == a and y < 7) or (x == b and 8 <= y < 15)
            row += 'L' if line else 'N' if seam else 'H' if top else 'b' if (x * 5 + y * 3) % 11 == 0 else 'B'
        rows.append(row)
    rows[3] = rows[3][:2] + 'N' + rows[3][3:] if not odd else rows[3]
    return rows
img = Image.new('RGBA', (48, 16), (0, 0, 0, 0))
paint(img, 0, 0, SOIL, GH, outline=False)
paint(img, 16, 0, boards(False), GH, outline=False)
paint(img, 32, 0, boards(True), GH, outline=False)
save_sheet(img, f'{OUT}/greenhouse.png')

# ---- seed packet: main (crop colour), second (top colour), ink ----
PACKET = [
  '..pPPPPPPPPPPp..',
  '..pqpqpqpqpqpp..',
  '..PEEEEEEEEEEe..',
  '..PEEEEggEEEEe..',
  '..PEEEEgGgEEEe..',
  '..PEEEttttEEEe..',
  '..PEEtTTTTtEEe..',
  '..PEEMWMMMmEEe..',
  '..PEEMMMMMmEEe..',
  '..PEEmMMMmmEEe..',
  '..PEEEmmmmEEEe..',
  '..PEEEEEEEEEEe..',
  '..PEkkkkkkkkEe..',
  '..PEEEEEEEEEEe..',
  '..peeeeeeeeeep..',
  '................',
]
BAND = {'M': ('main', 255), 'm': ('main', 180), 'W': ('main', 255), 'T': ('second', 255), 't': ('second', 190)}
INKC = {'P': hexc('#c9b083'), 'p': hexc('#a08a60'), 'q': hexc('#8a7450'), 'E': hexc('#f4ead2'), 'e': hexc('#d8ccb0'),
        'g': hexc('#4f9440'), 'G': hexc('#7fc35f'), 'k': hexc('#b8a47c')}
img = Image.new('RGBA', (16, 48), (0, 0, 0, 0))
ring = {}
cells = {(x, y): ch for y, row in enumerate(PACKET) for x, ch in enumerate(row) if ch != '.'}
for (i, j), ch in cells.items():
    for q in ((i + 1, j), (i - 1, j), (i, j - 1), (i, j + 1)):
        if q not in cells and 0 <= q[0] < 16 and 0 <= q[1] < 16: ring[q] = darker(INKC.get(ch, (160, 140, 100)))
for (x, y), c in ring.items(): img.putpixel((x, 32 + y), c + (255,))
for (x, y), ch in cells.items():
    if ch in BAND:
        L, v = BAND[ch]
        img.putpixel((x, (0 if L == 'main' else 16) + y), (v, v, v, 255))
        if ch == 'W': img.putpixel((x, 32 + y), (255, 255, 255, 120))
    else: img.putpixel((x, 32 + y), INKC[ch] + (255,))
save_sheet(img, f'{OUT}/packet.png')

# ---- children ----
# 306: drawn as the neighbours are (the seven-year-old's head and eyes, a size smaller): a dark line round each part in
# its own colour, light from the top left, eyes with a lid, a white and an iris, and no mouth. The baby is asleep.
# 1-4 hair, light to outline; S s t skin; D lid, V white, I iris, R cheek; A C c d shirt; P p trousers, k shoes;
# E e quilt's turned-down sheet, Q q its squares; X W w x crib.
BABY = [
  '................',
  '..xxxxxxxxxxxx..',
  '.xXWX444444XWWx.',
  '.xXw41122334wWx.',
  '.xX4112222334Wx.',
  '.xX4122323234Wx.',
  '.xX42SS2SS2s4Wx.',
  '.xXtSSSSSSSstWx.',
  '.xXtSDDSSDDstWx.',
  '.xXeRSSSSSSReWx.',
  '.xXEEEEEEEEEeWx.',
  '.xWWWWWWWWWWWWx.',
  '.xXAAwQQQwAAqXx.',
  '.xXQQwAAAwQQqXx.',
  '.xWwwwwwwwwwwwx.',
  '.xx..........xx.',
]
CRAWL = [
  '................',
  '................',
  '................',
  '......444444....',
  '.....41122234...',
  '....4112222234..',
  '....4122222234..',
  '....4222232SS4..',
  '....4322tsSDDt..',
  '....4332sSSDVt..',
  '....d433SSSIVt..',
  '..ddCd44SSRSSt..',
  '.dCCCCCdttttt...',
  '.dCcCCccdSSt....',
  '.kPPkppkdtSSt...',
  '................',
]
TODDLER = [
  '................',
  '.....444444.....',
  '....41122334....',
  '...4112222334...',
  '...4122222234...',
  '..442232232344..',
  '..42SS2SS2SS34..',
  '..42sDDSSDDs34..',
  '..43sVDSSDVs34..',
  '..44sVISSIVs44..',
  '...4tRSSSSRt4...',
  '...dACtsstCcd...',
  '..tSdCCCCccdst..',
  '....dcccccdd....',
  '....kPPkkppk....',
  '................',
]
HAIRS = [['#b87844', '#8c5630', '#643822', '#38191a'], ['#5a5668', '#3a3744', '#27242f', '#15101a']]
SKINS = [['#f6d2ac', '#dfa27c', '#8c4a3c'], ['#e2ae88', '#c08264', '#6e3630']]
SHIRTS = [['#f4c468', '#e2a33a', '#b87428', '#6a3a1c'], ['#8cb8dc', '#5f8fb5', '#446a94', '#26385e']]
IRISES = ['#7a5230', '#4a7c9c']
img = Image.new('RGBA', (48, 32), (0, 0, 0, 0))
for row in range(2):
    pal = {**dict(zip('1234', map(hexc, HAIRS[row]))), **dict(zip('Sst', map(hexc, SKINS[row]))), **dict(zip('ACcd', map(hexc, SHIRTS[row]))),
           'D': hexc(HAIRS[row][3]), 'V': hexc('#fbf6f0'), 'I': hexc(IRISES[row]), 'R': hexc(['#f0a890', '#d88c74'][row]),
           'P': hexc('#5a6880'), 'p': hexc('#3f4a5a'), 'k': hexc('#231a26'), 'E': hexc('#fbf4e2'), 'e': hexc('#d8ccb0'),
           'Q': hexc('#f4ead2'), 'q': hexc('#b9a988'), 'X': hexc('#c9955a'), 'W': hexc('#a5703c'), 'w': hexc('#744826'), 'x': hexc('#3a2018')}
    for col, rows in enumerate((BABY, CRAWL, TODDLER)):
        paint(img, col * 16, row * 16, rows, pal, outline=False)
save_sheet(img, f'{OUT}/children.png')

if len(sys.argv) > 2:
    prev = Image.new('RGBA', (48 + 4 + 16 + 4 + 48, 32), (110, 96, 80, 255))
    prev.alpha_composite(Image.open(f'{OUT}/greenhouse.png'), (0, 0))
    pk = Image.open(f'{OUT}/packet.png')
    for band, col in ((0, '#e8862a'), (16, '#4f9440')):
        b = pk.crop((0, band, 16, band + 16)); p = b.load(); c = hexc(col)
        for x in range(16):
            for y in range(16):
                r_, g_, bb, a = p[x, y]
                if a: p[x, y] = (r_ * c[0] // 255, g_ * c[1] // 255, bb * c[2] // 255, a)
        prev.alpha_composite(b, (52, 0))
    prev.alpha_composite(pk.crop((0, 32, 16, 48)), (52, 0))
    prev.alpha_composite(Image.open(f'{OUT}/children.png'), (72, 0))
    prev.resize((prev.width * 8, prev.height * 8), Image.NEAREST).save(sys.argv[2])
