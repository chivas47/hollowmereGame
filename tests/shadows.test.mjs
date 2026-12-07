// Roadmap 138c: shadows. A watcher while Shaken, creepers while Breaking, lungers under 8; none in light, none with
// the setting off; gentle halves their harm; striking one down gives back 10 sanity; old saves start on Gentle.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { T } from '../src/core/constants.js';
import { merge, newState } from '../src/core/state.js';
import { SHADOWS } from '../src/data/sanity.js';
import { shades, step, spawnShadow, clearShadows, setShadows, shadowSetting, struck } from '../src/systems/shadows.js';
import { freshFarm } from './setup.mjs';

beforeEach(() => {
  freshFarm({ map: 'farm', profile: { name: 'A', farm: 'B' } });
  G.S.x = 12 * T; G.S.y = 9 * T;
  G.drawing = { cam: 0, camY: 0, w: 24 * T, h: 16 * T };
  G.hurtT = 0; G.paused = false; G.cut = null;
  clearShadows();
});
const run = (secs) => { for (let t = 0; t < secs; t += 0.1) step(0.1); };
const live = () => shades.filter((s) => !s.gone);

test('steady and uneasy: no shadows', () => {
  for (const v of [80, 45]) { G.S.sanity.v = v; run(200); assert.equal(shades.length, 0, `at ${v}`); }
});

test('shaken: a watcher comes, at most one, and walking at it sends it away', () => {
  G.S.sanity.v = 25;
  let most = 0;
  for (let t = 0; t < 45 && !live().length; t += 0.1) step(0.1);
  for (let t = 0; t < 120; t += 0.1) { step(0.1); most = Math.max(most, live().length); }
  assert.equal(most, 1);
  if (!live().length) for (let t = 0; t < 45 && !live().length; t += 0.1) step(0.1);
  assert.equal(live().length, 1);
  assert.equal(live()[0].kind, 'watcher');
  const w = live()[0]; G.S.x = w.x; G.S.y = w.y;
  step(0.1);
  assert.ok(w.gone);
});

test('breaking: creepers come for you, and a touch takes HP and sanity', () => {
  G.S.sanity.v = 12; G.S.shadows = 'full';
  G.hurtT = 1e9; run(60); G.hurtT = 0;   // no touches land, so sanity stays at 12
  assert.ok(live().length >= 1 && live().length <= SHADOWS.most.breaking);
  assert.ok(live().every((s) => s.kind === 'creeper'), 'no lungers above 8');
  clearShadows();
  const c = spawnShadow('creeper'); c.x = G.S.x; c.y = G.S.y;
  const hp = G.S.hp;
  step(0.1);
  assert.equal(hp - G.S.hp, SHADOWS.kinds.creeper.dmg);
  assert.equal(G.S.sanity.v, 12 - SHADOWS.kinds.creeper.mind);
});

test('gentle (the default) halves a shadow\'s harm', () => {
  assert.equal(shadowSetting(), 'gentle');
  G.S.sanity.v = 12;
  const c = spawnShadow('creeper'); c.x = G.S.x; c.y = G.S.y;
  const hp = G.S.hp;
  step(0.1);
  assert.equal(hp - G.S.hp, SHADOWS.kinds.creeper.dmg / 2);
});

test('lungers only under 8', () => {
  G.S.sanity.v = 5; G.S.shadows = 'full';
  const kinds = new Set();
  for (let i = 0; i < 40; i++) { clearShadows(); run(25); live().forEach((s) => kinds.add(s.kind)); }
  assert.ok(kinds.has('lunger'));
});

test('none in light, none with the setting off, and they fade when you recover', () => {
  G.S.sanity.v = 12;
  G.S.map = 'house'; run(120); assert.equal(live().length, 0, 'at home');
  G.S.map = 'farm'; setShadows('off'); run(120); assert.equal(shades.length, 0, 'off');
  setShadows('full'); run(60); assert.ok(live().length >= 1);
  G.S.sanity.v = 70; run(1);
  assert.equal(shades.length, 0);
});

test('striking one down gives back sanity', () => {
  G.S.sanity.v = 12;
  const c = spawnShadow('creeper'); c.x = G.S.x + 12; c.y = G.S.y + 4;
  let blows = 0;
  while (!c.gone && blows < 10) { struck({ map: G.S.map, x: G.S.x + 12, y: G.S.y - 4, reach: 16 }); blows++; }
  assert.ok(c.gone);
  assert.equal(blows, 2, 'two blows of the old blade');
  assert.equal(G.S.sanity.v, 12 + SHADOWS.faced);
});

test('old saves start on Gentle; a choice is kept', () => {
  const old = newState(); delete old.shadows;
  assert.equal(merge(old).shadows, 'gentle');
  assert.equal(merge({ ...newState(), shadows: 'off' }).shadows, 'off');
  assert.equal(merge({ ...newState(), shadows: 'nonsense' }).shadows, 'gentle');
});
