// 353: the outdoor benches: oak slats and arms on cast-iron ends. A bench runs over as many bench tiles as stand together, two for
// every one in the village and the town (data/maps.js), seen from the front or from either side; each tile is a seat
// (systems/seats.js). systems/benches.js stands them among everyone.
import { T } from '../core/constants.js';
import { TILE } from '../data/tiles.js';
import { Brush } from './brush.js';

const OAK = ['#6b4224', '#8f5c30', '#b57c44', '#cf9a5c', '#e6bd80'], IRON = ['#262b31', '#3d464f', '#66727d'], SNOW = ['#cfdde6', '#f2f6f8'];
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
  for (const x of end) b.r(x + 1, 2, 2, 12, IRON[0]).r(x + 1, 2, 1, 12, IRON[1]);   // the iron behind the back
  slat(b, 2, 2, w - 4, 3, OAK.slice(1, 4), 1); b.r(2, 2, w - 4, 1, OAK[4]);
  slat(b, 2, 6, w - 4, 3, OAK.slice(1, 4), 2);
  slat(b, 2, 10, w - 4, 2, OAK.slice(0, 3), 3);
  slat(b, 2, 13, w - 4, 2, OAK.slice(2, 5), 4); slat(b, 2, 15, w - 4, 2, OAK.slice(1, 4), 5); b.r(2, 17, w - 4, 1, OAK[0]);   // the seat and its front edge
  for (const x of end) {   // an arm, its post, a foot turned out
    b.r(x, 10, 3, 1, OAK[4]).r(x, 11, 3, 1, OAK[2]).r(x, 12, 1, 5, IRON[1]).r(x + 2, 12, 1, 5, IRON[0]);
    b.r(x, 17, 3, 5, IRON[0]).r(x, 17, 1, 5, IRON[2]).r(x + 1, 17, 1, 5, IRON[1]);
    b.r(x === end[0] ? x - 1 : x, 22, 4, 1, IRON[1]);
  }
  if (n > 1) b.r(w / 2 - 1, 18, 2, 4, IRON[0]).r(w / 2 - 1, 18, 1, 4, IRON[1]);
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
  b.r(12, 5, 2, 6, IRON[1]).r(4, 3, 10, 1, OAK[4]).r(4, 4, 10, 1, OAK[2]);   // the far arm
  for (const [i, x] of [4, 7, 10].entries()) {
    b.r(x, 8, 3, seat - 8, OAK[2 + (i > 0)]).r(x, 8, 1, seat - 8, OAK[3 + (i > 0)]).r(x + 2, 8, 1, seat - 8, OAK[1]);
    for (let y = 11 + i * 4; y < seat - 2; y += 11) b.r(x + 1, y, 1, 2, OAK[1]);
  }
  b.r(4, seat, 9, 2, OAK[1]).r(4, seat + 1, 9, 1, OAK[0]);   // the seat's near edge
  b.r(1, 1, 3, back, OAK[3]).r(1, 1, 1, back, OAK[4]).r(3, 1, 1, seat, OAK[0]);   // the top of the back, its near end under it
  b.r(1, back + 1, 2, seat - back + 1, OAK[1]).r(1, back + 1, 1, seat - back + 1, OAK[2]).r(1, back + 4, 2, 1, OAK[0]);
  b.r(2, seat, 2, foot - seat, IRON[1]).r(2, seat, 1, foot - seat, IRON[2]).r(1, foot, 4, 1, IRON[1]);
  b.r(12, seat - 2, 2, foot - seat + 2, IRON[1]).r(12, seat - 2, 1, foot - seat + 2, IRON[2]).r(3, seat - 4, 11, 1, OAK[4]).r(3, seat - 3, 11, 1, OAK[1]).r(11, foot, 4, 1, IRON[1]);
  b.r(4, foot - 2, 8, 1, IRON[0]);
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
const made = new Map();
// Draws one whose first tile's top left is (X, Y).
export function drawBench(c, X, Y, n = 1, dir = 'down', snow = false) {
  const k = `${n}${dir}${snow}`;
  if (!made.has(k)) {
    const b = benchPixels(n, dir, snow), cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h });
    b.paint(cv.getContext('2d'), 0, 0); made.set(k, cv);
  }
  c.drawImage(made.get(k), X, Y - RISE);
}
