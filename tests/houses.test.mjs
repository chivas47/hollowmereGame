// Buildings are drawn from art/buildings/ alone (roadmap 271): every one the game can show has its picture, each
// neighbour's house is its own, and nothing drawn on a building is hidden under it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { atSecond, drawn } from './paper.mjs';
import '../src/systems/layouts.js';   // first, as main.js has it: it lays the farm's ground before anything stands on it
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { merge } from '../src/core/state.js';
import { emit } from '../src/core/events.js';
import { collectEntities, runUpdaters } from '../src/core/registry.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { FESTIVALS } from '../src/data/festivals.js';
import { SEASONS, SEASON_LENGTH } from '../src/data/seasons.js';
import { HOMES } from '../src/data/homes.js';
import { NIGHT_LIGHTS } from '../src/data/atmosphere.js';
import { RECKONING } from '../src/data/reckoning.js';
import { BUILDINGS } from '../src/data/buildings.js';
import { faunaNow } from '../src/systems/atmosphere.js';
import { SITES } from '../src/systems/sites.js';
import { buildingBase, buildingKey, coveredTiles, marksOf } from '../src/render/buildings.js';
for (const [, f] of readFileSync('src/main.js', 'utf8').matchAll(/^import '\.(\/systems\/\w+\.js)'/gm)) await import(`../src${f}`);   // whatever draws, in the game's own order

const late = JSON.parse(readFileSync('tests/saves/r22.json', 'utf8'));   // a farm with every building on it; the old wing whole, so the picture house stands
const play = (map, day, old) => {
  freshFarm(); if (old) { G.S = merge(structuredClone(late)); G.S.restore = { ...G.S.restore, done: true, rival: false, rooms: { crafts: true, larder: true, tank: true, boiler: true, vault: true } }; }
  Object.assign(G.S, { day, time: 12 * 60 });
  G.paused = false; G.P2 = null; G.cut = null; emit('game:loaded'); Object.assign(G.S, { map, weather: 'sun' }); emit('world:changed'); runUpdaters(0); faunaNow().birds = [];   // dry, no petal yet and no birds: they go behind a roof, or a wing's width over a wall
};
play('town', 5, true);
const placed = Object.values(MAPS).flatMap((m) => m.objects || []);
const cottages = placed.filter((o) => o.art === 'cottage');

test('every building the game can show has its art, and there is no art without a building', () => {
  const farm = Object.entries(SITES).flatMap(([site, s]) => [s.art, 'scaffold'].map((art) => ({ art, site, w: s.def.footprint.w, h: s.def.footprint.h })));
  const want = [...new Set([...placed.filter((o) => o.art !== 'boat'), ...farm, { art: 'storefront', kind: 'hall', look: 'ashgrove' }].map(buildingKey))].sort();   // the boat is afloat (systems/shore.js)
  assert.deepEqual(readdirSync('art/buildings').map((f) => f.slice(0, -4)).sort(), want);
  assert.deepEqual(Object.keys(BUILDINGS).sort(), want, 'run python3 tools/sprites/build_art.py');
});

test('every home has its owner on the door, a window to light and a chimney, and no two pictures are the same', () => {
  assert.deepEqual(cottages.map((o) => o.kind).sort(), Object.keys(HOMES).filter((id) => HOMES[id].cottage).sort());
  for (const o of cottages) assert.ok(marksOf(o).glass?.length && marksOf(o).smoke, o.kind);
  assert.equal(marksOf({ art: 'house' }).lamps.length, RECKONING.lamps.length, 'a lamp on the farmhouse for each Bram can light');
  assert.equal(new Set(cottages.map((o) => readFileSync(`art/buildings/${buildingKey(o)}.png`, 'base64'))).size, cottages.length);
  for (const o of placed) if (NIGHT_LIGHTS.windows[o.art]) assert.ok(marksOf(o).glass, `${buildingKey(o)} is lit at night`);
});

// 303: a shop drawn from another's picture in new colours has its outline.
test('no shop or public building shares its outline with another building', () => {
  const box = (key) => BUILDINGS[key].slice(2).join(), shops = Object.keys(BUILDINGS).filter((k) => k.startsWith('storefront.') && k !== 'storefront.hall.ashgrove');   // width, height and where it sits
  assert.equal(shops.length, 11);
  for (const key of shops) {
    const twin = Object.keys(BUILDINGS).find((k) => k !== key && k !== `${key}.ashgrove` && box(k) === box(key));
    assert.equal(twin, undefined, `${key} has the shape of ${twin}`);
    assert.ok(marksOf({ art: 'storefront', kind: key.split('.')[1] }).glass.length >= 2, `${key} lights its windows`);
  }
  assert.ok(marksOf({ art: 'storefront', kind: 'smithy' }).smoke, 'the forge smokes (systems/lively.js)');
});

