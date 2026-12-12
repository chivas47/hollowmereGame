// 97c: what the catacombs draw over their ground each frame (systems/catacombs.js calls these; the ossuary's dark is
// the lighting engine's): lit sconces' flames, the spike plates' spikes while up, floor that has fallen away, and
// the Gravewarden's health bar.
import { T } from '../core/constants.js';
import { r } from './pixel.js';

// A lit sconce or brazier's flame, flickering (drawn over the tile's iron).
export function drawFlame(c, x, y, now, big = false) {
  const X = x * T, Y = y * T, f = Math.floor(now * 10 + x * 3) % 3, s = big ? 1.5 : 1, cx = X + 8, top = Y + (big ? 1 : 3);
  r(c, cx - 2 * s, top + 4 - f, 4 * s, 5 + f, '#e9862a');
  r(c, cx - 1 * s, top + 2 - f, 2 * s, 5 + f, '#ffd25a');
  r(c, cx - 0.5, top + 5, 1, 2, '#fff1b8');
}

// Spikes up: a row of iron points on each plate in `tiles` that is up now.
export function drawSpikes(c, tiles, up) {
  for (const [x, y] of tiles) {
    if (!up(x)) continue;
    const X = x * T, Y = y * T;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const px = X + 2 + i * 4, py = Y + 4 + j * 6;
      r(c, px, py, 2, 4, '#a8a49c'); r(c, px, py, 1, 4, '#d8d4cc'); r(c, px, py + 4, 2, 1, '#3a393f');
    }
  }
}

// Floor that fell away: the pit's black where cracked floor was; floor about to go shakes its cracks.
export function drawGallery(c, fallen, cracking, now) {
  for (const k of fallen) {
    const [x, y] = k.split(',').map(Number), X = x * T, Y = y * T;
    r(c, X, Y, T, T, '#07060b'); r(c, X, Y, T, 2, '#2a2620');
  }
  for (const [k, t] of cracking) {
    const [x, y] = k.split(',').map(Number), X = x * T + (Math.floor(now * 40) % 2 ? 1 : 0), Y = y * T;
    r(c, X + 3, Y + 4, 6, 1, '#1a1612'); r(c, X + 8, Y + 5, 1, 6, '#1a1612'); r(c, X + 5, Y + 10, 7, 1, '#1a1612');
    if (t < 0.2) r(c, X + 2, Y + 2, 12, 12, 'rgba(0,0,0,.35)');
  }
}
