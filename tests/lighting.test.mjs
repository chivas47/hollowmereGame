// The lighting engine: one pass for every dark and light (systems/lighting.js), light spreading past walls
// (systems/lightspread.js). What a player would notice breaking: a light shining through a wall, a hard black wedge
// behind a pillar, a lit wall face going black, two systems darkening one map, a lit brazier not lighting a dark
// floor, a brazier lit and its light not showing.
import { tileCastersOf } from '../src/data/casters.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { G } from '../src/core/game.js';
import { MAPS } from '../src/data/maps.js';
import { retile } from '../src/core/events.js';
import { CRYPT } from '../src/data/hollow.js';
import { spread, openPoint } from '../src/systems/lightspread.js';
import { WALLS, SHAPES, ramp, flicker, wobble } from '../src/data/lighting.js';
import { addDark, addLight, collectDarks, collectLights } from '../src/core/registry.js';
import { darksNow, lightsNow, lightAt } from '../src/systems/lighting.js';
import { memoGrid } from '../src/core/tilekey.js';
import { MINE, enterMine } from '../src/systems/mine.js';
import '../src/systems/skylight.js';   // the systems that darken maps, as main.js plugs them in
import '../src/systems/indoors.js';
import { freshFarm } from './setup.mjs';

const B = new Set(['X']), T = 16;
// How much of a light reaches the world point (x, y), from a field (systems/lightspread.js).
const at = (f, x, y) => f.v[Math.floor((y - f.y) / f.cell) * f.cols + Math.floor((x - f.x) / f.cell)];
const RIM = { depth: 2, tiles: ['X'] };

test('in the open a light reaches everything round it in full', () => {
  const g = Array.from({ length: 12 }, () => '.'.repeat(12));
  const f = spread(g, B, 6 * T, 6 * T, 80, { T, cells: 2, bend: 2 });
  for (let y = 2 * T; y < 10 * T; y += 5) for (let x = 2 * T; x < 10 * T; x += 5) assert.equal(at(f, x, y), 1, `${x},${y}`);
  assert.equal(f.x % (T / 2), 0, 'cells lie on the tile grid');
});

test('a pillar leaves a soft patch of dark behind it, not a hard wedge; light creeps round a corner', () => {
  const g = ['XXXXXXXXXXXXXX', 'X............X', 'X............X', 'X...X........X', 'X............X', 'X............X', 'XXXXXXXXXXXXXX'];
  const f = spread(g, B, 2.5 * T, 3.5 * T, 200, { T, cells: 2, bend: 2 });
  assert.equal(at(f, 3.5 * T, 3.5 * T), 1, 'beside the light');
  assert.equal(at(f, 6.5 * T, 1.5 * T), 1, 'seen past the pillar');
  const behind = at(f, 5.5 * T, 3.5 * T);
  assert.ok(behind < 1 && behind > 0, `just behind it: dimmed, not black (${behind})`);
  const wide = ['XXXXXXXXXXXXXX', 'X............X', 'X...X........X', 'X...X........X', 'X...X........X', 'X............X', 'XXXXXXXXXXXXXX'];
  const w = at(spread(wide, B, 2.5 * T, 3.5 * T, 200, { T, cells: 2, bend: 2 }), 5.5 * T, 3.5 * T);
  assert.ok(w < behind, `a wider block leaves a darker patch (${w} < ${behind})`);
  const corridor = ['XXXXXXXXXX', 'X........X', 'XXXXX.XXXX', 'X........X', 'XXXXXXXXXX'];
  const c = spread(corridor, B, 2.5 * T, 1.5 * T, 200, { T, cells: 2, bend: 2 });
  const round = at(c, 5.5 * T, 3.5 * T), far = at(c, 1.5 * T, 3.5 * T);
  assert.ok(round > 0, `through the gap and round the corner: a little light (${round})`);
  assert.equal(far, 0, 'far round the corner: none');
});

test('walls take the light on their face, rim tiles deep, and pass none of it on', () => {
  const g = ['XXXXXXX', 'XXXXXXX', 'XXXXXXX', 'X.....X', 'XXXXXXX', 'X.....X', 'XXXXXXX'];
  const f = spread(g, B, 3.5 * T, 3.5 * T, 200, { T, cells: 2, bend: 2, rim: RIM });
  assert.ok(at(f, 3.5 * T, 2.5 * T) > 0.5, 'the north wall\'s face');
  assert.ok(at(f, 3.5 * T, 1.5 * T) > 0, 'and the top above it');
  assert.equal(at(f, 3.5 * T, 0.5 * T), 0, 'no deeper than the rim');
  assert.equal(at(f, 3.5 * T, 5.5 * T), 0, 'the room behind the wall stays dark');
  assert.equal(spread(g, B, 3.5 * T, 3.5 * T, 200, { T, cells: 2, bend: 2 }).v.some((v, k) => v > 0 && g[Math.floor((f.y + Math.floor(k / f.cols) * f.cell) / T)]?.[Math.floor((f.x + (k % f.cols) * f.cell) / T)] === 'X'), false, 'no rim: walls stay unlit');
});

