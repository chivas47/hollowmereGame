# Builds assets/sprites/person.png and src/data/personSheet.js, the farmer and every neighbour, from the editable art in
# art/person/ (art/README.md, which is the guide for drawing it):
#   python3 tools/sprites/person.py [assets/sprites/person.png] [src/data/personSheet.js] [preview.png]
#
# A person is built from parts, each drawn once in art/person/ and each its own set of bands on the sheet:
#   body         head, hands, the plain shirt, trousers and shoes (always drawn)               body.png
#   body:child   a child's body (v223): the same head CHILD_DY rows lower on a short body; the head's parts
#                are the adult ones drawn CHILD_DY lower (PERSON.bodies), so every style fits a child   body-child.png
#   outfit:<k>   over the body: a dress, a coat, overalls, an apron, a cardigan (in the acc colour)  outfit-<k>.png
#   gear:<k>     carried over the body and outfit: a satchel on a strap, in the bag colour          gear-<k>.png
#   arms:<k>     134c: worked out from the body's own hands (no art): short sleeves, mittens
#   face:<k>     180b: a face shape, skin added to the jaw or cheeks (oval, the body's own, has no file)       face-<k>.png
#   eyes:<k>     180b: eyes in the eye colour (round is the eyes every body had, so old looks are unchanged)  eyes-<k>.png
#   brows:<k>    180b: brows in the brow colour, under the fringe                                  brows-<k>.png
#   nose:<k>, mouth:<k>, mark:<k>   180b: a nose and lips in skin shades and lip ink; freckles, a mole, a scar, a
#                birthmark, a tattoo in ink. Drawn before the hair, so a fringe or a beard covers them   nose-<k>.png ...
#   tone:<k>~<m> 180c: a second hair colour over hair:<k> (and tone:<k>@hat~<m> over the trimmed one), worked out
#                from the style's own pixels, never drawn: highlights, roots, tips or a two-tone split (TONES)
#   hair:<k>     hair styles; hair:<k>@hat is the same style trimmed to sit under a hat (worked out)  hair-<k>.png
#   beard:<k>    beards, in the beard colour                                                   beard-<k>.png
#   extra:<k>    small extras over the head and neck: glasses, a scarf                          extra-<k>.png
#   jewel:<k>    180e3: earrings and necklaces, in the jewel colour, never outlined             jewel-<k>.png
#   hat:<k>      hats (data/clothing.js style), crown in the hat colour, band in the band colour    hat-<k>.png
# A look (data/people.js lookOf) names one style per part; render/sprites.js draws the bands of those parts in this
# order, each tinted to its colour. A new style is a new PNG plus its label in data/people.js (or a hat in
# data/clothing.js); the sheet's layout is written to src/data/personSheet.js.
#
# Sheet layout: frames 16 wide and 20 tall, columns down, up, left, right (stand, step a, pass, step b), one seated
# frame per direction, then each idle pose's four. Left is right mirrored.
# One 20 px band per part and colour layer, named "<part>|<layer>" (layers: LAYER_ORDER). Tinted layers are grey: 255
# the colour, 205 its shade, 160 its deep shade, 105 the outline; ink is drawn as is. Fixed points the code relies on,
# from the feet at (8, 20): the down eyes at x 6 and 9 and the side eye at x 10 (5 facing left) on rows 9 and 10
# (drawBlink), the hand near (12, 15) facing right (doings.js). Walking, the head and body bob down a pixel on the step
# frames; outlines, mirroring, the @hat trim, seated parts and poses are worked out here, never drawn.
#
# art/person.gpl names each colour by a letter (TONE: a tinted layer and its tone; INK: drawn as is, UNDER: an ink
# pixel with skin under it). art/person-palette.png is redrawn from it on every build.
import glob, hashlib, json, os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from artsrc import ArtError, read_frames, read_gpl, run, swatches

# 181b: one generator, two sheets. PERSON_SET picks which (person: 16 x 20, the game's; person2: 16 x 32, built behind a
# flag until roadmap 181f switches to it). A set gives the frame, its art folder, its outputs and the rows that differ
# with the size: bobRow (person rows down to here bob on a step), handRows (a hand's lit skin is this far up from the
# feet, or lower), and whether it has the 134f poses and the 180d body types yet. Its anchors are ANCHORS below.
SETS = {
    'person': {'W': 16, 'TOP': 4, 'H': 20, 'art': 'art/person', 'png': 'assets/sprites/person.png', 'js': 'src/data/personSheet.js',
               'name': 'PERSON', 'bobRow': 11, 'handRows': -5, 'hatLine': 4, 'bobs': [0, 1, 1, 1], 'poses': True, 'types': True},
    'person2': {'W': 16, 'TOP': 4, 'H': 32, 'art': 'art/person2', 'png': 'assets/sprites/person2.png', 'js': 'src/data/personSheet2.js',
                'name': 'PERSON2', 'bobRow': 19, 'handRows': -10, 'hatLine': 3, 'bobs': [0, 1, 0, 1], 'poses': True, 'types': True, 'legGap': True, 'typeRows': 2, 'poseOps': 'poses2', 'childDy': 5},
    # 182a: 32 x 40, the chibi style of art/pilot (Nuno, December 2026: a big head, about 60% of the height, eyes with
    # whites and highlights, hair in locks, inner lines in each part's outline tone). Behind ?people=chibi until 182f.
    'person3': {'W': 32, 'TOP': 4, 'H': 40, 'art': 'art/person3', 'png': 'assets/sprites/person3.png', 'js': 'src/data/personSheet3.js',
                'name': 'PERSON3', 'bobRow': 30, 'handRows': -7, 'hatLine': 14, 'bobs': [0, 1, 0, 1], 'poses': True, 'types': True, 'legGap': True, 'typeRows': 2,
                'poseOps': 'poses3', 'childDy': 4},   # 182b: the child (the head 4 rows lower) and the 12 idle poses
}
SET = os.environ.get('PERSON_SET', 'person')
CFG = SETS[SET]
W, TOP, H = CFG['W'], CFG['TOP'], CFG['H']
CX = W // 2   # 181b: the centre column, the feet at (CX, H)
TONE = {'S': ('skin', 255), 's': ('skin', 205), 'z': ('skin', 160), 'F': ('shoes', 255), 'f': ('shoes', 170),
        'P': ('pants', 255), 'p': ('pants', 205), 'q': ('pants', 160), 'C': ('shirt', 255), 'c': ('shirt', 205),
        'k': ('shirt', 160), 'H': ('hair', 255), 'h': ('hair', 205), 'j': ('hair', 155), 'B': ('beard', 255),
        'b': ('beard', 200), 'A': ('hat', 255), 'a': ('hat', 205), 'n': ('hat', 150), 'N': ('band', 255),
        'm': ('band', 190), 'X': ('acc', 255), 'x': ('acc', 210), 'V': ('scarf', 255), 'v': ('scarf', 205),
        'w': ('scarf', 160), 'L': ('bag', 255), 'l': ('bag', 200), 'g': ('bag', 150),
        'I': ('eye', 255), 'i': ('eye', 170), 'T': ('brow', 255), 't': ('brow', 200),   # 180b: eye and brow colours
        'o': ('jewel', 255), 'r': ('jewel', 190),   # 180e3: jewellery, in its metal or stone colour
        # 181b: a lit tone above the colour, for the 16 x 32 sheet (its ramps, render/ramp.js, make 240 the highlight)
        '1': ('skin', 240), '2': ('hair', 240), '3': ('shirt', 240), '4': ('pants', 240), '5': ('shoes', 240),
        # 182a: inner lines at 32 x 40 (between an arm and the torso, the legs, an ear and the hair), each in its part's
        # outline tone, so the ramp draws them as that colour's near-black like the outline round the figure
        '7': ('skin', 105), '8': ('shirt', 105), '9': ('pants', 105), '0': ('shoes', 105), 'd': ('hair', 105)}
