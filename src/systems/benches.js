// 353: the village's and the town's benches stand among everyone (render/benches.js): you walk behind one's back, and
// whoever sits on it (systems/seats.js, systems/npcs.js) is drawn over it. Their shadows are their tiles' (data/casters.js).
// Drawn only, nothing saved.
import { mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addEntities } from '../core/registry.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { seasonIn } from '../data/weather.js';
import { benchRuns, drawBench, RISE } from '../render/benches.js';
import { visible } from '../render/views.js';
import { memoGrid } from './lighting.js';

export const benchesStanding = (mapId) => memoGrid(mapId, 'benches', () => (MAPS[mapId]?.grid && !MAPS[mapId].base ? benchRuns(MAPS[mapId].grid) : []));
addEntities(() => {
  const id = mapNow(), v = visible(), snow = seasonIn(id, today().season) === 'Winter';
  return benchesStanding(id).filter(({ x, y, n }) => (x + n) * T > v.x && x * T < v.x + v.w && (y + n) * T > v.y && y * T - RISE < v.y + v.h)
    .map(({ x, y, n, dir }) => ({ y: y * T + 10, draw: (c) => drawBench(c, x * T, y * T, n, dir, snow) }));   // over whoever stands behind it, under whoever sits on it
});
