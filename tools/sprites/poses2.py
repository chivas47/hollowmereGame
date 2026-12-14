# 181b2: the 12 idle poses on the 16 x 32 sheet (art/person2), as ops on the standing frame (person.py pose_frame), so
# every outfit worn on the body moves with its arm. Coordinates are frame space (16 x 32, the feet at (8, 32)); the
# arms facing you are columns 2-3 and 12-13, sleeves rows 16-18, forearms 19-21, hands 22-23; from the side the near
# arm hangs over the torso (columns 5-8) and the face looks right.
#
# Each pose is drawn for one arm facing you (the person's left: columns 12-13) and mirrored for the back view (the same
# arm, now on the left), the lit and shaded sides swapped. A raised arm stays within column 13 below the collar (row 14),
# so the broad body type (a pixel wider each side there) still fits the frame. Hair and face pixels under a raised arm
# are taken out of those parts in that frame (person.py), so a hand at the head is in front of the hair.
#
# Pixels: (x, y, kind, tone): kind C the shirt (the sleeve), S skin, P trousers; tone a grey (240 lit, 255, 205, 160).
W = 16
SRC = {'down': {'C': (12, 17), 'S': (12, 19), 'P': (9, 22)}, 'up': {'C': (3, 17), 'S': (3, 19), 'P': (6, 22)},
       'right': {'C': (9, 17), 'S': (7, 20), 'P': (8, 22)}}

def ops(view, pts):
    """Pixels -> ('move', src, [(x, y, tone)]) ops, one per kind, each pixel taking its kind's layer from SRC."""
    out = {}
    for x, y, k, t in pts: out.setdefault(k, []).append((x, y, t))
    return [('move', SRC[view][k], out[k]) for k in out]

def flip(pts):   # the back view: mirrored, lit and shaded sides swapped
    sw = {205: 240, 240: 205}
    return [(W - 1 - x, y, k, sw.get(t, t)) for x, y, k, t in pts]

def flip_xy(qs): return [(W - 1 - x, y) for x, y in qs]

ARM = [(x, y) for x in (12, 13) for y in range(16, 24)]        # the arm facing you, sleeve to hand
FOREARM = [(x, y) for x in (12, 13) for y in range(19, 24)]    # below the sleeve's hem
def col2(x, y0, y1, k, a, b):   # a two-wide upright stretch, rows y0..y1
    return [p for y in range(y0, y1 + 1) for p in ((x, y, k, a), (x + 1, y, k, b))]
def hand(x, y):   # two by two, lit at the top left
    return [(x, y, 'S', 240), (x + 1, y, 'S', 255), (x, y + 1, 'S', 255), (x + 1, y + 1, 'S', 205)]

def raised(hem, hx, hy):
    """The arm up beside the head: the sleeve from the shoulder up to its hem (row hem), the bare forearm above it, the
    hand at (hx, hy). Below the collar it stays in column 13."""
    return ([(12, 14, 'C', 255), (13, 14, 'C', 205), (13, 15, 'C', 205)] + col2(13, hem + 1, 13, 'C', 255, 205) +
            [(13, hem, 'C', 205), (14, hem, 'C', 160)] + col2(13, hy + 2, hem - 1, 'S', 255, 205) + hand(hx, hy))

def folded(hx, hy):
    """The forearm folded up in front of the upper arm (the sleeve's hem still at the elbow, row 18), the hand at (hx, hy)."""
    return col2(12, hy + 2, 17, 'S', 255, 205) + hand(hx, hy)

def front(arm_off, pts, both=False):
    """down and up ops for one arm (or both, the second mirrored onto the other side)."""
    d = [('erase', arm_off + (flip_xy(arm_off) if both else []))] + ops('down', pts + (flip(pts) if both else []))
    u = [('erase', flip_xy(arm_off) + (arm_off if both else []))] + ops('up', flip(pts) + (pts if both else []))
    return {'down': d, 'up': u}

