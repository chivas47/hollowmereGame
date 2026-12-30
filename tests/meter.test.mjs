// 365: the speed readout's numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { meter, SPAN } from '../src/core/meter.js';
import { speedText } from '../src/ui/speedReadout.js';

const play = (m, from, frames, gap, ms = 4) => { for (let i = 0; i < frames; i++) m.note(from + i * gap, ms); return from + frames * gap; };

test('an even 60 a second reads as 60, with the middle frame\'s script time', () => {
  const m = meter();
  assert.equal(m.read(), null);
  play(m, 0, 400, 1000 / 60, 6);
  const got = m.read();
  assert.equal(Math.round(got.fps), 60); assert.equal(got.script, 6); assert.equal(Math.round(got.slowest), 17);
});
test('a freeze shows as the slowest frame, and is forgotten once it is long past', () => {
  const m = meter();
  const t = play(m, 0, 60, 16);
  play(m, t + 300, 60, 16);
  assert.ok(m.read().slowest >= 300);
  play(m, t + 300 + 60 * 16, Math.ceil(SPAN / 16) + 2, 16);
  assert.equal(m.read().slowest, 16);
});
test('time spent in a dialog is no slow frame', () => {
  const m = meter();
  const t = play(m, 0, 60, 16);
  m.rest();
  play(m, t + 20000, 60, 16);
  assert.equal(m.read().slowest, 16);
});
test('it holds the whole span at the fastest rate the game draws', () => {
  const m = meter();
  m.note(0, 1); play(m, 200, 495, 10);   // 100 a second (core/pace.js), a freeze nearly SPAN ago
  assert.ok(m.read().slowest >= 200);
});
test('the readout says all four numbers', () => {
  assert.equal(speedText({ fps: 41.6, script: 12.34, slowest: 80.2 }, 119.9, 1), '42 fps, 120 Hz\nScript 12.3 ms\nSlowest 80 ms\nGraphics light');
  assert.equal(speedText(null, 60, 0), 'Measuring…');
});
