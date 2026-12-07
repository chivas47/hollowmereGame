// Roadmap 137b: pieces that hang on a wall. Where they go (a wall's lowest row, faced from the floor), placing and
// picking them up, a save keeping them on load, and a renovation that opens their wall sending them back to the kit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runInteractions } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { FURNITURE } from '../src/data/furniture.js';
import { onWall, pickUp, putBack } from '../src/systems/placeables.js';
import { setPieces } from '../src/systems/house.js';
import { rebuildHouse } from '../src/systems/layouts.js';
import { piecesIn } from '../src/systems/homeTalk.js';
import { freshFarm } from './setup.mjs';

const use = (tx, ty) => runInteractions({ tx, ty, tile: MAPS.house.grid[ty][tx], mapId: 'house', item: 'kit' });
const inHouse = (kind, n = 1) => { const S = freshFarm({ map: 'house' }); rebuildHouse(); S.kit[kind] = n; S.kitSel = kind; return S; };

test('the gallery hangs on walls, and floor pieces do not', () => {
  const wall = setPieces('gallery');
  assert.ok(wall.length >= 8);
  for (const k of wall) assert.ok(FURNITURE[k].wall, k);
  assert.ok(Object.values(FURNITURE).filter((f) => f.wall).every((f) => f.set === 'gallery'));
});

test('a wall\'s lowest row takes a piece; the row above, the floor, the phone and outer walls do not', () => {
  freshFarm(); rebuildHouse();
  assert.ok(onWall('house', 9, 2), 'the back wall over the floor');
  assert.ok(!onWall('house', 9, 1), 'the row above it');
  assert.ok(!onWall('house', 9, 4), 'the floor');
  assert.ok(!onWall('house', 14, 2), 'where the phone hangs');
  assert.ok(!onWall('house', 14, 1), 'over the phone');
  assert.ok(!onWall('house', 8, 2) && !onWall('house', 15, 2), 'the farmhouse windows');
  assert.ok(!onWall('house', 5, 6), 'a side wall');
  assert.ok(!onWall('farm', 8, 2), 'only indoors');
});

test('facing the wall places it without changing the wall; the floor says where it goes', () => {
  const S = inHouse('meadowpaint');
  use(9, 4);
  assert.equal(S.kit.meadowpaint, 1, 'not on the floor');
  use(8, 2);
  assert.equal(S.kit.meadowpaint, 1, 'not over a window');
  use(9, 2);
  assert.equal(S.kit.meadowpaint, 0);
  assert.equal(S.placed['house:9,2'].kind, 'meadowpaint');
  assert.equal(MAPS.house.grid[2][9], 'I', 'the wall stays a wall');
  assert.equal(piecesIn(S), 1, 'it counts toward the house');
  assert.ok(pickUp(9, 2, 'house', true));
  assert.equal(S.kit.meadowpaint, 1); assert.equal(MAPS.house.grid[2][9], 'I');
  assert.equal(putBack('house', 9, 2, { kind: 'meadowpaint' }), '', 'undo hangs it again');
  assert.equal(putBack('house', 9, 4, { kind: 'meadowpaint' }), 'It is no longer in your kit.');
});

test('a floor piece is not hung on a wall', () => {
  const S = inHouse('oakchair');
  use(9, 2);
  assert.equal(S.kit.oakchair, 1);
  assert.ok(!S.placed['house:9,2']);
});

test('a hung piece stays on load, and one on a floor tile goes back to the kit', () => {
  const S = freshFarm({ map: 'house' }); rebuildHouse();
  S.placed['house:9,2'] = { kind: 'wallclock', item: null, nights: 0 };
  S.placed['house:9,5'] = { kind: 'wallclock', item: null, nights: 0 };
  emit('game:loaded');
  assert.ok(S.placed['house:9,2']);
  assert.ok(!S.placed['house:9,5']);
  assert.equal(S.kit.wallclock, 1);
  assert.equal(MAPS.house.grid[2][9], 'I');
});

test('a renovation that opens its wall sends the piece back to the kit', () => {
  const S = inHouse('valleymap');
  use(12, 2);
  assert.ok(S.placed['house:12,2']);
  S.house.renos.push('nook'); rebuildHouse(true);
  assert.ok(!S.placed['house:12,2']);
  assert.equal(S.kit.valleymap, 1);
});
