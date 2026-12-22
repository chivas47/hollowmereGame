// Roadmap 122h: the Drowned Necropolis (Sunken Cavern 31-40): tomb islands and causeways, the rising water, the
// flooding floor, the Drowned Regent on floor 40, and the start at floor 41 it earns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { WATER } from '../src/data/hollow.js';
import { CAVERN_BANDS, FLOOD } from '../src/data/sunken.js';
import { surfaceOf } from '../src/data/surfaces.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { zoneOf, startsIn } from '../src/data/zones.js';
import { MONSTERS } from '../src/data/monsters.js';
import { MINE, enterMine, breakRock } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import { placePlayer } from '../src/systems/world.js';
import { floodLevel, stepsFromWater } from '../src/systems/floods.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = (day = 3) => { freshFarm(); G.hurtT = 0; G.S.day = day; G.S.cutscenes.cavern = 1; G.S.hp = G.S.maxHp = 1000; G.paused = false; G.cut = null; G.dialog = { you: false, p2: false }; };
const tick = (secs) => { for (let t = 0; t < secs; t += 0.05) runUpdaters(0.05); };
const NEC = CAVERN_BANDS.find((b) => b.id === 'necropolis');
const count = (t) => MAPS.mine.grid.flat().filter((c) => c === t).length;

test('every Necropolis floor is islands in black water joined by causeways, nothing cut off, its creatures only', () => {
  for (let day = 1; day <= 25; day++) for (const f of [31, 34, 37, 39]) {
    go(day); enterMine(f, 'cavern', 'plain');
    assert.equal(MINE.band, 'necropolis'); assert.ok(MINE.flood);
    const g = MAPS.mine.grid, d = distances(g, 2, 1);
    assert.equal(g[0].length, NEC.size.w); assert.ok(count(WATER) > 100, 'mostly water');
    g.forEach((row, y) => row.forEach((t, x) => assert.ok(!isOpen(t) || d[y][x] >= 0, `floor ${f} day ${day}: (${x}, ${y}) cut off`)));
    for (const m of slimes) assert.ok(NEC.kinds.includes(m.kind), m.kind);
  }
});

test('the water rises a step at a time from the shore, never onto the landing, and slows you', () => {
  go(); enterMine(33, 'cavern', 'plain'); slimes.length = 0;   // no creature to wear you down while the water rises
  placePlayer('mine', 2, 1, 'down');
  assert.equal(count(FLOOD), 0, 'dry on arrival');
  tick(NEC.flood.start - 0.5); assert.equal(floodLevel(), -1, 'not yet');
  tick(1); const first = count(FLOOD); assert.ok(first > 0, 'the shore floods first');
  tick(NEC.flood.every); assert.ok(count(FLOOD) > first, 'then a step further');
  tick(NEC.flood.every * (NEC.flood.most + 2)); assert.equal(floodLevel(), NEC.flood.most, `up to ${NEC.flood.most} steps`);
  for (let y = 1; y <= 4; y++) for (let x = 1; x <= 4; x++) assert.notEqual(MAPS.mine.grid[y][x], FLOOD, 'the landing stays dry');
  const reach = stepsFromWater(MAPS.mine.grid.map((r) => r.map((t) => (t === FLOOD ? 'f' : t))));
  MAPS.mine.grid.forEach((row, y) => row.forEach((t, x) => { if (t === FLOOD) assert.ok(reach[y][x] <= NEC.flood.most); }));
  assert.ok(surfaceOf(FLOOD).max < 1, 'floodwater slows');
  assert.equal(G.S.hp, 1000, 'the band\'s water is not cold');
});

test('a rock the water reaches stands in floodwater, and leaves floodwater when it breaks', () => {
  go(); enterMine(35, 'cavern', 'plain'); slimes.length = 0; placePlayer('mine', 2, 1, 'down');
  tick(NEC.flood.start + NEC.flood.every * NEC.flood.most + 1);
  const wet = Object.entries(MINE.rocks).find(([k, r]) => r.under === FLOOD && k !== MINE.ladder);
  assert.ok(wet, 'a rock in the water');
  const [x, y] = wet[0].split(',').map(Number);
  for (let i = 0; i < 20 && MINE.rocks[wet[0]]; i++) breakRock(x, y, true);
  assert.ok(MAPS.mine.grid[y][x] === FLOOD || MAPS.mine.grid[y][x] === 'L' || MAPS.mine.grid[y][x] === '!');
});

test('a flooding floor: ladders on the highest ground with a chest, the water fast and cold', () => {
  for (let day = 1; day <= 6; day++) {
    go(day); enterMine(36, 'cavern', 'flood');
    assert.equal(MINE.type, 'flood'); assert.equal(MINE.ladder, null);
    assert.ok(MINE.exits.length >= 1 && Object.keys(MINE.chests).length >= 1);
    assert.deepEqual(MINE.flood.every, FLOORS.flood.flood.every);
    const reach = stepsFromWater(MAPS.mine.grid), e = MINE.exits[0], best = Math.max(...reach.flat());
    const around = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([a, b]) => reach[e.y + b]?.[e.x + a] ?? -1);
    assert.ok(Math.max(...around) >= best - 2, `day ${day}: on the high ground`);
  }
  go(); enterMine(36, 'cavern', 'flood'); slimes.length = 0; placePlayer('mine', 2, 1, 'down');
  tick(FLOORS.flood.flood.start + 0.5);
  let wet; MAPS.mine.grid.forEach((row, y) => row.forEach((t, x) => { if (!wet && t === FLOOD) wet = [x, y]; }));
  placePlayer('mine', wet[0], wet[1], 'down');
  const hp = G.S.hp; tick(2.1);
  assert.ok(G.S.hp < hp, 'wading in the cold water hurts');
});

test('the Drowned Regent waits on floor 40; beaten once, floor 41 becomes a start', () => {
  go(); G.S.cavernOpen = true; G.S.sunken.beaten = ['streets'];
  enterMine(40, 'cavern');
  assert.equal(MINE.special, 'guardian'); assert.equal(MINE.flood, null, 'the throne room does not flood');
  const regent = slimes.find((m) => m.boss);
  assert.equal(regent?.kind, 'drownedregent');
  assert.ok(MONSTERS.drownedregent.hp > MONSTERS.tombking.hp, 'tougher than the Tomb King');
  slimes.length = 0;
  emit('monster:slain', { kind: 'drownedregent', x: regent.x, y: regent.y, map: 'mine' });
  assert.ok(MINE.exits.length >= 1);
  assert.deepEqual(G.S.sunken.beaten, ['streets', 'necropolis']);
  assert.deepEqual(startsIn('cavern', G.S), [1, 21, 41]);
});

test('flooding floors only in the Necropolis', () => {
  const where = (f) => ({ zone: 'cavern', band: zoneOf('cavern').bands.of(f).id, lift: false });
  assert.ok(offered(35, where(35)).includes('flood'));
  assert.ok(!offered(25, where(25)).includes('flood') && !offered(45, where(45)).includes('flood'));
});
