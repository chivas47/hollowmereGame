# 183f: draft idle poses for Nuno to repaint: art/person3/poses.png, one pose per row (ROWS), columns down, up, right,
# left (as body.png's rows), each drawn over the standing farmer (body.png's stand column). person_full.py takes a pose
# as the pixels it changes on the stand.
#   python3 tools/sprites/pose_draft.py [out.png] [--force]
#
# Chibi arms are short: a raised hand reaches the ear, not the top of the head. Facing you the arms are columns 4-6 and
# 17-19 (outline, sleeve, shade), sleeves rows 23-25, the hands row 26; from the side the near arm is columns 8-10, the
# hand at 11-12 rows 27-28.
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
W, H = 24, 32
VIEWS = ['down', 'up', 'right', 'left']
ROWS = ['stretch', 'watch', 'hathold', 'wave', 'wave2', 'scratch', 'scratch2', 'fan', 'fan2', 'hug', 'hug2', 'umbrella']
# Colours from body.png: the shirt's own tones (the torso's, not the hanging arm's brighter mint), the hand's skin and
# the head's outline
COL = {'K': (30, 15, 38), 'C': (136, 186, 185), 'c': (107, 153, 141), 'd': (57, 83, 97),
       'S': (250, 208, 206), 's': (218, 146, 128), 'o': (120, 62, 58), 'p': (49, 21, 30), 'g': (232, 184, 72), 'G': (150, 100, 40)}   # g, G: a brass watch

def grid(y0, x0, rows):
    return {(x0 + i, y0 + j): ch for j, row in enumerate(rows) for i, ch in enumerate(row) if ch != '.'}
def mirror(px): return {(W - 1 - x, y): c for (x, y), c in px.items()}

# 249: a raised arm is the hanging one turned up: as thick, in its long sleeve to the wrist, outlined in the shirt's and
# the skin's own dark tones as the body is (it was a thin bare arm twice as long, in black, off the shoulder). The hand's
# first row is top; lean moves the hand (and wrist, half as far) in or out. The person's right facing you; mirrored for
# the other arm. sleeve() is the same arm from the wrist down to a row.
def fist(top, x): return grid(top, x, ['.oo.', 'oSSo', 'oSso'])
def sleeve(top, x, last): return {k: v for y in range(top, last + 1) for k, v in grid(y, x, ['dCcd']).items()}
ELBOW = grid(22, 0, ['..dCCd.',
                     '..dcCCC',
                     '...dcCC',
                     '....ddd'])
def arm_up(top, lean=0):
    return {**sleeve(top + 3, 1 + (lean > 1), min(top + 3, 21)), **sleeve(top + 4, 1, 21), **ELBOW, **fist(top, 1 + lean)}
# The hanging arm taken off facing you: its cells below the shoulder cleared, the torso's side (column 7) outlined
ARM_OFF = {**{(x, y): '-' for x in (4, 5, 6) for y in range(24, 28)}, (6, 23): '-', (7, 26): 'd', (7, 27): 'd'}
# 188: from the side the near arm hangs over the torso (columns 11-13, the hand on rows 26-27, as in body.png): the hand
# goes, giving way to the shirt
SIDE_OFF = {**{(x, 26): 'C' for x in range(10, 15)}, **{(x, 27): 'c' for x in range(9, 15)}}

# From the side the near arm goes up over the side of the head, behind the face; below the shoulder the hanging sleeve
# is the torso's side
def side_up(top, lean=0):
    return {**sleeve(top + 3, 9, 22), **grid(23, 9, ['dCCC']), **fist(top, 9 + lean)}
# and a wave is held out in front, clear of the face
def side_wave(top): return {**grid(21, 16, ['..dCcd', 'dCCCd.']), **grid(23, 13, ['CCCCd', 'CCd..']), **fist(top, 18)}
# The fan's forearm is up beside the jaw, the hand tipped out a pixel in the second frame. From behind the same. From
# the side the near forearm comes forward and up, the hand at the front of the chest, a row higher in the second frame.
def side_fan(dy): return {**SIDE_OFF, (10, 26): 'c', (11, 26): 'c', (12, 26): 'c', (13, 26): 'd',
                          **grid(23 - dy, 13, ['.oo.', 'oSSo', 'oSso']), **({(13, 25): 'C', (14, 25): 'c'} if dy else {})}
