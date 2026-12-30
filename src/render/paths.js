// 341: every path and stretch of bare earth outdoors, a pixel at a time: the straight edge of its tiles, bent, with a worn rim
// and grass leaning over it. Which tiles are path is still the map's; the earth is the terrain sheet's own (its whole
// tiles), so a sheet painted anew needs nothing here. A pixel reads the tiles no farther than REACH from its own, so a
// patch of a cached background (render/renderer.js) comes out as a whole redraw would.
import { T } from '../core/constants.js';
import { rng } from '../core/random.js';

export const REACH = 2;   // tiles
const SOFT = 6.5, FAR = 24;   // px: how round the corners come out, and where a tile's pull ends
const SINE = Float64Array.from({ length: 4096 }, (_, k) => Math.sin((k * Math.PI) / 2048)), sin = (v) => SINE[Math.round(v * 651.8986469) & 4095];   // looked up: a map has a million to ask
// How far an edge strays from its tiles, px: long bends, then short ones (at most 3 either way, so a lane stays as wide as it was).
const STRAY = 3, bendX = (x, y) => Math.round(sin(y * 0.061 + x * 0.023 + 1) * 1.7 + sin(y * 0.19 - x * 0.07 + 4) * 0.9), bendY = (x, y) => Math.round(sin(x * 0.057 - y * 0.021 + 2) * 1.7 + sin(x * 0.17 + y * 0.09) * 0.9);
const nibble = (x, y) => sin(x * 0.83 + y * 0.47) * sin(y * 0.71 - x * 0.39) * 0.05;

// WEIGHT[(px + EDGE) * N + k]: how much the k-th of the N tiles round a tile pulls on its px-th px: a bell over each.
const RIM = 2, S = T + RIM * 2, N = REACH * 2 + 1, EDGE = RIM + STRAY, F = T + EDGE * 2;
const WEIGHT = (() => {
  const total = (d) => { let v = 0; for (let k = -FAR + 0.125; k < Math.min(FAR, d); k += 0.25) v += Math.exp(-(k * k) / (2 * SOFT * SOFT)); return v; }, all = total(FAR), out = new Float64Array(F * N);
  for (let i = 0; i < F; i++) for (let k = 0; k < N; k++) { const e = (k - REACH) * T - (i - EDGE + 0.5); out[i * N + k] = (total(e + T) - total(e)) / all; }
  return out;
})();
const near = new Uint8Array(N * N), rows = new Float64Array(F * N), field = new Float64Array(F * F);

// Which px of tile (x, y) are path, with a rim of 2 px round it: { on (S * S), whole }, or null where none of it is.
export function pathShape(isPath, x, y) {
  let round = 0;   // the tiles round it, a bit each
  for (let b = 0, o = 0; b < N; b++) for (let a = 0; a < N; a++, o++) { near[o] = isPath(x + a - REACH, y + b - REACH) ? 1 : 0; round = round * 2 + near[o]; }
  if (!round) return null;
  if (round === ALL) return WHOLE;
  const key = ((y + 8) * 4096 + x + 8) * (ALL + 1) + round;
  let s = shapes.get(key);
  if (s === undefined) { if (shapes.size >= KEEP) shapes.clear(); shapes.set(key, s = shapeOf(x, y)); }
  return s;
}
const ALL = 2 ** (N * N) - 1, WHOLE = { on: new Uint8Array(S * S).fill(1), whole: true }, KEEP = 6000, shapes = new Map();   // a shape is its place and the paths round it: the same in every season, and after a weed is cut
function shapeOf(x, y) {
  for (let b = 0; b < N; b++) for (let i = 0; i < F; i++) { let v = 0; for (let a = 0; a < N; a++) if (near[b * N + a]) v += WEIGHT[i * N + a]; rows[b * F + i] = v; }
  for (let j = 0; j < F; j++) for (let i = 0; i < F; i++) { let v = 0; for (let b = 0; b < N; b++) v += rows[b * F + i] * WEIGHT[j * N + b]; field[j * F + i] = v; }
  const on = new Uint8Array(S * S); let any = false, whole = true;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const X = x * T + i - RIM, Y = y * T + j - RIM;
    if (field[(j + STRAY + bendY(X, Y)) * F + i + STRAY + bendX(X, Y)] > 0.5 + nibble(X, Y)) { on[j * S + i] = 1; any = true; } else whole = false;
  }
  return any ? { on, whole } : null;
}

// The ground a path runs through: what most of the tiles round it are, or the map's own. kind(x, y): a tile's ground.
export function underPath(kind, base) {
  return (x, y) => {
    const own = kind(x, y);
    if (own !== 'path') return own;
    const n = {}; let best = base, most = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const k = kind(x + a, y + b); if (k !== 'path' && k !== 'water' && (n[k] = (n[k] || 0) + 1) > most) { most = n[k]; best = k; } }
    return best;
  };
}

