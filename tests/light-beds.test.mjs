// 308: a field of lava is drawn as a few beds of light (systems/caveLight.js inBeds, systems/lighting.js bedded).
import test from 'node:test';
import assert from 'node:assert/strict';
import { inBeds } from '../src/systems/caveLight.js';
import { bedded } from '../src/systems/lighting.js';
import { tallPixels } from '../src/render/caveDecor.js';

const lava = (x, y) => ({ x, y, r: 69, cut: 0.85, flick: 0.16, rate: 0.9, ph: x, glow: { rgb: '255,110,30', a: 0.2, r: 46 }, many: true });
const candle = { x: 40, y: 40, r: 33, cut: 0.5, glow: { rgb: '1,2,3', a: 0.3, r: 22 }, many: false };
const placed = (list) => list.map((L) => ({ ...L, stampKey: `${L.x},${L.y}`, now: 1, size: 1 }));

test('lava close together shares a bed that covers all it reaches; other lights stay as they are', () => {
  const [a, b, far, c] = inBeds([lava(8, 8), lava(40, 40), lava(408, 8), candle]);
  assert.equal(a.bed, b.bed);
  assert.notEqual(a.bed, far.bed);
  assert.deepEqual(a.bed.box, [8 - 69, 8 - 69, 40 + 69, 40 + 69]);
  assert.equal(c.bed, undefined);
  for (const L of [a, c]) assert.ok(!('many' in L));
});
test('a bed is drawn once, holding every light in it, and nothing is lost', () => {
  const drawn = bedded(placed(inBeds([lava(8, 8), candle, lava(40, 40), lava(408, 8)])), 0);
  assert.equal(drawn.length, 3);
  assert.deepEqual(drawn.map((L) => L.parts?.length || 1).sort(), [1, 1, 2]);
});
test('lava that cools gives its bed another picture', () => {
  const all = placed(inBeds([lava(8, 8), lava(40, 40)]));
  assert.notEqual(bedded(all, 0)[0].stampKey, bedded(all.slice(1), 0)[0].stampKey);
});
test('a bed flickers gently and never above full', () => {
  const all = placed(inBeds([lava(8, 8), lava(40, 40)]));
  for (let t = 0; t < 20; t += 0.1) { const k = bedded(all, t)[0].now; assert.ok(k <= 1 && k >= 1 - 0.08 - 1e-9); }
});
test('a rock shape is worked out once', () => assert.equal(tallPixels('boulder'), tallPixels('boulder')));
