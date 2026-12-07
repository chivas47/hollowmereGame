// Roadmap 137e: animals stay in on wet days and all winter, as in Stardew, and are petted on their building's floor;
// on fine days they are back in the yard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters, runInteractions } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { COOP, BARN } from '../src/data/upgrades.js';
import { VENUES, venueMap } from '../src/data/venues.js';
import { indoorsToday, penOf } from '../src/systems/livestock.js';
import { flock } from '../src/systems/coop.js';
import { herd } from '../src/systems/barn.js';
import { tileOf } from '../src/systems/world.js';
import '../src/systems/venues.js';
import { freshFarm } from './setup.mjs';

const WINTER = 3 * 28 + 5;
const farmWith = (day, weather) => {
  const S = freshFarm({ day, weather, built: { ...freshFarm().built, coop: true, barn: true } });
  for (let i = 0; i < 6; i++) S.chickens.push({ kind: 'chicken', name: `Hen${i}`, pet: 0, love: 0, days: 10 });
  for (let i = 0; i < 4; i++) S.animals.push({ kind: 'cow', name: `Cow${i}`, pet: 0, love: 0, days: 10 });
  flock.length = 0; herd.length = 0; runUpdaters(0);
  return S;
};
const petAll = (group, list, map) => { for (const a of group) { const t = tileOf(a.x, a.y); runInteractions({ tx: t.tx, ty: t.ty, tile: MAPS[map].grid[t.ty][t.tx], mapId: map, item: 'hoe' }); } return list.filter((a) => a.pet === G.S.day).length; };

test('in on wet days and in winter, out on fine days', () => {
  farmWith(5, 'sunny'); assert.equal(indoorsToday(), false);
  assert.equal(penOf('coop').map, 'farm');
  farmWith(5, 'rain'); assert.ok(indoorsToday());
  assert.equal(penOf('coop').map, venueMap('coop'));
  farmWith(WINTER, 'sunny'); assert.ok(indoorsToday(), 'winter');
});

test('indoors they stand on open floor, never on the tile inside the door', () => {
  for (const home of ['coop', 'barn']) {
    const plan = VENUES[home].plan, dy = plan.findIndex((r) => r.includes('E')), dx = plan[dy].indexOf('E');
    for (const [x, y] of penOf(home).tiles) { assert.equal(plan[y][x], '.', home); assert.ok(!(x === dx && y === dy - 1), home); }
  }
});

test('every animal can be petted where it is, indoors and out, even two to a tile', () => {
  for (const [day, weather] of [[5, 'sunny'], [5, 'rain'], [WINTER, 'snow']]) {
    const S = farmWith(day, weather);
    const cm = penOf('coop').map, bm = penOf('barn').map;
    for (const a of flock.slice(1)) Object.assign(a, { x: flock[0].x, y: flock[0].y });   // all on one tile
    assert.equal(petAll(flock, S.chickens, cm), S.chickens.length, `${weather} coop`);
    assert.equal(petAll(herd, S.animals, bm), S.animals.length, `${weather} barn`);
  }
});

test('on a fine day they come back out to the yard', () => {
  farmWith(5, 'rain');
  G.S.weather = 'sunny'; runUpdaters(0);
  const y = COOP.yard;
  for (const a of flock) { const t = tileOf(a.x, a.y); assert.ok(t.tx >= y.x0 && t.tx <= y.x1 && t.ty >= y.y0 && t.ty <= y.y1); }
  assert.ok(BARN.yard);
});

test('Use pets an animal standing beside a piece, not the piece', async () => {
  const { useTarget } = await import('../src/systems/reach.js');
  const { placePlayer } = await import('../src/systems/world.js');
  const S = farmWith(5, 'rain');
  Object.assign(flock[0], { x: 9 * 16 + 8, y: 5 * 16 + 12 });   // under the nest boxes
  placePlayer(venueMap('coop'), 9, 6, 'up'); S.slot = 0;
  const t = useTarget();
  assert.deepEqual([t.tx, t.ty], [9, 5]);
});

test('the pet keeps to the porch on a wet day and runs to greet you once each morning', async () => {
  const { pos, greeting } = await import('../src/systems/pets.js');
  const { PET } = await import('../src/data/pets.js');
  const { emit } = await import('../src/core/events.js');
  const S = freshFarm({ day: 5, weather: 'rain', map: 'farm', time: 6 * 60 + 10 });
  S.pet = { kind: 'dog', look: 0, name: 'Rex', friend: 0, patDay: 0, bowlDay: 0, hat: null, hats: [] };
  emit('game:loaded'); emit('day:start', {});
  const [x0, y0, x1, y1] = PET.porch;
  assert.ok(pos.tx >= x0 * 16 && pos.tx <= x1 * 16 + 16 && pos.ty >= y0 * 16 && pos.ty <= y1 * 16 + 16, 'on the porch');
  Object.assign(S, { x: 12 * 16 + 8, y: 8 * 16 + 12 });
  assert.ok(greeting());
  for (let i = 0; i < 200 && greeting(); i++) runUpdaters(0.05);
  assert.ok(!greeting(), 'greeted');
  assert.ok(Math.hypot(S.x - pos.x, S.y - pos.y) <= PET.greet.near + 1, 'came up to you');
  S.time = PET.greet.until; S.day++;
  assert.ok(!greeting(), 'not after the morning');
});
