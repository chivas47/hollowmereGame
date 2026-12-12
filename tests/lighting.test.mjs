// The lighting engine: one pass for every dark and light (systems/lighting.js), shadows from walls
// (systems/shadowcast.js) and the sun (data/lighting.js sunShadow). What a player would notice breaking: a light
// shining through a wall, a lit wall face going black, two systems darkening one map, the sun's shadow at night, a
// lit brazier not lighting a dark floor, a brazier lit and its light not showing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { retile } from '../src/core/events.js';
import { CRYPT } from '../src/data/hollow.js';
import { edgesOf, reach, openPoint } from '../src/systems/shadowcast.js';
import { SHADOWS, SHAPES, ramp, flicker, wobble, sunShadow, SUN } from '../src/data/lighting.js';
import { addDark, addLight, collectDarks, collectLights } from '../src/core/registry.js';
import { darksNow, lightsNow, lightAt, memoGrid } from '../src/systems/lighting.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import '../src/systems/skylight.js';   // the systems that darken maps, as main.js plugs them in
import '../src/systems/indoors.js';
import { freshFarm } from './setup.mjs';

const B = new Set(['X']), T = 16;
// Is (x, y) inside the polygon [x0, y0, x1, y1, ...]? (even-odd)
function inside(poly, x, y) {
  let hit = false;
  for (let i = 0, j = poly.length - 2; i < poly.length; j = i, i += 2) {
    const [xi, yi, xj, yj] = [poly[i], poly[i + 1], poly[j], poly[j + 1]];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

test('walls become straight edges between wall and open tiles, joined into runs', () => {
  const g = ['XXXXX', 'X...X', 'XXXXX'];
  const e = edgesOf(g, B);
  assert.equal(e.length, 4, 'a room is four edges, not one per tile side');
  const top = e.find((k) => k.wy === -1);
  assert.deepEqual([top.x1, top.y1, top.x2, top.y2], [16, 16, 64, 16]);
  assert.equal(edgesOf(['...'], B).length, 4, 'off the map counts as wall');
});

test('a pillar shadows what stands behind it; the open floor round the light is lit', () => {
  const g = ['XXXXXXXX', 'X......X', 'X..X...X', 'X......X', 'XXXXXXXX'];
  const { poly } = reach(edgesOf(g, B), 1.5 * T, 2.5 * T, 300);
  assert.ok(inside(poly, 2.5 * T, 2.5 * T), 'beside the light');
  assert.ok(!inside(poly, 5.5 * T, 2.5 * T), 'straight behind the pillar is dark');
  assert.ok(inside(poly, 4.5 * T, 3.5 * T) || inside(poly, 1.5 * T, 3.5 * T), 'round it is lit');
  for (let i = 0; i < poly.length; i += 2) {   // never past the room's walls
    assert.ok(poly[i] >= T - 1e-6 && poly[i] <= 7 * T + 1e-6 && poly[i + 1] >= T - 1e-6 && poly[i + 1] <= 4 * T + 1e-6, `${poly[i]},${poly[i + 1]}`);
  }
});

test('the wall faces a light falls on are lit, rim tiles deep, and the ones behind a pillar are not', () => {
  const g = ['XXXXXXXX', 'X......X', 'X..X...X', 'X......X', 'XXXXXXXX'];
  const { cells } = reach(edgesOf(g, B), 1.5 * T, 2.5 * T, 300, { grid: g, rim: { depth: 2, tiles: ['X'] } });
  const lit = new Set(cells.map(([x, y]) => `${x},${y}`));
  assert.ok(lit.has('3,2'), 'the pillar\'s own face');
  assert.ok(lit.has('0,2'), 'the wall beside the light');
  assert.ok(!lit.has('7,2'), 'the wall straight behind the pillar');
  for (const k of lit) { const [x, y] = k.split(',').map(Number); assert.equal(g[y][x], 'X', `only walls: ${k}`); }
  const thick = ['XXXXX', 'XXXXX', 'X...X', 'XXXXX'];
  const deep = new Set(reach(edgesOf(thick, B), 2.5 * T, 2.5 * T, 300, { grid: thick, rim: { depth: 2, tiles: ['X'] } }).cells.map(([x, y]) => `${x},${y}`));
  assert.ok(deep.has('2,1') && deep.has('2,0'), 'a north wall: its face and the top above it');
});

test('a light set into a wall casts its shadows from the open tile in front of it', () => {
  const g = ['XXXX', 'X..X', 'XXXX'];
  const at = openPoint(g, B, 1.5 * T, 0.5 * T);
  assert.equal(Math.floor(at.y / T), 1, 'moved down into the room');
  assert.deepEqual(openPoint(g, B, 1.5 * T, 1.5 * T), { x: 1.5 * T, y: 1.5 * T }, 'an open light stays put');
  assert.equal(openPoint(['XXXXX', 'XXXXX', 'XXXXX', 'XXXXX', 'XXXXX'], B, 2.5 * T, 2.5 * T), null, 'walled in: no shadows');
});

test('caves and rooms cast shadows; water, lava and rocks do not stop light', () => {
  assert.ok(SHADOWS.cave.block.includes('X') && SHADOWS.house.block.includes('I'));
  for (const t of ['~', 'ȶ', 'R', 'f']) assert.ok(!SHADOWS.cave.block.includes(t), t);
  assert.equal(SHADOWS.undefined, undefined, 'outdoors: no wall shadows');
});

test('falloffs: ramps keep to 64ths, so a light that changes size reuses its sprite; flames stay in bounds', () => {
  assert.deepEqual(ramp(0.25), [[0, 1], [0.25, 1], [1, 0]]);
  assert.equal(ramp(0.2501).join(), ramp(0.25).join());
  assert.equal(ramp(0), SHAPES.linear);
  const L = { flick: 0.3, rate: 7, ph: 1, wobble: 0.05, x: 10, y: 20 };
  for (let t = 0; t < 20; t += 0.07) {
    const f = flicker(L, t), w = wobble(L, t);
    assert.ok(f <= 1 && f >= 0.7 - 1e-9, `flicker ${f}`);
    assert.ok(w >= 1 - 0.05 * 1.75 - 1e-9 && w <= 1 + 0.05 * 1.75 + 1e-9, `wobble ${w}`);
  }
  assert.equal(flicker({}, 3), 1, 'a steady light');
  assert.equal(wobble({ x: 1, y: 1 }, 3), 1);
});

test('the sun: west in the morning, east in the evening, shortest at noon, none at night or in rain', () => {
  const am = sunShadow(8 * 60, 'sun'), noon = sunShadow((SUN.from + SUN.to) / 2, 'sun'), pm = sunShadow(18 * 60, 'sun');
  assert.ok(am.dx < 0 && pm.dx > 0, 'falls away from the sun');
  assert.ok(am.dy < 0 && noon.dy < 0, 'leans north: the sun stands in the south');
  const len = (s) => Math.hypot(s.dx, s.dy);
  assert.ok(len(noon) < len(am) && len(noon) < len(pm), 'shortest at noon');
  assert.equal(sunShadow(22 * 60, 'sun'), null);
  assert.equal(sunShadow(3 * 60, 'sun'), null);
  assert.equal(sunShadow(12 * 60, 'rain'), null);
  assert.ok(sunShadow(12 * 60, 'mist').alpha < noon.alpha, 'mist softens it');
  assert.ok(sunShadow(SUN.from + 5, 'sun').alpha < noon.alpha, 'it fades in at sunrise');
});

test('a system that throws while lighting is reported and skipped; the rest still light', () => {
  freshFarm();
  const ctx = { mapId: 'nowhere' };
  addLight((c) => { if (c.mapId === 'nowhere') throw new Error('broken light'); return null; });
  addLight((c) => (c.mapId === 'nowhere' ? [{ x: 1, y: 1, r: 4 }] : null));
  addDark((c) => (c.mapId === 'nowhere' ? [{ rgb: '0,0,0', alpha: 0.5 }] : null));
  const was = console.error; let reported = 0; console.error = () => { reported++; };
  try {
    assert.equal(collectLights(ctx).length, 1);
    assert.equal(collectLights(ctx).length, 1);
    assert.equal(reported, 1, 'reported once');
  } finally { console.error = was; }
  assert.equal(collectDarks(ctx).length, 1);
});

test('one dark per map: a second whole-map dark is left out, a zone\'s dark (a rect) is kept', () => {
  freshFarm();
  addDark((c) => (c.mapId === 'twodarks' ? [{ rgb: '1,1,1', alpha: 0.5 }, { rgb: '2,2,2', alpha: 0.5 }, { rgb: '3,3,3', alpha: 0.9, rect: [1, 1, 2, 2] }] : null));
  const was = console.error; console.error = () => {};
  try {
    const d = darksNow({ mapId: 'twodarks', map: {}, view: { x: 0, y: 0, w: 384, h: 256 }, viewer: G.S, t: 0, minute: 600 });
    assert.equal(d.filter((k) => !k.rect).length, 1);
    assert.deepEqual(d.find((k) => k.rect).px, [16, 16, 32, 32], 'its rect in world px');
  } finally { console.error = was; }
});

test('the open air darkens by the hour; a room by its own dark; the mine by its ring', () => {
  freshFarm();
  const at = (map, minute) => darksNow({ mapId: map, map: MAPS[map], view: { x: 0, y: 0, w: 384, h: 256 }, viewer: G.S, t: 0, minute });
  assert.equal(at('farm', 12 * 60).length, 0, 'noon: no dark');
  assert.ok(Math.abs(at('farm', 22 * 60)[0].alpha - lightAt(22 * 60).alpha) < 1e-9, 'night: the hour\'s dark');
  G.S.map = 'house'; G.S.time = 22 * 60;
  assert.equal(at('house', 22 * 60).length, 1, 'a room has its own dark');
  G.S.day = 3; enterMine(1);
  assert.equal(at('mine', 10 * 60).length, 1, 'the mine\'s ring');
  assert.ok(!at('mine', 10 * 60)[0].deep);
});

test('on a dark floor only you and lit braziers lift the dark, and a brazier lit now lights at once', () => {
  freshFarm();
  G.S.day = 2;
  let n = 61;
  for (; n < 80; n++) { enterMine(n); if (MINE.dark && MAPS.mine.grid.some((row) => row.includes(CRYPT.brazier))) break; }
  assert.ok(MINE.dark, 'a Bone Crypts floor is dark');
  const view = { x: -1e4, y: -1e4, w: 2e4, h: 2e4 }, ctx = () => ({ mapId: 'mine', map: MAPS.mine, view, viewer: G.S, t: 0, minute: 600 });
  assert.ok(darksNow(ctx())[0].deep, 'a deep dark');
  const before = lightsNow(ctx()).filter((L) => L.pierce).length;
  assert.equal(before, 1, 'only your own light');
  const g = MAPS.mine.grid, y = g.findIndex((row) => row.includes(CRYPT.brazier)), x = g[y].indexOf(CRYPT.brazier);
  g[y][x] = CRYPT.lit; retile('mine', [[x, y]]);
  assert.equal(lightsNow(ctx()).filter((L) => L.pierce).length, 2, 'the brazier lifts it the moment it is lit');
});

test('a value kept per grid is worked out again when a tile changes, not every frame', () => {
  freshFarm();
  G.S.day = 2; enterMine(1);
  let runs = 0;
  const get = () => memoGrid('mine', 'test', () => ++runs);
  get(); get(); get();
  assert.equal(runs, 1);
  retile('mine', [[1, 1]]);
  get();
  assert.equal(runs, 2);
});
