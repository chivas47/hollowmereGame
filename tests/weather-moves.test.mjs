// 134e: moving like people in the weather. Pace by weather, evening and person; cover under trees on open ground;
// the sweeping hour only the morning after a storm, at a tile beside the door; yesterday's weather kept in the save;
// snowballs only between children close together, on an arc that lands where it was aimed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, SOLID } from '../src/data/maps.js';
import { NPCS } from '../src/data/npcs.js';
import { PACE, SWEEP, SNOWBALL } from '../src/data/weatherMoves.js';
import { paceOf, coverReason, coverOn, coverNear, coverHere, sweepBlock } from '../src/systems/weatherMoves.js';
import { snowPair, arcAt } from '../src/systems/snowballs.js';
import { newState, merge } from '../src/core/state.js';

const open = (map, [x, y]) => { const t = MAPS[map].grid[y]?.[x]; return t !== undefined && !SOLID.has(t); };

test('pace: quicker in rain and a storm, careful in snow, a stroll on a fine evening; elders slower, Pip quicker', () => {
  assert.equal(paceOf('lio', 'sun', 10), 1);
  assert.ok(paceOf('lio', 'rain', 10) > 1 && paceOf('lio', 'storm', 10) > paceOf('lio', 'rain', 10));
  assert.ok(paceOf('lio', 'snow', 10) < 1);
  assert.ok(paceOf('lio', 'sun', 19) < 1 && paceOf('lio', 'rain', 19) > 1);
  assert.ok(paceOf('hester', 'sun', 10) < 1 && paceOf('pip', 'sun', 10) > 1);
  for (const id of Object.keys(PACE.people)) assert.ok(NPCS.some((n) => n.id === id), id);
  // nobody is so slow they cannot keep their day (week.test walks it): the slowest walk is at least 0.65
  for (const id of Object.keys(PACE.people)) for (const w of ['sun', 'rain', 'storm', 'snow']) assert.ok(paceOf(id, w, 20) >= 0.65, `${id} ${w}`);
});

test('cover: rain on a wet day, shade on a summer afternoon only, nothing otherwise', () => {
  assert.equal(coverReason('rain', 'Spring', 10), 'rain');
  assert.equal(coverReason('storm', 'Fall', 10), 'rain');
  assert.equal(coverReason('sun', 'Summer', 13), 'shade');
  assert.equal(coverReason('sun', 'Summer', 18), null);
  assert.equal(coverReason('sun', 'Spring', 13), null);
  assert.equal(coverReason('snow', 'Winter', 13), null);
});

test('cover spots are open ground right below a tree, and the nearest free one is found and passed over when taken', () => {
  const spots = coverOn('village');
  assert.ok(spots.length > 0);
  for (const s of spots) { assert.ok(open('village', s), `${s}`); assert.equal(MAPS.village.grid[s[1] - 1][s[0]], 'T'); }
  const [x, y] = spots[0], a = coverNear('village', [x + 1, y], new Set());
  assert.ok(a);
  const b = coverNear('village', [x + 1, y], new Set([`${a[0]},${a[1]}`]));
  assert.ok(!b || `${b}` !== `${a}`);
  assert.equal(coverHere('nell', 4, 2, 'rain'), coverHere('nell', 4, 2, 'rain'), 'seeded: the same after a reload');
});

test('sweeping: only the morning after a storm, an hour, on open ground beside their door', () => {
  for (const [id, [map, tile]] of Object.entries(SWEEP.who)) {
    assert.ok(NPCS.some((n) => n.id === id), id);
    assert.equal(sweepBlock(id, 'sun'), null);
    assert.equal(sweepBlock(id, 'rain'), null);
    const b = sweepBlock(id, 'storm');
    assert.equal(b.to - b.from, 60);
    assert.equal(b.does, 'broom');
    assert.ok(open(map, tile), `${id} at ${map} ${tile}`);
  }
  assert.equal(sweepBlock('pip', 'storm'), null);
});

test('yesterday\'s weather is saved: new games start on sun and an old save without it loads as sun', () => {
  assert.equal(newState().lastWeather, 'sun');
  const old = merge({ day: 9, gold: 10, v: 6 });
  assert.equal(old.lastWeather, 'sun');
  assert.equal(merge({ ...old, lastWeather: 'storm' }).lastWeather, 'storm');
});

test('snowballs: only between children on one map within range, on an arc that ends where it was aimed', () => {
  const kid = (map, tx, ty) => ({ map, tx, ty });
  assert.equal(snowPair([kid('village', 1, 1), kid('town', 1, 1)]), null);
  assert.equal(snowPair([kid('village', 1, 1), kid('village', 1 + SNOWBALL.range + 1, 1)]), null);
  assert.ok(snowPair([kid('village', 1, 1), kid('village', 4, 2)]));
  const b = { x0: 0, y0: 0, x1: 40, y1: 10 };
  assert.deepEqual(arcAt(b, 0), { x: 0, y: 0 });
  const end = arcAt(b, 1);
  assert.ok(Math.abs(end.x - 40) < 1e-9 && Math.abs(end.y - 10) < 1e-9);
  assert.ok(arcAt(b, 0.5).y < 5, 'up in the air at the middle');
});
