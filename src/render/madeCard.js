// 299: the card over a machine: a small paper card with the picture of what is inside, its tail on the machine's top.
import { ITEM_KIND } from '../data/bag.js';
import { iconCanvas } from './itemIcons.js';
import { r } from './pixel.js';

export const CARD = { w: 18, h: 18, tail: 2 };   // a 16 px picture in a one-pixel edge
let paper = null;   // the empty card, drawn once
function card() {
  if (paper) return paper;
  paper = document.createElement('canvas'); paper.width = CARD.w; paper.height = CARD.h + CARD.tail;
  const g = paper.getContext('2d'), edge = '#6e4626', face = '#fffbe8';
  r(g, 3, 0, 12, 18, edge); r(g, 1, 1, 16, 16, edge); r(g, 0, 3, 18, 12, edge);   // rounded corners
  r(g, 3, 1, 12, 16, face); r(g, 1, 3, 16, 12, face); r(g, 2, 2, 14, 14, face); r(g, 3, 16, 12, 1, '#e6d6b4');
  r(g, 7, 17, 4, 1, edge); r(g, 8, 17, 2, 1, face); r(g, 8, 18, 2, 1, edge);
  return paper;
}
// cx: the machine's middle; bottom: its top, where the tail points. a: how solid.
export function drawMadeCard(c, cx, bottom, item, a = 1) {
  const x = cx - CARD.w / 2, y = bottom - CARD.h - CARD.tail, was = c.globalAlpha;
  c.globalAlpha = was * a;
  c.drawImage(card(), x, y);
  c.drawImage(iconCanvas(item, item.startsWith('seed:') ? 'seed' : ITEM_KIND[item]), x + 1, y + 1);
  c.globalAlpha = was;
}
