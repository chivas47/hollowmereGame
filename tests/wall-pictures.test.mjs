// 229: what hangs in the cottages and buildings shows what its note says: a picture of its own, drawn in render/wallArt.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERIORS, PIECES, doorOf, inView, interiorGrid, piecesOf } from '../src/data/interiors.js';
import { VENUES } from '../src/data/venues.js';
import { WALL_PICS, UP, wallPicture, wide } from '../src/render/wallArt.js';

const placed = [...Object.keys(INTERIORS), ...Object.keys(VENUES)].flatMap((id) => piecesOf(id).map((p) => ({ id, ...p })));
const drawn = (p) => wallPicture(p.pic, p.w * 16, p.h * 16, (p.c || PIECES[p.k].c)[1]);
const PICTURED = ['painting', 'chart', 'plaque', 'board', 'sign'];

test('every painting, map, trophy, board and sign has a picture of its own', () => {
  for (const p of placed) if (PICTURED.includes(p.k)) assert.equal(WALL_PICS[p.pic], p.k, `${p.id}: ${p.k} at ${p.x},${p.y} (${p.pic})`);
});

test('every pic named in a floor plan exists, and none is left over', () => {
  const used = new Set(placed.filter((p) => p.pic).map((p) => p.pic));
  for (const p of placed) if (p.pic) assert.ok(WALL_PICS[p.pic], `${p.id}: no picture ${p.pic}`);
  assert.deepEqual(Object.keys(WALL_PICS).filter((k) => !used.has(k)), []);
  for (const p of placed) if (p.pic) assert.equal(WALL_PICS[p.pic] === 'floor', !p.wall, `${p.pic} is on the ${p.wall ? 'wall' : 'floor'}`);
});

test('pictures fill their piece, in real colours, and no two are alike', () => {
  const seen = new Map();
  for (const p of placed) {
    if (!p.pic) continue;
    const b = drawn(p), px = b.px.filter(Boolean);
    assert.equal(b.w, p.w * 16); assert.equal(b.h, p.h * 16 + (p.wall ? 0 : UP));
    assert.ok(px.every((c) => /^#[0-9a-f]{6}$/i.test(c)), `${p.pic} has a colour that is not one`);
    assert.ok(new Set(px).size >= 5 && px.length > b.w * b.h * 0.2, `${p.pic} is nearly blank`);
    const key = b.px.join();
    assert.ok(!seen.has(key) || seen.get(key) === p.pic, `${p.pic} looks the same as ${seen.get(key)}`);
    seen.set(key, p.pic);
  }
});

test("the Wardens' Lodge shows its trophies whole: a slime, a bat, a crab and a ram, two tiles wide", () => {
  const trophies = placed.filter((p) => p.id === 'lodge' && p.k === 'plaque');
  assert.deepEqual(trophies.map((p) => p.pic).sort(), ['bat', 'crab', 'ram', 'slime']);
  for (const p of trophies) { assert.equal(p.w, 2, p.pic); assert.ok(p.note, p.pic); }
});

test('the words on signs fit their boards', () => {
  for (const s of ['THE ANVIL', "FENN'S", "BRAM'S"]) assert.ok(wide(s) <= 44, s);
  assert.ok(wide('COMING') <= 28);
});

test('every note on a wall can be read from somewhere you can stand', () => {
  for (const id of [...Object.keys(INTERIORS), ...Object.keys(VENUES)]) {
    const g = interiorGrid(id), [ex, ey] = doorOf(id).entry, reach = new Set([`${ex},${ey}`]), q = [[ex, ey]], read = new Set();
    while (q.length) {
      const [x, y] = q.shift();
      for (const p of inView(id, x, y - 1)) read.add(p);
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + i},${y + j}`; if (!reach.has(k) && g[y + j]?.[x + i] === 'h') { reach.add(k); q.push([x + i, y + j]); } }
    }
    for (const p of piecesOf(id)) if (p.wall && p.note) assert.ok(read.has(p), `${id}: ${p.pic || p.k} at ${p.x},${p.y} can be read`);
  }
});
