// Every placed object the game can draw has a frame in placed.png (the code art is only the fallback while the
// sheet loads), and every sound the code plays by name has a sound entry (and so a file: tests/audio-files.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PLACED_KINDS } from '../src/render/sprites.js';
import { PLACED_SHEET, SCENERY_SHEET, PIECES_SHEET, PROPS_SHEET, ISLE_SHEET, SHEET_FILES, GRAVE_SHEET, LAIR_SHEET, LAIR_FX, THICKET_SHEET } from '../src/data/sprites.js';
import { PROP_ART, PROP_VARIANT, duskFrame, pieceFrames } from '../src/render/tiles.js';
import { ISLE_ART, ISLE_FRAMES } from '../src/render/isle.js';
import { SCENERY_ART } from '../src/render/scenery.js';
import { PLACEABLES } from '../src/data/crafting.js';
import { STATUE_ART } from '../src/data/guardianSheet.js';
import { TILE } from '../src/data/tiles.js';
import { ICE } from '../src/data/hollow.js';
import { SFX } from '../src/audio/sfx.js';

const ROOT = new URL('..', import.meta.url).pathname;

test('every placed object has a frame in placed.png, and the sheet holds exactly the listed frames', () => {
  const missing = PLACED_KINDS.filter((k) => !PLACED_SHEET.order.includes(k));
  assert.deepEqual(missing, [], 'drawn in code only');
  for (const [k, d] of Object.entries(PLACEABLES)) if (d.kind === 'decor' || d.kind === 'machine') assert.ok(d.boss ? STATUE_ART.order.includes(d.boss) : PLACED_SHEET.order.includes(k), `${k}: no frame in ${d.boss ? 'statues.png' : 'placed.png'}`);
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

test('every prop has its frames in a sheet; the code art is only the fallback', () => {
  const drawnElsewhere = new Set(['ɲ', ICE.tile, TILE.caveWater, TILE.flood, TILE.pit, TILE.sandstone, ...Object.keys(ISLE_ART)]);   // 274: the island's stand on isle.png, below; 273: the Dunes' ridges, dunes-rock.png
    // the ranch pen: its fence pieces come from ranch-fence.png, the rest is plain grass; the ice, and still water (314): render/caveSheets.js; the pit (343): render/pit.js
  const code = Object.keys(PROP_ART).filter((t) => !PROPS_SHEET.order.includes(t) && !SCENERY_SHEET.order.includes(t) && !PROP_VARIANT[t]
    && duskFrame(t, 0, 0) < 0 && !pieceFrames(t, 0, 0, { grid: [] }) && !drawnElsewhere.has(t));
  assert.deepEqual(code, [], 'drawn in code only');
  assert.ok(SHEET_FILES.includes(PIECES_SHEET.sheet));
  const png = readFileSync(`${ROOT}assets/sprites/pieces.png`);
  assert.equal(png.readUInt32BE(16), PIECES_SHEET.names.length * PIECES_SHEET.size, 'sheet width');
  assert.equal(png.readUInt32BE(20), PIECES_SHEET.size, 'sheet height');
  assert.equal(new Set(PIECES_SHEET.names).size, PIECES_SHEET.names.length, 'names are unique');
});

// 272
test('the graveyard, thicket and lair sheets are the size their layouts say', () => {
  const size = (n) => { const b = readFileSync(`${ROOT}assets/sprites/${n}.png`); return [b.readUInt32BE(16), b.readUInt32BE(20)]; }, { w, h, names } = GRAVE_SHEET;
  assert.deepEqual(size(GRAVE_SHEET.sheet), [w * names.length, h * 2]);
  assert.deepEqual(size(THICKET_SHEET.sheet), [THICKET_SHEET.w * THICKET_SHEET.names.length, THICKET_SHEET.h * 2]);
  assert.deepEqual(size(LAIR_SHEET.sheet), [LAIR_SHEET.w * 5, LAIR_SHEET.h * LAIR_SHEET.rows.length]);
  assert.deepEqual(size(LAIR_FX.sheet), [LAIR_FX.size * LAIR_FX.columns, LAIR_FX.size * LAIR_FX.rows.length]);
});

test("the island's pictures are all on isle.png, each inside it and clear of the others (274)", () => {
  assert.deepEqual(Object.keys(ISLE_SHEET.frames).sort(), Object.keys(ISLE_FRAMES).sort());
  const png = readFileSync(`${ROOT}assets/sprites/isle.png`), W = png.readUInt32BE(16), H = png.readUInt32BE(20), used = new Set();
  for (const [k, [x, y]] of Object.entries(ISLE_SHEET.frames)) {
    const { w, h } = ISLE_FRAMES[k];
    assert.ok(x + w <= W && y + h <= H, `${k} is on the sheet`);
    for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) { assert.ok(!used.has(b * W + a), `${k} overlaps`); used.add(b * W + a); }
  }
});

test('a joined surface always picks frames the sheet has, whatever its neighbours', () => {
  const chars = Object.keys(PROP_ART), all = Array.from({ length: 12 }, (_, y) => Array.from({ length: 12 }, (_, x) => chars[(x * 7 + y * 13) % chars.length]));
  for (const t of chars) for (let y = 1; y < 11; y++) for (let x = 1; x < 11; x++) for (const f of pieceFrames(t, x, y, { grid: all }) || []) assert.ok(PIECES_SHEET.names.includes(f), `${t} at ${x},${y}: ${f}`);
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
