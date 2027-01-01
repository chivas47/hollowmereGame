// Roadmap 449: the mine in two-player. What a player would notice breaking: your floor emptied because farmer two walked
// into another place with creatures, being pulled up to floor 1 because they came in, and hazards that see only you.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G, me } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { emit, on } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import { FLOORS } from '../src/data/floors.js';
import { LAVA } from '../src/data/hollow.js';
import { FLOOD, SAND, SINK } from '../src/data/sunken.js';
import { LEDGE } from '../src/data/climbs.js';
import { TILE } from '../src/data/tiles.js';
import { BOMBS, FUSE } from '../src/data/guild.js';
import { join, leave, asThem, partnerUse } from '../src/systems/partner.js';
import { placePlayer } from '../src/systems/world.js';
import { MINE, enterMine, leaveMine } from '../src/systems/mine.js';
import { slimes, shots, creaturesOn, spawnSlimes, spawnFloor, hitMonster } from '../src/systems/monsters.js';
import { hurtPlayer } from '../src/systems/health.js';
import { act } from '../src/systems/interact.js';
import { stonesFalling, tremor } from '../src/systems/tremors.js';
import { lines, phaseOf } from '../src/systems/vents.js';
import { gustNow } from '../src/systems/gusts.js';
import { banks } from '../src/systems/smoke.js';
import { bombs, throwBomb } from '../src/systems/treasure.js';
import { state } from '../src/systems/floorKit.js';
import '../src/systems/floods.js';
import '../src/systems/rifts.js';
import '../src/systems/sinkholes.js';
import '../src/systems/floors.js';
import { freshFarm } from './setup.mjs';

const at = (who, x, y, map = 'mine') => Object.assign(who, { map, x: x * T + 8, y: y * T + 12 });
const on2 = (x, y) => [Math.floor(G.P2.x / T), Math.floor((G.P2.y - 2) / T)].join() === `${x},${y}`;
const run = (s, dt = 0.05) => { for (let t = 0; t < s - 1e-9; t += dt) runUpdaters(dt); };
const mine = () => MAPS.mine.grid;
let heard = []; on('toast', (m) => heard.push([G.partnerActing ? 'p2' : 'you', m]));
const told = (who, part) => heard.some(([w, m]) => w === who && m.includes(part));
// An open floor with nothing on it but what the test puts there, both farmers down.
function bare(n = 3) {
  enterMine(n); slimes.length = 0;
  Object.assign(MINE, { tremor: null, flood: null, vents: null, gust: null, smoke: null, rocks: {} });
  const g = mine(); for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++) g[y][x] = TILE.caveFloor;
  at(G.S, 8, 8); at(G.P2, 14, 8); heard = [];
  return g;
}
const alone = () => at(G.S, 20, 15, 'farm');   // you are at home, farmer two stays down
beforeEach(() => {
  leave(); freshFarm(); emit('game:loaded'); slimes.length = 0;
  Object.assign(G, { paused: false, keys: {}, lock: false, cut: null, hurtT: 0, graceT: 0, block: 0, dialog: { you: false, p2: false } });
  G.S.partner.picked = true; G.S.time = 720; placePlayer('farm', 20, 15, 'down'); join();
  G.S.hp = G.S.maxHp = 100; G.S.partner.hp = G.S.partner.maxHp = 100; heard = [];
});

test('each map keeps its own creatures while a farmer is on it, and loses them when the last one leaves', () => {
  enterMine(3); const floor = creaturesOn('mine').length; assert.ok(floor);
  asThem(() => { at(me(), 10, 10, 'wilds'); emit('map:changed', 'wilds'); spawnSlimes('wilds', 4); });
  assert.deepEqual([creaturesOn('mine').length, creaturesOn('wilds').length], [floor, 4]);
  asThem(() => { at(me(), 10, 10, 'village'); emit('map:changed', 'village'); });
  assert.deepEqual([creaturesOn('mine').length, creaturesOn('wilds').length], [floor, 0]);
  leaveMine(); assert.equal(slimes.length, 0);
});

test('a busy floor opens its ladder while farmer two fights elsewhere', () => {
  enterMine(3); slimes.length = 0; MINE.busy = true;
  emit('mine:floor', { floor: 3, rng: Math.random, zone: 'hollow', eff: 3, busy: true });
  asThem(() => { at(me(), 10, 10, 'wilds'); emit('map:changed', 'wilds'); spawnSlimes('wilds', 2); });
  for (const m of creaturesOn('mine')) { m.hidden = m.shell = false; m.bs = undefined; m.ph = undefined; hitMonster(m, 1e9); }
  for (const m of creaturesOn('mine')) hitMonster(m, 1e9);
  assert.equal(MINE.busy, false); assert.equal(creaturesOn('wilds').length, 2);
});

