// 239: the farm's smaller systems, each by what a player would notice breaking: giant crops, fruit trees, sprinklers,
// the mill, the fish pond and slime pen, chests, undo, the seed slot, the night's weather, and what fills a recipe.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm, landed, luck, hear } from './setup.mjs';
import '../src/systems/layouts.js';   // first, as main.js has it: it lays the farm's ground before anything stands on it
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { runInteractions, promptFor } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { CROPS, GIANT } from '../src/data/crops.js';
import { TREES, TREE_DAYS, TREE_HOLD, TREE_YEAR } from '../src/data/trees.js';
import { POND, SLIME_PEN } from '../src/data/ponds.js';
import { CHEST_ROOM, SIGN_LENGTH } from '../src/data/storage.js';
import { fillsFor } from '../src/data/items.js';
import { LIGHTNING } from '../src/data/weather.js';
import { placePlayer } from '../src/systems/world.js';
import { pickUp } from '../src/systems/placeables.js';
import { giantAt } from '../src/systems/giants.js';
import { treeQuality } from '../src/systems/trees.js';
import '../src/systems/sprinklers.js';
import { millIn, millCollect, enterShed } from '../src/systems/mill.js';
import { stockPond, takeFish, collectRoe, canGive, giveAsk, addSlime, collectBalls } from '../src/systems/ponds.js';
import { penSlimes, stepSlimes, inPen } from '../src/systems/penSlimes.js';
import { SLIME_LIFE } from '../src/data/penSlimes.js';
import { store, take, storeMatching, takeAll, claimLost, writeSign, farmReport } from '../src/systems/storage.js';
import { undo } from '../src/systems/undo.js';
import { cycleSeed, ensureUsefulSeed } from '../src/systems/seeds.js';
import { rainWaters, weatherNow } from '../src/systems/weather.js';
import { haveIngredient, takeIngredient } from '../src/systems/ingredients.js';

const farm = (fields) => { const S = freshFarm(fields); G.paused = false; G.P2 = null; G.cut = null; emit('game:loaded'); return S; };
const use = (tx, ty, item, mapId = G.S.map) => landed(runInteractions({ tx, ty, tile: MAPS[mapId].grid[ty][tx], mapId, item }));
const opened = (name, fn) => { let n = 0; on(name, () => { n++; }); fn(); return n; };
// A clear square of open grass on the farm, n tiles a side: its top-left tile.
function clearing(n) {
  const g = MAPS.farm.grid;
  for (let y = 2; y < g.length - n; y++) for (let x = 2; x < g[0].length - n; x++) if (Array.from({ length: n * n }, (_, i) => g[y + Math.floor(i / n)][x + (i % n)]).every((t) => t === TILE.grass)) return [x, y];
  throw new Error('no clearing');
}

test('giant crops: only a whole ripe block of one giant kind merges; it blocks its nine tiles through a reload and is chopped once', () => {
  farm({ day: 60 });
  const [x, y] = clearing(3), kind = Object.keys(CROPS).find((k) => CROPS[k].giant), at = (i) => `${x + (i % 3)},${y + Math.floor(i / 3)}`;
  const sow = (type) => { for (let i = 0; i < 9; i++) G.S.soil[at(i)] = { w: false, crop: { type, age: CROPS[type].days } }; };
  sow(kind); G.S.soil[at(8)].crop.age = 0;
  luck(0, () => emit('day:start', {})); assert.deepEqual(G.S.giants, {}, 'one tile still growing');
  sow(kind); luck(0.999, () => emit('day:start', {})); assert.deepEqual(G.S.giants, {}, 'most nights nothing happens');
  sow(kind); luck(0, () => emit('day:start', {}));
  assert.deepEqual(G.S.giants, { [`${x},${y}`]: kind });
  assert.equal(giantAt(x + 2, y + 2), `${x},${y}`); assert.equal(giantAt(x + 3, y), null);
  assert.ok(Object.values(G.S.soil).every((s) => !s.crop), 'the nine crops are in it');
  emit('game:loaded'); assert.equal(MAPS.farm.grid[y + 1][x + 1], TILE.placed, 'solid after a reload');
  const energy = G.S.energy, bag = G.S.bag[kind];
  use(x + 1, y + 1, 'can'); assert.equal(G.S.energy, energy, 'a can does nothing to it');
  luck(0, () => use(x + 1, y + 1, 'hoe'));
  assert.equal(G.S.bag[kind], bag + GIANT.min); assert.equal(G.S.energy, energy - GIANT.energy);
  assert.deepEqual(G.S.giants, {}); assert.equal(MAPS.farm.grid[y + 1][x + 1], TILE.grass, 'the ground is open again');
});

