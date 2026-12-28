// 342: clipped hedges, one painter for all of them: the hedge tiles of the village and the town, and the maze's walls
// (data/woods.js hedge). A hedge stands so many px over its tiles (hedgeSize): its flat top, then its front where nothing of
// it goes on below. Leaves are laid in the world and not in the tile, so no two tiles are alike and none shows a seam; ends and
// corners are rounded off by what stands beside them. systems/growth.js draws a map's hedges a row at a time.
import { T } from '../core/constants.js';
import { TILE } from '../data/tiles.js';
import { WOODS } from '../data/woods.js';
import { Brush } from './brush.js';

// lift: how far it stands over its tile's top edge; lip: where its top ends and its front begins, px down its tile. A map
// may set its own (data/woods.js): the maze's are as tall as you are.
const GARDEN = { lift: 9, lip: 8 };
export const hedgeSize = (mapId) => WOODS[mapId]?.hedge || GARDEN;
// Dark to light: 0 the line round it, 1 and 2 its front and the gaps between the leaves, 3 to 5 its top.
const LEAVES = {
  Spring: ['#1d4429', '#2a5c33', '#3a7a3b', '#50933f', '#6cab49', '#98c764'],
  Summer: ['#1a3f27', '#25532d', '#336b35', '#43813a', '#5a9a42', '#7eb552'],
  Autumn: ['#2a3a22', '#3a4e29', '#4f6630', '#687c37', '#838f40', '#a8a550'],
  Winter: ['#1a3530', '#254639', '#315a44', '#40704f', '#568760', '#7ba27e'],
};
const RUST = ['#5a3420', '#7a4224', '#9c542a', '#b86a30', '#cc8438', '#dfa24a'];   // where autumn has caught it
const SNOW = ['#b9cad6', '#d3e0e8', '#eaf2f6', '#ffffff'];
const roll = (x, y, s) => { let n = Math.imul(x * 374761 + y * 668265 + s * 9176, 1274126177); n ^= n >>> 15; n = Math.imul(n, 0x45d9f3b); return ((n ^ (n >>> 13)) >>> 0) % 1000 / 1000; };

// Whether a hedge stands on a tile. In the maze every tree tile is one, and they run on past the map's edge.
export function hedgeAt(map, mapId, x, y) {
  const t = map.grid[y]?.[x];
  return t === TILE.hedge || (!!WOODS[mapId]?.hedge && (t === TILE.tree || t === undefined));
}

// Patches with soft, wandering edges, 0 to 1: where autumn is further on.
function patch(px, py) {
  const S = 18, cx = Math.floor(px / S), cy = Math.floor(py / S), ease = (k) => k * k * (3 - 2 * k), u = ease(px / S - cx), v = ease(py / S - cy), at = (a, b) => roll(cx + a, cy + b, 9);
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}

// The leaf a pixel belongs to: the nearest of the leaves scattered one to a cell; { d (how far from its middle), lit, id }.
const CW = 4, CH = 3;
function leafAt(px, py) {
  const cx = Math.floor(px / CW), cy = Math.floor(py / CH);
  let best = null;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const X = (cx + a + 0.05 + roll(cx + a, cy + b, 1) * 0.9) * CW, Y = (cy + b + 0.05 + roll(cx + a, cy + b, 2) * 0.9) * CH;
    const dx = px + 0.5 - X, dy = (py + 0.5 - Y) * 1.2, d = Math.hypot(dx, dy);
    if (!best || d < best.d) best = { d, lit: -dx * 0.5 - dy * 0.8, id: roll(cx + a, cy + b, 3) };
  }
  return best;
}

