// 134f: body language. Idles fit the hour and the person, they turn to you and wave once a day, and the benches they
// take breaks on are real benches with open ground to sit down from.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, SOLID } from '../src/data/maps.js';
import { NPCS } from '../src/data/npcs.js';
import { IDLE, IDLE_WEIGHTS, SHIFT } from '../src/data/bodyLanguage.js';
import { PERSONALITY } from '../src/data/personality.js';
import { idlesFor, pickIdle, tickIdle, idleOf, leanOf, breathOf, faceToward, nearToTurn, nearToWave, shouldWave, benchesOn, benchNear, breakHere, sitFor } from '../src/systems/bodyLanguage.js';
import { idlePose, waveAct, standing } from '../src/render/bodyLanguage.js';
import { PERSON } from '../src/data/person.js';   // 183f: the sheet the game draws

const kinds = (id, h, ctx) => idlesFor(id, h, ctx).map(([k]) => k);

test('stretches in the morning, yawns at night, looks round any time', () => {
  assert.ok(kinds('bram', 7).includes('stretch') && !kinds('bram', 7).includes('yawn'));
  assert.ok(kinds('bram', 23).includes('yawn') && !kinds('bram', 23).includes('stretch'));
  assert.ok(kinds('bram', 25).includes('yawn'), 'past midnight too');
  assert.deepEqual(kinds('bram', 14).sort(), ['look', 'rock', 'scratch', 'tap', 'whistle'], 'a mild afternoon: no weather idles (180h: whistle, tap)');
});

test('they feel the weather: a shiver in the cold, stamping in snow, fanning on a hot afternoon; a yawn any time when tired', () => {
  assert.ok(kinds('bram', 14, { cold: true }).includes('shiver') && !kinds('bram', 14).includes('shiver'));
  assert.ok(kinds('bram', 14, { snow: true }).includes('stamp') && !kinds('bram', 14, { cold: true }).includes('stamp'));
  assert.ok(kinds('bram', 14, { hot: true }).includes('fan') && !kinds('bram', 14).includes('fan'));
  assert.ok(kinds('bram', 14, { tired: true }).includes('yawn') && !kinds('bram', 14).includes('yawn'));
  assert.ok(!kinds('bram', 7, { not: ['stretch'] }).includes('stretch'), 'left out when asked');
  for (const k of Object.keys(IDLE.kinds)) assert.ok(IDLE_WEIGHTS[k] > 0 || Object.values(PERSONALITY).some((p) => p.idle?.[k] > 0), `${k} comes up for someone`);
});

test('still, but alive: breathing out of step, the weight from foot to foot, the feet never move', () => {
  for (const seed of [0, 1, 7]) {
    const out = [...Array(200).keys()].map((i) => breathOf(seed, i * 0.05)).filter(Boolean).length;
    assert.ok(out > 40 && out < 130, `breathes out part of the time (${out} of 200)`);
  }
  const at = (seed) => [...Array(40).keys()].map((i) => breathOf(seed, i * 0.2)).join('');
  assert.notEqual(at(0), at(1), 'two neighbours do not breathe in step');
  tickIdle('pell', false, 0.1, 14);
  const leans = new Set();
  for (let i = 0; i < 400; i++) { tickIdle('pell', true, 0.1, 14); leans.add(leanOf('pell')); }
  assert.ok(leans.has(-1) && leans.has(1), 'over one foot, then the other');
  for (let i = 0; i < 25; i++) tickIdle('wren', true, 0.1, 14);
  assert.equal(leanOf('wren'), 0, `square for the first ${SHIFT.after} s`);
  tickIdle('pell', false, 0.1, 14);
  assert.equal(leanOf('pell'), 0, 'square again on moving');
  for (const k of Object.keys(IDLE.kinds)) for (const d of ['down', 'up', 'left', 'right']) for (let t = 0; t <= 1; t += 0.05) {
    const p = idlePose(k, t, d);
    assert.ok(p.dx === 0 && [0, 1].includes(p.rise) && [0, 1, 3].includes(p.step) && [0, 1].includes(p.tilt), `${k} ${d} at ${t}: the feet stay put`);
    if (p.act) assert.ok(Number.isInteger(PERSON.poses[p.act]?.[p.dir]), `${k}: ${p.act} ${p.dir} is on the sheet`);
    if (p.step) assert.ok(p.dir === 'down' || p.dir === 'up', 'a stamp from the side is on the toes, not a stride');
  }
  assert.ok([0.2, 0.3, 0.7].some((t) => idlePose('rock', t, 'down').rise), 'up on the toes');
  assert.deepEqual(standing({ rise: 1 }, 1, 1), { rise: 1 }, 'on the toes nothing else moves');
  assert.deepEqual(standing(idlePose('yawn', 0.5, 'down'), 0, 1).upper, { x: 0, y: -1 }, 'a yawn tips the head back');
  const frames = (k) => new Set([...Array(40).keys()].map((i) => idlePose(k, 0.1 + i / 50, 'down').act));
  assert.deepEqual([...frames('scratch')].sort(), ['scratch', 'scratch2'], 'scratching: the hand up and down');
  assert.deepEqual([...frames('fan')].sort(), ['fan', 'fan2'], 'fanning: at the cheek and flicked out');
  assert.deepEqual([...frames('shiver')].sort(), ['hug', 'hug2'], 'arms round, rubbing');
  assert.equal(idlePose('fan', 0.5, 'left').dir, 'left', 'fanning has a side view');
});

