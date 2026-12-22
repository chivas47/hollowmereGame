// Static world art: tiles and buildings. Drawn once per map and season into a cached canvas.
import { T } from '../core/constants.js';
import { G, mapNow } from '../core/game.js';
import { addEntities } from '../core/registry.js';
import { r, rng } from './pixel.js';
import { WATER, BRIDGE_H, BRIDGE_V, ICE } from '../data/hollow.js';
import { POOL } from '../data/floors.js';
import { SAND, SINKING, SINKHOLE, TOMB, FLOOD } from '../data/sunken.js';
import { COOLED, VENT_GRATE, LEDGE, FUMAROLE } from '../data/climbs.js';
import { SHRINE } from '../data/books.js';
import { CHIMES } from '../data/nuts.js';
import { DECOR_SHEETS, BUILDING_SHEETS, PROPS_SHEET, SCENERY_SHEET, PIECES_SHEET, GREENHOUSE_SHEET, VARIANTS_SHEET, DUSK_SHEET, RANCH_FENCE_SHEET } from '../data/sprites.js';
import { cryptPart } from '../data/duskmarch.js';
import { CATA } from '../data/catacombs.js';   // 97c: which carving each lever has
import { BUILDINGS } from '../data/buildings.js';
import { RANCH_PEN } from '../data/ranch.js';
import { MAPS, SOLID } from '../data/maps.js';
import { PAL } from '../data/seasons.js';
import { today } from '../core/time.js';
import { ready, sheet } from './sheets.js';
import { SCENERY_ART } from './scenery.js';
import { FOOTBRIDGE } from '../data/scenery.js';
import { BRIAR_ART } from './briarwild.js';   // 203
import { YARD_ART } from './graveyard.js';   // 204
import { CRYPT_ART, CRYPT_GROUND } from './crypts.js';   // 204

const SNOW = '#f2f6f8';

// v201: shared building parts, so homes and shops share one look: shingled gable roofs lit from the top left, board
// walls with a shadow under the eaves and a stone footing, trimmed windows with a sill, panelled doors on a step, and
// brick chimneys. tone(hex, k): k under 1 darkens, over 1 lightens toward white.
export function tone(hex, k) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255];
  return '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(k >= 1 ? v + (255 - v) * (k - 1) : v * k))).toString(16).padStart(2, '0')).join('');
}
// A gable roof seen from the front: rows from y, the top row `top` wide centred on cx, one pixel wider each side per
// row. Shingle courses every 3 rows with staggered tabs, a lit ridge, a dark eave and fascia. snow: drifts on top.
function roofGable(g, cx, y, top, rows, col, snow) {
  const lite = tone(col, 1.18), dark = tone(col, 0.78), deep = tone(col, 0.6), edge = tone(col, 0.5);
  for (let j = 0; j < rows; j++) {
    const half = top / 2 + j, x0 = Math.round(cx - half), w = Math.round(2 * half);
    const course = j % 3, c = j === 0 ? lite : course === 2 ? dark : col;
    r(g, x0, y + j, w, 1, c);
    if (course === 0 && j) for (let x = x0 + ((j / 3) % 2 ? 2 : 0); x < x0 + w - 1; x += 4) r(g, x, y + j, 1, 2, dark);
    if (course === 1) r(g, x0 + 1, y + j, Math.max(1, Math.round(w * 0.3)), 1, tone(col, 1.08));
    r(g, x0, y + j, 1, 1, edge); r(g, x0 + w - 1, y + j, 1, 1, edge);
  }
  const half = top / 2 + rows, x0 = Math.round(cx - half), w = Math.round(2 * half);
  r(g, x0, y + rows, w, 1, deep); r(g, x0 + 1, y + rows + 1, w - 2, 1, edge);
  if (snow) {
    for (let j = 0; j < 3; j++) { const hh = top / 2 + j; r(g, Math.round(cx - hh), y + j, Math.round(2 * hh), 1, j === 2 ? '#d6e2ea' : SNOW); }
    for (let x = Math.round(cx - top / 2 - 2); x < cx + top / 2 + 2; x += 3) r(g, x, y + 3, 1, 1 + (x % 2), SNOW);
    r(g, x0, y + rows, w, 1, SNOW);
  }
}
// Board walls: lines every 4 rows with a lit board below each, the eave's shadow on top, corner posts, a stone footing.
function boardWall(g, x, y, w, h, col, line) {
  r(g, x, y, w, h, col);
  for (let j = y + 4; j < y + h - 2; j += 4) { r(g, x, j, w, 1, line || tone(col, 0.82)); r(g, x, j + 1, w, 1, tone(col, 1.07)); }
  r(g, x, y, w, 2, tone(col, 0.7)); r(g, x, y + 2, w, 1, tone(col, 0.85));
  r(g, x, y, 1, h, tone(col, 0.78)); r(g, x + w - 1, y, 1, h, tone(col, 0.62));
  r(g, x, y + h - 2, w, 2, '#8d877e'); r(g, x, y + h - 1, w, 1, '#6f6a62');
  for (let i = x + 2; i < x + w - 1; i += 5) r(g, i, y + h - 2, 1, 1, '#6f6a62');
}
// A window: dark outline, light trim, two panes of sky with a glint, a sill under it. box: a flower box below.
function windowArt(g, x, y, w, h, trim, box) {
  trim = trim || '#efe6d0';
  r(g, x - 1, y - 1, w + 2, h + 2, '#3f2f22'); r(g, x, y, w, h, trim);
  r(g, x + 1, y + 1, w - 2, h - 2, '#5e9cc4'); r(g, x + 1, y + 1, w - 2, Math.ceil((h - 2) / 2), '#8fc8e8');
  r(g, x + 2, y + 2, 1, 2, '#e4f4fb'); r(g, x + 3, y + 2, 1, 1, '#e4f4fb');
  r(g, x + Math.floor(w / 2), y + 1, 1, h - 2, trim); r(g, x + 1, y + Math.floor(h / 2), w - 2, 1, trim);
  r(g, x - 2, y + h, w + 4, 1, tone(trim, 0.92)); r(g, x - 2, y + h + 1, w + 4, 1, 'rgba(0,0,0,.22)');
  if (box) {
    r(g, x - 1, y + h + 1, w + 2, 3, '#7a4e2c'); r(g, x - 1, y + h + 1, w + 2, 1, '#9a6a3c');
    for (let i = 0; i < w + 2; i += 2) r(g, x - 1 + i, y + h, 1, 1, i % 4 ? '#e2707a' : '#f0c850');
    for (let i = 1; i < w + 2; i += 2) r(g, x - 1 + i, y + h, 1, 1, '#5da34a');
  }
}
// A panelled door in a dark frame, with a brass knob and a stone step.
function doorArt(g, x, y, w, h, col) {
  r(g, x - 1, y - 1, w + 2, h + 1, '#3a2a1e'); r(g, x, y, w, h, col);
  const pw = Math.floor((w - 3) / 2), ph = Math.floor((h - 4) / 2);
  [[x + 1, y + 1], [x + 2 + pw, y + 1], [x + 1, y + 2 + ph], [x + 2 + pw, y + 2 + ph]].forEach(([a, b]) => {
    r(g, a, b, pw, ph, tone(col, 0.8)); r(g, a, b, pw, 1, tone(col, 0.65)); r(g, a, b + ph - 1, pw, 1, tone(col, 1.15));
  });
  r(g, x + w - 1, y, 1, h, tone(col, 0.7));
  r(g, x + w - 3, y + Math.floor(h / 2), 1, 2, '#e9b44c'); r(g, x + w - 3, y + Math.floor(h / 2), 1, 1, '#fff0a0');
  r(g, x - 2, y + h, w + 4, 1, '#a8a196'); r(g, x - 2, y + h - 1, w + 4, 1, '#c4bdb0');
}
// A brick chimney with a cap; snow on the cap in winter.
function chimneyArt(g, x, y, w, h, snow) {
  r(g, x - 1, y, w + 2, h, '#3f302a'); r(g, x, y, w, h, '#8a6656');
  for (let j = y + 2; j < y + h; j += 2) { r(g, x, j, w, 1, '#6e5044'); r(g, x + ((j / 2) % 2 ? 1 : w - 2), j - 1, 1, 1, '#6e5044'); }
  r(g, x, y, 1, h, '#a07868');
  r(g, x - 1, y - 1, w + 2, 2, '#5a4a44'); r(g, x - 1, y - 1, w + 2, 1, '#7a6a62');
  if (snow) r(g, x - 1, y - 2, w + 2, 2, SNOW);
}

export function drawGrass(g, x, y, p, salt) {
  const X = x * T, Y = y * T, R = rng(x * 92837 + y * 1237 + salt);
  r(g, X, Y, T, T, p.g);
  for (let i = 0; i < 7; i++) r(g, X + (R() * 15 | 0), Y + (R() * 14 | 0), 1, 2, R() < 0.5 ? p.gl : p.gd);
  if (p.fl && R() < 0.07) {
    const fx = X + 3 + (R() * 9 | 0), fy = Y + 3 + (R() * 9 | 0), c = p.fl[R() < 0.5 ? 0 : 1];
    r(g, fx, fy - 1, 1, 1, c); r(g, fx - 1, fy, 3, 1, c); r(g, fx, fy + 1, 1, 1, c); r(g, fx, fy, 1, 1, '#d9644a');
  }
}

// v85: the flowers drawGrass would draw on this tile (the same random draws), for grass from the terrain sheet.
export function drawFlowers(g, x, y, p, salt) {
  const X = x * T, Y = y * T, R = rng(x * 92837 + y * 1237 + salt);
  for (let i = 0; i < 21; i++) R();
  if (p.fl && R() < 0.07) {
    const fx = X + 3 + (R() * 9 | 0), fy = Y + 3 + (R() * 9 | 0), c = p.fl[R() < 0.5 ? 0 : 1];
    r(g, fx, fy - 1, 1, 1, c); r(g, fx - 1, fy, 3, 1, c); r(g, fx, fy + 1, 1, 1, c); r(g, fx, fy, 1, 1, '#d9644a');
  }
}

// v85: ground from a corner tile set (data/sprites.js TERRAIN_SHEET, v87 CAVE_SHEET: S). kind(x, y) names each
// tile's terrain. base fills every tile; each other terrain in S.over is laid on the corners between tiles, the tile
// for each corner chosen by which of its four neighbours have that terrain. Full tiles pick a variant by position.
// decorate(x, y), if given, then runs on every tile (the flowers on grass).
// v381: only: the tiles to draw ([x, y], a patch of a cached background, render/renderer.js), else every tile.
export function drawTerrain(g, img, S, kind, base, w, h, decorate, only = null) {
  const s = S.size, at = (x, y) => kind(Math.min(w - 1, Math.max(0, x)), Math.min(h - 1, Math.max(0, y)));
  const tile = (b, i, X, Y) => g.drawImage(img, b * 4 * s + (i % 4) * s, Math.floor(i / 4) * s, s, s, X, Y, s, s);
  const full = (b, x, y, X, Y) => { const v = (x * 7 + y * 13) % 5; tile(b, v === 4 ? 15 : 16 + v, X, Y); };
  const cells = [], corners = new Map();   // the tiles, and the tile corners whose pieces cover them
  if (only) for (const [x, y] of only) { cells.push([x, y]); for (const [a, b] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) corners.set(`${a},${b}`, [a, b]); }
  else { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push([x, y]); for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) corners.set(`${x},${y}`, [x, y]); }
  const order = [...corners.values()];
  for (const [x, y] of cells) full(S.order.indexOf(base), x, y, x * s, y * s);
  for (const t of S.over) {
    if (t === base) continue;
    const b = S.order.indexOf(t);
    for (const [x, y] of order) {
      const i = (at(x - 1, y - 1) === t) + (at(x, y - 1) === t) * 2 + (at(x - 1, y) === t) * 4 + (at(x, y) === t) * 8;
      if (i === 15) full(b, x, y, x * s - s / 2, y * s - s / 2);
      else if (i) tile(b, i, x * s - s / 2, y * s - s / 2);
    }
  }
  if (decorate) for (const [x, y] of cells) decorate(x, y);
}

export function drawPath(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 331 + y * 977 + 5);
  r(g, X, Y, T, T, p.path); r(g, X, Y, T, 1, p.pathd); r(g, X, Y + 15, T, 1, p.pathd);
  for (let i = 0; i < 4; i++) r(g, X + 1 + (R() * 13 | 0), Y + 2 + (R() * 11 | 0), 2, 1, p.pathd);
}

// v204: border and field trees, one tile each: a crown of leaf clumps in rows 0 to 11 (the rows that sway, renderer
// CROWN) over a barked trunk with a root flare. Each clump is lit from the top left in the palette's three greens
// (light trl, mid tr, dark trd) inside a darker outline; three crown shapes, picked by position, so a row of trees
// is not a row of copies. In winter snow sits on the lit tops of the clumps.
const TREE_CROWNS = [
  [[8, 4, 4.6], [4.5, 7, 3.6], [11.5, 7, 3.6], [8, 8.2, 3.6]],
  [[7, 4, 4.2], [10.5, 5, 3.8], [5, 7.5, 3.6], [11, 8.2, 3.4], [8, 8.5, 3.4]],
  [[8, 3.5, 3.6], [5, 6, 3.6], [11, 6, 3.6], [8, 7.5, 4.2]],
].map((clumps) => {
  const g = [];
  for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) {
    let v = null;
    for (const [cx, cy, rad] of clumps) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = dx * dx + dy * dy;
      if (d > rad * rad) continue;
      const lit = (-dx - dy * 1.2) / rad;
      v = lit > 0.5 ? 'L' : (lit < -0.55 || (d > (rad - 1) ** 2 && dy > 0.3 * rad)) ? 'k' : 'l';
    }
    if (v) g.push([x, y, v]);
  }
  const on = new Set(g.map(([x, y]) => x + ',' + y)), edge = [];
  for (const [x, y] of g)
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !on.has((x + i) + ',' + (y + j)))) edge.push([x, y]);
  return { g, edge };
});
// v297: a tree is one of three crowns, flipped or not, in the palette's colours: six pictures a palette, each drawn
// once into a stamp and copied after, instead of some 150 one-pixel rectangles for every tree on the map.
const stamps = new Map();
export function treeStamp(x, y, p) {
  const R = rng(x * 71 + y * 313), c = Math.floor(R() * 3), flip = R() < 0.5;
  const key = `${c}${flip ? 'f' : ''}|${p.trl}|${p.tr}|${p.trd}|${p.snow ? 1 : 0}`;
  let cv = stamps.get(key);
  if (!cv) {
    cv = Object.assign(document.createElement('canvas'), { width: T, height: T });
    paintTree(cv.getContext('2d'), 0, 0, TREE_CROWNS[c], flip, p);
    if (stamps.size > 96) stamps.delete(stamps.keys().next().value);
    stamps.set(key, cv);
  }
  return cv;
}
export function drawTree(g, x, y, p) { g.drawImage(treeStamp(x, y, p), x * T, y * T); }
function paintTree(g, X, Y, crown, flip, p) {
  const col = { L: p.trl, l: p.tr, k: p.trd }, line = tone(p.trd, 0.55);
  r(g, X + 6, Y + 9, 4, 6, '#3f2a18'); r(g, X + 7, Y + 9, 2, 6, '#6b4a2b'); r(g, X + 7, Y + 9, 1, 6, '#8a6440');
  r(g, X + 5, Y + 14, 6, 1, '#3f2a18'); r(g, X + 6, Y + 14, 4, 1, '#6b4a2b'); r(g, X + 8, Y + 12, 1, 1, '#4e3420');
  for (const [cx, cy, v] of crown.g) r(g, X + (flip ? 15 - cx : cx), Y + cy, 1, 1, col[v]);
  for (const [cx, cy] of crown.edge) r(g, X + (flip ? 15 - cx : cx), Y + cy, 1, 1, line);
  r(g, X + 3, Y + 11, 10, 1, 'rgba(0,0,0,.18)');
  if (p.snow) for (const [cx, cy, v] of crown.g) if (v === 'L' && cy < 8) r(g, X + (flip ? 15 - cx : cx), Y + cy, 1, 1, cy < 3 || (cx + cy) % 3 ? SNOW : '#d6e2ea');
}

export function drawWater(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 17 + y * 29);
  r(g, X, Y, T, T, p.water);
  for (let i = 0; i < 2; i++) r(g, X + 2 + (R() * 9 | 0), Y + 3 + (R() * 10 | 0), 4, 1, p.ripple);
}

// Polish 77q: the ravine down the mountain's east edge (data/bridge.js), and the bridge over it, broken or mended.
// v249 (polish 77r): redrawn in detail. Across a tile, west to east: grass and moss hanging over a sunlit rock lip, the
// west wall lit from the top left with rock layers, its shadow, the stream far below, the east wall in shade, the east
// lip. Layers, streaks and glints follow the map row (not the tile), so the ravine reads as one cut down the mountain.
const RV = {
  lipHi: '#b2a794', lip: '#968b78', lipLo: '#7a6f5e', under: '#3b322b',
  litHi: '#8a7e6c', lit: '#75695a', litLo: '#62574a', layer: '#54493e',
  shade: '#4c4239', shadeLo: '#3f362f', deep: '#241e1a', deep2: '#2e2621',
  water: '#36586b', waterLo: '#2b4757', foam: '#9cc3d4', glint: '#d8eef6',
  moss: '#5f7a3a', mossHi: '#7d9a4a', stone: '#6a6158', stoneHi: '#8c8378', fern: '#4f6e34',
};
const lane = (g, X, Y, x, w, c) => r(g, X + x, Y, w, T, c);
export function drawRavine(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 31 + y * 7 + 3), ay = (k) => y * T + k;
  // the depth: lit west wall, its shadow, the bed, the shaded east wall
  lane(g, X, Y, 2, 3, RV.lit); lane(g, X, Y, 2, 1, RV.litHi); lane(g, X, Y, 5, 1, RV.litLo); lane(g, X, Y, 6, 1, RV.shadeLo);
  lane(g, X, Y, 7, 3, RV.deep); lane(g, X, Y, 10, 1, RV.deep2);
  lane(g, X, Y, 11, 1, RV.shadeLo); lane(g, X, Y, 12, 2, RV.shade);
  // rock layers: a darker seam every few rows, offset wall to wall, unbroken from tile to tile
  for (let k = 0; k < T; k++) {
    const a = ay(k);
    if (a % 6 === 0) { r(g, X + 2, Y + k, 3, 1, RV.layer); r(g, X + 3, Y + k + 1 > Y + T - 1 ? Y + k : Y + k + 1, 1, 1, RV.litHi); }
    if ((a + 3) % 7 === 0) r(g, X + 12, Y + k, 2, 1, RV.shadeLo);
    if (a % 11 === 4) r(g, X + 5, Y + k, 1, 2, RV.layer);
  }
  // the stream: two tones, flowing streaks of foam, a glint or two
  lane(g, X, Y, 7, 3, RV.waterLo); lane(g, X, Y, 8, 1, RV.water);
  for (let k = 0; k < T; k++) {
    const a = ay(k);
    if (a % 9 === 2) r(g, X + 7, Y + k, 1, 2, RV.foam);
    if (a % 13 === 7) r(g, X + 9, Y + k, 1, 1, RV.foam);
    if (a % 17 === 11) r(g, X + 8, Y + k, 1, 1, RV.glint);
  }
  // the shaded east wall: a crack or two, lit edges catching a little light, a wet drip line
  for (let n = 0; n < 2; n++) { const k = R() * 13 | 0; r(g, X + 12, Y + k, 1, 2, RV.shadeLo); r(g, X + 13, Y + k + 2, 1, 1, RV.litLo); }
  if (R() < 0.5) { const k = R() * 10 | 0; r(g, X + 11, Y + k, 1, 4, RV.waterLo); }
  // stones on the bed, at the water's edge
  if (R() < 0.6) { const k = 2 + (R() * 11 | 0); r(g, X + 6, Y + k, 2, 2, RV.stone); r(g, X + 6, Y + k, 1, 1, RV.stoneHi); }
  if (R() < 0.4) { const k = 2 + (R() * 11 | 0); r(g, X + 10, Y + k, 1, 2, RV.stone); }
  // the lips: rock with a lit top edge on the west, a shadow line where the drop begins
  lane(g, X, Y, 0, 2, RV.lip); lane(g, X, Y, 0, 1, RV.lipHi); lane(g, X, Y, 2, 1, RV.under);
  lane(g, X, Y, 14, 2, RV.lipLo); lane(g, X, Y, 15, 1, RV.lip); lane(g, X, Y, 13, 1, RV.under);
  for (let k = 0; k < T; k++) {
    const a = ay(k);
    if (a % 5 === 1) r(g, X + 1, Y + k, 1, 1, RV.lipLo);   // chips in the lip
    if (a % 4 === 2) r(g, X + 14, Y + k, 1, 1, RV.lip);
  }
  // grass and moss hanging over both lips, a fern on the lit wall
  const grass = p.snow ? null : p.gd || RV.moss, grassHi = p.snow ? null : p.g || RV.mossHi;
  for (let k = 0; k < T; k++) {
    const a = ay(k);
    if (grass && a % 7 < 3) r(g, X, Y + k, 1, 1, a % 7 === 1 ? grassHi : grass);
    if (grass && (a + 4) % 9 < 3) r(g, X + 15, Y + k, 1, 1, grass);
    if (a % 10 === 3) { r(g, X + 1, Y + k, 2, 1, RV.moss); r(g, X + 2, Y + k + (k < T - 1 ? 1 : 0), 1, 1, RV.mossHi); }
  }
  if (!p.snow && R() < 0.5) { const k = 3 + (R() * 9 | 0); r(g, X + 3, Y + k, 1, 3, RV.fern); r(g, X + 2, Y + k + 1, 1, 1, RV.fern); r(g, X + 4, Y + k + 2, 1, 1, RV.fern); }
  if (p.snow) {   // snow on the lips and on the ledges of the layers
    lane(g, X, Y, 0, 2, SNOW); lane(g, X, Y, 14, 1, '#dfe7ea'); lane(g, X, Y, 15, 1, SNOW);
    for (let k = 0; k < T; k++) if (ay(k) % 6 === 0) r(g, X + 2, Y + k, 2, 1, '#e8eef1');
  }
}

