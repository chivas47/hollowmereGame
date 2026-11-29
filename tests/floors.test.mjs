// Roadmap 121a: floors that ask different things. Every way down opens as two marked ladders, each leading to a type
// of floor (data/floors.js); key floors lock the way down behind a hatch whose key a creature carries; ambush floors
// offer a cursed chest that calls two waves; busy floors leave a chest. The floor's goal on the HUD.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { FLOORS, KEY, CURSED, drawExits, offered } from '../src/data/floors.js';
import { rng } from '../src/render/pixel.js';
import { runInteractions } from '../src/core/registry.js';
import { MINE, enterMine, breakRock } from '../src/systems/mine.js';
import { slimes, hitMonster } from '../src/systems/monsters.js';
import '../src/systems/treasure.js';
import { floorGoal, hasKey } from '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const grid = () => MAPS.mine.grid;
const find = (t) => { const out = []; grid().forEach((row, y) => row.forEach((c, x) => { if (c === t) out.push([x, y]); })); return out; };
const use = (x, y) => runInteractions({ tx: x, ty: y, tile: grid()[y][x], mapId: 'mine', item: 'hoe' });
const go = () => { freshFarm(); G.S.day = 3; G.paused = false; G.dialog = { you: false, p2: false }; G.S.hp = G.S.maxHp = 1e6; };

test('exits: two different types, only those open at that depth, no busy floor on a lift stop', () => {
  for (let i = 0; i < 500; i++) {
    const [a, b] = drawExits(12, rng(i + 1));
    assert.notEqual(a, b); assert.ok(offered(12).includes(a) && offered(12).includes(b));
  }
  assert.deepEqual(offered(2), ['plain']);
  assert.ok(!offered(15).includes('clear') && offered(16).includes('clear'));
  const n = {}; for (let i = 0; i < 4000; i++) for (const k of drawExits(31, rng(i * 7 + 3))) n[k] = (n[k] || 0) + 1;
  for (const k of Object.keys(FLOORS)) assert.ok(n[k] > 500, `${k} is offered (${n[k]})`);
});

test('the ladder rock opens two marked ladders; the one you take decides the next floor', () => {
  go(); enterMine(12);
  assert.equal(MINE.type, 'plain', 'the lift gives a plain floor (or a busy one)');
  for (let d = 4; MINE.busy; d++) { G.S.day = d; enterMine(12); }
  const [x, y] = MINE.ladder.split(',').map(Number);
  MINE.rocks[MINE.ladder].hp = 1; breakRock(x, y);
  assert.equal(find('L').length, 2, 'two ladders');
  assert.equal(MINE.exits.length, 2);
  const [a, b] = MINE.exits;
  assert.notEqual(a.type, b.type);
  use(b.x, b.y);
  assert.equal(MINE.floor, 13); assert.equal(MINE.type, b.type === 'clear' ? 'clear' : b.type);
});

test('the ladder before a landmark or a lair is one, unmarked', () => {
  go(); enterMine(9);
  for (let d = 4; MINE.busy; d++) { G.S.day = d; enterMine(9); }
  const [x, y] = MINE.ladder.split(',').map(Number);
  MINE.rocks[MINE.ladder].hp = 1; breakRock(x, y);
  assert.equal(find('L').length, 1);
  assert.equal(MINE.exits[0].special, 'landmark');
});

test('a key floor: the hatch is locked until the key bearer falls; then a ladder and a chest', () => {
  go(); enterMine(14, 'hollow', 'key');
  assert.equal(MINE.type, 'key');
  assert.equal(find('L').length, 0, 'no ladder to find');
  const [[hx, hy]] = find(KEY.hatch);
  const bearer = slimes.find((m) => m.key);
  assert.ok(bearer, 'one creature carries the key');
  assert.match(floorGoal(), /locked/);
  use(hx, hy);
  assert.equal(grid()[hy][hx], KEY.hatch, 'locked');
  hitMonster(bearer, 1e6);
  assert.equal(hasKey(), true);
  use(hx, hy);
  assert.equal(grid()[hy][hx], 'L', 'open: a ladder down');
  assert.equal(MINE.exits.length, 2);
  assert.ok(MINE.chest || find('$').length, 'and a chest by it');
});

test('an ambush floor: quiet, the ladder in sight; the cursed chest calls two waves, then pays', () => {
  go(); enterMine(14, 'hollow', 'ambush');
  assert.equal(MINE.type, 'ambush');
  assert.equal(slimes.length, 0, 'quiet');
  assert.ok(find('L').length >= 1 && MINE.exits.length >= 1, 'the ladder in sight');
  const [[cx, cy]] = find(CURSED);
  use(cx, cy);
  const first = slimes.filter((m) => m.ambush);
  assert.ok(first.length >= 3, `a wave (${first.length})`);
  assert.match(floorGoal(), /Wave 1 of 2/);
  for (const m of first) hitMonster(m, 1e6);
  const second = slimes.filter((m) => m.ambush);
  assert.ok(second.length >= 3, 'a second wave');
  const bag = JSON.stringify(G.S.bag) + JSON.stringify(G.S.kit);
  for (const m of second) hitMonster(m, 1e6);
  assert.equal(grid()[cy][cx] === '$' || grid()[cy][cx] === 'f', true, 'the curse lifts');
  assert.notEqual(JSON.stringify(G.S.bag) + JSON.stringify(G.S.kit), bag, 'and pays out');
});

test('a busy floor leaves a chest by its ladder', () => {
  go(); enterMine(16, 'hollow', 'clear');
  assert.equal(MINE.type, 'clear'); assert.ok(MINE.busy);
  assert.match(floorGoal(), /left/);
  for (const m of [...slimes]) { Object.assign(m, { hidden: false, shell: false, bs: undefined, ph: undefined }); hitMonster(m, 1e6); }
  for (const m of [...slimes]) { Object.assign(m, { hidden: false, shell: false, bs: undefined, ph: undefined }); hitMonster(m, 1e6); }   // split pieces
  assert.equal(slimes.length, 0);
  assert.equal(MINE.exits.length, 2);
  assert.ok(MINE.chest || find('$').length);
});
