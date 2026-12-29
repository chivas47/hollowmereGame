// 362: skills and mastery take longer; a farm saved before keeps its levels and its progress to the next (core/migrations.js step 24).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newState, merge } from '../src/core/state.js';
import { LEVEL_XP, levelFor } from '../src/data/skills.js';
import { MASTERY_XP, BOOK_XP } from '../src/data/books.js';
import { FORAGE_PER_DAY } from '../src/data/forage.js';
import { AREAS } from '../src/systems/areas.js';
import { ROCKS } from '../src/data/minerals.js';
import { MAPS } from '../src/data/maps.js';
import { MINE, breakRock } from '../src/systems/mine.js';
import { freshFarm } from './setup.mjs';

const OLD = [50, 130, 250, 420, 650, 950, 1330, 1800, 2380, 3100], OLD_MASTERY = [2070, 5170, 9300, 14500, 20700, 28000];
const level = (curve, xp) => curve.filter((n) => xp >= n).length;
const load = (v, farming, mastery = 0) => { const s = JSON.parse(JSON.stringify(newState())); s.v = v; s.skills.farming = farming; s.partner.skills.farming = farming; s.mastery.xp = mastery; return merge(s); };

test('a farm from before keeps every level, for both farmers, and never moves back', () => {
  let last = -1;
  for (let xp = 0; xp <= 6000; xp += 7) {
    const s = load(23, xp), now = s.skills.farming;
    assert.equal(levelFor(now), level(OLD, xp), `${xp} XP`);
    assert.equal(s.partner.skills.farming, now);
    assert.ok(now >= last); last = now;
  }
  for (const [i, xp] of OLD.entries()) { assert.equal(levelFor(load(23, xp).skills.farming), i + 1); assert.equal(levelFor(load(23, xp - 0.5).skills.farming), i); }
});

test('half way to a level stays half way, and mastery keeps its levels too', () => {
  assert.equal(load(23, (OLD[8] + OLD[9]) / 2).skills.farming, 7500);
  for (let xp = 0; xp <= 40000; xp += 230) assert.equal(level(MASTERY_XP, load(23, 0, xp).mastery.xp), level(OLD_MASTERY, xp), `${xp} mastery XP`);
});

test('a farm of today is left as it is', () => {
  const s = load(24, 3100, 2070);
  assert.equal(s.skills.farming, 3100); assert.equal(s.mastery.xp, 2070);
});

test('each level takes more than the one before; a skill book is no more than a first level or two', () => {
  const steps = LEVEL_XP.map((n, i) => n - (LEVEL_XP[i - 1] || 0));
  for (let i = 1; i < steps.length; i++) assert.ok(steps[i] > steps[i - 1], `level ${i + 1}`);
  assert.ok(levelFor(BOOK_XP) <= 2);
});

test('the maps you can walk to in the first week lay no more finds than a handful each', () => {
  for (const n of [FORAGE_PER_DAY, AREAS.beach.perDay, AREAS.forest.perDay, AREAS.mountain.perDay]) assert.ok(n >= 1 && n <= 4);
});

test('a rock teaches more the better its ore, in the mine and in the quarry', () => {
  const order = ['stone', 'copper', 'iron', 'gold', 'umbrite'], xp = order.map((item) => Object.values(ROCKS).find((r) => r.item === item).xp);
  assert.deepEqual(xp, [1, 5, 12, 18, 50]);
  for (const r of Object.values(ROCKS)) assert.ok(r.xp > 0, `${r.item} teaches nothing`);
  const [tile] = Object.entries(ROCKS).find(([, r]) => r.item === 'iron'), S = freshFarm({ map: 'mine' });
  MAPS.mine.grid[5][5] = tile; MINE.rocks['5,5'] = { hp: 3 };
  assert.ok(breakRock(5, 5)); assert.equal(S.skills.mining, 12);
});
