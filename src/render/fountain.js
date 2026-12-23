// 235: the village fountain, the middle of every festival: a round basin of dressed stone, a column and an upper bowl
// that spills into it. In winter it is frozen, with icicles where the water ran. Two tiles by two; the water that moves
// (systems/lively.js, systems/wing.js) is drawn over it, from SPILLS and BASIN.
import { Brush } from './brush.js';

const STONE = ['#55514d', '#77726c', '#969089', '#b5afa7', '#d6d1c8'], JOINT = '#66615b';
const WATER = ['#2f6a9a', '#3d80b2', '#5499c6', '#8cc4e2'], ICE = ['#93b4c8', '#b2cddc', '#cfe3ee', '#f4fafc'];
const UP = 6;   // px it stands above its tiles
export const BASIN = { x: 16, y: 17, rx: 12, ry: 7 };            // its water, px from the tiles' top left
export const SPILLS = [[9, 7, 16], [22, 7, 16], [13, 9, 20], [18, 9, 20]];   // the falling water: x, from y, to y

const made = {};
function build(snow) {
  const b = new Brush(32, 32 + UP), W = snow ? ICE : WATER, tones = (c, k) => c[Math.max(0, Math.min(c.length - 1, k))];
  const oval = (cx, cy, rx, ry, paint) => {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
      const a = (x - cx) / rx, c = (y - cy) / ry;
      if (a * a + c * c <= 1) b.dot(x, y + UP, paint(x, y, a, c));
    }
  };
  // The basin's side, course by course, then its rim, lit on the upper left, and the water inside.
  for (let h = 5; h > 0; h--) oval(15.5, 16.5 + h, 14.6, 9, (x, y, a) => (h > 4 ? tones(STONE, a < 0.1 ? 1 : 0) : tones(STONE, a < -0.6 ? 2 : a < 0.35 ? 2 : 1)));
  for (const [x, y] of [[4, 23], [10, 27], [16, 28], [22, 27], [27, 23]]) b.r(x, y + UP - 1, 1, 3, JOINT);
  oval(15.5, 16.5, 14.6, 9, (x, y, a, c) => tones(STONE, a + c < -0.5 ? 4 : a + c < 0.7 ? 3 : 2));
  oval(15.5, 17, BASIN.rx + 0.4, BASIN.ry + 0.4, () => STONE[0]);
  oval(15.5, 17.6, BASIN.rx, BASIN.ry - 0.2, (x, y, a, c) => tones(W, c < -0.55 ? 0 : a * a + c * c > 0.66 && c > 0 ? 2 : 1));
  for (const [x, y, w] of [[6, 17, 3], [22, 20, 3], [8, 20, 2], [24, 16, 2]]) b.r(x, y + UP, w, 1, W[3]);
  // The column on its foot, then the upper bowl and the finial.
  oval(15.5, 18, 4.4, 2.2, (x) => STONE[x < 15 ? 3 : 1]);
  b.r(13, 9 + UP, 5, 9, STONE[2]).r(13, 9 + UP, 1, 9, STONE[4]).r(16, 9 + UP, 2, 9, STONE[1]);
  for (let h = 3; h > 0; h--) oval(15.5, 4.5 + h, 8 - h * 0.9, 3, (x) => STONE[x < 13 ? 2 : x < 19 ? 1 : 0]);
  oval(15.5, 4.5, 8, 3, (x, y, a, c) => tones(STONE, a + c < 0 ? 4 : 3));
  oval(15.5, 4.5, 6.4, 1.9, (x, y, a, c) => tones(W, c < -0.3 ? 0 : 2));
  b.r(14, -1 + UP, 3, 6, STONE[2]).r(14, -1 + UP, 1, 6, STONE[4]).r(16, 0 + UP, 1, 5, STONE[1]).r(14, -4 + UP, 3, 3, STONE[3]).dot(14, -4 + UP, STONE[4]).dot(16, -2 + UP, STONE[1]);
  for (const [x, y0, y1] of SPILLS) {
    if (!snow) { b.r(x, y0 + UP, 1, y1 - y0, W[3]); b.dots([[x - 1, y1 + UP], [x + 1, y1 + UP], [x, y1 + UP]], '#d8eef8'); }
    else for (let k = 0; k < 6 + (x % 3); k++) b.dot(x, y0 + k + UP, k < 3 ? '#e6f2f8' : '#a9c9dc').dot(x + 1, y0 + Math.min(k, 3) + UP, '#cfe3ee');   // icicles
  }
  if (snow) {   // snow along the back of the rim, in the upper bowl and on the finial
    for (let x = 2; x < 30; x++) { const a = (x - 15.5) / 14.6, top = Math.round(16.5 - 9 * Math.sqrt(1 - a * a)); if (x < 12 || x > 19) b.r(x, top + UP, 1, Math.abs(a) > 0.8 ? 1 : 2, '#f4f8fa'); }
    b.r(10, 2 + UP, 4, 2, '#f4f8fa').r(17, 2 + UP, 4, 2, '#f4f8fa').r(14, -5 + UP, 3, 2, '#f4f8fa');
  }
  return b.outline(0.5);
}
export function drawFountain(g, X, Y, snow) { (made[snow ? 1 : 0] ||= build(snow)).paint(g, X, Y - UP); }
