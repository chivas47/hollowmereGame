import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COMBO, CHOP, STAB, SLAM, DASH, SWEEP_SQUASH, LEAD_KNOCK } from '../src/data/animation.js';
import { bladePose, swingAngle } from '../src/render/animation.js';

test('the sword combo is a sweep, a chop, then the spin, with damage per combo unchanged', () => {
  const [a, b, c] = COMBO.sword;
  assert.ok(a.sweep && b.chop && c.spin);
  assert.deepEqual(COMBO.sword.map((s) => s.mult), [1, 1, 1.5]);
  assert.equal(c.recover, 0.15);
});

test('a sweep looks full length straight ahead and squashed side on', () => {
  const swing = { kind: 'sword', dur: 1, strike: 0, from: 0, to: 0, dir: 'right', sweep: true };
  assert.ok(Math.abs(bladePose(swing, 1).len - 1) < 1e-9);
  const side = bladePose({ ...swing, from: 90, to: 90 }, 1);
  assert.ok(Math.abs(side.len - SWEEP_SQUASH) < 1e-9);
  assert.ok(Math.abs(side.ang - 90) < 1e-9);
});

test('a chop facing down starts behind the head and ends full length', () => {
  const swing = { kind: 'sword', dur: 1, strike: 0.1, from: CHOP.arc[0], to: CHOP.arc[1], dir: 'down', chop: true };
  assert.ok(bladePose(swing, 0).len < 0, 'raised behind');
  assert.ok(Math.abs(bladePose(swing, 1).len - 1) < 1e-9, 'down in front');
});

test('the chop is judged on the ground, the same margin either side, a sword not a spear', async () => {
  const { stabLine, stabLift, onSegment } = await import('../src/systems/monsters.js');
  const x = 100, y = 100, seg = stabLine(x, y, 'right', 16);
  assert.equal(seg[1], y, 'the line lies on the ground at the farmer\'s feet');
  assert.equal(stabLift('right'), -6 + CHOP.hit.drop, 'drawn at the hand\'s height, lowered by drop');
  assert.ok(onSegment(seg, x + 34, y), '34 px ahead is hit');
  assert.ok(!onSegment(seg, x + 37, y), '37 px ahead is out of reach');
  for (const off of [-8, -5, 0, 5, 8]) assert.ok(onSegment(seg, x + 20, y + off), `${off} px off the line is hit`);
  assert.ok(!onSegment(seg, x + 20, y - 10) && !onSegment(seg, x + 20, y + 10), 'the same margin above and below');
  assert.ok(!onSegment(seg, x - 6, y), 'nothing behind the farmer');
  const down = stabLine(x, y, 'down', 16);
  assert.ok(onSegment(down, x + 4, y + 34), 'facing down, 34 px below (under the hand) is hit, as far as facing right');
  assert.ok(!onSegment(down, x + 4, y + 37), 'and no further');
  assert.ok(!onSegment(down, x + 16, y + 20), 'one off to the side is missed');
});

test('the chop strikes once the blade has come forward, not during its wind-up', () => {
  const swing = { kind: 'sword', dur: 1, strike: 0.3, from: CHOP.arc[0], to: CHOP.arc[1], dir: 'right', chop: true };
  assert.ok(bladePose(swing, swing.strike).len < 0, 'still raised behind at the end of the wind-up');
  assert.ok(bladePose(swing, CHOP.land).len > 0.5, 'mostly out when it lands');
});

test('lead-in hits before a spin push softly so the spin can reach; the spin pushes hard', () => {
  for (const kind of ['sword', 'staff']) {
    const steps = COMBO[kind], fin = steps[steps.length - 1];
    assert.ok(fin.spin, `${kind} ends in a spin`);
    for (const st of steps.slice(0, -1)) assert.equal(st.knock, LEAD_KNOCK, `${kind} lead-in pushes at LEAD_KNOCK`);
    assert.ok(fin.knock >= 1.5, `${kind}'s spin sends it flying`);
  }
  assert.ok(LEAD_KNOCK < 0.5);
});

