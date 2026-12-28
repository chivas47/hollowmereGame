// 237: who answers Use first (data/useOrder.js). At one level the order is only the order main.js loads the systems in,
// so two systems there must never claim the same press: every tile of every map and of a floor in each mine band and
// floor type is pressed with each tool in hand, and each system asked on its own. And one that throws is skipped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import './setup.mjs';
import { G } from '../src/core/game.js';
import { merge } from '../src/core/state.js';
import { emit } from '../src/core/events.js';
import { addInteraction, addPrompt, interactionList, runInteractions, promptFor } from '../src/core/registry.js';
import { USE } from '../src/data/useOrder.js';
import { MAPS } from '../src/data/maps.js';
import { PLACEABLES } from '../src/data/crafting.js';
import { FURNITURE } from '../src/data/furniture.js';
import { ZONES } from '../src/data/zones.js';
import { dropLandings } from '../src/core/landing.js';
import { HOTBAR } from '../src/data/hotbar.js';
import { festivalOn } from '../src/data/festivals.js';
import { today } from '../src/core/time.js';

const SRC = new URL('../src/', import.meta.url).pathname;
const files = (d) => readdirSync(SRC + d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []));
// the systems, in the order main.js loads them (systems/layouts.js has to come first)
for (const [, f] of readFileSync(`${SRC}main.js`, 'utf8').matchAll(/^import .*'\.\/(systems\/[^']+)'/gm)) await import(SRC + f);
const { enterMine } = await import('../src/systems/mine.js');
const { floorTypes } = await import('../src/systems/floorTypes.js');
const { SITES, built } = await import('../src/systems/sites.js');

const levels = new Map();
for (const i of interactionList()) levels.set(i.priority, [...(levels.get(i.priority) || []), i]);
const shared = [...levels].filter(([, l]) => l.length > 1).flatMap(([p, l]) => l.map((i) => ({ p, i }))), claimed = new Set();
const text = (i) => i.fn.toString().replace(/\s+/g, ' ').slice(0, 120);

// A farm with everything on it: every building, one of each thing you can set down (outdoors and in the farmhouse).
function fullFarm() {
  const S = G.S = merge(JSON.parse(readFileSync(new URL('saves/v117.json', import.meta.url))));
  for (const k of Object.keys(S.built)) S.built[k] = true;
  Object.entries(SITES).filter(([, b]) => b.placed).forEach(([k], n) => { S.sites[k] = { x: 3 + (n % 8) * 5, y: 18 + Math.floor(n / 8) * 5 }; });
  S.giants = { '30,12': 'turnip' }; S.trainDrops = [{ x: 5, y: 5, item: 'coal', n: 1 }]; S.farmForage = [{ x: 28, y: 10, k: 'blackberry' }];
  S.placed = {}; S.debris = {}; S.projects = Object.fromEntries(Object.keys(S.projects).map((k) => [k, true])); S.projects.stalls = true;
  emit('game:loaded');
  const free = MAPS.farm.grid.flatMap((row, y) => [...row].map((t, x) => [x, y, t])).filter(([, , t]) => t === 'g'), inside = MAPS.house.grid.flatMap((row, y) => [...row].map((t, x) => [x, y, t])).filter(([, , t]) => t === '.' || t === 'f');
  Object.keys(PLACEABLES).forEach((kind, n) => {
    if (free[n * 3]) S.placed[`${free[n * 3][0]},${free[n * 3][1]}`] = { kind, item: null, nights: 0 };
    if (FURNITURE[kind] && inside[n % inside.length]) S.placed[`house:${inside[n % inside.length][0]},${inside[n % inside.length][1]}`] = { kind, item: null, nights: 0 };
  });
  for (const k of Object.keys(PLACEABLES)) S.kit[k] = 5;
  S.pet ||= { kind: 'dog', name: 'Moth', hearts: 0 };
  emit('game:loaded');
  S.time = 12 * 60;
}

// Asks each system that shares its level about every tile of a map; what one does is undone before the next is asked.
function press(mapId, items, only = () => true) {
  const snap = JSON.stringify(G.S), grid = MAPS[mapId].grid, was = grid.map((row) => [...row]), clashes = [];
  const undo = () => { dropLandings(); G.S = JSON.parse(snap); G.paused = false; G.cut = null; G.lock = false; G.fishing = null; G.siting = null; was.forEach((row, y) => { if (typeof grid[y] !== 'string') row.forEach((t, x) => { if (grid[y][x] !== t) grid[y][x] = t; }); }); };
  G.S.map = mapId;
  for (let ty = 0; ty < was.length; ty++) for (let tx = 0; tx < was[ty].length; tx++) if (only(tx, ty, was[ty][tx])) for (const item of items) {
    const who = new Map();
    for (const { p, i } of shared) {
      let yes = false;
      try { yes = i.fn({ tx, ty, tile: was[ty][tx], mapId, item }); } catch { yes = true; }   // some need the page once they have claimed it
      if (!yes) continue;
      claimed.add(i); who.set(p, [...(who.get(p) || []), i]);
      undo(); G.S.map = mapId;
    }
    for (const [p, l] of who) if (l.length > 1) clashes.push(`level ${p}, ${mapId} ${tx},${ty} '${was[ty][tx]}' holding ${item}:\n  ${l.map(text).join('\n  ')}`);
  }
  undo();
  return clashes;
}
const none = (clashes) => assert.deepEqual([...new Set(clashes)].slice(0, 5), []);
const TOOLS = ['hoe', 'can', 'pick', 'sword', 'item'];

