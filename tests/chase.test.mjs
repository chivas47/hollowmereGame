// Roadmap 268: no pillar is a place where a guardian can never reach you, and nothing comes to rest inside a wall (what
// overlaps one may walk through it, world.js moveBox).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { MONSTERS } from '../src/data/monsters.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { ZONES } from '../src/data/zones.js';
import { slimes, spawnBoss, spawnFloor, hitMonster } from '../src/systems/monsters.js';
import { fights, fightOn } from '../src/systems/lairs.js';
import { lairOf, marks } from '../src/systems/lairKit.js';
import { clearWay, wayTo } from '../src/systems/chase.js';
import { enterMine } from '../src/systems/mine.js';
import { blocked, placePlayer, CREATURE_BOX } from '../src/systems/world.js';
import '../src/systems/briarwild.js';
import '../src/systems/catacombs.js';
import { freshFarm } from './setup.mjs';

const BOSSES = Object.keys(MONSTERS).filter((k) => MONSTERS[k].boss), WHERE = {};
for (const [zone, Z] of Object.entries(ZONES)) for (const b of Z.bands?.list || []) if (b.guardian) WHERE[b.guardian.kind] = [zone, b.to];
const put = (o, [x, y]) => Object.assign(o, { x: x * T + 8, y: y * T + 10 });
const run = (secs, each = () => {}) => { for (let t = 0; t < secs; t += 1 / 30) { G.S.hp = G.S.maxHp; runUpdaters(1 / 30); if (each()) return true; } return false; };

function lair(kind) {
  freshFarm(); fights.length = marks.length = slimes.length = 0; G.S.cutscenes = new Proxy({}, { get: () => 1, has: () => true });
  G.S.hp = G.S.maxHp = 1e9; let m;
  if (WHERE[kind]) enterMine(WHERE[kind][1], WHERE[kind][0]);
  else if (kind === 'thornback') { placePlayer('briarwild', 39, 28, 'left'); m = spawnBoss('briarwild', kind, 34, 28); } else { placePlayer('crypt', 42, 12, 'up'); emit('game:reset'); runUpdaters(0.01); }
  m ||= slimes.find((o) => o.boss); G.cut = null; run(3);
  return m;
}
// Open places in its room with something solid between them, as [the boss's tile, the farmer's].
function covered(m) {
  const map = G.S.map, g = MAPS[map].grid, open = (x, y) => g[y]?.[x] !== undefined && !SOLID.has(g[y][x]), at = [Math.floor(m.x / T), Math.floor((m.y - 2) / T)];
  const seen = new Set([at.join()]), room = [at], out = [];
  for (const [x, y] of room) for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (!seen.has(`${a},${b}`) && open(a, b) && Math.abs(a - at[0]) <= 9 && Math.abs(b - at[1]) <= 9) { seen.add(`${a},${b}`); room.push([a, b]); }
  for (const [x, y] of room) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let k = 1; while (k < 4 && !open(x + dx * k, y + dy * k)) k++;
    const from = [x - dx, y - dy], to = [x + dx * (k + 2), y + dy * (k + 2)];
    if (k > 1 && k < 4 && seen.has(from.join()) && seen.has(to.join())) out.push([from, to]);
  }
  return out;
}

test('every guardian comes round what you stand behind', () => {
  for (const kind of BOSSES) {
    const all = covered(lair(kind)), some = all.filter((_, i) => i % Math.ceil(all.length / 3) === 0);
    assert.ok(some.length, `${kind}: its room has cover`);
    for (const [from, to] of some) {
      const m = lair(kind); put(m, from); Object.assign(m, { still: 0, cs: undefined });
      const came = run(25, () => { put(G.S, to); for (const o of [...slimes]) if (o !== m) slimes.splice(slimes.indexOf(o), 1); return Math.hypot(m.x - G.S.x, m.y - G.S.y) < 13; });
      assert.ok(came, `${kind} at ${from} never reached a farmer at ${to}`);
    }
  }
});

test('with nothing between, it comes straight', () => {
  const m = lair('rimehorn'); put(m, [10, 8]);
  const f = put({}, [14, 9]), d = Math.hypot(f.x - m.x, f.y - m.y);
  assert.ok(clearWay('mine', m, f));
  assert.deepEqual(wayTo('mine', m, f), [(f.x - m.x) / d, (f.y - m.y) / d]);
  const { x, y } = fightOn('mine').pieces[0]; assert.ok(!clearWay('mine', put({}, [x, y - 2]), put({}, [x, y + 2])), 'a pillar between');
});

test('a sluice never leaves the Mossmother in a pool', () => {
  for (const piece of [0, 1, 2]) for (const x of [2, 5, 6, 7, 9, 15, 16, 17, 18]) for (const y of [5, 7, 11]) {
    const m = lair('mossmother'), F = fightOn('mine'); put(m, [x, y]); put(G.S, [3, 13]); F.next = 99;
    lairOf('mossmother').use(F, F.pieces[piece]); run(2.2);
    if (F.opens) assert.ok(!blocked(m.x, m.y, CREATURE_BOX, 'mine'), `wheel ${piece}, caught at ${x},${y}: left at ${Math.round(m.x)},${Math.round(m.y)}`);
  }
});

test('a slime that splits by a wall, and a beetle coming up, stay out of it', () => {
  lair('rootgnawer'); fights.length = 0;
  const g = MAPS.mine.grid, open = (x, y) => !SOLID.has(g[y][x]);
  for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[0].length - 1; x++) if (open(x, y) && !open(x - 1, y)) {
    slimes.length = 0; const m = put(spawnFloor('mossslime', x, y, 20), [x, y]); m.x -= 3;
    hitMonster(m, 1e6); assert.equal(slimes.length, 2);
    for (const o of slimes) assert.ok(!blocked(o.x, o.y, CREATURE_BOX, 'mine'), `half a slime in the wall at ${x},${y}: ${o.x},${o.y}, from ${m.x},${m.y}`);
  }
  slimes.length = 0;
  const wx = g[2].findLastIndex((_, x) => open(x, 2)) + 1;
  const b = spawnFloor('beetle', wx, 2, 10); put(b, [wx, 2]); put(G.S, [wx - 2, 4]); Object.assign(b, { bs: 'under', bt: 0 });   // under the wall
  assert.ok(blocked(b.x, b.y, CREATURE_BOX, 'mine'));
  assert.ok(run(10, () => b.bs === 'rise'), 'it comes up');
  assert.ok(!blocked(b.x, b.y, CREATURE_BOX, 'mine'), 'on open floor');
});
