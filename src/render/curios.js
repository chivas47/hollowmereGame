// 205: the sights of the town (data/vignettes.js), drawn with the brush (render/brush.js) once for each season and kept
// as a stamp. Each picture is as wide as its tiles plus 4 px either side (so its tile starts at x 4) and as tall as it
// says, its foot on the tile's bottom row. A few move when used: play(art, value) starts that.
import { T } from '../core/constants.js';
import { Brush } from './brush.js';
import { r } from './pixel.js';

const WOOD = ['#5c3a20', '#8a5a32', '#b0804a'], HI = '#d0a468', STONE = ['#5e5e64', '#84848a', '#a8a8ac', '#c8c8ca'], WARM = ['#6e6658', '#968c7a', '#b8ae98', '#d4ccb6'];
const IRON = ['#33363e', '#4e535e', '#7c8290'], PAPER = '#f4ecd8', INK = '#5a5048', RED = ['#7e2c28', '#b8443a', '#de6a56'], BRASS = ['#8a6420', '#c8983a', '#f0cc6a'];
const IVY = { Spring: ['#2f6a2c', '#4a8a3a', '#6aac4c'], Summer: ['#22562a', '#357a34', '#529a40'], Autumn: ['#7e2c22', '#b8442e', '#dc7a3a'], Winter: ['#26483a', '#38604a', '#4e7a5c'] };
const GREEN = { ...IVY, Autumn: ['#5a6a2a', '#7a8a34', '#a4a848'] };

// Courses of cut stone filling a box, each stone lit along its top.
function masonry(b, x, y, w, h, tones, seed = 0) {
  b.r(x, y, w, h, tones[0]);
  for (let j = 0; j * 4 < h; j++) for (let i = -1; i * 7 < w + 7; i++) {
    const sx = x + i * 7 + (j % 2) * 3, a = Math.max(x, sx), e = Math.min(x + w, sx + 6), sy = y + j * 4, eh = Math.min(3, y + h - sy);
    if (e <= a || eh < 1) continue;
    const c = (i * 5 + j * 3 + seed) % 4 ? 1 : 2;
    b.r(a, sy, e - a, eh, tones[c]).r(a, sy, e - a, 1, tones[c + 1]);
  }
}

