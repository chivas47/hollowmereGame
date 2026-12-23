// 210: Rook's boat, drawn with the brush: a small working smack, bow to the west. Before she is mended (G.S.boatFixed)
// she lies tired against the pier: bare grey planks, two of them gone, a snapped mast, a rag of sail and a boarded
// window. Mended she is painted, rigged and lit. Her waterline is at WATERLINE; what is under it is the sea's.
import { Brush } from './brush.js';

export const SHIP = { w: 66, h: 62, waterline: 55 };
const TRIM = ['#8a4a22', '#c8803c', '#f0b868'], SAIL = ['#8c3a28', '#b85238', '#d87450', '#ec9870'], JIB = ['#c8b48c', '#e6d8b4', '#fbf4dc'], IRON = ['#2c3038', '#4c525e', '#868e9c'];
const TIDY = { wood: ['#6a4426', '#96683c', '#c49660'], hull: ['#1a4654', '#23687a', '#348c98', '#5cb8bc'], band: '#f4ecd8', low: ['#74282a', '#a43c36'] };
const TIRED = { wood: ['#4a4238', '#6c6254', '#928672'], hull: ['#4a4840', '#66625a', '#807a6e', '#9c9484'], band: '#a89e8a', low: ['#3c4a3a', '#566848'] };
const sheer = (x) => { const t = (x - 5) / 54; return Math.round(33 + 23 * t - 19 * t * t); };   // the line of her deck, high at the bow

