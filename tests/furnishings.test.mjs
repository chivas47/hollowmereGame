// 273: the pictures of what stands in a room (art/rooms/, render/furnishings.js): a picture painted once must come out right
// in any room's colours and at any size, or a repaint would look good in one house and broken in the next.
import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERIORS, piecesOf } from '../src/data/interiors.js';
import { VENUES } from '../src/data/venues.js';
import { TILE } from '../src/data/tiles.js';
import { ROOM_ART, ROOM_ART_REVS } from '../src/data/roomArt.js';
import { FILMS, fixtureAt, layersOf, rugArt } from '../src/render/interiors.js';
import { glassOf, has, pictureFor, reshade, strips } from '../src/render/furnishings.js';

const plans = Object.entries({ ...INTERIORS, ...VENUES }), rugs = plans.flatMap(([id, p]) => (p.rugs || []).map((r) => [id, r]));
const HEX = /^#[0-9a-f]{6}$/i;

test('a shade of the painted colour becomes the same shade of the room\'s, and the colour itself exactly the room\'s', () => {
  const from = [100, 50, 200], to = [20, 120, 60];
  assert.deepEqual(reshade(from, from, to), to);
  assert.deepEqual(reshade([50, 25, 100], from, to), [10, 60, 30]);      // half as bright
  assert.deepEqual(reshade([178, 153, 228], from, to), [138, 188, 158]);  // half way to white
  assert.deepEqual(reshade([0, 0, 0], from, to), [0, 0, 0]);
  assert.deepEqual(reshade([255, 255, 255], from, to), [255, 255, 255]);
  for (const c of [[0, 0, 0], [255, 255, 255]]) for (const p of [[0, 0, 0], [128, 128, 128], [255, 255, 255]]) for (const v of reshade(p, c, to)) assert.ok(v >= 0 && v <= 255 && Number.isInteger(v));
});

test('a picture made longer or shorter is the right length and keeps both its ends', () => {
  for (let n = 1; n <= 6; n++) for (let w = 1; w <= 9; w++) {
    const s = strips(n, w), end = (n + 2) * 16;
    assert.equal(s.reduce((t, [, l]) => t + l, 0), (w + 2) * 16, `${n} to ${w}`);
    assert.equal(s[0][0], 0); assert.equal(s.at(-1)[0] + s.at(-1)[1], end);
    for (const [from, len] of s) assert.ok(from >= 0 && len > 0 && from + len <= end && Number.isInteger(from + len), `${n} to ${w}`);
  }
});

test('a size that is painted is used; another takes the nearest, the larger of two', () => {
  for (const [name, list] of Object.entries(ROOM_ART)) for (const e of list) assert.equal(pictureFor(name, e[0], e[1]), e, name);
  assert.deepEqual(pictureFor('counter', 7, 1).slice(0, 2), [3, 1]);
  assert.deepEqual(pictureFor('table', 2, 2).slice(0, 2), [3, 2]);
});

test('every picture lies on its sheet, and none on another', () => {
  const [, W, H] = ROOM_ART_REVS.rooms, taken = new Uint8Array(W * H);
  assert.deepEqual(ROOM_ART_REVS['rooms-dye'].slice(1), [W, H]);
  for (const [name, list] of Object.entries(ROOM_ART)) for (const [, , n, x, y, w, h] of list) {
    assert.ok(x >= 0 && y >= 0 && x + n * w <= W && y + h <= H, name);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + n * w; i++) { assert.ok(!taken[j * W + i], `${name} overlaps another`); taken[j * W + i] = 1; }
  }
});

test('every rug has its pattern, and no two pieces with colours lose them: they are colours the dye can take', () => {
  for (const [id, [x, y, , , cols, pat]] of rugs) { assert.ok(has(rugArt(pat)), `${id}: rug at ${x},${y}: ${pat}`); assert.ok(cols.length === 2 && cols.every((c) => HEX.test(c)), id); }
  for (const [id] of plans) for (const p of piecesOf(id)) if (p.k !== 'attendant') for (const l of layersOf(p)) for (const c of l.colours || []) if (c) assert.match(c, HEX, `${id}: ${p.k}`);
});

test('a window and the picture house\'s screen have glass, inside the piece, at any size', () => {
  for (const [name, w, h] of [['window', 1, 1], ['window', 1, 2], ['window', 2, 2], ['cinema', 9, 2], ['cinema', 7, 2]]) {
    const [x, y, gw, gh] = glassOf(name, w, h); assert.ok(x >= 0 && y >= 0 && gw > 0 && gh > 0 && x + gw <= w * 16 && y + gh <= h * 16, `${name} ${w}x${h}`);
  }
  for (const [name] of FILMS) assert.equal(ROOM_ART[`film.${name}`][0][2], 2, `${name}: a scene, and what crosses it`);
});

test("the farmhouse's fixtures are each drawn once, whole", () => {
  const { bed: B, diningTable: D } = TILE, grid = [['h', B, 'h', D, D, D], ['h', B, 'h', D, D, D]];
  const found = []; grid.forEach((row, y) => row.forEach((_, x) => { const f = fixtureAt(grid, x, y); if (f) found.push([f.art, x, y, f.w, f.h]); }));
  assert.deepEqual(found, [['bed', 1, 0, 1, 2], ['house.table', 3, 0, 3, 2]]);
  assert.equal(fixtureAt([[TILE.atticLadder], [TILE.outside]], 0, 0).art, 'house.hatch');
  for (const t of ['fridge', 'stove', 'crib', 'casks', 'catalogue', 'phone', 'atticLadder']) assert.ok(has(fixtureAt([[TILE[t]], ['h']], 0, 0).art), t);
});