INK = {'E': (43, 33, 26, 255), 'R': (226, 112, 104, 90), 'G': (255, 255, 255, 90), 'Y': (233, 196, 106, 255),
       'O': (176, 146, 96, 255), 'W': (255, 255, 255, 150), 'U': (58, 47, 40, 170), 'D': (0, 0, 0, 45),
       'M': (156, 74, 70, 255), 'K': (128, 78, 48, 150), 'J': (64, 40, 32, 230), 'Z': (232, 176, 160, 220),   # 180b: lips and marks
       'Q': (150, 70, 60, 120), 'e': (54, 74, 122, 210), '6': (250, 246, 236, 255)}   # 181b: 6 the white of an eye
UNDER = {'E': 'skin', 'R': 'skin'}   # ink that sits on a tinted pixel (the eye and cheek are on the face)
LAYER_ORDER = ['skin', 'shoes', 'pants', 'shirt', 'acc', 'scarf', 'bag', 'eye', 'brow', 'hair', 'hair2', 'beard', 'hat', 'band', 'jewel', 'ink']

# ---------------- the art: art/person/*.png (art/README.md) ----------------
# body.png, body-child.png: rows down, up, right (left is right mirrored); columns stand, step a, pass, step b, seated.
# <kind>-<style>.png (outfit, gear, hair, beard, extra, hat): rows down, up, right; one column (every step and seated
# alike) or four (per step; seated takes the standing one). Frames 16x20 in frame space: the feet at (8, 20), TOP rows
# of headroom for hats. Draw everything level: the walk bob, outlines, mirroring, the @hat trim and poses are worked out.
ART, GPL = CFG['art'], 'art/person.gpl'   # 181b: one palette for both sheets
V3 = ['down', 'up', 'right']
_palette, _art = None, {}
def load(name):
    """frames[view][col] = {(x, y): letter} of art/person/<name>.png."""
    global _palette
    if name not in _art:
        _palette = _palette or read_gpl(GPL, set(TONE) | set(INK))
        rows = read_frames(f'{ART}/{name}.png', W, H, _palette)
        if len(rows) != 3: raise ArtError(f'{ART}/{name}.png: {len(rows)} rows of frames, not 3 (down, up, right)')
        _art[name] = dict(zip(V3, rows))
    return _art[name]

def styles(kind):
    """A part's styles: its art/person/<kind>-<style>.png files, by name (the game finds bands by name)."""
    return sorted(os.path.basename(f)[len(kind) + 1:-4] for f in glob.glob(f'{ART}/{kind}-*.png'))

OUTFIT, GEAR, HAIR, BEARD, EXTRA, HAT, JEWEL = (styles(k) for k in ('outfit', 'gear', 'hair', 'beard', 'extra', 'hat', 'jewel'))
FACE_KINDS = ('face', 'eyes', 'brows', 'nose', 'mouth', 'mark')   # 180b: the face's parts, drawn under the hair
FACE = {k: styles(k) for k in FACE_KINDS}

# v223: a child (Pip): the adult head on a body of four rows, so the head is about two thirds of the height. It does
# not bob, and nothing but the head's parts is drawn over it (no beards or outfits); those are drawn CHILD_DY lower.
CHILD_DY = CFG.get('childDy', 2)   # 181b2: 5 at 16 x 32, a child about 24 px tall
HAS_CHILD = os.path.exists(f"{CFG['art']}/body-child.png")   # 181b

# 134c: arms parts are not drawn as art: frame() finds the body's hands in each frame (ARMS[k] says what to do).
ARMS = {'short': 'the forearm above each hand bare, in skin', 'mittens': 'the hands in the scarf colour'}

# 180c: a second hair colour, picked out of a hair frame's pixels (frame space, after bob, seat and mirror), keeping
# each pixel's own shade. Two-tone splits the head down the middle facing you or away, and front from back from the side
# (so left stays the mirror of right).
TONES = ['highlights', 'roots', 'tips', 'split']
# 180j: tips are the ends of each strand, not the hairdo's lowest rows (on short hair those were a straight band, and
# facing you a stripe across the forehead): the lowest pixel of each column at least TIP_MIN tall, and the one above
# it in a column TIP_TWO tall. An end with the face's skin just below it (a fringe, seen from the front or the side)
# keeps the hair's colour; from behind the skin below is the neck, so every end counts. Along a straight edge (the
# nape from behind) only every other column, so the ends are feathered.
TIP_MIN, TIP_TWO = 4, 7
def tip_ends(px, view, skin=()):
    cols = {}
    for x, y in px: cols.setdefault(x, []).append(y)
    out = set()
    for x, ys in cols.items():
        low = max(ys)
        if len(ys) < TIP_MIN or (view != 'up' and (x, low + 1) in skin): continue
        flat = all(max(cols.get(n, [-1])) == low for n in (x - 1, x + 1))
        if flat and x % 2: continue   # a straight edge feathered, every other strand, so it never reads as a band
        out.add((x, low))
        if len(ys) >= TIP_TWO and (x, low - 1) in px: out.add((x, low - 1))
    return out
def tone_pick(mode, px, view, skin=()):
    if not px: return {}
    ys = [y for _, y in px]; top, low = min(ys), max(ys)
    lit = 255 if any(v[0] == 255 for v in px.values()) else 205   # a style with no lit pixels (the buzz cut) streaks its shade
    ends = tip_ends(px, view, skin) if mode == 'tips' else set()
    keep = {'roots': lambda x, y, t: y <= top + 1,
            'tips': lambda x, y, t: (x, y) in ends,
            'highlights': lambda x, y, t: t == lit and x % 3 == 1 and y > top,
            'split': lambda x, y, t: x < CX if view in ('down', 'right') else x >= CX}[mode]
    return {q: v for q, v in px.items() if keep(q[0], q[1], v[0])}

HAT_LINE = CFG['hatLine']   # under a hat, only hair from this person-space row down shows (hair:<k>@hat)

