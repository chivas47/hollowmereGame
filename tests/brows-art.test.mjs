// 245: brows sit on bare skin. A fringe over their rows hid them, whatever was picked in the creator (Nuno: "It seems
// missing eyebrows"). Read from the built sheet (tools/sprites/person_full.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { png } from './png.mjs';
import { PERSON3 as P } from '../src/data/personSheet3.js';
import { HAIR_STYLES, BROWS } from '../src/data/people.js';

const pages = P.pages.map((n) => png(`assets/sprites/${n}.png`));
function pixels(band, view) {
  const i = P.layers.indexOf(band), out = new Set();
  if (i < 0) return out;
  const { w, px } = pages[Math.floor(i / P.pageBands)], y0 = (i % P.pageBands) * P.h, col = P.dirs[view] * P.steps;
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (px[((y0 + y) * w + col * P.w + x) * 4 + 3]) out.add(`${x},${y}`);
  return out;
}

test('no hair style covers the brows, from the front or the side', () => {
  for (const view of ['down', 'left', 'right']) for (const brow of Object.keys(BROWS)) {
    const mine = pixels(`brows:${brow}|brow`, view);
    assert.ok(mine.size >= 3, `${brow} brows are drawn facing ${view}`);
    for (const style of Object.keys(HAIR_STYLES)) {
      const hair = pixels(`hair:${style}|hair`, view);
      assert.deepEqual([...mine].filter((q) => hair.has(q)), [], `${style} hair over ${brow} brows, ${view}`);
    }
  }
});

// 327: Arched was loose dots, corner to corner. Each brow is one piece, also from the side when the eye shuts and a blink
// (render/sprites.js drawBlink) takes the eye's columns from the lash row down.
test('327: arched brows are one solid piece each, with the eyes open or shut', () => {
  const A = P.anchors, pieces = (px) => {
    const left = new Set(px); let n = 0;
    while (left.size) {
      const todo = [[...left][0]]; left.delete(todo[0]); n++;
      while (todo.length) { const [x, y] = todo.pop().split(',').map(Number); for (const q of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (left.delete(q)) todo.push(q); }
    }
    return n;
  };
  for (const [view, brows] of [['down', 2], ['left', 1], ['right', 1]]) {
    const open = pixels('brows:arched|brow', view), lash = P.h + A.eye - (view === 'down' ? 0 : 1);
    const shut = [...open].filter((q) => { const [x, y] = q.split(',').map(Number); return !(A.eyes[view].includes(x - P.w / 2) && y >= lash); });
    assert.equal(pieces(open), brows, `${view}, eyes open`);
    assert.equal(pieces(shut), brows, `${view}, eyes shut`);
    assert.ok(shut.length >= 2 * brows, `${view}: more than a dot of each brow stays over a shut eye`);
  }
});
