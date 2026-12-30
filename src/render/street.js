// 354: what stands along the streets, made with the brush (render/brush.js) and kept as pictures (render/stamp.js): the lamp
// posts (systems/nightlights.js), the Saturday stall (systems/stalls.js), the washing on the lines (systems/sway.js), and the
// benches and garden beds (systems/street.js).
import { T } from '../core/constants.js';
import { TILE } from '../data/tiles.js';
import { Brush } from './brush.js';
import { stamped } from './stamp.js';
import { rng } from '../core/random.js';

const IRON = ['#23272d', '#39414a', '#56616c', '#7d8a96'], SNOW = ['#cfdde6', '#f2f6f8'];
const WOOD = ['#5c3a20', '#8a5a32', '#b0804a', '#d0a468'], RED = ['#7e2c28', '#b8443a', '#de6a56'], CREAM = ['#c8b48a', '#ecdfbc', '#faf4de'], GREEN = ['#3a6a2c', '#5a9040', '#86b85a'], GOLD = ['#a87628', '#d8a840', '#f0cc6a'];
export const toned = (hex, k) => '#' + [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.max(0, Math.min(255, Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k))).toString(16).padStart(2, '0'); }).join('');
const stamp = (c, key, x, y, w, h, make) => stamped(c, key, x, y, w, h, (g, X, Y) => make().paint(g, X, Y));

// ---- A lamp post: a fluted iron post on a stepped foot, a bar for the lamplighter's ladder, a lantern wider at the top.
// foot: px from its tile's top to the ground; glass: its panes [x, y, w, h], from the picture's top left.
export const LAMP = { w: 15, h: 40, foot: 15, glass: [4, 7, 7, 8] };
export function lampBrush(lit = false, snow = false) {
  const b = new Brush(LAMP.w, LAMP.h), m = 7, G = lit ? ['#f2b24a', '#ffe08a', '#fff6d0'] : ['#8fa9b6', '#bcd2dc', '#eaf4f8'];
  b.r(m, 1, 1, 2, IRON[3]).r(m - 1, 3, 3, 1, IRON[2]).r(m - 3, 4, 7, 1, IRON[2]).r(m - 3, 4, 3, 1, IRON[3]).r(m - 5, 5, 11, 2, IRON[1]).r(m - 5, 5, 11, 1, IRON[2]).r(m - 5, 5, 4, 1, IRON[3]);   // finial and hood
  for (let i = 0; i < 8; i++) {   // the panes, narrowing downwards
    const a = i < 3 ? 4 : i < 6 ? 3 : 2;
    b.r(m - a, 7 + i, a * 2 + 1, 1, G[i < 6 ? 1 : 0]).dot(m - a, 7 + i, IRON[2]).dot(m + a, 7 + i, IRON[0]).dot(m, 7 + i, IRON[1]);
  }
  b.r(m - 2, 8, 1, 4, G[2]).dot(m - 3, 8, G[2]).dot(m + 2, 8, G[2]);
  if (lit) b.r(m, 9, 1, 4, '#ffffff').r(m - 1, 10, 3, 3, '#fffbe6');
  b.r(m - 2, 15, 5, 1, IRON[2]).r(m - 1, 16, 3, 1, IRON[1]);
  b.r(m - 4, 18, 9, 1, IRON[2]).dot(m - 4, 18, IRON[3]).dot(m + 4, 18, IRON[1]);   // the ladder bar
  b.r(m - 1, 17, 1, 17, IRON[3]).r(m, 17, 1, 17, IRON[2]).r(m + 1, 17, 1, 17, IRON[0]).r(m - 1, 24, 3, 1, IRON[2]);   // the post, a ring round it
  b.r(m - 2, 32, 5, 3, IRON[1]).r(m - 2, 32, 5, 1, IRON[3]).r(m - 3, 35, 7, 3, IRON[1]).r(m - 3, 35, 7, 1, IRON[2]).dot(m - 3, 35, IRON[3]).r(m + 2, 33, 1, 5, IRON[0]);
  if (snow) b.r(m - 3, 3, 7, 1, SNOW[1]).r(m - 5, 4, 11, 1, SNOW[1]).r(m - 4, 5, 9, 1, SNOW[0]).r(m, 1, 1, 1, SNOW[1]).r(m - 4, 17, 3, 1, SNOW[1]).r(m + 2, 17, 3, 1, SNOW[1]).r(m - 3, 34, 2, 1, SNOW[1]).r(m + 2, 34, 2, 1, SNOW[1]);
  return b.outline();
}
const lampAt = (x, y) => [x * T + 1, y * T + LAMP.foot - LAMP.h + 1];
export const glowAt = (x, y) => { const [X, Y] = lampAt(x, y), [a, b, w, h] = LAMP.glass; return { x: X + a + w / 2, y: Y + b + h / 2 }; };   // where its light is
export const drawLamp = (c, x, y, lit, snow) => stamp(c, `lamp|${lit}|${snow}`, ...lampAt(x, y), LAMP.w, LAMP.h, () => lampBrush(lit, snow));
// Its glass alone, laid over the dark.
export function drawLampLit(c, x, y) {
  const [X, Y] = lampAt(x, y), [a, b, w, h] = LAMP.glass, Gx = LAMP.w;
  stamped(c, 'lampglass', X, Y, Gx, LAMP.h, (g, sx, sy) => { const L = lampBrush(true); for (let j = 0; j < LAMP.h; j++) for (let i = 0; i < Gx; i++) if (i < a || i >= a + w || j < b || j >= b + h) L.dot(i, j, null); L.paint(g, sx, sy); });
}

