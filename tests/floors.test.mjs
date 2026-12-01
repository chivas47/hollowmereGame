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
import { bandOf } from '../src/data/hollow.js';

const grid = () => MAPS.mine.grid;
const find = (t) => { const out = []; grid().forEach((row, y) => row.forEach((c, x) => { if (c === t) out.push([x, y]); })); return out; };
const use = (x, y) => runInteractions({ tx: x, ty: y, tile: grid()[y][x], mapId: 'mine', item: 'hoe' });
const go = () => { freshFarm(); G.S.day = 3; G.paused = false; G.dialog = { you: false, p2: false }; G.S.hp = G.S.maxHp = 1e6; };

// v382: offered and drawExits take the zone, the floor's band and the lift; the Hollow's here.
const H = (f) => ({ zone: 'hollow', band: bandOf(+f).id, lift: true });
test('exits: two different types, only those open at that depth, no busy floor on a lift stop', () => {
  for (let i = 0; i < 500; i++) {
    const [a, b] = drawExits(12, rng(i + 1), undefined, H(12));
    assert.notEqual(a, b); assert.ok(offered(12, H(12)).includes(a) && offered(12, H(12)).includes(b));
  }
  assert.deepEqual(offered(2, H(2)), ['plain']);
  assert.ok(!offered(15, H(15)).includes('clear') && offered(16, H(16)).includes('clear'));
  const n = {}; for (let i = 0; i < 4000; i++) for (const k of drawExits(31, rng(i * 7 + 3), undefined, H(31))) n[k] = (n[k] || 0) + 1;
  for (const k of offered(31, H(31))) assert.ok(n[k] > 400, `${k} is offered (${n[k]})`);
  // v379: a band's own type only for its floors
  const own = { 5: 'seam', 25: 'sunken', 45: 'icefield', 65: 'lightless', 85: 'eruption', 105: 'song' };
  for (const [f, k] of Object.entries(own)) {
    assert.ok(offered(+f, H(+f)).includes(k), `${k} on floor ${f}`);
    for (const [g, other] of Object.entries(own)) if (g !== f) assert.ok(!offered(+f, H(+f)).includes(other), `${other} not on floor ${f}`);
  }
  for (const k of Object.values(own)) assert.ok(!offered(130, H(130)).includes(k), `${k} not in the Deep`);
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
  assert.match(floorGoal(), /locked/i);
  use(hx, hy);
  assert.equal(grid()[hy][hx], KEY.hatch, 'locked');
  hitMonster(bearer, 1e6);
  assert.equal(hasKey(), true);
  use(hx, hy);
  assert.equal(grid()[hy][hx], 'L', 'open: a ladder down');
  assert.equal(MINE.exits.length, 2);
  assert.ok(Object.keys(MINE.chests).length, 'and a chest by it');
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
  assert.ok(Object.keys(MINE.chests).length);
});

// ---- roadmap 121b
import { RUNE, MINER, CRACKING } from '../src/data/floors.js';
import { runUpdaters } from '../src/core/registry.js';
import { placePlayer, playerTile } from '../src/systems/world.js';
import { distances } from '../src/systems/hollowGen.js';
import { ROCKS } from '../src/data/minerals.js';
const tick = (secs) => { for (let t = 0; t < secs; t += 0.05) runUpdaters(0.05); };

test('a caving floor: the ladder in sight and reachable without mining; the roof falls from the landing on; caught, you are hurt and pushed ahead', () => {
  go(); enterMine(18, 'hollow', 'collapse');
  assert.equal(MINE.type, 'collapse');
  assert.ok(MINE.exits.length >= 1, 'the ladder is in sight');
  const e = MINE.exits[0], rocksBlock = new Set(Object.keys(ROCKS));
  assert.ok(distances(grid(), 2, 1, rocksBlock)[e.y][e.x] >= 0, 'a clear way there with no rock to break');
  assert.match(floorGoal(), /Cave-in in \d+ s/);
  G.S.hp = G.S.maxHp = 100; G.hurtT = 0; G.block = 0;
  placePlayer('mine', 2, 2, 'down');
  tick(FLOORS.collapse.start + 2);
  assert.ok(find('X').some(([x, y]) => x <= 4 && y <= 4), 'the landing has fallen');
  assert.ok(find(CRACKING).length > 0, 'the ground ahead cracks first');
  assert.ok(G.S.hp < 100, 'caught: hurt');
  const p = playerTile();
  assert.notEqual(grid()[p.ty][p.tx], 'X', 'and pushed clear');
  tick(60);
  for (const x of MINE.exits) assert.equal(grid()[x.y][x.x], 'L', 'the ladder end holds');
});

