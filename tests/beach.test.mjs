// Roadmap 210: Saltreach Beach as a bay. What you had on the old beach keeps its ground, the whole shore can be walked,
// every sight and prop can be looked at, the boat answers from the pier and shows whether she is mended, and nothing
// moored or standing on the island hides its puzzles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on, emit } from '../src/core/events.js';
import { runInteractions } from '../src/core/registry.js';
import { T } from '../src/core/constants.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { BAY, MOORED, PIER, BOAT_TILE, BONFIRE, LIGHTHOUSE } from '../src/data/beach.js';
import { PROPS } from '../src/data/scenery.js';
import { VIGNETTES, VIGNETTE, feetOf } from '../src/data/vignettes.js';
import { FLOAT } from '../src/data/traditions.js';
import { PENDANT } from '../src/data/romance.js';
import { CHIMES, LANTERN } from '../src/data/nuts.js';
import { CURIOS } from '../src/render/curios.js';
import { boatBrush, SHIP } from '../src/render/boat.js';
import { words } from '../src/systems/vignettes.js';
import { propWords } from '../src/systems/sights.js';
import { fireLit } from '../src/systems/shore.js';
import '../src/systems/island.js';
import '../src/systems/marriage.js';
import { freshFarm } from './setup.mjs';

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
const fresh = (fields) => { const S = freshFarm(fields); emit('game:loaded'); return S; };
const around = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
function reachable() {
  const grid = MAPS.beach.grid, seen = new Set(['11,1']), queue = [[11, 1]];
  while (queue.length) for (const [a, b] of around(queue.pop())) if (grid[b]?.[a] && !SOLID.has(grid[b][a]) && !seen.has(`${a},${b}`)) { seen.add(`${a},${b}`); queue.push([a, b]); }
  return seen;
}

test('the old strand is still dry ground, down to the row the lanterns are set from', () => {
  fresh();
  const grid = MAPS.beach.grid;
  assert.equal(grid.length, BAY.h); assert.equal(grid[0].length, BAY.w);
  for (let y = 1; y < 10; y++) for (let x = 1; x < 23; x++) assert.notEqual(grid[y][x], 'O', `${x},${y}`);
  for (const [id, [x, y]] of Object.entries(FLOAT.spots)) assert.ok(!SOLID.has(grid[y][x]), `${id} can stand at ${x},${y}`);
  assert.equal(grid[7][2], 'z', "the old note's digging spot");
  assert.ok(SOLID.has(grid[8][2]), 'and the rock it speaks of');
});

test('every sight and prop on the beach can be walked up to, and says something in every season and hour', () => {
  fresh();
  const reach = reachable(), near = (at) => around(at).some(([a, b]) => reach.has(`${a},${b}`));
  for (const v of VIGNETTES.beach) {
    for (const [x, y] of feetOf(v)) assert.equal(MAPS.beach.grid[y][x], VIGNETTE, `${v.art} ${x},${y}`);
    assert.ok(feetOf(v).some(near), `${v.art} within reach`);
    assert.ok(CURIOS[v.art], `${v.art} is drawn`);
    for (const s of SEASONS) for (const time of [360, 720, 1190, 1300, 1550]) assert.ok(words(v, s, { day: 57, time }).length > 10 && !/undefined/.test(words(v, s, { day: 57, time })), v.art);
  }
  for (const [kind, x, y] of PROPS.beach) if (kind !== 'tree') { assert.ok(near([x, y]), `${kind} ${x},${y}`); for (const s of SEASONS) assert.ok(propWords('beach', x, y, s), `${kind} ${x},${y} ${s}`); }
  for (const p of ['6,10', '8,15', '37,15', '24,10']) assert.ok(reach.has(p), `${p}: the pier, its end, the light's path, through the wreck`);
});

test('the boat answers from the pier on any of her tiles, and so does the old boatman on a wet day', () => {
  fresh({ weather: 'rain' });
  const { x, y } = MOORED.beach, grid = MAPS.beach.grid, opened = [];
  assert.equal(grid[y][x + 3], PIER, 'she lies alongside');
  for (const ev of ['ui:boat', 'ui:boatman']) on(ev, () => opened.push(ev));
  G.S.map = 'beach'; G.S.boatFixed = true; G.S.time = 600;
  for (const ty of [y - 1, y]) for (let i = 0; i < 3; i++) { assert.equal(grid[ty][x + i], BOAT_TILE); runInteractions({ tx: x + i, ty, tile: grid[ty][x + i], mapId: 'beach' }); }
  assert.deepEqual(opened, Array(6).fill('ui:boat'));
  const at = PENDANT.seller;
  assert.ok(reachable().has(`${at.x},${at.y}`), 'the boatman sits on the pier');
  runInteractions({ tx: at.x, ty: at.y, tile: grid[at.y][at.x], mapId: 'beach' });
  assert.equal(opened.at(-1), 'ui:boatman');
});

test('the boat looks mended only once she is, and shows nothing under her waterline', () => {
  const [tired, tidy] = [boatBrush(false), boatBrush(true)];
  assert.ok(tired.px.some((c, i) => c !== tidy.px[i]));
  for (const b of [tired, tidy, boatBrush(true, true)]) assert.ok(b.px.slice(SHIP.waterline * SHIP.w).every((c) => !c));
});

test("at the island's jetty she hides none of the puzzles", () => {
  const { x, y } = MOORED.island, left = x * T - 12, top = (y + 1) * T - 4 - SHIP.waterline;
  for (const [a, b] of [...CHIMES, [LANTERN.x, LANTERN.y]]) assert.ok(a * T + T <= left || a * T >= left + SHIP.w || b * T + T <= top, `${a},${b}`);
});

test('the driftwood fire burns on dry evenings until midnight, and its words agree', () => {
  const S = fresh({ weather: 'sun' }), fire = VIGNETTES.beach.find((v) => v.art === 'bonfire');
  assert.deepEqual([BONFIRE.x, BONFIRE.y], [fire.x, fire.y]);
  const light = VIGNETTES.beach.find((v) => v.art === 'lighthouse');
  assert.deepEqual([LIGHTHOUSE.x, LIGHTHOUSE.y], [light.x, light.y]);
  assert.ok(!fireLit(12 * 60)); assert.ok(fireLit(21 * 60)); assert.ok(!fireLit(25 * 60));
  assert.equal(words(fire, 'Spring', { time: 21 * 60 }), fire.night);
  S.weather = 'rain';
  assert.ok(!fireLit(21 * 60));
  assert.equal(words(fire, 'Spring', { time: 21 * 60 }), fire.out);
});
