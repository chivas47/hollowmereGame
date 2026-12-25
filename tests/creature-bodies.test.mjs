// 282 (Nuno: slimes could not be hit, and jumped about inside the walls). What overlaps a solid tile may walk through it
// (world.js moveBox), so no creature may ever stand in one; and what can hurt you can be struck.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { runUpdaters } from '../src/core/registry.js';
import { HOTBAR } from '../src/data/hotbar.js';
import { MAPS } from '../src/data/maps.js';
import { MONSTERS } from '../src/data/monsters.js';
import { MONSTER_ART } from '../src/data/monsterSheet.js';
import { MONSTERS as SHEET } from '../src/data/sprites.js';
import { TILE } from '../src/data/tiles.js';
import { act } from '../src/systems/interact.js';
import { enterMine } from '../src/systems/mine.js';
import '../src/systems/floors.js';
import { slimes, spawnAt, bodyAt, hitMonster, inSight, shove, strikeArea, stabLine } from '../src/systems/monsters.js';
import { blocked, nearestOpen, placePlayer, CREATURE_BOX } from '../src/systems/world.js';
import { special, resetSpecials } from '../src/systems/specials.js';
import { WEAPONS, WEAPON_KINDS } from '../src/data/weapons.js';
import { COMBO, CHOP } from '../src/data/animation.js';
import { freshFarm, wield } from './setup.mjs';

const walks = (m) => !['fly', 'phase'].includes(MONSTERS[m.kind].move) && !MONSTERS[m.kind].fly && (!m.bs || m.bs === 'up');
const stuck = () => slimes.filter((m) => walks(m) && blocked(m.x, m.y, CREATURE_BOX, 'mine'));
const run = (secs, each = () => {}) => { for (let i = 0; i < secs * 30; i++) { G.S.hp = G.S.maxHp; runUpdaters(1 / 30); each(i); } };
function floor(n, zone = 'hollow') { freshFarm(); G.paused = false; G.P2 = null; G.S.cutscenes = new Proxy({}, { get: () => 1, has: () => true }); enterMine(n, zone); G.cut = null; G.S.hp = G.S.maxHp = 1e9; }
// An open room on the mine, with walls where asked, and you in it at tile (10, 8).
function room(dir = 'right', walls = []) {
  floor(5); slimes.length = 0;
  for (let y = 3; y < 13; y++) for (let x = 5; x < 17; x++) MAPS.mine.grid[y][x] = TILE.caveFloor;
  for (const [x, y] of walls) MAPS.mine.grid[y][x] = TILE.caveWall;
  placePlayer('mine', 10, 8, dir); G.S.slot = HOTBAR.indexOf('sword');
  run(1);
}
const slime = (dx, dy) => { const [m] = spawnAt('mine', [{ kind: 'slime', x: 12, y: 10 }]); return Object.assign(m, { x: G.S.x + dx, y: G.S.y + dy, hp: 1e6, still: 9 }); };

test('no creature comes up in a wall, and none gets into one, chased, wandering or thrown', () => {
  for (const [zone, floors] of [['hollow', [2, 7, 12, 23, 34, 47, 66, 88]], ['cavern', [3, 14, 27]], ['vent', [2, 5]], ['peak', [2, 5]]]) for (const n of floors) {
    floor(n, zone);
    assert.deepEqual(stuck().map((m) => m.kind), [], `${zone} ${n}: at first`);
    run(6, (i) => { const m = slimes[i % slimes.length]; if (m && i % 7 === 0) hitMonster(m, 0.01, Math.cos(i) * 260, Math.sin(i) * 260); assert.equal(stuck().length, 0, `${zone} ${n}: at ${i}`); });
  }
});

test('a creature something solid lands on steps clear of it, and does not walk on through', () => {
  room();
  const m = slime(24, 0); m.still = 0;
  MAPS.mine.grid[Math.floor((m.y - 1) / T)][Math.floor(m.x / T)] = TILE.caveWall;
  run(0.1);
  assert.equal(stuck().length, 0);
  assert.ok(Math.hypot(m.x - G.S.x - 24, m.y - G.S.y) < T * 1.5, 'only to the nearest open place');
});

test('the nearest open place is where you are if that is open, and null with none about', () => {
  room('right', [[12, 8]]);
  assert.deepEqual(nearestOpen(11 * T + 8, 8 * T + 8, CREATURE_BOX, 'mine'), { x: 11 * T + 8, y: 8 * T + 8 });
  assert.deepEqual(nearestOpen(12 * T + 2, 8 * T + 8, CREATURE_BOX, 'mine'), { x: 12 * T - 6, y: 8 * T + 8 });
  for (const row of MAPS.mine.grid) row.fill(TILE.caveWall);
  assert.equal(nearestOpen(11 * T + 8, 8 * T + 8, CREATURE_BOX, 'mine'), null);
});

test('the wind does not push a creature into the wall it stands against', () => {
  room('right', [[13, 8]]);
  const m = slime(0, 0); Object.assign(m, { x: 13 * T - 6, y: 8 * T + 8 });
  for (let i = 0; i < 60; i++) shove(m, 1, 0);
  assert.equal(m.x, 13 * T - 6);
});