test('the dagger cuts across the ground twice, then stabs', () => {
  const [a, b, c] = COMBO.dagger;
  assert.ok(a.sweep && b.sweep, 'two cuts lying on the ground');
  assert.ok(Math.sign(a.arc[1] - a.arc[0]) === -Math.sign(b.arc[1] - b.arc[0]), 'forehand, then backhand');
  assert.ok(c.stab && c.thrust && !c.sweep, 'a stab to finish');
  assert.deepEqual(COMBO.dagger.map((s) => s.mult), [1, 1, 1.5], 'damage per combo unchanged');
});

test('the dagger\'s stab strikes a narrow line as far as its old circle reached', async () => {
  const { stabLine, onSegment } = await import('../src/systems/monsters.js');
  const { WEAPON_KINDS } = await import('../src/data/weapons.js');
  const st = COMBO.dagger[2], x = 100, y = 100, old = (12 + WEAPON_KINDS.dagger.reach) * st.reach;
  for (const dir of ['right', 'left', 'down', 'up']) {
    const seg = stabLine(x, y, dir, WEAPON_KINDS.dagger.reach * st.reach), [dx, dy] = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] }[dir];
    const ax = x + (seg[0] - x - dx * CHOP.hit.from);   // under the hand facing up or down
    assert.ok(onSegment(seg, ax + dx * (old - 0.5), y + dy * (old - 0.5)), `${dir}: reaches ${old} px, as the circle did`);
    assert.ok(!onSegment(seg, ax + dx * (old + 1.5), y + dy * (old + 1.5)), `${dir}: and no further`);
    assert.ok(!onSegment(seg, ax + dx * 20 + dy * 12, y + dy * 20 + dx * 12), `${dir}: a creature 12 px beside the line is missed`);
  }
  assert.ok(STAB.land > 0 && STAB.land < 1, 'it lands during the swing, when the thrust is out');
});

test('the club cuts across the ground, then slams down', () => {
  const [a, b] = COMBO.club;
  assert.ok(a.sweep && !a.slam, 'a cut lying on the ground');
  assert.ok(b.slam && !b.sweep, 'then the overhead slam');
  assert.deepEqual(COMBO.club.map((s) => s.mult), [1, 1.5], 'damage per combo unchanged');
});

test('the slam lands when the club reaches the ground, side on and end on', () => {
  const st = COMBO.club[1], side = { kind: 'sword', dur: 1, strike: 0.4, from: st.arc[0], to: st.arc[1], dir: 'right', slam: true };
  assert.ok(swingAngle(side, side.strike) < -90, 'side on: still raised overhead at the end of the wind-up');
  assert.ok(swingAngle(side, SLAM.land) > 0, 'and down in front when it lands');
  const end = { ...side, from: CHOP.arc[0], to: CHOP.arc[1], dir: 'down', chop: true };
  assert.ok(bladePose(end, end.strike).len < 0, 'end on: raised behind the head');
  assert.ok(bladePose(end, SLAM.land).len > 0.9, 'and out in front when it lands');
});

test('a slam leaves cracks in the ground, a ring and dust', async () => {
  const { G } = await import('../src/core/game.js');
  const { quake } = await import('../src/systems/animation.js');
  const { freshFarm } = await import('./setup.mjs');
  G.S = freshFarm(); G.fx.parts.length = 0;
  quake(100, 100, 26);
  const crack = G.fx.parts.find((q) => q.crack);
  assert.ok(crack && crack.rays.length === SLAM.cracks, 'a crack of SLAM.cracks rays');
  for (const [, len] of crack.rays) assert.ok(len > 0 && len <= 26, 'each inside the shockwave');
  assert.ok(G.fx.parts.some((q) => q.ring && q.rad === 26), 'a ring out to the shockwave');
});

test('the staff sweeps along the ground twice, the second right round, raising a whirl', () => {
  const [a, b] = COMBO.staff;
  assert.ok(a.sweep && b.sweep && b.spin && b.whirl);
  assert.deepEqual(COMBO.staff.map((s) => s.mult), [1, 1.3], 'damage per combo unchanged');
});

