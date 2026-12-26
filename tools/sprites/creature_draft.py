# 305: first drafts of the common creatures that read worst: each art/monsters3/<shape>.png, four frames of 24 x 24 facing
# right, feet on the bottom row (art/README.md). They are painted by hand after: a strip painted since is kept.
#   python3 tools/sprites/creature_draft.py [boar bristle ...] [--overwrite-painted]
#
# Each creature is rows of letters for its body and head, limbs drawn as bent lines, and an outline worked round it all.
#   h l m s d   the body, from its highlight to its deepest shade: the game's colour goes on m, which must be used most
#   K           the outline's tone, for a line inside the drawing
#   G g         the glow and its dimmer tone (violet: tinted by the game)
#   any other letter is in INK, drawn as it is
import math, os, sys
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from artsrc import save_sheet

S = 24
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
BODY = {k: rgb(v) for k, v in {'K': '#1d1939', 'd': '#33357c', 's': '#4055a6', 'm': '#5a7fbf', 'l': '#7296c8', 'h': '#a4c4e4', 'G': '#c85ad8', 'g': '#9c46a9'}.items()}
INK = {k: rgb(v) for k, v in {
    'w': '#fff6de', 'i': '#e6d3a8', 'I': '#b3946a',   # ivory: tusk, horn, claw; its shade
    'e': '#1c1712', 'y': '#ffd75e', 'r': '#d8402e',   # an eye's dark, a lit eye, a red one
    'p': '#d98a78', 'P': '#9c5148',                   # snout, tongue
    'o': '#4a3b30', 'O': '#2b211a',                   # hoof, dark fur
    'n': '#8a6a48', 'N': '#5c4430', 't': '#d8bd8c',   # quills: middle, root, tip
    'v': '#6f9a3c', 'V': '#48692b',                   # moss, a leaf
    'f': '#ffe9a0', 'F': '#ff9a2e', 'x': '#cf4a1c',   # fire: heart, flame, ember
    'a': '#eaf4ff', 'A': '#c2cad2',                   # a wing
}.items()}
COLOURS = {**BODY, **INK}

class Cel:
    """One frame: later parts lie in front of earlier ones."""
    def __init__(s): s.px = {}
    def put(s, x, y, k):
        x, y = round(x), round(y)
        if 0 <= x < S and 0 <= y < S and k not in '. ': s.px[(x, y)] = k
    def rows(s, y0, text, dx=0, dy=0, x0=0):
        for j, row in enumerate(text.strip('\n').split('\n')):
            for i, k in enumerate(row): s.put(x0 + i + dx, y0 + j + dy, k)
    def limb(s, pts, k, wide=2, foot=None):
        """a leg along its joints, `wide` px across, the last row in foot's tone"""
        ys = {}
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(1, round(max(abs(x1 - x0), abs(y1 - y0)) * 2))
            for q in range(n + 1): ys.setdefault(round(y0 + (y1 - y0) * q / n), []).append(x0 + (x1 - x0) * q / n)
        low = max(ys)
        for y, xs in ys.items():
            for x in range(round(min(xs)), round(max(xs)) + wide): s.put(x, y, foot if foot and y == low else k)
    def outline(s, skip=''):
        """the outline round everything drawn, but for the letters in skip (sparks, a wing's blur)"""
        solid = {q for q, k in s.px.items() if k not in skip}
        for x, y in list(solid):
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q not in s.px: s.put(*q, 'K')
    def image(s):
        im = Image.new('RGBA', (S, S))
        for q, k in s.px.items(): im.putpixel(q, COLOURS[k])
        return im

# ---- on four legs ----
# A gait: per frame, how far the body rises, and for each leg (far hind, far fore, near hind, near fore) how far its foot
# is ahead of the hip and how far it is lifted.
TROT = [
    (0, [(2, 0), (-2, 0), (-2, 0), (2, 0)]), (1, [(0, 0), (0, 2), (0, 2), (0, 0)]),
    (0, [(-2, 0), (2, 0), (2, 0), (-2, 0)]), (1, [(0, 2), (0, 0), (0, 0), (0, 2)])]
BOUND = [   # a hound's: gathered, off the hind legs, stretched out, down on the fore ones
    (0, [(3, 0), (-2, 0), (2, 0), (-3, 0)]), (1, [(0, 0), (2, 2), (-1, 0), (3, 2)]),
    (1, [(-3, 1), (3, 1), (-4, 1), (4, 1)]), (0, [(-1, 2), (1, 0), (-2, 2), (2, 0)])]

