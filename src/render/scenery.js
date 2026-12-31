// v195: scenery art (data/scenery.js). Ground cover is drawn into a map's cached background, under everything
// else; props are drawn as tiles (render/tiles.js PROP_ART), on grass. Small sprites in three tones with a darker
// outline in their own colour, like the props in render/doings.js. Seasons change both.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { rng, hash } from '../core/random.js';
import { MAPS } from '../data/maps.js';
import { BIOMES, COVER, FOOTBRIDGE, PAVED, paved } from '../data/scenery.js';
import { VIGNETTE_PATH } from '../data/vignettes.js';
import { Brush } from './brush.js';
import { bitsReady, drawBit } from './dunesLand.js';   // 273
import { TILE } from '../data/tiles.js';
import { COVER_SHEET } from '../data/sprites.js';   // 418
import { ready, sheet } from './sheets.js';

const SNOW = '#f2f6f8', SHADE = 'rgba(0,0,0,.2)';

// ---- Which cover a tile has: patches from smooth noise over 5-tile cells, then a weighted kind ----
const CELL = 5;
function patchiness(x, y, s) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), fx = (x % CELL) / CELL, fy = (y % CELL) / CELL;
  const sm = (t) => t * t * (3 - 2 * t), a = sm(fx), b = sm(fy);
  const v = (i, j) => hash(cx + i, cy + j, s + 7);
  return (v(0, 0) * (1 - a) + v(1, 0) * a) * (1 - b) + (v(0, 1) * (1 - a) + v(1, 1) * a) * b;
}
// Winter: nothing flowers; ferns, heather and the rest die back to twigs poking out of the snow.
const WINTER = { flowers: null, clover: null, bloom: null, mushrooms: null, fern: 'twigs', heather: 'twigs', tall: 'twigs', leaves: null };
const OPEN = new Set([TILE.grass, TILE.sand, TILE.stoneFloor]);
export function coverKind(mapId, x, y, season) {
  const c = COVER[mapId], map = MAPS[mapId];
  if (!c || !map || !OPEN.has(map.grid[y]?.[x])) return null;
  if (c.keepOff?.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1)) return null;
  const s = map.salt * 31, chance = c.rate * (1 - c.patch + c.patch * 2 * patchiness(x, y, s));
  if (hash(x, y, s) >= chance) return null;
  if (map.ground === TILE.sand && !map.dry && map.grid[y][x] === TILE.grass) return season === 'Winter' ? WINTER.tall : 'tall';   // 210: no shells up on the beach's grass (275: a dry map's is all sand)
  const kinds = BIOMES[c.sand && map.grid[y][x] === TILE.sand ? c.sand : c.biome].kinds, total = kinds.reduce((n, [, w]) => n + w, 0);
  let roll = hash(y, x, s + 3) * total, kind = kinds[kinds.length - 1][0];
  for (const [k, w] of kinds) { if ((roll -= w) < 0) { kind = k; break; } }
  if (season === 'Autumn' && (kind === 'flowers' || kind === 'clover') && hash(x, y, s + 5) < 0.5) kind = 'leaves';
  if (season === 'Winter' && kind in WINTER) kind = WINTER[kind];
  return kind;
}

