// 234: the mines' lava and ice (render/caveSheets.js): drawn as one sheet, still true to the tiles the rules read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sheetDepth, lavaSheet, iceSheet } from '../src/render/caveSheets.js';

const MAP = ['.......', '.###...', '.####..', '..###..', '.......', '.#.....', '.......'];
const on = (rows) => (x, y) => rows[y]?.[x] === '#';
const paint = (draw, rows, x, y) => {   // the 256 px of a tile
  const px = new Array(256).fill(null), g = { fillStyle: '', fillRect(a, b, w, h) { for (let j = b; j < b + h; j++) for (let i = a; i < a + w; i++) px[(j - y * 16) * 16 + i - x * 16] = g.fillStyle; } };
  draw(g, x, y, on(rows)); return px;
};

test('every lava and ice tile shows its middle, a lone one too, and only an edge gives ground away', () => {
  for (const draw of [lavaSheet, iceSheet]) MAP.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return;
    const px = paint(draw, MAP, x, y);
    for (let j = 7; j < 9; j++) for (let i = 7; i < 9; i++) assert.ok(px[j * 16 + i], `${x},${y}: bare in the middle`);
  }));
  const whole = Array(5).fill('#####');
  for (const draw of [lavaSheet, iceSheet]) assert.ok(paint(draw, whole, 2, 2).every(Boolean), 'no gap inside a sheet');
});

test('the edge runs on from one tile to the next, with no step at the seam', () => {
  const at = (x, y) => sheetDepth(on(MAP), x, y);
  MAP.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== '#') return;
    for (let k = 0; k < 16; k++) {
      if (on(MAP)(x + 1, y)) assert.ok(Math.abs(at(x, y)(15, k).d - at(x + 1, y)(0, k).d) < 2.1, `${x},${y} to the right at ${k}`);
      if (on(MAP)(x, y + 1)) assert.ok(Math.abs(at(x, y)(k, 15).d - at(x, y + 1)(k, 0).d) < 2.1, `${x},${y} downward at ${k}`);
    }
  }));
});
