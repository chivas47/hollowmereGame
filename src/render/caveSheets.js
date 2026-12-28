// 234: the mines' lava and ice, drawn a pixel at a time so a pool or a sheet reads as one thing: its colours run on from
// tile to tile, its corners are round and its edge is broken (lava cools to a black crust there, ice chips away). What
// burns or slides is still the whole tile. A tile's art reads only the eight round it, so a tile changed in place (lava
// quenched, a bridge fallen) can be painted again with its neighbours alone (render/renderer.js patch).
import { T } from '../core/constants.js';
import { Brush } from './brush.js';

export const hash = (x, y, s) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
// Noise from 0 to 1 over the whole map, its bumps `size` px across; sharp: straight between them, so it breaks in facets.
export function noise(x, y, size, seed, sharp = false) {
  const a = x / size, b = y / size, i = Math.floor(a), j = Math.floor(b), ease = (t) => (sharp ? t : t * t * (3 - 2 * t)), u = ease(a - i), v = ease(b - j);
  const top = hash(i, j, seed) * (1 - u) + hash(i + 1, j, seed) * u, low = hash(i, j + 1, seed) * (1 - u) + hash(i + 1, j + 1, seed) * u;
  return top * (1 - v) + low * v;
}

// How far in from the edge of its sheet the middle of pixel (i, j) of tile (x, y) is, up to T, the corners rounded by
// `round` px; joined(x, y): whether that tile is the same sheet (or a wall it runs up to). lit: the nearest edge is above
// or to the left.
export function sheetDepth(joined, x, y, round = 6) {
  const open = (a, b) => !joined(x + a, y + b), U = open(0, -1), D = open(0, 1), L = open(-1, 0), R = open(1, 0);
  const corners = [[-1, -1, U || L], [1, -1, U || R], [-1, 1, D || L], [1, 1, D || R]].filter(([a, b, side]) => !side && open(a, b));
  return (i, j) => {
    const l = L ? i + 0.5 : T, rt = R ? T - 0.5 - i : T, u = U ? j + 0.5 : T, dn = D ? T - 0.5 - j : T, h = Math.min(l, rt), v = Math.min(u, dn);
    let d = h < round && v < round ? round - Math.hypot(round - h, round - v) : Math.min(h, v), lit = Math.min(l, u) <= Math.min(rt, dn);
    for (const [a, b] of corners) { const c = Math.hypot(a < 0 ? i + 0.5 : T - 0.5 - i, b < 0 ? j + 0.5 : T - 0.5 - j); if (c < d) { d = c; lit = b < 0; } }
    return { d, lit };
  };
}

const LAVA = { rim: [[1.4, '#1c1210'], [2.6, '#3a1d18'], [3.6, '#7a2418']], flow: ['#a82c1c', '#c83e1e', '#e05c20', '#f08a2c', '#ffc458'], crust: '#5e2219' };
export function lavaSheet(g, x, y, joined) {
  const b = new Brush(T, T), depth = sheetDepth(joined, x, y);
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const X = x * T + i, Y = y * T + j, e = depth(i, j).d - 0.4 - noise(X, Y, 7, 3) * 2.4 - noise(X, Y, 19, 4) * 2.4, dither = (X + Y) % 2 ? 0.02 : -0.02;
    if (e < 0) continue;
    const rim = e < 3.6 && LAVA.rim.find(([to]) => e < to);
    if (rim) { b.dot(i, j, rim[1]); continue; }
    // currents, bent by a second noise, brightest along the middle of each; plates of crust drift on the slow parts
    const bend = noise(X, Y, 26, 5) * 30, flow = 1 - Math.abs(noise(X + bend, Y * 1.5 - bend, 19, 7) - 0.5) * 3.4, plate = noise(X, Y * 1.3, 11, 11) + noise(X, Y, 5, 12) * 0.25;
    if (plate > 0.95 && e > 5) { b.dot(i, j, plate > 0.98 ? LAVA.crust : LAVA.flow[0]); continue; }
    b.dot(i, j, LAVA.flow[Math.max(0, Math.min(4, Math.floor((flow * 0.8 + noise(X, Y, 6, 13) * 0.3 + dither) * 5) - 1))]);
  }
  b.paint(g, x * T, y * T);
}

