// Roadmap 332 (find 207): a room's shell, from its sheets (tools/sprites/rooms.py): wallpapers and floors that run on for four tiles, the
// timber of the walls, and the shade the walls lay on the floor. What a tile is comes from the grid alone, so every home,
// shop and farm building, and the farmhouse whatever you build onto it, is drawn by the same rules. Tested without a page.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { ready, sheet } from './sheets.js';
import { TILE } from '../data/tiles.js';
import { roomAt } from '../data/interiors.js';
import { WALLPAPERS, FLOORS } from '../data/furniture.js';
import { DECOR_SHEETS, BEAMS_SHEET } from '../data/sprites.js';

const D = DECOR_SHEETS, B = BEAMS_SHEET, HALF = T / 2, NIGHT = '#14100c', SHADE = '24,10,16';
const WALLS = new Set([TILE.wall, TILE.phone, TILE.atticLadder]);   // the wall and what hangs on it
const isWall = (t) => WALLS.has(t), isRoom = (t) => !!t && !isWall(t) && t !== TILE.outside;
const at = (map, x, y) => map.grid[y]?.[x];

export const TOP = 0, LOWER = 1, UPPER = 2, END = 3;
// What you see of the wall at a tile: its top; its face (LOWER stands on the floor, UPPER is the row over it on a wall two
// rows high); or its END, where a wall between two rooms stops.
export function faceAt(map, x, y) {
  const t = (i, j) => at(map, x + i, y + j), nothing = (q) => !map.plan && (!q || q === TILE.outside);   // the farmhouse's north walls have nothing above them
  if (!isWall(t(0, 0))) return TOP;
  const beside = (j) => isWall(t(-1, j)) || isWall(t(1, j));
  if (isRoom(t(0, 1))) return !beside(0) && isWall(t(0, -1)) ? END : LOWER;
  if (!isWall(t(0, 1)) || !isRoom(t(0, 2)) || !beside(1) || !(isWall(t(0, -1)) || nothing(t(0, -1)))) return TOP;
  const high = (i) => isWall(t(i, 0)) && isWall(t(i, 1)) && !isRoom(t(i, -1));   // it is two rows high beside this too: not just where another wall runs into it
  return high(-1) || high(1) ? UPPER : TOP;
}
// Whether half a tile (counted in halves) of a wall's top is timber: only where it borders a room; behind that is the night.
export function timberAt(map, hx, hy) {
  const open = (a, b) => { const x = a >> 1, y = b >> 1; return isRoom(at(map, x, y)) || faceAt(map, x, y) !== TOP; };
  if (open(hx, hy)) return false;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (open(hx + a, hy + b)) return true;
  return false;
}
// 425: whether anything of a wall is painted at a world px: its face or its timber, not the night behind them.
export const shownAt = (map, px, py) => faceAt(map, Math.floor(px / T), Math.floor(py / T)) !== TOP || timberAt(map, Math.floor(px / HALF), Math.floor(py / HALF));
// The wallpaper and floor at a tile: its room's; a doorway takes a neighbour's; the farmhouse's are the farmer's (map.decor).
export function styleAt(map, x, y) {
  const room = (i, j) => (map.plan ? roomAt(map.plan, x + i, y + j) : null);
  const q = room(0, 0) || room(-1, 0) || room(1, 0) || room(0, -1) || room(0, 1);
  const wall = q ? q[4] : map.decor?.wall, floor = q ? q[5] : map.decor?.floor;
  return { wall: WALLPAPERS[wall] ? wall : 0, floor: FLOORS[floor] ? floor : 0 };
}

// All three are asked for at once, so none waits for another.
export const shellReady = () => [D.walls, D.floors, B.sheet].map(ready).every(Boolean);
const beam = (g, [sx, sy, w, h], X, Y) => g.drawImage(sheet(B.sheet).img, sx, sy, w, h, X, Y, w, h);

export function drawShell(g, x, y, map) {
  const X = x * T, Y = y * T, t = at(map, x, y), f = faceAt(map, x, y);
  if (f === END) beam(g, B.end, X, Y);
  else if (f !== TOP) drawFace(g, x, y, map, f);
  else if (isRoom(t)) drawFloor(g, x, y, map, t);
  else if (isWall(t) || isWall(at(map, x, y + 1))) drawTop(g, x, y, map);   // over the farmhouse's north walls too
  else r(g, X, Y, T, T, NIGHT);
}

