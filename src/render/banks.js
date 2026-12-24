// 215: water with a bank of its own, drawn a tile at a time from which neighbours are the same water: the railway's hot
// spring (a round pool in a ring of stones, pale at the rim and deep in the middle) and the sewer's channel (murky,
// between cut-stone kerbs). Outdoor water has its bank in the terrain sheets; the sea's edge is render/shore.js.
import { T } from '../core/constants.js';
import { r, rng } from './pixel.js';
import { Brush } from './brush.js';
import { TILE } from '../data/tiles.js';

export const SPRING = TILE.hotSpring;
// Which sides of tile (x, y) meet something else: up, down, left, right (all of them with no map to look at).
export function openSides(p, x, y, t) {
  const same = (a, b) => p?.grid?.[y + b]?.[x + a] === t;
  return { up: !same(0, -1), down: !same(0, 1), left: !same(-1, 0), right: !same(1, 0) };
}

const ROUND = 9;   // the radius of the pool's corners, px
const ROCK = ['#4a4644', '#6e6963', '#928b80', '#b9b1a2'], WARM = ['#d2efe4', '#9fdcd6', '#6cbfc4', '#4a9fb0', '#3b8ba2'];
const RIM = [5, 6.5, 9, 13];   // px in from the edge where each tone of water gives way to the next
export function hotSpring(g, x, y, p) {
  const X = x * T, Y = y * T, o = openSides(p, x, y, SPRING), b = new Brush(T + 4, T + 4);   // 2 px over each edge
  const deep = (px, py) => {   // how far in from the pool's edge
    const dx = Math.min(o.left ? px + 0.5 : 99, o.right ? T - px - 0.5 : 99), dy = Math.min(o.up ? py + 0.5 : 99, o.down ? T - py - 0.5 : 99);
    return dx < ROUND && dy < ROUND ? ROUND - Math.hypot(ROUND - dx, ROUND - dy) : Math.min(dx, dy);
  };
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const wave = Math.sin((X + i) * 0.5 + (Y + j) * 0.3) * 0.7 + Math.sin((X + i) * 0.21 - (Y + j) * 0.6) * 0.7, d = deep(i, j);
    if (d < 2) continue;
    const k = RIM.findIndex((to) => d + wave + ((i + j) % 2 ? 0.4 : -0.4) < to);
    b.dot(i + 2, j + 2, WARM[k < 0 ? RIM.length : k]);
  }
  const R = rng(x * 41 + y * 23 + 9), stone = (cx, cy, big = 0) => {
    const fat = R() < 0.25 ? 0.7 : 0, rx = 2.5 + R() * 0.9 + big + fat, ry = 2 + R() * 0.7 + big + fat, X0 = cx + 2, Y0 = cy + 2;
    b.ball(X0, Y0 + 1, rx, ry, ['#3a5a62']);   // its foot, in the water or the grass
    b.ball(X0, Y0, rx, ry, ROCK);
  };
  const c = 3.4, far = T - 1 - c;
  for (const s of [2.4, 7.6, 12.8]) {   // a corner's own stone stands where its two sides would meet
    const near = (a, z) => (s < 4 && a) || (s > 11 && z);
    if (o.up && !near(o.left, o.right)) stone(s, 1.6);
    if (o.left && !near(o.up, o.down)) stone(1.6, s);
    if (o.right && !near(o.up, o.down)) stone(T - 2.6, s);
    if (o.down && !near(o.left, o.right)) stone(s, T - 2.6);
  }
  if (o.up && o.left) stone(c, c, 0.6); if (o.up && o.right) stone(far, c, 0.6);
  if (o.down && o.left) stone(c, far, 0.6); if (o.down && o.right) stone(far, far, 0.6);
  if (p?.snow) for (let i = 0; i < b.w; i++) { const j = [...Array(b.h).keys()].find((q) => b.at(i, q)); if (o.up && j < 6) b.dot(i, j, '#ffffff'); }
  b.paint(g, X - 2, Y - 2);
}

