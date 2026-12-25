// Things drawn every frame: soil, crops, forage, people, effects.
import { T } from '../core/constants.js';
import { CROPS } from '../data/crops.js';
import { TURNS, TURN_STEPS } from '../data/furniture.js';
import { FLUTTER } from '../data/animation.js';
import { A, TOP } from './anchors.js';   // 181a
import { r, blink } from './pixel.js';
import { ready, tinted, frame, sheet, recoloured } from './sheets.js';
import { ramp } from './ramp.js';   // 186c
import { MONSTER_FULL, MONSTER_ART } from '../data/monsterSheet.js';   // 186c
import { personParts, lookOf, LONG_HAIR } from '../data/people.js';
import { PERSON, ANIMALS, PETS, HORSE, MONSTERS, CROPS_SHEET, FORAGE_SHEET, TREES_SHEET, DEBRIS_SHEET, GIANTS_SHEET, PLACED_SHEET, FURN_SHEET, SOIL_SHEET, ALDERS_SHEET, FENCES_SHEET, FIXTURES_SHEET, CHILDREN_SHEET, GLOW_SHEET, BUNTING_SHEET, PENS_SHEET } from '../data/sprites.js';
import { headOf } from './guardianArt.js';

const FERT_DOT = { booster: '#c9b68e', booster2: '#e9b44c', booster3: '#b98ae0', tonic: '#86b86a', tonic2: '#5fd36a', mulch: '#a0805a', mulch2: '#7a5a3a' };
export function drawSoil(c, X, Y, wet, fert) {
  r(c, X + 1, Y + 1, 14, 14, wet ? '#5a3b24' : '#8b5e3c');
  [4, 8, 12].forEach((o) => r(c, X + 2, Y + o, 12, 1, wet ? '#452c1a' : '#734c30'));
  drawFert(c, X, Y, fert);
}
export function drawFert(c, X, Y, fert) {
  if (fert) [[3, 2], [10, 6], [5, 10], [12, 13]].forEach(([a, b]) => r(c, X + a, Y + b, 1, 1, FERT_DOT[fert] || '#ffffff'));
}

// v86: a whole bed of tilled soil ("x,y" -> { w }) from the soil sheet, on the corners between tiles like the
// terrain (render/tiles.js drawTerrain). False until the sheet has loaded: callers draw each tile with drawSoil.
export function drawSoilBed(c, soil) {
  const S = SOIL_SHEET, s = S.size;
  if (!ready(S.sheet)) return false;
  const img = sheet(S.sheet).img, corners = new Map();
  for (const k of Object.keys(soil)) {
    const [x, y] = k.split(',').map(Number);
    for (const [cx, cy] of [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]) corners.set(`${cx},${cy}`, [cx, cy]);
  }
  [(x, y) => !!soil[`${x},${y}`], (x, y) => !!soil[`${x},${y}`]?.w].forEach((has, b) => {
    for (const [x, y] of corners.values()) {
      const i = has(x - 1, y - 1) + has(x, y - 1) * 2 + has(x - 1, y) * 4 + has(x, y) * 8;
      if (!i) continue;
      const v = i === 15 ? (x * 7 + y * 13) % 5 : -1, t = v < 0 ? i : v === 4 ? 15 : 16 + v;
      c.drawImage(img, b * 4 * s + (t % 4) * s, Math.floor(t / 4) * s, s, s, x * s - s / 2, y * s - s / 2, s, s);
    }
  });
  return true;
}

// Ripe art per crop shape (see data/crops.js).
const RIPE_ART = {
  // v335 (roadmap 117a): three heads on stems, the petals the crop's colour and the hearts its top colour.
  flower: (c, X, Y, cx, d) => {
    r(c, cx, Y + 6, 1, 9, '#4f9440'); r(c, cx - 4, Y + 5, 1, 6, '#4f9440'); r(c, cx + 4, Y + 5, 1, 6, '#4f9440');
    for (const [dx, dy] of [[-4, 2], [4, 2], [0, 4]]) { r(c, cx + dx - 1, Y + dy - 1, 3, 3, d.color); r(c, cx + dx, Y + dy, 1, 1, d.top || '#f4ead2'); }
    r(c, cx - 3, Y + 10, 3, 2, '#5da34a'); r(c, cx + 1, Y + 9, 3, 2, '#5da34a');
  },
  round: (c, X, Y, cx, d) => {
    r(c, cx - 5, Y + 7, 10, 7, d.color); r(c, cx - 6, Y + 8, 12, 5, d.color);
    r(c, cx - 2, Y + 7, 1, 7, d.line); r(c, cx + 2, Y + 7, 1, 7, d.line);
    r(c, cx - 4, Y + 8, 2, 2, 'rgba(255,255,255,.3)'); r(c, cx, Y + 5, 2, 2, '#5d7a2e'); r(c, cx + 2, Y + 4, 3, 2, '#6fb552');
  },
  root: (c, X, Y, cx, d) => {
    r(c, cx - 4, Y + 2, 3, 6, '#6fb552'); r(c, cx + 1, Y + 1, 3, 7, '#6fb552'); r(c, cx - 1, Y + 3, 2, 5, '#4f9440');
    r(c, cx - 3, Y + 8, 6, 5, d.color); r(c, cx - 2, Y + 13, 4, 1, d.color); r(c, cx, Y + 14, 1, 1, d.color);
    if (d.top) r(c, cx - 3, Y + 8, 6, 2, d.top);
  },
  leafy: (c, X, Y, cx, d) => {
    r(c, cx - 5, Y + 7, 10, 7, d.color); r(c, cx - 6, Y + 9, 12, 4, d.color);
    r(c, cx - 3, Y + 6, 6, 2, 'rgba(255,255,255,.28)');
    r(c, cx - 1, Y + 7, 1, 6, d.line); r(c, cx - 4, Y + 9, 2, 1, d.line); r(c, cx + 2, Y + 10, 2, 1, d.line);
  },
  pod: (c, X, Y, cx, d) => {
    r(c, cx, Y + 4, 1, 10, '#4f9440');
    r(c, cx - 5, Y + 3, 4, 3, '#6fb552'); r(c, cx + 1, Y + 2, 5, 3, '#6fb552');
    r(c, cx - 4, Y + 8, 4, 2, '#5da34a'); r(c, cx + 1, Y + 7, 4, 2, '#5da34a');
    r(c, cx - 5, Y + 6, 3, 5, d.color); r(c, cx + 3, Y + 5, 3, 5, d.color); r(c, cx - 1, Y + 10, 3, 4, d.color);
    r(c, cx - 5, Y + 6, 1, 2, 'rgba(255,255,255,.4)'); r(c, cx + 3, Y + 5, 1, 2, 'rgba(255,255,255,.4)');
  },
};

// v81: from the crop sheet tinted to the crop's colours once it has loaded, else drawn in code below.
function sheetCrop(c, X, Y, d, stage) {
  const C = CROPS_SHEET, layers = [['plant', null], ['fruit', d.color]];
  if (d.top) layers.push(['top', d.top]);
  layers.push(['line', d.line || d.color], ['shine', null]);
  frame(c, tinted(C.sheet, C.layers, layers, C.size), C.cols[stage] ?? C.cols.root, C.size, X, Y);
}

// v120: the ready glint on ripe crops and forage, a small cross so it reads by shape, not only as a dot.
function sparkle(c, x, y) { r(c, x - 1, y, 3, 1, '#fffbe8'); r(c, x, y - 1, 1, 3, '#fffbe8'); }

export function drawCrop(c, X, Y, crop) {
  const d = CROPS[crop.type], p = crop.age / (crop.need || d.days), cx = X + 8;
  if (ready(CROPS_SHEET.sheet)) {
    const ripe = !crop.dead && crop.age > 0 && p >= 1;
    sheetCrop(c, X, Y, d, crop.dead ? 'dead' : crop.age === 0 ? 'seed' : p < 0.5 ? 'sprout' : p < 1 ? 'young' : d.shape);
    if (ripe && blink(450)) sparkle(c, X + 13, Y + 2);
    return;
  }
  if (crop.dead) { r(c, cx, Y + 6, 1, 7, '#7a5a3a'); r(c, cx - 3, Y + 8, 3, 1, '#7a5a3a'); r(c, cx + 1, Y + 5, 3, 1, '#7a5a3a'); r(c, cx - 4, Y + 7, 1, 1, '#7a5a3a'); return; }
  if (crop.age === 0) { r(c, cx - 3, Y + 9, 1, 1, '#e3cf8a'); r(c, cx + 1, Y + 6, 1, 1, '#e3cf8a'); r(c, cx + 3, Y + 10, 1, 1, '#e3cf8a'); return; }
  if (p < 0.5) { r(c, cx, Y + 8, 1, 4, '#5da34a'); r(c, cx - 2, Y + 7, 2, 2, '#7fc35f'); r(c, cx + 1, Y + 6, 2, 2, '#7fc35f'); return; }
  if (p < 1) { r(c, cx, Y + 5, 1, 7, '#4f9440'); r(c, cx - 4, Y + 5, 4, 3, '#6fb552'); r(c, cx + 1, Y + 3, 4, 3, '#6fb552'); r(c, cx - 2, Y + 9, 2, 2, '#5da34a'); return; }
  (RIPE_ART[d.shape] || RIPE_ART.root)(c, X, Y, cx, d);
  if (blink(450)) sparkle(c, X + 13, Y + 2);
}

const FORAGE_ART = {
  leek: (c, X, Y, cx) => { r(c, cx, Y + 4, 1, 7, '#5da34a'); r(c, cx - 2, Y + 3, 1, 6, '#7fc35f'); r(c, cx + 2, Y + 4, 1, 6, '#7fc35f'); r(c, cx - 1, Y + 11, 3, 3, '#f4ead2'); },
  sorrel: (c, X, Y, cx) => {
    r(c, cx, Y + 8, 1, 6, '#5da34a');
    r(c, cx - 3, Y + 5, 3, 3, '#8fd06a'); r(c, cx + 1, Y + 5, 3, 3, '#8fd06a'); r(c, cx - 1, Y + 3, 3, 3, '#8fd06a');
    r(c, cx - 1, Y + 6, 3, 1, '#6fae45'); r(c, cx + 3, Y + 11, 2, 2, '#f4ead2'); r(c, cx + 3, Y + 11, 1, 1, '#e9b44c');
  },
  berry: (c, X, Y) => { r(c, X + 3, Y + 6, 10, 8, '#3f7a3a'); r(c, X + 4, Y + 5, 8, 1, '#3f7a3a'); r(c, X + 5, Y + 7, 2, 2, '#e9b44c'); r(c, X + 9, Y + 9, 2, 2, '#e9b44c'); r(c, X + 6, Y + 11, 2, 2, '#e9b44c'); r(c, X + 10, Y + 6, 1, 1, '#fff3c4'); },
  thyme: (c, X, Y) => {
    r(c, X + 4, Y + 8, 8, 6, '#9bb59a'); r(c, X + 5, Y + 7, 6, 1, '#9bb59a'); r(c, X + 3, Y + 11, 10, 3, '#748f73');
    [[5, 7], [9, 8], [7, 10], [10, 11], [5, 12], [8, 6]].forEach(([a, b]) => r(c, X + a, Y + b, 2, 1, '#c7a6ec'));
  },
  mushroom: (c, X, Y, cx) => { r(c, cx - 1, Y + 9, 3, 5, '#efe6d2'); r(c, cx - 4, Y + 6, 8, 3, '#a0522d'); r(c, cx - 3, Y + 5, 6, 1, '#a0522d'); r(c, cx - 2, Y + 6, 1, 1, '#f4ead2'); r(c, cx + 2, Y + 7, 1, 1, '#f4ead2'); },
  rosehip: (c, X, Y) => {
    r(c, X + 3, Y + 9, 10, 1, '#6b4a2b'); r(c, X + 7, Y + 5, 1, 8, '#6b4a2b');
    [[4, 10], [9, 6], [11, 10]].forEach(([a, b]) => { r(c, X + a, Y + b, 2, 3, '#c8352f'); r(c, X + a, Y + b, 1, 1, '#f08a6a'); });
    r(c, X + 5, Y + 7, 2, 1, '#5da34a');
  },
  frostroot: (c, X, Y, cx) => { r(c, cx - 2, Y + 8, 5, 5, '#cfe3ee'); r(c, cx - 1, Y + 13, 3, 1, '#cfe3ee'); r(c, cx, Y + 14, 1, 1, '#cfe3ee'); r(c, cx - 1, Y + 5, 1, 3, '#4c7360'); r(c, cx + 1, Y + 4, 1, 4, '#4c7360'); r(c, cx - 2, Y + 9, 1, 2, '#ffffff'); },
  mistlily: (c, X, Y, cx) => {
    r(c, cx, Y + 7, 1, 7, '#5da34a'); r(c, cx - 3, Y + 11, 3, 2, '#6fae45'); r(c, cx + 1, Y + 10, 3, 2, '#6fae45');
    r(c, cx - 3, Y + 3, 7, 4, '#e8f2f0'); r(c, cx - 2, Y + 2, 5, 1, '#e8f2f0'); r(c, cx - 1, Y + 4, 3, 2, '#bfe0d8'); r(c, cx, Y + 5, 1, 1, '#e9c46a');
  },
  // v43: beach and forest forage
  clam: (c, X, Y) => { r(c, X + 4, Y + 9, 8, 4, '#e8dcc8'); r(c, X + 5, Y + 8, 6, 1, '#e8dcc8'); r(c, X + 5, Y + 10, 6, 1, '#b8a888'); r(c, X + 7, Y + 9, 1, 4, '#b8a888'); },
  cockle: (c, X, Y) => { r(c, X + 5, Y + 8, 6, 5, '#e9b48a'); r(c, X + 6, Y + 7, 4, 1, '#e9b48a'); [6, 8, 10].forEach((a) => r(c, X + a, Y + 8, 1, 5, '#c98a5a')); },
  coral: (c, X, Y) => { r(c, X + 7, Y + 7, 2, 7, '#e2707a'); r(c, X + 4, Y + 6, 2, 5, '#e2707a'); r(c, X + 10, Y + 5, 2, 6, '#e2707a'); r(c, X + 5, Y + 10, 6, 2, '#e2707a'); r(c, X + 4, Y + 6, 1, 1, '#f4b8be'); },
  urchin: (c, X, Y) => { r(c, X + 5, Y + 8, 6, 5, '#6b3a7a'); [[4, 7], [11, 7], [7, 6], [4, 12], [11, 12], [8, 13]].forEach(([a, b]) => r(c, X + a, Y + b, 1, 1, '#8a5aa8')); },
  spiralshell: (c, X, Y) => { r(c, X + 4, Y + 8, 8, 5, '#e8d0b0'); r(c, X + 6, Y + 9, 3, 3, '#c98a5a'); r(c, X + 7, Y + 10, 1, 1, '#e8d0b0'); r(c, X + 11, Y + 11, 2, 2, '#e8d0b0'); },
  oyster: (c, X, Y) => { r(c, X + 3, Y + 8, 10, 5, '#7b7a78'); r(c, X + 5, Y + 7, 6, 1, '#a9a7a0'); r(c, X + 5, Y + 9, 6, 3, '#efeae2'); r(c, X + 8, Y + 10, 2, 1, '#cfc6cf'); },   // 211
  mussel: (c, X, Y) => { r(c, X + 3, Y + 9, 8, 4, '#4a5a8c'); r(c, X + 7, Y + 7, 6, 4, '#4a5a8c'); r(c, X + 6, Y + 9, 4, 1, '#8fa4d6'); r(c, X + 3, Y + 12, 7, 1, '#2c3560'); },
  moonshell: (c, X, Y) => { r(c, X + 3, Y + 7, 10, 5, '#f4b8d8'); r(c, X + 6, Y + 5, 5, 8, '#f8e8a0'); r(c, X + 8, Y + 6, 4, 6, '#a8d8f4'); r(c, X + 11, Y + 8, 2, 4, '#c0a8f0'); r(c, X + 5, Y + 7, 1, 1, '#ffffff'); },
  morel: (c, X, Y, cx) => { r(c, cx - 1, Y + 10, 3, 4, '#efe6d2'); r(c, cx - 3, Y + 4, 6, 7, '#8a6a44'); [[-2, 5], [1, 6], [-1, 8], [1, 9]].forEach(([a, b]) => r(c, cx + a, Y + b, 1, 1, '#5c4026')); },
  fiddlehead: (c, X, Y, cx) => { r(c, cx, Y + 6, 1, 8, '#5d8a4a'); r(c, cx - 3, Y + 4, 4, 3, '#7fc35f'); r(c, cx - 2, Y + 5, 2, 1, '#5d8a4a'); r(c, cx + 2, Y + 8, 2, 3, '#7fc35f'); },
  chanterelle: (c, X, Y, cx) => { r(c, cx - 1, Y + 9, 3, 5, '#e9b44c'); r(c, cx - 4, Y + 6, 8, 3, '#e9a42a'); r(c, cx - 3, Y + 5, 6, 1, '#f0c060'); },
  hazelnut: (c, X, Y) => { r(c, X + 5, Y + 8, 5, 5, '#8a5a32'); r(c, X + 5, Y + 7, 5, 2, '#c9a24a'); r(c, X + 9, Y + 10, 3, 3, '#8a5a32'); r(c, X + 6, Y + 9, 1, 1, '#b08a5a'); },
  holly: (c, X, Y) => { r(c, X + 3, Y + 8, 5, 3, '#2f6a3a'); r(c, X + 8, Y + 7, 5, 3, '#2f6a3a'); r(c, X + 7, Y + 10, 2, 2, '#c8352f'); r(c, X + 9, Y + 11, 2, 2, '#c8352f'); },
  narcissus: (c, X, Y, cx) => { r(c, cx, Y + 7, 1, 7, '#5da34a'); r(c, cx - 2, Y + 4, 5, 4, '#f4ead2'); r(c, cx - 1, Y + 5, 3, 2, '#e9b44c'); },
  vetch: (c, X, Y, cx) => { r(c, cx, Y + 6, 1, 8, '#5da34a'); r(c, cx - 3, Y + 5, 3, 3, '#d27ab0'); r(c, cx + 1, Y + 7, 3, 3, '#b56ad0'); r(c, cx - 2, Y + 10, 2, 2, '#7fc35f'); },
  frostberry: (c, X, Y) => { r(c, X + 4, Y + 8, 8, 6, '#3f6a5a'); [[5, 8], [8, 10], [10, 8]].forEach(([a, b]) => { r(c, X + a, Y + b, 2, 2, '#bfe0f2'); r(c, X + a, Y + b, 1, 1, '#ffffff'); }); },
  // v44: mountain forage
  dandelion: (c, X, Y, cx) => { r(c, cx, Y + 7, 1, 7, '#5da34a'); r(c, cx - 2, Y + 4, 5, 4, '#e9c46a'); r(c, cx - 1, Y + 3, 3, 1, '#f0d88a'); r(c, cx - 3, Y + 11, 3, 1, '#7fc35f'); },
  fireberry: (c, X, Y) => { r(c, X + 4, Y + 7, 8, 7, '#3f7a3a'); [[5, 8], [9, 9], [6, 11], [10, 12]].forEach(([a, b]) => r(c, X + a, Y + b, 2, 2, '#c8352f')); },
  wildplum: (c, X, Y) => { r(c, X + 7, Y + 4, 1, 4, '#6b4a2b'); r(c, X + 5, Y + 7, 6, 6, '#6a3a8a'); r(c, X + 6, Y + 8, 1, 2, '#9a6ac0'); r(c, X + 8, Y + 5, 3, 2, '#5da34a'); },
  snowyam: (c, X, Y) => { r(c, X + 4, Y + 9, 8, 4, '#8a5a32'); r(c, X + 5, Y + 8, 6, 1, '#a5753f'); r(c, X + 3, Y + 12, 10, 2, '#f2f6f8'); },
  cragleek: (c, X, Y, cx) => { r(c, cx, Y + 4, 1, 7, '#4f8f3a'); r(c, cx - 2, Y + 3, 1, 6, '#6fae45'); r(c, cx + 2, Y + 4, 1, 6, '#6fae45'); r(c, cx - 1, Y + 11, 3, 3, '#e8e0d0'); },
  hillgrape: (c, X, Y) => { r(c, X + 7, Y + 3, 1, 3, '#6b4a2b'); [[5, 6], [8, 6], [6, 8], [9, 8], [7, 10], [6, 12]].forEach(([a, b]) => r(c, X + a, Y + b, 2, 2, '#6a4a9a')); r(c, X + 8, Y + 4, 3, 2, '#5da34a'); },
  bramble: (c, X, Y) => { r(c, X + 3, Y + 7, 10, 7, '#3f6a3a'); [[5, 8], [9, 9], [7, 11], [11, 12]].forEach(([a, b]) => r(c, X + a, Y + b, 2, 2, '#2b1a3a')); },
  woodear: (c, X, Y) => { r(c, X + 4, Y + 11, 8, 3, '#6b4a2b'); r(c, X + 4, Y + 8, 4, 3, '#c9a77a'); r(c, X + 8, Y + 9, 4, 2, '#b08a5a'); r(c, X + 5, Y + 7, 2, 1, '#e0c49a'); },
  glademint: (c, X, Y, cx) => { r(c, cx, Y + 6, 1, 8, '#3f7a3a'); [[-3, 6], [1, 7], [-3, 9], [1, 10]].forEach(([a, b]) => r(c, cx + a, Y + b, 3, 2, '#7fd08a')); },
  milkhusk: (c, X, Y) => { r(c, X + 4, Y + 6, 9, 7, '#5a3a20'); r(c, X + 5, Y + 5, 7, 9, '#5a3a20'); r(c, X + 5, Y + 6, 6, 6, '#8a5e34'); r(c, X + 6, Y + 6, 3, 2, '#b88a54'); r(c, X + 9, Y + 9, 1, 1, '#33200f'); r(c, X + 11, Y + 9, 1, 1, '#33200f'); r(c, X + 10, Y + 11, 1, 1, '#33200f'); },   // 271
  firewort: (c, X, Y) => { r(c, X + 7, Y + 2, 1, 6, '#5da34a'); r(c, X + 9, Y + 3, 1, 5, '#7fc35f'); r(c, X + 4, Y + 8, 9, 4, '#c8863a'); r(c, X + 5, Y + 8, 7, 1, '#eab666'); r(c, X + 3, Y + 11, 4, 3, '#c8863a'); r(c, X + 10, Y + 11, 3, 3, '#a8662a'); r(c, X + 6, Y + 11, 5, 1, '#a8662a'); r(c, X + 8, Y + 9, 2, 1, '#e2504a'); },
  moonorchid: (c, X, Y, cx) => { r(c, cx, Y + 8, 1, 6, '#4a8a4a'); r(c, cx - 3, Y + 11, 3, 2, '#5da34a'); r(c, cx + 1, Y + 10, 3, 2, '#5da34a'); r(c, cx - 3, Y + 4, 7, 3, '#b8a4f0'); r(c, cx - 1, Y + 2, 3, 7, '#dcd0ff'); r(c, cx, Y + 5, 1, 2, '#e9b44c'); r(c, cx - 1, Y + 7, 3, 1, '#8a6ad0'); },
  trackpoppy: (c, X, Y, cx) => { r(c, cx, Y + 8, 1, 6, '#5da34a'); r(c, cx - 2, Y + 4, 5, 4, '#d8402f'); r(c, cx, Y + 5, 1, 2, '#2b1a1a'); },
  cinderberry: (c, X, Y) => { r(c, X + 4, Y + 8, 8, 6, '#4f6b3a'); [[5, 8], [9, 9], [6, 11], [10, 12]].forEach(([a, b]) => r(c, X + a, Y + b, 2, 2, '#e0702f')); },
  crocus: (c, X, Y, cx) => { r(c, cx, Y + 9, 1, 5, '#5da34a'); r(c, cx - 2, Y + 5, 5, 5, '#b98ae0'); r(c, cx - 1, Y + 6, 3, 2, '#e9c46a'); },
  icemoss: (c, X, Y) => {
    r(c, X + 3, Y + 11, 10, 3, '#5f9e9a'); r(c, X + 4, Y + 10, 8, 1, '#8fc2c0'); r(c, X + 5, Y + 9, 5, 1, '#a8d8d4');
    r(c, X + 6, Y + 9, 2, 1, '#e6fbf8'); r(c, X + 10, Y + 12, 2, 1, '#3f7a76');
  },
};
export function drawForage(c, f) {
  const X = f.x * T, Y = f.y * T;
  drawForageArt(c, X, Y, f.type);
  if (blink(500, 4)) sparkle(c, X + 13, Y + 3);
}