# 181a: where the game draws on a person, from the feet (x from the centre column, y up from the feet, negative), so
# no code holds a row of its own and a sheet of another size needs only its art and these (render/anchors.js):
#   eye     the eyes' top row (the lid); the eye below it      eyes  each eye's column, facing you and from the right
#   mouth   the open mouth's row (yawn, faces); the chin below  mouths the mouth's columns, facing you and from the right
#   hem     a shirt's hem flapping in the wind                  shoulders, hips  rows from the frame's top: what moves
#   seat    how much lower the head is seated                   when breathing, and the walking legs under a held pose
# check_anchors() fails the build when the art disagrees (an eye not where `eyes` says, the collar not on `shoulders`).
ANCHORS = {
    'person': {'eye': -11, 'eyes': {'down': [-2, 1], 'right': [2]}, 'mouth': -9, 'mouths': {'down': [-1, 0], 'right': [3]},
               'cheek': -9, 'cheeks': {'down': [-3, 2], 'right': [1]}, 'head': [-4, 3],
               'hem': -6, 'shoulders': 12, 'hips': 17, 'seat': 2},
    # 181b: 16 x 32 (Nuno: the Stardew size), drawn in his reference's style: eyes with whites under the fringe.
    # 181c: every column of each eye (white included: a blink or a face covers it all), the cheeks under the eyes, and
    # the head's outer columns with short hair (what is drawn beside the head: sweat, a whistled note, a loose strand)
    'person2': {'eye': -24, 'eyes': {'down': [-4, -3, 2, 3], 'right': [2, 3]}, 'mouth': -21, 'mouths': {'down': [-1, 0], 'right': [3]},
                'cheek': -22, 'cheeks': {'down': [-4, 3], 'right': [2]}, 'head': [-7, 6],
                'hem': -11, 'shoulders': 13, 'hips': 24, 'seat': 3},
    # 182a: 32 x 40, the pilot's face: three columns an eye (white, highlight, pupil), the mouth two rows under them
    'person3': {'eye': -17, 'eyes': {'down': [-5, -4, -3, 2, 3, 4], 'right': [4, 5]}, 'mouth': -14, 'mouths': {'down': [-1, 0], 'right': [6]},
                'cheek': -15, 'cheeks': {'down': [-5, 4], 'right': [6]}, 'head': [-8, 7],
                'hem': -7, 'shoulders': 29, 'hips': 34, 'seat': 2},
}[SET]
def anchors():
    """ANCHORS with the left view (the right one mirrored) and the back (no face)."""
    a = dict(ANCHORS)
    for k in ('eyes', 'mouths', 'cheeks'):
        a[k] = {**ANCHORS[k], 'left': [-1 - x for x in ANCHORS[k]['right']], 'up': []}
    return a
def check_anchors():
    for view in ('down', 'right'):
        f = frame('eyes:round', view, 0, {})
        eye = set(f.get('eye', {})) | set(f.get('ink', {}))   # 181c: an eye's white is ink
        for dx in ANCHORS['eyes'][view]:
            for dy in (0, 1):
                q = (CX + dx, H + ANCHORS['eye'] + dy)
                assert q in eye, f'181a: no eye at {q} facing {view}: fix ANCHORS or the art'
    hair = [x for L in frame('hair:short', 'down', 0, {}).values() for (x, _), c in L.items() if c != (105, 105, 105, 255)]
    assert [min(hair) - CX, max(hair) - CX] == ANCHORS['head'], f"181c: short hair spans {min(hair) - CX}..{max(hair) - CX}, ANCHORS head {ANCHORS['head']}"
    collar = min(y for _, y in frame('body', 'down', 0, {})['shirt'])
    assert collar == ANCHORS['shoulders'], f'181a: the collar is on row {collar}, ANCHORS shoulders {ANCHORS["shoulders"]}'
    seated = min(y for L in frame('body', 'down', 0, {}, seated=True).values() for _, y in L) - min(y for L in frame('body', 'down', 0, {}).values() for _, y in L)
    assert seated == ANCHORS['seat'], f'181a: seated the head is {seated} lower, ANCHORS seat {ANCHORS["seat"]}'

# ---------------- 134f: idle poses (frames after the seated ones) ----------------
# A pose is the standing frame with an arm moved, in every band, so the sleeve keeps its own colour (a coat's, a
# cardigan's, short sleeves' skin, a mitten). Ops, in frame pixels before mirroring (left is right mirrored):
#   ('erase', [q...])           take these pixels out
#   ('fill', q, src)            q takes the pixel at src (a gap in the torso where the arm was)
#   ('move', src, [(x, y, tone)...])  the pixel at src copied to each place (tone None: its own), outlined
#   ('line', q, src)            an outline pixel at q in src's layer
#   ('gold', q)                 a watch (ink)
# The arms hang two pixels below the shoulder; a raised arm is no longer than a hanging one.
POSES = ['stretch', 'watch', 'hathold', 'wave', 'wave2', 'umbrella', 'scratch', 'scratch2', 'fan', 'fan2', 'hug', 'hug2'] if CFG['poses'] else []   # 181b
def _arm_off(a, o):   # an adult's arm, facing you or away, at column a (o: outward), taken off
    return [('erase', [(a, 14), (a, 15), (a + o, 14), (a + o, 15)]), ('line', (a, 14), (a - o, 14)), ('line', (a, 15), (a - o, 15))]
def _stretch(a, o):   # both arms up beside the head, hands at the temples
    return _arm_off(a, o) + [('move', (a, 14), [(a + o, 12, None), (a + o, 11, None)]), ('move', (a, 15), [(a + o, 10, None)])]
def _bent(a):         # seen from behind, the forearm forward out of sight: the hand gone, the sleeve shorter
    return [('erase', [(a, 15), (a + 1, 15)]), ('line', (a, 15), (a, 14))]
def _one_up(a, o, hand, sleeves):   # one arm raised beside the head
    return _arm_off(a, o) + [('move', (a, 14), [(x, y, None) for x, y in sleeves]), ('move', (a, 15), [(hand[0], hand[1], None)])]
_SIDE_OFF = [('fill', (9, 15), (8, 15)), ('fill', (8, 14), (7, 14))]   # the near arm off a side view, the torso filled in
def _kid_one(a, o, hand, sleeve):
    return [('fill', (a, 16), (a - o, 16)), ('move', (a, 15), [(sleeve[0], sleeve[1], None)]), ('move', (a, 16), [(hand[0], hand[1], None)])]
def _kid_stretch(a, o):
    return [('fill', (a, 16), (a - o, 16)), ('move', (a, 15), [(a + o, 14, None)]), ('move', (a, 16), [(a + o, 13, None)])]
# Idles, still but alive (follow-up to 134f), each two frames the idle swaps between:
#   scratch  the elbow out, the fingers at the side of the head (from the side, the back of it), up and down
#   fan      a hand flapped at the cheek on a hot day: at the face, then flicked out
#   hug      the arms wrapped round in the cold, the hands rubbing the upper arms (from behind, the forearms gone forward)
def _scratch(a, o, sleeves, hand):
    return _arm_off(a, o) + [('move', (a, 14), [(x, y, None) for x, y in sleeves]), ('move', (a, 15), [(hand[0], hand[1], None)])]
def _hug(hands):    # both forearms across the chest (a shaded band), a hand on each upper arm
    return _arm_off(3, -1) + _arm_off(12, 1) + [
        ('move', (3, 14), [(4, 14, None), (5, 14, 160), (6, 14, 160), (7, 14, 160)]),
        ('move', (12, 14), [(11, 14, None), (10, 14, 160), (9, 14, 160), (8, 14, 160)]),
        ('move', (12, 15), [(hands[0], hands[1], None)]), ('move', (3, 15), [(15 - hands[0], hands[1], None)])]
