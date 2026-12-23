// 229: things on the floor that are one of a kind: (b, w, h, f), b the piece and UP px above it, f its second colour.
import { GOLD, INK, IRON, RED, route, tone } from './parts.js';

// ---- Things that stand on the floor and are one of a kind: b reaches UP px above the piece; f its second colour ----
export const UP = 12;
const under = (b, w, h) => b.r(1, h - 1, w - 2, 1, '#2a211a');
const plank = (b, x, y, w, n, c = ['#4a2c18', '#7a4c2a', '#a5703f']) => b.r(x, y, w, n, c[1]).r(x, y, w, 1, c[2]).r(x, y + n - 1, w, 1, c[0]);
const bench = (b, w, h) => { under(b, w, h); for (const x of [2, w - 4]) b.r(x, h - 8, 2, 7, '#4a2c18').r(x, h - 8, 1, 7, '#7a4c2a'); return plank(b, 1, h - 13, w - 2, 6); };
const easel = (b, w, h) => b.line(4, h - 9, 2, h - 2, '#6e4626').line(11, h - 9, 13, h - 2, '#6e4626').r(7, h - 25, 2, 23, '#5a3a20').r(1, h - 9, 14, 2, '#a5753f').r(1, h - 8, 14, 1, '#6e4626').r(2, h - 22, 12, 13, '#8a5a32').r(2, h - 22, 12, 1, '#c9955a');
const openBarrel = (b, h, [d, l]) => b.r(1, h - 1, 14, 1, '#2a211a').r(2, h - 13, 12, 12, '#4a2c18').r(3, h - 13, 10, 11, '#8a5a32').r(4, h - 13, 2, 11, '#b8814a').r(8, h - 13, 1, 11, '#6e4626').r(2, h - 10, 12, 1, IRON[1]).r(2, h - 4, 12, 1, IRON[1]).r(3, h - 15, 10, 1, '#b8814a').r(2, h - 14, 12, 2, '#6e4626').r(3, h - 14, 10, 2, d).r(4, h - 14, 4, 1, l);
export const FLOOR = {
  loom(b, w, h) {   // an upright frame, the warp strung on it, the green and ochre mat half way up
    under(b, w, h); for (const x of [2, w - 5]) b.r(x, 1, 3, h - 2, '#6e4626').r(x, 1, 1, h - 2, '#a5753f'); plank(b, 1, 2, w - 2, 3); plank(b, 1, h - 6, w - 2, 3); b.r(6, 5, w - 12, h - 11, '#d8c8a0'); for (let x = 6; x < w - 6; x += 2) b.r(x, 5, 1, h - 11, '#f4ead2');
    const top = 12; for (let y = top; y < h - 6; y++) for (let x = 6; x < w - 6; x++) { const k = Math.abs(((x + 1) % 10) - 5) + Math.abs(((y - top) % 10) - 5); b.dot(x, y, k < 3 ? '#e8d08a' : k < 6 ? '#c8962e' : (x + y) % 2 ? '#4f7a3a' : '#628e48'); } b.r(5, top - 1, w - 10, 1, '#8a5a32').r(24, top - 3, 7, 2, '#6e4626').r(26, top - 3, 3, 1, '#7ab050');
  },
  clockbomb(b, w, h) {   // a clock face, three red sticks, wires, and it is ticking
    under(b, w, h); b.r(3, h - 4, 3, 3, INK).r(w - 6, h - 4, 3, 3, INK); for (let i = 0; i < 3; i++) b.r(4, h - 15 + i * 4, w - 8, 3, '#b8342a').r(4, h - 15 + i * 4, w - 8, 1, '#e86a50').r(4, h - 15 + i * 4, 2, 3, '#e8dcc0').r(w - 6, h - 15 + i * 4, 2, 3, '#e8dcc0'); for (const x of [8, w - 10]) b.r(x, h - 16, 2, 13, '#3a3230');
    b.ball(15.5, h - 11, 7, 7, ['#7a5a20', '#c99a3a', '#f0d070']).ball(15.5, h - 11, 5, 5, ['#fffaf0']).r(15, h - 15, 1, 5, INK).r(15, h - 11, 4, 1, INK).dot(15, h - 7, RED).dot(11, h - 11, RED).dot(20, h - 12, INK).r(11, h - 20, 3, 2, '#c99a3a').r(18, h - 20, 3, 2, '#c99a3a').r(15, h - 20, 2, 2, IRON[2]);
    route(b, [[22, h - 14], [25, h - 18], [27, h - 14]], '#e9c46a'); route(b, [[9, h - 14], [6, h - 18], [5, h - 15]], '#5f8fd5');
  },
  robot(b, w, h) {   // one wheel, a round lamp-eyed head, one arm waving
    b.r(4, h - 1, 8, 1, '#2a211a').ball(7.5, h - 4, 3, 3, ['#1c1614', '#3a3230']).r(7, h - 5, 2, 2, IRON[3]).r(6, h - 8, 4, 2, IRON[0]); b.r(3, h - 15, 10, 8, '#3a6088').r(4, h - 15, 8, 7, '#5f8fb5').r(4, h - 15, 8, 1, '#a0c8e4').r(6, h - 13, 4, 3, INK).dot(7, h - 12, '#8af08a').dot(9, h - 12, '#ff7a4a');
    b.r(4, h - 22, 8, 6, IRON[1]).r(4, h - 22, 7, 5, IRON[2]).r(4, h - 22, 7, 1, IRON[3]).r(5, h - 20, 2, 2, '#ffe08a').r(9, h - 20, 2, 2, '#ffe08a').r(7, h - 25, 1, 3, IRON[0]).r(6, h - 26, 3, 1, RED).r(7, h - 16, 2, 1, INK); b.line(13, h - 14, 15, h - 18, IRON[2]).r(14, h - 20, 1, 2, IRON[3]).r(1, h - 14, 2, 1, IRON[2]).r(1, h - 13, 1, 4, IRON[2]);
  },
  slots(b, w, h, f) {   // a crown of bulbs, three little windows, a coin tray and the handle
    under(b, w, h); b.r(1, h - 20, 12, 19, tone(f, 0.55)).r(2, h - 20, 10, 18, f).r(2, h - 20, 1, 18, tone(f, 1.35)); b.r(2, h - 24, 10, 4, GOLD).r(3, h - 25, 8, 1, '#a87820'); for (let x = 3; x < 12; x += 2) b.dot(x, h - 23, x % 4 === 3 ? '#fffbe0' : '#d8402c'); b.r(2, h - 18, 10, 6, '#a87820'); [['#d8402c', 1], ['#e9b43a', 0], ['#4c9a48', 1]].forEach(([c, k], i) => b.r(3 + i * 3, h - 17, 2, 4, '#fffaf0').r(3 + i * 3, h - 16 + k, 2, 2, c)); b.r(4, h - 10, 6, 1, INK).r(3, h - 7, 8, 3, '#2a211a').r(4, h - 6, 2, 1, GOLD).r(8, h - 6, 2, 1, GOLD); b.r(13, h - 15, 1, 3, IRON[1]).r(14, h - 19, 1, 6, IRON[3]).r(13, h - 21, 3, 2, '#d8402c');
  },
  copperbath(b, w, h) {   // elbows and lengths of copper sticking out of the bath
    under(b, w, h); for (const [x, y, n] of [[5, 6, 12], [10, 2, 16], [16, 5, 13], [21, 1, 17], [26, 7, 11]]) b.r(x, y + 1, 3, n, '#8a4a22').r(x, y + 1, 2, n, '#c87a3a').r(x, y + 1, 1, n, '#f0b078'); b.r(10, 2, 7, 3, '#c87a3a').r(10, 2, 7, 1, '#f0b078').r(16, 3, 1, 3, '#8a4a22').r(21, 1, 8, 3, '#c87a3a').r(21, 1, 8, 1, '#f0b078').r(28, 2, 2, 2, INK).r(4, 6, 5, 2, '#a86030');
    b.r(1, h - 13, w - 2, 3, '#ffffff').r(1, h - 11, w - 2, 1, '#b8c4cc').r(2, h - 10, w - 4, 6, '#e8eef2').r(2, h - 6, w - 4, 2, '#b8c4cc').r(4, h - 3, 3, 2, '#c99a3a').r(w - 7, h - 3, 3, 2, '#c99a3a');
  },
  signalbench(b, w, h) {   // the lamp's case open, its red and green glasses and its wick laid out
    bench(b, w, h); const y = h - 12; b.r(4, y - 10, 8, 10, '#26303a').r(4, y - 10, 1, 10, '#5a6a78').r(5, y - 13, 6, 3, '#3f4c58').r(7, y - 15, 2, 2, '#26303a').r(6, y - 8, 4, 5, '#ffd46a').r(7, y - 7, 2, 3, '#fff3c4'); b.ball(16, y - 1, 2.6, 2.6, ['#7a1e1a', '#d8402c', '#ff9a80']).ball(22, y, 2.6, 2.6, ['#1e5a2c', '#3fae58', '#a0f0a8']).r(26, y, 4, 2, IRON[2]).r(26, y - 2, 1, 3, GOLD).r(13, y + 2, 1, 2, IRON[3]);
  },
  clockbench(b, w, h) {   // a clock in pieces, laid out in order
    bench(b, w, h); const y = h - 12; b.ball(5, y - 1, 3.6, 3.6, ['#a87820', '#fffaf0']).r(5, y - 3, 1, 3, INK).r(5, y - 1, 2, 1, INK); for (const [x, k, c] of [[11, 2.4, ['#8a6420', '#e0b040', '#f8e090']], [16, 1.9, ['#7a4420', '#c87a3a', '#f0b078']], [20, 1.4, IRON]]) b.ball(x, y, k, k, c).dot(x, y, INK); b.r(23, y - 1, 1, 4, IRON[3]).r(25, y, 1, 3, IRON[3]).r(27, y - 7, 3, 8, '#4a2c18').r(27, y - 7, 1, 8, '#8a5a32').r(28, y - 4, 1, 3, GOLD);
  },
  easeldusk(b, w, h) { easel(b, w, h); const y = h - 21; ['#4a3a6a', '#8a4a78', '#d8704a', '#f0b060'].forEach((c, i) => b.r(3, y + i * 2, 10, 2, c)); for (const [x, n] of [[3, 5], [5, 7], [8, 6], [10, 8], [12, 5]]) b.r(x, y + 11 - n, 1, n, '#1e2a34').r(x - (x > 3 ? 1 : 0), y + 13 - n, x > 3 && x < 12 ? 3 : 1, 2, '#1e2a34'); b.r(3, y + 10, 10, 1, '#1e2a34'); },
  easelyou(b, w, h) { easel(b, w, h); const y = h - 21; b.r(3, y, 10, 11, '#f4ead2').r(5, y + 2, 6, 1, '#e0b84a').r(6, y + 1, 4, 1, '#e0b84a').r(3, y + 3, 10, 1, '#c8962e'); b.r(5, y + 4, 1, 3, '#7a6a5a').r(10, y + 4, 1, 3, '#7a6a5a').r(6, y + 7, 4, 1, '#7a6a5a').r(4, y + 9, 1, 2, '#7a6a5a').r(11, y + 9, 1, 2, '#7a6a5a').r(5, y + 8, 1, 1, '#7a6a5a').r(10, y + 8, 1, 1, '#7a6a5a'); },
  eeltraps(b, w, h) {   // long woven bottles: a dark mouth, a neck, a belly, a tied tail
    under(b, w, h); const N = [8, 8, 6, 4, 6, 7, 7, 7, 6, 5, 3, 2, 3];
    for (const row of [0, 1]) for (let x = 1 + row * (w > 16 ? 6 : 0); x + 13 < w; x += 16) { const y = h - 6 - row * 9; N.forEach((n, k) => { const t = y - (n >> 1); b.r(x + k, t - 1, 1, n + 2, '#4a3418').r(x + k, t, 1, n, k % 2 ? '#c89a54' : '#a87a38').r(x + k, t, 1, 1, '#ecd09a'); if (k % 2) b.dot(x + k, y, '#6a4a20'); else b.dot(x + k, y - 2, '#6a4a20').dot(x + k, y + 1, '#6a4a20'); }); b.r(x, y - 4, 1, 8, '#ecd09a').r(x + 1, y - 3, 1, 6, INK).r(x + 11, y - 1, 1, 2, RED); }
  },
  toys(b, w, h) {   // the cart, a whistle, string trailing over the side
    under(b, w, h); plank(b, 2, h - 9, 12, 8); b.r(2, h - 6, 12, 1, '#4a2c18').r(7, h - 7, 2, 2, GOLD).r(1, h - 10, 14, 2, '#4a2c18'); b.r(3, h - 16, 7, 3, '#d8402c').r(3, h - 16, 7, 1, '#f08a6a').r(4, h - 13, 2, 2, INK).r(8, h - 13, 2, 2, INK).dot(4, h - 13, GOLD).dot(8, h - 13, GOLD).r(10, h - 15, 2, 1, '#8a5a32'); b.r(11, h - 12, 3, 2, IRON[3]).dot(13, h - 13, IRON[3]); route(b, [[12, h - 10], [14, h - 7], [13, h - 4], [15, h - 2]], '#f4ead2');
  },
  churn(b, w, h) { under(b, w, h); b.r(3, h - 14, 10, 13, IRON[1]).r(4, h - 14, 7, 12, IRON[2]).r(5, h - 14, 2, 12, IRON[3]).r(3, h - 10, 10, 1, IRON[0]).r(3, h - 4, 10, 1, IRON[0]).r(4, h - 16, 8, 2, IRON[1]).r(5, h - 19, 6, 3, IRON[2]).r(5, h - 19, 2, 3, IRON[3]).r(4, h - 21, 8, 2, IRON[1]).r(4, h - 21, 7, 1, IRON[3]).r(2, h - 14, 1, 4, IRON[0]).r(13, h - 14, 1, 4, IRON[0]); },
  firewood(b, w, h) { under(b, w, h); b.r(1, h - 30, 1, 29, '#4a2c18').r(14, h - 30, 1, 29, '#4a2c18'); for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) { const x = 2 + i * 4, y = h - 5 - j * 4; b.r(x, y, 4, 4, '#5a3a20').r(x, y, 3, 3, (i + j) % 2 ? '#d8b078' : '#c89a5e').dot(x + 1, y + 1, '#8a5a32'); } b.r(2, h - 30, 12, 1, '#e8cc98'); },
  stones(b, w, h) { under(b, w, h); plank(b, 1, h - 9, 14, 8); b.r(1, h - 5, 14, 1, '#4a2c18'); [['#8a94a0', '#c8d0d8'], ['#a8603a', '#e0986a'], ['#4a6a5a', '#8ab8a0']].forEach(([c, l], i) => b.r(2 + i * 4, h - 13 - (i % 2), 4, 4 + (i % 2), c).r(2 + i * 4, h - 13 - (i % 2), 3, 1, l).r(2 + i * 4, h - 8, 3, 2, '#fffaf0').r(2 + i * 4, h - 7, 2, 1, '#8a8078')); },
  rocker(b, w, h, f) {   // spindled back, a cushion, two long curved rockers
    b.r(0, h - 1, 16, 1, '#2a211a').r(1, h - 2, 14, 1, '#4a2c18').dot(0, h - 3, '#7a4c2a').dot(15, h - 3, '#7a4c2a').r(3, h - 7, 1, 5, '#7a4c2a').r(12, h - 7, 1, 5, '#7a4c2a'); plank(b, 2, h - 9, 12, 3); b.r(3, h - 11, 10, 2, f).r(3, h - 11, 10, 1, tone(f, 1.4)); b.r(3, h - 22, 1, 11, '#7a4c2a').r(12, h - 22, 1, 11, '#7a4c2a').r(3, h - 23, 10, 2, '#a5703f').r(4, h - 24, 8, 1, '#c9955a'); for (const x of [5, 7, 9]) b.r(x, h - 21, 1, 10, '#8a5a32'); b.r(1, h - 14, 3, 1, '#c9955a').r(12, h - 14, 3, 1, '#c9955a').r(1, h - 13, 1, 4, '#7a4c2a').r(14, h - 13, 1, 4, '#7a4c2a');
  },
  waterbutt(b, w, h) { openBarrel(b, h, ['#4a86b0', '#8ac4e4']).r(9, h - 13, 2, 1, '#ffffff'); b.r(12, h - 20, 1, 7, '#8a5a32').r(11, h - 14, 3, 2, IRON[2]); },
  brine(b, w, h) { openBarrel(b, h, ['#7a9a90', '#b8d0c4']); b.r(5, h - 17, 3, 4, '#8fb0c0').r(5, h - 17, 1, 4, '#d8e8f0').r(4, h - 19, 5, 2, '#6f909f').r(10, h - 14, 2, 1, '#ffffff'); },
  quench(b, w, h) { openBarrel(b, h, ['#15181c', '#3a4450']); b.line(10, h - 14, 13, h - 22, IRON[2]).line(11, h - 14, 14, h - 22, IRON[0]).r(5, h - 18, 1, 3, '#c8d0d4').r(7, h - 21, 1, 3, '#a8b4ba'); },
  kegs(b, w, h) {   // two on their sides in a cradle, taps to the front
    under(b, w, h); [8, 23].forEach((x, i) => { b.ball(x, h - 9, 7, 7, ['#3f2616']).ball(x, h - 9, 6, 6, ['#6e4626', '#a5703f', '#c9955a']).r(x - 5, h - 11, 11, 1, '#6e4626').r(x - 5, h - 7, 11, 1, '#6e4626').r(x - 1, h - 6, 3, 2, GOLD).r(x, h - 4, 1, 2, GOLD).r(x - 1, h - 14, 3, 2, i ? '#2b211a' : '#e9b43a'); }); b.r(1, h - 3, w - 2, 2, '#4a2c18').r(1, h - 3, w - 2, 1, '#8a5a32');
  },
  eelbucket(b, w, h) { under(b, w, h); b.r(3, h - 11, 10, 10, IRON[0]).r(4, h - 10, 8, 8, IRON[1]).r(4, h - 10, 2, 8, IRON[2]).r(3, h - 12, 10, 3, IRON[3]).r(4, h - 12, 8, 2, '#3a6a8a').r(5, h - 14, 2, 3, '#4a5a3a').r(6, h - 15, 3, 1, '#4a5a3a').r(9, h - 14, 1, 3, '#4a5a3a').dot(5, h - 14, '#ffe08a').dot(11, h - 13, '#dff0fa').dot(12, h - 16, '#8ac4e4'); },
  threeboots(b, w, h) { const boot = (x, y, n, k, l) => b.r(x, y - n, 3, n, k).r(x, y - n, 1, n, l).r(x, y - 1, 4, 1, '#2b211a').r(x + 3, y - 2, 1, 1, k); boot(0, h - 5, 8, '#6e4626', '#a5703f'); boot(4, h - 5, 8, '#6e4626', '#a5703f'); boot(8, h - 4, 7, '#8a3f3a', '#c8706a'); boot(12, h - 4, 7, '#8a3f3a', '#c8706a'); b.r(5, h - 4, 2, 3, '#e9b43a').r(5, h - 1, 3, 1, '#2b211a').r(9, h - 3, 2, 2, '#e9b43a').r(9, h - 1, 3, 1, '#2b211a'); },
  waders(b, w, h) { b.r(2, h - 1, 13, 1, '#4a86b0').r(1, h - 2, 4, 1, '#8ac4e4'); for (const x of [3, 9]) b.r(x, h - 15, 4, 13, '#4a5a34').r(x, h - 15, 1, 13, '#8a9a5a').r(x, h - 16, 4, 1, '#a8b070').r(x + 3, h - 4, 3, 2, '#4a5a34').r(x, h - 2, 6, 1, '#23282d').r(x + 1, h - 10, 1, 2, '#c8e0ec'); },
  carvingbench(b, w, h) {   // the bench end on, a half-carved owl on it, shavings all over
    b.r(1, h - 1, 14, 1, '#2a211a').r(1, h - 28, 14, 27, '#4a2c18').r(2, h - 27, 12, 22, '#8a5a32').r(2, h - 27, 12, 1, '#c9955a').r(2, h - 5, 12, 3, '#6e4626'); for (const y of [23, 17, 12]) b.r(3, h - y, 9, 1, '#7a4c2a');
    b.r(5, h - 26, 6, 9, '#e0b880').r(5, h - 26, 1, 9, '#f8e0b4').dot(5, h - 27, '#e0b880').dot(10, h - 27, '#e0b880').r(6, h - 24, 1, 1, INK).r(9, h - 24, 1, 1, INK).r(7, h - 23, 2, 1, '#a5703f').r(7, h - 20, 4, 3, '#a5703f'); b.r(4, h - 13, 5, 1, IRON[3]).r(9, h - 13, 3, 1, '#a5502f');
    for (const [x, y] of [[3, 15], [11, 16], [6, 10], [10, 9], [4, 7], [12, 11], [8, 8], [1, 2], [13, 2], [6, 2]]) b.r(x, h - y, 2, 1, '#f0d8a4').dot(x + 1, h - y - 1, '#f0d8a4');
  },
  shoeboxes(b, w, h) {   // shelves of them, a few stubs sticking out
    b.r(0, h - 1, 16, 1, '#2a211a').r(1, 0, 14, h - 1, '#4a2c18').r(2, 1, 12, h - 3, '#2e1c10').r(1, 0, 14, 1, '#a5703f'); const K = ['#c8a878', '#a8b8b0', '#d8c8a0', '#b88a78'];
    for (let j = 0, y = 9; y < h - 2; j++, y += 8) { b.r(2, y, 12, 1, '#8a5a32'); for (let i = 0; i < 2; i++) { const k = K[(j * 3 + i) % 4], x = 3 + i * 5; b.r(x, y - 5, 5, 5, tone(k, 0.7)).r(x, y - 5, 4, 5, k).r(x, y - 6, 5, 1, tone(k, 1.2)).r(x + 1, y - 3, 2, 1, '#fffaf0'); if ((i + j) % 3 === 0) b.r(x + 1, y - 7, 1, 1, GOLD).r(x + 3, y - 7, 1, 1, '#d8705a'); } }
  },
  seachest(b, w, h) { b.r(0, h - 1, 16, 1, '#2a211a').r(1, h - 13, 14, 12, '#2e1c10').r(2, h - 12, 12, 10, '#5c371e').r(2, h - 13, 12, 4, '#7a4c2a').r(2, h - 13, 12, 1, '#b07a48').r(1, h - 8, 14, 1, IRON[0]).r(7, h - 9, 3, 4, IRON[2]).r(8, h - 7, 1, 1, INK).r(4, h - 13, 1, 11, IRON[1]).r(11, h - 13, 1, 11, IRON[1]); for (const [x, y] of [[1, 2], [1, 3], [2, 2], [3, 2], [1, 5], [14, 2], [14, 3], [13, 2], [12, 2], [14, 5], [2, 4], [13, 4], [1, 13], [14, 13], [2, 12], [13, 12]]) b.dot(x, h - y, '#f0f4f4'); },
  rookscrate(b, w, h) { plank(b, 1, h - 13, 14, 12); b.r(3, h - 11, 10, 9, '#c9955a').r(7, h - 10, 2, 7, '#23425c').r(6, h - 9, 4, 1, '#23425c').r(4, h - 5, 1, 2, '#23425c').r(11, h - 5, 1, 2, '#23425c').r(5, h - 4, 6, 1, '#23425c').r(7, h - 11, 2, 1, '#23425c'); },   // an anchor, burnt in
  muddyboots(b, w, h) { b.r(0, h - 2, 16, 2, '#4a3422').r(2, h - 3, 11, 1, '#6a4c30').r(13, h - 4, 2, 1, '#6a4c30'); for (const [x, y] of [[2, 4], [8, 5]]) b.r(x, h - y - 9, 4, 9, '#5c3a22').r(x, h - y - 9, 1, 9, '#a5703f').r(x, h - y - 10, 4, 1, '#c9955a').r(x + 3, h - y - 2, 3, 2, '#5c3a22').r(x, h - y, 6, 1, '#2b1a10').r(x, h - y - 2, 3, 2, '#8a6a44').dot(x + 4, h - y - 1, '#8a6a44'); b.r(1, h - 1, 1, 1, '#c8b060').r(6, h - 2, 3, 1, '#c8b060'); },
  seedlabels(b, w, h) {   // beets, carrots, and who knows
    b.r(1, h - 1, w - 2, 1, '#2a211a'); for (const x of [2, w - 4]) b.r(x, h - 7, 2, 6, '#6e4626').r(x, h - 7, 1, 6, '#a5753f'); b.r(1, h - 10, w - 2, 3, '#6e4626').r(1, h - 10, w - 2, 1, '#c9955a'); const n = Math.floor((w - 2) / 11);
    for (let i = 0; i < n; i++) { const x = 2 + i * 11, t = i === n - 1 ? 2 : i % 2, k = ['#8a3a4a', '#6fae52', '#8ac8b4'][t]; b.r(x, h - 14, 10, 4, '#7a4a2a').r(x, h - 14, 10, 1, '#c9955a').r(x + 1, h - 13, 8, 1, '#3a261a'); for (let j = 1; j < 9; j += 3) b.r(x + j, h - 17 + (j % 2), 1, 4, t === 1 ? '#6fae52' : '#5d8a4a').r(x + j - 1, h - 18 + (j % 2), 2, 1, k); b.r(x + 2, h - 12, 7, 6, '#fffaf0'); if (t === 0) b.r(x + 4, h - 10, 3, 3, '#a02848').r(x + 5, h - 11, 1, 1, '#5d8a4a'); else if (t === 1) b.r(x + 4, h - 10, 3, 1, '#e8862a').r(x + 5, h - 9, 1, 2, '#e8862a').r(x + 5, h - 11, 1, 1, '#5d8a4a'); else b.r(x + 4, h - 12, 3, 1, RED).r(x + 6, h - 11, 1, 1, RED).r(x + 5, h - 10, 2, 1, RED).r(x + 5, h - 9, 1, 1, RED).r(x + 5, h - 7, 1, 1, RED); }
  },
  cot(b, w, h) {   // a child's bed: low rails, a cat on the blanket, another asleep on the pillow
    b.r(1, h - 1, 14, 1, '#2a211a').r(1, h - 26, 14, 8, '#4a2c18').r(2, h - 25, 12, 6, '#c9955a').r(2, h - 25, 12, 1, '#f0c890').r(5, h - 23, 1, 2, '#7a4c2a').r(10, h - 23, 1, 2, '#7a4c2a').r(1, h - 18, 14, 16, '#4a2c18').r(2, h - 18, 12, 14, '#e8dcc0').r(3, h - 18, 10, 5, '#fffaf0').r(3, h - 14, 10, 1, '#d9cfb8');
    b.r(8, h - 18, 4, 3, '#e8862a').r(8, h - 19, 1, 1, '#e8862a').r(11, h - 19, 1, 1, '#e8862a').dot(9, h - 17, INK).dot(11, h - 17, INK);
    b.r(2, h - 12, 12, 9, '#3f7a9a').r(2, h - 12, 12, 1, '#8ac0d8').r(2, h - 4, 12, 1, '#2f5a74').r(5, h - 9, 6, 4, '#ffe08a').r(5, h - 10, 1, 1, '#ffe08a').r(10, h - 10, 1, 1, '#ffe08a').dot(6, h - 8, INK).dot(9, h - 8, INK).r(7, h - 7, 2, 1, '#d8705a'); b.r(1, h - 3, 14, 2, '#c9955a').r(1, h - 3, 14, 1, '#f0c890');
  },
};