test('the idle poses are real frames: an arm moved on the person sheet, for adults and children', () => {
  for (const k of ['scratch', 'scratch2', 'fan', 'fan2', 'hug', 'hug2']) for (const d of ['down', 'up', 'left', 'right']) assert.ok(Number.isInteger(PERSON.poses[k][d]), `${k} ${d}`);
  const all = Object.values(PERSON.poses).flatMap((p) => Object.values(p));
  assert.equal(new Set(all).size, all.length, 'every pose frame its own column');
  assert.ok(Math.max(...all) < PERSON.columns);
});

test('only some carry a watch, and the clockmaker checks his most', () => {
  assert.ok(!kinds('bram', 14).includes('watch'));
  assert.ok(kinds('wilmot', 14).includes('watch'));
  const n = 4000, count = (id) => { let w = 0; for (let i = 0; i < n; i++) if (pickIdle(id, 14, i / n) === 'watch') w++; return w; };
  assert.ok(count('wilmot') > count('juno'));
  for (const [id, p] of Object.entries(PERSONALITY)) for (const k of Object.keys(p.idle || {})) assert.ok(IDLE.kinds[k], `${id} ${k}`);
});

test('an idle plays for its length while they stand still, and stops when they move', () => {
  for (let i = 0; i < 400 && !idleOf('hob'); i++) tickIdle('hob', true, 0.1, 14);
  const on = idleOf('hob');
  assert.ok(on && IDLE.kinds[on.kind], 'one starts within the gap');
  tickIdle('hob', false, 0.1, 14);
  assert.equal(idleOf('hob'), null);
});

test('a look glances one way then the other; a stretch and a watch are sheet poses, the feet never slide', () => {
  assert.deepEqual([idlePose('look', 0.2, 'down').dir, idlePose('look', 0.8, 'down').dir], ['left', 'right']);
  assert.equal(idlePose('stretch', 0.5, 'right').dir, 'down', 'they turn to you to stretch');
  assert.equal(idlePose('stretch', 0.5, 'down').act, 'stretch');
  assert.equal(idlePose('stretch', 0.02, 'down').act, null, 'a beat before the arms go up');
  assert.equal(idlePose('watch', 0.5, 'left').act, 'watch');
  for (const k of Object.keys(IDLE.kinds)) for (const t of [0.1, 0.5, 0.9]) assert.equal(idlePose(k, t, 'down').dx, 0, k);
  for (const k of ['stretch', 'watch', 'hathold', 'wave', 'wave2', 'umbrella']) for (const d of ['down', 'up', 'left', 'right']) assert.ok(Number.isInteger(PERSON.poses[k][d]), `${k} ${d}`);
});

test('a raised arm is no longer than a hanging one (the sheet\'s poses move the arm, they do not add one)', () => {
  // 183f: measured from the shoulder (the collar row above the hanging hand), so it holds at any sheet's size
  const [hx, hy] = PERSON.hands.adult.down[0][1], shoulder = PERSON.anchors.shoulders - PERSON.h;
  const [ux, uy] = PERSON.poseHands.umbrella.down;
  assert.ok(Math.abs(uy - shoulder) + Math.abs(ux - hx) <= Math.abs(hy - shoulder), 'the umbrella hand is a bent arm away, no further from the shoulder');
  assert.equal(waveAct(0.05), 'wave'); assert.equal(waveAct(0.15), 'wave2');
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
  assert.equal(benchesOn('village').length, 8);   // 353: two seats to a bench
  assert.equal(benchesOn('town').length, 18);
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
