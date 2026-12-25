// 134j: the village in the weather (data/villageWeather.js): washing out on dry days and in for rain, thicker chimney
// smoke on cold days (drawn in systems/lively.js, from cottages whose owner is home), shutters closed in a storm, puddles on the paths in and after rain, and
// gardens watered on a dry morning. (The Lantern on a wet afternoon is data/schedules.js rainDay.) The rules are pure
// functions for the tests; the drawing uses render/villageWeather.js. Drawn only, never saved.
import { G, mapNow } from '../core/game.js';
import { T } from '../core/constants.js';
import { addLayer, addEntities } from '../core/registry.js';
import { today } from '../core/time.js';
import { MAPS, SOLID } from '../data/maps.js';
import { NIGHT_LIGHTS } from '../data/atmosphere.js';
import { RAIN_WEATHERS } from '../data/schedules.js';
import { WASHING, SMOKE, SHUTTERS, PUDDLES, WATERING } from '../data/villageWeather.js';
import { drawPuddle, drawShutters } from '../render/villageWeather.js';
import { rng } from '../render/pixel.js';
import { TILE } from '../data/tiles.js';
import { seasonIn } from '../data/weather.js';   // 269

const wet = (w) => RAIN_WEATHERS.includes(w);
// Washing is out: a dry day, in the daytime.
export const washingOut = (weather, time) => WASHING.dry.includes(weather) && time >= WASHING.from * 60 && time < WASHING.to * 60;
// A cold hour, for chimneys (systems/lively.js draws the smoke): winter or snow all day, spring and autumn mornings and
// evenings: the fire is banked up, the smoke thicker.
export function cold(season, weather, time) {
  if (season === 'Winter' || weather === 'snow') return true;
  return (season === 'Spring' || season === 'Autumn') && (time < SMOKE.morning * 60 || time >= SMOKE.evening * 60);
}
export const shuttered = (weather) => SHUTTERS.weathers.includes(weather);
// Puddles stand: while it rains, and the morning after until they dry.
export const puddly = (weather, last, time) => wet(weather) || (wet(last) && time < PUDDLES.dry * 60);
// A dry morning for the gardens.
export const dryMorning = (season, weather, last, time) => season !== 'Winter' && weather === 'sun' && !wet(last) && time < WATERING.until * 60;
// What a neighbour does instead on their block now (the watering can), or null.
export const wateringFor = (id, block, { season, weather, last, time }) => (block && WATERING.who[id] === block.map && dryMorning(season, weather, last, time) ? { does: 'watercan' } : null);

// Where puddles lie on a map: path tiles, seeded by the map, away from anything solid below them.
const pools = new Map();
export function puddlesOn(key) {
  if (pools.has(key)) return pools.get(key);
  const map = MAPS[key], out = [];
  if (map && PUDDLES.maps.includes(key)) {
    const R = rng((map.salt || 1) * 31 + 7);
    map.grid.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === TILE.path && !SOLID.has(map.grid[y + 1]?.[x]) && R() < PUDDLES.per / 100) out.push({ x: x * T + 2 + ((R() * 4) | 0), y: y * T + 5 + ((R() * 6) | 0), w: 9 + ((R() * 5) | 0), beat: R() });
    }));
  }
  pools.set(key, out);
  return out;
}

const outdoors = () => !!MAPS[mapNow()] && !MAPS[mapNow()].base;

// Puddles, on the ground under everyone.
addLayer(6, (c) => {
  if (!outdoors() || seasonIn(mapNow(), today().season) === 'Winter' || !puddly(G.S.weather, G.S.lastWeather, G.S.time)) return;
  const t = performance.now() / 1000, raining = wet(G.S.weather);
  for (const p of puddlesOn(mapNow())) drawPuddle(c, p.x, p.y, p.w, raining ? ((t / PUDDLES.rings + p.beat) % 1) : null);
});

// Cottages on this map with whose they are.
const cottages = () => (MAPS[mapNow()]?.objects || []).filter((o) => SHUTTERS.arts.includes(o.art));

// Shutters closed in a storm, sorted with the cottage's front wall so people walk in front of them.
addEntities(() => {
  if (!outdoors() || !shuttered(G.S.weather)) return [];
  return cottages().filter((o) => SHUTTERS.arts.includes(o.art) && NIGHT_LIGHTS.windows[o.art]).map((o) => ({
    y: o.y * T + 30,
    draw: (c) => { for (const [x, y, w, h] of NIGHT_LIGHTS.windows[o.art].glass) drawShutters(c, o.x * T + x, o.y * T + y, w, h); },
  }));
});
