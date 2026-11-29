import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HAND_ANCHORS, HOLDING_POSES } from '../src/data/holding.js';
import { drawHeldPose } from '../src/render/holding.js';
import { drawHeld, heldAngle, swingAngle } from '../src/render/animation.js';

test('one-handed pose closes the existing hand over the object for every facing', () => {
  const directions = ['down', 'left', 'right', 'up'];
  for (const dir of directions) {
    const events = [];
    const c = {
      save() {},
      restore() {},
      fillRect(x, y, w, h) { events.push({ type: 'rect', color: this.fillStyle, x, y, w, h }); },
    };
    const skin = '#d9a37e';
    drawHeldPose(c, { px: 20, py: 30, dir, look: { skin, shirt: '#5d7a4a' } }, () => events.push({ type: 'object' }));

    const objectAt = events.findIndex((event) => event.type === 'object');
    assert.ok(objectAt >= 0, `${dir}: object callback is drawn`);
    const grip = events.slice(objectAt + 1).filter((event) => event.color === skin);
    assert.deepEqual(grip.map(({ x, y }) => [x, y]), [
      [20 + HAND_ANCHORS[dir][0] - 1, 30 + HAND_ANCHORS[dir][1]],
      [20 + HAND_ANCHORS[dir][0], 30 + HAND_ANCHORS[dir][1]],
    ]);
  }
});

test('a moving object can draw its grip in the same transformed frame', () => {
  const events = [];
  let drawingObject = false;
  const c = {
    save() {},
    restore() {},
    fillRect(x, y, w, h) { events.push({ color: this.fillStyle, x, y, w, h, drawingObject }); },
  };
  drawHeldPose(c, { px: 20, py: 30, dir: 'right', look: { skin: '#d9a37e' } }, (_, drawGrip) => {
    drawingObject = true;
    events.push({ type: 'object' });
    drawGrip();
    drawingObject = false;
  });

  const grip = events.filter((event) => event.color === '#d9a37e');
  assert.equal(grip.length, 2);
  assert.ok(grip.every((event) => event.drawingObject), 'the grip shares the held object transform');
  assert.equal(events.filter((event) => event.color === 'rgba(28,23,18,.3)').length, 1);
});

test('held tool grips draw after the tool under its rotation, including a grip-only pass', () => {
  const previousDocument = globalThis.document;
  const canvas = {
    getContext: () => ({ fillRect() {} }),
  };
  globalThis.document = { createElement: () => canvas };
  try {
    const events = [];
    let rotations = 0;
    const c = {
      save() {},
      restore() {},
      translate() {},
      scale() {},
      rotate() { rotations++; },
      drawImage() { events.push({ type: 'tool' }); },
    };
    const grip = () => events.push({ type: 'grip', rotations });
    const swing = { kind: 'dagger', t: 0.1, dur: 0.3, from: -50, to: 40, strike: 0.3, dir: 'right' };

    drawHeld(c, swing, 20, 30, grip);
    assert.deepEqual(events.map((event) => event.type), ['tool', 'grip']);
    assert.ok(events[1].rotations > 0, 'grip is drawn inside the tool transform');

    events.length = 0;
    drawHeld(c, swing, 20, 30, grip, { drawItem: false, drawEffects: false });
    assert.deepEqual(events.map((event) => event.type), ['grip']);
  } finally {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test('back-facing tool swings follow the facing instead of turning sideways', () => {
  const rotations = [];
  const c = { save() {}, restore() {}, translate() {}, scale() {}, rotate(angle) { rotations.push(angle); } };
  const swing = { kind: 'sword', t: 0.1, dur: 0.3, from: -100, to: 60, strike: 0.1, dir: 'right' };
  drawHeld(c, swing, 20, 30, null, { drawItem: false, drawEffects: false });
  const sideAngle = rotations.reduce((total, angle) => total + angle, 0);
  rotations.length = 0;
  drawHeld(c, { ...swing, dir: 'up' }, 20, 30, null, { drawItem: false, drawEffects: false });
  const backAngle = rotations.reduce((total, angle) => total + angle, 0);

  assert.ok(Math.abs(backAngle - sideAngle + Math.PI / 2) < 1e-10);
});

test('held angle stays relative to facing for tools and upright objects', () => {
  const swing = { kind: 'rod', t: 0.1, dur: 0.3, from: -100, to: 60, strike: 0.1, dir: 'up' };
  const progress = swing.t / swing.dur;
  assert.equal(heldAngle(swing, progress), swingAngle(swing, progress));
  assert.equal(heldAngle({ ...swing, kind: 'sword' }, progress), swingAngle(swing, progress));
  assert.equal(heldAngle({ ...swing, kind: 'can' }, progress), swingAngle(swing, progress));
});

test('holding poses provide a directional anchor for each hand', () => {
  const directions = Object.keys(HAND_ANCHORS);
  for (const pose of Object.values(HOLDING_POSES)) {
    assert.ok(Array.isArray(pose.hands) && pose.hands.length, 'pose has at least one hand');
    for (const [index, hand] of pose.hands.entries()) for (const dir of directions) {
      assert.ok(hand.anchor[dir], `${dir} grip anchor on hand ${index}`);
    }
  }
});