// 220: a pool (a map's `pool`): water rounded at its corners, its edge never quite straight, pale at the rim and deep in
// the middle. The Dunes' oasis lies in damp sand with green rushes round it, Gloamwood's in dark earth and moss, with
// stones and lily pads. The ground under it is the map's own.
const POOLS = {
  oasis: { bank: ['#cdb17a', '#a98a58'], water: ['#a5e0cf', '#62c0bd', '#3a9cae', '#2b7f9c', '#246c8c'], blades: ['#3f7a3a', '#5fa04a', '#8cc460'], tufts: 0.75, stones: 0.12, stone: ['#8a7252', '#b0966a', '#cdb68a', '#e6d4aa'], pads: 0 },
  still: { bank: ['#4a5a30', '#2e3a26'], water: ['#4f8a86', '#356e78', '#27566a', '#1e455a', '#19394c'], blades: ['#2c5a34', '#417a3c', '#639a4a'], tufts: 0.45, stones: 0.45, stone: ['#39443c', '#566254', '#75806a', '#98a284'], pads: 0.5 },
};
const CORNER = 14, STEPS = [3.4, 5.4, 8, 11.5];   // px: how round its corners are; where each tone gives way to the next
// How far in from the pool's edge a pixel of the map is: the pool is the whole rectangle of water round tile (x, y).
export function poolDepth(p, x, y) {
  const wet = (a, b) => p?.grid?.[b]?.[a] === TILE.water;
  let l = x, e = x, t = y, b = y;
  while (wet(l - 1, y)) l--; while (wet(e + 1, y)) e++; while (wet(x, t - 1)) t--; while (wet(x, b + 1)) b++;
  return (px, py) => {
    const dx = Math.min(px + 0.5 - l * T, (e + 1) * T - px - 0.5), dy = Math.min(py + 0.5 - t * T, (b + 1) * T - py - 0.5);
    const d = dx < CORNER && dy < CORNER ? CORNER - Math.hypot(CORNER - dx, CORNER - dy) : Math.min(dx, dy);
    return d - 0.6 - Math.sin(px * 0.31 + py * 0.17) * 0.7 - Math.sin(px * 0.13 - py * 0.29) * 0.7;
  };
}
export function pool(g, x, y, p) {
  const look = POOLS[p.pool], X = x * T, Y = y * T, deep = poolDepth(p, x, y), o = openSides(p, x, y, TILE.water), R = rng(x * 47 + y * 31 + 3), b = new Brush(T + 8, T + 8);   // 4 px over each edge
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
    const d = deep(X + i, Y + j);
    if (d < 0) continue;
    const north = deep(X + i, Y + j - 3) < 0.9;   // the far bank shows its face
    if (d < 0.9 || (north && d < 3.6)) { b.dot(i + 4, j + 4, d < 0.9 && p.snow ? '#e6eef2' : look.bank[d < 0.9 ? 0 : 1]); continue; }
    const k = STEPS.findIndex((to) => d + ((i + j) % 2 ? 0.5 : -0.5) < to);
    b.dot(i + 4, j + 4, look.water[k < 0 ? STEPS.length : k]);
  }
  for (let n = 0; n < 2; n++) { const i = (R() * 11) | 0, j = 2 + ((R() * 12) | 0); if (deep(X + i, Y + j) > 6 && deep(X + i + 4, Y + j) > 6) b.r(i + 4, j + 4, 4, 1, look.water[1]); }   // glints
  if (!p.snow && R() < look.pads && !o.up && deep(X + 5, Y + 7) > 5) b.r(7, 10, 5, 3, '#4f8a3e').r(8, 9, 3, 1, '#6aa84e').r(7, 11, 1, 1, look.water[2]).r(8, 12, 3, 1, '#35662f').dot(10, 9, '#f2d6e4');
  // round the edge: stones in the bank and rushes growing up from it
  const edge = [];
  for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const d = deep(X + i, Y + j); if (d >= 0 && d < 1) edge.push([i + 4, j + 4]); }
  for (let n = 0; n < 2 && edge.length; n++) {
    const [i, j] = edge[(R() * edge.length) | 0], roll = R();
    if (roll < look.stones) b.ball(i, j, 2.6 + R(), 2 + R() * 0.8, look.stone);
    else if (roll < look.stones + look.tufts) for (const [a, h] of [[-2, 3], [-1, 5], [0, 4], [1, 6], [2, 3]]) { const c = p.snow ? ['#8a7a52', '#a8966a', '#c8b88a'] : look.blades; b.r(i + a, j - h + 1, 1, h, c[(a + 3) % 2]).dot(i + a + (a < 0 ? -1 : a > 0 ? 1 : 0), j - h, c[2]); }
  }
  b.paint(g, X - 4, Y - 4);
}

