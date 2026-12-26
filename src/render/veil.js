// 312: the dark between two maps, while the one you arrive on is still being painted (render/renderer.js arrive): the
// field dims a little each frame and clears as fast once you are there. A map painted ahead, as nearly all are, never
// shows it, and neither does a wait of a single frame.
const FALL = 0.16, LIFT = 0.2;   // seconds to go fully dark, and to clear
let dim = 0, waits = 0;
const cover = (c, a) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = a; c.fillStyle = '#000'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); };

// Over last frame's picture, which is still on the canvas: only as much more dark as this frame adds.
export function dimmer(c, dt) {
  if (++waits < 2 || dim >= 1) return;
  const to = Math.min(1, dim + dt / FALL);
  cover(c, 1 - (1 - to) / (1 - dim));
  dim = to;
}
export const veiled = () => dim > 0;   // 305: for the tools, which wait for the dark to clear before a picture
// Over a frame just drawn. Returns whether any dark is left to clear.
export function clearing(c, dt) {
  waits = 0;
  if (!dim) return false;
  dim = Math.max(0, dim - dt / LIFT);
  if (dim) cover(c, dim);
  return dim > 0;
}
