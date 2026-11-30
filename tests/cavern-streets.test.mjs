// Roadmap 122f: the Buried Streets (Sunken Cavern 11-20): lanes and blocks, sealed tombs and their levers, the tomb
// floor, the Tomb King on floor 20, and the start at floor 21 it earns.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runInteractions } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { TOMB, CAVERN_BANDS } from '../src/data/sunken.js';
import { FLOORS, offered } from '../src/data/floors.js';
import { zoneOf, startsIn } from '../src/data/zones.js';
import { MONSTERS } from '../src/data/monsters.js';
import { merge } from '../src/core/state.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { slimes } from '../src/systems/monsters.js';
import { distances, isOpen } from '../src/systems/hollowGen.js';
import { openChest } from '../src/systems/treasure.js';
import { pullLever } from '../src/systems/tombs.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const go = (day = 3) => { freshFarm(); G.S.day = day; G.S.cutscenes.cavern = 1; G.S.hp = G.S.maxHp = 1000; G.paused = false; G.dialog = { you: false, p2: false }; };
const near = (d, x, y) => [[0, 1], [1, 0], [-1, 0], [0, -1]].some(([a, b]) => d[y + b]?.[x + a] >= 0);
const STREETS = CAVERN_BANDS.find((b) => b.id === 'streets');

test('every Streets floor is lanes and blocks; outside the tombs nothing is cut off; each tomb\'s slab and lever are reached', () => {
  let tombs = 0;
  for (let day = 1; day <= 25; day++) for (const f of [11, 14, 17, 19]) {
    go(day); enterMine(f, 'cavern', 'plain');
    assert.equal(MINE.band, 'streets');
    const g = MAPS.mine.grid, d = distances(g, 2, 1), T = MINE.features.tombs;
    assert.equal(g[0].length, 30); assert.equal(g.length, 20);
    const inTomb = (x, y) => T.some((t) => t.cells.some(([a, b]) => a === x && b === y));
    g.forEach((row, y) => row.forEach((t, x) => assert.ok(!isOpen(t) || d[y][x] >= 0 || inTomb(x, y), `floor ${f} day ${day}: (${x}, ${y}) cut off`)));
    for (const t of T) {
      tombs++;
      if (!t.lever) continue;
      assert.ok(near(d, t.seal.x, t.seal.y), 'the slab faces a lane');
      assert.ok(near(d, t.lever.x, t.lever.y), 'the lever is reached');
      assert.ok(Math.abs(t.lever.x - t.seal.x) + Math.abs(t.lever.y - t.seal.y) >= STREETS.tombs.far, 'the lever is far from its tomb');
    }
  }
  assert.ok(tombs / 100 >= STREETS.tombs.count[0] * 0.8, `about ${STREETS.tombs.count.join(' to ')} tombs a floor (${(tombs / 100).toFixed(1)})`);
});

test('pulling a lever rolls its tomb\'s slab aside: a chest and an umbrite seam inside, the ladder never there', () => {
  for (let day = 1; day <= 8; day++) {
    go(day); enterMine(13, 'cavern', 'plain');
    const t = MINE.features.tombs.find((x) => x.lever);
    if (!t) continue;
    const g = MAPS.mine.grid;
    assert.equal(g[t.seal.y][t.seal.x], TOMB.seal);
    assert.equal(g[t.chest.y][t.chest.x], '$', 'its chest');
    assert.ok(!t.cells.some(([x, y]) => `${x},${y}` === MINE.ladder), 'no ladder sealed in a tomb');
    assert.ok(t.cells.some(([x, y]) => g[y][x] === '*'), 'an umbrite seam');
    assert.ok(runInteractions({ tx: t.lever.x, ty: t.lever.y, tile: TOMB.lever, mapId: 'mine', item: 'hoe' }));
    assert.equal(g[t.seal.y][t.seal.x], TOMB.open); assert.equal(g[t.lever.y][t.lever.x], TOMB.pulled);
    const d = distances(g, 2, 1);
    assert.ok(near(d, t.chest.x, t.chest.y) || d[t.chest.y][t.chest.x] >= 0, 'the chest can be reached now');
    assert.ok(openChest(t.chest.x, t.chest.y));
    assert.equal(pullLever(t.lever.x, t.lever.y), null, 'a lever pulls once');
  }
});

test('a tomb floor seals its ladders in a tomb: no ladder rock, and the right lever opens the way', () => {
  let played = 0;
  for (let day = 1; day <= 12; day++) {
    go(day); enterMine(15, 'cavern', 'tomb');
    if (MINE.type !== 'tomb') continue;
    assert.equal(MINE.ladder, null);
    const g = MAPS.mine.grid, ladders = MINE.exits.map((e) => [e.x, e.y]);
    assert.ok(ladders.length >= 1, `day ${day}: ladders`);
    let d = distances(g, 2, 1);
    for (const [x, y] of ladders) assert.ok(!(d[y][x] >= 0), 'sealed in, out of reach');
    for (const t of MINE.features.tombs) if (t.lever) pullLever(t.lever.x, t.lever.y);
    d = distances(g, 2, 1);
    assert.ok(ladders.every(([x, y]) => d[y][x] >= 0), `day ${day}: open, the ladders are reached`);
    played++;
  }
  assert.ok(played >= 10);
});

test('the Tomb King waits on floor 20; beaten once, its hoard, and floor 21 becomes a start', () => {
  go(); G.S.cavernOpen = true;
  assert.deepEqual(startsIn('cavern', G.S), [1]);
  enterMine(20, 'cavern');
  assert.equal(MINE.special, 'guardian');
  const king = slimes.find((m) => m.boss);
  assert.equal(king?.kind, 'tombking');
  assert.ok(MONSTERS.tombking.hp > MONSTERS.prismgolem.hp, 'tougher than the Hollow\'s last guardian');
  const bars = G.S.bag.umbritebar || 0;
  slimes.length = 0;
  emit('monster:slain', { kind: 'tombking', x: king.x, y: king.y, map: 'mine' });
  assert.ok(MINE.exits.length >= 1, 'a way down');
  assert.deepEqual(G.S.sunken.beaten, ['streets']);
  assert.equal(G.S.bag.umbritebar, bars + STREETS.guardian.hoard.umbritebar, 'its hoard');
  assert.deepEqual(startsIn('cavern', G.S), [1, 21]);
  assert.deepEqual(G.S.hollow.beaten, [], 'the Hollow\'s guardians are its own');
  enterMine(20, 'cavern');
  assert.equal(MINE.special, null, 'from then on a plain floor of the band');
  assert.deepEqual(merge({ sunken: { rested: 3 } }).sunken, { rested: 3, beaten: [] }, 'an older save: nothing beaten yet');
});

test('the Cavern offers tomb floors only in the Streets', () => {
  const where = (f) => ({ zone: 'cavern', band: zoneOf('cavern').bands.of(f).id, lift: false });
  assert.ok(offered(14, where(14)).includes('tomb'));
  assert.ok(!offered(5, where(5)).includes('tomb') && !offered(25, where(25)).includes('tomb'));
  assert.equal(FLOORS.tomb.band, 'streets');
});