// Hat shapes (data/clothing.js style). x, y: the person's top-left.
const HATS = {
  straw: (c, x, y, h, b) => { r(c, x, y + 1, 10, 2, h); r(c, x + 2, y - 1, 6, 2, h); r(c, x + 2, y + 1, 6, 1, b); },
  cap: (c, x, y, h) => { r(c, x + 2, y - 1, 6, 3, h); r(c, x + 1, y + 2, 8, 1, h); r(c, x + 4, y - 1, 2, 1, 'rgba(255,255,255,.35)'); },
  beanie: (c, x, y, h, b) => { r(c, x + 2, y - 1, 6, 3, h); r(c, x + 2, y + 1, 6, 1, b === h ? 'rgba(0,0,0,.25)' : b); r(c, x + 4, y - 2, 2, 1, h); },
  garland: (c, x, y, h, b, hair) => { r(c, x + 2, y + 1, 6, 1, hair); r(c, x + 1, y + 1, 8, 1, h); r(c, x + 2, y + 1, 1, 1, b); r(c, x + 5, y + 1, 1, 1, b); r(c, x + 8, y + 1, 1, 1, b); },
  top: (c, x, y, h, b) => { r(c, x + 1, y + 1, 8, 1, h); r(c, x + 2, y - 4, 6, 5, h); r(c, x + 2, y - 1, 6, 1, b); },
  bucket: (c, x, y, h, b) => { r(c, x + 1, y + 1, 8, 2, h); r(c, x + 2, y - 1, 6, 2, h); r(c, x + 1, y + 2, 8, 1, b === h ? 'rgba(0,0,0,.2)' : b); },
};

// v53: a child of the farm: a baby wrapped in the crib, a crawler on the floor, a toddler standing. i picks the colours.
const KIDS = [{ hair: '#7a4a2a', shirt: '#e2a33a', skin: '#f0c8a0' }, { hair: '#2b2a2e', shirt: '#5f8fb5', skin: '#d9a37e' }];
// v92: from the children sheet once it has loaded, else drawn in code.
export function drawChild(c, px, py, stage, i) {
  const C = CHILDREN_SHEET, col = C.stages.indexOf(stage), x = Math.round(px), y = Math.round(py);
  if (col < 0 || !ready(C.sheet)) return childArt(c, x, y, stage, i);
  frame(c, sheet(C.sheet).img, col, C.size, x + C.origin[0], y + C.origin[1], i % KIDS.length);
}
function childArt(c, x, y, stage, i) {
  const k = KIDS[i % 2];
  if (stage === 'baby') { r(c, x - 4, y - 8, 8, 5, '#f4ead2'); r(c, x - 3, y - 10, 4, 3, k.skin); r(c, x - 3, y - 11, 4, 1, k.hair); r(c, x - 4, y - 5, 8, 1, '#c9b68e'); return; }
  if (stage === 'crawler') { r(c, x - 4, y - 5, 7, 4, k.shirt); r(c, x + 2, y - 7, 4, 4, k.skin); r(c, x + 2, y - 8, 4, 1, k.hair); r(c, x - 4, y - 1, 2, 1, k.skin); r(c, x + 1, y - 1, 2, 1, k.skin); return; }
  r(c, x - 2, y - 3, 2, 3, '#3f4a5a'); r(c, x + 1, y - 3, 2, 3, '#3f4a5a');
  r(c, x - 3, y - 7, 6, 4, k.shirt); r(c, x - 2, y - 11, 5, 4, k.skin); r(c, x - 2, y - 12, 5, 2, k.hair);
  r(c, x - 1, y - 9, 1, 1, '#2b211a'); r(c, x + 1, y - 9, 1, 1, '#2b211a');
}

// v77: from the person sheet (assets/sprites/person3.png) tinted to p once it has loaded, else drawn in code below.
// v222: part by part (data/people.js personParts): body, outfit, hair, beard, extras and hat, each band tinted.
// v223: the head's parts drawn on their own, lower on a child's body (and without the walking bob there).
// 134f: poses held while walking (an umbrella, a hand on the hat): the pose above WALK_SPLIT, the walking legs below.
const WALK_ACTS = ['umbrella', 'hathold'], WALK_SPLIT = A.hips;   // 181a
// How far a walking adult's body is down a pixel this step (PERSON.bobs), for what is held to move with it.
export function walkSink(moving, walkT, p) {
  const P = PERSON;
  if (!moving || !P.bobs || !P.bodies?.[lookOf(p).body]?.bob) return 0;
  return P.bobs[P.walk[Math.floor(walkT * 12) % P.walk.length]] || 0;
}
function sheetPerson(c, px, py, dir, moving, walkT, p, seated = false, act = null, upper = null, still = {}) {
  const P = PERSON, parts = personParts(p), step = moving ? P.walk[Math.floor(walkT * 12) % P.walk.length] : seated ? 0 : still.step || 0;   // a, pass, b, pass; standing, a stamp's step
  const pf = !seated && act ? P.poses?.[act]?.[dir] : undefined, walking = moving && WALK_ACTS.includes(act) && pf !== undefined;
  const legs = (P.dirs[dir] ?? 0) * P.steps + step, f = seated ? P.seated[dir] : pf !== undefined && (!moving || walking) ? pf : legs;
  const X = Math.round(px) + P.origin[0], Y = Math.round(py) + P.origin[1];
  const strip = (layers, dy, fr, y0, h) => c.drawImage(tinted(P.sheet, P.layers, layers, P.h), fr * P.w, y0, P.w, h, X, Y + dy + y0, P.w, h);
  const sink = walking ? walkSink(true, walkT, p) : 0;   // the pose's top bobs with the walking legs under it
  const rows = A.shoulders, up = !moving && !seated && upper && (upper.x || upper.y) ? upper : null;   // breathing, the weight shifted, a head tipped back
  const rise = !moving && !seated && still.rise;
  const draw = (layers, dy) => {
    if (rise) {   // up on the toes: the feet where they are, the rest a pixel higher, the bottom of the legs drawn twice
      strip(layers, dy, f, P.h - 2, 2);
      return c.drawImage(tinted(P.sheet, P.layers, layers, P.h), f * P.w, 0, P.w, P.h - 1, X, Y + dy - 1, P.w, P.h - 1);
    }
    if (up) {   // the head and shoulders move, the legs and feet stay where they stand
      const from = rows + Math.min(0, up.y);   // tipped back: the neck's row drawn twice, no gap under the chin
      strip(layers, dy, f, from, P.h - from);
      return c.drawImage(tinted(P.sheet, P.layers, layers, P.h), f * P.w, 0, P.w, rows, X + up.x, Y + dy + up.y, P.w, rows);
    }
    if (!walking) return strip(layers, dy, f, 0, P.h);
    strip(layers, dy, legs, WALK_SPLIT, P.h - WALK_SPLIT); strip(layers, dy + sink, f, 0, WALK_SPLIT);
  };
  if (!parts.dy) return draw([...parts.body, ...parts.head, ...parts.over], 0);
  draw(parts.body, 0);
  draw(parts.head, parts.dy - (!seated && P.bobs[step] && !parts.bob && !walking ? 1 : 0));   // 180b: seated too (a seated child's hair sat 2 px above the head)
  if (parts.over.length) draw(parts.over, 0);   // 181b2: a hand raised to the head, in front of the hair, where the body is
}

// v123: wind in the hair and clothes. wind is the lean where they stand (systems/wind.js, about 0 to 1, + is
// to the right): past FLUTTER.from a loose strand flicks beside the head (two for long hair) and the shirt's hem
// flaps, faster in stronger wind.
function flutter(c, px, py, p, wind) {
  if (Math.abs(wind) < FLUTTER.from) return;
  const s = wind > 0 ? 1 : -1, x = Math.round(px), y = Math.round(py) + (ready(PERSON.sheet) ? PERSON.bodies[lookOf(p).body].dy : 0);
  const on = Math.floor(performance.now() / 1000 * FLUTTER.rate * (0.6 + Math.abs(wind))) % 2, side = s > 0 ? x + A.head[1] + 1 : x + A.head[0] - 1;   // 181c: just off the head
  r(c, side, y + A.eye - 1 + on, 1, 1, p.hair);   // 181a: beside the eyes, a long strand by the mouth
  if (LONG_HAIR.includes(lookOf(p).hair)) r(c, side, y + A.mouth + on, 1, 2, p.hair);
  if (on) r(c, side + s, y + A.hem, 1, 1, p.shirt);
}

// Where a standing person's head is drawn, from where it would be (pose as drawPerson's): moved by the top rows'
// shift, up on the toes, or down a pixel on a stamp's step (an adult's body bobs on a walking frame).
export function headShift(p, pose = {}) {
  const up = pose.upper || { x: 0, y: 0 }, bob = pose.step && PERSON.bobs[pose.step] && PERSON.bodies?.[lookOf(p).body]?.bob ? 1 : 0;
  return { x: up.x || 0, y: (up.y || 0) - (pose.rise ? 1 : 0) + bob };
}

export function drawPerson(c, px, py, dir, moving, walkT, p, wind = 0, pose = {}) {
  const { seated = false, blinkNow = false, act = null, upper = null, rise = 0, step = 0 } = pose;   // upper: { x, y } the top rows' shift; rise, step: render/bodyLanguage.js idlePose
  if (p.small && !ready(PERSON.sheet)) {   // v166: a child (Pip), three quarters size, until the sheet (v223: with its child's body) loads
    c.save(); c.translate(px, py); c.scale(0.75, 0.75); c.translate(-px, -py);
    drawPerson(c, px, py, dir, moving, walkT, { ...p, small: false }, wind, pose); c.restore(); return;
  }
  const x = Math.round(px) - 5, y = Math.round(py) - 15, headY = y + (seated ? 2 : 0), st = moving ? Math.floor(walkT * 8) % 2 : 0, eye = '#2b211a';
  if (ready(PERSON.sheet)) {
    sheetPerson(c, px, py, dir, moving, walkT, p, seated, act, upper, { rise, step });   // v222: hats are on the sheet too
    flutter(c, px, py + (seated ? 2 : 0), p, wind);
    if (seated && blinkNow) drawBlink(c, px, py + 2, dir, p);
    return;
  }
  if (seated) {
    const shoes = p.shoes || eye;
    r(c, x + 2, y + 10, 6, 2, p.pants);
    if (dir === 'left' || dir === 'right') {
      const step = dir === 'right' ? 1 : -1;
      r(c, x + 2 + (step > 0 ? 1 : 0), y + 11, 6, 1, p.pants);
      r(c, x + 2 + (step > 0 ? 4 : 0), y + 12, 2, 2, p.pants);
      r(c, x + 2 + (step > 0 ? 4 : 0), y + 14, 2, 1, shoes);
      r(c, x + 2 + (step > 0 ? 1 : 3), y + 12, 2, 2, p.pants);
      r(c, x + 2 + (step > 0 ? 1 : 3), y + 14, 2, 1, shoes);
    } else {
      r(c, x + 2, y + 11, 2, 2, p.pants); r(c, x + 6, y + 11, 2, 2, p.pants);
      r(c, x + 2, y + 13, 2, 1, shoes); r(c, x + 6, y + 13, 2, 1, shoes);
    }
    r(c, x + 1, y + 8, 8, 4, p.shirt); r(c, x + 1, y + 11, 8, 1, 'rgba(0,0,0,.22)');
    r(c, x, y + 9, 1, 3, p.skin); r(c, x + 9, y + 9, 1, 3, p.skin);
  } else {
    r(c, x + 2, y + 11, 2, st ? 2 : 3, p.pants); r(c, x + 6, y + 11, 2, st ? 3 : 2, p.pants);
    r(c, x + 2, y + 13 - (st ? 1 : 0), 2, 1, p.shoes || eye); r(c, x + 6, y + 13 - (st ? 0 : 1), 2, 1, p.shoes || eye);
    r(c, x + 1, y + 6, 8, 5, p.shirt); r(c, x + 1, y + 10, 8, 1, 'rgba(0,0,0,.22)');
    r(c, x, y + 7, 1, 3, p.skin); r(c, x + 9, y + 7, 1, 3, p.skin);
  }
  r(c, x + 2, headY + 2, 6, 5, p.skin);
  if (dir === 'up') { r(c, x + 2, headY + 2, 6, 4, p.hair); if (p.long) r(c, x + 2, headY + 6, 6, 3, p.hair); }
  else if (dir === 'down') {
    r(c, x + 2, headY + 2, 6, 1, p.hair); r(c, x + 3, headY + 4, 1, 1, eye); r(c, x + 6, headY + 4, 1, 1, eye);
    if (p.long) { r(c, x + 1, headY + 2, 1, 6, p.hair); r(c, x + 8, headY + 2, 1, 6, p.hair); }
    if (p.beard) r(c, x + 2, headY + 5, 6, 2, p.hair);
  } else if (dir === 'left') {
    r(c, x + 5, headY + 2, 3, 4, p.hair); r(c, x + 3, headY + 4, 1, 1, eye);
    if (p.long) r(c, x + 6, headY + 6, 3, 3, p.hair); if (p.beard) r(c, x + 2, headY + 5, 4, 2, p.hair);
  } else {
    r(c, x + 2, headY + 2, 3, 4, p.hair); r(c, x + 6, headY + 4, 1, 1, eye);
    if (p.long) r(c, x + 1, headY + 6, 3, 3, p.hair); if (p.beard) r(c, x + 4, headY + 5, 4, 2, p.hair);
  }
  flutter(c, px, py + (seated ? 2 : 0), p, wind);
  if (p.hat) (HATS[p.hatStyle] || HATS.straw)(c, x, headY, p.hat, p.band || p.hat, p.hair);
  else r(c, x + 2, headY + 1, 6, 1, p.hair);
  if (seated && blinkNow) drawBlink(c, px, py + 2, dir, p);
}

// Seated (systems/seats.js): dedicated pose art in the person sheet, with a direct code-art fallback.
// 180l: how much lower the head sits on a seat than standing (the blink, a face and the breath follow it).
export const SEATED_HEAD = A.seat;   // 181a
export function drawSeatedPerson(c, px, py, dir, p, wind, blink = false) {
  drawPerson(c, px, py, dir, false, 0, p, wind, { seated: true, blinkNow: blink });
}

// 183f: a rider on the horse (drawn first, render drawHorse), facing the way it does (it has side frames only): the
// seated frame with its lap on the saddle, a little behind the withers, and the near leg hanging down the horse's side
// to a boot. RIDE: the person's feet from the horse's (x facing right), the knee's column from the person and the
// shin's rows. drawRider returns where the head is, for a blink or a face.
export const RIDE = { x: -3, y: -12, knee: 4, shin: 4, boot: 2 };
export function drawRider(c, hx, hy, side, p, wind = 0, blink = false) {
  const k = side === 'left' ? -1 : 1, x = Math.round(hx) + RIDE.x * k - (k < 0 ? 1 : 0), y = Math.round(hy) + RIDE.y;
  drawPerson(c, x, y, side, false, 0, p, wind, { seated: true, blinkNow: blink });
  const kx = x + (k > 0 ? RIDE.knee : -RIDE.knee - 1), shoe = p.shoes || '#2b211a';
  r(c, kx, y - 1, 2, RIDE.shin, p.pants || shoe);   // the shin, from under the lap's front
  r(c, kx - k, y - 1, 1, RIDE.shin, 'rgba(0,0,0,.25)');   // its back edge in shade, against the horse
  r(c, kx, y - 1 + RIDE.shin, 2, RIDE.boot, shoe); r(c, kx + (k > 0 ? 2 : -1), y + RIDE.shin, 1, 1, shoe);   // the boot, toe forward
  return { x, y: y + SEATED_HEAD };
}

