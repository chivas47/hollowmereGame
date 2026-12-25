// Roadmap 204: what makes the catacombs a burial place (data/catacombs.js): the dead in niches cut two deep into every
// wall, piers between them, and the tiles of their own (a burst coffin, grave lamps, the loose niche, the nave's runner).
// Painted into the map's picture once (render/renderer.js); the pillars, tombs and saints are render/setPieces.js.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { WALL_FACE } from '../data/caveHeight.js';
import { tileRoll } from '../data/caveMood.js';
import { COFFIN_OPEN, LAMP, LAMP_LIT, LOOSE, RUNNER } from '../data/catacombs.js';
import { TILE } from '../data/tiles.js';

const at = (f) => (g, x, y) => f((a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), x, y);
const BONE = ['#efe4c8', '#c8bb98', '#8f8468'], DARK = '#0c0a0c';

// ---- the niches ----
// d(a, b, w, h, c): a niche's inside, 12 x 8.
const skull = (d, a, b) => { d(a, b, 4, 3, BONE[0]); d(a, b + 3, 3, 1, BONE[1]); d(a + 1, b + 1, 1, 1, DARK); d(a + 3, b + 1, 1, 1, DARK); d(a, b + 2, 1, 1, BONE[1]); };
const FILL = {
  skulls: (d) => { skull(d, 0, 4); skull(d, 4, 4); skull(d, 8, 4); d(2, 1, 4, 3, BONE[1]); d(6, 1, 4, 3, BONE[1]); d(3, 2, 1, 1, DARK); d(7, 2, 1, 1, DARK); },
  shroud: (d) => { d(0, 4, 12, 3, '#a59c86'); d(0, 4, 12, 1, '#cfc6ae'); d(0, 3, 3, 2, '#cfc6ae'); for (const i of [4, 7, 10]) d(i, 4, 1, 3, '#7c745f'); d(0, 7, 12, 1, '#4a4336'); },
  bones: (d) => { for (let j = 0; j < 3; j++) { d(j % 2, 1 + j * 2 + 1, 11, 1, BONE[j % 2]); d(j % 2, j * 2 + 1, 1, 3, BONE[0]); d(10 + j % 2, j * 2 + 1, 1, 3, BONE[0]); } },
  lone: (d) => { skull(d, 5, 4); d(0, 7, 5, 1, BONE[1]); d(10, 7, 2, 1, BONE[2]); },
  candle: (d) => { d(5, 4, 2, 4, '#e8e0c4'); d(5, 2, 2, 2, '#ffb84a'); d(5, 1, 1, 2, '#fff1b8'); d(3, 7, 6, 1, '#b8ad8c'); d(1, 2, 10, 5, 'rgba(255,170,80,.16)'); },
  empty: (d) => { for (let i = 0; i < 5; i++) d(i, 4 - i, 1, 1, 'rgba(220,220,230,.4)'); d(0, 2, 3, 1, 'rgba(220,220,230,.3)'); d(4, 7, 3, 1, '#4a4336'); },
};
const KINDS = ['skulls', 'shroud', 'bones', 'shroud', 'lone', 'sealed', 'sealed', 'candle', 'empty', 'skulls'];
export const PIER = 5;   // a pier every this many tiles along a wall
// What tile (x, foot) of a wall holds, low and high shelf: a kind of FILL, 'sealed' (a slab with its name), or null (a pier).
export const nicheAt = (x, foot, shelf) => (x % PIER === 0 ? null : KINDS[Math.floor(tileRoll(x, foot, 61 + shelf) * KINDS.length)]);

// The niches of wall tile (x, y), whose face may run over two tiles. t(x, y): the map's tile there.
export function drawNiches(g, x, y, t) {
  const plain = (a, b) => { const c = t(a, b); return c === undefined || c === TILE.caveWall; };
  if (!plain(x, y)) return;
  const foot = !plain(x, y + 1) ? y : !plain(x, y + 2) ? y + 1 : -1;
  if (foot < 0 || !plain(x, foot) || !plain(x, foot - 1) || t(x, foot + 1) === undefined || [LOOSE].includes(t(x, foot + 1))) return;
  const X = x * T, base = (foot + 1) * T - WALL_FACE.tall;
  g.save(); g.beginPath(); g.rect(X, y * T, T, T); g.clip();
  const d = (a, b, w, h, c) => r(g, X + a, base + b, w, h, c);
  if (x % PIER === 0) {   // a pier: a half column proud of the wall, a block of a capital
    d(3, 0, 10, 29, '#6e6657'); d(4, 0, 3, 29, '#938975'); d(11, 0, 2, 29, '#4a4338'); d(1, 0, 14, 4, '#8a806c'); d(1, 0, 14, 1, '#b3a88f'); d(1, 4, 14, 1, '#2a251e'); d(2, 25, 12, 4, '#7a715f'); d(2, 25, 12, 1, '#a39882');
  } else for (const shelf of [0, 1]) {
    const k = nicheAt(x, foot, shelf), b = shelf ? 2 : 14;
    if (k === 'sealed') {   // a slab mortared over it, its name cut in
      d(1, b, 14, 10, '#8b816d'); d(1, b, 14, 1, '#b3a88f'); d(1, b + 9, 14, 1, '#3a342b'); d(14, b, 1, 10, '#5a5245');
      for (const [i, w] of [[3, 8], [5, 6], [7, 7]]) d(3, b + i, w - (tileRoll(x, foot, i) * 3 | 0), 1, '#4a4338');
      continue;
    }
    d(1, b, 14, 10, '#857b68'); d(1, b, 14, 1, '#ada28a'); d(2, b + 1, 12, 8, DARK); d(3, b + 1, 10, 1, '#1d1916'); d(1, b + 9, 14, 1, '#b3a88f');
    FILL[k]?.((a, c, w, h, col) => d(2 + a, b + 1 + c, Math.min(w, 12 - a), h, col));
  }
  g.restore();
}