_HUG_BACK = [('erase', [(12, 15), (13, 15)]), ('line', (12, 15), (12, 14)), ('erase', [(3, 15), (2, 15)]), ('line', (3, 15), (3, 14))]
def _side(sleeves, hand):   # the near arm off a side view and brought up in front
    return _SIDE_OFF + [('move', (8, 14), [(x, y, t) for x, y, t in sleeves]), ('move', (9, 15), [(hand[0], hand[1], None)])]
def _kid_hug(hands):
    return [('fill', (4, 16), (5, 16)), ('fill', (11, 16), (10, 16)),
            ('move', (4, 15), [(5, 16, 160), (6, 16, 160)]), ('move', (11, 15), [(10, 16, 160), (9, 16, 160)]),
            ('move', (11, 16), [(hands[0], hands[1], None)]), ('move', (4, 16), [(15 - hands[0], hands[1], None)])]
def _kid_side(sleeve, hand, tone=None):
    return [('fill', (8, 16), (7, 16)), ('move', (9, 15), [(sleeve[0], sleeve[1], tone)]), ('move', (8, 16), [(hand[0], hand[1], None)])]
_IDLE_OPS = {
  'adult': {
    'scratch': {'down': _scratch(12, 1, [(13, 13), (14, 12), (13, 11)], (12, 10)), 'up': _scratch(3, -1, [(2, 13), (1, 12), (2, 11)], (3, 10)),
                'right': _side([(4, 12, None), (3, 11, None)], (3, 10))},
    'scratch2': {'down': _scratch(12, 1, [(13, 13), (14, 12), (13, 11)], (12, 9)), 'up': _scratch(3, -1, [(2, 13), (1, 12), (2, 11)], (3, 9)),
                 'right': _side([(4, 12, None), (3, 11, None)], (3, 9))},
    'fan': {'down': _scratch(12, 1, [(13, 13), (13, 12)], (12, 11)), 'up': _scratch(3, -1, [(2, 13), (2, 12)], (3, 11)),
            'right': _side([(10, 14, 160), (11, 13, None), (11, 12, None)], (12, 11))},
    'fan2': {'down': _scratch(12, 1, [(13, 13), (13, 12)], (14, 11)), 'up': _scratch(3, -1, [(2, 13), (2, 12)], (1, 11)),
             'right': _side([(10, 14, 160), (11, 13, None), (11, 12, None)], (12, 10))},
    'hug': {'down': _hug((5, 13)), 'up': _HUG_BACK, 'right': _side([(9, 14, 160), (10, 14, 160)], (10, 13))},
    'hug2': {'down': _hug((5, 14)), 'up': _HUG_BACK, 'right': _side([(9, 14, 160), (10, 14, 160)], (9, 13))},
  },
  'child': {
    'scratch': {'down': _kid_one(11, 1, (13, 12), (12, 14)) + [('move', (11, 15), [(13, 13, None)])],
                'up': _kid_one(4, -1, (2, 12), (3, 14)) + [('move', (4, 15), [(2, 13, None)])],
                'right': _kid_side((4, 14), (4, 13))},
    'scratch2': {'down': _kid_one(11, 1, (13, 11), (12, 14)) + [('move', (11, 15), [(13, 13, None), (13, 12, None)])],
                 'up': _kid_one(4, -1, (2, 11), (3, 14)) + [('move', (4, 15), [(2, 13, None), (2, 12, None)])],
                 'right': _kid_side((4, 14), (4, 12))},
    'fan': {'down': _kid_one(11, 1, (12, 13), (12, 14)), 'up': _kid_one(4, -1, (3, 13), (3, 14)), 'right': _kid_side((10, 15), (12, 13))},
    'fan2': {'down': _kid_one(11, 1, (13, 13), (12, 14)), 'up': _kid_one(4, -1, (2, 13), (3, 14)), 'right': _kid_side((10, 15), (12, 12))},
    'hug': {'down': _kid_hug((5, 15)), 'up': [('fill', (4, 16), (5, 16)), ('fill', (11, 16), (10, 16))], 'right': _kid_side((9, 16), (10, 15), 160)},
    'hug2': {'down': _kid_hug((6, 15)), 'up': [('fill', (4, 16), (5, 16)), ('fill', (11, 16), (10, 16))], 'right': _kid_side((9, 16), (9, 15), 160)},
  },
}
POSE_OPS = {
  'adult': {
    'stretch': {'down': _stretch(3, -1) + _stretch(12, 1), 'up': _stretch(3, -1) + _stretch(12, 1), 'right': []},
    'watch': {
      'down': _arm_off(12, 1) + [('move', (12, 14), [(11, 14, 160)]), ('move', (12, 15), [(10, 14, None)]), ('gold', (9, 14))],
      'up': _bent(12),
      'right': _SIDE_OFF + [('move', (8, 14), [(9, 14, 160), (10, 14, None)]), ('move', (9, 15), [(11, 14, None)]), ('gold', (11, 13))],
    },
    # a hand up at the hat's brim against the wind; from the side, the near arm up the back of the head
    'hathold': {'down': _one_up(12, 1, (13, 9), [(13, 12), (13, 11), (13, 10)]), 'up': _one_up(3, -1, (2, 9), [(2, 12), (2, 11), (2, 10)]),
                'right': _SIDE_OFF + [('move', (8, 14), [(4, 12, None), (3, 11, None), (3, 10, None)]), ('move', (9, 15), [(3, 9, None)])]},
    # a wave, the hand back and forth between two frames (only facing you or away: they turn to wave)
    'wave': {'down': _one_up(12, 1, (13, 10), [(13, 12), (13, 11)]), 'up': _one_up(3, -1, (2, 10), [(2, 12), (2, 11)]), 'right': []},
    'wave2': {'down': _one_up(12, 1, (14, 10), [(13, 12), (13, 11)]), 'up': _one_up(3, -1, (1, 10), [(2, 12), (2, 11)]), 'right': []},
    # an umbrella's handle at shoulder height, the elbow bent (render/weatherwear.js puts the shaft in PERSON.poseHands).
    # From the side the elbow stays at the hip and the forearm comes forward across the chest to a fist just in front
    # of it; the shaft rises from the fist along the front of the face, the nose past it.
    'umbrella': {'down': _one_up(12, 1, (13, 12), [(13, 13)]), 'up': _one_up(3, -1, (2, 12), [(2, 13)]),
                 'right': [('move', (8, 14), [(9, 15, None), (10, 14, None), (11, 14, None)]), ('move', (9, 15), [(12, 14, None)])]},
  },
  'child': {
    'stretch': {'down': _kid_stretch(4, -1) + _kid_stretch(11, 1), 'up': _kid_stretch(4, -1) + _kid_stretch(11, 1), 'right': []},
    'watch': {'down': [], 'up': [], 'right': []},   # no child carries a watch
    'hathold': {'down': _kid_one(11, 1, (12, 13), (12, 14)), 'up': _kid_one(4, -1, (3, 13), (3, 14)),
                'right': [('fill', (8, 16), (7, 16)), ('move', (9, 15), [(4, 14, None)]), ('move', (8, 16), [(4, 13, None)])]},
    'wave': {'down': _kid_one(11, 1, (12, 13), (12, 14)), 'up': _kid_one(4, -1, (3, 13), (3, 14)), 'right': []},
    'wave2': {'down': _kid_one(11, 1, (13, 13), (12, 14)), 'up': _kid_one(4, -1, (2, 13), (3, 14)), 'right': []},
    'umbrella': {'down': [], 'up': [], 'right': []},   # a child wears a hood
  },
}
for _b in ('adult', 'child'): POSE_OPS[_b].update(_IDLE_OPS[_b])
GOLD_INK = (224, 184, 74, 255)
# 181b2: a set's own poses (tools/sprites/poses2.py for 16 x 32). There every posed frame is outlined afresh, and what
# a pose raises above the shoulders (an arm up to the head) is its own part, reach (reach^<type>, reach:child), which
# render/sprites.js draws after the head's parts at the body's place: a hand at the head is in front of the hair, and
# the hair (shared by every body, a child's drawn lower) is never cut.
UMBRELLA = {'down': [5, -8], 'up': [-6, -8], 'right': [4, -6], 'left': [-5, -6]}
REACH = bool(CFG.get('poseOps'))
if REACH:
    import importlib
    _p2 = importlib.import_module(CFG['poseOps'])
    POSE_OPS = {'adult': _p2.POSE_OPS2, 'child': _p2.CHILD_OPS2}
    UMBRELLA = _p2.UMBRELLA2
