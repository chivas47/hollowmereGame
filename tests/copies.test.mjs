// 195: earlier copies of a farm (core/copies.js, core/state.js): what a player can go back to, and what gives way
// when the browser's storage is full.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on } from '../src/core/events.js';
import { SAVE_KEY } from '../src/core/constants.js';
import { newState, merge, save, load, slotInfo, useSlot, restoreMorning, earlierCopies, restoreCopy, keepReplaced } from '../src/core/state.js';
import { claimFarm, playedElsewhere, tabKey } from '../src/core/slots.js';
import { KEEP, fileDue } from '../src/core/copies.js';

const toasts = [];
on('toast', (msg) => toasts.push(msg));
let store, room;
beforeEach(() => {
  store = new Map(); room = Infinity; toasts.length = 0;
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    removeItem: (k) => { store.delete(k); },
    setItem: (k, v) => {
      const used = [...store].reduce((n, [key, t]) => n + (key === k ? 0 : t.length), 0);
      if (used + String(v).length > room && String(v).length > (store.get(k)?.length || 0)) throw new Error('QuotaExceededError');
      store.set(k, String(v));
    },
  };
  useSlot(1); G.S = farm('Fern');
});
afterEach(() => { useSlot(1); delete globalThis.localStorage; });
const farm = (name) => Object.assign(newState(), { profile: { ...newState().profile, farm: name, name: 'A' } });
const nights = (n) => { for (let i = 0; i < n; i++) { G.S.day++; G.S.gold = G.S.day * 10; save({ night: true }); } };

test('the last mornings before this one can be gone back to', () => {
  save({ night: true }); nights(9);   // day 10
  assert.equal(restoreMorning().day, 10);
  assert.deepEqual(earlierCopies().map((c) => c.day), [9, 8, 7, 6, 5]);
  assert.equal(restoreCopy(earlierCopies()[2].id).gold, 70);
  assert.equal([...store.keys()].filter((k) => k.includes('-copy-')).length, KEEP.morning, 'older ones are cleared');
});

test('a farm that is replaced is kept, and the new farm\'s mornings do not push it out', () => {
  save({ night: true }); nights(3); save(); keepReplaced();
  G.S = farm('Ash'); save({ night: true }); nights(8);
  const old = earlierCopies().find((c) => c.kind === 'replaced');
  assert.equal(old.farm, 'Fern');
  assert.equal(restoreCopy(old.id).day, 4);
});

test('a farm never named is not kept', () => {
  G.S = newState(); G.S.profile = null; save({ night: true }); keepReplaced();
  assert.deepEqual(earlierCopies(), []);
});

test('a damaged live save still shows its farm on the title, and loads', () => {
  save({ night: true }); nights(3);
  store.set(SAVE_KEY, '{"day": 4, "go');
  assert.equal(slotInfo(1)?.day, 4, 'the slot must not look empty: a new farm would take it');
  assert.equal(load().day, 4);
  store.set(`${SAVE_KEY}-morning`, 'x');
  assert.equal(slotInfo(1)?.day, 3);
  assert.equal(load().day, 3);
});

test('a live save that reads but cannot be loaded falls back too', () => {
  save({ night: true }); nights(2);
  store.set(SAVE_KEY, JSON.stringify({ ...JSON.parse(store.get(SAVE_KEY)), npcs: 'x' }));
  assert.throws(() => merge(JSON.parse(store.get(SAVE_KEY))));
  assert.equal(load().day, 3);
  assert.equal(load().gold, 30);
});

test('one damaged copy leaves the others', () => {
  save({ night: true }); nights(4);
  const [first, second] = earlierCopies();
  store.set(`${SAVE_KEY}-copy-${first.id}`, '{');
  assert.equal(restoreCopy(first.id), null);
  assert.equal(restoreCopy(second.id).day, second.day);
});

test('when storage is full, earlier copies give way to the farm, and nothing is said while it fits', () => {
  save({ night: true }); nights(6);
  const one = store.get(SAVE_KEY).length;
  room = one * 4;
  nights(5);
  assert.deepEqual(toasts, []);
  assert.equal(load().day, 12);
  assert.equal(restoreMorning().day, 12);
  assert.ok(earlierCopies().length < KEEP.morning);
  assert.equal(earlierCopies()[0]?.day, 11, 'the newest is the one kept');
  room = 10; G.S.gold = 1e9;
  save();
  assert.match(toasts[0], /could not be saved/);
});

test('another slot\'s copies give way too, but never its farm', () => {
  save({ night: true }); nights(6);
  const one = store.get(SAVE_KEY).length;
  room = [...store.values()].reduce((n, t) => n + t.length, 0) + Math.round(one / 2);
  useSlot(2); G.S = farm('Ash'); save({ night: true });
  assert.deepEqual(toasts, []);
  assert.equal(slotInfo(2).farm, 'Ash');
  assert.equal(slotInfo(1).day, 7);
});

test('a file is offered from day 8, then once a season since the last file or offer', () => {
  assert.equal(fileDue(7, {}), false);
  assert.equal(fileDue(8, {}), true);
  assert.equal(fileDue(9, { asked: 8 }), false);
  assert.equal(fileDue(36, { asked: 8 }), true);
  assert.equal(fileDue(36, { asked: 8, saved: 20 }), false);
  assert.equal(fileDue(8, { saved: 90 }), true, 'a file of a later day was another farm\'s');
});

// 199: the farm open in two tabs.
test('a tab whose farm was opened in another does not save over it', () => {
  let told = 0;
  on('farm:elsewhere', () => { told++; });
  G.S.gold = 10; claimFarm(); save();
  assert.equal(playedElsewhere(), false);
  store.set(tabKey(1), 'another tab'); store.set(SAVE_KEY, JSON.stringify({ ...G.S, gold: 999 }));
  assert.equal(playedElsewhere(), true);
  save(); save({ night: true });
  assert.equal(JSON.parse(store.get(SAVE_KEY)).gold, 999);
  assert.equal(told, 2);
  useSlot(2);   // another slot is this tab's to play
  assert.equal(playedElsewhere(), false);
  useSlot(1); claimFarm(); save();   // opened here again
  assert.equal(JSON.parse(store.get(SAVE_KEY)).gold, 10);
});
