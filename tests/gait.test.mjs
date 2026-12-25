// 242: creatures on foot walk in a gait of their own (data/gaits.js, systems/gait.js). A gait changes how a creature
// moves, never how fast it gets to you; its legs follow the ground it covers whatever its art looks like; and a blow
// pushes it as far at any frame rate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { GAITS, STRIDE, OWN } from '../src/data/gaits.js';
import { MONSTERS, hasTag } from '../src/data/monsters.js';
import { MONSTERS as SHEET } from '../src/data/sprites.js';
import { MONSTER_ART } from '../src/data/monsterSheet.js';
import { walk, pose, rest, push } from '../src/systems/gait.js';
import { leanSlices } from '../src/render/sprites.js';
import { slimes, spawnSlimes, spawnAt } from '../src/systems/monsters.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm, withRolls } from './setup.mjs';

const geared = Object.keys(MONSTERS).filter((k) => MONSTERS[k].gait);
const creature = (kind, speed = 20) => ({ kind, speed });
// px covered in `s` seconds at `fps`, and the pace of each step
function stroll(m, s, fps) {
  let px = 0; const paces = [];   // px: toward its goal, round every bend (243)
  for (let i = 0; i < s * fps; i++) { const { pace, turn } = walk(m, true, 1 / fps); px += m.speed * pace * Math.cos(turn) / fps; paces.push(pace); }
  return { px, paces };
}

test('every gait named exists and is written soundly, and the undead on foot all have one', () => {
  for (const k of geared) assert.ok(GAITS[MONSTERS[k].gait], `${k}: ${MONSTERS[k].gait}`);
  for (const [id, g] of Object.entries(GAITS)) {
    assert.ok(g.beats.every((b) => b.t > 0 && b.go >= 0), `${id}: every beat takes time, none goes backwards`);
    assert.ok(g.beats.some((b) => b.go > 0), `${id} goes somewhere`);
    assert.ok(Number.isInteger(g.strides || 1), `${id}: whole walk cycles, or the legs jump each round`);
    assert.ok(geared.some((k) => MONSTERS[k].gait === id), `${id} is used`);
  }
  for (const k of Object.keys(MONSTERS)) if (hasTag(k, 'undead') && MONSTERS[k].move === 'walk') assert.ok(MONSTERS[k].gait, k);
  assert.notEqual(MONSTERS.shambler.gait, MONSTERS.skeleton.gait, 'a zombie does not walk like a skeleton');
});

test('a gait keeps the kind\'s own speed on average, at any frame rate', () => {
  for (const kind of geared) for (const fps of [20, 30, 60, 144]) {
    const round = (GAITS[MONSTERS[kind].gait].strides || 1) * (SHEET.kinds[kind].stride || STRIDE), m = creature(kind);
    const { px } = stroll(m, 60 * round / m.speed, fps);   // about 60 rounds
    assert.ok(Math.abs(px / (60 * round) - 1) < 0.03, `${kind} at ${fps} fps: ${px.toFixed(1)} of ${60 * round} px`);
  }
});

test('a zombie lurches and hangs; a skeleton steps and freezes; a kind with no gait walks evenly', () => {
  for (const kind of ['shambler', 'skeleton', 'rattler']) {
    const { paces } = stroll(creature(kind), 4, 60);
    assert.ok(Math.max(...paces) > 1.8, `${kind} surges`);
    assert.ok(paces.filter((p) => p < 0.4).length > paces.length * 0.2, `${kind} stops dead between steps`);
  }
  assert.ok(stroll(creature('mite'), 2, 60).paces.every((p) => p === 1));
  assert.equal(pose(creature('mite')), null);
});

test('the legs follow the ground: one walk cycle a stride at any speed or size, still when standing', () => {
  for (const [speed, scale] of [[12, 1], [40, 1], [20, 2]]) {
    const m = { ...creature('shambler', speed), scale };
    let px = 0, cycles = 0, was = 0;
    for (let i = 0; i < 60 * 30; i++) {
      px += speed * walk(m, true, 1 / 60).pace / 60;
      const { cycle } = pose(m);
      if (cycle < was) cycles++;
      was = cycle;
    }
    assert.ok(Math.abs(px / cycles / (STRIDE * scale) - 1) < OWN + 0.05, `speed ${speed}, size ${scale}: ${(px / cycles).toFixed(1)} px a cycle`);
    for (let i = 0; i < 30; i++) walk(m, false, 1 / 60);
    assert.deepEqual(pose(m), { cycle: 0, lean: 0, rise: 0 }, 'standing: the first frame, upright');
  }
});

