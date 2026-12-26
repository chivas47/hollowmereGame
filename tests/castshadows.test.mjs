// Roadmap 179: shadows on the ground are the lighting engine's (systems/castshadows.js, data/casters.js). What a player
// would notice breaking: a shadow thrown toward a light, a lamp throwing shadows by day, a shadow through a wall, the
// light round you throwing your own shadow, a neighbour's shadow thrown from the night sky round you, a mined rock
// keeping its shadow, and the art's old dark line still drawn under feet (doubling the engine's).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PERSON3 } from '../src/data/personSheet3.js';   // 183f: the person sheet's pages
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { SHADOW, SHAPES } from '../src/data/lighting.js';
import { CASTERS, TILE_CASTERS, DEBRIS_CASTERS, creatureCaster, tileCastersOf } from '../src/data/casters.js';
import { MONSTERS, ALDERS_SHEET, TREES_SHEET } from '../src/data/sprites.js';
import { MAPS } from '../src/data/maps.js';
import { castsOf, liftAt, darkAt, fieldAt, casterOf, stillCasters } from '../src/systems/castshadows.js';
import { retile } from '../src/core/events.js';
import { collectLights } from '../src/core/registry.js';
import '../src/systems/skylight.js';
import '../src/systems/indoors.js';
import { freshFarm } from './setup.mjs';
import { G } from '../src/core/game.js';

const lamp = (x, y, more) => ({ x, y, r: 80, cut: 1, shape: SHAPES.linear, now: 1, size: 1, ...more });
const NIGHT = [{ alpha: 0.6 }];
const person = (x, y) => ({ x, y, w: 9, h: 26 });

test('a light throws a shadow away from itself, longer the farther it is, none by day', () => {
  const [k] = castsOf(person(100, 100), [lamp(70, 100)], NIGHT);
  assert.ok(k.ux > 0.99 && Math.abs(k.uy) < 1e-9, 'away from the light, to the east');
  const near = castsOf(person(100, 100), [lamp(90, 100)], NIGHT)[0], far = castsOf(person(100, 100), [lamp(40, 100)], NIGHT)[0];
  assert.ok(far.len > near.len, 'farther light, longer shadow');
  assert.ok(near.a > far.a, 'nearer light, darker shadow');
  assert.ok(near.len >= 26 * SHADOW.short - 1e-9 && far.len <= 26 * SHADOW.long + 1e-9, 'held between short and long');
  assert.deepEqual(castsOf(person(100, 100), [lamp(70, 100)], [{ alpha: 0 }]), [], 'no dark, no lamp shadow');
  assert.deepEqual(castsOf(person(100, 100), [lamp(70, 100)], []), [], 'nothing darkens the map: none');
});

test('the shadow leaves the ground as dark as if the light were not there', () => {
  const [k] = castsOf(person(100, 100), [lamp(99, 90, { r: 1e6 })], [{ alpha: 0.6 }]);
  // lift about 1: dark * lift / (1 - dark + dark * lift) = 0.6
  assert.ok(Math.abs(k.a - SHADOW.cast * 0.6) < 0.01, k.a);
});

test('no shadow from the light at your own feet, from a light that says so, or past its reach', () => {
  assert.deepEqual(castsOf(person(100, 100), [lamp(100, 98)], NIGHT), [], 'the light round you');
  assert.deepEqual(castsOf(person(100, 100), [lamp(70, 100, { casts: false })], NIGHT), [], 'casts: false');
  assert.deepEqual(castsOf(person(100, 100), [lamp(0, 100)], NIGHT), [], 'out of reach');
});

test('a caster takes its strongest lights only', () => {
  const lights = [lamp(70, 100), lamp(130, 100), lamp(100, 70), lamp(100, 130, { cut: 0.3 })];
  const got = castsOf(person(100, 100), lights, NIGHT);
  assert.equal(got.length, SHADOW.most);
  assert.ok(got[0].a >= got[1].a);
});

test('walls hold the light back, so it throws no shadow round a corner', () => {
  const field = { x: 0, y: 0, cell: 8, cols: 4, rows: 4, v: new Float32Array(16).fill(1) };
  field.v[2 * 4 + 2] = 0;   // the cell at (16..24, 16..24) is behind a wall
  assert.equal(fieldAt(field, 20, 20), 0);
  assert.equal(fieldAt(field, 4, 4), 1);
  assert.equal(fieldAt(field, 99, 99), 0, 'past the field: unlit');
  assert.equal(liftAt(lamp(0, 0, { field }), 20, 20), 0);
  assert.deepEqual(castsOf(person(20, 20), [lamp(4, 4, { field })], NIGHT), []);
});

