// Roadmap 319: every named foe is met in a scene the first time, and just comes in after that; nothing of the fight runs
// until it stands there, watched or skipped. And a foe that rushes has a room it can rush in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { on, emit } from '../src/core/events.js';
import { runUpdaters } from '../src/core/registry.js';
import { MONSTERS, noticeOf } from '../src/data/monsters.js';
import { MAPS, SOLID } from '../src/data/maps.js';
import { ZONES } from '../src/data/zones.js';
import { LAIRS, ENTER } from '../src/data/lairs.js';
import { STAIR } from '../src/data/sunstair.js';
import { BOSS_SCENES, sceneOf, sceneDue } from '../src/data/bossScenes.js';
import { slimes, spawnBoss, hitMonster } from '../src/systems/monsters.js';
import { fights, fightOn } from '../src/systems/lairs.js';
import { bossFight } from '../src/systems/bossFights.js';
import { lairOf, marks } from '../src/systems/lairKit.js';
import '../src/systems/bossScenes.js';
import { moods } from '../src/systems/lairMood.js';
import { musicContext, pickTrack } from '../src/systems/musicDirector.js';
import { advance, finish } from '../src/systems/cutscene.js';
import { enterMine } from '../src/systems/mine.js';
import { placePlayer, blocked, boxOf } from '../src/systems/world.js';
import { enterHall, here } from '../src/systems/sunstair.js';
import '../src/systems/briarwild.js';
import '../src/systems/catacombs.js';
import { freshFarm } from './setup.mjs';

const WHERE = {};
for (const [zone, Z] of Object.entries(ZONES)) for (const b of Z.bands?.list || []) if (b.guardian) WHERE[b.guardian.kind] = [b.to, zone];
const KINDS = [...Object.keys(LAIRS), STAIR.king.kind];
const said = { enter: [], toast: [] };
on('boss:enter', ({ F }) => said.enter.push(F.kind)); on('toast', (m) => said.toast.push(m));
const run = (s, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) runUpdaters(dt); };
// Walks in on a foe as the game does. seen: its scene has played before.
function meet(kind, seen = false) {
  slimes.length = 0; freshFarm(); fights.length = marks.length = 0; emit('game:reset');
  Object.assign(G, { paused: false, cut: null, P2: null, graceT: 0, hurtT: 0, block: 0, useHeld: false, skipHeld: false, dialog: { you: false, p2: false } });
  G.S.hp = G.S.maxHp = 1e6; G.S.cutscenes = { hollow100: 1, ...(seen ? { [sceneOf(kind)]: 1 } : {}) };
  said.enter.length = said.toast.length = 0;
  if (WHERE[kind]) enterMine(...WHERE[kind]);
  else if (kind === STAIR.king.kind) enterHall(STAIR.halls);
  else if (kind === 'thornback') { placePlayer('briarwild', 39, 28, 'left'); spawnBoss('briarwild', kind, 34, 28); }
  else placePlayer('crypt', 42, 12, 'up');
  run(0.06);
  return slimes.find((m) => m.kind === kind);
}

test('every boss, and the Sunless King, has a scene: its line, and a place to look that is on its map', () => {
  assert.deepEqual(Object.keys(BOSS_SCENES).sort(), [...KINDS].sort());
  for (const k of KINDS) {
    const { look: [x, y], line } = BOSS_SCENES[k]; meet(k);
    assert.ok(MAPS[G.S.map].grid[y]?.[x], `${k}: looks at the room`);
    assert.ok(line.length <= 150 && !line.includes('\u2014'), `${k}: a line that fits`);
    if (LAIRS[k] && k !== 'gravewarden') assert.ok(LAIRS[k].piece.at.some(([a, b]) => a === x && b === y), `${k}: shows what its room holds`);
  }
  assert.equal(new Set(KINDS.map((k) => BOSS_SCENES[k].line)).size, KINDS.length);
});