test('fruit trees: grown in 28 nights, a fruit a morning in season up to three, better with the years, dropped when the season turns', () => {
  const S = farm({ day: 1 });
  const [x, y] = clearing(3), kind = Object.keys(TREES).find((k) => TREES[k].season === 'Spring'), fruit = TREES[kind].fruit, k = `${x + 1},${y + 1}`;
  S.placed[k] = { kind, item: null, nights: 0, age: TREE_DAYS - 2 };
  emit('game:loaded'); const p = S.placed[k]; S.placed['greenhouse:3,3'] = { kind, item: null, nights: 0, age: TREE_DAYS };
  emit('day:start', {}); assert.equal(p.fruit || 0, 0, 'one night short');
  for (let i = 0; i < 6; i++) emit('day:start', {});
  assert.equal(p.fruit, TREE_HOLD, 'it holds three');
  use(x + 1, y + 1, 'hoe'); assert.equal(S.bag[fruit], TREE_HOLD); assert.equal(p.fruit, 0);
  assert.match(hear(() => use(x + 1, y + 1, 'hoe')).said.join(), /each morning this season/);
  emit('day:start', {}); emit('season:changed', { to: 'Summer' });
  assert.equal(p.fruit, 0, 'what hung outside drops'); assert.equal(S.placed['greenhouse:3,3'].fruit, TREE_HOLD, 'under glass it stays');
  S.day = 29; emit('day:start', {}); assert.equal(p.fruit, 0, 'and none grows out of season');
  assert.deepEqual([TREE_DAYS, TREE_DAYS + TREE_YEAR, TREE_DAYS + 9 * TREE_YEAR].map((age) => treeQuality({ age })), [0, 1, 3]);
});

test('sprinklers water their own tiles when set down and each morning, and only tilled ones', () => {
  const S = farm(), [x, y] = clearing(5), c = [x + 2, y + 2], key = (dx, dy) => `${c[0] + dx},${c[1] + dy}`;
  for (const d of [[1, 0], [1, 1], [2, 0]]) S.soil[key(...d)] = { w: false, crop: null };
  const wet = () => [[1, 0], [1, 1], [2, 0]].map((d) => S.soil[key(...d)].w);
  S.placed[key(0, 0)] = { kind: 'sprinkler', item: null, nights: 0 }; emit('placed', { map: 'farm', x: c[0], y: c[1], kind: 'sprinkler' });
  assert.deepEqual(wet(), [true, false, false], 'the copper one: the four beside it');
  for (const d of [[1, 0], [1, 1], [2, 0]]) S.soil[key(...d)].w = false;
  S.placed[key(0, 0)].kind = 'sprinkler3'; const report = {}; S.weather = 'sun'; emit('day:start', report);
  assert.deepEqual(wet(), [true, true, true], 'the steel one: two tiles all round'); assert.equal(report.sprinkled, 3);
});

test('the mill grinds overnight, never more than it was given; the shed lets you in only once built', () => {
  const S = farm(); S.bag.wheat = 5; S.built.mill = true;
  assert.equal(millIn('wheat', 6), false); assert.equal(millIn('stone', 1), false); assert.equal(millIn('wheat', 3), true);
  assert.equal(S.bag.wheat, 2); assert.deepEqual(millCollect(), [], 'nothing by day');
  const r = {}; emit('day:end', r); assert.equal(r.milled, 3); emit('day:end', {});
  assert.equal(millCollect().length, 1); assert.equal(S.bag.flour, 3); assert.deepEqual(millCollect(), []);
  S.built.shed = true; enterShed(); assert.equal(S.map, 'shed');
  S.built.shed = false; emit('game:loaded'); assert.equal(S.map, 'farm', 'a save inside a shed that is gone comes out');
});

test('the fish pond: stocks one kind, fills to its room, asks once for a gift, and grows to its next size', () => {
  const S = farm(); S.bag.minnow = 0; const fish = 'perch' in S.bag ? 'perch' : Object.keys(S.bag).find((k) => `roe_${k}` in S.bag);
  S.bag[fish] = 2; assert.equal(stockPond(fish), false, 'not built'); S.built.pond = true;
  assert.equal(stockPond('stone'), false); assert.equal(stockPond(fish), true); assert.equal(stockPond(fish), false, 'one stocking');
  luck(0.999, () => { for (let i = 0; i < 40; i++) emit('day:end', {}); });
  assert.equal(S.pond.n, POND.caps[0]); assert.ok(S.pond.ask, 'full, it asks'); assert.equal(S.pond.roe, 0);
  assert.equal(giveAsk(), false); for (const [k, n] of Object.entries(S.pond.ask)) S.bag[k] = n;
  const asked = Object.keys(S.pond.ask); assert.equal(canGive(), true); assert.equal(giveAsk(), true);
  assert.equal(S.pond.cap, POND.caps[1]); assert.ok(asked.every((k) => S.bag[k] === 0));
  luck(0, () => emit('day:end', {})); assert.equal(collectRoe(), 1); assert.equal(S.bag[`roe_${fish}`], 1); assert.equal(collectRoe(), 0);
  while (S.pond.fish) assert.equal(takeFish(), true);
  assert.equal(takeFish(), false); assert.equal(S.pond.cap, POND.caps[0], 'emptied, it starts over'); assert.equal(stockPond(fish), true);
});

