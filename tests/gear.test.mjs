// v398 (roadmap 128a): gear as items: ten slots, pieces made from base types, stats through the calculator, the
// hand and ring rules, the gear bag's limit, and old saves' weapons, rings, trinkets and boots moved over intact.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { newState, merge } from '../src/core/state.js';
import { GEAR_SLOTS, GEAR_BASES, GEAR_BAG } from '../src/data/gear.js';
import { WEAPONS, RINGS } from '../src/data/weapons.js';
import { CLOTHES } from '../src/data/clothing.js';
import { TRINKETS } from '../src/data/forge.js';
import { LOST, giveGear, equip, unequip, wornIn, carried, weapon, mainUid, wearing, hasRing, trinketWorn, grips, giveFind, owns, gemsOn, tierOf, weaponLabel } from '../src/systems/gear.js';
import { defense } from '../src/systems/clothing.js';
import { addItem } from '../src/systems/quality.js';
import { apply } from '../src/systems/status/index.js';
import { freshFarm } from './setup.mjs';

test('ten slots; every weapon, ring, trinket and pair of boots with defense is a base type', () => {
  assert.equal(GEAR_SLOTS.length, 10);
  for (const k of Object.keys(WEAPONS)) assert.equal(GEAR_BASES[k]?.kind, 'weapon', k);
  for (const k of Object.keys(RINGS)) assert.equal(GEAR_BASES[k]?.kind, 'ring', k);
  for (const k of Object.keys(TRINKETS)) assert.equal(GEAR_BASES[k]?.kind, 'trinket', k);
  for (const [k, c] of Object.entries(CLOTHES)) if (c.slot === 'shoes' && c.def) assert.equal(GEAR_BASES[k]?.kind, 'boots', k);
  assert.equal(GEAR_BASES.mallet.hands, 2, 'hammers take both hands'); assert.equal(GEAR_BASES.greatsword.hands, 2); assert.equal(GEAR_BASES.oldblade.hands, 1);
  assert.ok(Object.isFrozen(GEAR_BASES.boots.stats));
});

test('a new farm holds the old blade; the main hand changes but never empties', () => {
  freshFarm();
  assert.equal(mainUid(), 'oldblade'); assert.equal(weapon(), WEAPONS.oldblade);
  assert.ok(!unequip('mainHand'));
  const u = giveGear('saber');
  assert.equal(equip(u), 'mainHand'); assert.equal(weapon(), WEAPONS.saber);
  assert.deepEqual(carried(), ['oldblade'], 'the old blade back in the bag');
});

test('two rings: the first free slot, then the second; wearing reads them, the umbrite band counts as others', () => {
  freshFarm();
  const a = giveGear('stonering'), b = giveGear('shellring'), c = giveGear('umbriteband');
  assert.equal(equip(a), 'ring1'); assert.equal(equip(b), 'ring2');
  assert.ok(hasRing('stonering') && wearing('shellring'));
  assert.equal(equip(c), 'ring2', 'both full: the second is replaced');
  assert.ok(wearing('emberring') && wearing('glowring') && !hasRing('emberring'));
  assert.ok(carried().includes(b));
  assert.equal(equip(a, 'trinket'), null, 'a ring does not fit the trinket slot');
});

test('boots: their defense through the calculator, with food on top; ice cleats grip', () => {
  freshFarm();
  assert.equal(defense(), 0);
  equip(giveGear('ironboots'));
  assert.equal(wornIn('boots'), 'ironboots'); assert.equal(defense(), CLOTHES.ironboots.def);
  apply('player', 'food', { until: G.S.time + 60, params: { levels: { defense: 2 } } });
  assert.equal(defense(), CLOTHES.ironboots.def + 2);
  assert.ok(!grips()); equip(giveGear('icecleats')); assert.ok(grips());
  assert.ok(G.S.wardrobe.icecleats, 'boots gained are in the wardrobe for their look too');
});

test('rings and trinkets reaching the bag become gear; a found weapon only once; the gear bag holds 36', () => {
  freshFarm();
  addItem('tidering', 2);
  assert.equal(G.S.bag.tidering || 0, 0);
  assert.deepEqual(carried().filter((u) => u.startsWith('tidering')), ['tidering', 'tidering#2'], 'a second piece: key#2');
  addItem('frostrod'); equip('frostrod'); assert.equal(trinketWorn(), 'frostrod');
  assert.ok(giveFind('cutlass')); assert.ok(!giveFind('cutlass'), 'a weapon once'); assert.ok(owns('cutlass'));
  freshFarm();
  for (let i = 0; carried().length < GEAR_BAG; i++) giveGear('stonering');
  assert.equal(giveGear('stonering'), LOST, 'full: v401, to the lost and found, never lost');
  assert.equal(G.S.gear.lost.length, 1);
  assert.ok(!unequip('mainHand'));
});

test('an old save: weapons, worn and bagged rings, the trinket and boots move over, with the forge and tiers intact', () => {
  const old = { ...newState(), v: 17, weapons: ['oldblade', 'cutlass', 'club'], weapon: 'cutlass', rings: ['stonering', null], trinket: 'magpie',
    bag: { ...newState().bag, tidering: 2, frostrod: 1 }, wardrobe: { straw: true, ironboots: true, sandals: true, shirt1: true }, outfit: { ...newState().outfit, shoes: 'ironboots' },
    forged: { cutlass: { heartstone: 2 } }, weaponTier: { cutlass: 2 }, weaponKills: { cutlass: 99 } };
  delete old.gear;
  const s = merge(JSON.parse(JSON.stringify(old)));
  assert.ok(!('weapons' in s) && !('weapon' in s) && !('rings' in s) && !('trinket' in s));
  G.S = s;
  assert.equal(mainUid(), 'cutlass'); assert.equal(weapon(), WEAPONS.cutlass);
  assert.equal(wornIn('ring1'), 'stonering'); assert.equal(trinketWorn(), 'magpie'); assert.equal(wornIn('boots'), 'ironboots');
  for (const u of ['oldblade', 'club', 'tidering', 'tidering#2', 'frostrod', 'sandals']) assert.ok(carried().includes(u), u);
  assert.equal(s.bag.tidering, 0);
  assert.deepEqual(gemsOn(), { heartstone: 2 }); assert.equal(tierOf(), 2); assert.match(weaponLabel(), /cutlass/i);
  assert.equal(defense(), CLOTHES.ironboots.def);
  const again = merge(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(again.gear, s.gear, 'and loads the same again');
});

test('a broken gear record is made sound: unknown pieces dropped, slots that do not fit emptied, a weapon always held', () => {
  const s = merge({ ...newState(), gear: { items: { x: { base: 'nothing' }, r: { base: 'stonering' }, b: { base: 'boots', affixes: [{ attr: 'defense', value: 'lots' }] } },
    worn: { mainHand: 'r', ring1: 'r', boots: 'b', helmet: 'x' } } });
  assert.ok(!s.gear.items.x);
  assert.equal(s.gear.worn.ring1, 'r'); assert.equal(s.gear.worn.boots, 'b'); assert.equal(s.gear.worn.helmet, null);
  assert.equal(GEAR_BASES[s.gear.items[s.gear.worn.mainHand].base].kind, 'weapon');
  assert.deepEqual(s.gear.items.b.affixes, [], 'a broken affix dropped');
});