// Fix (caving pockets): before, any tile as far from the landing as the safe end held, so a dead end out there was
// walled in by rubble once its way back fell (216 of 380 caving floors here), trapping a farmer who ran into it.
test('a caving floor leaves no pocket: once it has fallen, every standing tile still leads to a ladder', () => {
  let checked = 0;
  for (let floor = 15; floor < 45; floor++) for (const day of [3, 11]) {
    go(); G.S.day = day; enterMine(floor, 'hollow', 'collapse');
    if (MINE.type !== 'collapse' || !MINE.exits.length) continue;   // a landmark or a lair floor
    const from = distances(grid(), 2, 1);   // what could be walked to before the fall
    slimes.length = 0;   // the farmer waits on the landing, unbothered, and is scrambled along by the fall
    for (let t = 0; t < FLOORS.collapse.start + 90; t++) { G.S.hp = G.S.maxHp; tick(1); }   // caught again and again, never fainting
    if (G.S.map !== 'mine') continue;
    checked++;
    const reach = MINE.exits.map((e) => distances(grid(), e.x, e.y));
    const pockets = [...find('f'), ...find(CRACKING)].filter(([x, y]) => from[y][x] >= 0 && reach.every((d) => d[y][x] < 0));
    assert.deepEqual(pockets, [], `floor ${floor}, day ${day}: no standing tile walled off from the ladders`);
  }
  assert.ok(checked > 30, `enough caving floors checked (${checked})`);
});

test('a rune floor: step on every rune while the first is lit; one fading starts it over; all lit opens the way down', () => {
  go(); enterMine(14, 'hollow', 'runes');
  const runes = find(RUNE.off);
  assert.equal(runes.length, FLOORS.runes.count);
  assert.equal(MINE.exits.length, 0);
  slimes.length = 0;   // a creature's knock moving you off a rune and back on would light it again (the test flaked)
  placePlayer('mine', ...runes[0], 'down'); tick(0.1);
  assert.equal(grid()[runes[0][1]][runes[0][0]], RUNE.on, 'lit');
  tick(FLOORS.runes.lasts + 1);
  assert.equal(grid()[runes[0][1]][runes[0][0]], RUNE.off, 'and it fades');
  placePlayer('mine', 2, 2, 'down'); tick(0.1);   // step off: a rune lights as you step onto it
  for (const [x, y] of runes) { placePlayer('mine', x, y, 'down'); tick(0.1); }
  assert.ok(MINE.exits.length >= 1, 'all lit: the way down');
  assert.ok(Object.keys(MINE.chests).length, 'and a chest');
});

test('a lost miner: their voice says which way; found, they show the way down and give you something', () => {
  go(); enterMine(9, 'hollow', 'miner');
  const [[mx, my]] = find(MINER);
  assert.equal(MINE.exits.length, 0, 'no ladder to find');
  placePlayer('mine', 2, 2, 'down');
  assert.match(floorGoal(), /calls to the (north|south|east|west)/);
  const bag = JSON.stringify(G.S.bag) + JSON.stringify(G.S.kit) + Object.keys(G.S.gear.items).length;
  use(mx, my);
  assert.equal(MINE.exits.length, 1, 'the way down, beside them (floor 10 is the Root Camp: one ladder)');
  assert.notEqual(JSON.stringify(G.S.bag) + JSON.stringify(G.S.kit) + Object.keys(G.S.gear.items).length, bag, 'a gift');
  use(mx, my);
  assert.equal(find('L').length, 1, 'no more ladders the second time');
});

// ---- roadmap 121c: one floor type per band
import { POOL, TABLET } from '../src/data/floors.js';
import { CRACK, CRYPT, CRYSTAL, ICE, LAVA } from '../src/data/hollow.js';
import { emit, on } from '../src/core/events.js';
import { lightBrazier } from '../src/systems/mine.js';
import { strike } from '../src/systems/crystals.js';