test('no two systems at one level claim the same press: the farm and the farmhouse, everything built and set down', () => {
  fullFarm();
  assert.ok(Object.keys(SITES).every(built));
  none([...press('farm', HOTBAR), ...press('house', TOOLS)]);
});
test('nor on the farm while Bram is building (348)', () => {
  fullFarm(); G.S.placed = {}; Object.assign(G.S, { x: 0, y: 0 });
  for (const k of Object.keys(SITES)) G.S.built[k] = 'pending';
  emit('game:loaded');
  const sites = new Set(Object.values(SITES).map((b) => b.tile));
  none(press('farm', TOOLS, (x, y, t) => sites.has(t)));
  fullFarm();
});
test('nor on any other map', () => {
  fullFarm();
  none(Object.keys(MAPS).filter((m) => MAPS[m].grid?.length && !['farm', 'house', 'mine'].includes(m)).flatMap((m) => press(m, ['hoe', 'can', 'item'])));
});
test('nor in the village on a festival, with its pieces up (340)', () => {
  fullFarm();
  G.S.day = Array.from({ length: 112 }, (_, i) => i + 1).find((d) => { G.S.day = d; return festivalOn(today()); }); emit('game:loaded');
  none(press('village', ['hoe', 'can', 'item']));
  fullFarm();
});
test('nor with any kind of thing from the kit in hand', () => {
  fullFarm();
  const kinds = new Map(Object.entries(PLACEABLES).map(([k, d]) => [d.kind, k]));
  for (const k of kinds.values()) { G.S.kitSel = k; const seen = new Set(); none(['farm', 'wilds', 'mine'].flatMap((m) => (MAPS[m].grid?.length ? press(m, ['kit'], (x, y, t) => !seen.has(m + t) && seen.add(m + t)) : []))); }
});
test('nor down the mines, in any band or floor type', () => {
  fullFarm();
  const floors = Object.keys(ZONES).flatMap((z) => (ZONES[z].bands?.list || [{ from: 1 }]).flatMap((b) => [0, 3].map((d) => [(b.from || 1) + d, z, null])));
  for (const [n, z, type] of [...floors, ...Object.keys(floorTypes()).map((t) => [23, 'hollow', t])]) {
    G.cheat = false; enterMine(n, z, type);
    if (type) G.cheat = true;   // cheat mode has a say too (systems/cheats.js)
    const seen = new Set();
    none(press('mine', ['hoe', 'pick', 'item'], (x, y, t) => !seen.has(t) && seen.add(t)));
  }
  G.cheat = false;
});
test('the presses above reach most of the systems that share a level', () => {
  const missed = shared.filter(({ i }) => !claimed.has(i)).map(({ p, i }) => `${p} ${text(i)}`);
  assert.ok(missed.length <= 12, `${missed.length} never answered:\n${missed.join('\n')}`);
});

test('every system registers at a named level', () => {
  for (const f of files('systems')) assert.doesNotMatch(readFileSync(SRC + f, 'utf8'), /\badd(Interaction|Prompt)\((?!USE\.)/, f);
  const known = new Set(Object.values(USE));
  assert.equal(known.size, Object.keys(USE).length, 'no two levels share a number');
  for (const i of interactionList()) assert.ok(known.has(i.priority), `${i.priority}: ${text(i)}`);
});

test('a system that throws is skipped, for the press and for its words, and reported once', () => {
  const real = console.error, said = []; console.error = (...a) => said.push(a);
  try {
    let did = 0;
    addInteraction(1000, () => { throw new Error('slip'); }); addInteraction(999, ({ tile }) => tile === 'test' && !!++did);
    addPrompt(1000, () => { throw new Error('slip'); }); addPrompt(999, ({ tile }) => (tile === 'test' ? 'Try it' : null));
    const ctx = { tx: -9, ty: -9, tile: 'test', mapId: 'farm', item: 'item' };
    assert.equal(runInteractions(ctx), true); assert.equal(runInteractions(ctx), true); assert.equal(did, 2);
    assert.equal(promptFor(ctx), 'Try it'); assert.equal(promptFor(ctx), 'Try it');
    assert.equal(said.length, 2, 'once for the press, once for the words');
  } finally { console.error = real; }
});
