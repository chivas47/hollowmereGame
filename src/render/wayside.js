// 419: the small things that stand by the ways, from wayside.png (data/sprites.js WAYSIDE_SHEET, painted over at will):
// signposts and notices (systems/signs.js), fallen trunks (systems/shortcuts.js) and what the neighbours left lying
// about (systems/vignettes.js). Each of those keeps a plain drawing in code for until the sheet has loaded.
import { WAYSIDE_SHEET as W } from '../data/sprites.js';
import { T } from '../core/constants.js';
import { ready, sheet } from './sheets.js';

// Draws it on the tile whose top left is (x, y); false if it is not on the sheet or the sheet has not loaded.
export function drawWayside(c, name, x, y, snow = false) {
  const col = W.order.indexOf(name);
  if (col < 0 || !ready(W.sheet)) return false;
  c.drawImage(sheet(W.sheet).img, col * W.w, snow ? W.h : 0, W.w, W.h, x - (W.w - T) / 2, y + T - W.h, W.w, W.h);
  return true;
}
// Its shadow (data/casters.js), from its size on the sheet.
export function waysideCaster(name, x, y) {
  const [w, h] = W.stands[name] || [10, 12];
  return { x: x + T / 2, y: y + 14, w, h, a: 1 };
}
