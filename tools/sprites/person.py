# Builds assets/sprites/person.png and src/data/personSheet.js (v222), the farmer and every neighbour:
#   python3 tools/sprites/person.py assets/sprites/person.png src/data/personSheet.js [preview.png]
#
# A person is built from PARTS, each drawn once here and each its own set of bands on the sheet:
#   body         head, hands, the plain shirt, trousers and shoes (always drawn)
#   body:child   a child's body (v223): the same head, CHILD_DY rows lower, on a short body; the head's parts (hair,
#                glasses, hat) are the adult ones drawn CHILD_DY lower (PERSON.bodies), so every style fits a child
#   outfit:<k>   drawn over the body: a dress, a coat, overalls, an apron, a cardigan (v224, in the acc colour)
#   gear:<k>     carried over the body and outfit (v224): a satchel on a strap, in the bag colour
#   arms:<k>     134c: the arms, worked out from the body's own hands: short sleeves (the forearm above each hand bare)
#                and mittens (the hands in the scarf colour, a knitted set)
#   hair:<k>     hair styles (hair:<k>@hat is the same style trimmed to sit under a hat)
#   beard:<k>    beards, in the hair colour
#   extra:<k>    small extras over the head and neck: glasses, a scarf (v224, in the scarf colour)
#   hat:<k>      hats (data/clothing.js style), crown in the hat colour, band in the band colour
# A look (data/people.js lookOf) names one style per part; render/sprites.js draws the bands of those parts in this
# order, each tinted to its colour. To add a style: draw it in the right PARTS table below, run this script, and give
# it a label in src/data/people.js. Nothing else changes: the sheet's layout is written to src/data/personSheet.js.
#
# Layout: frames 16 wide and 20 tall, columns down, up, left, right (stand, step a, pass, step b), then one seated
# frame per direction. Left is right mirrored in both poses.
# One 20 px band per part and colour layer, named "<part>|<layer>" (layers: skin, shoes, pants, shirt, hair, beard,
# hat, band, acc, scarf, bag, ink). Tinted layers are grey: 255 the colour, 205 its shade, 160 its deep shade, 105 the outline;
# ink is drawn as is. Fixed points the code relies on, from the feet at (8, 20): the down eyes at x 6 and 9 and the
# side eye at x 10 (5 facing left) on rows 9 and 10 (drawBlink), the hand near (12, 15) facing right (doings.js).
#
# Art is drawn in person space, 16x16 with the feet at (8, 16) as before; TOP rows of headroom above it hold hats.
# Letters: upper case the colour, lower case its shade, the third letter its deep shade:
#   S s z skin   F f shoes   P p q pants   C c k shirt   H h j hair (beard: B b)   A a n hat   N m hat band
#   X x acc (aprons, cardigans)   V v w scarf   L l g bag   ink: E eye, R cheek, G shine, Y brass, O spectacle frame, W glint, U button, D a soft shadow
# Walking, the head and body bob down a pixel on the step frames.
import hashlib, json, sys
from PIL import Image

W, TOP = 16, 4
H = 16 + TOP
TONE = {'S': ('skin', 255), 's': ('skin', 205), 'z': ('skin', 160), 'F': ('shoes', 255), 'f': ('shoes', 170),
        'P': ('pants', 255), 'p': ('pants', 205), 'q': ('pants', 160), 'C': ('shirt', 255), 'c': ('shirt', 205),
        'k': ('shirt', 160), 'H': ('hair', 255), 'h': ('hair', 205), 'j': ('hair', 155), 'B': ('beard', 255),
        'b': ('beard', 200), 'A': ('hat', 255), 'a': ('hat', 205), 'n': ('hat', 150), 'N': ('band', 255),
        'm': ('band', 190), 'X': ('acc', 255), 'x': ('acc', 210), 'V': ('scarf', 255), 'v': ('scarf', 205),
        'w': ('scarf', 160), 'L': ('bag', 255), 'l': ('bag', 200), 'g': ('bag', 150)}
INK = {'E': (43, 33, 26, 255), 'R': (226, 112, 104, 90), 'G': (255, 255, 255, 90), 'Y': (233, 196, 106, 255),
       'O': (176, 146, 96, 255), 'W': (255, 255, 255, 150), 'U': (58, 47, 40, 170), 'D': (0, 0, 0, 45)}
UNDER = {'E': 'skin', 'R': 'skin'}   # ink that sits on a tinted pixel (the eye and cheek are on the face)
LAYER_ORDER = ['skin', 'shoes', 'pants', 'shirt', 'acc', 'scarf', 'bag', 'hair', 'beard', 'hat', 'band', 'ink']
SHADOW = (0, 0, 0, 64)

