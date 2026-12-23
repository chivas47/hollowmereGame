// 215: water with a bank of its own, drawn a tile at a time from which neighbours are the same water: the railway's hot
// spring (a round pool in a ring of stones, pale at the rim and deep in the middle) and the sewer's channel (murky,
// between cut-stone kerbs). Outdoor water has its bank in the terrain sheets; the sea's edge is render/shore.js.
import { T } from '../core/constants.js';
import { r, rng } from './pixel.js';
import { Brush } from './brush.js';

export const SPRING = '{';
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

const MURK = { deep: '#26382f', mid: '#2f463a', scum: '#4c6443', foam: '#6f8560', ripple: '#6d8a6a' };
const KERB = { top: '#8b917f', lit: '#abb09b', low: '#5c6255', seam: '#454a40', face: '#3f443b', faceLo: '#2c302a', moss: '#5d7a3e' };
export const MURK_RIPPLE = MURK.ripple;
// The sewer's channel. The north bank shows its stone face down to the water, the others only their kerb.
export function sewerChannel(g, x, y, p) {
  const X = x * T, Y = y * T, o = openSides(p, x, y, 'O'), R = rng(x * 17 + y * 29);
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
