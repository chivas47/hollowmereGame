// The trees and undergrowth on the tree tiles of every outdoor map without palms (281), painted in assets/sprites/woods.png
// (data/sprites.js WOODS_SHEET, tools/sprites/woods.py) and drawn sorted with everyone by systems/growth.js. Which kinds
// grow where is data/woods.js; treeAt() says which stands on a tile: tall ones deep in, low ones where you walk past.
import { T } from '../core/constants.js';
import { r, rng } from './pixel.js';
import { sheet, ready } from './sheets.js';
import { WOODS_SHEET as W, SEASON_ROWS as ROWS } from '../data/sprites.js';
import { TILE } from '../data/tiles.js';
import { WOODS } from '../data/woods.js';

const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]], PLAIN = new Set([TILE.grass, TILE.sand]);
const roll = (x, y, s) => ((Math.imul(x * 374761 + y * 668265 + s, 1274126177) >>> 9) % 1000) / 1000;
const wild = (t) => t === undefined || t === TILE.tree;
export const mixOf = (mapId) => WOODS[mapId] || WOODS.village;
// Standing by itself: drawn alone, so it can turn see-through over a farmer behind it. A hedge never does.
export const loneTree = (map, mapId, x, y) => !mixOf(mapId).hedge && AROUND.filter(([a, b]) => wild(map.grid[y + b]?.[x + a])).length < 2;

// The tree on a tree tile: { size, name, dx }. How tall it may be depends on what its crown would cover: open ground right
// behind it, a low one; open ground two rows back or at its side, a middling one. The map's top edge counts as open, or
// only trunks would show there.
export function treeAt(map, mapId, x, y) {
  const mix = mixOf(mapId), at = (a, b) => map.grid[y + b]?.[x + a], tree = (a, b) => at(a, b) === TILE.tree || (y + b >= 0 && at(a, b) === undefined);
  const size = mix.hedge ? 'low'
    : loneTree(map, mapId, x, y) ? (PLAIN.has(at(0, -1)) && (PLAIN.has(at(0, -2)) || wild(at(0, -2))) ? 'lone' : 'low')
      : !tree(0, -1) ? 'low'
        : [-1, 0, 1].every((a) => tree(a, -1) && tree(a, -2)) && roll(x, y, 5) < 0.8 ? 'tall' : 'mid';
  if (mix.hedge && at(0, 1) === TILE.tree) return { size, name: mix.run, dx: 0 };
  const list = mix[size], stand = roll(x, y, 3) < 0.5;   // half of those near each other are one kind
  return { size, name: list[Math.floor((stand ? roll(x >> 2, y >> 2, 7) : roll(x, y, 11)) * list.length)], dx: mix.hedge ? 0 : Math.floor(roll(x, y, 13) * 5) - 2 };
}
const TOP = 36;   // the rows of a cell that lean in the wind
// A cell of a sheet laid out as woods.png (its tile at (dx, dy)), standing on the tile at X, Y (px): the woods', the farm's
// alders and fruit trees (render/sprites.js).
export function standCell(c, S, col, row, X, Y, lean = 0) {
  const { img } = sheet(S.sheet), sx = col * S.w, sy = row * S.h, x = X - S.dx, y = Y - S.dy;
  if (!lean) { c.drawImage(img, sx, sy, S.w, S.h, x, y, S.w, S.h); return; }
  c.drawImage(img, sx, sy + TOP, S.w, S.h - TOP, x, y + TOP, S.w, S.h - TOP);
  c.drawImage(img, sx, sy, S.w, TOP, x + lean, y, S.w, TOP);
}
// 304: a layout's old tree standing loose on the farm (systems/clearing.js), always the same kind on the same tile.
export const oldTreeAt = (x, y) => { const list = mixOf('farm').lone; return list[Math.floor(roll(x, y, 11) * list.length)]; };
export function drawOldTree(c, x, y, season, lean = 0) {
  if (ready(W.sheet)) standCell(c, W, W.names.indexOf(oldTreeAt(x, y)), ROWS[season], x * T, y * T, lean);
}
// lean: px its top is pushed by the wind.
export function drawTree(c, map, mapId, x, y, season, lean = 0) {
  if (!ready(W.sheet)) return;
  const { name, dx } = treeAt(map, mapId, x, y);
  standCell(c, W, W.names.indexOf(name), ROWS[season], x * T + dx, y * T, lean);
}

// The shade and litter on the ground of a wood, ragged where the open begins.
const LITTER = { Spring: ['#5e8d45', '#8a7a4c'], Summer: ['#547c38', '#7a6a42'], Autumn: ['#c8782e', '#a8582a', '#d8a040'], Winter: ['#ffffff', '#c3ced3'] };
const SHADE = { Winter: 'rgba(70,96,124,.24)' };
export function drawWoodFloor(g, map, x, y, season) {
  const R = rng(x * 57 + y * 911), X = x * T, Y = y * T, [right, left, down, up] = AROUND.map(([a, b]) => wild(map.grid[y + b]?.[x + a]));
  for (let j = 0; j < T; j += 2) {
    const a = left ? 0 : 1 + (R() * 4 | 0), b = right ? 0 : 1 + (R() * 4 | 0);
    if ((!up && j < 4) || (!down && j > 11 + R() * 4)) continue;
    r(g, X + a, Y + j, T - a - b, 2, SHADE[season] || 'rgba(18,40,26,.34)');
  }
  const L = LITTER[season];
  for (let i = 0; i < 5; i++) r(g, X + (R() * 14 | 0), Y + 2 + (R() * 12 | 0), 2, 1, L[i % L.length]);
}
