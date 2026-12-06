// The difficulty setting: Normal changes nothing, Easy and Hard scale creatures' blows and health at the moment of a
// hit (so a change mid-fight counts at once), old saves load as Normal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { merge, newState } from '../src/core/state.js';
import { DIFFICULTIES } from '../src/data/difficulty.js';
import { difficulty, setDifficulty, creatureDamage } from '../src/systems/difficulty.js';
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

test('blows scale with the difficulty, and switching counts at once', () => {
  freshFarm();
  setDifficulty('hard'); assert.equal(creatureDamage(10), 10 * DIFFICULTIES.hard.dmg);
  setDifficulty('easy'); assert.equal(creatureDamage(10), 10 * DIFFICULTIES.easy.dmg);
  setDifficulty('bogus'); assert.equal(difficulty(), 'easy');
});

test('a hit on a creature takes off less on Hard and more on Easy, on creatures already out', () => {
  freshFarm();
  enterMine(3);
  const m = slimes.find((s) => !s.hidden && !s.shell && s.hp > 20) || slimes[0];
  assert.ok(m, 'a creature on the floor');
  m.hidden = false; m.shell = false; m.bs = undefined; m.ph = 'solid';
  const took = (k) => { setDifficulty(k); m.hp = 1000; hitMonster(m, 6, 0, 0, false, true); return 1000 - m.hp; };
  const normal = took('normal');
  assert.ok(Math.abs(took('hard') - normal / DIFFICULTIES.hard.hp) < 1e-9);
  assert.ok(Math.abs(took('easy') - normal / DIFFICULTIES.easy.hp) < 1e-9);
  setDifficulty('normal');
  leaveMine();
});