// ---- tiles ----
const coffinOpen = at((d) => {   // its lid thrown off, the boards split
  d(3, 14, 11, 2, 'rgba(0,0,0,.4)'); d(4, 1, 8, 14, '#5a4030'); d(5, 2, 6, 12, '#0e0a0a'); d(4, 1, 1, 14, '#8a6648'); d(6, 4, 3, 1, '#3a2a2a'); d(6, 9, 4, 2, '#6a5f4c');
  d(11, 5, 4, 10, '#6e4e36'); d(11, 5, 1, 10, '#94704e'); d(13, 7, 1, 5, '#3a281c'); d(1, 12, 3, 1, '#7a5a40'); d(2, 5, 1, 2, '#7a5a40');
});
const lamp = (lit) => at((d) => {   // a grave lamp: an iron cage on a stone foot
  d(3, 14, 10, 2, 'rgba(0,0,0,.4)'); d(4, 11, 8, 4, '#857b68'); d(4, 11, 8, 1, '#b3a88f'); d(5, 3, 6, 8, lit ? '#5a3a14' : '#16161c');
  if (lit) { d(6, 5, 4, 5, '#e9862a'); d(7, 4, 2, 5, '#ffd25a'); d(7, 7, 2, 2, '#fff1b8'); }
  for (const i of [4, 7, 11]) d(i, 3, 1, 8, '#4a4950'); d(4, 2, 8, 1, '#7a7880'); d(6, 0, 4, 2, '#4a4950'); d(4, 10, 8, 1, '#33323a');
});
const loose = at((d) => {   // an empty niche, a line of dark all round its back slab: the one that is a door
  d(0, 0, 16, 16, '#857b68'); d(0, 0, 16, 1, '#b3a88f'); d(2, 2, 12, 13, DARK); d(3, 3, 10, 11, '#3e3830'); d(3, 3, 10, 1, '#5a5245'); d(7, 6, 2, 5, '#29251f'); d(6, 7, 4, 1, '#29251f');
  d(1, 14, 5, 1, 'rgba(160,200,210,.5)'); d(4, 15, 7, 1, 'rgba(160,200,210,.35)');   // damp coming under it
});
const runner = at((d) => {   // the nave's carpet, trodden thin
  d(0, 0, 16, 16, '#4a2029'); d(0, 0, 16, 1, '#54262f'); for (const [a, b, w] of [[2, 3, 5], [9, 6, 4], [4, 10, 6], [11, 13, 3], [0, 7, 2]]) d(a, b, w, 1, '#5e2c36'); for (const [a, b] of [[7, 2], [3, 6], [12, 9], [6, 13], [14, 3]]) d(a, b, 2, 1, '#331519');
  d(10, 11, 2, 1, '#6a6354');
});
export const CRYPT_ART = { [COFFIN_OPEN]: coffinOpen, [LAMP]: lamp(false), [LAMP_LIT]: lamp(true), [LOOSE]: loose, [RUNNER]: runner };

// A stair between the yard and the crypts, over the exit tile (systems/catacombs.js): five worn steps between two kerbs,
// from the light into the dark (272). sideways: 0 its dark end is up, 1 left, -1 right.
const STEPS = ['#1b1814', '#332e27', '#4d473d', '#686154', '#837b6b'], EDGE = ['#2e2a24', '#4f493f', '#6e6759', '#8d8573', '#aca28c'];
export function drawStair(c, x, y, sideways) {
  const X = x * T, Y = y * T;   // d(along, across, ...): along runs from the dark end to the light one
  const d = (a, b, w, h, k) => (sideways ? r(c, X + (sideways > 0 ? a : T - a - w), Y + b, w, h, k) : r(c, X + b, Y + a, h, w, k));
  d(0, 0, 16, 16, '#0f0d0b');
  for (let i = 0; i < 5; i++) {
    const a = 1 + i * 3; d(a, 2, 2, 12, STEPS[i]); d(a + 1, 2, 1, 12, EDGE[i]);   // a tread, its lit nose; the riser under it stays dark
    d(a + 1, 6 + i % 2, 1, 4, STEPS[i]); if (i > 1) d(a, 3 + (i * 5) % 9, 1, 2, '#46503a');   // worn in the middle, moss in the corners
  }
  for (const b of [0, 14]) { d(0, b, 16, 2, '#767066'); d(0, b, 16, 1, b ? '#514c45' : '#b3ac9c'); for (const a of [4, 10]) d(a, b, 1, 2, '#34302c'); }
}
