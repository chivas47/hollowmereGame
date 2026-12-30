// Roadmap 137h: the arcade cabinets play with a controller. The pad's buttons become the cabinet's keys.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { padKeys, newCrows, stepCrows, newRunner, stepRunner } from '../src/systems/arcade.js';
import { CABINET } from '../src/data/theatre.js';

test('the stick moves, A throws and jumps, up jumps', () => {
  assert.deepEqual(padKeys({}), { left: false, right: false, fire: false, jump: false });
  assert.deepEqual(padKeys({ left: true, use: true }), { left: true, right: false, fire: true, jump: true });
  assert.equal(padKeys({ up: true }).jump, true);
  assert.equal(padKeys({ up: true }).fire, false);
});

test('pad keys drive both games', () => {
  const c = newCrows(() => 0.5), x = c.x;
  stepCrows(c, 0.1, padKeys({ right: true, use: true }));
  assert.ok(c.x > x, 'moved right');
  assert.equal(c.seeds.length, 1, 'threw a seed');
  const r = newRunner(() => 0.99);
  stepRunner(r, 0.016, padKeys({ use: true }));
  assert.ok(r.y < CABINET.ground, 'jumped');
});