# ---------------- the body: one drawing per view and step, rows 2 to 14 of person space ----------------
HEAD = {   # v-sprites: lit from the top left, so the right cheek, ear and jaw take the shade
  'down': [
    '.....SSSSSS.....',
    '....SSSSSSSs....',
    '....SSSSSSSs....',
    '....SSESSESs....',
    '...sSSESSESss...',
    '....sSRSSRss....',
    '.....zsSSsz.....',
  ],
  'up': [
    '.....SSSSSS.....',
    '....SSSSSSSs....',
    '....SSSSSSSs....',
    '....SSSSSSSs....',
    '...sSSSSSSSss...',
    '....sSSSSSss....',
    '.....zsssss.....',
  ],
  'right': [
    '.....SSSSS......',
    '....SSSSSSS.....',
    '....SSSSSSSS....',
    '....SSSSSSES....',
    '....SzSSSSESS...',
    '....sSSSSRSs....',
    '.....zssSss.....',
  ],
}
# Steps (columns per view): stand, step a, pass (legs together), step b; a walk plays a, pass, b, pass.
# rows 9 to 11: shoulders, arms and hands; the near arm lit, the far one in shade, a soft fold under the collar
TORSO = {
  'down': [[
    '...cCCCzzCCck...',
    '...CcCCCCCCck...',
    '...SkCCCCCckS...',
  ], [
    '...cCCCzzCCck...',
    '...SCCCCCCCck...',
    '....kCCCCCckS...',
  ], [
    '...cCCCzzCCck...',
    '...CcCCCCCCck...',
    '...SkCCCCCckS...',
  ], [
    '...cCCCzzCCck...',
    '...CcCCCCCCcS...',
    '...SkCCCCCck....',
  ]],
  'up': [[
    '...cCCCCCCCck...',
    '...CcCCkkCCck...',
    '...SkCCCCCckS...',
  ], [
    '...cCCCCCCCck...',
    '...CcCCkkCCcS...',
    '...SkCCCCCck....',
  ], [
    '...cCCCCCCCck...',
    '...CcCCkkCCck...',
    '...SkCCCCCckS...',
  ], [
    '...cCCCCCCCck...',
    '...SCCCkkCCck...',
    '....kCCCCCckS...',
  ]],
  'right': [[
    '.....cCCCCk.....',
    '.....cCCcCk.....',
    '.....kcccSk.....',
  ], [
    '.....cCCCCk.....',
    '.....cCCCcCc....',
    '.....kccck.S....',
  ], [
    '.....cCCCCk.....',
    '.....cCCcCk.....',
    '.....kcccSk.....',
  ], [
    '.....cCCCCk.....',
    '....cCcCCCk.....',
    '....Skccck......',
  ]],
}
# rows 12 to 14: hips, legs and shoes; the far leg in shade
SIT_TORSO = {
  'down': ['...cCCCzzCCck...', '...CcCCCCCCck...', '....SkCCCCkS....'],
  'up': ['...cCCCCCCCck...', '...CcCCkkCCck...', '....SkCCCCkS....'],
  'right': ['.....cCCCCk.....', '.....cCCcCk.....', '.....kccSck.....'],
}
LEGS = {
  'down': [[
    '....pPPPPPpq....',
    '.....PPqqPp.....',
    '.....FF..Ff.....',
  ], [
    '....pPPPPPpq....',
    '.....PPq.fF.....',
    '.....FF.........',
  ], [
    '....pPPPPPpq....',
    '......PPPp......',
    '......FFFf......',
  ], [
    '....pPPPPPpq....',
    '.....Ff.qPp.....',
    '.........Ff.....',
  ]],
  'right': [[
    '.....pPPPPq.....',
    '......pPPq......',
    '......fFFFf.....',
  ], [
    '.....pPPPPq.....',
    '.....qp..PP.....',
    '....ff....FFf...',
  ], [
    '.....pPPPPq.....',
    '......pPPq......',
    '.....fFFfFf.....',
  ], [
    '.....pPPPPq.....',
    '.....PP..pq.....',
    '....FF....ffF...',
  ]],
}
LEGS['up'] = [[r.replace('qq', 'pp') for r in step] for step in LEGS['down']]

# Seated legs: knees angle forward and the lower legs hang to the floor.
SIT_LEGS = {
  'down': ['....pPPPPPpq....', '...pPP....PPp...', '...PP......PP...', '...fF......Ff...'],
  'up': ['....pPPPPPpq....', '...pPP....PPp...', '...PP......PP...', '...fF......Ff...'],
  'right': ['.....pPPPPq.....', '......pPPPPp....', '..........Pp....', '..........Ff....'],
}
SIT_CHILD = {
  'down': ['....SCCkkCCS....', '...pPP....PPp...', '...PP......PP...', '...fF......Ff...'],
  'up': ['....SCCkkCCS....', '...pPP....PPp...', '...PP......PP...', '...fF......Ff...'],
  'right': ['......SCCS......', '......pPPq......', '.........Pp.....', '.........Ff.....'],
}

def body(d, step, seated=False):
    if seated:
      return {'pieces': [(HEAD[d], 4), (SIT_TORSO[d], 11), (SIT_LEGS[d], 11)]}
    return {'rows': HEAD[d] + TORSO[d][step] + LEGS[d][step], 'y': 2}