OUTLINE = (105, 105, 105, 255)
def reoutline(f, base_solid):
    """181b2: every outline pixel of a frame taken off and drawn again round what is there now."""
    f = {L: {q: c for q, c in px.items() if L == 'ink' or c != OUTLINE} for L, px in f.items()}
    solid = {q for L, px in f.items() if L != 'ink' for q in px} | base_solid
    for L in [L for L in f if L != 'ink']:
        for (x, y) in sorted(list(f[L]), key=lambda k: (k[1], k[0])):
            for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
                if q not in solid and 0 <= q[0] < W and 0 <= q[1] < H: f[L][q] = OUTLINE; solid.add(q)
    return f
def split_reach(frames):
    """181b2: in every pose frame, a body's pixels above its collar that differ from its standing frame (the raised arm
    and its outline) moved from body<suffix> to reach<suffix>."""
    first = len(VIEWS) * (STEPS + 1)
    for b in [b for b in list(frames) if b.split('|')[0].split('^')[0] in ('body', 'body:child') and not b.endswith('|ink')]:
        part, layer = b.split('|')
        shirt = frames.get(f'{part}|shirt', {})
        for fi in [fi for fi in frames[b] if fi >= first]:
            collar = min((y for (_, y), c in shirt.get(stood(fi), {}).items() if c != OUTLINE), default=0)
            still = {q: c for L in ('skin', 'shoes', 'pants', 'shirt') for q, c in frames.get(f'{part}|{L}', {}).get(stood(fi), {}).items()}
            up = {q: c for q, c in frames[b][fi].items() if q[1] < collar and still.get(q) != c}
            if not up: continue
            for q in up: del frames[b][fi][q]
            frames.setdefault(f"{part.replace('body', 'reach', 1)}|{layer}", {})[fi] = up

def pose_frame(part, view, pose, base_solid):
    """One part's frame in a pose: the standing frame with POSE_OPS applied (adult ops on every adult band)."""
    v = 'right' if view == 'left' else view
    f = frame(part, v, 0, {} if part in ('body', 'body:child') else base_solid.get(v, set()))
    ops = POSE_OPS['child' if part == 'body:child' else 'adult'].get(pose, {}).get(v, [])
    if part.startswith(('hair', 'beard', 'extra', 'jewel', 'hat', 'tone') + FACE_KINDS): ops = []
    snap = {L: dict(px) for L, px in f.items()}
    at = lambda q: next(((L, px[q]) for L, px in snap.items() if q in px and L != 'ink'), None)
    added = []
    for op in ops:
        if op[0] == 'erase':
            for q in op[1]:
                for px in f.values(): px.pop(q, None)
        elif op[0] == 'fill':
            got = at(op[2])
            for px in f.values(): px.pop(op[1], None)
            if got: f.setdefault(got[0], {})[op[1]] = got[1]
        elif op[0] == 'line':
            got = at(op[2])
            if got and not any(op[1] in px for L, px in f.items() if L != 'ink'): f.setdefault(got[0], {})[op[1]] = (105, 105, 105, 255)
        elif op[0] == 'move':
            got = at(op[1])
            if not got: continue
            for (x, y, tone) in op[2]:
                for px in f.values(): px.pop((x, y), None)
                t = got[1] if tone is None else (tone, tone, tone, 255)
                f.setdefault(got[0], {})[(x, y)] = t; added.append(((x, y), got[0]))
        elif op[0] == 'gold' and part in ('body', 'body:child'):
            f.setdefault('ink', {})[op[1]] = GOLD_INK
    if REACH and ops: f = reoutline(f, set() if part in ('body', 'body:child') else base_solid.get(v, set()))
    solid = {q for L, px in f.items() if L != 'ink' for q in px} | base_solid.get(v, set())
    for (x, y), L in added if not REACH else []:   # outline what moved
        for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
            if q not in solid and 0 <= q[0] < W and 0 <= q[1] < H: f.setdefault(L, {})[q] = (105, 105, 105, 255); solid.add(q)
    if view == 'left': f = {L: mirror(px) for L, px in f.items()}
    return f

# ---------------- building frames ----------------
VIEWS = ['down', 'up', 'left', 'right']

def cells(letters):
    """{(x, y): letter} -> tint {(x, y): (layer, tone)}, ink {(x, y): rgba}; ink under-pixels kept apart."""
    tint, ink = {}, {}
    for q, ch in letters.items():
        if ch in INK:
            ink[q] = INK[ch]
            if ch in UNDER: tint[q] = (UNDER[ch], 255)
        else: tint[q] = TONE[ch]
    return tint, ink

STEPS = 4
BOBS = CFG['bobs']   # 181b: person2 rises on the passing frame, sinks on each footfall; which steps are a pixel lower: every walking frame, so the head stays level through a stride
# (a 1 px rise on the pass frame read as fidgeting at walking speed)

def bob(d, step):
    """Walking: the head and body (person rows up to 11) one pixel lower on the step frames."""
    if not BOBS[step]: return d
    out = {}
    for (x, y), v in sorted(d.items(), key=lambda k: -k[0][1]):
        out[(x, y + 1) if y <= TOP + CFG['bobRow'] else (x, y)] = v
    return out

def ring(tint, solid, keep=None):
    """Outline pixels just outside `solid`, each in the layer of the pixel it borders, at tone 105."""
    out = {}
    for (i, j) in sorted(tint, key=lambda k: (k[1], k[0])):
        for q in ((i + 1, j), (i - 1, j), (i, j - 1), (i, j + 1)):
            if q in solid or q in out or not (0 <= q[0] < W and 0 <= q[1] < H): continue
            out[q] = (tint[(i, j)][0], 105)
    return out

def mirror(d): return {(W - 1 - x, y): v for (x, y), v in d.items()}
def shift(d, dy): return {(x, y + dy): v for (x, y), v in d.items() if y + dy < H}

def art(name, view, step, seated=False):
    """A part's letters for a view and step: one column for every step, or one per step; 181e: a fifth column is the
    seated frame, drawn in place (otherwise seated takes the standing column, moved down by the seat)."""
    cols = load(name)['right' if view == 'left' else view]
    if seated and len(cols) > STEPS: return cols[STEPS]
    return cols[step] if len(cols) >= STEPS else cols[0]

