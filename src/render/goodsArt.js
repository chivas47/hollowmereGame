// 223: a picture of its own for every dish, drink and snack, every tackle and every book. Each is drawn into a 16 x 16
// Brush, lit from the upper left, one pixel clear of the edges, where render/itemIcons.js lays its outline.
import { Brush } from './brush.js';

// ---- What things are served in and made of ----
const CHINA = ['#a89b80', '#d8cdb4', '#f1e8d4', '#fffaf0'];
const plate = (b, [d, m, l, w] = CHINA) => b.r(3, 10, 10, 1, w).r(1, 11, 14, 1, l).r(2, 12, 12, 1, m).r(4, 13, 8, 1, d);
// A bowl: tones [dark, mid, light], what is in it [dark, light].
const bowl = (b, [d, m, l], [s, S]) => b.r(4, 5, 8, 1, l).r(2, 6, 12, 2, l).r(4, 6, 8, 1, s).r(3, 7, 10, 1, S).r(2, 8, 12, 1, l)
  .r(2, 9, 12, 1, m).r(3, 10, 10, 1, m).r(3, 11, 10, 1, d).r(5, 12, 6, 1, d).r(3, 9, 1, 2, l);
const pan = (b) => b.ball(6.5, 8.5, 5.5, 4.5, ['#24262c', '#30333a', '#3b3f47', '#565b66']).ball(6.5, 8, 4.3, 3.2, ['#1c1e23', '#24262c']).r(11, 10, 4, 2, '#7a4a2c').r(11, 10, 4, 1, '#a8703f');
const dish = (b, [d, m, l]) => b.r(2, 8, 12, 5, m).r(2, 8, 12, 1, l).r(3, 12, 10, 1, d).r(1, 8, 1, 2, m).r(14, 8, 1, 2, m);   // an oven dish with ears
const steam = (b, x, y) => b.dots([[x, y], [x + 1, y - 1], [x, y - 2], [x + 3, y], [x + 4, y - 1], [x + 3, y - 2]], '#dfe8ea');
const glass = (b, c, lit) => b.r(4, 4, 8, 1, '#dbe8ee').r(4, 5, 8, 8, c).r(5, 13, 6, 1, '#a9c4d4').r(4, 5, 1, 8, '#dbe8ee').r(11, 5, 1, 8, '#a9c4d4').r(6, 6, 1, 5, lit);
const RED = ['#8a2a22', '#c23f35', '#e2675a', '#f7a596'], GREEN = ['#2f6a34', '#4a8f42', '#6fb552', '#a4d87a'], GOLD = ['#a8691f', '#d9983a', '#f0c05a', '#fbe49a'];
const CRUST = ['#7a4a22', '#a9702f', '#cf9848', '#ecc67c'], ORANGE = ['#a84f1a', '#d9742a', '#f09a45', '#fbc47c'], CREAM = ['#c9b78e', '#e8dab4', '#f7eed2', '#fffaf0'];
const BROWN = ['#4a2c1c', '#6e4429', '#8f5d39', '#b88458'], FISH = ['#4a6474', '#6f8fa0', '#9dbac6', '#d2e4ea'], PURPLE = ['#5a2350', '#87386f', '#b0578f', '#d98cb8'];
const piece = (b, x, y, rx, ry, tones, gap = '#4a2a16') => b.ball(x, y, rx + 0.9, ry + 0.9, [gap]).ball(x, y, rx, ry, tones);   // one of several, a dark line round it
const cap = (b, x, y) => piece(b, x + 1, y + 1, 2.2, 1.5, ['#a8693f', '#d09a66', '#ecc79a'], '#1c1e23').r(x, y + 3, 2, 1, '#f1e8d4');   // a mushroom

