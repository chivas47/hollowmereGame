// 340: the pieces a festival stands in the village square (data/festivalSet.js), drawn with the brush (render/brush.js),
// once dry and once under snow. Each is as wide as its tiles plus 4 px either side, its foot on the bottom of its tiles.
// lights: where a flame or a lantern shines, in px of the picture (systems/festivalSet.js); steam: where it rises from.
import { Brush } from './brush.js';
import { T } from '../core/constants.js';

const WOOD = ['#5c3a20', '#8a5a32', '#b0804a'], HI = '#d0a468', IRON = ['#26282f', '#3c404a', '#5c6270', '#868d9c'], GOLD = ['#a87628', '#d8a840', '#f0cc6a', '#fbe6a0'];
const CREAM = ['#c8b48a', '#e8dab4', '#f8f0d8'], RED = ['#7e2c28', '#b8443a', '#de6a56'], TEAL = ['#27424f', '#3f6478', '#5f8a9e'], GREEN = ['#2f5a28', '#4c8038', '#74a84c', '#9cc868'];
const PINK = ['#a84a68', '#d8708a', '#f0a0b0'], PLUM = ['#4e2c5c', '#74458a', '#a47cbc'], GOURD = ['#8e4212', '#c0621c', '#e8862a', '#f8ae50'], ICE = ['#6a9cc0', '#9cc8e0', '#cce8f4', '#f4fcff'], FIRE = ['#d8502a', '#f0902a', '#ffd873', '#fff4c4'];
const BLOOMS = [PINK[2], '#f8f0d8', '#f0cc6a', '#b48cd0', '#e2707a'];

const cloth = (b, x, y, w, h, k, trim = CREAM[2]) => { b.r(x, y, w, h, k[1]).r(x, y, w, 1, k[2]).r(x, y + h - 1, w, 1, trim); for (let i = x + 4; i < x + w - 1; i += 6) b.r(i, y + 2, 1, h - 3, k[0]).r(i - 2, y + 2, 1, h - 3, k[2]); };
// A laid table: its top seen from above, a cloth hanging over the front.
const laid = (b, w, y, k, trim) => { b.r(5, y + 9, 2, 48 - y - 9, WOOD[0]).r(w - 7, y + 9, 2, 48 - y - 9, WOOD[0]).r(4, y, w - 8, 6, k[2]).r(4, y, w - 8, 1, trim || CREAM[2]); cloth(b, 4, y + 6, w - 8, 9, k, trim); };
function gourd(b, x, y, R, face) {
  b.ball(x, y, R, R * 0.8, GOURD);
  for (const a of [-0.45, 0.45]) b.line(Math.round(x + a * R), Math.round(y - R * 0.6), Math.round(x + a * R), Math.round(y + R * 0.6), GOURD[1]);
  b.r(Math.round(x), Math.round(y - R * 0.8) - 2, 2, 3, GREEN[1]);
  if (face) b.dots([[x - 3, y - 1], [x - 2, y - 2], [x - 2, y - 1], [x + 2, y - 1], [x + 2, y - 2], [x + 3, y - 1]], FIRE[2]).r(x - 3, y + 2, 7, 1, FIRE[2]).dots([[x - 2, y + 3], [x, y + 3], [x + 2, y + 3]], FIRE[1]);
}
function egg(b, x, y, R, k, band) {
  b.ball(x, y, R, R * 1.25, k);
  for (let i = -R; i <= R; i++) for (const at of [-R * 0.3, R * 0.35]) { const Y = Math.round(y + at + (i & 1)), X = Math.round(x + i); if (b.at(X, Y) && (i / R) ** 2 + (at / R / 1.25) ** 2 < 0.8) b.dot(X, Y, band); }
}
const pot = (b, x, y, c) => { b.r(x, y, 5, 4, '#a8562c').r(x, y, 5, 1, '#cc7a48').r(x + 4, y + 1, 1, 3, '#7c3a1c').leaves([[x + 2, y - 2, 3.4]], GREEN, x + y); for (const [i, j] of [[0, -3], [3, -4], [2, -1]]) b.bloom(x + i, y + j, c, GOLD[3]); };
function candle(b, x, y) { b.r(x, y, 2, 4, CREAM[2]).dot(x + 1, y + 3, CREAM[1]).dot(x, y - 1, FIRE[1]).dot(x, y - 2, FIRE[2]); }
const plate = (b, x, y, k) => b.r(x, y, 6, 2, CREAM[2]).r(x + 1, y - 1, 4, 2, k[1]).r(x + 1, y - 1, 3, 1, k[2]);
function wheel(b, x, y, R) { b.ball(x, y, R, R, [WOOD[0], WOOD[1], WOOD[2]]).ball(x, y, R - 1.8, R - 1.8, ['#2a2018']); for (const [a, c] of [[R - 1, 0], [0, R - 1], [R - 2, R - 2], [R - 2, 2 - R]]) b.line(x - a, y - c, x + a, y + c, WOOD[1]); b.r(x - 1, y - 1, 2, 2, HI); }
function fish(b, x, y, k) { b.ball(x, y, 1.8, 4.2, k).r(x - 2, y + 4, 5, 1, k[0]).dots([[x - 2, y + 5], [x + 2, y + 5]], k[0]).dot(x - 1, y - 3, '#1c1c24'); }   // hung by the mouth
const rosette = (b, x, y, k) => b.r(x - 2, y - 1, 5, 3, k[1]).r(x - 1, y - 2, 3, 5, k[1]).r(x - 1, y - 2, 2, 1, k[2]).r(x - 2, y - 1, 1, 2, k[2]).r(x - 1, y - 1, 3, 3, CREAM[2]).dot(x, y, k[0]).r(x - 1, y + 3, 3, 2, k[0]).dots([[x - 1, y + 5], [x + 1, y + 5]], k[0]);
// A farm's display: stepped shelves under a cloth, its best set out in threes.
function display(b, k) {
  b.box(6, 14, 44, 34, WOOD).r(8, 16, 40, 10, WOOD[0]);
  cloth(b, 5, 25, 46, 5, k, GOLD[2]); cloth(b, 5, 38, 46, 9, k, GOLD[2]);
  b.r(5, 10, 46, 6, k[1]).r(5, 10, 46, 1, k[2]).r(5, 15, 46, 1, GOLD[1]);
  for (let x = 6; x < 48; x += 6) b.r(x, 16, 4, 2, x % 12 ? k[1] : CREAM[2]);
  for (let i = 0; i < 4; i++) b.r(10 + i * 10, 20, 4, 5, ['#d8a840', '#a8324a', '#8ab04c', '#d87830'][i]).r(10 + i * 10, 19, 4, 1, CREAM[1]).dot(10 + i * 10, 21, CREAM[2]);
  gourd(b, 13, 35, 4.6); b.leaves([[24, 34, 4.4]], ['#5a8a3c', '#86b45a', '#b0d47c', '#d4eca0'], 5); gourd(b, 43, 35, 4.2);
  for (const x of [31, 34, 37]) b.line(x, 37, x + 1, 32, '#e8c04c').line(x - 1, 37, x - 1, 34, GREEN[2]);
}

