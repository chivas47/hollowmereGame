// 341: the paths' bent edges (render/paths.js): what they show is still what the map's tiles say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../src/data/maps.js';
import { groundAt } from '../src/render/ground.js';
import { pathShape, underPath, REACH } from '../src/render/paths.js';

const S = 20, OUT = Object.keys(MAPS).filter((id) => MAPS[id].grid?.length && !MAPS[id].base && !MAPS[id].plan && !MAPS[id].floor);
const wayOn = (id) => { const m = MAPS[id], H = m.grid.length, W = m.grid[0].length; return (x, y) => groundAt(m, Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y)), id) === 'path'; };

test('341: on every map outdoors, path shows at the middle of its tiles and nowhere else', () => {
  let paths = 0;
  for (const id of OUT) {
    const way = wayOn(id);
    MAPS[id].grid.forEach((row, y) => [...row].forEach((t, x) => {
      const s = pathShape(way, x, y), beside = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => way(x + a, y + b)).length;
      const shows = [8, 9, 10, 11].some((j) => [8, 9, 10, 11].some((i) => s?.on[j * S + i]));
      if (way(x, y)) { paths++; assert.ok(shows, `${id} ${x},${y} (${t}) is path and shows none`); }
      else if (beside < 2) assert.ok(!shows, `${id} ${x},${y} (${t}) is no path and shows one`);
    }));
  }
  assert.ok(paths > 1000);
});

test('341: an edge bends, joins from tile to tile, and reads no farther than it says', () => {
  const way = (x, y) => y >= 4 && y <= 5, tops = [];
  for (let x = 0; x < 12; x++) for (let i = 2; i < 18; i++) { let top = 0; for (let j = 0; j < 48; j++) { const s = pathShape(way, x, 3 + ((j / 16) | 0)); if (s?.on[((j % 16) + 2) * S + i]) { top = j; break; } } tops.push(top); }
  assert.ok(new Set(tops).size >= 4, 'it bends');
  tops.forEach((v, i) => { assert.ok(Math.abs(v - 16) <= 5, `strays ${v - 16} px`); if (i) assert.ok(Math.abs(v - tops[i - 1]) <= 3, `a step at ${i}`); });
  const far = (x, y) => way(x, y) !== (Math.max(Math.abs(x - 5), Math.abs(y - 4)) > REACH);
  assert.deepEqual(pathShape(far, 5, 4), pathShape((x, y) => (Math.max(Math.abs(x - 5), Math.abs(y - 4)) > REACH ? false : way(x, y)), 5, 4));
});

test('341: under a path lies the ground it runs through', () => {
  const rows = ['ssss', 'sPPs', 'gPPg', 'gggg'], kind = (x, y) => ({ s: 'sand', g: 'grass', P: 'path' }[rows[y]?.[x]] || 'path'), under = underPath(kind, 'quarry');
  assert.equal(under(1, 1), 'sand'); assert.equal(under(2, 2), 'grass'); assert.equal(under(0, 0), 'sand'); assert.equal(underPath(() => 'path', 'quarry')(1, 1), 'quarry');
});
