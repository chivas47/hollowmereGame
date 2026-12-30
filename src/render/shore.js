// 210: the sea's edge (data/beach.js). The pier's planks and the rocks that stand in the water, drawn over the sea
// (render/sea.js), and the two measures its shore and the ponds' banks are made with.
import { drain } from '../core/slices.js';
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { rng } from '../core/random.js';
import { Brush } from './brush.js';
import { PIER, SEA_ROCK } from '../data/beach.js';
import { TILE } from '../data/tiles.js';
import { ISLE_SHORE } from './isle.js';

const is = (p, x, y, t) => p.grid?.[y]?.[x] === t;
const onLand = (p, x, y) => [TILE.path, TILE.grass, TILE.sand].includes(p.grid?.[y]?.[x]);   // 215: the mere's dock comes ashore at its south end
// Planks laid across, a beam and mooring posts along each open side, piles standing in the water at the seaward end.
function pier(g, x, y, p) {
  const X = x * T, Y = y * T, w = p.snow ? ['#a9b6c0', '#d6e0e6', '#eef4f7', '#ffffff'] : ['#5e4028', '#96704a', '#ab845a', '#cba678'];
  const west = !is(p, x - 1, y, PIER), east = !is(p, x + 1, y, PIER), south = !is(p, x, y + 1, PIER) && !onLand(p, x, y + 1), north = is(p, x, y - 1, TILE.water);
  for (let j = 0; j < 4; j++) {
    const h = ((x >> 1) * 5 + y * 7 + j * 3) % 4, sy = Y + j * 4;
    if (p.snow && h === 1) { r(g, X, sy, T, 3, '#96704a'); r(g, X, sy, T, 1, '#cba678'); r(g, X, sy + 3, T, 1, '#5e4028'); r(g, X + ((x * 5 + y * 3) % 9), sy, 6, 2, w[2]); continue; }   // swept by boots
    r(g, X, sy, T, 3, w[h === 1 ? 1 : 2]); r(g, X, sy, T, 1, w[3]); r(g, X, sy + 3, T, 1, w[0]);
    if (!p.snow) { r(g, X + 3 + ((h * 5 + x * 3) % 9), sy + 1 + (h % 2), 3, 1, w[h === 1 ? 2 : 1]); if (h === 2) r(g, X + 9, sy + 1, 1, 1, w[0]); }
  }
  const beam = (bx) => { r(g, bx, Y, 2, T, '#6e4c30'); r(g, bx, Y, 1, T, w[3]); };
  const post = (bx) => { r(g, bx - 1, Y + 2, 5, 8, '#33231a'); r(g, bx, Y + 2, 3, 7, '#7c5636'); r(g, bx, Y + 2, 1, 7, '#a87c50'); r(g, bx, Y + 2, 3, 2, p.snow ? '#ffffff' : '#c8a070'); r(g, bx, Y + 6, 3, 1, '#e0d0a8'); };
  if (west) { beam(X); if (y % 2) post(X - 1); }
  if (east) { beam(X + 14); if (y % 2) post(X + 14); }
  if (north) { r(g, X, Y, T, 2, '#6e4c30'); r(g, X, Y, T, 1, w[3]); r(g, X, Y - 1, T, 1, 'rgba(8,28,58,.3)'); }
  if (south) {
    r(g, X, Y + 13, T, 3, '#4a3220'); r(g, X, Y + 13, T, 1, w[3]);
    r(g, X, Y + 16, T, 5, 'rgba(8,28,58,.42)');
    for (const bx of [2, 11]) { r(g, X + bx, Y + 16, 3, 6, '#3c291c'); r(g, X + bx, Y + 16, 1, 6, '#6e4c30'); r(g, X + bx - 1, Y + 22, 5, 1, 'rgba(226,244,250,.8)'); }
  }
}
// One of three rocks, weed at the waterline and foam where the swell breaks on it.
const stones = {};
function seaRock(g, x, y, p) {
  const v = (x * 7 + y * 5) % 3, k = `${v}${p.snow ? 's' : ''}`, tones = ['#3c4650', '#58646e', '#7c8a92', '#a6b2b6'];
  if (!stones[k]) {
    const b = new Brush(20, 24), R = rng(v * 91 + 7);
    for (const [cx, cy, a, c] of [[[10, 13, 7, 9], [5, 17, 4, 4]], [[8, 15, 6, 6], [13, 14, 5.4, 8]], [[10, 16, 8, 5.4], [11, 11, 4.4, 5]]][v]) b.ball(cx, cy, a, c, tones);
    for (let i = 0; i < 9; i++) { const a = 3 + ((R() * 14) | 0), c = 8 + ((R() * 9) | 0); if (b.at(a, c)) b.dot(a, c, tones[i % 2 ? 0 : 3]); }
    for (let a = 1; a < 19; a++) for (let c = 18; c < 24; c++) if (b.at(a, c)) b.dot(a, c, c === 18 ? '#6a8a52' : '#3c5a44');
    if (p.snow) b.snow(3);
    stones[k] = b.outline();
  }
  const X = x * T - 2, Y = y * T - 8;
  r(g, X + 1, Y + 19, 18, 4, 'rgba(8,28,58,.3)');
  stones[k].paint(g, X, Y);
  r(g, X + 2, Y + 22, 16, 1, 'rgba(232,246,250,.85)'); r(g, X, Y + 21, 3, 1, 'rgba(232,246,250,.7)'); r(g, X + 17, Y + 21, 3, 1, 'rgba(232,246,250,.7)'); r(g, X + 5, Y + 23, 9, 1, 'rgba(232,246,250,.4)');
}
export const SHORE_ART = { [PIER]: pier, [SEA_ROCK]: seaRock, ...ISLE_SHORE };   // 271

