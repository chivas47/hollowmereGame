// 313: what is built into the farmhouse is drawn as the neighbours' pieces, read from its grid (data/houseRooms.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './paper.mjs';
import { MAPS, SOLID, houseGrid } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { PIECES } from '../src/data/interiors.js';
import { RENOVATIONS } from '../src/data/furniture.js';
import { LIGHTS } from '../src/data/atmosphere.js';
import { houseFittings, hungOver } from '../src/data/houseRooms.js';
import { HOUSE_ART } from '../src/render/tiles.js';

const renos = Object.keys(RENOVATIONS);
const houses = [0, 1, 2, 3].flatMap((tier) => [[], ...renos.map((k) => [k]), renos].map((r) => [tier, r]));

// A fitting off its own tiles would stand on furniture a farmer placed there years ago.
test('nothing built into the farmhouse stands off the tiles it always had, at any size of house', () => {
  for (const [tier, r] of houses) {
    const grid = houseGrid(tier, r);
    for (const p of houseFittings(grid)) {
      const at = `tier ${tier}, ${r}: ${p.k} at ${p.x},${p.y}`;
      assert.ok(PIECES[p.k], at);
      if (p.wall) { for (let y = p.y; y < p.y + p.h; y++) assert.ok([TILE.wall, TILE.atticLadder].includes(grid[y][p.x]), at); continue; }
      const top = p.k === 'chair' ? Math.ceil(p.y) : p.y;   // a chair's back shows over the table's far edge
      for (let y = Math.floor(top); y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) assert.ok(SOLID.has(grid[y][x]) && ![TILE.wall, TILE.outside].includes(grid[y][x]), at);
    }
  }
});

test('every solid thing in the farmhouse is drawn: a piece on it, or its own art', () => {
  for (const [tier, r] of houses) {
    const grid = houseGrid(tier, r), pieces = houseFittings(grid);
    grid.forEach((row, y) => row.forEach((t, x) => {
      if ([TILE.wall, TILE.outside, TILE.boards, TILE.exit].includes(t)) return;
      assert.ok((HOUSE_ART[t] && t !== TILE.atticLadder) || pieces.some((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h), `tier ${tier}, ${r}: tile ${t} at ${x},${y}`);
    }));
  }
});

test('the kitchen has one icebox and a stove that lights the room', () => {
  assert.deepEqual(houseFittings(houseGrid(0, [])).map((p) => p.k), ['lectern']);
  const kinds = houseFittings(houseGrid(1, [])).map((p) => p.k);
  assert.equal(kinds.filter((k) => k === 'icebox').length, 1);
  assert.ok(kinds.includes('stove') && LIGHTS.stove.fire);
  assert.ok(MAPS.house.base === 'house' && !MAPS.house.plan, 'the farmhouse is built from its upgrades, not from a floor plan');
});

test('a picture hung over the stove or the icebox hangs clear of it, and nowhere else is it moved', () => {
  const grid = houseGrid(3, renos), [stove, icebox] = ['stove', 'icebox'].map((k) => houseFittings(grid).find((p) => p.k === k));
  assert.ok(hungOver(grid, stove.x, stove.y - 1) >= 14 && hungOver(grid, icebox.x, icebox.y - 1) >= 8);
  assert.equal(hungOver(grid, 6, 2), 0);
});
