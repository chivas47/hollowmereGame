// Roadmap 353: the outdoor benches: two seats long wherever one stands, one joinery whichever way it faces, and drawn
// under whoever sits on it but over whoever stands behind it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/systems/layouts.js';
import { MAPS } from '../src/data/maps.js';
import { T } from '../src/core/constants.js';
import { benchRuns, benchPixels, RISE } from '../src/render/benches.js';
import { benchesStanding } from '../src/systems/benches.js';
import { benchesOn } from '../src/systems/bodyLanguage.js';

test('every bench in the village and the town is two tiles long, and each tile is a seat', () => {
  for (const id of ['village', 'town']) {
    const all = benchesStanding(id);
    assert.ok(all.length >= 4, id);
    for (const b of all) assert.equal(b.n, 2, `${id} ${b.x},${b.y}`);
    assert.equal(all.reduce((n, b) => n + b.n, 0), benchesOn(id).length);
  }
});

test('benches end to end stay two benches; one alone is still a bench', () => {
  assert.deepEqual(benchRuns([['P', 'ƀ', 'ƀ', 'ƀ', 'ƀ']]), [{ x: 1, y: 0, n: 2, dir: 'down' }, { x: 3, y: 0, n: 2, dir: 'down' }]);
  assert.deepEqual(benchRuns([['ɓ', 'ɗ'], ['ɓ', 'P']]), [{ x: 0, y: 0, n: 2, dir: 'right' }, { x: 1, y: 0, n: 1, dir: 'left' }]);
});

test('a bench facing left is the one facing right, mirrored; each fills its tiles; winter lays snow on it', () => {
  const white = (b) => b.px.filter((c) => c === '#f2f6f8').length;
  for (const n of [1, 2]) {
    const r = benchPixels(n, 'right'), l = benchPixels(n, 'left'), f = benchPixels(n, 'down');
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) assert.equal(l.at(r.w - 1 - x, y), r.at(x, y));
    assert.deepEqual([r.w, r.h, f.w, f.h], [T, n * T + RISE, n * T, T + RISE]);
    for (const d of ['down', 'right', 'left']) { assert.equal(white(benchPixels(n, d)), 0); assert.ok(white(benchPixels(n, d, true)) > 10, `${n} ${d}`); }
  }
});

test('whoever sits on a bench is drawn over it, whoever stands behind its back under it', () => {
  for (const id of ['village', 'town']) for (const b of benchesStanding(id)) {
    const at = b.y * T + 10;   // where systems/benches.js sorts it
    for (const s of benchesOn(id)) if (s.tx >= b.x && s.ty >= b.y && s.tx < b.x + (b.dir === 'down' ? b.n : 1) && s.ty < b.y + (b.dir === 'down' ? 1 : b.n)) assert.ok(s.y > at);
    assert.ok((b.y - 1) * T + 12 < at);
  }
});
