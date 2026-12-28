// 338: Odile's wagon and Quill's book stall (data/market.js), drawn with the brush (render/brush.js) once for each season.
// Each picture is as wide as its tiles plus 4 px either side, its foot on the bottom row of its tiles.
import { Brush } from './brush.js';
import { T } from '../core/constants.js';

const WOOD = ['#5c3a20', '#8a5a32', '#b0804a'], HI = '#d0a468', PLUM = ['#4e2c5c', '#74458a', '#9566ab', '#b48cc6'], GOLD = ['#a87628', '#d8a840', '#f0cc6a', '#fbe6a0'], CREAM = ['#c8b48a', '#e8dab4', '#f8f0d8'];
const IRON = ['#33363e', '#4e535e', '#7c8290'], RED = ['#7e2c28', '#b8443a', '#de6a56'], TEAL = ['#27424f', '#3f6478', '#5f8a9e'], GREEN = ['#3a6a2c', '#5a9040', '#86b85a'], DARK = '#2c1c2c';

function shade(c) { return '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.72).toString(16).padStart(2, '0')).join(''); }
function wheel(b, x, y, R) {
  b.ball(x, y, R, R, [WOOD[0], WOOD[1], WOOD[1], WOOD[2]]);
  b.ball(x, y, R - 1.8, R - 1.8, ['#241a22', '#2e222a']);
  for (const [a, c] of [[R - 2, 0], [0, R - 2], [R - 3, R - 3], [R - 3, 3 - R]]) b.line(x - a, y - c, x + a, y + c, GOLD[1]);
  b.r(x - 1, y - 1, 3, 3, RED[1]).dot(x - 1, y - 1, RED[2]);
}
function lantern(b, x, y) { b.dot(x + 1, y, IRON[0]).r(x, y + 1, 3, 1, IRON[1]).r(x, y + 2, 3, 3, '#ffd873').dot(x + 1, y + 3, '#fff4c4').r(x, y + 5, 3, 1, IRON[1]); }

const PICTURES = {
  wagon: { w: 3, tall: 48, draw(b) {
    // its box, on two wheels, a shaft resting on the grass
    b.line(48, 38, 54, 45, WOOD[1]).line(48, 39, 53, 45, WOOD[0]);
    b.r(7, 19, 42, 19, PLUM[1]).r(7, 19, 2, 19, PLUM[2]).r(47, 19, 2, 19, PLUM[0]);
    for (let x = 12; x < 47; x += 5) b.r(x, 33, 1, 4, PLUM[0]);
    b.r(6, 37, 44, 2, GOLD[1]).r(6, 37, 44, 1, GOLD[2]).r(8, 39, 40, 2, WOOD[0]);
    b.r(9, 21, 1, 11, GOLD[1]).r(46, 21, 1, 11, GOLD[0]);
    // the hatch and its shelves
    b.r(12, 20, 32, 13, WOOD[0]).r(13, 20, 30, 12, DARK).r(13, 25, 30, 1, WOOD[1]);
    b.r(15, 22, 3, 3, RED[1]).dot(15, 22, RED[2]).r(20, 21, 2, 4, '#5fa8c8').dot(20, 21, '#a8dcec').r(24, 22, 4, 3, CREAM[1]).r(24, 22, 4, 1, CREAM[2]).r(30, 21, 2, 4, GREEN[1]).dot(30, 21, GREEN[2]).r(34, 23, 3, 2, GOLD[1]).dot(34, 23, GOLD[3]).r(39, 22, 2, 3, PLUM[3]);
    // the counter and what lies on it
    b.r(10, 32, 36, 3, WOOD[1]).r(10, 32, 36, 1, HI).r(10, 34, 36, 1, WOOD[0]);
    b.ball(16, 30, 2.6, 2.4, GREEN).r(20, 29, 6, 3, WOOD[2]).r(20, 29, 6, 1, WOOD[0]).dots([[21, 28], [24, 28]], '#e8963a').dots([[22, 28], [25, 28]], RED[1]);
    b.r(29, 28, 3, 4, '#c8683a').r(29, 28, 3, 1, '#e8945a').r(28, 27, 5, 1, '#c8683a').ball(37, 30, 2.6, 2.2, ['#b06018', '#d8842a', '#f0ac50']).dot(37, 27, GREEN[0]).r(41, 29, 3, 3, TEAL[1]).r(41, 29, 3, 1, TEAL[2]);
    // the bowed roof, in gold and cream
    for (let x = 3; x < 53; x++) {
      const a = (x - 27.5) / 25, top = Math.round(3 + 9 * a * a), strip = Math.floor((x - 3) / 5) % 2, k = strip ? CREAM : GOLD;
      b.r(x, top, 1, 17 - top, k[1]).r(x, top, 1, 2, k[2]).r(x, 14, 1, 2, k[0]);
      b.r(x, 17, 1, [1, 2, 3, 2, 1][(x - 3) % 5], k[1]);
    }
    b.r(3, 16, 50, 1, WOOD[1]);
    b.r(38, 0, 3, 7, IRON[1]).r(38, 0, 1, 7, IRON[2]).r(37, 0, 5, 1, IRON[0]);   // the stove pipe
    wheel(b, 15, 40, 6.4); wheel(b, 41, 40, 6.4);
    lantern(b, 4, 20);
    // a net to mend, hung at the back, with its floats
    for (let i = 0; i < 12; i++) b.dot(49 + (i % 2), 21 + i, CREAM[1]).dot(51 - (i % 2), 21 + i, CREAM[0]);
    b.r(49, 33, 2, 2, RED[1]).r(51, 31, 2, 2, GOLD[1]);
  } },
  bookstall: { w: 2, tall: 42, draw(b) {
    const SPINE = [RED[1], TEAL[2], GOLD[1], GREEN[1], PLUM[2], '#c8683a', CREAM[1], TEAL[1]];
    // the back shelf
    b.r(7, 13, 28, 17, WOOD[0]).r(8, 14, 25, 14, '#3a241c');
    for (const [y, s] of [[15, 0], [22, 3]]) {
      for (let x = 8, i = s; x < 32; i++) { const w = i % 3 ? 2 : 3, h = 5 - (i * 7 % 3 === 1 ? 1 : 0), c = SPINE[(i * 5 + s) % 8]; b.r(x, y + 5 - h, w, h, c).r(x + w - 1, y + 5 - h, 1, h, shade(c)); x += w; }
      b.r(8, y + 5, 25, 1, WOOD[2]);
    }
    // posts and the counter, a cloth over its front
    b.r(6, 10, 2, 31, WOOD[1]).r(6, 10, 1, 31, WOOD[2]).r(34, 10, 2, 31, WOOD[0]);
    b.r(5, 29, 32, 3, WOOD[1]).r(5, 29, 32, 1, HI).r(6, 32, 30, 9, TEAL[1]).r(6, 32, 30, 1, TEAL[0]).r(6, 39, 30, 1, GOLD[1]);
    for (const x of [11, 18, 25, 32]) b.r(x, 33, 1, 6, TEAL[0]).r(x - 3, 33, 1, 6, TEAL[2]);
    // an open book and two piles on the counter
    b.r(16, 27, 4, 2, CREAM[2]).r(21, 27, 4, 2, CREAM[2]).r(20, 27, 1, 2, CREAM[0]).r(16, 28, 9, 1, CREAM[1]);
    b.r(9, 27, 6, 2, RED[1]).r(9, 27, 6, 1, RED[2]).r(10, 25, 5, 2, GOLD[1]).r(10, 25, 5, 1, GOLD[2]).r(9, 23, 5, 2, TEAL[1]).r(9, 23, 5, 1, TEAL[2]);
    b.r(28, 27, 6, 2, GREEN[0]).r(28, 27, 6, 1, GREEN[2]).r(28, 25, 5, 2, PLUM[1]).r(28, 25, 5, 1, PLUM[3]);
    // the awning
    for (let x = 3; x < 39; x++) {
      const strip = Math.floor((x - 3) / 5) % 2, k = strip ? CREAM : TEAL, a = Math.max(0, 6 - x, x - 35);
      b.r(x, 3 + a, 1, 9 - a, k[1]).r(x, 3 + a, 1, 1, k[2]).r(x, 10, 1, 2, k[0]).r(x, 12, 1, [1, 2, 3, 2, 1][(x - 3) % 5], k[1]);
    }
    // the paper lantern it is named for
    b.r(20, 12, 1, 2, IRON[0]).ball(20.5, 17, 3.6, 3.6, ['#e08a3a', '#f4b84e', '#ffdc7e', '#fff0b4']).r(19, 13, 4, 1, RED[0]).r(19, 21, 4, 1, RED[0]).r(17, 17, 8, 1, '#e8a040').dot(20, 22, RED[1]);
  } },
};

export const tallOf = (art) => PICTURES[art].tall;
export function visitorBrush(art, season) {
  const d = PICTURES[art], b = new Brush(d.w * T + 8, d.tall);
  d.draw(b);
  if (season === 'Winter') b.snow(2);
  return b.outline();
}
const kept = new Map();   // art, and whether snow lies on it -> its picture
// Draws one whose first tile's top left is (x, y).
export function drawVisitor(c, art, x, y, season) {
  const k = `${art}-${season === 'Winter' ? 1 : 0}`;
  if (!kept.has(k)) { const b = visitorBrush(art, season), cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h }); b.paint(cv.getContext('2d'), 0, 0); kept.set(k, cv); }
  c.drawImage(kept.get(k), x - 4, y + T - PICTURES[art].tall);
}
