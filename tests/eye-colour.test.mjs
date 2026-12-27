// 185f: the eye colour fills the iris and nothing else. The round eyes (and the lashes) are a
// 2 x 2 iris each; no eye style tints the brow or lash row above the iris (Nuno: "the colour is colouring part of the
// brows"). Read from the built sheet (tools/sprites/person_full.py).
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

// 188: one pixel of each 2 x 2 iris is its glint, drawn white whatever the colour, so an iris is three tones and a light.
const toneAt = (band, view, x, y) => {
  const i = P.layers.indexOf(band), { w, px } = pages[Math.floor(i / P.pageBands)], o = (((i % P.pageBands) * P.h + y) * w + P.dirs[view] * P.steps * P.w + x) * 4;
  return px[o + 3] ? px[o] : null;
};
test('188: round eyes have depth: a dark pupil over the colour picked and a lighter tone, with a white glint, in a 2 x 2', () => {
  for (const style of ['round', 'lashes']) for (const [view, eyes] of [['down', 2], ['right', 1], ['left', 1]]) {
    const px = eyePixels(style, view), cx = P.w / 2;
    assert.equal(px.length, 3 * eyes, `${style} ${view}`);
    for (const one of eyes === 2 ? [px.filter(([x]) => x < cx), px.filter(([x]) => x >= cx)] : [px]) {
      const xs = one.map(([x]) => x), ys = one.map(([, y]) => y), x0 = Math.min(...xs), y0 = Math.min(...ys);
      assert.deepEqual([Math.max(...xs) - x0, Math.max(...ys) - y0], [1, 1], `${style} ${view}: within a 2 x 2 square`);
      const tones = one.map(([x, y]) => toneAt(`eyes:${style}|eye`, view, x, y)).sort((a, b) => a - b);
      assert.ok(tones[0] < 80 && Math.abs(tones[1] - 204) < 20 && tones[2] > 230, `${style} ${view}: pupil, colour, light (${tones})`);
      const glint = [[x0, y0], [x0 + 1, y0], [x0, y0 + 1], [x0 + 1, y0 + 1]].find(([x, y]) => !one.some(([a, b]) => a === x && b === y));
      assert.equal(toneAt(`eyes:${style}|ink`, view, ...glint), 255, `${style} ${view}: a white glint`);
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
  for (const view of ['left', 'right']) assert.equal(eyePixels('round', view).length, 3, `round ${view}: one 2 x 2 iris, a pixel of it the glint`);
});

test('188: a closed eye is closed: a yawn and a happy face leave no iris showing, facing you or side on', async () => {
  const { drawFace, drawIdle } = await import('../src/render/bodyLanguage.js');
  const skin = '#f0c8a0', A = P.anchors;
  for (const dir of ['down', 'right', 'left']) for (const kind of ['happy', 'yawn']) {
    const over = new Set(), c = { set fillStyle(v) {}, fillRect(x, y, w, h) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) over.add(`${x + i},${y + j}`); } };
    if (kind === 'yawn') drawIdle(c, 0, 0, dir, { skin }, kind, 0.5); else drawFace(c, 0, 0, dir, { skin }, kind, 0.5);
    for (const [x, y] of eyePixels('round', dir)) assert.ok(over.has(`${x - P.w / 2},${y - P.h}`), `${kind} ${dir}: iris at ${x},${y} covered (eyes ${A.eyes[dir]})`);
  }
});

// 327: Wide once hung a row below what a blink covers, so a shut eye left white and blue pixels on the cheek; Lashes left
// violet specks all round it.
for (const style of ['bright', 'wide', 'lashes']) test(`327: ${style} eyes are one solid piece each, and shut they leave no loose pixel, whatever the view`, async () => {
  const { drawFace, drawIdle } = await import('../src/render/bodyLanguage.js');
  const A = P.anchors, all = (view) => {   // every layer of the eye, as [x, y]
    const out = new Set();
    P.layers.forEach((band, i) => {
      if (!band.startsWith(`eyes:${style}|`)) return;
      const { w, px } = pages[Math.floor(i / P.pageBands)], y0 = (i % P.pageBands) * P.h, x0 = P.dirs[view] * P.steps * P.w;
      for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (px[((y0 + y) * w + x0 + x) * 4 + 3]) out.add(`${x},${y}`);
    });
    return [...out].map((q) => q.split(',').map(Number));
  };
  for (const view of ['down', 'right', 'left']) {
    const eye = all(view), left = new Set(eye.map(String)); let pieces = 0;
    while (left.size) {
      const todo = [[...left][0]]; left.delete(todo[0]); pieces++;
      while (todo.length) { const [x, y] = todo.pop().split(',').map(Number); for (const q of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (left.delete(q)) todo.push(q); }
    }
    assert.equal(pieces, view === 'down' ? 2 : 1, `${view}: one piece an eye`);
    // a blink (render/sprites.js drawBlink): the anchors' eye columns and rows, and from the side the lash row above
    const top = P.h + A.eye - (view === 'down' ? 0 : 1), end = P.h + A.eye + A.eyeRows;
    for (const [x, y] of eye) assert.ok(A.eyes[view].includes(x - P.w / 2) && y >= top && y < end, `a blink facing ${view} leaves ${x},${y}`);
    for (const kind of ['happy', 'yawn']) {
      const over = new Set(), c = { set fillStyle(v) {}, fillRect(x, y, w, h) { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) over.add(`${x + i},${y + j}`); } };
      if (kind === 'yawn') drawIdle(c, 0, 0, view, { skin: '#f0c8a0' }, kind, 0.5); else drawFace(c, 0, 0, view, { skin: '#f0c8a0' }, kind, 0.5);
      for (const [x, y] of eye) assert.ok(over.has(`${x - P.w / 2},${y - P.h}`), `${kind} facing ${view} leaves ${x},${y}`);
    }
  }
});

// 327: Bright had no pupil, so the colour picked ran into the white.
test('327: bright eyes have a dark pupil between two white glints, over the eye colour', () => {
  for (const [view, eyes] of [['down', 2], ['right', 1], ['left', 1]]) {
    const px = eyePixels('bright', view), pupils = px.filter(([x, y]) => toneAt('eyes:bright|eye', view, x, y) < 80);
    assert.equal(pupils.length, eyes, `${view}: a pupil an eye`);
    for (const [x, y] of pupils) {
      for (const d of [-1, 1]) assert.equal(toneAt('eyes:bright|ink', view, x + d, y), 255, `${view}: a glint beside the pupil`);
      for (const d of [-1, 0, 1]) assert.ok(toneAt('eyes:bright|eye', view, x + d, y + 1) > 150, `${view}: the eye colour below it`);
    }
  }
});
