// Roadmap 302: every item its own picture. items.png holds a frame for each name in ITEMS_SHEET.order; no two alike.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS_SHEET, SHEET_FILES, GOODS_SHEET, FORAGE_SHEET, CROPS_SHEET } from '../src/data/sprites.js';
import { ITEMS } from '../src/data/items.js';
import { PLACEABLES } from '../src/data/crafting.js';
import { PLACED_SHEET } from '../src/data/sprites.js';
import { FISH } from '../src/data/fish.js';
import { FRUIT } from '../src/data/trees.js';
import { ITEM_KIND, ICON_COLOURS, MADE_FROM, madeFrom } from '../src/data/bag.js';
import { png } from './png.mjs';

const { sheet, size, per, order } = ITEMS_SHEET;

test('302: items.png is as big as its order, and every name in it is an item or a kit thing, once', () => {
  const img = png(`assets/sprites/${sheet}.png`);
  assert.deepEqual([img.w, img.h], [size * per, size * Math.ceil(order.length / per)]);
  assert.equal(new Set(order).size, order.length);
  assert.deepEqual(order.filter((k) => !ITEMS[k] && !PLACEABLES[k.replace(/^kit_/, '')]), []);
  assert.ok(SHEET_FILES.includes(sheet), 'loaded with the rest');
});

test('302: every fish and every orchard fruit has its picture (a new one goes at the end of the order)', () => {
  assert.deepEqual([...Object.keys(FISH), ...Object.keys(FRUIT)].filter((k) => !order.includes(k)), []);
});

// 430: the tonics, the boosters and the mulches all showed the brine crock.
test('430: everything the kit holds has a picture: on placed.png, drawn by its kind, or here', () => {
  const drawn = new Set(['tree', 'fence', 'gate', 'floor', 'sprout', 'grass', 'tap', 'furniture']);   // render/icons.js drawIcon
  const bare = Object.entries(PLACEABLES).filter(([k, d]) => !drawn.has(d.kind) && !d.boss && !PLACED_SHEET.order.includes(k) && !order.includes(`kit_${k}`)).map(([k]) => k);
  assert.deepEqual(bare, []);
});

// 302b: the kinds in data/bag.js whose items all have a picture, here or on another sheet.
test('302: every animal good, material, mineral, museum piece, odd find and bait has its picture', () => {
  const kinds = new Set(['animal', 'material', 'mineral', 'other']);
  const want = Object.keys(ITEMS).filter((k) => kinds.has(ITEM_KIND[k] || 'other') || ITEMS[k].artifact || k === 'bait' || k === 'wildbait');
  assert.ok(want.length > 60);
  assert.deepEqual(want.filter((k) => !order.includes(k)), []);
});

// 302c: goods made from one thing among many are drawn from goods.png and their ingredient; the rest have a frame.
test('302: every artisan good has a picture, and an ingredient with a colour to fill it', () => {
  const goods = Object.keys(ITEMS).filter((k) => ITEM_KIND[k] === 'artisan');
  assert.deepEqual(goods.filter((k) => !madeFrom(k) && !order.includes(k)), []);
  const base = [...new Set(goods.map(madeFrom).filter(Boolean))];
  assert.deepEqual(base.filter((k) => !ITEMS[k].color && !ICON_COLOURS[k]), []);
  const drawn = new Set([...order, ...FORAGE_SHEET.order, ...CROPS_SHEET.order]);
  assert.deepEqual(base.filter((k) => !drawn.has(k)), [], 'the ingredient has a picture of its own to put in');
});

test('302: goods.png has a row for each thing goods come in', () => {
  const img = png(`assets/sprites/${GOODS_SHEET.sheet}.png`);
  assert.deepEqual([img.w, img.h], [GOODS_SHEET.size * 3, GOODS_SHEET.size * GOODS_SHEET.order.length]);
  assert.deepEqual([...MADE_FROM.map((p) => p.slice(0, -1)), 'packet'].filter((k) => !GOODS_SHEET.order.includes(k) || !GOODS_SHEET.holds[k]), []);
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
