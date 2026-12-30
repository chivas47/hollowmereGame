// Roadmap 203: the Briarwild's own art (data/briarwild.js): the briar, a root and its stump, a wasp nest, the fire ring,
// the rhyme stone and the Fen's tussocks, as tiles (render/tiles.js PROP_ART), and a tussock going under.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { rng } from '../core/random.js';
import { Brush } from './brush.js';
import { BRIAR, ROOT, ROOT_CUT, NEST, TUSSOCK, FIRE, FIRE_LIT, RHYME } from '../data/briarwild.js';

const at = (f) => (g, x, y) => f((a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), x, y);
const briar = at((d) => {
  d(0, 13, 16, 3, 'rgba(0,0,0,.35)'); d(0, 1, 16, 13, '#1f2e1c');
  for (const [x, y, w] of [[0, 2, 9], [6, 5, 10], [0, 8, 8], [7, 11, 9]]) { d(x, y, w, 3, '#4a3428'); d(x, y, w, 1, '#7a5a42'); }
  for (const [x, y, h] of [[3, 0, 9], [10, 1, 7], [6, 7, 7], [13, 6, 8]]) { d(x, y, 2, h, '#5e4434'); d(x, y, 1, h, '#8a684c'); }
  for (const [x, y] of [[2, 1], [8, 4], [12, 3], [1, 7], [5, 10], [9, 9], [15, 10], [11, 13]]) d(x, y, 1, 1, '#d8c8a0');   // thorns
  for (const [x, y] of [[5, 3], [14, 1], [3, 12]]) { d(x, y, 2, 2, '#a83a4a'); d(x, y, 1, 1, '#d86a72'); }
});
const root = (dead) => at((d) => {
  const [lit, body, dark] = dead ? ['#a8a090', '#7e776a', '#565046'] : ['#a06a48', '#74452f', '#472a20'];
  d(1, 13, 14, 2, 'rgba(0,0,0,.35)');
  d(0, 10, 4, 3, dark); d(12, 9, 4, 4, dark); d(3, dead ? 7 : 3, 10, dead ? 7 : 11, body); d(3, dead ? 7 : 3, 2, dead ? 7 : 11, lit); d(11, dead ? 7 : 3, 2, dead ? 7 : 11, dark);
  if (dead) { d(3, 5, 10, 3, '#cfc6b0'); d(5, 6, 6, 1, '#a8a090'); return; }
  d(5, 1, 6, 2, body); d(5, 1, 3, 1, lit); d(6, 4, 1, 8, dark); d(9, 5, 1, 6, dark);
  d(7, 6, 2, 4, '#c03a48'); d(7, 6, 1, 2, '#f08a80'); d(4, 11, 2, 1, '#c03a48');   // sap
});
const nest = at((d) => {
  d(2, 14, 12, 2, 'rgba(0,0,0,.35)'); d(3, 3, 10, 11, '#a07a44'); d(5, 1, 6, 14, '#a07a44'); d(3, 4, 3, 7, '#d8b878'); d(6, 2, 4, 1, '#d8b878'); d(12, 5, 1, 8, '#6e5230');
  for (const y of [5, 8, 11]) d(4, y, 9, 1, '#7a5a34');
  d(7, 9, 3, 3, '#1e140c'); d(2, 2, 1, 1, '#f0c83a'); d(13, 7, 1, 1, '#f0c83a'); d(10, 0, 1, 1, '#f0c83a');
});
// 314: a round hummock of sedge standing in the black water (render/ponds.js paints it, under and round this): its foot
// wet, lit from the upper left, the blades leaning out. HUMPS: its shapes, picked by place: one or two humps ([cx, cy, rx, ry]) and
// how many rushes stand up in it. All of them fill the middle of the tile you step on.
const SEDGE = ['#26371f', '#3a5228', '#547236', '#7a9647', '#a9bf66'], SERE = ['#3a3524', '#5a5232', '#7c7046', '#a0925e', '#e6eef2'];
const HUMPS = [
  [[[7.6, 9, 7, 5.6]], 0], [[[8.4, 8.6, 6, 6]], 1], [[[5.2, 7.4, 4.6, 4], [10.4, 10.4, 4.8, 4.2]], 0],
  [[[10.4, 7.2, 4.8, 4], [5.4, 10.2, 5, 4.4]], 1], [[[8, 9.6, 7.4, 4.6]], 2], [[[7, 8.4, 5.6, 5.8], [12.4, 11.6, 2.6, 2.4]], 0],
];
export const TUSSOCK_KINDS = HUMPS.length;
export const tussockKind = (x, y) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) % TUSSOCK_KINDS; };   // no runs of one kind along a row
const tussock = (g, x, y, p) => {
  const kind = tussockKind(x, y), R = rng(kind * 61 + 7), b = new Brush(T, T), [humps, rushes] = HUMPS[kind], tones = p?.snow ? SERE : SEDGE;
  for (const [cx, cy, rx, ry] of humps) b.ball(cx, cy + 1.6, rx + 0.6, ry, ['#0b1616']).ball(cx, cy + 0.8, rx, ry, ['#2b2c1e', '#3b3a26']);
  for (const [cx, cy, rx, ry] of humps) {
    b.ball(cx, cy - 0.4, rx, ry - 0.2, tones.slice(0, 4));
    for (let n = 0, many = Math.round(rx * 1.3); n < many; n++) {
      const a = -1 + (2 * n) / (many - 1) + (R() - 0.5) * 0.2, bx = Math.round(cx + a * (rx - 1.4)), by = Math.round(cy - 1 + (R() - 0.3) * ry * 0.8), h = 3 + Math.floor(R() * 3), lean = a < -0.35 ? -1 : a > 0.35 ? 1 : 0;
      for (let k = 0; k < h; k++) b.dot(bx + (k > 1 ? lean : 0), by - k, k === h - 1 ? tones[4] : k ? tones[3] : tones[1]);
      b.dot(bx + 1, by, tones[0]);
    }
  }
  for (let n = 0; n < rushes; n++) { const a = 6 + n * 5; b.r(a, 1 + n, 1, 7, tones[1]).r(a, n, 1, 3, '#6b4526').dot(a, n, '#8a5e36'); }   // a rush with its brown head
  b.paint(g, x * T, y * T);
};
const fire = (lit) => at((d) => {
  d(2, 13, 12, 2, 'rgba(0,0,0,.3)');
  for (const [x, y] of [[1, 9], [4, 12], [8, 12], [12, 9], [3, 6], [10, 6]]) { d(x, y, 3, 3, '#7e7a74'); d(x, y, 3, 1, '#a8a49c'); }
  d(4, 9, 8, 2, '#5a3a22'); d(6, 8, 4, 4, '#3a2618');
  if (lit) { d(5, 5, 6, 6, '#e9862a'); d(6, 2, 3, 5, '#e9862a'); d(6, 5, 4, 5, '#ffd25a'); d(7, 7, 2, 3, '#fff1b8'); }
});
const rhyme = at((d) => {
  d(2, 14, 13, 2, 'rgba(0,0,0,.35)'); d(4, 1, 9, 13, '#86817a'); d(3, 3, 11, 11, '#86817a'); d(4, 2, 2, 11, '#b4afa6'); d(12, 4, 2, 10, '#5c5852');
  for (const y of [5, 7, 9]) d(6, y, y === 7 ? 4 : 5, 1, '#3e3b36');
  d(3, 12, 5, 2, '#5f8a3e'); d(9, 1, 4, 1, '#5f8a3e'); d(3, 3, 1, 3, '#7aa650');
});
export const BRIAR_ART = { [BRIAR]: briar, [ROOT]: root(false), [ROOT_CUT]: root(true), [NEST]: nest, [TUSSOCK]: tussock, [FIRE]: fire(false), [FIRE_LIT]: fire(true), [RHYME]: rhyme };

