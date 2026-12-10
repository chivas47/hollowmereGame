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

test('the chop hits what its streak touches, from the sword, not the feet', async () => {
  const { chopSegment, onSegment } = await import('../src/systems/monsters.js');
  const x = 100, y = 100, seg = chopSegment(x, y, 'right', 16);
  const [x0, y0, x1, y1] = seg;
  assert.equal(y0, y1, 'level facing right');
  assert.equal(y0, y - 6 + CHOP.hit.drop, 'at the hand, lowered by drop');
  assert.ok(x1 - x <= 26, 'a sword, not a spear: the streak ends about 25 px ahead');
  assert.ok(onSegment(seg, x + 30, y), 'a slime 30 px ahead, its body on the streak, is hit');
  assert.ok(!onSegment(seg, x + 36, y), 'one 36 px ahead is out of reach');
  assert.ok(onSegment(seg, x + 20, y + 8), 'a slime a little below the line, its body crossing it, is hit');
  assert.ok(!onSegment(seg, x + 20, y + 14), 'one well below it is missed');
  assert.ok(!onSegment(seg, x + 20, y - 12), 'one standing above the line, its body clear of it, is missed');
  assert.ok(!onSegment(seg, x - 10, y), 'nothing behind the farmer');
  const down = chopSegment(x, y, 'down', 16);
  assert.ok(onSegment(down, x + 4, y + 30), 'facing down, a slime 30 px below is hit');
  assert.ok(!onSegment(down, x + 20, y + 20), 'one off to the side is missed');
});

test('the chop strikes once the blade has come forward, not during its wind-up', () => {
  const swing = { kind: 'sword', dur: 1, strike: 0.3, from: CHOP.arc[0], to: CHOP.arc[1], dir: 'right', chop: true };
  assert.ok(bladePose(swing, swing.strike).len < 0, 'still raised behind at the end of the wind-up');
  assert.ok(bladePose(swing, CHOP.land).len > 0.5, 'mostly out when it lands');
});
