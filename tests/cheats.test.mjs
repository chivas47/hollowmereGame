// v363: cheat mode for testing. The code word turns it on, the clock stands still, one rock hit goes a floor down,
// and every resource stays topped up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { TICK } from '../src/core/constants.js';
import { runUpdaters, runInteractions } from '../src/core/registry.js';
import { ROCKS } from '../src/data/minerals.js';
import { MAPS } from '../src/data/maps.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import '../src/systems/clock.js';
import { CHEAT_CODE, PLENTY, typeCode, topUp, setCheat } from '../src/systems/cheats.js';
import { freshFarm, landed } from './setup.mjs';

const tileAt = (x, y) => MAPS.mine.grid[y][x];
const typeAll = (text) => { let b = '', done = false; for (const ch of text) { const t = typeCode(b, ch); b = t.buffer; done = done || t.done; } return done; };

test('typing the code word completes it; its letters are eaten, others are not', () => {
  assert.equal(typeAll(CHEAT_CODE), true);
  assert.equal(typeAll('NunoMenezes'), true);
  assert.equal(typeAll('xxnunomenezes'), true);
  assert.equal(typeAll('nunnunomenezes'), true);   // a slip restarts from the n
  assert.equal(typeAll('nunomenezs'), false);
  assert.equal(typeCode('', 'n').eat, true);
  assert.equal(typeCode('', 'w').eat, false);
  assert.equal(typeCode('nu', 'Shift').buffer, '');
});

test('topping up fills every resource and never lowers one', () => {
  const S = freshFarm();
  S.energy = 3; S.hp = 1; S.water = 0; S.bag.stone = 5000;
  topUp(S);
  assert.equal(S.gold, PLENTY.gold);
  assert.equal(S.energy, S.maxEnergy); assert.equal(S.hp, S.maxHp); assert.equal(S.water, S.maxw);
  assert.equal(S.bag.stone, 5000);
  assert.ok(Object.entries(S.bag).every(([k, n]) => k === 'stone' || n === PLENTY.items));
  assert.ok(Object.values(S.seeds).every((n) => n === PLENTY.seeds));
  assert.ok(Object.values(S.kit).every((n) => n === PLENTY.kit));
});

test('in cheat mode the clock stands still and spending is refilled each frame', () => {
  freshFarm(); G.clockAcc = 0;
  setCheat(true);
  const t = G.S.time;
  G.S.gold = 10; G.S.energy = 0;
  runUpdaters(TICK * 3);
  assert.equal(G.S.time, t);
  assert.equal(G.S.gold, PLENTY.gold); assert.equal(G.S.energy, G.S.maxEnergy);
  setCheat(false);
  runUpdaters(TICK);
  assert.equal(G.S.time, t + 10);
});

test('in cheat mode one hit breaks any rock, and the first on a floor opens the way down there', async () => {
  await import('../src/systems/floors.js');   // the Hollow's marked ladders
  freshFarm(); G.S.slot = 3; G.S.day = 3;   // the pickaxe
  setCheat(true);
  enterMine(12);
  for (let d = 4; MINE.busy; d++) { G.S.day = d; enterMine(12); }
  const ladders = () => MAPS.mine.grid.flat().filter((t) => t === 'L').length;
  const rocks = Object.keys(MINE.rocks).filter((k) => k !== MINE.ladder).map((k) => k.split(',').map(Number));
  const hit = ([x, y]) => landed(runInteractions({ tx: x, ty: y, tile: tileAt(x, y), mapId: 'mine', item: 'pick' }));
  assert.equal(ladders(), 0);
  assert.equal(hit(rocks[0]), true);
  assert.equal(MINE.floor, 12, 'still on this floor');
  assert.equal(tileAt(...rocks[0]), 'L', 'a ladder where the rock stood');
  assert.equal(ladders(), 2, 'and a second, marked: you choose');
  assert.equal(MINE.exits.length, 2);
  assert.ok(ROCKS[tileAt(...rocks[1])]);
  hit(rocks[1]);
  assert.equal(tileAt(...rocks[1]), 'f', 'the next rock breaks in one hit');
  assert.equal(ladders(), 2, 'with no more ladders');
  const e = MINE.exits[1];
  runInteractions({ tx: e.x, ty: e.y, tile: 'L', mapId: 'mine', item: 'pick' });
  assert.equal(MINE.floor, 13, 'a ladder takes you down');
  enterMine(3, 'cavern');
  const [cx, cy] = Object.keys(MINE.rocks)[0].split(',').map(Number);
  hit([cx, cy]);
  assert.equal(tileAt(cx, cy), 'L', 'in the Sunken Cavern too, one ladder');
  setCheat(false);
  const [x, y] = Object.keys(MINE.rocks)[0].split(',').map(Number);
  const before = tileAt(x, y), hp = MINE.rocks[`${x},${y}`].hp;
  hit([x, y]);
  if (hp > 1) assert.equal(tileAt(x, y), before, 'off again: rocks take their usual hits');
});
