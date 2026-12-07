// Roadmap 141: the drawn world map's roads join the places an exit joins, plus the boat, the coach and the island path.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLD } from '../src/data/storage.js';
import { worldLinks } from '../src/systems/journal.js';

const links = worldLinks(), has = (a, b, kind) => links.some(([x, y, k]) => [x, y].sort().join() === [a, b].sort().join() && (!kind || k === kind));

test('roads follow the exits between places', () => {
  for (const [a, b] of [['farm', 'village'], ['town', 'village'], ['farm', 'wilds'], ['farm', 'forest'], ['mountain', 'quarry']]) assert.ok(has(a, b, 'road'), `${a} to ${b}`);
});

test('the boat, the coach and the island path are drawn', () => {
  assert.ok(has('beach', 'island', 'boat'));
  assert.ok(has('town', 'desert', 'coach'));
  assert.ok(has('island', 'digsite', 'road'));
});

test('every place on the map is reached, each pair once, and only places on the map', () => {
  const pairs = links.map(([a, b]) => [a, b].sort().join());
  assert.equal(new Set(pairs).size, pairs.length);
  for (const [a, b] of links) assert.ok(WORLD[a] && WORLD[b] && a !== b, `${a} to ${b}`);
  for (const k of Object.keys(WORLD)) assert.ok(links.some(([a, b]) => a === k || b === k), `${k} has no road`);
});
