// 231: rooms that follow the year. What a room shows of the day outside, all of it worked out from the date, nothing saved:
// the view through its windows, the rain on them, and the garlands of the days before a festival. systems/indoors.js sets
// G.outlook = { season, dry, snowing, festival, own } for each view. 273: what stands on a sill, in a pot or in a vase is a
// picture named for the season or the festival (art/README.md, "Rooms"). tools/decor_sheet.mjs --only seasons shows all.
import { r } from './pixel.js';

const INK = '#2b211a';
const tone = (c, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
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

// ---- Dressed for a festival: a garland over every window and hearth ----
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
  blossom: { hang: 'flower', cord: '#5da34a', cols: ['#f2a0b4', '#ffffff', '#e2607a'] },
  egghunt: { hang: 'egg', cord: '#e9c46a', cols: ['#e2707a', '#5f9fd0', '#8cc05a', '#b088d0'] },
  ribbondance: { hang: 'ribbon', cord: '#fffaf0', cols: ['#e2506a', '#5f8fd0', '#f0c040', '#6ab06a'] },
  potluck: { hang: 'flag', cord: '#c9a35a', cols: ['#d8502c', '#f4ead2', '#e9b030'] },
  catch: { hang: 'fish', cord: '#a5935e', cols: ['#4f8fc0', '#e8862a', '#5fae9a'] },
  grangefair: { hang: 'rosette', cord: '#8a5a32', cols: ['#3f6fb4', '#c8352f', '#e9c46a'] },
  weighin: { hang: 'sheaf', cord: '#8a6a3a', cols: ['#e0b048', '#c89030'] },
  mazenight: { hang: 'lamp', cord: '#3a2a40', cols: ['#f08020', '#8a5ac0'] },
  frostlight: { hang: 'flake', cord: '#a8c4e0', cols: ['#6aa8dc', '#dcecfa'] },
  longnight: { hang: 'star', cord: '#2f6a48', cols: ['#ffd050', '#e8403a'] },
};
// W wide, its cord sagging between nails 10 px apart, from (X, Y).
export function drawGarland(c, X, Y, W, festival) {
  const { hang, cord, cols } = DRESS[festival];
  for (let i = 0; i < W; i++) r(c, X + i, Y + [0, 0, 1, 1, 1][i % 5], 1, 1, cord);
  if (hang === 'star') for (let i = 0; i < W; i += 2) r(c, X + i, Y + 1, 1, 1, i % 4 ? '#4f9468' : '#3f8058');   // Longnight's is fir
  for (let x = 1, n = 0; x + 3 <= W; x += 5, n++) hung[hang](c, X + x, Y + 1, cols[n % cols.length], n);
}

// The picture on a window's sill (art/rooms/things/sill.*.png): the festival's, or one of the season's two, or none; p says which window.
export function sillOf(p, { season = 'Summer', dry, festival } = {}) {
  if (festival) return `sill.${festival}`;
  return dry || !(p.x % 3) ? null : `sill.${season.toLowerCase()}.${p.x % 3}`;
}

// v100: rain on a window pane: drops that run down the glass and beads that cling to it, from the pane's own seed.
export function rainOnGlass(c, X, Y, W, H, night) {
  const t = performance.now() / 1000, run = night ? 'rgba(170,190,220,.55)' : 'rgba(225,238,248,.8)', bead = night ? 'rgba(170,190,220,.4)' : 'rgba(235,245,252,.7)';
  for (let i = 0; i < W; i += 3) {
    const seed = (X * 7 + i * 13) % 17, speed = 9 + (seed % 5) * 3, y = Math.max(0, (((t * speed + seed * 5) % (H + 6)) - 3) | 0);
    if (y < H) r(c, X + i + (seed % 2), Y + y, 1, Math.min(3, H - y), run);
    if (seed % 3 === 0) r(c, X + i + 1, Y + ((seed * 3) % Math.max(1, H - 1)), 1, 1, bead);
  }
}
