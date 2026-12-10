// Roadmap 123b: the Ember Vent's Bellows (vents on a beat), the Bellows Rest camp and its pool, and the Vent's own
// floor types: the slag lake (a chest out in the lava) and the roaring floor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runInteractions, runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { LAVA, WATER, ICE } from '../src/data/hollow.js';
import { ROCKS } from '../src/data/minerals.js';
import { VENT_BANDS, VENT_GRATE } from '../src/data/climbs.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { zoneOf } from '../src/data/zones.js';
import { MINE, enterMine, restAtFire } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import { placePlayer } from '../src/systems/world.js';
import { lines, phaseOf } from '../src/systems/vents.js';
import { quench } from '../src/systems/quench.js';
import '../src/systems/floors.js';
import '../src/systems/buildings.js';
import { freshFarm, landed } from './setup.mjs';

const go = (day = 3) => { freshFarm(); G.hurtT = 0; G.S.day = day; G.S.cutscenes.vent = 1; G.S.hp = G.S.maxHp = 1000; G.paused = false; G.cut = null; G.dialog = { you: false, p2: false }; };
const tick = (secs) => { for (let t = 0; t < secs; t += 0.05) runUpdaters(0.05); };
const BELLOWS = VENT_BANDS.find((b) => b.id === 'bellows');

test('every Bellows floor: halls without ice, lines of vents across narrow parts, nothing cut off', () => {
  for (let day = 1; day <= 20; day++) for (const f of [6, 7, 8, 9]) {
    go(day); enterMine(f, 'vent', 'plain');
    assert.equal(MINE.band, 'bellows');
    const g = MAPS.mine.grid, d = distances(g, 2, 1);
    assert.ok(!g.flat().includes(ICE.tile), 'no ice');
    const L = lines();
    assert.ok(L.length >= 1 && L.length <= BELLOWS.vents.lines[1], `floor ${f} day ${day}: ${L.length} lines`);
    for (const l of L) {
      assert.ok(l.cells.length >= 2 && l.cells.length <= 5);
      for (const [x, y] of l.cells) { assert.equal(g[y][x], VENT_GRATE); assert.ok(d[y][x] >= 0, 'a line you can reach'); }
      assert.ok(l.period >= BELLOWS.vents.period[0] && l.period <= BELLOWS.vents.period[1]);
    }
    g.forEach((row, y) => row.forEach((t, x) => assert.ok(!isOpen(t) || d[y][x] >= 0, `floor ${f} day ${day}: (${x}, ${y}) cut off`)));
  }
});

test('a vent line rests, glows, then blasts; the blast hurts whoever stands in it, the rest does not', () => {
  go(); enterMine(7, 'vent', 'plain'); slimes.length = 0;
  const l = lines()[0], [x, y] = l.cells[0];
  placePlayer('mine', x, y, 'down');
  const seen = new Set();
  for (let i = 0; i < 200; i++) { seen.add(phaseOf(l)); tick(0.05); }
  assert.deepEqual([...seen].sort(), ['blast', 'rest', 'warn'], 'its beat');
  // wait for a rest, step off, then come back for a blast
  let guard = 0; while (phaseOf(l) !== 'rest' && guard++ < 200) tick(0.05);
  const hp = G.S.hp; tick(0.1); assert.equal(G.S.hp, hp, 'resting: safe');
  guard = 0; while (phaseOf(l) !== 'blast' && guard++ < 200) tick(0.05);
  G.hurtT = 0; placePlayer('mine', x, y, 'down'); tick(0.1);   // back onto the grate (the last blast threw you off it)
  assert.equal(G.S.hp, hp - Math.round(G.S.maxHp * BELLOWS.vents.hurt), 'blasting: burned');
});

test('the Bellows Rest on floor 5: safe, half your health back, and its pool refills the can', () => {
  go(); G.S.hp = 100; enterMine(5, 'vent');
  assert.equal(MINE.special, 'landmark'); assert.equal(MAPS.mine.name, 'The Bellows Rest, floor 5');
  assert.equal(slimes.length, 0); assert.equal(MINE.vents, null, 'no vents in the camp');
  assert.ok(restAtFire()); assert.equal(G.S.hp, 600);
  G.S.water = 3;
  let pool; MAPS.mine.grid.forEach((row, y) => row.forEach((t, x) => { if (!pool && t === WATER) pool = [x, y]; }));
  assert.ok(runInteractions({ tx: pool[0], ty: pool[1], tile: WATER, mapId: 'mine', item: 'can' }));
  assert.equal(G.S.water, G.S.maxw, 'the can is full');
});