const MURK = { deep: '#26382f', mid: '#2f463a', scum: '#4c6443', foam: '#6f8560', ripple: '#6d8a6a' };
const KERB = { top: '#8b917f', lit: '#abb09b', low: '#5c6255', seam: '#454a40', face: '#3f443b', faceLo: '#2c302a', moss: '#5d7a3e' };
export const MURK_RIPPLE = MURK.ripple;
// The sewer's channel. The north bank shows its stone face down to the water, the others only their kerb.
export function sewerChannel(g, x, y, p) {
  const X = x * T, Y = y * T, o = openSides(p, x, y, TILE.water), R = rng(x * 17 + y * 29);
  r(g, X, Y, T, T, MURK.mid);
  for (let i = 0; i < 3; i++) r(g, X + ((R() * 10) | 0), Y + ((R() * 15) | 0), 5 + ((R() * 6) | 0), 1, MURK.deep);
  if (R() < 0.5) { const a = X + 2 + ((R() * 7) | 0), b = Y + 7 + ((R() * 4) | 0); r(g, a, b, 5, 2, MURK.scum); r(g, a + 1, b - 1, 3, 1, MURK.scum); r(g, a + 1, b, 2, 1, MURK.foam); }
  if (o.up) {
    r(g, X, Y, T, 4, KERB.top); r(g, X, Y, T, 1, KERB.lit); r(g, X, Y + 3, T, 1, KERB.low); r(g, X + 7, Y, 1, 4, KERB.seam); r(g, X + 15, Y, 1, 4, KERB.seam);
    r(g, X, Y + 4, T, 3, KERB.face); r(g, X, Y + 6, T, 1, KERB.faceLo); r(g, X + 3, Y + 4, 1, 3, KERB.faceLo); r(g, X + 11, Y + 4, 1, 3, KERB.faceLo);
    r(g, X, Y + 7, T, 2, 'rgba(8,14,10,.4)');
    if (R() < 0.6) { const a = X + ((R() * 12) | 0); r(g, a, Y + 3, 3, 1, KERB.moss); r(g, a + 1, Y + 4, 1, 2, KERB.moss); }
  }
  const top = o.up ? 4 : 0;
  if (o.left) { r(g, X, Y + top, 3, T - top, KERB.top); r(g, X, Y + top, 1, T - top, KERB.lit); r(g, X + 3, Y + top, 1, T - top, KERB.faceLo); r(g, X, Y + 10, 3, 1, KERB.seam); }
  if (o.right) { r(g, X + 13, Y + top, 3, T - top, KERB.top); r(g, X + 13, Y + top, 1, T - top, KERB.lit); r(g, X + 12, Y + top, 1, T - top, KERB.faceLo); r(g, X + 13, Y + 10, 3, 1, KERB.seam); }
  if (o.down) {
    r(g, X, Y + 11, T, 1, MURK.foam); r(g, X, Y + 12, T, 4, KERB.top); r(g, X, Y + 12, T, 1, KERB.lit); r(g, X, Y + 15, T, 1, KERB.low);
    r(g, X + 4, Y + 12, 1, 4, KERB.seam); r(g, X + 12, Y + 12, 1, 4, KERB.seam);
    if (R() < 0.5) r(g, X + ((R() * 12) | 0), Y + 12, 4, 1, KERB.moss);
  }
}
