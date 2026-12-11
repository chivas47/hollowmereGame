// Roadmap 165: every band's rocks take its own shapes and inks (data/caveMood.js rock, render/caveDecor.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAVE_MOOD } from '../src/data/caveMood.js';
import { ROCK_SHAPES, rockPixels, rockInks } from '../src/render/caveDecor.js';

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
