// Wind sway for sprites (v103): the sprite is copied in bands (data/atmosphere.js WIND) that move further the higher
// they are, so the trunk stays put and the crown leans.
import { stamped } from './stamp.js';

// How many px a part that moves m px at a full lean moves at this one (systems/wind.js lean()).
export const shiftOf = (l, m) => Math.round(Math.max(-0.5, Math.min(1, l)) * m);
// Draws fn(ctx) (a sprite drawn at its usual place) leaning by lean (about 0 to 1) inside the box X, Y, w, h.
// key: names its look, for a sprite that looks the same wherever it stands: each way it leans is then drawn once
// (render/stamp.js) and copied whole. 307: drawn anew into one scratch canvas for each tile, the graphics chip had to
// finish every one before the next could begin.
export function drawSwaying(c, X, Y, w, h, lean, bands, fn, key = null) {
  const shift = bands.map(([, , m]) => shiftOf(lean, m));
  if (shift.every((s) => s === 0)) return fn(c);
  const leaning = (g, x, y) => bands.forEach(([a, b], i) => {   // (x, y): where the box's corner goes
    const y0 = Math.round(a * h), y1 = Math.round(b * h);
    if (y1 <= y0) return;
    g.save(); g.beginPath(); g.rect(x + shift[i], y + y0, w, y1 - y0); g.clip();
    g.translate(x + shift[i] - X, y - Y); fn(g); g.restore();
  });
  if (!key) return leaning(c, X, Y);
  const out = Math.max(...shift.map(Math.abs));
  stamped(c, `${key}|${shift}`, X - out, Y, w + out * 2, h, (g, x, y) => leaning(g, x + out, y));
}
