// 340: every festival has its own pieces in the village square, up for its day only, in nobody's way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import './setup.mjs';
import { G } from '../src/core/game.js';
import { newState } from '../src/core/state.js';
import { emit, on } from '../src/core/events.js';
import { dateParts } from '../src/core/time.js';
import { runInteractions } from '../src/core/registry.js';
import { MAPS, SOLID, MAZE } from '../src/data/maps.js';
import { TILE } from '../src/data/tiles.js';
import { FESTIVALS, hoursOf } from '../src/data/festivals.js';
import { FESTIVAL_SETS, PIECE_WORDS, SET_TABLE } from '../src/data/festivalSet.js';
import { STATIONS, ROLES, SETUP } from '../src/data/crowd.js';
import { SCENES } from '../src/data/scenes.js';
import { PIECES, pieceOf, setBrush } from '../src/render/festivalSet.js';
import { hung, mazeSet, festivalLights, behindPiece } from '../src/systems/festivalSet.js';
import { startHunt, hunt } from '../src/systems/festivals.js';

const g = MAPS.village.grid, plain = g.map((r) => [...r]);
const dayOf = (f) => { for (let d = 1; d <= 112; d++) { const p = dateParts(d); if (p.season === f.season && p.d === f.day) return d; } };
const go = (day, map = 'village', time = 720) => { G.S = Object.assign(newState(), { day, map, time }); emit('day:start', {}); return G.S; };
const tiles = (f) => FESTIVAL_SETS[f.key].pieces.flatMap(([art, x, y]) => Array.from({ length: pieceOf(art).w }, (_, i) => [x + i, y]));

test('every festival has a set of its own, no two the same, and every picture is used and drawn', () => {
  assert.deepEqual(Object.keys(FESTIVAL_SETS).sort(), FESTIVALS.map((f) => f.key).sort());
  const tables = Object.values(FESTIVAL_SETS).map((s) => s.table);
  assert.equal(new Set(tables).size, tables.length);
  for (const t of tables) assert.equal(pieceOf(t).w, 2, `${t} stands on the table's two tiles`);
  const used = new Set(Object.values(FESTIVAL_SETS).flatMap((s) => [s.table, ...s.pieces.map((p) => p[0])]));
  assert.deepEqual([...used].sort(), [...PIECES].sort());
  for (const k of PIECES) for (const snow of [false, true]) { const b = setBrush(k, snow); assert.equal(b.w, pieceOf(k).w * 16 + 8); assert.ok(b.px.some(Boolean)); }
  for (const s of Object.values(FESTIVAL_SETS)) for (const [art] of s.pieces) assert.ok(PIECE_WORDS[art] && !PIECE_WORDS[art].includes('\u2014'), art);
});

test('the pieces go up for the day and the ground comes back, also when a save is loaded', () => {
  const table = MAPS.village.objects.find((o) => o.art === 'table');
  assert.deepEqual([table.x, table.y], [SET_TABLE.x, SET_TABLE.y]);
  for (const f of FESTIVALS) {
    const day = dayOf(f);
    go(day);
    for (const [x, y] of tiles(f)) assert.equal(g[y][x], TILE.festivalPiece, `${f.key} ${x},${y}`);
    assert.equal(table.look, 'away');
    emit('game:loaded');
    for (const [x, y] of tiles(f)) assert.equal(g[y][x], TILE.festivalPiece);
    go(day + 1 > 112 ? 1 : day + 1);
    assert.deepEqual(g, plain, `${f.key} left something`);
    assert.equal(table.look, undefined);
  }
});