test('a slag lake: a chest out in the lava, reached only by cooling a way; the ladder rock as ever', () => {
  let played = 0;
  for (let day = 1; day <= 12; day++) {
    go(day); G.S.water = 100; G.S.energy = 270; enterMine(3, 'vent', 'quench');
    assert.equal(MINE.type, 'quench'); assert.ok(MINE.ladder, 'the ladder under a rock: never stuck without water');
    const [c] = Object.values(MINE.chests); assert.ok(c, 'a chest');
    const g = MAPS.mine.grid;
    const around = [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((a) => g[c.y + b]?.[c.x + a])).filter((t, i) => i !== 4);
    if (!around.every((t) => t === LAVA.tile)) continue;   // a floor with no lake deep enough puts it on the shore
    const d = distances(g, 2, 1);
    assert.ok(!(d[c.y][c.x] >= 0), 'out of reach at first');
    let [x, y] = [c.x, c.y];
    for (let guard = 0; guard < 60 && !(distances(g, 2, 1)[y]?.[x] >= 0 && g[y][x] !== LAVA.tile && (x !== c.x || y !== c.y)); guard++) {
      if (x !== 2) x += Math.sign(2 - x); else y += Math.sign(1 - y);
      if (g[y][x] === LAVA.tile) landed(quench(x, y));
    }
    assert.ok(distances(g, 2, 1)[c.y][c.x] >= 0, `day ${day}: cooled out to the chest`);
    played++;
  }
  assert.ok(played >= 6, `${played} lakes`);
});

test('a roaring floor: ladders across the halls with a chest, more vents on a quicker beat', () => {
  for (let day = 1; day <= 8; day++) {
    go(day); enterMine(8, 'vent', 'bellows');
    assert.equal(MINE.type, 'bellows'); assert.equal(MINE.ladder, null);
    assert.ok(MINE.exits.length >= 1 && Object.keys(MINE.chests).length >= 1);
    assert.deepEqual(MINE.vents.period, FLOORS.bellows.vents.period);
    assert.ok(lines().length >= BELLOWS.vents.lines[0], `day ${day}: ${lines().length} lines`);
    for (const l of lines()) assert.ok(l.period <= FLOORS.bellows.vents.period[1]);
  }
});

test('slag lakes only in the Slag Galleries, roaring floors only in the Bellows', () => {
  const where = (f) => ({ zone: 'vent', band: zoneOf('vent').bands.of(f).id });
  assert.ok(offered(3, where(3)).includes('quench') && !offered(3, where(3)).includes('bellows'));
  assert.ok(offered(7, where(7)).includes('bellows') && !offered(7, where(7)).includes('quench'));
});

import { merge } from '../src/core/state.js';
test('each climb keeps its own camp day; an older save starts both fresh', () => {
  assert.deepEqual(merge({}).climbs, { vent: { rested: 0 }, peak: { rested: 0 } });
  assert.deepEqual(merge({ climbs: { vent: { rested: 4 }, peak: { rested: 'x' } } }).climbs, { vent: { rested: 4 }, peak: { rested: 0 } });
  go(); G.S.hp = 100; enterMine(5, 'vent'); restAtFire();
  assert.equal(G.S.climbs.vent.rested, G.S.day); assert.equal(G.S.climbs.peak.rested, 0); assert.equal(G.S.sunken.rested, 0);
});

test('a vent line never takes the rock the ladder hides under', () => {
  for (let day = 1; day <= 30; day++) for (const f of [6, 8]) {
    go(day); enterMine(f, 'vent', 'plain');
    if (!MINE.ladder) continue;
    assert.ok(MINE.rocks[MINE.ladder], `floor ${f} day ${day}: the ladder's rock still stands`);
    for (const l of lines()) assert.ok(!l.cells.some(([x, y]) => `${x},${y}` === MINE.ladder));
  }
});
