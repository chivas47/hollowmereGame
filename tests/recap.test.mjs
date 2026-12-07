// Roadmap 142: the day's recap at 6 am: what was shipped, by kind and item, and the day's skills, fish, creatures,
// talks and gold; kept across a reload, and an old save loads with none.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on, emit } from '../src/core/events.js';
import { merge } from '../src/core/state.js';
import { shipItems, takeBack } from '../src/systems/economy.js';
import { addItem } from '../src/systems/quality.js';
import { sleep } from '../src/systems/days.js';
import { dayRecap, hasRecap } from '../src/systems/recap.js';
import { ITEM_KIND } from '../src/data/bag.js';
import { freshFarm } from './setup.mjs';

let report = null;
on('day:report', (r) => { report = r; });
beforeEach(() => { freshFarm(); emit('game:loaded'); report = null; });

test('shipments are listed by kind, item and quality, and the total is what the bin pays', () => {
  addItem('turnip', 3, 0); addItem('turnip', 2, 1); addItem('stone', 5);
  shipItems([{ k: 'turnip', t: 0, n: 3 }, { k: 'turnip', t: 1, n: 2 }, { k: 'stone', t: 0, n: 5 }], { quiet: true });
  const bin = G.S.bin, rc = dayRecap();
  assert.equal(rc.total, bin);
  assert.equal(rc.unlisted, 0);
  const crops = rc.shipped.find((g) => g.kind === ITEM_KIND.turnip);
  assert.equal(crops.items.length, 2);
  assert.deepEqual(crops.items.map((e) => [e.t, e.n]).sort(), [[0, 3], [1, 2]]);
  assert.equal(rc.shipped.reduce((a, g) => a + g.value, 0), bin);
});

test('taking the last stack back takes it off the list', () => {
  addItem('turnip', 3, 0); addItem('turnip', 2, 1);
  shipItems([{ k: 'turnip', t: 0, n: 3 }], { quiet: true });
  shipItems([{ k: 'turnip', t: 1, n: 2 }], { quiet: true });
  takeBack();
  const rc = dayRecap();
  assert.equal(rc.shipped.flatMap((g) => g.items).length, 1);
  assert.equal(rc.total, G.S.bin);
});

test('the night hands the recap to the morning report and starts a new day', () => {
  addItem('turnip', 3, 0);
  shipItems([{ k: 'turnip', t: 0, n: 3 }], { quiet: true });
  const bin = G.S.bin, gold = G.S.gold;
  G.S.fishLog.carp = (G.S.fishLog.carp || 0) + 2; G.S.slain.slime = (G.S.slain.slime || 0) + 4;
  const id = Object.keys(G.S.npcs)[0]; G.S.npcs[id].talked = G.S.day;
  emit('skill:level', { skill: 'farming', level: 2 });
  G.S.time = 22 * 60; sleep(false);
  const rc = report.recap;
  assert.equal(rc.total, bin);
  assert.equal(rc.fish, 2); assert.equal(rc.slain, 4);
  assert.deepEqual(rc.talked, [id]);
  assert.deepEqual(rc.skills, [{ skill: 'farming', level: 2 }]);
  assert.equal(rc.gold.to, gold);
  assert.ok(hasRecap(rc));
  assert.deepEqual(G.S.binItems, {});
  assert.equal(G.S.dayStart.day, G.S.day);
  assert.equal(G.S.dayStart.gold, G.S.gold);
});

test('a day with nothing done has no recap page', () => {
  G.S.time = 22 * 60; sleep(false);
  assert.equal(hasRecap(report.recap), false);
});

test('still up at 6 am, the recap comes all the same', () => {
  addItem('turnip', 1, 0);
  shipItems([{ k: 'turnip', t: 0, n: 1 }], { quiet: true });
  sleep(false, { awake: true });
  assert.ok(hasRecap(report.recap));
});

test('the list and the morning counts survive a reload; junk and old saves load clean', () => {
  addItem('turnip', 2, 0);
  shipItems([{ k: 'turnip', t: 0, n: 2 }], { quiet: true });
  const back = merge(JSON.parse(JSON.stringify(G.S)));
  assert.deepEqual(back.binItems, G.S.binItems);
  assert.deepEqual(back.dayStart, G.S.dayStart);
  const old = JSON.parse(JSON.stringify(G.S)); delete old.binItems; delete old.dayStart;
  const o = merge(old);
  assert.deepEqual(o.binItems, {}); assert.equal(o.dayStart, null);
  const junk = merge({ ...JSON.parse(JSON.stringify(G.S)), binItems: { a: { k: 'nope', t: 0, n: 1, value: 5 }, b: null }, dayStart: 'x' });
  assert.deepEqual(junk.binItems, {}); assert.equal(junk.dayStart, null);
});

test('gold in the bin from before the list began still counts in the total', () => {
  G.S.bin = 500;
  const rc = dayRecap();
  assert.equal(rc.total, 500); assert.equal(rc.unlisted, 500);
});
