// Roadmap 348: what you order from Bram is seen going up. The coop, barn, greenhouse and stable have a place of their
// own, so their scaffold must never cost you what is on it, nor its door open early.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../src/systems/layouts.js';
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runInteractions } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { SITES } from '../src/systems/sites.js';
import { orderCoop } from '../src/systems/upgrades.js';
for (const [, f] of readFileSync('src/main.js', 'utf8').matchAll(/^import '\.(\/systems\/\w+\.js)'/gm)) await import(`../src${f}`);

const FIRST = ['coop', 'barn', 'greenhouse', 'stable'];
const start = () => { freshFarm(); G.P2 = null; emit('game:loaded'); Object.assign(G.S, { map: 'town', x: 200, y: 200 }); };
const order = (key) => { G.S.built[key] = 'pending'; emit('building:ordered', key); };
const shown = (key) => MAPS.farm.objects.find((o) => o.site === key)?.art;

test('each of the first four stands in scaffolds from the order until morning', () => {
  for (const key of FIRST) {
    start(); assert.equal(shown(key), undefined); order(key);
    assert.equal(shown(key), 'scaffold', key);
    emit('game:loaded'); assert.equal(shown(key), 'scaffold', `${key} after a load`);
    emit('day:start', {}); assert.equal(shown(key), SITES[key].art, `${key} in the morning`);
  }
});

test('ordering the coop at the carpenter raises its scaffold', () => {
  start(); Object.assign(G.S, { gold: 1e6 }); for (const [k, n] of Object.entries(SITES.coop.def.needs)) G.S.bag[k] = n;
  assert.ok(orderCoop()); assert.equal(shown('coop'), 'scaffold');
});

test('a crop, something you placed, or you yourself on the spot: no scaffold, and nothing is lost', () => {
  const { x, y } = SITES.coop.def.footprint, at = `${x},${y}`;
  start(); G.S.soil[at] = { crop: 'thyme', growth: 1 }; order('coop');
  assert.equal(shown('coop'), undefined); assert.equal(G.S.soil[at].crop, 'thyme');
  start(); G.S.placed[at] = { kind: 'chest' }; order('coop');
  assert.equal(shown('coop'), undefined); assert.ok(G.S.placed[at]);
  start(); Object.assign(G.S, { map: 'farm', x: x * 16 + 8, y: y * 16 + 8 }); order('coop');
  assert.equal(shown('coop'), undefined);
});

test('no door opens in a scaffold', () => {
  for (const key of FIRST) {
    start(); order(key); G.S.map = 'farm';
    const { x, y, w, h } = SITES[key].def.footprint;
    for (let ty = y; ty < y + h; ty++) for (let tx = x; tx < x + w; tx++) {
      runInteractions({ tx, ty, tile: MAPS.farm.grid[ty][tx], mapId: 'farm' });
      assert.equal(G.S.map, 'farm', `${key} let you in at ${tx},${ty}`);
    }
  }
});
