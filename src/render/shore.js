// 210: the sea's edge (data/beach.js). The pier's planks and the rocks that stand in the water, drawn over the sea; and
// the sea itself, laid over a map's background: pale over the shallows, darker the farther it is from land, with a
// strip of wet sand where it has just been.
import { T } from '../core/constants.js';
import { r, rng } from './pixel.js';
import { Brush } from './brush.js';
import { PIER, SEA_ROCK, SEA } from '../data/beach.js';

const is = (p, x, y, t) => p.grid?.[y]?.[x] === t;
const onLand = (p, x, y) => ['P', 'g', 'z'].includes(p.grid?.[y]?.[x]);   // 215: the mere's dock comes ashore at its south end
// Planks laid across, a beam and mooring posts along each open side, piles standing in the water at the seaward end.
function pier(g, x, y, p) {
  const X = x * T, Y = y * T, w = p.snow ? ['#a9b6c0', '#d6e0e6', '#eef4f7', '#ffffff'] : ['#5e4028', '#96704a', '#ab845a', '#cba678'];
  const west = !is(p, x - 1, y, PIER), east = !is(p, x + 1, y, PIER), south = !is(p, x, y + 1, PIER) && !onLand(p, x, y + 1), north = is(p, x, y - 1, 'O');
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
export const SHORE_ART = { [PIER]: pier, [SEA_ROCK]: seaRock };

// How far (px, 0 to 255) each pixel of a w x h map is from the nearest one where `to` is true, near enough: two passes.
export function distances(w, h, to) {
  const d = new Float32Array(w * h).fill(255), D = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (to(x, y)) d[y * w + x] = 0;
  const min = (i, x, y, a, b, c) => { if (x + a >= 0 && x + a < w && y + b >= 0 && y + b < h) { const v = d[i + b * w + a] + c; if (v < d[i]) d[i] = v; } };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { min(i, x, y, -1, 0, 1); min(i, x, y, 0, -1, 1); min(i, x, y, -1, -1, D); min(i, x, y, 1, -1, D); }
  for (let y = h - 1, i = w * h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, i--) { min(i, x, y, 1, 0, 1); min(i, x, y, 0, 1, 1); min(i, x, y, 1, 1, D); min(i, x, y, -1, 1, D); }
  return d;
}
const rgba = (s) => { const [a, b, c, d] = s.slice(5, -1).split(',').map(Number); return [a, b, c, Math.round(d * 255)]; };
const seas = new Map();   // map id -> { key (its ground), cv }
export function drawSea(g, mapId, kind, w, h) {
  let key = '';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) key += kind(x, y)[0];
  let e = seas.get(mapId);
  if (e?.key !== key) {
    const W = w * T, H = h * T, at = (x, y) => key[((y / T) | 0) * w + ((x / T) | 0)];
    const cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = cv.getContext('2d'), img = c.createImageData(W, H);
    const land = distances(W, H, (x, y) => at(x, y) !== 'w'), sea = distances(W, H, (x, y) => at(x, y) === 'w');
    const bands = SEA.bands.map(([to, col]) => [to, col && rgba(col)]), wet = rgba('rgba(122,88,46,.3)'), damp = rgba('rgba(122,88,46,.15)');
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const wave = Math.sin(x * 0.11 + y * 0.05) * 1.6 + Math.sin(x * 0.043 - y * 0.09) * 2.4, t = at(x, y);
      let col = null;
      if (t === 'w') { const d = land[i] + wave * (1 + land[i] / 40) + ((x + y) % 2 ? 1.5 : -1.5); col = bands.find(([to]) => d < to)[1]; }
      else if (t === 's') { const d = sea[i] + wave; col = d < SEA.wet ? wet : d < SEA.wet + 5 && (x + y) % 2 ? damp : null; }
      if (col) img.data.set(col, i * 4);
    }
    c.putImageData(img, 0, 0);
    seas.set(mapId, (e = { key, cv }));
  }
  g.drawImage(e.cv, 0, 0);
}
