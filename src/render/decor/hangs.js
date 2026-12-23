// 229: what hangs from a rail of drying things (the `hang` of a `herbs` piece), or on its `nets`: (c, X, Y, W, H), Y just under the rail.
import { r } from '../pixel.js';
import { INK } from './parts.js';

const bunch = (c, x, y, h, k, l, tip) => { r(c, x + 1, y, 1, 3, '#a5935e'); r(c, x, y + 2, 3, 1, '#c9a35a'); r(c, x, y + 3, 3, h, k); r(c, x, y + 3, 1, h - 1, l); r(c, x + 1, y + 3 + h, 1, 1, k); if (tip) for (let j = 0; j < h; j += 2) r(c, x + (j % 4 ? 2 : 1), y + 4 + j, 1, 1, tip); };
export const HANGS = {
  boattags: (c, X, Y, W) => { ['#c8504a', '#5f8fb5', '#e9b43a', '#6a9a5a'].forEach((k, i) => { const x = X + Math.round((i + 0.5) * W / 4) - 4; r(c, x + 4, Y, 1, 3, '#a5935e'); r(c, x, Y + 3, 9, 5, '#fffaf0'); r(c, x, Y + 7, 9, 1, '#c4b89c'); r(c, x, Y + 3, 2, 5, k); r(c, x + 3, Y + 5, 5, 1, INK); }); },   // a paper tag on each, a boat's name on it
  thyme: (c, X, Y, W) => { for (let i = 2; i < W - 3; i += 4) bunch(c, X + i, Y, 6 + (i % 3), '#5a7a48', '#8aa870', '#c8b0d8'); },
  lavender: (c, X, Y, W) => { for (let i = 2, n = 0; i < W - 3; i += 4, n++) n % 2 ? bunch(c, X + i, Y, 7, '#6a5a9a', '#a894d4', '#d8c8f4') : bunch(c, X + i, Y, 6, '#5a7a48', '#8aa870'); },
  seedheads: (c, X, Y, W) => { for (let i = 2, n = 0; i < W - 3; i += 4, n++) { if (n % 2) { bunch(c, X + i, Y, 6, '#5a7a48', '#8aa870'); continue; } r(c, X + i + 1, Y, 1, 7, '#b09a58'); r(c, X + i, Y + 7, 3, 3, '#8a6a34'); r(c, X + i, Y + 7, 2, 1, '#d8b870'); r(c, X + i, Y + 10, 1, 1, '#c9a35a'); r(c, X + i + 2, Y + 10, 1, 1, '#c9a35a'); } },
  mushrooms: (c, X, Y, W) => { for (let i = 2, n = 0; i < W - 3; i += 5, n++) { r(c, X + i + 1, Y, 1, 11, '#d8c8a0'); for (let j = 1; j < 10; j += 3) { const k = (j + n) % 2 ? ['#a5703f', '#d8a470'] : ['#c8b08a', '#f4e6c8']; r(c, X + i, Y + j, 4, 2, k[0]); r(c, X + i, Y + j, 3, 1, k[1]); } } },
  reeds: (c, X, Y, W, H) => { for (let i = 2; i < W - 6; i += 8) { for (let k = 0; k < 6; k++) { const h = H - 4 - ((k * 5 + i) % 6); r(c, X + i + k, Y + 2, 1, h, k % 2 ? '#8a9a48' : '#b8c070'); if (k % 3 === 1) r(c, X + i + k, Y + h - 2, 1, 4, '#7a4a28'); } r(c, X + i + 2, Y, 2, 2, '#a5935e'); r(c, X + i, Y + 5, 6, 1, '#8a5a32'); r(c, X + i, Y + H - 14, 6, 1, '#8a5a32'); } },
};
