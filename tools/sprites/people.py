# 188: the one command after any change to the people's art: refits what is worn to art/person3/body.png and builds the
# sheet.
#   python3 tools/sprites/people.py
#
# outfits/*.png, shirts/*.png, footwear/*.png and poses.png are the farmer in every frame with something drawn on, and the build takes what differs
# from body.png. So when the body changes they must follow, or the build reads the old body as cloth. For each file:
#   drawn by its script (its pixels are the ones fitted.json remembers)   drawn again over the new body
#   painted by hand since                                                 kept: only the pixels that still show the old
#                                                                         body (fitted-body.png) become the new body's
# art/person3/fitted-body.png is the body they were last fitted to. check_art.py (CI) fails when it is not body.png.
# body-child.png and body-<type>.png are previews of rules the build applies itself; they are only drawn again.
import hashlib, json, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
import person_full as P, outfit_draft as OUTFITS, shirt_draft as SHIRTS, jacket_draft as JACKETS, legwear_draft as LEGWEAR, footwear_draft as FOOTWEAR, pose_draft as POSES, child_draft as CHILD, body_types_draft as TYPES

ART = os.path.join(ROOT, 'art', 'person3')
BODY, FITTED, SUMS = (os.path.join(ART, f) for f in ('body.png', 'fitted-body.png', 'fitted.json'))

def pixels(path):
    im = Image.open(path).convert('RGBA')
    return hashlib.sha1(repr(im.size).encode() + im.tobytes()).hexdigest()

def worn():
    """{file: (draw it again, the body cell each of its cells is drawn over)}"""
    out = {f'outfits/{n}.png': (lambda n=n: OUTFITS.build(n, True), lambda c, r: (c, r)) for n in OUTFITS.OUTFITS}
    out.update({f'shirts/{n}.png': (lambda n=n: SHIRTS.build(n, True), lambda c, r: (c, r)) for n in SHIRTS.SHIRTS})   # 249
    out.update({f'outfits/{n}.png': (lambda n=n: JACKETS.build(n, True), lambda c, r: (c, r)) for n in JACKETS.JACKETS})   # 251
    out.update({f'outfits/{n}.png': (lambda n=n: LEGWEAR.build(n, True), lambda c, r: (c, r)) for n in LEGWEAR.LEGWEAR})   # 252
    out.update({f'footwear/{n}.png': (lambda n=n: FOOTWEAR.build(n, True), lambda c, r: (c, r)) for n in FOOTWEAR.FOOTWEAR})   # 265
    out['poses.png'] = (lambda: POSES.build(os.path.join(ART, 'poses.png'), True), lambda c, r: (0, c))
    return out

def rebase(im, old, new, cell_of):
    """a hand-painted sheet moved from the old body to the new: a pixel that still shows the old body shows the new"""
    if (old.size != new.size) and im.size == old.size:
        raise SystemExit('body.png has another number of columns than the hand-painted outfits: add the column to them first')
    out = im.copy()
    for r in range(im.height // P.H):
        for c in range(im.width // P.W):
            bc, br = cell_of(c, r)
            for y in range(P.H):
                for x in range(P.W):
                    at, q = (c * P.W + x, r * P.H + y), (bc * P.W + x, br * P.H + y)
                    if im.getpixel(at) == old.getpixel(q): out.putpixel(at, new.getpixel(q))
    return out

def refit():
    """refits every worn file to body.png; the names of those kept as painted by hand"""
    sums = json.load(open(SUMS)) if os.path.exists(SUMS) else {}
    changed, new, painted = pixels(BODY) != pixels(FITTED), Image.open(BODY).convert('RGBA'), []
    for name, (draw, cell_of) in worn().items():
        path = os.path.join(ART, name)
        if not os.path.exists(path) or sums.get(name) == pixels(path):
            draw(); sums[name] = pixels(path); continue
        painted.append(name)
        if changed: rebase(Image.open(path).convert('RGBA'), Image.open(FITTED).convert('RGBA'), new, cell_of).save(path)
    CHILD.build(True)
    for t in TYPES.TYPES: TYPES.build(t, True)
    new.save(FITTED)
    with open(SUMS, 'w') as f: f.write(json.dumps(sums, indent=1, sort_keys=True) + '\n')
    return painted

if __name__ == '__main__':
    os.chdir(ROOT)
    kept = refit()
    P.build()
    print('kept as painted by hand:', ', '.join(kept) if kept else 'none')