const WOOD = { hi: '#b08657', mid: '#9a7248', lo: '#80603b', dark: '#5d4329', grain: '#6e5233', nail: '#2f2418', beam: '#6a4c2e', beamLo: '#4e3820' };
const ROPE = { hi: '#ddc48e', mid: '#c2a46a', lo: '#987d4c', knot: '#7e653c' };
// A rail post: a squared timber with a lit cap and a shadow on the ground.
function post(g, X, Y, h = 4) {
  r(g, X + 1, Y + h, 2, 1, 'rgba(0,0,0,.35)');
  r(g, X, Y, 2, h, WOOD.dark); r(g, X, Y, 1, h, WOOD.beam); r(g, X, Y, 2, 1, WOOD.hi);
}
// A rope rail from x0 to x1 at row y, sagging a pixel in the middle, knotted at both ends.
function rail(g, X, Y, x0, x1, y, snow) {
  const mid0 = x0 + Math.floor((x1 - x0) / 3), mid1 = x1 - Math.floor((x1 - x0) / 3);
  for (let x = x0; x <= x1; x++) { const sag = x >= mid0 && x <= mid1 ? 1 : 0; r(g, X + x, Y + y + sag, 1, 1, (x % 2) ? ROPE.mid : ROPE.hi); r(g, X + x, Y + y + sag + 1, 1, 1, ROPE.lo); }
  r(g, X + x0, Y + y, 1, 2, ROPE.knot); r(g, X + x1, Y + y, 1, 2, ROPE.knot);
  if (snow) for (let x = x0 + 1; x < x1; x += 2) r(g, X + x, Y + y - 1 + (x >= mid0 && x <= mid1 ? 1 : 0), 1, 1, SNOW);
}
export function drawBridge(g, x, y, p) {
  const X = x * T, Y = y * T;
  drawRavine(g, x, y, p);
  r(g, X + 2, Y + 13, 12, 2, 'rgba(0,0,0,.4)');   // the deck's shadow on the ravine below
  // side beams the boards rest on
  r(g, X, Y + 4, T, 1, WOOD.beam); r(g, X, Y + 12, T, 1, WOOD.beamLo);
  // the boards: ten across, two pixels wide, each its own tone, a grain line and a nail at each end
  for (let i = 0; i < 8; i++) {
    const bx = X + i * 2, tone = [WOOD.mid, WOOD.hi, WOOD.lo, WOOD.mid, WOOD.hi, WOOD.mid, WOOD.lo, WOOD.hi][i];
    r(g, bx, Y + 5, 2, 7, tone); r(g, bx + 1, Y + 5, 1, 7, WOOD.lo);
    r(g, bx, Y + 7 + (i % 3), 1, 2, WOOD.grain);
    r(g, bx, Y + 5, 1, 1, WOOD.nail); r(g, bx, Y + 11, 1, 1, WOOD.nail);
  }
  r(g, X, Y + 5, T, 1, 'rgba(255,240,210,.18)');   // light along the north edge
  // posts at the four corners and the rope rails between them
  post(g, X, Y + 1); post(g, X + 14, Y + 1); post(g, X, Y + 12, 3); post(g, X + 14, Y + 12, 3);
  rail(g, X, Y, 1, 14, 2, p.snow); rail(g, X, Y, 1, 14, 13, false);
  if (p.snow) { r(g, X + 1, Y + 5, 14, 1, SNOW); r(g, X + 3, Y + 6, 3, 1, '#e8eef1'); r(g, X + 9, Y + 6, 4, 1, '#e8eef1'); }
}
export function drawBrokenBridge(g, x, y, p) {
  const X = x * T, Y = y * T;
  drawRavine(g, x, y, p);
  // the side beams snapped short at both ends
  r(g, X, Y + 4, 4, 1, WOOD.beam); r(g, X + 3, Y + 5, 1, 1, WOOD.beam); r(g, X + 12, Y + 12, 4, 1, WOOD.beamLo);
  // west: two boards still nailed on, a third hanging, its end splintered
  r(g, X, Y + 5, 2, 7, WOOD.mid); r(g, X + 1, Y + 5, 1, 7, WOOD.lo); r(g, X, Y + 5, 1, 1, WOOD.nail);
  r(g, X + 2, Y + 6, 2, 6, WOOD.lo); r(g, X + 3, Y + 7, 1, 6, WOOD.dark);
  r(g, X + 4, Y + 8, 1, 5, WOOD.lo); r(g, X + 5, Y + 10, 1, 4, WOOD.dark); r(g, X + 4, Y + 13, 1, 1, WOOD.hi); r(g, X + 5, Y + 14, 1, 1, WOOD.hi);
  // east: one board hanging from the far beam
  r(g, X + 14, Y + 6, 2, 6, WOOD.mid); r(g, X + 15, Y + 6, 1, 6, WOOD.lo); r(g, X + 14, Y + 11, 1, 1, WOOD.nail);
  r(g, X + 12, Y + 8, 2, 4, WOOD.lo); r(g, X + 12, Y + 12, 1, 1, WOOD.hi);
  // a board fallen across the stream far below
  r(g, X + 6, Y + 3, 1, 1, WOOD.dark); r(g, X + 7, Y + 4, 2, 1, WOOD.lo); r(g, X + 9, Y + 5, 1, 1, WOOD.dark); r(g, X + 7, Y + 5, 2, 1, 'rgba(0,0,0,.35)');
  // the posts stand; the rails hang snapped, frayed at the ends
  post(g, X, Y + 1); post(g, X + 14, Y + 1); post(g, X, Y + 12, 3); post(g, X + 14, Y + 12, 3);
  r(g, X + 1, Y + 2, 4, 1, ROPE.hi); r(g, X + 5, Y + 3, 1, 1, ROPE.mid); r(g, X + 5, Y + 4, 1, 2, ROPE.lo); r(g, X + 4, Y + 6, 1, 1, ROPE.lo); r(g, X + 6, Y + 6, 1, 1, ROPE.lo);   // frayed end
  r(g, X + 11, Y + 13, 4, 1, ROPE.hi); r(g, X + 10, Y + 14, 1, 1, ROPE.lo); r(g, X + 11, Y + 15, 1, 1, ROPE.lo);
  r(g, X + 13, Y + 2, 2, 1, ROPE.mid); r(g, X + 12, Y + 3, 1, 2, ROPE.lo);
  if (p.snow) { r(g, X, Y + 5, 2, 1, SNOW); r(g, X + 14, Y + 6, 2, 1, SNOW); }
}

// v204: a boulder, lit from the top left, with a crack and a few chips; snow on its top (179: its shadow is the engine's).
export function drawRock(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 3, Y + 4, 10, 1, '#4a4743'); r(g, X + 2, Y + 5, 12, 9, '#4a4743'); r(g, X + 1, Y + 7, 14, 6, '#4a4743');
  r(g, X + 3, Y + 5, 10, 8, '#8d8a85'); r(g, X + 2, Y + 7, 12, 5, '#8d8a85');
  r(g, X + 3, Y + 5, 6, 2, '#b4b0aa'); r(g, X + 2, Y + 7, 3, 2, '#a5a29c'); r(g, X + 4, Y + 5, 2, 1, '#d0ccc4');
  r(g, X + 10, Y + 9, 4, 3, '#77746e'); r(g, X + 3, Y + 12, 10, 1, '#6f6c68');
  r(g, X + 8, Y + 6, 1, 2, '#5f5c57'); r(g, X + 9, Y + 8, 1, 2, '#5f5c57'); r(g, X + 6, Y + 10, 1, 1, '#5f5c57');
  if (p.snow) { r(g, X + 3, Y + 4, 9, 2, SNOW); r(g, X + 2, Y + 6, 4, 1, SNOW); }
}

function house(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 47, 78, 1, 'rgba(0,0,0,.25)');
  boardWall(g, X + 2, Y + 21, 76, 27, '#e8d4a8');
  chimneyArt(g, X + 58, Y - 2, 7, 9, p.snow);
  roofGable(g, 40 + X, Y + 2, 60, 19, '#a5432f', p.snow);
  [X + 8, X + 60].forEach((wx) => windowArt(g, wx, Y + 29, 12, 10, '#f2ead6', true));
  doorArt(g, X + 34, Y + 30, 12, 17, '#7a4b2a');
  r(g, X + 31, Y + 27, 18, 2, '#7a4e2c'); r(g, X + 31, Y + 27, 18, 1, '#9a6a3c');   // a little porch hood
  r(g, X + 22, Y + 33, 2, 3, '#3f2f22'); r(g, X + 21, Y + 36, 4, 1, '#e9b44c');     // a lamp by the door
  r(g, X + 30, Y + 47, 20, 1, '#8f7a5a');
}

function bin(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 15, 14, 1, 'rgba(0,0,0,.25)');
  // A slatted crate with iron corners and a hinged lid, a brass latch and a little ledger of the day's goods.
  r(g, X, Y + 5, 16, 10, '#3f2a18'); r(g, X + 1, Y + 5, 14, 9, '#8a5a32');
  for (let j = Y + 7; j < Y + 14; j += 3) { r(g, X + 1, j, 14, 1, '#6e4626'); r(g, X + 1, j + 1, 14, 1, '#a06c3e'); }
  [X + 1, X + 13].forEach((cx) => { r(g, cx, Y + 5, 2, 9, '#6f747a'); r(g, cx, Y + 5, 1, 9, '#9aa0a6'); });
  r(g, X, Y + 1, 16, 5, '#3f2a18'); r(g, X + 1, Y + 2, 14, 3, '#6e4626'); r(g, X + 1, Y + 2, 14, 1, '#a5753f');
  r(g, X + 7, Y + 4, 2, 2, '#e9b44c'); r(g, X + 7, Y + 4, 1, 1, '#fff0a0');
  r(g, X + 10, Y + 8, 3, 4, '#f4ead2'); r(g, X + 10, Y + 9, 3, 1, '#c9b48a'); r(g, X + 10, Y + 11, 2, 1, '#c9b48a');
  if (p.snow) { r(g, X, Y, 16, 2, SNOW); r(g, X + 2, Y + 2, 1, 1, SNOW); r(g, X + 12, Y + 2, 1, 1, SNOW); }
}

function well(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 15, 14, 1, 'rgba(0,0,0,.25)');
  // Posts and a little shingled roof, a crank and a bucket on its rope, over a ring of fitted stones.
  [X + 2, X + 12].forEach((px) => { r(g, px, Y + 2, 2, 7, '#6b4a2b'); r(g, px, Y + 2, 1, 7, '#8a6440'); });
  r(g, X - 1, Y, 18, 3, '#5e2419'); r(g, X, Y, 16, 2, '#a5432f'); r(g, X + 1, Y, 14, 1, '#c55a44');
  for (let x = X + 2; x < X + 15; x += 3) r(g, x, Y + 1, 1, 1, '#7d3123');
  if (p.snow) r(g, X - 1, Y - 1, 18, 2, SNOW);
  r(g, X + 3, Y + 3, 10, 1, '#5a3a24'); r(g, X + 13, Y + 3, 2, 1, '#8a8f96'); r(g, X + 14, Y + 4, 1, 2, '#8a8f96');
  r(g, X + 8, Y + 4, 1, 3, '#d9c27a'); r(g, X + 6, Y + 6, 5, 3, '#3f2a18'); r(g, X + 7, Y + 6, 3, 2, '#8a5a32'); r(g, X + 7, Y + 7, 3, 1, '#6f747a');
  r(g, X + 1, Y + 9, 14, 7, '#6f6c66'); r(g, X + 2, Y + 9, 12, 2, '#2f4a60'); r(g, X + 3, Y + 9, 4, 1, p.snow ? '#e6f0f6' : '#69aedb');
  for (let j = 0; j < 2; j++) for (let x = X + 1 + (j ? 3 : 0); x < X + 15; x += 5) { const y = Y + 11 + j * 2; r(g, x, y, 4, 2, '#a39f97'); r(g, x, y, 4, 1, '#c2beb4'); }
  r(g, X + 1, Y + 15, 14, 1, '#57534e');
}

function shop(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  // The seed stall: plank back wall, a carved sign with a sprout, a striped scalloped awning, crates of produce on a counter.
  r(g, X + 2, Y + 4, 44, 32, '#b08d55');
  for (let i = 0; i < 5; i++) { r(g, X + 2 + i * 9, Y + 4, 1, 32, '#987745'); r(g, X + 3 + i * 9, Y + 4, 1, 32, '#c4a46c'); }
  [X + 1, X + 45].forEach((px) => { r(g, px, Y + 4, 2, 32, '#6e4626'); r(g, px, Y + 4, 1, 32, '#8a5a32'); });
  r(g, X + 11, Y - 1, 26, 10, '#3f2a18'); r(g, X + 12, Y, 24, 8, '#6e4626'); r(g, X + 12, Y, 24, 1, '#8a5a32'); r(g, X + 12, Y + 7, 24, 1, '#5a3a20');
  r(g, X + 23, Y + 2, 2, 4, '#86b86a'); r(g, X + 21, Y + 2, 2, 2, '#a6d07a'); r(g, X + 25, Y + 3, 2, 2, '#86b86a'); r(g, X + 23, Y + 6, 2, 1, '#8a5a32');
  for (let i = 0; i < 6; i++) {
    const c = i % 2 ? '#f4ead2' : '#c0443a', d = i % 2 ? '#d6ccb4' : '#962f28';
    r(g, X + i * 8, Y + 11, 8, 10, c); r(g, X + i * 8, Y + 11, 8, 1, i % 2 ? '#fffaf0' : '#d8605a'); r(g, X + i * 8, Y + 18, 8, 3, d);
    r(g, X + i * 8 + 1, Y + 21, 6, 1, c); r(g, X + i * 8 + 2, Y + 22, 4, 1, c); r(g, X + i * 8 + 3, Y + 23, 2, 1, d);
  }
  r(g, X, Y + 10, 48, 1, '#5a3a20');
  if (p.snow) { r(g, X, Y + 9, 48, 2, SNOW); r(g, X + 11, Y - 2, 26, 2, SNOW); }
  r(g, X + 2, Y + 34, 44, 14, '#8a5a32'); r(g, X, Y + 32, 48, 3, '#6e4626'); r(g, X, Y + 32, 48, 1, '#a5753f'); r(g, X + 2, Y + 40, 44, 1, '#6e4626');
  for (let i = X + 5; i < X + 44; i += 8) r(g, i, Y + 35, 1, 13, '#6e4626');
  r(g, X + 2, Y + 47, 44, 1, '#3f2a18');
  [['#efe6f2', 6], ['#d8484a', 16], ['#7fbf5a', 26], ['#e8862a', 36]].forEach(([c, off]) => {
    r(g, X + off - 1, Y + 25, 9, 7, '#6e4626'); r(g, X + off, Y + 26, 7, 5, '#e2cda0'); r(g, X + off, Y + 28, 7, 1, '#c9b083');
    r(g, X + off + 1, Y + 26, 5, 2, c); r(g, X + off + 1, Y + 26, 1, 1, '#ffffff'); r(g, X + off + 3, Y + 25, 1, 1, '#5da34a');
  });
}

function workbench(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 15, 14, 1, 'rgba(0,0,0,.25)');
  r(g, X - 1, Y + 5, 18, 5, '#3f2a18'); r(g, X, Y + 6, 16, 3, '#a5753f'); r(g, X, Y + 6, 16, 1, '#c99a5e'); r(g, X, Y + 8, 16, 1, '#6e4626');
  [X + 1, X + 13].forEach((lx) => { r(g, lx, Y + 9, 2, 6, '#6e4626'); r(g, lx, Y + 9, 1, 6, '#8a5a32'); });
  r(g, X + 3, Y + 12, 10, 1, '#6e4626'); r(g, X + 4, Y + 11, 3, 1, '#c9a06a'); r(g, X + 8, Y + 11, 3, 1, '#a9b4bd');   // a shelf with offcuts and a file
  r(g, X + 1, Y + 4, 7, 2, '#a9b4bd'); r(g, X + 1, Y + 4, 7, 1, '#d6dde3'); r(g, X + 8, Y + 4, 2, 2, '#8a5a32');      // a saw
  for (let i = 0; i < 3; i++) r(g, X + 2 + i * 2, Y + 6, 1, 1, '#7f8a93');
  r(g, X + 11, Y + 1, 1, 5, '#8a5a32'); r(g, X + 10, Y + 1, 3, 2, '#7f8a93'); r(g, X + 10, Y + 1, 3, 1, '#a9b4bd');   // a hammer
  r(g, X + 13, Y + 4, 2, 2, '#e8d9b5');
  if (p.snow) r(g, X, Y + 5, 16, 1, SNOW);
}

// v202: walls of upright planks (barns, sheds, the coop): a lit and a shaded edge on each plank, a top rail under the
// eaves' shadow and a stone footing.
function plankWall(g, x, y, w, h, col, step) {
  step = step || 5;
  r(g, x, y, w, h, col);
  for (let i = x; i < x + w; i += step) { r(g, i, y, 1, h, tone(col, 0.72)); r(g, i + 1, y, 1, h, tone(col, 1.1)); }
  for (let i = x + 3; i < x + w; i += step * 2) r(g, i, y + Math.floor(h / 2), 1, 1, tone(col, 0.6));
  r(g, x, y, w, 2, tone(col, 0.6)); r(g, x, y + 2, w, 1, tone(col, 0.8));
  r(g, x, y, 1, h, tone(col, 0.75)); r(g, x + w - 1, y, 1, h, tone(col, 0.55));
  r(g, x, y + h - 2, w, 2, '#8d877e'); r(g, x, y + h - 1, w, 1, '#6f6a62');
  for (let i = x + 2; i < x + w - 1; i += 5) r(g, i, y + h - 2, 1, 1, '#6f6a62');
}
// A barn-style door: a dark frame, plank leaves with a white X brace and trim.
function braceDoor(g, x, y, w, h, col, trim) {
  r(g, x - 1, y - 1, w + 2, h + 1, '#2f241a'); r(g, x, y, w, h, col);
  for (let i = x + 2; i < x + w; i += 3) r(g, i, y, 1, h, tone(col, 0.75));
  const mid = x + Math.floor(w / 2);
  // One X per leaf, drawn as unbroken diagonals from corner to corner.
  [[x, mid - 1], [mid + 1, x + w - 1]].forEach(([a, b]) => {
    const lw = b - a, n = Math.max(lw, h - 1);
    for (let t = 0; t <= n; t++) {
      const dx = Math.round(t * lw / n), dy = Math.round(t * (h - 1) / n);
      r(g, a + dx, y + dy, 1, 1, trim); r(g, b - dx, y + dy, 1, 1, trim);
    }
  });
  r(g, x, y, w, 1, trim); r(g, x, y + h - 1, w, 1, trim); r(g, x, y, 1, h, trim); r(g, x + w - 1, y, 1, h, trim); r(g, mid - 1, y, 2, h, trim);
  r(g, x - 2, y + h, w + 4, 1, '#a8a196');
}
function coop(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 2, Y + 31, 44, 1, 'rgba(0,0,0,.25)');
  plankWall(g, X + 3, Y + 12, 42, 19, '#b5452f', 4);
  roofGable(g, X + 24, Y, 24, 11, '#6b5a48', p.snow);
  r(g, X + 3, Y + 13, 1, 18, '#f4ead2'); r(g, X + 44, Y + 13, 1, 18, '#f4ead2');
  braceDoor(g, X + 19, Y + 18, 10, 12, '#5c371e', '#f4ead2');
  r(g, X + 22, Y + 14, 4, 3, '#2f241a'); r(g, X + 23, Y + 15, 2, 2, '#e9c46a');          // a little round vent
  [X + 7, X + 34].forEach((wx) => windowArt(g, wx, Y + 16, 7, 6, '#f4ead2'));
  for (let i = 0; i < 4; i++) r(g, X + 12 + i * 2, Y + 30 - i, 2, 1, '#a5753f');         // the hens' ramp
  r(g, X + 36, Y + 28, 3, 2, '#f4ead2'); r(g, X + 39, Y + 29, 2, 1, '#e9b44c');          // a stray feather and seed
}

function cave(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  // A rocky face of stacked boulders, lit from the top left, round a timbered mine mouth.
  r(g, X + 2, Y + 4, 44, 28, '#6f6862'); r(g, X + 6, Y, 36, 4, '#6f6862'); r(g, X, Y + 10, 48, 22, '#6f6862');
  [[2, 10, 10, 8], [8, 2, 12, 7], [20, 0, 10, 5], [30, 2, 12, 8], [38, 10, 10, 9], [0, 20, 9, 10], [40, 20, 8, 10]].forEach(([a, b, w, hh]) => {
    r(g, X + a, Y + b, w, hh, '#7d766f'); r(g, X + a, Y + b, w, 1, '#9a928a'); r(g, X + a, Y + b, 1, hh, '#8c847c'); r(g, X + a, Y + b + hh - 1, w, 1, '#57514c');
  });
  r(g, X + 16, Y + 8, 16, 2, '#120e0c'); r(g, X + 14, Y + 10, 20, 2, '#120e0c'); r(g, X + 12, Y + 12, 24, 20, '#120e0c');
  r(g, X + 13, Y + 13, 22, 3, '#1f1814');
  const beam = (x, y, w, hh) => { r(g, x, y, w, hh, '#6b4a2b'); r(g, x, y, 1, hh, '#8a6440'); r(g, x + w - 1, y, 1, hh, '#4e3420'); };
  beam(X + 11, Y + 10, 2, 22); beam(X + 35, Y + 10, 2, 22);
  r(g, X + 10, Y + 9, 28, 2, '#7a5634'); r(g, X + 10, Y + 9, 28, 1, '#9a7650');
  r(g, X + 14, Y + 12, 2, 2, '#e9b44c'); r(g, X + 14, Y + 14, 1, 2, '#3f2f22');                // a lantern
  r(g, X + 16, Y + 30, 16, 1, '#4e3420'); r(g, X + 18, Y + 28, 1, 3, '#4e3420'); r(g, X + 29, Y + 28, 1, 3, '#4e3420');   // rails
  if (p.snow) { r(g, X + 6, Y, 36, 2, SNOW); r(g, X + 2, Y + 4, 8, 1, SNOW); r(g, X + 38, Y + 4, 8, 1, SNOW); r(g, X + 10, Y + 8, 28, 1, SNOW); r(g, X, Y + 10, 3, 1, SNOW); r(g, X + 45, Y + 10, 3, 1, SNOW); }
}

