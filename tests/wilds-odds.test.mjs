// 239: crab pots and the gold pan, the ice cleats' peg, the forge and the trinkets, the ways into the hidden places and
// what they hold, the helper hut, the farm cave, and books and mastery.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm, landed, luck, hear } from './setup.mjs';
import '../src/systems/layouts.js';   // first, as main.js has it
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runInteractions, runUpdaters, promptFor } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { ICE } from '../src/data/hollow.js';
import { PAN, POT_CATCH, TRASH } from '../src/data/angling.js';
import { ICE_HOLE } from '../src/data/fish.js';
import { FORGE_GEMS, FORGE_MAX, forgeCost, ENCHANT_COST, ENCHANT_TOOLS, TOOL_ENCHANTS, WEAPON_ENCHANTS } from '../src/data/forge.js';
import '../src/systems/mine.js';
import { placePot, usePot, panAt } from '../src/systems/pots.js';
import { iceAt } from '../src/systems/ice.js';
import { forgeGem, enchantTool, enchantWeapon, toolEnchantsLeft, gemCost } from '../src/systems/forge.js';
import { mainUid, gemCount } from '../src/systems/gear.js';
import { CROPS } from '../src/data/crops.js';
import { SKILLS } from '../src/data/skills.js';
import { BOOKS, BOOK_XP, MASTERY_XP } from '../src/data/books.js';
import { GATES, GROVE, SPRING, TRADER } from '../src/data/hidden.js';
import { HELPER_HUT, HOME, CAVE } from '../src/data/helpers.js';
import { giveKey, soak, chopStump, left, buyFromTrader } from '../src/systems/hidden.js';
import { collectHut, useCharm, chooseCave, collectCave } from '../src/systems/helpers.js';
import { readBook, hasRead, masteryOpen, perksToClaim, claimPerk } from '../src/systems/books.js';

const farm = (fields) => { const S = freshFarm(fields); G.paused = false; G.P2 = null; G.cut = null; emit('game:loaded'); return S; };
const pond = MAPS.wilds.grid.flatMap((row, y) => [...row].flatMap((t, x) => (t === TILE.water && !(x === ICE_HOLE.x && y === ICE_HOLE.y) ? [[x, y]] : [])));

test('a crab pot: on water, one a tile, baited it fills by morning, its catch taken once, and lifted when empty', () => {
  const S = farm({ day: 3 }), [x, y] = pond[0]; S.kit.crabpot = 2; S.bag.bait = 1;
  assert.equal(placePot(0, 0), false); assert.equal(placePot(x, y), true); assert.equal(placePot(x, y), false); assert.equal(S.kit.crabpot, 1);
  emit('day:start', {}); assert.equal(S.pots[`${x},${y}`].catch, null, 'no bait, no catch');
  usePot(x, y, 'item'); assert.equal(S.bag.bait, 0); usePot(x, y, 'pick'); assert.ok(S.pots[`${x},${y}`], 'a baited pot stays');
  luck(0, () => emit('day:start', {})); const got = POT_CATCH[0][0]; assert.equal(S.pots[`${x},${y}`].catch, got);
  usePot(x, y, 'item'); assert.equal(S.bag[got], 1); assert.equal(S.fishLog[got], 1);
  assert.match(hear(() => usePot(x, y, 'item')).said.join(), /needs bait/); usePot(x, y, 'axe'); assert.deepEqual(S.pots, {}); assert.equal(S.kit.crabpot, 2);
  placePot(x, y); S.pots[`${x},${y}`].bait = true; luck(0.9999, () => emit('day:start', {})); assert.ok(TRASH[S.pots[`${x},${y}`].catch], 'now and then rubbish');
});

test('the gold pan works only where the water shimmers, and never in winter', () => {
  const S = farm({ day: 3 }); luck(0, () => emit('day:start', {})); assert.ok(S.shimmer);
  const { x, y } = S.shimmer, e = S.energy; assert.equal(panAt(x + 1, y), false); assert.equal(S.energy, e);
  luck(0.99, () => assert.equal(panAt(x, y), true)); assert.equal(S.energy, e - PAN.energy); assert.equal(S.shimmer, null);
  assert.ok(PAN.loot.some(([k]) => S.bag[k] > 0));
  S.day = 3 * 28 + 1; luck(0, () => emit('day:start', {})); assert.equal(S.shimmer, null); assert.match(hear(() => panAt(x, y)).said.join(), /frozen/);
});

