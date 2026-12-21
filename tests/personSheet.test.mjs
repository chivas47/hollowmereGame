// The person sheet (assets/sprites/person3-*.png, 183f: in pages) and its layout (src/data/personSheet3.js) come from one run of
// tools/sprites/person_full.py (183f: the only person sheet). If they drift apart, frames draw blank or from the wrong direction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { PERSON3 as PERSON } from '../src/data/personSheet3.js';

// 183f: in pages of PERSON.pageBands bands, so no image is over 4096 px tall.
const pages = PERSON.pages.map((p) => readFileSync(new URL(`../assets/sprites/${p}.png`, import.meta.url)));

test('the pages are the size the layout expects, none over 4096 px', () => {
  assert.equal(pages.length, Math.ceil(PERSON.layers.length / PERSON.pageBands));
  pages.forEach((png, i) => {
    assert.equal(png.readUInt32BE(16), PERSON.w * PERSON.columns, 'width: walk frames, seated and poses');
    assert.equal(png.readUInt32BE(20), PERSON.h * Math.min(PERSON.pageBands, PERSON.layers.length - i * PERSON.pageBands), `page ${i}: one band per layer`);
    assert.ok(png.readUInt32BE(20) <= 4096);
  });
});

test('the layout names the pages it was built with', () => {
  const sha = createHash('sha1'); for (const png of pages) sha.update(png);
  assert.equal(sha.digest('hex').slice(0, 8), PERSON.rev);
});

test('the walk cycle uses real step columns', () => {
  assert.equal(PERSON.bobs.length, PERSON.steps);
  for (const s of PERSON.walk) assert.ok(s > 0 && s < PERSON.steps, `step ${s}`);
});

test('the seated frames follow the walking frames in facing order', () => {
  const walk = PERSON.steps * 4;
  assert.deepEqual(PERSON.seated, { down: walk, up: walk + 1, left: walk + 2, right: walk + 3 });
  assert.ok(Object.values(PERSON.seated).every((column) => column < PERSON.columns));
});