const DISH = {
  friedegg: (b) => pan(b).ball(6.5, 8, 4, 2.8, ['#d8d2c2', '#f4f0e4', '#ffffff']).ball(6.6, 7.8, 1.7, 1.4, GOLD),
  omelet: (b) => plate(b.ball(8, 9, 5.8, 4.4, GOLD)).r(3, 9, 10, 1, '#d9983a').r(4, 8, 8, 1, '#fbe49a').r(3, 10, 10, 1, '#a8691f').dots([[6, 6], [9, 7], [11, 7]], '#4a8f42').dots([[8, 6], [5, 7]], '#e2675a'),
  salad: (b) => bowl(b, ['#7a4a2c', '#a8703f', '#cf9a62'], GREEN).leaves([[4.5, 5.5, 2.4], [11, 5.5, 2.4], [8, 4.2, 3]], GREEN, 3).r(6, 6, 2, 1, '#f7eed2').r(10, 4, 1, 2, '#f7eed2'),
  hashbrown: (b) => piece(piece(piece(plate(b), 11, 9, 2.6, 1.7, CRUST), 5, 9, 2.8, 1.7, CRUST), 8, 5.6, 3.2, 1.9, CRUST).dots([[7, 5], [4, 9], [11, 8]], '#fbe49a').dots([[9, 6], [6, 9], [12, 9]], '#7a4a22'),
  pancakes: (b) => { plate(b); for (const y of [9, 7, 5]) b.r(3, y, 10, 2, '#cf9848').r(3, y, 10, 1, '#ecc67c').r(4, y + 1, 9, 1, '#a9702f'); return b.r(4, 4, 8, 1, '#ecc67c').r(5, 4, 6, 1, '#a8591f').r(10, 5, 1, 4, '#a8591f').r(5, 5, 1, 2, '#a8591f').r(7, 3, 3, 2, '#fbe49a').r(7, 4, 3, 1, '#f0c05a'); },
  bread: (b) => b.ball(8, 8.5, 6.6, 4.4, CRUST).r(3, 11, 10, 1, '#7a4a22').line(5, 6, 4, 9, '#f7e3b4').line(8, 5, 7, 9, '#f7e3b4').line(11, 6, 10, 9, '#f7e3b4'),
  bakedfish: (b) => plate(b).ball(6.8, 8.6, 4.8, 2.6, CRUST).dots([[11, 8], [12, 7], [13, 6], [12, 8], [13, 7], [12, 9], [13, 10], [13, 9]], '#a9702f').dot(4, 8, '#2a1a10').line(6, 7, 6, 9, '#7a4a22').line(8, 7, 8, 9, '#7a4a22').r(7, 11, 3, 1, '#f0dc5a').dots([[3, 11], [4, 11]], '#4a8f42'),
  medley: (b) => bowl(b, ['#3f5a6a', '#5a7d90', '#8fb2c2'], ['#7a3a2a', '#a8492f']).ball(5.4, 5.6, 2, 1.8, RED).ball(10.4, 5.6, 2, 1.8, PURPLE).ball(8, 4.5, 2, 1.8, RED).dots([[7, 6], [12, 6], [9, 3], [4, 7]], '#6fb552'),
  pizza: (b) => b.ball(8, 8, 6.6, 6, CRUST).ball(8, 8, 5.2, 4.6, ['#c23f35', '#d9523f']).dots([[5, 6], [6, 6], [9, 5], [10, 5], [7, 8], [8, 8], [11, 8], [4, 9], [5, 9], [9, 11], [10, 11], [7, 11]], '#fbe49a').dots([[5, 7], [10, 6], [8, 9], [11, 9], [9, 10]], '#f0c05a').dots([[7, 5], [10, 9], [6, 10]], '#4a8f42'),
  pottage: (b) => bowl(b, ['#4a3a34', '#66514a', '#8f7568'], ['#d9742a', '#f09a45']).r(6, 6, 4, 1, '#fffaf0').r(8, 7, 3, 1, '#fbe0b4').dot(5, 7, '#4a8f42'),
  honeycarrot: (b) => { plate(b); for (const [x, y] of [[3, 9], [5, 7], [4, 5]]) b.r(x, y, 7, 2, '#f09a45').r(x, y, 6, 1, '#fbc47c').r(x + 7, y, 1, 1, '#d9742a').r(x + 2, y + 1, 1, 1, '#d9742a').r(x - 2 + (x < 3 ? 1 : 0), y, 2, 2, '#6fb552').dot(x - 1, y + 1, '#4a8f42'); return b.dots([[9, 11], [10, 11], [12, 11]], '#f0c05a'); },
  biscuit: (b) => piece(piece(b, 10.4, 5.4, 3.4, 3.2, CRUST), 5.6, 9.8, 3.6, 3.3, CRUST).dots([[4, 8], [6, 9], [4, 11], [7, 11], [10, 4], [12, 6], [9, 3]], '#fffaf0'),
  brooksoup: (b) => bowl(b, ['#2f5f72', '#4585a0', '#7fbdd0'], ['#c9b78e', '#e8dab4']).r(6, 4, 2, 3, '#6f8fa0').dots([[4, 2], [5, 3], [8, 2], [8, 3], [6, 3], [7, 3], [5, 2]], '#9dbac6').dots([[10, 7], [4, 7], [11, 6]], '#4a8f42'),
  embereel: (b) => { plate(b); const way = [[4, 4], [6, 4], [8, 4], [10, 4], [11, 5], [11, 6], [9, 7], [7, 7], [5, 7], [4, 8], [4, 9], [6, 10], [8, 10], [10, 10], [12, 10]]; for (const [x, y] of way) b.r(x - 1, y - 1, 3, 3, '#5a1a16'); for (const [x, y] of way) b.r(x - 1, y, 3, 1, '#c23f35').r(x - 1, y - 1, 2, 1, '#e2675a'); return b.r(2, 3, 3, 2, '#e2675a').dot(3, 3, '#1c1712').dots([[7, 4], [10, 7], [6, 7], [8, 10], [11, 10]], '#fbc47c').dots([[13, 8], [13, 7], [12, 7]], '#6fb552'); },
  thymetea: (b) => steam(b, 5, 4).r(3, 6, 9, 1, '#fffaf0').r(4, 6, 7, 1, '#8fae4a').r(3, 7, 9, 3, '#f1e8d4').r(4, 10, 7, 1, '#d8cdb4').r(12, 7, 2, 1, '#f1e8d4').r(13, 8, 1, 1, '#d8cdb4').r(12, 9, 1, 1, '#d8cdb4').r(2, 12, 11, 1, '#f1e8d4').r(4, 11, 7, 1, '#a89b80').r(6, 8, 3, 1, '#6fb552'),
  cheesybroc: (b) => plate(b).r(4, 8, 2, 3, '#a4d87a').r(8, 8, 2, 3, '#a4d87a').r(11, 8, 1, 3, '#a4d87a').leaves([[4.6, 6.6, 2.6], [11.2, 6.6, 2.4], [8, 4.8, 3]], GREEN, 5).r(6, 4, 5, 1, '#fbe49a').r(5, 6, 6, 1, '#f0c05a').r(5, 7, 1, 2, '#f0c05a').r(9, 7, 1, 3, '#f0c05a').r(11, 5, 1, 2, '#f0c05a'),
  stuffing: (b) => dish(b, ['#2f5a5a', '#437f7d', '#74aeaa']).leaves([[4.6, 7, 2.3], [11.2, 7, 2.3], [8, 5.6, 3]], CRUST, 7).r(2, 9, 12, 1, '#74aeaa').dots([[5, 6], [8, 4], [10, 7], [7, 7], [12, 7]], '#c23f35').dots([[6, 5], [9, 6], [4, 8]], '#4a8f42'),
  fortune: (b) => plate(b).ball(5.6, 8.8, 3.6, 2, FISH).dots([[9, 8], [10, 7], [10, 10], [9, 9]], '#6f8fa0').dot(3, 8, '#1c1712').r(11, 7, 1, 4, '#2f6a34').ball(9.8, 4.4, 1.3, 1.3, GREEN).ball(12.4, 4.4, 1.3, 1.3, GREEN).ball(9.8, 6.8, 1.3, 1.3, GREEN).ball(12.4, 6.8, 1.3, 1.3, GREEN),
  honeycake: (b) => plate(b).r(4, 5, 9, 6, '#ecc67c').r(4, 7, 9, 1, '#fffaf0').r(4, 9, 9, 2, '#cf9848').r(4, 9, 9, 1, '#fffaf0').r(4, 4, 9, 2, '#d9983a').r(5, 4, 6, 1, '#fbe49a').r(5, 6, 1, 2, '#d9983a').r(8, 6, 1, 3, '#d9983a').r(11, 6, 1, 1, '#d9983a').r(7, 2, 2, 2, '#f0c05a').dot(7, 2, '#fbe49a'),
  rootbake: (b) => dish(b, ['#7a2f22', '#a8452f', '#d97a58']).r(3, 6, 10, 2, '#f09a45').r(4, 5, 8, 1, '#fbc47c').r(3, 7, 10, 1, '#d9742a').dots([[5, 5], [8, 6], [11, 6], [6, 7]], '#7a4a22').dots([[7, 5], [10, 5], [4, 6]], '#f7eed2').dots([[9, 6], [5, 6]], '#4a8f42'),
  fieldlunch: (b) => b.r(2, 9, 12, 4, '#c23f35').r(2, 9, 12, 1, '#e2675a').dots([[3, 10], [5, 10], [7, 10], [9, 10], [11, 10], [13, 10], [4, 11], [6, 11], [8, 11], [10, 11], [12, 11], [3, 12], [5, 12], [7, 12], [9, 12], [11, 12]], '#fffaf0').ball(5, 7.6, 3, 2, GOLD).ball(10.8, 6.8, 2.4, 2.4, ['#a98aa8', '#e0c8dc', '#fbf4f8']).r(9, 5, 4, 1, '#b0578f').r(10, 2, 1, 3, '#4a8f42').r(12, 3, 1, 2, '#6fb552'),
  quarrysnack: (b) => b.r(4, 8, 8, 1, '#dbe8ee').r(5, 9, 6, 2, '#f09a45').r(5, 9, 1, 3, '#dbe8ee').r(10, 9, 1, 3, '#a9c4d4').r(6, 11, 4, 1, '#d9742a').r(7, 12, 2, 1, '#a9c4d4').r(5, 13, 6, 1, '#dbe8ee').ball(8, 6.4, 3.8, 2, ORANGE).ball(8, 4.2, 2.4, 1.7, CREAM).dot(8, 2, '#c23f35').dots([[6, 6], [10, 7]], '#fbe49a'),
  netstew: (b) => b.r(6, 2, 2, 4, '#6f8fa0').dots([[4, 1], [5, 2], [8, 2], [9, 1], [5, 1], [8, 1]], '#9dbac6').r(3, 5, 10, 1, '#8a909a').r(3, 6, 10, 1, '#cf9848').r(3, 7, 10, 5, '#4a4e58').r(3, 7, 10, 1, '#6d727e').r(4, 8, 1, 3, '#8a909a').r(4, 12, 8, 1, '#30333a').r(1, 8, 2, 1, '#6d727e').r(13, 8, 2, 1, '#6d727e').dots([[10, 5], [4, 6], [11, 6]], '#f09a45').dot(9, 6, '#4a8f42'),
  crawlersteak: (b) => { plate(b).ball(7.4, 8, 5.4, 3, ['#6e3a22', '#a05a34', '#c07848', '#d9986a']); for (const x of [6, 10]) b.line(x, 6, x - 2, 9, '#4a2416'); return b.r(11, 4, 1, 3, '#fffaf0').r(12, 3, 2, 1, '#fffaf0').dots([[13, 4], [10, 7]], '#d8cdb4').dots([[3, 11], [4, 11], [12, 10]], '#4a8f42'); },
  lampbroth: (b) => bowl(b, ['#2a2540', '#403a60', '#6a6296'], ['#f0c05a', '#fbe49a']).r(6, 6, 2, 1, '#fffaf0').ball(10, 5.4, 1.8, 1.2, BROWN).dots([[5, 3], [6, 2], [8, 3], [9, 2]], '#fbe49a').dots([[7, 10], [8, 10], [7, 11], [8, 11]], '#f0c05a'),
  wrapfish: (b) => { for (let i = 0; i < 8; i++) b.r(3 + i, 11 - i, 4, 2, i % 3 ? '#ecc67c' : '#cf9848').dot(3 + i, 11 - i, '#f7e3b4').dot(6 + i, 12 - i, '#a9702f'); return b.r(10, 2, 4, 3, '#6fb552').r(11, 2, 2, 2, '#fffaf0').dots([[10, 3], [13, 4]], '#e2675a').r(2, 11, 4, 2, '#fffaf0').r(3, 10, 4, 1, '#f1e8d4').r(4, 9, 4, 1, '#d8cdb4'); },
  trailbun: (b) => b.ball(8, 6, 5.6, 3.6, CRUST).r(2, 7, 12, 1, '#6fb552').dots([[3, 8], [7, 8], [11, 8]], '#4a8f42').r(3, 8, 10, 1, '#f09a45').r(2, 9, 12, 1, '#8f5d39').r(3, 10, 10, 2, '#cf9848').r(3, 10, 10, 1, '#ecc67c').r(4, 12, 8, 1, '#7a4a22').dots([[6, 4], [9, 3], [11, 5], [8, 5]], '#fffaf0'),
  feast: (b) => plate(b, ['#a8691f', '#d9983a', '#f0c05a', '#fbe49a']).ball(8, 7.6, 4, 3.4, CRUST).leaves([[3.6, 9, 2], [12.4, 9, 2]], GREEN, 9).r(11, 5, 2, 1, '#cf9848').r(12, 4, 2, 1, '#fffaf0').dots([[3, 7], [5, 10], [10, 10], [13, 7], [7, 10]], '#c23f35').dots([[4, 7], [12, 7]], '#a4d87a').dots([[6, 5], [7, 5]], '#fbe49a'),
  flatcake: (b) => { for (const y of [10, 8, 6]) b.ball(8, y, 6, 2.6, ['#c98f2c', '#e2b04a', '#f2cf72', '#fbe8a8']); return b.dots([[5, 5], [9, 6], [11, 5], [7, 7], [4, 6]], '#a8691f'); },
  slices: (b) => { b.r(1, 10, 14, 2, '#a8703f').r(1, 10, 14, 1, '#cf9a62').r(2, 12, 2, 1, '#7a4a2c').r(12, 12, 2, 1, '#7a4a2c'); for (const x of [2, 5, 8]) b.r(x + 1, 6, 3, 1, '#fbc4b4').r(x, 7, 4, 3, '#f09a86').r(x, 7, 1, 3, '#fbc4b4').line(x + 2, 7, x + 1, 9, '#fff0e8').r(x + 3, 8, 1, 2, '#c8604e'); return b.ball(12.6, 8.6, 1.3, 1.3, GREEN); },
  skillet: (b) => { pan(b); cap(b, 3, 5); cap(b, 8, 5); return cap(b, 5, 8).dots([[10, 9], [3, 9]], '#4a8f42'); },
  tonic: (b) => b.r(7, 1, 2, 2, '#8a5a32').r(6, 3, 4, 1, '#dbe8ee').r(7, 4, 2, 1, '#a9c4d4').r(5, 5, 6, 8, '#4fae6a').r(4, 6, 8, 7, '#4fae6a').r(4, 6, 1, 6, '#a4e8b0').r(11, 6, 1, 7, '#2f7a48').r(5, 13, 6, 1, '#2f7a48').r(5, 7, 6, 5, '#fffaf0').dots([[8, 7], [7, 8], [8, 8], [6, 9], [7, 9], [8, 9], [9, 9], [8, 10], [7, 10], [7, 11]], '#d9742a'),
  triplebrew: (b) => b.r(7, 2, 2, 1, '#cf9848').r(5, 3, 6, 1, '#6f9a5a').ball(8, 8, 4.8, 4.4, ['#3a5a34', '#507a44', '#6f9a5a', '#a4c88a']).r(5, 4, 6, 1, '#3a5a34').line(12, 8, 14, 5, '#507a44').line(13, 8, 14, 6, '#3a5a34').r(1, 6, 3, 1, '#6f9a5a').r(1, 7, 1, 3, '#507a44').r(1, 10, 3, 1, '#3a5a34').r(5, 12, 6, 1, '#2a4226').dots([[6, 8], [8, 8], [10, 8], [6, 9], [8, 9], [10, 9]], '#fbe49a'),
  wishfruit: (b) => { const P = ['#6a2f8a', '#9a4fc0', '#c882e4', '#f2c8ff']; b.ball(8, 8.6, 3.6, 3.6, P); for (const [x, y] of [[8, 4], [8, 5], [3, 7], [4, 7], [12, 7], [13, 7], [5, 12], [5, 11], [11, 12], [11, 11]]) b.r(x - (y < 6 ? 1 : 0), y, y < 6 ? 2 : 1, 1, x < 8 || y < 6 ? P[2] : P[1]); return b.dots([[2, 7], [4, 8], [4, 13], [12, 8], [12, 13]], P[1]).r(8, 2, 1, 2, '#4a8f42').r(9, 1, 3, 2, '#6fb552').dot(9, 2, '#4a8f42').dots([[7, 7], [6, 8]], '#ffffff').dots([[2, 3], [13, 4], [13, 10]], '#fbe49a'); },
  cider: (b) => steam(b, 6, 4).r(3, 5, 8, 9, '#a8703f').r(3, 5, 1, 9, '#cf9a62').r(10, 5, 1, 9, '#7a4a2c').r(6, 6, 1, 8, '#8a5a32').r(3, 7, 8, 1, '#868d9c').r(3, 12, 8, 1, '#5c6270').r(4, 5, 6, 1, '#e2a63c').r(4, 4, 6, 1, '#fbe49a').r(11, 7, 2, 1, '#a8703f').r(12, 8, 1, 3, '#a8703f').r(11, 11, 2, 1, '#7a4a2c'),   // 458: a mug at the Frostlight stall
  // the picture house's counter
  popcorn: (b) => { b.leaves([[5, 5, 2.4], [11, 5, 2.4], [8, 3.8, 2.6]], ['#d9b45a', '#f0d68a', '#fbf0c4', '#fffdf0'], 4); for (let x = 3; x < 13; x++) b.r(x, 7, 1, x < 5 || x > 10 ? 5 : 7, (x >> 1) % 2 ? '#c23f35' : '#fffaf0'); return b.r(4, 12, 1, 1, '#fffaf0').r(11, 12, 1, 1, '#c23f35'); },
  pretzel: (b) => { const D = '#7a3f1c', M = '#a8622c', L = '#d9954e'; for (const [x, y, w, h] of [[3, 4, 3, 2], [10, 4, 3, 2], [2, 5, 2, 4], [12, 5, 2, 4], [3, 9, 2, 2], [11, 9, 2, 2], [4, 11, 8, 2], [6, 5, 2, 2], [8, 5, 2, 2], [7, 7, 2, 2], [5, 9, 2, 2], [9, 9, 2, 2]]) b.r(x, y, w, h, M).r(x, y, w, 1, L).dot(x + w - 1, y + h - 1, D); return b.dots([[4, 5], [12, 6], [3, 7], [6, 12], [9, 11], [7, 8], [11, 10]], '#fffaf0'); },
  floss: (b) => b.leaves([[5.4, 6, 3.2], [10.6, 6, 3.2], [8, 4.6, 3.4], [8, 7.6, 3]], ['#c05a8a', '#e88fb4', '#f7b8d2', '#ffe0ee'], 2).r(7, 10, 2, 4, '#f1e8d4').r(8, 10, 1, 4, '#c9b78e'),
  toffee: (b) => b.r(7, 1, 2, 4, '#e8dab4').r(8, 1, 1, 4, '#c9b78e').ball(8, 8.6, 5, 4.6, RED).r(5, 6, 2, 2, '#ffe0d8').r(4, 12, 8, 1, '#d9983a').r(5, 13, 6, 1, '#a8691f').dots([[6, 11], [9, 12], [10, 11]], '#d9983a'),
  icedtea: (b) => glass(b, '#b98a3a', '#e2c07a').r(7, 5, 3, 2, '#e8f4f8').r(6, 8, 2, 2, '#e8f4f8').r(9, 9, 2, 2, '#d2e4ea').line(10, 1, 9, 4, '#e2675a').r(4, 2, 3, 2, '#6fb552').dot(7, 3, '#4a8f42').dot(5, 1, '#a4d87a'),
  fizz: (b) => glass(b, '#e2a63c', '#fbe49a').r(4, 3, 8, 2, '#fffaf0').r(5, 2, 5, 1, '#fffaf0').dots([[7, 7], [9, 9], [6, 11], [9, 6], [8, 11], [10, 11]], '#fffaf0').r(11, 2, 3, 3, '#f0dc5a').dot(12, 3, '#fffaf0'),
  fruitcup: (b) => glass(b, '#f2d2c0', '#fffaf0').ball(6, 4.4, 1.9, 1.9, RED).ball(10, 4.4, 1.9, 1.9, GREEN).ball(8, 3.4, 1.8, 1.8, ORANGE).ball(6.4, 8, 1.6, 1.6, PURPLE).ball(9.6, 8.4, 1.6, 1.6, GOLD).ball(7, 11, 1.6, 1.4, GREEN).ball(10, 11.4, 1.2, 1.2, RED),
  nutmix: (b) => b.r(4, 7, 8, 7, '#d8c49a').r(4, 7, 1, 7, '#f1e2bc').r(11, 7, 1, 7, '#a89066').r(4, 6, 1, 1, '#f1e2bc').r(6, 6, 1, 1, '#d8c49a').r(9, 6, 1, 1, '#d8c49a').r(11, 6, 1, 1, '#a89066').ball(5.4, 5, 1.9, 1.7, BROWN).ball(10.4, 5, 1.9, 1.7, CRUST).ball(8, 3.8, 2, 1.8, CRUST).r(6, 9, 4, 3, '#8f5d39').r(7, 9, 1, 2, '#b88458'),
};