test('the ice cleats hang on their peg once', () => {
  const S = farm(); MAPS.mine.grid = Array.from({ length: 5 }, () => Array(5).fill(TILE.caveFloor)); MAPS.mine.grid[2][2] = ICE.peg; MAPS.mine.grid[3][3] = ICE.tile;
  const at = { tx: 2, ty: 2, tile: ICE.peg, mapId: 'mine', item: 'item' };
  assert.equal(promptFor(at), 'Take the cleats'); assert.equal(runInteractions(at), true); assert.ok(S.wardrobe[ICE.cleats]);
  assert.equal(MAPS.mine.grid[2][2], ICE.pegEmpty); assert.equal(promptFor(at), null); assert.match(hear(() => runInteractions({ ...at, tile: ICE.pegEmpty })).said.join(), /empty/);
  assert.equal(iceAt('mine', 3 * 16 + 8, 3 * 16 + 10), true); assert.equal(iceAt('mine', 8, 10), false);
});

test('the forge: three gems at a rising price; nothing is taken for work it cannot do', () => {
  const S = farm({ weapon: 'cutlass' }), w = mainUid(), gem = Object.keys(FORGE_GEMS)[0];
  assert.equal(forgeGem(w, gem), false); S.bag[gem] = 9; S.bag.cinder = 500;
  for (let i = 0; i < FORGE_MAX; i++) { const had = S.bag.cinder; assert.equal(gemCost(w, gem).cinder, forgeCost(i)); assert.equal(forgeGem(w, gem), true); assert.equal(S.bag.cinder, had - forgeCost(i)); }
  assert.equal(forgeGem(w, gem), false); assert.equal(S.bag[gem], 9 - FORGE_MAX); assert.equal(gemCount(w), FORGE_MAX);
  S.bag.starstone = 40; let last = null;
  for (let i = 0; i < 20; i++) { S.bag.cinder = 500; const e = enchantWeapon(w); assert.ok(WEAPON_ENCHANTS[e]); assert.notEqual(e, last); last = e; }
});

// Found writing these: only one enchantment fits the hoe, so a second try took the starstone and left it with none.
test('enchanting a tool gives one that fits and differs, or takes nothing', () => {
  const S = farm();
  for (const t of ENCHANT_TOOLS) for (let i = 0; i < 4; i++) {
    Object.assign(S.bag, ENCHANT_COST); const was = S.toolEnch[t], left = toolEnchantsLeft(t), e = enchantTool(t);
    if (!left.length) { assert.equal(e, null); assert.equal(S.toolEnch[t], was, `${t} keeps ${was}`); assert.equal(S.bag.starstone, ENCHANT_COST.starstone); continue; }
    assert.ok(TOOL_ENCHANTS[e].tools.includes(t)); assert.notEqual(e, was); assert.equal(S.bag.starstone, 0);
  }
  assert.equal(S.toolEnch.hoe, 'efficient');
});

test('trinkets: the moth heals below ground, the magpie finds gold', () => {
  let S = farm({ trinket: 'lanternmoth' }); S.map = 'mine'; S.hp = 50; for (let i = 0; i < 31; i++) runUpdaters(0.1); assert.equal(S.hp, 51);
  S.map = 'farm'; for (let i = 0; i < 60; i++) runUpdaters(0.1); assert.equal(S.hp, 51);
  S = farm({ trinket: 'magpie' }); const g = S.gold; emit('monster:slain', { kind: 'slime', x: 0, y: 0, map: 'mine' }); assert.ok(S.gold > g);
});

test('the hidden places: the log wants a copper axe, the rubble a season, the grate a key; opened, they stay open', () => {
  const S = farm({ day: 3 }), use = (map, x, y, item) => landed(runInteractions({ tx: x, ty: y, tile: MAPS[map].grid[y][x], mapId: map, item }));
  assert.equal(MAPS.forest.grid[12][1], TILE.fallenLog); use('forest', 1, 12, 'axe'); assert.equal(S.gates.log, false);
  S.upgrades.axe = GATES.logAxe; use('forest', 1, 12, 'axe'); assert.equal(S.gates.log, true); assert.equal(MAPS.forest.grid[12][1], TILE.path);
  assert.equal(MAPS.wilds.grid[3][22], TILE.rubble); S.day = GATES.railDay; emit('day:start', {}); assert.equal(MAPS.wilds.grid[3][22], TILE.path);
  const y = MAPS.village.grid.findIndex((r) => r.includes(TILE.sewerGrate)), x = MAPS.village.grid[y].indexOf(TILE.sewerGrate);
  S.map = 'village'; use('village', x, y, 'item'); assert.equal(S.map, 'village'); giveKey(); use('village', x, y, 'item'); assert.equal(S.map, 'sewer');
  emit('game:loaded'); assert.equal(MAPS.forest.grid[12][1], TILE.path);
  const [a, b] = GROVE.stumps[0]; S.bag.hardwood = 0; S.energy = 200; while (S.groveStumps[`${a},${b}`]) landed(chopStump(a, b));
  assert.equal(S.bag.hardwood, GROVE.hardwood); assert.equal(chopStump(a, b), false); emit('day:start', {}); assert.ok(S.groveStumps[`${a},${b}`], 'back by morning');
});

