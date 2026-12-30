// Roadmap 141: the journal's world map, drawn in code at a small size and scaled up pixelated. Each place on the
// WORLD grid (data/storage.js) is a patch of its own ground with a little picture of what stands there; roads join
// the places an exit joins, the boat and the coach are dashed; places not yet found lie under fog with a "?". The
// names, markers and buttons are DOM laid over it (ui/journal.js), so they stay 16 px and clickable.
import { r } from './pixel.js';
import { rng } from '../core/random.js';
import { WORLD } from '../data/storage.js';

export const CW = 48, CH = 36, MARGIN = 4;   // one place's cell, in map pixels
const COLS = Math.max(...Object.values(WORLD).map(([x]) => x)) + 1, ROWS = Math.max(...Object.values(WORLD).map(([, y]) => y)) + 1;
export const MAP_W = COLS * CW + MARGIN * 2, MAP_H = ROWS * CH + MARGIN * 2;

const AT = {};   // "col,row" -> place
for (const [k, [x, y]] of Object.entries(WORLD)) AT[`${x},${y}`] = k;

const GRASS = { Spring: ['#6aa444', '#5e9a3e'], Summer: ['#5a9a38', '#4f8f34'], Autumn: ['#b09a46', '#9a8a3a'], Winter: ['#e8eef2', '#d8e2ea'] };
const LEAF = { Spring: ['#4f8a34', '#7ab854'], Summer: ['#3f7a2a', '#5a9a38'], Autumn: ['#c8642a', '#e08a3a'], Winter: ['#6a5a4a', '#7a6a58'] };
const CROP = { Spring: '#8cc65a', Summer: '#4f9a2e', Autumn: '#d0a040', Winter: '#c0ccd4' };
// Ground that is not grass, by place (the rest take the season's grass).
const GROUND = {
  desert: ['#e2c47a', '#d6b46a'], beach: ['#e8d49a', '#dcc68a'], digsite: ['#dcc080', '#d0b070'],
  mountain: ['#8a7f70', '#7a7062'], quarry: ['#9a948a', '#8a847a'], mournfield: ['#6f7a5e', '#64705a'],
  gloamwood: ['#3f5e3a', '#36522f'], tangle: ['#4a6a32', '#40602c'], briarwild: ['#2f4c34', '#28422e'],
};
const SEA = ['#3a6a9a', '#36648f'], SHALLOW = '#4a86b0', WAVE = '#6a9ac4', SAND = '#e8d49a', FOG = ['#cfcac2', '#bdb8b0'];
const ROAD = '#b08a58', ROAD_EDGE = '#8a6a40', WOOD = '#8a6a40', DARK = '#3a2a1e', STONE = '#9a9aa0', WATER = '#4a8ab0';

// Is this cell land? The top two rows are the mainland, the third its south coast from the beach east, and the
// bottom row an island (with a strait above it).
function land(col, row, ly, lx) {
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
  if (row < 2) return true;
  if (row === 2) return col >= 2;
  return (col === 2 || col === 3) && ly > 6 && ly < CH - 3 && !(col === 2 && lx < 5) && !(col === 3 && lx > CW - 7);
}
// The wobble that makes borders and coasts look drawn, not ruled.
const jx = (x, y) => x - MARGIN + 2.5 * Math.sin(y * 0.31) + 1.5 * Math.sin(y * 0.13 + 1);
const jy = (x, y) => y - MARGIN + 2.5 * Math.sin(x * 0.27) + 1.5 * Math.sin(x * 0.11 + 2);
function cellAt(x, y) {
  const wx = jx(x, y), wy = jy(x, y), col = Math.floor(wx / CW), row = Math.floor(wy / CH);
  return { col, row, key: AT[`${col},${row}`], land: land(col, row, wy - row * CH, wx - col * CW) };
}

