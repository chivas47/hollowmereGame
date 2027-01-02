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
import { placeKey } from '../core/tilekey.js';
import { moodOf } from '../data/caveMood.js';
import { TILE } from '../data/tiles.js';
import { ROOM_PICTURES } from '../data/roomPictures.js';
import { seasonIn, weatherAt } from '../data/weather.js';   // 271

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
  if (['rain', 'storm'].includes(weatherAt(mapId, G.S.weather))) return 'wet';
  return soft === 'path' && paved(mapId, x, y) ? 'stone' : soft;   // 205: the town's cobbles
}

export function stepSound(kind) {   // v317: also recorded by tools/render_audio.mjs (assets/audio/footsteps)
  const vary = 0.85 + Math.random() * 0.3;
  for (const [filter, freq, dur, vol, sweep] of STEPS[kind] || STEPS.grass) {
    noise({ filter, freq: freq * vary, dur, vol: vol * (0.8 + Math.random() * 0.4), sweep: sweep ? sweep * vary : null, bus: 'sfx' });
  }
}

// Each farmer's own walk: where they were and how far since their last step. 467: the second farmer's too; and being put
// somewhere else (further than JUMP in one frame) is not walking there.
const JUMP = 2 * T;
const walks = { you: { last: null, walked: 0 }, p2: { last: null, walked: 0 } };
function walk(w, who, moving) {
  if (!who) { w.last = null; w.walked = 0; return; }
  const last = w.last, far = last && last.map === who.map ? Math.hypot(who.x - last.x, who.y - last.y) : Infinity;
  w.last = { map: who.map, x: who.x, y: who.y };
  if (!moving || far > JUMP) { if (!moving) w.walked = 0; return; }
  w.walked += far;
  const every = who.riding ? HOOF_EVERY : STEP_EVERY;
  if (w.walked < every) return;
  w.walked %= every;
  if (settings.steps === false || !settings.sfx) return;
  const kind = who.riding ? 'hoof' : surfaceAt(who.map, Math.floor(who.x / T), Math.floor(who.y / T));
  stats.steps++;
  if (!playFile(STEP_FILES[kind] || STEP_FILES.grass, { bus: 'sfx', vol: 0.8 + Math.random() * 0.4 })) stepSound(kind);   // v317: the file, else generated
}
addUpdater(() => {
  const S = G.S, p = G.P2;
  walk(walks.you, { map: S.map, x: S.x, y: S.y, riding: G.riding }, G.moving);
  walk(walks.p2, p, p?.moving);
});
