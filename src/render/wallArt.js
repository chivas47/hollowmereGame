// 229: what hangs on the walls indoors, each its own picture: paintings, maps, posters, trophies, boards, shop signs and
// what is on the pegs, and the few things on the floor that are one of a kind (a loom, a robot, a slot machine). A piece in a floor plan (data/interiors.js, data/venues.js) names its picture with `pic`; before,
// every painting was one drawing in another colour. A picture is drawn once, at its piece's size, inside its frame.
import { rng } from './pixel.js';
import { Brush } from './brush.js';

const INK = '#2b211a', CREAM = '#f4ead2', PAPER = '#ece0c0', FADED = '#b79f74', SEPIA = '#7a5c3a', RED = '#b5452f', GOLD = '#e9c46a';
const HORN = ['#6e5a3c', '#a58c60', '#d2bc8c', '#efe2bd'], IRON = ['#3f4850', '#6a747c', '#97a1a8', '#c9d0d4'];

// ---- A 3 x 5 alphabet for signs, posters and boards ----
const GLYPHS = Object.fromEntries(Object.entries({
  A: '75755', B: '65656', C: '74447', D: '65556', E: '74647', F: '74644', G: '74557', H: '55755', I: '72227', K: '55655', L: '44447', N: '75555', O: '75557', P: '75744', R: '75655', S: '74717', T: '72222', U: '55557', V: '55552', W: '55775', Y: '55222', "'": '22000',
}).map(([k, v]) => [k, [...v].map(Number)]));
const SPAN = (ch) => (ch === 'M' ? 6 : 4);   // an M is five wide, the rest three
export const wide = (s) => [...s].reduce((n, ch) => n + SPAN(ch), -1);
export function text(b, x, y, s, c) {
  for (const ch of s) {
    if (ch === 'M') [17, 27, 21, 17, 17].forEach((bits, j) => { for (let k = 0; k < 5; k++) if (bits & (16 >> k)) b.dot(x + k, y + j, c); });
    else if (GLYPHS[ch]) GLYPHS[ch].forEach((bits, j) => { for (let k = 0; k < 3; k++) if (bits & (4 >> k)) b.dot(x + k, y + j, c); });
    x += SPAN(ch);
  }
  return b;
}
const centred = (b, w, y, s, c) => text(b, Math.floor((w - wide(s)) / 2), y, s, c);

// ---- Parts that several pictures share ----
const lay = (to, from, x, y) => { for (let j = 0; j < from.h; j++) for (let i = 0; i < from.w; i++) if (from.at(i, j)) to.dot(x + i, y + j, from.at(i, j)); return to; };
const tone = (c, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
const sky = (b, w, h, tones) => { tones.forEach((c, i) => b.r(0, Math.floor((i * h) / tones.length), w, Math.ceil(h / tones.length), c)); return b; };
const hill = (b, w, h, base, high, at, c) => { for (let x = 0; x < w; x++) { const y = Math.round(base - high * Math.cos(((x - at) / w) * Math.PI) ** 2); b.r(x, y, 1, h - y, c); } return b; };
const oak = (b, x, y, s, [d, m, l], trunk = '#5a3f28') => b.r(x, y - 2, 1, 3, trunk).ball(x, y - 2 - s, s, s, [d, m, m, l]);
const pine = (b, x, y, h, c, snow) => { for (let j = 0; j < h; j++) b.r(x - (j >> 1), y - h + j, (j >> 1) * 2 + 1, 1, snow && j % 3 === 0 ? '#ffffff' : c); return b.r(x, y, 1, 1, '#5a3f28'); };
const sea = (b, w, y, h, [c, l]) => { b.r(0, y, w, h, c); for (let j = y + 1; j < y + h; j += 2) for (let x = (j * 5) % 7; x < w; x += 7) b.r(x, j, 3, 1, l); return b; };
const cottage = (b, x, y, w, h, wall, roof, lit) => { b.r(x, y - h, w, h, wall); for (let j = 0; j < 3; j++) b.r(x - 1 + j, y - h - 1 - j, w + 2 - j * 2, 1, roof); return b.r(x + (w >> 1), y - 2, 1, 2, '#5a3f28').dot(x + 1, y - h + 1, lit); };
const boat = (b, x, y, hull, stripe, sail) => { b.r(x, y, 9, 1, hull).r(x + 1, y + 1, 7, 1, stripe).r(x + 2, y + 2, 5, 1, hull).r(x + 4, y - 7, 1, 7, '#5a3f28'); for (let j = 0; j < 5; j++) b.r(x + 5, y - 6 + j, 1 + (j >> 1), 1, sail); return b; };
const head = (b, x, y, skin, hair) => b.r(x, y, 4, 4, skin).r(x, y - 1, 4, 1, hair).r(x - 1, y, 1, 2, hair).r(x + 4, y, 1, 2, hair).dot(x + 1, y + 1, INK).dot(x + 2, y + 1, INK);
const rosette = (b, x, y, c, l) => b.r(x + 1, y, 2, 1, c).r(x, y + 1, 4, 2, c).r(x + 1, y + 3, 2, 1, c).r(x + 1, y + 1, 2, 2, l).r(x, y + 4, 1, 3, c).r(x + 3, y + 4, 1, 3, c);
const writing = (b, x, y, w, rows, c, seed = 1) => { const R = rng(seed); for (let j = 0; j < rows; j++) b.r(x, y + j * 2, Math.max(2, w - ((R() * w * 0.4) | 0)), 1, c); return b; };
const route = (b, pts, c, gap = 0) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let k = 0; k <= n; k++) if (!gap || k % (gap + 1) !== gap) b.dot(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), c); } return b; };
const sheet = (b, w, h, c = PAPER) => { b.r(0, 0, w, h, c); const R = rng(w * 7 + h); for (let i = 0; i < (w * h) / 60; i++) b.dot((R() * w) | 0, (R() * h) | 0, '#dccda6'); return b; };
const blue = (b, w, h) => { b.r(0, 0, w, h, '#2f5a80'); for (let x = 3; x < w; x += 4) b.r(x, 0, 1, h, '#386690'); for (let y = 3; y < h; y += 4) b.r(0, y, w, 1, '#386690'); return b; };
const box = (b, x, y, w, h, c) => b.r(x, y, w, 1, c).r(x, y + h - 1, w, 1, c).r(x, y, 1, h, c).r(x + w - 1, y, 1, h, c);
const FOREST = { green: ['#2f6a38', '#4c9a48', '#8cc860'], gold: ['#8a3f22', '#d0702c', '#f2b04a'], pale: ['#3f7a3f', '#7ab850', '#c4e48a'] };

