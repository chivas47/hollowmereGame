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
# Colours from body.png: the shirt's own tones (the torso's, not the hanging arm's brighter mint), the hand's skin
COL = {'K': (30, 15, 38), 'C': (136, 186, 185), 'c': (107, 153, 141), 'd': (57, 83, 97),
       'S': (233, 201, 163), 's': (202, 174, 154), 'p': (49, 21, 30), 'g': (232, 184, 72), 'G': (150, 100, 40)}   # g, G: a brass watch

def grid(y0, x0, rows):
    return {(x0 + i, y0 + j): ch for j, row in enumerate(rows) for i, ch in enumerate(row) if ch != '.'}
def mirror(px): return {(W - 1 - x, y): c for (x, y), c in px.items()}

# The arm raised tight up the side of the head, as the 32 x 40 chibi's stretch (182b): the sleeve rises from the
# shoulder (row 24 kept) for two rows, then the bare forearm runs up over the head's outline to the hand at the ear.
# The person's right facing you; mirrored for the other arm.
ARM_UP = grid(15, 0, ['..KK...',
                      '.KSS...',
                      '.KSs...',
                      '.KSs...',
                      '.KSs...',
                      '.KSs...',
                      '.KCc...',
                      '..KCc..',
                      '...KCc.'])
# The hanging arm taken off facing you: below the shoulder (rows 25-27, columns 4-6, the hand at row 26) cleared, the
# shoulder's underside and the torso's side (column 7) outlined
ARM_OFF = {**{(x, y): '-' for x in (4, 5, 6) for y in range(25, 28)}, **{(x, 25): 'K' for x in (4, 5, 6)},
           **{(7, y): 'K' for y in (25, 26)}}
# 188: from the side the near arm hangs over the torso (columns 11-13, the hand on rows 26-27, as in body.png): the hand
# goes, giving way to the shirt
SIDE_OFF = {**{(x, 26): 'C' for x in range(10, 15)}, **{(x, 27): 'c' for x in range(9, 15)}}

# From the side the near arm up to the ear (the hat hold): the sleeve up from the shoulder (columns 9-10), the bare
# forearm over the side of the head, the hand at the ear; below the shoulder the hanging sleeve is the torso's side
SIDE_EAR = grid(15, 8, ['.KK.',
                        'KSS.',
                        'KSs.',
                        'KSs.',
                        'KSs.',
                        '.KSs',
                        '.KCc',
                        '.KCc',
                        '.KCc'])
# The wave's two frames: the stretch's arm with the hand tipped out (wave) and in over the head's edge (wave2), a row
# higher than the hat hold's, the fingers open
FOREARM = {q: c for q, c in ARM_UP.items() if q[1] >= 17}
WAVE_OUT = {**FOREARM, **grid(14, 0, ['KKK....',
                                      'KSSK...',
                                      'KSsK...'])}
WAVE_IN = {**FOREARM, **grid(14, 1, ['..KK...',
                                     '.KSSK..',
                                     'KSsK...'])}
# The scratch's two frames: the hand resting on the side of the head over the hair (a wide, curled hand), a row lower in
# the second frame; from the side the same at the ear
def scratch(y): return {**FOREARM, **grid(y, 1, ['.KKK.', 'KSSSK', 'KSsK.'])}
def side_scratch(y): return {**{q: c for q, c in SIDE_EAR.items() if q[1] >= y + 2}, **grid(y, 7, ['.KKK.', 'KSSSK', 'KSsK.'])}
# The fan's two frames, as the 32 x 40 chibi's (182b): below the shoulder the arm is gone (ARM_OFF), the bare forearm
# rises straight up from the shoulder on the outside of the body to the hand beside the jaw, the hand tipped out a
# pixel in the second frame. From behind the same (it shows beside the head). From the side the near forearm comes
# forward and up, the hand at the front of the chest, a row higher in the second frame.
FAN_ARM = grid(21, 3, ['KSs.', '.KSs', '.KSs'])
def fan(dx): return {**ARM_OFF, **FAN_ARM, **grid(18, 3 + dx, ['.KK.', 'KSSK', 'KSsK'])}
def side_fan(dy): return {**SIDE_OFF, (10, 26): 'c', (11, 26): 'c', (12, 26): 'c', (13, 26): 'K',
                          **grid(23 - dy, 13, ['.KK.', 'KSSK', 'KSsK']), **({(13, 25): 'S', (14, 25): 's'} if dy else {})}
