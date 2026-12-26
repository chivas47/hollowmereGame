// Roadmap 317: a farm layout's quarry has the quarry's floor and rocks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS, stonePatches } from '../src/data/quarryFloor.js';
import { LAYOUTS, farmPlan } from '../src/data/layouts.js';
import { MAPS, farmGrid } from '../src/data/maps.js';
import { OPEN_ROCKS } from '../src/data/caveMood.js';
import { TILE } from '../src/data/tiles.js';
import { groundAt } from '../src/render/ground.js';
import { quarryRock } from '../src/systems/clearing.js';

const land = (id, big) => { const p = farmPlan(id, big), g = farmGrid(p.size.w, p.size.h); p.apply(g); return g; };

test('every patch of quarry on every layout is found whole and fits on the painted floor', () => {
  const F = FLOORS.quarry; let seen = 0;
  assert.ok(OPEN_ROCKS[F.rocks]);
  for (const id of Object.keys(LAYOUTS)) for (const big of [false, true]) {
    const g = land(id, big), { list, at } = stonePatches(g);
    g.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.stoneFloor) assert.ok(at.has(`${x},${y}`), `${id} ${x},${y}`); }));
    for (const p of list) {   // half a tile more all round: the pieces of its edge
      seen++;
      assert.ok(p.from[0] >= 0.5 && p.from[1] >= 0.5 && (p.from[0] + p.w + 0.5) * 16 <= F.w && (p.from[1] + p.h + 0.5) * 16 <= F.h, `${id} at ${p.x},${p.y}: ${p.w} x ${p.h}`);
    }
  }
  assert.ok(seen >= 6);
  assert.equal(stonePatches(land('open', true)).list.length, 0);
});

test('a rock on the quarry, its corners too, stands on stone and is one of its rocks; a stone in the field is not', () => {
  const grid = land('quarry', true), patches = stonePatches(grid), was = MAPS.farm.patches;
  for (const [x, y] of [[43, 9], [42, 8], [57, 20]]) { grid[y][x] = TILE.placed; assert.equal(groundAt({ grid, patches }, x, y, 'farm'), 'quarry', `${x},${y}`); }
  grid[24][30] = TILE.placed; assert.equal(groundAt({ grid, patches }, 30, 24, 'farm'), 'grass');
  MAPS.farm.patches = patches;
  try {
    assert.deepEqual(quarryRock(43, 9, 'copperrock', 'Summer'), { look: 'quarry', tile: TILE.copperRock });
    assert.deepEqual(quarryRock(43, 9, 'stone', 'Winter'), { look: 'quarrySnow', tile: TILE.stoneRock });
    assert.equal(quarryRock(30, 24, 'stone', 'Summer'), null);
    assert.equal(quarryRock(43, 9, 'weeds', 'Summer'), null);
  } finally { MAPS.farm.patches = was; }
});
