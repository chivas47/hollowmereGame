// Roadmap 164: light from what glows in a cave (data/caveMood.js LIGHTS): lava, crystals, candles, a camp's fire. The
// floor's lights are found once when it is built or a tile changes (core/tilekey.js memoGrid) and handed to the
// lighting engine: each glows over the floor, lifts the ring of dark round it (not a dark floor's: there only you and
// lit braziers do, systems/mine.js) and is stopped by the walls. A cave under the sky (the Peak) glows faintly. Drawn only.
import { addLayer, addLight } from '../core/registry.js';
import { mapNow } from '../core/game.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { LAMP_LIT } from '../data/catacombs.js';
import { inSight } from '../render/views.js';
import { drawTileFlame } from '../render/lights.js';
import { lightsIn } from '../data/caveMood.js';
import { CAVE_GLOW } from '../data/lighting.js';
import { T } from '../core/constants.js';
import { memoGrid } from '../core/tilekey.js';

// 308: what lights a whole field of tiles (lava: LIGHTS `every`) is gathered into beds (data/lighting.js), each drawn as
// one. A floor of the Magma Vents had seventy lights in view, each two large images a frame: the most costly thing in the
// game for a weak graphics chip.
export function inBeds(lights, side = CAVE_GLOW.bed * T) {
  const beds = new Map();
  return lights.map(({ many, ...L }) => {
    if (!many) return L;
    const id = `${Math.floor(L.x / side)},${Math.floor(L.y / side)}`, r = Math.max(L.r, L.glow.r);
    if (!beds.has(id)) beds.set(id, { id, box: [Infinity, Infinity, -Infinity, -Infinity] });
    const bed = beds.get(id), b = bed.box;
    b[0] = Math.min(b[0], L.x - r); b[1] = Math.min(b[1], L.y - r); b[2] = Math.max(b[2], L.x + r); b[3] = Math.max(b[3], L.y + r);
    return { ...L, bed };
  });
}
// The engine's lights for a cave map: each LIGHTS entry's glow reaches r, its lift of the dark half again as far.
const lightsOf = (mapId, map) => memoGrid(mapId, 'cave', (grid) => inBeds((grid ? lightsIn(grid, map.theme, T) : []).map((L) => ({
  x: L.x, y: L.y, r: L.r * CAVE_GLOW.reach, cut: L.cut, shape: CAVE_GLOW.shape, flick: L.flick, rate: L.rate, ph: L.ph, beam: L.beam,
  glow: { rgb: L.rgb, a: L.a, r: L.r }, walls: true, fixed: true, many: L.every > 1,
}))));
addLight(({ mapId, map }) => {
  if (map?.base !== 'cave') return null;
  const list = lightsOf(mapId, map);
  return map.sky ? list.map((L) => ({ ...L, glow: { ...L.glow, a: L.glow.a * CAVE_GLOW.sky } })) : list;
});

// 424: what burns on a tile, its flame moving over the dark. The iron and the logs are the tile's own art.
const BURNS = { [TILE.campfire]: 'campfire', [TILE.brazierLit]: 'brazier', [TILE.sconceLit]: 'sconce', [LAMP_LIT]: 'gravelamp' };
const burning = (mapId) => memoGrid(mapId, 'burning', (g) => (g || []).flatMap((row, y) => [...row].flatMap((t, x) => (BURNS[t] ? [[BURNS[t], x, y]] : []))));
addLayer(985, (c) => {
  if (MAPS[mapNow()]?.base === 'cave') for (const [name, x, y] of burning(mapNow())) if (inSight(x * T, (y - 1) * T, (x + 1) * T, (y + 1) * T)) drawTileFlame(c, name, x, y);
});
