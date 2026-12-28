// Roadmap 349: Garrow lives over the boathouse, so it is lit, and its chimney smokes, only while he is in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/systems/layouts.js';
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { buildingBase, marksOf } from '../src/render/buildings.js';
import { homeNow } from '../src/systems/npcs.js';
import { litBuildings, ownerOf } from '../src/systems/nightlights.js';

const house = MAPS.mere.objects.find((o) => o.art === 'boathouse');
const at = (time) => { freshFarm(); Object.assign(G.S, { day: 2, time, map: 'mere', weather: 'sun' }); G.P2 = null; emit('game:loaded'); emit('map:changed', 'mere'); G.paused = false; runUpdaters(0.01); };

test('the boathouse is Garrow\'s, with windows and a chimney', () => {
  assert.equal(ownerOf('mere', house), 'garrow');
  assert.ok(marksOf(house).glass.length >= 3); assert.ok(marksOf(house).smoke);
  assert.equal(buildingBase(house, MAPS.mere.grid), 19 * 16);
});

test('its windows are dark while he is at the Lantern, and lit once he is home', () => {
  at(19 * 60 + 30); assert.equal(homeNow('garrow'), false); assert.ok(!litBuildings().includes(house));
  at(21 * 60 + 45); assert.equal(homeNow('garrow'), true); assert.ok(litBuildings().includes(house));
  G.S.time = 24 * 60 + 30; assert.ok(!litBuildings().includes(house), 'asleep');
});

test('no other shopkeeper\'s building takes an owner it did not have', () => {
  for (const m of ['town', 'village', 'wilds']) for (const o of MAPS[m].objects) if (o.art !== 'cottage') assert.equal(ownerOf(m, o), null, `${m} ${o.art} ${o.kind || ''}`);
});