const ICE = { tones: ['#94b8ca', '#a2c4d5', '#b0d0de'], lip: '#e4f3f8', shade: '#6d90a4', under: '#46606f', crack: '#cfe6ee', deep: '#83a8bb' };
export function iceSheet(g, x, y, joined) {
  const b = new Brush(T, T), depth = sheetDepth(joined, x, y, 5);
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const X = x * T + i, Y = y * T + j, { d, lit } = depth(i, j), e = d - 0.5 - noise(X, Y, 5, 21, true) * 2.8 - noise(X, Y, 17, 20, true) * 2.8;
    if (e < 0) { if (e > -2 && hash(X >> 1, Y >> 1, 22) > 0.86) b.dot(i, j, ICE.shade); continue; }   // chips off the edge
    if (e < 1.1) { b.dot(i, j, lit ? ICE.lip : ICE.under); continue; }
    if (e < 2.4) { b.dot(i, j, lit ? ICE.tones[2] : ICE.shade); continue; }
    const split = Math.abs(noise(X, Y, 23, 23, true) - 0.5), deep = noise(X, Y, 30, 24) + ((X + Y) % 2 ? 0.02 : -0.02);
    b.dot(i, j, split < 0.012 && noise(X, Y, 21, 26) > 0.42 ? ICE.crack : split < 0.026 && noise(X, Y, 9, 25) > 0.5 ? ICE.deep : ICE.tones[deep < 0.4 ? 0 : deep < 0.62 ? 1 : 2]);
  }
  // a skate of light or two where the sheet is whole
  for (let n = 0; n < 2; n++) { const i = 2 + Math.floor(hash(x, y, 31 + n) * 8), j = 3 + Math.floor(hash(x, y, 41 + n) * 10); if (hash(x, y, 51 + n) < 0.45 && depth(i, j).d > 6 && depth(i + 5, j).d > 6) b.r(i, j, 4, 1, ICE.crack).r(i + 4, j + 1, 2, 1, ICE.crack); }
  b.paint(g, x * T, y * T);
}

