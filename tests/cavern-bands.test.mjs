// Roadmap 122a: the Sunken Cavern by depth (data/sunken.js, docs/sketches/122-cavern-by-depth.md): bands of 10, the
// Drifts' dunes, sinking sand and sinkholes, the Cavern's floor types.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { CAVERN } from '../src/data/cavern.js';
import { CAVERN_BANDS, SAND, SINKING, SINKHOLE, SINK } from '../src/data/sunken.js';
import { surfaceOf } from '../src/data/surfaces.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { zoneOf } from '../src/data/zones.js';
import { runUpdaters, runInteractions } from '../src/core/registry.js';
import { MINE, enterMine, breakRock } from '../src/systems/mine.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import { placePlayer } from '../src/systems/world.js';
import { slimes } from '../src/systems/monsters.js';
import { sinking } from '../src/systems/sinkholes.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = () => { freshFarm(); G.S.day = 3; G.paused = false; G.S.cutscenes.cavern = 1; G.S.hp = G.S.maxHp = 1000; };
const tick = (secs) => { for (let t = 0; t < secs; t += 0.05) runUpdaters(0.05); };
const find = (t) => { const out = []; MAPS.mine.grid.forEach((row, y) => row.forEach((c, x) => { if (c === t) out.push([x, y]); })); return out; };

test('the Cavern is bands of 10 from floor 1, the last going on for ever', () => {
  CAVERN_BANDS.forEach((b, i) => {
    assert.equal(b.from, i * 10 + 1, b.id);
    assert.equal(b.to, i === CAVERN_BANDS.length - 1 ? Infinity : b.from + 9, b.id);
  });
  assert.equal(zoneOf('cavern').bands.of(7).id, 'drifts');
  assert.equal(zoneOf('cavern').bands.of(57).id, 'abyss');
});

test('every Drifts floor is a 30 x 20 dune field with sinking sand, and nothing on it is cut off', () => {
  go();
  for (let day = 1; day <= 25; day++) for (let f = 1; f <= 10; f++) {
    G.S.day = day; enterMine(f, 'cavern');
    const g = MAPS.mine.grid, d = distances(g, 2, 1);
    assert.equal(MINE.band, 'drifts');
    assert.equal(g[0].length, 30); assert.equal(g.length, 20);
    assert.ok(find(SAND).length >= 20, `sand on floor ${f}, day ${day}`);
    g.forEach((row, y) => row.forEach((t, x) => assert.ok(!isOpen(t) || d[y][x] >= 0, `floor ${f} day ${day}: (${x}, ${y}) cut off`)));
    if (f === 10) assert.ok([[0, 1], [1, 0], [-1, 0], [0, -1]].some(([a, b]) => d[14 + b]?.[21 + a] >= 0), `day ${day}: the Vent's door is reached`);
  }
  assert.equal(MAPS.mine.name, 'The Drifts, floor 10');
});

test('below the Drifts, bands not built yet keep the Cavern\'s old one-room floor', () => {
  go(); enterMine(14, 'cavern');
  assert.equal(MINE.band, 'streets');
  assert.equal(MAPS.mine.grid[0].length, 24);
  assert.equal(MAPS.mine.name, 'The Sunken Cavern, floor 14');
});

test('only the Drifts\' own creatures live in the Drifts', () => {
  const own = CAVERN_BANDS[0].kinds;
  go();
  for (let day = 1; day <= 6; day++) { G.S.day = day; enterMine(6, 'cavern'); for (const m of slimes) assert.ok(own.includes(m.kind), m.kind); }
});

test('sinking sand slows you to 0.6 of walking pace; a rock on sand leaves sand when it breaks', () => {
  assert.ok(surfaceOf(SAND) && surfaceOf(SAND).max === 0.6 && surfaceOf(SINKING) === surfaceOf(SAND));
  go();
  let done = false;
  for (let day = 1; day <= 10 && !done; day++) {
    G.S.day = day; enterMine(4, 'cavern');
    const on = Object.entries(MINE.rocks).find(([k, r]) => r.under === SAND && k !== MINE.ladder);
    if (!on) continue;
    const [x, y] = on[0].split(',').map(Number);
    for (let i = 0; i < 20 && MINE.rocks[on[0]]; i++) breakRock(x, y, true);
    assert.equal(MAPS.mine.grid[y][x], SAND);
    done = true;
  }
  assert.ok(done, 'a rock on sand was found');
});

