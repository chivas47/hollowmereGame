# Builds assets/sprites/goods.png (302c): python3 tools/sprites/goods.py assets/sprites/goods.png [preview.png]
# What artisan goods come in: a row for each kind in the order of GOODS_SHEET.order (src/data/sprites.js), three 16 x 16
# columns: back, fill (greys, tinted to what is inside), front. The game (src/render/madeArt.js) puts the ingredient's own
# picture between fill and front, so 298 goods and every seed packet need these nine rows only. A frame painted by hand is kept.
import os, re, sys
from PIL import Image
from artsrc import ROOT, save_frames
from brush import Pad
from carve import hexc, ramp

N, COLS = 16, 3
GREY = ramp('#f4f4f4', '#c0c0c0', '#999999', '#707070', '#4c4c4c')
GLASS = ramp('#ffffff', '#dcecf2', '#a8c4d0', '#7896a6', '#4e6a7a'); CLOTH = ramp('#fffaea', '#f0e4c8', '#d8c6a0', '#ac9670', '#766448')
TWINE = ramp('#e8bc84', '#c8925a', '#a06c3c', '#744a28', '#4a2c18'); TIN = ramp('#f4f8fc', '#ccd6e0', '#9caab8', '#6c7a8a', '#444e5e')
CLAY = ramp('#ecd8bc', '#cfae88', '#a98460', '#7c5c42', '#54402e'); BOTTLE = ramp('#a8c890', '#5c8a5c', '#3a6248', '#284636', '#1a2e26')
SLATE = ramp('#c0ccd8', '#8c9cb0', '#627288', '#445266', '#2c3646')
AMBER = ramp('#fff0a0', '#ffd04c', '#f0a428', '#c0741c', '#804814')

def jar(b, f, t):   # cloth over the lid, tied; the glass shows what is in it
    f.art(2, 5, ['.2222222222.', '222222222223', '222222222233', '222222222233', '222222222233', '222222222233', '222222222333', '223333333333', '.3333333333.'], leaf=GREY)
    t.art(3, 1, ['..111111..', '.10111122.', '1111112223', 'bbbbbbbbbc', '1.12.12.23'], leaf=CLOTH, f=TWINE)
    t.art(1, 6, ['1............3', '1............3', '1............3', '1............3', '1............3', '1............3', '1............3', '.2..........3.', '..2333333333..'], leaf=GLASS); t.dots([(3, 7), (3, 8), (3, 9), (12, 12)], GLASS[0])
def wine(b, f, t):
    f.art(6, 1, ['0112', '1123', '1223'], leaf=GREY)
    b.art(3, 4, ['...1123...', '...1123...', '..112233..', '.11222233.', '1122222233', '1022222233', '1022222233', '1022222233', '1022222233', '1022222233', '.22222333.'], leaf=BOTTLE); t.art(4, 8, ['00000011', '00000011', '00000011', '00000011', '00000112', '11111122'], leaf=CLOTH)
def juice(b, f, t):   # clear glass, corked
    b.art(5, 1, ['.1122.', '.1223.'], leaf=TWINE)
    f.art(3, 4, ['...1123...', '..111223..', '.11122223.', '1112222233', '1112222233', '1112222233', '1112222233', '1112222233', '1112222233', '1122222333', '.22233333.'], leaf=GREY)
    t.art(5, 3, ['112223'], leaf=GLASS); t.dots([(4, 7), (4, 8), (3, 9), (6, 5)], GLASS[0]); t.art(4, 7, ['.000000.', '00000001', '00000001', '00000001', '00000011', '.111111.'], leaf=CLOTH)
def dried(b, f, t):   # threaded and hung up
    b.stem([(1, 2), (4, 3), (11, 3), (14, 2)], TWINE); b.dots([(4, 4), (11, 4), (7, 4), (7, 5), (7, 6), (7, 7)], TWINE[3])
def smoked(b, f, t):   # the fish itself, with the marks of the rack
    t.dots([(x - y // 2, y) for x in (9, 14, 19) for y in range(16)], hexc('#6a3c20'))
def roe(b, f, t):   # a heap in an open tin
    f.art(2, 1, ['....014014..', '....124124..', '.4014014014.', '.4124124124.', '014014014014', '124124124124'], leaf=GREY)
    t.art(1, 7, ['01111111111112', '.111111111122.', '.1bbbbbbbbb22.', '.1bbbbbbbbb22.', '.1bbbbbbbbb22.', '.1bbbbbbbbb23.', '.1bbbbbbbbb23.', '..2222222233..'], leaf=TIN, f=[CLOTH[0], CLOTH[0]])
def aged(b, f, t):   # a stone crock, sealed with wax the colour of what it keeps
    f.art(3, 1, ['..011122..', '.01112223.', '0111222233', '1.223.33.3'], leaf=GREY)
    t.art(2, 4, ['...222222...', '.1101111222.', '110111111223', '1aaaaaaaaa23', '1aaaaaaaaa23', '1aaaaaaaaa23', '1aaaaaaaaa23', '1aaaaaaaaa23', '1aaaaaaaaa23', '.1111112233.', '..22223333..'], leaf=SLATE, f=CLOTH); t.px = {q: c for q, c in t.px.items() if not (q in f.px and q[1] < 5)}
def honey(b, f, t):   # a round pot, dripping
    t.art(2, 5, ['.0011111122.', '001111111122', '011111111223', '011111111223', '011111111223', '011111111223', '011111111223', '.1111112223.', '..11222233..'], leaf=AMBER)
    f.art(4, 1, ['...12...', '..1123..', '01111223', '11122233'], leaf=GREY); t.dots([(4, 5), (4, 6), (7, 5), (11, 5), (11, 6), (11, 7)], AMBER[0])

def packet(b, f, t):   # a paper packet, its fold the colour of the crop
    t.art(2, 1, ['............', '............', '............', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '0bbbbbbbbbb2', '122222222223'], leaf=CLOTH, f=[CLOTH[0], CLOTH[0]])
    f.art(2, 1, ['011111111112', '122222222223', '3.33.33.33.3'], leaf=GREY); f.dots([(3, 3), (6, 3), (9, 3), (12, 3)], GREY[2])

def order():
    js = open(os.path.join(ROOT, 'src/data/sprites.js')).read(); at = js.index('export const GOODS_SHEET')
    return re.findall(r"'(\w+)'", re.search(r'order: \[(.*?)\]', js[at:], re.S).group(1))

def build(path, preview=None):
    names = order(); img = Image.new('RGBA', (N * COLS, N * len(names)), (0, 0, 0, 0))
    for j, name in enumerate(names):
        parts = [Pad(N, N) for _ in range(COLS)]; globals()[name](*parts)
        if name != 'smoked':   # one outline round all three, kept behind
            whole = Pad(N, N)
            for p in parts: whole.px.update(p.px)
            drawn = set(whole.px); whole.outline()
            for q, c in whole.px.items():
                if q not in drawn: parts[0].px[q] = c
        for i, p in enumerate(parts):
            for (x, y), c in p.px.items(): img.putpixel((i * N + x, j * N + y), tuple(c) + (255,))
    save_frames(img, path, N, N)
    if preview:
        out = Image.new('RGBA', img.size, (138, 122, 94, 255)); out.alpha_composite(img); out.resize((out.width * 8, out.height * 8), Image.NEAREST).convert('RGB').save(preview)

if __name__ == '__main__': build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/goods.png', sys.argv[2] if len(sys.argv) > 2 else None)