const PICTURES = {
  // on the table's place, two tiles wide
  cauldron: { w: 2, tall: 38, lights: [[20, 34, 'fire']], steam: [20, 9], draw(b) {
    for (const [x, y] of [[9, 35], [16, 36], [23, 35]]) b.r(x, y, 9, 2, WOOD[1]).r(x, y, 9, 1, WOOD[2]);
    for (const [x, h] of [[11, 4], [14, 6], [18, 5], [22, 7], [26, 4]]) b.r(x, 36 - h, 3, h, FIRE[1]).r(x + 1, 37 - h, 1, h - 1, FIRE[2]).dot(x + 1, 35 - h, FIRE[0]);
    b.r(9, 29, 2, 7, IRON[0]).r(30, 29, 2, 7, IRON[0]);
    b.ball(20.5, 20, 15, 12, IRON); b.r(10, 26, 21, 2, IRON[0]);
    b.ball(20.5, 11, 15.5, 4.4, [IRON[1], IRON[2], IRON[3]]).ball(20.5, 11, 13, 3, ['#a8481c', '#c8682a', '#e08a3a']);
    b.dots([[13, 11], [18, 12], [25, 10], [28, 12]], GREEN[3]).dots([[16, 10], [22, 12], [23, 12], [27, 11]], CREAM[2]).dots([[19, 10], [14, 12]], GOLD[2]);
    b.r(4, 15, 2, 6, IRON[2]).r(35, 15, 2, 6, IRON[0]).line(26, 11, 34, 1, WOOD[2]).line(27, 11, 35, 1, WOOD[1]);
  } },
  flowersteps: { w: 2, tall: 38, draw(b) {
    for (const [y, x, w] of [[14, 9, 22], [23, 6, 28], [32, 4, 32]]) b.box(x, y, w, 5, WOOD);
    ['#e2707a', '#f8f0d8', '#b48cd0'].forEach((c, i) => pot(b, 10 + i * 7, 10, c)); ['#f0cc6a', '#e2707a', '#f0a0b0', '#f8f0d8'].forEach((c, i) => pot(b, 7 + i * 7, 19, c)); ['#b48cd0', '#f0a0b0', '#f0cc6a', '#e2707a', '#f8f0d8'].forEach((c, i) => pot(b, 5 + i * 6, 28, c));
    rosette(b, 20, 34, RED);
  } },
  eggbasket: { w: 2, tall: 34, draw(b) {
    for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24, x = Math.round(20 - 14 * Math.cos(a)), y = Math.round(18 - 16 * Math.sin(a)); b.r(x, y, 2, 2, i % 3 ? WOOD[2] : PINK[1]); }
    [[10, 16, PINK], [16, 13, TEAL], [23, 13, [GOLD[0], GOLD[1], GOLD[2]]], [30, 16, PLUM], [20, 17, GREEN], [14, 19, [CREAM[0], CREAM[1], CREAM[2]]], [27, 19, RED]].forEach(([x, y, k], i) => egg(b, x, y, 3.6, k, i % 2 ? CREAM[2] : GOLD[3]));
    for (let y = 20; y < 34; y++) { const a = Math.floor((y - 20) / 4); for (let x = 5 + a; x < 36 - a; x++) b.dot(x, y, [WOOD[2], HI, WOOD[1], WOOD[2]][((x >> 1) + (y >> 1)) % 4]); }
    b.r(4, 20, 33, 2, HI).r(4, 22, 33, 1, WOOD[0]).r(17, 21, 7, 4, PINK[1]).r(14, 22, 4, 3, PINK[2]).r(23, 22, 4, 3, PINK[2]).r(19, 25, 3, 5, PINK[0]);
  } },
  cakes: { w: 2, tall: 34, draw(b) {
    b.r(4, 17, 32, 5, CREAM[2]); cloth(b, 4, 22, 32, 11, PINK);
    for (const [y, x, w] of [[14, 8, 14], [9, 10, 10], [4, 12, 6]]) b.r(x, y, w, 5, CREAM[2]).r(x, y, w, 1, '#ffffff').r(x, y + 4, w, 1, PINK[2]).r(x + w - 1, y + 1, 1, 3, CREAM[1]);
    b.bloom(14, 2, PINK[1]).bloom(10, 8, RED[2]).bloom(18, 8, PLUM[2]).bloom(8, 13, GOLD[2]).bloom(20, 13, PINK[1]);
    b.ball(30, 15, 4, 3, ['#7a94a8', '#a8c0d0', '#dceaf0']).r(27, 13, 7, 1, RED[2]).r(29, 18, 3, 2, '#7a94a8');
  } },
  fishrack: { w: 2, tall: 40, draw(b) {
    b.r(4, 6, 3, 34, WOOD[1]).r(4, 6, 1, 34, WOOD[2]).r(33, 6, 3, 34, WOOD[0]).r(2, 7, 36, 3, WOOD[1]).r(2, 7, 36, 1, HI);
    [['#4f7a94', '#7faec4', '#c4e0ea'], ['#a8603a', '#d8905a', '#f4c890'], ['#4c7a50', '#80ac74', '#c4dca8'], ['#8a5070', '#c08098', '#ecc0cc']].forEach((k, i) => { b.r(11 + i * 6, 10, 1, 3 + (i % 2) * 2, CREAM[1]); fish(b, 11 + i * 6, 17 + (i % 2) * 2, k); });
    b.box(5, 28, 30, 11, WOOD).r(7, 30, 26, 1, WOOD[0]).r(6, 27, 28, 2, ICE[2]).dots([[9, 26], [16, 26], [25, 26]], ICE[3]); rosette(b, 20, 32, TEAL);
  } },
  grange: { w: 2, tall: 40, draw(b) {
    b.box(5, 13, 30, 27, WOOD).r(7, 15, 26, 10, WOOD[0]); cloth(b, 4, 24, 32, 5, GREEN, GOLD[2]); cloth(b, 4, 35, 32, 5, GREEN, GOLD[2]);
    for (let i = 0; i < 3; i++) b.box(7 + i * 9, 17, 8, 7, [WOOD[0], WOOD[1], HI]);
    b.dots([[9, 18], [11, 18], [13, 18], [10, 20], [12, 20]], RED[2]).dots([[18, 18], [20, 18], [22, 18], [19, 20], [21, 20]], GOLD[2]).dots([[27, 18], [29, 18], [31, 18], [28, 20], [30, 20]], GREEN[3]);
    gourd(b, 11, 32, 3.8); b.ball(20, 32, 3.4, 3, GREEN).ball(29, 32, 3.4, 3, PLUM);
    b.box(6, 4, 28, 9, [WOOD[0], CREAM[1], CREAM[2]]); rosette(b, 11, 7, RED); rosette(b, 19, 7, TEAL); rosette(b, 27, 7, [GOLD[0], GOLD[1], GOLD[2]]);
  } },
  scales: { w: 2, tall: 42, draw(b) {
    b.box(7, 38, 26, 4, WOOD).r(18, 6, 4, 32, IRON[2]).r(18, 6, 1, 32, IRON[3]).r(21, 6, 1, 32, IRON[1]).ball(20, 5, 2.6, 2.6, GOLD);
    b.line(5, 14, 35, 9, GOLD[1]).line(5, 15, 35, 10, GOLD[0]);
    for (const [x, y, d] of [[7, 14, 15], [33, 9, 13]]) { b.line(x, y, x - 5, y + d, CREAM[0]).line(x, y, x + 5, y + d, CREAM[0]); b.r(x - 6, y + d, 13, 2, GOLD[1]).r(x - 6, y + d, 13, 1, GOLD[3]).r(x - 4, y + d + 2, 9, 1, GOLD[0]); }
    gourd(b, 7, 25, 5); b.r(29, 18, 4, 4, IRON[1]).r(33, 18, 4, 4, IRON[2]).r(31, 15, 4, 3, IRON[2]).dots([[30, 18], [34, 18], [32, 15]], IRON[3]);
  } },
  gourds: { w: 2, tall: 36, lights: [[11, 26, 'lantern'], [29, 27, 'lantern'], [20, 14, 'lantern']], draw(b) {
    b.box(4, 31, 32, 5, WOOD); cloth(b, 6, 19, 28, 12, PLUM, GOLD[1]);
    gourd(b, 11, 25, 7, true); gourd(b, 29, 26, 6, true); gourd(b, 20, 13, 7.5, true);
    candle(b, 4, 27); candle(b, 35, 27); b.leaves([[20, 30, 3]], ['#7a3a1a', '#a8582a', '#d68b3a'], 3);
  } },
  froststall: { w: 2, tall: 46, lights: [[8, 20, 'lantern'], [32, 20, 'lantern']], draw(b) {
    b.r(6, 14, 28, 18, '#2c3a4c').r(7, 24, 26, 1, WOOD[1]).r(5, 12, 2, 34, WOOD[1]).r(33, 12, 2, 34, WOOD[0]);
    for (const x of [13, 18, 23]) b.r(x, 19, 4, 5, ICE[1]).r(x + 1, 20, 2, 3, FIRE[3]).r(x, 18, 4, 1, IRON[2]).dot(x + 1, 17, IRON[2]);
    b.r(4, 31, 32, 3, WOOD[1]).r(4, 31, 32, 1, HI); cloth(b, 5, 34, 30, 11, TEAL, ICE[2]);
    b.r(10, 26, 7, 5, '#a8562c').r(10, 26, 7, 1, '#e0a050').r(17, 27, 1, 3, '#a8562c'); for (const x of [21, 26]) b.r(x, 28, 4, 3, CREAM[1]).r(x, 28, 4, 1, '#b0642a');
    for (let x = 2; x < 38; x++) { const k = Math.floor((x - 2) / 6) % 2 ? ['#a8b8c8', '#dce8f0', '#ffffff'] : TEAL, a = Math.max(0, 5 - x, x - 34); b.r(x, 3 + a, 1, 10 - a, k[1]).r(x, 3 + a, 1, 1, k[2]).r(x, 12, 1, 1, k[0]).r(x, 13, 1, [1, 2, 3, 3, 2, 1][(x - 2) % 6], k[1]); }
    for (const x of [7, 31]) b.r(x, 17, 3, 1, IRON[1]).r(x, 18, 3, 4, FIRE[2]).dot(x + 1, 19, FIRE[3]).r(x, 22, 3, 1, IRON[1]);
  } },
  gifts: { w: 2, tall: 36, lights: [[6, 13, 'lantern'], [34, 13, 'lantern']], draw(b) {
    b.r(4, 18, 32, 5, CREAM[2]); cloth(b, 4, 23, 32, 12, RED, GOLD[2]);
    for (const [x, y, w, h, k, c] of [[8, 11, 10, 9, GREEN, GOLD[2]], [20, 12, 11, 8, TEAL, CREAM[2]], [13, 4, 9, 7, RED, GOLD[2]], [23, 7, 6, 5, PLUM, PINK[2]]]) b.r(x, y, w, h, k[1]).r(x, y, w, 2, k[2]).r(x + w - 1, y, 1, h, k[0]).r(x + (w >> 1) - 1, y, 2, h, c).r(x + (w >> 1) - 3, y - 2, 2, 2, c).r(x + (w >> 1) + 1, y - 2, 2, 2, c);
    candle(b, 5, 15); candle(b, 33, 15);
  } },
  // on the green, three tiles wide
  flowercart: { w: 3, tall: 34, draw(b) {
    b.r(9, 18, 36, 9, WOOD[1]).r(9, 18, 36, 1, HI).r(9, 26, 36, 1, WOOD[0]); for (let x = 14; x < 44; x += 6) b.r(x, 19, 1, 7, WOOD[0]);
    b.line(45, 22, 53, 30, WOOD[1]).line(45, 23, 53, 31, WOOD[0]); b.leaves([[14, 14, 6], [22, 12, 7], [31, 12, 7], [40, 14, 6]], GREEN, 9);
    for (let i = 0; i < 22; i++) b.bloom(9 + (i * 13) % 34, 7 + (i * 7) % 10, BLOOMS[i % 5], GOLD[3]);
    wheel(b, 17, 28, 5.6); wheel(b, 37, 28, 5.6);
  } },
  flowerarch: { w: 3, tall: 48, draw(b) {
    b.r(8, 18, 3, 30, WOOD[1]).r(8, 18, 1, 30, WOOD[2]).r(45, 18, 3, 30, WOOD[0]);
    const at = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; at.push([28 - 18.5 * Math.cos(a), 20 - 15 * Math.sin(a), 4.4]); }
    b.leaves([...at, [9, 27, 3.6], [47, 27, 3.6], [9, 34, 3], [47, 33, 3], [9, 44, 4.4], [47, 44, 4.4]], GREEN, 4);
    at.forEach(([x, y], i) => b.bloom(Math.round(x) - 2, Math.round(y) - 1, BLOOMS[i % 5]).bloom(Math.round(x) + 1, Math.round(y) + 1, BLOOMS[(i + 2) % 5]));
    for (const [x, y, i] of [[8, 27, 1], [46, 29, 0], [9, 43, 3], [46, 43, 2]]) b.bloom(x, y, BLOOMS[i]);
    b.r(24, 6, 8, 3, PINK[1]).r(26, 9, 1, 6, PINK[0]).r(30, 9, 1, 6, PINK[0]).r(27, 6, 2, 3, PINK[2]);
  } },
  greategg: { w: 3, tall: 44, draw(b) {
    b.box(10, 38, 36, 6, WOOD); b.leaves([[16, 37, 4], [23, 38, 4], [33, 38, 4], [40, 37, 4]], GREEN, 6);
    b.ball(28, 20, 14, 18.5, ['#4a86a0', '#6cb0c4', '#98d0dc', '#c8ecf0']);
    for (let x = 14; x < 43; x++) for (const [y, k, z] of [[12, PINK[1], 1], [20, CREAM[2], 0], [28, GOLD[2], 1]]) { const w = z ? Math.abs((x % 8) - 4) - 2 : 0; if (((x - 28) / 13.6) ** 2 + ((y - 20) / 18) ** 2 < 0.96) b.r(x, y + w, 1, z ? 2 : 3, k); }
    for (let x = 18; x < 40; x += 5) b.r(x, 20, 2, 2, RED[2]);
    b.bloom(15, 36, PINK[2]).bloom(38, 36, GOLD[2]).bloom(24, 37, CREAM[2]);
  } },
  eggstand: { w: 3, tall: 34, draw(b) {
    b.r(6, 30, 4, 4, WOOD[0]).r(46, 30, 4, 4, WOOD[0]); for (const y of [15, 25]) b.box(5, y, 46, 6, WOOD);
    [PINK, TEAL, [GOLD[0], GOLD[1], GOLD[2]], PLUM, GREEN].forEach((k, i) => egg(b, 11 + i * 9, 10, 3.6, k, i % 2 ? GOLD[3] : CREAM[2])); [GREEN, RED, [CREAM[0], CREAM[1], CREAM[2]], TEAL, PINK].forEach((k, i) => egg(b, 9 + i * 9, 21, 3, k, i % 2 ? CREAM[2] : GOLD[3]));
  } },
  longtable: { w: 3, tall: 26, draw(b) {
    b.r(6, 18, 3, 8, WOOD[0]).r(47, 18, 3, 8, WOOD[0]).box(4, 7, 48, 9, [WOOD[1], WOOD[2], HI]).r(4, 16, 48, 3, WOOD[1]).r(4, 18, 48, 1, WOOD[0]).r(22, 7, 12, 12, CREAM[2]).r(24, 7, 1, 12, RED[2]).r(31, 7, 1, 12, RED[2]);
    plate(b, 7, 11, ['', '#c8682a', '#e89a50']); plate(b, 15, 10, ['', GREEN[2], GREEN[3]]); plate(b, 37, 11, ['', RED[1], RED[2]]); plate(b, 45, 10, ['', GOLD[1], GOLD[2]]);
    b.r(26, 5, 4, 7, '#7faec4').r(26, 5, 1, 7, '#c4e0ea').bloom(25, 3, PINK[1]).bloom(28, 2, GOLD[2]);
  } },
  candletable: { w: 3, tall: 28, lights: [[11, 5, 'window'], [28, 3, 'window'], [45, 5, 'window']], draw(b) {
    b.r(6, 20, 3, 8, WOOD[0]).r(47, 20, 3, 8, WOOD[0]).r(4, 9, 48, 8, CREAM[2]).r(4, 9, 48, 1, '#ffffff'); cloth(b, 4, 17, 48, 7, RED, GOLD[2]);
    b.leaves([[24, 13, 3], [28, 12, 3.4], [32, 13, 3]], GREEN, 8).dots([[24, 12], [29, 14], [33, 12]], RED[2]);
    plate(b, 14, 13, ['', '#a8562c', '#d88a4a']); plate(b, 37, 13, ['', GOLD[1], GOLD[2]]); candle(b, 10, 8); candle(b, 28, 6); candle(b, 44, 8);
  } },
  fishtubs: { w: 3, tall: 24, draw(b) {
    [[5, '#4f7a94', '#a8d0e0'], [21, '#a8603a', '#f0b070'], [37, '#4c7a50', '#a8cc90']].forEach(([x, d, l]) => { b.r(x, 11, 14, 12, WOOD[1]).r(x, 11, 14, 1, HI).r(x + 13, 12, 1, 11, WOOD[0]).r(x, 15, 14, 1, IRON[2]).r(x, 20, 14, 1, IRON[2]).ball(x + 6.5, 11, 6.4, 2.6, ICE); for (const [a, c] of [[2, 5], [6, 3], [9, 5]]) b.r(x + a, c + 2, 3, 6, d).r(x + a, c + 3, 1, 5, l).dot(x + a + 1, c + 1, d).r(x + a, c, 3, 1, d).dots([[x + a - 1, c - 1], [x + a + 3, c - 1]], d); });
  } },
  rowboat: { w: 3, tall: 24, draw(b) {
    for (let x = 3; x < 53; x++) { const a = Math.abs(x - 28) / 25, top = Math.round(11 - 6 * a * a * a), foot = Math.round(23 - 8 * a ** 4); b.r(x, top, 1, foot - top, TEAL[1]).r(x, top, 1, 2, CREAM[2]).r(x, foot - 2, 1, 2, TEAL[0]); }
    b.r(5, 15, 46, 1, TEAL[2]); b.line(14, 11, 44, 2, WOOD[2]).line(14, 12, 44, 3, WOOD[1]).r(43, 0, 6, 4, HI); for (let i = 0; i < 9; i++) b.dot(20 + i * 2, 9 + (i % 2), CREAM[1]).dot(21 + i * 2, 11 + (i % 2), CREAM[0]); b.ball(22, 9, 2, 2, RED).ball(33, 9, 2, 2, GOLD);
  } },
  grangegold: { w: 3, tall: 48, draw(b) { display(b, [GOLD[0], GOLD[1], GOLD[2]]); rosette(b, 28, 7, TEAL); } },
  grangered: { w: 3, tall: 48, draw(b) { display(b, RED); rosette(b, 28, 7, [GOLD[0], GOLD[1], GOLD[2]]); } },
  harvestcart: { w: 3, tall: 36, draw(b) {
    gourd(b, 16, 15, 6); gourd(b, 38, 15, 6.5); b.ball(27, 13, 6, 5, ['#4c7030', '#6c9440', '#98bc5c']); gourd(b, 27, 7, 5); for (const x of [8, 45]) b.line(x, 20, x + 1, 7, GOLD[1]).line(x + 1, 20, x + 3, 8, GOLD[2]);
    b.r(6, 19, 42, 9, WOOD[1]).r(6, 19, 42, 1, HI).r(6, 23, 42, 1, WOOD[0]).r(6, 27, 42, 1, WOOD[0]).line(48, 23, 54, 32, WOOD[1]); wheel(b, 16, 29, 6); wheel(b, 38, 29, 6);
  } },
  pumpkins: { w: 3, tall: 26, draw(b) {
    b.box(18, 11, 20, 14, [GOLD[0], GOLD[1], GOLD[2]]); for (let i = 0; i < 12; i++) b.r(19 + (i * 7) % 17, 13 + i % 11, 3, 1, i % 2 ? GOLD[2] : GOLD[0]); b.r(23, 11, 1, 14, RED[1]).r(32, 11, 1, 14, RED[1]);
    gourd(b, 27, 7, 5.4); gourd(b, 11, 19, 7); gourd(b, 44, 18, 7.6); gourd(b, 22, 22, 4); gourd(b, 35, 22, 3.6);
  } },
  ghostarch: { w: 3, tall: 48, lights: [[12, 38, 'lantern'], [44, 38, 'lantern'], [28, 13, 'lantern']], draw(b) {
    for (const x of [10, 43]) b.r(x, 8, 3, 40, '#4a3a34').r(x, 8, 1, 40, '#6e5a4e'); b.line(10, 8, 28, 3, '#6e5a4e').line(45, 8, 28, 3, '#4a3a34').line(10, 9, 28, 4, '#4a3a34').line(45, 9, 28, 4, '#33261f');
    for (const [x, y, a, c] of [[10, 14, 4, 9], [46, 13, 51, 8], [18, 5, 16, 1], [38, 5, 41, 1]]) b.line(x, y, a, c, '#5a4a40');
    b.r(28, 4, 1, 5, IRON[2]).r(26, 9, 5, 1, IRON[1]).r(26, 10, 5, 6, FIRE[2]).r(27, 11, 3, 4, FIRE[3]).r(26, 16, 5, 1, IRON[1]);
    for (const [x, y] of [[18, 10], [38, 10]]) b.r(x, 5, 1, y - 5, CREAM[0]).ball(x, y + 3, 3.4, 4, ['#a8b4c4', '#d4dce8', '#f8fcff']).r(x - 3, y + 4, 7, 5, '#d4dce8').dots([[x - 3, y + 9], [x - 1, y + 9], [x + 1, y + 9], [x + 3, y + 9]], '#a8b4c4').dots([[x - 1, y + 3], [x + 1, y + 3]], '#26282f');
    gourd(b, 11, 40, 7, true); gourd(b, 45, 40, 7, true);
  } },
  icedeer: { w: 3, tall: 46, draw(b) {
    b.box(8, 38, 40, 8, [ICE[0], ICE[1], ICE[2]]).r(10, 40, 12, 1, ICE[3]);
    for (const [x, w] of [[17, 3], [23, 2], [33, 2], [37, 3]]) b.r(x, 27, w, 11, ICE[1]).r(x, 27, 1, 11, ICE[3]);
    b.ball(28, 24, 12, 6, ICE).ball(16.5, 22, 2, 2, ICE).line(37, 22, 41, 12, ICE[1]).line(38, 22, 42, 12, ICE[2]).line(36, 21, 40, 12, ICE[3]).line(39, 22, 43, 13, ICE[1]).ball(43, 11, 4, 2.8, ICE).dot(44, 10, '#3f6478');
    for (const s of [-1, 1]) b.line(41 + s, 8, 41 + s * 5, 1, ICE[2]).line(41 + s * 3, 5, 41 + s * 6, 4, ICE[1]);
    b.dots([[14, 16], [22, 13], [48, 20], [31, 12]], '#ffffff');
  } },
  firtree: { w: 3, tall: 60, lights: [[28, 6, 'lantern'], [20, 34, 'lantern'], [36, 42, 'lantern']], draw(b) {
    b.box(21, 52, 14, 8, [RED[0], RED[1], RED[2]]).r(26, 48, 4, 5, WOOD[1]);
    for (const [y, w] of [[48, 19], [38, 16], [29, 12], [20, 9]]) for (let i = 0; i < 14; i++) { const h = Math.round(w * (1 - i / 14)); b.r(28 - h, y - i, h * 2, 1, i < 2 ? '#1f4a34' : i % 3 ? '#2c6444' : '#3c7c54').r(28 - h, y - i, Math.max(1, h >> 1), 1, i < 2 ? '#2c6444' : '#4c9064'); }
    [[20, 33], [35, 41], [15, 46], [28, 38], [33, 27], [24, 23], [40, 46], [25, 47], [30, 17]].forEach(([x, y], i) => b.r(x, y, 3, 3, [RED[2], GOLD[2], ICE[2]][i % 3]).dot(x, y, '#ffffff'));
    for (let x = -12; x <= 12; x++) b.dot(28 + x, 33 + Math.round(2.4 * Math.cos(x / 7)), GOLD[2]);
    b.r(27, 2, 3, 9, GOLD[2]).r(24, 5, 9, 3, GOLD[2]).r(27, 5, 3, 3, GOLD[3]);
  } },
};
// 457: the eggs of the hunt, painted as the ones on the stand are: one in the grass, its foot on the bottom of its tile, and
// a glint now and then, so the eye finds it.
const HUNTED = [[PINK, CREAM[2]], [TEAL, GOLD[3]], [[GOLD[0], GOLD[1], GOLD[2]], RED[1]], [PLUM, GOLD[2]], [RED, CREAM[2]]];
export const HUNT_EGGS = HUNTED.length;
function huntEgg(i) { const b = new Brush(14, 15); egg(b, 7, 7.4, 4.4, ...HUNTED[i]); b.r(5, 3, 2, 2, '#ffffff'); return b.outline(); }
export function drawHuntEgg(c, i, x, y, t) {
  c.fillStyle = 'rgba(20,16,12,.28)'; c.fillRect(x + 3, y + 14, 10, 1); c.fillRect(x + 4, y + 15, 8, 1);
  c.drawImage(keep(`hunt${i}`, () => huntEgg(i)), x + 1, y + 1);
  const p = (t * 0.6) % 1;
  if (p < 0.22) { const n = p < 0.07 || p > 0.15 ? 1 : 2; c.fillStyle = '#fffaf0'; c.fillRect(x + 11 - n, y + 4, n * 2 + 1, 1); c.fillRect(x + 11, y + 4 - n, 1, n * 2 + 1); }
}

