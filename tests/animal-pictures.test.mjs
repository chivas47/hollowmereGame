// Roadmap 125e: every farm animal has a picture. ui/picture.js animalIcon draws coop animals with the coop drawer
// and barn animals with the barn drawer, by their place on the animal sheet; a new animal must keep that order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANIMALS } from '../src/data/sprites.js';
import { COOP, BARN } from '../src/data/upgrades.js';
import { goodsGrid } from '../src/ui/picture.js';

test('every coop animal is in the sheet\'s first four rows, every barn animal after them', () => {
  for (const k of Object.keys(COOP.animals)) { const i = ANIMALS.rows.indexOf(k); assert.ok(i >= 0 && i < 4, k); }
  for (const k of Object.keys(BARN.animals)) assert.ok(ANIMALS.rows.indexOf(k) >= 4, k);
});

test('nothing to show: the line for none, or nothing at all', () => {
  assert.equal(goodsGrid({}, 'Waiting', 'Nothing waiting.'), '<p style="margin-top:12px">Nothing waiting.</p>');
  assert.equal(goodsGrid({ egg: 0 }, 'Enclosed'), '');
});
