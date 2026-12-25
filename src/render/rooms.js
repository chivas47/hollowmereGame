// 272: what every room indoors is built of: the farmhouse, its attic and shed, the neighbours' homes, the buildings in
// town. Painted on two sheets (assets/sprites/README.md): wallpapers.png (a low wall, and the upper and lower half of a
// tall one) and room-shell.png (wall tops, door frames, thresholds, the doormat, shade in the corners); floors.png.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { ready, sheet } from './sheets.js';
import { DECOR_SHEETS } from '../data/sprites.js';
import { TILE } from '../data/tiles.js';
import { WALLPAPERS, FLOORS } from '../data/furniture.js';
import { roomAt } from '../data/interiors.js';

const ON_WALL = new Set([TILE.wall, TILE.phone, TILE.atticLadder]);   // the wall and what hangs on it
const SHELL = DECOR_SHEETS.shellOrder, H = T / 2, LOW = 0, UPPER = 1, LOWER = 2;   // the rows of wallpapers.png
const at = (map, x, y) => map.grid[y]?.[x], solid = (map, x, y) => ON_WALL.has(at(map, x, y));
const open = (map, x, y) => { const t = at(map, x, y); return !!t && t !== TILE.outside && !ON_WALL.has(t); };
const tall = (map, x, y) => !!map.plan && solid(map, x, y) && solid(map, x, y - 1) && open(map, x, y + 1) && (solid(map, x - 1, y) || solid(map, x + 1, y));

// Which part of a wall's face stands on a tile: LOW, or a tall wall's UPPER or LOWER half; null: its top, or no wall.
export function wallFace(map, x, y) {
  if (!solid(map, x, y)) return null;
  if (open(map, x, y + 1)) return tall(map, x, y) && solid(map, x, y - 2) ? LOWER : LOW;
  return tall(map, x, y + 1) && solid(map, x, y - 1) ? UPPER : null;
}

// Until a sheet arrives its swatch is a flat colour (the map is painted again when it does: render/renderer.js).
function swatch(g, name, list, i, row, X, Y) {
  const n = list[i] ? i : 0;
  if (ready(name)) g.drawImage(sheet(name).img, n * T, row * T, T, T, X, Y, T, T); else r(g, X, Y, T, T, list[n].base);
}
function shell(g, frame, X, Y, x = 0, y = 0, w = T, h = T) {   // a part of a frame, from its (x, y)
  if (ready(DECOR_SHEETS.shell)) g.drawImage(sheet(DECOR_SHEETS.shell).img, SHELL.indexOf(frame) * T + x, y, w, h, X + x, Y + y, w, h);
}

// One tile of a room. Walls are seen from above and in front: over a floor stands the wall's face, one tile high, or two
// where the wall is deep enough and runs on to a side; the rest is the wall's top, trimmed where it meets a room.
export function drawRoomTile(g, x, y, map) {
  const X = x * T, Y = y * T, t = at(map, x, y);
  if (!t || t === TILE.outside) return r(g, X, Y, T, T, '#14100c');
  const look = (i, j) => { const q = map.plan && roomAt(map.plan, i, j); return q ? { wall: q[4], floor: q[5] } : null; };
  const isTop = (i, j) => solid(map, i, j) && wallFace(map, i, j) === null;
  if (isTop(x, y)) {
    const room = (i, j) => open(map, i, j) || wallFace(map, i, j) !== null;   // what a top is trimmed against (not the dark outside)
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const side = room(x + dx, y), end = room(x, y + dy);
      const f = side && end ? 'outer' : side ? 'sides' : end ? 'ends' : room(x + dx, y + dy) ? 'inner' : 'fill';
      const qx = dx < 0 ? 0 : H, qy = dy < 0 ? 0 : H;
      if (ready(DECOR_SHEETS.shell)) shell(g, f, X, Y, qx, qy, H, H); else r(g, X + qx, Y + qy, H, H, '#4a3828');
    }
    return;
  }
  const shade = () => { if (isTop(x - 1, y)) shell(g, 'shade', X, Y, 0, 0, H, T); if (isTop(x + 1, y)) shell(g, 'shade', X, Y, H, 0, H, T); };
  const face = wallFace(map, x, y);
  if (face !== null) {
    swatch(g, DECOR_SHEETS.walls, WALLPAPERS, (look(x, y + (face === UPPER ? 2 : 1)) || map.decor).wall, face, X, Y);
    if (map.plan && face === LOW && open(map, x - 1, y) && open(map, x + 1, y)) shell(g, 'jambs', X, Y);   // over a doorway
    else shade();
    return;
  }
  // a doorway belongs to no room: it takes the floor of one beside it, and a threshold where the next room begins
  const own = look(x, y), door = map.plan && !own && t !== TILE.exit;
  swatch(g, DECOR_SHEETS.floors, FLOORS, (own || look(x - 1, y) || look(x + 1, y) || look(x, y - 1) || look(x, y + 1) || map.decor).floor, 0, X, Y);
  if (solid(map, x, y - 1)) r(g, X, Y, T, 3, 'rgba(0,0,0,.16)');   // the shadow of the wall behind it
  shade();
  if (door && look(x, y + 1)) shell(g, 'sill', X, Y); else if (door && look(x + 1, y)) shell(g, 'step', X, Y);
  if (t === TILE.exit) shell(g, 'mat', X, Y);
}
