// Roadmap 277: the Dunes' landmarks are pictures (data/dunesLand.js MARKS): every cell the game asks for is on its
// picture, and each landmark is painted over the tiles that stop you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { DUNES as D, DISC_KEYS } from '../src/data/dunes.js';
import { MARKS } from '../src/data/dunesLand.js';
import { columnOf } from '../src/render/dunesMarks.js';
import { PIECE_PICK } from '../src/render/tiles.js';

const sizeOf = (name) => { const b = readFileSync(new URL(`../assets/sprites/${name}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const CELLS = { gate: 2, discs: 3, ruins: 6, ribs: 10, skull: 2, spine: 3, sisters: 3, rest: 1, wagon: 4, mirror: 4, eye: 2, glass: 2, well: 2, door: 3, chest: 2, stair: 1, plaque: 1, hoard: 2 };

test('every cell of every landmark is on its picture, its foot inside it', () => {
  assert.deepEqual(Object.keys(MARKS).sort(), Object.keys(CELLS).sort());
  for (const [k, n] of Object.entries(CELLS)) {
    const M = MARKS[k], [w, h] = sizeOf(M.sheet);
    assert.ok((M.x || 0) + n * M.w <= w && (M.y || 0) + M.h <= h, `${k}: ${n} cells fit ${w} x ${h}`);
    assert.ok(M.foot[0] < M.w && M.foot[1] < M.h, `${k}: its foot`);
  }
  assert.equal(MARKS.ribs.each * 2, CELLS.ribs); assert.equal(D.ribs.bones.length, MARKS.ribs.each);
});
test('each disc has a face and a socket of its own', () => {
  assert.deepEqual([...MARKS.discs.order].sort(), [...DISC_KEYS].sort()); assert.equal(MARKS.gate.sockets.length, DISC_KEYS.length);
});
test('columns use only their own cells, and no kind stands twice in a row in the open', () => {
  for (let i = 0; i < 20; i++) { assert.ok(columnOf(i, true) >= 4 && columnOf(i, true) < CELLS.ruins); assert.ok(columnOf(i, false) < 4); assert.notEqual(columnOf(i, false), columnOf(i + 1, false)); }
});
test('the skull stops you where it is painted, and the old masonry is drawn once', () => {
  for (const [x, y] of D.ribs.skull) assert.equal(MAPS.desert.grid[y][x], TILE.beastSkull);
  for (const [x, y] of D.ribs.spine) assert.equal(MAPS.desert.grid[y][x], TILE.grass, 'the backbone lies on open ground');
  for (const t of [TILE.duneRuin, TILE.restStone, TILE.sunGate, TILE.rib, TILE.beastSkull, TILE.wagon]) assert.deepEqual(PIECE_PICK[t](3, 3, {}), []);
});
