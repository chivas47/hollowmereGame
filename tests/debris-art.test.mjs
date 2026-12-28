// 333: the farm's debris: every kind has all its looks painted, in summer and under snow, and a tile keeps its look.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './setup.mjs';
import { DEBRIS } from '../src/data/clearing.js';
import { DEBRIS_SHEET as D } from '../src/data/sprites.js';
import { debrisLook } from '../src/render/sprites.js';
import { png } from './png.mjs';

const img = png('assets/sprites/debris.png');
const cell = (col, row) => {
  const out = [];
  for (let y = 0; y < D.size; y++) for (let x = 0; x < D.size; x++) {
    const i = ((row * D.size + y) * img.w + col * D.size + x) * 4;
    out.push(img.px[i + 3] ? [...img.px.subarray(i, i + 3)].join() : '');
  }
  return out;
};
const drawn = (c) => c.filter(Boolean).length;

test('every look of every kind is painted, plain and for winter, and no two are the same', () => {
  assert.deepEqual([img.w, img.h], [D.size * D.order.length, D.size * D.rows]);
  assert.equal(D.rows, D.winter * 2);
  D.order.forEach((kind, col) => {
    const seen = new Set(), n = D.looks[kind] || 1;
    assert.ok(DEBRIS[kind], `${kind} is debris`);
    assert.ok(n <= D.winter, `${kind}: its looks fit above the winter rows`);
    for (let look = 0; look < n; look++) for (const row of [look, look + D.winter]) {
      const c = cell(col, row);
      assert.ok(drawn(c) > 30, `${kind}, row ${row} is painted`);
      seen.add(c.join('|'));
    }
    assert.equal(seen.size, n * 2, `${kind}: every one differs`);
  });
});

test('nothing is green in winter', () => {
  D.order.forEach((kind, col) => {
    for (let look = 0; look < (D.looks[kind] || 1); look++) for (const c of cell(col, look + D.winter).filter(Boolean)) {
      const [r, g, b] = c.split(',').map(Number);
      assert.ok(!(g > r + 8 && g > b + 8), `${kind}, look ${look}: ${c}`);
    }
  });
});

test('a tile always shows the same look, and all of them turn up on a farm', () => {
  for (const kind of D.order) {
    const n = D.looks[kind] || 1, seen = new Array(n).fill(0);
    for (let y = 0; y < 30; y++) for (let x = 0; x < 40; x++) { const l = debrisLook(kind, x, y); assert.equal(l, debrisLook(kind, x, y)); seen[l]++; }
    for (const k of seen) assert.ok(k > 1200 / n * 0.7, `${kind}: ${seen}`);
  }
});
