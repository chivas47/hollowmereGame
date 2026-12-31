// 229: decor indoors shows what its note says (render/decor/). Every piece with a note uses a picture, things, a quilt or
// something hung, or says its kind's own art is enough; and every one of those really changes what is drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERIORS, PIECES, doorOf, inView, interiorGrid, piecesOf, topRows } from '../src/data/interiors.js';
import { VENUES } from '../src/data/venues.js';
import { BOOKS, HANGS, PICS, QUILTS, SURFACE, THINGS, UP, picture } from '../src/render/decor/index.js';
import { drawPiece } from '../src/render/interiors.js';
import { DRESS, POSY, POTS, SILLS } from '../src/render/decor/seasons.js';
import { FESTIVALS, dressedFor } from '../src/data/festivals.js';
import { SEASONS } from '../src/data/seasons.js';
import { LIGHTS } from '../src/data/atmosphere.js';
import { LIGHTS_SHEET } from '../src/data/sprites.js';
import { MAPS } from '../src/data/maps.js';
import { G } from '../src/core/game.js';
import { outlookOf } from '../src/systems/indoors.js';
import { emit } from '../src/core/events.js';
import '../src/systems/venues.js';   // gives each building its way out, once a game is loaded

const placed = [...Object.keys(INTERIORS), ...Object.keys(VENUES)].flatMap((id) => piecesOf(id).map((p) => ({ id, ...p })));
const drawn = (p) => picture(p.pic, p.w * 16, p.h * 16, (p.c || PIECES[p.k].c)[1]);
const PICTURED = ['painting', 'chart', 'plaque', 'board', 'sign'];

test('every painting, map, trophy, board and sign has a picture of its own', () => {
  for (const p of placed) if (PICTURED.includes(p.k)) assert.equal(PICS[p.pic], p.k, `${p.id}: ${p.k} at ${p.x},${p.y} (${p.pic})`);
});

test('every pic named in a floor plan exists, and none is left over', () => {
  const used = new Set(placed.filter((p) => p.pic).map((p) => p.pic));
  for (const p of placed) if (p.pic) assert.ok(PICS[p.pic], `${p.id}: no picture ${p.pic}`);
  assert.deepEqual(Object.keys(PICS).filter((k) => !used.has(k)), []);
  for (const p of placed) if (p.pic) assert.equal(PICS[p.pic] === 'floor', !p.wall, `${p.pic} is on the ${p.wall ? 'wall' : 'floor'}`);
});

