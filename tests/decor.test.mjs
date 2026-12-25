// 229: decor indoors shows what its note says (art/rooms/). Every piece with a note uses a picture, things, a quilt or
// something hung, or says its kind's own art is enough; and every one of those really changes what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERIORS, PIECES, doorOf, inView, interiorGrid, piecesOf, topRows } from '../src/data/interiors.js';
import { VENUES } from '../src/data/venues.js';
import { ROOM_ART } from '../src/data/roomArt.js';
import { SHELVED, SHELVES, SURFACE, layersOf } from '../src/render/interiors.js';
import { DRESS, sillOf } from '../src/render/outlook.js';
import { FESTIVALS, dressedFor } from '../src/data/festivals.js';
import { SEASONS } from '../src/data/seasons.js';
import { MAPS } from '../src/data/maps.js';
import { G } from '../src/core/game.js';
import { outlookOf } from '../src/systems/indoors.js';
import { emit } from '../src/core/events.js';
import '../src/systems/venues.js';   // gives each building its way out, once a game is loaded

const placed = [...Object.keys(INTERIORS), ...Object.keys(VENUES)].flatMap((id) => piecesOf(id).map((p) => ({ id, ...p })));
const has = (name) => Object.hasOwn(ROOM_ART, name), called = (kind) => Object.keys(ROOM_ART).filter((n) => n.startsWith(`${kind}.`));
const PICTURED = ['painting', 'chart', 'plaque', 'board', 'sign'];

test('every painting, map, trophy, board and sign has a picture of its own', () => {
  for (const p of placed) if (PICTURED.includes(p.k)) assert.ok(p.pic, `${p.id}: ${p.k} at ${p.x},${p.y}`);
});

test('everything a floor plan names has been painted, and no picture of one is left over', () => {
  for (const p of placed) if (p.k !== 'attendant') for (const l of layersOf(p)) assert.ok(l.furn || has(l.art), `${p.id}: ${p.k} at ${p.x},${p.y} needs art/rooms/<folder>/${l.art}.${l.w}x${l.h}.png`);
  const used = new Set(placed.map((p) => `${p.k}.${p.pic}`));
  for (const kind of PICTURED) assert.deepEqual(called(kind).filter((n) => !used.has(n)), []);
});

test("the Wardens' Lodge shows its trophies whole: a slime, a bat, a crab and a ram, two tiles wide", () => {
  const trophies = placed.filter((p) => p.id === 'lodge' && p.k === 'plaque');
  assert.deepEqual(trophies.map((p) => p.pic).sort(), ['bat', 'crab', 'ram', 'slime']);
  for (const p of trophies) { assert.equal(p.w, 2, p.pic); assert.ok(p.note, p.pic); }
});

test('every note on a wall can be read from somewhere you can stand', () => {
  for (const id of [...Object.keys(INTERIORS), ...Object.keys(VENUES)]) {
    const g = interiorGrid(id), [ex, ey] = doorOf(id).entry, reach = new Set([`${ex},${ey}`]), q = [[ex, ey]], read = new Set();
    while (q.length) {
      const [x, y] = q.shift();
      for (const p of inView(id, x, y - 1)) read.add(p);
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + i},${y + j}`; if (!reach.has(k) && g[y + j]?.[x + i] === 'h') { reach.add(k); q.push([x + i, y + j]); } }
    }
    for (const p of piecesOf(id)) if (p.wall && (p.note || p.by)) assert.ok(read.has(p), `${id}: ${p.pic || p.k} at ${p.x},${p.y} can be read`);
  }
});

test('every piece with a note shows it: a picture, things, a quilt, something hung, or its own art by choice', () => {
  for (const p of placed) if (p.note) assert.ok(p.pic || p.top || p.quilt || p.hang || p.books || p.plain, `${p.id}: ${p.k} at ${p.x},${p.y} says "${p.note}". Give it pic, top, quilt or hang, or plain: true if its own art already shows that (docs/WORLD_BUILDING.md)`);
});

test('things sit on their piece: no more rows than it has room for, and none crammed', () => {
  for (const p of placed) {
    const rows = topRows(p); if (!rows.length) continue;
    const at = `${p.id}: ${p.k} "${p.note || ''}"`, room = SHELVED.has(p.k) ? SHELVES : 1 + Math.floor((p.h * 16 - 6 - SURFACE[p.k](p.h * 16)[0]) / 11);
    assert.ok(rows.length <= Math.max(1, room), `${at} has ${rows.length} rows, room for ${room}`);
    for (const row of rows) assert.ok(row.length <= p.w * 2, `${at}: ${row.length} things on ${p.w} tiles; two to a tile fit`);
  }
});

test('nothing named in a floor plan is quietly ignored: taking it away changes the drawing', () => {
  for (const p of placed) for (const o of ['pic', 'top', 'quilt', 'hang', 'books']) {
    if (!p[o]) continue;
    assert.notDeepEqual(layersOf(p), layersOf({ ...p, [o]: undefined }), `${p.id}: a ${p.k} does not draw its ${o}; add the kind to SURFACE in render/interiors.js, or use another option`);
  }
});

test('every bed and bookcase says whose it is', () => {
  for (const p of placed) {
    if (p.k === 'bed') assert.ok(p.quilt || p.pic, `${p.id}: a bed with the plain cover. Give it a quilt (art/rooms/furniture/quilt.*.png)`);
    if (p.k === 'bookcase') assert.ok(p.books || p.pic || p.top, `${p.id}: a bookcase of nobody's books. Give it books (art/rooms/furniture/books.*.png)`);
  }
});

