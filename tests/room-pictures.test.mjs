// Roadmap 304b: the farm's painted rooms (data/roomPictures.js): the pictures fit the layout, what stands in them is solid
// and in nobody's way, no tile you could build on is taken, and the daylight follows the hour and the sky.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './setup.mjs';
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { emit } from '../src/core/events.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { CAVE } from '../src/data/helpers.js';
import { SHRINE } from '../src/data/books.js';
import { ROOM_PICTURES, ROOM_SIZE, STANDS_SHEET as S, SUN_SHEET, CAVE_CORNERS, daylightAt } from '../src/data/roomPictures.js';
import { chooseCave } from '../src/systems/helpers.js';
import { standsOf } from '../src/systems/roomPictures.js';
import { stillCasters } from '../src/systems/castshadows.js';
import { outlookOf } from '../src/systems/indoors.js';
import { surfaceAt } from '../src/audio/footsteps.js';

const size = (n) => { const b = readFileSync(new URL(`../assets/sprites/${n}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const fresh = () => { G.S = newState(); emit('game:loaded'); };
// Every tile walked to from (x, y).
function reach(grid, x, y) {
  const seen = new Set([`${x},${y}`]), todo = [[x, y]];
  while (todo.length) { const [a, b] = todo.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = [a + dx, b + dy], t = grid[q[1]]?.[q[0]]; if (t && !SOLID.has(t) && !seen.has(q.join())) { seen.add(q.join()); todo.push(q); } } }
  return seen;
}

test('each room is one screen and its pictures are the size the layout says', () => {
  for (const [id, R] of Object.entries(ROOM_PICTURES)) {
    assert.deepEqual(size(R.sheet), [ROOM_SIZE.w, ROOM_SIZE.h], id);
    assert.deepEqual([MAPS[id].grid[0].length * 16, MAPS[id].grid.length * 16], [ROOM_SIZE.w, ROOM_SIZE.h], id);
    assert.ok(SUN_SHEET.rows.includes(id), id);
  }
  assert.deepEqual(size(S.sheet), [S.w * S.columns, S.h * Math.ceil(S.order.length / S.columns)]);
  assert.deepEqual(size(SUN_SHEET.sheet), [ROOM_SIZE.w, ROOM_SIZE.h * SUN_SHEET.rows.length]);
});

test('what stands is solid and drawn; every open tile, pedestal and way out can still be reached', () => {
  fresh(); G.S.cave.open = true;
  assert.ok(chooseCave('logs'));
  G.S.cave.items = { mushroom: 2 }; G.S.mastery.claimed = ['mining'];
  for (const id of Object.keys(ROOM_PICTURES)) {
    const g = MAPS[id].grid, list = standsOf(id);
    for (const [k, x, y] of list) { assert.ok(S.order.includes(k), k); assert.ok(SOLID.has(g[Math.floor(y / 16)][Math.floor(x / 16)]), `${id}: ${k}`); }
    const start = { greenhouse: [12, 14], cave: [11, 11], shrine: [11, 11], attic: [11, 9], shed: [11, 11] }[id], seen = reach(g, ...start);
    g.forEach((row, y) => row.forEach((t, x) => { if (!SOLID.has(t)) assert.ok(seen.has(`${x},${y}`), `${id} ${x},${y}`); }));
  }
  assert.equal(standsOf('cave').filter(([k]) => k === 'logFull').length, 2, 'as many logs bear as mushrooms wait');
  assert.ok(standsOf('cave').some(([k]) => k === 'crateCaps'));
  assert.deepEqual(standsOf('shrine').filter(([k]) => k.endsWith('Lit')).map(([k]) => k), ['miningLit']);
  for (const x of Object.values(SHRINE.pedestals)) { assert.equal(MAPS.shrine.grid[SHRINE.row][x], TILE.pedestal); assert.ok(!SOLID.has(MAPS.shrine.grid[SHRINE.row + 1][x])); }
});

test('nothing you could build on was taken: the beds, the attic and the shed keep every tile', () => {
  const count = (id, t) => MAPS[id].grid.flat().filter((q) => q === t).length;
  assert.equal(count('greenhouse', TILE.grass), 21 * 6); assert.equal(count('attic', TILE.boards), 16 * 7); assert.equal(count('shed', TILE.boards), 16 * 9);
});

test('the mushroom logs stand only once chosen, and not on another farm', () => {
  fresh(); G.S.cave.open = true;
  const at = () => CAVE.logs.at.every(([x, y]) => SOLID.has(MAPS.cave.grid[y][x]) && SOLID.has(MAPS.cave.grid[y][x + 1]));
  assert.ok(!at()); chooseCave('logs'); assert.ok(at());
  assert.equal(CAVE.logs.at.length, CAVE.logs.count);
  fresh(); assert.ok(!at(), 'a farm that has not chosen has a clear floor');
  G.S.cave.open = true; chooseCave('bats'); assert.ok(!at());
  assert.equal(standsOf('cave').filter(([k]) => /^bat/.test(k)).length, 5);
  for (const [x, y] of CAVE_CORNERS) assert.equal(MAPS.cave.grid[y][x], TILE.caveWall);
});

test('daylight rises, sets and is dulled by the sky; the windows know the season', () => {
  assert.equal(daylightAt(360, 'sun'), 0); assert.equal(daylightAt(720, 'sun'), 1); assert.equal(daylightAt(1200, 'sun'), 0); assert.equal(daylightAt(1500, 'sun'), 0);
  assert.ok(daylightAt(720, 'rain') < daylightAt(720, 'snow') && daylightAt(720, 'rain') > 0);
  const o = outlookOf('attic', { day: 1, weather: 'snow' });
  assert.ok(o.own && o.snowing); assert.ok(outlookOf('shed', { day: 1, weather: 'snow' }).snowing);
  assert.equal(surfaceAt('greenhouse', 5, 12), 'stone'); assert.equal(surfaceAt('cave', 11, 8), 'path'); assert.equal(surfaceAt('shed', 11, 8), 'wood');
});

test('what stands in a room throws a kept shadow, worked out once, and the logs bring theirs', () => {
  fresh(); G.S.cave.open = true;
  const n = stillCasters('cave').length;
  assert.equal(stillCasters('shrine').length, 12); assert.equal(stillCasters('shrine'), stillCasters('shrine'), 'the same list, not made again');
  chooseCave('logs');
  assert.equal(stillCasters('cave').length, n + CAVE.logs.count);
  for (const s of [...stillCasters('shrine'), ...stillCasters('cave')]) for (const k of ['x', 'y', 'w', 'h', 'sw', 'sh']) assert.ok(Number.isFinite(s[k]), k);
});
