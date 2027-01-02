// Roadmap 455: what raises max energy is shared, so both farmers' limits follow it at once, whoever set it off.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { DISHES } from '../src/data/cooking.js';
import { UPGRADES } from '../src/data/upgrades.js';
import { join, leave, asThem } from '../src/systems/partner.js';
import { eat } from '../src/systems/cooking.js';
import { buyUpgrade, recalcStats } from '../src/systems/upgrades.js';
import { apply, tick } from '../src/systems/status/index.js';
import { syncEnergyBonus } from '../src/systems/skills.js';
import '../src/systems/afflictions.js';
import { freshFarm } from './setup.mjs';

const MEAL = Object.keys(DISHES).find((k) => DISHES[k].buff?.maxEnergy), N = DISHES[MEAL].buff.maxEnergy;
const tops = () => [G.S.maxEnergy, G.S.partner.maxEnergy];
let was;
const up = (n, why) => assert.deepEqual(tops(), was.map((t) => t + n), why);
beforeEach(() => { freshFarm(); leave(); join(); recalcStats(); was = tops(); G.S.energy = G.S.partner.energy = 100; });

for (const [who, as] of [['you', (fn) => fn()], ['farmer two', asThem]]) {
  test(`a meal ${who} eat raises both limits, and ends for both`, () => {
    G.S.bag[MEAL] = 1; as(() => eat(MEAL)); up(N);
    const other = who === 'you' ? G.S.partner : G.S; assert.equal(other.energy, 100, 'only the eater is fed');
    G.S.energy = G.S.maxEnergy; G.S.partner.energy = G.S.partner.maxEnergy;
    G.S.time += DISHES[MEAL].mins || 600; tick(0.1); up(0);
    assert.deepEqual([G.S.energy, G.S.partner.energy], was, 'nobody keeps more than their limit');
  });
  test(`a wishfruit ${who} eat raises both`, () => { G.S.bag.wishfruit = 1; as(() => eat('wishfruit')); up(34); });
  test(`a bigger house ${who} buy raises both`, () => {
    const t = UPGRADES.house.tiers, n = t[G.S.upgrades.house + 1]; G.S.gold = 1e7; for (const k of Object.keys(n.needs || {})) G.S.bag[k] = 999;
    const from = t[G.S.upgrades.house].energy;
    as(() => assert.ok(buyUpgrade('house'))); up(n.energy - from);
  });
}

test('each keeps their own skills\' part, and a creature\'s drain is yours alone', () => {
  G.S.partner.skills.farming = 1e6; asThem(syncEnergyBonus);
  assert.ok(G.S.partner.maxEnergy > was[1]); assert.equal(G.S.maxEnergy, was[0]);
  const theirs = G.S.partner.maxEnergy; apply('player', 'souldrained');
  assert.ok(G.S.maxEnergy < was[0]); assert.equal(G.S.partner.maxEnergy, theirs);
});
