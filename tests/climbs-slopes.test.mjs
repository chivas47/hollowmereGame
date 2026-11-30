// Roadmap 123c: the Smoke Peak's Ash Slopes: terraces and ledges (a drop back a floor), gusts that push everyone, the
// gale floor, and the Lookout camp on floor 5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { ROCKS } from '../src/data/minerals.js';
import { PEAK_BANDS, LEDGE } from '../src/data/climbs.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { zoneOf } from '../src/data/zones.js';
import { MINE, enterMine, restAtFire } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import { placePlayer } from '../src/systems/world.js';
import { gustNow } from '../src/systems/gusts.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = (day = 3) => { freshFarm(); G.hurtT = 0; G.S.day = day; G.S.cutscenes.peak = 1; G.S.nuts.peak = true; G.S.hp = G.S.maxHp = 1000; G.paused = false; G.cut = null; G.dialog = { you: false, p2: false }; };
const tick = (secs) => { for (let t = 0; t < secs; t += 0.05) runUpdaters(0.05); };
const ASH = PEAK_BANDS.find((b) => b.id === 'ash');

test('every Ash Slopes floor: terraces above ledges, ramps through them clear of rocks, nothing cut off', () => {
  for (let day = 1; day <= 25; day++) for (const f of [1, 2, 3, 4]) {
    go(day); enterMine(f, 'peak', 'plain');
    assert.equal(MINE.band, 'ash'); assert.ok(MINE.gust);
    const g = MAPS.mine.grid, d = distances(g, 2, 1), rows = g.map((row) => row.filter((t) => t === LEDGE).length);
    assert.ok(rows.filter((n) => n > 10).length >= 2, `floor ${f} day ${day}: ledges`);
    g.forEach((row, y) => row.forEach((t, x) => {
      assert.ok(!isOpen(t) || d[y][x] >= 0, `floor ${f} day ${day}: (${x}, ${y}) cut off`);
      if (rows[y] > 10 && t !== LEDGE && t !== 'X') assert.ok(!ROCKS[t], `floor ${f} day ${day}: a rock in the ramp at (${x}, ${y})`);
    }));
  }
});

test('step onto a ledge and you drop back a floor, hurt; off floor 1, out of the Peak', () => {
  go(); enterMine(3, 'peak', 'plain'); slimes.length = 0;
  let edge; MAPS.mine.grid.forEach((row, y) => row.forEach((t, x) => { if (!edge && t === LEDGE) edge = [x, y]; }));
  placePlayer('mine', edge[0], edge[1], 'down'); tick(0.1);
  assert.equal(MINE.floor, 2, 'back a floor');
  assert.equal(G.S.hp, 1000 - Math.round(1000 * ASH.ledge.hurt));
  enterMine(1, 'peak', 'plain'); slimes.length = 0;
  MAPS.mine.grid.forEach((row, y) => row.forEach((t, x) => { if (t === LEDGE) edge = [x, y]; }));
  placePlayer('mine', edge[0], edge[1], 'down'); tick(0.1);
  assert.equal(G.S.map, 'island', 'out at the mountain\'s foot');
});

test('a gust warns with streaming ash, then pushes you and the creatures its way', () => {
  go(); enterMine(2, 'peak', 'plain');
  MINE.gust = { ...MINE.gust, every: [0.5, 0.5], dirs: { down: 0, left: 0, right: 1 } };
  slimes.length = 0;
  placePlayer('mine', 2, 2, 'down');
  let guard = 0; while (gustNow().phase !== 'warn' && guard++ < 100) tick(0.05);
  assert.equal(gustNow().phase, 'warn'); assert.equal(gustNow().dir, 'right');
  const x0 = G.S.x;
  guard = 0; while (gustNow().phase !== 'blow' && guard++ < 100) tick(0.05);
  tick(0.5);
  assert.ok(G.S.x > x0 + 5, `pushed east (${(G.S.x - x0).toFixed(1)} px)`);
});

test('a gale: ladders far across with a chest, the wind off the ladders, harder and more often', () => {
  for (let day = 1; day <= 6; day++) {
    go(day); enterMine(3, 'peak', 'gale');
    assert.equal(MINE.type, 'gale'); assert.equal(MINE.ladder, null);
    assert.ok(MINE.exits.length >= 1 && Object.keys(MINE.chests).length >= 1);
    assert.deepEqual(MINE.gust.every, FLOORS.gale.gust.every);
    const e = MINE.exits[0], dx = 2 - e.x, dy = 1 - e.y;
    const want = Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? 'up' : 'down') : (dx < 0 ? 'left' : 'right');
    assert.equal(MINE.gust.from, want, 'it blows from the ladders toward the landing');
  }
});

test('the Lookout on floor 5: open to the sky, safe, half your health back once a day', () => {
  go(); G.S.hp = 100; enterMine(5, 'peak');
  assert.equal(MINE.special, 'landmark'); assert.equal(MAPS.mine.name, 'The Lookout, floor 5');
  assert.equal(slimes.length, 0); assert.equal(MINE.gust, null, 'out of the wind');
  assert.ok(restAtFire()); assert.equal(G.S.hp, 600); assert.equal(G.S.climbs.peak.rested, G.S.day);
});

test('gales only on the Ash Slopes', () => {
  const where = (f) => ({ zone: 'peak', band: zoneOf('peak').bands.of(f).id });
  assert.ok(offered(3, where(3)).includes('gale') && !offered(7, where(7)).includes('gale'));
});
