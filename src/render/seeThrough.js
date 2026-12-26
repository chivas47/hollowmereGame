// 304: a tree by itself turns see-through while somebody stands behind it: the maps' lone trees (systems/growth.js), the
// farm's alders and old trees (systems/clearing.js) and its fruit trees (systems/trees.js). Systems say who a tree must not
// hide with addBehind(fn), fn() -> [{ x, y }] (feet, world px) on the map being drawn.
import { SEE_THROUGH } from '../data/caveHeight.js';

const sources = [];
export const addBehind = (fn) => sources.push(fn);
export const isBehind = (list, x0, x1, foot, tall) => list.some((f) => f.x > x0 && f.x < x1 && f.y < foot - 2 && f.y > foot - tall);
// Draws it see-through when one of those is behind it: x0..x1 its sides, foot its lowest row, tall its height.
export function over(c, x0, x1, foot, tall, draw) {
  const hid = isBehind(sources.flatMap((fn) => fn()), x0, x1, foot, tall);
  c.save(); if (hid) c.globalAlpha *= SEE_THROUGH; draw(); c.restore();
}
