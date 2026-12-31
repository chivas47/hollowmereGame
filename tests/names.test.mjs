// Roadmap 420: an amount of a thing reads right, whatever the thing: "3 cucumbers", "2 eggs", "12 copper ore".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { freshFarm } from './setup.mjs';
import { ITEMS } from '../src/data/items.js';
import { PRODUCE } from '../src/data/crops.js';
import { FORAGE } from '../src/data/forage.js';
import { FISH } from '../src/data/fish.js';
import { QUEST_NOTES } from '../src/data/quests.js';
import { amount, amounts, counted, plural } from '../src/data/names.js';

const SAME_HEADS = 'bass blowfish broccoli buckwheat carp catfish celeriac char choi chub coral corn crayfish dace flatfish garlic grayling holly inkfish kale koi milk mint moss ore perch pike rudd salmon shad sorrel stone sturgeon thyme trout wheat whitefish'.split(' ');

test('one of a thing keeps its name, more of it take the plural', () => {
  freshFarm();
  for (const [k, one, more] of [['cucumber', '1 cucumber', '3 cucumbers'], ['egg', '1 egg', '3 eggs'], ['tomato', '1 cherry tomato', '3 cherry tomatoes'],
    ['strawberry', '1 strawberry', '3 strawberries'], ['radish', '1 radish', '3 radishes'], ['holly', '1 winter holly', '3 winter holly'], ['trout', '1 brook trout', '3 brook trout'],
    ['octopus', '1 rock octopus', '3 rock octopuses'], ['stone', '1 stone', '3 stone'], ['copper', '1 copper ore', '3 copper ore'], ['copperbar', '1 copper bar', '3 copper bars'],
    ['boneshard', '1 bone shard', '3 bone shards'], ['cowmilk', '1 milk', '3 milk'], ['corn', '1 sweet corn', '3 sweet corn']]) {
    assert.equal(amount(k, 1), one); assert.equal(amount(k, 3), more);
  }
  assert.equal(counted('cucumber', 1200), '1,200 Cucumbers');
  assert.equal(amounts({ egg: 2, stone: 5 }), '2 eggs, 5 stone');
  assert.equal(counted('tonic', 2, true), '2 Growth tonics'); assert.equal(counted('tonic', 2), '2 Energy tonics');
  assert.equal(plural('Pressed flowers'), 'Pressed flowers'); assert.equal(plural('Garden medley'), 'Garden medleys');
});

test('everything a neighbour can ask for has its plural, and each note takes it', () => {
  // SAME_HEADS: the last words that stay as they are in any number ("3 kale"). A new one of those goes there and in SAME.
  const same = [...Object.keys(PRODUCE), ...Object.keys(FORAGE), ...Object.keys(FISH), 'egg', 'stone', 'copper', 'iron', 'cowmilk', 'goatmilk'].filter((k) => amount(k, 2).slice(2) === ITEMS[k].name.toLowerCase());
  const heads = new Set(same.map((k) => ITEMS[k].name.toLowerCase().split(' ').pop()));
  assert.deepEqual([...heads].sort(), SAME_HEADS);
  for (const [who, note] of Object.entries(QUEST_NOTES)) assert.ok(note.includes('{n} {item}'), who);
});

test('no screen or notice writes an amount beside a bare name', () => {
  for (const dir of ['ui', 'systems']) for (const f of readdirSync(`src/${dir}`).filter((x) => x.endsWith('.js'))) {
    const at = readFileSync(`src/${dir}/${f}`, 'utf8').match(/\$\{[\w.]*\bn\} \$\{\(?(ITEMS|PLACEABLES|FISH|CROPS)\b[^}]*\.name[^}]*\}(?! seed)/);
    assert.equal(at, null, `${dir}/${f}: ${at?.[0]} (use counted or amount, data/names.js)`);
  }
});
