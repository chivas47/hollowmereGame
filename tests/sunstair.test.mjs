// Roadmap 279: the Sunless Stair, the wind over the Dunes and the surveyor's pages (data/sunstair.js, data/dunewinds.js;
// systems/sunstair.js, systems/dunewinds.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit, on } from '../src/core/events.js';
import { runUpdaters, runInteractions, collectLights } from '../src/core/registry.js';
import { merge } from '../src/core/state.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { ITEMS } from '../src/data/items.js';
import { WEAPONS } from '../src/data/weapons.js';
import { DUNES as D, DISC_KEYS, freshDunes } from '../src/data/dunes.js';
import { STAIR, hallOf, hallPlan, litBy, allLit, startsOf, freshStair } from '../src/data/sunstair.js';
import { WIND, PAGES, TRUTH, windy, windDay, wagonAt, wagonGoods } from '../src/data/dunewinds.js';
import { slimes, hitMonster, damageOf } from '../src/systems/monsters.js';
import { here, enterHall, turnHere, openLanding, useStair } from '../src/systems/sunstair.js';
import { marks } from '../src/systems/lairKit.js';
import { CALM, grown } from '../src/data/lairs.js';
import { promptFor } from '../src/core/registry.js';
import '../src/systems/lairMood.js';   // his entrance, its card and sound (319)
import { useWagon, findPage, forecast } from '../src/systems/dunewinds.js';
import { dig, newDay, setDunes, sunUp } from '../src/systems/dunes.js';
import { owns, giveGear, equip } from '../src/systems/gear.js';
import { placePlayer } from '../src/systems/world.js';
import { bossFight } from '../src/systems/bossFights.js';
import { howToFight, HOW } from '../src/data/bestiary.js';
import { musicContext, pickTrack } from '../src/systems/musicDirector.js';
import { freshFarm, hear, landed, luck } from './setup.mjs';

const tick = (n = 1, dt = 0.05) => { for (let i = 0; i < n; i++) { G.hurtT = 9; runUpdaters(dt); } };
const start = (dunes = {}, more = {}) => {
  freshFarm(more); G.S.cutscenes.boss_sunlessking = 1; Object.assign(G, { paused: false, dialog: { you: false, p2: false }, P2: null, hurtT: 9 }); slimes.length = 0;
  G.S.dunes = { ...freshDunes(), discs: [...DISC_KEYS], gate: true, eyes: ['north'], beaten: true, chests: ['hoard'], token: true, ...dunes }; G.S.time = 12 * 60; emit('game:loaded');
};
const still = Array.from({ length: 60 }, (_, i) => i + 1).find((d) => !windy(d)), gusty = Array.from({ length: 60 }, (_, i) => i + 1).find(windy);
const answer = () => here.hall.answer.forEach((t, i) => { if (!here.solved && here.turns[i] !== t) turnHere(i); });

test('every hall of any week can be solved, is not solved as found, and is the same each time you ask', () => {
  for (let week = 0; week < 40; week++) for (let n = 1; n < STAIR.halls; n++) {
    const h = hallOf(week, n), P = hallPlan(n);
    assert.ok(allLit(h, h.answer), `week ${week}, hall ${n} has an answer`); assert.equal(litBy(h, h.turns).length, 0);
    assert.equal(h.glass.length, P.glass); assert.equal(h.mirrors.length, P.mirrors + P.spare);
    if (week < 3) assert.deepEqual(hallOf(week, n), h);
  }
  assert.notDeepEqual(hallOf(1, 5).mirrors, hallOf(2, 5).mirrors, 'another week, another hall');
});

