// Roadmap 467: a step for every few pixels walked, by each farmer, and none for being put somewhere else.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { stats } from '../src/audio/engine.js';
import { freshFarm } from './setup.mjs';
import '../src/audio/footsteps.js';
const frame = () => runUpdaters(0);
const steps = (fn) => { const n = stats.steps; fn(); return stats.steps - n; };

test('you and the second farmer each have your own steps; a jump on the same map makes none', () => {
  const S = freshFarm({ x: 100, y: 100 }); G.P2 = null; G.moving = true; frame(0);
  const go = (who) => { for (let i = 0; i < 60; i++) { who.x += 1; frame(0); } };
  assert.equal(steps(() => go(S)), 4);
  assert.equal(steps(() => { S.x += 280; for (let i = 0; i < 20; i++) frame(0); }), 0, 'put 280 pixels away');
  G.moving = false; G.P2 = { map: 'farm', x: 50, y: 100, moving: true }; frame(0);
  assert.equal(steps(() => go(G.P2)), 4, 'theirs');
  G.P2 = null; frame(0);
});