test('creatures on both maps go for the farmer there, and a glob flies on when the other changes map', () => {
  bare(); const a = spawnFloor('slime', 10, 8, 3), [b] = (alone(), at(G.S, 10, 10, 'wilds'), spawnSlimes('wilds', 1), creaturesOn('wilds'));
  Object.assign(b, { x: G.S.x + 30, y: G.S.y }); const far = [Math.hypot(a.x - G.P2.x, a.y - G.P2.y), 30];
  shots.push({ map: 'mine', x: 5 * T, y: 5 * T, vx: 0, vy: 0, t: 9, dmg: 1, color: '#fff' });
  emit('map:changed', 'wilds'); assert.equal(shots.length, 1);
  run(1.5);
  assert.ok(Math.hypot(a.x - G.P2.x, a.y - G.P2.y) < far[0]); assert.ok(Math.hypot(b.x - G.S.x, b.y - G.S.y) < far[1]);
});

test('whoever comes in joins the floor the other is on, and it stays as it was', () => {
  enterMine(7); const g = mine(), n = creaturesOn('mine').length; at(G.S, 9, 9); const you = [G.S.x, G.S.y];
  asThem(() => { at(me(), 12, 3, 'wilds'); enterMine(1); });
  assert.equal(MINE.floor, 7); assert.equal(mine(), g); assert.equal(creaturesOn('mine').length, n);
  assert.deepEqual([G.S.x, G.S.y], you, 'you are not moved'); assert.ok(on2(2, 1), 'they stand at the landing');
  leaveMine(); assert.equal(G.P2.map, 'mine'); assert.ok(MINE.band, 'the floor is still theirs');
  enterMine(1, 'peak'); assert.deepEqual([MINE.floor, MINE.zone, G.S.map], [7, 'hollow', 'mine'], 'and you join them');
});

test('you went down alone, then farmer two joined the game: their coming in does not move you', () => {
  leave(); enterMine(7); at(G.S, 9, 9); const you = [G.S.x, G.S.y]; join(); at(G.P2, 12, 2, 'wilds'); G.P2.dir = 'up';
  partnerUse(); run(0.1);
  assert.deepEqual([G.P2.map, MINE.floor, G.S.x, G.S.y], ['mine', 7, ...you]);
});

test('the way in asks for no floor while the other is down there; alone it does', () => {
  let asked = 0; on('ui:mineEntrance', () => { asked++; });
  const door = (who) => { at(who, 12, 2, 'wilds'); who.dir = 'up'; };
  door(G.S); act(); assert.equal(asked, 1);
  asThem(() => enterMine(5)); door(G.S); act();
  assert.equal(asked, 1); assert.deepEqual([G.S.map, MINE.floor], ['mine', 5]);
});

test('with the other farmer still at the landing, they come down beside them, not on top of them', () => {
  enterMine(3); asThem(() => enterMine(1)); const d = Math.hypot(G.S.x - G.P2.x, G.S.y - G.P2.y);
  assert.ok(d >= T && d <= 2 * T);
});

test('with the landing gone, they come down beside the other farmer', () => {
  const g = bare(); g[1][2] = TILE.lava; alone(); enterMine(1);
  assert.ok(Math.hypot(G.S.x - G.P2.x, G.S.y - G.P2.y) <= 2 * T);
});

test('a ladder still takes both', () => {
  bare(3); enterMine(4); assert.ok(Math.hypot(G.S.x - G.P2.x, G.S.y - G.P2.y) <= 2 * T);
  at(G.P2, 14, 8); asThem(() => enterMine(5)); assert.ok(Math.hypot(G.S.x - G.P2.x, G.S.y - G.P2.y) <= 2 * T);
});

test('a hurt while farmer two acts is theirs', () => {
  bare(); asThem(() => hurtPlayer(20, 0, 0)); assert.equal(G.S.hp, 100); assert.ok(G.S.partner.hp < 100);
});

