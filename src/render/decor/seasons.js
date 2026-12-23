// 231: rooms that follow the year. What a room shows of the day outside, all of it worked out from the date, nothing saved:
// the view through its windows, what stands on the sill, the plants in its pots and vases, and how it is dressed in the
// days before a festival. systems/indoors.js sets G.outlook = { season, dry, snowing, festival, own } for each view; a new
// season's plant or a new festival's dressing is one entry in a table here. tools/decor_sheet.mjs --only seasons shows all.
import { r, blink } from '../pixel.js';
import { tone } from './parts.js';

const INK = '#2b211a', CREAM = '#f4ead2';
const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

// ---- Through the window: the ground and one tree, in the light of the hour ----
const GROUND = { Spring: '#8cc46a', Summer: '#76a94a', Autumn: '#b8944c', Winter: '#eef4f6', dry: '#dcbc80' };
const CROWN = { Spring: ['#e79ab0', '#fbdce4'], Summer: ['#3a8040', '#6fb452'], Autumn: ['#c8602a', '#f2a848'] };   // winter's branches are bare
const LIGHT = { day: null, wet: ['#566468', 0.4], dusk: ['#b8583c', 0.4], night: ['#16203a', 0.72] };
export function drawView(c, X, Y, W, H, { season = 'Summer', dry, snowing } = {}, light = 'day') {
  const lit = LIGHT[light], k = (col) => (lit ? mix(col, lit[0], lit[1]) : col), foot = Y + H - 5, tall = H > 12 ? 7 : 3;
  r(c, X, foot, W, 5, k(GROUND[dry ? 'dry' : season])); r(c, X, foot, W, 1, k(tone(GROUND[dry ? 'dry' : season], 1.12)));
  if (dry) { r(c, X + 1, foot - tall + 1, 2, tall + 1, k('#5d8a4a')); r(c, X, foot - tall + 3, 1, 2, k('#5d8a4a')); r(c, X + 3, foot - tall + 2, 1, 2, k('#5d8a4a')); return; }
  const crown = CROWN[season], trunk = k('#6a4a32');
  r(c, X + 2, foot - 2, 1, 3, trunk);
  if (crown) {
    r(c, X, foot - tall, 4, tall - 1, k(crown[0])); r(c, X + 1, foot - tall - 1, 3, 1, k(crown[0])); r(c, X + 1, foot - tall, 2, 2, k(crown[1])); r(c, X, foot - tall + (tall >> 1), 1, 1, k(crown[1]));
    if (season === 'Spring') for (const [x, y] of [[7, 1], [9, 3], [5, 2]]) r(c, X + x, foot + y, 1, 1, k(y % 2 ? '#fff0b0' : '#fbdce4'));   // flowers in the grass
    if (season === 'Autumn') for (const [x, y] of [[4, 1], [1, 3], [7, 2]]) r(c, X + x, foot + y, 1, 1, k('#d8702c'));   // leaves on it
  } else {
    r(c, X + 2, foot - tall, 1, tall, trunk); r(c, X + 1, foot - tall + 1, 1, 2, trunk); r(c, X + 3, foot - tall + 2, 1, 2, trunk); r(c, X, foot - tall, 1, 1, trunk); r(c, X + 4, foot - tall + 1, 1, 1, trunk);
    const snow = k('#ffffff'), ice = k('#dcecf4');
    r(c, X, foot - tall - 1, 1, 1, snow); r(c, X + 3, foot - tall + 1, 1, 1, snow); r(c, X, Y, 2, 1, ice); r(c, X, Y, 1, 3, ice); r(c, X + W - 2, Y, 2, 1, ice); r(c, X + W - 1, Y, 1, 3, ice);   // frost in the corners
    r(c, X, Y + H - 2, W, 2, snow); r(c, X, Y + H - 3, 3, 1, snow); r(c, X + W - 3, Y + H - 3, 3, 1, snow);   // banked on the sill outside
    if (snowing) { const t = performance.now() / 1000; for (let i = 0; i < 6; i++) { const s = (X * 7 + i * 11) % 13, y = (t * (3 + (s % 3)) + s * 4) % (H - 3); r(c, X + (i * 5 + s + (y >> 2)) % W, Y + (y | 0), 1, 1, light === 'night' ? '#aebccc' : '#ffffff'); } }
  }
}

