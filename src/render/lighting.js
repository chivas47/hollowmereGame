// The lighting engine's drawing (systems/lighting.js decides what is dark and lit; data/lighting.js holds the
// shapes). One shade per view, as large as the view: each dark fills it, each light's cut is lifted out of it, then
// it is laid over the world and each light's glow added on top. Every falloff is a sprite drawn once and stretched,
// so a frame draws images, never gradients. A light whose walls cast shadows is clipped to the area it reaches; one
// that never moves keeps that clipped stamp, so a field of shadowed lights costs one image each a frame.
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

// Shadowed stamps of lights that never move: key -> { cut, glow, px }, least recently used first.
const stamps = new Map();
let stampPx = 0;
export function dropStamps() { stamps.clear(); stampPx = 0; }
function stampOf(L, key, region) {
  let s = stamps.get(key);
  if (s) { stamps.delete(key); stamps.set(key, s); return s; }
  // Laid on whole pixels, so a light at its own size is copied, not resampled.
  const ox = Math.floor(L.x - L.reach), oy = Math.floor(L.y - L.reach), w = Math.ceil(L.x + L.reach) - ox, h = Math.ceil(L.y + L.reach) - oy;
  const make = (shape, rgb, r) => {
    const cv = canvas(w, h), x = cv.getContext('2d');
    x.translate(-ox, -oy); x.clip(region);
    x.drawImage(falloff(shape, rgb), L.x - r, L.y - r, r * 2, r * 2);
    return cv;
  };
  s = { cut: L.cut > 0 ? make(L.shape, '0,0,0', L.r) : null, glow: L.glow ? make(L.glow.shape || L.shape, L.glow.rgb, L.glow.r ?? L.r) : null, ox, oy, w, h, px: 0 };
  s.px = w * h * ((s.cut ? 1 : 0) + (s.glow ? 1 : 0));
  stamps.set(key, s); stampPx += s.px;
  while (stampPx > STAMP_BUDGET && stamps.size > 1) { const [k, o] = stamps.entries().next().value; stamps.delete(k); stampPx -= o.px; }
  return s;
}

// One light's cut (into the shade x) or glow (onto the world c): its falloff, at strength a and size k, inside its
// region when walls stop it.
function put(x, L, which, a, k) {
  if (a <= 0.004) return;
  const r = (which === 'cut' ? L.r : L.glow.r ?? L.r) * k, shape = which === 'cut' ? L.shape : L.glow.shape || L.shape;
  x.globalAlpha = Math.min(1, a);
  if (L.region && L.stampKey) {
    const s = stampOf(L, L.stampKey, L.region), img = s[which];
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
  if (L.region) { x.save(); x.clip(L.region); }
  x.drawImage(falloff(shape, which === 'cut' ? '0,0,0' : L.glow.rgb), L.x - r, L.y - r, r * 2, r * 2);
  if (L.region) x.restore();
}

// The light pass for view v (world rect { x, y, w, h }, name: whose view): darks and lights as
// systems/lighting.js resolved them (each light with its strength now: L.now, its size now: L.size, its region).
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

// The sun's shadows in view v: each caster { x, y (its feet), w, h } throws a soft shadow along (dx, dy) per px of
// its height, straight onto the world (an extra canvas to stop crossing shadows darkening twice cost more than every
// shadow together, for a difference too small to see at this alpha).
const BLOB = [[0, 1], [0.6, 1], [1, 0]];
export function drawCasts(c, v, casters, sun) {
  if (!hasDom() || !casters.length) return;
  const ang = Math.atan2(sun.dy, sun.dx), per = Math.hypot(sun.dx, sun.dy), cos = Math.cos(ang), sin = Math.sin(ang), blob = falloff(BLOB);
  c.save();
  c.globalAlpha = sun.alpha; c.imageSmoothingEnabled = true;
  for (const k of casters) {
    const len = Math.max(k.w * 0.6, per * k.h), reach = len + k.w;
    if (k.x + reach < v.x || k.x - reach > v.x + v.w || k.y + reach < v.y || k.y - reach > v.y + v.h) continue;
    c.save();
    c.transform(cos, sin, -sin, cos, k.x, k.y);   // along the sun's line from the feet
    c.drawImage(blob, -k.w * 0.25, -k.w * 0.32, len + k.w * 0.25, k.w * 0.64);
    c.restore();
  }
  c.restore();
}
