// v425: what a tool does to the world happens as it lands (core/landing.js): energy on the press, the soil, the rock
// and the tree at contact. Never lost (leaving the map, the night, the next swing land it first), never landed twice,
// never in a world that moved on (a new game drops it; a target gone meanwhile is left alone).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { emit } from '../src/core/events.js';
import { runInteractions } from '../src/core/registry.js';
import { HOTBAR } from '../src/data/hotbar.js';
import { MAPS } from '../src/data/maps.js';
import { placePlayer, tileAt } from '../src/systems/world.js';
import { stepAnim } from '../src/systems/animation.js';
import { sleep } from '../src/systems/days.js';
import { contactAt } from '../src/render/animation.js';
import { waitingFor } from '../src/core/landing.js';
import '../src/systems/farming.js';
import '../src/systems/clearing.js';
import { freshFarm, landed } from './setup.mjs';

// Open, untilled farm grass with open grass below it: a tile to stand on and the one faced.
function openPlot() {
  const g = MAPS.farm.grid, free = (x, y) => g[y]?.[x] === 'g' && !G.S.debris[`${x},${y}`] && !G.S.soil[`${x},${y}`];
  for (let y = 5; y < g.length - 5; y++) for (let x = 5; x < g[0].length - 5; x++) if (free(x, y) && free(x, y + 1) && free(x, y + 2)) return [x, y];
  throw new Error('no open grass');
}
function hoeAt() {
  freshFarm({ slot: HOTBAR.indexOf('hoe'), debris: {} });
  const [x, y] = openPlot();
  placePlayer('farm', x, y, 'down');
  return { x, y, key: `${x},${y + 1}`, use: () => runInteractions({ tx: x, ty: y + 1, tile: tileAt(x, y + 1), mapId: 'farm', item: 'hoe' }) };
}

test('the hoe spends its energy on the press and turns the soil when the blade lands', () => {
  const { key, use } = hoeAt(), e = G.S.energy;
  assert.ok(use());
  assert.equal(G.S.energy, e - 2, 'energy on the press');
  assert.equal(G.S.soil[key], undefined, 'no soil yet: the hoe is still coming down');
  const a = G.anim, hit = a.dur * contactAt(a);
  stepAnim(a, hit - 0.01);
  assert.equal(G.S.soil[key], undefined, 'nor a moment before contact');
  stepAnim(a, 0.02);
  assert.ok(G.S.soil[key], 'tilled at contact');
  assert.ok(!waitingFor('you'));
  G.anim = null;
});

test('nothing waiting is ever lost: leaving the map, the night and the next swing land it first', () => {
  let t = hoeAt();
  t.use(); placePlayer('town', 5, 5, 'down');
  assert.ok(G.S.soil[t.key], 'leaving the farm lands the swing first');
  t = hoeAt();
  t.use(); sleep(false);
  assert.ok(G.S.soil[t.key], 'the night lands it before the day ends');
  t = hoeAt();
  t.use(); G.anim = null;
  placePlayer('farm', t.x, t.y + 1, 'down');
  runInteractions({ tx: t.x, ty: t.y + 2, tile: tileAt(t.x, t.y + 2), mapId: 'farm', item: 'hoe' });
  assert.ok(G.S.soil[t.key], 'the next swing lands the one before it');
  landed();
  assert.ok(G.S.soil[`${t.x},${t.y + 2}`]);
});

test('a swing lands once, and only on what is still there', () => {
  const t = hoeAt();
  t.use(); landed();
  G.S.soil[t.key].w = true;
  landed();
  assert.equal(G.S.soil[t.key].w, true, 'landing again does nothing: the soil is not made afresh');
  freshFarm({ slot: HOTBAR.indexOf('axe'), debris: {} });
  const [x, y] = openPlot(), k = `${x},${y + 1}`;
  G.S.debris[k] = { kind: 'twig' };
  placePlayer('farm', x, y, 'down');
  assert.ok(runInteractions({ tx: x, ty: y + 1, tile: tileAt(x, y + 1), mapId: 'farm', item: 'axe' }));
  assert.ok(G.S.debris[k], 'the twig waits for the axe');
  delete G.S.debris[k];   // gone meanwhile (farmer two's axe got there first)
  const wood = G.S.bag.wood || 0;
  assert.doesNotThrow(() => landed());
  assert.equal(G.S.bag.wood || 0, wood, 'nothing from a twig no longer there');
});

test('a new game drops what waits: it belonged to the world being replaced', () => {
  const t = hoeAt(), S = G.S;
  t.use(); emit('game:loaded');
  assert.ok(!waitingFor('you'));
  landed();
  assert.equal(S.soil[t.key], undefined);
  G.anim = null;
});

// 219: facing up, the splash and the sparks used to show on the back of the farmer's head.
test('a tool\'s hit shows on the tile ahead, clear of the farmer, whichever way they face', () => {
  const HEAD = 24;   // the farmer's height over their feet, px
  for (const dir of ['up', 'down', 'left', 'right']) {
    const { x, y } = hoeAt();
    placePlayer('farm', x, y, dir);
    const fx = G.fx.parts.length, a = { kind: 'pick', t: 0, dur: 0.3, from: 0, to: 0, strike: 0.3, dir, impact: 'stone', hit: false }, me = G.S;
    stepAnim(a, 0.3);
    const star = G.fx.parts.slice(fx).find((q) => q.star);
    assert.ok(star, `${dir}: it landed`);
    const dx = star.x - me.x, dy = star.y - me.y;
    if (dir === 'up') assert.ok(dy < -HEAD, `up: over the head (${dy})`);
    if (dir === 'down') assert.ok(dy > 0, `down: before the feet (${dy})`);
    if (dir === 'left') assert.ok(dx <= -8, `left (${dx})`);
    if (dir === 'right') assert.ok(dx >= 8, `right (${dx})`);
  }
});
