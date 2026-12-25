// Roadmap 278: the Sun Vault's painted rooms (render/sunVault.js) and what the sun is sent by (systems/sunPieces.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { DUNES as D, VAULT as V } from '../src/data/dunes.js';
import { ROOMS } from '../src/data/dunesLand.js';
import { WALL_FACE } from '../src/data/caveHeight.js';
import { edgesAt } from '../src/render/sunVault.js';
import { piecesOf } from '../src/systems/sunPieces.js';

const png = readFileSync(new URL('../assets/sprites/dunes-vault.png', import.meta.url)), [W, H] = [png.readUInt32BE(16), png.readUInt32BE(20)];

test('a painted room\'s parts are on its picture, and its faces are as tall as every cave\'s', () => {
  const R = ROOMS.sun;
  assert.ok(R.floor.size % 16 === 0 && R.wall.w % 16 === 0 && R.medal.x + R.medal.size <= W && R.edge.x + 8 * 16 <= W && R.edge.y + 16 <= H);
  assert.equal(R.wall.tall.h, WALL_FACE.tall); assert.equal(R.wall.thin.h, WALL_FACE.thin); assert.ok(R.wall.thin.y + R.wall.thin.h <= H);
  for (const id of Object.keys(R.medals)) assert.equal(MAPS[id].theme, 'sun');
});
test('the border follows the walls and turns where one only touches a corner', () => {
  const at = (rows) => edgesAt((x, y) => rows[y]?.[x] === '#', 1, 1, 3).map((e) => e.n);
  assert.deepEqual(at(['...', '...', '...']), []); assert.deepEqual(at(['###', '#..', '#..']), [0, 2]);
  assert.deepEqual(at(['#..', '...', '...']), [4]); assert.deepEqual(at(['..#', '#..', '...']), [2, 5]);
  const [n] = edgesAt((x, y) => y === 0 || x === 0, 1, 1, 3); assert.equal(n.x0, 3, 'a side stops where the other begins');
});
test('every mirror, eye and chest is drawn once, a mirror by its turn', () => {
  const grid = MAPS.sunvault.grid, list = piecesOf(grid, true), of = (k) => list.filter((p) => p.k === k);
  assert.equal(of('mirror').length, V.mirrors.length); assert.equal(of('eye').length, 3); assert.equal(of('chest').length, 3); assert.equal(of('well').length, 1); assert.equal(of('plaque').length, 1);
  for (const p of of('mirror')) { const [x, y] = p.at.split(',').map(Number); assert.equal(p.n, grid[y][x] === TILE.sunMirrorTurned ? 1 : 0); }
  assert.deepEqual(of('door').map((p) => p.n).sort(), [0, 1, 2, 2], 'a wide door in two halves, and two narrow ones');
  const out = piecesOf(MAPS.desert.grid, false); assert.equal(out.filter((p) => p.k === 'mirror').length, D.court.mirrors.length); assert.ok(!out.some((p) => p.k === 'plaque'), 'the Sisters are landmarks, not plaques');
});
test('the hoard lies along the wall, clear of its chest and of the stair', () => {
  const row = MAPS.sunvault.grid[V.heap.y]; let n = 0; row.forEach((t, x) => { if (t === TILE.hoard) { n++; assert.ok(x >= V.heap.from && x <= V.heap.to); } });
  assert.equal(n, V.heap.to - V.heap.from + 1); assert.ok(V.heap.to < 21); assert.equal(MAPS.sunvault.grid[V.chests.hoard[1] - 1][V.chests.hoard[0]], TILE.hoard);
});
