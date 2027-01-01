// v113: 16x16 item icons for the Bag and chests. One shape per kind (data/bag.js), coloured by the item's own
// colour, what it was made from, or a shade of its kind's tint. Drawn once per item into a data URL.
// v210: crops, forage, seeds and kit show their own art from the sprite sheets (the ripe crop, the forage find, the
// seed packet, the object itself); every other kind is a shaded shape (a fish, an egg, a jar, a plate, a gem, an
// ingot, a ring, a fruit, a sack, a book, a bottle) in the item's colour, and every icon gets the same darker outline
// as the rest of the art. 223: dishes, snacks, tackle and books each have their own drawing (render/goodsArt.js). An icon drawn before its sheet has loaded is not kept, so it is drawn again once it has.
import { ITEMS } from '../data/items.js';
import { CROPS } from '../data/crops.js';
import { BAG_KINDS, ITEM_KIND, ICON_COLOURS, madeFrom } from '../data/bag.js';
import { CROPS_SHEET, FORAGE_SHEET, GEAR_SHEET, GOODS_SHEET, ITEMS_SHEET, FURN_SHEET, LIGHTS_SHEET } from '../data/sprites.js';
import { ready, sheet, frame } from './sheets.js';
import { drawCropItem, drawFurnitureIcon } from './sprites.js';
import { FURNITURE } from '../data/furniture.js';
import { drawMade } from './madeArt.js';
import { drawIcon, drawGear, hasGearArt, iconSize, kitPicture, packetsFrom } from './icons.js';
import { PLACEABLES } from '../data/crafting.js';
import { statuesReady } from './statues.js';
import { r } from './pixel.js';
import { goodsPicture } from './goodsArt.js';   // 223

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16), ch = (v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('')}`;
}
function colourOf(k, kind) {
  const it = ITEMS[k] || CROPS[k];
  if (it?.color) return it.color;
  if (ICON_COLOURS[k]) return ICON_COLOURS[k];
  const base = ITEMS[k] && madeFrom(k);
  if (base) return colourOf(base, ITEM_KIND[base]);
  return shade((BAG_KINDS[kind] || BAG_KINDS.other).tint, ((hash(k) % 7) - 3) * 0.09);   // a nearby shade so neighbours in the grid differ
}

// A shape as letter rows, centred: M the colour, L its light, D its dark, W a glint, plus fixed letters.
const FIXED = { E: '#f4ead2', e: '#c9bca0', Z: '#1c1712', G: '#dbe8ee', g: '#a9c4d4', v: '#8a5a32', V: '#5c371e', t: '#6e4626', f: '#5da34a', F: '#86c86a' };
function grid(g, rows, c, extra = {}) {
  const pal = { M: c, L: shade(c, 0.35), D: shade(c, -0.3), W: shade(c, 0.75), ...FIXED, ...extra };
  const y0 = Math.floor((16 - rows.length) / 2), x0 = Math.floor((16 - rows[0].length) / 2);
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') r(g, x0 + i, y0 + j, 1, 1, pal[ch]); }));
}
const SHAPES = {
  fish: (g, c) => grid(g, [
    '.......DD.......',
    '.....DDMMD....DM',
    '...DMMLMMMD..DMM',
    '..DMEZMMMMMDDMMD',
    '..MMZZMMMMMMMMD.',
    '..MMMMMLLLLMMMD.',
    '..DLLLLLLLLLDDMM',
    '...DLLLLLLLD.DMM',
    '.....DDLDD....DM',
  ], c),
  animal: (g, c) => grid(g, [
    '.....LLLL.....',
    '....LWWMMM....',
    '...LWLMMMMM...',
    '...LLMMMMMMD..',
    '..LMMMMMMMMMD.',
    '..MMMMMMMMMMD.',
    '..MMMMMMMMMDD.',
    '..DMMMMMMMMDD.',
    '...DMMMMMMDD..',
    '....DDDDDDD...',
  ], c),
  artisan: (g, c) => grid(g, [
    '...vvvvvvvv...',
    '...VVVVVVVV...',
    '....gGGGGg....',
    '...GMMMMMMG...',
    '..GWMMMMMMMg..',
    '..GWMEEEEMMg..',
    '..GMMEeeEMDg..',
    '..GMMMMMMMDg..',
    '..GMMMMMMDDg..',
    '...gggggggg...',
  ], c),
  food: (g, c) => grid(g, [
    '.....LLMMM.....',
    '....LWMMMMMM...',
    '...LMMMMMMMMD..',
    '..LMMMMLMMMMMD.',
    '.EEEEEEEEEEEEEE',
    '.eEEEEEEEEEEEEe',
    '..eeeeeeeeeeee.',
    '....eeeeeeee...',
  ], c),
  mineral: (g, c) => grid(g, [
    '....LLLLLL....',
    '...LWLLLMMM...',
    '..LLWLMMMMMD..',
    '.MMMMMMMMMMMD.',
    '..MMMMLMMMMD..',
    '...DMMMMMMD...',
    '....DMMMMD....',
    '.....DMMD.....',
    '......DD......',
  ], c),
  material: (g, c) => grid(g, [
    '....LLLLLLLL..',
    '...LWWLLLLLLM.',
    '..LLLLLLLLLLMD',
    '.MMMMMMMMMMMDD',
    '.MMMLMMMMMMMDD',
    '.MMMMMMMMMMMD.',
    '.DDDDDDDDDDDD.',
  ], c),
  gear: (g, c) => grid(g, [
    '.....ZPPZ.....',
    '.....PWPP.....',
    '....LMZZMD....',
    '...LM....MD...',
    '..LM......MD..',
    '..M........D..',
    '..M........D..',
    '..MD......DD..',
    '...MD....DD...',
    '....DDDDDD....',
  ], c, { P: '#b98ae0' }),
  fruit: (g, c) => grid(g, [
    '.......t......',
    '......tfFF....',
    '......tffF....',
    '....LLMMMMM...',
    '...LWLMMMMMD..',
    '...LLMMMMMMD..',
    '...MMMMMMMMD..',
    '...MMMMMMMDD..',
    '....DMMMMDD...',
    '.....DDDD.....',
  ], c),
  other: (g, c) => grid(g, [
    '......vv......',
    '.....VvvV.....',
    '....LMVVMD....',
    '...LMMMMMMD...',
    '..LWMMMMMMMD..',
    '..LMMMMMMMMD..',
    '..MMMMMMMMMD..',
    '..MMMMMMMMDD..',
    '...DDDDDDDD...',
  ], c),
};
SHAPES.crop = SHAPES.fruit;
SHAPES.forage = SHAPES.fruit;
SHAPES.seed = SHAPES.other;
SHAPES.kit = SHAPES.other;
// v210: bait in a tin with a worm over the rim.
const BAIT = (g, c) => grid(g, [
  '....kkk.....',
  '...k...k....',
  '...k.MMMMM..',
  '..MLLLLLLLM.',
  '..MWMMMMMMD.',
  '..MMMMMMMMD.',
  '..MMMMMMMDD.',
  '..DDDDDDDDD.',
], c, { k: '#d98a8a' });
const BOTTLE = (g, c) => grid(g, [
  '......vv......',
  '......Gg......',
  '......Gg......',
  '.....GMMg.....',
  '....GMMMMg....',
  '....GWMMMg....',
  '....GWEEMg....',
  '....GMEEDg....',
  '....GMMMDg....',
  '....gggggg....',
], c);
SHAPES.drink = BOTTLE;   // 197: a drink with no picture of its own

// v210: a one-pixel outline in a darker version of whatever it borders, as on every sprite sheet.
function outline(g) {
  const d = g.getImageData(0, 0, 16, 16), p = d.data, out = new Uint8ClampedArray(p);
  const at = (x, y) => (y * 16 + x) * 4;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (p[at(x, y) + 3]) continue;
    const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => [x + i, y + j]).find(([a, b]) => a >= 0 && b >= 0 && a < 16 && b < 16 && p[at(a, b) + 3] > 200);
    if (!n) continue;
    const s = at(...n), o = at(x, y);
    out[o] = p[s] * 0.42 + 7; out[o + 1] = p[s + 1] * 0.42 + 4; out[o + 2] = p[s + 2] * 0.42 + 3; out[o + 3] = 255;
  }
  d.data.set(out); g.putImageData(d, 0, 0);
}

// The item's own art, when its sheet has loaded: the ripe crop, the forage find, the seed packet or the kit object.
// Returns true when drawn, false to fall back to a shape, or null when the sheet has not loaded yet.
function ownArt(g, id, key, kind) {
  const crop = CROPS[key];
  if (hasGearArt(key)) return drawGear(g, key);   // 254: rings, trinkets and the lodge's boots, as on the Gear tab
  if (id.startsWith('seed:') || kind === 'seed') { if (!crop && !CROPS[key.replace(/seeds?$/, '')]) return false; return drawIcon(g, 'seeds', crop ? key : key.replace(/seeds?$/, '')); }
  if (id.startsWith('kit:') || kind === 'kit') { drawIcon(g, 'kit', key); return (PLACEABLES[key]?.boss && !statuesReady()) || (kitPicture(key) >= 0 && !ready(ITEMS_SHEET.sheet)) ? null : true; }
  if (crop && !crop.packet) {
    return drawCropItem(g, key) || (ready(CROPS_SHEET.sheet) ? false : null);   // 301
  }
  for (const s of [FORAGE_SHEET, ITEMS_SHEET]) {   // 302: items.png, each its own picture
    const i = s.order.indexOf(key);
    if (i < 0) continue;
    if (!ready(s.sheet)) return null;
    frame(g, sheet(s.sheet).img, i % s.per, s.size, 0, 0, Math.floor(i / s.per));
    return true;
  }
  const base = madeFrom(key);   // 302c: an artisan good is its container with the ingredient's own picture
  if (base) {
    return made(g, key.slice(0, key.indexOf('_')), base, colourOf(base, ITEM_KIND[base]));
  }
  return false;
}

function made(g, kind, of, colour) {
  const pic = iconCanvas(of, ITEM_KIND[of]);
  return ready(GOODS_SHEET.sheet) && pictures[of] ? drawMade(g, kind, colour, pic) : null;
}
// A seed packet with its crop on it (a wild packet: the first plant of its mix). True when drawn, null until its sheets
// have loaded, false for a packet of no one plant (mixed seeds).
function drawPacket(g, crop) {
  const c = CROPS[crop], of = c.produce?.[0] || (c.packet ? null : crop);
  return of && ITEMS[of] ? made(g, 'packet', of, c.color) : false;
}
packetsFrom(drawPacket);

const cache = {};
function darken(cv) { const g = cv.getContext('2d'); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(28,20,14,.82)'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
// id: an item key, "seed:<crop>" or "kit:<placeable>". kind from bagEntries().
// v405 (roadmap 125a): dark: the item's shape only, filled dark (a fish not caught yet, a museum piece not found),
// drawn from the same drawing on its own canvas, so it never shows the item before it is known.
export function iconURL(id, kind, { dark = false } = {}) {
  const key = dark ? `${id}|dark` : id;
  if (cache[key]) return cache[key];
  const made = id.startsWith('kit:') && PLACEABLES[id.slice(4)]?.kind === 'furniture' ? furniturePicture(id.slice(4)) : null;
  if (made) return cache[key] = made.toDataURL();
  const size = hasGearArt(id) ? GEAR_SHEET.size : iconSize(kind, id.replace(/^kit:/, ''));
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const own = drawItem(cv.getContext('2d', { willReadFrequently: true }), id, kind);
  if (dark) darken(cv);
  const url = cv.toDataURL();
  if (own !== null) cache[key] = url;   // drawn before its sheet loaded: draw it again next time
  return url;
}
// 430: a piece of furniture whole, as it stands in the house, in the middle of a square just big enough: a tall clock or
// a wide sofa lost its edges in a 16 px icon. Null until its sheets have loaded.
function furniturePicture(k) {
  if (!ready(FURN_SHEET.sheet) || !ready(LIGHTS_SHEET.sheet)) return null;
  const N = 64, big = document.createElement('canvas'); big.width = big.height = N;
  const c = big.getContext('2d', { willReadFrequently: true }); drawFurnitureIcon(c, FURNITURE[k], N, N, -16);
  const d = c.getImageData(0, 0, N, N).data; let x0 = N, x1 = -1, y0 = N, y1 = -1;
  for (let i = 3; i < d.length; i += 4) if (d[i]) { const x = (i >> 2) % N, y = (i >> 2) / N | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, n = Math.max(16, w, h), out = document.createElement('canvas'); out.width = out.height = n;
  out.getContext('2d').drawImage(big, x0, y0, w, h, (n - w) >> 1, (n - h) >> 1, w, h);
  return out;
}
// 232: the same icon as a canvas, to draw into the world. Kept once its sheet has loaded. dark: as iconURL's.
const pictures = {};
export function iconCanvas(id, kind, { dark = false } = {}) {
  const key = dark ? `${id}|dark` : id;
  if (pictures[key]) return pictures[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const own = drawItem(cv.getContext('2d', { willReadFrequently: true }), id, kind);
  if (dark) darken(cv);
  if (own !== null) pictures[key] = cv;
  return cv;
}
// Draws an item's icon into a 16x16 context; returns what ownArt returned (null: its sheet has not loaded yet).
function drawItem(g, id, kind) {
  const key = id.replace(/^(seed|kit):/, ''), it = ITEMS[key] || CROPS[key];
  const own = ownArt(g, id, key, kind);
  if (!own) {
    g.clearRect(0, 0, 16, 16);
    const draw = ITEMS[key]?.bait ? BAIT : /^(wine|juice)_/.test(key) ? BOTTLE : SHAPES[kind] || SHAPES.other;
    const picture = goodsPicture(key);   // 223: a dish, a tackle or a book has a drawing of its own
    if (picture) picture.paint(g, 0, 0); else draw(g, colourOf(key, kind), it);
    outline(g);
  }
  return own;
}

