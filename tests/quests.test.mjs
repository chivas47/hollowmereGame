// The village board (systems/quests.js) only asks for what this farm can get.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { pool } from '../src/systems/quests.js';

beforeEach(() => { G.S = newState(); });

test('no one asks for a fish of the island before the boat is mended, or of the Dunes before the coach runs', () => {
  assert.ok(pool().length > 5, 'there is plenty to ask for');
  assert.ok(!pool().includes('firefin'), 'the island is out of reach');
  assert.ok(!pool().includes('dunedarter'), 'the Dunes are out of reach');
  G.S.boatFixed = true;
  assert.ok(pool().includes('firefin'), 'the boat goes to the island');
  assert.ok(!pool().includes('dunedarter'), 'but not to the Dunes');
  G.S.restore.done = true;
  assert.ok(pool().includes('dunedarter'), 'the coach goes to the Dunes');
});

test('nor for a fish of the grove, the sewer or the deep mine before the way there is open', () => {
  const S = G.S, asks = (k) => pool().includes(k);
  for (const k of ['glideskip', 'gutterpike', 'blindfin']) assert.ok(!asks(k), `${k} is out of reach`);
  S.gates.log = true; assert.ok(asks('glideskip'));
  S.gates.key = true; assert.ok(asks('gutterpike'));
  S.mineDeepest = 21; assert.ok(asks('blindfin'));
});
