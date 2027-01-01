// 176: one map in play. While a split-screen half draws, mapNow() is the map that half shows and G.S.map stays your
// own map: nothing swaps the save to draw. What a player would notice breaking: you drawn on their map, their half
// drawing your map's tiles, or (with the old swap) a save or a cache catching their map as yours mid-frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join as path } from 'node:path';
import { G, mapNow } from '../src/core/game.js';
import { views } from '../src/render/views.js';
import { collectEntities } from '../src/core/registry.js';
import { tileAt, currentMap, farmerMaps } from '../src/systems/world.js';
import { MAPS } from '../src/data/maps.js';
import { join, leave } from '../src/systems/partner.js';
import '../src/systems/player.js';
import { freshFarm } from './setup.mjs';

test('each half draws its own map, and your map never changes to draw it', () => {
  freshFarm();
  join();
  const g = MAPS.village.grid;
  Object.assign(G.P2, { map: 'village', x: 5 * 16, y: 5 * 16 });
  const [you, them] = views();
  assert.equal(you.map, 'farm');
  assert.equal(them.map, 'village');
  assert.equal(mapNow(), 'farm');
  G.drawing = them; G.view = them.farmer;
  try {
    assert.equal(mapNow(), 'village');
    assert.equal(G.S.map, 'farm', 'the save keeps your map');
    assert.equal(currentMap(), MAPS.village);
    assert.equal(tileAt(3, 3), g[3][3]);
    assert.deepEqual([...farmerMaps()].sort(), ['farm', 'village'], 'who stands where is still true mid-draw');
    const isYou = (e) => String(e.draw).includes('drawSeated(c, s)');
    assert.ok(!collectEntities().some(isYou), 'you are not drawn on their map');
    G.drawing = you; G.view = you.farmer;
    assert.ok(collectEntities().some(isYou), 'you are drawn on yours');
  } finally { G.drawing = null; G.view = null; leave(); }
  assert.equal(mapNow(), 'farm');
});

// The rule that keeps it so: code that draws, or that drawing calls, reads the map with mapNow(). G.S.map is read
// only where it means your own map whoever is drawn (listed here, with why).
const YOURS = {
  'src/systems/world.js': 1,     // farmerMaps: the maps both farmers stand on
  'src/systems/partner.js': 3,   // they join, follow and wake beside you; beside you on your map
  'src/systems/player.js': 1,    // you are drawn only in a view of your map
  'src/systems/bossScenes.js': 1,   // a scene follows farmer one, whoever met the boss
  'src/render/views.js': 1,      // your view shows your map
};
const walk = (d) => readdirSync(d).flatMap((f) => { const p = path(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });
test('drawing code reads the map in play with mapNow(), not G.S.map', () => {
  const found = {};
  for (const f of [...walk('src/systems'), ...walk('src/render')]) {
    const n = readFileSync(f, 'utf8').split('\n').map((l) => l.replace(/\/\/.*$/, ''))
      .reduce((a, l) => a + (l.match(/G\.S\??\.map\b(?!\s*=[^=])/g) || []).length, 0);
    if (n) found[f] = n;
  }
  assert.deepEqual(found, YOURS, 'read the map with mapNow() (core/game.js); add to YOURS only a read that means your own map');
});
