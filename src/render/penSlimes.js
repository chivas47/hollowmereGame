// 339: a slime of the pen, drawn with the brush (render/brush.js) once for each colour and shape: at rest, flat as it lands
// or leaves, long in the air, asleep.
import { Brush } from './brush.js';
import { SLIME_COLOURS } from '../data/penSlimes.js';

const EYE = '#241a20';
// Rows from the top: k eyes, D dark, B body, L light, S shine.
const SHAPES = {
  rest: ['..LLLL..', '.LSSBBB.', '.LSBBBB.', 'LLBBBBBB', 'LBkBBkBB', 'BBkBBkBD', 'BBBBBBBD', 'DDDDDDDD'],
  flat: ['...LLLLL..', '.LSSBBBBB.', 'LLBBBBBBBB', 'LBkBBBkBBD', 'BBkBBBkBBD', 'DDDDDDDDDD'],
  long: ['..LLL..', '.LSBBB.', '.LSBBB.', '.LBBBB.', 'LLBBBBB', 'LBkBBkB', 'BBkBBkD', 'BBBBBBD', 'BBBBBBD', 'DDDDDDD'],
  doze: ['...LLLLL..', '.LSSBBBBB.', 'LLBBBBBBBB', 'LBBBBBBBBD', 'BkkBBBkkBD', 'DDDDDDDDDD'],
};
const kept = new Map();
function picture(shape, n) {
  const key = `${shape}${n}`;
  if (!kept.has(key)) {
    const rows = SHAPES[shape], [D, B, L, S] = SLIME_COLOURS[n], C = { D, B, L, S, k: EYE }, b = new Brush(rows[0].length + 2, rows.length + 2);
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (C[c]) b.dot(x + 1, y + 1, C[c]); }));
    b.outline(0.5);
    const cv = Object.assign(document.createElement('canvas'), { width: b.w, height: b.h });
    b.paint(cv.getContext('2d'), 0, 0); kept.set(key, cv);
  }
  return kept.get(key);
}
// (x, y): its feet. lift: px off the ground.
export function drawPenSlime(c, x, y, shape, n, lift = 0) {
  const cv = picture(shape, n % SLIME_COLOURS.length), X = Math.round(x), Y = Math.round(y), w = lift > 2 ? 6 : 9;
  c.fillStyle = 'rgba(30,24,16,.3)'; c.fillRect(X - (w >> 1), Y - 1, w, 2); c.fillRect(X - (w >> 1) + 1, Y + 1, w - 2, 1);
  c.drawImage(cv, X - (cv.width >> 1), Y - cv.height + 1 - Math.round(lift));
}
