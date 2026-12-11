// Roadmap 164: light from what glows in a cave (data/caveMood.js LIGHTS, drawn by render/caveLight.js). The floor's
// lights are found once when it is built or a tile changes (a rock broken, lava cooled), then drawn each frame: their
// glow over the floor here, and their hole in the ring of dark in systems/mine.js (liftDark). Drawn only.
import { G } from '../core/game.js';
import { addLayer } from '../core/registry.js';
import { on } from '../core/events.js';
import { T } from '../core/constants.js';
import { MAPS } from '../data/maps.js';
import { lightsIn } from '../data/caveMood.js';
import { visible } from '../render/views.js';
import { drawGlows, cutDark } from '../render/caveLight.js';

let found = null, foundFor = null;   // the lights of the map foundFor (its grid), until something changes
const drop = () => { found = null; };
on('map:changed', drop); on('world:changed', drop); on('tiles:changed', drop);
export function lightsHere() {
  const m = MAPS[G.S?.map];
  if (m?.base !== 'cave' || !m.grid) return [];
  if (!found || foundFor !== m.grid) { found = lightsIn(m.grid, m.theme, T); foundFor = m.grid; }
  return found;
}
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
// The ring of dark on x (a canvas over view v), with each light's hole lifted (systems/mine.js).
export function liftDark(x, v) { cutDark(x, lightsHere(), v, now()); }
// Over the ring of dark (95) and under the motes that shine (96): a cave under the sky (the Peak) glows faintly.
addLayer(95.5, (c) => {
  const m = MAPS[G.S?.map];
  if (m?.base !== 'cave') return;
  drawGlows(c, lightsHere(), visible(), now(), m.sky ? 0.35 : 1);
});
