// Roadmap 312: a system that sets its tiles from the save repaints only what came out different, and never throws a
// map's picture away for nothing: entering any building used to drop Mournfield's, and the crypt's door four maps'.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G } from '../src/core/game.js';
import { on, emit } from '../src/core/events.js';
import { merge } from '../src/core/state.js';
import { MAPS } from '../src/data/maps.js';
import { rewrite, placePlayer } from '../src/systems/world.js';
import { lightSconce, setPieces } from '../src/systems/catacombs.js';
import { SCONCES, SCONCE_LIT } from '../src/data/catacombs.js';
import '../src/systems/graveyard.js';
import '../src/systems/briarwild.js';
import '../src/systems/dunes.js';
import '../src/systems/duskmarch.js';
import '../src/systems/quarry.js';
import '../src/systems/market.js';
import '../src/systems/hidden.js';
import { sleep } from '../src/systems/days.js';

const whole = [], patched = [];
on('world:changed', (ids) => whole.push(ids ?? 'every map'));
on('tiles:changed', (e) => patched.push(e));
const quiet = () => { whole.length = 0; patched.length = 0; };
const begin = () => { G.S = merge(JSON.parse(readFileSync(new URL('./saves/r23.json', import.meta.url), 'utf8'))); emit('game:loaded'); quiet(); };

test('only the tiles that came out different are painted again, and most of a map at once is painted whole', () => {
  begin();
  const g = MAPS.grove.grid, was = g.map((row) => [...row]);
  rewrite('grove', () => { g[3][3] = '?'; g[3][3] = was[3][3]; });
  assert.deepEqual([whole, patched], [[], []], 'written over with the same: nothing');
  rewrite(['grove', 'forest'], () => { g[3][3] = '?'; });
  assert.deepEqual([whole, patched], [[], [{ map: 'grove', tiles: [[3, 3]] }]]);
  quiet();
  rewrite('grove', () => g.forEach((row) => row.fill('?')));
  assert.deepEqual([whole, patched], [['grove'], []]);
  was.forEach((row, y) => { g[y] = row; });
});

test('walking from map to map throws no map\'s picture away', () => {
  begin();
  for (const id of ['mournfield', 'crypt', 'mournfield', 'barrow', 'tangle', 'briarwild', 'gloamwood', 'inside_store', 'house']) {
    placePlayer(id, 5, 5, 'down'); emit('map:changed', id);
    assert.deepEqual(whole, [], id);
  }
});

test('a sconce lit repaints its own tile, not four maps', () => {
  begin();
  G.S.map = 'crypt'; G.S.dusk.cata.sconces = []; setPieces(); quiet();
  const [x, y] = SCONCES[0];
  lightSconce(x, y);
  assert.equal(MAPS.crypt.grid[y][x], SCONCE_LIT);
  assert.deepEqual(whole, []);
  assert.deepEqual(patched, [{ map: 'crypt', tiles: [[x, y]] }]);
});

test('a night leaves the places nothing happened in as they were', () => {
  begin(); sleep(); quiet(); sleep();
  for (const id of ['crypt', 'barrow', 'mournfield', 'tangle', 'gloamwood', 'briarwild', 'desert', 'sunvault', 'forest', 'town']) assert.ok(!whole.flat().includes(id), id);
});

test('a building that moves on its map still lets you out at its door', async () => {   // 369: only the maps named are looked at
  await import('../src/systems/venues.js');
  const { VENUES, venueMap, venueFront } = await import('../src/data/venues.js');
  begin();
  const [id, V] = Object.entries(VENUES).find(([, v]) => v.map === 'town'), inside = MAPS[venueMap(id)], front = venueFront(V, MAPS.town.grid);
  const out = () => { const e = Object.values(inside.exits)[0]; return e && [e.x, e.y]; };
  for (const [ids, heard] of [['town', true], [['farm', 'town'], true], [venueMap(id), true], [undefined, true], ['farm', false]]) {
    inside.exits = {};
    emit('world:changed', ids);
    assert.deepEqual(out(), heard ? front : undefined, String(ids));
  }
  emit('world:changed');
});