// 347: as tall as the neighbours' homes, but never over the whole of the tile row behind, where a laid floor would vanish.
test('what you build on the farm stands as tall as a home, hides no tile behind it, and is lit at night', () => {
  const least = Math.min(...cottages.map((o) => BUILDINGS[buildingKey(o)][3]));
  for (const [site, { art, def }] of Object.entries(SITES)) {
    const o = { art, site, x: 0, y: 0, w: def.footprint.w, h: def.footprint.h }, b = BUILDINGS[buildingKey(o)];
    assert.ok(coveredTiles(o).every((key) => +key.split(',')[1] >= 0), `${site} covers a tile row behind it`);
    if (['barn', 'coop', 'shed', 'stable', 'mill', 'helperhut', 'clocktower', 'greenhouse'].includes(site)) assert.ok(b[3] >= least, `${site} is ${b[3]} px tall, a home at least ${least}`);
    if (!['pond', 'slimepen', 'statue'].includes(site)) assert.ok(NIGHT_LIGHTS.windows[art] && marksOf(o).glass, `${site} is lit at night`);
  }
});

test('the town hall wears the company\'s front on the rival route, and its own again on another farm', () => {
  const hall = () => MAPS.town.objects.find((o) => o.kind === 'hall');
  play('town', 5, true);
  assert.equal(buildingKey(hall()), 'storefront.hall');
  assert.ok(marksOf(hall()).smoke && marksOf(hall()).eave, 'smoke for the boiler room, a line for the bunting (systems/wing.js)');
  G.S.restore.rival = true; runUpdaters(0);
  assert.equal(buildingKey(hall()), 'storefront.hall.ashgrove');
  assert.equal(marksOf(hall()).glass.length, 2, 'its windows can still be boarded up');
  play('town', 5, true);
  assert.equal(buildingKey(hall()), 'storefront.hall');
});

// 171 sorts buildings with the people, so a low layer on one is painted over by it: use onBuilding (render/buildings.js).
test('nothing is drawn under a building where nobody would see it', () => {
  const hidden = [];
  const days = [['farm', 5], ['farm', 110], ...['village', 'town', 'mere', 'railway', 'mountain', 'wilds'].map((m) => [m, 5]), ...Object.values(FESTIVALS).map((f) => ['village', SEASONS.indexOf(f.season) * SEASON_LENGTH + f.day])];
  for (const [map, day] of days) for (const old of [false, true]) {
    play(map, day, old);
    const { grid, objects } = MAPS[map], under = new Set(objects.filter((o) => buildingBase(o, grid) !== null).flatMap(coveredTiles).filter((k) => { const [x, y] = k.split(',').map(Number); return SOLID.has(grid[y]?.[x]); }));   // where it stands: a bird on the grass behind a roof is rightly hidden
    for (const [x, y, w, h, col] of atSecond(1000, () => drawn(5, 49))) {
      const at = `${Math.floor(x / T)},${Math.floor(y / T)}`;
      if (under.has(at) && at === `${Math.floor((x + w - 1) / T)},${Math.floor((y + h - 1) / T)}`) hidden.push(`${map}, day ${day}: ${col}, ${w} x ${h} at ${x},${y}`);
    }
  }
  assert.deepEqual(hidden.slice(0, 5), []);
});

test('what moves on a building is drawn over it: water, clock, shutters, the mailbox', () => {
  play('village', 5, true); G.S.weather = 'storm';
  const over = (map, pick) => { G.S.map = map; const o = MAPS[map].objects.find(pick), y = buildingBase(o, MAPS[map].grid); return collectEntities().filter((e) => e.y > y && e.y < y + 0.5).length; };
  assert.ok(over('village', (o) => o.art === 'fountain') >= 1, 'the fountain runs');
  const { map } = HOMES.hester; assert.ok(over(map, (o) => o.kind === 'hester') >= 2, 'the clock and the shutters');
  assert.ok(over('farm', (o) => o.art === 'house') >= 1, 'the mailbox');
});
