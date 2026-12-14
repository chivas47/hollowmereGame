# 182b: the 12 idle poses on the 32 x 40 chibi sheet (art/person3), as ops on the standing frame (person.py pose_frame),
# like poses2.py at 16 x 32: every outfit worn on the body moves with its arm. Frame space: 32 x 40, the feet at (16, 40).
#
# Facing you the arm drawn is the person's left (columns 21-22: sleeve rows 30-32, the hand row 33, an inner line at
# column 20); the back view is it mirrored (columns 9-10), lit and shaded sides swapped. From the side the near arm
# hangs at columns 14-16 (sleeve rows 30-32, the hand row 33). A child (body-child.png) has the same head 4 rows lower
# and the arms a row shorter: columns 20-21 facing you, sleeve rows 34-35, the hand row 36.
#
# Chibi arms are short: a raised hand reaches the ear, not the top of the head. What a pose raises above the collar
# becomes the reach part, drawn over the head (person.py split_reach), so a hand at the ear is in front of the hair.
#
# Pixels: (x, y, kind, tone): kind C the shirt (the sleeve), S skin, P trousers; tone a grey (240 lit, 255, 205, 160).
W = 32

def col2(x, y0, y1, k, a, b):   # a two-wide upright stretch, rows y0..y1
    return [p for y in range(y0, y1 + 1) for p in ((x, y, k, a), (x + 1, y, k, b))]
def hand(x, y):   # two by two, lit at the top left
    return [(x, y, 'S', 240), (x + 1, y, 'S', 255), (x, y + 1, 'S', 255), (x + 1, y + 1, 'S', 205)]
def flip(pts):   # the back view: mirrored, lit and shaded sides swapped
    sw = {205: 240, 240: 205}
    return [(W - 1 - x, y, k, sw.get(t, t)) for x, y, k, t in pts]
def flip_xy(qs): return [(W - 1 - x, y) for x, y in qs]

class Body:
    """One body's arm: ax its inner column facing you, top the sleeve's first row, hr the hand's row, src where each
    kind's layer is found per view, side: the near arm's columns from the side."""
    def __init__(s, ax, top, hr, src, side):
        s.ax, s.top, s.hr, s.src, s.side = ax, top, hr, src, side
        s.arm = [(x, y) for x in (ax, ax + 1) for y in range(top, hr + 1)]
        s.fore = [(x, y) for x in (ax, ax + 1) for y in (hr - 1, hr)]
    def ops(s, view, pts):
        out = {}
        for x, y, k, t in pts: out.setdefault(k, []).append((x, y, t))
        return [('move', s.src[view][k], out[k]) for k in out]
    def front(s, off, pts, both=False):
        d = [('erase', off + (flip_xy(off) if both else []))] + s.ops('down', pts + (flip(pts) if both else []))
        u = [('erase', flip_xy(off) + (off if both else []))] + s.ops('up', flip(pts) + (pts if both else []))
        return {'down': d, 'up': u}
    def raised(s, hx, hy, reach=2):
        """The arm out and up beside the head: the sleeve stepping out from the shoulder, the forearm upright, the hand
        at (hx, hy)."""
        a, t = s.ax, s.top
        sleeve = [(a, t, 'C', 255), (a + 1, t, 'C', 205), (a + 1, t - 1, 'C', 255), (a + 2, t - 1, 'C', 205),
                  (a + 2, t - 2, 'C', 255), (a + 3, t - 2, 'C', 160)]
        return sleeve + col2(a + 2, hy + 2, t - 3, 'S', 255, 205) + hand(hx, hy)
    def folded(s, hx, hy):
        """The forearm folded up in front of the upper arm, the hand at (hx, hy)."""
        return col2(s.ax, hy + 2, s.hr - 2, 'S', 255, 205) + hand(hx, hy)
    # from the side
    def side_off(s):
        x0, x1 = s.side
        pts = [(x, y, 'C', 240 if x == x0 - 1 else 255) for x in range(x0 - 1, x1 + 2) for y in range(s.top + 1, s.hr + 1)]
        return s.ops('right', pts)
    def upper(s):   # the sleeve hanging to the elbow, a deep line each side
        x0, x1 = s.side
        return [p for y in (s.top, s.top + 1) for p in [(x0 - 1, y, 'C', 160)] + [(x, y, 'C', (240, 255, 205)[min(2, x - x0)]) for x in range(x0, x1 + 1)] + [(x1 + 1, y, 'C', 160)]]
    def sideops(s, pts, upper=True, gold=None):
        return s.side_off() + s.ops('right', (s.upper() if upper else []) + pts) + ([('gold', gold)] if gold else [])
    def up_back(s, hx, hy):
        """From the side, the near arm up the back of the head: the sleeve back and up from the shoulder, the hand at (hx, hy)."""
        x0, t = s.side[0], s.top
        sl = [(x0, t, 'C', 255), (x0 + 1, t, 'C', 205), (x0 - 1, t - 1, 'C', 240), (x0, t - 1, 'C', 205),
              (x0 - 2, t - 2, 'C', 240), (x0 - 1, t - 2, 'C', 205)]
        return sl + col2(x0 - 3, hy + 2, t - 3, 'S', 240, 205) + hand(hx, hy)
    def forward(s, hx, hy):
        """From the side, the forearm forward from the elbow to a fist at (hx, hy)."""
        x1, r = s.side[1], s.hr - 1
        return [(x, r, 'S', 255) for x in range(x1, hx)] + [(x, r + 1, 'S', 205) for x in range(x1, hx)] + hand(hx, hy)
    def hug(s, hy):
        a = s.ax
        band = [(x, s.hr - 1, 'S', 255 if x < 16 else 205) for x in range(W - a, a)] + [(x, s.hr, 'S', 205) for x in range(W - a, a)]
        pts = band + hand(a, hy) + [(W - 1 - x, y, k, t) for x, y, k, t in hand(a, hy)]
        off = s.fore + flip_xy(s.fore)
        return {'down': [('erase', off)] + s.ops('down', pts), 'up': [('erase', off)]}

