// 272: the walls, floors and doorways every room indoors is built of (render/rooms.js), and the two sheets they are
// painted on: a new wallpaper, or a new floor plan, must not leave a wall half painted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { INTERIORS, piecesOf } from '../src/data/interiors.js';
import { VENUES } from '../src/data/venues.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { WALLPAPERS, FLOORS } from '../src/data/furniture.js';
import { DECOR_SHEETS } from '../src/data/sprites.js';
import { drawRoomTile, wallFace } from '../src/render/rooms.js';
import { drawRug } from '../src/render/interiors.js';
import '../src/systems/venues.js';

const size = (name) => { const b = readFileSync(new URL(`../assets/sprites/${name}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const plans = Object.keys({ ...INTERIORS, ...VENUES }).map((id) => [id, MAPS[INTERIORS[id] ? `home_${id}` : `inside_${id}`]]);
const LOW = 0, UPPER = 1, LOWER = 2;

test('the sheets hold a swatch for every wallpaper (low, upper, lower), every floor and every part of the shell', () => {
  assert.deepEqual(size(DECOR_SHEETS.walls), [WALLPAPERS.length * 16, 48]);
  assert.deepEqual(size(DECOR_SHEETS.floors), [FLOORS.length * 16, 16]);
  assert.deepEqual(size(DECOR_SHEETS.shell), [DECOR_SHEETS.shellOrder.length * 16, 16]);
});

test('a tall wall is always an upper half on a lower one, so its skirting is only at the foot', () => {
  let tall = 0;
  for (const [id, map] of plans) {
    assert.ok(map, id);
    map.grid.forEach((row, y) => [...row].forEach((_, x) => {
      const f = wallFace(map, x, y);
      if (f === UPPER) { tall++; assert.equal(wallFace(map, x, y + 1), LOWER, `${id} ${x},${y}`); }
      if (f === LOWER) assert.equal(wallFace(map, x, y - 1), UPPER, `${id} ${x},${y}`);
    }));
  }
  assert.ok(tall > 200);
});

test('what hangs on a wall hangs on its face, never on its top', () => {
  for (const [id, map] of plans) for (const p of piecesOf(id)) if (p.wall) for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) assert.notEqual(wallFace(map, p.x + i, p.y + j), null, `${id}: ${p.k} at ${p.x},${p.y}`);
});

test('the farmhouse keeps its one-tile walls, the phone and the attic ladder on them', () => {
  const grid = ['WWWWW', 'WWWWW', 'WhhhW', 'WWWWW'].map((r) => [...r].map((c) => (c === 'W' ? TILE.wall : TILE.houseFloor || 'h')));
  grid[1][2] = TILE.phone;
  assert.deepEqual([0, 1, 2].map((y) => wallFace({ grid }, 2, y)), [null, LOW, null]);
});

// a canvas that only writes down what is asked of it
const recorder = () => { const rects = []; return { rects, fillStyle: '', fillRect(x, y, w, h) { rects.push([x, y, w, h, this.fillStyle]); } }; };

test('every tile of every room is painted, sheets or no sheets, inside its own square', () => {
  for (const [id, map] of plans) map.grid.forEach((row, y) => [...row].forEach((_, x) => {
    const g = recorder(); drawRoomTile(g, x, y, map);
    assert.ok(g.rects.length, `${id} ${x},${y} is left bare`);
    for (const [a, b, w, h] of g.rects) assert.ok(a >= x * 16 && b >= y * 16 && a + w <= x * 16 + 16 && b + h <= y * 16 + 16, `${id} ${x},${y} paints over a neighbour`);
  }));
});

test('every rug keeps to its tiles, in both its colours, at whole pixels', () => {
  for (const [id, plan] of Object.entries({ ...INTERIORS, ...VENUES })) for (const rug of plan.rugs || []) {
    const g = recorder(), [x, y, w, h, [a, b]] = rug; drawRug(g, rug);
    for (const [u, v, rw, rh] of g.rects) {
      assert.ok([u, v, rw, rh].every(Number.isInteger) && rw > 0 && rh > 0, `${id}: rug at ${x},${y} paints ${[u, v, rw, rh]}`);
      assert.ok(u >= x * 16 && v >= y * 16 && u + rw <= (x + w) * 16 && v + rh <= (y + h) * 16, `${id}: rug at ${x},${y} spills over`);
    }
    for (const col of [a, b]) assert.ok(g.rects.some((q) => q[4] === col), `${id}: rug at ${x},${y} lost ${col}`);
  }
});
