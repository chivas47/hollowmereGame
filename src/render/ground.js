// 304: which ground each tile of an outdoor map is drawn on: grass, path, sand, quarry or water (render/renderer.js paints it,
// from the terrain sheet or in code).
import { MAPS } from '../data/maps.js';
import { TILE, SOLID, tilesWith } from '../data/tiles.js';
import { FOOTBRIDGE } from '../data/scenery.js';
import { BOAT_TILE } from '../data/beach.js';
import { TRAIN } from '../data/train.js';   // 220
import { VIGNETTE_PATH } from '../data/vignettes.js';
import { SHORE_ART } from './shore.js';
import { isSea } from './sea.js';   // 210, 233
import { isPond } from './ponds.js';   // 227

const PROP_GROUND = tilesWith('under'), SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// v85: the terrain each outdoor tile shows on the terrain sheet (the same choice for the code art that shows before it has loaded).
export function groundOf(map, t) {
  if (t === TILE.path || t === TILE.exit || t === TILE.fountain || t === VIGNETTE_PATH || t === TILE.lairPiece || t === TILE.lairPlate || PROP_GROUND[t] === 'path') return 'path';   // v228: the village fountain stands on the plaza's path
  if (t === TILE.water || t === FOOTBRIDGE || SHORE_ART[t] || (map.sea && t === BOAT_TILE)) return 'water';   // 205: the pond runs on under its bridges
  if (t === TILE.stoneFloor || (map.ground === TILE.stoneFloor && t !== TILE.tree)) return 'quarry';
  if (t === TILE.sand || (map.ground === TILE.sand && ((t !== TILE.tree && t !== TILE.grass) || map.dry)) || PROP_GROUND[t] === 'sand') return 'sand';   // v181: dry maps' trees stand on sand
  return 'grass';
}

// 210: on the beach, whatever stands on the grass bank has grass under it, not a square of sand: what most of the open
// ground beside it is.
const BARE = new Set([TILE.grass, TILE.sand, TILE.path, TILE.tree, TILE.water, TILE.exit]);
// 233: under the sea lies sand, for the shore to bend over (render/sea.js).
export const groundAt = (map, x, y, mapId) => (map.sea && isSea(mapId, x, y) ? 'sand' : kindAt(map, x, y, mapId));
function kindAt(map, x, y, mapId) {
  const t = map.grid[y][x];
  if (map === MAPS[TRAIN.map] && TRAIN.rows.includes(y)) return 'quarry';   // 220: the line's ballast
  if (t !== TILE.stoneFloor && SOLID.has(t) && map.patches?.at.has(`${x},${y}`)) return 'quarry';   // 317: whatever stands on a farm's quarry stands on its stone
  if (t === TILE.water && map.pool) return 'grass';   // 220: a pool with a bank of its own (render/banks.js)
  if (map.ponds && isPond(mapId, x, y)) return map.dry && map.ground === TILE.sand ? 'sand' : 'grass';   // 227 (228: under its dock and bridges too)
  if (map.sea && map.ground === TILE.sand && !BARE.has(t) && groundOf(map, t) === 'sand') {
    let n = 0;
    for (const [a, b] of SIDES) { const u = map.grid[y + b]?.[x + a]; n += u === TILE.grass || u === TILE.tree ? 1 : u === TILE.sand ? -1 : 0; }
    if (n > 0) return 'grass';
  }
  if (map.palms && !map.dry && (t === TILE.tree || (!BARE.has(t) && groundOf(map, t) === 'grass'))) {   // 274: a palm, or anything set down, out on the beach stands in sand
    let sand = 0, green = 0;
    for (const [a, b] of SIDES) { const u = map.grid[y + b]?.[x + a]; if (u === TILE.sand) sand++; if (u === TILE.grass || u === TILE.tree) green++; }
    if (sand > 1 || (sand && !green)) return 'sand';   // 304: or between the sand and the sea
  }
  return settled(map, x, y, t);
}
// 304: whatever stands solid out in the open (a boulder in a trodden clearing, a tree alone on the beach) stands on the
// ground that is open round it, where three of its four sides are the same; anywhere else (a flower bed along a lane, a
// bush in the corner of a lawn) on the ground its tile names (data/tiles.js under). So a thing may be set down on any
// ground and never brings a square of its own.
const OPEN = new Set([TILE.grass, TILE.sand, TILE.path, TILE.stoneFloor]);
function settled(map, x, y, t) {
  const own = groundOf(map, t);
  if (own === 'water' || !SOLID.has(t) || t === TILE.water) return own;
  const n = {};
  for (const [a, b] of SIDES) {
    const u = map.grid[y + b]?.[x + a];
    if (OPEN.has(u)) { const k = groundOf(map, u); if ((n[k] = (n[k] || 0) + 1) > 2) return k; }
  }
  return own;
}
