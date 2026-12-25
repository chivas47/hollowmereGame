# Builds assets/sprites/birds.png, the wild birds (roadmap 212):
#   python3 tools/sprites/birds.py assets/sprites [preview.png] --rebuild-birds
# An existing birds.png is preserved unless --rebuild-birds is passed (the PNG is the definitive art).
#
# 24x24 frames, 10 columns, facing right (code mirrors them), feet at (12, 23). A row per species in the order of
# SPECIES below (BIRDS_SHEET.rows in src/data/sprites.js), in full colour: nothing is tinted by the game.
#   frames: 0 stand, 1 look up, 2 peck (beak on the ground), 3 hop (legs tucked), 4 take off, 5 wings up, 6 wings
#   level, 7 wings down, 8 bending (on the way to a peck and back), 9 preen (head turned over its back).
#
# Five shapes drawn as letters, each letter a part of the bird, so species that share a shape differ in markings and
# not only in colour. A species gives each part a colour; the top edge of a part is lit, its under edge shaded.
#   C crown  H cheek  X the stripe through the eye  E eye  G throat  N nape and back  R breast  L belly  U rump
#   W wing  S wing bar  F flight feathers  f the far wing  T tail  P plume  B beak  b its tip  K legs
import sys
from pathlib import Path
from PIL import Image
from artsrc import save_sheet

