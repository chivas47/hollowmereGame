// 242: brows sit on bare skin. A fringe over their rows hid them, whatever was picked in the creator (Nuno: "It seems
// missing eyebrows"). Read from the built sheet (tools/sprites/person_full.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { png } from './png.mjs';
import { PERSON3 as P } from '../src/data/personSheet3.js';
import { HAIR_STYLES, BROWS } from '../src/data/people.js';

const pages = P.pages.map((n) => png(`assets/sprites/${n}.png`));
function pixels(band, view) {
  const i = P.layers.indexOf(band), out = new Set();
  if (i < 0) return out;
  const { w, px } = pages[Math.floor(i / P.pageBands)], y0 = (i % P.pageBands) * P.h, col = P.dirs[view] * P.steps;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (px[((y0 + y) * w + col * P.w + x) * 4 + 3]) out.add(`${x},${y}`);
  return out;
}

test('no hair style covers the brows, from the front or the side', () => {
  for (const view of ['down', 'left', 'right']) for (const brow of Object.keys(BROWS)) {
    const mine = pixels(`brows:${brow}|brow`, view);
    assert.ok(mine.size >= 3, `${brow} brows are drawn facing ${view}`);
    for (const style of Object.keys(HAIR_STYLES)) {
      const hair = pixels(`hair:${style}|hair`, view);
      assert.deepEqual([...mine].filter((q) => hair.has(q)), [], `${style} hair over ${brow} brows, ${view}`);
    }
  }
});
