import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMBO, CHOP, SWEEP_SQUASH } from '../src/data/animation.js';
import { bladePose } from '../src/render/animation.js';

test('the sword combo is a sweep, a chop, then the spin, with damage per combo unchanged', () => {
  const [a, b, c] = COMBO.sword;
  assert.ok(a.sweep && b.chop && c.spin);
  assert.deepEqual(COMBO.sword.map((s) => s.mult), [1, 1, 1.5]);
  assert.equal(c.recover, 0.15);
});

test('a sweep looks full length straight ahead and squashed side on', () => {
  const swing = { kind: 'sword', dur: 1, strike: 0, from: 0, to: 0, dir: 'right', sweep: true };
  assert.ok(Math.abs(bladePose(swing, 1).len - 1) < 1e-9);
  const side = bladePose({ ...swing, from: 90, to: 90 }, 1);
  assert.ok(Math.abs(side.len - SWEEP_SQUASH) < 1e-9);
  assert.ok(Math.abs(side.ang - 90) < 1e-9);
});

test('a chop facing down starts behind the head and ends full length', () => {
  const swing = { kind: 'sword', dur: 1, strike: 0.1, from: CHOP.arc[0], to: CHOP.arc[1], dir: 'down', chop: true };
  assert.ok(bladePose(swing, 0).len < 0, 'raised behind');
  assert.ok(Math.abs(bladePose(swing, 1).len - 1) < 1e-9, 'down in front');
});