S = 24
SHAPES = {
  'song': {
    'stand': ['......CCC...', '.....CCCCC..', '.....HHXEBB.', '...NNHHGR...', '..NWWWSRRR..', '.FFWWSWWRRR.', 'TTFFFFWLLL..', 'TT..ULLLL...', '......K.K...', '......K.K...'],
    'look':  ['.......CCB..', '......CXEB..', '.....CCHG...', '...NNHHGR...', '..NWWWSRRR..', '.FFWWSWWRRR.', 'TTFFFFWLLL..', 'TT..ULLLL...', '......K.K...', '......K.K...'],
    'peck':  ['TT..........', '.TTUNN......', '..FFWWNN....', '..FFWSWNCC..', '...FFWWRCCC.', '....LLRRHXC.', '......LLGHE.', '.....K.K.B..', '.....K.K.B..'],
    'hop':   ['......CCC...', '.....CCCCC..', '.....HHXEBB.', '...NNHHGR...', '..NWWWSRRR..', '.FFWWSWWRRR.', 'TTFFFFWLLL..', 'TT..ULLLL...', '.....KK.....', '............'],
    'off':   ['..FF...ff.....', '..FFF..fffCC..', '...FSWWffCCCC.', '...FFSWWNHXEBB', '....FWWWNHGG..', '...UNWWNRRR...', '.TTULLLLRR....', 'TTT..LLLL.....', '.....K..K.....'],
    'up':    ['..FF....ff.....', '..FFF...fff....', '...FFW..fff....', '...FSWW..ffCC..', '....FSWWNNCCCC.', 'TT..NWWWNNHXEBB', '.TTUNNWNNHHGG..', '...ULLLLRRRR...', '.....LLLLR.....'],
    'level': ['......ffff.....', '.......fffCCC..', 'TT..NNNNNCCCCC.', '.TTUNWWWNHHXEBB', '..FFSWWWWRHGG..', '.FFFSSWWLRRR...', '..FFFFLLLLR....'],
    'down':  ['..........CCC..', 'TT..NNNNNCCCCC.', '.TTUNWWWNHHXEBB', '...UWWWWWRHGG..', '...FSWWWLRRR...', '...FFSWWLLR....', '..FFFFS........', '..FFFF.........', '..FF...........'],
    'bend':  ['TT..........', '.TTNNN......', '..FFWWNCCC..', '..FFWSWCCCC.', '...FFWWHHXEB', '....LLRRGGB.', '.....LLLL...', '......K.K...', '......K.K...'],
    'preen': ['....CCC.....', '...CCCCC....', '..BEXHHC....', '..BWGHHNR...', '..NWWGSRRRR.', '.FFWWSWWRRR.', 'TTFFFFWLLL..', 'TT..ULLLL...', '......K.K...', '......K.K...'],
  },
  'crow': {
    'stand': ['.........CCCC....', '........CCCCCC...', '........CCCECBBB.', '.......NHHHHBBBBb', '.....NNNHGGG.....', '...NNWWWSGRRR....', '..NWWWSWWWRRR....', '.FFWWWWSWWRRR....', 'TFFFFFFWWLLL.....', 'TTTFF.LLLLL......', 'TT.....K..K......', '.......K..K......'],
    'look':  ['.........CCC.Bb..', '........CCCEBBB..', '........CCCCBB...', '.......NCHHHB....', '.....NNNHGGG.....', '...NNWWWSGRRR....', '..NWWWSWWWRRR....', '.FFWWWWSWWRRR....', 'TFFFFFFWWLLL.....', 'TTTFF.LLLLL......', 'TT.....K..K......', '.......K..K......'],
    'peck':  ['TTT..............', 'TTFFNNN..........', '.FFFWWWNN........', '..FFWWSWWNN......', '..FFFWWSWWNCC....', '...FFFWWWRHCCC...', '.....LLLLRHHCCC..', '......LL.LGGHEC..', '......K..K..BBB..', '......K..K..Bb...'],
    'hop':   ['.........CCCC....', '........CCCCCC...', '........CCCECBBB.', '.......NHHHHBBBBb', '.....NNNHGGG.....', '...NNWWWSGRRR....', '..NWWWSWWWRRR....', '.FFWWWWSWWRRR....', 'TFFFFFFWWLLL.....', 'TTTFF.LLLLL......', 'TT...KKKK........', '.................'],
    'off':   ['.F.F.....f.f......', '.FFFF....fff......', '..FFFFW..ffffCCC..', '...FFWSWWfffCCCCC.', '....FFWSWWNNCCECBB', '.....FWWWWNHHHHBBb', '....NNWWWNNGGG....', '..TTULLWLRRRR.....', '.TTTLLLLLLRR......', 'TTT...LLLL........', '......K...K.......', '.....K...K........'],
    'up':    ['.F.F.....f.f........', 'FFFFF....ffff.......', '.FFFFF...ffff.......', '..FFFWW...ffff......', '...FFWSWW.ffffCCC...', '....FFWSWWNNNCCCCC..', 'TT...NWWWWNNHCCECBB.', 'TTTTUNNWWNNNHHHHBBBb', '.TT.ULLLLLRRRGG.....', '......LLLLLRR.......'],
    'level': ['.......fffff........', '.........ffff.......', '..........fffCCC....', 'TT...NNNNNNNCCCCC...', 'TTTTUNWWWWNNHCCECBB.', '.TFFFWWSWWWRHHHHBBBb', 'FFFFFWSWWWLRRGG.....', '.FFFFFFWWLLRR.......', 'FF.FFF..............'],
    'down':  ['.............CCC....', 'TT...NNNNNNNCCCCC...', 'TTTTUNWWWWNNHCCECBB.', '.TT.UWWWWWWRHHHHBBBb', '....WWWSWWWRRGG.....', '....FWWWWLLRR.......', '...FFFWWW...........', '..FFFFFF............', '..FFFFF.............', '..F.FF..............', '....F...............'],
    'bend':  ['TT...............', 'TTTFNNN..........', '.FFFWWWNNNCCC....', '..FFWWSWWNCCCCC..', '..FFFWWSWWHCCECB.', '...FFFWWWRHHHHBBB', '.....LLLRRGGG..Bb', '......LLLLL......', '......K..K.......', '......K..K.......'],
    'preen': ['.......CCCC......', '......CCCCCC.....', '...BBBCECCCC.....', '...bBBWHHHHN.....', '....NWBWGGHN.....', '...NWWWWSGRRR....', '..NWWWSWWWRRR....', '.FFWWWWSWWRRR....', 'TFFFFFFWWLLL.....', 'TTTFF.LLLLL......', 'TT.....K..K......', '.......K..K......'],
  },
  'gull': {
    'stand': ['..........CCC....', '.........CCCCC...', '.........CCCEBBB.', '.........CHHHBb..', '....NNNNNHGGG....', '..NNWWWWWWGRRR...', '.WWWWWWWWWRRRR...', 'FFFWWWWWWWRRRR...', 'SFFFFSSSSLLLL....', '..TTTULLLLL......', '........K.K......', '........K.K......'],
    'look':  ['...........C.Bb..', '..........CCEBB..', '.........CCCCB...', '.........CHHH....', '....NNNNNHGGG....', '..NNWWWWWWGRRR...', '.WWWWWWWWWRRRR...', 'FFFWWWWWWWRRRR...', 'SFFFFSSSSLLLL....', '..TTTULLLLL......', '........K.K......', '........K.K......'],
    'peck':  ['SF...............', 'FFFNNN...........', '.FFWWWNN.........', '..TWWWWWNN.......', '..TTWWWWWWNCC....', '....SSWWWRHCCC...', '.....LLLLRHHCCC..', '......LLLLGGHEC..', '......K.K...BBB..', '......K.K....Bb..'],
    'hop':   ['..........CCC....', '.........CCCCC...', '.........CCCEBBB.', '.........CHHHBb..', '....NNNNNHGGG....', '..NNWWWWWWGRRR...', '.WWWWWWWWWRRRR...', 'FFFWWWWWWWRRRR...', 'SFFFFSSSSLLLL....', '..TTTULLLLL......', '......KKK........', '.................'],
    'off':   ['SF........F.......', 'FFF......ff.......', '.FFWW....ff..CCC..', '..FWWW..fff.CCCCC.', '..SWWWW.ff..CCCEBB', '...SWWWWWNNNCHHHBb', '....SWWWWNNNHGG...', '...NNWWWNNRRRR....', '.TTTULLLLLRRR.....', 'TTT...LLLLL.......', '......K.K.........', '.....K.K..........'],
    'up':    ['.SF.......F.........', '.FFF......FF........', '..FFWW....fff.......', '...FWWW...fff.......', '...SWWWW...fff......', '....SWWWW..fffCCC...', '.....SWWWWNNNCCCCC..', 'TTTUUNWWWWNNNCCCEBBB', '.TTTULNWNNRRRHHHHBb.', '....LLLLLLRRRGG.....', '......LLLLLLR.......'],
    'level': ['.......FFfffff........', '..........ffffff......', '............fffCCC....', '..TTT..NNNNNNNCCCCC...', '..TTTUUWWWWWNNCCCEBBB.', '...FWWWWWWWWWRHHHHBb..', 'SFFFWWWWWWSLLRRGG.....', 'FFFFSSSSSSLLLRR.......', '.F....................'],
    'down':  ['..............CCC....', '.TTT..NNNNNNNCCCCC...', '.TTTUUWWWWWNNCCCEBBB.', '....LWWWWWWWRHHHHBb..', '....SWWWWWWLRRGG.....', '....SWWWWWLLRR.......', '...SWWWWW............', '...SWWWW.............', '..FFWW...............', '..FFF................', '..SF.................'],
    'bend':  ['SF...............', 'FFFNNN...........', '.FFWWWNNN.CCC....', '..TWWWWWNNCCCCC..', '..TTWWWWWWCCCCEB.', '....SSWWWRHHHHBBB', '.....LLLRRGGG..b.', '......LLLLL......', '......K.K........', '......K.K........'],
    'preen': ['.......CCC.......', '......CCCCC......', '....BBECCCC......', '.....bHHHCC......', '....NBBGHHC......', '..NNWWWWGHGRRR...', '.WWWWWWWWWRRRR...', 'FFFWWWWWWWRRRR...', 'SFFFFSSSSLLLL....', '..TTTULLLLL......', '........K.K......', '........K.K......'],
  },
  'parrot': {
    'stand': ['......CCCC...', '.....CCCCCX..', '.....CCHHEBB.', '.....NHHHHBBb', '.....NNHHG.b.', '....NWWGRRR..', '...NWWWWRRRR.', '...WWWSWRRRR.', '..WWSSWWRRR..', '..FFFFFLLLL..', '.TFFFFULLL...', 'TTTF..K.K....', 'TT...........'],
    'look':  ['.......CCXBB.', '......CCCEBBb', '.....CCCHHB..', '.....NHHHG...', '.....NNHHG...', '....NWWGRRR..', '...NWWWWRRRR.', '...WWWSWRRRR.', '..WWSSWWRRR..', '..FFFFFLLLL..', '.TFFFFULLL...', 'TTTF..K.K....', 'TT...........'],
    'peck':  ['TT...........', 'TTTFF........', '.TTFFWNN.....', '..FFSWWNN....', '..FFSSWWNCC..', '...FFWWWNCCC.', '....LLRRHHCC.', '.....LLRHHEX.', '......LLGHBB.', '......K.K.Bb.'],
    'hop':   ['......CCCC...', '.....CCCCCX..', '.....CCHHEBB.', '.....NHHHHBBb', '.....NNHHG.b.', '....NWWGRRR..', '...NWWWWRRRR.', '...WWWSWRRRR.', '..WWSSWWRRR..', '..FFFFFLLLL..', '.TFFFFULLL...', 'TTTF.KK......', 'TT...........'],
    'off':   ['..FF....ff......', '..FFF...fff.....', '..FFSW..fffCCCC.', '...FSWW.ffCCCCCX', '...FFSWWNNCCHHEB', '....FSWWNNHHHHBB', '.....WWWNGGHG.Bb', '....NWWNRRRR....', '...UULLRRRR.....', '..TTLLLLLR......', '.TTT..K..K......', 'TTT...K..K......'],
    'up':    ['....FF.....ff.....', '....FFF....fff....', '....FFFW...fff....', '.....FSWW..fff....', '.....FFSWW..fCCCC.', '......FSWWWNCCCCCX', 'TTTT...WWWWNCCHHEB', '.TTTTUUNWWNNHHHHBB', '...TTTULLLRRRGG.Bb', '......LLLLRRRR....'],
    'level': ['........fffff.....', '..........ffff....', '............fCCCC.', 'TTTT...NNNNNCCCCCX', '.TTTTUUNWWWNCCHHEB', '...TTFWWWWWNHHHHBB', '...FFFSSWWWRRGG.Bb', '..FFFFFSSWRRRR....', '...FFFFLLLLR......'],
    'down':  ['.............CCCC.', 'TTTT...NNNNNCCCCCX', '.TTTTUUNWWWNCCHHEB', '...TTTUWWWWWHHHHBB', '......WWWWWRRGG.Bb', '.....FSSWWLRRR....', '.....FFSSLLLR.....', '....FFFFS.........', '....FFFF..........', '....FF............'],
    'bend':  ['TT...........', 'TTTFF........', '.TTFFWNNCCC..', '..FFSWWNCCCX.', '..FFSSWWCHHEB', '...FFWWWHHHBB', '....LLRRGG.Bb', '.....LLRRR...', '......LLL....', '......K.K....'],
    'preen': ['....CCCC.....', '...XCCCCC....', '..BBEHHCC....', '..bBHHHHN....', '...BGHHNN....', '...NWWGGRRR..', '...NWWWWRRRR.', '...WWWSWRRRR.', '..WWSSWWRRR..', '..FFFFFLLLL..', '.TFFFFULLL...', 'TTTF..K.K....', 'TT...........'],
  },
  'quail': {
    'stand': ['.......PPP..', '.......P....', '......CCC...', '.....CCCCC..', '.....HXXEBB.', '...NNNHGG...', '..NWWWNGRRR.', '.NWSWWWNRRR.', '.WWWWSWWSRR.', 'TFFSWWWSLSR.', 'TTFFFSLSLL..', '..UULLLLL...', '.....K.K....'],
    'look':  ['......PPP...', '......P.....', '......CCCB..', '.....CCXEB..', '.....HXHG...', '...NNNHGG...', '..NWWWNGRRR.', '.NWSWWWNRRR.', '.WWWWSWWSRR.', 'TFFSWWWSLSR.', 'TTFFFSLSLL..', '..UULLLLL...', '.....K.K....'],
    'peck':  ['...NNNN.......', '.NNWSWWNN.....', 'TNWWWWSWWN.PPP', 'TFFWSWWWWNCP..', '.TFFFWWWSRCCC.', '..UUFLSLRRHXC.', '...LLLSLLSGXE.', '.....LLLL..BB.', '.....K.K......'],
    'hop':   ['.......PPP..', '.......P....', '......CCC...', '.....CCCCC..', '.....HXXEBB.', '...NNNHGG...', '..NWWWNGRRR.', '.NWSWWWNRRR.', '.WWWWSWWSRR.', 'TFFSWWWSLSR.', 'TTFFFSLSLL..', '..UULLLLL...', '....KK......'],
    'off':   ['..FF....ff....', '..FFF...fffPP.', '..FFSW..fffP..', '...FFWW.ffCCC.', '....FSWWNCCCCC', '....FFWWNHXXEB', '....NWWWNNGG..', '...NNWWNGRRR..', '..TUNNLSRRRR..', '.TTULSLLLSR...', '....LLLLLL....', '.....K..K.....'],
    'up':    ['...FF....ff....', '..FFFF...fff...', '...FFSW..fffPP.', '....FFWW.ffPCC.', '.....FSWWNNCCCC', '.TT.NNWWWNNHXXEB', 'TTTUNNNWNNNNGG.', '..UULLSLLRRRR..', '....LLLSLLRR...', '.....LLLLL.....'],
    'level': ['......fffff....', '........fff.PP.', '...........PCC.', '.TT.NNNNNNNCCCC', 'TTTUNWWWWNNHXXEB', '..FFSWWWWWNNGG.', '.FFFFSWWWLRRR..', '..FFFFFSLLRR...', '.....LLLLL.....'],
    'down':  ['............PP.', '...........PCC.', '.TT.NNNNNNNCCCC', 'TTTUNWWWWNNHXXEB', '..UUWWWWWWNNGG.', '....FSWWWLRRR..', '...FFFSWWLRR...', '...FFFFSLL.....', '..FFFFF........', '...FF..........'],
    'bend':  ['.........PPP', '...NNNN..P..', '.NNWSWWNCCC.', 'TNWWWWSWCCCC', 'TFFWSWWWHXXEB', '.TFFFWWWNGGB', '..UUFLSLRRR.', '...LLLSLLSR.', '.....LLLL...', '.....K.K....'],
    'preen': ['....PPP.....', '......P.....', '.....CCC....', '....CCCCC...', '...BEXXHN...', '...BNGHHNN..', '..NWWGGNRRR.', '.NWSWWWNRRR.', '.WWWWSWWSRR.', 'TFFSWWWSLSR.', 'TTFFFSLSLL..', '..UULLLLL...', '.....K.K....'],
  },
}
POSES = ['stand', 'look', 'peck', 'hop', 'off', 'up', 'level', 'down', 'bend', 'preen']
AIR = {'up', 'level', 'down'}
BODY_ROW = {'song': 15, 'crow': 15, 'gull': 15, 'parrot': 15, 'quail': 15}   # in the air: the row the eye keeps to, so the body holds still while the wings beat

