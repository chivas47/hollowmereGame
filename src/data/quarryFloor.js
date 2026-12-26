// Roadmap 315: the quarry's floor is one picture, laid under everything on the map with `floor: 'quarry'` (data/maps.js):
// paint over it (art/README.md, "The quarry's floor") and the game shows it; no shape or rule comes from it. bare, snow:
// the row each starts at. Until it has loaded, the terrain sheet's quarry stone shows.
// 317: a map with quarry stone in patches (a farm layout's) shows the same picture in each of them, inside the terrain
// sheet's own edge. starts: the tile of the picture that a patch's top left tile shows, the first patch the first, and
// so on round; rocks: which rocks stand there (data/caveMood.js OPEN_ROCKS).
import { TILE } from './tiles.js';

export const FLOORS = {
  quarry: { sheet: 'quarry-floor', w: 384, h: 256, bare: 0, snow: 256, starts: [[1, 1], [7, 1]], rocks: 'quarry' },
};

// The patches of quarry stone in a fresh grid, top to bottom: [{ floor, x, y, w, h, from: [x, y] }], as { list, at }: at the
// patch by "x,y". Read before anything is set down on it, so a rock or a chest never changes the ground under it. A
// boulder of the layout's with stone at its side stands on stone (systems/clearing.js settleLand).
export function stonePatches(grid, floor = 'quarry') {
  const F = FLOORS[floor], at = new Map(), list = [], SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const stone = (x, y) => grid[y]?.[x] === TILE.stoneFloor;
  const mine = (x, y) => stone(x, y) || (grid[y]?.[x] === TILE.rock && SIDES.some(([a, b]) => stone(x + a, y + b)));
  grid.forEach((row, y0) => row.forEach((_, x0) => {
    if (!mine(x0, y0) || at.has(`${x0},${y0}`)) return;
    const p = { floor }, todo = [[x0, y0]]; let x1 = x0, y1 = y0, x2 = x0, y2 = y0;
    at.set(`${x0},${y0}`, p);
    for (const [x, y] of todo) {
      x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y);
      for (const [a, b] of SIDES) { const k = `${x + a},${y + b}`; if (mine(x + a, y + b) && !at.has(k)) { at.set(k, p); todo.push([x + a, y + b]); } }
    }
    list.push(Object.assign(p, { x: x1, y: y1, w: x2 - x1 + 1, h: y2 - y1 + 1, from: F.starts[list.length % F.starts.length] }));
  }));
  return { list, at };
}
