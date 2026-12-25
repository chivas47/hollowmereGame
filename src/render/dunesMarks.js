// Roadmap 277: the Dunes' landmarks, drawn from the pictures of data/dunesLand.js MARKS (assets/sprites/dunes-*.png,
// painted by hand: art/README.md). Each stands with its foot at (X, Y), world px. Until its picture loads, nothing shows.
import { MARKS } from '../data/dunesLand.js';
import { ready, sheet } from './sheets.js';

// Cell n of mark k's picture, its foot at (X, Y).
export function drawMark(c, k, n, X, Y) {
  const M = MARKS[k];
  if (ready(M.sheet)) c.drawImage(sheet(M.sheet).img, (M.x || 0) + n * M.w, M.y || 0, M.w, M.h, X - M.foot[0], Y - M.foot[1], M.w, M.h);
}
// Whether someone with their feet at (fx, fy) is behind the paint of that cell, read off the picture itself, so a repainted
// one hides what it covers and no more. solid: per sheet, one byte a pixel, read once.
const solid = new Map();
function paintOf(name) {
  const { img } = sheet(name);
  if (solid.get(name)?.img !== img) {
    const cv = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0); solid.set(name, { img, w: img.width, a: g.getImageData(0, 0, img.width, img.height).data.filter((_, i) => i % 4 === 3) });
  }
  return solid.get(name);
}
export function hides(k, n, X, Y, fx, fy) {
  const M = MARKS[k], x0 = Math.round(fx - X) + M.foot[0], y0 = Math.round(fy - Y) + M.foot[1];
  if (fy >= Y || x0 < -5 || x0 > M.w + 5 || y0 < 0 || !ready(M.sheet)) return false;
  const P = paintOf(M.sheet); let hit = 0;
  for (let j = 2; j <= 20; j += 6) for (let i = -4; i <= 4; i += 4) { const x = x0 + i, y = y0 - j; if (x >= 0 && x < M.w && y >= 0 && y < M.h && P.a[((M.y || 0) + y) * P.w + (M.x || 0) + n * M.w + x]) hit++; }
  return hit >= 4;   // of 12 places on a body
}
// The Buried Gate: open, or shut with the discs you have found each in its own socket.
export function drawGate(c, X, Y, open, discs) {
  drawMark(c, 'gate', open ? 1 : 0, X, Y);
  if (!open) MARKS.discs.order.forEach((k, i) => { if (discs.includes(k)) drawMark(c, 'discs', i, X + MARKS.gate.sockets[i][0], Y + MARKS.gate.sockets[i][1]); });
}
// The cell of a map's i-th column: whole ones and stumps under a roof, broken and fallen ones in the open.
export const columnOf = (i, roof) => { const L = MARKS.ruins[roof ? 'roofed' : 'open']; return L[i % L.length]; };