test('no piece stands where a neighbour stands or a scene is played, and the village stays joined up', () => {
  const reach = () => {
    const seen = new Set(['11,12']), q = [[11, 12]];
    for (const [x, y] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = `${X},${Y}`; if (!seen.has(k) && g[Y]?.[X] !== undefined && !SOLID.has(g[Y][X])) { seen.add(k); q.push([X, Y]); } }
    return seen;
  };
  go(2); const before = reach();
  const held = new Set([...STATIONS.map((s) => s.at), ...Object.values(ROLES).flatMap((r) => Object.values(r).flatMap((x) => x.roam || [x.at])), ...Object.values(SETUP.crew).map((c) => c.at),
    ...Object.values(SCENES).flatMap((l) => Object.values(l)).filter((s) => s.map === 'village').flatMap((s) => [s.npc, s.from, s.to])].map(([x, y]) => `${x},${y}`));
  for (const f of FESTIVALS) {
    go(dayOf(f));
    const own = new Set(tiles(f).map(String));
    for (const k of own) assert.ok(!held.has(k), `${f.key} at ${k}`);
    assert.deepEqual([...before].filter((k) => !own.has(k) && !reach().has(k)), [], `${f.key} walls something in`);
  }
});

test('a piece says something when looked at, and no egg is hidden behind one', () => {
  const f = FESTIVALS.find((x) => x.kind === 'hunt');
  const S = go(dayOf(f)); S.x = 11 * 16 + 8; S.y = 12 * 16 + 12;
  const [x, y] = tiles(f)[0];
  let said = null; on('toast', (t) => { said = t; });
  runInteractions({ tx: x, ty: y, mapId: 'village', tile: g[y][x], item: 'item' });
  assert.equal(said?.text ?? said, PIECE_WORDS[FESTIVAL_SETS.egghunt.pieces[0][0]]);
  assert.ok(behindPiece(12, 14) && !behindPiece(12, 12));
  assert.equal(startHunt(), true);
  for (const e of hunt.eggs) assert.ok(!behindPiece(e.x, e.y) && !SOLID.has(g[e.y][e.x]));
  hunt.on = false; hunt.eggs = [];
});

test('lanterns hang where the words say so, and the maze is lit', () => {
  for (const f of FESTIVALS) { go(dayOf(f)); assert.equal(hung().length > 0, ['mazenight', 'frostlight', 'longnight'].includes(f.key), f.key); }
  const f = FESTIVALS.find((x) => x.kind === 'maze'), m = mazeSet();
  go(dayOf(f), 'maze', hoursOf(f).from + 5);
  assert.ok(m.lanterns.length >= 10 && m.pumpkins.length >= 3);
  assert.equal(festivalLights().length, m.lanterns.length + m.pumpkins.length);
  go(2); assert.deepEqual(festivalLights(), []);
});

test('342: the maze is one piece, its hedges leave every way open to see, and every fixture stands on open ground', () => {
  const m = MAPS.maze.grid, open = (x, y) => m[y]?.[x] !== undefined && !SOLID.has(m[y][x]), seen = new Set([`${MAZE.start.x},${MAZE.start.y}`]), q = [[MAZE.start.x, MAZE.start.y]];
  for (const [x, y] of q) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (open(x + a, y + b) && !seen.has(`${x + a},${y + b}`)) { seen.add(`${x + a},${y + b}`); q.push([x + a, y + b]); }
  m.forEach((row, y) => row.forEach((t, x) => { if (open(x, y)) assert.ok(seen.has(`${x},${y}`), `${x},${y} is cut off`); }));
  assert.equal(m[MAZE.prize.y][MAZE.prize.x], TILE.chest); assert.ok([[1, 0], [-1, 0], [0, 1]].some(([a, b]) => seen.has(`${MAZE.prize.x + a},${MAZE.prize.y + b}`)));
  m.forEach((row, y) => row.forEach((t, x) => { if (open(x, y) && !open(x, y + 1) && m[y + 1]) assert.ok(open(x, y - 1) || m[y - 1][x] === TILE.chest, `${x},${y}: a way one tile deep behind a hedge`); }));
  for (const f of [...mazeSet().lanterns, ...mazeSet().pumpkins]) assert.ok(open(Math.floor(f.x / 16), Math.floor(f.y / 16)) && !open(Math.floor(f.x / 16), Math.floor(f.y / 16) - 1));
});
