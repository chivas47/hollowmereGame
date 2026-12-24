// Roadmap 254: every piece of gear has a picture of its own (assets/sprites/gear.png, tools/sprites/gear.py), and the
// Duskmarch's bosses drop gear as strong as the way to them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emit } from '../src/core/events.js';
import { GEAR_BASES } from '../src/data/gear.js';
import { MAP_LEVEL, GROUND_LEVEL } from '../src/data/affixes.js';
import { MAPS } from '../src/data/maps.js';
import { GEAR_SHEET } from '../src/data/sprites.js';
import { carried, piece } from '../src/systems/gear.js';
import '../src/systems/gearRolls.js';
import { freshFarm } from './setup.mjs';

test('every piece of gear that is not a weapon has a picture, and nothing else does', () => {
  assert.deepEqual([...GEAR_SHEET.order].sort(), Object.keys(GEAR_BASES).filter((k) => !GEAR_BASES[k].weapon).sort());
});

test('gear.png holds a frame for each', () => {
  const png = readFileSync(new URL('../assets/sprites/gear.png', import.meta.url));
  assert.equal(png.readUInt32BE(16), GEAR_SHEET.size * GEAR_SHEET.per);
  assert.equal(png.readUInt32BE(20), GEAR_SHEET.size * Math.ceil(GEAR_SHEET.order.length / GEAR_SHEET.per));
});

test('a boss of the Duskmarch drops gear at its own map\'s level; other ground stays low', () => {
  for (const map of Object.keys(MAP_LEVEL)) assert.ok(MAPS[map], map);
  for (const [map, level] of [['crypt', MAP_LEVEL.crypt], ['briarwild', MAP_LEVEL.briarwild], ['gloamwood', GROUND_LEVEL]]) {
    freshFarm();
    const had = new Set(carried());
    emit('monster:slain', { kind: 'gravewarden', map, boss: true, x: 0, y: 0 });
    const got = carried().filter((u) => !had.has(u));
    assert.equal(got.length, 1, map);
    assert.equal(piece(got[0]).level, level, map);
  }
});