test('a whirl spreads out to exactly the reach it strikes', async () => {
  const { G } = await import('../src/core/game.js');
  const { whirl } = await import('../src/systems/animation.js');
  const { freshFarm } = await import('./setup.mjs');
  G.S = freshFarm(); G.fx.parts.length = 0;
  whirl(100, 100, 30);
  assert.ok(G.fx.parts.some((q) => q.ring && q.rad === 30 && q.y === 100), 'a ring at the feet out to the reach');
});

test('the sword spin dashes as far forward as the stab reaches, and no wider round the farmer', async () => {
  const { WEAPON_KINDS } = await import('../src/data/weapons.js');
  const [, stab, spin] = COMBO.sword, r = WEAPON_KINDS.sword.reach;
  const stabReach = r + CHOP.hit.tip + CHOP.hit.foot + CHOP.hit.half;   // how far ahead the stab strikes (34)
  assert.equal(spin.lunge + spin.dash + r + 6, stabReach, 'what the stab can strike, the spin can reach');
  assert.ok(DASH.share > 0 && DASH.share < 0.5, 'the slide is the opening of the spin');
  assert.ok(stab.chop && spin.spin);
});

test('the spin slides only as far as it takes to reach the nearest creature ahead', async () => {
  const { dashFor } = await import('../src/systems/monsters.js');
  const x = 100, y = 100, r = 20, cap = 10;
  assert.equal(dashFor(x, y, 'right', [], r, cap), 0, 'nothing about: no slide');
  assert.equal(dashFor(x, y, 'right', [{ x: x + 15, y }], r, cap), 0, 'a crab in reach already: no slide into it');
  assert.equal(dashFor(x, y, 'right', [{ x: x + 15, y }, { x: x + 28, y }], r, cap), 0, 'one in reach is enough');
  assert.ok(Math.abs(dashFor(x, y, 'right', [{ x: x + 26, y }], r, cap) - 6) < 1e-9, '26 px ahead: 6 px, just enough');
  assert.ok(Math.abs(dashFor(x, y, 'right', [{ x: x + 30, y }], r, cap) - 10) < 1e-9, '30 px ahead: the full 10');
  assert.equal(dashFor(x, y, 'right', [{ x: x + 34, y }], r, cap), 0, 'out of reach even with the full slide: none');
  assert.equal(dashFor(x, y, 'right', [{ x: x - 26, y }], r, cap), 0, 'nothing for one behind');
  assert.equal(dashFor(x, y, 'right', [{ x: x + 10, y: y + 25 }], r, cap), 0, 'nor one off to the side');
  assert.ok(Math.abs(dashFor(x, y, 'down', [{ x, y: y + 24 }], r, cap) - 4) < 1e-9, 'the same facing down');
});

test('a spin comes across the front as it lands and finishes there, not behind the farmer (218)', async () => {
  const { swingLook } = await import('../src/systems/monsters.js');
  for (const kind of ['sword', 'staff']) {
    const st = COMBO[kind].find((s) => s.spin), a = { kind: 'sword', dir: 'right', ...swingLook(kind, st, true, 1) };
    const ahead = (deg) => Math.cos(deg * Math.PI / 180);
    assert.equal(a.to - a.from, 360, `${kind}: all the way round`);
    if (st.dash) assert.ok(ahead(swingAngle(a, DASH.share)) > 0.7, `${kind}: the blade is ahead when the blow lands`);
    for (const p of [0.45, 0.6, 0.8, 1]) assert.ok(ahead(swingAngle(a, p) - 45) > 0.6, `${kind}: the bright end of its light is ahead at ${p}`);
  }
});

test('side on, the chop is raised up over the shoulder, not hung at the waist (218)', () => {
  for (const dir of ['left', 'right']) {
    const a = { kind: 'sword', dur: 1, strike: 0.3, from: CHOP.arc[0], to: CHOP.arc[1], dir, chop: true };
    const { ang, len } = bladePose(a, 0.2), t = ang * Math.PI / 180;   // in the facing's own frame: x ahead, y down
    assert.ok(Math.cos(t) * len < 0 && Math.sin(t) * len < 0, `${dir}: back and up`);
    assert.ok(bladePose(a, 1).len === 1 && Math.abs(bladePose(a, 1).ang) < 45, `${dir}: out in front at the end`);
  }
});