for (const together of [true, false]) {
  const who = together ? 'both farmers' : 'farmer two alone', hurt = () => { assert.ok(G.S.partner.hp < 100, 'farmer two'); if (together) assert.ok(G.S.hp < 100, 'you'); else assert.equal(G.S.hp, 100); };
  const bareFor = (...a) => { const g = bare(...a); if (!together) alone(); return g; };

  test(`tremors reach ${who}`, () => {
    bareFor(); MINE.tremor = { every: [0.1, 0.1], rocks: [1, 1], near: 2, warn: 0.5, hurt: 0.2 };
    run(0.15); assert.equal(stonesFalling().length, together ? 2 : 1); MINE.tremor.every = [99, 99];
    if (together) asThem(() => { const was = { ...G.P2 }; at(me(), 20, 20, 'wilds'); emit('map:changed', 'wilds'); Object.assign(G.P2, was); });   // leaving does not stop them
    run(0.6); hurt(); assert.ok(told('p2', 'A stone crashes')); assert.equal(told('you', 'A stone crashes'), together);
  });

  test(`rising water reaches ${who}`, () => {
    enterMine(41, 'cavern'); for (let n = 42; !MINE.flood; n++) enterMine(n, 'cavern');
    slimes.length = 0; Object.assign(MINE.flood, { start: 99, chill: 0.1 }); mine()[2][2] = mine()[3][3] = FLOOD;
    at(G.S, 2, 2); at(G.P2, 3, 3); if (!together) alone();
    run(1.2); hurt();
  });

  test(`fire vents burn ${who}`, () => {
    bareFor(); MINE.vents = { lines: [0, 0], period: [3, 3], warn: 1, blast: 1, hurt: 0.2 };
    lines().push({ cells: [[8, 8], [14, 8]], period: 3, offset: 0 });
    run(3.2); hurt(); assert.ok(phaseOf(lines()[0]));
  });

  test(`gusts push ${who}, and smoke drifts for them`, () => {
    bareFor(); MINE.gust = { every: [0.1, 0.1], warn: 0.1, blow: 1, push: 1, dirs: { right: 1 } };
    MINE.smoke = { radius: [2, 2], drift: 10, vision: 40 }; banks().push({ x: 100, y: 100, r: 20 });
    const was = [G.S.x, G.P2.x]; run(0.8);
    assert.equal(gustNow().phase, 'blow'); assert.ok(G.P2.x > was[1] + 5); assert.equal(G.S.x > was[0] + 5, together); assert.notDeepEqual([banks()[0].x, banks()[0].y], [100, 100]);
  });

  test(`sinking sand swallows farmer two with ${who} there`, () => {
    const g = bareFor(); g[8][14] = SAND; const floor = MINE.floor;
    run(SINK.still + SINK.warn + 0.3);
    assert.ok(told('p2', 'sand starts to give')); assert.ok(MINE.floor > floor); assert.equal(G.P2.map, 'mine');
    if (together) assert.ok(Math.hypot(G.S.x - G.P2.x, G.S.y - G.P2.y) <= 2 * T, 'you come along'); else assert.equal(G.S.map, 'farm');
  });

  test(`a crumbling bridge drops farmer two with ${who} there`, () => {
    const g = bareFor(); run(0.1); g[8][15] = LAVA.crumble; at(G.P2, 15, 8);
    run(LAVA.delay + 0.3);
    assert.equal(g[8][15], LAVA.tile); assert.ok(G.S.partner.hp < 100); assert.equal(G.S.hp, 100); assert.ok(on2(14, 8), 'back on their own solid ground');
  });
}
test('over a ledge farmer two drops a floor', () => {
  const g = bare(3); alone(); MINE.gust = { every: [99, 99], dirs: { down: 1 } }; g[8][14] = LEDGE; run(0.1);
  assert.equal(MINE.floor, 2); assert.equal(G.P2.map, 'mine'); assert.ok(G.S.partner.hp < 100); assert.equal(G.S.map, 'farm');
});

test('two standing together share one fall of stones', () => {
  bare(); at(G.P2, 9, 8); MINE.tremor = { every: [99, 99], rocks: [4, 4], near: 3, warn: 1, hurt: 0.1 };
  assert.equal(tremor().length, 5, 'one fall of four, and the one over farmer two');
});

test('a bomb hurts whoever stands by it, and its fuse burns while farmer two is there', () => {
  bare(); at(G.P2, 9, 8); const [kind] = Object.keys(BOMBS); G.S.kit[kind] = 1; G.S.kitSel = kind; throwBomb(10, 8); assert.equal(bombs.length, 1); alone();
  run(FUSE + 0.2); assert.equal(bombs.length, 0); assert.ok(G.S.partner.hp < 100); assert.equal(G.S.hp, 100);
});

test('a rune floor and a caving floor run for farmer two alone', () => {
  enterMine(6, 'hollow', 'runes'); const runes = state().runes; slimes.length = 0; at(G.P2, 14, 8); alone();
  for (const u of runes) { at(G.P2, u.x, u.y); run(0.05); }
  assert.ok(state().done);
  at(G.P2, 14, 8, 'farm'); enterMine(6, 'hollow', 'collapse'); slimes.length = 0; at(G.P2, 2, 1); alone();
  run(FLOORS.collapse.start + 3, 0.25); assert.ok(G.S.partner.hp < 100); assert.equal(G.S.hp, 100);
});