ADULT = Body(21, 30, 33, {'down': {'C': (21, 30), 'S': (21, 33), 'P': (13, 35)}, 'up': {'C': (10, 30), 'S': (10, 33), 'P': (13, 35)},
                          'right': {'C': (15, 31), 'S': (14, 33), 'P': (13, 35)}}, (14, 16))
CHILD = Body(20, 34, 36, {'down': {'C': (20, 34), 'S': (20, 36), 'P': (13, 37)}, 'up': {'C': (11, 34), 'S': (11, 36), 'P': (13, 37)},
                          'right': {'C': (15, 34), 'S': (14, 36), 'P': (13, 37)}}, (14, 15))

def poses(B, dy, child=False):
    a = B.ax
    none = {'down': [], 'up': [], 'right': []}
    return {
        # both arms up beside the head, the hands at the ears
        'stretch': {**B.front(B.arm, B.raised(a + 2, 22 + dy), both=True), 'right': []},
        # the forearm across the waist, the wrist turned up to read a watch (gold); from behind, the forearm gone forward
        'watch': none if child else {
            'down': [('erase', B.fore)] + B.ops('down', [(x, 32, 'S', 255) for x in range(18, 22)] + [(x, 33, 'S', 205) for x in range(18, 22)] + hand(16, 31)) + [('gold', (19, 32))],
            'up': [('erase', flip_xy(B.fore))],
            'right': B.sideops(B.forward(19, 31), gold=(18, 32))},
        # a hand up at the hat's brim; from the side, up the back of the head
        'hathold': {**B.front(B.arm, B.raised(a + 1, 20 + dy)), 'right': B.sideops(B.up_back(B.side[0] - 4, 22 + dy), upper=False)},
        # a wave, the hand tipping in and out (only facing you or away: they turn to wave)
        'wave': {**B.front(B.arm, B.raised(a + 2, 23 + dy)), 'right': []},
        'wave2': {**B.front(B.arm, B.raised(a + 3, 22 + dy)), 'right': []},
        # an umbrella's handle at shoulder height, the forearm up in front of the upper arm; from the side a fist in front of the chest
        'umbrella': none if child else {**B.front(B.fore, B.folded(a, 28)), 'right': B.sideops(B.forward(18, 30))},
        # the elbow out, the fingers at the side of the head (from the side, the back of it), up and down
        'scratch': {**B.front(B.arm, B.raised(a + 1, 23 + dy)), 'right': B.sideops(B.up_back(B.side[0] - 4, 24 + dy), upper=False)},
        'scratch2': {**B.front(B.arm, B.raised(a + 1, 22 + dy)), 'right': B.sideops(B.up_back(B.side[0] - 4, 23 + dy), upper=False)},
        # a hand flapped at the chin on a hot day: at the face, then flicked out
        'fan': {**B.front(B.fore, B.folded(a - 1, B.hr - 5)), 'right': B.sideops(B.forward(B.side[1] + 2, B.hr - 5))},
        'fan2': {**B.front(B.fore, B.folded(a + 1, B.hr - 6)), 'right': B.sideops(B.forward(B.side[1] + 3, B.hr - 6))},
        # the arms wrapped round in the cold, the hands rubbing the upper arms (from behind, the forearms gone forward)
        'hug': {**B.hug(B.top), 'right': B.sideops(B.forward(B.side[1] + 2, B.hr - 2))},
        'hug2': {**B.hug(B.top + 1), 'right': B.sideops(B.forward(B.side[1] + 2, B.hr - 1))},
    }

POSE_OPS2 = poses(ADULT, 0)
CHILD_OPS2 = poses(CHILD, 4, child=True)
# the umbrella pose's hand, from the feet (render/weatherwear.js): the fist's top-right pixel facing you, from the side
# its front
UMBRELLA2 = {'down': [22 - 16, 28 - 40], 'up': [9 - 16, 28 - 40], 'right': [19 - 16, 30 - 40], 'left': [12 - 16, 30 - 40]}
