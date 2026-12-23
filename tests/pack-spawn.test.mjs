// 214: a pack of night creatures that came up beside a pond had some of its number over the water's edge, and whoever
// overlaps a solid tile may walk on through it, so they waded about in the pond.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { slimes, spawnAt, spawnSlimes } from '../src/systems/monsters.js';
import { blocked, placePlayer } from '../src/systems/world.js';
import { T } from '../src/core/constants.js';
import { freshFarm } from './setup.mjs';

const FEET = { l: 4, r: 4, t: 3, b: 1 };
const wet = () => slimes.filter((m) => blocked(m.x, m.y, FEET, 'wilds'));
const g = MAPS.wilds.grid, banks = g.flatMap((row, y) => row.flatMap((t, x) => (t === 'g' && y > 0 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b]?.[x + a] === 'O') ? [{ kind: 'bramble', x, y }] : [])));
const stand = () => { freshFarm(); G.paused = false; G.P2 = null; G.S.hp = G.S.maxHp = 1000; placePlayer('wilds', 2, 4, 'right'); };

test('a pack that comes up at the water\'s edge stands on the bank and stays out of the pond', () => {
  assert.ok(banks.length > 5 && SOLID.has('O'), 'the Wilds have a pond');
  stand();
  spawnAt('wilds', banks);
  assert.equal(wet().length, 0, 'none over the water at first');
  for (let i = 0; i < 300; i++) runUpdaters(1 / 30);
  assert.ok(slimes.length > 0);
  assert.equal(wet().length, 0, 'none in it after ten seconds');
});
test('night packs never come up over water, trees or rock', () => {
  stand();
  for (let n = 0; n < 60; n++) { spawnSlimes('wilds', 8, 'bramble'); assert.equal(wet().length, 0); }
  assert.ok(slimes.some((m) => m.x % T !== 8), 'a pack still spreads out');
});
