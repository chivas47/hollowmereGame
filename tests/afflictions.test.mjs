// v397 (roadmap 127): creatures' debuffs: every creature and boss has one, a landed blow gives it on its chance
// (bosses always, a charge where it says so), and each mechanic a debuff changes does what its tooltip says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { MONSTERS } from '../src/data/monsters.js';
import { DEBUFFS, AFFLICTIONS } from '../src/data/debuffs.js';
import { isDamageType } from '../src/data/damage.js';
import { apply, has, statuses, value, flag, statusDef, tick } from '../src/systems/status/index.js';
import { speedMult } from '../src/systems/buffs.js';
import { hurtPlayer } from '../src/systems/health.js';
import { useEnergy, placePlayer } from '../src/systems/world.js';
import { eat } from '../src/systems/cooking.js';
import { slimes, spawnSlimes, strikeArea } from '../src/systems/monsters.js';
import { act } from '../src/systems/interact.js';
import { recalcStats } from '../src/systems/upgrades.js';
import { HOTBAR } from '../src/data/hotbar.js';
import '../src/systems/afflictions.js';
import { freshFarm, withRolls } from './setup.mjs';

const go = () => { freshFarm(); G.S.time = 600; G.S.hp = G.S.maxHp = 100; G.paused = false; G.cut = null; G.hurtT = 0; G.graceT = 0; G.block = 0; G.dialog = { you: false, p2: false }; G.keys = {}; slimes.length = 0; };
const blow = (kind, extra = {}, roll = 0) => withRolls([roll, roll, roll], () => { G.hurtT = 0; hurtPlayer(10, G.S.x + 10, G.S.y, { source: { kind, ...extra }, heavy: !!extra.heavy }); });
const kinds = Object.keys(MONSTERS);

test('every creature and boss gives a defined debuff with a damage type that exists; bosses on every blow', () => {
  for (const k of kinds) {
    const a = AFFLICTIONS[k];
    assert.ok(a, `${k} has an affliction`);
    assert.ok(statusDef(a.status), `${k}: ${a.status} is defined`);
    assert.ok(a.chance > 0 && a.chance <= 1, k);
    if (a.type) assert.ok(isDamageType(a.type), `${k}: ${a.type}`);
    if (MONSTERS[k].boss) assert.equal(a.chance, 1, `${k} is a boss`);
  }
  for (const [id, d] of Object.entries(DEBUFFS)) assert.equal(d.kind, 'debuff', id);
});

test('a landed blow gives its debuff on its chance; a miss of the roll, a blocked blow or farmer two do not', () => {
  go(); blow('slime', {}, 0.29);
  assert.ok(has('player', 'slimed'));
  go(); blow('slime', {}, 0.31);
  assert.ok(!has('player', 'slimed'), 'above its 30% chance');
  go(); G.block = 1; blow('slime');
  assert.ok(!has('player', 'slimed'), 'a blocked blow lands nothing');
  go(); blow('beetle');
  assert.ok(!has('player', 'offbalance'), 'the beetle only on its charge');
  blow('beetle', { heavy: true });
  assert.ok(has('player', 'offbalance'));
  go(); blow('rimehorn', {}, 0.99);
  assert.ok(has('player', 'deepfreeze'), 'a boss: every blow');
});

test('slowing, armour, damage taken and heavy blows reach the numbers the game uses', () => {
  go();
  apply('player', 'slimed'); assert.ok(Math.abs(speedMult() - 0.7) < 1e-9);
  go(); hurtPlayer(10, G.S.x + 10, G.S.y); const plain = 100 - G.S.hp;
  go(); apply('player', 'bonefracture'); hurtPlayer(10, G.S.x + 10, G.S.y);
  assert.equal(100 - G.S.hp, plain + 2, 'bone fracture: defense -2');
  go(); apply('player', 'deathmark'); hurtPlayer(10, G.S.x + 10, G.S.y);
  assert.equal(100 - G.S.hp, Math.round(plain * 1.3), 'death mark: +30% damage taken');
  go(); apply('player', 'brittle'); hurtPlayer(10, G.S.x + 10, G.S.y, { heavy: true });
  assert.equal(100 - G.S.hp, Math.round(plain * 1.5), 'brittle: a charge hits 50% harder');
});

