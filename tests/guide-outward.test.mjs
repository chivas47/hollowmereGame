// Polish 65: the guide's arrow at an exit on the map's edge points out of the map, the way the text sends you.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './setup.mjs';
import { outward, aimAt } from '../src/systems/guide.js';
import { MAPS } from '../src/data/maps.js';

test('the farm exit to the village points west', () => {
  const a = aimAt('village', { map: 'farm', x: 200, y: 200 });
  assert.equal(outward('farm', a.tx, a.ty), Math.PI);
});

test('every edge exit points out of its map; an inner tile gets the plain arrow', () => {
  for (const [id, m] of Object.entries(MAPS)) {
    const w = m.grid[0].length, h = m.grid.length;
    for (const k of Object.keys(m.exits || {})) {
      const [x, y] = k.split(',').map(Number), o = outward(id, x, y);
      if (x === 0) assert.equal(o, Math.PI, `${id} ${k}`);
      else if (x === w - 1) assert.equal(o, 0, `${id} ${k}`);
      else if (y === 0) assert.equal(o, -Math.PI / 2, `${id} ${k}`);
      else if (y === h - 1) assert.equal(o, Math.PI / 2, `${id} ${k}`);
      else assert.equal(o, null, `${id} ${k}`);
    }
  }
  assert.equal(outward('farm', 5, 5), null);
});
