// 363: the tilled field as one picture. Each frame used to lay every tile of soil again, about seven draws a tile, though
// it only changes when it is tilled, watered, fed or dries. It is painted in blocks of BLOCK x BLOCK tiles that are kept,
// and a block is painted again only when a tile in it, or beside it, is no longer what it was painted from.
import { T } from '../core/constants.js';
import { SOIL_SHEET } from '../data/sprites.js';
import { sizeOf } from '../data/maps.js';
import { tileOfKey } from '../core/tilekey.js';
import { ready, sheet, onSheet } from './sheets.js';
import { visible } from './views.js';
import { drawFert, FERTS } from './sprites.js';

export const BLOCK = 8;
const MOST = 48, SEES = BLOCK + 1, SIDE = BLOCK * T;   // blocks kept (64 KB each); tiles across that a block's look depends on
const blocks = new Map();   // "map|bx|by" -> { cv, from: the codes it was painted from }, least recently used first
onSheet(() => blocks.clear());

// What a tile of soil looks like, in one byte: 0 untilled, else tilled, wet or dry, and what it was fed.
export const codeOf = (s) => (s ? 1 + (s.w ? 2 : 0) + (FERTS.indexOf(s.fert) + 1) * 4 : 0);

// The codes of the tiles block (bx, by) is painted from: its own and the row and column before them, as its corner tiles
// reach half a tile up and left.
export function codesOf(grid, cols, bx, by) {
  const out = new Uint8Array(SEES * SEES), rows = grid.length / cols;
  for (let j = 0; j < SEES; j++) for (let i = 0; i < SEES; i++) {
    const x = bx * BLOCK - 1 + i, y = by * BLOCK - 1 + j;
    if (x >= 0 && y >= 0 && x < cols && y < rows) out[j * SEES + i] = grid[y * cols + x];
  }
  return out;
}
export const sameCodes = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

// v86: from the soil sheet, on the corners between tiles like the terrain (render/tiles.js drawTerrain): the dry bed, then
// the wet one over it, then the specks of what it was fed.
function paint(cv, codes, bx, by) {
  const c = cv.getContext('2d'), s = SOIL_SHEET.size, img = sheet(SOIL_SHEET.sheet).img;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, SIDE, SIDE); c.imageSmoothingEnabled = false;
  for (const [b, bit] of [[0, 1], [1, 2]]) for (let j = 0; j < BLOCK; j++) for (let i = 0; i < BLOCK; i++) {
    const has = (dx, dy) => (codes[(j + dy) * SEES + i + dx] & bit ? 1 : 0), n = has(0, 0) + has(1, 0) * 2 + has(0, 1) * 4 + has(1, 1) * 8;
    if (!n) continue;
    const x = bx * BLOCK + i, y = by * BLOCK + j, v = n === 15 ? (x * 7 + y * 13) % 5 : -1, t = v < 0 ? n : v === 4 ? 15 : 16 + v;
    c.drawImage(img, b * 4 * s + (t % 4) * s, Math.floor(t / 4) * s, s, s, i * T, j * T, s, s);
  }
  for (let j = 0; j < SEES; j++) for (let i = 0; i < SEES; i++) drawFert(c, i * T - T / 2, j * T - T / 2, FERTS[(codes[j * SEES + i] >> 2) - 1]);
}

let grid = new Uint8Array(0);
// Draws map's soil ("x,y" -> { w, fert }) and, over it, more of the same (what shows under things set down in it). False
// until the sheet has loaded: callers draw each tile with drawSoil.
export function drawSoilBed(c, map, soil, more = {}) {
  if (!ready(SOIL_SHEET.sheet)) return false;
  const { w: cols, h: rows } = sizeOf(map);
  if (grid.length !== cols * rows) grid = new Uint8Array(cols * rows); else grid.fill(0);
  for (const bed of [soil, more]) for (const k in bed) { const [x, y] = tileOfKey(k); if (x >= 0 && y >= 0 && x < cols && y < rows) grid[y * cols + x] = codeOf(bed[k]); }
  const v = visible(), at = (px) => Math.floor((px + T / 2) / SIDE);
  for (let by = at(v.y); by <= at(v.y + v.h); by++) for (let bx = at(v.x); bx <= at(v.x + v.w); bx++) {
    const codes = codesOf(grid, cols, bx, by);
    if (codes.every((n) => !n)) continue;
    const key = `${map}|${bx}|${by}`;
    let b = blocks.get(key);
    if (b) blocks.delete(key);
    else {
      b = { cv: null, from: null };
      if (blocks.size >= MOST) { const [k, old] = blocks.entries().next().value; blocks.delete(k); b.cv = old.cv; }
      b.cv ||= Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
    }
    blocks.set(key, b);
    if (!b.from || !sameCodes(b.from, codes)) { paint(b.cv, codes, bx, by); b.from = codes; }
    c.drawImage(b.cv, bx * SIDE - T / 2, by * SIDE - T / 2);
  }
  return true;
}
