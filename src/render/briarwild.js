// Roadmap 203: the Briarwild's own art (data/briarwild.js): the briar, a root and its stump, a wasp nest, the fire ring,
// the rhyme stone and the Fen's tussocks, as tiles (render/tiles.js PROP_ART), and a tussock going under.
import { T } from '../core/constants.js';
import { r, rng } from './pixel.js';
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
const tussock = (g, x, y) => {
  const R = rng(x * 157 + y * 83), d = (a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c);
  d(0, 0, T, T, '#24424a'); d(1, 2, 14, 12, '#3f5a30'); d(2, 1, 12, 13, '#4f7038'); d(2, 13, 12, 1, '#2c4226');
  for (let i = 0; i < 7; i++) { const a = 3 + (R() * 10 | 0), b = 2 + (R() * 8 | 0); d(a, b, 1, 3, '#86a850'); d(a + 1, b + 1, 1, 2, '#35502a'); }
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

// A tussock about to go: water closing over it and rings round it, more the longer you have stood there.
export function drawTussocks(c, sinking, now, hold) {
  for (const [k, t] of sinking) {
    const [x, y] = k.split(',').map(Number), X = x * T, Y = y * T, p = Math.max(0, Math.min(1, 1 - (t - now) / hold)), n = Math.round(p * 6);
    r(c, X, Y, T, 1 + n, 'rgba(36,66,74,.85)'); r(c, X, Y + T - 1 - n, T, 1 + n, 'rgba(36,66,74,.85)');
    r(c, X + 2, Y + n + 1, 12, 1, 'rgba(190,220,220,.6)'); r(c, X + 2, Y + T - 2 - n, 12, 1, 'rgba(190,220,220,.6)');
  }
}

// The Fen's black water: a murk over its water and tussocks (rect: [x0, y0, x1, y1] in tiles).
export function drawMurk(c, [x0, y0, x1, y1]) { r(c, x0 * T, y0 * T, (x1 - x0 + 1) * T, (y1 - y0 + 1) * T, 'rgba(6,18,16,.5)'); }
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
