// The lighting engine's drawing (systems/lighting.js decides what is dark and lit; data/lighting.js holds the
// shapes). One shade per view, as large as the view: each dark fills it, each light's cut is lifted out of it, then
// it is laid over the world and each light's glow added on top. Every falloff is a sprite drawn once and stretched,
// so a frame draws images, never gradients. A light that walls stop is masked by how far it spreads past them
// (systems/lightspread.js: a few cells to a tile, stretched smoothly, so it fades round corners); one that never moves
// keeps its masked stamp, so a field of torches costs one image each a frame.
import { STAMP_BUDGET } from '../data/lighting.js';

const SIZE = 128;   // falloff sprites, px across: stretched smoothly, a soft light shows no steps at any size
const hasDom = () => typeof document !== 'undefined';
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// A falloff (data/lighting.js SHAPES) in a colour: strength at each stop as the colour's alpha.
const sprites = new Map();
export function falloff(shape, rgb = '0,0,0') {
  const key = rgb + '|' + shape.join(';');
  let s = sprites.get(key);
  if (s || !hasDom()) return s;
  s = canvas(SIZE, SIZE);
  const x = s.getContext('2d'), h = SIZE / 2, g = x.createRadialGradient(h, h, 0, h, h, h);
  for (const [at, k] of shape) g.addColorStop(at, `rgba(${rgb},${k})`);
  x.fillStyle = g; x.fillRect(0, 0, SIZE, SIZE);
  sprites.set(key, s);
  return s;
}

// Canvases kept between frames, by name (a view's shade, the smoke's veil), sized to the view.
// The context comes back drawing in world px; the caller clears what it will use.
const kept = new Map();
function viewCanvas(name, v) {
  const w = Math.ceil(v.w), h = Math.ceil(v.h);
  let cv = kept.get(name);
  if (!cv) kept.set(name, (cv = canvas(w, h)));
  if (cv.width !== w || cv.height !== h) Object.assign(cv, { width: w, height: h });
  const x = cv.getContext('2d');
  x.setTransform(1, 0, 0, 1, -v.x, -v.y); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.imageSmoothingEnabled = true;
  return { cv, x };
}
const clearView = (x, v) => x.clearRect(v.x, v.y, Math.ceil(v.w), Math.ceil(v.h));

// How far a light spreads (systems/lightspread.js field), as a mask: one pixel a cell, white, its alpha the light
// that reaches it. Drawn stretched with smoothing, so it fades from cell to cell. Kept with its field.
const masks = new WeakMap();
function maskOf(f) {
  let m = masks.get(f);
  if (m) return m;
  const cv = canvas(f.cols, f.rows), x = cv.getContext('2d'), img = x.createImageData(f.cols, f.rows), d = img.data;
  for (let k = 0; k < f.v.length; k++) { const o = k * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.round(f.v[k] * 255); }
  x.putImageData(img, 0, 0);
  m = { cv, x: f.x, y: f.y, w: f.cols * f.cell, h: f.rows * f.cell };
  masks.set(f, m);
  return m;
}
// Draws falloff `shape` in `rgb`, radius r round (L.x, L.y), masked by field f, into g whose top left is world (ox, oy).
function masked(g, L, shape, rgb, r, f, ox, oy) {
  const m = maskOf(f);
  g.save();
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = true;
  g.drawImage(falloff(shape, rgb), L.x - r - ox, L.y - r - oy, r * 2, r * 2);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(m.cv, m.x - ox, m.y - oy, m.w, m.h);
  g.restore();
}

// Masked stamps of lights that never move: key -> { cut, glow, ox, oy, w, h, px }, least recently used first.
const stamps = new Map();
let stampPx = 0;
export function dropStamps() { stamps.clear(); stampPx = 0; }
const boxOf = (L, r) => { const ox = Math.floor(L.x - r), oy = Math.floor(L.y - r); return { ox, oy, w: Math.ceil(L.x + r) - ox, h: Math.ceil(L.y + r) - oy }; };
function stampOf(L) {
  let s = stamps.get(L.stampKey);
  if (s) { stamps.delete(L.stampKey); stamps.set(L.stampKey, s); return s; }
  // Laid on whole pixels, so a light at its own size is copied, not resampled.
  const { ox, oy, w, h } = boxOf(L, L.reach);
  const make = (shape, rgb, r) => { const cv = canvas(w, h); masked(cv.getContext('2d'), L, shape, rgb, r, L.field, ox, oy); return cv; };
  s = { cut: L.cut > 0 ? make(L.shape, '0,0,0', L.r) : null, glow: L.glow ? make(L.glow.shape || L.shape, L.glow.rgb, L.glow.r ?? L.r) : null, ox, oy, w, h, px: 0 };
  s.px = w * h * ((s.cut ? 1 : 0) + (s.glow ? 1 : 0));
  stamps.set(L.stampKey, s); stampPx += s.px;
  while (stampPx > STAMP_BUDGET && stamps.size > 1) { const [k, o] = stamps.entries().next().value; stamps.delete(k); stampPx -= o.px; }
  return s;
}
// A moving light that walls stop (yours) is drawn straight from its field each frame: its falloff worked out on the
// field's cells, times how much reaches each, as one small image stretched smoothly. One image, not three full-size
// passes; at a cell a quarter of a tile across, a light this large shows no steps.
const strength = (shape, t) => {
  if (t >= 1) return 0;
  for (let i = 1; i < shape.length; i++) if (t <= shape[i][0]) { const [a, p] = shape[i - 1], [b, q] = shape[i]; return b === a ? q : p + (q - p) * (t - a) / (b - a); }
  return 0;
};
let cells = null, cellsImg = null, cellsFor = null;   // what is on cells now (standing still draws it again as it is)
function drawCells(x, L, shape, rgb, r, f) {
  const same = cellsFor && cellsFor.f === f && cellsFor.x === L.x && cellsFor.y === L.y && cellsFor.r === r && cellsFor.shape === shape && cellsFor.rgb === rgb;
  if (!same) paintCells(L, shape, rgb, r, f);
  const was = x.imageSmoothingEnabled;
  x.imageSmoothingEnabled = true;
  x.drawImage(cells, 0, 0, f.cols, f.rows, f.x, f.y, f.cols * f.cell, f.rows * f.cell);
  x.imageSmoothingEnabled = was;
}
function paintCells(L, shape, rgb, r, f) {
  cellsFor = { f, x: L.x, y: L.y, r, shape, rgb };
  if (!cells) cells = canvas(f.cols, f.rows);
  if (cells.width < f.cols || cells.height < f.rows) Object.assign(cells, { width: Math.max(cells.width, f.cols), height: Math.max(cells.height, f.rows) });
  const g = cells.getContext('2d');
  if (!cellsImg || cellsImg.width !== f.cols || cellsImg.height !== f.rows) cellsImg = g.createImageData(f.cols, f.rows);
  const d = cellsImg.data, [R, G, B] = rgb.split(',').map(Number), inv = 1 / r;
  for (let j = 0, k = 0; j < f.rows; j++) {
    const dy = f.y + (j + 0.5) * f.cell - L.y;
    for (let i = 0; i < f.cols; i++, k++) {
      const dx = f.x + (i + 0.5) * f.cell - L.x, o = k * 4, v = f.v[k];
      d[o] = R; d[o + 1] = G; d[o + 2] = B;
      d[o + 3] = v ? Math.round(255 * v * strength(shape, Math.sqrt(dx * dx + dy * dy) * inv)) : 0;
    }
  }
  g.putImageData(cellsImg, 0, 0);
}

