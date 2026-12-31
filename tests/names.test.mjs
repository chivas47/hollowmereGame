// 361: names as sentences use them, and no two things a player can carry under one name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { an, An } from '../src/core/format.js';
import { ITEMS } from '../src/data/items.js';
import { RECIPES, RECIPE_KINDS, recipeKind } from '../src/data/crafting.js';
import { UPGRADES } from '../src/data/upgrades.js';
import { recipeList } from '../src/systems/crafting.js';
import { freshFarm } from './setup.mjs';

test('a name takes the article it is said with', () => {
  for (const [name, said] of [['Ice pike', 'an Ice pike'], ['carp', 'a carp'], ['artisan', 'an artisan'], ['umbrite bar', 'an umbrite bar'], ['heirloom turnip', 'an heirloom turnip'],
    ['unicorn', 'a unicorn'], ['Work boots', 'a pair of Work boots'], ['Harvest jumper', 'a Harvest jumper']]) assert.equal(an(name), said);
  assert.equal(An('egg'), 'An egg');
});

test('no two items share a name', () => {
  const by = {};
  for (const [k, it] of Object.entries(ITEMS)) (by[it.name.toLowerCase()] ??= []).push(k);
  assert.deepEqual(Object.values(by).filter((l) => l.length > 1), []);
});

test('no upgrade names another game', () => {
  for (const u of Object.values(UPGRADES)) for (const t of u.tiers) assert.doesNotMatch(`${t.label} ${t.desc || ''}`, /stardew/i);
});

test('the Crafting menu: every recipe under one kind, a search by name or material, and what you can make now', () => {
  const S = freshFarm(), all = recipeList(), kinds = Object.keys(RECIPE_KINDS);
  assert.equal(all.length, Object.keys(RECIPES).length);
  assert.deepEqual(kinds.flatMap((kind) => recipeList({ kind })).sort(), [...all].sort());
  for (const kind of kinds) assert.ok(recipeList({ kind }).length, `${kind} is empty`);
  assert.equal(recipeKind('bait'), 'fishing'); assert.equal(recipeKind('bonemeal'), 'field'); assert.equal(recipeKind('emberbomb'), 'other');
  assert.ok(recipeList({ q: ' IRON sprink' }).includes('sprinkler2'));
  assert.ok(recipeList({ q: 'hardwood' }).includes('homecharm'), 'found by what it needs');
  assert.deepEqual(recipeList({ q: 'zzz' }), []);
  Object.assign(S.bag, { wood: 25 });
  const ready = recipeList({ kind: 'ready' });
  assert.ok(ready.includes('sign') && !ready.includes('chest') && !ready.includes('emberbomb'));
});
