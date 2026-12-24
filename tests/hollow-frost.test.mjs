// Roadmap 120d: the Frost Halls (Hollow floors 41-60). Long halls with ice across them: on ice you slide until
// something stops you or the ice ends; the ice cleats (on a peg by the Frozen Lake, floor 50) stop the sliding;
// creatures drift on ice and chargers skid. Floor 60: the Rimehorn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { MAPS } from '../src/data/maps.js';
import { ROCKS } from '../src/data/minerals.js';
import { BANDS, ICE, bandOf } from '../src/data/hollow.js';
import { distances, halls } from '../src/systems/hollowGen.js';
import { rng } from '../src/render/pixel.js';
import { runInteractions, runUpdaters } from '../src/core/registry.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { slimes, hitMonster, spawnAt } from '../src/systems/monsters.js';
import { velocity, setVelocity } from '../src/systems/traction.js';
import { SURFACES } from '../src/data/surfaces.js';
import '../src/systems/player.js';
import { placePlayer, playerTile } from '../src/systems/world.js';
import '../src/systems/treasure.js';
import { equip, giveGear } from '../src/systems/gear.js';
import { freshFarm } from './setup.mjs';

const F = BANDS.find((b) => b.id === 'frost');
const grid = () => MAPS.mine.grid;
const run = (secs, keys = {}) => { G.keys = keys; for (let t = 0; t < secs; t += 1 / 60) runUpdaters(1 / 60); G.keys = {}; };
const onLake = () => { freshFarm(); G.S.day = 2; enterMine(50); G.paused = false; G.lock = false; G.cut = null; G.dialog = { you: false, p2: false }; G.S.hp = G.S.maxHp = 1e6; slimes.length = 0; };

test('Frost floors are long halls with ice across them, everything reachable', () => {
  freshFarm();
  for (let day = 1; day <= 8; day++) for (let f = 41; f <= 59; f++) {
    if (f === 50) continue;
    G.S.day = day; enterMine(f);
    const g = grid(), d = distances(g, 2, 1), open = g.flat().filter((t) => t !== 'X');
    assert.equal(g[0].length, bandOf(f).size.w); assert.equal(MAPS.mine.theme, 'frost');
    assert.match(MAPS.mine.name, /^The Frost Halls, floor \d+$/);
    const ice = open.filter((t) => t === ICE.tile).length;
    assert.ok(ice > 0.12 * open.length && ice < 0.55 * open.length, `floor ${f}: ice ${ice} of ${open.length}`);
    g.forEach((row, y) => row.forEach((t, x) => { if (t !== 'X' && t !== 'U') assert.ok(d[y][x] >= 0, `floor ${f} day ${day}: ${x},${y} reachable`); }));
    for (const m of slimes) assert.notEqual(g[Math.floor(m.y / T)][Math.floor(m.x / T)], ICE.tile, 'creatures start on dry floor');
  }
});

test('rocks standing on the ice stop slides and never hide the ladder', () => {
  let stoppers = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const made = halls(rng(seed * 17), bandOf(45), () => 'r');
    stoppers += made.noLadder.length;
    for (const k of made.noLadder) { const [x, y] = k.split(',').map(Number); assert.equal(made.grid[y][x], 'r'); }
  }
  assert.ok(stoppers > 20, `stoppers turn up (${stoppers})`);
  freshFarm();
  for (let day = 1; day <= 10; day++) { G.S.day = day; enterMine(44); if (MINE.ladder) assert.ok(ROCKS[grid()[MINE.ladder.split(',')[1]][MINE.ladder.split(',')[0]]]); }
});

test('on ice you move by momentum: you glide on when you let go, speed bleeds away slowly, and you can still steer', () => {
  onLake();   // the Frozen Lake: ice x 4-18, y 4-11, pillars at (8,6), (14,9), (11,4), (11,11)
  placePlayer('mine', 3, 7, 'right');
  run(0.35, { right: true });   // walk onto the ice
  assert.equal(grid()[playerTile().ty][playerTile().tx], ICE.tile, 'on the ice');
  const x0 = G.S.x, v0 = velocity(G.S).x;
  assert.ok(v0 > 30, `you carry your walking speed onto it (${v0.toFixed(0)} px/s)`);
  run(0.5);
  assert.ok(G.S.x > x0 + 10, 'you glide on with no key held');
  const v1 = velocity(G.S).x;
  assert.ok(v1 > 0.7 * v0 && v1 < v0, `and slow only a little (${v0.toFixed(0)} to ${v1.toFixed(0)})`);
  run(0.4, { left: true });
  assert.ok(velocity(G.S).x < v1, 'pressing the other way slows you');
  assert.ok(velocity(G.S).x > 0, 'but not at once: it is hard to stop');
  run(2, { left: true });
  assert.ok(velocity(G.S).x < 0, 'given time, you turn round');
});

