// 304c: the falls' rock (data/falls.js) and the ground things stand on (render/ground.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS } from '../src/data/maps.js';
import { TILE, SOLID } from '../src/data/tiles.js';
import { WATERFALLS, ROCKS, ROCK_SHEET, WATER_SHEET } from '../src/data/falls.js';
import { groundAt, groundOf } from '../src/render/ground.js';
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { emit } from '../src/core/events.js';
import '../src/systems/areas.js';
import { freeShutIn, blocked, BOX } from '../src/systems/world.js';

const at = (id, x, y) => groundAt(MAPS[id], x, y, id);
const size = (name) => { const b = readFileSync(new URL(`../assets/sprites/${name}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('every fall drops into water, between rock nobody walks through', () => {
  for (const [id, list] of Object.entries(WATERFALLS)) for (const f of list) {
    const g = MAPS[id].grid;
    assert.ok(ROCKS[f.rock], f.rock);
    for (let x = f.x; x < f.x + f.w; x++) assert.equal(g[f.y + f.h][x], TILE.water, `${id}: water at its foot`);
    for (let y = 0; y < f.h; y++) for (const x of [f.x - 1, f.x + f.w]) assert.ok(SOLID.has(g[f.y + y][x]), `${id} ${x},${f.y + y}`);
  }
});

test('the falls\' sheets are the size their data says', () => {
  assert.deepEqual(size(ROCK_SHEET.sheet), [ROCK_SHEET.w * 4, ROCK_SHEET.h * 2]);
  const F = WATER_SHEET.foam;
  assert.deepEqual(size(WATER_SHEET.sheet), [Math.max(WATER_SHEET.w * 4, F.w * F.frames), F.y + F.h * 2]);
});

test('a thing out in the open stands on the ground round it, not on a square of its own', () => {
  for (const [x, y] of [[32, 24], [38, 24], [29, 27], [6, 42]]) { assert.equal(groundOf(MAPS.briarwild, MAPS.briarwild.grid[y][x]), 'grass'); assert.equal(at('briarwild', x, y), 'path', `briarwild ${x},${y}`); }
  assert.equal(at('beach', 37, 6), 'sand'); assert.equal(at('island', 18, 24), 'sand');
  for (const [id, m] of Object.entries(MAPS)) if (!m.base && !m.plan) m.grid.forEach((row, y) => row.forEach((t, x) => {
    if (!SOLID.has(t) || t === TILE.water || groundOf(m, t) === 'water') return;
    const round = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => m.grid[y + b]?.[x + a]);
    if (round.every((u) => u === TILE.path)) assert.notEqual(at(id, x, y), 'grass', `${id} ${x},${y}: a green square on a path`);
  }));
});

test('things along a lane and in the corner of a lawn keep their grass', () => {
  for (const [x, y] of [[21, 15], [35, 21], [6, 3], [3, 7]]) assert.equal(at('town', x, y), 'grass', `town ${x},${y}`);
});

test('a save with forage where the rock stands now loads without it, and keeps the rest', () => {
  const S = (G.S = newState());
  S.areaForageDay = S.day; S.areaForage = { mountain: [{ x: 5, y: 1, type: 'bluebell' }, { x: 14, y: 12, type: 'bluebell' }], beach: [{ x: 1, y: 1, type: 'bluebell', pool: true }] };
  emit('game:loaded');
  assert.deepEqual(S.areaForage.mountain.map((f) => [f.x, f.y]), [[14, 12]]); assert.equal(S.areaForage.beach.length, 1);
});

test('a farmer saved inside the new rock is set down beside it, and one who can step out is left alone', () => {
  const at = (map, x, y) => ({ map, x: x * 16 + 8, y: y * 16 + 12 });
  for (const [map, x, y] of [['mountain', 5, 1], ['mountain', 10, 1], ['grove', 4, 1], ['grove', 5, 2]]) {
    const p = at(map, x, y); assert.ok(freeShutIn(p), `${map} ${x},${y}`); assert.ok(!blocked(p.x, p.y, BOX, map));
  }
  for (const p of [at('mountain', 4, 2), at('mountain', 14, 11), at('farm', 10, 10)]) assert.equal(freeShutIn(p), false);
});