// ---- 231: rooms that follow the year ----
const under = (outlook, fn) => { G.outlook = outlook; try { return fn(); } finally { G.outlook = null; } };

test('a window sill, a flowerpot and a vase look different in every season', () => {
  const vase = { k: 'nightstand', x: 0, y: 1, w: 1, h: 1, top: ['vase'] }, pot = { k: 'flowers', x: 0, y: 1, w: 1, h: 1 };
  for (const p of [vase, pot]) {
    const seen = SEASONS.map((season) => under({ season }, () => layersOf(p).at(-1)));
    for (const l of seen) assert.ok(l.furn === 'flowers' || has(l.art), `${p.k}: ${l.art}`);   // summer's flowers are the furniture sheet's
    assert.equal(new Set(seen.map((l) => l.art || l.furn)).size, SEASONS.length, p.k);
  }
  for (const season of SEASONS) { assert.equal(sillOf({ x: 3 }, { season }), null); for (const x of [1, 2]) assert.ok(has(sillOf({ x }, { season })), `${season} ${x}`); }
  assert.equal(sillOf({ x: 1 }, { dry: true }), null);
});

test('every festival dresses the windows and the hearth, each its own way', () => {
  assert.deepEqual(Object.keys(DRESS).sort(), FESTIVALS.map((f) => f.key).sort());
  for (const festival of Object.keys(DRESS)) assert.ok(has(sillOf({ x: 3 }, { season: 'Spring', festival })), festival);
  assert.equal(new Set(Object.values(DRESS).map((d) => JSON.stringify(d))).size, FESTIVALS.length);
});

test('rooms are dressed from two days before a festival to the day itself, never for two at once', () => {
  for (const f of FESTIVALS) for (const [d, on] of [[f.day - 3, false], [f.day - 2, true], [f.day, true], [f.day + 1, false]]) {
    if (on) assert.equal(dressedFor({ season: f.season, d })?.key, f.key, `${f.key}, day ${d}`);
    else assert.notEqual(dressedFor({ season: f.season, d })?.key, f.key, `${f.key}, day ${d}`);
  }
});

test('the desert keeps no seasons or festivals, your own house no garlands, and only a room has an outlook', () => {
  emit('world:changed');
  const eve = { day: 3 * 28 + 24, weather: 'snow' };   // two days into dressing for Longnight
  assert.deepEqual(outlookOf('home_nell', eve), { season: 'Winter', dry: false, snowing: true, festival: 'longnight', own: false });
  assert.deepEqual(outlookOf('house', eve), { season: 'Winter', dry: false, snowing: true, festival: null, own: true });
  assert.deepEqual([outlookOf('inside_oasis', eve).dry, outlookOf('inside_oasis', eve).snowing, outlookOf('inside_oasis', eve).festival], [true, false, null]);
  assert.equal(outlookOf('village', eve), null);
  for (const id of Object.keys(MAPS)) if (/^(home|inside)_/.test(id)) assert.ok(outlookOf(id, eve), id);
});
