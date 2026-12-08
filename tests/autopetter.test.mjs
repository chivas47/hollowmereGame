// Roadmap 149: the auto-petter (Stardew 1.6's Auto-Petter, 50,000g). Bought at the Ranch Supply for a building that
// stands; every morning it pets each animal inside that is not yet petted, so it produces, with half a pet's
// friendship; a pet by hand the same day still gives the rest. Old saves load without one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { newState, merge } from '../src/core/state.js';
import { AUTOPETTER } from '../src/data/upgrades.js';
import { buyAutoPetter, hasAutoPetter, autoPet, handPetted, pet, petGain, night } from '../src/systems/livestock.js';
import { freshFarm } from './setup.mjs';

const hen = (love = 500) => ({ kind: 'chicken', name: 'Pepper', love, days: 0 });

test('an auto-petter is bought once, for a building that stands, at Stardew\'s 50,000g', () => {
  const S = freshFarm({ gold: 120000 });
  assert.equal(AUTOPETTER.cost, 50000);
  assert.equal(buyAutoPetter('coop'), false, 'no coop yet');
  S.built.coop = true;
  assert.equal(buyAutoPetter('coop'), true);
  assert.equal(S.gold, 70000); assert.ok(hasAutoPetter('coop')); assert.ok(!hasAutoPetter('barn'));
  assert.equal(buyAutoPetter('coop'), false, 'once');
  S.gold = 49999; S.built.barn = true;
  assert.equal(buyAutoPetter('barn'), false, 'not without the gold');
});

test('each morning it pets every animal inside, with half a pet\'s friendship; a hand pet gives the rest', () => {
  const S = freshFarm({ day: 30 }); S.built.coop = true; S.ranch.autopetCoop = true;
  const a = hen(), b = hen(), byHand = hen();
  S.chickens.push(a, b);
  const full = Math.round(petGain(byHand));
  pet(byHand);
  assert.equal(autoPet('coop'), 2);
  assert.equal(a.pet, S.day, 'counts as petted');
  assert.equal(a.love, 500 + Math.round(full * AUTOPETTER.share));
  assert.equal(handPetted(a), false, 'you may still pet it');
  pet(a);
  assert.equal(a.love, byHand.love, 'machine and hand together: one full pet');
  assert.equal(handPetted(a), true);
  assert.equal(autoPet('coop'), 0, 'nothing left to pet');
  G.S = freshFarm();
});

test('the morning pet makes the product, as a hand pet does', () => {
  const S = freshFarm({ day: 30, feed: 10 }); S.built.coop = true; S.ranch.autopetCoop = true;
  S.chickens.push(hen(800));
  const before = { ...S.coopGoods };
  night('coop');
  assert.deepEqual(S.coopGoods, before, 'unpetted: nothing');
  S.day++; S.chickens[0].days = 0; autoPet('coop');
  night('coop');
  assert.ok(Object.values(S.coopGoods).some((n) => n > 0), 'auto-petted: an egg');
  G.S = freshFarm();
});

test('without an auto-petter nothing is petted, and an old save loads without one', () => {
  const S = freshFarm({ day: 30 }); S.built.coop = true; S.chickens.push(hen());
  const old = { ...newState(), ranch: { pail: true, shears: false } };
  const back = merge(old);
  assert.equal(back.ranch.autopetCoop, false); assert.equal(back.ranch.autopetBarn, false); assert.equal(back.ranch.pail, true);
  G.S = S;
  assert.ok(!hasAutoPetter('coop'));
  G.S = freshFarm();
});
