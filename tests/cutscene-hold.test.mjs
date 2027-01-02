// The world holds still while a cutscene plays (core/registry.js addHold, addWorldUpdater): you cannot move in one, so
// no creature moves on or hurts you, no glob flies, no floor's clock (a cave-in) runs; harm is refused meanwhile, and
// for HURT.grace seconds after the scene ends. The scene itself, and everything not hostile, runs on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters, worldHeld } from '../src/core/registry.js';
import { HURT } from '../src/data/animation.js';
import { playCutscene, finish } from '../src/systems/cutscene.js';
import { slimes, spawnFloor, shots } from '../src/systems/monsters.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import { hurtPlayer } from '../src/systems/health.js';
import { state } from '../src/systems/floorKit.js';
import '../src/systems/floors.js';
import '../src/systems/treasure.js';
import { freshFarm } from './setup.mjs';

const tick = (secs, dt = 0.05) => { for (let t = 0; t < secs; t += dt) runUpdaters(dt); };
function inMine(type = null) {
  freshFarm(); G.paused = false; G.dialog = { you: false, p2: false }; G.hurtT = 0; G.block = 0;
  G.S.cutscenes.hollow = 1;   // seen already: nothing plays on arrival unless the test asks
  enterMine(18, 'hollow', type);
  slimes.length = 0; shots.length = 0;
  G.S.hp = G.S.maxHp = 100;
}
function startScene() {
  assert.ok(playCutscene('hollow', { replay: true }));
  runUpdaters(0);   // it begins
  assert.equal(G.cut?.id, 'hollow');
  assert.ok(worldHeld());
}

test('in a cutscene a creature beside you neither moves nor hurts you; the scene plays on', () => {
  inMine();
  const m = spawnFloor('slime', Math.floor(G.S.x / 16) + 1, Math.floor(G.S.y / 16), 18);
  startScene();
  const at = [m.x, m.y], line = G.cut.i;
  tick(3);
  assert.deepEqual([m.x, m.y], at, 'the creature stands still');
  assert.equal(G.S.hp, 100, 'no harm');
  assert.ok(G.cut === null || G.cut.i >= line, 'the scene itself is not held');
});

test('harm from anywhere is refused while a scene plays (a trap, a burn), and a glob in flight waits', () => {
  inMine();
  startScene();
  hurtPlayer(30, G.S.x + 8, G.S.y);
  assert.equal(G.S.hp, 100);
  shots.push({ map: G.S.map, x: G.S.x + 40, y: G.S.y - 6, vx: -120, vy: 0, t: 2, dmg: 10, color: '#fff' });
  tick(1);
  assert.equal(shots[0].x, G.S.x + 40, 'the glob hangs where it was');
  assert.equal(G.S.hp, 100);
});

test('a caving floor does not fall while a scene plays', () => {
  inMine('collapse');
  assert.equal(MINE.type, 'collapse');
  const c = state().cave, t0 = c.t;
  startScene();
  tick(10);
  assert.equal(c.t, t0, 'its clock waits');
});

test('after the scene, a short grace; then the world moves and hurts again', () => {
  inMine();
  startScene();
  finish();
  assert.ok(!worldHeld());
  assert.equal(G.graceT, HURT.grace);
  hurtPlayer(30, G.S.x + 8, G.S.y);
  assert.equal(G.S.hp, 100, 'no harm in the grace');
  tick(HURT.grace + 0.1);
  assert.equal(G.graceT, 0);
  hurtPlayer(30, G.S.x + 8, G.S.y);
  assert.ok(G.S.hp < 100, 'harm lands once it is over');
});
