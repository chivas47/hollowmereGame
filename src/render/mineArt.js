// v380 (roadmap 121d): the mine's drawn overlays, moved out of systems/ (ARCHITECTURE: art in render/): the sign over
// a marked ladder (systems/floors.js). (A dark floor's dark is the lighting engine's: systems/mine.js.)
import { r } from './pixel.js';

// A board on a post over (x, y) (the ladder's top middle), its icon drawn half as big again, and a small gold chest
// in its corner when the floor it leads to ends in one.
export function drawSign(c, x, y, icon, reward) {
  r(c, x - 7, y - 7, 14, 12, '#3a2c1e'); r(c, x - 6, y - 6, 12, 10, 'rgba(20,16,12,.92)'); r(c, x, y + 5, 1, 4, '#3a2c1e');
  c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.translate(-x, -y);
  icon(c, x, y + 1);
  c.restore();
  if (reward) { r(c, x + 4, y - 9, 4, 4, '#e9c46a'); r(c, x + 5, y - 8, 1, 1, '#fff3c4'); r(c, x + 4, y - 9, 4, 1, '#c89a3a'); }
}
// An icon drawn half as big again, about (x, y) (the key over its bearer).
export function drawBig(c, x, y, icon) { c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.translate(-x, -y); icon(c, x, y); c.restore(); }
// The sign for a landmark or a lair below: a gold star.
export const STAR = (c, x, y) => { r(c, x - 1, y - 3, 2, 6, '#ffe08a'); r(c, x - 3, y - 1, 6, 2, '#ffe08a'); };