test('the stair opens once the hoard is, and goes down hall by hall as each is lit', () => {
  start({ chests: [] }); const [x, y] = STAIR.from; assert.equal(MAPS.sunvault.grid[y][x], TILE.caveFloor);
  G.S.dunes.chests = ['hoard']; setDunes(); assert.equal(MAPS.sunvault.grid[y][x], TILE.sunStair);
  useStair(); assert.equal(G.S.map, 'sunstair'); assert.ok(slimes.length);
  const down = () => MAPS.sunstair.grid[STAIR.down[1]][STAIR.down[0]];
  for (let n = 1; n <= 3; n++) {
    assert.equal(here.hall.n, n); assert.equal(down(), TILE.vaultDoor); answer(); assert.ok(here.solved, `hall ${n}`); assert.equal(down(), TILE.sunStair);
    assert.equal(G.S.sunstair.best, n);
    if (n < 3) runInteractions({ tx: STAIR.down[0], ty: STAIR.down[1], tile: down(), mapId: 'sunstair', item: 'sword' });
  }
});

test('a landing: its chest waits for the light, pays once a week, and is a place to start from', () => {
  start(); let asked = null; on('ui:sunstair', (o) => { asked = o.starts; });
  enterHall(3); openLanding(); assert.deepEqual(G.S.sunstair.chests, [], 'shut in the dark');
  answer(); openLanding(); assert.equal(G.S.bag.goldbar, 3); openLanding(); assert.equal(G.S.bag.goldbar, 3);
  enterHall(3); answer(); openLanding(); assert.equal(G.S.bag.goldbar, 3, 'nor by coming back');
  G.S.day += 7; enterHall(3); answer(); openLanding(); assert.equal(G.S.bag.goldbar, 6, 'a new week');
  placePlayer('sunvault', 21, 3, 'up'); useStair(); assert.deepEqual(asked, [1, 4]); assert.deepEqual(startsOf(0), [1]); assert.deepEqual(startsOf(12), [1, 4, 7, 10]);
});

test('the beam burns the dead that stand in it, and leaves alone what does not', () => {
  start(); enterHall(1); slimes.splice(2);
  const [a, b] = slimes; for (const m of [a, b]) Object.assign(m, { kind: 'wraith', hp: 500, speed: 0 });
  const [sx, sy] = here.hall.sun; Object.assign(a, { x: (sx + 2) * 16 + 8, y: sy * 16 + 10 }); Object.assign(b, { x: 20 * 16, y: (sy > 8 ? 4 : 12) * 16 });
  G.S.x = b.x; tick(11); assert.ok(a.hp < 500); assert.equal(b.hp, 500);
});

test('the Sunless King: no blade touches him till the sun does; he puts it out, calls the dead, and falls once', () => {
  start(); G.S.sunstair.best = 11; enterHall(12);
  const m = here.king; assert.ok(m.shade); assert.ok(m.dmg >= 20);
  const hp = m.hp; hitMonster(m, 50); assert.equal(m.hp, hp, 'not in the dark');
  const put = () => { const [x, y] = here.hall.sun; Object.assign(m, { x: (x + 1) * 16 + 8, y: y * 16 + 10, kx: 0, ky: 0, still: 0 }); };
  put(); tick(); assert.equal(m.shade, false); hitMonster(m, 50); assert.ok(m.hp < hp);
  const turns = here.turns.join(); m.open = 0.01; tick(); assert.ok(m.shade, 'dark again'); assert.notEqual(here.turns.join(), turns, 'he turned a mirror');
  put(); tick(); assert.ok(m.shade, 'the light does not take at once'); tick(60);
  const n = slimes.length; m.hp = m.maxHp * 0.6; tick(); assert.equal(slimes.length, n + 3);
  const glows = () => collectLights({ mapId: 'sunstair', viewer: null }).filter((l) => l.x === m.x && l.rate === 5).length;
  assert.equal(m.stage, 2); assert.equal(glows(), 0); m.hp = m.maxHp * 0.3; tick(); assert.equal(m.stage, 3); assert.equal(glows(), 1, 'on fire at the last, he lights the hall (293)');
  put(); m.still = 0; tick(); hitMonster(m, 1e6); tick(); assert.equal(glows(), 0);
  assert.ok(here.solved && G.S.sunstair.king); assert.ok(owns('sunbrand')); assert.equal(slimes.filter((o) => o.called).length, 0, 'the called lie down too');
  openLanding(); assert.equal(G.S.bag.umbritebar, 3);
  enterHall(12); hitMonster(Object.assign(here.king, { shade: false }), 1e6); tick(); assert.equal(Object.values(G.S.gear.items).filter((p) => p.base === 'sunbrand').length, 1);
});