def own_seat(name): return len(load(name)['down']) > STEPS

def frame(part, view, step, base, seated=False):
    """{layer: {(x, y): tone or rgba}} for one part in one frame. base: the body's pixels, for overlay outlines."""
    if part.startswith('tone:'):   # 180c: from the hair frame itself (already walked, bobbed, seated, mirrored, outlined)
        style, _, mode = part[5:].partition('~')
        skin = frame('body', view, step, {}, seated).get('skin', {}) if mode == 'tips' else {}   # 180j: the face under a fringe
        got = tone_pick(mode, frame(f'hair:{style}', view, step, base, seated).get('hair', {}), view, skin)
        return {'hair2': got} if got else {}
    if part in ('body', 'body:child'):
        cols = load('body' if part == 'body' else 'body-child')['right' if view == 'left' else view]
        tint, ink = cells(cols[STEPS if seated else step])
    elif part.startswith('arms:'):   # 134c: from the body's own hands, already walked, bobbed and mirrored
        b = frame('body', view, step, {}, seated)
        skin, shirt = b.get('skin', {}), b.get('shirt', {})
        out = {}
        if REACH:   # 181e: at 16 x 32 the forearm is bare below the sleeve; every tone of the hand, and two sleeve rows
            for (x, y), v in skin.items():
                if v[0] != 105 and y - H >= CFG['handRows'] and part == 'arms:mittens':
                    out.setdefault('scarf', {})[(x, y)] = (255, 255, 255, 255) if v[0] == 240 else v   # no lit scarf tone
            for (x, y), v in shirt.items():
                below = skin.get((x, y + 1))
                if part == 'arms:short' and v[0] != 105 and below and below[0] != 105 and y - H >= CFG['handRows'] - 6:
                    for q in ((x, y), (x, y - 1)):
                        if q in shirt and shirt[q][0] != 105: out.setdefault('skin', {})[q] = (205 if shirt[q][0] < 205 else 255,) * 3 + (255,)
            return out
        hands = [q for q, v in skin.items() if v[0] == 255 and q[1] - H >= CFG['handRows']]
        for (x, y) in hands:
            if part == 'arms:short' and (x, y - 1) in shirt: out.setdefault('skin', {})[(x, y - 1)] = (255, 255, 255, 255)
            if part == 'arms:mittens': out.setdefault('scarf', {})[(x, y)] = (205, 205, 205, 255)
        return out
    else:
        kind, _, name = part.partition(':')
        hat = name.endswith('@hat')
        name = name.replace('@hat', '')
        tint, ink = cells(art(f'{kind}-{name}', view, 0 if seated else step, seated))
        if hat: tint = {q: v for q, v in tint.items() if q[1] >= TOP + HAT_LINE}; ink = {q: v for q, v in ink.items() if q[1] >= TOP + HAT_LINE}
        if seated and not own_seat(f'{kind}-{name}'): tint, ink = shift(tint, ANCHORS['seat']), shift(ink, ANCHORS['seat'])
    if part != 'body:child' and not seated: tint, ink = bob(tint, step), bob(ink, step)
    if view == 'left': tint, ink = mirror(tint), mirror(ink)
    if part in ('body', 'body:child'):
        tint.update({q: v for q, v in ring(tint, set(tint)).items()})
    elif not part.startswith('jewel:'):   # 180e3: jewellery is too small for an outline
        solid = set(base) | set(tint)
        tint.update(ring(tint, solid))
    out = {}
    for q, (layer, tone) in tint.items(): out.setdefault(layer, {})[q] = (tone, tone, tone, 255)
    for q, c in ink.items(): out.setdefault('ink', {})[q] = c
    return out

def parts():
    ps = ['body'] + (['body:child'] if HAS_CHILD else []) + [f'outfit:{k}' for k in OUTFIT] + [f'gear:{k}' for k in GEAR] + [f'arms:{k}' for k in ARMS]
    for kind in FACE_KINDS: ps += [f'{kind}:{k}' for k in FACE[kind]]
    for k in HAIR: ps += [f'hair:{k}', f'hair:{k}@hat']
    for k in HAIR: ps += [f'tone:{k}{h}~{m}' for h in ('', '@hat') for m in TONES]   # 180c
    ps += [f'beard:{k}' for k in BEARD] + [f'extra:{k}' for k in EXTRA] + [f'jewel:{k}' for k in JEWEL] + [f'hat:{k}' for k in HAT]
    if REACH: ps += ['reach'] + (['reach:child'] if HAS_CHILD else [])   # 181b2: over the head, a raised arm
    return ps

def made(): return [p for p in parts() if not p.startswith('reach')]   # 181b2: reach is split off the body, never drawn

def hands():
    """134a: where each body's hands are, per view and step, from the feet: the lit skin pixels of the
    hands (the rows from y -5 down, below the neck), in x order. Front and back views have two, a side view the near one.
    render/doings.js closes these over a held prop, so a prop is drawn where the hand really is."""
    out = {}
    for name, part in (('adult', 'body'), ('child', 'body:child')):
        if part == 'body:child' and not HAS_CHILD: continue   # 181b: not drawn at 16 x 32 yet
        out[name] = {}
        for view in VIEWS:
            per = []
            for step in range(STEPS):
                sk = frame(part, view, step, {}).get('skin', {})
                per.append(sorted([x - CX, y - H] for (x, y), v in sk.items() if v[0] == 255 and y - H >= CFG['handRows']))
            out[name][view] = per
    return out

# 180d: body types. Each is the adult's finished frames reshaped, not redrawn, so every outfit, satchel, sleeve and
# pose fits it: <part>^<type> bands for the body and every part worn on it (the head's parts are shared; a type that
# moves the head says so in dy, like the child). The shirt's top row (the collar) and the trousers' top row (the hips)
# are found in each frame's own body.
#   slim    the torso and legs a pixel narrower each side (the two middle columns taken out)
#   broad   a pixel wider each side from the collar down (the two middle columns doubled)
#   round   a pixel wider each side from below the collar to the hips: a belly
#   tall    a pixel more leg (the row under the hips doubled), the rest a pixel higher (dy -1)
#   petite  a pixel less leg (the row under the hips taken out), the rest a pixel lower (dy 1)
#   181b2, at 16 x 32 (legGap): broad widens the torso down to the waist, not the legs (doubled, the legs splayed and
#   the side view's stride left the frame); slim takes the inner column of each leg facing you or away, so they keep
#   their gap, and from the side only the torso (the legs there are already one column each side of the hip); tall and
#   petite are typeRows rows, so the difference shows at 32 rows as it did at 20
TR = CFG.get('typeRows', 1)
TYPES = {'slim': 0, 'broad': 0, 'round': 0, 'tall': -TR, 'petite': TR} if CFG['types'] else {}
def worn(part): return part == 'body' or part.startswith(('outfit:', 'gear:', 'arms:'))

