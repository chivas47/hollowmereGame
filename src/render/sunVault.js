// Roadmap 278: the rooms of data/dunesLand.js ROOMS: a cave whose floor and wall faces are painted pictures
// (assets/sprites/dunes-vault.png, art/README.md "The Sun Vault") laid over the map's background. A tile's art reads only
// the eight round it, so one changed in place is painted again with its neighbours alone (render/renderer.js patch).
import { T } from '../core/constants.js';
import { ROOMS } from '../data/dunesLand.js';
import { MAPS } from '../data/maps.js';
import { TILE } from '../data/tiles.js';
import { ready, sheet } from './sheets.js';

const SIDES = [[0, -1], [0, 1], [-1, 0], [1, 0]], CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
// The pieces of border on floor tile (x, y): [{ n (which), x0, y0, x1, y1 (the part of the tile it is drawn on) }].
export function edgesAt(wall, x, y, lap) {
  const [N, S, W, E] = SIDES.map(([a, b]) => wall(x + a, y + b)), out = [];
  const x0 = W ? lap : 0, x1 = E ? T - lap : T, y0 = N ? lap : 0, y1 = S ? T - lap : T;
  [N, S].forEach((on, i) => { if (on) out.push({ n: i, x0, y0: 0, x1, y1: T }); });
  [W, E].forEach((on, i) => { if (on) out.push({ n: 2 + i, x0: 0, y0, x1: T, y1 }); });
  CORNERS.forEach(([a, b], i) => { if (!(a < 0 ? W : E) && !(b < 0 ? N : S) && wall(x + a, y + b)) out.push({ n: 4 + i, x0: 0, y0: 0, x1: T, y1: T }); });
  return out;
}
// How the ground of mapId is laid, a tile at a time, or null: not such a room, or its picture has yet to load.
export function roomFloor(g, mapId) {
  const map = MAPS[mapId], R = ROOMS[map.theme];
  if (!R || !ready(R.sheet)) return null;
  const { img } = sheet(R.sheet), F = R.floor.size, M = R.medal, medals = R.medals[mapId] || [];
  const wall = (x, y) => (map.grid[y]?.[x] ?? TILE.caveWall) === TILE.caveWall;
  return (x, y) => {
    const X = x * T, Y = y * T;
    g.drawImage(img, X % F, Y % F, T, T, X, Y, T, T);
    for (const [mx, my] of medals) {
      const a = mx * T - M.size / 2, b = my * T - M.size / 2, l = Math.max(a, X), t = Math.max(b, Y), w = Math.min(a + M.size, X + T) - l, h = Math.min(b + M.size, Y + T) - t;
      if (w > 0 && h > 0) g.drawImage(img, M.x + l - a, M.y + t - b, w, h, l, t, w, h);
    }
    if (!wall(x, y)) for (const e of edgesAt(wall, x, y, R.edge.lap)) g.drawImage(img, R.edge.x + e.n * T + e.x0, R.edge.y + e.y0, e.x1 - e.x0, e.y1 - e.y0, X + e.x0, Y + e.y0, e.x1 - e.x0, e.y1 - e.y0);
  };
}
// The face of wall tile (x, y) over the floor south of it, as render/caveDecor.js drawWallFace; false: not such a room.
export function roomWall(g, theme, x, y, wall) {
  const R = ROOMS[theme];
  if (!R || !ready(R.sheet)) return false;
  const up = !wall(x, y + 1) ? 0 : !wall(x, y + 2) ? 1 : -1;   // tiles between this one and the foot of its face
  if (up < 0) return true;
  const foot = y + up, P = wall(x, foot - 1) ? R.wall.tall : R.wall.thin, top = (foot + 1) * T - P.h, from = Math.max(top, y * T), to = Math.min((foot + 1) * T, (y + 1) * T);
  if (to <= from) return true;
  g.drawImage(sheet(R.sheet).img, (x * T) % R.wall.w, P.y + from - top, T, to - from, x * T, from, T, to - from);
  g.fillStyle = 'rgba(20,10,6,.55)';
  if (!wall(x - 1, foot)) g.fillRect(x * T, from, 1, to - from);
  if (!wall(x + 1, foot)) g.fillRect(x * T + T - 1, from, 1, to - from);
  return true;
}
