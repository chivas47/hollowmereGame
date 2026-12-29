// 364: what several systems ask while a view draws is worked out once for that drawing and never kept past it
// (render/views.js perView), so nothing drawn from it can be out of date.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { perView } from '../src/render/views.js';
import { placedHere, placedOn } from '../src/systems/world.js';

const drawing = (map, fn) => { G.drawing = { map, cam: 0, camY: 0, w: 384, h: 256 }; try { return fn(); } finally { G.drawing = null; } };

test('once in a drawing, anew in the next, and at every call outside one', () => {
  let n = 0;
  const ask = perView(() => ++n);
  drawing('farm', () => { assert.equal(ask(), 1); assert.equal(ask(), 1); });
  drawing('farm', () => assert.equal(ask(), 2));
  assert.equal(ask(), 3); assert.equal(ask(), 4);
});
test('one that fails is asked again, not remembered', () => {
  let n = 0;
  const ask = perView(() => { if (!n++) throw new Error('not yet'); return n; });
  drawing('farm', () => { assert.throws(ask); assert.equal(ask(), 2); });
});
test('what is placed is listed by map, and each half of a split screen sees its own', () => {
  G.S = newState();
  G.S.placed = { '3,4': { kind: 'chest' }, 'house:5,6': { kind: 'chest' }, '7,8': { kind: 'sprinkler' } };
  assert.deepEqual(placedOn('farm').map((e) => [e.k, e.map, e.x, e.y, e.p.kind]), [['3,4', 'farm', 3, 4, 'chest'], ['7,8', 'farm', 7, 8, 'sprinkler']]);
  drawing('farm', () => assert.equal(placedHere().length, 2));
  drawing('house', () => assert.deepEqual(placedHere().map((e) => e.k), ['house:5,6']));
  delete G.S.placed['3,4'];
  drawing('farm', () => assert.deepEqual(placedHere().map((e) => e.k), ['7,8'], 'gone in the next frame'));
});