// ---- What stands on a window sill: (c, x, y), as in things.js. Two for each season; some sills stay bare ----
export const SILLS = {
  Spring: [
    (c, x, y) => { r(c, x - 2, y - 3, 4, 3, '#a8cce0'); r(c, x - 2, y - 3, 1, 2, '#ffffff'); for (const [i, k] of [[-3, '#e2506a'], [0, '#f4c040'], [2, '#e2506a']]) { r(c, x + i, y - 7, 2, 2, k); r(c, x + i, y - 5, 1, 2, '#4c8a3e'); } },   // tulips
    (c, x, y) => { for (const i of [-4, 0]) { r(c, x + i, y - 2, 3, 2, '#b5653a'); r(c, x + i, y - 2, 3, 1, '#d8895a'); r(c, x + i + 1, y - 4, 1, 2, '#5da34a'); r(c, x + i, y - 5, 1, 1, '#8cc860'); r(c, x + i + 2, y - 5, 1, 1, '#8cc860'); } },   // seedlings
  ],
  Summer: [
    (c, x, y) => { r(c, x - 1, y - 3, 3, 3, '#5f8fb5'); r(c, x, y - 5, 1, 2, '#4c8a3e'); r(c, x - 2, y - 8, 5, 3, '#f0b020'); r(c, x - 1, y - 9, 3, 5, '#f0b020'); r(c, x, y - 7, 1, 1, '#6e4020'); r(c, x - 1, y - 7, 1, 1, '#8a5228'); },   // a sunflower
    (c, x, y) => { r(c, x - 4, y - 3, 8, 2, CREAM); r(c, x - 3, y - 1, 6, 1, '#cfc2a4'); for (const i of [-3, -1, 1]) { r(c, x + i, y - 5, 2, 2, '#d8303a'); r(c, x + i, y - 5, 1, 1, '#ff8a80'); } r(c, x - 1, y - 6, 2, 1, '#4c8a3e'); },   // strawberries
  ],
  Autumn: [
    (c, x, y) => { r(c, x - 3, y - 4, 7, 4, '#e07a24'); r(c, x - 3, y - 4, 2, 3, '#f8a850'); r(c, x, y - 4, 1, 4, '#b85a18'); r(c, x, y - 6, 1, 2, '#5d7a3a'); },   // a pumpkin
    (c, x, y) => { r(c, x - 2, y - 3, 4, 3, '#8a5a32'); r(c, x - 2, y - 3, 4, 1, '#c9955a'); for (const [i, j, k] of [[-4, 6, '#d0602a'], [-1, 8, '#f0a83c'], [2, 6, '#b8402a']]) { r(c, x + i, y - j, 2, 2, k); r(c, x + i + 1, y - j + 2, 1, 2, '#6a4a32'); } },   // leaves in a jug
  ],
  Winter: [
    (c, x, y) => { r(c, x - 3, y - 1, 6, 1, '#c99a3a'); r(c, x - 1, y - 5, 2, 4, '#c8352f'); r(c, x - 1, y - 5, 1, 4, '#e8705a'); r(c, x - 1, y - 7 - blink(260, 2), 1, 2, '#ffb040'); r(c, x - 1, y - 6, 1, 1, '#fff0a0'); r(c, x - 4, y - 2, 2, 1, '#3f7a4a'); r(c, x + 2, y - 2, 2, 1, '#3f7a4a'); r(c, x + 2, y - 3, 1, 1, '#d8302c'); },   // a candle, for whoever is out in it
    (c, x, y) => { r(c, x - 2, y - 2, 4, 2, '#b5452f'); r(c, x - 3, y - 4, 6, 2, '#2f6a48'); r(c, x - 2, y - 6, 4, 2, '#3f8058'); r(c, x - 1, y - 8, 2, 2, '#4f9468'); r(c, x - 3, y - 4, 2, 1, '#ffffff'); r(c, x, y - 6, 2, 1, '#ffffff'); r(c, x + 1, y - 3, 1, 1, '#e8403a'); },   // a little fir
  ],
};

