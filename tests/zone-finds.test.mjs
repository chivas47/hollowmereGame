// v394: floor finds belong to the Hollow alone. The Ember Vent once held the Hollow's floor 5 knife in its camp, and
// taking it spent the Hollow's (G.S.finds holds floor numbers, not zones).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { FLOOR_FINDS } from '../src/data/weapons.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const finds = () => Object.values(MINE.chests).filter((c) => c.find);

test('the climbs and the Cavern hold none of the Hollow\'s floor finds', () => {
  freshFarm(); G.S.cutscenes.peak = 1; G.S.nuts.peak = true; G.cut = null;
  for (const zone of ['vent', 'peak', 'cavern']) for (const f of [5, 10]) {
    enterMine(f, zone, 'plain');
    assert.deepEqual(finds(), [], `${zone} floor ${f}`);
  }
  assert.ok(!G.S.finds.includes(5));
});

test('the Hollow still holds its find on floor 5', () => {
  freshFarm(); G.cut = null; enterMine(5, 'hollow', 'plain');
  assert.equal(finds()[0]?.find, FLOOR_FINDS[5]);
});
