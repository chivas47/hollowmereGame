// 332: a room's walls and floor (render/roomShell.js): what each tile of a wall shows, in every home, shop and farm
// building and every farmhouse you can build, and that the sheets hold what the catalogue sells.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAPS, houseGrid } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { WALLPAPERS, FLOORS, RENOVATIONS } from '../src/data/furniture.js';
import { DECOR_SHEETS, BEAMS_SHEET, SHEET_FILES } from '../src/data/sprites.js';
import { faceAt, timberAt, styleAt, TOP, LOWER, UPPER, END } from '../src/render/roomShell.js';

const WALL = new Set([TILE.wall, TILE.phone, TILE.atticLadder]), isRoom = (t) => !!t && !WALL.has(t) && t !== TILE.outside;
const names = Object.keys(RENOVATIONS), houses = [];
for (let level = 0; level <= 3; level++) for (let k = 0; k < 2 ** names.length; k++) houses.push([`house ${level}/${k}`, { grid: houseGrid(level, names.filter((n, i) => k >> i & 1)), decor: { wall: 2, floor: 3 } }]);
const rooms = [...Object.entries(MAPS).filter(([, m]) => m.plan), ...houses];

test('every wall over a floor shows a face, and every wall beside a floor has timber along it', () => {
  assert.ok(rooms.length > 60);
  for (const [id, m] of rooms) m.grid.forEach((row, y) => [...row].forEach((t, x) => {
    const here = `${id} at ${x},${y}`, f = faceAt(m, x, y);
    if (!WALL.has(t)) { assert.equal(f, TOP, here); return; }
    assert.equal(f === LOWER || f === END, isRoom(m.grid[y + 1]?.[x]), here);
    if (f === UPPER) assert.equal(faceAt(m, x, y + 1), LOWER, here);
    if (f !== TOP) return;
    for (const [i, j, a, b] of [[-1, 0, 0, 0], [1, 0, 1, 0], [0, -1, 0, 0], [0, 1, 0, 1]]) if (isRoom(m.grid[y + j]?.[x + i])) assert.ok(timberAt(m, x * 2 + a, y * 2 + b), here);
  }));
});

test('a face two rows high is never a lone tile: it stood up where one wall runs into another', () => {
  for (const [id, m] of rooms) m.grid.forEach((row, y) => [...row].forEach((t, x) => {
    if (faceAt(m, x, y) === UPPER) assert.ok([-1, 1].some((i) => faceAt(m, x + i, y) === UPPER || (WALL.has(m.grid[y][x + i]) && WALL.has(m.grid[y + 1][x + i]))), `${id} at ${x},${y}`);
  }));
});

test('every floor and wall face has a wallpaper and floor from the catalogue; a farmhouse has the farmer\'s', () => {
  for (const [id, m] of rooms) m.grid.forEach((row, y) => [...row].forEach((t, x) => {
    if (!isRoom(t)) return;
    const s = styleAt(m, x, y);
    assert.ok(WALLPAPERS[s.wall] && FLOORS[s.floor], `${id} at ${x},${y}`);
    if (!m.plan) assert.deepEqual(s, m.decor);
  }));
  assert.deepEqual(styleAt({ grid: [['h']], decor: { wall: 99 } }, 0, 0), { wall: 0, floor: 0 }, 'one that is not sold any more');
});

test('the sheets are the size their layout says, and are loaded with the rest', () => {
  const size = (n) => { const b = readFileSync(new URL(`../assets/sprites/${n}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const D = DECOR_SHEETS, B = BEAMS_SHEET;
  assert.deepEqual(size(D.walls), [D.size * WALLPAPERS.length, D.wallH]);
  assert.deepEqual(size(D.floors), [D.size * FLOORS.length, D.size]);
  assert.deepEqual(size(B.sheet), [B.w, B.h]);
  for (const n of [D.walls, D.floors, B.sheet]) assert.ok(SHEET_FILES.includes(n), n);
  for (const [x, y, w, h] of [B.across, B.along, B.end, B.postLeft, B.postRight, B.stripUp, B.stripAcross, B.out, ...Object.values(B.edge), ...Object.values(B.corner)]) assert.ok(x + w <= B.w && y + h <= B.h);
});
