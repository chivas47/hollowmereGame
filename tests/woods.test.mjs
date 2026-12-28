// Roadmap 281: the trees on every outdoor map's tree tiles: each is drawn once, has a picture, and hides nobody.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../src/core/constants.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { WOODS } from '../src/data/woods.js';
import { WOODS_SHEET } from '../src/data/sprites.js';
import { coveredTiles } from '../src/render/buildings.js';
import { treeAt, loneTree } from '../src/render/woods.js';
import { hedgeAt, paintHedge, hedgeSize } from '../src/render/hedges.js';
import { Brush } from '../src/render/brush.js';
import { growthOn } from '../src/systems/growth.js';
import { eldersOf } from '../src/systems/elders.js';
import { emit } from '../src/core/events.js';

const outdoors = Object.entries(MAPS).filter(([, m]) => m.grid?.length && !m.base && !m.plan);
const each = (map, fn) => map.grid.forEach((row, y) => [...row].forEach((t, x) => { if (t === TILE.tree && map !== MAPS.maze) fn(x, y); }));   // 342: the maze's are hedges

test('every kind named for a map is on the sheet, and every kind on the sheet grows somewhere', () => {
  const named = new Set(Object.values(WOODS).flatMap((w) => [w.tall, w.mid, w.low, w.lone].flatMap((l) => l || [])));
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

test('342: every hedge tile stands once, on every map and all through the maze', () => {
  for (const [id, map] of outdoors) {
    const { hedges, rows, single } = growthOn(id), got = [...hedges].flatMap(([y, xs]) => xs.map((x) => `${x},${y}`)), want = [];
    map.grid.forEach((row, y) => [...row].forEach((t, x) => { if (t === TILE.hedge || (id === 'maze' && t === TILE.tree)) want.push(`${x},${y}`); }));
    assert.deepEqual(got.sort(), want.sort(), id);
    if (id === 'maze') assert.equal(rows.size + single.length, 0);
  }
  assert.ok(growthOn('village').hedges.size && growthOn('town').hedges.size && growthOn('maze').hedges.size > 10);
  assert.ok(hedgeAt(MAPS.maze, 'maze', -1, 3) && !hedgeAt(MAPS.village, 'village', -1, 3), 'only the maze runs on past its edge');
});

test('342: a hedge joins its neighbours without a gap, ends rounded, and stays on its own ground', () => {
  const { lift } = hedgeSize('village');
  assert.ok(T - hedgeSize('maze').lip >= 2 * (T - hedgeSize('village').lip), 'the maze stands tall');
  const draw = (set, season) => {   // the tiles of a small plan, drawn as a map's rows are
    const b = new Brush(80, 80), at = (x, y) => set.some(([a, c]) => a === x && c === y);
    for (const [x, y] of [...set].sort((p, q) => p[1] - q[1])) paintHedge(b, x, y, (a, c) => at(x + a, y + c), season, 0, 0);
    return b;
  };
  for (const season of ['Spring', 'Summer', 'Autumn', 'Winter']) {
    const b = draw([[1, 1], [2, 1], [3, 1], [1, 2], [1, 3]], season);
    for (let y = 16 - lift + 3; y < 30; y++) for (let x = 20; x < 60; x++) assert.ok(b.at(x, y), `${season}: a gap at ${x},${y}`);
    for (let y = 20; y < 60; y++) for (let x = 20; x < 28; x++) assert.ok(b.at(x, y), `${season}: a gap at ${x},${y}`);
    assert.ok(!b.at(16, 16 - lift) && !b.at(63, 16 - lift), 'corners rounded');
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) if (b.at(x, y)) assert.ok(x >= 16 && x < 64 && y >= 16 - lift && y < 64, `${x},${y}`);
  }
});
