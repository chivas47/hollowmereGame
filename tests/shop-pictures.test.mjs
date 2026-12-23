// 216: what the ranch counter sells has a picture of its own, and the clothes other counters sell are real pieces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLYPHS } from '../src/render/glyphs.js';
import { BARN } from '../src/data/upgrades.js';
import { CLOTHES } from '../src/data/clothing.js';
import { CASINO } from '../src/data/desert.js';
import { ISLAND_SHOP } from '../src/data/nuts.js';
import { MOON_SHOP } from '../src/data/challenges.js';
import { FESTIVALS } from '../src/data/festivals.js';
import { VENUES } from '../src/data/venues.js';

test('every ranch tool and feed has its own picture', () => {
  const keys = ['feed', 'hay', 'petter', ...Object.keys(BARN.tools)];
  for (const k of keys) assert.ok(GLYPHS[k], `${k} has a picture (ui/market.js and ui/barn.js ask for it by this name)`);
  assert.equal(new Set(keys.map((k) => GLYPHS[k].join())).size, keys.length, 'no two alike');
});

test('clothes at the casino, island, moonstone and festival counters are pieces the picture can be drawn from', () => {
  const offers = [...CASINO.shop, ...ISLAND_SHOP, ...MOON_SHOP, ...Object.values(FESTIVALS).flatMap((f) => f.stall || [])].filter((o) => o.hat || o.wear);
  assert.ok(offers.length >= 7);
  for (const o of offers) assert.ok(CLOTHES[o.hat || o.wear], o.key);
});

test('the Gilded Dune\'s ferns stand beside its rug, not on it', () => {
  const { plan, rugs: [[x, y, w, h]] } = VENUES.casino, at = [];
  plan.forEach((row, j) => [...row].forEach((c, i) => { if (c === 'h' || c === 'H') at.push([i, j]); }));
  assert.equal(at.length, 2);
  for (const [i, j] of at) assert.ok(i < x || i >= x + w || j < y || j >= y + h, `${i},${j}`);
});
