// 206: the great trees at the edges of the open-air maps. They stand on the maps' own tree tiles (T): what blocks you
// is unchanged, only the picture is bigger. Every other tile of a map's border grows one, and so does the heart of a
// deep thicket; the small trees between them fill the gaps. Never beside or over a way out, nor over a building.
// Each zone's have a glow of their own: buds in the crown, a vein in the bark, a mote or two adrift, and after dark
// a soft light round them (systems/elders.js; art in render/elders.js). Drawn only, nothing saved.
import { T } from '../core/constants.js';
import { TILE } from './tiles.js';

// The two sizes: w, h (px, feet at the bottom middle) and how far in a side tree stands off the map's edge.
export const ELDER = {
  grand: { w: 54, h: 62 },
  tall: { w: 40, h: 48 },
  over: 9,    // px the bottom row's crowns rise above their own tile (their feet are below the map)
  north: 9,    // px the top row's step into the map, so more than their trunks shows
  side: 9,     // px the side trees stand outwards
  through: 0.5,   // how solid one is while a farmer stands behind it
};
// The hedges of the maze are read by their shape: no great trees there.
const LEFT_OUT = new Set(['maze']);

// The glow of each zone: core (the brightest pixel), mid (round it), rgb (the light it gives),
// leaf (what it does to the topmost leaves).
const GOLD = { core: '#fff6c4', mid: '#f0c050', rgb: '255,206,104', leaf: '#c2cf58' }, TEAL = { core: '#dcfff2', mid: '#4fd8b0', rgb: '96,232,190', leaf: '#4fc890' },
  BLUE = { core: '#e6f6ff', mid: '#6cb4f4', rgb: '120,186,255', leaf: '#58aecb' }, VIOLET = { core: '#f6e6ff', mid: '#b47cf0', rgb: '184,132,255', leaf: '#7c86c8' },
  ROSE = { core: '#ffe8f0', mid: '#f0709c', rgb: '255,124,168', leaf: '#9ccb74' }, AMBER = { core: '#fff0d0', mid: '#f09a48', rgb: '255,166,88', leaf: '#dcb064' };
export const ELDER_GLOW = {
  farm: GOLD, village: GOLD, town: GOLD,
  wilds: TEAL, forest: TEAL, grove: TEAL, mere: BLUE, railway: BLUE, mountain: BLUE,
  gloamwood: VIOLET, tangle: VIOLET, briarwild: ROSE,
  beach: TEAL, island: ROSE, desert: AMBER, digsite: AMBER,
};
export const glowOf = (mapId) => ELDER_GLOW[mapId] || TEAL;
// By day the glow is faint, after dark full; it swells and fades over `breath` seconds. light: what each gives at night.
export const ELDER_SHINE = { day: 0.55, night: 1, breath: 5, motes: 3, halo: { day: 0.06, night: 0.2 }, light: { r: 60, cut: 0.36 } };

// The great trees of a map: [{ x, y (tile), size, fx, fy (feet, px), v (0 to 1, which look) }], back to front.
// covered: the tiles buildings are painted over ('x,y').
export function eldersIn(mapId, map, covered = new Set()) {
  const g = map?.grid;
  if (!g?.length || map.base || map.plan || LEFT_OUT.has(mapId)) return [];
  const h = g.length, w = g[0].length, out = [];
  const at = (x, y) => g[y]?.[x], tree = (x, y) => at(x, y) === TILE.tree || at(x, y) === undefined;
  const clear = (x, y) => at(x, y) !== TILE.exit && !covered.has(`${x},${y}`);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (at(x, y) !== TILE.tree) continue;
    const south = y === h - 1, north = y === 0, side = x === 0 || x === w - 1, edge = south || north || side;
    if (edge ? (x + y) % 2 : x % 2 || y % 2) continue;
    // every tile its picture can reach: a way out or a building there and it is a smaller one, or none
    const fits = (rows) => { for (let b = -rows; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!clear(x + a, y + b)) return false; return true; };
    if (!fits(south ? 1 : 2)) continue;
    if (north && !'Tgzq'.includes(at(x, 1))) continue;   // its foot steps into the row below: not onto a path or water
    if (!edge) {
      let ok = true;
      for (let b = -1; b <= 1 && ok; b++) for (let a = -1; a <= 1 && ok; a++) ok = tree(x + a, y + b);
      if (!ok) continue;
    }
    const v = (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997 / 997;
    const size = v < 0.62 && fits(south ? 1 : 3) && (edge || (tree(x, y - 2) && tree(x, y - 3))) ? 'grand' : 'tall';
    out.push({ x, y, size, v, fx: x * T + 8 + (x === 0 ? -ELDER.side : x === w - 1 ? ELDER.side : 0),
      fy: south ? y * T - ELDER.over + ELDER[size].h : y * T + 15 + (north ? ELDER.north : 0) });
  }
  return out;
}
