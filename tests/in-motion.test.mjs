// 239: what moves on the maps (water, falling leaves, smoke, surf, wind, cave light, great trees): it is drawn where and
// when it should be, and nowhere else, and never writes to the save.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawn, atSecond } from './paper.mjs';
import { freshFarm, luck } from './setup.mjs';
import '../src/systems/layouts.js';   // first, as main.js has it
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { runUpdaters, collectEntities, collectLights } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { SEASONAL_MAX, WATER } from '../src/data/atmosphere.js';
import { CAVE_GLOW } from '../src/data/lighting.js';
import { PLACEABLES } from '../src/data/crafting.js';
import '../src/systems/sites.js';
import '../src/systems/water.js';
import '../src/systems/falling.js';
import '../src/systems/lively.js';
import '../src/systems/caveLight.js';
import '../src/systems/mine.js';
import { lean } from '../src/systems/wind.js';
import { shiftOf } from '../src/render/sway.js';
import { buildingBase } from '../src/render/buildings.js';
import { swingAt } from '../src/systems/effects.js';
import { eldersOf } from '../src/render/elders.js';
import '../src/systems/elders.js';
import { stillCasters } from '../src/systems/castshadows.js';

const at = (map, fields = {}) => { const S = freshFarm({ day: 3, time: 600, ...fields }); G.paused = false; G.P2 = null; G.cut = null; emit('game:loaded'); S.weather = fields.weather || 'sun'; S.map = map; emit('world:changed'); return S; };
const SUMMER = 30, AUTUMN = 60, WINTER = 90;
const layer = (z, secs = 5) => atSecond(secs, () => drawn(z, z));

test('water ripples on its own tiles only, glints by day in the sun, is still when frozen, and rings in the rain', () => {
  at('forest');
  const wet = (f) => MAPS.forest.grid[Math.floor(f[1] / 16)]?.[Math.floor(f[0] / 16)] === TILE.water, ink = layer(6);
  assert.ok(ink.length > 0 && ink.filter((f) => f[4] !== '#ffffff').every(wet), 'nothing ripples on land');
  const glints = (S) => Array.from({ length: 12 }, (_, i) => layer(6, i * 0.7)).flat().filter((f) => f[4] === '#ffffff').length;
  const S = at('mere'); assert.ok(glints(S) > 0); S.time = WATER.glintTo; assert.equal(glints(S), 0, 'no sun in the evening');
  at('wilds', { day: WINTER }); assert.equal(layer(6).length, 0, 'the pond is ice');
  at('mere', { weather: 'rain' }); const dry = layer(6).length; luck(0.5, () => { for (let i = 0; i < 200; i++) runUpdaters(0.05); });
  const rings = layer(6).length - dry; assert.ok(rings > 0 && rings <= WATER.rings.max * 4, `${rings}`);
});

test('petals, leaves and snow fall under the sky, never past their number, and not indoors', () => {
  const fall = (map, day) => { at('house'); runUpdaters(0.05); at(map, { day }); for (let i = 0; i < 1500; i++) runUpdaters(0.05); return drawn(14, 14).length + drawn(65, 65).length; };
  assert.ok(fall('forest', 3) > 0, 'petals'); assert.ok(fall('forest', AUTUMN) > 0, 'leaves'); assert.ok(fall('forest', AUTUMN) <= SEASONAL_MAX * 3);
  assert.equal(fall('house', AUTUMN), 0);
});

test('the wind: none indoors, stronger in a storm, the same all day', () => {
  const most = (weather, map = 'farm') => { at(map, { weather }); return Math.max(...Array.from({ length: 80 }, (_, i) => atSecond(i * 0.5, () => lean(40)))); };
  assert.equal(most('storm', 'house'), 0); assert.ok(most('storm') > most('sun') && most('sun') > 0);
  assert.equal(atSecond(9, () => lean(40)), atSecond(9, () => lean(40))); assert.deepEqual([shiftOf(9, 2), shiftOf(-9, 2), shiftOf(0, 2)], [2, -1, 0]);
});