// A tussock about to go: the black water closing in round it and a ring spreading, more the longer you have stood there.
export function drawTussocks(c, sinking, now, hold) {
  for (const [k, t] of sinking) {
    const [x, y] = k.split(',').map(Number), X = x * T, Y = y * T, p = Math.max(0, Math.min(1, 1 - (t - now) / hold)), rx = 8 - p * 5, ry = 7 - p * 5;
    for (let j = 0; j < T; j++) {
      const v = (j - 8.5) / ry, w = Math.abs(v) < 1 ? Math.round(rx * Math.sqrt(1 - v * v)) : 0;   // half the width still dry on this row
      r(c, X, Y + j, 8 - w, 1, 'rgba(20,38,36,.88)'); r(c, X + 8 + w, Y + j, 8 - w, 1, 'rgba(20,38,36,.88)');
      if (w) { r(c, X + 7 - w, Y + j, 1, 1, 'rgba(150,190,176,.7)'); r(c, X + 8 + w, Y + j, 1, 1, 'rgba(150,190,176,.7)'); }
    }
  }
}

// A root still drinking: arms of it sprawled over the ground round its tile, sap pulsing along them, so it reads as
// something huge that is only half above ground. beat: 0 to 1.
const ARMS = [[-13, 9, 14, 4], [-19, 12, 8, 3], [-22, 14, 4, 2], [15, 8, 13, 4], [26, 11, 8, 3], [33, 13, 4, 2], [-8, 15, 6, 5], [-11, 19, 5, 3], [16, 14, 6, 5], [20, 18, 6, 3], [5, 15, 5, 7], [6, 21, 3, 4]];
export function drawRoot(c, [x, y], beat) {
  const X = x * T, Y = y * T;
  for (const [a, b, w, h] of ARMS) { r(c, X + a, Y + b + 1, w, h, 'rgba(0,0,0,.3)'); r(c, X + a, Y + b, w, h, '#5e382a'); r(c, X + a, Y + b, w, 1, '#a06a48'); r(c, X + a, Y + b + h - 1, w, 1, '#3a2018'); }
  c.globalAlpha = 0.35 + 0.6 * beat;
  for (const [a, b, w] of ARMS) r(c, X + a + 1, Y + b + 1, Math.max(1, w - 3), 1, '#d84a55');
  c.globalAlpha = 1;
}
