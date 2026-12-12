// The light of the hour over every map it reaches (data/atmosphere.js LIGHT, systems/lighting.js lightAt): the open
// air, the greenhouse under its glass, and a cave floor under the sky (the Peak). After NIGHT_FROM it opens around the
// farmer a view follows. Through the lighting engine (core/registry.js addDark, addLight). Drawn only.
import { T } from '../core/constants.js';
import { addDark, addLight } from '../core/registry.js';
import { NIGHT_FROM } from '../data/atmosphere.js';
import { SKY } from '../data/lighting.js';
import { lightAt } from './lighting.js';

// Roofed maps keep their own dark: rooms (systems/indoors.js) and caves (systems/mine.js, catacombs.js).
export const daylit = (m) => !!m && (!!m.sky || (m.base !== 'cave' && m.base !== 'house'));

addDark(({ map, minute }) => {
  if (!daylit(map)) return null;
  const { rgb, alpha } = lightAt(minute);
  return [{ rgb, alpha }];
});
addLight(({ map, minute, viewer }) => {
  if (!daylit(map) || lightAt(minute).time < NIGHT_FROM) return null;
  return [{ x: viewer.x, y: viewer.y, ...SKY.around(T), casts: false }];   // roadmap 179: the night opening round you is no lamp
});
