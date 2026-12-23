// 229: chalkboards, b the inside of the slate, and the words on shop signs.
import { centred, route } from './parts.js';

// ---- Chalkboards: the inside of the slate ----
const CHALK = '#e8ece0', DUST = '#8aa094';
export const BOARDS = {
  stars(b, w, h) { centred(b, w, 1, 'STARS', CHALK); b.ball(6, 15, 3.4, 3.4, [DUST]).ball(8, 14, 3, 3, ['#2f4a3a']); for (const [x, y] of [[14, 9], [20, 11], [24, 16], [17, 17]]) b.r(x - 1, y, 3, 1, CHALK).r(x, y - 1, 1, 3, CHALK); route(b, [[14, 9], [20, 11], [24, 16], [17, 17], [14, 9]], DUST, 1); b.r(3, 21, 21, 1, CHALK).r(3, 20, 1, 3, CHALK).r(23, 20, 1, 3, CHALK).r(11, 23, 6, 1, DUST); },
  rivers(b, w, h) { centred(b, w, 1, 'RIVERS', CHALK); for (const x of [6, 12]) b.line(x - 3, 12, x, 8, DUST).line(x, 8, x + 3, 12, DUST); route(b, [[9, 12], [13, 15], [21, 15], [27, 19], [38, 19]], '#8ad0f0'); route(b, [[9, 13], [13, 16], [21, 16], [27, 20], [38, 20]], '#8ad0f0'); route(b, [[24, 9], [22, 12], [23, 16]], '#8ad0f0'); b.ball(38, 19, 3.6, 3, ['#5a9cc0']).r(16, 18, 5, 1, CHALK).r(29, 14, 7, 1, CHALK).line(32, 15, 32, 17, CHALK).r(3, 20, 6, 1, DUST); },
  timetable(b, w, h) { for (let i = 0; i < 5; i++) { b.r(1, 1 + i * 2, 3, 1, i === 3 ? '#ffe08a' : DUST).r(6, 1 + i * 2, 4, 1, i === 3 ? '#ffe08a' : DUST); if (i !== 3) b.r(0, 1 + i * 2, w, 1, '#c86a5a').dot(2, 1 + i * 2, DUST).dot(7, 1 + i * 2, DUST); } },
};

// Shop signs: the words cut into the board (up to 11 letters on three tiles), and its wood: [dark, face, lit edge, letters].
export const SIGNS = {
  fenns: { words: "FENN'S", wood: ['#34492f', '#5d7a4a', '#88a870', '#ffe9a8'] },
  anvil: { words: 'THE ANVIL', wood: ['#241c16', '#3f3226', '#6a5844', '#ffb060'] },
  brams: { words: "BRAM'S", wood: ['#4a2e18', '#7a5230', '#a87a4c', '#ffe08a'] },
};