// One light's cut (into the shade x) or glow (onto the world c): its falloff, at strength a and size k, masked by
// how far it spreads when walls stop it.
function put(x, L, which, a, k) {
  if (a <= 0.004) return;
  const r = (which === 'cut' ? L.r : L.glow.r ?? L.r) * k, shape = which === 'cut' ? L.shape : L.glow.shape || L.shape, rgb = which === 'cut' ? '0,0,0' : L.glow.rgb;
  x.globalAlpha = Math.min(1, a);
  if (L.field && L.stampKey) {
    const s = stampOf(L), img = s[which];
    if (!img) return;
    if (k === 1) x.drawImage(img, s.ox, s.oy);
    else {   // grown about the light's heart; a few percent either way needs no smoothing, a smooth falloff stays smooth
      const was = x.imageSmoothingEnabled;
      x.imageSmoothingEnabled = false;
      x.drawImage(img, Math.round(L.x + (s.ox - L.x) * k), Math.round(L.y + (s.oy - L.y) * k), Math.round(s.w * k), Math.round(s.h * k));
      x.imageSmoothingEnabled = was;
    }
    return;
  }
  if (L.field) return drawCells(x, L, shape, rgb, r, L.field);
  x.drawImage(falloff(shape, rgb), L.x - r, L.y - r, r * 2, r * 2);
}

// The light pass for view v (world rect { x, y, w, h }, name: whose view): darks and lights as
// systems/lighting.js resolved them (each light with its strength now: L.now, its size now: L.size, its field).
export function drawLighting(c, v, name, darks, lights) {
  if (!hasDom()) return;
  if (darks.length) {
    const { cv, x } = viewCanvas('shade:' + name, v);
    clearView(x, v);
    for (const d of darks) {
      x.save();
      x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      if (d.px) { x.beginPath(); x.rect(...d.px); x.clip(); }
      x.fillStyle = `rgba(${d.rgb},${d.alpha})`;
      if (d.px) x.fillRect(...d.px); else x.fillRect(v.x, v.y, v.w, v.h);
      x.globalCompositeOperation = 'destination-out';
      for (const L of lights) if (L.cut > 0 && (!d.deep || L.pierce)) put(x, L, 'cut', L.cut * L.now, L.size);
      x.restore();
    }
    c.drawImage(cv, v.x, v.y);
  }
  c.save();
  c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true;
  for (const L of lights) {
    if (!L.glow) continue;
    const a = L.glow.a * L.now;
    put(c, L, 'glow', a, L.size);
    if (L.beam && a > 0.004) { c.globalAlpha = Math.min(1, a); const r = L.glow.r ?? L.r; c.drawImage(falloff(L.glow.shape || L.shape, L.glow.rgb), L.x - r * 0.45, L.y - r * 3.4, r * 0.9, r * 3.6); }   // roadmap 168: a shaft from above, down to its pool
  }
  c.restore();
}

// A veil over view v (the smoke's grey), with soft holes [{ x, y, inner, outer }] (world px) where you see through.
export function drawVeil(c, v, fill, holes, shapeOf) {
  if (!hasDom()) return;
  const { cv, x } = viewCanvas('veil', v);
  clearView(x, v);
  x.fillStyle = fill; x.fillRect(v.x, v.y, v.w, v.h);
  x.globalCompositeOperation = 'destination-out';
  for (const h of holes) x.drawImage(falloff(shapeOf(h.inner / h.outer)), h.x - h.outer, h.y - h.outer, h.outer * 2, h.outer * 2);
  c.drawImage(cv, v.x, v.y);
}