// 314: a cave's still water, deep (`deep` is where) or shallow enough to wade, one sheet whatever is over it: round corners,
// the floor's own stone broken off along its edge, the far bank showing its face down to the water, darker in the middle.
// joined: is that tile this water, or a wall it runs up to; wall: is it a wall; stone: the floor's and the wall's colours.
const POND = { deep: ['#2a4a50', '#213c42', '#1b3137', '#16292f'], shallow: ['#56766d', '#48685f', '#3e5e58', '#36544e'], glint: ['#38606a', '#6f9088'], spark: ['#9fc8cc', '#c8e8e0'] };
// A tile's noise never changes, and rising water paints the same tiles again and again: kept, the last KEEP tiles of it.
const KEEP = 1500, UP = 6, grains = new Map();   // UP: rows looked at above the tile
function grain(x, y) {
  const key = `${x},${y}`;
  let n = grains.get(key);
  if (n) return n;
  if (grains.size >= KEEP) grains.clear();
  n = { rough: new Float32Array(T * (T + UP)), drift: new Float32Array(T * T) };
  for (let j = -UP; j < T; j++) for (let i = 0; i < T; i++) {
    const X = x * T + i, Y = y * T + j;
    n.rough[(j + UP) * T + i] = 0.3 + noise(X, Y, 5, 61, true) * 1.6 + noise(X, Y, 17, 62) * 1.6;
    if (j >= 0) n.drift[j * T + i] = noise(X, Y, 13, 63) * 8 - 4 + ((X + Y) % 2 ? 0.6 : -0.6);
  }
  grains.set(key, n);
  return n;
}
// A tile of dithered water is some 150 runs of colour: put down as one picture, not a rectangle at a time. (With no page
// to make a canvas in, as in the tests, it is painted.)
let sheetCv = null;
const INKS = new Map(), ink = (c) => { let v = INKS.get(c); if (!v) INKS.set(c, v = [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16))); return v; };
function stamp(b, g, X, Y) {
  if (typeof document === 'undefined') return b.paint(g, X, Y);
  if (!sheetCv) { sheetCv = Object.assign(document.createElement('canvas'), { width: T, height: T }); sheetCv.ctx = sheetCv.getContext('2d', { willReadFrequently: true }); sheetCv.data = sheetCv.ctx.createImageData(T, T); }
  const { ctx, data } = sheetCv, px = data.data;
  for (let k = 0; k < T * T; k++) { const c = b.px[k]; if (c) { const v = ink(c); px[k * 4] = v[0]; px[k * 4 + 1] = v[1]; px[k * 4 + 2] = v[2]; px[k * 4 + 3] = 255; } else px[k * 4 + 3] = 0; }
  ctx.putImageData(data, 0, 0);
  g.drawImage(sheetCv, X, Y);
}
export function waterSheet(g, x, y, joined, deep, wall, { floor, wall: rock }) {
  const b = new Brush(T, T), at = (a, c) => sheetDepth(joined, a, c, 7), here = at(x, y), over = joined(x, y - 1) ? !wall(x, y - 1) && at(x, y - 1) : null, under = deep(x, y) ? sheetDepth((a, c) => deep(a, c) || wall(a, c), x, y, 7) : null;
  const { rough, drift } = grain(x, y);
  const near = [], wets = new Uint8Array(T * (T + UP));
  for (let j = -UP; j < T; j++) for (let i = 0; i < T; i++) {
    const q = (j + UP) * T + i;
    if (j >= 0) near[j * T + i] = here(i, j);
    wets[q] = (j >= 0 ? near[j * T + i].d >= rough[q] : over === false || (over && over(i, j + T).d >= rough[q])) ? 1 : 0;   // a wall's foot is in the water
  }
  const wet = (i, j) => wets[(j + UP) * T + i];
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const X = x * T + i, { d, lit } = near[j * T + i], k = rough[(j + UP) * T + i], e = d - k;
    if (e < 0) { if (e > -1) b.dot(i, j, lit ? rock[1] : floor[1]); continue; }   // the broken edge of the floor
    if (!wet(i, j - 1)) { b.dot(i, j, floor[2]); continue; }
    if (!wet(i, j - 4)) { b.dot(i, j, (X * 3 + Math.floor(X / 7)) % 9 === 0 ? rock[0] : rock[1]); continue; }   // the far bank's face
    if (!wet(i, j - 6) || (over === false && j < 3)) { b.dot(i, j, '#0f1f23'); continue; }   // and its shadow
    const low = under ? under(i, j).d - k * 1.4 : -1, tones = low < 0 ? POND.shallow : POND.deep, m = Math.min(e, low < 0 ? 99 : low + 2) + drift[j * T + i];
    b.dot(i, j, e < 1 ? tones[0] : tones[m < 2 ? 0 : m < 6 ? 1 : m < 11 ? 2 : 3]);
  }
  const z = deep(x, y) ? 0 : 1, clear = (i, j) => wet(i, j - 6) && near[j * T + i].d > 5;
  for (let n = 0; n < 2; n++) { const i = 2 + Math.floor(hash(x, y, 71 + n) * 8), j = 3 + Math.floor(hash(x, y, 81 + n) * 11); if (clear(i, j) && clear(i + 4, j)) b.r(i, j, 4, 1, POND.glint[z]); }
  if (hash(x, y, 91) < 0.3) { const i = 3 + Math.floor(hash(x, y, 92) * 9), j = 6 + Math.floor(hash(x, y, 93) * 7); if (clear(i, j)) b.dot(i, j, POND.spark[z]); }
  stamp(b, g, x * T, y * T);
}
