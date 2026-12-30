// 229: maps, plans and notices, pinned up on paper: (b, w, h), b the inside of the sheet.
import { rng } from '../../core/random.js';
import { CREAM, GOLD, INK, PAPER, RED, SEPIA, blue, box, hill, route, sheet, writing } from './parts.js';

// ---- Maps, plans and notices: on paper, pinned up ----
const flag = (b, x, y, c = RED) => b.r(x, y - 3, 1, 4, INK).r(x + 1, y - 3, 2, 2, c);
const rose = (b, x, y) => b.r(x, y - 2, 1, 5, SEPIA).r(x - 2, y, 5, 1, SEPIA).dot(x, y - 2, RED);
const LEVELS = [['#8a7a4e', '#5d8a4a'], ['#5a7a80', '#7fc0c8'], ['#8a94a8', '#dfeaf2'], ['#6a4a80', '#c08af0'], ['#4a3038', '#e8602c']];
export const CHARTS = {
  valley(b, w, h) {   // the valley: hills, woods, the mere, the town; some paths inked, most still dotted
    sheet(b, w, h); for (const [x, y] of [[4, 6], [9, 4], [14, 6]]) b.line(x - 3, y + 2, x, y - 2, SEPIA).line(x, y - 2, x + 3, y + 2, SEPIA).dot(x, y - 2, '#ffffff');
    for (const [x, y] of [[4, 14], [7, 16], [3, 18], [8, 13]]) b.ball(x, y, 1.6, 1.6, ['#5d8a4a', '#86b060']);
    b.ball(33, 9, 7, 4.4, ['#5f8fb5']).ball(33, 9, 5.6, 3.2, ['#8ab8d4']); route(b, [[14, 7], [17, 12], [16, 18], [20, 27]], '#5f8fb5');
    for (const [x, y] of [[24, 18], [27, 17], [26, 20]]) b.r(x, y, 2, 2, RED).r(x, y - 1, 2, 1, INK); b.r(10, 22, 3, 2, RED).r(10, 21, 3, 1, INK);
    route(b, [[13, 23], [19, 21], [24, 19]], INK); route(b, [[28, 18], [36, 21], [42, 20]], INK); for (const p of [[[26, 17], [29, 13]], [[11, 21], [7, 17], [5, 9]], [[27, 21], [31, 26]], [[13, 23], [15, 26]]]) route(b, p, '#a08a68', 1);
    rose(b, 39, 24);
  },
  halfhollow(b, w, h) {   // as far as anyone has charted: below it, blank
    sheet(b, w, h); b.r(4, 1, 20, 1, '#5d8a4a').r(12, 1, 4, 2, INK);
    LEVELS.slice(0, 3).forEach(([c, l], i) => { const y = 3 + i * 5; b.r(4, y, 20, 4, c).r(5, y + 1, 7, 2, INK).r(15, y + 1, 8, 2, INK).r(12, y + 2, 3, 1, INK).dot(20, y + 2, l).dot(7, y + 1, l).r(i % 2 ? 6 : 21, y + 3, 1, 2, GOLD); });
    for (let x = 4; x < 24; x += 2) b.dot(x, 19, '#a08a68'); b.r(12, 21, 3, 1, RED).r(14, 22, 1, 1, RED).r(13, 23, 1, 1, RED).dot(13, 25, RED);
  },
  farm(b, w, h) {   // the farmhouse with a gold star over it, crops in rows, the pond, the fence and the gate
    sheet(b, w, h); box(b, 1, 1, w - 2, h - 2, SEPIA).r(9, h - 2, 3, 1, PAPER);
    b.r(10, 8, 1, h - 10, '#c8a870').r(10, 8, 6, 1, '#c8a870');
    b.r(4, 6, 5, 4, CREAM).r(3, 5, 7, 1, RED).r(4, 4, 5, 1, RED).r(5, 3, 3, 1, RED).r(6, 8, 1, 2, INK).r(4, 9, 5, 1, SEPIA);
    b.r(12, 2, 1, 5, '#d89410').r(10, 4, 5, 1, '#d89410').r(11, 3, 3, 3, '#ffc030').dot(12, 4, '#fff4c0');
    for (const y of [3, 5, 7]) { b.r(17, y, 6, 1, '#a5793f'); for (let x = 17; x < 23; x += 2) b.dot(x, y - 1, '#4c8a3a'); }
    b.r(w - 6, 5, 3, 1, '#5f8fb5').r(w - 7, 6, 5, 3, '#5f8fb5').r(w - 6, 9, 3, 1, '#5f8fb5').r(w - 6, 6, 2, 1, '#a8d0e8');
  },
  coast(b, w, h) { sheet(b, w, h, '#bcd8e2'); hill(b, w, h, 7, 5, 6, '#e4d4a0'); hill(b, w, h, 9, 5, 5, '#a4b878'); route(b, [[12, 3], [18, 5], [24, 2]], RED, 1); flag(b, 25, 6); b.ball(20, 9, 2, 1.2, ['#e4d4a0']); },
  soundings(b, w, h) { sheet(b, w, h); b.ball(6, 6, 5, 4, ['#8ab8d4']).ball(6, 6, 3.4, 2.4, ['#5f8fb5']).ball(6, 6, 1.6, 1, ['#3a6a94']).dot(2, 1, INK).dot(6, 6, '#ffffff').dot(9, 10, INK).dot(1, 10, INK).dot(10, 1, RED); },
  watering(b, w, h) {   // a tank on legs, pipes and three spraying arms
    blue(b, w, h); const c = '#e8f2fa'; box(b, 9, 3, 10, 7, c).r(10, 6, 8, 1, '#8ab8e0').r(11, 10, 1, 4, c).r(16, 10, 1, 4, c).r(13, 10, 2, 6, c).r(4, 15, 20, 1, c); for (const x of [4, 13, 23]) { b.r(x, 16, 1, 2, c); for (const [i, j] of [[-2, 1], [0, 2], [2, 1], [-3, 3], [3, 3]]) b.dot(x + i, 18 + j, '#8ad0ff'); }
    for (const x of [3, 8, 13, 18, 23]) b.r(x, 24, 1, 2, '#8ae0a0').dot(x - 1, 24, '#8ae0a0').dot(x + 1, 24, '#8ae0a0'); b.r(2, 3, 5, 1, c).r(2, 5, 4, 1, c).r(21, 6, 5, 1, c).r(19, 6, 2, 1, '#8ab8e0');
  },
  mailroutes(b, w, h) {   // every route in red; the long way past your farm marked twice, in blue
    sheet(b, w, h); route(b, [[13, 11], [4, 4], [14, 3], [23, 5], [13, 11]], RED, 2); route(b, [[4, 13], [13, 11], [23, 13]], RED, 2);
    for (const d of [0, 2]) route(b, [[4 + d, 14], [4 + d, 20 - d], [9, 25 - d], [18, 25 - d], [23 - d, 20 - d], [23 - d, 14]], '#2f5fae');
    for (const [x, y] of [[4, 4], [14, 3], [23, 5], [4, 13], [23, 13], [13, 11]]) b.r(x - 1, y, 3, 2, '#a5703f').r(x - 1, y - 1, 3, 1, INK).dot(x, y - 2, INK);
    b.r(11, 18, 5, 3, '#fffaf0').r(10, 17, 7, 1, RED).r(11, 16, 5, 1, RED).r(13, 19, 1, 2, INK).dot(19, 17, GOLD).dot(18, 18, GOLD).dot(20, 18, GOLD).dot(19, 19, GOLD).dot(19, 18, GOLD);
  },
  outbuildings(b, w, h) {   // a coop, a barn and a well
    blue(b, w, h); const c = '#e8f2fa'; box(b, 2, 5, 9, 6, c).line(1, 5, 6, 1, c).line(6, 1, 11, 5, c).r(4, 8, 2, 3, c).r(8, 7, 2, 1, c); box(b, 16, 4, 13, 7, c).line(15, 4, 18, 0, c).r(18, 0, 9, 1, c).line(26, 0, 29, 4, c).r(20, 6, 5, 5, c).line(20, 6, 24, 10, '#2f5a80').line(24, 6, 20, 10, '#2f5a80'); box(b, 34, 7, 7, 4, c).r(35, 2, 1, 5, c).r(39, 2, 1, 5, c).line(33, 2, 37, 0, c).line(37, 0, 41, 2, c).r(37, 3, 1, 3, '#8ab8e0');
  },
  eyechart(b, w, h) { b.r(0, 0, w, h, '#fbf7ea'); b.r(11, 0, 6, 5, INK).r(13, 1, 4, 1, '#fbf7ea').r(13, 3, 4, 1, '#fbf7ea'); b.r(7, 6, 3, 2, INK).dot(8, 6, '#fbf7ea').r(12, 6, 3, 2, INK).dot(13, 7, '#fbf7ea').r(17, 6, 3, 2, INK).dot(18, 6, '#fbf7ea'); for (let x = 5; x < 23; x += 3) b.r(x, 9, 2, 1, '#5a5048'); for (let x = 4; x < 24; x += 2) b.dot(x, 11, '#8a8078'); },
  notices(b, w, h) {   // lost goat, found goat, a meeting
    b.r(0, 0, w, h, '#b08a5a'); const goat = (x, y) => b.r(x, y, 4, 2, '#6a5a50').r(x + 4, y - 1, 2, 2, '#6a5a50').dot(x + 4, y - 2, INK).r(x, y + 2, 1, 1, '#6a5a50').r(x + 3, y + 2, 1, 1, '#6a5a50'); for (const [x, y, c] of [[1, 1, '#fffaf0'], [10, 0, '#f4e3a4'], [19, 1, '#dcecf4']]) b.r(x, y, 8, 10, c).dot(x + 4, y, RED); goat(2, 4); b.r(2, 8, 6, 1, INK); goat(11, 3); b.r(11, 7, 5, 1, INK).r(11, 9, 3, 1, RED); writing(b, 20, 3, 6, 4, INK, 3);
  },
  hollowmap(b, w, h) {   // the Hollow cut through: five bands down the sheet, its stairs, and Hale's notes in the margin
    sheet(b, w, h); b.r(1, 1, 29, 1, '#5d8a4a').r(3, 0, 2, 1, '#5d8a4a').r(24, 0, 3, 1, '#5d8a4a').r(13, 0, 4, 2, INK).r(12, 0, 1, 2, '#8d8a84').r(17, 0, 1, 2, '#8d8a84');
    LEVELS.forEach(([c, l], i) => {
      const y = 2 + i * 5, R = rng(i * 13 + 4); b.r(1, y, 29, 5, c); if (i) b.r(1, y, 29, 1, '#3a302a');
      b.r(3, y + 1, 9, 3, '#1c1614').r(18, y + 1, 10, 3, '#1c1614').r(12, y + 2, 6, 1, '#1c1614');
      for (let k = 0; k < 5; k++) b.dot(2 + ((R() * 27) | 0), y + 4, l); if (i < 4) for (let j = 0; j < 4; j++) b.r(i % 2 ? 4 : 25, y + 3 + j, 2, 1, j % 2 ? '#8a6a34' : GOLD);
    });
    b.r(5, 4, 4, 2, '#5da34a').r(6, 3, 2, 1, '#8ad068').r(20, 9, 5, 2, '#5fa8b8').r(5, 13, 1, 3, '#dfeaf2').r(8, 13, 2, 3, '#b8ccdc').r(20, 19, 2, 2, '#c08af0').r(23, 18, 1, 3, '#e0b8ff').r(19, 23, 7, 3, '#e8602c').r(21, 23, 3, 2, '#ffd46a');
    b.r(5, 23, 4, 2, CREAM).r(6, 25, 2, 1, CREAM).dot(6, 24, INK).dot(8, 24, INK);
    for (let i = 0; i < 4; i++) b.r(32, 3 + i * 5, 6 + ((i * 5) % 6), 1, SEPIA).r(32, 5 + i * 5, 5 + ((i * 3) % 5), 1, SEPIA);
    b.r(33, 24, 7, 1, RED).r(32, 24, 1, 1, RED).dot(33, 23, RED).dot(33, 25, RED).dot(34, 22, RED).dot(34, 26, RED).r(42, 21, 1, 4, RED).dot(42, 26, RED);   // an arrow at the skull: here be worse
  },
};