# The hug (shivering): both forearms folded across the chest, the hands meeting in the middle where one crosses the
# other (an inner line), the elbows where the hands hung; the second frame a row higher, for the shake. From behind
# both hands are hidden in front; from the side the near forearm crosses the belly, as in the watch.
ELBOWS = {(5, 26): 'c', (6, 26): 'c', (17, 26): 'c', (18, 26): 'c'}
def hug(y): return {**ELBOWS, **grid(y, 6, ['dSSSsKSSSsd', '.dddddddddd'])}
def side_hug(y): return {**SIDE_OFF, **grid(y, 10, ['ccSSsK', '.dddd.'])}
# The umbrella: as the fan's arm (the forearm up from the shoulder on the outside of the body) with the fist closed
# at shoulder height, where the game draws the shaft (PERSON.poseHands); from the side the fist in front of the chest
def umbrella(): return {**ARM_OFF, **grid(22, 3, ['.KSs', '.KSs']), **grid(19, 3, ['.KK.', 'KSSK', 'KSsK'])}
SIDE_HANG = {**{(x, y): 'C' for x in range(10, 15) for y in (24, 25)}}   # 188: the sleeve gone up: plain shirt where it hung

POSES = {
    'stretch': {   # both arms up beside the head, a morning stretch
        'down': {**ARM_OFF, **mirror(ARM_OFF), **ARM_UP, **mirror(ARM_UP)},
        'up': {**ARM_OFF, **mirror(ARM_OFF), **ARM_UP, **mirror(ARM_UP)},
        'right': SIDE_OFF,
    },
    'watch': {   # a glance at a pocket watch, as the old sheets: the person's left forearm folded level across the chest,
                 # the watch at the wrist; from behind that arm ends at the elbow, from the side the near forearm comes
                 # forward across the belly
        'down': {(17, 26): 'c', (18, 26): 'c', (16, 26): 'd', (15, 26): 'g', (14, 26): 's', (13, 26): 'S', (12, 26): 'S',
                 (11, 26): 'K', (12, 27): 'd', (13, 27): 'd', (14, 27): 'd', (15, 27): 'G'},
        'up': {(5, 26): 'c', (6, 26): 'c'},
        'right': {**SIDE_OFF, (10, 26): 'c', (11, 26): 'c', (12, 26): 'g', (13, 26): 'S', (14, 26): 'S', (15, 26): 's',
                  (16, 26): 'K', (11, 27): 'd', (12, 27): 'G', (13, 27): 'd', (14, 27): 'd', (15, 27): 'd'},
    },
    'hathold': {   # a hand up holding the hat on in the wind, as the old sheets: one arm up beside the head, the hand at
                   # the brim (the person's left: on your right facing you, on the left from behind)
        'down': {**mirror(ARM_OFF), **mirror(ARM_UP)},
        'up': {**ARM_OFF, **ARM_UP},
        'right': {**SIDE_OFF, **SIDE_HANG, **SIDE_EAR},
    },
    'wave': {'down': {**mirror(ARM_OFF), **mirror(WAVE_OUT)}, 'up': {**ARM_OFF, **WAVE_OUT}, 'right': {}},   # from the side the
    'wave2': {'down': {**mirror(ARM_OFF), **mirror(WAVE_IN)}, 'up': {**ARM_OFF, **WAVE_IN}, 'right': {}},    # old sheets stand
    'scratch': {'down': {**mirror(ARM_OFF), **mirror(scratch(14))}, 'up': {**ARM_OFF, **scratch(14)},
                'right': {**SIDE_OFF, **SIDE_HANG, **side_scratch(15)}},
    'scratch2': {'down': {**mirror(ARM_OFF), **mirror(scratch(15))}, 'up': {**ARM_OFF, **scratch(15)},
                 'right': {**SIDE_OFF, **SIDE_HANG, **side_scratch(16)}},
    'fan': {'down': mirror(fan(0)), 'up': fan(0), 'right': side_fan(0)},
    'fan2': {'down': mirror(fan(-1)), 'up': fan(-1), 'right': side_fan(1)},
    'hug': {'down': hug(25), 'up': ELBOWS, 'right': side_hug(26)},
    'hug2': {'down': hug(24), 'up': ELBOWS, 'right': side_hug(25)},
    'umbrella': {'down': mirror(umbrella()), 'up': umbrella(), 'right': side_fan(0)},
}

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
