// Roadmap 351: the coach's end of the Dunes: lit while it is open, its paths led to its doors, its lane lost under the sand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/systems/layouts.js';
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { MAPS } from '../src/data/maps.js';
import { OASIS, CASINO } from '../src/data/desert.js';
import { TILE } from '../src/data/tiles.js';
import { buried } from '../src/render/paths.js';
import { litBuildings } from '../src/systems/nightlights.js';

test('the Oasis and the casino are lit every night until they close', () => {
  for (const day of [1, 9, 23, 40, 77]) for (const [time, n] of [[20 * 60, 2], [OASIS.close - 1, 2], [CASINO.close + 1, 0]]) {
    freshFarm(); Object.assign(G.S, { day, time, map: 'desert' }); G.P2 = null; emit('map:changed', 'desert');
    assert.equal(litBuildings().length, n, `day ${day}, ${time}`);
  }
});

test('the lane is whole at the coach\'s end and gone before its last tile', () => {
  const { trail, grid } = MAPS.desert, share = (x) => { let n = 0; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) n += buried(trail, x * 16 + i, trail.y * 16 + j); return n / 256; };
  assert.equal(share(trail.from - 1), 0); assert.equal(share(trail.to - 1), 1);
  assert.ok(share(trail.from + 4) > share(trail.from + 2));
  for (let x = trail.from; x < trail.to; x++) assert.equal(grid[trail.y][x], TILE.path, `${x}`);
});
