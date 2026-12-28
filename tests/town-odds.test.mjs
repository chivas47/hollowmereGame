// 239: the valley's smaller systems, each by what a player would notice breaking: the quest board, the wagon and the
// bookseller, prize tickets and mystery boxes, Sable's challenges, letters, a family, signs, the ridge path, the cart
// line, the village's sights, and the testing shortcuts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm, landed, luck, hear } from './setup.mjs';
import '../src/systems/layouts.js';   // first, as main.js has it
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { runInteractions } from '../src/core/registry.js';
import { today } from '../src/core/time.js';
import { MAPS } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { QUEST } from '../src/data/quests.js';
import { CART, BOOKSELLER, VISITORS, visitorGround, PRIZES, MYSTERY } from '../src/data/market.js';
import { CHALLENGES, CHALLENGE_FROM, MOON_SHOP } from '../src/data/challenges.js';
import { LETTERS, MAILBOX } from '../src/data/mail.js';
import { CHILD, DIVORCE } from '../src/data/family.js';
import { SHORTCUTS, TRUNK } from '../src/data/shortcuts.js';
import { SIGNS, SIGN } from '../src/data/signs.js';
import { CART_ROOM, CART_STOPS } from '../src/data/wing.js';
import { canDeliver, deliver } from '../src/systems/quests.js';
import { cartToday, cartStock, cartLeft, buyCart, bookStock, bookPrice, buyBook, ranchUnlocked, nextPrize, pullPrize, openBox } from '../src/systems/market.js';
import { sableHere, takeChallenge, handInChallenge, challengeLeft, buyMoon } from '../src/systems/challenges.js';
import { checkMail, readLetter } from '../src/systems/mail.js';
import { canAsk, askingTonight, answerChild, nameChild, stageOf, childAt, divorce } from '../src/systems/family.js';
import '../src/systems/signs.js';
import '../src/systems/shortcuts.js';
import '../src/systems/village.js';
import { SCENES } from '../src/data/scenes.js';
import { spawnAreaForage } from '../src/systems/areas.js';
import { SOLID } from '../src/data/tiles.js';
import { moveBox } from '../src/systems/world.js';
import { visitorBrush, tallOf } from '../src/render/visitors.js';
import { cartStops, rideCart } from '../src/systems/wing.js';
import { DEBUG } from '../src/systems/debug.js';

const farm = (fields) => { const S = freshFarm(fields); G.paused = false; G.P2 = null; G.cut = null; emit('game:loaded'); return S; };
const use = (mapId, tx, ty, item = 'item') => landed(runInteractions({ tx, ty, tile: MAPS[mapId].grid[ty][tx], mapId, item }));
const heard = {}; for (const e of ['ui:board', 'ui:cart', 'ui:bookseller', 'ui:prizes', 'ui:mail', 'ui:birth', 'ui:carts']) on(e, () => { heard[e] = (heard[e] || 0) + 1; });
const opens = (e, fn) => { heard[e] = 0; fn(); return heard[e]; };
const find = (mapId, t) => { const g = MAPS[mapId].grid, y = g.findIndex((r) => r.includes(t)); return [g[y].indexOf(t), y]; };
const dayWhen = (ok) => { for (let d = 1; d < 200; d++) { G.S.day = d; if (ok()) return d; } throw new Error('no such day'); };

test('the quest board: two to start, one a morning, three at most, gone after five days, paid once', () => {
  const S = farm({ day: 1 });
  assert.equal(S.quests.length, 2); emit('game:loaded'); assert.equal(S.quests.length, 2, 'a reload posts nothing');
  for (S.day = 2; S.day <= 4; S.day++) emit('day:start', {});
  assert.equal(S.quests.length, QUEST.max); assert.equal(new Set(S.quests.map((q) => q.item)).size, QUEST.max, 'no item asked twice');
  S.day = 30; const r = {}; emit('day:start', r); assert.equal(r.questsExpired, QUEST.max); assert.equal(S.quests.length, 1);
  for (let i = 0; i < 200; i++) { S.quests = []; emit('day:start', {}); const [q] = S.quests; assert.ok(q.n >= 1 && q.reward >= ITEMS[q.item].sell * q.n, `${q.n} ${q.item} for ${q.reward}g pays better than selling it`); }
  const [q] = S.quests, gold = S.gold, pts = S.npcs[q.npc].pts, tickets = S.bag.prizeticket;
  assert.equal(canDeliver(q), false); assert.equal(deliver(q.id), false);
  S.bag[q.item] = q.n + 1; assert.equal(deliver(q.id), true); assert.equal(deliver(q.id), false);
  assert.deepEqual([S.gold, S.bag[q.item], S.quests.length, S.bag.prizeticket], [gold + q.reward, 1, 0, tickets + 1]);
  assert.ok(S.npcs[q.npc].pts > pts);
  assert.equal(opens('ui:board', () => use('village', ...find('village', TILE.questBoard))), 1);
});