test('the Sunless King fights like a guardian (294): held still and harmless by the sun, with a panel, a card, music and advice of his own', () => {
  start(); const cards = [], fell = []; on('boss:card', (c) => cards.push(c)); on('boss:fell', (e) => fell.push(e.kind));
  enterHall(12); const m = here.king, H = STAIR.king.hints, hint = () => bossFight('sunstair').hint;
  assert.equal(cards.at(-1).name, 'The Sunless King'); assert.equal(bossFight('farm'), null);
  assert.equal(hint(), H.dark); assert.equal(bossFight('sunstair').marks.length, STAIR.king.calls - 1);
  const c = musicContext(); assert.ok(c.boss); assert.equal(pickTrack(c).layer, 'boss');
  const [x, y] = here.hall.sun; Object.assign(m, { x: (x + 1) * 16 + 8, y: y * 16 + 10, still: 0 }); tick(); assert.equal(m.shade, false); assert.equal(hint(), H.open);
  Object.assign(G.S, { x: m.x + 40, y: m.y, hp: 100, maxHp: 100 }); const at = [m.x, m.y];
  for (let i = 0; i < 100; i++) { if (i === 50) { G.S.x = m.x + 4; hitMonster(m, 5, 200, 0); } G.hurtT = 0; runUpdaters(0.05); }
  assert.deepEqual([m.x, m.y], at, 'he stays on his knees where the sun found him, struck or not'); assert.equal(G.S.hp, 100, 'and hurts nobody');
  G.S.x = 20 * 16; m.open = 0.01; tick(); assert.equal(hint(), H.shut); turnHere(here.dark); assert.equal(hint(), H.cloak); Object.assign(m, { x: 20 * 16, y: 12 * 16, still: 0 }); tick(70); assert.ok(m.x !== 20 * 16 || m.y !== 12 * 16, 'then he comes on');
  assert.equal(hint(), H.dark);
  assert.notEqual(howToFight('sunlessking'), HOW.walk); assert.match(howToFight('sunlessking'), /mirror/);
  Object.assign(m, { shade: false, open: 5 }); hitMonster(m, 1e6); tick(); assert.deepEqual(fell, ['sunlessking']); assert.ok(cards.at(-1).fell); assert.equal(bossFight('sunstair'), null);
});

// 321: the King's own blow, and his dark over the mirror by the sun.
const king = () => { start(); enterHall(12); here.unseen = false; Object.assign(G.S, { hp: 100, maxHp: 100 }); return here.king; };
const inBeam = (m) => { const [x, y] = here.hall.sun; Object.assign(m, { x: (x + 1) * 16 + 8, y: y * 16 + 10, kx: 0, ky: 0, still: 0 }); };
const until = (ok, secs = 20) => { for (let t = 0; t < secs; t += 0.05) { if (ok()) return t; tick(); } assert.fail('it never came'); };

test('when the King puts the light out, his dark is on the mirror by the sun: no light past it until you clear it (321)', () => {
  const m = king(), [sx, sy] = here.hall.sun; inBeam(m); tick(); assert.equal(m.shade, false); m.open = 0.01; tick();
  const i = here.dark, [x, y] = here.hall.mirrors[i], asks = () => promptFor({ tx: x, ty: y, tile: MAPS.sunstair.grid[y][x], mapId: 'sunstair', item: 'sword' });
  assert.equal(y, sy, 'the first on its way'); assert.ok(x > sx && here.hall.mirrors.every(([a, b]) => b !== sy || a >= x));
  assert.match(asks(), /clear/i); const turned = here.turns.join();
  const use = () => runInteractions({ tx: x, ty: y, tile: MAPS.sunstair.grid[y][x], mapId: 'sunstair', item: 'sword' });
  use(); assert.equal(here.dark, null); assert.equal(here.turns.join(), turned, 'the first press only clears it'); assert.match(asks(), /turn/i);
  use(); assert.notEqual(here.turns.join(), turned, 'then it turns as ever');
  m.shade = false; m.open = 0.01; tick(); enterHall(12); assert.equal(here.dark, null, 'a hall begins with none');
});

