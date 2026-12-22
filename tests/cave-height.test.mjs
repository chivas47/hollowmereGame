// Roadmap 190: caves stand tall beside the farmer (data/caveHeight.js, systems/caveHeight.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROCK_SIZE, WALL_FACE, PIECE_GROW } from '../src/data/caveHeight.js';
import { PIECE_SIZE } from '../src/data/setPieces.js';
import { ROCK_SHAPES, tallPixels } from '../src/render/caveDecor.js';
import { hides, coverOf } from '../src/systems/caveHeight.js';

const FARMER = 23;   // px tall on the 24 x 32 sheet

test('walls and large pieces stand over the farmer; rocks reach their chest or higher', () => {
  assert.ok(WALL_FACE.tall > FARMER);
  for (const k of Object.keys(PIECE_SIZE)) assert.ok(PIECE_GROW[k], k);
  for (const k of ['column', 'basalt', 'icefall', 'head', 'geode', 'forge']) assert.ok(PIECE_SIZE[k][1] * 16 * PIECE_GROW[k][1] > FARMER * 1.7, k);
  for (const shape of Object.keys(ROCK_SHAPES)) for (const flip of [false, true]) {
    const ys = tallPixels(shape, flip).map((p) => p[1]), tall = Math.max(...ys) - Math.min(...ys) + 1;
    assert.ok(tall >= 15, `${shape} stands ${tall} px`);
    assert.equal(Math.max(...ys), ROCK_SIZE.h - ROCK_SIZE.foot - 1, `${shape} stands on the floor`);
  }
});

test('a set-piece turns see-through for a farmer, a creature or a ladder behind it, not for one in front', () => {
  const p = { kind: 'column', x: 5, y: 5, w: 1, h: 2 }, grid = Array.from({ length: 10 }, () => Array(10).fill('f'));
  assert.ok(coverOf(p).y0 < p.y * 16 - 16);
  assert.ok(!hides(p, grid, []));
  assert.ok(hides(p, grid, [{ x: 88, y: 76 }]), 'behind');
  assert.ok(!hides(p, grid, [{ x: 88, y: 7 * 16 + 10 }]), 'in front');
  assert.ok(!hides(p, grid, [{ x: 130, y: 76 }]), 'to one side');
  grid[4][5] = 'L';
  assert.ok(hides(p, grid, []), 'a ladder');
});
