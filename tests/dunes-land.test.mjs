// Roadmap 273: the Dunes' ridges are drawn as one round shape cut from their tiles (render/dunesLand.js): what looks
// like rock must still be where you are stopped, and open ground must look open.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { DUNE_SIGNS } from '../src/data/dunes.js';
import { LAND } from '../src/data/dunesLand.js';
import { ridgeShape, OPEN, CLIFF } from '../src/render/dunesLand.js';
import { T } from '../src/core/constants.js';

const grid = MAPS.desert.grid, S = ridgeShape(grid), rock = (px, py) => S.kind[py * S.w + px] !== OPEN;

test('every ridge tile looks like rock and every open one like open ground', () => {
  grid.forEach((row, y) => row.forEach((t, x) => {
    let n = 0; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) n += rock(x * T + i, y * T + j);
    const share = n / (T * T);
    if (t === TILE.sandstone) assert.ok(rock(x * T + 8, y * T + 8) && share > 0.5, `a ridge at ${x},${y} is drawn as rock (${share})`);
    else assert.ok(!rock(x * T + 8, y * T + 8) && share < 0.4, `open ground at ${x},${y} is drawn open (${share})`);
  }));
});
test('a deep ridge shows a cliff taller than a tile', () => {
  let best = 0;
  for (let x = 0; x < S.w; x++) for (let y = 0, run = 0; y < S.h; y++) { run = S.kind[y * S.w + x] === CLIFF ? run + 1 : 0; best = Math.max(best, run); }
  assert.equal(best, LAND.rock.cliff.h); assert.ok(best > T);
});
test('no palm\'s crown hangs over a sign', () => {
  const palms = grid.flatMap((row, y) => row.flatMap((t, x) => (t === TILE.palm ? [[x, y]] : [])));
  assert.ok(palms.length > 8);
  for (const s of DUNE_SIGNS.desert) for (const [x, y] of palms) assert.ok(Math.abs(s.x - x) >= 2 || s.y > y || s.y < y - 3, `the sign at ${s.x},${s.y} stands clear of the palm at ${x},${y}`);
});