// How far (px, 0 to 255) each pixel of a w x h map is from the nearest one where `to` is true, near enough: two passes.
export const distances = (w, h, to) => drain(distanceSteps(w, h, to));
export function* distanceSteps(w, h, to) {   // 307: it may stop every few rows (core/slices.js)
  const d = new Float32Array(w * h).fill(255), D = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (to(x, y)) d[y * w + x] = 0;
  yield;
  const min = (i, x, y, a, b, c) => { if (x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) { const v = d[i + b * w + a] + c; if (v < d[i]) d[i] = v; } };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { if (!x && y % 32 === 31) yield; min(i, x, y, -1, 0, 1); min(i, x, y, 0, -1, 1); min(i, x, y, -1, -1, D); min(i, x, y, 1, -1, D); }
  for (let y = h - 1, i = w * h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, i--) { if (!x && y % 32 === 0) yield; min(i, x, y, 1, 0, 1); min(i, x, y, 0, 1, 1); min(i, x, y, 1, 1, D); min(i, x, y, -1, 1, D); }
  return d;
}
// How much of a map w x h px round each spot is set (0 to 1), its steps smoothed away: three passes of a running mean,
// `reach` px either side. What makes a round bank (render/ponds.js) or a bending shore (render/sea.js) out of tiles.
export const smooth = (m, w, h, reach) => drain(smoothSteps(m, w, h, reach));
export function* smoothSteps(m, w, h, reach = 8) {
  const n = reach * 2 + 1, held = (k, len) => (k < 0 ? 0 : k >= len ? len - 1 : k);
  const along = (src) => {   // a running mean along each row
    const to = new Float32Array(src.length);
    for (let y = 0; y < h; y++) {
      const o = y * w; let sum = 0;
      for (let k = -reach; k <= reach; k++) sum += src[o + held(k, w)];
      for (let x = 0; x < w; x++) { to[o + x] = sum / n; sum += src[o + held(x + reach + 1, w)] - src[o + held(x - reach, w)]; }
    }
    return to;
  };
  const down = (src) => {   // and down each column, all of them a row at a time (the order memory is laid in)
    const to = new Float32Array(src.length), sum = new Float64Array(w);
    for (let k = -reach; k <= reach; k++) { const o = held(k, h) * w; for (let x = 0; x < w; x++) sum[x] += src[o + x]; }
    for (let y = 0; y < h; y++) {
      const o = y * w, a = held(y + reach + 1, h) * w, b = held(y - reach, h) * w;
      for (let x = 0; x < w; x++) { to[o + x] = sum[x] / n; sum[x] += src[a + x] - src[b + x]; }
    }
    return to;
  };
  for (let k = 0; k < 3; k++) { m = along(m); yield; m = down(m); yield; }
  return m;
}
