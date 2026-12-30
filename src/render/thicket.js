// The dead trees and thick weeds of the Duskmarch (272; data/duskmarch.js): what stands is painted in
// assets/sprites/thicket.png (data/sprites.js THICKET_SHEET, tools/sprites/thicket.py) and drawn sorted with everyone by
// systems/duskmarch.js; the ground at its foot is a tile, copied to pieces.png by tools/sprites/dump_pieces.mjs.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { rng } from '../core/random.js';
import { sheet, ready } from './sheets.js';
import { THICKET_SHEET } from '../data/sprites.js';
import { TILE } from '../data/tiles.js';

const KINDS = { [TILE.weeds]: THICKET_SHEET.names.filter((n) => n.startsWith('weeds')), [TILE.deadTree]: THICKET_SHEET.names.filter((n) => n.startsWith('dead')) };
export const THICKET = new Set(Object.keys(KINDS));
const roll = (x, y, s) => ((Math.imul(x * 374761 + y * 668265 + s, 1274126177) >>> 9) % 1000) / 1000;
// The picture of the weeds or dead tree at x, y (null: neither). Weeds grow in patches: most of those near each other are one kind.
export function thicketAt(t, x, y) {
  const list = KINDS[t];
  if (!list) return null;
  const patch = t === TILE.weeds && roll(x, y, 3) < 0.6;
  return list[Math.floor((patch ? roll(Math.floor((x + (y >> 1)) / 4), Math.floor(y / 3), 7) : roll(x, y, 11)) * list.length)];
}
export function drawThicket(c, x, y, name, snow) {
  const { w, h, dx, dy } = THICKET_SHEET;
  if (ready(THICKET_SHEET.sheet)) c.drawImage(sheet(THICKET_SHEET.sheet).img, THICKET_SHEET.names.indexOf(name) * w, snow ? h : 0, w, h, x * T - dx, y * T - dy, w, h);
}

// ---- the ground at their feet ----
const GRASS = ['#7a9c48', '#587838', '#3e572c'];
const ground = (seed, extra) => (g, x, y) => {
  const d = (a, b, w, h, c) => r(g, x * T + a, y * T + b, w, h, c), R = rng(seed);
  for (const [a, y, n] of [[4, 10, 8], [2, 11, 12], [1, 12, 14], [1, 13, 14], [3, 14, 10]]) d(a, y, n, 1, `rgba(40,30,22,${y === 10 || y === 14 ? 0.14 : 0.24})`);
  extra(d, R);
  for (let i = 0; i < 7; i++) d(R() * 15 | 0, 12 + (R() * 3 | 0), 1, 2, GRASS[i % 3]);
};
export const THICKET_ART = {
  [TILE.weeds]: ground(41, () => {}),
  [TILE.deadTree]: ground(57, (d, R) => { for (let i = 0; i < 6; i++) d(R() * 13 | 0, 9 + (R() * 6 | 0), 2, 1, ['#8a6a4c', '#6a4f3a', '#a5753f'][i % 3]); d(1, 14, 4, 1, '#6e6863'); d(12, 11, 3, 1, '#6e6863'); }),   // its last leaves, twigs it dropped
};
