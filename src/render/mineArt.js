// v380 (roadmap 121d): the mine's drawn overlays, moved out of systems/ (ARCHITECTURE: art in render/): the sign over
// a marked ladder (systems/floors.js) and the darkness of a dark floor (systems/mine.js).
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

// A dark floor: nearly black over the view, with a soft hole of light round each light: [{ x, y, inner, outer }]
// in world pixels. shade: a canvas kept between frames; view: { x, y, w, h }. v393: fill, the veil's colour (smoke's grey).
export function drawDarkness(c, shade, view, lights, fill = 'rgba(4,3,8,.96)') {
  const x = shade.getContext('2d');
  if (shade.width !== Math.ceil(view.w) || shade.height !== Math.ceil(view.h)) { shade.width = Math.ceil(view.w); shade.height = Math.ceil(view.h); }
  x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, shade.width, shade.height);
  x.fillStyle = fill; x.fillRect(0, 0, shade.width, shade.height);
  x.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const px = l.x - view.x, py = l.y - view.y, gr = x.createRadialGradient(px, py, l.inner, px, py, l.outer);
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(px - l.outer, py - l.outer, l.outer * 2, l.outer * 2);
  }
  c.drawImage(shade, view.x, view.y);
}
