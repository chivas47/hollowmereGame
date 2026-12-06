// 134j: the village in the weather. Washing in for rain, smoke from cottages on cold days, shutters in a storm,
// puddles in and after rain, gardens watered on a dry morning, and the Lantern full on a wet afternoon.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, SOLID } from '../src/data/maps.js';
import { NPCS } from '../src/data/npcs.js';
import { venueMap } from '../src/data/venues.js';
import { scheduleFor, rainDay } from '../src/data/schedules.js';
import { WET_AFTERNOON, WATERING, PUDDLES } from '../src/data/villageWeather.js';
import { washingOut, cold, shuttered, puddly, dryMorning, wateringFor, puddlesOn } from '../src/systems/villageWeather.js';
import { ownerOf } from '../src/systems/nightlights.js';
import { HELD_DOING_KINDS } from '../src/render/doings.js';

const H = 60;

test('washing: out on a dry day, in for rain, storms, snow and the night', () => {
  assert.ok(washingOut('sun', 12 * H));
  for (const w of ['rain', 'storm', 'snow']) assert.ok(!washingOut(w, 12 * H), w);
  assert.ok(!washingOut('sun', 7 * H) && !washingOut('sun', 20 * H));
});

test('chimneys smoke on cold days: winter and snow all day, spring and autumn mornings and evenings, never a summer noon', () => {
  assert.ok(cold('Winter', 'sun', 13 * H) && cold('Summer', 'snow', 13 * H));
  assert.ok(cold('Autumn', 'sun', 7 * H) && cold('Spring', 'rain', 19 * H));
  assert.ok(!cold('Autumn', 'sun', 13 * H) && !cold('Summer', 'sun', 7 * H));
  const owned = MAPS.village.objects.filter((o) => o.art === 'cottage' && ownerOf('village', o));
  assert.ok(owned.length >= 6, 'the village cottages have owners to be home');
});

test('shutters only in a storm; puddles while it rains and the morning after', () => {
  assert.ok(shuttered('storm') && !shuttered('rain'));
  assert.ok(puddly('rain', 'sun', 15 * H));
  assert.ok(puddly('sun', 'storm', 9 * H) && !puddly('sun', 'storm', 13 * H), 'dry by noon');
  assert.ok(!puddly('sun', 'sun', 9 * H));
});

test('puddles lie on paths, the same every time', () => {
  for (const key of PUDDLES.maps) {
    const list = puddlesOn(key);
    assert.deepEqual(list, puddlesOn(key));
    for (const p of list) assert.equal(MAPS[key].grid[Math.floor(p.y / 16)][Math.floor(p.x / 16)], 'P', `${key} ${p.x},${p.y}`);
  }
  assert.ok(puddlesOn('village').length >= 3);
});

test('gardens watered on a dry morning: Nell and Hester, sun after a dry day, not in winter, not after rain', () => {
  const nell = scheduleFor(NPCS.find((d) => d.id === 'nell'), 1).find((b) => b.map === 'village' && b.from < 10 * H);
  const ctx = { season: 'Spring', weather: 'sun', last: 'sun', time: 8 * H };
  assert.equal(wateringFor('nell', nell, ctx)?.does, 'watercan');
  assert.equal(wateringFor('nell', nell, { ...ctx, last: 'rain' }), null, 'the soil is wet already');
  assert.equal(wateringFor('nell', nell, { ...ctx, time: 11 * H }), null, 'only in the morning');
  assert.equal(wateringFor('nell', nell, { ...ctx, season: 'Winter' }), null);
  assert.equal(wateringFor('wren', nell, ctx), null);
  assert.ok(dryMorning('Summer', 'sun', 'sun', 7 * H));
  assert.ok(HELD_DOING_KINDS.includes('watercan'));
  for (const id of Object.keys(WATERING.who)) assert.ok(NPCS.some((d) => d.id === id), id);
});

test('a wet afternoon fills the Lantern: on open floor, one each, when nothing else fills the hours', () => {
  const L = venueMap('tavern'), spots = Object.values(WET_AFTERNOON.who).map(String);
  assert.equal(new Set(spots).size, spots.length, 'one spot each');
  for (const [id, [x, y]] of Object.entries(WET_AFTERNOON.who)) {
    assert.ok(!SOLID.has(MAPS[L].grid[y][x]), `${id}'s spot`);
    const def = NPCS.find((d) => d.id === id);
    for (let day = 1; day <= 7; day++) {
      const wet = rainDay(id, scheduleFor(def, day));
      for (let i = 1; i < wet.length; i++) assert.ok(wet[i].from >= wet[i - 1].to, `${id} day ${day}: blocks overlap`);
    }
  }
  const comes = NPCS.filter((d) => rainDay(d.id, scheduleFor(d, 2)).some((b) => b.map === L && b.from === WET_AFTERNOON.from * H)).map((d) => d.id);
  assert.ok(comes.length >= 3, `at the Lantern on a wet Tuesday afternoon: ${comes}`);
});