def reshape(px, t, collar, hips, side=False, seated=False):
    out = {}
    gap = CFG.get('legGap')
    if t in ('slim', 'broad', 'round'):
        top = hips - 1 if gap and seated and side else hips   # seated from the side, the thighs come forward from the hips' row
        lo, hi = ((collar + 3 if gap else collar + 1), top) if t == 'round' else (collar, top + 1) if gap and (t == 'broad' or side) else (collar, H - 1)
        for (x, y), c in px.items():
            if not lo <= y <= hi: out[(x, y)] = c; continue
            if t == 'slim':
                drop = (CX - 2, CX + 1) if gap and y >= hips + 2 else (CX - 1, CX)   # 181b2: legs thinner
                if x < CX and x not in drop: out[(x + (1 if x < drop[0] else 0), y)] = c
                elif x >= CX and x not in drop: out[(x - (1 if x > drop[1] else 0), y)] = c
            else:
                out[(x - 1 if x < CX else x + 1, y)] = c
                if x in (CX - 1, CX): out[(x, y)] = c   # the middle doubled
        return out
    # tall and petite: the row under the hips, repeated or taken out (TR rows). 181b2, at 16 x 32: a plain row of the
    # leg below the waist (repeating the waist and knee rows striped the trousers), seated a row of the torso
    leg = hips + 1 if not gap else hips - 2 if seated else hips + 2
    for (x, y), c in px.items():
        if t == 'tall':
            if y < leg: out[(x, y - TR)] = c
            elif y == leg:
                for k in range(TR + 1): out[(x, y - k)] = c
            else: out[(x, y)] = c
        else:
            if y < leg: out[(x, y + TR)] = c
            elif y >= leg + TR: out[(x, y)] = c
    return out