function barn(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 2, Y + 31, 60, 1, 'rgba(0,0,0,.25)');
  plankWall(g, X + 3, Y + 12, 58, 19, '#9a3a27', 5);
  roofGable(g, X + 32, Y, 28, 11, '#5a4a3a', p.snow);
  r(g, X + 3, Y + 12, 1, 19, '#f4ead2'); r(g, X + 60, Y + 12, 1, 19, '#f4ead2');
  // The hayloft door, half open on hay.
  r(g, X + 25, Y + 2, 14, 8, '#2f241a'); r(g, X + 26, Y + 3, 12, 6, '#f4ead2'); r(g, X + 27, Y + 4, 10, 5, '#3f3226');
  r(g, X + 27, Y + 6, 10, 3, '#e2c46a'); r(g, X + 28, Y + 5, 3, 1, '#f2dc8a'); r(g, X + 31, Y + 3, 2, 6, '#f4ead2');
  r(g, X + 31, Y, 2, 2, '#6b5a48'); r(g, X + 32, Y + 1, 1, 2, '#c9c2b4');                 // the pulley
  braceDoor(g, X + 22, Y + 16, 20, 14, '#5c371e', '#f4ead2');
  [X + 7, X + 50].forEach((wx) => { windowArt(g, wx, Y + 17, 7, 6, '#f4ead2'); });
  r(g, X + 5, Y + 27, 6, 3, '#e2c46a'); r(g, X + 5, Y + 27, 6, 1, '#f2dc8a'); r(g, X + 6, Y + 28, 4, 1, '#c9a84a');   // a hay bale
}

function cottage(g, p, o) {
  const X = o.x * T, Y = o.y * T, roof = o.roof || '#a5432f';
  r(g, X + 2, Y + 31, 44, 1, 'rgba(0,0,0,.25)');
  boardWall(g, X + 4, Y + 13, 40, 18, '#e8d4a8');
  chimneyArt(g, X + 34, Y - 3, 5, 7, p.snow);
  roofGable(g, X + 24, Y, 24, 12, roof, p.snow);
  doorArt(g, X + 19, Y + 19, 10, 11, '#7a4b2a');
  [X + 7, X + 33].forEach((wx) => windowArt(g, wx, Y + 18, 8, 6, '#f2ead6', true));
}

function board(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 4, Y + 15, 24, 1, 'rgba(0,0,0,.25)');
  [X + 5, X + 25].forEach((px) => { r(g, px, Y + 8, 2, 8, '#6b4a2b'); r(g, px, Y + 8, 1, 8, '#8a6440'); });
  r(g, X + 1, Y - 1, 30, 13, '#3f2a18'); r(g, X + 2, Y, 28, 11, '#8a5a32'); r(g, X + 3, Y + 1, 26, 9, '#c4a26a');
  for (let j = Y + 3; j < Y + 10; j += 3) r(g, X + 3, j, 26, 1, '#b08d55');
  r(g, X + 2, Y, 28, 1, '#a5753f'); r(g, X + 1, Y - 2, 30, 2, '#6e4626'); r(g, X + 1, Y - 2, 30, 1, '#94673d');   // a little roof
  [[5, 2, '#f4ead2'], [12, 3, '#e8d9b5'], [19, 2, '#f4ead2'], [24, 4, '#e8d9b5']].forEach(([a, b, c]) => {
    r(g, X + a, Y + b + 1, 5, 5, 'rgba(0,0,0,.18)'); r(g, X + a, Y + b, 5, 5, c);
    r(g, X + a + 1, Y + b + 2, 3, 1, '#a89a7a'); r(g, X + a + 1, Y + b + 3, 2, 1, '#a89a7a'); r(g, X + a + 2, Y + b, 1, 1, '#d8484a');
  });
  if (p.snow) r(g, X + 1, Y - 3, 30, 2, SNOW);
}

function fountain(g, p, o) {
  const X = o.x * T, Y = o.y * T, water = p.snow ? '#cfe3ee' : p.water, hi = p.snow ? '#ffffff' : p.ripple;
  r(g, X + 1, Y + 30, 30, 1, 'rgba(0,0,0,.25)');
  // A basin of dressed stone with a lit rim, water with ripples, a two-tier column and a spout.
  r(g, X, Y + 5, 32, 26, '#5f5c57'); r(g, X + 1, Y + 6, 30, 24, '#9a958e');
  for (let x = X + 1; x < X + 31; x += 6) r(g, x, Y + 24, 1, 6, '#7f7a74');
  r(g, X + 1, Y + 24, 30, 1, '#7f7a74');
  r(g, X + 1, Y + 4, 30, 3, '#b4b0aa'); r(g, X + 2, Y + 4, 28, 1, '#d4d0c8'); r(g, X + 1, Y + 29, 30, 2, '#6f6c68');
  r(g, X + 4, Y + 8, 24, 15, water); r(g, X + 4, Y + 8, 24, 2, 'rgba(0,0,0,.18)');
  r(g, X + 7, Y + 12, 6, 1, hi); r(g, X + 18, Y + 19, 6, 1, hi); r(g, X + 6, Y + 17, 3, 1, hi); r(g, X + 22, Y + 13, 4, 1, hi);
  r(g, X + 13, Y + 3, 6, 16, '#6f6c68'); r(g, X + 14, Y + 2, 4, 16, '#b4b0aa'); r(g, X + 14, Y + 2, 1, 16, '#d4d0c8');
  r(g, X + 11, Y + 9, 10, 2, '#9a958e'); r(g, X + 11, Y + 9, 10, 1, '#c9c5be');
  r(g, X + 12, Y, 8, 3, '#c9c5be'); r(g, X + 12, Y, 8, 1, '#e4e0d8');
  if (!p.snow) { r(g, X + 15, Y - 2, 2, 2, '#bfe6f6'); r(g, X + 12, Y + 3, 1, 5, 'rgba(191,230,246,.8)'); r(g, X + 19, Y + 3, 1, 5, 'rgba(191,230,246,.8)'); r(g, X + 10, Y + 11, 1, 6, 'rgba(191,230,246,.7)'); r(g, X + 21, Y + 11, 1, 6, 'rgba(191,230,246,.7)'); }
  else { r(g, X + 12, Y - 1, 8, 1, SNOW); r(g, X + 1, Y + 3, 30, 1, SNOW); r(g, X + 11, Y + 8, 10, 1, SNOW); }
}

function table(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 15, 30, 1, 'rgba(0,0,0,.25)');
  [X + 3, X + 27].forEach((lx) => { r(g, lx, Y + 9, 2, 6, '#6e4626'); r(g, lx, Y + 9, 1, 6, '#8a5a32'); });
  r(g, X + 5, Y + 12, 22, 1, '#6e4626');
  r(g, X - 1, Y + 4, 34, 7, '#3f2a18'); r(g, X, Y + 5, 32, 5, '#94673d'); r(g, X, Y + 5, 32, 1, '#b08250'); r(g, X, Y + 9, 32, 1, '#6e4626');
  for (let i = X + 8; i < X + 32; i += 8) r(g, i, Y + 5, 1, 4, '#7a5432');
  if (p.snow) r(g, X - 1, Y + 3, 34, 2, SNOW);
}

function greenhouse(g, p, o) {
  const X = o.x * T, Y = o.y * T, glass = '#bfe0ec', frame = '#5a4a3a';
  r(g, X + 2, Y + 31, 60, 1, 'rgba(0,0,0,.25)');
  // Glass walls: panes lighter at the top, a reflection streak per pane, plants showing through.
  r(g, X + 2, Y + 10, 60, 21, glass); r(g, X + 2, Y + 21, 60, 10, '#a6d2e2');
  [[6, 23], [10, 22], [40, 22], [46, 24], [52, 23], [56, 22]].forEach(([a, b]) => { r(g, X + a, Y + b, 3, 31 - b - 2, '#4f9440'); r(g, X + a - 1, Y + b, 5, 2, '#86c86a'); r(g, X + a, Y + b - 1, 2, 1, '#e2707a'); });
  for (let i = 0; i < 5; i++) { const px = X + 3 + i * 12; r(g, px + 2, Y + 12, 1, 4, '#eef8fc'); r(g, px + 3, Y + 12, 1, 2, '#eef8fc'); r(g, px + 4, Y + 23, 1, 3, '#d8eef6'); }
  for (let i = 0; i < 6; i++) { r(g, X + 2 + i * 12, Y + 10, 2, 21, frame); r(g, X + 2 + i * 12, Y + 10, 1, 21, tone(frame, 1.3)); }
  r(g, X + 2, Y + 20, 60, 1, frame); r(g, X + 2, Y + 28, 60, 3, '#8d877e'); r(g, X + 2, Y + 30, 60, 1, '#6f6a62');
  // The glass roof: frames on every third row, lit glass between.
  for (let j = 0; j < 10; j++) {
    const x0 = X + 12 - j, w = 40 + 2 * j;
    r(g, x0, Y + j, w, 1, j % 3 === 0 ? frame : j % 3 === 1 ? '#e2f2f8' : '#a6d2e2');
    if (j % 3) for (let x = x0 + 4; x < x0 + w; x += 8) r(g, x, Y + j, 1, 1, frame);
  }
  r(g, X + 2, Y + 9, 60, 2, '#3f3226');
  if (p.snow) { for (let j = 0; j < 2; j++) r(g, X + 12 - j, Y + j, 40 + 2 * j, 1, SNOW); r(g, X + 2, Y + 9, 60, 1, SNOW); }
  doorArt(g, X + 18, Y + 18, 12, 12, '#7a4b2a');
  r(g, X + 19, Y + 19, 10, 4, '#bfe0ec'); r(g, X + 20, Y + 19, 2, 2, '#eef8fc'); r(g, X + 24, Y + 19, 1, 4, '#5a3a24');
}

function trough(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 15, 14, 1, 'rgba(0,0,0,.25)');
  r(g, X, Y + 5, 16, 10, '#3f2a18'); r(g, X + 1, Y + 6, 14, 8, '#6e4626'); r(g, X + 1, Y + 6, 14, 1, '#94673d');
  r(g, X + 2, Y + 7, 12, 4, p.snow ? '#cfe3ee' : '#3f7fb0'); r(g, X + 3, Y + 8, 5, 1, p.snow ? '#ffffff' : '#69aedb');
  r(g, X + 1, Y + 11, 14, 1, '#5a3a20'); [X + 4, X + 11].forEach((bx) => r(g, bx, Y + 6, 1, 8, '#6f747a'));
  r(g, X + 1, Y + 14, 14, 1, '#4e331f');
}

function stable(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 31, 30, 1, 'rgba(0,0,0,.25)');
  plankWall(g, X + 2, Y + 12, 28, 19, '#8a5a32', 4);
  roofGable(g, X + 16, Y + 2, 12, 9, '#7a4a2a', p.snow);
  // A half door: the top open on the dark stall, a horseshoe over it.
  r(g, X + 8, Y + 17, 16, 14, '#2f241a'); r(g, X + 9, Y + 18, 14, 6, '#1f1812');
  r(g, X + 10, Y + 22, 12, 1, '#3f2f22'); r(g, X + 12, Y + 19, 8, 1, '#c9a06a'); r(g, X + 13, Y + 20, 6, 2, '#e2c46a');   // a hay rack in the dark stall
  braceDoor(g, X + 9, Y + 24, 14, 6, '#6e4626', '#c9a06a');
  r(g, X + 14, Y + 14, 4, 1, '#c9c2b4'); r(g, X + 14, Y + 14, 1, 2, '#c9c2b4'); r(g, X + 17, Y + 14, 1, 2, '#c9c2b4');
  r(g, X + 3, Y + 26, 4, 4, '#e2c46a'); r(g, X + 3, Y + 26, 4, 1, '#f2dc8a');               // hay
}

// The pet's water bowl: a tile, so it is drawn with the map (the water in it is drawn by systems/pets.js).
export function drawBowl(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 3, Y + 12, 10, 1, 'rgba(0,0,0,.25)'); r(g, X + 3, Y + 8, 10, 4, '#b5452f'); r(g, X + 4, Y + 7, 8, 1, '#d9644a'); r(g, X + 5, Y + 8, 6, 2, '#3f3226');
}

// v30: buildings the player places (systems/sites.js). o.w and o.h are the footprint in tiles.
function shed(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 2, Y + 31, 44, 1, 'rgba(0,0,0,.25)');
  plankWall(g, X + 3, Y + 12, 42, 19, '#a5753f', 6);
  roofGable(g, X + 24, Y + 1, 22, 10, '#5f6870', p.snow);
  braceDoor(g, X + 18, Y + 18, 12, 12, '#5c371e', '#c9a06a');
  [X + 6, X + 35].forEach((wx) => windowArt(g, wx, Y + 16, 7, 6, '#d9c6a0'));
  r(g, X + 40, Y + 22, 1, 8, '#6b4a2b'); r(g, X + 39, Y + 21, 3, 2, '#a9b4bd');             // a spade leaning by the wall
}
// v160: the mere's boathouse, 3 x 2: plank walls, a slate roof, wide doors onto the water (shut).
function boathouse(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 2, Y + 31, 44, 1, 'rgba(0,0,0,.25)');
  plankWall(g, X + 3, Y + 12, 42, 19, '#7a5a3a', 6);
  roofGable(g, X + 24, Y + 1, 22, 10, '#4a5a66', p.snow);
  braceDoor(g, X + 30, Y + 16, 12, 14, '#3f2c1c', '#8a6a4a');                               // the boat doors, toward the dock
  r(g, X + 7, Y + 16, 14, 6, '#2f241a'); r(g, X + 8, Y + 17, 12, 4, '#3f6b8a'); r(g, X + 8, Y + 17, 12, 1, '#5f8fb5');   // the sign
  r(g, X + 10, Y + 19, 8, 1, '#e8d9b5'); r(g, X + 17, Y + 18, 2, 3, '#e8d9b5');             // an oar on it
  for (let i = 0; i < 3; i++) r(g, X + 6 + i * 3, Y + 26, 2, 4, i % 2 ? '#c9b48a' : '#e8d9b5');   // a coil of rope
}
function mill(g, p, o) {
  const X = o.x * T, Y = o.y * T, a = 0.4;
  r(g, X + 1, Y + 31, 30, 1, 'rgba(0,0,0,.25)');
  // A tapering stone tower, lit on the left.
  for (let j = 0; j < 21; j++) {
    const k = Math.floor(j / 7), x0 = X + 7 - k, w = 18 + 2 * k;
    r(g, x0, Y + 10 + j, w, 1, '#d9caa6'); r(g, x0, Y + 10 + j, 3, 1, '#ece0c2'); r(g, x0 + w - 3, Y + 10 + j, 3, 1, '#b8a888');
    if (j % 4 === 3) for (let x = x0 + (j % 8 === 3 ? 1 : 4); x < x0 + w; x += 6) r(g, x, Y + 10 + j, 3, 1, '#c4b694');
  }
  roofGable(g, X + 16, Y + 4, 8, 5, '#8a3a2a', p.snow);
  doorArt(g, X + 13, Y + 22, 6, 8, '#6e4626');
  windowArt(g, X + 14, Y + 14, 4, 4, '#ece0c2');
  if (!p.noSails) millSails(g, X, Y, a);   // v302: the background leaves them out; systems/lively.js turns them
}
// The mill's sails at angle a, around the hub at (X + 16, Y + 9): a dark spar with one panel of cloth beside it,
// ribbed every third pixel.
export function millSails(g, X, Y, a) {
  for (let k = 0; k < 4; k++) {
    const ang = a + k * Math.PI / 2, c = Math.cos(ang), sn = Math.sin(ang);
    for (let i = 2; i < 13; i++) {
      const x = X + 16 + Math.round(c * i), y = Y + 9 + Math.round(sn * i);
      if (i > 3) for (let d = 1; d <= 3; d++) r(g, x + Math.round(-sn * d), y + Math.round(c * d), 1, 1, i % 3 === 0 || d === 3 ? '#c9b48a' : '#f4ead2');
    }
    for (let i = 2; i < 13; i++) r(g, X + 16 + Math.round(c * i), Y + 9 + Math.round(sn * i), 1, 1, '#6e4626');
  }
  r(g, X + 15, Y + 8, 3, 3, '#5c371e'); r(g, X + 15, Y + 8, 1, 1, '#8a5a32');
}
function clocktower(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 3, Y + 31, 26, 1, 'rgba(0,0,0,.25)');
  r(g, X + 8, Y + 4, 16, 27, '#e9c46a'); r(g, X + 8, Y + 4, 3, 27, '#f6dc8a'); r(g, X + 21, Y + 4, 3, 27, '#c9a43a');
  for (let j = Y + 8; j < Y + 29; j += 4) r(g, X + 8, j, 16, 1, '#d6b058');
  r(g, X + 7, Y + 4, 18, 2, '#c9a43a'); r(g, X + 7, Y + 21, 18, 1, '#c9a43a');
  r(g, X + 7, Y + 29, 18, 2, '#8d877e'); r(g, X + 7, Y + 30, 18, 1, '#6f6a62');
  roofGable(g, X + 16, Y - 4, 2, 7, '#b5452f', p.snow);
  r(g, X + 15, Y - 7, 2, 3, '#c9a43a'); r(g, X + 15, Y - 8, 2, 1, '#f6dc8a');               // the finial
  // The clock face: a round dial with hour marks and hands.
  r(g, X + 11, Y + 8, 10, 12, '#3f2f22'); r(g, X + 10, Y + 9, 12, 10, '#3f2f22');
  r(g, X + 11, Y + 9, 10, 10, '#fffbe8'); r(g, X + 12, Y + 9, 8, 1, '#fff'); 
  [[16, 10], [16, 17], [12, 13], [20, 13]].forEach(([a, b]) => r(g, X + a - (a === 16 ? 0 : 0), Y + b, 1, 1, '#8a6a3a'));
  r(g, X + 16, Y + 11, 1, 3, '#2b211a'); r(g, X + 16, Y + 14, 3, 1, '#2b211a');
  doorArt(g, X + 13, Y + 23, 6, 6, '#8a5a32');
}
// v31: the fish pond (stone rim, water) and the slime pen (fence, trough). What lives there is drawn by sprites.js.
function pond(g, p, o) {
  const X = o.x * T, Y = o.y * T, w = o.w * T, h = o.h * T;
  // A rim of fitted stones, lit on top, around the water.
  r(g, X + 1, Y + 2, w - 2, h - 3, '#8d8a84');
  for (let x = X + 1; x < X + w - 1; x += 6) for (const yy of [Y + 2, Y + h - 5]) { r(g, x, yy, 5, 3, '#a39f97'); r(g, x, yy, 5, 1, '#c2beb4'); r(g, x + 5, yy, 1, 3, '#6f6c66'); }
  for (let y = Y + 5; y < Y + h - 5; y += 6) for (const xx of [X + 1, X + w - 4]) { r(g, xx, y, 3, 5, '#a39f97'); r(g, xx, y, 3, 1, '#c2beb4'); r(g, xx, y + 5, 3, 1, '#6f6c66'); }
  const water = p.snow ? '#bcd4e6' : p.water;
  r(g, X + 4, Y + 5, w - 8, h - 10, water); r(g, X + 4, Y + 5, w - 8, 2, 'rgba(0,0,0,.18)'); r(g, X + 4, Y + 7, 2, h - 12, 'rgba(0,0,0,.1)');
  for (let i = 0; i < 3; i++) r(g, X + 8 + i * 12, Y + 14 + (i % 2) * 10, 6, 1, p.snow ? '#e6f0f6' : p.ripple);
  if (!p.snow) { r(g, X + w - 14, Y + h - 14, 5, 3, '#4f9440'); r(g, X + w - 13, Y + h - 15, 3, 1, '#86c86a'); r(g, X + w - 12, Y + h - 14, 1, 1, '#f4ead2'); }   // a lily pad
  else r(g, X + 6, Y + 8, 8, 1, '#ffffff');
}
function slimepen(g, p, o) {
  const X = o.x * T, Y = o.y * T, w = o.w * T, h = o.h * T;
  r(g, X + 1, Y + 3, w - 2, h - 4, p.snow ? '#e6e2d6' : '#7a8f5a');
  if (!p.snow) for (let i = 0; i < 14; i++) r(g, X + 6 + (i * 37) % (w - 12), Y + 10 + (i * 23) % (h - 20), 1, 2, i % 2 ? '#8faa6a' : '#647a48');
  const post = (x, y, hh) => { r(g, x, y, 2, hh, '#8a5a32'); r(g, x, y, 1, hh, '#a5753f'); r(g, x, y, 2, 1, '#c99a5e'); };
  for (let x = X + 1; x < X + w - 1; x += 6) { post(x, Y + 2, 6); post(x, Y + h - 7, 6); }
  for (let y = Y + 2; y < Y + h - 3; y += 6) { post(X + 1, y, 6); post(X + w - 3, y, 6); }
  [Y + 4, Y + h - 5].forEach((yy) => { r(g, X + 1, yy, w - 2, 1, '#a5753f'); r(g, X + 1, yy + 1, w - 2, 1, '#6e4626'); });
  [X + 1, X + w - 3].forEach((xx) => r(g, xx, Y + 2, 2, h - 3, 'rgba(110,70,38,.6)'));
  r(g, X + 5, Y + h - 15, 18, 8, '#3f2c1c'); r(g, X + 6, Y + h - 14, 16, 6, '#6e4626'); r(g, X + 7, Y + h - 13, 14, 3, '#5d7a90'); r(g, X + 8, Y + h - 13, 5, 1, '#8fb0c4');   // the trough
}
// v32: the helper hut (a round thatched hut) and a waystone (a tall carved stone).
function helperhut(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 2, Y + 31, 28, 1, 'rgba(0,0,0,.25)');
  // Wattle walls, then a domed thatch in layers, each with straw ends hanging over the next.
  r(g, X + 5, Y + 16, 22, 15, '#a07a4f');
  for (let j = Y + 18; j < Y + 29; j += 3) for (let x = X + 5 + ((j / 3) % 2 ? 0 : 2); x < X + 27; x += 4) r(g, x, j, 2, 1, '#8a6640');
  r(g, X + 5, Y + 16, 22, 2, '#6e5032'); r(g, X + 5, Y + 29, 22, 2, '#8d877e');
  for (let j = 0; j < 12; j++) {
    const x0 = X + 14 - j, w = 4 + 2 * j;
    r(g, x0, Y + 4 + j, w, 1, j % 3 === 2 ? '#a07a2a' : j % 3 === 0 ? '#d9b65a' : '#c9a24a');
    if (j % 3 === 2) for (let x = x0 + 1; x < x0 + w; x += 2) r(g, x, Y + 5 + j, 1, 1, '#b8913a');
  }
  r(g, X + 15, Y + 2, 2, 3, '#8a6640');
  if (p.snow) { r(g, X + 11, Y + 4, 10, 2, SNOW); r(g, X + 9, Y + 6, 14, 1, SNOW); r(g, X + 8, Y + 9, 2, 1, SNOW); r(g, X + 21, Y + 10, 2, 1, SNOW); }
  r(g, X + 12, Y + 21, 8, 10, '#2f241a'); r(g, X + 13, Y + 22, 6, 9, '#3f3226'); r(g, X + 14, Y + 23, 4, 2, '#7fcf6a'); r(g, X + 15, Y + 23, 1, 1, '#c6f0b0');
}
// v169: the fortune statue, a figure on a plinth with open hands, gilded.
function statue(g, p, o) {
  const X = o.x * T, Y = o.y * T, gold = '#e2b23a', dark = '#a5752a', lite = '#f6d870';
  r(g, X + 2, Y + 31, 12, 1, 'rgba(0,0,0,.25)');
  // A stepped plinth, then a robed figure with open hands, lit from the left.
  r(g, X + 1, Y + 27, 14, 4, '#6f6c66'); r(g, X + 1, Y + 27, 14, 1, '#a39f97');
  r(g, X + 2, Y + 23, 12, 4, '#8d8a84'); r(g, X + 2, Y + 23, 12, 1, '#c2beb4'); r(g, X + 12, Y + 23, 2, 4, '#6f6c66');
  r(g, X + 6, Y + 25, 4, 1, '#c9a43a');
  r(g, X + 5, Y + 2, 6, 6, '#7a5420'); r(g, X + 6, Y + 3, 4, 4, gold); r(g, X + 6, Y + 3, 1, 3, lite); r(g, X + 9, Y + 4, 1, 3, dark);
  r(g, X + 4, Y + 7, 8, 17, '#7a5420'); r(g, X + 5, Y + 8, 6, 15, gold); r(g, X + 5, Y + 8, 1, 15, lite); r(g, X + 10, Y + 8, 1, 15, dark);
  r(g, X + 7, Y + 12, 1, 11, dark); r(g, X + 5, Y + 18, 6, 1, dark);
  r(g, X + 1, Y + 11, 4, 3, '#7a5420'); r(g, X + 2, Y + 12, 3, 1, gold); r(g, X + 11, Y + 11, 4, 3, '#7a5420'); r(g, X + 11, Y + 12, 3, 1, gold);
  r(g, X + 2, Y + 11, 1, 1, lite); r(g, X + 13, Y + 11, 1, 1, lite);
  r(g, X + 7, Y + 4, 1, 1, '#fff2c0'); r(g, X + 6, Y + 9, 1, 2, '#fff2c0');
  if (p.snow) { r(g, X + 5, Y + 1, 6, 1, SNOW); r(g, X + 1, Y + 10, 4, 1, SNOW); r(g, X + 11, Y + 10, 4, 1, SNOW); r(g, X + 1, Y + 26, 14, 1, SNOW); }
}
function waystone(g, p, o) {
  const X = o.x * T, Y = o.y * T, hollow = o.site === 'wayhollow', rune = hollow ? '#b98ae0' : '#69aedb', glow = hollow ? '#e6d4fb' : '#cfeaf8';
  r(g, X + 3, Y + 31, 10, 1, 'rgba(0,0,0,.25)');
  r(g, X + 3, Y + 4, 10, 25, '#3f3c38');
  r(g, X + 4, Y + 4, 8, 25, '#8d8a84'); r(g, X + 5, Y + 2, 6, 2, '#8d8a84'); r(g, X + 4, Y + 3, 8, 1, '#3f3c38');
  r(g, X + 4, Y + 4, 2, 25, '#b5b1a8'); r(g, X + 10, Y + 4, 2, 25, '#6f6c66'); r(g, X + 5, Y + 2, 2, 2, '#c8c4ba');
  [[6, 20], [8, 24], [5, 26]].forEach(([a, b]) => r(g, X + a, Y + b, 2, 1, '#77746d'));          // cracks
  r(g, X + 7, Y + 8, 2, 9, rune); r(g, X + 6, Y + 11, 4, 2, rune); r(g, X + 6, Y + 8, 1, 1, rune); r(g, X + 9, Y + 16, 1, 1, rune); r(g, X + 7, Y + 9, 1, 2, glow);
  if (!p.snow) { r(g, X + 4, Y + 25, 3, 2, '#5f8a4a'); r(g, X + 10, Y + 23, 2, 2, '#5f8a4a'); }     // moss
  else r(g, X + 4, Y + 2, 8, 2, SNOW);
  r(g, X + 2, Y + 28, 12, 3, '#6a6862'); r(g, X + 2, Y + 28, 12, 1, '#8a8780');
}
function scaffold(g, p, o) {
  const X = o.x * T, Y = o.y * T, w = o.w * T, h = o.h * T;
  r(g, X + 2, Y + h - 4, w - 4, 3, '#a5753f'); r(g, X + 2, Y + h - 4, w - 4, 1, '#c99a5e'); r(g, X + 2, Y + h - 2, w - 4, 1, '#6e4626');
  for (let x = 3; x < w - 2; x += 10) { r(g, X + x, Y + 6, 2, h - 9, '#8a5a32'); r(g, X + x, Y + 6, 1, h - 9, '#a5753f'); }
  [Y + 8, Y + h / 2].forEach((yy) => { r(g, X + 2, yy, w - 4, 2, '#8a5a32'); r(g, X + 2, yy, w - 4, 1, '#a5753f'); });
  for (let x = 3; x + 10 < w - 2; x += 10) for (let i = 0; i < 10; i++) r(g, X + x + i, Y + 10 + Math.round(i * (h / 2 - 10) / 10), 1, 1, '#6e4626');   // cross braces
  r(g, X + 6, Y + h - 10, 8, 6, '#9aa3ab'); r(g, X + 6, Y + h - 10, 8, 1, '#c4ccd2'); r(g, X + 7, Y + h - 8, 6, 1, '#7f8a93');   // stone blocks
  r(g, X + w - 14, Y + h - 9, 8, 5, '#b08a5a'); r(g, X + w - 14, Y + h - 9, 8, 1, '#d0aa7a'); r(g, X + w - 12, Y + h - 7, 1, 3, '#8a6a3a');   // planks
}