test('a light set into a wall spreads from the open tile in front of it', () => {
  const g = ['XXXX', 'X..X', 'XXXX'];
  const p = openPoint(g, B, 1.5 * T, 0.5 * T);
  assert.equal(Math.floor(p.y / T), 1, 'moved down into the room');
  assert.deepEqual(openPoint(g, B, 1.5 * T, 1.5 * T), { x: 1.5 * T, y: 1.5 * T }, 'an open light stays put');
  assert.equal(openPoint(['XXXXX', 'XXXXX', 'XXXXX', 'XXXXX', 'XXXXX'], B, 2.5 * T, 2.5 * T), null, 'walled in: as in the open');
});

test('caves and rooms have walls that stop light; water, lava and rocks do not', () => {
  assert.ok(WALLS.cave.block.includes('X') && WALLS.house.block.includes('I'));
  for (const t of ['~', 'ȶ', 'R', 'f']) assert.ok(!WALLS.cave.block.includes(t), t);
  assert.equal(WALLS.undefined, undefined, 'outdoors: nothing stops the light');
});

test('your light is worked out again when you cross into another tile, not as you walk within one', () => {
  freshFarm();
  G.S.day = 2; enterMine(1);
  const g = MAPS.mine.grid, ty = g.findIndex((row) => row.includes('.') || row.includes('f')), tx = Math.max(g[ty].indexOf('.'), g[ty].indexOf('f'));
  const view = { x: -1e4, y: -1e4, w: 2e4, h: 2e4 };
  const mine = (x, y) => lightsNow({ mapId: 'mine', map: MAPS.mine, view, viewer: { x, y: y + 6 }, t: 0, minute: 600 }).find((L) => L.walls && !L.fixed);
  const a = mine(tx * T + 3, ty * T + 3), b = mine(tx * T + 12, ty * T + 12), c = mine((tx + 1) * T + 3, ty * T + 3);
  assert.ok(a?.field, 'it spreads past the walls');
  assert.equal(a.field, b.field, 'the same tile: the same field, kept');
  assert.notEqual(a.field, c.field, 'another tile: worked out again');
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

// 235: the quarry's border is drawn as its rock wall, so no boulder shadows lie along it.
test('the quarry border casts no boulder shadows, a boulder elsewhere still does', () => {
  const at = MAPS.quarry.grid;
  assert.ok(at[0].every((t) => t === 'R') && MAPS.quarry.walled);
  assert.equal(tileCastersOf(MAPS.quarry).R, undefined);
  assert.ok(tileCastersOf(MAPS.mountain).R);
});

test('425: a room\'s light falls on the walls you see, never on the night behind an outer wall', async () => {
  const { shownAt } = await import('../src/render/roomShell.js'), { INTERIORS } = await import('../src/data/interiors.js'), { LIGHTS } = await import('../src/data/atmosphere.js');
  const { block, rim } = WALLS.house, walls = new Set(block), map = MAPS.home_esme, H = map.grid.length, W = map.grid[0].length;
  const room = INTERIORS.esme.plan.flatMap((row, y) => [...row].flatMap((c, x) => (c === 'o' ? [[x, y]] : [])));
  assert.equal(room.length, 1);
  const go = (more) => spread(map.grid, walls, (room[0][0] + 0.5) * T, (room[0][1] + 0.5) * T, LIGHTS.stove.r * T, { T, cells: 2, bend: 2, rim: { ...rim, ...more } });
  const within = (f, x, y) => x >= f.x && y >= f.y && x < f.x + f.cols * f.cell && y < f.y + f.rows * f.cell;
  const leaks = (f) => { let n = 0; for (let y = 4; y < H * T; y += 8) for (let x = 4; x < W * T; x += 8) if (walls.has(map.grid[y >> 4][x >> 4]) && !shownAt(map, x, y) && within(f, x, y) && at(f, x, y) > 0) n++; return n; };
  assert.ok(leaks(go({})) > 0, 'without it the night glows');
  const f = go({ takes: (x, y) => shownAt(map, x, y) });
  assert.equal(leaks(f), 0);
  assert.ok(f.off.length && f.off.every(([i, j, n]) => Array.from({ length: n }, (_, k) => f.v[j * f.cols + i + k]).every((v) => v === 0)), 'and the painter is told which cells to keep dark');
  assert.ok(at(f, room[0][0] * T - 4, (room[0][1] + 0.5) * T) > 0, 'the timber beside the stove still takes its light');
});
