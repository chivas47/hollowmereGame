// v308 (roadmap 100), v310 (roadmap 102): the guided first day. The field is one looping step: each moment it names
// the next real action (till, plant, water, refill), the tool to take, and points at a tile that action fits, for
// every seed, not only the first. Then the village, a hello and bed; farms from before the guide load with it off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { newState, merge } from '../src/core/state.js';
import { T } from '../src/core/constants.js';
import { MAPS } from '../src/data/maps.js';
import { HOTBAR } from '../src/data/hotbar.js';
import { GUIDE, FARM } from '../src/data/guide.js';
import { advance, aimAt, guideOn, facts, farmAction, guideLine, skipGuide } from '../src/systems/guide.js';
import { emit } from '../src/core/events.js';
import { SHOPS } from '../src/data/town.js';
import { venueMap } from '../src/data/venues.js';
import { exitToward, doorOf } from '../src/systems/wayfind.js';

function fresh() {
  const S = newState(); S.firstWeek.arrived = true; S.profile = { name: 'Test' };
  Object.assign(S, { map: 'farm', x: 3 * T + 8, y: 4 * T + 12, dir: 'down', slot: HOTBAR.indexOf('hoe'), seedSel: 'turnip' });
  G.S = S; return S;
}
const hold = (S, k) => { S.slot = HOTBAR.indexOf(k); };
const key = (a) => `${a.tx},${a.ty}`;
// What the line says the arrow is for must be true of the tile it points at.
function agrees(S) {
  const l = guideLine(S), a = l.aim, t = S.soil[key(a)], k = farmAction(S);
  if (k === 'till') assert.ok(!t, `till points at grass, not ${JSON.stringify(t)}`);
  if (k === 'plant') assert.ok(t && !t.crop, 'plant points at empty soil');
  if (k === 'water') assert.ok(t?.crop && !t.w, 'water points at a dry seed');
  return { l, a, k };
}
// Does the action at the tile the arrow shows, as the player would.
function doIt(S) {
  const { a, k } = agrees(S);
  hold(S, FARM[k].slot);
  if (k === 'till') S.soil[key(a)] = { w: false, crop: null };
  if (k === 'plant') { assert.ok(S.seeds[S.seedSel] > 0, 'never told to plant from an empty type'); S.soil[key(a)].crop = { type: S.seedSel, age: 0 }; S.seeds[S.seedSel]--; }
  if (k === 'swap') S.seedSel = Object.keys(S.seeds).find((x) => S.seeds[x] > 0);
  if (k === 'water') { S.soil[key(a)].w = true; S.water--; }
  if (k === 'refill') S.water = S.maxw;
  return k;
}

test('a new farm starts on the field, only after the opening', () => {
  const S = fresh();
  assert.equal(guideOn(S), true);
  assert.equal(advance(S, true).id, 'farm');
  S.firstWeek.arrived = false; assert.equal(guideOn(S), false, 'not during the opening');
});

test('skipping the guide turns it off and remembers the choice', () => {
  const S = fresh(), stored = new Map();
  globalThis.localStorage = { setItem: (key, value) => stored.set(key, value) };
  try {
    G.guide = guideLine(S);
    skipGuide();
    assert.equal(guideOn(S), false);
    assert.equal(S.firstWeek.guide.skipped, true);
    assert.equal(G.guide, null);
    const saved = JSON.parse(stored.values().next().value);
    assert.equal(merge(saved).firstWeek.guide.skipped, true, 'the saved farm keeps the skip after reload');
  } finally {
    delete globalThis.localStorage;
  }
});

test('the first round goes till, plant, water, one tile, asking for each tool in turn', () => {
  const S = fresh(), seen = [];
  for (let i = 0; i < 3; i++) {
    const k = farmAction(S); seen.push(k);
    hold(S, 'rod');
    assert.equal(guideLine(S).say, FARM[k].take, 'asks for the tool first'); assert.equal(guideLine(S).slot, FARM[k].slot);
    hold(S, FARM[k].slot);
    assert.equal(guideLine(S).say, FARM[k].say, 'then says what to do'); assert.equal(guideLine(S).use, true);
    doIt(S);
  }
  assert.deepEqual(seen, ['till', 'plant', 'water']);
});

