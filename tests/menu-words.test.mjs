// Roadmap 431: menus that agree with each other, in their words and in who and what they count.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOON_SHOP } from '../src/data/challenges.js';
import { ISLAND_SHOP } from '../src/data/nuts.js';
import { REWARDS } from '../src/data/museum.js';
import { CASINO } from '../src/data/desert.js';
import { counted } from '../src/data/items.js';
import { PLACEABLES } from '../src/data/crafting.js';
import { hintsNow } from '../src/systems/hints.js';
import { hasMet } from '../src/systems/npcs.js';
import { G } from '../src/core/game.js';
import { freshFarm } from './setup.mjs';

test('431: a reward of several kit things says so in the plural, as every other amount does', () => {
  const offers = [...MOON_SHOP, ...ISLAND_SHOP, ...REWARDS, ...Object.values(CASINO).filter(Array.isArray).flat()].filter((o) => o?.kit && /^\d/.test(o.label || ''));
  assert.ok(offers.length >= 7, `${offers.length} found`);
  for (const o of offers) { const [[k, n]] = Object.entries(o.kit); assert.ok(PLACEABLES[k]); assert.equal(o.label, counted(k, n, true)); }
});

test('431: the hint for ripe or dry crops says where they are', () => {
  freshFarm(); G.S.weather = 'sun'; G.S.time = 9 * 60; G.S.water = 10;
  G.S.soil = {}; G.S.greenSoil = { '3,3': { w: false, crop: { type: 'turnip', stage: 0, days: 0 } } }; G.S.islandSoil = { '4,4': { w: false, crop: { type: 'turnip', stage: 0, days: 0 } } };
  const dry = hintsNow(9).find((h) => h.id === 'dry');
  assert.match(dry.text, /^Some crops in the greenhouse and on the island are dry\./);
  for (const h of hintsNow(9)) assert.ok(h.text && !/undefined/.test(h.text), h.id);
});

test('431: met means talked to or given something', () => {
  assert.equal(hasMet(undefined), false);
  assert.equal(hasMet({ talked: 0, pts: 0 }), false);
  assert.equal(hasMet({ talked: 3, pts: 0 }), true);
  assert.equal(hasMet({ talked: 0, pts: 20 }), true);
});
