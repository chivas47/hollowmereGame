// 227: the open country's ponds have round banks: what shows as water stays near enough to the tiles you fish and walk by.
import test from 'node:test';
import assert from 'node:assert/strict';
import { freshFarm } from './setup.mjs';
import { buildFarm } from '../src/systems/layouts.js';
import { seaShape } from '../src/render/sea.js';
import { MAPS } from '../src/data/maps.js';
import { ICE_HOLE } from '../src/data/fish.js';
import { WATERFALLS } from '../src/data/falls.js';
import { pondsIn, shapesOf, isPond, openWater, pondRipple, flowOf, rocksOf } from '../src/render/ponds.js';
import { waterSheet } from '../src/render/caveSheets.js';
import { BRIAR_ART, tussockKind, TUSSOCK_KINDS } from '../src/render/briarwild.js';
import { TUSSOCK } from '../src/data/briarwild.js';
import { TILE } from '../src/data/tiles.js';
import { PIECES_SHEET } from '../src/data/sprites.js';

const T = 16, WITH = Object.keys(MAPS).filter((id) => MAPS[id].ponds);
const depthAt = (s, px, py) => (px < s.x || py < s.y || px >= s.x + s.w || py >= s.y + s.h ? 0 : s.depth[(py - s.y) * s.w + px - s.x]);

test('the Wilds, the village, the island, the grove, Cragmoor, the mere, the town, the Fen, Mournfield and the Dunes have ponds, Brackenwood a river; the island\'s sea is not one', () => {
  assert.deepEqual(WITH.sort(), ['briarwild', 'desert', 'forest', 'grove', 'island', 'mere', 'mountain', 'mournfield', 'town', 'village', 'wilds']);
  assert.equal(shapesOf('grove').length, 2);
  const g = MAPS.island.grid, low = g.length - 1;
  assert.ok(isPond('island', 20, 4)); assert.ok(!isPond('island', 0, low));
  assert.equal(pondsIn(['ggg', 'gOg', 'ggg']).length, 1); assert.equal(pondsIn(['ggg', 'gOO', 'ggg']).length, 0);
});

test('every pond tile is water at its middle and every tile round it is dry at its middle', () => {
  for (const id of WITH) for (const s of shapesOf(id)) {
    const on = new Set(s.tiles.map(String)), last = MAPS[id].grid[0].length - 1;
    for (const [x, y] of s.tiles) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const d = depthAt(s, (x + a) * T + 8, (y + b) * T + 8), wet = on.has(`${Math.max(0, Math.min(last, x + a))},${y + b}`);   // 335: a river runs on past the map's edge
      assert.equal(d > 0, wet, `${id} ${x + a},${y + b}`);
    }
  }
});

test('its corners are round, and a waterfall comes in at its full width', () => {
  for (const id of WITH) for (const s of shapesOf(id)) {
    const on = new Set(s.tiles.map(String));
    for (const [x, y] of s.tiles) if (x && !on.has(`${x - 1},${y}`) && !on.has(`${x},${y + 1}`)) assert.equal(depthAt(s, x * T + 1, y * T + 14), 0, `${id} ${x},${y}`);
    for (const f of WATERFALLS[id] || []) for (let px = f.x * T; px < (f.x + f.w) * T; px++) if (on.has(`${f.x},${f.y + f.h - 1}`)) assert.ok(depthAt(s, px, (f.y + f.h) * T - 2) > 0, `${id} ${px}`);
  }
});

test('ripples keep to the water, and the ice hole lies in it', () => {
  for (const id of WITH) for (const [x, y, n] of openWater(id)) for (const px of [x, x + n - 1]) assert.ok(shapesOf(id).some((s) => depthAt(s, px, y) > 1), `${id} ${px},${y}`);
  const s = shapesOf('wilds')[0];
  assert.ok(depthAt(s, ICE_HOLE.x * T + 6, ICE_HOLE.y * T + 8) > 1);
  assert.ok(openWater('desert').length && openWater('gloamwood').length);
});

test('228: the mere runs under its dock and the park\'s pond under its bridges, and nothing ripples over the planks', () => {
  for (const [id, plank] of [['mere', 'Ɓ'], ['town', 'ƿ']]) {
    const grid = MAPS[id].grid, on = [];
    grid.forEach((r, y) => [...r].forEach((t, x) => t === plank && on.push(`${x},${y}`)));
    assert.ok(on.length > 3 && on.every((k) => isPond(id, ...k.split(',').map(Number))), id);
    for (const [x, y, n] of openWater(id)) for (const px of [x, x + n - 1]) assert.ok(!on.includes(`${Math.floor(px / T)},${Math.floor(y / T)}`), `${id} ${px},${y}`);
    assert.equal(shapesOf(id).length, 1, id);
  }
});