// ---- Paintings, prints and posters: (b, w, h) the inside of the frame ----
const PAINTINGS = {
  bees(b, w, h) {   // over a clover field, the hive at its edge
    sky(b, w, h, ['#a9d4ea', '#c8e4ee']); hill(b, w, h, 8, 2, 20, '#6fae52'); b.r(0, 9, w, 3, '#5a9a46');
    for (let x = 1; x < w; x += 3) b.dot(x, 9 + (x % 3), x % 2 ? '#e58ab0' : '#ffffff');
    b.r(2, 5, 5, 1, '#c98a3a').r(1, 6, 7, 1, '#e9b44c').r(1, 7, 7, 1, '#c98a3a').r(1, 8, 7, 1, '#e9b44c').dot(4, 8, INK);
    for (const [x, y] of [[11, 4], [17, 2], [22, 5]]) b.r(x, y, 3, 2, '#f4c430').r(x + 1, y, 1, 2, INK).r(x, y - 1, 2, 1, '#ffffff');
  },
  sunflower(b, w, h) { sky(b, w, h, ['#f2dca6']); b.r(6, 6, 1, 6, '#4c8a3e').r(3, 9, 3, 1, '#4c8a3e').r(7, 8, 3, 1, '#4c8a3e').ball(6, 4, 4, 4, ['#d08a1e', '#f0b830', '#ffd860']).ball(6, 4, 1.6, 1.6, ['#5a3418', '#7a4a24']); },
  shipbin(b, w, h) { sheet(b, w, h); box(b, 2, 4, 8, 6, '#6a5a48').r(1, 3, 10, 1, '#6a5a48').r(5, 4, 1, 6, '#a5947c').r(3, 6, 6, 1, '#a5947c').r(7, 11, 4, 1, '#8a7a64'); },
  harbour(b, w, h) { sky(b, w, h, ['#f0c890', '#e8a878']); sea(b, w, 6, 6, ['#2f6288', '#6fa4c4']); for (const [x, c] of [[1, RED], [5, '#f4ead2'], [9, '#5d8a4a']]) b.r(x, 7 + (x % 2), 3, 1, c).r(x + 1, 3, 1, 4, INK).r(x + 2, 3, 1, 3, '#ffffff'); },
  wedding(b, w, h) {   // sepia: the two of them, an arch of flowers
    b.r(0, 0, w, h, '#8a7048').r(0, 9, w, 3, '#6e5636'); for (let i = 0; i <= 16; i++) { const a = Math.PI * (i / 16); b.dot(Math.round(14 - Math.cos(a) * 9), Math.round(9 - Math.sin(a) * 8), i % 2 ? '#8a6a44' : '#f4ead2'); }
    b.r(10, 3, 3, 3, '#f0dcb8').r(10, 2, 3, 1, SEPIA).r(9, 6, 5, 6, '#4f3a26').r(11, 6, 1, 3, CREAM).r(15, 3, 3, 3, '#f0dcb8').r(14, 2, 5, 1, '#fffaf0').r(14, 3, 1, 5, '#fffaf0').r(18, 3, 1, 5, '#fffaf0').r(14, 6, 5, 3, '#fffaf0').r(13, 9, 7, 3, '#fffaf0').dot(14, 7, '#c98a7a');
  },
  redstripe(b, w, h) { sky(b, w, h, ['#a9cfe4', '#d8e8ea']); b.r(3, 2, 5, 1, '#ffffff').r(20, 1, 6, 1, '#ffffff'); sea(b, w, 8, 4, ['#2f6288', '#6fa4c4']); b.r(8, 7, 14, 1, '#f4ead2').r(9, 8, 12, 1, '#c8352f').r(10, 9, 10, 1, '#f4ead2').r(12, 4, 5, 3, '#8a5a32').r(13, 5, 1, 1, '#bfe0f2').r(18, 1, 1, 6, INK).r(19, 1, 3, 2, '#c8352f'); },
  lighthouse(b, w, h) { sky(b, w, h, ['#3a4a74', '#6a6a94', '#c98a7a']); sea(b, w, 9, 3, ['#2a4a6c', '#5a80a0']); b.r(5, 3, 3, 7, '#f4ead2').r(5, 5, 3, 1, RED).r(5, 8, 3, 1, RED).r(5, 1, 3, 2, '#ffe08a').r(5, 0, 3, 1, INK).r(8, 1, 4, 1, '#f2d79a').r(0, 2, 5, 1, '#f2d79a').r(3, 10, 7, 2, '#4c4a4c'); },
  spring(b, w, h) { sky(b, w, h, ['#bfe2ee', '#d8eee0', '#c4e4a8', '#8cc868']); for (const [x, y, s] of [[2, 14, 3], [9, 12, 3.4], [4, 20, 3.6], [10, 22, 3]]) oak(b, x, y, s, FOREST.pale); b.r(5, 22, 3, 5, '#d8c08a'); for (const [x, y] of [[1, 24], [3, 26], [9, 25], [11, 23]]) b.dot(x, y, '#f29ab8'); },
  autumn(b, w, h) { sky(b, w, h, ['#f2dcae', '#f0c88a']); b.r(0, 9, w, 3, '#b07a34'); for (const [x, s] of [[2, 3], [8, 3.4], [14, 2.8], [20, 3.4], [25, 3]]) oak(b, x, 9, s, FOREST.gold); for (let x = 1; x < w; x += 4) b.dot(x, 10 + (x % 2), '#f2b04a'); },
  winter(b, w, h) { sky(b, w, h, ['#c4d4e0', '#dfe8ee']); b.r(0, 8, w, 4, '#ffffff'); pine(b, 3, 9, 7, '#4a6a6a', true); pine(b, 8, 10, 8, '#3a5a5c', true); b.r(0, 11, 5, 1, '#c8d6e0'); },
  bluedot(b, w, h) { b.r(0, 0, w, h, '#6fae52'); hill(b, w, h, 6, 2, 3, '#62a048'); for (let i = 0; i < 9; i++) b.dot((i * 5) % w, 2 + ((i * 7) % 9), '#8cc860'); b.r(5, 5, 3, 2, '#7a4a2a').r(6, 7, 2, 2, '#2f6ad0').dot(6, 6, '#8ab4ff'); },
  poppies(b, w, h) { sky(b, w, h, ['#f4dc9a', '#f0c878']); b.r(0, 6, w, 6, '#8a9a3e'); for (const [x, y] of [[1, 8], [4, 6], [7, 9], [9, 6], [3, 10], [10, 10]]) b.r(x, y, 2, 1, '#d8402c').dot(x, y + 1, '#5a6a2a'); },
  ribbons(b, w, h) { b.r(0, 0, w, h, '#4f3a50'); [['#3f6fb4', '#a4c4ec'], ['#c8352f', '#f2a090'], ['#e9b43a', '#fff0b0'], ['#3f8a4a', '#a4dc9c'], ['#8a5aa8', '#d8b4ec']].forEach(([c, l], i) => rosette(b, 1 + i * 5.5 | 0, 2 + (i % 2) * 2, c, l)); },
  blueribbons(b, w, h) { b.r(0, 0, w, h, '#e8dcc0').r(0, 1, w, 1, SEPIA); for (const x of [0, 4, 8]) b.r(x + 1, 2, 1, 1, SEPIA).r(x, 3, 3, 3, '#2f5fae').dot(x + 1, 4, x === 4 ? GOLD : '#dcecff').r(x, 6, 1, 4, '#4a7ac8').r(x + 2, 6, 1, 4, '#2f5fae'); },
  halfbridge(b, w, h) {   // the left half inked, the right only dotted
    sheet(b, w, h); b.r(1, 4, 13, 1, INK).r(1, 5, 13, 1, '#8d8a84'); for (const x of [3, 10]) { b.r(x, 5, 2, 6, '#8d8a84').r(x, 5, 1, 6, INK); } b.r(5, 7, 5, 1, INK).dot(5, 8, INK).dot(9, 8, INK);
    for (let x = 15; x < 27; x += 2) b.dot(x, 4, '#b09a78'); for (let y = 6; y < 11; y += 2) b.dot(17, y, '#b09a78').dot(24, y, '#b09a78'); b.r(0, 11, w, 1, '#7fa9c4').r(20, 7, 1, 2, RED).dot(20, 10, RED).r(19, 6, 3, 1, RED);
  },
  roses(b, w, h) { b.r(0, 0, w, h, '#e4d8c4'); for (const [x, y, c] of [[4, 4, 0], [11, 6, 1], [18, 3, 0], [24, 7, 1]]) { b.r(x, y + 2, 1, 10 - y, '#4c7a3e').r(x + 1, y + 4, 2, 1, '#6a9a4e'); b.ball(x, y, 3, 2.8, c ? ['#a83a50', '#d86a80', '#f2a0ac'] : ['#8a1e30', '#c23a4a', '#e8707a']).r(x - 1, y - 1, 2, 1, c ? '#b84a60' : '#8a1e30').dot(x + 1, y, c ? '#b84a60' : '#8a1e30'); } },
  hut(b, w, h) { sky(b, w, h, ['#b8d0dc', '#d8e0d4']); hill(b, w, h, 6, 5, 9, '#8a9a8c'); b.r(0, 9, w, 3, '#6a8a50'); cottage(b, 3, 10, 6, 4, '#b08a5e', '#6a4428', '#ffe08a'); b.r(8, 2, 1, 2, '#6a6a70').dot(9, 1, '#e8eef0'); },
  stationmaster(b, w, h) { b.r(0, 0, w, h, '#5a4a3c').r(1, 1, 10, 10, '#6e5c48'); head(b, 4, 4, '#e8b890', '#8a8078').r(3, 1, 6, 2, '#20304a').r(2, 3, 8, 1, '#141e30').r(5, 2, 2, 1, GOLD).r(4, 6, 4, 1, '#8a8078').r(2, 8, 8, 4, '#20304a').dot(5, 9, GOLD).dot(5, 11, GOLD).r(4, 8, 1, 2, CREAM).r(7, 8, 1, 2, CREAM); },
  lanternnight(b, w, h) {   // a playbill: the lantern, a fiddle, and at the bottom, very small, his name
    b.r(0, 0, w, h, '#2a2440'); box(b, 1, 1, w - 2, h - 2, '#c98a3a'); centred(b, w, 3, 'MUSIC', GOLD);
    for (const [r, c] of [[6, '#4a3450'], [4.6, '#7a4a48']]) b.ball(9, 15, r, r, [c]); b.r(7, 12, 5, 6, '#ffd46a').r(8, 13, 3, 4, '#fff3c4').r(7, 11, 5, 1, INK).r(7, 18, 5, 1, INK).r(9, 9, 1, 2, INK);
    b.ball(20, 18, 2.6, 2.4, ['#7a3418', '#a8542a', '#d08040']).ball(20, 14.5, 2, 1.8, ['#7a3418', '#a8542a', '#d08040']).r(20, 8, 1, 6, '#3f2a1a').r(19, 8, 3, 1, '#3f2a1a').line(23, 9, 25, 20, CREAM).dot(20, 16, INK);
    b.r(5, 22, 18, 1, '#c8a878').r(8, 24, 6, 1, '#7a6a80').r(15, 24, 2, 1, '#7a6a80');
  },
  patchwork(b, w, h) { const C = ['#c8506a', '#e9b44c', '#5f8fb5', '#6a9a5a', '#e8dcc0', '#8a5aa8', '#d0703c'], s = 7; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (x / s) | 0, j = (y / s) | 0, c = C[(i * 3 + j * 5) % 7], a = x % s, q = y % s; b.dot(x, y, a === 0 || q === 0 ? ((x + y) % 2 ? '#fff6e0' : c) : (i + j) % 3 === 0 && (a + q) % 3 === 0 ? '#fff6e0' : (i + j) % 3 === 1 && Math.abs(a - 3) + Math.abs(q - 3) < 3 ? C[(i + j * 2 + 3) % 7] : c); } },
  moonwater(b, w, h) { sky(b, w, h, ['#24304e', '#34466c']); b.ball(6, 3, 2, 2, ['#f4ead2']); sea(b, w, 7, 5, ['#1e2c48', '#46608a']); b.r(5, 8, 3, 1, '#f4ead2').r(5, 10, 2, 1, '#f4ead2'); },
  constellations(b, w, h) { b.r(0, 0, w, h, '#1c2a4c'); route(b, [[1, 2], [4, 1], [6, 4], [10, 3]], '#8a9ac0', 1); route(b, [[2, 9], [5, 7], [9, 9], [10, 6]], '#8a9ac0', 1); for (const [x, y] of [[1, 2], [4, 1], [6, 4], [10, 3], [2, 9], [5, 7], [9, 9], [10, 6]]) b.dot(x, y, '#ffffff'); b.dot(8, 1, '#6a7aa8').dot(1, 6, '#6a7aa8'); },
  city(b, w, h) { sky(b, w, h, ['#4a4a78', '#a06a88', '#f0a070']); const R = rng(9); [[0, 5, 4], [4, 8, 3], [7, 4, 4], [11, 10, 3], [14, 6, 4], [18, 9, 3], [21, 5, 4], [25, 7, 3]].forEach(([x, t, n]) => { b.r(x, h - t, n, t, x % 2 ? '#2c2c48' : '#383858'); for (let y = h - t + 1; y < h - 1; y += 2) for (let i = 0; i < n - 1; i += 2) if (R() < 0.7) b.dot(x + i + (n > 3 ? 1 : 0), y, '#ffd46a'); }); b.r(12, 1, 1, 1, '#c8c8e0'); },
  postroad(b, w, h) { sky(b, w, h, ['#f0a868', '#f4c888']); hill(b, w, h, 7, 3, 2, '#a85a44'); b.r(0, 8, w, 4, '#c87a4c').line(5, 7, 1, 11, '#f0dca8').line(6, 7, 8, 11, '#f0dca8').r(8, 5, 3, 2, '#3f6fb4').r(9, 7, 1, 3, '#5a3f28'); },
  thelantern(b, w, h) { sky(b, w, h, ['#2c2c50', '#5a4468', '#a8605c']); b.r(0, 10, w, 2, '#4a3a34'); b.r(6, 5, 16, 5, '#a87850').r(5, 4, 18, 1, '#7a3a28').r(7, 2, 14, 2, '#8f4a34').r(18, 0, 2, 3, '#5a5058').r(13, 7, 2, 3, '#4a2c1a'); for (const x of [8, 11, 16, 19]) b.r(x, 6, 2, 2, '#ffd46a'); b.r(23, 4, 3, 1, INK).r(24, 5, 2, 3, '#ffe9a0').r(23, 8, 4, 1, INK).dot(22, 6, '#c98a5a').dot(27, 6, '#c98a5a'); },
  herbal(b, w, h) { sheet(b, w, h); b.r(6, 2, 1, 8, '#4c7a3e').r(3, 4, 3, 1, '#6a9a4e').r(7, 3, 3, 1, '#6a9a4e').r(3, 7, 3, 1, '#6a9a4e').r(7, 6, 3, 1, '#6a9a4e').ball(6, 2, 1.6, 1.4, ['#8a5aa8', '#b88ad0']).r(5, 10, 1, 2, '#8a5a32').r(7, 10, 1, 1, '#8a5a32'); },
  oldtown(b, w, h) { sky(b, w, h, ['#e2cfa4', '#d6bf90']); hill(b, w, h, 7, 4, 7, '#b89e70'); hill(b, w, h, 8, 3, 23, '#a88c5e'); b.r(0, 9, w, 3, '#947a50'); for (const x of [4, 12, 20]) cottage(b, x, 10, 5, 3, '#e8d8b0', '#6a4c30', '#5a4028'); b.r(0, 11, w, 1, '#c8b080'); },
  tallship(b, w, h) { sky(b, w, h, ['#8ab8d4', '#c4dce4']); sea(b, w, 9, 3, ['#2f6288', '#6fa4c4']); b.r(7, 8, 14, 1, '#6a4428').r(8, 9, 12, 1, '#4a2c18').r(20, 7, 3, 1, '#6a4428'); for (const x of [10, 14, 18]) b.r(x, 1, 1, 7, INK).r(x - 1, 2, 3, 2, CREAM).r(x - 1, 5, 3, 2, '#dccfae'); },
  crystals(b, w, h) { b.r(0, 0, w, h, '#241a36'); hill(b, w, h, 10, 2, 8, '#3a2c50'); for (const [x, t, c, l] of [[3, 6, '#8a5ac0', '#d0a8f4'], [8, 8, '#a86ae0', '#ecd0ff'], [13, 5, '#5a7ad0', '#b4ccff'], [18, 9, '#8a5ac0', '#d0a8f4'], [23, 6, '#a86ae0', '#ecd0ff']]) b.r(x, h - t, 3, t, c).r(x + 1, h - t - 1, 1, 1, l).r(x, h - t, 1, t, l); },
  diggings(b, w, h) { sky(b, w, h, ['#f4d08a', '#f0b060']); hill(b, w, h, 8, 3, 5, '#d89850'); b.r(0, 9, w, 3, '#c08040'); b.r(8, 7, 12, 1, CREAM); for (let x = 9; x < 19; x += 2) b.r(x, 5, 1, 2, CREAM).dot(x, 8, CREAM); b.r(20, 5, 4, 3, CREAM).dot(22, 6, INK).r(3, 6, 1, 4, '#6a4428').r(2, 10, 3, 1, IRON[2]); },
  founder(b, w, h) { b.r(0, 0, w, h, '#4a2c34').r(0, 0, 6, h, '#7a2c30').r(22, 0, 6, h, '#7a2c30'); for (const x of [1, 4, 23, 26]) b.r(x, 0, 1, h, '#9a4040'); head(b, 12, 3, '#e4b48c', '#d8d4cc').r(12, 1, 4, 1, '#d8d4cc').r(12, 2, 2, 1, '#6a5a50').r(12, 6, 4, 1, '#d8d4cc').r(9, 8, 10, 4, '#26303f').r(13, 7, 2, 4, CREAM).dot(16, 9, GOLD); },
  thisweek(b, w, h) { sky(b, w, h, ['#1e2a4c', '#34406c']); b.ball(22, 4, 3, 3, ['#f4e3a4', '#fff6d0']); b.r(3, 3, 5, 5, '#e8b890').r(2, 1, 7, 2, INK).r(1, 3, 9, 1, INK).r(3, 4, 5, 2, '#7a1e28').dot(4, 5, '#ffffff').dot(6, 5, '#ffffff').r(1, 8, 10, 4, '#7a1e28'); b.r(12, 8, 14, 1, GOLD).r(12, 10, 10, 1, '#c8a878'); },
  comingsoon(b, w, h) { b.r(0, 0, w, h, '#8a2f22'); centred(b, w, 0, 'COMING', '#ffe08a'); centred(b, w, 6, 'SOON', '#ffe08a'); b.r(1, 7, 4, 3, '#5f8fb5').r(1, 9, 4, 1, '#4c8a3e').r(23, 7, 4, 3, '#5f8fb5').r(23, 9, 4, 1, '#4c8a3e'); },
  dunecloth(b, w, h) { const C = ['#b5452f', '#e9b44c', '#2f6a78', '#e8dcc0']; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = Math.abs((x % 8) - 4) + Math.abs(y - 5.5); b.dot(x, y, y < 1 || y > 10 ? C[2] : k < 2 ? C[3] : k < 3.5 ? C[1] : k < 5 ? C[0] : '#8a2f22'); } },
  caravan(b, w, h) { sky(b, w, h, ['#6fb0d0', '#f2d49a']); hill(b, w, h, 8, 3, 4, '#e0b060'); hill(b, w, h, 10, 3, 22, '#cc9448'); for (const x of [6, 13, 20]) b.r(x, 5, 4, 2, '#7a4a28').r(x + 1, 4, 2, 1, '#7a4a28').r(x + 4, 3, 1, 3, '#7a4a28').r(x + 4, 3, 2, 1, '#7a4a28').r(x, 7, 1, 2, '#7a4a28').r(x + 3, 7, 1, 2, '#7a4a28').r(x + 1, 3, 2, 1, RED); },
  aces(b, w, h) { b.r(0, 0, w, h, '#1f4a34'); for (const [x, c, y] of [[3, INK, 1], [11, '#c8352f', 0], [19, INK, 1]]) { b.r(x, y, 7, 10, '#fffaf0').dot(x + 1, y + 1, c); const X = x + 3, Y = y + 5; b.r(X - 1, Y - 1, 3, 2, c).dot(X, Y - 2, c).r(X, Y + 1, 1, 1, c).dot(x + 5, y + 8, c); } },
  dice(b, w, h) { b.r(0, 0, w, h, '#5c1a2a'); for (const [x, y, p] of [[4, 2, [[1, 1], [5, 1], [3, 3], [1, 5], [5, 5]]], [16, 3, [[1, 1], [3, 3], [5, 5]]]]) { b.r(x, y, 7, 7, '#fffaf0').r(x, y + 7, 7, 1, '#c8b8a0'); for (const [i, j] of p) b.dot(x + i, y + j, INK); } },
  fortune(b, w, h) { b.r(0, 0, w, h, '#2f2a5a'); b.ball(14, 6, 5.6, 5.6, [GOLD]); for (let y = 0; y < 12; y++) for (let x = 8; x < 20; x++) { const a = x - 13.5, c = y - 5.5; if (Math.hypot(a, c) < 4.8) b.dot(x, y, ((Math.atan2(c, a) + Math.PI) / (Math.PI / 4) | 0) % 2 ? '#c8352f' : '#f4ead2'); } b.r(13, 5, 2, 2, GOLD); for (const x of [3, 23]) b.r(x, 5, 3, 1, GOLD).r(x + 1, 4, 1, 3, GOLD); },
  goldpile(b, w, h) { b.r(0, 0, w, h, '#1f3f3a'); const R = rng(5); for (let j = 0; j < 5; j++) for (let x = 3 + j * 2; x < 25 - j * 2; x += 3) b.r(x + (j % 2), 10 - j * 2, 3, 2, R() < 0.5 ? '#e9b43a' : '#f6d470').r(x + (j % 2), 11 - j * 2, 3, 1, '#a87820'); b.dot(5, 2, '#fff6d0').dot(23, 3, '#fff6d0'); },
  prizecow(b, w, h) {   // great love and no skill
    b.r(0, 0, w, h, '#9ad0ee').r(0, 8, w, 4, '#6fbe4c').ball(39, 3, 2, 2, ['#ffe04a']); b.r(10, 2, 20, 6, '#fffaf0').r(12, 3, 5, 3, INK).r(21, 2, 4, 4, INK).r(26, 5, 3, 2, INK); for (const [x, t] of [[11, 3], [15, 2], [25, 3], [28, 2]]) b.r(x, 8, 2, t, '#fffaf0').r(x, 8 + t, 2, 1, INK);
    b.r(30, 1, 6, 5, '#fffaf0').r(30, 0, 1, 1, GOLD).r(35, 0, 1, 1, GOLD).r(32, 4, 4, 2, '#f2a0ac').dot(32, 2, INK).dot(35, 2, INK).r(9, 3, 1, 5, '#fffaf0').r(30, 6, 2, 3, '#2f5fae').r(18, 8, 3, 1, '#f2a0ac');
  },
};

