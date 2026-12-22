// Roadmap 205: looking round the town. Every prop says something, every sight can be walked up to, the day's find is
// taken once, Pip's papers go in order, and all of it survives a save.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runInteractions } from '../src/core/registry.js';
import { merge, newState } from '../src/core/state.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { PROPS, PROP_TILES, PROP_WORDS, PROP_NOTES } from '../src/data/scenery.js';
import { SIGHTS, TRAIL, TREASURE, FINDS } from '../src/data/sights.js';
import { VIGNETTES, VIGNETTE, VIGNETTE_PATH, feetOf } from '../src/data/vignettes.js';
import { ITEMS } from '../src/data/items.js';
import { CURIOS } from '../src/render/curios.js';
import { words } from '../src/systems/vignettes.js';
import { propWords, findToday, takeFind } from '../src/systems/sights.js';
import { freshFarm } from './setup.mjs';

const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'], TOWN = VIGNETTES.town;
const fresh = (fields) => { const S = freshFarm(fields); emit('game:loaded'); return S; };
const read = (art) => { const [tx, ty] = feetOf(TOWN.find((v) => v.art === art))[0]; look(tx, ty); };
function look(tx, ty) { G.S.map = 'town'; runInteractions({ tx, ty, tile: MAPS.town.grid[ty][tx], mapId: 'town' }); }

test('every prop in the village and the town says something in every season, and each note sits on a prop', () => {
  fresh();
  for (const kind of Object.keys(PROP_TILES)) if (kind !== 'tree') assert.ok(PROP_WORDS[kind]?.any.length, kind);
  for (const map of ['village', 'town']) for (const [kind, x, y] of PROPS[map]) if (kind !== 'tree') for (const s of SEASONS) assert.ok(propWords(map, x, y, s), `${map} ${kind} ${x},${y} ${s}`);
  for (const [map, notes] of Object.entries(PROP_NOTES)) for (const k of Object.keys(notes)) assert.ok(PROPS[map].some(([, x, y]) => `${x},${y}` === k), `${map} ${k}`);
  assert.equal(propWords('town', 0, 8), null, 'a street says nothing');
});

test('every town sight is written on the map, has its art, and can be walked up to from the south road', () => {
  fresh();
  const grid = MAPS.town.grid, reach = new Set(['10,22']), queue = [[10, 22]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (grid[b]?.[a] && !SOLID.has(grid[b][a]) && !reach.has(`${a},${b}`)) { reach.add(`${a},${b}`); queue.push([a, b]); }
  }
  const near = ([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some(([a, b]) => reach.has(`${a},${b}`));
  assert.equal(new Set(SIGHTS.ids).size, SIGHTS.ids.length, 'each sight once');
  for (const v of TOWN) {
    for (const [x, y] of feetOf(v)) assert.equal(grid[y][x], v.on === 'P' ? VIGNETTE_PATH : VIGNETTE, `${v.art} ${x},${y}`);
    assert.ok(feetOf(v).some(near), `${v.art} within reach`);
    if (feetOf(v).length > 1 && !v.feet) assert.ok(CURIOS[v.art], `${v.art} is drawn wide`);
    for (const s of SEASONS) for (const time of [360, 720, 1190, 1300, 1550]) assert.ok(!/undefined/.test(words(v, s, { day: 57, time })), v.art);
  }
  for (const [kind, x, y] of PROPS.town) if (kind !== 'tree') assert.ok(near([x, y]), `${kind} ${x},${y} within reach`);
});

test('reading a sight counts once, and all of them earn one prize ticket', () => {
  const S = fresh();
  read('cross'); read('cross');
  assert.deepEqual(S.sights.seen, ['cross']);
  for (const art of SIGHTS.ids) read(art);
  assert.equal(S.sights.seen.length, SIGHTS.ids.length);
  assert.equal(S.bag.prizeticket, 1);
  for (const art of SIGHTS.ids) read(art);
  assert.equal(S.bag.prizeticket, 1, 'once');
});

test("Pip's papers only turn up in order, and the tin is found once", () => {
  const S = fresh(), gem = Object.keys(TREASURE)[0];
  read('sundial'); read('bone');
  assert.equal(S.sights.trail, 0, 'nothing before the first paper');
  for (const { at } of TRAIL) { assert.ok(SIGHTS.ids.includes(at), at); read(at); }
  assert.equal(S.sights.trail, TRAIL.length);
  assert.equal(S.bag[gem], 1);
  for (const { at } of TRAIL) read(at);
  assert.equal(S.bag[gem], 1);
});

test("the day's find is at one prop, the same after a reload, and taken once a day", () => {
  const S = fresh({ day: 9 }), f = findToday();
  assert.deepEqual(findToday(), f);
  assert.ok(PROPS.town.some(([, x, y]) => x === f.x && y === f.y));
  for (const [, what] of FINDS) if (what.item) assert.ok(ITEMS[what.item], what.item);
  look(f.x, f.y);
  assert.equal(S.sights.find, 9);
  assert.equal(takeFind(), null, 'not twice');
  S.day = 10;
  assert.ok(takeFind());
  const places = new Set(Array.from({ length: 28 }, (_, i) => { const d = findToday(i + 1); return `${d.x},${d.y}`; }));
  assert.ok(places.size > 10, `it moves about (${places.size} places in a season)`);
});

test('sights survive a save; an old or odd save starts clean', () => {
  const S = newState();
  S.sights = { seen: ['cross', 'bone'], trail: 2, find: 8 };
  assert.deepEqual(merge(JSON.parse(JSON.stringify(S))).sights, S.sights);
  delete S.sights;
  assert.deepEqual(merge(JSON.parse(JSON.stringify(S))).sights, { seen: [], trail: 0, find: 0 });
  S.sights = { seen: ['cross', 'cross', 'gone'], trail: 99, find: 'x' };
  assert.deepEqual(merge(JSON.parse(JSON.stringify(S))).sights, { seen: ['cross'], trail: TRAIL.length, find: 0 });
});
