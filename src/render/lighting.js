// The lighting engine's drawing (systems/lighting.js decides what is dark and lit; data/lighting.js holds the
// shapes). One shade per view, as large as the view: each dark fills it, each light's cut is lifted out of it, then
// it is laid over the world and each light's glow added on top. Every falloff is a sprite drawn once and stretched,
// so a frame draws images, never gradients. A light that walls stop is masked by how far it spreads past them
// (systems/lightspread.js: a few cells to a tile, stretched smoothly, so it fades round corners); one that never moves
// keeps its masked stamp, so a field of torches costs one image each a frame.
import { light } from '../core/pace.js';
import { drain } from '../core/slices.js';
import { STAMP_BUDGET, SHADOW, strengthAt } from '../data/lighting.js';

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

// 364: the same falloff at one size, d px across, for a light that keeps its size (most do): laid on whole pixels it is
// copied, where stretching the sprite above weighs four of its pixels for each it lays, for every lamp, every frame.
const sized = new Map(), SIZES = 48;   // least recently used first
function falloffAt(shape, rgb, d) {
  const key = `${d}|${rgb}|${shape.join(';')}`;
  let s = sized.get(key);
  if (s) sized.delete(key);
  else {
    s = canvas(d, d);
    const x = s.getContext('2d');
    x.imageSmoothingEnabled = true; x.drawImage(falloff(shape, rgb), 0, 0, d, d);
    if (sized.size >= SIZES) sized.delete(sized.keys().next().value);
  }
  sized.set(key, s);
  return s;
}

// Canvases kept between frames, by name (a view's shade, the smoke's veil), sized to the view.
// The context comes back drawing in world px; the caller clears what it will use.
const kept = new Map();
// 308: k: its size beside the view's (light graphics draw the soft dark at half, a quarter of the pixels).
function viewCanvas(name, v, k = 1) {
  const w = Math.ceil(v.w * k), h = Math.ceil(v.h * k);
  let cv = kept.get(name);
  if (!cv) kept.set(name, (cv = canvas(w, h)));
  if (cv.width !== w || cv.height !== h) Object.assign(cv, { width: w, height: h });
  const x = cv.getContext('2d');
  x.setTransform(k, 0, 0, k, -v.x * k, -v.y * k); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.imageSmoothingEnabled = true;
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
  m = { cv, x: f.x, y: f.y, w: f.cols * f.cell, h: f.rows * f.cell, off: (f.off || []).map(([i, j, n]) => [f.x + i * f.cell, f.y + j * f.cell, n * f.cell, f.cell]) };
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
  for (const [x, y, w, h] of m.off) g.clearRect(x - ox, y - oy, w, h);   // 425: the smoothing carries light half a cell on, past a house's outer wall
  g.restore();
}

