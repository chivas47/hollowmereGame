// Roadmap 167: the art of a mine floor's set-pieces (data/setPieces.js), drawn whole, standing among
// everyone (roadmap 190; it was painted into the floor's background a tile at a time).
// A piece's body is a shape (inside(x, y), in its own pixels) outlined, lit from above and shaded below in its band's
// stone; then its details. Its shadow on the floor is the engine's (roadmap 179, data/casters.js pieceCaster).
import { T } from '../core/constants.js';
import { r as dot } from './pixel.js';
import { rng } from '../core/random.js';
import { SET_PIECES } from '../data/setPieces.js';
import { PIECE_GROW } from '../data/caveHeight.js';

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (h, to, k) => { const a = hexRgb(h); return `rgb(${a.map((v) => Math.round(v + (to - v) * k)).join(',')})`; };
const inks = (base) => ({ o: mix(base, 0, 0.72), d: mix(base, 0, 0.32), m: mix(base, 0, 0), l: mix(base, 255, 0.22), h: mix(base, 255, 0.5) });
const ell = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
const any = (...fs) => (x, y) => fs.some((f) => f(x, y));
const box = (x0, y0, x1, y1) => (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

// Roadmap 190: a piece is drawn in its footprint's pixels and stood taller (data/caveHeight.js PIECE_GROW): grow maps
// those pixels onto the screen's, from the middle of its bottom row, always whole ones.
let grow = { X: 0, Y: 0, sx: 1, sy: 1 };
const gx = (x) => Math.round(grow.X + (x - grow.X) * grow.sx), gy = (y) => Math.round(grow.Y + (y - grow.Y) * grow.sy);
const r = (g, x, y, w, h, c) => { const a = gx(x), b = gy(y); dot(g, a, b, w === 1 ? 1 : Math.max(1, gx(x + w) - a), h === 1 ? 1 : Math.max(1, gy(y + h) - b), c); };
// The body: inside over w x h pixels at (X, Y), in ink k. Grown before it is inked, so its outline stays one pixel.
function body(g, X0, Y0, w0, h0, shape, k) {
  const X = gx(X0), Y = gy(Y0), w = gx(X0 + w0) - X, h = gy(Y0 + h0) - Y;
  const inside = (x, y) => shape(Math.min(w0 - 1, Math.floor((x + 0.5) * w0 / w)), Math.min(h0 - 1, Math.floor((y + 0.5) * h0 / h)));
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
  const run = (x, y, dx, dy) => { let n = 1; while (at(x + dx * n, y + dy * n)) n++; return n; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!at(x, y)) continue;
    const edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
    const up = run(x, y, 0, -1), down = run(x, y, 0, 1), left = run(x, y, -1, 0), right = run(x, y, 1, 0);
    dot(g, X + x, Y + y, 1, 1, edge ? k.o : up === 2 ? k.h : up === 3 || left === 2 ? k.l : down <= 3 || right === 2 ? k.d : k.m);
  }
}
const BARK = inks('#6a4a30'), WOOD = '#c89a60', RING = '#9a7040', MOSS = ['#3e5a24', '#6a8a3a'];

