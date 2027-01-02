// Roadmap 203: the Briarwild, a zone of its own west of the Tangle. Three roots, each with its own challenge, feed the
// briar round the heart; nothing gets past it until all three are cut; then the Thornback, and the chest that holds the
// thicket piece of the crypt key. What is solved is saved; a crossing or a fight under way starts over.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { merge } from '../src/core/state.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { WEED, CHEST, CHEST_OPEN } from '../src/data/duskmarch.js';
import { BRIARWILD as B, ROOTS, ROOT_KEYS, BRIAR, ROOT_CUT, TUSSOCK, within } from '../src/data/briarwild.js';
import { MONSTERS } from '../src/data/monsters.js';
import { ITEMS } from '../src/data/items.js';
import { slimes } from '../src/systems/monsters.js';
import { run, setBriar, strikeRoot, openHeart, openCache, useFire } from '../src/systems/briarwild.js';
import { act } from '../src/systems/interact.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const ID = 'briarwild', grid = MAPS[ID].grid;
const enter = (x = B.land.x, y = B.land.y) => { G.S.time = 600; placePlayer(ID, x, y, 'left'); emit('map:changed', ID); };
const start = (briar) => {
  freshFarm(); G.paused = false; G.dialog = { you: false, p2: false }; G.P2 = null; G.hurtT = 0; G.block = 0; slimes.length = 0;
  if (briar) G.S.dusk = { ...G.S.dusk, briar };
  emit('game:loaded'); enter();
};
const at = (x, y) => placePlayer(ID, x, y, 'down');
const tick = (dt = 0.05, n = 1) => { for (let i = 0; i < n; i++) runUpdaters(dt); };
const feet = () => [Math.floor(G.S.x / 16), Math.floor(G.S.y / 16)];
const swingAt = ([x, y]) => emit('swing', { map: ID, x: x * 16 + 8, y: y * 16 + 8, reach: 10 });
const kill = () => { slimes.length = 0; };
// Steps on foot from the way in, weeds counted as cut.
function reach() {
  const d = new Map([[`${B.land.x},${B.land.y}`, 0]]), todo = [[B.land.x, B.land.y]];
  for (let i = 0; i < todo.length; i++) { const [x, y] = todo[i]; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const t = grid[b]?.[a]; if (t === undefined || d.has(`${a},${b}`) || (SOLID.has(t) && t !== WEED)) continue; d.set(`${a},${b}`, d.get(`${x},${y}`) + 1); todo.push([a, b]); } }
  return d;
}
const beside = (d, [x, y]) => Math.min(...[[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].map((p) => d.get(p.join()) ?? Infinity));

test('the ways: two roots, the rhyme and the caches can be walked to and are far; the heart and the hollow cannot be, until the roots are cut', () => {
  start();
  const d = reach();
  for (const [what, spot, far] of [['the Combs', ROOTS.combs.at, 60], ['the Fen', ROOTS.fen.at, 80], ['the rhyme', B.rhyme.at, 70], ['the Turnabout', [B.turn.outside.x, B.turn.outside.y], 50], ...B.caches.map((c) => ['a cache', c, 25])]) {
    const n = beside(d, spot); assert.ok(n >= far && n < Infinity, `${what}: ${n} steps`);
  }
  assert.equal(B.caches.length, 3);
  assert.equal(beside(d, [B.heart.chest.x, B.heart.chest.y]), Infinity, 'the heart is shut');
  assert.equal(beside(d, ROOTS.turn.at), Infinity, 'the hollow is reached by the Turnabout alone');
  ROOT_KEYS.forEach((k, i) => {
    G.S.dusk.briar.roots.push(k); setBriar();
    assert.equal(beside(reach(), [B.heart.chest.x, B.heart.chest.y]) < Infinity, i === ROOT_KEYS.length - 1, `${i + 1} cut`);
  });
  assert.ok(beside(reach(), ROOTS.turn.at) < Infinity, 'the hollow stands open afterwards');
  // no scrap of wood is walled off
  const all = reach();
  grid.forEach((row, y) => row.forEach((t, x) => { if (t === 'g' || t === WEED) assert.ok(all.has(`${x},${y}`), `${x},${y} cut off`); }));
});

test('creatures are out whenever you walk in, tougher than in Gloamwood, and never in the camp', () => {
  start();
  assert.ok(slimes.length >= B.wild.n[0], `${slimes.length}`);
  for (const m of slimes) assert.ok(!within(B.camp, Math.floor(m.x / 16), Math.floor(m.y / 16)), m.kind);
  assert.ok(slimes.filter((m) => m.kind === 'stump').every((m) => m.dmg === Math.round(MONSTERS.stump.dmg * B.tough.dmg)));
});

test('the Combs: nests send wasps while they stand, and the root gives only once all three are down', () => {
  start(); kill();
  at(46, 7); tick(0.05);
  assert.ok(slimes.some((m) => m.kind === 'wasp'), 'wasps come');
  for (let i = 0; i < 8; i++) strikeRoot('combs');
  assert.deepEqual(G.S.dusk.briar.roots, []);
  for (const n of B.combs.nests) for (let i = 0; i < B.combs.hits; i++) swingAt(n);
  for (let i = 0; i < B.rootHits; i++) swingAt(ROOTS.combs.at);
  assert.deepEqual(G.S.dusk.briar.roots, ['combs']);
  assert.equal(grid[ROOTS.combs.at[1]][ROOTS.combs.at[0]], ROOT_CUT);
  assert.equal(grid[27][45], 'P', 'a row of briar withers'); assert.equal(grid[27][44], BRIAR);
});

test('the Fen: a tussock sinks under you if you stand, holds if you keep moving, comes back, and holds for good once the root is cut', () => {
  start(); kill();
  const hp = G.S.hp = G.S.maxHp;
  at(55, 44); tick(0.05); tick(0.1, 3);
  assert.deepEqual(feet(), [55, 44], 'still up');
  at(55, 45); tick(0.1, 3);
  assert.equal(grid[44][55], 'O', 'the one behind went down'); assert.deepEqual(feet(), [55, 45]);
  tick(0.1, 5);
  assert.ok(within(B.fen.bank, ...feet()), `standing still: back on the bank, ${feet()}`); assert.ok(G.S.hp < hp);
  tick(0.1, 40);
  assert.equal(grid[44][55], TUSSOCK, 'back up');
  for (let i = 0; i < B.rootHits; i++) swingAt(ROOTS.fen.at);
  at(55, 44); tick(0.1, 20);
  assert.deepEqual(feet(), [55, 44]);
});

test('the Turnabout: a wrong side turns you out, the right four in order bring you to the hollow, whose guards hold the root', () => {
  start(); kill();
  const go = (side) => { const [x, y] = [14, 28]; at(x, y); tick(); const g = B.turn.gaps[side]; at(g[0], g[1]); tick(); };
  go('north'); assert.equal(run.ways.you.step, 1);
  go('north'); assert.equal(run.ways.you.step, 0); assert.deepEqual(feet(), [B.turn.outside.x, B.turn.outside.y]);
  assert.ok(slimes.length, 'and something finds you');
  kill();
  for (const s of B.turn.order) go(s);
  assert.ok(within(B.turn.hollow, ...feet()), `in the hollow: ${feet()}`);
  for (let i = 0; i < 8; i++) swingAt(ROOTS.turn.at);
  assert.deepEqual(G.S.dusk.briar.roots, [], 'not while they live');
  // nobody is stuck in there
  placePlayer(ID, B.turn.gate[0][0] - 1, B.turn.gate[0][1], 'right'); act();
  assert.deepEqual(feet(), [B.turn.out.x, B.turn.out.y]);
  kill(); for (let i = 0; i < B.rootHits; i++) swingAt(ROOTS.turn.at);
  assert.deepEqual(G.S.dusk.briar.roots, ['turn']);
  // a walk in from outside through the east gap is not a choice
  start(); kill(); at(21, 28); tick(); at(20, 28); tick(); assert.deepEqual(feet(), [20, 28]);
});

test('the heart: the Thornback wakes, the briar shuts, and the chest gives the piece and its haul once', () => {
  start({ fire: true, roots: [...ROOT_KEYS], boss: false, chest: false, caches: [] }); kill();
  at(44, 27); tick(); assert.equal(slimes.length, 0);
  at(38, 28); tick();
  const boss = slimes.find((m) => m.boss);
  assert.equal(boss?.kind, 'thornback'); assert.equal(grid[27][43], BRIAR, 'shut in');
  openHeart(); assert.deepEqual(G.S.dusk.pieces, []);
  // leaving mid-fight starts it over
  placePlayer('tangle', 1, 23, 'right'); emit('map:changed', 'tangle'); enter(); kill();
  assert.equal(grid[27][43], 'P'); assert.equal(G.S.dusk.briar.boss, false);
  at(38, 28); tick(); kill(); tick();
  assert.equal(G.S.dusk.briar.boss, true); assert.equal(grid[27][43], 'P');
  const had = G.S.bag.hardwood || 0;
  openHeart(); openHeart();
  assert.deepEqual(G.S.dusk.pieces, ['tangle']);
  assert.equal(G.S.bag.hardwood - had, B.loot.chest.hardwood);
  assert.equal(grid[B.heart.chest.y][B.heart.chest.x], CHEST_OPEN);
});

test('caches give once, the fire heals once a visit, and every haul is a real item', () => {
  start();
  const [x, y] = B.caches[0]; assert.equal(grid[y][x], CHEST);
  openCache(0); const n = G.S.bag.copper; openCache(0); assert.equal(G.S.bag.copper, n);
  G.S.hp = 5; useFire(); assert.equal(G.S.hp, G.S.maxHp); G.S.hp = 5; useFire(); assert.equal(G.S.hp, 5);
  for (const l of [B.loot.chest, ...B.loot.cache]) for (const k of Object.keys(l)) assert.ok(ITEMS[k], k);
});

test('saves: solved steps survive a reload, junk is dropped, and a farm that already had the piece keeps it', () => {
  const b = merge({ dusk: { briar: { fire: 1, roots: ['fen', 'fen', 'moon'], caches: [0, 9, 'x'], boss: 0 } } }).dusk.briar;
  assert.deepEqual(b, { fire: true, roots: ['fen'], boss: false, chest: false, caches: [0] });
  const old = merge({ dusk: { pieces: ['tangle'] } });
  assert.deepEqual(old.dusk.pieces, ['tangle']); assert.deepEqual(old.dusk.briar.roots, []);
  freshFarm(); G.S = old; slimes.length = 0; emit('game:loaded'); enter();
  Object.assign(G.S.dusk.briar, { roots: [...ROOT_KEYS], boss: true }); setBriar(); openHeart();
  assert.deepEqual(G.S.dusk.pieces, ['tangle'], 'not twice'); assert.ok(G.S.dusk.briar.chest);
});