// ---- Tackle ----
const line = (b, to) => b.r(8, 1, 1, to, '#e8e0d0');
const hook = (b, x, y) => b.r(x, y, 1, 3, '#9aa3ab').dots([[x - 1, y + 3], [x - 2, y + 2]], '#c9d1d8').dots([[x + 1, y + 3], [x + 2, y + 2]], '#6d7680');
const TACKLES = {
  spinner: (b) => hook(line(b, 3), 8, 10).ball(8, 7, 2.6, 4, ['#7a8590', '#a9b4bd', '#d6dee4', '#ffffff']).r(8, 3, 1, 1, '#e9c46a').r(9, 7, 1, 2, '#c23f35'),
  corkbob: (b) => line(b, 4).r(6, 4, 5, 8, '#cf9a62').r(5, 5, 7, 6, '#cf9a62').r(6, 4, 1, 7, '#ecc79a').r(11, 5, 1, 6, '#8f5d39').r(6, 11, 5, 1, '#8f5d39').r(5, 7, 7, 2, '#c23f35').r(5, 7, 2, 1, '#e2675a').dots([[8, 5], [10, 6], [7, 10], [9, 10]], '#8f5d39').r(8, 12, 1, 2, '#e8e0d0'),
  trapbob: (b) => { line(b, 3); b.ball(8.4, 7.6, 3.6, 3.6, ['#8a4a22', '#c8743a', '#e29a62', '#f7c8a0']); for (const x of [5, 8, 11]) b.r(x, 4, 1, 8, '#4a4e58'); return b.r(5, 3, 7, 1, '#6d727e').r(5, 11, 7, 1, '#4a4e58').dots([[4, 12], [6, 12], [8, 12], [10, 12], [12, 12], [4, 13], [8, 13], [12, 13]], '#a9b4bd'); },
  leadbob: (b) => line(b, 4).r(7, 3, 3, 1, '#a9b4bd').r(7, 4, 3, 2, '#7a8088').ball(8.4, 9, 3.6, 4.2, ['#3a3f46', '#555b64', '#777e88', '#a9b0ba']).r(8, 13, 1, 1, '#3a3f46'),
  treasurer: (b) => line(b, 3).r(4, 3, 9, 3, '#d9983a').r(4, 3, 9, 1, '#fbe49a').r(4, 6, 3, 5, '#d9983a').r(10, 6, 3, 5, '#a8691f').r(4, 6, 1, 5, '#fbe49a').r(4, 11, 3, 2, '#f1f4f6').r(10, 11, 3, 2, '#c9d1d8').ball(8.5, 9, 1.4, 1.8, ['#2f8a86', '#5cc8c0', '#c8fff8']),
};