// v37: the Wardens' Lodge, a log cabin by the Hollow with crossed blades over the door.
function lodge(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 31, 46, 1, 'rgba(0,0,0,.3)');
  // Log walls: round logs with lit tops and cut ends at the corners.
  r(g, X + 3, Y + 10, 42, 21, '#6e4626');
  for (let j = Y + 10; j < Y + 30; j += 3) {
    r(g, X + 3, j, 42, 1, '#8a5a32'); r(g, X + 3, j + 2, 42, 1, '#4e3018');
    [X + 2, X + 44].forEach((ex) => { r(g, ex, j, 2, 3, '#c99a5e'); r(g, ex, j + 2, 2, 1, '#8a6a3e'); });
  }
  r(g, X + 3, Y + 10, 42, 2, 'rgba(0,0,0,.3)');
  r(g, X + 2, Y + 29, 44, 2, '#7a746c'); r(g, X + 2, Y + 30, 44, 1, '#5f5a52');
  chimneyArt(g, X + 36, Y - 8, 4, 8, p.snow);
  roofGable(g, X + 24, Y - 6, 20, 13, '#4f3a2a', p.snow);
  doorArt(g, X + 19, Y + 17, 10, 13, '#5c371e');
  [X + 6, X + 34].forEach((wx) => { windowArt(g, wx, Y + 17, 8, 6, '#c99a5e'); r(g, wx + 1, Y + 18, 6, 2, '#e9c46a'); r(g, wx + 1, Y + 20, 6, 3, '#d9a441'); r(g, wx + 4, Y + 18, 1, 5, '#c99a5e'); });
  // An antler sign over the door.
  r(g, X + 17, Y + 8, 14, 7, '#3f2f22'); r(g, X + 18, Y + 9, 12, 5, '#a5753f'); r(g, X + 18, Y + 9, 12, 1, '#c99a5e');
  for (let i = 0; i < 5; i++) { r(g, X + 20 + i, Y + 13 - i, 1, 1, '#ece4d6'); r(g, X + 27 - i, Y + 13 - i, 1, 1, '#ece4d6'); }
  r(g, X + 20, Y + 10, 1, 1, '#ece4d6'); r(g, X + 27, Y + 10, 1, 1, '#ece4d6');
}

// v46: a town shop, 3 by 2 tiles: walls, roof and a sign by kind (store, smithy, carpenter).
export const FRONT = {
  store:     { wall: '#e2cda0', line: '#c9b083', roof: '#c0443a', door: '#7a4b2a' },
  smithy:    { wall: '#8a8f96', line: '#6f747a', roof: '#3f3a36', door: '#3f2f22' },
  carpenter: { wall: '#b08d55', line: '#987745', roof: '#5d7a4a', door: '#6e4626' },
  tavern:    { wall: '#8a5a32', line: '#6e4626', roof: '#7a2f2a', door: '#3f2f22' },   // v47
  clinic:    { wall: '#eef2f4', line: '#d0d8dc', roof: '#4f7a9a', door: '#5a6a7a' },
  hall:      { wall: '#d9c9a6', line: '#c0ae86', roof: '#5a4a6a', door: '#5c371e' },   // v53
  oasis:     { wall: '#e8cf9a', line: '#d0b47a', roof: '#3f8a8a', door: '#6e4626' },   // v64: the dunes
  museum:    { wall: '#cfc6b4', line: '#b5ab96', roof: '#3f5a6a', door: '#4e3a26' },   // v68
  ranch:     { wall: '#c98a5a', line: '#a87048', roof: '#7a2f2a', door: '#5c371e' },   // v69
  theatre:   { wall: '#7a2f3a', line: '#5f2430', roof: '#2b2333', door: '#c9a43a' },   // v70
  casino:    { wall: '#5a3a5a', line: '#4a2e4a', roof: '#c9a43a', door: '#2b211a' },
};
function storefront(g, p, o) {
  const X = o.x * T, Y = o.y * T, f = FRONT[o.kind];
  r(g, X + 1, Y + 31, 46, 1, 'rgba(0,0,0,.3)');
  boardWall(g, X + 2, Y + 10, 44, 21, f.wall, f.line);
  roofGable(g, X + 24, Y - 4, 24, 12, f.roof, p.snow);
  doorArt(g, X + 19, Y + 18, 10, 12, f.door);
  [X + 5, X + 34].forEach((wx) => windowArt(g, wx, Y + 18, 9, 6, tone(f.wall, 1.25)));
  // The shop sign: a framed board under the eaves.
  r(g, X + 15, Y + 10, 18, 8, '#2f241a'); r(g, X + 16, Y + 11, 16, 6, '#e8d9b5'); r(g, X + 16, Y + 11, 16, 1, '#f6ecd2'); r(g, X + 16, Y + 16, 16, 1, '#c9b48a');
  r(g, X + 15, Y + 18, 18, 1, 'rgba(0,0,0,.25)');
  if (o.kind === 'store') { r(g, X + 19, Y + 13, 3, 2, '#7fbf5a'); r(g, X + 23, Y + 13, 3, 2, '#d8484a'); r(g, X + 27, Y + 13, 2, 2, '#e8862a');
    for (let i = 0; i < 6; i++) { r(g, X + 2 + i * 7, Y + 9, 7, 3, i % 2 ? '#f4ead2' : '#c0443a'); r(g, X + 2 + i * 7, Y + 12, 7, 1, i % 2 ? '#d6ccb4' : '#962f28'); } }
  if (o.kind === 'smithy') { r(g, X + 20, Y + 13, 8, 2, '#3f3a36'); r(g, X + 22, Y + 15, 4, 1, '#3f3a36'); chimneyArt(g, X + 38, Y - 8, 5, 10, p.snow); r(g, X + 39, Y - 13, 3, 2, 'rgba(200,200,200,.5)'); r(g, X + 40, Y - 15, 2, 2, 'rgba(200,200,200,.3)'); }
  if (o.kind === 'carpenter') { r(g, X + 19, Y + 13, 9, 2, '#a9b4bd'); for (let i = 0; i < 4; i++) r(g, X + 19 + i * 2, Y + 15, 1, 1, '#7f8a93'); r(g, X + 28, Y + 12, 2, 4, '#8a5a32');
    r(g, X + 40, Y + 25, 6, 5, '#c9a06a'); r(g, X + 40, Y + 25, 6, 1, '#e0bc84'); r(g, X + 40, Y + 27, 6, 1, '#a07a4a'); }
  if (o.kind === 'tavern') { r(g, X + 21, Y + 12, 5, 4, '#e9b44c'); r(g, X + 21, Y + 12, 5, 1, '#f4ead2'); r(g, X + 26, Y + 13, 2, 2, '#e9b44c');
    r(g, X + 3, Y + 26, 2, 4, '#2b211a'); r(g, X + 2, Y + 23, 4, 3, '#e9b44c'); r(g, X + 3, Y + 24, 2, 1, '#fff0a0'); }
  if (o.kind === 'hall') { r(g, X + 22, Y + 12, 4, 4, '#e9b44c'); r(g, X + 23, Y + 13, 2, 2, '#5c371e'); r(g, X + 23, Y - 10, 2, 8, '#6b5a48'); r(g, X + 25, Y - 10, 5, 3, '#c0443a'); r(g, X + 25, Y - 10, 5, 1, '#e0605a'); }
  if (o.kind === 'oasis') { r(g, X + 19, Y + 13, 3, 2, '#7fbf5a'); r(g, X + 23, Y + 13, 3, 2, '#c0445a'); r(g, X + 27, Y + 13, 2, 2, '#f2d14a'); }
  if (o.kind === 'casino') { for (let i = 0; i < 5; i++) r(g, X + 18 + i * 3, Y + 13, 2, 2, i % 2 ? '#e9b44c' : '#c0443a'); for (let i = 0; i < 7; i++) r(g, X + 4 + i * 6, Y + 11, 1, 1, '#f0c850'); }
  if (o.kind === 'museum') { for (let i = 0; i < 4; i++) { r(g, X + 3 + i * 13, Y + 10, 3, 19, '#ece6d8'); r(g, X + 3 + i * 13, Y + 10, 1, 19, '#fbf8f0'); r(g, X + 5 + i * 13, Y + 10, 1, 19, '#c4bba8'); r(g, X + 2 + i * 13, Y + 10, 5, 1, '#d6cfbe'); }
    r(g, X + 21, Y + 12, 6, 4, '#c9a43a'); r(g, X + 23, Y + 13, 2, 2, '#4e3a26'); }
  if (o.kind === 'ranch') { r(g, X + 20, Y + 13, 8, 2, '#e9c46a'); r(g, X + 22, Y + 12, 4, 1, '#f4ead2'); r(g, X + 38, Y + 25, 7, 5, '#e2c46a'); r(g, X + 38, Y + 27, 7, 1, '#b0943a'); r(g, X + 38, Y + 25, 7, 1, '#f2dc8a'); }
  if (o.kind === 'theatre') { for (let i = 0; i < 7; i++) r(g, X + 17 + i * 2, Y + 12, 1, 1, i % 2 ? '#f4ead2' : '#e9b44c'); r(g, X + 19, Y + 14, 10, 1, '#7a2f3a');
    [X + 5, X + 37].forEach((px) => { r(g, px, Y + 25, 6, 5, '#e9b44c'); r(g, px + 1, Y + 26, 4, 3, '#7a2f3a'); r(g, px + 2, Y + 27, 2, 1, '#f4ead2'); }); }
  if (o.kind === 'clinic') { r(g, X + 23, Y + 12, 2, 4, '#4f9a6a'); r(g, X + 22, Y + 13, 4, 2, '#4f9a6a'); }
}

// v65: a small wooden boat on the water.
function boat(g, p, o) {
  const X = o.x * T, Y = o.y * T;
  r(g, X + 1, Y + 12, 30, 2, 'rgba(0,0,0,.25)');
  for (let j = 0; j < 5; j++) r(g, X + 2 + j, Y + 6 + j, 28 - 2 * j, 1, j === 0 ? '#c9a06a' : j === 4 ? '#5a3a20' : j % 2 ? '#8a5a32' : '#7a4e2c');
  r(g, X + 1, Y + 5, 30, 1, '#3f2a18'); r(g, X + 4, Y + 7, 2, 1, '#e0bc84');
  r(g, X + 15, Y - 9, 2, 15, '#3f2a18'); r(g, X + 15, Y - 8, 1, 14, '#8a5a32');
  // A sail, filled with the breeze: shaded toward the mast, a seam across it, a little pennant at the top.
  for (let j = 0; j < 10; j++) { const w = 9 - Math.floor(j / 3); r(g, X + 17, Y - 8 + j, w, 1, j % 4 === 3 ? '#e8d9b5' : '#f4ead2'); r(g, X + 17, Y - 8 + j, 1, 1, '#d6ccb4'); }
  r(g, X + 17, Y - 8, 8, 1, '#ffffff'); r(g, X + 17, Y + 2, 7, 1, '#c9b48a');
  r(g, X + 17, Y - 10, 4, 1, '#c0443a'); r(g, X + 17, Y - 11, 2, 1, '#c0443a');
}
// v88: the name of a building's picture on the building sheets: its art and whatever changes how it looks.
export const buildingKey = (o) => [o.art, o.kind, o.roof, o.site, o.w && o.h ? `${o.w}x${o.h}` : null].filter(Boolean).join('.');
// v226: the tiles a building's picture covers whole ("x,y"). A tree on one of them is not drawn: tree crowns are a layer
// over the buildings (render/renderer.js), so the border tree behind the Hollow's mouth in the Wilds hid its top.
export function coveredTiles(o) {
  const b = BUILDINGS[buildingKey(o)];
  if (!b) return [];
  const [, , w, h, dx, dy] = b, x0 = o.x * T + dx, y0 = o.y * T + dy, out = [];
  for (let ty = Math.ceil(y0 / T); (ty + 1) * T <= y0 + h; ty++) for (let tx = Math.ceil(x0 / T); (tx + 1) * T <= x0 + w; tx++) out.push(`${tx},${ty}`);
  return out;
}

// v88: a building from the building sheets (winter's in winter) once they have loaded, else drawn in code.
export function drawBuilding(g, p, o) {
  if (o.art === 'mill') return mill(g, { ...p, noSails: true }, o);   // v302: drawn in code so its sails can turn (systems/lively.js)
  const name = p.snow ? BUILDING_SHEETS.winter : BUILDING_SHEETS.summer, b = BUILDINGS[buildingKey(o)];
  if (!b || !ready(name)) return OBJECT_ART[o.art](g, p, o);
  const [sx, sy, w, h, dx, dy] = b;
  g.drawImage(sheet(name).img, sx, sy, w, h, o.x * T + dx, o.y * T + dy, w, h);
}

// 171: a building in the world, not only in the ground. Its picture is painted into the map's background, under
// everyone, so a farmer walking behind a shop stood on its roof. Each building is also sorted with the people by the
// foot of its walls (the bottom of its solid tiles): whoever stands behind it is drawn first and its roof over them.
// null: nothing of it is solid (a pond, a picture with no footprint), so nobody can be behind it.
export function buildingBase(o, grid) {
  let foot = -1;
  for (const k of coveredTiles(o)) { const [x, y] = k.split(',').map(Number); if (SOLID.has(grid[y]?.[x]) && y > foot) foot = y; }
  return foot < 0 ? null : (foot + 1) * T;
}
addEntities(() => {
  const map = MAPS[mapNow()];
  if (!map?.objects?.length || map.base || map.plan) return [];   // outdoors only: rooms have no roofs to pass behind
  const p = { ...PAL[today().season], season: today().season, grid: map.grid };
  return map.objects.flatMap((o) => {
    const y = buildingBase(o, map.grid);
    return y === null ? [] : [{ y, draw: (g) => drawBuilding(g, p, o) }];
  });
});

export const OBJECT_ART = { boathouse, boat, storefront, lodge, helperhut, waystone, pond, slimepen, shed, mill, clocktower, statue, scaffold, stable, house, bin, well, shop, workbench, coop, cave, barn, cottage, board, fountain, table, greenhouse, trough };

// ---- Greenhouse interior (ignores seasons) ----
export function drawGreenhouseFloor(g, x, y, t) {
  const X = x * T, Y = y * T, R = rng(x * 37 + y * 113);
  if (ready(GREENHOUSE_SHEET.sheet)) return g.drawImage(sheet(GREENHOUSE_SHEET.sheet).img, (t === 'g' ? 0 : 1 + (x % 2)) * T, 0, T, T, X, Y, T, T);   // v89
  if (t === 'g') {
    r(g, X, Y, T, T, '#5a3b24');
    for (let i = 0; i < 4; i++) r(g, X + (R() * 14 | 0), Y + (R() * 14 | 0), 2, 1, '#6b4a2b');
    return;
  }
  r(g, X, Y, T, T, '#a07a4f'); r(g, X, Y + 7, T, 1, '#8a6640'); r(g, X, Y + 15, T, 1, '#8a6640');
  r(g, X + (x % 2 ? 4 : 11), Y, 1, 7, '#8a6640'); r(g, X + (x % 2 ? 9 : 2), Y + 8, 1, 7, '#8a6640');
}
// v213: a pane of the greenhouse's glass wall: a wooden frame lit on its top and left, glass shading from pale at the
// top to deeper blue at the foot, a crossbar, two diagonal glints and a sill. Tiles join along the frame.
export function drawGlassWall(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, T, '#a9d4e4'); r(g, X, Y + 1, T, 5, '#cfeaf4'); r(g, X, Y + 6, T, 4, '#bfe0ec'); r(g, X, Y + 11, T, 4, '#96c6d8');
  for (let i = 0; i < 4; i++) { r(g, X + 3 + i, Y + 8 - i, 1, 1, '#eef9fc'); r(g, X + 9 + i, Y + 13 - i, 1, 1, '#dff2f8'); }
  r(g, X + 4, Y + 8, 1, 1, '#ffffff');
  r(g, X, Y + 7, T, 1, '#6b5a48'); r(g, X, Y + 8, T, 1, 'rgba(0,0,0,.12)');
  r(g, X, Y, T, 1, '#8a7458'); r(g, X, Y, 1, T, '#8a7458'); r(g, X + 1, Y + 1, 1, T - 2, 'rgba(255,255,255,.25)');
  r(g, X, Y + 14, T, 2, '#5a4a3a'); r(g, X, Y + 14, T, 1, '#7a6650');
}

