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

test('the chop hits a long narrow line where the sweep hits a circle', async () => {
  const { inStrike, chopLength } = await import('../src/systems/monsters.js');
  const reach = 16, len = chopLength(reach), half = CHOP.hit.half, right = [1, 0];
  assert.ok(Math.abs(len - 28 * 1.1) < 1e-9, 'reaches 1.1 times as far as a plain swing (12 px ahead + 16): a sword, not a spear');
  assert.ok(inStrike(len - 1, 0, len, right, half), 'a creature 30 px ahead is hit');
  assert.ok(!inStrike(len - 1 - 12, 0, reach, right), 'the circle does not reach that far');
  assert.ok(!inStrike(10, half + 2, len, right, half), 'a creature beside the line is missed');
  assert.ok(inStrike(0, half + 2, reach, right), 'the circle catches it');
  assert.ok(!inStrike(-10, 0, len, right, half), 'nothing behind the farmer');
});

test('the chop strikes once the blade has come forward, not during its wind-up', () => {
  const swing = { kind: 'sword', dur: 1, strike: 0.3, from: CHOP.arc[0], to: CHOP.arc[1], dir: 'right', chop: true };
  assert.ok(bladePose(swing, swing.strike).len < 0, 'still raised behind at the end of the wind-up');
  assert.ok(bladePose(swing, CHOP.land).len > 0.5, 'mostly out when it lands');
});