# Each species: its shape and a colour for each part. Parts left out follow another part (FOLLOW).
FOLLOW = {'X': 'C', 'G': 'H', 'U': 'N', 'f': 'F', 'S': 'W', 'T': 'F', 'P': 'C', 'b': 'B', 'H': 'N', 'L': 'R', 'F': 'W'}
SPECIES = {
  # a grey cap, a dark mask and bib, pale cheeks, one pale wing bar
  'sparrow':   ('song', dict(C='#8c8078', H='#ddd0b8', X='#4a3428', G='#46362e', N='#9a6238', W='#a86e40', S='#f0e2c4', F='#6a4630', T='#5e4030', R='#c8b698', L='#e0d4bc', B='#d8a850', K='#a8745a')),
  # the orange face runs down into the breast, edged in grey
  'robin':     ('song', dict(C='#8a7450', H='#e2702c', X='#e2702c', G='#e2702c', N='#8a7450', W='#7c6846', S='#9a845c', F='#5e4e38', T='#665438', R='#e2702c', L='#ece4d2', B='#d09a48', K='#8a5a3c')),
  # a blue cap, white cheeks, a dark line through the eye, a yellow front
  'bluetit':   ('song', dict(C='#4c8ad4', H='#f4f4ec', X='#26406e', G='#2c4674', N='#7ea05c', W='#4a80c4', S='#f0f4f4', F='#36609c', T='#4478bc', R='#f0d048', L='#f2dc74', B='#8e909c', K='#56687c')),
  # a red face, white cheeks, a black cap and a gold bar across black wings
  'finch':     ('song', dict(C='#302a2c', H='#f2ead8', X='#cc3428', G='#cc3428', N='#b8885a', W='#38322f', S='#f6cc34', F='#2c2828', T='#302c2c', R='#d6a878', L='#f0e6d4', B='#ecd8b8', K='#b88a70')),
  # a black cap, a rose front, a grey back and a white bar
  'bullfinch': ('song', dict(C='#2a2832', H='#e8727a', X='#2a2832', G='#e8727a', N='#8c94a4', W='#34323e', S='#eceef0', F='#282632', T='#282632', U='#f2f2f0', R='#e8727a', L='#f0a4a0', B='#948c90', K='#7a5a50')),
  'crow':      ('crow', dict(C='#3a3a4a', H='#343444', G='#444658', N='#3c3c4e', W='#30303f', S='#5a6484', F='#262631', T='#242430', R='#42425a', L='#2c2c3a', B='#6a6a74', b='#4c4c56', K='#4a4650')),
  'gull':      ('gull', dict(C='#fafaf6', H='#f4f4ee', N='#a4b0bc', W='#a4b0bc', S='#eef2f2', F='#3e444e', f='#8e9aa6', T='#f2f2ec', U='#f2f2ec', R='#fafaf6', L='#e6e8e6', B='#f2bc38', b='#d8482c', K='#e8968c')),
  # green, a red brow, blue flight feathers, a gold wing bar
  'parrot':    ('parrot', dict(C='#4cb450', X='#dc3c30', H='#74cc58', G='#8cd860', N='#3c9c48', W='#3ca04c', S='#f0c838', F='#2e6ed0', T='#cc3a34', U='#3c9c48', R='#6cc85c', L='#94d868', B='#e8d8b8', b='#b89c78', K='#77706c')),
  # a blue head, a gold collar, a flame breast, green wings
  'lorikeet':  ('parrot', dict(C='#3c74dc', X='#3c74dc', H='#4c8cec', G='#f0c838', N='#e8cc40', W='#3ca858', S='#e8cc40', F='#2a7c4c', T='#2f8c50', U='#3ca858', R='#ec5430', L='#3a60b8', B='#ee5a34', b='#c03c24', K='#77706c')),
  # sandy, a dark mask with a pale brow, speckled wings, a nodding plume
  'quail':     ('quail', dict(C='#9a5c38', X='#3a2c28', H='#f0e2c4', G='#3a2c28', N='#a88058', W='#b48c60', S='#f2e4c4', F='#80603f', T='#7a5a3c', P='#33262a', R='#bcae9c', L='#d8c098', B='#c89858', K='#a87c58')),
  # 272: the island's trail
  'scarlet':   ('parrot', dict(C='#d8382c', X='#d8382c', H='#e84c3a', G='#f0c838', N='#d8382c', W='#e0b83a', S='#f0c838', F='#2e6ed0', T='#b02c28', U='#c03028', R='#e84c3a', L='#f08058', B='#e8d8b8', b='#5a4c40', K='#77706c')),
}

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mix(a, b, k): return tuple(round(v + (w - v) * k) for v, w in zip(a, b))
LIGHT, DEEP = (255, 244, 214), (44, 30, 62)   # warm light, cool shade
EYE = (26, 20, 24)

