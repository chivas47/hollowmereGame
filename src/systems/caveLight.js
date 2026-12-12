// Roadmap 164: light from what glows in a cave (data/caveMood.js LIGHTS): lava, crystals, candles, a camp's fire. The
// floor's lights are found once when it is built or a tile changes (systems/lighting.js memoGrid) and handed to the
// lighting engine: each glows over the floor, lifts the ring of dark round it (not a dark floor's: there only you and
// lit braziers do, systems/mine.js) and is stopped by the walls. A cave under the sky (the Peak) glows faintly. Drawn only.
import { addLight } from '../core/registry.js';
import { lightsIn } from '../data/caveMood.js';
import { CAVE_GLOW } from '../data/lighting.js';
import { T } from '../core/constants.js';
import { memoGrid } from './lighting.js';

// The engine's lights for a cave map: each LIGHTS entry's glow reaches r, its lift of the dark half again as far.
const lightsOf = (mapId, map) => memoGrid(mapId, 'cave', (grid) => (grid ? lightsIn(grid, map.theme, T) : []).map((L) => ({
  x: L.x, y: L.y, r: L.r * CAVE_GLOW.reach, cut: L.cut, shape: CAVE_GLOW.shape, flick: L.flick, rate: L.rate, ph: L.ph, beam: L.beam,
  glow: { rgb: L.rgb, a: L.a, r: L.r }, shadows: true, fixed: true,
})));
addLight(({ mapId, map }) => {
  if (map?.base !== 'cave') return null;
  const list = lightsOf(mapId, map);
  return map.sky ? list.map((L) => ({ ...L, glow: { ...L.glow, a: L.glow.a * CAVE_GLOW.sky } })) : list;
});