function drawFace(g, x, y, map, f) {
  const X = x * T, Y = y * T, tall = f === UPPER || faceAt(map, x, y - 1) === UPPER;
  const sy = f === UPPER ? 0 : tall ? T : D.low;
  g.drawImage(sheet(D.walls).img, styleAt(map, x, y + (f === UPPER ? 2 : 1)).wall * D.size + X % D.size, sy, T, T, X, Y, T, T);
  if (isRoom(at(map, x - 1, y))) beam(g, B.postLeft, X, Y);
  else if (faceAt(map, x - 1, y) === TOP) r(g, X, Y, 2, T, 'rgba(20,8,14,.26)');   // the room's corner
  if (isRoom(at(map, x + 1, y))) beam(g, B.postRight, X + T - 3, Y);
  else if (faceAt(map, x + 1, y) === TOP) r(g, X + T - 2, Y, 2, T, 'rgba(20,8,14,.16)');
}

function drawFloor(g, x, y, map, t) {
  const X = x * T, Y = y * T, { floor } = styleAt(map, x, y);
  g.drawImage(sheet(D.floors).img, floor * D.size + X % D.size, Y % D.size, T, T, X, Y, T, T);
  if (t === TILE.exit) { beam(g, B.out, X, Y); return; }
  const other = (i, j) => { const q = at(map, x + i, y + j); return isRoom(q) && q !== TILE.exit && styleAt(map, x + i, y + j).floor !== floor; };
  if (other(-1, 0)) beam(g, B.stripUp, X, Y);
  if (other(0, -1)) beam(g, B.stripAcross, X, Y);
  // the walls' shade: deepest under a north wall, a little beside the others
  const wall = (i, j) => isWall(at(map, x + i, y + j)), dark = (k) => `rgba(${SHADE},${k.toFixed(3)})`;
  if (wall(0, -1)) for (let j = 0; j < 7; j++) r(g, X, Y + j, T, 1, dark(0.42 * (1 - j / 7)));
  if (wall(-1, 0)) for (let i = 0; i < 5; i++) r(g, X + i, Y, 1, T, dark(0.3 * (1 - i / 5)));
  if (wall(1, 0)) for (let i = 0; i < 2; i++) r(g, X + T - 1 - i, Y, 1, T, dark(0.16 - i * 0.08));
  if (wall(0, 1)) r(g, X, Y + T - 1, T, 1, dark(0.14));
}

// A wall cut through, seen from above, a quarter of a tile at a time: the grain runs the way the wall does.
function drawTop(g, x, y, map) {
  const wood = (a, b) => timberAt(map, a, b);
  const run = (a, b, i, j) => { let n = 1; while (wood(a + i * n, b + j * n)) n++; let m = 1; while (wood(a - i * m, b - j * m)) m++; return n + m; };
  for (let a = x * 2; a < x * 2 + 2; a++) for (let b = y * 2; b < y * 2 + 2; b++) {
    const X = a * HALF, Y = b * HALF;
    if (!wood(a, b)) { r(g, X, Y, HALF, HALF, NIGHT); continue; }
    const across = run(a, b, 1, 0) >= run(a, b, 0, 1), [sx, sy] = across ? B.across : B.along;
    beam(g, across ? [sx + X % 64, sy + Y % T, HALF, HALF] : [sx + X % T, sy + Y % 64, HALF, HALF], X, Y);
    const L = wood(a - 1, b), R = wood(a + 1, b), U = wood(a, b - 1), F = wood(a, b + 1), { edge, corner } = B;
    if (!R) beam(g, edge.right, X, Y);
    if (!L) beam(g, edge.left, X, Y);
    if (!F) beam(g, edge.foot, X, Y);
    if (!U) beam(g, edge.head, X, Y);
    if (L && U && !wood(a - 1, b - 1)) beam(g, corner.headLeft, X, Y);
    if (R && U && !wood(a + 1, b - 1)) beam(g, corner.headRight, X, Y);
    if (L && F && !wood(a - 1, b + 1)) beam(g, corner.footLeft, X, Y);
    if (R && F && !wood(a + 1, b + 1)) beam(g, corner.footRight, X, Y);
  }
}
