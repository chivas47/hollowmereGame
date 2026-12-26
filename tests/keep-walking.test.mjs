// 309: walking on through a map's edge: what you hold stays held (systems/player.js), so you never stop dead there.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';
import { runUpdaters } from '../src/core/registry.js';
import { MAPS } from '../src/data/maps.js';
import '../src/systems/player.js';

const PUSH = { left: [2, 0], right: [-2, 0], up: [0, 2], down: [0, -2] };
for (const [from, to] of [['village', 'town'], ['town', 'village'], ['farm', 'village']]) {
  test(`${from} to ${to}: still walking on the other side, and not back again`, () => {
    freshFarm({ map: from }); G.P2 = null; G.paused = false; G.cut = null; G.lock = false; G.anim = null;
    const [at, e] = Object.entries(MAPS[from].exits).find(([, x]) => x.to === to), [x, y] = at.split(',').map(Number), [a, b] = PUSH[e.dir];
    Object.assign(G.S, { map: from, x: (x + a) * 16 + 8, y: (y + b) * 16 + 12 });
    G.keys = { [e.dir]: true };
    for (let i = 0; i < 180 && G.S.map === from; i++) { G.cut = null; runUpdaters(1 / 60); }
    assert.equal(G.S.map, to);
    const was = [G.S.x, G.S.y];
    for (let i = 0; i < 30; i++) { G.cut = null; runUpdaters(1 / 60); }
    assert.equal(G.S.map, to);
    assert.ok(G.moving && Math.hypot(G.S.x - was[0], G.S.y - was[1]) > 12);
    G.keys = {};
  });
}