def colour(parts, ch):
    while ch not in parts: ch = FOLLOW[ch]
    return hexc(parts[ch])

def paint(shape, parts, pose):
    rows = SHAPES[shape][pose]
    legs = [i for r in SHAPES[shape]['stand'] for i, ch in enumerate(r) if ch == 'K']
    if pose in AIR:
        ey = next(j for j, r in enumerate(rows) if 'E' in r)
        x0, y0 = (S - max(map(len, rows))) // 2, BODY_ROW[shape] - ey
    else:
        own = [i for r in rows for i, ch in enumerate(r) if ch == 'K'] if pose in ('peck', 'bend', 'off') else legs
        x0, y0 = 12 - round((min(own) + max(own)) / 2), S - len(rows)
    cells = {(x0 + i, y0 + j): ch for j, r in enumerate(rows) for i, ch in enumerate(r) if ch != '.'}
    for x, y in cells:
        assert 0 <= x < S and 0 <= y < S, f'{shape} {pose}: {x},{y} is off the frame'
    out = {}
    solid = {p for p, ch in cells.items() if ch != 'K'}
    for (x, y), ch in cells.items():   # the outline: a deep tone of the part it edges; legs stay bare
        if ch == 'K' or (ch == 'B' and shape in ('song', 'quail')): continue   # nor do small beaks, which it would swallow
        base = mix(colour(parts, 'C' if ch == 'E' else ch), DEEP, 0.72)
        for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
            if q in cells or not (0 <= q[0] < S and 0 <= q[1] < S): continue
            if q not in out or sum(base) < sum(out[q]): out[q] = base
    for (x, y), ch in cells.items():
        if ch == 'E': out[x, y] = EYE; continue
        c = colour(parts, ch)
        if ch == 'f': c = mix(c, DEEP, 0.25)
        elif ch != 'K':
            if (x, y - 1) not in solid: c = mix(c, LIGHT, 0.28)
            elif (x, y + 1) not in solid: c = mix(c, DEEP, 0.26)
            elif ch in 'WF' and cells.get((x - 1, y)) == ch and cells.get((x, y + 1)) not in (ch, None): c = mix(c, DEEP, 0.18)   # feather edges
        out[x, y] = c
    # an eye on dark feathers gets a rim of light behind it
    ex, ey = next(p for p, ch in cells.items() if ch == 'E')
    side = -1 if cells.get((ex - 1, ey)) not in ('B', None) else 1
    if sum(out[ex + side, ey]) < 260: out[ex + side, ey] = mix(out[ex + side, ey], (255, 255, 255), 0.5)
    return out

def bird_sheet():
    img = Image.new('RGBA', (S * len(POSES), S * len(SPECIES)), (0, 0, 0, 0))
    for row, (shape, parts) in enumerate(SPECIES.values()):
        for f, pose in enumerate(POSES):
            for (x, y), c in paint(shape, parts, pose).items(): img.putpixel((f * S + x, row * S + y), c + (255,))
    return img

def build(out_dir, preview=None, rebuild=False):
    birds, path = bird_sheet(), Path(out_dir) / 'birds.png'
    if rebuild or not path.exists(): save_sheet(birds, path, force=rebuild)
    else: print(f'Preserving existing {path}; pass --rebuild-birds to replace it.')
    if preview:
        p = Image.new('RGBA', birds.size, (122, 154, 82, 255)); p.alpha_composite(birds)
        p.resize((p.width * 6, p.height * 6), Image.NEAREST).save(preview)

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--rebuild-birds']
    build(args[0] if args else 'assets/sprites', args[1] if len(args) > 1 else None, '--rebuild-birds' in sys.argv)