def beast(body, y0, hips, hip_y, gait, wide=2, hoof='o', knee=0.6, tail=None, extra=None, near='m', far='d', skip=''):
    out = []
    for f, (up, legs) in enumerate(gait):
        c = Cel()
        order = [(hips[0], legs[0], far), (hips[2], legs[1], far), (hips[1], legs[2], near), (hips[3], legs[3], near)]
        def leg(x, step, k):
            ahead, lift = step; top, foot = hip_y - up, S - 1 - lift
            c.limb([(x, top), (x + ahead * 0.25 + (knee if lift else 0), (top + foot) / 2), (x + ahead, foot)], k, wide, hoof)
        for q in order[:2]: leg(*q)
        if tail: tail(c, f, up)
        for q in order[2:]: leg(*q)
        c.rows(y0, body, dy=-up)
        if extra: extra(c, f, up)
        c.outline(skip); out.append(c.image())
    return out

BOAR = '''
.........d.d............
......d.dsdsdd..........
.....dsdlhhllss.d.......
...ssllllllmmmmsdd......
..slllmmmmmmmmmmmdsl....
..slmmmmmmmmmmmmmmmmlm..
..smmmmmmmmmmmmsmmeymmm.
..ssmmmmmmmmmmmsmmmmmmpp
...sssmmmmmmmssdsmiimmpP
....dsssssssssd.dswsdd..
......ddddddd.....w.....'''
def boar():
    def tail(c, f, up): c.limb([(2, 15 - up), (1, 16 - up), (1, 17 - up + f % 2)], 'd', 1)
    return beast(BOAR, 11, (4, 5, 13, 14), 19, TROT, tail=tail, near='s')

def bristle():
    body = '''
.........mmmmm..........
.....mmmmmmmmmmm........
...mmmmmmmmmmmmmmd......
..smmmmmmmmmmmmmmsmm....
..smmmmmmmmmmmmmmmmmmm..
..smmmmmmmmmmmmsmmermmm.
..ssmmmmmmmmmmmsmmmmmmpp
...sssmmmmmmmsssmmwmmmpP
....dssssssssssdsswsdd..
......dddddddd..........'''
    # quills, root to tip: a fan that lies back along the rump and stands up over the shoulder
    quills = [(4, 14, -0.9, 3), (7, 13, -0.8, 5), (10, 12, -0.6, 5), (13, 12, -0.4, 5), (16, 14, -0.2, 4)]
    def extra(c, f, up):
        for i, (x, y, lean, n) in enumerate(quills):
            lean += (0, 0.12, 0, -0.12)[(f + i) % 4]
            for q in range(n + 1): c.put(x + lean * q, y - up - q, 't' if q > n - 2 else 'n')
            for q in range(3): c.put(x - 1.5 + lean * q, y - up - q, 'N')
        c.rows(13, '.....vV..V..\n...vV....v...', dx=1, dy=-up)
    return beast(body, 12, (4, 5, 13, 14), 20, TROT, extra=extra, near='s')

BULL = '''
..........llll..........
.......lllmmmmmm........
.....lllmmmmmmmmsO......
...lllmmmmmmmmmsOOOOO...
..lmmmmmmmmmmmsOOoOOOm..
..mmmmmmmmmmmmsdmOmOmmm.
..mmmmmmmmmmmmsdmmeymmm.
..smmmmmmmmmmmsddmmmmmm.
..ssmmmsmmmmmssd.dmmmppp
...ssss.ssmmmssd..dspepP
...dds...dsssdd....dppP.
.........dddd...........'''
def bull():
    def tail(c, f, up):
        s = (0, 1, 0, -1)[f]
        c.limb([(2, 13 - up), (1, 15 - up), (1 + s * 0.5, 18 - up)], 's', 1); c.put(1 + s * 0.5, 18 - up, 'O'); c.put(1 + s * 0.5, 19 - up, 'O')
    def extra(c, f, up):
        c.rows(7, '''
.............w......w...
.............wi....iw...
..............iI..Ii....
...............IiiI.....''', dy=1 - up)
    return beast(BULL, 9, (3, 4, 12, 13), 18, TROT, tail=tail, extra=extra, near='s', wide=3)

# ---- the hounds ----
HOUND = '''
.............d..d.......
............dms.mm......
............smmmmm......
...........smmmmGammm...
......lllllmmmmmmmmmmmO.
...llllmmmmmmmmsmwmwmm..
..lmmmmmmmmmmmsdKPPK....
..mmmmsssmmmmms.dssm....
..smms...smmmms.........
..sss.....sss...........'''
def hound():
    def tail(c, f, up):
        t = [(-2, 0), (-3, 1), (-3, 2), (-2, 1)][f]
        c.limb([(3, 14 - up), (2, 13 - up), (1, 11 - up + t[1])], 'm', 1); c.put(1, 10 - up + t[1], 's')
    def extra(c, f, up):
        for i, (x, y) in enumerate([(5, 14), (7, 14), (9, 14), (11, 13)]): c.put(x, y - up, 'G' if (i + f) % 4 else 'g')
    return beast(HOUND, 10, (3, 4, 11, 12), 17, BOUND, hoof='s', wide=2, tail=tail, extra=extra, near='s')

