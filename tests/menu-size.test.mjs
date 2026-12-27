// 325: menus are one size. A dialog asks for a size ui/modal.js knows, and the menus ask for the shared frame.
// How they measure on a screen is tools/menu_sizes.mjs's to check: it needs a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const ui = new URL('../src/ui/', import.meta.url), read = (f) => readFile(new URL(f, ui), 'utf8');

test('every dialog asks for a size that exists', async () => {
  for (const f of (await readdir(ui)).filter((n) => n.endsWith('.js'))) {
    const s = await read(f);
    assert.doesNotMatch(s, /\{ wide: /, `${f} asks for a width of its own`);
    for (const [, size] of s.matchAll(/\{ size: '(\w+)'/g)) assert.ok(['note', 'wide', 'frame'].includes(size), `${f}: ${size}`);
  }
});

test('the Bag, Crafting, the journal, Neighbours, the farmer\'s maker and the menu share one frame', async () => {
  for (const f of ['inventory.js', 'crafting.js', 'museum.js', 'social.js', 'creation.js']) assert.match(await read(f), /size: 'frame'/, f);
  assert.match(await readFile(new URL('../index.html', import.meta.url), 'utf8'), /class="card frame board"/);
});
