// 185f: the eye colour fills the iris and nothing else. Facing you, the round eyes (and the lashes drawn on them) are a
// 2 x 2 iris each, 8 pixels for the pair; no eye style tints the brow or lash row above the iris (Nuno: "the colour is
// colouring part of the brows"). Read from the built sheet (tools/sprites/person_full.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { png } from './png.mjs';
import { PERSON3 as P } from '../src/data/personSheet3.js';

const pages = P.pages.map((n) => png(`assets/sprites/${n}.png`));
// The eye band's pixels in a view's standing frame, as [x, y] from the frame's top left.
function eyePixels(style, view) {
  const i = P.layers.indexOf(`eyes:${style}|eye`), { w, px } = pages[Math.floor(i / P.pageBands)], y0 = (i % P.pageBands) * P.h;
  const col = P.dirs[view] * P.steps, out = [];
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (px[((y0 + y) * w + col * P.w + x) * 4 + 3]) out.push([x, y]);
  return out;
}

test('185f: facing you, the round eyes are a 2 x 2 iris each, 8 pixels for the pair', () => {
  for (const style of ['round', 'lashes']) {
    const px = eyePixels(style, 'down'), cx = P.w / 2;
    assert.equal(px.length, 8, style);
    for (const half of [px.filter(([x]) => x < cx), px.filter(([x]) => x >= cx)]) {
      const xs = new Set(half.map(([x]) => x)), ys = new Set(half.map(([, y]) => y));
      assert.deepEqual([half.length, xs.size, ys.size], [4, 2, 2], `${style}: one eye is a 2 x 2 square`);
    }
  }
});

test('185f: no eye style puts the eye colour on the brow or lash row above the iris', () => {
  const lash = P.h + P.anchors.eye;   // the anchors' first eye row is the lash row, above the iris
  for (const style of P.styles.eyes) {
    const px = eyePixels(style, 'down');
    assert.ok(px.length > 0, `${style} has an iris`);
    assert.ok(px.every(([, y]) => y > lash), `${style}: eye colour above the iris`);
  }
  for (const view of ['left', 'right']) assert.equal(eyePixels('round', view).length, 4, `round ${view}: one 2 x 2 iris`);
});