test('any drawing works: its frames and height are measured, the lean fits its own height', () => {
  for (const [kind, k] of Object.entries(SHEET.kinds)) { const a = MONSTER_ART[k.shape || kind]; assert.ok(a?.frames >= 1 && a.top >= 0 && a.top < SHEET.size, kind); }
  for (const top of [0, 3, 9, 16]) for (const lean of [3, -2]) {
    const s = leanSlices(24, top, lean);
    assert.equal(s.reduce((n, q) => n + q.h, 0), 24, 'every row once');
    assert.equal(s.find((q) => q.y + q.h > top).dx, lean, 'all of the lean at the top of the drawing');
    assert.equal(s.at(-1).dx, 0, 'the feet stay where they stand');
  }
  // every frame of a strip of any length is shown, and none past its end
  for (const n of [1, 2, 4, 6, 9]) {
    const m = creature('skeleton'), seen = new Set();
    for (let i = 0; i < 600; i++) { walk(m, true, 1 / 60); seen.add(Math.floor(pose(m).cycle * n)); }
    assert.deepEqual([...seen].sort((a, b) => a - b), Array.from({ length: n }, (_, i) => i), `${n} frames`);
  }
});

test('copies do not share a walk, and a rest is within its gait\'s time', () => {
  const a = creature('shambler'); stroll(a, 0.3, 60);
  assert.deepEqual(pose({ ...a }), { cycle: 0, lean: 0, rise: 0 });
  assert.equal(rest(creature('mite'), () => 0), 0);
  assert.equal(rest(creature('shambler'), () => 0.99), 0, 'not every time');
  assert.equal(rest(creature('shambler'), () => 0), GAITS.lurch.idle.time[0]);
});

// 243: batch two
const kinds = (g) => geared.filter((k) => MONSTERS[k].gait === g);
test('a golem stomps twice a walk cycle, a crab goes from side to side, ghosts and serpents bend both ways', () => {
  assert.deepEqual([kinds('stomp'), kinds('hover'), kinds('sidle'), kinds('drift'), kinds('slither'), kinds('swoop')],
    [['golem'], ['prismgolem'], ['crab'], ['wisp', 'shade', 'frostwisp', 'haunt'], ['serpent', 'emberwyrm'], ['rex']]);
  const g = creature('golem', 14); let feet = 0, ground = 0;
  for (let i = 0; i < 60 * 60; i++) { const w = walk(g, true, 1 / 60); feet += w.stomp; ground += 14 * w.pace / 60; }
  assert.ok(Math.abs(feet / (ground / SHEET.kinds.golem.stride * 2) - 1) < OWN + 0.05, `${feet} feet down in ${ground.toFixed(0)} px`);
  for (const [kind, least] of [['crab', 1], ['haunt', 0.8], ['serpent', 0.8]]) {
    const m = creature(kind), turns = Array.from({ length: 1200 }, () => walk(m, true, 1 / 60).turn);
    assert.ok(Math.max(...turns) > least && Math.min(...turns) < -least, `${kind} bends both ways`);
    assert.ok(turns.every((t) => Math.abs(t) < Math.PI / 2), `${kind} never turns its back on where it is going`);
  }
});
test('in the air it goes on bobbing where it hangs and its art plays by the clock; the rex climbs, then dives fast and low', () => {
  const h = creature('haunt'), seen = new Set();
  for (let i = 0; i < 300; i++) { assert.equal(walk(h, false, 1 / 60).pace, 1); seen.add(Math.round(pose(h).rise)); }
  assert.ok(seen.size > 2 && pose(h).cycle === null);
  const x = creature('rex', 40), low = [], high = [];
  for (let i = 0; i < 1200; i++) { const { pace } = walk(x, true, 1 / 60), { rise } = pose(x); (rise > 7 ? high : rise < 1 ? low : []).push(pace); }
  const mean = (a) => a.reduce((n, v) => n + v, 0) / a.length;
  assert.ok(mean(low) > mean(high) * 3, `low ${mean(low).toFixed(2)}, high ${mean(high).toFixed(2)}`);
});

