// Roadmap 138g: farmer two's own visions and shadows. They come from their own sanity, only they see and strike them,
// a touch takes their HP and sanity (not yours), and they go when farmer two leaves.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { T } from '../src/core/constants.js';
import { SHADOWS } from '../src/data/sanity.js';
import { join, leave, asFarmer } from '../src/systems/partner.js';
import { seenBy, step as see, clear, drawingFor } from '../src/systems/visions.js';
import { shades, step, clearShadows, struck } from '../src/systems/shadows.js';
import { freshFarm } from './setup.mjs';

beforeEach(() => {
  freshFarm({ map: 'farm', profile: { name: 'A', farm: 'B' } });
  G.P2 = null; G.keys = {}; G.paused = false; G.cut = null; G.hurtT = 0; G.dialog = { you: false, p2: false };
  G.S.x = 12 * T; G.S.y = 9 * T; G.drawing = null;
  join(); Object.assign(G.P2, { x: 14 * T, y: 10 * T, hurtT: 0 });
  G.S.sanity.v = 90; G.S.partner.sanity.v = 12; G.S.shadows = 'full';
  clear('you'); clear('p2'); clearShadows();
});
const run = (secs) => { for (let t = 0; t < secs; t += 0.1) { see(0.1); step(0.1); } };
const theirs = () => shades.filter((s) => s.who === 'p2' && !s.gone);

test('their low sanity brings shadows and phantoms to them, not to you', () => {
  G.P2.hurtT = 1e9; run(60);
  assert.ok(theirs().length >= 1, 'a shadow for farmer two');
  assert.ok(shades.every((s) => s.who === 'p2'), 'none for you, steady');
  assert.equal(seenBy.you.phantoms.length, 0);
  assert.ok(seenBy.p2.whisperIn !== null, 'their visions run');
});

test('a touch takes their HP and sanity, not yours', () => {
  G.P2.hurtT = 1e9; run(60); G.P2.hurtT = 0;
  const s = theirs()[0]; s.x = G.P2.x; s.y = G.P2.y;
  const hp = G.S.hp, sv = G.S.sanity.v, theirHp = G.S.partner.hp, theirSv = G.S.partner.sanity.v;
  step(0.1);
  assert.equal(G.S.hp, hp); assert.equal(G.S.sanity.v, sv);
  assert.ok(G.S.partner.hp < theirHp);
  assert.equal(G.S.partner.sanity.v, theirSv - SHADOWS.kinds.creeper.mind);
});

test('only they can strike theirs, and facing it steadies them', () => {
  G.P2.hurtT = 1e9; run(60);
  const s = theirs()[0]; s.kind = 'creeper'; s.hp = 1;
  assert.equal(struck({ map: 'farm', x: s.x, y: s.y - 8, reach: 16 }), 0, 'your swing passes through');
  const before = G.S.partner.sanity.v;
  asFarmer('p2', () => struck({ map: G.S.map, x: s.x, y: s.y - 8, reach: 16 }));
  assert.ok(s.gone);
  assert.equal(G.S.partner.sanity.v, before + SHADOWS.faced);
  assert.equal(G.S.sanity.v, 90);
});

test('each half draws its own farmer\'s', () => {
  G.drawing = { who: 'p2' }; assert.equal(drawingFor(), 'p2');
  G.drawing = { who: 'you' }; assert.equal(drawingFor(), 'you');
  G.drawing = null; assert.equal(drawingFor(), 'you');
});

test('they go when farmer two leaves', () => {
  G.P2.hurtT = 1e9; run(60);
  assert.ok(theirs().length >= 1);
  leave(); run(0.2);
  assert.equal(shades.length, 0);
  assert.equal(seenBy.p2.phantoms.length, 0);
});
