// 230: whose books they are (the `books` of a bookcase): (c, X, Y, W, i), one shelf of them: from X, W wide, standing on Y,
// up to 6 px tall; i is the shelf, 0 at the top. No two people read the same things, so no two shelves look the same.
import { r } from '../pixel.js';
import { GOLD, tone } from './parts.js';

// One book, w x h, colour k, its label (a pixel or a band) in m.
const book = (c, x, y, w, h, k, m) => { r(c, x, y - h, w, h, k); r(c, x, y - h, 1, h, tone(k, 1.25)); if (m) r(c, x, y - h + 1, w, 1, m); };
// Lying flat, n of them, the widest at the bottom.
const flat = (c, x, y, w, ks) => ks.forEach((k, j) => { r(c, x + (j % 2), y - 2 - j * 2, w - (j % 2), 2, k); r(c, x + w - 1, y - 2 - j * 2, 1, 1, '#f4ead2'); r(c, x + (j % 2), y - 2 - j * 2, w - 1 - (j % 2), 1, tone(k, 1.25)); });
// Fill the shelf from a list of [width, draw(x, n)], round and round, while they fit.
const fill = (X, W, list, from = 0) => { for (let x = X, n = from; ; n++) { const [w, draw] = list[n % list.length]; if (x + w > X + W) return; draw(x, n); x += w; } };