// ---- small pictures, drawn from their top-left corner ----
function tree(g, x, y, L) { r(g, x + 2, y + 5, 1, 2, '#5a3a22'); r(g, x + 1, y, 3, 1, L[0]); r(g, x, y + 1, 5, 4, L[0]); r(g, x + 1, y + 1, 2, 1, L[1]); }
function pine(g, x, y, c, snow) { r(g, x + 2, y, 1, 1, c); r(g, x + 1, y + 1, 3, 2, c); r(g, x, y + 3, 5, 2, c); r(g, x + 2, y + 5, 1, 2, '#4a3222'); if (snow) r(g, x + 1, y + 1, 3, 1, '#f6f9fb'); }
function house(g, x, y, roof, wall = '#e0cfa8', w = 8) {
  r(g, x + 1, y, w - 2, 1, roof); r(g, x, y + 1, w, 2, roof); r(g, x + 1, y + 3, w - 2, 4, wall);
  r(g, x + Math.floor(w / 2) - 1, y + 5, 2, 2, '#5a3a22'); r(g, x + w - 3, y + 4, 1, 1, '#ffe08a');
}
function pool(g, x, y, w, h, c = WATER) { r(g, x + 1, y, w - 2, h, c); r(g, x, y + 1, w, h - 2, c); r(g, x + 1, y + 1, Math.max(1, w - 4), 1, '#7ab0d0'); }
function palm(g, x, y) { r(g, x + 2, y + 2, 1, 5, WOOD); r(g, x, y, 5, 1, '#3f8a2a'); r(g, x + 1, y - 1, 3, 1, '#3f8a2a'); r(g, x - 1, y + 1, 2, 1, '#3f8a2a'); r(g, x + 4, y + 1, 2, 1, '#3f8a2a'); }
function peak(g, cx, base, h, c, snow) { for (let i = 0; i < h; i++) { r(g, cx - i, base - h + i, i * 2 + 1, 1, i < 3 ? snow : c); r(g, cx - i, base - h + i, 1, 1, '#6a6052'); } }
function grave(g, x, y) { r(g, x, y + 1, 3, 3, STONE); r(g, x, y, 3, 1, '#b8b8c0'); r(g, x + 1, y + 1, 1, 1, '#6a6a70'); }
function cross(g, x, y) { r(g, x + 1, y, 1, 5, STONE); r(g, x, y + 1, 3, 1, STONE); }

