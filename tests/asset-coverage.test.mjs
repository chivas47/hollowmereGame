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
  for (const f of walk(`${ROOT}src`)) for (const m of readFileSync(f, 'utf8').matchAll(/emit\('sfx',\s*(?:\{\s*id:\s*)?'([A-Za-z0-9_]+)'/g)) if (!SFX[m[1]]) bad.push(`${f.replace(ROOT, '')}: ${m[1]}`);
  assert.deepEqual(bad, []);
});
