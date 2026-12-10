// v402 (roadmap 128d): the new kinds: helmets, chest armor, gloves, amulets, off hands (shields that block, tomes
// that teach, catalysts that add an element, a parrying dagger) and two-handed staffs with their sweep.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on, emit } from '../src/core/events.js';
import '../src/systems/skills.js';
import { GEAR_BASES, slotsFor } from '../src/data/gear.js';
import { WEAPONS, WEAPON_KINDS, SPECIALS } from '../src/data/weapons.js';
import { WEAPONS_SHEET } from '../src/data/sprites.js';
import { COMBO, TRAILS } from '../src/data/animation.js';
import { giveGear, equip, wornIn, describePiece, elementalHit, compareWith } from '../src/systems/gear.js';
import { droppable } from '../src/systems/gearRolls.js';
import { value } from '../src/systems/status/index.js';
import { hurtPlayer } from '../src/systems/health.js';
import { slimes, spawnSlimes, strikeArea } from '../src/systems/monsters.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm, withRolls } from './setup.mjs';

const go = () => { freshFarm(); G.S.hp = G.S.maxHp = 100; G.paused = false; G.cut = null; G.hurtT = 0; G.graceT = 0; G.block = 0; G.dialog = { you: false, p2: false }; slimes.length = 0; };

test('every slot has pieces now, each fitting it, with stats that are attributes', () => {
  for (const kind of ['helmet', 'chest', 'gloves', 'amulet', 'offhand']) {
    const list = Object.values(GEAR_BASES).filter((b) => b.kind === kind);
    assert.ok(list.length >= 3, kind);
    for (const b of list) assert.ok(slotsFor(kind).length && Number.isFinite(b.level) && b.color, b.name);
  }
  assert.ok(Object.values(GEAR_BASES).some((b) => b.sub === 'shield') && Object.values(GEAR_BASES).some((b) => b.sub === 'catalyst'));
});

test('staffs: a fourth weapon kind, two-handed, with reach, a combo, a trail, a special and sheet art', () => {
  assert.ok(WEAPON_KINDS.staff.reach > WEAPON_KINDS.club.reach);
  assert.ok(COMBO.staff && TRAILS.staff && SPECIALS.staff);
  for (const k of ['ashstaff', 'thornstaff', 'crystalstaff']) {
    assert.equal(WEAPONS[k].kind, 'staff'); assert.equal(GEAR_BASES[k].hands, 2); assert.ok(WEAPONS_SHEET.order.includes(k));
  }
  go();
  equip(giveGear('woodshield'));
  assert.equal(wornIn('offHand'), 'woodshield');
  equip(giveGear('ashstaff'));
  assert.equal(wornIn('mainHand'), 'ashstaff'); assert.equal(wornIn('offHand'), null, 'a staff takes both hands');
  assert.equal(equip('woodshield'), null, 'no shield beside it');
  assert.equal(describePiece('ashstaff').type, 'Two-handed staff');
});

test('armor adds up through the calculator: helmet, chest and shield defense', () => {
  go();
  for (const k of ['ironhelm', 'chainmail', 'ironshield']) equip(giveGear(k));
  assert.equal(value('defense'), 2 + 3 + 2);
  assert.equal(describePiece('ironshield').type, 'Shield');
});

test('a shield blocks a share of creature blows, never lava', () => {
  go(); equip(giveGear('towershield'));
  withRolls([0.01, 0.01], () => hurtPlayer(10, G.S.x + 10, G.S.y, { source: { kind: 'slime' } }));
  assert.equal(G.S.hp, 100, 'blocked');
  G.hurtT = 0;
  withRolls([0.01, 0.01], () => hurtPlayer(10, G.S.x + 10, G.S.y, { type: 'fire' }));
  assert.ok(G.S.hp < 100, 'lava is never blocked');
});

test('a tome adds skill XP; a catalyst adds its share of each blow as its element', () => {
  go(); equip(giveGear('scholarstome'));
  G.S.skills.farming = 0;
  emit('gather', { skill: 'farming', xp: 100 });
  assert.ok(Math.abs(G.S.skills.farming - 108) < 1e-9, `the tome: 8% more XP (${G.S.skills.farming})`);
  go(); placePlayer('farm', 10, 10, 'right'); G.S.map = 'farm';
  equip(giveGear('embercore'));
  assert.deepEqual(elementalHit(), { type: 'fire', share: 0.15 });
  spawnSlimes('farm', 1); const m = slimes[0]; m.x = G.S.x + 12; m.y = G.S.y; m.hp = 1000; m.frozen = 0;
  const hits = []; on('monster:hit', (h) => hits.push(h.dmg));
  withRolls([0.99, 0.99, 0.99, 0.99], () => strikeArea(G.S.x, G.S.y - 4, 40, 1));
  assert.equal(hits.length, 2, 'the blow and its fire');
  assert.ok(Math.abs(hits[1] - hits[0] * 0.15) < 1e-6);
});

test('the new kinds drop from their own level', () => {
  const at = (lv) => Object.keys(droppable(lv));
  assert.ok(at(1).includes('leathercap') && !at(1).includes('umbriteplate') && !at(1).includes('stormglass'));
  assert.ok(at(130).includes('umbriteplate') && at(130).includes('stormglass') && at(130).includes('crystalstaff'));
});

test('the comparison counts what an off hand gives up: a shield against a worn catalyst loses its element', () => {
  go(); equip(giveGear('embercore'));
  const c = compareWith(giveGear('woodshield'));
  assert.ok(c.changes.some((x) => x.label === 'of each hit as fire' && x.delta === -0.15 && !x.better), JSON.stringify(c.changes));
});

test('the weapon slot is named for the weapon in hand, not always a sword', async () => {
  const { freshFarm } = await import('./setup.mjs');
  const { weaponKind, weaponLabel } = await import('../src/systems/gear.js');
  for (const k of Object.keys(WEAPON_KINDS)) assert.ok(WEAPON_KINDS[k].name?.length <= 6, `${k}: a short name fits the slot`);
  for (const [key, kind, name] of [['oldblade', 'Sword', 'Old blade'], ['dirk', 'Dagger', 'Iron dirk'], ['club', 'Club', 'Oak club'], ['ashstaff', 'Staff', 'Ash staff']]) {
    freshFarm({ weapons: [key], weapon: key });
    assert.equal(weaponKind().name, kind, key);
    assert.equal(weaponLabel(), name, key);
  }
});
