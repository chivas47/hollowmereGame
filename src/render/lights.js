// 424: what gives light, from lights.png (data/sprites.js LIGHTS_SHEET, painted over at will): every hearth, stove, lamp,
// lantern and candle, in a neighbour's room (render/interiors.js), on a table (render/decor/things.js), bought for the
// farmhouse (render/sprites.js) or down in the crypts, each in its piece's two colours, and the flames that move in them.
import { LIGHTS_SHEET as L } from '../data/sprites.js';
import { T } from '../core/constants.js';
import { ready, sheet, tinted } from './sheets.js';

// Which of a flame's frames shows at (x, y) now (s): each flame has its own beat, so a row of candles never moves as one.
export const flameFrame = (kind, x, y, now) => Math.floor(now * (L.beat[kind] || L.beat.fire) + (((x >> 2) * 7 + (y >> 2) * 5) & 15) / 4) % L.frames;
// A flame of LIGHTS_SHEET.flames with its top left at (x, y).
export function drawFlame(c, kind, x, y, now = performance.now() / 1000) {
  if (!ready(L.sheet)) return;
  const [row, w, h] = L.flames[kind];
  c.drawImage(sheet(L.sheet).img, flameFrame(kind, x, y, now) * w, row, w, h, x, y, w, h);
}
// A fixture on the tiles whose top left is (X, Y), standing on the foot of that first row; false until the sheet has loaded.
// colours: [main, second], or none for one that is all its own. now: null for one painted into a kept picture.
export function drawLight(c, name, X, Y, [a, b] = [], { lit = true, now } = {}) {
  if (!ready(L.sheet)) return false;
  const [x, w, dx = -1] = L.at[name], top = Y + T - L.h;
  c.drawImage(tinted(L.sheet, L.layers, [['main', a || null], ['second', b || a || null], ['ink', null]], L.h), x, 0, w, L.h, X + dx, top, w, L.h);
  if (lit) for (const [kind, fx, fy] of L.lit[name] || []) drawFlame(c, kind, X + dx + fx, top + fy, now === null ? 0 : now);
  return true;
}
// One that stands on something, its middle at x and its foot on the row above y.
export const drawLightOn = (c, name, x, y, colours) => drawLight(c, name, x, y - T + 1, colours);
// The flame of a tile that burns (LIGHTS_SHEET.tiles), over its iron or its logs.
export const drawTileFlame = (c, name, x, y, now) => { const [kind, dx, dy] = L.tiles[name]; drawFlame(c, kind, x * T + dx, y * T + dy, now); };