CINDER = '''
................d.d.....
...............mmmmm....
......sllllllsmmmmmmm...
...slllmmmmmmmmmmGmmmmO.
..smmmmmmmmmmmmmmmmmmmm.
..smmmmmmmmmmmmsmmwewew.
..ssmmmmmmmmmmmsdmPPP...
...sssmmmmmmmmsdddmmmm..
....ddsssssssd...dd.....'''
def cinder():
    MANE = ['''
.........x...x..........
.....x....F..Fx.x.......
......x..xF.xF.xF.......
...x..Fx..FxFF.FFx......
....x.xF..FFFfxFfF......
.....F.FFxFFffFFff......
.....xFFfFffm..f........''', '''
........x...............
.........x..x..x........
....x....Fx..F.Fx.......
.....x.x.FF.xF.FF.......
..x...xF..FFFfFFfx......
...xF.FFxFFFffFfff......
.....FFfFFffm..f........''', '''
...........x............
......x....F..x.x.......
.......x..xF.xF.F.......
....x..F..FF.FFxFx......
.....x.Fx.FfFFfFfF......
...x.FxFFFfffFFfff......
.....xFFfFffm..f........''', '''
............x...........
.....x...x...F..x.......
......x..Fx.xF.xF.......
...x..F..FFxFF.FF.......
....xxFx..FFfFFFfx......
.....FFFxFFffFFfff......
....xFFfFFffm..f........''']   # the mane, blown back from the crown to the shoulder
    def extra(c, f, up):
        c.rows(6, MANE[f], dy=1 - up)
        for x, y in [(5, 17), (6, 16), (8, 17), (9, 18), (12, 17), (13, 18), (4, 18)]: c.put(x, y - up, 'G' if (x + f) % 3 else 'g')
    def tail(c, f, up):
        s = (0, 1, 0, -1)[f]
        c.limb([(3, 15 - up), (1, 14 - up)], 's', 1)
        c.put(1, 13 - up, 'F'); c.put(0, 13 - up, 'x'); c.put(1, 12 - up, 'F'); c.put(1 + (s > 0), 11 - up, 'x'); c.put(0, 14 - up, 'F')
    return beast(CINDER, 11, (4, 5, 12, 13), 18, BOUND, hoof='s', wide=2, tail=tail, extra=extra, near='s', skip='fFx')

# ---- in the air ----
def dustdevil():
    """a whirl of sand on one foot: five leaning rings, wide at the top, two lit eyes in the dark between them, grit flung round"""
    out = []
    for f in range(4):
        c, a = Cel(), f * math.pi / 2
        RINGS = [(19.5, 1.6, 0.9), (17, 2.8, 1.5), (14, 4.2, 1.9), (10.5, 5.8, 2.3), (6.5, 7.2, 2.3)]   # from the foot: its middle, half its width, half its height
        for i, (y0, rx, ry) in enumerate(RINGS):
            x0 = 11.5 + math.sin(a + i * 1.25) * (1.5 - i * 0.2)
            for y in range(S):
                for x in range(S):
                    u, v = (x - x0) / rx, (y - y0 - u_lean(u=(x - x0) / rx, i=i)) / ry
                    r2 = u * u + v * v
                    if r2 > 1: continue
                    turn = (u * 2.2 + f + i * 1.3) % 4   # streaks running round the ring
                    if i == 4 and u * u / 0.62 + (v + 0.1) ** 2 / 0.3 < 1: k = 'd' if v < 0.1 else 's'   # the hollow of its top
                    elif v < -0.45: k = 's'
                    else: k = 'h' if turn < 0.5 and v < 0.6 else 'l' if turn < 1.2 else 'd' if v > 0.72 else 'm'
                    c.put(x, y, k)
        x = round(11.5 + math.sin(a + 3.75) * 0.9)
        for dx in (-3, 2): c.rows(10, 'KKK\nyyK\nyfK', x0=x + dx)
        c.outline()
        for i in range(4):
            b = a + i * 1.7; c.put(11.5 + math.cos(b) * (10.5 - i), 9 + i * 3 + math.sin(b) * 1.5, 'n' if i % 2 else 'I')
        out.append(c.image())
    return out
