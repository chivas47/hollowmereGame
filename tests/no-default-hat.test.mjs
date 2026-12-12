// A new farmer starts bare-headed (players did not know the hat came off); the straw hat waits in the wardrobe.
// Old saves keep the hat they wore.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newState, merge } from '../src/core/state.js';
import { playerPal, DEFAULT_PROFILE } from '../src/data/profile.js';
import { lookOf } from '../src/data/people.js';
import { outfitPal } from '../src/systems/clothing.js';

test('the new game screen and a new farmer show no hat, but own the straw hat', () => {
  assert.equal(lookOf(playerPal(DEFAULT_PROFILE)).hat, null, 'the creation preview is bare-headed');
  const S = newState();
  assert.equal(S.outfit.hat, null);
  assert.ok(S.wardrobe.straw, 'the straw hat is in the wardrobe');
  assert.equal(lookOf(outfitPal(DEFAULT_PROFILE, S.outfit)).hat, null);
  assert.equal(lookOf(outfitPal(DEFAULT_PROFILE, { ...S.outfit, hat: 'straw' })).hat, 'straw', 'put on, it shows');
});

test('old saves keep their hat', () => {
  assert.equal(merge({ outfit: { shirt: null, pants: null, hat: 'straw', shoes: null } }).outfit.hat, 'straw', 'wearing it');
  assert.equal(merge({ outfit: { shirt: null, pants: null, hat: null, shoes: null } }).outfit.hat, null, 'took it off');
  assert.equal(merge({}).outfit.hat, 'straw', 'a save from before clothing always wore it');
});