// Masked stamps of lights that never move: key -> { cut, glow, ox, oy, w, h, px }, least recently used first.
const stamps = new Map();
let stampPx = 0;
export function dropStamps() { stamps.clear(); stampPx = 0; }
const boxOf = (L, r) => { const ox = Math.floor(L.x - r), oy = Math.floor(L.y - r); return { ox, oy, w: Math.ceil(L.x + r) - ox, h: Math.ceil(L.y + r) - oy }; };
const stampOf = (L) => drain(stampSteps(L));
// 312: a generator (core/slices.js), so what lights a map you arrive on is painted a little a frame: a lava floor's bed is
// dozens of lights, a fifth of a second on a phone.
export function* stampSteps(L) {
  let s = stamps.get(L.stampKey);
  if (s) { stamps.delete(L.stampKey); stamps.set(L.stampKey, s); return s; }
  s = L.parts ? yield* bedSteps(L.parts) : lightStamp(L);
  s.px = s.w * s.h * ((s.cut ? 1 : 0) + (s.glow ? 1 : 0));
  stamps.set(L.stampKey, s); stampPx += s.px;
  while (stampPx > STAMP_BUDGET && stamps.size > 1) { const [k, o] = stamps.entries().next().value; stamps.delete(k); stampPx -= o.px; }
  return s;
}
// 308: a bed of lights (systems/lighting.js bedded) laid together as the light pass would lay them one by one: what they
// lift of the dark multiplies, their glow adds up.
function* bedSteps(parts) {
  const boxes = parts.map((L) => boxOf(L, L.reach)), ox = Math.min(...boxes.map((b) => b.ox)), oy = Math.min(...boxes.map((b) => b.oy));
  const w = Math.max(...boxes.map((b) => b.ox + b.w)) - ox, h = Math.max(...boxes.map((b) => b.oy + b.h)) - oy;
  const cut = canvas(w, h), glow = canvas(w, h), x = cut.getContext('2d'), g = glow.getContext('2d');
  g.globalCompositeOperation = 'lighter';
  for (const L of parts) {
    const s = lightStamp(L), mid = 1 - (L.flick || 0) / 4;
    if (s.cut) { x.globalAlpha = L.cut * mid; x.drawImage(s.cut, s.ox - ox, s.oy - oy); }
    if (s.glow) { g.globalAlpha = L.glow.a * mid; g.drawImage(s.glow, s.ox - ox, s.oy - oy); }
    yield;
  }
  return { cut, glow, ox, oy, w, h };
}
function lightStamp(L) {
  // Laid on whole pixels, so a light at its own size is copied, not resampled.
  const { ox, oy, w, h } = boxOf(L, L.reach);
  const make = (shape, rgb, r) => { const cv = canvas(w, h); masked(cv.getContext('2d'), L, shape, rgb, r, L.field, ox, oy); return cv; };
  return { cut: L.cut > 0 ? make(L.shape, '0,0,0', L.r) : null, glow: L.glow ? make(L.glow.shape || L.shape, L.glow.rgb, L.glow.r ?? L.r) : null, ox, oy, w, h };
}
// A moving light that walls stop (yours) is drawn straight from its field each frame: its falloff worked out on the
// field's cells, times how much reaches each, as one small image stretched smoothly. One image, not three full-size
// passes; at a cell a quarter of a tile across, a light this large shows no steps.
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
      d[o + 3] = v ? Math.round(255 * v * strengthAt(shape, Math.sqrt(dx * dx + dy * dy) * inv)) : 0;
    }
  }
  g.putImageData(cellsImg, 0, 0);
}

// One light's cut (into the shade x) or glow (onto the world c): its falloff, at strength a and size k, masked by
// how far it spreads when walls stop it.
function put(x, L, which, a, k) {
  if (a <= 0.004) return;
  if (L.parts) { const s = stampOf(L); x.globalAlpha = Math.min(1, a); x.drawImage(s[which], s.ox, s.oy); return; }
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
  if (k === 1 && !L.wobble) { const d = Math.round(r * 2); x.drawImage(falloffAt(shape, rgb, d), Math.round(L.x - r), Math.round(L.y - r)); return; }
  x.drawImage(falloff(shape, rgb), L.x - r, L.y - r, r * 2, r * 2);
}

