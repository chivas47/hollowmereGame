// 418: the ground cover is painted: every kind a map grows has its row in every season, all its looks drawn and different.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './setup.mjs';
import { BIOMES, COVER } from '../src/data/scenery.js';
import { COVER_SHEET as C } from '../src/data/sprites.js';
import { LAND } from '../src/data/dunesLand.js';
import { MAPS } from '../src/data/maps.js';
import { coverKind, coverRow } from '../src/render/scenery.js';
import { png } from './png.mjs';

const img = png('assets/sprites/cover.png');
const cell = (look, row) => {
  const out = [];
  for (let y = 0; y < C.size; y++) for (let x = 0; x < C.size; x++) { const i = ((row * C.size + y) * img.w + look * C.size + x) * 4; out.push(img.px[i + 3] ? [...img.px.subarray(i, i + 3)].join() : ''); }
  return out;
};

test('every look of every row is painted, no two alike, and clear at its edge (the game shifts it by a pixel)', () => {
  assert.deepEqual([img.w, img.h], [C.size * C.looks, C.size * C.rows.length]);
  C.rows.forEach((name, row) => {
    const seen = new Set();
    for (let look = 0; look < C.looks; look++) {
      const c = cell(look, row), n = C.size - 1;
      assert.ok(c.filter(Boolean).length >= 12, `${name}, look ${look} is painted`);
      c.forEach((v, i) => { const x = i % C.size, y = Math.floor(i / C.size); if (x === 0 || y === 0 || x === n || y === n) assert.equal(v, '', `${name}, look ${look}: ${x},${y}`); });
      seen.add(c.join('|'));
    }
    assert.equal(seen.size, C.looks, name);
  });
});

test('whatever grows on a map in any season is on the sheet, or is one of the dry country\'s', () => {
  for (const id of Object.keys(COVER)) for (const season of ['Spring', 'Summer', 'Autumn', 'Winter'])
    MAPS[id].grid.forEach((line, y) => [...line].forEach((_, x) => {
      const k = coverKind(id, x, y, season);
      if (k) assert.ok(coverRow(k, season, season === 'Winter') >= 0 || LAND.bits.names.includes(k), `${k} on ${id} in ${season}`);
    }));
});

test('a kind takes its row for snow, else for the season, else its plain one', () => {
  const name = (...a) => C.rows[coverRow(...a)];
  assert.equal(name('moss', 'Winter', true), 'moss-snow');
  assert.equal(name('fern', 'Autumn', false), 'fern-Autumn');
  assert.equal(name('fern', 'Spring', false), 'fern');
  assert.equal(name('shells', 'Winter', true), 'shells');
  assert.equal(coverRow('scrub', 'Summer', false), -1);
  for (const r of C.rows) assert.ok(C.rows.includes(r.split('-')[0]), `${r} has a plain row to fall back on`);
  for (const b of Object.values(BIOMES)) for (const [k] of b.kinds) assert.ok(coverRow(k, 'Summer', false) >= 0 || LAND.bits.names.includes(k), k);
});
