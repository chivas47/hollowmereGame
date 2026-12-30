// 337: where a beach's sand meets the grass (a map with `strand`): the straight edge of its tiles, bent, the grass ending
// in a dark lip with tufts that lean out over the sand. Which is which to the rules is still the tiles: every tile of the
// farm keeps its own ground at its middle (tests/sea.test.mjs).
import { T } from '../core/constants.js';
import { MAPS, landKey, sizeOf } from '../data/maps.js';
import { drain } from '../core/slices.js';
import { smoothSteps } from './shore.js';
import { rng } from '../core/random.js';

const BAND = 0.16;   // painted again, over the straight edge: where the smoothed tiles are this far from all sand or all grass, about 9 px either side
// How far the edge strays at a spot of the map, as a level of its smoothed tiles: long bends, short ones, a nibble. About 5 px at most.
const stray = (x, y) => Math.sin(x * 0.047 + y * 0.058 + 2) * 0.13 + Math.sin(x * 0.11 - y * 0.12 + 0.6) * 0.07 + Math.sin(x * 0.37 + y * 0.31) * 0.02;
const TUFT = [[-3, 1, 3], [-2, 0, 4], [-1, 0, 6], [0, 0, 5], [1, 0, 6], [2, 1, 4]];   // a tuft's blades: x, foot, height

const shapes = new Map(), kept = new Map();   // landKey -> its shape; `${landKey}-${look}` -> { cv, tiles: those it covers }
// kind(x, y): a tile's ground; fill(ctx, kind, tiles): paints those tiles as that ground; c: { lip, blade, tip, shade, bare } its
// colours, and whether no tufts stand.
export function* strandSteps(g, mapId, look, kind, fill, c) {
  const land = landKey(mapId), key = `${land}-${look}`;
  if (!shapes.has(land)) shapes.set(land, yield* shapeSteps(mapId, kind));
  const s = shapes.get(land);
  if (!s) return;
  if (!kept.has(key)) kept.set(key, yield* bend(s, fill, c));
  const { cv, tiles } = kept.get(key);
  for (const [x, y] of tiles) if (['grass', 'sand'].includes(kind(x, y))) g.drawImage(cv, x * T - s.x, y * T - s.y, T, T, x * T, y * T, T, T);   // not over a path laid since
}
// The part of the map its edge runs through, or null: { x, y, w, h (px on the map), on: whether each px of it is sand once the
// edge is bent (the sea counts as sand), band: whether it is painted again, tiles: those with any of the band }.
export const strandShape = (mapId, kind) => drain(shapeSteps(mapId, kind));
function* shapeSteps(mapId, kind) {   // it may stop between its passes (core/slices.js)
  const { w: W, h: H } = sizeOf(mapId), sandy = (x, y) => kind(Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y))) === 'sand';
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (sandy(x, y) !== sandy(x + 1, y) || sandy(x, y) !== sandy(x, y + 1)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);   // farther than the smoothing reaches
  const w = (x1 - x0 + 1) * T, h = (y1 - y0 + 1) * T, m = new Float32Array(w * h), on = new Uint8Array(w * h), band = new Uint8Array(w * h), tiles = new Map();
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (sandy(x, y)) for (let j = 0; j < T; j++) { const o = ((y - y0) * T + j) * w + (x - x0) * T; m.fill(1, o, o + T); }
  yield;
  const s = yield* smoothSteps(m, w, h, 8);
  for (let y = 0, i = 0; y < h; y++) {
    if (y % 32 === 31) yield;
    for (let x = 0; x < w; x++, i++) {
      if (s[i] <= BAND || s[i] >= 1 - BAND) { on[i] = s[i] > 0.5 ? 1 : 0; continue; }
      on[i] = s[i] > 0.5 + stray(x0 * T + x, y0 * T + y) ? 1 : 0; band[i] = 1;
      const a = x0 + ((x / T) | 0), b = y0 + ((y / T) | 0); if (!tiles.has(b * W + a)) tiles.set(b * W + a, [a, b]);
    }
  }
  return { x: x0 * T, y: y0 * T, w, h, on, band, tiles: [...tiles.values()] };
}
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]], CORNER = [[1, 1], [-1, 1], [1, -1], [-1, -1]], TWO = [[2, 0], [-2, 0], [0, 2], [0, -2]];
function* bend({ x: X, y: Y, w, h, on, band, tiles }, fill, c) {
  const make = () => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const data = (k) => { const g = make().getContext('2d', { willReadFrequently: true }); g.translate(-X, -Y); fill(g, k, tiles); return g.getImageData(0, 0, w, h).data; };
  const grass = data('grass'); yield;
  const sand = data('sand'); yield;
  const cv = make(), g = cv.getContext('2d'), img = g.createImageData(w, h), px = img.data, out = new Map(tiles.map((t) => [t.join(), t])), lips = [], R = rng(w * 31 + h);
  const hex = (s) => [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16)), lip = hex(c.lip), shade = hex(c.shade);
  for (let y = 0, i = 0; y < h; y++) {
    if (y % 32 === 31) yield;
    for (let x = 0; x < w; x++, i++) {
      if (!band[i]) continue;
      const other = ([a, b]) => { const u = x + a, v = y + b; return u >= 0 && v >= 0 && u < w && v < h && on[v * w + u] !== on[i]; };
      const o = i * 4, from = on[i] ? sand : grass, beside = NEAR.some(other); let col = null;
      if (!on[i] && (beside || CORNER.some(other))) { col = lip; if (beside) lips.push([x, y]); }
      else if (on[i] && (beside || ((x + y) % 2 && (CORNER.some(other) || TWO.some(other))))) col = shade;
      for (let k = 0; k < 3; k++) px[o + k] = col ? col[k] : from[o + k];
      px[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const done = [];
  for (let n = 0; !c.bare && n < lips.length / 5; n++) {
    const [x, y] = lips[(R() * lips.length) | 0], small = R() < 0.4;
    if (done.some(([a, b]) => Math.hypot(a - x, b - y) < 9)) continue;
    done.push([x, y]);
    for (const [a, foot, high] of small ? TUFT.slice(1, 4) : TUFT) { const tall = small ? high - 2 : high; g.fillStyle = a % 2 ? c.blade : c.lip; g.fillRect(x + a, y + 2 - foot - tall, 1, tall); g.fillStyle = c.tip; g.fillRect(x + a, y + 1 - foot - tall, 1, 1); }
    for (const [a, b] of [[-4, -7], [4, -7], [-4, 2], [4, 2]]) { const t = [Math.floor((X + x + a) / T), Math.floor((Y + y + b) / T)]; if (t[0] * T >= X && t[1] * T >= Y && t[0] * T < X + w && t[1] * T < Y + h) out.set(t.join(), t); }
  }
  return { cv, tiles: [...out.values()] };
}
