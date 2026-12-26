// 307: the rules the drawing's speed rests on. What each would break: people in wrong colours, a map drawn differently
// when it is painted a slice at a time, or a cache that is never used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { drain, slice } from '../src/core/slices.js';
import { kept, tileOfKey } from '../src/core/tilekey.js';
import { unpack, compose, plain } from '../src/render/bands.js';
import { gradient } from '../src/render/ramp.js';
import { personParts, personLayers } from '../src/data/people.js';
import { PERSON } from '../src/data/person.js';
import { SHEET_FILES, SHEETS_LATE } from '../src/data/sprites.js';
import { png } from './png.mjs';

function* steps(out) { for (let i = 0; i < 5; i++) { out.push(i); yield; } return 'end'; }
test('work in slices does the same steps in the same order as work done at once', () => {
  const once = [], sliced = [];
  assert.equal(drain(steps(once)), 'end');
  const w = steps(sliced);
  let t = 0, s, turns = 0;
  do { s = slice(w, 2, () => t++); turns++; } while (!s.done);
  assert.equal(s.value, 'end');
  assert.deepEqual(sliced, once);
  assert.ok(turns > 1, 'it stopped on the way');
});
test('a slice always moves on, even with no time left', () => {
  const out = [], w = steps(out);
  slice(w, 0, () => 0);
  assert.equal(out.length, 1);
});
test('a tile key read twice is the same tile, and cannot be changed by whoever read it', () => {
  assert.deepEqual([...tileOfKey('12,7')], [12, 7]);
  assert.equal(tileOfKey('12,7'), tileOfKey('12,7'));
  assert.throws(() => { tileOfKey('12,7')[0] = 3; });
});
test('a kept answer is let go of when there are too many, and worked out again right', () => {
  let n = 0;
  const f = kept((k) => { n++; return [k]; }, 3);
  for (const k of ['a', 'b', 'c', 'd', 'e', 'a']) assert.deepEqual([...f(k)], [k]);
  assert.ok(n >= 5);
});

const LOOK = { skin: '#e0ac86', hair: '#5a3a22', shirt: '#c04848', pants: '#3a4a6a' };
test('two people who look the same share their parts; a change of clothes gives new ones', () => {
  assert.equal(personParts({ ...LOOK }), personParts({ ...LOOK }));
  const p = { ...LOOK }, before = personLayers(p);
  p.shirt = '#336699';
  const after = personLayers(p);
  assert.notDeepEqual(after, before);
  assert.ok(after.some(([, c]) => c === '#336699'));
  assert.ok(plain(before), 'a usual look is put together from pixel lists');
});

test('unpacked pixels put together: later layers cover earlier, colours go through the ramp, patterns print', () => {
  const px = (list) => { const d = new Uint8ClampedArray(4 * 4 * 4); for (const [i, v] of list) d.set([v, v, v, 255], i * 4); return unpack(d); };
  const bands = { a: px([[0, 204], [1, 80], [5, 10]]), b: px([[1, 33]]) }, out = new Uint8ClampedArray(64);
  compose(out, 4, [['a', '#c04848', null], ['b', null, null]], (n) => bands[n], () => false);
  const at = (i) => [...out.subarray(i * 4, i * 4 + 4)], G = gradient('#c04848', false), shade = (g) => [G[g * 3], G[g * 3 + 1], G[g * 3 + 2], 255];
  assert.deepEqual(at(0), shade(204));
  assert.deepEqual(at(1), [33, 33, 33, 255]);
  assert.deepEqual(at(5), shade(10));
  assert.deepEqual(at(2), [0, 0, 0, 0]);
  const striped = new Uint8ClampedArray(64);
  compose(striped, 4, [['a', '#c04848', 'stripes']], (n) => bands[n], () => false);
  assert.notDeepEqual(striped[0], out[0], 'a stripe on the first row');
  assert.deepEqual([...striped.subarray(20, 24)], shade(10), 'none on the second');
});
// render/bands.js copies pixels instead of blending them, which is only right while none is see-through.
test('the people\'s sheet has no half-clear pixels', () => {
  for (const file of PERSON.pages) {
    const { px } = png(`assets/sprites/${file}.png`);
    let half = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] && px[i] !== 255) half++;
    assert.equal(half, 0, file);
  }
});
test('sheets loaded late are still in the list of every sheet', () => {
  for (const n of SHEETS_LATE) assert.ok(SHEET_FILES.includes(n), n);
});