# From the side: the hanging near arm taken off (the torso filled in where it was), then put back as the pose has it.
SIDE_OFF = ops('right', [(x, y, 'C', 240 if x == 5 else 255) for x in (5, 6, 7, 8) for y in range(15, 21)] +
               [(x, 21, 'C', 205) for x in (5, 6, 7, 8)] + [(6, 22, 'P', 240), (7, 22, 'P', 255), (6, 23, 'P', 255), (7, 23, 'P', 255)])
UPPER = [p for y in (15, 16, 17) for p in ((5, y, 'C', 160), (6, y, 'C', 240), (7, y, 'C', 255), (8, y, 'C', 160))] + \
        [(5, 18, 'C', 160), (6, 18, 'C', 205), (7, 18, 'C', 205), (8, 18, 'C', 160)]   # the sleeve hanging to the elbow
def side(pts, upper=True, gold=None):
    return SIDE_OFF + ops('right', (UPPER if upper else []) + pts) + ([('gold', gold)] if gold else [])
def up_back(hem_y, hx, hy):
    """From the side, the near arm up the back of the head: the sleeve from the shoulder back and up, the forearm up
    behind the ear, the hand at (hx, hy)."""
    sl = [(5, 15, 'C', 160), (6, 15, 'C', 240), (5, 14, 'C', 240), (6, 14, 'C', 255), (4, 13, 'C', 240), (5, 13, 'C', 205)]
    sl += col2(3, hem_y + 1, 12, 'C', 240, 205) + [(3, hem_y, 'C', 205), (4, hem_y, 'C', 160)]
    return sl + col2(3, hy + 2, hem_y - 1, 'S', 240, 205) + hand(hx, hy)

FAN_SIDE = lambda hx, hy: [(8, 18, 'S', 255), (9, 17, 'S', 255), (9, 16, 'S', 205), (10, 16, 'S', 255), (10, 15, 'S', 205),
                           (11, 15, 'S', 255), (11, 14, 'S', 205)] + col2(11, hy + 2, 13, 'S', 255, 205) + hand(hx, hy)
FOREARM_SIDE = [(7, 19, 'S', 240), (8, 19, 'S', 255), (9, 19, 'S', 255), (7, 20, 'S', 205), (8, 20, 'S', 205), (9, 20, 'S', 205)]

def _hug(hy):
    pts = [(x, 18, 'S', 205) for x in range(4, 12)] + [(x, 19, 'S', 240 if x < 6 else 255) for x in range(4, 12)] + \
          [(12, hy, 'S', 255), (13, hy, 'S', 205), (12, hy + 1, 'S', 205), (13, hy + 1, 'S', 205),
           (2, hy, 'S', 240), (3, hy, 'S', 255), (2, hy + 1, 'S', 205), (3, hy + 1, 'S', 205)]
    off = FOREARM + flip_xy(FOREARM)
    return {'down': [('erase', off)] + ops('down', pts), 'up': [('erase', off)]}

