// 343: a cave's pit, a pixel at a time from the tiles round it: the floor breaks off along its lip, the stone it is laid on
// shows below the lip on the far side and goes down into the dark, and floor that is only a crust (cracked, over the drop)
// shows how thin it is. Which tiles are pit is still the map's.
import { T } from '../core/constants.js';
import { Brush } from './brush.js';
import { hash, noise, sheetDepth } from './caveSheets.js';

const FACE = 16, CRUST = 4;   // px of stone seen under the lip (no more than a tile: a patch redraws two round it); of a crust
const DARK = '#07060b', FAINT = '#0a0910';
// isPit, isCrust: by tile; stone: { floor, wall }, the place's own colours (render/tiles.js CAVE_COLS).
export function pitSheet(g, x, y, isPit, isCrust, { floor, wall }) {
  const b = new Brush(T, T), here = sheetDepth(isPit, x, y, 4), over = isPit(x, y - 1) ? sheetDepth(isPit, x, y - 1, 4) : null;
  const rough = (X, Y) => 0.2 + noise(X, Y, 4, 81, true) * 1.5 + noise(X, Y, 13, 82) * 1.7;
  const gone = (i, j) => (j >= 0 ? j < T && here(Math.max(0, Math.min(T - 1, i)), j).d >= rough(x * T + i, y * T + j) : !!over && over(Math.max(0, Math.min(T - 1, i)), j + T).d >= rough(x * T + i, y * T + j));
  const down = [floor[0], floor[2], wall[2], wall[1], wall[0], FAINT];   // the stone's tones, from the lip down
  for (let i = 0; i < T; i++) {
    let k = FACE, thin = false;   // px below the lip straight above, and whether that lip is a crust's
    for (let q = 1; q <= FACE; q++) if (!gone(i, -q)) { k = q - 1; thin = isCrust(x, over ? y - 2 : y - 1); break; }
    for (let j = 0; j < T; j++) {
      const X = x * T + i, Y = y * T + j;
      if (!gone(i, j)) {   // floor left standing: its broken edge catches the light
        k = 0; thin = isCrust(x, y - 1);
        const { d, lit } = here(i, j);
        if (d > rough(X, Y) - 1.3) b.dot(i, j, lit ? floor[2] : floor[1]);
        continue;
      }
      const at = k++, course = Math.floor(at / 5), joint = (X + (course % 2) * 6 + Math.floor(hash(X >> 4, course, 83) * 3)) % 12 === 0;
      if (at < (thin ? CRUST : FACE)) {
        const tone = Math.min(down.length - 1, Math.floor(at / 2.8 + ((X + Y) % 2 ? 0.25 : -0.25) + noise(X, Y, 6, 84) * 0.8));
        b.dot(i, j, at === 0 ? floor[1] : at % 5 === 4 || joint ? wall[0] : down[Math.max(0, tone)]);
        continue;
      }
      const side = here(i, j).d - rough(X, Y);
      b.dot(i, j, side < 1 ? wall[2] : side < 2.2 ? wall[0] : noise(X, Y, 11, 85) + ((X + Y) % 2 ? 0.03 : -0.03) > 0.72 ? FAINT : DARK);
    }
  }
  b.paint(g, x * T, y * T);
}
