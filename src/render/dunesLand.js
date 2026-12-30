// Roadmap 273: the Dunes' land, painted over the map's background from the pictures of data/dunesLand.js. The sand is one
// large picture laid end to end. A ridge is cut from its tiles as one shape: corners rounded, edges straying, a cliff
// along every southern side as tall as the rock is deep, a rim in the sun on the north and west, shade on the east, and
// on the wider ones a second storey. What is rock to the rules is still the tiles; repainting a picture changes no shape.
import { T } from '../core/constants.js';
import { LAND, RIDGE } from '../data/dunesLand.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { rng } from '../core/random.js';
import { distances, smooth } from './shore.js';
import { ready, sheet } from './sheets.js';

// ---- the shape (no canvas needed: tests/dunes-land.test.mjs) ----
export const OPEN = 0, TOP = 1, CLIFF = 2, UPPER = 3, LOW = 4;   // what a pixel shows: the ground, the rock's top or its cliff, the second storey's
const hash = (x, y) => { let h = Math.imul(x + 911, 0x1f123bb5) ^ Math.imul(y + 577, 0x5f356495); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const ease = (t) => t * t * (3 - 2 * t);
function swell(x, y, across, down) {   // smooth ups and downs, 0 to 1
  const X = x / across, Y = y / down, i = Math.floor(X), j = Math.floor(Y), a = ease(X - i), b = ease(Y - j);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
// One storey: every set pixel becomes its top, or its cliff where the rock ends within reach below. row: how far down the cliff's picture.
function raise(on, w, h, tall, kind, row, top, cliff) {
  for (let x = 0; x < w; x++) {
    let end = -1;   // the foot of the run of rock being climbed; the map's edge has none
    for (let y = h - 1; y >= 0; y--) {
      const i = y * w + x;
      if (!on[i]) { end = -1; continue; }
      if (end < 0) {
        end = y; let up = y; while (up > 0 && on[(up - 1) * w + x]) up--;
        const deep = up === 0 ? 999 : end - up + 1, f = end === h - 1 ? 0 : Math.min(tall, Math.floor(deep * 0.7));
        for (let k = 0; k < f; k++) { const j = (end - k) * w + x; kind[j] = cliff; row[j] = k < f / 2 ? tall - 1 - k : f - 1 - k; }   // its lip and its foot always show, whatever its height
        for (let k = f; k <= end - up; k++) kind[(end - k) * w + x] = top;
      }
    }
  }
}
// The ridges of a grid: { w, h (px), kind (above), row (px down the cliff's picture) }.
export function ridgeShape(grid) {
  const w = grid[0].length * T, h = grid.length * T, S = RIDGE.storey, n = w * h;
  let m = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = grid[(y / T) | 0][(x / T) | 0] === TILE.sandstone ? 1 : 0;
  m = smooth(m, w, h, RIDGE.round);
  const on = new Uint8Array(n), kind = new Uint8Array(n), row = new Uint8Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = m[y * w + x];
    on[y * w + x] = v < 0.2 ? 0 : v > 0.8 ? 1 : v > 0.5 + (Math.sin(x * 0.29 + y * 0.11) * 0.7 + Math.sin(x * 0.13 - y * 0.31 + 2) * 0.8 + Math.sin((x + y) * 0.53) * 0.6 + (swell(x, y, 27, 23) - 0.5) * 3.2) * RIDGE.wander ? 1 : 0;
  }
  raise(on, w, h, LAND.rock.cliff.h, kind, row, TOP, CLIFF);
  // the second storey: well back from every edge, where a slow swell says the rock is higher
  const back = distances(w, h, (x, y) => kind[y * w + x] !== TOP);
  let up = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; up[i] = back[i] > S.back && back[i] > S.back + swell(x, y, 19, 13) * 9 && swell(x + 7000, y, S.across, S.down) > S.over ? 1 : 0; }
  up = smooth(up, w, h, S.round);
  for (let i = 0; i < n; i++) on[i] = up[i] > S.wide && kind[i] === TOP ? 1 : 0;
  raise(on, w, h, LAND.rock.low.h, kind, row, UPPER, LOW);
  return { w, h, kind, row };
}