export const BOOKS = {
  atlases: (c, X, Y, W, i) => fill(X, W, [   // big ones, and maps rolled up between them
    [3, (x) => book(c, x, Y, 3, 6, '#2f5a80', GOLD)], [3, (x) => book(c, x, Y, 3, 6, '#7a4a2a', GOLD)],
    [6, (x) => { for (const [u, j] of [[0, 0], [3, 0], [1, 3]]) { r(c, x + u, Y - 3 - j, 3, 3, '#cdbb90'); r(c, x + u, Y - 3 - j, 2, 1, '#fff4d0'); r(c, x + u + 1, Y - 2 - j, 1, 1, '#7a5c3a'); } }], [3, (x) => book(c, x, Y, 3, 5, '#4a6a3a', GOLD)],
  ], i),
  patterns: (c, X, Y, W, i) => {   // thin and bright, a stitch down every spine; a ledger under a basket on the last
    if (i === 2) { flat(c, X + 1, Y, 9, ['#3f5a34', '#8a5a32']); return; }
    fill(X, W, ['#c8504a', '#e9b43a', '#5f8fb5', '#6a9a5a', '#d0703c', '#8a5aa8'].map((k) => [2, (x) => { book(c, x, Y, 2, 6, k); r(c, x, Y - 4 + (x >> 1) % 2, 2, 1, '#fff4d0'); }]), i * 2);
  },
  nursing: (c, X, Y, W, i) => { fill(X, W, [[3, (x) => { book(c, x, Y, 3, 6, '#e8eef0'); r(c, x + 1, Y - 5, 1, 3, '#c8352f'); r(c, x, Y - 4, 3, 1, '#c8352f'); }], [2, (x) => book(c, x, Y, 2, 5, '#6a94b4')], [3, (x) => book(c, x, Y, 3, 6, '#3f6a8a')], [2, (x) => book(c, x, Y, 2, 5, '#8a9aa4')], [2, (x) => book(c, x, Y, 2, 6, '#4f7a9a')]], i); if (i === 1) { r(c, X + W - 5, Y - 6, 5, 6, '#3f2a1a'); book(c, X + W - 4, Y, 4, 5, '#7d7a74'); r(c, X + W - 3, Y - 3, 2, 1, '#c8c4ba'); } },   // and the one about stone
  almanac: (c, X, Y, W, i) => fill(X, i === 2 ? W - 3 : W, [[2, (x) => { book(c, x, Y, 2, 6, '#7a2f3a'); r(c, x, Y - 5, 2, 1, GOLD); r(c, x + 1, Y - 2, 1, 1, GOLD); }], [1, (x) => r(c, x, Y - 6, 1, 6, '#4a1a24')]]),   // every volume alike, room left for the next
  manuals: (c, X, Y, W, i) => fill(X, W, ['#c8702a', '#5a646c', '#2f5a80', '#8a7a3a'].map((k, n) => [3, (x) => { const h = 4 + ((n + i) % 2); book(c, x, Y, 2, h, k, '#fffaf0'); r(c, x + (n % 2), Y - h - 1, 2, 1, '#fffaf0'); r(c, x + 2, Y - h + 1, 1, 1, '#fffaf0'); }]), i),   // corners turned down, slips sticking out
  songbooks: (c, X, Y, W, i) => fill(X, W, [   // thin, split, loose sheets hanging out
    [2, (x) => book(c, x, Y, 1, 6, '#b5352a')], [4, (x) => { r(c, x, Y - 5, 3, 5, '#fffaf0'); r(c, x, Y - 4, 3, 1, '#8a8078'); r(c, x + 1, Y - 3, 1, 2, '#2b211a'); r(c, x + 2, Y - 6, 1, 3, '#e0d6c0'); }],
    [1, (x) => book(c, x, Y, 1, 5, '#e9b43a')], [3, (x) => { r(c, x, Y - 2, 2, 2, '#8a5aa8'); r(c, x + 1, Y - 5, 1, 3, '#8a5aa8'); }],
  ], i),   // one leaning
  alphabet: (c, X, Y, W, i) => fill(X, W, ['#b5452f', '#d0782f', '#d8b040', '#5d8a4a', '#3f7a8a', '#4a5a9a', '#7a4a8a'].flatMap((k) => [k, k]).map((k) => [2, (x) => { book(c, x, Y, 2, 6, k); r(c, x, Y - 3, 2, 1, '#fffaf0'); r(c, x + 1, Y - 6, 1, 3, tone(k, 0.75)); }]), i * 5),   // in order, a white label on every one
  overflow: (c, X, Y, W, i) => { fill(X, W, ['#5d8a4a', '#d0782f', '#4a5a9a', '#b5452f', '#d8b040'].map((k) => [2, (x) => { book(c, x, Y, 2, 4, k); r(c, x, Y - 2, 2, 1, '#fffaf0'); }]), i); const k = ['#7a4a8a', '#3f7a8a', '#b5452f'][i]; r(c, X + i, Y - 6, W - 3, 2, k); r(c, X + i, Y - 6, W - 3, 1, tone(k, 1.3)); r(c, X + i + W - 4, Y - 6, 1, 2, '#f4ead2'); },   // more laid along the tops
  medical: (c, X, Y, W, i) => { fill(X, W, ['#1f3a58', '#5a1f28', '#24483a'].map((k) => [4, (x) => { book(c, x, Y, 4, 6, k); r(c, x + 1, Y - 5, 2, 2, '#fffaf0'); r(c, x, Y - 1, 4, 1, tone(k, 1.5)); }]), i); if (i === 1) { r(c, X + 4, Y - 6, 4, 6, '#f0d070'); r(c, X + 5, Y - 4, 2, 2, '#3f6fb4'); r(c, X + 7, Y - 4, 1, 1, '#d8702a'); r(c, X + 4, Y - 5, 1, 1, '#3f6fb4'); } },   // the one about birds is yellow
  ledgers: (c, X, Y, W, i) => fill(X, W, ['#6e4626', '#7a4f2c', '#5f3a20'].map((k) => [3, (x, n) => { book(c, x, Y, 3, 6, k); r(c, x + 1, Y - 5, 2, 2, n % 4 ? '#e8d8a8' : '#b5352a'); r(c, x, Y - 1, 3, 1, '#2b1a10'); }]), i),   // a paper year on each
  readers: (c, X, Y, W, i) => {   // a school's: small, bright, and a block with a letter on it
    fill(X, W, ['#e0503a', '#3f8fd0', '#f0c030', '#4cae5a'].map((k, n) => [2, (x) => book(c, x, Y, 2, 3 + ((n + i) % 3), k)]), i);
    const x = X + [W - 5, 0, 4][i]; r(c, x, Y - 6, 5, 6, '#3f2a1a'); r(c, x, Y - 5, 5, 5, '#e0b880'); r(c, x + 1, Y - 4, 3, 1, '#b5352a'); r(c, x + 1, Y - 3, 1, 2, '#b5352a'); r(c, x + 3, Y - 3, 1, 2, '#b5352a');
  },
  joinery: (c, X, Y, W, i) => {   // a few plan books, then samples of wood
    if (i === 1) { fill(X, W, ['#e0b880', '#a5703f', '#6e3f22', '#c9955a'].map((k) => [3, (x) => { r(c, x, Y - 5, 2, 5, k); r(c, x, Y - 5, 2, 1, tone(k, 1.2)); r(c, x + 1, Y - 3, 1, 1, tone(k, 0.75)); }])); return; }
    fill(X, W - 4, [[3, (x) => book(c, x, Y, 3, 6, '#2f5a80', '#ffffff')], [2, (x) => book(c, x, Y, 2, 5, '#5d7a4a', GOLD)], [3, (x) => book(c, x, Y, 3, 5, '#8a3f2a', GOLD)]], i); r(c, X + W - 4, Y - 2, 4, 2, '#c9955a'); r(c, X + W - 4, Y - 5, 1, 3, '#e0b880');   // a square
  },
  damp: (c, X, Y, W, i) => {   // hardly a reader: two swollen ones, a jar of hooks, cork floats
    if (i === 0) { book(c, X + 1, Y, 3, 5, '#4a6a6a', '#8ab0a8'); r(c, X + 5, Y - 5, 1, 5, '#7a6a4a'); r(c, X + 6, Y - 4, 2, 4, '#7a6a4a'); r(c, X + 8, Y - 1, 1, 1, '#7a6a4a'); }
    else if (i === 1) { r(c, X + 2, Y - 5, 5, 5, '#a8c4cc'); r(c, X + 2, Y - 6, 5, 1, '#8a5a32'); for (const [u, j] of [[1, 2], [3, 3], [2, 1]]) r(c, X + 2 + u, Y - j - 1, 1, 2, '#4a5458'); r(c, X + 9, Y - 2, 2, 2, '#c98a4a'); }
    else for (const u of [1, 5, 8]) { r(c, X + u, Y - 3, 3, 3, '#c98a4a'); r(c, X + u, Y - 2, 3, 1, '#b5452f'); r(c, X + u, Y - 3, 2, 1, '#f0bc7a'); }
  },
};
