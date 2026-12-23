// 229: things on pegs, shelves and tool boards: (b, w, h), b the whole piece.
import { Brush } from '../brush.js';
import { CREAM, GOLD, HORN, INK, IRON, RED, box, lay } from './parts.js';

// ---- On pegs, shelves and tool boards: b is the whole piece ----
const rail = (b, w, y = 2) => b.r(1, y, w - 2, 2, '#4a2c18').r(1, y, w - 2, 1, '#8a5a32');
const bridle = (b, x, y, c) => b.r(x + 1, y, 4, 1, c).r(x, y + 1, 1, 7, c).r(x + 5, y + 1, 1, 7, c).r(x, y + 2, 6, 1, c).r(x + 1, y + 6, 4, 1, c).dot(x, y + 7, '#e9e4d0').dot(x + 5, y + 7, '#e9e4d0').r(x + 1, y + 8, 1, 3, c).r(x + 4, y + 8, 1, 3, c).r(x + 2, y + 11, 2, 1, c).r(x + 2, y - 1, 2, 1, INK);
const rope = (b, x, y) => box(b, x, y, 5, 9, '#c9a870').r(x + 1, y + 1, 1, 7, '#e3c890').r(x + 3, y + 1, 1, 7, '#a58450').r(x - 1, y + 3, 7, 2, '#a58450');
const pegboard = (b, w, h) => { b.r(1, 2, w - 2, h - 4, '#a5853e').r(2, 2, w - 4, h - 5, '#c9a35a').r(2, 2, w - 4, 1, '#e3c47a'); for (let y = 4; y < h - 3; y += 3) for (let x = 3; x < w - 3; x += 3) b.dot(x, y, '#b39048'); return b; };
const stick = (b, x, y, n) => b.r(x, y, 2, n, '#6e4626').r(x, y, 1, n, '#b08050');
export const HANGING = {
  beeveil(b, w) { rail(b, w); b.r(2, 5, 8, 1, '#c9a35a').r(4, 3, 4, 2, '#e3c878').r(3, 6, 6, 6, '#8a8a80'); for (let y = 6; y < 12; y++) for (let x = 3; x < 9; x++) if ((x + y) % 2) b.dot(x, y, '#d8d8cc'); b.r(11, 5, 3, 6, CREAM).r(11, 11, 3, 2, '#d8c8a0').r(10, 7, 1, 2, CREAM); },
  oldhat(b, w) { rail(b, w); b.r(4, 5, 8, 4, '#6b5a48').r(5, 4, 6, 1, '#8a7860').r(4, 8, 8, 1, '#3f3226').r(2, 9, 12, 2, '#5a4a3a').r(2, 9, 12, 1, '#8a7860').dot(6, 6, '#8a7860').dot(12, 10, '#3f3226'); },
  waxcoat(b, w) { rail(b, w); b.r(4, 4, 8, 11, '#5c522a').r(4, 4, 7, 10, '#7a6e3a').r(3, 5, 1, 8, '#5c522a').r(12, 5, 1, 8, '#5c522a').r(5, 4, 2, 9, '#988a4c').r(8, 5, 1, 9, '#4a4220').r(5, 10, 2, 2, '#5c522a').r(10, 10, 2, 2, '#5c522a').r(6, 3, 4, 2, '#4a4220').dot(9, 6, GOLD).dot(9, 9, GOLD); },
  showbridle(b, w) { rail(b, w, 1); bridle(b, 3, 3, '#7a4424'); rope(b, 13, 3); bridle(b, 22, 3, '#3a2a24').r(22, 6, 6, 1, '#c8352f').dot(24, 6, GOLD).dot(25, 6, GOLD); },
  scarf(b, w) { rail(b, w); b.r(5, 4, 3, 11, '#b5352a').r(9, 4, 3, 12, '#b5352a').r(5, 4, 7, 2, '#d8584a').r(5, 4, 1, 11, '#d8584a').r(9, 5, 1, 11, '#d8584a'); for (const y of [8, 12]) b.r(5, y, 3, 1, CREAM).r(9, y + 1, 3, 1, CREAM); },
  satchel(b, w) { rail(b, w); b.line(8, 4, 3, 9, '#5c371e').line(8, 4, 13, 9, '#5c371e').r(2, 8, 12, 7, '#6e4626').r(2, 8, 12, 4, '#a5703f').r(2, 8, 12, 1, '#c9955a').r(7, 11, 2, 2, GOLD).r(5, 7, 4, 1, '#fffaf0').r(9, 6, 3, 2, '#fffaf0').dot(10, 7, RED); },
  tack(b, w) { rail(b, w, 1); rail(b, w, 17); bridle(b, 4, 3, '#7a4424'); rope(b, 15, 3); bridle(b, 25, 3, '#3a2a24'); rope(b, 38, 3); rope(b, 5, 19); bridle(b, 15, 19, '#8a5a32'); b.r(26, 19, 10, 4, '#7a4424').r(25, 18, 3, 3, '#9a6238').r(34, 18, 3, 3, '#9a6238').r(28, 23, 1, 5, '#3a2a24').r(27, 28, 3, 1, IRON[2]).r(33, 23, 1, 5, '#3a2a24').r(32, 28, 3, 1, IRON[2]); bridle(b, 39, 19, '#5a3a28'); },
  carvings(b, w, h) {   // a hare, an owl, a very small Hale
    b.r(1, 10, w - 2, 3, '#5a3a20').r(1, 10, w - 2, 1, '#a5753f').r(3, 13, 2, 2, '#4a2c18').r(11, 13, 2, 2, '#4a2c18');
    b.r(1, 7, 4, 3, '#e3bc84').r(1, 4, 3, 3, '#e3bc84').r(1, 1, 1, 3, '#e3bc84').r(3, 1, 1, 3, '#c9955a').dot(2, 5, INK).dot(5, 8, '#fff0d8');
    b.r(6, 4, 4, 6, '#7a4c28').dot(6, 3, '#7a4c28').dot(9, 3, '#7a4c28').r(7, 7, 2, 3, '#b07c48').dot(6, 5, GOLD).dot(9, 5, GOLD).dot(7, 6, '#e3bc84');
    b.r(12, 6, 2, 2, '#e3bc84').r(12, 5, 2, 1, '#8d8a84').r(12, 8, 2, 2, '#4f6b3a').dot(11, 8, '#4f6b3a').dot(14, 8, '#4f6b3a');
  },
  gardentools(b, w, h) {   // two trowels, a dibber, a hand fork, every blade bright
    pegboard(b, w, h);
    for (const [x, k] of [[4, 5], [11, 3]]) { stick(b, x, 3, 4); b.r(x - 1, 7, 4, k, IRON[2]).r(x - 1, 7, 1, k, IRON[3]).r(x, 7 + k, 2, 1, IRON[2]); }
    b.r(17, 3, 4, 1, '#b08050').r(18, 4, 2, 6, '#8a5a32').r(18, 4, 1, 6, '#c9955a').r(18, 10, 2, 2, IRON[3]);
    stick(b, 26, 3, 4); b.r(24, 7, 6, 1, IRON[1]); for (const x of [24, 26, 29]) b.r(x, 8, 1, 5, IRON[3]);
  },
  farmtools(b, w, h) {   // hoes, cans and picks, each with its paper tag
    pegboard(b, w, h); const tag = (x, y) => b.r(x, y, 3, 4, '#fffaf0').dot(x + 1, y, RED).r(x, y + 2, 2, 1, '#8a8078');
    for (const x of [6, 14]) { stick(b, x, 5, 21); b.r(x - 3, 4, 6, 2, IRON[2]).r(x - 3, 4, 6, 1, IRON[3]).r(x - 3, 6, 2, 3, IRON[1]); tag(x + 2, 14); }
    for (const [x, c] of [[23, IRON], [23, HORN]].map(([x, c], i) => [x, c, i])) { const y = c === IRON ? 5 : 17; b.r(x, y + 2, 8, 7, c[1]).r(x, y + 2, 7, 5, c[2]).r(x, y + 2, 1, 5, c[3]).r(x + 1, y, 5, 1, c[1]).dot(x, y + 1, c[1]).dot(x + 6, y + 1, c[1]).line(x + 8, y + 7, x + 11, y + 2, c[1]).r(x + 10, y + 1, 3, 1, c[3]); tag(x + 12, y + 5); }
    for (const x of [44, 56]) { stick(b, x, 7, 19); b.r(x - 4, 5, 10, 2, IRON[2]).r(x - 4, 5, 10, 1, IRON[3]).dot(x - 5, 7, IRON[1]).dot(x + 6, 7, IRON[1]); tag(x + 2, 15); }
  },
  outlinetools(b, w, h) {   // every tool over its own painted outline
    pegboard(b, w, h); const O = '#7a5a28', t = new Brush(w, h);
    stick(t, 7, 7, 17); t.r(3, 5, 10, 4, IRON[2]).r(3, 5, 10, 1, IRON[3]).r(3, 8, 10, 1, IRON[0]);
    t.r(18, 5, 6, 5, '#6e4626').r(20, 7, 2, 2, '#c9a35a'); for (let j = 0; j < 15; j++) t.r(18, 10 + j, 7 - (j >> 2), 1, IRON[2]).dot(18, 10 + j, IRON[3]).dot(24 - (j >> 2), 10 + j, j % 2 ? IRON[0] : IRON[2]);
    t.r(30, 5, 2, 19, '#8a5a32').r(30, 22, 11, 2, IRON[2]).r(30, 5, 1, 19, '#b08050'); t.r(38, 5, 3, 6, '#a5502f').r(38, 5, 1, 6, '#d0784a').r(38, 11, 3, 7, IRON[2]).r(38, 11, 1, 7, IRON[3]);
    t.r(46, 5, 13, 5, '#a5703f').r(46, 5, 13, 1, '#c9955a').r(46, 10, 13, 1, IRON[1]).r(48, 3, 2, 2, '#6e4626').r(56, 3, 2, 2, '#6e4626').r(51, 6, 3, 3, INK); stick(t, 52, 15, 10); t.r(48, 14, 10, 3, '#8a5a32').r(48, 14, 10, 1, '#b08050').r(48, 17, 10, 1, '#5a3a20');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (t.at(x, y)) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) b.dot(x + i, y + j, O);
    lay(b, t, 0, 0);
  },
  shaves(b, w, h) { pegboard(b, w, h); for (const y of [4, 9]) b.r(3, y, 11, 1, '#8a5a32').r(3, y, 2, 2, '#6e4626').r(12, y, 2, 2, '#6e4626').r(7, y, 3, 2, IRON[3]); b.line(17, 4, 21, 9, IRON[3]).line(18, 4, 22, 9, IRON[1]).r(16, 4, 2, 3, '#6e4626').r(22, 8, 2, 3, '#6e4626'); b.r(26, 4, 1, 8, IRON[1]).r(27, 4, 3, 1, IRON[2]).r(27, 9, 3, 1, IRON[2]).r(29, 5, 1, 1, IRON[2]).r(29, 8, 1, 1, '#a5502f'); },
  chisels(b, w, h) { pegboard(b, w, h); b.r(3, 5, 11, 1, '#6e3a22'); [2, 1, 2].forEach((n, i) => b.r(4 + i * 4, 3, 2, 4, i % 2 ? '#a5502f' : '#8a5a32').r(4 + i * 4, 7, n, 5, IRON[3]).dot(4 + i * 4, 12, IRON[1])); b.r(17, 4, 6, 3, '#8a5a32').r(17, 4, 6, 1, '#b08050').r(19, 7, 2, 6, '#6e4626'); b.r(25, 4, 4, 8, '#c8a23a').r(25, 4, 4, 1, '#f0d070').r(26, 7, 2, 2, '#a8f080').dot(26, 7, '#ffffff'); },
  stoppedclock(b) { b.r(4, 3, 8, 11, '#4a2c18').r(5, 3, 6, 10, '#7a4c2a').r(6, 2, 4, 1, '#4a2c18').r(7, 1, 2, 1, '#4a2c18').r(5, 4, 6, 6, '#c8bc98').line(8, 7, 10, 5, INK).r(6, 6, 2, 1, INK).line(5, 9, 7, 7, '#8a8068').r(6, 10, 4, 3, '#1f1812').r(8, 11, 1, 2, '#6a5a30').line(1, 1, 4, 4, '#c8c8c0').line(1, 3, 3, 5, '#a8a8a0'); },
  openclock(b) { b.r(3, 2, 10, 12, '#4a2c18').r(4, 3, 8, 10, '#1f1812').r(3, 2, 10, 1, '#a5703f').ball(6.5, 6, 2.6, 2.6, ['#8a6420', '#c99a3a', '#f0d070']).dot(6, 5, INK).ball(10, 9, 1.8, 1.8, ['#7a4420', '#b87333', '#e0a060']).ball(6, 10.6, 1.4, 1.4, IRON).r(12, 5, 3, 7, '#7a4c2a').r(12, 5, 1, 7, '#a5703f').r(8, 13, 1, 2, '#c99a3a'); },
  barntools(b, w, h) { pegboard(b, w, h); b.line(4, 4, 7, 9, IRON[3]).line(7, 4, 4, 9, IRON[2]).r(3, 10, 2, 2, '#6e4626').r(7, 10, 2, 2, '#6e4626'); b.r(12, 5, 7, 3, '#a5703f').r(12, 5, 7, 1, '#c9955a').r(12, 8, 7, 2, '#e8dcc0'); b.r(22, 6, 7, 6, IRON[1]).r(22, 6, 6, 5, IRON[2]).r(22, 6, 1, 5, IRON[3]).line(22, 5, 25, 3, IRON[3]).line(25, 3, 28, 5, IRON[3]).r(23, 6, 5, 1, '#ffffff'); },
  swords(b, w, h) {   // a long rack: swords and clubs, points up
    for (const y of [4, 11]) b.r(1, y, w - 2, 2, '#3f2616').r(1, y, w - 2, 1, '#8a5a32');
    for (let i = 0, x = 4; x < w - 5; i++, x += 8) {
      if (i % 3 === 2) { b.ball(x + 1, 3.4, 2.6, 3, HORN).r(x, 6, 2, 8, '#6e4626').r(x, 6, 1, 8, '#a5753f').dot(x - 1, 2, IRON[2]).dot(x + 3, 4, IRON[2]); continue; }
      b.r(x, 1, 3, 9, IRON[1]).r(x, 1, 1, 9, IRON[3]).r(x + 1, 0, 1, 10, IRON[2]).r(x - 1, 10, 5, 1, GOLD).r(x + 1, 11, 1, 3, i % 3 ? '#7a2c2c' : '#3a4a6a').dot(x + 1, 14, GOLD);
    }
  },
  cups(b, w, h) {   // open doors: no two cups alike
    b.r(1, 1, w - 2, h - 3, '#4a2c18').r(2, 2, w - 4, h - 5, '#8a5a32').r(1, 1, w - 2, 1, '#c9955a').r(1, h - 2, w - 2, 1, '#1f1812'); const K = [['#c8504a', 4, 5], ['#5f8fb5', 5, 4], ['#e9b43a', 3, 6], ['#6a9a5a', 5, 5], ['#fffaf0', 4, 4], ['#8a5aa8', 3, 5], ['#d0703c', 5, 6], ['#7ab8b0', 4, 5], ['#e2a0b0', 5, 4]];
    for (let j = 0; j < 3; j++) { const y = 10 + j * 9; b.r(3, y - 7, w - 6, 7, '#3f2616').r(3, y, w - 6, 1, '#c9955a'); for (let i = 0; i < 3; i++) { const [k, n, t] = K[j * 3 + i], x = 5 + i * 8; b.r(x, y - t, n, t, k).r(x + n, y - t + 1, 1, 2, k).r(x, y - t, 1, t, '#ffffff'); if ((i + j) % 2) b.r(x, y - 2, n, 1, INK); } }
  },
  medicine(b, w, h) {   // every bottle labelled, every label facing out
    b.r(1, 1, w - 2, h - 3, IRON[1]).r(2, 2, w - 4, h - 5, '#fffaf0').r(1, 1, w - 2, 1, '#ffffff').r(1, h - 2, w - 2, 1, '#1f1812'); const K = ['#8a5a32', '#4a8a5a', '#3f6fb4', '#b8c8cc'];
    for (let j = 0; j < 3; j++) { const y = 10 + j * 9; b.r(3, y - 7, w - 6, 7, '#b8ccd4').r(3, y, w - 6, 1, IRON[0]); for (let i = 0; i < 5; i++) { const x = 4 + i * 5, k = K[(i + j * 2) % 4]; b.r(x, y - 5, 4, 5, k).r(x + 1, y - 7, 2, 2, k).r(x + 1, y - 7, 2, 1, INK).r(x, y - 3, 4, 2, '#ffffff').dot(x + 1, y - 3, RED).dot(x + 2, y - 3, RED); } }
  },
  minerslamp(b) {   // brass and glass, unlit
    b.r(7, 1, 2, 2, IRON[1]).r(5, 3, 1, 3, IRON[1]).r(10, 3, 1, 3, IRON[1]).r(5, 2, 6, 1, IRON[1]).r(5, 5, 6, 2, '#8a6420').r(5, 5, 6, 1, '#e8c060').r(5, 7, 6, 4, '#4a5a64').r(6, 7, 1, 4, '#b8d0dc').r(8, 9, 1, 2, '#1f1812').r(4, 11, 8, 3, '#8a6420').r(4, 11, 8, 1, '#e8c060').r(4, 14, 8, 1, '#4a3418').r(4, 7, 1, 4, '#c99a3a').r(11, 7, 1, 4, '#c99a3a');
  },
};