# v223: a child (Pip): the adult head on a body of four rows (shoulders, hands, shorts, shoes), so the head is about
# two thirds of the height. It does not bob, and nothing but the head's parts is drawn over it (no beards or outfits).
CHILD_DY = 2
CHILD = {
  'down': [[
    '....cCCkkCCc....',
    '....SCCCCCCS....',
    '.....pPqqPp.....',
    '.....fF..Ff.....',
  ], [
    '....cCCkkCCc....',
    '....cCCCCCCS....',
    '.....pP..fF.....',
    '.....fF.........',
  ], [
    '....cCCkkCCc....',
    '....SCCCCCCc....',
    '.....Ff..Pp.....',
    '.........Ff.....',
  ]],
  'up': [[
    '....cCCCCCCc....',
    '....SCCkkCCS....',
    '.....pPppPp.....',
    '.....fF..Ff.....',
  ], [
    '....cCCCCCCc....',
    '....cCCkkCCS....',
    '.....pP..fF.....',
    '.....fF.........',
  ], [
    '....cCCCCCCc....',
    '....SCCkkCCc....',
    '.....Ff..Pp.....',
    '.........Ff.....',
  ]],
  'right': [[
    '......kCCc......',
    '......kcSc......',
    '......pPPq......',
    '......fFFf......',
  ], [
    '......kCCc......',
    '......kCcS......',
    '.....pP..q......',
    '....fF...fF.....',
  ], [
    '......kCCc......',
    '.....Skccc......',
    '......pPPq......',
    '.....fFfFf......',
  ]],
}

for _d, _pass in (('down', ['.....pPPPp......', '.....fFFFf......']), ('up', ['.....pPPPp......', '.....fFFFf......']),
                  ('right', ['......pPPq......', '.....fFFfFf.....'])):
    CHILD[_d].insert(2, CHILD[_d][0][:2] + _pass)

def child(d, step, seated=False):
    if seated:
        return {'pieces': [(HEAD[d], 6), (SIT_CHILD[d], 12)]}
    return {'rows': HEAD[d] + CHILD[d][step], 'y': 2 + CHILD_DY}

# ---------------- outfits, over the body (rows from y) ----------------
OUTFIT = {
  'dress': {   # the shirt colour down to the knees
    'down': ([['....kCCCCCCk....', '....cCcCCcCc....'],
              ['....kCCCCCCk....', '....cCcCCcCc....'],
              ['....kCCCCCCk....', '....cCcCCcCc....']], 12),
    'up': ([['....kCCCCCCk....', '....cCcCCcCc....']] * 3, 12),
    'right': ([['.....cCCCCk.....', '....cCCcCCk.....'],
               ['.....cCCCCk.....', '....cCCcCCck....'],
               ['.....cCCCCk.....', '...ccCCcCCk.....']], 12),
  },
  'coat': {   # a long coat: lapels, buttons, tails over the hips
    'down': ([['...cCkCzzCkCc...', '...cCCkUUkCCc...', '...SkCCUUCCkS...', '....kCCCCCCk....', '....kCc..cCk....'],
              ['...cCkCzzCkCc...', '...SCCkUUkCCc...', '....kCCUUCCkS...', '....kCCCCCCk....', '....kCc..cCk....'],
              ['...cCkCzzCkCc...', '...cCCkUUkCCS...', '...SkCCUUCCk....', '....kCCCCCCk....', '....kCc..cCk....']], 9),
    'up': ([['...cCCCCCCCCc...', '...cCCCkkCCCc...', '...SkCCCCCCkS...', '....kCCCCCCk....', '....kCCkkCCk....'],
            ['...cCCCCCCCCc...', '...cCCCkkCCCS...', '...SkCCCCCCk....', '....kCCCCCCk....', '....kCCkkCCk....'],
            ['...cCCCCCCCCc...', '...SCCCkkCCCc...', '....kCCCCCCkS...', '....kCCCCCCk....', '....kCCkkCCk....']], 9),
    'right': ([['.....kCCCCc.....', '.....kCCcCU.....', '.....kkccSk.....', '.....kCCCCc.....', '.....kCCc.c.....'],
               ['.....kCCCCc.....', '.....kCCCcCc....', '.....kkcck.S....', '.....kCCCCc.....', '.....kCCc.c.....'],
               ['.....kCCCCc.....', '....cCcCCCk.....', '....Skkcck......', '.....kCCCCc.....', '.....kCCc.c.....']], 9),
  },
  'overalls': {   # a bib and straps in the trousers' colour, brass buttons
    'down': ([['....p......p....', '....pPPPPPPp....', '....qYPPPPYq....']] * 3, 9),
    'up': ([['....p......p....', '.....p....p.....', '....qPPPPPPq....']] * 3, 9),
    'right': ([['.........p......', '........pY......', '......pPPP......']] * 3, 9),
  },
  'cardigan': {   # v224: an open knitted cardigan over the shirt, to the hips, the shirt showing down the front
    'down': ([['...xXX....XXx...', '...xXXX..XXXx...', '...SxXX..XXxS...', '....xXx..xXx....'],
              ['...xXX....XXx...', '...SXXX..XXXx...', '....xXX..XXxS...', '....xXx..xXx....'],
              ['...xXX....XXx...', '...xXXX..XXXS...', '...SxXX..XXx....', '....xXx..xXx....']], 9),
    'up': ([['...xXXXXXXXXx...', '...xXXXxxXXXx...', '...SxXXXXXXxS...', '....xXXXXXXx....'],
            ['...xXXXXXXXXx...', '...xXXXxxXXXS...', '...SxXXXXXXx....', '....xXXXXXXx....'],
            ['...xXXXXXXXXx...', '...SXXXxxXXXx...', '....xXXXXXXxS...', '....xXXXXXXx....']], 9),
    'right': ([['.....xXXXXC.....', '.....xXXxXC.....', '.....xxxxSC.....', '.....xXXXx......'],
               ['.....xXXXXC.....', '.....xXXXxXc....', '.....xxxxx.S....', '.....xXXXx......'],
               ['.....xXXXXC.....', '....xXxXXXC.....', '....Sxxxxx......', '.....xXXXx......']], 9),
  },
  'apron': {   # a work apron in the acc colour (data/people.js APRON unless the look names one)
    'down': ([['.....x....x.....', '.....xXXXXx.....', '.....XXXXXX.....', '.....xXXXXx.....', '......xxxx......']] * 3, 9),
    'up': ([['......x..x......', '.......xx.......', '.....xx..xx.....']] * 3, 9),
    'right': ([['..........x.....', '.........xX.....', '.........XX.....', '.........XXx....', '.........xx.....']] * 3, 9),
  },
}