// ---- Maps, plans and notices: on paper, pinned up ----
const flag = (b, x, y, c = RED) => b.r(x, y - 3, 1, 4, INK).r(x + 1, y - 3, 2, 2, c);
const rose = (b, x, y) => b.r(x, y - 2, 1, 5, SEPIA).r(x - 2, y, 5, 1, SEPIA).dot(x, y - 2, RED);
const LEVELS = [['#8a7a4e', '#5d8a4a'], ['#5a7a80', '#7fc0c8'], ['#8a94a8', '#dfeaf2'], ['#6a4a80', '#c08af0'], ['#4a3038', '#e8602c']];
const CHARTS = {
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
  farm(b, w, h) { sheet(b, w, h); box(b, 1, 1, 10, 10, SEPIA).r(2, 7, 3, 3, '#a5793f').r(2, 8, 3, 1, '#7a5228').r(7, 8, 3, 2, '#5f8fb5').r(3, 5, 6, 1, '#c8a870'); b.r(6, 2, 1, 3, '#e8a81e').r(5, 3, 3, 1, '#e8a81e').r(2, 2, 2, 2, RED); },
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

// ---- Trophies: b is the whole piece, the mount drawn first ----
const mount = (b, w, h, x = 1, n = w - 2) => b.r(x, 3, n, h - 5, '#4a2c18').r(x + 1, 3, n - 2, h - 6, '#7a4c2a').r(x + 1, 3, n - 2, 1, '#a5703f').r(x + 2, h - 4, n - 4, 1, '#5c371e').r(x + (n >> 1) - 2, h - 4, 5, 1, GOLD).r(x, h - 2, n, 1, '#1f1812');
const fishOn = (b, x, y, n, t, [d, m, l], fin) => { for (let i = 0; i < n; i++) { const k = Math.round(t * Math.sin(Math.PI * Math.min(1, (i + 1.5) / (n + 1)) ** 0.8)); b.r(x + i, y - k, 1, k, d).r(x + i, y, 1, k, l).r(x + i, y - (k >> 1), 1, 2, m); } return b.r(x + n, y - t, 2, t * 2, fin).r(x + n, y - 1, 1, 2, m).r(x + n + 1, y - 1, 1, 2, '#7a4c2a').r(x + (n >> 1), y - t - 1, 3, 1, fin).dot(x + 2, y - 1, '#ffffff').dot(x + 2, y, INK); };
const TROPHIES = {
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

// ---- Chalkboards: the inside of the slate ----
const CHALK = '#e8ece0', DUST = '#8aa094';
const BOARDS = {
  stars(b, w, h) { centred(b, w, 1, 'STARS', CHALK); b.ball(6, 15, 3.4, 3.4, [DUST]).ball(8, 14, 3, 3, ['#2f4a3a']); for (const [x, y] of [[14, 9], [20, 11], [24, 16], [17, 17]]) b.r(x - 1, y, 3, 1, CHALK).r(x, y - 1, 1, 3, CHALK); route(b, [[14, 9], [20, 11], [24, 16], [17, 17], [14, 9]], DUST, 1); b.r(3, 21, 21, 1, CHALK).r(3, 20, 1, 3, CHALK).r(23, 20, 1, 3, CHALK).r(11, 23, 6, 1, DUST); },
  rivers(b, w, h) { centred(b, w, 1, 'RIVERS', CHALK); for (const x of [6, 12]) b.line(x - 3, 12, x, 8, DUST).line(x, 8, x + 3, 12, DUST); route(b, [[9, 12], [13, 15], [21, 15], [27, 19], [38, 19]], '#8ad0f0'); route(b, [[9, 13], [13, 16], [21, 16], [27, 20], [38, 20]], '#8ad0f0'); route(b, [[24, 9], [22, 12], [23, 16]], '#8ad0f0'); b.ball(38, 19, 3.6, 3, ['#5a9cc0']).r(16, 18, 5, 1, CHALK).r(29, 14, 7, 1, CHALK).line(32, 15, 32, 17, CHALK).r(3, 20, 6, 1, DUST); },
  timetable(b, w, h) { for (let i = 0; i < 5; i++) { b.r(1, 1 + i * 2, 3, 1, i === 3 ? '#ffe08a' : DUST).r(6, 1 + i * 2, 4, 1, i === 3 ? '#ffe08a' : DUST); if (i !== 3) b.r(0, 1 + i * 2, w, 1, '#c86a5a').dot(2, 1 + i * 2, DUST).dot(7, 1 + i * 2, DUST); } },
};

// ---- On pegs, shelves and tool boards: b is the whole piece ----
const rail = (b, w, y = 2) => b.r(1, y, w - 2, 2, '#4a2c18').r(1, y, w - 2, 1, '#8a5a32');
const bridle = (b, x, y, c) => b.r(x + 1, y, 4, 1, c).r(x, y + 1, 1, 7, c).r(x + 5, y + 1, 1, 7, c).r(x, y + 2, 6, 1, c).r(x + 1, y + 6, 4, 1, c).dot(x, y + 7, '#e9e4d0').dot(x + 5, y + 7, '#e9e4d0').r(x + 1, y + 8, 1, 3, c).r(x + 4, y + 8, 1, 3, c).r(x + 2, y + 11, 2, 1, c).r(x + 2, y - 1, 2, 1, INK);
const rope = (b, x, y) => box(b, x, y, 5, 9, '#c9a870').r(x + 1, y + 1, 1, 7, '#e3c890').r(x + 3, y + 1, 1, 7, '#a58450').r(x - 1, y + 3, 7, 2, '#a58450');
const pegboard = (b, w, h) => { b.r(1, 2, w - 2, h - 4, '#a5853e').r(2, 2, w - 4, h - 5, '#c9a35a').r(2, 2, w - 4, 1, '#e3c47a'); for (let y = 4; y < h - 3; y += 3) for (let x = 3; x < w - 3; x += 3) b.dot(x, y, '#b39048'); return b; };
const stick = (b, x, y, n) => b.r(x, y, 2, n, '#6e4626').r(x, y, 1, n, '#b08050');
const HANGING = {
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
  gardentools(b, w, h) { pegboard(b, w, h); stick(b, 3, 4, 4); b.r(3, 8, 2, 4, IRON[2]).r(3, 8, 1, 4, IRON[3]).dot(3, 12, IRON[2]); stick(b, 7, 4, 3); b.r(7, 7, 2, 5, IRON[1]).dot(7, 12, IRON[3]); stick(b, 12, 4, 4); b.r(11, 8, 4, 1, IRON[2]).r(11, 9, 1, 3, IRON[3]).r(13, 9, 1, 3, IRON[3]); },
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
};

// Shop signs: their words, cut into the board.
const SIGNS = { fenns: "FENN'S", anvil: 'THE ANVIL', brams: "BRAM'S" };

// ---- Things that stand on the floor and are one of a kind: b reaches UP px above the piece; f its second colour ----
export const UP = 12;
const under = (b, w, h) => b.r(1, h - 1, w - 2, 1, '#2a211a');
const plank = (b, x, y, w, n, c = ['#4a2c18', '#7a4c2a', '#a5703f']) => b.r(x, y, w, n, c[1]).r(x, y, w, 1, c[2]).r(x, y + n - 1, w, 1, c[0]);
const bench = (b, w, h) => { under(b, w, h); for (const x of [2, w - 4]) b.r(x, h - 8, 2, 7, '#4a2c18').r(x, h - 8, 1, 7, '#7a4c2a'); return plank(b, 1, h - 13, w - 2, 6); };
const easel = (b, w, h) => b.line(4, h - 9, 2, h - 2, '#6e4626').line(11, h - 9, 13, h - 2, '#6e4626').r(7, h - 25, 2, 23, '#5a3a20').r(1, h - 9, 14, 2, '#a5753f').r(1, h - 8, 14, 1, '#6e4626').r(2, h - 22, 12, 13, '#8a5a32').r(2, h - 22, 12, 1, '#c9955a');
const FLOOR = {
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
};

// Every picture: how it hangs, and what draws it.
const kinds = { painting: PAINTINGS, chart: CHARTS, plaque: TROPHIES, board: BOARDS, sign: SIGNS, hung: HANGING, floor: FLOOR };
export const WALL_PICS = Object.fromEntries(Object.entries(kinds).flatMap(([kind, set]) => Object.keys(set).map((pic) => [pic, kind])));

// The picture named pic at w x h px (its piece's block; one on the floor stands UP px taller), frame the piece's second colour.
export function wallPicture(pic, w, h, frame = '#c9a35a') {
  const kind = WALL_PICS[pic], b = new Brush(w, h + (kind === 'floor' ? UP : 0));
  if (kind === 'floor') { FLOOR[pic](b, w, h + UP, frame); return b; }
  if (kind === 'plaque' || kind === 'hung') { kinds[kind][pic](b, w, h); return b; }
  if (kind === 'sign') {
    const c = SIGNS[pic] === 'THE ANVIL' ? ['#241c16', '#3f3226', '#6a5844', '#ffb060'] : pic === 'fenns' ? ['#34492f', '#5d7a4a', '#88a870', '#ffe9a8'] : ['#4a2e18', '#7a5230', '#a87a4c', '#ffe08a'];
    b.r(4, 0, 1, 3, IRON[2]).r(w - 5, 0, 1, 3, IRON[2]).r(1, 2, w - 2, 12, c[0]).r(2, 3, w - 4, 10, c[1]).r(1, 2, w - 2, 1, c[2]).r(1, 14, w - 2, 1, '#1f1812');
    text(b, Math.floor((w - wide(SIGNS[pic])) / 2), 6, SIGNS[pic], c[0]); text(b, Math.floor((w - wide(SIGNS[pic])) / 2), 5, SIGNS[pic], c[3]);
    return b;
  }
  const inside = new Brush(w - 4, h - 4); if (kind === 'board') inside.r(0, 0, w - 4, h - 4, '#2f4a3a').r(w - 14, h - 9, 7, 2, '#375444');
  kinds[kind][pic](inside, w - 4, h - 4);
  const rim = kind === 'board' ? '#a5753f' : kind === 'chart' ? '#cdbb90' : frame;
  b.r(1, h - 1, w - 2, 1, '#1f1812').r(1, 1, w - 2, h - 2, tone(rim, 0.62)).r(1, 1, w - 2, 1, tone(rim, 1.25)).r(1, 1, 1, h - 3, rim);
  lay(b, inside, 2, 2);
  if (kind === 'chart') for (const [x, y] of [[2, 1], [w - 3, 1]]) b.r(x, y, 1, 2, RED);
  if (kind === 'board') b.r(3, h - 2, 4, 1, '#ffffff');
  return b;
}

const kept = new Map();
export function drawWallPicture(c, p, W, H, frame) {
  const key = `${p.pic}:${W}x${H}:${frame}`;
  if (!kept.has(key)) { const b = wallPicture(p.pic, W, H, frame), cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h }); b.paint(cv.getContext('2d'), 0, 0); kept.set(key, cv); }
  c.drawImage(kept.get(key), p.x * 16, p.y * 16 - (WALL_PICS[p.pic] === 'floor' ? UP : 0));
}
