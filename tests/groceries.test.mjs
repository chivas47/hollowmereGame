// Roadmap 138f: milk at Fenn's, at twice its sell price (Stardew's general store prices cooking staples so), into the
// bag, so the Lamplighter's broth can be made before you own a cow.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { GROCERIES } from '../src/data/town.js';
import { ITEMS } from '../src/data/items.js';
import { buyGrocery, canBuyGrocery } from '../src/systems/economy.js';
import { canCook } from '../src/systems/cooking.js';
import { freshFarm } from './setup.mjs';

beforeEach(() => { freshFarm(); G.S.bag.cowmilk = 0; });

test('milk is on sale at twice what it sells for', () => {
  assert.equal(GROCERIES.cowmilk, ITEMS.cowmilk.sell * 2);
});

test('buying milk takes the gold and puts it in the bag; not without the gold', () => {
  G.S.gold = 600;
  assert.ok(buyGrocery('cowmilk', 2));
  assert.equal(G.S.gold, 100);
  assert.equal(G.S.bag.cowmilk, 2);
  assert.ok(!canBuyGrocery('cowmilk', 1));
  assert.ok(!buyGrocery('cowmilk', 1));
  assert.equal(G.S.bag.cowmilk, 2);
  assert.ok(!buyGrocery('egg', 1), 'only what Fenn\'s stocks');
});

test('with bought milk and a wood ear, the broth can be cooked without a cow', () => {
  G.S.gold = 250; G.S.recipes.push('lampbroth'); G.S.bag.woodear = 1;
  assert.ok(!canCook('lampbroth'));
  buyGrocery('cowmilk', 1);
  assert.ok(canCook('lampbroth'));
});