test('smoke rises from the farmhouse in the cold and the morning, not on a warm afternoon', () => {
  assert.ok(MAPS.farm.objects.some((o) => o.art === 'house'));
  at('farm', { day: SUMMER, time: 7 * 60 }); assert.ok(layer(62).length > 0);
  at('farm', { day: SUMMER, time: 14 * 60 }); assert.equal(layer(62).length, 0);
  at('farm', { day: WINTER, time: 14 * 60 }); assert.ok(layer(62).length > 0);
});

test('the fountain runs but in winter; sprinklers spray on a dry early morning only', () => {
  // 271: over the fountain, which is drawn among the people: a layer would be hidden under it
  const o = MAPS.village.objects.find((q) => q.art === 'fountain'), base = buildingBase(o, MAPS.village.grid), over = () => collectEntities().filter((e) => e.y > base && e.y < base + 0.5).length;
  at('village'); assert.equal(over(), 1); at('village', { day: WINTER }); assert.equal(over(), 0);
  const spray = (o) => { const S = at('farm', o); S.placed['12,12'] = { kind: Object.keys(PLACEABLES).find((k) => PLACEABLES[k].kind === 'sprinkler'), item: null, nights: 0 }; return layer(21).length; };
  assert.ok(spray({ time: 6 * 60 + 10 }) > 0); assert.equal(spray({ time: 9 * 60 }), 0); assert.equal(spray({ time: 6 * 60 + 10, weather: 'rain' }), 0);
});

test('surf runs along a farm\'s sand, not round a pool, and stops in winter', () => {
  const surf = (o) => { at('farm', { layout: 'beach', ...o }); return layer(7).length; };
  assert.ok(surf({}) > 0); assert.equal(surf({ day: WINTER }), 0); assert.equal(surf({ layout: 'open' }), 0, 'no water, no surf');
  at('desert'); assert.ok(MAPS.desert.ponds); assert.equal(layer(7).length, 0);
});

test('cave light: lava glows on a cave map, and nothing does on the farm', () => {
  at('mine'); const map = MAPS.mine, was = map.grid; map.grid = Array.from({ length: 9 }, () => Array(9).fill(TILE.caveFloor)); map.grid[4][4] = TILE.lava; emit('world:changed');
  const lights = (m) => collectLights({ mapId: G.S.map, map: m, minute: 600, viewer: G.S }).flat().filter((l) => l?.walls && l.glow);
  assert.ok(lights(map).length >= 1); const [l] = lights(map); assert.ok(Math.hypot(l.x - 72, l.y - 72) < 16 && l.r > 0);
  const sky = lights({ ...map, sky: true })[0]; assert.ok(Math.abs(sky.glow.a - l.glow.a * CAVE_GLOW.sky) < 1e-9, 'fainter under the sky'); map.grid = was;
  at('farm'); assert.equal(lights(MAPS.farm).length, 0);
});

test('great trees stand on tree tiles, the same ones each time', () => {
  at('forest'); const { list, on: tiles, key } = eldersOf('forest'); assert.ok(list.length > 0);
  for (const e of list) assert.equal(MAPS.forest.grid[e.y][e.x], TILE.tree); assert.equal(tiles.size, list.length); emit('world:changed'); assert.equal(eldersOf('forest').key, key);
});

test('every great tree throws its shadow, laid in the map picture', () => {
  at('forest'); const feet = new Set(stillCasters('forest').map((s) => `${s.x},${s.y}`)), { list } = eldersOf('forest');
  assert.ok(list.length > 0 && list.every((e) => feet.has(`${e.fx},${e.fy - 1}`)));
});

test('a swing shows for a moment, sounds once, and lands what it was for', () => {
  at('farm'); let done = 0, heard = []; on('sfx', (k) => heard.push(k)); swingAt(5, 5, 'hoe', () => { done++; });
  assert.ok(G.swing); assert.deepEqual(heard, ['hoe']); assert.equal(done, 0, 'not before it lands');
  for (let i = 0; i < 40; i++) runUpdaters(0.05); assert.equal(G.swing, null); assert.equal(done, 1);
});

test('none of it touches the save', () => {
  const S = at('farm', { day: AUTUMN, weather: 'rain' }); const was = JSON.stringify(S);
  for (const z of [6, 7, 11, 14, 21, 24, 62, 65]) layer(z); assert.equal(JSON.stringify(S), was);
});