POSE_OPS2 = {
    # both arms up beside the head, the hands over it
    'stretch': {**front(ARM, raised(11, 12, 3), both=True), 'right': []},
    # the forearm brought across the waist, the wrist turned up to read a watch (gold); from behind, the forearm gone forward
    'watch': {'down': [('erase', FOREARM)] + ops('down', [(13, 19, 'S', 205), (10, 19, 'S', 240), (11, 19, 'S', 240), (12, 19, 'S', 255),
                                                          (10, 20, 'S', 205), (11, 20, 'S', 205), (12, 20, 'S', 205)] + hand(8, 18)) + [('gold', (10, 19))],
              'up': [('erase', flip_xy(FOREARM))],
              'right': side(FOREARM_SIDE + [(10, 18, 'S', 255), (10, 19, 'S', 205)] + hand(11, 17), gold=(10, 18))},
    # a hand up at the hat's brim; from the side, up the back of the head
    'hathold': {**front(ARM, raised(11, 13, 4)), 'right': side(up_back(10, 3, 5), upper=False)},
    # a wave, the hand tipping in and out (only facing you or away: they turn to wave)
    'wave': {**front(ARM, raised(12, 13, 8)), 'right': []},
    'wave2': {**front(ARM, raised(12, 12, 7)), 'right': []},
    # an umbrella's handle at shoulder height: the forearm up in front of the upper arm; from the side, the forearm
    # forward from the elbow to a fist in front of the chest
    'umbrella': {**front(FOREARM, folded(12, 13)), 'right': side(FOREARM_SIDE + [(10, 18, 'S', 255), (10, 19, 'S', 205)] + hand(11, 17))},
    # the elbow out, the fingers at the side of the head (from the side, the back of it), up and down
    'scratch': {**front(ARM, raised(11, 12, 7)), 'right': side(up_back(11, 3, 8), upper=False)},
    'scratch2': {**front(ARM, raised(11, 12, 6)), 'right': side(up_back(11, 3, 7), upper=False)},
    # a hand flapped at the cheek on a hot day: at the face, then flicked out
    'fan': {**front(FOREARM, folded(11, 11)), 'right': side(FAN_SIDE(12, 11))},
    'fan2': {**front(FOREARM, folded(13, 11)), 'right': side(FAN_SIDE(13, 10))},
    # the arms wrapped round in the cold, the hands rubbing the upper arms (from behind, the forearms gone forward)
    'hug': {**_hug(16), 'right': side(FOREARM_SIDE + hand(10, 17))},
    'hug2': {**_hug(17), 'right': side(FOREARM_SIDE + hand(10, 18))},
}
# ---------------- a child (body-child.png): the head 5 rows lower, arms at columns 3-4 and 11-12 ----------------
# sleeves rows 20-22, forearms 23-24, hands 25; from the side the near arm hangs at columns 5-8 from the shoulder (7, 20)
# to the hand (rows 25-26). No watch and no umbrella (a child wears a hood), as on the 16 x 20 sheet.
KSRC = {'down': {'C': (11, 21), 'S': (11, 23), 'P': (8, 25)}, 'up': {'C': (4, 21), 'S': (4, 23), 'P': (7, 25)},
        'right': {'C': (4, 21), 'S': (7, 24), 'P': (6, 25)}}
def kops(view, pts):
    out = {}
    for x, y, k, t in pts: out.setdefault(k, []).append((x, y, t))
    return [('move', KSRC[view][k], out[k]) for k in out]
KARM = [(x, y) for x in (11, 12) for y in range(20, 26)]
KFORE = [(x, y) for x in (11, 12) for y in range(23, 26)]
def kraised(hem, hx, hy):
    return ([(11, 19, 'C', 255), (12, 19, 'C', 205), (12, 20, 'C', 205)] + col2(12, hem + 1, 18, 'C', 255, 205) +
            [(12, hem, 'C', 205), (13, hem, 'C', 160)] + col2(12, hy + 2, hem - 1, 'S', 255, 205) + hand(hx, hy))
def kfolded(hx, hy): return col2(11, hy + 2, 22, 'S', 255, 205) + hand(hx, hy)
def kfront(arm_off, pts, both=False):
    d = [('erase', arm_off + (flip_xy(arm_off) if both else []))] + kops('down', pts + (flip(pts) if both else []))
    u = [('erase', flip_xy(arm_off) + (arm_off if both else []))] + kops('up', flip(pts) + (pts if both else []))
    return {'down': d, 'up': u}
KSIDE_OFF = kops('right', [(x, y, 'C', 240 if x == 5 else 255) for x in (5, 6, 7, 8) for y in range(20, 24)] +
                 [(x, 24, 'C', 205) for x in (5, 6, 7, 8)] + [(6, 25, 'P', 240), (7, 25, 'P', 255), (6, 26, 'P', 255), (7, 26, 'P', 255)])