// v115: closed eyes over a standing person's eyes (the sheet and the code art put them on the same row). On the sheet an
// eye is two pixels tall: shut, the top goes to skin and the bottom to a lid line, so the face keeps its eyes (a blink
// that painted both out read as a face with none).
const LID = '#3b2a20';
export function drawBlink(c, px, py, dir, p) {
  const sheet = ready(PERSON.sheet), x = Math.round(px), y = Math.round(py) + A.eye + (sheet ? PERSON.bodies[lookOf(p).body].dy : 0);   // v223: a child's eyes are lower; 181a: anchors
  const eyes = sheet ? (A.eyes[dir] || []).map((dx) => x + dx) : dir === 'down' ? [x - 2, x + 1] : dir === 'left' ? [x - 2] : dir === 'right' ? [x + 1] : [];   // the code art's own until the sheet loads
  const up = dir === 'down' ? 0 : 1;   // 188: from the side the lash line is a row higher, and comes down with the lid
  for (const ex of eyes) {
    const n = A.eyeRows || 2;   // 183b: the chibi sheet's eyes are taller; the lid on the bottom row
    if (sheet) { r(c, ex, y - up, 1, n - 1 + up, p.skin); r(c, ex, y + n - 1, 1, 1, LID); } else r(c, ex, y, 1, 1, p.skin);
  }
}

// v124: a neighbour's emote (data/emotes.js) over their head, k from 0 to 1 through it. Most are a bubble with a
// sign in it; a wave is a raised hand and a sigh a puff of breath. p: their palette (the hand is skin).
const EMOTE_ART = {
  love: (c, x, y) => { const h = '#d94a5a'; r(c, x + 2, y + 1, 2, 1, h); r(c, x + 5, y + 1, 2, 1, h); r(c, x + 1, y + 2, 7, 2, h); r(c, x + 2, y + 4, 5, 1, h); r(c, x + 3, y + 5, 3, 1, h); r(c, x + 4, y + 6, 1, 1, h); },
  happy: (c, x, y) => { const n = '#3f6fb0'; r(c, x + 5, y + 1, 1, 5, n); r(c, x + 6, y + 1, 2, 1, n); r(c, x + 7, y + 2, 1, 1, n); r(c, x + 3, y + 5, 3, 2, n); },
  frown: (c, x, y) => { const d = '#2b211a'; r(c, x + 3, y + 2, 1, 1, d); r(c, x + 5, y + 2, 1, 1, d); r(c, x + 3, y + 4, 3, 1, d); r(c, x + 2, y + 5, 1, 1, d); r(c, x + 6, y + 5, 1, 1, d); },
  angry: (c, x, y) => { const a = '#c0392b'; r(c, x + 3, y + 1, 1, 6, a); r(c, x + 5, y + 1, 1, 6, a); r(c, x + 2, y + 2, 5, 1, a); r(c, x + 2, y + 5, 5, 1, a); },
  surprise: (c, x, y) => { const a = '#d94a5a'; r(c, x + 4, y + 1, 1, 4, a); r(c, x + 4, y + 6, 1, 1, a); },
  // 134g: topics, 7x6 pictures inside the bubble (systems/neighbourTalk.js)
  hello: (c, x, y) => { const s = '#e0b089', d = '#9a6a4a'; r(c, x + 3, y + 2, 1, 3, s); r(c, x + 4, y + 1, 1, 4, s); r(c, x + 5, y + 2, 1, 3, s); r(c, x + 6, y + 3, 1, 2, s); r(c, x + 3, y + 5, 4, 2, s); r(c, x + 2, y + 4, 1, 2, s); r(c, x + 3, y + 7, 4, 1, d); },
  talk_sun: (c, x, y) => { const a = '#f0b429', b = '#e08a1e'; r(c, x + 3, y + 2, 3, 3, a); r(c, x + 4, y + 1, 1, 1, b); r(c, x + 4, y + 5, 1, 1, b); r(c, x + 2, y + 3, 1, 1, b); r(c, x + 6, y + 3, 1, 1, b); r(c, x + 2, y + 1, 1, 1, b); r(c, x + 6, y + 5, 1, 1, b); r(c, x + 2, y + 5, 1, 1, b); r(c, x + 6, y + 1, 1, 1, b); },
  talk_rain: (c, x, y) => { const g = '#8a96a6', d = '#4a7ab8'; r(c, x + 2, y + 2, 5, 2, g); r(c, x + 3, y + 1, 2, 1, g); r(c, x + 1, y + 3, 1, 1, g); r(c, x + 7, y + 3, 1, 1, g); r(c, x + 2, y + 5, 1, 1, d); r(c, x + 4, y + 6, 1, 1, d); r(c, x + 6, y + 5, 1, 1, d); },
  talk_snow: (c, x, y) => { const a = '#7ab0d8'; r(c, x + 4, y + 1, 1, 6, a); r(c, x + 1, y + 4, 7, 1, a); r(c, x + 2, y + 2, 1, 1, a); r(c, x + 6, y + 2, 1, 1, a); r(c, x + 2, y + 6, 1, 1, a); r(c, x + 6, y + 6, 1, 1, a); },
  talk_mist: (c, x, y) => { const a = '#9aa4b0'; r(c, x + 1, y + 2, 5, 1, a); r(c, x + 3, y + 4, 5, 1, a); r(c, x + 1, y + 6, 6, 1, a); },
  talk_food: (c, x, y) => { const a = '#c98a3a', b = '#e8b868', d = '#8a5a2a'; r(c, x + 2, y + 3, 5, 3, a); r(c, x + 3, y + 2, 3, 1, a); r(c, x + 3, y + 3, 1, 1, b); r(c, x + 5, y + 3, 1, 1, b); r(c, x + 2, y + 6, 5, 1, d); },
  talk_you: (c, x, y) => { const h = '#e2c25a', d = '#a8862a', s = '#e0b089'; r(c, x + 1, y + 3, 7, 1, h); r(c, x + 3, y + 1, 3, 2, h); r(c, x + 3, y + 2, 3, 1, d); r(c, x + 3, y + 4, 3, 2, s); r(c, x + 4, y + 6, 1, 1, s); },
  talk_fest: (c, x, y) => { const p = '#5a4a3a', a = '#d94a5a', b = '#f0b429', g = '#5aa05a'; r(c, x + 1, y + 1, 7, 1, p); r(c, x + 1, y + 2, 2, 2, a); r(c, x + 2, y + 4, 1, 1, a); r(c, x + 4, y + 2, 1, 2, b); r(c, x + 4, y + 4, 1, 1, b); r(c, x + 6, y + 2, 2, 2, g); r(c, x + 6, y + 4, 1, 1, g); },
  chat: (c, x, y, k) => { const d = '#2b211a', n = 1 + (Math.floor(k * 6) % 3); for (let i = 0; i < n; i++) r(c, x + 2 + i * 2, y + 4, 1, 1, d); },   // v145: dots, typed out
};
// lift: pixels higher for the bubble (over an umbrella's canopy); the gestures on the body stay where they are.
export function drawEmote(c, px, py, kind, k, p, lift = 0) {
  const x = Math.round(px), y = Math.round(py);
  if (kind === 'wave') { if (!ready(PERSON.sheet)) r(c, x + 5 + (Math.floor(k * 8) % 2), y - 14, 1, 3, p.skin); return; }   // 134f: the sheet's wave pose
  if (kind === 'sigh') { const up = Math.round(k * 6), a = `rgba(226,230,236,${(1 - k).toFixed(2)})`; r(c, x + A.head[1], y + A.eye - up, 2, 1, a); r(c, x + A.head[1] + 1, y + A.eye - 1 - up, 2, 1, a); return; }   // 181c: from the head's edge
  const bx = x - 4, by = y + TOP - 7 - lift + (k < 0.15 ? Math.round((0.15 - k) * 20) : 0);   // pops up into place
  r(c, bx, by, 9, 8, '#fffbe8'); r(c, bx + 3, by + 8, 2, 1, '#fffbe8');
  EMOTE_ART[kind]?.(c, bx, by, k);
}

export function drawBubble(c, px, py, lift = 0) {
  const x = Math.round(px) - 2, y = Math.round(py) + TOP - 5 - lift - (Math.floor(performance.now() / 350) % 2);
  r(c, x, y, 5, 6, '#fffbe8'); r(c, x + 1, y + 6, 2, 1, '#fffbe8'); r(c, x + 2, y + 1, 1, 3, '#2b211a'); r(c, x + 2, y + 5, 1, 1, '#2b211a');
}

// v78: farm animals from assets/sprites/animals.png once it has loaded (false until then: callers draw in code).
// every: the ms per hop, as in the code art.
function sheetAnimal(c, px, py, dir, moving, kind, every) {
  const A = ANIMALS, row = A.rows.indexOf(kind);
  if (row < 0 || !ready(A.sheet)) return false;
  const f = (dir === 'left' ? 2 : 0) + (moving && Math.floor(performance.now() / every) % 2 ? 1 : 0);
  frame(c, sheet(A.sheet).img, f, A.size, Math.round(px) + A.origin[0], Math.round(py) + A.origin[1], row);
  return true;
}

export function drawChicken(c, px, py, dir, moving) {
  if (sheetAnimal(c, px, py, dir, moving, 'chicken', 160)) return;
  const x = Math.round(px) - 4, base = Math.round(py);
  const y = base - 9 - (moving && Math.floor(performance.now() / 160) % 2 ? 1 : 0), left = dir === 'left';
  r(c, x + 1, y + 3, 7, 4, '#f6f1e6'); r(c, x + 3, y + 4, 3, 2, '#e5ddd0');
  r(c, x + 2, y + 7, 1, 2, '#e9b44c'); r(c, x + 5, y + 7, 1, 2, '#e9b44c');
  const hx = left ? x : x + 5;
  r(c, hx, y, 3, 4, '#f6f1e6'); r(c, hx + 1, y - 1, 1, 1, '#d8484a');
  r(c, left ? hx - 1 : hx + 3, y + 1, 1, 1, '#e9b44c'); r(c, hx + 1, y + 1, 1, 1, '#2b211a');
  r(c, left ? x + 7 : x, y + 2, 2, 2, '#e5ddd0');
}

export function drawHeart(c, px, py) {
  const x = Math.round(px) - 2, y = Math.round(py) - 17 - (Math.floor(performance.now() / 400) % 2), h = '#e2707a';
  r(c, x, y, 2, 1, h); r(c, x + 3, y, 2, 1, h); r(c, x, y + 1, 5, 1, h); r(c, x + 1, y + 2, 3, 1, h); r(c, x + 2, y + 3, 1, 1, h);
}

// v28 coop animals besides the chicken: duck, rabbit, mossback (a small mossy lizard-like creature).
export function drawCoopAnimal(c, px, py, dir, moving, kind) {
  if (sheetAnimal(c, px, py, dir, moving, kind, 160)) return;
  const x = Math.round(px) - 4, base = Math.round(py), left = dir === 'left';
  const y = base - 9 - (moving && Math.floor(performance.now() / 160) % 2 ? 1 : 0);
  if (kind === 'duck') {
    r(c, x + 1, y + 4, 7, 4, '#f2efe6'); r(c, x + 2, y + 5, 4, 2, '#dcd6c8');
    r(c, x + 2, y + 8, 1, 1, '#e9933c'); r(c, x + 5, y + 8, 1, 1, '#e9933c');
    const hx = left ? x : x + 5;
    r(c, hx, y + 1, 3, 3, '#f2efe6'); r(c, left ? hx - 2 : hx + 3, y + 2, 2, 1, '#e9933c'); r(c, hx + 1, y + 2, 1, 1, '#2b211a');
  } else if (kind === 'rabbit') {
    r(c, x + 1, y + 4, 7, 5, '#e9e2d6'); r(c, left ? x + 7 : x, y + 5, 2, 2, '#ffffff');
    const hx = left ? x : x + 5;
    r(c, hx, y + 2, 3, 3, '#e9e2d6'); r(c, hx, y - 1, 1, 3, '#e9e2d6'); r(c, hx + 2, y - 1, 1, 3, '#e9e2d6'); r(c, hx + 2, y, 1, 2, '#e8b0b4');
    r(c, hx + 1, y + 3, 1, 1, '#2b211a');
  } else {
    r(c, x, y + 5, 9, 3, '#5f8a4a'); r(c, x + 2, y + 4, 5, 1, '#7fae5c'); r(c, x + 3, y + 3, 1, 1, '#a6cf72'); r(c, x + 5, y + 3, 1, 1, '#a6cf72');
    r(c, x + 1, y + 8, 1, 1, '#3f5f30'); r(c, x + 7, y + 8, 1, 1, '#3f5f30');
    const hx = left ? x - 2 : x + 8;
    r(c, hx, y + 5, 3, 2, '#5f8a4a'); r(c, left ? hx : hx + 2, y + 5, 1, 1, '#e9c46a');
    r(c, left ? x + 8 : x - 2, y + 6, 2, 1, '#5f8a4a');
  }
}

// v28 barn animals: sheep, pig, strider (a tall long-legged bird).
function drawBigNew(c, x, y, base, left, moving, kind) {
  const step = (i) => (moving && i % 2 ? -1 : 0);
  if (kind === 'sheep') {
    r(c, x + 2, y + 2, 10, 7, '#f1ede4'); r(c, x + 3, y + 1, 8, 1, '#f9f7f1'); r(c, x + 2, y + 8, 10, 1, '#d9d3c6');
    [3, 5, 9, 11].forEach((lx, i) => r(c, x + lx, y + 9, 1, 2 + step(i), '#3b3430'));
    const hx = left ? x - 1 : x + 11;
    r(c, hx, y + 2, 4, 4, '#3b3430'); r(c, left ? hx + 1 : hx + 2, y + 3, 1, 1, '#f1ede4');
  } else if (kind === 'pig') {
    r(c, x + 2, y + 4, 10, 5, '#eab0a8'); r(c, x + 3, y + 4, 8, 1, '#f3c6be');
    [3, 5, 9, 11].forEach((lx, i) => r(c, x + lx, y + 9, 1, 2 + step(i), '#c98d86'));
    const hx = left ? x - 1 : x + 11;
    r(c, hx, y + 3, 4, 4, '#eab0a8'); r(c, left ? hx - 1 : hx + 3, y + 5, 2, 2, '#d88d86'); r(c, left ? hx + 1 : hx + 2, y + 4, 1, 1, '#2b211a');
    r(c, hx + 1, y + 2, 2, 1, '#d88d86'); r(c, left ? x + 12 : x + 1, y + 4, 1, 1, '#d88d86');
  } else {
    r(c, x + 3, y + 1, 8, 5, '#4a4038'); r(c, x + 4, y + 2, 6, 3, '#6b5d50'); r(c, left ? x + 9 : x + 2, y + 1, 3, 2, '#f1ede4');
    r(c, x + 5, y + 6, 1, 5 + step(0), '#d9a46a'); r(c, x + 8, y + 6, 1, 5 + step(1), '#d9a46a');
    const nx = left ? x + 2 : x + 11;
    r(c, nx, y - 4, 1, 6, '#e3d6c4'); r(c, left ? nx - 1 : nx, y - 6, 2, 2, '#e3d6c4'); r(c, left ? nx - 2 : nx + 2, y - 5, 1, 1, '#e9933c');
  }
}

// Barn animals. kind 'cow' or 'goat' (v28 adds sheep, pig and strider).
export function drawAnimal(c, px, py, dir, moving, kind) {
  if (sheetAnimal(c, px, py, dir, moving, kind, 220)) return;
  if (kind === 'sheep' || kind === 'pig' || kind === 'strider') {
    const x = Math.round(px) - 7, base = Math.round(py);
    return drawBigNew(c, x, base - 11 - (moving && Math.floor(performance.now() / 220) % 2 ? 1 : 0), base, dir === 'left', moving, kind);
  }
  const left = dir === 'left', x = Math.round(px) - 7, base = Math.round(py);
  const y = base - 11 - (moving && Math.floor(performance.now() / 220) % 2 ? 1 : 0);
  const body = kind === 'cow' ? '#f4ead2' : '#c9b68e', spot = kind === 'cow' ? '#4a3b2e' : '#a08a64', leg = kind === 'cow' ? '#d9cfb8' : '#8f7a55';
  r(c, x + 2, y + 3, 10, 6, body);
  if (kind === 'cow') { r(c, x + 4, y + 4, 3, 2, spot); r(c, x + 8, y + 6, 3, 2, spot); }
  else r(c, x + 3, y + 3, 8, 1, spot);
  [3, 5, 9, 11].forEach((lx, i) => r(c, x + lx, y + 9, 1, 2 + (moving && i % 2 ? -1 : 0), leg));
  const hx = left ? x - 1 : x + 11;
  r(c, hx, y + 1, 4, 5, body); r(c, left ? hx : hx + 2, y + 4, 2, 2, kind === 'cow' ? '#e2a0a0' : body);
  r(c, left ? hx + 1 : hx + 2, y + 2, 1, 1, '#2b211a');
  if (kind === 'cow') { r(c, hx, y, 1, 1, '#e8e0d0'); r(c, hx + 3, y, 1, 1, '#e8e0d0'); }
  else { r(c, hx + (left ? 2 : 1), y - 1, 1, 2, '#8f7a55'); r(c, hx + (left ? 0 : 3), y + 6, 1, 2, '#e8e0d0'); }
  r(c, left ? x + 12 : x + 1, y + 4, 1, 3, spot);
}

// v31: fish in the pond (n of them, colour of the kind) and slimes and slime balls in the pen. X, Y: the top-left pixel.
// v94: pond fish, the pen's slimes and the farm cave's life are pieces (PEN_ART) drawn at code-made spots; each piece
// is from the pens sheet once it has loaded (the fish tinted to its colour), else drawn in code.
const PEN_ART = {
  fish: (c, x, y, col) => { r(c, x, y, 5, 2, col); r(c, x - 1, y, 1, 2, col); },
  roe: (c, x, y) => { r(c, x, y + 1, 4, 3, '#e9933c'); r(c, x + 1, y, 2, 1, '#f3b26a'); },
  slime0: (c, x, y) => slimeArt(c, x, y, 0),
  slime1: (c, x, y) => slimeArt(c, x, y, 1),
  ball: (c, x, y) => { r(c, x, y, 4, 4, '#5fb04a'); r(c, x + 1, y, 2, 1, '#9fe08a'); },
  water: (c, x, y) => r(c, x, y, 14, 3, '#69aedb'),
  bat: (c, x, y) => { r(c, x, y, 4, 4, '#3f2f3a'); r(c, x - 3, y + 1, 3, 2, '#5a4050'); r(c, x + 4, y + 1, 3, 2, '#5a4050'); r(c, x + 1, y + 1, 1, 1, '#e9c46a'); },
  log: (c, x, y) => { r(c, x, y + 6, 24, 8, '#6e4626'); r(c, x, y + 6, 3, 8, '#c9a06a'); r(c, x + 6, y + 2, 5, 4, '#a0522d'); r(c, x + 15, y + 3, 4, 3, '#a0522d'); },
  crate: (c, x, y) => { r(c, x, y + 1, 8, 4, '#e9933c'); r(c, x + 1, y, 3, 2, '#7f3a8a'); },
};
function slimeArt(c, sx, sy, b) {
  r(c, sx, sy + 2 - b, 6, 4 + b, '#7fcf6a'); r(c, sx + 1, sy + 1 - b, 4, 1, '#a6e88f'); r(c, sx + 1, sy + 3, 1, 1, '#2b211a'); r(c, sx + 4, sy + 3, 1, 1, '#2b211a');
}
export const PEN_PIECES = Object.keys(PEN_ART);   // for tests/asset-coverage.test.mjs
export function drawPenPiece(c, kind, x, y, col) {
  const P = PENS_SHEET, i = P.order.indexOf(kind);
  if (i < 0 || !ready(P.sheet)) return PEN_ART[kind](c, x, y, col);
  const X = x - P.anchor[0], Y = y - P.anchor[1];
  if (kind === 'fish') return c.drawImage(tinted(P.sheet, P.layers, [['main', col]], P.h), i * P.w, 0, P.w, P.h, X, Y, P.w, P.h);
  c.drawImage(sheet(P.sheet).img, i * P.w, P.h, P.w, P.h, X, Y, P.w, P.h);
}