// The fountain's ribbon pole: carved, garlanded, twice as tall as a dancer.
const POLE = { w: 14, tall: 58 };

const kept = new Map();
const keep = (k, make) => { if (!kept.has(k)) { const b = make(), cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h }); b.paint(cv.getContext('2d'), 0, 0); kept.set(k, cv); } return kept.get(k); };

export const PIECES = Object.keys(PICTURES);
export const pieceOf = (art) => ({ w: PICTURES[art].w, tall: PICTURES[art].tall, lights: PICTURES[art].lights || [], steam: PICTURES[art].steam || null });
export function setBrush(art, winter = false) {
  const d = PICTURES[art], b = new Brush(d.w * T + 8, d.tall);
  d.draw(b);
  if (winter && art !== 'candletable' && art !== 'gifts') b.snow(2);   // laid tables are kept swept
  return b.outline();
}
// Draws one whose first tile's top left is (x, y).
export const drawPiece = (c, art, x, y, winter) => c.drawImage(keep(`${art}-${winter ? 1 : 0}`, () => setBrush(art, winter)), x - 4, y + T - PICTURES[art].tall);

// Steam off the pot: puffs that rise, widen and thin out.
export function drawSteam(c, x, y, t) {
  c.save();
  for (let i = 0; i < 5; i++) { const p = (t * 0.35 + i / 5) % 1, w = 3 + Math.round(p * 5); c.globalAlpha = 0.42 * (1 - p); c.fillStyle = '#f4efe4'; c.fillRect(Math.round(x + Math.sin(p * 5 + i * 2) * 4 - w / 2 + (i - 2) * 2), Math.round(y - p * 24), w, Math.max(2, w - 2)); }
  c.restore();
}