// ---- The Saturday stall: a striped awning on posts over a plank counter two tiles wide, the week's goods on it while it is open
// (goods: which seller's, or null when it is shut: the counter swept, the crates stacked under a cloth).
export const STALL_ART = { w: 42, h: 44, dx: 5, foot: 15 };
const JAR = (c) => (b, x, y) => b.r(x, y - 5, 4, 5, c[1]).r(x, y - 5, 1, 5, c[2]).r(x + 3, y - 4, 1, 4, c[0]).r(x, y - 6, 4, 1, CREAM[1]);
const heap = (tones, tops) => (b, x, y) => { b.r(x, y - 3, 8, 3, WOOD[1]).r(x, y - 3, 8, 1, WOOD[3]).r(x, y - 1, 8, 1, WOOD[0]); for (const [a, h] of [[1, 5], [4, 6], [6, 5]]) { b.r(x + a - 1, y - h, 2, 2, tones[1]).dot(x + a - 1, y - h, tones[2]); if (tops) b.dot(x + a, y - h - 1, tops); } };
const cloth = (c) => (b, x, y) => { for (let i = 0; i < 3; i++) b.r(x, y - 2 - i * 2, 7, 2, c[i]).r(x, y - 2 - i * 2, 7, 1, toned(c[i], 1.35)); };
const GOODS = {
  nell: [heap(['#a5521e', '#e2843a', '#f6ac62'], GREEN[1]), heap(['#6e1f3c', '#a8325a', '#d05c82'], GREEN[1]), JAR(['#a8561c', '#e08a34', '#f6b566'])],
  ysolde: [JAR(['#a87018', '#e8a828', '#ffd468']), cloth(['#5f8fb5', '#e8dab4', '#b8443a']), heap(['#8a5a22', '#d09a48', '#f0c878'])],
  ferran: [heap(['#3a4a54', '#5f7a86', '#94b0ba']), heap(['#8a2c20', '#c8543a', '#ec8462']), heap(['#5a4a3a', '#8f7858', '#c0a880'])],
};
export function stallBrush(goods = null, snow = false) {
  const b = new Brush(STALL_ART.w, STALL_ART.h), F = STALL_ART.h - 2;
  for (const [x, c] of [[6, WOOD[2]], [34, WOOD[1]]]) b.r(x, 10, 2, F - 10, c).r(x + 1, 10, 1, F - 10, WOOD[0]);   // posts
  if (goods) { b.r(8, 13, 26, 1, WOOD[0]); for (const [x, c] of [[12, GREEN], [20, RED], [28, GOLD]]) b.r(x, 14, 1, 1, WOOD[2]).r(x - 1, 15, 3, 4, c[1]).r(x - 1, 15, 1, 4, c[2]).dot(x, 19, c[0]); }   // bunches hung from the back rail
  // the counter: a plank top, a boarded front between its posts
  b.r(6, 31, 30, F - 32, WOOD[1]);
  for (let x = 6; x < 36; x += 6) b.r(x, 31, 1, F - 32, WOOD[0]).r(x + 1, 31, 1, F - 32, WOOD[2]);
  b.r(6, F - 2, 30, 1, WOOD[0]).r(4, 27, 34, 3, WOOD[2]).r(4, 27, 34, 1, WOOD[3]).r(4, 30, 34, 1, WOOD[0]);
  if (goods) (GOODS[goods] || GOODS.nell).forEach((put, i) => put(b, [7, 18, 28][i], 28));
  else {   // shut: a cloth over what is left on the counter, tied with cord
    b.r(12, 23, 17, 5, CREAM[0]).r(13, 21, 13, 3, CREAM[0]).r(13, 21, 13, 1, CREAM[2]).r(12, 23, 4, 4, CREAM[1]).r(15, 22, 8, 2, CREAM[1]).r(17, 24, 1, 4, WOOD[1]).r(23, 23, 1, 5, WOOD[1]).r(26, 24, 2, 4, toned(CREAM[0], 0.85));
  }
  // the awning, its far edge higher than its near one, scalloped
  for (let x = 1; x < 41; x++) {
    const n = Math.floor((x - 1) / 5), k = n % 2 ? CREAM : RED, in_ = Math.max(0, 5 - x, x - 36);
    b.r(x, 2 + in_, 1, 8 - in_, k[1]).r(x, 2 + in_, 1, 1, k[2]).r(x, 8, 1, 2, k[0]).r(x, 10, 1, [1, 2, 3, 2, 1][(x - 1) % 5], k[1]);
  }
  if (snow) b.snow(3).r(4, 27, 5, 1, SNOW[1]).r(33, 27, 5, 1, SNOW[1]);
  return b.outline();
}
export const drawStall = (c, X, Y, goods, snow) => stamp(c, `stall|${goods}|${snow}`, X - STALL_ART.dx, Y + STALL_ART.foot - STALL_ART.h + 1, STALL_ART.w, STALL_ART.h, () => stallBrush(goods, snow));

