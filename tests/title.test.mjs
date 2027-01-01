// Roadmap 89b: the title screen lists farms by what their slots hold. A save from before names (no profile) loads
// with the default names, so the list shows those; a new farm that has not finished the new game screen (profile
// null) shows as not yet named; an empty slot is empty.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { SAVE_KEY } from '../src/core/constants.js';
import { TITLE_ART } from '../src/data/titleArt.js';
import { titleLayout } from '../src/render/title.js';
import { DEFAULT_PROFILE } from '../src/data/profile.js';

const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
const { slotInfo, newState } = await import('../src/core/state.js');

test('the farm list names old saves as they load, and new farms as not yet named', () => {
  store.clear();
  store.set(SAVE_KEY, JSON.stringify({ day: 57, gold: 100 }));   // pre-v21: no profile
  store.set(`${SAVE_KEY}-2`, JSON.stringify({ ...newState(), day: 1, gold: 500 }));   // the new game screen not finished
  assert.deepEqual(slotInfo(1), { farm: DEFAULT_PROFILE.farm, name: DEFAULT_PROFILE.name, day: 57, gold: 100 });
  assert.deepEqual(slotInfo(2), { farm: null, name: null, day: 1, gold: 500 });
  assert.equal(slotInfo(3), null, 'an empty slot');
  assert.equal(newState().profile, null, 'a new farm opens the new game screen');
});

// 436: the scene behind it, painted from the game's own sheets by tools/title_art.mjs.
test('the title covers any window in whole pixels', () => {
  for (const [w, h] of [[320, 568], [360, 640], [390, 844], [667, 375], [844, 390], [768, 1024], [1024, 768], [1280, 800], [1920, 1080], [2560, 1440], [3440, 1440]]) {
    const L = titleLayout(w, h);
    assert.ok(Number.isInteger(L.zoom) && L.zoom >= 1, `${w}x${h}`);
    assert.ok(L.w * L.zoom >= w && L.h * L.zoom >= h, `${w}x${h} covered`);
    assert.equal(L.shape, w <= h ? 'tall' : 'wide');
  }
});

test('the title pictures were painted from the art as it is now', async () => {
  for (const [sheet, was] of Object.entries(TITLE_ART.from)) {
    const now = createHash('sha256').update(await readFile(new URL(`../assets/sprites/${sheet}.png`, import.meta.url))).digest('hex');
    assert.ok(now.startsWith(was), `${sheet}.png changed: run node tools/title_art.mjs`);
  }
  for (const s of ['spring', 'summer', 'autumn', 'winter']) for (const k of ['wide', 'tall']) {
    const u = new URL(`../assets/sprites/title-${s}-${k}.png`, import.meta.url), b = await readFile(u), { w, up, down } = TITLE_ART.shapes[k];
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [w, up + down], `title-${s}-${k}`);
    assert.ok((await stat(u)).size < 150_000, 'small enough for a first screen');
  }
});
