// Roadmap 304b: draws the rooms of data/roomPictures.js from their pictures. Both sheets a room needs must have loaded, so
// it changes over at once: until then its tiles draw it (render/renderer.js paint).
import { ROOM_PICTURES, ROOM_SIZE, STANDS_SHEET as S, SUN_SHEET } from '../data/roomPictures.js';
import { ready, sheet } from './sheets.js';

export function pictured(mapId) {
  const R = ROOM_PICTURES[mapId];
  return !!R && [R.sheet, S.sheet].map(ready).every(Boolean);   // both asked for, so either arriving draws the map again
}
export const drawRoomPicture = (g, mapId) => g.drawImage(sheet(ROOM_PICTURES[mapId].sheet).img, 0, 0);
// What stands: cell `kind`, its foot at (x, y), world px.
export function drawStand(c, kind, x, y) {
  const n = S.order.indexOf(kind);
  c.drawImage(sheet(S.sheet).img, (n % S.columns) * S.w, Math.floor(n / S.columns) * S.h, S.w, S.h, Math.round(x) - S.foot[0], Math.round(y) - S.foot[1], S.w, S.h);
}
export function drawSun(c, mapId, a) {
  const n = SUN_SHEET.rows.indexOf(mapId);
  if (n < 0 || a <= 0 || !ready(SUN_SHEET.sheet)) return;
  c.save(); c.globalAlpha *= a; c.drawImage(sheet(SUN_SHEET.sheet).img, 0, n * ROOM_SIZE.h, ROOM_SIZE.w, ROOM_SIZE.h, 0, 0, ROOM_SIZE.w, ROOM_SIZE.h); c.restore();
}
