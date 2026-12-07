// Roadmap 137c: the Lantern Float's reward. Setting your lantern gives everyone on the beach a little friendship
// (not someone ill at home), once a year; the first year Bram gives you a paper lantern to keep, which glows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { dateParts } from '../src/core/time.js';
import { setLantern, floatedThisYear } from '../src/systems/traditions.js';
import { illNow } from '../src/systems/npcs.js';
import { FLOAT } from '../src/data/traditions.js';
import { PLACEABLES } from '../src/data/crafting.js';
import { freshFarm } from './setup.mjs';

const floatDay = (year = 1) => { for (let day = 1; day <= 112 * year; day++) { const t = dateParts(day); if (t.year === year && t.season === FLOAT.season && t.d === FLOAT.day) return day; } };
const atFloat = (year = 1) => freshFarm({ day: floatDay(year), map: FLOAT.map, time: FLOAT.hours.from + 10 });

test('everyone at the float gains a little friendship when your lantern goes in, once a year', () => {
  const S = atFloat(), ill = illNow();
  const before = Object.fromEntries(Object.keys(FLOAT.spots).map((id) => [id, S.npcs[id]?.pts || 0]));
  assert.ok(setLantern());
  assert.ok(floatedThisYear());
  for (const id of Object.keys(FLOAT.spots)) {
    if (!S.npcs[id]) continue;
    assert.equal(S.npcs[id].pts, before[id] + (id === ill ? 0 : FLOAT.pts), id);
  }
  assert.equal(setLantern(), false, 'once a year');
});

test('the first float gives Bram\'s paper lantern, later years do not', () => {
  let S = atFloat(1);
  assert.equal(setLantern(), 'first');
  assert.equal(S.kit[FLOAT.keepsake], 1);
  const floated = [...S.traditions.floated];
  S = atFloat(2); S.traditions.floated = floated;
  assert.equal(setLantern(), true);
  assert.ok(!S.kit[FLOAT.keepsake], 'no second lantern');
});

test('outside the float\'s hours nothing happens', () => {
  const S = atFloat(); S.time = FLOAT.hours.from - 30;
  assert.equal(setLantern(), false);
  assert.ok(!S.kit[FLOAT.keepsake]);
  G.S.day = floatDay() - 1; G.S.time = FLOAT.hours.from + 10;
  assert.equal(setLantern(), false, 'only on the night');
});

test('the paper lantern is a decoration that glows, like the frost lantern', () => {
  assert.equal(PLACEABLES[FLOAT.keepsake].kind, 'decor');
  assert.ok(PLACEABLES[FLOAT.keepsake].glow && PLACEABLES.lantern.glow);
});