export const CURIOS = {
  cross: { tall: 40, draw(b, s) {
    b.r(4, 34, 16, 4, STONE[1]).r(4, 34, 16, 1, STONE[3]).r(6, 30, 12, 4, STONE[1]).r(6, 30, 12, 1, STONE[3]).r(8, 27, 8, 3, STONE[1]).r(8, 27, 8, 1, STONE[3]);
    b.r(9, 34, 5, 1, STONE[1]).r(10, 30, 4, 1, STONE[1]);   // worn steps
    b.r(10, 9, 4, 18, STONE[2]).r(10, 9, 1, 18, STONE[3]).r(13, 9, 1, 18, STONE[0]).r(9, 14, 6, 2, STONE[2]).r(9, 14, 6, 1, STONE[3]);
    b.r(6, 5, 12, 4, STONE[2]).r(6, 5, 12, 1, STONE[3]).r(6, 8, 12, 1, STONE[0]).r(10, 1, 4, 5, STONE[2]).r(10, 1, 1, 5, STONE[3]).r(11, 6, 2, 2, BRASS[1]).dot(11, 6, BRASS[2]);
    b.dots([[7, 33], [8, 33], [16, 37], [17, 37], [5, 37]], '#6f8f48');
    if (s === 'Winter') b.r(9, 10, 6, 2, RED[1]).r(9, 10, 6, 1, RED[2]).r(13, 12, 2, 5, RED[1]).r(13, 14, 2, 1, PAPER);
  } },
  tinydoor: { tall: 16, draw(b, s) {
    masonry(b, 5, 3, 14, 11, WARM, 1);
    b.r(9, 5, 6, 9, WARM[0]).r(10, 5, 4, 1, WARM[3]).r(10, 6, 4, 8, '#2e7a6a').r(10, 6, 1, 8, '#4aa48e').r(12, 7, 1, 6, '#1e5a4e').dot(13, 10, BRASS[2]);
    b.r(9, 14, 6, 1, '#b87a4a').dots([[17, 8], [17, 9]], BRASS[1]).dot(17, 7, BRASS[2]);   // a doormat, a lamp
    b.r(6, 12, 2, 2, '#c0643a').dots([[6, 11], [7, 10]], GREEN[s][2]);
  } },
  bone: { tall: 26, draw(b) {
    for (const x of [10, 44]) b.line(x, 14, x - 3, 23, WOOD[1]).line(x + 1, 14, x + 4, 23, WOOD[0]).r(x - 3, 19, 8, 1, WOOD[2]);
    b.r(8, 8, 42, 6, '#e0d6bc').r(8, 8, 42, 2, '#f4eedc').r(8, 13, 42, 1, '#a89c80');
    const k = ['#a89c80', '#cec3a6', '#e6dcc4', '#f8f2e2'];
    b.ball(8, 7, 5, 4.5, k).ball(8, 14, 5, 4.5, k).ball(48, 7, 5, 4.5, k).ball(48, 14, 5, 4.5, k);
    b.line(20, 11, 27, 11, '#bfb394').line(34, 10, 38, 11, '#bfb394').dots([[15, 10], [31, 12]], '#a89c80');
    b.r(24, 15, 10, 8, PAPER).r(24, 15, 10, 1, '#ffffff').r(25, 17, 6, 1, INK).r(25, 19, 7, 1, INK).r(25, 21, 5, 1, INK).r(24, 17, 8, 1, RED[1]).r(24, 19, 9, 1, RED[1]).line(29, 13, 29, 14, INK);
  } },
  wall: { tall: 28, draw(b, s) {
    masonry(b, 5, 8, 19, 18, STONE, 2); masonry(b, 24, 16, 11, 10, STONE, 5);
    b.r(5, 6, 4, 2, STONE[2]).r(12, 6, 4, 2, STONE[2]).r(5, 6, 4, 1, STONE[3]).r(12, 6, 4, 1, STONE[3]);
    b.r(26, 12, 6, 4, STONE[2]).r(26, 12, 6, 1, STONE[3]).r(31, 12, 1, 4, STONE[0]);   // today's stone
    b.r(33, 21, 4, 5, IRON[2]).r(33, 21, 4, 1, '#d8d4c8');   // the mortar bucket
    b.line(20, 3, 20, 8, WOOD[2]).r(17, 2, 6, 3, IRON[1]).r(17, 2, 6, 1, IRON[2]);   // his mallet
    b.leaves([[7, 21, 3.5], [9, 15, 2.5]], IVY[s], 3);
  } },
  coach: { tall: 36, draw(b, s) {
    const body = ['#24404e', '#386074', '#54869a'];
    b.r(10, 9, 36, 15, body[1]).r(10, 9, 36, 1, body[2]).r(8, 12, 40, 9, body[1]).r(8, 21, 40, 2, body[0]).r(10, 23, 36, 2, body[0]);
    b.r(8, 6, 40, 3, body[0]).r(9, 5, 38, 2, '#7a5a3c').r(9, 5, 38, 1, '#a07a50');
    b.r(24, 10, 9, 13, body[2]).r(25, 11, 7, 11, body[1]).r(31, 17, 1, 2, BRASS[2]);   // the door
    for (const x of [12, 36]) b.r(x, 11, 8, 6, '#1c2a30').r(x + 1, 12, 3, 3, '#8ac0d0').r(x, 11, 8, 1, BRASS[1]);
    b.r(26, 12, 5, 4, PAPER).r(27, 13, 3, 1, INK);
    b.r(8, 18, 40, 1, BRASS[1]).r(48, 14, 5, 2, WOOD[1]).r(50, 9, 2, 6, WOOD[1]).r(47, 21, 6, 1, WOOD[0]);
    b.r(13, 1, 9, 5, '#8a4a32').r(13, 1, 9, 1, '#b46a4a').r(17, 1, 1, 5, BRASS[1]);   // a trunk still on the roof
    b.ball(39, 3, 4, 3, ['#8a4a26', '#b8683a', '#d88a50']).r(42, 0, 3, 3, '#b8683a').dot(43, 0, '#e2504a').dot(45, 1, BRASS[2]);   // and the hen
    for (const x of [16, 41]) {
      b.ball(x, 27, 6.6, 6.6, [WOOD[0], WOOD[0], WOOD[1]]).ball(x, 27, 4.8, 4.8, ['#2a3a28', '#2f4630']);
      for (const [a, c] of [[5, 0], [0, 5], [4, 4], [4, -4]]) b.line(x - a, 27 - c, x + a, 27 + c, WOOD[2]);
      b.r(x - 1, 26, 3, 3, BRASS[1]);
    }
    b.leaves([[9, 32, 3], [28, 32, 2.6], [47, 32, 3.2]], GREEN[s], 8);
  } },
  trough: { tall: 18, draw(b, s) {
    b.r(4, 7, 16, 9, STONE[1]).r(4, 7, 16, 1, STONE[3]).r(4, 7, 1, 9, STONE[2]).r(19, 7, 1, 9, STONE[0]).r(4, 15, 16, 1, STONE[0]);
    b.r(6, 8, 12, 3, s === 'Winter' ? '#cfe6f0' : '#3f86b0').r(7, 8, 6, 1, s === 'Winter' ? '#ffffff' : '#8cc8e0');
    b.r(6, 12, 9, 1, STONE[0]).r(6, 14, 5, 1, PAPER);
    if (s === 'Winter') b.r(12, 9, 3, 1, '#d87a3a').dot(13, 10, '#d87a3a');
    b.r(18, 1, 2, 7, IRON[1]).r(14, 1, 5, 2, IRON[2]).r(14, 3, 1, 1, IRON[1]).dots([[5, 13], [5, 14], [18, 13]], '#6f8f48');
  }, snow: 0 },
  grindstone: { tall: 22, draw(b) {
    b.line(8, 12, 5, 19, WOOD[1]).line(9, 12, 6, 19, WOOD[0]).line(16, 12, 19, 19, WOOD[1]).line(15, 12, 18, 19, WOOD[0]).r(5, 12, 14, 2, WOOD[2]).r(5, 13, 14, 1, WOOD[0]);
    b.ball(12, 9, 6, 6, STONE).ball(12, 9, 2, 2, [IRON[0], IRON[1]]).line(12, 9, 19, 7, IRON[2]).r(19, 5, 2, 3, WOOD[1]);
    b.r(8, 16, 7, 3, BRASS[1]).r(8, 16, 7, 1, BRASS[2]).r(9, 17, 5, 1, BRASS[0]);
  } },
  bookbox: { tall: 30, draw(b) {
    b.r(11, 18, 3, 10, WOOD[1]).r(11, 18, 1, 10, WOOD[2]).r(8, 27, 9, 1, WOOD[0]);
    b.r(5, 6, 14, 13, '#3a6a7a').r(5, 6, 1, 13, '#5a90a0').r(18, 6, 1, 13, '#264a56').r(6, 8, 12, 9, '#1e2c30').r(6, 12, 12, 1, WOOD[2]).r(6, 17, 12, 1, WOOD[2]);
    ['#c0504a', '#e9b44c', '#6a9a5a', PAPER, '#8a6ab0'].forEach((c, i) => b.r(7 + i * 2, 9 + (i % 2), 1 + (i % 3 ? 1 : 0), 3 - (i % 2), c));
    [PAPER, '#4a7aa8', '#c0504a', '#e9b44c'].forEach((c, i) => b.r(7 + i * 2, 14 - (i % 2), 2, 3 + (i % 2), c));
    b.r(15, 15, 3, 1, '#6a9a5a').r(15, 16, 3, 1, '#c0504a');
    b.r(3, 4, 18, 2, RED[1]).r(5, 2, 14, 2, RED[1]).r(8, 1, 8, 1, RED[2]).r(3, 5, 18, 1, RED[0]).r(5, 2, 14, 1, RED[2]);
  } },
  // Two ropes from a bough of the apple trees either side, and a plank seat, drawn moving (LIVE below).
  swing: { tall: 40, draw(b, s) {
    b.r(3, 6, 34, 3, '#6a4428').r(3, 6, 34, 1, '#8e6038').r(4, 9, 2, 28, '#5a3820').r(34, 9, 2, 28, '#5a3820').r(4, 9, 1, 28, '#8e6038').r(34, 9, 1, 28, '#8e6038');
    if (s === 'Winter') { b.dots([[12, 5], [22, 4], [28, 5]], '#6a4428'); return; }
    b.leaves([[5, 5, 5], [14, 4, 4], [24, 4, 4.4], [34, 5, 5]], GREEN[s], 12);
    if (s === 'Spring') for (const x of [4, 13, 20, 27, 34]) b.bloom(x, 3 + (x % 3), '#f8dce6', '#ffffff');
    if (s === 'Autumn' || s === 'Summer') for (const x of [6, 15, 25, 33]) b.r(x, 5 + (x % 2), 2, 2, RED[1]).dot(x, 5 + (x % 2), RED[2]);
  } },
  snails: { tall: 18, draw(b) {
    b.r(4, 11, 16, 5, WOOD[2]).r(4, 11, 16, 1, HI).r(4, 15, 16, 1, WOOD[0]).r(4, 13, 16, 1, PAPER).r(17, 11, 1, 4, PAPER).dots([[18, 11], [18, 13], [19, 12], [19, 14]], '#2a2a30');
    for (const [x, y, c] of [[7, 9, '#c0643a'], [11, 12, '#6a8ab0'], [13, 8, '#c8983a']]) b.r(x, y + 2, 4, 1, '#d8c89a').r(x, y, 3, 2, c).dot(x + 1, y, '#fff2d0').dot(x + 4, y + 1, '#d8c89a').dot(x + 4, y, '#6a5a3a');
    b.r(5, 1, 9, 6, '#2e3a38').r(4, 1, 1, 6, WOOD[2]).r(14, 1, 1, 6, WOOD[1]).r(4, 0, 11, 1, WOOD[2]).r(6, 2, 6, 1, PAPER).r(6, 4, 4, 1, PAPER).r(9, 7, 1, 4, WOOD[0]);
  } },
  scarecrow: { tall: 36, draw(b, s) {
    b.r(11, 12, 2, 22, WOOD[1]).r(11, 12, 1, 22, WOOD[2]).r(3, 14, 18, 2, WOOD[1]).r(3, 14, 18, 1, WOOD[2]);
    b.r(7, 13, 10, 12, '#5a4a7a').r(7, 13, 2, 12, '#7a68a0').r(15, 13, 2, 12, '#3e3258').r(11, 13, 2, 12, PAPER).dots([[12, 16], [12, 19], [12, 22]], BRASS[1]).r(4, 13, 3, 4, '#c8b48a').r(17, 13, 3, 4, '#b09a6c');
    b.dots([[2, 13], [2, 16], [21, 13], [21, 16], [1, 15], [22, 15]], '#e4c468').r(8, 25, 2, 3, '#e4c468').r(14, 25, 2, 2, '#c8a848');
    b.ball(12, 8, 4.6, 4.6, ['#a88a56', '#d0b27a', '#e8d09a']).dots([[10, 8], [14, 8]], '#2a2018').r(10, 10, 5, 1, '#8a4a32').dot(9, 9, '#8a4a32').dot(15, 9, '#8a4a32').dot(12, 9, '#e8862a');
    if (s === 'Winter') b.r(7, 1, 10, 4, RED[1]).r(7, 4, 10, 1, PAPER).r(11, 0, 2, 1, PAPER).r(1, 13, 3, 4, RED[1]).r(20, 13, 3, 4, RED[1]).r(8, 17, 7, 5, '#4a8a7a').r(10, 16, 3, 1, '#2e6a5a');
    else b.r(5, 4, 14, 2, '#c8a04a').r(8, 0, 8, 4, '#dcb860').r(8, 3, 8, 1, RED[1]).dots([[6, 6], [18, 6]], '#c8a04a');
  }, snow: 1 },
  mittens: { tall: 28, draw(b) {
    b.r(11, 3, 3, 23, WOOD[1]).r(11, 3, 1, 23, WOOD[2]).r(8, 25, 9, 1, WOOD[0]).r(10, 2, 5, 1, HI);
    const mitt = (x, y, c, d) => b.r(x, y, 4, 5, c).r(x + 1, y - 1, 2, 1, c).r(x + (x < 11 ? 4 : -1), y + 2, 1, 2, c).r(x, y + 5, 4, 1, d);
    for (const [x, y, c, d] of [[5, 5, RED[1], PAPER], [16, 7, '#4a7aa8', '#8ab4d8'], [5, 14, '#6a9a5a', '#a8c890'], [16, 16, '#e9b44c', '#fae0a0']]) { b.r(x < 11 ? x + 2 : 14, y + 6, x < 11 ? 9 - x : 4, 1, WOOD[2]); mitt(x, y, c, d); }
  } },
  longtable: { tall: 24, draw(b) {
    for (const y of [5, 18]) b.r(6, y, 44, 2, WOOD[1]).r(6, y, 44, 1, WOOD[2]).r(8, y + 2, 2, 3, WOOD[0]).r(46, y + 2, 2, 3, WOOD[0]);   // the benches either side
    b.r(9, 15, 3, 6, WOOD[0]).r(44, 15, 3, 6, WOOD[0]);
    b.r(4, 8, 48, 8, WOOD[2]).r(4, 8, 48, 1, HI).r(4, 14, 48, 2, WOOD[0]).r(4, 11, 48, 1, '#9a6c3c').r(20, 8, 1, 6, '#9a6c3c').r(37, 8, 1, 6, '#9a6c3c');
    b.r(8, 5, 3, 5, '#b8a070').r(8, 5, 3, 1, PAPER).dot(11, 7, '#8a7448').r(31, 6, 3, 4, '#b8a070').r(31, 6, 3, 1, PAPER);   // mugs
    b.ball(43, 9, 4, 2, ['#8a5a2a', '#c08a44', '#e0b06a']).r(15, 9, 4, 2, PAPER).r(16, 9, 2, 1, '#e9b44c');   // a loaf, a plate of cheese
    b.r(25, 3, 2, 6, PAPER).dot(25, 2, '#f0a030').dot(25, 1, '#ffe08a').r(24, 9, 4, 1, BRASS[1]);
    b.dots([[23, 12], [24, 13], [28, 12], [29, 13], [34, 12]], '#6a4426');
  } },
  skittles: { tall: 30, draw(b) {
    b.r(6, 25, 28, 3, WOOD[2]).r(6, 25, 28, 1, HI).r(6, 27, 28, 1, WOOD[0]);
    b.r(31, 3, 2, 23, WOOD[1]).r(31, 3, 1, 23, WOOD[2]).r(22, 3, 10, 1, WOOD[1]);
  } },
  weathercock: { tall: 26, draw(b) {
    b.line(4, 22, 20, 14, IRON[2]).line(4, 23, 20, 15, IRON[0]).r(18, 11, 4, 2, IRON[1]).r(20, 13, 2, 4, IRON[1]);   // the rod, bent, N still on it
    b.ball(11, 12, 5.4, 4.4, BRASS).leaves([[5, 9, 3]], BRASS, 2).r(15, 5, 4, 6, BRASS[1]).r(15, 5, 1, 6, BRASS[2]).r(15, 3, 4, 2, RED[1]).r(16, 2, 1, 1, RED[1]).r(18, 2, 1, 1, RED[1]).r(19, 7, 2, 1, BRASS[2]).dot(17, 6, '#2a2018').r(18, 8, 1, 2, RED[1]);
    b.dots([[9, 13], [12, 10], [13, 14], [6, 9]], '#4a8a7a').dots([[10, 14], [8, 11]], '#6ab09a');   // verdigris
    b.leaves([[7, 22, 2.6], [14, 22, 2.2]], ['#2f6a2c', '#4a8a3a', '#6aac4c'], 6);
  } },
  arch: { tall: 50, w: 3, draw(b, s) {
    masonry(b, 5, 18, 12, 30, WARM, 0); masonry(b, 39, 18, 12, 30, WARM, 3);
    for (let x = 5; x <= 50; x++) for (let y = 2; y < 20; y++) {   // the ring of the arch, broken at the top right
      const d = Math.hypot((x - 28) / 23, (y - 20) / 17), k = Math.hypot((x - 28) / 11.5, (y - 20) / 9);
      if (d <= 1 && k >= 1 && !(x > 41 && y < 9)) b.dot(x, y, (Math.atan2(20 - y, x - 28) * 7) % 1 < 0.14 ? WARM[0] : WARM[y < 8 ? 2 : 1]);
    }
    b.r(25, 2, 7, 9, WARM[2]).r(25, 2, 7, 1, WARM[3]).r(26, 5, 5, 1, WARM[0]).r(26, 7, 4, 1, WARM[0]);   // the keystone
    b.leaves([[8, 40, 5], [6, 32, 4], [8, 24, 4.5], [11, 15, 4.5], [18, 7, 4], [47, 44, 4], [49, 37, 3], [44, 22, 3.4]], IVY[s], 17);
    for (const [x, n] of [[17, 7], [22, 5], [38, 6]]) for (let i = 0; i < n; i++) b.dot(x + (i % 2), 11 + i, IVY[s][1]);
  } },
  sundial: { tall: 24, draw(b, s) {
    b.r(6, 19, 12, 3, STONE[1]).r(6, 19, 12, 1, STONE[3]).r(9, 11, 6, 8, STONE[2]).r(9, 11, 1, 8, STONE[3]).r(14, 11, 1, 8, STONE[0]);
    b.ball(12, 9, 7.6, 3, [STONE[1], STONE[2], STONE[3]]).r(5, 11, 15, 1, STONE[1]).ball(12, 9, 5.2, 1.8, [BRASS[0], BRASS[1]]).line(12, 9, 15, 3, BRASS[2]).line(12, 9, 14, 6, BRASS[1]).line(12, 9, 17, 9, '#4a3a18');
    b.leaves([[6, 20, 2.8], [17, 19, 3.2]], GREEN[s], 4);
    if (s === 'Summer' || s === 'Spring') b.dots([[5, 18], [7, 20], [16, 17], [18, 18], [17, 20]], '#c89ad8');
  }, snow: 1 },
  bandstand: { tall: 60, draw(b, s) {
    const roof = ['#7e2c28', '#a83c34', '#cc5c4a'], white = ['#a8a49c', '#d8d4c8', '#f6f2e6'];
    b.r(5, 46, 46, 11, WARM[1]); masonry(b, 5, 47, 46, 10, WARM, 2); b.r(4, 45, 48, 2, WOOD[2]).r(4, 45, 48, 1, HI);
    b.r(21, 48, 14, 3, STONE[2]).r(21, 48, 14, 1, STONE[3]).r(19, 51, 18, 3, STONE[2]).r(19, 51, 18, 1, STONE[3]).r(17, 54, 22, 3, STONE[2]).r(17, 54, 22, 1, STONE[3]);   // the steps
    b.r(9, 22, 38, 23, '#4a5a62').r(9, 22, 38, 3, '#33414a').r(9, 40, 38, 5, '#5e4a34');   // the shade inside, the floor
    for (const x of [6, 17, 37, 48]) b.r(x, 21, 3, 24, white[1]).r(x, 21, 1, 24, white[2]).r(x + 2, 21, 1, 24, white[0]).r(x - 1, 21, 5, 2, white[2]);
    for (const [a, e] of [[9, 17], [40, 48]]) { b.r(a, 35, e - a, 1, white[2]).r(a, 43, e - a, 1, white[1]); for (let x = a + 1; x < e; x += 3) b.r(x, 36, 1, 7, white[1]); }
    b.r(24, 32, 8, 11, WOOD[1]).r(24, 32, 8, 1, HI).r(25, 34, 6, 4, BRASS[1]).r(25, 34, 6, 1, BRASS[2]).dots([[26, 36], [28, 35], [30, 36]], BRASS[0]).r(32, 36, 3, 1, IRON[2]).r(34, 34, 1, 3, IRON[2]);   // the music box
    for (let j = 0; j < 14; j++) { const h = 7 + j * 1.55, x0 = Math.round(28 - h), n = Math.round(h * 2); b.r(x0, 6 + j, n, 1, roof[1]); for (let k = 0; k < 6; k++) b.r(x0 + Math.round((n * k) / 6), 6 + j, Math.max(1, Math.round(n / 12)), 1, k < 2 ? roof[2] : k < 4 ? white[1] : roof[0]); }
    b.r(2, 20, 52, 2, white[1]).r(2, 20, 52, 1, white[2]);
    for (let x = 3; x < 53; x += 4) b.r(x, 22, 3, 1, white[2]).dot(x + 1, 23, white[1]);
    b.r(26, 2, 4, 4, white[1]).r(26, 2, 1, 4, white[2]).r(25, 5, 6, 1, white[2]).r(27, 0, 2, 2, BRASS[2]);
    if (s === 'Winter') b.dots([[12, 24], [23, 24], [34, 24], [44, 24]], '#e9b44c'); else b.leaves([[6, 55, 3], [50, 55, 3]], GREEN[s], 5);
  } },
  duckhouse: { tall: 24, draw(b) {
    b.r(5, 18, 15, 2, WOOD[0]).r(7, 20, 2, 2, WOOD[0]).r(16, 20, 2, 2, WOOD[0]);
    b.r(6, 10, 13, 9, '#d8ceb0').r(6, 10, 1, 9, '#f2ead2').r(18, 10, 1, 9, '#a89c7c').r(6, 13, 13, 1, '#b8ac8a').r(6, 16, 13, 1, '#b8ac8a');
    b.r(8, 13, 5, 6, '#2a221a').r(9, 12, 3, 1, '#2a221a').r(15, 13, 3, 2, RED[1]).r(15, 13, 3, 1, PAPER);   // the way in, the letterbox and its post
    for (let j = 0; j < 7; j++) b.r(11 - j, 3 + j, 3 + j * 2, 1, j % 3 === 2 ? '#3a5a4a' : '#5a8068');
    b.line(12, 19, 8, 22, WOOD[2]).line(13, 19, 9, 22, WOOD[1]);
    b.r(9, 15, 3, 2, '#e8dcc0').dot(12, 16, '#e8982a').dot(11, 15, '#1a1410');   // somebody is in
  } },
  telescope: { tall: 30, draw(b) {
    b.r(11, 13, 2, 15, IRON[1]).r(11, 13, 1, 15, IRON[2]).line(12, 22, 7, 28, IRON[1]).line(12, 22, 17, 28, IRON[1]).r(9, 12, 6, 3, IRON[1]).r(9, 12, 6, 1, IRON[2]);
    for (let i = 0; i < 17; i++) { const x = 4 + i, y = 11 - Math.floor(i * 0.45), h = i < 5 ? 3 : i < 11 ? 4 : 5; b.r(x, y, 1, h, BRASS[1]).dot(x, y, BRASS[2]).dot(x, y + h - 1, BRASS[0]); }
    b.r(8, 8, 1, 5, BRASS[2]).r(14, 6, 1, 5, BRASS[2]).r(20, 3, 1, 6, BRASS[2]).dot(20, 5, '#a8dce8').r(14, 16, 4, 4, RED[1]).r(14, 16, 4, 1, RED[2]).r(15, 18, 2, 1, IRON[0]);
  } },
  chess: { tall: 24, draw(b) {
    for (const x of [1, 19]) b.r(x, 14, 5, 2, '#4a7a8a').r(x, 14, 5, 1, '#7aaab8').r(x, 16, 1, 5, WOOD[1]).r(x + 4, 16, 1, 5, WOOD[0]);
    b.r(7, 9, 11, 9, WOOD[1]).r(7, 9, 11, 1, HI).r(7, 16, 11, 2, WOOD[0]).r(8, 18, 2, 4, WOOD[0]).r(15, 18, 2, 4, WOOD[0]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) b.r(8 + i * 2 + (i > 1 ? 1 : 0), 10 + j * 2, 2, 2, (i + j) % 2 ? '#3a2a1e' : '#ecdcb8');
    for (const [x, y, c, l] of [[8, 5, '#d8ccb0', '#fffaf0'], [10, 9, '#d8ccb0', '#fffaf0'], [16, 5, '#2a1e30', '#6a5478']]) b.r(x, y, 2, 5, c).r(x, y, 1, 5, l).dot(x, y - 1, l);
    b.r(13, 10, 3, 3, '#b8783a').r(13, 9, 3, 1, '#6a4a2a').dot(14, 8, '#6a4a2a');   // the acorn
  } },
};

