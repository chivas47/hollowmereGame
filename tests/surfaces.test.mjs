// v375: surfaces and their traction (data/surfaces.js), and how a sheet of one surface draws as one piece
// (render/tiles.js joins: edges only where a neighbour is not the same surface).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SURFACES, surfaceOf } from '../src/data/surfaces.js';
import { ICE, WATER } from '../src/data/hollow.js';
import { joins } from '../src/render/tiles.js';

// v382: a surface is slippery (ice: slow to gain speed and slow to lose it) or slow (sand: never up to walking pace).
test('every surface is well formed, slippery or slow; ground is not a surface', () => {
  for (const [k, s] of Object.entries(SURFACES)) {
    assert.ok(s.tiles.length, k);
    assert.ok(s.accel > 0 && s.drag > 0 && s.max > 0 && s.max < 2 && s.bounce >= 0 && s.bounce < 1, k);
    const slippery = s.max >= 1;
    if (slippery) assert.ok(s.accel < 4 && s.drag < 2, `${k}: builds speed slower than walking and keeps it a while`);
    else assert.ok(s.accel / s.drag >= s.max, `${k}: reaches its top speed, below walking pace`);
  }
  assert.equal(surfaceOf(ICE.tile), SURFACES.ice);
  for (const t of ['f', 'X', WATER, undefined]) assert.equal(surfaceOf(t), null);
});

test('a tile knows which sides meet more of its own surface', () => {
  const p = { grid: ['ff~f', '~~~f', 'f~ff'].map((r) => [...r]) }, same = new Set(['~']);
  assert.deepEqual(joins(p, 1, 1, same), { up: false, down: true, left: true, right: true });
  assert.deepEqual(joins(p, 2, 0, same), { up: false, down: true, left: false, right: false });
  assert.deepEqual(joins({}, 0, 0, same), { up: false, down: false, left: false, right: false }, 'no grid: every side an edge');
});
