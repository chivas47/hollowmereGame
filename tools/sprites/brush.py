# The brushes of the small pictures (tools/sprites/crops.py 301, items.py 302): pixels kept in a dict until they are
# put on the sheet, leaves along a curve, bodies by the widths of their rows, letter stamps, and the outline.
import math
from carve import hexc, mix, ramp

INK = hexc('#1c2a1e')

class Pad:
    def __init__(s, w=16, h=16, leaf=None): s.w, s.h, s.px, s.leaf = w, h, {}, leaf   # leaf: what digits in art() mean unless it is told
    def put(s, x, y, c):
        if 0 <= x < s.w and 0 <= y < s.h: s.px[(x, y)] = c
    def dots(s, spots, c):
        for x, y in spots: s.put(x, y, c)
    def over(s, cells):
        """a part in front of what is there: what it hides darkens just below and right of it, so the two read apart"""
        for (x, y) in cells:
            for q in ((x + 1, y), (x, y + 1)):
                if q not in cells and q in s.px: s.px[q] = mix(s.px[q], INK, 0.42)
        for (x, y), c in cells.items(): s.put(x, y, c)
    def body(s, cx, y, widths, pal, lean=0.0, ribs=0, glint=True):
        """a solid thing by the widths of its rows, from row y down, lit as round; ribs: grooves down it"""
        n, cells = len(widths), {}
        for j, w in enumerate(widths):
            x0 = round(cx - w / 2 + lean * j + 1e-6)
            for i in range(w):
                nx = (i + 0.5) / w * 2 - 1; ny = (j + 0.5) / n * 2 - 1
                lit = -0.62 * nx - 0.7 * ny + 0.25 * (1 - nx * nx - ny * ny)
                t = 0 if lit > 0.86 else 1 if lit > 0.34 else 2 if lit > -0.3 else 3 if lit > -0.86 else 4
                if not glint: t = max(1, t)
                if ribs and w > 4 and abs(math.sin((nx * 0.98) * ribs * math.pi / 2)) < 0.3 and t < 4: t += 1
                cells[(x0 + i, y + j)] = pal[t]
        s.over(cells); return cells
    def blade(s, x0, y0, x1, y1, w, pal, bend=0.0, fat=0.45, rib=True):
        """a leaf from its foot to its tip, w wide where it is fattest (fat of the way along), its middle pushed aside by bend"""
        mx, my = (x0 + x1) / 2, (y0 + y1) / 2; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1
        qx, qy = mx - dy / L * bend, my + dx / L * bend
        pts = []
        for k in range(33):
            t = k / 32; a, b, c = (1 - t) ** 2, 2 * t * (1 - t), t * t
            pts.append((a * x0 + b * qx + c * x1, a * y0 + b * qy + c * y1, t))
        cells = {}
        for y in range(int(min(p[1] for p in pts) - w) - 1, int(max(p[1] for p in pts) + w) + 2):
            for x in range(int(min(p[0] for p in pts) - w) - 1, int(max(p[0] for p in pts) + w) + 2):
                px, py, t = min(pts, key=lambda p: (p[0] - x) ** 2 + (p[1] - y) ** 2); d = math.hypot(px - x, py - y)
                half = w / 2 * (math.sin(math.pi * min(1, t / fat) / 2) if t < fat else math.cos(math.pi * (t - fat) / (1 - fat) / 2)) ** 0.7
                if d > max(0.5, half): continue
                side = (x - px) * -0.6 + (y - py) * -0.8   # towards the light
                tone = 1 if side > 0.35 else 3 if side < -0.35 else 2
                if rib and w >= 3 and d < 0.5 and 0.1 < t < 0.85: tone = 0
                if t < 0.12: tone = 3
                cells[(x, y)] = pal[tone]
        s.over(cells); return cells
    def stem(s, pts, pal, w=1):
        cells = {}
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for k in range(int(n) + 1):
                x, y = round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n)
                for d in range(w): cells[(x + d, y)] = pal[1 if d == 0 and w > 1 else 2 if d == 0 else 3]
        s.over(cells)
    def art(s, x, y, rows, **pals):
        """letters: 0 to 4 a tone of `leaf`, a to e a tone of `f`, v to z of `g`; . nothing"""
        cells = {}
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in '. ': continue
                k, base = ('leaf', '0') if ch in '01234' else ('f', 'a') if ch in 'abcde' else ('g', 'v')
                cells[(x + i, y + j)] = (pals.get(k) or s.leaf)[ord(ch) - ord(base)]
        s.over(cells)
    def outline(s):
        out = {}
        for (x, y), c in s.px.items():
            for q in ((x + 1, y), (x - 1, y), (x, y - 1), (x, y + 1)):
                if q in s.px or not (0 <= q[0] < s.w and 0 <= q[1] < s.h): continue
                k = mix(c, INK, 0.78)
                if q not in out or sum(k) < sum(out[q]): out[q] = k
        s.px.update(out); return s