// ---- Ground cover art: (g, X, Y, R, season, p) with X, Y the tile's top left in pixels ----
const FLOWERS = { Spring: ['#f4ead2', '#e9b44c', '#c9a0e8', '#f2a0b8'], Summer: ['#e2707a', '#e9b44c', '#7aa8e8', '#f4ead2'], Autumn: ['#d9644a', '#e8862a', '#c99a3a'] };
const LEAVES = { Spring: ['#7a9a3a', '#5e8d45'], Summer: ['#8a8a3a', '#6e7a34'], Autumn: ['#d9644a', '#e8862a', '#c9a03a', '#a8582a'], Winter: ['#8a6a4a'] };
const at = (R, lo, hi) => lo + ((R() * (hi - lo + 1)) | 0);
const bit = (g, names, X, Y, R) => { if (!bitsReady()) return false; const k = names[(R() * names.length) | 0]; if (k !== 'chips' && k !== 'bones') r(g, X + 4, Y + 13, 8, 2, SHADE); drawBit(g, k, X + at(R, -1, 1), Y + at(R, -1, 1)); return true; };
const COVER_ART = {
  flowers(g, X, Y, R, season, p) {
    const cols = FLOWERS[season] || FLOWERS.Spring, c = cols[(R() * cols.length) | 0], n = at(R, 3, 5);
    for (let i = 0; i < n; i++) {
      const fx = X + at(R, 2, 12), fy = Y + at(R, 4, 12);
      r(g, fx, fy + 1, 1, 2, p.gd); r(g, fx - 1, fy, 3, 1, c); r(g, fx, fy - 1, 1, 3, c); r(g, fx, fy, 1, 1, i % 2 ? '#f2d14a' : '#fff6d8');
    }
  },
  clover(g, X, Y, R, season, p) {
    for (let i = 0; i < 4; i++) {
      const cx = X + at(R, 2, 12), cy = Y + at(R, 4, 12);
      r(g, cx, cy, 2, 1, p.gd); r(g, cx - 1, cy + 1, 2, 1, p.gd); r(g, cx + 1, cy + 1, 2, 1, '#4f7a3a');
    }
    if (R() < 0.5) { const bx = X + at(R, 4, 10), by = Y + at(R, 4, 9); r(g, bx, by, 2, 2, '#f4ead2'); r(g, bx, by + 2, 1, 2, p.gd); }
  },
  tall(g, X, Y, R, season, p) {
    const bx = X + at(R, 2, 9), by = Y + 14;
    for (let i = 0; i < 5; i++) { const h = at(R, 5, 9); r(g, bx + i, by - h, 1, h, i % 2 ? p.gd : p.gl); }
    r(g, bx - 1, by, 7, 1, SHADE);
    if (season === 'Summer' || season === 'Autumn') r(g, bx + 1, by - 10, 1, 2, '#c9b46a');
  },
  pebbles(g, X, Y, R) {
    for (let i = at(R, 2, 4); i > 0; i--) {
      const sx = X + at(R, 1, 12), sy = Y + at(R, 3, 13), w = at(R, 2, 3);
      r(g, sx, sy + 1, w, 1, '#5f5a54'); r(g, sx, sy, w, 1, '#a5a09a'); r(g, sx, sy, 1, 1, '#c8c4bd');
    }
  },
  fern(g, X, Y, R, season) {
    const [d, m, l] = season === 'Autumn' ? ['#7a3a1e', '#a8582a', '#d68b3a'] : ['#2a5a26', '#3f7a34', '#6aa84f'], bx = X + at(R, 5, 10), by = Y + 14;
    r(g, bx - 6, by, 13, 1, SHADE);
    const frond = (pts) => pts.forEach(([a, b], i) => { r(g, bx + a, by + b, 1, 1, d); r(g, bx + a, by + b - 1, 1, 1, i % 2 ? m : l); });
    frond([[-1, -1], [-2, -2], [-3, -3], [-4, -4], [-5, -4], [-6, -3]]);
    frond([[1, -1], [2, -2], [3, -3], [4, -4], [5, -4], [6, -3]]);
    frond([[0, -1], [0, -3], [-1, -5], [-1, -7], [0, -8]]);
    [[-3, -5], [-2, -4], [3, -5], [2, -4], [1, -6], [-2, -7]].forEach(([a, b]) => r(g, bx + a, by + b, 1, 1, m));
  },
  mushrooms(g, X, Y, R, season) {
    const red = R() < 0.4, cap = red ? '#c0443a' : '#a07a4a', hi = red ? '#e86a5a' : '#c9a06a';
    for (let i = season === 'Autumn' ? 3 : 2; i > 0; i--) {
      const mx = X + at(R, 2, 11), my = Y + at(R, 6, 12);
      r(g, mx, my + 3, 4, 1, SHADE); r(g, mx + 1, my + 1, 2, 3, '#f0e6d0'); r(g, mx, my, 4, 2, cap); r(g, mx + 1, my - 1, 2, 1, cap); r(g, mx + 1, my, 1, 1, hi);
      if (red) r(g, mx + 2, my, 1, 1, '#fff6e8');
    }
  },
  leaves(g, X, Y, R, season) {
    const cols = LEAVES[season] || LEAVES.Autumn;
    for (let i = at(R, 3, 6); i > 0; i--) { const lx = X + at(R, 1, 13), ly = Y + at(R, 2, 13), c = cols[(R() * cols.length) | 0]; r(g, lx, ly, 2, 1, c); r(g, lx + 1, ly + 1, 1, 1, c); }
  },
  moss(g, X, Y, R, season, p) {
    const sx = X + at(R, 2, 7), sy = Y + at(R, 7, 10);
    r(g, sx, sy + 4, 7, 1, SHADE); r(g, sx, sy, 7, 4, '#7d7a74'); r(g, sx + 1, sy - 1, 5, 1, '#8d8a85'); r(g, sx, sy + 3, 7, 1, '#5f5c58');
    r(g, sx + 1, sy - 1, 4, 2, p.snow ? SNOW : '#5f8a3a'); r(g, sx + 2, sy - 1, 2, 1, p.snow ? '#ffffff' : '#7aa84a');
  },
  heather(g, X, Y, R, season) {
    const c = season === 'Spring' ? ['#c88ab8', '#e0b0d0'] : season === 'Autumn' ? ['#8a4a6a', '#a8687a'] : ['#9a5aa8', '#c07ac8'];
    const bx = X + at(R, 2, 7), by = Y + at(R, 8, 11);
    r(g, bx, by + 4, 8, 1, SHADE); r(g, bx, by + 1, 8, 3, '#3f5a30'); r(g, bx + 1, by, 6, 1, '#4f6a3a');
    for (let i = 0; i < 7; i++) r(g, bx + at(R, 0, 7), by + at(R, -1, 2), 1, 1, c[i % 2]);
  },
  twigs(g, X, Y, R) {
    // 235: a clump of dead stalks fanning out of a low drift, some bent over, some with a seed head; no two alike
    const bx = X + at(R, 6, 9), by = Y + 13, lean = R() < 0.5 ? -1 : 1, n = at(R, 4, 6);
    r(g, bx - 4, by + 1, 9, 1, '#c6d4dd'); r(g, bx - 3, by, 7, 1, '#dde7ec');
    for (let i = 0; i < n; i++) {
      const out = i - (n - 1) / 2, h = at(R, 4, 9), c = ['#6a4c34', '#8a6a48', '#a88a5e'][i % 3], bent = R() < 0.35;
      let sx = bx, sy = by;
      for (let k = 1; k <= h; k++) { sx = bx + Math.round((out * 1.7 + lean * 0.8) * Math.min(1, h / 7) * (k / h) * (0.5 + k / h / 2)); sy = by - (bent && k > h - 2 ? h - 2 : k); r(g, sx + (bent && k > h - 2 ? Math.sign(out || lean) * (k - h + 2) : 0), sy, 1, 1, c); }
      if (!bent && h > 6) { r(g, sx, sy - 1, 1, 2, '#c2a470'); r(g, sx, sy - 2, 1, 1, '#f2f6f8'); }
    }
    r(g, bx - 2, by, 2, 1, '#f6fafb'); r(g, bx + 1, by, 2, 1, '#f6fafb');
  },
  shells(g, X, Y, R) {
    for (let i = at(R, 1, 2); i > 0; i--) {
      const sx = X + at(R, 2, 11), sy = Y + at(R, 4, 11), c = R() < 0.5 ? ['#f4dccc', '#d8a490'] : ['#f6f0e4', '#c8bca8'];
      r(g, sx, sy + 3, 4, 1, SHADE); r(g, sx, sy, 4, 3, c[0]); r(g, sx + 1, sy - 1, 2, 1, c[0]); r(g, sx + 1, sy, 1, 3, c[1]); r(g, sx + 3, sy + 1, 1, 2, c[1]);
    }
  },
  weed(g, X, Y, R) {
    const sx = X + at(R, 1, 6), sy = Y + at(R, 6, 11);
    for (let i = 0; i < 8; i++) r(g, sx + i, sy + ((i * 3) % 4 === 0 ? 1 : 0) + (i > 4 ? 1 : 0), 1, 1, i % 2 ? '#4a6a3a' : '#3a5a2e');
    r(g, sx + 2, sy - 1, 1, 1, '#5a7a3a');
  },
  marram(g, X, Y, R, season, p) {   // 210: dune grass, a tuft bent by the sea wind
    const bx = X + at(R, 4, 9), by = Y + 14, [d, m, l] = p.snow ? ['#8a8a6a', '#b0ae8c', '#e6eae4'] : ['#6f7a3a', '#97a04c', '#c4c470'];
    r(g, bx - 4, by, 10, 1, SHADE);
    for (let i = 0; i < 7; i++) { const h = at(R, 5, 9), b = i - 3; for (let k = 0; k < h; k++) r(g, bx + Math.round(b * 0.6 + (b + 2) * (k / h) * (k / h) * 1.2), by - k, 1, 1, k > h - 3 ? l : i % 2 ? m : d); }
  },
  driftwood(g, X, Y, R) {
    const sx = X + at(R, 1, 4), sy = Y + at(R, 7, 11);
    r(g, sx, sy + 2, 11, 1, SHADE); r(g, sx, sy, 10, 2, '#b8a88e'); r(g, sx, sy, 10, 1, '#d8ccb4'); r(g, sx + 7, sy - 2, 1, 2, '#b8a88e'); r(g, sx + 3, sy + 1, 2, 1, '#8a7a62');
  },
  // 273: the dry country's, from dunes-bits.png (data/dunesLand.js), in code until it has loaded
  chips(g, X, Y, R) { if (!bit(g, ['chips'], X, Y, R)) COVER_ART.pebbles(g, X, Y, R); },
  thorn(g, X, Y, R) { if (!bit(g, ['thorn'], X, Y, R)) COVER_ART.scrub(g, X, Y, R); },
  scrub(g, X, Y, R) {
    if (bit(g, ['scrub', 'scrub', 'scrub2'], X, Y, R)) return;
    const bx = X + at(R, 3, 9), by = Y + 13;
    r(g, bx - 2, by + 1, 9, 1, SHADE);
    for (let i = 0; i < 6; i++) { const h = at(R, 3, 6); r(g, bx + i - 1, by - h + 1, 1, h, i % 2 ? '#a8945a' : '#c9b47a'); }
  },
  cactus(g, X, Y, R) {
    if (bit(g, ['cactus'], X, Y, R)) return;
    const cx = X + at(R, 5, 9), cy = Y + 5;
    r(g, cx - 2, cy + 9, 8, 1, SHADE); r(g, cx, cy, 3, 9, '#4f8a4a'); r(g, cx + 2, cy, 1, 9, '#3a6a3a'); r(g, cx, cy, 1, 8, '#6faa5a');
    r(g, cx - 2, cy + 3, 2, 1, '#4f8a4a'); r(g, cx - 2, cy + 1, 1, 2, '#4f8a4a'); r(g, cx + 3, cy + 5, 2, 1, '#4f8a4a'); r(g, cx + 4, cy + 3, 1, 2, '#4f8a4a');
    r(g, cx + 1, cy - 1, 1, 1, '#e2707a');
  },
  bones(g, X, Y, R) {
    if (bit(g, ['bones'], X, Y, R)) return;
    const sx = X + at(R, 2, 8), sy = Y + at(R, 7, 11);
    r(g, sx, sy + 2, 7, 1, SHADE); r(g, sx + 1, sy, 5, 1, '#f0e8d8'); r(g, sx, sy - 1, 1, 3, '#f0e8d8'); r(g, sx + 6, sy - 1, 1, 3, '#f0e8d8'); r(g, sx + 1, sy + 1, 5, 1, '#c8bca8');
  },
  cracks(g, X, Y, R) {
    let cx = X + at(R, 2, 6), cy = Y + at(R, 3, 8);
    for (let i = 0; i < 7; i++) { r(g, cx, cy, 1, 1, '#6f685e'); cx += 1; cy += R() < 0.5 ? 1 : 0; }
  },
  bloom(g, X, Y, R) {
    const c = R() < 0.5 ? ['#e0503a', '#f2806a'] : ['#e870a8', '#f8a8c8'], bx = X + at(R, 3, 9), by = Y + at(R, 5, 9);
    r(g, bx - 2, by + 5, 9, 1, SHADE); r(g, bx - 2, by + 3, 4, 2, '#3a8a4a'); r(g, bx + 3, by + 3, 4, 2, '#2f7a3a');
    r(g, bx, by, 5, 3, c[0]); r(g, bx + 1, by - 1, 3, 5, c[0]); r(g, bx + 1, by, 1, 1, c[1]); r(g, bx + 2, by + 1, 1, 1, '#f2d14a');
  },
};

