// 419: the mounds of what burrows and the small things by the ways are painted: every one the game asks for is on its
// sheet, in winter too, and a mound moves, comes up in step with its tell and is never stretched.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './setup.mjs';
import { MOUNDS_SHEET as M, WAYSIDE_SHEET as W } from '../src/data/sprites.js';
import { MONSTERS } from '../src/data/monsters.js';
import { LAIRS } from '../src/data/lairs.js';
import { SIGNS } from '../src/data/signs.js';
import { VIGNETTES } from '../src/data/vignettes.js';
import { CURIOS } from '../src/render/curios.js';
import { moundFrame, moundRow } from '../src/render/sprites.js';
import { heaped } from '../src/systems/monsters.js';
import { waysideCaster } from '../src/render/wayside.js';
import { png } from './png.mjs';

const cellOf = (img, x0, y0, w, h) => {
  const out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * img.w + x0 + x) * 4; out.push(img.px[i + 3] ? [...img.px.subarray(i, i + 3)].join() : ''); }
  return out;
};

test('every thing by the ways is painted, and has a winter look of its own size', () => {
  const img = png('assets/sprites/wayside.png');
  assert.deepEqual([img.w, img.h], [W.w * W.order.length, W.h * 2]);
  const seen = new Set();
  W.order.forEach((name, i) => {
    for (const row of [0, 1]) {
      const c = cellOf(img, i * W.w, row * W.h, W.w, W.h);
      assert.ok(c.filter(Boolean).length > 60, `${name}, row ${row} is painted`);
      assert.ok(c.slice(-W.w * 2).some(Boolean), `${name}, row ${row} stands on the ground`);
      if (!row) seen.add(c.join('|'));
    }
  });
  assert.equal(seen.size, W.order.length, 'no two alike');
});

test('every sign, and every small thing left about, is on the sheet with a shadow', () => {
  const all = [...Object.values(SIGNS).flat().map((s) => (s.kind === 'notice' ? 'notice' : `sign-${s.dir}`)), 'trunk', 'rubble', 'herbs', 'crates', 'plaque', 'minecart',
    ...Object.values(VIGNETTES).flat().map((v) => v.art).filter((a) => !CURIOS[a])];
  for (const name of new Set(all)) {
    assert.ok(W.order.includes(name), `${name} is drawn in code only`);
    assert.ok(W.stands[name], `${name} has no size to cast a shadow from`);
    assert.deepEqual([waysideCaster(name, 16, 32).x, waysideCaster(name, 16, 32).y], [24, 46]);
  }
});

test('every creature that burrows has its mound, all of its frames painted', () => {
  const img = png('assets/sprites/mounds.png');
  assert.deepEqual([img.w, img.h], [M.w, M.h]);
  for (const [name, { y, w, h }] of Object.entries(M.rows)) for (const [part, [first, n]] of Object.entries(M.frames)) {
    const looks = new Set(Array.from({ length: n }, (_, i) => cellOf(img, (first + i) * w, y, w, h).join('|')));
    assert.equal(looks.size, n, `${name}, ${part}: every frame its own`);
  }
  for (const [kind, d] of Object.entries(MONSTERS)) if (d.move === 'burrow' || d.burrow) assert.ok(M.rows[kind] || M.rows[d.mound], `${kind}: no mound`);
  assert.equal(moundRow('lurker', 'lava'), M.rows.lava);
  assert.equal(moundRow('anything new'), M.rows.earth);
  assert.ok(M.rows.rootgnawer.w > M.rows.earth.w * 2 && LAIRS.rootgnawer.move.warn > 0, 'the guardian has one of its own size');
});

test('a mound goes round its frames, and opens from first to last as the tell runs out', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => moundFrame('go', 0, i / 7 + 0.01)), [0, 1, 2, 3, 0]);
  assert.deepEqual([-1, 0, 0.3, 0.6, 0.9, 1].map((k) => moundFrame('up', k, 0)), [4, 4, 5, 6, 7, 7]);
  assert.deepEqual([0, 0.99, 1].map((k) => moundFrame('in', k, 0)), [8, 9, 9]);
});

test('a guardian\'s mound never hides the farmer it has come up under', () => {
  assert.ok(heaped({ kind: 'rootgnawer', bs: 'rise' }) > 0 && heaped({ kind: 'rootgnawer', bs: 'under' }) > 0);
  assert.equal(heaped({ kind: 'rootgnawer' }), 0, 'out of the ground it stands where it stands');
  assert.equal(heaped({ kind: 'mole', bs: 'under' }), 0);
});
