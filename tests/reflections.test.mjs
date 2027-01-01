// 368: reflections (systems/water.js) are copied in runs of strips that sway alike, and the mirrored picture is drawn anew
// every second frame, sooner when it no longer covers what you see.
import test from 'node:test';
import assert from 'node:assert/strict';

let drawn = 0;
const ctx = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document = { createElement: () => { const c = ctx(); return { getContext: () => c }; } };
globalThis.Path2D = class { rect() {} };
const { G } = await import('../src/core/game.js');
const { newState } = await import('../src/core/state.js');
const { MAPS } = await import('../src/data/maps.js');
const { TILE } = await import('../src/data/tiles.js');
const { WATER } = await import('../src/data/atmosphere.js');
const { setGraphics } = await import('../src/core/pace.js');
const { drawLayers } = await import('../src/core/registry.js');
const { swayRuns } = await import('../src/systems/water.js');

test('the runs cover every strip once, each swaying as its own strips do', () => {
  for (const t of [0, 1.3, 7.7, 400.2]) {
    const rows = [3, 4, 7], runs = swayRuns(rows, 0, 999, t, false), seen = [];
    for (const [y, h, dx] of runs) for (let s = y; s < y + h; s += 2) { seen.push(s); assert.equal(dx, Math.round(Math.sin(t * 2.2 + s * 0.45) * WATER.wobble) + 0); }
    assert.deepEqual(seen, rows.flatMap((r) => Array.from({ length: 8 }, (_, i) => r * 16 + i * 2)));
    assert.ok(runs.length < seen.length);
  }
  assert.deepEqual(swayRuns([3, 4, 7], 0, 999, 5, true), [[48, 32, 0], [112, 16, 0]], 'ice is still: one run a stretch');
  assert.deepEqual(swayRuns([3], 53, 57, 5, true), [[52, 6, 0]], 'only what shows');
});

test('drawn anew every second frame, at once when the view leaves it, each farmer their own', () => {
  G.S = newState(); setGraphics('full');
  const y = MAPS.town.grid.findIndex((row) => [...row].includes(TILE.water)), e = { y: y * 16, draw: () => drawn++ };
  assert.ok(y >= 0); Object.assign(G.S, { map: 'town', weather: 'mist' });
  const frame = (cam, who = 'you') => {
    G.drawing = { who, map: 'town', farmer: G.S, cam, camY: y * 16 - 60, w: 200, h: 120, x0: 0, entities: [e] };
    drawn = 0; drawLayers(ctx(), 6, 6); return drawn;
  };
  assert.deepEqual([frame(100), frame(101), frame(102), frame(103)], [1, 0, 1, 0], 'walking');
  assert.deepEqual([frame(300), frame(600)], [1, 1], 'far off: at once');
  assert.deepEqual([frame(600, 'p2'), frame(600), frame(600, 'p2')], [1, 0, 0]);
  setGraphics('light'); assert.equal(frame(900), 0, 'none on light graphics');
  G.drawing = null; setGraphics('auto');
});

test('426: water mirrors what stands at its own bank, not what stands across a path or on an island\'s other side', async () => {
  const { runsOf, mirroredIn } = await import('../src/systems/water.js'), { PARK } = await import('../src/data/maps.js');
  const runs = runsOf(MAPS.town.grid), seen = (x, y, foot) => runs.slice(0, mirroredIn(runs, foot)).some(([a, top, end]) => a === x && y >= top && y < end);
  const [x0, , , y1] = PARK.island, band = 17 * 16 + 14;
  assert.ok(!seen(x0 + 2, y1 + 1, band), 'the bandstand is not in the water south of its island');
  assert.ok(seen(x0 + 2, y1 + 1, y1 * 16 + 14), 'what stands on the south bank is');
  const [bx, by] = PARK.bridges[0];
  assert.ok(seen(bx, by + 1, (PARK.pond[1] - 1) * 16 + 14), 'a footbridge does not break the water it crosses');
  assert.equal(runs.reduce((n, [, a, b]) => n + b - a, 0) >= MAPS.town.grid.reduce((n, row) => n + [...row].filter((t) => t === TILE.water).length, 0), true, 'every water tile is in one');
});
