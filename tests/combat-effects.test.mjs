// Roadmap 137i: the shield, reflection and lifesteal effects in play. The guardian ring sometimes raises a guard that
// soaks up damage; the Prism Golem sends a twentieth of a blow back; a Mourning haunt heals by half of what it takes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { resolveHit, has as hasStatus } from '../src/systems/status/index.js';
import { slimes, innate } from '../src/systems/monsters.js';
import { hurtPlayer } from '../src/systems/health.js';
import { MONSTERS, statAt } from '../src/data/monsters.js';
import { sentBack } from '../tools/delver.mjs';
import { RINGS, GUARD, DROP_POOL } from '../src/data/weapons.js';
import { STATUSES } from '../src/data/statuses.js';
import { freshFarm } from './setup.mjs';
import { equip, giveGear } from '../src/systems/gear.js';

const go = () => { freshFarm(); G.S.time = 600; G.S.hp = G.S.maxHp = 100; G.paused = false; G.cut = null; G.hurtT = 0; G.graceT = 0; G.block = 0; G.dialog = { you: false, p2: false }; G.keys = {}; slimes.length = 0; return G.S; };
const creature = (kind, hp) => { const m = { kind, hp, x: 0, y: 0 }; slimes.length = 0; slimes.push(m); innate(m); return m; };

test('the guardian ring sometimes raises a guard that soaks up the next 20 damage', () => {
  const S = go(); equip(giveGear('guardring'));
  const rnd = Math.random; Math.random = () => 0;   // the 1 in 10 comes up
  try { hurtPlayer(5, G.S.x + 10, G.S.y); } finally { Math.random = rnd; }
  assert.ok(hasStatus('player', GUARD.status), 'guarded');
  const hit = resolveHit({ amount: 15, target: 'player' });
  assert.equal(hit.amount, 0); assert.equal(hit.absorbed, 15);
  assert.equal(resolveHit({ amount: 15, target: 'player' }).amount, 10, 'five left, then it breaks');
  assert.ok(!hasStatus('player', GUARD.status));
});

test('without the ring, or when the dice say no, there is no guard', () => {
  const S = go();
  const rnd = Math.random; Math.random = () => 0;
  try { hurtPlayer(5, G.S.x + 10, G.S.y); } finally { Math.random = rnd; }
  assert.ok(!hasStatus('player', GUARD.status));
});

test('the Prism Golem sends a twentieth of your blow back at you', () => {
  const S = go(); S.hp = 100; S.maxHp = 100;
  const m = creature('prismgolem', 500);
  const hit = resolveHit({ amount: 40, target: m, source: 'player' });
  assert.equal(hit.reflect, 2);
  assert.equal(S.hp, 98);
});

// 258: at a quarter, beating it by sword cost 1,400 health: more than any farmer has, with any sword.
test('nothing that sends blows back costs more than about two bars of health to beat', () => {
  assert.equal(sentBack('prismgolem'), 0.05); assert.equal(sentBack('boneabbot'), 0);
  for (const k of Object.keys(MONSTERS)) assert.ok(sentBack(k) * statAt(k, 'hp', 120) <= 300, `${k}: ${sentBack(k) * statAt(k, 'hp', 120)} health`);
});

test('a Mourning haunt heals by half of what it takes from you, never past full', () => {
  go();
  const m = creature('haunt', 16); m.hp = 8;
  resolveHit({ amount: 6, target: 'player', source: m });
  assert.equal(m.hp, 11);
  resolveHit({ amount: 40, target: 'player', source: m });
  assert.equal(m.hp, 16, 'no higher than it started');
});

test('the data hangs together', () => {
  for (const [k, d] of Object.entries(MONSTERS)) for (const id of d.statuses || []) assert.ok(STATUSES[id], `${k}: ${id}`);
  assert.ok(RINGS.guardring);
  assert.ok(DROP_POOL(60, 'hollow').includes('guardring') && DROP_POOL(10, 'vent').includes('guardring'));
  assert.ok(!DROP_POOL(20, 'hollow').includes('guardring'), 'deep only');
});