test('pictures fill their piece, in real colours, and no two are alike', () => {
  const seen = new Map();
  for (const p of placed) {
    if (!p.pic) continue;
    const b = drawn(p), px = b.px.filter(Boolean);
    assert.equal(b.w, p.w * 16); assert.equal(b.h, p.h * 16 + (p.wall ? 0 : UP));
    assert.ok(px.every((c) => /^#[0-9a-f]{6}$/i.test(c)), `${p.pic} has a colour that is not one`);
    assert.ok(new Set(px).size >= 5 && px.length > b.w * b.h * 0.2, `${p.pic} is nearly blank`);
    const key = b.px.join();
    assert.ok(!seen.has(key) || seen.get(key) === p.pic, `${p.pic} looks the same as ${seen.get(key)}`);
    seen.set(key, p.pic);
  }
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

// What drawPiece paints, as a list of strokes: a stand-in for the canvas, with the clock stopped so nothing flickers.
function strokes(p) {
  const out = [], g = { fillStyle: '', globalAlpha: 1, save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, fillRect(...a) { out.push([this.fillStyle, ...a].join()); }, drawImage(cv, ...a) { out.push([cv.name || 'img', ...a].join()); } };
  const was = [globalThis.document, performance.now];
  globalThis.document = { createElement: () => ({ name: p.pic, getContext: () => ({ fillRect() {} }) }) }; performance.now = () => 0;
  try { drawPiece(g, p); } finally { [globalThis.document, performance.now] = was; }
  return out;
}

test('every piece with a note shows it: a picture, things, a quilt, something hung, or its own art by choice', () => {
  for (const p of placed) if (p.note) assert.ok(p.pic || p.top || p.quilt || p.hang || p.books || p.plain, `${p.id}: ${p.k} at ${p.x},${p.y} says "${p.note}". Give it pic, top, quilt or hang, or plain: true if its own art already shows that (docs/WORLD_BUILDING.md)`);
});

test('every thing, quilt and hanging named in a floor plan has been drawn', () => {
  for (const p of placed) {
    for (const t of topRows(p).flat()) assert.ok(THINGS[t], `${p.id}: ${p.k} holds "${t}", which render/decor/things.js does not have`);
    if (p.quilt) assert.ok(QUILTS[p.quilt], `${p.id}: no quilt ${p.quilt}`);
    if (p.books) assert.ok(BOOKS[p.books], `${p.id}: no books ${p.books}`);
    if (p.hang) assert.ok(HANGS[p.hang], `${p.id}: no hanging ${p.hang}`);
  }
});

test('things sit on their piece: no more rows than it has room for, and none crammed', () => {
  for (const p of placed) {
    const rows = topRows(p); if (!rows.length) continue;
    const at = `${p.id}: ${p.k} "${p.note || ''}"`, room = PIECES[p.k].shape === 'shelf' ? 3 : 1 + Math.floor((p.h * 16 - 6 - SURFACE[p.k](p.w * 16, p.h * 16)[0]) / 11);
    assert.ok(rows.length <= Math.max(1, room), `${at} has ${rows.length} rows, room for ${room}`);
    for (const row of rows) assert.ok(row.length <= p.w * 2, `${at}: ${row.length} things on ${p.w} tiles; two to a tile fit`);
  }
});

test('nothing named in a floor plan is quietly ignored: taking it away changes the drawing', () => {
  for (const q of placed) for (const p of [{ ...q }]) for (const o of ['pic', 'top', 'quilt', 'hang', 'books']) {
    if (!p[o]) continue;
    if (o === 'top') p.top = topRows(p).map((row) => row.map((k) => (LIGHTS_SHEET.things[k] ? 'jar' : k)));   // 424: a candle is a picture, which no sheet has loaded for here
    assert.notDeepEqual(strokes(p), strokes({ ...p, [o]: undefined }), `${p.id}: a ${p.k} does not draw its ${o}; add the kind to SURFACE in render/decor/index.js, or use another option`);
  }
});

test('every bed and bookcase says whose it is', () => {
  for (const p of placed) {
    if (p.k === 'bed') assert.ok(p.quilt || p.pic, `${p.id}: a bed with the plain cover. Give it a quilt (render/decor/quilts.js)`);
    if (p.k === 'bookcase') assert.ok(p.books || p.pic || p.top, `${p.id}: a bookcase of nobody's books. Give it books (render/decor/books.js)`);
  }
});

test('no two things, quilts or hangings are the same drawing', () => {
  for (const [what, table, args] of [['thing', THINGS, [20, 20]], ['quilt', QUILTS, [0, 0, 14, 14, '#b5452f']], ['hanging', HANGS, [0, 0, 16, 12]], ['books', BOOKS, [0, 6, 12, 0]]]) {
    const seen = new Map();
    for (const [name, draw] of Object.entries(table)) {
      if (table === THINGS && LIGHTS_SHEET.things[name]) continue;   // 424: tests/lights.test.mjs
      const out = [], g = { set fillStyle(c) { this.c = c; }, fillRect(...a) { out.push([this.c, ...a].join()); } };
      draw(g, ...args);
      assert.ok(out.length > 1, `${what} ${name} is empty`);
      assert.ok(!seen.has(out.join(';')), `${what} ${name} is the same as ${seen.get(out.join(';'))}`);
      seen.set(out.join(';'), name);
    }
  }
});

// ---- 231: rooms that follow the year ----
const under = (outlook, p) => { G.outlook = outlook; try { return strokes(p).join(';'); } finally { G.outlook = null; } };
const SHOWS = [{ k: 'window', x: 4, y: 0, w: 1, h: 2, wall: true }, { k: 'flowers', x: 0, y: 1, w: 1, h: 1 }, { k: 'nightstand', x: 0, y: 1, w: 1, h: 1, top: ['vase'] }];

test('a window, a flowerpot and a vase look different in every season', () => {
  assert.deepEqual([Object.keys(SILLS), Object.keys(POSY)], [SEASONS, SEASONS]);
  assert.deepEqual(Object.keys(POTS), SEASONS.filter((s) => s !== 'Summer'));   // summer's are the furniture sheet's
  for (const p of SHOWS) {
    const seen = SEASONS.filter((s) => p.k !== 'flowers' || s !== 'Summer').map((season) => under({ season }, p));
    assert.equal(new Set(seen).size, seen.length, p.k);
  }
});

test('every festival dresses the windows and the hearth, each its own way', () => {
  assert.deepEqual(Object.keys(DRESS).sort(), FESTIVALS.map((f) => f.key).sort());
  for (const p of [SHOWS[0], { k: 'hearth', x: 0, y: 0, w: 2, h: 1 }]) {
    const seen = [null, ...Object.keys(DRESS)].map((festival) => under({ season: 'Spring', festival }, p));
    assert.equal(new Set(seen).size, seen.length, p.k);
  }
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

test('421: a place that stays open after dark has a light of its own, and what hangs is on the wall', () => {
  for (const id of ['tavern', 'theatre', 'lodge', 'oasis', 'casino']) {
    const lit = piecesOf(id).filter((p) => [PIECES[p.k].furn || PIECES[p.k].shape || p.k, ...topRows(p).flat()].some((k) => LIGHTS[k]));
    assert.ok(lit.length, `${id} has no light`);
    for (const p of lit) if (p.k === 'lantern') assert.ok(p.wall, `${id}: a lantern at ${p.x},${p.y} hangs on nothing`);
  }
});