const earths = new WeakMap();   // the terrain sheet's image -> the px of its whole path tiles, by variant
function earthOf(img, sheet) {
  if (earths.has(img)) return earths.get(img);
  const s = sheet.size, b = sheet.order.indexOf('path') * 4 * s, cv = Object.assign(document.createElement('canvas'), { width: s * 4, height: s * 5 }), g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, b, 0, s * 4, s * 5, 0, 0, s * 4, s * 5);
  const all = [16, 17, 18, 19, 15].map((i) => g.getImageData((i % 4) * s, Math.floor(i / 4) * s, s, s).data);
  earths.set(img, all);
  return all;
}

const TUFT = [[-2, 0, 3], [-1, 0, 5], [0, 0, 4], [1, 0, 5], [2, 1, 3]];   // a tuft's blades: x, foot, height
const scratch = () => Object.assign(document.createElement('canvas'), { width: T, height: T }).getContext('2d', { willReadFrequently: true });   // one to a painting: two may be under way
const kept = (fn) => { const at = new Map(); return (x, y) => { const k = (y + 8) * 4096 + x + 8; let v = at.get(k); if (v === undefined) at.set(k, v = fn(x, y)); return v; }; };   // each tile asked for once
// tiles: those to draw, row by row; way, land: whether a tile is path, and the ground under it; blades: the grass's { blade,
// lip, tip, bare }, and its bank's shade and the path's rim.
// 351: trail: { y, from, to } (tiles; its edge strays into the rows beside it): a lane that is lost under the sand, more of it with every step.
export function buried({ from, to }, X, Y) {
  const k = (X / T - from) / (to - from);
  if (k <= 0) return false;
  const drift = sin(Y * 0.55 + X * 0.05) * 0.5 + sin(X * 0.11 - Y * 0.23 + 1) * 0.3 + sin(X * 0.31 + Y * 0.17) * 0.2, grain = ((X * 5 + Y * 3) % 8) / 8 - 0.5;
  return k * 2.8 - 1.1 > drift + grain * 0.35;
}
export function* pathSteps(g, img, sheet, tiles, way, land, blades, trail = null) {
  const earth = earthOf(img, sheet), { bank = [38, 34, 18, 74], worn: rim = 0.8 } = blades, isPath = kept(way), tufts = [], c = scratch();
  let row = [], n = 0;
  const lay = () => {   // a row's tiles in one picture
    if (!row.length) return;
    const x0 = row[0].x, y = row[0].y, w = (row[row.length - 1].x - x0 + 1) * T, im = c.createImageData(w, T), d = im.data;
    for (const { x, shape } of row) paintTile(d, w, (x - x0) * T, x, y, shape);
    if (c.canvas.width < w) c.canvas.width = w;
    c.clearRect(0, 0, c.canvas.width, T); c.putImageData(im, 0, 0); g.drawImage(c.canvas, 0, 0, w, T, x0 * T, y * T, w, T);
    row = [];
  };
  const paintTile = (d, w, ox, x, y, { on, whole }) => {
    const lips = [];
    for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
      if (trail && Math.abs(trail.y - y) < 2 && buried(trail, x * T + i, y * T + j)) continue;
      const o = (j + RIM) * S + i + RIM, p = (j * w + ox + i) * 4, edge = !whole && !(on[o + 1] && on[o - 1] && on[o + S] && on[o - S]);
      if (!on[o]) {   // the shade of the bank along it, on whatever ground it is
        if (on[o + 1] || on[o - 1] || on[o + S] || on[o - S]) { for (let k = 0; k < 4; k++) d[p + k] = bank[k]; if (on[o + S]) lips.push([x * T + i, y * T + j]); }
        continue;
      }
      const X = x * T + i + T / 2, Y = y * T + j + T / 2, from = earth[(((X / T) | 0) * 7 + ((Y / T) | 0) * 13) % 5], q = ((Y % T) * T + (X % T)) * 4;
      const worn = whole ? 1 : edge ? rim : on[o + 2] && on[o - 2] && on[o + S * 2] && on[o - S * 2] ? 1 : (1 + rim) / 2;
      for (let k = 0; k < 3; k++) d[p + k] = from[q + k] * worn;
      d[p + 3] = 255;
    }
    if (blades.bare || lips.length < 4) return;
    const R = rng(x * 5381 + y * 7919 + 341);
    if (R() < 0.6 && land(x, y) === 'grass') tufts.push([...lips[Math.floor(R() * lips.length)], R() < 0.5]);
  };
  for (const [x, y] of tiles) {
    if (++n % 48 === 0) yield;
    const shape = pathShape(isPath, x, y), last = row[row.length - 1];
    if (last && (last.y !== y || (shape && x - last.x > 4))) lay();
    if (shape) row.push({ x, y, shape });
  }
  lay();
  for (const [x, y, small] of tufts) for (const [a, foot, high] of small ? TUFT.slice(1, 4) : TUFT) {
    const tall = small ? high - 1 : high, top = y + 2 - foot - tall;
    g.fillStyle = a % 2 ? blades.blade : blades.lip; g.fillRect(x + a, top, 1, tall); g.fillStyle = blades.tip; g.fillRect(x + a, top - 1, 1, 1);
  }
}