KUPPER = [p for y in (20, 21) for p in ((5, y, 'C', 160), (6, y, 'C', 240), (7, y, 'C', 255), (8, y, 'C', 160))] + \
         [(5, 22, 'C', 160), (6, 22, 'C', 205), (7, 22, 'C', 205), (8, 22, 'C', 160)]
def kside(pts, upper=True): return KSIDE_OFF + kops('right', (KUPPER if upper else []) + pts)
def kup_back(hem_y, hx, hy):
    sl = [(5, 20, 'C', 160), (6, 20, 'C', 240), (5, 19, 'C', 240), (6, 19, 'C', 255), (4, 18, 'C', 240), (5, 18, 'C', 205)]
    sl += col2(3, hem_y + 1, 17, 'C', 240, 205) + [(3, hem_y, 'C', 205), (4, hem_y, 'C', 160)]
    return sl + col2(3, hy + 2, hem_y - 1, 'S', 240, 205) + hand(hx, hy)
KFAN_SIDE = lambda hx, hy: [(8, 22, 'S', 255), (9, 21, 'S', 255), (9, 20, 'S', 205), (10, 20, 'S', 255), (10, 19, 'S', 205)] + \
                           col2(10, hy + 2, 18, 'S', 255, 205) + hand(hx, hy)
KFORE_SIDE = [(7, 23, 'S', 240), (8, 23, 'S', 255), (9, 23, 'S', 255), (7, 24, 'S', 205), (8, 24, 'S', 205), (9, 24, 'S', 205)]
def _khug(hy):
    pts = [(x, 22, 'S', 205) for x in range(5, 11)] + [(x, 23, 'S', 240 if x < 7 else 255) for x in range(5, 11)] + \
          [(11, hy, 'S', 255), (12, hy, 'S', 205), (11, hy + 1, 'S', 205), (12, hy + 1, 'S', 205),
           (3, hy, 'S', 240), (4, hy, 'S', 255), (3, hy + 1, 'S', 205), (4, hy + 1, 'S', 205)]
    off = KFORE + flip_xy(KFORE)
    return {'down': [('erase', off)] + kops('down', pts), 'up': [('erase', off)]}
NONE = {'down': [], 'up': [], 'right': []}
CHILD_OPS2 = {
    'stretch': {**kfront(KARM, kraised(16, 11, 8), both=True), 'right': []},
    'watch': NONE,
    'hathold': {**kfront(KARM, kraised(16, 12, 9)), 'right': kside(kup_back(15, 3, 10), upper=False)},
    'wave': {**kfront(KARM, kraised(17, 12, 13)), 'right': []},
    'wave2': {**kfront(KARM, kraised(17, 11, 12)), 'right': []},
    'umbrella': NONE,
    'scratch': {**kfront(KARM, kraised(16, 11, 12)), 'right': kside(kup_back(16, 3, 13), upper=False)},
    'scratch2': {**kfront(KARM, kraised(16, 11, 11)), 'right': kside(kup_back(16, 3, 12), upper=False)},
    'fan': {**kfront(KFORE, kfolded(10, 16)), 'right': kside(KFAN_SIDE(11, 16))},
    'fan2': {**kfront(KFORE, kfolded(12, 16)), 'right': kside(KFAN_SIDE(12, 15))},
    'hug': {**_khug(20), 'right': kside(KFORE_SIDE + hand(9, 21))},
    'hug2': {**_khug(21), 'right': kside(KFORE_SIDE + hand(9, 22))},
}

# the umbrella pose's hand, from the feet (render/weatherwear.js): the fist's top-right pixel facing you, from the side
# the fist's front
UMBRELLA2 = {'down': [13 - 8, 13 - 32], 'up': [2 - 8, 13 - 32], 'right': [12 - 8, 17 - 32], 'left': [3 - 8, 17 - 32]}
