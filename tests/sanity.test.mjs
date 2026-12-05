// Roadmap 138a: sanity and the night. A normal day never touches it; after 2 am it drains; one night without sleep,
// never two; collapse at zero; sleep restores it.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { merge } from '../src/core/state.js';
import { SANITY } from '../src/data/sanity.js';
import { drainRate, drainTick, mind, stageOf, lit } from '../src/systems/sanity.js';
import { sleep } from '../src/systems/days.js';
import { freshFarm } from './setup.mjs';

const TWO = 26 * 60;
beforeEach(() => {
  freshFarm({ map: 'farm' });
  G.S.sanity.shown = true;                          // the Lamplighter's scene is past
  G.S.cutscenes = { ...G.S.cutscenes, nightfall: 1, passout: 1 };
});
// Runs the clock's sanity side from the current time for `hours`, ten minutes at a time; stops if the day turns.
const night = (hours) => { const day = G.S.day; for (let i = 0; i < hours * 6 && G.S.day === day; i++) { G.S.time += 10; drainTick(10); } };

test('a normal day never touches sanity', () => {
  G.S.time = 6 * 60;
  night(19.5);   // to 1:30 am
  assert.equal(G.S.sanity.v, 100);
});

test('after 2 am it drains 15 an hour in the dark, 10 in light', () => {
  G.S.time = TWO; assert.equal(drainRate(), 15);
  G.S.map = 'house'; assert.ok(lit()); assert.equal(drainRate(), 10);
  G.S.map = 'village'; assert.equal(drainRate(), 15);
  G.S.projects = { ...G.S.projects, lamps: true }; assert.equal(drainRate(), 10, 'the street lamps light the village');
});

test('badly hurt, it drains at any hour', () => {
  G.S.time = 12 * 60; G.S.hp = G.S.maxHp * 0.4;
  assert.equal(drainRate(), SANITY.hurt);
  G.S.hp = G.S.maxHp * 0.6;
  assert.equal(drainRate(), 0);
});

test('being hurt wears at it gently: a whole day under half health leaves you still steady', () => {
  assert.ok(SANITY.hurt <= 2, 'at most 2 an hour');
  assert.ok(SANITY.max - SANITY.hurt * 20 >= 60, '20 hours hurt: not past steady');
});

test('sleep before 2 am restores all of it; after 2 am at least 70', () => {
  G.S.sanity.v = 20; G.S.time = 23 * 60; sleep(false);
  assert.equal(G.S.sanity.v, 100);
  G.S.sanity.v = 40; G.S.time = TWO + 60; sleep(false);
  assert.equal(G.S.sanity.v, SANITY.lateSleep);
});

test('one night without sleep: dawn comes around you, no energy back, sleepless', () => {
  const day = G.S.day;
  G.S.time = TWO; G.S.energy = 80; G.S.x = 100; G.S.y = 120;
  night(4);
  assert.equal(G.S.time, SANITY.dawn);
  assert.ok(G.S.sanity.v > 30 && G.S.sanity.v < 50, `about 40 at dawn, got ${G.S.sanity.v}`);
  sleep(false, { awake: true });
  assert.equal(G.S.day, day + 1);
  assert.equal(G.S.energy, 80, 'only sleep restores energy');
  assert.equal(G.S.map, 'farm'); assert.equal(G.S.x, 100);
  assert.equal(G.S.sanity.sleepless, true);
});

test('sleepless, nothing but sleep raises it past 50', () => {
  G.S.sanity = { v: 45, sleepless: true, shown: true };
  mind(20, 'meal');
  assert.equal(G.S.sanity.v, SANITY.sleeplessCap);
  sleep(false);
  assert.equal(G.S.sanity.sleepless, false);
  assert.equal(G.S.sanity.v, 100);
});

test('never two nights: a second night always ends before dawn, even in light', () => {
  for (const map of ['farm', 'house']) {
    freshFarm({ map }); G.S.cutscenes = { ...G.S.cutscenes, nightfall: 1, passout: 1 };
    G.S.sanity = { v: SANITY.sleeplessCap, sleepless: true, shown: true };
    const day = G.S.day; G.S.time = TWO;
    night(4);
    assert.equal(G.S.day, day + 1, `collapsed on the ${map}`);
    assert.ok(G.S.time === 6 * 60, 'the night ended in a collapse, not at dawn');
  }
});

test('collapse: home, half energy, sanity 60, no gold lost', () => {
  const gold = G.S.gold;
  G.S.time = TWO + 120; G.S.sanity.v = 1;
  night(1);
  assert.equal(G.S.map, 'house');
  assert.equal(G.S.energy, Math.round(G.S.maxEnergy * SANITY.collapse.energy));
  assert.equal(G.S.sanity.v, SANITY.collapse.sanity);
  assert.equal(G.S.gold, gold);
});

test('stages by sanity', () => {
  assert.equal(stageOf(100).id, 'steady');
  assert.equal(stageOf(40).id, 'uneasy');
  assert.equal(stageOf(20).id, 'shaken');
  assert.equal(stageOf(5).id, 'breaking');
});

test('saves: old ones start full with the meter hidden; values are kept and clamped', () => {
  assert.deepEqual(merge({ day: 3, gold: 0 }).sanity, { v: 100, sleepless: false, shown: false });
  assert.deepEqual(merge({ day: 3, gold: 0, sanity: { v: 42, sleepless: true, shown: true } }).sanity, { v: 42, sleepless: true, shown: true });
  assert.equal(merge({ day: 3, gold: 0, sanity: { v: 900 } }).sanity.v, 100);
});
