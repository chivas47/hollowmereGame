// 197: items come into the bag one way, keep their own quality, and can all be described.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';
import { merge } from '../src/core/state.js';
import { ITEMS } from '../src/data/items.js';
import { CROPS } from '../src/data/crops.js';
import { RECIPES } from '../src/data/crafting.js';
import { ICON_COLOURS } from '../src/data/bag.js';
import { SNACKS } from '../src/data/theatre.js';
import { FISH } from '../src/data/fish.js';
import { FISH_TREASURE } from '../src/data/angling.js';
import { addItem, counts, valueOf } from '../src/systems/quality.js';
import { owns, wearRing } from '../src/systems/gear.js';
import { describe } from '../src/systems/bag.js';
import { finishReel } from '../src/systems/fishing.js';

test('plain items do not inherit the quality of ones that left the bag', () => {
  freshFarm();
  addItem('turnip', 5, 3);
  G.S.bag.turnip -= 5;   // handed in: a quest takes them without asking
  addItem('turnip', 5);
  assert.deepEqual(counts('turnip'), [5, 0, 0, 0]);
  assert.equal(valueOf('turnip'), 5 * ITEMS.turnip.sell);
});

test('what stays in the bag keeps its quality when more is added', () => {
  freshFarm();
  addItem('turnip', 5, 3);
  G.S.bag.turnip -= 2;
  addItem('turnip', 2);
  assert.deepEqual(counts('turnip'), [2, 0, 0, 3]);
});

// persona.js gives a background's gift to a farm that is not in play yet; quality.js is addItem itself; debug.js is the debug panel.
test('every system gives items through addItem', () => {
  const dir = new URL('../src/systems/', import.meta.url), loose = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js') && !['persona.js', 'quality.js', 'debug.js'].includes(n))) {
    readFileSync(new URL(f, dir), 'utf8').split('\n').forEach((line, i) => {
      if (/\bbag(\[[^=;]+?\]|\.\w+) ?(\+\+|\+=|= \([^=]*\|\| 0\) \+)/.test(line)) loose.push(`${f}:${i + 1} ${line.trim().slice(0, 90)}`);
    });
  }
  assert.deepEqual(loose, [], 'use addItem (systems/quality.js): it keeps quality right and sends rings to the gear bag');
});

test('a tide ring from a fishing chest can be worn', () => {
  freshFarm();
  const total = FISH_TREASURE.reduce((a, [, c]) => a + c, 0);
  let before = 0;
  for (const [k, c] of FISH_TREASURE) { if (k === 'tidering') break; before += c; }
  const random = Math.random;
  let first = true;
  Math.random = () => { if (!first) return 0.5; first = false; return (before + 0.001) / total; };
  try {
    G.fishing = { phase: 'reel', fish: Object.keys(FISH).find((k) => !FISH[k].legendary), treasure: { got: true } };
    finishReel(true, true);
  } finally { Math.random = random; G.fishing = null; }
  assert.ok(owns('tidering'));
  assert.ok(!G.S.bag.tidering);
  assert.ok(wearRing('tidering'));
});

test('rings left loose in an older save become gear pieces', () => {
  const s = merge({ v: 20, day: 40, gold: 5, bag: { umbriteband: 2, tidering: 1, turnip: 3 }, gear: { items: { tidering: { base: 'tidering', rarity: 'common', level: 1, affixes: [] } }, worn: { ring1: 'tidering' } } });
  const kinds = Object.values(s.gear.items).map((p) => p.base);
  assert.equal(kinds.filter((k) => k === 'umbriteband').length, 2);
  assert.equal(kinds.filter((k) => k === 'tidering').length, 2);
  assert.equal(s.gear.worn.ring1, 'tidering');
  assert.equal(s.bag.umbriteband + s.bag.tidering, 0);
  assert.equal(s.bag.turnip, 3);
  assert.equal(Object.keys(merge(JSON.parse(JSON.stringify(s))).gear.items).length, Object.keys(s.gear.items).length, 'once only');
});

test('every item, seed and kit piece can be described in the bag', () => {
  freshFarm();
  for (const id of [...Object.keys(ITEMS), ...Object.keys(CROPS).map((k) => `seed:${k}`), ...Object.keys(RECIPES).map((k) => `kit:${k}`)]) {
    const text = describe(id);
    assert.ok(!/undefined|NaN|\[object/.test(text ?? ''), `${id}: ${text}`);
  }
  assert.match(describe('honey_bluebell'), /Honey from a bee box near a ripe bluebell/);
});

test('every snack at the picture house has a colour for its picture', () => {
  for (const k of Object.keys(SNACKS)) assert.ok(ICON_COLOURS[k], k);
});
