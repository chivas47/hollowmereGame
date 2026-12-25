# Drafts the guardians' art, art/guardians/<kind>.png (art/README.md "Guardians"), from the designs in guardians/:
#   python3 tools/sprites/guardian_draft.py [kind ...] [--preview out.png]
# Each strip is COLS frames wide (four of a step, gathering, striking, thrown open, the strike's other half) and four rows deep: the body, its
# glow, then both again as it is in its last stage. A strip painted by hand since is kept (artsrc.save_sheet).
# The Rootgnawer and the Mossmother are fitted from paintings instead: guardian_fit.py.
import importlib, os, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from guardians.paint import Canvas, Pose, W, H
from artsrc import save_sheet

COLS, OUT = 8, 'art/guardians'
KINDS = ['rimehorn', 'boneabbot', 'emberwyrm', 'prismgolem', 'tombking', 'drownedregent', 'thornback', 'gravewarden', 'sunlessking']

def draft(kind):
    M = importlib.import_module(f'guardians.{kind}'); img = Image.new('RGBA', (W * COLS, H * 4), (0, 0, 0, 0))
    for last in (0, 1):
        for f in range(COLS):
            c = Canvas(M.LINE); M.draw(c, Pose(f, bool(last))); body, lit = c.done()
            for row, layer in enumerate((body, lit)):
                for (x, y), col in layer.items(): img.putpixel((f * W + x, (last * 2 + row) * H + y), col + (255,))
    return kind, img

def preview(kinds, path, zoom=2):
    out = Image.new('RGBA', (W * COLS, H * 2 * len(kinds)), (59, 52, 48, 255))
    for i, k in enumerate(kinds):
        art = Image.open(f'{OUT}/{k}.png').convert('RGBA')
        for r in range(4): out.alpha_composite(art.crop((0, r * H, W * COLS, r * H + H)), (0, (i * 2 + r // 2) * H))
    out.resize((out.width * zoom, out.height * zoom), Image.NEAREST).save(path)

if __name__ == '__main__':
    args = sys.argv[1:]; path = None
    if '--preview' in args: i = args.index('--preview'); path = args[i + 1]; del args[i:i + 2]
    kinds = args or KINDS
    if set(kinds) - set(KINDS): sys.exit(f'no such guardian: {set(kinds) - set(KINDS)}')
    with ProcessPoolExecutor() as pool: strips = list(pool.map(draft, kinds))
    os.makedirs(OUT, exist_ok=True)
    for kind, img in strips: save_sheet(img, f'{OUT}/{kind}.png')
    if path: preview(kinds, path)
