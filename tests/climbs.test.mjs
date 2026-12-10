// Roadmap 123a: the Ember Vent and the Smoke Peak by band (data/climbs.js): each climb its own six creatures, floor
// types, the Slag Galleries' lava lakes and islands, and quenching lava with the watering can.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runInteractions } from '../src/core/registry.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { tileKind } from '../src/data/mineTiles.js';
import { LAVA } from '../src/data/hollow.js';
import { ROCKS } from '../src/data/minerals.js';
import { VENT_BANDS, PEAK_BANDS, COOLED, QUENCH } from '../src/data/climbs.js';
import { PEAK } from '../src/data/nuts.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { kindsFor } from '../src/data/monsters.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import { placePlayer } from '../src/systems/world.js';
import { quench } from '../src/systems/quench.js';
import { openExits } from '../src/systems/floorKit.js';
import '../src/systems/floors.js';
import '../src/systems/nuts.js';
import { freshFarm, landed } from './setup.mjs';

const go = (day = 3) => { freshFarm(); G.S.day = day; G.S.cutscenes.vent = G.S.cutscenes.peak = G.S.cutscenes.hollow = 1; G.paused = false; G.cut = null; G.dialog = { you: false, p2: false }; };

test('each climb has its own six creatures, three to a band, and floor types', () => {
  const v = new Set(VENT_BANDS.flatMap((b) => b.kinds)), p = new Set(PEAK_BANDS.flatMap((b) => b.kinds));
  assert.equal(v.size, 6); assert.equal(p.size, 6);
  assert.deepEqual([...v].sort(), kindsFor('vent', 3).sort()); assert.deepEqual([...p].sort(), kindsFor('peak', 3).sort());
  for (const [zone, bands] of [['vent', VENT_BANDS], ['peak', PEAK_BANDS]]) for (let day = 1; day <= 4; day++) for (const f of [2, 7]) {
    go(day); enterMine(f, zone, 'plain');
    const own = bands.find((b) => f >= b.from && f <= b.to).kinds;
    for (const m of slimes) assert.ok(own.includes(m.kind), `${zone} ${f}: ${m.kind}`);
  }
  for (const z of ['vent', 'peak']) for (const k of ['plain', 'clear', 'key', 'ambush', 'miner']) assert.ok(offered(4, { zone: z }).includes(k), `${k} in the ${z}`);
  go(); enterMine(10, 'vent'); assert.ok(MAPS.mine.grid.flat().includes('='), 'the forge is still on top');
});

test('every Slag Galleries floor: lava lakes, a walk round on dry ground, islands of ore the ladder never hides on', () => {
  let isles = 0;
  for (let day = 1; day <= 25; day++) for (const f of [1, 2, 3, 4]) {
    go(day); enterMine(f, 'vent', 'plain');
    assert.equal(MINE.band, 'slag');
    const g = MAPS.mine.grid, d = distances(g, 2, 1);
    assert.equal(g[0].length, 30); assert.ok(g.flat().filter((t) => t === LAVA.tile).length > 40, 'lakes of lava');
    const cut = []; g.forEach((row, y) => row.forEach((t, x) => { if (isOpen(t) && d[y][x] < 0) cut.push(`${x},${y}`); }));
    if (cut.length) isles++;
    assert.ok(!cut.includes(MINE.ladder), 'the ladder never on an island');
    const ladder = MINE.ladder?.split(',').map(Number);
    if (ladder) assert.ok(d[ladder[1]][ladder[0]] >= 0, `floor ${f} day ${day}: the ladder can be walked to`);
  }
  assert.ok(isles > 20, `islands out in the lava (${isles} of 100 floors)`);
});

test('the watering can cools lava to slag you walk on, a charge and a watering\'s energy a tile', () => {
  go(); enterMine(2, 'vent', 'plain');
  const g = MAPS.mine.grid; let at;
  g.forEach((row, y) => row.forEach((t, x) => { if (!at && t === LAVA.tile && g[y][x - 1] === 'f') at = [x, y]; }));
  placePlayer('mine', at[0] - 1, at[1], 'right');
  const water = G.S.water, energy = G.S.energy;
  assert.ok(runInteractions({ tx: at[0], ty: at[1], tile: LAVA.tile, mapId: 'mine', item: 'can' }));
  assert.equal(g[at[1]][at[0]], LAVA.tile, 'still lava until the water reaches it (v425)');
  landed();
  assert.equal(g[at[1]][at[0]], COOLED);
  assert.equal(G.S.water, water - QUENCH.water); assert.equal(G.S.energy, energy - QUENCH.energy);
  assert.equal(tileKind(COOLED), 'floor', 'cooled slag is ground you walk on'); assert.ok(!SOLID.has(COOLED));
  G.S.water = 0;
  let next; g.forEach((row, y) => row.forEach((t, x) => { if (!next && t === LAVA.tile) next = [x, y]; }));
  assert.equal(quench(next[0], next[1]), false, 'an empty can cools nothing'); assert.equal(g[next[1]][next[0]], LAVA.tile);
});

test('quenching only in the Slag Galleries: the Hollow\'s Magma Rifts keep their lava', () => {
  go(); G.S.water = 40; enterMine(85, 'hollow', 'plain');
  const g = MAPS.mine.grid; let at; g.forEach((row, y) => row.forEach((t, x) => { if (!at && t === LAVA.tile) at = [x, y]; }));
  assert.equal(quench(at[0], at[1]), false); assert.equal(g[at[1]][at[0]], LAVA.tile);
});

test('a bridge quenched out to an island reaches its ore', () => {
  for (let day = 1; day <= 25; day++) {
    go(day); G.S.water = 100; G.S.energy = 270; enterMine(3, 'vent', 'plain');
    const g = MAPS.mine.grid, d = distances(g, 2, 1);
    const isle = []; g.forEach((row, y) => row.forEach((t, x) => { if (isOpen(t) && d[y][x] < 0) isle.push([x, y]); }));
    if (!isle.length) continue;
    // cool the lava along a straight line from the island toward the landing until it meets reachable ground
    let [x, y] = isle[0];
    for (let guard = 0; guard < 60 && !(d[y]?.[x] >= 0); guard++) { if (x !== 2) x += Math.sign(2 - x); else y += Math.sign(1 - y); if (g[y][x] === LAVA.tile) landed(quench(x, y)); }
    const after = distances(g, 2, 1);
    assert.ok(after[isle[0][1]][isle[0][0]] >= 0, `day ${day}: the island is reached`);
    assert.ok(isle.some(([a, b]) => ROCKS[g[b][a]] && ROCKS[g[b][a]].item !== 'stone'), 'ore out there');
    return;
  }
  assert.fail('no island in 25 days');
});

test('the Smoke Peak still gives its tide nuts on even floors, whatever way down a floor has', () => {
  go(); G.S.nuts.peak = true;
  const before = G.S.nuts.peakNuts.length;
  enterMine(PEAK.nutFloors[0], 'peak', 'key');   // a locked floor: its way down is a hatch, not the ladder rock
  const spot = [5, 5]; MAPS.mine.grid[5][5] = 'f';
  openExits(spot[0], spot[1]);
  assert.equal(G.S.nuts.peakNuts.length, before + 1, 'the nut for floor 2');
  openExits(6, 6);
  assert.equal(G.S.nuts.peakNuts.length, before + 1, 'once');
});