// ---- 210: Saltreach Beach ----
const SALT = ['#4e4a44', '#7c766c', '#a49c8e', '#c8c0ae'], SEA = ['#1f5f86', '#3f8fb8', '#8fd4e0'], NAVY = ['#22384e', '#36587a', '#5a82a8'];
Object.assign(CURIOS, {
  castle: { tall: 26, draw(b, s) {
    const sand = s === 'Winter' ? ['#9aa2ac', '#c4ccd4', '#e4eaee'] : ['#a8843e', '#dcb868', '#f4dc9c'];
    b.ball(20, 21, 16, 4, [SEA[1], SEA[1], SEA[2]]).ball(20, 20, 13.5, 3.6, sand);   // the moat, the mound
    if (s === 'Autumn') { b.ball(18, 16, 8, 5, sand).ball(27, 18, 4, 3, sand).line(19, 5, 18, 12, WOOD[2]).r(20, 5, 4, 3, '#f2a0c0'); return; }
    const tower = (x, y, w, h) => { b.r(x, y, w, h, sand[1]).r(x, y, 1, h, sand[2]).r(x + w - 1, y, 1, h, sand[0]); for (let i = 0; i < w; i += 2) b.dot(x + i, y - 1, sand[2]); };
    b.r(10, 14, 18, 6, sand[1]).r(10, 14, 18, 1, sand[2]).r(10, 19, 18, 1, sand[0]);
    tower(8, 10, 6, 10); tower(25, 11, 6, 9); tower(16, 6, 7, 14);
    b.r(18, 15, 3, 5, '#6a4e22').r(18, 14, 3, 1, sand[0]).dots([[10, 13], [28, 14], [19, 9]], '#6a4e22');
    b.r(19, 1, 1, 5, WOOD[1]).r(20, 1, 4, 3, '#f2a0c0').dot(23, 2, '#d86a94').dots([[12, 17], [23, 17], [14, 21], [29, 19]], '#fff2ea');   // the shell flag, shells in the walls
    b.r(31, 16, 3, 4, sand[0]).r(35, 18, 4, 4, RED[1]).r(35, 18, 4, 1, RED[2]).line(35, 17, 38, 16, PAPER);   // the wall the tide took, a bucket
  }, snow: 1 },
  boatshed: { tall: 44, draw(b, s) {
    b.r(6, 14, 60, 26, '#2c2218').r(6, 14, 60, 3, '#1c1610');   // inside
    for (let x = 9; x < 64; x += 6) b.r(x, 17, 1, 20, '#3e3022');
    for (let i = 0; i < 6; i++) b.r(12 + i * 4, 18, 2, 4 + (i % 2), [RED[1], '#e9b44c', '#6a9a5a', '#4a7aa8', PAPER, '#d070b0'][i]).dot(12 + i * 4, 17, IRON[2]);
    b.dot(37, 17, IRON[2]);   // the seventh peg
    b.r(56, 17, 6, 1, WOOD[1]).r(57, 18, 1, 5, IRON[2]).r(60, 18, 1, 6, WOOD[2]).r(59, 24, 3, 2, IRON[1]);   // a saw, a mallet
    for (let y = 0; y < 9; y++) { const a = 13 + Math.round(y * 0.9), e = 57 - Math.round(y * 0.5); b.r(a, 26 + y, e - a, 1, y === 0 ? HI : y % 3 === 2 ? WOOD[0] : y < 4 ? '#c09058' : WOOD[2]); }   // the hull, bare planks
    b.r(34, 27, 9, 2, '#2c2218').r(34, 30, 6, 2, '#2c2218').r(20, 35, 32, 2, WOOD[0]);   // two still to fit
    for (const x of [22, 36, 49]) b.r(x, 37, 6, 4, WOOD[1]).r(x, 37, 6, 1, WOOD[2]);
    for (const x of [4, 65]) b.r(x, 12, 3, 30, WOOD[1]).r(x, 12, 1, 30, HI).r(x + 2, 12, 1, 30, WOOD[0]);
    const roof = ['#2e4c54', '#467078', '#6a969c'];
    for (let y = 0; y < 13; y++) b.r(4 - Math.floor(y / 4) + 1, 1 + y, 64 + Math.floor(y / 4) * 2 - 2, 1, y === 0 ? roof[2] : y % 4 === 3 ? roof[0] : roof[1]);
    for (let y = 0; y < 3; y++) for (let x = 5 + (y % 2) * 4; x < 66; x += 8) b.r(x, 1 + y * 4, 1, 3, roof[0]).dot(x + 1, 1 + y * 4, roof[2]);
    b.r(1, 13, 70, 1, WOOD[0]).r(29, 11, 14, 6, PAPER).r(29, 11, 14, 1, '#ffffff').r(31, 13, 4, 2, INK).r(37, 13, 4, 2, INK);   // his board
    b.r(46, 14, 1, 3, IRON[1]).r(45, 17, 3, 4, '#ffd98a').r(45, 17, 3, 1, IRON[1]).r(45, 21, 3, 1, IRON[1]);   // the lantern
    b.r(8, 36, 5, 5, IRON[1]).r(8, 36, 5, 1, '#1a1a1e').r(60, 38, 5, 3, '#e0d0a8').r(60, 38, 5, 1, PAPER).dots([[27, 42], [31, 41], [40, 42], [44, 41], [18, 42]], '#e0bc84');   // tar, rope, shavings
  }, snow: 2 },
  nets: { tall: 32, draw(b) {
    for (const x of [6, 33]) b.r(x, 3, 2, 27, WOOD[1]).r(x, 3, 1, 27, WOOD[2]);
    b.r(4, 5, 33, 1, HI);
    for (let x = 8; x < 33; x++) { const d = 17 + Math.round(Math.sin((x - 8) / 25 * Math.PI) * 4 + Math.sin(x) * 0.8); for (let y = 6; y < d; y++) if ((x + y) % 4 === 0 || (x - y + 64) % 4 === 0) b.dot(x, y, y > d - 4 ? '#6a8a7a' : '#8fb09a'); }
    for (const [x, y, c] of [[10, 17, RED[2]], [16, 20, '#e9b44c'], [23, 21, RED[2]], [29, 18, '#e9b44c']]) b.r(x, y, 3, 2, c).dot(x, y, '#fff2d0');
    b.r(17, 8, 6, 5, PAPER).r(18, 9, 4, 1, INK).r(18, 11, 3, 1, INK);
    for (const [x, y] of [[9, 23], [21, 24]]) { b.r(x, y, 11, 6, '#3a2c1e').r(x, y, 11, 1, HI).r(x, y + 5, 11, 1, WOOD[1]); for (let i = 0; i < 11; i += 2) b.r(x + i, y, 1, 6, WOOD[2]); b.r(x + 4, y + 2, 3, 2, RED[1]); }
  }, snow: 1 },
  rowboat: { tall: 26, draw(b) {
    for (const x of [9, 28]) b.line(x, 16, x - 3, 24, WOOD[0]).line(x + 1, 16, x + 4, 24, WOOD[1]).r(x - 2, 16, 6, 1, WOOD[2]);
    for (let y = 0; y < 11; y++) { const k = Math.round(Math.sqrt(1 - ((10 - y) / 11) ** 2) * 17), x0 = 20 - k, half = 21 + (y % 3); b.r(x0, 6 + y, k * 2, 1, y % 4 === 3 ? WOOD[0] : y < 4 ? '#c09058' : WOOD[1]).r(x0, 6 + y, Math.max(0, half - x0), 1, y % 4 === 3 ? NAVY[0] : y < 4 ? NAVY[2] : NAVY[1]); }
    b.r(5, 5, 30, 1, WOOD[1]).r(4, 16, 32, 1, HI);   // the keel, the gunwale
    b.r(18, 20, 5, 5, '#e9b44c').r(18, 20, 5, 1, NAVY[1]).r(18, 24, 5, 1, '#a87a28').line(20, 20, 25, 17, WOOD[2]).dots([[22, 22], [21, 18]], NAVY[2]);
  }, snow: 2 },
  parasol: { tall: 40, draw(b, s) {
    b.r(4, 34, 18, 4, '#d8604e').r(4, 34, 18, 1, '#f0907a').r(8, 34, 2, 4, PAPER).r(15, 34, 2, 4, PAPER);   // the towel
    b.r(17, 32, 6, 3, NAVY[1]).r(17, 32, 6, 1, PAPER).r(20, 31, 1, 4, NAVY[0]);   // the book, face down
    b.r(26, 8, 2, 30, WOOD[1]).r(26, 8, 1, 30, HI);
    if (s === 'Autumn' || s === 'Winter') { for (let y = 0; y < 22; y++) b.r(27 - Math.min(4, 1 + (y >> 2)), 4 + y, Math.min(4, 1 + (y >> 2)) * 2, 1, y > 14 && y < 17 ? WOOD[0] : (y >> 1) % 3 ? '#e2705a' : PAPER); return; }
    for (let y = 0; y < 13; y++) { const k = Math.round(Math.sqrt(1 - ((12 - y) / 13) ** 2) * 16); for (let x = -k; x < k; x++) { const p = Math.floor((x / Math.max(1, k)) * 3 + 3); b.dot(24 + x, 3 + y, p % 2 ? (x > k * 0.5 ? '#d8ccb0' : '#fff8e8') : x > k * 0.5 ? '#b84a3a' : '#e86c54'); } }
    for (let x = 8; x < 40; x += 4) b.r(x, 16, 3, 1, (x >> 2) % 2 ? '#e86c54' : '#e8dcc0');
    b.r(23, 1, 2, 2, BRASS[1]);
  }, snow: 2 },
  bonfire: { tall: 22, draw(b) {
    b.ball(28, 15, 11, 5, ['#4a4038', '#5a4e42', '#6a5c4c']).ball(28, 15, 7, 3, ['#2a2422', '#3a302c']);
    for (const [x, y] of [[18, 13], [21, 10], [26, 9], [31, 9], [35, 11], [37, 14], [34, 18], [28, 19], [22, 18], [18, 16]]) b.r(x, y, 4, 3, STONE[1]).r(x, y, 4, 1, STONE[3]).r(x, y + 2, 4, 1, STONE[0]);
    b.line(23, 16, 32, 11, SALT[1]).line(23, 15, 32, 10, SALT[3]).line(24, 11, 33, 16, SALT[0]).line(24, 10, 33, 15, SALT[2]).dots([[27, 14], [29, 15], [26, 15]], '#c8502a');
    for (const [x, y] of [[3, 14], [42, 13]]) b.r(x, y, 11, 5, SALT[2]).r(x, y, 11, 1, SALT[3]).r(x, y + 4, 11, 1, SALT[0]).r(x + 9, y, 2, 5, '#dcd2bc').dot(x + 10, y + 2, SALT[0]).r(x + 3, y + 2, 4, 1, SALT[1]);
  }, snow: 1 },
  wreck: { tall: 46, draw(b) {
    const W = ['#40342a', '#66543f', '#8e7758', '#b49c78'];
    const rib = (x, h, dir) => { for (let i = 0; i < h; i++) { const d = Math.round(((i / h) ** 2) * 6) * dir; b.r(x + d, 42 - i, 3, 1, W[1]).dot(x + d, 42 - i, W[3]).dot(x + d + 2, 42 - i, W[0]); } };
    for (const [x, h] of [[13, 25], [23, 32], [57, 31], [67, 22]]) rib(x + 3, h - 4, -1);   // the far side
    b.r(8, 39, 26, 3, W[1]).r(8, 39, 26, 1, W[2]).r(53, 39, 24, 3, W[1]).r(53, 39, 24, 1, W[2]);   // the keel, broken in the middle
    for (let i = 0; i < 38; i++) { const x = 9 - Math.round((i / 38) ** 1.6 * 6) + 2; b.r(x, 43 - i, 4, 1, W[2]).dot(x, 43 - i, W[3]).dot(x + 3, 43 - i, W[0]); }   // the stem post
    for (const [x, h, d] of [[19, 28, 1], [28, 36, 1], [53, 34, 1], [62, 27, 1], [71, 15, 1]]) rib(x - 2, h, d);
    for (const [x, y, w] of [[9, 30, 17], [8, 34, 24], [57, 33, 18], [60, 28, 9]]) b.r(x, y, w, 3, W[2]).r(x, y, w, 1, W[3]).r(x, y + 2, w, 1, W[0]).dots([[x + 3, y + 1], [x + w - 3, y + 1]], IRON[0]);
    b.r(3, 8, 9, 5, W[2]).r(3, 8, 9, 1, W[3]).r(4, 10, 6, 1, PAPER);   // what is left of her name
    b.dots([[12, 41], [13, 40], [24, 41], [56, 40], [57, 41], [66, 41], [75, 40]], '#5a8a4a').dots([[20, 36], [21, 37], [59, 36], [64, 35], [27, 37]], '#dcd4c4');
    for (const [x, w] of [[5, 12], [18, 9], [28, 8], [52, 10], [66, 12]]) b.r(x, 43, w, 2, '#d8c088').r(x + 1, 42, w - 2, 1, '#ecd8a4');   // sand banked against her
  }, snow: 1 },
  rockpool: { tall: 22, draw(b, s) {
    const R = ['#4c5058', '#6a7078', '#8c929a', '#b0b6bc'];
    b.ball(20, 13, 18, 8, R).ball(8, 11, 6, 5, R).ball(33, 12, 5.5, 6, R);
    b.ball(20, 13, 13, 5, [SEA[0], SEA[0], SEA[1]]).r(11, 11, 8, 1, SEA[2]).r(23, 15, 6, 1, SEA[1]).r(26, 10, 4, 1, '#d8f4f4');
    b.r(12, 14, 3, 2, '#e0505a').dots([[11, 13], [13, 13], [15, 13]], '#f59a9a').r(28, 13, 2, 2, '#e0505a').dots([[27, 12], [29, 12]], '#f59a9a');   // anemones
    b.dots([[20, 13], [19, 14], [20, 14], [21, 14], [18, 14], [22, 14], [19, 15], [21, 15]], '#f0943c').dots([[5, 9], [7, 8], [34, 9], [36, 12]], '#dcd8cc');   // a starfish, limpets
    b.dots([[9, 15], [8, 16], [10, 16], [30, 17], [31, 18], [29, 18]], s === 'Winter' ? '#5a7a6a' : '#5a9a4a');
  }, snow: 1 },
  lighthouse: { tall: 98, draw(b, s) {
    const wall = ['#a8a294', '#d8d2c2', '#f0ebde', '#fffdf4'];
    b.ball(20, 90, 18, 6, STONE).r(5, 88, 30, 4, STONE[1]).r(5, 88, 30, 1, STONE[3]);
    for (let y = 26; y < 90; y++) {   // the tower, wider at its foot, in bands
      const half = 7 + ((y - 26) / 64) * 5, x0 = Math.round(20 - half), x1 = Math.round(20 + half), red = Math.floor((y - 26) / 13) % 2 === 1;
      for (let x = x0; x < x1; x++) { const a = (x - x0) / (x1 - x0), k = a < 0.14 ? 2 : a < 0.45 ? 3 : a < 0.75 ? 2 : a < 0.9 ? 1 : 0; b.dot(x, y, red ? [RED[0], '#9c3830', RED[1], RED[2]][k] : wall[k]); }
    }
    for (const [x, y] of [[19, 34], [16, 60]]) b.r(x, y, 4, 6, WARM[0]).r(x + 1, y + 1, 2, 4, '#2c4656').dot(x + 1, y + 1, '#8ac0d0');
    b.r(15, 76, 10, 14, WARM[0]).r(16, 77, 8, 13, '#2e6a78').r(16, 77, 1, 13, '#4a94a0').r(20, 77, 1, 13, '#1e4a56').dot(22, 84, BRASS[2]).r(14, 90, 12, 2, STONE[2]).r(14, 90, 12, 1, STONE[3]);
    b.r(9, 24, 22, 3, IRON[1]).r(9, 24, 22, 1, IRON[2]).r(9, 19, 22, 1, IRON[2]);   // the gallery
    for (let x = 9; x < 32; x += 3) b.r(x, 19, 1, 5, IRON[1]);
    b.r(14, 11, 12, 13, IRON[0]).r(15, 12, 10, 11, '#7aa8b4').r(15, 12, 3, 11, '#b8dce0').r(18, 14, 4, 7, BRASS[1]).r(19, 14, 1, 7, BRASS[2]).r(18, 12, 1, 11, IRON[0]).r(22, 12, 1, 11, IRON[0]);   // the lamp
    for (let y = 0; y < 7; y++) b.r(19 - y, 4 + y, 2 + y * 2, 1, y === 6 ? RED[0] : RED[1]).r(19 - y, 4 + y, 1 + (y >> 1), 1, RED[2]);
    b.r(19, 0, 2, 4, IRON[2]).leaves([[6, 91, 3], [34, 91, 3.4], [29, 93, 2.6]], GREEN[s], 5);
  }, snow: 2 },
  spyglass: { tall: 26, draw(b) {
    b.r(11, 12, 2, 12, IRON[1]).r(11, 12, 1, 12, IRON[2]).r(8, 23, 8, 2, STONE[1]).r(8, 23, 8, 1, STONE[3]).r(10, 10, 4, 3, IRON[0]);
    b.line(5, 5, 19, 11, BRASS[1]).line(5, 4, 19, 10, BRASS[2]).line(5, 6, 19, 12, BRASS[0]).r(17, 9, 4, 5, BRASS[1]).r(17, 9, 4, 1, BRASS[2]).r(20, 10, 1, 3, '#a8dce8').r(3, 3, 3, 4, BRASS[0]);
  }, snow: 1 },
  // 269: the island (data/vignettes.js island, digsite)
  stonehead: { tall: 42, draw(b) {
    b.ball(20, 24, 13, 17, WARM).r(8, 17, 24, 3, WARM[1]).r(8, 17, 24, 1, WARM[3]);   // the brow
    b.r(11, 21, 6, 3, '#3a342a').r(23, 21, 6, 3, '#3a342a').r(11, 23, 6, 1, WARM[2]).r(23, 23, 6, 1, WARM[2]);
    b.r(18, 20, 4, 10, WARM[2]).r(18, 20, 1, 10, WARM[3]).r(21, 21, 2, 9, WARM[0]).r(17, 29, 7, 2, WARM[1]);
    b.line(12, 32, 15, 35, WARM[0]).r(15, 35, 11, 1, WARM[0]).line(26, 35, 29, 32, WARM[0]).r(16, 36, 9, 1, WARM[3]);   // the smile
    for (const [x0, x1, x2] of [[9, 5, 3], [31, 35, 37], [27, 33, 36]]) b.line(x0, 6, x1, 22, '#5a4632').line(x0 + 1, 6, x1 + 1, 22, '#7e664a').line(x1, 22, x2, 41, '#5a4632').line(x1 + 1, 22, x2 + 1, 41, '#7e664a');
    b.leaves([[13, 8, 6], [23, 6, 6], [31, 9, 5]], ['#1f5a34', '#2f7a3c', '#5fae48'], 41).leaves([[7, 38, 4], [33, 39, 4]], ['#1f5a34', '#2f7a3c', '#5fae48'], 43);
  } },
  totem: { tall: 52, draw(b) {
    ['#2e7a6a', '#b8443a', '#c8983a', '#3a6a9a', '#5a9a4a'].forEach((c, i) => {
      const y = 3 + i * 9;
      b.r(8, y, 9, 9, WOOD[1]).r(8, y, 2, 9, WOOD[2]).r(15, y, 2, 9, WOOD[0]).r(8, y, 9, 2, c).r(9, y + 3, 2, 2, PAPER).r(13, y + 3, 2, 2, PAPER).dot(10, y + 4, INK).dot(13, y + 4, INK).r(11, y + 5, 2, 3, BRASS[1]).dot(11, y + 5, BRASS[2]);
      if (i % 2 === 0) b.r(4, y + 3, 4, 2, c).r(5, y + 5, 3, 1, WOOD[1]).r(17, y + 3, 4, 2, c).r(17, y + 5, 3, 1, WOOD[0]);
    });
    b.r(6, 47, 13, 3, STONE[1]).r(6, 47, 13, 1, STONE[3]);
  } },
  orchids: { tall: 26, draw(b) {
    b.r(3, 13, 34, 9, '#5a4632').r(3, 13, 34, 2, '#7e664a').r(3, 21, 34, 1, '#33261c').ball(37, 17, 3, 4.6, ['#7a5e3c', '#a08258', '#c4a878']).dot(37, 17, '#7a5e3c');
    b.leaves([[8, 13, 4], [19, 12, 5], [30, 13, 4]], ['#2f5a30', '#4d8040', '#7aa850'], 51);
    [[6, 6], [12, 9], [17, 4], [22, 8], [28, 5], [33, 9], [10, 16], [25, 15]].forEach(([x, y], i) => { const [d, m] = [['#8a6ad0', '#dcd0ff'], ['#c04a90', '#f8b0d8'], ['#4a7ad0', '#c8e0ff']][i % 3]; b.line(x + 1, y + 3, x + 1, y + 7, '#3f7a34').r(x - 1, y + 1, 5, 2, d).r(x, y, 3, 3, m).dot(x + 1, y + 1, BRASS[2]).dot(x + 1, y + 3, d); });
  } },
  turtle: { tall: 24, draw(b) {
    b.r(4, 20, 32, 2, '#d8c088').ball(8, 17, 4, 3.4, ['#4a6a3a', '#6a8f4a', '#90b060']).dots([[6, 16]], INK).r(5, 18, 3, 1, '#3a5230');   // her head, one eye shut
    b.ball(14, 20, 5, 2.4, ['#4a6a3a', '#6a8f4a', '#90b060']).ball(30, 20, 5, 2.4, ['#4a6a3a', '#6a8f4a', '#90b060']);
    b.ball(22, 14, 12, 8, ['#4a3a22', '#6e5630', '#947644', '#b89a60']).r(11, 18, 22, 1, '#4a3a22').line(22, 7, 22, 18, '#5c4828').line(16, 8, 14, 18, '#5c4828').line(28, 8, 30, 18, '#5c4828').line(12, 13, 32, 13, '#5c4828');
    b.r(23, 5, 3, 2, '#d8603a').dots([[22, 4], [26, 4], [22, 7], [26, 7]], '#d8603a').dots([[16, 9], [17, 9]], '#cfe0a0');   // the crab
  } },
  logtin: { tall: 16, draw(b) {
    b.r(5, 6, 12, 8, IRON[1]).r(5, 6, 12, 1, IRON[2]).r(5, 13, 12, 1, IRON[0]).r(7, 8, 8, 4, RED[1]).r(7, 8, 8, 1, RED[2]).r(9, 9, 4, 2, BRASS[1]);
    b.r(9, 1, 9, 6, PAPER).r(9, 1, 9, 1, '#ffffff').r(10, 3, 6, 1, INK).r(10, 5, 5, 1, INK).r(17, 11, 5, 3, IRON[1]).r(17, 11, 5, 1, IRON[2]);
  }, snow: 1 },
  oldbones: { tall: 46, draw(b) {
    const k = ['#a89c80', '#cec3a6', '#e6dcc4', '#f8f2e2'];
    b.r(5, 41, 78, 3, '#b8945a').r(5, 41, 78, 1, '#8a6a3e');
    for (let i = 0; i < 9; i++) { const x = 26 + i * 5, h = 24 - Math.abs(i - 3) * 2.6; for (let j = 0; j < h; j++) { const d = Math.round(Math.sin((j / h) * Math.PI) * 4); b.r(x + d, 18 + Math.round((24 - h) / 3) + j, 2, 1, k[j < 4 ? 3 : j % 5 === 0 ? 1 : 2]).dot(x + d + 1, 18 + Math.round((24 - h) / 3) + j, k[0]); } }
    for (let x = 22; x < 84; x++) { const y = 17 - Math.round(Math.sin(((x - 22) / 62) * 2.4) * 5) + (x > 66 ? Math.round((x - 66) * 0.8) : 0); b.r(x, y, 1, 3, k[x % 4 === 0 ? 0 : 2]).dot(x, y, k[3]); if (x % 4 === 1 && x < 70) b.r(x, y - 3, 2, 3, k[2]); }
    b.ball(14, 27, 10, 8, k).r(4, 31, 14, 4, k[2]).r(4, 31, 14, 1, k[0]).r(3, 36, 15, 3, k[1]).r(3, 36, 15, 1, k[3]);   // the skull, the jaw
    b.ball(15, 25, 3, 3, ['#4a3a2a', '#4a3a2a']).r(6, 28, 2, 2, '#4a3a2a'); for (let x = 5; x < 17; x += 3) b.r(x, 34, 1, 2, '#fffdf4').r(x + 1, 35, 1, 1, '#fffdf4');
    b.r(76, 30, 9, 7, PAPER).r(76, 30, 9, 1, '#ffffff').r(78, 32, 5, 1, INK).r(78, 34, 4, 1, INK).r(80, 37, 1, 5, WOOD[1]);
  } },
  digtent: { tall: 40, draw(b) {
    for (const x of [6, 48]) b.r(x, 12, 2, 26, WOOD[1]).r(x, 12, 1, 26, WOOD[2]);
    for (let i = 0; i < 12; i++) b.r(8 - Math.round(i / 2), 2 + i, 40 + i, 1, Math.floor(i / 3) % 2 ? '#d8c89a' : '#ece0bc');
    for (let x = 2; x < 54; x += 8) b.r(x, 14, 8, 3, (x / 8 | 0) % 2 ? RED[1] : PAPER).r(x + 2, 17, 4, 1, (x / 8 | 0) % 2 ? RED[1] : PAPER);
    b.r(14, 25, 28, 3, WOOD[2]).r(14, 25, 28, 1, HI).line(17, 28, 14, 37, WOOD[1]).line(38, 28, 41, 37, WOOD[1]).line(20, 28, 23, 37, WOOD[0]).line(35, 28, 32, 37, WOOD[0]);
    b.ball(22, 22, 3.4, 3, ['#2a4a5a', '#3f6a80', '#7aa8b8']).r(25, 21, 3, 1, '#3f6a80').r(21, 18, 2, 1, '#7aa8b8').r(30, 23, 3, 2, PAPER).r(35, 23, 3, 2, PAPER).r(15, 23, 5, 2, '#8a5a30').r(15, 23, 5, 1, PAPER);
  } },
  bottle: { tall: 16, draw(b) {
    b.r(6, 8, 10, 5, '#4a9a7a').r(6, 8, 10, 1, '#a8e0c4').r(6, 12, 10, 1, '#2a6a54').r(16, 9, 3, 3, '#6ab896').r(19, 9, 2, 3, '#b8844a').r(8, 9, 6, 3, PAPER).r(9, 10, 4, 1, INK);
    b.r(4, 13, 7, 1, '#ecd8a4').r(13, 13, 8, 1, '#d8c088');
  }, snow: 1 },
});

