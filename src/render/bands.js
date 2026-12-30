// 307: the people's sheet, unpacked. It is five pages of 1728 x 4096 px, nearly all of it empty: 140 MB once a browser has
// decoded it, too much for a phone to hold, so each new outfit decoded pages again and read a dozen bands back off a
// canvas, a dropped frame or more a person. Here every band is read once, into a list of the pixels it has (about 10 MB
// in all), and a look is put together from those lists by copying: no canvas is read, no page kept.
// It rests on the sheet having no half-clear pixels (tests/bands.test.mjs holds it to that).
import { PATTERNS } from '../data/people.js';
import { gradient } from './ramp.js';
import { slice, whenIdle } from '../core/slices.js';

const HEX = /^#[0-9a-f]{6}$/i;
// 370: the sheet holds each band cut to what it draws. got: the cut's pixels (unpack), its frames w wide side by side;
// moved to where they stand in whole frames (frame wide, columns of them), left and top in.
export function uncut(got, columns, frame, [w, left, top]) {
  const { at } = got, across = w * columns, W = frame * columns;
  for (let i = 0; i < at.length; i++) {
    const x = at[i] % across, y = (at[i] - x) / across, c = Math.floor(x / w);
    at[i] = (top + y) * W + c * frame + left + x - c * w;
  }
  return got;
}
// { at: where each pixel is (y * w + x), px: its colour (four bytes, as in a picture) }
export function unpack(data) {
  const all = new Uint32Array(data.buffer, data.byteOffset, data.length / 4);
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i]) n++;
  const at = new Uint32Array(n), px = new Uint32Array(n);
  for (let i = 0, k = 0; i < all.length; i++) if (data[i * 4 + 3]) { at[k] = i; px[k++] = all[i]; }
  return { at, px };
}

// A colour's 256 shades (render/ramp.js gradient), four bytes each.
const tables = new Map();
function shades(colour, soft) {
  const key = colour + (soft ? 's' : '');
  let t = tables.get(key);
  if (t) return t;
  const G = gradient(colour, soft), b = new Uint8Array(1024);
  for (let i = 0; i < 256; i++) { b[i * 4] = G[i * 3]; b[i * 4 + 1] = G[i * 3 + 1]; b[i * 4 + 2] = G[i * 3 + 2]; b[i * 4 + 3] = 255; }
  tables.set(key, (t = new Uint32Array(b.buffer)));
  return t;
}
// Whether a look's layers can be put together here: every colour written out in full, or none.
export const plain = (layers) => layers.every(([, colour]) => !colour || HEX.test(colour));

// Puts layers ([band, colour or null, pattern]) one over another into data (w across). of(band): its unpacked pixels;
// soft(band): whether its shades are the soft ones.
export function compose(data, w, layers, of, soft) {
  const out = new Uint32Array(data.buffer, data.byteOffset, data.length / 4);
  for (const [band, colour, pattern] of layers) {
    const { at, px } = of(band), n = at.length;
    if (!colour) for (let i = 0; i < n; i++) out[at[i]] = px[i];
    else {
      const to = shades(colour, soft(band)), grey = new Uint8Array(px.buffer, px.byteOffset, n * 4);
      for (let i = 0; i < n; i++) out[at[i]] = to[grey[i * 4]];
    }
    if (pattern && PATTERNS[pattern]) print(data, w, at, colour || '#888888', PATTERNS[pattern]);
  }
}
// 180e2: a pattern's marks over a band just laid: a shade darker on a light cloth, lighter on a dark one.
function print(data, w, at, colour, { at: marks }) {
  const n = parseInt(colour.slice(1), 16), lum = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
  const [ink, a] = lum < 0.35 ? [255, 77] : [0, 71];   // white at 0.3, black at 0.28
  for (const i of at) {
    const x = i % w;
    if (!marks(x % 16, (i - x) / w)) continue;
    for (let c = i * 4; c < i * 4 + 3; c++) data[c] = Math.round((ink * a + data[c] * (255 - a)) / 255);
  }
}

// Unpacks every band of a sheet that has pages, a page at a time and in what frames leave over (it starts on the title
// screen). bands: each page's; read(source, band): unpacks a band from source; a page is let go of as soon as it is done.
export async function unpackAhead(pages, bands, read) {
  for (let p = 0; p < pages.length; p++) {
    const whole = globalThis.createImageBitmap ? await createImageBitmap(pages[p]).catch(() => null) : null;   // decoded off to the side, held till done
    const steps = (function* () { for (let i = 0; i < bands[p].length; i++) { read(whole || pages[p], bands[p][i]); yield; } })();
    await new Promise((done) => { const on = (ms) => (slice(steps, ms).done ? done() : whenIdle(on)); whenIdle(on); });
    whole?.close();
  }
}