export const PIECE_ART = {
  trunk(g, X, Y, k, R) {   // a fallen trunk filling its 3x2 tiles (all of them are solid), its roots torn up at one end, moss along its back
    for (let i = 0; i < 8; i++) {   // the roots
      let x = 9, y = 3 + i * 3.5 | 0;
      for (let s = 0; s < 9; s++) { r(g, X + x, Y + y, 1, 1, s < 3 ? BARK.d : BARK.o); x -= 1; y += Math.round((R() - 0.5) * 2.4) + (i < 3 ? -1 : i > 4 ? 1 : 0) * (s % 2); y = Math.max(1, Math.min(30, y)); }
    }
    body(g, X + 7, Y + 3, 38, 27, box(0, 0, 37, 26), BARK);
    for (let i = 0; i < 6; i++) r(g, X + 11 + i * 5, Y + 10 + (i % 2) * 8, 3, 1, BARK.d);
    for (let i = 0; i < 4; i++) r(g, X + 13 + i * 7, Y + 14 + (i % 2) * 6, 4, 1, BARK.d);
    body(g, X + 41, Y + 3, 7, 27, ell(3.5, 13.5, 3.5, 13.5), { ...BARK, m: WOOD, l: WOOD, h: '#e0b878', d: RING });
    r(g, X + 44, Y + 9, 1, 15, RING);
    for (let i = 0; i < 5; i++) { const x = 9 + (R() * 30 | 0); r(g, X + x, Y + 3, 4, 2, MOSS[0]); r(g, X + x + 1, Y + 3, 2, 1, MOSS[1]); }
  },
  stump(g, X, Y, k, R) {   // a great stump, cut long ago, its roots gripping the floor
    [[3, 26, -1], [27, 26, 1], [8, 28, -1], [22, 28, 1]].forEach(([x, y, d]) => { r(g, X + x - (d < 0 ? 4 : 0), Y + y, 5, 2, BARK.o); r(g, X + x - (d < 0 ? 3 : 0), Y + y, 3, 1, BARK.m); });
    body(g, X + 4, Y + 8, 24, 21, box(0, 0, 23, 20), BARK);
    for (let i = 0; i < 4; i++) r(g, X + 7 + i * 5, Y + 14, 1, 12, BARK.d);
    body(g, X + 4, Y + 4, 24, 10, ell(12, 5, 12, 5), { ...BARK, m: WOOD, l: WOOD, h: '#e0b878', d: RING });
    for (const rr of [8, 5, 2]) for (let a = 0; a < 24; a++) { const t = a / 24 * 6.283; r(g, X + 16 + Math.round(Math.cos(t) * rr), Y + 9 + Math.round(Math.sin(t) * rr * 0.4), 1, 1, RING); }
    for (let i = 0; i < 3; i++) r(g, X + 6 + (R() * 18 | 0), Y + 13, 3, 1, MOSS[0]);
  },
  head(g, X, Y, k, R) {   // a great stone head, toppled on its side, eyes shut
    body(g, X + 2, Y + 4, 28, 26, any(ell(14, 13, 13, 12), box(4, 16, 23, 25)), k);
    r(g, X + 9, Y + 12, 5, 1, k.o); r(g, X + 18, Y + 12, 5, 1, k.o); r(g, X + 10, Y + 13, 3, 1, k.d); r(g, X + 19, Y + 13, 3, 1, k.d);   // shut eyes
    r(g, X + 15, Y + 13, 2, 6, k.d); r(g, X + 14, Y + 19, 4, 1, k.o);   // the nose
    r(g, X + 12, Y + 22, 8, 1, k.o); r(g, X + 13, Y + 23, 6, 1, k.d);   // the lips
    for (let y = 6, x = 22; y < 26; y++) { r(g, X + x, Y + y, 1, 1, k.o); x += [0, 1, -1][R() * 3 | 0]; }   // a crack
    for (let i = 0; i < 4; i++) { const x = 6 + (R() * 18 | 0); r(g, X + x, Y + 5 + (R() * 3 | 0), 3, 1, MOSS[0]); }
  },
  column(g, X, Y, k, R) {   // a broken column on its plinth, rubble at its foot
    const top = 3 + (R() * 4 | 0);
    body(g, X + 1, Y + 26, 14, 5, box(0, 0, 13, 4), k);
    body(g, X + 3, Y + top, 10, 27 - top, (x, y) => y > (x < 5 ? x % 3 : (9 - x) % 4), k);
    for (const x of [5, 8, 10]) r(g, X + x, Y + top + 5, 1, 21 - top, k.d);
    r(g, X, Y + 29, 2, 2, k.m); r(g, X + 14, Y + 28, 2, 2, k.d);
  },
  icefall(g, X, Y, k, R) {   // ice frozen in a fall from the roof, white streaks down it
    const tips = Array.from({ length: 8 }, () => 1 + (R() * 9 | 0));
    body(g, X + 1, Y + 1, 30, 29, (x, y) => y > tips[Math.floor(x / 4)] + Math.abs((x % 4) - 1.5) * 2 && y < 28 - Math.abs(x - 14.5) * 0.25, k);
    for (let i = 0; i < 6; i++) { const x = 4 + i * 4 + (R() * 2 | 0); r(g, X + x, Y + 10 + (R() * 4 | 0), 1, 10 + (R() * 6 | 0), '#ffffff'); }
    r(g, X + 6, Y + 26, 20, 2, 'rgba(255,255,255,.35)');
  },
  sarcophagus(g, X, Y, k, R) {   // a stone coffin, a figure carved on its lid
    body(g, X + 1, Y + 2, 30, 13, box(0, 0, 29, 12), k);
    r(g, X + 3, Y + 4, 26, 1, k.o); r(g, X + 3, Y + 11, 26, 1, k.o);
    r(g, X + 6, Y + 6, 4, 4, k.l); r(g, X + 10, Y + 7, 14, 2, k.l); r(g, X + 13, Y + 6, 2, 4, k.d);   // the figure: head, body, crossed hands
    r(g, X + 24, Y + 6, 2, 1, k.d); r(g, X + 24, Y + 9, 2, 1, k.d);
    if (R() < 0.5) { r(g, X + 20, Y + 2, 6, 2, k.o); r(g, X + 21, Y + 3, 4, 1, '#1a1410'); }   // the lid knocked aside
  },
  forge(g, X, Y, k, R) {   // a fallen-in furnace, coals still glowing in its mouth
    body(g, X + 2, Y + 4, 28, 26, any(ell(14, 14, 13, 13), box(1, 14, 26, 25)), k);
    for (let y = 9; y < 26; y += 4) for (let x = 3 + (y % 8 ? 2 : 0); x < 26; x += 6) r(g, X + 2 + x, Y + 4 + y, 4, 1, k.d);   // the brick courses
    r(g, X + 9, Y + 17, 14, 11, k.o); r(g, X + 10, Y + 18, 12, 10, '#2a0e06');
    for (let i = 0; i < 10; i++) r(g, X + 11 + (R() * 10 | 0), Y + 23 + (R() * 4 | 0), 2, 1, ['#e8601e', '#ffb040', '#ffe08a'][i % 3]);
    r(g, X + 6, Y + 3, 5, 3, k.o); r(g, X + 20, Y + 5, 4, 2, k.o);   // where its dome fell in
  },
  geode(g, X, Y, k, R) {   // a geode the size of a cart, split open, its hollow full of crystal
    body(g, X + 1, Y + 3, 30, 27, ell(15, 14, 14.5, 13), k);
    r(g, X + 7, Y + 9, 18, 16, k.o); r(g, X + 8, Y + 10, 16, 14, '#1c1230');
    for (let i = 0; i < 7; i++) {
      const x = 9 + i * 2 + (R() * 2 | 0), h = 4 + (R() * 8 | 0), c = R() < 0.5 ? ['#c8b0ff', '#8a6ad8'] : ['#a8e8ff', '#5a9ac8'];
      r(g, X + x, Y + 23 - h, 2, h, c[1]); r(g, X + x, Y + 23 - h, 1, h, c[0]); r(g, X + x, Y + 22 - h, 1, 1, '#ffffff');
    }
  },
  basalt(g, X, Y, k, R) {   // a column of basalt, six-sided, its top worn flat
    const top = 4 + (R() * 8 | 0);
    body(g, X + 1, Y + top, 14, 30 - top, (x, y) => !(y < 3 && (x < 2 - y || x > 11 + y)), k);
    r(g, X + 3, Y + top + 1, 10, 3, k.h); r(g, X + 7, Y + top + 5, 1, 24 - top, k.d); r(g, X + 3, Y + top + 5, 1, 24 - top, k.l);
  },
  // 204: the catacombs'
  pillar(g, X, Y, k, R) {   // a round pier holding up the vault: base, shaft, spreading capital
    body(g, X + 1, Y + 13, 14, 3, box(0, 0, 13, 2), k); body(g, X + 3, Y + 3, 10, 11, box(0, 0, 9, 10), k); body(g, X, Y, 16, 4, (x, y) => x >= y / 2 && x <= 15 - y / 2, k);
    r(g, X + 6, Y + 4, 1, 9, k.l); r(g, X + 10, Y + 4, 1, 9, k.d); if (R() < 0.6) { r(g, X + 5 + (R() * 4 | 0), Y + 6 + (R() * 3 | 0), 3, 1, k.o); }
    r(g, X + 3, Y + 12, 4, 1, '#4e5a40');
  },
  effigy(g, X, Y, k) {   // a tomb with its owner carved lying on it, hands together
    body(g, X + 1, Y + 5, 30, 11, box(0, 0, 29, 10), k);
    for (let i = 0; i < 5; i++) { r(g, X + 4 + i * 5, Y + 10, 4, 4, k.d); r(g, X + 5 + i * 5, Y + 10, 2, 4, k.o); }   // an arcade along its side
    body(g, X + 3, Y + 1, 26, 7, any(ell(4, 3.5, 3.5, 3.5), (x, y) => x > 6 && x < 24 && y > 0 && y < 6), { ...k, m: k.l, l: k.h });
    r(g, X + 12, Y + 3, 4, 2, k.h); r(g, X + 17, Y + 4, 10, 1, k.d); r(g, X + 5, Y + 4, 1, 1, k.o); r(g, X + 27, Y + 2, 2, 4, k.d);
  },
  candles(g, X, Y) {   // an iron stand of candles, wax run down it
    r(g, X + 7, Y + 6, 2, 8, '#3a393f'); r(g, X + 4, Y + 14, 8, 1, '#2b2a2e'); r(g, X + 2, Y + 7, 12, 1, '#56555c');
    for (const [a, h] of [[2, 3], [5, 4], [7, 5], [10, 4], [13, 3]]) { r(g, X + a, Y + 7 - h, 1, h, '#e8e0c4'); r(g, X + a, Y + 5 - h, 1, 2, '#ffb84a'); r(g, X + a, Y + 5 - h, 1, 1, '#fff1b8'); }
    r(g, X + 5, Y + 8, 1, 2, '#d8cfae'); r(g, X + 10, Y + 8, 1, 3, '#d8cfae');
  },
  saint(g, X, Y, k) {   // a stone figure in a cowl, its face worn off
    body(g, X + 2, Y + 13, 12, 3, box(0, 0, 11, 2), k); body(g, X + 3, Y + 4, 10, 10, (x, y) => x >= 2 - y / 4 && x <= 7 + y / 4, k); body(g, X + 5, Y, 6, 5, ell(3, 2.5, 3, 2.7), k);
    r(g, X + 6, Y + 2, 4, 2, k.o); r(g, X + 6, Y + 7, 4, 1, k.h); r(g, X + 7, Y + 8, 1, 5, k.d); r(g, X + 10, Y + 8, 1, 5, k.d);
  },
  altar(g, X, Y, k) {   // a stone table under a rotted cloth, a cup on it
    body(g, X + 3, Y + 7, 42, 9, box(0, 0, 41, 8), k); body(g, X + 1, Y + 3, 46, 5, box(0, 0, 45, 4), k);
    r(g, X + 12, Y + 3, 24, 9, '#5a2430'); r(g, X + 12, Y + 3, 24, 1, '#8a3a48'); for (let i = 0; i < 6; i++) r(g, X + 13 + i * 4, Y + 11 + (i % 2), 2, 1, '#c9a43a');
    r(g, X + 22, Y, 4, 2, '#d9a43a'); r(g, X + 23, Y + 2, 2, 2, '#946a1e');
  },
  bell(g, X, Y) {   // the vault's great bell, fallen, sunk a little into the floor, its side split
    const b = inks('#8a6a32'); body(g, X + 3, Y + 6, 26, 24, (x, y) => Math.abs(x - 12.5) <= 5 + y * 0.32 + (y > 19 ? 2 : 0), b); body(g, X + 13, Y + 2, 6, 6, ell(3, 3, 3, 3), b);
    r(g, X + 6, Y + 24, 20, 1, b.o); r(g, X + 9, Y + 13, 14, 1, b.h); for (let i = 0; i < 9; i++) r(g, X + 20 + (i % 3) - 1, Y + 14 + i, 1, 1, b.o); r(g, X + 6, Y + 27, 5, 2, '#5f8a72');
  },
  cairn(g, X, Y, k, R) {   // stones stacked by someone long gone
    [[0, 23, 16, 8], [2, 16, 12, 8], [3, 10, 10, 7], [5, 4, 7, 7]].forEach(([x, y, w, h], i) => body(g, X + x + (i % 2 ? (R() * 2 | 0) : 0), Y + y, w, h, ell(w / 2, h / 2, w / 2, h / 2), k));
  },
};

// Set-piece p (map.pieces) whole, drawn on g where it stands, in the stone of its look. Painted once and kept: it is
// drawn every frame, sorted with everyone (systems/caveHeight.js).
const kept = new Map(), KEEP = 120, PAD = 40;   // PAD: px kept free round the footprint for what grows past it
export function drawWholePiece(g, p, look) { g.drawImage(paintPiece(p, look), p.x * T - PAD, p.y * T - PAD); }
export function paintPiece(p, look) {
  const key = `${look}|${p.kind}|${p.x}|${p.y}`, w = p.w * T, h = p.h * T;
  let cv = kept.get(key);
  if (!cv) {
    cv = Object.assign(document.createElement('canvas'), { width: w + PAD * 2, height: h + PAD * 2 });
    const [sx, sy] = PIECE_GROW[p.kind] || [1, 1];
    grow = { X: PAD + w / 2, Y: PAD + h, sx, sy };
    PIECE_ART[p.kind]?.(cv.getContext('2d'), PAD, PAD, inks(SET_PIECES[look]?.stone || '#7a7470'), rng(p.x * 977 + p.y * 131 + 1));
    if (kept.size >= KEEP) kept.delete(kept.keys().next().value);
    kept.set(key, cv);
  }
  return cv;
}
