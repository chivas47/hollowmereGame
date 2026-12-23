// 208: the touch screen's Whistle button shows only when a whistle would bring the horse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { freshFarm } from './setup.mjs';
import { canWhistle, whistle } from '../src/systems/stable.js';

test('a whistle is offered outdoors with the horse away, and not once it has come', () => {
  const S = freshFarm({ map: 'farm', x: 400, y: 400 }); G.riding = false;
  assert.equal(canWhistle(), false, 'no horse yet');
  S.horse = { name: 'Clover', map: 'farm', x: 100, y: 100, dir: 'right' };
  assert.equal(canWhistle(), true, 'far off on the same map');
  S.horse.map = 'village'; assert.equal(canWhistle(), true, 'on another map');
  G.riding = true; assert.equal(canWhistle(), false, 'riding it'); G.riding = false;
  S.map = 'house'; assert.equal(canWhistle(), false, 'indoors'); S.map = 'farm';
  assert.equal(whistle(), true);
  assert.equal(S.horse.map, 'farm'); assert.equal(canWhistle(), false, 'beside you now');
});
