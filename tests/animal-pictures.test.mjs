// Roadmap 125e, 318: every animal you can meet has its row on the shared sheet and its entry in data/beasts.js, so its
// picture, shadow and heart follow from its name alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ANIMALS, BEASTS, FRAMES, PETS } from '../src/data/beasts.js';
import { COOP, BARN } from '../src/data/upgrades.js';
import { goodsGrid } from '../src/ui/picture.js';

test('every coop, barn and pen animal and the horse has a row on the sheet and an entry in BEASTS', () => {
  for (const k of [...Object.keys(COOP.animals), ...Object.keys(BARN.animals), 'horse']) assert.ok(ANIMALS.rows.includes(k), k);
  for (const k of [...ANIMALS.rows, ...Object.keys(PETS.hat)]) assert.ok(BEASTS[k], `${k} in BEASTS`);
});

test('the sheets are the size their layout says, with every pose drawn', () => {
  for (const [S, rows] of [[ANIMALS, ANIMALS.rows.length], [PETS, PETS.layers.length]]) {
    const b = readFileSync(new URL(`../assets/sprites/${S.sheet}.png`, import.meta.url));
    assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [S.size * S.columns, S.size * rows], S.sheet);
  }
  assert.deepEqual(Object.values(FRAMES).flat().sort((a, b) => a - b), Array.from({ length: ANIMALS.columns }, (_, i) => i));
  for (const [k, spots] of Object.entries(PETS.hat)) assert.equal(spots.length, PETS.columns, `${k}: a hat spot a pose`);
});

test('a hat sits where the drawing of each pose says its head is', () => {
  for (const [k, spots] of Object.entries(PETS.hat)) {
    const art = readFileSync(new URL(`../tools/sprites/beasts/${k}.txt`, import.meta.url), 'utf8');
    assert.deepEqual([...art.matchAll(/hat (\d+) (\d+)/g)].map((m) => [+m[1], +m[2]]), spots, k);
  }
});

test('nothing to show: the line for none, or nothing at all', () => {
  assert.equal(goodsGrid({}, 'Waiting', 'Nothing waiting.'), '<p style="margin-top:12px">Nothing waiting.</p>');
  assert.equal(goodsGrid({ egg: 0 }, 'Enclosed'), '');
});
