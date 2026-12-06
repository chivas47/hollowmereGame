// The difficulty setting: Normal changes nothing, Easy and Hard scale creatures' blows and health; a change counts
// from the next mine floor or area, never mid-fight; old saves load as Normal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { merge, newState } from '../src/core/state.js';
import { DIFFICULTIES } from '../src/data/difficulty.js';
import { difficulty, activeDifficulty, pending, setDifficulty, creatureDamage } from '../src/systems/difficulty.js';
import { enterMine, leaveMine } from '../src/systems/mine.js';
import { slimes, hitMonster } from '../src/systems/monsters.js';
import { freshFarm } from './setup.mjs';

test('a new farm is Normal, and Normal is the game as balanced', () => {
  freshFarm();
  assert.equal(G.S.difficulty, 'normal');
  assert.equal(DIFFICULTIES.normal.dmg, 1);
  assert.equal(DIFFICULTIES.normal.hp, 1);
  assert.equal(creatureDamage(10), 10);
});

test('old saves load as Normal; a junk value falls back to Normal; a choice is kept', () => {
  const old = newState(); delete old.difficulty;
  assert.equal(merge(old).difficulty, 'normal');
  assert.equal(merge({ ...newState(), difficulty: 'nightmare' }).difficulty, 'normal');
  assert.equal(merge({ ...newState(), difficulty: 'hard' }).difficulty, 'hard');
});

test('Easy is gentler and Hard is harsher on both counts', () => {
  assert.ok(DIFFICULTIES.easy.dmg < 1 && DIFFICULTIES.easy.hp < 1);
  assert.ok(DIFFICULTIES.hard.dmg > 1 && DIFFICULTIES.hard.hp > 1);
});

const now = (k) => { setDifficulty(k); emit('map:changed', G.S.map); };   // chosen, then a new area

test('a change waits for the next area or mine floor', () => {
  freshFarm(); now('normal');
  setDifficulty('hard');
  assert.equal(difficulty(), 'hard'); assert.equal(activeDifficulty(), 'normal'); assert.ok(pending());
  assert.equal(creatureDamage(10), 10, 'not mid-fight');
  emit('map:changed', 'town');
  assert.equal(activeDifficulty(), 'hard'); assert.ok(!pending());
  setDifficulty('easy');
  assert.equal(creatureDamage(10), 10 * DIFFICULTIES.hard.dmg);
  enterMine(2);
  assert.equal(creatureDamage(10), 10 * DIFFICULTIES.easy.dmg, 'a new floor brings it in');
  leaveMine();
  setDifficulty('bogus'); assert.equal(difficulty(), 'easy');
  now('normal');
});

test('a loaded farm starts at its saved difficulty', () => {
  freshFarm(); G.S.difficulty = 'hard'; emit('game:loaded');
  assert.equal(activeDifficulty(), 'hard');
  now('normal');
});

test('a hit on a creature takes off less on Hard and more on Easy', () => {
  freshFarm();
  enterMine(3);
  const m = slimes.find((s) => !s.hidden && !s.shell && s.hp > 20) || slimes[0];
  assert.ok(m, 'a creature on the floor');
  m.hidden = false; m.shell = false; m.bs = undefined; m.ph = 'solid';
  const took = (k) => { now(k); m.hp = 1000; hitMonster(m, 6, 0, 0, false, true); return 1000 - m.hp; };
  const normal = took('normal');
  assert.ok(Math.abs(took('hard') - normal / DIFFICULTIES.hard.hp) < 1e-9);
  assert.ok(Math.abs(took('easy') - normal / DIFFICULTIES.easy.hp) < 1e-9);
  leaveMine();
  now('normal');
});