test('the hot spring mends you for an hour of the day; the sewer trader keeps to the stock', () => {
  const S = farm({ gold: 1e6 }); S.energy = S.maxEnergy; S.hp = S.maxHp; assert.equal(soak(), false);
  S.energy = 10; S.hp = 1; const t = S.time; assert.equal(soak(), true); assert.deepEqual([S.energy, S.time], [10 + SPRING.energy, t + SPRING.minutes]); assert.ok(S.hp > 1 && S.hp <= S.maxHp);
  const daily = TRADER.stock.find((o) => o.daily), once = TRADER.stock.find((o) => o.once);
  if (daily) { for (let i = 0; i < daily.daily; i++) assert.equal(buyFromTrader(daily.key), true); assert.equal(buyFromTrader(daily.key), false); S.day++; assert.equal(left(daily), daily.daily); }
  if (once && !once.hearts) { assert.equal(buyFromTrader(once.key), true); S.day++; assert.equal(buyFromTrader(once.key), false); }
  S.gold = 0; assert.equal(buyFromTrader(TRADER.stock[0].key), false);
});

test('the helper hut picks ripe crops in its reach overnight, not in winter; a home charm brings you home once', () => {
  const S = farm({ day: 30 }), fp = HELPER_HUT.footprint, k = `${fp.x + fp.w},${fp.y}`, far = `${fp.x + fp.w + HELPER_HUT.reach + 3},${fp.y}`; S.built.helperhut = true;
  const sow = () => { S.soil = Object.fromEntries([k, far].map((q) => [q, { w: false, crop: { type: 'melon', age: CROPS.melon.days } }])); };
  sow(); S.day = 90; emit('day:start', {}); assert.deepEqual(S.hut, {}); sow(); S.day = 30; emit('day:start', {});
  assert.ok(S.soil[far].crop, 'out of reach'); const had = S.bag.melon; assert.equal(collectHut().length, 1); assert.ok(S.bag.melon > had); assert.deepEqual(collectHut(), []);
  S.kit.homecharm = 1; S.map = 'town'; assert.equal(useCharm(), true); assert.equal(S.map, HOME.map); assert.equal(useCharm(), false);
});

test('the farm cave opens with your earnings, takes one choice, and holds what the night brought', () => {
  const S = farm(); assert.equal(chooseCave('bats'), false); S.earned = CAVE.opensAt; emit('day:start', {});
  assert.equal(MAPS.farm.grid[CAVE.mouth.y][CAVE.mouth.x], TILE.farmCave); assert.equal(chooseCave('bears'), false); assert.equal(chooseCave('logs'), true); assert.equal(chooseCave('bats'), false);
  luck(0, () => emit('day:start', {})); assert.equal(collectCave().length, 1); assert.equal(S.bag.mushroom, CAVE.logs.count); assert.deepEqual(collectCave(), []);
});

test('books teach once if they are a power; mastery opens when every skill is at its peak, a perk a level', () => {
  const S = farm(), skill = Object.keys(BOOKS).find((k) => BOOKS[k].skill), power = Object.keys(BOOKS).find((k) => BOOKS[k].power);
  assert.equal(readBook(skill), false); S.bag[skill] = 1; const s = BOOKS[skill].skill, xp = S.skills[s] || 0; readBook(skill); assert.equal(S.skills[s], xp + BOOK_XP);
  S.bag[power] = 2; assert.equal(readBook(power), true); assert.ok(hasRead(power)); assert.equal(readBook(power), false); assert.equal(S.bag[power], 1, 'the second copy is kept');
  assert.equal(masteryOpen(), false); for (const k of Object.keys(SKILLS)) S.skills[k] = 1e6; assert.equal(masteryOpen(), true);
  const [a, b] = Object.keys(SKILLS); assert.equal(claimPerk(a), false); S.mastery.xp = 0; emit('gather', { skill: a, xp: MASTERY_XP[0] });
  assert.equal(perksToClaim(), 1); assert.equal(claimPerk(a), true); assert.equal(claimPerk(a), false); assert.equal(claimPerk(b), false);
});
