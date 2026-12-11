// Roadmap 164: the light of what glows in a cave (data/caveMood.js LIGHTS): a coloured glow added over the floor, and
// a hole lifted in the ring of dark. Each light is one soft sprite drawn to its size, so a lava field of fifty lights
// costs fifty image draws a frame, not fifty gradients.
import { flicker } from '../data/caveMood.js';

const sprites = new Map();   // rgb -> a 64 px canvas, the colour fading out from its middle
function sprite(rgb) {
  let s = sprites.get(rgb);
  if (s || typeof document === 'undefined') return s;
  s = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
  const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.35, `rgba(${rgb},0.55)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  sprites.set(rgb, s);
  return s;
}
const near = (L, v, r) => L.x > v.x - r && L.x < v.x + v.w + r && L.y > v.y - r && L.y < v.y + v.h + r;

// The glow of each light in view v, added onto c (world pixels). t: seconds; dim: 0 to 1 (under the sky, 0.35).
export function drawGlows(c, lights, v, t, dim = 1) {
  if (!lights.length) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const L of lights) {
    if (!near(L, v, L.r)) continue;
    const s = sprite(L.rgb); if (!s) break;
    c.globalAlpha = L.a * flicker(L, t) * dim;
    c.drawImage(s, L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
    if (L.beam) c.drawImage(s, L.x - L.r * 0.45, L.y - L.r * 3.4, L.r * 0.9, L.r * 3.6);   // roadmap 168: a shaft from above, down to its pool
  }
  c.restore();
}
// Lifts the dark round each light on x, a canvas laid over view v (its 0, 0 at v.x, v.y): a light's cut is how much
// it lifts at its heart; it reaches half again as far as its glow.
export function cutDark(x, lights, v, t) {
  const s = sprite('255,255,255'); if (!s) return;
  x.save(); x.globalCompositeOperation = 'destination-out';
  for (const L of lights) {
    if (!L.cut) continue;
    const r = L.r * 1.5;
    if (!near(L, v, r)) continue;
    x.globalAlpha = Math.min(1, L.cut * flicker(L, t));
    x.drawImage(s, L.x - v.x - r, L.y - v.y - r, r * 2, r * 2);
  }
  x.restore();
}
