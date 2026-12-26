// 313: what is built into the farmhouse, as the same pieces the neighbours' rooms are furnished with (data/interiors.js
// PIECES, drawn by render/interiors.js drawPiece), so a piece redrawn there is redrawn here too. Read from the house's grid
// (data/maps.js houseGrid): the tiles say what is solid and what Use does, and a fitting never stands off its own tiles.
// The bed (render/tiles.js drawBed) and the phone are painted with the room.
import { TILE } from './tiles.js';

const one = (k, more) => (x, y) => [{ k, x, y, w: 1, h: 1, ...more }];
// Each: the pieces of a block of one tile, w x h with its corner at x, y (first: the first such block in the house). single: every tile is a block of its own.
const FITTINGS = {
  // (a kind that reaches further up the wall than its tile has its height in REACH, below)
  // the icebox at the left end of the kitchen, then worktops: any of them opens it
  [TILE.fridge]: { of: (x, y, w, h, first) => (first
    ? [...one('icebox')(x, y), ...(w > 1 ? [{ k: 'counter', x: x + 1, y, w: w - 1, h: 1, top: ['bread', 'jar'] }] : [])]
    : [{ k: 'counter', x, y, w, h: 1, top: ['teapot', 'onions'] }]) },
  [TILE.stove]: { of: one('stove', { top: ['kettle'] }) },
  [TILE.catalogue]: { of: one('lectern') },
  [TILE.crib]: { of: one('crib') },
  [TILE.casks]: { single: true, of: one('cask') },
  [TILE.atticLadder]: { of: (x, y) => [{ k: 'ladder', x, y: y - 1, w: 1, h: 2, wall: true }] },
  // the long table, its chairs drawn in under both long sides
  [TILE.diningTable]: { of: (x, y, w, h) => [
    ...Array.from({ length: w }, (_, i) => ({ k: 'chair', x: x + i, y: y - 0.25, w: 1, h: 1, dir: 'down' })),
    { k: 'table', x, y, w, h: h - 0.25, top: ['plate', 'candle', 'vase', 'candle', 'plate'], cloth: '#b5452f' },
    ...Array.from({ length: w }, (_, i) => ({ k: 'chair', x: x + i, y: y + h - 1, w: 1, h: 1, dir: 'up' })),
  ] },
};

export function houseFittings(grid) {
  const out = [], seen = new Set(), met = new Set(), is = (x, y, t) => grid[y]?.[x] === t && !seen.has(`${x},${y}`);
  grid.forEach((row, y) => row.forEach((t, x) => {
    const F = FITTINGS[t];
    if (!F || !is(x, y, t) || (t === TILE.atticLadder && grid[y + 1]?.[x] === TILE.outside)) return;   // the attic's own hatch is not a ladder up
    let w = 1, h = 1;
    if (!F.single) { while (is(x + w, y, t)) w++; while (is(x, y + h, t)) h++; }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) seen.add(`${x + i},${y + j}`);
    out.push(...F.of(x, y, w, h, !met.has(t)));
    met.add(t);
  }));
  return out;
}

// How many px higher something hung on the wall at x, y is drawn, to clear what is built in under it.
const REACH = { [TILE.fridge]: 8, [TILE.stove]: 14, [TILE.catalogue]: 4 };
export const hungOver = (grid, x, y) => REACH[grid[y + 1]?.[x]] || 0;