test('the wagon stands only on its days, with the same goods all day, a few of each', () => {
  const S = farm({ gold: 1e6 }), at = () => MAPS[CART.map].grid[CART.at.y][CART.at.x];
  dayWhen(() => !cartToday()); emit('day:start', {}); assert.equal(at(), TILE.grass); assert.equal(buyCart(cartStock()[0].key), false);
  dayWhen(cartToday); emit('day:start', {}); assert.equal(at(), TILE.travellingCart);
  const stock = cartStock(); assert.deepEqual(cartStock(), stock); assert.equal(stock.length, CART.goods); assert.notDeepEqual(cartStock(S.day + 7), stock);
  for (const o of stock) assert.ok(o.cost >= CART.minPrice[0] && o.cost >= ITEMS[o.key].sell * CART.mult[0] - 5, `${o.key} at ${o.cost}g cannot be sold back at a profit`);
  const [o] = stock, had = S.bag[o.key], gold = S.gold; while (cartLeft(o)) assert.equal(buyCart(o.key), true);
  assert.equal(buyCart(o.key), false); assert.equal(S.bag[o.key], had + o.n); assert.equal(S.gold, gold - o.n * o.cost);
  S.time = CART.open; assert.equal(opens('ui:cart', () => use(CART.map, CART.at.x, CART.at.y)), 1);
  S.time = CART.close; assert.equal(opens('ui:cart', () => use(CART.map, CART.at.x, CART.at.y)), 0);
});

test('the bookseller sells a power book once, on their two days', () => {
  const S = farm({ gold: 1e6 }), power = bookStock().find((k) => bookPrice(k) === BOOKSELLER.power);
  dayWhen(() => !BOOKSELLER.days.includes(today().d)); assert.equal(buyBook(power), false);
  dayWhen(() => BOOKSELLER.days.includes(today().d)); emit('day:start', {});
  assert.equal(MAPS[BOOKSELLER.map].grid[BOOKSELLER.at.y][BOOKSELLER.at.x], TILE.bookseller);
  assert.equal(buyBook(power), true); assert.equal(S.gold, 1e6 - BOOKSELLER.power); assert.equal(buyBook(power), false); assert.ok(!bookStock().includes(power));
});

test('338: the wagon and the stall sell from every tile they stand on, and give the ground back', () => {
  const S = farm(), spots = (v) => Array.from({ length: v.w }, (_, i) => [v.at.x + i, v.at.y]), tiles = (v) => spots(v).map(([x, y]) => MAPS[v.map].grid[y][x]);
  for (const [v, here, ui] of [[CART, cartToday, 'ui:cart'], [BOOKSELLER, () => BOOKSELLER.days.includes(today().d), 'ui:bookseller']]) {
    dayWhen(here); emit('day:start', {}); S.time = v.open;
    assert.deepEqual(tiles(v), spots(v).map(() => TILE[v.tile]));
    for (const [x, y] of spots(v)) assert.equal(opens(ui, () => use(v.map, x, y)), 1, `${v.name} ${x},${y}`);
    assert.ok(spots(v).some(([x, y]) => !SOLID.has(MAPS[v.map].grid[y + 1][x])), 'you can stand in front');
    const b = visitorBrush(v.art, 'Winter'); assert.deepEqual([b.w, b.h], [v.w * 16 + 8, tallOf(v.art)]);
  }
  dayWhen(() => !cartToday() && !BOOKSELLER.days.includes(today().d)); emit('day:start', {});
  for (const v of VISITORS) assert.ok(tiles(v).every((t) => t === TILE.grass), v.name);
});

test('338: nothing wild grows under them, no scene is played there, and you can walk out from under the wagon', () => {
  const S = farm(); dayWhen(() => !cartToday());
  for (let i = 0; i < 300; i++) { spawnAreaForage(); for (const [map, list] of Object.entries(S.areaForage)) for (const f of list) assert.ok(!visitorGround(map, f.x, f.y), `${f.type} at ${map} ${f.x},${f.y}`); }
  S.areaForage.forest.push({ x: CART.at.x, y: CART.at.y, type: 'morel' }); emit('game:loaded');   // left by an older save
  assert.ok(!S.areaForage.forest.some((f) => visitorGround('forest', f.x, f.y)));
  for (const [who, list] of Object.entries(SCENES)) for (const [at, sc] of Object.entries(list)) {
    if (!sc.map) continue;
    const [a, b] = [sc.from, sc.to];
    for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) assert.ok(!visitorGround(sc.map, x, y), `${who} ${at}`);
    assert.ok(!visitorGround(sc.map, sc.npc[0], sc.npc[1]), `${who} ${at}`);
  }
  dayWhen(cartToday); emit('day:start', {});
  const p = { x: CART.at.x * 16 + 24, y: CART.at.y * 16 + 12 }; for (let i = 0; i < 40; i++) { moveBox(p, 0, 1, undefined, 'forest'); }
  assert.ok(p.y > (CART.at.y + 1) * 16, 'out in front of it');
});