# ---------------- hair (rows from y; the same for every step) ----------------
SHORT = {
  'down': (['.....hHHHHh.....', '....hHHGGHHh....', '....HHHhh.HH....', '....H......H....'], 2),
  'up': (['.....hHHHHh.....', '....hHHGGHHh....', '....HHHHHHHH....', '....HHhHHhHH....', '....HHHHHHHH....',
          '....hHHHHHHh....', '.....hhhhhh.....'], 2),
  'right': (['.....hHHHHh.....', '....hHHHGGHh....', '....HHHHHHhH....', '....HHHhH.......', '....HH..........',
             '....hH..........', '.....h..........'], 2),
}
HAIR = {
  'short': SHORT,
  'long': {
    'down': (['.....hHHHHh.....', '....hHHGGHHh....', '...HHHHhh.HHH...', '...HH......HH...', '...HH......HH...',
              '...hH......Hh...', '...hHh....hHh...', '...jHh....hHj...', '....j......j....'], 2),
    'up': (['.....hHHHHh.....', '....hHHGGHHh....', '....HHHHHHHH....', '...HHHhHHhHHH...', '...HHHHHHHHHH...',
            '...hHHHHHHHHh...', '...hHHHHHHHHh...', '...jhHHHHHHhj...', '....jhHHHHhj....', '.....jjjjjj.....'], 2),
    'right': (['.....hHHHHh.....', '....hHHHGGHh....', '...HHHHHHHhH....', '...HHHHhH.......', '...HHHH.........',
               '...hHHH.........', '...hHHh.........', '...jHh..........', '....j...........'], 2),
  },
  'bun': {   # short at the front, a bun high at the back
    'down': (['......hHHh......', '.....hHHHHh.....', '....hHHGGHHh....', '....HHHhhHHH....', '....H......H....'], 1),
    'up': (['.....hHHHHh.....', '....hHGHHHHh....', '....hHHHHHHh....', '....HHHhhHHH....', '....HHHHHHHH....',
            '....HHhHHhHH....', '....hHHHHHHh....', '.....hhhhhh.....'], 0),
    'right': (['...hHh..........', '..hHGhhHHHh.....', '...hHHHHGGHh....', '....HHHHHHhH....', '....HHHhH.......',
               '....HH..........', '....hH..........'], 1),
  },
  'ponytail': {
    'down': (['.....hHHHHh.....', '....hHHGGHHh....', '....HHHhh.HH....', '....H......H....'], 2),
    'up': (['.....hHHHHh.....', '....hHHGGHHh....', '....HHHHHHHH....', '....HHhjjhHH....', '....HHHHHHHH....',
            '....hHHHHHHh....', '.....hhHHhh.....', '.......Hh.......', '.......Hh.......', '.......jh.......'], 2),
    'right': (['.....hHHHHh.....', '....hHHHGGHh....', '...hHHHHHHhH....', '..hHHHHhH.......', '..HhHH..........',
               '..Hh.h..........', '..Hh............', '..jh............', '...j............'], 2),
  },
  'curly': {   # a full head of curls, wider and taller
    'down': (['.....hHhHh......', '....hHHGHHHh....', '...hHGHHHHGHh...', '...HHHhHHhHHH...', '...hH......Hh...',
              '...jH......Hj...', '....j......j....'], 1),
    'up': (['.....hHhHh......', '....hHHGHHHh....', '...hHHHHHHHHh...', '...HHhHHHhHHH...', '...HHHHHHHHHH...',
            '...hHHhHHhHHh...', '....hHHHHHHh....', '....jhjhjhjh....'], 1),
    'right': (['.....hHhHh......', '....hHHGHHHh....', '...hHHHHGHHhH...', '...HHhHHHHhHH...', '...hHHHhH.......',
               '...HHh..........', '...hHh..........', '....j...........'], 1),
  },
  'crop': {   # cropped close to the head
    'down': (['.....jhhhhj.....', '....jhHhHhhj....', '....h......h....'], 2),
    'up': (['.....jhhhhj.....', '....jhHhHhhj....', '....hhHhhHhh....', '....hHhhHhhh....', '....hhhhhhhh....',
            '....jhhhhhhj....'], 2),
    'right': (['.....jhhhhj.....', '....jhHhHhhj....', '....hhHhh.hh....', '....hHh.........', '....hh..........'], 2),
  },
  'bald': {   # a ring of hair round the back and over the ears; the scalp shows
    'down': (['....h......h....', '....H......H....'], 4),
    'up': (['....hHHHHHHh....', '....HHhHHhHH....', '....hHHHHHHh....', '.....hhhhhh.....'], 4),
    'right': (['....HHH.........', '....HH..........', '....hH..........', '.....h..........'], 4),
  },
}
# v224: things carried over the body (not drawn on a child's body)
GEAR = {
  'bag': {   # a satchel on a strap over one shoulder, a brass clasp
    'down': (['.....l..........', '......ll........', '........lll.....', '...........LLLl.', '...........LYLg.',
              '...........gggg.'], 9),
    'up': (['..........l.....', '........ll......', '.....lll........', '.lLLL...........', '.gLYL...........',
            '.gggg...........'], 9),
    'right': (['.......l........', '......l.........', '.....l..........', '...LLLl.........', '...LYLg.........',
               '...ggg..........'], 9),
  },
}