// ---- Books: a cover of its own colour with its subject on it; the power books have gold corners and a clasp ----
const X = { G: '#5da34a', g: '#a4d87a', Y: '#f0c05a', y: '#fbe49a', B: '#69aedb', W: '#fffaf0', K: '#2a2230', S: '#c9d1d8', s: '#8a939c', R: '#d9523f', T: '#a8703f', O: '#f09a45' };
const COVERS = {
  bk_farming: ['#8a5a2c', ['..y..', '.yYy.', '.GYG.', '..G..', '..G..']],
  bk_foraging: ['#2f5a3a', ['.OOO.', 'OWOOO', '.WWW.', '..W..', '..W..']],
  bk_fishing: ['#2f5a86', ['.....', 'S..SS', '.SSSK', 'S..SS', '.....']],
  bk_mining: ['#5a5650', ['.SSS.', 'S.T.S', '..T..', '..T..', '..T..']],
  bk_ranching: ['#a84f3a', ['.WWW.', 'WWWWK', 'WWWWK', '.WWW.', '.K.K.']],
  bk_combat: ['#7a2430', ['..S..', '..S..', '..S..', '.YYY.', '..T..']],
  bk_stars: ['#2a2a5e', ['..y..', '.yyy.', 'yyWyy', '.yyy.', 'y...y']],
  pw_tailwind: ['#5a9aa8', ['.WW..', '...W.', 'WWWW.', '.....', '.WWWW'], true],
  pw_blaster: ['#a8562a', ['...Oy', '..T..', '.KKK.', 'KSKKK', '.KKK.'], true],
  pw_woodsman: ['#4a3a26', ['.TSS.', '.TSS.', '.TS..', '.T...', '.T...'], true],
  pw_bestiary: ['#4a2a5e', ['K...K', 'KKKKK', 'KRKRK', 'KKKKK', '.W.W.'], true],
  pw_kitchen: ['#d8a83a', ['.WWW.', 'WWWWW', '.WWW.', '.WWW.', '.RRR.'], true],
};
const mix = (c, k) => '#' + [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
const book = ([c, mark, power]) => (b) => {
  b.r(3, 2, 10, 12, c).r(3, 2, 1, 12, mix(c, -0.35)).r(4, 2, 9, 1, mix(c, 0.35)).r(4, 13, 9, 1, mix(c, -0.35)).r(13, 3, 1, 10, '#f4ead2').r(13, 12, 1, 1, '#c9bca0').r(5, 4, 1, 8, mix(c, -0.15));
  mark.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') b.dot(7 + i, 5 + j, X[ch]); }));
  if (power) b.dots([[4, 2], [5, 2], [4, 3], [12, 2], [11, 2], [12, 3], [4, 13], [5, 13], [4, 12], [12, 13], [11, 13], [12, 12]], '#f0c05a').r(12, 7, 2, 2, '#fbe49a');
  return b;
};

export const GOODS = { ...DISH, ...TACKLES, ...Object.fromEntries(Object.entries(COVERS).map(([k, c]) => [k, book(c)])) };
// A thing's picture as a 16 x 16 Brush, or null when it has none here.
export const goodsPicture = (key) => { if (!Object.hasOwn(GOODS, key)) return null; const b = new Brush(16, 16); GOODS[key](b); return b; };