// ---- Cave tiles (the mine ignores seasons) ----
// Floor and wall colours by theme: the Hollow, the Sunken Cavern's sand (v38), the Ember Vent's basalt (v39).
const CAVE_COLS = {
  rock:  { floor: ['#3b3430', '#463e39', '#302a26'], wall: ['#1f1a18', '#2a2421', '#2e2724'] },
  sand:  { floor: ['#7a5a38', '#8a6a44', '#6a4c2e'], wall: ['#3f2c1c', '#4f3824', '#5a4026'] },
  ember: { floor: ['#3a2422', '#4a2c26', '#2e1c1a'], wall: ['#1a0f0e', '#2a1612', '#3a1a14'] },
  sewer: { floor: ['#3a4038', '#454c42', '#30362e'], wall: ['#1c221e', '#262e28', '#2e3830'] },   // v45
  peak:  { floor: ['#4a3a34', '#56443c', '#3e302a'], wall: ['#221816', '#30201c', '#3c2620'] },   // v67: the Smoke Peak
  crown: { floor: ['#2a2624', '#34302c', '#221e1c'], wall: ['#100c0a', '#1a1614', '#26201c'] },   // v393: the Smoke Crown: dark basalt
  ash:   { floor: ['#5e5a54', '#6e6a62', '#524e48'], wall: ['#24221e', '#33302b', '#423e38'] },   // v392: the Ash Slopes: grey ash on rock
  bellows: { floor: ['#3e2622', '#4a2e28', '#34201c'], wall: ['#1a0e0c', '#2a1612', '#3a1e18'] },   // v391: the Bellows: brass-red stone
  slag:  { floor: ['#2e2622', '#3a302a', '#26201c'], wall: ['#140e0c', '#201612', '#2c1c16'] },   // v390: the Slag Galleries (data/climbs.js): black slag
  necropolis: { floor: ['#3e403a', '#4a4c44', '#343630'], wall: ['#181a18', '#242622', '#30322c'] },   // v388: the Drowned Necropolis: wet old stone
  veins: { floor: ['#2a2630', '#34303c', '#221e28'], wall: ['#121016', '#1c1824', '#282234'] },   // v387: the Umbrite Veins: dark rock, violet light in the cracks
  tomb:  { floor: ['#6e5e44', '#7e6c50', '#5e5038'], wall: ['#2a2218', '#3a2e20', '#4a3c2a'] },   // v386: the Buried Streets (data/sunken.js): old sandstone paving
  crystal: { floor: ['#2e2a3a', '#3a3448', '#242030'], wall: ['#141220', '#1e1a2c', '#2a2440'] },   // v372: the Crystal Hollows
  magma: { floor: ['#2e2422', '#3a2c28', '#241c1a'], wall: ['#140e0d', '#201614', '#2c1c18'] },   // v371: the Magma Rifts
  catacomb: { floor: ['#565146', '#676153', '#423e35'], wall: ['#1d1b18', '#37322b', '#443e34'] },   // 204: the chapel catacombs: worn limestone
  crypt: { floor: ['#3a3634', '#46413e', '#2e2a28'], wall: ['#181514', '#24201e', '#302a27'] },   // v370: the Bone Crypts
  frost: { floor: ['#3a4250', '#465060', '#30384a'], wall: ['#181c24', '#232a36', '#30384a'] },   // v369: the Frost Halls
  flooded: { floor: ['#2c3a3a', '#364646', '#243030'], wall: ['#141c1d', '#1e2a2b', '#2a3838'] },   // v368: the Flooded Galleries (161: greener, wetter)
  root:  { floor: ['#3e3324', '#4a3d2b', '#33291d'], wall: ['#1e1810', '#2c2316', '#3a2e1c'] },   // v366: the Rootways (data/hollow.js)
};
const colsFor = (p) => CAVE_COLS[p?.theme] || CAVE_COLS.rock;
export function drawCaveFloor(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 131 + y * 71), c = colsFor(p).floor;
  r(g, X, Y, T, T, c[0]);
  for (let i = 0; i < 5; i++) r(g, X + (R() * 15 | 0), Y + (R() * 15 | 0), 2, 1, R() < 0.5 ? c[1] : c[2]);
}
function caveWall(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 53 + y * 97), c = colsFor(p).wall;
  r(g, X, Y, T, T, c[0]); r(g, X, Y + 12, T, 4, c[1]);
  for (let i = 0; i < 3; i++) r(g, X + (R() * 13 | 0), Y + (R() * 10 | 0), 3, 1, c[2]);
}
// v39: lava, the vent's door and the forge.
function lava(g, x, y) {
  const X = x * T, Y = y * T, R = rng(x * 17 + y * 29);
  r(g, X, Y, T, T, '#c8352f');
  for (let i = 0; i < 4; i++) r(g, X + (R() * 12 | 0), Y + (R() * 12 | 0), 4, 2, R() < 0.5 ? '#e9862a' : '#ffd98a');
}
function ventDoor(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 1, 12, 15, '#3f3226'); r(g, X + 4, Y + 3, 8, 13, '#1a0f0e');
  r(g, X + 4, Y + 12, 8, 4, '#c8352f'); r(g, X + 6, Y + 13, 4, 2, '#ffd98a'); r(g, X + 2, Y + 1, 12, 1, '#5a3a30');
}
function forgeAnvil(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 14, 14, 1, 'rgba(0,0,0,.4)'); r(g, X + 5, Y + 9, 6, 5, '#3f4850'); r(g, X + 2, Y + 5, 12, 4, '#5f6870'); r(g, X + 1, Y + 5, 3, 2, '#5f6870');
  r(g, X + 2, Y + 5, 12, 1, '#8d939a'); r(g, X + 11, Y + 1, 3, 4, '#e9862a'); r(g, X + 12, Y, 1, 2, '#ffd98a');
}
function mineRock(ore) {
  return (g, x, y) => {
    const X = x * T, Y = y * T;
    r(g, X + 2, Y + 5, 12, 9, '#6f6862'); r(g, X + 3, Y + 4, 10, 1, '#827a73'); r(g, X + 4, Y + 6, 3, 2, '#8d857d'); r(g, X + 2, Y + 13, 12, 1, '#4f4945');
    if (ore) { r(g, X + 5, Y + 8, 2, 2, ore); r(g, X + 9, Y + 6, 2, 1, ore); r(g, X + 10, Y + 10, 2, 2, ore); }
  };
}
// v366: a cracked wall in the Rootways: the rock split by a jagged crack, roots pushing out of it, chips at its foot.
function crackedWall(g, x, y) {
  const X = x * T, Y = y * T, dark = '#0e0a07', root = '#7a5a34', rootLit = '#a07a48';
  [[7, 1], [8, 2], [7, 3], [6, 4], [7, 5], [8, 6], [9, 7], [8, 8], [7, 9], [8, 10], [9, 11]].forEach(([cx, cy]) => r(g, X + cx, Y + cy, 1, 1, dark));
  [[9, 3], [10, 4], [5, 6], [4, 7], [10, 8], [11, 9]].forEach(([cx, cy]) => r(g, X + cx, Y + cy, 1, 1, dark));
  r(g, X + 3, Y + 2, 1, 4, root); r(g, X + 4, Y + 5, 2, 1, root); r(g, X + 3, Y + 2, 1, 1, rootLit);
  r(g, X + 12, Y + 6, 1, 5, root); r(g, X + 11, Y + 10, 1, 2, root); r(g, X + 12, Y + 6, 1, 1, rootLit);
  r(g, X + 5, Y + 14, 2, 1, '#5a4a36'); r(g, X + 10, Y + 15, 1, 1, '#5a4a36'); r(g, X + 8, Y + 13, 1, 1, '#6a5a44');
}
// v367: the Root Camp's campfire: a ring of stones, crossed logs and a fire (static: the tiles are drawn once).
function campfire(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 13, 12, 1, 'rgba(0,0,0,.3)');
  [[2, 10], [4, 12], [7, 13], [10, 12], [12, 10], [3, 8], [12, 8]].forEach(([a, b]) => { r(g, X + a, Y + b, 2, 2, '#6f6862'); r(g, X + a, Y + b, 1, 1, '#8d857d'); });
  r(g, X + 4, Y + 10, 8, 2, '#5a3a22'); r(g, X + 5, Y + 9, 6, 1, '#7a4e2c');
  r(g, X + 5, Y + 5, 6, 4, '#e9862a'); r(g, X + 6, Y + 3, 4, 3, '#f2b04a'); r(g, X + 7, Y + 2, 2, 2, '#ffe08a'); r(g, X + 7, Y + 6, 2, 2, '#fff3c4');
}
// v368: the Flooded Galleries' still water, dark and clear with pale glints; plank bridges over it, each way.
// v375: which sides of a tile meet more of the same surface (a set of tiles), so a sheet of water or ice draws its
// edges only round its outside, never a line between two of its own tiles. p.grid is the map's (render/renderer.js).
export function joins(p, x, y, same) {
  const at = (a, b) => same.has(p?.grid?.[b]?.[a]);
  return { up: at(x, y - 1), down: at(x, y + 1), left: at(x - 1, y), right: at(x + 1, y) };
}
const WATER_SHEET = new Set([WATER, BRIDGE_H, BRIDGE_V, POOL, FLOOD]), ICE_SHEET = new Set([ICE.tile]);   // v380: from the data, not typed in
function caveWater(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 397 + y * 131 + 5), j = joins(p, x, y, WATER_SHEET);
  r(g, X, Y, T, T, '#1d3438');
  if (!j.up) { r(g, X, Y, T, 2, '#16282b'); r(g, X, Y + 2, T, 1, '#24424a'); }   // the bank's shadow on the water, only at its edge
  for (let i = 0; i < 3; i++) { const gx = X + 1 + Math.floor(R() * 12), gy = Y + 2 + Math.floor(R() * 12); r(g, gx, gy, 3, 1, '#2f5258'); }
  if (R() < 0.35) r(g, X + 3 + Math.floor(R() * 9), Y + 3 + Math.floor(R() * 9), 1, 1, '#9fc8cc');
}
// v388 (roadmap 122h): the Drowned Necropolis' floodwater: shallow black water over the floor, lighter than the deep
// water it joins (one sheet with it, no seams), with soft ripples.
function floodwater(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 457 + y * 233 + 3), j = joins(p, x, y, WATER_SHEET);
  r(g, X, Y, T, T, '#3e5e58');   // shallow: clearly lighter than the deep water you cannot wade
  r(g, X + ((x * 5) % 8), Y + ((y * 3) % 8), 6, 4, '#4a6a62'); r(g, X + ((x * 3 + 7) % 10), Y + ((y * 7 + 9) % 10), 5, 3, '#36544e');   // paving under the water
  if (!j.up) { r(g, X, Y, T, 1, '#2a403c'); r(g, X, Y + 1, T, 1, '#5a7a72'); }
  for (let i = 0; i < 2; i++) { const gx = X + 1 + Math.floor(R() * 11), gy = Y + 2 + Math.floor(R() * 12); r(g, gx, gy, 4, 1, '#6a8c84'); }
  if (R() < 0.3) r(g, X + 3 + Math.floor(R() * 9), Y + 3 + Math.floor(R() * 9), 1, 1, '#c8e8e0');
}
// v390 (roadmap 123a): lava quenched with the watering can: black slag, still warm, a few cracks glowing.
function cooledSlag(g, x, y) {
  const X = x * T, Y = y * T, R = rng(x * 389 + y * 617 + 7);
  r(g, X, Y, T, T, '#2a221e'); r(g, X + 1, Y + 1, T - 2, T - 2, '#342a24');
  for (let i = 0; i < 3; i++) { const cx = X + 2 + Math.floor(R() * 10), cy = Y + 2 + Math.floor(R() * 11); r(g, cx, cy, 3, 1, '#c8501e'); r(g, cx + 1, cy + 1, 1, 1, '#e9862a'); }
  r(g, X + 1, Y + 1, T - 2, 1, '#4a3c32');
}
// v391 (roadmap 123b): a fire vent's grate in the Bellows: iron bars over a dim red glow (systems/vents.js draws its fire).
function ventGrate(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, T, '#3a1a12'); r(g, X + 2, Y + 2, T - 4, T - 4, '#6a2416');
  for (let i = 0; i < 4; i++) { r(g, X + 2 + i * 4, Y + 1, 2, T - 2, '#4a4048'); r(g, X + 2 + i * 4, Y + 1, 1, T - 2, '#6a6070'); }
  r(g, X + 1, Y + 1, T - 2, 1, '#5a5058'); r(g, X + 1, Y + 14, T - 2, 1, '#2a2228');
}
// v392 (roadmap 123c): the edge of an Ash Slopes terrace: the ash lip, lit, and the dark drop beneath it.
function ledgeEdge(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, 5, '#8a8680'); r(g, X, Y, T, 1, '#b8b4ac'); r(g, X, Y + 5, T, 2, '#4a4640');
  r(g, X, Y + 7, T, 9, '#1c1a18'); r(g, X + ((x * 5) % 11), Y + 9, 3, 1, '#2e2b28');
  r(g, X + ((x * 3 + 2) % 12), Y + 3, 2, 1, '#6e6a64');
}
// v393 (roadmap 123d): a fumarole in the Smoke Crown: a ring of black rock round a hot, smoking mouth.
function fumarole(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 13, 14, 2, 'rgba(0,0,0,.35)');
  r(g, X + 2, Y + 5, 12, 9, '#2a2624'); r(g, X + 3, Y + 4, 10, 2, '#3a3532'); r(g, X + 4, Y + 7, 8, 5, '#120e0c');
  r(g, X + 6, Y + 8, 4, 3, '#a8401a'); r(g, X + 7, Y + 9, 2, 1, '#e9862a');
  r(g, X + 5, Y + 1, 2, 2, 'rgba(160,156,150,.6)'); r(g, X + 9, Y, 2, 2, 'rgba(160,156,150,.45)');
}
function bridge(across) {
  return (g, x, y, p) => {
    caveWater(g, x, y, p);
    const X = x * T, Y = y * T, wood = ['#7a5a38', '#8f6a42', '#5f4428'];
    if (across) for (let i = 0; i < 4; i++) { r(g, X + i * 4, Y + 3, 3, 10, wood[i % 2]); r(g, X + i * 4, Y + 12, 3, 1, wood[2]); }
    else for (let i = 0; i < 4; i++) { r(g, X + 3, Y + i * 4, 10, 3, wood[i % 2]); r(g, X + 3, Y + i * 4 + 2, 10, 1, wood[2]); }
  };
}
// v369: the Frost Halls' ice, pale and glassy with scratches and a glint; the cleats' peg by the Frozen Lake.
function ice(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 211 + y * 389 + 9), j = joins(p, x, y, ICE_SHEET);
  r(g, X, Y, T, T, '#a8c8d8');
  for (let i = 0; i < 2; i++) { const sx = X + 1 + Math.floor(R() * 10), sy = Y + 2 + Math.floor(R() * 11); r(g, sx, sy, 4, 1, '#d8ecf2'); r(g, sx + 4, sy + 1, 2, 1, '#d8ecf2'); }
  if (R() < 0.4) r(g, X + 2 + Math.floor(R() * 11), Y + 2 + Math.floor(R() * 11), 1, 1, '#ffffff');
  // lit and shaded only at the sheet's edges; drawn last, as pieces.png lays its edge frames over the ice
  if (!j.up) r(g, X, Y, T, 1, '#c8e0ea'); if (!j.down) r(g, X, Y + 15, T, 1, '#8aaabb');
  if (!j.left) r(g, X, Y, 1, T, '#c0d8e4'); if (!j.right) r(g, X + 15, Y, 1, T, '#94b4c4');
}
function cleatPeg(g, x, y, p, taken = false) {
  const X = x * T, Y = y * T;
  r(g, X + 7, Y + 2, 2, 13, '#6a5038'); r(g, X + 7, Y + 2, 1, 13, '#8a6a48'); r(g, X + 4, Y + 4, 8, 2, '#6a5038');
  if (!taken) { r(g, X + 3, Y + 6, 4, 5, '#9fc8e0'); r(g, X + 9, Y + 6, 4, 5, '#9fc8e0'); r(g, X + 3, Y + 11, 4, 1, '#c8d0d8'); r(g, X + 9, Y + 11, 4, 1, '#c8d0d8'); }
}
// v371: the Forge Ruin's smelter: a squat stone furnace, its mouth glowing.
function smelter(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 14, 14, 1, 'rgba(0,0,0,.35)');
  r(g, X + 2, Y + 3, 12, 11, '#4a3e38'); r(g, X + 2, Y + 3, 12, 1, '#6a5a50'); r(g, X + 3, Y + 1, 4, 2, '#4a3e38');
  r(g, X + 5, Y + 8, 6, 5, '#2a1612'); r(g, X + 6, Y + 9, 4, 3, '#e9862a'); r(g, X + 7, Y + 10, 2, 1, '#ffd98a');
  r(g, X + 2, Y + 6, 12, 1, '#3a302a');
}
// v372: the Crystal Hollows: a crystal pillar; the singing crystals, small to large; the vault's seal; the anvil.
function crystalShape(g, X, Y, w, h, col, lit) {
  r(g, X + 8 - w / 2, Y + 15, w, 1, 'rgba(0,0,0,.3)');
  for (let i = 0; i < h; i++) { const ww = Math.max(1, Math.round(w * Math.min(1, (h - i) / (h * 0.35)))); r(g, X + 8 - ww / 2, Y + 15 - i, ww, 1, i % 3 ? col : lit); }
  r(g, X + 8 - w / 4, Y + 15 - h + 2, 1, h - 4, lit);
}
const crystalPillar = (g, x, y) => { crystalShape(g, x * T, y * T, 10, 15, '#7a6ab0', '#c8b8f0'); crystalShape(g, x * T - 3, y * T, 4, 9, '#6a5aa0', '#b8a8e8'); };   // the small one sits inside its tile, so the sheet frame (pieces.png) holds all of it
const singing = (size) => (g, x, y) => {   // brighter than the pillars, cyan to blue, with a sparkle: the ones that sing
  const [w, h] = [[6, 9], [8, 12], [10, 15]][size], X = x * T, Y = y * T;
  crystalShape(g, X, Y, w, h, ['#7ae8f0', '#6ac0f8', '#7aa0ff'][size], '#ffffff');
  r(g, X + 8 + w / 2, Y + 15 - h, 1, 3, '#ffffff'); r(g, X + 7 + w / 2, Y + 16 - h, 3, 1, '#ffffff');
};
function crystalSeal(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, T, '#3a3060');
  for (let i = 0; i < 4; i++) { r(g, X + i * 4, Y, 3, T, i % 2 ? '#6a5ab0' : '#8a7ad0'); r(g, X + i * 4 + 1, Y + 2, 1, 12, '#c8b8f0'); }
}
function crystalAnvil(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.35)');
  r(g, X + 4, Y + 9, 8, 5, '#4a4060'); r(g, X + 2, Y + 6, 12, 3, '#8a7ad0'); r(g, X + 2, Y + 6, 12, 1, '#c8b8f0'); r(g, X + 6, Y + 3, 4, 3, '#a88af0');
}
// v376: the floor types' pieces: a locked iron hatch in the floor; the cursed chest, purple and bound in chains.
function hatch(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 3, 12, 11, '#3a3632'); r(g, X + 3, Y + 4, 10, 9, '#5a544c'); r(g, X + 3, Y + 4, 10, 1, '#7a7268');
  for (const k of [5, 10]) r(g, X + 3, Y + k, 10, 1, '#3a3632');
  r(g, X + 7, Y + 7, 3, 3, '#e9c46a'); r(g, X + 8, Y + 8, 1, 1, '#2b211a');
}
function cursedChest(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.35)');
  r(g, X + 2, Y + 6, 12, 8, '#4a1e44'); r(g, X + 2, Y + 4, 12, 3, '#7a2a6a'); r(g, X + 2, Y + 4, 12, 1, '#b04aa0');
  r(g, X + 4, Y + 4, 1, 10, '#8a8a90'); r(g, X + 11, Y + 4, 1, 10, '#8a8a90'); r(g, X + 7, Y + 7, 2, 3, '#ffd98a');
}
// v378: a rune in the floor, dark and lit; ground cracking before the roof falls on it; the lost miner's dropped lamp.
function rune(lit) {
  return (g, x, y) => {
    const X = x * T, Y = y * T, c = lit ? '#9fe8f0' : '#4a5a60', h = lit ? '#ffffff' : '#6a7a80';
    r(g, X + 3, Y + 3, 10, 10, lit ? 'rgba(120,220,240,.25)' : 'rgba(0,0,0,.25)');
    r(g, X + 7, Y + 3, 2, 10, c); r(g, X + 3, Y + 7, 10, 2, c); r(g, X + 5, Y + 5, 6, 6, c); r(g, X + 7, Y + 7, 2, 2, h);
  };
}
function cracking(g, x, y) {
  const X = x * T, Y = y * T, dark = '#0e0a07';
  [[3, 2], [4, 3], [5, 4], [5, 5], [6, 6], [8, 7], [9, 8], [10, 9], [10, 10], [11, 12], [7, 9], [6, 11], [5, 12]].forEach(([a, b]) => r(g, X + a, Y + b, 1, 1, dark));
  r(g, X + 2, Y + 13, 2, 1, '#8a7a66'); r(g, X + 12, Y + 4, 1, 1, '#8a7a66'); r(g, X + 9, Y + 2, 2, 1, '#8a7a66');
}
function minerSpot(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 11, Y + 10, 4, 4, '#3a3632'); r(g, X + 12, Y + 9, 2, 1, '#5a544c'); r(g, X + 12, Y + 11, 2, 2, '#2a2420');   // a lamp, gone out
}
// v379: a sunken ladder's bubbling pool (water, with rising bubbles and a rope end); a great song's carved tablet.
function bubblingPool(g, x, y, p) {
  caveWater(g, x, y, p);
  const X = x * T, Y = y * T;
  for (const [a, b, s] of [[4, 9, 2], [9, 5, 3], [11, 11, 2], [6, 3, 1]]) { r(g, X + a, Y + b, s, s, '#7ab8c0'); r(g, X + a, Y + b, 1, 1, '#d8f0f2'); }
  r(g, X + 1, Y + 1, 1, 4, '#8a6a42'); r(g, X + 2, Y + 4, 1, 1, '#8a6a42');
}
function songTablet(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.35)'); r(g, X + 3, Y + 2, 10, 12, '#5a5470'); r(g, X + 3, Y + 2, 10, 1, '#8a84a0');
  [[5, 9, 2], [8, 7, 3], [11, 5, 4]].forEach(([a, b, h]) => r(g, X + a - 1, Y + 12 - h, 2, h, '#c8b8f0'));   // three crystals carved, small to large (the order is told when read)
}
function ladderUp(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 4, Y, 8, 16, '#2a2421'); r(g, X + 5, Y, 6, 2, '#e9c46a');
  r(g, X + 4, Y, 1, 16, '#94673d'); r(g, X + 11, Y, 1, 16, '#94673d');
  for (let i = 0; i < 4; i++) r(g, X + 4, Y + 2 + i * 4, 8, 1, '#b8864f');
}
// v38: the sealed door to the Sunken Cavern, and a shaft (a hole with no ladder).
function cavernDoor(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 1, 12, 15, '#6f6862'); r(g, X + 4, Y + 3, 8, 13, '#2b211a');
  r(g, X + 4, Y + 3, 8, 2, '#e9c46a'); r(g, X + 7, Y + 8, 2, 3, '#e9862a'); r(g, X + 2, Y + 1, 12, 1, '#8d857d');
}
function shaft(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 3, 12, 11, '#050403'); r(g, X + 3, Y + 2, 10, 1, '#0e0b0a'); r(g, X + 3, Y + 14, 10, 1, '#0e0b0a');
}
// v382 (roadmap 122a): the Drifts' sinking sand, paler than the cave floor, in soft ripples; a sheet of it draws its
// rim only round its outside (joins). Giving way, it caves toward a dark middle; opened, a sinkhole.
const SAND_SHEET = new Set([SAND, SINKING]);
function sinkSand(g, x, y, p) {
  const X = x * T, Y = y * T, j = joins(p, x, y, SAND_SHEET);
  r(g, X, Y, T, T, '#c9a66c');
  // ripples that run on from tile to tile: three wavy lines a tile, a wave a tile wide shifted by the row, so a sheet of
  // sand reads as one surface
  for (let k = 0; k < 3; k++) for (let i = 0; i < T; i += 2) {
    const wx = X + i, wy = Y + 3 + k * 5 + Math.round(Math.sin((i + (y % 4) * 4) * Math.PI / 8) * 1.2);   // a wave a tile wide, so they meet at the joins (pieces.png: one frame per y % 4)
    r(g, wx, wy, 2, 1, '#e2c58e'); r(g, wx, wy + 1, 2, 1, '#a9844e');
  }
  if (!j.up) { r(g, X, Y, T, 2, '#6e5030'); r(g, X, Y + 2, T, 1, '#a9844e'); }   // a sunken rim where it meets firm ground
  if (!j.down) r(g, X, Y + 15, T, 1, '#e2c58e');
  if (!j.left) r(g, X, Y, 1, T, '#6e5030'); if (!j.right) r(g, X + 15, Y, 1, T, '#8a6a40');
}
function sinkGiving(g, x, y, p) {
  sinkSand(g, x, y, p);
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 3, 12, 10, '#9a7644'); r(g, X + 4, Y + 4, 8, 8, '#6e5030'); r(g, X + 6, Y + 6, 4, 4, '#3a2716'); r(g, X + 7, Y + 7, 2, 2, '#140d07');
  [[1, 2], [13, 3], [1, 12], [13, 12], [7, 1], [7, 14]].forEach(([a, b]) => r(g, X + a, Y + b, 2, 1, '#4a331c'));   // cracks running in to the middle
}
function sinkhole(g, x, y, p) {
  sinkSand(g, x, y, p);
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 3, 12, 10, '#6a4c2e'); r(g, X + 3, Y + 4, 10, 8, '#2e2014'); r(g, X + 4, Y + 5, 8, 6, '#0a0705');
  r(g, X + 3, Y + 3, 10, 1, '#c09a63');   // sand pouring over the lip
}
// v386 (roadmap 122f): the Buried Streets' tombs: a carved sandstone slab in the tomb's wall, the doorway once it has
// rolled aside (the slab leaning by it), and the lever set in a wall, up and pulled down.
function tombSeal(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 1, 14, 15, '#8a7650'); r(g, X + 1, Y + 1, 14, 1, '#a8946a'); r(g, X + 1, Y + 1, 1, 15, '#9c8860'); r(g, X + 14, Y + 1, 1, 15, '#6a5a3c');
  r(g, X + 3, Y + 3, 10, 11, '#7a6846'); r(g, X + 7, Y + 4, 2, 8, '#4e4028'); r(g, X + 5, Y + 6, 6, 2, '#4e4028');   // a carved ankh-like mark
  r(g, X + 6, Y + 11, 4, 1, '#4e4028'); r(g, X + 1, Y + 15, 14, 1, 'rgba(0,0,0,.4)');
}
function tombOpen(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y, 12, 14, '#14100a'); r(g, X + 2, Y, 12, 2, '#2a2014');   // the dark doorway
  r(g, X + 11, Y + 2, 4, 13, '#8a7650'); r(g, X + 11, Y + 2, 4, 1, '#a8946a'); r(g, X + 11, Y + 14, 4, 1, 'rgba(0,0,0,.4)');   // the slab, rolled aside
}
function tombLever(g, x, y, p, down = false) {
  const X = x * T, Y = y * T;
  r(g, X + 3, Y + 6, 10, 9, '#8a7650'); r(g, X + 3, Y + 6, 10, 1, '#a8946a'); r(g, X + 5, Y + 8, 6, 5, '#4e4028'); r(g, X + 7, Y + 10, 2, 2, '#2a2014');
  if (down) { r(g, X + 7, Y + 11, 2, 5, '#c9a66c'); r(g, X + 6, Y + 14, 4, 2, '#e9c46a'); }
  else { r(g, X + 7, Y + 3, 2, 8, '#c9a66c'); r(g, X + 6, Y + 2, 4, 2, '#e9c46a'); }
}
function ladderDown(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 3, Y + 3, 10, 10, '#0e0b0a'); r(g, X + 5, Y + 3, 1, 9, '#94673d'); r(g, X + 10, Y + 3, 1, 9, '#94673d');
  for (let i = 0; i < 3; i++) r(g, X + 5, Y + 4 + i * 3, 6, 1, '#b8864f');
}

