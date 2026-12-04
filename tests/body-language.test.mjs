// 134f: body language. Idles fit the hour and the person, they turn to you and wave once a day, and the benches they
// take breaks on are real benches with open ground to sit down from.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, SOLID } from '../src/data/maps.js';
import { NPCS } from '../src/data/npcs.js';
import { IDLE, IDLE_PEOPLE } from '../src/data/bodyLanguage.js';
import { idlesFor, pickIdle, tickIdle, idleOf, faceToward, nearToTurn, nearToWave, shouldWave, benchesOn, benchNear, breakHere, sitFor } from '../src/systems/bodyLanguage.js';
import { idlePose } from '../src/render/bodyLanguage.js';

const kinds = (id, h) => idlesFor(id, h).map(([k]) => k);

test('stretches in the morning, yawns at night, looks round any time', () => {
  assert.ok(kinds('bram', 7).includes('stretch') && !kinds('bram', 7).includes('yawn'));
  assert.ok(kinds('bram', 23).includes('yawn') && !kinds('bram', 23).includes('stretch'));
  assert.ok(kinds('bram', 25).includes('yawn'), 'past midnight too');
  assert.deepEqual(kinds('bram', 14).sort(), ['look', 'shift']);
});

test('only some carry a watch, and the clockmaker checks his most', () => {
  assert.ok(!kinds('bram', 14).includes('watch'));
  assert.ok(kinds('wilmot', 14).includes('watch'));
  const n = 4000, count = (id) => { let w = 0; for (let i = 0; i < n; i++) if (pickIdle(id, 14, i / n) === 'watch') w++; return w; };
  assert.ok(count('wilmot') > count('juno'));
  for (const id of Object.keys(IDLE_PEOPLE)) assert.ok(NPCS.some((d) => d.id === id), id);
});

test('an idle plays for its length while they stand still, and stops when they move', () => {
  for (let i = 0; i < 400 && !idleOf('hob'); i++) tickIdle('hob', true, 0.1, 14);
  const on = idleOf('hob');
  assert.ok(on && IDLE.kinds[on.kind], 'one starts within the gap');
  tickIdle('hob', false, 0.1, 14);
  assert.equal(idleOf('hob'), null);
});

test('a look glances one way then the other; a shift moves a pixel and back', () => {
  assert.deepEqual([idlePose('look', 0.2, 'down').dir, idlePose('look', 0.8, 'down').dir], ['left', 'right']);
  assert.equal(idlePose('shift', 0.3, 'left').dx, 1);
  assert.equal(idlePose('shift', 0.95, 'left').dx, 0);
});

test('they turn to face you when you are close', () => {
  assert.equal(faceToward({ tx: 5, ty: 5 }, { tx: 6, ty: 5 }), 'right');
  assert.equal(faceToward({ tx: 5, ty: 5 }, { tx: 5, ty: 3 }), 'up');
  assert.ok(nearToTurn({ tx: 5, ty: 5 }, { tx: 7, ty: 6 }));
  assert.ok(!nearToTurn({ tx: 5, ty: 5 }, { tx: 8, ty: 5 }));
});

test('a wave once a day, only from someone you have met and not yet talked to', () => {
  const near = nearToWave({ tx: 0, ty: 0 }, { tx: 3, ty: 2 });
  assert.ok(near);
  assert.ok(!shouldWave('w1', 10, false, near, false), 'a stranger does not wave');
  assert.ok(!shouldWave('w2', 10, true, near, true), 'already talked today');
  assert.ok(!shouldWave('w3', 10, true, false, false), 'too far');
  assert.ok(shouldWave('w4', 10, true, near, false));
  assert.ok(!shouldWave('w4', 10, true, near, false), 'once');
  assert.ok(shouldWave('w4', 11, true, near, false), 'again tomorrow');
});

test('benches are the map\'s bench tiles, each with open ground to sit down from', () => {
  assert.equal(benchesOn('village').length, 4);
  assert.equal(benchesOn('town').length, 2);
  for (const id of ['village', 'town']) for (const b of benchesOn(id)) {
    assert.ok(!SOLID.has(MAPS[id].grid[b.at[1]][b.at[0]]), `${id} ${b.tx},${b.ty}`);
    assert.equal(Math.abs(b.at[0] - b.tx) + Math.abs(b.at[1] - b.ty), 1);
  }
  const b = benchesOn('village')[0], taken = new Set([`${b.tx},${b.ty}`]);
  assert.notEqual(benchNear('village', b.at, taken), b, 'a held bench is not offered');
  assert.equal(benchNear('village', [0, 40], new Set()), null, 'out of reach');
});

test('breaks are seeded: the same stop gives the same answer after a reload, and some stops are breaks', () => {
  assert.equal(breakHere('wren', 3, '600:2'), breakHere('wren', 3, '600:2'));
  assert.equal(sitFor('wren', 3, '600:2'), sitFor('wren', 3, '600:2'));
  let yes = 0; for (let i = 0; i < 200; i++) if (breakHere('wren', 3, `600:${i}`)) yes++;
  assert.ok(yes > 30 && yes < 120, `${yes} of 200`);
});