export function drawPole(c, x, foot, t, colors) {
  const top = foot - POLE.tall, hues = [...colors, ...colors];
  const ribbon = (i) => {
    const a = (i / hues.length) * Math.PI * 2 + Math.sin(t * 0.8) * 0.15, reach = Math.cos(a) * 27, drop = 38 + Math.sin(a) * 7;
    for (let n = 0; n <= 30; n++) { const p = n / 30, X = Math.round(x + reach * p + Math.sin(p * 6 + t * 2.4 + i) * 1.6 * p), Y = Math.round(top + 6 + drop * (0.35 * p + 0.65 * p * p)); c.fillStyle = hues[i]; c.fillRect(X, Y, 2, 2); }
  };
  hues.forEach((_, i) => { if (Math.sin((i / hues.length) * Math.PI * 2) < 0) ribbon(i); });
  c.drawImage(keep('pole', () => {
    const b = new Brush(POLE.w, POLE.tall); b.r(5, 6, 4, 52, CREAM[2]).r(8, 6, 1, 52, CREAM[0]); for (let y = 8; y < 58; y += 6) b.line(5, y + 3, 8, y, PINK[1]);
    b.leaves([[7, 6, 5]], GREEN, 2).bloom(3, 5, PINK[1]).bloom(8, 7, GOLD[2]).bloom(7, 3, CREAM[2]).ball(7, 1.8, 1.8, 1.8, GOLD); return b.outline();
  }), Math.round(x) - 6, top);
  hues.forEach((_, i) => { if (Math.sin((i / hues.length) * Math.PI * 2) >= 0) ribbon(i); });
}