// v32: the farm cave's mouth in the farm's north edge, and the crate inside the cave.
function caveMouth(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, T, '#5f5a52'); r(g, X + 2, Y + 4, 12, 12, '#1a1512'); r(g, X + 3, Y + 3, 10, 1, '#2a2421'); r(g, X + 1, Y + 1, 3, 3, p.snow ? SNOW : '#4f8f3a');
}
function caveCrate(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 5, 12, 10, '#8a5a32'); r(g, X + 2, Y + 5, 12, 1, '#a5753f'); r(g, X + 2, Y + 10, 12, 1, '#6e4626');
}

// v37: a treasure chest on a Hollow floor.
function chest(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.35)');
  r(g, X + 2, Y + 6, 12, 8, '#8a5a32'); r(g, X + 2, Y + 4, 12, 3, '#a5753f'); r(g, X + 2, Y + 7, 12, 1, '#5c371e');
  r(g, X + 2, Y + 4, 1, 10, '#e9b44c'); r(g, X + 13, Y + 4, 1, 10, '#e9b44c'); r(g, X + 7, Y + 7, 2, 3, '#e9b44c');
}

// v40: the shrine door in the Wilds and a skill's pedestal inside the shrine.
function shrineDoor(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, T, '#6f6862'); r(g, X + 2, Y + 2, 12, 14, '#4f4945'); r(g, X + 3, Y + 3, 10, 13, '#2b2a2e');
  Object.values(SHRINE.colors).forEach((c, i) => r(g, X + 3 + (i % 3) * 4, Y + 5 + Math.floor(i / 3) * 5, 2, 2, c));
  if (p.snow) r(g, X, Y, T, 2, SNOW);
}
function pedestal(g, x, y, p) {
  const X = x * T, Y = y * T, skill = Object.keys(SHRINE.pedestals).find((k) => SHRINE.pedestals[k] === x);
  r(g, X + 3, Y + 13, 10, 2, '#4f4945'); r(g, X + 5, Y + 6, 6, 8, '#8d857d'); r(g, X + 4, Y + 5, 8, 2, '#a8a199');
  r(g, X + 6, Y + 1, 4, 4, SHRINE.colors[skill] || '#e9c46a'); r(g, X + 7, Y + 2, 1, 1, '#ffffff');
}

// v45: the fallen log, the rubble, the sewer grate, the hot spring and the trader's corner.
function fallenLog(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X, Y + 6, T, 8, '#6e4626'); r(g, X, Y + 6, T, 2, '#8a5a32'); r(g, X + 12, Y + 6, 4, 8, '#c9a06a'); r(g, X + 13, Y + 8, 2, 4, '#a07a4a');
}
function rubble(g, x, y, p) {
  const X = x * T, Y = y * T;
  [[1, 6, 7], [7, 3, 8], [4, 9, 9], [10, 8, 6]].forEach(([a, b, s]) => { r(g, X + a, Y + b, s, s - 2, '#8d857d'); r(g, X + a, Y + b, s, 1, '#a8a199'); });
}
function grate(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 2, 12, 12, '#3f4850'); for (let i = 0; i < 4; i++) r(g, X + 3 + i * 3, Y + 3, 1, 10, '#1a1f22'); r(g, X + 2, Y + 2, 12, 1, '#6f7880');
}
// v159 (roadmap 75c): the village's hedges, garden beds and benches.
// 205: hedges run on up and down as well as along, leafier than the flat block they were, and beds have furrows.
const HEDGE = 'ħ', HEDGE_LIGHT = [[2, 4], [7, 5], [12, 4], [4, 8], [10, 9], [14, 8], [1, 12], [7, 12], [12, 13]];
function hedge(g, x, y, p) {
  const X = x * T, Y = y * T, up = p?.grid?.[y - 1]?.[x] === HEDGE, down = p?.grid?.[y + 1]?.[x] === HEDGE;
  const top = up ? 0 : 2, end = down ? 16 : 15;
  if (!down) r(g, X, Y + 15, T, 1, 'rgba(0,0,0,.2)');
  r(g, X, Y + top, T, end - top, '#3a6b32');
  if (!up) { r(g, X, Y + 2, T, 1, '#5c9440'); r(g, X, Y + 3, T, 2, '#4f8a3a'); for (const a of [1, 6, 11]) { r(g, X + a, Y + 1, 4, 1, '#5c9440'); r(g, X + a + 1, Y + 1, 2, 1, '#8abf58'); } }
  for (const [a, b] of HEDGE_LIGHT) if (down || b < 12) { r(g, X + a, Y + b, 2, 2, '#4f8a3a'); r(g, X + a, Y + b, 1, 1, '#7fb552'); r(g, X + a, Y + b + 2, 2, 1, '#2a5128'); }
  if (!down) { r(g, X, Y + 13, T, 2, '#24452a'); for (const a of [2, 7, 13]) r(g, X + a, Y + 12, 2, 1, '#24452a'); }
}
function gardenBed(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 2, 14, 13, '#5a3820'); r(g, X + 1, Y + 2, 14, 1, '#8a5a32');
  for (const b of [7, 13]) { r(g, X + 2, Y + b - 1, 12, 1, '#7d5230'); r(g, X + 2, Y + b, 12, 1, '#6e4626'); r(g, X + 2, Y + b + 1, 12, 1, '#432818'); }
  [[3, 6, '#e2843a'], [8, 6, null], [12, 6, '#e2843a'], [3, 12, null], [8, 12, '#c0503c'], [12, 12, null]].forEach(([a, b, c]) => {   // leafy tops, some with what is under them showing
    r(g, X + a - 1, Y + b - 2, 3, 2, '#3f7a35'); r(g, X + a, Y + b - 3, 1, 3, '#7fb552'); r(g, X + a - 1, Y + b - 3, 1, 1, '#5c9440'); r(g, X + a + 1, Y + b - 2, 1, 1, '#5c9440');
    if (c) r(g, X + a, Y + b, 1, 1, c);
  });
}
function bench(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 14, 14, 1, 'rgba(0,0,0,.2)');
  r(g, X + 2, Y + 4, 2, 10, '#4a3020'); r(g, X + 12, Y + 4, 2, 10, '#4a3020');
  r(g, X + 3, Y + 5, 1, 8, '#b0804a'); r(g, X + 12, Y + 5, 1, 8, '#b0804a');
  r(g, X + 1, Y + 2, 14, 4, '#4a3020');
  r(g, X + 2, Y + 3, 12, 2, '#a66f3b'); r(g, X + 2, Y + 3, 12, 1, '#d0a05e');
  r(g, X + 3, Y + 4, 10, 1, '#bd8247'); r(g, X + 7, Y + 4, 1, 1, '#8a5a32');
  r(g, X + 1, Y + 7, 14, 3, '#4a3020');
  r(g, X + 2, Y + 7, 12, 1, '#d0a05e'); r(g, X + 2, Y + 8, 12, 1, '#a66f3b');
  r(g, X + 4, Y + 8, 2, 1, '#bd8247'); r(g, X + 10, Y + 8, 2, 1, '#8a5a32');
  r(g, X + 2, Y + 10, 2, 4, '#6e4626'); r(g, X + 12, Y + 10, 2, 4, '#6e4626');
}
// Side-on bench for the paired village-square seats. Draw one profile and mirror it so both directions share the
// same joinery and proportions.
function sideBench(g, x, y, right) {
  const X = x * T, Y = y * T;
  g.save();
  if (!right) { g.translate(2 * X + T, 0); g.scale(-1, 1); }
  r(g, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.2)');
  r(g, X + 3, Y + 9, 2, 5, '#4a3020'); r(g, X + 4, Y + 10, 1, 4, '#8a5a32');
  r(g, X + 12, Y + 9, 2, 5, '#4a3020'); r(g, X + 12, Y + 10, 1, 4, '#8a5a32');
  r(g, X + 5, Y + 12, 7, 1, '#4a3020'); r(g, X + 5, Y + 12, 7, 1, '#6e4626');
  r(g, X + 2, Y + 1, 4, 9, '#4a3020'); r(g, X + 3, Y + 2, 2, 7, '#a66f3b');
  r(g, X + 3, Y + 2, 2, 1, '#d0a05e'); r(g, X + 3, Y + 5, 2, 1, '#6e4626');
  r(g, X + 3, Y + 7, 12, 4, '#4a3020');
  r(g, X + 4, Y + 7, 10, 1, '#d0a05e'); r(g, X + 4, Y + 8, 10, 1, '#a66f3b');
  r(g, X + 4, Y + 9, 10, 1, '#8a5a32'); r(g, X + 7, Y + 7, 1, 1, '#e0b875');
  g.restore();
}
// v166: Tamsin's pens: fence rails round the box, grazed grass (data/maps.js RANCH_PEN); v276: her animals are
// entities now (systems/pen.js, render/wildlife.js).
function pen(g, x, y, p) {
  const X = x * T, Y = y * T, [x0, y0, x1, y1] = RANCH_PEN.box, rail = '#8a5a32', post = '#5c371e';
  r(g, X, Y, T, T, p?.snow ? '#e6e2d6' : '#7a9a52');
  let piece = '';
  if (y === y0) piece = x === x0 ? 'top-left' : x === x1 ? 'top-right' : x % 2 ? 'top-a' : 'top-b';
  else if (y === y1) piece = x === x0 ? 'bottom-left' : x === x1 ? 'bottom-right' : x % 2 ? 'bottom-a' : 'bottom-b';
  else if (x === x0) piece = 'left';
  else if (x === x1) piece = 'right';
  const F = RANCH_FENCE_SHEET, frame = F.order.indexOf(piece);
  if (frame >= 0 && ready(F.sheet)) {
    g.drawImage(sheet(F.sheet).img, frame * F.size, 0, F.size, F.size, X, Y, F.size, F.size);
    return;
  }
  if (y === y0) { r(g, X, Y + 2, T, 1, rail); r(g, X, Y + 5, T, 1, rail); }
  if (y === y1) { r(g, X, Y + 11, T, 1, rail); r(g, X, Y + 14, T, 1, rail); }
  if (x === x0) { r(g, X + 1, Y, 1, T, rail); r(g, X + 1, Y, 2, 4, post); }
  if (x === x1) { r(g, X + 14, Y, 1, T, rail); r(g, X + 13, Y, 2, 4, post); }
  // v276: the animals are no longer painted into the ground; they live and move (systems/pen.js).
}
function penFront(g, x, y) {
  const [x0, , x1, y1] = RANCH_PEN.box;
  if (y !== y1) return;
  const X = x * T, Y = y * T;
  const piece = x === x0 ? 'bottom-left' : x === x1 ? 'bottom-right' : x % 2 ? 'bottom-a' : 'bottom-b';
  const F = RANCH_FENCE_SHEET, frame = F.order.indexOf(piece);
  if (frame >= 0 && ready(F.sheet)) {
    g.drawImage(sheet(F.sheet).img, frame * F.size, 0, F.size, F.size, X, Y, F.size, F.size);
    return;
  }
  r(g, X, Y + 11, T, 1, '#8a5a32'); r(g, X, Y + 14, T, 1, '#8a5a32');
}
addEntities(() => {
  if (mapNow() !== 'village') return [];
  const [x0, , x1, y1] = RANCH_PEN.box;
  return [{
    y: y1 * T + 14,
    draw: (g) => { for (let x = x0; x <= x1; x++) penFront(g, x, y1); },
  }];
});
// v165: a market stall on the town green: a striped awning over a plank counter.
function stall(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 2, 2, 13, '#6e4626'); r(g, X + 13, Y + 2, 2, 13, '#6e4626');
  for (let i = 0; i < 4; i++) r(g, X + i * 4, Y + 1, 4, 4, i % 2 ? '#f4ead2' : '#b5452f');
  r(g, X, Y + 9, T, 4, '#a5753f'); r(g, X, Y + 9, T, 1, '#c9955a');
  r(g, X + 3, Y + 7, 3, 2, '#e2a33a'); r(g, X + 9, Y + 7, 3, 2, '#5d7a4a');
}
// v160: reeds on the mere's shore.
function reeds(g, x, y) {
  const X = x * T, Y = y * T;
  [[2, 3], [5, 1], [8, 4], [11, 2], [13, 5]].forEach(([a, b]) => { r(g, X + a, Y + b, 1, 14 - b, '#7a8a3a'); r(g, X + a, Y + b, 2, 3, '#8a5a32'); });
}
function hotSpring(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, T, '#4f9aa8'); r(g, X + 2, Y + 3, 4, 1, '#bfe6ec'); r(g, X + 9, Y + 9, 5, 1, '#bfe6ec'); r(g, X + 6, Y + 1, 1, 3, 'rgba(255,255,255,.4)');
}
function traderSpot(g, x, y) { r(g, x * T + 2, y * T + 12, 12, 3, '#2b2a2e'); }

// v67: the Smoke Peak's mouth, the shell chimes, the dry basins, the altar (the summit's nut cache in the peak) and the lantern.
function peakMouth(g, x, y, p) {
  caveMouth(g, x, y, p); r(g, x * T + 3, y * T + 14, 10, 2, '#7a2a14'); r(g, x * T + 6, y * T + 1, 4, 2, 'rgba(200,200,200,.5)');
}
function shell(g, x, y, p) {
  const X = x * T, Y = y * T, i = CHIMES.findIndex(([a, b]) => a === x && b === y), s = 4 + 2 * Math.max(0, i);
  r(g, X + 8 - s / 2, Y + 13 - s, s, s, '#f0c8b8'); r(g, X + 8 - s / 2, Y + 13 - s, s, 1, '#fbe6dc');
  for (let k = 1; k < s; k += 2) r(g, X + 8 - s / 2 + k, Y + 13 - s, 1, s, '#d89c88');
}
function basin(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 7, 12, 7, '#8d857d'); r(g, X + 2, Y + 7, 12, 1, '#a8a199'); r(g, X + 4, Y + 8, 8, 3, '#5f5a52');
}
function altar(g, x, y, p) {
  const X = x * T, Y = y * T;
  if (p.theme === 'peak') { chest(g, x, y, p); r(g, X + 6, Y + 2, 4, 2, '#c9a06a'); return; }
  r(g, X + 1, Y + 9, 14, 6, '#6f6862'); r(g, X + 1, Y + 8, 14, 2, '#a8a199'); r(g, X + 4, Y + 11, 8, 1, '#4f8f3a');
}
function lantern(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 6, Y + 7, 4, 8, '#8d857d'); r(g, X + 4, Y + 2, 8, 6, '#6f6862'); r(g, X + 6, Y + 4, 4, 2, '#2b2a2e'); r(g, X + 3, Y + 1, 10, 1, '#a8a199');
}

// v69: the travelling cart, the bookseller's stall and the prize machine.
function cartTile(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 15, 14, 1, 'rgba(0,0,0,.3)');
  r(g, X + 1, Y + 5, 14, 7, '#7a4a8a'); r(g, X + 1, Y + 5, 14, 1, '#9a6aaa'); r(g, X, Y + 2, 16, 3, '#e9c46a');
  r(g, X + 4, Y + 7, 3, 3, '#7fbf5a'); r(g, X + 9, Y + 7, 3, 3, '#d8484a');
  [X + 2, X + 10].forEach((wx) => { r(g, wx, Y + 11, 4, 4, '#3f2f22'); r(g, wx + 1, Y + 12, 2, 2, '#c9a06a'); });
}
function bookStall(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 15, 14, 1, 'rgba(0,0,0,.3)');
  r(g, X + 1, Y + 1, 14, 3, '#3f5a6a'); r(g, X + 2, Y + 4, 1, 11, '#6e4626'); r(g, X + 13, Y + 4, 1, 11, '#6e4626');
  r(g, X + 1, Y + 9, 14, 5, '#8a5a32'); r(g, X + 1, Y + 9, 14, 1, '#a07a4a');
  ['#c0443a', '#5fa8d3', '#e9c46a', '#7fbf5a', '#a070c8'].forEach((c, i) => r(g, X + 3 + i * 2, Y + 6, 2, 3, c));
}
function prizeMachine(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 3, Y + 15, 10, 1, 'rgba(0,0,0,.3)');
  r(g, X + 3, Y + 2, 10, 13, '#c9a43a'); r(g, X + 3, Y + 2, 10, 1, '#e9c46a'); r(g, X + 5, Y + 4, 6, 4, '#7fc4e8');
  r(g, X + 6, Y + 5, 2, 2, '#d8484a'); r(g, X + 13, Y + 7, 2, 1, '#6b5a48'); r(g, X + 14, Y + 5, 1, 3, '#6b5a48'); r(g, X + 6, Y + 11, 4, 2, '#3f2f22');
}


