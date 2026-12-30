// 220: the railway's line (data/train.js TRAIN.rows): one track, two tiles deep, sleepers and two steel rails over the
// ballast the terrain lays there (render/renderer.js kindAt). The rails lie where the goods train's wheels run.
import { T } from '../core/constants.js';
import { r } from './pixel.js';
import { rng } from '../core/random.js';
import { TRAIN } from '../data/train.js';

const WOOD = [['#4a3324', '#6e4f38', '#8a684a'], ['#46362c', '#655044', '#80695a']];
const RAIL = { shade: 'rgba(24,18,16,.45)', side: '#4c5058', top: '#a9b0b8', shine: '#dfe5ea' };
export const FAR = 8, NEAR = 26;   // px down from the top of the line to each rail
// The line on the map's background; tiles: only these ([x, y], a patch), else all of it.
export function drawRails(g, mapId, p, w, tiles = null) {
  if (mapId !== TRAIN.map) return;
  const Y = TRAIN.rows[0] * T, columns = tiles ? new Set(tiles.filter(([, y]) => TRAIN.rows.includes(y)).map(([x]) => x)) : Array(w).keys();
  for (const x of columns) {
    const X = x * T, R = rng(x * 53 + 11);
    for (const a of [2, 10]) {   // two sleepers a tile, each worn its own way
      const [low, mid, lit] = WOOD[R() < 0.3 ? 1 : 0], up = R() < 0.4 ? 1 : 0, long = 26 + up;
      r(g, X + a + 4, Y + 4 - up, 1, long, RAIL.shade); r(g, X + a, Y + 4 - up + long, 5, 1, RAIL.shade);
      r(g, X + a, Y + 4 - up, 4, long, mid); r(g, X + a, Y + 4 - up, 1, long, lit); r(g, X + a + 3, Y + 4 - up, 1, long, low); r(g, X + a, Y + 29, 4, 1, low);
      r(g, X + a + 1 + ((R() * 2) | 0), Y + 12 + ((R() * 4) | 0), 1, 4 + ((R() * 6) | 0), low);
      if (p.snow) { r(g, X + a, Y + 4 - up, 4, 2, '#f2f6f8'); r(g, X + a, Y + 14 + ((R() * 3) | 0), 4, 5, '#f2f6f8'); r(g, X + a, Y + 28, 3, 1, '#cfdde6'); }
      for (const at of [FAR, NEAR]) { r(g, X + a, Y + at - 1, 4, 1, '#35302e'); r(g, X + a, Y + at + 3, 4, 1, '#35302e'); }   // the chairs that hold the rail
    }
    for (const at of [FAR, NEAR]) {
      r(g, X, Y + at, T, 1, RAIL.top); r(g, X, Y + at + 1, T, 2, RAIL.side); r(g, X, Y + at + 3, T, 1, RAIL.shade);
      r(g, X + ((x * 7) % 11), Y + at, 4, 1, RAIL.shine);
      if (x % 5 === 2) r(g, X + 8, Y + at, 1, 3, '#2f3238');   // a joint
    }
  }
}
