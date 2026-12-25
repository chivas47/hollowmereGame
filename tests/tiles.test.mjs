// 238: data/tiles.js is the one place that says what each tile is. These keep it that way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { freshFarm } from './setup.mjs';
import { TILES, TILE, TILE_AT, SOLID } from '../src/data/tiles.js';
import { MAPS } from '../src/data/maps.js';
import { ZONES } from '../src/data/zones.js';
import { merge } from '../src/core/state.js';
import { emit } from '../src/core/events.js';
import { G } from '../src/core/game.js';

const SRC = new URL('../src/', import.meta.url).pathname;
for (const [, f] of readFileSync(`${SRC}main.js`, 'utf8').matchAll(/^import .*'\.\/(systems\/[^']+)'/gm)) await import(SRC + f);
const { enterMine } = await import('../src/systems/mine.js');

test('every tile has a letter of its own, and says what it is', () => {
  const by = {};
  for (const [name, d] of Object.entries(TILES)) {
    assert.equal([...d.t].length, 1, `${name}: one letter`);
    assert.equal(d.t.length, 1, `${name}: a letter a grid row can hold`);
    assert.ok(!by[d.t], `${name} and ${by[d.t]} share the letter ${d.t}`);
    by[d.t] = name;
    assert.ok(d.what, `${name} says what it is`);
    assert.ok(!d.route || ['wall', 'object', 'rock'].includes(d.route), `${name}: route ${d.route}`);
    assert.ok(!d.under || /^(wall|floor|sand|water|path|grass:\d+)$/.test(d.under), `${name}: under ${d.under}`);
    for (const k of Object.keys(d)) assert.ok(['t', 'what', 'solid', 'route', 'under'].includes(k), `${name}: no such field, ${k}`);
  }
  assert.equal(TILE_AT[TILE.phone].name, 'phone');
  assert.ok(SOLID.has(TILE.well) && !SOLID.has(TILE.grass));
});

const unknown = (id) => { const out = new Set(); for (const row of MAPS[id].grid || []) for (const t of row) if (!TILE_AT[t]) out.add(`${id}: ${t}`); return [...out]; };
test('every map holds only tiles of the table, on a new farm and on a full one', () => {
  freshFarm();
  assert.deepEqual(Object.keys(MAPS).flatMap(unknown), []);
  G.S = merge(JSON.parse(readFileSync(new URL('saves/r22.json', import.meta.url)))); emit('game:loaded');
  assert.deepEqual(Object.keys(MAPS).flatMap(unknown), []);
});
test('and so does every mine floor', () => {
  const bad = new Set();
  for (const zone of Object.keys(ZONES)) for (let n = 1; n <= (ZONES[zone].floors || 120); n += zone === 'hollow' ? 3 : 1) {
    if (!enterFloor(n, zone)) break;
    unknown('mine').forEach((x) => bad.add(`${zone} ${n} ${x}`));
  }
  assert.deepEqual([...bad], []);
});
function enterFloor(n, zone) { enterMine(n, zone); return MAPS.mine.grid.length > 0; }

// The letters are typed in the table and nowhere else. data/sprites.js names the art sheets' frames by them.
test('no other file types a tile\'s letter', () => {
  const files = [], out = [];
  (function walk(d) { for (const f of readdirSync(d, { withFileTypes: true })) { if (f.isDirectory()) walk(join(d, f.name)); else if (f.name.endsWith('.js')) files.push(join(d, f.name)); } })(SRC);
  const plain = /(?:\b(?:tile|t)|\bgrid\S*\]|\bm\[[^=;]*\]|\bg\[[^=;]*\]|\bground)\s*(?:===|!==|=)\s*'([^'\\])'|\b(?:fill|put|rect|dots)\([^;']*, '([^'\\])'\)|\b(?:tiles?|ground):\s*'([^'\\])'/g;
  const odd = Object.values(TILES).map((d) => d.t).filter((t) => t.charCodeAt(0) > 127).join('');
  const quoted = new RegExp(`(['"\`])([${odd}])\\1`, 'g');
  for (const f of files) {
    const rel = relative(SRC, f);
    if (['data/tiles.js', 'data/sprites.js'].includes(rel)) continue;
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      const code = line.replace(/(^|\s)\/\/.*$/, '');
      for (const m of code.matchAll(plain)) { const t = m[1] || m[2] || m[3]; if (TILE_AT[t]) out.push(`${rel}:${i + 1} '${t}' is TILE.${TILE_AT[t].name}`); }
      for (const m of code.matchAll(quoted)) out.push(`${rel}:${i + 1} '${m[2]}' is TILE.${TILE_AT[m[2]].name}`);
    });
  }
  assert.deepEqual(out, []);
});
