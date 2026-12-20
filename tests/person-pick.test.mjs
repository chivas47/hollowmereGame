// 183f: a person is two tiles tall on the 24 x 32 sheet, so a tap on their head (the tile over their feet) picks
// them, and the front-most of two who overlap is the one picked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G, mapNow } from '../src/core/game.js';
import { NPCRT, personAt, npcAt } from '../src/systems/npcs.js';
import { tileOf } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const T = 16;
const stand = (n, tx, ty) => Object.assign(n, { visible: true, map: mapNow(), x: tx * T + 8, y: ty * T + 12 });

test('a tap on a head picks its person; beside them or above their head picks no one', () => {
  freshFarm();
  for (const n of NPCRT) n.visible = false;
  const a = stand(NPCRT[0], 10, 10);
  assert.equal(personAt(a.x, a.y - 2), a, 'the body');
  assert.equal(personAt(a.x + 3, a.y - 20), a, 'the head, a tile over the feet');
  const feet = tileOf(a.x, a.y);
  assert.notEqual(Math.floor((a.y - 20) / T), feet.ty, 'the head is in another tile than the feet');
  assert.equal(personAt(a.x + 12, a.y - 8), null, 'beside them');
  assert.equal(personAt(a.x, a.y - 30), null, 'over their head');
  assert.equal(npcAt(feet.tx, feet.ty), a);
});

test('of two who overlap, the one in front is picked', () => {
  freshFarm();
  for (const n of NPCRT) n.visible = false;
  const back = stand(NPCRT[0], 10, 10), front = stand(NPCRT[1], 10, 11);
  assert.equal(personAt(front.x, front.y - 18), front, 'the front one covers the back one');
  assert.equal(personAt(back.x, back.y - 20), back, 'over the front one, the back one');
  G.S.map = 'nowhere';
  assert.equal(personAt(front.x, front.y - 2), null, 'only on the map you are on');
});