test('it keeps rotating for every seed, and the arrow never points at land that does not fit the action', () => {
  const S = fresh(), seen = [];
  for (let i = 0; i < 40 && farmAction(S); i++) seen.push(doIt(S));
  const f = facts(S);
  assert.equal(f.seeds, 0); assert.equal(f.dry, 0); assert.equal(f.crops, 9, 'six turnips and three radishes');
  for (const k of ['till', 'plant', 'water']) assert.equal(seen.filter((x) => x === k).length, 9, `${k} nine times: ${seen}`);
  assert.equal(seen.filter((x) => x === 'swap').length, 1, 'told once to switch to the radishes when the turnips run out');
  assert.ok(seen.lastIndexOf('till') > 2 && seen.lastIndexOf('plant') > 3, 'tilling and planting come back after the first round');
  advance(S, true); assert.equal(GUIDE[S.firstWeek.guide.step].id, 'village');
});

test('after the first round, what you hold comes first; new rows grow beside the field', () => {
  const S = fresh();
  for (let i = 0; i < 3; i++) doIt(S);
  hold(S, 'hoe'); assert.equal(farmAction(S), 'till');
  const a = guideLine(S).aim, near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => S.soil[`${a.tx + x},${a.ty + y}`]);
  assert.ok(near, 'the next tile to till touches the field');
  hold(S, 'can'); assert.notEqual(farmAction(S), 'water', 'nothing dry: the can does not keep you watering');
});

test('an empty can sends you to the well', () => {
  const S = fresh();
  doIt(S); doIt(S); S.water = 0; hold(S, 'can');
  assert.equal(farmAction(S), 'refill');
  const a = guideLine(S).aim; assert.ok(['W', 'O'].includes(MAPS.farm.grid[a.ty][a.tx]), 'the arrow is on the well or the pond');
});

test('the rest of the day: the village, a hello, Fenn\'s, then bed; the guide ends on day two', () => {
  const S = fresh();
  for (const k of Object.keys(S.seeds)) S.seeds[k] = 0;
  advance(S, true); assert.equal(GUIDE[S.firstWeek.guide.step].id, 'village');
  assert.ok(aimAt('village', S), 'the arrow points at the way to the village');
  S.map = 'village'; advance(S, true); assert.equal(GUIDE[S.firstWeek.guide.step].id, 'hello');
  S.npcs[Object.keys(S.npcs)[0]].talked = 1; advance(S, true); assert.equal(GUIDE[S.firstWeek.guide.step].id, 'shop');
  emit(SHOPS.store.ui); advance(S, true); assert.equal(GUIDE[S.firstWeek.guide.step].id, 'bed');
  S.map = 'farm'; assert.ok(aimAt('bed', S), 'the farmhouse door');
  S.day = 2; assert.equal(advance(S, true), null); assert.equal(S.firstWeek.guide.off, true); assert.equal(guideOn(S), false);
});

test('saves: before the guide it is off; mid-guide keeps its step; a v308 guide starts the new steps from the top', () => {
  const old = JSON.parse(JSON.stringify(newState())); old.v = 7; old.firstWeek = { arrived: true, done: {}, over: false };   // v319: a save from before step 8
  assert.equal(merge(old).firstWeek.guide.off, true);
  const mid = JSON.parse(JSON.stringify(newState())); mid.firstWeek.arrived = true; mid.firstWeek.guide.step = 2;
  assert.equal(merge(mid).firstWeek.guide.step, 2);
  const v308 = JSON.parse(JSON.stringify(newState())); v308.firstWeek.arrived = true; v308.firstWeek.guide = { step: 6, off: false };
  assert.deepEqual(merge(v308).firstWeek.guide, { step: 0, off: false, skipped: false, v: 2 });
  const skipped = JSON.parse(JSON.stringify(newState())); skipped.firstWeek.guide.skipped = true;
  assert.equal(merge(skipped).firstWeek.guide.skipped, true, 'the skip choice survives saving');
  const unseen = JSON.parse(JSON.stringify(newState())); unseen.v = 7; unseen.firstWeek = { arrived: false, done: {}, over: false };
  assert.equal(merge(unseen).firstWeek.guide.off, false, 'a farm that has not seen the opening yet still gets the guide');
});

