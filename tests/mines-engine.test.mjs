// Roadmap 121d: the mines' engine. Zones as data (data/zones.js), one table of how mine tiles stand for routes
// (data/mineTiles.js), floor types as registered modules (systems/floorTypes.js, systems/floortypes/), chests as a
// registry (systems/treasure.js), and the rules every floor keeps whatever its type.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { ZONES, zoneOf } from '../src/data/zones.js';
import { MINE_TILES, tileKind } from '../src/data/mineTiles.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { BANDS, bandOf } from '../src/data/hollow.js';
import { distances, standOn } from '../src/systems/hollowGen.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { openChest } from '../src/systems/treasure.js';
import { floorTypes, defineFloor } from '../src/systems/floorTypes.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = () => { freshFarm(); G.S.day = 3; };

test('every zone is complete, and builds a floor', () => {
  for (const [id, z] of Object.entries(ZONES)) {
    for (const k of ['name', 'eff', 'salt', 'walls', 'rocks', 'rock', 'doors', 'deepest']) assert.ok(z[k] !== undefined, `${id}.${k}`);
    go(); enterMine(3, id);
    assert.equal(MINE.zone, id);
    assert.ok(MAPS.mine.grid.flat().includes('U'), `${id}: a way back up`);
  }
  assert.equal(zoneOf('nowhere'), ZONES.hollow);
});

test('every floor type has its words and its module, with an icon; every band type belongs to a band that exists', () => {
  const T = floorTypes();
  for (const k of Object.keys(FLOORS)) { assert.ok(T[k], `${k} has a module`); assert.ok(typeof T[k].icon === 'function', `${k} has an icon`); }
  for (const k of Object.keys(T)) assert.ok(FLOORS[k], `${k} has words in data/floors.js`);
  const icons = new Set(Object.values(T).map((t) => t.icon));
  assert.equal(icons.size, Object.keys(T).length, 'each type its own icon');
  for (const [k, f] of Object.entries(FLOORS)) if (f.band) assert.ok(Object.values(ZONES).some((z) => z.bands?.list.some((b) => b.id === f.band)), `${k}: band ${f.band}`);
});

test('the tile table: objects are reached but not walked through; walls block; rocks and chests can be cleared', () => {
  assert.equal(tileKind('X'), 'wall'); assert.equal(tileKind('L'), 'object'); assert.equal(tileKind('$'), 'rock'); assert.equal(tileKind('r'), 'rock');
  assert.equal(tileKind('f'), 'floor'); assert.equal(tileKind(undefined), 'wall');
  const g = ['XXXXX', 'XfLfX', 'XXXXX'].map((r) => [...r]), d = distances(g, 1, 1);
  assert.equal(d[1][2], 1, 'the object is reached'); assert.equal(d[1][3], -1, 'but nothing beyond it');
  const h = ['XXXXXXXX', 'XffffffX', 'XXXXXXfX', 'XXXXXXfX', 'XXXXXXfX', 'XXXXXXfX', 'XXXXXXXX'].map((r) => [...r]);   // from the landing (2, 1) east, then down
  assert.equal(standOn(h, 6, 3, 'L'), false, 'standing it mid-passage would cut the rest off');
  assert.equal(h[3][6], 'f', 'so it is not placed');
  assert.equal(standOn(h, 6, 5, 'L'), true, 'at the end of the passage it cuts nothing off');
  for (const [t, k] of Object.entries(MINE_TILES)) assert.ok(['floor', 'rock', 'object', 'wall'].includes(k), t);
});

test('chests a floor type places while laying out its floor can be opened (v379\'s seam, cave and eruption chests could not)', () => {
  for (const [f, t] of [[4, 'seam'], [44, 'icefield'], [18, 'collapse'], [84, 'eruption']]) {
    go(); enterMine(f, 'hollow', t);
    const chests = Object.values(MINE.chests);
    assert.ok(chests.length >= 1, `${t}: a chest`);
    for (const c of chests) {
      assert.equal(MAPS.mine.grid[c.y][c.x], '$');
      assert.ok(openChest(c.x, c.y), `${t}: it opens`);
      assert.notEqual(MAPS.mine.grid[c.y][c.x], '$');
    }
  }
});

test('a type with its own way down always has one: if its pieces will not fit, a plain way down opens', () => {
  FLOORS.cramped = { name: 'a test floor', goal: 'none', from: { hollow: 1 }, weight: 0, reward: false, own: true };
  defineFloor('cramped', { layout() {}, ready: () => false, icon: () => {} });
  try { go(); enterMine(7, 'hollow', 'cramped'); assert.ok(MINE.exits.length >= 1, 'a way down anyway'); }
  finally { delete FLOORS.cramped; delete floorTypes().cramped; }
  // and across real floors, every type with its own way down ends up with one
  for (let day = 1; day <= 4; day++) for (const f of [6, 13, 24, 37, 44, 58, 66, 79, 84, 99, 104, 119, 133]) for (const t of offered(f, { zone: 'hollow', band: bandOf(f).id, lift: true })) {
    if (!FLOORS[t].own) continue;
    G.S.day = day; enterMine(f, 'hollow', t);
    assert.ok(MINE.exits.length || floorTypes()[t].ready?.(), `${t} on floor ${f}, day ${day}`);
  }
});

test('a caving floor\'s second ladder stands in the safe end, where the fall never reaches', () => {
  for (let day = 1; day <= 10; day++) {
    go(); G.S.day = day; enterMine(18, 'hollow', 'collapse');
    const steps = distances(MAPS.mine.grid, 2, 1), [a, b] = MINE.exits;
    if (!b) continue;
    assert.ok(Math.abs(steps[b.y][b.x] - steps[a.y][a.x]) <= FLOORS.collapse.safe + 1 || steps[b.y][b.x] >= steps[a.y][a.x] - FLOORS.collapse.safe, `day ${day}`);
  }
});

// v390 (roadmap 123a): found by tools/delve.mjs: on the Ember Vent's and the Smoke Peak's one-room floors the rock
// hiding the ladder could be walled in by lava, and the floor had no way down. In every zone it can now be reached.
test('the rock hiding the ladder can always be reached, in every zone', () => {
  for (const zone of Object.keys(ZONES)) for (let day = 1; day <= 12; day++) for (const f of [1, 3, 5, 7, 9]) {
    go(); G.S.day = day; enterMine(f, zone, 'plain');
    if (!MINE.ladder) continue;
    const [x, y] = MINE.ladder.split(',').map(Number), d = distances(MAPS.mine.grid, 2, 1);
    assert.ok(d[y][x] >= 0, `${zone} floor ${f} day ${day}: the ladder rock (${x}, ${y}) is reached`);
  }
});
