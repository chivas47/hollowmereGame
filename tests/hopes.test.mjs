// Roadmap 209: the valley's hopes: Tavi's scene after the first week, the choice as the tracked objective, progress read
// from the save, places shown in a scene not counted as found, and Rook's two boat scenes.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { update, advance, pick, playCutscene, finish, seen } from '../src/systems/cutscene.js';
import { HOPES, HOPES_DAY, HOPES_LATER } from '../src/data/hopes.js';
import { STORY } from '../src/data/journal.js';
import { ROOMS } from '../src/data/restoration.js';
import { BOAT } from '../src/data/island.js';
import { openHopes, hopeProgress, hopeParts, aimFor, aiming, roomOpens } from '../src/systems/hopes.js';
import { objectives, tracked, track } from '../src/systems/journal.js';
import { repairBoat } from '../src/systems/island.js';
import { save } from '../src/core/state.js';
import { freshFarm } from './setup.mjs';

const morning = (day) => { G.S.day = day; emit('day:start', {}); update(0); };
const settled = (day = 1) => {
  emit('game:reset');
  freshFarm({ map: 'house' });
  Object.assign(G.S, { day, x: 100, y: 100 });
  G.S.firstWeek.arrived = true; G.S.firstWeek.over = true; 
  G.paused = false;
  emit('game:loaded');
};
// Plays on to the choice (every line read), giving the maps shown on the way.
const toChoice = () => {
  const maps = [];
  for (let i = 0; i < 4000 && G.cut && !G.cut.choice; i++) { update(0.1); if (G.cut?.unseen && maps.at(-1) !== G.S.map) maps.push(G.S.map); if (G.cut?.line) advance(); }
  return maps;
};
const toEnd = () => { for (let i = 0; i < 400 && G.cut; i++) { update(0.1); if (G.cut?.line) advance(); } };
beforeEach(() => settled());

test('Tavi comes the first morning after the first week, once, and not before', () => {
  morning(HOPES_DAY - 1);
  assert.notEqual(G.cut?.id, 'hopes');
  morning(HOPES_DAY);
  assert.equal(G.cut?.id, 'hopes');
  toChoice(); pick(0); toEnd();
  assert.ok(seen('hopes'));
  track(null); morning(HOPES_DAY + 1);
  assert.equal(G.cut, null);
});

test('the scene shows the places behind each hope without counting them as found, and puts you back', () => {
  morning(HOPES_DAY);
  const maps = toChoice();
  assert.deepEqual(maps, ['town', 'desert', 'beach', 'island', 'wilds']);
  for (const m of ['desert', 'island']) assert.ok(!G.S.journal.seen.includes(m), m);
  pick(0); toEnd();
  assert.deepEqual([G.S.map, G.S.x, G.S.y], ['house', 100, 100]);
  assert.ok(G.S.journal.story.dunes === undefined && G.S.journal.story.island === undefined);
});

test('the choice becomes the tracked objective with its progress; "no hurry" tracks nothing but lists them', () => {
  morning(HOPES_DAY); toChoice();
  assert.equal(G.cut.choice.options.at(-1), HOPES_LATER.pick);
  pick(1); toEnd();
  assert.ok(aiming('boat'));
  assert.match(tracked()[0].text, /^Rook's boat: hardwood 0 of 200$/);

  settled(); morning(HOPES_DAY); toChoice(); pick(3); toEnd();
  assert.equal(G.S.journal.track, null);
  assert.deepEqual(objectives().filter((o) => o.hope).map((o) => o.hope), HOPES.map((h) => h.id));
});

test('a hope stands in for the story steps it covers, and only once Tavi has been', () => {
  Object.assign(G.S.journal.story, { ship: 1, meet: 1, town: 1, hollow: 1 });
  assert.ok(objectives().some((o) => o.id === 'story:room') && !objectives().some((o) => o.hope));
  G.S.cutscenes.hopes = 8;
  const ids = objectives().map((o) => o.id);
  assert.ok(ids.includes('hope:wing') && !ids.includes('story:room'));
  for (const h of HOPES) for (const c of h.covers) assert.ok(STORY.some((s) => s.id === c), c);
});

test('progress follows the save, on both routes of the old wing', () => {
  const S = G.S;
  Object.assign(S.bag, { hardwood: 250, umbritebar: 2 });
  assert.equal(hopeParts('boat')[0].have, BOAT.repair.hardwood, 'never past what is needed');
  assert.equal(hopeProgress('boat'), 'umbrite bar 2 of 5');
  S.mineDeepest = 12; assert.equal(hopeProgress('deep'), 'floor 12 of 80');
  S.restore.bundles.springcrops = true;
  assert.equal(hopeProgress('wing'), `1 of ${ROOMS.flatMap((r) => r.bundles).length} bundles`);
  S.restore.rival = true; S.restore.rooms.boiler = true;
  assert.equal(hopeProgress('wing'), `1 of ${ROOMS.length} rooms`);
  assert.equal(roomOpens(ROOMS.find((r) => r.key === 'vault')), '', 'Ashgrove hangs no bunting');
  S.restore.done = true; S.boatFixed = true; S.cavernOpen = true;
  assert.deepEqual(openHopes().map((h) => h.id), ['greenhouse']);
});

test('the morning after one comes true Tavi asks what next, unless you already aim for something', () => {
  G.S.cutscenes.hopes = 8; aimFor('boat');
  Object.assign(G.S.bag, BOAT.repair); G.S.day = 40;
  assert.ok(repairBoat()); update(0);
  assert.equal(G.cut?.id, 'boatMended'); toEnd();
  assert.equal(G.S.journal.track, null, 'done, so no longer tracked');
  morning(41);
  assert.equal(G.cut?.id, 'hopesNext'); assert.deepEqual(toChoice(), []);
  assert.equal(G.cut.choice.options.length, 4);   // wing, deep, greenhouse, no hurry
  pick(0); toEnd(); assert.ok(aiming('wing'));
  morning(42); assert.equal(G.cut, null);
});

test('nothing left to hope for: no scene', () => {
  Object.assign(G.S, { boatFixed: true, cavernOpen: true }); G.S.restore.done = true;
  morning(HOPES_DAY);
  assert.equal(G.cut, null);
});

test('a farm saved while a far place is shown is saved where you stand', () => {
  const store = {}, was = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } } });
  try {
    playCutscene('t', { script: { steps: [{ do: 'goto', map: 'island', x: 11, y: 10, unseen: true }, { do: 'wait', secs: 9 }] } });
    update(0); assert.equal(G.S.map, 'island');
    save();
    const saved = Object.values(store).map((t) => { try { return JSON.parse(t); } catch (e) { return null; } }).find((d) => d?.map);
    assert.deepEqual([saved.map, saved.x, saved.y], ['house', 100, 100]);
    finish();
  } finally { Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: was }); }
});