const lantern = () => { const b = new Brush(9, 13); b.r(4, 0, 1, 2, IRON[1]).r(2, 2, 5, 1, IRON[2]).r(1, 3, 7, 1, IRON[1]).r(2, 4, 5, 6, FIRE[2]).r(3, 5, 3, 4, FIRE[3]).r(1, 10, 7, 1, IRON[1]).r(3, 11, 3, 1, IRON[2]); return b.outline(); };
// Nothing hangs in the air: what stands against a hedge has a post in the ground, and a rope has a pole at either end.
const post = () => {
  const b = new Brush(16, 36);
  b.r(3, 6, 2, 28, WOOD[1]).r(3, 6, 1, 28, WOOD[2]).r(2, 33, 4, 2, WOOD[0]).r(2, 5, 4, 1, WOOD[2]).r(5, 8, 7, 1, IRON[2]).r(11, 9, 1, 2, IRON[2]).line(5, 13, 8, 9, IRON[1]);
  b.r(9, 11, 5, 1, IRON[2]).r(8, 12, 7, 1, IRON[1]).r(9, 13, 5, 6, FIRE[2]).r(10, 14, 3, 4, FIRE[3]).r(8, 19, 7, 1, IRON[1]).r(10, 20, 3, 1, IRON[2]);
  return b.outline();
};
const stand = () => {   // a carved pumpkin on a sawn log
  const b = new Brush(18, 27);
  b.r(4, 15, 10, 11, WOOD[1]).r(4, 15, 2, 11, WOOD[2]).r(12, 15, 2, 11, WOOD[0]).r(7, 17, 1, 8, WOOD[0]).r(10, 16, 1, 7, WOOD[0]).r(4, 14, 10, 2, HI).r(6, 14, 6, 1, WOOD[2]);
  gourd(b, 9, 8, 6.4, true); return b.outline();
};
const pole = () => { const b = new Brush(8, 32); b.r(3, 3, 2, 27, WOOD[1]).r(3, 3, 1, 27, WOOD[2]).r(2, 29, 4, 2, WOOD[0]).ball(3.5, 2, 1.6, 1.6, GOLD).r(2, 7, 4, 2, CREAM[1]); return b.outline(); };
export const LAMP = { x: 4, y: -20 };   // its flame, from the foot of its post
// Hung from (x, y); the others stand with their foot at (x, y).
export const drawLantern = (c, x, y) => c.drawImage(keep('lantern', lantern), Math.round(x) - 4, Math.round(y));
export const drawPost = (c, x, y) => c.drawImage(keep('post', post), Math.round(x) - 7, Math.round(y) - 35);
export const drawStand = (c, x, y) => c.drawImage(keep('stand', stand), Math.round(x) - 9, Math.round(y) - 26);
export const POLE_TOP = 22;   // px from its foot to the rope
export const drawRopePole = (c, x, y) => c.drawImage(keep('ropepole', pole), Math.round(x) - 4, Math.round(y) - 30);
