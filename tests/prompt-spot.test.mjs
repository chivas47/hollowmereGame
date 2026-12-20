// 184a: the Use prompt never covers your own farmer, and clears the head of a neighbour you face.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promptSpot, GAP } from '../src/ui/promptSpot.js';

const view = { top: 0, bottom: 256 }, box = { w: 40, h: 10 };
const feet = (tx, ty) => ({ x: tx * 16 + 8, y: ty * 16 + 14 });

test('facing up at a tile, the prompt sits above it', () => {
  const s = promptSpot({ tx: 5, ty: 5, farmer: feet(5, 6), view, ...box });
  assert.deepEqual(s, { x: 88, y: 80, below: false });
});

test('facing down, the prompt goes under the tile instead of over your farmer', () => {
  const s = promptSpot({ tx: 5, ty: 6, farmer: feet(5, 5), view, ...box });
  assert.equal(s.below, true);
  assert.equal(s.y, 7 * 16);
});

test('facing a neighbour from below, the prompt clears their head', () => {
  const figTop = 5 * 16 + 14 - 32;   // feet on row 5, a 32 px figure
  const s = promptSpot({ tx: 5, ty: 5, figTop, farmer: feet(5, 6), view, ...box });
  assert.equal(s.below, false);
  assert.equal(s.y, figTop);
});

test('facing a neighbour from the side, it stays above them', () => {
  const figTop = 5 * 16 + 14 - 32;
  const s = promptSpot({ tx: 6, ty: 5, figTop, farmer: feet(5, 5), view, ...box });
  assert.equal(s.below, false);
});

test('on the top rows it goes under the tile, as before, even over you', () => {
  const s = promptSpot({ tx: 5, ty: 0, farmer: feet(5, 1), view, ...box });
  assert.equal(s.below, true);
  assert.ok(s.y + GAP + box.h <= view.bottom);
});

test('with no room either way it stays above', () => {
  const s = promptSpot({ tx: 5, ty: 15, farmer: feet(5, 14), view, ...box });
  assert.equal(s.below, false);
});
