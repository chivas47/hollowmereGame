// 268: the neighbours' homes from the lane, each built from what its owner does, so you can tell whose it is without
// knocking: Ines lives in a hive, Rook under a boat. All stand on three by two tiles with the door in the middle of the
// front (x 19 to 28); a roof may rise 14 px over them. Windows come from data/houses.js. How to add one:
// docs/WORLD_BUILDING.md, "The front of a home". These drawings are what tools/sprites/buildings.mjs puts on the
// building sheets, and the fallback until the sheets load.
import { T } from '../core/constants.js';
import { HOUSES } from '../data/houses.js';
import { r } from './pixel.js';
import { SNOW, boardWall, braceDoor, chimneyArt, doorArt, plankWall, tone, windowArt } from './buildingParts.js';

const SHADE = 'rgba(0,0,0,.22)', DARK = '#2f241a', RIM = '#a9bcc9', GREENS = ['#3f7a38', '#5da34a', '#86c266'];
const spot = (x, y) => { const n = Math.imul(x * 374761 + y * 668265 + 97, 1274126177); return ((n ^ (n >>> 13)) >>> 0) % 100; };   // 0 to 99, always the same for a pixel

// ---- Roofs: any outline, one column at a time. top(x) to bot(x), painted by a covering, then edged and snowed on ----
// A covering says how light a pixel is: (x, y, d: px under the top, e: px over the eave) -> tone.
const COVER = {
  shingle: (x, y, d, e) => (e % 3 === 0 ? 0.78 : (x + (Math.floor(e / 3) % 2) * 2) % 4 === 0 ? 0.8 : e % 3 === 2 ? 1.1 : 1),
  slate: (x, y, d, e) => (e % 3 === 0 ? 0.72 : (x + (Math.floor(e / 3) % 2) * 3) % 6 === 0 ? 0.72 : [0.9, 1, 1.12][spot(Math.floor((x + (Math.floor(e / 3) % 2) * 3) / 6), Math.floor(e / 3)) % 3]),
  scallop: (x, y, d, e) => { const row = Math.floor(e / 3), i = (x + (row % 2) * 2) % 4; return e % 3 === 0 ? (i === 0 ? 0.62 : 0.86) : i === 0 ? 0.74 : e % 3 === 2 && i === 2 ? 1.22 : 1.04; },
  straw: (x, y) => [0.82, 0.94, 1, 1.12, 1.24][spot(x, y >> 2) % 5],
  tin: (x) => [0.74, 1.22, 1, 0.92][((x % 4) + 4) % 4],
  turf: (x, y) => [0.74, 0.88, 1, 1, 1.14][spot(x >> 1, y) % 5],
  bark: (x, y, d, e) => (e % 4 === 0 ? 0.64 : spot(x, e >> 2) < 22 ? 0.74 : e % 4 === 3 ? 1.14 : 1),
};
function roof(b, x0, x1, top, bot, col, cover, snow, o = {}) {
  for (let x = x0; x <= x1; x++) {
    const a = Math.round(top(x)), z = Math.round(bot(x)), side = x === x0 || x === x1 || Math.round(top(x - 1)) !== a || Math.round(top(x + 1)) !== a;
    for (let y = a; y <= z; y++) {
      const d = y - a, e = z - y;
      let c = tone(col, COVER[cover](x + 60, y + 60, d, e));
      if (d === 0) c = tone(col, side ? 0.42 : 1.3);
      else if (d === 1 && x < 24 && side) c = tone(col, 1.25);
      if (x === x0 || x === x1 || e === 0) c = tone(col, 0.42);
      else if (e === 1 && !o.plain) c = tone(col, 0.6);
      b(x, y, 1, 1, c);
    }
    if (snow) { const n = Math.min(z - a, 3 + (spot(x >> 1, 7) % 3)); b(x, a, 1, n, SNOW); b(x, a, 1, 1, RIM); b(x, a + n, 1, 1, '#cfdde6'); if (!o.plain && x % 3) b(x, z, 1, 1, SNOW); }
  }
}
const hip = (l, w, y, slope = 1) => (x) => y + Math.max(0, Math.max(l - x, x - (l + w - 1))) * slope;   // a flat ridge from l, w wide, at y, falling to both sides
const peak = (y, slope = 1) => (x) => y + Math.floor(Math.abs(x - 23.5)) * slope;                       // a point in the middle
const flat = (y) => () => y;

// ---- Walls ----
const foot = (b, x, y, w) => { b(x, y, w, 2, '#8d877e'); b(x, y + 1, w, 1, '#6f6a62'); for (let i = x + 2; i < x + w - 1; i += 5) b(i, y, 1, 1, '#6f6a62'); };
function plaster(b, x, y, w, h, col) {
  b(x, y, w, h, col);
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const n = spot(i, j); if (n < 5) b(i, j, 1, 1, tone(col, 0.9)); else if (n > 95) b(i, j, 1, 1, tone(col, 1.35)); }
  b(x, y, w, 2, tone(col, 0.72)); b(x, y, 1, h, tone(col, 0.8)); b(x + w - 1, y, 1, h, tone(col, 0.66)); foot(b, x, y + h - 2, w);
}
// Stones in courses, each its own shade. bw, bh: a stone; loose: they are not all one length.
function stones(b, x, y, w, h, col, bw, bh, loose) {
  b(x, y, w, h, tone(col, 0.62));
  for (let j = 0, row = 0; j < h; j += bh, row++) for (let i = row % 2 ? -(bw >> 1) : 0, n = 0; i < w; n++) {
    const len = loose ? bw - 2 + (spot(n, row) % 4) : bw, l = Math.max(0, i), z = Math.min(w, i + len - 1), hh = Math.min(bh - 1, h - j), c = tone(col, [0.86, 0.95, 1, 1.12][spot(n + 9, row) % 4]);
    if (z > l && hh > 0) { b(x + l, y + j, z - l, hh, c); b(x + l, y + j, z - l, 1, tone(c, 1.2)); }
    i += len;
  }
  b(x, y, w, 2, SHADE); b(x + w - 1, y, 1, h, SHADE);
}
function logs(b, x, y, w, h, col) {
  for (let j = 0; j < h; j += 4) {
    b(x, y + j, w, 4, col); b(x, y + j, w, 1, tone(col, 1.25)); b(x, y + j + 3, w, 1, tone(col, 0.5)); b(x, y + j + 2, w, 1, tone(col, 0.8));
    for (const e of [x - 2, x + w]) { b(e, y + j, 2, 3, tone(col, 1.4)); b(e, y + j + 3, 2, 1, tone(col, 0.5)); b(e === x + w ? e : e + 1, y + j + 1, 1, 1, tone(col, 0.75)); }
  }
  b(x, y, w, 2, SHADE);
}
function weave(b, x, y, w, h, col) {   // withies over and under
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 4) { const over = ((i >> 2) + (j >> 1)) % 2, n = Math.min(4, w - i); b(x + i, y + j, n, 2, tone(col, over ? 1.12 : 0.82)); b(x + i, y + j + 1, n, 1, tone(col, over ? 0.92 : 0.62)); }
  b(x, y, w, 2, SHADE); b(x, y, 1, h, tone(col, 0.55)); b(x + w - 1, y, 1, h, tone(col, 0.5));
}

