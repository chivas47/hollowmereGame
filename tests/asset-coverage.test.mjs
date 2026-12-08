// Every placed object the game can draw has a frame in placed.png (the code art is only the fallback while the
// sheet loads), and every sound the code plays by name has a sound entry (and so a file: tests/audio-files.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PLACED_KINDS } from '../src/render/sprites.js';
import { PLACED_SHEET, SCENERY_SHEET, SHEET_FILES } from '../src/data/sprites.js';
import { SCENERY_ART } from '../src/render/scenery.js';
import { PLACEABLES } from '../src/data/crafting.js';
import { SFX } from '../src/audio/sfx.js';

const ROOT = new URL('..', import.meta.url).pathname;

test('every placed object has a frame in placed.png, and the sheet holds exactly the listed frames', () => {
  const missing = PLACED_KINDS.filter((k) => !PLACED_SHEET.order.includes(k));
  assert.deepEqual(missing, [], 'drawn in code only');
  for (const [k, d] of Object.entries(PLACEABLES)) if (d.kind === 'decor' || d.kind === 'machine') assert.ok(PLACED_SHEET.order.includes(k), `${k}: no frame in placed.png`);
  const png = readFileSync(`${ROOT}assets/sprites/placed.png`);
  assert.equal(png.readUInt32BE(16), PLACED_SHEET.order.length * PLACED_SHEET.w, 'sheet width');
  assert.equal(png.readUInt32BE(20), PLACED_SHEET.h, 'sheet height');
});

test('every scenery prop has a frame for each season in scenery.png', () => {
  assert.deepEqual(Object.keys(SCENERY_ART).filter((t) => !SCENERY_SHEET.order.includes(t)), [], 'drawn in code only');
  assert.ok(SHEET_FILES.includes(SCENERY_SHEET.sheet), 'the sheet is loaded');
  const png = readFileSync(`${ROOT}assets/sprites/scenery.png`);
  assert.equal(png.readUInt32BE(16), SCENERY_SHEET.order.length * SCENERY_SHEET.size, 'sheet width');
  assert.equal(png.readUInt32BE(20), SCENERY_SHEET.rows.length * SCENERY_SHEET.size, 'sheet height');
});

test('every sound played by name exists', () => {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []));
  const bad = [];
  for (const f of walk(`${ROOT}src`)) {
    const src = readFileSync(f, 'utf8'), where = f.replace(ROOT, '');
    // every quoted word in the call, so a choice (hp <= 0 ? 'slay' : 'hit') is checked whole
    // ({ id: 'x', vol: ... } checks its id only: the rest are settings)
    for (const m of src.matchAll(/emit\('sfx',([^;]*?)\);/g)) {
      const arg = m[1].trim(), ids = arg.startsWith('{') ? [...arg.matchAll(/id:\s*'([A-Za-z0-9_]+)'/g)] : [...arg.matchAll(/'([A-Za-z0-9_]+)'/g)];
      for (const [, id] of ids) if (!SFX[id]) bad.push(`${where}: ${id}`);
    }
    // systems/effects.js swingAt plays the swing's kind: every kind passed by name
    for (const [, id] of src.matchAll(/swingAt\([^;]*?,\s*'([A-Za-z0-9_]+)'\)/g)) if (!SFX[id]) bad.push(`${where}: swing ${id}`);
  }
  assert.deepEqual(bad, []);
});