# 134c: arms parts are not drawn as tables: frame() finds the body's hands in each frame (ARMS[k] says what to do).
ARMS = {'short': 'the forearm above each hand bare, in skin', 'mittens': 'the hands in the scarf colour'}

HAT_LINE = 4   # under a hat, only hair from this person-space row down shows (hair:<k>@hat)

BEARD = {
  'full': {
    'down': (['....b......b....', '....bBb..bBb....', '.....bBBBBb.....', '......bBBb......'], 6),
    'up': ([], 6),
    'right': (['.........b......', '.......bBBBb....', '........bBb.....'], 7),
  },
  'moustache': {
    'down': (['......bBBb......'], 7),
    'up': ([], 7),
    'right': (['.........BBb....'], 7),
  },
  'goatee': {
    'down': (['......bBBb......', '.......BB.......', '.......bb.......'], 7),
    'up': ([], 7),
    'right': (['..........Bb....', '.........bB.....', '.........b......'], 7),
  },
}

EXTRA = {
  'scarf': {   # v224: wound round the neck, one end hanging, a fringe
    'down': (['....wVVVVVVw....', '.........Vv.....', '.........Vv.....', '.........vw.....'], 9),
    'up': (['....wVVVVVVw....', '......Vv........', '......vw........'], 9),
    'right': (['.....wVVVVw.....', '........Vv......', '........vw......'], 9),
  },
  'glasses': {
    'down': (['.....O.OO.O.....', '.....OWO.WO.....'], 5),
    'up': (['...O........O...'], 5),
    'right': (['......OOOO.O....', '.........OWO....'], 5),
  },
}

