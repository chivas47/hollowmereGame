// 184a: where the Use prompt sits, in world px, so it never covers a person. Above the tile you face, or above the
// head of whoever stands on it (a person is two tiles tall since 183f); under that tile instead when the box above
// would cover your own farmer (facing down, you stand right where it would go) or run off the top of the view;
// where neither side is clear, being seen wins over being clear.
// No DOM: ui/prompt.js measures the box and places it.
import { T } from '../core/constants.js';

export const GAP = 4;                    // world px between the box and what it labels
export const BODY = { w: 7, h: 28 };     // a farmer's box: w either side of x, h up from the feet

const overlaps = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

// tx, ty: the tile faced. figTop: the top of a person standing there (world y), or null. farmer: { x, y } (feet).
// w, h: the box's size in world px. view: { top, bottom } world rows on screen.
// Returns { x, y, below }: x the box's centre; y its bottom edge's anchor (above) or top edge's anchor (below).
export function promptSpot({ tx, ty, figTop = null, farmer, w, h, view }) {
  const x = (tx + 0.5) * T, top = figTop == null ? ty * T : Math.min(ty * T, figTop), bottom = (ty + 1) * T;
  const up = { x0: x - w / 2, x1: x + w / 2, y0: top - GAP - h, y1: top - GAP };
  const down = { x0: up.x0, x1: up.x1, y0: bottom + GAP, y1: bottom + GAP + h };
  const you = { x0: farmer.x - BODY.w, x1: farmer.x + BODY.w, y0: farmer.y - BODY.h, y1: farmer.y };
  const roomUp = up.y0 >= view.top, roomDown = down.y1 <= view.bottom;
  const upOk = roomUp && !overlaps(up, you), downOk = roomDown && !overlaps(down, you);
  // Seen beats clear: with no room above (the top rows) it goes under even over you, as before 184a.
  const below = !upOk && (downOk || (!roomUp && roomDown));
  return below ? { x, y: bottom, below } : { x, y: top, below };
}
