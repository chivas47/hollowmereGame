// 304: every loose tree on the farm can be felled. A layout's old trees were scenery no axe could touch; now each is debris that
// takes an alder's swings for an alder's wood and leaves a stump, on old saves too. The map's edge stays. And the alders and
// fruit trees have a picture for every stage, season and fruit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { newState, merge } from '../src/core/state.js';
import { MAPS, farmGrid } from '../src/data/maps.js';
import { LAYOUTS, farmPlan } from '../src/data/layouts.js';
import { DEBRIS } from '../src/data/clearing.js';
import { TREES } from '../src/data/trees.js';
import { ALDERS_SHEET, TREES_SHEET, WOODS_SHEET } from '../src/data/sprites.js';
import { runInteractions } from '../src/core/registry.js';
import { oldTreeAt } from '../src/render/woods.js';
import { isBehind } from '../src/render/seeThrough.js';
import '../src/systems/layouts.js';
import '../src/systems/clearing.js';
import { landed } from './setup.mjs';
import { png } from './png.mjs';

const farm = () => MAPS.farm.grid;
const swing = (x, y, item = 'axe') => landed(runInteractions({ tx: x, ty: y, tile: farm()[y][x], mapId: 'farm', item }));
function load(layout = 'wide', bigFarm = true, fields = {}) {
  G.S = Object.assign(newState(), { layout, bigFarm, map: 'farm', debris: undefined }, fields);
  emit('game:loaded');
  return G.S;
}
const trees = (g) => g.flatMap((row, y) => [...row].map((t, x) => (t === 'T' ? `${x},${y}` : null))).filter(Boolean);
// The trees a layout adds to the ones every farm of its size has.
function loose(id, big) {
  const p = farmPlan(id, big), g = farmGrid(p.size.w, p.size.h), edge = new Set(trees(g));
  p.apply(g);
  return trees(g).filter((k) => !edge.has(k));
}

test('on every layout, small and big, only the border trees cannot be felled', () => {
  let n = 0;
  for (const id of Object.keys(LAYOUTS)) for (const big of [false, true]) {
    const S = load(id, big), { w, h } = farmPlan(id, big).size, list = loose(id, big);
    const edge = new Set(trees(farmGrid(w, h))), left = trees(farm());
    assert.deepEqual(left.filter((k) => !edge.has(k)), [], `${id} ${big}: no other tile is a tree`);
    assert.ok(left.length > edge.size * 0.6, `${id} ${big}: the edge stands`);   // the beach's sea takes some of it
    for (const k of list) assert.equal(S.debris[k]?.kind, 'oldtree', `${id} ${k}`);
    assert.deepEqual([...S.oldTrees].sort(), [...list].sort());
    n += list.length;
  }
  assert.ok(n > 300);
});

test('the basic axe fells one in ten swings for wood, leaves a stump, and it never comes back', () => {
  const S = load(), k = loose('wide', true)[0], [x, y] = k.split(',').map(Number), energy = S.energy;
  assert.equal(farm()[y][x], 'Y', 'solid');
  for (let i = 0; i < 9; i++) swing(x, y);
  assert.equal(S.debris[k].kind, 'oldtree', 'still up after nine');
  swing(x, y);
  assert.equal(S.debris[k].kind, 'alderstump');
  assert.equal(S.energy, energy - 20);
  assert.ok(S.bag.wood >= 10 && S.bag.wood <= 14, `${S.bag.wood} wood`);
  for (let i = 0; i < DEBRIS.alderstump.hp; i++) swing(x, y);
  assert.equal(S.debris[k], undefined);
  assert.equal(farm()[y][x], 'g', 'open grass to till');
  G.S = merge(JSON.parse(JSON.stringify(S)));
  emit('game:loaded');
  assert.equal(G.S.debris[k], undefined, 'and after a reload');
  assert.equal(farm()[y][x], 'g');
});

test('a farm saved before gets its old trees as ones to fell, and keeps what else is on it', () => {
  const old = JSON.parse(JSON.stringify(load())), ks = loose('wide', true);
  delete old.oldTrees;
  for (const k of ks) delete old.debris[k];
  const before = Object.keys(old.debris).length;
  G.S = merge(old);
  emit('game:loaded');
  for (const k of ks) assert.equal(G.S.debris[k]?.kind, 'oldtree', k);
  assert.equal(Object.keys(G.S.debris).length, before + ks.length);
});

test('an old tree keeps its kind, and its kind is on the woods sheet', () => {
  for (const k of loose('woodland', true)) { const [x, y] = k.split(',').map(Number); assert.ok(WOODS_SHEET.names.includes(oldTreeAt(x, y))); assert.equal(oldTreeAt(x, y), oldTreeAt(x, y)); }
});

test('alders and fruit trees have a picture for every stage and season; every fruit hangs in its tree', () => {
  const read = (S) => { const a = png(`assets/sprites/${S.sheet}.png`); return { a, at: (x, y) => a.px[(y * a.w + x) * 4 + 3] > 0 }; };
  const filled = ({ at }, S, col, row) => { let n = 0; for (let y = 0; y < S.h; y++) for (let x = 0; x < S.w; x++) if (at(col * S.w + x, row * S.h + y)) n++; return n; };
  const A = read(ALDERS_SHEET), F = read(TREES_SHEET), S = TREES_SHEET;
  assert.deepEqual([A.a.w, A.a.h], [(ALDERS_SHEET.tap + 1) * 48, 4 * 64]);
  for (let s = 0; s < 4; s++) for (let c = 0; c <= ALDERS_SHEET.tap; c++) assert.ok(filled(A, ALDERS_SHEET, c, s) > 20, `alder ${c} season ${s}`);
  assert.deepEqual([...S.rows].sort(), Object.keys(TREES).sort(), 'a row for every fruit tree');
  assert.deepEqual([F.a.w, F.a.h], [(S.fruit + 1) * S.w, S.rows.length * S.h]);
  S.rows.forEach((k, row) => {
    for (let s = 0; s < 4; s++) for (let st = 0; st < S.stages; st++) assert.ok(filled(F, S, s * S.stages + st, row) > 20, `${k} stage ${st} season ${s}`);
    assert.ok(filled(F, S, S.fruit, row) > 15, `${k} fruit`);
    assert.equal(S.spots[k].length, 3);
    for (const [x, y] of S.spots[k]) for (let s = 0; s < 3; s++) for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) assert.ok(F.at((s * S.stages + 4) * S.w + x + a, row * S.h + y + b), `${k}: the fruit at ${x},${y} hangs in the crown, season ${s}`);
  });
});

test('a tree turns see-through only over somebody behind it', () => {
  const at = (x, y) => isBehind([{ x, y }], 0, 20, 60, 40);
  assert.ok(at(10, 40)); assert.ok(!at(10, 62), 'in front'); assert.ok(!at(30, 40), 'beside'); assert.ok(!at(10, 10), 'far behind');
});
