// The person sheet (assets/sprites/person3-*.png, 183f: in pages) and its layout (src/data/personSheet3.js) come from one run of
// tools/sprites/person_full.py (183f: the only person sheet). If they drift apart, frames draw blank or from the wrong direction.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { uncut } from '../src/render/bands.js';
import { PERSON3 as PERSON } from '../src/data/personSheet3.js';

const pages = PERSON.pages.map((p) => readFileSync(new URL(`../assets/sprites/${p}.png`, import.meta.url)));

// 370: the sheet decoded to 139 MB, nearly all of it empty frame; cut to what is drawn it is a fifth of that.
test('the pages are small enough for a phone, and every band is on one, clear of the others', () => {
  const size = pages.map((b) => [b.readUInt32BE(16), b.readUInt32BE(20)]);
  assert.ok(size.every(([w, h]) => w <= 4096 && h <= 4096), 'none over 4096 px');
  assert.ok(size.reduce((n, [w, h]) => n + w * h * 4, 0) < 40e6, 'under 40 MB decoded');
  assert.equal(PERSON.cuts.length, PERSON.layers.length);
  const used = size.map(([w, h]) => new Uint8Array(w * h));
  PERSON.cuts.forEach(([page, x, y, w, h, left, top], n) => {
    assert.ok(left >= 0 && top >= 0 && left + w <= PERSON.w && top + h <= PERSON.h, `${PERSON.layers[n]} fits its frame`);
    const [W, H] = size[page], across = w * PERSON.columns;
    assert.ok(x + across <= W && y + h <= H, `${PERSON.layers[n]} is on its page`);
    for (let r = y; r < y + h; r++) { assert.equal(used[page].subarray(r * W + x, r * W + x + across).indexOf(1), -1, `${PERSON.layers[n]} overlaps`); used[page].fill(1, r * W + x, r * W + x + across); }
  });
});
test('a band cut out of the sheet goes back where it stands in its frames', () => {   // frames 4 wide, 3 of them; the cut 2 x 2 at 1, 1
  const got = uncut({ at: Uint32Array.of(0, 3, 7, 11), px: null }, 3, 4, [2, 1, 1]);
  assert.deepEqual([...got.at], [12 + 1, 12 + 4 + 2, 24 + 2, 24 + 8 + 2]);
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