// 418: the cover is painted on cover.png; the drawings above stand in until it has loaded, and draw what is not on it
// (the dry country's, from dunes-bits.png). coverRow: the kind's row for this season and snow, -1 if it has none.
export const coverRow = (kind, season, snow) => {
  const at = (name) => COVER_SHEET.rows.indexOf(name), own = snow ? at(`${kind}-snow`) : -1, now = at(`${kind}-${season}`);
  return own >= 0 ? own : now >= 0 ? now : at(kind);
};
function paintCover(g, kind, x, y, s, season, p) {
  const { sheet: name, size, looks } = COVER_SHEET, row = coverRow(kind, season, p.snow);
  if (row < 0 || !ready(name)) return false;
  const look = Math.floor(hash(x, y, s + 11) * looks), nudge = (n) => Math.floor(hash(y, x, s + n) * 3) - 1;   // a pixel either way: its cells are clear all round
  g.drawImage(sheet(name).img, look * size, row * size, size, size, x * T + nudge(13), y * T + nudge(17), size, size);
  return true;
}

// The cover on every tile of a map, drawn into its background (v381: only: the tiles to draw, [x, y], for a patch).
export function drawCover(g, mapId, p, season, only = null) {
  if (!COVER[mapId]) return;
  const grid = MAPS[mapId].grid, one = (x, y) => {
    const k = coverKind(mapId, x, y, season);
    if (k && !paintCover(g, k, x, y, MAPS[mapId].salt * 31, season, p)) COVER_ART[k](g, x * T, y * T, rng(x * 7919 + y * 104729 + MAPS[mapId].salt), season, p);
  };
  if (only) { for (const [x, y] of only) one(x, y); return; }
  for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid[y].length; x++) one(x, y);
}

