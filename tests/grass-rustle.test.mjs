// Grass you walk through rustles: the blades lean away from your step, spring back a little past upright and settle
// (data/atmosphere.js RUSTLE), with a soft brush sound. The farm's grass (it stays walkable, animals graze it) and the
// tufts on open ground off the farm (the Wilds and every other outdoor map, not in winter).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { on } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { RUSTLE } from '../src/data/atmosphere.js';
import { MAPS } from '../src/data/maps.js';
import { today } from '../src/core/time.js';
import { stepInto, rustleOf } from '../src/systems/rustle.js';
import '../src/systems/clearing.js';
import { tuftsOn } from '../src/systems/sway.js';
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
  stepInto('you', 'farm', ...at(9, 10), 'right');
  assert.ok(stepInto('you', 'farm', ...at(10, 10), 'right'), 'stepping in rustles it');
  assert.deepEqual(sounds, ['brush']);
  const start = rustleOf('farm', 10, 10);
  assert.equal(start.dir, 1, 'pushed the way you walk');
  assert.ok(start.lean > 0.9, 'at full push');
  assert.ok(!stepInto('you', 'farm', ...at(10, 10), 'right'), 'standing in it does not rustle it again');
  assert.equal(sounds.length, 1);
  // it springs back past upright, then is still
  S.x = 0; S.y = 0; S.map = 'house';   // off the farm, so the updater only runs the clock
  let past = false;
  for (let t = 0; t < RUSTLE.time; t += 0.02) { runUpdaters(0.02); const r = rustleOf('farm', 10, 10); if (r && r.lean < 0) past = true; }
  assert.ok(past, 'springs back a little past upright');
  assert.equal(rustleOf('farm', 10, 10), null, 'and settles');
});

test('walking left pushes the blades left; weeds and bare ground do not rustle', () => {
  const S = freshFarm({ map: 'farm' });
  S.debris = { '10,10': { kind: 'grass' }, '12,10': { kind: 'weeds' } };
  stepInto('you', 'farm', ...at(11, 10), 'left');
  stepInto('you', 'farm', ...at(10, 10), 'left');
  assert.equal(rustleOf('farm', 10, 10).dir, -1);
  assert.ok(!stepInto('you', 'farm', ...at(12, 10), 'right'), 'weeds are solid debris, not grass');
  assert.ok(!stepInto('you', 'farm', ...at(13, 10), 'right'), 'bare ground');
});

test('the tufts in the Wilds rustle as you walk into them, but not in winter, and bare grass does not', () => {
  const S = freshFarm({ map: 'wilds' });
  const { list, at: tuftAt } = tuftsOn('wilds');
  assert.ok(list.length > 0, 'the Wilds grow tufts');
  const { x, y } = list[0];
  sounds.length = 0;
  stepInto('you', 'wilds', ...at(x - 1, y), 'right');
  assert.ok(stepInto('you', 'wilds', ...at(x, y), 'right'), 'stepping into a tuft rustles it');
  assert.equal(rustleOf('wilds', x, y).dir, 1);
  assert.deepEqual(sounds, ['brush']);
  // a grass tile with no tuft on it
  const g = MAPS.wilds.grid, bare = g.flatMap((row, ty) => row.map((t, tx) => [tx, ty, t])).find(([tx, ty, t]) => t === 'g' && !tuftAt.has(`${tx},${ty}`));
  assert.ok(!stepInto('you', 'wilds', ...at(bare[0], bare[1]), 'right'), 'bare grass does not rustle');
  // winter: the tufts are under snow
  S.day = 3 * 28 + 1;
  stepInto('you', 'wilds', ...at(x - 1, y), 'right');
  assert.equal(today().season, 'Winter');
  assert.ok(!stepInto('you', 'wilds', ...at(x, y), 'right'), 'no tufts in winter');
});

test('tufts grow off the farm only, so the farm rustles its own grass and nothing else', () => {
  assert.equal(tuftsOn('farm').list.length, 0);
  for (const id of ['village', 'town', 'forest', 'mountain']) assert.ok(tuftsOn(id).list.length > 0, id);
});