def view_of(fi):
    """The view a sheet column shows: walking frames by step, then one seated frame per view, then each pose's four."""
    first = len(VIEWS) * STEPS
    return VIEWS[fi // STEPS] if fi < first else VIEWS[(fi - first) % len(VIEWS)]

def stood(fi):
    """181b2: the frame whose collar a frame is shaped by: its own, or (16 x 32) a pose's standing frame, as a raised
    sleeve is not the collar."""
    first = len(VIEWS) * (STEPS + 1)
    return VIEWS.index(view_of(fi)) * STEPS if REACH and fi >= first else fi

def body_types(frames):
    """Adds the <part>^<type> bands to frames (band -> {frame: {(x, y): rgba}}) and returns each type's hands."""
    worn_bands = [b for b in list(frames) if worn(b.split('|')[0])]
    for fi in {f for b in worn_bands for f in frames[b]}:
        collar = min((y for (_, y), c in frames['body|shirt'].get(stood(fi), {}).items() if not REACH or c != OUTLINE), default=13)
        hips = min((y for _, y in frames['body|pants'].get(fi, {})), default=17)
        side, seated = view_of(fi) in ('left', 'right'), len(VIEWS) * STEPS <= fi < len(VIEWS) * (STEPS + 1)
        for b in worn_bands:
            if fi not in frames[b]: continue
            part, layer = b.split('|')
            for t in TYPES: frames.setdefault(f'{part}^{t}|{layer}', {})[fi] = reshape(frames[b][fi], t, collar, hips, side, seated)
    out = {}
    for t, dy in TYPES.items():
        out[t] = {view: [sorted([x - CX, y - H] for (x, y), c in frames[f'body^{t}|skin'][v * STEPS + step].items() if c[0] == 255 and y - H >= CFG['handRows'] + dy)
                         for step in range(STEPS)] for v, view in enumerate(VIEWS)}
    return out

def typed_pose_hands(frames, first, t):
    """180d: the umbrella pose's hand (UMBRELLA) moved as body_types moved that pose's frame for type t."""
    if 'umbrella' not in POSES: return {}   # 181b2: a sheet without poses yet
    k, out = POSES.index('umbrella'), {}
    for v, view in enumerate(VIEWS):
        fi = first + k * len(VIEWS) + v
        collar = min((y for (_, y), c in frames['body|shirt'].get(stood(fi), {}).items() if not REACH or c != OUTLINE), default=13)
        hips = min((y for _, y in frames['body|pants'].get(fi, {})), default=17)
        x, y = UMBRELLA[view]
        (nx, ny), = list(reshape({(x + CX, y + H): 1}, t, collar, hips, view in ('left', 'right')))[:1] or [(x + CX, y + H)]
        out[view] = [nx - CX, ny - H]
    return {'umbrella': out}

def covered(base):
    """The body's pixels an overlay's outline must not cover: every tinted pixel and the eyes (ink, but part of the
    face; before, a hair's outline under the fringe sat on top of an eye)."""
    return {q for L, px in base.items() if L != 'ink' for q in px} | {q for q, c in base.get('ink', {}).items() if c == INK['E']}

def build(path, js, preview=None, swatch='art/person-palette.png'):
    check_anchors()   # 181a
    frames = {}
    for v, view in enumerate(VIEWS):
        for step in range(STEPS):
            base = frame('body', view, step, {})
            solid = covered(base)
            for part in made():
                f = base if part == 'body' else frame(part, view, step, {} if part == 'body:child' else solid)
                for layer, px in f.items(): frames.setdefault(f'{part}|{layer}', {})[(v * STEPS + step)] = px
        base = frame('body', view, 0, {}, seated=True)
        solid = covered(base)
        for part in made():
            f = base if part == 'body' else frame(part, view, 0, {} if part == 'body:child' else solid, seated=True)
            for layer, px in f.items(): frames.setdefault(f'{part}|{layer}', {})[(len(VIEWS) * STEPS + v)] = px
    first = len(VIEWS) * (STEPS + 1)   # 134f: then each pose, one frame per direction
    for k, pose in enumerate(POSES):
        posed = {v: pose_frame('body', v, pose, {}) for v in ('down', 'up', 'right')}
        solid = {v: covered(f) for v, f in posed.items()}
        for v, view in enumerate(VIEWS):
            for part in made():
                f = pose_frame(part, view, pose, solid)
                for layer, px in f.items(): frames.setdefault(f'{part}|{layer}', {})[first + k * len(VIEWS) + v] = px
    typed_hands = body_types(frames)   # 180d
    if REACH: split_reach(frames)   # 181b2
    kind = lambda part: (part.split('^')[0], list(TYPES).index(part.split('^')[1]) + 1 if '^' in part else 0)
    bands = sorted(frames, key=lambda b: (parts().index(kind(b.split('|')[0])[0]), kind(b.split('|')[0])[1], LAYER_ORDER.index(b.split('|')[1])))
    columns = first + len(POSES) * len(VIEWS)
    img = Image.new('RGBA', (W * columns, H * len(bands)), (0, 0, 0, 0))
    for n, band in enumerate(bands):
        for f, px in frames[band].items():
            for (x, y), c in px.items():
                # 181b2: checked on the 16 x 32 sheet; on 16 x 20 gear:bag^broad already spills a pixel at x 16 into
                # the next frame (GAME_DESIGN known issues), so its sheet is left as it is
                if REACH and not (0 <= x < W and 0 <= y < H): raise ArtError(f'{band} frame {f}: a pixel at ({x}, {y}) is outside the {W} x {H} frame')
                img.putpixel((f * W + x, n * H + y), c)
    img.save(path, optimize=True)
    rev = hashlib.sha1(open(path, 'rb').read()).hexdigest()[:8]   # the PNG's revision, in its URL (render/sheets.js)
    styles = {k: list(t) for k, t in (('outfit', OUTFIT), ('gear', GEAR), ('arms', ARMS), ('hair', HAIR), ('beard', BEARD), ('extra', EXTRA), ('jewel', JEWEL), ('hat', HAT))}
    styles.update({k: list(FACE[k]) for k in FACE_KINDS}); styles['tone'] = list(TONES); styles['body'] = list(TYPES)   # 180d
    with open(js, 'w') as f:
        f.write(f'// Generated by tools/sprites/person.py (do not edit by hand): the layout of assets/sprites/{SET}.png.\n')
        f.write('// Frames w x h, the feet at -origin; columns: dirs x steps, one seated frame per direction, then each pose\'s.\n')
        f.write('// "<part>|<layer>" in `layers` order; styles: what each part can be (labels in data/people.js).\n')
        f.write(f"export const {CFG['name']} = " + json.dumps({
            'sheet': SET, 'rev': rev, 'w': W, 'h': H, 'columns': columns, 'origin': [-CX, -H], 'dirs': {'down': 0, 'up': 1, 'left': 2, 'right': 3},
            'seated': {'down': len(VIEWS) * STEPS, 'up': len(VIEWS) * STEPS + 1, 'left': len(VIEWS) * STEPS + 2, 'right': len(VIEWS) * STEPS + 3},
            # 134f: poses[pose][dir], idle poses with an arm moved (systems/bodyLanguage.js)
            'poses': {pose: {view: first + k * len(VIEWS) + v for v, view in enumerate(VIEWS)} for k, pose in enumerate(POSES)},
            # where the umbrella pose's hand is, from the feet (render/weatherwear.js)
            'poseHands': {'umbrella': UMBRELLA},
            'steps': STEPS, 'bobs': BOBS, 'walk': [1, 2, 3, 2], 'hatLine': HAT_LINE, 'anchors': anchors(), 'styles': styles,   # 181a: anchors
            # per body: dy, how much lower the head's parts are drawn; bob, whether they bob on the step frames
            'bodies': {'adult': {'dy': 0, 'bob': True}, **({'child': {'dy': CHILD_DY, 'bob': False}} if HAS_CHILD else {}), **{t: {'dy': dy, 'bob': True, 'poseHands': typed_pose_hands(frames, first, t)} for t, dy in TYPES.items()}},   # 180d
            # 134a: hands[body][view] = per step, the hand points from the feet
            'hands': {**hands(), **typed_hands},
            'layers': bands}, indent=None) + ';\n')
    if swatch: swatches(GPL, swatch)
    print(len(bands), 'bands,', img.width, 'x', img.height)
    if preview: make_preview(img, bands, preview)

def make_preview(img, bands, out):
    """Some looks side by side, each in its four views, at 6x."""
    looks = [
      {'skin': '#e8b88f', 'hair': '#d9a441', 'shirt': '#e2a33a', 'pants': '#7a5a2e', 'hairs': 'long'},
      {'skin': '#d9a37e', 'hair': '#cfcac2', 'shirt': '#5d7a4a', 'pants': '#3f3a33', 'hairs': 'bald', 'beard': 'full', 'hat': ('straw', '#6b5a48', '#4a3d30')},
      {'skin': '#c99272', 'hair': '#2b211a', 'shirt': '#4f8a8b', 'pants': '#36404a', 'hairs': 'crop', 'outfit': 'overalls'},
      {'skin': '#f0c8a0', 'hair': '#a5432f', 'shirt': '#c9b68e', 'pants': '#5c4a3a', 'hairs': 'bun', 'outfit': 'apron'},
      {'skin': '#a8714f', 'hair': '#2b2a2e', 'shirt': '#5a5f66', 'pants': '#3a2f28', 'hairs': 'curly', 'outfit': 'dress'},
      {'skin': '#e0ac7e', 'hair': '#7a6a5a', 'shirt': '#3a4a6a', 'pants': '#2b2f36', 'hairs': 'ponytail', 'outfit': 'coat', 'extra': 'glasses'},
      {'skin': '#b07a52', 'hair': '#3a2a1e', 'shirt': '#8a6a4a', 'pants': '#4a4038', 'hairs': 'short', 'beard': 'moustache', 'hat': ('top', '#3f4850', '#7fbf5a')},
      {'skin': '#6e4428', 'hair': '#2b211a', 'shirt': '#8a5aa8', 'pants': '#2f3f5a', 'hairs': 'short', 'beard': 'goatee', 'hat': ('beanie', '#c8352f', '#f4ead2')},
    ]
    def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
    cols = 4
    poses = [(step, False) for step in (0, 1, 2, 3)] + [(0, True)]
    prev = Image.new('RGBA', (len(looks) * (W * cols + 4), H * len(poses) + 2 * (len(poses) - 1)), (110, 120, 90, 255))
    for n, L in enumerate(looks):
        hat = L.get('hat')
        hair = f"hair:{L['hairs']}" + ('@hat' if hat else '')
        want = ['body'] + ([f"outfit:{L['outfit']}"] if 'outfit' in L else []) + ['eyes:round'] + [hair] + \
               ([f"beard:{L['beard']}"] if 'beard' in L else []) + ([f"extra:{L['extra']}"] if 'extra' in L else []) + \
               ([f'hat:{hat[0]}'] if hat else [])
        col = {'skin': L['skin'], 'shoes': '#2b211a', 'pants': L['pants'], 'shirt': L['shirt'], 'hair': L['hair'],
               'beard': L['hair'], 'eye': '#2b211a', 'brow': L['hair'], 'acc': '#f4ead2', 'hat': hat[1] if hat else None, 'band': hat[2] if hat else None}
        for row, (step, seated) in enumerate(poses):
            for v in range(4):
                f = len(VIEWS) * STEPS + v if seated else v * STEPS + step
                tile = Image.new('RGBA', (W, H), (0, 0, 0, 0))
                for part in want:
                    for b, band in enumerate(bands):
                        p, layer = band.split('|')
                        if p != part: continue
                        src = img.crop((f * W, b * H, f * W + W, b * H + H)).load()
                        for x in range(W):
                            for y in range(H):
                                r_, g_, bb, a = src[x, y]
                                if not a: continue
                                if layer != 'ink':
                                    c = hexc(col[layer]); r_, g_, bb = r_ * c[0] // 255, g_ * c[1] // 255, bb * c[2] // 255
                                under = tile.getpixel((x, y))
                                if a == 255: tile.putpixel((x, y), (r_, g_, bb, 255))
                                else:
                                    t = a / 255
                                    tile.putpixel((x, y), tuple(round(under[i] * (1 - t) + (r_, g_, bb)[i] * t) for i in range(3)) + (max(under[3], a),))
                prev.alpha_composite(tile, (n * (W * cols + 4) + v * W, row * (H + 2)))
    prev.resize((prev.width * 6, prev.height * 6), Image.NEAREST).save(out)

if __name__ == '__main__':
    run(lambda: build(sys.argv[1] if len(sys.argv) > 1 else CFG['png'],
          sys.argv[2] if len(sys.argv) > 2 else CFG['js'], sys.argv[3] if len(sys.argv) > 3 else None))   # 181b: PERSON_SET=person2 for the 16 x 32 sheet