// ---- the picture ----
const pixels = (img, w, h) => { const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return new Uint32Array(g.getImageData(0, 0, w, h).data.buffer); };
function paintRidges(grid) {
  const R = LAND.rock, N = R.size, src = pixels(sheet(R.sheet).img, N, R.h), { w, h, kind, row } = ridgeShape(grid);
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = cv.getContext('2d'), img = g.createImageData(w, h), out = new Uint32Array(img.data.buffer);
  const ink = Object.fromEntries(R.inks.names.map((k, i) => [k, src[(R.inks.at + 3) * N + i * R.inks.step + 3]]));
  const at = (x, y) => kind[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  const flat = (x, y) => src[(y % N) * N + (x % N)], bare = (t) => t === OPEN, clear = (c, a) => ((c & 0xffffff) | (a << 24)) >>> 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, k = kind[i];
    if (k === OPEN) {   // the shade it casts on the sand, to the south and the east
      if (!bare(at(x, y - 1)) || !bare(at(x - 1, y))) out[i] = clear(ink.cast, 200);
      else if (!bare(at(x, y - 3)) || !bare(at(x - 3, y - 1)) || !bare(at(x - 2, y - 2))) out[i] = clear(ink.cast, 120);
      else if (!bare(at(x, y - 5)) || !bare(at(x - 4, y - 3))) out[i] = clear(ink.cast, 55);
      continue;
    }
    if (k === CLIFF || k === LOW) {
      const P = k === CLIFF ? R.cliff : R.low, off = (t) => (k === CLIFF ? bare(t) : t !== UPPER && t !== LOW);
      let c = src[(P.at + row[i]) * N + (x % N)];
      if (off(at(x - 1, y)) || off(at(x + 1, y)) || (k === CLIFF && off(at(x, y + 1)))) c = ink.outline;
      else if (off(at(x + 2, y)) || off(at(x + 3, y))) c = ink.side;
      if (k === CLIFF && c !== ink.outline) { const d = swell(x, 3, 15, 9) * 9 - 4.5; if (d > 0.5 && bare(at(x, y + Math.ceil(d)))) c = bare(at(x, y + Math.ceil(d) - 1)) ? ink.drift : 0; }   // sand blown up against its foot
      out[i] = c; continue;
    }
    const off = k === TOP ? bare : (t) => t === TOP || bare(t);
    let c = flat(x, y);
    if (off(at(x, y - 1)) || off(at(x - 1, y)) || off(at(x + 1, y))) c = k === TOP ? ink.outline : off(at(x + 1, y)) ? ink.side : off(at(x, y - 1)) ? ink.rim2 : ink.rim;
    else if (off(at(x + 2, y))) c = ink.side; else if (off(at(x + 3, y))) c = ink.side2;
    else if (off(at(x, y - 2)) || off(at(x - 2, y))) c = ink.rim; else if (off(at(x, y - 3)) && hash(x >> 2, y) > 0.4) c = ink.rim2;
    else if (k === TOP && (at(x, y - 1) === LOW || at(x, y - 2) === LOW || at(x, y - 3) === LOW || at(x - 1, y) === UPPER || at(x - 1, y) === LOW || at(x - 2, y - 1) === LOW)) c = ink.shade;
    out[i] = c;
  }
  g.putImageData(img, 0, 0);
  // what lies on the rock, clear of its edges
  const list = LAND.bits.rock, all = list.reduce((a, [, n]) => a + n, 0);
  for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid[0].length; x++) {
    if (hash(x * 3 + 1, y * 5 + 2) > RIDGE.litter) continue;
    const Q = rng(x * 419 + y * 263 + 11), X = x * T + ((Q() * 8) | 0) - 4, Y = y * T + ((Q() * 8) | 0) - 4, k = at(X + 8, Y + 8);
    if ((k !== TOP && k !== UPPER) || [[-1, -1], [17, -1], [-1, 17], [17, 17], [8, -2], [8, 18]].some(([a, b]) => at(X + a, Y + b) !== k)) continue;
    let roll = Q() * all; drawBit(g, list.find(([, n]) => (roll -= n) < 0)?.[0] ?? list[0][0], X, Y);
  }
  return cv;
}
export function drawBit(g, name, X, Y) { const B = LAND.bits; g.drawImage(sheet(B.sheet).img, B.names.indexOf(name) * B.size, 0, B.size, B.size, X, Y, B.size, B.size); }
export const bitsReady = () => ready(LAND.bits.sheet);

let kept = null;   // the ridges as last cut: { key, cv }
// Lays the ridges over map mapId's background g; false until their pictures have loaded (the tiles then show their code art).
export function drawRidges(g, mapId) {
  if (![LAND.rock.sheet, LAND.bits.sheet].map(ready).every(Boolean)) return false;
  const grid = MAPS[mapId].grid, key = mapId + grid.map((r) => r.map((t) => (t === TILE.sandstone ? 1 : 0)).join('')).join('');
  if (kept?.key !== key) kept = { key, cv: paintRidges(grid) };
  g.drawImage(kept.cv, 0, 0);
  return true;
}
// The sand under tile (x, y), or null until its picture has loaded.
export function sandGround(g) {
  const { sheet: name, size } = LAND.sand;
  return ready(name) ? (x, y) => g.drawImage(sheet(name).img, (x * T) % size, (y * T) % size, T, T, x * T, y * T, T, T) : null;
}
// A palm with its foot on tile (x, y), leaning in the wind: [the crown's shift, the trunk's] px.
export function drawPalm(c, x, y, [hi, lo]) {
  const P = LAND.palms, n = Math.floor(hash(x, y) * P.count) * P.w, X = x * T + 8 - P.w / 2, Y = (y + 1) * T - P.h + 1, img = ready(P.sheet) && sheet(P.sheet).img;
  if (!img) return false;
  for (const [a, b, s] of [[0, 34, hi], [34, 50, lo], [50, P.h, 0]]) c.drawImage(img, n, a, P.w, b - a, X + s, Y + a, P.w, b - a);
  return true;
}
