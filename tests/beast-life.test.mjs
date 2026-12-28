// Roadmap 318: how a tame animal passes the time (systems/beastLife.js). What a player would notice breaking: legs that
// slide or freeze, an animal that ignores you, one that lies down and then glides off, none asleep at night; and it
// must never touch Math.random, or every seeded run of the balance bot would change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newLife, live, frameOf } from '../src/systems/beastLife.js';
import { BEASTS, FRAMES, LIFE } from '../src/data/beasts.js';
import '../src/systems/cat.js';
import { freshFarm } from './setup.mjs';
import { penOf, penPoint, apart } from '../src/systems/livestock.js';
import { solidAt } from '../src/systems/world.js';

const share = (what, opts) => { let n = 0, all = 0; for (let i = 1; i <= 40; i++) { const a = newLife(i); for (let t = 0; t < 60; t += 0.1) { live(a, 'cow', 0.1, opts); all++; if (a.does === what) n++; } } return n / all; };

test('it walks by the ground it covers, one beat a stride, whatever the frame rate', () => {
  const beats = (px) => { const a = newLife(1), out = []; for (let d = 0; d < 40; d += px) { live(a, 'cow', 0.016, { moved: px }); out.push(frameOf(a, 'cow')); } return out.filter((f, i) => f !== out[i - 1]); };
  assert.deepEqual(beats(0.125).slice(0, 6), [1, 2, 3, 4, 1, 2]);
  assert.deepEqual(beats(0.5).slice(0, 6), [1, 2, 3, 4, 1, 2]);
});

test('it stops walking when it stops, and looks at you when you come near', () => {
  const a = newLife(3);
  live(a, 'sheep', 0.1, { moved: 1 }); live(a, 'sheep', 0.1);
  assert.notEqual(a.does, 'walk');
  live(a, 'sheep', 0.1, { moved: 1 }); live(a, 'sheep', 0.1, { near: true });
  assert.equal(frameOf(a, 'sheep'), FRAMES.look);
});

test('it lies down only when it has time to, and mostly rests late', () => {
  assert.equal(share('rest', { wait: LIFE.settle - 1 }), 0);
  assert.ok(share('rest', { time: LIFE.late.from }) > share('rest', { time: 12 * 60 }) + 0.1);
});

test('every kind has a frame for everything it does, and none of it rolls the game\'s dice', () => {
  const real = Math.random; Math.random = () => assert.fail('Math.random used');
  try {
    for (const k of Object.keys(BEASTS)) { const a = newLife(); for (let t = 0; t < 120; t += 0.1) { live(a, k, 0.1); assert.ok(Number.isInteger(frameOf(a, k)), `${k} ${a.does}`); } }
  } finally { Math.random = real; }
});

// Each place is the best of a few tries, so now and then two stand a little closer: many herds, on dice of their own, so
// the answer is the same every run. (One herd on the game's dice failed about one run in fifty.)
test('a full barn spreads out instead of standing in a heap', () => {
  freshFarm();
  const pen = penOf('barn'), closest = [], real = Math.random;
  let seed = 318;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  try {
    for (let n = 0; n < 200; n++) {
      const herd = [];
      for (let i = 0; i < 12; i++) { const p = penPoint(pen), a = { ...p, life: newLife(n * 12 + i + 1) }, at = apart(pen, p, a, herd); herd.push({ ...a, ...at, tx: at.x, ty: at.y }); }
      closest.push(Math.min(...herd.flatMap((a, i) => herd.slice(0, i).map((b) => Math.hypot(a.x - b.x, a.y - b.y)))));
      for (const a of herd) assert.equal(solidAt(a.x, a.y - 2, 'farm'), false, 'on open ground');
    }
  } finally { Math.random = real; }
  const roomy = closest.filter((d) => d >= 8).length / closest.length;
  assert.ok(roomy >= 0.95, `room between them in nearly every herd (${roomy})`);
  assert.ok(Math.min(...closest) >= 5, `never two on one spot (${Math.min(...closest).toFixed(1)} px)`);
});
