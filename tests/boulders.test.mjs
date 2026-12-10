// The farm layouts' boulders break: the steel pickaxe (Stardew's farm boulder) takes 15 stone from one, a weaker
// pickaxe is turned away, and a broken boulder never comes back. Before, they were scenery no tool could break.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { newState, merge } from '../src/core/state.js';
import { MAPS } from '../src/data/maps.js';
import { LAYOUTS } from '../src/data/layouts.js';
import { DEBRIS } from '../src/data/clearing.js';
import { runInteractions } from '../src/core/registry.js';
import '../src/systems/layouts.js';
import '../src/systems/clearing.js';
import { landed } from './setup.mjs';

const farm = () => MAPS.farm.grid;
const swing = (x, y, item = 'pick') => landed(runInteractions({ tx: x, ty: y, tile: farm()[y][x], mapId: 'farm', item }));
function load(fields = {}) {
  G.S = Object.assign(newState(), { layout: 'wide', map: 'farm', debris: undefined }, fields);
  emit('game:loaded');
  return G.S;
}
// The tiles the layout draws a boulder on.
const layoutBoulders = () => {
  const m = Array.from({ length: 48 }, () => Array(64).fill('g'));
  LAYOUTS.wide.apply(m);
  return m.flatMap((row, y) => row.map((t, x) => (t === 'R' ? `${x},${y}` : null))).filter(Boolean);
};

test('every layout boulder on the farm is breakable debris, solid where it stands', () => {
  const S = load(), spots = layoutBoulders();
  assert.ok(spots.length > 0);
  assert.ok(!farm().flat().includes('R'), 'no unbreakable rock is left');
  for (const k of spots) {
    const [x, y] = k.split(',').map(Number);
    assert.equal(S.debris[k]?.kind, 'boulder', k);
    assert.equal(farm()[y][x], 'Y', `${k} is solid`);
  }
  assert.deepEqual([...S.boulders].sort(), [...spots].sort());
});

test('a new farm keeps its boulders when its clutter is scattered again (the new game screen finishing)', () => {
  const S = load();
  S.debris = undefined;   // creation.js: the farm's clutter is made afresh
  emit('game:loaded');
  for (const k of layoutBoulders()) assert.equal(S.debris[k]?.kind, 'boulder', k);
});

test('the basic and copper pickaxes are turned away; the steel one breaks a boulder for 15 stone', () => {
  const k = layoutBoulders()[0], [x, y] = k.split(',').map(Number);
  for (const level of [0, 1]) {
    const S = load();
    S.upgrades.pick = level;
    const energy = S.energy;
    assert.ok(swing(x, y));
    assert.equal(S.debris[k].kind, 'boulder', `pick level ${level} does not break it`);
    assert.equal(S.energy, energy, 'and costs no energy');
  }
  const S = load();
  S.upgrades.pick = 2;
  const swings = Math.ceil(DEBRIS.boulder.hp / 3);   // the steel pickaxe hits 3
  for (let i = 0; i < swings; i++) swing(x, y);
  assert.equal(S.debris[k], undefined, `broken in ${swings} swings`);
  assert.equal(S.bag.stone, 15);
  assert.equal(farm()[y][x], 'g', 'grass again');
  // and it stays broken when the farm loads again
  emit('game:loaded');
  assert.equal(S.debris[k], undefined);
  assert.equal(farm()[y][x], 'g');
});

test('an older save gets its boulders as debris', () => {
  const old = newState(); old.layout = 'wide'; delete old.boulders;
  G.S = merge(old);
  emit('game:loaded');
  for (const k of layoutBoulders()) assert.equal(G.S.debris[k]?.kind, 'boulder', k);
});

test('a better pickaxe hits harder on the farm too (a meteorite: 12 hits)', () => {
  const S = load();
  S.debris['30,30'] = { kind: 'meteorite' };
  emit('game:loaded');
  S.upgrades.pick = 3;   // gold: 4 a swing
  for (let i = 0; i < 3; i++) swing(30, 30);
  assert.equal(S.debris['30,30'], undefined, 'three swings of the gold pickaxe');
});