# ---------------- hats (data/clothing.js style); rows from y, which may be above the head ----------------
HAT = {
  'straw': {
    'down': (['......aAAa......', '.....aAAGAa.....', '.....mNNNNm.....', '..aAAAAAAAAAAa..', '...nnnnnnnnnn...'], 0),
    'up': (['......aAAa......', '.....aAAAAa.....', '.....mNNNNm.....', '..aAAAAAAAAAAa..', '...nnnnnnnnnn...'], 0),
    'right': (['......aAAa......', '.....aAAGAa.....', '.....mNNNNm.....', '..aAAAAAAAAAAAa.', '...nnnnnnnnnnn..'], 0),
  },
  'cap': {
    'down': (['.....aAAAAa.....', '....aAAGAAAa....', '....aAAAAAAa....', '....nnnnnnnn....'], 0),
    'up': (['.....aAAAAa.....', '....aAAAAAAa....', '....aAAAAAAa....', '....aNNNNNNa....'], 0),
    'right': (['.....aAAAAa.....', '....aAAAGAAa....', '....aAAAAAAAAa..', '.........nnnn...'], 0),
  },
  'beanie': {
    'down': (['.......aa.......', '.....aAAGAa.....', '....aAAAAAAa....', '....aAaAaAaA....', '....mNNNNNNm....'], -1),
    'up': (['.......aa.......', '.....aAAAAa.....', '....aAAAAAAa....', '....aAaAaAaA....', '....mNNNNNNm....'], -1),
    'right': (['......aa........', '.....aAAGAa.....', '....aAAAAAAa....', '....aAaAaAaA....', '....mNNNNNNm....'], -1),
  },
  'garland': {
    'down': (['....AaNAaNAa....', '...a........a...'], 3),
    'up': (['....aAaNAaAa....', '...a........a...'], 3),
    'right': (['....AaNAaNAa....', '...a............'], 3),
  },
  'top': {
    'down': (['.....aAAAAa.....', '.....aAGAAa.....', '.....aAGAAa.....', '.....mNNNNm.....', '...aAAAAAAAAa...', '....nnnnnnnn....'], -3),
    'up': (['.....aAAAAa.....', '.....aAAAAa.....', '.....aAAAAa.....', '.....mNNNNm.....', '...aAAAAAAAAa...', '....nnnnnnnn....'], -3),
    'right': (['.....aAAAAa.....', '.....aAAGAa.....', '.....aAAGAa.....', '.....mNNNNm.....', '...aAAAAAAAAa...', '....nnnnnnnn....'], -3),
  },
  'hood': {   # 134d: a rain hood round the face, a rim in the band colour, drawn over the hair
    'down': (['.....aAAAAa.....', '....aAAGAAAa....', '...aAAAAAAAAa...', '...aANNNNNNAa...', '...aAN....NAa...',
              '...aAN....NAa...', '...naN....Nan...', '....nNa..aNn....'], 1),
    'up': (['.....aAAAAa.....', '....aAAAAAAa....', '...aAAAAAAAAa...', '...aAAAAAAAAa...', '...aAAAAAAAAa...',
            '...aAAAAAAAAa...', '...aAAAAAAAAa...', '...naAAAAAAan...', '....nnnnnnnn....'], 1),
    'right': (['.....aAAAAa.....', '....aAAAGAAa....', '...aAAAAAAANa...', '...aAAAAAANN....', '...aAAAAAN......',
               '...aAAAAAN......', '...naAAAAN......', '....nnaN........'], 1),
  },
  'bucket': {
    'down': (['.....aAAAAa.....', '....aAAGAAAa....', '....mNNNNNNm....', '...aAAAAAAAAa...', '...nnnnnnnnnn...'], 0),
    'up': (['.....aAAAAa.....', '....aAAAAAAa....', '....mNNNNNNm....', '...aAAAAAAAAa...', '...nnnnnnnnnn...'], 0),
    'right': (['.....aAAAAa.....', '....aAAAGAAa....', '....mNNNNNNm....', '...aAAAAAAAAAa..', '...nnnnnnnnnnn..'], 0),
  },
}

# ---------------- 134f: idle poses (frames after the seated ones) ----------------
# A pose is the standing frame with an arm moved, in every band, so the sleeve keeps its own colour (a coat's, a
# cardigan's, short sleeves' skin, a mitten). Ops, in frame pixels before mirroring (left is right mirrored):
#   ('erase', [q...])           take these pixels out
#   ('fill', q, src)            q takes the pixel at src (a gap in the torso where the arm was)
#   ('move', src, [(x, y, tone)...])  the pixel at src copied to each place (tone None: its own), outlined
#   ('line', q, src)            an outline pixel at q in src's layer
#   ('gold', q)                 a watch (ink)
# The arms hang two pixels below the shoulder; a raised arm is no longer than a hanging one.
POSES = ['stretch', 'watch', 'hathold', 'wave', 'wave2', 'umbrella', 'scratch', 'scratch2', 'fan', 'fan2', 'hug', 'hug2']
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

def pose_frame(part, view, pose, base_solid):
    """One part's frame in a pose: the standing frame with POSE_OPS applied (adult ops on every adult band)."""
    v = 'right' if view == 'left' else view
    f = frame(part, v, 0, {} if part in ('body', 'body:child') else base_solid.get(v, set()))
    ops = POSE_OPS['child' if part == 'body:child' else 'adult'][pose][v]
    if part.startswith(('hair', 'beard', 'extra', 'hat')): ops = []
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
    solid = {q for L, px in f.items() if L != 'ink' for q in px} | base_solid.get(v, set())
    for (x, y), L in added:   # outline what moved
        for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
            if q not in solid and 0 <= q[0] < W and 0 <= q[1] < H: f.setdefault(L, {})[q] = (105, 105, 105, 255); solid.add(q)
    if view == 'left': f = {L: mirror(px) for L, px in f.items()}
    return f

# ---------------- building frames ----------------
VIEWS = ['down', 'up', 'left', 'right']

def cells(rows, y0):
    """Letters from person-space row y0 -> {(x, frame y): (layer, tone or rgba)}; ink under-pixels kept apart."""
    tint, ink = {}, {}
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '.': continue
            q = (i, TOP + y0 + j)
            if ch in INK:
                ink[q] = INK[ch]
                if ch in UNDER: tint[q] = (UNDER[ch], 255)
            else: tint[q] = TONE[ch]
    return tint, ink