// ---- Props, solid, one tile each ----
// 205: drawn again, all of them, with the brush (render/brush.js): one light, one outline, shapes that read at a glance.
// scenery.png is made from these (tools/sprites/dump_scenery.mjs, then scenery.py), so change them here and rebuild it.
const WOOD = ['#5c3a20', '#8a5a32', '#b0804a'], WOOD_HI = '#d0a468', IRON = '#4a4e58', IRON_HI = '#7c8290';
const LEAF = {
  Spring: ['#2f6a2c', '#4a8a3a', '#6aac4c', '#94cc66'], Summer: ['#22562a', '#357a34', '#529a40', '#7cbc54'],
  Autumn: ['#8a3f20', '#b8622a', '#d8883a', '#f0b45a'], Winter: ['#26483a', '#38604a', '#4e7a5c', '#6c947a'],
};
const STEMS = { ...LEAF, Autumn: ['#4a5a26', '#6a7a30', '#8e9a40', '#b0b458'] };   // what is planted stays green in autumn, so its flowers show
const BLOOMS = {
  Spring: ['#f2a0b8', '#f6e27a', '#b8a0e8', '#fdf4ea'], Summer: ['#e2606a', '#f0b840', '#f8ecd0', '#d070b0'], Autumn: ['#e8862a', '#c94a3a', '#e9b44c', '#a8486a'], Winter: null,
};
// A prop: fill in a 16 x 16 brush, then its outline, its snow and the soft shade at its foot.
const prop = (fn, { deep = 2, foot = 14, wide = 12 } = {}) => (g, x, y, p) => {
  const b = new Brush(16, 16), X = x * T, Y = y * T;
  fn(b, p.season in LEAF ? p.season : 'Summer', !!p.snow);
  if (p.snow && deep) b.snow(deep);
  b.outline();
  r(g, X + 8 - (wide >> 1), Y + foot, wide, 2, SHADE);
  b.paint(g, X, Y);
};

