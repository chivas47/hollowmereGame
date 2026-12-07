// Roadmap 138d: farm life restores sanity. Only the Lamplighter's broth among dishes; a good friend's hello and the
// pet once a day; a festival all of it; none past 50 while sleepless. The Lamplighter teaches the broth, and saves that
// saw his scene before get it. The weapon specials reach the shadows.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { T } from '../src/core/constants.js';
import { merge, newState } from '../src/core/state.js';
import { RESTORE } from '../src/data/sanity.js';
import { DISHES } from '../src/data/cooking.js';
import { FESTIVALS, hoursOf } from '../src/data/festivals.js';
import { eat, knows } from '../src/systems/cooking.js';
import { patPet } from '../src/systems/pets.js';
import { festivalCheck } from '../src/systems/restore.js';
import { spawnShadow, clearShadows } from '../src/systems/shadows.js';
import { freshFarm } from './setup.mjs';

beforeEach(() => {
  freshFarm({ map: 'farm', profile: { name: 'A', farm: 'B' } });
  G.S.sanity.v = 30; G.S.sanity.sleepless = false;
});

test('the broth is on the Stardew mushroom soup scale and can be made all year', () => {
  const d = DISHES.lampbroth;
  assert.deepEqual([d.sell, d.energy, d.from], [120, 113, 'lamp']);
  assert.deepEqual(Object.keys(d.needs).sort(), ['cowmilk', 'woodear']);
});

test('only the Lamplighter\'s broth steadies the mind', () => {
  G.S.bag.lampbroth = 1; G.S.bag.pottage = 1;
  eat('pottage'); assert.equal(G.S.sanity.v, 30);
  eat('lampbroth'); assert.equal(G.S.sanity.v, 30 + RESTORE.broth.mind);
});

test('while sleepless, nothing but sleep lifts it past 50', () => {
  G.S.sanity.v = 45; G.S.sanity.sleepless = true; G.S.bag.lampbroth = 2;
  eat('lampbroth'); eat('lampbroth');
  assert.equal(G.S.sanity.v, 50);
});

test('a hello to a friend at 4 hearts or more, not less', () => {
  emit('npc:greeted', { id: 'x', hearts: 3 }); assert.equal(G.S.sanity.v, 30);
  emit('npc:greeted', { id: 'x', hearts: 4 }); assert.equal(G.S.sanity.v, 30 + RESTORE.friend.mind);
});

test('patting the pet, once a day', () => {
  G.S.pet = { name: 'Biscuit', kind: 'dog', friend: 0, patDay: 0 };
  assert.ok(patPet()); assert.ok(!patPet());
  assert.equal(G.S.sanity.v, 30 + RESTORE.pet);
});

test('a festival restores all of it, once a day, only while open and there', () => {
  const f = FESTIVALS.find((x) => x.season === 'Spring' && !x.hours);
  G.S.day = f.day; G.S.time = hoursOf(f).from + 30;
  G.S.map = 'farm'; assert.ok(!festivalCheck());
  G.S.map = 'village'; assert.ok(festivalCheck());
  assert.equal(G.S.sanity.v, 100);
  G.S.sanity.v = 40; assert.ok(!festivalCheck(), 'once a day');
});

test('the Lamplighter teaches the broth; old saves that saw his scene get it', () => {
  assert.ok(!knows('lampbroth'));
  emit('sanity:shown');
  assert.ok(knows('lampbroth'));
  const old = newState(); old.cutscenes = { nightfall: 1 }; old.recipes = ['friedegg'];
  assert.ok(merge(old).recipes.includes('lampbroth'));
  assert.ok(!merge(newState()).recipes.includes('lampbroth'));
});

test('a weapon special reaches the shadows', () => {
  G.S.sanity.v = 12; G.S.x = 12 * T; G.S.y = 9 * T;
  G.drawing = { cam: 0, camY: 0, w: 24 * T, h: 16 * T };
  clearShadows();
  const c = spawnShadow('creeper'); c.x = G.S.x; c.y = G.S.y + 4;
  emit('special:blow', { map: G.S.map, x: G.S.x, y: G.S.y - 4, reach: 20 });
  assert.ok(c.hurt > 0);
});