// ---- A pot of flowers: (c, X, Y, a, b), a its petals, b the pot ----
const pot = (c, X, Y, b) => { r(c, X + 3, Y + 14, 11, 1, 'rgba(0,0,0,.18)'); r(c, X + 5, Y + 10, 6, 5, tone(b, 0.75)); r(c, X + 5, Y + 10, 5, 4, b); r(c, X + 4, Y + 9, 8, 2, b); r(c, X + 4, Y + 9, 8, 1, tone(b, 1.3)); };
export const POTS = {   // summer's are the furniture sheet's own
  Spring: (c, X, Y, a, b) => { pot(c, X, Y, b); for (const [i, j] of [[4, 4], [7, 2], [10, 4]]) { r(c, X + i + 1, Y + j + 3, 1, 6 - j + 2, '#4c8a3e'); r(c, X + i, Y + j, 3, 3, a); r(c, X + i, Y + j - 1, 1, 1, a); r(c, X + i + 2, Y + j - 1, 1, 1, a); r(c, X + i, Y + j, 1, 2, tone(a, 1.3)); } r(c, X + 3, Y + 6, 1, 3, '#7ab858'); r(c, X + 12, Y + 6, 1, 3, '#7ab858'); r(c, X + 6, Y + 6, 1, 3, '#7ab858'); },
  Autumn: (c, X, Y, a, b) => { pot(c, X, Y, b); r(c, X + 3, Y + 5, 10, 4, '#5a6a34'); r(c, X + 4, Y + 3, 8, 3, '#5a6a34'); for (const [i, j, k] of [[3, 5, 0], [6, 3, 1], [9, 4, 0], [11, 6, 1], [5, 7, 1], [8, 7, 0]]) { const m = ['#d8702c', '#f0b040'][k]; r(c, X + i, Y + j, 2, 2, m); r(c, X + i, Y + j, 1, 1, tone(m, 1.25)); } },
  Winter: (c, X, Y, a, b) => { pot(c, X, Y, b); r(c, X + 3, Y + 6, 10, 3, '#2f6a48'); r(c, X + 4, Y + 3, 8, 3, '#3f8058'); r(c, X + 6, Y + 1, 4, 2, '#4f9468'); for (const [i, j] of [[4, 7], [8, 6], [11, 7], [6, 4], [10, 4]]) { r(c, X + i, Y + j, 1, 1, '#e8403a'); r(c, X + i, Y + j - 1, 1, 1, '#1f4a34'); } },   // holly
};
// A vase of cut stems: [one, the other, the green].
export const POSY = { Spring: ['#e2506a', '#f4d040', '#5da34a'], Summer: ['#e2707a', '#e9c46a', '#5d8a4a'], Autumn: ['#d0602a', '#c89a3a', '#7a6a34'], Winter: ['#d8302c', '#f4f8fa', '#2f6a48'] };