test('the slime pen: room for its twenty, gel only after a filled trough', () => {
  const S = farm(); assert.equal(addSlime(), false); S.built.slimepen = true;
  for (let i = 0; i < SLIME_PEN.room; i++) assert.equal(addSlime(), true);
  assert.equal(addSlime(), false, 'full');
  luck(0, () => emit('day:end', {})); assert.equal(collectBalls(), 0, 'the trough was dry');
  S.slimes.trough = S.day; luck(0, () => { emit('day:end', {}); assert.equal(collectBalls(), SLIME_PEN.room * SLIME_PEN.gel[0]); });
});

test('339: every slime you own is in the pen, and none leaves it, sits in the trough or on another', () => {
  const S = farm(); S.built.slimepen = true; S.time = 720;
  for (let i = 1; i <= SLIME_PEN.room; i++) { addSlime(); assert.equal(penSlimes().length, i); }
  const was = penSlimes().map((s) => [s.x, s.y]), saved = JSON.stringify(S);
  const roll = Math.random; Math.random = () => assert.fail('it rolls its own dice');
  try {
    for (let i = 0; i < 60 * 120; i++) {
      stepSlimes(1 / 60);
      for (const s of penSlimes()) assert.ok(s.x >= SLIME_LIFE.left && s.x <= SLIME_LIFE.right && s.y >= SLIME_LIFE.top && s.y <= SLIME_LIFE.bottom && inPen(s.tx, s.ty), `${s.x},${s.y}`);
    }
  } finally { Math.random = roll; }
  const herd = penSlimes(); for (const a of herd) for (const b of herd) if (a !== b) assert.ok(Math.hypot(a.tx - b.tx, a.ty - b.ty) > 4, 'one on another');
  assert.ok(herd.filter((s, i) => Math.hypot(s.x - was[i][0], s.y - was[i][1]) > 3).length > 5, 'they get about');
  assert.equal(JSON.stringify(S), saved, 'nothing is saved');
  S.slimes.n = 3; assert.equal(penSlimes().length, 3);
});

test('chests: room by kind of item, every quality kept, what a lifted chest held goes to the lost and found', () => {
  const S = farm(), [x, y] = clearing(3);
  S.placed[`${x},${y}`] = { kind: 'chest', item: null, nights: 0 }; S.kit.chest = 0; emit('game:loaded'); placePlayer('farm', x + 1, y, 'left');
  const kinds = Object.keys(S.bag).slice(0, CHEST_ROOM.chest + 1); for (const k of kinds) S.bag[k] = 3;
  for (const k of kinds.slice(0, -1)) assert.equal(store(x, y, k), true, k);
  assert.equal(store(x, y, kinds.at(-1)), false, 'no room for another kind'); assert.equal(S.bag[kinds.at(-1)], 3, 'and it stays in the bag');
  S.bag[kinds[0]] = 2; S.bag[kinds.at(-1)] = 1; assert.equal(storeMatching(x, y), 2, 'only what it already holds');
  assert.equal(take(x, y, kinds[0]), true); assert.equal(S.bag[kinds[0]], 5); assert.equal(take(x, y, kinds[0]), false);
  assert.equal(pickUp(x, y), true); assert.equal(Object.keys(S.lostFound).length, CHEST_ROOM.chest - 1);
  assert.equal(claimLost(kinds[1]), true); assert.equal(S.bag[kinds[1]], 3); assert.equal(claimLost(kinds[1]), false);
  assert.equal(takeAll(x, y), 0);
  S.placed[`${x},${y}`] = { kind: 'sign', item: null, nights: 0 }; writeSign(x, y, `  Beans\n and ${'x'.repeat(99)}`);
  assert.ok(S.placed[`${x},${y}`].text.startsWith('Beans and x') && S.placed[`${x},${y}`].text.length === SIGN_LENGTH);
});

