// 189: the hand rides a weapon's swing on an arm, both hands hold a two-handed weapon, and each kind of blow lands its own way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { COMBO, BLOWS, WEAPON_LOOK } from '../src/data/animation.js';
import { SECOND_HAND } from '../src/data/holding.js';
import { GEAR_BASES } from '../src/data/gear.js';
import { WEAPONS } from '../src/data/weapons.js';
import { swingHand } from '../src/render/animation.js';
import { armsOf, drawArm, drawFist, foldArm } from '../src/render/holding.js';
import { crescent, tongue, gash, pow } from '../src/render/smear.js';
import { swingLook, strikeArea, spawnSlimes, slimes } from '../src/systems/monsters.js';
import { placePlayer } from '../src/systems/world.js';
import { freshFarm } from './setup.mjs';

const DIRS = ['down', 'up', 'left', 'right'], LOOK = { skin: '#d9a37e', shirt: '#5d7a4a' };
const swings = () => Object.entries(COMBO).filter(([, s]) => Array.isArray(s)).flatMap(([kind, steps]) => steps.flatMap((st, i) => DIRS.map((dir) => ({ kind: 'sword', dir, ...swingLook(kind, st, i === steps.length - 1, 1) }))));
const recorder = () => { const out = []; return { out, fillRect(x, y, w, h) { out.push([x, y, w, h, this.fillStyle]); } }; };

test('the hand moves with every swing, never further from the body than an arm', () => {
  for (const a of swings()) {
    const at = [0, 0.25, 0.5, 0.75, 1].map((p) => swingHand(a, p)), far = Math.max(...at.map((q) => Math.hypot(q.x - at[0].x, q.y - at[0].y)));
    assert.ok(far >= 3, `${a.weapon} ${a.dir}: the hand travels (${far.toFixed(1)} px)`);
    const max = 9 + (a.thrust || 0);
    for (const q of at) assert.ok(Math.abs(q.x) <= max + 2 && Math.abs(q.y + 8) <= max, `${a.weapon} ${a.dir}: in arm's reach (${q.x}, ${q.y})`);
  }
});

test('facing left is the mirror of facing right', () => {
  const all = swings();
  for (const [i, a] of all.entries()) if (a.dir === 'left') for (const p of [0, 0.4, 1]) {
    const l = swingHand(a, p), r = swingHand(all[i + 1], p);
    assert.equal(all[i + 1].dir, 'right');
    assert.ok(Math.abs(l.x + r.x) < 1e-9 && Math.abs(l.y - r.y) < 1e-9);
  }
});

test('both hands are on exactly the weapons that take both hands', () => {
  for (const [k, w] of Object.entries(WEAPONS)) assert.equal(!!(SECOND_HAND[k] ?? SECOND_HAND[w.kind]), GEAR_BASES[k].hands === 2, k);
});

test('arms, folded hands and light are whole pixels', () => {
  const c = recorder(), cols = { core: '#ffffff', mid: '#eeeeee', rim: '#aaaaff' };
  for (const dir of DIRS) for (const arm of Object.values(armsOf(LOOK, dir))) { foldArm(c, 50, 50, arm, LOOK); drawArm(c, 50 + arm.shoulder[0], 50 + arm.shoulder[1], 58, 41, LOOK); }
  drawFist(c, 58, 41, LOOK);
  const n = c.out.length;
  crescent(c, { cx: 50, cy: 50, squash: 0.6, tail: -1, tip: 1, R: 24, w: 8, cols });
  tongue(c, { x0: 50, y0: 50, ang: 0.2, L: 20, w: 6, cols });
  gash(c, { x: 50, y: 50, ang: 1, len: 18, w: 3, cols });
  pow(c, { x: 50, y: 50, len: 9, k: 1, cols });
  assert.ok(c.out.length > n + 40, 'the light is drawn');
  for (const q of c.out) assert.ok(q.slice(0, 4).every(Number.isInteger), `${q}`);
});

