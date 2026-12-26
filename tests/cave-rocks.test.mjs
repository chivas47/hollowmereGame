// Roadmap 165: every band's rocks take its own shapes and inks (data/caveMood.js rock, render/caveDecor.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAVE_MOOD, OPEN_ROCKS, rockOf, rockLook } from '../src/data/caveMood.js';
import { ROCK_SHAPES, DRESS, rockPixels, rockInks } from '../src/render/caveDecor.js';
import { MAPS } from '../src/data/maps.js';
import { ROCKS } from '../src/data/minerals.js';
import { FLOORS } from '../src/data/quarryFloor.js';
import { SHEET_FILES } from '../src/data/sprites.js';
import { tileCastersOf } from '../src/data/casters.js';

test('every cave look draws its rocks from shapes that exist, in a colour of its own', () => {
  for (const [look, m] of Object.entries(CAVE_MOOD)) {
    assert.match(m.rock.base, /^#[0-9a-f]{6}$/i, look);
    assert.ok(m.rock.shapes.length >= 2, `${look} has at least two rock shapes`);
    for (const s of m.rock.shapes) assert.ok(ROCK_SHAPES[s], `${look}: ${s}`);
  }
});

test('each shape fits its tile, leaves the bottom two rows to its shadow, and is outlined all round', () => {
  for (const [name, S] of Object.entries(ROCK_SHAPES)) {
    assert.equal(S.length, 16, name); for (const row of S) assert.equal(row.length, 16, name);
    assert.ok(!S[14].includes('#') && !S[15].includes('#'), `${name} leaves its shadow rows`);
    for (const flip of [false, true]) {
      const px = rockPixels(name, flip), at = new Set(px.map(([x, y]) => `${x},${y}`));
      for (const [x, y, k] of px) {
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !at.has(`${x + dx},${y + dy}`));
        assert.equal(k === 'out', edge, `${name} ${x},${y}`);
      }
      assert.ok(px.some((p) => p[2] === 'mid' || p[2] === 'lit'), `${name} has a body`);
    }
  }
});

test('a rock is lit above and shaded below its own colour', () => {
  const lum = (s) => s.match(/\d+/g).map(Number).reduce((a, b) => a + b);
  const k = rockInks('#7e6a52');
  assert.ok(lum(k.out) < lum(k.dark) && lum(k.dark) < lum(k.mid) && lum(k.mid) < lum(k.lit) && lum(k.lit) < lum(k.hi));
});

test('315: the quarry\'s rocks and floor take art of their own, in winter too; a map that names none keeps its flat ones', () => {
  const Q = MAPS.quarry;
  assert.equal(rockLook(Q, 'Summer'), 'quarry'); assert.equal(rockLook(Q, 'Winter'), 'quarrySnow');
  assert.equal(rockLook(MAPS.farm, 'Summer'), null); assert.equal(rockLook({ base: 'cave', theme: 'frost' }, 'Winter'), 'frost');
  for (const [look, m] of Object.entries(OPEN_ROCKS)) {
    assert.equal(rockOf(look), m); assert.match(m.base, /^#[0-9a-f]{6}$/i); assert.ok(DRESS[m.dress], look);
    assert.ok(m.shapes.length > 2); for (const s of m.shapes) assert.ok(ROCK_SHAPES[s], `${look}: ${s}`);
  }
  for (const m of Object.values(MAPS)) { if (m.rocks) assert.ok(OPEN_ROCKS[m.rocks]); if (m.floor) assert.ok(FLOORS[m.floor]); }
  const F = FLOORS[Q.floor], png = readFileSync(new URL('../assets/sprites/quarry-floor.png', import.meta.url));
  assert.ok(SHEET_FILES.includes(F.sheet));
  assert.deepEqual([F.w, F.h], [Q.grid[0].length * 16, Q.grid.length * 16], 'one picture over the whole pit');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [F.w, F.h * 2]);
  for (const t of Object.keys(ROCKS)) assert.ok(tileCastersOf(Q)[t], `rock ${t} casts a shadow`);
});