test('the dark closes in on you: it follows, settles in time to step clear, and cannot take you in the light (321)', () => {
  const M = STAIR.king.move, SPEED = 62;
  for (let n = 1; n <= STAIR.king.calls; n++) assert.ok(grown(STAIR.king, n).move.falls >= n);
  assert.ok(M.lock - M.r / SPEED >= 0.2, 'time to see it settle, and to walk out from its middle');
  const blow = (where, step) => {
    const m = king(); Object.assign(m, { x: 18 * 16, y: 11 * 16, speed: 0 }); Object.assign(G.S, where);
    until(() => marks.length); const k = marks[0]; assert.equal(k.F.m, m); assert.ok(m.still > 0, 'he stands while he does it');
    G.S.x += 8; tick(); assert.ok(Math.abs(k.shape.circle[0] - G.S.x) < 0.01, 'it follows');
    until(() => k.t <= M.lock - 0.05); const at = k.shape.circle[0]; G.S.x += step; tick(); assert.equal(k.shape.circle[0], at, 'then it has settled');
    while (!k.down) { G.hurtT = 0; runUpdaters(0.05); }
    return G.S.hp;
  };
  const open = { x: 12 * 16, y: 12 * 16 + 8 };
  assert.ok(blow(open, 0) < 100); assert.equal(blow(open, M.r + 4), 100, 'stepped out');
  const [sx, sy] = [1, 8]; assert.equal(blow({ x: (sx + 1) * 16, y: sy * 16 + 10 }, 0), 100, 'in the light');
});

test('the King goes quiet no longer than a guardian does, and what he was about to do ends with him (321)', () => {
  for (let n = 1; n <= STAIR.king.calls; n++) {
    const m = king(); Object.assign(m, { x: 18 * 16, y: 11 * 16, speed: 0 }); m.calls = 0; m.stage = n; here.fight.D = grown(STAIR.king, n); Object.assign(G.S, { x: 12 * 16, y: 12 * 16 + 8 });
    let calm = 0, most = 0; for (let i = 0; i < 30 * 30; i++) { tick(1, 1 / 30); calm = marks.some((k) => !k.down) ? 0 : calm + 1 / 30; most = Math.max(most, calm); }
    assert.ok(most <= CALM, `stage ${n}: ${most.toFixed(1)} s`);
  }
  let m = king(); until(() => marks.length); inBeam(m); tick(); assert.equal(m.shade, false); assert.equal(marks.length, 0, 'the sun stops it'); tick(60); assert.equal(marks.length, 0);
  m = king(); until(() => marks.length); m.shade = false; hitMonster(m, 1e6); tick(2); assert.equal(marks.length, 0, 'so does his end');
  king(); until(() => marks.length); enterHall(12); assert.equal(marks.length, 0, 'and leaving');
});

test('the wind: one day a week, foretold; no sun, more marks, and a wagon that is only there that day', () => {
  for (let w = 0; w < 30; w++) assert.equal([1, 2, 3, 4, 5, 6, 7].filter((d) => windy(w * 7 + d)).length, 1);
  start({}, { day: still }); assert.equal(MAPS.desert.grid.flat().includes(TILE.wagon), false); assert.ok(sunUp()); assert.equal(G.S.dunes.digs.length, D.digs);
  start({}, { day: gusty }); assert.equal(sunUp(), false); assert.equal(G.S.dunes.digs.length, D.digs + WIND.digs); assert.match(forecast(), /today/);
  const [x, y] = wagonAt(gusty); assert.equal(MAPS.desert.grid[y][x], TILE.wagon); assert.equal(MAPS.desert.grid[y][x + 1], TILE.wagon);
  useWagon(); const [k, n] = Object.entries(wagonGoods(gusty))[0]; assert.equal(G.S.bag[k], n); useWagon(); assert.equal(G.S.bag[k], n); assert.equal(G.S.dunes.pages, 1);
  G.S.day++; newDay(); assert.equal(MAPS.desert.grid[y][x], TILE.grass);
  for (const [a, b] of WIND.wagons) for (const q of [a, a + 1]) assert.ok(!SOLID.has(MAPS.desert.grid[b][q]) && !SOLID.has(MAPS.desert.grid[b + 1][q]), 'open ground, and room to stand');
  G.S.day = windDay(0) - 0; if (!windy(G.S.day)) assert.match(forecast(), /gets up on \w+day/);
});

