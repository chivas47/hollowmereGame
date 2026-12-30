// 353, 354: the outdoor benches and the neighbours' garden beds stand among everyone (render/street.js): you walk behind a
// bench's back, and whoever sits on it (systems/seats.js, systems/npcs.js) is drawn over it; a bed is planted for the season.
// The benches' shadows are their tiles' (data/casters.js). Drawn only, nothing saved.
import { mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addEntities } from '../core/registry.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { ROSE_BEDS } from '../data/scenery.js';
import { seasonIn } from '../data/weather.js';
import { benchRuns, drawBench, RISE, bedsOf, drawBed, TALL } from '../render/street.js';
import { visible } from '../render/views.js';
import { memoGrid } from '../core/tilekey.js';

const outside = (mapId) => MAPS[mapId]?.grid && !MAPS[mapId].base;
export const benchesStanding = (mapId) => memoGrid(mapId, 'benches', () => (outside(mapId) ? benchRuns(MAPS[mapId].grid) : []));
const kindOf = (mapId, b) => (ROSE_BEDS[mapId]?.some(([x, y]) => x === b.x && y === b.y) ? 'roses' : 'kitchen');
export const bedsOn = (mapId) => memoGrid(mapId, 'beds', () => (outside(mapId) ? bedsOf(MAPS[mapId].grid).map((b) => ({ ...b, kind: kindOf(mapId, b) })) : []));

addEntities(() => {
  const id = mapNow(), v = visible(), season = seasonIn(id, today().season);
  const seen = ({ x, y, w = 1, h = 1 }, up) => (x + w) * T > v.x && x * T < v.x + v.w && (y + h) * T > v.y && y * T - up < v.y + v.h;
  return [
    ...benchesStanding(id).filter((b) => seen({ ...b, w: b.n, h: b.n }, RISE)).map(({ x, y, n, dir }) => ({ y: y * T + 10, draw: (c) => drawBench(c, x * T, y * T, n, dir, season === 'Winter') })),   // over whoever stands behind it, under whoever sits on it
    ...bedsOn(id).filter((b) => seen(b, TALL)).map((b) => ({ y: b.y * T + 2, draw: (c) => drawBed(c, b, b.kind, season) })),   // under whoever works beside it
  ];
});