function hull(b, k, mended) {
  for (let x = 4; x < 60; x++) for (let y = sheer(x); y < SHIP.waterline + 2; y++) {
    const down = y - 33;
    if (x < 5 + Math.max(0, down) ** 1.25 * 0.24 || x > 59 - Math.max(0, y - 38) * 0.22) continue;
    const row = y - sheer(x), a = (x - 5) / 54;
    let c = k.hull[a < 0.12 ? 3 : a < 0.7 ? 2 : 1];
    if (row === 0) c = k.wood[2]; else if (row === 1) c = k.wood[0]; else if (row === 3) c = k.band;
    else if (y > SHIP.waterline - 4) c = k.low[y === SHIP.waterline - 3 ? 1 : 0];
    else if (row % 5 === 4) c = k.hull[a < 0.7 ? 1 : 0]; else if (row === 5) c = k.hull[a < 0.7 ? 3 : 2];
    b.dot(x, y, c);
  }
  if (mended) return b.r(12, 42, 2, 2, IRON[1]).dot(12, 42, IRON[2]).line(12, 44, 12, 49, IRON[1]).r(10, 49, 5, 1, IRON[1]).dot(10, 48, IRON[1]).dot(14, 48, IRON[1]);   // her anchor
  // planks gone, the ribs behind them; one patch, nailed on by somebody hopeful; weed at the waterline
  for (const [x, y, w, h] of [[17, 44, 10, 4], [41, 46, 8, 3]]) { b.r(x, y, w, h, '#15120f'); for (let i = 2; i < w; i += 4) b.r(x + i, y, 1, h, '#5a5044'); b.dot(x, y, k.hull[2]).dot(x + w - 1, y + h - 1, k.hull[2]); }
  b.r(29, 43, 9, 5, '#9a7448').r(29, 43, 9, 1, '#c09a68').r(29, 47, 9, 1, '#5e4228').dots([[30, 45], [36, 45]], IRON[2]);
  for (let x = 13; x < 56; x += 3) b.r(x, 52 - (x % 2), 1, 3, '#7c9a50');
  b.dots([[9, 41], [10, 41], [15, 42], [50, 44], [51, 44], [54, 43]], '#3f7480');   // what is left of the paint
}
function cabin(b, k, mended) {
  b.r(37, 27, 16, 13, mended ? '#ece2c8' : k.wood[1]).r(37, 27, 2, 13, mended ? '#fffaea' : k.wood[2]).r(51, 27, 2, 13, mended ? '#b8a888' : k.wood[0]);
  if (!mended) for (const x of [41, 45, 49]) b.r(x, 27, 1, 13, k.wood[0]);
  b.r(35, 24, 20, 3, mended ? TRIM[1] : k.wood[1]).r(35, 24, 20, 1, mended ? TRIM[2] : k.wood[2]).r(35, 26, 20, 1, mended ? TRIM[0] : k.wood[0]);
  for (const x of [39, 46]) b.r(x, 29, 5, 5, mended ? '#5a4630' : '#2c2822').r(x + 1, 30, 3, 3, mended ? '#8ed0dc' : '#1a1816').dot(x + 1, 30, mended ? '#e8fcfc' : '#4a4640');
  if (mended) b.r(50, 17, 2, 7, IRON[1]).r(50, 17, 1, 7, IRON[2]).r(49, 16, 4, 1, IRON[0]);   // the engine's pipe
  else b.line(38, 34, 44, 28, '#a88458').line(39, 34, 45, 28, '#7c5e3c').line(38, 29, 44, 34, '#a88458').r(47, 21, 5, 3, '#6a7a72').r(47, 21, 5, 1, '#8c9c92');
}
function rig(b, k, mended) {
  const top = mended ? 3 : 17;
  b.r(24, top, 2, 37 - top, k.wood[1]).r(24, top, 1, 37 - top, k.wood[2]);
  if (!mended) {   // snapped, the rest of it lying along the deck
    b.dots([[24, 16], [25, 15], [23, 17]], k.wood[2]).line(27, 34, 36, 29, k.wood[1]).line(27, 35, 36, 30, k.wood[0]);
    for (let y = 0; y < 13; y++) b.r(26, 19 + y, Math.max(1, 7 - Math.abs(y - 4) + (y % 3)), 1, y % 4 ? '#b8aa88' : '#8c7e60');
    return void b.r(28, 23, 2, 2, null).line(24, 19, 7, 33, '#6a604e');
  }
  for (let y = 0; y < 15; y++) {   // the tan sail, over the cabin roof
    const w = 11 + Math.round(y * 0.8);
    for (let i = 0; i < w; i++) b.dot(27 + i, 6 + y, SAIL[y % 5 === 4 ? 0 : i < 2 ? 1 : i > w - 4 ? 3 : 2]);
  }
  b.line(26, 6, 38, 4, k.wood[2]).line(26, 7, 38, 5, k.wood[0]).r(26, 21, 25, 1, k.wood[2]).r(26, 22, 25, 1, k.wood[0]).r(31, 12, 4, 4, SAIL[3]).r(31, 15, 4, 1, SAIL[1]);   // gaff, boom, a patch she wears with pride
  for (let y = 0; y < 23; y++) { const x0 = 23 - Math.round(y * 0.66); for (let x = x0; x < 23 - Math.round(y * 0.1); x++) b.dot(x, 7 + y, JIB[x < x0 + 2 ? 0 : y % 6 === 5 ? 1 : 2]); }
  b.line(23, 5, 4, 34, '#8a7650').r(26, 1, 6, 3, '#d8483c').r(26, 1, 6, 1, '#f07860').dot(31, 2, null);
  b.r(56, 27, 2, 11, k.wood[1]).r(55, 23, 4, 5, IRON[0]).r(56, 24, 2, 3, '#ffe08a');   // her stern lamp
}
export function boatBrush(mended, snow = false) {
  const b = new Brush(SHIP.w, SHIP.h), k = mended ? TIDY : TIRED;
  rig(b, k, mended); cabin(b, k, mended); hull(b, k, mended);
  if (mended) for (const x of [22, 34, 46]) b.r(x, sheer(x) + 5, 4, 4, IRON[0]).r(x + 1, sheer(x) + 6, 2, 2, '#9a9ea8').dot(x + 1, sheer(x) + 4, '#e0d0a8');   // tyres against the pier
  if (snow) b.snow(2);
  b.outline(0.4);
  for (let y = SHIP.waterline; y < SHIP.h; y++) b.r(0, y, SHIP.w, 1, null);
  if (mended) return b;
  const list = new Brush(SHIP.w, SHIP.h);   // she lists: down by the head
  for (let y = 0; y < SHIP.h; y++) for (let x = 0; x < SHIP.w; x++) { const sy = y - Math.round((30 - x) * 0.07); if (y < SHIP.waterline) list.dot(x, y, b.at(x, Math.min(SHIP.waterline - 1, sy))); }
  return list;
}
