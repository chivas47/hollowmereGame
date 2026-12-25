// 272: the island as an expansion (data/isle.js, systems/isle.js): everything on it can be reached, its nuts always cover
// its gates, the birds, the log, the tide, the trail and the camp do what their words say, and it is warm in winter.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { emit } from '../src/core/events.js';
import { newState, merge } from '../src/core/state.js';
import { MAPS } from '../src/data/maps.js';
import { TILE, SOLID } from '../src/data/tiles.js';
import { VIGNETTES, VIGNETTE, VIGNETTE_PATH, feetOf } from '../src/data/vignettes.js';
import { SIGNS } from '../src/data/signs.js';
import { ITEMS } from '../src/data/items.js';
import { seasonIn, skyIn } from '../src/data/weather.js';
import { STATUES, SIDES, COURT, CAMP, ISLET, LOG, ROUTES, TRAIL, LOW_TIDE, BRIDGE_AT, PERCH, ROOST, cleanIsle, freshIsle } from '../src/data/isle.js';
import { DECOR, DECOR_WIDE } from '../src/data/isle.js';
import { BEACH_DIGS, NUTS_ONCE, NUT_SOURCES, nutsFound, CHIMES, STONES, ALTAR, LANTERN, BRIDGE, PEAK, DIG_SITE } from '../src/data/nuts.js';

const SRC = new URL('../src/', import.meta.url).pathname;
for (const [, f] of readFileSync(`${SRC}main.js`, 'utf8').matchAll(/^import .*'\.\/(systems\/[^']+)'/gm)) await import(SRC + f);
const { turnBird, rightBirds, openCache, buildCamp, setTide, tideLow, nextPerch, trailDone, routeOf, ISLE_SIGHTS, setShoulder, withYou } = await import('../src/systems/isle.js');
const { fare } = await import('../src/systems/island.js');
const { sleep } = await import('../src/systems/days.js');

const at = (x, y) => Object.assign(G.S, { x: x * T + 8, y: y * T + 10 });
beforeEach(() => { G.S = newState(); G.P2 = null; G.cut = null; Object.assign(G.S, { boatFixed: true, map: 'island', day: 5, time: 9 * 60 }); at(11, 11); emit('game:loaded'); emit('map:changed', 'island'); });

