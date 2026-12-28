// v181 (polish 76b): the farm's wild plants follow the season.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './setup.mjs';
import { SEASON_WASH } from '../src/data/sprites.js';
import { SEASONS, DRY_TREES } from '../src/data/seasons.js';
import { MAPS } from '../src/data/maps.js';

test('season washes name real seasons and valid colours', () => {
  for (const [kind, bySeason] of Object.entries(SEASON_WASH)) for (const [season, w] of Object.entries(bySeason)) {
    assert.ok(SEASONS.includes(season), `${kind}: ${season}`);
    assert.match(w.to, /^#[0-9a-f]{6}$/i); assert.match(w.light, /^#[0-9a-f]{6}$/i);
    assert.ok(w.mix > 0 && w.mix <= 1);
  }
});

test('the desert and dig site are dry; the beach keeps its green border', () => {
  assert.ok(MAPS.desert.dry && MAPS.digsite.dry && !MAPS.beach.dry);
  for (const k of ['tr', 'trd', 'trl']) assert.match(DRY_TREES[k], /^#[0-9a-f]{6}$/i);
});

// 221: weeds stayed summer green on autumn's tan ground.
// 333: so do a branch's leaf and the moss; winter's are drawn, under snow (tests/debris-art.test.mjs).
test('weeds, grass, leaves and moss turn in autumn', () => {
  for (const kind of ['weeds', 'grass', 'twig', 'stone', 'stump', 'alderstump']) assert.ok(SEASON_WASH[kind].Autumn, kind);
});
