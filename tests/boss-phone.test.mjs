// 324: boss fights on a phone: one arrival line, the time late at night, and each hint once over a short phone's field.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on } from '../src/core/events.js';
import { ZONES } from '../src/data/zones.js';
import { MAPS } from '../src/data/maps.js';
import { sceneOf } from '../src/data/bossScenes.js';
import { enterMine } from '../src/systems/mine.js';
import { hintLine, lateTime } from '../src/ui/bossLine.js';
import '../src/systems/lairs.js';
import { freshFarm } from './setup.mjs';

const said = []; on('toast', (m) => said.push(m));
const lairs = Object.entries(ZONES).flatMap(([zone, Z]) => (Z.bands?.list || []).filter((b) => b.guardian).map((b) => [zone, b]));

test('arriving at a guardian, its own line is the only one, even when the lair is the first floor of a visit', () => {
  assert.ok(lairs.length >= 8);
  for (const [zone, band] of lairs) {
    freshFarm();
    G.S.cutscenes[sceneOf(band.guardian.kind)] = 1;   // met before, so no scene tells it instead
    enterMine(1, zone); said.length = 0;
    enterMine(band.to, zone);
    assert.deepEqual(said, [band.guardian.arrive], band.guardian.kind);
  }
});

test('any other floor still says its name', () => {
  freshFarm(); said.length = 0; enterMine(2);
  assert.ok(said.includes(MAPS.mine.name));
});

test('the panel tells the time from midnight only', () => {
  assert.equal(lateTime(23 * 60 + 50), '');
  assert.equal(lateTime(24 * 60), '12:00 am');
  assert.equal(lateTime(25 * 60 + 30), '1:30 am');
});

test('each hint shows once a fight for a few seconds, after the name; a tap brings back the last', () => {
  const L = hintLine(), F = { m: {}, hint: 'cut a root' }, run = (secs, wait) => { let out; for (let t = 0; t < secs; t += 0.1) out = L.step(F, 0.1, wait); return out; };
  assert.equal(run(3, true), '', 'its name is up');
  assert.equal(run(4), 'cut a root');
  assert.equal(run(4), '', 'gone');
  F.hint = 'it digs twice'; assert.equal(run(1), 'it digs twice');
  F.hint = 'cut a root'; run(7); assert.equal(run(0.1), '', 'seen before');
  L.again(); assert.equal(run(1), 'cut a root');
  L.step(null, 0.1); F.m = {}; assert.equal(run(1), 'cut a root', 'a new fight');
});