test('335: Brackenwood\'s river runs from edge to edge, bends, and stays off the ground you walk on', () => {
  const [s, ...more] = shapesOf('forest'), W = MAPS.forest.grid[0].length * T, top = 8 * T, foot = 10 * T, wide = [], north = [];
  assert.equal(more.length, 0);
  for (let x = 0; x < W; x++) {
    const wet = []; for (let y = s.y; y < s.y + s.h; y++) if (depthAt(s, x, y) > 0) wet.push(y);
    assert.equal(wet.length, wet.at(-1) - wet[0] + 1, `one stream at ${x}`);
    assert.ok(wet[0] >= top - 2 && wet.at(-1) <= foot + 1, `within 2 px of its tiles at ${x}`);
    wide.push(wet.length); north.push(wet[0]);
  }
  for (const [x, y] of s.tiles) for (let b = -4; b <= 2; b++) for (let a = -1; a <= 1; a++) assert.ok(depthAt(s, x * T + 8 + a, y * T + 8 + b) > 0, `a line cast at ${x},${y} lands in the water, clear of the far bank's face`);
  assert.ok(Math.min(...wide) >= 18, 'never pinched');
  assert.ok(new Set(north).size >= 5, 'its bank is not straight');
  assert.ok(flowOf('forest') && !flowOf('mere'));
});

test('335: the rocks in the river stand clear of its banks and its bridge, and nothing ripples over them', () => {
  const [s] = shapesOf('forest'), rocks = rocksOf('forest'), bridge = 10 * T + 8;
  assert.ok(rocks.length >= 2);
  for (const [x, y, a] of rocks) {
    assert.ok(depthAt(s, x, y) >= a + 3 && Math.abs(x - bridge) > 24, `${x},${y}`);
    for (const [i, j] of s.tiles) assert.ok(Math.hypot(i * T + 8 - x, j * T + 8 - y) > a + 2, `a line cast at ${i},${j} lands in the water`);
    for (const [i, j, n] of openWater('forest')) assert.ok(j !== y || x < i || x >= i + n, `${x},${y}`);
  }
  assert.deepEqual(rocksOf('wilds'), []);
});

test('314: the Fen is one black water, whether its tussocks stand or have sunk, and its firm ground is dry', () => {
  const grid = MAPS.briarwild.grid, up = grid.map((r) => [...r]), sunk = up.map((r) => r.map((t) => (t === TUSSOCK ? TILE.water : t)));
  const tiles = (g) => pondsIn(g).map((p) => p.map(String).sort());
  assert.ok(up.flat().filter((t) => t === TUSSOCK).length > 40);
  assert.deepEqual(tiles(sunk), tiles(up)); assert.equal(tiles(up).length, 1);
  assert.ok(!isPond('briarwild', 36, 50) && !isPond('briarwild', 44, 42));
  for (const [x, y, n] of openWater('briarwild')) for (const px of [x, x + n - 1]) assert.notEqual(up[Math.floor(y / T)][Math.floor(px / T)], TUSSOCK);
  assert.ok(pondRipple('briarwild') && pondRipple('mournfield') && !pondRipple('wilds'));
});

// What art draws into one tile, as a T x T grid of colours; anything drawn outside it fails.
function drawn(art, x, y) {
  const px = Array(T * T).fill(null), g = { fillStyle: '', fillRect(a, b, w, h) { for (let j = b; j < b + h; j++) for (let i = a; i < a + w; i++) { const X = i - x * T, Y = j - y * T; assert.ok(X >= 0 && Y >= 0 && X < T && Y < T, 'outside its tile'); px[Y * T + X] = this.fillStyle; } } };
  art(g); return px;
}

test('314: every kind of tussock fills the middle of the tile you step on, and has its frames', () => {
  const kinds = new Set();
  for (let x = 0; x < 40; x++) { kinds.add(tussockKind(x, 5)); for (const snow of [false, true]) { const px = drawn((g) => BRIAR_ART[TUSSOCK](g, x, 5, { snow }), x, 5); for (const [i, j] of [[8, 8], [6, 9], [10, 9]]) assert.ok(px[j * T + i], `${tussockKind(x, 5)} ${i},${j}`); } }
  assert.equal(kinds.size, TUSSOCK_KINDS);
  for (const k of kinds) for (const s of ['', 's']) assert.ok(PIECES_SHEET.names.includes(`tussock${k}${s}`));
});

