// 308: small art made of many little rects (a tuft, a signpost, a string of bunting), drawn once and copied after that.
// A string of bunting was 256 rects a frame and is now one image. They share a few canvases, so a graphics chip
// reads one picture for many instead of changing to another for each.
import { onSheet } from './sheets.js';
import { visible } from './views.js';

const SIDE = 512, PAGES = 6, REST = 1000;   // px a side; how many; ms between two times it is all begun again
// In pages, as the browser copies a canvas that is drawn on after it was read: only the page being filled, 1 MB.
let pages = [], at = new Map(), x0 = 0, y0 = 0, row = 0, begun = -Infinity;
const forget = () => { pages = []; at = new Map(); };
function newPage() {
  if (pages.length === PAGES) {   // full: begun again, unless it just was (one view that needs more than it holds)
    if (performance.now() - begun < REST) return false;
    begun = performance.now(); forget();
  }
  pages.push(Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }));
  x0 = y0 = row = 0;
  return true;
}

// Where the w x h picture named key is, drawn there now if it is new; null if there is no room for it.
function placeOf(key, w, h, fn) {
  let p = at.get(key);
  if (p) return p;
  if (typeof document === 'undefined' || w > SIDE || h > SIDE) return null;
  if (x0 + w > SIDE) { x0 = 0; y0 += row; row = 0; }
  if ((!pages.length || y0 + h > SIDE) && !newPage()) return null;
  p = { page: pages.at(-1), x: x0, y: y0 };
  x0 += w; row = Math.max(row, h);
  const g = p.page.getContext('2d');
  g.save(); g.beginPath(); g.rect(p.x, p.y, w, h); g.clip(); g.imageSmoothingEnabled = false;
  try { fn(g, p.x, p.y); } finally { g.restore(); }
  at.set(key, p);
  return p;
}

// Draws the w x h picture named key with its top left at (x, y), whole px. fn(g, x, y) draws it, with its top left where
// it is told. key names everything it looks like: two that differ in anything need two keys.
export function stamped(c, key, x, y, w, h, fn) {
  const p = placeOf(key, w, h, fn);
  if (p) c.drawImage(p.page, p.x, p.y, w, h, x, y, w, h); else fn(c, x, y);
}

// 367: a row of still things side by side (a row of crops, of grass) as one picture as long as the row, painted again only
// when `from` (what it looks like, as text) changes. key: which row it is. x, y, w, h: its box, whole world px. fn(g) paints
// it at its place in the world. Only what shows is copied, less the gaps ([from, to] px, left to right): what stands there
// moves or is see-through just now and is drawn by the caller, and the row need not be painted again for it.
const ROWS = 64;   // kept, 2 KB a tile
const rows = new Map();   // key -> { cv, from }, least recently used first
export function keptRow(c, key, from, x, y, w, h, fn, gaps = []) {
  let s = rows.get(key);
  if (s) rows.delete(key);
  else {
    if (rows.size >= ROWS) rows.delete(rows.keys().next().value);
    s = { cv: document.createElement('canvas'), from: null };
  }
  rows.set(key, s);
  if (s.from !== from) {
    s.from = from;
    Object.assign(s.cv, { width: w, height: h });   // cleared too
    const g = s.cv.getContext('2d');
    g.imageSmoothingEnabled = false; g.translate(-x, -y);
    fn(g);
  }
  const v = visible(), end = Math.min(x + w, Math.ceil(v.x + v.w));
  let at = Math.max(x, Math.floor(v.x));
  for (const [a, b] of [...gaps, [end, end]]) {
    const to = Math.min(a, end);
    if (to > at) c.drawImage(s.cv, at - x, 0, to - at, h, at, y, to - at, h);
    at = Math.max(at, b);
  }
}
// Art that needed a sheet of assets/sprites/ may have been drawn without it: begun again when one arrives.
onSheet(() => { forget(); rows.clear(); });