STEPS = 4
BOBS = [0, 1, 1, 1]   # which steps are a pixel lower: every walking frame, so the head stays level through a stride
# (a 1 px rise on the pass frame read as fidgeting at walking speed)
OLD_STEP = [0, 1, 0, 2]   # tables drawn with three steps (stand, a, b): the pass frame uses the standing art

def bob(d, step):
    """Walking: the head and body (person rows up to 11) one pixel lower on the step frames."""
    if not BOBS[step]: return d
    out = {}
    for (x, y), v in sorted(d.items(), key=lambda k: -k[0][1]):
        out[(x, y + 1) if y <= TOP + 11 else (x, y)] = v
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

def art(table, view, step):
    """A part's rows for a view and step: tables give per-view (rows, y) or per-view ([rows per step], y)."""
    d = 'right' if view == 'left' else view
    rows, y = table[d]
    if rows and isinstance(rows[0], list): rows = rows[step] if len(rows) == STEPS else rows[OLD_STEP[step]]
    return rows, y

def frame(part, view, step, base, seated=False):
    """{layer: {(x, y): tone or rgba}} for one part in one frame. base: the body's pixels, for overlay outlines."""
    if part in ('body', 'body:child'):
        b = (body if part == 'body' else child)('right' if view == 'left' else view, step, seated)
        if seated:
            tint, ink = {}, {}
            for rows, y in b['pieces']:
              t, i = cells(rows, y)
              tint.update(t); ink.update(i)
        else:
            tint, ink = cells(b['rows'], b['y'])
    elif part.startswith('arms:'):   # 134c: from the body's own hands, already walked, bobbed and mirrored
        b = frame('body', view, step, {}, seated)
        skin, shirt = b.get('skin', {}), b.get('shirt', {})
        hands = [q for q, v in skin.items() if v[0] == 255 and q[1] - H >= -5]
        out = {}
        for (x, y) in hands:
            if part == 'arms:short' and (x, y - 1) in shirt: out.setdefault('skin', {})[(x, y - 1)] = (255, 255, 255, 255)
            if part == 'arms:mittens': out.setdefault('scarf', {})[(x, y)] = (205, 205, 205, 255)
        return out
    else:
        kind, _, name = part.partition(':')
        hat = name.endswith('@hat')
        name = name.replace('@hat', '')
        table = {'outfit': OUTFIT, 'gear': GEAR, 'hair': HAIR, 'beard': BEARD, 'extra': EXTRA, 'hat': HAT}[kind][name]
        rows, y = art(table, view, 0 if seated else step)
        tint, ink = cells(rows, y)
        if hat: tint = {q: v for q, v in tint.items() if q[1] >= TOP + HAT_LINE}; ink = {q: v for q, v in ink.items() if q[1] >= TOP + HAT_LINE}
        if seated: tint, ink = shift(tint, 2), shift(ink, 2)
    if part != 'body:child' and not seated: tint, ink = bob(tint, step), bob(ink, step)
    if view == 'left': tint, ink = mirror(tint), mirror(ink)
    if part in ('body', 'body:child'):
        tint.update({q: v for q, v in ring(tint, set(tint)).items()})
        for x in range(4, 12):
            if (x, H - 1) not in tint: ink[(x, H - 1)] = SHADOW
    else:
        solid = set(base) | set(tint)
        tint.update(ring(tint, solid))
    out = {}
    for q, (layer, tone) in tint.items(): out.setdefault(layer, {})[q] = (tone, tone, tone, 255)
    for q, c in ink.items(): out.setdefault('ink', {})[q] = c
    return out

def parts():
    ps = ['body', 'body:child'] + [f'outfit:{k}' for k in OUTFIT] + [f'gear:{k}' for k in GEAR] + [f'arms:{k}' for k in ARMS]
    for k in HAIR: ps += [f'hair:{k}', f'hair:{k}@hat']
    ps += [f'beard:{k}' for k in BEARD] + [f'extra:{k}' for k in EXTRA] + [f'hat:{k}' for k in HAT]
    return ps

def hands():
    """134a: where each body's hands are, per view and step, from the feet: the lit skin pixels of the
    hands (the rows from y -5 down, below the neck), in x order. Front and back views have two, a side view the near one.
    render/doings.js closes these over a held prop, so a prop is drawn where the hand really is."""
    out = {}
    for name, part in (('adult', 'body'), ('child', 'body:child')):
        out[name] = {}
        for view in VIEWS:
            per = []
            for step in range(STEPS):
                sk = frame(part, view, step, {}).get('skin', {})
                per.append(sorted([x - 8, y - H] for (x, y), v in sk.items() if v[0] == 255 and y - H >= -5))
            out[name][view] = per
    return out

