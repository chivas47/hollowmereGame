// 220: the railway's line, Brackenwood's bridge, and the Dunes' and Gloamwood's pools with banks of their own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, SOLID } from '../src/data/maps.js';
import { PIER } from '../src/data/beach.js';
import { TRAIN, onLine } from '../src/data/train.js';
import { poolDepth } from '../src/render/banks.js';
import { T } from '../src/core/constants.js';

test('the line runs where the goods train does, and can be walked across', () => {
  for (const y of TRAIN.rows) {
    assert.ok(onLine(TRAIN.map, y));
    for (let x = 1; x < MAPS.railway.grid[0].length - 1; x++) assert.ok(!SOLID.has(MAPS.railway.grid[y][x]), `${x},${y}`);
  }
  assert.ok(!onLine(TRAIN.map, TRAIN.dropRows[0]) && !onLine('farm', TRAIN.rows[0]));
});

test('the path over Brackenwood\'s river is a bridge you can cross', () => {
  const g = MAPS.forest.grid;
  for (const y of [8, 9]) {
    assert.equal(g[y][10], PIER);
    assert.ok(g[y][9] === 'O' && g[y][11] === 'O');
  }
  assert.ok(!SOLID.has(PIER) && g[7][10] === 'P' && g[10][10] === 'P');
});

test('a pool is round at its corners, joins from tile to tile and leaves no water outside it', () => {
  for (const [id, l, t, r, b] of [['gloamwood', 22, 15, 25, 16]]) {   // 351: the Dunes' are ponds (tests/pond-banks.test.mjs)
    const map = MAPS[id], p = { grid: map.grid };
    assert.ok(map.pool, id);
    const one = poolDepth(p, l, t), other = poolDepth(p, r, b);
    for (let y = t * T - 4; y < (b + 1) * T + 4; y++) for (let x = l * T - 4; x < (r + 1) * T + 4; x++) {
      assert.equal(one(x, y), other(x, y));
      if (x < l * T || y < t * T || x >= (r + 1) * T || y >= (b + 1) * T) assert.ok(one(x, y) < 2, `${id} ${x},${y}`);
    }
    assert.ok(one(l * T, t * T) < 0, 'its corner is bank');
    assert.ok(one((l + r + 1) * T / 2, (t + b + 1) * T / 2) > 10, 'its middle is deep');
  }
});
