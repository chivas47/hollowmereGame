// Roadmap 122g: the Umbrite Veins (Sunken Cavern 21-30): chambers and seams, tremors that drop stones (one where you
// stand, each warned), the quaking floor, and the Veinheart camp on floor 30.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { ROCKS } from '../src/data/minerals.js';
import { CAVERN_BANDS } from '../src/data/sunken.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { zoneOf } from '../src/data/zones.js';
import { MINE, enterMine, restAtFire } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import { placePlayer, playerTile } from '../src/systems/world.js';
import { tremor, stonesFalling } from '../src/systems/tremors.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = (day = 3) => { freshFarm(); G.hurtT = 0; G.S.day = day; G.S.cutscenes.cavern = 1; G.S.hp = G.S.maxHp = 1000; G.paused = false; G.cut = null; G.dialog = { you: false, p2: false }; };
const tick = (secs) => { for (let t = 0; t < secs; t += 0.05) runUpdaters(0.05); };
const VEINS = CAVERN_BANDS.find((b) => b.id === 'veins');
const openTile = () => { const g = MAPS.mine.grid; for (let y = 6; y < g.length; y++) for (let x = 6; x < g[0].length; x++) if (g[y][x] === 'f' && g[y + 1]?.[x] === 'f' && g[y]?.[x + 1] === 'f') return [x, y]; return null; };

test('every Veins floor is chambers and seams, 30 x 20, nothing cut off, the band\'s creatures only', () => {
  for (let day = 1; day <= 25; day++) for (const f of [21, 24, 27, 29]) {
    go(day); enterMine(f, 'cavern', 'plain');
    assert.equal(MINE.band, 'veins'); assert.ok(MINE.tremor, 'tremors here');
    const g = MAPS.mine.grid, d = distances(g, 2, 1);
    assert.equal(g[0].length, 30); assert.equal(g.length, 20);
    g.forEach((row, y) => row.forEach((t, x) => assert.ok(!isOpen(t) || d[y][x] >= 0, `floor ${f} day ${day}: (${x}, ${y}) cut off`)));
    for (const m of slimes) assert.ok(VEINS.kinds.includes(m.kind), m.kind);
  }
});

test('a tremor drops stones near you, one where you stand, each warned before it lands', () => {
  go(); enterMine(23, 'cavern', 'plain'); slimes.length = 0;   // no creature to land a hit first (its second of grace would turn the stone)
  const [x, y] = openTile(); placePlayer('mine', x, y, 'down');
  const picked = tremor();
  assert.ok(picked.some(([a, b]) => a === x && b === y), 'one stone on your tile');
  assert.ok(picked.length >= VEINS.tremor.rocks[0] && picked.every(([a, b]) => Math.abs(a - x) <= VEINS.tremor.near && Math.abs(b - y) <= VEINS.tremor.near));
  assert.ok(stonesFalling().every((f) => f.t === VEINS.tremor.warn), 'a shadow first');
  const hp = G.S.hp;
  tick(VEINS.tremor.warn + 0.1);
  assert.equal(G.S.hp, hp - Math.round(G.S.maxHp * VEINS.tremor.hurt), 'standing still: hit');
  const p = playerTile();
  assert.ok(!(p.tx === x && p.ty === y), 'and thrown clear');
  assert.ok(ROCKS[MAPS.mine.grid[y][x]] && MINE.rocks[`${x},${y}`], 'the stone is a rock now, new ore to mine');
});

test('step out from under the shadow and the stone misses', () => {
  go(); enterMine(26, 'cavern', 'plain'); slimes.length = 0;
  const [x, y] = openTile(); placePlayer('mine', x, y, 'down');
  tremor();
  placePlayer('mine', 2, 1, 'down');   // back to the landing: no stone falls there
  const hp = G.S.hp;
  tick(VEINS.tremor.warn + 0.1);
  assert.equal(G.S.hp, hp);
});

test('tremors keep coming on their own, and never on a camp', () => {
  go(); enterMine(22, 'cavern', 'plain');
  placePlayer('mine', 2, 1, 'down');
  const rocks = Object.keys(MINE.rocks).length;
  tick(VEINS.tremor.every[1] + VEINS.tremor.warn + 0.5);
  assert.ok(Object.keys(MINE.rocks).length > rocks, 'a tremor came and its stones landed');
  enterMine(30, 'cavern');
  assert.equal(MINE.special, 'landmark'); assert.equal(MINE.tremor, null, 'the Veinheart is still');
});

test('a quaking floor: the ladders in sight with a chest, the way clear, tremors much faster', () => {
  for (let day = 1; day <= 8; day++) {
    go(day); enterMine(24, 'cavern', 'quake');
    assert.equal(MINE.type, 'quake'); assert.equal(MINE.ladder, null);
    assert.ok(MINE.exits.length >= 1 && Object.keys(MINE.chests).length >= 1);
    assert.deepEqual(MINE.tremor.every, FLOORS.quake.tremor.every);
    // the way there needs no rock broken (a chest on it is opened; the second ladder on it is a way down itself)
    const g = MAPS.mine.grid, walk = g.map((row) => row.map((t) => (ROCKS[t] ? 'X' : t))), d = distances(walk, 2, 1);
    assert.ok(MINE.exits.some((e) => d[e.y][e.x] >= 0), `day ${day}: the way to a ladder is clear`);
  }
});

test('the Veinheart on floor 30: a safe camp whose fire gives back half your health once a day', () => {
  go(); G.S.hp = 100; enterMine(30, 'cavern');
  assert.equal(MAPS.mine.name, 'The Veinheart, floor 30');
  assert.equal(slimes.length, 0);
  assert.ok(MAPS.mine.grid.flat().includes('*'), 'an umbrite seam');
  assert.ok(MINE.exits.length >= 1, 'ladders on');
  assert.ok(restAtFire()); assert.equal(G.S.hp, 600);
});

test('quaking floors only in the Veins', () => {
  const where = (f) => ({ zone: 'cavern', band: zoneOf('cavern').bands.of(f).id, lift: false });
  assert.ok(offered(25, where(25)).includes('quake'));
  assert.ok(!offered(15, where(15)).includes('quake') && !offered(35, where(35)).includes('quake'));
});