test('watched: the line, it comes in, its name, and only then the fight; you stand where you stood', () => {
  for (const k of KINDS) {
    const m = meet(k), at = [G.S.map, G.S.x, G.S.y];
    assert.equal(G.cut?.id, sceneOf(k), `${k}: its scene plays`);
    assert.equal(said.enter.length, 0); assert.ok(m.stand, `${k}: unseen`);
    assert.ok(!musicContext().boss, `${k}: its music waits for it`); assert.equal(musicContext().cutscene, null, 'and no story music plays over its entrance');   // 460
    run(3); assert.equal(G.cut.line?.text, BOSS_SCENES[k].line); assert.ok(G.cut.zoom > 1, 'looked at closer');
    advance(); advance(); run(1.2); assert.deepEqual(said.enter, [k], `${k}: comes in`);
    assert.ok(musicContext().boss, 'with its music'); assert.equal(pickTrack(musicContext()).layer, 'boss');
    run(ENTER + 0.5); assert.equal(m.stand, null, 'and stands there');
    if (BOSS_SCENES[k].says) { run(1); assert.equal(G.cut.line.text, BOSS_SCENES[k].says); advance(); run(0.1); }
    assert.equal(G.cut.title?.text, MONSTERS[k].name); assert.ok(G.cut.title.sub);
    if (LAIRS[k]) assert.ok(moods[G.S.map].k > 0, 'the room darkens as it comes');
    const F = LAIRS[k] && fightOn(G.S.map); if (F) assert.ok(F.t < 0.1, 'the fight has not begun');
    const x = m.x, y = m.y;
    for (let i = 0; i < 400 && G.cut; i++) run(0.01);
    assert.equal(G.cut, null, `${k}: over`); assert.deepEqual([G.S.map, G.S.x, G.S.y], at);
    assert.equal(said.enter.length, 1, 'once'); assert.ok(m.x === x && m.y === y, 'it has not moved');
    assert.ok(m.still < 0.6 && !sceneDue(G.S, k)); assert.equal(marks.length, 0);
  }
});

test('skipped, at any moment: it still comes in once, stands there, and gives you time', () => {
  for (const k of KINDS) for (const when of [0, 1.5, 4]) {
    const m = meet(k); run(when); if (when > 2) { advance(); advance(); run(1.3); }
    finish(); assert.equal(G.cut, null); assert.ok(m.still > 0.4, `${k} at ${when}: a breath`);
    run(ENTER + 0.3); assert.deepEqual(said.enter, [k]); assert.equal(m.stand, null, `${k} at ${when}: stands there`);
    assert.ok(!bossFight(G.S.map).unseen);
  }
});

test('met again there is no scene: it comes in at once, and what the scene would have said is a notice', () => {
  for (const k of KINDS) {
    const m = meet(k, true); assert.equal(G.cut, null, k); assert.deepEqual(said.enter, [k]);
    if (k !== 'thornback') assert.ok(said.toast.length, `${k}: told`);
    run(ENTER + 0.2); assert.equal(m.stand, null);
  }
});

test('farmer two meeting one on another map gets no scene of a place farmer one is not in', () => {
  freshFarm(); emit('game:reset'); slimes.length = 0; G.S.cutscenes = {}; placePlayer('farm', 10, 12, 'down'); said.enter.length = 0;
  G.P2 = { ...G.S, keys: {}, map: 'briarwild', x: 39 * T, y: 28 * T }; spawnBoss('briarwild', 'thornback', 34, 28); run(0.1);
  assert.equal(G.cut, null); assert.deepEqual(said.enter, ['thornback']); G.P2 = null;
});

test('a stage that begins in the middle of a rush ends the rush: it never finishes it unannounced', () => {
  for (const k of KINDS.filter((x) => MONSTERS[x].move === 'charge')) for (const cs of ['windup', 'charge']) {
    const m = meet(k, true); run(ENTER + 0.2);
    Object.assign(m, { cs, ct: 0.5, cn: 1, cdx: 1, cdy: 0, still: 0 }); hitMonster(m, 0.1); m.hp = m.maxHp * 0.6; run(0.05);
    assert.equal(fightOn(G.S.map).stage, 2); assert.equal(m.cs, undefined, `${k}: ${cs}`); assert.ok(m.still > 0);
    const x = m.x; run(0.8); assert.equal(m.x, x, 'it gathers itself'); assert.notEqual(m.cs, 'charge');
  }
});

