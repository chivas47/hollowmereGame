// 242: creatures on foot walk in a gait of their own (data/gaits.js, systems/gait.js). A gait changes how a creature
// moves, never how fast it gets to you; its legs follow the ground it covers whatever its art looks like; and a blow
// pushes it as far at any frame rate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { GAITS, STRIDE } from '../src/data/gaits.js';
import { MONSTERS, hasTag } from '../src/data/monsters.js';
import { MONSTERS as SHEET } from '../src/data/sprites.js';
import { MONSTER_ART } from '../src/data/monsterSheet.js';
import { walk, pose, rest, push } from '../src/systems/gait.js';
import { leanSlices } from '../src/render/sprites.js';
import { slimes, spawnSlimes, spawnAt } from '../src/systems/monsters.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const geared = Object.keys(MONSTERS).filter((k) => MONSTERS[k].gait);
const creature = (kind, speed = 20) => ({ kind, speed });
// px covered in `s` seconds at `fps`, and the pace of each step
function stroll(m, s, fps) {
  let px = 0; const paces = [];
  for (let i = 0; i < s * fps; i++) { const { pace } = walk(m, true, 1 / fps); px += m.speed * pace / fps; paces.push(pace); }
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
    const { px } = stroll(m, 20 * round / m.speed, fps);   // 20 whole rounds
    assert.ok(Math.abs(px / (20 * round) - 1) < 0.02, `${kind} at ${fps} fps: ${px.toFixed(1)} of ${20 * round} px`);
  }
});

test('a zombie lurches and hangs; a skeleton steps and freezes; a kind with no gait walks evenly', () => {
  for (const kind of ['shambler', 'skeleton', 'rattler']) {
    const { paces } = stroll(creature(kind), 4, 60);
    assert.ok(Math.max(...paces) > 1.8, `${kind} surges`);
    assert.ok(paces.filter((p) => p < 0.4).length > paces.length * 0.2, `${kind} stops dead between steps`);
  }
  assert.ok(stroll(creature('golem'), 2, 60).paces.every((p) => p === 1));
  assert.equal(pose(creature('golem')), null);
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
    assert.ok(Math.abs(px / cycles / (STRIDE * scale) - 1) < 0.1, `speed ${speed}, size ${scale}: ${(px / cycles).toFixed(1)} px a cycle`);
    for (let i = 0; i < 30; i++) walk(m, false, 1 / 60);
    assert.deepEqual(pose(m), { cycle: 0, lean: 0 }, 'standing: the first frame, upright');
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
  assert.deepEqual(pose({ ...a }), { cycle: 0, lean: 0 });
  assert.equal(rest(creature('golem'), () => 0), 0);
  assert.equal(rest(creature('shambler'), () => 0.99), 0, 'not every time');
  assert.equal(rest(creature('shambler'), () => 0), GAITS.lurch.idle.time[0]);
});

function field(kind, gap) {
  freshFarm(); G.paused = false; G.P2 = null; G.dialog = { you: false, p2: false }; G.S.hp = G.S.maxHp = 1e6;
  placePlayer('farm', 6, 9, 'right');
  spawnSlimes('farm', 1); slimes.length = 0;
  const [m] = spawnAt('farm', [{ kind, x: 8, y: 9 }]);
  return Object.assign(m, { x: G.S.x + gap, y: G.S.y, tx: G.S.x + gap, ty: G.S.y });
}

test('in the game: a zombie still reaches you in about the time its speed says', () => {
  for (const kind of ['shambler', 'skeleton', 'wraith']) {
    const m = field(kind, 74); let t = 0;
    while (Math.hypot(m.x - G.S.x, m.y - G.S.y) > 14 && t < 30) { runUpdaters(1 / 60); t += 1 / 60; }
    const even = 60 / m.speed;
    assert.ok(t > even * 0.85 && t < even * 1.2, `${kind}: ${t.toFixed(1)} s, an even walk ${even.toFixed(1)} s`);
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
  const far = [30, 120].map((fps) => { const m = field('golem', 50), x = m.x; m.speed = 0; m.kx = 120; for (let i = 0; i < fps; i++) runUpdaters(1 / fps); return m.x - x; });
  assert.ok(Math.abs(far[0] - far[1]) < 0.5, `in the game: ${far}`);
});
