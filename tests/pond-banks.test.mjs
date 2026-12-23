// 227: the open country's ponds have round banks: what shows as water stays near enough to the tiles you fish and walk by.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS } from '../src/data/maps.js';
import { ICE_HOLE } from '../src/data/fish.js';
import { WATERFALLS } from '../src/data/atmosphere.js';
import { pondsIn, shapesOf, isPond, openWater } from '../src/render/ponds.js';

const T = 16, WITH = Object.keys(MAPS).filter((id) => MAPS[id].ponds);
const depthAt = (s, px, py) => (px < s.x || py < s.y || px >= s.x + s.w || py >= s.y + s.h ? 0 : s.depth[(py - s.y) * s.w + px - s.x]);

test('the Wilds, the village, the island, the grove, Cragmoor, the mere and the town have ponds; the island\'s sea is not one', () => {
  assert.deepEqual(WITH.sort(), ['grove', 'island', 'mere', 'mountain', 'town', 'village', 'wilds']);
  assert.equal(shapesOf('grove').length, 2);
  const g = MAPS.island.grid, low = g.length - 1;
  assert.ok(isPond('island', 20, 4)); assert.ok(!isPond('island', 0, low));
  assert.equal(pondsIn(['ggg', 'gOg', 'ggg']).length, 1); assert.equal(pondsIn(['ggg', 'gOO', 'ggg']).length, 0);
});

test('every pond tile is water at its middle and every tile round it is dry at its middle', () => {
  for (const id of WITH) for (const s of shapesOf(id)) {
    const on = new Set(s.tiles.map(String));
    for (const [x, y] of s.tiles) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const d = depthAt(s, (x + a) * T + 8, (y + b) * T + 8), wet = on.has(`${x + a},${y + b}`);
      assert.equal(d > 0, wet, `${id} ${x + a},${y + b}`);
    }
  }
});

test('its corners are round, and a waterfall comes in at its full width', () => {
  for (const id of WITH) for (const s of shapesOf(id)) {
    const on = new Set(s.tiles.map(String));
    for (const [x, y] of s.tiles) if (!on.has(`${x - 1},${y}`) && !on.has(`${x},${y + 1}`)) assert.equal(depthAt(s, x * T + 1, y * T + 14), 0, `${id} ${x},${y}`);
    for (const f of WATERFALLS[id] || []) for (let px = f.x * T; px < (f.x + f.w) * T; px++) if (on.has(`${f.x},${f.y + f.h - 1}`)) assert.ok(depthAt(s, px, (f.y + f.h) * T - 2) > 0, `${id} ${px}`);
  }
});

test('ripples keep to the water, and the ice hole lies in it', () => {
  for (const id of WITH) for (const [x, y, n] of openWater(id)) for (const px of [x, x + n - 1]) assert.ok(shapesOf(id).some((s) => depthAt(s, px, y) > 1), `${id} ${px},${y}`);
  const s = shapesOf('wilds')[0];
  assert.ok(depthAt(s, ICE_HOLE.x * T + 6, ICE_HOLE.y * T + 8) > 1);
  assert.ok(openWater('desert').length && openWater('gloamwood').length);
});

test('228: the mere runs under its dock and the park\'s pond under its bridges, and nothing ripples over the planks', () => {
  for (const [id, plank] of [['mere', 'Ɓ'], ['town', 'ƿ']]) {
    const grid = MAPS[id].grid, on = [];
    grid.forEach((r, y) => [...r].forEach((t, x) => t === plank && on.push(`${x},${y}`)));
    assert.ok(on.length > 3 && on.every((k) => isPond(id, ...k.split(',').map(Number))), id);
    for (const [x, y, n] of openWater(id)) for (const px of [x, x + n - 1]) assert.ok(!on.includes(`${Math.floor(px / T)},${Math.floor(y / T)}`), `${id} ${px},${y}`);
    assert.equal(shapesOf(id).length, 1, id);
  }
});