// The share of full-length rushes, from every open spot of a room in 16 directions, that nothing solid cuts short.
function rushesThatFit(m) {
  const M = MONSTERS[m.kind], far = M.rush * M.time, g = MAPS[G.S.map].grid, box = boxOf(m), seen = new Set(), todo = [[Math.floor(m.x / T), Math.floor((m.y - 2) / T)]];
  for (const [x, y] of todo) if (!seen.has(`${x},${y}`) && g[y]?.[x] !== undefined && !SOLID.has(g[y][x])) { seen.add(`${x},${y}`); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  let n = 0, fit = 0;
  for (const s of seen) for (let a = 0; a < 16; a++) {
    const [tx, ty] = s.split(',').map(Number), ux = Math.cos(a * Math.PI / 8), uy = Math.sin(a * Math.PI / 8); let d = 0;
    while (d < far && !blocked(tx * T + 8 + ux * d, ty * T + 10 + uy * d, box, G.S.map)) d += 4;
    n++; if (d >= far) fit++;
  }
  return fit / n;
}
test('a boss that rushes has room to: a quarter of its rushes or more run their length, unless its room is there to be run into', () => {
  for (const k of KINDS.filter((x) => MONSTERS[x].move === 'charge')) {
    const share = rushesThatFit(meet(k, true));
    if (!lairOf(k).bump) assert.ok(share >= 0.25, `${k}: ${(share * 100).toFixed(0)}% of its rushes fit`);
  }
  assert.ok(rushesThatFit(meet('rootgnawer', true)) >= 0.55, 'the Rootgnawer\'s is an open floor');
});
// 323: what a rushing boss's room holds stands apart, so a rush gets going before it meets one, and between them runs free.
test('the pieces of a rushing boss\'s room stand most of a rush apart, with a way round each', () => {
  for (const k of KINDS.filter((x) => MONSTERS[x].move === 'charge')) {
    meet(k, true); const g = MAPS[G.S.map].grid, at = LAIRS[k].piece.at, far = MONSTERS[k].rush * MONSTERS[k].time;
    for (const [i, [x, y]] of at.entries()) {
      for (const [a, b] of at.slice(i + 1)) assert.ok(Math.hypot(a - x, b - y) * T >= far * 0.8, `${k}: ${x},${y} and ${a},${b}`);
      if (lairOf(k).bump) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) assert.ok((!dx && !dy) || !SOLID.has(g[y + dy][x + dx]), `${k}: room round ${x},${y}`);
    }
  }
});
test('a guardian shut in with you comes for you from the far corner of its room, and never stands idle (323)', () => {
  for (const k of Object.keys(LAIRS).filter((x) => x !== 'gravewarden')) {
    const m = meet(k, true); run(ENTER + 0.2); const g = MAPS[G.S.map].grid, seen = new Set(), todo = [[Math.floor(m.x / T), Math.floor((m.y - 2) / T)]];
    for (const [x, y] of todo) if (!seen.has(`${x},${y}`) && g[y]?.[x] !== undefined && !SOLID.has(g[y][x])) { seen.add(`${x},${y}`); todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
    const all = [...seen].map((s) => s.split(',').map(Number)); let pair = [0];
    for (const a of all) for (const b of all) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]) * T; if (d > pair[0]) pair = [d, a, b]; }
    assert.ok(pair[0] < noticeOf(k), `${k}: ${pair[0].toFixed(0)} px across`);
    const F = fightOn(G.S.map), feet = ([x, y]) => ({ x: x * T + 8, y: y * T + 10 }); Object.assign(m, feet(pair[1]), { still: 0, cs: undefined }); Object.assign(G.S, feet(pair[2]), { hp: 1e6, maxHp: 1e6 }); F.next = 99;
    const was = [m.x, m.y]; run(1.5); assert.ok(Math.hypot(m.x - was[0], m.y - was[1]) > 8, `${k} sets off`);
    F.next = 0; run(0.3); assert.ok(F.next > 1, `${k} strikes from there`);
  }
});