test('ice has a top speed, and walls bounce you back a little', () => {
  onLake();
  placePlayer('mine', 5, 8, 'right');
  run(4, { right: true, down: false });
  const top = Math.hypot(velocity(G.S).x, velocity(G.S).y);
  assert.ok(top <= SURFACES.ice.max * 62 + 1, `capped (${top.toFixed(0)} px/s)`);
  onLake();
  placePlayer('mine', 7, 6, 'right'); setVelocity(G.S, 80, 0);   // gliding at the pillar at (8, 6)
  run(0.3);
  assert.ok(velocity(G.S).x < 0, 'it pushes you back');
  assert.ok(Math.abs(velocity(G.S).x) <= 80 * SURFACES.ice.bounce + 1, 'softly');
});

test('a slide stops at the next floor; on dry ground and in cleats you walk as ever', () => {
  onLake();
  placePlayer('mine', 6, 7, 'right'); setVelocity(G.S, 60, 0);
  enterMine(51);
  assert.equal(velocity(G.S).x, 0, 'a new floor: no leftover glide');
  onLake();
  G.S.wardrobe.icecleats = true; G.S.outfit.shoes = 'icecleats'; equip(giveGear('icecleats'), 'boots');   // v398: grip comes from the boots worn as gear
  placePlayer('mine', 6, 7, 'right');
  const x0 = G.S.x;
  run(0.3, { right: true }); const walkedTo = G.S.x;
  run(0.3);
  assert.ok(walkedTo > x0 + 5, 'cleats: you walk');
  assert.equal(G.S.x, walkedTo, 'and stop when you let go');
});

test('the cleats hang on a peg by the Frozen Lake, once', () => {
  freshFarm(); G.S.day = 2; enterMine(50);
  assert.equal(MINE.special, 'landmark'); assert.match(MAPS.mine.name, /^The Frozen Lake, floor 50$/);
  assert.equal(slimes.length, 0);
  const y = grid().findIndex((r) => r.includes(ICE.peg)), x = grid()[y].indexOf(ICE.peg);
  assert.ok(y > 0);
  runInteractions({ tx: x, ty: y, tile: ICE.peg, mapId: 'mine', item: 'hoe' });
  assert.equal(G.S.wardrobe.icecleats, true);
  assert.equal(grid()[y][x], ICE.pegEmpty);
  enterMine(50);
  assert.equal(grid()[y][x], ICE.pegEmpty, 'still empty on the next visit');
});

test('creatures drift on ice; a charger\'s rush skids on', (t) => {
  t.mock.method(Math, 'random', () => 0.5);   // each creature has its own pace (systems/gait.js): the middle one
  freshFarm(); G.S.day = 2; enterMine(50); G.paused = false; G.dialog = { you: false, p2: false };
  placePlayer('mine', 2, 7, 'right'); G.S.hp = G.S.maxHp = 1e6;
  const [m] = spawnAt('mine', [{ kind: 'skeleton', x: 12, y: 7 }]);
  Object.assign(m, { speed: 20, dmg: 0 }); setVelocity(m, 30, 0);   // gliding right, away from you
  const x0 = m.x;
  runUpdaters(0.02); runUpdaters(0.02);
  assert.ok(velocity(m).x > 25, `it keeps gliding the old way (${velocity(m).x.toFixed(1)} px/s)`);
  assert.ok(m.x > x0, 'and moves with it, though it wants to come at you');
  const [c] = spawnAt('mine', [{ kind: 'ram', x: 12, y: 8 }]);
  Object.assign(c, { cs: 'charge', ct: 0.001, cn: 1, cdx: 1, cdy: 0, dmg: 0 });
  runUpdaters(0.02);
  assert.equal(c.skid, true); assert.equal(c.cs, 'charge', 'still rushing: it skids');
});

test('floor 60, the Rimehorn: alone on its rink; it falls, the ladder opens, its hoard once', () => {
  freshFarm(); G.S.day = 2;
  enterMine(60);
  assert.equal(MINE.special, 'guardian');
  assert.ok(!grid().flat().includes('L'));
  assert.equal(Object.values(MINE.chests).find((c) => c.find)?.find, 'emberboots', 'floor 60\'s find still waits');
  const boss = slimes.find((m) => m.boss);
  assert.ok(boss?.kind === 'rimehorn' && slimes.length === 1);
  assert.equal(grid()[Math.floor(boss.y / T)][Math.floor(boss.x / T)], ICE.tile, 'it stands on the ice');
  const bars = G.S.bag.ironbar;
  hitMonster(boss, 1e6);
  assert.equal(grid()[F.guardian.ladder.y][F.guardian.ladder.x], 'L');
  assert.ok(G.S.hollow.beaten.includes('frost'));
  assert.equal(G.S.bag.ironbar, bars + F.guardian.hoard.ironbar);
});