test('a dark that covers part of a map darkens only there', () => {
  const darks = [{ alpha: 0.3 }, { alpha: 0.9, px: [0, 0, 32, 32] }];
  assert.equal(darkAt(darks, 10, 10), 0.9);
  assert.equal(darkAt(darks, 100, 10), 0.3);
});

test('neither the night sky round you nor the glimmer at your feet indoors throws shadows', () => {
  freshFarm(); G.S.time = 23 * 60;
  const night = collectLights({ mapId: 'farm', map: MAPS.farm, view: { x: 0, y: 0, w: 384, h: 256 }, viewer: { x: 100, y: 100 }, minute: 23 * 60 });
  assert.ok(night.length > 0 && night.every((L) => L.casts === false), 'the sky lift is no lamp');
  const home = Object.keys(MAPS).find((id) => MAPS[id].base === 'house');
  const inside = collectLights({ mapId: home, map: MAPS[home], view: { x: 0, y: 0, w: 384, h: 256 }, viewer: { x: 50, y: 50 }, minute: 23 * 60 });
  const feet = inside.filter((L) => L.x === 50 && L.y === 44);
  assert.ok(feet.length === 1 && feet[0].casts === false, 'your own feet light');
});

test('what stands has a caster: people, animals, creatures, debris, trees and rocks', () => {
  for (const [kind, k] of Object.entries(CASTERS)) assert.ok(k.w > 0 && k.h > 0, kind);
  const c = casterOf('person', 10, 20);
  assert.deepEqual([c.x, c.y, c.w, c.h], [10, 20, CASTERS.person.w, CASTERS.person.h]);
  for (const [kind, m] of Object.entries(MONSTERS.kinds)) {
    assert.ok(Array.isArray(m.shadow) && m.shadow.length === 3, `${kind} has a footprint`);
    const k = creatureCaster(m.shadow);
    assert.ok(k.w > 0 && k.h > 0 && k.a > 0, kind);
  }
  for (const [kind, k] of Object.entries(DEBRIS_CASTERS)) for (const one of [].concat(k)) assert.ok(one.w > 0 && one.h > 0, kind);
  assert.equal(tileCastersOf({ base: 'house' }), null, 'rooms: furniture keeps its own shading');
  assert.ok(tileCastersOf({}).T && tileCastersOf({ base: 'cave' }).r, 'trees outdoors, rocks in caves');
  assert.ok(TILE_CASTERS.cave.T, 'a tree in a cave stands too');
});

test('a mined rock loses its shadow', () => {
  const id = 'castTest';
  MAPS[id] = { base: 'cave', grid: ['.....', '..r..', '.....'] };
  try {
    assert.equal(stillCasters(id).length, 1);
    MAPS[id].grid = ['.....', '.....', '.....'];
    retile(id, [[2, 1]]);
    assert.equal(stillCasters(id).length, 0);
    MAPS[id] = { base: 'cave', grid: ['.....', '.....', '.....'], pieces: [{ kind: 'stump', x: 1, y: 0, w: 2, h: 2 }] };
    const [p] = stillCasters(id);
    assert.ok(p && p.still && p.y === 2 * 16 - 3, 'a set-piece stands on its bottom row');
  } finally { delete MAPS[id]; }
});

// ---- The art draws no shadow on the ground ----