// ---- What stands on and by them ----
const win = (g, X, Y, w, trim, box) => {
  if (!w.round) return windowArt(g, X + w.x, Y + w.y, w.w, w.h, trim, box);
  const at = (x, y, a, c, k) => r(g, X + w.x + x, Y + w.y + y, a, c, k), n = w.w;
  at(1, -1, n - 2, n + 2, '#3f2f22'); at(-1, 1, n + 2, n - 2, '#3f2f22'); at(0, 0, n, n, '#3f2f22');
  at(1, 0, n - 2, n, trim); at(0, 1, n, n - 2, trim); at(1, 2, n - 2, n - 4, '#5e9cc4'); at(2, 1, n - 4, n - 2, '#5e9cc4');
  at(2, 1, n - 4, 2, '#8fc8e8'); at(1, 2, n - 2, 1, '#8fc8e8'); at(2, 2, 2, 1, '#e4f4fb'); at(2, 3, 1, 1, '#e4f4fb');
};
const stonePipe = (b, x, y, w, h, snow) => { stones(b, x, y, w, h, '#8f8a82', 4, 3, true); b(x - 1, y - 1, w + 2, 2, '#57534e'); b(x - 1, y - 1, w + 2, 1, snow ? SNOW : '#a39f97'); };
const flowers = (b, x, y, w, cols, snow) => { for (let i = 0; i < w; i++) { b(x + i, y - (i % 2), 1, 2 + (i % 2), GREENS[i % 3]); if (i % 2 === 0) b(x + i, y - 1 - (i % 4 ? 1 : 0), 1, 1, snow ? SNOW : cols[(i >> 1) % cols.length]); } };
const letters = { H: '101101111101101', A: '010101111101101', L: '100100100100111', T: '111010010010010', B: '110101110101110', C: '011100100100011' };
const write = (b, x, y, word, col) => [...word].forEach((ch, n) => [...letters[ch]].forEach((on, i) => { if (on === '1') b(x + n * 4 + (i % 3), y + Math.floor(i / 3), 1, 1, col); }));
const roundDoor = (b, g, X, Y, col) => { doorArt(g, X + 19, Y + 19, 10, 11, col); b(19, 18, 10, 1, '#3a2a1e'); b(20, 17, 8, 1, '#3a2a1e'); b(20, 18, 8, 2, tone(col, 1.12)); b(18, 18, 1, 2, '#3a2a1e'); };

