// Found by the play bot on #743: the shed's way out is worked out from where the shed stands, and one not yet built stands nowhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/systems/layouts.js';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { newState } from '../src/core/state.js';
import { MAPS } from '../src/data/maps.js';
import { SITES } from '../src/systems/sites.js';

const load = (at) => { G.S = newState(); if (at) { G.S.built.shed = true; G.S.sites.shed = at; } emit('game:loaded'); return MAPS.shed.exits['11,12']; };
test('the shed\'s door leads onto the farm, built or not', () => {
  const onFarm = (e, what) => assert.ok(MAPS.farm.grid[e.y]?.[e.x] !== undefined, `${what}: ${e.x},${e.y}`);
  onFarm(load(), 'not built');
  const e = load({ x: 20, y: 10 }); assert.deepEqual([e.x, e.y], [21, 10 + SITES.shed.def.footprint.h], 'built: in front of its door');
  onFarm(load(), 'a farm without one, after a farm with one');
});
