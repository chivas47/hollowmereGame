// Roadmap 171: a building is sorted with the people by the foot of its walls, so whoever stands behind it is drawn
// under its roof, not on top of it, and whoever stands in front is drawn over it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../src/core/constants.js';
import { MAPS } from '../src/data/maps.js';
import { buildingBase } from '../src/render/buildings.js';

const find = (map, pick) => MAPS[map].objects.find(pick);

test('a shop and a cottage stand on the bottom of their solid tiles', () => {
  const store = find('town', (o) => o.kind === 'store');
  assert.equal(buildingBase(store, MAPS.town.grid), 7 * T);   // its tiles are rows 5 and 6
  const ines = find('village', (o) => o.art === 'cottage' && o.x === 1 && o.y === 2);
  assert.equal(buildingBase(ines, MAPS.village.grid), 4 * T);   // rows 2 and 3
});

test('the row behind a building sorts before it, its door step after it', () => {
  const store = find('town', (o) => o.kind === 'store'), base = buildingBase(store, MAPS.town.grid);
  const feet = (ty) => ty * T + 12;   // a farmer's feet on a tile
  assert.ok(feet(4) < base, 'behind: under the roof');
  assert.ok(feet(7) > base, 'at the door: in front');
});

test('every building in the outdoor maps has a foot, so nobody walks on a roof', () => {
  for (const id of ['town', 'village', 'farm', 'wilds', 'desert'])
    for (const o of MAPS[id].objects.filter((x) => ['storefront', 'cottage', 'house', 'lodge'].includes(x.art)))
      assert.ok(buildingBase(o, MAPS[id].grid) !== null, `${id} ${o.art} ${o.x},${o.y}`);
});
