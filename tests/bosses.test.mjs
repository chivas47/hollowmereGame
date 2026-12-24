// v347: a boss is a creature entry (data/monsters.js `boss`), and what makes it a boss (its size, health bar, calls,
// rage, boss music, its own Bestiary card) works for any boss anywhere, not only the Gravewarden in its catacombs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { MONSTERS, kindsFor, HP_SCALE } from '../src/data/monsters.js';
import { BESTIARY_ORDER, whereLives } from '../src/data/bestiary.js';
import { LOOT, lootPerDefeat } from '../src/data/loot.js';
import { slimes, spawnBoss, hitMonster } from '../src/systems/monsters.js';
import { musicContext } from '../src/systems/musicDirector.js';
import '../src/systems/guild.js';   // counts defeats by kind
import { placePlayer, solidAt } from '../src/systems/world.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { ZONES } from '../src/data/zones.js';
import { enterMine } from '../src/systems/mine.js';
import { T } from '../src/core/constants.js';
import { freshFarm } from './setup.mjs';

const W = MONSTERS.gravewarden;
const onFarm = () => {
  freshFarm(); G.paused = false; G.P2 = null; G.S.hp = G.S.maxHp = 1e6;
  placePlayer('farm', 10, 12, 'right');
  slimes.length = 0;
  return spawnBoss('farm', 'gravewarden', 14, 12);
};

test('the Gravewarden is its own creature: its stats, size, Bestiary card and drops', () => {
  const m = onFarm();
  assert.equal(m.kind, 'gravewarden'); assert.ok(m.boss);
  assert.equal(m.hp, W.hp * HP_SCALE); assert.equal(m.maxHp, W.hp * HP_SCALE);   // v404 assert.equal(m.dmg, W.dmg); assert.equal(m.scale, W.boss.scale);
  assert.equal(BESTIARY_ORDER[BESTIARY_ORDER.length - 1], 'gravewarden', 'the bosses come last in the Bestiary');
  assert.match(whereLives('gravewarden'), /catacombs/);
  assert.ok(LOOT.gravewarden.length >= 2);
  assert.ok(lootPerDefeat('gravewarden').boneshard >= 8 * lootPerDefeat('rattler').boneshard, 'about ten rattlers in one');
  assert.equal(W.xp, 10 * MONSTERS.rattler.xp);
  for (const z of ['hollow', 'cavern', 'vent']) for (const f of [1, 60, 160]) assert.ok(!kindsFor(z, f).includes('gravewarden'), 'never drawn by a floor');
});

test('anywhere, a boss calls its creatures past each mark and rages low on health', () => {
  const m = onFarm();
  m.hp = m.maxHp * 0.6; runUpdaters(0.02);
  assert.equal(slimes.filter((x) => x.kind === W.boss.calls[0]).length, W.boss.calls[1], 'first mark: its call, round it');
  runUpdaters(0.02);
  assert.equal(slimes.length, 1 + W.boss.calls[1], 'each mark calls once');
  m.hp = m.maxHp * 0.3; runUpdaters(0.02);
  assert.equal(slimes.length, 1 + 2 * W.boss.calls[1]);
  assert.equal(m.speed, W.boss.rageSpeed);
});

test('a boss near you plays the boss music, and its fall is a defeat like any other', () => {
  const m = onFarm();
  assert.equal(musicContext(G.S, 1e6).boss, true);
  hitMonster(m, 1e9);
  assert.ok(!slimes.includes(m));
  assert.equal(G.S.slain.gravewarden, 1, 'counted as itself, not as a rattler');
});

// 262: the Drowned Regent, slow in a hall with no pillars, never touched a farmer who stepped back between swings.
test('a guardian that just comes at you can reach you: its lair has pillars to back into, or it is quick', () => {
  let open = 0;
  for (const Z of Object.values(ZONES)) for (const { guardian } of (Z.bands?.list || []).filter((b) => b.guardian)) {
    const m = MONSTERS[guardian.kind], g = guardian.plan, solid = (x, y) => SOLID.has(g[y]?.[x]);
    if (m.move !== 'walk' && m.move !== 'fly') continue;   // the others rush or leap at you
    let pillars = 0;   // solid tiles you can walk all round
    for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++) if (solid(x, y) && !solid(x - 1, y) && !solid(x + 1, y) && !solid(x, y - 1) && !solid(x, y + 1)) pillars++;
    if (pillars < 4) { open++; assert.ok(m.speed >= 28, `${m.name}: ${pillars} pillars, speed ${m.speed}`); }
    assert.ok(m.boss.rageSpeed > m.speed, m.name);
  }
  assert.equal(open, 2, 'the Ember Wyrm and the Drowned Regent');
});

// 260: with a guardian near a wall or lava, one in four of its creatures rose inside it.
test('what a guardian calls rises on open floor it can reach you from, wherever in its lair the guardian stands', () => {
  for (const [zone, floor] of [['hollow', 20], ['hollow', 40], ['hollow', 60], ['hollow', 80], ['hollow', 100], ['hollow', 120], ['cavern', 20], ['cavern', 40]]) {
    freshFarm(); G.paused = false; G.P2 = null; enterMine(floor, zone); G.cut = null; G.S.hp = G.S.maxHp = 1e6;
    const boss = slimes.find((m) => m.boss), g = MAPS.mine.grid, fly = MONSTERS[boss.kind].move === 'fly';
    const open = (x, y) => g[y]?.[x] !== undefined && !solidAt(x * T + 8, y * T + 8, 'mine');
    const lair = new Set(['2,1']); for (const k of lair) { const [x, y] = k.split(',').map(Number); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (open(a, b)) lair.add(`${a},${b}`); }
    assert.ok(lair.size > 100, `${boss.kind}'s lair is walked from its ladder`);
    for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++) {
      if (!lair.has(`${x},${y}`) && !(fly && lair.has(`${x - 2},${y}`))) continue;   // a flier over the lava too
      slimes.length = 0; slimes.push(boss); G.cut = null; G.paused = false;   // floor 100 opens on a scene
      Object.assign(boss, { x: x * T + 8, y: y * T + 12, marks: [0.66], hp: boss.maxHp * 0.6, cs: undefined });
      runUpdaters(0.001);
      const called = slimes.filter((m) => m !== boss);
      assert.ok(called.length >= MONSTERS[boss.kind].boss.calls[1]);
      for (const m of called) assert.ok(lair.has(`${Math.floor(m.x / T)},${Math.floor((m.y - 2) / T)}`), `${boss.kind} at ${x},${y}: a ${m.kind} at ${Math.floor(m.x / T)},${Math.floor(m.y / T)}`);
    }
  }
});