// The dark line under feet, as the art drew it: a semi-transparent black rectangle on the feet row.
const FOOT = /r\(\w, [^;]*?(base - 1|Y \+ 1[3-5]|y \+ 1[3-5]|Y \+ 4[0-9]|Y \+ 29|Y \+ 30)[^;]*?'rgba\(0, ?0, ?0, ?\.?[0-9]*\)'\)/;
const bodyOf = (src, name) => {
  const i = src.search(new RegExp(`(function ${name}\\(|  ${name}: \\(|  ${name}\\(g)`));
  assert.ok(i >= 0, `${name} found`);
  const next = src.slice(i + 1).search(/\n(export )?(function |const )|\n  [a-z]\w*: \(/);
  return src.slice(i, next < 0 ? undefined : i + 1 + next);
};
const CASTER_ART = {
  'src/render/sprites.js': ['childArt', 'drawPerson', 'drawChicken', 'drawCoopAnimal', 'drawBigNew', 'drawAnimal', 'drawMound', 'drawSlime', 'sheetMonster', 'drawFruitTree', 'drawGiant', 'alderArt', 'drawPet', 'drawHorse', 'charger', 'crab', 'crabrock', 'mole', 'wisp', 'shell', 'spitter', 'stump', 'bombArt', 'chestArt', 'silo', 'furnace', 'kiln'],
  'src/render/wildlife.js': ['drawBird', 'drawPenAnimal'],
  'src/render/tiles.js': ['drawRock'],
  'src/render/setPieces.js': ['trunk', 'stump', 'head', 'column', 'icefall', 'sarcophagus', 'forge', 'geode', 'basalt', 'cairn'],
};
test('the art of what casts draws no dark line under its feet', () => {
  for (const [file, names] of Object.entries(CASTER_ART)) {
    const src = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    for (const n of names) assert.doesNotMatch(bodyOf(src, n), FOOT, `${file} ${n}`);
  }
  assert.doesNotMatch(readFileSync(new URL('../src/render/sprites.js', import.meta.url), 'utf8'), /k\.shadow/, 'no creature shadow drawn from its footprint');
});

// A PNG's pixels (8-bit RGBA, no interlace), enough for the sheets in assets/sprites.
function png(path) {
  const b = readFileSync(new URL('../' + path, import.meta.url));
  let p = 8, w = 0, h = 0, type = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), kind = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; assert.equal(d[8], 8, path + ' 8-bit'); }
    if (kind === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = type === 6 ? 4 : type === 2 ? 3 : assert.fail(`${path}: colour type ${type}`);
  const raw = inflateSync(Buffer.concat(idat)), out = Buffer.alloc(w * h * 4), row = w * bpp, prev = Buffer.alloc(row), cur = Buffer.alloc(row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)];
    raw.copy(cur, 0, y * (row + 1) + 1, (y + 1) * (row + 1));
    for (let i = 0; i < row; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      const pr = () => { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); return pa <= pb && pa <= pc ? a : pb <= pc ? up : c; };
      cur[i] = (cur[i] + (f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : f === 4 ? pr() : 0)) & 255;
    }
    for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) out[(y * w + x) * 4 + k] = k < bpp ? cur[x * bpp + k] : 255;
    cur.copy(prev);
  }
  return { w, h, px: out };
}
test('no sheet of something that casts has a shadow painted under it', () => {
  for (const name of [...PERSON3.pages, 'animals', 'pets', 'horse', 'children', 'trees', 'alders', 'giants', 'debris', 'woods', 'thicket', 'monsters', 'penstock', 'birds', 'placed', 'statues']) {
    const { w, h, px } = png(`assets/sprites/${name}.png`);
    let n = 0;
    for (let i = 0; i < w * h; i++) { const o = i * 4; if (px[o] < 20 && px[o + 1] < 20 && px[o + 2] < 20 && px[o + 3] > 0 && px[o + 3] < 255) n++; }
    assert.equal(n, 0, `${name}.png: ${n} see-through black pixels (a painted shadow)`);
  }
});
// 214: bare trees hung above their shadows: the trunk ended up to 6 px higher than the leafy one's.
test('a bare winter tree stands where it stood in leaf', () => {
  const foot = ({ w, px }, x0, y0, fw, fh) => { for (let y = y0 + fh - 1; y >= y0; y--) for (let x = x0; x < x0 + fw; x++) if (px[(y * w + x) * 4 + 3]) return y - y0; return -1; };
  for (const S of [ALDERS_SHEET, TREES_SHEET]) {
    const art = png(`assets/sprites/${S.sheet}.png`), rows = S.rows || [''];
    // the alders have a row per season, the fruit trees a row per tree with the seasons side by side
    const at = (row, season, st) => (S.rows ? foot(art, (season * S.stages + st) * S.w, row * S.h, S.w, S.h) : foot(art, st * S.w, season * S.h, S.w, S.h));
    rows.forEach((name, row) => { for (let st = 1; st < 5; st++) for (const s of [0, 2, 3]) assert.equal(at(row, s, st), at(row, 1, st), `${S.sheet} ${name} stage ${st} season ${s}`); });
  }
});