test('prize tickets turn the machine through its list in order; mystery boxes always hold something', () => {
  const S = farm(); assert.equal(pullPrize(), null);
  S.bag.prizeticket = PRIZES.length + 1;
  for (const p of [...PRIZES, PRIZES[0]]) { assert.deepEqual(nextPrize(), p); const had = S.bag[p.key]; pullPrize(); assert.equal(S.bag[p.key], had + p.n); }
  assert.equal(S.bag.prizeticket, 0);
  S.bag.mysterybox = 0; assert.equal(openBox(), null);
  for (const roll of [0, 0.3, 0.6, 0.9, 0.9999]) { S.bag.mysterybox = 1; const got = luck(roll, openBox); assert.ok(ITEMS[got.key] && got.n > 0); assert.equal(S.bag.mysterybox, 0); }
  luck(MYSTERY.find, () => emit('gather', { skill: 'mining', xp: 1 })); assert.equal(S.bag.mysterybox, 0);
  luck(0, () => emit('gather', { skill: 'mining', xp: 1 })); assert.equal(S.bag.mysterybox, 1);
  assert.equal(ranchUnlocked('chicken'), false); S.built.coop = true; assert.equal(ranchUnlocked('chicken'), true);
});

test('Sable: from the second year, one challenge at a time, paid in moonstones, or lost when its days run out', () => {
  let S = farm({ day: CHALLENGE_FROM - 1 }); assert.equal(sableHere(), false); assert.equal(takeChallenge('stones'), false);
  S.day = CHALLENGE_FROM; emit('day:start', {}); assert.equal(S.challenge.offer.length, 2);
  const [key, other] = S.challenge.offer; assert.equal(takeChallenge(key), true); assert.equal(takeChallenge(other), false);
  assert.equal(handInChallenge('nothing'), 0);
  S.challenge.active = { key: 'harvest', due: S.day + 1, given: 0 }; S.bag.melon = 250;
  assert.equal(handInChallenge('melon'), CHALLENGES.harvest.n, 'no more than asked'); assert.equal(S.bag.melon, 250 - CHALLENGES.harvest.n);
  assert.equal(S.challenge.gems, CHALLENGES.harvest.gems); assert.equal(S.challenge.active, null);
  S.challenge.active = { key: 'harvest', due: S.day, given: 5 }; assert.equal(challengeLeft(), CHALLENGES.harvest.n - 5);
  emit('day:start', {}); assert.ok(S.challenge.active, 'its last day counts'); S.day++; emit('day:start', {}); assert.equal(S.challenge.active, null);
  const once = MOON_SHOP.find((o) => o.once); S.challenge.gems = once.gems * 2 - 1; assert.equal(buyMoon(once.key), true); assert.ok(S.wardrobe[once.hat]);
  S.challenge.gems = 999; assert.equal(buyMoon(once.key), false, 'once'); assert.equal(buyMoon('gemcopier'), true); assert.equal(S.kit.gemcopier, 1);
});

test('letters: each comes once, waits at the mailbox in order, and its gift is in the bag when read', () => {
  const S = farm({ day: 1 }); assert.deepEqual(S.mail, ['welcome', 'fenn-Spring']);
  checkMail(); assert.equal(S.mail.length, 2);
  assert.equal(opens('ui:mail', () => use('farm', MAILBOX.x, MAILBOX.y)), 1); assert.deepEqual(S.mailRead, ['welcome']);
  assert.equal(readLetter().id, 'fenn-Spring'); assert.equal(readLetter(), null);
  checkMail(); assert.equal(S.mail.length, 0, 'read ones do not come back');
  S.npcs.ines.pts = 400; const honey = S.bag.honey; checkMail(); assert.deepEqual(S.mail, ['ines-4']); readLetter(); assert.equal(S.bag.honey, honey + 3);
  for (const l of LETTERS) for (const k of Object.keys(l.attach || {})) assert.ok(ITEMS[k], `${l.id} sends ${k}`);
});

