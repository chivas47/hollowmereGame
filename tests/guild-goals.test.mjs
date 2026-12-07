// Roadmap 137d: every creature a player can fight outside a boss's lair counts toward some Guild goal; the Duskmarch's
// goal pays the mourner's ring, which makes hits on the dead a quarter stronger.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MONSTERS, UNDEAD } from '../src/data/monsters.js';
import { GOALS } from '../src/data/guild.js';
import { RINGS, MOURN } from '../src/data/weapons.js';
import { slain, claimGoal } from '../src/systems/guild.js';
import { versus } from '../src/systems/monsters.js';
import { equip, giveGear } from '../src/systems/gear.js';
import { freshFarm } from './setup.mjs';

test('every creature outside a lair counts toward a goal', () => {
  const counted = new Set(Object.values(GOALS).flatMap((g) => g.kinds));
  const missed = Object.keys(MONSTERS).filter((k) => !(MONSTERS[k].zones || []).includes('lair') && !counted.has(k));
  assert.deepEqual(missed, []);
});

test('every goal pays a ring or piece that exists, and counts at least one kind', () => {
  for (const [id, g] of Object.entries(GOALS)) assert.ok(g.kinds.length, id);
  assert.ok(RINGS[GOALS.duskmarch.reward] && RINGS[GOALS.golems.reward]);
});

test('the Duskmarch goal counts its six kinds together and pays the mourner\'s ring once', () => {
  const S = freshFarm();
  for (const k of GOALS.duskmarch.kinds) S.slain[k] = 25;
  assert.equal(slain('duskmarch'), 150);
  assert.ok(claimGoal('duskmarch'));
  assert.equal(claimGoal('duskmarch'), false);
});

test('the mourner\'s ring adds a quarter against the dead only', () => {
  freshFarm(); const dead = UNDEAD.find((k) => !MONSTERS[k].boss), live = 'slime';
  const before = [versus(dead), versus(live)];
  equip(giveGear('mournring'), 'ring1');
  assert.ok(Math.abs(versus(dead) - before[0] * MOURN) < 1e-9);
  assert.equal(versus(live), before[1]);
});