// ---- The homes. (b: a rect from the house's corner; g, X, Y: the canvas and that corner; W: its windows; snow) ----
export const HOUSE_ART = {
  // Ines keeps bees, and lives in a skep: a dome of coiled straw with the bees' own door in it, honey-coloured walls.
  ines({ b, g, X, Y, W, snow }) {
    plaster(b, 5, 13, 38, 18, '#f0cd78');
    const dome = (x) => 14 - 25 * Math.sqrt(Math.max(0, 1 - ((x - 23.5) / 25.5) ** 2));
    chimneyArt(g, X + 35, Y - 8, 5, 10, snow);
    roof(b, -1, 48, dome, flat(14), '#dda63c', 'straw', snow);
    for (let k = 0; k < 5; k++) { const y = -5 + k * 4, half = 25.5 * Math.sqrt(1 - ((14 - y) / 25) ** 2) - 1; for (let x = Math.ceil(23.5 - half); x < 23.5 + half; x++) if (!snow || y > -3) b(x, y, 1, 1, x % 3 ? '#a8742a' : '#7e5520'); }   // the coils, bound
    b(20, 0, 8, 6, '#7e5520'); b(21, -1, 6, 8, '#7e5520'); b(21, 0, 6, 6, '#2a1c12'); b(19, 7, 10, 1, '#f4d88a'); b(19, 8, 10, 1, '#7e5520');
    for (const [x, y] of [[17, 1], [30, 4], [31, -2], [15, 6], [25, 3]]) if (!snow) { b(x, y, 2, 1, '#2a1c12'); b(x + 1, y, 1, 1, '#ffd23f'); b(x, y - 1, 1, 1, '#ffffff'); }
    W.forEach((w) => win(g, X, Y, w, '#b5752a')); roundDoor(b, g, X, Y, '#8a5a32');
    b(40, 20, 8, 11, '#5c4632'); for (const [y, c] of [[21, '#f4ead2'], [25, '#f0c850'], [28, '#f4ead2']]) { b(41, y, 6, 3, c); b(41, y, 6, 1, '#ffffff'); b(43, y + 1, 2, 1, '#5c4632'); } b(39, 19, 10, 2, snow ? SNOW : '#8a6440');   // a hive by the wall
  },
  // Bram was the valley's carpenter: a tall gable in pegged oak, carved barge boards, the saw he no longer uses over the door.
  bram({ b, g, X, Y, W, snow }) {
    const top = peak(-13);
    for (let x = 4; x < 44; x++) b(x, top(x) + 2, 1, 29 - top(x), tone('#c2935a', x % 4 === 0 ? 0.76 : x % 4 === 1 ? 1.12 : 1));
    foot(b, 4, 29, 40); chimneyArt(g, X + 37, Y - 9, 5, 14, snow);
    b(4, 12, 40, 3, '#6e4323'); b(4, 12, 40, 1, '#94623a'); b(4, 14, 2, 15, '#6e4323'); b(42, 14, 2, 15, '#6e4323'); b(23, -9, 2, 7, '#6e4323');
    for (const x of [5, 14, 33, 42]) b(x, 13, 1, 1, '#e8c088');
    for (let i = 0; i < 8; i++) { b(12 + i, 11 - i, 2, 1, '#6e4323'); b(34 - i, 11 - i, 2, 1, '#6e4323'); }
    roof(b, -1, 48, top, (x) => top(x) + 4, '#5d7a4a', 'shingle', snow, { plain: true });
    for (let x = 1; x < 47; x++) b(x, top(x) + 5, 1, 1, x % 3 ? '#f0d8a4' : '#b98a52');   // the carving
    b(14, 5, 15, 5, '#2f363c'); b(15, 6, 14, 3, '#c9d2d8'); b(15, 6, 14, 1, '#f4f8fa'); for (let x = 14; x < 28; x += 2) b(x, 9, 1, 1, '#c9d2d8'); b(28, 4, 6, 6, '#5c371e'); b(29, 5, 4, 4, '#c0443a'); b(30, 6, 2, 2, '#5c371e');   // the saw
    W.forEach((w) => win(g, X, Y, w, '#e8d0a0')); doorArt(g, X + 19, Y + 19, 10, 11, '#3f6a3a');
    for (const [x, y] of [[33, 27], [37, 27], [41, 27], [35, 24], [39, 24]]) { b(x, y, 4, 4, '#5c371e'); b(x, y, 3, 3, '#d8a868'); b(x + 1, y + 1, 1, 1, '#8a5a32'); } if (snow) b(35, 23, 8, 1, SNOW);
  },
  // Odile mends nets: a grey-blue fisher's house with a net hung to dry across the front and a grayling for a weathervane.
  odile({ b, g, X, Y, W, snow }) {
    boardWall(g, X + 4, Y + 11, 40, 20, '#9db8c4');
    b(4, 13, 2, 16, '#eef4f4'); b(42, 13, 2, 16, '#c4d2d6'); chimneyArt(g, X + 35, Y - 4, 5, 8, snow);
    roof(b, 0, 47, hip(12, 24, -1), flat(12), '#3f6478', 'slate', snow);
    b(14, -7, 1, 7, DARK); b(12, -5, 5, 1, DARK);
    const fish = (x, y, w, h, c) => b(5 + x, -14 + y, w, h, c); fish(1, 2, 13, 5, '#2c4654'); fish(0, 3, 15, 3, '#2c4654'); fish(3, 0, 6, 2, '#2c4654'); fish(14, 1, 5, 3, '#2c4654'); fish(14, 5, 5, 3, '#2c4654'); fish(1, 3, 13, 3, '#b8d4e0'); fish(2, 3, 11, 1, '#f0faff'); fish(4, 1, 4, 2, '#f08a5a'); fish(15, 2, 3, 1, '#7aa4b8'); fish(15, 6, 3, 1, '#7aa4b8'); fish(14, 3, 2, 3, '#7aa4b8'); fish(2, 4, 1, 1, '#16242c');   // the grayling, its great fin up
    W.forEach((w) => win(g, X, Y, w, '#eef4f4', !snow));
    doorArt(g, X + 19, Y + 19, 10, 11, '#2f7a86');
    b(30, 13, 16, 13, '#6f8c9a'); b(29, 12, 18, 1, '#5c4632');
    for (let y = 13; y < 27; y++) for (let x = 30; x < 46; x++) if ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) b(x, y, 1, 1, '#fff0c8');
    for (const [x, y] of [[30, 25], [34, 26], [38, 26], [42, 25]]) { b(x, y, 3, 3, '#a8482a'); b(x, y, 2, 2, '#f08a4a'); }   // the cork line
    for (const x of [29, 46]) b(x, 11, 1, 19, '#5c4632');
  },
  // Tavi draws maps: a lookout on the corner with a telescope, a compass over the door, the valley pinned to the wall.
  tavi({ b, g, X, Y, W, snow }) {
    plaster(b, 4, 11, 40, 20, '#efe2c4'); chimneyArt(g, X + 38, Y - 1, 5, 8, snow);
    roof(b, 12, 48, hip(12, 25, 1), flat(12), '#8b6a9e', 'shingle', snow);
    plaster(b, 4, -5, 15, 20, '#e6d4ae'); b(3, 12, 17, 3, '#6e4a7e'); b(3, 12, 17, 1, '#a886ba');
    roof(b, 1, 21, (x) => -14 + Math.abs(x - 11) * 0.95, flat(-4), '#8b6a9e', 'shingle', snow);
    W.forEach((w) => win(g, X, Y, w, '#8a5a32'));
    for (let i = 0; i < 13; i++) { const y = 2 - Math.floor(i * 0.6), h = i > 9 ? 5 : i > 4 ? 4 : 3; b(15 + i, y - 1, 1, h + 2, '#3a2414'); } for (let i = 1; i < 12; i++) { const y = 2 - Math.floor(i * 0.6), h = i > 9 ? 5 : i > 4 ? 4 : 3; b(15 + i, y, 1, h, i === 5 || i > 9 ? '#fff0a0' : '#d8a038'); b(15 + i, y + h - 1, 1, 1, '#8a5a1c'); }   // the telescope
    const c = (x, y, w, h, k) => b(20 + x, 7 + y, w, h, k); c(1, 0, 7, 9, '#3a2c46'); c(0, 1, 9, 7, '#3a2c46'); c(1, 1, 7, 7, '#f8eccc'); c(4, 1, 1, 7, '#c0443a'); c(1, 4, 7, 1, '#3f6fa0'); c(3, 3, 3, 3, '#f0c850'); c(4, 4, 1, 1, '#3a2c46');
    doorArt(g, X + 19, Y + 19, 10, 11, '#6e4a8a');
    b(31, 15, 14, 12, '#4a3020'); b(32, 16, 12, 10, '#f0dca4'); b(33, 17, 3, 3, '#86b86a'); b(39, 21, 4, 4, '#86b86a'); b(37, 16, 2, 4, '#5f9fd0'); b(36, 20, 2, 3, '#5f9fd0'); b(34, 23, 3, 3, '#5f9fd0'); for (const [x, y] of [[34, 21], [36, 24], [38, 23], [40, 20]]) b(x, y, 1, 1, '#c0443a'); b(41, 18, 2, 2, '#c0443a');   // the valley, so far
  },
  // Nell was forty years down the Hollow: rough stone under a turf roof in flower, the door timbered like a mine mouth.
  nell({ b, g, X, Y, W, snow }) {
    stones(b, 4, 12, 40, 19, '#a89f92', 6, 4, true); stonePipe(b, 7, -5, 6, 9, snow);
    roof(b, 0, 47, (x) => 2 + 11 * Math.abs((x - 23.5) / 24) ** 3, flat(14), '#6fa04a', 'turf', snow);
    for (let x = 0; x < 48; x += 1) if (spot(x, 3) < 60) b(x, 14, 1, 2 + (spot(x, 5) % 2), snow ? '#e4eef2' : '#4a7a34');
    if (!snow) for (const [x, y, c] of [[6, 9, '#f4ead2'], [12, 6, '#e2707a'], [33, 5, '#f0c850'], [36, 8, '#f4ead2'], [41, 10, '#e2707a']]) { b(x, y - 1, 1, 3, c); b(x - 1, y, 3, 1, c); b(x, y, 1, 1, '#c98a3a'); }
    W.forEach((w) => win(g, X, Y, w, '#e8d8b0'));
    doorArt(g, X + 19, Y + 19, 10, 11, '#7a4b2a');
    for (const x of [15, 30]) { b(x, 16, 3, 14, '#5c3c22'); b(x, 16, 1, 14, '#94683c'); } b(13, 14, 22, 4, '#5c3c22'); b(13, 14, 22, 1, '#94683c'); for (const x of [15, 32]) b(x, 16, 1, 1, '#c9ccd6');
    b(16, 2, 16, 11, '#3a2414'); b(17, 3, 14, 9, '#c9a06a'); b(17, 3, 14, 1, '#ecca94');
    for (let i = 0; i < 6; i++) { b(20 + i, 6 + i, 1, 1, '#5c3418'); b(27 - i, 6 + i, 1, 1, '#5c3418'); } for (const [x, y] of [[21, 4], [20, 4], [19, 5], [18, 6], [18, 7], [22, 5], [26, 4], [27, 4], [28, 5], [29, 6], [29, 7], [25, 5]]) b(x, y, 1, 2, '#39444c');   // crossed picks, on a board
    b(33, 24, 13, 5, '#3a4048'); b(34, 24, 11, 4, '#6a747c'); b(34, 24, 11, 1, '#a8b2ba'); for (const x of [35, 41]) { b(x, 28, 3, 3, DARK); b(x + 1, 29, 1, 1, '#a8b2ba'); } flowers(b, 34, 23, 11, ['#e2707a', '#f0c850', '#c08ae0'], snow);   // the ore cart, planted
  },
  // Rook builds boats, and roofed his house with one: keel up, red below the waterline, blue above it.
  rook({ b, g, X, Y, W, snow }) {
    plankWall(g, X + 4, Y + 11, 40, 20, '#7a644c', 6);
    b(10, -11, 4, 10, '#3f4850'); b(10, -11, 1, 10, '#7a868e'); b(9, -12, 6, 2, '#2b3238');   // the stovepipe
    const hull = (x) => (x < 3 ? -4 + (3 - x) * 4 : x < 30 ? -6 : -6 + ((x - 30) / 19) ** 2 * 17);
    roof(b, 0, 49, hull, (x) => 13 - Math.max(0, x - 40) * 0.25, '#3f74a4', 'shingle', false, { plain: true });
    for (let x = 1; x < 49; x++) for (let y = Math.round(hull(x)) + 1; y < 13 - Math.max(0, x - 40) * 0.25; y++) {   // strakes run the length of her
      const c = y < 3 ? '#b5412f' : y < 5 ? '#f4ead2' : '#3f74a4', seam = (y + 9) % 4 === 0; b(x, y, 1, 1, tone(c, y >= 3 && y < 5 ? 1 : seam ? 0.7 : (y + 9) % 4 === 1 ? 1.2 : x > 40 ? 0.85 : 1)); }
    b(2, -8, 30, 2, '#6e4626'); b(2, -8, 30, 1, '#a5753f'); b(0, -6, 2, 8, '#6e4626'); b(-1, 12, 45, 2, '#a5753f'); b(-1, 13, 45, 1, '#5c371e');
    if (snow) { b(1, -10, 31, 3, SNOW); for (let x = 30; x < 46; x++) b(x, Math.round(hull(x)) - 1, 1, 3, SNOW); }
    W.forEach((w) => win(g, X, Y, w, '#e0b04a')); doorArt(g, X + 19, Y + 19, 10, 11, '#b5412f');
    b(43, 14, 1, 17, '#a5753f'); b(46, 14, 1, 17, '#c9955a'); b(42, 11, 3, 6, '#f4ead2'); b(42, 11, 3, 2, '#c0443a'); b(45, 11, 3, 6, '#f4ead2'); b(45, 11, 3, 2, '#c0443a');   // oars
    b(1, 25, 6, 6, '#5c4a2c'); for (const y of [25, 27, 29]) { b(1, y, 6, 1, '#d9c08a'); b(2, y + 1, 4, 1, '#a88a52'); }   // rope
  },
  // Esme paints: a north light let into the roof, a meadow on the wall that never stops being added to, paint on everything.
  esme({ b, g, X, Y, W, snow }) {
    plaster(b, 4, 11, 40, 20, '#faf6ec'); chimneyArt(g, X + 38, Y - 3, 5, 9, snow);
    roof(b, 0, 47, hip(11, 26, -2), flat(12), '#8a5a9a', 'scallop', snow);
    const [sky, side] = W; b(sky.x - 2, sky.y - 2, sky.w + 4, sky.h + 4, '#3a2c46'); b(sky.x - 1, sky.y - 1, sky.w + 2, sky.h + 2, '#efe6d0');
    b(sky.x, sky.y, sky.w, sky.h, '#8fc8e8'); b(sky.x, sky.y + 5, sky.w, sky.h - 5, '#6fb0d8'); for (let i = 0; i < 4; i++) { b(sky.x + 2 + i, sky.y + 5 - i, 2, 1, '#f0faff'); b(sky.x + 11 + i, sky.y + 6 - i, 3, 1, '#f0faff'); }
    for (const x of [5, 10, 15]) b(sky.x + x, sky.y, 1, sky.h, '#efe6d0'); if (snow) b(sky.x - 1, sky.y - 1, sky.w + 2, 3, SNOW);
    win(g, X, Y, side, '#8a5a9a');
    ['#d8484a', '#f0c850', '#4f9fd0', '#e2707a', '#5da34a', '#8a5a9a', '#f08a3a'].forEach((c, i) => { const x = [3, 7, 13, 31, 35, 40, 44][i]; b(x, 13, 2, 2 + (i * 2) % 3, c); });   // drips along the eave
    for (let x = 5; x < 18; x++) b(x, 27 - Math.round(Math.sin(x / 3)), 1, 4, '#86c266'); for (const [x, c] of [[6, '#d8484a'], [9, '#f0c850'], [12, '#4f9fd0'], [15, '#e2707a']]) { b(x, 25, 1, 5, '#3f7a38'); b(x - 1, 25, 3, 2, c); b(x, 24, 1, 4, c); b(x, 25, 1, 1, '#fff0a0'); }   // the wall
    doorArt(g, X + 19, Y + 19, 10, 11, '#3f9a94'); for (const [x, y, c] of [[20, 21, '#f0c850'], [25, 20, '#d8484a'], [23, 26, '#f4ead2'], [21, 28, '#e2707a']]) b(x, y, 2, 1, c);
    b(35, 28, 2, 3, '#8a5a32'); b(44, 28, 2, 3, '#8a5a32'); b(40, 13, 1, 17, '#8a5a32'); b(33, 15, 15, 13, '#5c371e'); b(34, 16, 13, 11, '#ffe6b0'); b(34, 16, 13, 3, '#f0a878'); b(43, 17, 3, 3, '#fff6d0'); b(34, 21, 13, 3, '#6f8ac0'); b(34, 23, 13, 4, '#5a8a4a'); b(36, 19, 2, 6, '#3f5a34'); b(35, 20, 4, 4, '#3f7a38');   // today's, still wet
  },
  // Kit builds things: a tin roof out of four other roofs, a cog that used to be a mill's, pipes that go somewhere.
  kit({ b, g, X, Y, W, snow }) {
    plankWall(g, X + 4, Y + 10, 40, 21, '#a58a6a', 5); for (const [x, y, w, h, c] of [[4, 22, 9, 7, '#7a9a9a'], [30, 12, 14, 6, '#c98a5a'], [14, 11, 5, 9, '#8a7a5a']]) { b(x, y, w, h, c); b(x, y, w, 1, tone(c, 1.25)); b(x, y + h - 1, w, 1, tone(c, 0.65)); for (const i of [x + 1, x + w - 2]) { b(i, y + 1, 1, 1, DARK); b(i, y + h - 2, 1, 1, DARK); } }
    b(38, -2, 3, 8, '#5c6870'); b(38, -2, 1, 8, '#a8b4bc'); b(38, -4, 6, 3, '#5c6870'); b(38, -4, 6, 1, '#a8b4bc'); b(41, -7, 3, 5, '#5c6870'); b(41, -7, 1, 5, '#a8b4bc'); b(40, -8, 5, 2, '#39434a');   // a stovepipe with a kink
    roof(b, 0, 28, (x) => 6 - x * 0.45, (x) => 14 - x * 0.18, '#d08a3a', 'tin', snow); roof(b, 26, 47, (x) => 1 + (x - 26) * 0.35, flat(13), '#7aa09a', 'tin', snow);
    if (!snow) { for (const [x, y, w, h, c] of [[7, 5, 7, 5, '#8aa8b0'], [18, 0, 7, 5, '#b5583a'], [33, 6, 8, 5, '#d8b04a']]) { b(x, y, w, h, tone(c, 0.55)); b(x, y, w - 1, h - 1, c); for (let i = x + 1; i < x + w - 1; i += 3) b(i, y, 1, h - 1, tone(c, 1.25)); } }
    b(6, -11, 1, 14, DARK); b(1, -10, 5, 2, '#c0443a'); b(7, -8, 5, 2, '#f0c850'); b(4, -14, 2, 4, '#5f9fd0'); b(7, -7, 2, 4, '#86c266'); b(5, -10, 3, 3, '#f4ead2');   // a whirligig
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const d = Math.hypot(x, y), t = ((Math.atan2(y, x) / Math.PI * 4 + 8.25) % 1) < 0.5, R = t ? 8.2 : 5.9; if (d < R + 0.9 && d > 1.9) b(24 + x, 9 + y, 1, 1, d > R - 0.1 || d < 2.8 ? '#5a3418' : x + y < -3 ? '#ffd298' : x + y > 5 ? '#b0702e' : '#e09a4c'); else if (d <= 1.9) b(24 + x, 9 + y, 1, 1, '#2f241a'); }   // the cog
    W.forEach((w, i) => win(g, X, Y, w, i ? '#c0443a' : '#8aa0a8')); doorArt(g, X + 19, Y + 19, 10, 11, '#4a6a8a');
    b(43, 14, 3, 17, '#8a5a2a'); b(43, 14, 1, 17, '#e0a058'); b(41, 27, 5, 3, '#8a5a2a'); b(41, 27, 5, 1, '#e0a058'); b(42, 19, 5, 5, '#7a2a22'); b(43, 20, 3, 3, '#e05a4a'); b(44, 21, 1, 1, '#f4ead2');   // a valve
  },
  // Lio plays the fiddle: a narrow stepped gable in warm brick, a round window to practise at, the fiddle on its bracket.
  lio({ b, g, X, Y, W, snow }) {
    chimneyArt(g, X + 38, Y, 5, 8, snow);
    const step = (x) => -13 + Math.max(0, Math.ceil((Math.abs(x - 23.5) - 5.5) / 5)) * 6;
    for (let x = 4; x < 44; x++) for (let y = step(x); y < 31; y++) { const row = (y + 20) >> 1, j = (y + 20) % 2; b(x, y, 1, 1, (x + (row % 2) * 2) % 5 === 0 && !j ? '#8e4432' : j ? '#ad5a42' : spot((x + (row % 2) * 2) / 5 | 0, row) < 25 ? '#d88a68' : '#c46e52'); }
    for (let x = 3; x < 45; x++) { const y = step(Math.min(43, Math.max(4, x))); b(x, y - 1, 1, 3, '#5a3468'); b(x, y - 1, 1, 1, snow ? SNOW : '#a878bc'); if (snow) b(x, y - 2, 1, 2, SNOW); }
    b(4, 8, 1, 23, '#7a3828'); b(43, 8, 1, 23, '#7a3828'); foot(b, 4, 29, 40); b(4, 12, 40, 2, '#f0dcb8'); b(4, 14, 40, 1, SHADE);
    W.forEach((w) => win(g, X, Y, w, '#f0dcb8')); b(5, 27, 11, 2, '#7a4e2c'); flowers(b, 5, 26, 11, ['#c08ae0', '#f0c850'], snow);
    for (const [x, y] of [[12, 6], [31, 5]]) { b(x + 2, y, 1, 5, '#f8ecd0'); b(x, y + 4, 3, 2, '#f8ecd0'); b(x + 3, y, 2, 1, '#f8ecd0'); b(x + 4, y + 1, 1, 1, '#f8ecd0'); }   // two notes in white brick
    doorArt(g, X + 19, Y + 19, 10, 11, '#6a3f7e'); b(18, 16, 12, 2, '#f0dcb8'); b(23, 15, 2, 3, '#d8bc90');
    b(32, 14, 12, 1, DARK); b(37, 15, 1, 2, DARK); b(43, 11, 1, 6, DARK);   // the fiddle
    b(37, 16, 3, 2, '#2a1c12'); b(38, 17, 1, 6, '#2a1c12'); b(36, 20, 5, 3, '#7a3416'); b(35, 21, 7, 2, '#7a3416'); b(36, 23, 5, 2, '#7a3416'); b(35, 25, 7, 4, '#7a3416'); b(36, 29, 5, 1, '#7a3416'); b(36, 21, 4, 2, '#e08a3a'); b(37, 23, 3, 2, '#e08a3a'); b(36, 25, 5, 3, '#e08a3a'); b(36, 21, 1, 1, '#ffd08a'); b(36, 25, 1, 2, '#ffd08a'); b(38, 18, 1, 9, '#2a1c12'); b(37, 26, 3, 1, '#f4ead2');
  },
  // Pell teaches the children: a white schoolhouse with its own bell, tall windows, the alphabet over the door.
  pell({ b, g, X, Y, W, snow }) {
    boardWall(g, X + 4, Y + 11, 40, 20, '#f2f2ea', '#c8d0d0'); b(4, 13, 2, 16, '#ffffff'); chimneyArt(g, X + 38, Y - 3, 5, 9, snow);
    roof(b, 0, 47, hip(12, 24, 0), flat(12), '#5588b4', 'shingle', snow);
    b(18, -8, 12, 10, '#f2f2ea'); b(18, -8, 1, 10, '#ffffff'); b(29, -8, 1, 10, '#aab6ba'); b(20, -7, 8, 7, '#2a3a4a'); b(17, 1, 14, 2, '#d8dedc'); b(17, 2, 14, 1, '#7a8a94');
    b(22, -6, 4, 4, '#e9b44c'); b(21, -3, 6, 2, '#c98a2a'); b(22, -6, 1, 3, '#fff0a0'); b(23, -1, 2, 1, '#8a5a18');   // the bell
    roof(b, 16, 31, (x) => -14 + Math.abs(x - 23.5) * 0.7, flat(-8), '#5588b4', 'shingle', snow, { plain: true });
    W.forEach((w) => { win(g, X, Y, w, '#ffffff'); b(w.x + 1, w.y + 3, w.w - 2, 1, '#ffffff'); });
    b(15, 11, 18, 8, '#6e4626'); b(16, 12, 16, 6, '#2f4a3e'); write(b, 18, 12, 'ABC', '#f4f8ee');
    doorArt(g, X + 19, Y + 20, 10, 10, '#3f6f9a');
  },
  // Juno carries the mail: an envelope the size of a cart in the gable, airmail stripes along the beam, a red post box.
  juno({ b, g, X, Y, W, snow }) {
    const top = peak(-12);
    for (let x = 4; x < 44; x++) b(x, top(x) + 2, 1, 28 - top(x), '#f6e6c4'); chimneyArt(g, X + 7, Y - 4, 5, 12, snow);
    for (let y = 0; y < 29; y += 4) for (let x = 4; x < 44; x++) if (y > top(x) + 4) b(x, y, 1, 1, '#dcc89c');
    foot(b, 4, 29, 40);
    roof(b, -1, 48, top, (x) => top(x) + 4, '#c8483c', 'shingle', snow, { plain: true });
    b(15, -1, 18, 12, '#7a3428'); b(16, 0, 16, 10, '#fffdf4'); for (let i = 0; i < 8; i++) { b(16 + i, Math.floor(i * 0.75), 1, 1, '#b8a888'); b(31 - i, Math.floor(i * 0.75), 1, 1, '#b8a888'); } b(16, 9, 16, 1, '#d8ccb0'); b(22, 5, 4, 4, '#c8483c'); b(22, 5, 2, 1, '#f08a7a');   // the envelope, sealed
    for (let x = 4; x < 44; x++) { const k = Math.floor((x - 4) / 3) % 4; b(x, 13, 1, 3, ['#c8483c', '#fffdf4', '#3f6fa8', '#fffdf4'][k]); } b(4, 16, 40, 1, SHADE);
    W.forEach((w) => win(g, X, Y, w, '#c8483c', !snow));
    doorArt(g, X + 19, Y + 19, 10, 11, '#3f6fa8'); b(21, 24, 5, 2, '#e9c46a'); b(22, 25, 3, 1, DARK);
    b(35, 19, 9, 12, '#7a1f1a'); b(34, 18, 11, 3, '#7a1f1a'); b(36, 16, 7, 2, '#7a1f1a'); b(36, 19, 7, 11, '#d8443a'); b(35, 18, 9, 1, '#f08a7a'); b(36, 17, 7, 1, snow ? SNOW : '#f08a7a'); b(36, 19, 1, 11, '#f08a7a'); b(37, 21, 5, 2, '#2b1512'); b(37, 24, 5, 4, '#fffdf4'); b(38, 25, 3, 1, '#a89a7a');   // the box
  },
  // Ysolde weaves reeds: a house that is mostly basket, the thatch let down long, bundles drying by the door.
  ysolde({ b, g, X, Y, W, snow }) {
    weave(b, 6, 14, 36, 15, '#c9a862'); foot(b, 6, 29, 36);
    const top = (x) => -8 + 25 * Math.abs((x - 23.5) / 25) ** 1.5, bot = (x) => 13 + 6 * Math.abs((x - 23.5) / 25) ** 2;
    roof(b, -1, 48, top, bot, '#a8ac5c', 'straw', snow);
    for (let x = -1; x < 49; x++) b(x, Math.round(bot(x)), 1, 1 + (spot(x, 11) % 3), snow ? '#e4eef2' : tone('#8a9048', spot(x, 2) < 50 ? 1.2 : 0.8));   // the long ends
    for (let x = 16; x < 32; x++) { b(x, -7, 1, 3, x % 4 < 2 ? '#6e7434' : '#d8d890'); } b(15, -9, 18, 2, snow ? SNOW : '#6e7434'); for (const x of [15, 31]) { b(x, -11, 2, 3, '#6e7434'); }
    for (let x = 5; x < 43; x++) if (!snow) { const y = Math.round(bot(x)) - 4; b(x, y - (x % 4 < 2 ? x % 2 : 2 - (x % 2)), 1, 1, '#5f6630'); }
    W.forEach((w) => win(g, X, Y, w, '#e8d8a0')); doorArt(g, X + 19, Y + 19, 10, 11, '#6e8a4a'); for (let y = 20; y < 29; y += 2) for (let x = 20 + (y % 4 ? 1 : 0); x < 26; x += 2) b(x, y, 1, 1, '#a8c070');
    for (const [x, y, c] of [[40, 23, '#d8a850'], [43, 18, '#c08a48']]) { b(x + 1, y - 3, 4, 3, '#6e4a20'); b(x + 2, y - 2, 2, 2, '#c9a862'); b(x - 1, y, 8, 1, tone(c, 1.3)); for (let i = 0; i < 6; i++) for (let j = 1; j < 6; j++) if (y + j < 31) b(x + i, y + j, 1, 1, tone(c, (i + j) % 2 ? 0.75 : 1.05)); }   // baskets
    for (let i = 0; i < 8; i++) { b(i - 1, 13 + (i * 5) % 4, 1, 18 - (i * 5) % 4, i % 3 ? '#8a9a48' : '#b8c070'); if (i % 3 === 0) b(i - 1, 10 + (i * 5) % 4, 1, 4, '#7a4a28'); } b(-1, 21, 8, 2, '#d8b878'); b(-1, 22, 8, 1, '#8a6a38');   // a sheaf of reeds
  },
  // Ferran traps eels: a tarred hut on posts, one mossy slope of roof, his traps in a heap and last night's catch on the line.
  ferran({ b, g, X, Y, W, snow }) {
    b(4, 25, 34, 5, '#1c1a16'); for (const x of [4, 13, 33, 36]) { b(x, 24, 3, 7, '#5a4a38'); b(x, 24, 1, 7, '#8a765c'); } if (!snow) for (const x of [8, 11, 31]) { b(x, 27, 1, 4, '#5da34a'); b(x + 1, 28, 1, 3, '#3f7a38'); }
    const top = (x) => -6 + (x + 1) * 0.28;
    plankWall(g, X + 4, Y + 1, 34, 24, '#6f7460', 5); b(4, 23, 34, 2, '#4a4636'); b(4, 23, 34, 1, '#8a8468');
    b(6, -11, 4, 11, '#3f4850'); b(6, -11, 1, 11, '#7a868e'); b(5, -13, 6, 2, '#2b3238');
    roof(b, -1, 48, top, (x) => top(x) + 8, '#5f7440', 'turf', snow); b(41, 15, 2, 16, '#5a4a38'); b(41, 15, 1, 16, '#8a765c');
    W.forEach((w) => win(g, X, Y, w, '#b8b090')); doorArt(g, X + 19, Y + 19, 10, 11, '#4a5a34');
    b(30, 15, 17, 1, '#d8c890'); for (const [x, n] of [[31, 9], [34, 11], [37, 8]]) { b(x, 15, 2, n, '#2f4438'); b(x, 15, 1, n, '#7aa088'); b(x + 1, 15 + n, 1, 2, '#2f4438'); b(x, 16, 1, 1, '#f0e070'); }   // eels
    for (const [x, y] of [[37, 26], [43, 26], [40, 21]]) { b(x, y, 7, 5, '#4a3216'); b(x, y, 6, 4, '#c9a052'); for (let i = 0; i < 6; i += 2) b(x + i, y, 1, 4, '#8a6428'); b(x + 5, y + 1, 1, 2, '#2a1c12'); }   // traps
    b(16, 12, 3, 1, DARK); b(15, 13, 4, 5, DARK); b(16, 14, 2, 3, '#ffd46a'); if (snow) b(37, 20, 8, 1, SNOW);
  },
  // Tamsin raises cattle: a red barn she happens to sleep in, hay in the loft, a horseshoe the right way up.
  tamsin({ b, g, X, Y, W, snow }) {
    const top = (x) => { const d = Math.abs(x - 23.5); return Math.round(d < 13 ? -12 + d * 0.62 : -4 + (d - 13) * 1.75); };
    for (let x = 4; x < 44; x++) b(x, top(x) + 2, 1, 29 - top(x), tone('#b5452f', x % 4 === 0 ? 0.74 : x % 4 === 1 ? 1.14 : 1)); foot(b, 4, 29, 40);
    chimneyArt(g, X + 39, Y - 5, 5, 14, snow);
    roof(b, 0, 47, top, (x) => Math.min(top(x) + 4, 17), '#5c4a3c', 'shingle', snow, { plain: true });
    for (let x = 3; x < 45; x++) b(x, top(x) + 5, 1, 1, '#f8f0dc'); b(4, 14, 40, 2, '#f8f0dc'); b(4, 16, 40, 1, SHADE); b(4, 14, 1, 15, '#f8f0dc'); b(43, 14, 1, 15, '#f8f0dc');
    b(17, -3, 14, 14, '#f8f0dc'); b(18, -2, 12, 12, '#2f1c14'); b(18, 3, 12, 7, '#e2c04a'); b(19, 1, 5, 3, '#e2c04a'); for (let i = 0; i < 12; i++) b(18 + i, 3 + (spot(i, 4) % 6), 1, 2, i % 2 ? '#fff0a0' : '#b08a2a'); b(23, -9, 2, 5, '#6e4626'); b(23, -5, 1, 4, '#d8c890');   // the loft and its pulley
    W.forEach((w) => win(g, X, Y, w, '#f8f0dc')); braceDoor(g, X + 19, Y + 19, 10, 11, '#8a3424', '#f8f0dc');
    b(21, 12, 6, 6, '#4a525a'); b(22, 12, 4, 6, '#b5452f'); b(23, 12, 2, 1, '#4a525a'); b(21, 12, 2, 5, '#d8e0e6'); b(25, 12, 2, 5, '#a8b4bc'); b(22, 11, 4, 2, '#d8e0e6');   // the shoe
    for (const x of [8, 13]) { b(x - 1, 26, 5, 5, '#4a525a'); b(x, 26, 3, 5, '#c0cad0'); b(x, 26, 1, 5, '#f4f8fa'); b(x, 24, 3, 2, '#8a949c'); }   // churns
    b(32, 27, 12, 4, '#a8842a'); b(32, 27, 12, 3, '#e2c04a'); b(32, 27, 12, 1, snow ? SNOW : '#fff0a0'); b(35, 27, 1, 4, '#8a5a32'); b(40, 27, 1, 4, '#8a5a32');
  },
  // Aurel is a mason, Bryn a nurse, Pip is seven: dressed stone and a true arch, a green cross on the lamp, a kite on the chimney.
  aurel({ b, g, X, Y, W, snow }) {
    stones(b, 3, 11, 42, 20, '#b3aa98', 7, 4); for (let y = 12, i = 0; y < 30; y += 4, i++) for (const s of [0, 1]) { const w = i % 2 ? 4 : 6; b(s ? 45 - w : 3, y, w, 3, '#f4eedc'); b(s ? 45 - w : 3, y + 3, w, 1, '#9a917c'); }
    stonePipe(b, 5, -7, 7, 11, snow);
    roof(b, 0, 47, hip(12, 24, 0), flat(11), '#66788c', 'slate', snow);
    for (let i = 0; i < 10; i++) b(14 + i, 9 - i, 20 - i * 2, 1, '#e8e0cc'); for (let i = 0; i < 11; i++) { b(13 + i, 9 - i, 2, 1, snow ? SNOW : '#a89f8a'); b(33 - i, 9 - i, 2, 1, snow ? SNOW : '#8a826e'); } b(13, 10, 22, 2, '#f4eedc'); b(13, 12, 22, 1, '#8a826e');
    b(20, 6, 8, 3, '#9a917c'); b(20, 4, 2, 3, '#9a917c'); b(26, 4, 2, 3, '#9a917c'); b(21, 5, 6, 3, '#9a917c'); b(22, 6, 1, 1, '#f4eedc'); b(25, 6, 1, 1, '#f4eedc');   // Pudding, in relief
    W.forEach((w) => win(g, X, Y, w, '#f4eedc'));
    doorArt(g, X + 19, Y + 19, 10, 11, '#5a6a7a');
    for (const [x, y] of [[15, 26], [15, 22], [16, 18], [19, 15], [26, 15], [29, 18], [30, 22], [30, 26]]) { b(x, y, 4, 4, '#7f7764'); b(x, y, 3, 3, '#f4eedc'); } b(19, 18, 10, 2, '#7f7764'); b(20, 19, 8, 1, '#4a5866'); b(22, 13, 4, 6, '#7f7764'); b(22, 13, 3, 5, '#fffaf0');   // the arch
    b(1, 15, 1, 3, DARK); b(-2, 17, 7, 7, DARK); b(-1, 18, 5, 5, '#f8fcf4'); b(1, 18, 1, 5, '#2f8a4a'); b(-1, 20, 5, 1, '#2f8a4a');
    const k = (x, y, w, h, c) => b(13 + x, -14 + y, w, h, c); k(3, 0, 2, 9, '#d8443a'); k(2, 1, 4, 6, '#d8443a'); k(0, 3, 8, 2, '#d8443a'); k(1, 2, 3, 2, '#f0c850'); k(4, 4, 3, 2, '#f0c850'); for (const [x, y] of [[3, 9], [4, 11], [3, 13]]) { k(x, y, 1, 2, '#f4ead2'); k(x - 1, y + 1, 3, 1, '#5f9fd0'); }   // the kite
    b(34, 27, 12, 4, '#7f7764'); b(34, 27, 11, 3, '#fffaf0'); b(36, 28, 5, 1, '#b8ae98'); b(41, 24, 5, 3, '#5c371e'); b(41, 24, 4, 2, '#b07a44'); b(38, 26, 3, 1, '#8a5a32');   // a stone he is at
  },
  // Hester grows roses and Wilmot mends clocks: timbered walls lost under the one, the other keeping time in the gable.
  hester({ b, g, X, Y, W, snow }) {
    const top = peak(-14);
    for (let x = 4; x < 44; x++) b(x, top(x) + 2, 1, 29 - top(x), '#f6ead2'); foot(b, 4, 29, 40); chimneyArt(g, X + 39, Y - 6, 5, 14, snow);
    for (const [x, y, w, h] of [[4, 14, 40, 2], [4, 14, 2, 15], [42, 14, 2, 15], [16, 14, 2, 15], [30, 14, 2, 15], [12, 9, 24, 2]]) { b(x, y, w, h, '#5a3a2c'); b(x, y, w, 1, '#85604a'); }
    roof(b, -1, 48, top, (x) => top(x) + 4, '#a85a70', 'scallop', snow, { plain: true });
    const [cx, cy] = CLOCK; for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x, y); if (d < 7.4) b(cx + x, cy + y, 1, 1, d > 6.4 ? '#5a3a1c' : d > 5.2 ? (x + y < 0 ? '#ffe08a' : '#c9943a') : '#fffbec'); } for (const [x, y] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) b(cx + x, cy + y, 1, 1, '#5a3a1c'); clockHands(b, 10 * 60 + 10);
    W.forEach((w) => win(g, X, Y, w, '#e8c8a0')); doorArt(g, X + 19, Y + 19, 10, 11, '#8a3f56');
    const vine = (x, y) => { if (snow) { b(x + 1, y - 1, 1, 5, '#8a6a50'); b(x + (y % 3), y + 1, 2, 1, '#8a6a50'); return; } b(x, y, 3, 3, GREENS[spot(x, y) % 2]); b(x, y, 1, 1, GREENS[2]); }, rose = (x, y) => { b(x, y, 3, 3, '#a83058'); b(x, y, 2, 2, '#f0809a'); b(x, y, 1, 1, '#ffd0d8'); };
    for (const [x, y] of [[1, 28], [2, 25], [1, 22], [3, 20], [2, 17], [4, 15], [6, 13], [9, 14], [12, 13], [15, 15], [16, 18], [15, 21], [16, 24], [15, 27], [18, 15], [21, 14], [24, 15], [27, 14], [29, 16], [30, 19], [29, 22], [31, 25], [30, 28], [33, 14], [36, 13]]) vine(x, y);
    if (!snow) for (const [x, y] of [[1, 24], [2, 19], [5, 14], [10, 12], [15, 17], [15, 23], [20, 14], [26, 15], [30, 18], [30, 24], [35, 13], [1, 28]]) rose(x, y);
  },
  // Thorne keeps to the mountain: a low log hut, more chimney than house, moss and mushrooms on the roof, an owl he carved.
  thorne({ b, g, X, Y, W, snow }) {
    logs(b, 10, 12, 30, 18, '#8a6440'); b(8, 30, 34, 1, '#4a3420');
    roof(b, 5, 44, hip(14, 22, 2, 1), flat(13), '#6a5238', 'bark', snow);
    if (!snow) { for (const [x, y, w] of [[8, 11, 6], [17, 4, 7], [28, 8, 8], [36, 11, 5], [22, 10, 5]]) { b(x, y, w, 2, '#5a8038'); b(x + 1, y - 1, w - 2, 1, '#86a850'); } }
    for (const [x, y] of [[20, 1], [31, 6], [34, 7]]) { b(x + 1, y, 2, 3, '#f0e4c8'); b(x, y - 2, 4, 2, '#c8402f'); b(x + 1, y - 2, 1, 1, '#fff4e0'); }
    stones(b, 1, -10, 9, 41, '#8f8a82', 5, 4, true); b(0, -11, 11, 2, '#57534e'); b(0, -11, 11, 1, snow ? SNOW : '#b8b2a8'); b(0, 17, 11, 14, '#5f5a54'); stones(b, 0, 17, 11, 14, '#8f8a82', 6, 4, true);
    W.forEach((w) => win(g, X, Y, w, '#b8925a')); doorArt(g, X + 19, Y + 19, 10, 11, '#5c4028'); b(18, 16, 12, 2, '#4a3420'); for (const s of [0, 1]) { b(s ? 25 : 20, 13, 3, 1, '#f0e4c8'); b(s ? 28 : 19, 11, 1, 3, '#f0e4c8'); b(s ? 26 : 21, 11, 1, 2, '#f0e4c8'); } b(23, 13, 2, 3, '#f0e4c8');   // antlers
    b(42, 15, 6, 16, '#4a3018'); b(43, 16, 4, 14, '#a87848'); b(42, 14, 1, 2, '#4a3018'); b(47, 14, 1, 2, '#4a3018'); b(43, 17, 2, 2, '#ffe08a'); b(45, 17, 2, 2, '#ffe08a'); b(44, 17, 1, 1, DARK); b(45, 17, 1, 1, DARK); b(44, 19, 2, 1, '#e08a2a'); for (let y = 21; y < 28; y += 2) for (let x = 43 + (y % 4 ? 1 : 0); x < 47; x += 2) b(x, y, 1, 1, '#6e4626');   // the owl
  },
  // Sabine keeps the halt: a station and nothing less, with a canopy, a name board and a signal that is always at danger.
  sabine({ b, g, X, Y, W, snow }) {
    for (let y = 9; y < 31; y++) for (let x = 3; x < 45; x++) b(x, y, 1, 1, y < 24 ? '#f0e4c4' : (y % 3 === 0 || (x + (Math.floor(y / 3) % 2) * 2) % 5 === 0) ? '#8e4a3a' : '#b8654c'); b(3, 23, 42, 1, '#5a6a7a');
    chimneyArt(g, X + 6, Y - 5, 5, 10, snow);
    roof(b, 1, 46, hip(7, 34, 1), flat(8), '#5a6e84', 'slate', snow);
    b(12, -4, 24, 10, '#22384c'); b(13, -3, 22, 8, '#f8f4e4'); b(13, -3, 22, 1, '#c0443a'); b(13, 4, 22, 1, '#c0443a'); write(b, 16, -2, 'HALT', '#22384c'); if (snow) b(12, -5, 24, 2, SNOW);
    b(-1, 9, 50, 3, '#22384c'); b(-1, 9, 50, 1, snow ? SNOW : '#6f8ca8'); for (let x = -1; x < 49; x++) { const i = (x + 1) % 5; b(x, 12, 1, i === 0 || i === 4 ? 1 : i === 2 ? 4 : 3, Math.floor((x + 1) / 5) % 2 ? '#c0443a' : '#f8f4e4'); }
    for (const x of [1, 45]) { b(x, 12, 2, 18, '#22384c'); b(x, 12, 1, 18, '#6f8ca8'); b(x - 1, 28, 4, 2, '#22384c'); }
    W.forEach((w) => win(g, X, Y, w, '#5a6e84')); doorArt(g, X + 19, Y + 19, 10, 11, '#c0443a');
    b(0, 30, 48, 1, '#f8f4e4'); b(0, 31, 48, 1, '#8d877e');
    b(43, -14, 2, 23, '#e8ecee'); b(44, -14, 1, 23, '#9aa6b0'); b(42, -14, 4, 1, '#22384c'); b(31, -13, 12, 4, '#7a1f1a'); b(32, -12, 11, 2, '#e8483a'); b(34, -12, 2, 2, '#ffffff'); b(45, -12, 3, 3, '#22384c'); b(46, -11, 1, 1, '#ff6a4a'); b(45, -8, 3, 3, '#22384c'); b(46, -7, 1, 1, '#4a7a5a');   // the signal
  },
};

// Wilmot's clock is never wrong: its hands are laid over the picture by the time of day (systems/lively.js).
export const CLOCK = [24, 2];
export function clockHands(b, mins) {
  const hand = (turn, len, col) => { for (let i = 0; i <= len; i++) b(CLOCK[0] + Math.round(Math.sin(turn) * i), CLOCK[1] - Math.round(Math.cos(turn) * i), 1, 1, col); };
  b(CLOCK[0] - 3, CLOCK[1] - 3, 7, 7, '#fffbec'); hand(((mins % 60) / 60) * Math.PI * 2, 4, '#7a5a4a'); hand(((mins % 720) / 720) * Math.PI * 2, 3, '#2b211a');
}

export function cottage(g, p, o) {
  const X = o.x * T, Y = o.y * T, b = (x, y, w, h, c) => r(g, X + x, Y + y, w, h, c);
  b(2, 31, 44, 1, 'rgba(0,0,0,.25)');
  HOUSE_ART[o.kind]({ b, g, X, Y, W: HOUSES[o.kind].windows, snow: !!p.snow });
}
