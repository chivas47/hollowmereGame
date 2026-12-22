// v126: the controller's pure parts (ui/gamepad.js reads the pad and the page): which way a stick points,
// and which button to move to in a menu. No DOM here, so tests/ can check them.

// The directions a stick at (x, y) points (y down is positive, as the Gamepad API gives it).
export function stickDirs(x, y, dead) {
  return { left: x < -dead, right: x > dead, up: y < -dead, down: y > dead };
}

// 207: the ways a thumb at (x, y) from the d-pad's centre walks: one way in each arrow's direction, two in the
// corners between (45 degrees each), none in the middle (dead, in the same units).
export function thumbDirs(x, y, dead) {
  if (Math.hypot(x, y) < dead) return [];
  const k = Math.tan(Math.PI / 8), ax = Math.abs(x), ay = Math.abs(y), out = [];
  if (ay > ax * k) out.push(y < 0 ? 'up' : 'down');
  if (ax > ay * k) out.push(x < 0 ? 'left' : 'right');
  return out;
}

// 180k: whether a stick at (x, y) is pushed far enough to run (its length, so a diagonal counts like a straight push).
export const stickRun = (x, y, full) => Math.hypot(x, y) >= full;

// From `from`, the index in `list` to move to going `dir`, or -1. Each is a centre {x, y}, or (v400) a box
// {x, y, w, h} with x, y its centre. v400: measured as the CSS Spatial Navigation spec does: the gap between the two
// boxes' edges along the way you move, plus the gap across it (none when they overlap: in the beam) times a weight,
// 30 going left or right (rows line up in a menu) and 2 going up or down. So a slot straight across in the next
// column beats a tab only up and to the side, and a slot just up and across beats a far tab in line. A centre is a
// box of no size (the menus before v400, and the tests).
export function nextInDirection(from, list, dir) {
  const horiz = dir === 'left' || dir === 'right', sign = dir === 'right' || dir === 'down' ? 1 : -1;
  const edges = (p) => ({ x0: p.x - (p.w || 0) / 2, x1: p.x + (p.w || 0) / 2, y0: p.y - (p.h || 0) / 2, y1: p.y + (p.h || 0) / 2 });
  const f = edges(from);
  let best = -1, score = Infinity;
  list.forEach((p, i) => {
    if (((horiz ? p.x - from.x : p.y - from.y) * sign) <= 2) return;   // not that way
    const e = edges(p);
    const along = Math.max(0, horiz ? (sign > 0 ? e.x0 - f.x1 : f.x0 - e.x1) : (sign > 0 ? e.y0 - f.y1 : f.y0 - e.y1));
    const across = horiz ? Math.max(0, e.y0 - f.y1, f.y0 - e.y1) : Math.max(0, e.x0 - f.x1, f.x0 - e.x1);
    const s = along + across * (horiz ? 30 : 2);
    if (s < score) { score = s; best = i; }
  });
  return best;
}
