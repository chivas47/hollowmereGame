// 185f: the eye colour fills the iris and nothing else. Facing you, the round eyes (and the lashes drawn on them) are a
// 2 x 2 iris each, 8 pixels for the pair; no eye style tints the brow or lash row above the iris (Nuno: "the colour is
// colouring part of the brows"). Read from the built sheet (tools/sprites/person_full.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { PERSON3 as P } from '../src/data/personSheet3.js';

function png(path) {   // 8-bit RGBA or RGB, no interlace (as tests/castshadows.test.mjs)
  const b = readFileSync(new URL('../' + path, import.meta.url));
  let p = 8, w = 0, h = 0, type = 0;
  const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), kind = b.toString('ascii', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); type = d[9]; }
    if (kind === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), out = Buffer.alloc(w * h * 4), row = w * bpp;
  const prev = Buffer.alloc(row), cur = Buffer.alloc(row);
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
  return { w, px: out };
}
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
