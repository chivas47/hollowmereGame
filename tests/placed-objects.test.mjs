// Roadmap 298: placed objects stand in the world: sorted with everyone, their shadow as big as their art, lit only when they burn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { collectEntities } from '../src/core/registry.js';
import { PLACEABLES, MACHINES } from '../src/data/crafting.js';
import { CROPS } from '../src/data/crops.js';
import { ITEMS } from '../src/data/items.js';
import { ITEM_KIND } from '../src/data/bag.js';
import '../src/systems/gardenpots.js';
import { PLACED_SHEET } from '../src/data/sprites.js';
import { PLACED_SIZES } from '../src/data/placedSizes.js';
import { NIGHT_LIGHTS } from '../src/data/atmosphere.js';
import { alight, placedLights, madeCards } from '../src/systems/placeables.js';
import { outdoorLights } from '../src/systems/nightlights.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

test('every picture on the placed sheet has its size, and what can burn has a lit one', () => {
  assert.deepEqual(Object.keys(PLACED_SIZES), PLACED_SHEET.order);
  const burns = Object.keys(PLACEABLES).filter((k) => PLACEABLES[k].glow || PLACEABLES[k].fire);
  assert.deepEqual(PLACED_SHEET.order.filter((k) => k.endsWith('.lit')).sort(), burns.map((k) => `${k}.lit`).sort());
});

test('a lantern is lit after dark, a furnace only while it works', () => {
  freshFarm();
  G.S.time = 12 * 60;
  assert.equal(alight({ kind: 'lantern' }), false, 'out at noon');
  assert.equal(alight({ kind: 'furnace', item: null, nights: 0 }), false, 'empty');
  assert.equal(alight({ kind: 'furnace', item: 'copperbar', nights: 1 }), true, 'at work, by day too');
  assert.equal(alight({ kind: 'furnace', item: 'copperbar', nights: 0 }), false, 'done');
  assert.equal(alight({ kind: 'crock', item: 'turnip', nights: 2 }), false, 'a crock never burns');
  G.S.time = NIGHT_LIGHTS.from;
  assert.equal(alight({ kind: 'lantern' }), true);
});

test('what burns lights the ground at night, and only on its own map', () => {
  freshFarm();
  placePlayer('farm', 10, 9, 'down');
  G.S.placed = { '8,9': { kind: 'lantern' }, '12,9': { kind: 'furnace', item: 'copperbar', nights: 1 }, '14,9': { kind: 'kiln', item: null, nights: 0 }, 'greenhouse:3,3': { kind: 'lantern' } };
  G.S.time = 22 * 60;
  assert.deepEqual(placedLights().map((l) => [Math.floor(l.x / T), l.fire]), [[8, false], [12, true]]);
  const at = (x) => outdoorLights().filter((l) => l.x === x * T + 8 && l.y === 9 * T + 10);
  assert.equal(at(8).length, 1); assert.equal(at(12).length, 1); assert.equal(at(14).length, 0);
});

test('a lantern in the greenhouse lights it at night', () => {
  freshFarm();
  placePlayer('greenhouse', 5, 6, 'up');
  G.S.placed = { 'greenhouse:3,3': { kind: 'lantern' }, '8,9': { kind: 'lantern' } };
  G.S.time = 22 * 60;
  assert.deepEqual(outdoorLights().map((l) => [l.x, l.y]), [[3 * T + 8, 3 * T + 10]]);
});

test('a silo is drawn over whoever is behind it and under whoever is in front', () => {
  freshFarm();
  placePlayer('farm', 10, 9, 'down');
  G.S.placed = { '10,9': { kind: 'silo' } };
  const silo = collectEntities().find((e) => e.shadow?.x === 10 * T + 8 && e.shadow.h === PLACED_SIZES.silo[1]);
  assert.ok(silo, 'it is one of those who stand');
  assert.ok(silo.y > 9 * T && silo.y < 10 * T, 'feet on its own tile: behind is the tile above, in front the one below');
});

// Drawn on its own layer the crop went under its pot, and the damp line that says it is watered was hidden.
test("a pot's crop and its damp soil are drawn with the pot, over it", () => {
  const calls = [], c = new Proxy({}, { get: (_, k) => (k === 'canvas' ? { width: 1, height: 1 } : (...a) => { calls.push([k, ...a]); return { addColorStop() {} }; }), set: () => true });
  const drawn = (p) => { calls.length = 0; freshFarm(); placePlayer('farm', 10, 9, 'down'); G.S.placed = { '10,9': p }; collectEntities().find((e) => e.shadow?.x === 10 * T + 8 && e.y === 9 * T + 14).draw(c); return calls.map((q) => JSON.stringify(q)); };
  const bare = drawn({ kind: 'gardenpot' }), wet = drawn({ kind: 'gardenpot', w: true });
  assert.deepEqual(wet.slice(0, bare.length), bare, 'the pot first');
  assert.equal(wet.length, bare.length + 1, 'then its damp soil');
  assert.ok(drawn({ kind: 'gardenpot', w: true, crop: { type: Object.keys(CROPS)[0], age: 2 } }).length > wet.length, 'then its crop');
});

test('a tall machine goes see-through while the farmer is behind it, a low one and one behind the farmer do not', () => {
  const fade = (kind, y) => {
    freshFarm(); placePlayer('farm', 10, y, 'down'); G.S.placed = { '10,9': { kind } };
    let least = 1; const c = new Proxy({ globalAlpha: 1 }, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; if (k === 'globalAlpha') least = Math.min(least, v); return true; } });
    collectEntities().find((e) => e.shadow?.x === 10 * T + 8 && e.y === 9 * T + 14).draw(c);
    return least < 1;
  };
  assert.equal(fade('loom', 8), true);
  assert.equal(fade('loom', 10), false);
  assert.equal(fade('sprinkler', 8), false);
});

test('a ready machine shows what it made, one at work only while you face it, an empty one nothing', () => {
  freshFarm();
  placePlayer('farm', 10, 10, 'up');
  G.S.placed = { '10,9': { kind: 'crock', item: 'copperbar', nights: 2 }, '12,9': { kind: 'furnace', item: 'copperbar', nights: 0 }, '13,9': { kind: 'kiln', item: 'copperbar', nights: 1 }, '14,9': { kind: 'loom', item: null, nights: 0 }, 'greenhouse:12,9': { kind: 'furnace', item: 'copperbar', nights: 0 } };
  const seen = () => madeCards().map((m) => [Math.floor(m.x / T), m.ready]);
  assert.deepEqual(seen(), [[10, false], [12, true]]);
  G.S.dir = 'down';
  assert.deepEqual(seen(), [[12, true]]);
  assert.equal(madeCards()[0].y, 9 * T + 14 - PLACED_SIZES.furnace[1], 'over its top');
});

test('everything a machine can make has a picture for its card', () => {
  for (const [kind, m] of Object.entries(MACHINES)) {
    const made = [...Object.keys(ITEMS).filter((k) => m.accepts(k)).map((k) => m.product(k)), ...(m.auto ? [m.auto.item] : [])];
    for (const k of made) assert.ok(k.startsWith('seed:') ? CROPS[k.slice(5)] : ITEM_KIND[k], `${kind}: ${k}`);
  }
});
