// 189: the light a swing leaves, in whole pixels of a few flat tones like the rest of the art (before, smooth canvas
// curves, which blurred beside it). Everything is worked out per pixel in world space, so nothing is turned or scaled.
import { r } from './pixel.js';

const TURN = Math.PI * 2;
// A 4 x 4 ordered dither: 0 to 1 by where the pixel is, so a tail breaks up into a pattern instead of fading to grey.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

// Paints the box x0..x1, y0..y1 with tone(x, y) (a colour or null), a run of one colour in one rectangle.
export function plot(c, x0, y0, x1, y1, tone) {
  for (let y = Math.floor(y0); y <= y1; y++) {
    let from = 0, was = null;
    for (let x = Math.floor(x0); x <= x1 + 1; x++) {
      const now = x > x1 ? null : tone(x, y);
      if (now === was) continue;
      if (was) r(c, from, y, x - from, 1, was);
      from = x; was = now;
    }
  }
}

// A crescent about (cx, cy), its height squash of its width: from angle tail (a point) to tip (full width) in radians,
// clockwise when tip > tail, w px thick inside radius R. gone (0 to 1) breaks it up from the tail. cols: { core, mid, rim }.
export function crescent(c, { cx, cy, squash = 1, tail, tip, R, w, cols, gone = 0 }) {
  const span = Math.abs(tip - tail), dn = Math.sign(tip - tail) || 1, H = R * squash;
  if (span < 0.05) return;
  plot(c, cx - R - 1, cy - H - 1, cx + R + 1, cy + H + 1, (x, y) => {
    const u = x - cx, v = (y - cy) / squash, d = R - Math.hypot(u, v);
    if (d < -0.5 || d > w) return null;
    let along = ((Math.atan2(v, u) - tail) * dn) % TURN; if (along < 0) along += TURN;
    if (along > span) return null;
    const k = along / span, thick = w * Math.sin(k * Math.PI / 2);
    if (d > thick) return null;
    if (k - gone < dither(x, y) * 0.3) return null;
    return d < 1 || k < 0.25 ? cols.rim : d < thick * 0.55 ? cols.core : d < thick * 0.8 ? cols.mid : cols.rim;
  });
}

// A tongue of light from (x0, y0) along angle ang (radians), L px long and w across at its widest, halfway out, then to a point.
export function tongue(c, { x0, y0, ang, L, w, cols, gone = 0 }) {
  const cos = Math.cos(ang), sin = Math.sin(ang), x1 = x0 + cos * L, y1 = y0 + sin * L, m = w / 2 + 1;
  plot(c, Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m, (x, y) => {
    const u = (x - x0) * cos + (y - y0) * sin, v = Math.abs((y - y0) * cos - (x - x0) * sin), k = u / L;
    if (k < 0 || k > 1) return null;
    const half = w / 2 * (k < 0.55 ? k / 0.55 : 1 - ((k - 0.55) / 0.45) ** 1.4) + 0.3;
    if (v > half || k - gone < dither(x, y) * 0.5) return null;
    return v > half - 1 && half > 1.2 ? cols.rim : k < 0.4 ? cols.mid : cols.core;
  });
}

// A line of light len px long through (x, y) at angle ang, w px thick in the middle and pointed at both ends.
export function gash(c, { x, y, ang, len, w, cols }) {
  const cos = Math.cos(ang), sin = Math.sin(ang), h = len / 2;
  plot(c, x - Math.abs(cos) * h - w, y - Math.abs(sin) * h - w, x + Math.abs(cos) * h + w, y + Math.abs(sin) * h + w, (px, py) => {
    const u = Math.abs((px - x) * cos + (py - y) * sin) / h, v = Math.abs((py - y) * cos - (px - x) * sin);
    if (u > 1) return null;
    const half = Math.max(0.5, w / 2 * (1 - u * u));
    return v > half + 1.2 * (1 - u * u) ? null : v > half ? cols.rim : cols.core;
  });
}

// A blunt blow's burst: eight blunt rays thrown out from (x, y), long and short in turn, the middle hollowing as it
// spreads. k: 1 as it lands to 0 as it goes.
export function pow(c, { x, y, len, k, cols }) {
  const out = len * (1.15 - 0.45 * k), hollow = out * (1 - k) * 0.9;
  plot(c, x - out, y - out, x + out, y + out, (px, py) => {
    const u = px - x, v = py - y, d = Math.hypot(u, v);
    if (d < hollow) return null;
    const a = Math.atan2(v, u) / (Math.PI / 4), ray = Math.round(a), long = ray % 2 ? 0.72 : 1, off = Math.abs(a - ray) * d * Math.PI / 4;
    const L = out * long, half = (1 - d / L) * len * 0.42;
    if (d > L || off > half + 0.4) return null;
    return off > half - 0.7 || d > L * 0.75 ? cols.rim : cols.core;
  });
}