// Every tile a walk reaches from a start.
function reach(map, [sx, sy]) {
  const g = MAPS[map].grid, seen = new Set([`${sx},${sy}`]), q = [[sx, sy]];
  while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + a},${y + b}`; if (g[y + b]?.[x + a] !== undefined && !SOLID.has(g[y + b][x + a]) && !seen.has(k)) { seen.add(k); q.push([x + a, y + b]); } } }
  return seen;
}
const beside = (seen, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has(`${x + a},${y + b}`));
const solve = () => { for (const s of STATUES) while (!G.S.isle.gate && (G.S.isle.sides[s.id] || s.start) !== s.side) turnBird(s); };

test('everything on the island and the dig site can be walked to, the islet only at low tide', () => {
  G.S.time = LOW_TIDE.from; setTide();
  const all = reach('island', [11, 11]), bad = [];
  const see = (what, x, y) => { if (!beside(all, x, y)) bad.push(`${what} ${x},${y}`); };
  for (const [x, y] of BEACH_DIGS) if (!all.has(`${x},${y}`)) bad.push(`dig ${x},${y}`);
  for (const s of STATUES) see(s.id, s.x, s.y);
  for (const v of VIGNETTES.island) see(v.art, v.x, v.y);
  for (const s of SIGNS.island) see('sign', s.x, s.y);
  for (const r of ROUTES) for (const [x, y] of r.perches) if (!all.has(`${x},${y}`)) bad.push(`trail ${r.word} ${x},${y}`);
  for (const [k, p] of Object.entries({ PERCH, ROOST, BRIDGE_AT, camp: { x: CAMP.at[0], y: CAMP.at[1] + CAMP.h - 1 }, gate: { x: COURT.gate[0], y: COURT.gate[1] } })) see(k, p.x, p.y);
  for (const [x, y] of [...CHIMES, ...STONES, ...[ALTAR, LANTERN].map((p) => [p.x, p.y])]) see('puzzle', x, y);
  assert.ok(all.has(`${CAMP.wake.x},${CAMP.wake.y}`), 'you wake on open ground');
  const site = reach('digsite', [1, 10]);
  for (const v of VIGNETTES.digsite) if (!beside(site, v.x, v.y)) bad.push(`${v.art} ${v.x},${v.y}`);
  assert.deepEqual(bad, []);
  assert.ok(!all.has(`${COURT.cache[0]},${COURT.cache[1] + 1}`), 'the court is shut until the birds are right');
  G.S.time = LOW_TIDE.to; setTide();
  assert.ok(!reach('island', [11, 11]).has(`${ISLET.stones[0][0]},${ISLET.stones[0][1]}`), 'and the tide shuts the islet');
});

test('every page and sight stands on the map, and each clue names the side that is right', () => {
  const stands = new Set([VIGNETTE, VIGNETTE_PATH]);
  for (const m of ['island', 'digsite']) for (const v of VIGNETTES[m]) for (const [x, y] of feetOf(v)) assert.ok(stands.has(MAPS[m].grid[y][x]), `${v.art} at ${m} ${x},${y} is on ground something else uses`);
  assert.deepEqual([...VIGNETTES.island, ...VIGNETTES.digsite].filter((v) => v.log).map((v) => v.log).sort(), [...LOG].sort());
  for (const v of [...VIGNETTES.island, ...VIGNETTES.digsite]) assert.equal(v.text.includes('\u2014'), false);
  const text = Object.fromEntries([...VIGNETTES.island, ...VIGNETTES.digsite].filter((v) => v.log).map((v) => [v.log, v.text]));
  assert.match(text.log1, /south/); assert.match(text.log2, /east/); assert.match(text.log3, /sun goes down/); assert.match(text.log4, /north/);
  assert.deepEqual(STATUES.map((s) => s.side), ['south', 'east', 'west', 'north']);
  assert.ok(STATUES.every((s) => s.start !== s.side && SIDES.includes(s.start)));
});

test('the nuts found once pay for the bridge, the peak and the camp without the bridge or the peak', () => {
  const past = ['peakNuts', 'siteDigs', 'log', 'sights'], before = NUT_SOURCES.filter((s) => !past.includes(s.id)).reduce((n, s) => n + s.of, 0);
  assert.ok(before >= BRIDGE.nuts + PEAK.nuts, `${before} before the bridge`);
  assert.ok(NUTS_ONCE >= BRIDGE.nuts + PEAK.nuts + CAMP.nuts, `${NUTS_ONCE} in all`);
  assert.equal(nutsFound(G.S), 0);
});

test('four birds looking the right way open the court, once, and its chest pays once', () => {
  const g = () => MAPS.island.grid[COURT.gate[1]][COURT.gate[0]];
  assert.equal(rightBirds(), 0); assert.equal(g(), TILE.pilotGate);
  solve();
  assert.equal(G.S.isle.gate, true); assert.equal(g(), TILE.pilotGateOpen);
  assert.ok(reach('island', [11, 11]).has(`${COURT.cache[0]},${COURT.cache[1] + 1}`));
  turnBird(STATUES[0]); assert.equal(rightBirds(), 4, 'they stay as they are');
  const n = G.S.nuts.have; openCache(); openCache();
  assert.equal(G.S.nuts.have - n, 5); assert.equal(G.S.bag.ambergem, 2);
  G.S = newState(); emit('game:loaded'); assert.equal(g(), TILE.pilotGate, 'another farm finds it shut');
});

test('five pages give nuts and a free crossing; every sight gives nuts, once', () => {
  const read = (m, v) => emit('sight:read', { v, mapId: m, say() {} });
  assert.equal(fare(), 1000);
  for (let k = 0; k < 2; k++) for (const m of ['island', 'digsite']) for (const v of VIGNETTES[m]) read(m, v);
  assert.equal(fare(), 0); assert.equal(G.S.isle.log.length, LOG.length);
  assert.equal(G.S.isle.sights.length, ISLE_SIGHTS.length);
  assert.equal(G.S.nuts.have, 5);
});

test('the tide keeps its hours, and waits for whoever is out on the stones', () => {
  const stone = () => MAPS.island.grid[ISLET.stones[2][1]][ISLET.stones[2][0]];
  assert.ok(!tideLow(LOW_TIDE.from - 1) && tideLow(LOW_TIDE.from) && !tideLow(LOW_TIDE.to));
  G.S.time = LOW_TIDE.from; setTide(); assert.equal(stone(), TILE.tideStone);
  at(17, 22); G.S.time = LOW_TIDE.to + 60; setTide(); assert.equal(stone(), TILE.tideStone);
  at(28, 22); setTide(); assert.equal(stone(), TILE.tideStoneWet);
});

test("the day's trail ends in a nut and a find, and a new day has another", () => {
  const kinds = TRAIL.finds.map(([k]) => k);
  assert.ok(kinds.every((k) => ITEMS[k]));
  const first = routeOf().word, had = kinds.reduce((n, k) => n + (G.S.bag[k] || 0), 0);
  for (let i = 0; i < 12; i++) nextPerch();
  assert.ok(trailDone()); assert.equal(G.S.nuts.have, TRAIL.nuts);
  assert.equal(kinds.reduce((n, k) => n + (G.S.bag[k] || 0), 0), had + 1);
  assert.equal(nutsFound(G.S), 0, 'not one of the hidden ones');
  G.S.day++; assert.ok(!trailDone()); assert.notEqual(routeOf().word, first);
});

test('the camp costs its nuts; sleep there and you wake there, but not when you pass out', () => {
  assert.equal(buildCamp(), false);
  G.S.nuts.have = CAMP.nuts; assert.equal(buildCamp(), true); assert.equal(G.S.nuts.have, 0);
  sleep(false); assert.equal(G.S.map, 'island'); assert.equal(Math.floor(G.S.x / T), CAMP.wake.x); assert.equal(G.S.day, 6);
  sleep(true); assert.equal(G.S.map, 'house');
  G.S.map = 'farm'; sleep(false); assert.equal(G.S.map, 'house', 'and at home everywhere else');
});

test('Tuppence comes along once every nut is found', () => {
  setShoulder(true); assert.equal(withYou(), false);
  const S = G.S, N = S.nuts;
  N.found = BEACH_DIGS.map((_, i) => i); N.crops = Array.from({ length: 5 }, (_, i) => `c${i}`); N.fish = 3; N.puzzles = ['chimes', 'stones', 'altar', 'lantern']; N.peakNuts = [...PEAK.nutFloors]; N.summit = true; N.siteDigs = DIG_SITE.nutDigs;
  Object.assign(S.isle, { cache: true, gate: true, log: [...LOG], sightsDone: true });
  assert.equal(nutsFound(S), NUTS_ONCE);
  setShoulder(true); assert.equal(withYou(), true);
});

test('it is summer on the island when it snows at home', () => {
  assert.equal(seasonIn('island', 'Winter'), 'Summer'); assert.equal(seasonIn('farm', 'Winter'), 'Winter');
  assert.equal(skyIn('island', 'snow'), 'sun'); assert.equal(skyIn('farm', 'snow'), 'snow');
});

test('an old save starts the island fresh, and a bent one is put right', () => {
  assert.deepEqual(merge({ v: 22, day: 9, gold: 5 }).isle, freshIsle());
  const c = cleanIsle({ log: ['log1', 'log1', 'x'], sides: { pool: 'up', islet: 'east' }, cache: true, trail: { day: 4, at: -2 } });
  assert.deepEqual([c.log, c.sides, c.cache, c.trail], [['log1'], { islet: 'east' }, false, { day: 4, at: 0 }]);
});

test('the jungle is real plants in the thick of it, low ones where somebody can stand behind them', async () => {
  const { growthOf, lone } = await import('../src/render/jungle.js'), { ISLE_FRAMES } = await import('../src/render/isle.js'), { jungleOf } = await import('../src/systems/jungle.js');
  const g = MAPS.island.grid, kinds = new Set(), high = [];
  g.forEach((row, y) => row.forEach((t, x) => {
    if (t !== TILE.tree) return;
    const { name } = growthOf(MAPS.island, x, y); kinds.add(name);
    assert.ok(ISLE_FRAMES[name], `${name} has a picture`);
    if (y && !SOLID.has(g[y - 1][x]) && !lone(MAPS.island, x, y) && ISLE_FRAMES[name].h > 34) high.push(`${name} ${x},${y}`);
  }));
  assert.deepEqual(high, [], 'nobody is lost behind a tall one');
  assert.ok(kinds.size >= 14, `${kinds.size} kinds`);
  for (const m of ['island', 'digsite']) assert.ok(jungleOf(m).rows.size + jungleOf(m).single.length > 0, m);
  assert.equal(jungleOf('farm').rows.size, 0);
});

test('every old stone stands where it was set, is solid, and has a picture', async () => {
  const { DECOR_ART } = await import('../src/render/isle.js');
  assert.deepEqual(Object.keys(DECOR_ART).sort(), Object.keys(DECOR_WIDE).sort());
  for (const [m, list] of Object.entries(DECOR)) for (const [k, x, y] of list) for (let i = 0; i < DECOR_WIDE[k]; i++) assert.equal(MAPS[m].grid[y][x + i], TILE.isleDecor, `${k} at ${m} ${x + i},${y}`);
});

test('the old garden is only drawn: its beds are the open farm plot, and its pictures are on isle.png (273)', async () => {
  const { GARDEN } = await import('../src/data/isle.js'), { ISLE_FRAMES } = await import('../src/render/isle.js');
  const { MAPS } = await import('../src/data/maps.js'), { TILE } = await import('../src/data/tiles.js'), grid = MAPS[GARDEN.map].grid;
  for (const [x0, y0, x1, y1] of GARDEN.beds) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) assert.equal(grid[y][x], TILE.grass, `${x},${y} can be tilled`);
  for (const [x, y] of GARDEN.steps) assert.equal(grid[y][x], TILE.grass, `the stepping stone at ${x},${y} is in no one's way`);
  for (const k of GARDEN.sown) assert.ok(ISLE_FRAMES[`bed_${k}`], `${k} has a picture`);
});