// ---- What moves ----
const started = {};   // art -> { at, value }: when each was last used
export function play(art, value = 1) { started[art] = { at: performance.now(), value }; }
const since = (art) => (started[art] ? (performance.now() - started[art].at) / 1000 : Infinity);
// Drawn over (or as part of) the picture each frame, in its own pixels: (c, X, Y) the picture's top left.
const LIVE = {
  swing(c, X, Y, s) {
    const t = since('swing'), lean = t < 7 ? Math.sin(t * 3.2) * 7 * (1 - t / 7) : 0;
    for (let i = 0; i < 20; i++) { const d = Math.round(lean * (i / 20) ** 1.4); r(c, X + 14 + d, Y + 9 + i, 1, 1, '#d8c08a'); r(c, X + 25 + d, Y + 9 + i, 1, 1, '#b89a64'); }
    const d = Math.round(lean), y = Y + 29 - Math.round(Math.abs(lean) / 4);
    r(c, X + 12 + d, y, 16, 3, '#5c3a20'); r(c, X + 12 + d, y, 16, 2, '#b0804a'); r(c, X + 12 + d, y, 16, 1, s === 'Winter' ? '#f2f6f8' : '#d0a468');
  },
  skittles(c, X, Y) {
    const t = since('skittles'), n = started.skittles?.value || 0, hit = t < 6, swing = t < 1 ? t : 1;
    const bx = hit && t < 1.6 ? X + 27 - Math.sin(Math.min(1, swing) * Math.PI) * 14 : X + 25;
    for (let i = 0; i < 9; i++) {
      const x = X + 8 + (i % 3) * 5 + Math.floor(i / 3), y = Y + 14 + Math.floor(i / 3) * 3, down = hit && t > 0.45 && (i * 4) % 9 < n;
      if (down) { r(c, x - 1, y + 7, 7, 3, '#7a5a34'); r(c, x - 1, y + 7, 6, 2, '#f0e4c4'); r(c, x + 3, y + 7, 1, 2, '#b8443a'); continue; }
      r(c, x, y, 4, 10, '#7a5a34'); r(c, x + 1, y, 2, 9, '#f0e4c4'); r(c, x, y + 4, 4, 5, '#f0e4c4'); r(c, x + 3, y + 4, 1, 5, '#c8b48a'); r(c, x + 1, y + 2, 2, 1, '#b8443a');
    }
    for (let i = 0; i < 14; i++) r(c, Math.round(X + 24 + (bx - X - 24) * (i / 14)), Y + 4 + i, 1, 1, '#d8c08a');
    r(c, Math.round(bx) - 2, Y + 17, 5, 5, '#5c3a20'); r(c, Math.round(bx) - 1, Y + 18, 3, 3, '#a8703c'); r(c, Math.round(bx) - 1, Y + 18, 1, 1, '#e0b070');
  },
  bandstand(c, X, Y) {
    const t = since('bandstand');
    if (t > 6) return;
    for (let i = 0; i < 6; i++) {   // the tune, going up
      const a = t - i * 0.6;
      if (a < 0 || a > 2.4) continue;
      const x = Math.round(X + 28 + Math.sin(a * 3 + i * 2) * 7 + (i % 3 - 1) * 9), y = Math.round(Y + 32 - a * 18), k = ['#ffe08a', '#f2a0b8', '#a8dce8'][i % 3];
      r(c, x + 2, y - 5, 1, 6, k); r(c, x, y, 3, 2, k); r(c, x + 3, y - 5, 2, 1, k); r(c, x + 4, y - 4, 1, 1, k);
    }
  },
};

