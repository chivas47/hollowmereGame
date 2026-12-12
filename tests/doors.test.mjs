// Roadmap 170: a building is entered at its door. Before, every tile of a town shop was its door and every tile of a
// cottage's front row knocked, so standing behind or beside a building offered to go in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { MAPS } from '../src/data/maps.js';
import { VENUES, venueDoor } from '../src/data/venues.js';
import { HOMES } from '../src/data/homes.js';
import { promptFor, runInteractions } from '../src/core/registry.js';
import { tileAt } from '../src/systems/world.js';
import '../src/systems/venues.js';
import { cottageDoorAt } from '../src/systems/homes.js';
import { freshFarm } from './setup.mjs';

const ask = (mapId, tx, ty) => promptFor({ tx, ty, tile: MAPS[mapId].grid[ty][tx], mapId, item: 'hoe' });

test('a shop opens only at the middle of its front row', () => {
  freshFarm({ map: 'town', time: 10 * 60, day: 2 });
  for (const id of ['store', 'smithy', 'carpenter', 'tavern', 'clinic', 'museum']) {
    const V = VENUES[id], g = MAPS[V.map].grid, [dx, dy] = venueDoor(V, g);
    assert.ok(V.tiles.includes(g[dy][dx]), `${id}: the door is one of its tiles`);
    assert.ok(!V.tiles.includes(g[dy + 1][dx]), `${id}: the door is on its front row`);
    assert.match(ask(V.map, dx, dy) || '', /^Enter /, `${id}: its door`);
    g.forEach((row, y) => [...row].forEach((c, x) => {
      if (V.tiles.includes(c) && (x !== dx || y !== dy)) assert.doesNotMatch(ask(V.map, x, y) || '', /^Enter /, `${id}: ${x},${y} is wall`);
    }));
  }
});

test('the back wall of a shop does not take you inside', () => {
  freshFarm({ map: 'town', time: 10 * 60, day: 2 });
  const [dx, dy] = venueDoor(VENUES.store, MAPS.town.grid), top = dy - 1;
  Object.assign(G.S, { x: dx * T + 8, y: (top - 1) * T + 12, dir: 'down' });
  runInteractions({ tx: dx, ty: top, tile: tileAt(dx, top), mapId: 'town', item: 'hoe' });
  assert.equal(G.S.map, 'town');
});

test('a cottage knocks only at its door, the middle of its front row', () => {
  freshFarm({ map: 'village' });
  for (const [id, h] of Object.entries(HOMES).filter(([, h]) => h.cottage)) {
    const [x0, y0] = h.cottage, front = y0 + 1;
    assert.equal(cottageDoorAt(h.map, x0 + 1, front), id);
    assert.equal(cottageDoorAt(h.map, x0, front), null);
    assert.equal(cottageDoorAt(h.map, x0 + 2, front), null);
    assert.equal(cottageDoorAt(h.map, x0 + 1, y0), null);
  }
});
