// Roadmap 466: what you do is heard. Every price goes through core/purse.js pay().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { on } from '../src/core/events.js';
import { pay } from '../src/core/purse.js';
import { G } from '../src/core/game.js';
import { ITEMS } from '../src/data/items.js';
import { freshFarm } from './setup.mjs';
import { craft } from '../src/systems/crafting.js';
import { buyCoal, buyUpgrade } from '../src/systems/upgrades.js';
import { store, take, takeAll, storeMatching } from '../src/systems/storage.js';
import { loadMachine, collectMachine } from '../src/systems/artisan.js';
import { placeKey } from '../src/core/tilekey.js';

let heard = [];
on('sfx', (s) => heard.push(s));
const hears = (fn) => { heard = []; const r = fn(); return [r, ...heard]; };
const put = (kind, more) => { G.S.placed[placeKey('farm', 10, 10)] = { kind, map: 'farm', x: 10, y: 10, ...more }; return G.S.placed[placeKey('farm', 10, 10)]; };

test('no price is taken by hand', () => {
  const dir = new URL('../src/', import.meta.url);
  const by = readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js') && /\bgold -= /.test(readFileSync(new URL(f.split('\\').join('/'), dir), 'utf8')));
  assert.deepEqual(by.map((f) => f.split('\\').join('/')), ['core/purse.js']);
});
test('paying takes the gold and sounds the coin, unless it is free or a quiet bill', () => {
  freshFarm({ gold: 100 });
  assert.deepEqual(hears(() => pay(30)).slice(1), ['coin']); assert.deepEqual(hears(() => pay(0)).slice(1), []); assert.deepEqual(hears(() => pay(20, { quiet: true })).slice(1), []);
  assert.equal(G.S.gold, 50);
});
test('upgrades, coal, crafting, chests and machines are heard, once a press', () => {
  const s = freshFarm({ gold: 1e6 }); for (const k of Object.keys(ITEMS)) s.bag[k] = 99;
  assert.deepEqual(hears(() => buyCoal(2)), [true, 'coin']); assert.deepEqual(hears(() => buyUpgrade('can')), [true, 'coin']);
  assert.ok(hears(() => craft('chest')).includes('place'));
  put('chest');
  assert.deepEqual(hears(() => store(10, 10, 'stone')), [true, 'place']); store(10, 10, 'coal');
  assert.deepEqual(hears(() => take(10, 10, 'stone')), [true, 'pickup']); store(10, 10, 'stone');
  const [n, ...all] = hears(() => takeAll(10, 10)); assert.ok(n > 1); assert.deepEqual(all, ['pickup']);
  assert.deepEqual(hears(() => take(10, 10, 'stone')), [false]); assert.deepEqual(hears(() => storeMatching(10, 10)), [0]);
  const p = put('crock'); assert.deepEqual(hears(() => loadMachine(10, 10, 'turnip')), [true, 'place']);
  p.nights = 0; assert.deepEqual(hears(() => collectMachine(10, 10)).slice(1), ['pickup']);
});
