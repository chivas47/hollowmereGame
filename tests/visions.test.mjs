// Roadmap 138b: what a falling mind shows. Nothing while steady; a glimpse and whispers when uneasy; phantoms when
// shaken, gone as you come near, never saved, never more than the stage allows.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { on, emit } from '../src/core/events.js';
import { T } from '../src/core/constants.js';
import { VISIONS } from '../src/data/sanity.js';
import { seen, step, stage, spawnPhantom, clear, vignetteAlpha, fadeOf } from '../src/systems/visions.js';
import { freshFarm } from './setup.mjs';

const sounds = [];
on('sfx', (s) => sounds.push(typeof s === 'string' ? s : s.id));
beforeEach(() => {
  freshFarm({ map: 'farm', profile: { name: 'A', farm: 'B' } });
  G.S.x = 12 * T; G.S.y = 9 * T;
  G.drawing = { cam: 0, camY: 0, w: 24 * T, h: 16 * T };   // the whole farm on screen
  G.moving = false; sounds.length = 0; clear();
  seen.whisperIn = seen.phantomIn = seen.glimpseIn = null;
});
const run = (secs) => { for (let t = 0; t < secs; t += 0.1) step(0.1); };

test('steady: nothing at all', () => {
  G.S.sanity.v = 80;
  run(120);
  assert.equal(stage(), 'steady');
  assert.equal(seen.phantoms.length, 0);
  assert.equal(seen.glimpse, null);
  assert.deepEqual(sounds, []);
});

test('uneasy: whispers and glimpses, no phantoms', () => {
  G.S.sanity.v = 45;
  let glimpsed = false;
  for (let t = 0; t < 120; t += 0.1) { step(0.1); glimpsed ||= !!seen.glimpse; }
  assert.ok(sounds.includes('whisper'));
  assert.ok(glimpsed, 'a shape at the edge of sight');
  assert.equal(seen.phantoms.length, 0);
});

test('shaken: phantoms appear, never more than one at once', () => {
  G.S.sanity.v = 25;
  let most = 0;
  for (let t = 0; t < 200; t += 0.1) { step(0.1); most = Math.max(most, seen.phantoms.filter((f) => !f.gone).length); }
  assert.equal(most, VISIONS.phantoms.most.shaken);
});

test('a phantom appears on screen, not beside you, and vanishes as you come near', () => {
  G.S.sanity.v = 25;
  const f = spawnPhantom('figure');
  assert.ok(f);
  const d = Math.hypot(f.x - G.S.x, f.y - (G.S.y - 6));
  assert.ok(d >= VISIONS.phantoms.from * T - T && d <= VISIONS.phantoms.to * T + T, `${d}`);
  G.S.x = f.x; G.S.y = f.y + 6;
  step(0.1);
  assert.equal(f.gone, true);
  run(1);
  assert.ok(!seen.phantoms.includes(f), 'faded and removed');
});

test('forage phantoms only outdoors', () => {
  G.S.sanity.v = 25; G.S.map = 'house';
  for (let i = 0; i < 20; i++) { clear(); const f = spawnPhantom(); if (f) assert.notEqual(f.kind, 'forage'); }
});

test('recovering, a new map or a cutscene clears them', () => {
  G.S.sanity.v = 10;
  spawnPhantom('figure');
  emit('map:changed', 'house');
  assert.equal(seen.phantoms.length, 0);
  G.S.map = 'farm'; spawnPhantom('figure');
  G.S.sanity.v = 90; step(0.1);
  assert.equal(seen.phantoms.length, 0);
});

test('footsteps behind you when you stop, and they stop when you move', () => {
  G.S.sanity.v = 10;
  const saved = Math.random; Math.random = () => 0;   // always heard
  try {
    G.moving = true; step(0.1); G.moving = false; step(0.1);
    assert.ok(seen.steps.length >= VISIONS.footsteps.steps[0]);
    run(2);
    assert.ok(sounds.includes('phantomStep'));
    G.moving = true; step(0.1); G.moving = false; step(0.1);
    G.moving = true; step(0.1);
    assert.equal(seen.steps.length, 0);
  } finally { Math.random = saved; }
});

test('nothing is saved', () => {
  G.S.sanity.v = 10; spawnPhantom('figure');
  assert.ok(!JSON.stringify(G.S).includes('phantom'));
});

test('the small hours are darker, never pitch black, and dawn greys in before 6 am', async () => {
  const { lightAt } = await import('../src/systems/lighting.js');
  const at = (h) => lightAt(h * 60).alpha;
  assert.ok(at(27) > at(26) && at(26) > at(23), 'darker after 2 am than before');
  for (const h of [2, 3, 4, 5]) assert.ok(at(h + 24) <= 0.8, `${h} am not pitch black`);
  assert.ok(at(29.5) < at(28), 'dawn coming at 5:30');
  assert.ok(Math.abs(lightAt(30 * 60).alpha - lightAt(6 * 60).alpha) < 0.01, '6 am matches the new morning');
});

test('the edges pulse while sanity is falling, even when steady, and are clear when it is not', () => {
  const P = VISIONS.draining.period;
  assert.equal(vignetteAlpha('steady', false, P / 2), 0, 'steady and not falling: nothing');
  assert.ok(Math.abs(vignetteAlpha('steady', true, P / 2) - VISIONS.draining.pulse) < 1e-9, 'falling: the pulse at its height');
  assert.equal(vignetteAlpha('steady', true, 0), 0, 'and it fades between beats');
  assert.ok(vignetteAlpha('uneasy', true, P / 2) > vignetteAlpha('uneasy', false, P / 2), 'on top of the stage');
  assert.ok(vignetteAlpha('breaking', true, P / 2) <= 0.8, 'never past 0.8');
});

test('the colour goes out of the world as sanity falls: none at full, more the lower it is', () => {
  assert.equal(fadeOf(100), 0);
  assert.ok(fadeOf(90) > 0, 'already a little at 90');
  assert.ok(fadeOf(40) > fadeOf(70));
  assert.equal(fadeOf(0), VISIONS.fade.most);
  assert.ok(VISIONS.fade.most < 1, 'never fully grey');
});
