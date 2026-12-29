// 363: a map's first frame drawn once out of sight before you see it (render/rehearse.js): everything on it, in the order
// of a frame, a thing at a time, once a map; something that throws is skipped as in a frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import './paper.mjs';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { addEntities, addLayer } from '../src/core/registry.js';
import { rehearse } from '../src/render/rehearse.js';

const seen = [], view = () => ({ cam: 0, camY: 0, w: 384, h: 256 });
addLayer(60, () => seen.push('over')); addLayer(5, () => seen.push(`under, ${G.drawing.entities.length} standing`));
addEntities(() => [{ y: 1, draw: () => seen.push('a') }]);
addEntities(() => [{ y: 2, draw: () => { throw new Error('no picture'); } }, { y: 3, draw: () => seen.push('b') }]);
const all = ['under, 3 standing', 'a', 'b', 'over'];
// Taken up again in a new frame each step, with a new view, as arrive() does.
const run = (key) => { seen.length = 0; let n = 0; const steps = rehearse(key); do { G.drawing = view(); n++; } while (!steps.next().done); G.drawing = null; return n; };

test('all of it is drawn, with a stop after each thing', (t) => {
  t.mock.method(console, 'error', () => {});
  assert.ok(run('farm-Spring') > all.length);
  assert.deepEqual(seen, all);
});
test('once a map and season, and again when another farm is loaded', () => {
  run('farm-Spring'); assert.deepEqual(seen, []);
  run('farm-Summer'); assert.deepEqual(seen, all);
  emit('game:reset');
  run('farm-Spring'); assert.deepEqual(seen, all);
});