const DRAW = {
  farm(g, x, y, s) {
    house(g, x + 5, y + 4, '#b0402e', '#e0cfa8', 10); r(g, x + 16, y + 10, 3, 2, '#8a5a30');
    for (let i = 0; i < 4; i++) { r(g, x + 21, y + 4 + i * 4, 21, 2, '#7a5a38'); for (let j = 0; j < 7; j++) r(g, x + 22 + j * 3, y + 4 + i * 4, 1, 1, CROP[s]); }
  },
  village(g, x, y, s, L) {
    house(g, x + 4, y + 4, '#a04a3a'); house(g, x + 20, y + 9, '#4a6a9a'); house(g, x + 34, y + 3, '#8a6a3a');
    r(g, x + 24, y + 3, 3, 3, STONE); r(g, x + 25, y + 4, 1, 1, '#5a5a60'); tree(g, x + 14, y + 2, L);
  },
  town(g, x, y) {
    house(g, x + 3, y + 3, '#7a3a5a', '#d8c8a8', 10); house(g, x + 15, y + 2, '#5a4a8a', '#d8c8a8', 14); house(g, x + 31, y + 3, '#a05a2a', '#d8c8a8', 10);
    house(g, x + 8, y + 12, '#3a6a5a', '#e0d4b8'); house(g, x + 30, y + 12, '#9a3a2a', '#e0d4b8');
    r(g, x + 17, y + 13, 12, 7, '#c8b89a'); r(g, x + 22, y + 15, 2, 2, WATER);
  },
  desert(g, x, y, s, L) {
    for (let k = 0; k < 3; k++) { const dx = x + 3 + k * 13, dy = y + 6 + (k % 2) * 7; r(g, dx + 2, dy - 1, 6, 1, '#f0d890'); r(g, dx, dy, 10, 1, '#f0d890'); r(g, dx, dy + 1, 10, 1, '#c8a45a'); }
    r(g, x + 10, y + 13, 1, 6, '#3f7a2a'); r(g, x + 8, y + 14, 1, 3, '#3f7a2a'); r(g, x + 8, y + 16, 2, 1, '#3f7a2a'); r(g, x + 12, y + 15, 1, 2, '#3f7a2a');
    pool(g, x + 27, y + 18, 9, 3); palm(g, x + 36, y + 13);
  },
  mournfield(g, x, y) {
    for (const [a, b] of [[6, 6], [13, 9], [20, 5], [8, 15], [17, 16], [26, 12]]) grave(g, x + a, y + b);
    cross(g, x + 31, y + 4); cross(g, x + 25, y + 18);
    r(g, x + 38, y + 4, 1, 12, '#4a3a30'); r(g, x + 35, y + 6, 3, 1, '#4a3a30'); r(g, x + 39, y + 8, 3, 1, '#4a3a30'); r(g, x + 36, y + 5, 1, 1, '#4a3a30');
    r(g, x + 2, y + 18, 8, 5, '#7a7a80'); r(g, x + 3, y + 17, 6, 1, '#8a8a90'); r(g, x + 5, y + 20, 2, 3, '#2a2a30');
  },
  mountain(g, x, y, s) { peak(g, x + 14, y + 22, 13, '#7a7062', '#f6f9fb'); peak(g, x + 28, y + 22, 16, '#6e6456', '#f6f9fb'); pool(g, x + 34, y + 16, 11, 4); },
  quarry(g, x, y) {
    for (let i = 0; i < 12; i++) { const w = 28 - Math.abs(i - 6) * 3; r(g, x + 24 - Math.floor(w / 2), y + 5 + i, w, 1, i < 6 ? '#6a645a' : '#5e584e'); }
    for (const [a, b] of [[14, 8], [24, 11], [30, 7], [19, 13]]) { r(g, x + a, y + b, 3, 2, '#b0aaa0'); r(g, x + a + 1, y + b, 1, 1, '#c87a3a'); }
  },
  tangle(g, x, y) {
    const R = rng(77);
    for (let i = 0; i < 16; i++) { const a = x + 2 + Math.floor(R() * 40), b = y + 2 + Math.floor(R() * 20); r(g, a, b, 5, 3, '#2f4f22'); r(g, a + 1, b - 1, 3, 1, '#2f4f22'); r(g, a + 1, b, 1, 1, '#a04a5a'); }
  },
  briarwild(g, x, y, s) {   // 203: dark pines round a ring of briar, black water to the south
    const R = rng(203);
    for (let i = 0; i < 12; i++) { const a = x + 1 + Math.floor(R() * 40), b = y + 1 + Math.floor(R() * 20); if (Math.abs(a - x - 21) > 8 || Math.abs(b - y - 9) > 8) pine(g, a, b, '#1e3626', s === 'Winter'); }
    for (const [a, b, w, h] of [[17, 7, 12, 2], [17, 15, 12, 2], [16, 8, 2, 8], [28, 8, 2, 8]]) r(g, x + a, y + b, w, h, '#4a3428');
    for (const [a, b] of [[18, 7], [25, 7], [16, 11], [29, 13], [22, 16]]) r(g, x + a, y + b, 1, 1, '#c03a48');
    pool(g, x + 18, y + 20, 14, 4, '#24424a');
  },
  gloamwood(g, x, y, s) {
    const R = rng(31);
    for (let i = 0; i < 9; i++) pine(g, x + 2 + Math.floor(R() * 38), y + 1 + Math.floor(R() * 15), '#26402a', s === 'Winter');
    pool(g, x + 30, y + 18, 9, 3, '#2a4a5a');
  },
  wilds(g, x, y, s, L) {
    tree(g, x + 3, y + 4, L); tree(g, x + 10, y + 10, L); tree(g, x + 4, y + 15, L); tree(g, x + 18, y + 3, L);
    r(g, x + 27, y + 4, 16, 11, '#7a7062'); r(g, x + 29, y + 3, 12, 1, '#8a7f70'); r(g, x + 32, y + 8, 5, 7, '#1a1410'); r(g, x + 33, y + 7, 3, 1, '#1a1410');
    pool(g, x + 20, y + 16, 9, 4);
  },
  railway(g, x, y) {
    for (let a = 0; a < CW; a += 3) r(g, x + a, y + 12, 1, 7, '#6a4a2a');
    r(g, x, y + 13, CW, 1, '#8a8a92'); r(g, x, y + 17, CW, 1, '#8a8a92');
    r(g, x + 6, y + 4, 10, 6, '#7a3a2a'); r(g, x + 7, y + 3, 8, 1, '#5a2a1e'); r(g, x + 9, y + 6, 2, 2, '#ffe08a');
    pool(g, x + 30, y + 4, 10, 4, '#7ac0d0'); for (const [a, b] of [[32, 1], [36, 0], [34, 2]]) r(g, x + a, y + b, 1, 1, '#f6f9fb');
  },
  beach(g, x, y) {
    r(g, x - 12, y + 12, 18, 2, WOOD); for (let a = -12; a < 6; a += 4) r(g, x + a, y + 14, 1, 2, '#5a3a22');
    r(g, x - 10, y + 16, 7, 2, '#6a3a22'); r(g, x - 9, y + 15, 5, 1, '#8a4a2a'); r(g, x - 7, y + 12, 1, 3, '#e0d8c8');
    house(g, x + 22, y + 4, '#4a7a9a'); for (const [a, b] of [[14, 14], [30, 17], [38, 9]]) r(g, x + a, y + b, 1, 1, '#f0b0a0');
  },
  grove(g, x, y, s, L) { pool(g, x + 15, y + 8, 16, 8); for (const [a, b] of [[3, 3], [33, 2], [5, 14], [36, 13], [22, 1]]) tree(g, x + a, y + b, L); r(g, x + 10, y + 18, 3, 2, '#7a5a38'); },
  forest(g, x, y, s, L) {
    for (let b = 0; b < CH; b++) r(g, x + 20 + Math.round(Math.sin(b / 5) * 3), y + b, 4, 1, WATER);
    for (const [a, b] of [[3, 2], [10, 7], [4, 13], [30, 3], [37, 9], [31, 15], [12, 17]]) tree(g, x + a, y + b, L);
  },
  island(g, x, y) { palm(g, x + 10, y + 12); palm(g, x + 30, y + 11); house(g, x + 17, y + 13, '#c8a050', '#b08a58'); },
  digsite(g, x, y) {
    for (const [a, b] of [[8, 12], [20, 16], [30, 11]]) { r(g, a + x, b + y, 1, 1, '#6a4a2a'); r(g, a + x + 2, b + y, 1, 1, '#6a4a2a'); r(g, a + x + 1, b + y + 1, 1, 1, '#6a4a2a'); r(g, a + x, b + y + 2, 1, 1, '#6a4a2a'); r(g, a + x + 2, b + y + 2, 1, 1, '#6a4a2a'); }
    r(g, x + 14, y + 20, 5, 1, '#f0ead8'); r(g, x + 13, y + 19, 1, 3, '#f0ead8'); r(g, x + 19, y + 19, 1, 3, '#f0ead8');
    r(g, x + 34, y + 15, 8, 1, '#d8c8a8'); r(g, x + 35, y + 14, 6, 1, '#d8c8a8'); r(g, x + 36, y + 13, 4, 1, '#d8c8a8'); r(g, x + 37, y + 12, 2, 1, '#d8c8a8'); r(g, x + 34, y + 16, 8, 3, '#c8b898');
  },
};
// Open country between places: a few trees.
function wild(g, x, y, L, seed) { const R = rng(seed); for (let i = 0; i < 4; i++) tree(g, x + 4 + Math.floor(R() * 36), y + 4 + Math.floor(R() * 20), L); }
function question(g, cx, cy) {
  const c = '#8a7650'; r(g, cx - 2, cy - 5, 5, 1, c); r(g, cx + 2, cy - 4, 1, 3, c); r(g, cx - 3, cy - 4, 1, 1, c);
  r(g, cx, cy - 1, 2, 1, c); r(g, cx, cy, 1, 2, c); r(g, cx, cy + 3, 1, 1, c);
}
const centre = (k) => { const [c, w] = WORLD[k]; return [MARGIN + c * CW + CW / 2, MARGIN + w * CH + CH / 2 + 4]; };