const bush = prop((b, s) => {
  b.leaves([[8, 10, 5], [4.5, 10, 3.4], [11.5, 10, 3.4], [8, 6.5, 4.2]], LEAF[s], 5);
  if (s === 'Spring') for (const [x, y] of [[5, 6], [9, 4], [11, 8], [3, 10], [7, 10]]) b.bloom(x, y, '#f8dce6', '#ffffff');
  if (s === 'Summer') for (const [x, y] of [[6, 7], [10, 6], [4, 11], [12, 11], [8, 12]]) b.dot(x, y, '#d8443c').dot(x, y + 1, '#96282a');
  if (s === 'Winter') for (const [x, y] of [[5, 9], [10, 8], [8, 12]]) b.dot(x, y, '#d8443c');
});
const boulder = prop((b, s, snow) => {
  const stone = ['#55555a', '#74747a', '#94949a', '#b8b8bc'];
  b.ball(8, 9, 6.6, 5.2, stone).ball(4, 11.5, 3, 2.6, stone).r(3, 13, 11, 1, stone[0]);
  b.line(9, 6, 11, 9, stone[0]).line(11, 9, 10, 12, stone[0]).dots([[5, 6], [6, 5]], '#d2d2d4');
  if (!snow) b.r(9, 4, 3, 1, '#7aa84a').r(10, 5, 3, 1, '#5f8a3a').dots([[12, 6], [3, 11], [4, 12]], '#5f8a3a');
}, { wide: 14 });
const stump = prop((b, s, snow) => {
  b.r(3, 7, 10, 6, '#7a4e2c').r(3, 7, 2, 6, '#95643a').r(11, 7, 2, 6, '#54331c').r(2, 12, 3, 2, '#6a4226').r(11, 12, 3, 2, '#4c2e1a').r(7, 9, 1, 4, '#5c3a20');
  b.ball(8, 6, 5.4, 2.6, ['#c49a62', '#d8b078', '#e6c692']);
  b.r(6, 5, 5, 1, '#a8804c').r(5, 6, 1, 1, '#a8804c').r(11, 6, 1, 1, '#a8804c').r(6, 7, 5, 1, '#a8804c').dot(8, 6, '#8a6038');
  if (s === 'Autumn' || s === 'Spring') b.r(11, 10, 4, 1, '#e8785a').r(12, 9, 2, 1, '#d0503c').r(12, 11, 1, 2, '#f0e6d0').dot(12, 9, '#fff6e8');
  else if (!snow) b.dots([[4, 9], [4, 10], [3, 11], [5, 12]], '#6a9a40');
});
const woodpile = prop((b) => {
  const log = (x, y) => b.r(x, y, 4, 4, '#7a4e2a').r(x + 1, y, 2, 1, '#95643a').r(x + 1, y + 1, 2, 2, '#e0bc84').dot(x + 2, y + 2, '#a8783e');
  b.r(1, 4, 1, 10, WOOD[0]).r(14, 4, 1, 10, WOOD[0]);
  for (const x of [2, 6, 10]) log(x, 10);
  for (const x of [4, 8]) log(x, 6);
  log(6, 2);
  b.dots([[2, 9], [13, 9], [3, 7]], '#5c3a20');
}, { wide: 14 });
const hay = prop((b) => {
  b.r(1, 5, 14, 9, '#d8b048').r(1, 4, 14, 2, '#f0d480').r(1, 12, 14, 2, '#a8822c').r(14, 6, 1, 8, '#a8822c');
  for (const [x, y] of [[2, 7], [6, 8], [11, 7], [3, 10], [8, 11], [12, 10], [7, 6]]) b.r(x, y, 2, 1, '#f0d480').dot(x + 1, y + 1, '#b8923a');
  for (const x of [4, 10]) b.r(x, 4, 1, 10, '#8a4a32').dot(x, 4, '#b86a48');
  b.dots([[0, 9], [15, 8], [3, 3], [9, 3], [12, 3]], '#e4c468');
}, { wide: 14 });
const barrels = prop((b) => {
  b.box(9, 8, 6, 6, WOOD).line(10, 9, 13, 12, WOOD_HI).r(9, 11, 6, 1, WOOD[0]);   // a crate
  b.r(2, 3, 6, 11, WOOD[1]).r(1, 5, 8, 7, WOOD[1]).r(3, 3, 1, 11, WOOD_HI).r(2, 5, 1, 7, WOOD[2]).r(5, 3, 1, 11, WOOD[0]).r(7, 4, 1, 9, WOOD[0]).r(8, 5, 1, 7, WOOD[0]);
  b.r(1, 5, 8, 1, IRON).r(1, 11, 8, 1, IRON).dot(2, 5, IRON_HI).dot(2, 11, IRON_HI).r(2, 2, 6, 2, WOOD[2]).r(3, 2, 4, 1, WOOD_HI);
}, { wide: 15 });
const planter = prop((b, s) => {
  b.leaves([[4.5, 6, 2.8], [11, 6, 2.8], [8, 5.5, 3.2]], STEMS[s], 3);
  const fl = BLOOMS[s];
  if (fl) [[3, 4], [7, 2], [11, 4], [5, 6], [9, 6], [12, 7], [2, 7]].forEach(([x, y], i) => b.bloom(x, y, fl[i % 4]));
  else b.dots([[4, 6], [8, 5], [11, 6]], '#d8443c');
  b.box(2, 8, 12, 6, WOOD).r(2, 11, 12, 1, WOOD[0]).r(1, 8, 14, 1, WOOD[2]).r(3, 14, 2, 1, WOOD[0]).r(11, 14, 2, 1, WOOD[0]).dots([[4, 9], [11, 9], [4, 12], [11, 12]], WOOD_HI);
}, { wide: 13 });
// v356: clay pots of flowers by a door, three sizes; in winter a sprig of evergreen with snow on the rims.
const pots = prop((b, s) => {
  const fl = BLOOMS[s];
  [[1, 8, 4, 6], [6, 10, 3, 4], [10, 7, 5, 7]].forEach(([x, y, w, h], i) => {
    const mid = x + w / 2 - 0.5;
    b.leaves([[mid, y - 1.5, 2.6]], STEMS[s], 9 + i);
    if (fl) b.bloom(Math.floor(mid) - 1, y - 4, fl[i]).bloom(Math.floor(mid) + 1, y - 3, fl[(i + 1) % 4]);
    b.r(x, y, w, h, '#c0643a').r(x, y, 1, h, '#e0946a').r(x + w - 1, y, 1, h, '#8e3e22').r(x, y, w, 2, '#d47a4c').dot(x, y, '#f0ac80').r(x, y + 2, w, 1, '#8e3e22');
  });
}, { wide: 14 });
// v356: a low flower bed edged with stones, thick with the season's blooms; dug over and snowed on in winter.
const flowerbed = prop((b, s) => {
  const fl = BLOOMS[s];
  b.r(0, 6, 16, 7, '#5e3e28').r(1, 7, 14, 1, '#7a5438');
  if (fl) {
    b.leaves([[3, 7, 3], [8, 6.5, 3.4], [13, 7, 3]], STEMS[s], 4);
    [[1, 5], [4, 3], [7, 5], [10, 3], [13, 5], [3, 8], [6, 8], [9, 7], [12, 8]].forEach(([x, y], i) => b.bloom(x, y, fl[(i * 3) % 4]));
  } else b.dots([[3, 9], [7, 8], [11, 9], [13, 8]], '#8a6a4a');
  for (let x = 0; x < 16; x += 4) b.r(x, 11, 4, 3, '#8c8a86').r(x, 11, 3, 1, '#b8b5ae').r(x + 3, 11, 1, 3, '#5e5c58');
}, { wide: 16 });