test('stand still on sinking sand and it gives way, then swallows you a few floors down', () => {
  go(); enterMine(3, 'cavern');
  const [x, y] = find(SAND)[0];
  placePlayer('mine', x, y, 'down');
  tick(SINK.still + 0.1);
  assert.equal(MAPS.mine.grid[y][x], SINKING, 'it starts to give');
  assert.equal(sinking().length, 1);
  const hp = G.S.hp;
  tick(SINK.warn + 0.1);
  assert.ok(MINE.floor >= 3 + SINK.drop[0] && MINE.floor <= 3 + SINK.drop[1], `fell to floor ${MINE.floor}`);
  assert.equal(G.S.hp, hp - Math.round(G.S.maxHp * SINK.hurt));
});

test('step off in time and the sinkhole stays: Use drops you through it on purpose', () => {
  go(); enterMine(5, 'cavern');
  const [x, y] = find(SAND)[0];
  placePlayer('mine', x, y, 'down');
  tick(SINK.still + 0.1);
  placePlayer('mine', 2, 1, 'down');   // back to the landing (firm ground)
  tick(SINK.warn + 0.1);
  assert.equal(MINE.floor, 5);
  assert.equal(MAPS.mine.grid[y][x], SINKHOLE);
  assert.ok(runInteractions({ tx: x, ty: y, tile: SINKHOLE, mapId: 'mine', item: 'hoe' }));
  assert.ok(MINE.floor >= 5 + SINK.drop[0] && MINE.floor <= 5 + SINK.drop[1]);
});

test('walking over sand, never stopping on one tile, is safe', () => {
  go(); enterMine(3, 'cavern');
  const sand = find(SAND).slice(0, 12);
  for (const [x, y] of sand) { placePlayer('mine', x, y, 'down'); tick(SINK.still * 0.6); }
  assert.equal(sinking().length, 0);
  assert.equal(MINE.floor, 3);
});

test('the Cavern offers its own floor types from floor 2, never the Hollow\'s band or puzzle types', () => {
  const where = (f) => ({ zone: 'cavern', band: zoneOf('cavern').bands.of(f).id, lift: false });
  assert.deepEqual(offered(1, where(1)), ['plain']);
  for (const f of [2, 5, 15, 33]) {
    const got = offered(f, where(f));
    for (const k of ['plain', 'clear', 'key', 'ambush', 'miner']) assert.ok(got.includes(k), `${k} on cavern floor ${f}`);
    for (const k of got) assert.ok(FLOORS[k].from.cavern != null, k);
  }
  assert.ok(offered(5, where(5)).includes('clear'), 'no lift, so no safe fifth floors');
});

test('the Cavern\'s ladder rock opens marked ladders (or, as ever, sometimes a shaft)', () => {
  go();
  let ladders = 0, shafts = 0;
  for (let day = 1; day <= 30; day++) {
    G.S.day = day; enterMine(4, 'cavern', 'plain');
    const key = MINE.ladder, [x, y] = key.split(',').map(Number);
    for (let i = 0; i < 20 && MINE.rocks[key]; i++) breakRock(x, y, true);
    if (MAPS.mine.grid[y][x] === '!') { shafts++; continue; }
    ladders++;
    assert.equal(MINE.exits.length, 2, `day ${day}: two marked ladders`);
    for (const e of MINE.exits) assert.ok(FLOORS[e.type].from.cavern != null, e.type);
  }
  assert.ok(ladders > 10 && shafts > 0 && CAVERN.shaft > 0, `${ladders} ladders, ${shafts} shafts`);
});
