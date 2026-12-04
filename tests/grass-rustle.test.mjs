// Farm grass stays walkable (animals graze it), and walking into a tuft rustles it: the blades lean away from your
// step, spring back a little past upright and settle (data/atmosphere.js RUSTLE), with a soft brush sound.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { on } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { RUSTLE } from '../src/data/atmosphere.js';
import { stepInto, rustleOf } from '../src/systems/clearing.js';
import { blocked } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const sounds = [];
on('sfx', (id) => sounds.push(id));
const at = (x, y) => [x * T + 8, y * T + 12];

test('grass is walkable and rustles once as you walk into it, then settles', () => {
  const S = freshFarm({ map: 'farm' });
  S.debris = { '10,10': { kind: 'grass' }, '12,10': { kind: 'weeds' } };
  assert.ok(!blocked(...at(10, 10), undefined, 'farm'), 'you walk through grass');
  sounds.length = 0;
  stepInto('you', ...at(9, 10), 'right');
  assert.ok(stepInto('you', ...at(10, 10), 'right'), 'stepping in rustles it');
  assert.deepEqual(sounds, ['brush']);
  const start = rustleOf('10,10');
  assert.equal(start.dir, 1, 'pushed the way you walk');
  assert.ok(start.lean > 0.9, 'at full push');
  assert.ok(!stepInto('you', ...at(10, 10), 'right'), 'standing in it does not rustle it again');
  assert.equal(sounds.length, 1);
  // it springs back past upright, then is still
  S.x = 0; S.y = 0; S.map = 'house';   // off the farm, so the updater only runs the clock
  let past = false;
  for (let t = 0; t < RUSTLE.time; t += 0.02) { runUpdaters(0.02); const r = rustleOf('10,10'); if (r && r.lean < 0) past = true; }
  assert.ok(past, 'springs back a little past upright');
  assert.equal(rustleOf('10,10'), null, 'and settles');
});

test('walking left pushes the blades left; weeds and bare ground do not rustle', () => {
  const S = freshFarm({ map: 'farm' });
  S.debris = { '10,10': { kind: 'grass' }, '12,10': { kind: 'weeds' } };
  stepInto('you', ...at(11, 10), 'left');
  stepInto('you', ...at(10, 10), 'left');
  assert.equal(rustleOf('10,10').dir, -1);
  assert.ok(!stepInto('you', ...at(12, 10), 'right'), 'weeds are solid debris, not grass');
  assert.ok(!stepInto('you', ...at(13, 10), 'right'), 'bare ground');
});