// ---- The washing: [w, h] and what each piece is cut like, pegged by its top edge. b: the brush, [d, m, l]: its colour's tones.
const fold = (b, x, y, h, [d]) => b.r(x, y, 1, h, d);
export const WASH = {
  shirt: { w: 11, h: 10, cut(b, k) { b.r(2, 0, 7, 10, k[1]).r(0, 0, 11, 3, k[1]).r(0, 3, 2, 1, k[0]).r(9, 3, 2, 1, k[0]).r(4, 0, 3, 1, k[0]).r(0, 0, 4, 1, k[2]).r(7, 0, 4, 1, k[2]).r(2, 3, 1, 6, k[2]).r(8, 3, 1, 6, k[0]).r(2, 9, 7, 1, k[0]); fold(b, 5, 3, 5, k); } },
  trousers: { w: 8, h: 11, cut(b, k) { b.r(0, 0, 8, 4, k[1]).r(0, 4, 3, 7, k[1]).r(5, 4, 3, 7, k[1]).r(0, 0, 8, 1, k[2]).r(0, 1, 1, 9, k[2]).r(5, 5, 1, 5, k[2]).r(2, 5, 1, 5, k[0]).r(7, 2, 1, 8, k[0]).r(0, 10, 3, 1, k[0]).r(5, 10, 3, 1, k[0]).r(4, 1, 1, 3, k[0]); } },
  sheet: { w: 13, h: 11, cut(b, k) { b.r(0, 0, 13, 11, k[1]).r(0, 0, 13, 1, k[2]).r(0, 9, 13, 1, k[0]).r(0, 10, 13, 1, k[2]); for (const x of [3, 7, 10]) { fold(b, x, 2, 7, k); b.r(x + 1, 1, 1, 6, k[2]); } } },
  towel: { w: 7, h: 9, cut(b, k) { b.r(0, 0, 7, 9, k[1]).r(0, 0, 7, 1, k[2]).r(0, 6, 7, 1, '#f2f2ee').r(0, 8, 7, 1, k[0]).r(6, 1, 1, 7, k[0]); fold(b, 3, 1, 4, k); } },
  sock: { w: 5, h: 7, cut(b, k) { b.r(0, 0, 3, 7, k[1]).r(0, 4, 5, 3, k[1]).r(0, 0, 3, 1, '#f2f2ee').r(0, 1, 1, 5, k[2]).r(0, 6, 5, 1, k[0]).dot(4, 4, k[2]); } },
};
export const SWING = 3;   // px either side of a piece's picture for its hem to blow into
export function washBrush(kind, col, s = 0) {
  const { w, h, cut } = WASH[kind], a = new Brush(w, h), b = new Brush(w + SWING * 2, h + 2);
  cut(a, [toned(col, 0.74), col, toned(col, 1.4)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a.at(x, y)) b.dot(SWING + x + Math.round(s * (y / (h - 1)) ** 1.4), y + 1, a.at(x, y));
  b.outline();
  for (const x of [1, w - 2]) b.r(SWING + x, 0, 1, 2, '#e0c08a');   // pegs
  return b;
}
export const drawWash = (c, kind, col, x, y, s) => stamp(c, `wash|${kind}|${col}|${s}`, x - SWING, y - 1, WASH[kind].w + SWING * 2, WASH[kind].h + 2, () => washBrush(kind, col, s));
export function lineBrush(span, sag, snow = false) {
  const b = new Brush(span + 8, 22);
  for (const x of [3, 3 + span]) { b.r(x, 1, 2, 19, WOOD[1]).r(x, 1, 1, 19, WOOD[2]).r(x - 2, 2, 6, 2, WOOD[1]).r(x - 2, 2, 6, 1, WOOD[3]); if (snow) b.r(x - 2, 1, 6, 1, SNOW[1]); }
  b.outline();
  for (let i = 2; i < span; i++) b.dot(3 + i, 3 + sag(i), '#e6dcc4');
  return b;
}
export const drawWashLine = (c, x, y, span, sag, snow) => stamp(c, `line|${span}|${snow}`, x - 3, y - 7, span + 8, 22, () => lineBrush(span, sag, snow));

// ---- 353: the outdoor benches: oak slats and arms on cast-iron ends. A bench runs over as many bench tiles as stand together, two for
// every one in the village and the town (data/maps.js), seen from the front or from either side; each tile is a seat
// (systems/seats.js). systems/street.js stands them among everyone.
const OAK = ['#6b4224', '#8f5c30', '#b57c44', '#cf9a5c', '#e6bd80'], RAIL = ['#262b31', '#3d464f', '#66727d'];
export const RISE = 9;   // px the back stands over its (upper) tile's top edge
const FACES = { [TILE.bench]: 'down', [TILE.benchRight]: 'right', [TILE.benchLeft]: 'left' };

// Every bench on a grid: { x, y (its first tile), n (tiles long), dir }. Side by side they run across, side-on ones down.
export const LONG = 2;
export function benchRuns(grid) {
  const out = [], done = new Set();
  grid.forEach((row, y) => [...row].forEach((t, x) => {
    const dir = FACES[t]; if (!dir || done.has(`${x},${y}`)) return;
    const [dx, dy] = dir === 'down' ? [1, 0] : [0, 1]; let n = 1;
    while (n < LONG && grid[y + dy * n]?.[x + dx * n] === t) n++;
    for (let i = 0; i < n; i++) done.add(`${x + dx * i},${y + dy * i}`);
    out.push({ x, y, n, dir });
  }));
  return out;
}

// A slat w px long: lit along its top, its grain a darker fleck here and there.
function slat(b, x, y, w, h, [d, m, l], seed) {
  b.r(x, y, w, h, m).r(x, y, w, 1, l).r(x, y + h - 1, w, 1, h > 2 ? d : m);
  for (let i = 3 + (seed * 5) % 7; i < w - 3; i += 9 + (seed + i) % 4) b.r(x + i, y + (h > 2 ? 1 : 0), 2, 1, h > 2 ? d : m);
}
function front(n, snow) {
  const w = n * T, b = new Brush(w, RISE + T), end = [1, w - 4];
  for (const x of end) b.r(x + 1, 2, 2, 12, RAIL[0]).r(x + 1, 2, 1, 12, RAIL[1]);   // the iron behind the back
  slat(b, 2, 2, w - 4, 3, OAK.slice(1, 4), 1); b.r(2, 2, w - 4, 1, OAK[4]);
  slat(b, 2, 6, w - 4, 3, OAK.slice(1, 4), 2);
  slat(b, 2, 10, w - 4, 2, OAK.slice(0, 3), 3);
  slat(b, 2, 13, w - 4, 2, OAK.slice(2, 5), 4); slat(b, 2, 15, w - 4, 2, OAK.slice(1, 4), 5); b.r(2, 17, w - 4, 1, OAK[0]);   // the seat and its front edge
  for (const x of end) {   // an arm, its post, a foot turned out
    b.r(x, 10, 3, 1, OAK[4]).r(x, 11, 3, 1, OAK[2]).r(x, 12, 1, 5, RAIL[1]).r(x + 2, 12, 1, 5, RAIL[0]);
    b.r(x, 17, 3, 5, RAIL[0]).r(x, 17, 1, 5, RAIL[2]).r(x + 1, 17, 1, 5, RAIL[1]);
    b.r(x === end[0] ? x - 1 : x, 22, 4, 1, RAIL[1]);
  }
  if (n > 1) b.r(w / 2 - 1, 18, 2, 4, RAIL[0]).r(w / 2 - 1, 18, 1, 4, RAIL[1]);
  if (snow) {
    b.r(2, 1, w - 4, 1, SNOW[1]).r(3, 0, w - 9, 1, SNOW[1]).r(2, 2, w - 4, 1, SNOW[0]);   // along the back, and blown into the seat's corners
    b.r(4, 13, 6, 1, SNOW[1]).r(4, 14, 4, 1, SNOW[0]).r(w - 9, 13, 5, 1, SNOW[1]).r(w - 7, 14, 3, 1, SNOW[0]);
    for (const x of end) b.r(x, 9, 3, 1, SNOW[1]);
  }
  return b.outline();
}
// Facing right: its back a long edge on the left, the slats of the seat running away from you, the near end's iron in front.
function side(n, snow) {
  const h = n * T, H = RISE + h, b = new Brush(T, H), foot = H - 3, seat = foot - 7, back = seat - 8;   // y of the ground, the seat and the top of the back, all at the near end
  b.r(12, 5, 2, 6, RAIL[1]).r(4, 3, 10, 1, OAK[4]).r(4, 4, 10, 1, OAK[2]);   // the far arm
  for (const [i, x] of [4, 7, 10].entries()) {
    b.r(x, 8, 3, seat - 8, OAK[2 + (i > 0)]).r(x, 8, 1, seat - 8, OAK[3 + (i > 0)]).r(x + 2, 8, 1, seat - 8, OAK[1]);
    for (let y = 11 + i * 4; y < seat - 2; y += 11) b.r(x + 1, y, 1, 2, OAK[1]);
  }
  b.r(4, seat, 9, 2, OAK[1]).r(4, seat + 1, 9, 1, OAK[0]);   // the seat's near edge
  b.r(1, 1, 3, back, OAK[3]).r(1, 1, 1, back, OAK[4]).r(3, 1, 1, seat, OAK[0]);   // the top of the back, its near end under it
  b.r(1, back + 1, 2, seat - back + 1, OAK[1]).r(1, back + 1, 1, seat - back + 1, OAK[2]).r(1, back + 4, 2, 1, OAK[0]);
  b.r(2, seat, 2, foot - seat, RAIL[1]).r(2, seat, 1, foot - seat, RAIL[2]).r(1, foot, 4, 1, RAIL[1]);
  b.r(12, seat - 2, 2, foot - seat + 2, RAIL[1]).r(12, seat - 2, 1, foot - seat + 2, RAIL[2]).r(3, seat - 4, 11, 1, OAK[4]).r(3, seat - 3, 11, 1, OAK[1]).r(11, foot, 4, 1, RAIL[1]);
  b.r(4, foot - 2, 8, 1, RAIL[0]);
  if (snow) b.r(1, 1, 2, back - 1, SNOW[1]).r(3, 2, 1, back - 2, SNOW[0]).r(4, 8, 4, 3, SNOW[1]).r(4, 11, 2, 2, SNOW[0]).r(4, 2, 9, 1, SNOW[1]).r(5, seat - 5, 8, 1, SNOW[1]);
  return b.outline();
}
// The picture of a bench as colours, null where it is clear. Facing left is facing right mirrored: one bench, one joinery.
export function benchPixels(n, dir, snow) {
  if (dir === 'down') return front(n, snow);
  const b = side(n, snow); if (dir === 'right') return b;
  const m = new Brush(b.w, b.h);
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) m.dot(b.w - 1 - x, y, b.at(x, y));
  return m;
}
// Draws one whose first tile's top left is (X, Y).
export const drawBench = (c, X, Y, n = 1, dir = 'down', snow = false) => stamp(c, `bench|${n}|${dir}|${snow}`, X, Y - RISE, dir === 'down' ? n * T : T, RISE + (dir === 'down' ? T : n * T), () => benchPixels(n, dir, snow));