const stamps = new Map();
function stamp(art, season) {
  const k = `${art}-${season}`;
  if (stamps.has(k)) return stamps.get(k);
  const d = CURIOS[art], b = curioBrush(art, season), cv = Object.assign(document.createElement('canvas'), { width: b.w, height: d.tall });
  b.paint(cv.getContext('2d'), 0, 0);
  stamps.set(k, cv);
  return cv;
}
// How many tiles wide each picture is (as data/vignettes.js w).
const WIDE = { stonehead: 2, orchids: 2, turtle: 2, oldbones: 5, digtent: 3, bone: 3, wall: 2, coach: 3, swing: 2, longtable: 3, skittles: 2, arch: 3, bandstand: 3, castle: 2, boatshed: 4, nets: 2, rowboat: 2, parasol: 2, bonfire: 3, wreck: 5, rockpool: 2, lighthouse: 2 };
export function curioBrush(art, season) {
  const d = CURIOS[art], b = new Brush((WIDE[art] || 1) * T + 8, d.tall);
  d.draw(b, season);
  if (season === 'Winter' && d.snow !== 0) b.snow(d.snow || 2);
  return b.outline();
}
// Draws a sight whose first tile's top left is (x, y).
export function drawCurio(c, art, x, y, season) {
  const X = x - 4, Y = y + T - CURIOS[art].tall;
  c.drawImage(stamp(art, season), X, Y);
  LIVE[art]?.(c, X, Y, season);
}