def raised(top, lean=0): return {**ARM_OFF, **arm_up(top, lean)}
# The hug (shivering): both forearms folded across the chest, the hands meeting in the middle where one crosses the
# other (an inner line), the elbows where the hands hung; the second frame a row higher, for the shake. From behind
# both hands are hidden in front; from the side the near forearm crosses the belly, as in the watch.
ELBOWS = {(5, 26): 'c', (6, 26): 'c', (17, 26): 'c', (18, 26): 'c'}
def hug(y): return {**ELBOWS, **grid(y, 6, ['dSSSsKSSSsd', '.dddddddddd'])}
def side_hug(y): return {**SIDE_OFF, **grid(y, 10, ['ccSSsK', '.dddd.'])}
# The umbrella: the forearm bent up from the elbow, the fist closed at shoulder height, where the game draws the shaft (PERSON.poseHands);
# from the side the fist in front of the chest
SIDE_HANG = {**{(x, y): 'C' for x in range(10, 15) for y in (24, 25)}}   # 188: the sleeve gone up: plain shirt where it hung

def both(px): return {**px, **mirror(px)}
SIDE_ARM = {**SIDE_OFF, **SIDE_HANG}   # the torso where the arm hung
def one(top, lean=0): return {'down': mirror(raised(top, lean)), 'up': raised(top, lean)}   # the person's left facing you, on the left from behind

POSES = {
    'stretch': {'down': both(raised(14)), 'up': both(raised(14)), 'right': {**SIDE_ARM, **side_up(14)}},   # both arms up beside the head, a morning stretch
    'watch': {   # a glance at a pocket watch, as the old sheets: the person's left forearm folded level across the chest,
                 # the watch at the wrist; from behind that arm ends at the elbow, from the side the near forearm comes
                 # forward across the belly
        'down': {(17, 26): 'c', (18, 26): 'c', (16, 26): 'd', (15, 26): 'g', (14, 26): 's', (13, 26): 'S', (12, 26): 'S',
                 (11, 26): 'K', (12, 27): 'd', (13, 27): 'd', (14, 27): 'd', (15, 27): 'G'},
        'up': {(5, 26): 'c', (6, 26): 'c'},
        'right': {**SIDE_OFF, (10, 26): 'c', (11, 26): 'c', (12, 26): 'g', (13, 26): 'S', (14, 26): 'S', (15, 26): 's',
                  (16, 26): 'K', (11, 27): 'd', (12, 27): 'G', (13, 27): 'd', (14, 27): 'd', (15, 27): 'd'},
    },
    'hathold': {**one(13, 2), 'right': {**SIDE_ARM, **side_up(14, 1)}},   # a hand up holding the hat on in the wind, at the brim
    'wave': {**one(15, -1), 'right': {**SIDE_ARM, **side_wave(18)}},
    'wave2': {**one(15, 1), 'right': {**SIDE_ARM, **side_wave(19)}},
    'scratch': {**one(14, 3), 'right': {**SIDE_ARM, **side_up(15)}},   # the hand on the side of the head, over the hair
    'scratch2': {**one(15, 3), 'right': {**SIDE_ARM, **side_up(16)}},
    'fan': {**one(18), 'right': side_fan(0)},
    'fan2': {**one(18, -1), 'right': side_fan(1)},
    'hug': {'down': hug(25), 'up': ELBOWS, 'right': side_hug(26)},
    'hug2': {'down': hug(24), 'up': ELBOWS, 'right': side_hug(25)},
    'umbrella': {**one(20, 1), 'right': side_fan(0)},
}

LETTER = {c: k for k, c in COL.items()}
def torso_side(q, letter):
    """from the side (the right view), whether a pose's shirt pixel is the torso the arm hung over, not the arm"""
    return SIDE_ARM.get(q) == letter and not (q[1] == 26 and letter == 'c')

def build(path, force=False):
    if os.path.exists(path) and not force:
        sys.exit(f'{path} exists (Nuno may have painted it): pass --force to overwrite')
    body = Image.open(os.path.join(ROOT, 'art', 'person3', 'body.png')).convert('RGBA')
    sheet = Image.new('RGBA', (W * 4, H * len(ROWS)))
    for r, name in enumerate(ROWS):
        for v, view in enumerate(VIEWS):
            src = 'right' if view == 'left' else view
            cell = body.crop((0, VIEWS.index(src) * H, W, VIEWS.index(src) * H + H))
            for (x, y), ch in POSES[name][src].items():
                cell.putpixel((x, y), (0, 0, 0, 0) if ch == '-' else COL[ch] + (255,))
            if view == 'left':   # a draft: the right view mirrored, a column over as the left view is drawn (188)
                flat = cell.transpose(Image.FLIP_LEFT_RIGHT); cell = Image.new('RGBA', (W, H)); cell.paste(flat, (-1, 0))
            sheet.alpha_composite(cell, (v * W, r * H))
    sheet.save(path)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    os.chdir(ROOT)
    build(args[0] if args else 'art/person3/poses.png', '--force' in sys.argv)