test('creatures keep to their own map while you are on another', () => {
  room('right', [[13, 7], [13, 8], [13, 9]]);
  const m = slime(0, 0); Object.assign(m, { x: 12 * T + 8, y: 8 * T + 8, still: 0 });
  G.P2 = { map: 'mine', x: 15 * T, y: 8 * T + 8, dir: 'left', slot: 0, hurtT: 9, keys: {} };
  placePlayer('farm', 12, 9, 'down');
  try { run(3, () => assert.ok(!blocked(m.x, m.y, CREATURE_BOX, 'mine'))); assert.ok(m.x <= 13 * T - 6 || Math.abs(m.y - 8 * T - 8) > 12, 'stopped by the wall'); } finally { G.P2 = null; }
});

test('a slime close enough to hurt you is struck by every blow of the combo, whichever way you face', () => {
  for (const dir of ['right', 'left', 'up', 'down']) for (const [dx, dy] of [[0, 0], [0, 10], [0, -10], [10, 0], [-10, 0], [7, -7]]) {
    room(dir);
    const m = slime(dx, dy), at = { x: G.S.x, y: G.S.y };
    for (const blow of ['sweep', 'chop', 'spin']) {
      Object.assign(G.S, at); Object.assign(m, { x: at.x + dx, y: at.y + dy, kx: 0, ky: 0, hp: 1e6, still: 9 }); G.hurtT = 9;
      act();
      for (let i = 0; i < 20; i++) runUpdaters(1 / 60);
      assert.ok(m.hp < 1e6, `facing ${dir}, slime at ${dx},${dy}: the ${blow}`);
    }
  }
});

test('a wall you both stand under does not shield a creature; one between you does', () => {
  room('right', Array.from({ length: 12 }, (_, i) => [5 + i, 7]));
  const m = slime(26, 0);
  G.S.y = m.y = 8 * T + 4;   // as close under it as you can stand
  assert.ok(inSight(m));
  MAPS.mine.grid[8][11] = TILE.caveWall; Object.assign(m, { x: 12 * T + 8 });
  assert.equal(inSight(m), false);
});

test('every creature is as wide to a blow as it is drawn, a big slime wider than its pieces', () => {
  for (const kind of Object.keys(MONSTERS)) { const b = MONSTER_ART[SHEET.kinds[kind]?.shape || kind].body; assert.ok(b.every((n) => n >= 3 && n <= 12), kind); }
  const [front, back] = MONSTER_ART.slime.body;
  assert.equal(bodyAt({ kind: 'slime', x: 50 }, 90), 50 + front);
  assert.equal(bodyAt({ kind: 'slime', x: 50 }, 10), 50 - back);
  assert.ok(bodyAt({ kind: 'mossslime', x: 50 }, 90) > bodyAt({ kind: 'mossslime', x: 50, small: true }, 90));
});

test('the pieces of a slime that carried the key do not carry it too', () => {
  room();
  const [m] = spawnAt('mine', [{ kind: 'mossslime', x: 12, y: 10 }]);
  Object.assign(m, { key: true, keeper: true });
  hitMonster(m, 1e6);
  assert.equal(slimes.length, 2);
  assert.ok(slimes.every((o) => o.small && !o.key && !o.keeper));
});

test('every creature that is on you is struck by every blow of every weapon, specials too, whichever way you face', () => {
  room();
  const X = G.S.x, Y = G.S.y;
  for (const key of ['oldblade', 'dirk', 'club', 'ashstaff']) {
    wield(key);
    const { kind } = WEAPONS[key], blows = [...COMBO[kind].keys(), ...(kind === 'sword' ? [] : ['special'])];   // the sword's special is its block
    for (const k of Object.keys(MONSTERS)) for (const [dir, dx, dy] of [['right', -8, 7], ['left', 8, -7], ['up', 0, 9], ['down', 0, -9]]) {   // on you, a little behind: the hardest place to strike
      slimes.length = 0; resetSpecials(); runUpdaters(1); runUpdaters(1);
      const [m] = spawnAt('mine', [{ kind: k, x: 12, y: 10 }]); slimes.length = 1;
      const pin = () => {
        Object.assign(G.S, { x: X, y: Y, dir, hp: G.S.maxHp }); G.hurtT = 9;
        Object.assign(m, { x: X + dx, y: Y + dy, kx: 0, ky: 0, hp: 1e6, frozen: 0, still: 99, hidden: false, shell: false });
        if (m.bs) { m.bs = 'up'; m.bt = 99; } if (m.ph) { m.ph = 'solid'; m.pt = 99; }
      };
      for (const blow of blows) {
        pin();
        if (blow === 'special') { runUpdaters(1); pin(); special(); } else act();
        for (let t = 0; t < Math.ceil(WEAPON_KINDS[kind].cooldown * 20) + 1; t++) runUpdaters(1 / 20);
        assert.ok(m.hp < 1e6, `${key}, blow ${blow}, facing ${dir}: ${k} at ${dx},${dy}`);
      }
    }
  }
});

test('a stab does not count a creature\'s width twice: it reaches a slime where its line and footprint end', () => {
  room();
  const seg = stabLine(G.S.x, G.S.y, 'right', 16), end = 16 + CHOP.hit.tip + CHOP.hit.half, front = Math.max(CHOP.hit.foot, MONSTER_ART.slime.body[0]);
  const m = slime(0, 0), strike = (d) => { Object.assign(m, { x: G.S.x + d, y: G.S.y, face: true, hp: 1e6 }); return strikeArea(G.S.x, G.S.y - 4, 0, 1, 1, [1, 0], 0, seg); };
  assert.equal(strike(end + front), 1);
  assert.equal(strike(end + front + 1), 0);
});
