// 304: the falls (data/falls.js): the water's two sheets sliding behind the rock's gap, the rock, the foam where it lands.
// Seven images a frame at most. Until the sheets have loaded the island's rock and plain blue stand in.
import { T } from '../core/constants.js';
import { light } from '../core/pace.js';
import { ROCKS, ROCK_SHEET as R, WATER_SHEET as W } from '../data/falls.js';
import { ready, sheet } from './sheets.js';
import { r } from './pixel.js';
import { drawIsleCliff, CLIFF_GAP } from './isle.js';

// A column of the water sheet (n), slid `by` px down, over h px from (x, y): it runs on from its foot to its top.
function slide(c, img, n, x, y, h, by) {
  const at = Math.floor(by) % W.h;
  for (let a = 0, from = (W.h - at) % W.h; a < h; from = 0) {
    const tall = Math.min(W.h - from, h - a);
    c.drawImage(img, n * W.w, from, W.w, tall, x, y + a, W.w, tall);
    a += tall;
  }
}
// f: one of WATERFALLS; season; t: seconds.
export function drawFalls(c, f, season, t) {
  const K = ROCKS[f.rock], X = f.x * T, Y = f.y * T, cold = season === 'Winter' && f.rock !== 'isle' ? 1 : 0, wet = ready(W.sheet);
  if (wet) W.speed.forEach((s, i) => slide(c, sheet(W.sheet).img, cold * 2 + i, X, Y, K.drop, t * s));
  else r(c, X, Y, f.w * T, K.drop, cold ? '#a4c3da' : '#4a8bbb');
  if (K.row === undefined || !ready(R.sheet)) drawIsleCliff(c, X - CLIFF_GAP, Y);
  else c.drawImage(sheet(R.sheet).img, Math.max(0, R.seasons.indexOf(season)) * R.w, K.row * R.h, R.w, R.h, X - K.gap, Y, R.w, R.h);
  if (!wet) return;
  const F = W.foam, n = light() ? 0 : Math.floor(t * F.rate) % F.frames;
  c.drawImage(sheet(W.sheet).img, n * F.w, F.y + cold * F.h, F.w, F.h, X + (f.w * T - F.w) / 2, Y + K.drop - F.up, F.w, F.h);
}
