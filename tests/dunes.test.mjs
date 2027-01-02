// Roadmap 276: the Dunes beyond the coach's end (data/dunes.js, systems/dunes.js): three places that each give a disc,
// the Buried Gate, the Sun Vault's beam and its last hall, the driver's token, and what the sand shows each day and week.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runUpdaters, runInteractions } from '../src/core/registry.js';
import { merge } from '../src/core/state.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { DUNES as D, VAULT as V, DUNE_SIGNS, DISC_KEYS, beam, within, freshDunes } from '../src/data/dunes.js';
import { COACH } from '../src/data/desert.js';
import { slimes } from '../src/systems/monsters.js';
import { rideOut, coachRunning } from '../src/systems/desert.js';
import { fightIn, dig, turnMirror, useSkull, useGate, openVaultChest, openCache, rest, setDunes, newDay, rumour, courtBeam } from '../src/systems/dunes.js';
import '../src/systems/signs.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm, hear, landed } from './setup.mjs';

const sand = MAPS.desert.grid, vault = MAPS.sunvault.grid, DAY = 12 * 60;
const go = (map, x, y, time = DAY) => { G.S.time = time; placePlayer(map, x, y, 'down'); emit('map:changed', map); };
const start = (dunes = {}) => {
  freshFarm(); G.paused = false; G.dialog = { you: false, p2: false }; G.P2 = null; G.hurtT = 0; slimes.length = 0;
  G.S.dunes = { ...freshDunes(), ...dunes }; emit('game:loaded'); go('desert', 2, 8);
};
const tick = (n = 1) => { for (let i = 0; i < n; i++) runUpdaters(0.05); };
const clearWaves = () => { for (let i = 0; i < 9 && fightIn(); i++) { slimes.length = 0; tick(); } };
function reach(grid, from) {
  const d = new Map([[from.join(), 0]]), todo = [from];
  for (const [x, y] of todo) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const t = grid[b]?.[a]; if (t !== undefined && !SOLID.has(t) && !d.has(`${a},${b}`)) { d.set(`${a},${b}`, d.get(`${x},${y}`) + 1); todo.push([a, b]); } }
  return d;
}
const beside = (d, [x, y]) => Math.min(...[[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].map((p) => d.get(p.join()) ?? Infinity));
// Every way the mirrors can stand that lights an eye, as { eye: [turns] }.
function answers(P, grid) {
  const open = (x, y) => !SOLID.has(grid[y]?.[x] ?? TILE.sandstone), out = {}, n = P.mirrors.length;
  for (let b = 0; b < 2 ** n; b++) { const turns = P.mirrors.map((_, i) => (b >> i) & 1), { eye } = beam(P, turns, open); if (eye) (out[eye] ||= []).push(turns); }
  return out;
}

test('every place, nook and sign can be walked to from the coach, and the far ones are a real walk', () => {
  start();
  const d = reach(sand, [2, 8]), targets = [...D.ribs.skull.slice(1, 2), ...D.sisters.stones.map((s) => s.at), ...D.court.mirrors, D.court.eyes.court, D.gate.at[1], D.rest, ...D.nooks.map((n) => n.at)];
  for (const t of targets) assert.ok(beside(d, t) < Infinity, `${t} can be reached`);
  for (const s of DUNE_SIGNS.desert) { assert.equal(sand[s.y][s.x], TILE.sign, `the sign at ${s.x},${s.y} stands`); assert.ok(beside(d, [s.x, s.y]) < Infinity); }
  for (const t of [D.ribs.skull[1], D.court.mirrors[0], D.sisters.dig]) assert.ok(beside(d, t) > 35, `${t}: ${beside(d, t)} steps`);
  sand.forEach((row, y) => row.forEach((t, x) => { if (t === TILE.grass) assert.ok(d.has(`${x},${y}`), `${x},${y} is cut off`); }));
});

test('the coach\'s end is where it was: every tile an old save knows', () => {
  for (const [x, y, t] of [[1, 7, 'coachStop'], [4, 2, 'oasis'], [15, 2, 'casino'], [12, 10, 'desertTrader'], [5, 12, 'water'], [2, 8, 'path'], [20, 8, 'path']]) assert.equal(sand[y][x], TILE[t], `${x},${y}`);
});

test('the Mirror Court has an answer, does not start on it, and only pays by day', () => {
  start();
  const [turns] = answers(D.court, sand).court;
  assert.equal(courtBeam().eye, null, 'not solved as found');
  const flips = () => turns.forEach((t, i) => { if (G.S.dunes.court[i] !== t) turnMirror('desert', i); });
  G.S.time = 21 * 60; flips();
  assert.deepEqual(G.S.dunes.discs, [], 'no sun, no disc');
  G.S.time = DAY; turnMirror('desert', 0); turnMirror('desert', 0);
  assert.deepEqual(G.S.dunes.discs, ['court']);
  turnMirror('desert', 0); assert.deepEqual(G.S.dunes.court, turns, 'locked once solved');
});

test('the skull wakes three waves, and gives its disc only after the last', () => {
  start(); go('desert', 7, 32); useSkull();
  for (let i = 0; i < D.ribs.waves.length; i++) {
    assert.ok(fightIn() && slimes.length, `wave ${i + 1}`); assert.deepEqual(G.S.dunes.discs, []);
    for (const m of fightIn().foes) assert.ok(within(D.places.ribs.rect, Math.floor(m.x / 16), Math.floor(m.y / 16)), 'they rise among the ribs');
    slimes.length = 0; tick();
  }
  assert.equal(fightIn(), null); assert.deepEqual(G.S.dunes.discs, ['ribs']);
});

test('leaving a fight starts it over', () => {
  start(); go('desert', 7, 32); useSkull(); go('town', 21, 8); go('desert', 2, 8); tick();
  assert.equal(fightIn('desert'), null); assert.deepEqual(G.S.dunes.discs, []);
});

test('the Sisters: the disc lies where the eldest\'s row meets the youngest\'s column, dug with the hoe', () => {
  start();
  const [old, mid, young] = D.sisters.stones, [x, y] = D.sisters.dig;
  assert.deepEqual([x, y], [young.at[0], old.at[1]], 'the words are true');
  for (let i = old.at[0] + 1; i < x; i++) assert.ok(!SOLID.has(sand[y][i]), 'nothing stands in the eldest\'s line');
  dig(mid.at[0], mid.at[1] + 1); assert.deepEqual(G.S.dunes.discs, [], 'the middle one lies');
  assert.match(hear(() => dig(x + 1, y)).said.join(), /very near/);
  const before = G.S.energy;
  landed(runInteractions({ tx: x, ty: y, tile: sand[y][x], mapId: 'desert', item: 'hoe' }));
  assert.deepEqual(G.S.dunes.discs, ['sisters']); assert.equal(before - G.S.energy, D.digEnergy);
});

test('the gate wants all three discs; each vault eye has an answer and opens its own door', () => {
  start({ discs: ['court', 'ribs'] }); useGate(); assert.equal(G.S.map, 'desert');
  G.S.dunes.discs = [...DISC_KEYS]; useGate(); assert.equal(G.S.map, 'sunvault');
  const found = answers(V, vault), far = () => reach(vault, [V.land.x, V.land.y]);
  assert.deepEqual(Object.keys(found).sort(), ['east', 'north', 'west']);
  for (const m of V.mirrors) assert.ok(beside(far(), m) < Infinity, `mirror ${m} can be reached`);
  assert.deepEqual(G.S.dunes.eyes, []);
  for (const [eye, chest] of [['west', 'west'], ['east', 'east'], ['north', 'hoard']]) assert.equal(beside(far(), V.chests[chest]), Infinity, `${eye} is shut`);
  for (const [eye, chest] of [['west', 'west'], ['east', 'east'], ['north', 'hoard']]) {
    found[eye][0].forEach((t, i) => { if (G.S.dunes.mirrors[i] !== t) turnMirror('sunvault', i); });
    assert.ok(G.S.dunes.eyes.includes(eye)); assert.ok(beside(far(), V.chests[chest]) < Infinity, `${eye} is open`);
  }
});

test('the last hall: its court rises once, then the hoard and the driver\'s token', () => {
  start({ discs: [...DISC_KEYS], gate: true, eyes: ['north'] });
  const fare = () => { const g = G.S.gold; rideOut(); return g - G.S.gold; };
  G.S.restore.done = true; G.S.gold = 2000; G.S.time = DAY; assert.equal(fare(), COACH.cost);
  G.S.time = 22 * 60; assert.equal(coachRunning(), false);
  go('sunvault', 17, 7); tick(); assert.ok(fightIn());
  openVaultChest('hoard'); assert.deepEqual(G.S.dunes.chests, []);
  clearWaves(); assert.ok(G.S.dunes.beaten);
  openVaultChest('hoard'); openVaultChest('hoard');
  assert.equal(G.S.bag.sunmask, 1, 'once'); assert.ok(G.S.dunes.token);
  tick(); assert.equal(fightIn(), null, 'they stay down');
  G.S.time = 22 * 60; assert.equal(coachRunning(), true); assert.equal(fare(), 0); assert.equal(G.S.map, 'desert');
});

test('new dig marks each morning, a new nook each week, the cache once', () => {
  start();
  const s = () => G.S.dunes, open = (k) => { const [x, y] = k.split(',').map(Number); return sand[y][x] === TILE.grass && !within(D.settled, x, y); };
  assert.equal(s().digs.length, D.digs); assert.ok(s().digs.every(open));
  const [x, y] = s().digs[0].split(',').map(Number); dig(x, y); assert.equal(s().digs.length, D.digs - 1);
  newDay(); assert.equal(s().digs.length, D.digs - 1, 'the same day: no more');
  G.S.day++; newDay(); assert.equal(s().digs.length, D.digs);
  openCache(); const bag = JSON.stringify(G.S.bag); openCache(); assert.equal(JSON.stringify(G.S.bag), bag, 'once a week');
  const was = s().nook; G.S.day += 7; newDay(); assert.notEqual(s().nook, was); assert.equal(s().taken, false);
  const at = D.nooks[s().nook].at; assert.equal(sand[at[1]][at[0]], TILE.duneChest); assert.equal(sand[D.nooks[was].at[1]][D.nooks[was].at[0]], TILE.grass);
});

test('creatures are out on the sands, more after dark, and never at the coach\'s end', () => {
  start(); go('desert', 2, 8);
  assert.ok(slimes.length >= D.day.n[0]);
  Object.assign(slimes[0], { x: 60, y: 60 }); tick();
  assert.ok(slimes.every((m) => !within(D.settled, Math.floor(m.x / 16), Math.floor(m.y / 16))));
  const n = slimes.length; G.S.time = D.night.from; tick(); assert.ok(slimes.length >= n + D.night.n[0]); assert.ok(slimes.some((m) => m.kind === 'wraith'));
  const now = slimes.length; tick(5); assert.equal(slimes.length, now, 'once a night');
});

test('what walks the Dunes and the vault can hurt you: the mines\' kinds keep a depth\'s strength here', () => {
  start(); assert.ok(slimes.length && slimes.every((m) => m.dmg >= 8), slimes.map((m) => `${m.kind} ${m.dmg}`).join());
  slimes.length = 0; useSkull(); assert.ok(fightIn().foes.every((m) => m.dmg >= 8));
  start({ discs: [...DISC_KEYS], gate: true, eyes: ['north'] }); go('sunvault', 17, 7); tick(2);
  assert.ok(fightIn().foes.length && fightIn().foes.every((m) => m.dmg >= 12), fightIn().foes.map((m) => m.dmg).join());
});

test('the Far Well mends you once a visit; places are named once', () => {
  start(); G.S.hp = 5; rest(); assert.equal(G.S.hp, G.S.maxHp); G.S.hp = 5; rest(); assert.equal(G.S.hp, 5);
  placePlayer('desert', 28, 31, 'up'); assert.match(hear(() => tick()).said.join(), /The Far Well/); assert.deepEqual(hear(() => tick()).said, []);
});

test('what the coach\'s end has heard follows what you have done', () => {
  start(); assert.match(rumour(), /Mirror Court/);
  G.S.dunes.discs = ['court']; assert.match(rumour(), /the Ribs/);
  G.S.dunes.discs = [...DISC_KEYS]; assert.match(rumour(), /Buried Gate/);
  G.S.dunes.gate = true; assert.match(rumour(), /last hall/);
  G.S.dunes.token = true; assert.match(rumour(), /wind/);
});

test('a save keeps what is done, drops junk, and an old one starts the Dunes fresh', () => {
  assert.deepEqual(merge({}).dunes, freshDunes());
  const kept = { ...freshDunes(), discs: ['ribs'], court: [0, 0, 1, 0, 0], eyes: ['west'], token: true, week: 3, nook: 2 };
  assert.deepEqual(merge({ dunes: JSON.parse(JSON.stringify(kept)) }).dunes, kept);
  const bad = merge({ dunes: { discs: ['ribs', 'ribs', 'x', 4], court: [9], nook: 99, digs: ['a', '3,4'], eyes: 'no', found: ['toString'] } }).dunes;
  assert.deepEqual(bad.discs, ['ribs']); assert.deepEqual(bad.court, D.court.start); assert.equal(bad.nook, D.nooks.length - 1); assert.deepEqual(bad.digs, ['3,4']); assert.deepEqual([bad.eyes, bad.found], [[], []]);
});

test('everything the Dunes give is an item', () => {
  for (const k of [...D.dig.map(([i]) => i), ...D.cache.flatMap(Object.keys), ...Object.values(V.loot).flatMap(Object.keys)]) assert.ok(ITEMS[k], k);
});
