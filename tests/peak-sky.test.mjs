// v394 (roadmap 124a): the Smoke Peak is open air: every floor, its camp and the summit are lit by the hour, not by
// the cave's ring; the zones underground stay caves, also right after a visit to the Peak.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { PEAK } from '../src/data/nuts.js';
import { enterMine } from '../src/systems/mine.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

test('the Peak\'s floors, its camp and its summit are under the sky; the Vent, the Cavern and the Hollow are not', () => {
  freshFarm(); G.S.cutscenes.peak = 1; G.S.nuts.peak = true; G.cut = null;
  for (let f = 1; f <= PEAK.floors; f++) { enterMine(f, 'peak', 'plain'); assert.equal(MAPS.mine.sky, true, `Peak floor ${f}`); }
  for (const [f, zone] of [[3, 'vent'], [10, 'vent'], [3, 'cavern'], [1, 'hollow']]) {
    enterMine(7, 'peak', 'plain'); enterMine(f, zone, 'plain');
    assert.equal(MAPS.mine.sky, false, `${zone} floor ${f}, after the Peak`);
  }
});
