// Roadmap 206: the great trees at the maps' edges. Only the picture of a tree that already blocks: never over a way
// out, a building or a path, and never so far into a map that it hides where you play.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, SOLID } from '../src/data/maps.js';
import { T } from '../src/core/constants.js';
import { PAL } from '../src/data/seasons.js';
import { ELDER, ELDER_GLOW, eldersIn, glowOf } from '../src/data/elders.js';
import { elderBrushes, LOOKS } from '../src/render/elders.js';

const OPEN = Object.entries(MAPS).filter(([, m]) => m.grid?.length && !m.base && !m.plan);
const onEdge = (g, x, y) => !x || !y || x === g[0].length - 1 || y === g.length - 1;

test('great trees stand on solid tree tiles, clear of every way out', () => {
  assert.ok(SOLID.has('T'));
  for (const [id, m] of OPEN) for (const e of eldersIn(id, m)) {
    assert.equal(m.grid[e.y][e.x], 'T', `${id} ${e.x},${e.y}`);
    const { w, h } = ELDER[e.size], x0 = e.fx - w / 2, y0 = e.fy - h;
    m.grid.forEach((row, y) => [...row].forEach((t, x) => {
      if (t !== 'E') return;
      const over = Math.min(x0 + w, x * T + 16) - Math.max(x0, x * T), up = Math.min(e.fy, y * T + 16) - Math.max(y0, y * T);
      assert.ok(over <= 3 || up <= 3, `${id}: ${e.x},${e.y} covers the way out at ${x},${y}`);
    }));
  }
});

test('every zone edged with trees has many of them, and they reach little into the map', () => {
  for (const [id, m] of OPEN) {
    const g = m.grid, H = g.length * T, W = g[0].length * T, list = eldersIn(id, m), edge = [];
    g.forEach((row, y) => [...row].forEach((t, x) => { if (t === 'T' && onEdge(g, x, y)) edge.push(1); }));
    if (id === 'maze') { assert.equal(list.length, 0); continue; }
    if (edge.length > 60) assert.ok(list.length > edge.length / 5, `${id}: ${list.length} of ${edge.length}`);
    for (const e of list.filter((q) => onEdge(g, q.x, q.y))) {
      const { w, h } = ELDER[e.size];
      if (e.y === g.length - 1) assert.ok(e.fy - h >= H - T - T / 2 - 2, `${id} bottom row`);
      if (e.x === 0 && e.y) assert.ok(e.fx + w / 2 <= 2 * T, `${id} left`);
      if (e.x === g[0].length - 1 && e.y) assert.ok(e.fx - w / 2 >= W - 2 * T, `${id} right`);
    }
  }
});

test('a tree under a building is left to the building', () => {
  const [, m] = OPEN.find(([id]) => id === 'town'), [e] = eldersIn('town', m);
  assert.ok(!eldersIn('town', m, new Set([`${e.x},${e.y}`])).some((q) => q.x === e.x && q.y === e.y));
});

test('every look has a crown, a trunk and a glow in every season, in the colour of its zone', () => {
  for (const size of ['grand', 'tall']) for (let look = 0; look < LOOKS; look++) for (const [s, p] of Object.entries(PAL)) {
    const { tree, glow } = elderBrushes(size, look, p, glowOf('forest')), lit = glow.px.filter(Boolean);
    assert.ok(tree.at(ELDER[size].w / 2, ELDER[size].h - 4), `${size} ${look} ${s}: a trunk`);
    assert.ok(tree.px.filter(Boolean).length > 600, `${size} ${look} ${s}: a crown`);
    assert.ok(lit.length > 40 && lit.every((c) => [ELDER_GLOW.forest.core, ELDER_GLOW.forest.mid].includes(c)), `${size} ${look} ${s}: a glow`);
  }
  for (const id of Object.keys(ELDER_GLOW)) assert.ok(MAPS[id], id);
});

// 221: only the crown's top edge was white, so in winter the maps were edged in green.
test('in winter a great tree carries snow through its crown, and in no other season', () => {
  const white = new Set(['#f2f6f8', '#cfdde6']);
  for (const size of ['grand', 'tall']) for (let look = 0; look < LOOKS; look++) for (const [s, p] of Object.entries(PAL)) {
    const { tree } = elderBrushes(size, look, p, glowOf('forest')), all = tree.px.filter(Boolean), part = all.filter((c) => white.has(c)).length / all.length;
    if (s === 'Winter') assert.ok(part > 0.15 && part < 0.7, `${size} ${look}: ${part}`); else assert.equal(part, 0, s);
  }
});
