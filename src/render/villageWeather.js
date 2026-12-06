// 134j: the village in the weather, drawn (systems/villageWeather.js decides when).
import { r } from './pixel.js';

// A puddle on a path tile: a dark pool with a lighter rim of sky in it; ring: 0 to 1 of a raindrop's ripple, or null.
export function drawPuddle(c, X, Y, w, ring) {
  r(c, X + 2, Y, w - 4, 1, 'rgba(48,72,104,.6)');
  r(c, X, Y + 1, w, 3, 'rgba(48,72,104,.6)');
  r(c, X + 2, Y + 4, w - 4, 1, 'rgba(48,72,104,.6)');
  r(c, X + 2, Y + 1, Math.max(1, w - 6), 1, 'rgba(150,190,225,.75)');   // the sky in it
  r(c, X + w - 4, Y + 3, 2, 1, 'rgba(120,165,210,.6)');
  if (ring !== null) {
    const k = Math.round(ring * (w / 2 - 1)), cx = X + Math.floor(w / 2), a = (0.8 * (1 - ring)).toFixed(2);
    r(c, cx - k, Y + 1, 1, 3, `rgba(210,230,245,${a})`); r(c, cx + k, Y + 1, 1, 3, `rgba(210,230,245,${a})`);
  }
}

// Wooden shutters closed over a window's glass rect, a bar across them.
export function drawShutters(c, x, y, w, h) {
  r(c, x - 1, y - 1, w + 2, h + 2, '#3f2a18');
  r(c, x, y, w, h, '#7a5232');
  const mid = x + Math.floor(w / 2);
  r(c, mid, y, 1, h, '#4e3420');                          // the two leaves meet
  for (let j = y + 1; j < y + h; j += 2) r(c, x, j, w, 1, '#6a4428');   // slats
  r(c, x - 1, y + Math.floor(h / 2), w + 2, 1, '#2e2219');   // the bar
}
