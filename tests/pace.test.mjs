// 308: how many frames are drawn on which screen, and when a device that falls behind is given less to draw.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pacer, graphics, setGraphics, step, light, HALF } from '../src/core/pace.js';

// Plays secs seconds on a screen of hz where a drawn frame takes cost ms: frames drawn a second in the last two, and
// the gaps between them (ms).
function play(p, hz, secs, cost = 1, from = 1000) {
  const gap = 1000 / hz, end = from + secs * 1000, drawn = [];
  for (let k = Math.ceil(from / gap); k * gap < end; k++) {
    if (p.ask(k * gap)) { drawn.push(k * gap); k += Math.ceil(cost / gap - 1e-9) - 1; }   // the refreshes it misses while it draws
  }
  const tail = drawn.filter((t) => t > end - 2000);
  return { fps: tail.length / 2, gaps: new Set(tail.slice(1).map((t, i) => Math.round(t - tail[i]))) };
}
test('a fast screen is drawn 60 to 100 times a second, evenly', () => {
  for (const [hz, fps] of [[60, 60], [90, 90], [120, 60], [144, 72], [240, 60]]) {
    const got = play(pacer({ now: () => 0, slower: () => assert.fail(`${hz} Hz fell behind`) }), hz, 12);
    assert.ok(Math.abs(got.fps - fps) <= 1.5, `${hz} Hz: ${got.fps}`);
    assert.ok(got.gaps.size <= 2, `${hz} Hz: gaps of ${[...got.gaps]}`);
  }
});
test('at half the rate every screen gets about 30, evenly', () => {
  for (const hz of [60, 90, 120]) {
    const got = play(pacer({ now: () => HALF, slower: () => assert.fail('30 is enough') }), hz, 12);
    assert.ok(Math.abs(got.fps - 30) <= 1.5, `${hz} Hz: ${got.fps}`);
    assert.ok(got.gaps.size <= 2);
  }
});
test('a device that cannot keep up is told so, one freeze is not', () => {
  let slow = 0;
  play(pacer({ now: () => 0, slower: () => slow++ }), 60, 12, 25);   // 25 ms a frame: every second refresh
  assert.ok(slow >= 1);
  const p = pacer({ now: () => 0, slower: () => assert.fail('one freeze') });
  play(p, 60, 3); play(p, 60, 3, 1, 4600); play(p, 60, 3, 1, 8200);   // gaps of 600 ms between them
});
test('a screen that only shows 30 a second is found out while a dialog is open, and is not taken for a slow device', () => {
  const p = pacer({ now: () => 0, slower: () => assert.fail('it draws all it can') });
  for (let t = 0; t < 3000; t += 1000 / 30) p.rested(t);
  assert.ok(Math.abs(p.refresh - 33.3) < 1);
  assert.ok(Math.abs(play(p, 30, 12, 1, 3000).fps - 30) <= 1);
});
test('the setting: full never steps down, light is always light, auto starts with everything', () => {
  setGraphics('light'); assert.equal(light(), true); assert.equal(step(), 1);
  setGraphics('full'); graphics.step = 2; assert.equal(light(), false); assert.equal(step(), 0);
  setGraphics('auto'); assert.equal(light(), false);
  graphics.step = 2; assert.equal(step(), HALF);
  setGraphics('auto'); assert.equal(step(), 0);
});