// ---- The neighbours' garden beds. The garden tiles that stand together are one bed: a timber frame round dark soil,
// rows of plants (rowsOf), and what grows in it changes with the season. systems/street.js draws them.
const SOIL = ['#38220f', '#4c301a', '#634226'], LEAF = ['#2f5f2a', '#4a8236', '#74ac4c', '#a4d06c'], BLUE = ['#2f5a48', '#4a8068', '#78ac8c', '#a8d0b0'];
const STEM = ['#4a3626', '#6e5238'];
export const TALL = 4;   // px the plants of its first row stand over its top edge

// Every bed on a grid: { x, y, w, h } in tiles.
export function bedsOf(grid) {
  const out = [], done = new Set(), is = (x, y) => grid[y]?.[x] === TILE.gardenBed && !done.has(`${x},${y}`);
  grid.forEach((row, y) => [...row].forEach((_, x) => {
    if (!is(x, y)) return;
    let w = 1, h = 1; while (is(x + w, y)) w++;
    while (Array.from({ length: w }, (_, i) => is(x + i, y + h)).every(Boolean)) h++;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) done.add(`${x + i},${y + j}`);
    out.push({ x, y, w, h });
  }));
  return out;
}

// Each plant grows up from the soil at (x, y), about 8 px wide.
const PLANTS = {
  lettuce: (b, x, y) => b.ball(x, y - 2, 3.5, 2.6, LEAF.slice(1)).dots([[x, y - 2], [x + 1, y - 3]], LEAF[3]),
  cabbage: (b, x, y) => b.ball(x, y - 2, 3.8, 3.2, BLUE).ball(x, y - 3, 1.8, 1.6, BLUE.slice(1)),
  carrots: (b, x, y) => { for (const [d, h] of [[-3, 4], [-1, 6], [1, 5], [3, 4]]) b.line(x + (d > 0 ? 1 : -1), y - 1, x + d, y - h, LEAF[d % 2 && d < 0 ? 2 : 1]); b.r(x - 1, y - 1, 3, 1, '#e2843a').dot(x - 1, y - 1, '#f6ac62').dot(x, y - 6, LEAF[3]); },
  seedlings: (b, x, y) => { for (const d of [-2, 2]) b.r(x + d, y - 3, 1, 3, LEAF[1]).dots([[x + d - 1, y - 4], [x + d + 1, y - 3]], LEAF[2]).dot(x + d, y - 4, LEAF[3]); },
  tomato: (b, x, y) => b.r(x, y - 9, 1, 9, WOOD[2]).leaves([[x, y - 3, 3], [x, y - 6, 2.6]], LEAF.slice(0, 3), x).dots([[x - 2, y - 3], [x + 1, y - 5], [x + 2, y - 2]], '#d8432f').dots([[x - 2, y - 4], [x + 1, y - 6]], '#f08a6a'),
  pumpkin: (b, x, y) => b.r(x - 4, y - 1, 8, 1, LEAF[0]).dots([[x - 4, y - 2], [x + 4, y - 2]], LEAF[2]).ball(x, y - 2, 3.4, 2.8, ['#a5521e', '#d8742a', '#ee9a48', '#f8bc74']).r(x - 1, y - 4, 1, 4, '#c0621e').r(x, y - 6, 1, 2, LEAF[0]),
  leek: (b, x, y) => { for (const d of [-2, 2]) b.r(x + d, y - 4, 1, 4, '#e8ecd0').line(x + d, y - 4, x + d - 1, y - 7, BLUE[1]).line(x + d, y - 4, x + d + 1, y - 7, BLUE[2]); },
  rose: (b, x, y, R, { blooms, leaf = LEAF }) => {
    b.r(x, y - 3, 1, 3, STEM[0]).leaves([[x - 1, y - 4, 3], [x + 2, y - 4, 2.6], [x, y - 6, 2.8]], leaf.slice(0, 3), x + y);
    const [d, m, l] = [['#8e2440', '#c8385a', '#f07c92'], ['#b8788a', '#eeb4c0', '#fff0f2']][(x >> 3) % 2];
    for (const [a, h] of [[-3, 5], [1, 8], [2, 4], [-1, 3]].slice(0, blooms)) b.r(x + a, y - h, 2, 2, m).dot(x + a, y - h, l).dot(x + a + 1, y - h + 1, d);
  },
  bare: (b, x, y) => b.line(x, y, x, y - 5, STEM[0]).line(x, y - 2, x - 3, y - 5, STEM[1]).line(x, y - 3, x + 3, y - 6, STEM[0]).dots([[x - 3, y - 6], [x, y - 6], [x + 3, y - 7]], SNOW[1]),
  winterleek: (b, x, y) => { PLANTS.leek(b, x, y); b.r(x - 3, y - 1, 7, 1, SNOW[1]).dots([[x - 3, y - 7], [x + 3, y - 7]], SNOW[1]); },
};
// What grows, by kind and season: a kitchen garden's crops take two tiles each in turn, a rose bed is all roses.
export const GROWS = {
  kitchen: { Spring: ['lettuce', 'seedlings', 'carrots'], Summer: ['tomato', 'cabbage', 'carrots'], Autumn: ['pumpkin', 'leek', 'cabbage'], Winter: ['winterleek', null, null] },
  roses: { Spring: ['rose', { blooms: 1 }], Summer: ['rose', { blooms: 4 }], Autumn: ['rose', { blooms: 2, leaf: ['#5a5a28', '#86803a', '#b09a48'] }], Winter: ['bare', {}] },
};
// The foot of each row, px from the picture's top: one in a bed a tile deep, then three to every two tiles.
export const rowsOf = (h) => { const n = Math.max(1, Math.floor(h * 1.5)), y0 = TALL + 11, y1 = TALL + h * T - 5; return Array.from({ length: n }, (_, i) => (n === 1 ? y1 : Math.round(y0 + ((y1 - y0) * i) / (n - 1)))); };
export function bedBrush(w, h, kind = 'kitchen', season = 'Summer') {
  const W = w * T, H = h * T, b = new Brush(W, H + TALL), R = rng(w * 71 + h * 13), snow = season === 'Winter', top = TALL + 1;
  b.r(3, top + 2, W - 6, H - 7, SOIL[1]);
  const rows = rowsOf(h);
  for (const f of rows) {   // a ridge to a row, a furrow under it
    const y = f + 1;
    b.r(3, y - 3, W - 6, 3, SOIL[2]).r(3, y, W - 6, 1, SOIL[0]);
    for (let i = 0; i < W / 5; i++) b.dot(4 + (R() * (W - 8) | 0), y - 3 + (R() * 3 | 0), i % 2 ? SOIL[1] : '#7a5534');
  }
  if (snow) {   // under snow, the furrows still showing, straw over the empty rows
    b.r(3, top + 2, W - 6, H - 7, SNOW[1]);
    for (const f of rows) { const y = f + 1; b.r(3, y, W - 6, 1, '#b4c6d2').r(3, y - 1, W - 6, 1, SNOW[0]); for (let i = 0; i < w * 3; i++) b.r(4 + (R() * (W - 10) | 0), y - 4 + (R() * 3 | 0), 2, 1, i % 3 ? SNOW[0] : '#c8a860'); }
  }
  b.r(1, top, W - 2, 2, WOOD[2]).r(1, top, W - 2, 1, WOOD[3]).r(1, top + 2, W - 2, 1, WOOD[0]).r(1, top, 2, H - 4, WOOD[2]).r(W - 3, top, 2, H - 4, WOOD[1]).r(1, top, 1, H - 4, WOOD[3]);   // the frame
  const G = GROWS[kind][season] || GROWS[kind].Summer;
  for (const [j, y] of rows.entries()) for (let i = 0; i < w * 2; i++) {
    const [k, o] = kind === 'roses' ? G : [G[(Math.floor(i / 4) + j) % G.length], {}];
    if (k) PLANTS[k](b, i * 8 + 4 + (i === 0) - (i === w * 2 - 1), y, R, o);
  }
  const f = TALL + H - 4;
  b.r(1, f, W - 2, 3, WOOD[1]).r(1, f, W - 2, 1, WOOD[3]).r(1, f + 2, W - 2, 1, WOOD[0]);
  for (let x = 24; x < W - 8; x += 32) b.r(x, f + 1, 1, 2, WOOD[0]);
  for (const x of [0, W - 3]) for (const y of [top - 1, f - 1]) b.r(x, y, 3, y > top ? 4 : 3, WOOD[2]).r(x, y, 3, 1, snow ? SNOW[1] : WOOD[3]).r(x + 2, y + 1, 1, y > top ? 3 : 2, WOOD[0]);
  if (snow) b.r(3, top, W - 6, 1, SNOW[1]).r(3, f, W - 6, 1, SNOW[1]);
  return b.outline();
}
export const drawBed = (c, { x, y, w, h }, kind, season) => stamp(c, `bed|${w}|${h}|${kind}|${season}`, x * T, y * T - TALL, w * T, h * T + TALL, () => bedBrush(w, h, kind, season));
