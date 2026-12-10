import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMBO, CHOP, SWEEP_SQUASH, LEAD_KNOCK } from '../src/data/animation.js';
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

test('the chop is judged on the ground, the same margin either side, a sword not a spear', async () => {
  const { chopSegment, chopLift, onSegment } = await import('../src/systems/monsters.js');
  const x = 100, y = 100, seg = chopSegment(x, y, 'right', 16);
  assert.equal(seg[1], y, 'the line lies on the ground at the farmer\'s feet');
  assert.equal(chopLift('right'), -6 + CHOP.hit.drop, 'drawn at the hand\'s height, lowered by drop');
  assert.ok(onSegment(seg, x + 34, y), '34 px ahead is hit');
  assert.ok(!onSegment(seg, x + 37, y), '37 px ahead is out of reach');
  for (const off of [-8, -5, 0, 5, 8]) assert.ok(onSegment(seg, x + 20, y + off), `${off} px off the line is hit`);
  assert.ok(!onSegment(seg, x + 20, y - 10) && !onSegment(seg, x + 20, y + 10), 'the same margin above and below');
  assert.ok(!onSegment(seg, x - 6, y), 'nothing behind the farmer');
  const down = chopSegment(x, y, 'down', 16);
  assert.ok(onSegment(down, x + 4, y + 34), 'facing down, 34 px below (under the hand) is hit, as far as facing right');
  assert.ok(!onSegment(down, x + 4, y + 37), 'and no further');
  assert.ok(!onSegment(down, x + 16, y + 20), 'one off to the side is missed');
});

test('the chop strikes once the blade has come forward, not during its wind-up', () => {
  const swing = { kind: 'sword', dur: 1, strike: 0.3, from: CHOP.arc[0], to: CHOP.arc[1], dir: 'right', chop: true };
  assert.ok(bladePose(swing, swing.strike).len < 0, 'still raised behind at the end of the wind-up');
  assert.ok(bladePose(swing, CHOP.land).len > 0.5, 'mostly out when it lands');
});

test('lead-in hits before a spin push softly so the spin can reach; the spin pushes hard', () => {
  for (const kind of ['sword', 'staff']) {
    const steps = COMBO[kind], fin = steps[steps.length - 1];
    assert.ok(fin.spin, `${kind} ends in a spin`);
    for (const st of steps.slice(0, -1)) assert.equal(st.knock, LEAD_KNOCK, `${kind} lead-in pushes at LEAD_KNOCK`);
    assert.ok(fin.knock >= 1.5, `${kind}'s spin sends it flying`);
  }
  assert.ok(LEAD_KNOCK < 0.5);
});