test('a blade leaves a cut and a blunt weapon a burst, in the weapon\'s own colour', () => {
  for (const k of Object.keys(WEAPONS)) {
    freshFarm({ weapon: k });
    G.paused = false; placePlayer('farm', 6, 9, 'right'); spawnSlimes('farm', 1); slimes.length = 1;
    Object.assign(slimes[0], { x: G.S.x + 12, y: G.S.y, hp: 1000, frozen: 0 });
    G.fx.parts.length = 0;
    strikeArea(G.S.x + 12, G.S.y - 4, 30, 1);
    const blunt = BLOWS[WEAPONS[k].kind].mark === 'pow';
    assert.equal(G.fx.parts.some((q) => q.pow), blunt, `${k}: a burst only if blunt`);
    assert.equal(G.fx.parts.some((q) => q.slash), !blunt, `${k}: a cut only if a blade`);
  }
  for (const k of Object.keys(WEAPON_LOOK)) assert.ok(WEAPONS[k], `${k} is a weapon`);
});

test('the hoe, pick and axe start over the shoulder and come down in front, behind the farmer until they do', async () => {
  const { SWINGS, CHOP } = await import('../src/data/animation.js');
  const { heldBehind } = await import('../src/render/animation.js');
  for (const kind of ['hoe', 'pick', 'axe']) for (const dir of DIRS) {
    const end = dir === 'up' || dir === 'down', a = { kind, ...SWINGS[kind], dir, ...(end ? { chop: true, from: CHOP.arc[0], to: CHOP.arc[1] } : {}) };
    const up = swingHand(a, a.strike), down = swingHand(a, 1);
    assert.ok(Math.hypot(up.x - down.x, up.y - down.y) >= 4, `${kind} ${dir}: the hands travel`);
    if (dir !== 'up') { assert.ok(up.y < down.y, `${kind} ${dir}: downwards`); assert.equal(heldBehind({ ...a, t: a.strike * a.dur }), true); assert.equal(heldBehind({ ...a, t: a.dur }), false); }
  }
});

test('facing away, no arm or fist is ever drawn over the farmer\'s back (331)', async () => {
  const { SWINGS, CHOP } = await import('../src/data/animation.js');
  const { heldLayers } = await import('../src/render/animation.js');
  const tools = Object.entries(SWINGS).filter(([k]) => k !== 'seed').flatMap(([kind, s]) => DIRS.flatMap((dir) => [{ kind, ...s, dir }, { kind, ...s, dir, chop: true, from: CHOP.arc[0], to: CHOP.arc[1] }]));
  for (const a of [...swings(), ...tools]) for (let i = 0; i <= 20; i++) {
    const { behind, front } = heldLayers({ ...a, t: a.dur * i / 20 }), at = `${a.weapon || a.kind} ${a.dir} at ${i / 20}`;
    if (a.dir === 'up') assert.equal(front.drawArms, false, at);
    for (const k of ['drawItem', 'drawEffects', 'drawArms']) assert.equal(behind[k] !== front[k], true, `${at}: ${k} once a frame`);
  }
});

test('the hand on a rod facing away is out of sight, and on it from every other side (331)', async () => {
  const { drawRodCarried } = await import('../src/render/animation.js');
  const had = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {}, clearRect() {}, drawImage() {} }) }) };
  try {
    for (const dir of DIRS) {
      const c = Object.assign(recorder(), { save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, drawImage() {} });
      const tip = drawRodCarried(c, 50, 50, dir, 0, LOOK);
      assert.equal(c.out.some((q) => q[4] === LOOK.skin), dir !== 'up', dir);
      assert.ok(Number.isFinite(tip.x) && Number.isFinite(tip.y), `${dir}: the line has a tip to start from`);
    }
  } finally { if (had === undefined) delete globalThis.document; else globalThis.document = had; }
});
