// Roadmap 352: Thorne's path, and the sewer's slime without straight edges.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/systems/layouts.js';
import { MAPS } from '../src/data/maps.js';
import { HOMES } from '../src/data/homes.js';
import { TILE } from '../src/data/tiles.js';
import { patchAt } from '../src/data/caveFloor.js';

test('Thorne\'s path runs from the door to the road, and none runs into the back of the hut', () => {
  const g = MAPS.mountain.grid, [dx, dy] = HOMES.thorne.door, [hx, hy] = HOMES.thorne.cottage, seen = new Set([`${dx},${dy}`]), todo = [[dx, dy]];
  assert.equal(g[dy][dx], TILE.path);
  for (const [x, y] of todo) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + a},${y + b}`; if (!seen.has(k) && [TILE.path, TILE.exit].includes(g[y + b]?.[x + a])) { seen.add(k); todo.push([x + a, y + b]); } }
  assert.ok(seen.has('21,15'), 'south to the Wilds'); assert.ok(seen.has('21,7'), 'and to the quarry bridge');
  for (let i = 0; i < 3; i++) assert.notEqual(g[hy - 1][hx + i], TILE.path);
});

test('the sewer\'s slime has no long straight edge', () => {
  const g = MAPS.sewer.grid, on = (c, r) => g[r >> 2]?.[c >> 2] === TILE.caveFloor && patchAt('sewer', c >> 2, r >> 2, c & 3, r & 3) > 0;
  let longest = 0;   // the longest run of 4 px cells along which its edge steps by the same amount in every row
  for (let r = 8; r < 52; r++) for (let c = 9; c < 88; c++) for (const step of [-2, -1, 0, 1, 2]) {
    let n = 0; while (on(c + n * step, r + n) && !on(c + n * step - 1, r + n)) n++;
    longest = Math.max(longest, n);
  }
  assert.ok(longest > 0 && longest < 9, `${longest}`);
});