function field(kind, gap) {
  freshFarm(); G.paused = false; G.P2 = null; G.dialog = { you: false, p2: false }; G.S.hp = G.S.maxHp = 1e6;
  placePlayer('farm', 6, 9, 'right');
  spawnSlimes('farm', 1); slimes.length = 0;
  const [m] = spawnAt('farm', [{ kind, x: 8, y: 9 }]);
  return Object.assign(m, { x: G.S.x + gap, y: G.S.y, tx: G.S.x + gap, ty: G.S.y });
}

// 256: how long a creature takes to reach you, against an even walk at its speed. Timed over a round and a half of its
// gait or more: in less, a rex that starts in its dive is all dive. What floats starts anywhere in its round
// (gait.js walk), so it is timed from starts spread evenly over it, never from one drawn at random.
test('in the game: a creature reaches you in about the time its speed says, wherever in its gait it starts', () => {
  for (const kind of ['shambler', 'skeleton', 'wraith', 'golem', 'crab', 'haunt', 'serpent', 'rex']) {
    const g = GAITS[MONSTERS[kind].gait], way = Math.max(60, 1.5 * (g.strides || 1) * (SHEET.kinds[kind].stride || STRIDE));
    assert.ok(way + 14 < (MONSTERS[kind].notice || Infinity), `${kind} sees you from there`);
    const starts = g.air ? 8 : 1, took = [];
    for (let i = 0; i < starts; i++) {
      const m = field(kind, way + 14); m.hidden = false; let t = 0;
      withRolls([(i + 0.5) / starts, 0.5], () => walk(m, true, 1e-6));   // where it starts, and steps of the usual length
      while (Math.hypot(m.x - G.S.x, m.y - G.S.y) > 14 && t < 30) { runUpdaters(1 / 60); t += 1 / 60; }
      took.push(t / (way / m.speed));
    }
    for (const k of took) assert.ok(k > 0.65 && k < 1.35, `${kind}: ${took.map((x) => x.toFixed(2))} of an even walk's time`);
    const mean = took.reduce((a, b) => a + b) / starts;
    assert.ok(Math.abs(mean - 1) < 0.12, `${kind}: ${mean.toFixed(2)} of an even walk's time on average`);
  }
});

test('a blow pushes as far at any frame rate, and as far as it did at 60', () => {
  const old = Array.from({ length: 60 }).reduce(([px, k]) => [px + k / 60, k * 0.85], [0, 120])[0];
  for (const fps of [20, 30, 60, 120, 240]) {
    let px = 0, k = 120;
    for (let i = 0; i < fps * 2 && k; i++) { const p = push(k, 1 / fps); px += p.px; k = p.left; }
    assert.equal(k, 0, 'it comes to rest');
    assert.ok(Math.abs(px - old) < 0.3, `${fps} fps: ${px.toFixed(2)} px, was ${old.toFixed(2)}`);
  }
  const far = [30, 120].map((fps) => { const m = field('mite', 50), x = m.x; m.speed = 0; m.kx = 120; for (let i = 0; i < fps; i++) runUpdaters(1 / fps); return m.x - x; });
  assert.ok(Math.abs(far[0] - far[1]) < 0.5, `in the game: ${far}`);
});

test('a guardian drawn hanging in the air does not stamp the ground (285)', () => {
  const m = { kind: 'prismgolem', speed: MONSTERS.prismgolem.speed, scale: 2 }; let high = 0;
  for (let t = 0; t < 20; t += 1 / 60) { assert.ok(!walk(m, true, 1 / 60).stomp); high = Math.max(high, pose(m).rise); assert.equal(pose(m).cycle, null, 'its shards go on circling'); }
  assert.ok(high > 1, 'it rises and settles');
});
