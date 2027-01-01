// Roadmap 350: small things put right at the mere and on Saltreach (finds 249 to 254).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/systems/layouts.js';
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { MERE } from '../src/data/mere.js';
import { ICE } from '../src/data/fish.js';
import { SIGNS } from '../src/data/signs.js';
import { PROPS } from '../src/data/scenery.js';
import { VIGNETTES } from '../src/data/vignettes.js';
import { TILE } from '../src/data/tiles.js';
import { SHED_LAMP } from '../src/data/beach.js';
import { freezes, wetTile } from '../src/render/ponds.js';
import { shedLit } from '../src/systems/shore.js';

test('every water the game freezes is drawn as ice, in winter only', () => {
  for (const id of Object.keys(ICE)) { assert.ok(MAPS[id].ponds, id); assert.ok(freezes(id, 'Winter'), id); assert.ok(!freezes(id, 'Autumn'), id); }
  for (const id of ['farm', 'forest', 'mountain', 'beach']) assert.ok(!freezes(id, 'Winter'), id);
});

test('nothing hides Garrow\'s notice, and no reeds stand behind a roof at the mere', () => {
  const s = SIGNS.mere.find((n) => n.kind === 'notice');
  for (const [kind, x, y] of PROPS.mere) if (kind === 'tree') assert.ok(Math.abs(x - s.x) > 1 || y <= s.y || y > s.y + 3, `tree ${x},${y}`);
  for (const [x, y] of MERE.cottages) for (let i = 0; i < 3; i++) assert.notEqual(MAPS.mere.grid[y - 1][x + i], TILE.reeds);
});

test('the bottle is where you can reach it, at the sea\'s edge', () => {
  const { x, y } = VIGNETTES.beach.find((v) => v.art === 'bottle'), g = MAPS.beach.grid;
  assert.equal(g[y + 1][x], TILE.water); assert.notEqual(g[y - 1][x], TILE.water);
});

test('Rook\'s lantern hangs in his shed and burns from dusk to midnight', () => {
  const shed = VIGNETTES.beach.find((v) => v.art === 'boatshed');
  assert.deepEqual([SHED_LAMP.x, SHED_LAMP.y], [shed.x, shed.y]);
  freshFarm();
  for (const [t, lit] of [[12 * 60, false], [20 * 60, true], [24 * 60 + 10, false]]) { G.S.time = t; assert.equal(shedLit(), lit, `${t}`); }
});

test('426: the mere\'s shore has no point a tile wide, and its reeds have a look for every season', async () => {
  const g = MAPS.mere.grid, water = (x, y) => wetTile(g[y]?.[x]);   // the dock's water too
  g.forEach((row, y) => [...row].forEach((t, x) => { if (t === TILE.water) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => water(x + a, y + b)).length > 1, `${x},${y}`); }));
  const { reedsBrush, REEDS } = await import('../src/render/banks.js'), { PIECES_SHEET } = await import('../src/data/sprites.js'), { SEASONS } = await import('../src/data/seasons.js');
  const looks = SEASONS.flatMap((s) => Array.from({ length: REEDS }, (_, k) => { assert.ok(PIECES_SHEET.names.includes(`reeds${k}${s}`)); return reedsBrush(k, s).px.join(); }));
  assert.equal(new Set(looks).size, looks.length);
  const greens = reedsBrush(0, 'Winter').px.filter((c) => c && parseInt(c.slice(3, 5), 16) > parseInt(c.slice(1, 3), 16) + 12 && parseInt(c.slice(3, 5), 16) > parseInt(c.slice(5), 16) + 12);
  assert.deepEqual(greens, [], 'nothing green stands in the snow');
});