// g: a 2d context MAP_W x MAP_H. found: a Set of place keys; links: [[a, b, kind]] (systems/journal.js worldLinks).
export function drawWorldMap(g, { season = 'Spring', found = new Set(), links = [] } = {}) {
  const Gr = GRASS[season] || GRASS.Spring, L = LEAF[season] || LEAF.Spring;
  // Ground and sea, two pixels at a time.
  const isLand = [];
  for (let y = 0; y < MAP_H; y += 2) for (let x = 0; x < MAP_W; x += 2) isLand.push(cellAt(x + 1, y + 1).land);
  const GW = MAP_W / 2, at = (x, y) => (x < 0 || y < 0 || x >= GW || y >= MAP_H / 2 ? false : isLand[y * GW + x]);
  for (let by = 0; by < MAP_H / 2; by++) for (let bx = 0; bx < GW; bx++) {
    const x = bx * 2, y = by * 2, c = cellAt(x + 1, y + 1), odd = (bx + by) & 1;
    let col;
    if (!c.land) col = at(bx - 1, by) || at(bx + 1, by) || at(bx, by - 1) || at(bx, by + 1) ? SHALLOW : (bx % 9 === by % 5 * 2 && by % 3 === 0 ? WAVE : SEA[odd]);
    else if (!at(bx - 1, by) || !at(bx + 1, by) || !at(bx, by - 1) || !at(bx, by + 1)) col = season === 'Winter' ? '#f0ece0' : SAND;
    else col = (GROUND[c.key] || Gr)[odd];
    r(g, x, y, 2, 2, col);
  }
  // Roads first, so the pictures sit on them.
  for (const [a, b, kind] of links) {
    if (!found.has(a) || !found.has(b)) continue;
    const [ax, ay] = centre(a), [bx, by] = centre(b);
    if (kind === 'boat') { for (let y = Math.min(ay, by) + 6; y < Math.max(ay, by) - 4; y += 4) r(g, ax - 14, y, 1, 2, '#f6f9fb'); continue; }
    if (kind === 'coach') { const yy = MARGIN + 3; for (let x = Math.min(ax, bx); x < Math.max(ax, bx); x += 3) r(g, x, yy, 2, 1, ROAD_EDGE); r(g, ax, yy, 1, ay - yy - 8, ROAD_EDGE); r(g, bx, yy, 1, by - yy - 8, ROAD_EDGE); continue; }
    const road = season === 'Winter' ? '#a89a88' : ROAD;
    r(g, Math.min(ax, bx), ay, Math.abs(bx - ax) + 2, 2, road); r(g, Math.min(ax, bx), ay + 2, Math.abs(bx - ax) + 2, 1, ROAD_EDGE);
    r(g, bx, Math.min(ay, by), 2, Math.abs(by - ay) + 2, road);
  }
  // The places, and open country where no place is.
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
    const k = AT[`${col},${row}`], x = MARGIN + col * CW, y = MARGIN + row * CH;
    if (k && found.has(k)) DRAW[k]?.(g, x, y, season, L);
    else if (!k && land(col, row, CH / 2, CW / 2)) wild(g, x, y, L, col * 7 + row * 13 + 1);
  }
  // Fog over places not yet found.
  for (let y = 0; y < MAP_H; y += 2) for (let x = 0; x < MAP_W; x += 2) {
    const c = cellAt(x + 1, y + 1);
    if (!c.key || found.has(c.key)) continue;
    const lx = jx(x + 1, y + 1) - c.col * CW, ly = jy(x + 1, y + 1) - c.row * CH, edge = Math.min(lx, CW - lx, ly, CH - ly), odd = ((x + y) / 2) & 1;
    if (edge >= 4) r(g, x, y, 2, 2, FOG[(x / 2 + Math.floor(y / 6)) % 5 === 0 ? 1 : 0]);   // cloud, faintly streaked
    else if (odd) r(g, x, y, 2, 2, FOG[1]);   // its ragged edge lets the ground show through
  }
  for (const k of Object.keys(WORLD)) if (!found.has(k)) { const [cx, cy] = centre(k); question(g, cx, cy - 6); }
  // The frame.
  r(g, 0, 0, MAP_W, 1, DARK); r(g, 0, MAP_H - 1, MAP_W, 1, DARK); r(g, 0, 0, 1, MAP_H, DARK); r(g, MAP_W - 1, 0, 1, MAP_H, DARK);
}
