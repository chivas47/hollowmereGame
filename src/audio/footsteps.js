// Footsteps (v109): a soft step for every few pixels you walk, sounding like what is underfoot (data/atmosphere.js
// STEPS): grass, dirt path, sand, stone, wooden floors and the pier, snow in winter, wet ground in rain; hooves on
// horseback. v342: in the effects group (the Effects slider); Steps in the menu turns them off.
import { G } from '../core/game.js';
import { T } from '../core/constants.js';
import { addUpdater } from '../core/registry.js';
import { today } from '../core/time.js';
import { MAPS } from '../data/maps.js';
import { PLACEABLES } from '../data/crafting.js';
import { STEPS, STEP_EVERY, HOOF_EVERY } from '../data/atmosphere.js';
import { noise, settings, stats } from './engine.js';
import { FOOTBRIDGE, paved } from '../data/scenery.js';
import { PIER } from '../data/beach.js';
import { onLine } from '../data/train.js';
import { STEP_FILES } from '../data/audio.js';
import { playFile } from './files.js';
import { placeKey } from '../systems/world.js';
import { moodOf } from '../data/caveMood.js';
import { TILE } from '../data/tiles.js';
import { ROOM_PICTURES } from '../data/roomPictures.js';
import { seasonIn } from '../data/weather.js';   // 271

stats.steps = 0;

// What the player is standing on.
export function surfaceAt(mapId, x, y) {
  const map = MAPS[mapId];
  if (!map) return 'grass';
  if (ROOM_PICTURES[mapId]?.steps) return ROOM_PICTURES[mapId].steps;   // 304
  if (map.base === 'house' || map.base === 'greenhouse') return 'wood';
  if (map.base === 'cave') return moodOf(map.theme)?.steps || 'stone';   // roadmap 161: soil in the Rootways, wet stone, snow, sand
  const placed = G.S.placed?.[placeKey(mapId, x, y)]?.kind;   // a path laid on the farm
  if (PLACEABLES[placed]?.kind === 'floor') return placed === 'stonepath' ? 'stone' : 'wood';
  const t = map.grid[y]?.[x];
  if (t === PIER) return 'wood';   // the pier
  if (t === TILE.sand || (map.ground === TILE.sand && t !== TILE.path && t !== TILE.exit)) return 'sand';
  if (t === TILE.stoneFloor || map.ground === TILE.stoneFloor) return 'stone';
  if (t === FOOTBRIDGE) return 'wood';   // 205
  if (onLine(mapId, y)) return 'stone';   // 220: ballast
  const soft = t === TILE.path || t === TILE.exit ? 'path' : 'grass';
  if (seasonIn(mapId, today().season) === 'Winter') return 'snow';
  if (G.S.weather === 'rain' || G.S.weather === 'storm') return 'wet';
  return soft === 'path' && paved(mapId, x, y) ? 'stone' : soft;   // 205: the town's cobbles
}

export function stepSound(kind) {   // v317: also recorded by tools/render_audio.mjs (assets/audio/footsteps)
  const vary = 0.85 + Math.random() * 0.3;
  for (const [filter, freq, dur, vol, sweep] of STEPS[kind] || STEPS.grass) {
    noise({ filter, freq: freq * vary, dur, vol: vol * (0.8 + Math.random() * 0.4), sweep: sweep ? sweep * vary : null, bus: 'sfx' });
  }
}

let last = null, walked = 0;
addUpdater(() => {
  const S = G.S, here = { map: S.map, x: S.x, y: S.y };
  if (!last || last.map !== here.map || !G.moving) { last = here; walked = G.moving ? walked : 0; return; }
  walked += Math.hypot(here.x - last.x, here.y - last.y);
  last = here;
  const every = G.riding ? HOOF_EVERY : STEP_EVERY;
  if (walked < every) return;
  walked -= every;
  if (settings.steps === false || !settings.sfx) return;
  const kind = G.riding ? 'hoof' : surfaceAt(S.map, Math.floor(S.x / T), Math.floor(S.y / T));
  stats.steps++;
  if (!playFile(STEP_FILES[kind] || STEP_FILES.grass, { bus: 'sfx', vol: 0.8 + Math.random() * 0.4 })) stepSound(kind);   // v317: the file, else generated
});