export function drawPondLife(c, X, Y, w, h, n, color, roe) {
  const t = performance.now() / 900;
  for (let i = 0; i < n; i++) {
    const fx = X + 10 + ((i * 13 + Math.sin(t + i) * 6) % (w - 22) + (w - 22)) % (w - 22), fy = Y + 10 + ((i * 7) % (h - 22));
    drawPenPiece(c, 'fish', Math.round(fx), Math.round(fy), color);
  }
  if (roe) drawPenPiece(c, 'roe', X + w - 10, Y + 5);
}
export function drawSlimes(c, X, Y, w, h, n, balls, full) {
  const t = performance.now() / 300;
  if (full) drawPenPiece(c, 'water', X + 7, Y + h - 13);
  for (let i = 0; i < Math.min(n, 12); i++) {
    const sx = X + 8 + (i * 11) % (w - 16), sy = Y + 10 + Math.floor(i * 11 / (w - 16)) * 8 % (h - 22), b = Math.floor(t + i) % 2;
    drawPenPiece(c, b ? 'slime1' : 'slime0', sx, sy);
  }
  for (let i = 0; i < Math.min(balls, 6); i++) drawPenPiece(c, 'ball', X + w - 12 - (i % 3) * 5, Y + h - 12 - Math.floor(i / 3) * 5);
}

// v32: the farm cave's life. choice 'bats' (bats hanging from the ceiling) or 'logs' (six mushroom logs);
// items: what waits in the crate at (cx, cy) in tiles.
export function drawCaveLife(c, choice, n, cx, cy) {
  const t = performance.now() / 500;
  if (choice === 'bats') for (let i = 0; i < 5; i++) drawPenPiece(c, 'bat', 104 + i * 40, 70 + (i % 2) * 6 + Math.round(Math.sin(t + i)));
  if (choice === 'logs') for (let i = 0; i < 6; i++) drawPenPiece(c, 'log', 104 + (i % 3) * 48, 120 + Math.floor(i / 3) * 40);
  if (n) drawPenPiece(c, 'crate', cx * 16 + 4, cy * 16);
}

// Crafted objects placed on the farm. state: { item, nights } for machines, null otherwise.
// v37: bombs (the kit icon and a lit bomb on the floor). col: the band's colour by size.
const BOMB_COL = { emberbomb: '#c8352f', blastbomb: '#3f4850', greatbomb: '#8a5aa8' };
function bombArt(c, X, Y, kind) {
  r(c, X + 4, Y + 14, 8, 1, 'rgba(0,0,0,.35)');
  r(c, X + 4, Y + 6, 8, 8, '#2b2a2e'); r(c, X + 3, Y + 7, 10, 6, '#2b2a2e'); r(c, X + 5, Y + 7, 2, 2, '#6a6870');
  r(c, X + 3, Y + 10, 10, 1, BOMB_COL[kind] || '#c8352f');
  r(c, X + 7, Y + 3, 2, 3, '#8d857d'); r(c, X + 9, Y + 2, 2, 1, '#a5753f');
}
export function drawBomb(c, px, py, kind, t) {
  const X = Math.round(px) - 8, Y = Math.round(py) - 14;
  drawPlaced(c, X, Y, kind, null);   // v93: from the placed sheet once it has loaded, the spark in code
  if (Math.floor(t * 12) % 2) { r(c, X + 10, Y, 3, 3, '#ffd98a'); r(c, X + 11, Y + 1, 1, 1, '#ffffff'); }
}
// A blast: a ring of fire that grows and fades. k: 0 to 1 through it.
export function drawBlast(c, px, py, radius, k) {
  const g = c.createRadialGradient(px, py, 0, px, py, radius * (0.4 + 0.6 * k));
  g.addColorStop(0, `rgba(255,246,214,${0.9 * (1 - k)})`); g.addColorStop(0.5, `rgba(233,134,42,${0.7 * (1 - k)})`); g.addColorStop(1, 'rgba(200,53,47,0)');
  c.fillStyle = g; c.fillRect(px - radius, py - radius, radius * 2, radius * 2);
}

function chestArt(c, X, Y, body, dark, trim) {
  r(c, X + 1, Y + 14, 14, 1, 'rgba(0,0,0,.25)'); r(c, X + 2, Y + 6, 12, 8, body); r(c, X + 2, Y + 4, 12, 3, dark);
  r(c, X + 2, Y + 4, 12, 1, trim); r(c, X + 2, Y + 7, 12, 1, dark); r(c, X + 7, Y + 7, 2, 3, '#e9c46a');
}

const PLACED_ART = {
  emberbomb: (c, X, Y) => bombArt(c, X, Y, 'emberbomb'),
  blastbomb: (c, X, Y) => bombArt(c, X, Y, 'blastbomb'),
  greatbomb: (c, X, Y) => bombArt(c, X, Y, 'greatbomb'),
  slimepress: (c, X, Y) => {
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 3, Y + 6, 10, 8, '#5f6870'); r(c, X + 3, Y + 6, 10, 1, '#8d939a');
    r(c, X + 5, Y + 2, 6, 4, '#3f4850'); r(c, X + 7, Y, 2, 2, '#3f4850'); r(c, X + 5, Y + 9, 6, 3, '#7fcf6a'); r(c, X + 6, Y + 9, 2, 1, '#a6e88f');
  },
  // v71: management tools.
  chest: (c, X, Y) => chestArt(c, X, Y, '#a5753f', '#8a5a32', '#c9a06a'),
  bigchest: (c, X, Y) => { chestArt(c, X, Y, '#94673d', '#6e4626', '#c9a06a'); r(c, X + 2, Y + 8, 12, 1, '#b8733e'); r(c, X + 2, Y + 12, 12, 1, '#b8733e'); },
  sign: (c, X, Y) => {
    r(c, X + 7, Y + 9, 2, 6, '#6e4626'); r(c, X + 5, Y + 14, 6, 1, 'rgba(0,0,0,.25)');
    r(c, X + 2, Y + 3, 12, 7, '#8a5a32'); r(c, X + 3, Y + 4, 10, 5, '#c9a06a'); r(c, X + 4, Y + 5, 7, 1, '#6e4626'); r(c, X + 4, Y + 7, 5, 1, '#6e4626');
  },
  farmcomputer: (c, X, Y) => {
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 3, Y + 11, 10, 3, '#8d939a'); r(c, X + 2, Y + 2, 12, 9, '#5f6870');
    r(c, X + 3, Y + 3, 10, 7, '#1f3a2e'); r(c, X + 4, Y + 5, 5, 1, '#7fcf6a'); r(c, X + 4, Y + 7, 7, 1, '#7fcf6a'); r(c, X + 11, Y + 12, 1, 1, '#e9b44c');
  },
  minibin: (c, X, Y) => {
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 3, Y + 7, 10, 7, '#a5753f'); r(c, X + 3, Y + 10, 10, 1, '#8a5a32');
    r(c, X + 2, Y + 5, 12, 3, '#8a5a32'); r(c, X + 2, Y + 5, 12, 1, '#c9a06a'); r(c, X + 7, Y + 8, 2, 2, '#e9c46a');
  },
  sprinkler: (c, X, Y) => {
    r(c, X + 5, Y + 9, 6, 5, '#b8733e'); r(c, X + 5, Y + 9, 6, 1, '#d99a5e'); r(c, X + 7, Y + 5, 2, 4, '#9a6a3e');
    r(c, X + 4, Y + 5, 8, 1, '#d99a5e'); r(c, X + 7, Y + 2, 2, 8, '#d99a5e'); r(c, X + 7, Y + 4, 2, 2, '#69aedb');
  },
  sprinkler2: (c, X, Y) => {
    r(c, X + 4, Y + 9, 8, 5, '#8d939a'); r(c, X + 4, Y + 9, 8, 1, '#c9ccd6'); r(c, X + 7, Y + 5, 2, 4, '#6f757c');
    r(c, X + 3, Y + 5, 10, 1, '#c9ccd6'); r(c, X + 7, Y + 2, 2, 8, '#c9ccd6'); r(c, X + 4, Y + 3, 1, 1, '#c9ccd6'); r(c, X + 11, Y + 3, 1, 1, '#c9ccd6'); r(c, X + 7, Y + 4, 2, 2, '#69aedb');
  },
  sprinkler3: (c, X, Y) => {
    r(c, X + 3, Y + 9, 10, 5, '#5f6870'); r(c, X + 3, Y + 9, 10, 1, '#dfe3e8'); r(c, X + 7, Y + 5, 2, 4, '#4b535a');
    r(c, X + 2, Y + 5, 12, 1, '#dfe3e8'); r(c, X + 7, Y + 1, 2, 9, '#dfe3e8'); r(c, X + 3, Y + 2, 2, 2, '#dfe3e8'); r(c, X + 11, Y + 2, 2, 2, '#dfe3e8');
    r(c, X + 7, Y + 3, 2, 2, '#69aedb'); r(c, X + 3, Y + 2, 1, 1, '#69aedb'); r(c, X + 12, Y + 2, 1, 1, '#69aedb');
  },
  crock: (c, X, Y) => {
    r(c, X + 3, Y + 14, 10, 1, 'rgba(0,0,0,.25)');
    r(c, X + 4, Y + 5, 8, 9, '#a0613a'); r(c, X + 3, Y + 7, 10, 5, '#a0613a'); r(c, X + 5, Y + 3, 6, 2, '#7d4a2b'); r(c, X + 4, Y + 2, 8, 1, '#c98a5a');
    r(c, X + 4, Y + 8, 1, 3, '#c98a5a'); r(c, X + 3, Y + 9, 10, 1, '#e8d9b5');
  },
  churn: (c, X, Y) => {
    r(c, X + 4, Y + 14, 8, 1, 'rgba(0,0,0,.25)');
    r(c, X + 4, Y + 5, 8, 9, '#94673d'); r(c, X + 4, Y + 7, 8, 1, '#5c371e'); r(c, X + 4, Y + 11, 8, 1, '#5c371e');
    r(c, X + 5, Y + 4, 6, 1, '#6e4626'); r(c, X + 7, Y, 2, 4, '#c9b68e'); r(c, X + 6, Y, 4, 1, '#c9b68e');
  },
  vat: (c, X, Y) => {
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)');
    r(c, X + 2, Y + 6, 12, 8, '#8d939a'); r(c, X + 2, Y + 6, 12, 1, '#c9ccd6'); r(c, X + 3, Y + 7, 10, 2, '#f4ead2');
    r(c, X + 1, Y + 9, 1, 3, '#6f757c'); r(c, X + 14, Y + 9, 1, 3, '#6f757c'); r(c, X + 4, Y + 12, 8, 1, '#6f757c');
  },
  brewbarrel: (c, X, Y) => { r(c, X + 3, Y + 3, 10, 12, '#8a5a32'); r(c, X + 2, Y + 6, 12, 6, '#8a5a32'); [5, 12].forEach((o) => r(c, X + 2, Y + o, 12, 1, '#5c371e')); r(c, X + 7, Y + 9, 2, 2, '#c9ccd6'); },
  eggpress: (c, X, Y) => { r(c, X + 3, Y + 8, 10, 7, '#c9ccd6'); r(c, X + 5, Y + 3, 6, 5, '#8d939a'); r(c, X + 6, Y + 1, 4, 2, '#f4ead2'); r(c, X + 6, Y + 10, 4, 3, '#fff8dc'); },
  loom: (c, X, Y) => { r(c, X + 2, Y + 3, 2, 12, '#8a5a32'); r(c, X + 12, Y + 3, 2, 12, '#8a5a32'); r(c, X + 2, Y + 3, 12, 2, '#a5753f'); for (let i = 0; i < 4; i++) r(c, X + 5 + i * 2, Y + 5, 1, 7, '#e8e0d0'); r(c, X + 4, Y + 11, 8, 2, '#a5753f'); },
  oilpress: (c, X, Y) => { r(c, X + 4, Y + 6, 8, 9, '#5f6870'); r(c, X + 7, Y + 1, 2, 5, '#3f4850'); r(c, X + 4, Y + 1, 8, 2, '#3f4850'); r(c, X + 6, Y + 10, 4, 3, '#e9c46a'); },
  beebox: (c, X, Y) => { r(c, X + 3, Y + 5, 10, 10, '#e9c46a'); r(c, X + 2, Y + 3, 12, 2, '#a5753f'); [8, 12].forEach((o) => r(c, X + 3, Y + o, 10, 1, '#c9a043')); r(c, X + 7, Y + 13, 2, 2, '#3f3226'); if (blink(300)) r(c, X + 13, Y + 2, 1, 1, '#2b211a'); },
  gemcopier: (c, X, Y) => { r(c, X + 3, Y + 10, 10, 5, '#5f6870'); r(c, X + 4, Y + 2, 8, 8, 'rgba(190,225,240,.55)'); r(c, X + 4, Y + 2, 8, 1, '#dfe3e8'); r(c, X + 7, Y + 5, 2, 3, '#b98ae0'); },
  dryer: (c, X, Y) => { r(c, X + 2, Y + 4, 12, 11, '#a5753f'); [6, 9, 12].forEach((o) => r(c, X + 3, Y + o, 10, 1, '#6e4626')); r(c, X + 4, Y + 7, 2, 2, '#e8862a'); r(c, X + 9, Y + 10, 2, 2, '#7a3f8f'); },
  mushroomlog: (c, X, Y) => { r(c, X + 1, Y + 9, 14, 6, '#6e4626'); r(c, X + 1, Y + 9, 2, 6, '#c9a06a'); r(c, X + 5, Y + 6, 4, 3, '#a0522d'); r(c, X + 6, Y + 8, 2, 1, '#efe6d2'); r(c, X + 10, Y + 7, 3, 2, '#a0522d'); },
  incubator: (c, X, Y, st) => {
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 2, Y + 7, 12, 7, '#a5753f'); r(c, X + 2, Y + 7, 12, 1, '#c9a06a');
    r(c, X + 4, Y + 3, 8, 5, 'rgba(200,225,240,.55)'); r(c, X + 4, Y + 3, 8, 1, '#dfe9f0');
    if (st?.item) { r(c, X + 6, Y + 5, 4, 3, st.item === 'mossegg' ? '#7fae5c' : st.item === 'duckegg' ? '#e6e8d8' : st.item === 'bigegg' ? '#e3d6c4' : '#f1e3c8'); }
    r(c, X + 11, Y + 9, 2, 2, blink(600) ? '#e8862a' : '#8a3a20');
  },
  silo: (c, X, Y) => {
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 3, Y - 6, 10, 20, '#b8b0a2'); r(c, X + 3, Y - 6, 2, 20, '#d4cdc0');
    r(c, X + 2, Y - 9, 12, 3, '#8a3a2a'); r(c, X + 4, Y - 11, 8, 2, '#a54a36'); [0, 5, 10].forEach((d) => r(c, X + 3, Y - 2 + d, 10, 1, '#958d80'));
    r(c, X + 6, Y + 9, 4, 5, '#6e4626');
  },
  smoker: (c, X, Y) => { r(c, X + 3, Y + 5, 10, 10, '#3f4850'); r(c, X + 5, Y + 8, 6, 4, '#2b211a'); r(c, X + 6, Y + 10, 4, 1, '#e8862a'); r(c, X + 7, Y, 2, 5, '#5f6870'); if (blink(500)) r(c, X + 6, Y - 2, 2, 2, 'rgba(220,220,220,.6)'); },
  furnace: (c, X, Y) => {
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 3, Y + 3, 10, 11, '#7d7a76'); r(c, X + 2, Y + 6, 12, 8, '#8d8a84');
    r(c, X + 5, Y + 8, 6, 5, '#2b211a'); r(c, X + 6, Y + 10, 4, 3, '#e8862a'); r(c, X + 7, Y + 11, 2, 1, '#e9c46a'); r(c, X + 6, Y, 4, 3, '#5f6870');
  },
  kiln: (c, X, Y) => {
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 3, Y + 5, 10, 9, '#a5543a'); r(c, X + 4, Y + 3, 8, 2, '#a5543a'); r(c, X + 7, Y, 2, 3, '#7d7a76');
    r(c, X + 5, Y + 9, 6, 4, '#2b211a'); r(c, X + 6, Y + 11, 4, 2, '#3f3226');
  },
  lightningrod: (c, X, Y) => {
    r(c, X + 4, Y + 13, 8, 2, '#5f6870'); r(c, X + 5, Y + 12, 6, 1, '#8d939a');
    r(c, X + 7, Y + 1, 2, 12, '#b8733e'); r(c, X + 7, Y, 2, 1, '#e9c46a'); r(c, X + 6, Y + 4, 4, 1, '#d99a5e');
    r(c, X + 9, Y + 5, 1, 6, '#69aedb');
  },
  recycler: (c, X, Y) => {   // v41's recycler, drawn as a crock until now: a grey grinder with a hopper, a green mark and a gear
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 3, Y + 1, 10, 2, '#8d939a'); r(c, X + 5, Y + 3, 6, 1, '#5f6870');
    r(c, X + 2, Y + 4, 12, 10, '#b8bec6'); r(c, X + 2, Y + 4, 12, 1, '#5f6870'); r(c, X + 2, Y + 13, 12, 1, '#3f4850');
    r(c, X + 4, Y + 6, 3, 3, '#7fcf6a'); r(c, X + 5, Y + 7, 1, 1, '#b0ec98'); r(c, X + 9, Y + 7, 4, 4, '#e9b44c'); r(c, X + 10, Y + 8, 2, 2, '#2b211a');
  },
  lantern: (c, X, Y) => {
    r(c, X + 7, Y + 6, 2, 9, '#3f3226'); r(c, X + 5, Y + 14, 6, 1, '#3f3226');
    r(c, X + 5, Y + 1, 6, 6, '#3f3226'); r(c, X + 6, Y + 2, 4, 4, '#ffd98a'); r(c, X + 4, Y, 8, 1, '#3f3226');
  },
  paperlantern: (c, X, Y) => {   // 137c: a paper lantern on a wooden frame and pole, red rims like the ones on the sea
    r(c, X + 7, Y + 8, 2, 7, '#6e4626'); r(c, X + 4, Y + 14, 8, 1, '#6e4626');
    r(c, X + 4, Y + 1, 8, 8, '#3f3226'); r(c, X + 5, Y + 2, 6, 6, '#f4e3a0'); r(c, X + 5, Y + 2, 6, 1, '#c0443a'); r(c, X + 5, Y + 7, 6, 1, '#c0443a');
    r(c, X + 6, Y + 4, 4, 2, '#fff0c0'); r(c, X + 7, Y, 2, 1, '#6e4626');
  },
};

