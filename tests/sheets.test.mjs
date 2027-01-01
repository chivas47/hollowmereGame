// v297: the preloaded sheet list matches the PNGs in assets/sprites/, so a new sheet is not left to load mid-play.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { SHEET_FILES, SHEETS_IDLE, PERSON } from '../src/data/sprites.js';
import { missingWhile, ready } from '../src/render/sheets.js';

test('SHEET_FILES lists every sprite sheet PNG', () => {
  const pngs = readdirSync(new URL('../assets/sprites/', import.meta.url)).filter((f) => f.endsWith('.png') && !f.startsWith('title-')).map((f) => f.slice(0, -4)).sort();
  // 436: the title's pictures are the title screen's own, one loaded at a time (render/title.js; tests/title.test.mjs)
  const files = [...SHEET_FILES, ...SHEETS_IDLE].flatMap((n) => (n === PERSON.sheet ? PERSON.pages : [n]));   // 183f: the person sheet's pages
  assert.deepEqual(files.sort(), pngs);
});

test('missingWhile notes the sheets a drawing asked for that had not loaded', () => {
  const { value, missing } = missingWhile(() => { ready('trees'); missingWhile(() => ready('props')); return 7; });
  assert.equal(value, 7);
  assert.deepEqual([...missing].sort(), ['props', 'trees']);   // a nested drawing's misses count for the outer one too
});

// v298: the mine names its own map when its tiles change, so the renderer keeps every other map it has drawn.
test('a mine floor and a broken rock redraw only the mine', async () => {
  const { G } = await import('../src/core/game.js');
  const { newState } = await import('../src/core/state.js');
  const { on } = await import('../src/core/events.js');
  const { MAPS } = await import('../src/data/maps.js');
  const { enterMine, breakRock } = await import('../src/systems/mine.js');
  G.S = newState();
  const seen = [];
  on('world:changed', (ids) => seen.push(ids));
  enterMine(3);
  assert.ok(seen.length && seen.every((ids) => ids === 'mine'), JSON.stringify(seen));
  const g = MAPS.mine.grid, rocks = Object.keys((await import('../src/systems/mine.js')).MINE.rocks);
  assert.ok(rocks.length, 'floor 3 has rocks');
  {
    seen.length = 0;
    const [x, y] = rocks[0].split(',').map(Number);
    const patched = [];
    on('tiles:changed', (e) => patched.push(e));
    G.S.energy = 270; for (let i = 0; i < 20 && g[y][x] !== 'f' && g[y][x] !== 'L' && g[y][x] !== '!'; i++) breakRock(x, y, true);
    // v381: a broken rock repaints its own tile, not the whole map
    assert.ok(patched.some((e) => e.map === 'mine' && e.tiles.some(([a, b]) => a === x && b === y)), JSON.stringify(patched));
    assert.ok(seen.every((ids) => ids === 'mine'), JSON.stringify(seen));
  }
});

// v381: tiles changed in place repaint only those tiles (tiles:changed); a whole redraw costs up to 100 ms on a slow
// phone (the farm), so the common changes must never fall back to world:changed.
test('cutting weeds repaints the cut clumps only, never every map', async () => {
  const { G } = await import('../src/core/game.js');
  const { newState } = await import('../src/core/state.js');
  const { on, emit } = await import('../src/core/events.js');
  const { MAPS } = await import('../src/data/maps.js');
  const { DUSK_MAPS, WEED } = await import('../src/data/duskmarch.js');
  const { regrow } = await import('../src/systems/duskmarch.js');
  G.S = newState(); regrow();
  const whole = [], patched = [];
  on('world:changed', (ids) => whole.push(ids));
  on('tiles:changed', (e) => patched.push(e));
  const id = DUSK_MAPS[0], g = MAPS[id].grid;
  let at; g.some((row, y) => row.some((t, x) => t === WEED && (at = [x, y], true)));
  emit('swing', { map: id, x: at[0] * 16 + 8, y: at[1] * 16 + 8, reach: 14 });
  assert.notEqual(g[at[1]][at[0]], WEED);
  assert.deepEqual(whole, []);
  assert.ok(patched.some((e) => e.map === id && e.tiles.some(([x, y]) => x === at[0] && y === at[1])), JSON.stringify(patched));
  // 312: the morning's regrowth repaints the clumps that came back, not the woods.
  patched.length = 0; G.S.cutWeeds = {}; regrow();
  assert.equal(g[at[1]][at[0]], WEED);
  assert.deepEqual(whole, []);
  assert.deepEqual(patched, [{ map: id, tiles: [at] }]);
});

test('a busy floor cleared or a guardian felled repaints its ladders, not the floor', async () => {
  const { G } = await import('../src/core/game.js');
  const { newState } = await import('../src/core/state.js');
  const { on, emit } = await import('../src/core/events.js');
  const { MAPS } = await import('../src/data/maps.js');
  const { enterMine, MINE } = await import('../src/systems/mine.js');
  G.S = newState(); G.S.map = 'mine';
  enterMine(7);
  MINE.busy = true;
  const whole = [], patched = [];
  on('world:changed', (ids) => whole.push(ids));
  on('tiles:changed', (e) => patched.push(e));
  emit('mine:cleared');
  assert.deepEqual(whole, []);
  const ladders = patched.flatMap((e) => e.tiles).filter(([x, y]) => MAPS.mine.grid[y][x] === 'L');
  assert.ok(ladders.length >= 1, JSON.stringify(patched));
});