test('a miss chance makes swings miss, shown as Miss; a knockdown stops swings and tools but not moving', () => {
  go(); G.S.map = 'farm'; placePlayer('farm', 10, 10, 'right');
  spawnSlimes('farm', 1); const m = slimes[0]; m.x = G.S.x + 12; m.y = G.S.y; m.hp = 1000;
  const misses = []; on('combat:miss', (e) => misses.push(e));
  apply('player', 'dazzled');
  withRolls([0, 0, 0, 0], () => strikeArea(G.S.x, G.S.y - 4, 40, 1));
  assert.equal(m.hp, 1000); assert.equal(misses.length, 1);
  go(); G.S.map = 'farm'; placePlayer('farm', 10, 10, 'right');
  spawnSlimes('farm', 1); const n = slimes.at(-1); n.x = G.S.x + 12; n.y = G.S.y; n.hp = 1000;
  apply('player', 'knockeddown');
  G.S.slot = HOTBAR.indexOf('sword'); act();
  assert.equal(n.hp, 1000, 'no swing while knocked down');
  assert.ok(!flag('player', 'immobile'));
});

test('rooted, frozen solid: you cannot move; Deep freeze becomes frozen solid at four stacks; Overgrown roots first', () => {
  go(); placePlayer('farm', 10, 10, 'right');
  apply('player', 'frozensolid');
  const x = G.S.x; G.keys = { right: true };
  for (let i = 0; i < 5; i++) runUpdaters(0.05);
  assert.equal(G.S.x, x);
  go();
  for (let i = 0; i < 3; i++) apply('player', 'deepfreeze');
  assert.ok(has('player', 'deepfreeze') && !has('player', 'frozensolid'));
  apply('player', 'deepfreeze');
  assert.ok(has('player', 'frozensolid') && !has('player', 'deepfreeze'));
  go(); apply('player', 'overgrown');
  assert.ok(has('player', 'rooted') && flag('player', 'immobile'));
  tick(1.6); assert.ok(!has('player', 'rooted') && has('player', 'overgrown'), 'rooted briefly, slowed hands longer');
});

test('energy: tools cost more when overheated; drains are gentle; soul drained lowers max energy until it ends', () => {
  go(); G.S.energy = 50;
  apply('player', 'overheated'); useEnergy(2);
  assert.equal(G.S.energy, 47);
  go(); G.S.energy = 50; apply('player', 'choked');
  for (let i = 0; i < 90; i++) tick(0.1);
  assert.equal(G.S.energy, 48, 'choked: 1 every 4 s over its 8 s');
  go(); recalcStats(); const top = G.S.maxEnergy;
  apply('player', 'souldrained'); assert.equal(G.S.maxEnergy, top - 20);
  tick(21); assert.equal(G.S.maxEnergy, top);
});

test('healing: haunted halves what food heals; an ancient curse holds health under three quarters', () => {
  go(); const k = 'egg'; G.S.hp = 10; G.S.bag[k] = 2;
  eat(k); const full = G.S.hp - 10;
  G.S.hp = 10; apply('player', 'haunted'); eat(k);
  assert.ok(full > 0 && G.S.hp - 10 === Math.round(full / 2), `${G.S.hp - 10} against ${full}`);
  go(); apply('player', 'ancientcurse');
  assert.equal(G.S.hp, 75);
});

test('thorns bleed only while you move; electrified interrupts; sandblind narrows the light; the prism picks one weakness', () => {
  go(); apply('player', 'thorned'); G.moving = false;
  tick(1.01); assert.equal(G.S.hp, 100, 'standing still');
  G.moving = true; tick(1.01); assert.equal(G.S.hp, 99);
  G.moving = false;
  go(); apply('player', 'electrified'); tick(2.01);
  assert.ok(has('player', 'interrupted') && flag('player', 'noAttack'));
  go(); apply('player', 'sandblind'); assert.ok(Math.abs(value('vision') - 0.65) < 1e-9);
  go(); withRolls([0.3], () => apply('player', 'prismatic'));
  const weak = ['fire', 'frost', 'poison', 'shock'].filter((t) => value(`resist_${t}`) < 0);
  assert.deepEqual(weak, ['frost'], 'one, as rolled');
});

test('the HUD hides helper statuses; debuffs are never saved', () => {
  go(); apply('player', 'electrified'); tick(2.01);
  assert.ok(statusDef('interrupted').hidden);
  for (const id of Object.keys(DEBUFFS)) assert.equal(statusDef(id).save, false, id);
  assert.ok(statuses('player').length >= 1);
});
