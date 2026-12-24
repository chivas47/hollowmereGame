// 134e: the rules of moving in the weather (data/weatherMoves.js): pace, cover under trees, the sweeping hour after
// a storm. Pure, no drawing; systems/npcs.js walks them by these, systems/snowballs.js throws the snowballs.
import { MAPS, SOLID } from '../data/maps.js';
import { PACE, COVER, SWEEP } from '../data/weatherMoves.js';
import { bearing } from '../data/personality.js';
import { rng } from '../render/pixel.js';
import { TILE } from '../data/tiles.js';

// How fast someone walks now, as a multiple of the usual pace.
export function paceOf(id, weather, hour) {
  let k = PACE.weather[weather] || 1;
  if (weather === 'sun' && hour >= PACE.evening.from) k *= PACE.evening.mult;
  return k * bearing(id).pace;
}

// Why a stop might be spent under a tree now: 'rain', 'shade' (a hot summer afternoon) or null.
export function coverReason(weather, season, hour) {
  if (weather === 'rain' || weather === 'storm') return 'rain';
  const s = COVER.shade;
  return weather === 'sun' && season === s.season && hour >= s.hours[0] && hour < s.hours[1] ? 'shade' : null;
}

// Tiles under a tree's canopy on a map: open ground just below a tree, with open ground beside it to walk in from.
const cache = new Map();
export function coverOn(mapId) {
  if (cache.has(mapId)) return cache.get(mapId);
  const g = MAPS[mapId]?.grid || [], open = (x, y) => { const t = g[y]?.[x]; return t !== undefined && !SOLID.has(t); }, out = [];
  for (let y = 1; y < g.length; y++) for (let x = 1; x < (g[y]?.length || 0) - 1; x++) {
    if (g[y - 1][x] === TILE.tree && open(x, y) && (open(x, y + 1) || open(x - 1, y) || open(x + 1, y))) out.push([x, y]);
  }
  cache.set(mapId, out);
  return out;
}
// The nearest free one within reach of a tile (taken: a Set of "x,y").
export function coverNear(mapId, [x, y], taken) {
  let best = null, bd = Infinity;
  for (const c of coverOn(mapId)) {
    const d = Math.abs(c[0] - x) + Math.abs(c[1] - y);
    if (d > 0 && d <= COVER.reach && d < bd && !taken.has(`${c[0]},${c[1]}`)) { best = c; bd = d; }
  }
  return best;
}
// Whether this stop is spent under cover, and for how long (seeded by who, the day and the stop).
export const coverHere = (id, day, stop, reason) => rng(hashOf(`${id}:${day}:${stop}:c`))() < COVER[reason].chance;
export const coverFor = (id, day, stop) => COVER.stay[0] + rng(hashOf(`${id}:${day}:${stop}:cs`))() * (COVER.stay[1] - COVER.stay[0]);

// The morning after a storm: the hour sweeping their step, a block ahead of the day's (null for anyone else).
export function sweepBlock(id, lastWeather) {
  const w = SWEEP.who[id];
  if (lastWeather !== 'storm' || !w) return null;
  return { from: SWEEP.from * 60, to: SWEEP.to * 60, map: w[0], path: [w[1]], stay: true, face: w[2], does: 'broom' };
}

function hashOf(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
