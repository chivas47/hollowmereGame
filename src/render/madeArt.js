// Roadmap 302c: the picture of an artisan good, put together from what it comes in (goods.png, data/sprites.js
// GOODS_SHEET) and the ingredient's own picture: the strawberry is in the jar, the smoked fish is that fish. So a new
// crop or fish, or one repainted by hand, has its goods drawn with nothing more to do.
import { GOODS_SHEET } from '../data/sprites.js';
import { sheet, frame } from './sheets.js';

const READ = { willReadFrequently: true };   // these are read back pixel by pixel: keep them off the graphics card
const canvas = (w, h = w) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d', READ); return cv; };
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

// The greys of the fill in a colour: MID is the colour itself, lighter above it and darker below.
const MID = 153;
function fill(row, colour) {
  const { size, sheet: name } = GOODS_SHEET, cv = canvas(size), g = cv.getContext('2d'), to = rgb(colour);
  frame(g, sheet(name).img, 1, size, 0, 0, row);
  const d = g.getImageData(0, 0, size, size), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const v = p[i];
    for (let k = 0; k < 3; k++) p[i + k] = v <= MID ? to[k] * v / MID : to[k] + (255 - to[k]) * (v - MID) / (255 - MID);
  }
  g.putImageData(d, 0, 0);
  return cv;
}

// The box of a picture that has something in it (soft shadows aside).
function box(p, w, h) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (p[(y * w + x) * 4 + 3] > 200) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return x1 < 0 ? { x: 0, y: 0, w, h } : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
const light = (p, i) => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
const vivid = (p, i) => Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]);
// A picture at half its size, for a label: of each four pixels the most telling one (vivid, and not the outline's).
function half(pic) {
  const g = pic.getContext('2d'), p = g.getImageData(0, 0, pic.width, pic.height).data, b = box(p, pic.width, pic.height);
  const w = Math.ceil(b.w / 2), h = Math.ceil(b.h / 2), cv = canvas(w, h), out = cv.getContext('2d'), d = out.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = -1, score = -1, n = 0;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const X = b.x + x * 2 + i, Y = b.y + y * 2 + j, at = (Y * pic.width + X) * 4;
      if (X >= pic.width || Y >= pic.height || p[at + 3] <= 200) continue;
      n++; const s = vivid(p, at) + light(p, at) * 0.8;
      if (s > score) { score = s; best = at; }
    }
    if (n < 2) continue;
    for (let k = 0; k < 4; k++) d.data[(y * w + x) * 4 + k] = p[best + k];
  }
  out.putImageData(d, 0, 0);
  return cv;
}
// A picture gone over with a colour, `much` of the way, darker with it: smoke, or the sun.
function cured(pic, { colour, much, dark }) {
  const cv = canvas(pic.width, pic.height), g = cv.getContext('2d'), to = rgb(colour);
  g.drawImage(pic, 0, 0);
  const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const l = light(p, i) / 150; for (let k = 0; k < 3; k++) p[i + k] = (p[i + k] * (1 - much) + to[k] * l * much) * dark; }
  g.putImageData(d, 0, 0);
  return cv;
}

// Draws a good into a 16 x 16 context. kind: a row of GOODS_SHEET; colour: its ingredient's; pic: its ingredient's icon.
export function drawMade(g, kind, colour, pic) {
  const { size, order, holds } = GOODS_SHEET, row = order.indexOf(kind), hold = holds[kind], img = sheet(GOODS_SHEET.sheet).img;
  if (row < 0) return false;
  let part = hold.half ? half(pic) : pic;
  if (hold.cure) part = cured(part, hold.cure);
  const b = box(part.getContext('2d').getImageData(0, 0, part.width, part.height).data, part.width, part.height);
  frame(g, img, 0, size, 0, 0, row);
  g.drawImage(fill(row, colour), 0, 0);
  if (hold.label) frame(g, img, 2, size, 0, 0, row);   // the front is what the picture is on
  for (const [x, y, w, h] of hold.at) {   // the middle of the picture in the middle of each place, cut to it
    const cw = Math.min(w, b.w), ch = Math.min(h, b.h);
    g.drawImage(part, b.x + ((b.w - cw) >> 1), b.y + ((b.h - ch) >> 1), cw, ch, x + ((w - cw) >> 1), y + ((h - ch) >> 1), cw, ch);
  }
  if (hold.label) return true;
  if (hold.marks) g.globalCompositeOperation = 'source-atop';   // the front only where there is something already
  frame(g, img, 2, size, 0, 0, row);
  g.globalCompositeOperation = 'source-over';
  return true;
}
