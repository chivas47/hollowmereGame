// Roadmap 166: patches several tiles wide and a shade a tile break up each band's floor (data/caveFloor.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FLOOR_PATCH, patchAt, tileShade, floorNoise } from '../src/data/caveFloor.js';
import { CAVE_MOOD } from '../src/data/caveMood.js';

test('every cave look has a floor patch', () => {
  for (const look of Object.keys(CAVE_MOOD)) assert.ok(FLOOR_PATCH[look], look);
});

test('a patch covers about its share of the floor, in pieces wider than a tile', () => {
  for (const [look, P] of Object.entries(FLOOR_PATCH)) {
    let under = 0, n = 0, runs = 0, runTiles = 0, run = 0;
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
      let k = 0; for (let c = 0; c < 16; c++) { n++; if (patchAt(look, x, y, c % 4, c >> 2)) { under++; k++; } }
      if (k >= 12) run++; else if (run) { runs++; runTiles += run; run = 0; }
    }
    assert.ok(Math.abs(under / n - P.cover) < 0.12, `${look}: ${(under / n).toFixed(2)} under, wanted about ${P.cover}`);
    assert.ok(runTiles / runs > 1.5, `${look}: patches run on past one tile`);
  }
});

test('the floor is the same every time it is drawn; a tile\'s shade stays within its jitter', () => {
  assert.equal(floorNoise(12.3, 7.8), floorNoise(12.3, 7.8));
  for (let i = 0; i < 200; i++) {
    const x = i * 7 % 53, y = i * 13 % 41;
    assert.equal(patchAt('root', x, y, 1, 2), patchAt('root', x, y, 1, 2));
    assert.ok(Math.abs(tileShade('crypt', x, y)) <= FLOOR_PATCH.crypt.jitter);
  }
  assert.equal(patchAt('nowhere', 3, 3, 0, 0), 0);
});