test('a sealed seam (the Rootways): two ladders and a chest walled in by cracked rock', () => {
  go(); enterMine(4, 'hollow', 'seam');
  assert.equal(find('L').length, 2);
  const blocked = distances(grid(), 2, 1);   // cracked walls block
  for (const e of MINE.exits) assert.ok(blocked[e.y][e.x] < 0, 'sealed in');
  assert.ok(find(CRACK).length >= 4 && Object.keys(MINE.cracks).length >= 4);
  const open = distances(grid(), 2, 1, null), withCracks = new Set();
  const g = grid().map((row) => row.map((t) => (t === CRACK ? 'f' : t)));
  for (const e of MINE.exits) assert.ok(distances(g, 2, 1)[e.y][e.x] >= 0, 'dig through and they are reachable');
  assert.ok(Object.keys(MINE.chests).length, 'a chest in there too');
});

test('a sunken ladder (the Galleries): a catch from the bubbling pool fishes up the ladders and a chest', () => {
  go(); enterMine(24, 'hollow', 'sunken');
  const [[px, py]] = find(POOL);
  assert.equal(MINE.exits.length, 0);
  emit('fish:landed', { fish: 'blindfin', n: 1, tx: px + 1, ty: py, map: 'mine' });
  assert.equal(MINE.exits.length, 0, 'a catch anywhere else does nothing');
  emit('fish:landed', { fish: 'blindfin', n: 1, tx: px, ty: py, map: 'mine' });
  assert.ok(MINE.exits.length >= 1, 'the ladder comes up');
  assert.notEqual(grid()[py][px], POOL, 'the bubbling stops');
});

test('an ice field (the Frost Halls): most of the floor is ice, a chest far out on it, the ladder under a rock', () => {
  go(); enterMine(44, 'hollow', 'icefield');
  const open = grid().flat().filter((t) => t !== 'X'), ice = open.filter((t) => t === ICE.tile).length;
  assert.ok(ice > 0.4 * open.length, `iced over (${ice} of ${open.length})`);
  assert.ok(Object.keys(MINE.chests).length, 'a chest');
  assert.ok(MINE.ladder, 'the ladder is under a rock as ever');
});

test('a lightless floor (the Crypts): no ladder rock; light the braziers and the way shows', () => {
  go(); enterMine(64, 'hollow', 'lightless');
  assert.equal(MINE.exits.length, 0); assert.equal(MINE.ladder, null); assert.ok(MINE.dark);
  G.S.bag.coal = 20;
  const braziers = find(CRYPT.brazier), need = Math.min(FLOORS.lightless.need, braziers.length);
  for (const [x, y] of braziers.slice(0, need - 1)) lightBrazier(x, y);
  tick(0.1); assert.equal(MINE.exits.length, 0, 'not yet');
  lightBrazier(...braziers[need - 1]); tick(0.1);
  assert.ok(MINE.exits.length >= 1, 'the way down shows');
});

test('an eruption (the Rifts): lava floods from the landing on; caught, you are burned and pushed ahead', () => {
  go(); enterMine(84, 'hollow', 'eruption');
  G.S.hp = G.S.maxHp = 100; G.hurtT = 0; G.block = 0;
  placePlayer('mine', 2, 2, 'down');
  tick(FLOORS.eruption.start + 2);
  assert.ok(find(LAVA.tile).some(([x, y]) => x <= 4 && y <= 4), 'the landing is lava');
  assert.ok(G.S.hp < 100);
  const p = playerTile(); assert.notEqual(grid()[p.ty][p.tx], LAVA.tile);
});

test('a great song (the Crystal Hollows): the tablet tells the order; a sour note starts over; the right order opens the way', () => {
  go(); enterMine(104, 'hollow', 'song');
  assert.equal(find(TABLET).length, 1);
  for (const t of CRYSTAL.song) assert.equal(find(t).length, 1);
  assert.equal(MINE.exits.length, 0);
  // learn the order from what the tablet says
  let said = ''; on('toast', (m) => { if (/Carved/.test(m)) said = m; });
  use(...find(TABLET)[0]);
  const names = ['small', 'middle', 'large'], order = said.match(/small|middle|large/g).map((w) => names.indexOf(w));
  assert.equal(order.length, 3);
  const wrong = order[1];
  strike(CRYSTAL.song[wrong]); assert.equal(MINE.exits.length, 0, 'a sour note');
  for (const i of order) strike(CRYSTAL.song[i]);
  assert.ok(MINE.exits.length >= 1, 'the way opens');
});