def u_lean(u, i): return u * (0.5 if i % 2 else -0.4)

WASP = """
..................e.e...
.................e.e....
..........mmmm.mmm......
.......ssmllmmmmmmm.....
.....KKmKmmmmmmmKem.....
....mmKKmKssmmsmKem.....
...KKmmKKs.ssss.mmO.....
...mKKmms........O......
...smKKs................
...dss..................
...w...................."""
def wasp():
    WINGS = ["""
....aaa....aa...
...aaAAa..aaa...
....aAAAaaAa....
.....aaAAaAa....
.......aaAa.....""", """
................
..aaaaa.........
.aaAAAAaaaaa....
..aaaAAAAAAa....
.....aaaaaA.....""", """
................
................
................
.......aaaa.....
..aaaaaAAAa.....
.aaAAAAAAa......
..aaaaaa........""", """
................
..aaaaa.........
.aaAAAAaaaaa....
..aaaAAAAAAa....
.....aaaaaA....."""]
    out = []
    for f in range(4):
        c, up = Cel(), (0, 0, 1, 1)[f]
        c.rows(7, WASP, dy=-up + 1)
        for x, d in ((10, 0), (12, 1), (14, 0)): c.limb([(x, 14 - up), (x + 1, 15 - up), (x - 1, 17 + (f + d) % 2 - up)], 'O', 1)
        c.outline('Oeaw')
        c.rows(4, WINGS[f], x0=1, dy=-up + 1)
        out.append(c.image())
    return out

PUFF = ["""
...ss...........
..s..s..lll.....
.....s.lhhlm....
..ll.sslhlmmlm..
.lhlmsmlmmmslhm.
.lmmmmmmmmmmmmm.
..smmmmyymmyyms.
.smmmmmyemmyems.
.ssmmmmyemmyess.
..ssmmmmmmmmss..
...dsssmmsssd...
....dd.dsss.....""", """
...sss..........
.....ss.........
..lm..slll......
.lhlm.lhhlm.lm..
.llmmslhlmmslmm.
..mmmmmmmmmmmmm.
.smmmmmyymmyyms.
.smmmmmyemmyems.
..smmmmyemmyess.
..ssmmmmmmmmss..
...ddssmmmssd...
.....dsss.dd...."""]
def puff():
    """a clot of soot that rolls like smoke: lobes that swell in turn, a wisp curling off behind, wide lit eyes that blink"""
    out = []
    for f in range(4):
        c, text = Cel(), PUFF[f % 2]
        if f == 3: text = text.replace('yy', 'mm').replace('ye', 'mm', 2).replace('ye', 'ee')
        c.rows(5, text, x0=4)
        c.outline(); out.append(c.image())
    return out

ASH = ["""
.........ss.
..s....smms.
..mss.smmlm.
...mmmmmllms
.s.mKymKymm.
..smyymyymms
...mmmmmmm..
..xFmmFmmx..
...xfFxFx...
.....x..x...""", """
.s..........
.sms...s....
..mlm.smms..
.smllmmmmm..
..mmKymKymms
.smmyymyymm.
...mmmmmmm..
..xmmFmmFx..
...xFxfFx...
....x..x...."""]
def ashswarm():
    """a charred scrap with torn corners, still burning along its foot, and loose flakes tumbling round it"""
    FLAKE = ['ms\nxF', '.m\nsx', 'sm\n.F', 'm.\nFs']
    out = []
    for f in range(4):
        c, a = Cel(), f * math.pi / 2
        c.rows(7, ASH[f % 2], x0=6, dy=f // 2)
        c.outline('xfF')
        for i in range(4):
            b = a + i * math.pi / 2 + 0.6
            c.rows(0, FLAKE[(i + f) % 4], x0=round(11 + math.cos(b) * 9.4), dy=round(11.5 + math.sin(b) * (5.5 + i % 2)))
        out.append(c.image())
    return out

SHAPES = {'boar': boar, 'bristle': bristle, 'bull': bull, 'hound': hound, 'cinder': cinder, 'dustdevil': dustdevil, 'wasp': wasp, 'puff': puff, 'ashswarm': ashswarm}
def strip(name):
    fr = SHAPES[name](); im = Image.new('RGBA', (S * len(fr), S))
    for i, q in enumerate(fr): im.paste(q, (i * S, 0))
    return im

if __name__ == '__main__':
    for name in [a for a in sys.argv[1:] if not a.startswith('--')] or SHAPES:
        save_sheet(strip(name), os.path.join('art', 'monsters3', f'{name}.png'))
