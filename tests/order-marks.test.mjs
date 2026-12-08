// Roadmap 145: special orders that leave a mark. The first time an order is done it leaves its lasting reward (a dish on
// the Lantern's menu, a recipe, a keepsake), never twice; the menu grows with it; old saves load with no marks; five
// orders done is a milestone the valley remembers (143).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { newState, merge } from '../src/core/state.js';
import { ORDERS, MARK_DECOR, markLabel } from '../src/data/orders.js';
import { PLACEABLES } from '../src/data/crafting.js';
import { DISHES } from '../src/data/cooking.js';
import { TAVERN } from '../src/data/town.js';
import { leaveMark, handIn, orderDishes } from '../src/systems/orders.js';
import { tavernMenu, buyDish, dishPrice } from '../src/systems/town.js';
import { newlyMet } from '../src/systems/valley.js';
import { freshFarm } from './setup.mjs';

const finish = (S, key) => {   // takes the order and hands in all it needs
  const o = ORDERS[key];
  S.orders.active = { key, due: S.day + 7, given: o.n - 1 };
  S.bag[o.item] = 1;
  return handIn(o.item);
};

test('every order leaves something real behind', () => {
  for (const [k, o] of Object.entries(ORDERS)) {
    assert.ok(o.mark, k);
    const m = o.mark, kinds = ['menu', 'recipe', 'kit'].filter((x) => m[x]);
    assert.equal(kinds.length, 1, k);
    if (m.menu || m.recipe) assert.ok(DISHES[m.menu || m.recipe], k);
    if (m.kit) { assert.ok(MARK_DECOR[m.kit], k); assert.equal(PLACEABLES[m.kit]?.kind, 'decor', k); }
    assert.ok(m.said && !/—/.test(m.said), k);
    assert.ok(markLabel(m) && !markLabel(m).includes('undefined'), k);
  }
});

test('the first completion leaves the mark, a repeat only pays', () => {
  const S = freshFarm(); S.day = 60;
  const gold = S.gold;
  assert.equal(finish(S, 'honey'), 1);
  assert.equal(S.gold, gold + ORDERS.honey.gold);
  assert.equal(S.kit.skep, 1); assert.deepEqual(S.orders.marks, ['honey']);
  finish(S, 'honey');
  assert.equal(S.kit.skep, 1, 'once'); assert.equal(S.orders.done, 2);
});

test('a recipe order teaches the recipe', () => {
  const S = freshFarm();
  assert.ok(!S.recipes.includes('medley'));
  leaveMark(S, 'garden');
  assert.ok(S.recipes.includes('medley'));
});

test('a menu order puts its dish on the Lantern for good', () => {
  const S = freshFarm();
  assert.deepEqual(tavernMenu(), TAVERN.menu);
  leaveMark(S, 'omelets');
  assert.deepEqual(orderDishes(S), ['omelet']);
  assert.ok(tavernMenu().includes('omelet'));
  S.gold = 10000;
  assert.ok(buyDish('omelet')); assert.equal(S.gold, 10000 - dishPrice('omelet'));
});

test('old saves load with no marks, and the marks survive a save', () => {
  const old = newState(); delete old.orders.marks; old.orders.done = 3;
  assert.deepEqual(merge(old).orders.marks, []);
  const S = freshFarm(); S.orders.marks = ['hull', 'omelets'];
  assert.deepEqual(merge(JSON.parse(JSON.stringify(S))).orders.marks, ['hull', 'omelets']);
});

test('five orders done is remembered by the valley', () => {
  const S = freshFarm(); S.orders.done = 4;
  assert.ok(!newlyMet(S).includes('errands'));
  S.orders.done = 5;
  assert.ok(newlyMet(S).includes('errands'));
  G.S = freshFarm();
});