// ---- Dressed for a festival: a garland over every window and hearth, and something on the sill ----
// A garland: what hangs from its cord, 3 px wide or so, in the colours k, turn by turn: (c, x, y, colour, n).
const hung = {
  flower: (c, x, y, k) => { r(c, x, y + 1, 3, 1, k); r(c, x + 1, y, 1, 3, k); r(c, x + 1, y + 1, 1, 1, '#ffe08a'); },
  egg: (c, x, y, k) => { r(c, x, y + 1, 3, 3, k); r(c, x + 1, y, 1, 1, k); r(c, x, y + 2, 3, 1, '#fffaf0'); },
  flag: (c, x, y, k) => { r(c, x, y, 4, 1, k); r(c, x, y + 1, 3, 1, k); r(c, x + 1, y + 2, 1, 2, k); },
  ribbon: (c, x, y, k, n) => { r(c, x, y, 3, 1, k); r(c, x, y + 1, 1, 4 + (n % 2), k); r(c, x + 2, y + 1, 1, 3 + (n % 2), tone(k, 0.8)); },
  fish: (c, x, y, k) => { r(c, x + 1, y, 1, 1, '#c9b68e'); r(c, x, y + 1, 3, 2, k); r(c, x + 3, y + 1, 1, 1, k); r(c, x + 3, y + 3, 1, 1, k); r(c, x, y + 1, 1, 1, INK); },
  rosette: (c, x, y, k) => { r(c, x, y, 3, 3, k); r(c, x + 1, y - 1, 1, 5, k); r(c, x + 1, y + 1, 1, 1, '#fffaf0'); r(c, x + 1, y + 4, 1, 1, tone(k, 0.7)); },
  sheaf: (c, x, y, k) => { r(c, x, y, 3, 2, k); r(c, x, y + 2, 3, 1, '#b5452f'); r(c, x - 0, y + 3, 1, 2, k); r(c, x + 2, y + 3, 1, 2, k); r(c, x + 1, y + 3, 1, 1, k); },
  lamp: (c, x, y, k) => { r(c, x + 1, y, 1, 1, INK); r(c, x, y + 1, 3, 3, k); r(c, x, y + 2, 1, 1, INK); r(c, x + 2, y + 2, 1, 1, INK); r(c, x + 1, y + 3, 1, 1, '#ffe08a'); },
  flake: (c, x, y, k) => { r(c, x, y, 1, 1, k); r(c, x + 2, y, 1, 1, k); r(c, x + 1, y + 1, 1, 1, '#ffffff'); r(c, x, y + 2, 1, 1, k); r(c, x + 2, y + 2, 1, 1, k); r(c, x + 1, y + 3, 1, 1, k); },
  star: (c, x, y, k) => { r(c, x, y + 1, 3, 1, k); r(c, x + 1, y, 1, 3, k); r(c, x + 1, y + 1, 1, 1, '#fffaf0'); },
};
export const DRESS = {
  blossom: { hang: 'flower', cord: '#5da34a', cols: ['#f2a0b4', '#ffffff', '#e2607a'], sill: (c, x, y) => { r(c, x - 2, y - 3, 4, 3, '#fffaf0'); r(c, x - 4, y - 6, 8, 3, '#f2a0b4'); r(c, x - 3, y - 7, 5, 1, '#fbdce4'); r(c, x - 2, y - 5, 1, 1, '#ffffff'); r(c, x + 1, y - 6, 1, 1, '#ffffff'); r(c, x + 3, y - 3, 2, 3, '#3f6fb4'); } },
  egghunt: { hang: 'egg', cord: '#e9c46a', cols: ['#e2707a', '#5f9fd0', '#8cc05a', '#b088d0'], sill: (c, x, y) => { r(c, x - 4, y - 2, 9, 2, '#a5793f'); r(c, x - 4, y - 2, 9, 1, '#dcb468'); [['#e2707a', -3], ['#5f9fd0', 0], ['#f0c040', 2]].forEach(([k, i]) => { r(c, x + i, y - 4, 2, 2, k); r(c, x + i, y - 5, 1, 1, k); }); } },
  ribbondance: { hang: 'ribbon', cord: '#fffaf0', cols: ['#e2506a', '#5f8fd0', '#f0c040', '#6ab06a'], sill: (c, x, y) => { r(c, x - 2, y - 5, 5, 5, '#e2506a'); r(c, x - 3, y - 6, 7, 1, '#c9955a'); r(c, x - 3, y - 1, 7, 1, '#c9955a'); r(c, x - 2, y - 4, 5, 1, '#f4909c'); r(c, x + 3, y - 3, 2, 1, '#e2506a'); r(c, x + 4, y - 2, 1, 2, '#e2506a'); } },
  potluck: { hang: 'flag', cord: '#c9a35a', cols: ['#d8502c', '#f4ead2', '#e9b030'], sill: (c, x, y) => { r(c, x - 4, y - 4, 8, 4, '#5a646c'); r(c, x - 4, y - 4, 2, 3, '#97a1a8'); r(c, x - 3, y - 5, 6, 1, '#e08a30'); r(c, x + 2, y - 8, 1, 4, '#a5753f'); r(c, x - 5, y - 3, 1, 1, '#3f4850'); r(c, x + 4, y - 3, 1, 1, '#3f4850'); } },
  catch: { hang: 'fish', cord: '#a5935e', cols: ['#4f8fc0', '#e8862a', '#5fae9a'], sill: (c, x, y) => { r(c, x - 3, y - 6, 7, 6, '#a8d4ec'); r(c, x - 3, y - 6, 7, 1, '#ffffff'); r(c, x - 2, y - 4, 3, 2, '#f08030'); r(c, x + 1, y - 4, 1, 1, '#f08030'); r(c, x + 1, y - 2, 1, 1, '#f08030'); r(c, x - 3, y - 1, 7, 1, '#d8b878'); } },
  grangefair: { hang: 'rosette', cord: '#8a5a32', cols: ['#3f6fb4', '#c8352f', '#e9c46a'], sill: (c, x, y) => { r(c, x - 4, y - 3, 9, 3, '#a5703f'); r(c, x - 4, y - 3, 9, 1, '#d8a870'); r(c, x - 3, y - 5, 2, 2, '#d8302c'); r(c, x - 1, y - 6, 3, 3, '#e8a030'); r(c, x + 2, y - 5, 2, 2, '#6a9a3a'); } },
  weighin: { hang: 'sheaf', cord: '#8a6a3a', cols: ['#e0b048', '#c89030'], sill: (c, x, y) => { r(c, x, y - 7, 1, 6, '#8a6420'); r(c, x - 4, y - 7, 9, 1, '#e8c060'); r(c, x - 4, y - 4, 3, 1, '#c99a3a'); r(c, x + 2, y - 4, 3, 1, '#c99a3a'); r(c, x - 4, y - 6, 2, 2, '#e07a24'); r(c, x + 3, y - 5, 1, 1, '#97a1a8'); r(c, x - 2, y - 1, 5, 1, '#8a6420'); } },
  mazenight: { hang: 'lamp', cord: '#3a2a40', cols: ['#f08020', '#8a5ac0'], sill: (c, x, y) => { r(c, x - 4, y - 6, 9, 6, '#d86a18'); r(c, x - 4, y - 6, 2, 5, '#f8a040'); r(c, x, y - 8, 1, 2, '#4a6a2a'); const f = blink(300, 2) ? '#ffe890' : '#ffc850'; r(c, x - 2, y - 5, 2, 1, f); r(c, x + 2, y - 5, 2, 1, f); r(c, x - 2, y - 2, 5, 1, f); r(c, x, y - 3, 1, 1, f); } },
  frostlight: { hang: 'flake', cord: '#a8c4e0', cols: ['#6aa8dc', '#dcecfa'], sill: (c, x, y) => { r(c, x - 2, y - 6, 5, 6, '#2f4a70'); r(c, x - 1, y - 5, 3, 4, blink(500, 2) ? '#a8e0ff' : '#dff6ff'); r(c, x - 1, y - 7, 3, 1, '#4a6a98'); r(c, x, y - 8, 1, 1, '#4a6a98'); } },
  longnight: { hang: 'star', cord: '#2f6a48', cols: ['#ffd050', '#e8403a'], sill: (c, x, y) => { r(c, x - 4, y - 5, 5, 5, '#c8352f'); r(c, x - 2, y - 5, 1, 5, '#ffe08a'); r(c, x - 4, y - 3, 5, 1, '#ffe08a'); r(c, x - 3, y - 6, 3, 1, '#ffe08a'); r(c, x + 1, y - 4, 4, 4, '#3f8058'); r(c, x + 2, y - 4, 1, 4, '#fffaf0'); r(c, x + 1, y - 5, 3, 1, '#fffaf0'); } },
};
// W wide, its cord sagging between nails 10 px apart, from (X, Y).
export function drawGarland(c, X, Y, W, festival) {
  const { hang, cord, cols } = DRESS[festival];
  for (let i = 0; i < W; i++) r(c, X + i, Y + [0, 0, 1, 1, 1][i % 5], 1, 1, cord);
  if (hang === 'star') for (let i = 0; i < W; i += 2) r(c, X + i, Y + 1, 1, 1, i % 4 ? '#4f9468' : '#3f8058');   // Longnight's is fir
  for (let x = 1, n = 0; x + 3 <= W; x += 5, n++) hung[hang](c, X + x, Y + 1, cols[n % cols.length], n);
}

// What a window's sill holds: something of the festival's, or of the season's, or nothing; p says which window.
export function drawSill(c, p, x, y, { season = 'Summer', dry, festival } = {}) {
  if (festival) DRESS[festival].sill(c, x, y);
  else if (!dry && p.x % 3) SILLS[season][(p.x % 3) - 1](c, x, y);
}