// Paints one tile's hedge into a brush whose top left is (ox, oy) in the world. at(a, b): is there hedge that far away.
export function paintHedge(b, x, y, at, season, ox, oy, { lift, lip } = GARDEN) {
  const X = x * T, Y = y * T, up = at(0, -1), down = at(0, 1), left = at(-1, 0), right = at(1, 0), leaf = LEAVES[season], snow = season === 'Winter';
  const first = -lift, last = down ? T - lift - 1 : T - 1;
  for (let j = first; j <= last; j++) {
    const py = Y + j, round = up ? 0 : Math.max(0, 2 - (j - first)), foot = down ? 0 : Math.max(0, j - (T - 2));
    const inL = up && j < 0 && at(-1, -1), inR = up && j < 0 && at(1, -1);   // in the crook of a corner: up against the other's front
    const x0 = left || inL ? 0 : 1 + round + foot + (roll(0, py >> 1, x * 2) < 0.35 ? 1 : 0), x1 = right || inR ? T - 1 : T - 2 - round - foot - (roll(1, py >> 1, x * 2 + 1) < 0.35 ? 1 : 0);
    for (let i = x0; i <= x1; i++) {
      const px = X + i, bump = up ? 0 : roll(px >> 1, y, 7) < 0.4 ? 1 : 0;
      if (j < first + bump) continue;
      const g = leafAt(px, py), top = down || j < lip, side = down && j >= lip && ((i === T - 1 && right && !at(1, 1)) || (i === 0 && left && !at(-1, 1)));   // side: beside another's front
      const edge = side || (!left && i === x0) || (!right && i === x1) || (!up && j === first + bump), low = !down && j >= T - 1;
      if (edge || low) { b.dot(px - ox, py - oy, leaf[0]); continue; }
      let n = g.d > 1.9 ? 1 : g.lit > 0.55 ? 3 : g.lit > -0.5 ? 2 : 1;
      const rust = season === 'Autumn' && patch(px, py) + g.id * 0.45 > 1;
      if (top) {
        n += 1;
        if (!down && j === lip - 1) n = Math.max(3, n);                              // its clipped edge catches the light
        if ((!up && j === first + bump + 1) || (!left && i === x0 + 1)) n = Math.min(5, n + 1);
      } else n -= j === lip ? 2 : j > T - 4 ? 1 : 0;                                  // under the lip, and down by the ground, dark
      b.dot(px - ox, py - oy, (rust ? RUST : leaf)[Math.max(0, Math.min(5, n))]);
      if (!snow) continue;
      const drip = lip + Math.floor(roll(px >> 1, y, 5) * 3), rim = Math.min(left ? 9 : i - x0, right ? 9 : x1 - i);
      if (rim < 2 + (roll(i > 8 ? 1 : 0, py >> 1, 6) < 0.4 ? 1 : 0) - (up ? 0 : 1) || (!down && j > drip)) continue;
      if (g.id < 0.07 && g.d < 1.6 && j < lip - 2) continue;                          // a sprig stands out of it
      const last2 = !down && j >= drip - 1;
      b.dot(px - ox, py - oy, SNOW[last2 ? 0 : !right && x1 - i < 4 ? 1 : g.d > 1.5 && g.id < 0.6 ? (g.lit < -0.6 ? 1 : 2) : 3]);
    }
  }
  // What the season hangs on it: blossom in spring, berries in autumn and winter.
  for (let n = 0; n < 3; n++) {
    if (season === 'Summer' || roll(x, y, 20 + n) > (season === 'Spring' ? 0.55 : 0.4)) continue;
    const i = 3 + Math.floor(roll(x, y, 30 + n) * 10), j = (snow ? lip + 3 : first + 4) + Math.floor(roll(x, y, 40 + n) * (snow ? 3 : last - first - 7)), a = X + i - ox, c = Y + j - oy;
    if (snow && down) continue;
    if (season === 'Spring') b.r(a, c, 2, 2, n ? '#fdf6f0' : '#f6bccd').dot(a + 1, c + 1, n ? '#e4d6cc' : '#d98aa4').dot(a, c, '#ffffff');
    else b.dot(a, c, '#e0584a').dot(a + 1, c, '#a82e30').dot(a, c + 1, '#a82e30');
  }
}

// A row of a map's hedges (xs: its columns) in one picture: { cv, x, y } with its top left in the world.
export function hedgeRow(map, mapId, y, xs, season) {
  const size = hedgeSize(mapId), x0 = Math.min(...xs), ox = x0 * T, oy = y * T - size.lift, b = new Brush((Math.max(...xs) - x0 + 1) * T, T + size.lift);
  const rows = y === map.grid.length - 1 ? [y, y + 1] : [y];   // one that runs on past the bottom of the map fills it
  for (const v of rows) for (const x of xs) if (hedgeAt(map, mapId, x, v)) paintHedge(b, x, v, (a, c) => hedgeAt(map, mapId, x + a, v + c), season, ox, oy, size);
  const cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h });
  b.paint(cv.getContext('2d'), 0, 0);
  return { cv, x: ox, y: oy };
}