// 205: the footbridge in the town's park: planks laid across the water, a rail along the far side and one along the
// near one. Its water is the map's own (render/renderer.js groundOf).
const footbridge = (g, x, y, p) => {
  const X = x * T, Y = y * T, w = p.snow ? ['#c4d0d8', '#e6eef2', '#ffffff'] : ['#7a5230', '#a87a48', '#c89a62'];
  r(g, X, Y + 14, 16, 2, 'rgba(10,30,50,.35)');
  r(g, X, Y + 3, 16, 11, w[1]); r(g, X, Y + 3, 16, 1, w[2]); r(g, X, Y + 13, 16, 1, '#5c3a20');
  for (let i = 3; i < 16; i += 4) { r(g, X + i, Y + 3, 1, 11, w[0]); r(g, X + i - 2, Y + 5 + (i % 3), 1, 1, w[2]); }
  for (const b of [0, 13]) { r(g, X, Y + b, 16, 1, '#c89a62'); r(g, X, Y + b + 1, 16, 1, '#7a5230'); }
  r(g, X + 7, Y, 2, 4, '#8a5a32'); r(g, X + 7, Y + 12, 2, 4, '#6a4226'); r(g, X + 7, Y, 1, 4, '#c89a62');
  if (p.snow) r(g, X, Y, 16, 1, SNOW);
};
export const SCENERY_ART = { [TILE.bush]: bush, [TILE.boulder]: boulder, [TILE.stump]: stump, [TILE.woodpile]: woodpile, [TILE.hay]: hay, [TILE.barrels]: barrels, [TILE.planter]: planter, [TILE.pots]: pots, [TILE.flowerbed]: flowerbed, [FOOTBRIDGE]: footbridge };