test('the pages come in order and are all to be had; then the middle sister was not lying', () => {
  start({}, { day: still }); const [x, y] = TRUTH.at;
  dig(x, y); assert.equal(G.S.dunes.truth, false, 'nobody believes her yet');
  const mark = G.S.dunes.digs[0].split(',').map(Number); luck(0, () => dig(...mark)); assert.equal(G.S.dunes.pages, 1);
  while (findPage()); assert.equal(G.S.dunes.pages, PAGES.length); assert.equal(findPage(), false);
  placePlayer('desert', x, y + 1, 'up'); landed(runInteractions({ tx: x, ty: y, tile: MAPS.desert.grid[y][x], mapId: 'desert', item: 'hoe' }));
  assert.ok(G.S.dunes.truth && owns('noonring'));
  const n = Object.values(G.S.gear.items).length; assert.deepEqual(hear(() => dig(x, y)).said, []); assert.equal(Object.values(G.S.gear.items).length, n);
});

test('the noon ring works by day only; the Sunbrand is the best blade there is', () => {
  start(); const at = (h) => { G.S.time = h * 60; return damageOf(); }, plain = at(12); equip(giveGear('noonring'), 'ring1');
  assert.ok(Math.abs(at(12) / plain - 1.15) < 1e-9); assert.equal(at(20), plain);
  assert.ok(Object.entries(WEAPONS).every(([k, w]) => k === 'sunbrand' || w.damage < WEAPONS.sunbrand.damage));
});

test('a save keeps the Stair and the pages, drops junk, and everything they give is an item', () => {
  assert.deepEqual(merge({}).sunstair, freshStair());
  const kept = { best: 7, week: 4, chests: [3, 6], king: false }; assert.deepEqual(merge({ sunstair: { ...kept } }).sunstair, kept);
  assert.deepEqual(merge({ sunstair: { best: 99, week: 'x', chests: [3, 3, 5, 'toString'], king: 1 }, dunes: { pages: 40 } }).sunstair, { best: 12, week: -1, chests: [3], king: true });
  assert.equal(merge({ dunes: { pages: 40 } }).dunes.pages, PAGES.length);
  for (const k of [...Object.values(STAIR.chests), ...WIND.goods].flatMap(Object.keys)) assert.ok(ITEMS[k], k);
});

test('a farm saved on the Stair wakes in a hall it has reached', () => {
  start(); G.S.sunstair.best = 6; G.S.map = 'sunstair'; emit('game:loaded'); assert.equal(here.hall.n, 7); assert.equal(G.S.map, 'sunstair');
});

test('two farmers: down there together they go on together, and one who follows joins the hall under way', () => {
  start(); enterHall(2); const h = here.hall;
  G.P2 = { map: 'sunstair', x: 5 * 16, y: 5 * 16, dir: 'down' }; enterHall(3);
  assert.deepEqual([G.P2.x, G.P2.y], [G.S.x, G.S.y]); assert.notEqual(here.hall, h);
  turnHere(0); const turns = here.turns.join(); placePlayer('sunvault', 21, 3, 'up'); useStair();
  assert.equal(G.S.map, 'sunstair'); assert.equal(here.hall.n, 3); assert.equal(here.turns.join(), turns, 'not begun again'); G.P2 = null;
});
