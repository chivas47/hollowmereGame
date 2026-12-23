// 229: mounted trophies: (b, w, h), b the whole piece, the wooden mount drawn first.
import { GOLD, HORN, INK, IRON } from './parts.js';

// ---- Trophies: b is the whole piece, the mount drawn first ----
const mount = (b, w, h, x = 1, n = w - 2) => b.r(x, 3, n, h - 5, '#4a2c18').r(x + 1, 3, n - 2, h - 6, '#7a4c2a').r(x + 1, 3, n - 2, 1, '#a5703f').r(x + 2, h - 4, n - 4, 1, '#5c371e').r(x + (n >> 1) - 2, h - 4, 5, 1, GOLD).r(x, h - 2, n, 1, '#1f1812');
const fishOn = (b, x, y, n, t, [d, m, l], fin) => { for (let i = 0; i < n; i++) { const k = Math.round(t * Math.sin(Math.PI * Math.min(1, (i + 1.5) / (n + 1)) ** 0.8)); b.r(x + i, y - k, 1, k, d).r(x + i, y, 1, k, l).r(x + i, y - (k >> 1), 1, 2, m); } return b.r(x + n, y - t, 2, t * 2, fin).r(x + n, y - 1, 1, 2, m).r(x + n + 1, y - 1, 1, 2, '#7a4c2a').r(x + (n >> 1), y - t - 1, 3, 1, fin).dot(x + 2, y - 1, '#ffffff').dot(x + 2, y, INK); };
export const TROPHIES = {
  pike(b, w, h) { mount(b, w, h); fishOn(b, 3, 7, 23, 2.6, ['#4a5a30', '#7a8a4a', '#d8d4a0'], '#a8642c'); for (let x = 9; x < 25; x += 3) b.dot(x, 6, '#c8cc8a'); b.r(1, 7, 3, 1, '#7a8a4a'); },
  grayling(b, w, h) { mount(b, w, h); fishOn(b, 2, 8, 9, 2.6, ['#6a5c94', '#a094c4', '#e4e0ec'], '#c0506a'); b.r(5, 4, 4, 2, '#c0506a').dot(6, 4, '#e8a0b0'); },
  bluefin(b, w, h) { mount(b, w, h); fishOn(b, 1, 8, 11, 3.4, ['#1e3a6a', '#3d6aa4', '#dfe6ec'], '#e9b43a'); },
  slime(b, w, h) { mount(b, w, h); b.ball(16, 7.4, 8, 5, ['#2f6a2c', '#4a9a3c', '#6cc04e', '#b4ec84']).r(9, 10, 15, 2, '#4a9a3c').r(9, 12, 2, 1, '#4a9a3c').r(18, 12, 2, 1, '#4a9a3c').r(12, 6, 2, 3, INK).r(18, 6, 2, 3, INK).dot(12, 6, '#ffffff').dot(18, 6, '#ffffff').r(14, 10, 4, 1, '#2f6a2c').r(11, 3, 3, 1, '#e8ffd0'); },
  bat(b, w, h) {   // wings spread right across the board
    mount(b, w, h, 6, w - 12); for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = 16 + s * (3 + i) - (s < 0 ? 1 : 0), top = 5 - Math.round(3 * Math.sin((i / 11) * 2.2)) + (i > 8 ? i - 8 : 0), low = 9 + (i % 4 === 3 ? 0 : i % 4 === 1 ? 3 : 2) - (i > 8 ? 2 : 0); b.r(x, top, 1, Math.max(1, low - top), i % 4 === 3 ? '#8a76a0' : '#5c4a74').dot(x, top, '#a892c0'); }
    b.ball(15.5, 7.5, 3, 4, ['#33283f', '#4a3a5c', '#6a567e']).r(13, 1, 2, 3, '#4a3a5c').r(17, 1, 2, 3, '#4a3a5c').dot(14, 6, '#ff5a4a').dot(17, 6, '#ff5a4a').dot(15, 9, '#ffffff').dot(16, 9, '#ffffff');
  },
  ram(b, w, h) {   // curled horns either side of a stone face
    mount(b, w, h); for (const m of [-1, 1]) { const x = 15.5 + m * 8; b.ball(x, 7, 5.6, 5.6, ['#3a2c1c']).ball(x, 7, 4.8, 4.8, HORN.slice(1)).ball(x + m * 0.4, 7.6, 2.6, 2.6, ['#3a2c1c']).ball(x + m * 0.4, 7.6, 1.6, 1.6, [HORN[2]]); for (const [i, j] of [[-3, -3], [0, -4], [3, -3], [4, 0], [3, 3], [0, 4]]) b.dot(Math.round(x + m * i), 7 + j, HORN[0]); }
    b.ball(15.5, 7.5, 4.6, 6, ['#23282d']).ball(15.5, 7.5, 3.8, 5.2, IRON).r(13, 7, 2, 1, INK).r(17, 7, 2, 1, INK).dot(14, 7, GOLD).dot(17, 7, GOLD).r(14, 10, 1, 1, INK).r(17, 10, 1, 1, INK).r(14, 12, 4, 1, IRON[0]);
  },
  crab(b, w, h) { mount(b, w, h); b.ball(15.5, 8, 6, 3.8, ['#7a1e1a', '#b8342a', '#dc5a40', '#f29a78']); for (const x of [10, 12, 19, 21]) b.r(x, 11, 1, 2, '#b8342a'); for (const [x, s] of [[4, 1], [27, -1]]) b.ball(x, 5.4, 2.8, 2.6, ['#7a1e1a', '#c83c2e', '#f07a58']).r(x + (s > 0 ? 0 : 0), 2, 1, 3, '#7a4c2a').r(x + s * 2, 8, 2, 1, '#b8342a').dot(x + s * 3, 9, '#b8342a'); b.r(13, 3, 1, 3, '#b8342a').r(18, 3, 1, 3, '#b8342a').dot(13, 2, INK).dot(18, 2, INK).r(12, 6, 2, 1, '#d8b8a0').r(17, 7, 2, 1, '#d8b8a0'); },
};