test('a chest opens and says so; the farm computer counts the crops', () => {
  const S = farm(), [x, y] = clearing(3); S.placed[`${x},${y}`] = { kind: 'chest', item: null, nights: 0 }; emit('game:loaded'); placePlayer('farm', x + 1, y, 'left');
  assert.equal(opened('ui:chest', () => use(x, y, 'hoe')), 1);
  assert.match(promptFor({ tx: x, ty: y, tile: TILE.placed, mapId: 'farm', item: 'hoe' }), /^Open the /);
  S.soil = { a: { w: false, crop: { type: 'melon', age: CROPS.melon.days } }, b: { w: false, crop: { type: 'melon', age: 0 } }, c: { w: true, crop: { type: 'melon', age: 0, dead: true } }, d: { crop: null } };
  const r = farmReport('farm'); assert.deepEqual([r.crops, r.ripe, r.dry, r.dead, r.open, r.chests], [2, 1, 1, 1, 1, 1]);
});

test('undo takes back a placing and a pick-up, on the map it was done, for that day only', () => {
  const S = farm(), [x, y] = clearing(3), k = `${x},${y}`; placePlayer('farm', x + 2, y + 2, 'left');
  assert.equal(undo(), false, 'nothing yet');
  S.kit.sprinkler = 1; S.kitSel = 'sprinkler'; use(x, y, 'kit'); assert.equal(S.placed[k]?.kind, 'sprinkler');
  S.map = 'town'; assert.match(hear(undo).said.join(), /Go back there/); S.map = 'farm';
  assert.equal(undo(), true); assert.equal(S.placed[k], undefined); assert.equal(S.kit.sprinkler, 1); assert.equal(MAPS.farm.grid[y][x], TILE.grass);
  use(x, y, 'kit'); pickUp(x, y); assert.equal(undo(), true); assert.equal(S.placed[k]?.kind, 'sprinkler'); assert.equal(S.kit.sprinkler, 0);
  emit('day:start', {}); assert.equal(undo(), false, 'a new day forgets');
});

test('the seed slot turns to the next seed you own, one that grows now first', () => {
  const S = farm({ day: 1 }), now = Object.keys(CROPS).filter((k) => CROPS[k].seasons.includes('Spring')), not = Object.keys(CROPS).filter((k) => !CROPS[k].seasons.includes('Spring'));
  for (const k of Object.keys(CROPS)) S.seeds[k] = 0;
  S.seeds[now[1]] = 2; S.seeds[not[0]] = 9; S.seedSel = now[0];
  cycleSeed(); assert.equal(S.seedSel, now[1]);
  S.seedSel = not[0]; ensureUsefulSeed(); assert.equal(S.seedSel, now[1], 'picking the slot leaves a packet you cannot use now');
  S.seeds[now[1]] = 0; cycleSeed(); assert.equal(S.seedSel, not[0], 'then any you own');
});

test('the night brings the forecast; rain waters the farm alone; a storm kills crops unless a rod catches it', () => {
  const S = farm({ day: 3 }); S.weather = 'sun'; S.forecast = 'rain'; emit('day:end', {});
  assert.equal(S.weather, 'rain'); assert.equal(rainWaters('farm'), true); assert.equal(rainWaters('greenhouse'), false);
  S.soil['4,4'] = { w: false, crop: null }; emit('day:start', {}); assert.equal(S.soil['4,4'].w, true);
  const all = () => { S.soil = {}; MAPS.farm.grid.forEach((row, y) => [...row].forEach((t, x) => { S.soil[`${x},${y}`] = { w: false, crop: { type: 'melon', age: 1 } }; })); };
  let r = {}; all(); S.weather = 'storm'; luck(0.5, () => emit('day:end', r)); assert.equal(r.lightning.caught, 0); assert.ok(r.lightning.struck > 0);
  r = {}; all(); S.weather = 'storm'; for (let i = 0; i < LIGHTNING.strikes; i++) S.placed[`rod${i}`] = { kind: 'lightningrod', item: null, nights: 0 };
  emit('day:end', r); assert.deepEqual(r.lightning, { caught: LIGHTNING.strikes, struck: 0 }); S.placed = {};
  S.weather = 'nonsense'; emit('game:loaded'); assert.ok(weatherNow()); assert.equal(S.weather, 'sun');
});

test('a recipe takes the plainest thing that fills it, from the bag and then the fridge', () => {
  farm(); const honey = fillsFor('honey'); assert.ok(honey.length > 1, 'flower honeys stand in for honey');
  const bag = { [honey[0]]: 1, [honey[1]]: 1 }, fridge = { [honey[0]]: 1 };
  assert.equal(haveIngredient('honey', [bag, fridge]), 3); takeIngredient('honey', 2, [bag, fridge]);
  assert.deepEqual([bag[honey[0]], fridge[honey[0]], bag[honey[1]]], [0, 0, 1], 'the dear one is kept');
});