// v303: the Duskmarch (data/duskmarch.js): thick weeds you cut, and Mournfield's headstones, crypts, railing and
// dead trees. Drawn in code; winter dulls the weeds.
function weedClump(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 331 + y * 719 + 5), dark = p.snow ? '#6a6a4a' : '#2f5a2a', mid = p.snow ? '#8a8660' : '#3f7a33', lit = p.snow ? '#aaa47c' : '#6aa64a';
  r(g, X + 1, Y + 14, 14, 2, 'rgba(0,0,0,.25)'); r(g, X + 1, Y + 6, 14, 9, dark); r(g, X + 2, Y + 4, 12, 4, mid);
  for (let i = 0; i < 7; i++) { const a = 1 + (R() * 13 | 0), h = 4 + (R() * 6 | 0); r(g, X + a, Y + 12 - h, 2, h, i % 2 ? mid : lit); }
  r(g, X + 4, Y + 3, 1, 3, lit); r(g, X + 10, Y + 2, 1, 4, lit);
}
function headstone(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 97 + y * 41), lean = R() < 0.3 ? 1 : 0, stone = R() < 0.5 ? '#8a8680' : '#76726c';
  r(g, X + 3, Y + 14, 10, 2, 'rgba(0,0,0,.3)'); r(g, X + 4 + lean, Y + 4, 8, 11, stone); r(g, X + 5 + lean, Y + 3, 6, 1, stone);
  r(g, X + 5 + lean, Y + 4, 6, 1, '#a8a49c'); r(g, X + 7 + lean, Y + 6, 2, 5, '#55524d'); r(g, X + 6 + lean, Y + 7, 4, 1, '#55524d');
  if (R() < 0.5) r(g, X + 4 + lean, Y + 12, 3, 2, p.snow ? '#e8eef0' : '#4f7a32');
}
function cryptRoof(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X, Y + 6, T, 10, '#5a5650'); r(g, X, Y + 6, T, 2, p.snow ? '#e8eef0' : '#77726a'); r(g, X, Y + 10, T, 1, '#46423d');
  for (let i = 0; i < 4; i++) r(g, X + i * 4 + 1, Y + 12, 2, 3, '#4c4843');
}
function cryptFront(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, 15, '#6e6a63'); r(g, X, Y + 15, T, 1, 'rgba(0,0,0,.35)');
  r(g, X, Y + 4, T, 1, '#5a5650'); r(g, X, Y + 9, T, 1, '#5a5650'); r(g, X + 7, Y, 1, 4, '#5a5650'); r(g, X + 3, Y + 5, 1, 4, '#5a5650'); r(g, X + 11, Y + 5, 1, 4, '#5a5650');
  r(g, X + 5, Y + 6, 6, 9, '#55514b'); r(g, X + 6, Y + 5, 4, 1, '#55514b'); r(g, X + 5, Y + 10, 6, 1, '#47433e'); r(g, X + 7, Y + 6, 1, 4, '#47433e');   // 97a: a sealed arch
}
function railing(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X, Y + 6, T, 1, '#2b2a2e'); r(g, X, Y + 12, T, 1, '#2b2a2e');
  for (let i = 1; i < T; i += 4) { r(g, X + i, Y + 4, 1, 11, '#3a393f'); r(g, X + i, Y + 3, 1, 1, '#6a6870'); }
}
function deadTree(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 53 + y * 151), bark = '#4a3a2e', hi = '#6a5644', f = R() < 0.5 ? 1 : -1;
  r(g, X + 6, Y + 4, 4, 11, bark); r(g, X + 6, Y + 4, 1, 11, hi);
  r(g, X + 8 + f * 2, Y + 2, 2, 4, bark); r(g, X + 3, Y + 6, 3, 2, bark); r(g, X + 1, Y + 4, 2, 2, bark); r(g, X + 10, Y + 8, 4, 2, bark); r(g, X + 13, Y + 6, 2, 2, bark);
  r(g, X + 5, Y + 1, 2, 3, bark); if (p.snow) { r(g, X + 6, Y + 4, 4, 1, '#e8eef0'); r(g, X + 10, Y + 8, 4, 1, '#e8eef0'); }
}

// 97a: the key chain's pieces: the Tangle's mossy chest (shut, open), the crypt door (barred, open), coffins and
// the great sarcophagus (shut, its lid pushed aside).
function oldChest(g, x, y, p) {
  chest(g, x, y, p);
  const X = x * T, Y = y * T;
  r(g, X + 3, Y + 4, 4, 2, p.snow ? '#e8eef0' : '#5d8a3a'); r(g, X + 10, Y + 9, 3, 2, p.snow ? '#e8eef0' : '#4f7a32');
}
function oldChestOpen(g, x, y, p) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.35)'); r(g, X + 2, Y + 1, 12, 4, '#a5753f'); r(g, X + 2, Y + 1, 12, 1, '#e9b44c');
  r(g, X + 2, Y + 6, 12, 8, '#8a5a32'); r(g, X + 3, Y + 6, 10, 3, '#2a1a10'); r(g, X + 2, Y + 6, 1, 8, '#e9b44c'); r(g, X + 13, Y + 6, 1, 8, '#e9b44c');
}
function cryptDoor(g, x, y, p) {
  cryptFront(g, x, y, p);
  const X = x * T, Y = y * T;
  r(g, X + 5, Y + 6, 6, 9, '#1a1612'); r(g, X + 6, Y + 5, 4, 1, '#1a1612');
  for (let i = 0; i < 3; i++) r(g, X + 6 + i * 2, Y + 6, 1, 9, '#6a6870');
  r(g, X + 5, Y + 9, 6, 1, '#6a6870'); r(g, X + 9, Y + 11, 1, 2, '#5d8a3a');
}
function cryptDoorOpen(g, x, y, p) {
  cryptFront(g, x, y, p);
  const X = x * T, Y = y * T;
  r(g, X + 5, Y + 6, 6, 9, '#120e0b'); r(g, X + 5, Y + 6, 1, 9, '#3a393f');
}
function coffin(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 3, Y + 14, 10, 2, 'rgba(0,0,0,.35)'); r(g, X + 4, Y + 1, 8, 14, '#5a4a3e'); r(g, X + 5, Y + 2, 6, 12, '#6e5a4a');
  r(g, X + 7, Y + 4, 2, 6, '#3e3229'); r(g, X + 6, Y + 5, 4, 1, '#3e3229');
}
function sarcophagus(g, x, y, p, open = false) {
  const X = x * T, Y = y * T;
  r(g, X, Y + 14, T, 2, 'rgba(0,0,0,.35)'); r(g, X, Y + 4, T, 11, '#77726a'); r(g, X, Y + 4, T, 1, '#a8a49c');
  r(g, X + 2, Y + 7, 12, 1, '#55524d'); r(g, X + 2, Y + 12, 12, 1, '#55524d');
  if (open) { r(g, X + 2, Y + 5, 12, 6, '#1a1612'); r(g, X - 2 + 6, Y + 1, 12, 4, '#8a8680'); }
  else { r(g, X + 1, Y + 1, 14, 4, '#8a8680'); r(g, X + 7, Y + 2, 2, 2, '#c9a43a'); }
}

// 97c: the catacombs (data/catacombs.js): gates (shut, raised), sconces, levers under their carvings, the plaque,
// spike plates, cracked floor, the pit, the brazier, the bier and the ossuary's walls of stacked bones. Flames and
// rising spikes are drawn each frame over these (render/catacombs.js).
function gate(g, x, y, p, open = false) {
  const X = x * T, Y = y * T;
  if (open) { r(g, X, Y, T, 3, '#2b2a2e'); for (let i = 1; i < T; i += 4) r(g, X + i, Y + 3, 2, 2, '#4a4950'); return; }
  r(g, X, Y + 14, T, 2, 'rgba(0,0,0,.35)');
  for (let i = 1; i < T; i += 4) { r(g, X + i, Y, 2, 15, '#3a393f'); r(g, X + i, Y, 1, 15, '#6a6870'); r(g, X + i, Y + 14, 2, 2, '#2b2a2e'); }
  r(g, X, Y + 4, T, 2, '#4a4950'); r(g, X, Y + 10, T, 2, '#4a4950'); r(g, X, Y + 4, T, 1, '#7a7880');
}
function sconce(g, x, y, p, lit = false) {
  const X = x * T, Y = y * T;
  r(g, X + 5, Y + 9, 6, 2, '#2b2a2e'); r(g, X + 7, Y + 11, 2, 4, '#2b2a2e'); r(g, X + 6, Y + 6, 4, 4, '#4a3a2e'); r(g, X + 6, Y + 6, 4, 1, lit ? '#e9862a' : '#2a2018');
}
const MARKS = {   // a carving above each lever, 5 x 4 px
  owl: (g, X, Y) => { r(g, X, Y, 5, 4, '#2a2620'); r(g, X + 1, Y + 1, 1, 1, '#c9a43a'); r(g, X + 3, Y + 1, 1, 1, '#c9a43a'); r(g, X + 2, Y + 3, 1, 1, '#c9a43a'); },
  key: (g, X, Y) => { r(g, X, Y + 1, 2, 2, '#c9a43a'); r(g, X + 2, Y + 2, 3, 1, '#c9a43a'); r(g, X + 4, Y + 3, 1, 1, '#c9a43a'); },
  bell: (g, X, Y) => { r(g, X + 1, Y, 3, 3, '#c9a43a'); r(g, X, Y + 3, 5, 1, '#c9a43a'); },
  crow: (g, X, Y) => { r(g, X, Y + 1, 5, 1, '#1a1612'); r(g, X + 1, Y + 2, 3, 1, '#1a1612'); r(g, X + 3, Y, 1, 1, '#1a1612'); r(g, X + 4, Y + 1, 1, 1, '#c9a43a'); },
};
function lever(g, x, y, p, down = false) {
  const X = x * T, Y = y * T, mark = CATA.levers.find((l) => l.x === x && l.y === y)?.mark;
  r(g, X + 4, Y + 7, 8, 8, '#55524d'); r(g, X + 5, Y + 8, 6, 6, '#3a3834'); r(g, X + 7, Y + 10, 2, 2, '#2b2a2e');
  if (down) { r(g, X + 7, Y + 11, 2, 5, '#6a6870'); r(g, X + 6, Y + 14, 4, 2, '#8a2a22'); }
  else { r(g, X + 7, Y + 5, 2, 6, '#6a6870'); r(g, X + 6, Y + 4, 4, 2, '#8a2a22'); }
  if (MARKS[mark]) MARKS[mark](g, X + 5, Y + 1);
}
function plaque(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 2, Y + 4, 12, 10, '#7a5a2a'); r(g, X + 3, Y + 5, 10, 8, '#a5753f'); r(g, X + 3, Y + 5, 10, 1, '#c9a43a');
  for (const j of [7, 9, 11]) r(g, X + 4, Y + j, 8, 1, '#5a3a1a');
}
function spikePlate(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 1, 14, 14, '#4a4744'); r(g, X + 1, Y + 1, 14, 1, '#5e5a55'); r(g, X + 1, Y + 14, 14, 1, '#33302d');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) r(g, X + 2 + i * 4, Y + 7 + j * 6, 2, 1, '#1a1814');
}
function crumble(g, x, y) {
  const X = x * T, Y = y * T, R = rng(x * 211 + y * 97);
  r(g, X, Y, T, T, '#5a544c'); r(g, X, Y, T, 1, '#6e675e');
  for (let i = 0; i < 3; i++) { const a = R() * 12 | 0, b = R() * 12 | 0; r(g, X + 2 + a, Y + 2 + b, Math.min(3 + (R() * 4 | 0), 14 - a), 1, '#2a2620'); r(g, X + 2 + a, Y + 3 + b, 1, 2, '#2a2620'); }   // cracks stay in the tile
}
function pit(g, x, y) {
  const X = x * T, Y = y * T;
  r(g, X, Y, T, T, '#07060b'); r(g, X + (x % 3) * 4, Y + 6 + (y % 2) * 4, 2, 1, '#14121c');
}
function brazier(g, x, y, p, lit = false) {
  const X = x * T, Y = y * T;
  r(g, X + 3, Y + 14, 10, 2, 'rgba(0,0,0,.35)'); r(g, X + 7, Y + 9, 2, 6, '#3a393f'); r(g, X + 4, Y + 14, 8, 1, '#3a393f');
  r(g, X + 2, Y + 6, 12, 4, '#4a4950'); r(g, X + 3, Y + 6, 10, 1, '#6a6870');
  r(g, X + 4, Y + 5, 8, 2, lit ? '#e9862a' : '#2a2620'); if (lit) r(g, X + 6, Y + 5, 3, 1, '#ffd25a');
}
function bier(g, x, y, p, empty = false) {
  const X = x * T, Y = y * T;
  r(g, X + 1, Y + 14, 14, 2, 'rgba(0,0,0,.35)'); r(g, X + 1, Y + 5, 14, 10, '#6e6a63'); r(g, X + 1, Y + 5, 14, 2, '#8a8680'); r(g, X + 2, Y + 12, 12, 1, '#55524d');
  if (!empty) { r(g, X + 5, Y + 4, 6, 2, '#5d6a52'); r(g, X + 5, Y + 4, 2, 2, '#8aa070'); r(g, X + 10, Y + 3, 1, 1, '#fff1b8'); }
}
function bones(g, x, y) {   // a wall of stacked bones: rows of long bones, their knobbed ends out, skulls set among them
  const X = x * T, Y = y * T, R = rng(x * 131 + y * 71);
  r(g, X, Y, T, T, '#231f1a');
  g.save(); g.beginPath(); g.rect(X, Y, T, T); g.clip();
  for (let j = 0; j < 4; j++) {
    const py = Y + j * 4, off = (j % 2) * 4;
    for (let i = -1; i < 3; i++) {
      const px = X + off + i * 8;
      if (R() < 0.22) { r(g, px + 2, py, 5, 4, '#d8cfb8'); r(g, px + 3, py + 1, 1, 1, '#231f1a'); r(g, px + 5, py + 1, 1, 1, '#231f1a'); r(g, px + 3, py + 3, 3, 1, '#a89e86'); }
      else { const c = R() < 0.5 ? '#b8ae96' : '#9e9480'; r(g, px + 1, py + 1, 7, 2, c); r(g, px, py, 2, 4, c); r(g, px + 7, py, 2, 4, c); r(g, px + 1, py + 1, 7, 1, '#cfc6ae'); }
    }
  }
  g.restore();
  r(g, X, Y, T, 1, 'rgba(255,255,255,.08)'); r(g, X, Y + 15, T, 1, 'rgba(0,0,0,.5)');
}

// v89: the things on cave and special tiles, without their ground (PROP_GROUND says what lies under each), so a
// tile set can draw the ground (render/renderer.js). CAVE_ART draws both, as before.
export const PROP_ART = {
  '¢': cartTile, '§': bookStall, '¤': prizeMachine,
  y: caveMouth, t: caveCrate, $: chest,
  U: ladderUp, L: ladderDown, 'ǩ': crackedWall, 'ȵ': campfire, 'ȶ': caveWater, 'ɕ': bridge(true), 'ɟ': bridge(false), 'ɠ': ice, 'ɧ': smelter, 'ʉ': crystalPillar, 'ʏ': singing(0), 'ʐ': singing(1), 'ʒ': singing(2), 'ʑ': crystalSeal, 'ʎ': crystalAnvil, 'ʓ': hatch, 'ʔ': cursedChest, 'ɩ': rune(false), 'ɪ': rune(true), 'ɬ': cracking, 'ɫ': minerSpot, 'ʗ': bubblingPool, 'ʙ': songTablet, 'ʄ': cleatPeg, 'ɦ': (g, x, y, p) => cleatPeg(g, x, y, p, true),   // v366, v367, v368, v369
  [SAND]: sinkSand, [SINKING]: sinkGiving, [SINKHOLE]: sinkhole,   // v382
  [FLOOD]: floodwater,   // v388
  [COOLED]: cooledSlag,   // v390
  [VENT_GRATE]: ventGrate,   // v391
  [LEDGE]: ledgeEdge,   // v392
  [FUMAROLE]: fumarole,   // v393
  [TOMB.seal]: tombSeal, [TOMB.open]: tombOpen, [TOMB.lever]: tombLever, [TOMB.pulled]: (g, x, y, p) => tombLever(g, x, y, p, true),   // v386
  r: mineRock(null), c: mineRock('#d0874a'), i: mineRock('#c9ccd6'),
  '%': mineRock('#e9c46a'), '*': mineRock('#9a7ae0'), '^': cavernDoor, '!': shaft,
  '#': mineRock('#e9862a'), '~': lava, '>': ventDoor, '=': forgeAnvil,
  '@': shrineDoor, '+': pedestal,
  '|': fallenLog, '}': rubble, ';': grate, '{': hotSpring, '?': traderSpot,
  '7': peakMouth, '8': shell, '9': basin, '<': altar, '`': lantern,
  'ħ': hedge, 'ǧ': gardenBed, 'ƀ': bench, 'ɓ': (g, x, y) => sideBench(g, x, y, true), 'ɗ': (g, x, y) => sideBench(g, x, y, false), 'ɲ': pen,   // v159; v166 the pens; v356 side benches
  'ʋ': reeds,   // v160
  'ʂ': stall,   // v165
  'ψ': weedClump, 'ɤ': headstone, 'ɮ': cryptRoof, 'ɯ': cryptFront, 'ɸ': railing, 'ʇ': deadTree,   // v303
  'ʊ': oldChest, 'ʖ': oldChestOpen, 'ʞ': cryptDoor, 'ʡ': cryptDoorOpen, 'ʚ': coffin, 'ʛ': sarcophagus, 'ʜ': (g, x, y, p) => sarcophagus(g, x, y, p, true),   // 97a
  'ʩ': gate, 'ʪ': (g, x, y, p) => gate(g, x, y, p, true), 'ʫ': sconce, 'ʬ': (g, x, y, p) => sconce(g, x, y, p, true), 'ʭ': lever, 'ʮ': (g, x, y, p) => lever(g, x, y, p, true),   // 97c
  'ʯ': plaque, 'ʰ': spikePlate, 'ʱ': crumble, 'ʲ': pit, 'ʳ': brazier, 'ʴ': (g, x, y, p) => brazier(g, x, y, p, true), 'ʵ': bier, 'ʶ': (g, x, y, p) => bier(g, x, y, p, true), 'ʷ': bones,
  ...BRIAR_ART,   // 203
  ...YARD_ART, ...CRYPT_ART,   // 204
  ...SCENERY_ART,   // v195: bushes, boulders, stumps, woodpiles, hay, barrels, planters (render/scenery.js)
};
// The ground under each prop: a cave's floor or wall, grass (with the salt its blades and flowers use) or sand.
// Props not listed draw their whole tile, or sit on whatever the map has there (the ladder down, mine rocks).
export const PROP_GROUND = {
  U: 'wall', '^': 'wall', '>': 'wall', 'ǩ': 'wall', 'ȵ': 'floor', 'ȶ': 'floor', 'ɕ': 'floor', 'ɟ': 'floor', 'ɠ': 'floor', 'ɧ': 'floor', 'ʉ': 'floor', 'ʏ': 'floor', 'ʐ': 'floor', 'ʒ': 'floor', 'ʑ': 'wall', 'ʎ': 'floor', 'ʓ': 'floor', 'ʔ': 'floor', 'ɩ': 'floor', 'ɪ': 'floor', 'ɬ': 'floor', 'ɫ': 'floor', 'ʗ': 'floor', 'ʙ': 'floor', 'ʄ': 'floor', 'ɦ': 'floor', [SAND]: 'floor', [SINKING]: 'floor', [SINKHOLE]: 'floor', [FLOOD]: 'floor', [COOLED]: 'floor', [VENT_GRATE]: 'floor', [LEDGE]: 'floor', [FUMAROLE]: 'floor', [TOMB.seal]: 'wall', [TOMB.open]: 'floor', [TOMB.lever]: 'wall', [TOMB.pulled]: 'wall', t: 'floor', $: 'floor', '!': 'floor', '=': 'floor', '+': 'floor', '?': 'floor',
  '|': 'grass:29', '}': 'grass:23', ';': 'grass:37', '9': 'grass:41', '<': 'grass:43', '`': 'grass:47',
  '¢': 'grass:53', '§': 'grass:59', '¤': 'grass:61', '8': 'sand',
  'ħ': 'grass:67', 'ǧ': 'grass:71', 'ƀ': 'grass:73', 'ɓ': 'grass:73', 'ɗ': 'grass:73', 'ʋ': 'grass:79', 'β': 'grass:83', 'ʂ': 'grass:89', 'ɲ': 'grass:97',
  'ψ': 'grass:109', 'ɤ': 'grass:113', 'ɮ': 'grass:127', 'ɯ': 'grass:131', 'ɸ': 'grass:137', 'ʇ': 'grass:139',   // v303
  'ʊ': 'grass:149', 'ʖ': 'grass:149', 'ʞ': 'grass:151', 'ʡ': 'grass:151', 'ʚ': 'floor', 'ʛ': 'floor', 'ʜ': 'floor',   // 97a
  'ʩ': 'floor', 'ʪ': 'floor', 'ʫ': 'wall', 'ʬ': 'wall', 'ʭ': 'wall', 'ʮ': 'wall', 'ʯ': 'wall', 'ʰ': 'floor', 'ʱ': 'floor', 'ʲ': 'floor',   // 97c
  'ʳ': 'floor', 'ʴ': 'floor', 'ʵ': 'floor', 'ʶ': 'floor', 'ʷ': 'floor',
  ...Object.fromEntries(Object.keys(BRIAR_ART).map((t) => [t, 'grass:157'])),   // 203
  ...Object.fromEntries(Object.keys(YARD_ART).map((t) => [t, 'grass:163'])), ...CRYPT_GROUND,   // 204
  ...Object.fromEntries(Object.keys(SCENERY_ART).map((t, i) => [t, `grass:${101 + 2 * i}`])),   // v195
  [FOOTBRIDGE]: 'water',   // 205
};
function propGround(t, g, x, y, p) {
  const k = PROP_GROUND[t];
  if (t === '<' && p.theme === 'peak') return drawCaveFloor(g, x, y, p);   // the summit's altar is a chest
  if (k === 'wall') caveWall(g, x, y, p);
  else if (k === 'floor') drawCaveFloor(g, x, y, t === 't' ? undefined : p);   // the farm cave's crate: always rock
  else if (k === 'sand') drawSand(g, x, y, p);
  else if (k === 'water') drawWater(g, x, y, p);
  else if (k) drawGrass(g, x, y, p, +k.split(':')[1]);
}
// v95: props that change with the place or the season: which variant a tile shows (VARIANTS_SHEET.order keys).
const snowy = (x, y, p) => (p.snow ? 'snow' : '');
export const PROP_VARIANT = {
  '@': snowy, y: snowy, 7: snowy,
  '+': (x) => Object.keys(SHRINE.pedestals).find((k) => SHRINE.pedestals[k] === x) || '',
  8: (x, y) => String(Math.max(0, CHIMES.findIndex(([a, b]) => a === x && b === y))),
  '<': (x, y, p) => (p.theme === 'peak' ? 'peak' : ''),
};
export const variantKey = (t, x, y, p) => { const v = PROP_VARIANT[t]?.(x, y, p); return v ? `${t}:${v}` : t; };
// v89: a prop from the props sheet once it has loaded, else drawn in code; over a ground drawn by a tile set.
// v95: props with variants from the variants sheet, one frame per variant.
// 97b: the Duskmarch's tiles from dusk.png: the frame for a tile (variants spread by place), or -1.
const pickOf = (x, y, n) => (((x * 7 + y * 13) ^ (x * y)) >>> 0) % n;
const DUSK_PICK = {
  'ψ': (x, y) => `weeds${pickOf(x, y, 3)}`, 'ɤ': (x, y) => `stone${pickOf(x, y, 5)}`, 'ʇ': (x, y) => `tree${pickOf(x, y, 3)}`,
  'ɮ': (x, y) => `roof${cryptPart(x, y)}`, 'ɯ': (x, y) => `front${cryptPart(x, y)}`,
  'ʞ': () => 'door', 'ʡ': () => 'doorOpen', 'ɸ': () => 'railing', 'ʊ': () => 'chest', 'ʖ': () => 'chestOpen',
  'ʚ': () => 'coffin', 'ʛ': () => 'sarcophagus', 'ʜ': () => 'sarcophagusOpen',
};
// The frames of pieces.png a joined or varying surface is drawn from, bottom first (data/sprites.js PIECES_SHEET):
// a variant picked by place, then its edges where it meets other ground (the same sides the code art draws).
const edges = (k, j) => ['Up', 'Down', 'Left', 'Right'].filter((s) => !j[s.toLowerCase()]).map((s) => k + s);
const water = (x, y, p) => `water${pickOf(x, y, 4)}${joins(p, x, y, WATER_SHEET).up ? '' : 'e'}`;
const sand = (x, y, p) => [`sand${y % 4}`, ...edges('sand', joins(p, x, y, SAND_SHEET))];
export const PIECE_PICK = {
  [HEDGE]: (x, y, p) => { const up = p?.grid?.[y - 1]?.[x] === HEDGE, down = p?.grid?.[y + 1]?.[x] === HEDGE; return [up && down ? 'hedgeBoth' : up ? 'hedgeUp' : down ? 'hedgeDown' : HEDGE]; },   // 205
  [WATER]: (x, y, p) => [water(x, y, p)], [BRIDGE_H]: (x, y, p) => [water(x, y, p), 'bridgeH'], [BRIDGE_V]: (x, y, p) => [water(x, y, p), 'bridgeV'],
  [POOL]: (x, y, p) => [water(x, y, p), 'bubbles'], [FLOOD]: (x, y, p) => [`flood${pickOf(x, y, 4)}${joins(p, x, y, WATER_SHEET).up ? '' : 'e'}`],
  [ICE.tile]: (x, y, p) => [`ice${pickOf(x, y, 4)}`, ...edges('ice', joins(p, x, y, ICE_SHEET))],
  [SAND]: sand, [SINKING]: (x, y, p) => [...sand(x, y, p), 'giving'], [SINKHOLE]: (x, y, p) => [...sand(x, y, p), 'sinkhole'],
  [COOLED]: (x, y) => [`slag${pickOf(x, y, 4)}`], 'ʱ': (x, y) => [`crumble${pickOf(x, y, 4)}`], 'ᛒ': (x, y) => [`tussock${pickOf(x, y, 4)}`], 'ᛗ': (x, y) => [`mound${pickOf(x, y, 4)}`], 'ᛜ': (x, y) => [`flags${pickOf(x, y, 4)}`], 'ʷ': (x, y) => [`bones${pickOf(x, y, 4)}`],
  [LEDGE]: (x) => [`ledge${x % 4}`], 'ʲ': (x, y) => [`pit${x % 3}${y % 2}`],
};
export const pieceFrames = (t, x, y, p) => (PIECE_PICK[t] ? PIECE_PICK[t](x, y, p) : PIECES_SHEET.names.includes(t) ? [t] : null);
export const duskFrame = (t, x, y) => (DUSK_PICK[t] ? DUSK_SHEET.names.indexOf(DUSK_PICK[t](x, y)) : -1);
// 205: snow on the hedges and garden beds (pieces.png has one frame for every season).
function snowOn(g, t, x, y, p) {
  const X = x * T, Y = y * T;
  if (t === 'ǧ') { for (const b of [3, 9]) { r(g, X + 1, Y + b - 1, 14, 3, '#dfe8ee'); r(g, X + 1, Y + b - 1, 14, 1, '#f6fafc'); } return; }
  if (t !== HEDGE) return;
  const side = p.grid?.[y - 1]?.[x] === HEDGE;
  if (!side) { r(g, X, Y + 1, T, 4, '#eef4f7'); r(g, X, Y + 5, T, 1, '#c4d2dc'); for (const a of [2, 9]) r(g, X + a, Y + 5, 3, 1, '#eef4f7'); }
  else { r(g, X + 3, Y, 10, 16, '#eef4f7'); for (const b of [2, 9]) { r(g, X + 2, Y + b, 1, 4, '#eef4f7'); r(g, X + 13, Y + b + 2, 1, 4, '#c4d2dc'); } for (const [a, b] of HEDGE_LIGHT) { r(g, X + a, Y + b, 2, 2, '#4f8a3a'); r(g, X + a + 1, Y + b + 2, 2, 1, '#c4d2dc'); } if (p.grid?.[y + 1]?.[x] !== HEDGE) r(g, X, Y + 11, T, 5, '#24452a'); }
}
export function drawProp(g, t, x, y, p) {
  const k = duskFrame(t, x, y), D = DUSK_SHEET;
  if (k >= 0 && ready(D.sheet)) return g.drawImage(sheet(D.sheet).img, k * D.size, p.snow ? D.size : 0, D.size, D.size, x * T, y * T, D.size, D.size);
  const Q = PIECES_SHEET, fr = pieceFrames(t, x, y, p);
  if (fr && ready(Q.sheet)) { for (const f of fr) g.drawImage(sheet(Q.sheet).img, Q.names.indexOf(f) * Q.size, 0, Q.size, Q.size, x * T, y * T, Q.size, Q.size); if (p.snow) snowOn(g, t, x, y, p); return; }
  const C = SCENERY_SHEET, m = C.order.indexOf(t), row = C.rows.indexOf(p.season);
  if (m >= 0 && row >= 0 && !!p.snow === (C.rows[row] === 'Winter') && ready(C.sheet)) return g.drawImage(sheet(C.sheet).img, m * C.size, row * C.size, C.size, C.size, x * T, y * T, C.size, C.size);
  const P = PROPS_SHEET, i = P.order.indexOf(t);
  if (i >= 0 && ready(P.sheet)) return g.drawImage(sheet(P.sheet).img, i * P.size, 0, P.size, P.size, x * T, y * T, P.size, P.size);
  const V = VARIANTS_SHEET, j = PROP_VARIANT[t] ? V.order.indexOf(variantKey(t, x, y, p)) : -1;
  if (j >= 0 && ready(V.sheet)) return g.drawImage(sheet(V.sheet).img, j * V.size, 0, V.size, V.size, x * T, y * T, V.size, V.size);
  PROP_ART[t](g, x, y, p);
}
export const CAVE_ART = Object.fromEntries([['X', caveWall], ...Object.entries(PROP_ART).map(([t, f]) => [t, (g, x, y, p) => { propGround(t, g, x, y, p); f(g, x, y, p); }])]);

