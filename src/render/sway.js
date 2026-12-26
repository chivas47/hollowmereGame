// Wind sway for sprites (v103): the sprite is drawn once into a scratch canvas, then copied back in bands
// (data/atmosphere.js WIND) that move further the higher they are, so the trunk stays put and the crown leans.
import { shiftOf } from '../systems/wind.js';
import { onSheet } from './sheets.js';

// 307: a sprite's picture at rest, kept by key (what it is and how it looks, never where it stands), so a field of
// grass is copied from one picture. Drawn anew into one scratch canvas for each tile, the graphics chip had to finish
// every one before the next could begin. Forgotten when a sheet arrives, as it may have been drawn without it.
const rests = new Map(), MOST = 300;
onSheet(() => rests.clear());
let scratch = null;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
function restOf(key, X, Y, w, h, fn) {
  let cv = key && rests.get(key);
  if (cv) return cv;
  if (key) { if (rests.size >= MOST) rests.clear(); rests.set(key, (cv = canvas(w, h))); }
  else { if (!scratch || scratch.width < w || scratch.height < h) scratch = canvas(Math.max(64, w), Math.max(64, h)); cv = scratch; }
  const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
  g.translate(-X, -Y); fn(g); g.setTransform(1, 0, 0, 1, 0, 0);
  return cv;
}

// Draws fn(ctx) (a sprite drawn at its usual place) leaning by lean (about 0 to 1) inside the box X, Y, w, h.
// key: names its look, for a sprite that looks the same wherever it stands.
export function drawSwaying(c, X, Y, w, h, lean, bands, fn, key = null) {
  const shift = bands.map(([, , m]) => shiftOf(lean, m));
  if (shift.every((s) => s === 0)) return fn(c);
  const rest = restOf(key, X, Y, w, h, fn);
  bands.forEach(([a, b], i) => {
    const y0 = Math.round(a * h), y1 = Math.round(b * h);
    if (y1 > y0) c.drawImage(rest, 0, y0, w, y1 - y0, X + shift[i], Y + y0, w, y1 - y0);
  });
}
