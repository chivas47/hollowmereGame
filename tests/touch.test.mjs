// 333: who plays by touch, and which layout they get (core/touch.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { playsByTouch, phoneLayout, smallScreen } from '../src/core/touch.js';

test('without a mouse the touch controls always show; with one, they follow what you last used', () => {
  assert.equal(playsByTouch(false, null), true);
  assert.equal(playsByTouch(false, 'mouse'), true);   // a key pressed on a tablet's keyboard
  assert.equal(playsByTouch(true, null), false);
  assert.equal(playsByTouch(true, 'touch'), true);    // a phone that says it has a mouse
  assert.equal(playsByTouch(true, 'mouse'), false);
});

test('a phone layout is a narrow window, or a touch screen held sideways', () => {
  const upright = { narrow: true, low: false, wide: false }, sideways = { narrow: false, low: true, wide: true }, big = { narrow: false, low: false, wide: true };
  assert.equal(phoneLayout(false, upright), true);
  assert.equal(phoneLayout(true, sideways), true);
  assert.equal(phoneLayout(false, sideways), false);   // a short window on a computer
  assert.equal(phoneLayout(true, big), false);
  assert.equal(smallScreen(true, sideways), true);
  assert.equal(smallScreen(false, upright), false);
  assert.equal(smallScreen(true, big), false);
});

test('nothing else asks the browser what the pointer is', async () => {
  const root = new URL('../', import.meta.url), found = [];
  const ASKS = /\(\s*(any-)?pointer\s*:|hover\s*:\s*hover\s*\)\s*and/;
  for (const f of ['styles.css', ...(await readdir(new URL('src/', root), { recursive: true })).filter((n) => n.endsWith('.js')).map((n) => `src/${n}`)]) {
    if (['src/core/touch.js', 'src/systems/partner.js'].includes(f)) continue;   // partner.js: whether the device has any mouse at all, for two players
    if (ASKS.test(await readFile(new URL(f, root), 'utf8'))) found.push(f);
  }
  assert.deepEqual(found, []);
});