// v22 farm layouts: quarry floor and sand.
export function drawQuarry(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 613 + y * 211 + 3);
  r(g, X, Y, T, T, p.snow ? '#c9cdd0' : '#9a9286');
  for (let i = 0; i < 6; i++) r(g, X + (R() * 14 | 0), Y + (R() * 14 | 0), 2, 1, R() < 0.5 ? '#857d72' : '#b3ab9e');
}
export function drawSand(g, x, y, p) {
  const X = x * T, Y = y * T, R = rng(x * 457 + y * 883 + 9);
  r(g, X, Y, T, T, p.snow ? '#e6e2d6' : '#e3cf9a');
  for (let i = 0; i < 5; i++) r(g, X + (R() * 15 | 0), Y + (R() * 15 | 0), 1, 1, R() < 0.5 ? '#cdb77f' : '#f0e2b8');
}

// ---- The farmhouse inside (v24). decor: { wall, floor } indexes into WALLPAPERS and FLOORS. ----
function pattern(g, X, Y, d, wall) {
  r(g, X, Y, T, T, d.base);
  const a = d.accent;
  if (d.pattern === 'stripe') { r(g, X + 3, Y, 2, T, a); r(g, X + 11, Y, 2, T, a); }
  else if (d.pattern === 'dots') { r(g, X + 3, Y + 3, 2, 2, a); r(g, X + 11, Y + 11, 2, 2, a); r(g, X + 11, Y + 3, 1, 1, a); r(g, X + 3, Y + 11, 1, 1, a); }
  else if (d.pattern === 'check') { r(g, X, Y, 8, 8, a); r(g, X + 8, Y + 8, 8, 8, a); }
  else if (d.pattern === 'boards') { [0, 5, 10].forEach((o) => r(g, X, Y + o + 4, T, 1, a)); r(g, X + (wall ? 7 : 5), Y, 1, 5, a); r(g, X + 11, Y + 5, 1, 5, a); }
  else if (d.pattern === 'tiles') { r(g, X, Y + 7, T, 1, a); r(g, X + 7, Y, 1, T, a); r(g, X + 1, Y + 1, 5, 5, 'rgba(255,255,255,.08)'); }
  else if (d.pattern === 'weave') { for (let i = 0; i < 4; i++) r(g, X + i * 4, Y + (i % 2) * 4, 3, 8, a); r(g, X, Y + 8, T, 1, a); }
  else if (d.pattern === 'sprig') { r(g, X + 5, Y + 4, 1, 6, a); r(g, X + 3, Y + 5, 2, 1, a); r(g, X + 6, Y + 7, 2, 1, a); }
  else if (d.pattern === 'brick') { [0, 5, 10].forEach((o, i) => { r(g, X, Y + o + 4, T, 1, a); r(g, X + (i % 2 ? 4 : 10), Y + o, 1, 4, a); }); }
}
const ON_WALL = new Set(['I', '_', 'ʌ']);   // the wall and what hangs on it
export function drawHouseTile(g, x, y, t, below, walls, floors, decor) {
  const X = x * T, Y = y * T;
  if (t === '.') { r(g, X, Y, T, T, '#14100c'); return; }
  if (ON_WALL.has(t)) {   // v47: the phone hangs on a wall face (v172: and the attic ladder)
    if (below && !ON_WALL.has(below) && below !== '.') {   // v299: what hangs on a wall is wall, so the top above it stays a top   // the wall's face (v87: from the wallpaper sheet once it has loaded)
      if (ready(DECOR_SHEETS.walls)) return g.drawImage(sheet(DECOR_SHEETS.walls).img, (walls[decor.wall] ? decor.wall : 0) * T, 0, T, T, X, Y, T, T);
      pattern(g, X, Y, walls[decor.wall] || walls[0], true); r(g, X, Y + 14, T, 2, '#3f3226'); return;
    }
    r(g, X, Y, T, T, '#4a3828'); r(g, X, Y, T, 1, '#5c4632'); r(g, X, Y + 15, T, 1, '#2b2018');   // wall tops
    return;
  }
  if (ready(DECOR_SHEETS.floors)) g.drawImage(sheet(DECOR_SHEETS.floors).img, (floors[decor.floor] ? decor.floor : 0) * T, 0, T, T, X, Y, T, T);   // v87
  else pattern(g, X, Y, floors[decor.floor] || floors[0], false);
  if (t === 'E') { r(g, X + 2, Y + 3, 12, 10, '#8a5a32'); r(g, X + 3, Y + 4, 10, 8, '#b5452f'); }   // doormat
}
// v299: a bed seen from above and in front, readable at a glance: a panelled headboard with turned posts reaching up
// the wall, plump pillows, the sheet folded back over a patchwork quilt that drapes over the sides, a footboard.
// X, Y: the top-left pixel of its block of tiles (W x H px); quilt and wood are its two colours. Used by the farmhouse
// bed and every bed in a neighbour's home (render/interiors.js).
export function drawBed(c, X, Y, W, H, quilt, wood) {
  const wl = tone(wood, 1.3), wd = tone(wood, 0.72), wk = tone(wood, 0.48);
  const ql = tone(quilt, 1.25), qp = tone(quilt, 1.1), qd = tone(quilt, 0.8), qk = tone(quilt, 0.6);
  const L = X + 1, R = X + W - 2, foot = Y + H - 5;
  r(c, X + 2, Y + H - 1, W - 3, 1, 'rgba(0,0,0,.24)'); r(c, X + W - 1, Y + 3, 1, H - 3, 'rgba(0,0,0,.14)');   // on the floor
  // the headboard: an outline, the board, a sunk panel (two on a double), posts with knobs at its ends
  r(c, L, Y - 6, W - 2, 10, wk); r(c, L + 1, Y - 5, W - 4, 8, wood); r(c, L + 1, Y - 5, W - 4, 1, wl);
  const panels = W > T ? 2 : 1, pw = Math.floor((W - 8 - (panels - 1) * 2) / panels);
  for (let i = 0; i < panels; i++) { const px = L + 3 + i * (pw + 2); r(c, px, Y - 3, pw, 4, wd); r(c, px, Y - 3, pw, 1, wk); r(c, px, Y, pw, 1, wl); }
  for (const px of [L, R - 1]) { r(c, px, Y - 7, 2, 11, wk); r(c, px, Y - 6, 1, 9, wood); r(c, px, Y - 8, 2, 2, wood); r(c, px, Y - 8, 1, 1, wl); }
  // the mattress under it all: rails at the sides
  r(c, L, Y + 4, W - 2, foot - Y - 4, wk); r(c, L + 1, Y + 4, W - 4, foot - Y - 4, '#e8dcc0');
  // pillows, rounded, with a shaded underside and a crease
  const pillows = W > T ? 2 : 1, gap = pillows > 1 ? 2 : 0, pwid = Math.floor((W - 6 - gap) / pillows);
  for (let i = 0; i < pillows; i++) {
    const px = X + 3 + i * (pwid + gap), py = Y + 4;
    r(c, px + 1, py, pwid - 2, 6, '#fbf7ec'); r(c, px, py + 1, pwid, 4, '#fbf7ec');
    r(c, px + 1, py + 5, pwid - 2, 1, '#d9cfb8'); r(c, px + pwid - 1, py + 2, 1, 3, '#d9cfb8');
    r(c, px + 2, py + 2, pwid - 4, 1, '#ece4d2'); r(c, px + 1, py + 1, 1, 1, '#ffffff');
  }
  // the sheet folded back, then the quilt: lit fold, patchwork with stitched corners, darker draped edges
  const qy = Y + 11;
  r(c, L, qy, W - 2, 2, '#f4ead2'); r(c, L, qy + 2, W - 2, 1, '#cfc2a4');
  const qt = qy + 3, qb = foot + 1;
  r(c, L, qt, W - 2, qb - qt, quilt); r(c, L, qt, W - 2, 1, ql);
  for (let y = qt + 1, j = 0; y < qb - 2; y += 4, j++) for (let x = L + 1, i = 0; x < R; x += 4, i++) {
    if ((i + j) % 2) r(c, x, y, Math.min(4, R - x), Math.min(4, qb - 2 - y), qp);
    r(c, x, y, 1, 1, qd);
  }
  r(c, L, qt, 1, qb - qt, qd); r(c, R, qt, 1, qb - qt, qd);   // drapes over the rails
  r(c, L, qb - 2, W - 2, 2, qd); r(c, L, qb - 1, W - 2, 1, qk);   // hangs over the foot
  // the footboard, lower than the head, posts at its corners
  r(c, L, foot + 1, W - 2, 4, wk); r(c, L + 1, foot + 1, W - 4, 2, wood); r(c, L + 1, foot + 1, W - 4, 1, wl); r(c, L + 1, foot + 3, W - 4, 1, wd);
  for (const px of [L, R - 1]) { r(c, px, foot - 1, 2, 6, wk); r(c, px, foot - 1, 1, 1, wl); r(c, px, foot, 1, 4, wood); }
}
export const HOUSE_ART = {
  // v173: the dining room's long table: a polished top, an edge, chairs drawn at its long sides.
  'ŧ': (g, x, y, m) => {
    const X = x * T, Y = y * T, top = m[y - 1]?.[x] !== 'ŧ';
    r(g, X, Y + (top ? 4 : 0), T, top ? 12 : 12, '#8a5a32'); r(g, X, Y + (top ? 4 : 0), T, 2, '#b0804a');
    if (!top) r(g, X, Y + 11, T, 2, '#5c371e');
    r(g, X + 5, top ? Y : Y + 13, 6, 3, '#6e4626');
    if (top && x % 2) r(g, X + 6, Y + 7, 4, 3, '#f4ead2');
  },
  // v172: the attic ladder: rails and rungs on a wall face, or a hatch in the attic floor's edge.
  'ʌ': (g, x, y, m) => {
    const X = x * T, Y = y * T;
    if (m[y + 1]?.[x] === '.') { r(g, X + 2, Y + 3, 12, 10, '#3f3226'); r(g, X + 3, Y + 4, 10, 8, '#14100c'); for (let i = 0; i < 3; i++) r(g, X + 4, Y + 5 + i * 3, 8, 1, '#8a5a32'); return; }
    r(g, X + 3, Y, 2, T, '#8a5a32'); r(g, X + 11, Y, 2, T, '#8a5a32'); for (let i = 0; i < 4; i++) r(g, X + 3, Y + 2 + i * 4, 10, 1, '#a5753f');
  },
  // v299: the wall telephone: a wooden box with two brass bells, the mouthpiece, the handset on its hook and its curled
  // cord, the crank at the side and a little writing shelf.
  _: (g, x, y) => {
    const X = x * T, Y = y * T, K = '#1f1812', W1 = '#8a5a32', W2 = '#b0804a', W0 = '#3f2a18', BR = '#e9c46a', BD = '#a57a2a';
    r(g, X + 12, Y + 2, 1, 10, 'rgba(0,0,0,.16)');                                          // its shadow on the wall
    r(g, X + 4, Y + 1, 8, 11, W0); r(g, X + 5, Y + 2, 6, 9, W1); r(g, X + 5, Y + 2, 6, 1, W2);   // the box
    for (const bx of [5, 9]) { r(g, X + bx, Y + 3, 2, 2, BR); r(g, X + bx, Y + 4, 2, 1, BD); r(g, X + bx, Y + 3, 1, 1, '#fff3c4'); }
    r(g, X + 7, Y + 4, 2, 1, W0);                                                          // the striker between the bells
    r(g, X + 7, Y + 6, 2, 1, W0); r(g, X + 6, Y + 7, 4, 2, K); r(g, X + 6, Y + 7, 4, 1, '#4a3c30');   // the mouthpiece
    r(g, X + 3, Y + 3, 2, 1, '#c9ccd6');                                                   // the hook
    r(g, X + 2, Y + 4, 2, 5, K); r(g, X + 2, Y + 4, 1, 4, '#4a3c30'); r(g, X + 1, Y + 8, 3, 1, K);   // the handset
    for (const [cx, cy] of [[3, 9], [4, 10], [3, 11], [4, 12], [5, 11]]) r(g, X + cx, Y + cy, 1, 1, K);   // its cord
    r(g, X + 12, Y + 5, 1, 3, W0); r(g, X + 13, Y + 7, 1, 1, W0); r(g, X + 13, Y + 6, 1, 1, '#c9ccd6');   // the crank
    r(g, X + 4, Y + 11, 8, 2, '#6e4626'); r(g, X + 4, Y + 11, 8, 1, '#a5753f'); r(g, X + 9, Y + 10, 2, 1, '#f4ead2');   // shelf, a note
  },
  Z: (g, x, y, m) => { if (m[y - 1]?.[x] !== 'Z') drawBed(g, x * T, y * T, T, T * 2, '#5f8fb5', '#7a4a2a'); },   // v299: the whole bed from its head
  l: (g, x, y) => { const X = x * T, Y = y * T; r(g, X + 6, Y + 8, 4, 7, '#6e4626'); r(g, X + 2, Y + 3, 12, 6, '#8a5a32'); r(g, X + 3, Y + 3, 5, 5, '#f4ead2'); r(g, X + 8, Y + 3, 5, 5, '#e8dcc0'); r(g, X + 7, Y + 3, 1, 5, '#b5452f'); },
  n: (g, x, y) => { const X = x * T, Y = y * T; r(g, X, Y + 2, T, 14, '#a5753f'); r(g, X, Y + 2, T, 3, '#d9caa6'); r(g, X + 3, Y + 8, 10, 6, '#8a5a32'); r(g, X + 7, Y + 10, 2, 1, '#e9c46a'); },
  o: (g, x, y) => { const X = x * T, Y = y * T; r(g, X, Y + 2, T, 14, '#5f6870'); r(g, X + 2, Y + 3, 4, 2, '#2b211a'); r(g, X + 9, Y + 3, 4, 2, '#2b211a'); r(g, X + 3, Y + 8, 10, 6, '#3f4850'); r(g, X + 4, Y + 9, 8, 1, '#e8862a'); },
  x: (g, x, y) => { const X = x * T, Y = y * T; r(g, X + 1, Y + 4, 14, 10, '#c9955a'); r(g, X + 3, Y + 6, 10, 6, '#f4ead2'); [3, 6, 9, 12].forEach((o) => r(g, X + o, Y + 4, 1, 10, '#a5753f')); },
  v: (g, x, y) => { const X = x * T, Y = y * T; r(g, X + 2, Y + 3, 12, 12, '#8a5a32'); r(g, X + 1, Y + 6, 14, 6, '#8a5a32'); r(g, X + 1, Y + 5, 14, 1, '#5c371e'); r(g, X + 1, Y + 12, 14, 1, '#5c371e'); r(g, X + 7, Y + 8, 2, 2, '#3f3226'); },
};
