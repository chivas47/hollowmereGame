// 366: when the speed check (tools/draws.mjs) says a map draws too much.
import test from 'node:test';
import assert from 'node:assert/strict';
import { judge } from '../tools/drawBudget.mjs';

const at = (o = {}) => ({ 'farm, night': { images: 400, rects: 10, canvases: 3, reads: 0, ...o } });
const over = (now) => judge(at(), at(now)).over.map((o) => o.what);

test('a little more art passes, a system that draws a whole map does not', () => {
  assert.deepEqual(over({}), []);
  assert.deepEqual(over({ images: 475, rects: 26 }), []);
  assert.deepEqual(over({ images: 476, rects: 28 }), ['images', 'rects']);
});
test('one more canvas or one read-back a frame is too many', () => {
  assert.deepEqual(over({ canvases: 4 }), ['canvases']);
  assert.deepEqual(over({ reads: 1 }), ['reads']);
});
test('a map without a budget, a budget without a map, and one to bring down are named', () => {
  assert.deepEqual(judge(at(), { ...at(), 'cove, day': at()['farm, night'] }).missing, ['cove, day']);
  assert.deepEqual(judge(at(), {}).gone, ['farm, night']);
  assert.deepEqual(judge(at(), at({ images: 200 })).under.map((u) => u.what), ['images']);
});