def build(path, js, preview=None):
    frames = {}
    for v, view in enumerate(VIEWS):
        for step in range(STEPS):
            base = frame('body', view, step, {})
            solid = {q for layer in base.values() for q in layer} - set(base.get('ink', {}))
            for part in parts():
                f = base if part == 'body' else frame(part, view, step, {} if part == 'body:child' else solid)
                for layer, px in f.items(): frames.setdefault(f'{part}|{layer}', {})[(v * STEPS + step)] = px
        base = frame('body', view, 0, {}, seated=True)
        solid = {q for layer in base.values() for q in layer} - set(base.get('ink', {}))
        for part in parts():
            f = base if part == 'body' else frame(part, view, 0, {} if part == 'body:child' else solid, seated=True)
            for layer, px in f.items(): frames.setdefault(f'{part}|{layer}', {})[(len(VIEWS) * STEPS + v)] = px
    first = len(VIEWS) * (STEPS + 1)   # 134f: then each pose, one frame per direction
    for k, pose in enumerate(POSES):
        posed = {v: pose_frame('body', v, pose, {}) for v in ('down', 'up', 'right')}
        solid = {v: {q for L, px in f.items() if L != 'ink' for q in px} for v, f in posed.items()}
        for v, view in enumerate(VIEWS):
            for part in parts():
                f = pose_frame(part, view, pose, solid)
                for layer, px in f.items(): frames.setdefault(f'{part}|{layer}', {})[first + k * len(VIEWS) + v] = px
    bands = sorted(frames, key=lambda b: (parts().index(b.split('|')[0]), LAYER_ORDER.index(b.split('|')[1])))
    columns = first + len(POSES) * len(VIEWS)
    img = Image.new('RGBA', (W * columns, H * len(bands)), (0, 0, 0, 0))
    for n, band in enumerate(bands):
        for f, px in frames[band].items():
            for (x, y), c in px.items(): img.putpixel((f * W + x, n * H + y), c)
    img.save(path, optimize=True)
    rev = hashlib.sha1(open(path, 'rb').read()).hexdigest()[:8]   # the PNG's revision, in its URL (render/sheets.js)
    styles = {k: list(t) for k, t in (('outfit', OUTFIT), ('gear', GEAR), ('arms', ARMS), ('hair', HAIR), ('beard', BEARD), ('extra', EXTRA), ('hat', HAT))}
    with open(js, 'w') as f:
        f.write('// Generated by tools/sprites/person.py (do not edit by hand): the layout of assets/sprites/person.png.\n')
        f.write('// Frames w x h, the feet at -origin; columns: dirs x steps, one seated frame per direction, then each pose\'s.\n')
        f.write('// "<part>|<layer>" in `layers` order; styles: what each part can be (labels in data/people.js).\n')
        f.write('export const PERSON = ' + json.dumps({
            'sheet': 'person', 'rev': rev, 'w': W, 'h': H, 'columns': columns, 'origin': [-8, -H], 'dirs': {'down': 0, 'up': 1, 'left': 2, 'right': 3},
            'seated': {'down': len(VIEWS) * STEPS, 'up': len(VIEWS) * STEPS + 1, 'left': len(VIEWS) * STEPS + 2, 'right': len(VIEWS) * STEPS + 3},
            # 134f: poses[pose][dir], idle poses with an arm moved (systems/bodyLanguage.js)
            'poses': {pose: {view: first + k * len(VIEWS) + v for v, view in enumerate(VIEWS)} for k, pose in enumerate(POSES)},
            # where the umbrella pose's hand is, from the feet (render/weatherwear.js)
            'poseHands': {'umbrella': {'down': [5, -8], 'up': [-6, -8], 'right': [4, -6], 'left': [-5, -6]}},
            'steps': STEPS, 'bobs': BOBS, 'walk': [1, 2, 3, 2], 'hatLine': HAT_LINE, 'styles': styles,
            # per body: dy, how much lower the head's parts are drawn; bob, whether they bob on the step frames
            'bodies': {'adult': {'dy': 0, 'bob': True}, 'child': {'dy': CHILD_DY, 'bob': False}},
            # 134a: hands[body][view] = per step, the hand points from the feet
            'hands': hands(),
            'layers': bands}, indent=None) + ';\n')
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
        want = ['body'] + ([f"outfit:{L['outfit']}"] if 'outfit' in L else []) + [hair] + \
               ([f"beard:{L['beard']}"] if 'beard' in L else []) + ([f"extra:{L['extra']}"] if 'extra' in L else []) + \
               ([f'hat:{hat[0]}'] if hat else [])
        col = {'skin': L['skin'], 'shoes': '#2b211a', 'pants': L['pants'], 'shirt': L['shirt'], 'hair': L['hair'],
               'beard': L['hair'], 'acc': '#f4ead2', 'hat': hat[1] if hat else None, 'band': hat[2] if hat else None}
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
    build(sys.argv[1] if len(sys.argv) > 1 else 'assets/sprites/person.png',
          sys.argv[2] if len(sys.argv) > 2 else 'src/data/personSheet.js', sys.argv[3] if len(sys.argv) > 3 else None)