// 145: keepsakes from special orders (data/orders.js MARK_DECOR).
Object.assign(PLACED_ART, {
  skep: (c, X, Y) => {   // a domed straw hive on a flat stone, a bee at the door
    r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)'); r(c, X + 3, Y + 12, 10, 2, '#8d8a84');
    r(c, X + 4, Y + 5, 8, 7, '#d9b25c'); r(c, X + 5, Y + 3, 6, 2, '#d9b25c'); r(c, X + 6, Y + 2, 4, 1, '#c99a42');
    [6, 8, 10].forEach((y) => r(c, X + 4, Y + y, 8, 1, '#b8873a')); r(c, X + 7, Y + 10, 2, 2, '#3f3226');
    if (blink(700)) r(c, X + 11, Y + 8, 1, 1, '#2b211a');
  },
  bench: (c, X, Y) => {   // a hardwood bench, side on
    r(c, X + 1, Y + 14, 14, 1, 'rgba(0,0,0,.25)'); r(c, X + 1, Y + 4, 14, 2, '#6e4626'); r(c, X + 1, Y + 4, 14, 1, '#8a5a32');
    r(c, X + 1, Y + 9, 14, 2, '#7a4a2a'); r(c, X + 1, Y + 9, 14, 1, '#a5753f'); r(c, X + 2, Y + 6, 2, 3, '#5c371e'); r(c, X + 12, Y + 6, 2, 3, '#5c371e');
    r(c, X + 2, Y + 11, 2, 3, '#5c371e'); r(c, X + 12, Y + 11, 2, 3, '#5c371e');
  },
  weathervane: (c, X, Y) => {   // an iron heron on a pole, with the four arms
    r(c, X + 5, Y + 14, 6, 1, '#3f4850'); r(c, X + 7, Y - 2, 2, 16, '#4a5058'); r(c, X + 3, Y + 6, 10, 1, '#4a5058'); r(c, X + 2, Y + 5, 1, 3, '#4a5058'); r(c, X + 13, Y + 5, 1, 3, '#4a5058');
    r(c, X + 5, Y - 5, 7, 2, '#5f6870'); r(c, X + 10, Y - 8, 2, 4, '#5f6870'); r(c, X + 11, Y - 8, 3, 1, '#5f6870'); r(c, X + 3, Y - 4, 3, 1, '#5f6870');
  },
  surveymap: (c, X, Y) => {   // a map on a stand: paper, seams in grey, finds in red
    r(c, X + 4, Y + 10, 1, 5, '#6e4626'); r(c, X + 11, Y + 10, 1, 5, '#6e4626'); r(c, X + 2, Y + 1, 12, 10, '#6e4626');
    r(c, X + 3, Y + 2, 10, 8, '#efe1bd'); r(c, X + 4, Y + 4, 6, 1, '#8d8a84'); r(c, X + 6, Y + 6, 6, 1, '#8d8a84'); r(c, X + 5, Y + 8, 4, 1, '#8d8a84');
    r(c, X + 9, Y + 3, 1, 1, '#c0443a'); r(c, X + 5, Y + 6, 1, 1, '#c0443a'); r(c, X + 10, Y + 8, 1, 1, '#c0443a');
  },
  stilllife: (c, X, Y) => {   // a painting of a fruit bowl on an easel
    r(c, X + 3, Y + 10, 1, 5, '#a5753f'); r(c, X + 12, Y + 10, 1, 5, '#a5753f'); r(c, X + 7, Y + 10, 2, 4, '#a5753f');
    r(c, X + 2, Y + 1, 12, 10, '#8a5a32'); r(c, X + 3, Y + 2, 10, 8, '#f4ead2'); r(c, X + 3, Y + 2, 10, 4, '#c9d8e0');
    r(c, X + 4, Y + 8, 8, 1, '#7a4a2a'); r(c, X + 5, Y + 6, 2, 2, '#c0443a'); r(c, X + 7, Y + 5, 2, 3, '#e9c46a'); r(c, X + 9, Y + 6, 2, 2, '#7a5aa8'); r(c, X + 8, Y + 4, 1, 1, '#5da34a');
  },
  modelboat: (c, X, Y) => {   // a little hull and sail on a stand
    r(c, X + 3, Y + 14, 10, 1, 'rgba(0,0,0,.25)'); r(c, X + 4, Y + 12, 8, 2, '#6e4626'); r(c, X + 7, Y + 10, 2, 2, '#5c371e');
    r(c, X + 2, Y + 8, 12, 2, '#3d6a8f'); r(c, X + 3, Y + 10, 10, 1, '#2a4a66'); r(c, X + 7, Y + 1, 1, 7, '#5c371e');
    r(c, X + 8, Y + 2, 4, 5, '#f4ead2'); r(c, X + 4, Y + 3, 3, 4, '#efe1bd');
  },
});

// 143: Aurel's statues of the guardians (data/valley.js STATUES): a stone plinth and the guardian's figure on it, carved
// in grey stone with one touch of its own colour (eyes, a gem). The figure may rise above its tile, as the silo does.
const STONE = { l: '#c9c4ba', m: '#9f9a90', d: '#6f6b64' };
const STATUE_FIG = {
  rootgnawer: (c, X, Y) => { r(c, X + 3, Y + 4, 10, 6, STONE.m); r(c, X + 4, Y + 3, 8, 2, STONE.l); r(c, X + 2, Y + 6, 2, 1, STONE.d); r(c, X + 12, Y + 6, 2, 1, STONE.d); r(c, X + 2, Y + 8, 2, 1, STONE.d); r(c, X + 12, Y + 8, 2, 1, STONE.d); r(c, X + 5, Y + 1, 2, 2, STONE.d); r(c, X + 9, Y + 1, 2, 2, STONE.d); r(c, X + 6, Y + 5, 1, 1, '#c0443a'); r(c, X + 9, Y + 5, 1, 1, '#c0443a'); },
  drownedregent: (c, X, Y) => { r(c, X + 5, Y - 2, 6, 11, STONE.m); r(c, X + 4, Y + 4, 8, 6, STONE.m); r(c, X + 5, Y - 4, 6, 2, STONE.l); r(c, X + 5, Y - 5, 1, 1, STONE.l); r(c, X + 7, Y - 5, 2, 1, STONE.l); r(c, X + 10, Y - 5, 1, 1, STONE.l); r(c, X + 6, Y, 1, 1, '#69aedb'); r(c, X + 9, Y, 1, 1, '#69aedb'); r(c, X + 5, Y - 2, 1, 11, STONE.l); },
  tombking: (c, X, Y) => { r(c, X + 5, Y - 1, 6, 10, STONE.m); r(c, X + 6, Y - 4, 4, 4, STONE.l); r(c, X + 5, Y - 6, 6, 2, '#d8b45a'); r(c, X + 6, Y - 7, 1, 1, '#d8b45a'); r(c, X + 9, Y - 7, 1, 1, '#d8b45a'); r(c, X + 7, Y - 3, 1, 1, STONE.d); r(c, X + 8, Y - 3, 1, 1, STONE.d); r(c, X + 12, Y - 4, 1, 13, STONE.d); r(c, X + 11, Y - 5, 3, 2, '#d8b45a'); },
  prismgolem: (c, X, Y) => { r(c, X + 4, Y, 8, 9, STONE.m); r(c, X + 2, Y + 2, 3, 6, STONE.d); r(c, X + 11, Y + 2, 3, 6, STONE.d); r(c, X + 5, Y - 3, 6, 4, STONE.l); r(c, X + 7, Y + 3, 2, 3, '#b48ae0'); r(c, X + 6, Y - 2, 1, 1, '#b48ae0'); r(c, X + 9, Y - 2, 1, 1, '#b48ae0'); },
  emberwyrm: (c, X, Y) => { r(c, X + 3, Y + 5, 10, 4, STONE.m); r(c, X + 9, Y - 1, 3, 7, STONE.m); r(c, X + 10, Y - 4, 4, 4, STONE.l); r(c, X + 3, Y + 3, 2, 3, STONE.d); r(c, X + 1, Y + 2, 3, 2, STONE.d); r(c, X + 12, Y - 3, 1, 1, '#e8862a'); r(c, X + 6, Y + 4, 2, 1, STONE.l); },
  boneabbot: (c, X, Y) => { r(c, X + 4, Y + 1, 8, 8, STONE.m); r(c, X + 5, Y - 3, 6, 5, STONE.m); r(c, X + 6, Y - 2, 4, 3, STONE.l); r(c, X + 7, Y - 1, 1, 1, STONE.d); r(c, X + 9, Y - 1, 1, 1, STONE.d); r(c, X + 2, Y - 4, 1, 13, STONE.d); r(c, X + 1, Y - 5, 3, 2, STONE.l); r(c, X + 7, Y + 3, 2, 4, '#7fae5c'); },
  rimehorn: (c, X, Y) => { r(c, X + 3, Y + 3, 10, 6, STONE.m); r(c, X + 5, Y - 1, 6, 5, STONE.l); r(c, X + 3, Y - 4, 2, 4, STONE.d); r(c, X + 11, Y - 4, 2, 4, STONE.d); r(c, X + 2, Y - 5, 2, 2, STONE.d); r(c, X + 12, Y - 5, 2, 2, STONE.d); r(c, X + 6, Y + 1, 1, 1, '#bfe0f2'); r(c, X + 9, Y + 1, 1, 1, '#bfe0f2'); },
  mossmother: (c, X, Y) => { r(c, X + 2, Y + 3, 12, 6, STONE.m); r(c, X + 3, Y, 10, 4, STONE.m); r(c, X + 5, Y - 2, 6, 2, STONE.l); r(c, X + 4, Y + 1, 3, 2, STONE.l); r(c, X + 6, Y + 3, 1, 1, STONE.d); r(c, X + 9, Y + 3, 1, 1, STONE.d); r(c, X + 3, Y + 7, 3, 2, '#7fae5c'); r(c, X + 11, Y + 5, 2, 2, '#7fae5c'); },
  thornback: (c, X, Y) => { r(c, X + 2, Y + 1, 11, 6, STONE.m); r(c, X + 3, Y, 8, 2, STONE.l); r(c, X + 11, Y + 2, 4, 5, STONE.l); r(c, X + 14, Y + 5, 1, 2, STONE.d); r(c, X + 12, Y + 3, 1, 1, '#a83a4a'); for (const i of [3, 6, 9]) r(c, X + i, Y - 3 + (i % 2), 1, 4, STONE.d); r(c, X + 3, Y + 7, 2, 2, STONE.d); r(c, X + 10, Y + 7, 2, 2, STONE.d); r(c, X + 5, Y + 1, 3, 1, '#7fae5c'); },
  gravewarden: (c, X, Y) => { r(c, X + 4, Y, 8, 9, STONE.m); r(c, X + 5, Y - 4, 6, 5, STONE.l); r(c, X + 4, Y - 5, 8, 2, STONE.d); r(c, X + 6, Y - 2, 1, 1, '#e9c46a'); r(c, X + 9, Y - 2, 1, 1, '#e9c46a'); r(c, X + 3, Y + 2, 10, 2, STONE.d); r(c, X + 12, Y - 3, 2, 12, STONE.d); },
};
function statueArt(c, X, Y, boss) {
  r(c, X + 2, Y + 14, 12, 1, 'rgba(0,0,0,.25)');
  r(c, X + 2, Y + 11, 12, 4, '#8d8a84'); r(c, X + 2, Y + 11, 12, 1, '#b8b4ac'); r(c, X + 3, Y + 13, 10, 1, '#6b6862');
  r(c, X + 4, Y + 9, 8, 2, '#a5a199');
  (STATUE_FIG[boss] || STATUE_FIG.gravewarden)(c, X, Y);
}
for (const k of Object.keys(STATUE_FIG)) PLACED_ART[`statue_${k}`] = (c, X, Y) => statueArt(c, X, Y, k);

export const PLACED_KINDS = Object.keys(PLACED_ART);   // for tests/asset-coverage.test.mjs

// v84: what changes on a placed object (blinks, the incubator's egg), drawn in code over its sheet frame.
const PLACED_LIVE = {
  skep: (c, X, Y) => { if (blink(700)) r(c, X + 12, Y + 6, 1, 1, '#2b211a'); },   // 145: a bee comes to look
  beebox: (c, X, Y) => { if (blink(300)) r(c, X + 13, Y + 2, 1, 1, '#2b211a'); },
  smoker: (c, X, Y) => { if (blink(500)) r(c, X + 6, Y - 2, 2, 2, 'rgba(220,220,220,.6)'); },
  incubator: (c, X, Y, st) => {
    if (st?.item) r(c, X + 6, Y + 5, 4, 3, st.item === 'mossegg' ? '#7fae5c' : st.item === 'duckegg' ? '#e6e8d8' : st.item === 'bigegg' ? '#e3d6c4' : '#f1e3c8');
    if (blink(600)) r(c, X + 11, Y + 9, 2, 2, '#e8862a');
  },
};

// v302: a machine at work shows it: jars, vats and barrels bubble, the furnace and kiln flicker in their mouths and
// smoke, the mushroom log sheds spores, the rest steam. TOPS: where each machine's top is in its tile (measured from
// placed.png), so the effect rises from it.
const TOPS = { crock: [7, 3], churn: [7, 1], vat: [7, 4], furnace: [7, 2], kiln: [7, 2], brewbarrel: [7, 2], eggpress: [7, 2], loom: [7, 1], oilpress: [7, 2], gemcopier: [7, 2], dryer: [7, 1], mushroomlog: [6, 4], seedmaker: [7, 0], slimepress: [7, 1], recycler: [7, 2] };
const WORK_FX = { crock: 'bubbles', vat: 'bubbles', brewbarrel: 'bubbles', furnace: 'fire', kiln: 'fire', mushroomlog: 'spores' };
const puff = (c, x, y, s, rgb, a) => { c.fillStyle = `rgba(${rgb},${a.toFixed(2)})`; c.fillRect(x - (s >> 1), y - (s >> 1), s, s); };
function workingFx(c, X, Y, kind) {
  const [tx, ty] = TOPS[kind] || [7, 2], t = performance.now() / 1000, seed = ((X * 7 + Y * 3) % 10) / 10, fx = WORK_FX[kind] || 'steam';
  if (fx === 'fire') {   // the fire in its mouth, smoke from its chimney
    const f = Math.floor(t * 10 + seed * 10) % 3;
    r(c, X + 6, Y + 10, 4, 2, ['#e8862a', '#ffd46a', '#d9644a'][f]); r(c, X + 7 + (f === 2 ? 1 : 0), Y + 9, 2, 1, f === 1 ? '#fff3c4' : '#ffd46a');
    for (let i = 0; i < 3; i++) { const k = (t * 0.5 + seed + i / 3) % 1; puff(c, X + tx + Math.round(Math.sin(t + i) + k * 3), Y + ty - 1 - Math.round(k * 12), 1 + Math.round(k * 3), '150,146,142', 0.6 * (1 - k)); }
    return;
  }
  if (fx === 'bubbles') {   // little bubbles rising and popping over the lid
    for (let i = 0; i < 3; i++) { const k = (t * 0.8 + seed + i / 3) % 1; r(c, X + tx - 2 + i * 2, Y + ty - 1 - Math.round(k * 6), 1, 1, k > 0.85 ? 'rgba(255,255,255,.35)' : 'rgba(236,244,236,.8)'); }
    return;
  }
  if (fx === 'spores') {   // motes drifting up off the log
    for (let i = 0; i < 3; i++) { const k = (t * 0.35 + seed + i / 3) % 1; r(c, X + 3 + i * 4 + Math.round(Math.sin(t * 2 + i) * 1.5), Y + ty - Math.round(k * 9), 1, 1, `rgba(230,214,140,${(0.8 * (1 - k)).toFixed(2)})`); }
    return;
  }
  for (let i = 0; i < 2; i++) { const k = (t * 0.6 + seed + i / 2) % 1; puff(c, X + tx + Math.round(Math.sin(t * 1.5 + i * 3) * 1.5), Y + ty - 1 - Math.round(k * 10), 1 + Math.round(k * 3), '240,240,236', 0.55 * (1 - k)); }   // steam
}

export function drawPlaced(c, X, Y, kind, state) {
  const P = PLACED_SHEET, i = P.order.indexOf(kind);
  if (i >= 0 && ready(P.sheet)) {   // v84: from the placed sheet once it has loaded
    c.drawImage(sheet(P.sheet).img, i * P.w, 0, P.w, P.h, X + P.origin[0], Y + P.origin[1], P.w, P.h);
    PLACED_LIVE[kind]?.(c, X, Y, state);
  } else (PLACED_ART[kind] || PLACED_ART.crock)(c, X, Y, state);
  if (state?.item && state.nights > 0) { r(c, X + 12, Y + 1, 3, 3, '#e9b44c'); workingFx(c, X, Y, kind); }   // working (v302: and shows it)
  if (state?.item && state.nights <= 0 && blink(400, 2)) { r(c, X + 11, Y, 4, 4, '#fffbe8'); r(c, X + 12, Y + 1, 2, 2, '#86b86a'); }   // ready
}

// A soft glow around lanterns after dark.
// v93: from the glow sheet (at full strength, drawn see-through by a) once it has loaded, else drawn in code.
export function drawGlow(c, X, Y, a) {
  const G = GLOW_SHEET;
  if (!ready(G.sheet)) return glowArt(c, X, Y, a);
  const was = c.globalAlpha;
  c.globalAlpha = was * a; c.drawImage(sheet(G.sheet).img, X + G.origin[0], Y + G.origin[1]); c.globalAlpha = was;
}
function glowArt(c, X, Y, a) {
  const g = c.createRadialGradient(X + 8, Y + 4, 2, X + 8, Y + 4, 26);
  g.addColorStop(0, `rgba(255,217,138,${a})`); g.addColorStop(1, 'rgba(255,217,138,0)');
  c.fillStyle = g; c.fillRect(X - 20, Y - 22, 56, 52);
}

// Festival bunting over the village square.
export function drawBunting(c, x0, x1, y, colors) {
  for (let x = x0; x < x1; x++) r(c, x, y + Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 4), 1, 1, '#3f3226');
  for (let x = x0 + 4, i = 0; x < x1 - 4; x += 8, i++) {
    const yy = y + Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 4) + 1;
    drawFlag(c, x, yy, colors[i % colors.length]);
  }
}
// v93: one flag at its spot on the rope, from the bunting sheet tinted to col once it has loaded, else drawn in code.
export function drawFlag(c, x, y, col) {
  const B = BUNTING_SHEET;
  if (!ready(B.sheet)) { r(c, x - 2, y, 5, 2, col); r(c, x - 1, y + 2, 3, 1, col); r(c, x, y + 3, 1, 1, col); return; }
  frame(c, tinted(B.sheet, B.layers, [['main', col]], B.size), 0, B.size, x + B.origin[0], y + B.origin[1]);
}

