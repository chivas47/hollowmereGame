// Roadmap 312: decoded music is let go of, longest unplayed first, once it holds too much memory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { surplus, KEEP } from '../src/audio/files.js';

test('the longest unplayed goes first, only as many as needed, and never the newest', () => {
  const sizes = new Map([['old', 40], ['mid', 40], ['new', 40]]);
  assert.deepEqual(surplus(sizes, 120), []);
  assert.deepEqual(surplus(sizes, 100), ['old']);
  assert.deepEqual(surplus(sizes, 50), ['old', 'mid']);
  assert.deepEqual(surplus(new Map([['huge', 900]]), 100), []);
});
test('a day on the farm fits: its longest tune, the night\'s and the rain\'s', () => {
  const mb = (s) => s * 48000 * 2 * 4;   // seconds in stereo
  assert.ok(mb(161) + mb(108) + mb(49) < KEEP);
});
