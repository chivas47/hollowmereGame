// 367: a row of crops or grass is kept as one picture (render/stamp.js keptRow): painted again only when it looks
// different, and copied without what stands apart just now, so nobody is hidden and nothing is drawn twice.
import test from 'node:test';
import assert from 'node:assert/strict';

let painted = 0;
const ctx = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => { const c = ctx(); return { getContext: () => c }; } };
const { G } = await import('../src/core/game.js');
const { keptRow } = await import('../src/render/stamp.js');
const see = (cam, w = 100) => { G.drawing = { cam, camY: 0, w, h: 100 }; };
const row = (key, from, gaps) => {
  const out = [];
  keptRow({ drawImage: (img, sx, sy, sw, sh, x, y, w) => out.push([sx, x, w]) }, key, from, 16, 32, 160, 32, () => painted++, gaps);
  return out;   // [from px in the picture, to px in the world, wide]
};

test('painted once while it looks the same, again when a crop grows or is picked', () => {
  see(0); painted = 0;
  row('a', 'young'); row('a', 'young'); see(40); row('a', 'young');
  assert.equal(painted, 1, 'walking along it paints nothing');
  row('a', 'ripe'); assert.equal(painted, 2);
  row('b', 'ripe'); assert.equal(painted, 3, 'each row its own');
});
test('only what shows is copied, each part to its own place', () => {
  see(0); assert.deepEqual(row('a', 'ripe'), [[0, 16, 84]]);
  see(40); assert.deepEqual(row('a', 'ripe'), [[24, 40, 100]]);
  see(300); assert.deepEqual(row('a', 'ripe'), []);
});
test('what stands apart is left out, at either end, side by side and off the screen too', () => {
  see(0, 400);
  assert.deepEqual(row('a', 'ripe', [[48, 64]]), [[0, 16, 32], [48, 64, 112]]);
  assert.deepEqual(row('a', 'ripe', [[16, 32], [32, 48], [160, 176]]), [[32, 48, 112]]);
  see(56, 40);
  assert.deepEqual(row('a', 'ripe', [[16, 32], [48, 64], [160, 176]]), [[48, 64, 32]]);
});
