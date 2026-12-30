// 370: the people's sheet as tests read it: each band put back in its whole 24 x 32 frames from where the sheet keeps its cut
// (PERSON3.cuts), by the game's own code. bandArt(i): { w, px } (4 bytes a pixel) of the i-th band of PERSON3.layers.
import { png } from './png.mjs';
import { PERSON3 as P } from '../src/data/personSheet3.js';
import { unpack, uncut } from '../src/render/bands.js';

export const sheetPages = P.pages.map((n) => png(`assets/sprites/${n}.png`));
const done = [];
export function bandArt(i) {
  if (done[i]) return done[i];
  const [page, x, y, w, h, left, top] = P.cuts[i], from = sheetPages[page], across = w * P.columns, cut = new Uint8ClampedArray(across * h * 4);
  for (let r = 0; r < h; r++) cut.set(from.px.subarray(((y + r) * from.w + x) * 4, ((y + r) * from.w + x + across) * 4), r * across * 4);
  const { at, px } = uncut(unpack(cut), P.columns, P.w, [w, left, top]), whole = { w: P.w * P.columns, px: new Uint8ClampedArray(P.w * P.columns * P.h * 4) };
  const out = new Uint32Array(whole.px.buffer);
  at.forEach((q, k) => { out[q] = px[k]; });
  return (done[i] = whole);
}