// phase: 0 at rest, 0..1 through a hop.
// v36: the Hollow's other monsters. t: a running clock for wing beats and legs.
// v80: from the monster sheet tinted to color once it has loaded (false until then: callers draw in code).
// f: the frame (v265), lift: px above the kind's rest height; lean (242): px the top of the body is ahead of its feet.
// v265 (87c1): the outline is its own band: a dark shade of the body (as drawn before), or the kind's lighter rim.
const LINE_HURT = '#5f5f5f';
const lines = new Map();
function lineOf(color) {
  let l = lines.get(color);
  if (!l) {
    const n = parseInt(color.slice(1), 16), d = (v) => Math.floor(v * 95 / 255).toString(16).padStart(2, '0');
    lines.set(color, l = `#${d(n >> 16)}${d((n >> 8) & 255)}${d(n & 255)}`);
  }
  return l;
}
// 186c: a full-colour shape's outline (its line band, white) in the ramp's outline tone of its colour, as people's are.
const FULL_SHAPES = new Set(MONSTER_FULL);
const outlineOf = (color) => { const [r, g, b] = ramp(color)[105]; return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`; };
function sheetMonster(c, px, py, kind, color, hurt, f, lift, flip = false, lean = 0) {
  const M = MONSTERS, k = M.kinds[kind];
  if (!k || !ready(M.sheet)) return false;
  const x = Math.round(px), base = Math.round(py), shape = k.shape || kind;   // v228: kinds sharing a shape
  const layers = [[`${shape}.body`, hurt ? '#ffffff' : color]];
  if (k.glow) layers.push([`${shape}.glow`, hurt ? '#ffffff' : k.glow]);
  const line = hurt ? LINE_HURT : k.rim || (FULL_SHAPES.has(shape) ? outlineOf(color) : lineOf(color));   // 186c: a full-colour shape's own outline tone
  layers.push([`${shape}.line`, line], [`${shape}.ink`, null]);   // v265: the outline
  const src = tinted(M.sheet, M.layers, layers, M.size);
  const put = () => leaning(c, src, f, M.size, x + M.origin[0], base + M.origin[1] - lift, lean, MONSTER_ART[shape].top);
  if (!flip) put();
  else { c.save(); c.translate(x * 2, 0); c.scale(-1, 1); put(); c.restore(); }   // v228: facing left
  return true;
}

// 242: a frame whose body leans: rows from `top` (the drawing's own) down to the feet slide sideways by whole pixels, all
// of lean at the top and none at the feet, so any drawing leans without being painted that way.
export function leanSlices(size, top, lean) {
  const out = [];
  for (let y = 0; y < size; y++) {
    const dx = Math.round(lean * Math.min(1, (size - 1 - y) / Math.max(1, size - 1 - top))) || 0, last = out.at(-1);
    if (last?.dx === dx) last.h++; else out.push({ y, h: 1, dx });
  }
  return out;
}
function leaning(c, src, f, size, x, y, lean, top) {
  if (Math.abs(lean) < 0.5) return frame(c, src, f, size, x, y);
  for (const s of leanSlices(size, top, lean)) c.drawImage(src, f * size, s.y, size, s.h, x + s.dx, y + s.y, size, s.h);
}

// v232: a cooldown bar under a farmer's feet (farmer two's weapon special), k from 1 (just used) to 0 (ready).
export function drawCooldownBar(c, px, py, k) {
  const w = 12, x = Math.round(px) - w / 2, y = Math.round(py) + 2;
  r(c, x - 1, y - 1, w + 2, 4, 'rgba(28,23,18,.75)');
  r(c, x, y, Math.max(1, Math.round(w * Math.min(1, k))), 2, '#e9c46a');
}

// v228: two little stars circling over a dazed monster.
export function drawDazed(c, px, py, t) {
  for (let i = 0; i < 2; i++) {
    const a = t * 6 + i * Math.PI, x = Math.round(px + Math.cos(a) * 5), y = Math.round(py + Math.sin(a) * 2);
    r(c, x, y - 1, 1, 3, '#ffe08a'); r(c, x - 1, y, 3, 1, '#ffe08a');
  }
}

// v253 (85d1): a burrower under the floor: a low heap of churned earth with a crumb or two jumping off it.
// v254: lava: a glowing ripple with sparks for the lava lurker.
// v267 (88b): lighter earth so the mound reads on the Hollow's dark floor; shell: [colour, rim] of a creature whose
// back shows through the top (the burrow beetle).
const MOUND = { earth: ['#7a6040', '#957650', '#c0a070'], lava: ['#8a2a22', '#e9862a', '#ffd98a'] };
export function drawMound(c, px, py, t, look = 'earth', shell = null) {
  const x = Math.round(px), base = Math.round(py), f = Math.floor(t * 6) % 2, [lo, mid, hi] = MOUND[look] || MOUND.earth;
  r(c, x - 6, base - 3, 12, 2, lo); r(c, x - 4, base - 5, 8, 2, mid); r(c, x - 2, base - 6, 4, 1, hi);
  if (shell) { r(c, x - 3, base - 7, 6, 1, shell[1]); r(c, x - 3, base - 6, 6, 1, shell[0]); r(c, x - 4, base - 6, 1, 1, shell[1]); r(c, x + 3, base - 6, 1, 1, shell[1]); }
  r(c, x - 4 + f * 6, base - 7 - f, 1, 1, mid); r(c, x + 2 - f * 5, base - 8 + f, 1, 1, look === 'lava' ? hi : lo);
}

// v255 (85e1): a spitter's glob in flight: a small glowing ball with a bright core.
export function drawShot(c, px, py, color) {
  const x = Math.round(px), y = Math.round(py);
  r(c, x - 2, y - 1, 4, 2, color); r(c, x - 1, y - 2, 2, 4, color); r(c, x - 1, y - 1, 1, 1, '#ffffff');
}

// v269 (87c3): a soft round light, pulsing slowly: three see-through discs.
function halo(c, px, py, color, t) {
  const p = 0.75 + Math.sin(t * 3) * 0.25;
  c.save(); c.fillStyle = color;
  for (const [rad, a] of [[11, 0.07], [7, 0.1], [4, 0.14]]) { c.globalAlpha = a * p; c.beginPath(); c.arc(Math.round(px), Math.round(py), rad, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
// v228: flip faces it left (chargers face the way they go). Until the sheet loads (or if it never does) a kind is
// drawn in code: v349, the drawing its sheet entry names (data/sprites.js MONSTERS.kinds code, CODE_ART below).
// 242: pose: how a creature with a gait stands (systems/gait.js pose()): its frame follows the ground it covers, not t.
export function drawMonster(c, px, py, kind, color, hurt, t, flip = false, pose = null) {
  const k = MONSTERS.kinds[kind] || {}, n = MONSTER_ART[k.shape || kind]?.frames || 1, nth = (of) => (pose && pose.cycle !== null ? Math.floor(pose.cycle * of) : Math.floor(t * 8) % of), rise = Math.round(pose?.rise || 0);   // 243: rise, px above its usual height
  if (k.halo) halo(c, px, py - 12 + (k.bob ? -Math.round(Math.sin(t * k.bob) * 2) : 0), k.halo, t);   // v269: the firefly moth's light
  if (sheetMonster(c, px, py, kind, color, hurt, nth(n), (k.bob ? -Math.round(Math.sin(t * k.bob) * 2) : 0) + rise, flip, pose?.lean || 0)) return;
  (CODE_ART[k.code] || CODE_ART.serpent)({ c, px, py: py - rise, x: Math.round(px), base: Math.round(py) - rise, color, col: hurt ? '#ffffff' : color, hurt, t, f: nth(4) % 2, flip, k });
}
// v349: the creatures drawn in code, by name (a kind's sheet entry names its own in `code`). Each gets
// { c, px, py, x, base (rounded px, py), color, col (white while hurt), hurt, t, f (the two-step frame), flip, k (its sheet entry) }.
export const CODE_ART = {
  slime: ({ c, px, py, color, hurt }) => drawSlime(c, px, py, color, hurt, 0),   // v256: splitting slimes
  charger: ({ c, x, base, col, f, flip }) => {   // v228: a charger: a low body, a head the way it faces
    const s = flip ? -1 : 1;
    r(c, x - 6, base - 8, 12, 6, col); r(c, x + (s > 0 ? 4 : -8), base - 9, 4, 5, col);
    r(c, x + (s > 0 ? 6 : -7), base - 8, 1, 1, '#2b211a'); r(c, x - 5 + f, base - 2, 2, 2, '#2b211a'); r(c, x + 3 - f, base - 2, 2, 2, '#2b211a');
  },
  crabrock: ({ c, x, base, col }) => {   // v253: a mimic asleep, a plain grey rock
    r(c, x - 6, base - 8, 12, 7, col); r(c, x - 4, base - 10, 8, 2, col); r(c, x - 3, base - 9, 3, 1, 'rgba(255,255,255,.35)');
  },
  crab: ({ c, x, base, col, f }) => {   // v253: a pebble crab awake, a shell on legs with two claws
    r(c, x - 5, base - 9, 10, 6, col); r(c, x - 8, base - 7 - f, 3, 3, col); r(c, x + 5, base - 7 - (1 - f), 3, 3, col);
    r(c, x - 2, base - 10, 1, 1, '#2b211a'); r(c, x + 1, base - 10, 1, 1, '#2b211a'); [-5, -2, 1, 4].forEach((lx, i) => r(c, x + lx, base - 3 + ((i + f) % 2), 1, 2, '#2b211a'));
  },
  mole: ({ c, x, base, col, f }) => {   // v253: a burrow mole up out of its hole
    r(c, x - 5, base - 3, 10, 2, '#5a4632'); r(c, x - 4, base - 11, 8, 8, col);
    r(c, x - 2, base - 9, 1, 1, '#2b211a'); r(c, x + 1, base - 9, 1, 1, '#2b211a'); r(c, x - 1, base - 7, 2, 1, '#e2707a'); r(c, x - 6, base - 6 + f, 2, 2, '#e8d0b0'); r(c, x + 4, base - 6 + (1 - f), 2, 2, '#e8d0b0');
  },
  wisp: ({ c, x, base, col, hurt, t, f, k }) => {   // v257: a lantern wisp, a pale drifting flame with a bright heart
    const y = base - 14 + Math.round(Math.sin(t * 3) * 1);
    r(c, x - 4, y, 8, 8, col); r(c, x - 3, y - 2, 6, 2, col); r(c, x - 1, y - 4 + f, 2, 2, col);
    r(c, x - 2, y + 2, 4, 4, hurt ? '#ffffff' : k.glow || '#ffe08a'); r(c, x - 3, y + 8, 2, 2 - f, col); r(c, x + 1, y + 8, 2, 1 + f, col);
  },
  shell: ({ c, x, base, col, f }) => {   // v257: a shellback, a low domed shell on stubby legs
    r(c, x - 7, base - 8, 14, 6, col); r(c, x - 5, base - 10, 10, 2, col);
    r(c, x - 4, base - 9, 8, 1, 'rgba(255,255,255,.25)'); r(c, x + 6, base - 6, 3, 3, col); r(c, x + 7, base - 5, 1, 1, '#1c1712');
    [-6, -2, 2].forEach((lx, i) => r(c, x + lx, base - 2 + ((i + f) % 2), 2, 2, '#2b211a'));
  },
  spitter: ({ c, x, base, col, hurt, f, k }) => {   // v255: a hooded spitter with a glowing mouth
    r(c, x - 5, base - 12, 10, 10, col); r(c, x - 3, base - 14, 6, 2, col);
    r(c, x - 2, base - 10, 1, 1, '#1c1712'); r(c, x + 1, base - 10, 1, 1, '#1c1712'); r(c, x - 1, base - 7 - f, 2, 2 + f, hurt ? '#ffffff' : k.glow || '#e9862a');
  },
  lurker: ({ c, x, base, col, f }) => {   // v254: a lava lurker, a red head up out of a glowing pool
    r(c, x - 6, base - 3, 12, 3, '#e9862a'); r(c, x - 4, base - 2, 8, 1, '#ffd98a'); r(c, x - 3, base - 11, 6, 8, col); r(c, x - 4, base - 9, 8, 4, col);
    r(c, x - 2, base - 9, 1, 1, '#ffd98a'); r(c, x + 1, base - 9, 1, 1, '#ffd98a'); r(c, x - 1, base - 6 + f, 2, 1, '#2b211a');
  },
  puff: ({ c, x, base, col, t, f }) => {   // v253: a soot puff, a little ball of smoke with two bright eyes
    const y = base - 10 + Math.round(Math.sin(t * 7) * 2);
    r(c, x - 3, y, 6, 5, col); r(c, x - 4, y + 1, 8, 3, col); r(c, x - 1 - f, y - 1, 2, 1, col);
    r(c, x - 2, y + 2, 1, 1, '#f0cc6a'); r(c, x + 1, y + 2, 1, 1, '#f0cc6a');
  },
  mite: ({ c, x, base, col, f }) => {
    r(c, x - 4, base - 6, 8, 5, col); r(c, x - 3, base - 7, 6, 1, col);
    [-4, -1, 2].forEach((lx, i) => r(c, x + lx, base - 1 - ((i + f) % 2), 2, 1, '#2b211a')); r(c, x + 2, base - 5, 1, 1, '#e9c46a');
  },
  bat: ({ c, x, base, col, t, f }) => {
    const y = base - 14 + Math.round(Math.sin(t * 6) * 2);
    r(c, x - 2, y, 4, 4, col);
    if (f) { r(c, x - 7, y, 5, 2, col); r(c, x + 2, y, 5, 2, col); } else { r(c, x - 6, y + 2, 4, 2, col); r(c, x + 2, y + 2, 4, 2, col); }
    r(c, x - 1, y + 1, 1, 1, '#e2707a'); r(c, x + 1, y + 1, 1, 1, '#e2707a');
  },
  skeleton: ({ c, x, base, col, f }) => {
    r(c, x - 3, base - 16, 6, 5, col); r(c, x - 2, base - 14, 1, 1, '#2b211a'); r(c, x + 1, base - 14, 1, 1, '#2b211a');
    r(c, x - 1, base - 11, 2, 6, col); [-4, -3, 2, 3].forEach((lx) => r(c, x + lx - 0.5, base - 10, 1, 1, col)); r(c, x - 3, base - 9, 6, 1, col);
    r(c, x - 2 - f, base - 5, 1, 5, col); r(c, x + 1 + f, base - 5, 1, 5, col);
  },
  wraith: ({ c, x, base, col, t, f }) => {   // v38: a sand wraith, wrapped and swaying
    const sw = Math.round(Math.sin(t * 3));
    r(c, x - 3 + sw, base - 16, 6, 6, col); r(c, x - 4, base - 10, 8, 9, col);
    for (let i = 0; i < 4; i++) r(c, x - 4, base - 14 + i * 3, 8, 1, 'rgba(0,0,0,.18)');
    r(c, x - 2 + sw, base - 13, 1, 1, '#e9862a'); r(c, x + 1 + sw, base - 13, 1, 1, '#e9862a'); r(c, x - 3 - f, base - 2, 2, 2, col); r(c, x + 1 + f, base - 2, 2, 2, col);
  },
  rex: ({ c, x, base, col, t, f }) => {   // v38: a scorch rex, a small winged lizard
    const y = base - 13 + Math.round(Math.sin(t * 5) * 2);
    r(c, x - 4, y, 9, 5, col); r(c, x + 4, y - 2, 4, 4, col); r(c, x + 6, y - 1, 1, 1, '#e9c46a');
    r(c, x - 7, y + 2, 3, 2, col); if (f) { r(c, x - 3, y - 4, 6, 3, '#e9862a'); } else { r(c, x - 3, y + 4, 6, 2, '#e9862a'); }
  },
  sprite: ({ c, x, base, col, hurt, t, f }) => {   // v39: a magma sprite, a flickering ember with wings
    const y = base - 14 + Math.round(Math.sin(t * 7) * 2);
    r(c, x - 3, y, 6, 6, col); r(c, x - 2, y + 1, 4, 4, hurt ? '#ffffff' : '#ffd98a');
    if (f) { r(c, x - 7, y + 1, 4, 2, '#c8352f'); r(c, x + 3, y + 1, 4, 2, '#c8352f'); } else { r(c, x - 6, y + 3, 3, 2, '#c8352f'); r(c, x + 3, y + 3, 3, 2, '#c8352f'); }
  },
  golem: ({ c, x, base, col, hurt, f }) => {   // v39: an ember golem, a slow heap of basalt with a glowing core
    r(c, x - 5, base - 15, 10, 13, col); r(c, x - 7, base - 12, 2, 6, col); r(c, x + 5, base - 12, 2, 6, col);
    r(c, x - 2, base - 10, 4, 3, hurt ? '#ffffff' : '#e9862a'); r(c, x - 3, base - 14, 2, 1, '#ffd98a'); r(c, x + 1, base - 14, 2, 1, '#ffd98a');
    r(c, x - 4 - f, base - 2, 3, 2, col); r(c, x + 1 + f, base - 2, 3, 2, col);
  },
  serpent: ({ c, x, base, col, t }) => {
    const y = base - 12 + Math.round(Math.sin(t * 3) * 2);
    for (let i = 0; i < 5; i++) r(c, x - 8 + i * 3, y + Math.round(Math.sin(t * 6 + i) * 2), 4, 4, col);
    r(c, x + 7, y - 1, 4, 4, col); r(c, x + 9, y, 1, 1, '#e9c46a');
  },
};

// v265: kind: the slime's or a splitting slime's own bands (the moss slime's moss cap). Frames: resting, landing
// (the last fifth of a hop), taking off (the first fifth), mid-hop.
export function drawSlime(c, px, py, color, hurt, phase, kind = 'slime') {
  const lift = Math.round(Math.sin(phase * Math.PI) * 3), x = Math.round(px) - 5, base = Math.round(py);
  if (sheetMonster(c, px, py, kind, color, hurt, !phase ? 0 : phase > 0.8 ? 1 : phase < 0.2 ? 2 : 3, lift)) return;
  const y = base - 8 - lift, col = hurt ? '#ffffff' : color;
  r(c, x + 2, y, 6, 1, col); r(c, x + 1, y + 1, 8, 1, col); r(c, x, y + 2, 10, 5, col);
  r(c, x + 2, y + 1, 2, 2, 'rgba(255,255,255,.45)');
  r(c, x + 3, y + 3, 1, 2, '#1c1712'); r(c, x + 6, y + 3, 1, 2, '#1c1712');
}

// v74: the tool itself and its chips are drawn by render/animation.js; this keeps the water and seed overlay.
export function drawSwing(c, s) {
  const X = s.tx * T, Y = s.ty * T, k = 1 - s.t / 0.3;
  if (s.kind === 'can') { for (let i = 0; i < 5; i++) r(c, X + 2 + i * 3, Y + 2 + ((k * 10 + i * 3) % 11), 1, 2, '#9fd3f2'); }
  else if (s.kind === 'seed') r(c, X + 7, Y + 4 + k * 6, 2, 2, '#e3cf8a');
}

// Fruit trees. stage 0 to 3 while growing, 4 mature; bare in winter outdoors. The canopy reaches a tile up.
const FRUIT_SPOTS = [[1, -6], [10, -8], [5, 0]];
// v198: a fruit hanging in the canopy: a 3x3 fruit with a stalk, a shine on its upper left and a shaded bottom.
function hangFruit(c, x, y, color) {
  r(c, x + 1, y - 1, 1, 1, '#4e3420'); r(c, x, y, 3, 3, color);
  r(c, x, y + 2, 3, 1, 'rgba(0,0,0,.22)'); r(c, x + 2, y + 1, 1, 1, 'rgba(0,0,0,.12)'); r(c, x, y, 1, 1, 'rgba(255,255,255,.5)');
}
export function drawFruitTree(c, X, Y, fruit, stage, count, bare) {
  const cx = X + 8, trunk = '#7a5a3a', S = TREES_SHEET;
  if (ready(S.sheet)) {   // v82: from the tree sheet tinted to the leaf colour once it has loaded
    const f = bare && stage >= 3 ? S.bare : stage;
    c.drawImage(tinted(S.sheet, S.layers, [['leaf', fruit.leaf], ['ink', null]], S.h), f * S.w, 0, S.w, S.h, X + S.origin[0], Y + S.origin[1], S.w, S.h);
    if (f === 4) FRUIT_SPOTS.slice(0, count).forEach(([a, b]) => hangFruit(c, X + a, Y + b, fruit.color));
    return;
  }
  if (stage === 0) { r(c, cx, Y + 8, 1, 6, trunk); r(c, cx - 3, Y + 8, 3, 2, fruit.leaf); r(c, cx + 1, Y + 6, 3, 2, fruit.leaf); return; }
  if (stage === 1) { r(c, cx, Y + 6, 1, 8, trunk); r(c, cx - 3, Y + 2, 7, 5, fruit.leaf); r(c, cx - 2, Y + 1, 5, 1, fruit.leaf); return; }
  if (stage === 2) { r(c, cx - 1, Y + 6, 2, 8, trunk); r(c, cx - 5, Y - 2, 10, 8, fruit.leaf); r(c, cx - 4, Y - 3, 8, 1, fruit.leaf); r(c, cx - 4, Y - 1, 3, 2, 'rgba(255,255,255,.15)'); return; }
  r(c, cx - 1, Y + 4, 3, 10, trunk); r(c, cx - 2, Y + 12, 5, 2, trunk);
  if (bare) {
    r(c, cx - 6, Y - 2, 13, 1, trunk); r(c, cx - 6, Y - 6, 1, 4, trunk); r(c, cx + 6, Y - 7, 1, 5, trunk); r(c, cx, Y - 9, 1, 13, trunk);
    r(c, cx - 4, Y - 7, 9, 1, '#f4f8fb');
    return;
  }
  const w = stage === 3 ? 14 : 18, h = stage === 3 ? 11 : 15, top = Y + 6 - h;
  r(c, cx - w / 2, top, w, h, fruit.leaf); r(c, cx - w / 2 + 2, top - 2, w - 4, 2, fruit.leaf); r(c, cx - w / 2 - 1, top + 3, w + 2, h - 6, fruit.leaf);
  r(c, cx - w / 2 + 2, top + 1, 4, 3, 'rgba(255,255,255,.15)'); r(c, cx + 2, top + h - 4, 5, 3, 'rgba(0,0,0,.12)');
  FRUIT_SPOTS.slice(0, stage === 4 ? count : 0).forEach(([a, b]) => { r(c, X + a, Y + b, 3, 3, fruit.color); r(c, X + a, Y + b, 1, 1, 'rgba(255,255,255,.45)'); });
}

// A giant crop over a 3x3 block; X, Y is its top-left tile.
export function drawGiant(c, X, Y, type) {
  const d = CROPS[type], cx = X + 24, G = GIANTS_SHEET;
  if (ready(G.sheet) && G.cols[d.shape] !== undefined) {   // v83: from the giant sheet tinted to the crop's colours
    const line = d.line || (d.shape === 'leafy' ? '#4f9440' : d.color);
    return frame(c, tinted(G.sheet, G.layers, [['fruit', d.color], ['line', line], ['ink', null]], G.size), G.cols[d.shape], G.size, X, Y);
  }
  if (d.shape === 'pod') {
    r(c, cx - 1, Y + 6, 3, 38, '#4f9440');
    [[-18, 8], [4, 4], [-14, 22], [6, 20], [-6, 32]].forEach(([a, b]) => { r(c, cx + a, Y + b, 13, 6, '#6fb552'); r(c, cx + a + 2, Y + b + 6, 9, 2, '#5da34a'); });
    [[-15, 14], [9, 10], [-10, 28], [10, 26]].forEach(([a, b]) => { r(c, cx + a, Y + b, 6, 13, d.color); r(c, cx + a, Y + b, 2, 4, 'rgba(255,255,255,.4)'); });
    return;
  }
  r(c, X + 5, Y + 12, 38, 30, d.color); r(c, X + 2, Y + 17, 44, 21, d.color); r(c, X + 9, Y + 9, 30, 3, d.color);
  if (d.shape === 'leafy') {
    r(c, X + 12, Y + 10, 24, 6, 'rgba(255,255,255,.28)');
    r(c, cx - 1, Y + 12, 2, 28, d.line || '#4f9440'); r(c, X + 10, Y + 22, 10, 2, d.line || '#4f9440'); r(c, X + 28, Y + 26, 10, 2, d.line || '#4f9440');
    return;
  }
  [-12, -4, 4, 12].forEach((o) => r(c, cx + o, Y + 11, 2, 30, d.line));
  r(c, X + 8, Y + 15, 6, 6, 'rgba(255,255,255,.3)');
  r(c, cx - 2, Y + 4, 4, 6, '#5d7a2e'); r(c, cx + 2, Y + 2, 9, 4, '#6fb552');
}

// ---- Clearing (v19) ----
const DEBRIS_ART = {
  // v28: a tuft of grass the animals graze; walkable, drawn on the ground.
  grass: (c, X, Y) => { [[2, 9], [4, 6], [6, 8], [8, 5], [10, 7], [12, 9], [13, 6]].forEach(([a, b]) => { r(c, X + a, Y + b, 1, 15 - b, '#4c9a3c'); r(c, X + a + 1, Y + b + 2, 1, 13 - b, '#6dbb4f'); }); r(c, X + 1, Y + 13, 14, 2, '#57a845'); },
  weeds: (c, X, Y) => { [[3, 8], [6, 5], [9, 7], [12, 9]].forEach(([a, b]) => { r(c, X + a, Y + b, 1, 15 - b, '#4f8f3a'); r(c, X + a - 1, Y + b + 1, 1, 2, '#6fae45'); r(c, X + a + 1, Y + b + 2, 1, 2, '#6fae45'); }); r(c, X + 2, Y + 13, 12, 2, '#5da34a'); },
  stone: (c, X, Y) => { r(c, X + 3, Y + 8, 10, 6, '#8d8a84'); r(c, X + 4, Y + 7, 7, 1, '#8d8a84'); r(c, X + 4, Y + 8, 4, 2, '#b5b1a8'); r(c, X + 3, Y + 13, 10, 1, '#6a6862'); },
  twig: (c, X, Y) => { for (let i = 0; i < 10; i++) r(c, X + 3 + i, Y + 12 - Math.floor(i / 2), 1, 2, '#7a5a3a'); r(c, X + 7, Y + 7, 1, 3, '#7a5a3a'); r(c, X + 6, Y + 6, 2, 1, '#5da34a'); },
  stump: (c, X, Y) => {
    r(c, X + 2, Y + 5, 12, 10, '#6e4626'); r(c, X, Y + 12, 16, 3, '#6e4626');
    r(c, X + 2, Y + 4, 12, 3, '#c9a06a'); r(c, X + 5, Y + 5, 6, 1, '#a07a4a'); r(c, X + 4, Y + 8, 1, 6, '#5c371e'); r(c, X + 10, Y + 8, 1, 5, '#5c371e');
  },
  copperrock: (c, X, Y) => { r(c, X + 2, Y + 6, 12, 8, '#8d8a84'); r(c, X + 3, Y + 5, 9, 1, '#8d8a84'); r(c, X + 4, Y + 8, 2, 2, '#d98a4a'); r(c, X + 9, Y + 7, 2, 2, '#d98a4a'); r(c, X + 7, Y + 11, 2, 1, '#e8a35e'); r(c, X + 2, Y + 13, 12, 1, '#6a6862'); },
  ironrock: (c, X, Y) => { r(c, X + 2, Y + 6, 12, 8, '#7d7a76'); r(c, X + 3, Y + 5, 9, 1, '#7d7a76'); r(c, X + 4, Y + 8, 2, 2, '#c9ccd6'); r(c, X + 9, Y + 7, 2, 2, '#e8ecf2'); r(c, X + 7, Y + 11, 2, 1, '#c9ccd6'); r(c, X + 2, Y + 13, 12, 1, '#5a5856'); },
  crate: (c, X, Y) => { r(c, X + 2, Y + 5, 12, 10, '#a5753f'); r(c, X + 2, Y + 5, 12, 1, '#c9955a'); r(c, X + 2, Y + 9, 12, 1, '#6e4626'); r(c, X + 7, Y + 5, 2, 10, '#6e4626'); r(c, X + 3, Y + 13, 3, 1, '#5fa8d3'); },
  alderstump: (c, X, Y) => { r(c, X + 4, Y + 9, 8, 6, '#7a5a3a'); r(c, X + 4, Y + 8, 8, 2, '#c9a06a'); r(c, X + 6, Y + 8, 4, 1, '#a07a4a');},
};
// v83: from the debris sheet once it has loaded, else drawn in code. v181: wash, the season's shift (SEASON_WASH).
export function drawDebris(c, X, Y, kind, wash) {
  const i = DEBRIS_SHEET.order.indexOf(kind);
  if (i >= 0 && ready(DEBRIS_SHEET.sheet)) return frame(c, wash ? recoloured(DEBRIS_SHEET.sheet, wash) : sheet(DEBRIS_SHEET.sheet).img, i, DEBRIS_SHEET.size, X, Y);
  (DEBRIS_ART[kind] || DEBRIS_ART.stone)(c, X, Y);
}

// A wild alder: stage 0 a cone, 1 to 3 young, 4 grown (a tall canopy reaching two tiles up).
// v91: from the alders sheet once it has loaded, else drawn in code.
export function drawAlder(c, X, Y, stage, bare, wash) {
  const A = ALDERS_SHEET;
  if (!ready(A.sheet)) return alderArt(c, X, Y, stage, bare, wash);
  c.drawImage(wash && !bare ? recoloured(A.sheet, wash) : sheet(A.sheet).img, (bare && stage ? A.bare + stage - 1 : stage) * A.w, 0, A.w, A.h, X + A.origin[0], Y + A.origin[1], A.w, A.h);
}
function alderArt(c, X, Y, stage, bare, wash) {
  const cx = X + 8, trunk = '#6b4a2b', leaf = wash?.to || '#2f6b3a', light = wash?.light || '#3f7f45';
  if (stage === 0) { r(c, cx - 2, Y + 11, 4, 3, '#8a5a32'); r(c, cx - 1, Y + 10, 2, 1, '#6e4626'); return; }
  if (stage < 4) {
    const h = 4 + stage * 3;
    r(c, cx, Y + 15 - h, 1, h, trunk);
    if (!bare) { r(c, cx - stage - 1, Y + 14 - h, stage * 2 + 3, stage + 3, leaf); r(c, cx - stage, Y + 13 - h, stage * 2 + 1, 1, light); }
    return;
  }
  r(c, cx - 2, Y - 2, 4, 17, trunk); r(c, cx - 4, Y + 13, 8, 2, trunk); r(c, cx + 1, Y + 2, 1, 10, '#5c371e');
  if (bare) { r(c, cx - 7, Y - 8, 1, 6, trunk); r(c, cx + 6, Y - 10, 1, 7, trunk); r(c, cx - 7, Y - 3, 14, 1, trunk); r(c, cx - 1, Y - 18, 2, 16, trunk); r(c, cx - 5, Y - 11, 10, 1, '#f4f8fb'); return; }
  r(c, cx - 7, Y - 20, 14, 22, leaf); r(c, cx - 9, Y - 14, 18, 13, leaf); r(c, cx - 4, Y - 24, 8, 4, leaf); r(c, cx - 5, Y - 21, 6, 4, light); r(c, cx - 8, Y - 12, 4, 3, light);
  r(c, cx + 2, Y - 6, 6, 4, 'rgba(0,0,0,.15)');
}

// n: [up, right, down, left] neighbours that join.
// v91: fences, gates and paths from the fences and fixtures sheets once they have loaded, else drawn in code.
export function drawFence(c, X, Y, col, n) {
  const F = FENCES_SHEET, m = n.reduce((a, j, i) => a | (j ? 1 << i : 0), 0);
  if (!ready(F.sheet)) return fenceArt(c, X, Y, col, n);
  c.drawImage(tinted(F.sheet, F.layers, [['main', col], ['ink', null]], F.h), m * F.w, 0, F.w, F.h, X + F.origin[0], Y + F.origin[1], F.w, F.h);
}
const fixture = (c, X, Y, key) => {
  const F = FIXTURES_SHEET, i = F.order.indexOf(key);
  if (i < 0 || !ready(F.sheet)) return false;
  frame(c, sheet(F.sheet).img, i, F.size, X, Y);
  return true;
};
function fenceArt(c, X, Y, col, n) {
  r(c, X + 6, Y + 2, 4, 12, col); r(c, X + 6, Y + 2, 4, 1, 'rgba(255,255,255,.3)'); r(c, X + 6, Y + 13, 4, 1, 'rgba(0,0,0,.3)');
  if (n[1]) { r(c, X + 10, Y + 5, 6, 2, col); r(c, X + 10, Y + 10, 6, 2, col); }
  if (n[3]) { r(c, X, Y + 5, 6, 2, col); r(c, X, Y + 10, 6, 2, col); }
  if (n[0]) r(c, X + 7, Y - 2, 2, 4, col);
  if (n[2]) r(c, X + 7, Y + 14, 2, 2, col);
}
export function drawGate(c, X, Y, open, across) {
  if (fixture(c, X, Y, `gate-${across ? 'across' : 'along'}${open ? '-open' : ''}`)) return;
  const col = '#a5753f', dark = '#6e4626';
  if (across) {
    r(c, X, Y + 3, 2, 11, dark); r(c, X + 14, Y + 3, 2, 11, dark);
    if (open) { r(c, X + 2, Y + 4, 3, 9, col); return; }
    r(c, X + 2, Y + 5, 12, 2, col); r(c, X + 2, Y + 10, 12, 2, col); r(c, X + 4, Y + 5, 1, 7, col); r(c, X + 11, Y + 5, 1, 7, col);
    return;
  }
  r(c, X + 6, Y, 4, 2, dark); r(c, X + 6, Y + 14, 4, 2, dark);
  if (open) { r(c, X + 6, Y + 2, 2, 3, col); return; }
  r(c, X + 7, Y + 2, 2, 12, col); r(c, X + 6, Y + 4, 4, 1, col); r(c, X + 6, Y + 11, 4, 1, col);
}
export function drawFloor(c, X, Y, kind, col) {
  if (fixture(c, X, Y, kind)) return;
  r(c, X, Y, 16, 16, col);
  if (kind === 'woodpath') { [0, 5, 10].forEach((o) => r(c, X, Y + o + 4, 16, 1, 'rgba(0,0,0,.18)')); r(c, X + 6, Y, 1, 4, 'rgba(0,0,0,.18)'); r(c, X + 11, Y + 5, 1, 5, 'rgba(0,0,0,.18)'); return; }
  r(c, X + 1, Y + 1, 6, 6, 'rgba(255,255,255,.15)'); r(c, X + 9, Y + 2, 6, 5, 'rgba(0,0,0,.08)'); r(c, X + 2, Y + 9, 5, 6, 'rgba(0,0,0,.08)'); r(c, X + 9, Y + 9, 6, 6, 'rgba(255,255,255,.12)');
  r(c, X + 8, Y, 1, 16, 'rgba(0,0,0,.15)'); r(c, X, Y + 8, 16, 1, 'rgba(0,0,0,.15)');
}

// ---- Pets and the horse (v23) ----
// look: [body, accent]. hat: a PET_HATS color or null.
// v79: from the pet sheet tinted to look once it has loaded (false until then: drawPet draws in code).
function sheetPet(c, px, py, kind, look, dir, moving, hat) {
  const P = PETS, spot = P.hat[kind];
  if (!spot || !ready(P.sheet)) return false;
  const [body, acc] = look, left = dir === 'left', bob = moving && Math.floor(performance.now() / 180) % 2 ? 1 : 0;
  const layers = [[`${kind}.body`, body], [`${kind}.acc`, acc]];
  if (kind === 'dog') layers.push(['dog.ear', acc === '#f4ead2' ? '#6e4626' : acc]);
  layers.push([`${kind}.ink`, null]);
  const x = Math.round(px) + P.origin[0], y = Math.round(py) + P.origin[1];
  frame(c, tinted(P.sheet, P.layers, layers, P.size), (left ? 2 : 0) + bob, P.size, x, y);
  if (hat) {
    const hx = x + (left ? P.size - 5 - spot[0] : spot[0]), hy = y + spot[1] - bob;
    r(c, hx, hy - 1, 5, 1, hat); r(c, hx + 1, hy - 3, 3, 2, hat);
  }
  return true;
}

export function drawPet(c, px, py, kind, look, dir, moving, hat) {
  if (sheetPet(c, px, py, kind, look, dir, moving, hat)) return;
  const left = dir === 'left', x = Math.round(px) - 6, base = Math.round(py), [body, acc] = look;
  const y = base - 9 - (moving && Math.floor(performance.now() / 180) % 2 ? 1 : 0);
  let hx, hy;
  if (kind === 'turtle') {
    r(c, x + 2, y + 4, 9, 4, body); r(c, x + 3, y + 3, 7, 1, body); r(c, x + 4, y + 5, 2, 1, acc); r(c, x + 7, y + 4, 2, 1, acc);
    [2, 9].forEach((lx) => r(c, x + lx, y + 8, 2, 1, '#8fae6a'));
    hx = left ? x - 1 : x + 11; hy = y + 5; r(c, hx, hy, 3, 3, '#8fae6a'); r(c, left ? hx : hx + 2, hy + 1, 1, 1, '#2b211a');
    hy -= 2;
  } else {
    const dog = kind === 'dog';
    r(c, x + 2, y + 4, 9, 4, body); r(c, x + 3, y + 7, 6, 1, acc);
    [3, 5, 8, 10].forEach((lx, i) => r(c, x + lx, y + 8, 1, 2 + (moving && i % 2 ? -1 : 0), body));
    r(c, left ? x + 11 : x, y + (dog ? 3 : 1), 1, dog ? 2 : 4, body);   // tail
    hx = left ? x - 1 : x + 8; hy = y;
    r(c, hx, hy + 1, 5, 4, body); r(c, left ? hx : hx + 3, hy + 3, 2, 2, acc);
    if (dog) { r(c, left ? hx + 3 : hx, hy + 1, 2, 3, acc === '#f4ead2' ? '#6e4626' : acc); }
    else { r(c, hx, hy, 1, 1, body); r(c, hx + 4, hy, 1, 1, body); }
    r(c, left ? hx + 1 : hx + 3, hy + 2, 1, 1, '#2b211a');
  }
  if (hat) { r(c, hx, hy - 1, 5, 1, hat); r(c, hx + 1, hy - 3, 3, 2, hat); }
}

export function drawHorse(c, px, py, dir, moving) {
  if (ready(HORSE.sheet)) {
    const f = (dir === 'left' ? 2 : 0) + (moving && Math.floor(performance.now() / 120) % 2 ? 1 : 0);
    return frame(c, sheet(HORSE.sheet).img, f, HORSE.size, Math.round(px) + HORSE.origin[0], Math.round(py) + HORSE.origin[1]);
  }
  const left = dir === 'left', x = Math.round(px) - 9, base = Math.round(py), step = moving ? Math.floor(performance.now() / 120) % 2 : 0;
  const y = base - 14, body = '#8a5a32', dark = '#5c371e';
  r(c, x + 3, y + 5, 12, 6, body); r(c, x + 4, y + 4, 10, 1, body);
  [4, 6, 12, 14].forEach((lx, i) => r(c, x + lx, y + 11, 1, 3 - (step && i % 2 ? 1 : 0), dark));
  const hx = left ? x - 1 : x + 14;
  r(c, hx, y, 4, 7, body); r(c, left ? hx : hx + 2, y + 5, 2, 2, dark); r(c, left ? hx + 1 : hx + 2, y + 2, 1, 1, '#2b211a');
  r(c, left ? hx + 3 : hx, y - 1, 1, 6, dark);   // mane
  r(c, left ? x + 15 : x + 2, y + 5, 1, 6, dark);   // tail
}

// ---- Furniture (v24): one tile each, colors [main, second] from data/furniture.js ----
const FURN_ART = {
  tv: (c, X, Y, a, b) => { r(c, X + 2, Y + 12, 12, 3, a); r(c, X + 2, Y + 3, 12, 9, '#2b211a'); r(c, X + 3, Y + 4, 10, 7, b); r(c, X + 4, Y + 5, 3, 1, '#a3bfd3'); r(c, X + 7, Y + 1, 1, 2, '#2b211a'); r(c, X + 9, Y, 1, 3, '#2b211a'); },
  chair: (c, X, Y, a, b) => { r(c, X + 4, Y + 2, 8, 7, b); r(c, X + 5, Y + 3, 6, 5, a); r(c, X + 3, Y + 8, 10, 3, a); r(c, X + 4, Y + 11, 1, 4, b); r(c, X + 11, Y + 11, 1, 4, b); },
  armchair: (c, X, Y, a, b) => { r(c, X + 2, Y + 2, 12, 7, b); r(c, X + 1, Y + 6, 3, 8, a); r(c, X + 12, Y + 6, 3, 8, a); r(c, X + 4, Y + 8, 8, 5, a); r(c, X + 3, Y + 3, 10, 4, a); },
  sofa: (c, X, Y, a, b) => { r(c, X, Y + 3, 16, 6, b); r(c, X, Y + 8, 16, 6, a); r(c, X + 1, Y + 4, 6, 4, a); r(c, X + 9, Y + 4, 6, 4, a); r(c, X + 7, Y + 9, 1, 4, b); },
  stool: (c, X, Y, a, b) => { r(c, X + 4, Y + 7, 8, 3, a); r(c, X + 5, Y + 10, 1, 5, b); r(c, X + 10, Y + 10, 1, 5, b); },
  table: (c, X, Y, a, b) => { r(c, X + 1, Y + 5, 14, 4, a); r(c, X + 1, Y + 5, 14, 1, 'rgba(255,255,255,.25)'); r(c, X + 2, Y + 9, 2, 6, b); r(c, X + 12, Y + 9, 2, 6, b); },
  roundtable: (c, X, Y, a, b) => { r(c, X + 2, Y + 5, 12, 5, a); r(c, X + 4, Y + 4, 8, 1, a); r(c, X + 7, Y + 10, 2, 5, b); r(c, X + 4, Y + 14, 8, 1, b); },
  desk: (c, X, Y, a, b) => { r(c, X + 1, Y + 4, 14, 4, a); r(c, X + 9, Y + 8, 5, 7, b); r(c, X + 2, Y + 8, 1, 7, b); r(c, X + 10, Y + 10, 3, 1, '#e9c46a'); r(c, X + 3, Y + 2, 4, 2, '#f4ead2'); },
  endtable: (c, X, Y, a, b) => { r(c, X + 4, Y + 6, 8, 3, a); r(c, X + 5, Y + 9, 6, 6, b); r(c, X + 7, Y + 11, 2, 1, '#e9c46a'); },
  tablelamp: (c, X, Y, a, b) => { r(c, X + 4, Y + 9, 8, 6, b); r(c, X + 7, Y + 6, 2, 3, '#3f3226'); r(c, X + 4, Y + 1, 8, 5, a); r(c, X + 5, Y + 2, 6, 3, '#fff3c4'); },
  floorlamp: (c, X, Y, a, b) => { r(c, X + 7, Y + 5, 2, 9, b); r(c, X + 5, Y + 14, 6, 1, b); r(c, X + 4, Y, 8, 5, a); r(c, X + 5, Y + 1, 6, 3, '#fff3c4'); },
  plant: (c, X, Y, a, b) => { r(c, X + 5, Y + 10, 6, 5, b); r(c, X + 3, Y + 4, 4, 6, a); r(c, X + 9, Y + 3, 4, 7, a); r(c, X + 6, Y + 2, 4, 8, a); },
  cactus: (c, X, Y, a, b) => { r(c, X + 5, Y + 11, 6, 4, b); r(c, X + 7, Y + 3, 3, 8, a); r(c, X + 4, Y + 6, 2, 3, a); r(c, X + 11, Y + 5, 2, 3, a); r(c, X + 8, Y + 2, 1, 1, '#e2707a'); },
  flowers: (c, X, Y, a, b) => { r(c, X + 5, Y + 10, 6, 5, b); r(c, X + 4, Y + 6, 8, 4, '#5da34a'); [[4, 4], [8, 3], [11, 5], [6, 6]].forEach(([p, q]) => r(c, X + p, Y + q, 2, 2, a)); },
  tallplant: (c, X, Y, a, b) => { r(c, X + 5, Y + 11, 6, 4, b); r(c, X + 7, Y + 4, 2, 7, '#5c371e'); r(c, X + 2, Y - 4, 12, 9, a); r(c, X + 4, Y - 6, 8, 2, a); },
  rug: (c, X, Y, a, b) => { r(c, X + 1, Y + 2, 14, 12, a); r(c, X + 3, Y + 4, 10, 8, b); r(c, X + 5, Y + 6, 6, 4, a); },
  roundrug: (c, X, Y, a, b) => { r(c, X + 3, Y + 2, 10, 12, a); r(c, X + 1, Y + 4, 14, 8, a); r(c, X + 5, Y + 5, 6, 6, b); },
  bookcase: (c, X, Y, a, b) => { r(c, X + 1, Y - 4, 14, 19, a); [0, 6, 12].forEach((o, i) => { r(c, X + 2, Y - 3 + o, 12, 5, b); [2, 4, 7, 9, 11].forEach((p, j) => r(c, X + p, Y - 2 + o, 2, 4, ['#b5452f', '#5f8fb5', '#e9c46a', '#5d8a4a', '#8a5aa8'][(i + j) % 5])); }); },
  dresser: (c, X, Y, a, b) => { r(c, X + 1, Y + 2, 14, 13, a); [4, 8, 12].forEach((o) => { r(c, X + 2, Y + o, 12, 1, b); r(c, X + 7, Y + o - 2, 2, 1, '#e9c46a'); }); },
  clock: (c, X, Y, a, b) => { r(c, X + 4, Y - 6, 8, 21, a); r(c, X + 5, Y - 5, 6, 6, '#f4ead2'); r(c, X + 8, Y - 3, 1, 3, '#2b211a'); r(c, X + 6, Y + 3, 4, 8, '#3f3226'); r(c, X + 7, Y + 6, 2, 3, b); },
  hearth: (c, X, Y, a, b) => { r(c, X, Y + 1, 16, 14, a); r(c, X, Y + 1, 16, 2, '#a9a49a'); r(c, X + 3, Y + 6, 10, 9, '#2b211a'); r(c, X + 5, Y + 10, 6, 4, b); r(c, X + 6, Y + 8, 4, 3, '#e9c46a'); },
  globe: (c, X, Y, a, b) => { r(c, X + 7, Y + 11, 2, 3, '#a5753f'); r(c, X + 5, Y + 14, 6, 1, '#6e4626'); r(c, X + 4, Y + 3, 8, 8, a); r(c, X + 5, Y + 4, 3, 3, b); r(c, X + 9, Y + 7, 2, 2, b); },
  barrel: (c, X, Y, a, b) => { r(c, X + 3, Y + 3, 10, 12, a); r(c, X + 2, Y + 6, 12, 6, a); r(c, X + 2, Y + 5, 12, 1, b); r(c, X + 2, Y + 12, 12, 1, b); },
  easel: (c, X, Y, a, b) => { r(c, X + 3, Y + 6, 1, 9, a); r(c, X + 12, Y + 6, 1, 9, a); r(c, X + 2, Y - 2, 12, 10, '#f4ead2'); r(c, X + 4, Y, 8, 6, b); r(c, X + 5, Y + 3, 3, 2, '#5d8a4a'); },
  sewing: (c, X, Y, a, b) => { r(c, X + 1, Y + 7, 14, 8, '#7a4a2a'); r(c, X + 2, Y + 2, 11, 5, a); r(c, X + 9, Y + 2, 4, 8, a); r(c, X + 3, Y + 3, 3, 2, b); r(c, X + 10, Y + 9, 1, 2, b); },
  dyepots: (c, X, Y, a) => { [[0, '#5f8fb5'], [5, '#c8352f'], [10, '#e9c46a']].forEach(([o, col]) => { r(c, X + o, Y + 5, 6, 10, a); r(c, X + o, Y + 15, 6, 1, 'rgba(0,0,0,.3)'); r(c, X + o + 1, Y + 5, 4, 2, col); r(c, X + o, Y + 5, 6, 1, '#b5b1a8'); }); },
  mannequin: (c, X, Y, a, b) => { r(c, X + 7, Y + 9, 2, 6, b); r(c, X + 4, Y + 14, 8, 1, b); r(c, X + 5, Y + 1, 6, 8, a); r(c, X + 6, Y - 3, 4, 4, a); },
  chest: (c, X, Y, a, b) => { r(c, X + 2, Y + 5, 12, 10, a); r(c, X + 2, Y + 5, 12, 3, b); r(c, X + 7, Y + 7, 2, 3, '#3f3226'); },
  // v331 (roadmap 114): the room sets' shapes, until the furniture sheet has loaded
  bed: (c, X, Y, a, b) => { r(c, X + 1, Y + 3, 14, 11, a); r(c, X + 3, Y + 5, 10, 2, '#f4ead2'); r(c, X + 2, Y + 7, 12, 5, b); },
  wardrobe: (c, X, Y, a, b) => { r(c, X + 1, Y - 1, 14, 16, a); r(c, X + 2, Y + 1, 5, 10, b); r(c, X + 9, Y + 1, 5, 10, b); r(c, X + 6, Y + 6, 1, 1, '#e9c46a'); r(c, X + 9, Y + 6, 1, 1, '#e9c46a'); },
  stove: (c, X, Y, a, b) => { r(c, X + 5, Y - 2, 2, 5, '#2b211a'); r(c, X + 2, Y + 3, 12, 12, a); r(c, X + 3, Y + 5, 10, 4, '#2b211a'); r(c, X + 4, Y + 6, 8, 2, b); },
  hutch: (c, X, Y, a, b) => { r(c, X + 1, Y + 2, 14, 13, a); [3, 7, 11].forEach((p) => r(c, X + p, Y + 3, 2, 2, b)); r(c, X + 1, Y + 8, 14, 1, '#3f3226'); },
  crates: (c, X, Y, a, b) => { r(c, X + 1, Y + 7, 14, 8, a); r(c, X + 3, Y + 3, 7, 4, a); r(c, X + 4, Y + 2, 5, 1, b); r(c, X + 7, Y + 7, 2, 8, '#3f3226'); },
  bench: (c, X, Y, a, b) => { r(c, X + 1, Y + 8, 14, 3, a); r(c, X + 1, Y + 7, 14, 1, b); r(c, X + 2, Y + 11, 2, 4, a); r(c, X + 12, Y + 11, 2, 4, a); },
  shelf: (c, X, Y, a, b) => { r(c, X + 1, Y + 1, 14, 14, a); [3, 7, 11].forEach((o) => { r(c, X + 2, Y + o, 12, 3, '#3f3226'); r(c, X + 3, Y + o, 2, 3, b); r(c, X + 8, Y + o, 2, 3, b); }); },
  candles: (c, X, Y, a, b) => { [3, 7, 11].forEach((p) => { r(c, X + p, Y + 3, 2, 5, a); r(c, X + p, Y + 1, 1, 2, '#ffd27a'); }); r(c, X + 2, Y + 8, 12, 2, b); r(c, X + 7, Y + 10, 2, 3, b); r(c, X + 5, Y + 13, 6, 2, b); },
  vase: (c, X, Y, a, b) => { r(c, X + 5, Y + 2, 6, 3, a); r(c, X + 7, Y + 5, 1, 2, '#5da34a'); r(c, X + 4, Y + 7, 7, 7, b); },
  rocker: (c, X, Y, a, b) => { r(c, X + 4, Y + 2, 7, 6, a); r(c, X + 3, Y + 7, 9, 2, b); r(c, X + 3, Y + 9, 1, 3, a); r(c, X + 11, Y + 9, 1, 3, a); r(c, X + 1, Y + 13, 13, 1, a); },
  piano: (c, X, Y, a, b) => { r(c, X + 1, Y + 2, 14, 13, a); r(c, X + 1, Y + 7, 14, 2, b); [2, 4, 7, 9, 11].forEach((p) => r(c, X + p, Y + 8, 1, 1, '#2b211a')); },
  fishbowl: (c, X, Y, a, b) => { r(c, X + 4, Y + 1, 8, 8, a); r(c, X + 6, Y + 4, 2, 2, b); r(c, X + 4, Y + 9, 8, 1, '#6e4626'); r(c, X + 5, Y + 10, 1, 5, '#6e4626'); r(c, X + 10, Y + 10, 1, 5, '#6e4626'); },
  lantern: (c, X, Y, a, b) => { r(c, X + 5, Y, 6, 7, a); r(c, X + 6, Y + 2, 4, 4, b); r(c, X + 7, Y + 7, 2, 6, a); r(c, X + 5, Y + 13, 6, 2, a); },
  // 137b: pieces on a wall, drawn until the furniture sheet has loaded.
  painting: (c, X, Y, a, b) => { r(c, X + 1, Y + 3, 14, 9, a); r(c, X + 2, Y + 4, 12, 7, b); r(c, X + 2, Y + 8, 12, 3, 'rgba(0,0,0,.2)'); },
  portrait: (c, X, Y, a, b) => { r(c, X + 4, Y + 3, 8, 8, a); r(c, X + 5, Y + 4, 6, 6, b); r(c, X + 7, Y + 5, 2, 2, '#f4ead2'); r(c, X + 6, Y + 8, 4, 2, '#b5452f'); },
  flowerframe: (c, X, Y, a) => { r(c, X + 4, Y + 3, 8, 8, a); r(c, X + 5, Y + 4, 6, 6, '#f4ead2'); r(c, X + 7, Y + 5, 2, 2, '#e2707a'); r(c, X + 7, Y + 7, 1, 3, '#5da34a'); },
  wallclock: (c, X, Y, a, b) => { r(c, X + 4, Y + 2, 8, 8, a); r(c, X + 5, Y + 3, 6, 6, '#f4ead2'); r(c, X + 7, Y + 4, 1, 3, '#2b211a'); r(c, X + 7, Y + 6, 3, 1, '#2b211a'); r(c, X + 7, Y + 10, 2, 2, b); },
  wallshelf: (c, X, Y, a, b) => { r(c, X + 2, Y + 6, 3, 3, b); r(c, X + 6, Y + 6, 3, 3, b); r(c, X + 10, Y + 6, 3, 3, b); r(c, X + 1, Y + 9, 14, 2, a); },
  wallmap: (c, X, Y, a, b) => { r(c, X + 1, Y + 4, 14, 8, a); r(c, X + 3, Y + 5, 4, 3, b); r(c, X + 10, Y + 8, 3, 3, b); r(c, X + 8, Y + 5, 1, 6, '#5f8fb5'); },
  herbs: (c, X, Y, a, b) => { r(c, X + 1, Y + 1, 14, 1, '#6e4626'); r(c, X + 2, Y + 3, 3, 4, a); r(c, X + 7, Y + 3, 3, 4, b); r(c, X + 12, Y + 3, 3, 4, a); },
  wallmirror: (c, X, Y, a, b) => { r(c, X + 4, Y + 2, 8, 10, a); r(c, X + 5, Y + 3, 6, 8, b); r(c, X + 8, Y + 4, 1, 3, '#ffffff'); },
};
export const FURN_SHAPES = Object.keys(FURN_ART);   // for tests/asset-coverage.test.mjs

// v84: from the furniture sheet tinted to its two colours once it has loaded, else drawn in code.
// v99: rot turns a player's piece (data/furniture.js TURNS): seats show their side (1, 3 mirrored) and back (2) in code,
// rugs take a quarter turn about the tile, lopsided pieces are mirrored.
export function drawFurniture(c, X, Y, def, rot = 0) {
  const turn = TURNS[def.shape], k = rot % (TURN_STEPS[turn] || 1);
  if (!k) return furnitureFront(c, X, Y, def);
  c.save();
  if (k === 3 || turn === 'mirror') { c.translate(2 * X + T, 0); c.scale(-1, 1); }
  else if (turn === 'flat') { c.translate(X + T / 2, Y + T / 2); c.rotate(Math.PI / 2); c.translate(-X - T / 2, -Y - T / 2); }
  if (turn === 'seat') { if (!furnitureFrame(c, X, Y, def, `${def.shape}.${k === 2 ? 'back' : 'side'}`)) SEAT_ART[def.shape][k === 2 ? 1 : 0](c, X, Y, ...def.colors); }
  else furnitureFront(c, X, Y, def);
  c.restore();
}
function furnitureFront(c, X, Y, def) {
  if (!furnitureFrame(c, X, Y, def, def.shape)) (FURN_ART[def.shape] || FURN_ART.chest)(c, X, Y, ...def.colors);
}
// v209: one frame of the furniture sheet tinted to the piece's colours (key: a shape, or a seat's 'chair.side' and so
// on); false until the sheet has loaded or when the sheet has no such frame.
function furnitureFrame(c, X, Y, def, key) {
  const F = FURN_SHEET, i = F.order.indexOf(key), [a, b] = def.colors;
  if (i < 0 || !ready(F.sheet)) return false;
  c.drawImage(tinted(F.sheet, F.layers, [['main', a], ['second', b || a], ['ink', null]], F.h), i * F.w, 0, F.w, F.h, X + F.origin[0], Y + F.origin[1], F.w, F.h);
  return true;
}
// [side facing right, back]. v209: drawn only until the furniture sheet (which now holds these views) has loaded.
const SEAT_ART = {
  chair: [
    (c, X, Y, a, b) => { r(c, X + 4, Y + 1, 3, 7, b); r(c, X + 5, Y + 2, 1, 5, a); r(c, X + 6, Y + 7, 7, 2, a); r(c, X + 6, Y + 9, 7, 1, b); r(c, X + 5, Y + 10, 1, 4, b); r(c, X + 12, Y + 10, 1, 4, b); },
    (c, X, Y, a, b) => { r(c, X + 3, Y + 8, 10, 3, a); r(c, X + 4, Y + 2, 8, 9, b); r(c, X + 5, Y + 3, 6, 1, a); r(c, X + 4, Y + 11, 1, 4, b); r(c, X + 11, Y + 11, 1, 4, b); },
  ],
  armchair: [
    (c, X, Y, a, b) => { r(c, X + 2, Y + 2, 4, 8, b); r(c, X + 3, Y + 3, 1, 6, a); r(c, X + 5, Y + 8, 9, 4, a); r(c, X + 5, Y + 11, 9, 1, b); r(c, X + 11, Y + 6, 3, 3, b); r(c, X + 11, Y + 6, 3, 1, a); r(c, X + 4, Y + 12, 1, 2, b); r(c, X + 12, Y + 12, 1, 2, b); },
    (c, X, Y, a, b) => { r(c, X + 1, Y + 6, 3, 8, a); r(c, X + 12, Y + 6, 3, 8, a); r(c, X + 2, Y + 2, 12, 12, b); r(c, X + 3, Y + 3, 10, 1, a); },
  ],
  sofa: [
    (c, X, Y, a, b) => { r(c, X + 2, Y + 1, 4, 14, b); r(c, X + 5, Y + 8, 9, 7, a); r(c, X + 6, Y + 7, 1, 1, b); r(c, X + 12, Y + 6, 3, 9, b); },
    (c, X, Y, a, b) => { r(c, X, Y + 3, 16, 11, b); r(c, X, Y + 3, 16, 1, a); r(c, X + 7, Y + 4, 1, 9, a); },
  ],
  rocker: [
    (c, X, Y, a, b) => { r(c, X + 4, Y + 1, 3, 8, b); r(c, X + 5, Y + 2, 1, 6, a); r(c, X + 6, Y + 7, 7, 2, a); r(c, X + 6, Y + 9, 7, 1, b); r(c, X + 5, Y + 10, 1, 2, b); r(c, X + 12, Y + 10, 1, 2, b); r(c, X + 3, Y + 13, 10, 1, a); r(c, X + 2, Y + 14, 12, 1, b); },
    (c, X, Y, a, b) => { r(c, X + 3, Y + 2, 10, 8, b); r(c, X + 4, Y + 3, 8, 6, a); r(c, X + 4, Y + 10, 8, 1, b); r(c, X + 4, Y + 11, 1, 2, b); r(c, X + 11, Y + 11, 1, 2, b); r(c, X + 2, Y + 14, 12, 1, a); r(c, X + 1, Y + 15, 14, 1, b); },
  ],
};

// A tree tap on an alder; ready: a drop of syrup shows.
// v91: from the alders sheet once it has loaded (the drop in code), else drawn in code.
export function drawTap(c, X, Y, full) {
  const A = ALDERS_SHEET;
  if (ready(A.sheet)) c.drawImage(sheet(A.sheet).img, A.tap * A.w, 0, A.w, A.h, X + A.origin[0], Y + A.origin[1], A.w, A.h);
  else tapArt(c, X, Y);
  if (full && blink(450)) r(c, X + 11, Y + 5, 2, 1, '#e8a35e');
}
function tapArt(c, X, Y) {
  r(c, X + 9, Y + 6, 3, 1, '#8d939a'); r(c, X + 10, Y + 7, 4, 5, '#a5753f'); r(c, X + 10, Y + 7, 4, 1, '#c9955a');
}

// v74: one forage item's art at a tile's top-left (render/animation.js draws pickups with it).
// v82: from the forage sheet once it has loaded, else drawn in code.
export function drawForageArt(c, X, Y, type) {
  const F = FORAGE_SHEET, i = F.order.indexOf(type);
  if (i >= 0 && ready(F.sheet)) return frame(c, sheet(F.sheet).img, i % F.per, F.size, X, Y, Math.floor(i / F.per));
  (FORAGE_ART[type] || FORAGE_ART.leek)(c, X, Y, X + 8);
}

// v347: a boss's health over its head (any MONSTERS entry with `boss`), raised with its size (266: over its own art).
// 295: open: thrown open, its edges in gold; guard: on its guard, a small shield beside it.
export function drawBossBar(c, m, { open = false, guard = false, t = 0 } = {}) {
  const w = 40, x = Math.round(m.x - w / 2), y = Math.round(m.y - headOf(m) - 8), k = Math.max(0, m.hp / m.maxHp);
  r(c, x - 1, y - 1, w + 2, 6, '#120e0b'); r(c, x, y, w, 4, '#3a2a2a'); r(c, x, y, Math.round(w * k), 4, '#c8352f'); r(c, x, y, Math.round(w * k), 1, '#e9862a');
  if (open && Math.floor(t * 6) % 2) { r(c, x - 1, y - 2, w + 2, 1, '#ffd25a'); r(c, x - 1, y + 5, w + 2, 1, '#ffd25a'); }
  if (guard) { const X = x - 8, Y = y - 1; r(c, X, Y, 6, 4, '#1a1410'); r(c, X + 1, Y + 4, 4, 1, '#1a1410'); r(c, X + 2, Y + 5, 2, 1, '#1a1410'); r(c, X + 1, Y + 1, 4, 2, '#9ab0c8'); r(c, X + 2, Y + 3, 2, 1, '#9ab0c8'); r(c, X + 1, Y + 1, 1, 2, '#e0ecf8'); }
}