// ---- Cobbles (205) ----
// The town's streets are paved (data/scenery.js PAVED): rounded stones laid in courses over the path, drawn into the
// map's background. The courses run on from tile to tile; the path's own earth shows at the edges and in worn spots.
const COBBLE = [['#a59c8c', '#bdb4a2', '#8c8474'], ['#b0a48c', '#c8bca2', '#968a72'], ['#9c988e', '#b4b0a6', '#84807a']];
const ON_STREET = new Set([TILE.path, TILE.exit]);
export function drawPaving(g, mapId, p, tiles = null) {
  if (!PAVED[mapId]) return;
  const grid = MAPS[mapId].grid, street = (x, y) => paved(mapId, x, y) && (ON_STREET.has(grid[y]?.[x]) || grid[y]?.[x] === VIGNETTE_PATH);
  const one = (x, y) => {
    if (!street(x, y)) return;
    const X = x * T, Y = y * T;
    const l = street(x - 1, y) ? 0 : 2, rr = street(x + 1, y) ? 16 : 14, t = street(x, y - 1) ? 0 : 2, bb = street(x, y + 1) ? 16 : 14;
    r(g, X + l, Y + t, rr - l, bb - t, p.snow ? 'rgba(120,130,144,.35)' : 'rgba(110,94,72,.55)');
    for (let row = 0; row < 4; row++) {
      const wy = y * 4 + row, off = (wy % 2) * 3;
      // stones five or six px wide, by their place in the whole street so they never break at a tile's edge
      for (let i = Math.floor((X - off) / 6) - 1; i * 6 + off < X + 16; i++) {
        const h = hash(i, wy, 41), sx = i * 6 + off, sw = h < 0.5 ? 5 : 6;
        if (h > 0.95) continue;   // worn away
        const a = Math.max(sx, X + l), b = Math.min(sx + sw - (sw > 5 ? 1 : 0), X + rr), sy = Y + row * 4, c = COBBLE[Math.floor(h * 97) % 3];
        if (b - a < 1 || sy < Y + t || sy + 3 > Y + bb) continue;
        const [m, hi, lo] = p.snow ? ['#d8e2e8', '#eef4f7', '#b4c2cc'] : c;
        r(g, a, sy, b - a, 3, m); r(g, a, sy, b - a, 1, hi); r(g, a, sy + 2, b - a, 1, lo);
      }
    }
  };
  if (tiles) for (const [x, y] of tiles) one(x, y);
  else for (let y = 0; y < grid.length; y++) for (let x = 0; x < grid[y].length; x++) one(x, y);
}
