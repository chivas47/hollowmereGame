// 363: the tilled field is painted in blocks that are kept (render/soilBed.js): a block is painted again when a tile in it
// or beside it looks different, and only then.
import test from 'node:test';
import assert from 'node:assert/strict';
import './paper.mjs';
import { BLOCK, codeOf, codesOf, sameCodes } from '../src/render/soilBed.js';
import { FERTS } from '../src/render/sprites.js';

const COLS = 24, ROWS = 16, field = (soil) => { const g = new Uint8Array(COLS * ROWS); for (const [k, s] of Object.entries(soil)) { const [x, y] = k.split(',').map(Number); g[y * COLS + x] = codeOf(s); } return g; };
// The blocks that come out different between two fields, as "bx,by".
const changed = (a, b) => {
  const out = [];
  for (let by = 0; by <= ROWS / BLOCK; by++) for (let bx = 0; bx <= COLS / BLOCK; bx++) if (!sameCodes(codesOf(field(a), COLS, bx, by), codesOf(field(b), COLS, bx, by))) out.push(`${bx},${by}`);
  return out;
};

test('every way a tile of soil can look has a code of its own', () => {
  const looks = [null];
  for (const w of [false, true]) for (const fert of [undefined, ...FERTS]) looks.push({ w, fert });
  assert.equal(new Set(looks.map(codeOf)).size, looks.length);
  assert.ok(Math.max(...looks.map(codeOf)) < 256, 'in one byte');
});
test('tilling, watering, feeding and digging up each show', () => {
  const dry = { '3,3': { w: false } };
  assert.deepEqual(changed({}, dry), ['0,0']);
  assert.deepEqual(changed(dry, { '3,3': { w: true } }), ['0,0']);
  assert.deepEqual(changed(dry, { '3,3': { w: false, fert: FERTS[0] } }), ['0,0']);
  assert.deepEqual(changed(dry, { '3,3': { w: false, crop: { type: 'turnip', age: 2 } } }), [], 'a crop is not part of the bed');
});
test('a tile on the edge of a block is seen by the blocks its corners reach into', () => {
  const e = BLOCK - 1;
  assert.deepEqual(changed({}, { [`${e},${e}`]: { w: true } }), ['0,0', '1,0', '0,1', '1,1']);
  assert.deepEqual(changed({}, { [`${BLOCK},2`]: { w: true } }), ['1,0']);
  assert.deepEqual(changed({}, { [`${COLS - 1},2`]: { w: true } }), [`${COLS / BLOCK - 1},0`, `${COLS / BLOCK},0`], 'the last column too');
});