// 136c: Stardew's new players find the shop on the first morning; the guide now takes ours to Fenn's after the hello.
test('Fenn\'s step: the way to town, the door, the counter; when it opens; passed over when it is shut', () => {
  const S = fresh();
  for (const k of Object.keys(S.seeds)) S.seeds[k] = 0;
  S.npcs[Object.keys(S.npcs)[0]].talked = 1; S.map = 'village'; S.time = 7 * 60;
  advance(S, true); assert.equal(GUIDE[S.firstWeek.guide.step].id, 'shop');
  let l = guideLine(S);
  assert.match(l.say, /opens at 9:00 am/);
  assert.deepEqual(l.aim, exitToward('village', 'town'), 'the arrow starts the way to town');
  S.map = 'town'; S.time = 10 * 60; l = guideLine(S);
  assert.match(l.say, /step inside/);
  assert.deepEqual(l.aim, doorOf('town', '('), 'Fenn\'s door');
  S.map = venueMap('store'); l = guideLine(S);
  assert.match(l.say, /counter/); assert.ok(l.aim, 'the counter');
  emit(SHOPS.store.ui); advance(S, true);
  assert.equal(GUIDE[S.firstWeek.guide.step].id, 'bed');
  assert.equal(merge(JSON.parse(JSON.stringify(S))).firstWeek.guide.shopped, true, 'kept on reload');

  const late = fresh(); for (const k of Object.keys(late.seeds)) late.seeds[k] = 0;
  late.npcs[Object.keys(late.npcs)[0]].talked = 1; late.map = 'village'; late.time = SHOPS.store.close;
  advance(late, true); assert.equal(GUIDE[late.firstWeek.guide.step].id, 'bed', 'after closing it is passed over');
  const wed = fresh(); for (const k of Object.keys(wed.seeds)) wed.seeds[k] = 0;
  wed.npcs[Object.keys(wed.npcs)[0]].talked = 1; wed.map = 'village'; wed.time = 10 * 60;
  const shut = SHOPS.store.closed; SHOPS.store.closed = ['Mon'];   // a farm whose first day falls on its closing day
  try { advance(wed, true); assert.equal(GUIDE[wed.firstWeek.guide.step].id, 'bed', 'and on a day it is closed'); } finally { SHOPS.store.closed = shut; }
});

// Polish: on a touch screen the line names the tool to tap. TOOL_NAMES holds [short, full], and lower-casing the
// pair threw, which stopped the frame loop: the game froze at "Take the watering can".
test('every tool the guide asks for has a name a touch screen can show', async () => {
  const { toolWord } = await import('../src/data/hotbar.js');
  for (const a of Object.values(FARM)) assert.equal(typeof toolWord(a.slot), 'string', a.slot);
  assert.equal(toolWord('can'), 'watering can');
  assert.equal(toolWord('hoe'), 'hoe');
  assert.equal(toolWord('seeds'), 'seeds');
});

test('one system that throws does not stop the others or the next frame', async () => {
  const { addUpdater, runUpdaters } = await import('../src/core/registry.js');
  let after = 0;
  const err = console.error; console.error = () => {};
  try {
    addUpdater(() => { throw new Error('boom'); });
    addUpdater(() => { after++; });
    assert.doesNotThrow(() => runUpdaters(0));
    assert.doesNotThrow(() => runUpdaters(0));
  } finally { console.error = err; }
  assert.equal(after, 2);
});
