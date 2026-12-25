// Roadmap 281: the trees on every outdoor map's tree tiles: each is drawn once, has a picture, and hides nobody.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, SOLID } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { WOODS } from '../src/data/woods.js';
import { WOODS_SHEET } from '../src/data/sprites.js';
import { coveredTiles } from '../src/render/buildings.js';
import { treeAt, loneTree } from '../src/render/woods.js';
import { growthOn } from '../src/systems/growth.js';
import { eldersOf } from '../src/systems/elders.js';
import { emit } from '../src/core/events.js';

const outdoors = Object.entries(MAPS).filter(([, m]) => m.grid?.length && !m.base && !m.plan);
const each = (map, fn) => map.grid.forEach((row, y) => [...row].forEach((t, x) => { if (t === TILE.tree) fn(x, y); }));

test('every kind named for a map is on the sheet, and every kind on the sheet grows somewhere', () => {
  const named = new Set(Object.values(WOODS).flatMap((w) => [w.tall, w.mid, w.low, w.lone, w.run].flatMap((l) => l || [])));
  assert.deepEqual([...named].sort(), [...WOODS_SHEET.names].sort());
  for (const id of Object.keys(WOODS)) assert.ok(MAPS[id], id);
});

test('every tree tile grows one thing: a tree, a great tree, or nothing under a building', () => {
  for (const [id, map] of outdoors) {
    const { rows, single } = growthOn(id), seen = new Set([...single, ...[...rows].flatMap(([y, xs]) => xs.map((x) => [x, y]))].map(String));
    const elders = eldersOf(id).on, under = new Set((map.objects || []).flatMap(coveredTiles));
    each(map, (x, y) => assert.equal(seen.has(`${x},${y}`), !elders.has(`${x},${y}`) && !under.has(`${x},${y}`), `${id} ${x},${y}`));
  }
});

test('nobody is lost behind a wood: only undergrowth, or a lone tree that turns see-through, has open ground behind it', () => {
  for (const [id, map] of outdoors) if (!map.palms) each(map, (x, y) => {
    const { name, size } = treeAt(map, id, x, y), behind = map.grid[y - 1]?.[x];
    assert.ok(WOODS_SHEET.names.includes(name), `${id} ${x},${y}: ${name}`);
    if (behind !== undefined && !SOLID.has(behind)) assert.ok(size === 'low' || (size === 'lone' && loneTree(map, id, x, y)), `${id} ${x},${y}: ${name}`);
  });
});

test('a felled tree is gone at once', () => {
  const [x, y] = growthOn('forest').single[0], g = MAPS.forest.grid, old = g[y][x];
  try { g[y][x] = TILE.grass; emit('tiles:changed', { map: 'forest', tiles: [[x, y]] }); assert.ok(!growthOn('forest').single.some(([a, b]) => a === x && b === y)); }
  finally { g[y][x] = old; emit('tiles:changed', { map: 'forest', tiles: [[x, y]] }); }
});