// The light pass for view v (world rect { x, y, w, h }, name: whose view): darks and lights as
// systems/lighting.js resolved them (each light with its strength now: L.now, its size now: L.size, its field).
export function drawLighting(c, v, name, darks, lights) {
  if (!hasDom()) return;
  if (darks.length) {
    const k = light() ? 0.5 : 1, { cv, x } = viewCanvas('shade:' + name, v, k), was = c.imageSmoothingEnabled;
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
    c.imageSmoothingEnabled = k < 1;
    c.drawImage(cv, v.x, v.y, cv.width / k, cv.height / k);
    c.imageSmoothingEnabled = was;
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

// Roadmap 179: the shadows on the ground for view v (systems/castshadows.js decides them). items: casters { x, y, w,
// pool (how dark its pool, 0: none, painted into the map's picture already), casts [{ ux, uy (away from the light),
// len, a }], still, sw, sh }. Every shadow is a soft sprite stretched (one image each), laid on one canvas and then
// over the world, so where shadows cross they darken together once; a still caster's own body is wiped clear of it.
// A thrown shadow's sprite: darkest at its foot (the left edge, rounded behind it), fading out to its far end along
// SHADOW.along, and across it by SHADOW.across. Drawn once.
let castSprite = null;
function castOf() {
  if (castSprite) return castSprite;
  const W = 64, H = 32, cv = canvas(W, H), g = cv.getContext('2d'), img = g.createImageData(W, H), foot = 0.12;
  for (let j = 0; j < H; j++) {
    const v = Math.abs((j + 0.5) / H * 2 - 1);
    for (let i = 0; i < W; i++) {
      const u = (i + 0.5) / W, back = u < foot ? Math.sqrt(Math.max(0, 1 - ((foot - u) / foot) ** 2 - v * v)) : 1;   // the round heel
      const along = strengthAt(SHADOW.along, Math.max(0, u - foot) / (1 - foot)), across = strengthAt(SHADOW.across, v / (u < foot ? 1 : 1 - 0.35 * (u - foot)));
      img.data[(j * W + i) * 4 + 3] = Math.round(255 * along * across * back);
    }
  }
  g.putImageData(img, 0, 0);
  return (castSprite = cv);
}
// Lays shadows `items` into x (drawing in world px), as described above.
function layShadows(x, items, ox, oy) {
  const round = falloff(SHADOW.round), shape = castOf();
  let wipe = false;
  for (const s of items) {
    if (s.pool > 0.004) {
      const pw = s.w * SHADOW.wide, ph = Math.max(2, s.w * SHADOW.flat);
      x.globalAlpha = Math.min(1, s.pool);
      x.drawImage(round, s.x - pw / 2, s.y - ph / 2, pw, ph);
    }
    for (const k of s.casts) {
      // The sprite's left edge on the feet, its length along the way from the light; its heel a little behind them.
      const heel = k.len * 0.12;
      x.globalAlpha = Math.min(1, k.a);
      x.setTransform(k.ux * k.len, k.uy * k.len, -k.uy * s.w, k.ux * s.w, s.x - k.ux * heel - ox, s.y - k.uy * heel - oy);
      x.drawImage(shape, 0, -0.5, 1, 1);
      x.setTransform(1, 0, 0, 1, -ox, -oy);
    }
    if (s.still && s.casts.length) wipe = true;
  }
  if (!wipe) return;
  const solid = falloff(SHADOW.solid);
  x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1;
  for (const s of items) if (s.still && s.casts.length) x.drawImage(solid, s.x - s.sw / 2, s.y + 2 - s.sh, s.sw, s.sh);
  x.globalCompositeOperation = 'source-over';
}
// The shadows for view v: `baked` (a map's canvas of what never changes, bakeShadows) first, then items. Items with
// no thrown shadow (pools only, the usual by day) go straight onto the world; otherwise onto one canvas first.
export function drawShadows(c, v, name, items, baked = null) {
  if (!hasDom()) return;
  if (baked) {
    const x0 = Math.max(0, Math.floor(v.x)), y0 = Math.max(0, Math.floor(v.y)), w = Math.min(baked.width - x0, Math.ceil(v.w) + 1), h = Math.min(baked.height - y0, Math.ceil(v.h) + 1);
    if (w > 0 && h > 0) c.drawImage(baked, x0, y0, w, h, x0, y0, w, h);
  }
  if (!items.length) return;
  if (!items.some((s) => s.casts.length)) {
    c.save(); c.imageSmoothingEnabled = true;
    layShadows(c, items, 0, 0);
    c.restore();
    return;
  }
  const { cv, x } = viewCanvas('shadows:' + name, v);
  clearView(x, v);
  layShadows(x, items, v.x, v.y);
  c.drawImage(cv, v.x, v.y);
}
// The shadows that never change on a map (still casters, lights that never move), on a canvas as large as it.
export function bakeShadows(w, h, items) {
  if (!hasDom()) return null;
  const cv = canvas(w, h), x = cv.getContext('2d');
  x.imageSmoothingEnabled = true;
  layShadows(x, items, 0, 0);
  return cv;
}
// The pool under a caster painted into a map's picture (render/renderer.js paint), as drawShadows lays one.
export function drawPool(g, s) {
  if (!hasDom()) return;
  const pw = s.w * SHADOW.wide, ph = Math.max(2, s.w * SHADOW.flat);
  g.save(); g.globalAlpha = Math.min(1, SHADOW.pool * (s.a ?? 1)); g.imageSmoothingEnabled = true;
  g.drawImage(falloff(SHADOW.round), s.x - pw / 2, s.y - ph / 2, pw, ph);
  g.restore();
}
