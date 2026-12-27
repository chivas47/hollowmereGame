# Draws a big painting's figure the way the game's other creatures are drawn (roadmap 319), for guardian_fit.py: each stuff
# it is made of (bark, moss) in a few flat tones of its own, no grain, no loose pixels, an even edge. The recipe's `house`
# says what the stuffs are (art/README.md, "Guardians"). Plain Python and Pillow.
from PIL import Image, ImageDraw, ImageFilter

BESIDE = ((1, 0), (-1, 0), (0, 1), (0, -1))
hexc = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
light = lambda c: 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]

def hue(c):
    """A colour with its lightness counting for little: shade does not change what a thing is made of."""
    y = light(c); return (y * 0.35, c[2] - y, (c[0] - y) * 1.3)

class House:
    def __init__(self, recipe):
        self.stuffs = recipe['stuffs']; self.names = list(self.stuffs); self.covers, self.lines = recipe.get('covers', []), recipe.get('lines', [])
        self.like = [(i, hue(hexc(c))) for i, n in enumerate(self.names) for c in self.stuffs[n].get('like', [])]   # one with none is only where a cover or a line puts it
        self.least, self.round, self.hole = recipe.get('least', 4), recipe.get('round', 0.5), recipe.get('hole', 8)
        self.cuts, self.known = None, {}

    def stuff(self, c):
        """Which stuff a colour is nearest to."""
        c = tuple(v >> 2 << 2 for v in c)
        if c not in self.known:
            h = hue(c); self.known[c] = min(self.like, key=lambda k: sum((a - b) ** 2 for a, b in zip(h, k[1])))[0]
        return self.known[c]

    def read(self, view, size):
        """{(x, y): (stuff, how light)} in game pixels: the stuff most of the pixel is, lit by the painting's shading with
        its fine lines smoothed away, and by the broad shape under that (`round`)."""
        w, h = view.size; alpha = view.getchannel('A'); rgb = view.convert('RGB').filter(ImageFilter.MedianFilter(5))
        kinds = [self.stuff(c) if a else 255 for c, a in zip(rgb.getdata(), alpha.getdata())]; kind = Image.new('L', view.size); kind.putdata(kinds)
        shares = [kind.point(lambda v, i=i: 255 if v == i else 0).resize(size, Image.BOX).load() for i in range(len(self.names))]
        grey = Image.composite(rgb.convert('L'), Image.new('L', view.size, 0), alpha); per = w / size[0]
        def smooth(k):
            a, b = (im.filter(ImageFilter.GaussianBlur(per * k)).resize(size, Image.BOX).load() for im in (grey, alpha))
            return lambda x, y: 255 * a[x, y] / max(1, b[x, y])
        fine, broad = smooth(1), smooth(3.3); on = alpha.resize(size, Image.BOX).load()
        body = {(x, y) for y in range(size[1]) for x in range(size[0]) if on[x, y] >= 128}
        beside = lambda x, y: sum((x + u, y + v) in body for u, v in BESIDE)
        body |= {(x, y) for y in range(size[1]) for x in range(size[0]) if (x, y) not in body and beside(x, y) >= 3}   # an even edge: no notch, no hair
        body -= {at for at in body if beside(*at) <= 1}
        body |= {at for hole in self.gaps(body, size) for at in hole}
        kindof = lambda x, y: max(range(len(self.names)), key=lambda i: shares[i][x, y] * self.stuffs[self.names[i]].get('weight', 1))
        return {(x, y): (kindof(x, y), fine(x, y) + self.round * broad(x, y)) for x, y in body}

    def gaps(self, body, size):
        """The pinholes in a body: gaps it closes round, too small to be the space between two legs."""
        left = {(x, y) for y in range(-1, size[1] + 1) for x in range(-1, size[0] + 1)} - body; out = []
        while left:
            todo = [left.pop()]; hole = []
            while todo:
                x, y = todo.pop(); hole.append((x, y))
                for u, v in BESIDE:
                    if (x + u, y + v) in left: left.remove((x + u, y + v)); todo.append((x + u, y + v))
            if len(hole) <= self.hole: out.append(hole)
        return out

    def learn(self, read):
        """How light each tone begins, from the standing pose: every pose is cut at the same places, so nothing flickers."""
        self.cuts = []
        for i, n in enumerate(self.names):
            ls = sorted(l for k, l in read.values() if k == i) or sorted(l for _, l in read.values()); share, at = 0, []
            for s in self.stuffs[n].get('shares', []): share += s; at.append(ls[min(len(ls) - 1, int(share * len(ls)))])
            self.cuts.append(at)

    def draw(self, read, place, size, last=False):
        """({(x, y): colour}, what shines of it). place(x, y): from the standing painting to this pose's game pixels."""
        tone = {at: (self.names[k], sum(l >= c for c in self.cuts[k])) for at, (k, l) in read.items()}
        for cover in self.covers:   # moss over a back: one shape, light along its top, its shadow on what it lies on
            def inside(points):
                m = Image.new('1', size, 0); ImageDraw.Draw(m).polygon([place(*q) for q in points], fill=1); p = m.load(); return lambda at: p[at]
            gone = inside(cover['clear']) if 'clear' in cover else lambda at: 0
            tone = {at: t for at, t in tone.items() if not gone(at)}; over = inside(cover['cut'])
            on = {at for at in tone if over(at)} if not cover.get('fills') else {(x, y) for y in range(size[1]) for x in range(size[0]) if over((x, y))}
            deep = {}
            for x, y in sorted(on, key=lambda q: q[1]): deep[x, y] = deep.get((x, y - 1), -1) + 1
            top = len(self.stuffs[cover['of']]['tones']) - 1
            for (x, y), d in deep.items(): tone[x, y] = (cover['of'], max(0, top - sum(d >= b for b in cover['bands'])))
            for x, y in on:
                if (x, y + 1) in on: continue
                tone[x, y] = (cover['of'], 0); below = tone.get((x, y + 1))
                if below: tone[x, y + 1] = (below[0], max(0, below[1] - 1))
        self.settle(tone)
        for lines in self.lines:   # drawn on it: the grain of its bark, the cracks of its last stage
            if lines.get('last') and not last: continue
            for line in lines['at']:
                m = Image.new('L', size, 0); d = ImageDraw.Draw(m); path = [place(*q) for q in line['path']]; n = len(path) - 1
                for i in range(n): d.line([path[i], path[i + 1]], fill=1, width=max(1, round(line.get('wide', 1) * (1 - 0.6 * i / n))))
                p = m.load(); on = [at for at in tone if p[at]]; mine = set(on)
                for x, y in on:
                    if 'of' not in lines: k, t = tone[x, y]; tone[x, y] = (k, max(0, t - lines['darker'])); continue
                    top = len(self.stuffs[lines['of']]['tones']) - 1; rim = sum((x + u, y + v) in mine for u, v in ((1, 0), (-1, 0)))
                    tone[x, y] = (lines['of'], top if rim == 2 else top - 1 if rim or (x, y + 1) in mine else 0)
        colour = {n: [hexc(c) for c in s['tones']] for n, s in self.stuffs.items()}
        return {at: colour[n][t] for at, (n, t) in tone.items()}, {at for at, (n, _) in tone.items() if self.stuffs[n].get('shines')}

    def settle(self, tone):
        """A patch of one tone smaller than `least` px takes the tone most of it touches; one that lights nothing is left out of it."""
        for _ in range(3):
            seen = set()
            for start in sorted(tone):
                if start in seen: continue
                patch, todo, rim = [], [start], {}; seen.add(start); mine = tone[start]
                while todo:
                    x, y = todo.pop(); patch.append((x, y))
                    for u, v in BESIDE:
                        n = (x + u, y + v); t = tone.get(n)
                        if t is None: continue
                        if t != mine: rim[t] = rim.get(t, 0) + 1
                        elif n not in seen: seen.add(n); todo.append(n)
                if len(patch) < self.least and rim:
                    to = max(sorted(rim), key=rim.get)
                    for at in patch: tone[at] = to
