// Roadmap 302: every item its own picture. items.png holds a frame for each name in ITEMS_SHEET.order; no two alike.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS_SHEET, SHEET_FILES } from '../src/data/sprites.js';
import { ITEMS } from '../src/data/items.js';
import { FISH } from '../src/data/fish.js';
import { FRUIT } from '../src/data/trees.js';
import { ITEM_KIND } from '../src/data/bag.js';
import { png } from './png.mjs';

const { sheet, size, per, order } = ITEMS_SHEET;

test('302: items.png is as big as its order, and every name in it is an item, once', () => {
  const img = png(`assets/sprites/${sheet}.png`);
  assert.deepEqual([img.w, img.h], [size * per, size * Math.ceil(order.length / per)]);
  assert.equal(new Set(order).size, order.length);
  assert.deepEqual(order.filter((k) => !ITEMS[k]), []);
  assert.ok(SHEET_FILES.includes(sheet), 'loaded with the rest');
});

test('302: every fish and every orchard fruit has its picture (a new one goes at the end of the order)', () => {
  assert.deepEqual([...Object.keys(FISH), ...Object.keys(FRUIT)].filter((k) => !order.includes(k)), []);
});

// 302b: the kinds in data/bag.js whose items all have a picture, here or on another sheet.
test('302: every animal good, material, mineral, museum piece, odd find and bait has its picture', () => {
  const kinds = new Set(['animal', 'material', 'mineral', 'other']);
  const want = Object.keys(ITEMS).filter((k) => kinds.has(ITEM_KIND[k] || 'other') || ITEMS[k].artifact || k === 'bait' || k === 'wildbait');
  assert.ok(want.length > 60);
  assert.deepEqual(want.filter((k) => !order.includes(k)), []);
});

test('302: every picture is drawn, and no two have the same shape', () => {
  const img = png(`assets/sprites/${sheet}.png`), seen = new Map();
  order.forEach((k, n) => {
    let shape = '';
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) shape += img.px[((Math.floor(n / per) * size + y) * img.w + (n % per) * size + x) * 4 + 3] ? '#' : '.';
    assert.ok(shape.split('#').length > 40, `${k} is drawn`);
    assert.ok(!seen.has(shape), `${k} has the outline of ${seen.get(shape)}`); seen.set(shape, k);
  });
});
