// 235: the quarry's walls. Its border tiles ('R' on a map with `walled`) are drawn as the pit's rock: a tall cut face
// along the north, stepped where the stone came away in benches; the rock's top seen from above on the other sides, its
// inner edge broken. Drawn a tile at a time from the map, so any part of it can be redrawn alone.
import { T } from '../core/constants.js';
import { rng } from '../core/random.js';
import { Brush } from './brush.js';
import { TILE } from '../data/tiles.js';

const FACE = ['#4b4640', '#635d55', '#7a736a', '#938b80', '#b0a89b', '#cdc5b6'], SNOWY = ['#c3d0d9', '#dce6ec', '#f2f6f8'];
// How far the rock's edge wanders at a place along it, 0 to 3 px: smooth, and the same from either side of a tile seam.
const wander = (k) => Math.round(1.5 + Math.sin(k * 0.23) * 0.9 + Math.sin(k * 0.61 + 1.7) * 0.7);
const speck = (x, y) => { let h = Math.imul(x + 911, 0x1f123bb5) ^ Math.imul(y + 577, 0x5f356495); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

// The rock's top at world pixel (x, y): broad blotches, a few cracks and chips.
function top(x, y, snow) {
  const n = Math.sin(x * 0.19 + Math.sin(y * 0.13) * 2) + Math.sin(y * 0.23 + Math.sin(x * 0.11) * 2), s = speck(x, y);
  if (snow) return s < 0.03 ? FACE[3] : n > 0.9 ? SNOWY[1] : SNOWY[2];
  return s < 0.04 ? FACE[2] : s > 0.965 ? FACE[5] : n > 0.8 ? FACE[4] : n < -1.1 ? FACE[2] : FACE[3];
}
// The cut face, d px down from the pit's rim: a turf-dark lip, then two benches of rough rock split by uneven cracks,
// each block a tone of its own, darker toward the floor.
const BLOCK = 13;
function face(x, d, snow) {
  const bench = 8 + Math.round(Math.sin(x * 0.17) * 0.8 + Math.sin(x * 0.05 + 2) * 1.2), low = d >= bench, y = low ? d - bench : d, tall = low ? 15 - bench : bench;
  const at = x + (low ? 6 : 0) + Math.round(Math.sin(y * 0.9 + x * 0.02) * 0.8), n = Math.floor(at / BLOCK), cut = 2 + Math.floor(speck(n, low ? 5 : 3) * 8), i = at - n * BLOCK;
  if (y === 0) return snow && speck(x >> 2, low ? 4 : 2) < 0.8 ? SNOWY[2] : FACE[low ? 4 : 5];
  if (y === 1 && snow && speck(x >> 1, 9) < 0.4) return SNOWY[1];
  if (y >= tall - 1) return FACE[low ? 0 : 1];
  if (i === cut) return FACE[low ? 0 : 1];
  const tone = (speck(n + (i > cut ? 1 : 0), low ? 8 : 6) < 0.45 ? 2 : 3) + (i === cut + 1 || y === 1 ? 1 : 0) - (low && y > 3 ? 1 : 0);
  return FACE[Math.max(1, tone - (speck(x >> 1, d + 99) < 0.08 ? 1 : 0))];
}
export function drawQuarryWall(g, x, y, p, w, h) {
  const b = new Brush(T, T), X = x * T, Y = y * T, R = rng(x * 71 + y * 131 + 5), snow = !!p.snow;
  const north = y === 0, south = y === h - 1, west = x === 0, east = x === w - 1;
  const open = (a, c) => [TILE.exit, TILE.path].includes(p.grid?.[y + c]?.[x + a]);   // the way in, cut through the rock
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const wx = X + i, wy = Y + j;
    // px of rock left between here and the pit, from each wall it could belong to
    const fromW = west ? T - 3 + wander(wy) - i : -99, fromE = east ? i - 3 + wander(wy + 57) : -99, fromS = south ? j - 4 + wander(wx + 31) : -99;
    let side = Math.max(fromW, fromE, fromS);
    if (open(0, 1)) side = Math.min(side, 13 - j); if (open(0, -1)) side = Math.min(side, j - 1);
    const wall = side >= 0;
    if (wall) {
      const drop = south ? fromS === side && !(fromW > 2 || fromE > 2) : false;
      b.dot(i, j, side === 0 ? FACE[0] : side === 1 ? (drop || fromE === side ? (snow ? SNOWY[2] : FACE[5]) : FACE[1]) : side === 2 && !drop ? FACE[2] : top(wx, wy, snow));
      if (open(0, 1) && side < 5 && j > 8) b.dot(i, j, side === 4 ? (snow ? SNOWY[2] : FACE[5]) : FACE[side ? 2 : 0]);
      continue;
    }
    if (north) b.dot(i, j, j < T - 1 ? face(wx, j, snow) : speck(wx, 7) < 0.7 ? FACE[0] : null);
  }
  if (north && !west && !east && R() < 0.35) {   // stone that came away, at the foot of the face
    const cx = 4 + R() * 8;
    b.ball(cx, 14, 2.6, 1.8, FACE.slice(1, 5)); b.ball(cx + 3.4, 14.6, 1.6, 1.2, FACE.slice(1, 5));
  }
  b.paint(g, X, Y);
}