test('a family: a spouse asks, a yes brings a baby fourteen days on, who grows, is hugged once a day, and stays after a divorce', () => {
  const S = farm({ day: 10 }), id = 'ines'; Object.assign(S.npcs[id], { married: true, pts: CHILD.hearts * 100 }); S.spouse = id; S.upgrades.house = CHILD.houseTier - 1;
  assert.equal(canAsk(), false, 'no nursery'); S.upgrades.house = CHILD.houseTier; assert.equal(canAsk(), true);
  S.roommate = true; assert.equal(canAsk(), false, 'a roommate never asks'); S.roommate = false;
  luck(0, () => emit('day:start', {})); assert.equal(askingTonight(), true); answerChild(true); assert.equal(canAsk(), false, 'one on the way');
  S.day = S.baby.due - 1; emit('day:start', {}); assert.equal(S.children.length, 0);
  S.day++; assert.equal(S.day, 10 + 1 + CHILD.days); assert.equal(opens('ui:birth', () => emit('day:start', {})), 1);
  nameChild(0, '  Bramble the Second of Hollowmere '); assert.equal(S.children[0].name.length, 16); nameChild(0, ' '); assert.ok(S.children[0].name);
  const ages = [0, CHILD.crawl, CHILD.toddler].map((n) => { S.day = S.children[0].born + n; return stageOf(S.children[0]); }); assert.deepEqual(ages, ['baby', 'crawler', 'toddler']);
  S.map = 'house'; const p = childAt(0); use('house', p.x, p.y); use('house', p.x, p.y); assert.equal(S.children[0].love, CHILD.hug, 'once a day');
  S.gold = DIVORCE.cost - 1; assert.equal(divorce(), false); S.gold++; assert.equal(divorce(), true);
  assert.deepEqual([S.gold, S.spouse, S.npcs[id].pts, S.children.length], [0, null, 0, 1]);
});

test('signs stand on open ground and read out; the ridge path opens for a copper axe, for good, both ways', () => {
  const S = farm(), [map, s] = Object.entries(SIGNS).flatMap(([m, l]) => l.map((x) => [m, x])).find(([m, x]) => MAPS[m].grid[x.y][x.x] === SIGN);
  assert.match(hear(() => use(map, s.x, s.y)).said.join(), /\w/);
  for (const [m, l] of Object.entries(SIGNS)) for (const x of l) assert.ok(!/\{(?!farm\})/.test(x.text), `${m}: ${x.text}`);
  const { ridge } = SHORTCUTS, t = ridge.trunks[0], open = () => ridge.exits.filter((e) => MAPS[e.map].exits[e.at.join()]).length;
  S.map = t.map; assert.equal(MAPS[t.map].grid[t.y][t.x], TRUNK); assert.equal(open(), 0);
  assert.match(hear(() => use(t.map, t.x, t.y, 'hoe')).said.join(), /copper axe/i);
  S.upgrades.axe = 0; const e0 = S.energy; use(t.map, t.x, t.y, 'axe'); assert.equal(S.energy, e0, 'a basic axe only reads the hint');
  S.upgrades.axe = 1; const wood = S.bag.hardwood; let n = 0; while (!S.shortcuts.ridge && n < 50) { S.energy = 200; use(t.map, t.x, t.y, 'axe'); n++; }
  assert.ok(n > 1 && n < 50); assert.equal(S.bag.hardwood, wood + ridge.drops.hardwood); assert.equal(open(), 2);
  assert.ok(ridge.trunks.every((k) => MAPS[k.map].grid[k.y][k.x] === TILE.path)); emit('game:loaded'); assert.equal(open(), 2);
  farm(); assert.equal(open(), 0, 'another farm has not cut it');
});

test('the cart line runs between its three stops once the boiler room is mended', () => {
  const S = farm(); assert.equal(rideCart('quarry'), false); S.restore.rooms[CART_ROOM] = true;
  assert.deepEqual(cartStops('town').map((s) => s.key), Object.keys(CART_STOPS).filter((k) => k !== 'town'));
  for (const k of Object.keys(CART_STOPS)) { assert.equal(rideCart(k), true); assert.equal(S.map, CART_STOPS[k].map); }
  assert.equal(rideCart('moon'), false);
});

test('the village: the fountain and a cottage\'s back say something', () => {
  farm(); for (const t of [TILE.fountain, TILE.cottage]) assert.equal(hear(() => runInteractions({ tx: 0, ty: 0, tile: t, mapId: 'village', item: 'item' })).said.length, 1);
});

test('the testing shortcuts still do what they say', () => {
  const S = farm({ day: 3 }); DEBUG.gold(); assert.equal(S.gold, freshGold() + 1000);
  DEBUG.build(); assert.ok(S.built.coop && S.built.barn); S.hp = 1; DEBUG.heal(); assert.equal(S.hp, S.maxHp);
  S.energy = 1; DEBUG.energy(); assert.equal(S.energy, S.maxEnergy); DEBUG.seeds(); assert.ok(Object.values(S.seeds).every((n) => n >= 0));
  DEBUG.day(); assert.equal(S.day, 4); DEBUG.season(); assert.equal(today().season, 'Summer'); assert.equal(today().d, 1);
  for (const k of ['ore', 'grow', 'xp', 'music']) DEBUG[k]();
});
const freshGold = () => { const S = G.S, g = freshFarm().gold; G.S = S; return g; };