test('314: a cave\'s water is wet at the middle of each tile, round at a corner, whole well out in it, and lighter where you can wade', () => {
  const at = (rows, x, y) => rows[y]?.[x] ?? '#', cols = { floor: ['#101010', '#111111', '#121212'], wall: ['#202020', '#212121', '#222222'] }, own = new Set([...cols.floor, ...cols.wall]);
  const paint = (rows, x, y) => drawn((g) => waterSheet(g, x, y, (a, b) => at(rows, a, b) !== '.', (a, b) => at(rows, a, b) === 'w', (a, b) => at(rows, a, b) === '#', cols), x, y);
  const pool = ['.....', '.www.', '.www.', '.www.', '.....'], out = ['wwwww', 'wwwww', 'wwwww', 'wwwww', 'wwwww'], shallow = out.map((r) => r.replaceAll('w', 'f'));
  for (let y = 1; y < 4; y++) for (let x = 1; x < 4; x++) { const c = paint(pool, x, y)[10 * T + 8]; assert.ok(c && !own.has(c), `${x},${y}`); }
  assert.equal(paint(pool, 1, 1)[0], null); assert.equal(paint(pool, 3, 3)[T * T - 1], null);
  const light = (px) => px.reduce((a, c) => a + parseInt(c.slice(3, 5), 16), 0);
  assert.ok(paint(out, 2, 2).every((c) => c && !own.has(c)));
  assert.ok(light(paint(shallow, 2, 2)) > light(paint(out, 2, 2)) * 1.5);
});

// 336: the farm's water, in every layout that has some, small and big.
const FARMS = ['river', 'corners', 'wide', 'beach'].flatMap((id) => [[id, true], [id, false]]);
const lay = (layout, bigFarm) => { freshFarm({ layout, bigFarm }); buildFarm(layout); return MAPS.farm.grid; };
const farmDepth = (x, y) => { if (!MAPS.farm.sea) return Math.max(0, ...shapesOf('farm').map((s) => depthAt(s, x, y))); const s = seaShape('farm'); return s.land[y * s.w + x]; };

test('336: a line cast at any water of any farm lands in it, and the middle of all other ground is dry but the ford', () => {
  for (const [id, big] of FARMS) lay(id, big).forEach((row, y) => [...row].forEach((t, x) => {
    if (!x || !y || x === row.length - 1 || y === MAPS.farm.grid.length - 1) return;   // the hedge, which it runs on under
    const ford = MAPS.farm.streams?.fords?.some(([a, b]) => a === x && b === y), at = `${id} ${big ? 'big' : 'small'} ${x},${y}`;
    if (ford) assert.equal(t, TILE.path, at);
    else assert.equal(farmDepth(x * T + 8, y * T + 8) > 0, t === TILE.water, at);
  }));
});

test("336: the River farm's water runs all the way to its mouth, through the ford, and only there", () => {
  for (const big of [true, false]) {
    const g = lay('river', big), { mouths, fords = [] } = MAPS.farm.streams, wet = (x, y) => g[y]?.[x] === TILE.water || fords.some(([a, b]) => a === x && b === y);
    const runs = shapesOf('farm').filter((s) => s.flow), out = new Set(mouths.map(String));
    assert.equal(runs.length, 1, 'one stream, the brook with it');
    for (const [x0, y0] of runs[0].tiles) {
      let [x, y] = [x0, y0], n = 0;
      while (!out.has(`${x},${y}`)) { const [a, b] = flowOf('farm', x, y); x += a; y += b; assert.ok(wet(x, y) && ++n < 200, `from ${x0},${y0}: ${x},${y}`); }
    }
    assert.equal(flowOf('farm', 6, 7), null, 'its pond is still');
  }
});

test('336: each layout has its own water, and one without any has none', () => {
  lay('river', true); const river = shapesOf('farm').length;
  lay('beach', true); assert.equal(shapesOf('farm').length, 0); assert.ok(MAPS.farm.sea);
  lay('open', true); assert.ok(!MAPS.farm.sea && !MAPS.farm.ponds && !isPond('farm', 11, 10));
  lay('corners', true); assert.ok(isPond('farm', 50, 36) && !MAPS.farm.streams);
  lay('river', true); assert.equal(shapesOf('farm').length, river); assert.ok(isPond('farm', 11, 10));
});
